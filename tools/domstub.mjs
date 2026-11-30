// ============================================================================
// DOMSTUB — the smallest browser the Game will accept.
//
// The Game is a canvas program, but almost none of its RULES need a canvas.
// This stub gives it a window, a document, a 2D context that draws into the
// void, an Image that never loads, and a localStorage in a Map — so a harness
// can drive real turns in node and assert on real state.
//
// Fail-soft by design: any context call it does not know returns undefined
// rather than throwing, because a harness that dies in the renderer tells you
// nothing about the rules.
// ============================================================================

const CTX_NOOP = [
  'save', 'restore', 'scale', 'translate', 'rotate', 'setTransform', 'resetTransform',
  'clearRect', 'fillRect', 'strokeRect', 'beginPath', 'closePath', 'moveTo', 'lineTo',
  'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo',
  'fill', 'stroke', 'clip', 'fillText', 'strokeText', 'drawImage', 'putImageData',
  'setLineDash', 'createLinearGradient', 'createRadialGradient', 'createPattern',
];

function makeCtx() {
  const ctx = {
    canvas: null,
    globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt',
    lineJoin: 'miter', font: '10px monospace', textAlign: 'start',
    textBaseline: 'alphabetic', shadowBlur: 0, shadowColor: 'transparent',
    imageSmoothingEnabled: true, filter: 'none',
    measureText: (s) => ({ width: String(s == null ? '' : s).length * 6,
                           actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
                                     width: w | 0, height: h | 0 }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
                                  width: w | 0, height: h | 0 }),
    isPointInPath: () => false,
  };
  for (const k of CTX_NOOP) {
    if (k.startsWith('create')) {
      ctx[k] = () => ({ addColorStop() {} });
    } else {
      ctx[k] = () => {};
    }
  }
  return ctx;
}

function makeCanvas(w = 1280, h = 720) {
  const listeners = new Map();
  const el = {
    tagName: 'CANVAS', id: '', width: w, height: h,
    style: {}, className: '',
    getContext: () => el._ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: el.width, height: el.height,
                                    right: el.width, bottom: el.height, x: 0, y: 0 }),
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, []);
      listeners.get(t).push(fn);
    },
    removeEventListener: () => {},
    dispatchEvent: (e) => { for (const fn of listeners.get(e.type) || []) fn(e); return true; },
    appendChild: (c) => c, toDataURL: () => 'data:,',
    _listeners: listeners,
  };
  el._ctx = makeCtx();
  el._ctx.canvas = el;
  return el;
}

class StubImage {
  constructor() {
    this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0;
    this.width = 0; this.height = 0; this._src = '';
    this.onload = null; this.onerror = null; this.decoding = 'async';
  }
  set src(v) {
    this._src = v;
    // Never resolves. `img.complete && img.naturalWidth` stays false, which is
    // exactly the branch every draw site already guards for.
  }
  get src() { return this._src; }
  addEventListener() {}
  decode() { return Promise.reject(new Error('stub')); }
}

class StubAudio {
  constructor(src) {
    this.src = src || ''; this.loop = false; this.volume = 1; this.muted = false;
    this.currentTime = 0; this.duration = 0; this.paused = true; this.preload = 'auto';
    this.crossOrigin = null; this.readyState = 0;
  }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  load() {}
  cloneNode() { return new StubAudio(this.src); }
  addEventListener() {}
  removeEventListener() {}
  canPlayType() { return ''; }
}

/** Install the stub onto globalThis. Idempotent. Returns the fake window. */
export function installDom({ width = 1280, height = 720 } = {}) {
  if (globalThis.__riderDom) return globalThis.__riderDom;

  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  };

  const winListeners = new Map();
  const canvas = makeCanvas(width, height);

  const document = {
    createElement: (tag) => (String(tag).toLowerCase() === 'canvas'
      ? makeCanvas(1, 1)
      : { tagName: String(tag).toUpperCase(), style: {}, appendChild: (c) => c,
          addEventListener() {}, setAttribute() {}, classList: { add() {}, remove() {} } }),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: { appendChild: (c) => c, style: {} },
    documentElement: { style: {} },
    hidden: false,
    visibilityState: 'visible',
    hasFocus: () => true,
  };

  const window = {
    innerWidth: width, innerHeight: height, devicePixelRatio: 1,
    localStorage, document, Image: StubImage, Audio: StubAudio,
    addEventListener: (t, fn) => {
      if (!winListeners.has(t)) winListeners.set(t, []);
      winListeners.get(t).push(fn);
    },
    removeEventListener: () => {},
    dispatchEvent: (e) => {
      // Every listener gets the event even if an earlier one throws — otherwise
      // one stale Game's handler silently eats the keystroke the harness is
      // actually testing, and the report lies.
      const thrown = [];
      for (const fn of (winListeners.get(e.type) || []).slice()) {
        try { fn(e); } catch (err) { thrown.push(err); }
      }
      if (thrown.length) { e.__thrown = thrown; }
      return true;
    },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    visualViewport: { width, height, offsetLeft: 0, offsetTop: 0, addEventListener() {}, removeEventListener() {} },
    getComputedStyle: () => ({ getPropertyValue: () => '0px' }),
    navigator: { maxTouchPoints: 0, standalone: false, getGamepads: () => [] },
    _listeners: winListeners,
    __canvas: canvas,
  };
  window.window = window;

  globalThis.window = window;
  globalThis.document = document;
  globalThis.localStorage = localStorage;
  globalThis.Image = StubImage;
  globalThis.Audio = StubAudio;
  globalThis.HTMLCanvasElement = function HTMLCanvasElement() {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.AudioContext = undefined;
  globalThis.webkitAudioContext = undefined;
  /** Forget every listener. A harness boots many Games against one window. */
  const resetListeners = () => {
    winListeners.clear();
    canvas._listeners.clear();
  };
  globalThis.__riderDom = { window, document, localStorage, canvas, makeCanvas, resetListeners };
  return globalThis.__riderDom;
}

/** Deliver a synthetic keydown to whatever the Game bound on `window`. */
export function pressKey(key, mods = {}) {
  const e = {
    type: 'keydown', key, code: key, repeat: false,
    ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift, altKey: !!mods.alt, metaKey: !!mods.meta,
    preventDefault() {}, stopPropagation() {},
  };
  globalThis.window.dispatchEvent(e);
  if (e.__thrown && e.__thrown.length) throw e.__thrown[0];
  return e;
}
