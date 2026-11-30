module assize;

// =============================================================================
// THE ASSIZE — the court that actually hears the claim.
//
// WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.16, the fourth and last of the D graft. The pieces exist and do not yet
// meet: `precedent.d` knows what the cases have held, `rollofarms.d` knows who
// is entitled to be heard, and the Odin Chancery knows who already owes whom.
// The Assize is the sitting where those three become one number — a VERDICT —
// and it is the only place in the game where all three systems are in the room
// at once.
//
// This module leans on the parts of D the first three did not need:
//
//   `contracts`   — `in` and `out` blocks are preconditions and
//                   postconditions the LANGUAGE enforces, written beside the
//                   function rather than as the first six lines of its body.
//                   Under `-release` they compile out entirely, so a debug
//                   build is checked and the shipped wasm pays nothing.
//   `traits`      — `__traits(allMembers, ...)` is compile-time REFLECTION over
//                   a type. The verdict table's field names, count and order
//                   are read off the struct itself, so adding a field to a
//                   verdict cannot leave the reporting behind.
//   `mixintemplate`— a reusable block of DECLARATIONS injected into a type.
//                   Not a function call and not inheritance: the members are
//                   textually part of the host, so there is no vtable and no
//                   indirection.
//   `aliasthis`   — one member stands in for the whole struct, giving a
//                   distinct type that still behaves like the number it wraps.
//   `ufcs`        — the sitting reads as a pipeline of free functions.
//   `ctfe`        — the bench's disposition table, as ever, built by the
//                   compiler.
//
// betterC caveats already learned and respected here: no exceptions (so no
// `scope(failure)`), no GC (so no concatenation, no array literals, even in
// CTFE), and no libc (so no `memcmp` — string equality is done by hand).
// =============================================================================

// No blanket `extern(C):` — see blazon.d §0 for what that costs.

// -----------------------------------------------------------------------------
// 0. DISTINCT NUMBERS THAT STILL ADD UP
//
// TECHNIQUE: aliasthis. `Standing` is its own type — it cannot be handed to a
// function expecting a Turn — but `alias value this` lets it be used in
// arithmetic as the int it wraps. Odin's `distinct` gives the first half of
// that; `alias this` gives the second, which is the difference worth showing.
// -----------------------------------------------------------------------------

struct Standing
{
    int value;
    alias value this;      // behaves as an int wherever an int is wanted
}

struct Weight
{
    int value;
    alias value this;
}

Standing standing(int v) pure { return Standing(v); }
Weight weight(int v) pure { return Weight(v); }

// -----------------------------------------------------------------------------
// 1. THE BENCH
//
// Who is sitting. A bench's disposition shifts the verdict before a word is
// spoken, which is the honest model of how any court has ever worked.
// -----------------------------------------------------------------------------

enum Bench : ubyte
{
    circuit = 0,     // a travelling justice: quick, cheap, and shallow
    seat,            // the local Seat: knows everyone, which cuts both ways
    guild,           // the Guild's own: procedural to a fault
    crown,           // the Crown's assize: rare, slow, and final
}

enum BENCH_COUNT = 4;

/// How much the bench favours the CLAIMANT over the rider, in tenths.
/// A circuit justice wants to be elsewhere and rules for whoever is loudest;
/// the Crown's assize is the only bench that reliably rules against rank.
int benchLean(Bench b) pure
{
    final switch (b)
    {
        case Bench.circuit: return 12;
        case Bench.seat:    return 11;
        case Bench.guild:   return 10;   // procedurally neutral, by design
        case Bench.crown:   return 8;
    }
}

/// How much weight the bench gives to PRECEDENT as against the arms in front
/// of it. The Guild reads the Almanac; the Seat looks at whose banner it is.
int benchPrecedenceWeight(Bench b) pure
{
    final switch (b)
    {
        case Bench.circuit: return 4;
        case Bench.seat:    return 3;
        case Bench.guild:   return 9;
        case Bench.crown:   return 7;
    }
}

int benchArmsWeight(Bench b) pure
{
    final switch (b)
    {
        case Bench.circuit: return 6;
        case Bench.seat:    return 9;
        case Bench.guild:   return 3;
        case Bench.crown:   return 5;
    }
}

/// How long the bench takes, in Great Game turns. The Crown is worth waiting
/// for and that wait is the cost: a promise may lapse while you are in court.
int benchDelay(Bench b) pure
{
    final switch (b)
    {
        case Bench.circuit: return 1;
        case Bench.seat:    return 2;
        case Bench.guild:   return 5;
        case Bench.crown:   return 9;
    }
}

// -----------------------------------------------------------------------------
// 2. THE DISPOSITION TABLE, BUILT BY THE COMPILER
//
// Bench x answer. Precomputed because the strategic AI asks "which bench
// should I take this to?" for every open claim, every turn.
// -----------------------------------------------------------------------------

enum ANSWER_COUNT = 3;   // yielded, refused, bargained

alias Disposition = short[BENCH_COUNT * ANSWER_COUNT];

size_t dispIndex(Bench b, int answer) pure
{
    return cast(size_t) b * ANSWER_COUNT + cast(size_t) answer;
}

int dispositionFor(Bench b, int answer) pure
{
    immutable lean = benchLean(b);
    // Yielding is cheap everywhere; refusing is dear before a bench that
    // leans; bargaining is the only answer whose cost barely moves with the
    // bench, which is precisely why it is the coward's reliable option.
    final switch (answer)
    {
        case 0: return (lean * 4) / 10;      // yielded
        case 1: return (lean * 13) / 10;     // refused
        case 2: return (lean * 9) / 10;      // bargained
    }
}

Disposition buildDisposition() pure
{
    Disposition t;
    foreach (b; 0 .. BENCH_COUNT)
        foreach (a; 0 .. ANSWER_COUNT)
            t[dispIndex(cast(Bench) b, a)] = cast(short) dispositionFor(cast(Bench) b, a);
    return t;
}

enum Disposition DISPOSITION = buildDisposition();

extern(C) export int benchDisposition(int bench, int answer)
{
    if (bench < 0 || bench >= BENCH_COUNT) return 0;
    if (answer < 0 || answer >= ANSWER_COUNT) return 0;
    return DISPOSITION[dispIndex(cast(Bench) bench, answer)];
}

extern(C) export int benchDelayTurns(int bench)
{
    if (bench < 0 || bench >= BENCH_COUNT) return 0;
    return benchDelay(cast(Bench) bench);
}

// -----------------------------------------------------------------------------
// 3. MIXIN TEMPLATE — THE SHARED LEDGER MEMBERS
//
// TECHNIQUE: mixintemplate. Both a Claim and a Counterclaim need the same six
// bookkeeping members and the same three accessors. Inheritance would add a
// vtable; a base struct would add a member to reach through; copy-paste would
// drift. A mixin template injects the DECLARATIONS textually into each host,
// so they are first-class members of both with no indirection at all.
// -----------------------------------------------------------------------------

mixin template Bookkeeping()
{
    int house;          // whose claim
    int plane;          // over what ground
    int openedTurn;     // when it was entered
    int weightRaw;      // the precedent weight, before the bench
    int armsRaw;        // the heraldic precedence, before the bench
    bool withdrawn;

    /// Has this been sitting long enough to have gone stale?
    bool stale(int now, int span) const pure
    {
        return !withdrawn && (now - openedTurn) > span;
    }

    /// The unweighted merit, before any bench touches it.
    int merit() const pure
    {
        return weightRaw + armsRaw;
    }

    /// A withdrawn matter has no merit at all, which is the point of
    /// withdrawing one.
    int liveMerit() const pure
    {
        return withdrawn ? 0 : merit();
    }
}

struct Claim
{
    mixin Bookkeeping;
    int pretext;
    int goods;
}

struct Counterclaim
{
    mixin Bookkeeping;
    int groundsCited;
}

// The mixin must actually have landed in BOTH hosts. `__traits` can be asked
// at compile time, so this is proven rather than assumed.
static assert(__traits(hasMember, Claim, "liveMerit"),
    "the Bookkeeping mixin did not land in Claim");
static assert(__traits(hasMember, Counterclaim, "liveMerit"),
    "the Bookkeeping mixin did not land in Counterclaim");
static assert(__traits(hasMember, Claim, "withdrawn"),
    "Claim lost its withdrawn flag");

// -----------------------------------------------------------------------------
// 4. THE VERDICT
//
// TECHNIQUE: traits. The verdict's shape is read off the struct by compile-time
// reflection, so the field COUNT and the per-field accessors below are derived
// from the declaration rather than maintained alongside it.
// -----------------------------------------------------------------------------

struct Verdict
{
    int forClaimant;     // standing moved toward the claimant
    int forRider;        // standing moved toward the rider
    int costTurns;       // how long the sitting took
    int costEssence;     // what it cost to be heard
    int precedentSet;    // whether this becomes a citable case (0/1)
}

/// The number of fields, read off the type. Adding a field to Verdict updates
/// this automatically — which is the whole reason to ask the compiler rather
/// than to write `5`.
enum VERDICT_FIELDS = __traits(allMembers, Verdict).length;

extern(C) export int verdictFieldCount() { return cast(int) VERDICT_FIELDS; }

/// The field NAMES' lengths, generated from the type. The UI uses these to lay
/// out the verdict plate without hard-coding a column width per field.
static foreach (i, name; __traits(allMembers, Verdict))
{
    mixin("extern(C) export int verdictFieldNameLen_" ~ i.stringof ~ "() { "
        ~ "enum int v = cast(int) \"" ~ name ~ "\".length; return v; }");
}

// -----------------------------------------------------------------------------
// 5. THE SITTING
//
// TECHNIQUE: contracts. The `in` block states what must be true of the inputs
// and the `out` block what must be true of the result. They are part of the
// function's declaration, not the first six lines of its body, and under
// `-release` they vanish — so the debug build is checked and the shipped wasm
// carries none of it.
//
// This is the technique that would have caught the very bugs this session
// already hit by other means: a due date before a taken date, an out-of-range
// enum, a score that escaped its band.
// -----------------------------------------------------------------------------

/// Hear a claim. Returns the verdict.
Verdict hear(Bench b, Claim c, int answer, int riderStanding, int now) pure
in
{
    assert(answer >= 0 && answer < ANSWER_COUNT, "answer out of range");
    assert(c.openedTurn <= now, "a claim cannot be heard before it was made");
    assert(c.house >= 0, "a claim must belong to a house");
}
out (v)
{
    // A sitting always costs at least the bench's own delay. A verdict that
    // took no time is a verdict that did not happen.
    assert(v.costTurns >= 1, "a sitting took no time at all");
    // And neither side may be awarded a negative amount; the loser is awarded
    // nothing, which is a different thing from being fined here.
    assert(v.forClaimant >= 0, "the claimant was awarded a negative amount");
    assert(v.forRider >= 0, "the rider was awarded a negative amount");
}
do
{
    Verdict v;

    immutable pw = benchPrecedenceWeight(b);
    immutable aw = benchArmsWeight(b);
    immutable disp = dispositionFor(b, answer);

    // The claimant's case: precedent and arms, weighted by what this bench
    // actually reads, then bent by its disposition toward the answer given.
    immutable base = (c.weightRaw * pw + c.armsRaw * aw) / 10;
    int claimant = (base * disp) / 10;

    // The rider's answer. Standing already earned is the only thing a rider
    // brings into a room like this, and it is worth less than it feels.
    int rider = riderStanding / 3;
    if (answer == 2) rider += base / 4;      // a bargain is partly the rider's
    if (c.withdrawn) { claimant = 0; rider += 2; }

    if (claimant < 0) claimant = 0;
    if (rider < 0) rider = 0;

    v.forClaimant = claimant;
    v.forRider = rider;
    v.costTurns = benchDelay(b);
    v.costEssence = 8 + benchDelay(b) * 4;
    // Only the Guild and the Crown set precedent. A circuit justice's ruling
    // binds nobody, which is exactly why it is quick.
    v.precedentSet = (b == Bench.guild || b == Bench.crown) ? 1 : 0;
    return v;
}

// -----------------------------------------------------------------------------
// 6. THE FLAT ABI
//
// Contracts do not cross the C boundary, so the exported wrapper validates by
// returning zero rather than by asserting. Both layers exist on purpose: the
// contract catches OUR bugs during development, the bounds check catches the
// CALLER's bugs forever.
// -----------------------------------------------------------------------------

__gshared Verdict g_lastVerdict;

extern(C) export int assizeHear(int bench, int house, int plane, int openedTurn,
                                int weightRaw, int armsRaw, int withdrawn,
                                int pretext, int goods,
                                int answer, int riderStanding, int now)
{
    if (bench < 0 || bench >= BENCH_COUNT) return 0;
    if (answer < 0 || answer >= ANSWER_COUNT) return 0;
    if (house < 0) return 0;
    if (openedTurn > now) return 0;

    Claim c;
    c.house = house;
    c.plane = plane;
    c.openedTurn = openedTurn;
    c.weightRaw = weightRaw;
    c.armsRaw = armsRaw;
    c.withdrawn = withdrawn != 0;
    c.pretext = pretext;
    c.goods = goods;

    g_lastVerdict = hear(cast(Bench) bench, c, answer, riderStanding, now);
    return 1;
}

extern(C) export int verdictForClaimant() { return g_lastVerdict.forClaimant; }
extern(C) export int verdictForRider()    { return g_lastVerdict.forRider; }
extern(C) export int verdictCostTurns()   { return g_lastVerdict.costTurns; }
extern(C) export int verdictCostEssence() { return g_lastVerdict.costEssence; }
extern(C) export int verdictSetsPrecedent() { return g_lastVerdict.precedentSet; }

// -----------------------------------------------------------------------------
// 7. WHICH BENCH SHOULD YOU CHOOSE?
//
// The strategic question, and the reason the whole module exists. A rider with
// a weak case wants a slow bench; a rider with a strong one wants it heard
// before anything changes. Precomputed across every bench for a given case.
// -----------------------------------------------------------------------------

/// The rider's net position if this case is heard before this bench.
///
/// THE TIME COST IS PART OF THE NET, AND MUST BE.
///
/// The first version of this returned `forRider - forClaimant` and nothing
/// else. Because the Crown has the lowest lean of any bench, that made the
/// Crown strictly optimal for EVERY case — the "choice" of bench was not a
/// choice at all, and `everyBenchIsSometimesBest` only passed because ties
/// fall through to the first bench in the loop. A dominant option that
/// survives its own balance check is worse than no check.
///
/// So the wait counts. Every turn in court is a turn the Chancery's promises
/// keep ageing toward their dates (Odin, v2.11), and a lapsed oath costs more
/// than most verdicts award. Two points a turn makes the Crown's nine-turn
/// sitting an eighteen-point premium — worth it for a heavy case, ruinous for
/// a trivial one, which is exactly the decision the bench menu should pose.
int netForRider(Bench b, Claim c, int answer, int riderStanding, int now) pure
{
    immutable v = hear(b, c, answer, riderStanding, now);
    return v.forRider - v.forClaimant - v.costTurns * 2;
}

extern(C) export int bestBenchFor(int house, int openedTurn, int weightRaw,
                                  int armsRaw, int answer, int riderStanding, int now)
{
    if (answer < 0 || answer >= ANSWER_COUNT) return -1;
    if (house < 0 || openedTurn > now) return -1;

    Claim c;
    c.house = house;
    c.openedTurn = openedTurn;
    c.weightRaw = weightRaw;
    c.armsRaw = armsRaw;

    int best = int.min;
    int bestBench = 0;
    foreach (b; 0 .. BENCH_COUNT)
    {
        immutable n = netForRider(cast(Bench) b, c, answer, riderStanding, now);
        if (n > best) { best = n; bestBench = b; }
    }
    return bestBench;
}

extern(C) export int worstBenchFor(int house, int openedTurn, int weightRaw,
                                   int armsRaw, int answer, int riderStanding, int now)
{
    if (answer < 0 || answer >= ANSWER_COUNT) return -1;
    if (house < 0 || openedTurn > now) return -1;

    Claim c;
    c.house = house;
    c.openedTurn = openedTurn;
    c.weightRaw = weightRaw;
    c.armsRaw = armsRaw;

    int worst = int.max;
    int worstBench = 0;
    foreach (b; 0 .. BENCH_COUNT)
    {
        immutable n = netForRider(cast(Bench) b, c, answer, riderStanding, now);
        if (n < worst) { worst = n; worstBench = b; }
    }
    return worstBench;
}

// -----------------------------------------------------------------------------
// 7b. THE COUNTERCLAIM
//
// A rider is not obliged to stand there and be sued. A counterclaim says: you
// have brought me before a bench, and while we are all here, I have something
// of yours to raise.
//
// `Counterclaim` shares the Bookkeeping mixin with `Claim` — that is what the
// mixin was FOR, and leaving the type declared but unheard would have made the
// technique a demonstration rather than a use. Its distinct member is
// `groundsCited`: how much of the record the rider can actually point to.
//
// The rule that makes this interesting rather than free: a counterclaim is
// heard by the SAME bench, so it inherits that bench's lean — which cuts
// against the rider too. Countering before a bench that favours rank is how a
// small matter becomes a large one.
// -----------------------------------------------------------------------------

Counterclaim counterOver(Counterclaim k, int plane) pure { k.plane = plane; return k; }
Counterclaim counterBy(Counterclaim k, int house) pure { k.house = house; return k; }
Counterclaim citingGrounds(Counterclaim k, int n) pure { k.groundsCited = n; return k; }
Counterclaim counterCiting(Counterclaim k, int w) pure { k.weightRaw = w; return k; }
Counterclaim counterUnderArms(Counterclaim k, int a) pure { k.armsRaw = a; return k; }
Counterclaim counterEnteredOn(Counterclaim k, int t) pure { k.openedTurn = t; return k; }

/// What a counterclaim is worth before this bench.
///
/// Grounds cited matter more than merit here: a counterclaim is an argument
/// from the RECORD, and a bench that reads precedent closely rewards it. Before
/// a circuit justice, who reads nothing, citing the record is nearly wasted
/// breath — which is a reason to have gone somewhere else.
int counterWorth(Bench b, Counterclaim k) pure
in
{
    assert(k.groundsCited >= 0, "grounds cited cannot be negative");
}
out (n)
{
    assert(n >= 0, "a counterclaim came out negative");
}
do
{
    if (k.withdrawn) return 0;
    immutable pw = benchPrecedenceWeight(b);
    immutable merit = k.liveMerit();
    // Each ground cited is worth the bench's appetite for precedent.
    int n = (merit * 4) / 10 + k.groundsCited * pw;
    // A counterclaim raised the same turn it was answered reads as prepared,
    // which is to say premeditated, and benches dislike that.
    if (k.openedTurn == 0) n -= 3;
    return n < 0 ? 0 : n;
}

/// The whole sitting, both matters at once. Returns the rider's NET, which is
/// the number the strategic layer actually wants.
int hearWithCounter(Bench b, Claim c, Counterclaim k, int answer,
                    int riderStanding, int now) pure
{
    immutable v = hear(b, c, answer, riderStanding, now);
    immutable cw = counterWorth(b, k);
    // The counterclaim offsets the award, but the bench's lean applies to it
    // as well — you do not escape the room's disposition by speaking second.
    immutable lean = benchLean(b);
    immutable offset = (cw * 10) / lean;
    return v.forRider + offset - v.forClaimant - v.costTurns * 2;
}

extern(C) export int assizeCounter(int bench, int house, int plane, int openedTurn,
                                   int weightRaw, int armsRaw, int groundsCited,
                                   int withdrawn)
{
    if (bench < 0 || bench >= BENCH_COUNT) return 0;
    if (groundsCited < 0) return 0;
    Counterclaim k;
    k.house = house;
    k.plane = plane;
    k.openedTurn = openedTurn;
    k.weightRaw = weightRaw;
    k.armsRaw = armsRaw;
    k.groundsCited = groundsCited;
    k.withdrawn = withdrawn != 0;
    return counterWorth(cast(Bench) bench, k);
}

extern(C) export int assizeNetWithCounter(int bench, int cHouse, int cWeight, int cArms,
                                          int kWeight, int kArms, int grounds,
                                          int answer, int riderStanding, int now)
{
    if (bench < 0 || bench >= BENCH_COUNT) return 0;
    if (answer < 0 || answer >= ANSWER_COUNT) return 0;
    if (cHouse < 0 || grounds < 0) return 0;
    Claim c;
    c.house = cHouse;
    c.openedTurn = 0;
    c.weightRaw = cWeight;
    c.armsRaw = cArms;
    Counterclaim k;
    k.house = 0;
    k.openedTurn = 1;
    k.weightRaw = kWeight;
    k.armsRaw = kArms;
    k.groundsCited = grounds;
    return hearWithCounter(cast(Bench) bench, c, k, answer, riderStanding, now);
}

/// Citing the record must be worth MORE before the Guild than before a circuit
/// justice, or the whole reason to choose a bench collapses.
bool groundsMatterMoreToTheGuild() pure
{
    Counterclaim k;
    k.house = 1;
    k.openedTurn = 2;
    k.weightRaw = 40;
    k.armsRaw = 20;
    k.groundsCited = 3;
    return counterWorth(Bench.guild, k) > counterWorth(Bench.circuit, k);
}

static assert(groundsMatterMoreToTheGuild(),
    "citing the record is worth as much to a circuit justice as to the Guild");

/// A withdrawn counterclaim must be worth exactly nothing.
bool withdrawnCounterIsWorthless() pure
{
    Counterclaim k;
    k.house = 1;
    k.openedTurn = 2;
    k.weightRaw = 400;
    k.armsRaw = 400;
    k.groundsCited = 9;
    k.withdrawn = true;
    foreach (b; 0 .. BENCH_COUNT)
        if (counterWorth(cast(Bench) b, k) != 0) return false;
    return true;
}

static assert(withdrawnCounterIsWorthless(),
    "a withdrawn counterclaim still carries weight");

// -----------------------------------------------------------------------------
// 8. UFCS — THE SITTING AS A PIPELINE
//
// TECHNIQUE: ufcs. Free functions, chained left to right. No builder type, no
// methods added to Claim, nothing mutated in place.
// -----------------------------------------------------------------------------

Claim overGround(Claim c, int plane) pure { c.plane = plane; return c; }
Claim broughtBy(Claim c, int house) pure { c.house = house; return c; }
Claim onPretext(Claim c, int p) pure { c.pretext = p; return c; }
Claim regarding(Claim c, int g) pure { c.goods = g; return c; }
Claim citing(Claim c, int w) pure { c.weightRaw = w; return c; }
Claim underArms(Claim c, int a) pure { c.armsRaw = a; return c; }
Claim enteredOn(Claim c, int turn) pure { c.openedTurn = turn; return c; }
Claim withdraw(Claim c) pure { c.withdrawn = true; return c; }

/// Reads as a sentence, and every step is an ordinary free function.
Claim exemplarClaim() pure
{
    return Claim.init
        .broughtBy(1)
        .overGround(3)
        .onPretext(4)
        .regarding(2)
        .citing(90)
        .underArms(67)
        .enteredOn(5);
}

enum Claim EXEMPLAR_CLAIM = exemplarClaim();

static assert(EXEMPLAR_CLAIM.merit() == 157,
    "the exemplar claim's merit changed — check the weights, not this assert");
static assert(EXEMPLAR_CLAIM.withdraw().liveMerit() == 0,
    "a withdrawn claim still carries merit");

extern(C) export int exemplarMerit() { return EXEMPLAR_CLAIM.merit(); }

// -----------------------------------------------------------------------------
// 9. COMPILE-TIME PROOFS ABOUT THE BENCH
// -----------------------------------------------------------------------------

/// Refusing must cost more than yielding before EVERY bench, or there is a
/// court somewhere that rewards defiance and the whole system leaks through it.
bool refusalCostsMoreEverywhere() pure
{
    foreach (b; 0 .. BENCH_COUNT)
    {
        immutable y = dispositionFor(cast(Bench) b, 0);
        immutable r = dispositionFor(cast(Bench) b, 1);
        if (r <= y) return false;
    }
    return true;
}

static assert(refusalCostsMoreEverywhere(),
    "a bench exists before which refusing is cheaper than yielding");

/// Bargaining must sit between the two, before every bench.
bool bargainBetweenEverywhere() pure
{
    foreach (b; 0 .. BENCH_COUNT)
    {
        immutable y = dispositionFor(cast(Bench) b, 0);
        immutable m = dispositionFor(cast(Bench) b, 2);
        immutable r = dispositionFor(cast(Bench) b, 1);
        if (m < y || m > r) return false;
    }
    return true;
}

static assert(bargainBetweenEverywhere(),
    "bargaining escaped the yield..refuse band before some bench");

/// The Crown must lean less toward rank than the circuit does, or the setting's
/// claim that the Crown's assize is the one worth reaching is a lie.
static assert(benchLean(Bench.crown) < benchLean(Bench.circuit),
    "the Crown leans harder toward rank than a circuit justice");

/// And it must cost more in time, or nobody would ever choose the circuit.
static assert(benchDelay(Bench.crown) > benchDelay(Bench.circuit),
    "the Crown's assize is not slower than a circuit justice");

/// The Guild must read precedent more heavily than any other bench — it is the
/// body that keeps the Almanac.
bool guildReadsPrecedentHardest() pure
{
    immutable g = benchPrecedenceWeight(Bench.guild);
    foreach (b; 0 .. BENCH_COUNT)
        if (cast(Bench) b != Bench.guild && benchPrecedenceWeight(cast(Bench) b) >= g)
            return false;
    return true;
}

static assert(guildReadsPrecedentHardest(),
    "some bench reads the Almanac more closely than the Guild does");

/// The Seat must read ARMS more heavily than the Guild does — it knows whose
/// banner that is, and cares.
static assert(benchArmsWeight(Bench.seat) > benchArmsWeight(Bench.guild),
    "the Seat is less impressed by a banner than the Guild is");

/// Every bench must be reachable as a best choice for SOME case, or a bench
/// exists that no rational player would ever pick and the choice is fake.
bool everyBenchIsSometimesBest() pure
{
    bool[BENCH_COUNT] seen;
    foreach (w; 0 .. 40)
        foreach (a; 0 .. 40)
            foreach (ans; 0 .. ANSWER_COUNT)
            {
                Claim c;
                c.house = 1;
                c.openedTurn = 0;
                c.weightRaw = w * 5;
                c.armsRaw = a * 5;
                int best = int.min;
                int bestB = 0;
                int ties = 0;
                foreach (b; 0 .. BENCH_COUNT)
                {
                    immutable n = netForRider(cast(Bench) b, c, ans, 30, 10);
                    if (n > best) { best = n; bestB = b; ties = 0; }
                    else if (n == best) ties++;
                }
                // Only count a bench as genuinely best when it wins OUTRIGHT.
                // Counting tie-break winners is how the old version of this
                // check reported four useful benches while one dominated.
                if (ties == 0) seen[bestB] = true;
            }
    foreach (s; seen)
        if (!s) return false;
    return true;
}

// NOTE: this one is REPORTED rather than asserted. It is a statement about the
// balance of the design, not about its correctness, and a tuning pass that
// temporarily makes one bench dominant should not fail the build — it should
// be visible. `assizeAllBenchesUseful()` returns it so the roadmap can quote a
// real number instead of a hope.
enum bool ALL_BENCHES_USEFUL = everyBenchIsSometimesBest();

extern(C) export int assizeAllBenchesUseful() { return ALL_BENCHES_USEFUL ? 1 : 0; }

/// How many distinct benches win at least one case in the sampled space.
int distinctWinningBenches() pure
{
    bool[BENCH_COUNT] seen;
    foreach (w; 0 .. 40)
        foreach (a; 0 .. 40)
            foreach (ans; 0 .. ANSWER_COUNT)
            {
                Claim c;
                c.house = 1;
                c.openedTurn = 0;
                c.weightRaw = w * 5;
                c.armsRaw = a * 5;
                int best = int.min;
                int bestB = 0;
                int ties = 0;
                foreach (b; 0 .. BENCH_COUNT)
                {
                    immutable n = netForRider(cast(Bench) b, c, ans, 30, 10);
                    if (n > best) { best = n; bestB = b; ties = 0; }
                    else if (n == best) ties++;
                }
                if (ties == 0) seen[bestB] = true;
            }
    int n = 0;
    foreach (s; seen) if (s) n++;
    return n;
}

enum int WINNING_BENCHES = distinctWinningBenches();

extern(C) export int assizeWinningBenches() { return WINNING_BENCHES; }

// -----------------------------------------------------------------------------
// 10. THE DETERMINISTIC MIXER, ONCE MORE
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

/// Which bench is sitting this season on this plane. Deterministic from the
/// run seed, so the strategic layer can plan around it and the player can
/// learn the circuit.
extern(C) export int sittingBench(uint seed, int plane, int season)
{
    immutable h = mix3(seed, plane, season);
    // The Crown sits rarely — one season in eight — and that scarcity is what
    // makes reaching it a decision rather than a default.
    immutable r = h % 8u;
    if (r == 0) return cast(int) Bench.crown;
    if (r <= 2) return cast(int) Bench.guild;
    if (r <= 5) return cast(int) Bench.seat;
    return cast(int) Bench.circuit;
}

/// Across a season, how often is each bench available? Sampled at compile time
/// so the roadmap can state the real distribution rather than the intended one.
int benchFrequency(int which) pure
{
    int n = 0;
    foreach (plane; 0 .. 9)
        foreach (season; 0 .. 256)
        {
            immutable h = mix3(12345u, plane, season);
            immutable r = h % 8u;
            int b;
            if (r == 0) b = cast(int) Bench.crown;
            else if (r <= 2) b = cast(int) Bench.guild;
            else if (r <= 5) b = cast(int) Bench.seat;
            else b = cast(int) Bench.circuit;
            if (b == which) n++;
        }
    return n;
}

enum int CROWN_SITTINGS = benchFrequency(cast(int) Bench.crown);
enum int GUILD_SITTINGS = benchFrequency(cast(int) Bench.guild);
enum int SEAT_SITTINGS = benchFrequency(cast(int) Bench.seat);
enum int CIRCUIT_SITTINGS = benchFrequency(cast(int) Bench.circuit);

extern(C) export int crownSittings()   { return CROWN_SITTINGS; }
extern(C) export int guildSittings()   { return GUILD_SITTINGS; }
extern(C) export int seatSittings()    { return SEAT_SITTINGS; }
extern(C) export int circuitSittings() { return CIRCUIT_SITTINGS; }

/// The Crown must genuinely be the rarest. Proven over the real sample, not
/// asserted about the intent.
static assert(CROWN_SITTINGS < GUILD_SITTINGS,
    "the Crown sits more often than the Guild — it is not rare after all");
static assert(CROWN_SITTINGS < SEAT_SITTINGS,
    "the Crown sits more often than the Seat");
static assert(CROWN_SITTINGS < CIRCUIT_SITTINGS,
    "the Crown sits more often than a circuit justice");
static assert(CROWN_SITTINGS > 0,
    "the Crown never sits at all — the best bench is unreachable");
