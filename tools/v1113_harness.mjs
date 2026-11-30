// tools/v1113_harness.mjs — Comprehensive test suite for v11.13:
// 1. DF Embark Scheme on Reach & Planes: countryOf() distinction
// 2. DF Embark Bastion spatial integration in drawSpeculum, drawAleph, and drawLatticeMap
// 3. Unmissable Aleph SuperPanorama banners & menuHit routing
// 4. Delve trade caravans between towns and subterranean embark bastions
// 5. Guaranteed overland warband spoils (gear + consumables + loot) in meetBand
// 6. Tab & 'A' key navigation between March/Play, Atlas, and Aleph SuperPanorama
import assert from 'node:assert';
import { installDom } from './domstub.mjs';

installDom();
const dom = globalThis.__riderDom;

const COUNTRY = await import('../live/src/country.js');
const CARAVANS = await import('../live/src/caravans.js');
const PANO = await import('../live/src/panorama.js');
const NESTS = await import('../live/src/nests.js');
const { Game } = await import('../live/src/game.js');

let passed = 0, failed = 0;
function ok(desc) { console.log(`  ok      ${desc}`); passed++; }
function fail(desc, err) { console.error(`  FAIL    ${desc}: ${err}`); failed++; }

console.log('v11.13 harness: DF Embark integration, delve caravans, Aleph banners, warband spoils');

function makeMockGame() {
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = 42;
  g.depth = 1;
  g.coin = 50;
  g.score = 0;
  g.kit = { pack: [], worn: {} };
  g.player = { hp: 30, hpMax: 30, x: 5, y: 5, momentum: 0 };
  g.ascent = { houseName: 'House Test', holdings: [] };
  g.wonders = [];
  g.specula = {};
  g.march = {
    w: 20, h: 20, x: 5, y: 5, day: 1, move: 10, moveMax: 10,
    tiles: Array.from({ length: 20 }, () => Array.from({ length: 20 }, () => 'plains')),
    objects: [],
  };
  g.state = 'march';
  g._debugElevation = 1;
  return g;
}

// 1. DF Embark Scheme on Reach: countryOf() distinction
try {
  const regions = new Map();
  regions.set('reach:0,0', { id: 'reach:0,0', realm: 'reach', rx: 0, ry: 0, crossings: [] });
  regions.set('reach:1,0', {
    id: 'reach:1,0', realm: 'reach', rx: 1, ry: 0,
    crossings: [{ kind: 'descent', targetPlane: 'ember' }],
  });
  regions.set('ember:0,0', { id: 'ember:0,0', realm: 'ember', rx: 0, ry: 0, country: 'open' });
  regions.set('ember:0,1', { id: 'ember:0,1', realm: 'ember', rx: 0, ry: 1, country: 'maze' });
  const map = { regions };

  assert.strictEqual(COUNTRY.countryOf(map, 'reach:0,0'), 'open', 'Reach without descent is open countryside');
  assert.strictEqual(COUNTRY.countryOf(map, 'reach:1,0'), 'maze', 'Reach with subterranean descent is delve embark bastion (maze)');
  assert.strictEqual(COUNTRY.countryOf(map, 'ember:0,0'), 'open', 'Ember open region retains open');
  assert.strictEqual(COUNTRY.countryOf(map, 'ember:0,1'), 'maze', 'Ember maze region retains maze');

  ok('1 DF embark scheme: Reach countryOf distinguishes open countryside from delve embark bastions');
} catch (e) { fail('1 DF embark scheme', e); }

// 2. DF Embark Bastion spatial rendering in drawSpeculum and drawAleph
try {
  const g = makeMockGame();
  g.toggleDebugAleph(); // Aleph wonder stands
  const regions = new Map();
  regions.set('ember:0,0', {
    id: 'ember:0,0', realm: 'ember', rx: 0, ry: 0, biome: 'ashflat',
    country: 'open', town: { name: 'Ashford', key: 'ember:0,0#town' },
  });
  regions.set('ember:1,0', {
    id: 'ember:1,0', realm: 'ember', rx: 1, ry: 0, biome: 'ashflat',
    country: 'maze', town: null,
  });
  g.reach = { regions };
  g.regionId = 'ember:0,0';
  g.planeDef = { id: 'ember', name: 'The Ember Wastes', arcana: 'ember' };
  PANO.grant(g.specula, 'ember');

  // Spy on fillText to verify DF embark markers are rendered
  const texts = [];
  const origFillText = g.ctx.fillText.bind(g.ctx);
  g.ctx.fillText = function (text, x, y) {
    texts.push(String(text));
    return origFillText(text, x, y);
  };

  g.drawSpeculum(10, 10, 120, 120);
  assert.ok(texts.some((t) => t.includes('\u26ca')), 'drawSpeculum renders delve embark bastion marker ⛊');
  assert.ok(texts.some((t) => t.includes('\u25a0')), 'drawSpeculum renders open countryside marker ■');
  assert.ok(texts.some((t) => t.includes('ALEPH SUPERPANORAMA')), 'drawSpeculum includes unmissable Aleph banner button');

  // Aleph SuperPanorama rendering
  texts.length = 0;
  g.drawAleph();
  assert.ok(texts.some((t) => t.includes('RETURN TO PLANAR LATTICE')), 'drawAleph renders return banner button');

  g.ctx.fillText = origFillText;
  ok('2 DF embark spatial rendering: drawSpeculum and drawAleph render DF embark markers and banners');
} catch (e) { fail('2 DF embark spatial rendering', e); }

// 3. MenuHit routing for Aleph SuperPanorama banners
try {
  const g = makeMockGame();
  g.state = 'march';
  g.atlasScale = 'lattice';

  // Test toggle:atlas_aleph
  g.menuHit(10, 10, 100, 20, 'toggle:atlas_aleph');
  g.onPointerDown({ clientX: 20, clientY: 15, pointerId: 1, preventDefault() {} });
  assert.strictEqual(g.state, 'atlas', 'toggle:atlas_aleph switches state to atlas');
  assert.strictEqual(g.atlasScale, 'aleph', 'toggle:atlas_aleph switches scale to aleph');

  // Test toggle:aleph_lattice
  g.menuHit(10, 10, 100, 20, 'toggle:aleph_lattice');
  g.onPointerDown({ clientX: 20, clientY: 15, pointerId: 1, preventDefault() {} });
  assert.strictEqual(g.atlasScale, 'lattice', 'toggle:aleph_lattice switches scale to lattice');

  // Test open:aleph_wonder
  g.state = 'play';
  g.menuHit(10, 10, 100, 20, 'open:aleph_wonder');
  g.onPointerDown({ clientX: 20, clientY: 15, pointerId: 1, preventDefault() {} });
  assert.strictEqual(g.state, 'atlas', 'open:aleph_wonder switches state to atlas');
  assert.strictEqual(g.atlasScale, 'aleph', 'open:aleph_wonder switches scale to aleph');

  ok('3 Aleph menuHit routing: toggle:atlas_aleph, toggle:aleph_lattice, and open:aleph_wonder route correctly');
} catch (e) { fail('3 Aleph menuHit routing', e); }

// 4. Delve trade caravans between towns and subterranean embark bastions
try {
  const g = makeMockGame();
  g.greatGame = { houses: [] };
  const m = g.march;
  m.objects = [
    { kind: 'city', name: 'High Town', x: 2, y: 2, faction: { id: 'f_test', name: 'House Test' }, liege: 'baron' },
    { kind: 'descent', name: 'Subterranean Shaft', x: 10, y: 10 },
  ];
  g.lordOfFaction = () => ({ id: 'lord_test', name: 'Lord Test', power: 5, isPlayer: false });
  g.liveryOf = () => '#a02020';
  g.activeWork = () => null;
  g.caravansHere = () => [];

  // Run spawnCaravans deterministically
  g.caravanRng = () => {
    let call = 0;
    const seq = [0.1, 0.2, 0.0, 0.0, 0.0]; // bypass > 0.6 check and toEmbark < 0.40 check
    return () => seq[call++ % seq.length];
  };

  g.caravans = [];
  g.spawnCaravans();
  assert.ok(g.caravans.length > 0, 'caravan spawned');
  const cv = g.caravans[0];
  assert.strictEqual(cv.purpose, 'delve_trade', 'caravan connects delve embark with delve_trade purpose');
  assert.ok(cv.to.name.includes('Embark') || cv.from.name.includes('Embark'), 'caravan destination or source is embark bastion');

  const desc = g.describeCaravan(cv);
  assert.ok(desc.brief.includes('deep provisions and ore'), 'describeCaravan identifies delve trade provisions');

  ok('4 delve caravans: trade caravans spawn connecting towns and delve embark bastions');
} catch (e) { fail('4 delve caravans', e); }

// 5. Guaranteed overland warband spoils in meetBand
try {
  const g = makeMockGame();
  const nest = NESTS.makeNest(54321, 2, 'ember', 8, 8, 1);
  const band = NESTS.bandFrom(nest, 1, 0.5);
  band.strength = 8;
  band.coin = 15;
  const nestObj = { kind: 'nest', x: 8, y: 8, name: nest.name, nest };
  nest.bands = [band];

  g.myRoadStrength = () => 40;
  g.nestRngFor = () => () => 0.05;

  const packBefore = g.kit.pack.length;
  const coinBefore = g.coin;
  g.meetBand(nestObj, band);

  const packAfter = g.kit.pack.length;
  assert.ok(g.coin > coinBefore, 'coin increased from warband purse');
  assert.ok(packAfter > packBefore, 'beaten warband drops guaranteed loot/gear/consumables into pack');
  assert.ok(Array.isArray(g.spoils) && g.spoils.length > 0, 'spoils recorded in spoils ledger');
  assert.ok(g.marchMsg && g.marchMsg.text.includes('Spoils:'), 'march message announces spoils');

  ok('5 warband spoils: defeat guarantees gear, consumables, and loot into rider pack');
} catch (e) { fail('5 warband spoils', e); }

// 6. Navigation keys: Tab & 'A'
try {
  const g = makeMockGame();
  g.toggleDebugAleph();
  assert.strictEqual(g.alephStands(), true, 'Aleph wonder active');

  // In 'play' state, Tab opens Aleph SuperPanorama
  g.state = 'play';
  g.onKey({ key: 'Tab', preventDefault() {} });
  assert.strictEqual(g.state, 'atlas', 'Tab in play opens atlas');
  assert.strictEqual(g.atlasScale, 'aleph', 'Tab in play opens aleph scale');

  // In 'atlas' state, 'A' key toggles between aleph and lattice
  g.onKey({ key: 'a', preventDefault() {} });
  assert.strictEqual(g.atlasScale, 'lattice', 'pressing A on aleph toggles to lattice');
  g.onKey({ key: 'a', preventDefault() {} });
  assert.strictEqual(g.atlasScale, 'aleph', 'pressing A on lattice toggles back to aleph');

  ok('6 navigation keys: Tab and A toggle smoothly between play/march and Aleph SuperPanorama');
} catch (e) { fail('6 navigation keys', e); }

// 7. Retainer soldier up-accrual on movement
try {
  const g = makeMockGame();
  const c = { id: 'c_test_sergeant', name: 'Sergeant Test', job: 'Shield-Sergeant', alive: true };
  g.party = [c];
  g.muster = [];

  // Before accrual, squad count is 0
  const squad0 = g.muster.filter((m) => m && m.squadOf === c.id);
  assert.strictEqual(squad0.length, 0, 'squad initially 0');

  // Drive 10 steps of tickRetainerSoldierAccrual
  for (let s = 0; s < 10; s++) g.tickRetainerSoldierAccrual();

  const squadAfter = g.muster.filter((m) => m && m.squadOf === c.id);
  assert.ok(squadAfter.length > 0, 'ordinary soldiers accrued under retainer');
  assert.strictEqual(squadAfter[0].squadOf, c.id, 'musterman points to commander squadOf');
  assert.strictEqual(squadAfter[0].alive, true, 'accrued soldier is alive');

  ok(`7 retainer up-accrual: lone retainer attracts ${squadAfter.length} ordinary soldiers across movement steps`);
} catch (e) { fail('7 retainer up-accrual', e); }

// 8. F10 debugTestGrants supplies initial squad under retainers
try {
  const g = makeMockGame();
  g.party = [];
  g.muster = [];
  g.debugTestGrants({ step: 1, grants: { retainers: 1, packGear: 0, packUtility: 0 } });

  assert.strictEqual(g.party.length, 1, 'one retainer enlisted');
  const ret = g.party[0];
  const sq = g.muster.filter((m) => m && m.squadOf === ret.id);
  assert.ok(sq.length >= 3, `retainer immediately granted initial squad (got ${sq.length} men)`);

  ok(`8 F10 test grants: granted retainer immediately commands an initial squad of ${sq.length} ordinary soldiers`);
} catch (e) { fail('8 F10 test grants', e); }

// 9. Rival lords & sworn lords up-accrual
try {
  const g = makeMockGame();
  const vassal = { id: 'v_rival', lances: 1, vassals: [] };
  g.greatGame = { lords: [{ id: 'rival_lord', vassals: [vassal] }] };
  const sworn = { id: 'sworn_1', escort: 1 };
  g.ascent.swornLords = [sworn];

  for (let s = 0; s < 15; s++) g.tickRetainerSoldierAccrual();

  assert.ok(vassal.lances > 1, `rival vassal lances accrued from 1 to ${vassal.lances}`);
  assert.ok(sworn.escort > 1, `sworn lord escort accrued from 1 to ${sworn.escort}`);

  ok(`9 all factions up-accrual: rival vassals (${vassal.lances} lances) and sworn lords (${sworn.escort} escort) accrue troop headcount`);
} catch (e) { fail('9 all factions up-accrual', e); }

// 10. Cutaway ranks and unit card headcount
try {
  const CUT = await import('../live/src/cutaway.js');
  const BF = await import('../live/src/battlefield.js');

  const c = { id: 'c_lead', name: 'Captain Lead', job: 'Shield-Sergeant', alive: true };
  const squad = [
    { id: 'm1', name: 'Footman 1', alive: true, squadOf: 'c_lead' },
    { id: 'm2', name: 'Footman 2', alive: true, squadOf: 'c_lead' },
    { id: 'm3', name: 'Footman 3', alive: true, squadOf: 'c_lead' },
  ];
  const party = [c];
  const muster = squad;
  const foes = [{ name: 'Bandit Chief', hp: 18, strength: 2, raider: true }];

  const rank = CUT.yourRank(party, muster, null);
  const leadFig = rank.find((f) => f.name === 'Captain Lead');
  assert.ok(leadFig, 'Captain Lead in rank');
  assert.strictEqual(leadFig.men, 4, 'headcount reflects commander + 3 squad soldiers (4 men)');

  const sc = CUT.columnScene(party, muster, foes, null);
  const bf = BF.makeField(sc, 12345);
  const cards = BF.unitCards(bf);
  const leadCard = cards.left.find((cd) => cd.name === 'Captain Lead');
  assert.ok(leadCard, 'leadCard found');
  assert.strictEqual(leadCard.men, 4, 'unit card shows 4 men');
  assert.ok(leadCard.text.includes('4'), `unit card text includes headcount 4: "${leadCard.text}"`);

  ok(`10 Total War unit cards: commander with squad displays ${leadCard.men} men on battlefield unit card`);
} catch (e) { fail('10 Total War unit cards', e); }

console.log(`\nPassed ${passed} / ${passed + failed}`);
if (failed > 0) process.exit(1);

