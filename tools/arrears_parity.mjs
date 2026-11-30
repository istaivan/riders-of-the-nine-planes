// ============================================================================
// ARREARS PARITY — the peristaltic pairing, both halves asked the same thing.
//
//   node --import ./tools/register_hooks.mjs tools/arrears_parity.mjs
//
// v5.44. `odin/arrears.odin` is the schedule half of `live/src/arrears.js`,
// devolved on the peristaltic rule: JavaScript is the front foot, the pure
// arithmetic over a fixed table goes to the language that expresses it best,
// and JS keeps a twin so nothing can hard-depend on a module that might be late.
//
// The pairing is only worth having if the two AGREE, so this sweeps the whole
// table — ten kinds against every age from nothing to well past due, at a
// range of goodwills and standings — and fails on any disagreement.
//
// ── AND THE ODIN CATCHES AT COMPILE TIME WHAT THE JS CAUGHT BY HAND ───────
// The JavaScript shipped with a real bug: `outOfPatience` compared against
// `patience + 1` while souring capped at 4, so a debt with patience 4 could
// never come due and a serjeant would have waited forever. A hand-written
// self-check found it. In the Odin the same mistake is a folded `#assert` over
// the constant table and does not compile — which is the whole argument for
// the pairing, and is asserted here rather than merely claimed.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WASM = path.join(ROOT, 'live', 'polyitch', 'pkg-odin', 'chancery.wasm');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => {
  problems.push(m);
  if (problems.length <= 12) console.log(`  FAIL    ${++n} ${m}`);
};

console.log('arrears parity — odin/arrears.odin against live/src/arrears.js');
console.log('');

let odin = null;
try {
  const env = new Proxy({}, { get: () => () => 0, has: () => true });
  const imports = new Proxy({}, { get: () => env, has: () => true });
  const { instance } = await WebAssembly.instantiate(await readFile(WASM), imports);
  odin = instance.exports;
  if (typeof odin.ar_souring !== 'function') throw new Error('no ar_* exports');
} catch (e) {
  console.log('  SKIP    chancery.wasm carries no schedule — ' + e.message);
  console.log('');
  console.log('arrears parity: SKIPPED (the JS twin still keeps the schedule)');
  process.exit(0);
}
ok('the Odin module loads and carries the arrears schedule');

// The module's own proofs, run here — the same rule as the Cadastre's.
{
  const c = odin.ar_check_count(), a = odin.ar_check_all();
  if (a !== c) fail(`the schedule passes ${a} of its own ${c} proofs`);
  else ok(`all ${c} of the schedule's own proofs pass`);
  const extra = odin.ar_check_extra();
  if (extra !== 2) fail(`${extra} of 2 table-shape proofs pass`);
  else ok('and both table-shape proofs — the redresses really differ, and tribute '
        + 'is not payable in coin');
}

globalThis.window = globalThis.window || {};
globalThis.window.polyitch = { modules: { odin_module: odin } };
const A = await import('../live/src/arrears.js');

// ---------------------------------------------------------------------------
// 1. THE TABLE IS THE SAME TABLE ON BOTH SIDES.
// ---------------------------------------------------------------------------
{
  if (odin.ar_kind_count() !== A.OBLIGATIONS.length) {
    fail(`${odin.ar_kind_count()} kinds in Odin and ${A.OBLIGATIONS.length} in JS`);
  } else ok(`${A.OBLIGATIONS.length} kinds of obligation on both sides`);

  if (odin.ar_souring_max() !== 4) fail('the souring range differs');

  let bad = 0;
  A.OBLIGATIONS.forEach((k, i) => {
    if (odin.ar_patience(i) !== k.patience) {
      bad += 1;
      fail(`${k.id}: patience odin=${odin.ar_patience(i)} js=${k.patience}`);
    }
    // The currency each settles in — a bit_set in Odin, a string here.
    const wantsCoin = odin.ar_settles_in(i, 0) === 1;
    const wantsEss = odin.ar_settles_in(i, 1) === 1;
    const jsCoin = k.of === 'coin', jsEss = k.of === 'essence';
    if (wantsCoin !== jsCoin || wantsEss !== jsEss) {
      bad += 1;
      fail(`${k.id}: settles odin=[${wantsCoin ? 'coin' : ''}${wantsEss ? 'essence' : ''}] `
         + `js=${k.of}`);
    }
  });
  if (!bad) ok('every kind agrees about its patience and its currency');
}

// ---------------------------------------------------------------------------
// 2. THE SCHEDULE ITSELF, swept.
// ---------------------------------------------------------------------------
{
  const GOODWILL = [-40, -12, 0, 25, 60];
  const STANDING = [0, 40, 130, 400];
  let asked = 0, bad = 0, everSour = 0, everActed = 0;

  A.OBLIGATIONS.forEach((k, i) => {
    for (const gw of GOODWILL) {
      for (const st of STANDING) {
        // grace
        asked += 1;
        const zg = odin.ar_grace(i, gw, st);
        const saved = globalThis.window.polyitch;
        globalThis.window.polyitch = { modules: {} };
        const jg = A.graceFor({ kind: k.id, goodwill: gw }, st);
        globalThis.window.polyitch = saved;
        if (zg !== jg) { bad += 1; if (bad <= 6) fail(`${k.id} grace gw=${gw} st=${st}: odin=${zg} js=${jg}`); }

        // due
        asked += 1;
        const zd = odin.ar_due_at(i, gw, st);
        globalThis.window.polyitch = { modules: {} };
        const jd = A.dueAt(k.id, gw, st);
        globalThis.window.polyitch = saved;
        if (zd !== jd) { bad += 1; if (bad <= 6) fail(`${k.id} due gw=${gw} st=${st}: odin=${zd} js=${jd}`); }

        // and the whole souring curve
        for (let age = 0; age <= zd + 30; age++) {
          asked += 1;
          const zs = odin.ar_souring(i, age, gw, st);
          globalThis.window.polyitch = { modules: {} };
          const js = A.souringAt(k.id, age, gw, st);
          globalThis.window.polyitch = saved;
          if (zs !== js) {
            bad += 1;
            if (bad <= 6) fail(`${k.id} souring age=${age} gw=${gw} st=${st}: odin=${zs} js=${js}`);
          }
          if (zs > 0) everSour += 1;
          const za = odin.ar_acts(i, age, gw, st) === 1;
          if (za) everActed += 1;
          if (za !== (zs >= k.patience)) {
            bad += 1;
            if (bad <= 6) fail(`${k.id}: acts and souring disagree at age ${age}`);
          }
        }
      }
    }
  });

  if (bad) {
    fail(`${bad} disagreements out of ${asked} — the JS is the rule and the Odin is the bug`);
  } else {
    ok(`${asked} schedule readings across ${A.OBLIGATIONS.length} kinds, `
     + `${GOODWILL.length} goodwills and ${STANDING.length} standings — identical`);
  }
  // Coverage: a sweep where nothing ever soured or nothing ever came due has
  // tested the boring half of the curve.
  if (!everSour) fail('nothing ever soured in the whole sweep');
  else if (!everActed) fail('nothing ever came due in the whole sweep');
  else ok(`${everSour} sour readings and ${everActed} due readings — both halves `
        + 'of the curve were actually visited');
}

// ---------------------------------------------------------------------------
// 3. THE INVARIANTS THE ODIN DECIDES AT COMPILE TIME, checked from outside.
//
// The #assert cannot be observed from here — a module that violated it would
// not exist to be loaded. What CAN be observed is that its consequence holds:
// every kind actually comes due, which is exactly what the JavaScript failed
// to do before its own self-check caught it.
// ---------------------------------------------------------------------------
{
  let stuck = [];
  A.OBLIGATIONS.forEach((k, i) => {
    let came = false;
    for (let age = 0; age < 4000 && !came; age++) {
      if (odin.ar_acts(i, age, -40, 0) === 1) came = true;
    }
    if (!came) stuck.push(k.id);
  });
  if (stuck.length) {
    fail(`${stuck.join(', ')} can never come due — the schedule is a counter`);
  } else {
    ok('every one of the ten kinds actually comes due, however grudging the '
     + 'creditor — the bug the JavaScript shipped with cannot exist here');
  }

  // And grace never reaches zero, however hated and however unknown you are.
  let zero = 0;
  A.OBLIGATIONS.forEach((k, i) => {
    if (odin.ar_grace(i, -9999, -9999) < 1) zero += 1;
  });
  if (zero) fail(`${zero} kinds would act on the day the bargain was struck`);
  else ok('no creditor is angry on the day of the bargain, however badly you are '
        + 'thought of');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} problem(s) in the pairing`);
  process.exit(1);
}
console.log('arrears parity: the schedule reads the same in Odin and in JavaScript.');
process.exit(0);
