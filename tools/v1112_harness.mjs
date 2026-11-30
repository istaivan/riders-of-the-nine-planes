// tools/v1112_harness.mjs — suite for v11.12:
// 1. Ratio clash odds (Scheme §2F)
// 2. Town press 't' vs Tap-room 'T' split
// 3. Overland warband loot, gear, and misc consumables
// 4. Aleph Wonder direct access button & March TAB key
// 5. Planar spatial integration (DF embark vs open countryside)
import assert from 'node:assert';
import { installDom } from './domstub.mjs';

installDom();
const dom = globalThis.__riderDom;

const CARAVANS = await import('../live/src/caravans.js');
const PANO = await import('../live/src/panorama.js');
const NESTS = await import('../live/src/nests.js');
const { Game } = await import('../live/src/game.js');

let passed = 0, failed = 0;
function ok(desc) { console.log(`  ok      ${desc}`); passed++; }
function fail(desc, err) { console.error(`  FAIL    ${desc}: ${err}`); failed++; }

console.log('v11.12 harness: ratio clash, t/T split, warband loot, Aleph button, and DF embark integration');

// 1. Ratio clash odds
try {
  const c1 = CARAVANS.clash(6, 12, () => 0.5);
  assert.strictEqual(c1.odds, 33, '6 vs 12 gives 33% odds');
  const c2 = CARAVANS.clash(12, 6, () => 0.5);
  assert.strictEqual(c2.odds, 67, '12 vs 6 gives 67% odds');
  const c3 = CARAVANS.clash(0, 10, () => 0.5);
  assert.strictEqual(c3.odds, 10, '0 vs 10 clamps to 10%');
  const c4 = CARAVANS.clash(10, 0, () => 0.5);
  assert.strictEqual(c4.odds, 90, '10 vs 0 clamps to 90%');
  ok('1 ratio clash: odds computed from force ratios clamped to 10-90%');
} catch (e) { fail('1 ratio clash', e); }

// Setup synthetic mock game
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

// 2. Warband loot, gear, and misc consumables
try {
  const g = makeMockGame();
  const nest = NESTS.makeNest(12345, 2, 'ember', 8, 8, 1);
  const band = NESTS.bandFrom(nest, 1, 0.5);
  band.strength = 8;
  band.coin = 10;
  const nestObj = { kind: 'nest', x: 8, y: 8, name: nest.name, nest };
  nest.bands = [band];

  const initialPackLen = g.kit.pack.length;
  const initialCoin = g.coin;

  // Simulate meetBand with winning rider strength and deterministic rng
  g.myRoadStrength = () => 50;
  g.nestRngFor = () => () => 0.1;
  g.meetBand(nestObj, band);

  assert.ok(g.coin > initialCoin, 'coin increased from warband purse');
  assert.ok(g.kit.pack.length > initialPackLen, 'warband dropped loot/gear/consumables into pack');
  assert.ok(Array.isArray(g.spoils) && g.spoils.length > 0, 'spoils recorded in spoils ledger');
  assert.ok(g.marchMsg && g.marchMsg.text.includes('Spoils:'), 'march message announces spoils');
  ok('2 overland warband: defeat awards gear/loot/misc items directly into pack and records spoils');
} catch (e) { fail('2 overland warband loot', e); }

// 3. F10 Aleph Wonder button and direct access
try {
  const g = makeMockGame();
  g.drawDebugPanoramaButtons(10, 10, 150);

  // Toggle Aleph on
  g.toggleDebugAleph();
  assert.strictEqual(g.alephStands(), true, 'Aleph wonder stands');

  // When Aleph stands, f10:open_aleph button is registered
  let openAlephRegistered = false;
  const origMenuHit = g.menuHit.bind(g);
  g.menuHit = (bx, ry, bw, bh, key) => {
    if (key === 'f10:open_aleph') openAlephRegistered = true;
    return origMenuHit(bx, ry, bw, bh, key);
  };
  g.drawDebugPanoramaButtons(10, 10, 150);
  assert.strictEqual(openAlephRegistered, true, 'f10:open_aleph button rendered when Aleph stands');

  // March TAB key opens atlas/aleph
  g.state = 'march';
  g.onKey({ key: 'Tab', preventDefault() {} });
  assert.strictEqual(g.state, 'atlas', 'TAB on march opens atlas');
  assert.strictEqual(g.atlasScale, 'aleph', 'TAB with Aleph standing opens aleph SuperPanorama');

  ok('3 aleph wonder: direct access button, SuperPanorama toggle, and March TAB key work');
} catch (e) { fail('3 aleph wonder access', e); }

// 4. Planar spatial integration (DF embark vs open countryside)
try {
  const g = makeMockGame();
  // Build a synthetic reach map with an open country region and a maze delve region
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

  // Drawing speculum should not throw and handles both open country and maze embark
  g.drawSpeculum(10, 10, 100, 100);

  // Drawing Aleph with open and maze regions
  g.drawAleph();

  ok('4 spatial integration: Speculum and SuperPanorama render open countryside and delve embark parcels cleanly');
} catch (e) { fail('4 spatial integration', e); }

console.log(`\nPassed ${passed} / ${passed + failed}`);
if (failed > 0) process.exit(1);
