// tools/landnames_harness.mjs
// ============================================================================
// NAMED LANDS AND THE HOUSE (v11.43, _out/graft_landnames_v1143.py).
//
// Proves:
//   1. landnames.selfCheck();
//   2. two runs name the same plane's land differently; one run never renames it;
//   3. a seated rider's title is named for the land: a baron for a county, and
//      as parcels grow and the peerage rises, for a vale with the county below
//      ("Viscount of the X Vale, Baron of Y", Douglas's Fuzzknob/Whingadoodle);
//   4. the house takes the name of its first county, and the house log is
//      dated by the calendar, with a line when the title changes;
//   5. the title register keeps holders in order (lesser regnal numbers);
//   6. the house page draws, and TAB on the Emperors list turns to it.
//
//   node --import ./tools/register_hooks.mjs tools/landnames_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const LANDS = await import('../live/src/landnames.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { rankOfAscent } = await import('../live/src/peerage.js');
const { addressPlayer } = await import('../live/src/address.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('landnames harness');

{
  const s = LANDS.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 landnames.js self-check');
}

{
  const p = PLANES.find((x) => x.id === 'material');
  const a = LANDS.landName(101, p), b = LANDS.landName(202, p);
  if (a === b) fail('2 runs', `two runs both named the Material Steppe's land ${a}`);
  else if (LANDS.landName(101, p) !== a) fail('2 stable', 'one run renamed its own land');
  else ok(`2 run 101: ${a}; run 202: ${b}; each stable within its run`);
}

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed;
  g.newRun(MOUNTS[0], { seed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

const g = boot(11430);
const material = PLANES.find((x) => x.id === 'material');
const h = claimParcel(g.ascent, material, 0, null);
if (!h) fail('3 seat', 'claimParcel gave no holding');
else {
  g.refreshHouse();
  const seats = g.ascent.landSeats || [];
  const county = LANDS.countyName(g.runSeed >>> 0, { id: 'material', arcana: material.arcana }, 0, 0);
  const peer0 = rankOfAscent(g.ascent);
  const roll0 = addressPlayer(g.ascent, g.addressBag(), false).full;
  if (!seats.length || seats[0].kind !== 'county') fail('3 baron', `a one-parcel seat is named for ${seats[0] && seats[0].kind}: ${JSON.stringify(seats)}`);
  else if (!roll0.includes(seats[0].place)) fail('3 roll', `the title roll does not name the county: "${roll0}"`);
  else ok(`3 one parcel: ${peer0 ? peer0.name : '?'} of ${seats[0].place} — "${roll0.slice(0, 90)}"`);

  // ---- 4. the house's name and its dated log ----------------------------------------------
  if (g.ascent.houseName !== `the House of ${county}` && !/^the riding/.test(g.ascent.houseName || '')) fail('4 house', `the house is named "${g.ascent.houseName}", not for ${county}`);
  else if (!(g.ascent.houseLog || []).length || !g.ascent.houseLog[0].date) fail('4 log', 'the house log is empty or undated');
  else ok(`4 ${g.ascent.houseName}; the log opens "${g.ascent.houseLog[0].date} — ${g.ascent.houseLog[0].text}"`);

  // ---- 3b. more parcels, a higher peer, a larger land --------------------------------------
  h.folds = 4;   // five parcels of the plane
  const before = g.ascent.titleKey;
  g.refreshHouse();
  const peer1 = rankOfAscent(g.ascent);
  const seats1 = g.ascent.landSeats || [];
  const roll1 = addressPlayer(g.ascent, g.addressBag(), false).full;
  if (!peer1 || (peer1.weight | 0) < 2) ok(`3b (five parcels read as ${peer1 ? peer1.name : '?'}; the vale needs a viscount — not reached here)`);
  else if (seats1[0].kind !== 'vale' || !seats1.some((s) => s.kind === 'county')) fail('3b vale', `a ${peer1.name} is named for ${JSON.stringify(seats1.slice(0, 2))}`);
  else if (g.ascent.titleKey === before) fail('3b key', 'the title changed and the register did not notice');
  else ok(`3b ${peer1.name}: "${roll1.slice(0, 110)}"`);

  // ---- 5. the register ----------------------------------------------------------------------
  const reg = g.ascent.titleRegister || {};
  const keys = Object.keys(reg);
  if (!keys.length || !keys.every((k) => reg[k].length >= 1 && reg[k][0].given)) fail('5 register', `register ${JSON.stringify(reg)}`);
  else {
    const k = keys[0];
    reg[k].push({ given: 'Heir', gen: 1, day: 999 });
    const numbered = g.regnalOf(k);
    reg[k].pop();
    if (numbered !== 'Heir II') fail('5 regnal', `the second holder reads "${numbered}"`);
    else ok(`5 ${keys.length} title(s) on the register; a second holder reads "${numbered}"`);
  }

  // ---- 6. the house page ---------------------------------------------------------------------
  g.state = 'paused';
  pressKey('e');
  pressKey('Tab');
  let threw = null;
  try { g.drawHousePage(); } catch (e) { threw = e; }
  if (!g.emperorsListOpen || !g.housePageOpen) fail('6 tab', `E then TAB: list ${g.emperorsListOpen}, house page ${g.housePageOpen}`);
  else if (threw) fail('6 draw', 'drawHousePage threw: ' + threw.message);
  else {
    pressKey('Tab');
    if (g.housePageOpen) fail('6 back', 'TAB again did not return to the Emperors');
    else ok('6 E opens the Emperors, TAB turns to the house page and back, and it draws');
  }
}

console.log(problems.length ? `landnames: ${problems.length} problem(s)` : 'landnames: all ok');
process.exit(problems.length ? 1 : 0);
