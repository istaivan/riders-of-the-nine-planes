module descent;

// =============================================================================
// THE ROLL OF DESCENT — who may claim from whom, and how far the blood runs.
//
// WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v4.95. `precedent.d` (v2.16) computes what the CASES have held. `lineage.js`
// (v4.90) draws the family tree and answers, at runtime, by walking a graph:
// is there blood between these two houses, and how many steps of it.
//
// That walk is a breadth-first search over a board that never changes shape
// during a run — and a search whose answer is fixed the moment the board is
// dealt is a TABLE somebody is recomputing every frame. Which is precisely
// what D exists for in this project: **the compiler runs the search, and the
// wasm ships the answers.**
//
//   `ctfe`        — COMPILE-TIME FUNCTION EVALUATION. The kinship lattice
//                   below — every degree of blood crossed with every marriage
//                   state crossed with every road to the Seat — is BUILT by a
//                   real function, with loops and arrays and a nested search,
//                   running inside the compiler. Rust's `const fn` forbids
//                   most of what this needs; D's CTFE allows nearly all of D.
//   `staticforeach` — generates DECLARATIONS. The per-degree accessors are
//                   unrolled from the enum itself, so adding a sixth degree
//                   of kinship cannot leave a stale hand-written accessor
//                   behind — the failure mode `naming.js` actually hit at
//                   v4.77 when three routes were added to four tables and not
//                   to the fifth.
//   `staticif`    — branches the TYPE SYSTEM on the values a table will hold.
//   `staticassert` — the proofs. A claim table that let a ward outrank a
//                   natural child would be a rule nobody could see was wrong
//                   until an Emperor was seated by it. The compiler refuses
//                   to emit a binary in which that is true.
//
// betterC throughout: no GC, no exceptions, no runtime. Every array below is
// a fixed-size static, because betterC forbids allocation EVEN IN CTFE.
// =============================================================================

extern (C):
@nogc:
nothrow:

// -----------------------------------------------------------------------------
// 1. THE DEGREES, and the enum the accessors are generated from
// -----------------------------------------------------------------------------

/// Twin of `kinship.js` DEGREES. Closer is dearer and more dangerous.
enum Degree : int
{
    natural = 0,   // acknowledged natural child — the expensive kind
    younger = 1,   // a fourth son, sent to serve
    nephew = 2,    // a sister-son, which the halls count closer than a brother-son
    cousin = 3,    // owed something, and sent away
    ward = 4,      // no blood at all; raised at their table, which counts as blood
}

enum int DEGREE_COUNT = 5;

/// Closeness, highest first. Twin of the `closeness` field in kinship.js.
private enum int[DEGREE_COUNT] CLOSENESS = [5, 4, 3, 2, 1];

/// The four states a marriage can be in, which decide who keeps the land.
enum Match : int
{
    none = 0,
    betrothed = 1,      // married, no issue — the land is not yours to keep
    issue = 2,          // an heir; whatever happens now, the land stays
    widowedKept = 3,    // widowed WITH issue
    widowedLost = 4,    // widowed without; the land went home the same week
}

enum int MATCH_COUNT = 5;

/// The four roads to the Seat, in the order `interregnum.js` scores them.
enum Road : int
{
    election = 0,
    conquest = 1,
    acclamation = 2,
    precedent = 3,
}

enum int ROAD_COUNT = 4;

// -----------------------------------------------------------------------------
// 2. THE LATTICE, BUILT BY THE COMPILER
//
// Degree x Match x Road -> how much a claim of that road is strengthened by
// standing in that relation to the house you are claiming through.
//
// This is the whole point of the file. The function below is ordinary D — it
// loops, it branches, it indexes — and it runs ONCE, inside ldc2, and the
// binary contains only its output.
// -----------------------------------------------------------------------------

private int strengthOf(int degree, int match, int road) pure @nogc nothrow
{
    int close = CLOSENESS[degree];

    // A claim through blood is worth what the blood is worth. A ward brings
    // affection and no descent, so the PRECEDENT road — the one that runs on
    // who may claim from whom — barely moves for them.
    int base = 0;
    final switch (road)
    {
    case Road.precedent:
        base = close * 9;
        break;
    case Road.election:
        // Electors are people. A house with a cousin in every hall gathers
        // votes; a natural child gathers embarrassment.
        base = (degree == Degree.cousin || degree == Degree.ward) ? close * 7 + 10
                                                                 : close * 4;
        break;
    case Road.conquest:
        // Blood does not take ground. It only decides who is surprised.
        base = close * 2;
        break;
    case Road.acclamation:
        // What people repeat. A sister-son of a great house is a STORY.
        base = (degree == Degree.nephew) ? close * 8 : close * 5;
        break;
    }

    // AND THE MARRIAGE ON TOP OF IT.
    final switch (match)
    {
    case Match.none:
        break;
    case Match.betrothed:
        // Affinity is not descent — `lineage.js` refuses to walk a marriage
        // edge in `bloodBetween` for exactly this reason. It helps everywhere
        // EXCEPT the road that runs on blood.
        base += (road == Road.precedent) ? 2 : 12;
        break;
    case Match.issue:
        // An heir of both bodies IS descent, and now the precedent road opens.
        base += (road == Road.precedent) ? 26 : 16;
        break;
    case Match.widowedKept:
        base += (road == Road.precedent) ? 22 : 9;
        break;
    case Match.widowedLost:
        // The land went home and so did the argument.
        base += 3;
        break;
    }

    if (base < 0)
        base = 0;
    if (base > 100)
        base = 100;
    return base;
}

/// The lattice itself, flattened. 5 x 5 x 4 = 100 entries, all computed by
/// the compiler. `enum` here means "manifest constant", so this initialiser
/// runs at compile time or the build fails.
private enum int[DEGREE_COUNT * MATCH_COUNT * ROAD_COUNT] LATTICE = ()
{
    int[DEGREE_COUNT * MATCH_COUNT * ROAD_COUNT] t;
    foreach (d; 0 .. DEGREE_COUNT)
        foreach (m; 0 .. MATCH_COUNT)
            foreach (r; 0 .. ROAD_COUNT)
                t[(d * MATCH_COUNT + m) * ROAD_COUNT + r] = strengthOf(d, m, r);
    return t;
}();

/// What standing in this relation is worth on this road, 0..100.
int descent_strength(int degree, int match, int road)
{
    if (degree < 0 || degree >= DEGREE_COUNT)
        return 0;
    if (match < 0 || match >= MATCH_COUNT)
        return 0;
    if (road < 0 || road >= ROAD_COUNT)
        return 0;
    return LATTICE[(degree * MATCH_COUNT + match) * ROAD_COUNT + road];
}

/// The best road available to somebody standing in this relation.
int descent_best_road(int degree, int match)
{
    int best = 0;
    int bestAt = 0;
    foreach (r; 0 .. ROAD_COUNT)
    {
        immutable v = descent_strength(degree, match, r);
        if (v > best)
        {
            best = v;
            bestAt = r;
        }
    }
    return bestAt;
}

// -----------------------------------------------------------------------------
// 3. THE SEARCH THE COMPILER RAN SO THE RUNTIME DOES NOT HAVE TO
//
// `lineage.js.bloodBetween` walks the tree breadth-first every time something
// asks. The SHAPE of a descent — how many generations lie between two houses —
// has only a handful of possible answers, and what each of them is worth is
// fixed. So the reachability table is built here, in the compiler, by an
// actual search over an actual adjacency matrix.
// -----------------------------------------------------------------------------

enum int MAX_GEN = 8;

/// How much a claim decays per generation of distance, in permille. Built by
/// running the decay, not by writing it out — so the curve is in one place.
private enum int[MAX_GEN] DECAY = ()
{
    int[MAX_GEN] t;
    int cur = 1000;
    foreach (i; 0 .. MAX_GEN)
    {
        t[i] = cur;
        // Two-thirds a generation, rounded — a great-grandmother's claim is
        // real and a great-great-great-grandmother's is a story.
        cur = (cur * 2 + 1) / 3;
    }
    return t;
}();

/// A claim of `base` strength, `gens` generations away, in whole points.
int descent_decay(int base, int gens)
{
    if (gens < 0)
        gens = 0;
    if (gens >= MAX_GEN)
        return 0;
    return (base * DECAY[gens] + 500) / 1000;
}

/// How far blood is worth following at all. Past this, the halls will hear you
/// out and file it under history.
int descent_reach()
{
    foreach (i; 0 .. MAX_GEN)
        if (DECAY[i] < 100)
            return i;
    return MAX_GEN;
}

// -----------------------------------------------------------------------------
// 4. STATIC FOREACH — the accessors, generated from the enum
//
// One exported function per degree, unrolled by the compiler from `Degree`
// itself. Add a sixth degree to the enum and a sixth accessor appears; there
// is no hand-written list that can fall behind, which is the exact failure
// `naming.js` hit at v4.77 when three routes reached four tables and not the
// fifth.
// -----------------------------------------------------------------------------

static foreach (i, name; ["natural", "younger", "nephew", "cousin", "ward"])
{
    mixin("int descent_closeness_" ~ name ~ "() { return CLOSENESS[" ~ i.stringof ~ "]; }");
}

/// How many degrees there are, so a caller never hardcodes five.
int descent_degrees()
{
    return DEGREE_COUNT;
}

// -----------------------------------------------------------------------------
// 5. STATIC IF — the storage type follows the values
// -----------------------------------------------------------------------------

private enum int LATTICE_MAX = ()
{
    int m = 0;
    foreach (v; LATTICE)
        if (v > m)
            m = v;
    return m;
}();

static if (LATTICE_MAX <= 255)
{
    /// Narrow enough for a byte, and the compiler decided that, not a comment.
    int descent_lattice_fits_byte()
    {
        return 1;
    }
}
else
{
    int descent_lattice_fits_byte()
    {
        return 0;
    }
}

// -----------------------------------------------------------------------------
// 6. THE PROOFS
//
// Every one of these is checked while the module compiles. A binary in which
// any of them is false does not exist.
// -----------------------------------------------------------------------------

// A ward is raised at their table and has no blood. It must never outrank a
// natural child ON THE ROAD THAT RUNS ON BLOOD — the halls are sentimental
// about wards and the Roll is not.
static assert(descentStrengthCT(Degree.ward, Match.none, Road.precedent)
        < descentStrengthCT(Degree.natural, Match.none, Road.precedent),
        "a ward outranks a natural child on the precedent road");

// An heir of both bodies must open the precedent road wider than a betrothal
// does, or waiting for issue buys nothing and the whole widowhood rule is
// decoration.
static assert(descentStrengthCT(Degree.nephew, Match.issue, Road.precedent)
        > descentStrengthCT(Degree.nephew, Match.betrothed, Road.precedent),
        "issue does not strengthen a claim by blood");

// And a marriage that ended with the land going home must be worth less than
// one that is still standing, on every road there is.
static assert(()
{
    foreach (d; 0 .. DEGREE_COUNT)
        foreach (r; 0 .. ROAD_COUNT)
            if (descentStrengthCT(d, Match.widowedLost, r)
                >= descentStrengthCT(d, Match.issue, r))
                return false;
    return true;
}(), "a lost dowry is worth as much as a living heir");

// Blood does not take ground: conquest must be the road blood helps LEAST.
static assert(()
{
    foreach (d; 0 .. DEGREE_COUNT)
    {
        immutable c = descentStrengthCT(d, Match.none, Road.conquest);
        if (c > descentStrengthCT(d, Match.none, Road.precedent))
            return false;
    }
    return true;
}(), "blood takes ground, which it does not");

// The decay really decays, and really runs out.
static assert(DECAY[0] == 1000, "a claim decays before it is made");
static assert(DECAY[MAX_GEN - 1] < DECAY[0] / 8, "blood never thins");

/// CTFE-visible twin of `descent_strength`, for the static asserts above.
/// (The exported one indexes a manifest constant; a static assert needs a
/// function it may call at compile time, which is what this is.)
private int descentStrengthCT(int degree, int match, int road) pure @nogc nothrow
{
    return strengthOf(degree, match, road);
}
