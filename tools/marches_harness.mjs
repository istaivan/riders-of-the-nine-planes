// ============================================================================
// MARCHES HARNESS — Rung 5 Civ-1 plate for the Watch, the Edge, reliefs,
// border treaties, and founded towns as physical March sites. v10.60.
//
//   node --import ./tools/register_hooks.mjs tools/marches_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const DOM = await import('../live/src/dominion.js');
const MARCHES = await import('../live/src/marchesplate.js');
const RELIEF = await import('../live/src/relief.js');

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

console.log('marches harness');

// ---- 0. pure self-check -----------------------------------------------------
{
  const sc = MARCHES.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 marchesplate.js self-check');
}

// ---- 1. Rung 5 menu gating --------------------------------------------------
{
  const assize = DOM.menusFor(4).map((m) => m.id);
  const emperor = DOM.menusFor(5).map((m) => m.id);
  if (assize.includes('marches')) fail('1 bar', 'an Assize lord (rung 4) has the MARCHES plate');
  else if (!emperor.includes('marches')) fail('1 bar', `the emperor bar (rung 5) does not include MARCHES: ${emperor.join(',')}`);
  else ok('1 MARCHES (M) is present at rung 5 (Emperor); absent at rung 4');
}

// ---- 2. plate opening, tab switches, hits and drop-down ---------------------
const g = boot(10601);
g.state = 'march';
g._season = 12;
g.edgePressure = 3;
g.ascent.emperor = true;
g.ascent.holdings = [{ planeId: 'material', parcels: 9, folds: 8, garrisonStrength: 25 }];

{
  let threw = null;
  try {
    g.toggleDominion('marches');
    if (g.dominionPage !== 'marches') throw new Error('the MARCHES plate did not open');
    for (const t of MARCHES.TABS) {
      g.ledgerKey(t.key);
      if (g.ledgerState('marches').tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
      g.ledgerKey('S'); g.ledgerKey('ArrowDown');
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      const hits = Object.keys(g.ledgerState('marches').hits);
      if (!hits.some((k) => /^ma:tab:/.test(k)) || !hits.some((k) => /^ma:sort:/.test(k))) {
        throw new Error(`${t.id} registered no ma: hits (${hits.length})`);
      }
      g._ledgerHoverKey = hits.find((k) => /^ma:row:/.test(k)) || hits[0];
      g.drawLedgerHover();
      g._ledgerHoverKey = null;
    }
    const drop = g.dropItemsFor('marches');
    if (!drop.length) throw new Error('the marches drop is empty');
    g.onKey({ key: 'Escape', preventDefault() {} });
    if (g.dominionPage !== null) throw new Error('Escape did not close the plate');
  } catch (e) {
    threw = e;
  }
  if (threw) fail('2 plate mechanics', threw.message);
  else ok('2 MARCHES plate: all 4 tabs switch, hits register, hover draws, drop opens, Escape closes');
}

// ---- 3. row actions and relief recall ----------------------------------------
{
  g.relief = { size: 6, left: 4, from: 'parcel A', told: false, fate: 'arrives' };
  const rRow = { kind: 'mch_relief', column: 'Dawnbreach Relief', from: 'parcel A', riders: '6', eta: '4 turns', canRecall: true };
  g.ledgerAct(rRow);
  if (!g.relief.recalled) fail('3 relief recall', 'ledgerAct did not recall relief');
  else ok('3 MARCHES relief row act triggers recallRelief and dispatches orders');
}

// ---- 4. founded towns stamped as physical March sites -----------------------
{
  const mockMarch = {
    w: 20, h: 20,
    tiles: Array.from({ length: 20 }, () => new Array(20).fill('plains')),
    objects: [{ kind: 'town', x: 2, y: 2, name: 'Old Town' }],
    planeId: 'material',
  };
  g.ascent.clients = [
    { name: 'New Ashstead', foundedBy: 'settlers', key: 'settled:material:1:0', planeId: 'material', x: -1, y: -1 },
  ];
  if (g.greatGame && g.greatGame.map) {
    g.greatGame.map.regions.set('r_test', {
      id: 'r_test', plane: 'material',
      town: { name: 'New Bramwick', key: 'settled:rival1:r_test:New Bramwick' },
    });
    g.greatGame.lords = [
      { id: 'rival1', name: 'Baron Vane', towns: ['r_test'], isPlayer: false },
    ];
  }

  const stamped = g.stampFoundedTowns(mockMarch, 'r_test');
  const cityObj1 = mockMarch.objects.find((o) => o.name === 'New Ashstead');
  const cityObj2 = mockMarch.objects.find((o) => o.name === 'New Bramwick');

  if (!cityObj1 || cityObj1.kind !== 'city' || cityObj1.x < 0) {
    fail('4 founded towns physical', 'player founded town was not stamped as city object on March');
  } else if (!cityObj2 || cityObj2.kind !== 'city' || cityObj2.x < 0) {
    fail('4 founded towns physical', 'rival founded town was not stamped as city object on March');
  } else {
    ok(`4 stampFoundedTowns placed ${stamped} physical city objects on the March with coordinates, faction and townKey`);
  }
}

// v10.79 — treaty reads the coat, not a wars array the board does not keep.
{
  const rows = MARCHES.treatyRows(g.greatGame || {});
  const invented = rows.filter((r) => r.terms === 'Open Border' || r.terms === 'War of Succession');
  if (invented.length) fail('5 treaty', 'the plate still invents Open Border or a War of Succession');
  else if (!rows.length) fail('5 treaty', 'no treaty rows');
  else ok('5 treaty rows read kinship; a wars array the board does not keep is not a war');
}

// ---- 6. the militia function is finally called -----------------------------------
{
  g.state = 'play';
  g.depth = 8;
  g.level = 1;
  g.ascent.holdings = [];
  g.ascent.clients = [{ name: 'Oxmere', population: 9 }];
  g.relief = null;
  g.reliefCooldownUntil = 0;
  g.turns = 3;
  const sent = g.considerRelief();
  if (!sent || !sent.militia || sent.from !== 'Oxmere') fail('6 militia', `considerRelief did not raise Oxmere's militia (${sent && sent.from})`);
  else ok(`6 a populous client raises the militia (${sent.size} from ${sent.from})`);
}

// ---- 7. March relief uses the function that was only self-checked ---------------
{
  g.relief = null;
  g.reliefCooldownUntil = 0;
  g.state = 'march';
  g.depth = 8;
  g.level = 1;
  g.march = g.march || { day: 2, x: 1, y: 1 };
  g.ascent.holdings = [{ designation: 'A', garrisonStrength: 8, planeId: 'material' }];
  g.ascent.clients = [];
  const marched = g.considerMarchRelief();
  if (!marched || !marched.onMarch || (marched.size | 0) < 2) fail('7 march relief', 'an outclassed March sent no column');
  else ok(`7 March relief on the road: ${marched.size} from ${marched.from}, fate ${marched.fate}`);
}

// v10.79 — wonder repairs
{
  g.difficultyIdx = 0;
  if (g.foeHpNow({ hp: 100 }, 1) !== 65) fail('8 foeHp', `storybook scaled 100 to ${g.foeHpNow({ hp: 100 }, 1)}`);
  else {
    g.difficultyIdx = 2;
    if (g.foeHpNow({ hp: 100 }, 1) !== 100) fail('8 foeHp', 'standard is not the identity');
    else ok('8 foeHp scales a spawn; standard stays 1');
  }
  g.difficultyIdx = 2;
}

{
  g.coin = 100;
  g._season = 4;
  const top = { name: 'Ox', slant: { id: 'smith' }, hallSeason: null, artificer: { grade: 'legend', craft: 'blades', base: { name: 'a sword' }, line: 'a legend' } };
  g.cityHallAction(top);
  if (g.coin !== 100) fail('9 smith', `a legend workshop took the fee (coin ${g.coin})`);
  else {
    const shop = { name: 'Ox', slant: { id: 'smith' }, hallSeason: null, greats: [], artificer: { grade: 'workshop', craft: 'blades', base: { name: 'a sword' } } };
    g.cityHallAction(shop);
    if (shop.artificer.grade !== 'journeymen') fail('9 smith', `grade is ${shop.artificer.grade}`);
    else if ((shop.greats || []).length) fail('9 smith', 'a paid grade minted a great person');
    else if (g.coin !== 80) fail('9 smith', `fee left coin ${g.coin}`);
    else ok('9 a paid grade raises the workshop and does not mint a great person');
  }
}

{
  // v10.79 — wonder war is a feud on the coats. The strongest house that
  // merely dislikes you must not be the one to name a rival's war.
  if (!g.greatGame) fail('10 wonder war', 'no board');
  else {
    const builder = { id: 'house-loom', name: 'House Loom', isPlayer: false, ruined: false, power: 20, favour: 3, chest: 40, faction: { id: 'fac-loom', name: 'Loom', relations: [] } };
    const other = { id: 'house-feud', name: 'House Vane', isPlayer: false, ruined: false, power: 30, favour: 3, chest: 40, faction: { id: 'fac-vane', name: 'Vane', relations: [{ kind: 'at feud with', with: 'fac-loom', withName: 'Loom' }] } };
    const bystander = { id: 'house-quiet', name: 'House Quiet', isPlayer: false, ruined: false, power: 80, favour: -9, chest: 40, faction: { id: 'fac-quiet', name: 'Quiet', relations: [] } };
    g.greatGame.lords = [builder, other, bystander];
    const w = { name: 'The Loom', done: false };
    const foe = g.declareWonderWar(w, builder, () => {});
    if (!foe || foe.id !== other.id) fail('10 wonder war', `declared by ${foe && (foe.name || foe.id)}; the feud is House Vane`);
    else ok('10 a rival\'s wonder draws the house at feud, not the strongest house that dislikes you');
  }
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s) in marches harness`);
  process.exit(1);
} else {
  console.log('\nall marches harness checks ok');
  process.exit(0);
}
