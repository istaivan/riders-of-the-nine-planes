// tools/v1126_harness.mjs — Verification harness for v11.26 features
// Tests:
// 1. Squad officer recognition for company party retainers in squads.js.
// 2. Complete ordinary soldier preservation in formSquads (no squadOf wiping to null).
// 3. Squad continuity across overland Reach/March boundary crossings into roguelike planes.
// 4. Total War cutaway yourRank accurately reflects retained squad sizes (no phantom loose companies).
// 5. Version synchronization (11.26) and module self-checks.

import assert from 'node:assert';
import { installDom } from './domstub.mjs';

const dom = installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { VERSION } = await import('../live/src/screens.js');
const { isOfficer, officersOf, allOfficers, formSquads, squadSize, selfCheck: squadsSelfCheck } = await import('../live/src/squads.js');
const { yourRank } = await import('../live/src/cutaway.js');

console.log('--- Testing v11.26 features ---');

// §1. Officer recognition for party retainers
{
  console.log('Testing officer recognition for company party retainers...');
  const retainer1 = { id: 'cavalier_1', name: 'Alden', job: 'Lancer', alive: true };
  const retainer2 = { id: 'cavalier_2', name: 'Rowan', job: 'Archer', alive: true };
  const party = [retainer1, retainer2];
  const muster = [];

  const officers = officersOf(party, muster);
  assert.strictEqual(officers.length, 2, 'Both party retainers are identified as officers');
  assert.strictEqual(officers[0].id, 'cavalier_1');
  assert.strictEqual(officers[1].id, 'cavalier_2');

  const allOff = allOfficers(party, muster);
  assert.strictEqual(allOff.length, 2, 'allOfficers includes all living party retainers');

  console.log('  [OK] Party retainers recognized as officers.');
}

// §2. Preservation of 24 ordinary soldiers in formSquads (no squadOf wiping)
{
  console.log('Testing 24 ordinary soldiers preservation in formSquads...');
  const c1 = { id: 'ret_1', name: 'Alden', job: 'Knight', alive: true };
  const c2 = { id: 'ret_2', name: 'Rowan', job: 'Serjeant', alive: true };
  const party = [c1, c2];

  // Create 24 ordinary soldiers (12 under Alden, 12 under Rowan)
  const muster = [];
  for (let i = 0; i < 12; i++) {
    muster.push({ id: `soldier_a_${i}`, name: 'Footman', squadOf: 'ret_1', alive: true });
    muster.push({ id: `soldier_b_${i}`, name: 'Spearman', squadOf: 'ret_2', alive: true });
  }

  assert.strictEqual(muster.length, 24, '24 soldiers initialized');

  // Run formSquads — previously this wiped all squadOf to null because ret_1 and ret_2 were not in livingIds!
  formSquads(party, muster);

  // Verify none were wiped
  const wiped = muster.filter((m) => !m.squadOf);
  assert.strictEqual(wiped.length, 0, 'No soldier had their squadOf wiped to null');

  const s1 = muster.filter((m) => m.squadOf === 'ret_1').length;
  const s2 = muster.filter((m) => m.squadOf === 'ret_2').length;
  assert.strictEqual(s1, 12, 'Alden retains all 12 ordinary soldiers');
  assert.strictEqual(s2, 12, 'Rowan retains all 12 ordinary soldiers');

  console.log('  [OK] formSquads preserved all 24 soldiers without wiping.');
}

// §3. Squad continuity across overland Reach/March into roguelike plane
{
  console.log('Testing squad continuity across overland transit...');
  const game = new Game(dom.canvas);
  game.render = () => {};
  game.loop = () => {};
  game.runSeed = 88123;
  game.newRun(MOUNTS[0], { seed: 88123 });
  while (game.state === 'booting') game.tickBoot();

  // Ensure game has retainers in party
  const c1 = { id: 'test_cap_1', name: 'Commander Brandon', job: 'Knight', alive: true, rung: 2 };
  const c2 = { id: 'test_cap_2', name: 'Commander Selene', job: 'Ranger', alive: true, rung: 2 };
  game.party = [c1, c2];

  // Accrue 24 soldiers in muster
  game.muster = [];
  for (let i = 0; i < 12; i++) {
    game.muster.push({ id: `rec_1_${i}`, name: 'Footman', job: 'Footman', squadOf: c1.id, alive: true });
    game.muster.push({ id: `rec_2_${i}`, name: 'Archer', job: 'Archer', squadOf: c2.id, alive: true });
  }

  assert.strictEqual(game.muster.length, 24);

  // 1. Enter March / Reach (which runs noteRung -> formSquads)
  game.enterMarch(true);

  // Verify all 24 soldiers remain attached under March
  let attached = game.muster.filter((m) => m.squadOf === c1.id || m.squadOf === c2.id);
  assert.strictEqual(attached.length, 24, 'All 24 soldiers preserved when entering March');

  // 2. Note rung on March
  game.noteRung();
  attached = game.muster.filter((m) => m.squadOf === c1.id || m.squadOf === c2.id);
  assert.strictEqual(attached.length, 24, 'All 24 soldiers preserved after noteRung on March');

  // 3. Return to roguelike plane
  game.buildPlane();
  attached = game.muster.filter((m) => m.squadOf === c1.id || m.squadOf === c2.id);
  assert.strictEqual(attached.length, 24, 'All 24 soldiers preserved returning to roguelike plane');

  console.log('  [OK] Full 24-soldier continuity maintained through overland & plane transit.');
}

// §4. Total War cutaway yourRank accurately reflects retained squad sizes
{
  console.log('Testing Total War yourRank unit card headcounts...');
  const c1 = { id: 'hero_1', name: 'Sir Kay', job: 'Knight', alive: true };
  const c2 = { id: 'hero_2', name: 'Lady Lynne', job: 'Bowman', alive: true, ranged: true };
  const party = [c1, c2];
  const muster = [];

  for (let i = 0; i < 10; i++) muster.push({ id: `m1_${i}`, name: 'Man', squadOf: 'hero_1', alive: true });
  for (let i = 0; i < 8; i++) muster.push({ id: `m2_${i}`, name: 'Bow', squadOf: 'hero_2', alive: true, ranged: true });

  const mount = { name: 'Great Charger', glyph: 'h', color: '#e8c268' };
  const rank = yourRank(party, muster, mount);

  // Check Sir Kay's unit card
  const kayCard = rank.find((f) => f.id === 'hero_1');
  assert(kayCard, 'Sir Kay unit card exists');
  assert.strictEqual(kayCard.men, 11, 'Sir Kay commands 11 men (1 officer + 10 soldiers)');

  // Check Lady Lynne's unit card
  const lynneCard = rank.find((f) => f.id === 'hero_2');
  assert(lynneCard, 'Lady Lynne unit card exists');
  assert.strictEqual(lynneCard.men, 9, 'Lady Lynne commands 9 men (1 officer + 8 soldiers)');

  // Ensure NO phantom loose companies formed
  const phantomCompany = rank.find((f) => f.id && f.id.startsWith('muster_co_'));
  assert.strictEqual(phantomCompany, undefined, 'No phantom loose company formed; soldiers are properly under commanders');

  console.log('  [OK] Total War battle cards reflect actual commanded squad numbers.');
}

// §5. Self-checks and version verification
{
  console.log('Testing squads.js selfCheck and version alignment...');
  const probs = squadsSelfCheck();
  assert.strictEqual(probs.length, 0, `squads.js selfCheck problems: ${probs.join(', ')}`);

  assert(parseFloat(VERSION) >= 11.26, `screens.js VERSION is >= 11.26 (got ${VERSION})`);
  console.log('  [OK] squads.js selfCheck passed (0 problems) and VERSION 11.26 synchronized.');
}

console.log('--- v11.26 harness completed successfully (ALL GREEN) ---');
