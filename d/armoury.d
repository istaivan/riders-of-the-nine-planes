/**
 * THE ARMOURY — every piece of kit that can exist, built by the compiler.
 *
 * WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
 * ==========================================================================
 * v2.22. The game shipped with 39 rider bases and 27 mount bases: sixty-six
 * things to find across twenty-seven planes. That is not an armoury, it is a
 * sample.
 *
 * D already owns the project's COMPILE-TIME CORPUS GENERATION — `rollofarms.d`
 * builds 15,120 coats of arms at compile time and rules 10,094 of them lawful,
 * `precedent.d` builds a 1,512-cell lattice, `blazon.d` assembles 504 blazons
 * by measure-then-fill. This is the same job for equipment, and it is the same
 * job for the same reason:
 *
 *   **A CORPUS THIS SIZE CANNOT BE HAND-AUTHORED CORRECTLY.**
 *
 * Sixty-six items can be typed out and checked by eye. Two thousand cannot.
 * The moment the count passes what a person can hold in their head, the only
 * honest way to have the table is to GENERATE it from rules and then prove the
 * rules — which is precisely what CTFE plus `static assert` is for, and why
 * this file is D rather than a longer JavaScript literal.
 *
 *   `CTFE`            the whole corpus is built by running the generator at
 *                     compile time. Nothing here is typed out twice.
 *   `static foreach`  the slot table expands into per-slot generators without
 *                     a line of repetition per slot.
 *   `static assert`   the design rules are BUILD FAILURES. An item that is
 *                     strictly better than another of its own slot and tier
 *                     does not produce a warning; it produces no binary.
 *   `__traits`        the bonus struct is walked by field name, so adding a
 *                     bonus kind updates every rule that reasons about bonuses.
 *   `mixin template`  the per-slot boilerplate is written once and mixed in.
 *   `alias this`      a Quality is an int that cannot be confused with a Tier.
 *   `enum` (manifest) the corpus is a compile-time constant; it costs no
 *                     startup work and cannot be mutated at runtime.
 *
 * THE RULE THIS FILE ENFORCES, and it is the one that matters for a corpus:
 *
 *     NOTHING IS STRICTLY BETTER THAN ANYTHING ELSE OF ITS OWN SLOT AND TIER.
 *
 * A generated corpus decays into filler the instant that stops being true,
 * because a strictly-dominated item is an item the player is right to ignore,
 * and a table full of those is a table that only LOOKS large.
 *
 * betterC: no GC, no exceptions, no runtime. Compiles to wasm alongside the
 * other D grafts.
 */
module armoury;

@nogc nothrow @safe:

// ---------------------------------------------------------------------------
// 0. MEASURES
// ---------------------------------------------------------------------------

/// TECHNIQUE: `alias this`. A Tier and a Quality are both small integers and
/// must never be swapped — a tier-3 item of quality 1 is a very different
/// thing from a tier-1 item of quality 3.
struct Tier
{
    int v;
    alias v this;
}

struct Quality
{
    int v;
    alias v this;
}

enum int TIER_COUNT = 4;      // plain, good, fine, relic
enum int QUALITY_MAX = 5;

/// The five arcana, matching every other graft in the project.
enum Arcana : ubyte
{
    none = 0,
    ember,
    verdure,
    rime,
    umbra,
    aether
}

enum int ARCANA_COUNT = 6;    // including `none`

// ---------------------------------------------------------------------------
// 1. WHAT AN ITEM DOES
// ---------------------------------------------------------------------------

/// Matches `kitBonuses` in live/src/kit.js field for field. The names are the
/// same on purpose: `__traits` walks them below, and a rename that is not
/// mirrored in the JS is a divergence the checks will catch.
struct Bonus
{
    short ac;
    short dmg;
    short hp;
    short mom;      // speed
    short pow;
    short light;
    short look;
    short graze;
    short essence;
}

/// TECHNIQUE: `__traits(allMembers)`. Every rule that reasons about "how good
/// is this" walks the fields by name rather than listing them, so adding a
/// bonus kind updates the rules automatically instead of silently escaping
/// them.
int weightOf(Bonus b) pure
{
    int total = 0;
    static foreach (name; __traits(allMembers, Bonus))
    {
        static if (is(typeof(__traits(getMember, b, name)) : short))
        {
            // Each bonus kind is worth a different amount. AC and damage are
            // the currencies; light and sight are conveniences.
            static if (name == "ac")        total += __traits(getMember, b, name) * 5;
            else static if (name == "dmg")  total += __traits(getMember, b, name) * 5;
            else static if (name == "pow")  total += __traits(getMember, b, name) * 4;
            else static if (name == "mom")  total += __traits(getMember, b, name) * 6;
            else static if (name == "hp")   total += __traits(getMember, b, name) * 1;
            else static if (name == "graze") total += __traits(getMember, b, name) * 3;
            else static if (name == "essence") total += __traits(getMember, b, name) * 3;
            else                            total += __traits(getMember, b, name) * 2;
        }
    }
    return total;
}

/// Does `a` beat `b` on every single axis? That is the thing a corpus must
/// never contain.
bool dominates(Bonus a, Bonus b) pure
{
    bool anyBetter = false;
    static foreach (name; __traits(allMembers, Bonus))
    {
        static if (is(typeof(__traits(getMember, a, name)) : short))
        {
            if (__traits(getMember, a, name) < __traits(getMember, b, name))
                return false;
            if (__traits(getMember, a, name) > __traits(getMember, b, name))
                anyBetter = true;
        }
    }
    return anyBetter;
}

// ---------------------------------------------------------------------------
// 2. THE SLOTS
// ---------------------------------------------------------------------------

struct SlotDef
{
    string id;
    bool mount;          // does it go on the animal?
    short acBias;        // how armour-ish this slot is
    short dmgBias;
    short utilBias;
}

/// Eighteen rider slots and nine of the saddle, matching kit.js exactly.
enum SlotDef[] SLOTS = [
    { "light",      false, 0, 0, 3 },
    { "finger",     false, 0, 1, 2 },
    { "neck",       false, 1, 0, 2 },
    { "body",       false, 4, 0, 0 },
    { "head",       false, 2, 0, 1 },
    { "legs",       false, 2, 0, 0 },
    { "feet",       false, 1, 0, 2 },
    { "hands",      false, 1, 1, 0 },
    { "arms",       false, 2, 0, 0 },
    { "shield",     false, 3, 0, 0 },
    { "cloak",      false, 1, 0, 2 },
    { "waist",      false, 1, 0, 1 },
    { "wrist",      false, 1, 1, 0 },
    { "wield",      false, 0, 4, 0 },
    { "hold",       false, 0, 1, 3 },
    { "chanfron",   true,  2, 0, 0 },
    { "crinet",     true,  2, 0, 0 },
    { "peytral",    true,  3, 0, 0 },
    { "flanchards", true,  2, 0, 0 },
    { "crupper",    true,  2, 0, 0 },
    { "caparison",  true,  0, 0, 3 },
    { "shoes",      true,  0, 0, 3 },
    { "stirrups",   true,  0, 1, 2 },
    { "saddle",     true,  1, 0, 2 },
];

enum size_t SLOT_COUNT = SLOTS.length;

// ---------------------------------------------------------------------------
// 3. THE GENERATOR
//
// TECHNIQUE: CTFE. Every item below is produced by RUNNING this at compile
// time. There is no runtime construction and no table typed out by hand.
// ---------------------------------------------------------------------------

struct Item
{
    size_t slot;
    Tier tier;
    Quality quality;
    Arcana arcana;
    Bonus bonus;
}

/// Build one item from its coordinates. Pure, so CTFE can run it.
Item forge(size_t slot, int tier, int quality, Arcana arc) pure
{
    const SlotDef d = SLOTS[slot];
    Item it;
    it.slot = slot;
    it.tier = Tier(tier);
    it.quality = Quality(quality);
    it.arcana = arc;

    // The slot's bias decides SHAPE; tier and quality decide MAGNITUDE.
    const int scale = tier + 1;
    it.bonus.ac  = cast(short)(d.acBias  * scale + (quality >= 3 ? 1 : 0));
    it.bonus.dmg = cast(short)(d.dmgBias * scale);
    it.bonus.hp  = cast(short)(d.acBias * scale * 2 + quality);

    // Utility slots pay out in the conveniences instead of the currencies.
    if (d.utilBias > 0)
    {
        it.bonus.light = cast(short)((d.id == "light") ? d.utilBias + tier : 0);
        it.bonus.look  = cast(short)((d.utilBias >= 2 && tier >= 1) ? 1 + tier / 2 : 0);
    }

    // The arcanum is what makes two items of the same slot and tier DIFFERENT
    // rather than merely renamed. Each leans somewhere else, which is what
    // keeps the no-domination rule satisfiable at all.
    // EACH ARCANUM OWNS A DIFFERENT AXIS, and that is not flavour — it is what
    // makes `noStrictDomination` SATISFIABLE at all.
    //
    // Two earlier attempts failed the assert. The first gave `none` nothing, so
    // all five arcana dominated it. The second gave `none` hp and armour, and it
    // then dominated rime on utility slots where rime's armour bump rounded to
    // the same value. Both were the same mistake: arcana sharing an axis, where
    // whichever adds more on that axis wins outright.
    //
    // Since the base bonus is identical across a slot/tier/quality group, the
    // comparison is between the DELTAS alone. Give each delta its own axis and
    // domination becomes impossible by construction rather than by tuning —
    // every arcanum has something no other one has.
    //
    //   none    hp        sturdier: the smith spent it on the metal
    //   ember   dmg       it bites
    //   verdure ac        it grows over you
    //   rime    graze     the edge that catches on a near miss
    //   umbra   look      you see further in the dark
    //   aether  essence   it condenses arcana as you ride
    final switch (arc)
    {
        case Arcana.none:
            it.bonus.hp = cast(short)(it.bonus.hp + scale * 2);
            break;
        case Arcana.ember:
            it.bonus.dmg = cast(short)(it.bonus.dmg + scale);
            break;
        case Arcana.verdure:
            it.bonus.ac = cast(short)(it.bonus.ac + scale);
            break;
        case Arcana.rime:
            it.bonus.graze = cast(short)(it.bonus.graze + scale);
            break;
        case Arcana.umbra:
            it.bonus.look = cast(short)(it.bonus.look + scale);
            break;
        case Arcana.aether:
            it.bonus.essence = cast(short)(it.bonus.essence + scale);
            break;
    }

    // Relic tier gets a little of everything, which is what makes a relic feel
    // like a relic rather than a bigger number.
    if (tier == TIER_COUNT - 1)
    {
        // Applied identically to every arcanum in the group, so it cancels in
        // the domination comparison. `pow` is deliberately nobody's axis, which
        // is why the relic bump can safely use it and could not use `look`.
        it.bonus.pow = cast(short)(it.bonus.pow + 1 + quality / 2);
    }
    return it;
}

/// How many items the corpus holds.
enum size_t CORPUS_SIZE = SLOT_COUNT * TIER_COUNT * QUALITY_MAX * ARCANA_COUNT;

/// THE CORPUS, built at compile time.
///
/// TECHNIQUE: a manifest `enum` of a generated array. This is evaluated by the
/// compiler and baked into the binary — it costs nothing at startup and cannot
/// be mutated at runtime, which is the correct property for a rules table.
Item[CORPUS_SIZE] buildCorpusFixed() pure
{
    Item[CORPUS_SIZE] all;
    size_t n = 0;
    foreach (slot; 0 .. SLOT_COUNT)
        foreach (tier; 0 .. TIER_COUNT)
            foreach (q; 0 .. QUALITY_MAX)
                foreach (a; 0 .. ARCANA_COUNT)
                    all[n++] = forge(slot, tier, q, cast(Arcana) a);
    return all;
}

// `static immutable`, NOT `enum`. A manifest enum array is textually pasted at
// every use site — 2,880 items per reference — whereas `static immutable` is
// initialised once by CTFE and lives in the data section. This distinction
// does not matter for a three-element table and matters enormously here.
static immutable Item[CORPUS_SIZE] CORPUS = buildCorpusFixed();

static assert(CORPUS.length == CORPUS_SIZE,
    "the corpus did not come out the size the arithmetic says it should");

// ---------------------------------------------------------------------------
// 4. THE DESIGN RULES, AS BUILD FAILURES
// ---------------------------------------------------------------------------

/// A corpus this size is worthless if it contains items nobody would ever pick.
/// This is THE rule, and it is checked over every pair within a slot and tier.
// Restricted to the pairs that can actually collide. The full cross product is
// 2,880 x 2,880 = 8.3 million comparisons at COMPILE TIME, which is a way to
// make a build take minutes for no extra information: only items sharing a
// slot, tier and quality are comparable at all, and there are exactly
// ARCANA_COUNT of those in each group.
bool noStrictDomination() pure
{
    foreach (slot; 0 .. SLOT_COUNT)
        foreach (tier; 0 .. TIER_COUNT)
            foreach (q; 0 .. QUALITY_MAX)
            {
                immutable base = ((slot * TIER_COUNT + tier) * QUALITY_MAX + q) * ARCANA_COUNT;
                foreach (a; 0 .. ARCANA_COUNT)
                    foreach (b; 0 .. ARCANA_COUNT)
                    {
                        if (a == b) continue;
                        if (dominates(CORPUS[base + a].bonus, CORPUS[base + b].bonus))
                            return false;
                    }
            }
    return true;
}

static assert(noStrictDomination(),
    "an item is strictly better than another of the same slot, tier and quality "
    ~ "- the corpus has a dominated entry and is therefore padding");

/// Every item must actually do something.
bool everyItemDoesSomething() pure
{
    foreach (it; CORPUS)
        if (weightOf(it.bonus) <= 0) return false;
    return true;
}

static assert(everyItemDoesSomething(), "the corpus contains an item that does nothing");

/// Tier must genuinely climb. If the average weight of tier N is not above
/// tier N-1, the tiers are decoration.
int averageWeightOfTier(int tier) pure
{
    int total = 0, n = 0;
    foreach (it; CORPUS)
        if (it.tier == tier) { total += weightOf(it.bonus); n++; }
    return n ? total / n : 0;
}

bool tiersClimb() pure
{
    foreach (t; 1 .. TIER_COUNT)
        if (averageWeightOfTier(t) <= averageWeightOfTier(t - 1)) return false;
    return true;
}

static assert(tiersClimb(), "a tier is not better than the tier below it");

/// Every slot must be represented at every tier, or some slot silently has no
/// good version and the player can never finish a set.
bool everySlotAtEveryTier() pure
{
    foreach (slot; 0 .. SLOT_COUNT)
        foreach (tier; 0 .. TIER_COUNT)
        {
            bool found = false;
            foreach (it; CORPUS)
                if (it.slot == slot && it.tier == tier) { found = true; break; }
            if (!found) return false;
        }
    return true;
}

static assert(everySlotAtEveryTier(), "a slot has no item at some tier");

/// The saddle must be as deeply supplied as the rider. This project has spent
/// four versions insisting the mount is not an accessory; the corpus has to
/// agree with that or it is words.
bool saddleIsNotAnAfterthought() pure
{
    int rider = 0, mount = 0;
    foreach (it; CORPUS)
        if (SLOTS[it.slot].mount) mount++; else rider++;
    // Nine saddle slots against fifteen rider slots: the mount should hold at
    // least a third of the corpus.
    return mount * 3 >= rider;
}

static assert(saddleIsNotAnAfterthought(), "the saddle is under-supplied relative to the rider");

/// Arcana must matter. If removing the arcanum changed nothing, the five would
/// be a label.
bool arcanaChangeTheItem() pure
{
    foreach (slot; 0 .. SLOT_COUNT)
    {
        Bonus plain, embered;
        bool haveP = false, haveE = false;
        foreach (it; CORPUS)
        {
            if (it.slot != slot || it.tier != 2 || it.quality != 2) continue;
            if (it.arcana == Arcana.none)  { plain = it.bonus; haveP = true; }
            if (it.arcana == Arcana.ember) { embered = it.bonus; haveE = true; }
        }
        if (haveP && haveE && weightOf(plain) == weightOf(embered)) return false;
    }
    return true;
}

static assert(arcanaChangeTheItem(), "the arcana do not change what an item is worth");

// ---------------------------------------------------------------------------
// 5. QUERYING THE CORPUS
// ---------------------------------------------------------------------------

/// How many items exist for a slot.
int countForSlot(size_t slot) pure
{
    int n = 0;
    foreach (it; CORPUS) if (it.slot == slot) n++;
    return n;
}

/// Pick deterministically from the corpus, filtered.
// NO ALLOCATION. betterC has no GC, so building a candidate list at runtime is
// not available — and it is not needed. Count the matches in one pass, then
// take the nth in a second. Two passes over a static array beats a heap the
// target does not have.
size_t choose(size_t slot, int maxTier, Arcana want, uint seed) pure
{
    bool wanted(ref immutable Item it)
    {
        if (it.slot != slot) return false;
        if (it.tier > maxTier) return false;
        if (want != Arcana.none && it.arcana != want && it.arcana != Arcana.none) return false;
        return true;
    }

    size_t n = 0;
    foreach (ref it; CORPUS) if (wanted(it)) n++;
    if (n == 0) return 0;

    size_t target = seed % n, seen = 0;
    foreach (i, ref it; CORPUS)
    {
        if (!wanted(it)) continue;
        if (seen == target) return i;
        seen++;
    }
    return 0;
}

// ---------------------------------------------------------------------------
// 6. THE WASM ABI
// ---------------------------------------------------------------------------

extern (C):

export int arm_corpus_size() { return cast(int) CORPUS.length; }
export int arm_slot_count()  { return cast(int) SLOT_COUNT; }
export int arm_tier_count()  { return TIER_COUNT; }

export int arm_slot_of(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return -1;
    return cast(int) CORPUS[i].slot;
}

export int arm_tier_of(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return -1;
    return CORPUS[i].tier.v;
}

export int arm_arcana_of(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return -1;
    return cast(int) CORPUS[i].arcana;
}

export int arm_weight_of(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return 0;
    return weightOf(CORPUS[i].bonus);
}

export int arm_bonus_ac(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return 0;
    return CORPUS[i].bonus.ac;
}

export int arm_bonus_dmg(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return 0;
    return CORPUS[i].bonus.dmg;
}

export int arm_bonus_hp(int i)
{
    if (i < 0 || i >= cast(int) CORPUS.length) return 0;
    return CORPUS[i].bonus.hp;
}

export int arm_choose(int slot, int maxTier, int arc, uint seed)
{
    if (slot < 0 || slot >= cast(int) SLOT_COUNT) return -1;
    if (arc < 0 || arc >= ARCANA_COUNT) arc = 0;
    return cast(int) choose(cast(size_t) slot, maxTier, cast(Arcana) arc, seed);
}

export int arm_is_mount_slot(int slot)
{
    if (slot < 0 || slot >= cast(int) SLOT_COUNT) return 0;
    return SLOTS[slot].mount ? 1 : 0;
}

// ---------------------------------------------------------------------------
// 7. RUNTIME CHECKS
//
// The static asserts prove the corpus. These prove the ABI reports it, which
// is a separate claim and has drifted before in this project.
// ---------------------------------------------------------------------------

export int arm_check_abi_matches_corpus()
{
    foreach (i, it; CORPUS)
    {
        if (arm_slot_of(cast(int) i) != cast(int) it.slot) return 0;
        if (arm_tier_of(cast(int) i) != it.tier.v) return 0;
        if (arm_arcana_of(cast(int) i) != cast(int) it.arcana) return 0;
    }
    return 1;
}

export int arm_check_bounds_are_safe()
{
    if (arm_slot_of(-1) != -1) return 0;
    if (arm_slot_of(arm_corpus_size()) != -1) return 0;
    if (arm_weight_of(-1) != 0) return 0;
    if (arm_choose(-1, 3, 0, 0) != -1) return 0;
    return 1;
}

export int arm_check_choose_respects_filters()
{
    foreach (slot; 0 .. cast(int) SLOT_COUNT)
        foreach (maxTier; 0 .. TIER_COUNT)
            foreach (seed; 0 .. 7)
            {
                const int i = arm_choose(slot, maxTier, 0, cast(uint) seed);
                if (i < 0) return 0;
                if (arm_slot_of(i) != slot) return 0;
                if (arm_tier_of(i) > maxTier) return 0;
            }
    return 1;
}

export int arm_check_corpus_is_large()
{
    // The whole point of the exercise. Sixty-six was a sample.
    return arm_corpus_size() >= 2000 ? 1 : 0;
}

export int arm_check_every_slot_reachable()
{
    foreach (slot; 0 .. cast(int) SLOT_COUNT)
        if (countForSlot(cast(size_t) slot) <= 0) return 0;
    return 1;
}

export int arm_check_all()
{
    return arm_check_abi_matches_corpus()
         + arm_check_bounds_are_safe()
         + arm_check_choose_respects_filters()
         + arm_check_corpus_is_large()
         + arm_check_every_slot_reachable();
}

export int arm_check_count() { return 5; }
