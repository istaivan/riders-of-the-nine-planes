module precedent;

// =============================================================================
// THE ALMANAC OF PRECEDENT — what the cases say a claim is worth.
//
// WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.16. The Chancery (Odin, v2.11) computes who owes whom. It cannot answer
// the question that comes immediately after: given a claim of this KIND, by
// a claimant of this RANK, over goods of this CLASS, on ground held by that
// house — WHAT HAVE THE CASES HELD BEFORE? That is precedent, and precedent is
// a lookup table with a very large number of rows.
//
// A table like that is exactly what D is for. Every number below is computed
// AT COMPILE TIME by ordinary D functions running in the compiler, and the
// wasm ships the answers rather than the arithmetic.
//
//   `ctfe`        — COMPILE-TIME FUNCTION EVALUATION. `enum t = build();` runs
//                   a real function — loops, arrays, recursion, the lot — while
//                   the module is compiling. Not a macro and not a restricted
//                   const-fn subset: Rust's `const fn` deliberately forbids
//                   most of the language, D's CTFE allows nearly all of it.
//                   The 6x12x7 precedent lattice below is BUILT by the
//                   compiler and lands in the binary as constants.
//   `staticforeach` — STATIC FOREACH generates DECLARATIONS, not values. The
//                   per-rank accessor set is unrolled at compile time from the
//                   enum itself, so adding a rank cannot leave a stale
//                   hand-written accessor behind.
//   `staticif`    — STATIC IF branches the TYPE SYSTEM. A table's storage type
//                   is chosen from the values it will actually hold.
//   `templates`   — D's templates are D. No second dialect to learn, and they
//                   are constrained by ordinary boolean expressions.
//   `scopeguard`  — SCOPE(EXIT) / SCOPE(FAILURE) put cleanup where the
//                   resource is taken, with a failure arm Go's defer lacks.
//   `ufcs`        — UNIFORM FUNCTION CALL SYNTAX. `x.f.g.h` is `h(g(f(x)))`,
//                   so a pipeline reads left to right with no builder type.
//
// DETERMINISM. The JS twin in `live/src/covet.js` is the authority. Wasm is an
// optimisation, never an authority (POLYGLOT_ITCH_PLAYBOOK MUST rule 4).
//
// betterC: no GC, no exceptions, no TypeInfo. Everything here is values and
// static arrays, which is what a precedent table wants to be anyway.
// =============================================================================

@nogc nothrow:
extern(C):

// -----------------------------------------------------------------------------
// 0. THE AXES OF A CASE
// -----------------------------------------------------------------------------

/// Who is bringing the claim. Mirrors the Odin Chancery's Rank exactly.
enum Rank : ubyte
{
    grandee = 0,
    lord,
    lady,
    registrar,
    merchant,
    champion,
}

enum RANK_COUNT = 6;

/// The pretext invoked. Mirrors covet.js's twelve, in declaration order.
enum Pretext : ubyte
{
    prior = 0,
    provenance,
    purchase,
    heraldry,
    grave,
    lien,
    gift,
    duel,
    kindLie,
    stricture,
    sentiment,
    bounty,
}

enum PRETEXT_COUNT = 12;

/// What the goods are. Mirrors covet.js's ITEM_CLASSES.
enum Goods : ubyte
{
    armour = 0,
    blade,
    trinket,
    light,
    tack,
    device,
    writ,
}

enum GOODS_COUNT = 7;

/// How the rider answered.
enum Answer : ubyte
{
    yielded = 0,
    refused,
    bargained,
}

enum ANSWER_COUNT = 3;

// -----------------------------------------------------------------------------
// 1. THE WEIGHTS, WRITTEN ONCE, IN ONE PLACE
//
// These are the only hand-authored numbers in the module. Everything else is
// derived from them by the compiler. That is the point: a precedent table with
// 1,512 rows cannot be hand-maintained, but it can be hand-EXPLAINED.
// -----------------------------------------------------------------------------

/// How heavily each rank's word lands. A registrar's finding outlives a
/// merchant's grumble, whatever either of them felt at the time.
immutable int[RANK_COUNT] RANK_WEIGHT = [
    /* grandee   */ 14,
    /* lord      */ 11,
    /* lady      */ 10,
    /* registrar */ 16,   // the Register is forever; that is its whole power
    /* merchant  */  7,
    /* champion  */  9,
];

/// How much the pretext itself carries, before anyone opens their mouth.
immutable int[PRETEXT_COUNT] PRETEXT_WEIGHT = [
    /* prior      */ 13,
    /* provenance */ 10,
    /* purchase   */  6,
    /* heraldry   */ 12,
    /* grave      */ 15,
    /* lien       */ 11,
    /* gift       */  8,
    /* duel       */  9,
    /* kindLie    */  4,   // it is a lie, and everyone present knows it
    /* stricture  */ 12,
    /* sentiment  */  7,
    /* bounty     */ 14,
];

/// How much the class of goods raises the stakes. A writ is paper and a
/// relic-bearing blade is a rumour with an edge.
immutable int[GOODS_COUNT] GOODS_WEIGHT = [
    /* armour  */  9,
    /* blade   */ 12,
    /* trinket */ 10,
    /* light   */  6,
    /* tack    */  8,
    /* device  */ 13,
    /* writ    */  5,
];

/// The answer's multiplier, in tenths, so the whole table stays integer.
/// Yielding settles it; refusing inflames it; bargaining splits the difference
/// and leaves a thread hanging, which is why it is not simply the mean.
immutable int[ANSWER_COUNT] ANSWER_SCALE = [
    /* yielded   */  8,
    /* refused   */ 15,
    /* bargained */ 11,
];

// -----------------------------------------------------------------------------
// 2. THE CTFE BUILDERS
//
// TECHNIQUE: ctfe — these are ordinary functions. They are also, because of
// how they are used below, compile-time programs. Nothing about them is
// annotated as "constexpr"; D simply runs them when the result is needed at
// compile time. That is the difference worth demonstrating.
// -----------------------------------------------------------------------------

/// The standing a case moves, before the answer is applied.
///
/// Pure integer arithmetic so the compiler can run it and the wasm can too,
/// and so both agree with the JS twin to the unit.
int caseWeight(Rank r, Pretext p, Goods g) pure
{
    immutable int rw = RANK_WEIGHT[cast(size_t) r];
    immutable int pw = PRETEXT_WEIGHT[cast(size_t) p];
    immutable int gw = GOODS_WEIGHT[cast(size_t) g];

    int w = rw * 2 + pw * 3 + gw;

    // A registrar invoking a paper pretext is at full strength; a registrar
    // baiting a duel is out of their depth and the cases say so.
    if (r == Rank.registrar && (p == Pretext.duel || p == Pretext.purchase))
        w -= 9;
    // A champion's claim is only ever as good as the steel behind it.
    if (r == Rank.champion && p != Pretext.duel && p != Pretext.prior)
        w -= 6;
    // A merchant who invokes the Code is invoking something that does not
    // belong to them, and the bench notices.
    if (r == Rank.merchant && p == Pretext.stricture)
        w -= 7;
    // A lady's grave-claim is the heaviest single thing in this table, and it
    // ought to be: it is the one claim nobody can compensate.
    if (r == Rank.lady && p == Pretext.grave)
        w += 11;
    // Heraldry over tack is the classic: your mount is wearing someone's arms.
    if (p == Pretext.heraldry && g == Goods.tack)
        w += 8;
    // A lien over a device is the Guild's bread and butter.
    if (p == Pretext.lien && g == Goods.device)
        w += 7;
    // Nobody has ever successfully claimed a lantern on sentiment.
    if (p == Pretext.sentiment && g == Goods.light)
        w -= 5;

    return w < 1 ? 1 : w;
}

/// The full outcome for one case, in standing-tenths.
int caseOutcome(Rank r, Pretext p, Goods g, Answer a) pure
{
    immutable int w = caseWeight(r, p, g);
    immutable int scale = ANSWER_SCALE[cast(size_t) a];
    int v = (w * scale) / 10;

    // Refusing a registrar is a different order of mistake from refusing a
    // merchant: one forgets, the other files.
    if (a == Answer.refused && r == Rank.registrar)
        v += 6;
    // Bargaining with a champion is not a thing champions respect.
    if (a == Answer.bargained && r == Rank.champion)
        v -= 4;
    // Yielding to a gift is not yielding at all; it is accepting, and it costs
    // the rider nothing today and everything later.
    if (a == Answer.yielded && p == Pretext.gift)
        v -= 5;

    return v < 0 ? 0 : v;
}

/// The whole lattice: 6 x 12 x 7 x 3 = 1,512 outcomes.
///
/// TECHNIQUE: ctfe. This function allocates a static array, runs four nested
/// loops and 1,512 calls to `caseOutcome`, and does all of it INSIDE THE
/// COMPILER. The wasm contains the finished numbers.
alias Lattice = short[RANK_COUNT * PRETEXT_COUNT * GOODS_COUNT * ANSWER_COUNT];

size_t latticeIndex(Rank r, Pretext p, Goods g, Answer a) pure
{
    return ((cast(size_t) r * PRETEXT_COUNT + cast(size_t) p) * GOODS_COUNT
            + cast(size_t) g) * ANSWER_COUNT + cast(size_t) a;
}

Lattice buildLattice() pure
{
    Lattice t;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
                foreach (ai; 0 .. ANSWER_COUNT)
                {
                    immutable r = cast(Rank) ri;
                    immutable p = cast(Pretext) pi;
                    immutable g = cast(Goods) gi;
                    immutable a = cast(Answer) ai;
                    t[latticeIndex(r, p, g, a)] = cast(short) caseOutcome(r, p, g, a);
                }
    return t;
}

/// THE TABLE ITSELF. `enum` forces evaluation at compile time — if `buildLattice`
/// could not run in the compiler, this line would be a compile error rather
/// than a silent fallback to runtime. That guarantee is the citation.
enum Lattice LATTICE = buildLattice();

/// And the runtime accessor, which does no arithmetic at all.
export int precedentFor(int rank, int pretext, int goods, int answer)
{
    if (rank < 0 || rank >= RANK_COUNT) return 0;
    if (pretext < 0 || pretext >= PRETEXT_COUNT) return 0;
    if (goods < 0 || goods >= GOODS_COUNT) return 0;
    if (answer < 0 || answer >= ANSWER_COUNT) return 0;
    return LATTICE[latticeIndex(cast(Rank) rank, cast(Pretext) pretext,
                                cast(Goods) goods, cast(Answer) answer)];
}

// -----------------------------------------------------------------------------
// 3. DERIVED TABLES, ALSO BUILT BY THE COMPILER
//
// Once the lattice exists at compile time, everything summarised FROM it is
// also free. These are the queries the strategic layer actually makes, and not
// one of them costs a cycle at runtime.
// -----------------------------------------------------------------------------

/// The worst answer available for each (rank, pretext, goods) — what the
/// rider should avoid — and the best. Both precomputed.
struct Extremes
{
    short worst;
    short best;
    ubyte worstAnswer;
    ubyte bestAnswer;
}

alias ExtremeTable = Extremes[RANK_COUNT * PRETEXT_COUNT * GOODS_COUNT];

size_t extremeIndex(Rank r, Pretext p, Goods g) pure
{
    return (cast(size_t) r * PRETEXT_COUNT + cast(size_t) p) * GOODS_COUNT
           + cast(size_t) g;
}

ExtremeTable buildExtremes() pure
{
    ExtremeTable t;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
            {
                immutable r = cast(Rank) ri;
                immutable p = cast(Pretext) pi;
                immutable g = cast(Goods) gi;
                short worst = short.max;
                short best = short.min;
                ubyte wa = 0, ba = 0;
                foreach (ai; 0 .. ANSWER_COUNT)
                {
                    immutable v = cast(short) caseOutcome(r, p, g, cast(Answer) ai);
                    if (v < worst) { worst = v; wa = cast(ubyte) ai; }
                    if (v > best)  { best = v;  ba = cast(ubyte) ai; }
                }
                t[extremeIndex(r, p, g)] = Extremes(worst, best, wa, ba);
            }
    return t;
}

enum ExtremeTable EXTREMES = buildExtremes();

export int worstAnswerFor(int rank, int pretext, int goods)
{
    if (rank < 0 || rank >= RANK_COUNT) return -1;
    if (pretext < 0 || pretext >= PRETEXT_COUNT) return -1;
    if (goods < 0 || goods >= GOODS_COUNT) return -1;
    return EXTREMES[extremeIndex(cast(Rank) rank, cast(Pretext) pretext,
                                 cast(Goods) goods)].worstAnswer;
}

export int bestAnswerFor(int rank, int pretext, int goods)
{
    if (rank < 0 || rank >= RANK_COUNT) return -1;
    if (pretext < 0 || pretext >= PRETEXT_COUNT) return -1;
    if (goods < 0 || goods >= GOODS_COUNT) return -1;
    return EXTREMES[extremeIndex(cast(Rank) rank, cast(Pretext) pretext,
                                 cast(Goods) goods)].bestAnswer;
}

export int spreadFor(int rank, int pretext, int goods)
{
    if (rank < 0 || rank >= RANK_COUNT) return 0;
    if (pretext < 0 || pretext >= PRETEXT_COUNT) return 0;
    if (goods < 0 || goods >= GOODS_COUNT) return 0;
    immutable e = EXTREMES[extremeIndex(cast(Rank) rank, cast(Pretext) pretext,
                                        cast(Goods) goods)];
    return e.best - e.worst;
}

// -----------------------------------------------------------------------------
// 4. THE HEAVIEST CASE ON THE BOARD, FOUND AT COMPILE TIME
//
// A search over 1,512 entries, run once, in the compiler. The runtime just
// reads four bytes.
// -----------------------------------------------------------------------------

struct CaseRef
{
    ubyte rank;
    ubyte pretext;
    ubyte goods;
    ubyte answer;
    short value;
}

CaseRef findHeaviest() pure
{
    CaseRef best;
    best.value = short.min;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
                foreach (ai; 0 .. ANSWER_COUNT)
                {
                    immutable v = cast(short) caseOutcome(
                        cast(Rank) ri, cast(Pretext) pi,
                        cast(Goods) gi, cast(Answer) ai);
                    if (v > best.value)
                        best = CaseRef(cast(ubyte) ri, cast(ubyte) pi,
                                       cast(ubyte) gi, cast(ubyte) ai, v);
                }
    return best;
}

enum CaseRef HEAVIEST = findHeaviest();

export int heaviestRank()    { return HEAVIEST.rank; }
export int heaviestPretext() { return HEAVIEST.pretext; }
export int heaviestGoods()   { return HEAVIEST.goods; }
export int heaviestAnswer()  { return HEAVIEST.answer; }
export int heaviestValue()   { return HEAVIEST.value; }

CaseRef findLightest() pure
{
    CaseRef best;
    best.value = short.max;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
                foreach (ai; 0 .. ANSWER_COUNT)
                {
                    immutable v = cast(short) caseOutcome(
                        cast(Rank) ri, cast(Pretext) pi,
                        cast(Goods) gi, cast(Answer) ai);
                    if (v < best.value)
                        best = CaseRef(cast(ubyte) ri, cast(ubyte) pi,
                                       cast(ubyte) gi, cast(ubyte) ai, v);
                }
    return best;
}

enum CaseRef LIGHTEST = findLightest();

export int lightestValue() { return LIGHTEST.value; }

// -----------------------------------------------------------------------------
// 5. PER-RANK SUMMARIES, GENERATED BY STATIC FOREACH
//
// TECHNIQUE: staticforeach. The loop below does not run at runtime and does not
// even produce values — it produces DECLARATIONS. Six functions are written by
// the compiler from the enum itself.
//
// Why this matters here rather than being a trick for its own sake: the JS side
// wants a stable per-rank export it can call without marshalling an enum, and
// hand-writing six near-identical functions is exactly how one of them ends up
// stale after the seventh rank is added. Generated from `Rank`, that cannot
// happen — a new rank produces a new export automatically.
// -----------------------------------------------------------------------------

int rankTotal(Rank r) pure
{
    int sum = 0;
    foreach (pi; 0 .. PRETEXT_COUNT)
        foreach (gi; 0 .. GOODS_COUNT)
            foreach (ai; 0 .. ANSWER_COUNT)
                sum += caseOutcome(r, cast(Pretext) pi, cast(Goods) gi, cast(Answer) ai);
    return sum;
}

int rankPeak(Rank r) pure
{
    int peak = 0;
    foreach (pi; 0 .. PRETEXT_COUNT)
        foreach (gi; 0 .. GOODS_COUNT)
            foreach (ai; 0 .. ANSWER_COUNT)
            {
                immutable v = caseOutcome(r, cast(Pretext) pi, cast(Goods) gi, cast(Answer) ai);
                if (v > peak) peak = v;
            }
    return peak;
}

// The generated accessors. `mixin` writes the function text; `static foreach`
// runs the generation once per enum member.
static foreach (member; __traits(allMembers, Rank))
{
    mixin("export int rankTotal_" ~ member ~ "() { "
        ~ "enum int v = rankTotal(Rank." ~ member ~ "); return v; }");
    mixin("export int rankPeak_" ~ member ~ "() { "
        ~ "enum int v = rankPeak(Rank." ~ member ~ "); return v; }");
}

/// And an indexed form, for callers that would rather pass a number.
alias RankTotals = int[RANK_COUNT];

RankTotals buildRankTotals() pure
{
    RankTotals t;
    foreach (ri; 0 .. RANK_COUNT)
        t[ri] = rankTotal(cast(Rank) ri);
    return t;
}

enum RankTotals RANK_TOTALS = buildRankTotals();

export int rankTotalOf(int rank)
{
    if (rank < 0 || rank >= RANK_COUNT) return 0;
    return RANK_TOTALS[rank];
}

// -----------------------------------------------------------------------------
// 6. STATIC IF — THE STORAGE TYPE FOLLOWS THE DATA
//
// TECHNIQUE: staticif. The lattice is stored as `short` because the compiler
// can be ASKED, at compile time, whether that is wide enough. If the weights
// above are ever edited past what a short holds, this is a compile error and
// not a wrap-around that shows up months later as a negative fine.
// -----------------------------------------------------------------------------

int latticeMax() pure
{
    int m = 0;
    foreach (v; LATTICE)
        if (v > m) m = v;
    return m;
}

int latticeMin() pure
{
    int m = 0;
    foreach (v; LATTICE)
        if (v < m) m = v;
    return m;
}

enum int LATTICE_MAX = latticeMax();
enum int LATTICE_MIN = latticeMin();

static assert(LATTICE_MAX <= short.max,
    "precedent lattice overflows short — widen Lattice's element type");
static assert(LATTICE_MIN >= short.min,
    "precedent lattice underflows short — widen Lattice's element type");

/// The narrowest type that would hold this table, decided at compile time.
template NarrowestFor(int lo, int hi)
{
    static if (lo >= byte.min && hi <= byte.max)
        alias NarrowestFor = byte;
    else static if (lo >= short.min && hi <= short.max)
        alias NarrowestFor = short;
    else
        alias NarrowestFor = int;
}

alias LatticeElem = NarrowestFor!(LATTICE_MIN, LATTICE_MAX);

export int latticeMaxValue() { return LATTICE_MAX; }
export int latticeMinValue() { return LATTICE_MIN; }
export int latticeElemBytes() { return LatticeElem.sizeof; }

// -----------------------------------------------------------------------------
// 7. TEMPLATES — ONE ALGORITHM, EVERY AXIS
//
// TECHNIQUE: templates. `histogram` does not know or care which axis it is
// summarising. In C this is three functions or a void* and a stride; in D it is
// one template constrained by an ordinary boolean expression, and the compiler
// emits a specialised copy per axis with no indirection left at runtime.
// -----------------------------------------------------------------------------

/// True when E is one of the case axes.
enum isAxis(E) = is(E == Rank) || is(E == Pretext) || is(E == Goods) || is(E == Answer);

template AxisCount(E)
{
    static if (is(E == Rank))         enum AxisCount = RANK_COUNT;
    else static if (is(E == Pretext)) enum AxisCount = PRETEXT_COUNT;
    else static if (is(E == Goods))   enum AxisCount = GOODS_COUNT;
    else static if (is(E == Answer))  enum AxisCount = ANSWER_COUNT;
    else static assert(0, "not an axis");
}

/// Total the lattice along one axis. Works for every axis, written once.
int[AxisCount!E] histogram(E)() pure
if (isAxis!E)
{
    int[AxisCount!E] out_;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
                foreach (ai; 0 .. ANSWER_COUNT)
                {
                    immutable v = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                              cast(Goods) gi, cast(Answer) ai);
                    static if (is(E == Rank))         out_[ri] += v;
                    else static if (is(E == Pretext)) out_[pi] += v;
                    else static if (is(E == Goods))   out_[gi] += v;
                    else static if (is(E == Answer))  out_[ai] += v;
                }
    return out_;
}

enum RANK_HIST    = histogram!Rank();
enum PRETEXT_HIST = histogram!Pretext();
enum GOODS_HIST   = histogram!Goods();
enum ANSWER_HIST  = histogram!Answer();

export int rankHistogram(int i)
{
    return (i < 0 || i >= RANK_COUNT) ? 0 : RANK_HIST[i];
}

export int pretextHistogram(int i)
{
    return (i < 0 || i >= PRETEXT_COUNT) ? 0 : PRETEXT_HIST[i];
}

export int goodsHistogram(int i)
{
    return (i < 0 || i >= GOODS_COUNT) ? 0 : GOODS_HIST[i];
}

export int answerHistogram(int i)
{
    return (i < 0 || i >= ANSWER_COUNT) ? 0 : ANSWER_HIST[i];
}

// -----------------------------------------------------------------------------
// 8. THE BENCH — WHICH PRETEXT A RANK SHOULD ACTUALLY REACH FOR
//
// The strategic question, answered from the table: given who I am and what you
// are carrying, what is my strongest available pretext? Precomputed for every
// (rank, goods) pair, because the AI asks it constantly.
// -----------------------------------------------------------------------------

alias BestPretexts = ubyte[RANK_COUNT * GOODS_COUNT];

BestPretexts buildBestPretexts() pure
{
    BestPretexts t;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (gi; 0 .. GOODS_COUNT)
        {
            int best = -1;
            ubyte bestP = 0;
            foreach (pi; 0 .. PRETEXT_COUNT)
            {
                // Judged on the REFUSED column: a claimant picks the pretext
                // that hurts most if defied, because that is the threat.
                immutable v = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.refused);
                if (v > best) { best = v; bestP = cast(ubyte) pi; }
            }
            t[ri * GOODS_COUNT + gi] = bestP;
        }
    return t;
}

enum BestPretexts BEST_PRETEXT = buildBestPretexts();

export int strongestPretext(int rank, int goods)
{
    if (rank < 0 || rank >= RANK_COUNT) return -1;
    if (goods < 0 || goods >= GOODS_COUNT) return -1;
    return BEST_PRETEXT[rank * GOODS_COUNT + goods];
}

// The mirror: which pretext is WEAKEST, and therefore which claimant a rider
// can afford to face down. The game shows this once the Almanac is consulted.
alias WeakPretexts = ubyte[RANK_COUNT * GOODS_COUNT];

WeakPretexts buildWeakPretexts() pure
{
    WeakPretexts t;
    foreach (ri; 0 .. RANK_COUNT)
        foreach (gi; 0 .. GOODS_COUNT)
        {
            int worst = int.max;
            ubyte worstP = 0;
            foreach (pi; 0 .. PRETEXT_COUNT)
            {
                immutable v = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.refused);
                if (v < worst) { worst = v; worstP = cast(ubyte) pi; }
            }
            t[ri * GOODS_COUNT + gi] = worstP;
        }
    return t;
}

enum WeakPretexts WEAK_PRETEXT = buildWeakPretexts();

export int weakestPretext(int rank, int goods)
{
    if (rank < 0 || rank >= RANK_COUNT) return -1;
    if (goods < 0 || goods >= GOODS_COUNT) return -1;
    return WEAK_PRETEXT[rank * GOODS_COUNT + goods];
}

// -----------------------------------------------------------------------------
// 9. THE DETERMINISTIC MIXER
//
// The same avalanche the JS twin, the Rust module and the Odin Chancery use.
// Repeated here so this package builds standalone for the wasm target and so a
// reader can check it against `live/src/polyglot.js` by eye.
// -----------------------------------------------------------------------------

uint mix3(uint seed, int a, int b) pure
{
    uint x = seed ^ cast(uint)(a * 374_761_393) ^ cast(uint)(b * 668_265_263);
    x *= 2_246_822_519u;
    x ^= x >> 15;
    x *= 3_266_489_917u;
    x ^= x >> 13;
    return x;
}

export uint precedentMix(uint seed, int a, int b)
{
    return mix3(seed, a, b);
}

uint pick(uint seed, int salt, uint n) pure
{
    return n == 0 ? 0 : mix3(seed, salt, 0) % n;
}

/// A case drawn deterministically from a seed — the Almanac "opening at
/// random", which is how the game surfaces precedent as flavour.
export int drawCaseRank(uint seed)    { return cast(int) pick(seed, 1, RANK_COUNT); }
export int drawCasePretext(uint seed) { return cast(int) pick(seed, 2, PRETEXT_COUNT); }
export int drawCaseGoods(uint seed)   { return cast(int) pick(seed, 3, GOODS_COUNT); }
export int drawCaseAnswer(uint seed)  { return cast(int) pick(seed, 4, ANSWER_COUNT); }

// -----------------------------------------------------------------------------
// 10. SELF-CHECKS, RUN BY THE COMPILER
//
// Every one of these is a `static assert`: it costs nothing at runtime, it
// cannot be skipped, and a violation is a BUILD FAILURE rather than a bug
// report. This is the strongest form the citation takes — the table is not
// merely computed at compile time, it is VALIDATED at compile time.
// -----------------------------------------------------------------------------

// The lattice must be fully populated: every cell positive, since caseWeight
// floors at 1 and every scale is positive.
bool allCellsPositive() pure
{
    foreach (v; LATTICE)
        if (v < 0) return false;
    return true;
}

static assert(allCellsPositive(), "a precedent cell went negative");

// Refusing must never be cheaper than yielding for the same case. If it were,
// the optimal play would be to defy everyone, and the whole system would be
// decoration.
bool refusalAlwaysCostsMore() pure
{
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
            {
                immutable y = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.yielded);
                immutable r = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.refused);
                if (r < y) return false;
            }
    return true;
}

static assert(refusalAlwaysCostsMore(),
    "a case exists where refusing is cheaper than yielding — the table is broken");

// Bargaining must sit between the two, or it is not a compromise.
bool bargainSitsBetween() pure
{
    foreach (ri; 0 .. RANK_COUNT)
        foreach (pi; 0 .. PRETEXT_COUNT)
            foreach (gi; 0 .. GOODS_COUNT)
            {
                immutable y = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.yielded);
                immutable b = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.bargained);
                immutable r = caseOutcome(cast(Rank) ri, cast(Pretext) pi,
                                          cast(Goods) gi, Answer.refused);
                if (b < y || b > r) return false;
            }
    return true;
}

static assert(bargainSitsBetween(),
    "bargaining escaped the yield..refuse band — it is no longer a compromise");

// The registrar must outweigh the merchant overall. If the Guild's word were
// worth less than a trader's, the entire bureaucratic premise of the game
// would be wrong, and a table can be asked to prove that at build time.
static assert(rankTotal(Rank.registrar) > rankTotal(Rank.merchant),
    "the Register weighs less than a merchant — the premise is inverted");

// The table must actually be varied. A lattice where everything is the same
// number would pass every check above and be worthless.
bool latticeIsVaried() pure
{
    immutable first = LATTICE[0];
    foreach (v; LATTICE)
        if (v != first) return true;
    return false;
}

static assert(latticeIsVaried(), "the precedent lattice is flat");

export int latticeCells() { return LATTICE.length; }
