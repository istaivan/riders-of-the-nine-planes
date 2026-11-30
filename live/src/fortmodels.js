// live/src/fortmodels.js - V1208_FORT_MODELS: the fortification kit as Fable meshes, painted on the DXF footprint.
//
// The walls a siege stands on were, until 12.07, lit quads (wallpaint.paintCircuits). This module draws the same courses, towers,
// gate and keep as textured bodies rendered from the Fable GLB kit in live/polyasset/forts/ - one kit per wallpaint material
// (timber, stone, …), four parts each (course, tower, gate, keep). It is ADDITIVE: paintCircuits stays the fallback whenever the
// kit for a material is missing, a body has not loaded yet, or WebGL is unavailable, and the caller is told how many it drew.
//
// Scale is the doctrine's, never invented here: every part is normalised to unit height on load and drawn at
//   course  1.0  x the siege's wall height (S.walls.height, the same H paintCircuits uses)
//   tower   1.35 x    (paintCircuits' own tower factor)
//   gate    1.3  x    keep 1.8 x   - all inside scaledoctrine's bands (curtain .5-1, tower 1-1.6, gate 1-1.5, keep 1.4-1.9)
// A course is stretched along its own run: its sprite is rendered with the group yawed to the course's field angle, so the
// wall's perspective is the field's, and the sprite's width follows the projected length of the course.
//
// It shares monstermodels' single WebGL context (renderGroupSprite): a browser caps contexts, and two renderers would starve the field.
import * as MODELS from './monstermodels.js';
import { parseGLB, toGroup } from './glbmini.js';
import * as SCALE from './scaledoctrine.js';

export const MARK = 'V1208_FORT_MODELS';
export const MANIFEST_URL = './polyasset/forts/forts.json';
export const FORTS_DIR = './polyasset/forts/';
/** height of each part in wall heights (the course IS the wall) */
export const PART_TALL = { course: 1.0, tower: 1.35, gate: 1.3, keep: 1.8, bank: 0.6 };
/** which kit a wallpaint material borrows when it has none of its own (additive: the quads stay under it anyway) */
export const KIT_ALIAS = {
  brick: 'stone', rock: 'stone', obsidian: 'stone', crystal: 'stone', glass: 'stone', salt: 'stone', bone: 'stone', ice: 'stone', brass: 'stone',
  earth: 'timber', thorn: 'timber', livingwood: 'timber', fungus: 'timber', rope: 'timber', cloth: 'timber', paper: 'timber', cake: 'timber',
};
const SPRITE_CAP = 160;

let manifest = null, state = 'idle';
const groups = new Map(), loading = new Map();
const sprites = new Map(), order = [];
const stats = { loaded: 0, failed: 0, rendered: 0, cacheHits: 0, drawn: 0 };

export function status() { return { state, manifest: manifest ? Object.keys(manifest).length : 0, ...stats, sprites: sprites.size }; }
export function manifestOf() { return manifest; }
export function useManifest(m) { manifest = (m && m.parts) || m || {}; state = 'ready'; return Object.keys(manifest).length; }

/** The kit a wallpaint material draws with: its own, else an alias, else null (quads only). */
export function kitFor(stuff) {
  if (!manifest) return null;
  const s = String(stuff || 'stone').split(/[ ,]/)[0];
  const own = Object.values(manifest).some((r) => r.material === s);
  if (own) return s;
  const a = KIT_ALIAS[s];
  return a && Object.values(manifest).some((r) => r.material === a) ? a : null;
}
export function entryFor(stuff, part) { const k = kitFor(stuff); return (k && manifest[`${k}-${part}`]) || null; }
export function hasKit(stuff) { return !!kitFor(stuff); }

export async function open() {
  if (state !== 'idle') return state;
  state = 'opening';
  try {
    if (typeof fetch !== 'function') throw new Error('no fetch');
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error(res.status);
    useManifest(await res.json());
    await MODELS.open();   // the shared renderer
    state = MODELS.isReady() ? 'ready' : 'nogl';
  } catch (_) { state = 'nokit'; }
  return state;
}

export function load(stuff, part) {
  const e = entryFor(stuff, part);
  const THREE = MODELS.three();
  if (!e || !THREE) return Promise.resolve(null);
  const key = e.file;
  if (groups.has(key)) return Promise.resolve(groups.get(key));
  if (loading.has(key)) return loading.get(key);
  const p = (async () => {
    try {
      const res = await fetch(FORTS_DIR + e.file);
      if (!res.ok) throw new Error(res.status);
      const grp = toGroup(THREE, parseGLB(await res.arrayBuffer()));
      if (!grp) throw new Error('no mesh');
      const h = grp.userData.height || 1;
      const wrap = new THREE.Group(); wrap.add(grp); wrap.scale.setScalar(1 / h);
      wrap.userData.height = 1; wrap.userData.width = (grp.userData.width || h) / h; wrap.userData.triangles = grp.userData.triangles;
      wrap.userData.part = part;
      groups.set(key, wrap); stats.loaded++;
      return wrap;
    } catch (_) { groups.set(key, null); stats.failed++; return null; }
  })();
  loading.set(key, p);
  return p;
}

/** Warm the kit a siege needs (call when the field opens, with S.walls.stuff). */
// V1226_COMPOSITE_MODELS
export async function warm(stuff) {
  await open();
  const list = Array.isArray(stuff) ? stuff : [stuff];
  const seen = new Set();
  const tasks = [];
  for (const st of list) {
    if (!st || seen.has(st)) continue;
    seen.add(st);
    if (state !== 'ready' || !hasKit(st)) continue;
    for (const p of ['course', 'tower', 'gate', 'keep']) {
      if (entryFor(st, p)) tasks.push(load(st, p));
    }
  }
  await Promise.all(tasks);
  return tasks.length;
}

/** Crop a rendered sprite to its opaque bounding box (alpha > 24), keeping footY relative to the crop. */
function trim(sp) {
  try {
    const W = sp.w, H = sp.h;
    const d = sp.canvas.getContext('2d').getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0 || x1 - x0 < 2 || y1 - y0 < 2) return sp;
    const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext('2d').drawImage(sp.canvas, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    return { canvas: c, w: c.width, h: c.height, footY: Math.min(c.height, Math.max(0, sp.footY - y0)) };
  } catch (_) { return sp; }
}

function sprite(grp, key, hPx, heading, pitch, yaw, widthCap) {
  const k = `${key}|${hPx | 0}|${Math.round(heading * 20)}|${Math.round(yaw * 12)}`;
  let s = sprites.get(k);
  if (s) { stats.cacheHits++; return s; }
  s = MODELS.renderGroupSprite(grp, hPx, heading, pitch, { yaw, widthCap, fill: 0.86 });
  if (!s) return null;
  s = trim(s);   // the shared renderer backs its camera off for a wide group: the mesh sits small in a wide, transparent frame.
                 // Stretching that frame to a course's run left gaps between neighbours. The kit draws the OPAQUE box only.
  sprites.set(k, s); order.push(k); stats.rendered++;
  while (order.length > SPRITE_CAP) sprites.delete(order.shift());
  return s;
}

/**
 * Paint the fort's circuits with the kit. Same inputs as wallpaint.paintCircuits(ctx, S, at, opts):
 * `at(x, z, lift)` → {x, y, depth} | null; opts.cam = {heading, pitch}; opts.manH = a man's height in px at the front.
 * Returns the number of bodies drawn; 0 means "draw the quads" (the caller's fallback).
 */
export function paintCircuits(ctx, S, at, opts = {}) {
  if (!ctx || !S || !S.walls || state !== 'ready' || !MODELS.isReady()) return 0;
  const stuff = S.walls.stuff;
  if (!hasKit(stuff)) return 0;
  const H = (S.walls.height || 2) * 0.92;
  const s = S.s, cam = opts.cam || { heading: 0, pitch: 0.6 };
  const courses = [];
  for (const r of S.returns || []) {
    const x0 = r.ax != null ? r.ax : r.x0, z0 = r.az != null ? r.az : r.z0, x1 = r.bx != null ? r.bx : r.x1, z1 = r.bz != null ? r.bz : r.z1;
    courses.push({ x0, z0, x1, z1, r, h: H, part: 'course' });
  }
  const F = S.foot;   // V1227_FORTMODELS_FOOT_REF - F was undeclared, aborting every 3D kit pass into game.js catch()
  if (S.gate && courses.length) {   // exactly one course carries the gatehouse: the one nearest the gate's foot
    const gz = S.gate.z != null ? S.gate.z : Math.abs(S.z != null ? S.z : 8);
    let best = null, bd = Infinity;
    for (const c of courses) { const d = Math.hypot((c.x0 + c.x1) / 2 - S.gate.x, (c.z0 + c.z1) / 2 - gz); if (d < bd) { bd = d; best = c; } }
    if (best && bd < 6) best.part = 'gate';
  }
  if (F && F.outer && F.outer.stuffs) for (let i = 0; i < courses.length; i++) courses[i].stuff = F.outer.stuffs[i] || stuff;
  if (F && F.inner) for (const ring of F.inner) {
    const P = ring.pts, n = P.length;
    const rh = ring.role === 'citadel' ? H * 1.1 : ring.role === 'palace' ? H * 0.92 : H * 0.75;
    for (let i = 0; i < (ring.closed ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n]; courses.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: null, h: rh, part: 'course', inner: true, stuff: ring.stuff || stuff }); }
  }
  const towers = (S.foot && S.foot.towers) ? S.foot.towers.map((tw) => ({ x: tw.x, z: tw.z, r: tw.r, part: 'tower', stuff: tw.stuff || stuff })) : [];
  const keepList = (S.foot && S.foot.keeps && S.foot.keeps.length) ? S.foot.keeps : (S.foot && S.foot.keep ? [S.foot.keep] : []);
  const keep = keepList.map((kp) => ({ x: kp.x, z: kp.z, part: 'keep', stuff: kp.stuff || stuff }));
  const items = [];
  for (const c of courses) { const m = at((c.x0 + c.x1) / 2, s * ((c.z0 + c.z1) / 2), 0); if (m && m.depth >= 0) items.push({ ...c, depth: m.depth }); }
  for (const t of towers.concat(keep)) { const m = at(t.x, s * t.z, 0); if (m && m.depth >= 0) items.push({ ...t, depth: m.depth }); }
  items.sort((a, b) => b.depth - a.depth);
  let drawn = 0;
  for (const it of items) {
    const itStuff = it.stuff || stuff;
    const e = entryFor(itStuff, it.part) || entryFor(itStuff, 'course') || entryFor(stuff, it.part) || entryFor(stuff, 'course');
    if (!e) continue;
    const grp = groups.get(e.file);
    if (grp === undefined) { load(stuff, it.part); continue; }
    if (!grp) continue;
    const tall = PART_TALL[it.part] || 1;
    if (it.part === 'course' || it.part === 'gate') {
      if (it.r && it.r.breached) continue;   // a breach keeps the quad painter's rubble ramp (drawn by the fallback pass)
      const a = at(it.x0, s * it.z0, 0), b = at(it.x1, s * it.z1, 0);
      const top = at((it.x0 + it.x1) / 2, s * ((it.z0 + it.z1) / 2), it.h * tall);
      if (!a || !b || !top) continue;
      const base = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const hPx = Math.max(6, base.y - top.y);
      const wPx = Math.max(hPx * 0.35, Math.hypot(b.x - a.x, b.y - a.y));
      // a course is drawn FACE-ON and stretched to its projected run: neighbours then meet edge to edge whatever the run's angle
      // (a per-course yaw made the ring's far, end-on courses narrow tower-like sprites - a row of toy castles along the horizon)
      const yaw = it.part === 'gate' ? 0 : 0;
      const sp = sprite(grp, e.file, hPx, cam.heading || 0, cam.pitch || 0.6, yaw, e.widthCap || 6);
      if (!sp) continue;
      const scale = hPx / sp.h;   // trimmed: the opaque box IS the mesh
      // a course is a repeating tile: it always fills its projected run (a far, short run drawn at the sprite's own aspect read as a
      // row of detached toy castles along the horizon). A gatehouse keeps its own proportions, centred on the run.
      const dh = sp.h * scale;
      const dw = it.part === 'gate' ? Math.min(Math.max(wPx * 0.9, hPx * 1.2), sp.w * scale * 1.1) : Math.max(2, wPx * 1.04);
      ctx.save(); ctx.globalAlpha *= it.inner ? 0.95 : 1;
      ctx.drawImage(sp.canvas, base.x - dw / 2, base.y - sp.footY * scale, dw, dh);
      ctx.restore();
      drawn++;
    } else {
      const base = at(it.x, s * it.z, 0), top = at(it.x, s * it.z, H * tall);
      if (!base || !top) continue;
      const hPx = Math.max(6, base.y - top.y);
      const sp = sprite(grp, e.file, hPx, cam.heading || 0, cam.pitch || 0.6, 0, e.widthCap || 1.4);
      if (!sp) continue;
      const scale = hPx / sp.h;
      const dw = sp.w * scale * Math.min(1.6, Math.max(0.8, (it.r || 1.5) / 1.5)), dh = sp.h * scale;
      ctx.drawImage(sp.canvas, base.x - dw / 2, base.y - sp.footY * scale, dw, dh);
      drawn++;
    }
  }
  stats.drawn += drawn;
  return drawn;
}

/** The doctrine check: every manifest part's `tall` sits inside its scaledoctrine band. Returns problems[]. */
export function selfCheck() {
  const problems = [];
  const bands = SCALE.BAND || null;
  for (const [part, tall] of Object.entries(PART_TALL)) {
    const bandName = part === 'course' ? 'curtain' : part === 'bank' ? 'curtain' : part;
    const b = bands && bands[bandName];
    // PART_TALL is in WALL heights of the siege's own kind; the doctrine's bands are in FORTRESS walls. A fortress wall is the tallest
    // kind, so a part at `tall` fortress walls is the upper case; check that.
    if (b && (tall < b.min - 1e-9 || tall > b.max + 1e-9)) problems.push(`${part} tall ${tall} outside ${bandName} band ${b.min}-${b.max}`);
  }
  if (manifest) for (const [k, r] of Object.entries(manifest)) {
    if (!r.file || !r.material || !r.part) problems.push(`manifest row ${k} incomplete`);
    if (r.tall != null && Math.abs(r.tall - (PART_TALL[r.part] || 0)) > 1e-9) problems.push(`manifest ${k} tall ${r.tall} != PART_TALL ${PART_TALL[r.part]}`);
  }
  for (const [a, b] of Object.entries(KIT_ALIAS)) if (a === b) problems.push(`alias ${a} -> itself`);
  return problems;
}
export function selfCheckReport() { const p = selfCheck(); return p.length ? `fortmodels FAIL: ${p.join('; ')}` : `fortmodels OK (${Object.keys(PART_TALL).length} parts, ${Object.keys(KIT_ALIAS).length} aliases${manifest ? `, manifest ${Object.keys(manifest).length}` : ''})`; }
