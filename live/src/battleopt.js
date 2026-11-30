// ============================================================================
// BATTLEOPT - V1244_BATTLE_OPT (Riders 12.44, Gemini 4 Neon).
// Total War battlefield rendering optimization knob & telemetry.
//
// Measured baseline in Electron (_out/neon-v1244/perf_before.log):
//   H-STILL: 26.2ms/f (oth=21.6ms from per-frame BF.render ground raymarch)
//   H-PAN:  124.3ms/f, max 656ms (gnd=24.4ms, oth=95.8ms, 3.1 WebGL renders/f)
//   B-STILL: 42.2ms/f (sold=7.7ms, oth=30.0ms)
//   B-PAN:  146.1ms/f, max 566ms (gnd=26.7ms, oth=109.1ms, 3.1 WebGL renders/f)
//
// Four measured optimizations, all behind setOpt(false) -> 12.43 parity:
//   1. V1244_GROUND_CELL_CACHE (battlefield.js): cache static ground raycast/
//      raymarch cells + Float32Array zbuf per camera key; zero-alloc steepCell.
//   2. V1244_SPRITE_OPT (monstermodels.js): skip unused core renders when
//      POSE_IDENTITY && pose.deform; O(1) Map LRU caches (320/384); remove
//      breath phase from WebGL key (2D rotate instead); deformFrontEdge fast-path.
//   3. V1244_CIVIL_CACHE (civilbuildings.js): 15-deg heading / 16px size
//      buckets + 128-entry O(1) LRU cache.
//   4. V1244_RELIEF_FAST (fieldrelief.js): pre-parsed geology RGB, off-screen
//      quad culling, zero per-quad array allocations.
// ============================================================================

export const MARK = 'V1244_BATTLE_OPT';

let OPT = true;
export function optOn() { return OPT; }
export function setOpt(v) { OPT = !!v; return OPT; }

const stats = {
  groundHits: 0,
  groundMisses: 0,
  poseCoresSkipped: 0,
  reliefCulled: 0,
};

export function noteGround(hit) {
  if (hit) stats.groundHits++;
  else stats.groundMisses++;
}

export function notePoseCoreSkipped() { stats.poseCoresSkipped++; }
export function noteReliefCulled(n) { stats.reliefCulled += (n | 0); }

export function resetStats() {
  stats.groundHits = 0;
  stats.groundMisses = 0;
  stats.poseCoresSkipped = 0;
  stats.reliefCulled = 0;
}

export function status() {
  return { opt: OPT, ...stats };
}

export function selfCheck() {
  const prev = OPT;
  try {
    resetStats();
    noteGround(true); noteGround(false); notePoseCoreSkipped(); noteReliefCulled(4);
    const s = status();
    if (s.groundHits !== 1 || s.groundMisses !== 1 || s.poseCoresSkipped !== 1 || s.reliefCulled !== 4) {
      return ['battleopt: stats counters mismatch'];
    }
    setOpt(false);
    if (optOn() !== false) return ['battleopt: setOpt(false) failed'];
    setOpt(true);
    if (optOn() !== true) return ['battleopt: setOpt(true) failed'];
    return [];
  } finally {
    OPT = prev;
  }
}
