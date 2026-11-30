// ============================================================================
// CENSUS HARNESS — THE TOWNS GROW, AND THE PLANE GATES THEM. v8.50.
//
//   node --import ./tools/register_hooks.mjs tools/census_harness.mjs [--seasons N] [--seed S]
//
// Douglas, 2026-09-20: *"holding many parcels and sometimes an entire plane of
// existence, and what it means to hold parcels on the roguelike planes with
// towns actually growing in size over time and all that this implies."*
//
// demesne.js's self-check proves the arithmetic on paper. This proves it in the
// GAME: a seated rider's places are counted the first season and grow a soul at
// a time through the hearth; a tier crossed is entered in the census and said;
// a place at the top of a tier WAITS for the plane around it (a burgh wants a
// third, a city the whole) and says so on the TOWNS tab; the DEMESNE plate
// opens at the house with every tab, sort, row, hover and drop; the census
// rides the save; and a March town on a plane you hold grows faster.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { detectRung, RUNG, parcelsOfHolding } = await import('../live/src/ascent.js');
const { menusFor, populationOf } = await import('../live/src/dominion.js');
const { townPopulation } = await import('../live/src/town.js');
const DEMESNE = await import('../live/src/demesne.js');

const args = process.argv.slice(2);
const argN = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const SEASONS = argN('--seasons', 30);
const SEED = argN('--seed', 8850);

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  return g;
}
function startRun(g) {
  g.newRun(MOUNTS[0]);
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}
function season(g, s) {
  g._season = s;
  g.turns = (g.turns | 0) + 40;
  g.payday();
  g.tickStores();
  g.sinewsSeason();
  if (g.greatGame && typeof g.greatGame.step === 'function') { try { g.greatGame.step(g.ascent, g); } catch (_) { /* greatgame_harness owns the board's step */ } }
  try { g.campaignSeason(); } catch (e) { throw new Error(`campaignSeason: ${e.message}`); }
  g.noteRung();
}

console.log(`census harness — seed ${SEED}, ${SEASONS} seasons`);

// ---- 0. the module -----------------------------------------------------------
{
  const sc = DEMESNE.selfCheck();
  if (sc.length) fail('module', 'demesne.js self-check: ' + sc.join('; '));
  else ok('demesne.js self-check clean (tiers, gates, hearth, census, frontier, columns, hover)');
  if (!menusFor(3).some((m) => m.id === 'demesne')) fail('bar', 'the housed bar has no DEMESNE');
  else if (menusFor(2).some((m) => m.id === 'demesne')) fail('bar', 'DEMESNE arrived at the seat; it is the house\'s plate');
  else ok('the bar carries DEMESNE (E) from the house, not before');
}

// ---- 1. a seated rider's places are counted, then grow ----------------------
const g = boot(SEED);
startRun(g);
g.coin = 200;
const seat = g.grantParcel('the harness\'s patron');
g.noteRung();
if (!seat) { fail('grant', 'no seat'); process.exit(1); }
const derived = populationOf(seat);
if (seat.pop != null) fail('seed', 'a fresh parcel already carries a count before its first season');
season(g, 1);
if (seat.pop == null) fail('seed', 'the first season did not count the seat');
else if (Math.abs((seat.pop | 0) - derived) > 1) fail('seed', `the first count (${seat.pop}) is not the old derivation (${derived}) give or take the season`);
else ok(`the seat is counted at ${seat.pop} souls (the old derivation gave ${derived}); hearth ${seat.hearth}; last season: ${(seat.lastWhy || []).join('; ')}`);

// ---- 2. the seasons: souls, tiers, the census ------------------------------
let tierUps = 0, grewLines = 0;
const pops = [seat.pop | 0];
for (let s = 2; s <= SEASONS; s++) {
  let threw = null;
  try { season(g, s); } catch (e) { threw = e; }
  if (threw) { fail(`season-${s}`, threw.message + '\n' + threw.stack); break; }
  pops.push(seat.pop | 0);
  // a second and third parcel, so the house arrives and the plate is real
  if (s === 3 || s === 6) { g.grantParcel('the harness\'s patron'); g.noteRung(); }
}
const census = g.census || [];
tierUps = census.filter((e) => e.kind === 'tier' && e.up).length;
grewLines = census.filter((e) => e.kind === 'grew').length;
if (!census.length) fail('census', 'no census after the seasons');
else ok(`the census holds ${census.length} line(s): ${grewLines} of growth, ${tierUps} tier(s) crossed — "${census[census.length - 1].line}"`);
if (!(pops[pops.length - 1] > pops[0])) fail('growth', `the seat did not grow in ${SEASONS} seasons (${pops[0]} → ${pops[pops.length - 1]})`);
else ok(`the seat grew ${pops[0]} → ${pops[pops.length - 1]} souls over ${SEASONS} seasons (${DEMESNE.tierOf(pops[pops.length - 1]).name})`);
if (!tierUps) fail('tier', 'no tier was crossed in ' + SEASONS + ' seasons');

// ---- 3. the plate at the house ----------------------------------------------
const rung = detectRung(g.ascent, g.party, g.recruited);
if (rung < RUNG.housed) fail('housed', `three parcels did not house the rider (rung ${rung})`);
else {
  let threw = null;
  try {
    g.toggleDominion('demesne');
    if (g.dominionPage !== 'demesne') throw new Error('the DEMESNE plate did not open at the house');
    for (const t of DEMESNE.TABS) {
      g.ledgerKey(t.key);
      if (g.ledgerState('demesne').tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
      g.ledgerKey('S'); g.ledgerKey('S'); g.ledgerKey('ArrowDown'); g.ledgerKey('ArrowUp');
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage(); g.drawLedgerHover();
      const hits = Object.keys(g.ledgerState('demesne').hits);
      if (!hits.some((k) => /^dm:tab:/.test(k)) || !hits.some((k) => /^dm:sort:/.test(k))) throw new Error(`${t.id} registered no dm: tab or header hits (${hits.length})`);
      const rows = g.ledgerRows('demesne', t.id);
      if (t.id !== 'frontier' && !rows.length) throw new Error(`the ${t.id} tab has no rows`);
      const row = hits.find((k) => /^dm:row:/.test(k));
      g._ledgerHoverKey = row || hits[0]; g.drawLedgerHover(); g._ledgerHoverKey = null;
      if (rows.length && !DEMESNE.hoverFor(rows[0]).length) throw new Error(`no hover for a ${rows[0].kind} row`);
    }
    g.ledgerKey('Tab');
    const L = g.ledgerState('demesne');
    const first = Object.keys(L.hits).find((k) => /:sort:/.test(k));
    L.hits[first].act(); const s1 = Object.assign({}, L.sort[L.tab]); L.hits[first].act(); const s2 = L.sort[L.tab];
    if (!s1 || !s2 || s1.key !== s2.key || s1.dir === s2.dir) throw new Error('a header did not sort then flip');
    const rowKey = Object.keys(L.hits).find((k) => /^dm:row:/.test(k));
    if (rowKey) g.onKey({ key: rowKey, preventDefault() {} });
    g.dominionPage = 'demesne';
    g.dropOpen = { id: 'demesne' }; g.beginMenuHits(); g.drawDominionBar();
    const items = g.dropItemsFor('demesne');
    if (!items.length || !items.some((it) => /DEMESNE|PLANES|TOWNS|CENSUS|FRONTIER|SOULS/.test(it.label))) throw new Error('the DEMESNE drop is empty or nameless');
    g.dropOpen = null;
    g.onKey({ key: 'Escape', preventDefault() {} });
    if (g.dominionPage) throw new Error('Escape did not close the plate');
  } catch (e) { threw = e; }
  if (threw) fail('plate', threw.message + '\n' + threw.stack);
  else ok('the DEMESNE plate opens at the house, draws PLANES · TOWNS · CENSUS · FRONTIER, sorts and flips, walks rows, hovers, takes a row click, drops, and closes');
}

// ---- 4. what the plate reads agrees with the ground ------------------------
{
  const D = g.demesneData();
  const planes = new Set(g.ascent.holdings.map((h) => h.planeId)).size;
  if (D.planes.length !== planes) fail('planes', `the PLANES tab lists ${D.planes.length} of ${planes} planes`);
  else ok(`the PLANES tab lists ${D.planes.length} plane(s): ${D.planes.map((p) => `${p.name} ${p.shareWord}, tithe ${p.tithe}, ${p.souls} souls`).join(' · ')}`);
  const towns = D.towns.filter((t) => t.kind === 'settlement');
  if (towns.length !== g.ascent.holdings.length) fail('towns', `the TOWNS tab lists ${towns.length} of ${g.ascent.holdings.length} holdings`);
  const souls = towns.reduce((a, t) => a + t.souls, 0);
  const counted = g.ascent.holdings.reduce((a, h) => a + populationOf(h), 0);
  if (souls !== counted || D.statement.souls !== counted) fail('souls', `the TOWNS tab sums ${souls}, the statement ${D.statement.souls}, the holdings ${counted}`);
  else ok(`the TOWNS tab sums ${souls} souls — exactly what the holdings count; "${D.statement.line}"`);
  const d = g.dominion();
  if (d.ledger.pop !== counted && d.ledger.rows.every((r) => !r.cutOff)) fail('dominion', `the DOMINION town list counts ${d.ledger.pop}, the holdings ${counted} — the two plates disagree`);
  else ok('the DOMINION town list and the DEMESNE read the same count — one number, two plates');
}

// ---- 5. the gate: a burgh wants a third; a city the whole plane -------------
{
  const h = g.ascent.holdings[0];
  h.folds = 1;                                   // 2 of 9
  h.garrisonStrength = 40; h.seat = true;
  for (let s = 0; s < 60; s++) DEMESNE.applyGrowth(h, { grain: 9, garrison: 40, whole: false, parcels: 2, clients: 0, artificer: true, seat: true });
  const T = g.demesneData().towns.find((t) => t.kind === 'settlement');
  if (h.pop !== 19 || !T.held || !/third/.test(T.held)) fail('gate-third', `at 2 of 9 the seat reached ${h.pop} and the row says "${T.heldWord}"`);
  else ok(`at 2 of 9 the seat waits at ${h.pop} souls (a town); the TOWNS row says: ${T.heldWord}`);
  h.folds = 8;                                   // the whole plane
  for (let s = 0; s < 60; s++) DEMESNE.applyGrowth(h, { grain: 9, garrison: 40, whole: true, parcels: 9, clients: 0, artificer: true, seat: true });
  const P = g.demesneData().planes.find((p) => p.planeId === h.planeId);
  if (DEMESNE.tierOf(h.pop).id !== 'city' || !P.whole || !/closed/.test(P.closeWord)) fail('gate-whole', `closed, the seat is ${DEMESNE.tierOf(h.pop).name} at ${h.pop}; the PLANES row reads ${P.shareWord} — ${P.closeWord}`);
  else ok(`closed (9 of 9), the seat is ${DEMESNE.tierOf(h.pop).name} at ${h.pop} souls; the PLANES row reads WHOLE, tithe ${P.tithe} — ${P.closeWord}`);
  const cap = DEMESNE.garrisonCap(h);
  if (cap !== 220) fail('cap', `a city quarters ${cap}`);
  h.pop = 3; if (DEMESNE.garrisonCap(h) !== 40) fail('cap', `a steading quarters ${DEMESNE.garrisonCap(h)}`);
  else ok('a steading quarters 40, a city 220 — the garrison a place can hold follows its size');
}

// ---- 6. the frontier and the March --------------------------------------------
{
  const D = g.demesneData();
  const lords = ((g.greatGame && g.greatGame.lords) || []).filter((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  if (lords.length && !D.frontier.length) console.log('  note    no rival holds a region on a plane of yours this seed; the FRONTIER tab is honestly empty');
  else if (D.frontier.length) ok(`the FRONTIER lists ${D.frontier.length} house(s) on your planes; first: ${D.frontier[0].name} — ${D.frontier[0].closeWord}`);
  const site = { x: 3, y: 4, _founded: 0 };
  const a = townPopulation(site, { seasons: 20 }), b = townPopulation(site, { seasons: 20, held: DEMESNE.holdBonus(9) });
  if (b - a !== 3 || DEMESNE.holdBonus(3) !== 1 || DEMESNE.holdBonus(2) !== 0) fail('march', `a whole plane grows a March town by ${b - a}, a third by ${DEMESNE.holdBonus(3)}`);
  else ok(`a March town on a plane you hold grows faster: +${b - a} souls on the whole plane, +1 a third`);
}

// ---- 7. the save ------------------------------------------------------------
{
  let threw = null;
  try {
    const st = g.serializeRun(); JSON.stringify(st);
    if (!Array.isArray(st.census) || st.census.length !== (g.census || []).length) throw new Error('the census is not in the save');
    if (!st.ascent.holdings.every((h) => h.pop != null)) throw new Error('a holding lost its count in the save');
  } catch (e) { threw = e; }
  if (threw) fail('save', threw.message); else ok(`the census (${(g.census || []).length} lines) and every count ride the save`);
}

console.log('');
if (problems.length) { console.log(problems.length + ' failing'); process.exit(1); }
console.log(`census harness: the towns grow, the plane gates them, and the DEMESNE says so.`);
process.exit(0);
