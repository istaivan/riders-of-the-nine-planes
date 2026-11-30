// ============================================================================
// FORTFOOT - V1207_FOOTPRINT. The whole plan on the field, not its front.
//
// Until 12.06 a fortification reached the battle as ONE line: fortcraft's
// frontTrace squeezed the plan to 49 front samples, siege.js bent one wall by
// them, and V1186_FORTRESS bolted a plain rectangle behind it (4+4+6 straight
// returns) with a smaller rectangle inset for a concentric plan. A ringfort, a
// tulou, a terraced pa, a concentric castle and a stone circle all fought as
// the same box. Douglas (2026-11-13): "forts are still hung up on the idea of
// simple incomplete front wooden palisade arcs ... the rear area as a simple
// rectangle thing that bears no relation to the formal DXF attributes."
//
// This module reads the plan's own geometry (fortcraft.partsOfPlan, or the
// decoded DXF block when the library is loaded) and lays it on the field in
// world units: the plan's width becomes the wall's span 2X, its front (-y)
// stands at WALL_Z, and its depth keeps the plan's own aspect. Everything
// downstream reads ONE footprint: siege.js (where a company may stand and
// what it hits), fieldminimap.js (the tactical diagram), wallpaint.js (the
// curtain all the way round) and the field's figure pass.
//
// Pure. Deterministic. Cached per (plan id, X, WALL_Z). Never load-bearing:
// a plan with no closed outline returns null and the old lines stand.
// ============================================================================

import { byId, planOf, partsOfPlan, partsOfDXF, FORTIFICATIONS } from './fortcraft.js';

/** Plans that are a line, not a circuit (fortcraft keeps the same set in OPEN_PLANS; mirrored here, read-only). */
const OPEN_PLANS = new Set(['wall', 'limes', 'road', 'ford', 'crossing', 'bridge', 'line']);

export const MARK = 'V1207_FOOTPRINT';
/** The deepest a footprint may stand behind its front, in field units. */
export const DEPTH_MAX = 34;
export const DEPTH_MIN = 10;
/** How many points a circle or arc becomes. */
const RING_N = 48;

let LIBRARY = null;
/** The decoded DXF library (fortcraft.loadLibrary's geom), when the game has it. */
export function useLibrary(geom) { LIBRARY = geom || null; CACHE.clear(); }
// V1232_H15_FORTFOOT - a plan whose other outline is far wider than its first scales by all of them (census: blanketfort alone)
let H15_ON = true;
export function setFootH15(v) { H15_ON = !!v; CACHE.clear(); return H15_ON; }

const CACHE = new Map();

// --- geometry helpers -------------------------------------------------------
function ringPts(cx, cy, r, a0 = 0, a1 = 360, n = RING_N) {
  const pts = [];
  const full = Math.abs(a1 - a0) >= 359.9;
  const m = full ? n : Math.max(4, Math.round((n * Math.abs(a1 - a0)) / 360));
  for (let i = 0; i <= m; i++) {
    const a = ((a0 + ((a1 - a0) * i) / m) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  if (full) pts.pop();
  return pts;
}
/** Join a bag of segments into polylines (closed where the ends meet). */
function stitch(segs, eps = 0.05) {
  const left = segs.map((s) => s.slice());
  const out = [];
  const same = (a, b) => Math.abs(a[0] - b[0]) < eps && Math.abs(a[1] - b[1]) < eps;
  while (left.length) {
    const line = left.shift();
    // an already closed polyline (first point repeated) is a ring: never grown by a touching part
    if (line.length > 3 && same(line[0], line[line.length - 1])) { line.pop(); out.push({ pts: line, closed: true }); continue; }
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const s = left[i], head = line[0], tail = line[line.length - 1];
        if (same(tail, s[0])) { line.push(...s.slice(1)); left.splice(i, 1); grew = true; break; }
        if (same(tail, s[s.length - 1])) { line.push(...s.slice(0, -1).reverse()); left.splice(i, 1); grew = true; break; }
        if (same(head, s[s.length - 1])) { line.unshift(...s.slice(0, -1)); left.splice(i, 1); grew = true; break; }
        if (same(head, s[0])) { line.unshift(...s.slice(1).reverse()); left.splice(i, 1); grew = true; break; }
      }
    }
    const closed = line.length > 2 && same(line[0], line[line.length - 1]);
    if (closed) line.pop();
    out.push({ pts: line, closed });
  }
  return out;
}
function polyArea(pts) { let a = 0; for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
function bbox(ptsList) {
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
  for (const pts of ptsList) for (const [x, y] of pts) { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
  return { mnx, mxx, mny, mxy, w: mxx - mnx, d: mxy - mny };
}
const emptyParts = () => ({ lines: [], circles: [], arcs: [], polys: [] });
function bboxOfSet(set) {
  const pts = [];
  for (const l of set.lines) pts.push([l[0], l[1]], [l[2], l[3]]);
  for (const p of set.polys) for (const q of p) pts.push([q[0], q[1]]);
  for (const c of set.circles) pts.push([c[0] - c[2], c[1] - c[2]], [c[0] + c[2], c[1] + c[2]]);
  for (const a of set.arcs) pts.push([a[0] - a[2], a[1] - a[2]], [a[0] + a[2], a[1] + a[2]]);
  return bbox([pts]);
}

/** Every closed outline of a part set, in plan units, largest first. Gate-sized gaps (< gapMax) are bridged. */
function outlinesOf(set, gapMax = 0) {
  if (!set) return [];
  const segs = [];
  for (const l of set.lines) segs.push([[l[0], l[1]], [l[2], l[3]]]);
  for (const p of set.polys) if (p.length > 1) segs.push(p.map((q) => [q[0], q[1]]));
  const rings = [];
  for (const c of set.circles) rings.push({ pts: ringPts(c[0], c[1], c[2]), closed: true });
  for (const a of set.arcs) segs.push(ringPts(a[0], a[1], a[2], a[3], a[4]));
  let joined = stitch(segs);
  if (gapMax > 0) joined = bridge(joined, gapMax);
  joined = joined.concat(rings);
  return joined.filter((o) => o.closed && o.pts.length >= 3 && polyArea(o.pts) > 1e-3).sort((a, b) => polyArea(b.pts) - polyArea(a.pts));
}
/** Join open polylines across small gaps (a gate's opening), nearest ends first; close a line whose own ends meet within gapMax. */
function bridge(lines, gapMax) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const out = lines.filter((o) => o.closed);
  let open = [];
  // first: a line whose own ends meet across a gate's gap closes on itself (a bank ring broken at its gate)
  for (const o of lines.filter((l) => !l.closed)) {
    const pts = o.pts.slice();
    if (pts.length >= 6 && d(pts[0], pts[pts.length - 1]) <= gapMax) out.push({ pts, closed: true }); else open.push(pts);
  }
  let grew = true;
  while (grew && open.length > 1) {
    grew = false;
    let best = { d: Infinity };
    for (let i = 0; i < open.length; i++) for (let j = i + 1; j < open.length; j++) {
      const A = open[i], B = open[j];
      const ends = [[d(A[A.length - 1], B[0]), 'tail-head'], [d(A[A.length - 1], B[B.length - 1]), 'tail-tail'], [d(A[0], B[0]), 'head-head'], [d(A[0], B[B.length - 1]), 'head-tail']];
      for (const [dist, how] of ends) if (dist < best.d) best = { d: dist, i, j, how };
    }
    if (best.d <= gapMax) {
      const A = open[best.i], B = open[best.j];
      let joined;
      if (best.how === 'tail-head') joined = A.concat(B);
      else if (best.how === 'tail-tail') joined = A.concat(B.slice().reverse());
      else if (best.how === 'head-head') joined = A.slice().reverse().concat(B);
      else joined = B.concat(A);
      open.splice(best.j, 1); open.splice(best.i, 1); open.push(joined); grew = true;
    }
  }
  for (const pts of open) {
    if (pts.length >= 3 && d(pts[0], pts[pts.length - 1]) <= gapMax) out.push({ pts, closed: true });
    else out.push({ pts, closed: false });
  }
  return out;
}
/** Open stretches too (a plan whose curtain is a C): the longest open polyline, if there is no closed one. */
function openOf(set) {
  if (!set) return [];
  const segs = [];
  for (const l of set.lines) segs.push([[l[0], l[1]], [l[2], l[3]]]);
  for (const p of set.polys) if (p.length > 1) segs.push(p.map((q) => [q[0], q[1]]));
  for (const a of set.arcs) segs.push(ringPts(a[0], a[1], a[2], a[3], a[4]));
  return stitch(segs).filter((o) => !o.closed && o.pts.length >= 3).sort((a, b) => b.pts.length - a.pts.length);
}

function partsFor(ent) {
  if (LIBRARY) { const p = partsOfDXF(LIBRARY, ent); if (p && Object.keys(p).length) return { parts: p, from: 'dxf' }; }
  return { parts: partsOfPlan(planOf(ent)), from: 'plan' };
}

/**
 * The footprint of fortification `f` (or its id) on a field whose wall spans
 * -X..X with its front at wallZ (toward the defender, unsigned):
 * {
 *   id, from: 'dxf'|'plan', closed, scale,
 *   outer:   { pts: [[x, z], ...], closed },     // the main circuit, world units (z unsigned: toward the defender)
 *   inner:   [ { pts, closed }, ... ],            // further circuits, largest first (a concentric plan's wards)
 *   towers:  [ { x, z, r } ],                     // towers on the plan, placed
 *   gate:    { x, z } | null,                     // the plan's own gate, nearest the front
 *   keep:    { x, z, w, d } | null,
 *   depth,   backZ,                               // how deep the circuit stands behind wallZ, and wallZ + depth
 *   frontZ(x)                                      // the circuit's front at column x (the siege keeps its own trace for this)
 * } or null when the plan draws no outline at all.
 */
export function footprint(f, X, wallZ) {
  const ent = typeof f === 'string' ? byId(f) : f;
  if (!ent || !(X > 0)) return null;
  const key = `${ent.id}|${X}|${wallZ}|${LIBRARY ? 'L' : 'P'}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const out = build(ent, X, wallZ);
  CACHE.set(key, out);
  return out;
}

function build(ent, X, wallZ) {
  const { parts, from } = partsFor(ent);
  const merge = (...names) => { const s = emptyParts(); for (const nm of names) { const p = parts[nm]; if (p) for (const k of Object.keys(s)) s[k] = s[k].concat(p[k]); } return s; };
  const has = (s) => s && (s.lines.length + s.circles.length + s.arcs.length + s.polys.length) > 0;
  // the curtain with its gates (a ring recipe leaves the gate gaps open in CURTAIN; the GATE layer spans them), else banks, else the keep
  let curtain = has(parts.CURTAIN) ? merge('CURTAIN', 'GATE') : has(parts.BANK) ? merge('BANK', 'GATE') : has(parts.KEEP) ? merge('KEEP') : null;
  if (!curtain) return null;
  // a gate's opening is small against the plan: bridge gaps up to a sixth of the plan's longer side
  const B0 = bboxOfSet(curtain);
  const gapMax = Math.max(B0.w, B0.d) / 6;
  let outlines = outlinesOf(curtain, gapMax);
  if (!outlines.length && has(parts.BANK) && curtain !== parts.BANK) outlines = outlinesOf(merge('BANK', 'GATE'), gapMax);
  let closed = outlines.length > 0;
  if (!closed) {
    const opens = openOf(curtain);
    if (!opens.length) return null;
    outlines = [opens[0]];
  }
  const openPlan = OPEN_PLANS.has(ent.plan);   // a wall, a road, a ford: never an enclosure, whatever its outline
  if (openPlan) closed = false;
  // V1226_FIXES_FORTFOOT
  let B = bbox([outlines[0].pts]);
  if (H15_ON) { const BA = bbox(outlines.map((o) => o.pts)); if (BA.w > B.w * 1.25) B = BA; }   // V1232_H15_FORTFOOT
  if (!(B.w > 1e-6)) return null;
  // width -> 2X exactly (the circuit meets the front at the wall's ends); depth by the plan's aspect, squashed only when it would run off the field
  const scale = (2 * X) / B.w;
  let depth = B.d * scale, zScale = 1;
  if (depth > DEPTH_MAX) { zScale = DEPTH_MAX / depth; depth = DEPTH_MAX; }
  if (closed && depth < DEPTH_MIN) { zScale = DEPTH_MIN / (B.d * scale); depth = DEPTH_MIN; }
  // plan -y is the front (fortcraft: "front is -y, the side the gate faces")
  const W = (x, y) => [((x - (B.mnx + B.mxx) / 2) * scale), wallZ + (y - B.mny) * scale * zScale];
  const place = (o) => ({ pts: o.pts.map(([x, y]) => W(x, y)), closed: o.closed });
  const outer = place(outlines[0]);
  const outerA = polyArea(outlines[0].pts);
  const inner = outlines.slice(1).filter((o) => { const a = polyArea(o.pts); return a < outerA * 0.92 && a > outerA * 0.04; }).slice(0, 3).map(place);
  const towers = [];
  const tw = parts.TOWER;
  if (tw) {
    for (const c of tw.circles) { const [x, z] = W(c[0], c[1]); towers.push({ x, z, r: Math.max(0.8, c[2] * scale) }); }
    for (const o of outlinesOf({ lines: tw.lines, polys: tw.polys, circles: [], arcs: [] })) {
      const b = bbox([o.pts]); const [x, z] = W((b.mnx + b.mxx) / 2, (b.mny + b.mxy) / 2); towers.push({ x, z, r: Math.max(0.8, (Math.max(b.w, b.d) * scale) / 2) });
    }
  }
  let gate = null;
  const gp = parts.GATE;
  if (gp) {
    const pts = [];
    for (const l of gp.lines) { pts.push([l[0], l[1]], [l[2], l[3]]); }
    for (const p of gp.polys) for (const q of p) pts.push(q);
    for (const c of gp.circles) pts.push([c[0], c[1]]);
    for (const a of gp.arcs) pts.push([a[0], a[1]]);
    if (pts.length) {
      // the gate nearest the front (smallest y) is the one the attack faces
      const b = bbox([pts]); const front = pts.filter((q) => q[1] < b.mny + (b.d || 1) * 0.5);
      const bb = bbox([front.length ? front : pts]); const [x, z] = W((bb.mnx + bb.mxx) / 2, bb.mny); gate = { x, z };
    }
  }
  let keep = null;
  const kp = parts.KEEP;
  if (kp && curtain !== kp) {
    const ks = outlinesOf(kp);
    if (ks.length) { const b = bbox([ks[0].pts]); const [x, z] = W((b.mnx + b.mxx) / 2, (b.mny + b.mxy) / 2); keep = { x, z, w: b.w * scale, d: b.d * scale * zScale, pts: place(ks[0]).pts }; }
  }
  const zs = outer.pts.map((p) => p[1]);
  const backZ = Math.max(...zs);
  // V1208_FOOT_STRAY - a part the plan's sheet drew at another origin (the small keep plans' KEEP, one tower too many on a row) lands
  // far outside the figure; the field never drew foot.keep so it never showed, the plan card did. Towers outside are dropped,
  // a keep outside is set on the court, and foot.strays says how many. Everything inside the figure is untouched.
  let strays = 0;
  { const ob = bbox([outer.pts]); const pad = 2;
    const outside = (x, z) => x < ob.mnx - pad || x > ob.mxx + pad || z < ob.mny - pad || z > ob.mxy + pad;
    for (let i = towers.length - 1; i >= 0; i--) if (outside(towers[i].x, towers[i].z)) { towers.splice(i, 1); strays++; }
    if (keep && outside(keep.x, keep.z)) {
      const cx = (ob.mnx + ob.mxx) / 2, cz = ob.mny + (ob.mxy - ob.mny) * 0.6;
      const w = Math.min(keep.w, ob.w * 0.5), d = Math.min(keep.d, (ob.mxy - ob.mny) * 0.4);
      keep = { x: cx, z: cz, w, d, pts: [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]] };
      strays++;
    }
  }
  return { id: ent.id, from, closed, scale, outer, inner, towers, gate, keep, depth: backZ - wallZ, backZ, strays,
    frontZ: (x) => frontAtX(outer.pts, x, wallZ) };
}

/** The nearest (smallest z) crossing of a polyline at column x, or `dflt`. */
export function frontAtX(pts, x, dflt) {
  let best = Infinity;
  for (let i = 0, n = pts.length; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    if (x < lo - 1e-9 || x > hi + 1e-9) continue;
    const t = Math.abs(b[0] - a[0]) < 1e-9 ? 0 : (x - a[0]) / (b[0] - a[0]);
    best = Math.min(best, a[1] + (b[1] - a[1]) * t);
  }
  return Number.isFinite(best) ? best : dflt;
}

/** Is (x, z) inside the closed polygon? (even-odd) */
export function inside(pts, x, z) {
  let c = false;
  for (let i = 0, n = pts.length, j = n - 1; i < n; j = i++) {
    const a = pts[i], b = pts[j];
    if (((a[1] > z) !== (b[1] > z)) && (x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1] + 1e-12) + a[0])) c = !c;
  }
  return c;
}

/** The nearest point of a polyline to (x, z): { x, z, d, i, t }. */
export function nearest(pts, x, z, closed = true) {
  let best = { d: Infinity };
  const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-12;
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { x: px, z: pz, d, i, t };
  }
  return best;
}

/**
 * The circuit as siege "returns": segments the siege can breach, dock and
 * ladder, each { side, x, z, x0, z0, x1, z1, ret: true }. The front stretch
 * (within `frontBand` of wallZ and inside -X..X) is left to the siege's own
 * `segs`; every other stretch is a return, tagged left/right/back by where it
 * lies so retAt/backAt and the minimap keep working.
 */
export function returnsOf(foot, X, wallZ, frontBand = 2.5, maxLen = 6) {
  if (!foot || !foot.outer) return [];
  const pts = foot.outer.pts, n = pts.length, out = [];
  const limit = foot.outer.closed ? n : n - 1;
  for (let i = 0; i < limit; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const parts = Math.max(1, Math.ceil(L / maxLen));
    for (let k = 0; k < parts; k++) {
      const t0 = k / parts, t1 = (k + 1) / parts;
      const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0;
      const x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
      const mz = (z0 + z1) / 2, mx = (x0 + x1) / 2;
      if (mz < wallZ + frontBand && Math.abs(mx) < X - 0.5) continue;   // the front: the siege's segs
      const side = Math.abs(mz - foot.backZ) < foot.depth * 0.22 ? 'back' : (mx < 0 ? 'left' : 'right');
      out.push({ side, x: mx, z: mz, x0, z0: Math.min(z0, z1), z1: Math.max(z0, z1), x1, ret: true, foot: true,
        ax: x0, az: z0, bx: x1, bz: z1 });
    }
  }
  return out;
}

/** Every plan's footprint summary, for the harness and the hobble list. */
export function census(X = 24, wallZ = 8) {
  return FORTIFICATIONS.map((f) => { const fp = footprint(f, X, wallZ); return { id: f.id, plan: f.plan, ok: !!fp, closed: !!(fp && fp.closed), depth: fp ? Math.round(fp.depth * 10) / 10 : 0, inner: fp ? fp.inner.length : 0, towers: fp ? fp.towers.length : 0 }; });
}

/** V1207_SELFCHECK_SHAPE - the house runner (tools/selfcheck.mjs) wants problems[]; the harness wants the report string. */
export function selfCheck() {
  try { selfCheckReport(); return []; } catch (e) { return [String((e && e.message) || e)]; }
}
export function selfCheckReport() {
  const c = census();
  const ok = c.filter((r) => r.ok).length;
  const closed = c.filter((r) => r.closed).length;
  if (ok < c.length * 0.9) throw new Error(`fortfoot: only ${ok}/${c.length} plans have a footprint`);
  const ring = footprint('ringfort', 24, 8);
  if (!ring || !ring.closed) throw new Error('fortfoot: a ringfort is a closed ring');
  const xs = ring.outer.pts.map((p) => p[0]); const zs = ring.outer.pts.map((p) => p[1]);
  if (Math.min(...xs) > -22 || Math.max(...xs) < 22) throw new Error('fortfoot: the ring spans the field');
  if (Math.min(...zs) < 7.5) throw new Error('fortfoot: the front stands at the wall');
  if (ring.depth < 20) throw new Error(`fortfoot: a ring is as deep as it is wide (${ring.depth})`);
  if (ring.inner.length < 1) throw new Error('fortfoot: a two-bank ringfort keeps its second bank as an inner circuit');
  // a round plan is round: the circuit at mid-depth is wider than at the back
  const mid = ring.outer.pts.filter((p) => Math.abs(p[1] - (8 + ring.depth / 2)) < 2).map((p) => Math.abs(p[0]));
  const back = ring.outer.pts.filter((p) => p[1] > 8 + ring.depth * 0.9).map((p) => Math.abs(p[0]));
  if (!(Math.max(...mid) > Math.max(...back) + 4)) throw new Error('fortfoot: a ring does not have straight sides');
  const rets = returnsOf(ring, 24, 8);
  if (rets.length < 12) throw new Error(`fortfoot: a ring breaks into many returns (${rets.length})`);
  if (!rets.some((r) => r.side === 'back') || !rets.some((r) => r.side === 'left') || !rets.some((r) => r.side === 'right')) throw new Error('fortfoot: returns are tagged all round');
  if (!inside(ring.outer.pts, 0, 8 + ring.depth / 2)) throw new Error('fortfoot: the middle of the ring is inside it');
  if (inside(ring.outer.pts, 0, 2)) throw new Error('fortfoot: the attacker starts outside');
  const conc = footprint('concentric', 24, 8);
  if (!conc || conc.inner.length < 1) throw new Error('fortfoot: a concentric castle has an inner ward');
  return `fortfoot OK ${ok}/${c.length} plans, ${closed} closed`;
}
