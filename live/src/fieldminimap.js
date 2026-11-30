// ============================================================================
// THE FIELD'S MINIMAP — v11.58. A minimap inside the Total War battle, the
// field's first.
//
// Douglas, 2026-10-21: "the precise total war minimap innovation where you can
// see the opposing side as red and the player as … blue armies. and that
// innovation that you can click on the minimap to rapid-slew to that spot on
// the battle map in a fraction of a second and also manipulate the view angle
// in a horizontal sense anyway, from the minimap as well indirectly … a brand
// new minimap specific to -inside- the total war battles."
//
//   the picture   the field from above: its bounds, the siege's traced wall and
//                 its gate and breaches, the river's course and crossing, every
//                 company as a block as wide as its front (the rider's side
//                 blue, the other red; broken companies grey; the selected
//                 outlined), the camera as a wedge from the eye to the point
//                 it looks at
//   a click       slews the camera so that it looks at that spot, in a fifth of
//                 a second (eased, not a jump)
//   a drag        turns the view's heading about the point it looks at (orbit):
//                 drag across the map and the field wheels round under you
//
// The rider's side is the left of the field in every battle the game opens
// (openSiege, openRiverBattle and the field scenes all put the rider left).
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   SIDE_INK                          { left: blue, right: red, broken: grey }
//   layout(W, H, top)                 where the minimap sits: bottom-left, above the controls
//   toMap(mm, ext, x, z), fromMap(mm, ext, px, py)
//   lookPoint(cam), lookDist(cam)     the ground point the view's centre falls on
//   slewTo(cam, x, z), tickSlew(cam, dt)
//   orbit(cam, dHeading)              turn about the look point
//   draw(ctx, bf, cam, mm, opts)      the picture
//   hit(mm, px, py)
//   selfCheck()
// ============================================================================

import * as CONTOURS from './contours.js';   // V1218_CONTOURS
import { wallAt } from './siege.js';
import { FORD_W, BRIDGE_W } from './river.js';
import * as FIELDREINFORCE from './fieldreinforce.js';   // V1249_FIELD_REINFORCE

export const SIDE_INK = { left: '#4a8cff', right: '#ff4a4a', broken: '#6a6f78', leftEdge: '#bcd6ff', rightEdge: '#ffc0c0' };
export const SLEW_TIME = 0.06;   // the ease's time constant: 95% of the way in about 0.18 s

/** Bottom-left, above the tactical buttons and clear of the unit cards; square, a fifth of the screen's height. */
export function layout(W, H, top = 0) {
  const s = Math.max(120, Math.min(220, Math.round(H * 0.2)));
  return { x: 12, y: Math.max(top + 140, H - 214 - s - 8), w: s, h: s };
}
const extOf = (cam, bf) => {
  const g = (bf && bf.g) || {};
  return { x: (g.extentX || (cam && cam.ext && cam.ext.x - 14) || 24) + 4, z: (g.extentZ || (cam && cam.ext && cam.ext.z - 14) || 30) + 4 };
};
/** Field (x, z) to the minimap: x across, z UP the map (the enemy's side at the top, as the opening view looks). */
export function toMap(mm, ext, x, z) { return { px: mm.x + ((x + ext.x) / (2 * ext.x)) * mm.w, py: mm.y + (1 - (z + ext.z) / (2 * ext.z)) * mm.h }; }
export function fromMap(mm, ext, px, py) { return { x: ((px - mm.x) / mm.w) * 2 * ext.x - ext.x, z: (1 - (py - mm.y) / mm.h) * 2 * ext.z - ext.z }; }
export const hit = (mm, px, py) => !!mm && px >= mm.x && px <= mm.x + mm.w && py >= mm.y && py <= mm.y + mm.h;

/** How far ahead of the eye the view's centre meets the ground (the eye's height over the tangent of its pitch). */
export function lookDist(cam) { return Math.max(3, Math.min(60, (cam.eye0 || cam.h || 7.6) / Math.tan(   /* V1224_STEEP - the eye's own height */ Math.max(0.15, cam.pitch || 0.42)))); }
export function lookPoint(cam) {
  const d = lookDist(cam);
  return { x: cam.x + Math.sin(cam.heading || 0) * d, z: cam.z + Math.cos(cam.heading || 0) * d };
}
/** Slew so the view looks at (x, z): the eye's target, reached by tickSlew. */
export function slewTo(cam, x, z) {
  const d = lookDist(cam);
  const ex = cam.ext ? cam.ext.x : 38, ez = cam.ext ? cam.ext.z : 44;
  cam._slew = { x: Math.max(-ex, Math.min(ex, x - Math.sin(cam.heading || 0) * d)), z: Math.max(-ez, Math.min(ez, z - Math.cos(cam.heading || 0) * d)) };
  return cam._slew;
}
/** One frame of the slew. Returns true while it is still moving. */
export function tickSlew(cam, dt) {
  const s = cam && cam._slew;
  if (!s) return false;
  const k = 1 - Math.exp(-Math.max(0, dt || 0.016) / SLEW_TIME);
  cam.x += (s.x - cam.x) * k;
  cam.z += (s.z - cam.z) * k;
  if (Math.hypot(s.x - cam.x, s.z - cam.z) < 0.05) { cam.x = s.x; cam.z = s.z; cam._slew = null; return false; }
  return true;
}
/** Turn the view about the point it looks at. */
export function orbit(cam, dHeading) {
  const L = lookPoint(cam), d = lookDist(cam);
  cam.heading = (cam.heading || 0) + dHeading;
  while (cam.heading > Math.PI) cam.heading -= Math.PI * 2;
  while (cam.heading < -Math.PI) cam.heading += Math.PI * 2;
  cam.x = L.x - Math.sin(cam.heading) * d;
  cam.z = L.z - Math.cos(cam.heading) * d;
  cam._slew = null;
  return cam;
}

/** The picture. opts: { hover: bool, t: seconds } */
export function draw(ctx, bf, cam, mm, opts = {}) {
  if (!ctx || !bf || !cam || !mm) return false;
  const ext = extOf(cam, bf);
  const P = (x, z) => toMap(mm, ext, x, z);
  ctx.save();
  // the ground
  ctx.fillStyle = 'rgba(14,18,12,0.88)'; ctx.fillRect(mm.x, mm.y, mm.w, mm.h);
  try { CONTOURS.paintField(ctx, bf, ext, P); } catch (_) { /* the ground stays plain */ }   // V1218_CONTOURS - the altitude lines (USGS / the hand atlases)
  ctx.strokeStyle = opts.hover ? '#e8c268' : 'rgba(232,194,104,0.55)'; ctx.lineWidth = opts.hover ? 2 : 1; ctx.strokeRect(mm.x + 0.5, mm.y + 0.5, mm.w - 1, mm.h - 1);
  ctx.beginPath(); ctx.rect(mm.x, mm.y, mm.w, mm.h); ctx.clip();
  // the middle of the field, faint
  ctx.strokeStyle = 'rgba(232,194,104,0.12)'; ctx.lineWidth = 1;
  { const a = P(-ext.x, 0), b = P(ext.x, 0); ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke(); }
  // the river: its course across the field and its crossing
  const R = bf.river;
  if (R) {
    const w = R.w || 3.2;
    const a = P(-ext.x, (R.z || 0) - w / 2), b = P(ext.x, (R.z || 0) + w / 2);
    const top = Math.min(a.py, b.py), hgt = Math.max(2, Math.abs(b.py - a.py));
    ctx.fillStyle = R.tidal && !R.flood ? 'rgba(160,140,100,0.45)' : 'rgba(74,140,200,0.6)'; ctx.fillRect(a.px, top, b.px - a.px, hgt);
    const span = (cx, wd, ink) => { const c = P(cx - wd / 2, 0), d = P(cx + wd / 2, 0); ctx.fillStyle = ink; ctx.fillRect(c.px, top - 1, Math.max(2, d.px - c.px), hgt + 2); };
    if (R.ford != null) span(R.ford, FORD_W, 'rgba(150,190,220,0.85)');                       // the ford, shallower
    if (R.bridge != null) span(R.bridge, BRIDGE_W, R.bridgeOpen === false ? 'rgba(120,90,60,0.6)' : 'rgba(200,170,110,0.95)');   // the bridge
  }
  // V1194_FORTRESS_MINIMAP — complete fortress: front wall, side and back returns, inner ward, keep, bastions, breaches
  const S = bf.siege;
  if (S) {
    const WZ = S.walls ? 8 : 8;
    const worldZ = (zVal) => {
      if (zVal == null) return 0;
      if ((S.s < 0 && zVal < 0) || (S.s > 0 && zVal > 0)) return zVal;
      return S.s * Math.abs(zVal);
    };
    const PD = S.kind && S.kind.detail;
    if (PD && PD.ditch) {
      ctx.strokeStyle = PD.water ? 'rgba(74,140,200,0.55)' : 'rgba(100,85,65,0.55)';
      ctx.lineWidth = 1.5;
      let dPrev = null;
      for (let x = -S.X; x <= S.X; x += 1) {
        if (Math.abs(x - S.gate.x) < 1.8) { dPrev = null; continue; }
        const zd = S.s * wallAt(S, x) - S.s * 2.4;
        const dp = P(x, zd);
        if (dPrev) { ctx.beginPath(); ctx.moveTo(dPrev.px, dPrev.py); ctx.lineTo(dp.px, dp.py); ctx.stroke(); }
        dPrev = dp;
      }
    }
    const drawSeg = (r, isInner) => {
      const breached = !!r.breached;
      const hurt = !breached && r.hp != null && r.hp0 != null && r.hp < r.hp0 * 0.5;
      ctx.strokeStyle = breached ? 'rgba(232,120,90,0.95)' : isInner ? (hurt ? '#7a7468' : 'rgba(200,192,176,0.75)') : (hurt ? '#8a8478' : '#c8c0b0');
      ctx.lineWidth = isInner ? 1.5 : 2;
      // V1207_FOOTPRINT - a shaped return is drawn by its true endpoints (ax,az)-(bx,bz); the box by its spans
      let x0 = r.ax != null ? r.ax : (r.x0 != null ? r.x0 : r.x), z0 = r.az != null ? worldZ(r.az) : (r.z0 != null ? worldZ(r.z0) : worldZ(r.z));
      let x1 = r.bx != null ? r.bx : (r.x1 != null ? r.x1 : r.x), z1 = r.bz != null ? worldZ(r.bz) : (r.z1 != null ? worldZ(r.z1) : worldZ(r.z));
      if (!r.foot && !isInner && r.side === 'left' && Math.abs(z0 - S.s * WZ) < 1.0) { z0 = S.s * wallAt(S, -S.X); x0 = -S.X; }
      else if (!r.foot && !isInner && r.side === 'right' && Math.abs(z0 - S.s * WZ) < 1.0) { z0 = S.s * wallAt(S, S.X); x1 = S.X; }
      const p0 = P(x0, z0), p1 = P(x1, z1);
      ctx.beginPath(); ctx.moveTo(p0.px, p0.py); ctx.lineTo(p1.px, p1.py); ctx.stroke();
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, mp = P(mx, mz);
      if (breached) { ctx.fillStyle = 'rgba(232,120,90,0.95)'; ctx.fillRect(mp.px - 2, mp.py - 2, 4, 4); }
      if (r.docked) { ctx.strokeStyle = '#e8c268'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mp.px - 2.5, mp.py); ctx.lineTo(mp.px + 2.5, mp.py); ctx.stroke(); }
      else if (r.laddered) { ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mp.px - 2, mp.py - 2); ctx.lineTo(mp.px - 2, mp.py + 2); ctx.moveTo(mp.px + 2, mp.py - 2); ctx.lineTo(mp.px + 2, mp.py + 2); ctx.moveTo(mp.px - 3, mp.py); ctx.lineTo(mp.px + 3, mp.py); ctx.stroke(); }
    };
    ctx.lineWidth = 2;
    let prev = null;
    for (let x = -S.X; x <= S.X; x += 0.5) {
      const z = S.s * wallAt(S, x);
      const p = P(x, z);
      const segI = Math.floor((x + S.X) / S.segW), seg = S.segs[Math.max(0, Math.min(S.segs.length - 1, segI))];
      ctx.strokeStyle = seg && seg.breached ? 'rgba(232,120,90,0.9)' : seg && seg.gate ? (S.gate.broken ? 'rgba(232,120,90,0.9)' : '#e8c268') : '#c8c0b0';
      if (prev) { ctx.beginPath(); ctx.moveTo(prev.px, prev.py); ctx.lineTo(p.px, p.py); ctx.stroke(); }
      prev = p;
    }
    for (const seg of S.segs || []) {
      const mx = (seg.x0 + seg.x1) / 2, mz = S.s * wallAt(S, mx), mp = P(mx, mz);
      if (seg.gate) { ctx.fillStyle = S.gate.broken ? 'rgba(232,120,90,0.95)' : '#e8c268'; ctx.fillRect(mp.px - 2.5, mp.py - 2, 5, 4); }
      else if (seg.docked) { ctx.strokeStyle = '#e8c268'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mp.px - 2.5, mp.py); ctx.lineTo(mp.px + 2.5, mp.py); ctx.stroke(); }
      else if (seg.laddered) { ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mp.px - 2, mp.py - 2); ctx.lineTo(mp.px - 2, mp.py + 2); ctx.moveTo(mp.px + 2, mp.py - 2); ctx.lineTo(mp.px + 2, mp.py + 2); ctx.moveTo(mp.px - 3, mp.py); ctx.lineTo(mp.px + 3, mp.py); ctx.stroke(); }
    }
    if (S.returns && S.returns.length) { for (const r of S.returns) drawSeg(r, false); }
    else if (S.enclosure && S.enclosure.closed) {
      const bz = S.s * (S.enclosure.backZ || (WZ + 18));
      const pL0 = P(-S.X, S.s * wallAt(S, -S.X)), pL1 = P(-S.X, bz), pR1 = P(S.X, bz), pR0 = P(S.X, S.s * wallAt(S, S.X));
      ctx.strokeStyle = '#c8c0b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pL0.px, pL0.py); ctx.lineTo(pL1.px, pL1.py); ctx.lineTo(pR1.px, pR1.py); ctx.lineTo(pR0.px, pR0.py); ctx.stroke();
    }
    // V1226_MINIMAP_CONCORD
    if (S.foot && S.foot.inner && S.foot.inner.length) {
      for (const ring of S.foot.inner) {
        ctx.strokeStyle = ring.role === 'palace' ? 'rgba(220,175,105,0.85)' : ring.role === 'landmark' ? 'rgba(130,200,200,0.8)' : 'rgba(200,192,176,0.75)';
        ctx.lineWidth = ring.role === 'citadel' || ring.role === 'palace' ? 1.8 : 1.25;
        ctx.beginPath();
        ring.pts.forEach((q, i) => { const p = P(q[0], worldZ(q[1])); if (i) ctx.lineTo(p.px, p.py); else ctx.moveTo(p.px, p.py); });
        if (ring.closed) ctx.closePath();
        ctx.stroke();
      }
      if (S.innerReturns && S.innerReturns.length) {
        for (const r of S.innerReturns) if (r.breached || r.docked || r.laddered) drawSeg(r, true);
      }
      for (const tw of S.foot.towers || []) { const p = P(tw.x, worldZ(tw.z)); ctx.fillStyle = '#e8e0c8'; ctx.fillRect(p.px - 2, p.py - 2, 4, 4); }
      for (const kp of S.foot.keeps || []) {
        const p = P(kp.x, worldZ(kp.z));
        ctx.fillStyle = kp.role === 'citadel' ? '#ffd76a' : kp.role === 'landmark' ? '#88d0f4' : '#e8b878';
        ctx.fillRect(p.px - 2.2, p.py - 2.2, 4.4, 4.4);
      }
    } else if (S.innerReturns && S.innerReturns.length) { for (const r of S.innerReturns) drawSeg(r, true); }
    else if (S.innerWard) {
      const iw = S.innerWard, fz = S.s * iw.frontZ, bz = S.s * iw.backZ;
      ctx.strokeStyle = 'rgba(200,192,176,0.75)'; ctx.lineWidth = 1.5;
      const p1 = P(-iw.x, fz), p2 = P(iw.x, fz), p3 = P(iw.x, bz), p4 = P(-iw.x, bz);
      ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.lineTo(p3.px, p3.py); ctx.lineTo(p4.px, p4.py); ctx.closePath(); ctx.stroke();
    }
    if (PD && PD.keep) {
      const kw = Math.max(2, Math.min(7, (PD.keep.w || 10) * 0.3)), kd = Math.max(1.5, Math.min(5, (PD.keep.d || 10) * 0.22));
      const kz = S.enclosure ? S.s * (S.enclosure.backZ - kd - 1.6) : S.s * (WZ + 13);
      const pA = P(-kw, kz - S.s * kd), pB = P(kw, kz + S.s * kd);
      const kx = Math.min(pA.px, pB.px), ky = Math.min(pA.py, pB.py), kw_px = Math.max(5, Math.abs(pB.px - pA.px)), kh_px = Math.max(4, Math.abs(pB.py - pA.py));
      ctx.fillStyle = 'rgba(200,192,176,0.3)'; ctx.fillRect(kx, ky, kw_px, kh_px);
      ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 1.5; ctx.strokeRect(kx, ky, kw_px, kh_px);
    }
    if (S.enclosure) {
      const bz = S.s * S.enclosure.backZ;
      for (const cx of [-S.X, S.X]) { const cp = P(cx, bz); ctx.fillStyle = '#e8e0c8'; ctx.fillRect(cp.px - 2.5, cp.py - 2.5, 5, 5); }
    }
    for (const tw of S.towers || []) { const p = P(tw.x, S.s * wallAt(S, tw.x)); ctx.fillStyle = tw.down ? '#6a6f78' : '#e8e0c8'; ctx.fillRect(p.px - 2, p.py - 2, 4, 4); }
    if (S.plaza) { const p = P(S.plaza.x, S.plaza.z); ctx.strokeStyle = 'rgba(232,194,104,0.6)'; ctx.beginPath(); ctx.arc(p.px, p.py, Math.max(3, (5 / (2 * ext.x)) * mm.w), 0, Math.PI * 2); ctx.stroke(); }
  }
  // the companies: a block as wide as the company's front, the rider's side blue, the other red
  for (const u of bf.units || []) {
    if (!u || u.men <= 0 || u.withdrawn) continue;
    const x = u.vx != null ? u.vx : u.ax, z = u.vz != null ? u.vz : u.az;
    const p = P(x, z);
    const wpx = Math.max(3, ((u.frontW || 2) / (2 * ext.x)) * mm.w), hpx = Math.max(2.5, wpx * 0.35);
    ctx.fillStyle = u.broken ? SIDE_INK.broken : u.side === 'left' ? SIDE_INK.left : SIDE_INK.right;
    ctx.globalAlpha = u.broken ? 0.6 : 0.95;
    ctx.fillRect(p.px - wpx / 2, p.py - hpx / 2, wpx, hpx);
    ctx.globalAlpha = 1;
    if (u.selected) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.strokeRect(p.px - wpx / 2 - 1.5, p.py - hpx / 2 - 1.5, wpx + 3, hpx + 3); }
    else if (u.inCombat) { ctx.strokeStyle = u.side === 'left' ? SIDE_INK.leftEdge : SIDE_INK.rightEdge; ctx.lineWidth = 0.8; ctx.strokeRect(p.px - wpx / 2, p.py - hpx / 2, wpx, hpx); }
  }
  // V1249_FIELD_REINFORCE — portal circles & edge reinforcement chevrons
  try { FIELDREINFORCE.paintMinimapReinforcements(ctx, bf, P, opts.t || 0); } catch (_) { /* minimap stands */ }
  // the camera: a wedge from the eye to the point it looks at
  const L = lookPoint(cam), E = P(cam.x, cam.z), Lp = P(L.x, L.z);
  const d = lookDist(cam), half = 0.42 / Math.max(0.6, cam.zoom || 1);
  const side = (a) => P(cam.x + Math.sin((cam.heading || 0) + a) * d * 1.25, cam.z + Math.cos((cam.heading || 0) + a) * d * 1.25);
  const s1 = side(-half), s2 = side(half);
  ctx.fillStyle = 'rgba(255,240,200,0.14)'; ctx.strokeStyle = 'rgba(255,240,200,0.75)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(E.px, E.py); ctx.lineTo(s1.px, s1.py); ctx.lineTo(s2.px, s2.py); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(Lp.px, Lp.py, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the legend, under it
  ctx.save();
  ctx.font = '10px "Courier New", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = SIDE_INK.left; ctx.fillRect(mm.x, mm.y + mm.h + 4, 8, 6); ctx.fillStyle = '#c9d4de'; ctx.fillText('yours', mm.x + 11, mm.y + mm.h + 2);
  ctx.fillStyle = SIDE_INK.right; ctx.fillRect(mm.x + 56, mm.y + mm.h + 4, 8, 6); ctx.fillStyle = '#c9d4de'; ctx.fillText('theirs', mm.x + 67, mm.y + mm.h + 2);
  if (opts.hover) { ctx.fillStyle = '#9fb0c0'; ctx.fillText('click: go there · drag: turn', mm.x, mm.y + mm.h + 14); }
  ctx.restore();
  return true;
}

export function selfCheck() {
  const problems = [];
  const mm = { x: 10, y: 20, w: 200, h: 200 }, ext = { x: 28, z: 34 };
  for (const [x, z] of [[0, 0], [-20, 15], [27, -33]]) { const p = toMap(mm, ext, x, z), q = fromMap(mm, ext, p.px, p.py); if (Math.abs(q.x - x) > 1e-9 || Math.abs(q.z - z) > 1e-9) problems.push(`the map does not round-trip (${x}, ${z})`); }
  const cam = { x: 0, z: -28, heading: 0, pitch: 0.42, zoom: 1, h: 7.6, ext: { x: 38, z: 44 } };
  slewTo(cam, 10, 5);
  let t = 0; while (tickSlew(cam, 1 / 60) && t < 2) t += 1 / 60;
  const L = lookPoint(cam);
  if (Math.hypot(L.x - 10, L.z - 5) > 0.2) problems.push(`the slew looks at (${L.x.toFixed(2)}, ${L.z.toFixed(2)}), not (10, 5)`);
  if (t > 0.4) problems.push(`the slew took ${t.toFixed(2)} s`);
  const before = lookPoint(cam);
  orbit(cam, 0.8);
  const after = lookPoint(cam);
  if (Math.hypot(after.x - before.x, after.z - before.z) > 1e-6 || Math.abs(cam.heading - 0.8) > 1e-9) problems.push('the orbit moved the point it turns about');
  return problems;
}
