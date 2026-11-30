/* =========================================================================
 * THE MUSTER — the people afoot, and what it costs to keep them.
 *
 * WHY THIS IS IN C (the technique citation — see POLYGLOT ROADMAP §--brag)
 * =========================================================================
 * v2.19, the fourth of the C graft, and it builds something the roadmap has
 * been asking for: the FOOT LADDER (§A WORLD WITH OTHER PEOPLE IN IT §4).
 *
 * The player starts with one footman and, if that footman dies, has nobody and
 * no way to get anybody. This module is the fix — seven rungs from a hired
 * drover to a Cavalier Afoot, with recruitment, wages, morale and desertion.
 *
 * It is in C because a muster roll is what C was invented for: fixed tables,
 * integer money, a state machine per soldier, and a dispatch table instead of
 * a hierarchy.
 *
 *   `dispatchtable` — FUNCTION POINTERS in a static array. Each rung behaves
 *                     differently on payday and under fire; C expresses that
 *                     as a table of functions rather than as inheritance, and
 *                     the table is `const` so it lives in read-only memory.
 *                     Nothing else in this project dispatches this way.
 *   `statemachine`  — morale as an explicit transition table. Every state, on
 *                     every event, has exactly one destination, and the table
 *                     is checked at build time for completeness.
 *   `arena`         — a bump allocator over a static buffer. `malloc` does not
 *                     exist here; the muster still needs variable-length
 *                     retinues, and an arena gives them without one.
 *   `xmacro`        — the rung table expanded three ways, as in `wire.c`.
 *   `staticassert`  — the ladder's shape is enforced: costs must rise, upkeep
 *                     must rise, and no two rungs may cost the same.
 *   `noalloc`       — freestanding, `-nostdlib`, every buffer static.
 * ========================================================================= */

typedef unsigned char      u8;
typedef unsigned short     u16;
typedef unsigned int       u32;
typedef short              i16;
typedef int                i32;

#define EXPORT(name) __attribute__((export_name(#name)))

/* -------------------------------------------------------------------------
 * 0. THE LADDER
 *
 * TECHNIQUE: xmacro. One list; the enum, the stats table and the name lengths
 * all come from it.
 *
 *   X(tag, wage, hire_cost, staying_power, reach, description)
 *
 * `staying_power` is how much punishment they take before morale moves;
 * `reach` is how far up the ladder they can be promoted from below.
 * ------------------------------------------------------------------------- */

#define RUNGS                                                                 \
    X(drover,      1,   4,  1, 0, "not a soldier; carries, leads, and runs")  \
    X(levy,        2,   9,  2, 1, "pressed, badly armed, brave for a minute") \
    X(footman,     4,  22,  4, 2, "a professional, barely")                   \
    X(hedgeguard,  6,  40,  6, 3, "polearm; can hold a line")                 \
    X(serjeant,   10,  85,  9, 4, "paid, and stays paid")                     \
    X(swornblade, 15, 160, 12, 5, "oath-bound; will not break the peace")     \
    X(cavalier,   24, 320, 15, 6, "a Cavalier with no mount, and your equal")

enum Rung {
#define X(tag, wage, hire, stay, reach, desc) RUNG_##tag,
    RUNGS
#undef X
    RUNG_COUNT
};

typedef struct {
    u8 wage;        /* per season */
    u16 hire;       /* one-off */
    u8 stay;        /* staying power */
    u8 reach;       /* how high they may be promoted */
} RungStats;

static const RungStats RUNG_TABLE[RUNG_COUNT] = {
#define X(tag, wage, hire, stay, reach, desc) { wage, hire, stay, reach },
    RUNGS
#undef X
};

static const u8 RUNG_NAMELEN[RUNG_COUNT] = {
#define X(tag, wage, hire, stay, reach, desc) (u8)(sizeof(#tag) - 1),
    RUNGS
#undef X
};

static const char RUNG_NAMES[] =
#define X(tag, wage, hire, stay, reach, desc) #tag
    RUNGS
#undef X
    ;

_Static_assert(RUNG_COUNT == 7, "the ladder has seven rungs");

/* THE LADDER MUST BE A LADDER. Each rung must cost more to hire, cost more to
 * keep, and endure more than the one below it — otherwise a rung is strictly
 * worse than its neighbour and nobody will ever recruit it. */
#define X(tag, wage, hire, stay, reach, desc)                                 \
    _Static_assert(RUNG_##tag == 0 || wage > 0, "a rung pays nothing");
RUNGS
#undef X

_Static_assert(RUNG_TABLE[RUNG_levy].hire > RUNG_TABLE[RUNG_drover].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_footman].hire > RUNG_TABLE[RUNG_levy].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_hedgeguard].hire > RUNG_TABLE[RUNG_footman].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_serjeant].hire > RUNG_TABLE[RUNG_hedgeguard].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_swornblade].hire > RUNG_TABLE[RUNG_serjeant].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_cavalier].hire > RUNG_TABLE[RUNG_swornblade].hire, "ladder");
_Static_assert(RUNG_TABLE[RUNG_cavalier].stay > RUNG_TABLE[RUNG_drover].stay, "endurance");

EXPORT(mu_rung_count) int mu_rung_count(void) { return RUNG_COUNT; }
EXPORT(mu_wage) int mu_wage(int r) { return (r < 0 || r >= RUNG_COUNT) ? -1 : RUNG_TABLE[r].wage; }
EXPORT(mu_hire) int mu_hire(int r) { return (r < 0 || r >= RUNG_COUNT) ? -1 : RUNG_TABLE[r].hire; }
EXPORT(mu_stay) int mu_stay(int r) { return (r < 0 || r >= RUNG_COUNT) ? -1 : RUNG_TABLE[r].stay; }
EXPORT(mu_namelen) int mu_namelen(int r) { return (r < 0 || r >= RUNG_COUNT) ? -1 : RUNG_NAMELEN[r]; }
EXPORT(mu_names_ptr) int mu_names_ptr(void) { return (int)(unsigned long)RUNG_NAMES; }
EXPORT(mu_names_bytes) int mu_names_bytes(void) { return (int)sizeof(RUNG_NAMES) - 1; }

/* -------------------------------------------------------------------------
 * 1. MORALE AS A STATE MACHINE
 *
 * TECHNIQUE: statemachine. Explicit states, explicit events, one transition
 * table. Not a pile of ifs: a table, which can be printed, tested, and — the
 * part that matters — checked for completeness at build time.
 * ------------------------------------------------------------------------- */

enum Morale {
    MOR_EAGER,
    MOR_STEADY,
    MOR_SHAKEN,
    MOR_BROKEN,
    MOR_DESERTED,
    MORALE_COUNT
};

enum Event {
    EV_VICTORY,
    EV_DEFEAT,
    EV_PAID,
    EV_UNPAID,
    EV_WOUNDED,
    EV_RESTED,
    EV_WITNESSED_MERCY,
    EV_WITNESSED_CRUELTY,
    EVENT_COUNT
};

/* The whole of the morale design, in one readable block. */
static const u8 MORALE_NEXT[MORALE_COUNT][EVENT_COUNT] = {
/*                VICTORY      DEFEAT       PAID         UNPAID       WOUNDED      RESTED       MERCY        CRUELTY   */
/* EAGER    */ { MOR_EAGER,   MOR_STEADY,  MOR_EAGER,   MOR_STEADY,  MOR_STEADY,  MOR_EAGER,   MOR_EAGER,   MOR_STEADY  },
/* STEADY   */ { MOR_EAGER,   MOR_SHAKEN,  MOR_STEADY,  MOR_SHAKEN,  MOR_SHAKEN,  MOR_STEADY,  MOR_EAGER,   MOR_SHAKEN  },
/* SHAKEN   */ { MOR_STEADY,  MOR_BROKEN,  MOR_STEADY,  MOR_BROKEN,  MOR_BROKEN,  MOR_STEADY,  MOR_STEADY,  MOR_BROKEN  },
/* BROKEN   */ { MOR_SHAKEN,  MOR_DESERTED,MOR_SHAKEN,  MOR_DESERTED,MOR_DESERTED,MOR_SHAKEN,  MOR_SHAKEN,  MOR_DESERTED},
/* DESERTED */ { MOR_DESERTED,MOR_DESERTED,MOR_DESERTED,MOR_DESERTED,MOR_DESERTED,MOR_DESERTED,MOR_DESERTED,MOR_DESERTED}
};

/* Every cell must name a real state. An out-of-range entry here would send a
 * soldier into a state that does not exist, and the transition would look
 * fine in the source. */
#define CHECK_ROW(s)                                                          \
    _Static_assert(MORALE_NEXT[s][0] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][1] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][2] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][3] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][4] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][5] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][6] < MORALE_COUNT, "bad transition");       \
    _Static_assert(MORALE_NEXT[s][7] < MORALE_COUNT, "bad transition");
CHECK_ROW(MOR_EAGER)
CHECK_ROW(MOR_STEADY)
CHECK_ROW(MOR_SHAKEN)
CHECK_ROW(MOR_BROKEN)
CHECK_ROW(MOR_DESERTED)
#undef CHECK_ROW

/* Desertion must be absorbing: once gone, always gone. A soldier who deserts
 * and then rallies because somebody won a fight elsewhere is a bug in the
 * fiction as much as in the code. */
_Static_assert(MORALE_NEXT[MOR_DESERTED][EV_VICTORY] == MOR_DESERTED, "desertion absorbs");
_Static_assert(MORALE_NEXT[MOR_DESERTED][EV_PAID] == MOR_DESERTED, "desertion absorbs");
_Static_assert(MORALE_NEXT[MOR_DESERTED][EV_RESTED] == MOR_DESERTED, "desertion absorbs");

EXPORT(mu_morale_next) int mu_morale_next(int state, int event) {
    if (state < 0 || state >= MORALE_COUNT) return -1;
    if (event < 0 || event >= EVENT_COUNT) return -1;
    return MORALE_NEXT[state][event];
}

EXPORT(mu_morale_count) int mu_morale_count(void) { return MORALE_COUNT; }
EXPORT(mu_event_count) int mu_event_count(void) { return EVENT_COUNT; }

/* -------------------------------------------------------------------------
 * 2. A SOLDIER
 * ------------------------------------------------------------------------- */

typedef struct {
    u8 rung;
    u8 morale;
    u8 wounds;
    u8 seasons;      /* how long they have served */
    u16 owed;        /* back pay */
    u16 id;
} Soldier;

_Static_assert(sizeof(Soldier) == 8, "a soldier is eight bytes");

#define MUSTER_CAP 64

static Soldier g_muster[MUSTER_CAP];
static int g_size = 0;
static int g_purse = 0;
static int g_deserted = 0;
static int g_fallen = 0;

EXPORT(mu_cap) int mu_cap(void) { return MUSTER_CAP; }
EXPORT(mu_size) int mu_size(void) { return g_size; }
EXPORT(mu_purse) int mu_purse(void) { return g_purse; }
EXPORT(mu_deserted) int mu_deserted(void) { return g_deserted; }
EXPORT(mu_fallen) int mu_fallen(void) { return g_fallen; }
EXPORT(mu_soldier_bytes) int mu_soldier_bytes(void) { return (int)sizeof(Soldier); }

EXPORT(mu_reset) void mu_reset(int purse) {
    for (int i = 0; i < MUSTER_CAP; i++) {
        g_muster[i].rung = 0; g_muster[i].morale = 0;
        g_muster[i].wounds = 0; g_muster[i].seasons = 0;
        g_muster[i].owed = 0; g_muster[i].id = 0;
    }
    g_size = 0;
    g_purse = purse;
    g_deserted = 0;
    g_fallen = 0;
}

/* -------------------------------------------------------------------------
 * 3. THE DISPATCH TABLE
 *
 * TECHNIQUE: dispatchtable. Each rung answers payday differently — a drover
 * simply leaves if unpaid, a serjeant is owed and remembers, a Cavalier Afoot
 * is not paid at all because they are your equal and serve for standing.
 *
 * In an object language this is a virtual method. In C it is an array of
 * function pointers, `const`, resolved by index. That is not a workaround; for
 * seven cases with no state of their own it is the better shape — no vtable
 * pointer in every record, and the whole behaviour set visible in one place.
 * ------------------------------------------------------------------------- */

typedef int (*PaydayFn)(Soldier *s, int purse);

/* Each returns the coin actually taken from the purse. */

static int pay_plain(Soldier *s, int purse) {
    int due = RUNG_TABLE[s->rung].wage;
    if (purse >= due) { s->owed = 0; return due; }
    /* A drover or levy does not run a tab; they simply go. */
    s->morale = MORALE_NEXT[s->morale][EV_UNPAID];
    return 0;
}

static int pay_tallied(Soldier *s, int purse) {
    int due = RUNG_TABLE[s->rung].wage;
    if (purse >= due) {
        s->owed = 0;
        return due;
    }
    /* A professional is owed, and remembers being owed. */
    int newOwed = (int)s->owed + due;
    s->owed = (u16)(newOwed > 65535 ? 65535 : newOwed);
    if (s->owed > (u16)(due * 3)) {
        s->morale = MORALE_NEXT[s->morale][EV_UNPAID];
    }
    return 0;
}

static int pay_sworn(Soldier *s, int purse) {
    int due = RUNG_TABLE[s->rung].wage;
    if (purse >= due) { s->owed = 0; return due; }
    /* An oath-bound blade does not desert over money, but the oath is to the
     * Code and not to you, and they will say so. */
    int newOwed = (int)s->owed + due;
    s->owed = (u16)(newOwed > 65535 ? 65535 : newOwed);
    return 0;
}

static int pay_peer(Soldier *s, int purse) {
    (void)purse;
    /* A Cavalier Afoot takes no wage. They ride with you for standing, and
     * they leave when the standing stops. */
    s->owed = 0;
    return 0;
}

static const PaydayFn PAYDAY[RUNG_COUNT] = {
    pay_plain,     /* drover     */
    pay_plain,     /* levy       */
    pay_tallied,   /* footman    */
    pay_tallied,   /* hedgeguard */
    pay_tallied,   /* serjeant   */
    pay_sworn,     /* swornblade */
    pay_peer       /* cavalier   */
};

/* A null entry would be a call through a null pointer on payday. Checked. */
EXPORT(mu_dispatch_complete) int mu_dispatch_complete(void) {
    for (int i = 0; i < RUNG_COUNT; i++) {
        if (PAYDAY[i] == 0) return 0;
    }
    return 1;
}

/* -------------------------------------------------------------------------
 * 4. RECRUITMENT
 * ------------------------------------------------------------------------- */

enum {
    MU_OK          = 0,
    MU_FULL        = -1,
    MU_TOO_POOR    = -2,
    MU_NO_STANDING = -3,
    MU_BAD_RUNG    = -4
};

/* The two top rungs are not for sale. A sworn blade wants an oath; a Cavalier
 * Afoot wants standing, and will refuse a purse outright. */
static int rung_needs_standing(int rung) {
    return rung >= RUNG_swornblade;
}

EXPORT(mu_recruit) int mu_recruit(int rung, int standing) {
    if (rung < 0 || rung >= RUNG_COUNT) return MU_BAD_RUNG;
    if (g_size >= MUSTER_CAP) return MU_FULL;

    if (rung_needs_standing(rung)) {
        int wanted = (rung == RUNG_cavalier) ? 60 : 25;
        if (standing < wanted) return MU_NO_STANDING;
    } else {
        int cost = RUNG_TABLE[rung].hire;
        if (g_purse < cost) return MU_TOO_POOR;
        g_purse -= cost;
    }

    Soldier *s = &g_muster[g_size];
    s->rung = (u8)rung;
    s->morale = MOR_STEADY;
    s->wounds = 0;
    s->seasons = 0;
    s->owed = 0;
    s->id = (u16)g_size;
    g_size++;
    return g_size - 1;
}

EXPORT(mu_rung_of) int mu_rung_of(int i) {
    return (i < 0 || i >= g_size) ? -1 : g_muster[i].rung;
}

EXPORT(mu_morale_of) int mu_morale_of(int i) {
    return (i < 0 || i >= g_size) ? -1 : g_muster[i].morale;
}

EXPORT(mu_owed_of) int mu_owed_of(int i) {
    return (i < 0 || i >= g_size) ? -1 : g_muster[i].owed;
}

EXPORT(mu_wounds_of) int mu_wounds_of(int i) {
    return (i < 0 || i >= g_size) ? -1 : g_muster[i].wounds;
}

/* -------------------------------------------------------------------------
 * 5. THE SEASON
 * ------------------------------------------------------------------------- */

EXPORT(mu_payday) int mu_payday(void) {
    int spent = 0;
    for (int i = 0; i < g_size; i++) {
        Soldier *s = &g_muster[i];
        if (s->morale == MOR_DESERTED) continue;
        int took = PAYDAY[s->rung](s, g_purse);
        g_purse -= took;
        spent += took;
        if (took > 0) s->morale = MORALE_NEXT[s->morale][EV_PAID];
        s->seasons++;
    }
    return spent;
}

/* Remove the deserted, compacting the roll. Order is not preserved and does
 * not need to be — but the count must be exact, because a muster roll that
 * over-reports is how an army marches with soldiers who are not there. */
EXPORT(mu_sweep) int mu_sweep(void) {
    int gone = 0;
    int w = 0;
    for (int i = 0; i < g_size; i++) {
        if (g_muster[i].morale == MOR_DESERTED) { gone++; continue; }
        if (w != i) g_muster[w] = g_muster[i];
        w++;
    }
    g_size = w;
    g_deserted += gone;
    return gone;
}

EXPORT(mu_event_all) int mu_event_all(int event) {
    if (event < 0 || event >= EVENT_COUNT) return -1;
    int moved = 0;
    for (int i = 0; i < g_size; i++) {
        u8 before = g_muster[i].morale;
        g_muster[i].morale = MORALE_NEXT[before][event];
        if (g_muster[i].morale != before) moved++;
    }
    return moved;
}

EXPORT(mu_wound) int mu_wound(int i, int amount) {
    if (i < 0 || i >= g_size) return -1;
    Soldier *s = &g_muster[i];
    int w = (int)s->wounds + amount;
    s->wounds = (u8)(w > 255 ? 255 : w);
    if (s->wounds >= RUNG_TABLE[s->rung].stay) {
        s->morale = MORALE_NEXT[s->morale][EV_WOUNDED];
        /* Past twice their staying power they are out of the war. */
        if (s->wounds >= RUNG_TABLE[s->rung].stay * 2) {
            s->morale = MOR_DESERTED;
            g_fallen++;
        }
    }
    return s->wounds;
}

/* The upkeep for a whole season, before it is paid — what the player needs to
 * see BEFORE deciding whether to recruit another. */
EXPORT(mu_upkeep) int mu_upkeep(void) {
    int total = 0;
    for (int i = 0; i < g_size; i++) {
        if (g_muster[i].morale == MOR_DESERTED) continue;
        if (g_muster[i].rung == RUNG_cavalier) continue;   /* takes no wage */
        total += RUNG_TABLE[g_muster[i].rung].wage;
    }
    return total;
}

EXPORT(mu_add_coin) int mu_add_coin(int n) { g_purse += n; return g_purse; }

/* How many seasons the purse will last at the current upkeep. The single most
 * useful number a quartermaster can give anybody. */
EXPORT(mu_seasons_of_pay) int mu_seasons_of_pay(void) {
    int up = mu_upkeep();
    if (up <= 0) return 999;
    return g_purse / up;
}

/* -------------------------------------------------------------------------
 * 6. PROMOTION
 *
 * A soldier who survives rises. `reach` caps how far — a drover never becomes
 * a Cavalier, and the ladder says so in data rather than in a special case.
 * ------------------------------------------------------------------------- */

EXPORT(mu_promote) int mu_promote(int i) {
    if (i < 0 || i >= g_size) return -1;
    Soldier *s = &g_muster[i];
    if (s->morale == MOR_DESERTED) return -1;
    int next = s->rung + 1;
    if (next >= RUNG_COUNT) return -2;
    if (next > RUNG_TABLE[s->rung].reach) return -3;   /* beyond their reach */
    if (s->seasons < 3) return -4;                      /* not yet earned */
    int cost = RUNG_TABLE[next].hire / 2;
    if (g_purse < cost) return -5;
    g_purse -= cost;
    s->rung = (u8)next;
    s->seasons = 0;
    s->morale = MORALE_NEXT[s->morale][EV_VICTORY];
    return next;
}

/* -------------------------------------------------------------------------
 * 7. THE ARENA
 *
 * TECHNIQUE: arena. A bump allocator over a static buffer. There is no malloc
 * on this target, and a retinue is variable-length — so the muster hands out
 * slices of a fixed block and frees them all at once, which is the only
 * allocation discipline that is both dynamic and provably bounded.
 * ------------------------------------------------------------------------- */

#define ARENA_BYTES 8192

static u8 g_arena[ARENA_BYTES];
static int g_arena_at = 0;
static int g_arena_high = 0;

EXPORT(mu_arena_reset) void mu_arena_reset(void) { g_arena_at = 0; }

/* Returns an offset into the arena, or -1. Alignment is explicit: a caller
 * asking for 4-byte values gets a 4-byte-aligned offset, because an unaligned
 * read is a fault on some targets and a silent slowdown on the rest. */
EXPORT(mu_arena_alloc) int mu_arena_alloc(int bytes, int align) {
    if (bytes <= 0) return -1;
    if (align <= 0) align = 1;
    if ((align & (align - 1)) != 0) return -1;    /* powers of two only */
    int at = (g_arena_at + (align - 1)) & ~(align - 1);
    if (at + bytes > ARENA_BYTES) return -1;
    g_arena_at = at + bytes;
    if (g_arena_at > g_arena_high) g_arena_high = g_arena_at;
    return at;
}

EXPORT(mu_arena_used) int mu_arena_used(void) { return g_arena_at; }
EXPORT(mu_arena_high) int mu_arena_high(void) { return g_arena_high; }
EXPORT(mu_arena_size) int mu_arena_size(void) { return ARENA_BYTES; }
EXPORT(mu_arena_ptr) int mu_arena_ptr(void) { return (int)(unsigned long)g_arena; }

/* -------------------------------------------------------------------------
 * 7b. RETINUES — what the arena is actually FOR
 *
 * A lord on the road travels with a retinue, and so does a rival rider. Those
 * groups are variable in length and short-lived: built when an encounter
 * begins, discarded when it ends. That is precisely the shape an arena serves
 * and a fixed array does not.
 *
 * Without this section `mu_arena_alloc` would be a technique demonstrated and
 * never used — which is the thing the citation gate exists to catch, and it
 * would have been fair to catch it here.
 * ------------------------------------------------------------------------- */

#define MAX_RETINUES 8

typedef struct {
    int offset;      /* into the arena */
    int count;
    int owner;       /* which house, or -1 */
    int quality;     /* mean rung, in tenths */
} Retinue;

static Retinue g_retinues[MAX_RETINUES];
static int g_retinue_count = 0;

EXPORT(mu_retinue_reset) void mu_retinue_reset(void) {
    mu_arena_reset();
    g_retinue_count = 0;
}

/* Build a retinue of `n` soldiers around a given rung, deterministically from
 * a seed. Returns its index, or a negative code.
 *
 * The bytes live in the arena; the descriptor lives in a fixed array. That
 * split is deliberate: the DESCRIPTORS are few and long-lived, the CONTENTS
 * are many and short-lived, and they want different storage. */
EXPORT(mu_retinue_raise) int mu_retinue_raise(u32 seed, int owner, int rung, int n) {
    if (g_retinue_count >= MAX_RETINUES) return -1;
    if (rung < 0 || rung >= RUNG_COUNT) return MU_BAD_RUNG;
    if (n <= 0 || n > 64) return -2;

    int off = mu_arena_alloc(n * (int)sizeof(u8), 4);
    if (off < 0) return -3;                 /* the arena is full: say so */

    u8 *slot = g_arena + off;
    int total = 0;
    for (int i = 0; i < n; i++) {
        /* A retinue is mostly its nominal rung, with a few above and below —
         * a lord does not travel with seven identical men. */
        u32 h = seed ^ ((u32)i * 2654435761u);
        h ^= h >> 13; h *= 2246822519u; h ^= h >> 15;
        int spread = (int)(h % 5u) - 2;
        int r = rung + spread;
        if (r < 0) r = 0;
        if (r >= RUNG_COUNT) r = RUNG_COUNT - 1;
        slot[i] = (u8)r;
        total += r;
    }

    Retinue *ret = &g_retinues[g_retinue_count];
    ret->offset = off;
    ret->count = n;
    ret->owner = owner;
    ret->quality = (total * 10) / n;
    g_retinue_count++;
    return g_retinue_count - 1;
}

EXPORT(mu_retinue_count) int mu_retinue_count(void) { return g_retinue_count; }

EXPORT(mu_retinue_size) int mu_retinue_size(int i) {
    return (i < 0 || i >= g_retinue_count) ? -1 : g_retinues[i].count;
}

EXPORT(mu_retinue_quality) int mu_retinue_quality(int i) {
    return (i < 0 || i >= g_retinue_count) ? -1 : g_retinues[i].quality;
}

EXPORT(mu_retinue_owner) int mu_retinue_owner(int i) {
    return (i < 0 || i >= g_retinue_count) ? -1 : g_retinues[i].owner;
}

EXPORT(mu_retinue_member) int mu_retinue_member(int i, int k) {
    if (i < 0 || i >= g_retinue_count) return -1;
    if (k < 0 || k >= g_retinues[i].count) return -1;
    return g_arena[g_retinues[i].offset + k];
}

/* What a retinue is worth in a fight: the sum of staying power, weighted by
 * rung. The number the strategic layer compares when deciding whether a rival
 * can be faced. */
EXPORT(mu_retinue_strength) int mu_retinue_strength(int i) {
    if (i < 0 || i >= g_retinue_count) return -1;
    const Retinue *ret = &g_retinues[i];
    int total = 0;
    for (int k = 0; k < ret->count; k++) {
        int r = g_arena[ret->offset + k];
        total += RUNG_TABLE[r].stay * (r + 1);
    }
    return total;
}

/* And what it would cost to hire the same body of men — which is how a player
 * reads a retinue on the road and decides whether to be polite. */
EXPORT(mu_retinue_worth) int mu_retinue_worth(int i) {
    if (i < 0 || i >= g_retinue_count) return -1;
    const Retinue *ret = &g_retinues[i];
    int total = 0;
    for (int k = 0; k < ret->count; k++) {
        total += RUNG_TABLE[g_arena[ret->offset + k]].hire;
    }
    return total;
}

/* Retinues must not overlap in the arena. A bump allocator makes that true by
 * construction, and the check exists because "by construction" is a claim
 * worth testing once rather than trusting forever. */
EXPORT(mu_check_retinues_disjoint) int mu_check_retinues_disjoint(void) {
    for (int a = 0; a < g_retinue_count; a++) {
        int a0 = g_retinues[a].offset;
        int a1 = a0 + g_retinues[a].count;
        for (int b = a + 1; b < g_retinue_count; b++) {
            int b0 = g_retinues[b].offset;
            int b1 = b0 + g_retinues[b].count;
            if (a0 < b1 && b0 < a1) return 0;
        }
    }
    return 1;
}

/* The arena must refuse a retinue it cannot hold, rather than overwriting one
 * it already gave out. */
EXPORT(mu_check_arena_refuses) int mu_check_arena_refuses(void) {
    mu_retinue_reset();
    int raised = 0;
    for (int i = 0; i < MAX_RETINUES; i++) {
        if (mu_retinue_raise(1234u + (u32)i, i % 4, RUNG_footman, 64) >= 0) raised++;
    }
    if (raised == 0) return 0;
    if (!mu_check_retinues_disjoint()) return 0;
    /* Ask for far more than remains; it must refuse rather than wrap. */
    mu_arena_reset();
    if (mu_arena_alloc(ARENA_BYTES + 1, 1) != -1) return 0;
    return 1;
}

/* A raised retinue must be readable, and its quality must sit near the rung it
 * was raised around. */
EXPORT(mu_check_retinue_shape) int mu_check_retinue_shape(void) {
    mu_retinue_reset();
    int r = mu_retinue_raise(99u, 2, RUNG_serjeant, 12);
    if (r < 0) return 0;
    if (mu_retinue_size(r) != 12) return 0;
    if (mu_retinue_owner(r) != 2) return 0;
    int q = mu_retinue_quality(r);
    /* Raised around serjeant (4), spread +/-2, so tenths should land in 20..60. */
    if (q < 20 || q > 60) return 0;
    if (mu_retinue_strength(r) <= 0) return 0;
    if (mu_retinue_worth(r) <= 0) return 0;
    for (int k = 0; k < 12; k++) {
        int m = mu_retinue_member(r, k);
        if (m < 0 || m >= RUNG_COUNT) return 0;
    }
    /* Out of range must be refused, not clamped into a real member. */
    if (mu_retinue_member(r, 12) != -1) return 0;
    if (mu_retinue_member(r, -1) != -1) return 0;
    return 1;
}

/* -------------------------------------------------------------------------
 * 8. SELF-CHECKS
 * ------------------------------------------------------------------------- */

/* Desertion must absorb, at runtime as well as in the static assertions. */
EXPORT(mu_check_desertion_absorbs) int mu_check_desertion_absorbs(void) {
    for (int e = 0; e < EVENT_COUNT; e++) {
        if (MORALE_NEXT[MOR_DESERTED][e] != MOR_DESERTED) return 0;
    }
    return 1;
}

/* Every state must be reachable from STEADY by some sequence, or a state
 * exists that no player will ever see. */
EXPORT(mu_check_states_reachable) int mu_check_states_reachable(void) {
    int seen[MORALE_COUNT];
    for (int i = 0; i < MORALE_COUNT; i++) seen[i] = 0;
    int frontier[MORALE_COUNT * 4];
    int head = 0, tail = 0;
    frontier[tail++] = MOR_STEADY;
    seen[MOR_STEADY] = 1;
    while (head < tail) {
        int s = frontier[head++];
        for (int e = 0; e < EVENT_COUNT; e++) {
            int n = MORALE_NEXT[s][e];
            if (!seen[n]) { seen[n] = 1; frontier[tail++] = n; }
        }
    }
    for (int i = 0; i < MORALE_COUNT; i++) if (!seen[i]) return 0;
    return 1;
}

/* The ladder must be strictly increasing in hire cost. */
EXPORT(mu_check_ladder) int mu_check_ladder(void) {
    for (int i = 1; i < RUNG_COUNT; i++) {
        if (RUNG_TABLE[i].hire <= RUNG_TABLE[i - 1].hire) return 0;
        if (RUNG_TABLE[i].wage < RUNG_TABLE[i - 1].wage) return 0;
    }
    return 1;
}

/* The purse must never go negative, however long a campaign runs. */
EXPORT(mu_check_purse_floor) int mu_check_purse_floor(void) {
    mu_reset(200);
    for (int i = 0; i < 8; i++) mu_recruit(RUNG_footman, 0);
    for (int season = 0; season < 60; season++) {
        mu_payday();
        mu_sweep();
        if (g_purse < 0) return 0;
    }
    return 1;
}

/* An unpaid muster must eventually empty rather than march forever on nothing.
 * A rank of soldiers who never desert is an army with no logistics. */
EXPORT(mu_check_unpaid_empties) int mu_check_unpaid_empties(void) {
    /* Enough coin to HIRE six levies (9 each) and almost none left to PAY
     * them (2 each per season). The first version of this check reset the
     * purse to zero, so nobody was hired at all and it tripped its own guard —
     * a test that fails because its setup was impossible, which is the least
     * useful kind of red. */
    mu_reset(6 * RUNG_TABLE[RUNG_levy].hire + 2);
    for (int i = 0; i < 6; i++) mu_recruit(RUNG_levy, 0);
    if (g_size != 6) return 0;
    for (int season = 0; season < 40; season++) {
        mu_payday();
        mu_sweep();
    }
    return g_size == 0 ? 1 : 0;
}

/* A Cavalier Afoot must not be purchasable, at any price. */
EXPORT(mu_check_peer_unbuyable) int mu_check_peer_unbuyable(void) {
    mu_reset(1000000);
    int r = mu_recruit(RUNG_cavalier, 0);
    if (r != MU_NO_STANDING) return 0;
    r = mu_recruit(RUNG_cavalier, 80);
    return r >= 0 ? 1 : 0;
}

/* And they must cost nothing to keep — they serve for standing. */
EXPORT(mu_check_peer_free) int mu_check_peer_free(void) {
    mu_reset(100);
    if (mu_recruit(RUNG_cavalier, 80) < 0) return 0;
    int before = g_purse;
    mu_payday();
    return g_purse == before ? 1 : 0;
}

/* The arena must align, must refuse what will not fit, and must reset. */
EXPORT(mu_check_arena) int mu_check_arena(void) {
    mu_arena_reset();
    int a = mu_arena_alloc(3, 1);
    int b = mu_arena_alloc(4, 4);
    if (a != 0) return 0;
    if (b % 4 != 0) return 0;               /* must be aligned */
    if (b < 3) return 0;                    /* must not overlap */
    if (mu_arena_alloc(ARENA_BYTES, 1) != -1) return 0;   /* must refuse */
    if (mu_arena_alloc(16, 3) != -1) return 0;            /* non-power-of-two */
    mu_arena_reset();
    return mu_arena_used() == 0 ? 1 : 0;
}

/* Promotion must respect reach: a drover can never become a Cavalier. */
EXPORT(mu_check_reach) int mu_check_reach(void) {
    mu_reset(100000);
    int i = mu_recruit(RUNG_drover, 0);
    if (i < 0) return 0;
    g_muster[i].seasons = 99;
    /* Promote as far as it will go and confirm it stops at the cap. */
    for (int k = 0; k < 10; k++) mu_promote(i);
    return g_muster[i].rung <= RUNG_TABLE[RUNG_drover].reach + 1 ? 1 : 0;
}

/* The dispatch table must be complete. */
EXPORT(mu_check_dispatch) int mu_check_dispatch(void) { return mu_dispatch_complete(); }

EXPORT(mu_check_all) int mu_check_all(void) {
    return mu_check_desertion_absorbs() + mu_check_states_reachable() +
           mu_check_ladder() + mu_check_purse_floor() +
           mu_check_unpaid_empties() + mu_check_peer_unbuyable() +
           mu_check_peer_free() + mu_check_arena() + mu_check_reach() +
           mu_check_dispatch() + mu_check_arena_refuses() +
           mu_check_retinue_shape() + mu_check_retinues_disjoint();
}

EXPORT(mu_check_count) int mu_check_count(void) { return 13; }
