// ============================================================================
// STALL HARNESS — replay the two freezes until they FAIL on purpose.
//
//   node tools/stall_harness.mjs
//
// Writes tools/stall_last.rtl so the next agent can read the dump
// without opening F12. Exit 1 if any fixture lies.
// ============================================================================
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  StallWatch, parseRtl, ledgerPolicy, bootPolicy, cavePolicy, STALL_BUDGET,
} from '../live/src/stall.js';
import { joinPockets } from '../live/src/shapes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DUMP = path.join(ROOT, 'tools', 'stall_last.rtl');

const problems = [];
function fail(name, msg) { problems.push(`${name}: ${msg}`); }
function ok(name) { console.log(`  ok      ${name}`); }

// --- A. v2.88 / v3.14: 24 ledger blits on one title frame ---
{
  const w = new StallWatch({ console: false, seed: 288 });
  w.beginFrame('title');
  for (let i = 0; i < 24; i++) w.blit();
  const hits = w.endFrame(1840, 'shuffle');
  if (!hits.some((h) => h.kind === 'blit_over')) fail('A-wipe-blit', 'must catch 24 blits');
  else if (!hits.some((h) => h.kind === 'dt_over')) fail('A-dt', 'must catch 1840ms wall');
  else ok('A  v2.88 24-blit frame is a STALL');
}

// --- B. the 3.20 budget: two blits, the rest queued ---
{
  const cache = {};
  let blit = 0, queued = 0, hits = 0;
  for (let i = 0; i < 24; i++) {
    const r = ledgerPolicy(cache, 'mount-' + i + '.png', blit, STALL_BUDGET.blit);
    if (r.action === 'blit') blit = r.blitCount;
    else if (r.action === 'queue') queued++;
    else hits++;
  }
  if (blit !== 2 || queued !== 22) fail('B-budget', `blit=${blit} queued=${queued}`);
  else ok('B  budget 2 queues 22');
}

// --- C. cache-first: second pass is all hits ---
{
  const cache = {};
  let blit = 0;
  for (let pass = 0; pass < 2; pass++) {
    blit = 0;
    for (let i = 0; i < 24; i++) {
      const r = ledgerPolicy(cache, 'p-' + i + '.png', blit, 99);
      if (r.action === 'blit') blit = r.blitCount;
    }
    if (pass === 0 && blit !== 24) fail('C-fill', 'first pass fills');
    if (pass === 1 && blit !== 0) fail('C-hit', 'second pass must not blit');
  }
  if (!problems.some((p) => p.startsWith('C-'))) ok('C  cache-first second pass is free');
}

// --- D. THE BUG: wipe decoded, then draw the panel ---
{
  const cache = {};
  for (let i = 0; i < 24; i++) cache['m' + i] = { ready: true };
  let blit = 0;
  for (let i = 0; i < 24; i++) {
    const r = ledgerPolicy(cache, 'm' + i, blit, 99, { wipeDecoded: true });
    if (r.action === 'blit') blit = r.blitCount;
  }
  if (blit !== 24) fail('D-wipe', `wipe+draw blitted ${blit}, want 24 (the bug)`);
  else ok('D  wipe+draw is the freeze (caught)');
}

// --- E. THE FIX: wipe is forbidden; decoded stays ---
{
  const cache = {};
  for (let i = 0; i < 24; i++) cache['m' + i] = { ready: true };
  let blit = 0;
  for (let i = 0; i < 24; i++) {
    const r = ledgerPolicy(cache, 'm' + i, blit, STALL_BUDGET.blit, {});
    if (r.action === 'blit') blit = r.blitCount;
  }
  if (blit !== 0) fail('E-keep', `kept cache still blitted ${blit}`);
  else ok('E  decoded portraits survive the ledger landing');
}

// --- F. v3.14 newRun on one frame ---
{
  if (bootPolicy(5, 1).action !== 'stall') fail('F-boot', '5 chunks one frame must stall');
  else ok('F  all-in-one newRun is a STALL');
}

// --- G. v3.20 yielded boot ---
{
  let bad = false;
  for (let i = 0; i < 5; i++) {
    if (bootPolicy(1, 1).action !== 'ok') bad = true;
  }
  if (bad) fail('G-yield', 'one chunk per frame must pass');
  else ok('G  yielded boot is clean');
}

// --- I. v3.24: rot.js Cellular.connect on 128×88 is the 60% hang ---
{
  if (cavePolicy(true, 128 * 88).action !== 'stall') fail('I-rot', 'rot connect on the plane must stall');
  else if (cavePolicy(false, 128 * 88).action !== 'ok') fail('I-join', 'joinPockets must pass');
  else ok('I  rot connect on 128x88 is a STALL');
}

// --- J. the surveyor must not call rot connect ---
{
  const src = await readFile(path.join(ROOT, 'live', 'src', 'world.js'), 'utf8');
  if (/cell\.connect\s*\(/.test(src)) fail('J-connect', 'world.js still calls cell.connect');
  else ok('J  generatePlane does not call rot connect');
}

// --- K. joinPockets finishes a 128×88 split cave well inside the boot budget ---
{
  const W = 128, H = 88;
  const tiles = Array.from({ length: H }, () => new Array(W).fill(1));
  for (let y = 6; y < 28; y++)
    for (let x = 6; x < 40; x++) tiles[y][x] = 0;
  for (let y = 50; y < 78; y++)
    for (let x = 70; x < 118; x++) tiles[y][x] = 0;
  const t0 = performance.now();
  const floors = joinPockets(tiles, W, H);
  const ms = performance.now() - t0;
  if (floors.length < 200) fail('K-floors', `only ${floors.length} floors`);
  else if (ms > STALL_BUDGET.bootChunkMs) fail('K-ms', `joinPockets ${ms | 0}ms over ${STALL_BUDGET.bootChunkMs}`);
  else ok(`K  joinPockets ${ms | 0}ms / ${floors.length} floors`);
}

// --- H. dump is agent-readable ---
{
  const w = new StallWatch({ console: false, seed: 314 });
  w.beginFrame('shuffle');
  w.wipe(24);
  for (let i = 0; i < 24; i++) w.blit();
  w.endFrame(2000, 'shuffle');
  const text = w.dump();
  const p = parseRtl(text);
  if (!p.stalls.length || p.ok) fail('H-rtl', 'dump must parse as STALL not ok');
  else if (!/rtl 1/.test(text) || !/FAIL/.test(text)) fail('H-verbs', 'missing rtl/FAIL');
  else ok('H  .rtl dump greps');
  await writeFile(DUMP, text, 'utf8');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} failing`);
  for (const p of problems) console.log('  FAIL   ', p);
  process.exit(1);
}
console.log('stall harness: 11 fixtures, 0 failing');
console.log('dump: tools/stall_last.rtl');
process.exit(0);
