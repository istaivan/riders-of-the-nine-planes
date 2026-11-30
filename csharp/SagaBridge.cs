// The browser bridge for Saga.cs.
//
// POLYITCH-BRAG: `separation` — the saga logic lives in Saga.cs with no
// platform attributes at all, so it compiles and RUNS in a plain console
// harness (see SagaChecks.cs). Everything that needs the browser is here, and
// only here. A rules engine you can only execute inside wasm is a rules engine
// nobody will test.

using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;

namespace Rider;

// -----------------------------------------------------------------------------
// 6. THE BROWSER ABI
// -----------------------------------------------------------------------------

[SupportedOSPlatform("browser")]
public static partial class SagaBridge
{
    private static readonly Saga Current = new();

    [JSExport] internal static void Reset() => Current.Clear();
    [JSExport] internal static int Count() => Current.Count;
    [JSExport] internal static int Standing() => Current.Standing;
    [JSExport] internal static int Mood() => (int)Current.Mood();
    [JSExport] internal static int Arc() => (int)Current.Arc();

    [JSExport]
    internal static void RecordRode(int turn, int plane, int distance, string gait)
        => Current.Record(new Rode(turn, plane, distance, gait));

    [JSExport]
    internal static void RecordUnhorsed(int turn, int plane, int by, string name, bool lists)
        => Current.Record(new Unhorsed(turn, plane, by, name, lists));

    [JSExport]
    internal static void RecordUnhorsing(int turn, int plane, int whom, string name, bool lists)
        => Current.Record(new Unhorsing(turn, plane, whom, name, lists));

    [JSExport]
    internal static void RecordCoveted(int turn, int plane, int by, string name,
                                       string item, bool surrendered)
        => Current.Record(new Coveted(turn, plane, by, name, item, surrendered));

    [JSExport]
    internal static void RecordGifted(int turn, int plane, int by, string name, string item)
        => Current.Record(new Gifted(turn, plane, by, name, item));

    [JSExport]
    internal static void RecordPromised(int turn, int plane, int to, string name,
                                        int dueBy, string what)
        => Current.Record(new Promised(turn, plane, to, name, dueBy, what));

    [JSExport]
    internal static void RecordKept(int turn, int plane, int to, string name, int late)
        => Current.Record(new Kept(turn, plane, to, name, late));

    [JSExport]
    internal static void RecordBroke(int turn, int plane, int to, string name)
        => Current.Record(new Broke(turn, plane, to, name));

    [JSExport]
    internal static void RecordNamed(int turn, int plane, string mount, string route)
        => Current.Record(new Named(turn, plane, mount, route));

    [JSExport]
    internal static void RecordSeated(int turn, int plane, string where, int ground)
        => Current.Record(new Seated(turn, plane, where, ground));

    [JSExport]
    internal static void RecordLost(int turn, int plane, string where, int ground)
        => Current.Record(new Lost(turn, plane, where, ground));

    /// The whole telling, newline-joined — one crossing instead of one per line.
    [JSExport]
    internal static string Telling() => string.Join("\n", Current.Tell());

    [JSExport]
    internal static string NemesisName() => Current.Nemesis()?.Name ?? "";

    [JSExport]
    internal static string PatronName() => Current.Patron()?.Name ?? "";

    [JSExport]
    internal static int RevengeCount() => Current.Revenges().Count();

    [JSExport]
    internal static int OutstandingCount() => Current.Outstanding().Count();

    [JSExport]
    internal static int SouredGiftCount() => Current.SouredGifts().Count();
}
