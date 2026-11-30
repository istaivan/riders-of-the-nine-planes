// tools/heirs_harness.mjs
// ============================================================================
// MARRIAGE, HEIRS AND SUCCESSION (v11.44, _out/graft_heirs_v1144.py).
//
// Proves, in a real game:
//   1. heirs.selfCheck();
//   2. a kept marriage brings its first heir at issue (4 marriage-seasons):
//      sixteen, blooded, commanding, named, on a horse of their own, in the
//      company; a second a year after; none while there is no marriage;
//   3. when the rider dies with an heir alive, the eldest takes up the house:
//      their name, the run still going, the generation counted, the title
//      register numbering the new holder, the house log saying so;
//   4. with no heir left, death is death (heirTakesUp declines);
//   5. the house page draws THE FAMILY.
//
//   node --import ./tools/register_hooks.mjs tools/heirs_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const HEIRS = await import('../live/src/heirs.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('heirs harness');
{
  const s = HEIRS.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 heirs.js self-check');
}

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11440;
g.newRun(MOUNTS[0], { seed: 11440 });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
g.refreshHouse();
const heirsNow = () => (g.party || []).concat(g.muster || []).filter((p) => p && p.heir);

// ---- 2. heirs come with a kept marriage -----------------------------------------------
{
  for (let i = 0; i < 6; i++) g.tickStores();
  const none = heirsNow().length;
  g.match = { houseId: 'h', houseName: 'the Ashgate Chapter', dowry: { parcels: 0, children: [], coin: 0 }, lift: 0, seasons: 0, issue: false, widowed: false, returned: false,
    spouse: HEIRS.spouseOf({ name: 'the Ashgate Chapter', power: 9 }, 5, g.riderSex) };
  for (let i = 0; i < 3; i++) g.tickStores();
  const before = heirsNow().length;
  g.tickStores();   // the 4th marriage-season: issue
  const first = heirsNow();
  for (let i = 0; i < 4; i++) g.tickStores();
  const second = heirsNow();
  const h = first[0];
  if (none) fail('2 unmarried', `${none} heir(s) without a marriage`);
  else if (before) fail('2 early', `${before} heir(s) before issue`);
  else if (first.length !== 1) fail('2 issue', `${first.length} heirs at issue`);
  else if (!h || h.age !== 16 || !h.promoted || (h.blooded | 0) < 8 || !h.name || !h.mount) fail('2 heir', `the heir is ${JSON.stringify(h && { name: h.name, age: h.age, mount: !!h.mount, blooded: h.blooded })}`);
  else if (second.length !== 2) fail('2 year', `${second.length} heirs a year after issue`);
  else ok(`2 issue brings ${h.name} (16, on ${h.mount.name}); a year on, ${second[1].name}`);
}

// ---- 3. the eldest takes up the house ----------------------------------------------------
{
  const eldest = HEIRS.eldestHeir(heirsNow());
  const fell = g.riderGiven();
  const gen0 = g.ascent.generation | 0;
  const key = g.ascent.titleKey;
  const holders0 = key ? g.ascent.titleRegister[key].length : 0;
  g.player.hp = 0;
  g.die({ name: 'a test lance' });
  const holders1 = key ? g.ascent.titleRegister[key].length : 0;
  const lastLog = (g.ascent.houseLog || []).slice(-1)[0];
  if (g.riderGiven() !== eldest.name) fail('3 name', `the rider is ${g.riderGiven()}, not ${eldest.name}`);
  else if (!(g.player.hp > 0) || g.state === 'dead' || g.state === 'initials') fail('3 run', `the run ended: state ${g.state}, hp ${g.player.hp}`);
  else if ((g.ascent.generation | 0) !== gen0 + 1) fail('3 gen', 'the generation was not counted');
  else if (key && holders1 !== holders0 + 1) fail('3 register', 'the title register has no new holder');
  else if (heirsNow().some((p) => p === eldest)) fail('3 company', 'the heir is still in the company as well as in the saddle');
  else ok(`3 ${fell} falls; ${g.riderGiven()} takes up the house (${lastLog ? lastLog.text : ''})`);
}

// ---- 4. no heir, no succession -------------------------------------------------------------
{
  for (const p of heirsNow()) p.alive = false;
  if (g.heirTakesUp(null)) fail('4 none', 'a dead heir took up the house');
  else ok('4 with no heir living, death is death');
}

// ---- 5. the house page draws THE FAMILY ------------------------------------------------------
{
  let threw = null;
  try { g.drawHousePage(); } catch (e) { threw = e; }
  if (threw) fail('5 page', 'drawHousePage threw: ' + threw.message);
  else ok('5 the house page draws with THE FAMILY');
}

// V1144_RELAY_CHECKS — exercise the failures found in the actual relay probe.
{
  const seed = 11440;
  const fresh = () => {
    dom.resetListeners();
    const x = new Game(dom.canvas); x.loop = () => {};
    x.newRun(MOUNTS[0], { seed });
    for (let i = 0; x.state === 'booting' && i < 400; i++) x.tickBoot();
    x.cutscene = null; x.heraldOffice = null; x.state = 'play';
    claimParcel(x.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
    x.refreshHouse();
    return x;
  };
  const roundTrip = (x) => {
    const data = JSON.parse(JSON.stringify(x.serializeRun()));
    dom.resetListeners();
    const y = new Game(dom.canvas); y.loop = () => {};
    if (!y.deserializeRun(data)) throw new Error('real save restore refused');
    return y;
  };
  const all = (x) => [...x.party, ...x.muster];
  let x = fresh();
  x.match = { houseId: 'h', houseName: 'Ashgate', seasons: 8, issue: true, heirsBorn: 0,
    dowry: { parcels: 0, children: [], coin: 0 }, spouse: { given: 'Aveline', sex: 'f', houseName: 'Ashgate' } };
  x.heirsArrive();
  const first = all(x).filter((p) => p.heir);
  // Exercise BOTH save paths: one heir beside the rider, one at the muster.
  x.party = x.party.filter((p) => p !== first[1]); x.muster.push(first[1]);
  first[0].hp -= 7;
  const expected = first.map((p) => ({ id: p.id, profile: HEIRS.snapshot(p), kit: JSON.stringify(p.kit), given: p.given }));
  const register = JSON.stringify(x.ascent.titleRegister);
  const log = JSON.stringify(x.ascent.houseLog);
  x = roundTrip(x);
  let mismatches = [];
  for (const e of expected) {
    const p = all(x).find((p) => p.id === e.id);
    if (!p || JSON.stringify(HEIRS.snapshot(p)) !== JSON.stringify(e.profile) || JSON.stringify(p.kit) !== e.kit || p.given !== e.given) mismatches.push(e.id);
  }
  if (mismatches.length || JSON.stringify(x.ascent.titleRegister) !== register || JSON.stringify(x.ascent.houseLog) !== log) fail('6 save', `family/stats/equipment/history changed: ${mismatches.join(', ')}`);
  else ok('6 party and muster heirs retain identity, wounded HP, combat stats, equipment and title history across a real save');

  const heir = HEIRS.eldestHeir(all(x));
  const gear = Object.values(heir.kit.worn).filter(Boolean).map((it) => it.uid);
  const oldGear = [...x.kit.pack, ...Object.values(x.kit.worn).filter(Boolean)].map((it) => it.uid);
  const oldMatch = JSON.stringify(x.match);
  x.player.hp = 0; x.die({ name: 'relay lance' });
  const actualGear = [...x.kit.pack, ...Object.values(x.kit.worn).filter(Boolean)].map((it) => it.uid);
  if (x.match || x.player.sex !== heir.sex || x.ascent.sex !== heir.sex || x.riderSex !== heir.sex || x.riderGiven() !== heir.given) fail('7 succession', 'parent marriage or identity survived onto child');
  else if (JSON.stringify(x.familyHistory[0].match) !== oldMatch || !gear.every((id) => actualGear.includes(id)) || !oldGear.every((id) => actualGear.includes(id)) || new Set(actualGear).size !== actualGear.length) fail('7 belongings', 'family record or real items lost/duplicated');
  else ok('7 succession keeps the heir identity and gear, archives the parent marriage and conserves every item');

  x = roundTrip(x);
  if (x.match || x.familyHistory.length !== 1 || x.riderGiven() !== heir.given || !(x.player.hp > 0)) fail('8 reload', 'succession did not survive save');
  else ok('8 successor and former rider survive a second save');
  const ids = new Set(all(x).map((p) => p.id));
  x.match = { houseId: 'h2', houseName: 'Second House', seasons: 4, issue: true, heirsBorn: 0 };
  x.heirsArrive();
  const next = all(x).filter((p) => p.heir && !ids.has(p.id));
  if (next.length !== 1) fail('9 next family', 'the new marriage reused a surviving heir id');
  else ok('9 the next family has unique heirs');

  x.cutscene = null; x.heraldOffice = null; x.state = 'play';
  x.dominionPage = 'lineage';
  pressKey('4');
  const rows = x.ledgerRows('lineage', 'family');
  let thrown = null;
  try { x.render(); } catch (err) { thrown = err; }
  if (x.ledgerState('lineage').tab !== 'family' || !rows.some((r) => r.name === heir.name) || !rows.some((r) => r.relation === 'Former rider') || thrown) fail('10 family UI', `key, rows or rendering failed: ${thrown}`);
  else ok('10 LINEAGE key 4 opens FAMILY with the actual rider, heirs and former rider');
  const before = HEIRS.ageOf(next[0], x.calendarDay);
  if (HEIRS.ageOf(next[0], x.calendarDay + 360) !== before + 1 || HEIRS.eldestHeir([{ ...next[0], hp: 0 }])) fail('11 age/death', 'age or zero-HP eligibility failed');
  else ok('11 age follows the 360-day calendar and a zero-HP heir cannot succeed');
}


console.log(problems.length ? `heirs: ${problems.length} problem(s)` : 'heirs: all ok');
process.exit(problems.length ? 1 : 0);
