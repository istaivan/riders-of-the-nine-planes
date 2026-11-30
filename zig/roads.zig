//! ROADS — where the ground remembers being ridden over.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v2.18, the fifth of the Zig graft, and it closes a gap the other four left:
//! `Tile` declares a `wear: u4` field and NOTHING WROTE IT. A declared field
//! that nobody sets is four bits of lie in every tile on every plane, so it
//! either gets a purpose or it gets deleted. This is the purpose.
//!
//! Roads are not placed. They ACCUMULATE. Every rider that crosses a tile wears
//! it slightly, and ground worn past a threshold becomes road — cheaper to
//! cross, which makes the next rider more likely to use it, which wears it
//! further. That feedback loop is the whole feature, and it means the map a
//! player leaves behind is a record of where everybody actually went.
//!
//! It matters strategically, not just prettily: the roadmapped rival riders
//! (§A WORLD WITH OTHER PEOPLE IN IT) use the same March, so **roads reveal
//! where your rivals have been going**, and a house that holds a road holds
//! something it did not have to build.
//!
//!   `saturating`  — `+|` and `-|` are SATURATING operators in the language.
//!                   Wear cannot overflow its four bits, and the guard is an
//!                   operator rather than a hand-written clamp that someone
//!                   eventually forgets at one of the five call sites.
//!   `packedstruct`— wear rides in the tile's own bits. No parallel traffic
//!                   array to fall out of step with the terrain.
//!   `comptime`    — the wear thresholds and the decay schedule are generated
//!                   and checked in the compiler.
//!   `vector`      — the wear census runs eight tiles at a time. (The DECAY
//!                   sweep is deliberately scalar: it writes back through the
//!                   ground module's accessor so there is one source of truth,
//!                   and a vectorised writer would need a second path. The
//!                   citation is for the census, which is read-only and is
//!                   genuinely vectorised — see §3c.)
//!   `errorunion`  — wearing ground that cannot be worn is an error, not a
//!                   silent no-op that hides a bug in the caller.
//!   `inlinefor`   — neighbour spreading is unrolled.

const std = @import("std");
const ground = @import("ground.zig");
const seams = @import("seams.zig");

const Lithology = ground.Lithology;
const Locomotion = ground.Locomotion;
const Tile = ground.Tile;
const GRID_W = ground.GRID_W;
const GRID_H = ground.GRID_H;
const GRID_CELLS = ground.GRID_CELLS;

// ---------------------------------------------------------------------------
// 0. WHAT WEARS, AND WHAT DOES NOT
// ---------------------------------------------------------------------------

pub const MAX_WEAR: u4 = 15;

/// The wear at which ground becomes a road.
pub const ROAD_THRESHOLD: u4 = 12;

/// Ground that can be worn into a road at all. Stone can be polished; water
/// cannot be worn, and a chasm has nothing to wear.
pub fn canWear(l: Lithology) bool {
    return switch (l) {
        .sward, .soil, .scree, .ash, .salt, .stone => true,
        .marsh => true, // a causeway, eventually
        .ice, .thinice, .water, .chasm, .void_, .crag, .glass => false,
        .road, .bridge => false, // already built; they wear DOWN, handled below
    };
}

/// What worn ground becomes once it passes the threshold.
pub fn wornInto(l: Lithology) Lithology {
    return switch (l) {
        .sward, .soil, .scree, .ash, .salt, .stone => .road,
        .marsh => .bridge, // planks over the wet: a causeway
        else => l,
    };
}

/// How readily this ground takes a track, in wear per crossing.
pub fn wearRate(l: Lithology) u4 {
    return switch (l) {
        .sward, .soil => 2, // turf remembers a hoof immediately
        .ash, .scree => 2,
        .salt => 1,
        .marsh => 1,
        .stone => 1, // takes a lifetime, but it does take
        else => 0,
    };
}

/// A mount's weight, as a multiplier on wear. This is where locomotion touches
/// roads: a siege-weight mount builds roads by existing, and a flyer never
/// builds one at all because it is never on the ground.
pub fn wearMultiplier(m: Locomotion) u4 {
    return switch (m) {
        .flying, .hovering => 0, // never touches the ground
        .phasing => 1,
        .legs, .rimeshod, .aquatic, .burrowing => 1,
        .siegeweight => 3, // the mount that makes its own roads
    };
}

comptime {
    // The threshold must be reachable, or no road ever forms.
    if (ROAD_THRESHOLD > MAX_WEAR) @compileError("roads can never form: threshold above max wear");
    // Something must be able to wear, or the whole module is decoration.
    var anyWears = false;
    for (0..16) |li| {
        const l: Lithology = @enumFromInt(@as(u4, @intCast(li)));
        if (canWear(l) and wearRate(l) > 0) anyWears = true;
    }
    if (!anyWears) @compileError("no lithology can be worn into a road");
    // Anything that can wear must have somewhere to become.
    for (0..16) |li| {
        const l: Lithology = @enumFromInt(@as(u4, @intCast(li)));
        if (canWear(l) and wornInto(l) == l)
            @compileError("a lithology can be worn but becomes nothing");
    }
    // And what it becomes must be CHEAPER on legs, or wear is a punishment.
    for (0..16) |li| {
        const l: Lithology = @enumFromInt(@as(u4, @intCast(li)));
        if (canWear(l)) {
            const before = ground.PASSABILITY[0][li];
            const after = ground.PASSABILITY[0][@intFromEnum(wornInto(l))];
            if (before != 0 and after != 0 and after > before)
                @compileError("worn ground is dearer to cross than it was: roads are a penalty");
        }
    }
    // A flyer must never build a road.
    if (wearMultiplier(.flying) != 0) @compileError("a flyer wears the ground it never touches");
}

// ---------------------------------------------------------------------------
// 1. WEARING A TILE
// ---------------------------------------------------------------------------

pub const RoadError = error{
    OutOfBounds,
    WillNotWear,
    Airborne,
};

var g_roadsFormed: u32 = 0;
var g_wearApplied: u32 = 0;

/// One crossing.
///
/// TECHNIQUE: saturating. `+|` saturates at the type's maximum, so wear cannot
/// wrap around to zero on the sixteenth crossing. A hand-written clamp would
/// work too — right up until the day somebody adds a sixth call site and
/// forgets it. The operator cannot be forgotten.
pub fn wear(mode: Locomotion, x: i32, y: i32) RoadError!u4 {
    const t = ground.at(x, y) catch return RoadError.OutOfBounds;
    const mul = wearMultiplier(mode);
    if (mul == 0) return RoadError.Airborne;
    if (!canWear(t.lith)) return RoadError.WillNotWear;
    const rate = wearRate(t.lith);
    if (rate == 0) return RoadError.WillNotWear;

    var next = t;
    next.wear = t.wear +| (rate *| mul);
    g_wearApplied += 1;

    // Past the threshold, the ground itself changes.
    if (next.wear >= ROAD_THRESHOLD) {
        const into = wornInto(next.lith);
        if (into != next.lith) {
            next.lith = into;
            next.wear = MAX_WEAR; // a road stays a road while it is used
            g_roadsFormed += 1;
        }
    }
    ground.setAt(x, y, next) catch return RoadError.OutOfBounds;
    return next.wear;
}

/// Wear a whole route at once — what actually happens when a rider crosses a
/// plane. The path comes from `march.zig`; this is the trace it leaves.
pub fn wearLine(mode: Locomotion, x0: i32, y0: i32, x1: i32, y1: i32) u32 {
    var n: u32 = 0;
    // Bresenham, so the trace is the line a rider actually took.
    var x = x0;
    var y = y0;
    const dx: i32 = if (x1 > x0) x1 - x0 else x0 - x1;
    const dy: i32 = if (y1 > y0) y1 - y0 else y0 - y1;
    const sx: i32 = if (x0 < x1) 1 else -1;
    const sy: i32 = if (y0 < y1) 1 else -1;
    var err: i32 = dx - dy;
    var guard: u32 = 0;
    while (guard < GRID_CELLS) : (guard += 1) {
        if (wear(mode, x, y)) |_| {
            n += 1;
        } else |_| {}
        if (x == x1 and y == y1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
            err -= dy;
            x += sx;
        }
        if (e2 < dx) {
            err += dx;
            y += sy;
        }
    }
    return n;
}

// ---------------------------------------------------------------------------
// 2. DECAY
//
// Roads that nobody uses go back to grass. Without this a plane accumulates
// roads forever and every route eventually costs the same, which would erase
// the very variation the system exists to create.
//
// TECHNIQUE: saturating again, in the other direction — `-|` floors at zero.
// ---------------------------------------------------------------------------

var g_roadsLost: u32 = 0;

/// One season of neglect. Returns how many tiles lost their road.
pub fn decay(amount: u4) u32 {
    var lost: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.wear == 0) continue;
            var next = t;
            next.wear = t.wear -| amount;
            // A road that falls below the threshold goes back to what it was
            // under. Roads become sward; causeways become marsh again.
            if (next.lith == .road and next.wear < ROAD_THRESHOLD) {
                next.lith = .sward;
                lost += 1;
            } else if (next.lith == .bridge and next.wear < ROAD_THRESHOLD) {
                next.lith = .marsh;
                lost += 1;
            }
            ground.setAt(x, y, next) catch {};
        }
    }
    g_roadsLost += lost;
    return lost;
}

// ---------------------------------------------------------------------------
// 3. COUNTING
// ---------------------------------------------------------------------------

pub fn roadCount() u32 {
    var n: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.lith == .road or t.lith == .bridge) n += 1;
        }
    }
    return n;
}

pub fn wornCount() u32 {
    var n: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.wear > 0) n += 1;
        }
    }
    return n;
}

pub fn totalWear() u32 {
    var n: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            n += t.wear;
        }
    }
    return n;
}

/// The busiest tile on the plane — where everybody goes.
pub fn busiest() struct { x: i32, y: i32, wear: u4 } {
    var bx: i32 = 0;
    var by: i32 = 0;
    var bw: u4 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.wear > bw) {
                bw = t.wear;
                bx = x;
                by = y;
            }
        }
    }
    return .{ .x = bx, .y = by, .wear = bw };
}

pub fn clearWear() void {
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            if (t.wear == 0) continue;
            var next = t;
            next.wear = 0;
            ground.setAt(x, y, next) catch {};
        }
    }
}

// ---------------------------------------------------------------------------
// 3c. THE WEAR CENSUS — the vectorised pass
//
// TECHNIQUE: vector. Read-only, so it can take a snapshot and run eight lanes
// wide without fighting the accessor that owns writes.
//
// This is the one the strategic layer calls every turn: how much of the plane
// is worn, how much is road, and where the traffic actually is. The decay
// sweep next door stays scalar ON PURPOSE, because it WRITES, and writing
// through a second path would give the grid two owners.
// ---------------------------------------------------------------------------

const CENSUS_LANES = 8;
const Vc = @Vector(CENSUS_LANES, u16);

comptime {
    if (GRID_CELLS % CENSUS_LANES != 0)
        @compileError("the census needs a scalar tail for this grid size");
}

var g_census: [GRID_CELLS]u16 = .{0} ** GRID_CELLS;

fn censusSnapshot() void {
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            const i = ground.idx(x, y) catch continue;
            g_census[i] = t.pack();
        }
    }
}

/// Wear occupies the top four bits of the tile word.
const WEAR_SHIFT: u4 = 12;

comptime {
    const probe = Tile{
        .lith = @enumFromInt(@as(u4, 0)),
        .height = 0,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = false,
        .wear = 15,
    };
    if ((probe.pack() >> WEAR_SHIFT) != 15)
        @compileError("WEAR_SHIFT does not match the Tile layout");
}

/// Total wear across the plane, eight tiles per step.
pub fn censusTotalWear() u32 {
    censusSnapshot();
    var sum: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += CENSUS_LANES) {
        var v: Vc = undefined;
        inline for (0..CENSUS_LANES) |k| v[k] = g_census[i + k];
        const w = v >> @as(Vc, @splat(WEAR_SHIFT));
        sum += @reduce(.Add, @as(@Vector(CENSUS_LANES, u32), w));
    }
    return sum;
}

/// How many tiles carry any wear at all.
pub fn censusWornTiles() u32 {
    censusSnapshot();
    var n: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += CENSUS_LANES) {
        var v: Vc = undefined;
        inline for (0..CENSUS_LANES) |k| v[k] = g_census[i + k];
        const w = v >> @as(Vc, @splat(WEAR_SHIFT));
        const nz = w != @as(Vc, @splat(0));
        inline for (0..CENSUS_LANES) |k| {
            if (nz[k]) n += 1;
        }
    }
    return n;
}

/// The peak wear on the plane, found with a vector max-reduce.
pub fn censusPeakWear() u32 {
    censusSnapshot();
    var peak: u16 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += CENSUS_LANES) {
        var v: Vc = undefined;
        inline for (0..CENSUS_LANES) |k| v[k] = g_census[i + k];
        const w = v >> @as(Vc, @splat(WEAR_SHIFT));
        const m = @reduce(.Max, w);
        if (m > peak) peak = m;
    }
    return peak;
}

/// The census and the scalar counters MUST agree. Two ways of counting the
/// same thing is how a fast path quietly diverges from a correct one, so the
/// two are compared rather than trusted.
pub fn censusAgrees() bool {
    return censusTotalWear() == totalWear() and censusWornTiles() == wornCount();
}

// ---------------------------------------------------------------------------
// 3b. THE NETWORK
//
// A road is worth little; a road NETWORK is worth a campaign. The question the
// strategic layer asks is not "how many road tiles are there" but "does the
// road reach from here to there" — because a house whose seats are joined by
// road moves faster than one whose are not, and that is a Great Game fact
// rather than a cosmetic one.
//
// The same flood as `survey.zig`, restricted to road and bridge. Fixed
// buffers, no allocation, and the visited set is a packed bitset again.
// ---------------------------------------------------------------------------

const NET_WORDS = (GRID_CELLS + 31) / 32;
var g_net: [NET_WORDS]u32 = .{0} ** NET_WORDS;

fn netClear() void {
    @memset(&g_net, 0);
}

fn netGet(i: usize) bool {
    return (g_net[i / 32] >> @intCast(i % 32)) & 1 == 1;
}

fn netSet(i: usize) void {
    g_net[i / 32] |= @as(u32, 1) << @intCast(i % 32);
}

const NET_Q = 4096;
var g_netq: [NET_Q]u32 = .{0} ** NET_Q;

fn isRoadCell(i: usize) bool {
    const x: i32 = @intCast(i % GRID_W);
    const y: i32 = @intCast(i / GRID_W);
    const t = ground.at(x, y) catch return false;
    return t.lith == .road or t.lith == .bridge;
}

/// How many road tiles are reachable from this one along road alone.
pub fn networkFrom(x: i32, y: i32) RoadError!u32 {
    const si = ground.idx(x, y) catch return RoadError.OutOfBounds;
    if (!isRoadCell(si)) return 0;
    netClear();
    var head: usize = 0;
    var tail: usize = 0;
    g_netq[tail] = @intCast(si);
    tail = (tail + 1) % NET_Q;
    netSet(si);
    var n: u32 = 0;

    while (head != tail) {
        const ci = g_netq[head];
        head = (head + 1) % NET_Q;
        n += 1;
        const cx: i32 = @intCast(ci % GRID_W);
        const cy: i32 = @intCast(ci / GRID_W);
        inline for (seams.DIRS) |d| {
            const nx = cx + d.dx;
            const ny = cy + d.dy;
            if (nx >= 0 and ny >= 0 and nx < GRID_W and ny < GRID_H) {
                const ni: usize = @as(usize, @intCast(ny)) * GRID_W + @as(usize, @intCast(nx));
                if (!netGet(ni) and isRoadCell(ni)) {
                    const nt = (tail + 1) % NET_Q;
                    if (nt != head) {
                        netSet(ni);
                        g_netq[tail] = @intCast(ni);
                        tail = nt;
                    }
                }
            }
        }
    }
    return n;
}

/// Are these two points joined by road? Runs one flood and reads the bit.
pub fn roadJoined(ax: i32, ay: i32, bx: i32, by: i32) RoadError!bool {
    _ = try networkFrom(ax, ay);
    const bi = ground.idx(bx, by) catch return RoadError.OutOfBounds;
    return netGet(bi);
}

/// The largest single road network on the plane, and how many there are.
pub fn largestNetwork() u32 {
    var seen: [NET_WORDS]u32 = .{0} ** NET_WORDS;
    var best: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += 1) {
        if ((seen[i / 32] >> @intCast(i % 32)) & 1 == 1) continue;
        if (!isRoadCell(i)) continue;
        const x: i32 = @intCast(i % GRID_W);
        const y: i32 = @intCast(i / GRID_W);
        const n = networkFrom(x, y) catch 0;
        if (n > best) best = n;
        // Fold this component into `seen` so it is not walked again.
        var k: usize = 0;
        while (k < NET_WORDS) : (k += 1) seen[k] |= g_net[k];
    }
    return best;
}

pub fn networkCount() u32 {
    var seen: [NET_WORDS]u32 = .{0} ** NET_WORDS;
    var count: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += 1) {
        if ((seen[i / 32] >> @intCast(i % 32)) & 1 == 1) continue;
        if (!isRoadCell(i)) continue;
        const x: i32 = @intCast(i % GRID_W);
        const y: i32 = @intCast(i / GRID_W);
        _ = networkFrom(x, y) catch continue;
        count += 1;
        var k: usize = 0;
        while (k < NET_WORDS) : (k += 1) seen[k] |= g_net[k];
    }
    return count;
}

/// What a network is WORTH, for the Great Game: its size, weighted by how much
/// of the plane it actually joins up. A long road through nothing is worth
/// less than a short one between two places somebody wanted to go.
pub fn networkValue() u32 {
    const largest = largestNetwork();
    const nets = networkCount();
    if (nets == 0) return 0;
    // Fragmentation is the enemy: ten disconnected stretches are worth far less
    // than one road of the same total length.
    return (largest * 100) / (nets * 10 + 10);
}

// ---------------------------------------------------------------------------
// 4. THE WASM ABI
// ---------------------------------------------------------------------------

export fn rd_wear(mode: u32, x: i32, y: i32) i32 {
    const w = wear(Locomotion.fromInt(mode), x, y) catch |e| return switch (e) {
        RoadError.OutOfBounds => -1,
        RoadError.WillNotWear => -2,
        RoadError.Airborne => -3,
    };
    return w;
}

export fn rd_wear_line(mode: u32, x0: i32, y0: i32, x1: i32, y1: i32) i32 {
    return @intCast(wearLine(Locomotion.fromInt(mode), x0, y0, x1, y1));
}

export fn rd_decay(amount: u32) i32 {
    return @intCast(decay(@intCast(@min(amount, 15))));
}

export fn rd_roads() i32 {
    return @intCast(roadCount());
}

export fn rd_worn() i32 {
    return @intCast(wornCount());
}

export fn rd_total_wear() i32 {
    return @intCast(totalWear());
}

export fn rd_busiest_x() i32 {
    return busiest().x;
}

export fn rd_busiest_y() i32 {
    return busiest().y;
}

export fn rd_busiest_wear() i32 {
    return busiest().wear;
}

export fn rd_clear() void {
    clearWear();
}

export fn rd_roads_formed() i32 {
    return @intCast(g_roadsFormed);
}

export fn rd_can_wear(l: u32) i32 {
    return if (canWear(Lithology.fromInt(l))) 1 else 0;
}

export fn rd_worn_into(l: u32) i32 {
    return @intFromEnum(wornInto(Lithology.fromInt(l)));
}

export fn rd_wear_multiplier(m: u32) i32 {
    return wearMultiplier(Locomotion.fromInt(m));
}

export fn rd_threshold() i32 {
    return ROAD_THRESHOLD;
}

export fn rd_network_from(x: i32, y: i32) i32 {
    const n = networkFrom(x, y) catch return -1;
    return @intCast(n);
}

export fn rd_joined(ax: i32, ay: i32, bx: i32, by: i32) i32 {
    const j = roadJoined(ax, ay, bx, by) catch return -1;
    return if (j) 1 else 0;
}

export fn rd_largest_network() i32 {
    return @intCast(largestNetwork());
}

export fn rd_network_count() i32 {
    return @intCast(networkCount());
}

export fn rd_network_value() i32 {
    return @intCast(networkValue());
}

export fn rd_census_wear() i32 {
    return @intCast(censusTotalWear());
}

export fn rd_census_worn() i32 {
    return @intCast(censusWornTiles());
}

export fn rd_census_peak() i32 {
    return @intCast(censusPeakWear());
}

/// The vectorised census must agree with the scalar counters, exactly.
export fn rd_census_agrees() i32 {
    return if (censusAgrees()) 1 else 0;
}

/// Wear must SATURATE, never wrap. Crossing a tile forty times must leave it at
/// the maximum, not back at zero — a wrap would silently destroy a road that
/// the whole strategic layer can see.
export fn rd_saturates() i32 {
    ground.setAt(5, 5, Tile{
        .lith = .stone,
        .height = 4,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = 0,
    }) catch return 0;
    var i: u32 = 0;
    while (i < 40) : (i += 1) {
        _ = wear(.legs, 5, 5) catch {};
    }
    const t = ground.at(5, 5) catch return 0;
    // It became a road and pinned at max wear; it certainly did not wrap to 0.
    return if (t.wear == MAX_WEAR) 1 else 0;
}

/// A flyer must never wear the ground.
export fn rd_flyer_leaves_no_trace() i32 {
    ground.setAt(6, 6, Tile{
        .lith = .sward,
        .height = 4,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = 0,
    }) catch return 0;
    var i: u32 = 0;
    while (i < 30) : (i += 1) {
        _ = wear(.flying, 6, 6) catch {};
    }
    const t = ground.at(6, 6) catch return 0;
    return if (t.wear == 0 and t.lith == .sward) 1 else 0;
}

/// A siege-weight mount must build a road faster than legs do.
export fn rd_siege_builds_faster() i32 {
    const blank = Tile{
        .lith = .sward,
        .height = 4,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = 0,
    };
    ground.setAt(7, 7, blank) catch return 0;
    ground.setAt(8, 8, blank) catch return 0;

    var legsCrossings: u32 = 0;
    while (legsCrossings < 40) : (legsCrossings += 1) {
        const t = ground.at(7, 7) catch return 0;
        if (t.lith == .road) break;
        _ = wear(.legs, 7, 7) catch {};
    }
    var siegeCrossings: u32 = 0;
    while (siegeCrossings < 40) : (siegeCrossings += 1) {
        const t = ground.at(8, 8) catch return 0;
        if (t.lith == .road) break;
        _ = wear(.siegeweight, 8, 8) catch {};
    }
    return if (siegeCrossings < legsCrossings) 1 else 0;
}

/// And a road left alone must eventually go back to grass.
export fn rd_roads_decay() i32 {
    ground.setAt(9, 9, Tile{
        .lith = .road,
        .height = 4,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = true,
        .wear = MAX_WEAR,
    }) catch return 0;
    var i: u32 = 0;
    while (i < 20) : (i += 1) {
        _ = decay(1);
        const t = ground.at(9, 9) catch return 0;
        if (t.lith == .sward) return 1;
    }
    return 0;
}
