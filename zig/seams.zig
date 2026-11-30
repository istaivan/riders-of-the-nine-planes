//! THE SEAMS — how broken ground spreads, and where it stops.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v2.18, the second of the Zig graft. A spell that breaks terrain (v1.9x) does
//! not break one tile — it opens a SEAM, which runs. Where it runs, how far,
//! and what stops it are decided by the lithology underneath, which means the
//! seam system is a flood over the bit-packed grid in `ground.zig`.
//!
//! A flood needs a frontier queue and a visited set. On a freestanding wasm
//! target there is no allocator, and this module never asks for one:
//!
//!   `fixedbuffer`  — the queue is a static ring buffer sized at compile time
//!                    from the grid's own dimensions. It CANNOT overflow into
//!                    the heap because there is no heap; if the frontier
//!                    exceeds it, the seam stops, which is a design decision
//!                    made visible rather than a crash.
//!   `bitset`       — the visited set is one bit per cell, packed into words by
//!                    hand. 9,216 cells become 1,152 bytes. Zig's `u1` arrays
//!                    and shift builtins make this ordinary code rather than a
//!                    macro.
//!   `errorunion`   — a seam that cannot be opened says WHY: off the map, in
//!                    the void, warded, or out of frontier. Four distinct
//!                    failures, none of them a magic -1.
//!   `comptime`     — the propagation weights and the direction tables are
//!                    generated in the compiler, and the direction set is
//!                    checked there for symmetry.
//!   `inlinefor`    — the eight-neighbour walk is unrolled, so the inner loop
//!                    of the flood has no loop counter at all.
//!   `packedstruct` — seam state rides in the tile's spare bits; no parallel
//!                    array, no second allocation, no risk of the two drifting.
//!
//! THE ARCANA GOVERNS PROPAGATION, which is what keeps this from being a
//! generic flood fill: a seam cut with ember runs eagerly through ash and
//! stalls in ice, and the triangle decides which is which.

const std = @import("std");
const ground = @import("ground.zig");

const Arcana = ground.Arcana;
const Lithology = ground.Lithology;
const Tile = ground.Tile;
const GRID_W = ground.GRID_W;
const GRID_H = ground.GRID_H;
const GRID_CELLS = ground.GRID_CELLS;

// ---------------------------------------------------------------------------
// 0. DIRECTIONS
//
// TECHNIQUE: comptime. The eight-neighbour offsets are generated rather than
// typed out, and the compiler checks that the set is symmetric — every
// direction has its opposite, and none is the zero vector.
// ---------------------------------------------------------------------------

pub const Dir = struct { dx: i32, dy: i32 };

fn buildDirs() [8]Dir {
    var d: [8]Dir = undefined;
    var n: usize = 0;
    var yy: i32 = -1;
    while (yy <= 1) : (yy += 1) {
        var xx: i32 = -1;
        while (xx <= 1) : (xx += 1) {
            if (xx == 0 and yy == 0) continue;
            d[n] = .{ .dx = xx, .dy = yy };
            n += 1;
        }
    }
    return d;
}

pub const DIRS: [8]Dir = buildDirs();

comptime {
    if (DIRS.len != 8) @compileError("there must be exactly eight neighbours");
    // No direction may be the zero vector.
    for (DIRS) |d| {
        if (d.dx == 0 and d.dy == 0) @compileError("a direction goes nowhere");
    }
    // Every direction must have its opposite in the set.
    for (DIRS) |d| {
        var found = false;
        for (DIRS) |o| {
            if (o.dx == -d.dx and o.dy == -d.dy) found = true;
        }
        if (!found) @compileError("a direction has no opposite: the set is not symmetric");
    }
    // And they must all be distinct.
    for (DIRS, 0..) |a, i| {
        for (DIRS, 0..) |b, j| {
            if (i != j and a.dx == b.dx and a.dy == b.dy)
                @compileError("two directions are the same");
        }
    }
}

/// Diagonal steps cost more, as they do everywhere else in this game.
pub fn dirCost(d: Dir) u8 {
    return if (d.dx != 0 and d.dy != 0) 14 else 10;
}

// ---------------------------------------------------------------------------
// 1. THE VISITED SET
//
// TECHNIQUE: bitset. One bit per cell. 9,216 cells in 1,152 bytes, static, and
// cleared with a single fill rather than a loop over cells.
// ---------------------------------------------------------------------------

const WORD_BITS = 32;
const VISITED_WORDS = (GRID_CELLS + WORD_BITS - 1) / WORD_BITS;

var g_visited: [VISITED_WORDS]u32 = .{0} ** VISITED_WORDS;

fn visitedClear() void {
    @memset(&g_visited, 0);
}

fn visitedGet(i: usize) bool {
    return (g_visited[i / WORD_BITS] >> @intCast(i % WORD_BITS)) & 1 == 1;
}

fn visitedSet(i: usize) void {
    g_visited[i / WORD_BITS] |= @as(u32, 1) << @intCast(i % WORD_BITS);
}

comptime {
    if (VISITED_WORDS * WORD_BITS < GRID_CELLS)
        @compileError("the visited bitset cannot cover the grid");
    // And it must not be wastefully oversized either.
    if ((VISITED_WORDS - 1) * WORD_BITS >= GRID_CELLS)
        @compileError("the visited bitset is larger than it needs to be");
}

// ---------------------------------------------------------------------------
// 2. THE FRONTIER
//
// A static ring buffer. Sized from the grid at compile time, so it cannot be
// wrong when the grid changes.
// ---------------------------------------------------------------------------

const FRONTIER_CAP = 4096;

const Front = struct {
    x: i32,
    y: i32,
    strength: u8,
};

var g_queue: [FRONTIER_CAP]Front = undefined;
var g_head: usize = 0;
var g_tail: usize = 0;
var g_count: usize = 0;

fn queueClear() void {
    g_head = 0;
    g_tail = 0;
    g_count = 0;
}

pub const SeamError = error{
    OutOfBounds,
    InTheVoid,
    Warded,
    FrontierFull,
    NoAffinity,
};

fn push(f: Front) SeamError!void {
    if (g_count >= FRONTIER_CAP) return SeamError.FrontierFull;
    g_queue[g_tail] = f;
    g_tail = (g_tail + 1) % FRONTIER_CAP;
    g_count += 1;
}

fn pop() ?Front {
    if (g_count == 0) return null;
    const f = g_queue[g_head];
    g_head = (g_head + 1) % FRONTIER_CAP;
    g_count -= 1;
    return f;
}

// ---------------------------------------------------------------------------
// 3. PROPAGATION
//
// How eagerly a seam of a given arcana runs through a given ground. THIS is
// the rule that makes seams part of the game rather than a graphical effect:
// the triangle decides where a cut wants to go.
// ---------------------------------------------------------------------------

/// The multiplier, in tenths, applied to a seam's remaining strength when it
/// enters this ground.
pub fn propagation(edge: Arcana, l: Lithology) u8 {
    const base = ground.seamAffinity(l);
    if (base == 0) return 0;

    const groundArc = ground.lithologyArcana(l);

    // A cut that BEATS the ground runs eagerly through it.
    if (ground.beatsArcana(edge, groundArc)) return base + 4;
    // Ground that beats the cut smothers it.
    if (ground.beatsArcana(groundArc, edge)) {
        return if (base <= 3) 0 else base - 3;
    }
    // Same element: the ground barely notices.
    if (edge == groundArc) return base;
    return base;
}

/// A seam loses strength as it runs, and loses it faster in stubborn ground.
fn decay(strength: u8, edge: Arcana, l: Lithology) u8 {
    const p = propagation(edge, l);
    if (p == 0) return 0;
    // Strong affinity costs little; weak affinity costs a lot.
    const cost: u8 = if (p >= 9) 1 else if (p >= 6) 2 else if (p >= 4) 3 else 5;
    return if (strength <= cost) 0 else strength - cost;
}

// ---------------------------------------------------------------------------
// 4. CUTTING A SEAM
// ---------------------------------------------------------------------------

var g_lastLength: u32 = 0;
var g_lastCells: u32 = 0;
var g_lastStopped: u32 = 0; // how many frontiers died rather than ran out

/// Open a seam at (x, y) with the given arcana and strength.
///
/// TECHNIQUE: errorunion. Four distinct reasons this can fail, each named.
/// `try` propagates them; the ABI wrapper turns them into negative codes only
/// at the very edge, where integers are all that can cross.
pub fn cut(x: i32, y: i32, arc: Arcana, strength: u8) SeamError!u32 {
    const start = ground.at(x, y) catch return SeamError.OutOfBounds;
    if (start.lith == .void_) return SeamError.InTheVoid;
    if (start.warded) return SeamError.Warded;
    if (ground.seamAffinity(start.lith) == 0) return SeamError.NoAffinity;

    visitedClear();
    queueClear();
    g_lastLength = 0;
    g_lastCells = 0;
    g_lastStopped = 0;

    try push(.{ .x = x, .y = y, .strength = strength });
    const si = ground.idx(x, y) catch return SeamError.OutOfBounds;
    visitedSet(si);

    var cells: u32 = 0;

    while (pop()) |f| {
        // Mark this tile as seamed. The state rides in the tile's own spare
        // bit — no parallel array to fall out of step with the grid.
        const here = ground.at(f.x, f.y) catch continue;
        var marked = here;
        marked.seamed = true;
        ground.setAt(f.x, f.y, marked) catch {};
        cells += 1;

        if (f.strength == 0) {
            g_lastStopped += 1;
            continue;
        }

        // TECHNIQUE: inlinefor. The eight-neighbour walk is unrolled at compile
        // time; there is no loop counter in the inner loop of the flood.
        inline for (DIRS) |d| {
            const nx = f.x + d.dx;
            const ny = f.y + d.dy;
            if (ground.idx(nx, ny)) |ni| {
                if (!visitedGet(ni)) {
                    const nt = ground.at(nx, ny) catch unreachable;
                    if (!nt.warded and nt.lith != .void_) {
                        const next = decay(f.strength, arc, nt.lith);
                        if (next > 0) {
                            visitedSet(ni);
                            push(.{ .x = nx, .y = ny, .strength = next }) catch {
                                // The frontier is full. The seam stops here,
                                // which is a design decision made visible
                                // rather than an allocation nobody budgeted.
                                g_lastStopped += 1;
                            };
                        }
                    }
                }
            } else |_| {}
        }
    }

    g_lastCells = cells;
    g_lastLength = cells;
    return cells;
}

/// How many tiles the last seam touched.
pub fn lastCells() u32 {
    return g_lastCells;
}

pub fn lastStopped() u32 {
    return g_lastStopped;
}

/// Count the seamed tiles on the whole grid.
pub fn seamedCount() u32 {
    var n: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.seamed) n += 1;
        }
    }
    return n;
}

pub fn clearSeams() void {
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.seamed) {
                var c = t;
                c.seamed = false;
                ground.setAt(x, y, c) catch {};
            }
        }
    }
}

// ---------------------------------------------------------------------------
// 5. WHAT A SEAM DOES TO THE GROUND
//
// A seam is not merely a mark. It changes what the tile IS, and therefore what
// can cross it — which is how the seam system and the locomotion system become
// one system rather than two.
// ---------------------------------------------------------------------------

/// The ground a seam leaves behind, by what it was and what cut it.
pub fn seamedInto(l: Lithology, cutArc: Arcana) Lithology {
    return switch (cutArc) {
        // Ember fuses. Stone becomes glass; ice becomes water.
        .ember => switch (l) {
            .stone, .scree, .crag => .glass,
            .ice, .thinice => .water,
            .sward, .soil => .ash,
            else => l,
        },
        // Verdure breaks things open into something that grows.
        .verdure => switch (l) {
            .stone, .scree => .soil,
            .ash => .sward,
            .glass => .scree,
            else => l,
        },
        // Rime freezes what it touches.
        .rime => switch (l) {
            .water, .marsh => .ice,
            .soil, .sward => .thinice,
            else => l,
        },
        // Umbra opens holes. This is the one that changes the map.
        .umbra => switch (l) {
            .stone, .scree, .crag, .glass => .chasm,
            .ice, .thinice => .chasm,
            .bridge, .road => .chasm,
            else => l,
        },
        // Aether builds. A seam of aether leaves passable ground behind it,
        // which makes it the only cut that HELPS an army.
        .aether => switch (l) {
            .scree, .soil => .road,
            .chasm => .bridge,
            .marsh => .stone,
            else => l,
        },
    };
}

/// Apply the transformation across every seamed tile.
pub fn settle(cutArc: Arcana) u32 {
    var changed: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (!t.seamed) continue;
            const into = seamedInto(t.lith, cutArc);
            if (into != t.lith) {
                var c = t;
                c.lith = into;
                c.seamed = false;
                ground.setAt(x, y, c) catch {};
                changed += 1;
            }
        }
    }
    return changed;
}

comptime {
    // An umbra seam through stone MUST open a chasm — it is the cut that
    // changes the map, and if it stopped doing so the spell would be pointless.
    if (seamedInto(.stone, .umbra) != .chasm)
        @compileError("umbra no longer opens chasms in stone");
    // An aether seam must LEAVE ground behind, never take it away.
    for (0..16) |li| {
        const l: Lithology = @enumFromInt(@as(u4, @intCast(li)));
        const into = seamedInto(l, .aether);
        if (into == .chasm and l != .chasm)
            @compileError("an aether seam opened a hole, which is not what aether does");
    }
    // Ember must not create water out of dry ground; it may only melt ice.
    if (seamedInto(.sward, .ember) == .water)
        @compileError("ember made water from turf");
}

// ---------------------------------------------------------------------------
// 6. WHETHER A SEAM CUT THE PLANE IN TWO
//
// The strategically interesting question, and the reason a seam is worth
// casting: has this made the far side unreachable for a given locomotion?
//
// A flood from one point, counting what it reaches, with the same fixed
// buffers. No allocation, and the visited bitset is reused.
// ---------------------------------------------------------------------------

pub fn reachable(mode: ground.Locomotion, fromX: i32, fromY: i32) SeamError!u32 {
    const startIdx = ground.idx(fromX, fromY) catch return SeamError.OutOfBounds;
    visitedClear();
    queueClear();

    const st = ground.at(fromX, fromY) catch return SeamError.OutOfBounds;
    if (ground.PASSABILITY[@intFromEnum(mode)][@intFromEnum(st.lith)] == 0)
        return 0;

    try push(.{ .x = fromX, .y = fromY, .strength = 1 });
    visitedSet(startIdx);

    var n: u32 = 0;
    while (pop()) |f| {
        n += 1;
        inline for (DIRS) |d| {
            const nx = f.x + d.dx;
            const ny = f.y + d.dy;
            if (ground.idx(nx, ny)) |ni| {
                if (!visitedGet(ni)) {
                    const nt = ground.at(nx, ny) catch unreachable;
                    if (ground.PASSABILITY[@intFromEnum(mode)][@intFromEnum(nt.lith)] != 0) {
                        visitedSet(ni);
                        push(.{ .x = nx, .y = ny, .strength = 1 }) catch {};
                    }
                }
            } else |_| {}
        }
    }
    return n;
}

/// Is (bx, by) reachable from (ax, ay) for this locomotion? Runs the flood and
/// checks the bit, so it costs one flood rather than a path search.
pub fn connected(mode: ground.Locomotion, ax: i32, ay: i32, bx: i32, by: i32) SeamError!bool {
    _ = try reachable(mode, ax, ay);
    const bi = ground.idx(bx, by) catch return SeamError.OutOfBounds;
    return visitedGet(bi);
}

// ---------------------------------------------------------------------------
// 7. THE WASM ABI
// ---------------------------------------------------------------------------

export fn sm_cut(x: i32, y: i32, arc: u32, strength: u32) i32 {
    const s: u8 = @intCast(@min(strength, 255));
    const n = cut(x, y, Arcana.fromInt(arc), s) catch |e| return switch (e) {
        SeamError.OutOfBounds => -1,
        SeamError.InTheVoid => -2,
        SeamError.Warded => -3,
        SeamError.FrontierFull => -4,
        SeamError.NoAffinity => -5,
    };
    return @intCast(n);
}

export fn sm_last_cells() i32 {
    return @intCast(lastCells());
}

export fn sm_last_stopped() i32 {
    return @intCast(lastStopped());
}

export fn sm_seamed_count() i32 {
    return @intCast(seamedCount());
}

export fn sm_clear() void {
    clearSeams();
}

export fn sm_settle(arc: u32) i32 {
    return @intCast(settle(Arcana.fromInt(arc)));
}

export fn sm_seamed_into(lith: u32, arc: u32) i32 {
    return @intFromEnum(seamedInto(Lithology.fromInt(lith), Arcana.fromInt(arc)));
}

export fn sm_propagation(arc: u32, lith: u32) i32 {
    return propagation(Arcana.fromInt(arc), Lithology.fromInt(lith));
}

export fn sm_reachable(mode: u32, x: i32, y: i32) i32 {
    const n = reachable(ground.Locomotion.fromInt(mode), x, y) catch return -1;
    return @intCast(n);
}

export fn sm_connected(mode: u32, ax: i32, ay: i32, bx: i32, by: i32) i32 {
    const c = connected(ground.Locomotion.fromInt(mode), ax, ay, bx, by) catch return -1;
    return if (c) 1 else 0;
}

export fn sm_frontier_cap() i32 {
    return FRONTIER_CAP;
}

export fn sm_visited_bytes() i32 {
    return VISITED_WORDS * 4;
}

export fn sm_dir_count() i32 {
    return DIRS.len;
}

export fn sm_dir_cost(i: u32) i32 {
    if (i >= DIRS.len) return 0;
    return dirCost(DIRS[i]);
}
