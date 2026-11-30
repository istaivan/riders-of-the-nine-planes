// =============================================================================
// DISTRICTS — how far into the city your standing will carry you.
//
// WHY THIS IS IN C++ (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `ordinance.cpp` decides what you may DO inside the walls. This decides
// where you may BE, and it is the other half of the same idea.
//
// A city in this game is not a map you walk around; it is a series of thresholds
// you are or are not permitted past. That makes movement inside a city a
// STANDING problem rather than a pathfinding one — which is exactly the
// inversion the roadmap wanted when it asked for "a little slice of having to
// be a courtier and do diplomacy stuff to survive". Outside the walls,
// somewhere you cannot reach is somewhere with a mountain in the way. Inside
// them, it is somewhere that does not think much of you.
//
//   `constexpr`      The ward table and the reachability closure are both
//                    computed at compile time.
//   `static_assert`  The layout rules — the gate reaches everywhere reachable,
//                    the keep is never reachable from the gate directly — are
//                    build failures.
//   `templates`      One breadth-first walk over any adjacency, used three ways.
//   `enum class`     Ward and Threshold cannot be confused.
//   `[[nodiscard]]`  A permission that is computed and ignored is not a
//                    permission.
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
namespace city {

// -----------------------------------------------------------------------------
// 0. THE WARDS
// -----------------------------------------------------------------------------

enum class Ward : std::uint8_t {
    Gate = 0,     // everyone who is admitted at all is here
    Market,       // trade, and the only place a stranger is unremarkable
    Common,       // where people live
    Stables,      // where your mount is, and where you are not
    Temple,       // sanctuary; the one ward standing cannot close
    Guildhall,    // the Assay Office, the Cartulary, the offices
    HighStreet,   // where the houses keep their town seats
    Keep,         // the lord's own, and the only way to the presence
    Presence,     // where the Great Game is actually played
};

constexpr int WARD_COUNT = 9;

struct WardRule {
    Ward ward;
    std::int16_t threshold;   // standing needed to be let in
    bool sanctuary;           // may not be refused, and may not be fought in
    bool mount_allowed;       // may you bring the animal
    const char* name;
    const char* what;
};

constexpr std::array<WardRule, WARD_COUNT> WARDS{{
    {Ward::Gate,       -999, false, true,  "the gate",
     "carts, queues, and a clerk who has seen everything"},
    {Ward::Market,      -40, false, false, "the market",
     "the one place in the city where a stranger is unremarkable"},
    {Ward::Common,      -20, false, false, "the common wards",
     "washing lines, narrow lanes, and people who will remember your face"},
    {Ward::Stables,     -30, false, true,  "the stables",
     "where your mount goes, and where you are politely not needed"},
    {Ward::Temple,     -999, true,  false, "the temple precinct",
     "no one may be refused here, and no one may be taken from here"},
    {Ward::Guildhall,    10, false, false, "the guildhall",
     "the offices: the Assay, the Cartulary, the Chancery's clerks"},
    {Ward::HighStreet,   35, false, false, "the high street",
     "the houses keep their town seats here, and their doormen know the list"},
    {Ward::Keep,         65, false, false, "the keep",
     "walls within walls. You are counted in and counted out"},
    {Ward::Presence,     90, false, false, "the presence",
     "where the Great Game is played, by people who have never had to ride"},
}};

constexpr const WardRule& ward_rule(Ward w) { return WARDS[static_cast<int>(w)]; }

// -----------------------------------------------------------------------------
// 1. WHAT ADJOINS WHAT
// -----------------------------------------------------------------------------

using Adjacency = std::array<std::array<bool, WARD_COUNT>, WARD_COUNT>;

constexpr void join(Adjacency& a, Ward x, Ward y) {
    a[static_cast<int>(x)][static_cast<int>(y)] = true;
    a[static_cast<int>(y)][static_cast<int>(x)] = true;
}

constexpr Adjacency build_adjacency() {
    Adjacency a{};
    join(a, Ward::Gate, Ward::Market);
    join(a, Ward::Gate, Ward::Stables);
    join(a, Ward::Market, Ward::Common);
    join(a, Ward::Market, Ward::Guildhall);
    join(a, Ward::Common, Ward::Temple);
    // THE SANCTUARY DOOR, and the static_assert below is why it exists.
    //
    // The temple refuses nobody — but it was only reachable THROUGH the common
    // wards, which turn away anyone below -20 standing. So sanctuary was open
    // to everyone except the people who need it: a rider hunted badly enough to
    // run for a temple is, by definition, a rider whose standing is in ruins.
    // A right you cannot reach is not a right, and the compiler said so.
    //
    // Historically the answer is the same one: a sanctuary church has its own
    // door onto the street, deliberately, so that the pursued do not have to
    // pass anybody to use it.
    join(a, Ward::Gate, Ward::Temple);
    join(a, Ward::Common, Ward::Stables);
    join(a, Ward::Guildhall, Ward::HighStreet);
    join(a, Ward::Temple, Ward::HighStreet);
    join(a, Ward::HighStreet, Ward::Keep);
    join(a, Ward::Keep, Ward::Presence);
    return a;
}

constexpr Adjacency ADJ = build_adjacency();

constexpr bool adjoins(Ward x, Ward y) {
    return ADJ[static_cast<int>(x)][static_cast<int>(y)];
}

// -----------------------------------------------------------------------------
// 2. REACHABILITY UNDER A STANDING
//
// TECHNIQUE: templates. One breadth-first walk, parameterised on the predicate
// that decides whether a ward may be entered — used for standing, for
// sanctuary-only, and for the unconditional layout checks.
// -----------------------------------------------------------------------------

template <class Pred>
constexpr std::array<bool, WARD_COUNT> reachable_from(Ward start, Pred allowed) {
    std::array<bool, WARD_COUNT> seen{};
    if (!allowed(start)) return seen;
    seen[static_cast<int>(start)] = true;
    // Nine wards; nine passes is more than enough to close the walk, and a
    // fixed bound is what lets this run at compile time with no allocation.
    for (int pass = 0; pass < WARD_COUNT; ++pass) {
        for (int i = 0; i < WARD_COUNT; ++i) {
            if (!seen[i]) continue;
            for (int j = 0; j < WARD_COUNT; ++j) {
                if (seen[j]) continue;
                if (!ADJ[i][j]) continue;
                if (!allowed(static_cast<Ward>(j))) continue;
                seen[j] = true;
            }
        }
    }
    return seen;
}

constexpr std::array<bool, WARD_COUNT> reachable_at(std::int32_t standing) {
    return reachable_from(Ward::Gate, [standing](Ward w) {
        const WardRule& r = ward_rule(w);
        return r.sanctuary || standing >= r.threshold;
    });
}

constexpr int reach_count(std::int32_t standing) {
    auto s = reachable_at(standing);
    int n = 0;
    for (bool b : s) if (b) ++n;
    return n;
}

// -----------------------------------------------------------------------------
// 3. THE LAYOUT RULES, ENFORCED BY THE COMPILER
// -----------------------------------------------------------------------------

// Everything must be reachable by SOMEBODY, or a ward is scenery.
constexpr bool everywhere_is_reachable_by_someone() {
    auto s = reachable_at(999);
    for (bool b : s) if (!b) return false;
    return true;
}
static_assert(everywhere_is_reachable_by_someone(),
              "a ward exists that nobody can ever enter");

// STANDING MUST BE THE MOVEMENT SYSTEM. More standing must open strictly more
// of the city — if two very different standings reach the same wards, the whole
// mechanic is decorative.
constexpr bool standing_opens_the_city() {
    int last = 0;
    constexpr std::int32_t steps[] = {-100, -30, 0, 20, 40, 70, 95};
    for (std::int32_t s : steps) {
        int n = reach_count(s);
        if (n < last) return false;
        last = n;
    }
    return reach_count(95) > reach_count(-100);
}
static_assert(standing_opens_the_city(), "standing does not open the city");

// The presence must be genuinely hard to reach: not adjacent to the gate, and
// closed to a rider of ordinary standing.
static_assert(!adjoins(Ward::Gate, Ward::Presence),
              "you can walk from the gate straight into the presence");
static_assert(!adjoins(Ward::Gate, Ward::Keep),
              "the keep opens onto the gate");
static_assert(!reachable_at(0)[static_cast<int>(Ward::Presence)],
              "a nobody can reach the presence");
static_assert(reachable_at(95)[static_cast<int>(Ward::Presence)],
              "nobody can reach the presence");

// SANCTUARY IS ABSOLUTE. The temple must be reachable at ANY standing, however
// bad — that is the entire meaning of the word, and it is the thing a desperate
// player needs to be able to rely on.
constexpr bool sanctuary_is_always_open() {
    for (std::int32_t s : {-999, -100, -50, 0, 50, 999}) {
        if (!reachable_at(s)[static_cast<int>(Ward::Temple)]) return false;
    }
    return true;
}
static_assert(sanctuary_is_always_open(), "sanctuary can be closed");

// And a mount may not be taken everywhere, or the stables are pointless.
constexpr bool the_mount_stays_behind() {
    int allowed = 0;
    for (const auto& w : WARDS) if (w.mount_allowed) ++allowed;
    return allowed > 0 && allowed < WARD_COUNT;
}
static_assert(the_mount_stays_behind(), "a mount is welcome everywhere, or nowhere");

// Every ward must describe itself.
constexpr bool every_ward_speaks() {
    for (const auto& w : WARDS) {
        if (!w.name || !w.name[0]) return false;
        if (!w.what || !w.what[0]) return false;
    }
    return true;
}
static_assert(every_ward_speaks(), "a ward has no description");

// -----------------------------------------------------------------------------
// 4. PERMISSION
// -----------------------------------------------------------------------------

struct Leave {
    bool allowed;
    bool mount_must_stay;
    bool is_sanctuary;
    const char* say;
};

[[nodiscard]] constexpr Leave may_enter(Ward w, std::int32_t standing, bool mounted) {
    const WardRule& r = ward_rule(w);
    Leave l{};
    l.is_sanctuary = r.sanctuary;
    l.mount_must_stay = mounted && !r.mount_allowed;

    if (r.sanctuary) {
        l.allowed = true;
        l.say = "no one is refused here";
        return l;
    }
    if (standing < r.threshold) {
        l.allowed = false;
        l.say = "you are turned back, politely and completely";
        return l;
    }
    l.allowed = true;
    l.say = r.what;
    return l;
}

static_assert(may_enter(Ward::Temple, -999, false).allowed,
              "the temple refused someone");
static_assert(!may_enter(Ward::Presence, 0, false).allowed,
              "the presence admitted a nobody");
static_assert(may_enter(Ward::Guildhall, 50, true).mount_must_stay,
              "a mount was walked into the guildhall");


// -----------------------------------------------------------------------------
// 7. THE ROUTE
//
// Reachability answers "can I get there". The UI needs the other question —
// "how, and where do I stop" — because a city that simply refuses you without
// showing you how far you DID get teaches the player nothing about what their
// standing is worth.
// -----------------------------------------------------------------------------

struct Route {
    std::array<std::uint8_t, WARD_COUNT> step{};
    int length = 0;
    bool arrived = false;
    Ward blocked_at = Ward::Gate;   // the first ward that turned you back
};

/// Walk from the gate toward a ward, stopping where standing stops you.
///
/// Breadth-first over the same adjacency, tracking predecessors, so the route
/// returned is the SHORTEST one — a player told to go the long way round when a
/// short way exists will reasonably conclude the game is confused.
[[nodiscard]] constexpr Route route_to(Ward target, std::int32_t standing) {
    Route r{};
    std::array<int, WARD_COUNT> prev{};
    std::array<bool, WARD_COUNT> seen{};
    for (int i = 0; i < WARD_COUNT; ++i) prev[i] = -1;

    auto allowed = [standing](Ward w) {
        const WardRule& k = ward_rule(w);
        return k.sanctuary || standing >= k.threshold;
    };

    if (!allowed(Ward::Gate)) {
        r.blocked_at = Ward::Gate;
        return r;
    }
    seen[0] = true;

    // Fixed-bound relaxation, so this runs at compile time with no queue.
    for (int pass = 0; pass < WARD_COUNT; ++pass) {
        for (int i = 0; i < WARD_COUNT; ++i) {
            if (!seen[i]) continue;
            for (int j = 0; j < WARD_COUNT; ++j) {
                if (seen[j] || !ADJ[i][j]) continue;
                if (!allowed(static_cast<Ward>(j))) continue;
                seen[j] = true;
                prev[j] = i;
            }
        }
    }

    int t = static_cast<int>(target);
    if (!seen[t]) {
        // Report the furthest ward on the way that WAS reachable, so the player
        // learns where the wall actually is.
        r.arrived = false;
        r.blocked_at = target;
        int best = 0;
        for (int i = 0; i < WARD_COUNT; ++i) {
            if (seen[i] && ADJ[i][t]) { best = i; break; }
        }
        r.step[0] = static_cast<std::uint8_t>(best);
        r.length = 1;
        return r;
    }

    // Unwind, then reverse.
    std::array<std::uint8_t, WARD_COUNT> back{};
    int n = 0;
    for (int cur = t; cur != -1 && n < WARD_COUNT; cur = prev[cur]) {
        back[n++] = static_cast<std::uint8_t>(cur);
        if (cur == 0) break;
    }
    for (int i = 0; i < n; ++i) r.step[i] = back[n - 1 - i];
    r.length = n;
    r.arrived = true;
    return r;
}

// The route to the gate is the gate, and it is one step long.
static_assert(route_to(Ward::Gate, 0).arrived);
static_assert(route_to(Ward::Gate, 0).length == 1);
// Sanctuary is one step from the gate, for anybody, which is the whole point of
// the sanctuary door.
static_assert(route_to(Ward::Temple, -999).arrived);
static_assert(route_to(Ward::Temple, -999).length == 2);
// And the presence is a long way in.
static_assert(route_to(Ward::Presence, 200).arrived);
static_assert(route_to(Ward::Presence, 200).length >= 4);
static_assert(!route_to(Ward::Presence, 0).arrived);

// -----------------------------------------------------------------------------
// 5. THE WASM ABI
// -----------------------------------------------------------------------------

} // namespace city

extern "C" {

using namespace nine::city;

int KEEP dist_ward_count() { return WARD_COUNT; }

const char* KEEP dist_ward_name(int w) {
    if (w < 0 || w >= WARD_COUNT) return "";
    return WARDS[w].name;
}

const char* KEEP dist_ward_what(int w) {
    if (w < 0 || w >= WARD_COUNT) return "";
    return WARDS[w].what;
}

int KEEP dist_threshold(int w) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return WARDS[w].threshold;
}

int KEEP dist_is_sanctuary(int w) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return WARDS[w].sanctuary ? 1 : 0;
}

int KEEP dist_mount_allowed(int w) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return WARDS[w].mount_allowed ? 1 : 0;
}

int KEEP dist_adjoins(int a, int b) {
    if (a < 0 || a >= WARD_COUNT || b < 0 || b >= WARD_COUNT) return 0;
    return ADJ[a][b] ? 1 : 0;
}

int KEEP dist_may_enter(int w, int standing, int mounted) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return may_enter(static_cast<Ward>(w), standing, mounted != 0).allowed ? 1 : 0;
}

int KEEP dist_mount_must_stay(int w, int standing, int mounted) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return may_enter(static_cast<Ward>(w), standing, mounted != 0).mount_must_stay ? 1 : 0;
}

int KEEP dist_reachable(int w, int standing) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return reachable_at(standing)[w] ? 1 : 0;
}

int KEEP dist_reach_count(int standing) { return reach_count(standing); }

int KEEP dist_route_length(int w, int standing) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return route_to(static_cast<Ward>(w), standing).length;
}

int KEEP dist_route_step(int w, int standing, int i) {
    if (w < 0 || w >= WARD_COUNT) return -1;
    Route r = route_to(static_cast<Ward>(w), standing);
    if (i < 0 || i >= r.length) return -1;
    return r.step[i];
}

int KEEP dist_route_arrived(int w, int standing) {
    if (w < 0 || w >= WARD_COUNT) return 0;
    return route_to(static_cast<Ward>(w), standing).arrived ? 1 : 0;
}

/// The furthest ward toward a target that this standing actually reaches — what
/// the UI shows when the answer is "not that far".
int KEEP dist_far_as(int w, int standing) {
    if (w < 0 || w >= WARD_COUNT) return -1;
    Route r = route_to(static_cast<Ward>(w), standing);
    if (r.arrived) return w;
    return r.length > 0 ? r.step[0] : -1;
}


// -----------------------------------------------------------------------------
// 6. RUNTIME SELF-CHECKS
// -----------------------------------------------------------------------------

int KEEP dist_check_standing_is_the_map() {
    int last = -1;
    const int steps[] = {-200, -35, -10, 15, 40, 70, 95, 200};
    for (int s : steps) {
        int n = dist_reach_count(s);
        if (n < last) return 0;
        last = n;
    }
    return dist_reach_count(200) > dist_reach_count(-200) ? 1 : 0;
}

int KEEP dist_check_sanctuary_never_closes() {
    for (int s = -300; s <= 300; s += 25) {
        if (!dist_reachable(static_cast<int>(Ward::Temple), s)) return 0;
        if (!dist_may_enter(static_cast<int>(Ward::Temple), s, 0)) return 0;
    }
    return 1;
}

int KEEP dist_check_the_presence_is_hard() {
    if (dist_reachable(static_cast<int>(Ward::Presence), 0)) return 0;
    if (dist_reachable(static_cast<int>(Ward::Presence), 50)) return 0;
    if (!dist_reachable(static_cast<int>(Ward::Presence), 200)) return 0;
    if (dist_adjoins(static_cast<int>(Ward::Gate),
                     static_cast<int>(Ward::Presence))) return 0;
    return 1;
}

int KEEP dist_check_adjacency_is_symmetric() {
    for (int a = 0; a < WARD_COUNT; ++a) {
        for (int b = 0; b < WARD_COUNT; ++b) {
            if (dist_adjoins(a, b) != dist_adjoins(b, a)) return 0;
        }
        if (dist_adjoins(a, a)) return 0;
    }
    return 1;
}

int KEEP dist_check_the_mount_is_left_behind() {
    // Mounted, the stables and the gate take you; the guildhall does not.
    if (dist_mount_must_stay(static_cast<int>(Ward::Stables), 100, 1)) return 0;
    if (dist_mount_must_stay(static_cast<int>(Ward::Gate), 100, 1)) return 0;
    if (!dist_mount_must_stay(static_cast<int>(Ward::Guildhall), 100, 1)) return 0;
    if (!dist_mount_must_stay(static_cast<int>(Ward::Presence), 200, 1)) return 0;
    // On foot, nothing has to stay behind.
    for (int w = 0; w < WARD_COUNT; ++w) {
        if (dist_mount_must_stay(w, 200, 0)) return 0;
    }
    return 1;
}

int KEEP dist_check_everything_is_reachable_by_someone() {
    for (int w = 0; w < WARD_COUNT; ++w) {
        if (!dist_reachable(w, 999)) return 0;
    }
    return 1;
}

int KEEP dist_check_every_ward_speaks() {
    for (int w = 0; w < WARD_COUNT; ++w) {
        if (!dist_ward_name(w)[0]) return 0;
        if (!dist_ward_what(w)[0]) return 0;
    }
    if (dist_ward_name(-1)[0]) return 0;
    if (dist_ward_name(WARD_COUNT)[0]) return 0;
    return 1;
}

int KEEP dist_check_bounds_are_safe() {
    if (dist_may_enter(-1, 999, 0)) return 0;
    if (dist_may_enter(WARD_COUNT, 999, 0)) return 0;
    if (dist_reachable(-1, 999)) return 0;
    if (dist_adjoins(-1, 0)) return 0;
    return 1;
}


int KEEP dist_check_routes_are_honest() {
    for (int w = 0; w < WARD_COUNT; ++w) {
        for (int st = -200; st <= 200; st += 50) {
            int arrived = dist_route_arrived(w, st);
            // Arriving and being reachable must be the same claim.
            if (arrived != dist_reachable(w, st)) return 0;
            if (!arrived) continue;
            int n = dist_route_length(w, st);
            if (n < 1) return 0;
            // A route must start at the gate and end at the target.
            if (dist_route_step(w, st, 0) != 0) return 0;
            if (dist_route_step(w, st, n - 1) != w) return 0;
            // And every consecutive pair must actually adjoin.
            for (int i = 1; i < n; ++i) {
                int a = dist_route_step(w, st, i - 1);
                int b = dist_route_step(w, st, i);
                if (!dist_adjoins(a, b)) return 0;
            }
        }
    }
    return 1;
}

int KEEP dist_check_a_refusal_says_how_far() {
    // Turned back from the presence, the player must still be told the furthest
    // ward they can reach — a bare refusal teaches nothing.
    int far = dist_far_as(static_cast<int>(Ward::Presence), 0);
    if (far < 0) return 0;
    if (far == static_cast<int>(Ward::Presence)) return 0;
    if (!dist_reachable(far, 0)) return 0;
    return 1;
}

int KEEP dist_check_all() {
    return dist_check_standing_is_the_map()
         + dist_check_routes_are_honest()
         + dist_check_a_refusal_says_how_far()
         + dist_check_sanctuary_never_closes()
         + dist_check_the_presence_is_hard()
         + dist_check_adjacency_is_symmetric()
         + dist_check_the_mount_is_left_behind()
         + dist_check_everything_is_reachable_by_someone()
         + dist_check_every_ward_speaks()
         + dist_check_bounds_are_safe();
}

int KEEP dist_check_count() { return 10; }

} // extern "C"

} // namespace nine
