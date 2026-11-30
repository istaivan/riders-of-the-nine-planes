// ============================================================================
// FLIPBOOK — short canvas animation from a house .fbk, with a PNG twin.
//
// v5.72. Aura staged a 4-frame unleash burst (gold core → ember ring →
// sparks that read as CP437 glyphs → fading embers) and forbade
// `<img src=gif>` on the game canvas. SLD refuses painterly VFX.
// polyasset 1.19's FlipBook is the format; this file is PLACE.
//
// Timing is not a CSS magic number. The integer is the SPEED that was
// spent — already a C-kernel distillate (`player.momentum` after
// `KERNEL.step_momentum`). More SPEED, longer look at the same four
// frames. Hue-rotate is free per arcana; the strip is hue-coherent.
// ============================================================================

import * as vault from './vault.js';

/** Every flipbook we ship, and its first-frame PNG twin. */
export const FLIPBOOKS = {
  'arcana-burst': {
    file: 'assets/gen/fx-arcana-burst.fbk',
    twin: 'assets/gen/fx-arcana-burst-0.png',
    fps: 8,
  },
  'lattice-crossing': {
    file: 'assets/gen/fx-lattice-crossing.fbk',
    twin: 'assets/gen/fx-lattice-crossing-0.png',
    fps: 7,
  },
  'unmaking-edge': {
    file: 'assets/gen/fx-unmaking-edge.fbk',
    twin: 'assets/gen/fx-unmaking-edge-0.png',
    fps: 5,
  },
  // v7.98 — THE TILT's two effects, minted by tools/gen_tilt_fx.py: a need
  // run (the FULL zip at 928 of 1,000 files), one indexed file each.
  'lists-unhorse': {
    file: 'assets/gen/fx-lists-unhorse.fbk',
    twin: 'assets/gen/fx-lists-unhorse-0.png',
    fps: 10,
  },
  'lists-bounce': {
    file: 'assets/gen/fx-lists-bounce.fbk',
    twin: 'assets/gen/fx-lists-bounce-0.png',
    fps: 12,
  },
};

/** Hue degrees from the authored gold/ember strip. */
export const ARCANA_HUE = {
  ember: 0,
  verdure: 95,
  rime: 175,
  umbra: 255,
  aether: 200,
};

const state = new Map();   // name -> { frames, fps, loop, tried }

function pa() {
  return (typeof window !== 'undefined' && window.polyasset) ? window.polyasset : null;
}

function nameOfFile(path) {
  return String(path).slice('assets/gen/'.length);
}

/**
 * Ask for a flipbook. Returns immediately. Until it lands, `frameAt`
 * answers null and the caller draws the PNG twin (or the ASCII burst).
 */
export function request(name) {
  if (!FLIPBOOKS[name] || state.has(name)) return;
  const def = FLIPBOOKS[name];
  const shortName = nameOfFile(def.file);
  const st = { frames: null, fps: def.fps, loop: true, tried: false };
  state.set(name, st);

  const proceed = () => {
    st.tried = true;
    // v10.77 — robust flipbook buffer handling: clean Uint8Array slice to avoid SAB/offset errors,
    // and skip fetching vaulted assets loosely on itch web to prevent 404 network warnings.
    const bytes = vault.bytesOf(shortName);
    let arrive;
    if (bytes) {
      try {
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        arrive = Promise.resolve(copy.buffer);
      } catch (_) {
        arrive = Promise.resolve(null);
      }
    } else if (vault.isOpen() && vault.has(shortName)) {
      arrive = Promise.resolve(null);
    } else {
      const isItch = typeof location !== 'undefined' && location.hostname && (location.hostname.includes('itch.zone') || location.hostname.includes('itch.io') || location.hostname.includes('hwcdn.net'));
      if (!isItch && typeof window !== 'undefined' && typeof location !== 'undefined' && location.protocol !== 'file:' && typeof fetch === 'function') {
        arrive = fetch(def.file).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      } else {
        arrive = Promise.resolve(null);
      }
    }

    arrive
      .then((buf) => {
        if (!buf) return null;
        const dec = (typeof window !== 'undefined' && window.decodeFBK)
          ? window.decodeFBK(buf)
          : (typeof document === 'undefined' ? null : Promise.reject(new Error('no decodeFBK')));
        return dec;
      })
      .then((decoded) => {
        if (!decoded || !decoded.frames || !decoded.frames.length) return;
        st.fps = decoded.fps || st.fps;
        st.loop = !!decoded.loop;
        if (typeof document === 'undefined') {
          st.frames = decoded.frames;
          return;
        }
        st.frames = decoded.frames.map((fr) => {
          const c = document.createElement('canvas');
          c.width = fr.width;
          c.height = fr.height;
          c.getContext('2d').putImageData(
            new ImageData(fr.rgba, fr.width, fr.height), 0, 0);
          return c;
        });
      })
      .catch(() => { /* PNG twin / ASCII burst answers */ });
  };

  if (!vault.settled()) {
    vault.whenReady(() => proceed());
  } else {
    proceed();
  }
}

export function rerequest() {
  for (const name of Object.keys(FLIPBOOKS)) {
    const st = state.get(name);
    if (st && !st.frames) { state.delete(name); request(name); }
  }
}

export function sourceOf(name) {
  const st = state.get(name);
  return (st && st.frames && st.frames.length) ? 'fbk' : 'twin';
}

/**
 * The frame for progress `p` in [0, 1], or null if the decode has not
 * landed. High SPEED stretches the same four frames over a longer ttl
 * (the caller owns ttl); we only pick the index.
 */
export function frameAt(name, p) {
  const st = state.get(name);
  if (!st || !st.frames || !st.frames.length) return null;
  const n = st.frames.length;
  const t = Math.max(0, Math.min(0.999, p));
  const i = Math.min(n - 1, Math.floor(t * n));
  return st.frames[i];
}

export function twinOf(name) {
  return (FLIPBOOKS[name] && FLIPBOOKS[name].twin) || null;
}

/** Looping frame for a clock in seconds. Crossing and Unmaking sit here. */
export function loopFrame(name, t) {
  const st = state.get(name);
  if (!st || !st.frames || !st.frames.length) return null;
  const fps = Math.max(1, st.fps || (FLIPBOOKS[name] && FLIPBOOKS[name].fps) || 8);
  const i = Math.floor(Math.max(0, t) * fps) % st.frames.length;
  return st.frames[i];
}

export function hueOf(arcana) {
  const k = String(arcana || 'ember').toLowerCase();
  return ARCANA_HUE[k] != null ? ARCANA_HUE[k] : 0;
}

/**
 * How long the unleash holds, in seconds. The integer is spent SPEED.
 * A walk-cast is a flash; a full gallop lingers on the fading embers.
 */
export function ttlOf(mom) {
  const m = Math.max(0, mom | 0);
  return 0.22 + m * 0.09;
}

export function selfCheck() {
  const problems = [];
  for (const [name, def] of Object.entries(FLIPBOOKS)) {
    if (!def.file || !/\.fbk$/.test(def.file)) problems.push(`${name} names no .fbk`);
    if (!def.twin || !/\.png$/.test(def.twin)) problems.push(`${name} has no PNG twin`);
  }
  if (sourceOf('arcana-burst') !== 'twin') {
    problems.push('a flipbook claimed a decode before anything was fetched');
  }
  if (frameAt('arcana-burst', 0) !== null) {
    problems.push('a flipbook handed back a frame it does not have');
  }
  if (ttlOf(0) <= 0 || ttlOf(6) <= ttlOf(1)) {
    problems.push('unleash ttl is not driven by spent SPEED');
  }
  if (!FLIPBOOKS['lattice-crossing'] || !FLIPBOOKS['unmaking-edge']) {
    problems.push('the other two Aura books are not registered');
  }
  let threw = null;
  try { request('nothing-like-this'); frameAt('nothing-like-this', 0.5); }
  catch (e) { threw = e; }
  if (threw) problems.push(`asking for an unknown flipbook threw: ${threw.message}`);
  return problems;
}
