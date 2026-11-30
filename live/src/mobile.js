// ============================================================================
// MOBILE — one input contract, every 2026 pocket and handheld.
//
// Keyboard, mouse, thumbs, Pencil, and a gamepad all write the SAME keys
// the rest of the Game already understands. The playbook's mobile retrench
// (two-thumb doctrine, synthetic-key trick) lives here so game.js does not
// grow a second control scheme.
//
// What "every mobile device known in 2026" means on a web canvas, honestly:
//
//   PHONES     iOS Safari (Dynamic Island, home indicator), Android Chrome
//              (punch-hole, 3-button/gesture), in-app WebViews, itch iframe
//   TABLETS    iPadOS (Stage Manager, Magic Keyboard, Pencil), Android
//              tablets, ChromeOS, Samsung DeX, iPad split-view
//   FOLDABLES  Z Fold / Pixel Fold inner landscape, Flip cover (tiny),
//              hinge gap left empty of buttons
//   HANDHELDS  Steam Deck, Legion Go, ROG Ally, Backbone, DualSense, Xbox
//              pad — Gamepad API, standard mapping
//   VISION     Safari as coarse+fine pointer; pad stays optional
//   WATCH      too small; detect() says so, the game still tries
//
// Not a native iOS/Android binary. Web is the ship. PWA standalone is the
// home-screen path. Keyboard and pad remain first-class when they exist.
// ============================================================================

const DIR_KEYS = {
  up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
};

/** Last input wins for on-screen glyphs. A pad last shows that pad's own names. */
export let lastKind = 'keyboard';
export let lastFamily = 'xbox';
export function noteInput(kind) {
  if (kind === 'pad' || kind === 'keyboard') lastKind = kind;
}
export function notePad(family) {
  if (family && GLYPHS[family]) lastFamily = family;
}
export function hint(kb, pad) {
  return lastKind === 'pad' ? pad : kb;
}

/**
 * Words a reviewer can read in the glass. Xbox uses A B X Y.
 * DualShock 4 (USB, the wireless adaptor, and Bluetooth — one standard
 * map) uses Cross Circle Square Triangle and Share.
 * DualSense (USB; Bluetooth is the same map) uses Create instead of Share.
 * Positions are the W3C standard map, so the keys underneath do not change.
 */
const GLYPHS = {
  xbox: {
    confirm: 'A', back: 'B', west: 'X', north: 'Y',
    lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT',
    select: 'View', start: 'Menu', ls: 'LS', rs: 'RS', stick: 'Stick',
  },
  dualshock: {
    confirm: 'Cross', back: 'Circle', west: 'Square', north: 'Triangle',
    lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2',
    select: 'Share', start: 'Options', ls: 'L3', rs: 'R3', stick: 'Stick',
  },
  dualsense: {
    confirm: 'Cross', back: 'Circle', west: 'Square', north: 'Triangle',
    lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2',
    select: 'Create', start: 'Options', ls: 'L3', rs: 'R3', stick: 'Stick',
  },
};

export function glyph(slot) {
  const row = GLYPHS[lastFamily] || GLYPHS.xbox;
  return row[slot] || GLYPHS.xbox[slot] || slot;
}

export function familyName() {
  if (lastFamily === 'dualsense') return 'DualSense';
  if (lastFamily === 'dualshock') return 'DualShock';
  return 'Xbox';
}

/** Chromium's gamepad.id → which glyph set. Unknown standard pads use Xbox words. */
export function padFamily(id) {
  const s = String(id || '').toLowerCase();
  if (/dualsense|playstation\s*5|\bps5\b|0ce6|0df2/.test(s)) return 'dualsense';
  if (/dualshock|dual\s*shock|playstation\s*4|\bps4\b|05c4|09cc|0ba0/.test(s)) return 'dualshock';
  if (/054c/.test(s) && /wireless controller/.test(s)) return 'dualshock';
  if (/054c|sony interactive/.test(s)) return 'dualshock';
  return 'xbox';
}

/** Right-stick 8-way. 0 is up, then clockwise. Null while the stick is quiet. */
export function stickSlot(x, y, dead = 0.5) {
  const m = Math.hypot(Number(x) || 0, Number(y) || 0);
  if (!(m > dead)) return null;
  let u = Math.atan2(Number(y) || 0, Number(x) || 0) + Math.PI / 2;
  if (u < 0) u += Math.PI * 2;
  return Math.round(u / (Math.PI / 4)) % 8;
}

export const FACE = {
  enter: 'Enter', wait: ' ', look: 'l', gaze: 'L', pause: 'Escape',
  splash: 'x', files: 'j', tavern: 'T', atlas: 'Tab',
  pack: 'p', kit: 'I', bag: 'i', worn: 'e', honour: 'H', help: '?',
  feed: 'E', give: 'G', use: 'U', drink: 'Q', get: 'g', exam: 'x',
  search: 'S', loose: 'f', down: '>', up: '<', name: 'n', company: 'O',
  market: 'M', seat: 'V', hold: 'K', line: 'Y', leadL: '[', leadR: ']',
  cook: 'C', prov: 'R', mute: 'm',
};

/** Pad-local: cycle the verb band. Never sent through onKey. */
export const MORE_KEY = '__more';

/**
 * Every documented play/march verb, eight at a time so two thumbs still fit.
 * MORE pages these. Same keys the keyboard already uses.
 */
export const VERB_BANDS = [
  [
    { id: 'sp1', key: '1', label: '1' },
    { id: 'sp2', key: '2', label: '2' },
    { id: 'sp3', key: '3', label: '3' },
    { id: 'sp4', key: '4', label: '4' },
    { id: 'sp5', key: '5', label: '5' },
    { id: 'sp6', key: '6', label: '6' },
    { id: 'look', key: FACE.look, label: 'look' },
    { id: 'atlas', key: FACE.atlas, label: 'map' },
  ],
  [
    { id: 'kit', key: FACE.kit, label: 'kit' },
    { id: 'bag', key: FACE.bag, label: 'bag' },
    { id: 'pack', key: FACE.pack, label: 'pack' },
    { id: 'worn', key: FACE.worn, label: 'worn' },
    { id: 'feed', key: FACE.feed, label: 'feed' },
    { id: 'give', key: FACE.give, label: 'give' },
    { id: 'use', key: FACE.use, label: 'use' },
    { id: 'drink', key: FACE.drink, label: 'drink' },
  ],
  [
    { id: 'get', key: FACE.get, label: 'get' },
    { id: 'exam', key: FACE.exam, label: 'exam' },
    { id: 'search', key: FACE.search, label: 'search' },
    { id: 'loose', key: FACE.loose, label: 'loose' },
    { id: 'stairD', key: FACE.down, label: '>' },
    { id: 'stairU', key: FACE.up, label: '<' },
    { id: 'train', key: FACE.tavern, label: 'Ψ' },
    { id: 'name', key: FACE.name, label: 'name' },
  ],
  [
    { id: 'honour', key: FACE.honour, label: 'honour' },
    { id: 'company', key: FACE.company, label: 'co.' },
    { id: 'market', key: FACE.market, label: 'mart' },
    { id: 'seat', key: FACE.seat, label: 'seat' },
    { id: 'hold', key: FACE.hold, label: 'hold' },
    { id: 'line', key: FACE.line, label: 'line' },
    { id: 'leadL', key: FACE.leadL, label: '[' },
    { id: 'leadR', key: FACE.leadR, label: ']' },
  ],
  [
    { id: 'help', key: FACE.help, label: '?' },
    { id: 'gaze', key: FACE.gaze, label: 'gaze' },
    { id: 'cook', key: FACE.cook, label: 'cook' },
    { id: 'prov', key: FACE.prov, label: 'prov' },
    { id: 'sp7', key: '7', label: '7' },
    { id: 'sp8', key: '8', label: '8' },
    { id: 'sp9', key: '9', label: '9' },
    { id: 'sp10', key: '0', label: '0' },
  ],
  [
    { id: 'sp11', key: '-', label: '-' },
    { id: 'sp12', key: '=', label: '=' },
    { id: 'bandL', key: ',', label: '«' },
    { id: 'bandR', key: '.', label: '»' },
    { id: 'logU', key: 'PageUp', label: 'log↑' },
    { id: 'logD', key: 'PageDown', label: 'log↓' },
    { id: 'logEnd', key: 'End', label: 'end' },
    { id: 'mute', key: FACE.mute, label: 'mute' },
  ],
];

/** Buttons every mode must be able to reach. */
export const ALWAYS = ['enter', 'pause'];

export function verbKeys() {
  const keys = new Set([FACE.enter, FACE.pause, FACE.wait,
    DIR_KEYS.up, DIR_KEYS.down, DIR_KEYS.left, DIR_KEYS.right]);
  for (const band of VERB_BANDS) for (const b of band) keys.add(b.key);
  return keys;
}

function mm(win, q) {
  try {
    const m = win.matchMedia && win.matchMedia(q);
    return !!(m && m.matches);
  } catch (_) {
    return false;
  }
}

function cssEnv(win, name, fallback = 0) {
  try {
    const doc = win.document;
    if (!doc || !doc.documentElement) return fallback;
    const raw = win.getComputedStyle(doc.documentElement).getPropertyValue(name);
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch (_) {
    return fallback;
  }
}

/**
 * What kind of glass this is, right now. Cheap. Call from resize.
 */
export function detect(win) {
  const w = win || (typeof window !== 'undefined' ? window : null);
  if (!w) {
    return {
      coarse: false, fine: true, hover: true, touch: false,
      standalone: false, fold: false, gamepad: false,
      portrait: false, tooSmall: false, wantsPad: false,
      dpr: 1, maxTouch: 0,
    };
  }
  const nav = w.navigator || {};
  const maxTouch = nav.maxTouchPoints | 0;
  const coarse = mm(w, '(pointer: coarse)');
  const fine = mm(w, '(pointer: fine)');
  const hover = mm(w, '(hover: hover)');
  const touch = maxTouch > 0 || coarse;
  const standalone = mm(w, '(display-mode: standalone)')
    || mm(w, '(display-mode: fullscreen)')
    || !!nav.standalone;
  const fold = mm(w, '(spanning: single-fold-vertical)')
    || mm(w, '(spanning: single-fold-horizontal)')
    || mm(w, '(device-posture: folded)');
  const vw = viewportSize(w).w;
  const vh = viewportSize(w).h;
  const portrait = vh > vw;
  const tooSmall = Math.min(vw, vh) < 280;
  // A keyboard-attached iPad reports fine+hover+touch. Do NOT force a pad
  // over a Magic Keyboard. A phone reports coarse and no hover.
  const wantsPad = !tooSmall && (coarse || (touch && !hover && vw < 1200));
  return {
    coarse, fine, hover, touch, standalone, fold,
    gamepad: typeof nav.getGamepads === 'function',
    portrait, tooSmall, wantsPad,
    dpr: Math.max(1, w.devicePixelRatio || 1),
    maxTouch,
  };
}

/** Layout CSS pixels, visualViewport when the chrome or keyboard has stolen some. */
export function viewportSize(win) {
  const w = win || (typeof window !== 'undefined' ? window : null);
  if (!w) return { w: 1280, h: 720, offsetLeft: 0, offsetTop: 0 };
  const vv = w.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) {
    return { w: vv.width, h: vv.height, offsetLeft: vv.offsetLeft || 0, offsetTop: vv.offsetTop || 0 };
  }
  return { w: w.innerWidth || 1280, h: w.innerHeight || 720, offsetLeft: 0, offsetTop: 0 };
}

/**
 * Notch, home indicator, fold hinge, keyboard. Never negative.
 * `probe` is a CSS custom-property set on :root from env().
 */
export function insets(win) {
  const w = win || (typeof window !== 'undefined' ? window : null);
  if (!w) return { top: 0, right: 0, bottom: 0, left: 0 };
  const top = Math.max(0, cssEnv(w, '--safe-top', 0));
  const right = Math.max(0, cssEnv(w, '--safe-right', 0));
  const bottom = Math.max(0, cssEnv(w, '--safe-bottom', 0));
  const left = Math.max(0, cssEnv(w, '--safe-left', 0));
  return { top, right, bottom, left };
}

/** Hinge band to keep buttons off, or null. */
export function foldGap(win, vw) {
  const w = win || (typeof window !== 'undefined' ? window : null);
  if (!w) return null;
  if (mm(w, '(spanning: single-fold-vertical)')) {
    return { x: vw / 2 - 18, w: 36 };
  }
  return null;
}

/**
 * On-screen buttons for a mode. Coordinates are CSS pixels in game space
 * (0..vw, 0..vh). Size is a thumb (~48–64 CSS px), not a mouse target.
 *
 * `band` pages VERB_BANDS. MORE is pad-local and is never a game key.
 */
export function padLayout(mode, vw, vh, inset, portrait, band = 0) {
  const ins = inset || { top: 0, right: 0, bottom: 0, left: 0 };
  const thumb = Math.max(44, Math.min(64, Math.floor(Math.min(vw, vh) * 0.11)));
  const gap = 6;
  const buttons = [];
  const push = (id, key, label, x, y, w = thumb, h = thumb) => {
    buttons.push({ id, key, label, x, y, w, h });
  };

  const left0 = ins.left + 10;
  const right0 = vw - ins.right - 10;
  const bot = vh - ins.bottom - 10;

  // LEFT: the four headings. Center of the cluster is wait on play/march.
  const cx = left0 + thumb * 1.5 + gap;
  const cy = bot - thumb * 1.5 - gap;
  push('up', DIR_KEYS.up, '↑', cx - thumb / 2, cy - thumb - gap);
  push('down', DIR_KEYS.down, '↓', cx - thumb / 2, cy + thumb + gap);
  push('left', DIR_KEYS.left, '←', cx - thumb - gap - thumb / 2, cy);
  push('right', DIR_KEYS.right, '→', cx + thumb / 2 + gap, cy);

  // RIGHT: confirm / back always, then the state's verbs.
  const rx = right0 - thumb;
  let ry = bot - thumb;
  push('enter', FACE.enter, '↵', rx, ry);
  ry -= thumb + gap;
  push('pause', FACE.pause, 'esc', rx, ry);

  const playish = mode === 'play' || mode === 'march' || mode === 'town';
  const nBand = VERB_BANDS.length;
  const bi = ((band | 0) % nBand + nBand) % nBand;
  if (playish) {
    push('wait', FACE.wait, 'wait', cx - thumb / 2, cy);
    ry -= thumb + gap;
    push('more', MORE_KEY, `${bi + 1}/${nBand}`, rx, ry);
    const col = rx - (thumb + gap);
    const row0 = bot - (thumb + gap) * 2 - thumb;
    const verbs = VERB_BANDS[bi] || VERB_BANDS[0];
    verbs.forEach((v, i) => {
      const c = i % 3, r = (i / 3) | 0;
      push(v.id, v.key, v.label,
           col - (2 - c) * (thumb + gap), row0 + r * (thumb + gap));
    });
  } else if (mode === 'title' || mode === 'splash' || mode === 'dead' || mode === 'paused') {
    push('splash', FACE.splash, 'X', rx - (thumb + gap), bot - thumb);
    if (mode === 'title' || mode === 'splash' || mode === 'paused') {
      push('files', FACE.files, 'J', rx - 2 * (thumb + gap), bot - thumb);
    }
    if (mode === 'title' || mode === 'splash') {
      push('mute', FACE.mute, 'mute', rx - 3 * (thumb + gap), bot - thumb);
    }
  } else if (mode === 'naming' || mode === 'initials' || mode === 'files') {
    push('wait', FACE.wait, 'pick', cx - thumb / 2, cy);
  } else if (mode === 'market') {
    push('wait', FACE.wait, 'buy', cx - thumb / 2, cy);
    push('tab', FACE.atlas, 'tab', rx - (thumb + gap), bot - thumb);
  } else if (mode === 'atlas') {
    push('gaze', FACE.look, 'scale', rx - (thumb + gap), bot - thumb);
  }

  // Portrait phones: the clusters already sit in the corners. Landscape
  // uses the same geometry; the wider field just gives them more air.
  void portrait;

  return { thumb, buttons, band: bi };
}

/** Which pad button contains (x,y), or null. Last (topmost) wins. */
export function hitPad(layout, x, y) {
  if (!layout || !layout.buttons) return null;
  const bs = layout.buttons;
  for (let i = bs.length - 1; i >= 0; i--) {
    const b = bs[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

/** How much extra bottom the HUD should yield so thumbs do not cover the log. */
export function padReserve(wantsPad, portrait, thumb) {
  if (!wantsPad) return 0;
  const t = thumb || 52;
  return portrait ? Math.round(t * 3.6) : Math.round(t * 0.4);
}

/**
 * Device-pixel ratio for the backing store. 2026 phones are often 3x;
 * 4x is waste on a roguelike. Never below 1.
 */
export function backingScale(dpr) {
  const n = Number(dpr) || 1;
  return Math.max(1, Math.min(3, n));
}

const PLAYISH = new Set(['play', 'march', 'town']);

function edgeSets(now, prev) {
  const was = prev || new Set();
  const down = [];
  const up = [];
  const hold = [];
  for (const k of now) {
    if (!was.has(k)) down.push(k);
    if (k === DIR_KEYS.up || k === DIR_KEYS.down || k === DIR_KEYS.left || k === DIR_KEYS.right) hold.push(k);
  }
  for (const k of was) if (!now.has(k)) up.push(k);
  return { down, up, hold, now };
}

/**
 * V1193_FIELD_PAD -- THE GREAT FIELD, FROM A PAD. One table: W3C standard
 * button index, the key the field's own handler already reads, and the
 * glyph slot that names the button on the glass. Until 11.93 the field
 * borrowed the ride's map: autoresolve, run/walk and the essence surge had
 * no button, and RT sent `f`, which a battle reads as SOUND THE RETREAT.
 * Start pauses here (the ride's pause key is not a field key). Picking a
 * company and its target stays with the pointer or the touch screen; the
 * companies fight on their own without it.
 */
export const FIELD_PAD = [
  { button: 0, key: 'a', slot: 'confirm', order: 'begin' },        // begins; once joined, pauses and resumes
  { button: 1, key: 'Escape', slot: 'back', order: 'leave' },
  { button: 2, key: 'h', slot: 'west', order: 'halt' },
  { button: 3, key: 'l', slot: 'north', order: 'rally' },
  { button: 4, key: 'q', slot: 'lb', order: 'wheel-left' },
  { button: 5, key: 'e', slot: 'rb', order: 'wheel-right' },
  { button: 6, key: 'w', slot: 'lt', order: 'withdraw' },
  { button: 7, key: 'r', slot: 'rt', order: 'pace' },
  { button: 8, key: 'z', slot: 'select', order: 'autoresolve' },
  { button: 9, key: ' ', slot: 'start', order: 'pause' },
  { button: 10, key: 'b', slot: 'ls', order: 'surge' },
  { button: 11, key: 'Home', slot: 'rs', order: 're-form' },
];

/** The word on the glass for a field order's button: "Y", "Triangle", "L2". */
export function fieldGlyph(order) {
  const row = FIELD_PAD.find((entry) => entry.order === order);
  return row ? glyph(row.slot) : '';
}

/** Right stick on the field: up and down close and draw back, left and right wheel the view. */
function fieldStickKey(x, y, dead = 0.5) {
  const sx = Number(x) || 0, sy = Number(y) || 0;
  if (Math.abs(sy) >= Math.abs(sx)) {
    if (sy < -dead) return '+';
    if (sy > dead) return '-';
    return null;
  }
  if (sx < -dead) return 'q';
  if (sx > dead) return 'e';
  return null;
}

/**
 * One reading of the W3C standard map. Xbox, DualShock 4 (USB and
 * Bluetooth), and DualSense (USB) all arrive here as the same indices.
 * `buttons` is a Set of pressed indices. Sticks are pairs in Chromium
 * order: Y positive is down.
 */
export function readStandardPad({ buttons, move, verb, family, mode }) {
  const pressed = (i) => !!(buttons && buttons.has(i));
  const now = new Set();
  const attract = mode === 'title' || mode === 'splash';
  const playish = PLAYISH.has(mode);
  const mx = move ? (Number(move[0]) || 0) : 0;
  const my = move ? (Number(move[1]) || 0) : 0;
  if (pressed(12) || my < -0.45) now.add(DIR_KEYS.up);
  if (pressed(13) || my > 0.45) now.add(DIR_KEYS.down);
  if (pressed(14) || mx < -0.45) now.add(DIR_KEYS.left);
  if (pressed(15) || mx > 0.45) now.add(DIR_KEYS.right);
  if (mode === 'combat-view') {   // V1193_FIELD_PAD -- the field has its own map; the ride's verbs mean other things here
    for (const entry of FIELD_PAD) if (pressed(entry.button)) now.add(entry.key);
    const stickKey = fieldStickKey(verb ? verb[0] : 0, verb ? verb[1] : 0);
    if (stickKey) now.add(stickKey);
    return { now, lb: false, rb: false, slot: null, family: family || 'xbox' };
  }
  if (pressed(0)) now.add(FACE.enter);
  if (pressed(1)) now.add(FACE.pause);
  if (pressed(2)) {
    if (mode === 'title' || mode === 'splash' || mode === 'paused') now.add(FACE.files);
    else now.add(FACE.wait);
  }
  if (pressed(3)) {
    if (mode === 'files') now.add('x');
    else if (mode === 'coronation' || mode === 'dead' || mode === 'interregnum_defeat') now.add('h');
    else now.add(FACE.look);
  }
  if (pressed(9)) now.add('P');
  if (pressed(8)) now.add(FACE.help);
  const lb = pressed(4);
  const rb = pressed(5);
  if (lb) {
    if (attract || mode === 'market') now.add(FACE.atlas);
    else if (!playish) now.add(',');
  }
  if (rb) {
    if (attract) now.add(FACE.splash);
    else if (!playish) now.add('.');
  }
  if (pressed(6)) now.add(FACE.get);
  if (pressed(7)) now.add(FACE.loose);
  if (pressed(10)) now.add(FACE.kit);
  if (pressed(11)) now.add(FACE.honour);
  if (pressed(17) && (family === 'dualshock' || family === 'dualsense')) now.add(FACE.gaze);
  const slot = stickSlot(verb ? verb[0] : 0, verb ? verb[1] : 0);
  return { now, lb: !!(lb && playish), rb: !!(rb && playish), slot, family: family || 'xbox' };
}

const PAD_EMPTY = () => ({
  down: [], up: [], hold: [], now: new Set(),
  lb: false, rb: false, slot: null, family: null, active: false,
});

/**
 * Gamepad API → key edges. First connected pad. Standard mapping.
 * On a ride, LB/RB do not become comma/period: they page the verb ribbon
 * (the `lb` / `rb` flags). Keyboard comma and period still page spells.
 */
export function pollGamepad(nav, prev, mode) {
  if (!nav || typeof nav.getGamepads !== 'function') return PAD_EMPTY();
  let pads;
  try { pads = nav.getGamepads(); } catch (_) { return PAD_EMPTY(); }
  if (!pads) return PAD_EMPTY();
  let pad = null;
  for (let i = 0; i < pads.length; i++) if (pads[i]) { pad = pads[i]; break; }
  if (!pad) return PAD_EMPTY();

  const family = padFamily(pad.id);
  notePad(family);
  const b = pad.buttons || [];
  const ax = pad.axes || [];
  const buttons = new Set();
  for (let i = 0; i < b.length; i++) {
    if (b[i] && (b[i].pressed || b[i].value > 0.5)) buttons.add(i);
  }
  const read = readStandardPad({
    buttons,
    move: [ax[0] || 0, ax[1] || 0],
    verb: [ax[2] || 0, ax[3] || 0],
    family,
    mode,
  });
  if (read.now.size) noteInput('pad');
  return {
    ...edgeSets(read.now, prev),
    lb: read.lb, rb: read.rb, slot: read.slot, family, active: false,
  };
}

/** Steam Input action names that sit on the standard button indices. */
const ACTION_BUTTON = {
  Confirm: 0, Back: 1, Wait: 2, Look: 3,
  Prev: 4, Next: 5, Pickup: 6, Loose: 7,
  Help: 8, Pause: 9, Kit: 10, Honour: 11,
  Up: 12, Down: 13, Left: 14, Right: 15,
  Touch: 17,
};

/**
 * Steam Input snapshot → the same edges as pollGamepad.
 * `snap.pressed` is action-name → bool. Sticks are already -1..1.
 * `active` is false when Steam Input is not driving a controller, so the
 * caller keeps the Gamepad API.
 */
export function edgesFromActions(snap, prev, mode) {
  if (!snap || !snap.active) return PAD_EMPTY();
  const buttons = new Set();
  const pressed = snap.pressed || {};
  for (const name of Object.keys(ACTION_BUTTON)) {
    if (pressed[name]) buttons.add(ACTION_BUTTON[name]);
  }
  const family = GLYPHS[snap.family] ? snap.family : 'xbox';
  notePad(family);
  const read = readStandardPad({
    buttons,
    move: [snap.move && snap.move.x, snap.move && snap.move.y],
    verb: [snap.verb && snap.verb.x, snap.verb && snap.verb.y],
    family,
    mode,
  });
  if (pressed.Map && mode !== 'combat-view') read.now.add(FACE.atlas);   // V1193_FIELD_PAD -- the atlas is not a field order
  if (read.now.size) noteInput('pad');
  return {
    ...edgeSets(read.now, prev),
    lb: read.lb, rb: read.rb, slot: read.slot, family, active: true,
  };
}

/**
 * Pinch scale from two pointer distances. Returns the new zoom, clamped.
 */
export function pinchZoom(z0, d0, d1, min = 0.7, max = 2.2) {
  if (!(d0 > 0) || !(d1 > 0)) return z0;
  const z = z0 * (d1 / d0);
  return Math.max(min, Math.min(max, z));
}

export function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function selfCheck() {
  const problems = [];
  const d = detect(null);
  if (d.wantsPad) problems.push('a missing window wanted a pad');
  if (d.tooSmall) problems.push('a missing window was too small');

  const lay = padLayout('play', 390, 844, { top: 47, right: 0, bottom: 34, left: 0 }, true, 0);
  if (!lay.buttons.some((b) => b.key === 'Enter')) problems.push('play pad has no Enter');
  if (!lay.buttons.some((b) => b.key === 'Escape')) problems.push('play pad has no Escape');
  for (const dir of Object.values(DIR_KEYS)) {
    if (!lay.buttons.some((b) => b.key === dir)) problems.push(`play pad missing ${dir}`);
  }
  if (!lay.buttons.some((b) => b.key === '1')) problems.push('play pad has no spell 1');
  if (!lay.buttons.some((b) => b.key === MORE_KEY)) problems.push('play pad has no MORE');

  const kit = padLayout('play', 390, 844, { top: 47, right: 0, bottom: 34, left: 0 }, true, 1);
  if (!kit.buttons.some((b) => b.key === 'I')) problems.push('kit band has no I');
  if (!kit.buttons.some((b) => b.key === 'i')) problems.push('kit band has no bag');

  const world = padLayout('play', 390, 844, { top: 0, right: 0, bottom: 0, left: 0 }, true, 2);
  for (const k of ['g', 'x', 'S', 'f', '>', '<', FACE.tavern, 'n']) {
    if (!world.buttons.some((b) => b.key === k)) problems.push(`world band missing ${k}`);
  }

  const court = padLayout('march', 390, 844, { top: 0, right: 0, bottom: 0, left: 0 }, true, 3);
  for (const k of ['H', 'O', 'M', 'V', 'K', 'Y', '[', ']']) {
    if (!court.buttons.some((b) => b.key === k)) problems.push(`court band missing ${k}`);
  }

  const seen = new Set();
  for (let i = 0; i < VERB_BANDS.length; i++) {
    const b = padLayout('play', 390, 844, { top: 0, right: 0, bottom: 0, left: 0 }, true, i);
    for (const btn of b.buttons) if (btn.key && btn.key !== MORE_KEY) seen.add(btn.key);
  }
  for (const k of verbKeys()) {
    if (!seen.has(k)) problems.push(`verb ${k} is on no play pad band`);
  }

  const title = padLayout('title', 390, 844, { top: 0, right: 0, bottom: 0, left: 0 }, true);
  if (!title.buttons.some((b) => b.key === 'Enter')) problems.push('title pad has no Enter');
  if (!title.buttons.some((b) => b.key === 'j')) problems.push('title pad has no files');

  const market = padLayout('market', 390, 844, { top: 0, right: 0, bottom: 0, left: 0 }, true);
  if (!market.buttons.some((b) => b.key === 'Tab')) problems.push('market pad has no Tab');

  const miss = hitPad(lay, -10, -10);
  if (miss) problems.push('a miss hit a pad button');
  const origin = lay.buttons[0];
  const hit = hitPad(lay, origin.x + 2, origin.y + 2);
  if (!hit) problems.push('a button did not hit itself');

  const z = pinchZoom(1, 100, 150);
  if (!(z > 1 && z < 2)) problems.push(`pinch 1.5x became ${z}`);
  if (pinchZoom(1, 0, 10) !== 1) problems.push('a zero span pinched');

  const gp = pollGamepad({ getGamepads: () => [] });
  if (gp.down.length || gp.hold.length) problems.push('an empty gamepad fired keys');
  const fakePad = {
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 6, value: i === 6 ? 1 : 0 })),
    axes: [0, 0, 0, 0],
  };
  const gpGet = pollGamepad({ getGamepads: () => [fakePad] });
  if (!gpGet.down.includes('g')) problems.push('LT did not pick up');
  const fakeRB = {
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 5, value: i === 5 ? 1 : 0 })),
    axes: [0, 0, 0, 0],
  };
  const gpTitle = pollGamepad({ getGamepads: () => [fakeRB] }, new Set(), 'title');
  if (!gpTitle.down.includes('x')) problems.push('title RB did not page the attract deck');

  const fakeWest = {
    buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: i === 2, value: i === 2 ? 1 : 0 })),
    axes: [0, 0, 0, 0],
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
  };
  const gpFiles = pollGamepad({ getGamepads: () => [fakeWest] }, new Set(), 'title');
  if (!gpFiles.down.includes('j')) problems.push('title west button did not open the files');
  if (gpFiles.family !== 'xbox') problems.push('an Xbox pad was not filed as xbox');

  const fakeLB = {
    buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: i === 4, value: i === 4 ? 1 : 0 })),
    axes: [0, 0, 0, 0],
    id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)',
  };
  const gpLB = pollGamepad({ getGamepads: () => [fakeLB] }, new Set(), 'play');
  if (gpLB.down.includes(',')) problems.push('play LB still sent comma');
  if (!gpLB.lb) problems.push('play LB did not page the ribbon');

  const ds4 = {
    id: 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',
    mapping: 'standard',
    buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: i === 0, value: i === 0 ? 1 : 0 })),
    axes: [0, 0, 0, -0.9],
  };
  const gp4 = pollGamepad({ getGamepads: () => [ds4] }, new Set(), 'play');
  if (gp4.family !== 'dualshock') problems.push('DualShock 09cc (USB and Bluetooth) was not dualshock');
  if (!gp4.down.includes('Enter')) problems.push('DualShock Cross did not confirm');
  if (gp4.slot !== 0) problems.push('right stick up was not verb slot 0');
  if (padFamily('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 05c4)') !== 'dualshock') {
    problems.push('DualShock v1 USB 05c4 was not dualshock');
  }
  if (padFamily('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ba0)') !== 'dualshock') {
    problems.push('DualShock wireless adaptor 0ba0 was not dualshock');
  }

  const ds = {
    id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',
    mapping: 'standard',
    buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: i === 6, value: i === 6 ? 1 : 0 })),
    axes: [0, 0, 1, 0],
  };
  const gpDs = pollGamepad({ getGamepads: () => [ds] }, new Set(), 'play');
  if (gpDs.family !== 'dualsense') problems.push('DualSense USB 0ce6 was not dualsense');
  if (!gpDs.down.includes('g')) problems.push('DualSense L2 did not pick up');
  if (gpDs.slot !== 2) problems.push('right stick right was not verb slot 2');
  if (padFamily('DualSense Edge Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0df2)') !== 'dualsense') {
    problems.push('DualSense Edge was not dualsense');
  }

  notePad('dualsense');
  if (glyph('confirm') !== 'Cross' || glyph('select') !== 'Create') problems.push('DualSense glyphs were wrong');
  notePad('dualshock');
  if (glyph('select') !== 'Share' || glyph('west') !== 'Square') problems.push('DualShock glyphs were wrong');
  notePad('xbox');
  if (glyph('confirm') !== 'A' || glyph('select') !== 'View' || glyph('start') !== 'Menu') {
    problems.push('Xbox glyphs were wrong');
  }

  const steam = edgesFromActions({
    active: true,
    family: 'dualsense',
    pressed: { Confirm: true, Next: true },
    move: { x: 0, y: 0 },
    verb: { x: 0, y: 0 },
  }, new Set(), 'menu');
  if (!steam.active || !steam.down.includes('Enter')) problems.push('Steam Input Confirm did not confirm');
  if (steam.family !== 'dualsense') problems.push('Steam Input family was dropped');
  const quiet = edgesFromActions({ active: false }, new Set(), 'play');
  if (quiet.active || quiet.down.length) problems.push('a quiet Steam Input still fired');
  notePad('xbox');

  // V1193_FIELD_SELF_CHECK -- both input backends read this same map.
  for (const row of FIELD_PAD) {
    const read = readStandardPad({ buttons: new Set([row.button]), mode: 'combat-view' });
    if (read.now.size !== 1 || !read.now.has(row.key) || !fieldGlyph(row.order)) {
      problems.push('field pad order failed: ' + row.order);
    }
  }
  if (readStandardPad({ buttons: new Set([7]), mode: 'combat-view' }).now.has('f')) {
    problems.push('field right trigger sounded retreat');
  }
  const inn = insets(null);
  if (inn.top < 0 || inn.bottom < 0) problems.push('insets went negative');
  if (backingScale(3.5) !== 3) problems.push('backing scale did not cap at 3');
  if (backingScale(0) < 1) problems.push('backing scale fell below 1');
  if (padReserve(false, true, 52) !== 0) problems.push('a desktop reserved pad space');
  if (!(padReserve(true, true, 52) > padReserve(true, false, 52))) {
    problems.push('portrait did not reserve more than landscape');
  }

  return problems;
}

export default {
  detect, viewportSize, insets, foldGap, padLayout, hitPad, padReserve,
  backingScale, pollGamepad, edgesFromActions, readStandardPad, pinchZoom, dist, selfCheck,
  MORE_KEY, VERB_BANDS, verbKeys, ALWAYS,
  padFamily, glyph, stickSlot, notePad, familyName,
};
