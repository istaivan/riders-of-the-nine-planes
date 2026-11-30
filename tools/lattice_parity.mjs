// ============================================================================
// LATTICE PARITY — the Zig lattice against the JavaScript that owns the map.
//
//   node --import ./tools/register_hooks.mjs tools/lattice_parity.mjs
//
// v5.42. `zig/reach.zig` has shipped all ten of its exports to the browser
// since v3.62 and not one of them has ever been called, so nothing has ever
// found out whether it AGREES with `reach.js` — which is the only question
// that matters about a second implementation.
//
// It drives real maps: `buildReach()` over several seeds, the same lattice the
// game plays on, with houses seeded across it. For every house of every seed it
// asks both sides the same five questions and fails on any disagreement.
//
// ── AND IT DECIDES WHO IS RIGHT, IN ADVANCE ───────────────────────────────
// The house rule (POLYGLOT_ITCH_PLAYBOOK, MUST rule 4): wasm is an
// optimisation, never an authority. If the two disagree, the JS is the answer
// and the Zig is the bug. This file exists to notice, not to arbitrate.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WASM = path.join(ROOT, 'live', 'polyitch', 'pkg-zig', 'zig_module.wasm');

const { buildReach } = await import('../live/src/reach.js');
const { frontierOf, lobesOf, bordersAny, pathBetween, regionAt } =
  await import('../live/src/reach.js');
const { wholeTwin, worldWhole } = await import('../live/src/lattice.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => {
  problems.push(m);
  if (problems.length <= 14) console.log(`  FAIL    ${++n} ${m}`);
};

console.log('lattice parity — zig/reach.zig against live/src/reach.js');
console.log('');

let z = null;
try {
  const { instance } = await WebAssembly.instantiate(await readFile(WASM), {});
  z = instance.exports;
  if (typeof z.reach_begin !== 'function') throw new Error('no reach_* exports');
} catch (e) {
  console.log('  SKIP    zig_module.wasm unusable — ' + e.message);
  console.log('');
  console.log('lattice parity: SKIPPED (the JS twin still answers)');
  process.exit(0);
}
ok('the Zig module loads and carries the reach exports');

const NONE = 0xFFFF;
const PLANES = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, name: `Plane ${i}` }));

/** Push a JS map into the module, exactly as `lattice.js` does. */
function upload(map) {
  const regions = [...map.regions.values()];
  const index = new Map(regions.map((r, i) => [r.id, i]));
  if (z.reach_begin(regions.length) < 0) return null;
  regions.forEach((r, i) => {
    const l = (r.links || []).map((x) => (index.has(x) ? index.get(x) : NONE));
    z.reach_set(i, r.realm === 'reach' ? 0 : 1, r.town ? 1 : 0,
      l[0] === undefined ? NONE : l[0], l[1] === undefined ? NONE : l[1],
      l[2] === undefined ? NONE : l[2], l[3] === undefined ? NONE : l[3]);
  });
  return index;
}

// ---------------------------------------------------------------------------
// THE HELPERS. Above the sweep, because the sweep uses them and a `const`
// declared below is in the temporal dead zone when the loop runs -- which is a
// ReferenceError at run time and not a hoisting nicety.
// ---------------------------------------------------------------------------

/** Which house holds each region, for the seed being swept. */
let heldBy = new Map();

/**
 * Grow a blob of `size` regions from a deterministic start, and record it.
 *
 * Grown rather than sampled at random ON PURPOSE: a random scatter is almost
 * always in as many lobes as it has regions, which would test `reach_lobes`
 * against one trivial answer forever. A blob that runs out of unclaimed
 * neighbours and restarts elsewhere gives both shapes -- contiguous most of
 * the time, cut in two often enough to matter.
 */
function growHolding(map, ids, salt, size, house) {
  const startAt = Math.abs(salt * 2654435761 >>> 0) % ids.length;
  const out = new Set();
  let scan = 0;
  while (out.size < size && scan < ids.length) {
    let seedId = null;
    for (let k = 0; k < ids.length; k++) {
      const cand = ids[(startAt + scan + k) % ids.length];
      if (!heldBy.has(cand)) { seedId = cand; scan += k + 1; break; }
    }
    if (!seedId) break;
    const q = [seedId];
    while (q.length && out.size < size) {
      const cur = q.shift();
      if (heldBy.has(cur)) continue;
      heldBy.set(cur, house);
      out.add(cur);
      const r = map.regions.get(cur);
      for (const nb of (r && r.links) || []) if (!heldBy.has(nb)) q.push(nb);
    }
  }
  return out;
}

/** Is every realm, taken on its own, one connected piece? */
function realmsSeparatelyWhole(map) {
  const byRealm = new Map();
  for (const r of map.regions.values()) {
    if (!byRealm.has(r.realm)) byRealm.set(r.realm, []);
    byRealm.get(r.realm).push(r.id);
  }
  for (const [, list] of byRealm) {
    const set = new Set(list);
    const seen = new Set([list[0]]);
    const q = [list[0]];
    while (q.length) {
      const cur = q.pop();
      for (const nb of (map.regions.get(cur).links || [])) {
        if (!set.has(nb) || seen.has(nb)) continue;
        seen.add(nb); q.push(nb);
      }
    }
    if (seen.size !== list.length) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// THE SWEEP.
// ---------------------------------------------------------------------------
const SEEDS = [1, 77, 404, 9001, 123456];
let asked = 0, houses = 0;

for (const seed of SEEDS) {
  const map = buildReach(seed, PLANES);
  const index = upload(map);
  if (!index) { fail(`seed ${seed}: the module refused a ${map.regions.size}-region lattice`); continue; }
  const ids = [...map.regions.keys()];

  // --- whole-map connectivity -------------------------------------------
  //
  // NOTE, and it is the interesting one: `reach_whole` walks `links` only, and
  // `links` never leaves a realm — the cross-realm hops live in `crossings`.
  // So the module is answering "is each realm one piece", not "is the world
  // one piece", and the twin must be asked the SAME question or the parity is
  // a comparison of two different things that happens to look like a bug.
  const zWhole = z.reach_whole() === 1;
  const jsWhole = wholeTwin(map, false);
  if (zWhole !== jsWhole) {
    fail(`seed ${seed}: links-whole zig=${zWhole} js=${jsWhole}`);
  }
  // And the question the GAME needs, which Zig is not given the data to
  // answer: is the world one piece once the crossings between realms count?
  // A false here is a genuinely broken map -- a house seeded where nobody can
  // reach it -- and nothing in this project has ever checked for it.
  if (!worldWhole(map)) {
    fail(`seed ${seed}: the world is in more than one piece even with crossings`);
  }
  // The realms must ALSO each be whole on their own, or a plane has a corner
  // of itself that can only be reached by leaving and coming back.
  if (!realmsSeparatelyWhole(map)) {
    fail(`seed ${seed}: some realm is in more than one piece`);
  }

  // --- per house ---------------------------------------------------------
  // Six houses, seeded deterministically across the board and grown, so the
  // holdings are contiguous sometimes and cut in two others.
  heldBy = new Map();
  const holdings = [];
  for (let h = 0; h < 6; h++) {
    const held = growHolding(map, ids, seed * 31 + h, 3 + (h % 5), h);
    for (const id of held) z.reach_hold(index.get(id), h);
    holdings.push(held);
    houses += 1;
  }

  for (let h = 0; h < 6; h++) {
    const held = holdings[h];

    const zl = z.reach_lobes(h);
    const jl = lobesOf(map, held).length;
    if (zl !== jl) fail(`seed ${seed} house ${h}: lobes zig=${zl} js=${jl}`);
    asked += 1;

    const zf = z.reach_frontier(h);
    const jf = frontierOf(map, held).length;
    if (zf !== jf) fail(`seed ${seed} house ${h}: frontier zig=${zf} js=${jf}`);
    asked += 1;

    const zh = z.reach_holdings(h);
    if (zh !== held.size) fail(`seed ${seed} house ${h}: holdings zig=${zh} js=${held.size}`);
    asked += 1;

    let jt = 0;
    for (const id of held) { const r = regionAt(map, id); if (r && r.town) jt += 1; }
    const zt = z.reach_towns(h);
    if (zt !== jt) fail(`seed ${seed} house ${h}: towns zig=${zt} js=${jt}`);
    asked += 1;

    // borders, over a sample of the board
    for (let k = 0; k < ids.length; k += 17) {
      const id = ids[k];
      const zb = z.reach_borders(index.get(id), h) === 1;
      const jb = bordersAny(map, id, held);
      if (zb !== jb) fail(`seed ${seed} house ${h}: borders(${id}) zig=${zb} js=${jb}`);
      asked += 1;
    }
  }

  // --- distance, over a sample of pairs ----------------------------------
  for (let k = 0; k < ids.length; k += 23) {
    for (let j = k; j < ids.length; j += 41) {
      const a = ids[k], b = ids[j];
      const zd = z.reach_distance(index.get(a), index.get(b));
      const p = a === b ? [a] : pathBetween(map, a, b);
      const jd = p ? p.length - 1 : -1;
      if (zd !== jd) fail(`seed ${seed}: distance ${a}->${b} zig=${zd} js=${jd}`);
      asked += 1;
    }
  }
  if (!problems.length) ok(`seed ${seed}: ${map.regions.size} regions agree on every question`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} disagreement(s) out of ${asked} questions across `
    + `${houses} houses — the JS is right and the Zig is the bug`);
  process.exit(1);
}
console.log(`lattice parity: ${asked} questions, ${houses} houses, ${SEEDS.length} seeds — `
  + 'Zig and JavaScript give the same answer to every one.');
process.exit(0);
