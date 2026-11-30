// ============================================================================
// THE WALLS, PAINTED — v11.57. The besieged place's wall as a built thing.
//
// Since 11.56 the siege's wall follows the fortification's plan (siege.wallAt,
// fortcraft.frontTrace), but it was still drawn as CP437 blocks (█▀▓) while the
// engines in front of it had been painted machines since 11.54. This paints the
// traced curtain, its towers, its gate and its wounds, projected like the
// engines and the men, in the material the place is built of. The catalogue's
// 112 kinds use twenty-one materials; each has a face, a coursing, a top and a
// light, and the same function draws a stretch of wall in the field and a flat
// swatch for the contact sheet (one painter, two uses):
//
//   stone   ashlar courses, crenellated        brick    stretcher bond, crenels
//   timber  pointed stakes                     earth    a battered bank, a palisade on top
//   rock    great blocks, rounded crest        brass    riveted plates, crenels
//   obsidian glassy facets, spikes             ice      translucent facets, rounded
//   crystal translucent facets, spikes         glass    a clear sheet
//   bone    ribs and spikes                    thorn    a tangle, spikes
//   livingwood bark, leaf-tufted               fungus   stems and caps
//   salt    crystalline blocks, crenels        paper    sheets and brush-strokes
//   shadow  a moving dark                      water    a standing wave, foam on top
//   cake    layers and cream                   cloth    folds on poles
//   rope    a net of cords on stakes
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   MATERIALS, materialOf(stuff)
//   paintQuad(ctx, mat, Q, k, t)   one stretch: Q(u, v) maps the stretch's unit
//                                  square (u along, v up) to the screen
//   paintWall(ctx, S, at, opts)    the whole traced curtain, towers, gate and
//                                  breaches of siege S; `at(x, z, lift)` projects
//   swatch(ctx, mat, x, y, w, h)   a flat sample, for the contact sheet
//   selfCheck()
// ============================================================================

import { wallAt, segAt } from './siege.js';

const M = (face, dark, light, mortar, course, top, extra) => Object.assign({ face, dark, light, mortar, course, top, alpha: 1 }, extra || {});
export const MATERIALS = {
  stone: M('#b8b0a0', '#8a8478', '#d8d0c0', '#6e685c', 'ashlar', 'crenel'),
  brick: M('#a65a3c', '#7c4028', '#c47a5a', '#d8c8b0', 'brick', 'crenel'),
  timber: M('#a0703a', '#7a5428', '#c08a50', '#5a3a1c', 'plank', 'stake'),
  earth: M('#8a6a44', '#6a4e30', '#a8865a', '#5a4228', 'bank', 'stake'),
  rock: M('#8c8a84', '#6a6862', '#aaa8a0', '#56544e', 'block', 'round'),
  brass: M('#c9a24a', '#9a7a30', '#ead08a', '#7a5e22', 'sheet', 'crenel'),
  obsidian: M('#2a2430', '#16121c', '#6b5a8a', '#0c0a10', 'facet', 'spike'),
  ice: M('#cfe8f4', '#9cc4dc', '#ffffff', '#88b0c8', 'facet', 'round', { alpha: 0.85 }),
  crystal: M('#b8a0e8', '#8a70c0', '#efe4ff', '#7a60b0', 'facet', 'spike', { alpha: 0.8 }),
  glass: M('#bfe0e8', '#90b8c4', '#ffffff', '#a0c8d4', 'sheet', 'none', { alpha: 0.55 }),
  bone: M('#e8e0c8', '#bfb69c', '#fffaf0', '#a89e84', 'rib', 'spike'),
  thorn: M('#3e5a2e', '#26381c', '#6a8a4a', '#1c2a14', 'tangle', 'spike'),
  livingwood: M('#5d7a3a', '#3e5226', '#86a85a', '#2e3e1c', 'bark', 'leaf'),
  fungus: M('#a07a9a', '#7a5a74', '#d0a8c8', '#5a4054', 'stem', 'cap'),
  salt: M('#ecece4', '#c4c4b8', '#ffffff', '#b0b0a4', 'block', 'crenel'),
  paper: M('#efe9d8', '#cfc6b0', '#ffffff', '#3a3430', 'sheet', 'round'),
  shadow: M('#1a1a26', '#0a0a12', '#4a4a6a', '#000000', 'wave', 'none', { alpha: 0.85 }),
  water: M('#4a8ab8', '#2e6890', '#a8d8f0', '#1e4c70', 'wave', 'foam', { alpha: 0.75 }),
  cake: M('#f2d2a8', '#c8a478', '#fff0dc', '#f6b6c8', 'layer', 'cream'),
  cloth: M('#c9a86a', '#9a7e48', '#e8cc94', '#6a5432', 'fold', 'stake'),
  rope: M('#b89a6a', '#8a7048', '#d8bc8a', '#5e4a2c', 'net', 'stake'),
};
export const materialOf = (stuff) => MATERIALS[stuff] || MATERIALS[String(stuff || '').split(/[ ,]/)[0]] || MATERIALS.stone;

function hash(a, b) { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return ((h >>> 0) % 10000) / 10000; }
const mix = (Q, u0, v0, u1, v1) => [Q(u0, v0), Q(u1, v1)];
function line(ctx, a, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); }

/**
 * One stretch of wall in material `mat`. Q(u, v) maps u (0..1 along the
 * stretch) and v (0 foot .. 1 top) to the screen; v above 1 is the crest.
 * `k` is the stretch's index (bond and texture are seeded by it, so a wall
 * does not shimmer), `t` the field's clock (for the materials that move),
 * `shade` 0..1 the light on this face.
 */
export function paintQuad(ctx, mat, Q, k, t = 0, shade = 1) {
  const A = Q(0, 0), B = Q(1, 0), C = Q(1, 1), D = Q(0, 1);
  const hpx = Math.abs(((A.y + B.y) - (C.y + D.y)) / 2);
  ctx.save();
  ctx.globalAlpha *= mat.alpha;
  ctx.fillStyle = mat.face;
  if (mat.course === 'bank') {   // a battered earth bank: the foot further out than the crest
    const A2 = Q(-0.08, 0), B2 = Q(1.08, 0);
    poly(ctx, [A2, B2, C, D]);
  } else poly(ctx, [A, B, C, D]);
  if (shade < 1) {   // a face turned away from the camera takes less light
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * Math.min(0.6, (1 - shade) * 1.2); ctx.fillStyle = '#000000'; poly(ctx, [A, B, C, D]);
    ctx.globalAlpha = a0;
  }
  ctx.strokeStyle = mat.mortar;
  ctx.lineWidth = Math.max(0.6, hpx * 0.03);
  const courses = Math.max(2, Math.min(8, Math.round(hpx / 6)));
  switch (mat.course) {
    case 'ashlar': case 'brick': case 'block': case 'salt': {
      const n = mat.course === 'brick' ? courses + 2 : mat.course === 'block' ? Math.max(2, courses - 2) : courses;
      for (let i = 1; i < n; i++) { const [a, b] = mix(Q, 0, i / n, 1, i / n); line(ctx, a, b); }
      for (let i = 0; i < n; i++) {
        const off = mat.course === 'block' ? hash(k, i) * 0.6 + 0.2 : ((k + i) % 2 ? 0.5 : 0);
        const [a, b] = mix(Q, off, i / n, off, (i + 1) / n); line(ctx, a, b);
      }
      break;
    }
    case 'plank': case 'bark': case 'rib': {
      const n = mat.course === 'plank' ? 4 : 3;
      for (let i = 1; i < n; i++) {
        const u = i / n;
        if (mat.course === 'plank') { const [a, b] = mix(Q, u, 0, u, 1); line(ctx, a, b); }
        else { ctx.beginPath(); for (let s = 0; s <= 6; s++) { const v = s / 6; const p = Q(u + Math.sin(v * 6 + k) * (mat.course === 'rib' ? 0.08 : 0.04), v); if (s) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      }
      break;
    }
    case 'sheet': {   // plates and rivets (brass), panes (glass), sheets and brush strokes (paper)
      const [a, b] = mix(Q, 0, 0.5, 1, 0.5); line(ctx, a, b);
      ctx.fillStyle = mat.light;
      for (const v of [0.12, 0.62]) for (const u of [0.15, 0.5, 0.85]) { const p = Q(u, v); ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6); }
      if (mat === MATERIALS.paper) { ctx.strokeStyle = mat.mortar; for (let i = 0; i < 2; i++) { const p0 = Q(0.2 + hash(k, i) * 0.3, 0.3 + i * 0.35), p1 = Q(0.5 + hash(i, k) * 0.3, 0.25 + i * 0.35); line(ctx, p0, p1); } }
      break;
    }
    case 'facet': case 'crystal': {
      ctx.strokeStyle = mat.light;
      const [a, b] = mix(Q, hash(k, 1) * 0.5, 0, 0.5 + hash(k, 2) * 0.5, 1); line(ctx, a, b);
      const [c, d] = mix(Q, 0, 0.3 + hash(k, 3) * 0.4, 1, 0.2 + hash(k, 4) * 0.5); line(ctx, c, d);
      break;
    }
    case 'tangle': {
      ctx.strokeStyle = mat.light;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let s = 0; s <= 5; s++) { const p = Q(s / 5, 0.15 + i * 0.3 + Math.sin(s * 1.7 + k + i) * 0.12); if (s) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      break;
    }
    case 'stem': {
      ctx.fillStyle = mat.light;
      for (const u of [0.25, 0.7]) { const a = Q(u - 0.05, 0), b = Q(u + 0.05, 0), c = Q(u + 0.05, 0.8), d = Q(u - 0.05, 0.8); poly(ctx, [a, b, c, d]); }
      break;
    }
    case 'wave': {
      ctx.strokeStyle = mat.light;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); for (let s = 0; s <= 8; s++) { const p = Q(s / 8, i / 4 + Math.sin(s * 0.9 + t * 2 + k * 0.7) * 0.05); if (s) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      break;
    }
    case 'layer': {   // cake: sponge and cream
      ctx.fillStyle = mat.mortar;
      for (const v of [0.3, 0.65]) { const a = Q(0, v), b = Q(1, v), c = Q(1, v + 0.08), d = Q(0, v + 0.08); poly(ctx, [a, b, c, d]); }
      break;
    }
    case 'fold': {
      ctx.fillStyle = mat.dark;
      for (const u of [0.2, 0.55, 0.85]) { const a = Q(u, 0), b = Q(u + 0.06, 0), c = Q(u + 0.06, 1), d = Q(u, 1); poly(ctx, [a, b, c, d]); }
      break;
    }
    case 'net': {
      for (let i = -2; i <= 3; i++) { const [a, b] = mix(Q, i * 0.25, 0, i * 0.25 + 0.5, 1); line(ctx, a, b); const [c, d] = mix(Q, i * 0.25 + 0.5, 0, i * 0.25, 1); line(ctx, c, d); }
      break;
    }
    case 'bank': {
      const [a, b] = mix(Q, 0, 0.5, 1, 0.5); line(ctx, a, b);
      break;
    }
    default: break;
  }
  // the crest
  ctx.fillStyle = mat.face;
  switch (mat.top) {
    case 'crenel': for (const u of [0, 0.5]) { const a = Q(u, 1), b = Q(u + 0.28, 1), c = Q(u + 0.28, 1.22), d = Q(u, 1.22); poly(ctx, [a, b, c, d]); } break;
    case 'stake': for (const u of [0.1, 0.35, 0.6, 0.85]) { const a = Q(u - 0.1, 1), b = Q(u + 0.1, 1), c = Q(u, 1.25); poly(ctx, [a, b, c]); } break;
    case 'spike': ctx.fillStyle = mat.light; for (const u of [0.2, 0.5, 0.8]) { const a = Q(u - 0.04, 1), b = Q(u + 0.04, 1), c = Q(u, 1.35); poly(ctx, [a, b, c]); } break;
    case 'round': { const a = Q(0, 1), b = Q(1, 1), c = Q(0.5, 1.12); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(c.x, c.y - (c.y - a.y), b.x, b.y); ctx.closePath(); ctx.fill(); break; }
    case 'leaf': ctx.fillStyle = mat.light; for (const u of [0.25, 0.7]) { const c = Q(u, 1.12); const r = Math.max(1.5, hpx * 0.12); ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill(); } break;
    case 'cap': ctx.fillStyle = mat.light; for (const u of [0.25, 0.7]) { const c = Q(u, 0.95); const r = Math.max(2, hpx * 0.2); ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 1.4, r * 0.7, 0, Math.PI, 0); ctx.fill(); } break;
    case 'foam': ctx.fillStyle = '#ffffff'; for (let s = 0; s < 4; s++) { const c = Q(s / 4 + 0.12, 1 + Math.sin(t * 3 + s + k) * 0.03); ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(1, hpx * 0.06), 0, Math.PI * 2); ctx.fill(); } break;
    case 'cream': ctx.fillStyle = mat.mortar; for (const u of [0.15, 0.5, 0.85]) { const c = Q(u, 1.04); ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(1.5, hpx * 0.1), 0, Math.PI * 2); ctx.fill(); } break;
    default: break;
  }
  ctx.restore();
}

/** A flat swatch of the material (the contact sheet). */
export function swatch(ctx, mat, x, y, w, h, t = 0) {
  const crest = h * 0.22;
  const Q = (u, v) => ({ x: x + u * w, y: y + crest + (1 - v) * (h - crest) });
  for (let k = 0; k < 2; k++) {
    const Qk = (u, v) => Q((k + u) / 2, v);
    paintQuad(ctx, mat, Qk, k, t, 1);
  }
}

/**
 * V1207_FOOTPRINT - the rest of the circuit: every return (the plan's own
 * sides and back, or the old box), and the inner wards, painted as the
 * front is painted, far courses first. `at(x, z, lift)` as paintWall's.
 */
export function paintCircuits(ctx, S, at, opts = {}) {
  if (!ctx || !S || !S.walls || !S.enclosure) return 0;
  const mat = materialOf(S.walls.stuff);
  const H = (S.walls.height || 2) * 0.92;
  const t = opts.t || 0, s = S.s;
  const courses = [];
  for (const r of S.returns || []) {
    const x0 = r.ax != null ? r.ax : r.x0, z0 = r.az != null ? r.az : r.z0, x1 = r.bx != null ? r.bx : r.x1, z1 = r.bz != null ? r.bz : r.z1;
    courses.push({ x0, z0, x1, z1, r, h: H });
  }
  // V1226_COMPOSITE_WALLPAINT
  if (S.foot && S.foot.outer && S.foot.outer.stuffs) for (let i = 0; i < courses.length; i++) courses[i].stuff = S.foot.outer.stuffs[i] || S.walls.stuff;
  if (S.foot && S.foot.inner) for (const ring of S.foot.inner) {
    const P = ring.pts, n = P.length;
    const rh = ring.role === 'citadel' ? H * 1.1 : ring.role === 'palace' ? H * 0.92 : H * 0.75;
    for (let i = 0; i < (ring.closed ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n]; courses.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: null, h: rh, inner: true, stuff: ring.stuff }); }
  } else if (S.innerReturns && S.innerReturns.length) for (const r of S.innerReturns) courses.push({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, r, h: H * 0.8, inner: true, stuff: r.stuff });
  for (const c of courses) { const m = at((c.x0 + c.x1) / 2, s * ((c.z0 + c.z1) / 2), 0); c.depth = m ? m.depth : -1; }
  courses.sort((a, b) => b.depth - a.depth);
  let drawn = 0;
  for (const c of courses) {
    if (c.depth < 0) continue;
    const P = (u, v) => at(c.x0 + (c.x1 - c.x0) * u, s * (c.z0 + (c.z1 - c.z0) * u), c.h * v);
    const corner = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    if (corner.some((p) => !p)) continue;
    const Q = (u, v) => P(u, v) || corner[0];
    const dx = Math.abs(c.x1 - c.x0), dz = Math.abs(c.z1 - c.z0);
    const cm = (c.stuff && materialOf(c.stuff)) || mat;
    const shade = (c.inner ? 0.9 : 1) * (dz > dx * 1.5 ? 0.72 : dz > dx * 0.5 ? 0.84 : 0.96);
    if (c.r && c.r.breached) {
      ctx.save(); ctx.globalAlpha *= cm.alpha; ctx.fillStyle = cm.dark; poly(ctx, [Q(-0.05, 0), Q(1.05, 0), Q(0.7, 0.3), Q(0.3, 0.34)]); ctx.restore(); drawn++; continue;
    }
    if (opts.breachesOnly) continue;
    paintQuad(ctx, cm, Q, (c.x0 * 7 + c.z0 * 13) | 0, t, shade);
    if (c.r && c.r.docked) { ctx.save(); ctx.strokeStyle = '#e8c268'; ctx.lineWidth = 2; const a = Q(0.5, 0), b = Q(0.5, 1); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); }
    drawn++;
  }
  if (!opts.breachesOnly && S.foot && S.foot.towers) for (const tw of S.foot.towers) {
    const tm = (tw.stuff && materialOf(tw.stuff)) || mat;
    const base = at(tw.x, s * tw.z, 0), top = at(tw.x, s * tw.z, H * 1.35);
    if (!base || !top) continue;
    const w = Math.max(3, (base.y - top.y) * 0.55 * Math.min(1.6, tw.r / 1.5));
    ctx.save(); ctx.globalAlpha *= tm.alpha; ctx.fillStyle = tm.dark; ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
    ctx.fillStyle = tm.face; ctx.fillRect(base.x - w / 2, top.y, w * 0.45, base.y - top.y); ctx.restore(); drawn++;
  }
  if (!opts.breachesOnly && S.foot && S.foot.keeps && S.foot.keeps.length) {
    for (const kp of S.foot.keeps) {
      const km = (kp.stuff && materialOf(kp.stuff)) || mat;
      const kh = kp.role === 'citadel' ? H * 1.75 : kp.role === 'landmark' ? H * 1.65 : H * 1.35;
      const base = at(kp.x, s * kp.z, 0), top = at(kp.x, s * kp.z, kh);
      if (!base || !top) continue;
      const w = Math.max(5, Math.abs(base.y - top.y) * 0.72);
      ctx.save(); ctx.globalAlpha *= km.alpha; ctx.fillStyle = km.dark; ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      ctx.fillStyle = km.face; ctx.fillRect(base.x - w / 2, top.y, w * 0.48, base.y - top.y);
      ctx.fillStyle = km.light; ctx.fillRect(base.x - w / 2, top.y, w, 2);
      ctx.restore();
      drawn++;
    }
  }
  return drawn;
}

/**
 * The whole traced curtain of siege S. `at(x, z, lift)` gives a screen point
 * {x, y, depth} or null; `opts.manH` is a man's height in the field's units.
 */
export function paintWall(ctx, S, at, opts = {}) {
  if (!ctx || !S || !S.walls) return false;
  const mat = materialOf(S.walls.stuff);
  const H = S.walls.height || 2;
  const t = opts.t || 0;
  const zAt = (x) => S.s * wallAt(S, x);
  const STEP = 0.5;
  let drawn = 0;
  for (let k = 0, x = -S.X; x < S.X - 1e-6; k++, x += STEP) {
    const x1 = Math.min(S.X, x + STEP), xm = (x + x1) / 2;
    const seg = segAt(S, Math.min(S.X - 0.01, xm));
    if (!seg) continue;
    const z0 = zAt(x), z1 = zAt(x1);
    const P = (u, v) => at(x + (x1 - x) * u, z0 + (z1 - z0) * u, H * v);
    const corner = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    if (corner.some((p) => !p)) continue;
    const Q = (u, v) => P(u, v) || corner[0];
    // the light: a face turned across the camera's line is darker than one square to it
    const smat = (seg.stuff && materialOf(seg.stuff)) || mat;
    const slope = Math.abs(z1 - z0) / STEP;
    const shade = slope < 0.15 ? 1 : slope < 0.6 ? 0.85 : 0.7;
    if (seg.breached || (seg.gate && S.gate.broken && Math.abs(xm - S.gate.x) < 1.8)) {
      ctx.save(); ctx.globalAlpha *= smat.alpha; ctx.fillStyle = smat.dark;
      poly(ctx, [Q(-0.1, 0), Q(1.1, 0), Q(0.7, 0.28), Q(0.3, 0.34)]);
      ctx.fillStyle = smat.face; for (let i = 0; i < 3; i++) { const p = Q(0.2 + hash(k, i) * 0.6, 0.06 + hash(i, k) * 0.2); ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
      ctx.restore(); drawn++;
      continue;
    }
    ctx.save();
    if (seg.found) ctx.globalAlpha *= 0.3;
    if (seg.phased) {   // V1249_PLANE_SIEGE — erratic-time phased wall course flickers translucent violet
      ctx.globalAlpha *= 0.28 + 0.12 * Math.sin(t * 9 + k);
      paintQuad(ctx, { ...smat, face: '#7f5cc8', light: '#d4b4ff', mortar: '#c39bff', alpha: 0.72 }, Q, k, t, shade);
      ctx.strokeStyle = 'rgba(210,164,255,0.85)';
      ctx.lineWidth = 1.4;
      const a0 = Q(0, 1), a1 = Q(1, 1);
      ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
      ctx.restore();
      drawn++;
      continue;
    }
    paintQuad(ctx, smat, Q, k, t, shade);
    if (seg.hp < seg.hp0 * 0.5) {   // cracks where the stones have told
      ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 1;
      ctx.beginPath(); const a = Q(0.2 + hash(k, 9) * 0.6, 0.9); ctx.moveTo(a.x, a.y);
      for (let s = 1; s <= 4; s++) { const p = Q(0.2 + hash(k, s) * 0.6, 0.9 - s * 0.2); ctx.lineTo(p.x, p.y); }
      ctx.stroke();
    }
    ctx.restore();
    drawn++;
  }
  // the gatehouse: taller over the gate, an arch, doors or a portcullis
  if (!S.gate.broken) {
    const gx = S.gate.x, gz = zAt(gx);
    const G = (u, v) => at(gx - 1.4 + 2.8 * u, gz, H * v);
    const c = [G(0, 0), G(1, 0), G(1, 1.3), G(0, 1.3)];
    if (c.every(Boolean)) {
      paintQuad(ctx, mat, (u, v) => G(u, v * 1.3) || c[0], 999, t, 1);
      ctx.save();
      ctx.fillStyle = '#120e0a'; poly(ctx, [G(0.3, 0), G(0.7, 0), G(0.7, 0.62), G(0.5, 0.78), G(0.3, 0.62)]);
      ctx.strokeStyle = /stone|brick|brass|rock|salt/.test(S.walls.stuff) ? '#6a6a6a' : '#7a5428';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { const a = G(0.3 + i * 0.1, 0), b = G(0.3 + i * 0.1, 0.66); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      for (let i = 1; i < 4; i++) { const a = G(0.3, i * 0.16), b = G(0.7, i * 0.16); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      const hurt = 1 - Math.max(0, S.gate.hp) / Math.max(1, S.gate.hp0);
      if (hurt > 0.5) { ctx.strokeStyle = '#e8c268'; const a = G(0.35, 0.1), b = G(0.62, 0.55); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.restore();
    }
  }
  // the towers: round, or pointed bastions where the kind flanks
  const bastion = !!(S.kind && S.kind.flank);
  for (const tw of S.towers || []) {
    const tz = zAt(tw.x);
    const T = (u, v) => at(tw.x - 1 + 2 * u, tz, (H + 1.4) * v);
    const c = [T(0, 0), T(1, 0), T(1, 1), T(0, 1)];
    if (!c.every(Boolean)) continue;
    if (tw.down) {
      ctx.save(); ctx.fillStyle = mat.dark; poly(ctx, [T(-0.2, 0), T(1.2, 0), T(0.6, 0.25), T(0.4, 0.3)]); ctx.restore();
      continue;
    }
    paintQuad(ctx, mat, (u, v) => T(u, v) || c[0], 1000 + (tw.x | 0), t, 1);
    ctx.save();
    if (bastion) {   // the angle of a bastion, toward the attacker
      ctx.globalAlpha *= mat.alpha; ctx.fillStyle = mat.light;
      const nose = at(tw.x, tz - S.s * 1.2, (H + 1.4) * 0.5);
      if (nose) poly(ctx, [T(0, 0.05), nose, T(1, 0.05), T(0.5, 0.95)]);
    } else {         // a round tower's light: a highlight down one side
      ctx.globalAlpha *= 0.25 * mat.alpha; ctx.fillStyle = '#ffffff';
      poly(ctx, [T(0.15, 0), T(0.3, 0), T(0.3, 1), T(0.15, 1)]);
    }
    ctx.restore();
  }
  return drawn > 0;
}

export function selfCheck() {
  const problems = [];
  if (Object.keys(MATERIALS).length !== 21) problems.push(`${Object.keys(MATERIALS).length} materials, not 21`);
  for (const [id, m] of Object.entries(MATERIALS)) if (!/^#[0-9a-f]{6}$/i.test(m.face) || !m.course || !m.top) problems.push(`${id} is incomplete`);
  if (materialOf('stone') !== MATERIALS.stone || materialOf('nonesuch') !== MATERIALS.stone) problems.push('materialOf does not fall back to stone');
  // every material paints a swatch on a recording context
  const calls = [];
  const rec = new Proxy({}, { get: (_, k) => (k === 'globalAlpha' ? 1 : (...a) => { calls.push(String(k)); return 0; }), set: () => true });
  for (const m of Object.values(MATERIALS)) swatch(rec, m, 0, 0, 40, 30, 1);
  if (!calls.includes('fill') || !calls.includes('stroke')) problems.push('the swatches drew no paths');
  return problems;
}
