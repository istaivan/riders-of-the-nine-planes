// ============================================================================
// RIVALS PARITY — the JS twin against the real AssemblyScript roster.
//
//   node --import ./tools/register_hooks.mjs tools/rivals_parity.mjs
//
// v6.63. `live/src/rivals.js` ships a byte-faithful twin of
// `assembly/roster.ts` + `steering.ts` + `encounter.ts` + `chronicle.ts`, and
// the driver prefers the real `as_module.wasm` when the page has it. A twin
// nobody checks is a rumour; this drives both backings over IDENTICAL
// sequences and demands identical integers at every point — positions,
// destinations, momentum, flags, recognition sweeps, dispositions, chronicle
// totals. If the twin ever drifts from the wasm, the driver would answer
// differently in a browser without the module, and a March would carry
// different riders in two browsers.
//
// It also runs the wasm's own proof suites (`checkAll` from each module), so
// the shipped artefact is proven before the comparison starts.
// ============================================================================

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TWIN, setModule, RF_SEEN, RF_BOUND, RF_ALIVE, RF_WINDED, RF_YIELDED,
         EN_RODE, EN_KEPT, EN_FAILED, ENC_SIGHTED, DISP_CURIOUS, DISP_PROUD } from '../live/src/rivals.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

// ---------------------------------------------------------------------------
// 1. LOAD THE REAL MODULE, THE WAY THE PAGE DOES (env.abort only).
// ---------------------------------------------------------------------------
let wasm = null;
try {
  const bytes = await readFile(path.join(ROOT, 'live/polyitch/pkg-as/as_module.wasm'));
  const { instance } = await WebAssembly.instantiate(bytes, {
    env: { abort: () => { throw new Error('as_module abort()'); } },
  });
  wasm = instance.exports;
  ok('as_module.wasm instantiates with env.abort');
} catch (e) {
  fail(`as_module.wasm will not instantiate: ${e.message}`);
  process.exit(1);
}
setModule(wasm);

// ---------------------------------------------------------------------------
// 2. THE WASM'S OWN PROOFS.
// ---------------------------------------------------------------------------
// Each module's checkAll returns a COUNT of its own proofs (steering: 9,
// roster: 11, ...), so any positive return means the whole suite passed.
const proofNames = Object.keys(wasm).filter((n) => /^checkAll/.test(n));
if (proofNames.length === 0) fail('no checkAll proof found in as_module');
for (const name of proofNames) {
  const got = wasm[name]();
  if (got > 0) ok(`wasm ${name} passes (${got} proofs)`);
  else fail(`wasm ${name} returned ${got}`);
}

// ---------------------------------------------------------------------------
// 3. THE TWIN AGAINST THE WASM, STEP BY STEP.
// ---------------------------------------------------------------------------
const twin = TWIN;

function riderFields(eng, i) {
  return {
    x: eng.getX(i), y: eng.getY(i), dx: eng.getDestX(i), dy: eng.getDestY(i),
    hp: eng.getHp(i), mom: eng.getMomentum(i), st: eng.getStanding(i),
    gear: eng.getGear(i), flags: eng.getFlags(i), loco: eng.getLoco(i),
    mount: eng.getMount(i), arc: eng.getArcana(i), nrv: eng.getNerve(i),
  };
}

function assertSame(tag, a, b) {
  if (a !== b) fail(`${tag}: twin ${a} vs wasm ${b}`);
}

function compareRosters(tag, engA, engB) {
  const na = engA.rosterCount(), nb = engB.rosterCount();
  assertSame(`${tag} rosterCount`, na, nb);
  const aliveA = engA.countAlive(), aliveB = engB.countAlive();
  assertSame(`${tag} countAlive`, aliveA, aliveB);
  const stA = engA.totalStanding(), stB = engB.totalStanding();
  assertSame(`${tag} totalStanding`, stA, stB);
  for (let i = 0; i < na; i++) {
    const fa = riderFields(engA, i), fb = riderFields(engB, i);
    for (const k of Object.keys(fa)) {
      if (fa[k] !== fb[k]) {
        fail(`${tag} rider ${i} ${k}: twin ${fa[k]} vs wasm ${fb[k]}`);
        return;
      }
    }
  }
  ok(`${tag} — ${na} riders identical (x,y,dest,hp,mom,standing,gear,flags,loco,mount,arcana,nerve)`);
}

// --- spawn + reseat + 50 steering frames at dt=1/2, exactly like steering's
// own determinism proof, then more frames at dt=1/1 with replanning.
for (const seed of [4242, 7, 99991, 123456789]) {
  for (const eng of [twin, wasm]) {
    eng.clear();
    eng.resetCounters();   // the wasm's counters survive the self-checks above
    eng.spawnBand(seed >>> 0, 1, 20, 20, 12);
    eng.spawnBand((seed + 3) >>> 0, -1, 55, 30, 5);
    eng.reseat();
    eng.setDestination(0, 60, 60);
  }
  compareRosters(`seed ${seed} spawn`, twin, wasm);

  for (let f = 0; f < 80; f++) {
    for (const eng of [twin, wasm]) {
      eng.rehash();
      eng.separate(1);
      eng.stepAll(1, f % 2 === 0 ? 1 : 2);
      if (f % 9 === 0) eng.tickReplans(96, 72);
    }
  }
  compareRosters(`seed ${seed} after 80 frames`, twin, wasm);
  const mvA = twin.stepsSoFar(), mvB = wasm.stepsSoFar();
  assertSame(`seed ${seed} stepsSoFar`, mvA, mvB);
  const arA = twin.arrivalsSoFar(), arB = wasm.arrivalsSoFar();
  assertSame(`seed ${seed} arrivalsSoFar`, arA, arB);
  const rpA = twin.replansSoFar(), rpB = wasm.replansSoFar();
  assertSame(`seed ${seed} replansSoFar`, rpA, rpB);
}
ok('four seeds: 80 steering frames each identical (tiles, momentum, replans, arrivals)');

// --- recognition sweeps, from several vantage points and bonuses.
for (const eng of [twin, wasm]) {
  eng.clear();
  eng.spawnBand(4242, 1, 20, 20, 12);
  eng.reseat();
}
for (const [px, py, bonus] of [[20, 20, 0], [25, 25, 2], [10, 10, 0], [60, 40, 5]]) {
  const fa = twin.sweepRecognition(px, py, bonus);
  const fb = wasm.sweepRecognition(px, py, bonus);
  assertSame(`sweepRecognition(${px},${py},${bonus}) fresh`, fa, fb);
  const sa = twin.countSeen(), sb = wasm.countSeen();
  assertSame(`countSeen(${px},${py},${bonus})`, sa, sb);
  for (let i = 0; i < twin.rosterCount(); i++) {
    const ha = twin.hasFlag(i, RF_SEEN) ? 1 : 0;
    const hb = wasm.hasFlag(i, RF_SEEN) ? 1 : 0;
    if (ha !== hb) fail(`seed 4242 seen flag rider ${i}: twin ${ha} vs wasm ${hb}`);
  }
  for (let i = 0; i < twin.rosterCount(); i++) {
    const d = Math.max(Math.abs(twin.getX(i) - px), Math.abs(twin.getY(i) - py));
    for (const dist of [d, 3, 12]) {
      const ra = twin.recognise(i, dist, bonus);
      const rb = wasm.recognise(i, dist, bonus);
      if (ra !== rb) fail(`recognise(${i},${dist},${bonus}): twin ${ra} vs wasm ${rb}`);
    }
    const la = twin.legibilityOf(i), lb = wasm.legibilityOf(i);
    if (la !== lb) fail(`legibilityOf(${i}): twin ${la} vs wasm ${lb}`);
  }
}
ok('recognition sweeps identical (fresh counts, seen flags, recognise scores, legibility)');

// --- dispositions and the encounter sweep, over the same board.
for (const [ps, pg] of [[10, 1], [60, 9], [0, 0], [90, 5]]) {
  const da = twin.disposition(0, ps, pg);
  const db = wasm.disposition(0, ps, pg);
  assertSame(`disposition(0,${ps},${pg})`, da, db);
}
for (const eng of [twin, wasm]) {
  eng.resetCooldowns();
  eng.resetTallies();
}
const qa = twin.sweep(20, 20, 10, 3, 0);
const qb = wasm.sweep(20, 20, 10, 3, 0);
assertSame('sweep queue length', qa, qb);
if (qa === qb) {
  for (let k = 0; k < qa; k++) {
    const pa = twin.queueAt(k), pb = wasm.queueAt(k);
    if (pa !== pb) fail(`sweep queue[${k}]: twin ${pa} vs wasm ${pb}`);
    else {
      assertSame(`queue[${k}] kind`, twin.encKind(pa), wasm.encKind(pb));
      assertSame(`queue[${k}] dist`, twin.encDist(pa), wasm.encDist(pb));
      assertSame(`queue[${k}] rival`, twin.encRival(pa), wasm.encRival(pb));
    }
  }
}
for (let t = 0; t < 20; t++) {
  for (const eng of [twin, wasm]) eng.tickCooldowns();
}
const cA = twin.cooldownOf(0), cB = wasm.cooldownOf(0);
assertSame('cooldownOf(0) after 20 ticks', cA, cB);
ok('dispositions and the encounter sweep identical (queue contents, cooldowns)');

// --- chronicles: identical worths and totals for the same deeds.
assertSame('worthOf(rode,3)', twin.worthOf(EN_RODE, 3), wasm.worthOf(EN_RODE, 3));
assertSame('worthOf(kept,7)', twin.worthOf(EN_KEPT, 7), wasm.worthOf(EN_KEPT, 7));
assertSame('worthOf(failed,4)', twin.worthOf(EN_FAILED, 4), wasm.worthOf(EN_FAILED, 4));
for (const eng of [twin, wasm]) {
  eng.chronicleReset();
  eng.record(0, EN_RODE, 2, 1);
  eng.record(0, EN_KEPT, 7, 2);
  eng.record(0, EN_FAILED, 3, 3);
  eng.record(0, EN_RODE, 2, 4);
}
assertSame('chronicle total', twin.total(0), wasm.total(0));
assertSame('chronicle credits', twin.credits(0), wasm.credits(0));
assertSame('chronicle debits', twin.debits(0), wasm.debits(0));
assertSame('chronicle faith', twin.faith(0), wasm.faith(0));
assertSame('chronicle foldTotal', twin.foldTotal(0), wasm.foldTotal(0));
assertSame('chronicle entryCount', twin.entryCount(0), wasm.entryCount(0));
for (let k = 0; k < twin.entryCount(0); k++) {
  const pa = twin.entryAt(0, k), pb = wasm.entryAt(0, k);
  if (pa !== pb) fail(`chronicle entry[${k}]: twin ${pa} vs wasm ${pb}`);
}
const sa = twin.settleAll(), sb = wasm.settleAll();
assertSame('settleAll moved', sa, sb);
assertSame('standing after settleAll', twin.getStanding(0), wasm.getStanding(0));
ok('chronicles identical (worths, totals, credits, debits, faith, fold, settle)');

// --- the twin's own determinism (the property the wasm's check proves too).
twin.clear();
twin.spawnBand(4242, 1, 20, 20, 12);
twin.reseat();
twin.setDestination(0, 60, 60);
for (let f = 0; f < 50; f++) { twin.rehash(); twin.separate(1); twin.stepAll(1, 2); }
const ax = twin.getX(0), ay = twin.getY(0);
twin.clear();
twin.spawnBand(4242, 1, 20, 20, 12);
twin.reseat();
twin.setDestination(0, 60, 60);
for (let f = 0; f < 50; f++) { twin.rehash(); twin.separate(1); twin.stepAll(1, 2); }
if (twin.getX(0) === ax && twin.getY(0) === ay) ok('twin is deterministic (50 frames, dt 1/2)');
else fail(`twin not deterministic: ${twin.getX(0)},${twin.getY(0)} vs ${ax},${ay}`);

// ---------------------------------------------------------------------------
console.log('');
if (problems.length) {
  console.log(`rivals parity: ${problems.length} failing`);
  process.exit(1);
}
console.log('rivals parity: twin and wasm agree on every integer — roster, steering, recognition, disposition, chronicle.');
console.log('rivals parity: the March carries the same riders with or without the module.');
process.exit(0);
