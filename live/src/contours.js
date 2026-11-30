// ============================================================================
// CONTOURS - V1218_CONTOURS (Riders 12.18, Claude Opus 5.5). The lie of the land as altitude lines.
//
// Douglas, 2026-11-13 (ROADMAP V1216_SOON_RELIEF): "the USGS contours type things or at least like Journeys of Frodo by Barbara
// Strachey or the atlas of middle earth by Karen Wynn Fonstad (doesn't need to be nicer than that, just modestly crude so it doesn't
// take a long time or a big contours file)". So: COMPUTED, never shipped - marching squares over a coarse grid of the one height
// function the fight reads (slopes.heightOf: the field's ground x relief), a handful of bands, a heavier INDEX line every fifth, in
// the surveyor's brown. Cached per field and zoom (the ground does not change). A flat field has no lines at all.
// ============================================================================
import * as SLOPES from './slopes.js';
import * as GEODESY from './geodesy.js';   // V1248_PLANE_CONTOURS

export const MARK = 'V1218_CONTOURS';
export const GRID = 40;            // cells a side: coarse, quick (1,681 samples)
export const BANDS = 9;            // about this many lines across the field's range
export const INDEX_EVERY = 5;      // every fifth line heavier, as on a survey sheet
export const MIN_RANGE = 0.12;     // below this rise the field is flat: no lines
export const INK = 'rgba(176,128,78,0.55)', INDEX_INK = 'rgba(196,146,90,0.85)';

/** Sample f(x, z) on an (n+1) x (n+1) grid over [x0, x1] x [z0, z1]. */
export function grid(f, n, x0, x1, z0, z1) {
  const v = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v[j * (n + 1) + i] = f(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * j) / n);
  return v;
}

/** The contour levels for a range: about BANDS of them on a round-ish interval, each flagged `index` every INDEX_EVERY-th. */
export function levelsFor(min, max) {
  const range = max - min;
  if (!(range >= MIN_RANGE)) return [];
  const raw = range / BANDS, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) || raw;
  const out = [];
  for (let k = Math.ceil(min / step); k * step < max; k++) out.push({ h: k * step, index: k % INDEX_EVERY === 0 });
  return out;
}

/** Marching squares: the segments [ax, az, bx, bz] where the sampled surface crosses height h. */
export function segmentsAt(v, n, x0, x1, z0, z1, h) {
  const segs = [], dx = (x1 - x0) / n, dz = (z1 - z0) / n, W = n + 1;
  const lerp = (a, b, va, vb) => a + (b - a) * ((h - va) / ((vb - va) || 1e-9));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = v[j * W + i], b = v[j * W + i + 1], c = v[(j + 1) * W + i + 1], d = v[(j + 1) * W + i];
    const code = (a > h ? 8 : 0) | (b > h ? 4 : 0) | (c > h ? 2 : 0) | (d > h ? 1 : 0);
    if (code === 0 || code === 15) continue;
    const X = x0 + i * dx, Z = z0 + j * dz;
    const top = [lerp(X, X + dx, a, b), Z], right = [X + dx, lerp(Z, Z + dz, b, c)], bottom = [lerp(X, X + dx, d, c), Z + dz], left = [X, lerp(Z, Z + dz, a, d)];
    const P = { 1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]], 5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]],
      8: [[left, top]], 9: [[top, bottom]], 10: [[top, right], [left, bottom]], 11: [[top, right]], 12: [[left, right]], 13: [[bottom, right]], 14: [[left, bottom]] }[code];
    for (const [p, q] of P) segs.push([p[0], p[1], q[0], q[1]]);
  }
  return segs;
}

/** All the lines of a field over its extent: [{ h, index, segs }], cached on bf._contours for this extent. */
export function linesFor(bf, ext) {
  const key = `${ext.x.toFixed(2)}|${ext.z.toFixed(2)}`;
  if (bf._contours && bf._contours.key === key) return bf._contours.lines;
  const v = grid((x, z) => SLOPES.heightOf(bf, x, z), GRID, -ext.x, ext.x, -ext.z, ext.z);
  let min = Infinity, max = -Infinity;
  for (const h of v) { if (h < min) min = h; if (h > max) max = h; }
  const lines = levelsFor(min, max).map((L) => ({ h: L.h, index: L.index, segs: segmentsAt(v, GRID, -ext.x, ext.x, -ext.z, ext.z, L.h) })).filter((L) => L.segs.length);
  bf._contours = { key, lines };
  return lines;
}

/** Draw the field's altitude lines on the field minimap (P maps field x, z to the minimap's pixels). Returns the segments drawn. */
export function paintField(ctx, bf, ext, P) {
  if (!ctx || !bf || !bf.ground) return 0;
  const lines = linesFor(bf, ext);
  let n = 0;
  for (const L of lines) {
    ctx.strokeStyle = L.index ? INDEX_INK : INK;
    ctx.lineWidth = L.index ? 1.4 : 0.8;
    ctx.beginPath();
    for (const s of L.segs) { const a = P(s[0], s[1]), b = P(s[2], s[3]); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); n++; }
    ctx.stroke();
  }
  return n;
}

// ---- V1248_PLANE_CONTOURS — EVERY PLANE ITS OWN CONTOURS (Douglas-approved 2026-11-13, V1218_SOON_PLANE_CONTOURS) ----
// One pure deterministic height function per plane, read by both the map (at tile scale) and the Total War field
// (zoomed in at the battle's coordinates), so the ridge on the map is the ridge under the field. Flat-law planes
// (paved Bureau/Gilded halls, level Salt Shallows, silent Hush) have constant elevation and draw zero contour lines.
export const PLANE_TILE_SCALE = 0.25;   // 128x88 roguelike plane -> 32x22 leagues of broad/ridge relief
export const FLAT_PLANES = new Set(['bureau', 'gilded_approach', 'gilded_exchange', 'salt_shallows', 'void_hush']);
export const CAVERN_PLANES = new Set([
  'caverns', 'seal', 'under_chains', 'under_head', 'under_most',
  'marrow_1', 'marrow_2', 'marrow_3', 'ossuary_1', 'ossuary_2', 'ossuary_3',
]);
let PLANE_CONTOURS_ON = true;
export function setPlaneContours(on) { PLANE_CONTOURS_ON = !!on; return PLANE_CONTOURS_ON; }
export function planeContoursOn() { return PLANE_CONTOURS_ON; }
export function isFlatPlane(planeId) { return FLAT_PLANES.has(String(planeId || '')); }

const _geoCache = new Map();
/** Cached deterministic geodesy record for (runSeed, planeId, arcana, ox, oy). */
export function planeGeo(runSeed, planeId, arcana = 'verdure', ox = 0, oy = 0) {
  const pid = String(planeId || 'material');
  const arc = String(arcana || 'verdure');
  const key = `${runSeed | 0}|${pid}|${arc}|${ox | 0}|${oy | 0}`;
  let geo = _geoCache.get(key);
  if (geo) return geo;
  geo = GEODESY.geoFor(runSeed | 0, pid, arc, ox | 0, oy | 0);
  if (_geoCache.size >= 64) _geoCache.delete(_geoCache.keys().next().value);
  _geoCache.set(key, geo);
  return geo;
}

/** Smooth 3x3 rock-density sample on a plane's tile grid (0.33 floor .. 0.82 solid rock). */
function smoothWallH(tiles, x, y) {
  if (!tiles || !tiles.length) return 0.33;
  const h = tiles.length, w = tiles[0] ? tiles[0].length : 0;
  if (!w) return 0.33;
  const ix = Math.max(0, Math.min(w - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(h - 1, Math.floor(y)));
  let rock = 0, n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const row = tiles[iy + dy];
    if (!row) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const tx = ix + dx;
      if (tx < 0 || tx >= w) continue;
      n++;
      if (row[tx] === 1) rock++;
    }
  }
  return 0.33 + (n ? rock / n : 0) * 0.49;
}

/**
 * THE ONE HEIGHT FUNCTION PER PLANE, 0..1. Pure function of (runSeed, planeId, arcana, x, y) shaped by its family's
 * geodesy law (`GEODESY.heightAt`). Flat-law planes return constant 0.5 (zero relief -> zero contour lines).
 * Cavern-class planes optionally blend their smoothed tile relief when `opts.world` is supplied.
 */
export function heightOfPlane(planeId, x, y, opts = {}) {
  const pid = String(planeId || 'material');
  if (isFlatPlane(pid)) return 0.5;
  const scale = opts.scale != null ? +opts.scale : PLANE_TILE_SCALE;
  const geo = opts.geo || planeGeo(opts.runSeed | 0, pid, opts.arcana || 'verdure', opts.ox | 0, opts.oy | 0);
  const gH = GEODESY.heightAt(geo, x * scale, y * scale);
  if (opts.world && opts.world.tiles && CAVERN_PLANES.has(pid)) {
    const tH = smoothWallH(opts.world.tiles, x, y);
    return Math.max(0, Math.min(1, gH * 0.40 + tH * 0.60));
  }
  return gH;
}

/** Rectangular grid sampler: (nx+1) x (ny+1) samples over [x0, x1] x [y0, y1]. */
export function gridRect(f, nx, ny, x0, x1, y0, y1) {
  const v = new Float64Array((nx + 1) * (ny + 1));
  const W = nx + 1;
  for (let j = 0; j <= ny; j++) {
    const y = y0 + ((y1 - y0) * j) / ny;
    for (let i = 0; i <= nx; i++) v[j * W + i] = f(x0 + ((x1 - x0) * i) / nx, y);
  }
  return v;
}

/** Rectangular marching squares: segments [ax, ay, bx, by] crossing height h. */
export function segmentsRect(v, nx, ny, x0, x1, y0, y1, h) {
  const segs = [], dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, W = nx + 1;
  const lerp = (a, b, va, vb) => a + (b - a) * ((h - va) / ((vb - va) || 1e-9));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = v[j * W + i], b = v[j * W + i + 1], c = v[(j + 1) * W + i + 1], d = v[(j + 1) * W + i];
    const code = (a > h ? 8 : 0) | (b > h ? 4 : 0) | (c > h ? 2 : 0) | (d > h ? 1 : 0);
    if (code === 0 || code === 15) continue;
    const X = x0 + i * dx, Y = y0 + j * dy;
    const top = [lerp(X, X + dx, a, b), Y], right = [X + dx, lerp(Y, Y + dy, b, c)], bottom = [lerp(X, X + dx, d, c), Y + dy], left = [X, lerp(Y, Y + dy, a, d)];
    const P = { 1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]], 5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]],
      8: [[left, top]], 9: [[top, bottom]], 10: [[top, right], [left, bottom]], 11: [[top, right]], 12: [[left, right]], 13: [[bottom, right]], 14: [[left, bottom]] }[code];
    for (const [p, q] of P) segs.push([p[0], p[1], q[0], q[1]]);
  }
  return segs;
}

/** Plane-harmonized USGS / Fonstad surveyor ink pairs [minor, index]. */
export function inkForArcana(arcana) {
  switch (String(arcana || 'verdure')) {
    case 'ember':  return ['rgba(232,134,76,0.34)', 'rgba(255,168,104,0.64)'];
    case 'rime':
    case 'brine':  return ['rgba(156,214,242,0.34)', 'rgba(202,238,255,0.66)'];
    case 'umbra':
    case 'marrow': return ['rgba(178,146,214,0.32)', 'rgba(214,182,246,0.62)'];
    case 'aether':
    case 'gale':   return ['rgba(164,198,248,0.34)', 'rgba(208,228,255,0.64)'];
    case 'silt':
    case 'gilt':   return ['rgba(218,186,114,0.34)', 'rgba(244,214,142,0.64)'];
    default:       return ['rgba(204,158,96,0.36)', 'rgba(230,184,116,0.66)'];
  }
}

/** Cached surveyor contour lines for a March (over its geodesy in league coordinates). */
export function linesForMarch(march, runSeed = 1) {
  if (!PLANE_CONTOURS_ON || !march || !march.w || !march.h) return [];
  const pid = (march.geo && march.geo.planeId) || march.planeId || 'material';
  if (isFlatPlane(pid)) return [];
  const packed = (march.geo && march.geo.packed) || `${runSeed | 0}|${pid}|${march.depth | 0}`;
  const key = `m:${packed}:${march.w}x${march.h}`;
  if (march._contours && march._contours.key === key) return march._contours.lines;
  const geo = (march.geo && GEODESY.geoFromStored(march.geo))
    || planeGeo(runSeed | 0, pid, (march.geo && march.geo.arcana) || 'verdure');
  const nx = 52, ny = 32;
  const v = gridRect((x, y) => GEODESY.heightAt(geo, x, y), nx, ny, 0, march.w, 0, march.h);
  let min = Infinity, max = -Infinity;
  for (const h of v) { if (h < min) min = h; if (h > max) max = h; }
  const lines = levelsFor(min, max).map((L) => ({
    h: L.h, index: L.index, segs: segmentsRect(v, nx, ny, 0, march.w, 0, march.h, L.h),
  })).filter((L) => L.segs.length);
  march._contours = { key, lines, arcana: geo.arcana || 'verdure' };
  return lines;
}

/** Draw a March's altitude contour lines over seen land tiles (fog-of-war respected). Returns segments drawn. */
export function paintMarch(ctx, march, ox, oy, cell, runSeed = 1) {
  if (!PLANE_CONTOURS_ON || !ctx || !march || !march.seen || !(cell > 0)) return 0;
  const lines = linesForMarch(march, runSeed);
  if (!lines.length) return 0;
  const arcana = (march._contours && march._contours.arcana) || (march.geo && march.geo.arcana) || 'verdure';
  const [minorInk, indexInk] = inkForArcana(arcana);
  const w = march.w | 0, h = march.h | 0;
  let drawn = 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, w * cell, h * cell);
  ctx.clip();
  for (const L of lines) {
    ctx.strokeStyle = L.index ? indexInk : minorInk;
    ctx.lineWidth = L.index ? Math.max(1.25, cell * 0.11) : Math.max(0.7, cell * 0.06);
    ctx.beginPath();
    for (const s of L.segs) {
      const mx = Math.floor((s[0] + s[2]) * 0.5), my = Math.floor((s[1] + s[3]) * 0.5);
      if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
      if (!march.seen[my] || !march.seen[my][mx]) continue;
      if (march.tiles && march.tiles[my] && march.tiles[my][mx] === 'water') continue;
      ctx.moveTo(ox + s[0] * cell, oy + s[1] * cell);
      ctx.lineTo(ox + s[2] * cell, oy + s[3] * cell);
      drawn++;
    }
    ctx.stroke();
  }
  ctx.restore();
  return drawn;
}

/** Cached surveyor contour lines for a roguelike plane map (128x88 tiles). Flat-law planes return []. */
export function linesForPlane(world, planeDef, runSeed = 1) {
  if (!PLANE_CONTOURS_ON || !world || !planeDef || !planeDef.id) return [];
  const pid = planeDef.id;
  if (isFlatPlane(pid)) return [];
  const W = (world.tiles && world.tiles[0] && world.tiles[0].length) || 128;
  const H = (world.tiles && world.tiles.length) || 88;
  const key = `p:${runSeed | 0}:${pid}:${W}x${H}`;
  if (world._contours && world._contours.key === key) return world._contours.lines;
  const geo = planeGeo(runSeed | 0, pid, planeDef.arcana || 'verdure');
  const nx = 64, ny = 44;
  const opts = { runSeed: runSeed | 0, arcana: planeDef.arcana || 'verdure', geo, world: CAVERN_PLANES.has(pid) ? world : null, scale: PLANE_TILE_SCALE };
  const v = gridRect((x, y) => heightOfPlane(pid, x, y, opts), nx, ny, 0, W, 0, H);
  let min = Infinity, max = -Infinity;
  for (const h of v) { if (h < min) min = h; if (h > max) max = h; }
  const lines = levelsFor(min, max).map((L) => ({
    h: L.h, index: L.index, segs: segmentsRect(v, nx, ny, 0, W, 0, H, L.h),
  })).filter((L) => L.segs.length);
  world._contours = { key, lines, arcana: planeDef.arcana || 'verdure' };
  return lines;
}

/** Draw a plane's altitude contour lines inside the visible tile rectangle `view` ({ sx, sy, ex, ey }). Returns segments drawn. */
export function paintPlane(ctx, world, planeDef, runSeed, ox, oy, cell, view) {
  if (!PLANE_CONTOURS_ON || !ctx || !world || !planeDef || !(cell > 0)) return 0;
  const lines = linesForPlane(world, planeDef, runSeed);
  if (!lines.length) return 0;
  const [minorInk, indexInk] = inkForArcana(planeDef.arcana || 'verdure');
  const sx = view ? (view.sx - 1) : -1e9, sy = view ? (view.sy - 1) : -1e9;
  const ex = view ? (view.ex + 1) : 1e9, ey = view ? (view.ey + 1) : 1e9;
  let drawn = 0;
  ctx.save();
  for (const L of lines) {
    ctx.strokeStyle = L.index ? indexInk : minorInk;
    ctx.lineWidth = L.index ? Math.max(1.3, cell * 0.065) : Math.max(0.75, cell * 0.036);
    ctx.beginPath();
    for (const s of L.segs) {
      if ((s[0] < sx && s[2] < sx) || (s[0] > ex && s[2] > ex)) continue;
      if ((s[1] < sy && s[3] < sy) || (s[1] > ey && s[3] > ey)) continue;
      ctx.moveTo(ox + s[0] * cell, oy + s[1] * cell);
      ctx.lineTo(ox + s[2] * cell, oy + s[3] * cell);
      drawn++;
    }
    ctx.stroke();
  }
  ctx.restore();
  return drawn;
}

export function selfCheck() {
  const p = [];
  const ext = { x: 24, z: 30 };
  const flat = { g: { relief: 1 }, ground: { at: () => ({ h: 0.4 }) } };
  if (linesFor(flat, ext).length) p.push('a flat field must have no lines');
  const hill = { g: { relief: 1 }, ground: { at: (x, z) => ({ h: Math.max(0, 3 - Math.hypot(x, z) / 6) }) } };
  const L = linesFor(hill, ext);
  if (L.length < 4 || L.length > 14) p.push(`a cone should give a handful of rings (${L.length})`);
  if (!L.some((x) => x.index) && L.length >= 5) p.push('no index line among the rings');
  for (const x of L) for (const s of x.segs) if (Math.abs(s[0]) > ext.x + 1e-6 || Math.abs(s[1]) > ext.z + 1e-6) { p.push('a segment left the field'); break; }
  const ring = L[Math.floor(L.length / 2)];
  if (ring) { const r = ring.segs.map((s) => Math.hypot(s[0], s[1])); const want = (3 - ring.h) * 6; if (r.some((x) => Math.abs(x - want) > 1.5)) p.push('a cone\'s contour is not a ring at its height'); }
  const ramp = { g: { relief: 1 }, ground: { at: (x, z) => ({ h: (z + 30) / 20 }) } };
  const rl = linesFor(ramp, ext);
  if (!rl.length || rl.some((x) => x.segs.some((s) => Math.abs(s[1] - s[3]) > 1e-6))) p.push('a plain ramp should give straight level lines');
  // V1248_PLANE_CONTOURS checks: flat-law = none; deterministic revisit = identical; relief plane = real bands
  const dummyW = () => ({ tiles: Array.from({ length: 88 }, () => new Array(128).fill(0)) });
  if (linesForPlane(dummyW(), { id: 'bureau', arcana: 'aether' }, 77).length !== 0) p.push('flat-law bureau drew contours');
  if (linesForPlane(dummyW(), { id: 'salt_shallows', arcana: 'rime' }, 77).length !== 0) p.push('flat-law salt_shallows drew contours');
  const fire1 = linesForPlane(dummyW(), { id: 'fire', arcana: 'ember' }, 77);
  const fire2 = linesForPlane(dummyW(), { id: 'fire', arcana: 'ember' }, 77);
  if (!fire1.length || JSON.stringify(fire1) !== JSON.stringify(fire2)) p.push('fire plane contours missing or non-deterministic across visits');
  return p;
}
