// Party formation, HUD rows, bond ranks, charge-lane length.
// AssemblyScript. JS twin in live/src/polyglot.js.

export function formation_dx(post: i32, facing: i32): i32 {
  // post: 0 left flank, 1 right flank, 2 rearguard
  // facing: 0 up, 1 down, 2 left, 3 right
  if (post == 2) {
    if (facing == 0) return 0;
    if (facing == 1) return 0;
    if (facing == 2) return 1;
    return -1;
  }
  const sign: i32 = post == 0 ? -1 : 1;
  if (facing == 0) return sign;
  if (facing == 1) return -sign;
  return 0;
}

export function formation_dy(post: i32, facing: i32): i32 {
  if (post == 2) {
    if (facing == 0) return 1;
    if (facing == 1) return -1;
    return 0;
  }
  const sign: i32 = post == 0 ? -1 : 1;
  if (facing == 2) return -sign;
  if (facing == 3) return sign;
  return 0;
}

export function hud_row_y(index: i32, rowH: i32): i32 {
  if (index < 0) return 0;
  if (rowH < 12) return index * 12;
  return index * rowH;
}

export function bond_rank(turns: i32, kills: i32): i32 {
  const t = turns < 0 ? 0 : turns;
  const k = kills < 0 ? 0 : kills;
  if (t < 20 && k < 3) return 0;
  if (t < 60 && k < 8) return 1;
  if (t < 140 && k < 20) return 2;
  return 3;
}

export function lane_length(momentum: i32, spell: i32): i32 {
  const m = momentum < 0 ? 0 : momentum;
  if (spell == 6) return m + 3;
  if (spell == 5) return m + 1;
  if (spell == 4) return m;
  return m + 2;
}

export function feed_pomp(enthusiasm: i32, omniN: i32): i32 {
  if (enthusiasm <= 0) return 0;
  let g: i32 = enthusiasm >= 19 ? 3 : enthusiasm >= 11 ? 2 : 1;
  if (omniN >= 3) {
    g = g + 1;
    if (g > 3) g = 3;
  }
  return g;
}

export function pomp_glyph_bump(pomp: i32): i32 {
  if (pomp >= 3) return 7;
  if (pomp >= 2) return 3;
  return 0;
}

export function enthuse_dmg(base: i32, hasEnthusiasm: i32, omniN: i32): i32 {
  let d = base < 1 ? 1 : base;
  if (hasEnthusiasm > 0) d = (d * 14 + 5) / 10;
  if (omniN > 0) d = d + omniN;
  return d < 1 ? 1 : d;
}

export function enthuse_scale(base: i32): i32 {
  const d = base < 1 ? 1 : base;
  return (d * 14 + 5) / 10;
}

// ============================================================================
// v4.10 — THE REST OF THE ASSEMBLYSCRIPT GRAFT, WHICH HAD NEVER SHIPPED.
//
// FOUND BY ASKING THE ARTEFACT RATHER THAN THE SOURCE. `assembly/` holds six
// modules — steering, roster, banner, chronicle, encounter and now torus —
// totalling 3,263 lines and 224 exported functions, and the `as_module.wasm`
// the page actually loads had **nine exports, every one of them from this
// file.** polyitch compiles the backend's entry point and follows its imports;
// nothing imported the other five, so five modules of working AssemblyScript
// were compiled by nobody and shipped to no one.
//
// The same shape turned up in `zig/` on the same afternoon, and it is the same
// lesson this codebase keeps relearning in new clothes: **a thing that
// silently does nothing is indistinguishable from a thing with nothing to
// do.** The check that caught it was asking the built `.wasm` what it exports
// and comparing that against what the sources declare — which is now
// `tools/graft_audit.mjs`, run with the rest of the suite.
//
// One re-export block fixes it. The finding is also filed against polyitch
// itself, whose C++ backend had the same disease in a worse form (it compiled
// ONE translation unit out of five and reported success).
// ============================================================================
export * from './steering';
export * from './roster';
export * from './banner';
export * from './chronicle';
export * from './encounter';
export * from './torus';
