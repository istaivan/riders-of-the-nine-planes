// ============================================================================
// BODYKIT - polyasset 1.39.0 (2026-11-16, Claude Opus 5.5). Creature bodies for a 2D/2.5D canvas game, BUILT from a recipe.
//
// Learned shipping Riders of the Nine Planes 12.29-12.31 (truebodies.js, wingrig.js, the card ramp), generalized so the next DPS game
// starts with a shelf of forms instead of a blank (polyasset/forms/recipes.json, `polyasset forms list`). A body here is not a mesh
// file: it is its CONSTRUCTION - a few hundred bytes of parts (blobs, tubes, heads, legs, wings, tails) that this module turns into a
// three.js group in the browser, posed in a rig's frames. One renderer draws it to a sprite like any GLB (monstermodels-style).
//
// THE CONVENTIONS (every recipe, every game; break one and the rider sits backwards or the wings are cut off):
//   unit space   feet at y 0, the head's top at y 1 (antlers, ears and crests may rise past it), the HEAD AT +z, the long axis z,
//                the saddle (a mount's back) at the origin's x/z and y ~0.68-0.79 - a rider seated at 0.74 of the mount's height sits it.
//                Riders 12.29 measured Aura's ten kit bodies facing FIVE ways in model space: never assume, turn every imported body to +z.
//   frames       fold (on the ground) | up middown down midup (the beat) | glide | stoop (the strike). A sprite frame 1.45 x the body's
//                height holds a raised wing (userData.frame); 1.0 cuts it off.
//   colour       a recipe's palette names SLOTS; 'card' tones come from the game's own card art (polyasset forms tones <image>: six
//                equal-count luminance bands, the darkest 3% (the outline) dropped). Lift by a measured GAIN (the renderer's light darkens
//                a card's colour; Riders measured 2.0 linear to bring a body's median luminance to its card's). MEASURE IN THE PAGE, never
//                from a downscaled screenshot.
//   grounded     folded wings must sit ABOVE the belly and the legs must show (Riders 12.30: wings hung below the belly read as a body
//                sunk in the turf). check() gates it.
//   licence      a recipe built here is the house's own work. An imported form with licence class 'verbatim' (no-derivatives) is never
//                built, recoloured or re-posed by this module: build() refuses it (see forms/FORMS.md, THE VERBATIM SILO).
// PURE: no imports; THREE is handed in. Textures only where a document exists (headless builds are untextured and measurable).
// ============================================================================
export const MARK = 'POLYASSET_BODYKIT';
export const VERSION = '1.41.0';   // V1235_TAIL_RIG - prehensile tails, and a man's head for the manticore
export const UNIT = Object.freeze({ head: '+z', feet: 0, top: 1, seat: 0.74, frame: 1.45, width: 2.2 });
export const FRAMES = Object.freeze(['fold', 'up', 'middown', 'down', 'midup', 'glide', 'stoop']);
/** Degrees. Shoulder: sweep (+ toward the tail), raise (+ lifts the tip), twist (about the arm); wrist: bend (+ lifts the hand), fold (+ back).
 *  talons: the leg pivot (+ tucks the feet back, - thrusts them forward). Measured on Riders' Roc: fold keeps the wings above the belly. */
export const POSES = Object.freeze({
  fold:    Object.freeze({ sweep: 84, raise: 16, twist: -62, bend: 0, fold: 20, talons: 0 }),
  up:      Object.freeze({ sweep: -4, raise: 40, twist: -6, bend: 16, fold: 0, talons: 55 }),
  middown: Object.freeze({ sweep: 0, raise: 16, twist: 8, bend: 6, fold: 0, talons: 55 }),
  down:    Object.freeze({ sweep: 6, raise: -26, twist: 10, bend: -14, fold: 4, talons: 55 }),
  midup:   Object.freeze({ sweep: 20, raise: 8, twist: -18, bend: -28, fold: 30, talons: 55 }),
  glide:   Object.freeze({ sweep: 4, raise: 7, twist: 0, bend: 3, fold: 0, talons: 55 }),
  stoop:   Object.freeze({ sweep: 56, raise: 22, twist: -30, bend: -10, fold: 26, talons: -75 }),
});
/** The frame a flying mark is in, from its wingbeat: beat in [-1, 1] (+ up), falling (the stroke's direction), glide/grab flags. */
export function frameOf({ lifted = true, beat = 0, falling = false, gliding = false, striking = false } = {}) {
  if (!lifted) return 'fold';
  if (striking) return 'stoop';
  if (gliding) return 'glide';
  if (beat > 0.62) return 'up';
  if (beat < -0.62) return 'down';
  return falling ? 'middown' : 'midup';
}

const rad = (d) => (d * Math.PI) / 180;
const hexRgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => rgbHex(hexRgb(a).map((v, i) => v + (hexRgb(b)[i] - v) * t));
/** Six card stops (darkest first, `polyasset forms tones`) as named tones. */
export function tonesOf(stops) {
  const s = stops && stops.length >= 6 ? stops : ['#202020', '#404040', '#606060', '#808080', '#a0a0a0', '#c0c0c0'];
  return { deep: s[0], dark: s[1], low: s[2], mid: s[3], high: s[4], light: s[5] };
}

// ---- primitives -------------------------------------------------------------------------------------------------------------------
function texCanvas(draw) {
  if (typeof document === 'undefined') return null;
  try { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); if (!x || !x.arc) return null; draw(x, 128); return c; } catch (_) { return null; }
}
function texOf(T, canvas, r) { const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(r, r); if (T.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = T.SRGBColorSpace; return t; }
/** Rows of overlapping scallops - feathers or scales. */
function scallopTex(T, dark, mid, light) {
  const c = texCanvas((x, n) => {
    x.fillStyle = mid; x.fillRect(0, 0, n, n);
    for (let r = -1; r < n / 11 + 1; r++) for (let q = -1; q < n / 16 + 1; q++) {
      const cx = q * 16 + (r % 2 ? 8 : 0), cy = r * 11, g = x.createLinearGradient(0, cy - 11, 0, cy + 10);
      g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 10, 11.5, 0, 0, Math.PI); x.fill();
      x.strokeStyle = dark; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, cy, 10, 11.5, 0, 0.15, Math.PI - 0.15); x.stroke();
    }
  });
  return c ? texOf(T, c, 3) : null;
}
/** Short strokes - fur or a coat. */
function furTex(T, dark, mid, light) {
  const c = texCanvas((x, n) => {
    x.fillStyle = mid; x.fillRect(0, 0, n, n);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    x.globalAlpha = 0.35; x.lineWidth = 1;
    for (let i = 0; i < 900; i++) { const px = rnd() * n, py = rnd() * n, l = 3 + rnd() * 5; x.strokeStyle = rnd() < 0.5 ? dark : light; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * 0.3, py + l); x.stroke(); }
  });
  return c ? texOf(T, c, 4) : null;
}
function mat(T, color, o = {}, gain = 2) {
  const m = new T.MeshStandardMaterial({ color: new T.Color(color), roughness: o.rough != null ? o.rough : 0.82, metalness: o.metal || 0.02, map: o.map || null });
  if (!o.glow) m.color.multiplyScalar(gain);
  if (o.glow) { m.emissive = new T.Color(color); m.emissiveIntensity = o.glow; }
  if (o.side) m.side = T.DoubleSide;
  if (o.alpha != null && o.alpha < 1) { m.transparent = true; m.opacity = o.alpha; m.depthWrite = false; }
  return m;
}
function blob(T, m, at, r, rot = [0, 0, 0], seg = [18, 12]) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, seg[0], seg[1]), m);
  mesh.position.set(at[0], at[1], at[2]); mesh.scale.set(r[0], r[1], r[2]); mesh.rotation.set(rot[0], rot[1], rot[2]);
  return mesh;
}
/** A tapered tube through points (radii per point; flat < 1 flattens it sideways). */
function tube(T, m, pts, radii, radial = 8, flat = 1) {
  const V = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
  const curve = V.length === 2 ? new T.LineCurve3(V[0], V[1]) : new T.CatmullRomCurve3(V);
  const N = Math.max(4, pts.length * 4), fr = curve.computeFrenetFrames(N, false), pos = [], idx = [];
  const rAt = (t) => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, f | 0), w = f - i; return radii[i] + (radii[i + 1] - radii[i]) * w; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, P = curve.getPointAt(t), r = rAt(t), n = fr.normals[i], b = fr.binormals[i];
    for (let j = 0; j < radial; j++) { const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * flat; pos.push(P.x + n.x * c + b.x * s, P.y + n.y * c + b.y * s, P.z + n.z * c + b.z * s); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) { const a = i * radial + j, b2 = i * radial + ((j + 1) % radial); idx.push(a, a + radial, b2, b2, a + radial, b2 + radial); }
  const e0 = curve.getPointAt(0), e1 = curve.getPointAt(1), c0 = pos.length / 3; pos.push(e0.x, e0.y, e0.z, e1.x, e1.y, e1.z);
  for (let j = 0; j < radial; j++) { idx.push(c0, (j + 1) % radial, j); idx.push(c0 + 1, N * radial + j, N * radial + ((j + 1) % radial)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, m);
}
/** One leaf (a feather, a scale, a fin ray): from `base` along `dir`. */
function leaf(T, m, base, dir, len, width, thick = 0.012) {
  const d = new T.Vector3(dir[0], dir[1] || 0, dir[2]).normalize(), mesh = new T.Mesh(new T.SphereGeometry(1, 8, 6), m);
  mesh.scale.set(width / 2, thick, len / 2); mesh.position.set(base[0] + d.x * len / 2, base[1] + d.y * len / 2, base[2] + d.z * len / 2);
  mesh.lookAt(mesh.position.x + d.x, mesh.position.y + d.y, mesh.position.z + d.z);
  return mesh;
}
/** A flat star-shaped sheet (membrane, fin): a centre and an outline in a plane ('xz' horizontal, 'yz' upright along the body). */
function sheet(T, m, centre, outline, plane = 'xz', at = [0, 0, 0]) {
  const P = (p) => (plane === 'yz' ? [at[0], at[1] + p[0], at[2] + p[1]] : [at[0] + p[0], at[1], at[2] + p[1]]);
  const pos = [...P(centre)]; for (const p of outline) pos.push(...P(p));
  const idx = []; for (let i = 1; i < outline.length; i++) idx.push(0, i, i + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, m);
}
const both = (f) => [f(1), f(-1)];
const add = (g, ...ms) => { for (const m of ms.flat()) if (m) g.add(m); return g; };
function pivotAt(T, name, at) { const p = new T.Group(); p.name = name; p.position.set(at[0], at[1], at[2]); const inner = new T.Group(); inner.position.set(-at[0], -at[1], -at[2]); p.add(inner); return { pivot: p, inner }; }

// ---- heads (at: the skull's centre; s: scale; facing +z) ---------------------------------------------------------------------------
const HEADS = {
  eagle(T, M, [x, y, z], s) {
    return [blob(T, M.head, [x, y, z], [0.085 * s, 0.085 * s, 0.11 * s]),
      ...both((d) => blob(T, M.headDark, [x + d * 0.05 * s, y + 0.035 * s, z + 0.035 * s], [0.032 * s, 0.018 * s, 0.05 * s], [0.25, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.eye, [x + d * 0.068 * s, y + 0.012 * s, z + 0.045 * s], [0.016 * s, 0.016 * s, 0.016 * s], [0, 0, 0], [8, 6])),
      tube(T, M.beak, [[x, y + 0.005 * s, z + 0.07 * s], [x, y + 0.002 * s, z + 0.145 * s], [x, y - 0.03 * s, z + 0.2 * s], [x, y - 0.075 * s, z + 0.205 * s]], [0.046 * s, 0.034 * s, 0.018 * s, 0.003], 8, 0.8),
      tube(T, M.beak, [[x, y - 0.03 * s, z + 0.07 * s], [x, y - 0.04 * s, z + 0.13 * s]], [0.03 * s, 0.008 * s], 6, 0.8)];
  },
  horse(T, M, [x, y, z], s) {   // a long skull and muzzle angled down; ears
    return [blob(T, M.coat, [x, y, z], [0.06 * s, 0.07 * s, 0.1 * s], [0.3, 0, 0]),
      tube(T, M.coat, [[x, y - 0.01 * s, z + 0.05 * s], [x, y - 0.06 * s, z + 0.15 * s], [x, y - 0.09 * s, z + 0.2 * s]], [0.055 * s, 0.045 * s, 0.035 * s], 8),
      ...both((d) => blob(T, M.eye, [x + d * 0.05 * s, y + 0.01 * s, z + 0.03 * s], [0.012 * s, 0.012 * s, 0.012 * s], [0, 0, 0], [8, 6])),
      ...both((d) => tube(T, M.coat, [[x + d * 0.035 * s, y + 0.06 * s, z - 0.03 * s], [x + d * 0.06 * s, y + 0.13 * s, z - 0.04 * s]], [0.022 * s, 0.003], 6, 0.5))];
  },
  canine(T, M, [x, y, z], s) {   // a wedge snout, pointed ears
    return [blob(T, M.coat, [x, y, z], [0.08 * s, 0.075 * s, 0.09 * s]),
      tube(T, M.coat, [[x, y - 0.015 * s, z + 0.06 * s], [x, y - 0.03 * s, z + 0.15 * s], [x, y - 0.035 * s, z + 0.19 * s]], [0.05 * s, 0.035 * s, 0.022 * s], 8),
      blob(T, M.claw, [x, y - 0.03 * s, z + 0.195 * s], [0.016 * s, 0.013 * s, 0.01 * s], [0, 0, 0], [6, 4]),
      ...both((d) => blob(T, M.eye, [x + d * 0.045 * s, y + 0.02 * s, z + 0.06 * s], [0.012 * s, 0.012 * s, 0.012 * s], [0, 0, 0], [8, 6])),
      ...both((d) => tube(T, M.coat, [[x + d * 0.045 * s, y + 0.05 * s, z], [x + d * 0.06 * s, y + 0.14 * s, z - 0.01 * s]], [0.03 * s, 0.003], 6, 0.45))];
  },
  feline(T, M, [x, y, z], s) {   // round skull, short muzzle, rounded ears
    return [blob(T, M.coat, [x, y, z], [0.085 * s, 0.08 * s, 0.085 * s]),
      blob(T, M.coat, [x, y - 0.025 * s, z + 0.07 * s], [0.045 * s, 0.035 * s, 0.04 * s]),
      ...both((d) => blob(T, M.eye, [x + d * 0.04 * s, y + 0.015 * s, z + 0.07 * s], [0.014 * s, 0.012 * s, 0.01 * s], [0, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.coat, [x + d * 0.055 * s, y + 0.07 * s, z - 0.01 * s], [0.025 * s, 0.03 * s, 0.012 * s], [0, 0, 0], [8, 6]))];
  },
  human(T, M, [x, y, z], s) {   // V1235_MAN_FACE - a man's face: oval skull, brow, nose, jaw, ears at the side. No muzzle.
    return [blob(T, M.head, [x, y, z], [0.078 * s, 0.095 * s, 0.08 * s]),
      blob(T, M.headDark, [x, y + 0.05 * s, z - 0.015 * s], [0.082 * s, 0.035 * s, 0.084 * s]),
      blob(T, M.head, [x, y - 0.015 * s, z + 0.055 * s], [0.016 * s, 0.028 * s, 0.018 * s]),
      blob(T, M.headDark, [x, y - 0.055 * s, z + 0.045 * s], [0.032 * s, 0.018 * s, 0.02 * s]),
      ...both((d) => blob(T, M.eye, [x + d * 0.028 * s, y + 0.015 * s, z + 0.062 * s], [0.011 * s, 0.009 * s, 0.008 * s], [0, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.head, [x + d * 0.078 * s, y + 0.005 * s, z], [0.012 * s, 0.02 * s, 0.008 * s], [0, 0, 0], [6, 4]))];
  },
  reptile(T, M, [x, y, z], s) {   // a long flat skull, jaw, brow ridges
    return [blob(T, M.coat, [x, y, z], [0.07 * s, 0.055 * s, 0.13 * s]),
      tube(T, M.coat, [[x, y - 0.01 * s, z + 0.08 * s], [x, y - 0.02 * s, z + 0.2 * s]], [0.05 * s, 0.03 * s], 8, 0.7),
      tube(T, M.coatDark, [[x, y - 0.045 * s, z + 0.02 * s], [x, y - 0.055 * s, z + 0.18 * s]], [0.04 * s, 0.02 * s], 6, 0.6),
      ...both((d) => blob(T, M.headDark, [x + d * 0.045 * s, y + 0.04 * s, z + 0.04 * s], [0.025 * s, 0.015 * s, 0.05 * s], [0, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.eye, [x + d * 0.055 * s, y + 0.02 * s, z + 0.05 * s], [0.012 * s, 0.012 * s, 0.012 * s], [0, 0, 0], [8, 6]))];
  },
  bat(T, M, [x, y, z], s) {   // a short snout and great ears up to the top
    return [blob(T, M.coat, [x, y, z], [0.1 * s, 0.095 * s, 0.11 * s]),
      tube(T, M.coat, [[x, y - 0.01 * s, z + 0.06 * s], [x, y - 0.03 * s, z + 0.14 * s], [x, y - 0.05 * s, z + 0.18 * s]], [0.06 * s, 0.04 * s, 0.025 * s], 8),
      ...both((d) => blob(T, M.eye, [x + d * 0.06 * s, y + 0.025 * s, z + 0.07 * s], [0.017 * s, 0.017 * s, 0.017 * s], [0, 0, 0], [8, 6])),
      ...both((d) => tube(T, M.coat, [[x + d * 0.05 * s, y + 0.06 * s, z - 0.02 * s], [x + d * 0.085 * s, y + 0.16 * s, z - 0.03 * s], [x + d * 0.11 * s, y + 0.26 * s, z - 0.05 * s]], [0.05 * s, 0.035 * s, 0.004], 8, 0.45))];
  },
  // POLYASSET 1.40 HEADS
  bear(T, M, [x, y, z], s) {   // a broad round skull, a short blunt muzzle, small round ears
    return [blob(T, M.coat, [x, y, z], [0.1 * s, 0.09 * s, 0.1 * s]),
      tube(T, M.coat, [[x, y - 0.02 * s, z + 0.06 * s], [x, y - 0.035 * s, z + 0.14 * s]], [0.055 * s, 0.04 * s], 8),
      blob(T, M.claw, [x, y - 0.03 * s, z + 0.15 * s], [0.02 * s, 0.016 * s, 0.012 * s], [0, 0, 0], [6, 4]),
      ...both((d) => blob(T, M.eye, [x + d * 0.05 * s, y + 0.02 * s, z + 0.07 * s], [0.012 * s, 0.012 * s, 0.012 * s], [0, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.coat, [x + d * 0.07 * s, y + 0.08 * s, z - 0.01 * s], [0.03 * s, 0.03 * s, 0.015 * s], [0, 0, 0], [8, 6]))];
  },
  owl(T, M, [x, y, z], s) {   // a round head with a flat facial disc, great eyes, a short hooked beak, ear tufts
    return [blob(T, M.head, [x, y, z], [0.11 * s, 0.1 * s, 0.1 * s]),
      blob(T, M.featherLight, [x, y, z + 0.06 * s], [0.095 * s, 0.085 * s, 0.035 * s]),
      ...both((d) => blob(T, M.eye, [x + d * 0.04 * s, y + 0.015 * s, z + 0.095 * s], [0.026 * s, 0.026 * s, 0.012 * s], [0, 0, 0], [10, 6])),
      tube(T, M.beak, [[x, y - 0.01 * s, z + 0.095 * s], [x, y - 0.035 * s, z + 0.12 * s], [x, y - 0.05 * s, z + 0.115 * s]], [0.016 * s, 0.01 * s, 0.002], 6, 0.8),
      ...both((d) => tube(T, M.headDark, [[x + d * 0.06 * s, y + 0.08 * s, z], [x + d * 0.08 * s, y + 0.15 * s, z - 0.02 * s]], [0.02 * s, 0.003], 6, 0.5))];
  },
  pig(T, M, [x, y, z], s) {   // a long head ending in a flat snout disc, flop ears
    return [blob(T, M.coat, [x, y, z], [0.08 * s, 0.08 * s, 0.11 * s]),
      tube(T, M.coat, [[x, y - 0.02 * s, z + 0.07 * s], [x, y - 0.03 * s, z + 0.15 * s]], [0.05 * s, 0.045 * s], 8),
      blob(T, M.coatDark, [x, y - 0.03 * s, z + 0.155 * s], [0.045 * s, 0.035 * s, 0.01 * s], [0, 0, 0], [10, 6]),
      ...both((d) => blob(T, M.eye, [x + d * 0.045 * s, y + 0.025 * s, z + 0.06 * s], [0.01 * s, 0.01 * s, 0.01 * s], [0, 0, 0], [8, 6])),
      ...both((d) => blob(T, M.coat, [x + d * 0.06 * s, y + 0.05 * s, z + 0.02 * s], [0.035 * s, 0.012 * s, 0.045 * s], [0.6, 0, d * 0.4], [8, 6]))];
  },
  frog(T, M, [x, y, z], s) {   // a wide flat head, eyes high on top, a long mouth line
    return [blob(T, M.coat, [x, y, z], [0.14 * s, 0.07 * s, 0.11 * s]),
      ...both((d) => blob(T, M.eye, [x + d * 0.08 * s, y + 0.06 * s, z + 0.03 * s], [0.03 * s, 0.03 * s, 0.03 * s], [0, 0, 0], [10, 6])),
      tube(T, M.coatDark, [[x - 0.12 * s, y - 0.02 * s, z + 0.03 * s], [x, y - 0.025 * s, z + 0.1 * s], [x + 0.12 * s, y - 0.02 * s, z + 0.03 * s]], [0.006, 0.006, 0.006], 5)];
  },
  penguin(T, M, [x, y, z], s) {   // round head, a short straight beak
    return [blob(T, M.headDark, [x, y, z], [0.09 * s, 0.09 * s, 0.095 * s]),
      tube(T, M.beak, [[x, y - 0.01 * s, z + 0.08 * s], [x, y - 0.025 * s, z + 0.17 * s]], [0.025 * s, 0.004], 6, 0.8),
      ...both((d) => blob(T, M.eye, [x + d * 0.05 * s, y + 0.02 * s, z + 0.06 * s], [0.012 * s, 0.012 * s, 0.012 * s], [0, 0, 0], [8, 6]))];
  },
};

// ---- legs (a pair, mirrored from the +x side; optional pivot 'talons' so the rig can tuck or thrust them) -------------------------
function legPair(T, M, type, hip, foot, s, mm) {
  const [fx, fy, fz] = foot, out = [];
  if (type === 'eagle') {
    out.push(tube(T, M.leg, [hip, [fx, (hip[1] + fy) / 2, (hip[2] + fz) / 2 + 0.01], [fx, fy + 0.03, fz]], [0.034 * s, 0.028 * s, 0.024 * s], 7));
    for (const a of [-0.38, 0, 0.38]) {
      const tx = fx + Math.sin(a) * 0.075 * s, tz = fz + Math.cos(a) * 0.075 * s;
      out.push(tube(T, M.leg, [[fx, fy + 0.022, fz], [tx, fy + 0.014, tz]], [0.018 * s, 0.012 * s], 6));
      out.push(tube(T, M.claw, [[tx, fy + 0.014, tz], [tx + Math.sin(a) * 0.02, fy + 0.012, tz + 0.025 * s], [tx + Math.sin(a) * 0.024, fy, tz + 0.03 * s]], [0.011 * s, 0.007 * s, 0.001], 5));
    }
    out.push(tube(T, M.claw, [[fx, fy + 0.02, fz], [fx, fy + 0.008, fz - 0.06 * s], [fx, fy, fz - 0.07 * s]], [0.012 * s, 0.006, 0.001], 5));
  } else if (type === 'hoof') {
    out.push(tube(T, mm || M.coat, [hip, [fx, hip[1] * 0.55, (hip[2] + fz) / 2 - 0.02], [fx, fy + 0.05, fz]], [0.045 * s, 0.026 * s, 0.02 * s], 7));
    out.push(tube(T, M.hoof, [[fx, fy + 0.05, fz], [fx, fy, fz + 0.012]], [0.022 * s, 0.026 * s], 7));
  } else if (type === 'paw') {
    out.push(tube(T, mm || M.coat, [hip, [fx, hip[1] * 0.5, fz - 0.05], [fx, fy + 0.04, fz]], [0.06 * s, 0.032 * s, 0.03 * s], 7));
    out.push(blob(T, mm || M.coat, [fx, fy + 0.025, fz + 0.025], [0.04 * s, 0.026 * s, 0.05 * s], [0, 0, 0], [10, 6]));
  } else if (type === 'insect') {   // a jointed leg splayed out and down
    const knee = [hip[0] + (fx - hip[0]) * 0.7, hip[1] + 0.12 * s, (hip[2] + fz) / 2];
    out.push(tube(T, M.leg, [hip, knee, foot], [0.02 * s, 0.014 * s, 0.006 * s], 6));
  } else if (type === 'heavy') {   // POLYASSET 1.40: a column of a leg on a broad flat foot (elephant, cow, bear)
    out.push(tube(T, mm || M.coat, [hip, [fx, hip[1] * 0.5, (hip[2] + fz) / 2], [fx, fy + 0.04, fz]], [0.075 * s, 0.06 * s, 0.055 * s], 8));
    out.push(blob(T, M.hoof, [fx, fy + 0.02, fz + 0.01], [0.06 * s, 0.025 * s, 0.065 * s], [0, 0, 0], [10, 6]));
  } else if (type === 'stub') {   // a penguin's short leg and a flat foot
    out.push(tube(T, M.leg, [hip, [fx, fy + 0.02, fz]], [0.03 * s, 0.025 * s], 6));
    out.push(blob(T, M.leg, [fx, fy + 0.012, fz + 0.04], [0.035 * s, 0.012, 0.06 * s], [0, 0, 0], [8, 4]));
  }
  return out;
}

// ---- wings: shoulder -> sweep -> raise -> twist -> arm; wrist -> hand (named, so a clone poses its own) ----------------------------
function wing(T, M, side, at, type, S) {
  const root = new T.Group(); root.name = `wing:${side}`; root.position.set(side * at[0], at[1], at[2]);
  const raise = new T.Group(); raise.name = `raise:${side}`; root.add(raise);
  const twist = new T.Group(); twist.name = `twist:${side}`; raise.add(twist);
  const arm = 0.36 * S, hand = 0.24 * S;
  const wrist = new T.Group(); wrist.name = `wrist:${side}`; wrist.position.set(side * arm, 0, 0); twist.add(wrist);
  if (type === 'membrane') {
    add(twist, tube(T, M.bone, [[0, 0, 0], [side * arm * 0.5, 0.01, 0.01], [side * arm, 0, 0]], [0.03 * S, 0.022 * S, 0.016 * S], 6));
    add(twist, sheet(T, M.membrane, [side * arm * 0.45, -0.16 * S], [[0, 0.02], [side * arm * 0.5, 0.015], [side * arm, 0], [side * arm * 0.92, -0.26 * S], [side * arm * 0.55, -0.27 * S], [side * arm * 0.2, -0.36 * S], [0, -0.32 * S], [0, 0.02]]));
    const tips = [[0.62, 0.05], [0.58, -0.16], [0.46, -0.32], [0.26, -0.4]].map(([x, z]) => [side * x * S, z * S]), outline = [[0, 0.01]];
    tips.forEach((tp, i) => {
      add(wrist, tube(T, M.bone, [[0, 0, 0], [tp[0] * 0.5, 0.005, tp[1] * 0.5 + 0.01], [tp[0], 0, tp[1]]], [0.014 * S, 0.009 * S, 0.004 * S], 5));
      const nx = i + 1 < tips.length ? tips[i + 1] : [side * 0.02 * S, -0.3 * S];
      outline.push(tp, [(tp[0] + nx[0]) / 2 * 0.86, (tp[1] + nx[1]) / 2 * 0.86]);
    });
    outline.push([0, -0.28 * S], [0, 0.01]);
    add(wrist, sheet(T, M.membrane, [side * 0.12 * S, -0.1 * S], outline));
    if (M.rim) for (const tp of tips) add(wrist, blob(T, M.rim, [tp[0], 0, tp[1]], [0.012 * S, 0.012 * S, 0.012 * S], [0, 0, 0], [6, 4]));
  } else if (type === 'flipper') {   // a penguin's: one stiff paddle
    add(twist, blob(T, M.featherDark, [side * arm * 0.5, 0, -0.03 * S], [arm * 0.55, 0.012 * S, 0.07 * S], [0, 0, 0], [12, 6]));
  } else {   // feather: coverts on the arm, secondaries falling back, primaries fanning from the hand (the fingered tip)
    add(twist, tube(T, M.wingLight, [[0, 0, 0.01], [side * arm * 0.55, 0.012, 0.02], [side * arm, 0, 0]], [0.05 * S, 0.034 * S, 0.026 * S], 8, 0.7));
    for (let i = 0; i < 3; i++) add(twist, blob(T, M.wingLight, [side * arm * (0.22 + 0.3 * i), 0.006, -0.07 * S], [arm * 0.24, 0.02 * S, 0.085 * S], [0, 0, 0], [10, 6]));
    for (let i = 0; i < 8; i++) { const f = i / 7, a = rad(6 + 10 * f); add(twist, leaf(T, i % 2 ? M.wingDark : M.wing, [side * arm * (0.05 + 0.93 * f), -0.004 * i, -0.02 * S], [side * Math.sin(a), 0, -Math.cos(a)], (0.27 + 0.05 * f) * S, 0.075 * S)); }
    add(wrist, tube(T, M.wingLight, [[0, 0, 0], [side * hand * 0.6, 0.004, 0.006], [side * hand, 0, 0]], [0.026 * S, 0.018 * S, 0.01 * S], 6, 0.7));
    add(wrist, blob(T, M.wingLight, [side * hand * 0.45, 0.006, -0.05 * S], [hand * 0.55, 0.018 * S, 0.07 * S], [0, 0, 0], [10, 6]));
    for (let j = 0; j < 8; j++) { const f = j / 7, a = rad(-78 + 78 * f); add(wrist, leaf(T, j % 2 ? M.wingDark : M.wing, [side * hand * (0.15 + 0.85 * f), 0.004 * j, -0.01 * S], [side * Math.cos(a), 0, Math.sin(a)], (0.31 + 0.23 * f) * S, 0.07 * S)); }
  }
  return root;
}

// V1235_TAIL_RIG - a prehensile tail: named joints tail:root, tail:0..n-1, tail:tip. Unit space as the rest of the kit
// (feet y 0, head at +z). The chain is built along its own -z and aimed by dir. curl + lifts the tip; lash + swings it
// toward the body's +x. Measured 2026-11-16 (probe_tailkit): a drake's rest tip sits at y 0.22, z -1.77; a snap carries
// it over the back. Douglas, 2026-11-17: the manticore's spikes leave from a man's-faced lion, and the drakes' and wyrms'
// tails are what slap and sweep.
const lerp = (a, b, f) => a + (b - a) * f;
export function buildTail(T, mat, p, tipMat) {
  const segs = Math.max(3, p.segs | 0 || 8), len = p.len || 0.8, segL = len / segs;
  const radii = p.radii || [0.06, 0.012];
  const root = new T.Group(); root.name = 'tail:root';
  root.position.set(p.root[0], p.root[1], p.root[2]);
  const aim = new T.Vector3(...(p.dir || [0, 0, -1]));
  if (aim.lengthSq() < 1e-8) aim.set(0, 0, -1);
  root.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), aim.normalize());
  root.userData.tail = { segs, segL, droop: p.droop != null ? p.droop : 6 };
  let host = root;
  for (let i = 0; i < segs; i++) {
    const j = new T.Group(); j.name = 'tail:' + i;
    if (i) j.position.set(0, 0, -segL);
    host.add(j);
    const r0 = lerp(radii[0], radii[1], i / segs), r1 = lerp(radii[0], radii[1], (i + 1) / segs);
    const geo = new T.CylinderGeometry(r1, r0, segL * 1.1, 8, 1);
    geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -segL / 2);
    j.add(new T.Mesh(geo, mat));
    host = j;
  }
  const end = new T.Group(); end.name = 'tail:tip'; end.position.set(0, 0, -segL); host.add(end);
  const tm = tipMat || mat, r = radii[1];
  const cone = (len2, rr, rx, ry) => { const cg = new T.ConeGeometry(rr, len2, 6); cg.rotateX(-Math.PI / 2); cg.translate(0, 0, -len2 / 2);
    const m = new T.Mesh(cg, tm); m.rotation.set(rad(rx), rad(ry), 0); return m; };
  if (p.tip === 'spikes') { const n = p.tipN || 6; for (let i = 0; i < n; i++) { const a = (360 * i) / n; end.add(cone(len * 0.09, r * 1.6, 35 * Math.cos(rad(a)), 35 * Math.sin(rad(a)))); } }
  else if (p.tip === 'sting') end.add(cone(len * 0.14, r * 2.4, -25, 0));
  else if (p.tip === 'club') { const m = new T.Mesh(new T.SphereGeometry(r * 4, 10, 8), tm); m.position.set(0, 0, -r * 2); end.add(m); }
  else if (p.tip === 'spade') { const m = cone(len * 0.12, r * 4, 0, 0); m.scale.set(1, 0.25, 1); end.add(m); }
  else if (p.tip === 'fin') { const m = cone(len * 0.16, r * 5, 0, 0); m.scale.set(0.2, 1, 1); end.add(m); }
  return root;
}
export const TAIL_POSES = Object.freeze({
  rest:  Object.freeze({ curl: -18, lash: 0 }),
  curl:  Object.freeze({ curl: 110, lash: 0 }),
  lashL: Object.freeze({ curl: 10, lash: -80 }),
  lashR: Object.freeze({ curl: 10, lash: 80 }),
  sweep: Object.freeze({ curl: -4, lash: 0, sweep: true }),
  snap:  Object.freeze({ curl: 200, lash: 0 }),
});
export function poseTail(grp, pose = TAIL_POSES.rest) {
  const root = grp && (grp.name === 'tail:root' ? grp : grp.getObjectByName('tail:root'));
  if (!root || !root.userData.tail) return false;
  const segs = root.userData.tail.segs, droop = root.userData.tail.droop;
  const lash = pose.sweep ? lerp(-90, 90, Math.max(0, Math.min(1, pose.phase || 0))) : (pose.lash || 0);
  for (let i = 0; i < segs; i++) {
    const j = root.getObjectByName('tail:' + i);
    if (!j) continue;
    const w = (pose.amp || 0) * Math.sin(2 * Math.PI * ((pose.wave || 0) - i / segs));
    j.rotation.set(rad((pose.curl != null ? pose.curl : -droop * segs) / segs), -rad((lash + w) / segs), 0);
  }
  return true;
}
export function tipOf(T, grp) {
  const t = grp.getObjectByName('tail:tip'); if (!t) return null;
  grp.updateMatrixWorld(true);
  const v = new T.Vector3(); t.getWorldPosition(v);
  const inv = new T.Matrix4().copy(grp.matrixWorld).invert(); v.applyMatrix4(inv);
  return [v.x, v.y, v.z];
}

/** Pose a built body: its wings by the shoulder/wrist angles, its 'talons' pivot (if any). */
export function pose(grp, P) {
  for (const side of [1, -1]) {
    const r = grp.getObjectByName(`wing:${side}`), rs = grp.getObjectByName(`raise:${side}`), tw = grp.getObjectByName(`twist:${side}`), wr = grp.getObjectByName(`wrist:${side}`);
    if (!r || !rs || !tw || !wr) break;
    r.rotation.set(0, side * rad(P.sweep), 0); rs.rotation.set(0, 0, side * rad(P.raise)); tw.rotation.set(rad(P.twist), 0, 0); wr.rotation.set(0, side * rad(P.fold), side * rad(P.bend));
  }
  grp.traverse((o) => { if (o.name === 'talons') o.rotation.set(rad(P.talons || 0), 0, 0); });
  if (grp.getObjectByName('tail:root')) poseTail(grp, (P && P.tail) || TAIL_POSES.rest);   // V1235_TAIL_RIG
  return grp;
}

// ---- materials from a recipe's palette and the card's tones ----------------------------------------------------------------------
export const SLOTS = Object.freeze(['feather', 'featherDark', 'featherLight', 'head', 'headDark', 'wing', 'wingDark', 'wingLight', 'coat', 'coatDark',
  'beak', 'eye', 'claw', 'leg', 'hoof', 'membrane', 'bone', 'rim', 'antler', 'metal', 'harness', 'accent', 'shell']);
function materials(T, recipe, opts) {
  const c = tonesOf(opts.stops || recipe.stops), P = Object.assign({}, recipe.palette || {}, opts.palette || {}), G = opts.gain != null ? opts.gain : 2.0, a = recipe.ghost || null;   // 1.40: a recipe's own default stops when the game hands no card
  const pick = (k, d) => (P[k] && P[k] !== 'card' ? P[k] : d);
  const M = {};
  const sTex = scallopTex(T, c.low, c.high, c.light), fTex = furTex(T, mix(pick('coat', c.mid), '#000000', 0.35), pick('coat', c.mid), mix(pick('coat', c.mid), '#ffffff', 0.25));
  M.feather = mat(T, sTex && !P.feather ? '#ffffff' : pick('feather', c.mid), { map: P.feather ? null : sTex, alpha: a }, G);
  M.featherDark = mat(T, pick('featherDark', c.low), { alpha: a }, G); M.featherLight = mat(T, pick('featherLight', c.high), { alpha: a }, G);
  const hTex = !P.head ? scallopTex(T, c.mid, c.high, c.light) : null;   // V1246_SHELF_HEADS - scalloped feathered/scaled shelf heads match truebodies; flat human faces keep P.head
  M.head = mat(T, hTex ? '#ffffff' : pick('head', mix(c.mid, c.light, 0.45)), { map: hTex, alpha: a }, G); M.headDark = mat(T, pick('headDark', c.low), { alpha: a }, G);
  const w = pick('wing', c.mid);
  M.wing = mat(T, w, { alpha: a }, G); M.wingDark = mat(T, pick('wingDark', mix(w, '#000000', 0.35)), { alpha: a }, G); M.wingLight = mat(T, pick('wingLight', mix(w, c.light, 0.2)), { alpha: a }, G);
  M.coat = mat(T, fTex && !P.coatFlat ? '#ffffff' : pick('coat', c.mid), { map: P.coatFlat ? null : fTex, alpha: a }, G);
  if (!fTex) M.coat.color = new T.Color(pick('coat', c.mid)).multiplyScalar(G);
  M.coatDark = mat(T, pick('coatDark', mix(pick('coat', c.mid), '#000000', 0.4)), { alpha: a }, G);
  M.beak = mat(T, pick('beak', c.light), { rough: 0.5, alpha: a }, G); M.eye = mat(T, pick('eye', '#202020'), { rough: 0.3, glow: recipe.eyeGlow || 0.2 }, G);
  M.claw = mat(T, pick('claw', '#181818'), { rough: 0.45 }, G); M.leg = mat(T, pick('leg', c.low), { alpha: a }, G); M.hoof = mat(T, pick('hoof', '#1a1410'), { rough: 0.5 }, G);
  M.membrane = mat(T, pick('membrane', mix(c.dark, c.mid, 0.4)), { side: true, rough: 0.9, alpha: a }, G); M.bone = mat(T, pick('bone', mix(pick('membrane', c.dark), '#000000', 0.3)), {}, G);
  if (P.rim) M.rim = mat(T, P.rim, { glow: 0.8 }, G);
  M.antler = mat(T, pick('antler', '#d8cdb0'), { glow: recipe.antlerGlow || 0, rough: 0.5 }, G);
  M.metal = mat(T, pick('metal', '#b89040'), { rough: 0.35, metal: 0.6 }, G); M.harness = mat(T, pick('harness', '#4a3018'), { rough: 0.7 }, G);
  M.accent = mat(T, pick('accent', c.light), {}, G); M.shell = mat(T, pick('shell', c.mid), { rough: 0.35, metal: 0.2 }, G);
  if (recipe.glass) for (const k of ['feather', 'featherDark', 'featherLight', 'head', 'headDark', 'wing', 'wingDark', 'wingLight', 'leg']) { const m = M[k]; m.emissive = m.color.clone().multiplyScalar(recipe.glass / G); m.emissiveIntensity = 1; }   // 1.40.1: lit from within
  return M;
}

// ---- the part grammar ------------------------------------------------------------------------------------------------------------
const mirrorX = (p) => [-p[0], p[1], p[2]];
function part(T, M, g, p, recipe) {
  const m = M[p.mat] || M.coat, s = p.s || 1, out = [];
  const emit = (fn) => { out.push(fn(1)); if (p.mirror) out.push(fn(-1)); };
  switch (p.kind) {
    case 'blob': emit((d) => blob(T, m, d > 0 ? p.at : mirrorX(p.at), p.r, p.rot || [0, 0, 0])); break;
    case 'tube': emit((d) => tube(T, m, d > 0 ? p.pts : p.pts.map(mirrorX), p.radii, p.radial || 8, p.flat || 1)); break;
    case 'head': out.push(...(HEADS[p.type] || HEADS.canine)(T, M, p.at, s)); break;
    case 'fan': for (let i = 0; i < (p.n || 7); i++) { const sp = p.spread || 36, a = rad(-sp + (2 * sp * i) / Math.max(1, (p.n || 7) - 1)); out.push(leaf(T, i % 2 ? M.featherDark : m, p.at, [Math.sin(a), p.droop != null ? p.droop : -0.28, -Math.cos(a)], p.len || 0.36, p.width || 0.085, 0.014)); } break;
    case 'hackles': for (let i = 0; i < (p.n || 6); i++) { const f = i / Math.max(1, (p.n || 6) - 1), q = [0, 1, 2].map((k) => p.from[k] + (p.to[k] - p.from[k]) * f); for (const sd of [-1, 0, 1]) out.push(leaf(T, i % 2 ? M.featherDark : M.feather, [q[0] + sd * 0.06 * s, q[1], q[2]], [sd * 0.4, -0.55, -1], 0.13 * s, 0.05 * s, 0.014)); } break;
    case 'leaves': for (const L of p.list || []) emit((d) => leaf(T, m, d > 0 ? L.at : mirrorX(L.at), d > 0 ? L.dir : [-L.dir[0], L.dir[1], L.dir[2]], L.len, L.width || 0.05)); break;
    case 'fin': out.push(sheet(T, m, p.centre || [0, 0], p.outline, p.plane || 'yz', p.at || [0, 0, 0])); break;
    case 'antlers': for (const d of [1, -1]) {
      const A = (q) => [d * q[0], q[1], q[2]], [x0, y0, z0] = p.at;
      out.push(tube(T, M.antler, [A([x0 + 0.03, y0, z0]), A([x0 + 0.08, y0 + 0.1, z0 - 0.04]), A([x0 + 0.13, y0 + 0.2, z0 - 0.1]), A([x0 + 0.15, y0 + 0.28, z0 - 0.18])], [0.014, 0.011, 0.008, 0.003], 6));
      for (const [b, tip] of [[[0.07, 0.08, -0.03], [0.1, 0.14, 0.06]], [[0.11, 0.17, -0.08], [0.18, 0.23, -0.02]], [[0.13, 0.22, -0.13], [0.12, 0.32, -0.08]]]) out.push(tube(T, M.antler, [A([x0 + b[0], y0 + b[1], z0 + b[2]]), A([x0 + tip[0], y0 + tip[1], z0 + tip[2]])], [0.008, 0.002], 5));
    } break;
    case 'horns': for (const d of [1, -1]) out.push(tube(T, M.antler, [[d * p.at[0], p.at[1], p.at[2]], [d * (p.at[0] + 0.05 * s), p.at[1] + 0.08 * s, p.at[2] - 0.08 * s], [d * (p.at[0] + 0.06 * s), p.at[1] + 0.12 * s, p.at[2] - 0.18 * s]], [0.02 * s, 0.012 * s, 0.002], 6)); break;
    case 'legs': {
      const host = p.pivot ? pivotAt(T, p.pivot, p.hip) : null, into = host ? host.inner : g;
      for (const L of p.pairs || []) for (const d of [1, -1]) {
        const hip = [d * L.hip[0], L.hip[1], L.hip[2]], foot = [d * L.foot[0], L.foot[1], L.foot[2]];
        if (L.thigh) into.add(blob(T, M[L.thighMat || 'feather'] || m, [d * L.hip[0], L.hip[1] + 0.07, L.hip[2] - 0.02], L.thigh));
        for (const msh of legPair(T, M, p.type, hip, foot, L.s || s, M[p.mat] || null)) into.add(msh);
      }
      if (p.with) for (const q of p.with) for (const msh of part(T, M, into, q, recipe)) into.add(msh);   // 1.40.1 LEGS WITH: parts that ride the leg pivot
      if (host) out.push(host.pivot);
    } break;
    case 'wings': out.push(...both((d) => wing(T, M, d, p.at, p.type || 'feather', p.size || 1))); break;
    case 'tail': out.push(buildTail(T, m, p, M[p.tipMat] || M.bone || M.claw)); break;   // V1235_TAIL_RIG
    default: break;
  }
  return out;
}

/** Is this form one the kit may build (a house recipe, or an import whose licence allows adaptation)? */
export function buildable(recipe) { return !!recipe && (recipe.licenceClass || 'house') !== 'verbatim' && Array.isArray(recipe.parts); }

/**
 * Build a recipe in a frame. opts: { stops: six card stops darkest first, palette: slot overrides, gain: 2.0 }.
 * Returns a THREE.Group (userData: height 1, width, frame, form id) or null (no THREE, a verbatim form, no parts).
 */
export function build(T, recipe, frame = 'fold', opts = {}) {
  if (!T || !buildable(recipe)) return null;
  const M = materials(T, recipe, opts), body = new T.Group();
  for (const p of recipe.parts) for (const m of part(T, M, body, p, recipe)) body.add(m);
  const g = new T.Group(); g.add(body);
  g.userData = { height: 1, width: recipe.width || UNIT.width, frame: recipe.frame || UNIT.frame, form: recipe.id, by: 'polyasset bodykit ' + VERSION };
  return pose(g, POSES[frame] || POSES.fold);
}
/** A posed copy of a built body with its own geometry (a renderer that lifts vertices must never share them). */
export function framed(T, base, frame) {
  const g = base.clone(true);
  g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry = o.geometry.clone(); });
  g.userData = Object.assign({}, base.userData);
  return pose(g, POSES[frame] || POSES.fold);
}
/** The numbers the conventions are checked by: bounds, the saddle under the origin, the belly, the folded wings' lowest point, triangles. */
export function measure(T, g) {
  g.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(g); let tris = 0;
  g.traverse((o) => { if (o.isMesh && o.geometry) { const ix = o.geometry.index; tris += ix ? ix.count / 3 : o.geometry.getAttribute('position').count / 3; } });
  const down = new T.Raycaster(new T.Vector3(0, 3, 0), new T.Vector3(0, -1, 0)), top = down.intersectObject(g, true)[0];
  const up = new T.Raycaster(new T.Vector3(0, -1, 0), new T.Vector3(0, 1, 0)), belly = up.intersectObject(g, true).find((h) => h.point.y > 0.1);
  const w = new T.Box3(); let hasW = false; for (const sd of [1, -1]) { const o = g.getObjectByName(`wing:${sd}`); if (o) { w.union(new T.Box3().setFromObject(o)); hasW = true; } }
  return { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z], saddle: top ? top.point.y : null, belly: belly ? belly.point.y : null, wingLow: hasW ? w.min.y : null, tris: tris | 0 };
}
/** The conventions as a gate: problems[] for one recipe (every frame its rig has). */
export function check(T, recipe) {
  const p = [], id = recipe && recipe.id;
  if (!buildable(recipe)) return recipe && recipe.licenceClass === 'verbatim' ? [] : [`${id}: no parts`];
  const frames = recipe.flies ? FRAMES : ['fold'];
  for (const f of frames) {
    const g = build(T, recipe, f, {}); if (!g) { p.push(`${id}~${f}: not built`); continue; }
    const m = measure(T, g);
    if (f === 'fold' && recipe.grounded !== false && Math.abs(m.min[1]) > 0.015) p.push(`${id}: feet at ${m.min[1].toFixed(3)}, not 0`);
    if (f === 'fold' && !(m.max[1] >= 0.85 && m.max[1] <= 1.35)) p.push(`${id}: top at ${m.max[1].toFixed(2)} (unit height 1)`);
    if (f === 'fold' && recipe.mount && !(m.saddle >= 0.62 && m.saddle <= 0.82)) p.push(`${id}: saddle at ${m.saddle == null ? '-' : m.saddle.toFixed(2)} (a rider sits at ${UNIT.seat})`);
    if (f === 'fold' && !recipe.upright && m.wingLow != null && m.belly != null && !(m.wingLow > m.belly)) p.push(`${id}: folded wings hang to ${m.wingLow.toFixed(2)}, below the belly ${m.belly.toFixed(2)} (reads sunk in the ground)`);
    if (m.max[1] > UNIT.frame * 1.25 - 0.1) p.push(`${id}~${f}: top ${m.max[1].toFixed(2)} leaves the sprite frame`);
    if (Math.max(Math.abs(m.min[0]), Math.abs(m.max[0])) > UNIT.width * 0.62 * 1.25) p.push(`${id}~${f}: span leaves the sprite frame`);
    if (m.tris > (recipe.maxTris || 20000)) p.push(`${id}~${f}: ${m.tris} triangles`);
  }
  return p;
}
