//! Deterministic hash, plane-feeling, unique slot, vault chance.
//! Freestanding wasm32. JS twin lives in live/src/polyglot.js.

fn mix(seed: u32, a: i32, b: i32) u32 {
    var x: u32 = seed;
    x ^= @as(u32, @bitCast(a *% 374761393));
    x ^= @as(u32, @bitCast(b *% 668265263));
    x *%= 2246822519;
    x ^= x >> 15;
    x *%= 3266489917;
    x ^= x >> 13;
    return x;
}

export fn vault_hash(seed: u32, depth: i32, x: i32, y: i32) u32 {
    return mix(mix(seed, depth, x), y, 41);
}

export fn feeling(seed: u32, depth: i32) i32 {
    return @intCast(mix(seed, depth, 7) % 101);
}

export fn unique_slot(seed: u32, plane: i32) i32 {
    return @intCast(mix(seed, plane, 13) % 32);
}

export fn vault_permille(seed: u32, depth: i32) i32 {
    _ = seed;
    const d: i32 = if (depth < 0) 0 else depth;
    return 80 + d * 6;
}

export fn has_vault(seed: u32, depth: i32) i32 {
    const p = vault_permille(seed, depth);
    return if (@as(i32, @intCast(mix(seed, depth, 11) % 1000)) < p) 1 else 0;
}

export fn march_persist_hash(seed: u32, depth: i32) u32 {
    return mix(seed, depth, 104729);
}

/// 0 none · 1 fed · 2 quality · 3 topped. Matches live/src/game.js feedPomp.
export fn feed_pomp(enthusiasm: i32, omni_n: i32) i32 {
    if (enthusiasm <= 0) return 0;
    var g: i32 = if (enthusiasm >= 19) 3 else if (enthusiasm >= 11) 2 else 1;
    if (omni_n >= 3) {
        g += 1;
        if (g > 3) g = 3;
    }
    return g;
}

/// Tiles of gaze. Flags are 0/1. Matches live/src/look.js lookRange.
export fn look_range(farsight: i32, keen: i32, hawkeye: i32, nightowl: i32, kit_look: i32, kit_light: i32) i32 {
    var n: i32 = 6;
    if (farsight > 0) n += 5;
    if (keen > 0) n += 2;
    if (hawkeye > 0) n += 3;
    if (nightowl > 0) n += 1;
    n += kit_look;
    if (kit_light > 0) n += 1;
    return n;
}

export fn saddle_point_ok(letter: i32) i32 {
    return if (letter >= 1 and letter <= 9) 1 else 0;
}

export fn kit_point_ok(index: i32) i32 {
    return if (index >= 0 and index <= 17) 1 else 0;
}

export fn lore_kind_count() i32 {
    return 12;
}

// ===========================================================================
// v4.10 — THE REST OF THE ZIG GRAFT, WHICH HAD NEVER SHIPPED.
//
// FOUND BY THE PARITY HARNESS, and it is a good finding: `zig/` holds SEVEN
// modules — ground, seams, survey, march, roads, reach, gates — every one of
// them tested, and the wasm the page actually loads had **thirteen exports,
// all of them from this file.** polyitch compiles the backend's entry point
// (`zig/main.zig` per its job map) and follows its imports; `zig/root.zig`
// referenced the other six and NOTHING REFERENCED root.zig. So six modules of
// working, tested Zig sat on disk being nobody's code path.
//
// That is the same shape as the v3.26 `selfcheck` skip and the v3.90
// `g.world.walkable` guard: a thing that silently does nothing looks exactly
// like a thing with nothing to do. The check that caught it was asking the
// built artefact what it exports, rather than asking the source what it
// declares.
//
// One `comptime` block fixes it here. The finding is also filed against
// polyitch itself (POLYGLOT_ITCH_PLAYBOOK, "prefer root.zig") so the next
// project does not have to rediscover it.
// ===========================================================================
comptime {
    _ = @import("ground.zig");
    _ = @import("seams.zig");
    _ = @import("survey.zig");
    _ = @import("march.zig");
    _ = @import("roads.zig");
    _ = @import("reach.zig");
    _ = @import("gates.zig");
    _ = @import("works.zig");   // v8.72 — a town works the ground around it
}
