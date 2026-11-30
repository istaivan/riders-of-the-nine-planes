// tools/v1115_harness.mjs
// Verification suite for v11.15:
// 1. Post-Battle Medical Care (Triage from Pack)
// 2. Ordinary Soldier Roguelike Assistance & Arsenal Scaling
// 3. Rare Battlefield Promotions
// 4. Total War Commander Succession

import { installDom } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
import assert from 'node:assert';

console.log(`[v1115] testing Riders of the Nine Planes v${VERSION}`);
assert(parseFloat(VERSION) >= 11.15, 'VERSION must be >= 11.15');

function makeMockGame() {
  const g = Object.create(Game.prototype);
  g.runSeed = 12345;
  g.turns = 50;
  g.depth = 2;
  g.logs = [];
  g.pushLog = function(msg, col) { this.logs.push({ msg, col }); };
  g.setMarchMsg = function(msg, col) { this.marchMsg = msg; };
  g.nestRngFor = function() { return Math.random; };
  g.riderFallsInBattle = function() { this.riderFell = true; this.player.hp = 0; };
  g.syncRoster = function() {};
  g.spawnFloat = function() {};
  g.spawnBurst = function() {};
  g.spawnFlight = function() {};
  g.spawnRing = function() {};
  g.myBoons = function() { return {}; };
  g.difficultyNow = function() { return { foeDmg: 1.0 }; };
  g.proofBlow = function(dmg) { return dmg; };
  g.hpNote = function() { return '36/36 HP'; };
  g.applyBeastQuirkHit = function() {};
  g.achievements = { noteHitTaken: function() {} };
  g.chronicle = {
    stamps: [],
    stamp: function(cat, txt) { this.stamps.push({ cat, txt }); },
  };

  g.player = { hp: 36, hpMax: 36, x: 5, y: 5, buffs: {}, momentum: 2 };
  g.mount = { id: 'courser', name: 'Courser', hp: 36, hpMax: 36, arcana: 'verdure' };
  g.kit = { pack: [], worn: {} };

  g.party = [
    { id: 'ret_brannoc', name: 'Brannoc', job: 'Knight', role: 'Knight', alive: true, hp: 30, hpMax: 30, atk: 6, kit: { worn: {}, pack: [] } },
    { id: 'ret_ysolde', name: 'Ysolde', job: 'Scout', role: 'Scout', alive: true, hp: 24, hpMax: 24, atk: 5, kit: { worn: {}, pack: [] } },
  ];

  g.muster = [
    { id: 'mus_1', name: 'Soldier Alden', squadOf: 'ret_brannoc', alive: true, hp: 12, hpMax: 12, atk: 4 },
    { id: 'mus_2', name: 'Soldier Gareth', squadOf: 'ret_brannoc', alive: true, hp: 12, hpMax: 12, atk: 4 },
    { id: 'mus_3', name: 'Soldier Rowan', squadOf: 'ret_ysolde', alive: true, hp: 12, hpMax: 12, atk: 4 },
  ];

  g.state = 'play';
  return g;
}

// ============================================================================
// TEST 1: Post-Battle Medical Care (Triage from Pack)
// ============================================================================
console.log('[v1115] Test 1: Post-Battle Medical Care (Triage from Pack)');
{
  const g = makeMockGame();
  // Injure party member, muster soldier, and player
  g.party[0].hp = 12; // Brannoc down to 12/30 (40%)
  g.muster[0].hp = 3;  // Alden down to 3/12 (25%)
  g.player.hp = 18;    // Player down to 18/36 (50%)

  // Stock the pack with medicine and rations
  g.kit.pack = [
    { name: 'Draught of Mending', kind: 'potion', power: 12 },
    { name: 'Hardtack Rations', kind: 'food', slotType: 'food' },
    { name: 'Elixir of Health', kind: 'potion', power: 15 },
  ];

  const triage = g.triageInjuredFromPack();
  assert(triage.healed > 0, `Triage should heal wounded combatants (healed ${triage.healed} HP)`);
  assert(triage.items.length >= 2, 'Triage should draw multiple healing items for multiple injured men');
  assert(g.muster[0].hp > 3, `Worst-off soldier should be treated first (now ${g.muster[0].hp}/12)`);
  assert(g.party[0].hp > 12, `Wounded retainer should be healed (now ${g.party[0].hp}/30)`);
  assert(g.player.hp > 18, `Wounded player should be healed (now ${g.player.hp}/36)`);
  assert(g.kit.pack.length < 3, 'Pack items used in triage must be removed from pack');
  assert(g.logs.some(l => l.msg.includes('Post-battle triage')), 'Triage summary log should be emitted');
  console.log(`  Case 1A passed: Triage restored ${triage.healed} HP using ${triage.items.join(', ')}`);

  // Empty pack case
  g.kit.pack = [];
  const emptyTriage = g.triageInjuredFromPack();
  assert.strictEqual(emptyTriage.healed, 0, 'Empty pack triage heals 0 and does not crash');
  console.log('  Case 1B passed: Empty pack handles gracefully');
}

// ============================================================================
// TEST 2: Ordinary Soldier Roguelike Assistance & Arsenal Scaling
// ============================================================================
console.log('[v1115] Test 2: Ordinary Soldier Roguelike Assistance & Arsenal Scaling');
{
  const g = makeMockGame();
  const brannoc = g.party[0];

  // Case 2A: Blandly equipped squad (basic gear)
  const qBland = g.soldierGearQuality(g.muster[0]);
  assert.strictEqual(qBland, 0, 'Fresh basic soldier has gear quality 0');
  const blandStrike = g.companionStrike(brannoc);
  // Bland squad adds +1 assist
  assert(blandStrike >= 5, `Bland strike should include base blow + 1 assist (was ${blandStrike})`);
  console.log(`  Case 2A passed: Bland squad assist damage = ${blandStrike}`);

  // Case 2B: Arsenal-equipped squad (good gear from arsenal/armoury/spoils)
  g.muster[0].gearsUpgraded = 2; // +4 score
  g.muster[0].held = [{ slotType: 'wield', power: 10 }, { slotType: 'shield', power: 8 }]; // +2 score
  g.muster[0].kit = { worn: { body: { slotType: 'body', power: 12 } } }; // +2 score
  g.muster[0].atk = 8; // +4 score
  const qArsenal = g.soldierGearQuality(g.muster[0]);
  assert(qArsenal >= 6, `Well-equipped arsenal soldier score should be >= 6 (was ${qArsenal})`);

  const arsenalStrike = g.companionStrike(brannoc);
  assert(arsenalStrike > blandStrike, `Arsenal squad strike (${arsenalStrike}) must exceed bland squad strike (${blandStrike})`);
  console.log(`  Case 2B passed: Arsenal squad strike boosted to ${arsenalStrike} (score ${qArsenal})`);

  // Case 2C: Hit Interception for Retainer
  // Force high intercept roll by temporarily overriding Math.random to 0.1
  const origRng = Math.random;
  Math.random = () => 0.1;
  const hpBefore = brannoc.hp;
  const rawDamage = 16;
  const dmgTaken = g.hurtCompanion(brannoc, rawDamage, null, false);
  Math.random = origRng;

  assert(dmgTaken < rawDamage, `Arsenal squad soldier should intercept part of the blow (took ${dmgTaken} of ${rawDamage})`);
  assert(g.logs.some(l => l.msg.includes('intercepts the strike with heavy shield')), 'Arsenal interception log emitted');
  console.log(`  Case 2C passed: Arsenal heavy shield intercepted blow, damage reduced to ${dmgTaken}`);
}

// ============================================================================
// TEST 3: Rare Battlefield Promotions
// ============================================================================
console.log('[v1115] Test 3: Rare Battlefield Promotions');
{
  const g = makeMockGame();
  const initPartyLen = g.party.length; // 2
  const initMusterLen = g.muster.length; // 3

  const promoted = g.tryBattlefieldPromotion('combat');
  assert(promoted, 'Battlefield promotion should succeed when party has open slots');
  assert.strictEqual(g.party.length, initPartyLen + 1, 'Promoted soldier enters this.party');
  assert.strictEqual(g.muster.length, initMusterLen - 1, 'Promoted soldier leaves this.muster');
  assert(promoted.hpMax >= 24, `Promoted retainer should have retainer-caliber HP (was ${promoted.hpMax})`);
  assert(promoted.atk >= 6, `Promoted retainer should have retainer-caliber ATK (was ${promoted.atk})`);
  assert(promoted.job, 'Promoted retainer must be assigned a retainer job');
  assert(g.logs.some(l => l.msg.includes('BATTLEFIELD PROMOTION')), 'Promotion announcement logged');
  assert(g.chronicle.stamps.some(s => s.txt.includes('rose from the ranks')), 'Chronicle stamped with heroic rise');
  console.log(`  Case 3 passed: ${promoted.name} promoted from ranks to ${promoted.job} (${promoted.hp}/${promoted.hpMax} HP, ${promoted.atk} ATK)`);
}

// ============================================================================
// TEST 4: Total War Commander Succession
// ============================================================================
console.log('[v1115] Test 4: Total War Commander Succession');
{
  // Case 4A: Commander dies in battle; squad survives -> next soldier succeeds!
  const gA = makeMockGame();
  const brannoc = gA.party[0];
  const fallenId = brannoc.id;

  const mockCasualties = {
    dead: [{ who: brannoc, where: 'party' }],
    hurt: [],
    routed: false,
    riderFalls: false,
  };

  const outcome = gA.afterCasualties(mockCasualties);
  assert(outcome.res.dead[0].successor, 'Dead retainer commander must have a designated successor from squad');
  const successor = outcome.res.dead[0].successor;
  assert.strictEqual(gA.party[0], successor, 'Successor must occupy commander slot in this.party');
  assert(successor.alive, 'Successor must be alive');
  assert(successor.name !== brannoc.name, `Successor must take on their own name (was ${successor.name})`);
  // Remaining squad members must now follow the new commander
  const remainingSquad = gA.muster.filter(s => s.squadOf === (successor.id || successor.name));
  assert(remainingSquad.length >= 1, 'Remaining squad soldiers must be reassigned to follow new commander');
  assert(gA.logs.some(l => l.msg.includes('COMMANDER SUCCESSION')), 'Commander succession must be logged in yellow');
  assert(gA.chronicle.stamps.some(s => s.txt.includes('assumed command')), 'Chronicle stamped with succession');
  console.log(`  Case 4A passed: Commander succession: ${successor.name} took command of fallen ${brannoc.name}'s unit`);

  // Case 4B: Unit exterminated (0 squad soldiers remain) -> unit is wiped out
  const gB = makeMockGame();
  const ysolde = gB.party[1];
  // Wipe out Ysolde's squad first
  gB.muster = gB.muster.filter(s => s.squadOf !== ysolde.id);

  const mockWipeout = {
    dead: [{ who: ysolde, where: 'party' }],
    hurt: [],
    routed: false,
    riderFalls: false,
  };

  const outcomeB = gB.afterCasualties(mockWipeout);
  assert(!outcomeB.res.dead[0].successor, 'No succession when entire squad was exterminated');
  assert(gB.chronicle.stamps.some(s => s.txt.includes('entire squad')), 'Chronicle marks fall of unit with entire squad');
  console.log('  Case 4B passed: Exterminated squad leaves no successor');
}

// ============================================================================
// TEST 5: Total War Field Battle & Road Casualties Integration
// ============================================================================
console.log('[v1115] Test 5: Total War Field Battle & Road Casualties Integration');
{
  const g = makeMockGame();
  g.kit.pack = [{ name: 'Field Salve', kind: 'potion', power: 10 }];
  g.party[0].hp = 8; // injured before casualties

  const res = g.roadCasualties(20, 10, true, 'test-road');
  assert(res, 'roadCasualties returns casualty result');
  // Wounded retainer should have received post-battle triage
  assert(g.party[0].hp > 8, `Post-battle triage should trigger automatically on roadCasualties (now ${g.party[0].hp}/30)`);
  console.log(`  Case 5 passed: Road clash automatically performed post-battle triage (HP now ${g.party[0].hp})`);
}

// ============================================================================
// TEST 6: Dynamic Retainer Squad Caps (Level & Feudal Rank Scaling)
// ============================================================================
console.log('[v1115] Test 6: Dynamic Retainer Squad Caps (Level & Feudal Rank Scaling)');
{
  const { squadCapOf } = await import('../live/src/squads.js');
  const g = makeMockGame();

  // Basic officer (rank 1, level 1)
  const basicOfficer = { id: 'off_base', job: 'Footman', rung: 1, level: 1 };
  const capBase = squadCapOf(basicOfficer);
  const accrualBase = g.squadAccrualCap(basicOfficer);
  assert.strictEqual(capBase, 6, 'Base squad cap must be 6');
  assert.strictEqual(accrualBase, 24, 'Base squad accrual cap must be 24');

  // High feudal rank officer (Knight, rung 3)
  const knightOfficer = { id: 'off_knight', job: 'Knight', rung: 3, level: 1 };
  const capKnight = squadCapOf(knightOfficer);
  const accrualKnight = g.squadAccrualCap(knightOfficer);
  assert(capKnight > capBase, `Knight squad cap (${capKnight}) should slightly exceed base (${capBase})`);
  assert(accrualKnight > accrualBase, `Knight accrual cap (${accrualKnight}) should exceed base (${accrualBase})`);

  // High level officer (level 7)
  const veteranOfficer = { id: 'off_vet', job: 'Footman', rung: 1, level: 7 };
  const capVet = squadCapOf(veteranOfficer);
  const accrualVet = g.squadAccrualCap(veteranOfficer);
  assert(capVet > capBase, `Level 7 squad cap (${capVet}) should exceed base (${capBase})`);
  assert(accrualVet > accrualBase, `Level 7 accrual cap (${accrualVet}) should exceed base (${accrualBase})`);

  // High level AND high feudal rank (Baron, level 8)
  const nobleOfficer = { id: 'off_noble', job: 'Baron', rung: 5, level: 8 };
  const capNoble = squadCapOf(nobleOfficer);
  const accrualNoble = g.squadAccrualCap(nobleOfficer);
  assert(capNoble >= 10, `High level noble officer squad cap should scale up to >= 10 (was ${capNoble})`);
  assert(accrualNoble >= 36, `High level noble officer accrual cap should scale up to >= 36 (was ${accrualNoble})`);
  console.log(`  Case 6 passed: Squad caps scale dynamically: Base (${capBase}/${accrualBase}) -> Knight (${capKnight}/${accrualKnight}) -> Noble (${capNoble}/${accrualNoble})`);
}

console.log(`[v1115] ALL TESTS PASSED! (${VERSION})`);

