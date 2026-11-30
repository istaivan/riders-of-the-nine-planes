// ============================================================================
// TRUEBODIES - V1230_TRUE_BODIES (Riders 12.30, Claude Opus 5.5). The winged mounts' own bodies, by their cards.
//
// Douglas, 2026-11-16 (multiple choice after the 12.29 seal): true per-mount bodies, "Claude builds them now" - the Rocs a great
// bird, the Griffons eagle-and-lion, the Dusk-Bat a bat, the Peryton a winged stag - not waiting for Aura (on Voidcut).
//
// LOOKED AT (the nine winged cards, a contact sheet, 12.30): the Tempest, Bonded and Null Rocs are eagle-headed birds on taloned
// feet (the Null Roc pale and see-through); the Crag Griffon and the Griffon of the Tourney are eagle-headed and golden or tan (the
// Tourney crested in blue, harnessed in blue and gold); the Dread and the Sable HIPPOGRIFFS are eagle-headed too (red-and-gold
// barding; a steel collar) - so they take the eagle front on a horse's hindquarters; the Dusk-Bat is a black bat-eared beast on
// four legs with membrane wings; the Peryton a violet stag with dark feathered wings and glowing antlers. The Pegasus stays Aura's
// winged horse (its card is one).
//
// HOW. Each body is built ONCE in the browser from three.js primitives in the horse kit's own space - head at +z, feet at y 0, the
// head's top at y 1, the saddle on the back at the origin (y ~0.7), so the troop-horse rider sits it as he sits Aura's horse
// (fieldmounts.SEAT) and no turn is needed (arcscenes.BODY_YAW 0). Its colours are the card's: the feathers or coat take the card's
// own tonal stops (mountramp.js - dark, middle, light), the beak, eyes, talons and harness the colours seen on the card. The wings
// are ARTICULATED - shoulder (sweep, raise, twist) and wrist (bend, fold) - and posed in the rig's seven frames (wingrig.FRAMES'
// names: fold up middown down midup glide stoop), each its own id `true-<mount>~<frame>`, so the beat, the glide and the stoop at a
// grab draw exactly as on Aura's winged body (wingrig.frameOf). monstermodels builds a body when it is first drawn (registerBuilder).
// The sprite frame is taller (FRAME) so a raised wing is never cut off.
// Knob: setTrueBodies(false) = 12.29 (every winged mount on Aura's winged horse).
// ============================================================================
import * as MM from './monstermodels.js';
import * as WINGRIG from './wingrig.js';
import { MOUNT_RAMP } from './mountramp.js';
import * as KIT from '../polyasset/forms/bodykit.js';   // V1233_SHELF_BODIES - the house's forms shelf (polyasset 1.40.1; V1235_MAN_FACE rides 1.41.0)

export const MARK = 'V1230_TRUE_BODIES';
let ON = true;
export function setTrueBodies(v) { ON = !!v; return ON; }
export function trueBodiesOn() { return ON; }

export const PREFIX = 'true-';
export const HEIGHT_MEN = 1.7;   // as Aura's winged kit body (models.json mount-winged): the rider is sized off the mount, so he stays the same man
export const FRAME = 1.45;       // the sprite shows 1.45x a unit-tall body's height, so a raised wing stays inside it (monstermodels.renderSprite)
export const WIDTH = 2.2;        // the sprite's width cap (in body heights): the spread wings span about +-1.1
export const FRAME_NAMES = Object.freeze(['fold', 'up', 'middown', 'down', 'midup', 'glide', 'stoop']);
/** Linear gain on every lit material: the renderer's sun and sky darken a card's colour; this lifts the body back to its card (measured). */
export let GAIN = 2.0;
// V1231_TALONS - the eagle legs on a hip pivot: folded as built on the ground, tucked back in flight, thrust forward in the stoop (degrees about x)
export const TALONS = Object.freeze({ fold: 0, flight: 55, stoop: -75 });
let TALONS_ON = true;
export function setTalons(v) { TALONS_ON = !!v; return TALONS_ON; }
export function setGain(v) { GAIN = Math.max(0.5, Math.min(4, +v || 2)); BASES.clear(); return GAIN; }

/** The shape each mount takes and the colours seen on its card (the feathers/coat come from the card's measured stops). */
export const BODY_OF = Object.freeze({
  roc:       Object.freeze({ shape: 'roc', beak: '#cfc6b2', eye: '#7fd4ff', eyeGlow: 0.8, talon: '#15171d', leg: '#55627c', streak: '#8fd8ff' }),
  bondedroc: Object.freeze({ shape: 'roc', beak: '#dcaa3c', eye: '#d89a38', talon: '#18181c', leg: '#5b6680', band: '#9a9ea8' }),
  nullroc:   Object.freeze({ shape: 'roc', beak: '#e6eeff', eye: '#ffffff', eyeGlow: 0.9, talon: '#5470a8', leg: '#8fa8dc', ghost: 0.55, glass: 0.3 }),   // V1231_NULL_GLASS - its card is a translucent ice-bird
  griffon:   Object.freeze({ shape: 'griffon', beak: '#f2c43a', eye: '#f4d040', talon: '#2a1a10', leg: '#c8962a', harness: '#5a3418', metal: '#c89a40' }),
  tourney:   Object.freeze({ shape: 'griffon', beak: '#aa9c8a', eye: '#e0a040', talon: '#221a14', leg: '#9a7a52', harness: '#2c4a8a', metal: '#d0a040', crest: '#6a8ad0' }),
  dread:     Object.freeze({ shape: 'hippogriff', beak: '#eab828', eye: '#f0c030', talon: '#2a160c', leg: '#d4952c', barding: '#a8261a', metal: '#dca844', coat: '#4a1a10' }),
  sable:     Object.freeze({ shape: 'hippogriff', beak: '#d8a830', eye: '#e8a030', talon: '#141416', leg: '#6a6460', collar: '#9a9894', metal: '#c8a040', coat: '#2a2828' }),
  giantbat:  Object.freeze({ shape: 'bat', eye: '#e8a050', eyeGlow: 0.5, ear: '#5a3048', membrane: '#2c2238', rim: '#36c8d4', harness: '#3a2a1c', claw: '#0c0c10' }),
  peryton:   Object.freeze({ shape: 'peryton', eye: '#ff7cff', eyeGlow: 1, antler: '#d27aff', antlerGlow: 0.9, hoof: '#0a020c', wing: '#2a0a3a' }),
});
/** A company's beast by its sprite family (spriteranks) when it names no mount of its own: the family's card. */
export const FAMILY_MOUNT = Object.freeze({ roc: 'roc', gryphon: 'griffon', bat: 'giantbat', 'winged-stag': 'peryton' });

export const idOf = (mountId, frame = null) => PREFIX + mountId + (frame && frame !== 'fold' ? '~' + frame : '');
export function isTrue(body) { return typeof body === 'string' && body.startsWith(PREFIX); }
/** The true body a mount wears, or null (the knob off, or a mount without one). */
export function bodyOfMount(id) { return ON && id && BODY_OF[id] ? idOf(id) : null; }
/** A company's true body: its own mount's (u.mountId), else its sprite family's card's; null when neither has one. */
export function bodyForUnit(u, family) {
  if (!ON) return null;
  const own = u && u.mountId && BODY_OF[u.mountId] ? u.mountId : null;
  const id = own || (family && FAMILY_MOUNT[family]) || null;
  return id ? idOf(id) : null;
}
/** The id a mark is drawn with: its body in the rig's frame (fold on the ground, the beat aloft, the stoop at a grab). */
export function bodyFor(body, u, k, t) {
  if (!ON || !isTrue(body)) return body;
  const base = String(body).split('~')[0];
  const f = WINGRIG.frameOf(u, k, t, !!(u && u._skyLifted));
  return f === 'fold' ? base : base + '~' + f;
}
/** Does a true body draw this unit's wings (so skyanim's 2D wings step aside)? */
export function drawsWings(u) { return ON && !!(u && u._fm && u._fm.v && isTrue(u._fm.v.body)); }

// ---------------------------------------------------------------------------------------------------------------------------------
// THE RIG. Degrees. Shoulder: sweep (about y, + toward the tail), raise (about the body's length, + lifts the tip), twist (about the
// arm, - lifts the trailing edge... fold's -88 hangs the feathers down the flank). Wrist: bend (+ lifts the hand), fold (+ sweeps it back).
// ---------------------------------------------------------------------------------------------------------------------------------
export const POSES = Object.freeze({
  fold:    Object.freeze({ sweep: 84, raise: 16, twist: -62, bend: 0, fold: 20 }),   // high and tight on the back (Douglas: grounded they looked sunk: the 12.30 first cut's wings hung below the belly)
  up:      Object.freeze({ sweep: -4, raise: 40, twist: -6, bend: 16, fold: 0 }),
  middown: Object.freeze({ sweep: 0, raise: 16, twist: 8, bend: 6, fold: 0 }),
  down:    Object.freeze({ sweep: 6, raise: -26, twist: 10, bend: -14, fold: 4 }),
  midup:   Object.freeze({ sweep: 20, raise: 8, twist: -18, bend: -28, fold: 30 }),
  glide:   Object.freeze({ sweep: 4, raise: 7, twist: 0, bend: 3, fold: 0 }),
  stoop:   Object.freeze({ sweep: 56, raise: 22, twist: -30, bend: -10, fold: 26 }),
});

const rad = (d) => (d * Math.PI) / 180;
const hexRgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => rgbHex(hexRgb(a).map((v, i) => v + (hexRgb(b)[i] - v) * t));

/** The card's stops (darkest first) as dark / mid / light, or a grey. */
export function cardTones(mountId) {
  const R = MOUNT_RAMP[mountId];
  const s = (R && R.stops) || ['#202020', '#404040', '#606060', '#808080', '#a0a0a0', '#c0c0c0'];
  return { dark: s[1], mid: s[3], light: s[5], deep: s[0], low: s[2], high: s[4] };
}

// ---- the kit of shapes (THREE handed in) ------------------------------------------------------------------------------------------
function texCanvas(draw) {
  if (typeof document === 'undefined') return null;
  try { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); if (!x || !x.arc) return null; draw(x, 128); return c; } catch (_) { return null; }
}
/** Rows of overlapping scallops - the feathered look of every eagle card. */
function featherTex(T, dark, mid, light) {
  const c = texCanvas((x, n) => {
    x.fillStyle = mid; x.fillRect(0, 0, n, n);
    const rw = 16, rh = 11;
    for (let r = -1; r < n / rh + 1; r++) {
      for (let q = -1; q < n / rw + 1; q++) {
        const cx = q * rw + (r % 2 ? rw / 2 : 0), cy = r * rh;
        const gr = x.createLinearGradient(0, cy - rh, 0, cy + rh * 0.9);
        gr.addColorStop(0, light); gr.addColorStop(0.55, mid); gr.addColorStop(1, dark);
        x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rw * 0.62, rh * 1.05, 0, 0, Math.PI); x.fill();
        x.strokeStyle = dark; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, cy, rw * 0.62, rh * 1.05, 0, 0.15, Math.PI - 0.15); x.stroke();
      }
    }
  });
  return c ? texOf(T, c, 3, 3) : null;
}
/** Short strokes - a coat or fur. */
function furTex(T, dark, mid, light) {
  const c = texCanvas((x, n) => {
    x.fillStyle = mid; x.fillRect(0, 0, n, n);
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 900; i++) {
      const px = rnd() * n, py = rnd() * n, l = 3 + rnd() * 5;
      x.strokeStyle = rnd() < 0.5 ? dark : light; x.globalAlpha = 0.35; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * 0.3, py + l); x.stroke();
    }
    x.globalAlpha = 1;
  });
  return c ? texOf(T, c, 4, 4) : null;
}
function texOf(T, canvas, rx, ry) {
  const t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
  if (T.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
  return t;
}
function mat(T, color, o = {}) {
  const m = new T.MeshStandardMaterial({ color: new T.Color(color), roughness: o.rough != null ? o.rough : 0.82, metalness: o.metal || 0.02, map: o.map || null });
  if (!o.glow) m.color.multiplyScalar(GAIN);   // MEASURED in the page (true_tour.js): unlifted, a body read half its card's highlights
  if (o.glow) { m.emissive = new T.Color(o.glowColor || color); m.emissiveIntensity = o.glow; }
  if (o.side) m.side = T.DoubleSide;
  if (o.alpha != null && o.alpha < 1) { m.transparent = true; m.opacity = o.alpha; m.depthWrite = false; }
  return m;
}
function ellipsoid(T, m, at, r, rot = [0, 0, 0], seg = [18, 12]) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, seg[0], seg[1]), m);
  mesh.position.set(at[0], at[1], at[2]); mesh.scale.set(r[0], r[1], r[2]); mesh.rotation.set(rot[0], rot[1], rot[2]);
  return mesh;
}
/** A tapered tube through points (radii per point; flat < 1 flattens it sideways): necks, limbs, beaks, tails, antlers, bones. */
function taper(T, m, pts, radii, radial = 8, flat = 1) {
  const V = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
  const curve = V.length === 2 ? new T.LineCurve3(V[0], V[1]) : new T.CatmullRomCurve3(V);
  const N = Math.max(4, pts.length * 4);
  const fr = curve.computeFrenetFrames(N, false);
  const pos = [], idx = [];
  const rAt = (t) => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, f | 0), w = f - i; return radii[i] + (radii[i + 1] - radii[i]) * w; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, P = curve.getPointAt(t), r = rAt(t), n = fr.normals[i], b = fr.binormals[i];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * flat;
      pos.push(P.x + n.x * c + b.x * s, P.y + n.y * c + b.y * s, P.z + n.z * c + b.z * s);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b2 = i * radial + ((j + 1) % radial), c = a + radial, d = b2 + radial;
    idx.push(a, c, b2, b2, c, d);
  }
  const e0 = curve.getPointAt(0), e1 = curve.getPointAt(1), c0 = pos.length / 3; pos.push(e0.x, e0.y, e0.z); const c1 = c0 + 1; pos.push(e1.x, e1.y, e1.z);
  for (let j = 0; j < radial; j++) { idx.push(c0, (j + 1) % radial, j); idx.push(c1, N * radial + j, N * radial + ((j + 1) % radial)); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, m);
}
/** One feather: a thin leaf from `base` along direction (dx, dz) in the wing's plane (or any plane by dy). */
function feather(T, m, base, dir, len, width, thick = 0.012) {
  const d = new T.Vector3(dir[0], dir[1] || 0, dir[2]).normalize();
  const mesh = new T.Mesh(new T.SphereGeometry(1, 8, 6), m);
  mesh.scale.set(width / 2, thick, len / 2);
  mesh.position.set(base[0] + d.x * len / 2, base[1] + d.y * len / 2, base[2] + d.z * len / 2);
  mesh.lookAt(mesh.position.x + d.x, mesh.position.y + d.y, mesh.position.z + d.z);   // local +z along the feather
  return mesh;
}
/** A flat membrane through a star-shaped outline (x, z pairs, the fan's centre first), double-sided. */
function membrane(T, m, centre, outline, y = 0) {
  const pos = [centre[0], y, centre[1]];
  for (const p of outline) pos.push(p[0], y, p[1]);
  const idx = []; for (let i = 1; i < outline.length; i++) idx.push(0, i, i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, m);
}
const add = (g, ...m) => { for (const x of m) if (x) g.add(x); return g; };
const both = (f) => [f(1), f(-1)];

// ---- the wing: shoulder -> sweep -> raise -> twist -> arm; wrist -> hand -------------------------------------------------------
function wing(T, M, side, at, spec) {
  const S = spec.size || 1;
  const root = new T.Group(); root.name = `wing:${side}`; root.position.set(side * at[0], at[1], at[2]);
  const raise = new T.Group(); raise.name = `raise:${side}`; root.add(raise);
  const twist = new T.Group(); twist.name = `twist:${side}`; raise.add(twist);
  const arm = 0.36 * S, hand = 0.24 * S;
  const wrist = new T.Group(); wrist.name = `wrist:${side}`; wrist.position.set(side * arm, 0, 0); twist.add(wrist);
  if (spec.kind === 'membrane') {
    add(twist, taper(T, M.bone, [[0, 0, 0], [side * arm * 0.5, 0.01, 0.01], [side * arm, 0, 0]], [0.03 * S, 0.022 * S, 0.016 * S], 6));
    // the arm's membrane, shoulder to wrist and back to the flank
    add(twist, membrane(T, M.membrane, [side * arm * 0.45, -0.16 * S], [[0, 0.02], [side * arm * 0.5, 0.015], [side * arm, 0], [side * arm * 0.92, -0.26 * S], [side * arm * 0.55, -0.27 * S], [side * arm * 0.2, -0.36 * S], [0, -0.32 * S], [0, 0.02]]));
    const tips = [[0.62, 0.05], [0.58, -0.16], [0.46, -0.32], [0.26, -0.40]].map(([x, z]) => [side * x * S, z * S]);
    const outline = [[0, 0.01]];
    tips.forEach((tp, i) => {
      add(wrist, taper(T, M.bone, [[0, 0, 0], [tp[0] * 0.5, 0.005, tp[1] * 0.5 + 0.01], [tp[0], 0, tp[1]]], [0.014 * S, 0.009 * S, 0.004 * S], 5));
      outline.push(tp);
      const nx = i + 1 < tips.length ? tips[i + 1] : [side * 0.02 * S, -0.30 * S];
      outline.push([(tp[0] + nx[0]) / 2 * 0.86, (tp[1] + nx[1]) / 2 * 0.86]);   // the scallop between two fingers
    });
    outline.push([side * 0.0, -0.28 * S], [0, 0.01]);
    add(wrist, membrane(T, M.membrane, [side * 0.12 * S, -0.1 * S], outline));
    if (M.rim) for (const tp of tips) add(wrist, ellipsoid(T, M.rim, [tp[0], 0, tp[1]], [0.012 * S, 0.012 * S, 0.012 * S], [0, 0, 0], [6, 4]));
    add(wrist, taper(T, M.claw, [[0, 0, 0], [side * 0.0, 0.03 * S, 0.05 * S]], [0.012 * S, 0.002], 5));   // the thumb's claw
  } else {
    // the arm under its coverts: the leading edge, then the secondaries falling back from it
    add(twist, taper(T, M.wingLight, [[0, 0, 0.01], [side * arm * 0.55, 0.012, 0.02], [side * arm, 0, 0.0]], [0.05 * S, 0.034 * S, 0.026 * S], 8, 0.7));
    for (let i = 0; i < 3; i++) add(twist, ellipsoid(T, M.wingLight, [side * arm * (0.22 + 0.3 * i), 0.006, -0.07 * S], [arm * 0.24, 0.02 * S, 0.085 * S], [0, 0, 0], [10, 6]));
    const nS = 8;
    for (let i = 0; i < nS; i++) {
      const f = i / (nS - 1), x = side * arm * (0.05 + 0.93 * f), a = rad(6 + 10 * f);
      add(twist, feather(T, i % 2 ? M.wingDark : M.wing, [x, -0.004 * i, -0.02 * S], [side * Math.sin(a), 0, -Math.cos(a)], (0.27 + 0.05 * f) * S, 0.075 * S));
    }
    // the hand: its coverts and the primaries fanning from back to out - the fingered tip every eagle card shows
    add(wrist, taper(T, M.wingLight, [[0, 0, 0], [side * hand * 0.6, 0.004, 0.006], [side * hand, 0, 0]], [0.026 * S, 0.018 * S, 0.01 * S], 6, 0.7));
    add(wrist, ellipsoid(T, M.wingLight, [side * hand * 0.45, 0.006, -0.05 * S], [hand * 0.55, 0.018 * S, 0.07 * S], [0, 0, 0], [10, 6]));
    const nP = 8;
    for (let j = 0; j < nP; j++) {
      const f = j / (nP - 1), a = rad(-78 + 78 * f), x = side * hand * (0.15 + 0.85 * f);
      add(wrist, feather(T, j % 2 ? M.wingDark : M.wing, [x, 0.004 * j, -0.01 * S], [side * Math.cos(a), 0, Math.sin(a)], (0.31 + 0.23 * f) * S, 0.07 * S));
    }
  }
  return root;
}
/** Pose a body's wings (by name, so a clone poses its own). */
export function poseWings(grp, P) {
  for (const side of [1, -1]) {
    const r = grp.getObjectByName(`wing:${side}`), rs = grp.getObjectByName(`raise:${side}`), tw = grp.getObjectByName(`twist:${side}`), wr = grp.getObjectByName(`wrist:${side}`);
    if (!r || !rs || !tw || !wr) return false;
    r.rotation.set(0, side * rad(P.sweep), 0);
    rs.rotation.set(0, 0, side * rad(P.raise));
    tw.rotation.set(rad(P.twist), 0, 0);
    wr.rotation.set(0, side * rad(P.fold), side * rad(P.bend));
  }
  const tl = grp.getObjectByName('talons');   // V1231_TALONS
  if (tl) tl.rotation.set(rad(!TALONS_ON ? 0 : P === POSES.stoop ? TALONS.stoop : P === POSES.fold ? TALONS.fold : TALONS.flight), 0, 0);
  return true;
}
/** V1231_TALONS - a pivot at `at` whose inner group takes meshes built in the body's own coordinates. */
function pivotAt(T, name, at) { const p = new T.Group(); p.name = name; p.position.set(at[0], at[1], at[2]); const inner = new T.Group(); inner.position.set(-at[0], -at[1], -at[2]); p.add(inner); return { pivot: p, inner }; }

// ---- the heads ------------------------------------------------------------------------------------------------------------------
function eagleHead(T, M, at, s = 1) {
  const [x, y, z] = at, g = [];
  g.push(ellipsoid(T, M.head, [x, y, z], [0.085 * s, 0.085 * s, 0.11 * s]));
  g.push(...both((sd) => ellipsoid(T, M.headDark, [x + sd * 0.05 * s, y + 0.035 * s, z + 0.035 * s], [0.032 * s, 0.018 * s, 0.05 * s], [0.25, 0, 0], [8, 6])));   // the brow
  g.push(...both((sd) => ellipsoid(T, M.eye, [x + sd * 0.068 * s, y + 0.012 * s, z + 0.045 * s], [0.016 * s, 0.016 * s, 0.016 * s], [0, 0, 0], [8, 6])));
  g.push(taper(T, M.beak, [[x, y + 0.005 * s, z + 0.07 * s], [x, y + 0.002 * s, z + 0.145 * s], [x, y - 0.03 * s, z + 0.2 * s], [x, y - 0.075 * s, z + 0.205 * s]], [0.046 * s, 0.034 * s, 0.018 * s, 0.003], 8, 0.8));
  g.push(taper(T, M.beak, [[x, y - 0.03 * s, z + 0.07 * s], [x, y - 0.04 * s, z + 0.13 * s]], [0.03 * s, 0.008 * s], 6, 0.8));
  return g;
}
function hackles(T, M, from, to, n = 7, s = 1) {   // the ragged feathers of the neck, tipped back and down (the cards' shaggy outline)
  const g = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), p = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f];
    for (const sd of [-1, 0, 1]) g.push(feather(T, i % 2 ? M.featherDark : M.feather, [p[0] + sd * 0.06 * s, p[1], p[2]], [sd * 0.4, -0.55, -1], 0.13 * s, 0.05 * s, 0.014));
  }
  return g;
}
function eagleLeg(T, M, hip, foot, s = 1) {   // a scaled leg on a taloned foot, three toes forward and one back
  const [fx, fy, fz] = foot, g = [];
  g.push(taper(T, M.leg, [hip, [fx, (hip[1] + fy) / 2, (hip[2] + fz) / 2 + 0.01], [fx, fy + 0.03, fz]], [0.034 * s, 0.028 * s, 0.024 * s], 7));
  for (const a of [-0.38, 0, 0.38]) {
    const tx = fx + Math.sin(a) * 0.075 * s, tz = fz + Math.cos(a) * 0.075 * s;
    g.push(taper(T, M.leg, [[fx, fy + 0.022, fz], [tx, fy + 0.014, tz]], [0.018 * s, 0.012 * s], 6));
    g.push(taper(T, M.talon, [[tx, fy + 0.014, tz], [tx + Math.sin(a) * 0.02, fy + 0.012, tz + 0.025 * s], [tx + Math.sin(a) * 0.024, fy, tz + 0.03 * s]], [0.011 * s, 0.007 * s, 0.001], 5));
  }
  g.push(taper(T, M.talon, [[fx, fy + 0.02, fz], [fx, fy + 0.008, fz - 0.06 * s], [fx, fy, fz - 0.07 * s]], [0.012 * s, 0.006, 0.001], 5));
  return g;
}
function hoofLeg(T, M, hip, foot, s = 1, mat = null) {   // a slender leg with a knee or hock and a hoof
  const [fx, fy, fz] = foot, g = [], m = mat || M.coat;
  g.push(taper(T, m, [hip, [fx, hip[1] * 0.55, (hip[2] + fz) / 2 - 0.02], [fx, fy + 0.05, fz]], [0.045 * s, 0.026 * s, 0.02 * s], 7));
  g.push(taper(T, M.hoof, [[fx, fy + 0.05, fz], [fx, fy, fz + 0.012]], [0.022 * s, 0.026 * s], 7));
  return g;
}
function pawLeg(T, M, hip, foot, s = 1) {   // a lion's leg on a broad paw
  const [fx, fy, fz] = foot;
  return [taper(T, M.coat, [hip, [fx, hip[1] * 0.5, fz - 0.05], [fx, fy + 0.04, fz]], [0.06 * s, 0.032 * s, 0.03 * s], 7),
    ellipsoid(T, M.coat, [fx, fy + 0.025, fz + 0.025], [0.04 * s, 0.026 * s, 0.05 * s], [0, 0, 0], [10, 6])];
}

// ---- the bodies -----------------------------------------------------------------------------------------------------------------
function materials(T, mountId, P) {
  const c = cardTones(mountId), M = {};
  const ghost = P.ghost || null;
  const fTex = featherTex(T, c.low, c.high, c.light);   // the scallops in the card's upper tones (the cards are lit from the front)
  M.feather = mat(T, fTex ? '#ffffff' : c.mid, { map: fTex, alpha: ghost });
  M.featherDark = mat(T, c.low, { alpha: ghost });
  M.featherLight = mat(T, c.high, { alpha: ghost });
  M.head = mat(T, mix(c.mid, c.light, 0.45), { map: featherTex(T, c.mid, c.high, c.light), alpha: ghost });
  M.headDark = mat(T, c.low, { alpha: ghost });
  const wc = P.wing ? P.wing : c.mid;
  M.wing = mat(T, wc, { alpha: ghost }); M.wingDark = mat(T, P.wing ? mix(P.wing, '#000000', 0.35) : c.low, { alpha: ghost }); M.wingLight = mat(T, P.wing ? mix(P.wing, c.light, 0.2) : c.high, { alpha: ghost });
  const coatHex = P.coat || c.mid;
  const cTex = furTex(T, mix(coatHex, '#000000', 0.35), coatHex, mix(coatHex, '#ffffff', 0.25));
  M.coat = mat(T, cTex ? '#ffffff' : coatHex, { map: cTex, alpha: ghost });
  M.coatDark = mat(T, mix(coatHex, '#000000', 0.4), { alpha: ghost });
  M.beak = mat(T, P.beak || c.light, { rough: 0.5, alpha: ghost });
  M.eye = mat(T, P.eye || '#202020', { rough: 0.3, glow: P.eyeGlow || 0.2 });
  M.talon = mat(T, P.talon || '#181818', { rough: 0.45 });
  M.leg = mat(T, P.leg || c.low, { alpha: ghost });
  M.hoof = mat(T, P.hoof || '#1a1410', { rough: 0.5 });
  M.metal = mat(T, P.metal || '#b89040', { rough: 0.35, metal: 0.6 });
  if (P.harness) M.harness = mat(T, P.harness, { rough: 0.7 });
  if (P.barding) M.barding = mat(T, P.barding, { rough: 0.55, metal: 0.2 });
  if (P.collar) M.collar = mat(T, P.collar, { rough: 0.35, metal: 0.6 });
  if (P.band) M.band = mat(T, P.band, { rough: 0.35, metal: 0.6 });
  if (P.crest) M.crest = mat(T, P.crest, { rough: 0.7 });
  if (P.streak) M.streak = mat(T, P.streak, { glow: 0.9 });
  if (P.membrane) M.membrane = mat(T, P.membrane, { side: true, rough: 0.9 });
  if (P.rim) M.rim = mat(T, P.rim, { glow: 0.8 });
  if (P.ear) M.ear = mat(T, P.ear, { side: true });
  if (P.claw) M.claw = mat(T, P.claw, { rough: 0.4 });
  if (P.antler) M.antler = mat(T, P.antler, { glow: P.antlerGlow || 0.5, rough: 0.5 });
  M.bone = P.membrane ? mat(T, mix(P.membrane, '#000000', 0.3)) : M.wingLight;
  if (P.glass) for (const k of ['feather', 'featherDark', 'featherLight', 'head', 'headDark', 'wing', 'wingDark', 'wingLight', 'leg']) { const m = M[k]; if (m) { m.emissive = m.color.clone().multiplyScalar(P.glass / GAIN); m.emissiveIntensity = 1; } }   // V1231_NULL_GLASS - lit from within
  return M;
}

function roc(T, M, P) {
  const g = new T.Group();
  add(g, ellipsoid(T, M.feather, [0, 0.59, -0.02], [0.23, 0.19, 0.42], [-0.28, 0, 0], [22, 14]));   // the body, breast up (on taller legs: it stands, it does not sit)
  add(g, ellipsoid(T, M.feather, [0, 0.63, 0.28], [0.19, 0.19, 0.19], [-0.4, 0, 0]));                   // the breast
  add(g, taper(T, M.feather, [[0, 0.66, 0.3], [0, 0.8, 0.4], [0, 0.88, 0.47]], [0.15, 0.11, 0.085], 10));   // the neck
  add(g, ...hackles(T, M, [0, 0.9, 0.46], [0, 0.72, 0.3], 6));
  add(g, ...eagleHead(T, M, [0, 0.9, 0.52]));
  for (let i = 0; i < 7; i++) { const a = rad(-36 + 12 * i); add(g, feather(T, i % 2 ? M.featherDark : M.feather, [0, 0.5, -0.36], [Math.sin(a), -0.28, -Math.cos(a)], 0.36, 0.085, 0.014)); }   // the tail's fan
  const legs = pivotAt(T, 'talons', [0, 0.45, 0.06]);   // V1231_TALONS - the hips
  add(legs.inner, ...both((sd) => ellipsoid(T, M.feather, [sd * 0.12, 0.45, 0.05], [0.085, 0.12, 0.1])));   // the feathered thighs
  add(legs.inner, ...both((sd) => eagleLeg(T, M, [sd * 0.12, 0.38, 0.07], [sd * 0.13, 0, 0.12])).flat());
  add(g, legs.pivot);
  if (M.band) add(legs.inner, ...both((sd) => taper(T, M.band, [[sd * 0.125, 0.16, 0.09], [sd * 0.128, 0.11, 0.1]], [0.04, 0.04], 10)));   // the Bonded Roc's arm band (on the leg)
  if (M.streak) for (const [a, b] of [[[0.2, 0.5, 0.15], [0.16, 0.42, -0.1]], [[-0.21, 0.52, 0.05], [-0.18, 0.4, -0.18]], [[0.12, 0.66, 0.34], [0.2, 0.55, 0.22]]]) add(g, taper(T, M.streak, [a, [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [0.008, 0.01, 0.004], 5));   // the Tempest Roc's lightning
  add(g, ...both((sd) => wing(T, M, sd, [0.17, 0.7, 0.16], { size: 1.0 })));
  return g;
}
function griffonFront(T, M, P, s = 1) {
  const g = new T.Group();
  add(g, ellipsoid(T, M.feather, [0, 0.58, 0.2], [0.21, 0.25, 0.26], [-0.3, 0, 0]));   // the feathered breast and shoulders
  add(g, taper(T, M.feather, [[0, 0.66, 0.3], [0, 0.82, 0.42], [0, 0.9, 0.48]], [0.15, 0.11, 0.088], 10));
  add(g, ...hackles(T, M, [0, 0.94, 0.44], [0, 0.72, 0.28], 7));   // the ruff the Crag Griffon's card wears like a mane
  add(g, ...eagleHead(T, M, [0, 0.9, 0.53]));
  if (M.crest) for (let i = 0; i < 5; i++) add(g, feather(T, M.crest, [0, 0.97, 0.5 - i * 0.02], [0, 0.6, -1 + i * 0.1], 0.2 - i * 0.015, 0.05, 0.012));   // the Tourney's plume
  const fore = pivotAt(T, 'talons', [0, 0.44, 0.29]);   // V1231_TALONS - the eagle forelegs
  add(fore.inner, ...both((sd) => ellipsoid(T, M.feather, [sd * 0.11, 0.42, 0.28], [0.07, 0.12, 0.09])));
  add(fore.inner, ...both((sd) => eagleLeg(T, M, [sd * 0.11, 0.36, 0.29], [sd * 0.12, 0, 0.34], 0.95)).flat());
  add(g, fore.pivot);
  return g;
}
function griffon(T, M, P) {
  const g = griffonFront(T, M, P);
  add(g, ellipsoid(T, M.coat, [0, 0.52, -0.14], [0.19, 0.19, 0.32]));   // the lion's barrel and loins
  add(g, ...both((sd) => ellipsoid(T, M.coat, [sd * 0.11, 0.47, -0.3], [0.085, 0.16, 0.14])));   // the haunches
  add(g, ...both((sd) => pawLeg(T, M, [sd * 0.12, 0.38, -0.32], [sd * 0.12, 0, -0.27])).flat());
  add(g, taper(T, M.coat, [[0, 0.56, -0.44], [0, 0.44, -0.6], [0, 0.3, -0.66], [0, 0.26, -0.75]], [0.035, 0.026, 0.02, 0.018], 7));   // the lion's tail
  add(g, ellipsoid(T, M.coatDark, [0, 0.25, -0.79], [0.035, 0.04, 0.055]));   // its tuft
  if (M.harness) {
    add(g, taper(T, M.harness, [[0.2, 0.7, 0.36], [0.23, 0.55, 0.3], [0.17, 0.4, 0.22]], [0.016, 0.016, 0.016], 6, 0.5));
    add(g, taper(T, M.harness, [[-0.2, 0.7, 0.36], [-0.23, 0.55, 0.3], [-0.17, 0.4, 0.22]], [0.016, 0.016, 0.016], 6, 0.5));
    add(g, taper(T, M.harness, [[-0.19, 0.48, 0.02], [0, 0.32, 0.02], [0.19, 0.48, 0.02]], [0.02, 0.02, 0.02], 6, 0.5));   // the girth
    add(g, ellipsoid(T, M.metal, [0, 0.62, 0.45], [0.035, 0.035, 0.015]));
  }
  add(g, ...both((sd) => wing(T, M, sd, [0.15, 0.7, 0.18], { size: 0.88 })));
  return g;
}
function hippogriff(T, M, P) {
  const g = griffonFront(T, M, P);
  add(g, ellipsoid(T, M.coat, [0, 0.53, -0.15], [0.19, 0.2, 0.33]));   // the horse's barrel
  add(g, ...both((sd) => ellipsoid(T, M.coat, [sd * 0.1, 0.5, -0.3], [0.085, 0.15, 0.13])));
  add(g, ...both((sd) => hoofLeg(T, M, [sd * 0.11, 0.42, -0.32], [sd * 0.11, 0, -0.3])).flat());
  add(g, taper(T, M.coatDark, [[0, 0.6, -0.46], [0, 0.5, -0.58], [0, 0.32, -0.62], [0, 0.18, -0.6]], [0.04, 0.05, 0.045, 0.02], 8, 0.55));   // the horse's tail
  if (M.barding) {
    add(g, ellipsoid(T, M.barding, [0, 0.6, 0.24], [0.225, 0.2, 0.2], [-0.3, 0, 0]));   // the Dread's red barding over the breast
    add(g, ellipsoid(T, M.metal, [0, 0.62, 0.44], [0.07, 0.07, 0.02]));
    add(g, ...both((sd) => taper(T, M.metal, [[sd * 0.2, 0.74, 0.22], [sd * 0.23, 0.6, 0.3], [sd * 0.19, 0.44, 0.3]], [0.012, 0.012, 0.012], 5)));
  }
  if (M.collar) add(g, taper(T, M.collar, [[0.13, 0.76, 0.38], [0, 0.72, 0.5], [-0.13, 0.76, 0.38], [0, 0.86, 0.3], [0.13, 0.76, 0.38]], [0.03, 0.03, 0.03, 0.03, 0.03], 6, 0.5));   // the Sable's steel collar
  add(g, ...both((sd) => wing(T, M, sd, [0.15, 0.7, 0.18], { size: 0.86 })));
  return g;
}
function bat(T, M, P) {
  const g = new T.Group();
  add(g, ellipsoid(T, M.coat, [0, 0.5, -0.02], [0.17, 0.18, 0.34]));
  add(g, ellipsoid(T, M.coat, [0, 0.55, 0.22], [0.16, 0.18, 0.17]));
  add(g, taper(T, M.coat, [[0, 0.6, 0.3], [0, 0.7, 0.4]], [0.12, 0.1], 10));
  add(g, ellipsoid(T, M.coat, [0, 0.74, 0.46], [0.1, 0.095, 0.11]));   // the head
  add(g, taper(T, M.coat, [[0, 0.73, 0.52], [0, 0.71, 0.6], [0, 0.69, 0.64]], [0.06, 0.04, 0.025], 8));   // the snout
  add(g, ellipsoid(T, M.claw, [0, 0.695, 0.645], [0.018, 0.014, 0.012], [0, 0, 0], [6, 4]));
  add(g, ...both((sd) => ellipsoid(T, M.eye, [sd * 0.06, 0.765, 0.53], [0.017, 0.017, 0.017], [0, 0, 0], [8, 6])));
  for (const sd of [1, -1]) {   // the great ears, up to the top of the frame (the card's tallest point)
    add(g, taper(T, M.coat, [[sd * 0.05, 0.8, 0.44], [sd * 0.085, 0.9, 0.43], [sd * 0.11, 1.0, 0.41]], [0.05, 0.035, 0.004], 8, 0.45));
    if (M.ear) add(g, taper(T, M.ear, [[sd * 0.052, 0.81, 0.452], [sd * 0.086, 0.9, 0.442], [sd * 0.106, 0.97, 0.43]], [0.035, 0.022, 0.003], 6, 0.2));
  }
  add(g, ...both((sd) => hoofLeg(T, M, [sd * 0.1, 0.42, 0.25], [sd * 0.1, 0, 0.27], 0.85, M.coat)).flat());
  add(g, ...both((sd) => hoofLeg(T, M, [sd * 0.1, 0.42, -0.24], [sd * 0.1, 0, -0.27], 0.85, M.coat)).flat());
  add(g, taper(T, M.coat, [[0, 0.5, -0.34], [0, 0.44, -0.46], [0, 0.4, -0.52]], [0.03, 0.02, 0.004], 6));
  if (M.harness) {
    add(g, taper(T, M.harness, [[-0.17, 0.52, 0.06], [0, 0.31, 0.06], [0.17, 0.52, 0.06]], [0.02, 0.02, 0.02], 6, 0.5));
    add(g, taper(T, M.harness, [[0.12, 0.66, 0.34], [0, 0.6, 0.42], [-0.12, 0.66, 0.34]], [0.016, 0.016, 0.016], 6, 0.5));
  }
  add(g, ...both((sd) => wing(T, M, sd, [0.13, 0.64, 0.16], { kind: 'membrane', size: 1.0 })));
  return g;
}
function peryton(T, M, P) {
  const g = new T.Group();
  add(g, ellipsoid(T, M.coat, [0, 0.55, -0.02], [0.16, 0.17, 0.38]));
  add(g, ellipsoid(T, M.coat, [0, 0.58, 0.24], [0.15, 0.19, 0.18]));
  add(g, taper(T, M.coat, [[0, 0.62, 0.3], [0, 0.76, 0.4], [0, 0.84, 0.46]], [0.1, 0.075, 0.06], 10));
  add(g, ellipsoid(T, M.coat, [0, 0.86, 0.52], [0.06, 0.065, 0.085]));
  add(g, taper(T, M.coat, [[0, 0.85, 0.56], [0, 0.82, 0.64], [0, 0.8, 0.67]], [0.05, 0.035, 0.026], 8));   // the muzzle
  add(g, ...both((sd) => ellipsoid(T, M.eye, [sd * 0.048, 0.88, 0.56], [0.013, 0.013, 0.013], [0, 0, 0], [8, 6])));
  add(g, ...both((sd) => taper(T, M.coat, [[sd * 0.04, 0.91, 0.5], [sd * 0.1, 0.94, 0.48]], [0.025, 0.004], 6, 0.4)));   // ears
  for (const sd of [1, -1]) {   // the antlers, glowing: a beam with three tines, up past the frame's top as the card's do
    const A = (p) => [sd * p[0], p[1], p[2]];
    add(g, taper(T, M.antler, [A([0.03, 0.92, 0.5]), A([0.08, 1.02, 0.46]), A([0.13, 1.12, 0.4]), A([0.15, 1.2, 0.32])], [0.014, 0.011, 0.008, 0.003], 6));
    for (const [b, tip] of [[[0.07, 1.0, 0.47], [0.1, 1.06, 0.56]], [[0.11, 1.09, 0.42], [0.18, 1.15, 0.48]], [[0.13, 1.14, 0.37], [0.12, 1.24, 0.42]]]) add(g, taper(T, M.antler, [A(b), A(tip)], [0.008, 0.002], 5));
  }
  add(g, ...both((sd) => hoofLeg(T, M, [sd * 0.09, 0.45, 0.25], [sd * 0.09, 0, 0.27], 0.9)).flat());
  add(g, ...both((sd) => hoofLeg(T, M, [sd * 0.09, 0.45, -0.27], [sd * 0.09, 0, -0.3], 0.95)).flat());
  add(g, ellipsoid(T, M.coatDark, [0, 0.6, -0.4], [0.03, 0.05, 0.04]));   // the scut
  add(g, ...both((sd) => wing(T, M, sd, [0.13, 0.68, 0.2], { size: 0.84 })));
  return g;
}
const SHAPES = Object.freeze({ roc, griffon, hippogriff, bat, peryton });

const BASES = new Map();   // mountId -> the built body in Aura's fold (the wings folded)
// ---- V1233_SHELF_BODIES - the house's forms shelf builds these bodies (polyasset bodykit + recipes, vendored in live/polyasset/forms/) ----
let SHELF_ON = true;
const SHELF = new Map();   // recipe id -> recipe
export function setShelfBodies(v) { SHELF_ON = !!v; BASES.clear(); return SHELF_ON; }
export function shelfBodiesOn() { return SHELF_ON; }
function registerMarque() {   // V1235_MAN_FACE - the Letter-of-Marque Manticore is its own shelf body: a man's face and a spiked tail
  if (!MM.registerBuilder || MM.builtIds().includes('mount-marque')) return false;
  if (!SHELF.get('manticore')) return false;
  MM.registerBuilder('mount-marque', { file: null, height: 2.0, by: 'polyasset bodykit 1.41.0 (V1235_MAN_FACE)', when: '2026-11-17' }, (T) => {
    const recipe = SHELF.get('manticore');
    return recipe ? KIT.build(T, recipe, 'fold', { gain: GAIN }) : null;
  });
  return true;
}
/** Hand the shelf's recipes in (the browser fetches them at import; a harness reads the file). */
export function useShelf(doc) { SHELF.clear(); for (const r of (doc && doc.recipes) || []) SHELF.set(r.id, r); BASES.clear(); registerMarque(); return SHELF.size; }
export function shelfReady() { return SHELF.size > 0; }
if (typeof document !== 'undefined' && typeof fetch === 'function') {
  fetch('./polyasset/forms/recipes.json').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) useShelf(d); }).catch(() => { /* truebodies' own builders draw */ });
}
export const SHAPE_RECIPE = Object.freeze({ roc: 'roc', griffon: 'griffon', hippogriff: 'hippogriff', bat: 'batbeast', peryton: 'wingedstag' });
const HARNESS = [
  { kind: 'tube', mat: 'harness', pts: [[0.2, 0.7, 0.36], [0.23, 0.55, 0.3], [0.17, 0.4, 0.22]], radii: [0.016, 0.016, 0.016], radial: 6, flat: 0.5, mirror: true },
  { kind: 'tube', mat: 'harness', pts: [[-0.19, 0.48, 0.02], [0, 0.32, 0.02], [0.19, 0.48, 0.02]], radii: [0.02, 0.02, 0.02], radial: 6, flat: 0.5 },
  { kind: 'blob', mat: 'metal', at: [0, 0.62, 0.45], r: [0.035, 0.035, 0.015] },
];
/** Each mount's own details, in the shelf's part grammar (the coordinates truebodies drew them at). */
export const SHELF_EXTRAS = Object.freeze({
  roc: [[[0.2, 0.5, 0.15], [0.16, 0.42, -0.1]], [[-0.21, 0.52, 0.05], [-0.18, 0.4, -0.18]], [[0.12, 0.66, 0.34], [0.2, 0.55, 0.22]]].map(([a, b]) =>
    ({ kind: 'tube', mat: 'rim', pts: [a, [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], radii: [0.008, 0.01, 0.004], radial: 5 })),
  griffon: HARNESS,
  tourney: HARNESS.concat([{ kind: 'leaves', mat: 'accent', list: [0, 1, 2, 3, 4].map((i) => ({ at: [0, 0.97, 0.5 - i * 0.02], dir: [0, 0.6, -1 + i * 0.1], len: 0.2 - i * 0.015, width: 0.05 })) }]),
  dread: [{ kind: 'blob', mat: 'accent', at: [0, 0.6, 0.24], r: [0.225, 0.2, 0.2], rot: [-0.3, 0, 0] }, { kind: 'blob', mat: 'metal', at: [0, 0.62, 0.44], r: [0.07, 0.07, 0.02] },
    { kind: 'tube', mat: 'metal', pts: [[0.2, 0.74, 0.22], [0.23, 0.6, 0.3], [0.19, 0.44, 0.3]], radii: [0.012, 0.012, 0.012], radial: 5, mirror: true }],
  sable: [{ kind: 'tube', mat: 'metal', pts: [[0.13, 0.76, 0.38], [0, 0.72, 0.5], [-0.13, 0.76, 0.38], [0, 0.86, 0.3], [0.13, 0.76, 0.38]], radii: [0.03, 0.03, 0.03, 0.03, 0.03], radial: 6, flat: 0.5 }],
});
const BAND = [{ kind: 'tube', mat: 'metal', pts: [[0.125, 0.16, 0.09], [0.128, 0.11, 0.1]], radii: [0.04, 0.04], radial: 10, mirror: true }];
/** The shelf recipe a mount is built from, with its own colours and details; null when the shelf has none (truebodies draws). */
export function shelfRecipeOf(mountId) {
  const P = BODY_OF[mountId], base = P && SHELF.get(SHAPE_RECIPE[P.shape]);
  if (!SHELF_ON || !base) return null;
  let parts = base.parts.concat(SHELF_EXTRAS[mountId] || []);
  if (P.band) parts = parts.map((q) => (q.kind === 'legs' && q.pivot === 'talons' ? Object.assign({}, q, { with: BAND }) : q));
  const palette = { beak: P.beak, eye: P.eye, claw: P.talon || P.claw, leg: P.leg, hoof: P.hoof, coat: P.coat, wing: P.wing, membrane: P.membrane,
    rim: P.rim || P.streak, antler: P.antler, harness: P.harness, metal: P.collar || P.band || P.metal, accent: P.crest || P.barding };
  for (const k of Object.keys(palette)) if (palette[k] == null) delete palette[k];
  return Object.assign({}, base, { id: 'shelf:' + mountId, parts, palette: Object.assign({}, base.palette || {}, palette), ghost: P.ghost || base.ghost, glass: P.glass, eyeGlow: P.eyeGlow || base.eyeGlow, antlerGlow: P.antlerGlow || base.antlerGlow });
}

/** Build a mount's body (posed `frame`) with the THREE handed in; null for a mount without one. Each frame is its own copy. */
export function build(T, mountId, frame = 'fold') {
  const P = BODY_OF[mountId];
  if (!T || !P || !SHAPES[P.shape]) return null;
  let base = BASES.get(mountId);
  if (!base) {
    const SR = shelfRecipeOf(mountId);   // V1233_SHELF_BODIES - the shelf builds it when the shelf is in and the knob is on
    const R = MOUNT_RAMP[mountId];
    const body = SR ? KIT.build(T, SR, 'fold', { stops: R && R.stops, gain: GAIN }) : SHAPES[P.shape](T, materials(T, mountId, P), P);
    base = new T.Group(); base.add(body);
    base.userData.height = 1; base.userData.width = WIDTH; base.userData.frame = FRAME; base.userData.trueBody = mountId;
    poseWings(base, POSES.fold);
    BASES.set(mountId, base);
    if (frame === 'fold') return base;
  }
  if (frame === 'fold') return base;
  const g = base.clone(true);
  g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry = o.geometry.clone(); });   // the field's front-edge lift moves vertices: never share them
  g.userData = Object.assign({}, base.userData);
  poseWings(g, POSES[frame] || POSES.fold);
  return g;
}
/** Measure a built body: its bounding box (unit space) and its triangles. */
export function measure(T, g) {
  g.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(g);
  let tris = 0;
  g.traverse((o) => { if (o.isMesh && o.geometry) { const ix = o.geometry.index; tris += ix ? ix.count / 3 : o.geometry.getAttribute('position').count / 3; } });
  return { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z], tris };
}

// ---- registration: every body and frame has a row from the start; monstermodels builds it when it is first drawn --------------
let registered = 0;
export function register() {
  if (registered || !MM.registerBuilder) return registered;
  for (const id of Object.keys(BODY_OF)) {
    const entry = { file: null, height: HEIGHT_MEN, by: 'Claude Opus 5.5 (V1230_TRUE_BODIES, procedural from the card)', when: '2026-11-16' };
    for (const f of FRAME_NAMES) { MM.registerBuilder(idOf(id, f), entry, (T) => build(T, id, f)); registered++; }
  }
  if (WINGRIG.rigAlso) WINGRIG.rigAlso((b) => ON && isTrue(b));
  return registered;
}
register();
export function status() { return { on: ON, registered, built: BASES.size }; }

export function selfCheck() {
  const p = [];
  for (const f of FRAME_NAMES) if (!POSES[f]) p.push(`no pose for ${f}`);
  for (const f of Object.keys(WINGRIG.FRAMES || {})) if (!FRAME_NAMES.includes(f)) p.push(`the rig's frame ${f} has no true pose`);
  for (const [id, P] of Object.entries(BODY_OF)) { if (!SHAPES[P.shape]) p.push(`${id}: no shape ${P.shape}`); if (!MOUNT_RAMP[id]) p.push(`${id}: no card ramp`); }
  for (const [fam, id] of Object.entries(FAMILY_MOUNT)) if (!BODY_OF[id]) p.push(`family ${fam} -> ${id} has no body`);
  if (bodyOfMount('roc') !== 'true-roc' || bodyOfMount('pegasus') !== null || bodyOfMount('courser') !== null) p.push('bodyOfMount');
  if (bodyForUnit({ mountId: 'giantbat' }, 'winged-horse') !== 'true-giantbat' || bodyForUnit({}, 'gryphon') !== 'true-griffon' || bodyForUnit({}, 'winged-horse') !== null) p.push('bodyForUnit');
  if (bodyFor('true-roc', { i: 1, _skyLifted: false }, 0, 1) !== 'true-roc') p.push('a grounded true body is not folded');
  const seen = new Set(); for (let i = 0; i < 80; i++) seen.add(bodyFor('true-roc', { i: 3, mountId: 'roc', order: 'hold', _skyLifted: true }, 0, i * 0.037));
  for (const b of ['up', 'middown', 'down', 'midup']) if (!seen.has('true-roc~' + b)) p.push(`the beat never reaches ${b}`);
  if (bodyFor('mount-winged', {}, 0, 1) !== 'mount-winged') p.push('a kit body was taken');
  const was = ON; setTrueBodies(false); if (bodyOfMount('roc') !== null || bodyForUnit({ mountId: 'roc' }, 'roc') !== null) p.push('the knob off still gives a true body'); setTrueBodies(was);
  return p;
}
