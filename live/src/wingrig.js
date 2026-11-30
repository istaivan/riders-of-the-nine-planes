// ============================================================================
// WINGRIG - V1229_WING_RIG (Riders 12.29, Claude Opus 5.5). Aura's standing order, done by Claude while Aura is on another game.
//
// Douglas, 2026-11-15: "we will properly build flying mount skeletons ... Aura when you read this do this first if it didnt happen";
// 2026-11-16: "aura meanwhile got used instead on the Voidcut game ... we'll just grind here in opus 5.5"; "use encouragement from the
// 3D models aura -did- give us and do interpolation based on the 96 mount's 2D cards ... make the hybrid seamless so a human can't tell".
//
// MEASURED (`_out/claude-v1229/wing_measure.py`, `silhouettes.py`): Aura's winged kit body `mount-winged.glb` HAS wings - 12.28 said
// "modelled wingless" from its side profile alone; that was wrong. They are mantled: rooted beside the withers (|z| 0.155, y 0.30 in
// its model space, head at +x), falling to their tips at |z| 0.38, y 0.0 (about 54 degrees below level) over x 0..0.33. From the side
// they hide inside the body's outline, which is why the field read a winged mount as a horse.
//
// This is the skeleton the order asked for, as a procedural rig on Aura's OWN mesh (her vertices, her texture, her light): a shoulder
// hinge along the body's length at the withers, and a wrist - the outer half of the wing curls further than the inner, as a real wing
// lags through its stroke. Every wing vertex (|z| >= 0.155, y > -0.2: the body's half-width is <= 0.13, the hooves sit at y -0.40) is
// turned about the hinge; the frames below are built once when the body loads and handed to monstermodels under their own ids
// (`mount-winged~up` ...), so the sprite cache, the lean, the front lift and the card ramp treat them as any body.
//   fold     Aura's own pose (mantled) - on the ground
//   up / midup / middown / down - the beat, chosen per mark from skyanim.wingPose's phase (its own rate and phase, never in unison)
//   glide    held open with a slight dihedral (skyanim's glide spells)
//   stoop    raised, swept back toward the tail and curled (the 0.35 s stoop at a talon grab)
// When this draws a mark's wings, skyanim's 2D wings step aside for it (one picture of a wing, never two). Knob: setWingRig(false) = 12.28.
// ============================================================================
import { wingPose } from './skyanim.js';

export const MARK = 'V1229_WING_RIG';
let ON = true;
export function setWingRig(v) { ON = !!v; return ON; }
export function wingRigOn() { return ON; }

export const BODY = 'mount-winged';
/** The rig, in the body's model space (MEASURED: wing_measure.py). */
export const RIG = Object.freeze({ hingeZ: 0.15, hingeY: 0.30, hingeX: 0.16, minZ: 0.155, minY: -0.2, span: 0.38, wristAt: 0.45 });
/** Degrees: raise turns the wing up about the hinge from Aura's mantle (tip -54 deg); wrist curls the outer half; sweep turns it toward the tail. */
export const FRAMES = Object.freeze({
  fold:    Object.freeze({ raise: 0, wrist: 0, sweep: 0 }),
  up:      Object.freeze({ raise: 82, wrist: 0, sweep: -6 }),   // 82, not more: the tips stay inside the sprite frame (renderSprite frames a unit-tall body)
  middown: Object.freeze({ raise: 62, wrist: 16, sweep: 0 }),
  down:    Object.freeze({ raise: 14, wrist: -4, sweep: 6 }),
  midup:   Object.freeze({ raise: 58, wrist: -26, sweep: 8 }),
  glide:   Object.freeze({ raise: 62, wrist: 4, sweep: 0 }),
  stoop:   Object.freeze({ raise: 48, wrist: -28, sweep: 38 }),
});
export const BEAT = Object.freeze(['up', 'middown', 'down', 'midup']);
export const idOf = (frame) => `${BODY}~${frame}`;

let state = 'idle';   // idle | done | failed
let built = 0;
export function status() { return { state, built, on: ON }; }

const rad = (d) => (d * Math.PI) / 180;
const smooth = (a) => (a <= 0 ? 0 : a >= 1 ? 1 : a * a * (3 - 2 * a));

/** One wing vertex (model space, z already folded to the right side: z >= 0) turned by a frame. Returns [x, y, z, angleX, sweep]. */
export function turn(x, y, z, F) {
  const dz = z - RIG.hingeZ, dy = y - RIG.hingeY;
  const r = Math.hypot(dz, dy);
  const curl = smooth((r - RIG.wristAt * RIG.span) / ((1 - RIG.wristAt) * RIG.span));
  const a = rad(F.raise + F.wrist * curl);
  const c = Math.cos(a), s = Math.sin(a);
  let z1 = dz * c - dy * s, y1 = dz * s + dy * c;
  let x1 = x - RIG.hingeX;
  const sw = rad(F.sweep * (0.35 + 0.65 * smooth(r / RIG.span)));
  if (sw) { const cs = Math.cos(sw), sn = Math.sin(sw); const xx = x1 * cs - z1 * sn; z1 = x1 * sn + z1 * cs; x1 = xx; }
  return [x1 + RIG.hingeX, y1 + RIG.hingeY, z1 + RIG.hingeZ, a, sw];
}

/** Is this model-space vertex one of the wing's? */
export function isWing(y, z) { return Math.abs(z) >= RIG.minZ && y > RIG.minY; }

function deform(THREE, wrap, F) {
  const out = wrap.clone(true);   // shares geometry and materials until each mesh's geometry is cloned below
  out.updateMatrixWorld(true);
  const root = out.children[0];
  if (!root) return null;
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  let moved = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.getAttribute) return;
    const geo = o.geometry.clone(); o.geometry = geo;
    const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);   // mesh -> the GLB's own space (what wing_measure.py measured)
    const relInv = rel.clone().invert();
    const nRel = new THREE.Matrix3().getNormalMatrix(rel), nInv = new THREE.Matrix3().getNormalMatrix(relInv);
    const P = geo.getAttribute('position'), N = geo.getAttribute('normal');
    for (let i = 0; i < P.count; i++) {
      v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(rel);
      if (!isWing(v.y, v.z)) continue;
      const side = v.z < 0 ? -1 : 1;
      const [x, y, z, a, sw] = turn(v.x, v.y, v.z * side, F);
      const p = new THREE.Vector3(x, y, z * side).applyMatrix4(relInv);
      P.setXYZ(i, p.x, p.y, p.z); moved++;
      if (N) {
        n.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nRel);
        let nz = n.z * side, ny = n.y; const c = Math.cos(a), s = Math.sin(a);
        const nz1 = nz * c - ny * s, ny1 = nz * s + ny * c; let nx = n.x; nz = nz1; ny = ny1;
        if (sw) { const cs = Math.cos(sw), sn = Math.sin(sw); const xx = nx * cs - nz * sn; nz = nx * sn + nz * cs; nx = xx; }
        n.set(nx, ny, nz * side).applyMatrix3(nInv).normalize();
        N.setXYZ(i, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = true; if (N) N.needsUpdate = true;
    if (geo.computeBoundingBox) geo.computeBoundingBox();
    if (geo.computeBoundingSphere) geo.computeBoundingSphere();
  });
  return moved > 0 ? out : null;
}

/** Build every frame once Aura's body is loaded (MM: monstermodels - three, groupOf, entryFor, adopt). True when the frames are in. */
export function ensure(MM) {
  if (!ON || !MM) return false;
  if (state === 'done') return true;
  if (state === 'failed') return false;
  const THREE = MM.three && MM.three();
  const base = MM.groupOf && MM.groupOf(BODY);
  if (!THREE || !base || !MM.adopt) { if (MM.loaded) MM.loaded(BODY); return false; }
  try {
    const entry = MM.entryFor(BODY);
    for (const name of Object.keys(FRAMES)) {
      const g = deform(THREE, base, FRAMES[name]);
      if (!g) { state = 'failed'; return false; }
      g.userData.height = base.userData.height; g.userData.width = base.userData.width; g.userData.triangles = base.userData.triangles;
      MM.adopt(idOf(name), g, entry);
      built++;
    }
    state = 'done';
    return true;
  } catch (_) { state = 'failed'; return false; }
}

/** The frame a mark is in: fold on the ground; the stoop at a grab; glide; else the beat by its phase. */
export function frameOf(u, k, t, lifted) {
  if (!lifted) return 'fold';
  const p = wingPose(u, k, t);
  if (!p) return 'glide';
  if (u && u._grabAt != null && t - u._grabAt >= 0 && t - u._grabAt < 0.35) return 'stoop';
  if (p.glide > 0.5) return 'glide';
  if (p.beat > 0.62) return 'up';
  if (p.beat < -0.62) return 'down';
  const falling = Math.cos(t * p.rate * Math.PI * 2 + p.phase0) < 0;
  return falling ? 'middown' : 'midup';
}

/** The body id a winged mark is drawn with (a frame of Aura's body), or the body itself when the rig is off or not built. */
export function bodyFor(MM, body, u, k, t) {
  if (!ON || body !== BODY || !ensure(MM)) return body;
  return idOf(frameOf(u, k, t, !!(u && u._skyLifted)));
}

/** Does the rig draw this unit's wings (so skyanim's 2D wings step aside)? */
export function drawsWings(u) {
  if (u && u._stageWinged) return true;   // V1246_FLYING_DRAGONS - 3D winged dragon/wyvern/amphiptere draws its own wings
  const b = u && u._fm && u._fm.v && u._fm.v.body;
  if (b && ALSO.some((f) => f(b))) return true;   // V1230_TRUE_BODIES - a true body draws its own wings
  return ON && state === 'done' && b === BODY;
}
// V1230_TRUE_BODIES - other bodies that draw their own wings (truebodies.js registers its test; no import back, no cycle)
const ALSO = [];
export function rigAlso(test) { if (typeof test === 'function' && !ALSO.includes(test)) ALSO.push(test); return ALSO.length; }

export function selfCheck() {
  const p = [];
  // the hinge does not move; a mantled tip (|z| 0.38, y 0.0) rises above the withers in 'up' and stays below in 'down'
  const h = turn(0.16, RIG.hingeY, RIG.hingeZ, FRAMES.up);
  if (Math.hypot(h[1] - RIG.hingeY, h[2] - RIG.hingeZ) > 1e-9) p.push('the hinge moved');
  const up = turn(0.15, 0.0, 0.38, FRAMES.up), down = turn(0.15, 0.0, 0.38, FRAMES.down), fold = turn(0.15, 0.0, 0.38, FRAMES.fold);
  if (!(up[1] > RIG.hingeY + 0.15)) p.push(`up does not raise the tip above the withers (${up[1].toFixed(3)})`);
  if (!(down[1] < RIG.hingeY)) p.push('down does not carry the tip below the withers');
  if (Math.abs(fold[1]) > 1e-9 || Math.abs(fold[2] - 0.38) > 1e-9) p.push("fold is not Aura's own pose");
  const st = turn(0.15, 0.0, 0.38, FRAMES.stoop);
  if (!(st[0] < 0.15 - 0.05)) p.push('the stoop does not sweep the tip toward the tail');
  // the wing keeps its length (a rigid turn about the hinge, the wrist only curls)
  const len = (q) => Math.hypot(q[1] - RIG.hingeY, q[2] - RIG.hingeZ, q[0] - RIG.hingeX);
  for (const f of ['up', 'middown', 'down', 'midup', 'glide']) { const q = turn(0.16, 0.0, 0.38, FRAMES[f]); if (Math.abs(len(q) - len([0.16, 0.0, 0.38])) > 0.02) p.push(`${f} stretches the wing`); }
  if (isWing(-0.40, 0.14) || isWing(0.1, 0.12) || !isWing(0.2, 0.25)) p.push('the wing selection takes a hoof or the torso, or misses the wing');
  if (BEAT.some((b) => !FRAMES[b])) p.push('a beat frame is missing');
  // frames by state
  const roc = { i: 3, mountId: 'roc', order: 'move', _skyLifted: true };
  if (frameOf(roc, 0, 1, false) !== 'fold') p.push('a grounded winged mount is not folded');
  roc._grabAt = 2; if (frameOf(roc, 0, 2.1, true) !== 'stoop') p.push('no stoop at the grab'); roc._grabAt = null;
  const seen = new Set(); for (let i = 0; i < 80; i++) seen.add(frameOf({ i: 3, mountId: 'roc', order: 'hold', _skyLifted: true }, 0, i * 0.037, true));
  for (const b of BEAT) if (!seen.has(b)) p.push(`the beat never reaches ${b}`);
  return p;
}
