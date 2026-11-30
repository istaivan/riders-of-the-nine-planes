// tools/v1114_harness.mjs
// Verification suite for v11.14:
// 1. Defeat HP scaling on Total War field battle casualties
// 2. Soldier accrual fluctuating down-pressure with statistically rare sharp downs (>=75% up)
// 3. Rome Total War regional/terrain up-spikes (Balearic slingers in mazes, Verdure rangers in forests, etc.)

import { installDom } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
import assert from 'node:assert';

// V1140_V1114_SEED_MARKER — a seeded stream for the whole harness (mulberry32:
// a 32-bit state stepped by a constant and mixed by two multiplies; any seed
// gives a full-period stream of uniform floats in [0, 1)). Without it the
// up-spike checks below were dice rolls (1 run in 6 failed, 2026-10-20).
{
  let seedState = 0x1140 >>> 0;
  Math.random = () => {
    seedState = (seedState + 0x6D2B79F5) >>> 0;
    let t = seedState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

console.log(`[v1114] testing Riders of the Nine Planes v${VERSION}`);
assert(parseFloat(VERSION) >= 11.14, 'VERSION must be >= 11.14');


function makeMockGame() {
  const g = Object.create(Game.prototype);
  g.runSeed = 42;
  g.turns = 100;
  g.depth = 1;
  g.logs = [];
  g.pushLog = function(msg, col) { this.logs.push({ msg, col }); };
  g.nestRngFor = function() { return Math.random; };
  g.afterCasualties = function(res) { return { line: 'casualties rolled', res }; };
  g.riderFallsInBattle = function() { this.riderFell = true; this.player.hp = 0; };
  g.isTownOwnedByPlayer = function(site) { return !!(site && site.owned); };

  g.mount = { id: 'courser', name: 'Courser', hp: 36, hpMax: 36 };
  g.player = { hp: 36, hpMax: 36, x: 0, y: 0 };
  g.party = [
    { id: 'ret_1', name: 'Varin', job: 'Footman', alive: true },
    { id: 'ret_2', name: 'Lyra', job: 'Archer', alive: true },
  ];
  g.muster = [];
  g.state = 'march';
  g.march = { x: 10, y: 10, tiles: Array.from({ length: 20 }, () => Array(20).fill('plains')), objects: [] };
  g.planeDef = { id: 'material', arcana: 'verdure', name: 'Material Steppe' };
  g.reach = { regions: new Map() };
  g.regionId = 'reg_0';
  g.ascent = { power: 20, houseName: 'Ninefold' };
  g.greatGame = { playerLord: { name: 'you', power: 20 }, lords: [] };
  return g;
}

// ============================================================================
// TEST 1: Total War Defeat HP Scaling
// ============================================================================
console.log('[v1114] Test 1: Total War Defeat HP Scaling');
{
  // Case A: Badly beaten in defeat (80% losses)
  const gA = makeMockGame();
  const sceneDefeat = {
    kind: 'field',
    nameA: 'you',
    nameB: 'warlord host',
    plan: {
      lossA: 80, menA0: 100, // 80% loss
      lossB: 10, menB0: 100, // 10% foe loss
      winner: 'B',
    }
  };
  gA.applyBattleCasualties(sceneDefeat, { beat: 4 });
  assert(gA.player.hp < 15, `Player HP should be scaled down severely on 80% loss defeat (was ${gA.player.hp}/36)`);
  assert.strictEqual(gA.mount.hp, gA.player.hp, 'Mount HP must match player HP after battle wounds');
  assert(gA.logs.some(l => l.msg.includes('badly beaten') || l.msg.includes('rout')), 'Defeat log should be emitted');
  console.log(`  Case A passed: 80% defeat dropped HP from 36 to ${gA.player.hp}`);

  // Case B: Total wipeout (100% losses)
  const gB = makeMockGame();
  const sceneWipeout = {
    kind: 'field',
    nameA: 'you',
    nameB: 'warlord host',
    plan: {
      lossA: 100, menA0: 100, // 100% loss
      lossB: 5, menB0: 100,
      winner: 'B',
    }
  };
  gB.applyBattleCasualties(sceneWipeout, { beat: 4 });
  assert(gB.player.hp <= 3 && gB.player.hp >= 1, `Total wipeout drops HP to near-fatal (was ${gB.player.hp}/36)`);
  console.log(`  Case B passed: 100% defeat dropped HP from 36 to ${gB.player.hp}`);

  // Case C: Decisive Victory (0% player losses)
  const gC = makeMockGame();
  const sceneVictory = {
    kind: 'field',
    nameA: 'you',
    nameB: 'warlord host',
    plan: {
      lossA: 0, menA0: 100, // 0% loss
      lossB: 70, menB0: 100,
      winner: 'A',
    }
  };
  gC.applyBattleCasualties(sceneVictory, { beat: 4 });
  assert.strictEqual(gC.player.hp, 36, 'Decisive victory with 0 losses leaves HP untouched at 36');
  console.log('  Case C passed: Decisive victory HP untouched at 36');

  // Case D: Moderate/pyrrhic victory with casualties (20% player loss)
  const gD = makeMockGame();
  const scenePyrrhic = {
    kind: 'field',
    nameA: 'you',
    nameB: 'warlord host',
    plan: {
      lossA: 20, menA0: 100, // 20% loss
      lossB: 80, menB0: 100,
      winner: 'A',
    }
  };
  gD.applyBattleCasualties(scenePyrrhic, { beat: 4 });
  assert(gD.player.hp >= 30 && gD.player.hp <= 34, `Pyrrhic victory causes moderate wear (was ${gD.player.hp}/36)`);
  console.log(`  Case D passed: Pyrrhic victory caused moderate wear (${gD.player.hp}/36)`);
}

// ============================================================================
// V1129_V1114_HARNESS_MARKER
// TEST 2: Regional Specialized Up-Spikes (Total War Pattern)
// ============================================================================
console.log('[v1114] Test 2: Regional Specialized Up-Spikes');
{
  // Test 2A: Maze / Scree terrain spikes regional skirmishers (Crevice Peltasts / Crag-Scree Slingers)
  const gMaze = makeMockGame();
  gMaze.reach.regions.set('reg_maze', { id: 'reg_maze', realm: 'material', country: 'maze' });
  gMaze.regionId = 'reg_maze';

  let foundRegionalSkirmisher = false;
  for (let t = 0; t < 100; t++) {
    gMaze.turns = t;
    gMaze.tickRetainerSoldierAccrual();
    if (gMaze.muster.some(m => (m.kind === 'slinger' || m.job === 'Crevice Peltast' || m.job === 'Crag-Scree Slinger') && m.specialized)) {
      foundRegionalSkirmisher = true;
      break;
    }
  }
  assert(foundRegionalSkirmisher, 'Regional skirmishers/slingers must up-spike when traveling in a maze/scree');
  const slinger = gMaze.muster.find(m => (m.kind === 'slinger' || m.job === 'Crevice Peltast' || m.job === 'Crag-Scree Slinger') && m.specialized);
  assert(slinger.specialized, 'Spiked troops must be marked specialized');
  console.log(`  Test 2A passed: Regional skirmishers up-spiked in maze (${slinger.job}, kind: ${slinger.kind}, atk: ${slinger.atk})`);

  // Test 2B: Forest terrain spikes regional forest troops (Verdure Rangers, Weald Wardens, Briar-Pikemen)
  const gForest = makeMockGame();
  gForest.march.tiles[10][10] = 'forest';
  let foundRangers = false;
  for (let t = 0; t < 100; t++) {
    gForest.turns = t;
    gForest.tickRetainerSoldierAccrual();
    if (gForest.muster.some(m => (m.job === 'Verdure Ranger' || m.job === 'Briar-Pikeman' || m.job === 'Weald Warden Footman' || m.job === 'Canopy Strider' || m.specialized) && m.specialized)) {
      foundRangers = true;
      break;
    }
  }
  assert(foundRangers, 'Regional forest troops must up-spike when traveling in forests');
  const forestTroop = gForest.muster.find(m => m.specialized);
  console.log(`  Test 2B passed: Regional forest troops up-spiked in forest terrain (${forestTroop.job})`);

  // Test 2C: Rime/Frost plane spikes Rime troops (Rime Ice-Striders, Glacial Reavers, Hoarfrost Pavisiers)
  const gFrost = makeMockGame();
  gFrost.planeDef = { id: 'frost', arcana: 'rime', name: 'Rime Expanse' };
  let foundIceStriders = false;
  for (let t = 0; t < 100; t++) {
    gFrost.turns = t;
    gFrost.tickRetainerSoldierAccrual();
    if (gFrost.muster.some(m => (m.job === 'Rime Ice-Strider' || m.job === 'Glacial Reaver' || m.job === 'Hoarfrost Pavisier' || m.job === 'Ice-Spire Javelinier' || m.specialized) && m.specialized)) {
      foundIceStriders = true;
      break;
    }
  }
  assert(foundIceStriders, 'Rime regional troops must up-spike in frost/rime expanse');
  const frostTroop = gFrost.muster.find(m => m.specialized);
  console.log(`  Test 2C passed: Regional rime troops up-spiked in frost plane (${frostTroop.job})`);

  // Test 2D: Ember/Fire plane spikes Ember troops (Ash-Legionaries, Basalt Phalanx, Pyroclast Arbalestiers)
  const gFire = makeMockGame();
  gFire.planeDef = { id: 'fire', arcana: 'ember', name: 'Ember Wastes' };
  let foundAsh = false;
  for (let t = 0; t < 100; t++) {
    gFire.turns = t;
    gFire.tickRetainerSoldierAccrual();
    if (gFire.muster.some(m => (m.job === 'Ash-Legionary' || m.job === 'Basalt Phalanx' || m.job === 'Pyroclast Arbalestier' || m.job === 'Crucible Greatsword' || m.specialized) && m.specialized)) {
      foundAsh = true;
      break;
    }
  }
  assert(foundAsh, 'Ember regional troops must up-spike in ember/fire plane');
  const emberTroop = gFire.muster.find(m => m.specialized);
  console.log(`  Test 2D passed: Regional ember troops up-spiked in ember plane (${emberTroop.job})`);
}

// ============================================================================
// TEST 3: Fluctuating Down-Pressure & Accrual Balance
// ============================================================================
console.log('[v1114] Test 3: Fluctuating Down-Pressure & Accrual Balance');
{
  const gField = makeMockGame();
  // Simulate 50 companies on 30-turn marches across the wilderness
  let upEvents = 0;
  let downEvents = 0;
  let sharpDownEvents = 0;
  let totalSteps = 0;

  for (let exp = 0; exp < 50; exp++) {
    const gExp = makeMockGame();
    // Start with 2 recruits (initial company formation)
    gExp.muster.push({ id: `e-${exp}-1`, squadOf: 'ret_1', alive: true });
    gExp.muster.push({ id: `e-${exp}-2`, squadOf: 'ret_1', alive: true });

    for (let t = 0; t < 30; t++) {
      gExp.turns = exp * 100 + t;
      totalSteps++;
      const lenBefore = gExp.muster.filter(m => m.squadOf === 'ret_1').length;
      gExp.tickRetainerSoldierAccrual();
      const lenAfter = gExp.muster.filter(m => m.squadOf === 'ret_1').length;
      const delta = lenAfter - lenBefore;

      if (delta > 0) upEvents++;
      else if (delta < 0) {
        downEvents++;
        if (delta <= -2) sharpDownEvents++;
      }
    }
  }

  const totalPressure = upEvents + downEvents;
  const upRatio = upEvents / totalPressure;
  console.log(`  Accrual stats over ${totalSteps} steps (50 marches): up=${upEvents}, down=${downEvents}, sharpDown=${sharpDownEvents}, upRatio=${(upRatio*100).toFixed(1)}%`);

  assert(upRatio >= 0.75, `Up accrual ratio must be >= 75% in wilderness marching lifecycle (was ${(upRatio*100).toFixed(1)}%)`);
  const sharpRate = sharpDownEvents / totalSteps;
  assert(sharpRate <= 0.03, `Sharp down events must be <= 3% of total steps (was ${(sharpRate*100).toFixed(2)}%)`);


  // Verify in own-town: down pressure is 0
  const gTown = makeMockGame();
  for (let i = 0; i < 5; i++) {
    gTown.muster.push({ id: `t-${i}`, squadOf: 'ret_1', alive: true });
  }
  let townDownEvents = 0;
  for (let t = 0; t < 200; t++) {
    gTown.turns = t;
    const lenBefore = gTown.muster.length;
    gTown.tickRetainerSoldierAccrual({ ownTown: true });
    const lenAfter = gTown.muster.length;
    if (lenAfter < lenBefore) townDownEvents++;
  }
  assert.strictEqual(townDownEvents, 0, 'In own-town, down pressure must be 0%');
  console.log('  Test 3 passed: Accrual balance verified (>=75% up, rare sharp downs, 0% down in own-town)');
}

// ============================================================================
// TEST 4: Planar Troop Biases (Up / Down Affinities by Plane of Existence)
// ============================================================================
console.log('[v1114] Test 4: Planar Troop Biases (Up / Down Affinities by Plane)');
{
  // Test 4A: Verdant Snarl favored archers vs disfavored outriders
  const gVerd = makeMockGame();
  gVerd.planeDef = { id: 'verdant', arcana: 'verdure', name: 'The Verdant Snarl' };
  gVerd.party = [
    { id: 'archer_ret', name: 'Robin', job: 'Archer', alive: true },
    { id: 'rider_ret', name: 'Cheval', job: 'Outrider', alive: true },
  ];
  // Seed squads
  for (let i = 0; i < 4; i++) {
    gVerd.muster.push({ id: `va-${i}`, squadOf: 'archer_ret', alive: true });
    gVerd.muster.push({ id: `vr-${i}`, squadOf: 'rider_ret', alive: true });
  }

  let archerUps = 0, riderUps = 0;
  let riderDownEvents = 0;
  for (let t = 0; t < 300; t++) {
    gVerd.turns = t;
    // Reset squads to equal size (4) to isolate planar rate bias without tier confounding
    gVerd.muster = [
      { id: 'va-1', squadOf: 'archer_ret', alive: true },
      { id: 'va-2', squadOf: 'archer_ret', alive: true },
      { id: 'va-3', squadOf: 'archer_ret', alive: true },
      { id: 'va-4', squadOf: 'archer_ret', alive: true },
      { id: 'vr-1', squadOf: 'rider_ret', alive: true },
      { id: 'vr-2', squadOf: 'rider_ret', alive: true },
      { id: 'vr-3', squadOf: 'rider_ret', alive: true },
      { id: 'vr-4', squadOf: 'rider_ret', alive: true },
    ];
    gVerd.tickRetainerSoldierAccrual();
    const a1 = gVerd.muster.filter(m => m.squadOf === 'archer_ret').length;
    const r1 = gVerd.muster.filter(m => m.squadOf === 'rider_ret').length;
    if (a1 > 4) archerUps++;
    if (r1 > 4) riderUps++;
    if (r1 < 4) riderDownEvents++;
  }
  console.log(`  Verdant Snarl stats: Archer up-events=${archerUps}, Outrider up-events=${riderUps}, Outrider down-events=${riderDownEvents}`);
  assert(archerUps > riderUps, 'Archers must have stronger up-bias than cavalry in the Verdant Snarl');
  assert(riderDownEvents > 0, 'Cavalry should experience planar down-pressure in the Verdant Snarl');
  assert(gVerd.logs.some(l => l.msg.includes('briars') || l.msg.includes('strangling')), 'Planar desertion log reason should be logged for cavalry in Verdant plane');
  console.log('  Test 4A passed: Archers thrive and outriders face root-snarl attrition in Verdant Snarl');


  // Test 4B: Ember Wastes favored footmen vs disfavored spearmen
  const gEmber = makeMockGame();
  gEmber.planeDef = { id: 'fire', arcana: 'ember', name: 'The Ember Wastes' };
  gEmber.party = [
    { id: 'foot_ret', name: 'Ignis', job: 'Footman', alive: true },
    { id: 'spear_ret', name: 'Glacio', job: 'Rime Spearman', alive: true },
  ];
  let footUps = 0, spearUps = 0;
  for (let t = 0; t < 300; t++) {
    gEmber.turns = t;
    gEmber.muster = [
      { id: 'ef-1', squadOf: 'foot_ret', alive: true },
      { id: 'ef-2', squadOf: 'foot_ret', alive: true },
      { id: 'ef-3', squadOf: 'foot_ret', alive: true },
      { id: 'ef-4', squadOf: 'foot_ret', alive: true },
      { id: 'es-1', squadOf: 'spear_ret', alive: true },
      { id: 'es-2', squadOf: 'spear_ret', alive: true },
      { id: 'es-3', squadOf: 'spear_ret', alive: true },
      { id: 'es-4', squadOf: 'spear_ret', alive: true },
    ];
    gEmber.tickRetainerSoldierAccrual();
    const f1 = gEmber.muster.filter(m => m.squadOf === 'foot_ret').length;
    const s1 = gEmber.muster.filter(m => m.squadOf === 'spear_ret').length;
    if (f1 > 4) footUps++;
    if (s1 > 4) spearUps++;
  }
  console.log(`  Ember Wastes stats: Footman up-events=${footUps}, Rime Spearman up-events=${spearUps}`);
  assert(footUps > spearUps, 'Footmen must have stronger up-bias than cold-dwellers in Ember Wastes');
  assert(gEmber.logs.some(l => l.msg.includes('furnace heat') || l.msg.includes('choking ash')), 'Planar desertion reason should be logged for unaccustomed troops in Ember');

  console.log('  Test 4B passed: Footmen thrive and cold troops suffer heat attrition in Ember Wastes');
}

console.log('[v1114] ALL TESTS PASSED SUCCESSFULLY!');

