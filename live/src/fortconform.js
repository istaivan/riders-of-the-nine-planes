// ============================================================================
// FORTCONFORM - V1220_CONFORM (Riders 12.20, Claude Opus 5.5). THE FORT THAT HUGS THE HILL.
//
// Douglas, 2026-11-13 ("the ambitious part", ROADMAP V1216_SOON_CONFORM): the fortifications CLEAVE, ADHERE, CONFORM to the terrain's
// variable heights the way fortresses have used high ground across recorded history. 12.17 did the research
// (docs/FORT_SITING_RESEARCH_v12_17.md) and gave every fort kind a SITING class (fortsiting.js). This is the geometry.
// Douglas, 2026-11-14: hill forts are STRONGER, as history says - measured and reported, never tuned away.
//
// HOW (three moves, all through the ONE height function the fight already reads, slopes.heightOf):
//  1. THE SEAT. The battle field is a window on the country round the fort's square. The fort is not bent to the ground; it takes
//     the ground its kind wants, sought within the window's middle (SEAT_X, SEAT_Z), never invented: the field's ground is
//     re-centred so a summit kind's plaza stands on the height, a contour kind's front lies along the flank with the inside higher,
//     a plateau's front on its edge, a spur's sides on its falls, a ridge kind's front on the crest, a plain kind on the flattest
//     ground near. Everything that reads bf.ground (the fight, the slopes, the minimap's contour lines, the painters) moves with it.
//  2. THE HUG. The front then sways (HUG either way, inside the band the circuit already reads as the front) to follow its ground:
//     the contour through the gate, the crest, or the cliff edge. siege.wallAt adds hugAt, so every wall consumer follows.
//  3. THE GROUND'S OWN WORKS. A course whose ground drops CLIFF_DH from just inside to just outside stands on a cliff: the cliff is
//     the wall (hp x CLIFF_HP; no ladder or tower is posted there). A spur's level approach gets its NECK DITCH, cut into the height
//     field itself (DITCH_DH) with a scramble (DITCH_PACE, read by sites.terrainPace), so the slope physics and the minimap see it.
// A FLAT field (range under contours.MIN_RANGE), a site's own lie of the land (V1168), a water or free kind, or CONFORM off: nothing
// changes, byte for byte.
// ============================================================================
import * as SLOPES from './slopes.js';
import * as PS from './planesiege.js';   // V1249_PLANE_SIEGE
import { MIN_RANGE } from './contours.js';
import { sitingOf, CLASSES } from './fortsiting.js';
import { traitsFor } from './data.js';   // V1222_MAGIC_SITING - the plane's magic trait moves the fort

export const MARK = 'V1220_CONFORM';
let CONFORM_ON = true;
/** The knob (as slopes.setSlopes): off is 12.19 exactly. */
export function setConform(v) { CONFORM_ON = !!v; return CONFORM_ON; }
export function conformOn() { return CONFORM_ON; }

export const SEAT_X = 12, SEAT_Z = 9, SEAT_STEP = 1.5;   // how far the fort seeks its ground: within the middle of the window
export const SEAT_GAIN = 0.02;   // a seat must beat the ground as it lies by this much, or the fort stays where it was put
export const HUG = 2.0;          // the front's sway either way (siege.js reads WALL_Z + 2.5 as the front band; FACE is 2)
export const HUG_N = 24;         // columns along the front
export const CLIFF_DH = 1.2;     // relief-scaled drop from 1.5 inside the wall to 3 outside it: the cliff is the wall. MEASURED (12.20,
                                 // 264 real front courses, 4 seeds): median 0.17, 90 % 0.73, 99 % 2.29; 1.2 is the steepest ~2 % (0.3 was 35 %: a slope)
export const CLIFF_HP = 1.5;
export const DITCH_DH = 0.14;    // the neck ditch: this much cut out of the ground's height (raw, before relief) ...
export const DITCH_PACE = 0.6;   // ... and a scramble down and up (sites.terrainPace multiplies a sample's pace)
const SEATED = new Set(['summit', 'contour', 'spur', 'plateau', 'hillplain', 'terraced', 'plain', 'ridge']);
/** V1222_MAGIC_SITING - where Essence burns hot or wild, the seat values a crest between the approach and the plaza (blast shadow). */
export const MAGIC_SHADOW = Object.freeze({ enhanced: 0.3, wild: 0.5 });
export function magicOf(planeId) { const t = traitsFor(planeId || 'material'); return (t && t.magic && t.magic.id) || 'normal'; }
/** The share of lines from the approach (12 paces out) to the plaza that a crest hides - slopes.maskedLine, a man's height up. */
export function shadowOf(bf, ground, S, P = probes(S)) {
  const look = { ground, g: bf.g }, eye = (bf.g && bf.g.manH) || 1.4;
  const H = (x, z) => SLOPES.heightOf(look, x, z);
  const src = P.outside.filter((_, i) => i % 3 === 2);   // the 12-pace ring
  const [px, pz] = P.plaza;
  let hid = 0;
  for (const [x, z] of src) if (SLOPES.maskedLine(look, x, z, H(x, z) + eye, px, pz, H(px, pz) + eye)) hid++;
  return src.length ? hid / src.length : 0;
}
const FOLLOW = new Set(['summit', 'contour', 'spur', 'hillplain', 'terraced']);   // the front follows the contour through its gate

const mean = (a) => a.reduce((x, v) => x + v, 0) / Math.max(1, a.length);
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) * (v - m)))); };

/** The ground seen from (x + ox, z + oz): the same country, the window moved. The identity when there is no move. */
export function shifted(base, ox, oz) {
  if (!ox && !oz) return base;
  return Object.assign({}, base, { at: (x, z) => base.at.call(base, x + ox, z + oz), seat: { ox, oz } });
}

/** The front's offset at x from a hug (0 with none): linear between columns. */
export function hugAt(hug, x) {
  if (!hug || !hug.off) return 0;
  const n = hug.off.length - 1;
  const f = Math.max(0, Math.min(1, (x / hug.X + 1) / 2)) * n;
  const k = Math.min(n - 1, Math.floor(f));
  return hug.off[k] + (hug.off[k + 1] - hug.off[k]) * (f - k);
}

/** The probes the seat scores: the front, the inside, the approach, the sides, the plaza (in fort space u = s * z). */
function probes(S) {
  const s = S.s, X = S.X, WZ = s * S.z;
  const depth = S.enclosure ? Math.max(8, S.enclosure.depth) : 12;
  const xs = Array.from({ length: 9 }, (_, i) => -X + (2 * X * i) / 8);
  const P = (x, u) => [x, s * u];
  return {
    WZ, s, X,
    front: xs.map((x) => P(x, WZ)),
    inside: xs.flatMap((x) => [0.25, 0.55, 0.85].map((f) => P(x * 0.85, WZ + 2 + f * (depth - 2)))),
    outside: xs.flatMap((x) => [3, 7, 12].map((d) => P(x, WZ - d))),
    edge: xs.map((x) => [P(x, WZ + 1.5), P(x, WZ - 3)]),
    sides: [-1, 1].flatMap((sd0) => [0.3, 0.6].map((f) => [P(sd0 * X * 0.8, WZ + f * depth), P(sd0 * (X + 5), WZ + f * depth)])),
    plaza: [S.plaza.x, S.plaza.z],
  };
}

/** How well a ground suits a siting class (higher is better; -Infinity: water under the inside of a dry fort). */
export function scoreOf(cls, bf, ground, S, P = probes(S), shadowW = 0) {
  const base = scoreBase(cls, bf, ground, S, P);
  return shadowW > 0 && Number.isFinite(base) ? base + shadowW * shadowOf(bf, ground, S, P) : base;   // V1222_MAGIC_SITING
}
function scoreBase(cls, bf, ground, S, P) {
  const look = { ground, g: bf.g };
  const H = ([x, z]) => SLOPES.heightOf(look, x, z);
  for (const [x, z] of P.inside) { const c = ground.at(x, z); if (c && (c.water || c.deep)) return -Infinity; }
  const F = P.front.map(H), I = P.inside.map(H), O = P.outside.map(H);
  const mF = mean(F), mI = mean(I), mO = mean(O);
  if (cls === 'summit' || cls === 'hillplain' || cls === 'terraced') { const hp = H(P.plaza); return (hp - mO) + 0.5 * (hp - Math.max(...I)); }
  if (cls === 'contour') return (mI - mO) - 0.5 * sd(F);   // the hug follows the contour; the seat encloses the hill's upper part
  if (cls === 'spur') return mean(P.sides.map(([a, b]) => H(a) - H(b))) + 0.5 * (mI - mO);
  if (cls === 'plateau') return mean(P.edge.map(([a, b]) => H(a) - H(b))) - sd(I);
  if (cls === 'ridge') return (mF - 0.5 * (mI + mO)) - sd(F);
  return -sd(F.concat(I));   // plain: the flattest ground near
}

/** Is there any relief to take? The range of the one height function over the seat's whole search window. */
export function hasRelief(bf, S) {
  const s = S.s, X = S.X, WZ = s * S.z;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const x = -X - SEAT_X + (2 * (X + SEAT_X) * i) / 8, u = WZ - 16 - SEAT_Z + ((32 + 2 * SEAT_Z) * j) / 8;
    const h = SLOPES.heightOf(bf, x, s * u);
    if (h < lo) lo = h; if (h > hi) hi = h;
  }
  return hi - lo >= MIN_RANGE;
}

/** The seat: the window move (ox, oz) within SEAT_X / SEAT_Z that suits the class best; (0, 0) unless it gains SEAT_GAIN. */
export function seatFor(bf, S, cls, shadowW = 0) {
  const base = bf.ground, P = probes(S);
  const here = scoreOf(cls, bf, base, S, P, shadowW);
  let best = { ox: 0, oz: 0, score: here };
  for (let ox = -SEAT_X; ox <= SEAT_X + 1e-9; ox += SEAT_STEP) for (let oz = -SEAT_Z; oz <= SEAT_Z + 1e-9; oz += SEAT_STEP) {
    if (!ox && !oz) continue;
    const sc = scoreOf(cls, bf, shifted(base, ox, oz), S, P, shadowW);
    const better = sc > best.score + 1e-9 || (Math.abs(sc - best.score) <= 1e-9 && Math.hypot(ox, oz) < Math.hypot(best.ox, best.oz));
    if (better) best = { ox, oz, score: sc };
  }
  if (!(best.score >= here + SEAT_GAIN) || !Number.isFinite(best.score)) return { ox: 0, oz: 0, score: here, here, gain: 0 };
  return { ox: Math.round(best.ox * 10) / 10, oz: Math.round(best.oz * 10) / 10, score: best.score, here, gain: best.score - here };
}

/** The hug: per column, the front's offset (within HUG) to its ground - the contour through the gate, the crest, or the edge. */
export function hugFor(bf, S, cls) {
  const s = S.s, WZ = s * S.z, X = S.X;
  const H = (x, u) => SLOPES.heightOf(bf, x, s * u);
  const h0 = H(S.gate.x, WZ);
  const raw = [];
  for (let k = 0; k <= HUG_N; k++) {
    const x = -X + (2 * X * k) / HUG_N;
    let best = 0, bestV = Infinity;
    for (let d = -HUG; d <= HUG + 1e-9; d += 0.1) {
      const u = WZ + d;
      const v = cls === 'ridge' ? -H(x, u)
        : cls === 'plateau' ? -(H(x, u + 0.75) - H(x, u - 0.75))
        : Math.abs(H(x, u) - h0) + Math.abs(d) * 1e-3;   // the crossing nearest the line the siege drew
      if (v < bestV - 1e-12) { bestV = v; best = d; }
    }
    raw.push(Math.round(best * 100) / 100);
  }
  const off = raw.map((v, k) => {
    const a = raw[Math.max(0, k - 1)], b = raw[Math.min(raw.length - 1, k + 1)];
    return Math.round(((a + 2 * v + b) / 4) * 100) / 100;
  });
  if (off.every((v) => Math.abs(v) < 0.05)) return null;
  return { off, X, cls };
}

/** The courses that stand on a cliff: the drop from just inside the (hugged) wall to just outside it. */
export function cliffsOf(bf, S) {
  const s = S.s, WZ = s * S.z;
  const out = [];
  for (const g of S.segs) {
    if (g.gate) continue;
    const x = (g.x0 + g.x1) / 2, u = WZ + hugAt(S.hug, x);
    const drop = SLOPES.heightOf(bf, x, s * (u + 1.5)) - SLOPES.heightOf(bf, x, s * (u - 3));
    if (drop >= CLIFF_DH) out.push({ seg: g, drop });
  }
  return out;
}

/** A spur's neck: the stretch of the front whose approach is most nearly level (a third of the front, centred there). */
export function neckOf(bf, S) {
  const s = S.s, WZ = s * S.z, X = S.X;
  let bx = 0, bv = Infinity;
  for (let k = 0; k <= 12; k++) {
    const x = -X + (2 * X * k) / 12;
    const v = Math.abs(SLOPES.heightOf(bf, x, s * WZ) - SLOPES.heightOf(bf, x, s * (WZ - 6)));
    if (v < bv - 1e-12) { bv = v; bx = x; }
  }
  return { x: Math.round(bx * 10) / 10, w: Math.round((2 * X / 3) * 10) / 10, u0: WZ - 5.2, u1: WZ - 2.4 };
}

/** The ground with the neck ditch cut into it: lower by DITCH_DH, and a scramble (pace DITCH_PACE) for whoever crosses. */
export function withDitch(base, S, neck) {
  const s = S.s;
  return Object.assign({}, base, {
    at: (x, z) => {
      const c = base.at.call(base, x, z);
      const u = s * z;
      if (u < neck.u0 || u > neck.u1 || Math.abs(x - neck.x) > neck.w / 2) return c;
      return Object.assign({}, c, { h: Math.max(0, ((c && c.h) || 0) - DITCH_DH * (base.depthScale || 1)), ditch: true, pace: DITCH_PACE });   // V1225_FORT_ON_SLOPE - the depth in this ground's heights
    },
    ditch: neck,
  });
}

/**
 * Conform a siege's fort to its ground (siege.makeSiege calls this once, after the siege is made and before its defenders and its
 * engines are placed). Returns what was done ({ cls, ox, oz, gain, hug, cliffs, ditch }) or null when nothing was.
 */
export function conform(bf, S, K, planeId = null) {
  if (!CONFORM_ON || !bf || !S || !bf.ground || typeof bf.ground.at !== 'function') return null;
  const cls = sitingOf(K && K.id);
  if (!SEATED.has(cls) || !hasRelief(bf, S)) return null;
  const magic = magicOf(planeId), shadowW = MAGIC_SHADOW[magic] || 0;   // V1222_MAGIC_SITING
  const seat = seatFor(bf, S, cls, shadowW);
  if (seat.ox || seat.oz) bf.ground = shifted(bf.ground, seat.ox, seat.oz);
  if (typeof bf.ground.fortSeat === 'function') bf.ground = bf.ground.fortSeat(bf.ground, S, { wallZ: S.s * S.z });   // V1225_FORT_ON_SLOPE - the seat found, the platform cut: the hug and the cliffs read the terraced ground
  const pprof = PS.fortProfile(planeId);   // V1249_PLANE_SIEGE — static refuses hug; highly morphic doubles hug
  let hug = (cls === 'plain' || (pprof && pprof.noHug)) ? null : hugFor(bf, S, cls);
  if (hug && pprof && pprof.hugMult > 1) {
    hug = { ...hug, off: hug.off.map((v) => Math.max(-HUG * 1.8, Math.min(HUG * 1.8, Math.round(v * pprof.hugMult * 100) / 100))) };
  }
  if (hug) S.hug = hug;
  const cliffs = cliffsOf(bf, S);
  for (const c of cliffs) { c.seg.cliff = true; c.seg.hp = Math.round(c.seg.hp * CLIFF_HP); c.seg.hp0 = c.seg.hp; }
  let neck = null;
  if (cls === 'spur') { neck = neckOf(bf, S); bf.ground = withDitch(bf.ground, S, neck); }
  const done = { cls, ox: seat.ox, oz: seat.oz, gain: Math.round(seat.gain * 1000) / 1000, hug: !!hug, cliffs: cliffs.length, ditch: neck, lines: [], magic, shadow: shadowW > 0 ? Math.round(shadowOf(bf, bf.ground, S) * 100) / 100 : null };
  if (!done.ox && !done.oz && !hug && !cliffs.length && !neck) return null;
  S.conform = done;
  const C = CLASSES[cls] || {};
  done.lines.push(`THE FORT TAKES ITS GROUND (${cls}): ${C.ring || 'as it was drawn'}${seat.ox || seat.oz ? '; it stands where its ground is' : ''}.`);
  if (cliffs.length) done.lines.push(`${cliffs.length} course${cliffs.length === 1 ? ' stands' : 's stand'} on a cliff: the cliff is the wall, and no ladder reaches ${cliffs.length === 1 ? 'it' : 'them'}.`);
  if (shadowW > 0 && done.shadow > 0) done.lines.push(`The ${magic === 'wild' ? 'wild' : 'hot'} Essence of this plane: the fort keeps a crest between its plaza and the approach (${Math.round(done.shadow * 100)} % of the lines to it hidden), out of a blast's line.`);   // V1222_MAGIC_SITING
  if (neck) done.lines.push('A neck ditch is cut across the level approach: whoever crosses it scrambles down and climbs out under the wall.');
  return done;
}

export function selfCheck() {
  const p = [];
  const mkS = (X = 24) => ({ s: 1, X, z: 8, gate: { x: 0 }, plaza: { x: 0, z: 16 }, enclosure: { depth: 20 }, lines: [],
    segs: Array.from({ length: 8 }, (_, i) => ({ i, x0: -X + (i * X) / 4, x1: -X + ((i + 1) * X) / 4, hp: 40, hp0: 40, gate: i === 4 })) });
  const G = (fn) => ({ source: 'test', at: (x, z) => ({ h: fn(x, z), water: false }) });
  // flat: nothing
  { const bf = { g: { relief: 1.7 }, ground: G(() => 0.4) }, S = mkS(), g0 = bf.ground;
    if (conform(bf, S, { id: 'hillfort' }) !== null || bf.ground !== g0 || S.hug || S.conform) p.push('a flat field was conformed'); }
  // a hill off to one side: a summit kind moves its plaza onto it
  { const hill = (x, z) => 0.2 + 0.6 * Math.exp(-((x - 8) ** 2 + (z - 22) ** 2) / 120);
    const bf = { g: { relief: 1.7 }, ground: G(hill) }, S = mkS();
    const before = SLOPES.heightOf(bf, S.plaza.x, S.plaza.z);
    const d = conform(bf, S, { id: 'motte' });
    const after = SLOPES.heightOf(bf, S.plaza.x, S.plaza.z);
    if (!d || !(after > before + 0.1)) p.push(`a summit kind did not take the height (${before.toFixed(2)} -> ${after.toFixed(2)})`); }
  // the knob: off is nothing
  { setConform(false); const bf = { g: { relief: 1.7 }, ground: G((x, z) => 0.2 + z * 0.01) }, S = mkS(); const g0 = bf.ground;
    if (conform(bf, S, { id: 'hillfort' }) !== null || bf.ground !== g0) p.push('CONFORM off still conformed'); setConform(true); }
  return p;
}
