// ============================================================================
// MONSTERMODELS - V1207_MODELS. The beasts' own bodies, in three dimensions.
//
// 12.06 (Grok) laid the stage: monsterstage.cast() names every non-humanoid on
// the field, counts the beasts that are really there, and left `model: null`
// on every row, "due: Aura AI Fable 5.2". This is that delivery. Aura's Fable
// 5.1 generated the meshes (text -> Tripo -> UE5 import -> glTF export), they
// sit in live/polyasset/models/<id>.glb, and models.json is the manifest the
// stage reads: an id with a row here has a body; an id without one keeps the
// 12.06 lit volume and stays on the hobble list (tools/models_plan.py).
//
// HOW IT DRAWS. The great field is a 2D canvas with a projected 2.5D camera
// (battlefield.project). A WebGL canvas layered over it could not sort against
// the painted soldiers. So each beast is rendered live, every frame it is on
// screen, by ONE offscreen three.js renderer into a small sprite - the model
// turned to the camera's heading and pitch, lit from the field's sun - and that
// sprite is drawn into the figure pass at the beast's own projected feet, in
// the same depth order as the men. A real model, a real camera, painter's
// order kept. Sprites are cached by (id, size bucket, heading bucket, hurt
// bucket) and re-rendered when the key changes.
//
// Never load-bearing: no WebGL, no three, no file -> paint() returns false and
// monsterstage.paint draws the body it drew in 12.06.
// ============================================================================

import { parseGLB, toGroup } from './glbmini.js';
import { creatureKind } from './bestiary.js';   // V1207_MODELS_ALIAS - 'goblins' -> 'goblin'
import * as KIT from '../polyasset/forms/bodykit.js';   // V1235_TAIL_RIG - the shelf's tail, worn on Aura's drake kit
import * as BATTLEOPT from './battleopt.js';   // V1244_SPRITE_OPT

export const MARK = 'V1207_MODELS';
export const MANIFEST_URL = './polyasset/models/models.json';
export const MODELS_DIR = './polyasset/models/';

let THREE = null;
let renderer = null, scene = null, camera = null, sun = null, fill = null;
let _glW = 0, _glH = 0;   // V1245_WEBGL_VIEWPORT - grow-only WebGL backing buffer size
let manifest = null;              // { id: { file, height, scale, by, when } }
const groups = new Map();         // id -> THREE.Group | null (null = failed)
const loading = new Map();        // id -> Promise
const sprites = new Map();        // key -> { canvas, w, h, footY }
let spriteOrder = [];
const SPRITE_CAP = 96;
const SPRITE_CAP_OPT = 320;   // V1244_SPRITE_OPT - true O(1) LRU cap for multi-beast fields
let state = 'idle';               // idle | opening | ready | off
let stats = { rendered: 0, cacheHits: 0, loaded: 0, failed: 0 };
// V1207_MODELS_ALIAS - begin opening at import (browser only); the first field then casts with bodies
if (typeof document !== 'undefined' && typeof fetch === 'function') { setTimeout(() => { try { open(); } catch (_) { /* the 2D bodies stand */ } }, 0); }

export function status() { return { state, three: !!THREE, manifest: manifest ? Object.keys(manifest).length : 0, loaded: stats.loaded, failed: stats.failed, rendered: stats.rendered, cacheHits: stats.cacheHits, sprites: sprites.size }; }

/** The manifest row for a stage id, or null. Synchronous; null until the manifest is in. */
/** V1207_MODELS_ALIAS - the manifest is keyed by the singular kind ('goblin'); a nest
 *  casts by its species ('goblins'). Resolve exact -> singular -> bestiary kind. */
export function resolveId(id) {
  if (id && DERIVED.has(id)) return id;   // V1230_TRUE_BODIES - a derived or built body is its own id
  if (!manifest || !id) return null;
  if (manifest[id]) return id;
  const k = String(id).toLowerCase();
  const sing = k.endsWith('ves') ? k.slice(0, -3) + 'f' : (k.endsWith('ies') ? k.slice(0, -3) + 'y' : (k.endsWith('s') ? k.slice(0, -1) : k));
  const irr = k.endsWith('men') ? k.slice(0, -3) + 'man' : null;   // V1212_BEASTMEN_BODY - 'beastmen' -> 'beastman' (the bestiary reads it as 'beast')
  if (irr && manifest[irr]) return irr;
  if (manifest[sing]) return sing;
  let kind = null;
  try { kind = creatureKind({ name: k }); } catch (_) { kind = null; }
  if (kind && kind !== 'beast' && manifest[kind]) return kind;
  return null;
}
// V1232_MODEL_FACING - LOOKED AT (12.32 facing_tour.js): each non-mount model's facing in its own space, as the turn (radians, painted
// at heading - yaw) that brings its head to +z, the mounts' way. +x-facing: -pi/2; -z-facing: pi; +z-facing or no facing: 0.
const PX = -Math.PI / 2, MZ = Math.PI;
export const MODEL_YAW = Object.freeze({
  beast: PX, beastman: PX, boggart: PX, bugbear: PX, cinder: PX, clerk: PX, construct: PX, gloam: PX, gnoll: PX, goblin: PX, graveregal: PX,
  hoarlevian: PX, hobgoblin: PX, jelly: PX, lizard: PX, oculant: PX, ogre: PX, rime: PX, sky: PX, uncolossus: PX, vine: PX, wisp: PX, wolf: PX, wraith: PX,
  'troop-bow': PX, 'troop-foot': PX, 'troop-horse': PX,
  'core-brute-slam': PX, 'core-brute-stomp': PX, 'core-human-brace': PX, 'core-human-sword': PX, 'core-human-throw': PX, 'core-human-walk': PX,
  'core-quad-crouch': PX, 'core-serpent-coil': PX, 'core-slight-scurry': PX, 'core-winged-dive': PX,
  pyrelisk: MZ, troglodyte: MZ, 'core-bestial-lunge': MZ, 'core-quad-pounce': MZ, 'core-serpent-strike': MZ, 'core-slight-throw': MZ,
  maulwyrm: 0, 'core-colossus-lean': 0, 'core-human-bow': 0, 'core-human-charge': 0, 'core-blob-surge': 0, 'core-human-fall': 0, 'core-human-poleaxe': 0,
});
let FACING_ON = true;
export function setModelFacing(v) { FACING_ON = !!v; return FACING_ON; }
export function modelFacingOn() { return FACING_ON; }
/** The turn a model needs to face its way (+z); 0 when off or not a model this table names (mount bodies: arcscenes.BODY_YAW). */
export function modelYaw(id) { return FACING_ON && id ? (MODEL_YAW[id] || 0) : 0; }
// V1229_WING_RIG - a body DERIVED in the browser from a loaded one (wingrig's frames of Aura's winged body): its own id, its source's row
const DERIVED = new Map();
/** Hand in a group built from a loaded body, under its own id; its manifest row is its source's. */
export function adopt(id, grp, entry) { if (!id || !grp) return false; groups.set(id, grp); DERIVED.set(id, Object.assign({}, entry || {}, { derived: true })); return true; }
// V1230_TRUE_BODIES - a body BUILT in the browser (truebodies.js): its row is known at once (hasModel), its group is built by
// build(THREE) the first time it is drawn, synchronously, once three is in.
const BUILDERS = new Map();
export function registerBuilder(id, entry, build) { if (!id || typeof build !== 'function') return false; BUILDERS.set(id, build); DERIVED.set(id, Object.assign({}, entry || {}, { derived: true, built: true })); return true; }
export function builtIds() { return Array.from(BUILDERS.keys()); }
// V1231_ALIAS_BODIES - a body that IS another loaded body under its own id and row (a mount drawn on a creature's model): named, not guessed
const ALIASES = new Map();
export function registerAlias(id, src, entry) { if (!id || !src) return false; ALIASES.set(id, src); DERIVED.set(id, Object.assign({}, entry || {}, { derived: true, alias: src })); return true; }
export function aliasOf(id) { return ALIASES.get(id) || null; }
/** The loaded, unit-height group of a body, or null (never starts a load). */
export function groupOf(id0) { const id = resolveId(id0) || id0; return groups.get(id) || null; }
export function entryFor(id) { if (DERIVED.has(id)) return DERIVED.get(id); const r = resolveId(id); return (r && manifest[r]) || null; }
export function hasModel(id) { return !!entryFor(id); }
/** V1221_FIELD_MOUNTS - is this body's group loaded? Starts the load when it is not; never draws. */
export function loaded(id0) { const id = resolveId(id0); if (!id) return false; const g = groups.get(id); if (g === undefined) { load(id); return false; } return !!g; }
export function manifestOf() { return manifest; }
/** Hand the manifest in directly (a node harness has no fetch of ./polyasset). */
export function useManifest(m) { manifest = (m && m.models) || m || {}; return Object.keys(manifest).length; }

/** Call once when a field opens. Fetches the manifest, imports three, makes the renderer. Idempotent. */
export async function open() {
  if (state === 'ready' || state === 'opening' || state === 'off') return state;
  state = 'opening';
  try {
    const res = await fetch(MANIFEST_URL);
    manifest = res.ok ? ((await res.json()).models || {}) : {};
  } catch (_) { manifest = {}; }
  try { THREE = await import('three'); } catch (_) { THREE = null; }
  if (!THREE || typeof document === 'undefined') { state = 'off'; return state; }
  try {
    const canvas = document.createElement('canvas');
    _glW = 512; _glH = 512;
    canvas.width = _glW; canvas.height = _glH;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(_glW, _glH, false);
    renderer.setClearColor(0x000000, 0);
    if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.05, 400);
    sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.position.set(-3, 6, 4); scene.add(sun);
    fill = new THREE.HemisphereLight(0xb8c8ff, 0x3a2e22, 0.9); scene.add(fill);
    state = 'ready';
  } catch (_) { state = 'off'; }
  return state;
}

/** Start loading a model; resolves the group or null. */
export function load(id0) {
  const id = resolveId(id0) || id0;   // V1207_MODELS_ALIAS
  if (groups.has(id)) return Promise.resolve(groups.get(id));
  if (loading.has(id)) return loading.get(id);
  if (ALIASES.has(id)) {   // V1231_ALIAS_BODIES - its source's group, under its own id
    const p = load(ALIASES.get(id)).then((grp) => { groups.set(id, grp || null); return grp || null; });
    loading.set(id, p);
    return p;
  }
  if (BUILDERS.has(id)) {   // V1230_TRUE_BODIES - built, not fetched
    if (!THREE) return Promise.resolve(null);
    let grp = null;
    try { grp = BUILDERS.get(id)(THREE) || null; } catch (_) { grp = null; }
    groups.set(id, grp); if (grp) stats.loaded++; else stats.failed++;
    return Promise.resolve(grp);
  }
  const e = entryFor(id);
  if (!e || !THREE) return Promise.resolve(null);
  const p = (async () => {
    try {
      const res = await fetch(MODELS_DIR + e.file);
      if (!res.ok) throw new Error(res.status);
      const grp = toGroup(THREE, parseGLB(await res.arrayBuffer()));
      if (!grp) throw new Error('no mesh');
      // normalise: unit height, so the field's hPx decides the size
      const h = grp.userData.height || 1;
      const wrap = new THREE.Group(); wrap.add(grp); wrap.scale.setScalar(1 / h);
      wrap.userData.height = 1; wrap.userData.width = (grp.userData.width || h) / h; wrap.userData.triangles = grp.userData.triangles;
      groups.set(id, wrap); stats.loaded++;
      if (id === 'mount-drake') attachKitTail(THREE, wrap);   // V1235_TAIL_RIG
      return wrap;
    } catch (_) { groups.set(id, null); stats.failed++; return null; }
  })();
  loading.set(id, p);
  return p;
}

/** Warm every model the field will need (call with the cast ids when a battle opens). */
export async function warm(ids) {
  await open();
  if (state !== 'ready') return 0;
  const want = Array.from(new Set((ids || []).filter(hasModel)));
  await Promise.all(want.map(load));
  return want.filter((id) => groups.get(id)).length;
}

const B_SIZE = 12, B_HEAD = Math.PI / 12, B_HURT = 0.25;
const keyOf = (id, hPx, heading, hurt, phase) => BATTLEOPT.optOn()
  ? `${id}|${Math.round(hPx / B_SIZE)}|${Math.round(heading / B_HEAD)}|${Math.round(hurt / B_HURT)}`   // V1244_SPRITE_OPT - breath phase applied as 2D tilt, 4x fewer WebGL renders
  : `${id}|${Math.round(hPx / B_SIZE)}|${Math.round(heading / B_HEAD)}|${Math.round(hurt / B_HURT)}|${Math.round(phase * 2) & 3}`;

/** V1208_SHARED_RENDERER - the one WebGL context, lent to fortmodels.js (a browser caps contexts; two renderers would starve the field).
 *  Renders `grp` (unit-height, feet at the origin) seen from `heading`/`pitch` into a canvas sprite. opts: { yaw: the group's own
 *  rotation about Y (a wall course lying along an angle), widthCap: max W/H (2.2 for a body, 6 for a course), fill: 0.8 }. */
export function three() { return THREE; }
export function isReady() { return state === 'ready'; }
// V1224_LEAN + V1226_FRONT_EDGES - a body on a slope is sheared along it before it is rendered (y' = y + lx * x + lz * z) AND
// its presented front edge is gently deformed upward so feet/skirts stay cleanly above steeply rising or curved surfaces.
export const LEAN_MAX = 0.85, LEAN_STEP = 0.085;
export const FRONT_LIFT_DEFAULT = 0.09, FRONT_LIFT_STEP = 0.04, FRONT_LIFT_MAX = 0.32;
/** A slope [gx, gz] (rise per unit along Three.js x and z) as the lean the renderer will use: clamped, stepped; null on the level. */
export function leanOf(slope) {
  if (!slope) return null;
  const step = (v) => Math.round(Math.max(-LEAN_MAX, Math.min(LEAN_MAX, +v || 0)) / LEAN_STEP) * LEAN_STEP;
  const lx = step(slope[0]), lz = step(slope[1]);
  return lx || lz ? [lx, lz] : null;
}
/** V1226_FRONT_EDGES - convert world slope [dh/dx, dh/dz] viewed from camHeading into Three.js group shear [lx, lz] for WebGL camera renderHeading. */
export function viewSlope(worldSlope, camHeading, renderHeading) {
  if (!worldSlope) return null;
  const cH = camHeading || 0, rH = renderHeading || 0;
  const gx = +worldSlope[0] || 0, gz = +worldSlope[1] || 0;
  const sR = gx * Math.cos(cH) - gz * Math.sin(cH);
  const sF = gx * Math.sin(cH) + gz * Math.cos(cH);
  return leanOf([sR * Math.cos(rH) - sF * Math.sin(rH), -sR * Math.sin(rH) - sF * Math.cos(rH)]);
}
export function frontLiftStep(lift) {
  const v = Math.max(0, Math.min(FRONT_LIFT_MAX, +lift || 0));
  return Math.round(v / FRONT_LIFT_STEP) * FRONT_LIFT_STEP;
}
const leanKey = (lean, fl = 0) => (lean ? `|L${Math.round(lean[0] / LEAN_STEP)},${Math.round(lean[1] / LEAN_STEP)}` : '') + (fl > 0.005 ? `|F${Math.round(fl / FRONT_LIFT_STEP)}` : '');
let leanFrame = null;
/** Put the body in the scene, inside the shearing frame when it leans. */
function addLeaning(grp, lean) {
  if (!lean) { scene.add(grp); return; }
  if (!leanFrame) { leanFrame = new THREE.Group(); leanFrame.matrixAutoUpdate = false; }
  while (leanFrame.children.length) leanFrame.remove(leanFrame.children[0]);   // V1226_FRONT_EDGES_FIX - never leak a prior building/beast inside leanFrame
  leanFrame.matrix.set(1, 0, 0, 0, lean[0], 1, lean[1], 0, 0, 0, 1, 0, 0, 0, 0, 1);   // row 2: y' = lx * x + y + lz * z
  leanFrame.matrixWorldNeedsUpdate = true;
  leanFrame.add(grp);
  scene.add(leanFrame);
}

function prepareViewport(W, H) {   // V1245_WEBGL_VIEWPORT - avoid destroying/reallocating the WebGL drawing buffer per sprite
  if (BATTLEOPT.optOn() && renderer.setViewport && renderer.setScissor && renderer.setScissorTest) {
    if (W > _glW || H > _glH) {
      _glW = Math.max(_glW || 512, W);
      _glH = Math.max(_glH || 512, H);
      renderer.setSize(_glW, _glH, false);
    }
    renderer.setViewport(0, 0, W, H);
    renderer.setScissor(0, 0, W, H);
    renderer.setScissorTest(true);
    return _glH - H;   // source Y in top-left 2D canvas coordinates for WebGL bottom-left viewport
  }
  if (renderer.setScissorTest) renderer.setScissorTest(false);
  renderer.setSize(W, H, false);
  _glW = W; _glH = H;
  return 0;
}

export function renderGroupSprite(grp, hPx, heading, pitch, opts = {}) {
  if (state !== 'ready' || !grp) return null;
  const H = Math.max(16, Math.min(512, Math.round(hPx * 1.25)));
  const W = Math.max(16, Math.min(1024, Math.round(H * Math.max(1, Math.min(opts.widthCap || 2.2, grp.userData.width || 1)))));
  const srcY = prepareViewport(W, H);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const fov = (camera.fov * Math.PI) / 180;
  const dist = (0.5 / Math.tan(fov / 2)) / (opts.fill || 0.8) * Math.max(1, (W / H) / 1.6);
  const p = Math.max(0.15, Math.min(1.35, pitch || 0.6));
  camera.position.set(Math.sin(heading) * Math.cos(p) * dist, 0.5 + Math.sin(p) * dist, Math.cos(heading) * Math.cos(p) * dist);
  camera.lookAt(0, 0.48, 0);
  sun.position.set(Math.sin(heading - 0.9) * 4, 6, Math.cos(heading - 0.9) * 4);
  while (scene.children.length > 2) scene.remove(scene.children[2]);
  if (grp.parent) grp.parent.remove(grp);
  grp.rotation.set(0, opts.yaw || 0, 0);
  grp.position.set(0, 0, 0);
  deformFrontEdge(grp, heading, frontLiftStep(opts.frontLift != null ? opts.frontLift : (opts.slope ? FRONT_LIFT_DEFAULT : 0)));   // V1226_FRONT_EDGES_FIX
  addLeaning(grp, leanOf(opts.slope));   // V1224_LEAN
  renderer.render(scene, camera);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cctx = c.getContext('2d');
  if (opts.exposure && opts.exposure !== 1) cctx.filter = `brightness(${opts.exposure.toFixed(2)})`;   // V1245_CIVIL_NOBLUR
  cctx.drawImage(renderer.domElement, 0, srcY, W, H, 0, 0, W, H);
  if (opts.exposure && opts.exposure !== 1) cctx.filter = 'none';
  stats.rendered++;
  const v = new THREE.Vector3(0, 0, 0).project(camera);
  return { canvas: c, w: W, h: H, footY: ((1 - v.y) / 2) * H, bakedExposure: !!(opts.exposure && opts.exposure !== 1) };
}

/** V1226_FRONT_EDGES - deform vertices on the presented front side (toward WebGL camera at `heading`) upward a little
 *  while leaving rear areas anchored, so skirts/toes/plinths on slopes & curved hills stay cleanly above the surface. */
const DEFORM_HEAD = Math.PI / 4;   // V1245_DEFORM_FAST - 45-deg bucket for gentle front skirt lift
function deformFrontEdge(grp, heading, frontLift) {
  if (!THREE || !grp || !grp.traverse) return;
  const lift = frontLiftStep(frontLift);
  const opt = BATTLEOPT.optOn();
  if (opt && !(lift > 0.001) && !grp.userData._deformed) return;   // V1244_SPRITE_OPT - skip vertex traverse when flat & undeformed
  const hBucket = opt ? Math.round((heading || 0) / DEFORM_HEAD) : Math.round((heading || 0) * 12);
  const key = `${hBucket}|${Math.round((grp.rotation ? grp.rotation.y : 0) * 6)}|${Math.round(lift / FRONT_LIFT_STEP)}`;
  if (grp.userData._deformKey === key) return;
  grp.userData._deformKey = key;
  grp.userData._deformed = lift > 0.001;
  grp.updateMatrixWorld(true);
  const hEff = opt ? hBucket * DEFORM_HEAD : (heading || 0);
  const cx = Math.sin(hEff), cz = Math.cos(hEff);
  const radius = Math.max(0.32, (grp.userData.width || 1) * 0.55);
  const invR = 1 / radius;
  const inv = new THREE.Matrix4();
  grp.traverse((child) => {
    if (!child || !child.isMesh || !child.geometry || !child.geometry.attributes || !child.geometry.attributes.position) return;
    const pos = child.geometry.attributes.position;
    if (!child.userData._origPos) child.userData._origPos = new Float32Array(pos.array);
    const orig = child.userData._origPos, arr = pos.array;
    if (!(lift > 0.001)) {
      arr.set(orig);
      pos.needsUpdate = true;
      return;
    }
    // V1245_DEFORM_FAST - exact affine reduction: inv * (wp + [0, dy, 0]) == orig + dy * invColY
    const m = child.matrixWorld.elements;
    inv.copy(child.matrixWorld).invert();
    const im = inv.elements;
    const tx = m[0] * cx + m[2] * cz, ty = m[4] * cx + m[6] * cz, tz = m[8] * cx + m[10] * cz, t0 = m[12] * cx + m[14] * cz;
    const m1 = m[1], m5 = m[5], m9 = m[9], m13 = m[13];
    const im4 = im[4], im5 = im[5], im6 = im[6];
    for (let i = 0, len = orig.length; i < len; i += 3) {
      const ox = orig[i], oy = orig[i + 1], oz = orig[i + 2];
      const toward = tx * ox + ty * oy + tz * oz + t0;
      if (toward > 0) {
        let f = toward * invR; if (f > 1) f = 1;
        const wy = m1 * ox + m5 * oy + m9 * oz + m13;
        let vW = 1.05 - wy * 0.65; if (vW < 0.25) vW = 0.25; else if (vW > 1) vW = 1;
        const dy = lift * f * f * vW;
        arr[i] = ox + dy * im4; arr[i + 1] = oy + dy * im5; arr[i + 2] = oz + dy * im6;
      } else {
        arr[i] = ox; arr[i + 1] = oy; arr[i + 2] = oz;
      }
    }
    pos.needsUpdate = true;
  });
}

function attachKitTail(T, wrap) {
  // Aura's mount-drake faces -z in its own space (arcscenes yaw PI brings the head to +z), so the rear is +z.
  if (!wrap || !T || !KIT.buildTail || wrap.getObjectByName('tail:root')) return;
  wrap.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(wrap);
  const depth = Math.max(0.2, b.max.z - b.min.z), height = Math.max(0.2, b.max.y - b.min.y);
  const coat = new T.MeshStandardMaterial({ color: 0x6a3a28, roughness: 0.72 });
  const bone = new T.MeshStandardMaterial({ color: 0xefe3c4, roughness: 0.4 });
  wrap.add(KIT.buildTail(T, coat, {
    root: [0, b.min.y + height * 0.42, b.max.z - depth * 0.06],
    dir: [0, -0.12, 1], len: Math.min(0.72, depth * 0.9), segs: 8, radii: [0.05, 0.012], tip: 'spade', droop: 8,
  }, bone));
  KIT.poseTail(wrap, KIT.TAIL_POSES.rest);
}
function renderSprite(id, grp, hPx, heading, pitch, hurt, phase, lean, frontLift = 0, tailPose = null, willRamp = false) {
  const k = Math.max(1, Math.min(2, (grp.userData && grp.userData.frame) || 1));   // V1230_TRUE_BODIES - a taller frame (a raised wing); 1 = as before
  const H0 = Math.max(16, Math.min(512, Math.round(hPx * 1.25)));
  const H = k > 1 ? Math.min(1024, Math.round(H0 * k)) : H0;
  const W = Math.max(16, Math.min(k > 1 ? 1024 : 512, Math.round(H0 * Math.max(1, Math.min(2.2, grp.userData.width || 1)))));
  const srcY = prepareViewport(W, H);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  // the camera: as far as it takes a unit-tall body to fill ~80% of the frame, pitched like the field's eye
  const fov = (camera.fov * Math.PI) / 180;
  const dist = (0.5 / Math.tan(fov / 2)) / 0.8 * (H / H0);   // V1230_TRUE_BODIES - as far again as the frame is taller: the same px per body height
  const p = Math.max(0.15, Math.min(1.35, pitch || 0.6));
  const lift = 0.625 * (H / H0 - 1);   // the frame's foot stays where it was; it grows upward
  camera.position.set(Math.sin(heading) * Math.cos(p) * dist, 0.5 + lift + Math.sin(p) * dist, Math.cos(heading) * Math.cos(p) * dist);
  camera.lookAt(0, 0.48 + lift, 0);
  sun.position.set(Math.sin(heading - 0.9) * 4, 6, Math.cos(heading - 0.9) * 4);
  while (scene.children.length > 2) scene.remove(scene.children[2]);
  if (grp.parent) grp.parent.remove(grp);
  grp.rotation.y = 0;
  grp.position.set(0, -Math.max(0, Math.min(1, hurt)) * 0.06, 0);
  grp.rotation.z = BATTLEOPT.optOn() ? 0 : Math.sin(phase || 0) * 0.02;   // V1244_SPRITE_OPT - breath tilt in 2D
  deformFrontEdge(grp, heading, frontLift);   // V1226_FRONT_EDGES_FIX
  addLeaning(grp, lean);   // V1224_LEAN
  if (tailPose && grp.getObjectByName('tail:root')) KIT.poseTail(grp, tailPose);   // V1235_TAIL_POSE
  renderer.render(scene, camera);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cctx = willRamp ? c.getContext('2d', { willReadFrequently: true }) : c.getContext('2d');
  cctx.drawImage(renderer.domElement, 0, srcY, W, H, 0, 0, W, H);
  stats.rendered++;
  // where the feet sit in the sprite: project the origin
  const v = new THREE.Vector3(0, 0, 0).project(camera);
  const footY = ((1 - v.y) / 2) * H;
  return { canvas: c, w: W, h: H, footY, unit: 0.8 * H0, k: H / H0 };   // V1230_TRUE_BODIES - unit: the px of one body height
}

function sprite(id, grp, hPx, heading, pitch, hurt, phase, lean, frontLift = 0, ramp = null, tailPose = null) {   // V1243_EVERY_BEAST / V1246_MONSTER_TAILS
  const fl = frontLiftStep(frontLift);
  const tkey = tailPose ? `|tail${tailPose.name || 'p'}${Math.round(((tailPose.phase != null ? tailPose.phase : tailPose.wave) || 0) * 4)}` : '';
  const key = keyOf(id, hPx, heading, hurt, phase) + leanKey(lean, fl) + (ramp ? '|R' + ramp.key : '') + tkey;
  let s = sprites.get(key);
  if (s) {
    stats.cacheHits++;
    if (BATTLEOPT.optOn()) { sprites.delete(key); sprites.set(key, s); }   // V1244_SPRITE_OPT - O(1) LRU touch
    return s;
  }
  s = renderSprite(id, grp, hPx, heading, pitch, hurt, phase, lean, fl, tailPose, !!ramp);
  if (ramp && s) { s = rampSprite(s, ramp, id) || s; stats.ramped = (stats.ramped | 0) + 1; }
  sprites.set(key, s);
  if (BATTLEOPT.optOn()) {
    while (sprites.size > SPRITE_CAP_OPT) sprites.delete(sprites.keys().next().value);
  } else {
    spriteOrder.push(key);
    while (spriteOrder.length > SPRITE_CAP) sprites.delete(spriteOrder.shift());
  }
  return s;
}

/**
 * Draw the beast's body at its projected feet (x, y) with the man-height hPx
 * the field computed. cam is the field camera (heading, pitch). Returns true
 * when a model was drawn; false hands the figure back to monsterstage.paint.
 */
// V1247_MONSTER_FACING - staged monsters, flying dragons & Edge Beasts turn with u.heading (knob off = 12.46: dir sign only)
let MONSTER_FACING = true;
export function setMonsterFacing(v) { MONSTER_FACING = !!v; return MONSTER_FACING; }
export function monsterFacingOn() { return MONSTER_FACING; }

export function paint(ctx, cast, x, y, hPx, cam, u, t, hurt, phase) {
  if (!ctx || !cast || !(hPx > 0) || state !== 'ready') return false;
  const id = resolveId(cast.bodyFrame || cast.id);   // V1207_MODELS_ALIAS / V1246_FLYING_DRAGONS
  if (!id) return false;
  const grp = groups.get(id);
  if (grp === undefined) { load(id); return false; }
  if (!grp) return false;
  const e = entryFor(id);
  const tall = cast.menTall || (e && e.height) || 1.6;   // in men; V1212_LORE_STATURE - the doctrine's stature (cast.menTall), the manifest's only as the fallback
  const cap = cast.edge ? 560 : hPx * 3.6;
  const H = Math.max(6, Math.min(hPx * tall, cap));
  // V1247_MONSTER_FACING / V1247_MONSTER_CHIRALITY - right-handed Three.js screen-X of +z is -sin(H), matching battlefield rx = sin(u.heading - cam.heading) via H = u.heading - cam.heading + PI
  const heading = (MONSTER_FACING && u && Number.isFinite(u.heading))
    ? (u.heading - ((cam && cam.heading) || 0) + Math.PI - modelYaw(id))
    : (((cam && cam.heading) || 0) + ((u && u.dir < 0) ? Math.PI : 0) + Math.PI - modelYaw(id));
  // V1224_LEAN + V1226_FRONT_EDGES - world slope projected into Three.js frame + front-edge clearance
  const lean = viewSlope(u && u._groundSlope, (cam && cam.heading) || 0, heading);
  const fl = FRONT_LIFT_DEFAULT + ((u && u._frontRise) || 0);
  const s = sprite(id, grp, H, heading, (cam && cam.pitch) || 0.6, hurt || 0, phase || 0, lean, fl, cast.ramp || null, cast.tailPose || null);
  const scale = H / (s.unit || s.h * 0.8);   // V1230_TRUE_BODIES
  const w = s.w * scale, h = s.h * scale;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.33)';
  ctx.beginPath(); ctx.ellipse(x, y, (w / (s.k || 1)) * 0.34, Math.max(2, (h / (s.k || 1)) * 0.045), 0, 0, Math.PI * 2); ctx.fill();
  if (BATTLEOPT.optOn() && phase) {
    const tilt = Math.sin(phase) * 0.02;
    ctx.translate(x, y); ctx.rotate(tilt);
    ctx.drawImage(s.canvas, -w / 2, -s.footY * scale, w, h);
  } else {
    ctx.drawImage(s.canvas, x - w / 2, y - s.footY * scale, w, h);
  }
  ctx.restore();
  return true;
}

// ---- V1212_GESTURE_CORES - the posed bodies. gesturecore.js decides the pose; this draws it through the one renderer. ----------
// A pose is at most two layers: the creature's own identity sprite (core: null) and a featureless core (core-<plan>-<pose>)
// rendered exactly like an identity, then tinted to the creature (multiply, masked by its own alpha) and cached apart from the
// identities so a busy field cannot evict its bodies. A core not loaded yet makes the whole pose the identity alone, carrying
// the pose's lift and stretch, so a blow never blinks out.
const poseSprites = new Map();
let poseOrder = [];
const POSE_CAP = 256;   // V1229_WING_RIG - a winged body has seven frames; 128 thrashed a field of flyers
const POSE_CAP_OPT = 384;   // V1244_SPRITE_OPT - O(1) LRU cap
const dominant = new Map();       // identity id -> '#rrggbb', sampled once from its first sprite (the "colour at ingest", at runtime)
export function poseStatus() { return { sprites: poseSprites.size, tints: dominant.size, posed: stats.posed | 0, cores: stats.cores | 0 }; }

function liftHex(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return '#' + [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.round(c + (255 - c) * a).toString(16).padStart(2, '0')).join('');
}

/** V1212_CORE_TINT - a colour's hue at full value: scaled so its brightest channel is 255 (a multiply then tints without darkening). */
function hueHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const v = parseInt(m[1], 16), ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255], top = Math.max(1, ...ch);
  return '#' + ch.map((c) => Math.round((c * 255) / top).toString(16).padStart(2, '0')).join('');
}

/** The identity body's dominant colour: the mean of its opaque pixels, sampled once from a rendered sprite. */
function dominantOf(id, s) {
  if (dominant.has(id)) return dominant.get(id);
  let hex = null;
  try {
    const W = 24, H = 24;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(s.canvas, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 160) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (n > 8) hex = '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  } catch (_) { hex = null; }
  dominant.set(id, hex);
  return hex;
}

// V1229_CARD_RAMP - the card's colour on Aura's form: a rendered body's luminance mapped through its card's tonal ramp (mountramp.js,
// darkest first). Each body is calibrated ONCE (its 4th and 97th luminance percentiles over its opaque pixels, at its first render),
// so its frames and headings share one mapping and nothing flickers between them.
const RAMP_CAL = new Map();
const RAMP_LUT = new Map();   // V1245_RAMP_LUT - 256-entry RGB lookup table per (calId, ramp.key)
function buildRampLut(cal, ramp) {
  const S = ramp.rgb, nb = S.length, q = cal.q;
  const lut = new Uint8Array(256 * 3);
  for (let L = 0; L < 256; L++) {
    let j = 0; while (j < nb - 1 && L >= q[j + 1]) j++;
    const w = Math.max(0, Math.min(1, (L - q[j]) / Math.max(1e-6, q[j + 1] - q[j])));
    const f = Math.max(0, Math.min(nb - 1, j + w - 0.5)), a = Math.min(nb - 2, f | 0), t = f - a, A = S[a], B = S[a + 1];
    const o = L * 3;
    lut[o] = Math.max(0, Math.min(255, Math.round(A[0] + (B[0] - A[0]) * t)));
    lut[o + 1] = Math.max(0, Math.min(255, Math.round(A[1] + (B[1] - A[1]) * t)));
    lut[o + 2] = Math.max(0, Math.min(255, Math.round(A[2] + (B[2] - A[2]) * t)));
  }
  return lut;
}
function rampSprite(raw, ramp, calId) {
  try {
    const opt = BATTLEOPT.optOn();
    let c, x;
    if (opt) {   // V1245_RAMP_LUT - transform raw.canvas in-place (zero extra canvas / drawImage)
      c = raw.canvas;
      x = c.getContext('2d', { willReadFrequently: true });
    } else {
      c = document.createElement('canvas'); c.width = raw.w; c.height = raw.h;
      x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(raw.canvas, 0, 0);
    }
    const im = x.getImageData(0, 0, raw.w, raw.h), d = im.data;
    let cal = RAMP_CAL.get(calId);
    if (!cal) {
      const L = [];
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 160) L.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      if (L.length < 32) return null;
      L.sort((a, b) => a - b);
      const nb = ramp.rgb.length, q = [];   // V1229_RAMP_MATCH - the body's own equal-count luminance bands (as the card's stops are)
      for (let k = 0; k <= nb; k++) q.push(L[Math.min(L.length - 1, Math.floor(L.length * (0.04 + 0.93 * k / nb)))]);
      cal = { q };
      RAMP_CAL.set(calId, cal);
    }
    const kp = ramp.keep || 0;
    if (opt) {
      const lkey = `${calId}|${ramp.key}`;
      let lut = RAMP_LUT.get(lkey);
      if (!lut) {
        lut = buildRampLut(cal, ramp);
        RAMP_LUT.set(lkey, lut);
        if (RAMP_LUT.size > 512) RAMP_LUT.delete(RAMP_LUT.keys().next().value);
      }
      if (kp > 0) {
        const ikp = 1 - kp;
        for (let i = 0, len = d.length; i < len; i += 4) {
          if (!d[i + 3]) continue;
          const o = ((77 * d[i] + 150 * d[i + 1] + 29 * d[i + 2]) >> 8) * 3;
          d[i] = lut[o] * ikp + d[i] * kp;
          d[i + 1] = lut[o + 1] * ikp + d[i + 1] * kp;
          d[i + 2] = lut[o + 2] * ikp + d[i + 2] * kp;
        }
      } else {
        for (let i = 0, len = d.length; i < len; i += 4) {
          if (!d[i + 3]) continue;
          const o = ((77 * d[i] + 150 * d[i + 1] + 29 * d[i + 2]) >> 8) * 3;
          d[i] = lut[o]; d[i + 1] = lut[o + 1]; d[i + 2] = lut[o + 2];
        }
      }
    } else {
      const S = ramp.rgb, nb = S.length, q = cal.q;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        let j = 0; while (j < nb - 1 && L >= q[j + 1]) j++;
        const w = Math.max(0, Math.min(1, (L - q[j]) / Math.max(1e-6, q[j + 1] - q[j])));
        const f = Math.max(0, Math.min(nb - 1, j + w - 0.5)), a = Math.min(nb - 2, f | 0), t = f - a, A = S[a], B = S[a + 1];
        d[i] = (A[0] + (B[0] - A[0]) * t) * (1 - kp) + d[i] * kp; d[i + 1] = (A[1] + (B[1] - A[1]) * t) * (1 - kp) + d[i + 1] * kp; d[i + 2] = (A[2] + (B[2] - A[2]) * t) * (1 - kp) + d[i + 2] * kp;
      }
    }
    x.putImageData(im, 0, 0);
    return { canvas: c, w: raw.w, h: raw.h, footY: raw.footY, unit: raw.unit, k: raw.k };   // V1230_TRUE_BODIES
  } catch (_) { return null; }
}
/** A core rendered like an identity, then tinted (or, V1229_CARD_RAMP, mapped through a card's ramp); null until its file is in. */
function poseSprite(coreId, H, heading, pitch, tint, lean = null, frontLift = 0, ramp = null, tailPose = null) {
  const rid = resolveId(coreId) || coreId;   // V1231_ALIAS_BODIES - looked up by what it resolves to (12.21-12.30 looked up the bare id: never found)
  let grp = groups.get(rid);
  if (grp === undefined) { load(rid); grp = groups.get(rid); if (grp === undefined) return null; }   // V1230_TRUE_BODIES - a built body is in at once
  if (!grp) return null;
  const fl = frontLiftStep(frontLift);
  const tkey = tailPose ? `|tail${tailPose.name || 'p'}${Math.round(((tailPose.phase != null ? tailPose.phase : tailPose.wave) || 0) * 4)}` : '';
  const key = `${coreId}|${Math.round(H / B_SIZE)}|${Math.round(heading / B_HEAD)}|${tint || ''}${leanKey(lean, fl)}` + (ramp ? '|R' + ramp.key : '') + tkey;   // V1229_CARD_RAMP / V1235_TAIL_POSE
  let s = poseSprites.get(key);
  if (s) {
    stats.cacheHits++;
    if (BATTLEOPT.optOn()) { poseSprites.delete(key); poseSprites.set(key, s); }   // V1244_SPRITE_OPT - O(1) LRU touch
    return s;
  }
  const raw = renderSprite(coreId, grp, H, heading, pitch, 0, 0, lean, fl, tailPose, !!ramp);
  s = raw;
  if (tint) {
    try {
      const c = document.createElement('canvas'); c.width = raw.w; c.height = raw.h;
      const x = c.getContext('2d');
      x.drawImage(raw.canvas, 0, 0);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = tint; x.fillRect(0, 0, raw.w, raw.h);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(raw.canvas, 0, 0);
      s = { canvas: c, w: raw.w, h: raw.h, footY: raw.footY, unit: raw.unit, k: raw.k };   // V1230_TRUE_BODIES
    } catch (_) { s = raw; }
  }
  if (ramp) s = rampSprite(raw, ramp, String(coreId).split('~')[0]) || s;   // V1229_CARD_RAMP - one calibration for a body and its frames
  poseSprites.set(key, s);
  if (BATTLEOPT.optOn()) {
    while (poseSprites.size > POSE_CAP_OPT) poseSprites.delete(poseSprites.keys().next().value);
  } else {
    poseOrder.push(key);
    while (poseOrder.length > POSE_CAP) poseSprites.delete(poseOrder.shift());
  }
  return s;
}

/** One layer: feet at (x, y), H tall on screen; dy in body-heights (negative up), rot about the body's middle, flip mirrors. */
function blitLayer(ctx, s, x, y, H, L) {
  const scale = H / (s.unit || s.h * 0.8);   // V1230_TRUE_BODIES - the sprite's own px per body height
  const w = s.w * scale, h = s.h * scale;
  ctx.save();
  const a0 = typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1;
  ctx.globalAlpha = a0 * (L.alpha == null ? 1 : L.alpha);
  ctx.translate(x, y + (L.dy || 0) * H);
  if (L.rot) { const cy = -H * 0.45; ctx.translate(0, cy); ctx.rotate(L.rot); ctx.translate(0, -cy); }
  ctx.scale((L.flip ? -1 : 1) * (L.sx || 1), L.sy || 1);
  ctx.drawImage(s.canvas, -w / 2, -s.footY * scale, w, h);
  ctx.restore();
}

/**
 * Draw a posed creature (gesturecore.pose's layers) at its projected feet. Same size, heading and shadow as paint();
 * returns false when the identity is not in yet (the caller falls to paint(), then to monsterstage's 2D body).
 */
// V1238_POSE_ON_IDENTITY - the high-detail identity takes the core's posture as its own deformation (gesturecore.DEFORM,
// interpolated by the same envelope) instead of cross-fading to the crude core sprite at the blow. Off = 12.37's fade.
let POSE_IDENTITY = true;
export function setPoseOnIdentity(v) { POSE_IDENTITY = !!v; return POSE_IDENTITY; }
export function poseOnIdentity() { return POSE_IDENTITY; }
export function paintPose(ctx, cast, x, y, hPx, cam, u, t, hurt, phase, pose) {
  if (!ctx || !cast || !pose || !pose.layers || !pose.layers.length || !(hPx > 0) || state !== 'ready') return false;
  const id = resolveId(cast.bodyFrame || cast.id);   // V1246_FLYING_DRAGONS
  if (!id) return false;
  const grp = groups.get(id);
  if (grp === undefined) { load(id); return false; }
  if (!grp) return false;
  const e = entryFor(id);
  const tall = cast.menTall || (e && e.height) || 1.6;   // V1212_LORE_STATURE - one stature with paint()
  const cap = cast.edge ? 560 : hPx * 3.6;
  const H = Math.max(6, Math.min(hPx * tall, cap));
  const heading = (MONSTER_FACING && u && Number.isFinite(u.heading))
    ? (u.heading - ((cam && cam.heading) || 0) + Math.PI - modelYaw(id))
    : (((cam && cam.heading) || 0) + ((u && u.dir < 0) ? Math.PI : 0) + Math.PI - modelYaw(id));   // V1247_MONSTER_CHIRALITY
  const pitch = (cam && cam.pitch) || 0.6;
  const lean = viewSlope(u && u._groundSlope, (cam && cam.heading) || 0, heading);
  const fl = FRONT_LIFT_DEFAULT + ((u && u._frontRise) || 0);
  const rest = sprite(id, grp, H, heading, pitch, hurt || 0, phase || 0, lean, fl, cast.ramp || null, cast.tailPose || null);   // V1243_EVERY_BEAST / V1246_MONSTER_TAILS
  if (BATTLEOPT.optOn() && POSE_IDENTITY && pose.deform) {   // V1244_SPRITE_OPT - fast-path: skip unused dominantOf() and core poseSprite() renders!
    BATTLEOPT.notePoseCoreSkipped();
    const scale = H / (rest.h * 0.8);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.33)';
    ctx.beginPath(); ctx.ellipse(x, y, rest.w * scale * 0.34, Math.max(2, rest.h * scale * 0.045), 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const L0 = pose.layers[0] || {}, D = pose.deform;
    blitLayer(ctx, rest, x, y, H, { core: null, alpha: 1, flip: !!L0.flip, dy: (L0.dy || 0) + (D.dy || 0), sx: (L0.sx || 1) * (D.sx || 1), sy: (L0.sy || 1) * (D.sy || 1), rot: (L0.rot || 0) + (D.rot || 0), pivot: 'feet', ratio: 1 });
    stats.posed = (stats.posed | 0) + 1; stats.poseIdentity = (stats.poseIdentity | 0) + 1;
    return true;
  }
  const tint = liftHex(hueHex(dominantOf(id, rest) || cast.color), 0.15);   // V1212_CORE_TINT - the creature's hue at full value, not its darkness
  let drawn = [], missing = false;
  for (const L of pose.layers) {
    if (!(L.alpha > 0.01)) continue;
    if (!L.core) { drawn.push({ s: rest, H, L }); continue; }
    const Hc = H * (L.ratio || 1);
    const s = poseSprite(L.core, Hc, heading + modelYaw(id) - modelYaw(L.core), pitch, tint, lean, fl);   // V1232_MODEL_FACING - each core by its own facing
    if (s) drawn.push({ s, H: Hc, L }); else missing = true;
  }
  if (missing || !drawn.length) drawn = [{ s: rest, H, L: Object.assign({}, pose.layers[0], { core: null, alpha: 1, flip: false }) }];
  const scale = H / (rest.h * 0.8);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.33)';
  ctx.beginPath(); ctx.ellipse(x, y, rest.w * scale * 0.34, Math.max(2, rest.h * scale * 0.045), 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (POSE_IDENTITY && pose.deform) {   // V1238_POSE_ON_IDENTITY - one body, posed: the identity under the gesture's deformation
    const L0 = pose.layers[0] || {}, D = pose.deform;
    blitLayer(ctx, rest, x, y, H, { core: null, alpha: 1, flip: !!L0.flip, dy: (L0.dy || 0) + (D.dy || 0), sx: (L0.sx || 1) * (D.sx || 1), sy: (L0.sy || 1) * (D.sy || 1), rot: (L0.rot || 0) + (D.rot || 0), pivot: 'feet', ratio: 1 });
    stats.posed = (stats.posed | 0) + 1; stats.poseIdentity = (stats.poseIdentity | 0) + 1;
    return true;
  }
  for (const d of drawn) blitLayer(ctx, d.s, x, y, d.H, d.L);
  stats.posed = (stats.posed | 0) + 1;
  if (!missing && drawn.some((d) => d.L.core)) stats.cores = (stats.cores | 0) + 1;
  return true;
}

/** One core at a screen point (feet at x, y), tinted, turned about its middle: THE TOSS's tumbling man. False until loaded. */
export function paintCore(ctx, coreId, x, y, H, opts = {}) {
  if (!ctx || state !== 'ready' || !(H > 0)) return false;
  const rHead = opts.heading != null ? opts.heading : Math.PI * 0.5;
  const lean = opts.slope ? viewSlope(opts.slope, opts.camHeading || 0, rHead) : null;
  const fl = opts.frontLift != null ? opts.frontLift : (opts.slope ? FRONT_LIFT_DEFAULT : 0);
  const s = poseSprite(coreId, Math.max(6, H), rHead, opts.pitch || 0.5, opts.tint && !opts.ramp ? liftHex(opts.tint, 0.3) : null, lean, fl, opts.ramp || null, opts.tailPose || null);   // V1229_CARD_RAMP / V1235_TAIL_POSE
  if (!s) return false;
  blitLayer(ctx, s, x, y, H, { alpha: opts.alpha == null ? 1 : opts.alpha, rot: opts.rot || 0, flip: !!opts.flip, dy: opts.dy || 0, sx: opts.sx || 1, sy: opts.sy || 1 });   // V1239_POSE_MOUNTS - a caller may deform the body it paints
  stats.cores = (stats.cores | 0) + 1;
  return true;
}

/** V1207_SELFCHECK_SHAPE - the house runner (tools/selfcheck.mjs) wants problems[]; the harness wants the report string. */
export function selfCheck() {
  try { selfCheckReport(); return []; } catch (e) { return [String((e && e.message) || e)]; }
}
export function selfCheckReport() {
  const k1 = keyOf('x', 40, 0.02, 0, 0), k2 = keyOf('x', 41, 0.05, 0.1, 0.2), k3 = keyOf('x', 90, 0.02, 0, 0);
  if (k1 !== k2) throw new Error('monstermodels: near keys share a sprite');
  if (k1 === k3) throw new Error('monstermodels: a far bigger body is its own sprite');
  if (paint(null, { id: 'oculant' }, 0, 0, 10, null, null, 0, 0, 0) !== false) throw new Error('monstermodels: no ctx paints nothing');
  // V1212_GESTURE_CORES - headless, a pose and a core draw nothing and say so
  if (paintPose(null, { id: 'gnoll' }, 0, 0, 10, null, null, 0, 0, 0, { layers: [{ core: null, alpha: 1 }] }) !== false) throw new Error('monstermodels: no ctx poses nothing');
  if (paintCore(null, 'core-human-fall', 0, 0, 10) !== false) throw new Error('monstermodels: no ctx tumbles nothing');
  if (liftHex('#000000', 0.5) !== '#808080' || liftHex('rgb(1,2,3)', 0.5) !== null) throw new Error('monstermodels: liftHex');
  if (hueHex('#563f2a') !== '#ffbb7d' || hueHex('#000000') !== '#000000' || hueHex('x') !== null) throw new Error('monstermodels: hueHex');   // V1212_CORE_TINT
  if (!(LEAN_MAX >= 0.8)) throw new Error('monstermodels: LEAN_MAX must hold steep slopes');
  const vs0 = viewSlope([0.5, 0.4], 0, 0), vsPi = viewSlope([0.5, 0.4], 0, Math.PI);
  if (!vs0 || !vsPi || !(vs0[0] > 0 && vs0[1] < 0) || !(vsPi[0] < 0 && vsPi[1] > 0)) throw new Error('monstermodels: viewSlope sign');
  if (frontLiftStep(0.11) < 0.08 || frontLiftStep(9) > FRONT_LIFT_MAX + 1e-6) throw new Error('monstermodels: frontLiftStep');
  return 'monstermodels OK';
}
