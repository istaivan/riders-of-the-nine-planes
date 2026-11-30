// ============================================================================
// GPU CYCLING — the palette clock, moved off the CPU.
//
// v4.95. `cycling.js` paints an ILBM by walking every pixel and writing RGBA
// into a canvas whenever the clock moves. That is correct, it is the
// reference, and it is the exact shape of work a fragment shader exists to
// take away: the same tiny program over every pixel, at once.
//
// `glsl/cycling.frag.glsl` does the rotation per-pixel with two texture
// lookups. The indexed image and the palette are uploaded ONCE and never
// touched again; between frames the only thing that changes is a float.
//
// ── THE CONTRACT, WHICH IS THE SAME CONTRACT AS EVERY OTHER TWIN HERE ─────
// The picture must be IDENTICAL. Not similar — identical, because the whole
// argument for indexed colour is that its boundaries are exact. So the shader
// does the same integer rotation `cycling.js` does, in the same CRNG units the
// file was written in, and `rotateIndex` below is the JS statement of that
// arithmetic which `tools/glsl_parity.mjs` checks against the module.
//
// And it is fail-soft in both directions: no GL context, no three.js, a
// refused compile, or a driver that dislikes the shader all fall back to the
// CPU painter, which was never removed and never will be. A build with no GPU
// path is a correct build that spends more CPU.
// ============================================================================

import { CYCLING } from './cycling.js';

export const FRAG_URL = 'glsl/cycling.frag.glsl';
export const VERT_URL = 'glsl/cycling.vert.glsl';

const state = {
  tried: false,
  frag: null,
  vert: null,
  why: '',
};

/**
 * THE ROTATION, in JS, in the same units the shader uses.
 *
 * This is not a convenience copy — it is the STATEMENT of what the shader is
 * required to compute, and the parity tool checks the shader source against
 * it. An index outside the range is returned untouched, which is what makes
 * cycling read at all: the still parts of the picture are genuinely still.
 *
 * `rate` is in ILBM CRNG units, where 16384 is once per frame at 60Hz —
 * the number Deluxe Paint wrote, the number `gen_cycling.py` still writes,
 * and therefore the number this arithmetic is expressed in.
 */
export function rotateIndex(idx, range, clock) {
  if (!range) return idx;
  const [lo, hi, rate, reversed] = range;
  if (idx < lo || idx > hi) return idx;
  const span = hi - lo + 1;
  if (span < 2) return idx;
  let steps = Math.floor(clock * (rate / 16384) * 60);
  if (reversed) steps = -steps;
  let off = (idx - lo + steps) % span;
  if (off < 0) off += span;
  return lo + off;
}

/** Both ranges, in order, exactly as the shader applies them. */
export function rotateThrough(idx, ranges, clock) {
  let out = idx;
  for (const r of (ranges || []).slice(0, 2)) out = rotateIndex(out, r, clock);
  return out;
}

/** Fetch the two shader sources. Never throws; records why if it cannot. */
export async function load() {
  if (state.tried) return !!state.frag;
  state.tried = true;
  if (typeof fetch !== 'function') { state.why = 'no fetch'; return false; }
  try {
    const [f, v] = await Promise.all([fetch(FRAG_URL), fetch(VERT_URL)]);
    if (!f.ok || !v.ok) { state.why = `http ${f.status}/${v.status}`; return false; }
    state.frag = await f.text();
    state.vert = await v.text();
    return true;
  } catch (e) {
    state.why = (e && e.message) || 'fetch failed';
    return false;
  }
}

export function sources() {
  return state.frag ? { frag: state.frag, vert: state.vert } : null;
}

/** `gpu` when the shader is in hand, `cpu` otherwise — and it says which. */
export function sourceOf() {
  return state.frag ? 'gpu' : 'cpu';
}

export function whyNot() { return state.why; }

/**
 * Build the uniforms for one ground.
 *
 * Pure, and separated from any three.js call on purpose: this is the part
 * that has to be right, and it is the part a harness can drive without a
 * graphics context.
 */
export function uniformsFor(img, clock) {
  if (!img || !img.ranges) return null;
  const pad = [0, 0, 0, 0];
  const asVec = (r) => (r ? [r.low | 0, r.high | 0, r.hz ? r.hz * 273 : (r.rate | 0), r.reverse ? 1 : 0] : pad);
  return {
    uColours: (img.palette && img.palette.length) || 16,
    uRangeA: asVec(img.ranges[0]),
    uRangeB: asVec(img.ranges[1]),
    uClock: clock || 0,
  };
}

/**
 * Attach the material to a three.js mesh, if everything is there.
 *
 * Returns the material or null. EVERY failure path returns null quietly — a
 * missing GL context is not an error, it is a machine, and the CPU painter is
 * already handling it.
 */
export function materialFor(THREE, img, textures) {
  if (!THREE || !state.frag || !img || !textures) return null;
  try {
    const u = uniformsFor(img, 0);
    if (!u) return null;
    return new THREE.ShaderMaterial({
      vertexShader: state.vert,
      fragmentShader: state.frag,
      uniforms: {
        uIndices: { value: textures.indices },
        uPalette: { value: textures.palette },
        uColours: { value: u.uColours },
        uRangeA: { value: u.uRangeA },
        uRangeB: { value: u.uRangeB },
        uClock: { value: 0 },
      },
      transparent: false,
    });
  } catch (_) {
    return null;
  }
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // BEFORE ANYTHING IS FETCHED it must be honest and it must not throw. The
  // module's whole job is to be absent gracefully.
  if (sourceOf() !== 'cpu') problems.push('claimed a GPU path before loading anything');
  if (sources() !== null) problems.push('returned shader sources it does not have');
  if (materialFor(null, null, null) !== null) problems.push('built a material out of nothing');
  if (uniformsFor(null, 0) !== null) problems.push('built uniforms out of nothing');

  // AN INDEX OUTSIDE THE RANGE NEVER MOVES. This is the property that makes
  // cycling read as motion rather than as noise, and it is the one a wrong
  // modulo silently destroys.
  const range = [8, 15, 3800, 0];
  for (const idx of [0, 3, 7, 16, 31]) {
    for (const t of [0, 0.5, 3.25, 100]) {
      if (rotateIndex(idx, range, t) !== idx) {
        problems.push(`index ${idx} moved although it is outside the range`);
      }
    }
  }

  // AND AN INDEX INSIDE IT STAYS INSIDE IT, always. An index that escapes its
  // range is a colour from somewhere else in the picture.
  for (let idx = 8; idx <= 15; idx++) {
    for (let t = 0; t < 40; t++) {
      const r = rotateIndex(idx, range, t * 0.037);
      if (r < 8 || r > 15) problems.push(`index ${idx} escaped its range to ${r}`);
      if (!Number.isInteger(r)) problems.push(`index ${idx} rotated to a fraction`);
    }
  }

  // A REVERSED RANGE GOES THE OTHER WAY. `cycle-rimewold` and the salt tide
  // both depend on it, and a sign error here is invisible in a screenshot.
  {
    const fwd = rotateIndex(8, [8, 15, 16384, 0], 1 / 60);
    const rev = rotateIndex(8, [8, 15, 16384, 1], 1 / 60);
    if (fwd === rev) problems.push('a reversed range rotates the same way as a forward one');
    if (fwd !== 9) problems.push(`one step at 16384 moved to ${fwd}, not 9`);
    if (rev !== 15) problems.push(`one step reversed moved to ${rev}, not 15`);
  }

  // TWO RANGES APPLY IN ORDER AND DO NOT INTERFERE — `cycle-saltmarch` is the
  // first file in the project with two, so this path had never run before.
  {
    const ranges = [[16, 23, 1400, 1], [24, 31, 7400, 0]];
    const tide = rotateThrough(16, ranges, 2.0);
    const salt = rotateThrough(24, ranges, 2.0);
    if (tide < 16 || tide > 23) problems.push('the tide left its own range');
    if (salt < 24 || salt > 31) problems.push('the salt crust left its own range');
    if (rotateThrough(4, ranges, 2.0) !== 4) problems.push('the mud moved, and mud does not');
  }

  // ZERO CLOCK IS THE AUTHORED PICTURE. If this drifts, every ground in the
  // game is subtly not the file that was drawn.
  for (let i = 0; i < 32; i++) {
    if (rotateIndex(i, [8, 15, 3800, 0], 0) !== i) {
      problems.push(`at clock zero index ${i} is not itself`);
    }
  }

  // AND THE GROUNDS IT IS FOR ARE STILL THERE.
  if (!Object.keys(CYCLING).length) problems.push('there are no cycling grounds to accelerate');

  return problems;
}
