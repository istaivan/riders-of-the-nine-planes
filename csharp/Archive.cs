// =============================================================================
// THE ARCHIVE — saves that survive the game changing under them.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `Roll.cs` decides what a run leaves behind. This is the part nobody
// designs until it has already gone wrong: getting that across a VERSION
// BOUNDARY, when the shape of the data has changed and the player's save was
// written by a build that no longer exists.
//
// The project has shipped twenty versions. Every one of them could in principle
// read a save written by the one before, and there has never been anything
// enforcing that. The usual outcome is well known: a field is renamed, an old
// save loads with a zero where a number should be, and nobody notices until
// somebody's hundred-turn campaign quietly forgets who its enemies were.
//
//   `records` + `with`   Each schema version is its own immutable type. A
//                        migration takes vN and returns vN+1, so no code ever
//                        holds a half-migrated object.
//   `interfaces`         `IMigration` is one contract; the chain is a list, and
//                        adding a version means adding one entry.
//   `LINQ`               Finding and ordering the applicable migrations is a
//                        query, and so is verifying the chain has no gaps.
//   `pattern matching`   Reading an unknown blob dispatches on its declared
//                        version with relational patterns.
//   `generics`           `Result<T>` carries either a value or a reason, so a
//                        load failure cannot be mistaken for a default value —
//                        which is the specific bug this file exists to prevent.
//   `nullable refs`      A missing field is `null`, distinct from zero, and the
//                        compiler will not let it be silently conflated.
//   `IReadOnlyList`      A loaded archive is not editable by its reader.
//
// THE RULE THIS FILE ENFORCES:
//
//     A SAVE EITHER LOADS COMPLETELY OR FAILS LOUDLY.
//
// There is no third outcome, and in particular there is no "loaded with
// defaults", because that is the outcome that destroys a campaign silently.
// =============================================================================

namespace Rider;

// -----------------------------------------------------------------------------
// 0. A RESULT THAT CANNOT BE MISTAKEN FOR A VALUE
//
// TECHNIQUE: generics. The whole point of this type is that a failed load is
// not a zero — the caller must ask, and cannot accidentally use the value.
// -----------------------------------------------------------------------------

public readonly struct Result<T> where T : class
{
    private readonly T? _value;
    public string? Problem { get; }

    private Result(T? value, string? problem)
    {
        _value = value;
        Problem = problem;
    }

    public static Result<T> Ok(T value) => new(value, null);
    public static Result<T> Fail(string why) => new(null, why);

    public bool Succeeded => Problem is null && _value is not null;

    /// The value, or null. Nullable, so the caller cannot use it without either
    /// checking or being warned by the compiler.
    public T? Value => Succeeded ? _value : null;

    /// Use the value or a stated fallback. Naming it `OrElse` rather than
    /// letting a default fall out silently is the whole discipline.
    public T OrElse(T fallback) => Succeeded ? _value! : fallback;

    public Result<TOut> Map<TOut>(Func<T, TOut> f) where TOut : class
        => Succeeded ? Result<TOut>.Ok(f(_value!)) : Result<TOut>.Fail(Problem!);

    public override string ToString()
        => Succeeded ? "ok" : $"failed: {Problem}";
}

// -----------------------------------------------------------------------------
// 1. THE SCHEMA VERSIONS
//
// Each is its own type. That is the point: a v1 cannot be passed where a v3 is
// expected, so a migration cannot be skipped by accident.
// -----------------------------------------------------------------------------

public interface ISchema
{
    int Version { get; }
}

/// v1 — the original. A name and a score, and nothing else.
public sealed record ArchiveV1(string Rider, int Score) : ISchema
{
    public int Version => 1;
}

/// v2 — planes reached was added, because a score alone could not distinguish
/// a long careful run from a short lucky one.
public sealed record ArchiveV2(string Rider, int Score, int PlanesReached) : ISchema
{
    public int Version => 2;
}

/// v3 — the roll arrived, so saves had to carry memories between runs.
public sealed record ArchiveV3(
    string Rider,
    int Score,
    int PlanesReached,
    IReadOnlyList<Trace> Memories) : ISchema
{
    public int Version => 3;
}

/// v4 — the mount got a name, and the name has a route, which decides whether
/// it can be overwritten. Both must persist or the rule is lost on reload.
public sealed record ArchiveV4(
    string Rider,
    int Score,
    int PlanesReached,
    IReadOnlyList<Trace> Memories,
    string MountName,
    string MountNameRoute) : ISchema
{
    public int Version => 4;
}

/// v5 — the current shape. Standing in the Great Game, and the seat if any.
public sealed record ArchiveV5(
    string Rider,
    int Score,
    int PlanesReached,
    IReadOnlyList<Trace> Memories,
    string MountName,
    string MountNameRoute,
    int Standing,
    string? Seat) : ISchema
{
    public int Version => 5;

    public bool IsSeated => !string.IsNullOrEmpty(Seat);
}

public static class Schema
{
    public const int Current = 5;
    public const int Oldest = 1;
}

// -----------------------------------------------------------------------------
// 2. MIGRATIONS
//
// TECHNIQUE: an interface plus a list. Each migration moves exactly one version
// forward, and the chain is verified to have no gaps rather than assumed.
// -----------------------------------------------------------------------------

public interface IMigration
{
    int From { get; }
    int To { get; }
    string What { get; }
    ISchema Apply(ISchema input);
}

public sealed class V1ToV2 : IMigration
{
    public int From => 1;
    public int To => 2;
    public string What => "planes reached, defaulted to 1 because a save exists at all";

    public ISchema Apply(ISchema input)
    {
        var v = (ArchiveV1)input;
        // ONE is the honest default, not zero: the save exists, so the rider
        // reached at least the first plane. A zero here would have read as
        // "never played", which is false and would have shown a first-run
        // briefing to a returning player.
        return new ArchiveV2(v.Rider, v.Score, 1);
    }
}

public sealed class V2ToV3 : IMigration
{
    public int From => 2;
    public int To => 3;
    public string What => "an empty roll; an old save genuinely has no memories";

    public ISchema Apply(ISchema input)
    {
        var v = (ArchiveV2)input;
        return new ArchiveV3(v.Rider, v.Score, v.PlanesReached, Array.Empty<Trace>());
    }
}

public sealed class V3ToV4 : IMigration
{
    public int From => 3;
    public int To => 4;
    public string What => "an unnamed mount, which is a legitimate state";

    public ISchema Apply(ISchema input)
    {
        var v = (ArchiveV3)input;
        // The empty string is correct here and is NOT a placeholder: a mount
        // with no given name is an ordinary, supported state (see the naming
        // routes in cpp/stable.cpp). Inventing a name during a migration would
        // be worse than leaving it blank.
        return new ArchiveV4(v.Rider, v.Score, v.PlanesReached, v.Memories, "", "Unnamed");
    }
}

public sealed class V4ToV5 : IMigration
{
    public int From => 4;
    public int To => 5;
    public string What => "standing derived from the roll rather than defaulted";

    public ISchema Apply(ISchema input)
    {
        var v = (ArchiveV4)input;
        // DERIVED, not defaulted. The memories are already there, and their
        // weights ARE the standing — defaulting to zero would have thrown away
        // information the save already contained, which is the most annoying
        // kind of migration bug because the data was right there.
        int standing = v.Memories.Sum(m => m.Weight);
        return new ArchiveV5(v.Rider, v.Score, v.PlanesReached, v.Memories,
                             v.MountName, v.MountNameRoute, standing, null);
    }
}

public static class Migrations
{
    public static readonly IReadOnlyList<IMigration> All = new IMigration[]
    {
        new V1ToV2(), new V2ToV3(), new V3ToV4(), new V4ToV5(),
    };

    /// The chain must be unbroken from the oldest supported version to the
    /// current one. A gap means some save version can be read and then not
    /// upgraded, which surfaces as a load failure for exactly the players who
    /// have been away longest.
    public static bool ChainIsUnbroken()
    {
        var byFrom = All.ToDictionary(m => m.From);
        for (int v = Schema.Oldest; v < Schema.Current; v++)
        {
            if (!byFrom.TryGetValue(v, out var m)) return false;
            if (m.To != v + 1) return false;
        }
        return true;
    }

    /// No two migrations may start from the same version, or which one runs
    /// depends on list order.
    public static bool ChainIsUnambiguous()
        => All.Select(m => m.From).Distinct().Count() == All.Count;

    /// Every migration must move strictly forward by exactly one.
    public static bool EveryStepIsOne()
        => All.All(m => m.To == m.From + 1);

    /// Bring a schema up to current. Returns what was applied, in order.
    public static Result<ArchiveV5> Upgrade(ISchema input, out List<string> applied)
    {
        applied = new List<string>();
        if (input.Version > Schema.Current)
            return Result<ArchiveV5>.Fail(
                $"save is from version {input.Version}; this build understands {Schema.Current}");
        if (input.Version < Schema.Oldest)
            return Result<ArchiveV5>.Fail(
                $"save is from version {input.Version}, older than anything supported");

        var byFrom = All.ToDictionary(m => m.From);
        var current = input;
        // Bounded, so a mis-specified chain cannot loop forever.
        for (int guard = 0; current.Version < Schema.Current; guard++)
        {
            if (guard > Schema.Current + 2)
                return Result<ArchiveV5>.Fail("the migration chain does not terminate");
            if (!byFrom.TryGetValue(current.Version, out var m))
                return Result<ArchiveV5>.Fail(
                    $"no migration from version {current.Version}");
            current = m.Apply(current);
            applied.Add($"v{m.From}->v{m.To}: {m.What}");
        }

        return current is ArchiveV5 v5
            ? Result<ArchiveV5>.Ok(v5)
            : Result<ArchiveV5>.Fail("the chain finished on the wrong type");
    }

    public static Result<ArchiveV5> Upgrade(ISchema input) => Upgrade(input, out _);
}

// -----------------------------------------------------------------------------
// 3. VALIDATION
//
// A save that migrates cleanly can still be nonsense. This is the second gate.
// -----------------------------------------------------------------------------

public static class Validation
{
    /// TECHNIQUE: pattern matching with relational patterns. Each rule reads as
    /// the sentence it is.
    public static IEnumerable<string> Problems(ArchiveV5 a)
    {
        if (string.IsNullOrWhiteSpace(a.Rider))
            yield return "the rider has no name";
        if (a.Score is < 0)
            yield return $"a negative score ({a.Score})";
        if (a.PlanesReached is < 1 or > 27)
            yield return $"planes reached out of range ({a.PlanesReached})";
        if (a.Memories.Any(m => string.IsNullOrWhiteSpace(m.PartyName)))
            yield return "a memory names nobody";
        if (a.Memories.Select(m => (m.Party, m.Kind)).Distinct().Count() != a.Memories.Count)
            yield return "the roll holds two memories of the same kind about the same party";
        // A named mount must say HOW it was named, because the route decides
        // whether the name can later be overwritten.
        if (!string.IsNullOrEmpty(a.MountName) && a.MountNameRoute == "Unnamed")
            yield return "the mount has a name but no account of where it came from";
        if (a.IsSeated && a.Standing < 0)
            yield return "seated in the Great Game with negative standing";
    }

    public static Result<ArchiveV5> Check(ArchiveV5 a)
    {
        var problems = Problems(a).ToList();
        return problems.Count == 0
            ? Result<ArchiveV5>.Ok(a)
            : Result<ArchiveV5>.Fail(string.Join("; ", problems));
    }

    /// Load: migrate, then validate. Either both succeed or the load fails with
    /// a reason — there is deliberately no path that returns a partial save.
    public static Result<ArchiveV5> Load(ISchema raw)
    {
        var upgraded = Migrations.Upgrade(raw);
        if (!upgraded.Succeeded) return upgraded;
        return Check(upgraded.Value!);
    }
}

// -----------------------------------------------------------------------------
// 4. SELF-CHECKS
// -----------------------------------------------------------------------------

public static class ArchiveChecks
{
    private static Trace T(int party, Memory kind, int weight) =>
        new(party, $"Party {party}", kind, weight, 1);

    public static bool TheChainIsUnbroken()
        => Migrations.ChainIsUnbroken()
        && Migrations.ChainIsUnambiguous()
        && Migrations.EveryStepIsOne();

    /// The oldest supported save must reach the current version.
    public static bool TheOldestSaveStillLoads()
    {
        var v1 = new ArchiveV1("Aldis", 400);
        var r = Migrations.Upgrade(v1, out var applied);
        if (!r.Succeeded) return false;
        if (applied.Count != Schema.Current - 1) return false;
        var v5 = r.Value!;
        return v5.Rider == "Aldis" && v5.Score == 400 && v5.Version == Schema.Current;
    }

    /// Every intermediate version must also load, not just the oldest.
    public static bool EveryVersionLoads()
    {
        ISchema[] saves =
        {
            new ArchiveV1("A", 10),
            new ArchiveV2("B", 20, 3),
            new ArchiveV3("C", 30, 4, new[] { T(1, Memory.Grudge, -5) }),
            new ArchiveV4("D", 40, 5, new[] { T(1, Memory.Goodwill, 7) }, "Ashfall", "Herald"),
            new ArchiveV5("E", 50, 6, Array.Empty<Trace>(), "", "Unnamed", 0, null),
        };
        foreach (var s in saves)
        {
            var r = Migrations.Upgrade(s);
            if (!r.Succeeded) return false;
            if (r.Value!.Version != Schema.Current) return false;
        }
        return true;
    }

    /// A save from the FUTURE must fail loudly rather than be coerced.
    public static bool AFutureSaveIsRefused()
    {
        var future = new FakeFuture();
        var r = Migrations.Upgrade(future);
        if (r.Succeeded) return false;
        return r.Problem is not null && r.Problem.Contains("understands");
    }

    private sealed record FakeFuture : ISchema
    {
        public int Version => Schema.Current + 3;
    }

    /// THE CENTRAL RULE: a failed load must not be usable as a value.
    public static bool AFailedLoadIsNotAValue()
    {
        var r = Migrations.Upgrade(new FakeFuture());
        if (r.Succeeded) return false;
        if (r.Value is not null) return false;
        // And OrElse must give the stated fallback, not a silent default.
        var fallback = new ArchiveV5("fallback", 0, 1, Array.Empty<Trace>(), "", "Unnamed", 0, null);
        return ReferenceEquals(r.OrElse(fallback), fallback);
    }

    /// v1 must migrate to ONE plane reached, not zero — the save exists, so the
    /// rider played.
    public static bool AnOldSaveIsNotTreatedAsNeverPlayed()
    {
        var r = Migrations.Upgrade(new ArchiveV1("Aldis", 400));
        return r.Succeeded && r.Value!.PlanesReached >= 1;
    }

    /// v4->v5 must DERIVE standing from the memories already present rather
    /// than defaulting to zero and throwing away what the save contained.
    public static bool StandingIsDerivedNotDefaulted()
    {
        var memories = new[]
        {
            T(1, Memory.Grudge, -12),
            T(2, Memory.Goodwill, 7),
            T(3, Memory.Deed, 25),
        };
        var v4 = new ArchiveV4("Aldis", 100, 4, memories, "Ashfall", "Herald");
        var r = Migrations.Upgrade(v4);
        if (!r.Succeeded) return false;
        return r.Value!.Standing == memories.Sum(m => m.Weight);
    }

    /// Migration must not lose the roll.
    public static bool MemoriesSurviveTheJourney()
    {
        var memories = new[] { T(1, Memory.Grudge, -9), T(2, Memory.Bond, -4) };
        var v3 = new ArchiveV3("Aldis", 10, 2, memories);
        var r = Migrations.Upgrade(v3);
        if (!r.Succeeded) return false;
        var got = r.Value!.Memories;
        if (got.Count != memories.Length) return false;
        return memories.All(m => got.Any(g => g.Party == m.Party && g.Kind == m.Kind
                                              && g.Weight == m.Weight));
    }

    /// An unnamed mount stays unnamed. A migration must not invent content.
    public static bool MigrationInventsNothing()
    {
        var v3 = new ArchiveV3("Aldis", 10, 2, Array.Empty<Trace>());
        var r = Migrations.Upgrade(v3);
        if (!r.Succeeded) return false;
        return r.Value!.MountName == "" && r.Value.MountNameRoute == "Unnamed";
    }

    /// Migration is idempotent at the top: upgrading a current save changes
    /// nothing and applies no steps.
    public static bool UpgradingACurrentSaveIsANoop()
    {
        var v5 = new ArchiveV5("Aldis", 10, 2, Array.Empty<Trace>(), "Ashfall", "Herald", 5, null);
        var r = Migrations.Upgrade(v5, out var applied);
        return r.Succeeded && applied.Count == 0 && r.Value == v5;
    }

    /// Validation must catch nonsense that migrated cleanly.
    public static bool ValidationCatchesNonsense()
    {
        var bad = new[]
        {
            new ArchiveV5("", 10, 2, Array.Empty<Trace>(), "", "Unnamed", 0, null),
            new ArchiveV5("A", -5, 2, Array.Empty<Trace>(), "", "Unnamed", 0, null),
            new ArchiveV5("A", 10, 0, Array.Empty<Trace>(), "", "Unnamed", 0, null),
            new ArchiveV5("A", 10, 99, Array.Empty<Trace>(), "", "Unnamed", 0, null),
            new ArchiveV5("A", 10, 2, Array.Empty<Trace>(), "Ashfall", "Unnamed", 0, null),
            new ArchiveV5("A", 10, 2, Array.Empty<Trace>(), "", "Unnamed", -9, "Nine Wells"),
            new ArchiveV5("A", 10, 2, new[] { T(1, Memory.Grudge, -1), T(1, Memory.Grudge, -2) },
                          "", "Unnamed", 0, null),
        };
        foreach (var a in bad)
        {
            if (Validation.Check(a).Succeeded) return false;
        }
        // And a good one must pass.
        var good = new ArchiveV5("Aldis", 10, 2, new[] { T(1, Memory.Grudge, -3) },
                                 "Ashfall", "Herald", -3, null);
        return Validation.Check(good).Succeeded;
    }

    /// Every validation problem must be reported with words. "Invalid" is not a
    /// diagnosis.
    public static bool ProblemsAreExplained()
    {
        var bad = new ArchiveV5("", -1, 0, Array.Empty<Trace>(), "Ashfall", "Unnamed", 0, null);
        var problems = Validation.Problems(bad).ToList();
        if (problems.Count < 3) return false;
        return problems.All(p => !string.IsNullOrWhiteSpace(p) && p.Length > 8);
    }

    /// Load = migrate + validate, and a save that migrates but is nonsense must
    /// still fail. This is the check that a two-gate design actually has two.
    public static bool LoadRunsBothGates()
    {
        // Migrates fine, but the name is empty.
        var v1 = new ArchiveV1("", 10);
        var r = Validation.Load(v1);
        if (r.Succeeded) return false;
        if (r.Problem is null || !r.Problem.Contains("name")) return false;

        var good = new ArchiveV1("Aldis", 10);
        return Validation.Load(good).Succeeded;
    }

    /// Every migration must describe what it did, so a load can be explained to
    /// a player whose save has changed shape underneath them.
    public static bool EveryMigrationExplainsItself()
    {
        if (Migrations.All.Any(m => string.IsNullOrWhiteSpace(m.What))) return false;
        var r = Migrations.Upgrade(new ArchiveV1("A", 1), out var applied);
        if (!r.Succeeded) return false;
        return applied.All(a => a.Contains("->") && a.Length > 12);
    }

    public static (int Passed, int Total) RunAll()
    {
        var checks = new (string Name, Func<bool> Fn)[]
        {
            (nameof(TheChainIsUnbroken), TheChainIsUnbroken),
            (nameof(TheOldestSaveStillLoads), TheOldestSaveStillLoads),
            (nameof(EveryVersionLoads), EveryVersionLoads),
            (nameof(AFutureSaveIsRefused), AFutureSaveIsRefused),
            (nameof(AFailedLoadIsNotAValue), AFailedLoadIsNotAValue),
            (nameof(AnOldSaveIsNotTreatedAsNeverPlayed), AnOldSaveIsNotTreatedAsNeverPlayed),
            (nameof(StandingIsDerivedNotDefaulted), StandingIsDerivedNotDefaulted),
            (nameof(MemoriesSurviveTheJourney), MemoriesSurviveTheJourney),
            (nameof(MigrationInventsNothing), MigrationInventsNothing),
            (nameof(UpgradingACurrentSaveIsANoop), UpgradingACurrentSaveIsANoop),
            (nameof(ValidationCatchesNonsense), ValidationCatchesNonsense),
            (nameof(ProblemsAreExplained), ProblemsAreExplained),
            (nameof(LoadRunsBothGates), LoadRunsBothGates),
            (nameof(EveryMigrationExplainsItself), EveryMigrationExplainsItself),
        };

        int passed = 0;
        foreach (var (name, fn) in checks)
        {
            bool ok;
            try { ok = fn(); }
            catch (Exception e) { Console.WriteLine($"  THREW {name}: {e.Message}"); ok = false; }
            if (ok) passed++;
            else Console.WriteLine($"  FAIL {name}");
        }
        return (passed, checks.Length);
    }
}
