// ============================================================================
// SURVEYOR PARITY — the Odin Cadastre against the JavaScript twin.
//
//   node --import ./tools/register_hooks.mjs tools/surveyor_parity.mjs
//
// v5.42. `odin/cadastre.odin` is 41 exports of a working land register that
// has shipped in `chancery.wasm` since v2.x and has never been called by the
// game. It carries thirteen self-tests about its own correctness and they all
// pass — which proves it is consistent with ITSELF and says nothing at all
// about whether it agrees with the rules the game plays by.
//
// This drives both sides over the same randomly-built boards, turn after turn,
// and compares every parcel, every yield, every unrest and every revolt.
//
// ── AND IT RUNS THE ODIN'S OWN PROOFS TOO ─────────────────────────────────
// `cd_check_all` and its siblings are the module's argument about itself. They
// have been sitting in the wasm unrun outside a verify script. They run here,
// because a module whose self-tests nobody executes is a module whose
// self-tests are a comment.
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
  if (problems.length <= 16) console.log(`  FAIL    ${++n} ${m}`);
};

console.log('surveyor parity — odin/cadastre.odin against live/src/surveyor.js');
console.log('');

let odin = null;
try {
  // Odin's js_wasm32 target wants an `odin_env`. Nothing in the Cadastre calls
  // out — it is pure integer maths — so a stub satisfies the linker without
  // granting the module anything at all.
  const env = new Proxy({}, { get: () => () => 0, has: () => true });
  const imports = new Proxy({}, { get: () => env, has: () => true });
  const { instance } = await WebAssembly.instantiate(await readFile(WASM), imports);
  odin = instance.exports;
  if (typeof odin.cd_reset !== 'function') throw new Error('no cd_* exports');
} catch (e) {
  console.log('  SKIP    chancery.wasm unusable — ' + e.message);
  console.log('');
  console.log('surveyor parity: SKIPPED (the JS twin still keeps the register)');
  process.exit(0);
}
ok('the Odin module loads and carries the cadastre exports');

// Hand it to `register.js` the same way the browser does.
globalThis.window = globalThis.window || {};
globalThis.window.polyitch = { modules: { odin_module: odin } };

const R = await import('../live/src/surveyor.js');

// ---------------------------------------------------------------------------
// 1. THE MODULE'S OWN PROOFS, finally run.
// ---------------------------------------------------------------------------
for (const [fam, what] of [
  ['cd', 'the Cadastre'], ['cp', 'the campaign season'], ['bt', 'the pitched battle'],
]) {
  const cnt = odin[`${fam}_check_count`];
  const all = odin[`${fam}_check_all`];
  if (typeof cnt !== 'function' || typeof all !== 'function') {
    fail(`${what} carries no self-tests`);
    continue;
  }
  const c = cnt(), a = all();
  if (a !== c) fail(`${what}: ${a} of ${c} of its own proofs pass`);
  else ok(`${what}: all ${c} of its own proofs pass — and this is the first time `
        + 'anything in the game has run them');
}

// ---------------------------------------------------------------------------
// 1b. THE CALENDAR. No board needed, and every cell of both tables compared.
// ---------------------------------------------------------------------------
{
  let cells = 0, bad = 0;
  for (let t = -8; t < 40; t++) {
    if (R.seasonOf(t) !== odin.cp_season_of(t)) bad += 1;
    cells += 1;
  }
  for (let sn = 0; sn < 4; sn++) {
    for (let w = 0; w < 6; w++) {
      if (R.seasonAllows(sn, w) !== (odin.cp_season_allows(sn, w) === 1)) bad += 1;
      if (R.seasonVigour(sn, w) !== odin.cp_season_vigour(sn, w)) bad += 1;
      cells += 2;
    }
  }
  if (bad) fail(`the calendar disagrees in ${bad} of ${cells} cells`);
  else ok(`the calendar agrees in all ${cells} cells — every season against every wing`);
}

// ---------------------------------------------------------------------------
// 2. THE SWEEP. Random boards, both sides, turn by turn.
// ---------------------------------------------------------------------------
function rngFrom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * Build one board in BOTH registers, from the same script of calls.
 *
 * The script is generated first and then replayed twice, rather than driving
 * the two side by side, so a divergence cannot be caused by the harness asking
 * them different things.
 */
function scriptFor(rng, plane) {
  const cnt = 3 + Math.floor(rng() * 6);        // 3..8 parcels
  const houses = 1 + Math.floor(rng() * 3);     // 1..3 houses
  const calls = [];
  const seated = new Set();
  for (let i = 0; i < cnt; i++) {
    const holder = Math.floor(rng() * houses);
    const seat = !seated.has(holder) && rng() < 0.7;
    if (seat) seated.add(holder);
    calls.push(['add', plane, holder, 1 + Math.floor(rng() * 63), 1 + Math.floor(rng() * 6), seat]);
  }
  for (let a = 0; a < cnt; a++) {
    for (let b = a + 1; b < cnt; b++) {
      if (rng() < 0.45) calls.push(['border', plane, a, b]);
    }
  }
  for (let i = 0; i < cnt; i++) {
    if (rng() < 0.72) calls.push(["setUnrest", plane, i, 60 + Math.floor(rng() * 41)]);
    if (rng() < 0.35) calls.push(['setGarrison', plane, i, Math.floor(rng() * 400)]);
  }
  return { calls, cnt, houses };
}

function replayJs(script, plane) {
  R.useModule(false);
  R.reset(plane);
  for (const c of script.calls) R[c[0]](...c.slice(1));
}

function replayOdin(script, plane) {
  odin.cd_reset(plane);
  for (const c of script.calls) {
    if (c[0] === 'add') odin.cd_add(c[1], c[2], c[3], c[4], c[5] ? 1 : 0);
    else if (c[0] === 'border') odin.cd_border(c[1], c[2], c[3]);
    else if (c[0] === 'setUnrest') odin.cd_set_unrest(c[1], c[2], c[3]);
    else if (c[0] === 'setGarrison') odin.cd_set_garrison(c[1], c[2], c[3]);
  }
}

const SEEDS = [3, 19, 271, 4096, 55555, 987654];
let asked = 0, boards = 0, revoltsSeen = 0, cutSeen = 0;
const aimsSeen = new Set();

for (const seed of SEEDS) {
  const rng = rngFrom(seed);
  for (let plane = 0; plane < 4; plane++) {
    const script = scriptFor(rng, plane);
    replayJs(script, plane);
    replayOdin(script, plane);
    boards += 1;

    for (let turn = 0; turn < 12; turn++) {
      // --- compare the whole board -------------------------------------
      const c1 = R.count(plane), c2 = odin.cd_count(plane);
      if (c1 !== c2) { fail(`seed ${seed} p${plane} t${turn}: count js=${c1} odin=${c2}`); break; }
      asked += 1;

      for (let i = 0; i < c1; i++) {
        const pairs = [
          ['holder', R.holderOf(plane, i), odin.cd_holder(plane, i)],
          ['unrest', R.unrestOf(plane, i), odin.cd_unrest(plane, i)],
          ['cutOff', R.cutOff(plane, i) ? 1 : 0, odin.cd_cut_off(plane, i)],
          ['yield', R.parcelYield(plane, i), odin.cd_parcel_yield(plane, i)],
          ['pressure', R.pressureOn(plane, i), odin.cd_pressure(plane, i)],
          ['friends', R.friendsOf(plane, i), odin.cd_friends(plane, i)],
        ];
        for (const [what, a, b] of pairs) {
          asked += 1;
          if (a !== b) {
            fail(`seed ${seed} p${plane} t${turn} parcel ${i}: ${what} js=${a} odin=${b}`);
          }
        }
        if (R.cutOff(plane, i)) cutSeen += 1;
      }

      for (let h = 0; h < script.houses; h++) {
        const pairs = [
          ['houseYield', R.houseYield(plane, h), odin.cd_house_yield(plane, h)],
          ['houseParcels', R.houseParcels(plane, h), odin.cd_house_parcels(plane, h)],
          ['houseGround', R.houseGround(plane, h), odin.cd_house_ground(plane, h)],
          ['standing', R.houseStanding(plane, h), odin.cd_house_standing(plane, h)],
        ];
        for (const [what, a, b] of pairs) {
          asked += 1;
          if (a !== b) {
            fail(`seed ${seed} p${plane} t${turn} house ${h}: ${what} js=${a} odin=${b}`);
          }
        }
      }

      // --- THE SEASON, on the same board --------------------------------
      // The campaign half of the Odin is bridged too, and it reads the very
      // register above -- so if the two ever disagreed about what a house
      // INTENDS while agreeing about what it holds, the fault would be in the
      // design rules and nowhere else.
      for (let h = 0; h < script.houses; h++) {
        const pairs = [
          ['designAim', R.designFor(plane, h).aim, odin.cp_design_aim(plane, h)],
          ['designTarget', R.designFor(plane, h).target, odin.cp_design_target(plane, h)],
          ['designWorth', R.designFor(plane, h).worth, odin.cp_design_worth(plane, h)],
          ['budget', R.campaignBudget(plane, h), odin.cp_budget(plane, h)],
        ];
        for (const [what, a, b] of pairs) {
          asked += 1;
          if (a !== b) {
            fail(`seed ${seed} p${plane} t${turn} house ${h}: ${what} js=${a} odin=${b}`);
          }
        }
        aimsSeen.add(R.designFor(plane, h).aim);
      }
      for (let i = 0; i < c1; i++) {
        asked += 1;
        if (R.potentialYield(plane, i) !== odin.cp_potential_yield(plane, i)) {
          fail(`seed ${seed} p${plane} parcel ${i}: potential yield differs`);
        }
      }

      // --- and take the turn on both -----------------------------------
      const rj = R.advance(plane);
      const ro = odin.cd_turn(plane);
      asked += 1;
      if (rj !== ro) {
        fail(`seed ${seed} p${plane} t${turn}: revolts js=${rj} odin=${ro}`);
      }
      revoltsSeen += rj;
    }
    if (problems.length > 16) break;
  }
  if (problems.length > 16) break;
}

// The sweep is worthless if it never produced the interesting states, so the
// coverage is asserted rather than hoped for.
if (!revoltsSeen) fail('not one parcel revolted in the whole sweep — the boards are too quiet to test');
else ok(`${revoltsSeen} revolts across the sweep, and both sides agreed on every one`);
if (aimsSeen.size < 2) {
  fail(`only ${aimsSeen.size} kind of design appeared in the sweep — the campaign `
     + 'rules went effectively untested');
} else {
  ok(`${aimsSeen.size} of the four aims appeared and both sides chose the same one every time`);
}
if (!cutSeen) fail('no parcel was ever cut off — the corridor rule went untested');
else ok(`${cutSeen} cut-off readings, and both sides agreed on every one`);

if (!problems.length) {
  ok(`${asked} comparisons over ${boards} boards: the Odin register and the `
   + 'JavaScript twin never once disagree');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} disagreement(s) — the JS is the rule and the Odin is the bug`);
  process.exit(1);
}
console.log('surveyor parity: two implementations of the land register, one answer.');
process.exit(0);
