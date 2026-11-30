// =============================================================================
// THE REPLY — what you can say back, and what it costs.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `Audience.cs` builds the scene. It had no second half: a lord said
// their piece and there was nothing to answer with, which makes a court a
// cutscene rather than a place you have to survive.
//
// This is the answer, and it is the diplomacy slice the roadmap asked for when
// it wanted cities where the charge is forbidden — in a place where your whole
// combat toolkit is switched off, THIS is the toolkit.
//
//   `records`           A reply and its consequence are immutable values, so a
//                       menu can be built, shown, and resolved without anything
//                       changing under the player between the showing and the
//                       choosing.
//   `pattern matching`  Whether a reply is even AVAILABLE depends on the scene,
//                       and each rule reads as the sentence it is.
//   `LINQ`              The menu is a filter over every reply that exists.
//   `nullable refs`     A reply that needs something you may not have says so
//                       in its type.
//
// THE RULE THIS FILE ENFORCES:
//
//     EVERY REPLY COSTS SOMETHING. THERE IS NO FREE ANSWER.
//
// The cheapest reply costs a little standing with someone. That is what makes a
// court dangerous without a single blow being struck, and it is checked below
// rather than merely intended.
// =============================================================================

namespace Rider;

public enum Answer
{
    Yield,      // give them what they asked for
    Refuse,     // do not
    Deflect,    // neither, and hope they let it go
    Invoke,     // cite a deed on the roll — only if you have one
    Offer,      // propose something else instead
    Withdraw,   // leave. Always available, never free.
}

/// What saying a thing does.
public sealed record Consequence(
    int StandingHere,     // with this lord
    int StandingAbroad,   // with everyone else, once it is told
    bool LosesTheItem,
    bool MakesAGrudge,
    bool EndsTheAudience,
    string Says);

public sealed record Option(Answer Answer, string Label, Consequence Result);

public static class Replies
{
    /// What may be said, given the scene.
    ///
    /// TECHNIQUE: LINQ over the full set, filtered by availability. Building the
    /// menu by appending in a series of ifs is how an option quietly stops
    /// appearing in a state nobody tested.
    public static IEnumerable<Option> For(Audience a, Roll roll, bool hasDeed)
        => All(a).Where(o => Available(o.Answer, a, roll, hasDeed));

    private static bool Available(Answer ans, Audience a, Roll roll, bool hasDeed)
        => ans switch
        {
            // You can only yield or refuse something if something was asked.
            Answer.Yield => a.Coveted,
            Answer.Refuse => a.Coveted,
            Answer.Offer => a.Coveted,
            // Invoking a deed needs a deed. This is the one reply the roll
            // unlocks, and the reason a permanent record is worth having.
            Answer.Invoke => hasDeed,
            // Deflecting needs them not to be actively hostile — there is no
            // deflecting a lord who has already decided.
            Answer.Deflect => a.Reception != Reception.Hostile,
            // Leaving is always possible.
            Answer.Withdraw => true,
            _ => false,
        };

    private static IEnumerable<Option> All(Audience a)
    {
        string what = a.Demand ?? "the thing";

        yield return new Option(Answer.Yield, $"Hand over {what}.",
            new Consequence(
                StandingHere: 6,
                StandingAbroad: -4,     // everyone hears you can be leaned on
                LosesTheItem: true,
                MakesAGrudge: false,
                EndsTheAudience: true,
                Says: "\"It is yours.\" The room approves, and remembers."));

        yield return new Option(Answer.Refuse, $"Refuse. {what} is yours.",
            new Consequence(
                StandingHere: -12,
                StandingAbroad: 7,      // and everyone hears that too
                LosesTheItem: false,
                MakesAGrudge: true,
                EndsTheAudience: true,
                Says: "\"No.\" Nobody in the room has heard that here before."));

        yield return new Option(Answer.Deflect, "Admire the hall at length.",
            new Consequence(
                StandingHere: -2,
                StandingAbroad: 0,
                LosesTheItem: false,
                MakesAGrudge: false,
                EndsTheAudience: false,
                Says: "You talk about the roof beams. So does everyone else, eventually."));

        // INVOKING USED TO BE FREE — positive here, positive abroad, costing
        // nothing — and `EveryReplyCostsSomething` caught it. A reply that is
        // strictly better than every other is not a choice, it is the answer,
        // and the other five options become decoration the moment you have a
        // deed on the roll.
        //
        // The cost that fits is the one the fiction already implies: standing
        // on the record works, and it marks you as someone who has needed to.
        // A rider who produces paperwork at a lord's table wins the exchange
        // and is talked about differently afterwards.
        yield return new Option(Answer.Invoke, "Cite what is on the roll.",
            new Consequence(
                StandingHere: 4,
                StandingAbroad: -3,
                LosesTheItem: false,
                MakesAGrudge: false,
                EndsTheAudience: false,
                Says: "\"It is entered, and dated.\" A clerk is already checking. "
                    + "This is what a herald's record is FOR — and everyone present "
                    + "notes that you knew to ask for it."));

        yield return new Option(Answer.Offer, "Offer something else instead.",
            new Consequence(
                StandingHere: 2,
                StandingAbroad: -1,
                LosesTheItem: false,
                MakesAGrudge: false,
                EndsTheAudience: false,
                Says: "\"Perhaps something of equal worth.\" They are listening, which "
                    + "is not the same as agreeing."));

        yield return new Option(Answer.Withdraw, "Take your leave.",
            new Consequence(
                StandingHere: -4,
                StandingAbroad: -1,
                LosesTheItem: false,
                MakesAGrudge: false,
                EndsTheAudience: true,
                Says: "You go. Leaving early is its own kind of statement."));
    }

    /// Say it, and write the result into the roll.
    public static Consequence Say(Answer ans, Audience a, Roll roll, bool hasDeed)
    {
        var opt = For(a, roll, hasDeed).FirstOrDefault(o => o.Answer == ans);
        if (opt is null)
        {
            // Saying something unavailable is treated as withdrawing, because
            // silently doing nothing would leave the audience open forever.
            opt = All(a).First(o => o.Answer == Answer.Withdraw);
        }

        var c = opt.Result;
        if (c.MakesAGrudge)
        {
            roll.Remember(new Trace(a.Lord, a.LordName, Memory.Grudge, -9, 0)
            {
                Note = $"was refused {a.Demand ?? "something"} to their face",
            });
        }
        else if (c.StandingHere != 0)
        {
            roll.Remember(new Trace(a.Lord, a.LordName, Memory.Goodwill, c.StandingHere, 0)
            {
                Note = "an audience",
            });
        }
        return c;
    }
}

// -----------------------------------------------------------------------------
// SELF-CHECKS
// -----------------------------------------------------------------------------

public static class ReplyChecks
{
    private static Audience Demanding() => new(
        5, "A Lord", Reception.Correct,
        new[] { new Line("\"A fine charm.\"", Source.Rumour, 3) },
        true, "a rime charm");

    private static Audience Quiet() => new(
        5, "A Lord", Reception.Warm,
        new[] { new Line("\"Welcome.\"", Source.Standing, 2) },
        false, null);

    /// THE CENTRAL RULE: no reply is free.
    public static bool EveryReplyCostsSomething()
    {
        foreach (var a in new[] { Demanding(), Quiet() })
        {
            foreach (var o in Replies.For(a, new Roll(), true))
            {
                var c = o.Result;
                bool costs = c.StandingHere < 0 || c.StandingAbroad < 0
                             || c.LosesTheItem || c.MakesAGrudge;
                if (!costs) return false;
            }
        }
        return true;
    }

    /// Yielding and refusing are only offered when something was asked.
    public static bool YouCannotRefuseWhatWasNotAsked()
    {
        var opts = Replies.For(Quiet(), new Roll(), true).Select(o => o.Answer).ToList();
        if (opts.Contains(Answer.Refuse) || opts.Contains(Answer.Yield)) return false;
        var asked = Replies.For(Demanding(), new Roll(), true).Select(o => o.Answer).ToList();
        return asked.Contains(Answer.Refuse) && asked.Contains(Answer.Yield);
    }

    /// Leaving is always possible, in every state.
    public static bool YouCanAlwaysLeave()
    {
        foreach (var recep in Enum.GetValues<Reception>())
        {
            var a = new Audience(5, "L", recep, Array.Empty<Line>(), false, null);
            if (!Replies.For(a, new Roll(), false).Any(o => o.Answer == Answer.Withdraw))
                return false;
        }
        return true;
    }

    /// A deed on the roll unlocks a reply nothing else does — the mechanical
    /// payoff for a herald's record surviving the journey undistorted.
    public static bool ADeedUnlocksAReply()
    {
        var withOut = Replies.For(Demanding(), new Roll(), false).Select(o => o.Answer);
        var with = Replies.For(Demanding(), new Roll(), true).Select(o => o.Answer);
        return !withOut.Contains(Answer.Invoke) && with.Contains(Answer.Invoke);
    }

    /// There is no deflecting a lord who has already decided.
    public static bool YouCannotDeflectAHostileLord()
    {
        var hostile = new Audience(5, "L", Reception.Hostile, Array.Empty<Line>(), false, null);
        return !Replies.For(hostile, new Roll(), true).Any(o => o.Answer == Answer.Deflect);
    }

    /// Refusing makes a grudge that lands in the roll; yielding does not.
    public static bool RefusingLandsInTheRoll()
    {
        var roll = new Roll();
        Replies.Say(Answer.Refuse, Demanding(), roll, false);
        if (roll.Of(5, Memory.Grudge) is null) return false;

        var roll2 = new Roll();
        Replies.Say(Answer.Yield, Demanding(), roll2, false);
        return roll2.Of(5, Memory.Grudge) is null && roll2.Of(5, Memory.Goodwill) is not null;
    }

    /// Yielding pleases them here and costs you everywhere else. That trade IS
    /// the covetous system, so it is checked rather than assumed.
    public static bool YieldingIsLocalAndCostsAbroad()
    {
        var opts = Replies.For(Demanding(), new Roll(), false).ToDictionary(o => o.Answer);
        var y = opts[Answer.Yield].Result;
        var r = opts[Answer.Refuse].Result;
        return y.StandingHere > 0 && y.StandingAbroad < 0
            && r.StandingHere < 0 && r.StandingAbroad > 0;
    }

    /// Saying something unavailable must not leave the audience hanging.
    public static bool AnImpossibleReplyStillResolves()
    {
        var c = Replies.Say(Answer.Refuse, Quiet(), new Roll(), false);
        return c.EndsTheAudience;
    }

    /// Every option must have words. A menu entry with no text is unusable.
    public static bool EveryOptionSpeaks()
    {
        foreach (var a in new[] { Demanding(), Quiet() })
        {
            foreach (var o in Replies.For(a, new Roll(), true))
            {
                if (string.IsNullOrWhiteSpace(o.Label)) return false;
                if (string.IsNullOrWhiteSpace(o.Result.Says)) return false;
            }
        }
        return true;
    }

    /// The menu is stable: asking twice gives the same options in the same order.
    public static bool TheMenuIsStable()
    {
        string R() => string.Join("|", Replies.For(Demanding(), new Roll(), true)
                                              .Select(o => o.Answer.ToString()));
        return R() == R();
    }

    public static (int Passed, int Total) RunAll()
    {
        var checks = new (string Name, Func<bool> Fn)[]
        {
            (nameof(EveryReplyCostsSomething), EveryReplyCostsSomething),
            (nameof(YouCannotRefuseWhatWasNotAsked), YouCannotRefuseWhatWasNotAsked),
            (nameof(YouCanAlwaysLeave), YouCanAlwaysLeave),
            (nameof(ADeedUnlocksAReply), ADeedUnlocksAReply),
            (nameof(YouCannotDeflectAHostileLord), YouCannotDeflectAHostileLord),
            (nameof(RefusingLandsInTheRoll), RefusingLandsInTheRoll),
            (nameof(YieldingIsLocalAndCostsAbroad), YieldingIsLocalAndCostsAbroad),
            (nameof(AnImpossibleReplyStillResolves), AnImpossibleReplyStillResolves),
            (nameof(EveryOptionSpeaks), EveryOptionSpeaks),
            (nameof(TheMenuIsStable), TheMenuIsStable),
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
