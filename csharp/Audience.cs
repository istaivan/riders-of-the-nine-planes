// =============================================================================
// THE AUDIENCE — where memory, rumour and standing all arrive at once.
//
// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. The three C# modules beside this one each hold one kind of truth:
//
//   `Saga.cs`    what actually happened
//   `Roll.cs`    what the parties involved still remember
//   `Herald.cs`  what everyone else has heard, distorted by distance
//
// None of them is the game. The game is the moment those three disagree in
// front of you — when a lord who was there remembers it one way, the rumour
// says another, and your standing decides which one they choose to act on.
//
// That is a JOIN across three sources with a precedence rule, which is what
// LINQ is for, and the precedence rule itself is a switch over patterns:
//
//   `LINQ joins`        Three sources, one query, and the disagreements fall
//                       out rather than being hunted for.
//   `pattern matching`  Which version a lord believes depends on whether they
//                       were there, how they feel, and how far the rumour came.
//   `records`           A `Line` of dialogue is immutable and carries its own
//                       provenance, so the UI can show WHY it was said.
//   `yield return`      A scene is streamed, so it can be advanced a line at a
//                       time by a keypress.
//   `nullable refs`     "They have no memory of you" and "they remember
//                       nothing good" are different, and the type keeps them so.
//
// THE RULE THIS FILE ENFORCES:
//
//     A WITNESS BEATS A RUMOUR. EVERYTHING ELSE IS NEGOTIABLE.
//
// A lord who was there believes what they saw, whatever the heralds say. A lord
// who was not believes whatever reached them — and that is the opening the
// player has, because a rumour can be argued with and a memory cannot.
// =============================================================================

namespace Rider;

// -----------------------------------------------------------------------------
// 0. WHAT GETS SAID
// -----------------------------------------------------------------------------

public enum Source { Memory, Rumour, Standing, Nothing }

public sealed record Line(string Text, Source From, int Weight)
{
    /// Shown to the player on request, so a scene can be interrogated rather
    /// than merely watched. A game that will not explain its own reactions
    /// teaches the player nothing.
    public string Provenance => From switch
    {
        Source.Memory => "they were there",
        Source.Rumour => "they heard it from someone",
        Source.Standing => "your name precedes you",
        _ => "nothing in particular",
    };
}

public enum Reception { Cold, Correct, Warm, Wary, Hostile }

public sealed record Audience(
    int Lord,
    string LordName,
    Reception Reception,
    IReadOnlyList<Line> Lines,
    bool Coveted,
    string? Demand)
{
    public int Mood => Lines.Sum(l => l.Weight);
}

// -----------------------------------------------------------------------------
// 1. HOLDING THE AUDIENCE
// -----------------------------------------------------------------------------

public static class Court
{
    /// Assemble a scene from the three sources.
    ///
    /// TECHNIQUE: the join. What a lord says is drawn from their own memory
    /// first, then from what they have heard, then from your bare standing —
    /// and the precedence is explicit rather than emergent.
    public static Audience Hold(
        int lord, string lordName, Roll roll, Opinion heard, int subject, int standing)
    {
        var lines = new List<Line>();

        // 1. WHAT THEY THEMSELVES REMEMBER. A witness beats a rumour, so this
        //    goes first and nothing below can contradict it.
        var mine = roll.Traces.Where(t => t.Party == lord).OrderBy(t => t.Weight).ToList();
        foreach (var t in mine.Take(3))
        {
            lines.Add(new Line(Remembered(t), Source.Memory, t.Weight));
        }

        // 2. WHAT THEY HAVE HEARD, but ONLY about things they did not witness.
        //    A lord does not repeat a rumour about an event they attended, and
        //    doing so is the tell of a game that has not joined its sources.
        var witnessed = mine.Select(t => t.Kind).ToHashSet();
        var rumoured = heard.About(subject)
            .Where(d => !IsAbout(d, witnessed))
            .OrderByDescending(d => Math.Abs(d.Magnitude))
            .Take(2);
        foreach (var d in rumoured)
        {
            lines.Add(new Line(d.Tell(), Source.Rumour, d.Magnitude / 2));
        }

        // 3. And if they have nothing at all, they go on your standing.
        if (lines.Count == 0)
        {
            lines.Add(new Line(FromStanding(lordName, standing), Source.Standing, standing / 10));
        }

        var regard = roll.Regard(lord);
        var reception = Receive(regard, standing, heard.Misapprehension(subject));

        // The covetous moment: a lord who has heard you carry something good,
        // and who is not warm toward you, will ask for it.
        var holding = heard.Believes(subject, Claim.Holding);
        bool coveted = holding is not null
                       && holding.Magnitude >= 10
                       && reception is Reception.Cold or Reception.Wary or Reception.Correct;

        return new Audience(lord, lordName, reception, lines, coveted,
                            coveted ? holding!.What : null);
    }

    private static bool IsAbout(Dispatch d, HashSet<Memory> witnessed) => d.Kind switch
    {
        Claim.Scandal => witnessed.Contains(Memory.Grudge),
        Claim.Record => witnessed.Contains(Memory.Deed),
        Claim.Holding => witnessed.Contains(Memory.Favour),
        _ => false,
    };

    private static string Remembered(Trace t) => t.Kind switch
    {
        Memory.Grudge when t.Age > 2 => $"\"I have not forgotten. Nor has anyone here.\" ({t.Note})",
        Memory.Grudge => $"\"We have unfinished business.\" ({t.Note})",
        Memory.Bond => $"\"There is the small matter of what was sworn.\" ({t.Note})",
        Memory.Favour => $"\"You will recall who you have to thank.\" ({t.Note})",
        Memory.Deed => $"\"Your name is on the roll. That is not nothing.\" ({t.Note})",
        Memory.Goodwill when t.Weight > 0 => "\"You are welcome here, and you know it.\"",
        _ => "\"You have been here before.\"",
    };

    private static string FromStanding(string lord, int standing) => standing switch
    {
        > 60 => $"{lord} has heard the name and rises. That is rarer than it sounds.",
        > 20 => $"{lord} knows the name, and is content to be seen knowing it.",
        > -10 => $"{lord} does not know you, and is not troubled by that.",
        _ => $"{lord} knows exactly who you are, and had hoped not to.",
    };

    /// TECHNIQUE: a switch over a tuple with relational patterns. Reads as the
    /// table it is, and the compiler checks that every combination lands
    /// somewhere.
    private static Reception Receive(int? regard, int standing, int misapprehension)
        => (regard, standing, misapprehension) switch
        {
            // Never met you, and your name is bad.
            (null, < -20, _) => Reception.Cold,
            (null, > 50, _) => Reception.Warm,
            (null, _, _) => Reception.Correct,
            // A real grievance overrides any amount of fame.
            ( <= -20, _, _) => Reception.Hostile,
            ( < 0, _, _) => Reception.Wary,
            // Goodwill, but they have heard some strange things.
            ( > 10, _, > 12) => Reception.Wary,
            ( > 10, _, _) => Reception.Warm,
            _ => Reception.Correct,
        };

    /// The scene, one line at a time.
    public static IEnumerable<string> Play(Audience a)
    {
        yield return a.Reception switch
        {
            Reception.Hostile => $"{a.LordName} does not offer you a seat.",
            Reception.Cold => $"{a.LordName} receives you standing.",
            Reception.Wary => $"{a.LordName} is civil, and watchful.",
            Reception.Warm => $"{a.LordName} comes to meet you.",
            _ => $"{a.LordName} receives you.",
        };

        foreach (var l in a.Lines) yield return l.Text;

        if (a.Coveted)
        {
            yield return $"\"{a.Demand}. A fine thing.\" A pause, exactly long enough. "
                       + "\"That's mine, by the way.\"";
        }
    }
}

// -----------------------------------------------------------------------------
// 2. SELF-CHECKS
// -----------------------------------------------------------------------------

public static class AudienceChecks
{
    private static (Roll, Opinion) Empty() => (new Roll(), new Opinion());

    /// A LORD WHO WAS THERE BELIEVES WHAT THEY SAW, and does not repeat the
    /// rumour about the same thing.
    public static bool AWitnessBeatsARumour()
    {
        var (roll, heard) = Empty();
        roll.Remember(new Trace(5, "A Lord", Memory.Grudge, -9, 1) { Note = "was refused" });
        heard.Hear(new Dispatch(1, "the rider", Claim.Scandal, "did something dreadful", -20, 0)
                   { Hops = 4, Drift = 6 });

        var a = Court.Hold(5, "A Lord", roll, heard, 1, 0);
        if (!a.Lines.Any(l => l.From == Source.Memory)) return false;
        // They witnessed a grievance, so the scandal rumour must NOT also be
        // repeated — that is the join working.
        return !a.Lines.Any(l => l.From == Source.Rumour);
    }

    /// A lord who was not there repeats what they heard.
    public static bool ANonWitnessRepeatsTheRumour()
    {
        var (roll, heard) = Empty();
        heard.Hear(new Dispatch(1, "the rider", Claim.Scandal, "broke faith", -12, 0) { Hops = 3 });
        var a = Court.Hold(5, "A Lord", roll, heard, 1, 0);
        return a.Lines.Any(l => l.From == Source.Rumour);
    }

    /// With no memory and no rumour, they go on standing alone — and say
    /// something, rather than nothing.
    public static bool StandingAloneStillSpeaks()
    {
        var (roll, heard) = Empty();
        foreach (var s in new[] { -80, -5, 30, 90 })
        {
            var a = Court.Hold(5, "A Lord", roll, heard, 1, s);
            if (a.Lines.Count == 0) return false;
            if (a.Lines[0].From != Source.Standing) return false;
            if (string.IsNullOrWhiteSpace(a.Lines[0].Text)) return false;
        }
        return true;
    }

    /// A real grievance outranks any amount of fame.
    public static bool AGrievanceOutranksFame()
    {
        var (roll, heard) = Empty();
        roll.Remember(new Trace(5, "A Lord", Memory.Grudge, -30, 1) { Note = "broke faith" });
        var a = Court.Hold(5, "A Lord", roll, heard, 1, 200);
        return a.Reception == Reception.Hostile;
    }

    /// A stranger with a good name is received warmly; with a bad one, coldly.
    public static bool AStrangerIsJudgedOnReputationAlone()
    {
        var (roll, heard) = Empty();
        if (Court.Hold(5, "A Lord", roll, heard, 1, 90).Reception != Reception.Warm) return false;
        if (Court.Hold(5, "A Lord", roll, heard, 1, -90).Reception != Reception.Cold) return false;
        return Court.Hold(5, "A Lord", roll, heard, 1, 0).Reception == Reception.Correct;
    }

    /// THE COVETOUS MOMENT. A lord who has heard you carry something good, and
    /// who is not warm to you, asks for it.
    public static bool TheCovetousMomentFires()
    {
        var (roll, heard) = Empty();
        heard.Hear(new Dispatch(1, "the rider", Claim.Holding, "carries a rime charm", 14, 0));
        var a = Court.Hold(5, "A Lord", roll, heard, 1, 0);
        if (!a.Coveted) return false;
        if (string.IsNullOrWhiteSpace(a.Demand)) return false;
        var said = Court.Play(a).ToList();
        return said.Any(l => l.Contains("mine, by the way"));
    }

    /// And it does NOT fire on a lord who likes you — a friend does not shake
    /// you down, and a system that cannot tell is not a politics system.
    public static bool AFriendDoesNotCovet()
    {
        var (roll, heard) = Empty();
        roll.Remember(new Trace(5, "A Friend", Memory.Goodwill, 25, 1));
        heard.Hear(new Dispatch(1, "the rider", Claim.Holding, "carries a rime charm", 14, 0));
        var a = Court.Hold(5, "A Friend", roll, heard, 1, 40);
        return !a.Coveted;
    }

    /// Nor on a lord who has heard nothing worth wanting.
    public static bool NothingWorthWantingIsNotCoveted()
    {
        var (roll, heard) = Empty();
        heard.Hear(new Dispatch(1, "the rider", Claim.Holding, "carries a scuffed boot", 2, 0));
        return !Court.Hold(5, "A Lord", roll, heard, 1, 0).Coveted;
    }

    /// Strange rumours make a friend wary even when the memory is good — the
    /// three sources genuinely combining rather than one winning outright.
    public static bool RumourCanUnsettleAFriend()
    {
        var (roll, heard) = Empty();
        roll.Remember(new Trace(5, "A Friend", Memory.Goodwill, 20, 1));
        var calm = Court.Hold(5, "A Friend", roll, heard, 1, 0);

        heard.Hear(new Dispatch(1, "the rider", Claim.Tally, "has killed a great many", 30, 0)
                   { Hops = 5, Drift = 20 });
        var unsettled = Court.Hold(5, "A Friend", roll, heard, 1, 0);

        return calm.Reception == Reception.Warm && unsettled.Reception == Reception.Wary;
    }

    /// Every line must be able to explain where it came from.
    public static bool EveryLineKnowsItsProvenance()
    {
        var (roll, heard) = Empty();
        roll.Remember(new Trace(5, "A Lord", Memory.Bond, -6, 1) { Note = "unsettled" });
        heard.Hear(new Dispatch(1, "the rider", Claim.Tally, "has unhorsed six", 6, 0) { Hops = 2 });
        var a = Court.Hold(5, "A Lord", roll, heard, 1, 10);
        return a.Lines.Count > 0
            && a.Lines.All(l => !string.IsNullOrWhiteSpace(l.Provenance)
                                && !string.IsNullOrWhiteSpace(l.Text));
    }

    /// A scene always plays, and always says something.
    public static bool AScenePlaysAtAnyState()
    {
        var (roll, heard) = Empty();
        foreach (var standing in new[] { -100, 0, 100 })
        {
            var a = Court.Hold(5, "A Lord", roll, heard, 1, standing);
            var said = Court.Play(a).ToList();
            if (said.Count < 2) return false;
            if (said.Any(string.IsNullOrWhiteSpace)) return false;
        }
        return true;
    }

    /// The same inputs give the same scene. An audience that varies between
    /// redraws would be unreadable.
    public static bool AnAudienceIsDeterministic()
    {
        string Render()
        {
            var (roll, heard) = Empty();
            roll.Remember(new Trace(5, "A Lord", Memory.Grudge, -9, 1) { Note = "n" });
            roll.Remember(new Trace(5, "A Lord", Memory.Bond, -4, 1) { Note = "m" });
            heard.Hear(new Dispatch(1, "r", Claim.Tally, "t", 5, 0) { Hops = 2 });
            return string.Join("|", Court.Play(Court.Hold(5, "A Lord", roll, heard, 1, 10)));
        }
        return Render() == Render();
    }

    public static (int Passed, int Total) RunAll()
    {
        var checks = new (string Name, Func<bool> Fn)[]
        {
            (nameof(AWitnessBeatsARumour), AWitnessBeatsARumour),
            (nameof(ANonWitnessRepeatsTheRumour), ANonWitnessRepeatsTheRumour),
            (nameof(StandingAloneStillSpeaks), StandingAloneStillSpeaks),
            (nameof(AGrievanceOutranksFame), AGrievanceOutranksFame),
            (nameof(AStrangerIsJudgedOnReputationAlone), AStrangerIsJudgedOnReputationAlone),
            (nameof(TheCovetousMomentFires), TheCovetousMomentFires),
            (nameof(AFriendDoesNotCovet), AFriendDoesNotCovet),
            (nameof(NothingWorthWantingIsNotCoveted), NothingWorthWantingIsNotCoveted),
            (nameof(RumourCanUnsettleAFriend), RumourCanUnsettleAFriend),
            (nameof(EveryLineKnowsItsProvenance), EveryLineKnowsItsProvenance),
            (nameof(AScenePlaysAtAnyState), AScenePlaysAtAnyState),
            (nameof(AnAudienceIsDeterministic), AnAudienceIsDeterministic),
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
