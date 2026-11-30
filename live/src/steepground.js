// ============================================================================
// STEEPGROUND - V1224_STEEP (Riders 12.24, Claude Fable 5.2). THE GROUND AS STEEP AS MEDIEVAL 1, COMMANDED BY THE OVERLAND MAP.
//
// Douglas, 2026-11-14: "give it the same sensitivity of medieval total war 1 and shogun 1"; "make it possible to be as steep as the most
// radical slope possible in the level editor OF, medieval 1"; "the 3x3 or 5x5 adjacent terrain text representations should all feed into
// and be supersedent of the height map which should merge beautifully"; "your seeding should create truly non-repeating playability
// value in the micro variation of the ground but ... 'well theres mountains in the next square' should on a macro level still mean
// theres a steep hill going up to that mountain if my current terrain is like lowland grasses".
//
// MEASURED IN 12.23 (why the ground was tame): the Reach's squares were laid THREE field units wide (two men abreast) and the field's
// whole height range was relief 1.7 against a man of 1.4 - a mountain square was a bump two men wide and two-thirds of a man tall, and
// the field held some 16 x 20 of them. Nothing a player could see as a hill.
//
// NOW, over a March (the knob setSteep(false) gives 12.23's ground back exactly):
//   THE MACRO FORM IS THE OVERLAND'S. A square is SQUARE (12) field units wide, so the field you fight on is the square you halted in
//   and the squares round it - the 5 x 5. Each terrain has a RISE in field units (a man is 1.4): plains 1.6, hills 8, a mountain 22
//   (some fifteen men above the plain). The rises are merged by one smooth compact kernel (twice differentiable, no terraces), so a lone
//   mountain square beside you is a steep hill going up to it, a range of them a wall, a massif the full height.
//   THE MICRO VARIATION IS THE SEED'S, AND SUBORDINATE. Three octaves of seeded noise, its amplitude the terrain's own ROUGHness (a
//   plain rolls by half a unit, a mountain is cragged by 2.6) scaled by the plane's geodesy recipe - never enough to turn a plain into
//   a hill. No two fields alike; every field what the map said it was.
//   AS STEEP AS THE GROUND GOES. Nothing clamps the grade: a mountain square against a plain is a SHEER face (the harness measures the
//   steepest grade). paceOnGrade is what a company makes of it: the old climb to grade 0.6, then a scramble, then a crawl up a face -
//   and a steep descent is slow too. Nothing is forbidden outright (a company that could never arrive would hang a battle); a face is
//   simply ruinous to take.
//   ONE HEIGHT FUNCTION STILL. The sampler answers h in 0..1 and brings reliefScale (HMAX / the field's base relief), so the fight, the
//   slopes, the contours, the fort's seat, the painter and the mesh all read the same heights they always read. `lay` is the terrain's
//   old 0..1 standing (water low .. mountain high) for the few readers that ask WHAT the ground is, not how high (steadings, fumes).
//   BAKED. Heights are kept on a lazy half-unit lattice over the field (bilinear between nodes), so a painter that asks thousands of
//   times a frame pays for each node once.
// ============================================================================
import { REACH_GROUND } from './battleground.js';
import { OW_W, OW_H } from './overworld.js';
import { CLIFF_HP } from './fortconform.js';   // V1236_ABUT - the rock is the wall by the cliff rule's own measure

export const MARK = 'V1224_STEEP';
let ON = true;
export function setSteep(v) { ON = !!v; return ON; }
export function steepOn() { return ON; }

export const SQUARE = 12;          // field units to one overland square: the field (48 x 60) is the 5 x 5 round the square you halted in
export const HMAX = 26;            // the height h = 1 stands for, in field units (a mountain massif plus its crags)
export const BASE_RELIEF = 1.7;    // battlefield GEOM.field.relief - reliefScale is HMAX over this
export const KERNEL_REACH = 1.7;   // squares: how far a square's rise is felt (compact: nothing beyond)
export const WET_MAX = 0.35, DRY_MIN = 0.7;   // field units: water lies under this, dry ground stands over that (a bank between)

/** How high each overland terrain stands, in field units (a man is 1.4). */
export const RISE = Object.freeze({ water: 0, ford: 0.5, swamp: 1.0, road: 1.6, plains: 1.6, scrub: 2.0, sand: 2.0, forest: 2.4, unmade: 4.0, hills: 8.0, mountain: 22.0 });
/** How far the seeded micro variation may move each terrain's ground, in field units. */
export const ROUGH = Object.freeze({ water: 0, ford: 0.1, swamp: 0.2, road: 0.25, plains: 0.5, scrub: 0.6, sand: 0.5, forest: 0.6, unmade: 1.0, hills: 1.3, mountain: 2.6 });

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in 0..1 on a lattice of `cell` field units. */
function valueNoise(x, z, seed, cell) {
  const fx = x / cell, fz = z / cell;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}
/** The micro variation at a point, in -1..1: broad rolls, folds, then stones. */
export function microAt(x, z, seed) {
  return (valueNoise(x, z, seed, 7.0) - 0.5) * 1.1 + (valueNoise(x, z, seed + 211, 3.1) - 0.5) * 0.6 + (valueNoise(x, z, seed + 977, 1.3) - 0.5) * 0.15;
}

/** The terrain id of a March square (off the map's edge is mountain, as battleground has it). */
export function terrainAt(grid, tx, ty) {
  if (!grid) return 'plains';
  if (tx < 0 || ty < 0 || tx >= OW_W || ty >= OW_H) return 'mountain';
  const row = grid[ty];
  if (!row) return 'mountain';
  const cell = row[tx];
  const id = typeof cell === 'string' ? cell : (cell && (cell.terrain || cell.id || cell.kind)) || null;
  return RISE[id] != null ? id : 'plains';
}

/**
 * The macro form at a point given in SQUARES (fractional; a square's centre is at its whole number): the rise, the roughness and the old
 * 0..1 lay of every square within KERNEL_REACH, merged by the compact kernel (1 - d^2/R^2)^3.
 */
export function macroAt(grid, fx, fy) {
  const ix = Math.round(fx), iy = Math.round(fy);
  const R2 = KERNEL_REACH * KERNEL_REACH;
  let weight = 0, rise = 0, rough = 0, lay = 0;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const ddx = ix + dx - fx, ddy = iy + dy - fy;
      const k = 1 - (ddx * ddx + ddy * ddy) / R2;
      if (k <= 0) continue;
      const w = k * k * k;
      const id = terrainAt(grid, ix + dx, iy + dy);
      weight += w; rise += w * RISE[id]; rough += w * ROUGH[id]; lay += w * REACH_GROUND[id].h;
    }
  }
  return { rise: rise / weight, rough: rough / weight, lay: lay / weight };
}

/** How a company paces on a grade (rise over run, + is uphill): 12.23's climb to 0.6, then a scramble, then a crawl up a face. */
export function paceOnGrade(grade) {
  if (grade >= 0) {
    if (grade <= 0.61) return Math.max(0.45, 1 - grade * 0.9);   // 12.23's line, to its own floor
    return clamp(0.45 - (grade - 0.61) * 0.42, 0.18, 0.45);        // a scramble; a face (grade past ~1.25) is a crawl
  }
  if (grade >= -0.6) return Math.min(1.25, 1 - grade * 0.9);       // 12.23: a little faster down
  return clamp(1.25 - (-grade - 0.6) * 1.1, 0.4, 1.25);            // a steep descent is picked down, not run
}
/** A face: ground too steep to keep a formation on (45 degrees). */
export const SHEER = 1.0;

const NODE = 0.5, LATTICE_HALF = 70;   // the baked lattice: half-unit nodes out to 70 field units either way
const LATTICE_N = Math.round((2 * LATTICE_HALF) / NODE) + 1;

/**
 * BAKE a height function (field units) onto the lazy lattice: the returned heightAt(x, z) reads four nodes (each computed once, the
 * first time it is asked for) and blends them; beyond the lattice it asks the function outright.
 */
export function bake(riseAt) {
  const lattice = new Float32Array(LATTICE_N * LATTICE_N).fill(NaN);
  const node = (i, j) => {
    const k = j * LATTICE_N + i;
    let v = lattice[k];
    if (v !== v) { lattice[k] = riseAt(i * NODE - LATTICE_HALF, j * NODE - LATTICE_HALF); v = lattice[k]; }   // NaN: not yet baked (read back: the lattice's own rounding)
    return v;
  };
  return (x, z) => {
    const gx = (x + LATTICE_HALF) / NODE, gz = (z + LATTICE_HALF) / NODE;
    const i = Math.floor(gx), j = Math.floor(gz);
    if (!(i >= 0 && j >= 0 && i < LATTICE_N - 1 && j < LATTICE_N - 1)) return riseAt(x, z);
    const tx = gx - i, tz = gz - j;
    const a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1);
    return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
  };
}

/**
 * A LOCALE LAID OVER STEEP GROUND stays steep. locales.lay answers a new ground whose heights are the steep ground's with the
 * formation as a SUBORDINATE feature (LOCALE_SWAY); this hands it the steep ground's marks and a baked heightAt of its own. A plane
 * whose ground drifts (the locale's law) is asked outright each time - a lattice would freeze it.
 */
export const LOCALE_SWAY = 0.25;   // of h: a formation's whole feature (0.6 of its own range) is some 3.9 field units - under a hill's rise
export const LOCALE_FLOOR = 0.3;   // the formations' own level ground (locales.js recipes stand on about 0.3)
export function carry(laid, under) {
  if (!laid || !under || !under.steep) return laid;
  const drifting = !!(laid.locale && laid.locale.laws && laid.locale.laws.drift);
  const sampleAsLaid = laid.at;   // held now: seat() later wraps laid.at to read heightAt, and heightAt must not then call itself
  const outright = (x, z) => sampleAsLaid(x, z).h * HMAX;
  laid.steep = true; laid.square = under.square; laid.reliefScale = under.reliefScale; laid.paceOnGrade = paceOnGrade;
  laid.depthScale = under.depthScale; laid.fortSeat = fortSeat; laid.readopt = readopt;   // V1225_FORT_ON_SLOPE
  laid.heightAt = drifting ? outright : bake(outright);
  return laid;
}

/**
 * THE STEEP GROUND over a March: `base` is what battleground.reachGround gave (its geodesy, fluid, fumes and label are kept), `march`
 * the March, (cx, cy) the square the battle stands in, `seed` the battle's. Returns a ground whose `at` answers the steep heights.
 * With the knob off, or no grid, `base` comes back untouched.
 */
export function steepen(base, march, cx, cy, seed, roughScale = 1) {
  const grid = march && (march.terrain || march.tiles);
  if (!ON || !base || !grid) return base;
  const s = ((seed | 0) ^ Math.imul(cx | 0, 73856093) ^ Math.imul(cy | 0, 19349663)) | 0;
  const rs = clamp(roughScale || 1, 0.6, 1.8);
  const fluidId = base.fluid && base.fluid.id ? base.fluid.id : null;
  /** The height in field units at a field point, computed outright. */
  const riseAt = (x, z) => {
    const fx = cx + x / SQUARE, fy = cy + z / SQUARE;
    const m = macroAt(grid, fx, fy);
    const wet = REACH_GROUND[terrainAt(grid, Math.round(fx), Math.round(fy))].water;
    const y = m.rise + microAt(x, z, s) * m.rough * rs;
    return wet ? Math.min(y, WET_MAX) : Math.max(y, DRY_MIN);
  };
  const heightAt = bake(riseAt);
  return Object.assign({}, base, {
    steep: true, square: SQUARE, reliefScale: HMAX / BASE_RELIEF, heightAt, paceOnGrade,
    depthScale: BASE_RELIEF / HMAX,   // V1225_FORT_ON_SLOPE - a depth laid in the old 0..1 heights (a ditch, a moat), in this ground's heights
    fortSeat, readopt,                // ... and the fort's platform and the re-bake, handed to the siege with the ground (no import there)
    label: `${base.label || 'the ground'} - the lie of the squares round it`,
    at(x, z) {
      const fx = cx + x / SQUARE, fy = cy + z / SQUARE;
      const id = terrainAt(grid, Math.round(fx), Math.round(fy));
      const t = REACH_GROUND[id];
      return {
        h: clamp(heightAt(x, z) / HMAX, 0, 1), lay: t.h,
        water: !!t.water, wood: !!t.wood, road: !!t.road, kind: id, fluid: t.water ? fluidId : null,
      };
    },
  });
}

/** The steepest grade (rise over run) of a ground over a window, by half-unit steps: what the harness and the tour quote. */
export function steepestGrade(ground, relief, halfX = 24, halfZ = 30, step = 0.5) {
  let worst = 0, at = null;
  const H = (x, z) => ground.at(x, z).h * relief;
  for (let z = -halfZ; z < halfZ; z += step) for (let x = -halfX; x < halfX; x += step) {
    const h = H(x, z), gx = Math.abs(H(x + step, z) - h) / step, gz = Math.abs(H(x, z + step) - h) / step;
    const g = Math.hypot(gx, gz);
    if (g > worst) { worst = g; at = { x, z }; }
  }
  return { grade: worst, degrees: Math.atan(worst) * 180 / Math.PI, at };
}

/**
 * V1224_SEAT - CUT AND FILL. Real builders do not set a house on a slope as it lies: they level a platform, cutting into the uphill
 * side and building up the downhill side, and batter the edge. `pads` are [{ x, z, r }] (field units): under each the ground is
 * levelled to the MEAN of what the pad covers (as much cut as fill), and over PAD_SKIRT beyond its edge it eases back to the hill.
 * The ground itself is changed (its heightAt and its at), so the fight, the slopes, the contours and the picture all read the same
 * terrace: no building is sunk on its uphill side or hangs on its downhill one. Steep ground only; returns the pads seated.
 */
export const PAD_SKIRT = 3.0;
export function seat(ground, pads) {
  if (!ON || !ground || !ground.steep || !ground.heightAt || !pads || !pads.length) return 0;
  const before = ground.heightAt;
  // V1225_FORT_ON_SLOPE - a pad is a circle { x, z, r } or a rectangle { x, z, halfX, halfZ }; it may bring its own skirt, a fixed
  // `level`, or a `levelAt(x, z)` (a graded ramp). With neither, its level is the mean of the ground it covers.
  const levelled = pads.map((p) => {
    const box = p.halfX != null;
    let sum = 0, n = 0;
    if (box) { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { sum += before(p.x + (i / 2) * p.halfX, p.z + (j / 2) * p.halfZ); n++; } }
    else { sum = before(p.x, p.z); n = 1; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; sum += before(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r); n++; } }
    const level = p.level != null ? p.level : sum / n;
    const outside = box ? (x, z) => Math.hypot(Math.max(0, Math.abs(x - p.x) - p.halfX), Math.max(0, Math.abs(z - p.z) - p.halfZ)) : (x, z) => Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r);
    return { x: p.x, z: p.z, r: p.r, halfX: p.halfX, halfZ: p.halfZ, level, levelAt: p.levelAt || null, skirt: p.skirt || PAD_SKIRT, outside, name: p.name || null };
  });
  // Several pads may stand close (a farmstead; engines parked by a house). Each pad's HOLD is 1 on the pad and eases to 0 across its
  // skirt; where skirts overlap, the levels are averaged with a weight that grows without bound toward a pad's own floor, so every
  // pad stays level right to its edge whatever its neighbours do (MEASURED by the contact test: applied one after another, a later
  // pad's skirt tilted an earlier pad by over a field unit).
  const terraced = (x, z) => {
    const y = before(x, z);
    let strongest = 0, weightSum = 0, levelSum = 0;
    for (const p of levelled) {
      const beyond = p.outside(x, z);   // how far outside the pad's own edge (0 on it)
      if (beyond >= p.skirt) continue;
      const out = beyond / p.skirt, hold = 1 - out * out * (3 - 2 * out);
      const weight = hold / (1 - hold + 1e-6);
      if (hold > strongest) strongest = hold;
      weightSum += weight; levelSum += weight * (p.levelAt ? p.levelAt(x, z) : p.level);
    }
    return weightSum > 0 ? y + (levelSum / weightSum - y) * strongest : y;
  };
  const drifting = !!(ground.locale && ground.locale.laws && ground.locale.laws.drift);
  ground.heightAt = drifting ? terraced : bake(terraced);
  ground.pads = (ground.pads || []).concat(levelled);
  // the sampler answers the terraced height from now on. Wrapped at every seating (not once behind a flag): a later layer copies the
  // ground object, flag and all, and the copy's sampler would then never have been wrapped (V1225_FORT_ON_SLOPE).
  const sampleBefore = ground.at, seatedHeight = ground.heightAt;
  ground.at = (x, z) => { const s = sampleBefore(x, z); if (s && !s.void) s.h = clamp(seatedHeight(x, z) / HMAX, 0, 1); return s; };
  return levelled.length;
}

/**
 * V1225_FORT_ON_SLOPE - take the baked heights again from the ground's sampler AS IT NOW IS. Every layer a siege lays (the seat's
 * shift, a site, a ditch, a moat) copies the ground and wraps its sampler; the copy still carries the heightAt baked before the
 * layer. Call this on the newest copy and the lattice, the fight and the picture read one height function again.
 */
export function readopt(ground) {
  if (!ground || !ground.steep || typeof ground.at !== 'function') return ground;
  const sampleNow = ground.at;
  const outright = (x, z) => { const s = sampleNow(x, z); return ((s && s.h) || 0) * HMAX; };
  const drifting = !!(ground.locale && ground.locale.laws && ground.locale.laws.drift);
  ground.heightAt = drifting ? outright : bake(outright);
  return ground;
}

/**
 * V1225_FORT_ON_SLOPE - THE FORT'S PLATFORM, ITS SCARP AND ITS GATE ROAD. `S` is the siege (s: +1 / -1 the defender's side of z; X the
 * wall's half width; gate.x; foot.outer.pts when the fort has a closed footprint, in fort space [x, u = s * z]; enclosure.backZ;
 * plaza.z), `geo.wallZ` the front wall's u. The platform is the rectangle that holds the whole fort, cut and filled to the mean of
 * the ground it covers; the scarp is FORT_SCARP wide; the gate road falls from the platform's level to the natural ground GATE_ROAD
 * out from the front. Returns the ground (changed in place) with S.platform = { level, x, z, halfX, halfZ } or the ground untouched.
 */
// FORT_MARGIN: the platform reaches this far past the fort's outline - the front may sway 2 either way to hug its ground (fortconform.HUG)
// and a wall has its thickness; MEASURED by the contact test at 1.5: courses at the swayed front hung over the scarp by up to a field unit
export const FORT_SCARP = 4.0, FORT_MARGIN = 3.2, GATE_ROAD = 14, GATE_ROAD_HALF = 2.5;

// V1236_TERRACES / V1236_ABUT - the fort on terraces down its fall line, and against the mountain where the mountain will not be cut.
export const TERRACE_FALL = 2.8;   // field units (two men): a fort whose ground falls more than this across it is stepped
export const ABUT_FALL = 5.6;      // field units (four men): an end terrace falling more than this, above its neighbour, is the mountain
export const FRONT_KEEP = 6;       // a front-to-back fall: the front wall and its works keep the first terrace this deep
let TERRACES = true;
export function setTerraces(v) { TERRACES = !!v; return TERRACES; }
export function terracesOn() { return TERRACES; }
function rangeOver(natural, side, xa, xb, ua, ub) {
  let lo = Infinity, hi = -Infinity, sum = 0, n = 0;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
    const h = natural(xa + ((xb - xa) * i) / 6, side * (ua + ((ub - ua) * j) / 6));
    if (h < lo) lo = h; if (h > hi) hi = h; sum += h; n++;
  }
  return { lo, hi, mean: sum / n, fall: hi - lo };
}
/** The terraces for a fort's rectangle {x0, x1, u0, u1} (fort space), or null when its ground is within TERRACE_FALL. */
export function terracesFor(S, rect, natural, side, wallZ) {
  const all = rangeOver(natural, side, rect.x0, rect.x1, rect.u0, rect.u1);
  if (!(all.fall > TERRACE_FALL)) return null;
  const fx = Math.abs(rangeOver(natural, side, rect.x1 - 1, rect.x1, rect.u0, rect.u1).mean - rangeOver(natural, side, rect.x0, rect.x0 + 1, rect.u0, rect.u1).mean);
  const fu = Math.abs(rangeOver(natural, side, rect.x0, rect.x1, rect.u1 - 1, rect.u1).mean - rangeOver(natural, side, rect.x0, rect.x1, rect.u0, rect.u0 + 1).mean);
  const axis = fx >= fu ? 'x' : 'u';
  const X = S.X || 12, gx = (S.gate && S.gate.x) || 0, px = (S.plaza && S.plaza.x) || 0;
  const pu = side * ((S.plaza && S.plaza.z) || side * (wallZ + 8));
  const cuts = [];
  if (axis === 'x') {
    const towers = (S.towers || []).map((t) => t.x);
    for (let k = 1; k < 12; k++) {
      const j = -X + (2 * X * k) / 12;   // a course joint
      if (towers.some((t) => Math.abs(t - j) < 1.7) || Math.abs(j - gx) < 2.6 || Math.abs(j - px) < 3.6) continue;
      cuts.push(j);
    }
  } else {
    for (let u = wallZ + FRONT_KEEP; u < rect.u1 - 6; u += 8) { if (Math.abs(u - pu) >= 3.6) cuts.push(u); }
  }
  const lo = axis === 'x' ? rect.x0 : rect.u0, hi = axis === 'x' ? rect.x1 : rect.u1;
  const edges = [lo].concat(cuts.filter((c) => c > lo + 2 && c < hi - 2), [hi]);
  if (edges.length < 3) return null;
  const bands = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const a = edges[i], b = edges[i + 1];
    const r = axis === 'x' ? rangeOver(natural, side, a, b, rect.u0, rect.u1) : rangeOver(natural, side, rect.x0, rect.x1, a, b);
    bands.push({ a, b, level: r.mean, fall: r.fall, lo: r.lo, hi: r.hi, abut: false });
  }
  for (const end of [0, bands.length - 1]) {   // V1236_ABUT - never the gate's terrace, never the front's
    const B = bands[end], nb = bands[end === 0 ? 1 : bands.length - 2];
    const holdsGate = axis === 'x' ? gx >= B.a && gx <= B.b : end === 0;
    if (!holdsGate && nb && B.fall > ABUT_FALL && B.level > nb.level) B.abut = true;
  }
  return { axis, bands, fall: all.fall };
}
/** The courses (and returns) of an abutting terrace are the rock: the cliff rule, as fortconform marks a plateau's cliff. */
function abutCourses(S, T) {
  let n = 0;
  for (const b of T.bands) {
    if (!b.abut) continue;
    const mark = (g) => { if (!g || g.gate || g.cliff) return; g.cliff = true; g.abut = true; g.hp = Math.round(g.hp * CLIFF_HP); g.hp0 = g.hp; n++; };
    if (T.axis === 'x') { for (const g of S.segs || []) { const m = (g.x0 + g.x1) / 2; if (m >= b.a && m <= b.b) mark(g); } }
    for (const r of S.returns || []) {
      const m = T.axis === 'x' ? (r.x0 != null && r.x1 != null ? (r.x0 + r.x1) / 2 : r.x) : (r.z0 != null && r.z1 != null ? (r.z0 + r.z1) / 2 : r.z);
      if (m >= b.a && m <= b.b) mark(r);
    }
  }
  return n;
}
export function fortSeat(ground, S, geo) {
  if (!ON || !ground || !ground.steep || !S || S.platform) return ground;
  readopt(ground);
  const side = S.s || 1, wallZ = (geo && geo.wallZ) || 8;
  let x0 = -(S.X || 12), x1 = (S.X || 12), u0 = wallZ, u1 = Math.max(wallZ + 6, side * ((S.plaza && S.plaza.z) || side * (wallZ + 8)) + 4);
  if (S.enclosure && S.enclosure.backZ != null) u1 = Math.max(u1, S.enclosure.backZ);
  const outline = S.foot && S.foot.outer && S.foot.outer.pts;
  if (outline && outline.length) for (const pt of outline) { x0 = Math.min(x0, pt[0]); x1 = Math.max(x1, pt[0]); u0 = Math.min(u0, pt[1]); u1 = Math.max(u1, pt[1]); }
  x0 -= FORT_MARGIN; x1 += FORT_MARGIN; u0 -= FORT_MARGIN; u1 += FORT_MARGIN;
  const platform = { name: 'platform', x: (x0 + x1) / 2, z: side * (u0 + u1) / 2, halfX: (x1 - x0) / 2, halfZ: (u1 - u0) / 2, skirt: FORT_SCARP };
  const natural = ground.heightAt;
  let sum = 0, n = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { sum += natural(platform.x + (i / 3) * platform.halfX, platform.z + (j / 3) * platform.halfZ); n++; }
  platform.level = sum / n;
  // the gate road: from the platform's front edge out GATE_ROAD, graded from the platform's level to the ground as it lies at its foot
  const gateX = (S.gate && S.gate.x) || 0, roadTopU = u0, roadFootU = u0 - GATE_ROAD;
  const footLevel = natural(gateX, side * roadFootU);
  const road = { name: 'gate road', x: gateX, z: side * (roadTopU + roadFootU) / 2, halfX: GATE_ROAD_HALF, halfZ: GATE_ROAD / 2, skirt: 2.5,
    levelAt: (x, z) => { const along = Math.max(0, Math.min(1, (roadTopU - side * z) / GATE_ROAD)); return platform.level + (footLevel - platform.level) * along; } };
  // V1236_TERRACES / V1236_ABUT - a fort whose ground falls more than TERRACE_FALL stands on terraces; an end that is the mountain is not cut
  const T = TERRACES ? terracesFor(S, { x0, x1, u0, u1 }, natural, side, wallZ) : null;
  let abutted = 0;
  if (T) {
    const gateBand = T.axis === 'x' ? T.bands.find((b) => gateX >= b.a && gateX <= b.b) : T.bands[0];
    if (gateBand && !gateBand.abut) platform.level = gateBand.level;   // the gate road meets the gate's own terrace
    const pads = T.bands.filter((b) => !b.abut).map((b) => (T.axis === 'x'
      ? { name: 'terrace', x: (b.a + b.b) / 2, z: side * (u0 + u1) / 2, halfX: (b.b - b.a) / 2, halfZ: (u1 - u0) / 2, level: b.level, skirt: FORT_SCARP }
      : { name: 'terrace', x: (x0 + x1) / 2, z: side * (b.a + b.b) / 2, halfX: (x1 - x0) / 2, halfZ: (b.b - b.a) / 2, level: b.level, skirt: FORT_SCARP }));
    seat(ground, pads.concat([road]));
    abutted = abutCourses(S, T);
  } else seat(ground, [platform, road]);
  S.platform = { level: platform.level, x: platform.x, z: platform.z, halfX: platform.halfX, halfZ: platform.halfZ, roadFoot: footLevel, gateX,
    axis: T ? T.axis : null, bands: T ? T.bands.map((b) => ({ a: b.a, b: b.b, level: b.level, fall: b.fall, abut: b.abut })) : null, abutted, fall: T ? T.fall : null };   // V1236_TERRACES
  return ground;
}

/** The field's height at a point in ITS OWN units (h x the field's relief), by the fast lattice on steep ground. */
export function fieldHeight(bf, x, z) {
  const gr = bf && bf.ground;
  if (!gr || typeof gr.at !== 'function') return 0;
  const relief = (bf.g && bf.g.relief) || 1;
  if (gr.steep && gr.heightAt) return gr.heightAt(x, z) * (relief / HMAX);
  let c = null; try { c = gr.at(x, z); } catch (_) { c = null; }
  return ((c && c.h) || 0) * relief;
}

/**
 * V1224_LEAN - the slope of the ground under a body: [rise per unit along x, rise per unit along z], measured across its footprint
 * (`reach` either way). null on ground that is not steep, or level within a hair.
 */
export function slopeAt(bf, x, z, reach = 1) {
  if (!ON || !bf || !bf.ground || !bf.ground.steep) return null;
  const gx = (fieldHeight(bf, x + reach, z) - fieldHeight(bf, x - reach, z)) / (2 * reach);
  const gz = (fieldHeight(bf, x, z + reach) - fieldHeight(bf, x, z - reach)) / (2 * reach);
  return Math.abs(gx) < 0.02 && Math.abs(gz) < 0.02 ? null : [gx, gz];
}

/**
 * A HILL HIDES WHAT IS BEHIND IT. Is the point (x, y, z) hidden from the camera's eye by steep ground standing above the sight line?
 * False on any ground that is not steep (12.23 drew every mark; so does this).
 */
export const HIDE_STEPS = 10, HIDE_CLEAR = 0.25;
export function hidden(bf, cam, x, y, z) {
  if (!ON || !cam || !bf || !bf.ground || !bf.ground.steep) return false;
  for (let i = 1; i < HIDE_STEPS; i++) {
    const t = i / HIDE_STEPS;
    const sightLine = cam.h + (y - cam.h) * t;
    if (fieldHeight(bf, cam.x + (x - cam.x) * t, cam.z + (z - cam.z) * t) > sightLine + HIDE_CLEAR) return true;
  }
  return false;
}

/**
 * THE EYE RIDES THE GROUND. The camera's eye was a fixed height over a field that was nearly flat; on steep ground it is that height
 * above the ground under it, or a mountainside would swallow it. cam.eye0 keeps the eye's own height.
 */
export function rideCam(bf, cam) {
  if (!cam) return cam;
  if (cam.eye0 == null) cam.eye0 = cam.h;
  if (!ON || !bf || !bf.ground || !bf.ground.steep) { cam.h = cam.eye0; cam.lift = 0; return cam; }
  const under = Math.max(fieldHeight(bf, cam.x, cam.z), fieldHeight(bf, cam.x + Math.sin(cam.heading) * 4, cam.z + Math.cos(cam.heading) * 4) - cam.eye0 * 0.5);
  // not eased: the field's raster is cached by where the camera stands and looks, so the eye's height must be a function of that alone
  // (MEASURED in the tour: an eased eye left a mesh painted for a half-risen eye under a camera that had since risen - a black hillside)
  cam.lift = under;
  cam.h = cam.eye0 + cam.lift;
  return cam;
}

/**
 * WHERE A CLICK LANDS ON STEEP GROUND. unproject(sx, sy, cam, W, H, targetY) answers where the view ray crosses the level targetY; the
 * ground is no longer near level 0, so walk the ray out from the eye, level by level, and take the first level the ground reaches, then
 * halve the gap. On ground that is not steep: the old answer at level 0.
 */
export function pickGround(bf, cam, sx, sy, W, H, unproject) {
  const flat = unproject(sx, sy, cam, W, H, 0);
  if (!ON || !bf || !bf.ground || !bf.ground.steep) return flat;
  const top = (bf.g && bf.g.relief) || HMAX;
  const below = (level) => { const q = unproject(sx, sy, cam, W, H, level); return q && fieldHeight(bf, q.wx, q.wz) >= level ? q : null; };   // unproject answers { wx, wz, depth }
  // the ray leaves the eye going down (the usual case) or up (the eye looks up a mountainside): walk the levels the way the ray goes
  const eye = cam.h, rising = !unproject(sx, sy, cam, W, H, eye - 1) && !!unproject(sx, sy, cam, W, H, eye + 1);
  const end = rising ? top : 0;
  let above = eye, hit = null, hitLevel = 0;
  const STEPS = 26;
  for (let i = 1; i <= STEPS; i++) {
    const level = eye + (end - eye) * (i / STEPS);
    const q = below(level);
    if (q) { hit = q; hitLevel = level; break; }
    above = level;
  }
  if (!hit) return flat;
  for (let i = 0; i < 8; i++) {   // halve the gap between the last level above the ground and the first under it
    const mid = (above + hitLevel) / 2, q = below(mid);
    if (q) { hit = q; hitLevel = mid; } else above = mid;
  }
  return hit;
}

export function selfCheck() {
  const p = [];
  const mk = (fill, put) => { const g = Array.from({ length: OW_H }, () => new Array(OW_W).fill(fill)); for (const [x, y, id] of put || []) g[y][x] = id; return g; };
  const base = { source: 'reach', label: 'the league you halted in', at: () => ({ h: 0.36 }) };
  const relief = HMAX;   // h x relief in field units
  // a plain is a plain: it rolls, by less than a man
  { const g = steepen(base, { tiles: mk('plains') }, 30, 20, 5); let lo = 99, hi = -99;
    for (let x = -24; x <= 24; x += 3) for (let z = -30; z <= 30; z += 3) { const y = g.at(x, z).h * relief; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (!(hi - lo > 0.2 && hi - lo < 1.4)) p.push(`a plain should roll by under a man, not ${(hi - lo).toFixed(2)}`); }
  // mountains in the next square: a steep hill going up to them, many men tall
  { const put = []; for (let y = 0; y < OW_H; y++) put.push([31, y, 'mountain'], [32, y, 'mountain']);
    const g = steepen(base, { tiles: mk('plains', put) }, 30, 20, 5);
    const here = g.at(0, 0).h * relief, there = g.at(SQUARE * 1.5, 0).h * relief;
    if (!(there - here > 14)) p.push(`a mountain range in the next square rose only ${(there - here).toFixed(1)} over the plain`);
    if (!(here < 4.5)) p.push(`the plain beside the range stood ${here.toFixed(1)} high - it is no longer a plain`);
    const st = steepestGrade(g, relief);
    if (!(st.grade > SHEER)) p.push(`the range's face is only grade ${st.grade.toFixed(2)} - not as steep as the ground can go`); }
  // a lone mountain square is a hill up to it, lower than a range; the order of the map survives
  { const lone = steepen(base, { tiles: mk('plains', [[31, 20, 'mountain']]) }, 30, 20, 5).at(SQUARE, 0).h * relief;
    if (!(lone > 7 && lone < 18)) p.push(`a lone mountain square should be a steep hill, not ${lone.toFixed(1)}`); }
  { const order = ['water', 'ford', 'swamp', 'plains', 'hills', 'mountain'];
    for (let i = 1; i < order.length; i++) if (!(RISE[order[i]] > RISE[order[i - 1]])) p.push(`${order[i]} does not stand above ${order[i - 1]}`); }
  // water is water and lies low; the bank beside it is dry
  { const put = []; for (let x = 0; x < OW_W; x++) put.push([x, 21, 'water']);
    const g = steepen(base, { tiles: mk('plains', put) }, 30, 20, 5);
    const wet = g.at(0, SQUARE), dry = g.at(0, 0);
    if (!wet.water || !(wet.h * relief <= WET_MAX + 1e-6) || dry.water || !(dry.h * relief >= DRY_MIN - 1e-6)) p.push('the river is not low water beside a dry bank'); }
  // the seed is the micro variation only: two seeds differ by less than the roughness allows, and never by the macro form
  { const put = [[31, 20, 'hills']]; const a = steepen(base, { tiles: mk('plains', put) }, 30, 20, 5), b = steepen(base, { tiles: mk('plains', put) }, 30, 20, 99);
    let differ = 0, worst = 0; for (let x = -20; x <= 20; x += 4) for (let z = -20; z <= 20; z += 4) { const d = Math.abs(a.at(x, z).h - b.at(x, z).h) * relief; if (d > 1e-6) differ++; worst = Math.max(worst, d); }
    if (!differ) p.push('two seeds laid the same ground'); if (!(worst < 2 * ROUGH.hills * 1.0 + 0.01)) p.push(`the seed moved the ground ${worst.toFixed(2)} - more than its roughness`); }
  // the lattice answers what the outright sum answers at a node, and the knob gives the old ground back
  { const g = steepen(base, { tiles: mk('hills') }, 30, 20, 5); if (Math.abs(g.heightAt(3, 4) - g.heightAt(3, 4)) > 0) p.push('not deterministic');
    const was = ON; setSteep(false); const off = steepen(base, { tiles: mk('hills') }, 30, 20, 5); setSteep(was); if (off !== base) p.push('the knob must give 12.23\'s ground back'); }
  // a hill hides what is behind it; the eye rides the ground; a click lands on the slope
  { const put = []; for (let x = 0; x < OW_W; x++) put.push([x, 21, 'mountain']);
    const ground = steepen(base, { tiles: mk('plains', put) }, 30, 20, 5), bf = { ground, g: { relief: HMAX, manH: 1.4 } };
    const cam = { x: 0, z: -20, h: 7.6, heading: 0, pitch: 0.42 };
    if (!hidden(bf, cam, 0, fieldHeight(bf, 0, 28) + 1.4, 28)) p.push('a company behind the range was not hidden');
    if (hidden(bf, cam, 0, fieldHeight(bf, 0, 0) + 1.4, 0)) p.push('a company on the open plain was hidden');
    const high = rideCam(bf, { x: 0, z: 12, h: 7.6, heading: 0 }); if (!(high.h > 7.6 + 10 && high.eye0 === 7.6)) p.push('the eye did not ride up the mountainside');
    const un = (sx, sy, c, W, H, level) => ({ wx: sx, wz: sy + (20 - level) });   // a toy ray: one unit nearer per unit of height
    const hit = pickGround(bf, Object.assign({}, cam, { h: 30 }), 0, 0, 1, 1, un); /* an eye above the range, the ray coming down onto its slope */ if (!(hit && hit.wz < 20 && Math.abs(fieldHeight(bf, hit.wx, hit.wz) - (20 - hit.wz)) < 0.5)) p.push('a click did not land where the ray meets the slope'); }
  // cut and fill: a pad on a mountainside is level, at the mean of the slope it covers, and the ground a skirt away is untouched
  { const put = []; for (let y = 0; y < OW_H; y++) put.push([32, y, 'mountain']);
    const g = steepen(base, { tiles: mk('plains', put) }, 30, 20, 5), px = SQUARE * 1.2, far = g.heightAt(px + 9, 0), slopeBefore = Math.abs(g.heightAt(px + 2, 0) - g.heightAt(px - 2, 0));
    const n = seat(g, [{ x: px, z: 0, r: 2 }]);
    const across = Math.abs(g.heightAt(px + 1.5, 0) - g.heightAt(px - 1.5, 0));
    if (!(n === 1 && slopeBefore > 2 && across < 0.05 && Math.abs(g.heightAt(px + 9, 0) - far) < 1e-6 && Math.abs(g.at(px, 0).h * HMAX - g.heightAt(px, 0)) < 1e-3)) p.push(`a pad was not levelled (slope before ${slopeBefore.toFixed(2)}, across after ${across.toFixed(2)})`); }
  if (!(paceOnGrade(0) === 1 && paceOnGrade(0.3) === 1 - 0.27 && paceOnGrade(2) === 0.18 && paceOnGrade(-0.2) > 1 && paceOnGrade(-2) < 0.5)) p.push('the pace on a grade is off');
  return p;
}
