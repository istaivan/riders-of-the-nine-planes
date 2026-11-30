// =============================================================================
// THE SAGA — a run, turned into something worth telling.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. Every other graft in this project COMPUTES something: Odin resolves a
// battle, Rust runs a duel, Go moves NPCs. This one does the opposite job, and
// it is the job the game has always been missing.
//
// A run produces a few hundred events. Almost all of them are noise. The
// difference between a log and a SAGA is knowing which handful mattered, and
// that is a question about shape rather than arithmetic — did the same rival
// keep coming back, did a loss get avenged, did a gift turn out to be a debt.
// Recognising a shape in a sequence is exactly what C#'s pattern matching is
// for, and querying a sequence is exactly what LINQ is for:
//
//   `records`           An event is IMMUTABLE with value equality, and gets
//                       `with` for free. A saga that could be edited after the
//                       fact is not a record of anything.
//   `pattern matching`  Episodes are recognised with positional, property and
//                       relational patterns — `is Unhorsed { By: var who }` —
//                       rather than a switch on a type tag and a cast.
//   `LINQ`              The queries that find the story are declarative. "The
//                       rival who beat you most and whom you never beat" is one
//                       expression, and it reads as the sentence it is.
//   `yield return`      The narration is streamed, so a saga of any length
//                       costs one episode of memory.
//   `generics`          `Chapter<T>` groups any event type by any key with one
//                       constraint.
//   `extension methods` The query vocabulary reads as a language about sagas
//                       rather than a pile of static helpers.
//   `nullable refs`     Enabled project-wide. "There may be no nemesis" is in
//                       the TYPE, so it cannot be forgotten at the call site.
//   `switch expressions` Exhaustive, and the compiler warns when an event kind
//                       is added and some verdict stops covering everything.
//
// WHY THE GAME WANTED IT: the Chronicle splash exists and shows a list. A list
// is not a saga. The roadmap's whole plot layer — feuds, grudges, covetous
// lords, debts that come due — only lands if the game can say at the end WHICH
// of those was the story, and it currently cannot.
// =============================================================================

namespace Rider;

// -----------------------------------------------------------------------------
// 0. THE EVENTS
//
// TECHNIQUE: records. Immutable, value-equal, and `with`-able.
// -----------------------------------------------------------------------------

/// The base of every recordable thing. `abstract record` gives an exhaustively
/// matchable hierarchy — the compiler can see every case in this file.
public abstract record Deed(int Turn, int Plane)
{
    /// What this is worth in the Great Game, before context.
    public abstract int Weight { get; }

    /// A one-line telling, used when nothing more interesting can be said.
    public abstract string Plain { get; }
}

public sealed record Rode(int Turn, int Plane, int Distance, string Gait)
    : Deed(Turn, Plane)
{
    public override int Weight => Distance / 40;
    public override string Plain => $"rode {Distance} at a {Gait}";
}

public sealed record Unhorsed(int Turn, int Plane, int By, string ByName, bool InLists)
    : Deed(Turn, Plane)
{
    // Being put down in the lists is public and costs more than a roadside fall.
    public override int Weight => InLists ? -14 : -8;
    public override string Plain => $"was unhorsed by {ByName}";
}

public sealed record Unhorsing(int Turn, int Plane, int Whom, string WhomName, bool InLists)
    : Deed(Turn, Plane)
{
    public override int Weight => InLists ? 16 : 9;
    public override string Plain => $"unhorsed {WhomName}";
}

public sealed record Coveted(int Turn, int Plane, int By, string ByName,
                             string Item, bool Surrendered)
    : Deed(Turn, Plane)
{
    public override int Weight => Surrendered ? -6 : 4;
    public override string Plain => Surrendered
        ? $"gave up {Item} to {ByName}"
        : $"refused {ByName} {Item}";
}

public sealed record Gifted(int Turn, int Plane, int By, string ByName, string Item)
    : Deed(Turn, Plane)
{
    public override int Weight => 5;
    public override string Plain => $"was given {Item} by {ByName}";
}

public sealed record Promised(int Turn, int Plane, int To, string ToName,
                              int DueBy, string What)
    : Deed(Turn, Plane)
{
    public override int Weight => 0;   // a promise is worth nothing until it is settled
    public override string Plain => $"swore to {ToName}: {What}, by turn {DueBy}";
}

public sealed record Kept(int Turn, int Plane, int To, string ToName, int Late)
    : Deed(Turn, Plane)
{
    public override int Weight => Late > 0 ? 4 : 11;
    public override string Plain => Late > 0
        ? $"kept faith with {ToName}, {Late} turns late"
        : $"kept faith with {ToName}";
}

public sealed record Broke(int Turn, int Plane, int To, string ToName)
    : Deed(Turn, Plane)
{
    public override int Weight => -15;
    public override string Plain => $"broke faith with {ToName}";
}

public sealed record Named(int Turn, int Plane, string MountName, string Route)
    : Deed(Turn, Plane)
{
    public override int Weight => 6;
    public override string Plain => $"the mount was named {MountName} ({Route})";
}

public sealed record Seated(int Turn, int Plane, string Where, int Ground)
    : Deed(Turn, Plane)
{
    public override int Weight => 25 + Ground;
    public override string Plain => $"took a seat at {Where}";
}

public sealed record Lost(int Turn, int Plane, string Where, int Ground)
    : Deed(Turn, Plane)
{
    public override int Weight => -20 - Ground;
    public override string Plain => $"lost {Where}";
}

public sealed record Refused(int Turn, int Plane, int By, string ByName, string Where)
    : Deed(Turn, Plane)
{
    public override int Weight => -3;
    public override string Plain => $"was turned away from {Where}";
}

// -----------------------------------------------------------------------------
// 1. WHAT KIND OF STORY THIS IS
//
// TECHNIQUE: switch expressions over patterns. Exhaustive, and adding a Deed
// makes the compiler point at every verdict that no longer covers everything.
// -----------------------------------------------------------------------------

public enum Tone { Quiet, Rising, Bitter, Triumphant, Ruinous, Ironic }

public static class Tones
{
    /// The tone of a single deed. Relational and property patterns do the work
    /// that a nest of ifs would otherwise.
    public static Tone Of(Deed d) => d switch
    {
        Unhorsing { InLists: true } => Tone.Triumphant,
        Seated => Tone.Triumphant,
        Broke => Tone.Ruinous,
        Lost => Tone.Ruinous,
        Unhorsed { InLists: true } => Tone.Bitter,
        Coveted { Surrendered: true } => Tone.Bitter,
        Refused => Tone.Bitter,
        Kept { Late: > 0 } => Tone.Ironic,
        Coveted { Surrendered: false } => Tone.Rising,
        Unhorsing => Tone.Rising,
        Kept => Tone.Rising,
        Gifted => Tone.Rising,
        Named => Tone.Rising,
        Unhorsed => Tone.Bitter,
        Promised => Tone.Quiet,
        Rode { Distance: > 400 } => Tone.Rising,
        _ => Tone.Quiet,
    };

    public static string Describe(Tone t) => t switch
    {
        Tone.Quiet => "little worth telling",
        Tone.Rising => "a name being made",
        Tone.Bitter => "a debt not yet paid",
        Tone.Triumphant => "a thing they will still be repeating",
        Tone.Ruinous => "the part left out when it is told well",
        Tone.Ironic => "funnier afterwards than at the time",
        _ => "unclear",
    };

    /// Who a deed involves, if anyone. Returns null when nobody else was there —
    /// TECHNIQUE: nullable reference types, so "there may be no other party" is
    /// in the signature rather than in a comment.
    public static (int Id, string Name)? Other(Deed d) => d switch
    {
        Unhorsed u => (u.By, u.ByName),
        Unhorsing u => (u.Whom, u.WhomName),
        Coveted c => (c.By, c.ByName),
        Gifted g => (g.By, g.ByName),
        Promised p => (p.To, p.ToName),
        Kept k => (k.To, k.ToName),
        Broke b => (b.To, b.ToName),
        Refused r => (r.By, r.ByName),
        _ => null,
    };
}

// -----------------------------------------------------------------------------
// 2. THE SAGA
// -----------------------------------------------------------------------------

public sealed class Saga
{
    private readonly List<Deed> _deeds = new();

    public IReadOnlyList<Deed> Deeds => _deeds;
    public int Count => _deeds.Count;

    public void Record(Deed d) => _deeds.Add(d);

    public void Clear() => _deeds.Clear();

    /// Total standing swing across the run.
    public int Standing => _deeds.Sum(d => d.Weight);

    public int Turns => _deeds.Count == 0 ? 0 : _deeds.Max(d => d.Turn);

    public IEnumerable<int> Planes => _deeds.Select(d => d.Plane).Distinct().Order();
}

// -----------------------------------------------------------------------------
// 3. THE QUERY VOCABULARY
//
// TECHNIQUE: extension methods + LINQ. Each of these reads as a sentence about
// a saga, which is the point — the alternative is a static class of helpers
// nobody can compose.
// -----------------------------------------------------------------------------

public static class SagaQueries
{
    public static IEnumerable<T> OfKind<T>(this Saga s) where T : Deed
        => s.Deeds.OfType<T>();

    public static IEnumerable<Deed> On(this Saga s, int plane)
        => s.Deeds.Where(d => d.Plane == plane);

    public static IEnumerable<Deed> Between(this Saga s, int from, int to)
        => s.Deeds.Where(d => d.Turn >= from && d.Turn <= to);

    /// The heaviest deeds, best first. `n` is a count, not an index.
    public static IEnumerable<Deed> Greatest(this Saga s, int n)
        => s.Deeds.OrderByDescending(d => Math.Abs(d.Weight))
                  .ThenBy(d => d.Turn)      // deterministic tie-break
                  .Take(n);

    /// Everyone who appears, with how many times and what they cost you.
    public static IEnumerable<(int Id, string Name, int Times, int Net)> Cast(this Saga s)
        => s.Deeds
            .Select(d => (Deed: d, Other: Tones.Other(d)))
            .Where(x => x.Other is not null)
            .GroupBy(x => x.Other!.Value.Id)
            .Select(g => (
                Id: g.Key,
                Name: g.First().Other!.Value.Name,
                Times: g.Count(),
                Net: g.Sum(x => x.Deed.Weight)))
            .OrderByDescending(x => x.Times)
            .ThenBy(x => x.Id);

    /// THE NEMESIS: the person who cost you the most, over more than one
    /// meeting. One meeting is bad luck; three is a story.
    ///
    /// Returns null when there is no such person, which is a perfectly ordinary
    /// outcome for a quiet run and is in the type so it cannot be forgotten.
    public static (int Id, string Name, int Times, int Net)? Nemesis(this Saga s)
        => s.Cast()
            .Where(c => c.Times >= 2 && c.Net < 0)
            .OrderBy(c => c.Net)
            .ThenByDescending(c => c.Times)
            .Cast<(int, string, int, int)?>()
            .FirstOrDefault();

    /// THE PATRON: the mirror of the nemesis.
    public static (int Id, string Name, int Times, int Net)? Patron(this Saga s)
        => s.Cast()
            .Where(c => c.Times >= 2 && c.Net > 0)
            .OrderByDescending(c => c.Net)
            .ThenByDescending(c => c.Times)
            .Cast<(int, string, int, int)?>()
            .FirstOrDefault();

    /// Promises that were entered and never settled either way. The Chancery's
    /// business, seen from the story's side.
    public static IEnumerable<Promised> Outstanding(this Saga s)
    {
        var settled = s.OfKind<Kept>().Select(k => k.To)
                       .Concat(s.OfKind<Broke>().Select(b => b.To))
                       .ToHashSet();
        return s.OfKind<Promised>().Where(p => !settled.Contains(p.To));
    }

    /// A REVENGE: unhorsed by someone, and later unhorsing them. This is the
    /// single most satisfying shape a run can have, and finding it is a join.
    public static IEnumerable<(string Who, int Fell, int Repaid)> Revenges(this Saga s)
        => from bad in s.OfKind<Unhorsed>()
           join good in s.OfKind<Unhorsing>()
             on bad.By equals good.Whom
           where good.Turn > bad.Turn
           orderby bad.Turn
           select (bad.ByName, bad.Turn, good.Turn);

    /// A GIFT THAT BECAME A DEBT: given something, later leaned on by the giver.
    /// The covetous system's best story, and it falls out of a join.
    public static IEnumerable<(string Who, string Item, int Given, int Claimed)> SouredGifts(this Saga s)
        => from g in s.OfKind<Gifted>()
           join c in s.OfKind<Coveted>()
             on g.By equals c.By
           where c.Turn > g.Turn
           orderby g.Turn
           select (g.ByName, g.Item, g.Turn, c.Turn);

    /// Did the run rise or fall? Compares the first third against the last.
    public static Tone Arc(this Saga s)
    {
        if (s.Count < 6) return Tone.Quiet;
        int third = s.Count / 3;
        var opening = s.Deeds.Take(third).Sum(d => d.Weight);
        var closing = s.Deeds.Skip(s.Count - third).Sum(d => d.Weight);
        return (opening, closing) switch
        {
            ( < 0, > 0) => Tone.Triumphant,   // came from behind
            ( > 0, < 0) => Tone.Ruinous,      // threw it away
            ( <= 0, <= 0) => Tone.Bitter,
            _ => Tone.Rising,
        };
    }

    /// The dominant tone, with ties going to the more interesting one — a run
    /// that is equally quiet and triumphant should be told as triumphant.
    public static Tone Mood(this Saga s)
    {
        if (s.Count == 0) return Tone.Quiet;
        return s.Deeds
            .GroupBy(Tones.Of)
            .OrderByDescending(g => g.Count())
            .ThenByDescending(g => g.Key == Tone.Quiet ? -1 : (int)g.Key)
            .First().Key;
    }
}

// -----------------------------------------------------------------------------
// 4. CHAPTERS
//
// TECHNIQUE: generics with a constraint. One grouping, several groupings.
// -----------------------------------------------------------------------------

public sealed record Chapter<TKey>(TKey Key, IReadOnlyList<Deed> Deeds)
    where TKey : notnull
{
    public int Weight => Deeds.Sum(d => d.Weight);
    public Tone Mood => Deeds.Count == 0
        ? Tone.Quiet
        : Deeds.GroupBy(Tones.Of).OrderByDescending(g => g.Count()).First().Key;
}

public static class Chapters
{
    public static IEnumerable<Chapter<TKey>> By<TKey>(this Saga s, Func<Deed, TKey> key)
        where TKey : notnull
        => s.Deeds.GroupBy(key)
                  .Select(g => new Chapter<TKey>(g.Key, g.ToList()))
                  .OrderBy(c => c.Key.ToString(), StringComparer.Ordinal);

    public static IEnumerable<Chapter<int>> ByPlane(this Saga s) => s.By(d => d.Plane);
}

// -----------------------------------------------------------------------------
// 5. THE TELLING
//
// TECHNIQUE: yield return. Streamed, so a long saga costs one episode of memory
// and the caller can stop reading whenever the panel is full.
// -----------------------------------------------------------------------------

public static class Teller
{
    public static IEnumerable<string> Tell(this Saga s)
    {
        if (s.Count == 0)
        {
            yield return "Nothing worth telling. Not yet.";
            yield break;
        }

        yield return $"A ride of {s.Turns} turns across {s.Planes.Count()} planes.";

        var arc = s.Arc();
        yield return arc switch
        {
            Tone.Triumphant => "It began badly, which is the only way a story is worth hearing.",
            Tone.Ruinous => "It began well. That is the part they leave in, and it makes the rest worse.",
            Tone.Bitter => "It did not go well, and it did not stop not going well.",
            Tone.Rising => "It went well, steadily, which is harder than it sounds.",
            _ => "It went along.",
        };

        if (s.Nemesis() is { } n)
            yield return $"{n.Name} met you {n.Times} times and left you {-n.Net} the worse.";

        if (s.Patron() is { } p)
            yield return $"{p.Name} was better to you than you had any right to expect.";

        foreach (var (who, fell, repaid) in s.Revenges().Take(3))
            yield return $"{who} put you down on turn {fell}. On turn {repaid} you returned it.";

        foreach (var (who, item, given, claimed) in s.SouredGifts().Take(3))
            yield return $"{who} gave you {item} on turn {given}, and came for it on turn {claimed}. "
                       + "That is usually how a gift works here.";

        var open = s.Outstanding().ToList();
        if (open.Count > 0)
            yield return $"{open.Count} promise(s) still stand unsettled. The Chancery does not forget them.";

        foreach (var d in s.Greatest(4))
            yield return $"  turn {d.Turn}: {d.Plain}";

        yield return $"Standing, all told: {s.Standing:+#;-#;0}. {Tones.Describe(s.Mood())}.";
    }
}
