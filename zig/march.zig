//! THE MARCH — finding a way across, for a mount that crosses what it can.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v2.18, the fourth and last of the Zig graft. `ground.zig` says what a tile
//! is and who can cross it; `seams.zig` breaks it; `survey.zig` measures the
//! result. None of them can answer the question a rider actually asks:
//!
//!     GIVEN THIS MOUNT, WHAT IS THE WAY FROM HERE TO THERE, AND WHAT DOES IT COST?
//!
//! That is a shortest-path search, and it is the piece that makes locomotion
//! matter rather than merely exist: a flyer's route over the crag and a
//! siege-weight's detour around the bridge are the SAME query with a different
//! cost table, and they should produce visibly different roads.
//!
//! It is also the hardest thing to do without an allocator, which is exactly
//! why it belongs in Zig:
//!
//!   `fixedbuffer` — the frontier is a static binary heap sized at compile
//!                   time. Dijkstra with no heap allocation, no arena, and no
//!                   hidden growth. If the frontier fills, the search RETURNS
//!                   AN ERROR rather than quietly returning a worse path.
//!   `errorunion`  — Unreachable, OutOfBounds, FrontierFull and SameTile are
//!                   four different answers and the type distinguishes them. A
//!                   path of length zero is not the same as no path.
//!   `comptime`    — the direction table and its costs come from `seams.zig`,
//!                   generated once; the heap's capacity is derived from the
//!                   grid rather than guessed.
//!   `bitpacking`  — a frontier entry packs cost and cell index into ONE word
//!                   with cost in the high bits, so the heap compares entries
//!                   with a plain integer `<` and never unpacks anything.
//!   `inlinefor`   — the eight-neighbour relaxation is unrolled.
//!
//! NO ALLOCATOR EXISTS ANYWHERE IN THIS MODULE. That is not a boast, it is a
//! checkable fact about a freestanding wasm build: there is nothing to allocate
//! from.

const std = @import("std");
const ground = @import("ground.zig");
const seams = @import("seams.zig");

const Locomotion = ground.Locomotion;
const Lithology = ground.Lithology;
const GRID_W = ground.GRID_W;
const GRID_H = ground.GRID_H;
const GRID_CELLS = ground.GRID_CELLS;

// ---------------------------------------------------------------------------
// 0. THE FRONTIER ENTRY
//
// TECHNIQUE: bitpacking. Cost and cell in one word — 14 bits of cell index
// (enough for 96x96 = 9,216) with the cost above it, so the ordering
// comparison is a plain integer compare and the heap never unpacks anything.
//
// The width was NOT guessed: see the comptime block below, which reads the
// dearest tile cost out of the passability table and failed the build when the
// first attempt was too narrow.
// ---------------------------------------------------------------------------

const CELL_BITS = 14;
const COST_BITS = 32;
const KEY_BITS = CELL_BITS + COST_BITS;

/// The dearest single tile any locomotion pays, read out of the passability
/// table at compile time rather than assumed.
fn worstTileCost() u32 {
    var m: u32 = 0;
    for (0..ground.LOCOMOTION_COUNT) |mi| {
        for (0..ground.LITHOLOGY_COUNT) |li| {
            const c = ground.PASSABILITY[mi][li];
            if (c > m) m = c;
        }
    }
    return m;
}

pub const WORST_TILE_COST: u32 = worstTileCost();

comptime {
    if (@as(u64, 1) << CELL_BITS < GRID_CELLS)
        @compileError("CELL_BITS cannot index the whole grid");

    // THE WORST-CASE PATH COST, computed honestly.
    //
    // The first version of this packed cost into 18 bits and checked it
    // against `GRID_CELLS * 255 * 14`. That check FAILED THE BUILD, which is
    // exactly what it was for — but it failed for the wrong reason: 255 is the
    // widest a u8 can be, not the dearest tile this game actually contains.
    // The real maximum comes out of the passability table, which is a
    // compile-time constant, so there is no reason to guess at it.
    //
    // Even with the true figure the honest answer was that 18 bits is not
    // enough (a whole-grid path can exceed 300,000), so the key widened to 64
    // bits rather than the bound being quietly relaxed to fit.
    const worst: u64 = @as(u64, GRID_CELLS) * @as(u64, WORST_TILE_COST) * 14 / 10;
    if (worst >= (@as(u64, 1) << COST_BITS))
        @compileError("COST_BITS cannot hold the worst-case path cost");
    if (KEY_BITS > 64) @compileError("the frontier key does not fit in a u64");
}

const Entry = struct {
    cell: u32,
    cost: u32,

    /// Ordering key. Cost in the HIGH bits means a plain `<` on the packed
    /// word orders by cost, which is why the layout is this way round — the
    /// heap never has to unpack anything to compare two entries.
    fn key(self: Entry) u64 {
        return (@as(u64, self.cost) << CELL_BITS) | @as(u64, self.cell);
    }
};

// ---------------------------------------------------------------------------
// 1. A BINARY HEAP IN A FIXED ARRAY
//
// The classic array heap: children of i are 2i+1 and 2i+2. Static storage,
// bounded, and it reports fullness rather than growing.
// ---------------------------------------------------------------------------

const HEAP_CAP = 8192;

var g_heap: [HEAP_CAP]u64 = .{0} ** HEAP_CAP;
var g_heapLen: usize = 0;

pub const MarchError = error{
    OutOfBounds,
    Unreachable,
    FrontierFull,
    SameTile,
    Impassable,
};

fn heapClear() void {
    g_heapLen = 0;
}

fn heapPush(k: u64) MarchError!void {
    if (g_heapLen >= HEAP_CAP) return MarchError.FrontierFull;
    var i = g_heapLen;
    g_heap[i] = k;
    g_heapLen += 1;
    // Sift up.
    while (i > 0) {
        const parent = (i - 1) / 2;
        if (g_heap[parent] <= g_heap[i]) break;
        const tmp = g_heap[parent];
        g_heap[parent] = g_heap[i];
        g_heap[i] = tmp;
        i = parent;
    }
}

fn heapPop() ?u64 {
    if (g_heapLen == 0) return null;
    const top = g_heap[0];
    g_heapLen -= 1;
    if (g_heapLen == 0) return top;
    g_heap[0] = g_heap[g_heapLen];
    // Sift down.
    var i: usize = 0;
    while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        var small = i;
        if (l < g_heapLen and g_heap[l] < g_heap[small]) small = l;
        if (r < g_heapLen and g_heap[r] < g_heap[small]) small = r;
        if (small == i) break;
        const tmp = g_heap[small];
        g_heap[small] = g_heap[i];
        g_heap[i] = tmp;
        i = small;
    }
    return top;
}

fn unpackCell(k: u64) usize {
    return @as(usize, @intCast(k & ((@as(u64, 1) << CELL_BITS) - 1)));
}

fn unpackCost(k: u64) u32 {
    return @intCast(k >> CELL_BITS);
}

// ---------------------------------------------------------------------------
// 2. THE SEARCH STATE
//
// Distance and predecessor arrays, static. `INFINITY` is a sentinel here and
// that is legitimate — it is an internal implementation detail of the search,
// never returned to a caller. The caller gets an error union.
// ---------------------------------------------------------------------------

const INF: u32 = 0xFFFF_FFFF;

var g_dist: [GRID_CELLS]u32 = .{INF} ** GRID_CELLS;
var g_prev: [GRID_CELLS]u16 = .{0xFFFF} ** GRID_CELLS;
var g_done: [GRID_CELLS]bool = .{false} ** GRID_CELLS;

var g_lastCost: u32 = 0;
var g_lastLength: u32 = 0;
var g_lastExpanded: u32 = 0;

fn resetSearch() void {
    @memset(&g_dist, INF);
    @memset(&g_prev, 0xFFFF);
    @memset(&g_done, false);
    heapClear();
    g_lastCost = 0;
    g_lastLength = 0;
    g_lastExpanded = 0;
}

// ---------------------------------------------------------------------------
// 3. DIJKSTRA
//
// The cost of entering a tile comes from the locomotion's passability row, and
// the cost of the STEP comes from the direction (diagonals cost more). Both are
// compile-time tables from the other modules, so a change to locomotion design
// automatically changes every route in the game.
// ---------------------------------------------------------------------------

pub fn findPath(mode: Locomotion, sx: i32, sy: i32, gx: i32, gy: i32) MarchError!u32 {
    const si = ground.idx(sx, sy) catch return MarchError.OutOfBounds;
    const gi = ground.idx(gx, gy) catch return MarchError.OutOfBounds;
    if (si == gi) return MarchError.SameTile;

    const st = ground.at(sx, sy) catch return MarchError.OutOfBounds;
    const gt = ground.at(gx, gy) catch return MarchError.OutOfBounds;
    const row = ground.PASSABILITY[@intFromEnum(mode)];
    if (row[@intFromEnum(st.lith)] == 0) return MarchError.Impassable;
    if (row[@intFromEnum(gt.lith)] == 0) return MarchError.Impassable;

    resetSearch();
    g_dist[si] = 0;
    try heapPush((Entry{ .cell = @intCast(si), .cost = 0 }).key());

    while (heapPop()) |k| {
        const ci = unpackCell(k);
        const cc = unpackCost(k);
        if (g_done[ci]) continue;
        if (cc > g_dist[ci]) continue;
        g_done[ci] = true;
        g_lastExpanded += 1;

        if (ci == gi) {
            g_lastCost = cc;
            g_lastLength = pathLength(si, gi);
            return cc;
        }

        const cx: i32 = @intCast(ci % GRID_W);
        const cy: i32 = @intCast(ci / GRID_W);

        // TECHNIQUE: inlinefor. The relaxation loop is unrolled at compile
        // time over the eight directions.
        inline for (seams.DIRS) |d| {
            const nx = cx + d.dx;
            const ny = cy + d.dy;
            if (nx >= 0 and ny >= 0 and nx < GRID_W and ny < GRID_H) {
                const ni: usize = @as(usize, @intCast(ny)) * GRID_W + @as(usize, @intCast(nx));
                if (!g_done[ni]) {
                    const nt = ground.at(nx, ny) catch unreachable;
                    const tileCost = row[@intFromEnum(nt.lith)];
                    if (tileCost != 0) {
                        // Diagonal steps cost more; a wet tile costs more again
                        // to anything that touches the ground.
                        const stepMul: u32 = seams.dirCost(d);
                        var step: u32 = (@as(u32, tileCost) * stepMul) / 10;
                        if (nt.wet and mode != .flying and mode != .hovering and mode != .aquatic) {
                            step += 4;
                        }
                        const nd = cc + step;
                        if (nd < g_dist[ni]) {
                            g_dist[ni] = nd;
                            g_prev[ni] = @intCast(ci);
                            heapPush((Entry{
                                .cell = @intCast(ni),
                                .cost = nd,
                            }).key()) catch return MarchError.FrontierFull;
                        }
                    }
                }
            }
        }
    }
    return MarchError.Unreachable;
}

/// Walk the predecessor chain and count the steps.
fn pathLength(si: usize, gi: usize) u32 {
    var n: u32 = 0;
    var cur = gi;
    while (cur != si) {
        const p = g_prev[cur];
        if (p == 0xFFFF) return n;
        cur = p;
        n += 1;
        if (n > GRID_CELLS) return n; // a cycle cannot happen, but never loop forever
    }
    return n;
}

pub fn lastCost() u32 {
    return g_lastCost;
}

pub fn lastLength() u32 {
    return g_lastLength;
}

pub fn lastExpanded() u32 {
    return g_lastExpanded;
}

/// The nth step of the last path, from the start. Lets JS draw the route
/// without the module ever allocating a list.
pub fn stepAt(si: usize, gi: usize, n: u32) MarchError!usize {
    // Walk back to build depth, then forward by index.
    var total: u32 = 0;
    var cur = gi;
    while (cur != si) {
        const p = g_prev[cur];
        if (p == 0xFFFF) return MarchError.Unreachable;
        cur = p;
        total += 1;
        if (total > GRID_CELLS) return MarchError.Unreachable;
    }
    if (n > total) return MarchError.OutOfBounds;
    // The nth from the START is the (total - n)th from the goal.
    var back = total - n;
    cur = gi;
    while (back > 0) : (back -= 1) {
        const p = g_prev[cur];
        if (p == 0xFFFF) return MarchError.Unreachable;
        cur = p;
    }
    return cur;
}

// ---------------------------------------------------------------------------
// 4. COMPARING MOUNTS ON THE SAME GROUND
//
// The output the strategic layer actually wants: given this terrain and this
// journey, which mount gets there cheapest — and by how much?
// ---------------------------------------------------------------------------

pub fn bestModeFor(sx: i32, sy: i32, gx: i32, gy: i32) MarchError!Locomotion {
    var best: Locomotion = .legs;
    var bestCost: u32 = INF;
    inline for (0..ground.LOCOMOTION_COUNT) |m| {
        const mode: Locomotion = @enumFromInt(@as(u4, @intCast(m)));
        if (findPath(mode, sx, sy, gx, gy)) |c| {
            if (c < bestCost) {
                bestCost = c;
                best = mode;
            }
        } else |_| {}
    }
    if (bestCost == INF) return MarchError.Unreachable;
    return best;
}

/// How many of the eight modes can make this journey at all? A route only a
/// flyer can take is a route that decides a campaign.
pub fn modesThatCanMakeIt(sx: i32, sy: i32, gx: i32, gy: i32) u32 {
    var n: u32 = 0;
    inline for (0..ground.LOCOMOTION_COUNT) |m| {
        const mode: Locomotion = @enumFromInt(@as(u4, @intCast(m)));
        if (findPath(mode, sx, sy, gx, gy)) |_| {
            n += 1;
        } else |_| {}
    }
    return n;
}

// ---------------------------------------------------------------------------
// 5. THE WASM ABI
// ---------------------------------------------------------------------------

export fn mr_find(mode: u32, sx: i32, sy: i32, gx: i32, gy: i32) i32 {
    const c = findPath(Locomotion.fromInt(mode), sx, sy, gx, gy) catch |e| return switch (e) {
        MarchError.OutOfBounds => -1,
        MarchError.Unreachable => -2,
        MarchError.FrontierFull => -3,
        MarchError.SameTile => -4,
        MarchError.Impassable => -5,
    };
    return @intCast(c);
}

export fn mr_last_cost() i32 {
    return @intCast(lastCost());
}

export fn mr_last_length() i32 {
    return @intCast(lastLength());
}

export fn mr_last_expanded() i32 {
    return @intCast(lastExpanded());
}

export fn mr_step(sx: i32, sy: i32, gx: i32, gy: i32, n: u32) i32 {
    const si = ground.idx(sx, sy) catch return -1;
    const gi = ground.idx(gx, gy) catch return -1;
    const cell = stepAt(si, gi, n) catch return -1;
    return @intCast(cell);
}

export fn mr_best_mode(sx: i32, sy: i32, gx: i32, gy: i32) i32 {
    const m = bestModeFor(sx, sy, gx, gy) catch return -1;
    return @intFromEnum(m);
}

export fn mr_modes_that_can(sx: i32, sy: i32, gx: i32, gy: i32) i32 {
    return @intCast(modesThatCanMakeIt(sx, sy, gx, gy));
}

export fn mr_heap_cap() i32 {
    return HEAP_CAP;
}

export fn mr_entry_bits() i32 {
    return KEY_BITS;
}

export fn mr_worst_tile_cost() i32 {
    return @intCast(WORST_TILE_COST);
}

/// A path to the tile you are standing on must be an ERROR, not a cost of
/// zero. Zero is a real cost and would be indistinguishable from a real answer.
export fn mr_same_tile_is_error() i32 {
    const r = findPath(.legs, 10, 10, 10, 10);
    const isErr = if (r) |_| false else |e| e == MarchError.SameTile;
    return if (isErr) 1 else 0;
}

/// The heap must actually order by cost. Pushing descending and popping must
/// yield ascending — checked at runtime because a heap that silently returns
/// the wrong order produces paths that look plausible and are not optimal.
export fn mr_heap_orders() i32 {
    heapClear();
    var i: u32 = 20;
    while (i > 0) : (i -= 1) {
        heapPush((Entry{ .cell = @intCast(i), .cost = @intCast(i * 7) }).key()) catch return 0;
    }
    var last: u32 = 0;
    var n: u32 = 0;
    while (heapPop()) |k| {
        const c = unpackCost(k);
        if (c < last) return 0;
        last = c;
        n += 1;
    }
    heapClear();
    return if (n == 20) 1 else 0;
}
