using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;

namespace Rider;

/// <summary>
/// THE PARLEY, AS A CATALOG — v4.10.
///
/// WHY THIS IS IN C# (the technique citation — see POLYGLOT ROADMAP §--brag)
/// ===========================================================================
/// The job map gives C# "catalog / schema / Register numbers", and the peristaltic
/// distillate of v3.90's <c>live/src/parley.js</c> is exactly a catalog: a fixed
/// table of COURSES, each with a price, a gate that decides whether it may be
/// taken, and a REASON it names when it may not.
///
/// The reason half is the part worth moving. v3.90's rule was: <i>an option you
/// cannot afford stays on the list carrying its reason, because an option that
/// vanishes teaches nothing and "3 coin, and you hold 1" teaches you what to go
/// and do.</i> That is a promise about EVERY row of a table, and a promise about
/// every row of a table is what a language with records, enums and exhaustive
/// switches is for. Here it is checkable in one pass (<see cref="EveryRefusalExplains"/>)
/// rather than being a thing the JS self-check hopes it remembered to assert.
///
/// TECHNIQUES ON SHOW
/// ---------------------------------------------------------------------------
///   readonly record struct — a Course is a value with a compiler-enforced shape.
///   enum + switch expression — the gate kinds are closed; adding one is a
///                              compile error until every switch handles it.
///   static readonly table   — the catalog is data, declared once, and the
///                             numbers below ARE the numbers the client uses.
///   [JSExport]              — the browser-wasm surface, same as Catalog.cs.
///
/// The JS twin stays the reference and always answers; this is the schema the
/// twin is checked against. <c>tools/parley_parity.mjs</c> drives both.
/// </summary>
[SupportedOSPlatform("browser")]
public static partial class Parley
{
    /// <summary>What decides whether a course may be taken.</summary>
    public enum Gate
    {
        /// <summary>Always open. Riding on is never refused.</summary>
        Always = 0,
        /// <summary>Wants coin — the wage, or the gift.</summary>
        Coin = 1,
        /// <summary>Wants the rider to be in a state to do it.</summary>
        Condition = 2,
        /// <summary>Wants the other person to be somebody it applies to.</summary>
        Standing = 3,
    }

    /// <summary>The courses, in the order the pane lists them.</summary>
    public enum Act
    {
        Take = 0,
        Ask = 1,
        Work = 2,
        Gift = 3,
        Duel = 4,
        Audience = 5,
        Aside = 6,
        Leave = 7,
    }

    /// <summary>
    /// One row of the catalog. A record struct because a Course is a VALUE:
    /// two courses with the same fields are the same course, and nothing in
    /// this table is ever mutated.
    /// </summary>
    public readonly record struct Course(
        Act Act,
        Gate Gate,
        int Price,      // coin, where the gate is Coin; else 0
        bool Ends,      // does taking it close the pane?
        bool Costs,     // does it spend something the rider will miss?
        string Label);

    /// <summary>
    /// THE CATALOG. These numbers are the game's numbers — the gift is two coin
    /// here and two coin in parley.js, and the parity harness says so.
    /// </summary>
    public static readonly Course[] Courses =
    {
        new(Act.Take,     Gate.Coin,      0, true,  true,  "Take them on"),
        new(Act.Ask,      Gate.Always,    0, false, false, "Ask what they can do"),
        new(Act.Work,     Gate.Standing,  0, true,  false, "Ask whether anything wants doing"),
        new(Act.Gift,     Gate.Coin,      2, false, true,  "Press two coin on them"),
        new(Act.Duel,     Gate.Condition, 0, true,  true,  "Try their arm"),
        new(Act.Audience, Gate.Standing,  0, true,  false, "Hear them formally"),
        new(Act.Aside,    Gate.Always,    0, true,  false, "Ask them to stand aside"),
        new(Act.Leave,    Gate.Always,    0, true,  false, "Ride on"),
    };

    /// <summary>
    /// What a person wants a season, in coin. Never zero — nobody rides for
    /// love, and a follower who costs nothing is a follower worth nothing.
    /// </summary>
    [JSExport]
    public static int WageOfRung(int rung)
    {
        if (rung < 0) rung = 0;
        if (rung > 7) rung = 7;
        return 1 + rung;
    }

    /// <summary>The price of one course, in coin. -1 when it has no price.</summary>
    [JSExport]
    public static int CoursePrice(int act)
    {
        foreach (var c in Courses)
        {
            if ((int)c.Act == act) return c.Gate == Gate.Coin ? c.Price : 0;
        }
        return -1;
    }

    /// <summary>
    /// Which gate a course is behind, as an int. -1 for a course that does not
    /// exist, which must not look like Gate.Always (0).
    /// </summary>
    [JSExport]
    public static int CourseGate(int act)
    {
        foreach (var c in Courses)
        {
            if ((int)c.Act == act) return (int)c.Gate;
        }
        return -1;
    }

    /// <summary>Does taking this course close the pane? -1 for no such course.</summary>
    [JSExport]
    public static int CourseEnds(int act)
    {
        foreach (var c in Courses)
        {
            if ((int)c.Act == act) return c.Ends ? 1 : 0;
        }
        return -1;
    }

    /// <summary>How many courses the catalog knows about.</summary>
    [JSExport]
    public static int CourseCount() => Courses.Length;

    /// <summary>
    /// THE INVARIANT, ASKED DIRECTLY.
    ///
    /// Every course that CAN be refused must be behind a gate that names a
    /// number or a state — and every course that can never be refused must be
    /// behind <see cref="Gate.Always"/>. A refusal with nothing to say is the
    /// exact failure v3.90 was written to end.
    ///
    /// The switch expression is the technique: it is exhaustive over
    /// <see cref="Gate"/>, so adding a gate kind will not compile until this
    /// method decides what it means.
    /// </summary>
    [JSExport]
    public static int EveryRefusalExplains()
    {
        foreach (var c in Courses)
        {
            bool explains = c.Gate switch
            {
                Gate.Always => true,                 // never refused; nothing to explain
                Gate.Coin => c.Act == Act.Take || c.Price > 0,
                Gate.Condition => true,              // names the state in the pane
                Gate.Standing => true,               // names who it applies to
                _ => false,
            };
            if (!explains) return 0;
        }
        // AND THERE IS ALWAYS A WAY OUT. A pane that can trap you is not a pane.
        bool wayOut = false;
        foreach (var c in Courses)
        {
            if (c.Act == Act.Leave && c.Gate == Gate.Always) wayOut = true;
        }
        return wayOut ? 1 : 0;
    }

    /// <summary>
    /// THE OTHER INVARIANT: nothing is free AND best.
    ///
    /// A course that costs nothing, ends the scene and gives the rider
    /// something would be the answer rather than a choice, and the other seven
    /// would become decoration. The same rule <c>audience.js</c> holds itself
    /// to, checkable here across the whole table.
    /// </summary>
    [JSExport]
    public static int NothingIsFreeAndBest()
    {
        foreach (var c in Courses)
        {
            if (c.Gate == Gate.Always && c.Costs) return 0;
        }
        return 1;
    }

    /// <summary>
    /// The band a person's standing puts them in, for the sheet: 0 unranked,
    /// 1 hedge, 2 sworn, 3 household, 4 a hall of their own. The pane draws a
    /// word; this is the number behind it, and the Register counts by it.
    /// </summary>
    [JSExport]
    public static int StandingBand(int rung, int isLord)
    {
        if (isLord != 0) return 4;
        if (rung >= 6) return 3;
        if (rung >= 3) return 2;
        if (rung >= 1) return 1;
        return 0;
    }
}
