// ============================================================================
// BEAMFONT - polyasset 1.39.0 (house 2D form 'beam-letters'; from Riders of the Nine Planes 12.30 vectorfont.js, Claude Opus 5.5).
// THE BEAM LETTERS: a thin, faint, glowing stroke alphabet of the house's own, for any DPS game (unit hovers, arcade HUDs, vector titles).
//
// Douglas, 2026-11-16: the field's unit hover "exactly vector light faint font yet luminescent and thin like Asteroids and Battlezone
// classic Arcade letter font, nearly precisely but noninfringingly our own". So: no glyph is copied from any arcade ROM or font file.
// Every letter here was drawn for this game on a 4 x 6 grid (y down), in OUR hand: the round letters are CHAMFERED (45-degree cut
// corners, one unit), the zero is slashed, the M's vee stops halfway, the K's arms meet off the stem - a beam-drawn look by the same
// means the vector arcades used (straight strokes of light, nothing filled) and the same faint phosphor bloom, our own shapes.
// Drawn as lines on the canvas: a wide faint bloom pass (shadowBlur), then a thin bright core. Unknown characters draw as a small box.
// PURE: no imports.
// ============================================================================
export const MARK = 'POLYASSET_BEAMFONT';
export const GRID_W = 4, GRID_H = 6, ADVANCE = 6;   // a letter is 4 units wide on a 6-unit cap height; 2 units between letters

// Each glyph: strokes separated by '|', a stroke is x y pairs (grid units, y down). Drawn for this game (see the header).
const SRC = {
  A: '0 6 0 1.5 1.5 0 2.5 0 4 1.5 4 6|0 3.5 4 3.5',
  B: '0 0 3 0 4 1 4 2 3 3 0 3|3 3 4 4 4 5 3 6 0 6 0 0',
  C: '4 0 1 0 0 1 0 5 1 6 4 6',
  D: '0 0 2.5 0 4 1.5 4 4.5 2.5 6 0 6 0 0',
  E: '4 0 0 0 0 6 4 6|0 3 3 3',
  F: '4 0 0 0 0 6|0 3 3 3',
  G: '4 1 3 0 1 0 0 1 0 5 1 6 3 6 4 5 4 3.5 2 3.5',
  H: '0 0 0 6|4 0 4 6|0 3 4 3',
  I: '1 0 3 0|2 0 2 6|1 6 3 6',
  J: '4 0 4 5 3 6 1 6 0 5',
  K: '0 0 0 6|4 0 1 3 0 3|1 3 4 6',
  L: '0 0 0 6 4 6',
  M: '0 6 0 0 2 3 4 0 4 6',
  N: '0 6 0 0 4 6 4 0',
  O: '1 0 3 0 4 1 4 5 3 6 1 6 0 5 0 1 1 0',
  P: '0 6 0 0 3 0 4 1 4 2 3 3 0 3',
  Q: '1 0 3 0 4 1 4 4.5 2.5 6 1 6 0 5 0 1 1 0|2.5 4.5 4 6',
  R: '0 6 0 0 3 0 4 1 4 2 3 3 0 3|1.5 3 4 6',
  S: '4 1 3 0 1 0 0 1 0 2 1 3 3 3 4 4 4 5 3 6 1 6 0 5',
  T: '0 0 4 0|2 0 2 6',
  U: '0 0 0 5 1 6 3 6 4 5 4 0',
  V: '0 0 2 6 4 0',
  W: '0 0 0.8 6 2 3 3.2 6 4 0',
  X: '0 0 4 6|4 0 0 6',
  Y: '0 0 2 3 4 0|2 3 2 6',
  Z: '0 0 4 0 0 6 4 6',
  0: '1 0 3 0 4 1 4 5 3 6 1 6 0 5 0 1 1 0|4 1 0 5',
  1: '0.8 1.2 2 0 2 6|0.8 6 3.2 6',
  2: '0 1 1 0 3 0 4 1 4 2.4 0 6 4 6',
  3: '0 0 4 0 2 2.6 3 2.6 4 3.6 4 5 3 6 1 6 0 5',
  4: '3 6 3 0 0 4 4 4',
  5: '4 0 0 0 0 2.6 3 2.6 4 3.6 4 5 3 6 0 6',
  6: '3.5 0 1 0 0 1 0 5 1 6 3 6 4 5 4 3.6 3 2.6 0 2.6',
  7: '0 0 4 0 1.5 6',
  8: '1 0 3 0 4 1 4 2 3 3 1 3 0 2 0 1 1 0|1 3 0 4 0 5 1 6 3 6 4 5 4 4 3 3',
  9: '4 3.4 1 3.4 0 2.4 0 1 1 0 3 0 4 1 4 5 3 6 0.5 6',
  '-': '0.8 3 3.2 3',
  '.': '1.8 6 2.2 6 2.2 5.6 1.8 5.6 1.8 6',
  ',': '2.2 5.4 2.2 6 1.6 7',
  ':': '1.8 1.8 2.2 1.8|1.8 4.6 2.2 4.6',
  "'": '2 0 2 1.5',
  '/': '4 0 0 6',
  '(': '2.5 0 1 1.5 1 4.5 2.5 6',
  ')': '1.5 0 3 1.5 3 4.5 1.5 6',
  '+': '2 1.5 2 4.5|0.5 3 3.5 3',
  '%': '0 6 4 0|0.5 0.5 1.2 0.5|2.8 5.5 3.5 5.5',
  '?': '0 1 1 0 3 0 4 1 4 2 2 3.5 2 4.2|2 5.6 2 6',
  '!': '2 0 2 4.2|2 5.6 2 6',
  '#': '1 0 1 6|3 0 3 6|0 2 4 2|0 4 4 4',
  '*': '2 1 2 5|0.5 2 3.5 4|3.5 2 0.5 4',
  '<': '3.5 0.5 0.5 3 3.5 5.5',
  '>': '0.5 0.5 3.5 3 0.5 5.5',
  '=': '0.5 2 3.5 2|0.5 4 3.5 4',
  '·': '1.8 3 2.2 3',
};
const BOX = [[[0.5, 1], [3.5, 1], [3.5, 6], [0.5, 6], [0.5, 1]]];
/** The glyph table: char -> strokes of [x, y] points. */
export const GLYPHS = Object.freeze(Object.fromEntries(Object.entries(SRC).map(([k, v]) => [k, v.split('|').map((st) => {
  const n = st.trim().split(/\s+/).map(Number), pts = [];
  for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  return pts;
})])));
export function glyphOf(ch) { if (ch === ' ') return []; const c = String(ch).toUpperCase(); return GLYPHS[c] || BOX; }

/** The width in px of a line of text at cap height `size`. */
export function measure(text, size) { const u = size / GRID_H; return Math.max(0, String(text).length * ADVANCE - (ADVANCE - GRID_W)) * u; }

function strokeAll(ctx, text, x, y, u) {
  ctx.beginPath();
  let cx = x;
  for (const ch of String(text)) {
    for (const st of glyphOf(ch)) {
      if (!st.length) continue;
      ctx.moveTo(cx + st[0][0] * u, y + st[0][1] * u);
      if (st.length === 1) ctx.lineTo(cx + st[0][0] * u + 0.01, y + st[0][1] * u);
      for (let i = 1; i < st.length; i++) ctx.lineTo(cx + st[i][0] * u, y + st[i][1] * u);
    }
    cx += ADVANCE * u;
  }
  ctx.stroke();
}
/**
 * Draw `text` with its cap top-left at (x, y), `size` px tall. opts: color (the beam, '#a8f0ff'), glow (bloom px, 6), alpha (0.9),
 * width (core stroke px, ~size/11). Returns the width drawn.
 */
export function drawText(ctx, text, x, y, size, opts = {}) {
  if (!ctx || !text) return 0;
  const u = size / GRID_H, color = opts.color || '#a8f0ff', a = opts.alpha == null ? 0.9 : opts.alpha;
  const w = opts.width || Math.max(0.7, size / 11);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the bloom: the phosphor's faint halo
  ctx.globalAlpha = a * 0.45; ctx.strokeStyle = color; ctx.lineWidth = w * 2.4;
  if ('shadowBlur' in ctx) { ctx.shadowBlur = opts.glow == null ? 6 : opts.glow; ctx.shadowColor = color; }
  strokeAll(ctx, text, x, y, u);
  // the core: a thin, bright line of the beam
  if ('shadowBlur' in ctx) ctx.shadowBlur = 0;
  ctx.globalAlpha = a; ctx.strokeStyle = opts.core || mixWhite(color); ctx.lineWidth = w;
  strokeAll(ctx, text, x, y, u);
  ctx.restore();
  return measure(text, size);
}
function mixWhite(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex)); if (!m) return hex;
  const n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * 0.55));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function selfCheck() {
  const p = [];
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') if (!GLYPHS[ch] || !GLYPHS[ch].length) p.push(`no glyph ${ch}`);
  for (const [k, st] of Object.entries(GLYPHS)) for (const s of st) for (const [x, y] of s) if (!(x >= 0 && x <= GRID_W && y >= 0 && y <= GRID_H + 1)) p.push(`${k} leaves its grid`);
  if (GLYPHS.O === GLYPHS[0] || JSON.stringify(GLYPHS.O) === JSON.stringify(GLYPHS[0])) p.push('the zero is not told from the O');
  if (measure('AB', 12) !== (2 * ADVANCE - 2) * 2) p.push('measure');
  if (glyphOf(' ').length !== 0 || glyphOf('~') !== BOX) p.push('space or the unknown box');
  let strokes = 0; const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { strokes++; }, stroke() {} };
  if (!(drawText(ctx, 'STEADY 23', 0, 0, 12) > 0) || !(strokes > 20)) p.push('drawText drew nothing');
  return p;
}
