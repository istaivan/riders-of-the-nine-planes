// ============================================================================
// THE CHANCERY, CROSS-CHECKED AGAINST ITS JS TWIN.
//
// POLYITCH-BRAG: tooling
//
// Wasm is an optimisation, never an authority (POLYGLOT_ITCH_PLAYBOOK MUST
// rule 4). That rule is worthless without something that actually CHECKS the
// two agree, so this is that something: it instantiates the Odin module and
// compares it, integer by integer, against `live/src/covet.js`.
//
// If they ever disagree, the JS is right and the Odin is the bug.
//
//   node odin/verify.mjs
// ============================================================================

import { readFileSync } from 'node:fs';
import { conspicuity, questKindsFor, classOf } from '../live/src/covet.js';

const wasmPath = new URL('./chancery.wasm', import.meta.url);

// Odin's js_wasm32 target expects an `odin_env` import. Nothing in the
// Chancery calls out — it is pure integer maths — so a stub satisfies the
// linker without granting the module anything.
const env = new Proxy({}, { get: () => () => 0, has: () => true });
const imports = new Proxy({}, { get: () => env, has: () => true });

const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), imports);
const w = instance.exports;

let fails = 0;
const eq = (a, b, msg) => {
  if (a !== b) { console.log(`  MISMATCH: ${msg}  odin=${a}  js=${b}`); fails++; }
};
const ok = (c, msg) => { if (!c) { console.log(`  FAIL: ${msg}`); fails++; } };

// --- the flag bits, in the order the Odin enum declares them ---------------
const F = { RELIC: 1 << 0, UNIQUE: 1 << 1, HOUSE: 1 << 2, PLANE: 1 << 3,
            SWORN: 1 << 4, DEVICE: 1 << 5, NOTE: 1 << 6 };

function marksOf(item) {
  let m = 0;
  if (item.relic) m |= F.RELIC;
  if (item.unique) m |= F.UNIQUE;
  if (item.house) m |= F.HOUSE;
  if (item.plane) m |= F.PLANE;
  if (item.sworn) m |= F.SWORN;
  if (item.device) m |= F.DEVICE;
  if (item.note) m |= F.NOTE;
  return m;
}

function bonusTotal(item) {
  const b = item.bonuses || {};
  let n = 0;
  for (const k of ['hp', 'mom', 'pow', 'ac', 'dmg', 'look', 'light', 'essence', 'graze']) {
    n += Math.abs(b[k] | 0);
  }
  return n;
}

// --- 1. CONSPICUITY must agree on every shape of item ----------------------
const corpus = [
  { name: 'a scuffed boot', slotType: 'feet', bonuses: {} },
  { name: 'the Olive-Branch Charm', slotType: 'neck', unique: true, house: 'Vantry',
    bonuses: { pow: 2, ac: 1 } },
  { name: 'the Rimeplate Barding', slotType: 'peytral', unique: true, bonuses: { ac: 3 } },
  { name: 'a wand of cinders', device: 'wand', bonuses: {}, note: 'x' },
  { name: 'a sworn writ', sworn: true, plane: 'III', bonuses: {}, note: 'y' },
  { name: 'the Hawkeye Martingale', slotType: 'head', relic: 'hawkeye', unique: true,
    house: 'Orrel', plane: 'V', bonuses: { look: 2, light: 1 }, note: 'z' },
  { name: 'a heavy thing', slotType: 'body', bonuses: { hp: 6, ac: 4, mom: -1 } },
];

console.log('CONSPICUITY — Odin vs JS');
for (const it of corpus) {
  const js = conspicuity(it);
  const od = w.ch_conspicuity(bonusTotal(it), marksOf(it));
  console.log(`  ${String(od).padStart(3)}  ${it.name}`);
  eq(od, js, it.name);
}

// --- 2. PROMISE KINDS must agree ------------------------------------------
const KIND_BIT = { return: 1 << 0, bear: 1 << 1, withhold: 1 << 2,
                   prove: 1 << 3, recover: 1 << 4, deliver: 1 << 5 };

console.log('\nPROMISE KINDS — Odin vs JS');
for (const it of corpus) {
  const cls = classOf(it);
  const jsKinds = questKindsFor(it);
  let jsMask = 0;
  for (const k of jsKinds) jsMask |= KIND_BIT[k];
  const odMask = w.ch_promise_kinds(
    marksOf(it),
    (cls === 'trinket' || cls === 'blade') ? 1 : 0,
    (cls === 'device' || cls === 'writ') ? 1 : 0,
    conspicuity(it),
  );
  console.log(`  ${odMask.toString(2).padStart(6, '0')}  ${jsKinds.join(', ') || '(none)'}`);
  eq(odMask, jsMask, `kinds for ${it.name}`);
}

// --- 3. THE ARCANA TRIANGLE, against the rule the whole game states --------
console.log('\nARCANA TRIANGLE');
const A = { ember: 0, verdure: 1, rime: 2, umbra: 3, aether: 4 };
// The TRIANGLE is asymmetric: each beats exactly one and loses to exactly one.
const triangle = [['ember', 'verdure'], ['verdure', 'rime'], ['rime', 'ember']];
for (const [a, b] of triangle) {
  ok(w.ch_beats(A[a], A[b]) === 1, `${a} beats ${b}`);
  ok(w.ch_beats(A[b], A[a]) === 0, `${b} does NOT beat ${a}`);
}
// The OPPOSED PAIR is symmetric, and that is the whole point of it: umbra and
// aether answer each other, so neither is ever the safe lead. Asserting
// asymmetry here would be asserting that the lattice is a different lattice.
ok(w.ch_beats(A.umbra, A.aether) === 1, 'umbra answers aether');
ok(w.ch_beats(A.aether, A.umbra) === 1, 'aether answers umbra');
// And nothing in the triangle reaches across into the opposed pair.
for (const t of ['ember', 'verdure', 'rime']) {
  ok(w.ch_beats(A[t], A.umbra) === 0, `${t} does not reach umbra`);
  ok(w.ch_beats(A[t], A.aether) === 0, `${t} does not reach aether`);
}
console.log('  triangle asymmetric, opposed pair symmetric, no crossing');

// --- 4. THE LEDGER refuses what it should ---------------------------------
console.log('\nTHE LEDGER');
w.ch_reset(4, 12345);
const idx = w.ch_enter(0, 1, 3, 5, 17, 18, 2, -12, -1, 999);
ok(idx === 0, 'a well-formed promise is accepted at index 0');
ok(w.ch_enter(0, 1, 3, 20, 5, 0, 0, 0, 0, 1) < 0, 'due-before-taken is refused');
ok(w.ch_enter(0, 99, 3, 1, 9, 0, 0, 0, 0, 1) < 0, 'an unknown house is refused');
ok(w.ch_next_due() === 17, 'the nearest deadline is reported');
for (let t = 0; t < 12; t++) w.ch_step();
ok(w.ch_open_against(1) === 1, 'still open at turn 12, before the date');
for (let t = 0; t < 8; t++) w.ch_step();
ok(w.ch_open_against(1) === 0, 'closed by turn 20, after the date');
ok(w.ch_settle_favour(1) === -12, 'a broken promise costs exactly its penalty');
console.log('  enter / refuse / sweep / settle all behave');

// --- 5. THE STANDING MATRIX -----------------------------------------------
console.log('\nTHE STANDING MATRIX');
w.ch_reset(4, 1);
w.ch_set_standing(0, 1, 2.0);
w.ch_set_standing(1, 2, 3.0);
ok(w.ch_get_standing(0, 1) === 2, 'a standing set is a standing read');
ok(w.ch_net(0) === 2, 'house 0 is owed 2 and owes nothing');
ok(w.ch_net(1) === 1, 'house 1 is owed 3 and owes 2, so nets 1');
ok(w.ch_net(2) === -3, 'house 2 owes 3 and is owed nothing');
// House 0 nets 2, house 1 nets 1: the leader is 0, not the house with the
// largest single debt owed to it. Net position is the whole idea.
ok(w.ch_leader() === 0, 'house 0 leads on NET position, not on gross');
// Propagation must not put weight on the diagonal: nobody owes themselves.
for (let t = 0; t < 5; t++) w.ch_step();
for (let i = 0; i < 4; i++) {
  ok(w.ch_get_standing(i, i) === 0, `house ${i} never owes itself after propagation`);
}
// A forecast must not mutate the live board.
const before = w.ch_net(1);
w.ch_forecast_net(1, 20);
ok(w.ch_net(1) === before, 'forecasting does not touch the live board');
console.log('  propagation, diagonal and forecast isolation all hold');



// ============================================================================
// THE PITCHED BATTLE (battle.odin) — the top rung of the escalation ladder.
//
// POLYITCH-BRAG: tooling
//
// There is no JS twin for the battle yet, so these are not cross-checks; they
// are the module's own self-checks, run from here so that a failure shows up
// in the same place as everything else rather than in a file nobody runs.
// Where a rule can be stated independently of the implementation, it is
// restated here rather than merely echoed.
// ============================================================================

console.log('');
console.log('--- the pitched battle ---');

const bt = w.bt_check_all();
const btN = w.bt_check_count();
ok(bt === btN, `battle self-checks ${bt}/${btN}`);
console.log(`  battle self-checks: ${bt}/${btN}`);

// Restated independently: horse into a square is the classic disaster, and the
// numbers must actually say so rather than merely being commented that way.
{
  const wedgeVsLine   = w.bt_matchup(1, 2, 0, 0, 0, 0);
  const wedgeVsSquare = w.bt_matchup(1, 2, 0, 0, 3, 0);
  ok(wedgeVsSquare < wedgeVsLine,
     `horse into square (${wedgeVsSquare}) must fare worse than into line (${wedgeVsLine})`);
  console.log(`  horse wedge: vs line ${wedgeVsLine}, vs square ${wedgeVsSquare}`);
}

// Flyers win the field and take nothing. This is the wing-kind system earning
// its existence — if every kind could hold ground, kinds would be cosmetic.
{
  w.bt_reset(1, 2);
  w.bt_add_attacker(2, 4, 0, 400);
  w.bt_add_attacker(2, 4, 0, 400);
  w.bt_add_defender(4, 0, 1, 40);
  ok(w.bt_open(3, 7) === 0, 'battle of flyers should open');
  const out = w.bt_run(12);
  ok(out === 1, `flyers should carry the field (got outcome ${out})`);
  ok(w.bt_ground_taken() === 0, 'flyers must take no ground');
  ok(w.bt_takes_holding() === 0, 'flyers must not take a holding');
  console.log(`  flyers: outcome ${out}, ground ${w.bt_ground_taken()}, holding ${w.bt_takes_holding()}`);
}

// Foot does take ground, so the difference is real and not just an assertion.
{
  w.bt_reset(1, 2);
  w.bt_add_attacker(0, 0, 0, 400);
  w.bt_add_attacker(0, 0, 0, 400);
  w.bt_add_defender(4, 0, 1, 30);
  w.bt_open(3, 7);
  const out = w.bt_run(12);
  ok(out === 1, `foot should carry the field (got ${out})`);
  ok(w.bt_ground_taken() > 0, 'foot must take ground');
  ok(w.bt_standing() > 0, 'carrying the field must be worth standing');
  console.log(`  foot:   outcome ${out}, ground ${w.bt_ground_taken()}, standing ${w.bt_standing()}`);
}

// Losing must COST, and cost more than a duel — the roadmap's requirement that
// the strategic layer be one you can lose ground in.
{
  w.bt_reset(1, 2);
  w.bt_add_attacker(4, 0, 0, 30);       // one brittle levy attacks
  w.bt_add_defender(5, 3, 0, 600);      // a retinue in square
  w.bt_add_defender(0, 0, 0, 600);
  w.bt_open(3, 7);
  const out = w.bt_run(20);
  ok(out === 2, `a levy attacking a retinue must fail (got ${out})`);
  ok(w.bt_standing() < 0, 'losing a pitched battle must cost standing');
  ok(w.bt_takes_holding() === 0, 'a loser takes no holding');
  console.log(`  rout:   outcome ${out}, standing ${w.bt_standing()}`);
}

// Every battle terminates. An undecided battle would hang whatever loop steps
// it, which is the kind of bug that only appears in front of a player.
{
  let worst = 0;
  for (let a = 0; a < 6; a++) {
    for (let d = 0; d < 6; d++) {
      w.bt_reset(1, 2);
      // Pick each side's first legal formation so nothing is refused.
      let af = 0, df = 0;
      while (af < 6 && !w.bt_can_form(a, af)) af++;
      while (df < 6 && !w.bt_can_form(d, df)) df++;
      if (af === 6 || df === 6) { ok(false, `kind ${a}/${d} has no legal formation`); continue; }
      w.bt_add_attacker(a, af, a % 5, 300);
      w.bt_add_defender(d, df, d % 5, 300);
      if (w.bt_open(3, a * 7 + d) !== 0) { ok(false, `battle ${a}v${d} refused to open`); continue; }
      const out = w.bt_run(60);
      ok(out !== 0, `battle ${a}v${d} never decided`);
      if (w.bt_rounds() > worst) worst = w.bt_rounds();
    }
  }
  ok(worst <= 12, `no battle may exceed 12 rounds (worst was ${worst})`);
  console.log(`  all 36 kind pairings decide; longest ${worst} rounds`);
}

// A wing may never be silently reformed into something its kind cannot do.
{
  let refusals = 0;
  for (let k = 0; k < 6; k++) {
    for (let f = 0; f < 6; f++) {
      w.bt_reset(1, 2);
      const r = w.bt_add_attacker(k, f, 0, 100);
      if (!w.bt_can_form(k, f)) { ok(r < 0, `kind ${k} must refuse formation ${f}`); refusals++; }
      else ok(r >= 0, `kind ${k} must accept formation ${f}`);
    }
  }
  ok(refusals > 0, 'the formation table must actually forbid something');
  console.log(`  ${refusals} of 36 kind/formation pairs are refused`);
}

// ============================================================================
// THE CADASTRE (cadastre.odin) — the map the battle lands on.
//
// POLYITCH-BRAG: tooling
//
// The rule under test throughout is the one the Great Game did not have:
// YOU CANNOT HOLD WHAT YOU CANNOT REACH. Everything else here is a consequence
// of it.
// ============================================================================

console.log('');
console.log('--- the cadastre ---');

{
  const got = w.cd_check_all();
  const want = w.cd_check_count();
  ok(got === want, `cadastre self-checks ${got}/${want}`);
  console.log(`  cadastre self-checks: ${got}/${want}`);
}

// Restated independently of the module's own checks: a rich parcel behind an
// enemy is worth nothing, and the SAME parcel is worth something once the
// corridor opens. Nothing about the parcel changes — only what surrounds it.
{
  w.cd_reset(1);
  w.cd_add(1, 1, 0, 10, 1);          // our seat
  w.cd_add(1, 2, 0, 10, 0);          // an enemy in the way
  w.cd_add(1, 1, 1 << 3, 10, 0);     // our mint, beyond them
  w.cd_border(1, 0, 1);
  w.cd_border(1, 1, 2);
  const stranded = w.cd_parcel_yield(1, 2);
  ok(w.cd_cut_off(1, 2) === 1, 'the mint must be cut off');
  ok(stranded === 0, `a cut-off mint must pay nothing (paid ${stranded})`);
  w.cd_settle(1, 1, 1, 1, 4);        // take the parcel between
  const opened = w.cd_parcel_yield(1, 2);
  ok(w.cd_cut_off(1, 2) === 0, 'the corridor must open');
  ok(opened > 0, 'a reachable mint must pay');
  console.log(`  mint: ${stranded} cut off -> ${opened} once reached`);
}

// Consolidation must beat sprawl, or there is no strategy in the map at all.
{
  w.cd_reset(3);
  w.cd_add(3, 1, 1, 10, 1);
  w.cd_add(3, 1, 1, 10, 0);
  w.cd_border(3, 0, 1);
  const compact = w.cd_house_standing(3, 1);
  const compactN = w.cd_house_parcels(3, 1);

  w.cd_reset(4);
  w.cd_add(4, 1, 1, 10, 1);
  w.cd_add(4, 2, 1, 10, 0);
  w.cd_add(4, 1, 1, 10, 0);
  w.cd_add(4, 1, 1, 10, 0);
  w.cd_border(4, 0, 1);
  w.cd_border(4, 1, 2);
  w.cd_border(4, 2, 3);
  const sprawl = w.cd_house_standing(4, 1);
  const sprawlN = w.cd_house_parcels(4, 1);

  ok(sprawlN > compactN, 'the sprawling house must hold more parcels');
  ok(sprawl < compact, `more land must be able to be worth less (${sprawlN} parcels scored ${sprawl}, ${compactN} scored ${compact})`);
  console.log(`  ${compactN} connected parcels score ${compact}; ${sprawlN} scattered score ${sprawl}`);
}

// THE JOIN. The same battle, fought twice with different armies, must produce
// two different maps — this is the whole argument for wing kinds existing.
{
  const fight = (plane, kind, form) => {
    w.cd_reset(plane);
    w.cd_add(plane, 1, 0x3f, 10, 1);
    w.cd_add(plane, 2, 0x3f, 10, 0);
    w.cd_border(plane, 0, 1);
    w.bt_reset(1, 2);
    w.bt_add_attacker(kind, form, 0, 400);
    w.bt_add_attacker(kind, form, 0, 400);
    w.bt_add_defender(4, 0, 1, 30);
    w.bt_open(plane, 3);
    const out = w.bt_run(12);
    w.cd_settle_battle(plane, 1, 1);
    return { out, holder: w.cd_holder(plane, 1), unrest: w.cd_unrest(plane, 1) };
  };
  const air = fight(5, 2, 4);    // flyers, loose
  const foot = fight(6, 0, 0);   // foot, line
  ok(air.out === 1 && foot.out === 1, 'both armies must win their battle');
  ok(air.holder === 2, 'flyers win and the parcel stays with its holder');
  ok(foot.holder === 1, 'foot win and the parcel changes hands');
  ok(air.unrest > 0, 'a battle fought over a parcel must be noticed there');
  console.log(`  same battle: flyers -> holder ${air.holder} (unrest ${air.unrest}); foot -> holder ${foot.holder}`);
}

// A revolt must not depend on the order parcels were registered in — a tie
// flips nothing, however the board was built.
{
  let flips = 0;
  for (let seed = 0; seed < 4; seed++) {
    w.cd_reset(8);
    w.cd_add(8, 1, 0, 10, 1);
    w.cd_add(8, 1, 0, 10, 0);
    w.cd_add(8, 2, 0, 10, 0);
    w.cd_add(8, 3, 0, 10, 0);
    w.cd_border(8, 1, 2);
    w.cd_border(8, 1, 3);
    w.cd_set_unrest(8, 1, 100);
    for (let t = 0; t <= seed; t++) w.cd_turn(8);
    if (w.cd_holder(8, 1) !== 1) flips++;
  }
  ok(flips === 0, `a tied revolt must never flip (flipped ${flips}/4 times)`);
  console.log('  tied revolts hold, over 1..4 turns');
}

// Unrest is bounded. A value that can run away is a value that will.
{
  w.cd_reset(2);
  w.cd_add(2, 1, 0, 10, 0);
  w.cd_add(2, 2, 0, 10, 0);
  w.cd_add(2, 3, 0, 10, 0);
  w.cd_border(2, 0, 1);
  w.cd_border(2, 0, 2);
  for (let t = 0; t < 40; t++) w.cd_turn(2);
  for (let i = 0; i < 3; i++) {
    const u = w.cd_unrest(2, i);
    ok(u >= 0 && u <= 100, `unrest on parcel ${i} out of range: ${u}`);
  }
  console.log('  unrest stays within 0..100 over 40 turns');
}

// ============================================================================
// THE CAMPAIGN SEASON (campaign.odin) — the loop that runs unattended.
//
// POLYITCH-BRAG: tooling
//
// This is the only part of the strategic layer that acts on its own, so it is
// the part most worth being suspicious of. The checks below are less about
// whether the AI plays WELL and more about whether it plays LEGIBLY and stops.
// ============================================================================

console.log('');
console.log('--- the campaign season ---');

{
  const got = w.cp_check_all();
  const want = w.cp_check_count();
  ok(got === want, `campaign self-checks ${got}/${want}`);
  console.log(`  campaign self-checks: ${got}/${want}`);
}

// The calendar must actually bind. Printed in full, because a table nobody
// ever looks at is a table that drifts.
{
  const seasons = ['Thaw', 'Grass', 'Harvest', 'Frost'];
  const kinds = ['Foot', 'Horse', 'Flyers', 'Siege', 'Levy', 'Retinue'];
  let free = 0;
  for (let s = 0; s < 4; s++) {
    const allowed = [];
    for (let k = 0; k < 6; k++) if (w.cp_season_allows(s, k)) allowed.push(kinds[k]);
    if (allowed.length === 6) { free++; ok(seasons[s] === 'Grass', `only Grass may be unrestricted, not ${seasons[s]}`); }
    ok(w.cp_season_allows(s, 0) === 1, `foot must march in ${seasons[s]}`);
    console.log(`  ${seasons[s].padEnd(8)} ${allowed.join(', ')}`);
  }
  ok(free === 1, `exactly one season may be unrestricted (found ${free})`);
}

// A lord relieves their own stranded land before taking anyone else's. This is
// the AI's one real judgement call and it should be readable off the board.
{
  w.cd_reset(0);
  w.cd_add(0, 1, 0x3f, 10, 1);
  w.cd_add(0, 2, 0x3f, 10, 0);
  w.cd_add(0, 1, 0x3f, 10, 0);
  w.cd_add(0, 3, 0x3f, 10, 0);
  w.cd_border(0, 0, 1);
  w.cd_border(0, 1, 2);
  w.cd_border(0, 0, 3);
  const aim = w.cp_design_aim(0, 1);
  const target = w.cp_design_target(0, 1);
  ok(aim === 1, `a lord with stranded land must Consolidate (got aim ${aim})`);
  ok(target === 1, `the target must be the parcel in the way (got ${target})`);
  console.log(`  stranded land: aim ${aim} (Consolidate), target parcel ${target}`);
}

// And with nothing stranded, the richest neighbour — the mint, not the toll.
{
  w.cd_reset(1);
  w.cd_add(1, 1, 0x3f, 10, 1);
  w.cd_add(1, 2, 1, 10, 0);
  w.cd_add(1, 2, 1 << 3, 10, 0);
  w.cd_border(1, 0, 1);
  w.cd_border(1, 0, 2);
  ok(w.cp_design_aim(1, 1) === 2, 'a lord with nothing stranded must Seize');
  ok(w.cp_design_target(1, 1) === 2, 'a lord must prefer the mint to the toll');
  console.log(`  choice: toll worth ${w.cp_potential_yield(1, 1)}, mint worth ${w.cp_potential_yield(1, 2)} -> takes ${w.cp_design_target(1, 1)}`);
}

// THE ONE THAT MATTERS. A plane left alone for many turns must stay coherent:
// no impossible holders, no runaway unrest, and somebody still on the map.
{
  w.cd_reset(3);
  w.cd_add(3, 1, 0x3f, 12, 1);
  w.cd_add(3, 1, 1, 8, 0);
  w.cd_add(3, 2, 1 << 3, 10, 1);
  w.cd_add(3, 2, 1, 9, 0);
  w.cd_add(3, 3, 1 << 2, 7, 1);
  w.cd_border(3, 0, 1); w.cd_border(3, 1, 2);
  w.cd_border(3, 2, 3); w.cd_border(3, 3, 4); w.cd_border(3, 4, 0);

  let actions = 0;
  for (let t = 0; t < 60; t++) {
    actions += w.cp_turn(3, 100);
    for (let i = 0; i < w.cd_count(3); i++) {
      const h = w.cd_holder(3, i), u = w.cd_unrest(3, i);
      ok(h >= 0 && h < 8, `turn ${t}: parcel ${i} has impossible holder ${h}`);
      ok(u >= 0 && u <= 100, `turn ${t}: parcel ${i} unrest out of range ${u}`);
    }
  }
  let live = 0;
  for (let h = 0; h < 8; h++) if (w.cd_house_parcels(3, h) > 0) live++;
  // This board is deliberately lopsided (25 yield against 13 and 3), so the
  // question it can honestly answer is whether the loop stays COHERENT for
  // sixty unattended turns — not whether the weak survive a threefold
  // economy. Fairness is asked of a fair board, immediately below.
  ok(live > 0, 'sixty unattended turns must leave somebody holding land');
  ok(actions > 0, 'sixty turns must contain at least one campaign');
  const holders = [];
  for (let i = 0; i < w.cd_count(3); i++) holders.push(w.cd_holder(3, i));
  console.log(`  60 turns, ${actions} campaigns fought; ${live} houses alive; map [${holders.join(' ')}]`);
}

// The loop must be DETERMINISTIC. Two identical planes run the same number of
// turns must end identical — otherwise the strategic layer cannot be saved,
// replayed, or checked against a JS twin later.
{
  const build = (plane) => {
    w.cd_reset(plane);
    w.cd_add(plane, 1, 0x3f, 12, 1);
    w.cd_add(plane, 2, 1, 8, 1);
    w.cd_add(plane, 2, 1 << 3, 10, 0);
    w.cd_add(plane, 3, 1, 9, 1);
    w.cd_border(plane, 0, 1); w.cd_border(plane, 1, 2); w.cd_border(plane, 2, 3);
    for (let t = 0; t < 20; t++) w.cp_turn(plane, 100);
    const out = [];
    for (let i = 0; i < w.cd_count(plane); i++) out.push(w.cd_holder(plane, i), w.cd_unrest(plane, i));
    return out.join(',');
  };
  const a = build(6);
  const b = build(7);
  ok(a === b, `the campaign loop must be deterministic\n    a=${a}\n    b=${b}`);
  console.log('  two identical planes, 20 turns each: identical outcomes');
}

// A MIRRORED BOARD MUST NOT HAVE A WINNER — the check that caught the
// turn-order bug, and the one that needs no balance judgement at all. Two
// houses, identical holdings, identical rights, a symmetric ring. Whatever the
// rules are, the position cannot favour either of them; if one house reliably
// owns the plane, the asymmetry is in the code rather than in the board.
{
  w.cd_reset(5);
  w.cd_add(5, 1, 0x3f, 10, 1); w.cd_add(5, 1, 1, 10, 0);
  w.cd_add(5, 2, 0x3f, 10, 1); w.cd_add(5, 2, 1, 10, 0);
  w.cd_border(5, 0, 1); w.cd_border(5, 1, 2);
  w.cd_border(5, 2, 3); w.cd_border(5, 3, 0);
  for (let t = 0; t < 120; t++) w.cp_turn(5, 100);
  const a = w.cd_house_parcels(5, 1), b = w.cd_house_parcels(5, 2);
  ok(a > 0 && b > 0, `a mirrored board must not produce a winner (${a} vs ${b})`);
  ok(w.cp_budget(5, 1) === w.cp_budget(5, 2),
     `mirrored houses must end on equal budgets (${w.cp_budget(5, 1)} vs ${w.cp_budget(5, 2)})`);
  console.log(`  mirrored board, 120 turns: ${a} vs ${b} parcels, budgets ${w.cp_budget(5, 1)} = ${w.cp_budget(5, 2)}`);
}

// And the converse, so the mirror check cannot be satisfied by a frozen map: a
// real advantage must still tell. Rules that make conquest impossible are as
// broken as rules that make it inevitable.
{
  w.cd_reset(6);
  w.cd_add(6, 1, 0x3f, 12, 1); w.cd_add(6, 1, 0x3f, 12, 0);
  w.cd_add(6, 2, 1, 4, 1);
  w.cd_border(6, 0, 1); w.cd_border(6, 1, 2);
  const before = w.cd_house_parcels(6, 1);
  for (let t = 0; t < 40; t++) w.cp_turn(6, 100);
  const after = w.cd_house_parcels(6, 1);
  ok(after > before, `a threefold advantage must be able to win ground (${before} -> ${after})`);
  console.log(`  lopsided board, 40 turns: the rich house went ${before} -> ${after} parcels`);
}

console.log(fails
  ? `\n${fails} MISMATCH(ES) — the JS is right and the Odin is the bug.`
  : '\nOdin and JS agree on every checked value.');
process.exit(fails ? 1 : 0);
