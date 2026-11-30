// ============================================================================
// FIELDRELIEF - V1223_RELIEF_GROUND (Riders 12.23, Claude Opus 5.5). THE GROUND IN 3D, AND WHAT IT IS MADE OF.
//
// Douglas, 2026-11-14: "we have our contours but the GROUND in total war isn't curved like the contours are supposed to be, where's our
// actual HILLYNESS of the battle map? ... im not seeing it in 3D on the battle space which is critical"; "you're going to need to think
// about the rockyness or not of steep mountains and hills, the geologics (and their planar exotic analogues)".
// MEASURED (read in game.js): paintFieldRaster drew the ground as FLAT screen bands of tile art from the horizon down; only the vector
// wire followed the heights. The hills were in the physics (slopes.js), the units stood at their heights, the minimap drew the contours
// (contours.js) - and the ground itself was painted flat.
// NOW: the field's one height function (bf.ground.at x bf.g.relief - what the fight, the slopes and the contours read) drawn as a MESH,
// far to near so a nearer hill hides the ground behind it, each quad lit by its own slope against the sun, and COLOURED BY GEOLOGY:
// a gentle slope wears the plane's ground, a steep one its ROCK (blended in by the grade), high ground its SCREE and then its PEAK, each
// plane its own (GEOLOGY, by arcana): granite and grass on the Steppe, basalt and cinder on the Ember, ice rock under snow on the Rime,
// slate on the Umbra, crystal on the aether, salt crust in the Brine, loess and sandstone in the Silt, bone in the Marrow, brass ore on
// the Gilt, wind-cut stone on the Gale. A FLAT field (range under contours.MIN_RANGE) paints nothing here: the old bands, exactly.
// ============================================================================
import { MIN_RANGE } from './contours.js';
import * as BATTLEOPT from './battleopt.js';   // V1244_RELIEF_FAST

export const MARK = 'V1223_RELIEF_GROUND';
let ON = true;
export function setRelief(v) { ON = !!v; return ON; }

/** Each arcana's geology: the ground a gentle slope wears, the rock of a steep one, the scree of high ground, the peak. */
export const GEOLOGY = Object.freeze({
  verdure: { ground: '#3f5a2e', rock: '#6b6658', scree: '#8a8478', peak: '#a8a49a', says: 'grass over granite' },
  ember:   { ground: '#4a2a1c', rock: '#2a2224', scree: '#5a3a2a', peak: '#8a4a30', says: 'scorched earth over basalt, cinder on the heights' },
  rime:    { ground: '#6f8597', rock: '#4a5a6e', scree: '#9fb4c6', peak: '#eef4fa', says: 'frost tundra over ice rock, snow on the heights' },
  umbra:   { ground: '#2c2a3a', rock: '#1e1c28', scree: '#3a3648', peak: '#5a5070', says: 'dark loam over slate' },
  aether:  { ground: '#2a3a5a', rock: '#5a6ab0', scree: '#8090d0', peak: '#c0c8ff', says: 'blue turf over crystal, crystal spires' },
  brine:   { ground: '#5a6a5a', rock: '#7a7a6a', scree: '#b8b4a4', peak: '#e8e4d8', says: 'salt marsh over salt crust' },
  silt:    { ground: '#8a7a58', rock: '#9a7a50', scree: '#b09a70', peak: '#c8b490', says: 'loess over sandstone' },
  gale:    { ground: '#6a7a6a', rock: '#8a8270', scree: '#a8a090', peak: '#c8c4b0', says: 'wind-bent grass over wind-cut stone' },
  marrow:  { ground: '#6a5a4a', rock: '#c8c0b0', scree: '#d8d0c0', peak: '#f0ece0', says: 'dun soil over bone' },
  gilt:    { ground: '#6a5a2a', rock: '#b8902a', scree: '#c8a040', peak: '#e8c860', says: 'ochre soil over brass ore' },
});
export function geologyOf(arcana) { return GEOLOGY[arcana] || GEOLOGY.verdure; }

export const ROCK_SLOPE = [0.18, 0.45];   // the grade (height per field unit, relief scaled) where the ground turns to rock, from - to
export const SUN = Object.freeze([-0.45, 0.8, 0.4]);
// V1224_STEEP - on steep ground a hillside keeps its turf: rock from a 29-degree grade to a 45-degree one; scree and the peak by
// ABSOLUTE height (the share of the relief's whole range, so a low hill is never snow-capped because it is the field's highest)
export const ROCK_SLOPE_STEEP = [0.55, 1.0], SCREE_AT_STEEP = [0.42, 0.6], PEAK_AT_STEEP = [0.62, 0.8];
const NZ = 48, NX = 48, FAR = 85;   // V1224_FEET - 34 x 36 until 12.24: a finer mesh conforms closer to the true ground (the harness prints the gap)
export const ART_ALPHA = 0.3;   // V1223_RELIEF_ART - the tile art over the lit colour (the flat bands washed at 0.20-0.34)

const hex = (h) => { const v = parseInt(String(h).slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const _geoRGB = new WeakMap();   // V1244_RELIEF_FAST - pre-parsed geology RGB triples
function geoRGB(geo) {
  let r = _geoRGB.get(geo);
  if (!r) { r = { g: hex(geo.ground), r: hex(geo.rock), s: hex(geo.scree), p: hex(geo.peak) }; _geoRGB.set(geo, r); }
  return r;
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The colour of the ground at a grade and a height share (0 low .. 1 the field's highest), lit by `light`. */
export function groundColour(geo, grade, hk, light, steep) {
  const G = geoRGB(geo);
  const rockAt = steep ? ROCK_SLOPE_STEEP : ROCK_SLOPE, screeAt = steep ? SCREE_AT_STEEP : [0.72, 0.9], peakAt = steep ? PEAK_AT_STEEP : [0.9, 1.0];
  const kr = smooth(rockAt[0], rockAt[1], grade);
  const ks = smooth(screeAt[0], screeAt[1], hk) * 0.7;
  const kp = smooth(peakAt[0], peakAt[1], hk);
  let r0 = G.g[0] + (G.r[0] - G.g[0]) * kr, g0 = G.g[1] + (G.r[1] - G.g[1]) * kr, b0 = G.g[2] + (G.r[2] - G.g[2]) * kr;
  r0 += (G.s[0] - r0) * ks; g0 += (G.s[1] - g0) * ks; b0 += (G.s[2] - b0) * ks;
  r0 += (G.p[0] - r0) * kp; g0 += (G.p[1] - g0) * kp; b0 += (G.p[2] - b0) * kp;
  return [
    Math.max(0, Math.min(255, Math.round(r0 * light))),
    Math.max(0, Math.min(255, Math.round(g0 * light))),
    Math.max(0, Math.min(255, Math.round(b0 * light))),
  ];
}

/**
 * Paint the ground as a lit, height-projected mesh. project(x, y, z, cam, W, H) is battlefield.project. Returns the quads drawn - 0 on a
 * flat field (and then the caller paints its bands as before).
 */
export function paintRelief(ctx, ox, oy, w, h, bf, cam, project, cols, rows, arcana, art) {   // V1223_RELIEF_ART - art: { floor, rock } tile images, worn by the mesh
  if (!ON || !ctx || !bf || !bf.ground || typeof bf.ground.at !== 'function' || !cam) return 0;
  const R = (bf.g && bf.g.relief) || 1;
  const H = (x, z) => { let c = null; try { c = bf.ground.at(x, z); } catch (_) { c = null; } return ((c && c.h) || 0) * R; };
  const cellW = w / cols, cellH = h / rows;
  const halfViewTan = (w / 2) / ((h * 0.78 * Math.max(0.35, cam.zoom || 1)) / 0.55);   // half the view's width over its focal length (battlefield.focalOf)
  const V = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= NZ; i++) {
    const t = i / NZ, dz = 1.5 + FAR * Math.pow(t, 1.6);
    // V1224_STEEP - the row must span the whole view at its distance. From a height the ground lies far below the eye, so the distance
    // to the row is the slant to the ground under its middle, not dz alone (seen in the tour: black wedges below a camera on a peak).
    const midX = cam.x + dz * Math.sin(cam.heading), midZ = cam.z + dz * Math.cos(cam.heading);
    const slant = Math.hypot(dz, (cam.h || 0) - H(midX, midZ));
    const span = Math.max(10 + dz * 1.1, slant * halfViewTan * 1.25);
    const row = []; row.dz = dz; row.span = span;   // V1224_FEET - kept for drawnHeight
    for (let j = 0; j <= NX; j++) {
      const ux = (j / NX - 0.5) * 2 * span;
      const x = cam.x + ux * Math.cos(cam.heading) + dz * Math.sin(cam.heading);
      const z = cam.z - ux * Math.sin(cam.heading) + dz * Math.cos(cam.heading);
      const y = H(x, z);
      if (y < lo) lo = y; if (y > hi) hi = y;
      const p = project(x, y, z, cam, w, h);
      row.push({ x, z, y, p: p ? { px: ox + p.sx + cellW * 0.5, py: oy + p.sy + cellH } : null });
    }
    V.push(row);
  }
  if (!(hi - lo >= MIN_RANGE)) { bf._reliefMesh = null; return 0; }   // a flat field: the old bands
  bf._reliefMesh = { V, x: cam.x, z: cam.z, heading: cam.heading };   // V1224_FEET - the surface as drawn, for the feet that stand on it
  const geo = geologyOf(arcana);
  const L = SUN, Ln = Math.hypot(L[0], L[1], L[2]);
  const opt = BATTLEOPT.optOn();
  const minX = ox - 4, maxX = ox + w + 4, minY = oy - 4, maxY = oy + h + 4;
  let n = 0, culled = 0;
  for (let i = NZ - 1; i >= 0; i--) {   // far to near: a nearer hill covers what is behind it
    for (let j = 0; j < NX; j++) {
      const a = V[i][j], b = V[i][j + 1], c = V[i + 1][j + 1], d = V[i + 1][j];
      if (!a.p || !b.p || !c.p || !d.p) continue;
      if (opt) {   // V1244_RELIEF_FAST - skip quads wholly outside the viewport
        const qxMax = Math.max(a.p.px, b.p.px, c.p.px, d.p.px);
        const qxMin = Math.min(a.p.px, b.p.px, c.p.px, d.p.px);
        const qyMax = Math.max(a.p.py, b.p.py, c.p.py, d.p.py);
        const qyMin = Math.min(a.p.py, b.p.py, c.p.py, d.p.py);
        if (qxMax < minX || qxMin > maxX || qyMax < minY || qyMin > maxY) { culled++; continue; }
      }
      const sx = Math.hypot(b.x - a.x, b.z - a.z) || 1, sz = Math.hypot(d.x - a.x, d.z - a.z) || 1;
      const gx = ((b.y - a.y) + (c.y - d.y)) / (2 * sx), gz = ((d.y - a.y) + (c.y - b.y)) / (2 * sz);
      const nx = -gx, ny = 1, nz = -gz, nl = Math.hypot(nx, ny, nz);
      const lam = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / (nl * Ln));
      const fog = Math.min(0.45, (i / NZ) * 0.5);
      const steep = !!bf.ground.steep;
      const hk = steep ? ((a.y + b.y + c.y + d.y) / 4) / R : (((a.y + b.y + c.y + d.y) / 4) - lo) / Math.max(1e-6, hi - lo);
      const grade = Math.hypot(gx, gz);
      const col = groundColour(geo, grade, hk, (0.42 + 0.78 * lam) * (1 - fog * 0.6), steep);
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.beginPath(); ctx.moveTo(a.p.px, a.p.py); ctx.lineTo(b.p.px, b.p.py); ctx.lineTo(c.p.px, c.p.py); ctx.lineTo(d.p.px, d.p.py); ctx.closePath(); ctx.fill();
      n++;
      // V1223_RELIEF_ART - the plane's tile art on the quad (rock art where the geology turns to rock), at the old wash's alpha.
      // The tile's unit square is mapped onto the quad's a-b and a-d edges; the far corner's small error is hidden by the wash.
      const tile = art && ((grade > (steep ? ROCK_SLOPE_STEEP[0] : ROCK_SLOPE[0]) || hk > (steep ? SCREE_AT_STEEP[0] : 0.72)) && art.rock && art.rock.width ? art.rock : (art.floor && art.floor.width ? art.floor : art.rock));
      const quadSpan = opt ? (Math.abs(b.p.px - a.p.px) + Math.abs(d.p.py - a.p.py)) : 99;   // V1245_RELIEF_TILE_LOD - skip washed tile transform on sub-10px horizon quads
      if (tile && tile.width && quadSpan >= 10) {
        ctx.save();
        ctx.globalAlpha = ART_ALPHA * (1 - fog);
        try {
          if (ctx.transform) { ctx.transform(b.p.px - a.p.px, b.p.py - a.p.py, d.p.px - a.p.px, d.p.py - a.p.py, a.p.px, a.p.py); ctx.drawImage(tile, 0, 0, 1, 1); }
          else {   // a canvas with no transform(): the tile over the quad's bounding box
            const x0 = Math.min(a.p.px, b.p.px, c.p.px, d.p.px), y0 = Math.min(a.p.py, b.p.py, c.p.py, d.p.py);
            ctx.drawImage(tile, x0, y0, Math.max(a.p.px, b.p.px, c.p.px, d.p.px) - x0, Math.max(a.p.py, b.p.py, c.p.py, d.p.py) - y0);
          }
        } catch (_) { /* a stub canvas */ }
        ctx.restore();
      }
    }
  }
  if (culled) BATTLEOPT.noteReliefCulled(culled);
  return n;
}

/**
 * V1224_FEET - THE HEIGHT OF THE GROUND AS DRAWN at (x, z): read off the mesh paintRelief last painted for this camera (along the two
 * mesh rows either side of the point, then between them - the polygon the eye sees). null where no mesh covers the point or the
 * camera has moved since; the caller then uses the true ground. Feet placed here are never sunk in the drawn hill nor floating over it.
 */
export function drawnHeight(bf, cam, x, z) {
  const M = bf && bf._reliefMesh;
  if (!ON || !M || !cam || M.x !== cam.x || M.z !== cam.z || M.heading !== cam.heading) return null;
  const dx = x - cam.x, dzWorld = z - cam.z, ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const across = dx * ch - dzWorld * sh, depth = dx * sh + dzWorld * ch;   // the point in the mesh's own frame: across the view, and into it
  const V = M.V;
  if (!(depth >= V[0].dz - 1e-6 && depth <= V[NZ].dz + 1e-6)) return null;
  let i = Math.min(NZ - 1, Math.floor(Math.pow((depth - 1.5) / FAR, 1 / 1.6) * NZ));
  while (i > 0 && V[i].dz > depth) i--;
  while (i < NZ - 1 && V[i + 1].dz < depth) i++;
  const alongRow = (row) => {
    let fj = (across / (2 * row.span) + 0.5) * NX;
    if (!(fj >= -1e-6 && fj <= NX + 1e-6)) return null;
    fj = Math.max(0, Math.min(NX, fj));   // a point on the mesh's own edge is on the mesh
    const j = Math.min(NX - 1, Math.floor(fj)), t = fj - j;
    return row[j].y * (1 - t) + row[j + 1].y * t;
  };
  const near = alongRow(V[i]), far = alongRow(V[i + 1]);
  const t = (depth - V[i].dz) / Math.max(1e-6, V[i + 1].dz - V[i].dz);
  if (near == null && far != null && t > 1 - 1e-6) return far;   // a point on a row's own edge lies outside the narrower row before it
  if (far == null && near != null && t < 1e-6) return near;
  if (near == null || far == null) return null;
  return near * (1 - t) + far * t;
}

export function selfCheck() {
  const p = [];
  const flat = { g: { relief: 1.7 }, ground: { at: () => ({ h: 0.4 }) } };
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const proj = (x, y, z, cam, W, H) => { const dz = z - cam.z; return dz <= 0.35 ? null : { sx: W / 2 + (x - cam.x) * 40 / dz, sy: H * 0.4 + (cam.h - y) * 40 / dz, depth: dz }; };
  const cam = { x: 0, z: -30, h: 6, heading: 0, pitch: 0.5 };
  if (paintRelief(ctx, 0, 0, 800, 400, flat, cam, proj, 100, 30, 'verdure') !== 0) p.push('a flat field was meshed');
  const hill = { g: { relief: 1.7 }, ground: { at: (x, z) => ({ h: 0.2 + 0.6 * Math.exp(-((x) ** 2 + (z + 5) ** 2) / 120) }) } };
  const nq = paintRelief(ctx, 0, 0, 800, 400, hill, cam, proj, 100, 30, 'rime');
  if (!(nq > 200)) p.push(`a hill drew ${nq} quads`);
  const g = geologyOf('rime');
  const flatC = groundColour(g, 0, 0.2, 1), steepC = groundColour(g, 0.6, 0.2, 1), peakC = groundColour(g, 0, 1, 1);
  if (flatC.join() !== hex(g.ground).join() || steepC.join() !== hex(g.rock).join() || peakC.join() !== hex(g.peak).join()) p.push('the geology does not turn to rock on a steep slope and to the peak on top');
  return p;
}
