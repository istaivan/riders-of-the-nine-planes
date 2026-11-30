// tools/gen_classicons.mjs
// ============================================================================
// Mint the class icons (v11.54): ONE SLD sprite ledger (polyasset Sprite Ledger,
// 4bpp, 8x8 tiles, deduplicated) and its PNG contact-sheet twin, into
// live/polyasset/classicons/.
//
//   classicons.sld  every icon in live/src/classicons.js as a 16x16 sprite; the
//                   panes read it back through live/polyasset/sld.js (fail-soft
//                   to the recipe). One file for the whole set.
//   classicons.png  the twin: the ledger DECODED and blitted at 4x with the id
//                   under each, so the twin proves the round trip.
//
// JS is the authority: classicons.ledgerBytes() writes the bytes; this files
// them. Additive: an existing file is kept unless --force, and then parked under
// _out/classicons-prior/ (never in the web root).
//
//   node --import ./tools/register_hooks.mjs tools/gen_classicons.mjs [--force]
// ============================================================================

import { writeFileSync, existsSync, mkdirSync, renameSync, readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'live', 'polyasset', 'classicons');
const PRIOR = join(ROOT, '_out', 'classicons-prior');
const FORCE = process.argv.includes('--force');
await import('../live/polyasset/sld.js');
const C = await import('../live/src/classicons.js');

mkdirSync(OUT, { recursive: true });
const keep = (p) => {
  if (!existsSync(p)) return true;
  if (!FORCE) { console.log(`  kept ${p} (exists; --force to remint, the old one is parked under _out/classicons-prior/)`); return false; }
  mkdirSync(PRIOR, { recursive: true });
  renameSync(p, join(PRIOR, `${new Date().toISOString().replace(/[:.]/g, '-')}.${p.split(/[\\/]/).pop()}`));
  return true;
};
const sldPath = join(OUT, 'classicons.sld');
if (keep(sldPath)) writeFileSync(sldPath, C.ledgerBytes());
const dir = globalThis.parseSLD(new Uint8Array(readFileSync(sldPath)));
const bank = globalThis.assembleSLD(dir, dir.payload);
const names = bank.groups[0].sprites.map((s) => s.name);

// the twin: 4x, eight to a row, the id under each in a 3x5 pixel font (letters a-z)
const S = 4, PAD = 8, cols = 8, rows = Math.ceil(names.length / cols), cellW = 16 * S + PAD + 20, cellH = 16 * S + PAD + 12;
const W = cols * cellW + PAD, H = rows * cellH + PAD;
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < px.length; i += 3) { px[i] = 244; px[i + 1] = 238; px[i + 2] = 222; }
const dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { const o = (y * W + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } };
const FONT = { a: '010101111101101', b: '110101110101110', c: '011100100100011', d: '110101101101110', e: '111100110100111', f: '111100110100100', g: '011100101101011', h: '101101111101101', i: '111010010010111', j: '001001001101010', k: '101101110101101', l: '100100100100111', m: '101111111101101', n: '110101101101101', o: '010101101101010', p: '110101110100100', q: '010101101111011', r: '110101110101101', s: '011100010001110', t: '111010010010010', u: '101101101101111', v: '101101101101010', w: '101101111111101', x: '101101010101101', y: '101101010010010', z: '111001010100111' };
names.forEach((name, i) => {
  const ox = PAD + (i % cols) * cellW, oy = PAD + Math.floor(i / cols) * cellH;
  const img = globalThis.blitSLD(bank, name);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const o = (y * img.width + x) * 4;
    if (!img.rgba[o + 3]) continue;
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) dot(ox + x * S + a, oy + y * S + b, [img.rgba[o], img.rgba[o + 1], img.rgba[o + 2]]);
  }
  for (let k = 0; k < Math.min(name.length, 11); k++) { const gl = FONT[name[k]]; if (!gl) continue; for (let q = 0; q < 15; q++) if (gl[q] === '1') dot(ox + k * 4 + (q % 3), oy + 16 * S + 3 + Math.floor(q / 3), [90, 40, 30]); }
});
function png(w, h, rgb) {
  const crcT = new Uint32Array(256).map((_, k) => { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const pngPath = join(OUT, 'classicons.png');
if (keep(pngPath)) writeFileSync(pngPath, png(W, H, px));
console.log(`classicons: ${names.length} icons in one SLD ledger (${readFileSync(sldPath).length} bytes, ${bank.groups[0].tiles.length} tiles); twin ${W}x${H}`);
process.exit(names.length === C.IDS.length ? 0 : 1);
