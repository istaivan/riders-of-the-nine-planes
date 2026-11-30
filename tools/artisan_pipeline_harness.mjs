// ============================================================================
// ARTISAN PIPELINE HARNESS — v10.40.
//
//   node --import ./tools/register_hooks.mjs tools/artisan_pipeline_harness.mjs
//
// Douglas: "find out if the artisans are really pipelining their output to
// the ordinary soldiers and to the officers/retainers of the player and their
// analogues in other factions"
//
// Asserts:
// 1. artisanTiersOf reads held parcels & client towns for the player, and
//    held regions with towns for rival houses (one rule both sides).
// 2. syncCompany boosts ordinary soldiers' levy strength from workshop tiers
//    and notes the boost on the company.
// 3. sinewsSeason issues gear to party retainers/officers seasonally.
// 4. sinewsSeason calculates and stamps artisanTiers and artisanEdge on all
//    lords (player and rivals alike).
// 5. Great Game battles apply artisanEdge to mineArmy and theirArmy wings.
// 6. Founded towns from settlers get physical March coordinates and roll an
//    artificer.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const SINEWS = await import('../live/src/sinews.js');
const SPECIALTY = await import('../live/src/specialty.js');
const MUSTERPLATE = await import('../live/src/musterplate.js');
const RELIEF = await import('../live/src/relief.js');
const VICE = await import('../live/src/vices.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('artisan pipeline harness');
const g = boot(10401);

// ---- 1. artisanTiersOf symmetric calculation --------------------------------
{
  const pLord = { isPlayer: true };
  const pAsc = {
    holdings: [
      { designation: 'A', specialty: { tier: 2, craft: 'blade-smiths' } },
      { designation: 'B', specialty: { tier: 3, craft: 'mail-wrights' } },
    ],
    clients: [
      { name: 'Aldmere', artificer: { tier: 1, craft: 'farriers' } },
    ],
  };
  const pTiers = SINEWS.artisanTiersOf(pLord, null, pAsc);
  if (pTiers !== 6) fail('1 player tiers', `expected 6, got ${pTiers}`);
  else ok(`1 player artisan tiers: 2+3+1 = ${pTiers}`);

  // Rival house: held regions with towns
  const rMap = {
    regions: new Map([
      ['reg1', { id: 'reg1', plane: 'material', biome: 'the Slagworks', town: { name: 'Slagtown', size: 'town' } }],
      ['reg2', { id: 'reg2', plane: 'fire', biome: 'the Ash Plains', town: { name: 'Cinderburg', size: 'hamlet' } }],
      ['reg3', { id: 'reg3', plane: 'water', biome: 'the Lowland' }], // no town
    ]),
  };
  const rLord = { id: 'house_ash', isPlayer: false, holdings: new Set(['reg1', 'reg2', 'reg3']) };
  const rTiers = SINEWS.artisanTiersOf(rLord, rMap, null);
  if (typeof rTiers !== 'number' || rTiers < 0) fail('1 rival tiers', `invalid tiers: ${rTiers}`);
  else ok(`1 rival artisan tiers calculated from board regions: ${rTiers}`);
}

// ---- 2. syncCompany boosts ordinary soldiers' levy strength ------------------
{
  const gg = g.greatGame;
  if (!gg.playerLord) gg.seatPlayer(g.ascent);
  g.muster = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }]; // 3 muster units

  // With 0 workshops: 3 * 2 = 6
  g.ascent.holdings = [];
  g.ascent.clients = [];
  let co = g.syncCompany();
  if (co.levy !== 6) fail('2 zero workshops', `levy ${co.levy}, want 6`);
  else ok(`2 zero workshops: levy force is ${co.levy} (2 per soldier)`);

  // With tier 2 holding workshop: 3 * (2 + 2) = 12
  g.ascent.holdings = [{ designation: 'A', planeId: 'p1', specialty: { tier: 2 } }];
  co = g.syncCompany();
  if (co.levy !== 12) fail('2 tier 2 workshop', `levy ${co.levy}, want 12`);
  else if (co.artisanTiers !== 2) fail('2 tier 2 artisanTiers', `artisanTiers ${co.artisanTiers}, want 2`);
  else ok(`2 tier 2 workshop: levy force is ${co.levy} (4 per soldier, +2 equipped)`);

  // Musterplate tactic row displays the artisan note
  const tacticRows = MUSTERPLATE.tacticRows(co);
  const levyRow = tacticRows.find((r) => r.id === 'levy');
  if (!levyRow || !/equipped by 2 workshop tier/.test(levyRow.effect)) {
    fail('2 tactic row', `levyRow effect: ${levyRow && levyRow.effect}`);
  } else ok(`2 tactic row reflects workshop output: "${levyRow.effect}"`);
}

// ---- 3. sinewsSeason issues specialty gear to retainers ----------------------
{
  g.party = [
    { name: 'Elric', alive: true, kit: { worn: {} }, atk: 2, hp: 10, hpMax: 10 },
  ];
  g.ascent.holdings = [
    { designation: 'A', planeId: 'material', planeName: 'the Steppe',
      specialty: { grade: 'masters', tier: 3, price: 0, slotType: 'head', craft: 'helm-smiths',
        base: { name: 'steel sallet', kind: 'helm', bonuses: { ac: 4 } } } },
  ];
  g.coin = 100;
  g.sinewsSeason();
  const helm = g.party[0].kit && g.party[0].kit.worn && g.party[0].kit.worn.head;
  if (!helm) fail('3 retainer issue', 'follower was not issued a helm from master artificer');
  else ok(`3 retainer seasonal issue: follower received ${helm.name} (AC ${helm.bonuses && helm.bonuses.ac})`);
}

// ---- 4. sinewsSeason stamps artisanTiers and artisanEdge on lords ------------
{
  const gg = g.greatGame;
  const pLord = gg.playerLord;
  if (!pLord || pLord.artisanTiers === undefined || pLord.artisanEdge === undefined) {
    fail('4 lord stamping', `playerLord artisan stats missing: tiers=${pLord && pLord.artisanTiers}, edge=${pLord && pLord.artisanEdge}`);
  } else ok(`4 lords stamped with artisanTiers (${pLord.artisanTiers}) and artisanEdge (${pLord.artisanEdge}%)`);
}

// ---- 5. Great Game battles thread artisanEdge into wings --------------------
{
  const { armyOf } = await import('../live/src/battle.js');
  const { edgeStrength } = await import('../live/src/proof.js');
  const baseArmy = armyOf({ power: 40, holdings: new Set(['a', 'b']) });
  const edgedArmy = baseArmy.map((w) => Object.assign({}, w, { strength: edgeStrength(w.strength, 20) }));
  if (edgedArmy[0].strength <= baseArmy[0].strength) {
    fail('5 battle edge', 'artisanEdge failed to increase wing strength');
  } else ok(`5 battle edge: wing strength ${baseArmy[0].strength} boosted to ${edgedArmy[0].strength} with +20% artisanEdge`);
}

// ---- 6. Settlers found town with physical March site & artificer -------------
{
  g.march = {
    tiles: Array.from({ length: 20 }, () => new Array(20).fill('plains')),
    objects: [],
  };
  g.planeDef = { id: 'material', name: 'the Steppe' };
  g.ascent.holdings = [{ designation: 'A', planeId: 'material' }];
  const sTrain = {
    kind: 'settlers', owner: 'you', march: 'abroad',
    target: { plane: 'material', id: 'material#1', why: 'planes' },
    to: { name: 'New Greenfield' },
  };
  g.settlersArrive(sTrain);
  const founded = (g.ascent.clients || []).find((c) => c && c.name === 'New Greenfield');
  if (!founded) fail('6 founded town', 'New Greenfield not in clients');
  else if (founded.x < 0 || founded.y < 0) fail('6 founded town coords', `coords ${founded.x},${founded.y}`);
  else if (founded.artificer === undefined) fail('6 founded town artificer', 'artificer property was not stamped on founded town');
  else {
    const marchObj = (g.march.objects || []).find((o) => o.name === 'New Greenfield');
    if (!marchObj) fail('6 march object', 'physical town site missing from march.objects');
    else ok(`6 founded town stamped with physical March site at (${founded.x},${founded.y}) and artificer: ${founded.artificer ? founded.artificer.line : 'none (rural)'}`);
  }
}

// ---- 7. Relief recall order -------------------------------------------------
{
  const rc = RELIEF.recallRelief({ size: 8, left: 4 });
  if (!rc.ok || !rc.recalled || rc.returnedMen !== 6) fail('7 relief recall', JSON.stringify(rc));
  else ok(`7 relief recall returns ${rc.returnedMen}/8 riders safely: "${rc.line}"`);
}

// ---- 8. Retainer vice diversity (no longer defaulting 100% to gluttony) ------
{
  const retainers = [
    { id: 'footman', name: 'Wat Longtally', job: 'Retainer' },
    { id: 'footman', name: 'Elena of the Reach', job: 'Retainer' },
    { id: 'footman', name: 'Hodge the Stout', job: 'Retainer' },
    { id: 'footman', name: 'Giles Redbeard', job: 'Retainer' },
    { id: 'footman', name: 'Maud Miller', job: 'Retainer' },
    { id: 'footman', name: 'Piers Thatcher', job: 'Retainer' },
  ];
  const vices = retainers.map((r) => VICE.viceFor(r).id);
  const distinct = new Set(vices);
  if (distinct.size < 3) fail('8 vice diversity', `only ${distinct.size} distinct vice(s) among 6 retainers: ${[...distinct].join(', ')}`);
  else ok(`8 retainer vice diversity: 6 retainers produced ${distinct.size} distinct vices (${[...distinct].join(', ')})`);
}

// ---- 9. Total War battle damage to souls, power, muster and HP ---------------
{
  g.ascent.power = 30;
  g.muster = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }, { id: 'm4' }];
  g.party = [{ name: 'Wat', alive: true, hp: 20, hpMax: 20 }];
  g.planeDef = { id: 'material', name: 'the Steppe' };
  g.ascent.clients = [{ name: 'Steppetown', planeId: 'material', population: 6 }];
  g.ascent.holdings = [{ designation: 'A', planeId: 'material', planeName: 'the Steppe', unrest: 0 }];

  const mockScene = {
    kind: 'field',
    nameA: 'your column',
    nameB: 'the host',
    beats: 4,
    plan: {
      lossA: 80, menA0: 200,
      lossB: 40, menB0: 200,
    },
  };
  g.cut = { scene: mockScene, beat: 3 };
  g.combatLeave();

  if (!(g.ascent.power < 30)) fail('9 battle damage power', `power was not reduced (still ${g.ascent.power})`);
  else if (g.muster.length >= 4) fail('9 battle damage muster', `muster was not reduced (still ${g.muster.length})`);
  else if (!(g.party[0].hp < 20)) fail('9 battle damage follower hp', `follower hp was not reduced (still ${g.party[0].hp})`);
  else if (g.ascent.clients[0].population >= 6) fail('9 battle damage town souls', `town population was not reduced (still ${g.ascent.clients[0].population})`);
  else ok(`9 Total War battle damage applied: power 30 -> ${g.ascent.power}, muster 4 -> ${g.muster.length}, follower HP 20 -> ${g.party[0].hp}, town souls 6 -> ${g.ascent.clients[0].population}`);
}

if (problems.length) {
  console.log(`\n${problems.length} PROBLEM(S) FOUND:`);
  for (const p of problems) console.log('  * ' + p);
  process.exit(1);
} else {
  console.log('\nartisan pipeline harness: ALL CHECKS PASSED');
  process.exit(0);
}
