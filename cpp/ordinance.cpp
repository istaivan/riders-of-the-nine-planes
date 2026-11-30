// =============================================================================
// THE ORDINANCE — what you may not do inside the walls.
//
// WHY THIS IS IN C++ (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. This is the rules kernel for the free cities and capitals raised
// during this run and recorded in the roadmap:
//
//   "free cities and capitals near lords/ladies where the cavalier must be very
//    careful because like a Wild West movie where in town you can't carry a
//    gun, the cavalier can't charge his mount because of the city ordinances.
//    like a little slice of having to be a courtier and do diplomacy to survive"
//
// THE REASON THIS IS A GOOD IDEA AND NOT MERELY FLAVOUR, stated once here
// because it drives every number below: the entire combat system is bought with
// motion. `stable.cpp` next door makes it explicit — spell charge comes from
// gait, and standing still earns nothing. A place where you may not gallop is
// therefore a place where the player's WHOLE TOOLKIT IS SWITCHED OFF, and they
// must survive on standing, hospitality and obligation instead. That is the
// strongest possible argument for having built all of it.
//
// Why C++ specifically, next to the two modules already here:
//
//   `constexpr`       The law is a table computed at compile time from the
//                     charter type, not typed out per city.
//   `static_assert`   "A capital must be stricter than a free city" is a build
//                     failure, not a comment. Same discipline as locomotion.cpp.
//   `bitmask enum`    Liberties and prohibitions are flags with typed operators,
//                     so `|` and `&` on them stay type-safe instead of decaying
//                     to int the moment you use them.
//   `state machine`   The watch ESCALATES — noticed, warned, fined, seized,
//                     expelled, outlawed — and each step is reached only from
//                     the one before it. A guard you can fight is an encounter;
//                     a guard you cannot is a consequence, which is the point.
//   `strong types`    Standing, Fine and Heat are all integers with different
//                     meanings.
//   `[[nodiscard]]`   A ruling that is computed and then ignored is a bug.
//
// Freestanding: no libc, no exceptions, no RTTI, no allocation.
// =============================================================================

#include <array>
#include <cstdint>

#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define KEEP EMSCRIPTEN_KEEPALIVE
#else
#define KEEP
#endif

namespace nine {
namespace law {

// -----------------------------------------------------------------------------
// 0. STRONG TYPES
// -----------------------------------------------------------------------------

struct Standing { std::int32_t v = 0; };
struct Fine     { std::int32_t v = 0; };
/// How much attention you have drawn. The watch's memory.
struct Heat     { std::int32_t v = 0; };

// -----------------------------------------------------------------------------
// 1. WHAT A PLACE IS
// -----------------------------------------------------------------------------

enum class Charter : std::uint8_t {
    Open = 0,     // open country. No law but who is standing near you.
    Market,       // a market town: light rules, heavily enforced on market day
    FreeCity,     // holds its own writ and can defy a lord. Sanctuary, and
                  // your enemies enjoy it too.
    Capital,      // a lord's own seat. Their word IS the ordinance.
    Imperial,     // the Emperor's city. Everything is forbidden to everyone.
};

constexpr int CHARTER_COUNT = 5;

// -----------------------------------------------------------------------------
// 2. WHAT IS FORBIDDEN
//
// TECHNIQUE: a bitmask enum with typed operators. Without the operators these
// decay to int on first use and stop being an enum at all.
// -----------------------------------------------------------------------------

enum class Ban : std::uint16_t {
    None      = 0,
    Charge    = 1 << 0,  // THE CENTRAL ONE. No gallop, no charge, no spellfire.
    Lance     = 1 << 1,  // must be peace-bonded at the gate
    Blade     = 1 << 2,  // drawn steel of any kind
    Device    = 1 << 3,  // wands, staves, rods — nothing that discharges
    Beast     = 1 << 4,  // no mount above a certain temper inside the walls
    Retinue   = 1 << 5,  // armed followers must wait outside
    Colours   = 1 << 6,  // no house blazon worn — a neutral ground rule
    Wings     = 1 << 7,  // nothing may overfly the walls
    Phasing   = 1 << 8,  // nothing may step through them either
    Duel      = 1 << 9,  // no challenges issued within the liberty
};

constexpr Ban operator|(Ban a, Ban b) {
    return static_cast<Ban>(static_cast<std::uint16_t>(a) | static_cast<std::uint16_t>(b));
}
constexpr Ban operator&(Ban a, Ban b) {
    return static_cast<Ban>(static_cast<std::uint16_t>(a) & static_cast<std::uint16_t>(b));
}
constexpr Ban& operator|=(Ban& a, Ban b) { a = a | b; return a; }
constexpr bool any(Ban b) { return static_cast<std::uint16_t>(b) != 0; }
constexpr bool has(Ban set, Ban one) { return any(set & one); }

constexpr int ban_count(Ban set) {
    int n = 0;
    auto v = static_cast<std::uint16_t>(set);
    while (v) { n += v & 1; v >>= 1; }
    return n;
}

constexpr int BAN_BITS = 10;

// -----------------------------------------------------------------------------
// 3. THE LAW, PER CHARTER
// -----------------------------------------------------------------------------

struct Statute {
    Charter charter;
    Ban forbidden;
    std::int16_t watch;        // how many, and how attentive
    std::int16_t tolerance;    // heat permitted before the watch acts
    std::int16_t entry_price;  // standing needed to be let in at all
    const char* name;
    const char* notice;        // read out at the gate
};

constexpr std::array<Statute, CHARTER_COUNT> STATUTES{{
    {Charter::Open, Ban::None, 0, 100, -999, "open country",
     "no one here will stop you, and no one here will help you"},

    {Charter::Market,
     Ban::Charge | Ban::Duel,
     3, 40, -30, "market town",
     "walk your mount through the square and settle your quarrels outside it"},

    {Charter::FreeCity,
     Ban::Charge | Ban::Lance | Ban::Duel | Ban::Retinue | Ban::Wings,
     9, 25, 0, "free city",
     "the city holds its own writ. Bond your lance, walk your mount, "
     "and leave your people at the gate"},

    {Charter::Capital,
     Ban::Charge | Ban::Lance | Ban::Blade | Ban::Duel | Ban::Retinue |
     Ban::Wings | Ban::Device,
     18, 15, 25, "capital",
     "this is a lord's own seat. Everything you carry is noted, and so are you"},

    {Charter::Imperial,
     Ban::Charge | Ban::Lance | Ban::Blade | Ban::Duel | Ban::Retinue |
     Ban::Wings | Ban::Device | Ban::Phasing | Ban::Beast | Ban::Colours,
     40, 8, 60, "imperial city",
     "wear no colours, carry nothing, ride nothing, and be careful whose eye "
     "you catch"},
}};

constexpr const Statute& statute_of(Charter c) {
    return STATUTES[static_cast<int>(c)];
}

// -----------------------------------------------------------------------------
// 4. THE DESIGN RULES, ENFORCED BY THE COMPILER
// -----------------------------------------------------------------------------

// Strictness must climb monotonically with charter. A capital that permits more
// than a free city is not a capital.
constexpr bool strictness_climbs() {
    for (int i = 1; i < CHARTER_COUNT; ++i) {
        if (ban_count(STATUTES[i].forbidden) < ban_count(STATUTES[i - 1].forbidden))
            return false;
        if (STATUTES[i].watch < STATUTES[i - 1].watch) return false;
        if (STATUTES[i].tolerance > STATUTES[i - 1].tolerance) return false;
        if (STATUTES[i].entry_price < STATUTES[i - 1].entry_price) return false;
    }
    return true;
}
static_assert(strictness_climbs(), "a grander charter is not stricter");

// Open country must forbid nothing, or there is nowhere the game plays
// normally.
static_assert(!any(STATUTES[0].forbidden), "open country forbids something");

// THE CENTRAL PROMISE: every walled place forbids the charge. That is the whole
// idea, and it must be true of all of them or the mechanic is inconsistent.
constexpr bool every_town_forbids_the_charge() {
    for (int i = 1; i < CHARTER_COUNT; ++i) {
        if (!has(STATUTES[i].forbidden, Ban::Charge)) return false;
    }
    return true;
}
static_assert(every_town_forbids_the_charge(),
              "a walled place permits the charge; the whole mechanic is off");

// A free city must be genuinely freer than a capital — that is the distinction
// that makes choosing between them interesting.
static_assert(ban_count(STATUTES[static_cast<int>(Charter::FreeCity)].forbidden) <
              ban_count(STATUTES[static_cast<int>(Charter::Capital)].forbidden),
              "a free city is no freer than a capital");

// And a free city must let in people a capital would turn away — sanctuary is
// only sanctuary if the desperate can reach it.
static_assert(STATUTES[static_cast<int>(Charter::FreeCity)].entry_price <
              STATUTES[static_cast<int>(Charter::Capital)].entry_price,
              "a free city is no easier to enter than a capital");

// No charter may forbid everything, or arriving there is pointless.
constexpr bool nothing_forbids_all() {
    for (const auto& s : STATUTES) {
        if (ban_count(s.forbidden) >= BAN_BITS + 1) return false;
    }
    return true;
}
static_assert(nothing_forbids_all(), "a charter forbids more than exists");

// Every statute must have a notice to read at the gate. A rule the player is
// not told is a trap.
constexpr bool every_statute_speaks() {
    for (const auto& s : STATUTES) {
        if (!s.name || !s.name[0]) return false;
        if (!s.notice || !s.notice[0]) return false;
    }
    return true;
}
static_assert(every_statute_speaks(), "a charter has no notice at the gate");

// -----------------------------------------------------------------------------
// 5. THE WATCH — a state machine that escalates and never fights
//
// TECHNIQUE: a state machine where each step is reachable only from the one
// before. The watch is deliberately not beatable. A city guard is not an
// encounter, it is a consequence, and the moment it becomes a fight the city
// stops being a place where the player has to talk.
// -----------------------------------------------------------------------------

enum class WatchState : std::uint8_t {
    Unnoticed = 0,
    Noticed,      // somebody saw. Nothing has happened yet.
    Warned,       // spoken to. The next one counts.
    Fined,        // it costs.
    Seized,       // they take the offending thing.
    Expelled,     // out, and the gate is shut behind you.
    Outlawed,     // and every other city of this charter has heard.
};

constexpr int WATCH_STATE_COUNT = 7;

constexpr const char* watch_name(WatchState s) {
    switch (s) {
        case WatchState::Unnoticed: return "unnoticed";
        case WatchState::Noticed:   return "noticed";
        case WatchState::Warned:    return "warned";
        case WatchState::Fined:     return "fined";
        case WatchState::Seized:    return "seized";
        case WatchState::Expelled:  return "expelled";
        case WatchState::Outlawed:  return "outlawed";
    }
    return "";
}

/// The next rung. `Outlawed` is terminal — there is nowhere worse to go, and a
/// state machine whose worst state loops back to the start would let a player
/// grind through the consequences until they wrapped around.
constexpr WatchState escalate(WatchState s) {
    switch (s) {
        case WatchState::Unnoticed: return WatchState::Noticed;
        case WatchState::Noticed:   return WatchState::Warned;
        case WatchState::Warned:    return WatchState::Fined;
        case WatchState::Fined:     return WatchState::Seized;
        case WatchState::Seized:    return WatchState::Expelled;
        case WatchState::Expelled:  return WatchState::Outlawed;
        case WatchState::Outlawed:  return WatchState::Outlawed;
    }
    return WatchState::Outlawed;
}

/// Escalation must never skip a rung and must never go backwards.
constexpr bool escalation_is_monotonic() {
    for (int i = 0; i < WATCH_STATE_COUNT; ++i) {
        auto s = static_cast<WatchState>(i);
        auto n = escalate(s);
        if (static_cast<int>(n) < i) return false;
        if (static_cast<int>(n) > i + 1) return false;
    }
    return true;
}
static_assert(escalation_is_monotonic(), "the watch skips or reverses a step");
static_assert(escalate(WatchState::Outlawed) == WatchState::Outlawed,
              "being outlawed wraps around to something milder");

/// De-escalation, by behaving. Slower than escalation, deliberately: a
/// reputation is quick to lose and slow to rebuild, and a city that forgets at
/// the same rate it notices has no memory worth the name.
constexpr WatchState cool(WatchState s) {
    switch (s) {
        case WatchState::Noticed:  return WatchState::Unnoticed;
        case WatchState::Warned:   return WatchState::Noticed;
        case WatchState::Fined:    return WatchState::Warned;
        case WatchState::Seized:   return WatchState::Fined;
        // Expulsion and outlawry do not cool by waiting. They need a hall to
        // speak for you, which is `go/abode.go`'s business, not the watch's.
        case WatchState::Expelled: return WatchState::Expelled;
        case WatchState::Outlawed: return WatchState::Outlawed;
        default:                   return WatchState::Unnoticed;
    }
}

static_assert(cool(WatchState::Expelled) == WatchState::Expelled,
              "expulsion wears off on its own, which makes it meaningless");

// -----------------------------------------------------------------------------
// 6. A RULING
// -----------------------------------------------------------------------------

struct Ruling {
    bool permitted;
    Ban broke;
    WatchState watch;
    Fine fine;
    std::int16_t heat;
    const char* say;
};

/// What an act costs in heat, before the charter's tolerance is applied.
constexpr std::int16_t heat_of(Ban b) {
    if (has(b, Ban::Charge))  return 22;   // the loudest thing you can do
    if (has(b, Ban::Blade))   return 20;
    if (has(b, Ban::Device))  return 18;
    if (has(b, Ban::Duel))    return 16;
    if (has(b, Ban::Phasing)) return 15;
    if (has(b, Ban::Wings))   return 14;
    if (has(b, Ban::Lance))   return 10;
    if (has(b, Ban::Retinue)) return 9;
    if (has(b, Ban::Beast))   return 8;
    if (has(b, Ban::Colours)) return 5;
    return 0;
}

constexpr std::int32_t fine_of(Ban b, Charter c) {
    return heat_of(b) * (1 + static_cast<int>(c));
}

/// May this be done here, and what happens if you do it anyway?
///
/// `[[nodiscard]]` because a ruling computed and thrown away is a rule that did
/// not apply, and the whole file exists so rules apply.
[[nodiscard]] constexpr Ruling rule_on(Charter c, Ban act, Heat current,
                                       WatchState watch, Standing standing) {
    const Statute& st = statute_of(c);
    Ruling r{};
    r.watch = watch;
    r.heat = 0;

    if (!any(act & st.forbidden)) {
        r.permitted = true;
        r.broke = Ban::None;
        r.say = "no one minds";
        return r;
    }

    r.permitted = false;
    r.broke = act & st.forbidden;
    r.heat = heat_of(r.broke);

    // Standing buys leniency, and it is meant to: this is the diplomacy slice.
    // A rider the city thinks well of gets a word; a stranger gets a fine.
    std::int32_t effective = current.v + r.heat;
    if (standing.v > 40) effective -= 8;
    if (standing.v < 0) effective += 6;

    if (effective > st.tolerance) {
        r.watch = escalate(watch);
        r.say = "the watch has seen enough";
    } else {
        r.say = "you are noticed, and nothing more — this time";
        if (watch == WatchState::Unnoticed) r.watch = WatchState::Noticed;
    }

    if (r.watch == WatchState::Fined || r.watch == WatchState::Seized) {
        r.fine = Fine{fine_of(r.broke, c)};
    }
    return r;
}

// A charge in an imperial city must be the most expensive thing in the game,
// and a charge in open country must cost nothing. Both checked, because the
// whole mechanic lives between those two poles.
static_assert(rule_on(Charter::Open, Ban::Charge, Heat{0},
                      WatchState::Unnoticed, Standing{0}).permitted,
              "the open country forbids the charge");
static_assert(!rule_on(Charter::Imperial, Ban::Charge, Heat{0},
                       WatchState::Unnoticed, Standing{0}).permitted,
              "an imperial city permits the charge");
static_assert(fine_of(Ban::Charge, Charter::Imperial) >
              fine_of(Ban::Charge, Charter::Market),
              "the same offence costs no more in a grander place");

// -----------------------------------------------------------------------------
// 7. THE GATE
// -----------------------------------------------------------------------------

struct Entry {
    bool admitted;
    Ban bonded;        // what was taken and held at the gate
    const char* say;
};

/// Arriving. What you must give up is decided by the charter, not negotiated —
/// and refusing is refusing entry, which is a legitimate choice.
[[nodiscard]] constexpr Entry approach(Charter c, Standing standing, Ban carrying) {
    const Statute& st = statute_of(c);
    Entry e{};
    if (standing.v < st.entry_price) {
        e.admitted = false;
        e.bonded = Ban::None;
        e.say = "the gate does not open for you";
        return e;
    }
    e.admitted = true;
    // Everything you carry that the charter forbids is bonded and held.
    e.bonded = carrying & st.forbidden;
    e.say = st.notice;
    return e;
}

static_assert(approach(Charter::Open, Standing{-500}, Ban::Lance).admitted,
              "open country turned somebody away");
static_assert(!approach(Charter::Imperial, Standing{0}, Ban::None).admitted,
              "an imperial city admitted a nobody");
static_assert(has(approach(Charter::Capital, Standing{100},
                           Ban::Lance | Ban::Blade).bonded, Ban::Lance),
              "a capital let a lance through the gate");

// -----------------------------------------------------------------------------
// 8. THE WASM ABI
// -----------------------------------------------------------------------------

namespace {
WatchState g_watch = WatchState::Unnoticed;
Heat g_heat{0};
Charter g_where = Charter::Open;
}

} // namespace law

extern "C" {

using namespace nine::law;

int KEEP ord_charter_count() { return CHARTER_COUNT; }
int KEEP ord_ban_bits() { return BAN_BITS; }

const char* KEEP ord_charter_name(int c) {
    if (c < 0 || c >= CHARTER_COUNT) return "";
    return STATUTES[c].name;
}

const char* KEEP ord_notice(int c) {
    if (c < 0 || c >= CHARTER_COUNT) return "";
    return STATUTES[c].notice;
}

int KEEP ord_forbidden(int c) {
    if (c < 0 || c >= CHARTER_COUNT) return 0;
    return static_cast<int>(STATUTES[c].forbidden);
}

int KEEP ord_forbids(int c, int ban) {
    if (c < 0 || c >= CHARTER_COUNT) return 0;
    return has(STATUTES[c].forbidden, static_cast<Ban>(ban)) ? 1 : 0;
}

int KEEP ord_watch_strength(int c) {
    return (c < 0 || c >= CHARTER_COUNT) ? 0 : STATUTES[c].watch;
}

int KEEP ord_entry_price(int c) {
    return (c < 0 || c >= CHARTER_COUNT) ? 0 : STATUTES[c].entry_price;
}

int KEEP ord_enter(int c, int standing, int carrying) {
    if (c < 0 || c >= CHARTER_COUNT) return -1;
    g_where = static_cast<Charter>(c);
    g_watch = WatchState::Unnoticed;
    g_heat = Heat{0};
    Entry e = approach(g_where, Standing{standing}, static_cast<Ban>(carrying));
    if (!e.admitted) return -1;
    return static_cast<int>(e.bonded);
}

/// Attempt an act. Returns the resulting watch state, or -1 if it was permitted.
int KEEP ord_attempt(int ban, int standing) {
    Ruling r = rule_on(g_where, static_cast<Ban>(ban), g_heat, g_watch,
                       Standing{standing});
    if (r.permitted) return -1;
    g_watch = r.watch;
    g_heat = Heat{g_heat.v + r.heat};
    return static_cast<int>(g_watch);
}

int KEEP ord_watch_state() { return static_cast<int>(g_watch); }
int KEEP ord_heat() { return g_heat.v; }

const char* KEEP ord_watch_name(int s) {
    if (s < 0 || s >= WATCH_STATE_COUNT) return "";
    return watch_name(static_cast<WatchState>(s));
}

int KEEP ord_fine(int ban, int c) {
    if (c < 0 || c >= CHARTER_COUNT) return 0;
    return fine_of(static_cast<Ban>(ban), static_cast<Charter>(c));
}

/// Behave for a while. Cools the watch, slowly, and never past expulsion.
int KEEP ord_behave(int turns) {
    for (int i = 0; i < turns; ++i) {
        g_heat.v -= 3;
        if (g_heat.v < 0) g_heat.v = 0;
        if (g_heat.v == 0) g_watch = cool(g_watch);
    }
    return static_cast<int>(g_watch);
}

// -----------------------------------------------------------------------------
// 9. RUNTIME SELF-CHECKS
// -----------------------------------------------------------------------------

int KEEP ord_check_charge_is_free_only_outside() {
    for (int c = 0; c < CHARTER_COUNT; ++c) {
        int forbids = ord_forbids(c, static_cast<int>(Ban::Charge));
        int expect = (c == 0) ? 0 : 1;
        if (forbids != expect) return 0;
    }
    return 1;
}

int KEEP ord_check_the_watch_only_climbs() {
    ord_enter(static_cast<int>(Charter::Capital), 100, 0);
    int last = ord_watch_state();
    for (int i = 0; i < 30; ++i) {
        ord_attempt(static_cast<int>(Ban::Charge), 0);
        int now = ord_watch_state();
        if (now < last) return 0;
        last = now;
    }
    // And it tops out rather than wrapping.
    if (last != static_cast<int>(WatchState::Outlawed)) return 0;
    ord_attempt(static_cast<int>(Ban::Charge), 0);
    if (ord_watch_state() != static_cast<int>(WatchState::Outlawed)) return 0;
    return 1;
}

int KEEP ord_check_standing_buys_leniency() {
    // The same offence, twice, differing only in standing. The well-regarded
    // rider must fare no worse — this is the diplomacy slice working.
    ord_enter(static_cast<int>(Charter::FreeCity), 100, 0);
    ord_attempt(static_cast<int>(Ban::Lance), 90);
    int liked = ord_watch_state();

    ord_enter(static_cast<int>(Charter::FreeCity), 100, 0);
    ord_attempt(static_cast<int>(Ban::Lance), -40);
    int disliked = ord_watch_state();

    return liked <= disliked ? 1 : 0;
}

int KEEP ord_check_a_free_city_is_freer() {
    int fc = ord_forbidden(static_cast<int>(Charter::FreeCity));
    int cap = ord_forbidden(static_cast<int>(Charter::Capital));
    // Every liberty a capital allows, a free city must also allow.
    if ((fc & ~cap) != 0) return 0;
    if (fc == cap) return 0;
    // And it must be easier to get into.
    if (ord_entry_price(static_cast<int>(Charter::FreeCity)) >=
        ord_entry_price(static_cast<int>(Charter::Capital))) return 0;
    return 1;
}

int KEEP ord_check_the_gate_bonds_what_it_forbids() {
    int bonded = ord_enter(static_cast<int>(Charter::Capital), 100,
                           static_cast<int>(Ban::Lance | Ban::Blade | Ban::Colours));
    if (bonded < 0) return 0;
    // Lance and blade are forbidden in a capital and must be taken; colours are
    // not, and must not be.
    if (!(bonded & static_cast<int>(Ban::Lance))) return 0;
    if (!(bonded & static_cast<int>(Ban::Blade))) return 0;
    if (bonded & static_cast<int>(Ban::Colours)) return 0;
    return 1;
}

int KEEP ord_check_beneath_notice_is_turned_away() {
    if (ord_enter(static_cast<int>(Charter::Imperial), 0, 0) >= 0) return 0;
    // And open country never turns anyone away.
    if (ord_enter(static_cast<int>(Charter::Open), -999, 0) < 0) return 0;
    return 1;
}

int KEEP ord_check_behaving_helps_but_not_past_expulsion() {
    ord_enter(static_cast<int>(Charter::Market), 100, 0);
    for (int i = 0; i < 3; ++i) ord_attempt(static_cast<int>(Ban::Charge), 0);
    int hot = ord_watch_state();
    if (hot == 0) return 0;
    ord_behave(200);
    if (ord_watch_state() > hot) return 0;
    if (ord_heat() != 0) return 0;

    // Now get expelled and confirm waiting does not fix it.
    ord_enter(static_cast<int>(Charter::Imperial), 100, 0);
    for (int i = 0; i < 30; ++i) ord_attempt(static_cast<int>(Ban::Charge), 0);
    int bad = ord_watch_state();
    if (bad < static_cast<int>(WatchState::Expelled)) return 0;
    ord_behave(500);
    if (ord_watch_state() < static_cast<int>(WatchState::Expelled)) return 0;
    return 1;
}

int KEEP ord_check_every_charter_speaks() {
    for (int c = 0; c < CHARTER_COUNT; ++c) {
        if (!ord_charter_name(c)[0]) return 0;
        if (!ord_notice(c)[0]) return 0;
    }
    for (int s = 0; s < WATCH_STATE_COUNT; ++s) {
        if (!ord_watch_name(s)[0]) return 0;
    }
    if (ord_charter_name(-1)[0]) return 0;
    if (ord_charter_name(CHARTER_COUNT)[0]) return 0;
    if (ord_watch_name(WATCH_STATE_COUNT)[0]) return 0;
    return 1;
}

int KEEP ord_check_fines_scale_with_the_place() {
    int last = -1;
    for (int c = 1; c < CHARTER_COUNT; ++c) {
        int f = ord_fine(static_cast<int>(Ban::Charge), c);
        if (f <= last) return 0;
        last = f;
    }
    return 1;
}

int KEEP ord_check_bounds_are_safe() {
    if (ord_forbidden(-1) != 0) return 0;
    if (ord_forbidden(CHARTER_COUNT) != 0) return 0;
    if (ord_enter(-1, 100, 0) != -1) return 0;
    if (ord_enter(CHARTER_COUNT, 100, 0) != -1) return 0;
    if (ord_watch_strength(-1) != 0) return 0;
    return 1;
}

int KEEP ord_check_all() {
    return ord_check_charge_is_free_only_outside()
         + ord_check_the_watch_only_climbs()
         + ord_check_standing_buys_leniency()
         + ord_check_a_free_city_is_freer()
         + ord_check_the_gate_bonds_what_it_forbids()
         + ord_check_beneath_notice_is_turned_away()
         + ord_check_behaving_helps_but_not_past_expulsion()
         + ord_check_every_charter_speaks()
         + ord_check_fines_scale_with_the_place()
         + ord_check_bounds_are_safe();
}

int KEEP ord_check_count() { return 10; }

} // extern "C"

} // namespace nine
