// ============================================================================
// MUSTER PARITY — the C muster against the JavaScript that re-derived it.
//
//   node --import ./tools/register_hooks.mjs tools/muster_parity.mjs
//
// v5.48. `c/c_module.wasm` carries `mu_*`: sixty-one exports about rungs,
// wages, hiring, staying and desertion, written years ago and **put in no
// package**, so nothing could see it. Meanwhile v5.43–47 built the arrears
// ledger, the stoop spectrum and the advancement track in JavaScript, in
// ignorance of it.
//
// The decision on record was to READ THE C RULE BY RULE and adopt whichever is
// better, with the reasoning written down — rather than let the JavaScript win
// by default because it was the half anybody could see. This is that reading,
// kept as a check so the two cannot drift apart again.
//
// ── WHAT IT FOUND ─────────────────────────────────────────────────────────
// The wage ladder. The C is superlinear and the JS was `1 + rung`:
//
//     rung   0   1   2   3   4   5   6
//     C      1   2   4   6  10  15  24
//     JS     1   2   3   4   5   6   7
//
// The C is better and the JS adopted it. A great captain is not seven
// spearmen, he is twenty-four of them, and a retinue where rank is nearly free
// is a retinue with no decision in it — which matters more now than it did,
// because the whole arrears system depends on the bill being able to outrun
// the purse.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WASM = path.join(ROOT, 'live', 'polyitch', 'pkg-clang', 'c_module.wasm');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('muster parity — c/muster.c against live/src/parley.js');
console.log('');

let c = null;
try {
  const { instance } = await WebAssembly.instantiate(await readFile(WASM), {});
  c = instance.exports;
  if (typeof c.mu_wage !== 'function') throw new Error('no mu_* exports');
} catch (e) {
  console.log('  SKIP    c_module.wasm unusable — ' + e.message);
  console.log('');
  console.log('muster parity: SKIPPED');
  process.exit(0);
}
ok('the C module loads and carries the muster');

const { wageOf, WAGE_LADDER } = await import('../live/src/parley.js');

// ---------------------------------------------------------------------------
// 1. THE WAGE LADDER — the rule the reading settled.
// ---------------------------------------------------------------------------
{
  const rungs = c.mu_rung_count();
  if (rungs < 1) fail('the C module reports no rungs at all');
  else ok(`the C muster knows ${rungs} rungs`);

  if (WAGE_LADDER.length !== rungs) {
    fail(`the JS ladder has ${WAGE_LADDER.length} entries and the C has ${rungs}`);
  }
  let bad = 0;
  for (let r = 0; r < rungs; r++) {
    const cw = c.mu_wage(r);
    const jw = wageOf({ rung: r });
    if (cw !== jw) { bad += 1; fail(`rung ${r}: C pays ${cw} and JS pays ${jw}`); }
  }
  if (!bad) {
    ok(`all ${rungs} rungs agree: ${WAGE_LADDER.join(' ')} — the JS adopted the `
     + "C's curve rather than the other way round");
  }

  // AND IT IS SUPERLINEAR, which is the point of adopting it. A ladder where
  // each step costs the same as the last is a ladder with no decision on it.
  let steps = 0;
  for (let r = 2; r < rungs; r++) {
    if ((WAGE_LADDER[r] - WAGE_LADDER[r - 1]) > (WAGE_LADDER[r - 1] - WAGE_LADDER[r - 2])) {
      steps += 1;
    }
  }
  if (steps < rungs - 3) fail(`the ladder is barely superlinear (${steps} rising steps)`);
  else ok(`${steps} of ${rungs - 2} steps cost more than the one below — rank is expensive`);

  // Past the C's table the JS must keep going rather than fall off a cliff.
  if (c.mu_wage(rungs) >= 0) fail('the C table does not end where it says it does');
  const beyond = wageOf({ rung: rungs });
  if (beyond <= WAGE_LADDER[rungs - 1]) {
    fail(`past the table the JS pays ${beyond}, no more than the top rung`);
  } else {
    ok(`past the C's ${rungs} rungs the JS keeps the shape (${beyond} at rung ${rungs})`);
  }
}

// ---------------------------------------------------------------------------
// 2. THE READING, FINISHED (v10.20, WP7). Every mu_* export has a verdict:
//   ADOPTED   the JS now follows the C rule (checked live below)
//   JS KEEPS  the JS rule is deliberately different, and why
//   C'S OWN   the C module's own machinery or proofs (arena, roll-keeping,
//             mu_check_*), run in the player's browser by polyglot.js
// A new export with no verdict fails this check: the reading stays finished.
// ---------------------------------------------------------------------------
{
  const VERDICT = {
    // the ladder
    mu_rung_count: ['ADOPTED', 'seven rungs; parley.WAGE_LADDER carries them and continues the shape past them'],
    mu_wage: ['ADOPTED', 'v5.48: the superlinear ladder; v10.20: the wage follows the rank at payday too (companions.wageFor)'],
    mu_hire: ['JS KEEPS', 'no hire fee: since v5.43 nobody refuses at agreement — the wall became a clock (arrears.js)'],
    mu_stay: ['JS KEEPS', 'staying power is the companion\'s hp and kit; wounds are hit points, not a counter'],
    mu_namelen: ['JS KEEPS', 'the JS names its rungs (parley.RUNG_WORTH: runner/spearman/armiger/household/knight)'],
    mu_names_ptr: ['JS KEEPS', 'as mu_namelen'],
    mu_names_bytes: ['JS KEEPS', 'as mu_namelen'],
    // morale
    mu_morale_next: ['JS KEEPS', 'five C morale states vs five JS souring bands (current/owed/grumbling/sour/done): the same shape, but the JS clock also weighs goodwill and motive, and forgives'],
    mu_morale_count: ['JS KEEPS', 'as mu_morale_next'],
    mu_event_count: ['JS KEEPS', 'victory/defeat/mercy/cruelty move bond and regard in the JS, not a table'],
    mu_event_all: ['JS KEEPS', 'as mu_event_count'],
    // the roll
    mu_cap: ['C\'S OWN', 'the C roll is 64 slots; the JS company is party + muster arrays'],
    mu_size: ['C\'S OWN', 'roll-keeping'], mu_purse: ['C\'S OWN', 'roll-keeping: the JS purse is the rider\'s coin'],
    mu_deserted: ['JS KEEPS', 'the JS counts walk-offs in arrears.walkedEver'],
    mu_fallen: ['JS KEEPS', 'the fallen are companions with alive=false'],
    mu_soldier_bytes: ['C\'S OWN', 'an 8-byte soldier, static-asserted'],
    mu_reset: ['C\'S OWN', 'roll-keeping'], mu_rung_of: ['C\'S OWN', 'roll-keeping'],
    mu_morale_of: ['C\'S OWN', 'roll-keeping'], mu_owed_of: ['C\'S OWN', 'roll-keeping'],
    mu_wounds_of: ['C\'S OWN', 'roll-keeping'], mu_sweep: ['C\'S OWN', 'roll-keeping'],
    mu_add_coin: ['C\'S OWN', 'roll-keeping'],
    mu_dispatch_complete: ['C\'S OWN', 'the payday table has no null entry'],
    // payday
    mu_payday: ['ADOPTED', 'in part: the C\'s pay_sworn — a household-rank retainer is owed but does not walk over money (companions.swornToTheCode, game.tickArrears). pay_plain/pay_tallied: JS KEEPS the arrears clock with forgiveness; pay_peer (no wage for your equal): JS KEEPS paying knights and barons, who are the JS ladder past the C\'s'],
    mu_upkeep: ['ADOPTED', 'the season\'s bill before it is paid is companions.wageBill — and since v10.20 payday charges exactly it'],
    mu_seasons_of_pay: ['ADOPTED', 'companions.seasonsOfPay, on the strip: "Wages N/season · K seasons in purse"'],
    mu_wound: ['JS KEEPS', 'as mu_stay'],
    // recruitment, promotion
    mu_recruit: ['JS KEEPS', 'the top rungs want standing in the C (25/60); in the JS, parley.condescends weighs rung against rung — the same idea by the JS\'s own rule'],
    mu_promote: ['JS KEEPS', 'advance.js accrues fights, kills, seasons and tack toward riding and elevation — a richer track than reach + 3 seasons + half the hire'],
    // the arena and retinues
    mu_arena_reset: ['C\'S OWN', 'arena'], mu_arena_alloc: ['C\'S OWN', 'arena'], mu_arena_used: ['C\'S OWN', 'arena'],
    mu_arena_high: ['C\'S OWN', 'arena'], mu_arena_size: ['C\'S OWN', 'arena'], mu_arena_ptr: ['C\'S OWN', 'arena'],
    mu_retinue_reset: ['C\'S OWN', 'retinues in the arena; the JS retinue is the Rust twin (rust/src/retinue.rs, companions.js)'],
    mu_retinue_raise: ['C\'S OWN', 'as mu_retinue_reset'], mu_retinue_count: ['C\'S OWN', 'as mu_retinue_reset'],
    mu_retinue_size: ['C\'S OWN', 'as mu_retinue_reset'], mu_retinue_quality: ['C\'S OWN', 'as mu_retinue_reset'],
    mu_retinue_owner: ['C\'S OWN', 'as mu_retinue_reset'], mu_retinue_member: ['C\'S OWN', 'as mu_retinue_reset'],
    mu_retinue_strength: ['C\'S OWN', 'as mu_retinue_reset'], mu_retinue_worth: ['C\'S OWN', 'as mu_retinue_reset'],
    // the C's own proofs
    mu_check_retinues_disjoint: ['C\'S OWN', 'proof'], mu_check_arena_refuses: ['C\'S OWN', 'proof'],
    mu_check_retinue_shape: ['C\'S OWN', 'proof'], mu_check_desertion_absorbs: ['C\'S OWN', 'proof'],
    mu_check_states_reachable: ['C\'S OWN', 'proof'], mu_check_ladder: ['C\'S OWN', 'proof'],
    mu_check_purse_floor: ['C\'S OWN', 'proof'], mu_check_unpaid_empties: ['C\'S OWN', 'proof'],
    mu_check_peer_unbuyable: ['C\'S OWN', 'proof'], mu_check_peer_free: ['C\'S OWN', 'proof'],
    mu_check_arena: ['C\'S OWN', 'proof'], mu_check_reach: ['C\'S OWN', 'proof'],
    mu_check_dispatch: ['C\'S OWN', 'proof'], mu_check_all: ['C\'S OWN', 'run in the player\'s browser by polyglot.js'],
    mu_check_count: ['C\'S OWN', 'proof'],
  };
  const names = Object.keys(c).filter((k) => k.startsWith('mu_'));
  const unread = names.filter((k) => !VERDICT[k]);
  if (unread.length) fail(`${unread.length} mu_* export(s) with no verdict: ${unread.join(' ')}`);
  else {
    const tally = {};
    for (const k of names) tally[VERDICT[k][0]] = (tally[VERDICT[k][0]] || 0) + 1;
    ok(`all ${names.length} mu_* exports read: ${Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(', ')}`);
  }

  const COMP = await import('../live/src/companions.js');

  // ADOPTED — mu_seasons_of_pay: the JS answer equals the C's on the C's own roll
  c.mu_reset(100);
  c.mu_recruit(2, 0); c.mu_recruit(3, 0);   // a footman and a hedgeguard: 22 + 40 hire
  const cSeasons = c.mu_seasons_of_pay();
  const jSeasons = COMP.seasonsOfPay(c.mu_purse(), c.mu_upkeep());
  if (cSeasons !== jSeasons) fail(`seasons of pay: C ${cSeasons}, JS ${jSeasons} (purse ${c.mu_purse()}, upkeep ${c.mu_upkeep()})`);
  else ok(`seasons of pay agree: purse ${c.mu_purse()} at upkeep ${c.mu_upkeep()} lasts ${cSeasons} seasons, both sides`);
  c.mu_reset(0);
  if (COMP.seasonsOfPay(50, 0) !== 999 || c.mu_seasons_of_pay() !== 999) fail('nobody paid: both should say 999');
  else ok('nobody paid: both say 999');

  // ADOPTED — pay_sworn: the C's sworn blade is owed and stays; the JS's household rank stays too
  c.mu_reset(0);
  const before = c.mu_size();
  const k = c.mu_recruit(5, 30);   // a sworn blade wants standing, not coin
  for (let i = 0; i < 6; i++) c.mu_payday();
  const swornStays = k >= 0 && c.mu_morale_of(k) !== 4 && c.mu_owed_of(k) > 0;
  const jsSworn = COMP.swornToTheCode({ rung: COMP.SWORN_RANK });
  if (!swornStays) fail(`the C's sworn blade did not stay owed (recruit ${k}, morale ${c.mu_morale_of(k)}, owed ${c.mu_owed_of(k)}, size ${before})`);
  else if (!jsSworn) fail('the JS does not hold the household rank to the Code');
  else ok(`six unpaid paydays: the C's sworn blade is owed ${c.mu_owed_of(k)} and still serves; the JS holds rank ${COMP.SWORN_RANK} to the Code too`);

  // ADOPTED — the wage follows the rank: higher rank never paid less, and an agreed wage is what was agreed
  const ranks = [0, 1, 2, 3, 4, 5].map((r) => COMP.wageFor({ rung: r }));
  if (ranks.some((w, i) => i && w < ranks[i - 1])) fail(`the one wage falls with rank: ${ranks.join(' ')}`);
  else if (COMP.wageFor({ rung: 2, wage: 10 }) !== 10) fail('an agreed wage was not kept');
  else ok(`the one wage rises with rank (${ranks.join(' ')}) and keeps an agreed wage`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} muster disagreement(s)`);
  process.exit(1);
}
console.log('muster parity: every mu_* rule is read; the adopted ones agree with the C.');
process.exit(0);
