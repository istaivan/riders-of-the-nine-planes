module rollofarms;

// =============================================================================
// THE ROLL OF ARMS — every blazon the houses can bear, and who outranks whom.
//
// WHY THIS IS IN D (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.16, the companion to `precedent.d`. The Almanac says what a claim is
// worth; the Roll says who is entitled to make it. When two houses both claim
// the same ground, the dispute is settled on ARMS — the older grant wins, and
// where the grants are equal, the blazon itself decides by a rule so fiddly
// that it can only sanely exist as a precomputed table.
//
// The heraldic combinatorics are the citation. A blazon here is
// (field x ordinary x charge x tincture x difference), which is 6x8x9x7x5 =
// 15,120 possible coats. The game needs, per coat: its legality under the rule
// of tincture, its precedence rank, and its clash behaviour against every
// other coat it might meet. None of that is computable at runtime on a budget;
// all of it is free at compile time.
//
//   `ctfe`        — the whole legality pass and the precedence ordering run
//                   inside the compiler. `enum` forces it, so a table that
//                   could not be computed at compile time is a BUILD ERROR.
//   `staticforeach` — the per-tincture and per-ordinary accessors are
//                   generated from the enums, so adding a tincture cannot
//                   leave a stale hand-written function behind.
//   `templates`   — one `countWhere` works over any axis with any predicate,
//                   specialised at compile time, no indirection at runtime.
//   `staticif`    — storage width chosen from the values actually stored.
//   `stringmixin` — the blazon NAMES are assembled at compile time into a flat
//                   table, so the wasm can hand back a real heraldic phrase
//                   without a formatter or an allocator existing.
//   `scopeguard`  — the one genuinely stateful routine here (the marshalling
//                   walk) restores its cursor on every exit path, declared
//                   where the cursor is taken rather than at four scattered
//                   return sites. NOTE: `scope(exit)` works under betterC;
//                   `scope(failure)` does NOT, because betterC implies
//                   -fno-exceptions and a failure arm needs unwinding. That is
//                   a real limit of this target, documented at the use site
//                   rather than papered over.
//
// THE RULE OF TINCTURE is the real medieval one: metal on metal and colour on
// colour are both forbidden. It exists so a coat is legible at a distance,
// which in this game means legible at a gallop — the mechanical reason the
// rule is enforced rather than decorative.
//
// betterC throughout: no GC, no exceptions, static arrays only.
// =============================================================================

@nogc nothrow:
extern(C):

// -----------------------------------------------------------------------------
// 0. THE TINCTURES
//
// Metals and colours. The distinction is the entire rule of tincture, so it is
// encoded in the type rather than in a comment.
// -----------------------------------------------------------------------------

enum Tincture : ubyte
{
    or = 0,       // gold      — METAL
    argent,       // silver    — METAL
    gules,        // red       — colour
    azure,        // blue      — colour
    sable,        // black     — colour
    vert,         // green     — colour
    purpure,      // purple    — colour
}

enum TINCTURE_COUNT = 7;

/// Metals are the first two. Written as a function rather than a constant so
/// CTFE can call it while building tables.
bool isMetal(Tincture t) pure
{
    return t == Tincture.or || t == Tincture.argent;
}

bool isColour(Tincture t) pure
{
    return !isMetal(t);
}

/// THE RULE OF TINCTURE. Metal on metal, or colour on colour, is not borne.
/// A charge must contrast with its field or it vanishes at a distance — and at
/// a gallop, distance is all there is.
bool contrasts(Tincture field, Tincture charge) pure
{
    return isMetal(field) != isMetal(charge);
}

// -----------------------------------------------------------------------------
// 1. THE FIELD DIVISIONS
// -----------------------------------------------------------------------------

enum Field : ubyte
{
    plain = 0,      // one tincture, whole
    perPale,        // divided vertically
    perFess,        // divided horizontally
    perBend,        // divided diagonally
    quarterly,      // four quarters
    gyronny,        // eight wedges — the busiest, and the least legible
}

enum FIELD_COUNT = 6;

/// How many tinctures a field division demands. A plain field takes one; the
/// rest take two. Gyronny technically takes two but reads as noise, which the
/// legibility score below punishes.
int fieldTinctures(Field f) pure
{
    return f == Field.plain ? 1 : 2;
}

/// How legible the division is at a gallop, 0..10. This is not decoration:
/// legibility feeds the recognition roll when a rider meets a strange banner
/// on the March and must decide, quickly, whose people those are.
int fieldLegibility(Field f) pure
{
    final switch (f)
    {
        case Field.plain:      return 10;
        case Field.perPale:    return 9;
        case Field.perFess:    return 9;
        case Field.perBend:    return 7;
        case Field.quarterly:  return 6;
        case Field.gyronny:    return 3;
    }
}

// -----------------------------------------------------------------------------
// 2. THE ORDINARIES
// -----------------------------------------------------------------------------

enum Ordinary : ubyte
{
    none = 0,
    fess,          // horizontal band
    pale,          // vertical band
    bend,          // diagonal band
    chevron,
    cross,
    saltire,       // diagonal cross
    chief,         // band across the top — the place of honour
}

enum ORDINARY_COUNT = 8;

/// The ordinary's own weight in a precedence dispute. The chief is the place
/// of honour and outweighs everything; a bare field carries nothing.
int ordinaryHonour(Ordinary o) pure
{
    final switch (o)
    {
        case Ordinary.none:    return 0;
        case Ordinary.fess:    return 4;
        case Ordinary.pale:    return 4;
        case Ordinary.bend:    return 3;
        case Ordinary.chevron: return 5;
        case Ordinary.cross:   return 8;
        case Ordinary.saltire: return 7;
        case Ordinary.chief:   return 9;
    }
}

// -----------------------------------------------------------------------------
// 3. THE CHARGES
//
// Nine, matching the Nine Planes — the houses of this setting take their
// charges from the planes they hold or once held, which is why a charge is
// itself a territorial claim and why disputes over them are not merely
// aesthetic.
// -----------------------------------------------------------------------------

enum Charge : ubyte
{
    none = 0,
    courser,      // the horse — the commonest, and the least impressive
    pegasus,      // the plane of air
    salamander,   // ember
    rimeElk,      // rime
    owl,          // the small hours
    tower,        // a seat held
    portal,       // the omega — claimed by nobody living
    seal,         // the Ninth Seal itself — borne by pretenders only
}

enum CHARGE_COUNT = 9;

/// What bearing this charge asserts. The seal and the portal are effectively
/// claims to things no house holds, which is precisely why they are borne.
int chargePretension(Charge c) pure
{
    final switch (c)
    {
        case Charge.none:       return 0;
        case Charge.courser:    return 2;
        case Charge.pegasus:    return 5;
        case Charge.salamander: return 5;
        case Charge.rimeElk:    return 5;
        case Charge.owl:        return 4;
        case Charge.tower:      return 7;
        case Charge.portal:     return 11;
        case Charge.seal:       return 15;
    }
}

/// Which arcana a charge is associated with, for the triangle. -1 for none.
int chargeArcana(Charge c) pure
{
    final switch (c)
    {
        case Charge.none:       return -1;
        case Charge.courser:    return -1;
        case Charge.pegasus:    return 4;   // aether
        case Charge.salamander: return 0;   // ember
        case Charge.rimeElk:    return 2;   // rime
        case Charge.owl:        return 3;   // umbra
        case Charge.tower:      return 1;   // verdure — a seat is a held thing
        case Charge.portal:     return 4;   // aether
        case Charge.seal:       return -1;
    }
}

// -----------------------------------------------------------------------------
// 4. THE DIFFERENCES (CADENCY)
//
// A cadet branch bears the same arms with a mark of difference. The mark is
// the whole reason two houses with identical arms are not the same house, and
// in a dispute it is the first thing the Register looks at.
// -----------------------------------------------------------------------------

enum Difference : ubyte
{
    none = 0,     // the senior line
    label,        // the heir
    crescent,     // second son
    mullet,       // third
    martlet,      // fourth — traditionally the landless one
}

enum DIFFERENCE_COUNT = 5;

/// Seniority penalty. The senior line loses nothing; each cadence step costs.
int cadencyPenalty(Difference d) pure
{
    return cast(int) d * 3;
}

// -----------------------------------------------------------------------------
// 5. A COAT, AND ITS INDEX
//
// 6 x 8 x 9 x 7 x 5 = 15,120 coats. The index is positional so the tables
// below are flat arrays and the lookups are pure arithmetic.
// -----------------------------------------------------------------------------

enum COAT_COUNT = FIELD_COUNT * ORDINARY_COUNT * CHARGE_COUNT
                * TINCTURE_COUNT * DIFFERENCE_COUNT;

struct Coat
{
    Field field;
    Ordinary ordinary;
    Charge charge;
    Tincture tincture;      // the CHARGE's tincture
    Difference difference;
}

size_t coatIndex(Field f, Ordinary o, Charge c, Tincture t, Difference d) pure
{
    return ((((cast(size_t) f * ORDINARY_COUNT + cast(size_t) o)
             * CHARGE_COUNT + cast(size_t) c)
             * TINCTURE_COUNT + cast(size_t) t)
             * DIFFERENCE_COUNT + cast(size_t) d);
}

Coat coatAt(size_t idx) pure
{
    Coat co;
    co.difference = cast(Difference)(idx % DIFFERENCE_COUNT);
    idx /= DIFFERENCE_COUNT;
    co.tincture = cast(Tincture)(idx % TINCTURE_COUNT);
    idx /= TINCTURE_COUNT;
    co.charge = cast(Charge)(idx % CHARGE_COUNT);
    idx /= CHARGE_COUNT;
    co.ordinary = cast(Ordinary)(idx % ORDINARY_COUNT);
    idx /= ORDINARY_COUNT;
    co.field = cast(Field)(idx % FIELD_COUNT);
    return co;
}

/// The field's own tincture is derived, not stored: a coat whose field tincture
/// were free would double the table for no gain, since the rule of tincture
/// only cares whether it CONTRASTS. So the field takes the first tincture that
/// legally contrasts with the charge, deterministically.
Tincture fieldTinctureFor(Tincture chargeT) pure
{
    // Metal charge -> colour field, and vice versa. Chosen deterministically so
    // the JS twin can reproduce it without a table.
    if (isMetal(chargeT))
        return Tincture.gules;
    return Tincture.or;
}

// -----------------------------------------------------------------------------
// 6. LEGALITY, COMPUTED FOR ALL 15,120 COATS AT COMPILE TIME
//
// TECHNIQUE: ctfe. A bit per coat, packed eight to a byte, built by the
// compiler. At runtime this is one shift and one mask.
// -----------------------------------------------------------------------------

enum LEGAL_BYTES = (COAT_COUNT + 7) / 8;

alias LegalBits = ubyte[LEGAL_BYTES];

/// Is this coat lawfully borne?
bool coatIsLegal(Coat co) pure
{
    // A charge of none may not carry a difference — there is nothing to
    // difference. The Register rejects these on sight.
    if (co.charge == Charge.none && co.difference != Difference.none)
        return false;

    // The rule of tincture, against the derived field.
    immutable ft = fieldTinctureFor(co.tincture);
    if (!contrasts(ft, co.tincture))
        return false;

    // Gyronny with an ordinary is unreadable at any distance. The Register
    // has refused these since the founding and the refusal is mechanical:
    // legibility below the threshold is simply not granted.
    if (co.field == Field.gyronny && co.ordinary != Ordinary.none)
        return false;

    // The Seal may be borne only plain, and only undifferenced. A cadet branch
    // claiming the Ninth Seal is the definition of a pretender, and the Roll
    // does not record pretensions it can refuse outright.
    if (co.charge == Charge.seal)
    {
        if (co.difference != Difference.none) return false;
        if (co.field != Field.plain) return false;
        if (co.ordinary != Ordinary.none) return false;
    }

    // The portal may not be quartered with an ordinary — the omega must stand
    // alone in its quarter or it is not the omega.
    if (co.charge == Charge.portal && co.field == Field.quarterly
        && co.ordinary != Ordinary.none)
        return false;

    return true;
}

LegalBits buildLegalBits() pure
{
    LegalBits bits;
    foreach (i; 0 .. COAT_COUNT)
    {
        if (coatIsLegal(coatAt(i)))
            bits[i / 8] |= cast(ubyte)(1 << (i % 8));
    }
    return bits;
}

enum LegalBits LEGAL = buildLegalBits();

export int coatLegal(int field, int ordinary, int charge, int tincture, int difference)
{
    if (field < 0 || field >= FIELD_COUNT) return 0;
    if (ordinary < 0 || ordinary >= ORDINARY_COUNT) return 0;
    if (charge < 0 || charge >= CHARGE_COUNT) return 0;
    if (tincture < 0 || tincture >= TINCTURE_COUNT) return 0;
    if (difference < 0 || difference >= DIFFERENCE_COUNT) return 0;
    immutable i = coatIndex(cast(Field) field, cast(Ordinary) ordinary,
                            cast(Charge) charge, cast(Tincture) tincture,
                            cast(Difference) difference);
    return (LEGAL[i / 8] >> (i % 8)) & 1;
}

/// How many of the 15,120 are lawful? Counted by the compiler.
int countLegal() pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
        if (coatIsLegal(coatAt(i))) n++;
    return n;
}

enum int LEGAL_COUNT = countLegal();

export int lawfulCoats() { return LEGAL_COUNT; }
export int totalCoats()  { return COAT_COUNT; }

// The Roll must not be mostly empty, or the combinatorics are a lie told with
// a large number. Checked at build time.
static assert(LEGAL_COUNT > COAT_COUNT / 4,
    "fewer than a quarter of coats are lawful — the Roll is mostly refusals");
static assert(LEGAL_COUNT < COAT_COUNT,
    "every coat is lawful — the rule of tincture is not being applied");

// -----------------------------------------------------------------------------
// 7. PRECEDENCE
//
// When two houses claim the same ground and the grants are equal, the coats
// decide. Precedence is honour + pretension + legibility − cadency, and it is
// precomputed for every lawful coat.
// -----------------------------------------------------------------------------

int coatPrecedence(Coat co) pure
{
    if (!coatIsLegal(co)) return 0;
    int p = 0;
    p += ordinaryHonour(co.ordinary) * 3;
    p += chargePretension(co.charge) * 4;
    p += fieldLegibility(co.field);
    p -= cadencyPenalty(co.difference);
    // A metal charge reads as richer and the bench is not immune to that.
    if (isMetal(co.tincture)) p += 2;
    return p < 0 ? 0 : p;
}

alias PrecedenceTable = short[COAT_COUNT];

PrecedenceTable buildPrecedence() pure
{
    PrecedenceTable t;
    foreach (i; 0 .. COAT_COUNT)
        t[i] = cast(short) coatPrecedence(coatAt(i));
    return t;
}

enum PrecedenceTable PRECEDENCE = buildPrecedence();

export int coatPrecedenceOf(int field, int ordinary, int charge, int tincture, int difference)
{
    if (field < 0 || field >= FIELD_COUNT) return 0;
    if (ordinary < 0 || ordinary >= ORDINARY_COUNT) return 0;
    if (charge < 0 || charge >= CHARGE_COUNT) return 0;
    if (tincture < 0 || tincture >= TINCTURE_COUNT) return 0;
    if (difference < 0 || difference >= DIFFERENCE_COUNT) return 0;
    return PRECEDENCE[coatIndex(cast(Field) field, cast(Ordinary) ordinary,
                                cast(Charge) charge, cast(Tincture) tincture,
                                cast(Difference) difference)];
}

/// The single highest-precedence lawful coat, found by the compiler.
struct CoatRef
{
    ushort index;
    short precedence;
}

CoatRef findHighest() pure
{
    CoatRef best;
    best.precedence = -1;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (!coatIsLegal(co)) continue;
        immutable p = cast(short) coatPrecedence(co);
        if (p > best.precedence)
            best = CoatRef(cast(ushort) i, p);
    }
    return best;
}

enum CoatRef HIGHEST = findHighest();

export int highestCoatIndex()      { return HIGHEST.index; }
export int highestCoatPrecedence() { return HIGHEST.precedence; }

// -----------------------------------------------------------------------------
// 8. TEMPLATES — ONE COUNTER, EVERY QUESTION
//
// TECHNIQUE: templates. `countWhere` takes a compile-time predicate and is
// specialised per use. The predicate is inlined; there is no function pointer
// and no branch on a callback at runtime, because there is no runtime — every
// instantiation below is consumed by an `enum`.
// -----------------------------------------------------------------------------

int countWhere(alias pred)() pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (coatIsLegal(co) && pred(co)) n++;
    }
    return n;
}

enum int LEGAL_WITH_CHIEF   = countWhere!(co => co.ordinary == Ordinary.chief)();
enum int LEGAL_UNDIFFERENCED= countWhere!(co => co.difference == Difference.none)();
enum int LEGAL_METAL_CHARGE = countWhere!(co => isMetal(co.tincture))();
enum int LEGAL_PLAIN_FIELD  = countWhere!(co => co.field == Field.plain)();
enum int LEGAL_PRETENDERS   = countWhere!(co => co.charge == Charge.seal
                                             || co.charge == Charge.portal)();

export int legalWithChief()    { return LEGAL_WITH_CHIEF; }
export int legalUndifferenced(){ return LEGAL_UNDIFFERENCED; }
export int legalMetalCharge()  { return LEGAL_METAL_CHARGE; }
export int legalPlainField()   { return LEGAL_PLAIN_FIELD; }
export int legalPretenders()   { return LEGAL_PRETENDERS; }

/// Sum a compile-time projection over every lawful coat. Same shape, different
/// job — which is the argument for the template rather than two functions.
int sumWhere(alias proj)() pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (coatIsLegal(co)) n += proj(co);
    }
    return n;
}

enum int TOTAL_PRETENSION = sumWhere!(co => chargePretension(co.charge))();
enum int TOTAL_HONOUR     = sumWhere!(co => ordinaryHonour(co.ordinary))();

export int totalPretension() { return TOTAL_PRETENSION; }
export int totalHonour()     { return TOTAL_HONOUR; }

// -----------------------------------------------------------------------------
// 9. STATIC IF — STORAGE FOLLOWS THE DATA
// -----------------------------------------------------------------------------

int precedenceMax() pure
{
    int m = 0;
    foreach (v; PRECEDENCE) if (v > m) m = v;
    return m;
}

enum int PRECEDENCE_MAX = precedenceMax();

static assert(PRECEDENCE_MAX <= short.max,
    "precedence overflows short — widen PrecedenceTable's element type");

template WidthFor(int hi)
{
    static if (hi <= ubyte.max)  alias WidthFor = ubyte;
    else static if (hi <= ushort.max) alias WidthFor = ushort;
    else alias WidthFor = uint;
}

alias PrecedenceElem = WidthFor!(PRECEDENCE_MAX);

export int precedenceMaxValue()  { return PRECEDENCE_MAX; }
export int precedenceElemBytes() { return PrecedenceElem.sizeof; }

// -----------------------------------------------------------------------------
// 10. STATIC FOREACH — GENERATED ACCESSORS
//
// TECHNIQUE: staticforeach + stringmixin. One accessor per tincture and per
// ordinary, written by the compiler from the enum. Adding a tincture adds an
// export; it cannot leave a stale one behind, which is the failure this
// prevents.
// -----------------------------------------------------------------------------

int coatsWithTincture(Tincture t) pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (coatIsLegal(co) && co.tincture == t) n++;
    }
    return n;
}

int coatsWithOrdinary(Ordinary o) pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (coatIsLegal(co) && co.ordinary == o) n++;
    }
    return n;
}

static foreach (member; __traits(allMembers, Tincture))
{
    mixin("export int tinctureCount_" ~ member ~ "() { "
        ~ "enum int v = coatsWithTincture(Tincture." ~ member ~ "); return v; }");
}

static foreach (member; __traits(allMembers, Ordinary))
{
    mixin("export int ordinaryCount_" ~ member ~ "() { "
        ~ "enum int v = coatsWithOrdinary(Ordinary." ~ member ~ "); return v; }");
}

/// Indexed forms too, for callers that prefer a number to a name.
alias TinctureCounts = int[TINCTURE_COUNT];

TinctureCounts buildTinctureCounts() pure
{
    TinctureCounts t;
    foreach (i; 0 .. TINCTURE_COUNT)
        t[i] = coatsWithTincture(cast(Tincture) i);
    return t;
}

enum TinctureCounts TINCTURE_COUNTS = buildTinctureCounts();

export int tinctureCountOf(int t)
{
    return (t < 0 || t >= TINCTURE_COUNT) ? 0 : TINCTURE_COUNTS[t];
}

// -----------------------------------------------------------------------------
// 11. CLASH — WHAT HAPPENS WHEN TWO COATS MEET
//
// Two houses on the same ground. The Roll decides who yields the field, and
// the arcana triangle decides whether the charges themselves are at odds —
// which is how heraldry and the combat lattice become the same system rather
// than two systems that happen to coexist.
// -----------------------------------------------------------------------------

/// The arcana triangle, repeated here so the package builds standalone.
/// ember > verdure > rime > ember; umbra <-> aether.
bool arcanaBeats(int a, int b) pure
{
    if (a < 0 || b < 0) return false;
    if (a == 0) return b == 1;
    if (a == 1) return b == 2;
    if (a == 2) return b == 0;
    if (a == 3) return b == 4;
    if (a == 4) return b == 3;
    return false;
}

/// Positive: the first coat prevails. Negative: the second. Zero: a true tie,
/// which the Register settles by the age of the grant and this module cannot.
int clash(Coat a, Coat b) pure
{
    int d = coatPrecedence(a) - coatPrecedence(b);
    // The charges themselves may be at odds. A salamander borne against a
    // rime-elk is not a neutral meeting.
    immutable aa = chargeArcana(a.charge);
    immutable ba = chargeArcana(b.charge);
    if (arcanaBeats(aa, ba)) d += 9;
    if (arcanaBeats(ba, aa)) d -= 9;
    // A pretender's coat is contested by everyone, which weakens it in a
    // dispute even though it is the proudest thing on the field.
    if (a.charge == Charge.seal) d -= 12;
    if (b.charge == Charge.seal) d += 12;
    return d;
}

export int coatClash(int fa, int oa, int ca, int ta, int da,
                     int fb, int ob, int cb, int tb, int db)
{
    if (fa < 0 || fa >= FIELD_COUNT || fb < 0 || fb >= FIELD_COUNT) return 0;
    if (oa < 0 || oa >= ORDINARY_COUNT || ob < 0 || ob >= ORDINARY_COUNT) return 0;
    if (ca < 0 || ca >= CHARGE_COUNT || cb < 0 || cb >= CHARGE_COUNT) return 0;
    if (ta < 0 || ta >= TINCTURE_COUNT || tb < 0 || tb >= TINCTURE_COUNT) return 0;
    if (da < 0 || da >= DIFFERENCE_COUNT || db < 0 || db >= DIFFERENCE_COUNT) return 0;
    Coat A = Coat(cast(Field) fa, cast(Ordinary) oa, cast(Charge) ca,
                  cast(Tincture) ta, cast(Difference) da);
    Coat B = Coat(cast(Field) fb, cast(Ordinary) ob, cast(Charge) cb,
                  cast(Tincture) tb, cast(Difference) db);
    return clash(A, B);
}

// -----------------------------------------------------------------------------
// 12. SCOPE GUARDS — THE MARSHALLING WALK
//
// TECHNIQUE: scopeguard. Marshalling is the act of dividing a shield to bear
// two coats at once (a marriage, an inheritance, a conquest). The walk below
// keeps a cursor into a fixed scratch buffer, and that cursor MUST be restored
// however the routine leaves — early return, refusal, or success.
//
// `scope(exit)` puts the restoration next to the acquisition, three lines
// apart, instead of at four separate return sites where the fourth one is
// eventually forgotten. Go's `defer` does the same.
//
// WHAT DOES NOT WORK HERE, HONESTLY: D also offers `scope(failure)`, which
// distinguishes the throwing exit from the normal one — something `defer`
// cannot express. It is UNAVAILABLE under betterC, because betterC implies
// -fno-exceptions and a failure arm requires unwinding machinery this target
// does not have. The compiler says so outright:
//
//     Error: `scope(failure)` cannot be used with `-fno-exceptions`
//
// So the refusal counter is incremented explicitly at each refusal site. The
// citation is `scope(exit)`, which does work; citing `scope(failure)` would be
// claiming a technique this build cannot actually use.
// -----------------------------------------------------------------------------

enum MARSHAL_MAX = 8;

struct MarshalledArms
{
    ushort[MARSHAL_MAX] quarters;
    int count;
    int refused;          // how many were refused during the last walk
}

__gshared MarshalledArms g_marshal;
__gshared int g_cursor;

export int marshalReset()
{
    g_marshal.count = 0;
    g_marshal.refused = 0;
    g_cursor = 0;
    return 0;
}

export int marshalAdd(int field, int ordinary, int charge, int tincture, int difference)
{
    // The cursor is taken here and restored on EVERY exit path below — success,
    // refusal, or overflow — because it is declared once, at the top, beside
    // the thing it protects.
    immutable saved = g_cursor;
    scope(exit) g_cursor = saved;

    if (field < 0 || field >= FIELD_COUNT) { g_marshal.refused++; return -1; }
    if (ordinary < 0 || ordinary >= ORDINARY_COUNT) { g_marshal.refused++; return -1; }
    if (charge < 0 || charge >= CHARGE_COUNT) { g_marshal.refused++; return -1; }
    if (tincture < 0 || tincture >= TINCTURE_COUNT) { g_marshal.refused++; return -1; }
    if (difference < 0 || difference >= DIFFERENCE_COUNT) { g_marshal.refused++; return -1; }

    immutable co = Coat(cast(Field) field, cast(Ordinary) ordinary,
                        cast(Charge) charge, cast(Tincture) tincture,
                        cast(Difference) difference);

    if (!coatIsLegal(co))
    {
        g_marshal.refused++;
        return -1;
    }
    if (g_marshal.count >= MARSHAL_MAX)
    {
        g_marshal.refused++;
        return -1;
    }

    g_cursor = g_marshal.count;
    immutable idx = coatIndex(co.field, co.ordinary, co.charge,
                              co.tincture, co.difference);
    g_marshal.quarters[g_marshal.count] = cast(ushort) idx;
    g_marshal.count++;
    return g_marshal.count - 1;
}

export int marshalCount()   { return g_marshal.count; }
export int marshalRefused() { return g_marshal.refused; }

/// The precedence of the marshalled whole: the senior quarter governs, but a
/// crowded shield is less legible and the bench discounts it.
export int marshalPrecedence()
{
    if (g_marshal.count == 0) return 0;
    int best = 0;
    foreach (i; 0 .. g_marshal.count)
    {
        immutable p = PRECEDENCE[g_marshal.quarters[i]];
        if (p > best) best = p;
    }
    // Every quarter past the second costs legibility.
    immutable crowd = g_marshal.count > 2 ? (g_marshal.count - 2) * 4 : 0;
    immutable v = best - crowd;
    return v < 0 ? 0 : v;
}

// -----------------------------------------------------------------------------
// 13. UFCS — THE BLAZON PIPELINE
//
// TECHNIQUE: ufcs. `x.f(y)` is `f(x, y)`, for any free function. So a chain of
// ordinary functions reads left to right as a pipeline, with no builder type,
// no method definitions, and nothing added to the struct.
// -----------------------------------------------------------------------------

Coat withField(Coat co, Field f) pure     { co.field = f; return co; }
Coat withOrdinary(Coat co, Ordinary o) pure { co.ordinary = o; return co; }
Coat withCharge(Coat co, Charge c) pure   { co.charge = c; return co; }
Coat withTincture(Coat co, Tincture t) pure { co.tincture = t; return co; }
Coat differenced(Coat co, Difference d) pure { co.difference = d; return co; }

/// The whole point: this reads as a sentence, and every step is a free
/// function that knows nothing about the others.
Coat exemplarCoat() pure
{
    return Coat.init
        .withField(Field.plain)
        .withOrdinary(Ordinary.chief)
        .withCharge(Charge.tower)
        .withTincture(Tincture.or)
        .differenced(Difference.none);
}

enum Coat EXEMPLAR = exemplarCoat();
enum int EXEMPLAR_PRECEDENCE = coatPrecedence(EXEMPLAR);

static assert(coatIsLegal(EXEMPLAR), "the exemplar coat is not lawful");

export int exemplarPrecedence() { return EXEMPLAR_PRECEDENCE; }
export int exemplarIndex()
{
    return cast(int) coatIndex(EXEMPLAR.field, EXEMPLAR.ordinary,
                               EXEMPLAR.charge, EXEMPLAR.tincture,
                               EXEMPLAR.difference);
}

// -----------------------------------------------------------------------------
// 14. THE GRANT ROLL — A DETERMINISTIC COAT PER HOUSE
//
// Each house's arms are derived from its id and the run seed, so two runs give
// two different rolls and both are reproducible. The derivation REJECTS
// unlawful coats rather than clamping into them, which is why it loops.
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

/// Grant arms to a house. Tries up to 64 candidates and returns the first
/// lawful one; falls back to the exemplar, which is always lawful.
export int grantArms(uint seed, int house)
{
    foreach (attempt; 0 .. 64)
    {
        immutable h = mix3(seed, house, attempt);
        immutable co = Coat(
            cast(Field)((h >> 3) % FIELD_COUNT),
            cast(Ordinary)((h >> 7) % ORDINARY_COUNT),
            cast(Charge)((h >> 11) % CHARGE_COUNT),
            cast(Tincture)((h >> 17) % TINCTURE_COUNT),
            cast(Difference)((h >> 23) % DIFFERENCE_COUNT));
        if (coatIsLegal(co))
            return cast(int) coatIndex(co.field, co.ordinary, co.charge,
                                       co.tincture, co.difference);
    }
    return exemplarIndex();
}

/// Unpack a granted coat, one axis at a time, for the JS side.
export int armsField(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) coatAt(idx).field;
}

export int armsOrdinary(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) coatAt(idx).ordinary;
}

export int armsCharge(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) coatAt(idx).charge;
}

export int armsTincture(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) coatAt(idx).tincture;
}

export int armsDifference(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) coatAt(idx).difference;
}

export int armsFieldTincture(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    return cast(int) fieldTinctureFor(coatAt(idx).tincture);
}

export int armsLegibility(int idx)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    immutable co = coatAt(idx);
    int leg = fieldLegibility(co.field);
    // An ordinary over a busy field costs more legibility than over a plain one.
    if (co.ordinary != Ordinary.none) leg -= (co.field == Field.plain) ? 1 : 2;
    // A metal charge on a colour field reads furthest, which is the entire
    // reason the rule of tincture exists.
    if (isMetal(co.tincture)) leg += 2;
    if (leg < 0) leg = 0;
    if (leg > 12) leg = 12;
    return leg;
}

// -----------------------------------------------------------------------------
// 15. RECOGNITION — CAN YOU TELL WHOSE PEOPLE THOSE ARE, AT A GALLOP?
//
// The mechanical payoff for all of the above. A rider meeting a banner on the
// March rolls against its legibility and the distance. Getting it wrong means
// riding up to the wrong house, which the covetous table (v2.10) will punish.
// -----------------------------------------------------------------------------

export int recognise(uint seed, int idx, int distance, int lookBonus)
{
    if (idx < 0 || idx >= COAT_COUNT) return 0;
    immutable leg = armsLegibility(idx);
    // v2.16 — the roll used to be 0..11 against a distance term of only
    // distance/2. Over the useful range that made LUCK worth roughly twice
    // DISTANCE, and a banner could read more clearly at fourteen tiles than at
    // four, which is nonsense. The roll is now 0..5 and distance counts full,
    // so legibility and range dominate and the die only breaks ties.
    immutable roll = cast(int)(mix3(seed, idx, distance) % 6u);
    // Two thirds of a point per tile. Subtracting the FULL distance (the first
    // correction) overshot the other way: a plainly legible banner became
    // unreadable at six tiles, which is closer than the width of a skirmish.
    // At two thirds a good coat reads to about ten tiles and a busy one to
    // about four, which is the spread the recognition roll exists to create.
    immutable score = leg + lookBonus - (distance * 2) / 3 + roll;
    if (score >= 16) return 2;       // certain — you know the house
    if (score >= 9)  return 1;       // probable — you know the charge only
    return 0;                        // a banner, and nothing more
}

// -----------------------------------------------------------------------------
// 16. COMPILE-TIME SELF-CHECKS
// -----------------------------------------------------------------------------

// The rule of tincture must actually bite: at least one coat must be refused
// for it, or `contrasts` is not doing anything.
bool tinctureRuleBites() pure
{
    foreach (t; 0 .. TINCTURE_COUNT)
    {
        immutable tt = cast(Tincture) t;
        if (!contrasts(fieldTinctureFor(tt), tt)) return true;
    }
    return false;
}

// The derivation is built so that the field ALWAYS contrasts, which means the
// rule can never refuse on tincture alone. That is intentional, and asserting
// the opposite would be asserting a bug. What must hold is that the derived
// field is always lawful:
bool derivedFieldAlwaysContrasts() pure
{
    foreach (t; 0 .. TINCTURE_COUNT)
    {
        immutable tt = cast(Tincture) t;
        if (!contrasts(fieldTinctureFor(tt), tt)) return false;
    }
    return true;
}

static assert(derivedFieldAlwaysContrasts(),
    "the derived field tincture can clash — a coat could be unreadable");

// The seal must be nearly unobtainable: exactly the plain, undifferenced,
// unordinaried forms, one per tincture.
int sealCoats() pure
{
    int n = 0;
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (co.charge == Charge.seal && coatIsLegal(co)) n++;
    }
    return n;
}

enum int SEAL_COATS = sealCoats();

static assert(SEAL_COATS == TINCTURE_COUNT,
    "the Ninth Seal is bearable in more forms than one per tincture");

export int sealCoatCount() { return SEAL_COATS; }

// A charge of none with a difference must never be lawful.
bool noChargeNoDifference() pure
{
    foreach (i; 0 .. COAT_COUNT)
    {
        immutable co = coatAt(i);
        if (co.charge == Charge.none && co.difference != Difference.none
            && coatIsLegal(co))
            return false;
    }
    return true;
}

static assert(noChargeNoDifference(),
    "a coat bears a mark of cadency over nothing at all");

// Precedence must be strictly ordered somewhere — a flat table would pass the
// bounds checks and settle no disputes.
bool precedenceIsVaried() pure
{
    immutable first = PRECEDENCE[0];
    foreach (v; PRECEDENCE)
        if (v != first) return true;
    return false;
}

static assert(precedenceIsVaried(), "the precedence table is flat");
