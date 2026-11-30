// ============================================================================
// KEYS & CLASH HARNESS — v11.12
//
// 1. T vs t key separation on the March (game.js, screens.js, mobile.js):
//    - Lowercase 't' is dedicated strictly to town pressing and claiming.
//      - Foreign unsworn town: treats with house / presses town.
//      - Already sworn town: "already sworn to your house" (never "no tap-room").
//      - Client town: "already a client of your house" (never "no tap-room").
//      - Wilderness/road: "There is no hall here to press. Ride to a town ■." (never "no tap-room").
//    - Uppercase 'T' is dedicated strictly to the tap-room (tryTavern).
//      - Town with tavern: recruits / opens tap-room (never presses town).
//      - Town without tavern: "There is no tap-room here."
//      - Road: "There is no tap-room here."
//    - resolveDiplomacy(k): strictly lowercase 't' resolves town claim and press.
//    - mobile.js: FACE.tavern maps to 'T'.
// 2. Road clash on force ratio (caravans.js clash, ARMY_SIZE_SCHEME Phase 4):
//    - 6 against 12 and 6,000 against 12,000 both produce 33% odds.
//    - Ratio odds clamp between 10% and 90%.
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';

installDom();

const CARAVANS = await import('../live/src/caravans.js');
const MOBILE = await import('../live/src/mobile.js');
const SCREENS = await import('../live/src/screens.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

let passed = 0;
let failed = 0;

function ok(name, detail = '') {
  passed++;
  console.log(`  ok      ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, reason) {
  failed++;
  console.error(`  FAIL    ${name}: ${reason}`);
}

console.log('keys & clash harness (v11.12)');

// ----------------------------------------------------------------------------
// 1. Caravans clash ratio odds
// ----------------------------------------------------------------------------
{
  const problems = CARAVANS.selfCheck();
  if (problems.length) {
    fail('1 caravans.selfCheck', problems.join('; '));
  } else {
    ok('1 caravans.selfCheck passed with ratio check');
  }

  const cEqual = CARAVANS.clash(10, 10);
  const cEqualHuge = CARAVANS.clash(5000, 5000);
  if (cEqual.odds !== 50 || cEqualHuge.odds !== 50) {
    fail('1 ratio equality', `expected 50%, got ${cEqual.odds} / ${cEqualHuge.odds}`);
  } else {
    ok('1 equal forces yield 50% odds at small and large scale');
  }

  const c6_12 = CARAVANS.clash(6, 12);
  const c6k_12k = CARAVANS.clash(6000, 12000);
  if (c6_12.odds !== 33 || c6k_12k.odds !== 33) {
    fail('1 scale invariance', `expected 33%, got ${c6_12.odds} / ${c6k_12k.odds}`);
  } else {
    ok('1 scale invariance: 6 vs 12 and 6,000 vs 12,000 both yield 33% odds');
  }

  const cMin = CARAVANS.clash(0, 100);
  const cMax = CARAVANS.clash(100, 0);
  if (cMin.odds !== 10 || cMax.odds !== 90) {
    fail('1 clamp bounds', `expected 10/90, got ${cMin.odds} / ${cMax.odds}`);
  } else {
    ok('1 ratio clamping bounds held: 10% min, 90% max');
  }
}

// ----------------------------------------------------------------------------
// 2. Mobile and screens mappings
// ----------------------------------------------------------------------------
{
  if (MOBILE.FACE.tavern !== 'T') {
    fail('2 mobile FACE.tavern', `expected 'T', got ${MOBILE.FACE.tavern}`);
  } else {
    ok('2 mobile FACE.tavern is uppercase "T"');
  }

  const marchScreen = SCREENS.REF_PLATES.find((s) => s.id === 'march');
  if (!marchScreen) {
    fail('2 screens march', 'march help sheet not found');
  } else {
    const tRow = marchScreen.rows.find((r) => r[0] && r[0].startsWith('t '));
    const capTRow = marchScreen.rows.find((r) => r[0] && r[0].startsWith('T '));
    if (!tRow || !capTRow) {
      fail('2 screens rows', `expected distinct T and t rows in march help sheet, found t: ${!!tRow}, T: ${!!capTRow}`);
    } else {
      ok('2 screens.js has distinct help rows for "T at ■" (tap-room) and "t at ■" (press hall)');
    }
  }
}

// ----------------------------------------------------------------------------
// 3. T vs t key handling on the March in Game
// ----------------------------------------------------------------------------
function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey('r');
    else pressKey(' ');
  }
  return g;
}

function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id;
    g.march = null;
    g.enterMarch(true);
    const rivals = g.march.objects.filter(
      (o) => o.kind === 'city' && o.faction && g.lordOfFaction(o.faction) && !g.lordOfFaction(o.faction).isPlayer
    );
    if (rivals.length >= 2) {
      g.state = 'march';
      return rivals;
    }
  }
  return null;
}

{
  const g = boot(9683);
  const rivals = onMarch(g);
  const m = g.march;

  // A. Wilderness / open road test
  // Move rider to an open tile with no town
  let openX = 0, openY = 0;
  for (let y = 1; y < m.h - 1; y++) {
    for (let x = 1; x < m.w - 1; x++) {
      const obj = (m.objects || []).find((o) => o && o.x === x && o.y === y);
      if (!obj) { openX = x; openY = y; break; }
    }
    if (openX) break;
  }
  m.x = openX;
  m.y = openY;

  // Pressing lowercase 't' in the wilderness
  pressKey('t');
  const wildMsgT = g.marchMsg ? g.marchMsg.text : '';
  if (!wildMsgT.includes('There is no hall here to press')) {
    fail('3 wilderness t', `expected "There is no hall here to press...", got "${wildMsgT}"`);
  } else if (wildMsgT.includes('tap-room')) {
    fail('3 wilderness t interception', `lowercase t intercepted to tap-room message! "${wildMsgT}"`);
  } else {
    ok('3 lowercase t on wilderness reports "There is no hall here to press" and never mentions tap-room');
  }

  // Pressing uppercase 'T' in the wilderness
  pressKey('T');
  const wildMsgCapT = g.marchMsg ? g.marchMsg.text : '';
  if (!wildMsgCapT.includes('There is no tap-room here.')) {
    fail('3 wilderness T', `expected "There is no tap-room here.", got "${wildMsgCapT}"`);
  } else {
    ok('3 uppercase T on wilderness reports "There is no tap-room here."');
  }

  // B. Sworn town test (town already owned by player)
  // Create or set a town owned by 'you'
  const swornTown = m.objects.find((o) => o && (o.kind === 'city' || o.kind === 'town')) || m.objects[0];
  const origLiege = swornTown.liege;
  swornTown.liege = 'you';
  swornTown.tavern = { id: 'tav_test', name: 'Alwyn', job: 'Bard', cost: 1, join: 'With song.' };
  g.essence = 100;
  m.x = swornTown.x;
  m.y = swornTown.y;

  // Pressing lowercase 't' on sworn town
  pressKey('t');
  const swornMsgT = g.marchMsg ? g.marchMsg.text : '';
  if (!swornMsgT.includes('already sworn to your house')) {
    fail('3 sworn town t', `expected "already sworn to your house", got "${swornMsgT}"`);
  } else if (swornMsgT.includes('tap-room') || swornMsgT.includes('joins')) {
    fail('3 sworn town t recruitment', `lowercase t on sworn town recruited companion! "${swornMsgT}"`);
  } else {
    ok('3 lowercase t on sworn town reports "already sworn to your house" and does NOT enter tap-room');
  }

  // Pressing uppercase 'T' on sworn town with tavern -> recruits!
  pressKey('T');
  const swornMsgCapT = g.marchMsg ? g.marchMsg.text : '';
  if (!swornMsgCapT.includes('Alwyn the Bard joins')) {
    fail('3 sworn town T recruitment', `expected companion recruit message, got "${swornMsgCapT}"`);
  } else {
    ok('3 uppercase T on town with tavern recruits from the tap-room');
  }

  // C. Unowned town test with tavern
  const foreignTown = rivals[0];
  foreignTown.liege = 'other';
  foreignTown.tavern = { id: 'tav_for', name: 'Bran', job: 'Knight', cost: 1, join: 'For honour.' };
  m.x = foreignTown.x;
  m.y = foreignTown.y;

  // Pressing uppercase 'T' on foreign town with tavern -> recruits from tavern, DOES NOT press town!
  g.pendingDiplomacy = null;
  pressKey('T');
  const foreignMsgCapT = g.marchMsg ? g.marchMsg.text : '';
  if (!foreignMsgCapT.includes('Bran the Knight joins')) {
    fail('3 foreign town T', `expected companion recruit message from tap-room, got "${foreignMsgCapT}"`);
  } else if (g.pendingDiplomacy) {
    fail('3 foreign town T diplomacy leak', 'uppercase T unexpectedly triggered pendingDiplomacy!');
  } else {
    ok('3 uppercase T on foreign town enters tap-room and recruits without pressing the town');
  }

  // D. resolveDiplomacy uppercase T vs lowercase t
  const dummyEmptyTown = { name: 'EmptyHold', x: m.x, y: m.y, liege: 'nobody' };
  g.pendingDiplomacy = { city: dummyEmptyTown, empty: true };
  // Pressing uppercase 'T' leaves empty hall as it was
  g.resolveDiplomacy('T');
  if (dummyEmptyTown.liege === 'you') {
    fail('3 resolveDiplomacy T', 'uppercase T claimed empty hall in resolveDiplomacy!');
  } else {
    ok('3 uppercase T in resolveDiplomacy leaves hall without claiming');
  }

  // Pressing lowercase 't' in resolveDiplomacy claims hall
  g.pendingDiplomacy = { city: dummyEmptyTown, empty: true };
  g.resolveDiplomacy('t');
  if (dummyEmptyTown.liege !== 'you') {
    fail('3 resolveDiplomacy t', 'lowercase t failed to claim empty hall in resolveDiplomacy');
  } else {
    ok('3 lowercase t in resolveDiplomacy claims the empty hall');
  }
}

// ----------------------------------------------------------------------------
// Summary
// ----------------------------------------------------------------------------
if (failed > 0) {
  console.error(`\nKEYS & CLASH HARNESS: ${failed} FAILURES, ${passed} passed`);
  process.exit(1);
} else {
  console.log(`\nKEYS & CLASH HARNESS: ALL ${passed} TESTS PASSED`);
}
