//! THE WORKS — a town works the ground around it. v8.72.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! The Zig graft already says what a tile IS (`ground.zig`), who may cross it
//! (`march.zig`) and where the borders run (`gates.zig`). v8.72 asked the
//! economy's question of the same grid: WHAT DOES THIS TOWN'S GROUND MAKE?
//! It is Civilization's city radius — a fat cross of twenty tiles, each tile
//! the nearest town's, worked one per soul in a fixed order — and it is a
//! small, exact, table-driven integer problem, which is the shape Zig is for:
//!
//!   `comptime`    — the fat cross's twenty offsets and the per-tile yield
//!                   table are built at compile time from the same order the
//!                   JS twin declares; a tile kind with no yield row is a
//!                   compile error, not a silent zero.
//!   `enumarray`   — `std.enums.EnumArray(Store, i32)` holds a yield: one
//!                   slot per store, indexed by the enum, no stringly keys.
//!   `fixedbuffer` — the window (7×7), the towns (32) and the sites (32) are
//!                   static arrays. NO ALLOCATOR EXISTS IN THIS MODULE.
//!   `saturating`  — counts and yields add with `+|`: a malformed upload
//!                   saturates instead of wrapping into a negative harvest.
//!   `enumwidth`   — `Tile` is `enum(u8)`. A u4 held sixteen values and the
//!                   march now has twenty-two kinds, so the new ground can
//!                   pay. A twenty-third kind with no yield row still does
//!                   not compile. The width is the trick; a dummy tile is not.
//!
//! PROTOCOL (one town at a time; the JS uploads only what can matter):
//!   tw_begin()                       clear the window, towns and sites
//!   tw_tile(dx, dy, code)            a tile of the 7×7 window, -3..3;
//!                                    code = 1 + index in TILE_ORDER, 0 none
//!   tw_town(dx, dy, us)              a town, IN THE MAP'S ORDER (ties go
//!                                    to the earlier one, as in JS); us=1
//!                                    marks the town being surveyed
//!   tw_site(kind, dx, dy)            0 mine · 1 harbour · 2 stable · 3 shrine
//!   tw_survey()                      count our fat cross and our sites
//!   tw_count(code) / tw_site_count(kind)
//!   tw_focus(f)                      v8.74: 0 balanced · 1 food · 2 trade · 3 industry
//!   tw_works(pop, setting)           0 reach · 1 open · 2 deep (pop = the souls WORKING)
//!   tw_yield(k) / tw_worked()        k: 0 grain 1 iron 2 salt 3 remounts
//!                                    4 parchment 5 coin
//!
//! DETERMINISM: the JS twin (live/src/townworks.js) is the authority;
//! tools/works_parity.mjs drives both over random ground and holds them equal.

const std = @import("std");

pub const Store = enum(u3) { grain = 0, iron = 1, salt = 2, remounts = 3, parchment = 4, coin = 5 };
const Yield = std.enums.EnumArray(Store, i32);

/// TILE_ORDER, as townworks.js declares it. Code = index + 1.
/// V1181_FARTHER_WORKS — twenty-two kinds. A u4 held eleven; the window is already u8.
pub const Tile = enum(u8) {
    road = 0, ford, plains, heath, mead, chalk, water, hills, tor, mountain, scarp,
    scrub, sand, pan, drift, forest, brake, orchard, swamp, fen, bog, unmade,
};
const TILE_N = @typeInfo(Tile).@"enum".fields.len;
comptime {
    if (TILE_N != 22) @compileError("the march ground is twenty-two kinds");
}

fn y(grain: i32, iron: i32, salt: i32, remounts: i32, parchment: i32, coin: i32) Yield {
    return Yield.init(.{ .grain = grain, .iron = iron, .salt = salt, .remounts = remounts, .parchment = parchment, .coin = coin });
}

/// TILE_WORK, by Tile. The switch is exhaustive: a new tile kind with no row
/// does not compile.
fn tileWork(t: Tile) Yield {
    return switch (t) {
        .plains => y(2, 0, 0, 0, 0, 0),
        .heath => y(0, 0, 0, 0, 2, 0),
        .mead => y(2, 0, 0, 0, 0, 0),
        .chalk => y(0, 2, 0, 0, 0, 0),
        .scrub => y(1, 0, 0, 1, 0, 0),
        .road => y(1, 0, 0, 0, 0, 2),
        .ford => y(1, 0, 0, 0, 0, 2),
        .forest => y(0, 1, 0, 0, 1, 0),
        .brake => y(2, 0, 0, 0, 0, 0),
        .orchard => y(2, 0, 0, 0, 0, 0),
        .hills => y(0, 2, 0, 0, 0, 1),
        .tor => y(0, 2, 0, 0, 0, 1),
        .sand => y(0, 0, 1, 0, 0, 1),
        .pan => y(0, 0, 1, 0, 0, 1),
        .drift => y(0, 0, 1, 0, 0, 1),
        .swamp => y(0, 0, 1, 0, 1, 0),
        .fen => y(0, 0, 0, 0, 2, 0),
        .bog => y(0, 0, 0, 0, 2, 0),
        .water => y(1, 0, 1, 0, 0, 1),
        .mountain => y(0, 2, 0, 0, 0, 1),
        .scarp => y(0, 2, 0, 0, 0, 1),
        .unmade => y(0, 0, 0, 0, 0, 0),
    };
}

const TILE_TABLE: [TILE_N]Yield = blk: {
    var t: [TILE_N]Yield = undefined;
    for (0..TILE_N) |i| t[i] = tileWork(@enumFromInt(i));
    break :blk t;
};

/// SITE_WORK: mine, harbour, stable, shrine.
const SITE_TABLE = [4]Yield{
    y(0, 2, 0, 0, 0, 2),
    y(0, 0, 1, 0, 0, 3),
    y(0, 0, 0, 2, 0, 0),
    y(0, 0, 0, 0, 1, 0),
};
const SITE_REACH: i32 = 3;

/// v8.74 — THE FOCUS (townworks.FOCUS): the order a town's souls take its
/// tiles in. 0 balanced (TILE_ORDER) · 1 food · 2 trade · 3 industry. Built at
/// comptime from tile names, and each order is checked to name every tile once.
const FOCUS_ORDERS = blk: {
    @setEvalBranchQuota(1_000_000); // twenty-two tile names: stringToEnum sorts past the old 20_000 cap
    const names = [4][TILE_N][]const u8{
        .{ "road", "ford", "plains", "heath", "mead", "chalk", "water", "hills", "tor", "mountain", "scarp", "scrub", "sand", "pan", "drift", "forest", "brake", "orchard", "swamp", "fen", "bog", "unmade" },
        .{ "plains", "mead", "brake", "orchard", "heath", "chalk", "road", "ford", "water", "scrub", "swamp", "fen", "bog", "sand", "pan", "drift", "hills", "tor", "mountain", "scarp", "forest", "unmade" },
        .{ "road", "ford", "water", "hills", "tor", "mountain", "scarp", "sand", "pan", "drift", "plains", "heath", "mead", "chalk", "scrub", "forest", "brake", "orchard", "swamp", "fen", "bog", "unmade" },
        .{ "hills", "tor", "mountain", "scarp", "chalk", "forest", "brake", "orchard", "sand", "pan", "drift", "swamp", "fen", "bog", "heath", "water", "road", "ford", "plains", "mead", "scrub", "unmade" },
    };
    var out: [4][TILE_N]usize = undefined;
    for (names, 0..) |row, f| {
        var seen = [_]bool{false} ** TILE_N;
        for (row, 0..) |nm, i| {
            const t = std.meta.stringToEnum(Tile, nm) orelse @compileError("focus names an unknown tile");
            const idx = @intFromEnum(t);
            if (seen[idx]) @compileError("focus names a tile twice");
            seen[idx] = true;
            out[f][i] = idx;
        }
    }
    break :blk out;
};
var focus: usize = 0;

export fn tw_focus(f: i32) void {
    focus = if (f < 0 or f > 3) 0 else @intCast(f);
}

/// CENTRE by setting: reach, open, deep.
const CENTRE = [3]Yield{
    y(1, 0, 0, 0, 0, 2),
    y(2, 0, 0, 0, 0, 1),
    y(0, 0, 0, 0, 0, 2),
};

/// The fat cross: the 5×5 less its centre and its four corners, at comptime.
const CROSS = blk: {
    var out: [20][2]i32 = undefined;
    var n: usize = 0;
    var dy: i32 = -2;
    while (dy <= 2) : (dy += 1) {
        var dx: i32 = -2;
        while (dx <= 2) : (dx += 1) {
            const ax = if (dx < 0) -dx else dx;
            const ay = if (dy < 0) -dy else dy;
            if (ax == 2 and ay == 2) continue;
            if (ax == 0 and ay == 0) continue;
            out[n] = .{ dx, dy };
            n += 1;
        }
    }
    if (n != 20) @compileError("the fat cross is twenty tiles");
    break :blk out;
};

const WIN: i32 = 3; // the window is -3..3
const WSIDE: usize = 7;

var window: [WSIDE * WSIDE]u8 = [_]u8{0} ** (WSIDE * WSIDE);
var towns: [32][2]i32 = undefined;
var town_n: usize = 0;
var us_idx: i32 = -1;
var sites: [32][3]i32 = undefined;
var site_n: usize = 0;
var counts: [TILE_N]i32 = [_]i32{0} ** TILE_N;
var site_counts: [4]i32 = [_]i32{0} ** 4;
var yields: Yield = Yield.initFill(0);
var worked: i32 = 0;

fn cheb(ax: i32, ay: i32, bx: i32, by: i32) i32 {
    const dx = if (ax > bx) ax - bx else bx - ax;
    const dy = if (ay > by) ay - by else by - ay;
    return if (dx > dy) dx else dy;
}

/// Is (x, y) — window coordinates, our town at 0,0 — ours? Nearest town by
/// Chebyshev distance, the earlier town winning a tie.
fn ours(x: i32, yy: i32) bool {
    if (us_idx < 0) return true;
    var best: i32 = -1;
    var bd: i32 = 1_000_000;
    for (towns[0..town_n], 0..) |t, i| {
        const d = cheb(t[0], t[1], x, yy);
        if (d < bd) {
            bd = d;
            best = @intCast(i);
        }
    }
    return best == us_idx;
}

export fn tw_begin() void {
    @memset(&window, 0);
    town_n = 0;
    us_idx = -1;
    site_n = 0;
    @memset(&counts, 0);
    @memset(&site_counts, 0);
    yields = Yield.initFill(0);
    worked = 0;
    focus = 0;
}

export fn tw_tile(dx: i32, dy: i32, code: i32) void {
    if (dx < -WIN or dx > WIN or dy < -WIN or dy > WIN) return;
    if (code < 0 or code > TILE_N) return;
    const i: usize = @intCast((dy + WIN) * @as(i32, WSIDE) + (dx + WIN));
    window[i] = @intCast(code);
}

export fn tw_town(dx: i32, dy: i32, us: i32) void {
    if (town_n >= towns.len) return;
    if (us != 0 and us_idx < 0) us_idx = @intCast(town_n);
    towns[town_n] = .{ dx, dy };
    town_n += 1;
}

export fn tw_site(kind: i32, dx: i32, dy: i32) void {
    if (site_n >= sites.len or kind < 0 or kind > 3) return;
    sites[site_n] = .{ kind, dx, dy };
    site_n += 1;
}

export fn tw_survey() void {
    @memset(&counts, 0);
    @memset(&site_counts, 0);
    inline for (CROSS) |off| {
        const dx = off[0];
        const dy = off[1];
        const code = window[@intCast((dy + WIN) * @as(i32, WSIDE) + (dx + WIN))];
        if (code != 0 and ours(dx, dy)) counts[code - 1] +|= 1;
    }
    for (sites[0..site_n]) |s| {
        if (cheb(0, 0, s[1], s[2]) > SITE_REACH) continue;
        if (!ours(s[1], s[2])) continue;
        site_counts[@intCast(s[0])] +|= 1;
    }
}

export fn tw_count(code: i32) i32 {
    if (code < 1 or code > TILE_N) return 0;
    return counts[@intCast(code - 1)];
}

export fn tw_site_count(kind: i32) i32 {
    if (kind < 0 or kind > 3) return 0;
    return site_counts[@intCast(kind)];
}

fn add(row: Yield, n: i32) void {
    inline for (std.meta.fields(Store)) |f| {
        const k: Store = @enumFromInt(f.value);
        yields.set(k, yields.get(k) +| row.get(k) *| n);
    }
}

/// The works of the surveyed ground: the centre, then one tile per soul in
/// TILE_ORDER, then every site — townworks.worksOf, exactly.
export fn tw_works(pop_in: i32, setting: i32) void {
    yields = Yield.initFill(0);
    // v8.74 — the souls WORKING; every one may be a specialist (the JS twin works none then)
    const pop: i32 = if (pop_in < 0) 0 else pop_in;
    const s: usize = if (setting < 0 or setting > 2) 0 else @intCast(setting);
    add(CENTRE[s], 1);
    var left = pop;
    var roads_worked: i32 = 0;
    var waters_worked: i32 = 0;
    for (FOCUS_ORDERS[focus]) |i| {
        if (left <= 0) break;
        const have = counts[i];
        if (have <= 0) continue;
        const n = if (have < left) have else left;
        add(TILE_TABLE[i], n);
        const t: Tile = @enumFromInt(i);
        if (t == .road) roads_worked += n;
        if (t == .water or t == .ford) waters_worked += n;
        left -= n;
    }
    for (0..4) |k| if (site_counts[k] > 0) add(SITE_TABLE[k], site_counts[k]);
    // v9.10 -- ROAD AND RIVER TOGETHER (townworks.js is the authority):
    // an entrepot takes roads+Waters; either alone takes half, rounded down.
    var trade_bonus: i32 = 0;
    if (roads_worked > 0 and waters_worked > 0) trade_bonus = roads_worked + waters_worked
    else if (roads_worked > 0) trade_bonus = @divFloor(roads_worked, 2)
    else if (waters_worked > 0) trade_bonus = @divFloor(waters_worked, 2);
    yields.set(.coin, yields.get(.coin) +| trade_bonus);
    worked = pop - (if (left > 0) left else 0);
}

export fn tw_yield(k: i32) i32 {
    if (k < 0 or k > 5) return 0;
    return yields.get(@enumFromInt(@as(u3, @intCast(k))));
}

export fn tw_worked() i32 {
    return worked;
}
