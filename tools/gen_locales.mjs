// tools/gen_locales.mjs
// ============================================================================
// Mint the locales' heightfields (v11.53): ONE NDC rank-3 cube (locale × z × x,
// f32) and its PNG contact-sheet twin, into live/polyasset/locales/.
//
//   locales.ndc  every formation in live/src/locales.js, 73 × 61 cells a unit
//                apart, the field's own extent; the game's field reads it back
//                through live/polyasset/ndc.js (fail-soft to the recipe). One
//                file for twelve heightfields: pack, do not cut.
//   locales.png  the twin: the cube DECODED and drawn as twelve shaded tiles with
//                the formation's number, so the twin proves the round trip.
//
// JS is the authority: locales.cubeBytes() writes the bytes; this only files
// them. Additive: an existing file is kept unless --force, and then parked under
// _out/locales-prior/ (never in the web root).
//
//   node --import ./tools/register_hooks.mjs tools/gen_locales.mjs [--force]
// ============================================================================

import { writeFileSync, existsSync, mkdirSync, renameSync, readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'live', 'polyasset', 'locales');
const PRIOR = join(ROOT, '_out', 'locales-prior');
const FORCE = process.argv.includes('--force');
const LOC = await import('../live/src/locales.js');
await import('../live/polyasset/ndc.js');

mkdirSync(OUT, { recursive: true });
const keep = (p) => {
  if (!existsSync(p)) return true;
  if (!FORCE) { console.log(`  kept ${p} (exists; --force to remint, the old one is parked under _out/locales-prior/)`); return false; }
  mkdirSync(PRIOR, { recursive: true });
  renameSync(p, join(PRIOR, `${new Date().toISOString().replace(/[:.]/g, '-')}.${p.split(/[\\/]/).pop()}`));
  return true;
};

const ndcPath = join(OUT, 'locales.ndc');
if (keep(ndcPath)) writeFileSync(ndcPath, LOC.cubeBytes());
const cube = globalThis.decodeNDC(new Uint8Array(readFileSync(ndcPath)));

// the twin, from the decoded cube: twelve shaded tiles, 4 x 3
const n = cube.dims[0].size, NZ = cube.dims[1].size, NX = cube.dims[2].size;
const S = 3, PAD = 12, cols = 4, rows = Math.ceil(n / cols);
const W = cols * (NX * S + PAD) + PAD, H = rows * (NZ * S + PAD + 10) + PAD;
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < px.length; i += 3) { px[i] = 244; px[i + 1] = 238; px[i + 2] = 222; }
const dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { const o = (y * W + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } };
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
for (let i = 0; i < n; i++) {
  const ox = PAD + (i % cols) * (NX * S + PAD), oy = PAD + Math.floor(i / cols) * (NZ * S + PAD + 10) + 10;
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
    const h = cube.cells[(i * NZ + z) * NX + x];
    // a hypsometric tint: sea-blue low, meadow, tan, grey rock, white at the top
    const c = h < 0.14 ? [80, 140, 190] : h < 0.3 ? [120, 160, 90] : h < 0.5 ? [170, 160, 100] : h < 0.75 ? [140, 130, 120] : [230, 230, 235];
    const shade = 0.75 + 0.25 * h;
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) dot(ox + x * S + a, oy + (NZ - 1 - z) * S + b, c.map((v) => Math.round(v * shade)));
  }
  const s = String(i + 1).padStart(2, '0');
  for (let k = 0; k < s.length; k++) { const gl = DIG[+s[k]]; for (let q = 0; q < 15; q++) if (gl[q] === '1') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) dot(ox + k * 8 + (q % 3) * 2 + a, oy - 9 + Math.floor(q / 3) * 2 + b, [90, 40, 30]); }
}
function png(w, h, rgb) {
  const crcT = new Uint32Array(256).map((_, k) => { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const pngPath = join(OUT, 'locales.png');
if (keep(pngPath)) writeFileSync(pngPath, png(W, H, px));
console.log(`locales: ${n} formations in one NDC cube (${readFileSync(ndcPath).length} bytes, ${n}x${NZ}x${NX} f32); twin ${W}x${H}`);
process.exit(n === LOC.FORMATIONS.length ? 0 : 1);
