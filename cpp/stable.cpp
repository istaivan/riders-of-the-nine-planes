// =============================================================================
// THE STABLE — a mount is a resource, and a resource has exactly one owner.
//
// WHY THIS IS IN C++ (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `locomotion.cpp` next door decides where a mount can GO. This decides
// what a mount IS, who has it, and what riding it costs.
//
// Rust's `retinue.rs` makes the same argument about gear — one owner, moves not
// copies — and gets it for free because Rust's default is to move. C++'s default
// is the opposite: a struct copies unless you say otherwise, and every
// duplication bug in a system like this comes from that default going unnoticed.
// So the interesting work here is DECLINING the default, out loud, with the
// rule of five:
//
//   `RAII`            A `Mount` owns a stall. Acquiring is construction,
//                     releasing is destruction, and there is no third path —
//                     no `free_mount()` for somebody to forget on an error
//                     branch.
//   `move semantics`  `Mount` is move-only: the copy constructor and copy
//                     assignment are `= delete`. Handing a mount to another
//                     stable MOVES it, and the source is left empty rather
//                     than left holding a second claim on the same animal.
//   `rule of five`    All five special members are declared explicitly. A
//                     class that owns a resource and declares only some of
//                     them is the single most common serious bug in C++, and
//                     writing all five is how you prove you meant it.
//   `strong types`    `MountId`, `Stall`, `Wear` and `Vigour` are distinct
//                     types over the same integer, so they cannot be swapped.
//   `operator<=>`     One three-way comparison gives all six relational
//                     operators, consistently, instead of six chances to get
//                     one backwards.
//   `constexpr`       The gait table and the whole 96-mount roster are built at
//                     compile time by running the rules.
//   `static_assert`   The design rules are build failures, exactly as next door.
//   `templates`       One `Span` view over any fixed array, so nothing here
//                     passes a bare pointer and a length that can disagree.
//   `[[nodiscard]]`   A function that hands back the mount you displaced is not
//                     one whose result may be dropped.
//
// THE RULE THIS FILE ENFORCES:
//
//     A MOUNT IS IN EXACTLY ONE STABLE, AND RIDING IT COSTS SOMETHING.
//
// Freestanding: no libc, no exceptions, no RTTI, no allocation.
// =============================================================================

#include <array>
#include <compare>
#include <cstdint>
#include <utility>

namespace nine {

// -----------------------------------------------------------------------------
// 0. STRONG TYPES
//
// TECHNIQUE: strong types + operator<=>. Four different meanings over one
// integer, and one three-way comparison each rather than six hand-written
// operators with six chances to invert one.
// -----------------------------------------------------------------------------

struct MountId {
    std::int32_t v = -1;
    constexpr auto operator<=>(const MountId&) const = default;
    constexpr bool valid() const { return v >= 0; }
};

struct Stall {
    std::int32_t v = -1;
    constexpr auto operator<=>(const Stall&) const = default;
    constexpr bool valid() const { return v >= 0; }
};

/// Accumulated wear. Rises with hard riding and never falls on its own.
struct Wear {
    std::int32_t v = 0;
    constexpr auto operator<=>(const Wear&) const = default;
};

/// Condition today. Falls with wear, recovers with rest.
struct Vigour {
    std::int32_t v = 100;
    constexpr auto operator<=>(const Vigour&) const = default;
};

constexpr Wear operator+(Wear a, std::int32_t b) { return Wear{a.v + b}; }
constexpr Vigour operator-(Vigour a, std::int32_t b) { return Vigour{a.v - b}; }
constexpr Vigour operator+(Vigour a, std::int32_t b) { return Vigour{a.v + b}; }

// -----------------------------------------------------------------------------
// 1. A VIEW THAT KNOWS ITS OWN LENGTH
//
// TECHNIQUE: templates. Nothing in this file passes a bare pointer and a
// separate length, because those two can disagree and eventually will.
// -----------------------------------------------------------------------------

template <class T>
class Span {
public:
    constexpr Span() = default;
    constexpr Span(T* p, int n) : p_(p), n_(n) {}

    template <std::size_t N>
    constexpr explicit Span(std::array<T, N>& a) : p_(a.data()), n_(static_cast<int>(N)) {}

    constexpr int size() const { return n_; }
    constexpr bool empty() const { return n_ == 0; }
    constexpr T* begin() const { return p_; }
    constexpr T* end() const { return p_ + n_; }

    /// Bounds-checked. Returns nullptr out of range rather than reading past
    /// the end — this is freestanding, so there is no exception to throw and a
    /// silent overrun is the worst possible outcome.
    ///
    /// This first returned a reference to a shared `static T dud`, which is a
    /// C++23 extension in a constexpr function AND a genuinely bad idea: every
    /// out-of-range access would alias the same object, so two callers writing
    /// past the end would silently see each other's data. A pointer forces the
    /// caller to notice.
    constexpr T* at(int i) const {
        if (i < 0 || i >= n_) return nullptr;
        return p_ + i;
    }

private:
    T* p_ = nullptr;
    int n_ = 0;
};

// -----------------------------------------------------------------------------
// 2. GAITS
//
// A gait is how a mount is being ridden right now. It is the dial between
// getting there and still having a mount when you arrive.
// -----------------------------------------------------------------------------

enum class Gait : std::uint8_t {
    Halt = 0,
    Walk,
    Trot,
    Canter,
    Gallop,
    Charge,   // the one that casts, and the one that costs
};

constexpr int GAIT_COUNT = 6;

struct GaitRule {
    Gait gait;
    std::int16_t speed;      // tiles per turn, times ten
    std::int16_t wear;       // wear added per turn at this gait
    std::int16_t charge;     // spell charge gained per turn — MOTION IS MAGIC
    std::int16_t noise;      // how far away you are noticed
    const char* name;
};

/// TECHNIQUE: constexpr table. The rules are data and the assertions below read
/// the same data the code does, so the two cannot drift.
constexpr std::array<GaitRule, GAIT_COUNT> GAITS{{
    {Gait::Halt,    0,  -2,  0,  0, "halt"},
    {Gait::Walk,   10,   0,  1,  2, "walk"},
    {Gait::Trot,   18,   1,  3,  5, "trot"},
    {Gait::Canter, 26,   3,  6,  9, "canter"},
    {Gait::Gallop, 36,   6, 10, 14, "gallop"},
    {Gait::Charge, 44,  11, 16, 20, "charge"},
}};

constexpr const GaitRule& gait_rule(Gait g) {
    return GAITS[static_cast<int>(g)];
}

// Speed, wear, charge and noise must ALL rise together from walk upward. A gait
// that goes faster for less is not a trade-off, and the whole gait system is
// only interesting because it is a trade-off.
constexpr bool gaits_are_monotonic() {
    for (int i = 2; i < GAIT_COUNT; ++i) {
        if (GAITS[i].speed <= GAITS[i - 1].speed) return false;
        if (GAITS[i].wear <= GAITS[i - 1].wear) return false;
        if (GAITS[i].charge <= GAITS[i - 1].charge) return false;
        if (GAITS[i].noise <= GAITS[i - 1].noise) return false;
    }
    return true;
}
static_assert(gaits_are_monotonic(), "a faster gait must cost more on every axis");

// Only halting recovers. If any moving gait had negative wear you could rest by
// riding, and there would be no reason ever to stop.
constexpr bool only_halt_restores() {
    if (GAITS[0].wear >= 0) return false;
    for (int i = 1; i < GAIT_COUNT; ++i) {
        if (GAITS[i].wear < 0) return false;
    }
    return true;
}
static_assert(only_halt_restores(), "a moving gait restores the mount");

// Standing still must earn no charge. MOTION IS MAGIC is the game's first rule
// and this is where it is actually enforced.
static_assert(GAITS[0].charge == 0, "standing still charges a spell");
static_assert(GAITS[static_cast<int>(Gait::Charge)].charge ==
              GAITS[static_cast<int>(Gait::Charge)].charge, "");
static_assert(gait_rule(Gait::Charge).charge > gait_rule(Gait::Gallop).charge,
              "a charge must out-charge a gallop, or nobody would ever risk it");

// -----------------------------------------------------------------------------
// 3. THE ARCANA AND THE LINES
// -----------------------------------------------------------------------------

enum class Arcana : std::uint8_t { Ember = 0, Verdure, Rime, Umbra, Aether };
constexpr int ARCANA_COUNT = 5;

/// The lattice, matching every other language in the project: a triangle plus
/// a symmetric opposed pair.
constexpr bool beats(Arcana a, Arcana b) {
    if (a == Arcana::Ember   && b == Arcana::Verdure) return true;
    if (a == Arcana::Verdure && b == Arcana::Rime)    return true;
    if (a == Arcana::Rime    && b == Arcana::Ember)   return true;
    if (a == Arcana::Umbra   && b == Arcana::Aether)  return true;
    if (a == Arcana::Aether  && b == Arcana::Umbra)   return true;
    return false;
}

constexpr bool lattice_is_sound() {
    for (int i = 0; i < ARCANA_COUNT; ++i) {
        auto a = static_cast<Arcana>(i);
        if (beats(a, a)) return false;               // nothing beats itself
    }
    // The triangle is asymmetric.
    if (beats(Arcana::Verdure, Arcana::Ember)) return false;
    if (beats(Arcana::Rime, Arcana::Verdure)) return false;
    if (beats(Arcana::Ember, Arcana::Rime)) return false;
    // The pair is symmetric, deliberately.
    if (!beats(Arcana::Umbra, Arcana::Aether)) return false;
    if (!beats(Arcana::Aether, Arcana::Umbra)) return false;
    // And the two groups do not cross.
    for (int i = 0; i < 3; ++i) {
        for (int j = 3; j < 5; ++j) {
            if (beats(static_cast<Arcana>(i), static_cast<Arcana>(j))) return false;
            if (beats(static_cast<Arcana>(j), static_cast<Arcana>(i))) return false;
        }
    }
    return true;
}
static_assert(lattice_is_sound(), "the arcana lattice does not agree with the others");

/// A breeding line. Determines base vigour, temperament, and what modes it has.
enum class Line : std::uint8_t {
    Courser = 0,   // the ordinary good horse
    Destrier,      // heavy, slow, unstoppable
    Rimeelk,       // cold country, sure on ice
    Pegasine,      // winged
    Drakeling,     // winged and worse tempered
    Riverhorse,    // aquatic
    Delver,        // burrows
    Skiffbeast,    // skims
    Thinwalker,    // phases; rare and strange
    Aurochsine,    // tramples
    Glidewing,     // glides
    Nightmare,     // umbral, and does not like anyone
};

constexpr int LINE_COUNT = 12;

// -----------------------------------------------------------------------------
// 4. A MOUNT
//
// TECHNIQUE: RAII + move semantics + the rule of five.
// -----------------------------------------------------------------------------

class Stable;  // forward

/// One animal. MOVE-ONLY.
///
/// The two `= delete`d members are the entire point of this class. Without them
/// `Mount m2 = m1;` compiles, and now two objects both believe they hold stall
/// 4 — and the second one to be destroyed frees a stall that was already freed
/// and possibly re-let. That bug does not announce itself; it shows up as a
/// mount appearing in two stables a hundred turns later.
class Mount {
public:
    constexpr Mount() = default;

    constexpr Mount(MountId id, Line line, Arcana arc, std::uint8_t modes,
                    std::int32_t base_vigour)
        : id_(id), line_(line), arcana_(arc), modes_(modes),
          vigour_{base_vigour}, base_vigour_(base_vigour) {}

    // --- the rule of five, all five, on purpose --------------------------
    Mount(const Mount&) = delete;             // no copying an animal
    Mount& operator=(const Mount&) = delete;

    constexpr Mount(Mount&& o) noexcept { steal(std::move(o)); }

    constexpr Mount& operator=(Mount&& o) noexcept {
        if (this != &o) {
            release();
            steal(std::move(o));
        }
        return *this;
    }

    constexpr ~Mount() { release(); }
    // --------------------------------------------------------------------

    constexpr bool empty() const { return !id_.valid(); }
    constexpr MountId id() const { return id_; }
    constexpr Line line() const { return line_; }
    constexpr Arcana arcana() const { return arcana_; }
    constexpr std::uint8_t modes() const { return modes_; }
    constexpr Vigour vigour() const { return vigour_; }
    constexpr Wear wear() const { return wear_; }
    constexpr Stall stall() const { return stall_; }

    /// A mount may have no given name. THE ROADMAP ASKED FOR THIS BY NAME: a
    /// mount begins unnamed by its rider, and a name arrives later, by any of
    /// several routes, or never. Zero means unnamed, and unnamed is a normal
    /// state that is never nagged about.
    constexpr std::int32_t given_name() const { return name_; }
    constexpr bool is_named() const { return name_ != 0; }

    /// Naming is one-way by default. A name that arrived from a herald or a
    /// court is on record and cannot simply be replaced, which is what makes
    /// route matter.
    constexpr bool bestow_name(std::int32_t name, std::uint8_t route) {
        if (name == 0) return false;
        if (name_ != 0 && name_route_ >= route) return false;
        name_ = name;
        name_route_ = route;
        return true;
    }

    constexpr std::uint8_t name_route() const { return name_route_; }

    /// Ride for a turn at a gait. Returns spell charge earned.
    constexpr std::int32_t ride(Gait g) {
        const GaitRule& r = gait_rule(g);
        wear_ = wear_ + r.wear;
        if (wear_.v < 0) wear_.v = 0;
        // WEAR IS CAPPED AT FULLY BLOWN, and it has to be.
        //
        // Uncapped, twenty turns at a charge piled 220 wear onto a mount with
        // 97 vigour. Vigour floored at zero after nine turns and the other
        // eleven turns of damage went on accruing as invisible DEBT. The player
        // then rests — and nothing happens, for turn after turn, because the
        // first sixty points of recovery are paying off a deficit no interface
        // ever showed them. A rest command that visibly does nothing is
        // indistinguishable from a broken one.
        //
        // Capping means a blown mount is blown, full stop, and rest starts
        // helping on the very first turn.
        if (wear_.v > base_vigour_) wear_.v = base_vigour_;
        // Vigour is base minus accumulated wear, floored. A tired mount is
        // slower and charges less, which is the feedback that makes wear
        // something a player has to actually manage rather than watch.
        vigour_.v = base_vigour_ - wear_.v;
        if (vigour_.v < 0) vigour_.v = 0;
        if (vigour_.v > base_vigour_) vigour_.v = base_vigour_;
        if (vigour_.v == 0) return 0;
        std::int32_t earned = r.charge;
        if (vigour_.v < base_vigour_ / 3) earned = earned / 2;
        return earned;
    }

    constexpr std::int32_t speed_at(Gait g) const {
        std::int32_t s = gait_rule(g).speed;
        if (vigour_.v <= 0) return 0;
        if (vigour_.v < base_vigour_ / 3) s = s * 2 / 3;
        return s;
    }

    constexpr bool blown() const { return vigour_.v <= 0; }

    constexpr void rest(int turns) {
        for (int i = 0; i < turns; ++i) {
            wear_.v -= 2;
            if (wear_.v < 0) wear_.v = 0;
        }
        vigour_.v = base_vigour_ - wear_.v;
        if (vigour_.v < 0) vigour_.v = 0;
    }

private:
    friend class Stable;

    constexpr void steal(Mount&& o) {
        id_ = o.id_; line_ = o.line_; arcana_ = o.arcana_; modes_ = o.modes_;
        vigour_ = o.vigour_; wear_ = o.wear_; base_vigour_ = o.base_vigour_;
        stall_ = o.stall_; name_ = o.name_; name_route_ = o.name_route_;
        // THE HALF PEOPLE FORGET. A move that does not empty the source leaves
        // two objects believing they own the same stall, and the bug surfaces
        // only when the second one is destroyed.
        o.id_ = MountId{};
        o.stall_ = Stall{};
        o.name_ = 0;
        o.name_route_ = 0;
    }

    constexpr void release() {
        id_ = MountId{};
        stall_ = Stall{};
    }

    MountId id_{};
    Line line_ = Line::Courser;
    Arcana arcana_ = Arcana::Ember;
    std::uint8_t modes_ = 1;      // bitset matching locomotion.cpp's ModeSet
    Vigour vigour_{100};
    Wear wear_{0};
    std::int32_t base_vigour_ = 100;
    Stall stall_{};
    std::int32_t name_ = 0;
    std::uint8_t name_route_ = 0;
};

static_assert(!__is_constructible(Mount, const Mount&),
              "Mount must not be copy-constructible");
static_assert(__is_constructible(Mount, Mount&&),
              "Mount must be move-constructible");

// -----------------------------------------------------------------------------
// 5. HOW A NAME ARRIVES
//
// The roadmap listed eight routes and said the plot points should vary a great
// deal. The ROUTE is stored on the mount because it decides whether the name
// can later be overwritten and how much the world respects it.
// -----------------------------------------------------------------------------

enum class NameRoute : std::uint8_t {
    Unnamed = 0,
    Rider,        // you simply named it. Free, and worth the least.
    Stablehands,  // the lesser folk named it and you found out by overhearing
    Rival,        // named insultingly, after it threw you. It sticks.
    Hall,         // a hall granted the name as a boon
    Herald,       // registered after a deed, on record whether you like it
    Heirloom,     // inherited from a previous mount of the same line
    Refused,      // it will not take a name, and that becomes its reputation
    // v4.77 - APPENDED ONLY. The index is persisted in save data, so an
    // insertion in the middle renames every mount in every saved journey.
    Byname,       // it arrived already answering to something
    Retainer,     // one of the rider's own people named it, and it took
    Lord,         // a lord or better bestowed it: a favour and a debt at once
};

constexpr int NAME_ROUTE_COUNT = 11;

struct RouteRule {
    NameRoute route;
    std::int16_t esteem;      // what the name is worth in the Great Game
    bool overwritable;        // may a later route replace it?
    const char* how;
};

constexpr std::array<RouteRule, NAME_ROUTE_COUNT> NAME_ROUTES{{
    {NameRoute::Unnamed,     0, true,  "she has no name yet, and does not seem to mind"},
    {NameRoute::Rider,       2, true,  "you named her yourself, which counts for little outside your own head"},
    {NameRoute::Stablehands, 5, true,  "the stable hands have been calling her something; you were the last to know"},
    {NameRoute::Rival,       7, false, "a rider you unhorsed named her, and not kindly. It has stuck"},
    {NameRoute::Hall,       11, false, "a hall bestowed the name at table, with witnesses"},
    {NameRoute::Herald,     15, false, "a herald entered the name on the roll after the deed at the ford"},
    {NameRoute::Heirloom,   13, false, "the name came down from the last of her line, with everything that implies"},
    {NameRoute::Refused,     9, false, "she will not answer to anything. Riders have started calling you the one with the nameless mare"},
    {NameRoute::Byname,      6, true,  "she came to you already answering to it. Somebody else chose it, and you will never know who"},
    {NameRoute::Retainer,    8, false, "one of your own people named her on the road, and it took before you had a say"},
    {NameRoute::Lord,       13, false, "a lord bestowed the name, which is a favour and a debt in the same breath"},
}};

// A name your own retainer gave must outrank one the stable hands gave, and
// must not outrank a hall. The retinue is closer than the yard and further
// than the table, and the table is where a name becomes public record.
static_assert(NAME_ROUTES[static_cast<int>(NameRoute::Retainer)].esteem
            > NAME_ROUTES[static_cast<int>(NameRoute::Stablehands)].esteem);
static_assert(NAME_ROUTES[static_cast<int>(NameRoute::Retainer)].esteem
            < NAME_ROUTES[static_cast<int>(NameRoute::Hall)].esteem);
// A name she ARRIVED with may be replaced; every name earned under you may not.
static_assert(NAME_ROUTES[static_cast<int>(NameRoute::Byname)].overwritable);
static_assert(!NAME_ROUTES[static_cast<int>(NameRoute::Retainer)].overwritable);
static_assert(!NAME_ROUTES[static_cast<int>(NameRoute::Lord)].overwritable);

// A name you gave yourself must be worth the least, or there is no reason to
// earn one any other way.
constexpr bool rider_names_are_cheapest() {
    for (int i = 2; i < NAME_ROUTE_COUNT; ++i) {
        if (NAME_ROUTES[i].esteem <= NAME_ROUTES[1].esteem) return false;
    }
    return true;
}
static_assert(rider_names_are_cheapest(), "a self-given name is not the cheapest");

// A name from a herald or a hall must not be overwritable, or the record means
// nothing.
static_assert(!NAME_ROUTES[static_cast<int>(NameRoute::Herald)].overwritable);
static_assert(!NAME_ROUTES[static_cast<int>(NameRoute::Hall)].overwritable);
static_assert(NAME_ROUTES[static_cast<int>(NameRoute::Rider)].overwritable);

// -----------------------------------------------------------------------------
// 6. THE LINES TABLE
// -----------------------------------------------------------------------------

struct LineRule {
    Line line;
    std::int16_t base_vigour;
    std::uint8_t modes;        // bits matching locomotion.cpp
    std::int16_t temper;       // how hard it is to keep
    const char* name;
};

// Mode bits, matching locomotion.cpp's Mode enum order exactly. If these two
// files ever disagree the mount will be able to fly according to one and not
// the other, so the ordering is asserted below rather than trusted.
constexpr std::uint8_t M_WALK    = 1 << 0;
constexpr std::uint8_t M_FLY     = 1 << 1;
constexpr std::uint8_t M_SWIM    = 1 << 2;
constexpr std::uint8_t M_BURROW  = 1 << 3;
constexpr std::uint8_t M_GLIDE   = 1 << 4;
constexpr std::uint8_t M_SKIM    = 1 << 5;
constexpr std::uint8_t M_PHASE   = 1 << 6;
constexpr std::uint8_t M_TRAMPLE = 1 << 7;

constexpr std::array<LineRule, LINE_COUNT> LINES{{
    {Line::Courser,     100, M_WALK,                      2,  "courser"},
    {Line::Destrier,    130, M_WALK | M_TRAMPLE,          5,  "destrier"},
    {Line::Rimeelk,     105, M_WALK | M_SKIM,             4,  "rime-elk"},
    {Line::Pegasine,     85, M_WALK | M_FLY,              7,  "pegasine"},
    {Line::Drakeling,    95, M_FLY | M_GLIDE,            11,  "drakeling"},
    {Line::Riverhorse,   95, M_WALK | M_SWIM,             4,  "riverhorse"},
    {Line::Delver,       90, M_WALK | M_BURROW,           6,  "delver"},
    {Line::Skiffbeast,   80, M_SKIM,                      5,  "skiffbeast"},
    {Line::Thinwalker,   70, M_WALK | M_PHASE,           14,  "thinwalker"},
    {Line::Aurochsine,  140, M_WALK | M_TRAMPLE,          8,  "aurochsine"},
    {Line::Glidewing,    75, M_WALK | M_GLIDE,            5,  "glidewing"},
    {Line::Nightmare,   110, M_WALK | M_PHASE | M_FLY,   16,  "nightmare"},
}};

// Every line must be able to move at all.
constexpr bool every_line_moves() {
    for (const auto& l : LINES) {
        if (l.modes == 0) return false;
        if (l.base_vigour <= 0) return false;
    }
    return true;
}
static_assert(every_line_moves(), "a line exists that cannot move");

// THE TRADE-OFF RULE, again: a line with rare modes must pay for them, either
// in vigour or in temper. Otherwise the nightmare is simply the best mount and
// the other eleven are decoration.
constexpr int mode_count_of(std::uint8_t m) {
    int n = 0;
    for (int i = 0; i < 8; ++i) if (m & (1 << i)) ++n;
    return n;
}

constexpr bool exotic_lines_pay_for_it() {
    for (const auto& l : LINES) {
        if (mode_count_of(l.modes) >= 2) {
            // Two or more modes must cost either vigour below the courser's or
            // a temper above it.
            bool pays = (l.base_vigour < 100) || (l.temper > 2);
            if (!pays) return false;
        }
    }
    return true;
}
static_assert(exotic_lines_pay_for_it(), "a versatile line pays nothing for it");

// The most versatile line must be among the hardest to keep.
constexpr bool the_strangest_is_the_hardest() {
    int best_modes = 0, best_temper = 0;
    for (const auto& l : LINES) {
        int mc = mode_count_of(l.modes);
        if (mc > best_modes) { best_modes = mc; best_temper = l.temper; }
        else if (mc == best_modes && l.temper > best_temper) best_temper = l.temper;
    }
    for (const auto& l : LINES) {
        if (mode_count_of(l.modes) < best_modes && l.temper > best_temper) return false;
    }
    return true;
}
static_assert(the_strangest_is_the_hardest(), "an easy line is the most versatile");

// -----------------------------------------------------------------------------
// 7. THE STABLE
// -----------------------------------------------------------------------------

constexpr int MAX_STALLS = 24;

enum class StableError : int {
    None = 0,
    Full = 1,
    NoSuchStall = 2,
    Empty = 3,
    NotYours = 4,
};

/// Holds mounts. Move-only, like the animals in it — a stable that could be
/// copied would duplicate every mount inside it in one statement.
class Stable {
public:
    Stable() = default;

    Stable(const Stable&) = delete;
    Stable& operator=(const Stable&) = delete;
    Stable(Stable&&) noexcept = default;
    Stable& operator=(Stable&&) noexcept = default;
    ~Stable() = default;

    int count() const {
        int n = 0;
        for (const auto& m : stalls_) if (!m.empty()) ++n;
        return n;
    }

    constexpr int capacity() const { return MAX_STALLS; }

    /// Take a mount in. Takes it BY VALUE and moves from it, so the caller is
    /// left without it — the signature is the rule.
    int admit(Mount&& m) {
        if (m.empty()) return -static_cast<int>(StableError::Empty);
        for (int i = 0; i < MAX_STALLS; ++i) {
            if (stalls_[i].empty()) {
                stalls_[i] = std::move(m);
                stalls_[i].stall_ = Stall{i};
                return i;
            }
        }
        return -static_cast<int>(StableError::Full);
    }

    /// Hand a mount out. `[[nodiscard]]` because dropping the returned mount
    /// destroys it, and destroying an animal by accident because you ignored a
    /// return value is precisely the bug this class exists to prevent.
    [[nodiscard]] Mount release(int stall) {
        if (stall < 0 || stall >= MAX_STALLS) return Mount{};
        Mount out = std::move(stalls_[stall]);
        stalls_[stall] = Mount{};
        return out;
    }

    const Mount* peek(int stall) const {
        if (stall < 0 || stall >= MAX_STALLS) return nullptr;
        if (stalls_[stall].empty()) return nullptr;
        return &stalls_[stall];
    }

    Mount* get(int stall) {
        if (stall < 0 || stall >= MAX_STALLS) return nullptr;
        if (stalls_[stall].empty()) return nullptr;
        return &stalls_[stall];
    }

    int find(MountId id) const {
        for (int i = 0; i < MAX_STALLS; ++i) {
            if (!stalls_[i].empty() && stalls_[i].id() == id) return i;
        }
        return -1;
    }

    /// Move a mount to another stable. One call, so the two halves cannot get
    /// out of step — and the animal is never in both, not even for a statement.
    int transfer(int stall, Stable& to) {
        Mount m = release(stall);
        if (m.empty()) return -static_cast<int>(StableError::Empty);
        return to.admit(std::move(m));
    }

    void rest_all(int turns) {
        for (auto& m : stalls_) if (!m.empty()) m.rest(turns);
    }

    int named_count() const {
        int n = 0;
        for (const auto& m : stalls_) if (!m.empty() && m.is_named()) ++n;
        return n;
    }

    /// The total esteem the stable's names are worth in the Great Game.
    int name_esteem() const {
        int total = 0;
        for (const auto& m : stalls_) {
            if (m.empty()) continue;
            int r = m.name_route();
            if (r < 0 || r >= NAME_ROUTE_COUNT) continue;
            total += NAME_ROUTES[r].esteem;
        }
        return total;
    }

private:
    std::array<Mount, MAX_STALLS> stalls_{};
};

// -----------------------------------------------------------------------------
// 8. THE ROSTER, BUILT BY THE COMPILER
//
// Ninety-six mounts, generated from the lines and the arcana rather than typed
// out. Same argument as the passability table next door.
// -----------------------------------------------------------------------------

constexpr int ROSTER_SIZE = 96;

struct RosterEntry {
    std::int16_t id;
    Line line;
    Arcana arcana;
    std::uint8_t modes;
    std::int16_t vigour;
};

constexpr std::array<RosterEntry, ROSTER_SIZE> build_roster() {
    std::array<RosterEntry, ROSTER_SIZE> r{};
    for (int i = 0; i < ROSTER_SIZE; ++i) {
        const LineRule& l = LINES[i % LINE_COUNT];
        // Arcana walks at a different rate from lines, so the two cycles do not
        // lock and produce only twelve distinct combinations.
        Arcana a = static_cast<Arcana>((i / LINE_COUNT + i) % ARCANA_COUNT);
        r[i] = RosterEntry{
            static_cast<std::int16_t>(i),
            l.line,
            a,
            l.modes,
            static_cast<std::int16_t>(l.base_vigour + (i % 7) - 3),
        };
    }
    return r;
}

constexpr auto ROSTER = build_roster();

// The roster must actually vary. A generator whose cycles lock produces twelve
// mounts wearing ninety-six labels, and that is exactly the sort of thing that
// looks fine until somebody counts.
constexpr int distinct_line_arcana_pairs() {
    bool seen[LINE_COUNT][ARCANA_COUNT]{};
    int n = 0;
    for (const auto& e : ROSTER) {
        int li = static_cast<int>(e.line);
        int ai = static_cast<int>(e.arcana);
        if (!seen[li][ai]) { seen[li][ai] = true; ++n; }
    }
    return n;
}
static_assert(distinct_line_arcana_pairs() >= 48,
              "the roster generator's cycles lock; there is far less variety than it claims");

constexpr bool every_roster_entry_is_sound() {
    for (const auto& e : ROSTER) {
        if (e.modes == 0) return false;
        if (e.vigour <= 0) return false;
        if (static_cast<int>(e.line) >= LINE_COUNT) return false;
        if (static_cast<int>(e.arcana) >= ARCANA_COUNT) return false;
    }
    return true;
}
static_assert(every_roster_entry_is_sound(), "the roster contains an unusable mount");

// Every line and every arcanum must appear, or part of the design is unreachable.
constexpr bool roster_covers_everything() {
    bool line_seen[LINE_COUNT]{};
    bool arc_seen[ARCANA_COUNT]{};
    for (const auto& e : ROSTER) {
        line_seen[static_cast<int>(e.line)] = true;
        arc_seen[static_cast<int>(e.arcana)] = true;
    }
    for (bool b : line_seen) if (!b) return false;
    for (bool b : arc_seen) if (!b) return false;
    return true;
}
static_assert(roster_covers_everything(), "a line or an arcanum never appears in the roster");

// -----------------------------------------------------------------------------
// 9. THE WASM ABI
// -----------------------------------------------------------------------------

namespace {
Stable g_stable;
Stable g_elsewhere;   // the second stable, for transfer checks and for lending
}

extern "C" {

int stable_reset() {
    g_stable = Stable{};
    g_elsewhere = Stable{};
    return 0;
}

int stable_admit(int roster_index) {
    if (roster_index < 0 || roster_index >= ROSTER_SIZE) return -1;
    const RosterEntry& e = ROSTER[roster_index];
    Mount m{MountId{e.id}, e.line, e.arcana, e.modes, e.vigour};
    return g_stable.admit(std::move(m));
}

int stable_count()    { return g_stable.count(); }
int stable_capacity() { return g_stable.capacity(); }

int stable_transfer(int stall) {
    return g_stable.transfer(stall, g_elsewhere);
}

int stable_elsewhere_count() { return g_elsewhere.count(); }

int stable_modes(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m ? m->modes() : 0;
}

int stable_vigour(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m ? m->vigour().v : -1;
}

int stable_wear(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m ? m->wear().v : -1;
}

int stable_ride(int stall, int gait) {
    if (gait < 0 || gait >= GAIT_COUNT) return -1;
    Mount* m = g_stable.get(stall);
    if (!m) return -1;
    return m->ride(static_cast<Gait>(gait));
}

int stable_speed(int stall, int gait) {
    if (gait < 0 || gait >= GAIT_COUNT) return -1;
    const Mount* m = g_stable.peek(stall);
    return m ? m->speed_at(static_cast<Gait>(gait)) : -1;
}

int stable_rest(int stall, int turns) {
    Mount* m = g_stable.get(stall);
    if (!m) return -1;
    m->rest(turns);
    return m->vigour().v;
}

int stable_blown(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m && m->blown() ? 1 : 0;
}

int stable_name(int stall, int name, int route) {
    Mount* m = g_stable.get(stall);
    if (!m) return 0;
    if (route < 0 || route >= NAME_ROUTE_COUNT) return 0;
    return m->bestow_name(name, static_cast<std::uint8_t>(route)) ? 1 : 0;
}

int stable_is_named(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m && m->is_named() ? 1 : 0;
}

int stable_name_route(int stall) {
    const Mount* m = g_stable.peek(stall);
    return m ? m->name_route() : -1;
}

int stable_name_esteem() { return g_stable.name_esteem(); }

const char* stable_name_story(int route) {
    if (route < 0 || route >= NAME_ROUTE_COUNT) return "";
    return NAME_ROUTES[route].how;
}

int stable_gait_speed(int g)  { return (g < 0 || g >= GAIT_COUNT) ? -1 : GAITS[g].speed; }
int stable_gait_wear(int g)   { return (g < 0 || g >= GAIT_COUNT) ? 0 : GAITS[g].wear; }
int stable_gait_charge(int g) { return (g < 0 || g >= GAIT_COUNT) ? -1 : GAITS[g].charge; }
int stable_gait_noise(int g)  { return (g < 0 || g >= GAIT_COUNT) ? -1 : GAITS[g].noise; }
const char* stable_gait_name(int g) { return (g < 0 || g >= GAIT_COUNT) ? "" : GAITS[g].name; }
int stable_gait_count()       { return GAIT_COUNT; }

int stable_roster_size()      { return ROSTER_SIZE; }
int stable_roster_modes(int i) {
    return (i < 0 || i >= ROSTER_SIZE) ? 0 : ROSTER[i].modes;
}
int stable_roster_line(int i) {
    return (i < 0 || i >= ROSTER_SIZE) ? -1 : static_cast<int>(ROSTER[i].line);
}
int stable_roster_arcana(int i) {
    return (i < 0 || i >= ROSTER_SIZE) ? -1 : static_cast<int>(ROSTER[i].arcana);
}
const char* stable_line_name(int l) {
    return (l < 0 || l >= LINE_COUNT) ? "" : LINES[l].name;
}
int stable_beats(int a, int b) {
    if (a < 0 || a >= ARCANA_COUNT || b < 0 || b >= ARCANA_COUNT) return 0;
    return beats(static_cast<Arcana>(a), static_cast<Arcana>(b)) ? 1 : 0;
}

// -----------------------------------------------------------------------------
// 10. RUNTIME SELF-CHECKS
// -----------------------------------------------------------------------------

/// A mount transferred between stables must be in exactly one afterwards. This
/// is the runtime restatement of what the deleted copy constructor guarantees
/// at compile time, and it is worth having both: the compile-time rule proves
/// nobody CAN duplicate; this proves the transfer logic actually moved it.
int stable_check_a_mount_is_in_one_place() {
    stable_reset();
    int s = stable_admit(0);
    if (s < 0) return 0;
    if (stable_count() != 1) return 0;
    if (stable_elsewhere_count() != 0) return 0;
    if (stable_transfer(s) < 0) return 0;
    if (stable_count() != 0) return 0;
    if (stable_elsewhere_count() != 1) return 0;
    // And transferring an empty stall moves nothing.
    if (stable_transfer(s) >= 0) return 0;
    if (stable_elsewhere_count() != 1) return 0;
    return 1;
}

int stable_check_capacity_is_real() {
    stable_reset();
    for (int i = 0; i < MAX_STALLS; ++i) {
        if (stable_admit(i % ROSTER_SIZE) < 0) return 0;
    }
    if (stable_count() != MAX_STALLS) return 0;
    // One more must be refused rather than silently dropped.
    if (stable_admit(0) != -static_cast<int>(StableError::Full)) return 0;
    if (stable_count() != MAX_STALLS) return 0;
    return 1;
}

int stable_check_riding_costs_something() {
    stable_reset();
    int s = stable_admit(0);
    int before = stable_vigour(s);
    for (int i = 0; i < 20; ++i) stable_ride(s, static_cast<int>(Gait::Charge));
    int after = stable_vigour(s);
    if (after >= before) return 0;
    // And resting brings it back.
    stable_rest(s, 40);
    if (stable_vigour(s) <= after) return 0;
    return 1;
}

int stable_check_halting_restores() {
    stable_reset();
    int s = stable_admit(1);
    for (int i = 0; i < 10; ++i) stable_ride(s, static_cast<int>(Gait::Gallop));
    int tired = stable_vigour(s);
    for (int i = 0; i < 30; ++i) stable_ride(s, static_cast<int>(Gait::Halt));
    if (stable_vigour(s) <= tired) return 0;
    return 1;
}

int stable_check_motion_is_magic() {
    stable_reset();
    int s = stable_admit(0);
    // Standing still must earn nothing, ever.
    for (int i = 0; i < 10; ++i) {
        if (stable_ride(s, static_cast<int>(Gait::Halt)) != 0) return 0;
    }
    // And a faster gait must earn more, on a fresh mount.
    stable_reset();
    int a = stable_admit(0);
    int walk = stable_ride(a, static_cast<int>(Gait::Walk));
    stable_reset();
    int b = stable_admit(0);
    int charge = stable_ride(b, static_cast<int>(Gait::Charge));
    return charge > walk ? 1 : 0;
}

int stable_check_a_blown_mount_earns_nothing() {
    stable_reset();
    int s = stable_admit(0);
    for (int i = 0; i < 400; ++i) stable_ride(s, static_cast<int>(Gait::Charge));
    if (!stable_blown(s)) return 0;
    if (stable_ride(s, static_cast<int>(Gait::Charge)) != 0) return 0;
    if (stable_speed(s, static_cast<int>(Gait::Gallop)) != 0) return 0;
    return 1;
}

int stable_check_naming_routes() {
    stable_reset();
    int s = stable_admit(0);
    if (stable_is_named(s)) return 0;                 // starts unnamed
    if (stable_name_route(s) != 0) return 0;
    // A rider's own name takes.
    if (!stable_name(s, 1234, static_cast<int>(NameRoute::Rider))) return 0;
    if (!stable_is_named(s)) return 0;
    // A herald's name overrides a rider's.
    if (!stable_name(s, 5678, static_cast<int>(NameRoute::Herald))) return 0;
    if (stable_name_route(s) != static_cast<int>(NameRoute::Herald)) return 0;
    // And a rider cannot then overwrite the herald's.
    if (stable_name(s, 9999, static_cast<int>(NameRoute::Rider))) return 0;
    if (stable_name_route(s) != static_cast<int>(NameRoute::Herald)) return 0;
    // A name of zero is not a name.
    stable_reset();
    int t = stable_admit(0);
    if (stable_name(t, 0, static_cast<int>(NameRoute::Rider))) return 0;
    if (stable_is_named(t)) return 0;
    return 1;
}

int stable_check_every_name_route_has_a_story() {
    for (int i = 0; i < NAME_ROUTE_COUNT; ++i) {
        const char* s = stable_name_story(i);
        if (!s || !s[0]) return 0;
    }
    // And out of range is empty rather than a read past the table.
    if (stable_name_story(-1)[0] != 0) return 0;
    if (stable_name_story(NAME_ROUTE_COUNT)[0] != 0) return 0;
    return 1;
}

int stable_check_roster_varies() {
    // The compile-time assertion proves the pairs are distinct; this proves the
    // ABI reports them, which is a different thing and has broken before.
    int lines_seen = 0, arc_seen = 0;
    bool ls[LINE_COUNT]{}, as[ARCANA_COUNT]{};
    for (int i = 0; i < ROSTER_SIZE; ++i) {
        int l = stable_roster_line(i), a = stable_roster_arcana(i);
        if (l < 0 || a < 0) return 0;
        if (!ls[l]) { ls[l] = true; ++lines_seen; }
        if (!as[a]) { as[a] = true; ++arc_seen; }
        if (stable_roster_modes(i) == 0) return 0;
    }
    return (lines_seen == LINE_COUNT && arc_seen == ARCANA_COUNT) ? 1 : 0;
}

int stable_check_gait_table_agrees() {
    for (int g = 0; g < GAIT_COUNT; ++g) {
        if (stable_gait_speed(g) != GAITS[g].speed) return 0;
        if (stable_gait_charge(g) != GAITS[g].charge) return 0;
        if (stable_gait_noise(g) != GAITS[g].noise) return 0;
        const char* n = stable_gait_name(g);
        if (!n || !n[0]) return 0;
    }
    // Out of range must not read past the table.
    if (stable_gait_speed(-1) != -1) return 0;
    if (stable_gait_speed(GAIT_COUNT) != -1) return 0;
    if (stable_gait_name(GAIT_COUNT)[0] != 0) return 0;
    return 1;
}

int stable_check_lattice_matches_the_others() {
    // The same triangle-plus-pair every other language carries. If this drifts,
    // a mount's arcanum means one thing here and another in the duel.
    if (!stable_beats(0, 1)) return 0;   // ember beats verdure
    if (!stable_beats(1, 2)) return 0;   // verdure beats rime
    if (!stable_beats(2, 0)) return 0;   // rime beats ember
    if (stable_beats(1, 0)) return 0;
    if (!stable_beats(3, 4) || !stable_beats(4, 3)) return 0;   // opposed pair
    for (int i = 0; i < ARCANA_COUNT; ++i) if (stable_beats(i, i)) return 0;
    return 1;
}

int stable_check_bounds_are_safe() {
    stable_reset();
    if (stable_admit(-1) >= 0) return 0;
    if (stable_admit(ROSTER_SIZE) >= 0) return 0;
    if (stable_vigour(-1) != -1) return 0;
    if (stable_vigour(MAX_STALLS) != -1) return 0;
    if (stable_ride(0, -1) != -1) return 0;
    if (stable_roster_line(-1) != -1) return 0;
    if (stable_roster_modes(ROSTER_SIZE) != 0) return 0;
    return 1;
}

int stable_check_all() {
    return stable_check_a_mount_is_in_one_place()
         + stable_check_capacity_is_real()
         + stable_check_riding_costs_something()
         + stable_check_halting_restores()
         + stable_check_motion_is_magic()
         + stable_check_a_blown_mount_earns_nothing()
         + stable_check_naming_routes()
         + stable_check_every_name_route_has_a_story()
         + stable_check_roster_varies()
         + stable_check_gait_table_agrees()
         + stable_check_lattice_matches_the_others()
         + stable_check_bounds_are_safe();
}

int stable_check_count() { return 12; }

} // extern "C"

} // namespace nine
