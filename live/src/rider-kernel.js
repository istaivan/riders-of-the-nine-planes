// ============================================================================
// rider-kernel.js — the JS TWIN of tools/wasm/rider_kernel.c
//
// Hand-mirrored, function for function. `tools/wasm/test_rider_kernel.mjs`
// asserts the two agree EXACTLY across an exhaustive input sweep, so this file
// is not "roughly the same rules" — it is the same rules.
//
// The twin exists so the game never depends on the .wasm loading. If
// rider-wasm.js succeeds it rebinds KERNEL.* to the native exports; if it
// fails (file missing, no WebAssembly, file:// origin) these run instead and
// nothing changes but the speed.
//
// All integer arithmetic, deliberately: `| 0` and `Math.floor` are used exactly
// where C would truncate, so there is no float drift to reconcile.
// ============================================================================

export const ARCANA_ID = {
  none: 0, ember: 1, verdure: 2, rime: 3, umbra: 4, aether: 5,
  brine: 6, silt: 7, gale: 8, marrow: 9, gilt: 10, // V1181_FARTHER
};

export const GAIT_ID = {
  even: 0, burst: 1, surge: 2, grind: 3,
};

const K = {
  backend: 'twin',

  version() { return 78; },   // RULES ABI — bumps only when a formula changes

  // ---- momentum -----------------------------------------------------------
  gait_gain(gait, momentum) {
    if (momentum < 0) momentum = 0;
    switch (gait) {
      case GAIT_ID.burst: return momentum === 0 ? 2 : 1;
      case GAIT_ID.surge: return momentum >= 2 ? 2 : 1;
      case GAIT_ID.grind: return 1;
      default:            return 1;
    }
  },

  gait_loss(gait, momentum) {
    if (momentum < 0) momentum = 0;
    if (gait === GAIT_ID.grind) return momentum < 1 ? momentum : 1;
    return momentum;
  },

  step_momentum(gait, momentum, momMax, sameHeading) {
    if (momentum < 0) momentum = 0;
    if (momMax < 1) momMax = 1;
    let next;
    if (sameHeading) {
      next = momentum + K.gait_gain(gait, momentum);
    } else {
      const lost = K.gait_loss(gait, momentum);
      next = momentum - lost;
      if (next < 0) next = 0;
      next += 1;
    }
    return next > momMax ? momMax : next;
  },

  // ---- the arcana triangle ------------------------------------------------
  arcana_match(a, d) {
    const { ember, verdure, rime, umbra, aether, none } = ARCANA_ID;
    if (a === d) return 0;
    if (a === none || d === none) return 0;
    if (a === ember   && d === verdure) return 1;
    if (a === verdure && d === rime)    return 1;
    if (a === rime    && d === ember)   return 1;
    if (a === umbra   && d === aether)  return 1;
    if (a === aether  && d === umbra)   return 1;
    if (d === ember   && a === verdure) return -1;
    if (d === verdure && a === rime)    return -1;
    if (d === rime    && a === ember)   return -1;
    if (d === umbra   && a === aether)  return -1;
    if (d === aether  && a === umbra)   return -1;
    if (a === ARCANA_ID.brine  && d === ARCANA_ID.silt)   return 1; // V1181_FARTHER
    if (a === ARCANA_ID.silt   && d === ARCANA_ID.gale)   return 1;
    if (a === ARCANA_ID.gale   && d === ARCANA_ID.brine)  return 1;
    if (a === ARCANA_ID.marrow && d === ARCANA_ID.gilt)   return 1;
    if (a === ARCANA_ID.gilt   && d === ARCANA_ID.marrow) return 1;
    if (d === ARCANA_ID.brine  && a === ARCANA_ID.silt)   return -1;
    if (d === ARCANA_ID.silt   && a === ARCANA_ID.gale)   return -1;
    if (d === ARCANA_ID.gale   && a === ARCANA_ID.brine)  return -1;
    if (d === ARCANA_ID.marrow && a === ARCANA_ID.gilt)   return -1;
    if (d === ARCANA_ID.gilt   && a === ARCANA_ID.marrow) return -1;
    return 0;
  },

  arcana_permille(a, d) {
    const m = K.arcana_match(a, d);
    if (m > 0) return 1250;
    if (m < 0) return 800;
    return 1000;
  },

  // ---- damage -------------------------------------------------------------
  charge_damage(momentum, spellPow, aArc, dArc) {
    if (momentum < 0) momentum = 0;
    if (spellPow < 0) spellPow = 0;
    const base = 3 + momentum * 2 + spellPow;
    const pm = K.arcana_permille(aArc, dArc);
    const out = Math.floor((base * pm) / 1000);
    return out < 1 ? 1 : out;
  },

  trample_damage(momentum, aArc, dArc) {
    const base = 3 + Math.floor((momentum * 4) / 5);
    const pm = K.arcana_permille(aArc, dArc);
    const out = Math.floor((base * pm) / 1000);
    return out < 1 ? 1 : out;
  },

  incoming_damage(raw, momentum) {
    const out = momentum <= 0 ? raw * 2 : raw;
    return out < 1 ? 1 : out;
  },

  // ---- progression --------------------------------------------------------
  xp_to_next(level) {
    if (level < 1) level = 1;
    return 12 + (level - 1) * 8 + (level > 6 ? (level - 6) * (level - 6) * 3 : 0);
  },

  kill_score(enemyXp, depth, momentum) {
    const d = depth < 1 ? 1 : depth;
    const m = momentum < 0 ? 0 : momentum;
    return enemyXp * (10 + d * 4) + m * 6;
  },

  plane_clear_score(depth, kills, grazes) {
    const d = depth < 1 ? 1 : depth;
    return 100 * d + kills * 12 + grazes * 20;
  },

  // ---- world constants ----------------------------------------------------
  map_width()  { return 128; },
  map_height() { return 88; },
  plane_count() { return 54; }, // V1181_FARTHER
  home_plane_count() { return 9; },
  mount_count() { return 96; },
  secret_permille() { return 40; },

  enemy_count(depth, densityPermille) {
    const d = depth < 0 ? 0 : depth;
    const base = 5 + Math.floor((d * 8) / 5);
    return Math.floor((base * densityPermille + 500) / 1000);
  },

  enemy_scale_permille(depth) {
    const d = depth < 0 ? 0 : depth;
    return 1000 + d * 160;
  },

  // ---- the Seal -----------------------------------------------------------
  ward_threshold(depth) {
    const d = depth < 1 ? 1 : (depth > 27 ? 27 : depth);
    if (d <= 9) return 2 + Math.floor((d - 1) / 2);
    return 6 + Math.floor((d - 9 + 2) / 3);
  },

  ward_breaks(depth, momentum) {
    return momentum >= K.ward_threshold(depth) ? 1 : 0;
  },
};

export const KERNEL = K;

// Expose for the wasm loader (a plain script) and for console poking.
if (typeof window !== 'undefined') window.RIDER_KERNEL = K;
