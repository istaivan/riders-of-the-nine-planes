// ============================================================================
// ORDINANCE PARITY — the city's law, in C++ and in JavaScript, must be the
// same law.
//
//   node --import ./tools/register_hooks.mjs tools/ordinance_parity.mjs
//   node --import ./tools/register_hooks.mjs tools/ordinance_parity.mjs --self-test
//
// WHY THIS EXISTS — a v7.11 finding, not a design.
//
// `cpp/ordinance.cpp` and `cpp/district.cpp` each carry TEN runtime
// self-checks and export them as `ord_check_all` / `dist_check_all`. Ten
// proofs each — the charge is free only outside a charter, the watch only
// ever climbs, the gate bonds exactly what it forbids, standing IS the map.
// **Nothing had ever called them.** They were compiled into the shipped wasm
// and never run: the same defect as a module self-check nobody discovers.
//
// And `polyglot.js` carries a JS TWIN of both tables, above a comment
// promising that "a twin answers when the module is absent, so the law does
// not change with the toolchain." IT CHANGED. With the module absent the twin
// said no ward in any city was sanctuary and every ward would take a horse,
// because two bridge entries fell through to `() => 0` and `() => 1`; and the
// twin's watch could not fire at all, because `jsOrdEnter` never recorded
// which charter the rider had walked into. Nothing could see any of it,
// because nothing compared the two implementations.
//
// This does. Every charter, every ban bit, every ward, both ways — and it
// reaches the C++ through `emglue.mjs`, because Emscripten minifies the
// module's export names to single letters and every other audit in this tree
// looks them up by their real names and silently finds nothing.
// ============================================================================

import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { installDom } from './domstub.mjs';
import { loadEmscripten, emPaths } from './emglue.mjs';

installDom();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PG } = await import(pathToFileURL(path.join(ROOT, 'live', 'src', 'polyglot.js')).href);

const problems = [];
const fail = (m) => { problems.push(m); if (problems.length <= 24) console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

console.log('ordinance parity — the city\'s law, twice, and they must agree\n');

// ---------------------------------------------------------------------------
// THE KERNEL, reached the way the page reaches it.
// ---------------------------------------------------------------------------
const anything = new Proxy({}, { get: () => () => 0, has: () => true });
let K = null;
try {
  const p = emPaths(ROOT, 'pkg-cpp', 'cpp_module');
  const mod = await loadEmscripten(p.wasm, p.glue,
    { env: anything, wasi_snapshot_preview1: anything });
  if (mod.byName('ord_charter_count')) {
    K = (fn, ...a) => { const f = mod.byName(fn); return f ? f(...a) : null; };
    ok(`the C++ module loads headless (${mod.map.size} exports mapped through the glue`
      + `${mod.minified ? ', which minifies every one of them' : ''})`);
  }
} catch (e) {
  note('the C++ module would not instantiate: ' + e.message);
}
if (!K) {
  fail('the C++ ordinance kernel could not be reached — this harness would be '
    + 'comparing the twin against itself and proving nothing');
}

// ---------------------------------------------------------------------------
// 1. THE KERNELS' OWN CHECKS, RUN AT LAST.
// ---------------------------------------------------------------------------
if (K) {
  for (const [what, all, count] of [
    ['ordinance', 'ord_check_all', 'ord_check_count'],
    ['district', 'dist_check_all', 'dist_check_count'],
  ]) {
    const want = K(count);
    const got = K(all);
    if (!(want > 0)) fail(`the ${what} kernel claims to carry no self-checks at all`);
    else if (got !== want) fail(`the ${what} kernel passes ${got} of its own ${want} checks`);
    else ok(`the ${what} kernel passes all ${want} of its own checks`);
  }
}

// ---------------------------------------------------------------------------
// 2. THE COUNTS. Everything below iterates these, so a disagreement here
//    would make every comparison after it meaningless.
// ---------------------------------------------------------------------------
const CHARTERS = PG.ordCharterCount();
const BANS = PG.ordBanBits();
const WARDS = PG.distWardCount();
if (K) {
  let bad = 0;
  for (const [what, fn, twin] of [
    ['charters', 'ord_charter_count', CHARTERS],
    ['ban bits', 'ord_ban_bits', BANS],
    ['wards', 'dist_ward_count', WARDS],
  ]) {
    const k = K(fn);
    if (k !== twin) { bad++; fail(`the kernel counts ${k} ${what} and the twin counts ${twin}`); }
  }
  if (!bad) ok(`${CHARTERS} charters, ${BANS} ban bits, ${WARDS} wards — kernel and twin agree`);
}

// ---------------------------------------------------------------------------
// 3. EVERY CHARTER, EVERY QUESTION, BOTH IMPLEMENTATIONS.
// ---------------------------------------------------------------------------
{
  let mismatches = 0;
  let lastWatch = -1;
  let anyForbids = false;
  for (let c = 0; c < CHARTERS; c++) {
    const name = PG.ordCharterName(c);
    if (!name) fail(`charter ${c} has no name`);
    if (!PG.ordNotice(c)) fail(`charter ${c} (${name}) puts up no notice`);

    if (K) {
      for (const [what, fn, twin] of [
        ['forbids', 'ord_forbidden', PG.ordForbidden(c)],
        ['a watch of', 'ord_watch_strength', PG.ordWatchStrength(c)],
        ['a toll of', 'ord_entry_price', PG.ordEntryPrice(c)],
      ]) {
        const k = K(fn, c);
        if (k !== twin) {
          mismatches += 1;
          fail(`charter ${c} (${name}): the kernel says it ${what} ${k}, the twin says ${twin}`);
        }
      }
    }

    // THE SAME SET, ASKED TWO WAYS. `ordForbidden` hands back the whole
    // bitfield and `ordForbids` answers one bit; if those disagree the gate
    // bonds one thing and the watch punishes another.
    const bits = PG.ordForbidden(c);
    for (let b = 0; b < BANS; b++) {
      const bit = 1 << b;
      const inSet = (bits & bit) !== 0;
      if (inSet !== !!PG.ordForbids(c, bit)) {
        fail(`charter ${c} (${name}): the bitfield and ordForbids disagree about ban ${bit}`);
      }
      if (K && !!K('ord_forbids', c, bit) !== inSet) {
        mismatches += 1;
        fail(`charter ${c} (${name}): kernel and twin disagree about ban ${bit}`);
      }
      if (inSet) anyForbids = true;
    }

    // The watch strengthens up the ladder. (The toll does NOT climb
    // monotonically and is not asserted to: open country uses -999 as "there
    // is no gate here at all", which is a sentinel and not a price.)
    const watch = PG.ordWatchStrength(c);
    if (watch < lastWatch) {
      fail(`charter ${c} (${name}) keeps a weaker watch (${watch}) than the one below it`);
    }
    lastWatch = watch;
  }
  if (!anyForbids) fail('no charter forbids anything — the whole law is decoration');
  if (!mismatches && K) ok('every charter forbids, watches and charges the same in both languages');
  ok(`the watch strengthens up the ladder, ending at ${lastWatch}`);

  // Out of range is answered, not thrown: the client passes a charter it read
  // off a site, and a bad one must not take the page down.
  for (const bad of [-1, CHARTERS, 999]) {
    if (PG.ordForbidden(bad) !== 0) fail(`charter ${bad} forbade something`);
    if (PG.ordWatchStrength(bad) !== 0) fail(`charter ${bad} kept a watch`);
    if (K && K('ord_forbidden', bad) !== 0) fail(`the kernel let charter ${bad} forbid something`);
  }
  ok('a charter off the end of the ladder answers with nothing rather than throwing');
}

// ---------------------------------------------------------------------------
// 4. THE WARDS — where the twin was lying.
// ---------------------------------------------------------------------------
{
  let mismatches = 0;
  let sanctuaries = 0;
  let horseless = 0;
  for (let w = 0; w < WARDS; w++) {
    const name = PG.distWardName(w);
    if (!name) fail(`ward ${w} has no name`);
    if (!PG.distWardWhat(w)) fail(`ward ${w} (${name}) says nothing about itself`);

    const th = PG.distThreshold(w);
    const sanc = PG.distIsSanctuary(w) ? 1 : 0;
    const horse = PG.distMountAllowed(w) ? 1 : 0;
    if (sanc) sanctuaries++;
    if (!horse) horseless++;

    if (K) {
      const pairs = [
        ['a threshold of', K('dist_threshold', w), th],
        ['sanctuary', K('dist_is_sanctuary', w) ? 1 : 0, sanc],
        ['a horse', K('dist_mount_allowed', w) ? 1 : 0, horse],
      ];
      for (const [what, k, twin] of pairs) {
        if (k !== twin) {
          mismatches += 1;
          fail(`ward ${w} (${name}): the kernel says ${what} ${k}, the twin says ${twin}`);
        }
      }
    }

    // THE THRESHOLD IS THE DOOR — except where sanctuary holds the door open
    // for everybody, which is the kernel's rule and now the twin's.
    for (const standing of [-2000, -999, -100, th - 1, th, th + 1, 0, 100]) {
      const may = !!PG.distMayEnter(w, standing, 0);
      const should = sanc ? true : standing >= th;
      if (may !== should) {
        fail(`ward ${w} (${name}) has a threshold of ${th}${sanc ? ' and is sanctuary' : ''} `
          + `but ${may ? 'admits' : 'refuses'} standing ${standing}`);
      }
      if (K && !!K('dist_may_enter', w, standing, 0) !== may) {
        mismatches += 1;
        fail(`ward ${w} (${name}): kernel and twin disagree about standing ${standing}`);
      }
      if (may && !sanc && !PG.distReachable(w, standing)) {
        fail(`ward ${w} (${name}) admits standing ${standing} and is not reachable at it`);
      }
    }

    // AND THE HORSE IS ADVISORY, IN BOTH. Measured, not assumed: the kernel's
    // `dist_may_enter` ignores `mounted` entirely, so a ward that will not
    // take a horse still admits the rider and it is the CALLER's business to
    // make him get down. A twin stricter than its kernel is as wrong as one
    // that is laxer, so the laxness is asserted on purpose.
    if (K) {
      const foot = !!K('dist_may_enter', w, 100, 0);
      const up = !!K('dist_may_enter', w, 100, 1);
      if (foot !== up) {
        note(`ward ${w} (${name}): the kernel DOES gate on the horse — the twin must too`);
      }
      if (!!PG.distMayEnter(w, 100, 1) !== up) {
        mismatches += 1;
        fail(`ward ${w} (${name}): kernel and twin disagree about a mounted rider`);
      }
    }
  }
  if (!sanctuaries) {
    fail('no ward is sanctuary — the city has nowhere a rider cannot be taken from');
  } else ok(`${sanctuaries} ward(s) are sanctuary ground`);
  if (!horseless) {
    fail('every ward admits a horse — the walled city has no rule about riding in it');
  } else ok(`${horseless} of ${WARDS} wards will not take a horse`);
  if (!mismatches && K) ok('every ward reads the same in both languages, threshold to horse');
  ok('the threshold IS the door: distMayEnter and distThreshold never disagree');

  for (const bad of [-1, WARDS, 999]) {
    if (PG.distMayEnter(bad, 100, 0)) fail(`ward ${bad} admitted somebody`);
    if (K && K('dist_may_enter', bad, 100, 0)) fail(`the kernel let ward ${bad} admit somebody`);
  }
  ok('a ward off the end of the city admits nobody rather than throwing');
}

// ---------------------------------------------------------------------------
// 5. THE WATCH IS A MACHINE WITH A MEMORY — in both, and to the same shape.
// ---------------------------------------------------------------------------
{
  PG.ordEnter(3, 100, 0);
  for (let i = 0; i < 12; i++) PG.ordAttempt(1 /* Ban::Charge */, 0);
  const hot = { state: PG.ordWatchState(), heat: PG.ordHeat() };
  if (!(hot.state > 0)) {
    fail('twelve charges in a capital and the twin\'s watch never noticed');
  } else if (!(hot.heat > 0)) {
    fail('the twin\'s watch noticed and carried no heat for it');
  } else {
    ok(`twelve charges in a capital take the twin's watch to `
      + `${PG.ordWatchName(hot.state)} at heat ${hot.heat}`);
  }

  // Behaving cools it — the half nothing had ever called, so the watch could
  // only ever climb.
  PG.ordBehave(200);
  const cool = { state: PG.ordWatchState(), heat: PG.ordHeat() };
  if (!(cool.heat < hot.heat)) {
    fail(`behaving for two hundred turns left the twin's heat at ${cool.heat}`);
  } else ok(`and behaving cools it from ${hot.heat} to ${cool.heat}`);
  if (cool.state > hot.state) fail('behaving made the twin\'s watch angrier');

  // A fresh gate is a fresh reputation.
  PG.ordEnter(1, 50, 0);
  if (PG.ordHeat() !== 0) fail('a rider carried heat from one town into the next');
  else ok('a fresh gate is a fresh reputation');

  // And open country forbids nothing, so the watch cannot fire there.
  PG.ordEnter(0, 0, 0);
  if (PG.ordAttempt(1, 0) !== -1) fail('the watch noticed a charge in open country');
  else ok('a charge in open country is nobody\'s business');

  if (K) {
    K('ord_enter', 3, 100, 0);
    for (let i = 0; i < 12; i++) K('ord_attempt', 1, 0);
    const k = { state: K('ord_watch_state'), heat: K('ord_heat') };
    // The two need not agree on the exact heat curve — the twin is a
    // fail-soft stand-in, not a reimplementation — but they must agree on the
    // SHAPE, or a player learns one rule and meets another.
    if ((k.state > 0) !== (hot.state > 0)) {
      fail(`after twelve charges the kernel's watch is ${k.state} and the twin's `
        + `is ${hot.state} — one noticed and the other did not`);
    } else if ((k.heat > 0) !== (hot.heat > 0)) {
      fail('one implementation carries heat for twelve charges and the other does not');
    } else {
      ok(`kernel and twin agree on the shape: watch ${k.state}/${hot.state}, `
        + `heat ${k.heat}/${hot.heat}`);
    }
    K('ord_behave', 200);
    if (!(K('ord_heat') < k.heat)) fail('behaving did not cool the kernel either');
  }
}

// ---------------------------------------------------------------------------
// 6. THE WARD GRID a town lays over its own streets.
// ---------------------------------------------------------------------------
{
  const { generateTown, wardGrid } = await import(
    pathToFileURL(path.join(ROOT, 'live', 'src', 'town.js')).href);
  let plans = 0, deepest = 0;
  for (const size of ['hamlet', 'town', 'city', 'seat']) {
    for (let s = 1; s <= 6; s++) {
      const plan = generateTown(s * 977, { size, name: 'a town' });
      const wards = wardGrid(plan, WARDS);
      plans++;
      if (!wards || wards.length !== plan.h) {
        fail(`${size}: the ward grid is not the town's height`);
        break;
      }
      let bad = 0;
      const seen = new Set();
      for (let y = 0; y < plan.h; y++) {
        if (wards[y].length !== plan.w) { bad++; break; }
        for (let x = 0; x < plan.w; x++) {
          const w = wards[y][x];
          if (!(w >= 0 && w < WARDS)) bad++;
          seen.add(w);
        }
      }
      if (bad) { fail(`${size} seed ${s}: ${bad} tile(s) carry a ward outside 0..${WARDS - 1}`); break; }
      deepest = Math.max(deepest, Math.max(...seen));
      // The gate is the outside, or the ward layer is telling a different
      // story from the town it is laid over.
      for (const g of plan.gates || []) {
        if (wards[g.y][g.x] !== 0) {
          fail(`${size} seed ${s}: a gate stands in ward ${wards[g.y][g.x]}, not at the edge`);
        }
      }
    }
  }
  ok(`${plans} town plans carry a ward grid, in range, gates at the edge, deepest ward ${deepest}`);
  if (!deepest) fail('every town is one ward deep — the district layer is flat');
}

if (process.argv.includes('--self-test')) {
  const before = problems.length;
  fail('a deliberate problem');
  console.log(problems.length > before
    ? '\nself-test: ok — a reported problem is caught'
    : '\nself-test: FAIL — the harness ignores problems');
  process.exit(problems.length > before ? 0 : 1);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} failing`);
  process.exit(1);
}
console.log('ordinance parity: the law is the same law in both languages, and both '
  + 'kernels pass their own checks.');
process.exit(0);
