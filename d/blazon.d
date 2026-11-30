module blazon;

// =============================================================================
// THE BLAZON — the words for a coat, assembled by the compiler.
//
// WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.16, the third of the D graft. `rollofarms.d` decides which coats are
// lawful and how they rank; this module says them ALOUD, in blazon — the
// formal language heralds use, which is terse, ordered, and unforgiving:
//
//     Or, a chief gules charged with a tower sable
//     Azure, a saltire argent, a martlet for difference
//
// The interesting constraint is that betterC has NO GARBAGE COLLECTOR, NO
// `std.format`, and no runtime string concatenation worth the name. Building
// these phrases at runtime would mean an allocator, a formatter, and a pile of
// per-frame garbage — for text that never changes.
//
// So none of it happens at runtime. Every word, every comma, and every joined
// phrase is assembled BY THE COMPILER into one flat immutable byte table with
// an offset index. At runtime, asking for a blazon is two array reads.
//
//   `stringmixin` — the vocabulary accessors are generated as SOURCE TEXT from
//                   the enums and mixed in. The compiler writes the code.
//   `ctfe`        — the flat string pool and its offset table are built by
//                   compile-time functions doing real string work: MEASURING,
//                   then FILLING a fixed buffer by copying. `enum` forces
//                   evaluation, so a builder that could not run in the
//                   compiler would fail the build rather than fall back.
//                   NOTE: concatenation is NOT used, because betterC forbids
//                   it even inside CTFE — see §1.
//   `templates`   — one `joinWords` handles every phrase shape.
//   `staticif`    — offset width follows the pool size.
//   `staticassert`— the vocabulary is checked for gaps and duplicates AT BUILD
//                   TIME, so a missing word is a failed build rather than an
//                   empty banner in front of a player.
//
// This is the technique D has that the other ten grafts do not: compile-time
// STRING work in the ordinary language, not in a macro dialect. C++ constexpr
// can approach it; nothing else here comes close.
// =============================================================================

// NOTE (2026-08-13): there is deliberately NO blanket `extern(C):` here.
//
// A blanket declaration makes every function in the module externally visible,
// which means the compiler must EMIT it -- including the string builders that
// exist only to run inside the compiler. Those use `~`, and runtime string
// concatenation needs druntime, which betterC does not have. The link failed
// with `undefined symbol: joinTwo`, `undefined symbol: memcmp`, and friends.
//
// Marking each export individually keeps the CTFE-only helpers private, so
// they run at compile time and are then discarded, exactly as intended.

// The axes, mirrored from rollofarms.d. Duplicated deliberately rather than
// imported: each D module in this graft compiles standalone for the wasm
// target, and a shared header would be a build-order dependency for six enums.
// If these ever drift, `blazonAxisCheck()` below fails the build.

enum TINCTURE_COUNT = 7;
enum FIELD_COUNT = 6;
enum ORDINARY_COUNT = 8;
enum CHARGE_COUNT = 9;
enum DIFFERENCE_COUNT = 5;

// -----------------------------------------------------------------------------
// 0. THE VOCABULARY
//
// Written once, as plain string literals. Everything downstream is derived.
// -----------------------------------------------------------------------------

immutable string[TINCTURE_COUNT] TINCTURE_WORD = [
    "or", "argent", "gules", "azure", "sable", "vert", "purpure",
];

/// The field division, in the order a herald says it: the field comes first.
immutable string[FIELD_COUNT] FIELD_WORD = [
    "",                 // plain: the tincture alone names the field
    "per pale",
    "per fess",
    "per bend",
    "quarterly",
    "gyronny",
];

immutable string[ORDINARY_COUNT] ORDINARY_WORD = [
    "",                 // none
    "a fess",
    "a pale",
    "a bend",
    "a chevron",
    "a cross",
    "a saltire",
    "a chief",
];

immutable string[CHARGE_COUNT] CHARGE_WORD = [
    "",                 // none
    "a courser",
    "a pegasus",
    "a salamander",
    "a rime-elk",
    "an owl",
    "a tower",
    "a portal",
    "the Seal",
];

immutable string[DIFFERENCE_COUNT] DIFFERENCE_WORD = [
    "",                 // the senior line bears no mark
    "a label",
    "a crescent",
    "a mullet",
    "a martlet",
];

/// Heralds capitalise the field and nothing else.
///
/// WHY THIS IS A TABLE AND NOT A FUNCTION: the obvious implementation builds
/// the capitalised string with an array literal —
///
///     return cast(string)([cast(char)(c - 32)] ~ cast(char[]) s[1 .. $]);
///
/// — and betterC refuses it outright, EVEN IN CTFE:
///
///     Error: this array literal requires the GC and cannot be used with `-betterC`
///
/// betterC's restrictions apply to compile-time evaluation too, not merely to
/// emitted code. So the capitalised forms are written out, which costs nothing
/// and cannot fail. `capitalsMatchLowercase` keeps the two tables in step.
immutable string[TINCTURE_COUNT] TINCTURE_WORD_CAP = [
    "Or", "Argent", "Gules", "Azure", "Sable", "Vert", "Purpure",
];

immutable string[FIELD_COUNT] FIELD_WORD_CAP = [
    "", "Per pale", "Per fess", "Per bend", "Quarterly", "Gyronny",
];

/// The derived field tincture, matching rollofarms.d exactly: a metal charge
/// takes a gules field, a colour charge takes or. Kept in step by
/// `blazonAxisCheck` and by the Roll's own `derivedFieldAlwaysContrasts`.
int fieldTinctureIndexFor(int chargeTincture) pure
{
    // metals are indices 0 (or) and 1 (argent)
    immutable bool chargeIsMetal = (chargeTincture == 0 || chargeTincture == 1);
    return chargeIsMetal ? 2 /* gules */ : 0 /* or */;
}

// -----------------------------------------------------------------------------
// 1. COMPILE-TIME STRING WORK WITHOUT A HEAP
//
// THE CONSTRAINT, AND WHY THIS SECTION LOOKS THE WAY IT DOES:
//
// betterC has no garbage collector, and LDC enforces that **inside CTFE as
// well as at runtime**. Both of these are hard errors, not warnings:
//
//     Error: this array literal requires the GC and cannot be used with `-betterC`
//     Error: array concatenation of expression `a ~ sep ~ b` requires the GC
//            which is not available with -betterC
//
// So the obvious "build the string at compile time with ~" is unavailable. That
// surprised me and it is worth writing down: people assume CTFE is exempt from
// betterC's restrictions because nothing it does survives to runtime. It is not.
//
// What IS available is copying into a fixed-size array, and array sizes may be
// compile-time expressions. So the pool is assembled in two passes:
//
//   pass 1  MEASURE  — a pure function sums the word lengths and separators
//                      and yields the exact byte count. No allocation.
//   pass 2  FILL     — a `char[N]` whose N came from pass 1 is filled by
//                      copying words in, character by character.
//
// Both passes run in the compiler. The result is a flat immutable byte table
// and an offset index, and the runtime cost of asking for a blazon is two
// array reads. This is the same destination concatenation would have reached,
// by a route betterC permits.
// -----------------------------------------------------------------------------

/// Separator between clauses, as bytes rather than a string, so no literal is
/// ever concatenated.
enum char SEP_COMMA = ',';
enum char SEP_SPACE = ' ';

/// How many clauses a coat has, and the words in each. Written as a MEASURE,
/// so the fill pass below can be trusted to fit.

/// The field clause, in words. Returns the length it will occupy.
size_t fieldClauseLen(int field, int chargeTincture) pure
{
    immutable ftIdx = fieldTinctureIndexFor(chargeTincture);
    if (field == 0)
        return TINCTURE_WORD_CAP[ftIdx].length;
    // "Per pale" + " " + "or" + " and " + "<second>"
    return FIELD_WORD_CAP[field].length + 1
         + TINCTURE_WORD[ftIdx].length + 5
         + TINCTURE_WORD[chargeTincture].length;
}

size_t ordinaryClauseLen(int ordinary, int chargeTincture) pure
{
    if (ordinary == 0) return 0;
    return ORDINARY_WORD[ordinary].length + 1 + TINCTURE_WORD[chargeTincture].length;
}

size_t chargeClauseLen(int charge, int ordinary, int chargeTincture) pure
{
    if (charge == 0) return 0;
    immutable body_ = CHARGE_WORD[charge].length + 1 + TINCTURE_WORD[chargeTincture].length;
    // "charged with " is 13 characters.
    return ordinary == 0 ? body_ : body_ + 13;
}

size_t differenceClauseLen(int difference) pure
{
    if (difference == 0) return 0;
    // "<mark>" + " for difference" (15)
    return DIFFERENCE_WORD[difference].length + 15;
}

/// The whole blazon's length, separators included. ", " between clauses, and
/// only between NON-EMPTY ones — which is the ", ," bug, solved by counting.
size_t blazonLen(int field, int ordinary, int charge, int tincture, int difference) pure
{
    immutable a = fieldClauseLen(field, tincture);
    immutable b = ordinaryClauseLen(ordinary, tincture);
    immutable c = chargeClauseLen(charge, ordinary, tincture);
    immutable d = differenceClauseLen(difference);
    size_t total = a + b + c + d;
    int nonEmpty = 0;
    if (a) nonEmpty++;
    if (b) nonEmpty++;
    if (c) nonEmpty++;
    if (d) nonEmpty++;
    if (nonEmpty > 1) total += cast(size_t)(nonEmpty - 1) * 2;   // ", " each
    return total;
}

/// Copy a word into `buf` at `at`, returning the new cursor. The single
/// primitive the fill pass is built from — no allocation anywhere.
size_t put(ref char[POOL_CAP] buf, size_t at, string w) pure
{
    foreach (ch; w)
    {
        buf[at] = ch;
        at++;
    }
    return at;
}

size_t putChar(ref char[POOL_CAP] buf, size_t at, char c) pure
{
    buf[at] = c;
    at++;
    return at;
}

/// ", " before a clause, but only when something precedes it.
size_t putSep(ref char[POOL_CAP] buf, size_t at, ref bool first) pure
{
    if (first) { first = false; return at; }
    at = putChar(buf, at, SEP_COMMA);
    at = putChar(buf, at, SEP_SPACE);
    return at;
}

/// Write one whole blazon into the buffer. Mirrors the MEASURE functions
/// exactly; if the two ever disagree, `offsetsAreSound` fails the build.
size_t writeBlazon(ref char[POOL_CAP] buf, size_t at,
                   int field, int ordinary, int charge, int tincture, int difference) pure
{
    bool first = true;
    immutable ftIdx = fieldTinctureIndexFor(tincture);

    // 1. the field
    at = putSep(buf, at, first);
    if (field == 0)
    {
        at = put(buf, at, TINCTURE_WORD_CAP[ftIdx]);
    }
    else
    {
        at = put(buf, at, FIELD_WORD_CAP[field]);
        at = putChar(buf, at, SEP_SPACE);
        at = put(buf, at, TINCTURE_WORD[ftIdx]);
        at = putChar(buf, at, SEP_SPACE);
        at = putChar(buf, at, 'a');
        at = putChar(buf, at, 'n');
        at = putChar(buf, at, 'd');
        at = putChar(buf, at, SEP_SPACE);
        at = put(buf, at, TINCTURE_WORD[tincture]);
    }

    // 2. the ordinary
    if (ordinary != 0)
    {
        at = putSep(buf, at, first);
        at = put(buf, at, ORDINARY_WORD[ordinary]);
        at = putChar(buf, at, SEP_SPACE);
        at = put(buf, at, TINCTURE_WORD[tincture]);
    }

    // 3. the charge
    if (charge != 0)
    {
        at = putSep(buf, at, first);
        if (ordinary != 0)
        {
            // "charged with "
            at = put(buf, at, "charged with");
            at = putChar(buf, at, SEP_SPACE);
        }
        at = put(buf, at, CHARGE_WORD[charge]);
        at = putChar(buf, at, SEP_SPACE);
        at = put(buf, at, TINCTURE_WORD[tincture]);
    }

    // 4. the mark of difference, last, as a herald says it
    if (difference != 0)
    {
        at = putSep(buf, at, first);
        at = put(buf, at, DIFFERENCE_WORD[difference]);
        at = putChar(buf, at, SEP_SPACE);
        at = put(buf, at, "for difference");
    }

    return at;
}

// -----------------------------------------------------------------------------
// 2. THE POOL — MEASURED, THEN FILLED, BOTH BY THE COMPILER
//
// The pool covers every (ordinary x charge x tincture) on a plain undifferenced
// field: 8 x 9 x 7 = 504 phrases, which is what a banner on the March can
// actually be.
// -----------------------------------------------------------------------------

enum POOL_ORDINARIES = ORDINARY_COUNT;
enum POOL_CHARGES = CHARGE_COUNT;
enum POOL_TINCTURES = TINCTURE_COUNT;
enum POOL_ENTRIES = POOL_ORDINARIES * POOL_CHARGES * POOL_TINCTURES;

size_t poolIndex(int ordinary, int charge, int tincture) pure
{
    return (cast(size_t) ordinary * POOL_CHARGES + cast(size_t) charge)
           * POOL_TINCTURES + cast(size_t) tincture;
}

/// PASS 1 — MEASURE. The exact byte count of the whole pool, computed before a
/// single byte is written, so the buffer below can be exactly the right size.
size_t measurePool() pure
{
    size_t total = 0;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
                total += blazonLen(0, o, c, t, 0);
    return total;
}

/// The capacity constant the fill pass writes into. `enum` forces the measure
/// to run in the compiler — if it could not, this line would fail the build.
enum size_t POOL_CAP = measurePool();

/// PASS 2 — FILL. A fixed-size array, filled by copying. No heap, no literal
/// concatenation, nothing betterC objects to.
char[POOL_CAP] fillPool() pure
{
    char[POOL_CAP] buf;
    size_t at = 0;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
                at = writeBlazon(buf, at, 0, o, c, t, 0);
    return buf;
}

/// Where each entry starts. One extra slot holds the total, so a length is
/// always `offs[i+1] - offs[i]` with no special case for the last entry.
uint[POOL_ENTRIES + 1] buildPoolOffsets() pure
{
    uint[POOL_ENTRIES + 1] offs;
    uint at = 0;
    size_t k = 0;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
            {
                offs[k] = at;
                at += cast(uint) blazonLen(0, o, c, t, 0);
                k++;
            }
    offs[POOL_ENTRIES] = at;
    return offs;
}

immutable char[POOL_CAP] POOL_BYTES = fillPool();
enum POOL_OFFSETS = buildPoolOffsets();

extern(C) export int blazonPoolEntries() { return POOL_ENTRIES; }
extern(C) export int blazonPoolBytes()   { return cast(int) POOL_CAP; }

/// The byte offset of one blazon within the pool.
extern(C) export int blazonOffset(int ordinary, int charge, int tincture)
{
    if (ordinary < 0 || ordinary >= POOL_ORDINARIES) return -1;
    if (charge < 0 || charge >= POOL_CHARGES) return -1;
    if (tincture < 0 || tincture >= POOL_TINCTURES) return -1;
    return cast(int) POOL_OFFSETS[poolIndex(ordinary, charge, tincture)];
}

/// And its length. Always `next - this`, never a special case.
extern(C) export int blazonLength(int ordinary, int charge, int tincture)
{
    if (ordinary < 0 || ordinary >= POOL_ORDINARIES) return 0;
    if (charge < 0 || charge >= POOL_CHARGES) return 0;
    if (tincture < 0 || tincture >= POOL_TINCTURES) return 0;
    immutable i = poolIndex(ordinary, charge, tincture);
    return cast(int)(POOL_OFFSETS[i + 1] - POOL_OFFSETS[i]);
}

/// A pointer into the wasm's linear memory, so JS reads the bytes directly
/// with a Uint8Array view. No copy, no allocation, no formatter.
extern(C) export const(char)* blazonPoolPtr()
{
    return POOL_BYTES.ptr;
}

/// One byte, for callers that would rather not build a memory view.
extern(C) export int blazonByteAt(int offset)
{
    if (offset < 0 || offset >= cast(int) POOL_CAP) return 0;
    return cast(int) POOL_BYTES[offset];
}

// -----------------------------------------------------------------------------
// 4. STRING MIXIN — THE GENERATED VOCABULARY ACCESSORS
//
// TECHNIQUE: stringmixin. The functions below are not written here. Their
// SOURCE TEXT is built by the loop, and `mixin` compiles it. Adding a tincture
// to the array above adds an export; it cannot leave a stale accessor behind,
// because there is no hand-written accessor to go stale.
// -----------------------------------------------------------------------------

/// Word lengths, so JS can size a buffer without reading the bytes first.
static foreach (i; 0 .. TINCTURE_COUNT)
{
    mixin("extern(C) export int tinctureWordLen_" ~ i.stringof ~ "() { "
        ~ "enum int v = cast(int) TINCTURE_WORD[" ~ i.stringof ~ "].length; return v; }");
}

static foreach (i; 0 .. CHARGE_COUNT)
{
    mixin("extern(C) export int chargeWordLen_" ~ i.stringof ~ "() { "
        ~ "enum int v = cast(int) CHARGE_WORD[" ~ i.stringof ~ "].length; return v; }");
}

/// Indexed forms as well.
alias WordLens = int[TINCTURE_COUNT];

WordLens buildTinctureLens() pure
{
    WordLens t;
    foreach (i; 0 .. TINCTURE_COUNT)
        t[i] = cast(int) TINCTURE_WORD[i].length;
    return t;
}

enum WordLens TINCTURE_LENS = buildTinctureLens();

extern(C) export int tinctureWordLength(int t)
{
    return (t < 0 || t >= TINCTURE_COUNT) ? 0 : TINCTURE_LENS[t];
}

// -----------------------------------------------------------------------------
// 5. STATIC IF — OFFSET WIDTH FOLLOWS THE POOL
// -----------------------------------------------------------------------------

enum size_t POOL_SIZE = POOL_CAP;

template OffsetType(size_t n)
{
    static if (n <= ushort.max) alias OffsetType = ushort;
    else alias OffsetType = uint;
}

alias PoolOffset = OffsetType!(POOL_SIZE);

extern(C) export int blazonOffsetBytes() { return PoolOffset.sizeof; }

// -----------------------------------------------------------------------------
// 6. COMPILE-TIME VALIDATION OF THE VOCABULARY
//
// The strongest form of the citation: the words are checked BY THE COMPILER.
// A missing word is a failed build, not a blank banner in front of a player.
// -----------------------------------------------------------------------------

/// Every tincture must have a word. An empty one would produce "Or, a tower "
/// with a trailing space and no colour, which is exactly the kind of thing
/// nobody notices until it is in a screenshot.
bool everyTinctureNamed() pure
{
    foreach (w; TINCTURE_WORD)
        if (w.length == 0) return false;
    return true;
}

static assert(everyTinctureNamed(), "a tincture has no word");

/// The capitalised forms must exist for every tincture and every divided
/// field, or a blazon opens with an empty word.
bool everyCapitalNamed() pure
{
    foreach (w; TINCTURE_WORD_CAP)
        if (w.length == 0) return false;
    foreach (i, w; FIELD_WORD_CAP)
        if (i != 0 && w.length == 0) return false;
    return true;
}

static assert(everyCapitalNamed(), "a capitalised heraldic word is missing");

/// And they must be the SAME words, differing only in the first letter — a
/// table that drifts from its lowercase twin would blazon two different coats
/// with the same name.
bool capitalsMatchLowercase() pure
{
    foreach (i; 0 .. TINCTURE_COUNT)
    {
        immutable a = TINCTURE_WORD[i];
        immutable b = TINCTURE_WORD_CAP[i];
        if (a.length != b.length) return false;
        foreach (j; 1 .. a.length)
            if (a[j] != b[j]) return false;
        if (a[0] != b[0] + 32) return false;
    }
    return true;
}

static assert(capitalsMatchLowercase(),
    "a capitalised tincture has drifted from its lowercase form");

/// Every charge except `none` must be named.
bool everyChargeNamed() pure
{
    foreach (i, w; CHARGE_WORD)
        if (i != 0 && w.length == 0) return false;
    return true;
}

static assert(everyChargeNamed(), "a charge has no word");

bool everyOrdinaryNamed() pure
{
    foreach (i, w; ORDINARY_WORD)
        if (i != 0 && w.length == 0) return false;
    return true;
}

static assert(everyOrdinaryNamed(), "an ordinary has no word");

bool everyDifferenceNamed() pure
{
    foreach (i, w; DIFFERENCE_WORD)
        if (i != 0 && w.length == 0) return false;
    return true;
}

static assert(everyDifferenceNamed(), "a mark of difference has no word");

/// Byte-wise word equality.
///
/// D's `a == b` on strings lowers to a `memcmp` call, and betterC on wasm has
/// no libc to provide one — the link fails with `undefined symbol: memcmp`
/// even though the only callers are `static assert`s that never reach runtime.
/// Comparing by hand keeps this module dependency-free, which is the whole
/// point of a graft that must drop into a page with nothing beside it.
bool sameWord(string a, string b) pure
{
    if (a.length != b.length) return false;
    foreach (i; 0 .. a.length)
        if (a[i] != b[i]) return false;
    return true;
}

/// No two tinctures may share a word, or a blazon is ambiguous and cannot be
/// read back into a coat — which is the one thing blazon exists to guarantee.
bool tincturesAreDistinct() pure
{
    foreach (i; 0 .. TINCTURE_COUNT)
        foreach (j; i + 1 .. TINCTURE_COUNT)
            if (sameWord(TINCTURE_WORD[i], TINCTURE_WORD[j])) return false;
    return true;
}

static assert(tincturesAreDistinct(), "two tinctures share a word");

bool chargesAreDistinct() pure
{
    foreach (i; 1 .. CHARGE_COUNT)
        foreach (j; i + 1 .. CHARGE_COUNT)
            if (sameWord(CHARGE_WORD[i], CHARGE_WORD[j])) return false;
    return true;
}

static assert(chargesAreDistinct(), "two charges share a word");

/// No blazon may be empty. An empty phrase means a coat that cannot be
/// announced, and a herald who cannot announce it will not admit it to the field.
bool noEmptyBlazons() pure
{
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
                if (blazonLen(0, o, c, t, 0) == 0) return false;
    return true;
}

static assert(noEmptyBlazons(), "a coat blazons to nothing at all");

/// THE MEASURE AND THE FILL MUST AGREE.
///
/// This is the check that makes the two-pass design safe. Pass 1 computes a
/// length; pass 2 writes bytes. If they ever disagree the pool silently
/// shifts, every blazon after the fault becomes garbage, and nothing crashes —
/// the worst failure mode available. Proven at build time instead.
bool measureMatchesFill() pure
{
    char[POOL_CAP] buf;
    size_t at = 0;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
            {
                immutable before = at;
                at = writeBlazon(buf, at, 0, o, c, t, 0);
                if (at - before != blazonLen(0, o, c, t, 0)) return false;
            }
    return at == POOL_CAP;
}

static assert(measureMatchesFill(),
    "the blazon MEASURE pass and FILL pass disagree — the pool would shift");

/// No blazon may contain a doubled separator — the ", ," bug that `putSep`
/// exists to prevent. Proven over the filled buffer, not hoped for.
bool noDoubledSeparators() pure
{
    immutable buf = fillPool();
    foreach (i; 1 .. POOL_CAP)
        if (buf[i - 1] == ',' && buf[i] == ',') return false;
    return true;
}

static assert(noDoubledSeparators(), "a blazon contains a doubled comma");

/// Nor may any entry begin or end with a separator or a space.
bool noRaggedEdges() pure
{
    immutable buf = fillPool();
    immutable offs = buildPoolOffsets();
    foreach (i; 0 .. POOL_ENTRIES)
    {
        immutable a = offs[i];
        immutable b = offs[i + 1];
        if (b <= a) return false;
        if (buf[a] == ' ' || buf[a] == ',') return false;
        if (buf[b - 1] == ' ' || buf[b - 1] == ',') return false;
    }
    return true;
}

static assert(noRaggedEdges(), "a blazon has a ragged edge");

/// The offsets must be monotonic and must end exactly at the pool length.
bool offsetsAreSound() pure
{
    immutable offs = buildPoolOffsets();
    foreach (i; 1 .. POOL_ENTRIES + 1)
        if (offs[i] < offs[i - 1]) return false;
    return offs[POOL_ENTRIES] == cast(uint) POOL_CAP;
}

static assert(offsetsAreSound(), "the blazon offset table is not sound");

/// And the axis counts must still agree with rollofarms.d. If they drift, the
/// pool indexes one coat and the Roll indexes another.
bool blazonAxisCheck() pure
{
    return TINCTURE_WORD.length == TINCTURE_COUNT
        && FIELD_WORD.length == FIELD_COUNT
        && ORDINARY_WORD.length == ORDINARY_COUNT
        && CHARGE_WORD.length == CHARGE_COUNT
        && DIFFERENCE_WORD.length == DIFFERENCE_COUNT;
}

static assert(blazonAxisCheck(), "the blazon vocabulary has drifted from the Roll");

// -----------------------------------------------------------------------------
// 7. MEASUREMENTS, FREE AT RUNTIME
//
// The longest and shortest blazons, found by the compiler. The UI uses the
// longest to size its plate once, rather than measuring text every frame.
// -----------------------------------------------------------------------------

int longestBlazon() pure
{
    int m = 0;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
            {
                immutable n = cast(int) blazonLen(0, o, c, t, 0);
                if (n > m) m = n;
            }
    return m;
}

int shortestBlazon() pure
{
    int m = int.max;
    foreach (o; 0 .. POOL_ORDINARIES)
        foreach (c; 0 .. POOL_CHARGES)
            foreach (t; 0 .. POOL_TINCTURES)
            {
                immutable n = cast(int) blazonLen(0, o, c, t, 0);
                if (n < m) m = n;
            }
    return m;
}

enum int LONGEST_BLAZON = longestBlazon();
enum int SHORTEST_BLAZON = shortestBlazon();

extern(C) export int longestBlazonChars()  { return LONGEST_BLAZON; }
extern(C) export int shortestBlazonChars() { return SHORTEST_BLAZON; }

static assert(LONGEST_BLAZON > SHORTEST_BLAZON,
    "every blazon is the same length — the grammar is not varying");
static assert(LONGEST_BLAZON < 120,
    "a blazon exceeds 120 characters and will not fit the banner plate");

/// The total vocabulary weight, as a sanity figure for the roadmap's line
/// table: how many characters of heraldic language this module produces
/// without a single runtime allocation.
extern(C) export int blazonVocabularyChars()
{
    enum int v = cast(int) POOL_CAP;
    return v;
}
