// tools/gen_fortplans.mjs
// ============================================================================
// Mint the fortification plans (v11.51): one AutoCAD R12 DXF block library and
// its PNG contact sheet, into live/polyasset/fortifications/.
//
//   fortifications.dxf  every plan in live/src/fortcraft.js as a BLOCK, inserted
//                       on a titled sheet, with a coloured LAYER table. Opens in
//                       AutoCAD, LibreCAD, QCAD; imports into UE5 (Datasmith).
//   fortifications.png  the twin: the DXF read back by live/polyasset/dxf.js
//                       (polyasset 1.27.0) and drawn, layer by layer, in the
//                       AutoCAD colours, numbered as the sheet numbers them. It
//                       is drawn from the DECODED file, so the twin itself proves
//                       the library round-trips.
//
// JS is the authority: fortcraft.planOf writes the geometry; this only files it.
// Additive: an existing file is never overwritten unless --force is given, and
// then the old one is kept beside it as <name>.<stamp>.prior.
//
//   node --import ./tools/register_hooks.mjs tools/gen_fortplans.mjs [--force]
// ============================================================================

import { writeFileSync, existsSync, mkdirSync, renameSync, readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'live', 'polyasset', 'fortifications');
const FORCE = process.argv.includes('--force');
const FC = await import('../live/src/fortcraft.js');
await import('../live/polyasset/dxf.js');

mkdirSync(OUT, { recursive: true });
// v11.52 — a prior mint is kept (KEEP-FOREVER) but parked under _out/, not in the web root: the
// FULL zip counts every loose file against its thousand (940 at v11.51), and a prior is not for the page.
const PRIOR = join(ROOT, '_out', 'fortifications-prior');
const keep = (p) => {
  if (!existsSync(p)) return true;
  if (!FORCE) { console.log(`  kept ${p} (exists; --force to remint, the old one is parked under _out/fortifications-prior/)`); return false; }
  mkdirSync(PRIOR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  renameSync(p, join(PRIOR, `${stamp}.${p.split(/[\\/]/).pop()}`));
  return true;
};

// ---- the DXF ----
const dxfPath = join(OUT, 'fortifications.dxf');
const dxf = FC.libraryDXF();
if (keep(dxfPath)) writeFileSync(dxfPath, dxf, 'ascii');
const text = readFileSync(dxfPath, 'ascii');
const geom = globalThis.decodeDXF(text);
if (geom.warnings.length) console.log('  decoder warnings:', geom.warnings.join('; '));

// ---- the PNG twin, from the decoded DXF ----
const COLOR = { 1: [200, 40, 40], 2: [190, 150, 20], 3: [40, 140, 60], 4: [30, 140, 170], 5: [40, 70, 190], 6: [160, 50, 160], 7: [30, 30, 36], 8: [110, 110, 110], 9: [150, 150, 150], 30: [220, 110, 20], 32: [140, 90, 40], 40: [210, 160, 30] };
const S = 1.2, PAD = 20;
const cols = FC.LIBRARY_COLS, rows = Math.ceil(FC.FORTIFICATIONS.length / cols), cell = FC.LIBRARY_CELL;
const W = Math.ceil(cols * cell * S + PAD * 2), Hh = Math.ceil(rows * cell * S + PAD * 2);
const px = new Uint8Array(W * Hh * 3);
for (let i = 0; i < px.length; i += 3) { px[i] = 244; px[i + 1] = 238; px[i + 2] = 222; }   // the paper
const toPx = (x, y) => [Math.round(PAD + (x + cell / 2) * S), Math.round(PAD + (-y + cell / 2) * S)];
const dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < Hh) { const o = (y * W + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } };
function seg(a, b, c) {
  let [x0, y0] = a; const [x1, y1] = b;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let n = 0; n < 20000; n++) { dot(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
}
const inkOf = (L) => COLOR[(geom.layers[L] || {}).color] || COLOR[7];
for (const [L, b] of Object.entries(geom.byLayer)) {
  if (L.startsWith('SHEET')) continue;
  const c = inkOf(L);
  for (const l of b.lines) seg(toPx(l[0], l[1]), toPx(l[2], l[3]), c);
  for (const p of b.polys) for (let i = 1; i < p.length; i++) seg(toPx(p[i - 1][0], p[i - 1][1]), toPx(p[i][0], p[i][1]), c);
  for (const ci of b.circles) {
    const n = Math.max(16, Math.ceil(ci[2] * S * 2));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      seg(toPx(ci[0] + Math.cos(a0) * ci[2], ci[1] + Math.sin(a0) * ci[2]), toPx(ci[0] + Math.cos(a1) * ci[2], ci[1] + Math.sin(a1) * ci[2]), c);
    }
  }
}
// the sheet's numbers, in a 3x5 pixel figure, so the twin can be read against the DXF titles
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function number(n, x, y) {
  const s = String(n).padStart(3, '0');
  for (let k = 0; k < s.length; k++) {
    const g = DIG[+s[k]];
    for (let i = 0; i < 15; i++) if (g[i] === '1') for (let a = 0; a < 2; a++) for (let b2 = 0; b2 < 2; b2++) dot(x + k * 8 + (i % 3) * 2 + a, y + Math.floor(i / 3) * 2 + b2, [90, 40, 30]);
  }
}
FC.FORTIFICATIONS.forEach((f, i) => { const [sx, sy] = FC.sheetSpot(i); const [x, y] = toPx(sx - cell / 2 + 6, sy + cell / 2 - 6); number(i + 1, x, y); });

function png(w, h, rgb) {
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const pngPath = join(OUT, 'fortifications.png');
if (keep(pngPath)) writeFileSync(pngPath, png(W, Hh, px));

const blocks = Object.keys(geom.blocks).length;
console.log(`fortifications: ${FC.FORTIFICATIONS.length} plans (${JSON.stringify(FC.counts())}); DXF ${text.length} bytes, ${blocks} blocks decoded; PNG ${W}x${Hh}`);
process.exit(blocks === FC.FORTIFICATIONS.length ? 0 : 1);
