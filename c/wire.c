/* =========================================================================
 * THE WIRE — the byte layout every other graft agrees on.
 *
 * WHY THIS IS IN C (the technique citation — see POLYGLOT ROADMAP §--brag)
 * =========================================================================
 * v2.19. Six languages in this project now compute things that must reach JS,
 * and each invented its own flat integer ABI to get there. That worked while
 * there were two. It does not scale to six, and it certainly does not scale to
 * the moment AssemblyScript starts WRITING into a buffer that C and JS both
 * READ — which is the pairing this module exists for.
 *
 * So C does what C has always been for: it declares the layout, and everyone
 * else agrees with it.
 *
 * The brag here is the opposite of D's and Zig's. Those languages have
 * enormous compile-time machinery. C has almost nothing — no generics, no
 * reflection, no comptime, no modules — and the interesting question is how
 * much you can still get:
 *
 *   `xmacro`     — THE X-MACRO. One list of fields, expanded five different
 *                  ways to produce the struct, the accessors, the validator,
 *                  the field-name table and the offset table. It is the only
 *                  code generation C has, it is forty years old, and it is
 *                  still the right answer for exactly this problem. Add a
 *                  field to one list and five things update.
 *   `union`      — TYPE PUNNING through a union: the legal way to see a float
 *                  as its bits, and how a deterministic format survives being
 *                  written by three languages.
 *   `bitfield`   — packed flags in declared widths, with a compile-time
 *                  assertion that the whole struct is the size it claims.
 *   `staticassert`— `_Static_assert` is C11's whole compile-time story, and
 *                  it is enough: every offset in this format is checked at
 *                  build time.
 *   `restrict`   — telling the compiler two pointers do not alias, which is
 *                  the one optimisation hint C gives that nothing else here
 *                  has.
 *   `noalloc`    — freestanding wasm32, `-nostdlib`. There is no malloc, no
 *                  libc, and no runtime. Every buffer is static.
 *
 * DETERMINISM: the JS twin is the authority (MUST rule 4). This module defines
 * the BYTES; it does not get to define the answers.
 * ========================================================================= */

typedef unsigned char      u8;
typedef unsigned short     u16;
typedef unsigned int       u32;
typedef unsigned long long u64;
typedef signed char        i8;
typedef short              i16;
typedef int                i32;

#define EXPORT(name) __attribute__((export_name(#name)))

/* -------------------------------------------------------------------------
 * 0. NO LIBC
 *
 * `-nostdlib` means memcpy and memset do not exist, and clang emits calls to
 * them for struct assignment and array initialisation. Providing them is not
 * optional — without these the module fails to link with
 * "undefined symbol: memcpy", which is the same class of trap as D's
 * `-L--export-dynamic` and Grain's `env.abort`.
 * ------------------------------------------------------------------------- */

void *memcpy(void *restrict dst, const void *restrict src, unsigned long n) {
    u8 *d = (u8 *)dst;
    const u8 *s = (const u8 *)src;
    for (unsigned long i = 0; i < n; i++) d[i] = s[i];
    return dst;
}

void *memset(void *dst, int c, unsigned long n) {
    u8 *d = (u8 *)dst;
    for (unsigned long i = 0; i < n; i++) d[i] = (u8)c;
    return dst;
}

int memcmp(const void *a, const void *b, unsigned long n) {
    const u8 *x = (const u8 *)a, *y = (const u8 *)b;
    for (unsigned long i = 0; i < n; i++) {
        if (x[i] != y[i]) return (int)x[i] - (int)y[i];
    }
    return 0;
}

/* -------------------------------------------------------------------------
 * 1. THE X-MACRO
 *
 * TECHNIQUE: xmacro. One list. Five expansions. This is the whole reason a
 * format this fiddly is maintainable in a language with no reflection.
 *
 * Each entry is:  X(field_name, C_type, wire_type_code, description)
 *
 * Adding a field here updates: the struct, the getters, the setters, the
 * offset table, the name table, and the validator — simultaneously, and
 * without any chance of one of them being forgotten.
 * ------------------------------------------------------------------------- */

#define RIDER_FIELDS                                                          \
    X(id,        u16, WT_U16, "which rider this is")                          \
    X(house,     u8,  WT_U8,  "the house they ride for, 0xFF for none")       \
    X(mount,     u8,  WT_U8,  "which of the 96")                              \
    X(locomotion,u8,  WT_U8,  "how it crosses ground (Zig's Locomotion)")     \
    X(arcana,    u8,  WT_U8,  "its element")                                  \
    X(x,         i16, WT_I16, "where it is, in tiles")                        \
    X(y,         i16, WT_I16, "")                                             \
    X(destx,     i16, WT_I16, "where it is going")                            \
    X(desty,     i16, WT_I16, "")                                             \
    X(hp,        i16, WT_I16, "condition")                                    \
    X(momentum,  u8,  WT_U8,  "the charge it is carrying")                    \
    X(nerve,     u8,  WT_U8,  "how many passes it will take before yielding") \
    X(standing,  i16, WT_I16, "its position in the Great Game")               \
    X(gear,      u16, WT_U16, "a bitmask of what it carries")                 \
    X(flags,     u16, WT_U16, "state bits; see RF_*")                         \
    X(seed,      u32, WT_U32, "its own deterministic stream")

/* Wire type codes, so a reader can validate a format it did not compile. */
enum {
    WT_U8 = 1, WT_I8 = 2, WT_U16 = 3, WT_I16 = 4, WT_U32 = 5, WT_I32 = 6
};

/* Expansion 1: THE STRUCT. */
typedef struct {
#define X(name, ctype, wt, desc) ctype name;
    RIDER_FIELDS
#undef X
} Rider;

/* Expansion 2: THE FIELD COUNT. */
enum {
#define X(name, ctype, wt, desc) RF_IDX_##name,
    RIDER_FIELDS
#undef X
    RIDER_FIELD_COUNT
};

/* Expansion 3: THE OFFSET TABLE. Built from `__builtin_offsetof`, so it is
 * the compiler's own answer rather than a hand-tallied one. */
static const u16 RIDER_OFFSETS[RIDER_FIELD_COUNT] = {
#define X(name, ctype, wt, desc) (u16)__builtin_offsetof(Rider, name),
    RIDER_FIELDS
#undef X
};

/* Expansion 4: THE WIDTH TABLE. */
static const u8 RIDER_WIDTHS[RIDER_FIELD_COUNT] = {
#define X(name, ctype, wt, desc) (u8)sizeof(ctype),
    RIDER_FIELDS
#undef X
};

/* Expansion 5: THE WIRE TYPE TABLE. */
static const u8 RIDER_TYPES[RIDER_FIELD_COUNT] = {
#define X(name, ctype, wt, desc) (u8)wt,
    RIDER_FIELDS
#undef X
};

/* Expansion 6: THE NAME LENGTHS, so a reader can lay out a table without a
 * string heap existing. */
static const u8 RIDER_NAMELEN[RIDER_FIELD_COUNT] = {
#define X(name, ctype, wt, desc) (u8)(sizeof(#name) - 1),
    RIDER_FIELDS
#undef X
};

/* And the names themselves, in one flat buffer with the lengths above. */
static const char RIDER_NAMES[] =
#define X(name, ctype, wt, desc) #name
    RIDER_FIELDS
#undef X
    ;

/* -------------------------------------------------------------------------
 * 2. COMPILE-TIME PROOFS
 *
 * TECHNIQUE: staticassert. C11 gives one compile-time facility and this is it.
 * Everything the format promises is checked here, at build time.
 * ------------------------------------------------------------------------- */

_Static_assert(sizeof(Rider) <= 32, "a Rider must fit in 32 bytes");
_Static_assert(RIDER_FIELD_COUNT == 16, "the rider format has 16 fields");
_Static_assert(sizeof(u16) == 2 && sizeof(u32) == 4, "unexpected integer widths");
_Static_assert(__builtin_offsetof(Rider, id) == 0, "id must lead the record");

/* Every field must be aligned to its own width, or a reader on a strict
 * platform faults and a reader in JS silently reads the wrong bytes. */
#define X(name, ctype, wt, desc)                                              \
    _Static_assert(__builtin_offsetof(Rider, name) % sizeof(ctype) == 0,      \
                   "field " #name " is misaligned in the wire format");
RIDER_FIELDS
#undef X

/* -------------------------------------------------------------------------
 * 3. STATE FLAGS
 * ------------------------------------------------------------------------- */

enum {
    RF_ALIVE     = 1u << 0,
    RF_MOUNTED   = 1u << 1,
    RF_HOSTILE   = 1u << 2,   /* will take a claim against you */
    RF_BOUND     = 1u << 3,   /* sworn to a house */
    RF_WINDED    = 1u << 4,   /* just lost a pass in the Lists */
    RF_ON_ROAD   = 1u << 5,
    RF_SEEN      = 1u << 6,   /* the player has recognised their arms */
    RF_CLAIMANT  = 1u << 7,   /* has an open claim in the Chancery */
    RF_AFOOT     = 1u << 8,   /* a Cavalier Afoot: no mount, still a peer */
    RF_YIELDED   = 1u << 9,
    RF_PURSUING  = 1u << 10,
    RF_FLEEING   = 1u << 11
};

/* -------------------------------------------------------------------------
 * 4. THE ROSTER
 *
 * TECHNIQUE: noalloc. A static array, sized once. There is no allocator on
 * this target, which means the capacity is a design decision made in the open
 * rather than a limit discovered at runtime.
 * ------------------------------------------------------------------------- */

#define ROSTER_CAP 256
#define CO_TOO_MANY_RIDERS (-6)

static Rider g_roster[ROSTER_CAP];
static u16 g_count = 0;

EXPORT(wire_rider_bytes) int wire_rider_bytes(void) { return (int)sizeof(Rider); }
EXPORT(wire_field_count) int wire_field_count(void) { return RIDER_FIELD_COUNT; }
EXPORT(wire_roster_cap) int wire_roster_cap(void) { return ROSTER_CAP; }
EXPORT(wire_count) int wire_count(void) { return g_count; }

EXPORT(wire_offset) int wire_offset(int i) {
    if (i < 0 || i >= RIDER_FIELD_COUNT) return -1;
    return RIDER_OFFSETS[i];
}

EXPORT(wire_width) int wire_width(int i) {
    if (i < 0 || i >= RIDER_FIELD_COUNT) return -1;
    return RIDER_WIDTHS[i];
}

EXPORT(wire_type) int wire_type(int i) {
    if (i < 0 || i >= RIDER_FIELD_COUNT) return -1;
    return RIDER_TYPES[i];
}

EXPORT(wire_namelen) int wire_namelen(int i) {
    if (i < 0 || i >= RIDER_FIELD_COUNT) return -1;
    return RIDER_NAMELEN[i];
}

/* The base address of the roster, so AssemblyScript and JS can both address
 * the same bytes. This is the entire point of the module. */
EXPORT(wire_roster_ptr) int wire_roster_ptr(void) { return (int)(unsigned long)g_roster; }
EXPORT(wire_names_ptr) int wire_names_ptr(void) { return (int)(unsigned long)RIDER_NAMES; }
EXPORT(wire_names_bytes) int wire_names_bytes(void) { return (int)sizeof(RIDER_NAMES) - 1; }

/* -------------------------------------------------------------------------
 * 5. THE DETERMINISTIC MIXER
 *
 * The same avalanche as every other graft. Verified byte-identical against the
 * AssemblyScript probe before either module was written: both return
 * 655143913 for mix3(12345, 7, 3). If that ever stops being true the pairing
 * is broken and `wire_agrees` says so.
 * ------------------------------------------------------------------------- */

static u32 mix3(u32 seed, i32 a, i32 b) {
    u32 x = seed ^ ((u32)(a * 374761393)) ^ ((u32)(b * 668265263));
    x *= 2246822519u; x ^= x >> 15;
    x *= 3266489917u; x ^= x >> 13;
    return x;
}

EXPORT(wire_mix3) u32 wire_mix3(u32 seed, i32 a, i32 b) { return mix3(seed, a, b); }

EXPORT(wire_agrees) int wire_agrees(void) {
    return mix3(12345u, 7, 3) == 655143913u ? 1 : 0;
}

/* -------------------------------------------------------------------------
 * 6. TYPE PUNNING
 *
 * TECHNIQUE: union. The legal way to reinterpret bits in C, and the reason
 * a float can cross this wire deterministically: the BYTES travel, not the
 * value, so no two languages can round it differently.
 * ------------------------------------------------------------------------- */

typedef union { float f; u32 u; i32 i; } FloatBits;

EXPORT(wire_f2u) u32 wire_f2u(float f) { FloatBits b; b.f = f; return b.u; }
EXPORT(wire_u2f) float wire_u2f(u32 u) { FloatBits b; b.u = u; return b.f; }

/* A float's exponent and mantissa, without <math.h> — which does not exist
 * here. Used by the survey when it must report a ratio deterministically. */
EXPORT(wire_f_exponent) int wire_f_exponent(float f) {
    FloatBits b; b.f = f;
    return (int)((b.u >> 23) & 0xFF) - 127;
}

EXPORT(wire_f_mantissa) u32 wire_f_mantissa(float f) {
    FloatBits b; b.f = f;
    return b.u & 0x7FFFFFu;
}

EXPORT(wire_f_sign) int wire_f_sign(float f) {
    FloatBits b; b.f = f;
    return (b.u >> 31) ? -1 : 1;
}

/* -------------------------------------------------------------------------
 * 7. BITFIELDS
 *
 * TECHNIQUE: bitfield. C's bitfield layout is implementation-defined, which is
 * exactly why this struct is checked rather than trusted: the assertion below
 * pins it, and the round-trip export proves it at runtime as well.
 * ------------------------------------------------------------------------- */

typedef struct {
    u16 arcana   : 3;
    u16 tier     : 3;
    u16 shod     : 1;
    u16 barded   : 1;
    u16 gait     : 3;
    u16 spare    : 5;
} MountBits;

_Static_assert(sizeof(MountBits) == 2, "MountBits must be two bytes");

EXPORT(wire_mount_pack) u32 wire_mount_pack(u32 arcana, u32 tier, u32 shod,
                                            u32 barded, u32 gait) {
    MountBits m;
    memset(&m, 0, sizeof m);
    m.arcana = arcana & 7u;
    m.tier   = tier & 7u;
    m.shod   = shod & 1u;
    m.barded = barded & 1u;
    m.gait   = gait & 7u;
    u16 out;
    memcpy(&out, &m, sizeof out);
    return out;
}

EXPORT(wire_mount_gait) u32 wire_mount_gait(u32 packed) {
    MountBits m;
    u16 in = (u16)packed;
    memcpy(&m, &in, sizeof m);
    return m.gait;
}

EXPORT(wire_mount_arcana) u32 wire_mount_arcana(u32 packed) {
    MountBits m;
    u16 in = (u16)packed;
    memcpy(&m, &in, sizeof m);
    return m.arcana;
}

EXPORT(wire_mount_roundtrip) int wire_mount_roundtrip(void) {
    u32 p = wire_mount_pack(5, 3, 1, 0, 6);
    return (wire_mount_arcana(p) == 5 && wire_mount_gait(p) == 6) ? 1 : 0;
}

/* -------------------------------------------------------------------------
 * 8. GENERATED ACCESSORS
 *
 * TECHNIQUE: xmacro, second expansion set. A getter and a setter per field,
 * written by the preprocessor. Sixteen fields, thirty-two functions, one list.
 * ------------------------------------------------------------------------- */

#define X(name, ctype, wt, desc)                                              \
    EXPORT(wire_get_##name) int wire_get_##name(int idx) {                    \
        if (idx < 0 || idx >= (int)g_count) return -1;                        \
        return (int)g_roster[idx].name;                                       \
    }                                                                         \
    EXPORT(wire_set_##name) int wire_set_##name(int idx, int v) {             \
        if (idx < 0 || idx >= (int)g_count) return -1;                        \
        g_roster[idx].name = (ctype)v;                                        \
        return 0;                                                             \
    }
RIDER_FIELDS
#undef X

/* -------------------------------------------------------------------------
 * 9. THE ROSTER OPERATIONS
 * ------------------------------------------------------------------------- */

EXPORT(wire_clear) void wire_clear(void) {
    memset(g_roster, 0, sizeof g_roster);
    g_count = 0;
}

EXPORT(wire_spawn) int wire_spawn(u32 seed, int house, int x, int y) {
    if (g_count >= ROSTER_CAP) return -1;
    Rider *r = &g_roster[g_count];
    memset(r, 0, sizeof *r);
    r->id         = g_count;
    r->house      = (u8)(house < 0 ? 0xFF : house);
    r->seed       = mix3(seed, (i32)g_count, 17);
    r->mount      = (u8)(mix3(r->seed, 1, 0) % 96u);
    r->locomotion = (u8)(mix3(r->seed, 2, 0) % 8u);
    r->arcana     = (u8)(mix3(r->seed, 3, 0) % 5u);
    r->x          = (i16)x;
    r->y          = (i16)y;
    r->destx      = (i16)x;
    r->desty      = (i16)y;
    r->hp         = (i16)(20 + (i16)(mix3(r->seed, 4, 0) % 30u));
    r->momentum   = 0;
    r->nerve      = (u8)(2 + mix3(r->seed, 5, 0) % 4u);
    r->standing   = 0;
    r->gear       = (u16)(mix3(r->seed, 6, 0) & 0x3FFu);
    r->flags      = RF_ALIVE | RF_MOUNTED;
    if (house >= 0) r->flags |= RF_BOUND;
    g_count++;
    return (int)(g_count - 1);
}

EXPORT(wire_alive) int wire_alive(void) {
    int n = 0;
    for (u16 i = 0; i < g_count; i++) {
        if (g_roster[i].flags & RF_ALIVE) n++;
    }
    return n;
}

EXPORT(wire_of_house) int wire_of_house(int house) {
    int n = 0;
    for (u16 i = 0; i < g_count; i++) {
        if ((g_roster[i].flags & RF_ALIVE) && g_roster[i].house == (u8)house) n++;
    }
    return n;
}

EXPORT(wire_with_flag) int wire_with_flag(u32 flag) {
    int n = 0;
    for (u16 i = 0; i < g_count; i++) {
        if (g_roster[i].flags & flag) n++;
    }
    return n;
}

/* -------------------------------------------------------------------------
 * 10. RESTRICT
 *
 * TECHNIQUE: restrict. A promise to the compiler that two pointers do not
 * alias, which lets it keep values in registers across a write it would
 * otherwise have to assume clobbered them. It is the one optimisation hint C
 * offers that nothing else in this project has, and the honest note is that
 * the win is invisible at this scale — the citation is for the DISCIPLINE of
 * declaring aliasing, which is a real property of the code either way.
 * ------------------------------------------------------------------------- */

static void blend_rows(i16 *restrict dst, const i16 *restrict src,
                       int n, int num, int den) {
    if (den == 0) return;
    for (int i = 0; i < n; i++) {
        dst[i] = (i16)(((int)dst[i] * (den - num) + (int)src[i] * num) / den);
    }
}

static i16 g_scratch_a[ROSTER_CAP];
static i16 g_scratch_b[ROSTER_CAP];

EXPORT(wire_blend_standing) int wire_blend_standing(int num, int den) {
    if (g_count == 0) return 0;
    for (u16 i = 0; i < g_count; i++) {
        g_scratch_a[i] = g_roster[i].standing;
        g_scratch_b[i] = (i16)(g_roster[i].hp / 2);
    }
    blend_rows(g_scratch_a, g_scratch_b, (int)g_count, num, den);
    for (u16 i = 0; i < g_count; i++) {
        g_roster[i].standing = g_scratch_a[i];
    }
    return (int)g_count;
}

/* -------------------------------------------------------------------------
 * 11. THE FORMAT DIGEST
 *
 * A single number describing the whole layout: field count, every offset,
 * every width, every type. If AssemblyScript computes a different digest from
 * the same field list, the two are compiled against different formats and one
 * of them is writing into the wrong bytes.
 *
 * This is the check that makes a shared buffer safe to use at all.
 * ------------------------------------------------------------------------- */

EXPORT(wire_digest) u32 wire_digest(void) {
    u32 h = 2166136261u;                     /* FNV-1a basis */
    h ^= (u32)RIDER_FIELD_COUNT; h *= 16777619u;
    h ^= (u32)sizeof(Rider);     h *= 16777619u;
    for (int i = 0; i < RIDER_FIELD_COUNT; i++) {
        h ^= (u32)RIDER_OFFSETS[i]; h *= 16777619u;
        h ^= (u32)RIDER_WIDTHS[i];  h *= 16777619u;
        h ^= (u32)RIDER_TYPES[i];   h *= 16777619u;
    }
    return h;
}

/* Every field must be reachable through the offset table AND through the
 * generated accessor, and both must agree. Two ways of reaching the same byte
 * is how a fast path silently diverges from a correct one. */
/* NOTE: this used to return -1 on an empty roster, which made it order-
 * dependent — run after any check that cleared the roster, it reported -1, and
 * `wire_check_all` summed that into a total two short. A self-check that
 * depends on what ran before it is not a check, it is a coincidence. It now
 * provides its own subject. */
EXPORT(wire_offsets_agree) int wire_offsets_agree(void) {
    if (g_count == 0) {
        if (wire_spawn(1u, 0, 0, 0) < 0) return 0;
    }
    const u8 *base = (const u8 *)&g_roster[0];
    int bad = 0;

#define X(name, ctype, wt, desc)                                              \
    {                                                                         \
        ctype viaOffset;                                                      \
        memcpy(&viaOffset, base + RIDER_OFFSETS[RF_IDX_##name], sizeof(ctype));\
        if ((int)viaOffset != (int)g_roster[0].name) bad++;                   \
        if (RIDER_WIDTHS[RF_IDX_##name] != (u8)sizeof(ctype)) bad++;          \
    }
    RIDER_FIELDS
#undef X

    return bad == 0 ? 1 : 0;
}

/* -------------------------------------------------------------------------
 * 12. THE BRIDGE — the roster becomes columns, and comes back
 *
 * `codec.c` compresses COLUMNS and `wire.c` owns RECORDS, and until now
 * nothing joined them: the codec could squeeze anything and was never handed
 * the one thing the game actually needs to save.
 *
 * The transposition is the whole trick. A roster stored row-major deltas
 * badly — id, house, mount and x change together and none of them resembles
 * its neighbour. Stored COLUMN-major, each column is a run of similar numbers
 * and the delta coder earns its keep. That is why `codec.c` was written to
 * take columns in the first place.
 *
 * These are declared `extern` rather than included: this graft has no headers
 * on purpose, because a header is a second place for a declaration to drift.
 * The linker checks the signatures, which is the only check that matters.
 * ------------------------------------------------------------------------- */

extern int co_set_cell(int col, int row, int v);
extern int co_get_cell(int col, int row);
extern int co_encode(int outPtr, int cap);
extern int co_decode(int inPtr, int len);
extern void co_reset(void);
extern int co_scratch_ptr(void);
extern int co_scratch_size(void);
extern int co_rows(void);

/* The eight columns the codec carries, chosen from the sixteen wire fields:
 * the ones that actually vary and matter to a save. The rest are derivable or
 * transient, and a save format should carry neither. */
enum {
    COL_ID = 0, COL_HOUSE, COL_MOUNT, COL_LOCO,
    COL_XY, COL_HP, COL_STANDING, COL_FLAGS
};

/* x and y share a column, packed. They are always small and always change
 * together, so one interleaved column deltas better than two. */
static i32 pack_xy(i16 x, i16 y) {
    return ((i32)(u16)x << 16) | (i32)(u16)y;
}

EXPORT(wire_to_columns) int wire_to_columns(void) {
    co_reset();
    for (u16 i = 0; i < g_count; i++) {
        const Rider *r = &g_roster[i];
        co_set_cell(COL_ID, i, (int)r->id);
        co_set_cell(COL_HOUSE, i, (int)r->house);
        co_set_cell(COL_MOUNT, i, (int)r->mount);
        co_set_cell(COL_LOCO, i, (int)r->locomotion);
        co_set_cell(COL_XY, i, pack_xy(r->x, r->y));
        co_set_cell(COL_HP, i, (int)r->hp);
        co_set_cell(COL_STANDING, i, (int)r->standing);
        co_set_cell(COL_FLAGS, i, (int)r->flags);
    }
    return (int)g_count;
}

EXPORT(wire_from_columns) int wire_from_columns(void) {
    int rows = co_rows();
    if (rows < 0 || rows > ROSTER_CAP) return CO_TOO_MANY_RIDERS;
    memset(g_roster, 0, sizeof g_roster);
    for (int i = 0; i < rows; i++) {
        Rider *r = &g_roster[i];
        r->id         = (u16)co_get_cell(COL_ID, i);
        r->house      = (u8)co_get_cell(COL_HOUSE, i);
        r->mount      = (u8)co_get_cell(COL_MOUNT, i);
        r->locomotion = (u8)co_get_cell(COL_LOCO, i);
        i32 xy        = co_get_cell(COL_XY, i);
        r->x          = (i16)((u32)xy >> 16);
        r->y          = (i16)((u32)xy & 0xFFFFu);
        r->hp         = (i16)co_get_cell(COL_HP, i);
        r->standing   = (i16)co_get_cell(COL_STANDING, i);
        r->flags      = (u16)co_get_cell(COL_FLAGS, i);
    }
    g_count = (u16)rows;
    return rows;
}

/* Save the whole roster into the codec's scratch buffer. Returns bytes. */
EXPORT(wire_save) int wire_save(void) {
    wire_to_columns();
    return co_encode(co_scratch_ptr(), co_scratch_size());
}

EXPORT(wire_load) int wire_load(int len) {
    int rows = co_decode(co_scratch_ptr(), len);
    if (rows < 0) return rows;
    return wire_from_columns();
}

/* THE ROUND TRIP, checked field by field.
 *
 * A save format that loses one field is worse than one that fails outright,
 * because the failure is silent and arrives three sessions later as a rider
 * standing in the wrong place. So every field that crosses is compared back. */
EXPORT(wire_check_roundtrip) int wire_check_roundtrip(void) {
    wire_clear();
    for (int i = 0; i < 120; i++) {
        wire_spawn(777u + (u32)i, i % 5, 10 + (i % 40), 20 + (i % 30));
    }
    /* Vary the fields a save must preserve. */
    for (u16 i = 0; i < g_count; i++) {
        g_roster[i].standing = (i16)((int)i * 3 - 100);
        g_roster[i].hp = (i16)(5 + (i % 60));
        g_roster[i].flags = (u16)(RF_ALIVE | ((i & 1) ? RF_HOSTILE : RF_BOUND));
    }

    static Rider before[ROSTER_CAP];
    u16 n = g_count;
    memcpy(before, g_roster, sizeof(Rider) * n);

    int bytes = wire_save();
    if (bytes <= 0) return 0;

    wire_clear();
    if (wire_load(bytes) != (int)n) return 0;
    if (g_count != n) return 0;

    for (u16 i = 0; i < n; i++) {
        if (g_roster[i].id != before[i].id) return 0;
        if (g_roster[i].house != before[i].house) return 0;
        if (g_roster[i].mount != before[i].mount) return 0;
        if (g_roster[i].locomotion != before[i].locomotion) return 0;
        if (g_roster[i].x != before[i].x) return 0;
        if (g_roster[i].y != before[i].y) return 0;
        if (g_roster[i].hp != before[i].hp) return 0;
        if (g_roster[i].standing != before[i].standing) return 0;
        if (g_roster[i].flags != before[i].flags) return 0;
    }
    return 1;
}

/* Negative coordinates must survive. The xy packing casts through u16, and a
 * sign-extension mistake there would work perfectly for the whole top-left of
 * every map and fail everywhere else. */
EXPORT(wire_check_negatives) int wire_check_negatives(void) {
    wire_clear();
    wire_spawn(1u, 0, 0, 0);
    g_roster[0].x = -1234;
    g_roster[0].y = -1;
    g_roster[0].standing = -9999;
    int bytes = wire_save();
    if (bytes <= 0) return 0;
    wire_clear();
    if (wire_load(bytes) != 1) return 0;
    if (g_roster[0].x != -1234) return 0;
    if (g_roster[0].y != -1) return 0;
    if (g_roster[0].standing != -9999) return 0;
    return 1;
}

/* An empty roster must save and load as empty, not as one blank rider. */
EXPORT(wire_check_empty) int wire_check_empty(void) {
    wire_clear();
    int bytes = wire_save();
    if (bytes <= 0) return 0;
    wire_spawn(1u, 0, 5, 5);
    if (wire_load(bytes) != 0) return 0;
    return g_count == 0 ? 1 : 0;
}

/* Forward declarations: §13 sits below this function, and C requires a
 * declaration before use. A header would solve it too — and would be a second
 * place for these signatures to drift, which this graft deliberately avoids. */
int wire_types_consistent(void);
int wire_no_holes(void);

EXPORT(wire_check_all) int wire_check_all(void) {
    return wire_agrees() + wire_mount_roundtrip() + wire_offsets_agree() +
           wire_check_roundtrip() + wire_check_negatives() + wire_check_empty() +
           wire_types_consistent() + wire_no_holes();
}

EXPORT(wire_check_count) int wire_check_count(void) { return 8; }

/* -------------------------------------------------------------------------
 * 13. SELF-DESCRIPTION
 *
 * The wire type codes (WT_U8 and friends) were declared in §1 and, until now,
 * never used for anything — a table filled in by the X-macro and read by
 * nobody. They exist so a reader that did NOT compile this header can still
 * parse the format: given the offset, the width and the SIGNEDNESS, a JS
 * DataView can read every field correctly without a hand-written schema on
 * the other side.
 *
 * This is the difference between a format and a struct that happens to be
 * shared: a format can be read by something that does not know it.
 * ------------------------------------------------------------------------- */

EXPORT(wire_type_is_signed) int wire_type_is_signed(int i) {
    if (i < 0 || i >= RIDER_FIELD_COUNT) return -1;
    switch (RIDER_TYPES[i]) {
        case WT_I8: case WT_I16: case WT_I32: return 1;
        default: return 0;
    }
}

/* Every declared type code must be one this module knows, and its width must
 * match the field it describes. A type table that disagrees with the widths
 * would let a reader parse confidently and wrongly. */
EXPORT(wire_types_consistent) int wire_types_consistent(void) {
    for (int i = 0; i < RIDER_FIELD_COUNT; i++) {
        int w = RIDER_WIDTHS[i];
        switch (RIDER_TYPES[i]) {
            case WT_U8:  case WT_I8:  if (w != 1) return 0; break;
            case WT_U16: case WT_I16: if (w != 2) return 0; break;
            case WT_U32: case WT_I32: if (w != 4) return 0; break;
            default: return 0;
        }
    }
    return 1;
}

/* The record must have no holes: every byte from 0 to sizeof(Rider) must be
 * covered by exactly one field, or a reader walking the offset table will
 * quietly skip padding it does not know about. */
EXPORT(wire_no_holes) int wire_no_holes(void) {
    u8 covered[64];
    memset(covered, 0, sizeof covered);
    if (sizeof(Rider) > sizeof covered) return 0;
    for (int i = 0; i < RIDER_FIELD_COUNT; i++) {
        for (int b = 0; b < RIDER_WIDTHS[i]; b++) {
            int at = RIDER_OFFSETS[i] + b;
            if (at >= (int)sizeof(Rider)) return 0;
            if (covered[at]) return 0;              /* overlap */
            covered[at] = 1;
        }
    }
    for (int b = 0; b < (int)sizeof(Rider); b++) {
        if (!covered[b]) return 0;                  /* a hole */
    }
    return 1;
}
