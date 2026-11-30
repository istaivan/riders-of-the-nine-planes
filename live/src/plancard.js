// ============================================================================
// THE PLAN CARD IN CONCORD WITH THE FIELD - v12.08 (V1208_PLAN_CONCORD)
//
// Douglas, 2026-11-13: "the DXF diagrams should make logical connection and
// similarity to the tactical display on the left pane every time they're used."
//
// Before: the right-pane card (game.js ~13380) drew planToDraw(f) - the recipe
// or the DXF library figure - or the burnt planRows. The field drew S.foot from
// the same plan, so the two agreed in SHAPE but shared no orientation, no
// landmarks and no live state: a breach on the field was not on the card, the
// gate sat wherever the DXF put it, the camera looked nowhere.
//
// Now: when the siege has a shaped footprint (S.foot, V1207) the card draws
// THAT figure - the one the field fights in - in ink on the card's paper,
// oriented as the minimap is (the defender's side UP, the attacker's gate at
// the bottom, as the opening view looks), framed on the fort alone, and
// overlaid with what is true this frame:
//   - every outer course from S.segs / S.returns, breached ones in the breach
//     red, half-hurt ones grey; docked towers a gold bar, ladders their ticks
//     (the minimap's own marks, fieldminimap.js draw(), so the panes agree)
//   - the gate as a notch: gold at full, reddening as it is beaten, red when down
//   - the inner wards (S.foot.inner, S.innerReturns) in a lighter ink
//   - towers as dots; the keep; the plaza ring
//   - the burnt script's own marks (V1171): a plan read fresh hatches the
//     course each engine is working - "where the wall is thin" is where the
//     engines strike, which is what planEdge actually does
//   - the companies as the minimap's dots (SIDE_INK: yours blue, theirs red)
//   - the camera as the minimap's wedge: what the left pane is looking at
// paintConcord() returns a report {drawn, aspect, gateAtBottom, breaches, ...}
// for the harness: the card's outline aspect matches the footprint's, and the
// gate notch is on the bottom edge. Not shaped (an open site, a box enclosure,
// a plan with no outline) -> returns null and the 12.07 card draws as before.
// The burnt-script card (planRows) keeps its cell print on top at low alpha,
// so a burnt plan is still the right fort underneath its conceit.
//
// PURE paint: reads bf.siege and cam, writes nothing but the canvas.
// ============================================================================

import { SIDE_INK, lookPoint, lookDist } from './fieldminimap.js';
import { wallAt } from './siege.js';

export const MARK = 'V1208_PLAN_CONCORD';
export const INK = { line: '#2a2c34', inner: '#6a6050', hurt: '#8a8478', breach: '#c8502a', gate: '#b8862a', dock: '#b8862a', ladder: '#8a7040', tower: '#2a2c34', paper: 'rgba(244,238,222,0.90)', cam: 'rgba(90,70,30,0.55)', camFill: 'rgba(184,134,42,0.12)', hatch: '#7a3a22' };
const MARGIN = 0.08;   // of the fort's bbox, each side
const FRONT_APRON = 8;  // field units of ground before the curtain, toward the attacker: the companies pressing the gate are on the card

/** The siege's unsigned z (toward the defender) to a signed field z, the way siege.js does it. */
const worldZ = (S, zVal) => (zVal == null ? 0 : ((S.s < 0 && zVal < 0) || (S.s > 0 && zVal > 0)) ? zVal : S.s * Math.abs(zVal));

/** The fort's extent in field units: outer, inner, towers, keep; null when no shaped footprint. */
export function fortBounds(S, cam) {
  const F = S && S.foot;
  if (!F || !F.closed || !F.outer || !F.outer.pts || F.outer.pts.length < 4) return null;
  let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
  const see = (x, z) => { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (z < mnz) mnz = z; if (z > mxz) mxz = z; };
  for (const [x, z] of F.outer.pts) see(x, worldZ(S, z));
  for (const r of F.inner || []) for (const [x, z] of r.pts) see(x, worldZ(S, z));
  for (const t of F.towers || []) see(t.x, worldZ(S, t.z));
  if (F.keep) see(F.keep.x, worldZ(S, F.keep.z));
  // the front wall as the field lays it (wallAt), so an open-fronted figure still frames its curtain
  for (let x = -S.X; x <= S.X; x += 4) see(x, S.s * wallAt(S, x));
  // the apron: the attackers' ground before the wall (S.s > 0: the attacker stands at negative z). Fixed: the camera wedge enters
  // from the card's edge when the eye stands further back; chasing the eye shrank the fort to the top of the card.
  const apron = FRONT_APRON;
  if (S.s > 0) mnz -= apron; else mxz += apron;
  if (!(mnx < mxx) || !(mnz < mxz)) return null;
  const w = mxx - mnx, d = mxz - mnz, m = Math.max(w, d) * MARGIN;
  // aspect of what the card INKS (front curtain + figure + apron), so a harness compares like with like
  return { mnx: mnx - m, mxx: mxx + m, mnz: mnz - m, mxz: mxz + m, w: w + 2 * m, d: d + 2 * m, aspect: w / Math.max(d, 1e-6) };
}

/**
 * Paint the concordant card into box {x, y, w, h}. opts: { burnt: bool (planRows present: fade the ink so the cells print over) }.
 * Returns the report or null when the siege has no shaped footprint (the caller then draws the 12.07 card).
 */
export function paintConcord(ctx, bf, cam, box, opts = {}) {
  const S = bf && bf.siege;
  const B = fortBounds(S, cam);
  if (!ctx || !B || !box) return null;
  const inner = Math.max(8, Math.min(box.w, box.h) - 16);
  // fit: a long wall takes the card's full width and whatever depth it needs; a round fort fits the square
  const sc = Math.min((box.w - 16) / B.w, (box.h - 16) / B.d);
  const ox = box.x + 8 + ((box.w - 16) - B.w * sc) / 2, oy = box.y + 8 + ((box.h - 16) - B.d * sc) / 2;
  // defender UP: the attacker stands at S.s * -big. Field z grows toward the defender when s > 0, so z up means py decreases with s*z.
  const P = (x, z) => ({ px: ox + (x - B.mnx) * sc, py: S.s > 0 ? oy + (B.mxz - z) * sc : oy + (z - B.mnz) * sc });
  const rep = { mark: MARK, drawn: 0, aspect: B.aspect, gateAtBottom: false, breaches: 0, docked: 0, laddered: 0, units: 0, hatched: 0, inkAspect: 0,
    rect: { x: ox, y: oy, w: B.w * sc, h: B.d * sc } };   // the figure's own rect on the card: a burnt plan's cells print into it
  ctx.save();
  ctx.beginPath(); ctx.rect(box.x + 1, box.y + 1, box.w - 2, box.h - 2); ctx.clip();
  ctx.globalAlpha = 1;   // the figure is the card; a burnt plan's cells wash over it (the caller prints them at low alpha)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // 1. the figure the field fights in: the outer circuit, course by course, with its state
  const F = S.foot;
  ctx.lineWidth = 1.6;
  let inkMnx = Infinity, inkMxx = -Infinity, inkMny = Infinity, inkMxy = -Infinity;
  const seeInk = (p) => { if (p.px < inkMnx) inkMnx = p.px; if (p.px > inkMxx) inkMxx = p.px; if (p.py < inkMny) inkMny = p.py; if (p.py > inkMxy) inkMxy = p.py; };
  const stroke = (p0, p1, ink, lw) => { ctx.strokeStyle = ink; ctx.lineWidth = lw || 1.6; ctx.beginPath(); ctx.moveTo(p0.px, p0.py); ctx.lineTo(p1.px, p1.py); ctx.stroke(); seeInk(p0); seeInk(p1); rep.drawn++; };
  const segInk = (r, isInner) => (r.breached ? INK.breach : (r.hp != null && r.hp0 != null && r.hp < r.hp0 * 0.5) ? INK.hurt : isInner ? INK.inner : INK.line);
  const markSeg = (r, p0, p1) => {
    const mp = { px: (p0.px + p1.px) / 2, py: (p0.py + p1.py) / 2 };
    if (r.breached) { ctx.fillStyle = INK.breach; ctx.fillRect(mp.px - 2, mp.py - 2, 4, 4); rep.breaches++; }
    if (r.docked) { ctx.strokeStyle = INK.dock; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mp.px - 3, mp.py); ctx.lineTo(mp.px + 3, mp.py); ctx.stroke(); rep.docked++; }
    else if (r.laddered) { ctx.strokeStyle = INK.ladder; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mp.px - 2, mp.py - 2); ctx.lineTo(mp.px - 2, mp.py + 2); ctx.moveTo(mp.px + 2, mp.py - 2); ctx.lineTo(mp.px + 2, mp.py + 2); ctx.moveTo(mp.px - 3, mp.py); ctx.lineTo(mp.px + 3, mp.py); ctx.stroke(); rep.laddered++; }
  };
  // the front: S.segs along wallAt (the field's own curtain line), the gate as a notch
  let gateP = null;
  for (const seg of S.segs || []) {
    const z0 = S.s * wallAt(S, seg.x0), z1 = S.s * wallAt(S, seg.x1);
    const p0 = P(seg.x0, z0), p1 = P(seg.x1, z1);
    if (seg.gate) {
      const g = S.gate, frac = g.hp0 ? Math.max(0, Math.min(1, g.hp / g.hp0)) : 1;
      const ink = g.broken ? INK.breach : frac < 0.5 ? '#c0603a' : INK.gate;
      const mid = P((seg.x0 + seg.x1) / 2, S.s * wallAt(S, (seg.x0 + seg.x1) / 2));
      const depth = 3 + (1 - frac) * 4;
      const inward = S.s > 0 ? -1 : 1;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.beginPath();
      ctx.moveTo(p0.px, p0.py); ctx.lineTo(mid.px - 2.5, mid.py); ctx.lineTo(mid.px - 2.5, mid.py + inward * depth); ctx.lineTo(mid.px + 2.5, mid.py + inward * depth); ctx.lineTo(mid.px + 2.5, mid.py); ctx.lineTo(p1.px, p1.py); ctx.stroke();
      if (!g.broken) { ctx.fillStyle = ink; ctx.fillRect(mid.px - 2.5, mid.py + Math.min(0, inward * depth), 5, Math.abs(depth)); }
      seeInk(p0); seeInk(p1); rep.drawn++;
      gateP = mid;
    } else {
      const ink = segInk(seg, false);
      const steps = 8;
      let prev = p0;
      for (let i = 1; i <= steps; i++) {
        const x = seg.x0 + ((seg.x1 - seg.x0) * i) / steps;
        const next = P(x, S.s * wallAt(S, x));
        stroke(prev, next, ink);
        prev = next;
      }
      const midZ = S.s * wallAt(S, (seg.x0 + seg.x1) / 2);
      markSeg(seg, P(seg.x0, midZ), P(seg.x1, midZ));
    }
  }
  // the returns: the footprint's own courses (foot: true) carry ax/az..bx/bz; the box's returns carry x0/x1/z0/z1
  const retEnds = (r) => {
    const x0 = r.ax != null ? r.ax : (r.x0 != null ? r.x0 : r.x), x1 = r.bx != null ? r.bx : (r.x1 != null ? r.x1 : r.x);
    const z0 = r.az != null ? worldZ(S, r.az) : worldZ(S, r.z0 != null ? r.z0 : r.z), z1 = r.bz != null ? worldZ(S, r.bz) : worldZ(S, r.z1 != null ? r.z1 : r.z);
    return [P(x0, z0), P(x1, z1)];
  };
  for (const r of S.returns || []) { const [p0, p1] = retEnds(r); stroke(p0, p1, segInk(r, false)); markSeg(r, p0, p1); }
  for (const r of S.innerReturns || []) {
    const [p0, p1] = retEnds(r);
    if (r.gate) { stroke(p0, p1, INK.gate, 2.2); continue; }   // V1208_INNER_FOOT_B - the inner ward's gate, standing open
    stroke(p0, p1, segInk(r, true), 1.1); markSeg(r, p0, p1);
  }
  // a footprint whose outer circuit has no returns yet (an open figure): the outline itself, faint
  if (!(S.returns && S.returns.length) && F.outer) {
    ctx.strokeStyle = INK.inner; ctx.lineWidth = 1; ctx.beginPath();
    F.outer.pts.forEach(([x, z], i) => { const p = P(x, worldZ(S, z)); seeInk(p); if (i) ctx.lineTo(p.px, p.py); else ctx.moveTo(p.px, p.py); });
    if (F.outer.closed) ctx.closePath(); ctx.stroke(); rep.drawn++;
  }
  // the inner wards the field did not turn into returns (further rings), lighter
  // V1226_PLANCARD_CONCORD
  const skipWards = new Set((S.innerWards || []).map((w) => w.pts));
  for (const ring of F.inner || []) {
    if (skipWards.has(ring.pts) || (S.innerFoot && ring.pts === S.innerFoot.pts && S.innerReturns && S.innerReturns.length)) continue;
    ctx.strokeStyle = ring.role === 'palace' ? '#9c6a2a' : ring.role === 'landmark' ? '#4a7a7a' : INK.inner;
    ctx.lineWidth = ring.role === 'citadel' || ring.role === 'palace' ? 1.4 : 1.05;
    ctx.beginPath();
    ring.pts.forEach(([x, z], i) => { const p = P(x, worldZ(S, z)); if (i) ctx.lineTo(p.px, p.py); else ctx.moveTo(p.px, p.py); });
    if (ring.closed) ctx.closePath(); ctx.stroke(); rep.drawn++;
  }
  for (const k of F.keeps || []) {
    if (F.keep && k.x === F.keep.x && k.z === F.keep.z) continue;
    const pk = P(k.x, worldZ(S, k.z));
    ctx.fillStyle = k.role === 'landmark' ? '#4a7a7a' : '#8a6030';
    ctx.fillRect(pk.px - 2.2, pk.py - 2.2, 4.4, 4.4);
  }
  // 2. the burnt script's marks: a plan read fresh hatches the courses the engines work (planEdge is what they do there)
  if (S.planFresh && (S.planEdge || 1) > 1) {
    for (const e of S.engines || []) {
      if (e.done || e.dead || e.seg == null) continue;
      const seg = S.segs[e.seg]; if (!seg) continue;
      const p0 = P(seg.x0, S.s * wallAt(S, seg.x0)), p1 = P(seg.x1, S.s * wallAt(S, seg.x1));
      ctx.strokeStyle = INK.hatch; ctx.lineWidth = 0.8;
      for (let k = 0; k <= 3; k++) { const t = k / 3, hx = p0.px + (p1.px - p0.px) * t, hy = p0.py + (p1.py - p0.py) * t; ctx.beginPath(); ctx.moveTo(hx - 2, hy + 3); ctx.lineTo(hx + 2, hy - 3); ctx.stroke(); }
      rep.hatched++;
    }
  }
  // 3. towers, the keep, the plaza
  for (const t of F.towers || []) { const p = P(t.x, worldZ(S, t.z)); ctx.fillStyle = INK.tower; ctx.beginPath(); ctx.arc(p.px, p.py, Math.max(1.6, t.r * sc * 0.8), 0, Math.PI * 2); ctx.fill(); rep.drawn++; }
  for (const t of S.towers || []) { const p = P(t.x, S.s * wallAt(S, t.x)); ctx.fillStyle = t.down ? INK.hurt : INK.tower; ctx.fillRect(p.px - 2, p.py - 2, 4, 4); rep.drawn++; }
  if (F.keep && F.keep.pts && F.keep.pts.length) {
    ctx.fillStyle = 'rgba(42,44,52,0.18)'; ctx.strokeStyle = INK.line; ctx.lineWidth = 1; ctx.beginPath();
    F.keep.pts.forEach(([x, z], i) => { const p = P(x, worldZ(S, z)); if (i) ctx.lineTo(p.px, p.py); else ctx.moveTo(p.px, p.py); });
    ctx.closePath(); ctx.fill(); ctx.stroke(); rep.drawn++;
  }
  if (S.plaza) { const p = P(S.plaza.x, S.plaza.z); ctx.strokeStyle = INK.gate; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(p.px, p.py, Math.max(2.5, 5 * sc), 0, Math.PI * 2); ctx.stroke(); }

  // 4. the companies: the minimap's dots, so the two panes are one map at two scales
  for (const u of bf.units || []) {
    if (!u || u.men <= 0 || u.withdrawn) continue;
    const x = u.vx != null ? u.vx : u.ax, z = u.vz != null ? u.vz : u.az;
    if (x < B.mnx - 2 || x > B.mxx + 2 || z < B.mnz - 2 || z > B.mxz + 2) continue;   // off the card's ground
    const p = P(x, z);
    const w = Math.max(2.5, (u.frontW || 2) * sc), h = Math.max(2, w * 0.35);
    ctx.fillStyle = u.broken ? SIDE_INK.broken : u.side === 'left' ? SIDE_INK.left : SIDE_INK.right;
    ctx.fillRect(p.px - w / 2, p.py - h / 2, w, h);
    rep.units++;
  }
  // 5. the camera: the minimap's wedge, in the card's ink
  if (cam && cam.x != null) {
    const L = lookPoint(cam), d = lookDist(cam), half = 0.42 / Math.max(0.6, cam.zoom || 1);
    const E = P(cam.x, cam.z), Lp = P(L.x, L.z);
    const side = (a) => P(cam.x + Math.sin((cam.heading || 0) + a) * d * 1.25, cam.z + Math.cos((cam.heading || 0) + a) * d * 1.25);
    const s1 = side(-half), s2 = side(half);
    ctx.fillStyle = INK.camFill; ctx.strokeStyle = INK.cam; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(E.px, E.py); ctx.lineTo(s1.px, s1.py); ctx.lineTo(s2.px, s2.py); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK.cam; ctx.beginPath(); ctx.arc(Lp.px, Lp.py, 1.8, 0, Math.PI * 2); ctx.fill();
    rep.camera = true;
  }
  ctx.restore();
  if (inkMnx < inkMxx && inkMny < inkMxy) rep.inkAspect = (inkMxx - inkMnx) / Math.max(inkMxy - inkMny, 1e-6);
  if (gateP) rep.gateAtBottom = gateP.py >= (inkMny + inkMxy) / 2;   // the notch sits on the lower half of the figure: the attacker's side
  rep.gateY = gateP ? gateP.py : null;
  return rep;
}

/** One line for a harness: aspect concord and the gate's edge. */
export function concordOf(rep, S) {
  if (!rep) return 'no concord (no shaped footprint)';
  const B = fortBounds(S, null);
  const ratio = B ? rep.inkAspect / Math.max(B.aspect, 1e-6) : 0;
  return `concord drawn ${rep.drawn}, aspect ${rep.inkAspect.toFixed(2)} vs foot ${B ? B.aspect.toFixed(2) : '?'} (x${ratio.toFixed(2)}), gate ${rep.gateAtBottom ? 'at the bottom' : 'NOT at the bottom'}, breaches ${rep.breaches}, units ${rep.units}`;
}

/** Self-check with a stub siege and a recording context. */
export function selfCheck() {
  const problems = [];
  const calls = { stroke: 0, fill: 0 };
  const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : (k === 'stroke' ? () => { calls.stroke++; } : k === 'fill' || k === 'fillRect' ? () => { calls.fill++; } : () => {})), set: () => true });
  const ring = []; for (let i = 0; i < 24; i++) ring.push([Math.cos(i / 24 * Math.PI * 2) * 12, 20 + Math.sin(i / 24 * Math.PI * 2) * 12]);
  const segs = []; for (let i = 0; i < 8; i++) segs.push({ i, x0: -16 + i * 4, x1: -12 + i * 4, hp: 60, hp0: 60, breached: i === 1, docked: false, laddered: i === 6, gate: i === 4 });
  const S = { s: 1, X: 16, segW: 4, z: 8, segs, gate: { x: 2, hp: 30, hp0: 60, broken: false }, towers: [], engines: [], returns: [], innerReturns: [], plaza: { x: 0, z: 20 },
    walls: { height: 1 }, foot: { closed: true, outer: { pts: ring, closed: true }, inner: [], towers: [{ x: 12, z: 20, r: 1 }], keep: null, depth: 24 }, planFresh: false };
  const bf = { siege: S, units: [{ side: 'left', ax: 0, az: 2, men: 100, frontW: 4 }, { side: 'right', ax: 0, az: 20, men: 80, frontW: 3 }] };
  const cam = { x: 0, z: -24, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
  const rep = paintConcord(ctx, bf, cam, { x: 0, y: 0, w: 132, h: 132 });
  if (!rep) problems.push('a shaped siege drew nothing');
  else {
    if (rep.breaches !== 1) problems.push(`breaches ${rep.breaches} (wanted 1)`);
    if (rep.laddered !== 1) problems.push(`ladders ${rep.laddered} (wanted 1)`);
    if (rep.units !== 2) problems.push(`units ${rep.units} (wanted 2)`);
    if (!rep.gateAtBottom) problems.push('the gate notch is not on the attacker\'s (bottom) side');
    if (!rep.camera) problems.push('no camera wedge');
    if (!(rep.drawn >= 8)) problems.push(`drew only ${rep.drawn} marks`);
  }
  if (paintConcord(ctx, { siege: { s: 1, X: 16, segs: [], foot: null } }, cam, { x: 0, y: 0, w: 132, h: 132 }) !== null) problems.push('an unshaped siege should hand back to the 12.07 card');
  return problems;
}
export function selfCheckReport() { const p = selfCheck(); if (p.length) throw new Error('plancard: ' + p.join('; ')); return 'plancard OK (concord: live figure, gate at the bottom, dots and wedge)'; }
