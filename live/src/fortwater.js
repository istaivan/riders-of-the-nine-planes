// ============================================================================
// FORTWATER - V1221_WATER (Riders 12.21, Claude Opus 5.5). THE MOAT WHERE WATER CAN REACH.
//   + V1222_MOAT_FILL (12.22): the moat before the escalade.
//   + V1222_MOAT_FLUIDS (12.22): a moat fills with its PLANE's fluid, and the plane's morphic trait decides whether it may be dug.
//
// Douglas, 2026-11-13 (ROADMAP V1216_SOON_CONFORM, its later part): "you will later still bring in bodies of water into the equation,
// how the moats and stuff align appropriately". Before 12.21 a fort's ditch was PRESENTATION ONLY: V1187_FIELD_DETAIL drew the plan's
// ditch (as water when `kind.detail.water`) and nothing on the field noticed it. Now, through the one height function:
//  - every kind whose plan has a ditch (30 of fortcraft's kinds) has it CUT into the field's ground along the drawn band (BAND off the
//    wall, the gate's causeway left whole);
//  - a ditch the plan means to be WET (the 14 moat kinds) holds liquid only where the field's OWN fluid lies within REACH of it - a leat
//    can be dug that far; where none can reach it, it is a DRY ditch, and the card says so;
//  - a dry ditch is scrambled through (fortconform.DITCH_PACE), like 12.20's neck ditch.
// Douglas, 2026-11-14: "decide what moats are filled with other-than-water when the plane is exotic ... especially the weird purple
// roguelike planes, are their physics weird and stuff what does our lore Already Say". The lore already says (data.js, geodesy.js):
//  - every plane has a FLUID below its sea (geodesy.FLUIDS: water, molten glass, the still, light-drinking water, thin water/quicksilver,
//    raw arcana, slag-melt, black water; the Farther ring's tide, slurry, the blow, ichor, leaf-water) - a moat fills with THAT, and
//    MOAT_FLUIDS says how a company crosses it (pace), what it does to them (harm), and what filling it takes (fill);
//  - every plane has a MORPHIC trait: a STATIC plane "does not consent to be rearranged" - nothing is dug there: no leat, no cut
//    ditch; a HIGHLY MORPHIC plane's "walls are suggestions" - a course the attackers filled reopens as the ground heals (REOPEN s).
// A kind with no ditch, or setWater(false): nothing changes, byte for byte.
// ============================================================================
import { DITCH_PACE } from './fortconform.js';
import { fluidOf } from './geodesy.js';
import { traitsFor, PLANES } from './data.js';
import { moatImmune } from './mounttraits.js';   // V1226_FLYING_MOUNTS
import * as FOOT from './fortfoot.js';   // V1236_MOAT_RING - the fort's own outline

export const MARK = 'V1221_WATER';
let ON = true;
/** The knob: off is 12.20 exactly (the ditch drawn, not dug). */
export function setWater(v) { ON = !!v; return ON; }
export function waterOn() { return ON; }

// V1226_FIXES_FORTWATER (Hydrogen): REACH 12 -> 15 and CAUSEWAY 1.5 -> 2.05, after 12.26's wallAt took a closed plan's own front.
// V1227_FORTWATER_NOTES - what the two constants ARE, restored (12.26 deleted both comments), with why each moved.
export const REACH = 15;            // field units: how far a leat may be dug from the field's own fluid to fill a moat (a design choice; 12 through 12.25)
export const MOAT_DH = 0.12;        // the ditch cut into the ground (raw height, before relief)
export const BAND = [2.2, 3.6];     // its span in front of the wall (siege.js draws it at 2.6 and 3.1; a company at the wall stands at FACE 2)
export const CAUSEWAY = 2.05;       // the gate's causeway: half the gate course's width and a hair (a course is 2X/12 = 4 wide; at 1.5 the ditch was cut across the gate's two edges). siege.js V1187 draws no ditch there
export const REOPEN = 30;           // seconds: on a highly morphic plane a filled course heals open again

// V1222_MOAT_FILL - THE MOAT BEFORE THE ESCALADE (12.21 measured a dug wet moat changing nothing: the storm went in by the gate). A
// ladder party or a tower at a course fronted by a WET moat must first fill it - fascines and earth thrown in under the wall, under
// fire - before a ladder goes up or a tower rolls; at a DRY ditch only the tower must (it cannot roll over a ditch; a ladder crosses
// one). Seconds of a full company's work (a weakened company works slower), against ladders' climb 5 and a tower's dock 6. Design values;
// a moat's fluid multiplies them (MOAT_FLUIDS.fill).
export const FILL = Object.freeze({ wet: Object.freeze({ ladders: 8, tower: 14 }), dry: Object.freeze({ ladders: 0, tower: 8 }) });

/**
 * V1222_MOAT_FLUIDS - each plane's fluid in a moat. pace: how fast a company crosses it (water's is sites.PACE.wade, flagged `wade`);
 * harm: the share of a company's men lost each second it stands in it; fill: how much harder it is to fill than water; how: the fill.
 * Read from the fluid's own lore (geodesy.FLUIDS / farther.FAR_FLUIDS `says`). Design values; the card speaks each.
 */
export const MOAT_FLUIDS = Object.freeze({
  water:       { wade: true, pace: 0.45, harm: 0,     fill: 1,   how: 'fascines' },
  brine:       { pace: 0.35, harm: 0,     fill: 1,   how: 'fascines', says: 'the still: it does not move, and it does not let a man move much either' },
  inkwater:    { pace: 0.45, harm: 0,     fill: 1,   how: 'fascines', says: 'water that drinks the light: a man in it cannot see the wall above him' },
  blackwater:  { pace: 0.4,  harm: 0,     fill: 1,   how: 'fascines', says: 'black water that has never seen a sky, cold to the bone' },
  quicksilver: { pace: 0.6,  harm: 0,     fill: 2,   how: 'a bridge (fascines float on it)', says: 'thin water: a man walks on it, slowly, and a fascine will not sink in it' },
  magma:       { pace: 0.22, harm: 0.03,  fill: 2,   how: 'stone and earth (fascines burn)', says: 'molten glass: it cannot be waded, and what goes in burns' },
  slagmelt:    { pace: 0.22, harm: 0.025, fill: 2,   how: 'stone and earth (fascines burn)', says: 'slag-melt: the melt of everything that was ever burned, and still burning' },
  arcana:      { pace: 0.45, harm: 0.015, fill: 1.5, how: 'fascines, which come out the far side changed', says: 'raw arcana pooled in the moat: do not drink it' },
  tide:        { pace: 0.45, harm: 0,     fill: 1.5, how: 'fascines against the tide', says: 'the tide that stands because the law says it stands' },
  slurry:      { pace: 0.55, harm: 0,     fill: 0.5, how: 'a little earth (it is half earth already)', says: 'slurry: silt still deciding whether it is water' },
  blow:        { pace: 0.3,  harm: 0,     fill: 3,   how: 'weighted nets (the wind will not hold a fascine)', says: 'the blow: wind pooled until it would hold a hull; it throws a man back' },
  ichor:       { pace: 0.4,  harm: 0,     fill: 1,   how: 'fascines', says: 'ichor, the fluid the bone allowed: it clings' },
  leaf:        { pace: 0.45, harm: 0,     fill: 1.5, how: 'fascines, each with its receipt', says: 'leaf-water, with a receipt; the receipt is the shine' },
});
export function moatFluid(id) { return MOAT_FLUIDS[id] || MOAT_FLUIDS.water; }

/** The seconds of filling an engine of this id needs at this siege's ditch before it may work (0: none, or nothing was dug). */
export function fillNeed(siege, id) {
  const m = siege && siege.moat;
  if (!ON || !m || m.dug === false) return 0;
  const base = ((m.wet ? FILL.wet : FILL.dry)[id]) || 0;
  return m.wet ? base * moatFluid(m.fluid).fill : base;
}

/** A kind's ditch from its plan: null, or { plannedWet }. */
export function ditchOf(K) {
  const D = K && K.detail;
  if (!D || !D.ditch) return null;
  return { plannedWet: !!(D.water || K.moat) };
}

/** The nearest of the field's own fluid to the ditch line within REACH: { dist, fluid } or null. */
export function waterReach(bf, S, wallAt, reach = REACH) {
  const g = bf && bf.ground;
  if (!g || typeof g.at !== 'function') return null;
  const s = S.s;
  let best = null, fluid = null;
  for (let x = -S.X; x <= S.X + 1e-9; x += 2) {
    const u0 = wallAt(x) - (BAND[0] + BAND[1]) / 2;
    for (let dx = -reach; dx <= reach + 1e-9; dx += 2) for (let du = -reach; du <= reach + 1e-9; du += 2) {
      const d = Math.hypot(dx, du);
      if (d > reach || (best != null && d >= best)) continue;
      let c = null; try { c = g.at(x + dx, s * (u0 + du)); } catch (_) { c = null; }
      if (c && (c.water || c.deep || c.wade) && !c.moat) { best = d; fluid = c.fluid || null; }
    }
  }
  return best == null ? null : { dist: Math.round(best * 10) / 10, fluid };
}

/** The ground with the ditch dug into it: lower by MOAT_DH along the band; a wet one is the fluid (its pace, its harm); a dry one scrambled. */
export function withDitch(base, S, wallAt, wet, fluidId = 'water') {
  const s = S.s, gx = S.gate.x, X = S.X, F = moatFluid(fluidId);
  return Object.assign({}, base, {
    at: (x, z) => {
      const c = base.at.call(base, x, z);
      if (Math.abs(x) > X || Math.abs(x - gx) < CAUSEWAY) return c;
      const off = wallAt(x) - s * z;   // how far in front of the wall (fort space: the wall at wallAt, the attackers below it)
      if (off < BAND[0] || off > BAND[1]) return c;
      const h = Math.max(0, ((c && c.h) || 0) - MOAT_DH * (base.depthScale || 1));   // V1225_FORT_ON_SLOPE - the depth in this ground's heights
      if (!wet) return Object.assign({}, c, { h, ditch: true, pace: DITCH_PACE, moat: 'dry' });
      return F.wade ? Object.assign({}, c, { h, water: true, wade: true, moat: 'wet', fluid: fluidId })
        : Object.assign({}, c, { h, water: true, pace: F.pace, moat: 'wet', fluid: fluidId, moatHarm: F.harm || 0 });
    },
    moat: { wet, fluid: wet ? fluidId : null },
  });
}

/** The plane's fluid and its morphic trait (data.js / geodesy.js). */
export function planeOf(planeId) {
  const p = (PLANES || []).find((q) => q && q.id === planeId) || null;
  const t = traitsFor(planeId || 'material') || {};
  let fl = 'water'; try { fl = fluidOf(planeId || 'material', p && p.arcana).id; } catch (_) { fl = 'water'; }
  return { fluid: fl, morphic: (t.morphic && t.morphic.id) || 'alterable' };
}

/**
 * Dig a siege's ditch (siege.makeSiege calls this last, after the fort has taken its ground and a site has laid its own): returns
 * { wet, planned, dist, fluid, dug, lines } and sets bf.ground, or null when the kind has no ditch or the knob is off.
 */
// ============================================================================
// V1236_MOAT_RING / V1236_MOAT_LEVEL / V1236_WATER_WAY (Riders 12.36, Claude Opus 5.5). THE MOAT THAT FOLLOWS THE FORT, LIES LEVEL, AND
// JOINS THE WATER THAT FEEDS IT. Laid once onto a half-pace grid when the siege is made (the sampler reads the grid: a lookup stays a
// lookup):
//  - THE RING: the ditch before the front (12.21's band, the causeway whole) runs on round the circuit's flanks and back at the same
//    stand-off, and round a composite's citadel ward inside it (its own ditch, a causeway on its gate side). Not on a terrace the fort
//    abuts (V1236_ABUT: the rock is the wall there).
//  - THE LEVEL: water lies level. The ring is cut into REACHES - one per terrace where the fort stands on terraces (V1236_TERRACES), else
//    by RING_REACH paces of its run - each with its floor at its lowest ground less the ditch's depth; a reach is WET only where the
//    ditch can be dug down to its source's surface (MAX_DIG), and its water stands at the source's level; a reach above that is a DRY
//    ditch (the uphill side of a hill fort). A dam holds each reach (where two reaches meet, the water steps).
//  - THE WATER'S WAY: a LEAT is cut from the nearest of the field's own water to the ring (the inflow), and a SPILL from the ring's far
//    side to the nearest water at or below the moat's level (the outflow); where the ring meets a river or a lake the two are one water.
// setMoatRing(false) = 12.35 (the front band, wet or dry as one).
// ============================================================================
export const RING_RES = 0.5;            // the grid's step (field units)
export const RING_REACH = 14;           // paces of run to a reach where no terrace says otherwise
export const MAX_DIG = 0.3;             // raw height (x the ground's depthScale) a ditch may be dug below its floor to meet its water
export const LEAT_W = 0.75;             // half-width of a leat or a spill
export const WARD_BAND = [0.6, 1.6];    // a citadel ward's own ditch, outside its wall
const K_RING = 1, K_WARD = 2, K_LEAT = 3, K_SPILL = 4;
let RING = true;
export function setMoatRing(v) { RING = !!v; return RING; }
export function moatRingOn() { return RING; }

/** The ring's plan on a grid (fort space: x across, u = s * z); reads the natural ground through base.at only. */
export function ringPlan(base, S, wallAt, wantWater = true) {
  const s = S.s || 1, X = S.X, gx = S.gate ? S.gate.x : 0, ds = base.depthScale || 1;
  const outline = S.foot && S.foot.outer && S.foot.outer.pts && S.foot.outer.pts.length >= 3 ? S.foot.outer.pts : null;
  let uMin = Infinity, uMax = -Infinity;
  for (let x = -X; x <= X + 1e-9; x += 1) { const w = wallAt(x); if (w < uMin) uMin = w; if (w > uMax) uMax = w; }
  if (outline) for (const p of outline) { if (p[1] < uMin) uMin = p[1]; if (p[1] > uMax) uMax = p[1]; }
  else if (S.enclosure && S.enclosure.backZ != null) uMax = Math.max(uMax, S.enclosure.backZ);
  const pad = Math.max(BAND[1], REACH) + 4;
  const x0 = -X - pad, u0 = uMin - pad;
  const nx = Math.ceil((2 * X + 2 * pad) / RING_RES) + 1, nu = Math.ceil((uMax - uMin + 2 * pad) / RING_RES) + 1, N = nx * nu;
  const kind = new Uint8Array(N), reach = new Int16Array(N).fill(-1), level = new Float32Array(N), h0 = new Float32Array(N), wet0 = new Uint8Array(N);
  const fl0 = new Array(N);
  const ward = outline && S.foot.composite ? (S.foot.inner || []).find((w) => w && w.role === 'citadel' && w.pts && w.pts.length >= 3) : null;
  let wardGate = null;
  if (ward) { const nb = FOOT.nearest(ward.pts, gx, wallAt(Math.max(-X, Math.min(X, gx)))); wardGate = { x: nb.x, u: nb.z }; }
  const P = S.platform, terr = P && P.bands && P.bands.length > 1 ? P : null;
  const abutAt = (x, u) => !!(terr && terr.bands.some((b) => b.abut && ((terr.axis === 'x' ? x : u) >= b.a && (terr.axis === 'x' ? x : u) <= b.b)));
  for (let j = 0; j < nu; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * RING_RES, u = u0 + j * RING_RES, k = j * nx + i;
    let c = null; try { c = base.at.call(base, x, s * u); } catch (_) { c = null; }
    h0[k] = (c && c.h) || 0;
    if (c && (c.water || c.deep || c.wade) && !c.moat) { wet0[k] = 1; fl0[k] = c.fluid || null; }
    if (abutAt(x, u)) continue;
    const inX = Math.abs(x) <= X;
    let kd = 0;
    if (inX) { const off = wallAt(x) - u; if (off >= BAND[0] && off <= BAND[1] && Math.abs(x - gx) >= CAUSEWAY) kd = K_RING; }
    const frontOf = inX && u < wallAt(x);
    if (!kd && outline && !frontOf && !FOOT.inside(outline, x, u)) { const d = FOOT.nearest(outline, x, u).d; if (d >= BAND[0] && d <= BAND[1]) kd = K_RING; }
    if (!kd && ward && FOOT.inside(outline, x, u) && !FOOT.inside(ward.pts, x, u)) {
      const d = FOOT.nearest(ward.pts, x, u).d;
      if (d >= WARD_BAND[0] && d <= WARD_BAND[1] && !(wardGate && Math.hypot(x - wardGate.x, u - wardGate.u) < CAUSEWAY)) kd = K_WARD;
    }
    if (kd) kind[k] = kd;
  }
  // THE REACHES: by terrace, else by the run's angle round the fort's middle; the ward's ditch its own
  let cx = 0, cu = 0, nr = 0;
  for (let k = 0; k < N; k++) if (kind[k] === K_RING) { cx += x0 + (k % nx) * RING_RES; cu += u0 + Math.floor(k / nx) * RING_RES; nr++; }
  cx = nr ? cx / nr : 0; cu = nr ? cu / nr : 0;
  const runReaches = Math.max(1, Math.round((nr * RING_RES * RING_RES) / ((BAND[1] - BAND[0]) * RING_REACH)));
  const nRing = terr ? terr.bands.length : runReaches;
  const reaches = Array.from({ length: nRing + 1 }, () => ({ floor: Infinity, n: 0, wet: false, level: null, dry: false }));
  for (let k = 0; k < N; k++) {
    if (!kind[k]) continue;
    const x = x0 + (k % nx) * RING_RES, u = u0 + Math.floor(k / nx) * RING_RES;
    let r;
    if (kind[k] === K_WARD) r = nRing;
    else if (terr) { const v = terr.axis === 'x' ? x : u; r = terr.bands.findIndex((b) => v >= b.a && v <= b.b); if (r < 0) r = v < terr.bands[0].a ? 0 : terr.bands.length - 1; }
    else r = Math.min(runReaches - 1, Math.floor(((Math.atan2(x - cx, u - cu) + Math.PI) / (2 * Math.PI)) * runReaches));
    reach[k] = r;
    const f = h0[k] - MOAT_DH * ds;
    if (f < reaches[r].floor) reaches[r].floor = f;
    reaches[r].n++;
  }
  const plan = { x0, u0, nx, nu, kind, reach, level, reaches, inflow: null, spill: null, leat: 0, merged: 0, fluid: null, ring: 0, ward: 0, cut: 0 };
  for (let k = 0; k < N; k++) { if (kind[k] === K_RING) plan.ring++; else if (kind[k] === K_WARD) plan.ward++; }
  if (!wantWater) return plan;
  // THE SOURCE: the field's own water nearest the ring (a breadth-first distance over the grid, 8 neighbours)
  const dist = new Float32Array(N).fill(Infinity), src = new Int32Array(N).fill(-1), Q = [];
  for (let k = 0; k < N; k++) if (wet0[k]) { dist[k] = 0; src[k] = k; Q.push(k); }
  const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  for (let q = 0; q < Q.length; q++) {   // a wavefront (good enough on a grid this size: within a node of the true distance)
    const k = Q[q], i = k % nx, j = Math.floor(k / nx);
    for (const [di, dj, w] of D8) {
      const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nu) continue;
      const kk = jj * nx + ii, nd = dist[k] + w * RING_RES;
      if (nd < dist[kk] - 1e-9) { dist[kk] = nd; src[kk] = src[k]; Q.push(kk); }
    }
  }
  let inK = -1;
  for (let k = 0; k < N; k++) if (kind[k] === K_RING && src[k] >= 0 && (inK < 0 || dist[k] < dist[inK])) inK = k;
  if (inK < 0 || !(dist[inK] <= REACH)) return plan;
  const W = src[inK], hs = h0[W];
  plan.fluid = fl0[W] || null;
  plan.inflow = { x: x0 + (inK % nx) * RING_RES, u: u0 + Math.floor(inK / nx) * RING_RES, wx: x0 + (W % nx) * RING_RES, wu: u0 + Math.floor(W / nx) * RING_RES, dist: Math.round(dist[inK] * 10) / 10, level: hs };
  for (const R of reaches) {
    if (!R.n) continue;
    if (R.floor - hs <= MAX_DIG * ds) { R.wet = true; R.level = Math.min(R.floor, hs); }
    else R.dry = true;
  }
  const carve = (ax, au, bx, bu, kd, hFrom, hTo) => {
    const L = Math.hypot(bx - ax, bu - au); if (!(L > 0)) return 0;
    let n = 0;
    for (let t = 0; t <= L; t += RING_RES * 0.5) {
      const px = ax + ((bx - ax) * t) / L, pu = au + ((bu - au) * t) / L, hw = hFrom + ((hTo - hFrom) * t) / L;
      for (let dx = -LEAT_W; dx <= LEAT_W + 1e-9; dx += RING_RES) for (let du = -LEAT_W; du <= LEAT_W + 1e-9; du += RING_RES) {
        if (Math.hypot(dx, du) > LEAT_W + 1e-9) continue;
        const i = Math.round((px + dx - x0) / RING_RES), j = Math.round((pu + du - u0) / RING_RES);
        if (i < 0 || j < 0 || i >= nx || j >= nu) continue;
        const k = j * nx + i;
        if (kind[k] || wet0[k]) continue;
        kind[k] = kd; level[k] = Math.min(h0[k] - MOAT_DH * ds * 0.5, hw); n++;
        if (h0[k] - level[k] > plan.cut) plan.cut = h0[k] - level[k];
      }
    }
    return n;
  };
  // THE LEAT (the inflow), if any reach is wet and the water is not already at the ring
  const anyWet = reaches.some((R) => R.wet);
  if (anyWet && dist[inK] > RING_RES * 1.5) plan.leat = carve(plan.inflow.wx, plan.inflow.wu, plan.inflow.x, plan.inflow.u, K_LEAT, hs, hs);
  // THE SPILL (the outflow): from the wet ring node farthest from the inflow to the nearest water at or below its reach's level
  if (anyWet) {
    let far = -1, fd = 8;   // V1236_SPILL_DOWNSTREAM - the ring point nearest water that is not the inflow's, at or below its reach's level
    for (let k = 0; k < N; k++) {
      if (kind[k] !== K_RING || !reaches[reach[k]] || !reaches[reach[k]].wet || src[k] < 0 || !(dist[k] <= REACH * 1.5)) continue;
      const x = x0 + (k % nx) * RING_RES, u = u0 + Math.floor(k / nx) * RING_RES, Wk = src[k];
      const wkx = x0 + (Wk % nx) * RING_RES, wku = u0 + Math.floor(Wk / nx) * RING_RES;
      if (Math.hypot(x - plan.inflow.x, u - plan.inflow.u) < 12 || Math.hypot(wkx - plan.inflow.wx, wku - plan.inflow.wu) < 12) continue;
      if (h0[Wk] > reaches[reach[k]].level + 1e-6) continue;
      if (far < 0 || dist[k] < dist[far]) { far = k; fd = 12; }
    }
    if (far >= 0 && fd > 8 && src[far] >= 0 && dist[far] <= REACH * 1.5) {
      const Wo = src[far], lv = reaches[reach[far]].level;
      const wox = x0 + (Wo % nx) * RING_RES, wou = u0 + Math.floor(Wo / nx) * RING_RES;
      if (h0[Wo] <= lv + 1e-6 && Math.hypot(wox - plan.inflow.wx, wou - plan.inflow.wu) > 8) {
        const fx = x0 + (far % nx) * RING_RES, fu = u0 + Math.floor(far / nx) * RING_RES;
        const n = dist[far] > RING_RES * 1.5 ? carve(fx, fu, wox, wou, K_SPILL, lv, h0[Wo]) : 0;
        plan.spill = { x: fx, u: fu, wx: wox, wu: wou, dist: Math.round(dist[far] * 10) / 10, nodes: n };
      }
    }
  }
  for (let k = 0; k < N; k++) if (kind[k] === K_RING && dist[k] <= RING_RES * 1.5) plan.merged++;
  return plan;
}

/** The ground with the ring dug into it, from the plan's grid. */
export function withRing(base, S, plan, fluidId = 'water') {
  const s = S.s || 1, F = moatFluid(fluidId), ds = base.depthScale || 1;
  return Object.assign({}, base, {
    at: (x, z) => {
      const c = base.at.call(base, x, z);
      if (!c) return c;
      const i = Math.round((x - plan.x0) / RING_RES), j = Math.round((s * z - plan.u0) / RING_RES);
      if (i < 0 || j < 0 || i >= plan.nx || j >= plan.nu) return c;
      const k = j * plan.nx + i, kd = plan.kind[k];
      if (!kd) return c;
      if (c.water && !c.moat) return Object.assign({}, c, { moat: 'joined' });   // where the ring meets the river or the lake: one water
      const R = plan.reaches[plan.reach[k]] || null;
      const runs = kd === K_LEAT || kd === K_SPILL;
      if (!runs && !(R && R.wet)) return Object.assign({}, c, { h: Math.max(0, (c.h || 0) - MOAT_DH * ds), ditch: true, pace: DITCH_PACE, moat: 'dry' });
      const h = Math.max(0, runs ? plan.level[k] : R.level);
      const tag = kd === K_LEAT ? 'leat' : kd === K_SPILL ? 'spill' : 'wet';
      return F.wade ? Object.assign({}, c, { h, water: true, wade: true, moat: tag, fluid: fluidId })
        : Object.assign({}, c, { h, water: true, pace: F.pace, moat: tag, fluid: fluidId, moatHarm: F.harm || 0 });
    },
    moat: { wet: plan.reaches.some((R) => R.wet), fluid: fluidId, ring: true },
  });
}

/** The card's lines for a ring. */
function ringLines(plan, F, fluid) {
  const wetN = plan.reaches.filter((R) => R.wet).length, all = plan.reaches.filter((R) => R.n).length, dryN = plan.reaches.filter((R) => R.dry).length;
  const what = fluid && fluid !== 'water' ? F.says : 'water';
  const out = [];
  if (wetN) {
    out.push(`THE MOAT: water reaches it ${plan.leat ? `by a leat from ${plan.inflow.dist} paces off` : 'where the ring meets the river or the lake: one water'}; `   // V1236_CARD_WORDS - 12.21's words first
      + `it rings the walls${plan.ward ? ' and the citadel within' : ''}, ${wetN} of its ${all} reach${all === 1 ? '' : 'es'} holding ${what}`
      + `${plan.spill ? `, and runs out again by a spill to the water below` : ''}.`);
    if (dryN) out.push(`${dryN} reach${dryN === 1 ? ' stands' : 'es stand'} dry above the water: no leat climbs to ${dryN === 1 ? 'it' : 'them'}.`);
  } else out.push('THE MOAT IS DRY: no water lies near enough, or low enough, to fill it. The ditch rings the walls and is scrambled, not swum.');
  return out;
}

// V1237_MOAT_SENSE - a moat where the terrain beside the fort makes sense of one (Douglas: "we just thought moats were nice")
export const WET_TILES = new Set(['water', 'ford', 'swamp']);
export const DIGGABLE = new Set(['plains', 'scrub', 'forest', 'hills', 'road', 'swamp', 'ford']);
let SENSE = true;
export function setMoatSense(v) { SENSE = !!v; return SENSE; }
/** What the terrain round a fort allows: { wet: water beside it, dig: its own square can be dug } - or null when no terrain was handed in. */
export function terrainSays(around) {
  const t = around && Array.isArray(around.tiles) ? around.tiles : null;
  if (!SENSE || !t || t.length < 9) return null;
  return { wet: t.some((x) => WET_TILES.has(x)), dig: DIGGABLE.has(t[4]), here: t[4] };
}
export function lay(bf, S, K, wallAt, planeId = null, around = null) {
  if (!ON || !bf || !S || !bf.ground || typeof bf.ground.at !== 'function') return null;
  const d = ditchOf(K);
  if (!d) return null;
  const says = terrainSays(around);   // V1237_MOAT_SENSE
  if (says && d.plannedWet && !says.wet) { S.lines = S.lines || []; S.moatWhy = 'no water beside it'; return { wet: false, planned: true, dist: null, fluid: null, dug: false, none: true, lines: ['NO MOAT: no water lies beside the fort, and nobody digs a moat that cannot be filled. The walls stand on the open ground.'] }; }
  if (says && !d.plannedWet && !says.dig) { S.moatWhy = `the ground is ${says.here || 'rock'}`; return { wet: false, planned: false, dist: null, fluid: null, dug: false, none: true, lines: [`NO DITCH: the ground here is ${says.here === 'sand' ? 'sand, and a ditch in it fills as fast as it is dug' : 'rock'}. The walls stand on it.`] }; }
  const P = planeOf(planeId);
  if (P.morphic === 'static') {   // "This plane does not consent to be rearranged": nothing is dug, no leat is cut
    const at = d.plannedWet ? waterReach(bf, S, wallAt, 0.5) : null;   // only fluid the ground already holds AT the ditch line
    return { wet: false, planned: d.plannedWet, dist: at ? at.dist : null, fluid: null, dug: false,
      lines: ['THE PLANE DOES NOT CONSENT TO BE DUG: the ditch is drawn on the ground, not cut into it; no leat could be made to fill a moat.'] };
  }
  if (RING) {   // V1236_MOAT_RING - the ring, its reaches, its water's way
    const plan = ringPlan(bf.ground, S, wallAt, d.plannedWet);
    if (!d.plannedWet) for (const R of plan.reaches) { R.wet = false; R.dry = false; }
    const wetR = plan.reaches.some((R) => R.wet);
    const fluidR = wetR ? (plan.fluid || P.fluid) : null;
    bf.ground = withRing(bf.ground, S, plan, fluidR || 'water');
    const FR = moatFluid(fluidR);
    const linesR = d.plannedWet ? ringLines(plan, FR, fluidR) : ['A dry ditch rings the walls: a company scrambles down it and climbs out under the wall.'];
    if (P.morphic === 'highly') linesR.push('The ground here heals: a course the attackers fill will open again if they are slow to use it.');
    return { wet: wetR, planned: d.plannedWet, dist: plan.inflow ? plan.inflow.dist : null, fluid: fluidR, dug: true, highly: P.morphic === 'highly', lines: linesR,
      ring: { nodes: plan.ring, ward: plan.ward, reaches: plan.reaches.filter((R) => R.n).length, wetReaches: plan.reaches.filter((R) => R.wet).length,
        dryReaches: plan.reaches.filter((R) => R.dry).length, leat: plan.leat, spill: plan.spill ? plan.spill.nodes : 0, merged: plan.merged, cut: Math.round(plan.cut * 1000) / 1000 } };
  }
  const near = d.plannedWet ? waterReach(bf, S, wallAt) : null;
  const wet = d.plannedWet && near != null;
  const fluid = wet ? (near.fluid || P.fluid) : null;
  bf.ground = withDitch(bf.ground, S, wallAt, wet, fluid || 'water');
  const F = moatFluid(fluid);
  const lines = [wet
    ? (fluid && fluid !== 'water' ? `THE MOAT is ${F.says}. It reaches the ditch from ${near.dist} paces off; it is filled with ${F.how}.`
      : `THE MOAT: water reaches it from ${near.dist} paces off; a company wades it under the wall.`)
    : d.plannedWet ? 'THE MOAT IS DRY: no water lies near enough to fill it. The ditch is scrambled, not swum.'
      : 'A dry ditch runs before the wall: a company scrambles down it and climbs out under the wall.'];
  if (P.morphic === 'highly') lines.push('The ground here heals: a course the attackers fill will open again if they are slow to use it.');
  return { wet, planned: d.plannedWet, dist: near ? near.dist : null, fluid, dug: true, highly: P.morphic === 'highly', lines };
}

/**
 * Each siege second (siege.tick): a burning or poisoned moat takes its share of any ATTACKING company standing in it, and on a highly
 * morphic plane a filled course heals open after REOPEN s unless an engine is at work on it. kill(u, men), say(key, line).
 */
export function moatTick(bf, S, step, atk, highlyMorphic, kill, say) {
  if (!ON || !S || !S.moat || S.moat.dug === false) return;
  const g = bf && bf.ground;
  if (S.moat.wet && g && moatFluid(S.moat.fluid).harm > 0) {
    for (const u of atk || []) {
      if (!u || !(u.men > 0) || u.broken || moatImmune(u)) continue;
      let c = null; try { c = g.at(u.ax, u.az); } catch (_) { c = null; }
      if (c && c.moatHarm > 0) { kill(u, c.moatHarm * (u.men0 || u.men) * step); say('moatharm', `The moat takes the men who stand in it: ${moatFluid(S.moat.fluid).says}.`); }
    }
  }
  if (highlyMorphic) {
    for (const seg of S.segs || []) {
      if (!seg.filled) continue;
      const busy = (S.engines || []).some((e) => !e.dead && !e.done && e.seg === seg.i);
      seg.fillAge = busy ? 0 : (seg.fillAge || 0) + step;
      if (seg.fillAge >= REOPEN) { seg.filled = false; seg.fillAge = 0; say(`reopen:${seg.i}`, 'The ground heals over the fill: the ditch at one course is open again.'); }
    }
  }
}

export function selfCheck() {
  const p = [];
  const S = { s: 1, X: 24, z: 8, gate: { x: 0 } };
  const wallAt = () => 8;
  const dry = { source: 't', at: () => ({ h: 0.4, water: false }) };
  const river = { source: 't', at: (x, z) => ({ h: z < -2 ? 0.1 : 0.4, water: z < -2 }) };   // a river 7 paces out from the ditch
  const lava = { source: 't', at: (x, z) => ({ h: z < -2 ? 0.1 : 0.4, water: z < -2, fluid: z < -2 ? 'magma' : null }) };
  const K = { id: 'wasserburg', moat: true, detail: { ditch: true, water: true } };
  { const bf = { ground: dry }; const r = lay(bf, S, K, wallAt, 'material'); const c = bf.ground.at(5, 8 - 2.9);
    if (!r || r.wet || !c.ditch || c.water || !(c.h < 0.4)) p.push('a moat with no water near is not a dry ditch'); }
  { const bf = { ground: river }; const r = lay(bf, S, K, wallAt, 'material'); const c = bf.ground.at(5, 8 - 2.9), gate = bf.ground.at(0.5, 8 - 2.9);
    if (!r || !r.wet || !c.water || !c.wade || gate.water) p.push('a moat with the river near is not wet (or the causeway is cut)'); }
  { const bf = { ground: lava }; const r = lay(bf, S, K, wallAt, 'fire'); const c = bf.ground.at(5, 8 - 2.9);
    if (!r || r.fluid !== 'magma' || !(c.moatHarm > 0) || c.pace !== MOAT_FLUIDS.magma.pace || fillNeed({ moat: r }, 'ladders') !== FILL.wet.ladders * MOAT_FLUIDS.magma.fill) p.push('a moat of molten glass does not burn, slow, or resist its fill'); }
  { const bf = { ground: river }; const g0 = bf.ground; const r = lay(bf, S, K, wallAt, 'frost');   // the Rime is static: nothing is dug
    if (!r || r.dug !== false || bf.ground !== g0 || fillNeed({ moat: r }, 'tower') !== 0) p.push('a static plane let a ditch be dug'); }
  { const bf = { ground: dry }; const g0 = bf.ground; if (lay(bf, S, { id: 'motte', detail: {} }, wallAt, 'material') !== null || bf.ground !== g0) p.push('a kind with no ditch was dug'); }
  { const wetS = { moat: { wet: true, fluid: 'water', dug: true } }, dryS = { moat: { wet: false, dug: true } };
    if (fillNeed(wetS, 'ladders') !== FILL.wet.ladders || fillNeed(dryS, 'ladders') !== 0 || fillNeed(dryS, 'tower') !== FILL.dry.tower || fillNeed({}, 'tower') !== 0 || fillNeed(wetS, 'ram') !== 0) p.push('fillNeed'); }
  { const seg = { i: 0, filled: true }; const S2 = { moat: { wet: false, dug: true }, segs: [seg], engines: [] }; let said = 0;
    for (let k = 0; k < Math.ceil(REOPEN / 0.05) + 2; k++) moatTick({}, S2, 0.05, [], true, () => {}, () => { said++; });
    if (seg.filled || !said) p.push('a highly morphic plane did not heal a filled course'); }
  return p;
}
