//! THE GROUND — what a tile IS, in sixteen bits.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v2.18. The Cadastre (v2.01) records what the ground is; the seams (v1.9x)
//! break it; and the mount-locomotion work now on the roadmap needs to ask, for
//! every tile and every kind of mount, ONE question: can this cross that?
//!
//! A plane is 9,000-odd tiles and the question is asked for every tile, every
//! frame, for the player and for every rival. That is a BIT-LEVEL and BULK
//! problem, and Zig is the only language in this project that gives both
//! without asking for anything in return:
//!
//!   `packedstruct` — `packed struct(u16)` is a GUARANTEED bit layout, not a
//!                    hint. Every field's width is declared, the total is
//!                    checked by the compiler, and the whole tile is one
//!                    `@bitCast` away from a u16. C bitfields are
//!                    implementation-defined; Rust needs a crate; Odin's
//!                    bit_set is a set, not a struct. Zig just does it.
//!   `comptime`     — Zig's compile-time evaluation runs THE SAME LANGUAGE with
//!                    types as ordinary values. D's CTFE (v2.16) computes
//!                    values; Zig's comptime computes TYPES as well, which is
//!                    why the passability matrix below can be generated as a
//!                    type-checked table rather than assembled by hand.
//!   `vector`       — `@Vector(N, T)` is portable SIMD in the language. The
//!                    survey passes process eight tiles per instruction with no
//!                    intrinsics and no target-specific code.
//!   `errorunion`   — `!T` instead of sentinels. A query that cannot be
//!                    answered says so in its type, and `try` propagates it in
//!                    one character.
//!   `taggedunion`  — exhaustive `switch` over a union whose variants carry
//!                    their own payloads; adding a lithology is a compile error
//!                    everywhere it must be handled.
//!   `inlinefor`    — a loop unrolled at compile time, so a per-locomotion
//!                    dispatch costs nothing at runtime.
//!
//! NO ALLOCATOR EXISTS. Freestanding wasm32, fixed buffers only. Zig makes
//! allocation explicit, so a module that never allocates is provably one —
//! there is no hidden path that could.
//!
//! DETERMINISM: the JS twin is the authority (MUST rule 4).

const std = @import("std");

// ---------------------------------------------------------------------------
// 0. THE ARCANA
//
// The same lattice as every other graft. As a `u3` because that is what it
// costs: five values, three bits, and it has to share sixteen with everything
// else on this tile.
// ---------------------------------------------------------------------------

pub const Arcana = enum(u3) {
    ember = 0,
    verdure = 1,
    rime = 2,
    umbra = 3,
    aether = 4,

    pub fn fromInt(n: u32) Arcana {
        return switch (n % 5) {
            0 => .ember,
            1 => .verdure,
            2 => .rime,
            3 => .umbra,
            else => .aether,
        };
    }
};

/// The triangle, generated at compile time.
///
/// TECHNIQUE: comptime. This is an ordinary function; `comptime` at the call
/// site forces it to run in the compiler, and the result is baked in. If it
/// could not be evaluated at compile time this would be a build error rather
/// than a silent fallback to runtime work.
fn buildBeats() [5][5]bool {
    var t: [5][5]bool = .{.{false} ** 5} ** 5;
    t[@intFromEnum(Arcana.ember)][@intFromEnum(Arcana.verdure)] = true;
    t[@intFromEnum(Arcana.verdure)][@intFromEnum(Arcana.rime)] = true;
    t[@intFromEnum(Arcana.rime)][@intFromEnum(Arcana.ember)] = true;
    t[@intFromEnum(Arcana.umbra)][@intFromEnum(Arcana.aether)] = true;
    t[@intFromEnum(Arcana.aether)][@intFromEnum(Arcana.umbra)] = true;
    return t;
}

// NOTE: no `comptime` keyword here. A top-level const initializer is already
// a comptime scope in Zig 0.16, and writing it is an error:
//   "redundant comptime keyword in already comptime scope"
// The evaluation is still guaranteed to happen in the compiler.
const BEATS: [5][5]bool = buildBeats();

pub fn beatsArcana(a: Arcana, b: Arcana) bool {
    return BEATS[@intFromEnum(a)][@intFromEnum(b)];
}

// The lattice must be a genuine triangle, checked by the compiler.
comptime {
    // Each of the three triangle members beats exactly one and loses to one.
    for ([_]Arcana{ .ember, .verdure, .rime }) |a| {
        var wins: u32 = 0;
        for ([_]Arcana{ .ember, .verdure, .rime }) |b| {
            if (BEATS[@intFromEnum(a)][@intFromEnum(b)]) wins += 1;
        }
        if (wins != 1) @compileError("a triangle arcana does not beat exactly one other");
    }
    // The opposed pair answers both ways.
    if (!BEATS[3][4] or !BEATS[4][3]) @compileError("umbra and aether must answer each other");
    // And nothing in the triangle reaches across.
    for (0..3) |a| {
        if (BEATS[a][3] or BEATS[a][4]) @compileError("the triangle reaches into the opposed pair");
    }
}

// ---------------------------------------------------------------------------
// 1. LITHOLOGY — WHAT THE GROUND IS MADE OF
// ---------------------------------------------------------------------------

pub const Lithology = enum(u4) {
    void_ = 0, // off the map
    sward = 1, // open turf: the default good ground
    scree = 2, // loose stone
    stone = 3, // bedrock
    marsh = 4,
    water = 5,
    ice = 6,
    ash = 7, // burnt ground, ember planes
    chasm = 8, // a hole
    crag = 9, // mountain
    road = 10,
    bridge = 11,
    thinice = 12,
    soil = 13, // diggable
    salt = 14,
    glass = 15, // fused, from a seam that went wrong

    pub fn fromInt(n: u32) Lithology {
        return @enumFromInt(@as(u4, @intCast(n % 16)));
    }
};

pub const LITHOLOGY_COUNT = 16;

/// The base cost of crossing this ground on foot, in tenths of a move.
/// Zero means impassable to ordinary legs.
pub fn footCost(l: Lithology) u8 {
    return switch (l) {
        .void_ => 0,
        .sward => 10,
        .scree => 16,
        .stone => 11,
        .marsh => 24,
        .water => 0,
        .ice => 14,
        .ash => 13,
        .chasm => 0,
        .crag => 0,
        .road => 7,
        .bridge => 9,
        .thinice => 18,
        .soil => 12,
        .salt => 11,
        .glass => 15,
    };
}

/// Which arcana this ground answers to. Used by seams and by the wards.
pub fn lithologyArcana(l: Lithology) Arcana {
    return switch (l) {
        .ash, .glass => .ember,
        .sward, .marsh, .soil => .verdure,
        .ice, .thinice, .water => .rime,
        .chasm, .void_ => .umbra,
        .crag, .stone, .scree, .road, .bridge, .salt => .aether,
    };
}

/// Can a seam propagate through it, and how far does it want to run?
pub fn seamAffinity(l: Lithology) u8 {
    return switch (l) {
        .stone, .crag => 9, // rock splits gloriously
        .ice, .thinice => 8,
        .glass => 7,
        .scree, .salt => 5,
        .soil, .ash => 4,
        .sward => 3,
        .road, .bridge => 2, // built things resist, and somebody notices
        .marsh, .water => 1,
        .chasm, .void_ => 0,
    };
}

// ---------------------------------------------------------------------------
// 2. THE TILE, IN SIXTEEN BITS
//
// TECHNIQUE: packedstruct. Every width is declared and the total is enforced by
// the compiler — `packed struct(u16)` fails the build if the fields do not sum
// to sixteen. That guarantee is the entire reason this module is in Zig: a
// plane is thousands of these, they are read constantly, and a layout that is
// merely "probably" sixteen bits is not good enough to build a survey on.
// ---------------------------------------------------------------------------

pub const Tile = packed struct(u16) {
    lith: Lithology, // 4
    height: u4, // 4  — 0..15, used by flyers and by line of sight
    wet: bool, // 1
    seamed: bool, // 1  — a seam runs through this tile
    warded: bool, // 1  — somebody has warded it
    known: bool, // 1  — the Cadastre has surveyed it
    wear: u4, // 4  — how much traffic; roads form where wear is high

    pub fn pack(self: Tile) u16 {
        return @bitCast(self);
    }

    pub fn unpack(bits: u16) Tile {
        return @bitCast(bits);
    }

    pub fn arcana(self: Tile) Arcana {
        return lithologyArcana(self.lith);
    }
};

comptime {
    if (@bitSizeOf(Tile) != 16) @compileError("Tile must be exactly 16 bits");
    if (@sizeOf(Tile) != 2) @compileError("Tile must occupy exactly 2 bytes");
}

pub const VOID_TILE = Tile{
    .lith = .void_,
    .height = 0,
    .wet = false,
    .seamed = false,
    .warded = false,
    .known = false,
    .wear = 0,
};

// ---------------------------------------------------------------------------
// 3. LOCOMOTION — THE ROADMAPPED FEATURE, GIVEN ITS ENGINE
//
// The eight modes from §MOUNT LOCOMOTION. This module does not decide which
// mount has which; it answers the question "given this mode, can it cross
// that tile, and at what cost?"
//
// TECHNIQUE: taggedunion-shaped enum + exhaustive switch. Adding a mode is a
// compile error in every place that must handle it — which for a feature that
// will be added mount by mount over time is exactly the safety wanted.
// ---------------------------------------------------------------------------

pub const Locomotion = enum(u4) {
    legs = 0, // ordinary: the baseline
    flying = 1,
    aquatic = 2,
    burrowing = 3,
    phasing = 4, // umbral: one tile of wall
    rimeshod = 5,
    hovering = 6,
    siegeweight = 7,

    pub fn fromInt(n: u32) Locomotion {
        return @enumFromInt(@as(u4, @intCast(n % 8)));
    }
};

pub const LOCOMOTION_COUNT = 8;

/// The cost of crossing, in tenths. 0 = cannot.
///
/// This is the whole locomotion design in one function, and every boon carries
/// its bane, per the roadmap's design rule.
pub fn crossCost(mode: Locomotion, t: Tile) u8 {
    return switch (mode) {
        .legs => footCost(t.lith),

        // FLYING: crosses everything the ground forbids, and is indifferent to
        // what is underneath. The bane is elsewhere (exposure, no caverns) and
        // is not this module's business.
        .flying => switch (t.lith) {
            .void_ => 0,
            .crag, .chasm, .water, .marsh, .thinice => 9,
            else => 9,
        },

        // AQUATIC: at home in water, worn down on dry land.
        .aquatic => switch (t.lith) {
            .void_, .chasm, .crag => 0,
            .water, .marsh => 7,
            .ice, .thinice => 13,
            .ash, .glass, .salt => 26, // dry and hostile
            else => 20,
        },

        // BURROWING: through soil and rubble; refused by rock and rime.
        .burrowing => switch (t.lith) {
            .void_, .chasm => 0,
            .stone, .crag, .ice, .thinice, .glass => 0, // refused outright
            .soil, .ash, .scree, .salt => 8,
            .water, .marsh => 0,
            else => 14,
        },

        // PHASING: one tile of anything solid, at a price.
        .phasing => switch (t.lith) {
            .void_ => 0,
            .stone, .crag => 22, // through it, but it costs
            .chasm => 0,
            else => footCost(t.lith),
        },

        // RIME-SHOD: ice is a road; ember ground founders it.
        .rimeshod => switch (t.lith) {
            .void_, .chasm, .crag => 0,
            .ice => 7,
            .thinice => 9,
            .water => 0,
            .ash, .glass => 28, // melt underfoot: the worst footing there is
            else => footCost(t.lith),
        },

        // HOVERING: ignores the ground's hazards, cannot use what is built
        // into it. Bridges and roads give it nothing.
        .hovering => switch (t.lith) {
            .void_ => 0,
            .chasm, .water, .marsh, .thinice => 12,
            .road, .bridge => 12, // no benefit: it is not touching them
            .crag => 0,
            else => 12,
        },

        // SIEGE-WEIGHT: makes its own roads, and drowns in the shallows.
        .siegeweight => switch (t.lith) {
            .void_, .chasm => 0,
            .bridge, .thinice => 0, // collapses under it
            .marsh => 0, // founders
            .water => 0,
            .stone, .crag => 20,
            .sward, .soil, .ash, .scree, .salt, .glass, .ice, .road => 15,
        },
    };
}

pub fn canCross(mode: Locomotion, t: Tile) bool {
    return crossCost(mode, t) > 0;
}

/// THE PASSABILITY MATRIX, generated at compile time.
///
/// TECHNIQUE: comptime + inlinefor. 8 modes x 16 lithologies = 128 answers,
/// computed by the compiler from the switch above. At runtime a passability
/// query is one array read, and — crucially — the table CANNOT drift from
/// `crossCost`, because it is generated from it.
fn buildPassability() [LOCOMOTION_COUNT][LITHOLOGY_COUNT]u8 {
    var t: [LOCOMOTION_COUNT][LITHOLOGY_COUNT]u8 = undefined;
    inline for (0..LOCOMOTION_COUNT) |m| {
        inline for (0..LITHOLOGY_COUNT) |l| {
            const tile = Tile{
                .lith = @enumFromInt(@as(u4, @intCast(l))),
                .height = 0,
                .wet = false,
                .seamed = false,
                .warded = false,
                .known = true,
                .wear = 0,
            };
            t[m][l] = crossCost(@enumFromInt(@as(u4, @intCast(m))), tile);
        }
    }
    return t;
}

pub const PASSABILITY: [LOCOMOTION_COUNT][LITHOLOGY_COUNT]u8 = buildPassability();

// Compile-time proofs about the locomotion design. These are the roadmap's
// design rules, enforced by the build rather than remembered.
comptime {
    // Legs must be able to cross ordinary turf, or the game does not start.
    if (PASSABILITY[0][@intFromEnum(Lithology.sward)] == 0)
        @compileError("legs cannot cross sward");

    // FLYING must cross the three things legs cannot: crag, chasm, water.
    for ([_]Lithology{ .crag, .chasm, .water }) |l| {
        if (PASSABILITY[1][@intFromEnum(l)] == 0)
            @compileError("flying cannot cross ground that is the whole point of flying");
        if (PASSABILITY[0][@intFromEnum(l)] != 0)
            @compileError("legs can already cross it, so flying buys nothing there");
    }

    // AQUATIC must be better in water than legs, and worse on dry ash.
    if (PASSABILITY[2][@intFromEnum(Lithology.water)] == 0)
        @compileError("aquatic cannot cross water");
    if (PASSABILITY[2][@intFromEnum(Lithology.ash)] <= PASSABILITY[0][@intFromEnum(Lithology.ash)])
        @compileError("aquatic is not penalised on dry ground");

    // RIME-SHOD must beat legs on ice and lose to them on ash. The triangle,
    // expressed as terrain.
    if (PASSABILITY[5][@intFromEnum(Lithology.ice)] >= PASSABILITY[0][@intFromEnum(Lithology.ice)])
        @compileError("rime-shod is not better on ice");
    if (PASSABILITY[5][@intFromEnum(Lithology.ash)] <= PASSABILITY[0][@intFromEnum(Lithology.ash)])
        @compileError("rime-shod is not punished on ember ground");

    // SIEGE-WEIGHT must be refused by bridges and thin ice. That is its
    // defining bane and the reason it is interesting.
    if (PASSABILITY[7][@intFromEnum(Lithology.bridge)] != 0)
        @compileError("siege-weight can cross a bridge, which defeats the point of it");
    if (PASSABILITY[7][@intFromEnum(Lithology.thinice)] != 0)
        @compileError("siege-weight can cross thin ice");

    // BURROWING must be refused by stone. Its shortcut must be unavailable
    // exactly where a shortcut would be most welcome.
    if (PASSABILITY[3][@intFromEnum(Lithology.stone)] != 0)
        @compileError("burrowing works through bedrock, which is too good");

    // No mode may cross the void.
    for (0..LOCOMOTION_COUNT) |m| {
        if (PASSABILITY[m][@intFromEnum(Lithology.void_)] != 0)
            @compileError("something can cross the void");
    }

    // Every mode must be able to cross SOMETHING, or it is not a mode.
    for (0..LOCOMOTION_COUNT) |m| {
        var any = false;
        for (0..LITHOLOGY_COUNT) |l| {
            if (PASSABILITY[m][l] != 0) any = true;
        }
        if (!any) @compileError("a locomotion mode can cross nothing at all");
    }

    // And no mode may cross EVERYTHING, or it has no bane.
    for (0..LOCOMOTION_COUNT) |m| {
        var all = true;
        for (0..LITHOLOGY_COUNT) |l| {
            if (PASSABILITY[m][l] == 0) all = false;
        }
        if (all) @compileError("a locomotion mode has no bane: it crosses everything");
    }
}

// ---------------------------------------------------------------------------
// 4. THE GRID
//
// A fixed arena. No allocator exists on this target and none is wanted: the
// plane is a known size, the storage is static, and Zig makes the absence of
// allocation provable rather than merely likely.
// ---------------------------------------------------------------------------

pub const GRID_W = 128;
pub const GRID_H = 88;
pub const GRID_CELLS = GRID_W * GRID_H;

var g_tiles: [GRID_CELLS]u16 = .{0} ** GRID_CELLS;
var g_generated: bool = false;

pub const GroundError = error{
    OutOfBounds,
    NotSurveyed,
    Impassable,
};

pub fn idx(x: i32, y: i32) GroundError!usize {
    if (x < 0 or y < 0 or x >= GRID_W or y >= GRID_H) return GroundError.OutOfBounds;
    return @as(usize, @intCast(y)) * GRID_W + @as(usize, @intCast(x));
}

/// TECHNIQUE: errorunion. `!Tile` says the answer may not exist, and `try`
/// propagates it in one character. There is no sentinel tile to mistake for a
/// real one, and no caller can forget to check — the type will not let them.
pub fn at(x: i32, y: i32) GroundError!Tile {
    const i = try idx(x, y);
    return Tile.unpack(g_tiles[i]);
}

pub fn setAt(x: i32, y: i32, t: Tile) GroundError!void {
    const i = try idx(x, y);
    g_tiles[i] = t.pack();
}

/// The cost of a step, or an error saying why there is none.
pub fn stepCost(mode: Locomotion, x: i32, y: i32) GroundError!u8 {
    const t = try at(x, y);
    const c = PASSABILITY[@intFromEnum(mode)][@intFromEnum(t.lith)];
    if (c == 0) return GroundError.Impassable;
    // Wet ground costs more to everything that touches it.
    if (t.wet and mode != .flying and mode != .hovering and mode != .aquatic) {
        const bumped = @as(u16, c) + 4;
        return if (bumped > 255) 255 else @intCast(bumped);
    }
    return c;
}

// ---------------------------------------------------------------------------
// 5. GENERATION
//
// Deterministic from a seed, and the same mixer as every other graft.
// ---------------------------------------------------------------------------

pub fn mix3(seed: u32, a: i32, b: i32) u32 {
    var x: u32 = seed;
    x ^= @as(u32, @bitCast(a *% 374761393));
    x ^= @as(u32, @bitCast(b *% 668265263));
    x *%= 2246822519;
    x ^= x >> 15;
    x *%= 3266489917;
    x ^= x >> 13;
    return x;
}

/// The lithology a plane favours, by its arcana. A plane is not a uniform
/// slab — it is mostly one thing with the others intruding.
fn favoured(plane_arcana: Arcana, roll: u32) Lithology {
    return switch (plane_arcana) {
        .ember => switch (roll % 10) {
            0, 1, 2, 3 => .ash,
            4, 5 => .stone,
            6 => .glass,
            7 => .scree,
            8 => .crag,
            else => .sward,
        },
        .verdure => switch (roll % 10) {
            0, 1, 2, 3 => .sward,
            4, 5 => .soil,
            6, 7 => .marsh,
            8 => .water,
            else => .stone,
        },
        .rime => switch (roll % 10) {
            0, 1, 2, 3 => .ice,
            4, 5 => .stone,
            6 => .thinice,
            7 => .water,
            8 => .crag,
            else => .scree,
        },
        .umbra => switch (roll % 10) {
            0, 1, 2 => .stone,
            3, 4 => .chasm,
            5, 6 => .scree,
            7 => .glass,
            8 => .salt,
            else => .sward,
        },
        .aether => switch (roll % 10) {
            0, 1, 2 => .stone,
            3, 4 => .crag,
            5 => .salt,
            6 => .road,
            7 => .bridge,
            8 => .scree,
            else => .sward,
        },
    };
}

pub fn generate(seed: u32, plane: i32, plane_arcana: Arcana) void {
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const h = mix3(seed +% @as(u32, @intCast(plane)), x, y);
            const edge = (x == 0 or y == 0 or x == GRID_W - 1 or y == GRID_H - 1);
            const lith: Lithology = if (edge) .crag else favoured(plane_arcana, h >> 8);
            const t = Tile{
                .lith = lith,
                .height = @intCast((h >> 3) % 16),
                .wet = (h % 17) == 0,
                .seamed = false,
                .warded = false,
                .known = false,
                .wear = 0,
            };
            const i = idx(x, y) catch continue;
            g_tiles[i] = t.pack();
        }
    }
    g_generated = true;
}

// ---------------------------------------------------------------------------
// 6. SIMD SURVEY
//
// TECHNIQUE: vector. `@Vector(N, T)` is portable SIMD in the language — no
// intrinsics, no target detection, no fallback path to maintain. The survey
// walks the whole grid eight tiles at a time.
//
// This is a real job, not a demonstration: the Cadastre wants a count of every
// lithology on a plane, the strategic layer wants the passable fraction per
// locomotion mode, and both are asked for whole planes at once.
// ---------------------------------------------------------------------------

pub const LANES = 8;
const Vu16 = @Vector(LANES, u16);

/// Count tiles whose lithology matches, eight at a time.
pub fn countLithology(l: Lithology) u32 {
    const want: u16 = @intFromEnum(l);
    const mask: Vu16 = @splat(0x000F); // the lithology occupies the low 4 bits
    const target: Vu16 = @splat(want);
    var total: u32 = 0;
    var i: usize = 0;
    while (i + LANES <= GRID_CELLS) : (i += LANES) {
        var v: Vu16 = undefined;
        inline for (0..LANES) |k| v[k] = g_tiles[i + k];
        const got = v & mask;
        const eq = got == target;
        inline for (0..LANES) |k| {
            if (eq[k]) total += 1;
        }
    }
    // The tail, scalar. GRID_CELLS is a multiple of LANES here, but a survey
    // that silently skipped a remainder would be wrong on the day somebody
    // changes the grid size.
    while (i < GRID_CELLS) : (i += 1) {
        if ((g_tiles[i] & 0x000F) == want) total += 1;
    }
    return total;
}

/// How much of the plane a given locomotion can cross.
pub fn passableCount(mode: Locomotion) u32 {
    var total: u32 = 0;
    const row = PASSABILITY[@intFromEnum(mode)];
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += 1) {
        const l: usize = g_tiles[i] & 0x000F;
        if (row[l] != 0) total += 1;
    }
    return total;
}

/// The mean height of the plane, in sixteenths. Uses the vector path because
/// the height field is a straight shift-and-mask.
pub fn meanHeightTenths() u32 {
    var sum: u32 = 0;
    var i: usize = 0;
    while (i + LANES <= GRID_CELLS) : (i += LANES) {
        var v: Vu16 = undefined;
        inline for (0..LANES) |k| v[k] = g_tiles[i + k];
        const shifted = v >> @as(Vu16, @splat(4));
        const masked = shifted & @as(Vu16, @splat(0x000F));
        sum += @reduce(.Add, @as(@Vector(LANES, u32), masked));
    }
    while (i < GRID_CELLS) : (i += 1) {
        sum += (g_tiles[i] >> 4) & 0x000F;
    }
    return (sum * 10) / GRID_CELLS;
}

/// The highest and lowest ground on the plane, in one pass.
pub fn heightExtremes() struct { lo: u8, hi: u8 } {
    var lo: u8 = 15;
    var hi: u8 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += 1) {
        const h: u8 = @intCast((g_tiles[i] >> 4) & 0x000F);
        if (h < lo) lo = h;
        if (h > hi) hi = h;
    }
    return .{ .lo = lo, .hi = hi };
}

pub fn wetCount() u32 {
    var total: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += 1) {
        if ((g_tiles[i] & 0x0100) != 0) total += 1;
    }
    return total;
}

// ---------------------------------------------------------------------------
// 7. THE WASM ABI
//
// Flat integers. Errors become negative returns at this boundary — the error
// union is for US, inside the module, where it cannot be ignored.
// ---------------------------------------------------------------------------

export fn gr_generate(seed: u32, plane: i32, arc: u32) void {
    generate(seed, plane, Arcana.fromInt(arc));
}

export fn gr_width() i32 {
    return GRID_W;
}

export fn gr_height() i32 {
    return GRID_H;
}

export fn gr_cells() i32 {
    return GRID_CELLS;
}

export fn gr_tile_bits() i32 {
    return @bitSizeOf(Tile);
}

export fn gr_at(x: i32, y: i32) i32 {
    const t = at(x, y) catch return -1;
    return @intCast(t.pack());
}

export fn gr_lith(x: i32, y: i32) i32 {
    const t = at(x, y) catch return -1;
    return @intFromEnum(t.lith);
}

export fn gr_height_at(x: i32, y: i32) i32 {
    const t = at(x, y) catch return -1;
    return t.height;
}

export fn gr_set(x: i32, y: i32, lith: u32, h: u32, wet: u32) i32 {
    const t = Tile{
        .lith = Lithology.fromInt(lith),
        .height = @intCast(h % 16),
        .wet = wet != 0,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = 0,
    };
    setAt(x, y, t) catch return -1;
    return 0;
}

export fn gr_step_cost(mode: u32, x: i32, y: i32) i32 {
    const c = stepCost(Locomotion.fromInt(mode), x, y) catch |e| return switch (e) {
        GroundError.OutOfBounds => -1,
        GroundError.Impassable => -2,
        GroundError.NotSurveyed => -3,
    };
    return c;
}

export fn gr_can_cross(mode: u32, lith: u32) i32 {
    const m = Locomotion.fromInt(mode);
    const l = Lithology.fromInt(lith);
    return if (PASSABILITY[@intFromEnum(m)][@intFromEnum(l)] != 0) 1 else 0;
}

export fn gr_cross_cost(mode: u32, lith: u32) i32 {
    const m = Locomotion.fromInt(mode);
    const l = Lithology.fromInt(lith);
    return PASSABILITY[@intFromEnum(m)][@intFromEnum(l)];
}

export fn gr_count_lith(l: u32) i32 {
    return @intCast(countLithology(Lithology.fromInt(l)));
}

export fn gr_passable(mode: u32) i32 {
    return @intCast(passableCount(Locomotion.fromInt(mode)));
}

export fn gr_mean_height() i32 {
    return @intCast(meanHeightTenths());
}

export fn gr_height_lo() i32 {
    return heightExtremes().lo;
}

export fn gr_height_hi() i32 {
    return heightExtremes().hi;
}

export fn gr_wet() i32 {
    return @intCast(wetCount());
}

export fn gr_beats(a: u32, b: u32) i32 {
    return if (beatsArcana(Arcana.fromInt(a), Arcana.fromInt(b))) 1 else 0;
}

export fn gr_lith_arcana(l: u32) i32 {
    return @intFromEnum(lithologyArcana(Lithology.fromInt(l)));
}

export fn gr_seam_affinity(l: u32) i32 {
    return seamAffinity(Lithology.fromInt(l));
}

export fn gr_mix3(seed: u32, a: i32, b: i32) u32 {
    return mix3(seed, a, b);
}

/// Round-trip a tile through its packed form. If this ever returns 0 the bit
/// layout has drifted, and every survey in the game is wrong.
export fn gr_roundtrip(lith: u32, h: u32, wet: u32, wear: u32) i32 {
    const t = Tile{
        .lith = Lithology.fromInt(lith),
        .height = @intCast(h % 16),
        .wet = wet != 0,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = @intCast(wear % 16),
    };
    const back = Tile.unpack(t.pack());
    const ok = back.lith == t.lith and
        back.height == t.height and
        back.wet == t.wet and
        back.known == t.known and
        back.wear == t.wear;
    return if (ok) 1 else 0;
}
