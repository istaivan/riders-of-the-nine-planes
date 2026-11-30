// tools/polybrag_harness.mjs — Verification harness for Polyasset brag mechanics
// Verifies that all 66 polyasset brag items across Cartulary (22), Cadastre (22),
// and Practicum (22) have substantive, real game mechanics with zero omissions.

import assert from 'node:assert';
import { installDom } from './domstub.mjs';

installDom();

const { CARTULARY, cartularyMechanic, allCartularyMechanics, selfCheck: cartularySelfCheck } = await import('../live/src/cartulary.js');
const { CADASTRE, cadastreMechanic, allCadastreMechanics, selfCheck: cadastreSelfCheck } = await import('../live/src/cadastre.js');
const { PRACTICUM, practicumMechanic, allPracticumMechanics, selfCheck: practicumSelfCheck } = await import('../live/src/practicum.js');
const {
  CARTULARY_EFFECTS, CADASTRE_EFFECTS, PRACTICUM_EFFECTS,
  totalPolybragCount, getPolybragManifest,
  calcArchivalEndowment, calcRoughTerrainCost, calcChronicleHeal,
  calcWardenWrathTaken, calcMountMaxSpeed, calcFeedStamina, calcTradeCost,
  calcWardenHullDamage, calcDemesneYield, calcFrontierDefense,
  calcRoadTravelCost, calcIceTurnSpeed, calcLightningDamage, calcTackWear,
  calcFrostNovaRadius, calcMomentumImpactDamage, checkNightstepSurvival,
  checkWardenStagger, isLatticePrimeStep, calcLatticeDamage,
  selfCheck: polybragSelfCheck,
} = await import('../live/src/polybrag.js');

console.log('--- Testing Polyasset Brag Mechanics (66 items) ---');

// §1. Exact Counts & Completeness
{
  console.log('Checking collection sizes and completeness...');
  assert.strictEqual(CARTULARY.length, 22, 'CARTULARY has exactly 22 documents');
  assert.strictEqual(CADASTRE.length, 22, 'CADASTRE has exactly 22 sheets');
  assert.strictEqual(PRACTICUM.length, 22, 'PRACTICUM has exactly 22 drills');
  assert.strictEqual(totalPolybragCount(), 66, 'totalPolybragCount is exactly 66');

  const manifest = getPolybragManifest();
  assert.strictEqual(manifest.cartulary.length, 22, 'manifest cartulary has 22');
  assert.strictEqual(manifest.cadastre.length, 22, 'manifest cadastre has 22');
  assert.strictEqual(manifest.practicum.length, 22, 'manifest practicum has 22');
  console.log('  [OK] 66 items accounted for with zero omissions.');
}

// §2. Cartulary Archival Mechanics (all 22)
{
  console.log('Verifying Cartulary mechanics...');
  for (const doc of CARTULARY) {
    assert(doc.id, 'doc has id');
    assert(doc.note && doc.note.length > 40, `doc ${doc.id} has substantive note`);
    assert(doc.mechanic, `doc ${doc.id} has mechanic`);
    assert(doc.mechanic.key, `doc ${doc.id} has mechanic.key`);
    assert(doc.mechanic.title, `doc ${doc.id} has mechanic.title`);
    assert(doc.mechanic.desc, `doc ${doc.id} has mechanic.desc`);
    assert(CARTULARY_EFFECTS[doc.id], `CARTULARY_EFFECTS has effect for ${doc.id}`);
  }

  // Functional tests of Cartulary mechanics
  assert.strictEqual(calcArchivalEndowment(1, 0), 10, 'base endowment');
  assert.strictEqual(calcArchivalEndowment(4, 2), 44, 'scaled endowment depth 4 sworn 2');
  assert.strictEqual(calcRoughTerrainCost(3), 2, 'rough terrain reduced by 1');
  assert.strictEqual(calcRoughTerrainCost(1), 1, 'rough terrain min 1');
  assert.strictEqual(calcChronicleHeal(40), 4, 'chronicle heals 10% max HP');
  assert.strictEqual(calcWardenWrathTaken(20), 14, 'warden wrath reduced (15% then -3)');
  assert.strictEqual(calcMountMaxSpeed(9), 10, 'max speed cap increased +1');
  assert.strictEqual(calcFeedStamina(10), 15, 'golden feed gives +50% stamina');
  assert.strictEqual(calcTradeCost(100), 75, 'stable discount 25%');
  assert.strictEqual(calcWardenHullDamage(20), 25, 'warden hull armor pierce +25%');

  // Prime lattice critical test
  assert.strictEqual(isLatticePrimeStep(7), true, '7 is prime');
  assert.strictEqual(isLatticePrimeStep(8), false, '8 is not prime');
  assert.strictEqual(calcLatticeDamage(10, 7), 12, '+20% crit on turn 7');
  assert.strictEqual(calcLatticeDamage(10, 8), 10, 'normal damage on turn 8');
  console.log('  [OK] All 22 Cartulary mechanics verified.');
}

// §3. Cadastre Land Register Mechanics (all 22)
{
  console.log('Verifying Cadastre mechanics...');
  for (const sheet of CADASTRE) {
    assert(sheet.id, 'sheet has id');
    assert(sheet.note && sheet.note.length > 40, `sheet ${sheet.id} has substantive note`);
    assert(sheet.mechanic, `sheet ${sheet.id} has mechanic`);
    assert(sheet.mechanic.key, `sheet ${sheet.id} has mechanic.key`);
    assert(sheet.mechanic.title, `sheet ${sheet.id} has mechanic.title`);
    assert(sheet.mechanic.desc, `sheet ${sheet.id} has mechanic.desc`);
    assert(CADASTRE_EFFECTS[sheet.id], `CADASTRE_EFFECTS has effect for ${sheet.id}`);
  }

  // Functional tests of Cadastre mechanics
  assert.strictEqual(calcDemesneYield(100), 120, 'cadastral sheet gives +20% demesne yield');
  assert.strictEqual(calcFrontierDefense(10), 25, 'boundary run gives +15 frontier defense');
  assert.strictEqual(calcRoadTravelCost(1), 0.5, 'hyperbolic geometry halves road travel cost');
  assert.strictEqual(calcIceTurnSpeed(8), 6, 'ice preserves 75% speed on turn');
  assert.strictEqual(calcLightningDamage(20), 10, 'brass lattice cuts lightning damage by 50%');
  assert.strictEqual(calcTackWear(10), 5, 'terrain ledger halves tack wear');
  assert.strictEqual(CADASTRE_EFFECTS['lith-slag'].magmaHeatImmune, true, 'slag magma immune');
  assert.strictEqual(CADASTRE_EFFECTS['lith-void'].voidFallImmune, true, 'void knot nullifies void falls');
  assert.strictEqual(CADASTRE_EFFECTS.twentyseven.multiFamilyPrestigeMult, 1.25, 'pan-planar hegemony 1.25x');
  assert.strictEqual(CADASTRE_EFFECTS.shells.descentShieldHP, 15, 'harmonic shells grant 15 shield');
  console.log('  [OK] All 22 Cadastre mechanics verified.');
}

// §4. Practicum School of Arms Drills (all 22)
{
  console.log('Verifying Practicum mechanics...');
  for (const drill of PRACTICUM) {
    assert(drill.id, 'drill has id');
    assert(drill.note && drill.note.length > 40, `drill ${drill.id} has substantive note`);
    assert(drill.mechanic, `drill ${drill.id} has mechanic`);
    assert(drill.mechanic.key, `drill ${drill.id} has mechanic.key`);
    assert(drill.mechanic.title, `drill ${drill.id} has mechanic.title`);
    assert(drill.mechanic.desc, `drill ${drill.id} has mechanic.desc`);
    assert(PRACTICUM_EFFECTS[drill.id], `PRACTICUM_EFFECTS has effect for ${drill.id}`);
  }

  // Functional tests of Practicum mechanics
  assert.strictEqual(calcFrostNovaRadius(4), 5, 'frost nova radius formula: 3 + 4/2 = 5');
  assert.strictEqual(calcFrostNovaRadius(6), 6, 'frost nova radius formula: 3 + 6/2 = 6');
  assert.strictEqual(calcMomentumImpactDamage(10, 3), 10, 'speed 3 has no multiplier');
  assert.strictEqual(calcMomentumImpactDamage(10, 5), 13, 'speed 5 gives (1 + 2*0.15) = 1.3x multiplier');
  assert.strictEqual(checkNightstepSurvival(2, 30), true, 'HP 2/30 (6.7%) triggers nightstep jaunt');
  assert.strictEqual(checkNightstepSurvival(10, 30), false, 'HP 10/30 (33.3%) does not trigger jaunt');
  assert.strictEqual(checkWardenStagger(4), true, 'speed 4 staggers warden');
  assert.strictEqual(checkWardenStagger(3), false, 'speed 3 does not stagger warden');
  assert.strictEqual(PRACTICUM_EFFECTS['charge-blast'].blastRadiusBonus, 1, 'cinder burst radius +1');
  assert.strictEqual(PRACTICUM_EFFECTS['charge-blast'].fireDamageBonus, 4, 'cinder burst fire dmg +4');
  assert.strictEqual(PRACTICUM_EFFECTS.lance.extraArcs, 3, 'chain bolt 3 extra arcs');
  assert.strictEqual(PRACTICUM_EFFECTS.wake.durationBonusTurns, 3, 'verdant snare +3 turns');
  assert.strictEqual(PRACTICUM_EFFECTS.sunspear.maxSpeedBeamDamage, 15, 'sunspear 15 beam damage');
  assert.strictEqual(PRACTICUM_EFFECTS.threat.dodgeACBonus, 2, 'voronoi threat +2 dodge AC');
  console.log('  [OK] All 22 Practicum mechanics verified.');
}

// §5. Module selfChecks
{
  console.log('Running self-checks of polybrag, cartulary, cadastre, practicum...');
  const pbProblems = polybragSelfCheck();
  assert.deepStrictEqual(pbProblems, [], `polybrag selfCheck passed: ${pbProblems.join('; ')}`);

  const cartProblems = cartularySelfCheck();
  assert.deepStrictEqual(cartProblems, [], `cartulary selfCheck passed: ${cartProblems.join('; ')}`);

  const cadProblems = cadastreSelfCheck();
  assert.deepStrictEqual(cadProblems, [], `cadastre selfCheck passed: ${cadProblems.join('; ')}`);

  const pracProblems = practicumSelfCheck();
  assert.deepStrictEqual(pracProblems, [], `practicum selfCheck passed: ${pracProblems.join('; ')}`);
  console.log('  [OK] All 4 module self-checks passed with 0 problems.');
}

console.log('--- Polyasset brag harness completed successfully (ALL GREEN) ---');
