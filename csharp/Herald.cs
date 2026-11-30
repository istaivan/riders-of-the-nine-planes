// =============================================================================
// THE HERALD — how what you did becomes what people think you did.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `Saga.cs` records what happened. `Roll.cs` decides what survives the
// run. Both of those are TRUE. This one is not, and that is its entire job.
//
// The Great Game is played by people who were not there. A lord three planes
// away does not know what you did at the ford; they know what somebody told
// somebody who told their steward. The gap between the deed and the report is
// where most of the politics in this game actually lives — a covetous lord
// coming for your mail shirt is acting on a RUMOUR of a mail shirt.
//
// So this is a pipeline that takes a true thing and degrades it, deliberately
// and reproducibly, and C# is the right language for it because a pipeline of
// transformations over a stream is what LINQ IS:
//
//   `IEnumerable` + `yield`  A dispatch travels hop by hop, and each hop is a
//                            step in a lazy pipeline. Nothing materialises the
//                            whole journey.
//   `records` + `with`       Each hop produces a NEW dispatch rather than
//                            mutating one — so the original is still there to
//                            compare against, which is how the distortion can
//                            be measured at all.
//   `LINQ`                   Aggregation, grouping and the "what does this
//                            house believe" query are all declarative.
//   `pattern matching`       How a claim distorts depends on what KIND of claim
//                            it is: numbers inflate, names corrupt, and a
//                            negative becomes a scandal.
//   `delegates`              The distortion rules are a composable list of
//                            functions, so adding one is adding a row.
//   `IEqualityComparer<T>`   Two reports are "the same rumour" if they are
//                            about the same subject, however differently they
//                            are worded — which is a custom equality.
//   `nullable refs`          "This house has heard nothing" is in the type.
//   `readonly struct`        `Hop` is a small value passed a great many times.
//
// THE RULE THIS FILE ENFORCES:
//
//     DISTANCE DISTORTS, AND IT ONLY EVER EXAGGERATES.
//
// A report never gets closer to the truth as it travels. That asymmetry is what
// makes a reputation something you have to tend rather than something you own,
// and it is why a quiet rider can arrive somewhere already infamous.
// =============================================================================

namespace Rider;

// -----------------------------------------------------------------------------
// 0. WHAT IS BEING SAID
// -----------------------------------------------------------------------------

public enum Claim
{
    /// A count of something: courses ridden, riders unhorsed. Inflates.
    Tally,
    /// A named party. Corrupts — the wrong name attaches to the right deed.
    Naming,
    /// A possession. Becomes grander with every retelling, which is exactly how
    /// the covetous system finds you.
    Holding,
    /// Something discreditable. Spreads faster and further than anything else.
    Scandal,
    /// A formal record — a herald's entry, an assize ruling. Does NOT distort,
    /// and that is what makes it worth having.
    Record,
}

/// One thing being said about you.
///
/// TECHNIQUE: a record, so every hop produces a new dispatch and the original
/// survives for comparison. If a hop mutated in place there would be no way to
/// measure how far a rumour had drifted.
public sealed record Dispatch(
    int Subject,
    string SubjectName,
    Claim Kind,
    string What,
    int Magnitude,
    int OriginPlane)
{
    /// How many hands this has passed through.
    public int Hops { get; init; }

    /// How far it has drifted from the truth, 0 for a first-hand account.
    public int Drift { get; init; }

    /// Who is currently carrying it.
    public int Bearer { get; init; }

    /// The true magnitude, kept so drift can be measured rather than guessed.
    public int Truth { get; init; }

    public bool FirstHand => Hops == 0;

    /// A dispatch nobody would bother repeating.
    public bool Stale => Hops > 6 && Kind != Claim.Scandal && Kind != Claim.Record;

    public string Tell() => Hops switch
    {
        0 => $"{SubjectName} {What}.",
        1 => $"They say {SubjectName} {What}.",
        <= 3 => $"It is said that {SubjectName} {What}.",
        _ => $"Everyone knows {SubjectName} {What} — though nobody can say who saw it.",
    };
}

/// One leg of a journey. TECHNIQUE: a readonly struct — small, copied often,
/// and never modified once made.
public readonly struct Hop
{
    public readonly int FromPlane;
    public readonly int ToPlane;
    public readonly int Teller;
    public readonly string TellerName;

    public Hop(int fromPlane, int toPlane, int teller, string tellerName)
    {
        FromPlane = fromPlane;
        ToPlane = toPlane;
        Teller = teller;
        TellerName = tellerName;
    }

    /// How far this leg carries the story. Crossing planes distorts far more
    /// than moving within one — the interplanar march is where a story stops
    /// having witnesses.
    public int Distance => FromPlane == ToPlane ? 1 : 3;
}

// -----------------------------------------------------------------------------
// 1. THE DISTORTIONS
//
// TECHNIQUE: delegates in a table. Each rule is a function, they compose in
// order, and adding a way for a story to go wrong is adding a row.
// -----------------------------------------------------------------------------

public delegate Dispatch Distortion(Dispatch d, Hop hop, int seed);

public static class Distortions
{
    /// Deterministic mixing, matching the mixer used across every other graft
    /// so that a rumour distorts the same way in the wasm build and the JS twin.
    public static uint Mix(uint seed, uint a, uint b)
    {
        unchecked
        {
            uint x = seed ^ (a * 374761393u) ^ (b * 668265263u);
            x *= 2246822519u;
            x ^= x >> 15;
            x *= 3266489917u;
            x ^= x >> 13;
            return x;
        }
    }

    /// Numbers grow. Never shrink — see the rule at the top of the file.
    public static readonly Distortion Inflate = (d, hop, seed) =>
    {
        if (d.Kind is not (Claim.Tally or Claim.Holding)) return d;
        uint r = Mix((uint)seed, (uint)d.Hops, (uint)hop.ToPlane);
        int bump = (int)(r % 3) * hop.Distance;
        if (bump == 0) return d;
        return d with { Magnitude = d.Magnitude + bump };
    };

    /// Names corrupt. The deed survives; the person it is attached to may not.
    public static readonly Distortion Misattribute = (d, hop, seed) =>
    {
        if (d.Kind != Claim.Naming) return d;
        uint r = Mix((uint)seed, (uint)(d.Hops + 7), (uint)hop.Teller);
        if (r % 4 != 0) return d;
        return d with
        {
            What = d.What + ", or someone very like them",
            Drift = d.Drift + hop.Distance,
        };
    };

    /// A scandal loses its qualifications. "Refused a lord" becomes "defied the
    /// Emperor" in four tellings, and there is no mechanism that walks it back.
    public static readonly Distortion Sharpen = (d, hop, seed) =>
    {
        if (d.Kind != Claim.Scandal) return d;
        uint r = Mix((uint)seed, (uint)(d.Hops + 13), (uint)hop.FromPlane);
        if (r % 3 == 0)
        {
            return d with
            {
                Magnitude = d.Magnitude - hop.Distance,
                Drift = d.Drift + hop.Distance,
            };
        }
        return d with { Drift = d.Drift + 1 };
    };

    /// A formal record does not drift. That is the whole reason a herald's
    /// entry is worth more than a good story.
    public static readonly Distortion Attest = (d, hop, seed) =>
        d.Kind == Claim.Record ? d : d;

    /// Everything gets vaguer with every hand it passes through.
    public static readonly Distortion Blur = (d, hop, seed) =>
    {
        if (d.Kind == Claim.Record) return d;
        return d with { Drift = d.Drift + hop.Distance };
    };

    /// The rules, in order.
    public static readonly IReadOnlyList<(string Name, Distortion Rule)> All =
        new (string, Distortion)[]
        {
            ("inflation", Inflate),
            ("misattribution", Misattribute),
            ("sharpening", Sharpen),
            ("attestation", Attest),
            ("blur", Blur),
        };
}

// -----------------------------------------------------------------------------
// 2. THE JOURNEY
//
// TECHNIQUE: yield return. A dispatch is followed hop by hop lazily, so a
// caller can stop as soon as it reaches the house they care about.
// -----------------------------------------------------------------------------

public static class Travel
{
    /// Carry a dispatch along a route, yielding its state after each hop.
    ///
    /// The original is never modified — each hop produces a new record — so the
    /// caller can compare the first and last and see exactly what the world did
    /// to the truth.
    public static IEnumerable<Dispatch> Carry(Dispatch d, IEnumerable<Hop> route, int seed)
    {
        var current = d with { Truth = d.Magnitude };
        foreach (var hop in route)
        {
            var next = current with
            {
                Hops = current.Hops + 1,
                Bearer = hop.Teller,
            };
            foreach (var (_, rule) in Distortions.All)
            {
                next = rule(next, hop, seed);
            }
            current = next;
            yield return current;
            if (current.Stale) yield break;
        }
    }

    /// What arrives at the far end, or the original if it never left.
    public static Dispatch Arrives(Dispatch d, IEnumerable<Hop> route, int seed)
        => Carry(d, route, seed).LastOrDefault() ?? d with { Truth = d.Magnitude };

    /// A plausible route between two planes: one hop per plane crossed, through
    /// whoever happens to be going that way.
    public static IEnumerable<Hop> Route(int from, int to, int tellers)
    {
        int step = from <= to ? 1 : -1;
        int teller = 1;
        for (int p = from; p != to; p += step)
        {
            yield return new Hop(p, p + step, teller, $"a traveller of plane {p}");
            teller = teller % Math.Max(1, tellers) + 1;
        }
    }
}

// -----------------------------------------------------------------------------
// 3. WHAT A HOUSE BELIEVES
// -----------------------------------------------------------------------------

/// Two dispatches are the SAME RUMOUR if they concern the same subject and the
/// same kind of claim, however differently worded.
///
/// TECHNIQUE: IEqualityComparer. The alternative — comparing the text — would
/// treat every retelling as a new rumour, and a house would believe six
/// contradictory things at once.
public sealed class SameRumour : IEqualityComparer<Dispatch>
{
    public static readonly SameRumour Instance = new();

    public bool Equals(Dispatch? a, Dispatch? b)
    {
        if (a is null || b is null) return ReferenceEquals(a, b);
        return a.Subject == b.Subject && a.Kind == b.Kind;
    }

    public int GetHashCode(Dispatch d) => HashCode.Combine(d.Subject, d.Kind);
}

public sealed class Opinion
{
    private readonly Dictionary<(int Subject, Claim Kind), Dispatch> _heard = new();

    public int Count => _heard.Count;
    public IEnumerable<Dispatch> Heard => _heard.Values;

    /// Hear something. A house believes the version it heard from the FEWEST
    /// hands — people do prefer a first-hand account when they can get one, and
    /// this is the only mechanism in the file that moves toward the truth.
    public void Hear(Dispatch d)
    {
        var key = (d.Subject, d.Kind);
        if (_heard.TryGetValue(key, out var existing) && existing.Hops <= d.Hops)
            return;
        _heard[key] = d;
    }

    /// What this house thinks, or null if they have heard nothing on the point.
    public Dispatch? Believes(int subject, Claim kind)
        => _heard.TryGetValue((subject, kind), out var d) ? d : null;

    /// How wrong this house is about somebody, in total.
    public int Misapprehension(int subject)
        => _heard.Values.Where(d => d.Subject == subject).Sum(d => d.Drift);

    /// Everything believed about somebody, worst distortion first.
    public IEnumerable<Dispatch> About(int subject)
        => _heard.Values
            .Where(d => d.Subject == subject)
            .OrderByDescending(d => d.Drift)
            .ThenBy(d => d.Kind);

    /// The single most damaging thing believed here.
    public Dispatch? WorstOf(int subject)
        => About(subject).Where(d => d.Magnitude < 0)
                         .OrderBy(d => d.Magnitude)
                         .FirstOrDefault();

    public void Forget(int subject)
    {
        var keys = _heard.Keys.Where(k => k.Subject == subject).ToList();
        foreach (var k in keys) _heard.Remove(k);
    }

    public void Clear() => _heard.Clear();
}

// -----------------------------------------------------------------------------
// 4. TURNING A RUN INTO RUMOURS
// -----------------------------------------------------------------------------

public static class Rumours
{
    /// What a run gives the heralds to talk about.
    public static IEnumerable<Dispatch> From(Saga saga, int subject, string subjectName)
    {
        var unhorsings = saga.OfKind<Unhorsing>().ToList();
        if (unhorsings.Count > 0)
        {
            yield return new Dispatch(subject, subjectName, Claim.Tally,
                $"has put {unhorsings.Count} riders on the ground",
                unhorsings.Count, unhorsings[0].Plane);
        }

        foreach (var c in saga.OfKind<Coveted>().Where(c => !c.Surrendered))
        {
            yield return new Dispatch(subject, subjectName, Claim.Scandal,
                $"refused {c.ByName} to their face", -6, c.Plane);
        }

        foreach (var g in saga.OfKind<Gifted>())
        {
            yield return new Dispatch(subject, subjectName, Claim.Holding,
                $"carries {g.Item}", 8, g.Plane);
        }

        foreach (var b in saga.OfKind<Broke>())
        {
            yield return new Dispatch(subject, subjectName, Claim.Scandal,
                $"broke faith with {b.ToName}", -12, b.Plane);
        }

        foreach (var n in saga.OfKind<Named>())
        {
            // A herald's naming is a RECORD and does not distort. That is the
            // mechanical reason a name from a herald is worth more than one you
            // gave yourself — it is the only claim that survives the journey.
            yield return new Dispatch(subject, subjectName,
                n.Route == "herald" ? Claim.Record : Claim.Naming,
                $"rides a mount called {n.MountName}", 4, n.Plane);
        }

        foreach (var s in saga.OfKind<Seated>())
        {
            yield return new Dispatch(subject, subjectName, Claim.Record,
                $"holds a seat at {s.Where}", 25, s.Plane);
        }
    }

    /// Spread a run's rumours across the planes and report what each one
    /// believes by the end.
    public static Dictionary<int, Opinion> Spread(
        Saga saga, int subject, string name, int planes, int seed)
    {
        var world = new Dictionary<int, Opinion>();
        for (int p = 0; p < planes; p++) world[p] = new Opinion();

        foreach (var d in From(saga, subject, name))
        {
            for (int p = 0; p < planes; p++)
            {
                var arrived = Travel.Arrives(d, Travel.Route(d.OriginPlane, p, 3), seed);
                world[p].Hear(arrived);
            }
        }
        return world;
    }
}

// -----------------------------------------------------------------------------
// 5. SELF-CHECKS
// -----------------------------------------------------------------------------

public static class HeraldChecks
{
    private static Dispatch Tally(int mag = 3) =>
        new(1, "the rider", Claim.Tally, "has unhorsed riders", mag, 0);

    private static Dispatch Formal() =>
        new(1, "the rider", Claim.Record, "holds a seat at Nine Wells", 25, 0);

    /// THE CENTRAL RULE: a report never becomes more accurate by travelling.
    public static bool DistanceOnlyEverExaggerates()
    {
        for (int seed = 0; seed < 60; seed++)
        {
            var d = Tally();
            var end = Travel.Arrives(d, Travel.Route(0, 5, 3), seed);
            if (end.Magnitude < d.Magnitude) return false;   // never shrinks
            if (end.Drift < 0) return false;
        }
        return true;
    }

    /// A formal record does not drift at all, however far it goes.
    public static bool ARecordSurvivesTheJourney()
    {
        for (int seed = 0; seed < 40; seed++)
        {
            var d = Formal();
            var end = Travel.Arrives(d, Travel.Route(0, 8, 4), seed);
            if (end.Magnitude != d.Magnitude) return false;
            if (end.Drift != 0) return false;
            if (end.What != d.What) return false;
        }
        return true;
    }

    /// Drift must actually accumulate for things that are not records —
    /// otherwise the whole mechanism is inert.
    public static bool RumoursActuallyDrift()
    {
        int drifted = 0;
        for (int seed = 0; seed < 40; seed++)
        {
            var d = Tally();
            var end = Travel.Arrives(d, Travel.Route(0, 6, 3), seed);
            if (end.Drift > 0) drifted++;
        }
        return drifted >= 35;
    }

    /// A first-hand account is undistorted. Zero hops, zero drift.
    public static bool FirstHandIsTrue()
    {
        var d = Tally();
        var end = Travel.Arrives(d, Array.Empty<Hop>(), 1);
        return end.Hops == 0 && end.Drift == 0
               && end.Magnitude == d.Magnitude && end.Truth == d.Magnitude;
    }

    /// The journey is deterministic. Two identical routes with the same seed
    /// must produce the same story, or nothing can be saved.
    public static bool TheSameRouteTellsTheSameStory()
    {
        for (int seed = 0; seed < 20; seed++)
        {
            var a = Travel.Arrives(Tally(), Travel.Route(0, 7, 3), seed);
            var b = Travel.Arrives(Tally(), Travel.Route(0, 7, 3), seed);
            if (a != b) return false;   // records have value equality
        }
        return true;
    }

    /// Crossing planes must distort more than moving within one.
    public static bool CrossingPlanesCostsMore()
    {
        int near = 0, far = 0;
        for (int seed = 0; seed < 40; seed++)
        {
            near += Travel.Arrives(Tally(), Travel.Route(0, 1, 3), seed).Drift;
            far += Travel.Arrives(Tally(), Travel.Route(0, 6, 3), seed).Drift;
        }
        return far > near;
    }

    /// A house prefers the account that came through fewer hands.
    public static bool AHousePrefersTheCloserAccount()
    {
        var o = new Opinion();
        var far = Travel.Arrives(Tally(), Travel.Route(0, 6, 3), 5);
        var near = Travel.Arrives(Tally(), Travel.Route(0, 1, 3), 5);
        o.Hear(far);
        o.Hear(near);
        var believed = o.Believes(1, Claim.Tally);
        if (believed is null) return false;
        if (believed.Hops != near.Hops) return false;
        // And hearing the far version again does not un-improve it.
        o.Hear(far);
        return o.Believes(1, Claim.Tally)!.Hops == near.Hops;
    }

    /// Two retellings of the same claim are the same rumour, not two.
    public static bool RetellingsAreOneRumour()
    {
        var a = Travel.Arrives(Tally(3), Travel.Route(0, 3, 3), 1);
        var b = Travel.Arrives(Tally(9), Travel.Route(0, 5, 3), 2);
        if (!SameRumour.Instance.Equals(a, b)) return false;
        if (SameRumour.Instance.GetHashCode(a) != SameRumour.Instance.GetHashCode(b))
            return false;

        var o = new Opinion();
        o.Hear(a);
        o.Hear(b);
        return o.Count == 1;
    }

    /// A house that has heard nothing returns null, not a neutral opinion.
    public static bool SilenceIsNotNeutrality()
    {
        var o = new Opinion();
        if (o.Believes(1, Claim.Tally) is not null) return false;
        o.Hear(Tally());
        return o.Believes(1, Claim.Tally) is not null
               && o.Believes(2, Claim.Tally) is null;
    }

    /// A scandal must reach further than a tally — that is what makes it a
    /// scandal, and the `Stale` rule is where it lives.
    public static bool ScandalOutlastsGoodNews()
    {
        var tally = Tally() with { Hops = 8 };
        var scandal = new Dispatch(1, "x", Claim.Scandal, "broke faith", -9, 0) { Hops = 8 };
        return tally.Stale && !scandal.Stale;
    }

    /// The whole pipeline, from a run to what a distant plane believes.
    public static bool ARunBecomesRumours()
    {
        var s = new Saga();
        s.Record(new Unhorsing(1, 0, 5, "Delve", true));
        s.Record(new Unhorsing(2, 0, 6, "Esker", true));
        s.Record(new Coveted(3, 0, 7, "Corran", "your mail shirt", false));
        s.Record(new Named(4, 0, "Ashfall", "herald"));
        s.Record(new Seated(5, 0, "Nine Wells", 6));

        var world = Rumours.Spread(s, 1, "the rider", 6, 99);
        if (world.Count != 6) return false;

        // Nearby, the tally is roughly right; far away it has grown.
        var near = world[0].Believes(1, Claim.Tally);
        var far = world[5].Believes(1, Claim.Tally);
        if (near is null || far is null) return false;
        if (far.Magnitude < near.Magnitude) return false;

        // The seat is a record and is the same everywhere.
        var seatNear = world[0].Believes(1, Claim.Record);
        var seatFar = world[5].Believes(1, Claim.Record);
        if (seatNear is null || seatFar is null) return false;
        if (seatNear.Magnitude != seatFar.Magnitude) return false;

        // And somewhere far away, they are more wrong about you than at home.
        return world[5].Misapprehension(1) >= world[0].Misapprehension(1);
    }

    /// Every dispatch must be tellable at any hop count.
    public static bool EveryDispatchCanBeSpoken()
    {
        foreach (Claim k in Enum.GetValues<Claim>())
        {
            for (int hops = 0; hops < 9; hops++)
            {
                var d = new Dispatch(1, "the rider", k, "did a thing", 3, 0) { Hops = hops };
                if (string.IsNullOrWhiteSpace(d.Tell())) return false;
            }
        }
        return true;
    }

    /// Forgetting works, and forgets only the right person.
    public static bool ForgettingIsTargeted()
    {
        var o = new Opinion();
        o.Hear(Tally());
        o.Hear(new Dispatch(2, "someone else", Claim.Tally, "did a thing", 1, 0));
        o.Forget(1);
        return o.Believes(1, Claim.Tally) is null
               && o.Believes(2, Claim.Tally) is not null;
    }

    /// The truth is retained alongside the report, so drift is measurable
    /// rather than asserted.
    public static bool TheTruthIsKeptForComparison()
    {
        var d = Tally(4);
        var end = Travel.Arrives(d, Travel.Route(0, 5, 3), 11);
        if (end.Truth != 4) return false;
        return end.Magnitude >= end.Truth;
    }

    public static (int Passed, int Total) RunAll()
    {
        var checks = new (string Name, Func<bool> Fn)[]
        {
            (nameof(DistanceOnlyEverExaggerates), DistanceOnlyEverExaggerates),
            (nameof(ARecordSurvivesTheJourney), ARecordSurvivesTheJourney),
            (nameof(RumoursActuallyDrift), RumoursActuallyDrift),
            (nameof(FirstHandIsTrue), FirstHandIsTrue),
            (nameof(TheSameRouteTellsTheSameStory), TheSameRouteTellsTheSameStory),
            (nameof(CrossingPlanesCostsMore), CrossingPlanesCostsMore),
            (nameof(AHousePrefersTheCloserAccount), AHousePrefersTheCloserAccount),
            (nameof(RetellingsAreOneRumour), RetellingsAreOneRumour),
            (nameof(SilenceIsNotNeutrality), SilenceIsNotNeutrality),
            (nameof(ScandalOutlastsGoodNews), ScandalOutlastsGoodNews),
            (nameof(ARunBecomesRumours), ARunBecomesRumours),
            (nameof(EveryDispatchCanBeSpoken), EveryDispatchCanBeSpoken),
            (nameof(ForgettingIsTargeted), ForgettingIsTargeted),
            (nameof(TheTruthIsKeptForComparison), TheTruthIsKeptForComparison),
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
