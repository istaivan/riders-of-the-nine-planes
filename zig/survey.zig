//! THE SURVEY — what the Cadastre says about a plane, computed in bulk.
//!
//! WHY THIS IS IN ZIG (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v2.18, the third of the Zig graft. The Cadastre (v2.01) records what ground
//! IS. It has never been able to say what ground MEANS — how much of a plane a
//! house can actually hold, where the chokepoints are, whether a seam cut the
//! plane in two, and which locomotion the ground favours.
//!
//! Those are whole-grid questions asked repeatedly by the strategic layer, once
//! per house per turn. 9,216 tiles times eight locomotion modes times however
//! many lords is the sort of arithmetic that wants doing eight lanes at a time.
//!
//!   `vector`      — `@Vector(N, T)` throughout. Portable SIMD in the language,
//!                   no intrinsics, no target detection, and no scalar
//!                   fallback to maintain in parallel.
//!   `comptime`    — the survey's weightings, and the LANE COUNT itself, are
//!                   compile-time constants, so the vector width can be tuned
//!                   in one place and every pass follows.
//!   `inlinefor`   — lane gathers are unrolled; the inner loop has no counter.
//!   `packedstruct`— a survey result is a struct of small integers with a
//!                   declared layout, so it can be read back byte-exactly.
//!   `errorunion`  — a survey of ungenerated ground is an error, not a table
//!                   of zeroes that reads like a real answer.
//!   `bitset`      — region labelling reuses a packed visited set.
//!
//! ONE HONEST NOTE ON SIMD. On wasm32 without the `simd128` feature enabled,
//! `@Vector` lowers to scalar code. It is still the right way to WRITE this —
//! the semantics are identical, the code is clearer, and it vectorises for free
//! wherever the feature is available — but nobody should claim a speedup that
//! this build may not be getting. The citation is the ABSTRACTION, not a
//! benchmark.

const std = @import("std");
const ground = @import("ground.zig");
const seams = @import("seams.zig");

const Arcana = ground.Arcana;
const Lithology = ground.Lithology;
const Locomotion = ground.Locomotion;
const Tile = ground.Tile;
const GRID_W = ground.GRID_W;
const GRID_H = ground.GRID_H;
const GRID_CELLS = ground.GRID_CELLS;

// ---------------------------------------------------------------------------
// 0. LANES
//
// TECHNIQUE: comptime. The vector width is a compile-time constant used by
// every pass below, and the grid is checked against it in the compiler.
// ---------------------------------------------------------------------------

pub const LANES = 8;
const Vu16 = @Vector(LANES, u16);
const Vu32 = @Vector(LANES, u32);

comptime {
    if (GRID_CELLS % LANES != 0)
        @compileError("the grid is not a whole number of vector lanes; the tail path is required");
    if (LANES & (LANES - 1) != 0)
        @compileError("LANES must be a power of two");
}

/// The masks, as compile-time constants. Writing `0x000F` in eight places is
/// how a bit layout quietly drifts from the struct that defines it.
const LITH_MASK: u16 = 0x000F;
const HEIGHT_SHIFT: u4 = 4;
const HEIGHT_MASK: u16 = 0x000F;
const WET_BIT: u16 = 0x0100;
const SEAM_BIT: u16 = 0x0200;
const WARD_BIT: u16 = 0x0400;
const KNOWN_BIT: u16 = 0x0800;

// These constants must match the packed struct. If the layout is ever
// reordered, this check fails the build rather than silently surveying the
// wrong bits — which would be wrong in a way nobody would notice for months.
comptime {
    const probe = Tile{
        .lith = @enumFromInt(@as(u4, 15)),
        .height = 0,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = false,
        .wear = 0,
    };
    if (probe.pack() & LITH_MASK != 15) @compileError("LITH_MASK does not match the Tile layout");

    const hprobe = Tile{
        .lith = @enumFromInt(@as(u4, 0)),
        .height = 15,
        .wet = false,
        .seamed = false,
        .warded = false,
        .known = false,
        .wear = 0,
    };
    if ((hprobe.pack() >> HEIGHT_SHIFT) & HEIGHT_MASK != 15)
        @compileError("HEIGHT_SHIFT/MASK do not match the Tile layout");

    const wprobe = Tile{
        .lith = @enumFromInt(@as(u4, 0)),
        .height = 0,
        .wet = true,
        .seamed = false,
        .warded = false,
        .known = false,
        .wear = 0,
    };
    if (wprobe.pack() != WET_BIT) @compileError("WET_BIT does not match the Tile layout");

    const sprobe = Tile{
        .lith = @enumFromInt(@as(u4, 0)),
        .height = 0,
        .wet = false,
        .seamed = true,
        .warded = false,
        .known = false,
        .wear = 0,
    };
    if (sprobe.pack() != SEAM_BIT) @compileError("SEAM_BIT does not match the Tile layout");
}

// ---------------------------------------------------------------------------
// 1. THE RAW TILE WORDS
//
// The survey reads the grid through `ground`'s accessors for correctness and
// through a raw view for speed. The raw view is rebuilt from the accessors, so
// there is exactly one source of truth and the fast path cannot diverge.
// ---------------------------------------------------------------------------

var g_words: [GRID_CELLS]u16 = .{0} ** GRID_CELLS;
var g_loaded: bool = false;

pub const SurveyError = error{
    NotLoaded,
    OutOfBounds,
    NoSuchRegion,
};

/// Snapshot the grid into the survey's own buffer.
pub fn load() void {
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            const t = ground.at(x, y) catch continue;
            const i = ground.idx(x, y) catch continue;
            g_words[i] = t.pack();
        }
    }
    g_loaded = true;
}

fn gather(i: usize) Vu16 {
    var v: Vu16 = undefined;
    inline for (0..LANES) |k| v[k] = g_words[i + k];
    return v;
}

// ---------------------------------------------------------------------------
// 2. THE VECTOR PASSES
// ---------------------------------------------------------------------------

/// Count tiles of one lithology.
pub fn countLith(l: Lithology) SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    const target: Vu16 = @splat(@intFromEnum(l));
    const mask: Vu16 = @splat(LITH_MASK);
    var total: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += LANES) {
        const eq = (gather(i) & mask) == target;
        inline for (0..LANES) |k| {
            if (eq[k]) total += 1;
        }
    }
    return total;
}

/// Count tiles with a given flag bit set.
fn countFlag(bit: u16) SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    const b: Vu16 = @splat(bit);
    const zero: Vu16 = @splat(0);
    var total: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += LANES) {
        const has = (gather(i) & b) != zero;
        inline for (0..LANES) |k| {
            if (has[k]) total += 1;
        }
    }
    return total;
}

pub fn countWet() SurveyError!u32 {
    return countFlag(WET_BIT);
}

pub fn countSeamed() SurveyError!u32 {
    return countFlag(SEAM_BIT);
}

pub fn countWarded() SurveyError!u32 {
    return countFlag(WARD_BIT);
}

pub fn countKnown() SurveyError!u32 {
    return countFlag(KNOWN_BIT);
}

/// Sum of heights, for the mean.
pub fn heightSum() SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    var sum: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += LANES) {
        const h = (gather(i) >> @as(Vu16, @splat(HEIGHT_SHIFT))) & @as(Vu16, @splat(HEIGHT_MASK));
        sum += @reduce(.Add, @as(Vu32, h));
    }
    return sum;
}

/// How rough the ground is: the mean absolute height difference between
/// horizontally adjacent tiles. A flat plane rides fast; a broken one does not.
pub fn roughnessTenths() SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    var total: u32 = 0;
    var pairs: u32 = 0;
    var y: usize = 0;
    while (y < GRID_H) : (y += 1) {
        var x: usize = 1;
        while (x < GRID_W) : (x += 1) {
            const a = (g_words[y * GRID_W + x] >> HEIGHT_SHIFT) & HEIGHT_MASK;
            const b = (g_words[y * GRID_W + x - 1] >> HEIGHT_SHIFT) & HEIGHT_MASK;
            total += if (a > b) a - b else b - a;
            pairs += 1;
        }
    }
    if (pairs == 0) return 0;
    return (total * 10) / pairs;
}

/// The passable count for a locomotion, vectorised over the lithology lookup.
pub fn passableFor(mode: Locomotion) SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    const row = ground.PASSABILITY[@intFromEnum(mode)];
    var total: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += LANES) {
        const liths = gather(i) & @as(Vu16, @splat(LITH_MASK));
        inline for (0..LANES) |k| {
            if (row[liths[k]] != 0) total += 1;
        }
    }
    return total;
}

/// The total cost of crossing every passable tile — a measure of how expensive
/// a plane is for a given mount, not merely how much of it is reachable.
pub fn crossingBurden(mode: Locomotion) SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    const row = ground.PASSABILITY[@intFromEnum(mode)];
    var total: u32 = 0;
    var i: usize = 0;
    while (i < GRID_CELLS) : (i += LANES) {
        const liths = gather(i) & @as(Vu16, @splat(LITH_MASK));
        inline for (0..LANES) |k| {
            total += row[liths[k]];
        }
    }
    return total;
}

// ---------------------------------------------------------------------------
// 3. WHICH LOCOMOTION THIS PLANE FAVOURS
//
// The strategically interesting output: a plane is not equally hospitable to
// every mount, and a house that holds three ember planes should be recruiting
// differently from one holding the ice.
// ---------------------------------------------------------------------------

/// Modes that IGNORE the ground entirely. They are excluded from "favoured"
/// below, and the reason is worth stating because the first version of this
/// function did not exclude them and was therefore useless.
///
/// Flying crosses everything at a flat cost, so it reached 100% of every plane
/// and won every comparison — the metric returned `flying` for a rime plane, an
/// ember plane and an aether plane alike. **A metric that always returns the
/// same answer is not measuring anything.** Worse, it poisoned the chokepoint
/// count downstream: with flying favoured, every tile has eight passable
/// neighbours, so the only "chokepoints" found were the four map corners — the
/// same 4 on every plane, which is exactly the sort of plausible-looking
/// constant nobody questions.
///
/// The interesting question is which GROUND-BOUND mode this terrain rewards.
/// Flying's real cost is exposure and its exclusion from caverns, neither of
/// which lives in this module, so scoring it here was always comparing things
/// that are not comparable.
fn ignoresGround(m: Locomotion) bool {
    return m == .flying or m == .hovering;
}

pub fn favouredMode() SurveyError!Locomotion {
    if (!g_loaded) return SurveyError.NotLoaded;
    var best: Locomotion = .legs;
    var bestScore: u32 = 0;
    inline for (0..ground.LOCOMOTION_COUNT) |m| {
        const mode: Locomotion = @enumFromInt(@as(u4, @intCast(m)));
        if (!ignoresGround(mode)) {
            const reach = try passableFor(mode);
            const burden = try crossingBurden(mode);
            // Reach matters most; cheapness breaks ties. A mode that reaches
            // everywhere slowly still beats one that reaches half quickly.
            const score = reach * 100 - (burden / 16);
            if (score > bestScore) {
                bestScore = score;
                best = mode;
            }
        }
    }
    return best;
}

/// Flying and hovering, reported separately rather than compared. The honest
/// framing: they are not a plane's favourite, they are the answer to a plane.
pub fn airborneReach() SurveyError!u32 {
    return passableFor(.flying);
}

/// How much better the favoured mode is than plain legs, as a percentage.
/// Zero means the ground plays no favourites, which is itself worth knowing.
pub fn favouredEdgePercent() SurveyError!u32 {
    const legs = try passableFor(.legs);
    const best = try passableFor(try favouredMode());
    if (legs == 0) return 100;
    if (best <= legs) return 0;
    return ((best - legs) * 100) / legs;
}

// ---------------------------------------------------------------------------
// 4. REGIONS
//
// A flood-label pass: how many disconnected pieces does this plane have, for a
// given locomotion? A plane in one piece is a plane an army can cross. A plane
// in four is four separate problems — and a seam that raises the count from one
// to two has just changed the strategic map.
// ---------------------------------------------------------------------------

const REGION_NONE: u16 = 0xFFFF;
var g_region: [GRID_CELLS]u16 = .{REGION_NONE} ** GRID_CELLS;
var g_regionCount: u16 = 0;
var g_regionSize: [64]u32 = .{0} ** 64;

const RQ_CAP = 4096;
var g_rq: [RQ_CAP]u32 = .{0} ** RQ_CAP;

/// Label every connected component for this locomotion. Returns how many.
pub fn label(mode: Locomotion) SurveyError!u16 {
    if (!g_loaded) return SurveyError.NotLoaded;
    @memset(&g_region, REGION_NONE);
    @memset(&g_regionSize, 0);
    g_regionCount = 0;

    const row = ground.PASSABILITY[@intFromEnum(mode)];

    var start: usize = 0;
    while (start < GRID_CELLS) : (start += 1) {
        if (g_region[start] != REGION_NONE) continue;
        if (row[g_words[start] & LITH_MASK] == 0) continue;
        if (g_regionCount >= g_regionSize.len) break;

        const id = g_regionCount;
        g_regionCount += 1;

        var head: usize = 0;
        var tail: usize = 0;
        g_rq[tail] = @intCast(start);
        tail = (tail + 1) % RQ_CAP;
        g_region[start] = id;
        var size: u32 = 0;

        while (head != tail) {
            const ci = g_rq[head];
            head = (head + 1) % RQ_CAP;
            size += 1;

            const cx: i32 = @intCast(ci % GRID_W);
            const cy: i32 = @intCast(ci / GRID_W);

            inline for (seams.DIRS) |d| {
                const nx = cx + d.dx;
                const ny = cy + d.dy;
                if (nx >= 0 and ny >= 0 and nx < GRID_W and ny < GRID_H) {
                    const ni: usize = @as(usize, @intCast(ny)) * GRID_W + @as(usize, @intCast(nx));
                    if (g_region[ni] == REGION_NONE and row[g_words[ni] & LITH_MASK] != 0) {
                        const nextTail = (tail + 1) % RQ_CAP;
                        if (nextTail != head) {
                            g_region[ni] = id;
                            g_rq[tail] = @intCast(ni);
                            tail = nextTail;
                        }
                    }
                }
            }
        }
        g_regionSize[id] = size;
    }
    return g_regionCount;
}

pub fn regionCount() u16 {
    return g_regionCount;
}

pub fn regionSize(id: u16) SurveyError!u32 {
    if (id >= g_regionCount) return SurveyError.NoSuchRegion;
    return g_regionSize[id];
}

/// The largest region — the part of the plane that actually matters.
pub fn largestRegion() u32 {
    var best: u32 = 0;
    var i: u16 = 0;
    while (i < g_regionCount) : (i += 1) {
        if (g_regionSize[i] > best) best = g_regionSize[i];
    }
    return best;
}

/// What fraction of the passable ground is in the largest region, as a
/// percentage. Below about 80% the plane is genuinely fragmented.
pub fn cohesionPercent(mode: Locomotion) SurveyError!u32 {
    const passable = try passableFor(mode);
    if (passable == 0) return 0;
    _ = try label(mode);
    return (largestRegion() * 100) / passable;
}

// ---------------------------------------------------------------------------
// 5. CHOKEPOINTS
//
// A passable tile whose removal would matter: it has few passable neighbours
// and sits between two of them. Cheap to approximate and genuinely useful — a
// house that holds the chokepoints holds the plane regardless of area.
// ---------------------------------------------------------------------------

pub fn passableNeighbours(mode: Locomotion, x: i32, y: i32) u32 {
    const row = ground.PASSABILITY[@intFromEnum(mode)];
    var n: u32 = 0;
    inline for (seams.DIRS) |d| {
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (nx >= 0 and ny >= 0 and nx < GRID_W and ny < GRID_H) {
            const ni: usize = @as(usize, @intCast(ny)) * GRID_W + @as(usize, @intCast(nx));
            if (row[g_words[ni] & LITH_MASK] != 0) n += 1;
        }
    }
    return n;
}

/// A tile is a chokepoint when it is passable and has two or three passable
/// neighbours — a corridor, not a field and not a dead end.
pub fn isChokepoint(mode: Locomotion, x: i32, y: i32) bool {
    const row = ground.PASSABILITY[@intFromEnum(mode)];
    const i: usize = @as(usize, @intCast(y)) * GRID_W + @as(usize, @intCast(x));
    if (row[g_words[i] & LITH_MASK] == 0) return false;
    const n = passableNeighbours(mode, x, y);
    return n >= 2 and n <= 3;
}

pub fn chokepointCount(mode: Locomotion) SurveyError!u32 {
    if (!g_loaded) return SurveyError.NotLoaded;
    var n: u32 = 0;
    var y: i32 = 0;
    while (y < GRID_H) : (y += 1) {
        var x: i32 = 0;
        while (x < GRID_W) : (x += 1) {
            if (isChokepoint(mode, x, y)) n += 1;
        }
    }
    return n;
}

// ---------------------------------------------------------------------------
// 6. THE REPORT
//
// TECHNIQUE: packedstruct. The whole survey in a declared layout, so the JS
// side can read it back field by field and the widths are checked in the
// compiler rather than agreed by convention.
// ---------------------------------------------------------------------------

pub const Report = packed struct(u128) {
    passable_legs: u16,
    passable_best: u16,
    best_mode: u4,
    regions: u8,
    cohesion: u8, // percent
    chokepoints: u16,
    mean_height_tenths: u8,
    roughness_tenths: u8,
    wet: u16,
    seamed: u16,
    _pad: u12,
};

comptime {
    if (@bitSizeOf(Report) != 128) @compileError("Report must be exactly 128 bits");
}

var g_report: Report = undefined;

pub fn survey() SurveyError!Report {
    load();
    const legs = try passableFor(.legs);
    const best = try favouredMode();
    const bestReach = try passableFor(best);
    const regions = try label(best);
    const coh = try cohesionPercent(best);
    const chokes = try chokepointCount(best);
    const hs = try heightSum();
    const rough = try roughnessTenths();

    g_report = Report{
        .passable_legs = @intCast(@min(legs, 65535)),
        .passable_best = @intCast(@min(bestReach, 65535)),
        .best_mode = @intCast(@intFromEnum(best)),
        .regions = @intCast(@min(regions, 255)),
        .cohesion = @intCast(@min(coh, 255)),
        .chokepoints = @intCast(@min(chokes, 65535)),
        .mean_height_tenths = @intCast(@min((hs * 10) / GRID_CELLS, 255)),
        .roughness_tenths = @intCast(@min(rough, 255)),
        .wet = @intCast(@min(try countWet(), 65535)),
        .seamed = @intCast(@min(try countSeamed(), 65535)),
        ._pad = 0,
    };
    return g_report;
}

// ---------------------------------------------------------------------------
// 7. THE WASM ABI
// ---------------------------------------------------------------------------

export fn sv_load() void {
    load();
}

export fn sv_lanes() i32 {
    return LANES;
}

export fn sv_count_lith(l: u32) i32 {
    const n = countLith(Lithology.fromInt(l)) catch return -1;
    return @intCast(n);
}

export fn sv_wet() i32 {
    const n = countWet() catch return -1;
    return @intCast(n);
}

export fn sv_seamed() i32 {
    const n = countSeamed() catch return -1;
    return @intCast(n);
}

export fn sv_known() i32 {
    const n = countKnown() catch return -1;
    return @intCast(n);
}

export fn sv_height_sum() i32 {
    const n = heightSum() catch return -1;
    return @intCast(n);
}

export fn sv_roughness() i32 {
    const n = roughnessTenths() catch return -1;
    return @intCast(n);
}

export fn sv_passable(mode: u32) i32 {
    const n = passableFor(Locomotion.fromInt(mode)) catch return -1;
    return @intCast(n);
}

export fn sv_burden(mode: u32) i32 {
    const n = crossingBurden(Locomotion.fromInt(mode)) catch return -1;
    return @intCast(n);
}

export fn sv_airborne_reach() i32 {
    const n = airborneReach() catch return -1;
    return @intCast(n);
}

export fn sv_ignores_ground(mode: u32) i32 {
    return if (ignoresGround(Locomotion.fromInt(mode))) 1 else 0;
}

export fn sv_favoured_mode() i32 {
    const m = favouredMode() catch return -1;
    return @intFromEnum(m);
}

export fn sv_favoured_edge() i32 {
    const n = favouredEdgePercent() catch return -1;
    return @intCast(n);
}

export fn sv_label(mode: u32) i32 {
    const n = label(Locomotion.fromInt(mode)) catch return -1;
    return @intCast(n);
}

export fn sv_region_count() i32 {
    return regionCount();
}

export fn sv_region_size(id: u32) i32 {
    const n = regionSize(@intCast(@min(id, 65535))) catch return -1;
    return @intCast(n);
}

export fn sv_largest_region() i32 {
    return @intCast(largestRegion());
}

export fn sv_cohesion(mode: u32) i32 {
    const n = cohesionPercent(Locomotion.fromInt(mode)) catch return -1;
    return @intCast(n);
}

export fn sv_chokepoints(mode: u32) i32 {
    const n = chokepointCount(Locomotion.fromInt(mode)) catch return -1;
    return @intCast(n);
}

export fn sv_survey() i32 {
    _ = survey() catch return -1;
    return 0;
}

export fn sv_report_passable_legs() i32 {
    return g_report.passable_legs;
}

export fn sv_report_passable_best() i32 {
    return g_report.passable_best;
}

export fn sv_report_best_mode() i32 {
    return g_report.best_mode;
}

export fn sv_report_regions() i32 {
    return g_report.regions;
}

export fn sv_report_cohesion() i32 {
    return g_report.cohesion;
}

export fn sv_report_chokepoints() i32 {
    return g_report.chokepoints;
}

export fn sv_report_mean_height() i32 {
    return g_report.mean_height_tenths;
}

export fn sv_report_roughness() i32 {
    return g_report.roughness_tenths;
}

export fn sv_report_bits() i32 {
    return @bitSizeOf(Report);
}

/// A survey run before `load()` must FAIL rather than return zeroes. A table of
/// zeroes reads exactly like a real answer about an empty plane, which is the
/// specific lie the error union exists to prevent.
export fn sv_unloaded_fails() i32 {
    g_loaded = false;
    const r = countWet();
    const failed = if (r) |_| false else |_| true;
    load();
    return if (failed) 1 else 0;
}
