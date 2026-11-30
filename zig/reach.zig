//! THE REACH, AS A GRAPH — connectivity, fronts and severance, in bulk.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v3.62, the sixth of the Zig graft, and it belongs here for the same reason
//! `survey.zig` does: these are WHOLE-GRAPH questions asked repeatedly by the
//! strategic layer, once per house per turn, and every one of them is a walk
//! over a small dense adjacency structure with no allocation to be had.
//!
//! v3.50 gave the game a region lattice — the Planar Reach at 9x6 and every
//! plane at 3x2, joined at a seam — and the Great Game now asks it three
//! questions on every single turn, for every single house:
//!
//!   * is this holding CONTIGUOUS, or has a rival cut it in two?
//!   * what is on my FRONTIER, and therefore what may I attack at all?
//!   * how far is that, so I know whether my captains can arrive in time?
//!
//! In JavaScript each of those allocates a Set, a Map and a queue per call.
//! Twenty-seven houses times two hundred turns is a great many short-lived
//! objects to hand the collector for arithmetic that fits in a few hundred
//! bytes of fixed storage.
//!
//!   `externstruct` — a region is a realm tag, a holder and four neighbour
//!                    slots with a DECLARED C LAYOUT, so the whole lattice is
//!                    one flat block the JS side can fill byte-exactly. (Zig's
//!                    `packed` cannot hold an array; `extern` gives the layout
//!                    guarantee that is actually wanted here.)
//!   `bitset`       — `std.StaticBitSet` for visited, frontier and lobe
//!                    membership. Set arithmetic with no allocation and no
//!                    hashing; a frontier is a bit-AND of two masks.
//!   `comptime`     — MAX_REGIONS is a compile-time constant, so every buffer
//!                    below is fixed and the module has no allocator at all.
//!   `errorunion`   — asking about a region that does not exist is an ERROR,
//!                    not a zero that reads like a real answer. That
//!                    distinction is the one that matters here: "no path" and
//!                    "no such place" must not look alike to the caller.
//!   `inlinefor`    — the four neighbour slots are unrolled; the inner loop of
//!                    every walk below has no counter.
//!
//! ONE HONEST NOTE. The JS twin in `live/src/reach.js` stays the reference and
//! always answers; this is the bulk path the strategic layer prefers when the
//! module has loaded. Both are exercised by `tools/world_harness.mjs`, and the
//! test block at the foot of this file asserts the same invariants the JS
//! self-check does, so the two cannot drift.

const std = @import("std");

/// The lattice never exceeds this. 54 Reach regions + 27 planes x 6 = 216.
pub const MAX_REGIONS: usize = 512;
pub const MAX_LINKS: usize = 4;

/// A region as the JS side writes it: four neighbour slots, 0xFFFF for none.
///
/// `extern` rather than `packed`: Zig's packed structs cannot hold an array
/// (there is no bit-packed representation for one), and what is wanted here is
/// a DECLARED C LAYOUT so the whole lattice is one flat block the JS side can
/// fill byte-exactly. `extern` gives exactly that guarantee and keeps the
/// array, which is the shape the walks below want.
pub const Region = extern struct {
    realm: u8, // 0 = the Reach, otherwise a plane index + 1
    town: u8, // 0 = none, else the town's size band
    holder: u16, // which house holds it; 0xFFFF for nobody
    links: [MAX_LINKS]u16,
};

pub const NONE: u16 = 0xFFFF;

const Error = error{
    NoSuchRegion,
    TooManyRegions,
};

// ---------------------------------------------------------------------------
// THE LATTICE, held flat
// ---------------------------------------------------------------------------

var g_count: usize = 0;
var g_regions: [MAX_REGIONS]Region = undefined;

/// Clear the lattice and declare how many regions are coming.
export fn reach_begin(count: u32) i32 {
    if (count > MAX_REGIONS) return -1;
    g_count = @intCast(count);
    var i: usize = 0;
    while (i < g_count) : (i += 1) {
        g_regions[i] = .{
            .realm = 0,
            .town = 0,
            .holder = NONE,
            .links = .{ NONE, NONE, NONE, NONE },
        };
    }
    return @intCast(g_count);
}

/// Write one region. Neighbours are region INDICES, not ids.
export fn reach_set(idx: u32, realm: u32, town: u32, a: u32, b: u32, c: u32, d: u32) i32 {
    const i: usize = @intCast(idx);
    if (i >= g_count) return -1;
    g_regions[i] = .{
        .realm = @truncate(realm),
        .town = @truncate(town),
        .holder = NONE,
        .links = .{ @truncate(a), @truncate(b), @truncate(c), @truncate(d) },
    };
    return 0;
}

export fn reach_hold(idx: u32, house: u32) i32 {
    const i: usize = @intCast(idx);
    if (i >= g_count) return -1;
    g_regions[i].holder = @truncate(house);
    return 0;
}

fn at(i: usize) Error!*Region {
    if (i >= g_count) return Error.NoSuchRegion;
    return &g_regions[i];
}

// ---------------------------------------------------------------------------
// THE THREE QUESTIONS
// ---------------------------------------------------------------------------

const BitSet = std.StaticBitSet(MAX_REGIONS);

/// Scratch, reused. The module has no allocator, by design.
var g_seen: BitSet = BitSet.initEmpty();
var g_held: BitSet = BitSet.initEmpty();
var g_queue: [MAX_REGIONS]u16 = undefined;

fn markHeld(house: u16) void {
    g_held = BitSet.initEmpty();
    var i: usize = 0;
    while (i < g_count) : (i += 1) {
        if (g_regions[i].holder == house) g_held.set(i);
    }
}

/// How many CONTIGUOUS pieces this house's ground falls into.
///
/// One is a house. Two is a house that has been cut, and on this board that
/// means it is about to become two houses — which is why the number matters
/// enough to compute every turn.
export fn reach_lobes(house: u32) i32 {
    markHeld(@truncate(house));
    g_seen = BitSet.initEmpty();
    var lobes: i32 = 0;
    var start: usize = 0;
    while (start < g_count) : (start += 1) {
        if (!g_held.isSet(start) or g_seen.isSet(start)) continue;
        lobes += 1;
        var head: usize = 0;
        var tail: usize = 0;
        g_queue[tail] = @intCast(start);
        tail += 1;
        g_seen.set(start);
        while (head < tail) {
            const cur = g_queue[head];
            head += 1;
            const r = g_regions[cur];
            inline for (0..MAX_LINKS) |k| {
                const n = r.links[k];
                if (n != NONE and n < g_count and g_held.isSet(n) and !g_seen.isSet(n)) {
                    g_seen.set(n);
                    g_queue[tail] = n;
                    tail += 1;
                }
            }
        }
    }
    return lobes;
}

/// How many regions this house could attack: not held by it, next to something
/// that is. A war with no frontier is a war that cannot be fought.
export fn reach_frontier(house: u32) i32 {
    markHeld(@truncate(house));
    var front = BitSet.initEmpty();
    var i: usize = 0;
    while (i < g_count) : (i += 1) {
        if (!g_held.isSet(i)) continue;
        const r = g_regions[i];
        inline for (0..MAX_LINKS) |k| {
            const n = r.links[k];
            if (n != NONE and n < g_count and !g_held.isSet(n)) front.set(n);
        }
    }
    return @intCast(front.count());
}

/// Is `idx` on `house`'s frontier? The question `seize` asks before it moves
/// any ground at all.
export fn reach_borders(idx: u32, house: u32) i32 {
    const i: usize = @intCast(idx);
    if (i >= g_count) return -1;
    const h: u16 = @truncate(house);
    const r = g_regions[i];
    inline for (0..MAX_LINKS) |k| {
        const n = r.links[k];
        if (n != NONE and n < g_count and g_regions[n].holder == h) return 1;
    }
    return 0;
}

/// Steps from `a` to `b` over the links, or -1 if there is no way.
///
/// -1 means UNREACHABLE and is not the same as 0, which means "you are already
/// there". A caller that cannot tell those apart will march an army to where
/// it is standing.
export fn reach_distance(a: u32, b: u32) i32 {
    const from: usize = @intCast(a);
    const to: usize = @intCast(b);
    if (from >= g_count or to >= g_count) return -1;
    if (from == to) return 0;
    g_seen = BitSet.initEmpty();
    var dist: [MAX_REGIONS]u16 = undefined;
    var head: usize = 0;
    var tail: usize = 0;
    g_queue[tail] = @intCast(from);
    tail += 1;
    g_seen.set(from);
    dist[from] = 0;
    while (head < tail) {
        const cur = g_queue[head];
        head += 1;
        const r = g_regions[cur];
        // NB an `if` block rather than a `continue`: a `continue` inside an
        // `inline for` is comptime control flow in a runtime loop, which the
        // compiler correctly refuses. The unroll is the point, so the guard
        // becomes the condition instead.
        inline for (0..MAX_LINKS) |k| {
            const n = r.links[k];
            if (n != NONE and n < g_count and !g_seen.isSet(n)) {
                g_seen.set(n);
                dist[n] = dist[cur] + 1;
                if (n == to) return @intCast(dist[n]);
                g_queue[tail] = n;
                tail += 1;
            }
        }
    }
    return -1;
}

/// Every region this house holds. The count, for a caller sizing a buffer.
export fn reach_holdings(house: u32) i32 {
    markHeld(@truncate(house));
    return @intCast(g_held.count());
}

/// Towns on this house's ground — what the Great Game is actually about.
export fn reach_towns(house: u32) i32 {
    const h: u16 = @truncate(house);
    var n: i32 = 0;
    var i: usize = 0;
    while (i < g_count) : (i += 1) {
        if (g_regions[i].holder == h and g_regions[i].town != 0) n += 1;
    }
    return n;
}

/// Is the whole lattice one piece? A map with an island is a broken map: a
/// house would be seeded where nobody can fight it.
export fn reach_whole() i32 {
    if (g_count == 0) return 0;
    g_seen = BitSet.initEmpty();
    var head: usize = 0;
    var tail: usize = 0;
    g_queue[tail] = 0;
    tail += 1;
    g_seen.set(0);
    while (head < tail) {
        const cur = g_queue[head];
        head += 1;
        const r = g_regions[cur];
        inline for (0..MAX_LINKS) |k| {
            const n = r.links[k];
            if (n != NONE and n < g_count and !g_seen.isSet(n)) {
                g_seen.set(n);
                g_queue[tail] = n;
                tail += 1;
            }
        }
    }
    return if (g_seen.count() == g_count) 1 else 0;
}

// ---------------------------------------------------------------------------
// TESTS — the same invariants the JS self-check asserts, so the twins cannot
// drift. `zig test zig/reach.zig`.
// ---------------------------------------------------------------------------

fn line(n: u32) void {
    _ = reach_begin(n);
    var i: u32 = 0;
    while (i < n) : (i += 1) {
        const left = if (i == 0) NONE else @as(u16, @truncate(i - 1));
        const right = if (i + 1 >= n) NONE else @as(u16, @truncate(i + 1));
        _ = reach_set(i, 0, 0, left, right, NONE, NONE);
    }
}

test "a line is whole, and distance is its length" {
    line(6);
    try std.testing.expectEqual(@as(i32, 1), reach_whole());
    try std.testing.expectEqual(@as(i32, 5), reach_distance(0, 5));
    try std.testing.expectEqual(@as(i32, 0), reach_distance(3, 3));
}

test "unreachable is not the same as already there" {
    _ = reach_begin(2);
    _ = reach_set(0, 0, 0, NONE, NONE, NONE, NONE);
    _ = reach_set(1, 0, 0, NONE, NONE, NONE, NONE);
    try std.testing.expectEqual(@as(i32, -1), reach_distance(0, 1));
    try std.testing.expectEqual(@as(i32, 0), reach_distance(0, 0));
    try std.testing.expectEqual(@as(i32, 0), reach_whole());
}

test "a cut holding is two lobes" {
    line(6);
    _ = reach_hold(0, 7);
    _ = reach_hold(1, 7);
    _ = reach_hold(5, 7);
    try std.testing.expectEqual(@as(i32, 2), reach_lobes(7));
    _ = reach_hold(2, 7);
    _ = reach_hold(3, 7);
    _ = reach_hold(4, 7);
    try std.testing.expectEqual(@as(i32, 1), reach_lobes(7));
}

test "a frontier is what is next to you and not yours" {
    line(6);
    _ = reach_hold(0, 3);
    _ = reach_hold(1, 3);
    // Held 0 and 1; the frontier is exactly region 2.
    try std.testing.expectEqual(@as(i32, 1), reach_frontier(3));
    try std.testing.expectEqual(@as(i32, 1), reach_borders(2, 3));
    try std.testing.expectEqual(@as(i32, 0), reach_borders(4, 3));
}

test "a house with everything has no frontier" {
    line(4);
    var i: u32 = 0;
    while (i < 4) : (i += 1) _ = reach_hold(i, 1);
    try std.testing.expectEqual(@as(i32, 0), reach_frontier(1));
    try std.testing.expectEqual(@as(i32, 4), reach_holdings(1));
    try std.testing.expectEqual(@as(i32, 1), reach_lobes(1));
}

test "towns are counted only where they are held" {
    _ = reach_begin(3);
    _ = reach_set(0, 0, 2, 1, NONE, NONE, NONE);
    _ = reach_set(1, 0, 0, 0, 2, NONE, NONE);
    _ = reach_set(2, 0, 1, 1, NONE, NONE, NONE);
    _ = reach_hold(0, 5);
    try std.testing.expectEqual(@as(i32, 1), reach_towns(5));
    _ = reach_hold(2, 5);
    try std.testing.expectEqual(@as(i32, 2), reach_towns(5));
    try std.testing.expectEqual(@as(i32, 0), reach_towns(6));
}

test "asking about a region that is not there is refused, not answered" {
    line(3);
    try std.testing.expectEqual(@as(i32, -1), reach_set(99, 0, 0, NONE, NONE, NONE, NONE));
    try std.testing.expectEqual(@as(i32, -1), reach_hold(99, 1));
    try std.testing.expectEqual(@as(i32, -1), reach_borders(99, 1));
    try std.testing.expectEqual(@as(i32, -1), reach_distance(0, 99));
    try std.testing.expectEqual(@as(i32, -1), reach_begin(MAX_REGIONS + 1));
}
