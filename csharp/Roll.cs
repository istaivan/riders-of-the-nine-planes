// =============================================================================
// THE ROLL — what survives a run, and what the next one inherits.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `Saga.cs` turns one run into a story. This decides what of that story
// OUTLIVES the run — which houses remember you, which feuds are still open when
// you come back, and which deeds are on the roll for good.
//
// The distinction matters because it is the difference between a score screen
// and a world. A score screen is a number you look at once. A roll is a thing
// the next run reads before it starts.
//
//   `records + with`     A `Standing` is immutable and every change produces a
//                        NEW one via `with`. History is therefore append-only
//                        by construction rather than by discipline.
//   `IComparable<T>`     Entries have one ordering, defined once, so the roll
//                        cannot be sorted two different ways in two places.
//   `IEquatable<T>`      Value equality on the entry key, so a house is the
//                        same house across runs.
//   `generics + where`   `Ledger<TKey, TValue>` is one accumulate-and-merge
//                        structure used for houses, feuds and deeds alike.
//   `LINQ`               The inheritance rules — what carries over — are
//                        queries, and they read as the rules they are.
//   `pattern matching`   How a memory decays depends on what kind of memory it
//                        is, and that is a switch over patterns.
//   `init-only`          Fields settable at construction and never after.
//   `nullable refs`      "This house has no memory of you" is in the type.
//   `IEnumerable/yield`  Merging two rolls streams rather than materialising.
//
// THE RULE THIS FILE ENFORCES:
//
//     GOODWILL FADES. GRUDGES DO NOT.
//
// A house that liked you forgets, slowly, if you never come back. A house you
// wronged remembers until something is done about it. That asymmetry is the
// whole reason a persistent roll is interesting rather than merely persistent —
// symmetric decay would just be a number drifting toward zero.
// =============================================================================

namespace Rider;

// -----------------------------------------------------------------------------
// 0. WHAT IS REMEMBERED
// -----------------------------------------------------------------------------

public enum Memory
{
    /// Ordinary regard. Fades if you stay away.
    Goodwill,
    /// A wrong done to them. Does not fade; must be settled.
    Grudge,
    /// A debt they owe YOU. Fades, but slowly — people are better at
    /// remembering what they are owed than what they owe.
    Favour,
    /// A formal obligation with a date. The Chancery's business.
    Bond,
    /// On the roll for good. Never fades, never settles.
    Deed,
}

/// One thing one party remembers about you.
///
/// TECHNIQUE: a record with `init`-only members. Constructed complete, changed
/// only by `with`, so nothing can quietly mutate a memory after the fact.
public sealed record Trace(int Party, string PartyName, Memory Kind, int Weight, int Turn)
    : IComparable<Trace>
{
    /// How many runs this has survived. A grudge that has followed you across
    /// three runs is a different thing from one you picked up yesterday.
    public int Age { get; init; }

    public string Note { get; init; } = "";

    /// TECHNIQUE: IComparable, defined ONCE. Heaviest first, oldest first on a
    /// tie, then by party so two machines order a roll identically.
    public int CompareTo(Trace? other)
    {
        if (other is null) return -1;
        int byWeight = Math.Abs(other.Weight).CompareTo(Math.Abs(Weight));
        if (byWeight != 0) return byWeight;
        int byAge = other.Age.CompareTo(Age);
        if (byAge != 0) return byAge;
        return Party.CompareTo(other.Party);
    }

    /// What a run's end does to this memory.
    ///
    /// TECHNIQUE: a switch expression over patterns. The asymmetry the whole
    /// file exists for lives in these six lines: goodwill decays, grudges do
    /// not, and a deed is permanent.
    public Trace Weather() => Kind switch
    {
        Memory.Goodwill => this with { Weight = Shrink(Weight, 3), Age = Age + 1 },
        Memory.Favour => this with { Weight = Shrink(Weight, 1), Age = Age + 1 },
        // A grudge does not fade. It hardens: a wrong nobody has answered for
        // is a wrong that looks worse every year.
        Memory.Grudge => this with { Weight = Weight - 1, Age = Age + 1 },
        Memory.Bond => this with { Age = Age + 1 },
        Memory.Deed => this with { Age = Age + 1 },
        _ => this with { Age = Age + 1 },
    };

    private static int Shrink(int v, int by)
    {
        if (v > 0) return Math.Max(0, v - by);
        if (v < 0) return Math.Min(0, v + by);
        return 0;
    }

    /// A memory worth carrying at all.
    public bool Persists => Kind is Memory.Grudge or Memory.Bond or Memory.Deed
                            || Weight != 0;
}

// -----------------------------------------------------------------------------
// 1. A LEDGER
//
// TECHNIQUE: generics with constraints. One accumulate-and-merge structure,
// used for houses, for feuds and for deeds, rather than three near-copies.
// -----------------------------------------------------------------------------

public sealed class Ledger<TKey, TValue>
    where TKey : notnull
    where TValue : class
{
    private readonly Dictionary<TKey, TValue> _items = new();
    private readonly Func<TValue, TValue, TValue> _merge;

    public Ledger(Func<TValue, TValue, TValue> merge) => _merge = merge;

    public int Count => _items.Count;
    public IEnumerable<TKey> Keys => _items.Keys;
    public IEnumerable<TValue> Values => _items.Values;

    /// Add, merging with whatever is already under that key. The merge function
    /// is supplied once at construction so that no caller can accidentally use
    /// a different rule than another caller.
    public void Add(TKey key, TValue value)
    {
        _items[key] = _items.TryGetValue(key, out var existing)
            ? _merge(existing, value)
            : value;
    }

    /// TECHNIQUE: nullable reference types. "There is nothing under this key" is
    /// in the return type, so the caller cannot forget the case.
    public TValue? Find(TKey key) => _items.TryGetValue(key, out var v) ? v : null;

    public bool Remove(TKey key) => _items.Remove(key);

    public void Clear() => _items.Clear();

    public IEnumerable<TValue> Where(Func<TValue, bool> pred)
        => _items.Values.Where(pred);

    /// TECHNIQUE: yield return. Merging two ledgers streams rather than
    /// building a third dictionary the caller may not want.
    public IEnumerable<KeyValuePair<TKey, TValue>> MergedWith(Ledger<TKey, TValue> other)
    {
        foreach (var kv in _items)
        {
            var theirs = other.Find(kv.Key);
            yield return theirs is null
                ? kv
                : new KeyValuePair<TKey, TValue>(kv.Key, _merge(kv.Value, theirs));
        }
        foreach (var kv in other._items)
        {
            if (!_items.ContainsKey(kv.Key)) yield return kv;
        }
    }
}

// -----------------------------------------------------------------------------
// 2. THE ROLL
// -----------------------------------------------------------------------------

public sealed class Roll
{
    private readonly Ledger<(int Party, Memory Kind), Trace> _traces;

    public Roll()
    {
        // Two memories of the same kind about the same party combine by adding
        // their weight and keeping the older date — because when a grudge
        // STARTED is what makes it a feud rather than an argument.
        _traces = new Ledger<(int, Memory), Trace>((a, b) => a with
        {
            Weight = a.Weight + b.Weight,
            Turn = Math.Min(a.Turn, b.Turn),
            Age = Math.Max(a.Age, b.Age),
            Note = string.IsNullOrEmpty(b.Note) ? a.Note : b.Note,
        });
    }

    public int Count => _traces.Count;

    public IEnumerable<Trace> Traces => _traces.Values;

    public void Remember(Trace t) => _traces.Add((t.Party, t.Kind), t);

    public void Clear() => _traces.Clear();

    public Trace? Of(int party, Memory kind) => _traces.Find((party, kind));

    /// How a party feels about you overall, or null if they have never heard of
    /// you — which is a different thing from feeling neutral, and the type says so.
    public int? Regard(int party)
    {
        var mine = _traces.Where(t => t.Party == party).ToList();
        if (mine.Count == 0) return null;
        return mine.Sum(t => t.Weight);
    }

    public IEnumerable<Trace> Grudges =>
        _traces.Where(t => t.Kind == Memory.Grudge).Order();

    public IEnumerable<Trace> Deeds =>
        _traces.Where(t => t.Kind == Memory.Deed).Order();

    public IEnumerable<Trace> OpenBonds =>
        _traces.Where(t => t.Kind == Memory.Bond).Order();

    /// Everyone who will not deal with you. The single most consequential query
    /// in the file: it decides which halls open next run.
    public IEnumerable<int> Barred =>
        _traces.Where(t => t.Kind == Memory.Grudge && t.Weight <= -20)
               .Select(t => t.Party)
               .Distinct()
               .Order();

    /// Settle a grudge. Costs whatever it costs elsewhere; here it simply ends.
    public bool Settle(int party)
    {
        var g = _traces.Find((party, Memory.Grudge));
        if (g is null) return false;
        _traces.Remove((party, Memory.Grudge));
        // Settling a grudge leaves a mark, and it should: a house that had to
        // be paid off does not go back to neutral, it goes to wary.
        Remember(new Trace(party, g.PartyName, Memory.Goodwill, -2, g.Turn)
        {
            Note = "settled, and not forgotten",
        });
        return true;
    }

    /// End of run. Everything weathers, and whatever no longer persists is
    /// dropped — the roll must not grow without bound across a hundred runs.
    public int CloseTheRun()
    {
        var weathered = _traces.Values.Select(t => t.Weather()).ToList();
        _traces.Clear();
        int kept = 0;
        foreach (var t in weathered)
        {
            if (!t.Persists) continue;
            _traces.Add((t.Party, t.Kind), t);
            kept++;
        }
        return kept;
    }
}

// -----------------------------------------------------------------------------
// 3. WHAT A SAGA LEAVES BEHIND
//
// TECHNIQUE: LINQ + pattern matching. The inheritance rules ARE queries, and
// writing them as queries is what makes them auditable.
// -----------------------------------------------------------------------------

public static class Inheritance
{
    /// Turn a finished run into the memories it leaves.
    public static IEnumerable<Trace> Distil(Saga saga)
    {
        // Anyone you fought and lost to holds a grudge only if they had reason;
        // being beaten is not itself a grievance. Beating somebody IS.
        foreach (var u in saga.OfKind<Unhorsing>())
        {
            yield return new Trace(u.Whom, u.WhomName, Memory.Grudge,
                                   u.InLists ? -12 : -6, u.Turn)
            {
                Note = u.InLists ? "unhorsed in front of witnesses" : "unhorsed on the road",
            };
        }

        // Refusing a covetous demand makes a lasting enemy. Giving in does not —
        // it makes you a source of things, which is worse in a different way.
        foreach (var c in saga.OfKind<Coveted>())
        {
            yield return c.Surrendered
                ? new Trace(c.By, c.ByName, Memory.Goodwill, 3, c.Turn)
                  { Note = $"took {c.Item}, and remembers you as obliging" }
                : new Trace(c.By, c.ByName, Memory.Grudge, -9, c.Turn)
                  { Note = $"was refused {c.Item}" };
        }

        foreach (var g in saga.OfKind<Gifted>())
            yield return new Trace(g.By, g.ByName, Memory.Favour, 6, g.Turn)
                { Note = $"gave you {g.Item}, and knows it" };

        foreach (var k in saga.OfKind<Kept>())
            yield return new Trace(k.To, k.ToName, Memory.Goodwill,
                                   k.Late > 0 ? 4 : 9, k.Turn)
                { Note = k.Late > 0 ? "kept faith, eventually" : "kept faith" };

        foreach (var b in saga.OfKind<Broke>())
            yield return new Trace(b.To, b.ToName, Memory.Grudge, -18, b.Turn)
                { Note = "broke faith, and it is on record" };

        // An unsettled promise becomes a BOND that the next run inherits — the
        // Chancery does not close its books because you stopped playing.
        foreach (var p in saga.Outstanding())
            yield return new Trace(p.To, p.ToName, Memory.Bond, -5, p.Turn)
                { Note = $"unsettled: {p.What}, due turn {p.DueBy}" };

        // A seat taken is permanent, and is the one thing here that can never
        // decay. This is the roadmap's hidden ascent, leaving its first mark.
        foreach (var s in saga.OfKind<Seated>())
            yield return new Trace(0, "the Assize", Memory.Deed, 25 + s.Ground, s.Turn)
                { Note = $"seated at {s.Where}" };
    }

    /// Carry a finished run into a roll, then close the run.
    public static int Carry(Saga saga, Roll roll)
    {
        foreach (var t in Distil(saga)) roll.Remember(t);
        return roll.CloseTheRun();
    }
}

// -----------------------------------------------------------------------------
// 4. WHAT THE NEXT RUN SEES
// -----------------------------------------------------------------------------

public sealed record Prospect(int Party, string Name, int Regard, bool Barred, string Because);

public static class Prospects
{
    /// The briefing at the start of a run: who you are meeting again, and how
    /// it is likely to go.
    public static IEnumerable<Prospect> Brief(Roll roll)
    {
        var barred = roll.Barred.ToHashSet();
        return roll.Traces
            .GroupBy(t => t.Party)
            .Select(g =>
            {
                int regard = g.Sum(t => t.Weight);
                var worst = g.OrderBy(t => t.Weight).First();
                return new Prospect(
                    g.Key,
                    g.First().PartyName,
                    regard,
                    barred.Contains(g.Key),
                    Explain(worst, regard));
            })
            .OrderBy(p => p.Regard)
            .ThenBy(p => p.Party);
    }

    private static string Explain(Trace worst, int regard) => (worst.Kind, regard) switch
    {
        (Memory.Grudge, <= -20) => $"will not deal with you at all: {worst.Note}",
        (Memory.Grudge, _) => $"has not forgotten: {worst.Note}",
        (Memory.Bond, _) => $"is owed, and the date has passed: {worst.Note}",
        (Memory.Favour, _) => $"considers you in their debt: {worst.Note}",
        (Memory.Deed, _) => $"knows what you did: {worst.Note}",
        (_, > 10) => "will be glad to see you",
        (_, < 0) => "would rather you rode on",
        _ => "barely remembers you",
    };
}

// -----------------------------------------------------------------------------
// 5. SELF-CHECKS
//
// Runnable in a plain console harness — see the note at the top of Saga.cs
// about why the browser bridge lives in its own file.
// -----------------------------------------------------------------------------

public static class RollChecks
{
    private static Saga MakeSaga()
    {
        var s = new Saga();
        s.Record(new Rode(1, 0, 500, "gallop"));
        s.Record(new Unhorsed(2, 0, 7, "Corran Marchwarden", true));
        s.Record(new Gifted(3, 1, 4, "Bree of Nine Wells", "a rime charm"));
        s.Record(new Promised(4, 1, 4, "Bree of Nine Wells", 9, "return the charm"));
        s.Record(new Coveted(5, 1, 7, "Corran Marchwarden", "your mail shirt", false));
        s.Record(new Unhorsing(6, 2, 7, "Corran Marchwarden", true));
        s.Record(new Coveted(7, 2, 7, "Corran Marchwarden", "your lance", false));
        s.Record(new Kept(8, 2, 4, "Bree of Nine Wells", 0));
        s.Record(new Named(9, 2, "Ashfall", "herald"));
        return s;
    }

    /// A nemesis must be someone who turned up repeatedly AND left you worse off.
    ///
    /// THIS CHECK FIRST ASSERTED THE OPPOSITE AND WAS WRONG, which is worth
    /// keeping. It expected `MakeSaga` to have a nemesis in Corran, because he
    /// appears four times and unhorses you at the start. But over the run you
    /// refuse him twice and unhorse him back: you finish TEN AHEAD of him. He
    /// is not your nemesis — you are his. The query was right and the
    /// expectation was sentimental.
    ///
    /// So the check now pins down the definition from both sides, which is what
    /// it should have done in the first place: a rival you came out ahead of is
    /// NOT a nemesis however many times you met, and a rival who genuinely cost
    /// you IS, provided it happened more than once.
    public static bool NemesisNeedsAHistory()
    {
        // Came out ahead of him: not a nemesis, despite four meetings.
        var even = MakeSaga();
        var cast = even.Cast().FirstOrDefault(c => c.Id == 7);
        if (cast.Times < 2) return false;
        if (cast.Net <= 0) return false;                     // you really did win
        if (even.Nemesis()?.Id == 7) return false;

        // A rival who beat you twice and was never repaid IS one.
        var bad = new Saga();
        bad.Record(new Unhorsed(1, 0, 3, "Delve the Younger", true));
        bad.Record(new Unhorsed(6, 1, 3, "Delve the Younger", true));
        var n = bad.Nemesis();
        if (n is null) return false;
        if (n.Value.Id != 3 || n.Value.Times < 2 || n.Value.Net >= 0) return false;

        // And one bad meeting is bad luck, not a story.
        var thin = new Saga();
        thin.Record(new Unhorsed(1, 0, 3, "Somebody", false));
        return thin.Nemesis() is null;
    }

    /// The revenge join must find the shape, and must not find it backwards.
    public static bool RevengeIsFoundAndOnlyForwards()
    {
        var s = MakeSaga();
        var r = s.Revenges().ToList();
        if (r.Count != 1) return false;
        if (r[0].Who != "Corran Marchwarden") return false;
        if (r[0].Fell >= r[0].Repaid) return false;

        // Reverse the order: unhorsing them BEFORE they unhorse you is not a
        // revenge, and must not be reported as one.
        var back = new Saga();
        back.Record(new Unhorsing(1, 0, 7, "Corran", true));
        back.Record(new Unhorsed(5, 0, 7, "Corran", true));
        return back.Revenges().Any() == false;
    }

    /// An unsettled promise is outstanding; a kept one is not.
    public static bool OutstandingTracksSettlement()
    {
        var s = new Saga();
        s.Record(new Promised(1, 0, 4, "Bree", 9, "a charm"));
        if (s.Outstanding().Count() != 1) return false;
        s.Record(new Kept(5, 0, 4, "Bree", 0));
        if (s.Outstanding().Any()) return false;
        // Breaking it also settles it — badly, but settles it.
        var t = new Saga();
        t.Record(new Promised(1, 0, 4, "Bree", 9, "a charm"));
        t.Record(new Broke(5, 0, 4, "Bree"));
        return !t.Outstanding().Any();
    }

    /// A gift followed by a demand from the same party is the soured-gift shape.
    public static bool SouredGiftsAreFound()
    {
        var s = MakeSaga();
        // Bree gave a charm and never demanded anything: not soured.
        // Corran demanded twice but gave nothing: also not soured.
        if (s.SouredGifts().Any()) return false;

        var t = new Saga();
        t.Record(new Gifted(1, 0, 9, "A Lord", "a device"));
        t.Record(new Coveted(6, 0, 9, "A Lord", "a device", true));
        var found = t.SouredGifts().ToList();
        return found.Count == 1 && found[0].Given < found[0].Claimed;
    }

    /// THE CENTRAL ASYMMETRY: goodwill fades, grudges do not.
    public static bool GoodwillFadesAndGrudgesDoNot()
    {
        var roll = new Roll();
        roll.Remember(new Trace(1, "A Friend", Memory.Goodwill, 12, 1));
        roll.Remember(new Trace(2, "An Enemy", Memory.Grudge, -12, 1));

        for (int i = 0; i < 5; i++) roll.CloseTheRun();

        var friend = roll.Of(1, Memory.Goodwill);
        var enemy = roll.Of(2, Memory.Grudge);

        // The friend has faded toward nothing — possibly all the way, which is
        // why this checks the value rather than the presence.
        int friendly = friend?.Weight ?? 0;
        if (friendly >= 12) return false;
        // The enemy has not. If anything they are worse.
        if (enemy is null) return false;
        return enemy.Weight <= -12;
    }

    /// The roll must not grow without bound. Faded goodwill is dropped.
    public static bool TheRollDoesNotGrowForever()
    {
        var roll = new Roll();
        for (int i = 0; i < 40; i++)
            roll.Remember(new Trace(i, $"Party {i}", Memory.Goodwill, 3, 1));
        int before = roll.Count;
        for (int i = 0; i < 10; i++) roll.CloseTheRun();
        return roll.Count < before && roll.Count == 0;
    }

    /// A permanent deed is permanent.
    public static bool DeedsArePermanent()
    {
        var roll = new Roll();
        roll.Remember(new Trace(0, "the Assize", Memory.Deed, 30, 1));
        for (int i = 0; i < 50; i++) roll.CloseTheRun();
        var d = roll.Of(0, Memory.Deed);
        return d is not null && d.Weight == 30 && d.Age >= 50;
    }

    /// Settling a grudge ends it but leaves a mark.
    public static bool SettlingLeavesAMark()
    {
        var roll = new Roll();
        roll.Remember(new Trace(5, "A Lord", Memory.Grudge, -25, 1));
        if (!roll.Barred.Contains(5)) return false;
        if (!roll.Settle(5)) return false;
        if (roll.Of(5, Memory.Grudge) is not null) return false;
        if (roll.Barred.Contains(5)) return false;
        // But they are not back to neutral.
        var regard = roll.Regard(5);
        return regard is not null && regard < 0;
    }

    /// Someone who has never met you returns null, not zero. Those are
    /// different facts and the type keeps them apart.
    public static bool AStrangerIsNotNeutral()
    {
        var roll = new Roll();
        roll.Remember(new Trace(1, "Known", Memory.Goodwill, 5, 1));
        if (roll.Regard(99) is not null) return false;
        return roll.Regard(1) is not null;
    }

    /// Carrying a saga forward must produce the memories the run earned.
    public static bool CarryProducesTheRightMemories()
    {
        var s = MakeSaga();
        var roll = new Roll();
        Inheritance.Carry(s, roll);

        // Corran was unhorsed by you AND refused twice: a firm grudge.
        var g = roll.Of(7, Memory.Grudge);
        if (g is null || g.Weight >= 0) return false;
        // Bree gave you something and you kept faith: goodwill and a favour.
        if (roll.Of(4, Memory.Goodwill) is null) return false;
        if (roll.Of(4, Memory.Favour) is null) return false;
        // The promise was kept, so there is no outstanding bond.
        return roll.Of(4, Memory.Bond) is null;
    }

    /// An unsettled promise becomes a bond the next run inherits.
    public static bool UnsettledPromisesBecomeBonds()
    {
        var s = new Saga();
        s.Record(new Promised(1, 0, 4, "Bree", 9, "a charm"));
        var roll = new Roll();
        Inheritance.Carry(s, roll);
        return roll.Of(4, Memory.Bond) is not null;
    }

    /// The briefing must explain itself. A prospect with no reason attached is
    /// a number the player cannot act on.
    public static bool EveryProspectExplainsItself()
    {
        var s = MakeSaga();
        var roll = new Roll();
        Inheritance.Carry(s, roll);
        var brief = Prospects.Brief(roll).ToList();
        if (brief.Count == 0) return false;
        return brief.All(p => !string.IsNullOrWhiteSpace(p.Because)
                              && !string.IsNullOrWhiteSpace(p.Name));
    }

    /// Ordering must be total and deterministic — the roll is shown to the
    /// player and must not shuffle between runs.
    public static bool OrderingIsDeterministic()
    {
        string Render()
        {
            var roll = new Roll();
            Inheritance.Carry(MakeSaga(), roll);
            return string.Join("|", Prospects.Brief(roll).Select(p => $"{p.Party}:{p.Regard}"));
        }
        return Render() == Render();
    }

    /// A saga tells itself without throwing, at any length, including none.
    public static bool TheTellingSurvivesAnyLength()
    {
        if (!new Saga().Tell().Any()) return false;
        var s = MakeSaga();
        var lines = s.Tell().ToList();
        if (lines.Count < 4) return false;
        return lines.All(l => !string.IsNullOrWhiteSpace(l));
    }

    /// Tones must cover every deed kind. A deed that falls through to Quiet
    /// when it should not is how a story loses its best moment.
    public static bool EveryDeedHasAConsideredTone()
    {
        var deeds = new Deed[]
        {
            new Rode(1, 0, 500, "gallop"),
            new Unhorsed(1, 0, 1, "x", true),
            new Unhorsing(1, 0, 1, "x", true),
            new Coveted(1, 0, 1, "x", "y", true),
            new Coveted(1, 0, 1, "x", "y", false),
            new Gifted(1, 0, 1, "x", "y"),
            new Promised(1, 0, 1, "x", 5, "y"),
            new Kept(1, 0, 1, "x", 0),
            new Kept(1, 0, 1, "x", 3),
            new Broke(1, 0, 1, "x"),
            new Named(1, 0, "x", "y"),
            new Seated(1, 0, "x", 5),
            new Lost(1, 0, "x", 5),
            new Refused(1, 0, 1, "x", "y"),
        };
        // Every one must have a weight that is not accidentally zero except
        // where zero is the deliberate answer (a promise).
        foreach (var d in deeds)
        {
            if (d is Promised) continue;
            if (d.Weight == 0) return false;
            if (string.IsNullOrWhiteSpace(d.Plain)) return false;
        }
        // And at least four distinct tones must be reachable, or the tone
        // system is not saying anything.
        return deeds.Select(Tones.Of).Distinct().Count() >= 4;
    }

    /// The arc must distinguish a comeback from a collapse.
    public static bool TheArcKnowsUpFromDown()
    {
        var rise = new Saga();
        for (int i = 0; i < 4; i++) rise.Record(new Broke(i, 0, i, "x"));
        for (int i = 4; i < 8; i++) rise.Record(new Rode(i, 0, 100, "trot"));
        for (int i = 8; i < 12; i++) rise.Record(new Unhorsing(i, 0, i, "x", true));

        var fall = new Saga();
        for (int i = 0; i < 4; i++) fall.Record(new Unhorsing(i, 0, i, "x", true));
        for (int i = 4; i < 8; i++) fall.Record(new Rode(i, 0, 100, "trot"));
        for (int i = 8; i < 12; i++) fall.Record(new Broke(i, 0, i, "x"));

        return rise.Arc() == Tone.Triumphant && fall.Arc() == Tone.Ruinous;
    }

    public static (int Passed, int Total) RunAll()
    {
        var checks = new (string Name, Func<bool> Fn)[]
        {
            (nameof(NemesisNeedsAHistory), NemesisNeedsAHistory),
            (nameof(RevengeIsFoundAndOnlyForwards), RevengeIsFoundAndOnlyForwards),
            (nameof(OutstandingTracksSettlement), OutstandingTracksSettlement),
            (nameof(SouredGiftsAreFound), SouredGiftsAreFound),
            (nameof(GoodwillFadesAndGrudgesDoNot), GoodwillFadesAndGrudgesDoNot),
            (nameof(TheRollDoesNotGrowForever), TheRollDoesNotGrowForever),
            (nameof(DeedsArePermanent), DeedsArePermanent),
            (nameof(SettlingLeavesAMark), SettlingLeavesAMark),
            (nameof(AStrangerIsNotNeutral), AStrangerIsNotNeutral),
            (nameof(CarryProducesTheRightMemories), CarryProducesTheRightMemories),
            (nameof(UnsettledPromisesBecomeBonds), UnsettledPromisesBecomeBonds),
            (nameof(EveryProspectExplainsItself), EveryProspectExplainsItself),
            (nameof(OrderingIsDeterministic), OrderingIsDeterministic),
            (nameof(TheTellingSurvivesAnyLength), TheTellingSurvivesAnyLength),
            (nameof(EveryDeedHasAConsideredTone), EveryDeedHasAConsideredTone),
            (nameof(TheArcKnowsUpFromDown), TheArcKnowsUpFromDown),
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
