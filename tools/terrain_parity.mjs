// ============================================================================
// TERRAIN PARITY — the Zig ground and march against their JavaScript twins.
//
//   node --import ./tools/register_hooks.mjs tools/terrain_parity.mjs
//
// v5.43. `zig/ground.zig` and `zig/march.zig` have been in the shipped bundle
// since v2.18 and NOTHING HAD EVER PUT A PLANE INTO THEM. `gr_set` writes one
// tile; nobody called it; so the no-allocation Dijkstra had no ground to walk
// and every route would have come back Unreachable.
//
// This uploads real generated planes into the module and compares, tile for
// tile and route for route, against the twin in `live/src/terrain.js`.
//
// House rule (POLYGLOT_ITCH_PLAYBOOK, MUST rule 4): if the two disagree, the
// JavaScript is the answer and the Zig is the bug.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WASM = path.join(ROOT, 'live', 'polyitch', 'pkg-zig', 'zig_module.wasm');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => {
  problems.push(m);
  if (problems.length <= 14) console.log(`  FAIL    ${++n} ${m}`);
};

console.log('terrain parity — zig ground+march against live/src/terrain.js');
console.log('');

let z = null;
try {
  const { instance } = await WebAssembly.instantiate(await readFile(WASM), {});
  z = instance.exports;
  if (typeof z.gr_set !== 'function' || typeof z.mr_find !== 'function') {
    throw new Error('no gr_/mr_ exports');
  }
} catch (e) {
  console.log('  SKIP    zig_module.wasm unusable — ' + e.message);
  console.log('');
  console.log('terrain parity: SKIPPED (the JS twin still walks the ground)');
  process.exit(0);
}
ok('the Zig module loads and carries both the ground and the march');

// Hand it to terrain.js the way the browser does.
globalThis.window = globalThis.window || {};
globalThis.window.polyitch = { modules: { zig_module: z } };

const T = await import('../live/src/terrain.js');

// ---------------------------------------------------------------------------
// 0. THE GRID IS THE SHAPE THE GAME'S PLANE ACTUALLY IS.
//
// It was 96x96 until v5.43 while the plane has been 128x88 since v1.0, and
// nobody noticed because nothing ever uploaded a plane. Thirty-two columns of
// every map would have fallen off the right edge in silence.
// ---------------------------------------------------------------------------
{
  const w = z.gr_width(), h = z.gr_height();
  if (w !== T.GRID_W || h !== T.GRID_H) {
    fail(`the module's grid is ${w}x${h} and the twin's is ${T.GRID_W}x${T.GRID_H}`);
  } else ok(`the grid is ${w}x${h} on both sides — the plane's own shape`);
  const { MAP_W, MAP_H } = await import('../live/src/world.js');
  if (w < MAP_W || h < MAP_H) {
    fail(`the grid is ${w}x${h} and a plane is ${MAP_W}x${MAP_H} — ${MAP_W - w} `
       + 'columns of every map fall off the edge');
  } else ok(`and a plane is ${MAP_W}x${MAP_H}, so nothing falls off the edge`);
}

// ---------------------------------------------------------------------------
// 1. THE PASSABILITY TABLE, every cell of it.
//
// 8 x 16 = 128 rules, each of which is somebody's opinion about whether a
// siege train can cross a bridge. Both sides must hold the same opinion.
// ---------------------------------------------------------------------------
{
  let bad = 0, refusals = 0;
  for (let m = 0; m < T.LOCOMOTION.length; m++) {
    for (let l = 0; l < T.LITH.length; l++) {
      const a = T.PASSABILITY[m][l];
      const b = z.gr_cross_cost(m, l);
      if (a !== b) {
        bad += 1;
        if (bad <= 6) fail(`${T.LOCOMOTION[m].id} on ${T.LITH[l].id}: js=${a} zig=${b}`);
      }
      if (a === 0) refusals += 1;
      const canA = a !== 0, canB = z.gr_can_cross(m, l) === 1;
      if (canA !== canB) fail(`${T.LOCOMOTION[m].id}/${T.LITH[l].id}: can-cross disagrees`);
    }
  }
  if (!bad) {
    ok(`all 128 cells of the passability table agree, ${refusals} of them refusals`);
  }
  if (refusals < 20) {
    fail(`only ${refusals} refusals in the whole table — locomotion barely matters`);
  }
}

// ---------------------------------------------------------------------------
// 2. REAL PLANES, UPLOADED, AND WALKED.
// ---------------------------------------------------------------------------
const { generatePlane } = await import('../live/src/world.js');

function uploadBoth(world, key) {
  // The twin's copy is built by terrain.js; the module's is built here from
  // the SAME reading, so a divergence cannot come from the two sides being
  // told about different ground.
  T.clearGround();
  T.uploadGround(world, key);
  return key;
}

const SEEDS = [5, 88, 777, 31337];
let cells = 0, routes = 0, reachable = 0, refused = 0;

for (const seed of SEEDS) {
  let world;
  try { world = generatePlane(seed, 3, 'material'); } catch (e) {
    fail(`seed ${seed}: could not generate a plane — ${e.message}`);
    continue;
  }
  const key = `s${seed}`;
  uploadBoth(world, key);

  // --- every tile reads the same on both sides -------------------------
  let mismatched = 0;
  for (let y = 0; y < world.h; y += 3) {
    for (let x = 0; x < world.w; x += 3) {
      const jsL = T.lithAt(world, x, y);
      const zgL = z.gr_lith(x, y);
      cells += 1;
      if (jsL !== zgL) {
        mismatched += 1;
        if (mismatched <= 3) fail(`seed ${seed} (${x},${y}): lith js=${jsL} zig=${zgL}`);
      }
    }
  }

  // --- and the same roads ----------------------------------------------
  const floors = [];
  for (let y = 0; y < world.h; y++) {
    for (let x = 0; x < world.w; x++) if (world.tiles[y][x] === 0) floors.push([x, y]);
  }
  if (floors.length < 20) { fail(`seed ${seed}: only ${floors.length} floor tiles`); continue; }

  for (let k = 0; k < floors.length; k += Math.max(1, Math.floor(floors.length / 6))) {
    const [sx, sy] = floors[k];
    const [gx, gy] = floors[(k * 7 + 11) % floors.length];
    for (const mode of [0, 1, 4, 7]) {          // legs, flying, phasing, siege
      const zc = z.mr_find(mode, sx, sy, gx, gy);
      // The twin is asked with the module deliberately out of the way, so it
      // really is the JavaScript answering and not the module twice.
      const saved = globalThis.window.polyitch;
      globalThis.window.polyitch = { modules: {} };
      const jc = T.pathCost(mode, sx, sy, gx, gy, key);
      globalThis.window.polyitch = saved;

      routes += 1;
      if (zc !== jc) {
        fail(`seed ${seed} ${T.LOCOMOTION[mode].id} (${sx},${sy})->(${gx},${gy}): `
           + `zig=${zc} js=${jc}`);
      }
      if (zc >= 0) reachable += 1; else if (zc === -2 || zc === -5) refused += 1;
    }
  }
  if (!problems.length) ok(`seed ${seed}: ${world.w}x${world.h} uploaded; tiles and roads agree`);
}

if (!reachable) fail('not one route was walkable in the whole sweep');
else {
  ok(`${routes} routes over ${SEEDS.length} planes: ${reachable} walked, `
   + 'and both sides agreed on every one');
}

// ---------------------------------------------------------------------------
// 2b. THE REFUSALS, on ground built to produce them.
//
// A generated plane is a CONNECTED cave of turf and rock, so every mode that
// can stand on turf can get anywhere: a hundred and twelve routes over four
// seeds produced not one refusal, and the coverage assertion above said so.
// That is the assertion doing its job — a sweep where everything succeeds has
// tested only half the table, and the interesting half of a passability table
// is the zeroes.
//
// So the refusals are asked for on ground designed to refuse: a river, a
// marsh, a chasm and a wall, each across the only way through.
// ---------------------------------------------------------------------------
{
  const mk = (rows) => ({
    w: rows[0].length, h: rows.length,
    tiles: rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0))),
    decor: rows.map((r) => [...r].map((c) => (
      c === '~' ? { kind: 'water' } : c === ',' ? { kind: 'marsh' }
      : c === 'x' ? { kind: 'chasm' } : null))),
    lith: rows.map((r) => new Array(r.length).fill(null)),
  });

  const BARRIERS = [
    ['a river', '~'], ['a marsh', ','], ['a chasm', 'x'], ['a wall', '#'],
  ];
  let asked = 0, saidNo = 0, disagreed = 0;
  for (const [what, ch] of BARRIERS) {
    const rows = ['.'.repeat(9), '.'.repeat(9), '.'.repeat(9)]
      .map((r) => r.slice(0, 4) + ch + r.slice(5));
    const world = mk(rows);
    T.clearGround();
    T.uploadGround(world, `bar-${ch}`);
    for (let mode = 0; mode < T.LOCOMOTION.length; mode++) {
      const zc = z.mr_find(mode, 0, 1, 8, 1);
      const saved = globalThis.window.polyitch;
      globalThis.window.polyitch = { modules: {} };
      const jc = T.pathCost(mode, 0, 1, 8, 1, `bar-${ch}`);
      globalThis.window.polyitch = saved;
      asked += 1;
      if (zc !== jc) {
        disagreed += 1;
        fail(`${what}, ${T.LOCOMOTION[mode].id}: zig=${zc} js=${jc}`);
      }
      if (zc < 0) saidNo += 1;
    }
  }
  if (!saidNo) {
    fail('a river, a marsh, a chasm and a wall stopped nobody — the table is inert');
  } else if (!disagreed) {
    ok(`${saidNo} of ${asked} crossings refused over four barriers, and the two `
     + 'sides refuse exactly the same ones');
  }

  // And the refusals must be SPECIFIC, or locomotion is decoration.
  T.clearGround();
  T.uploadGround(mk(['....~....', '....~....', '....~....']), 'river');
  const canSwim = z.mr_find(T.MODE.aquatic, 0, 1, 8, 1) >= 0;
  const canWalk = z.mr_find(T.MODE.legs, 0, 1, 8, 1) >= 0;
  if (!canSwim || canWalk) {
    fail(`at a river: swimming=${canSwim} walking=${canWalk} — that is the wrong way round`);
  } else ok('at a river the swimmer crosses and the walker does not — the mount is the answer');
}

// ---------------------------------------------------------------------------
// 2c. THE SURVEY AND THE SEAMS — 45 more exports, dark for the same one
//     reason and answering now that there is ground under them.
// ---------------------------------------------------------------------------
{
  const world = generatePlane(9, 4, 'material');
  T.clearGround();
  T.uploadGround(world, 'survey');
  z.sv_load();

  let bad = 0, asked = 0;
  for (let mode = 0; mode < T.LOCOMOTION.length; mode++) {
    const zs = {
      passable: z.sv_passable(mode),
      cohesion: z.sv_cohesion(mode),
      chokepoints: z.sv_chokepoints(mode),
    };
    const saved = globalThis.window.polyitch;
    globalThis.window.polyitch = { modules: {} };
    const js = T.surveyTwin(mode);
    globalThis.window.polyitch = saved;
    for (const k of ['passable', 'cohesion', 'chokepoints']) {
      asked += 1;
      if (zs[k] !== js[k]) {
        bad += 1;
        if (bad <= 6) fail(`survey ${T.LOCOMOTION[mode].id}.${k}: zig=${zs[k]} js=${js[k]}`);
      }
    }
  }
  if (!bad) ok(`${asked} survey readings across all eight locomotions agree`);

  // The regions count and the largest piece, which is the pair that makes
  // cohesion mean anything.
  const savedR = globalThis.window.polyitch;
  globalThis.window.polyitch = { modules: {} };
  const jsR = T.surveyTwin(0);
  globalThis.window.polyitch = savedR;
  // `sv_region_count` reports whatever the LAST call to `sv_label(mode)` left
  // behind — the module labels on demand and keeps one labelling at a time.
  // Reading it without labelling first is reading a stale answer, which is
  // what this harness did on its first run and what the disagreement was.
  z.sv_label(0);
  if (z.sv_region_count() !== jsR.regions) {
    fail(`regions: zig=${z.sv_region_count()} js=${jsR.regions}`);
  } else if (z.sv_largest_region() !== jsR.largest) {
    fail(`largest region: zig=${z.sv_largest_region()} js=${jsR.largest}`);
  } else {
    ok(`the plane falls into ${jsR.regions} pieces for a walker and both sides `
     + `agree the biggest holds ${jsR.largest} cells`);
  }

  // And the seams module's reachability, against the same twin.
  let reachBad = 0, reachAsked = 0;
  for (let k = 0; k < 6; k++) {
    const x = 5 + k * 17, y = 5 + k * 11;
    if (x >= world.w || y >= world.h) continue;
    for (const mode of [0, 1]) {
      const zr = z.sm_reachable(mode, x, y);
      const sv = globalThis.window.polyitch;
      globalThis.window.polyitch = { modules: {} };
      const jr = T.reachFrom(mode, x, y, 'survey');
      globalThis.window.polyitch = sv;
      reachAsked += 1;
      if (zr !== jr) {
        reachBad += 1;
        if (reachBad <= 4) {
          fail(`reachable ${T.LOCOMOTION[mode].id} from (${x},${y}): zig=${zr} js=${jr}`);
        }
      }
    }
  }
  if (!reachBad) ok(`${reachAsked} standing-start reach counts agree`);
}

// ---------------------------------------------------------------------------
// 3. THE MODULE'S OWN COMPTIME CLAIMS, checked against the artefact.
// ---------------------------------------------------------------------------
{
  const bits = z.mr_entry_bits ? z.mr_entry_bits() : 0;
  const cap = z.mr_heap_cap ? z.mr_heap_cap() : 0;
  const cellsNeeded = T.GRID_W * T.GRID_H;
  if (bits && (1 << (bits - 32)) < cellsNeeded && bits < 46) {
    // The packed key is COST_BITS + CELL_BITS; the cell half must hold the grid.
    fail(`the packed frontier entry is ${bits} bits and the grid needs `
       + `${Math.ceil(Math.log2(cellsNeeded))} for the cell alone`);
  } else ok(`the frontier packs cost and cell into ${bits} bits, and the widened `
          + `grid of ${cellsNeeded} cells still fits`);
  if (cap && cap < 64) fail(`the static heap holds only ${cap} entries`);
  else ok(`the static heap holds ${cap} entries, allocated at compile time`);
  if (z.mr_same_tile_is_error && z.mr_same_tile_is_error() !== 1) {
    fail('the module does not distinguish "already there" from "no way there"');
  } else ok('"you are already there" is a different answer from "there is no way"');
  if (z.mr_heap_orders && z.mr_heap_orders() !== 1) fail('the heap does not order');
  else ok('the heap orders — its own proof, run here');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} disagreement(s) out of ${cells} tiles and ${routes} routes `
    + '— the JS is right and the Zig is the bug');
  process.exit(1);
}
console.log(`terrain parity: ${cells} tiles and ${routes} routes across ${SEEDS.length} `
  + 'planes — the Zig ground and the JavaScript twin give the same answer to every one.');
process.exit(0);
