// tools/v1118_harness.mjs — Verification harness for v11.18 features
// Tests:
// 1. Total War battlefield commanders squad headcounts & marksFor multi-soldier scaling.
// 2. squads.js officersOf & formSquads retinue preservation and squad assignment.
// 3. cutaway.js squad integration & cohesive company wings.
// 4. Great Game remote battles & Territorial Defense Cycle (stepTerritoryCycle, cycleTerritoryDefense, evaluateHoldingDefense).
// 5. screens.js splash updates for holding, warledger, and battle.

import assert from 'node:assert';
import { installDom } from './domstub.mjs';

installDom();

import { marksFor } from '../live/src/battlefield.js';
import { officersOf, formSquads, squadSize, SQUAD_MIN } from '../live/src/squads.js';
import { columnScene } from '../live/src/cutaway.js';
import { GreatGame } from '../live/src/greatgame.js';
import { STORY } from '../live/src/screens.js';
const { Game } = await import('../live/src/game.js');

console.log('--- Testing v11.18 features ---');

// §1. marksFor multi-soldier scaling on close magnitude
{
  console.log('Testing battlefield marksFor multi-soldier scaling...');
  const gNoMarksPer = { marksPer: null };
  assert.strictEqual(marksFor(1, 1, gNoMarksPer), 1, '1 man -> 1 mark');
  assert.strictEqual(marksFor(6, 1, gNoMarksPer), 6, '6 men -> 6 marks (was wrongly 1 before v11.18)');
  assert.strictEqual(marksFor(12, 1, gNoMarksPer), 12, '12 men -> 12 marks');
  assert.strictEqual(marksFor(20, 1, gNoMarksPer), 18, '20 men clamped to MARKS_MAX (18)');

  const gWithMarksPer = { marksPer: { company: 10 } };
  assert.strictEqual(marksFor(50, 'company', gWithMarksPer), 5, '50 men / 10 = 5 marks');
  console.log('  [OK] marksFor correctly draws multi-soldier squads.');
}

// §2. squads.js officersOf & formSquads
{
  console.log('Testing squads.js officersOf & formSquads...');
  const party = [
    { id: 'alden_p', name: 'Alden', alive: true, promoted: true, job: 'serjeant' },
    { id: 'brann_p', name: 'Brann', alive: true, promoted: true, job: 'drover' },
  ];
  const muster = [
    { id: 'm1', name: 'Spearman 1', alive: true },
    { id: 'm2', name: 'Spearman 2', alive: true },
    { id: 'm3', name: 'Spearman 3', alive: true },
    { id: 'm4', name: 'Spearman 4', alive: true },
    { id: 'm5', name: 'Spearman 5', alive: true },
    { id: 'm6', name: 'Spearman 6', alive: true },
    { id: 'm7', name: 'Spearman 7', alive: true },
    { id: 'm8', name: 'Spearman 8', alive: true },
  ];

  const offs = officersOf(party, muster);
  assert(offs.some((o) => o.id === 'alden_p'), 'party companion Alden is recognized as officer');
  assert(offs.some((o) => o.id === 'brann_p'), 'party companion Brann is recognized as officer');

  const assigned = formSquads(party, muster);
  assert(assigned > 0, 'squads assigned successfully');
  assert(squadSize(party[0], muster) >= SQUAD_MIN, 'Alden has full squad >= SQUAD_MIN');
  console.log(`  [OK] formSquads assigned ${assigned} men across party officers.`);
}

// §3. cutaway.js squad integration in Total War battle scenes
{
  console.log('Testing Total War columnScene unit headcounts...');
  const party = [
    { id: 'alden', name: 'Alden', alive: true, job: 'serjeant', hp: 30, hpMax: 30, men: 6 },
  ];
  const muster = [
    { id: 'm1', name: 'Footman 1', alive: true, job: 'foot', squadOf: 'alden' },
    { id: 'm2', name: 'Footman 2', alive: true, job: 'foot', squadOf: 'alden' },
    { id: 'm3', name: 'Footman 3', alive: true, job: 'foot', squadOf: 'alden' },
    { id: 'm4', name: 'Footman 4', alive: true, job: 'foot', squadOf: null },
    { id: 'm5', name: 'Footman 5', alive: true, job: 'foot', squadOf: null },
  ];

  const scene = columnScene(party, muster, [{ name: 'Foe', glyph: 'k', color: '#ff5566' }], null, {});

  assert(Array.isArray(scene.left), 'scene has left rank');
  const aldenWing = scene.left.find((w) => w.id === 'alden');
  assert(aldenWing, 'Alden is fielded as a commander wing');
  assert(aldenWing.men >= 4, `Alden wing has full squad headcount (actual: ${aldenWing.men})`);

  // Loose muster form cohesive company
  const companyWing = scene.left.find((w) => w.id && w.id.startsWith('muster_co_'));
  assert(companyWing, 'unassigned muster form a company wing');
  assert(companyWing.men >= 2, `company wing has grouped headcount (actual: ${companyWing.men})`);
  console.log('  [OK] Total War commanders field full squads and loose muster forms company wings.');
}

// §4. Territorial Defense Cycle and Great Game remote battles
{
  console.log('Testing Territorial Defense Cycle & Great Game remote battle evaluation...');
  const { MOUNTS } = await import('../live/src/data.js');
  const bootGame = new Game(globalThis.__riderDom.canvas);
  bootGame.render = () => {};
  bootGame.loop = () => {};
  bootGame.runSeed = 12345;
  bootGame.newRun(MOUNTS[0], { seed: 12345 });
  let guard = 0;
  while (bootGame.state === 'booting' && guard++ < 400) bootGame.tickBoot();

  const gg = bootGame.greatGame;
  assert(gg && gg.lords.length > 0, 'Great Game has lords');

  const logs = [];
  const chronicles = [];
  const mockGame = {
    greatGame: gg,
    _season: 4,
    ascent: {
      holdings: [
        { planeId: 'verdant', planeName: 'The Verdant Steppe', designation: 'A', garrisonStrength: 8 },
        { planeId: 'abyss', planeName: 'The Sunless Abyss', designation: 'B', garrisonStrength: 2 },
      ],
      generation: 2,
    },
    muster: [
      { id: 'off1', name: 'Sir Brandon', alive: true, detachedTo: 'verdant', squadOf: null },
      { id: 'soldier1', name: 'Soldier 1', alive: true, squadOf: 'off1' },
      { id: 'soldier2', name: 'Soldier 2', alive: true, squadOf: 'off1' },
      { id: 'soldier3', name: 'Soldier 3', alive: true, squadOf: 'off1' },
      { id: 'soldier4', name: 'Soldier 4', alive: true, squadOf: 'off1' },
    ],
    party: [],
    chronicle: {
      stamp(cat, text) { chronicles.push({ cat, text }); },
    },
    pushLog(msg, color) { logs.push({ msg, color }); },
    noteRung() {},
    openParcelCeremony() {},
    contestHoldings() { this._contested = true; },
  };
  Object.setPrototypeOf(mockGame, Game.prototype);

  const evaluateHoldingDefense = Game.prototype.evaluateHoldingDefense;
  const stepTerritoryCycle = Game.prototype.stepTerritoryCycle;
  const cycleTerritoryDefense = Game.prototype.cycleTerritoryDefense;
  const surveyGreatGameDispatches = Game.prototype.surveyGreatGameDispatches;

  assert.strictEqual(typeof evaluateHoldingDefense, 'function', 'evaluateHoldingDefense is defined on Game');
  assert.strictEqual(typeof stepTerritoryCycle, 'function', 'stepTerritoryCycle is defined on Game');
  assert.strictEqual(typeof cycleTerritoryDefense, 'function', 'cycleTerritoryDefense is defined on Game');

  // Run 1 cycle step
  stepTerritoryCycle.call(mockGame);
  assert(mockGame._territoryCycleIdx === 1, 'stepTerritoryCycle stepped index to 1');
  assert(logs.length > 0, 'stepTerritoryCycle logged territory status or combat');

  // Run seasonal sweep
  const logCountBefore = logs.length;
  cycleTerritoryDefense.call(mockGame, 5, true);
  assert(logs.length > logCountBefore, 'cycleTerritoryDefense logged seasonal review');

  // Test surveyGreatGameDispatches for player faction battles
  gg.battlesThisStep = [
    {
      attacker: { id: 'rival_lord', name: 'Lord Vane' },
      defender: { id: 'player', name: 'You', isPlayer: true },
      outcome: 2, // defense held
      took: false,
      ground: 'verdant',
    },
    {
      attacker: { id: 'player', name: 'You', isPlayer: true },
      defender: { id: 'rival_lord_2', name: 'Lord Kael' },
      outcome: 1, // attack won
      took: true,
      ground: 'abyss',
    },
  ];

  surveyGreatGameDispatches.call(mockGame);
  assert(logs.some((l) => l.msg.includes('[TERRITORY DEFENSE ·') && l.msg.includes('held against Lord Vane')), 'player defense dispatch logged');
  assert(logs.some((l) => l.msg.includes('[TERRITORY OFFENSIVE ·') && l.msg.includes('carried the field')), 'player offensive dispatch logged');
  console.log('  [OK] Territorial Defense Cycle and remote battle dispatches fully verified.');
}

// §5. screens.js splash updates
{
  console.log('Testing screens.js splash screen content...');
  assert(STORY.holding.heading.includes('TERRITORIAL DEFENSE'), 'STORY.holding heading updated');
  assert(STORY.holding.body.some((l) => l.includes('TERRITORIAL DEFENSE CYCLE')), 'STORY.holding explains defense cycle');
  assert(STORY.holding.body.some((l) => l.includes('[Parcel A]')), 'STORY.holding includes ASCII territorial diagram');

  assert(STORY.warledger.heading.includes('REMOTE WARS'), 'STORY.warledger heading updated');
  assert(STORY.warledger.body.some((l) => l.includes('THE REST OF THE GREAT GAME IS ACTIVE')), 'STORY.warledger explains remote wars');

  assert(STORY.battle.heading.includes('SQUADS'), 'STORY.battle heading updated');
  assert(STORY.battle.body.some((l) => l.includes('COMMANDERS & SQUADS')), 'STORY.battle explains commanders & squads');
  assert(STORY.battle.body.some((l) => l.includes('[ Cavalier ]')), 'STORY.battle includes ASCII tactical squad diagram');
  console.log('  [OK] All splash screens verified with accurate mechanics and diagrams.');
}

console.log('--- v11.18 harness completed successfully ---');
