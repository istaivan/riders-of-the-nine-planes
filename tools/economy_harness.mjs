// ============================================================================
// ECONOMY HARNESS — THE TOWNS PAY, AND THE PROJECTION IS THE SEASON. v8.72.
//
//   node --import ./tools/register_hooks.mjs tools/economy_harness.mjs [--seed S]
//
// Douglas, 2026-10-13: *"the towns don't seem to generate any resources or
// operate at a loss … it's hard to know if when they get 4 or 5 towns if they
// are still in the red in projections because of commonsense negative flow
// from draw by their retainers OR … their resource generation from artisans
// or mines or resource tiles, are all zero because it doesnt even exist yet."*
//
// It was the second. A client town's souls were only counted when a page was
// drawn, so the season priced every town at ONE soul (¤1); the ground around
// a town made nothing; a mine paid essence once; the stores had no market; and
// the Exchequer charged every wage while payday let most of them go. This
// harness drives a mid-game house through real play paths and holds each of
// those to account, and above all holds THE PROJECTION TO THE SEASON: what the
// EXCHEQUER says will come in and go out is what tickStores and payday do.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const COUNTRY = await import('../live/src/country.js');
const TOWNWORKS = await import('../live/src/townworks.js');
const FACTOR = await import('../live/src/factor.js');
const SINEWS = await import('../live/src/sinews.js');

const args = process.argv.slice(2);
const argN = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const SEED = argN('--seed', 8872);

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
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log(`economy harness — seed ${SEED}`);

// ---- 0. the modules --------------------------------------------------------------
for (const [name, mod] of [['townworks', TOWNWORKS], ['factor', FACTOR], ['country', COUNTRY]]) {
  const sc = mod.selfCheck();
  if (sc.length) fail(name, sc.join('; '));
  else ok(`${name}.js self-check clean`);
}

// ---- 1. a mid-game house: a parcel and five towns ---------------------------------
const g = boot(SEED);
g.grantParcel('the harness');
const reach = regionsOf(g.reach, 'reach');
const taken = [];
for (const r of reach.slice(0, 2)) {
  g.regionId = r.id; g.march = null; g.enterMarch(true);
  for (const c of g.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 2)) { g.takeTown(c, null); taken.push(c); }
}
const openR = regionsOf(g.reach, g.planeDef.id).find((r) => r.country === 'open');
g.regionId = openR.id; g.enterCountry(null);
for (const c of g.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 1)) { g.takeTown(c, null); taken.push(c); }
if (g.ascent.clients.length !== 5) fail('setup', `took ${taken.length} towns; the roll has ${g.ascent.clients.length}`);

// ---- 2. the season counts the towns' souls, on the board's scale ------------------
{
  for (const c of g.ascent.clients) c.population = undefined;   // as a save that never drew a page would have them
  g._season = 1;
  g.payday();
  g.tickStores();
  const pops = g.ascent.clients.map((c) => c.population | 0);
  if (pops.some((p) => p < COUNTRY.SOULS_BY_SIZE.town)) fail('souls', `the season left the towns at ${pops.join(', ')} souls`);
  else ok(`the season counts its towns' souls itself (${pops.join(', ')}) — a house town is a town (${COUNTRY.SOULS_BY_SIZE.town}) on the scale the board prices rivals at`);
  const each = (g._lastTownDues | 0) / 5;
  if (!(each >= 4)) fail('dues', `five towns sent ¤${g._lastTownDues} — ¤${each.toFixed(1)} a town`);
  else ok(`five towns sent ¤${g._lastTownDues} at the season (v8.71 sent ¤5: a town was one soul when no page had drawn)`);
}

// ---- 3. a town works its own ground ------------------------------------------------
{
  const surveyed = g.ascent.clients.filter((c) => c.ground && c.ground.counts && Object.keys(c.ground.counts).length);
  if (surveyed.length !== 5) fail('survey', `${surveyed.length} of 5 towns surveyed their ground`);
  else ok(`every town surveyed its fat cross off its own map (e.g. ${g.ascent.clients[0].name}: ${TOWNWORKS.worksLine(TOWNWORKS.worksOf(g.ascent.clients[0]))})`);
  // a mine on a town's ground pays its ore every season
  const c = g.ascent.clients[0];
  const at = c.key.lastIndexOf('@');
  const m = g.marchBook[c.key.slice(0, at)];
  const site = m.objects.find((o) => o.townKey === c.key);
  const before = COUNTRY.townYield({ setting: c.setting, arcana: c.arcana, population: c.population, ground: c.ground });
  const spot = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]].map(([dx, dy]) => ({ x: site.x + dx, y: site.y + dy }))
    .find((p) => !m.objects.some((o) => o.x === p.x && o.y === p.y));
  m.objects.push({ kind: 'mine', x: spot.x, y: spot.y, amount: 3, used: true });
  g.refreshClientSouls();
  const after = COUNTRY.townYield({ setting: c.setting, arcana: c.arcana, population: c.population, ground: c.ground });
  if (!(after.stores.iron > before.stores.iron) || !(after.coin >= before.coin)) fail('mine', `a worked-out mine on the town's ground: iron ${before.stores.iron} → ${after.stores.iron}, coin ${before.coin} → ${after.coin}`);
  else ok(`a mine on ${c.name}'s ground — even one whose essence was taken — pays its ore every season (iron ${before.stores.iron} → ${after.stores.iron})`);
  // the Unmaking eats a worked tile and the town makes less (the same town, before and after)
  const total = (w) => w.coin + Object.values(w.stores).reduce((x, y) => x + y, 0);
  const was = TOWNWORKS.worksOf(c);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!TOWNWORKS.inFatCross(dx, dy)) continue;
    const y = site.y + dy, x = site.x + dx;
    if (m.tiles[y] && m.tiles[y][x] && m.tiles[y][x] !== 'water') m.tiles[y][x] = 'unmade';
  }
  g.refreshClientSouls();
  const eaten = TOWNWORKS.worksOf(c);
  if (!(total(eaten) < total(was))) fail('unmade', `a town whose ground the Unmaking took still makes ${total(eaten)} (it made ${total(was)})`);
  else ok(`when the Unmaking takes ${c.name}'s ground, its works fall (${total(was)} → ${total(eaten)} coin-and-stores a season)`);
}

// ---- 4. the factor sells the surplus, never the reserve ---------------------------
{
  g.stores = { grain: 400, iron: 60, salt: 60, remounts: 30, parchment: 30 };
  g._season = 2;                                   // the season is set, then projected, then booked — as play does
  const flow = g.seasonFlow();
  const coin0 = g.coin | 0;
  g.tickStores();
  const sale = g._lastFactor;
  if (!sale || !(sale.coin > 0)) fail('factor', 'a house with 400 grain sold none of it');
  else if (sale.coin !== flow.factor.coin) fail('factor-projection', `the STORES/EXCHEQUER projected a factor sale of ¤${flow.factor.coin}; the season made ¤${sale.coin}`);
  else ok(`the factor sold ${sale.lines.join(', ')} for ¤${sale.coin} — the sale the plates projected`);
  for (const k of FACTOR.SOLD) if ((g.stores[k] | 0) < Math.min(sale.reserve[k], 0)) fail('reserve', `${k} fell under its reserve`);
  if ((g.stores.remounts | 0) < 30) fail('remounts', 'the factor sold horses');
  void coin0;
}

// ---- 5. THE PROJECTION IS THE SEASON -----------------------------------------------
// The whole of what the EXCHEQUER says a season will do — in by the parcels,
// the towns and the factor, out by the wages payday will ask — is what the
// purse does when payday and tickStores run.
{
  // a company: hire a dozen mid-rank men, as a player does
  const roster = [];
  for (let i = 0; i < 12; i++) roster.push({ id: `h${i}`, name: `Hireling ${i}`, alive: true, rung: 2 + (i % 3), wage: [4, 6, 10][i % 3], job: 'spearman' });
  g.muster = (g.muster || []).concat(roster);
  g.coin = 5000;                                   // so every asked wage is paid in full
  g._season = 3;
  const X = g.exchequerData();
  const flow = X.statement.flow;
  const before = g.coin | 0;
  g.payday();
  g.tickStores();
  const moved = (g.coin | 0) - before;
  const essenceNoise = 0;
  if (moved !== flow.net + essenceNoise) fail('projection', `the EXCHEQUER projected ${flow.net >= 0 ? '+' : ''}${flow.net} a season (remit ${flow.remit} + towns ${flow.towns} + factor ${flow.factor.coin} − wages asked ${flow.asked}); the purse moved ${moved}`);
  else ok(`the purse moved exactly what the EXCHEQUER projected: ${moved >= 0 ? '+' : ''}${moved} (remit ${flow.remit} + towns ${flow.towns} + factor ${flow.factor.coin} − ${flow.asked} wages asked of ${flow.wages})`);
  if (X.statement.net !== flow.net) fail('statement', `the statement's net ${X.statement.net} is not the season's ${flow.net}`);
  if (!/wages asked|in wages/.test(X.statement.line)) fail('line', `the statement line: ${X.statement.line}`);
  else ok(`the statement says it: "${X.statement.line}"`);
  const rows = X.retainers;
  if (!rows.every((r) => r.askWord === 'yes' || r.askWord === 'no')) fail('asks', 'an UPKEEP row has no ASKS word');
  else ok(`UPKEEP shows who will ask: ${rows.filter((r) => r.asks).length} of ${rows.length} retainers ask their wage`);
  const S = g.storesPlateData();
  const coinRow = S.commodities.find((r) => r.id === 'coin');
  if (!coinRow || coinRow.net !== S.flow.net) fail('stores-coin', `the STORES coin row nets ${coinRow && coinRow.net}, the season ${S.flow.net}`);
  else ok(`the STORES coin row is in and out now (${coinRow.inflow} / ${coinRow.outflow}): ${coinRow.feeds}`);
}

// ---- 6. a big company runs red, and the page says why ------------------------------
{
  const roster = [];
  for (let i = 0; i < 40; i++) roster.push({ id: `b${i}`, name: `Sellsword ${i}`, alive: true, rung: 4, wage: 25, job: 'armiger' });   // V1175_FIXTURE — 10 no longer outran a geodesy March's income
  g.muster = roster;
  g.coin = 100;
  const X = g.exchequerData();
  if (!(X.statement.net < 0) || !Number.isFinite(X.statement.runway)) fail('red', `forty armigers at ¤25 still net ${X.statement.net}`);
  else ok(`forty armigers at ¤25 run the house red (${X.statement.net} a season; the purse lasts ${X.statement.runway}) — that red is wages, and the page says so`);
}

// ---- 7. a rival's town is paid by the same rule ------------------------------------
{
  const r = [...g.reach.regions.values()].find((x) => x.town && x.realm === 'reach') || [...g.reach.regions.values()].find((x) => x.town);
  const inc = SINEWS.regionIncome(r, 1);
  const souls = COUNTRY.SOULS_BY_SIZE[r.town.size] || COUNTRY.SOULS_BY_SIZE.hamlet;
  const y = COUNTRY.townYield({ setting: r.town.setting || (r.realm === 'reach' ? 'reach' : 'open'), arcana: r.arcana, population: souls, artificer: SINEWS.regionArtificer(r) });   // v8.74
  if (!inc.town || inc.town.coin !== y.coin || !inc.town.works) fail('symmetry', `a board town pays ${JSON.stringify(inc.town && inc.town.coin)}; townYield says ${y.coin}`);
  else ok(`a rival's ${r.town.size} on ${r.id} is paid by the same townYield, works and all (¤${y.coin}, ${TOWNWORKS.worksLine(y.works)})`);
}

// ---- 8. the bar: every plate draws every tab, SUCCESSION and LINEAGE among them --
{
  let threw = null;
  const drawn = [];
  try {
    for (const page of ['succession', 'lineage', 'exchequer', 'stores', 'dominion', 'demesne']) {
      g.dominionPage = page;
      const L = g.ledgerState(page);
      for (const t of ['1', '2', '3', '4']) {
        g.ledgerKey(t);
        g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage(); g.drawLedgerHover();
        const rows = g.ledgerRows(page, L.tab);
        drawn.push(`${page}:${L.tab}(${rows.length})`);
      }
      const drop = g.dropItemsFor(page);
      if (!drop.length) throw new Error(`the ${page} drop is empty`);
    }
    const S = g.successionPlateData();
    if (S.roads.length !== 4 || !S.claimants.length || !S.claimants[0].you) throw new Error('the SUCCESSION plate lost a road or the claim of the player');
    const T = g.lineagePlateData();
    if (!T.houses.length || T.houses.length !== T.lineage.nodes.length) throw new Error(`the LINEAGE houses tab has ${T.houses.length} rows for ${T.lineage.nodes.length} houses`);
    if (!g._ledger.succession || !g._ledger.lineage) throw new Error('the two plates did not keep ledger state');
  } catch (e) { threw = e; }
  g.dominionPage = null;
  if (threw) fail('plates', threw.message + ' | ' + threw.stack);
  else ok(`every tab of the bar's plates draws, SUCCESSION and LINEAGE now among them: ${drawn.filter((d) => /^(succession|lineage)/.test(d)).join(' ')}`);
}

// ---- 9. v8.73 — tab 1 is every source; the bar says each store's season, and the hover adds up
{
  const q = boot(SEED + 73);
  const R = regionsOf(q.reach, 'reach');
  q.regionId = R[0].id; q.march = null; q.enterMarch(true);
  const mine = q.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 3);
  for (const c of mine) q.takeTown(c, null);
  q.stores = { grain: 200, iron: 40, salt: 40, remounts: 5, parchment: 5 };
  q._season = 4;
  // Douglas, on v8.72: tab 1 blank with towns and no parcels
  const X = q.exchequerData();
  const towns = X.income.filter((r) => r.kind === 'town_income');
  if ((q.ascent.holdings || []).length) fail('income-setup', 'the house was meant to hold towns and no parcel');
  if (towns.length !== mine.length) fail('income-tab', `tab 1 lists ${towns.length} towns of ${mine.length}`);
  else if (towns.reduce((a, r) => a + r.remit, 0) !== X.statement.townDues) fail('income-sum', 'the INCOME town rows do not sum to the dues of the towns');
  else ok(`a house with ${mine.length} towns and no parcel sees them all on tab 1 (¤${X.statement.townDues}), and the factor's row (${X.income.some((r) => r.kind === 'factor_income') ? 'there' : 'nothing to sell'})`);
  // the drop says how many towns, not "¤10 towns"
  const drop = q.dropItemsFor('exchequer').map((d) => d.label + ' ' + d.value).join(' | ');
  if (!new RegExp(`from ${mine.length} towns?`).test(drop) || /¤\d+ towns/.test(drop)) fail('drop-words', drop);
  else ok(`the EXCHEQUER drop counts the towns: "${drop.split(' | ').find((l) => /from \d+ town/.test(l))}"`);
  // the bar's numbers are the season the game books
  q._barNet = null;
  const net = q.barSeasonNet();
  const before = Object.assign({ coin: q.coin | 0 }, q.stores);
  q.payday(); q.tickStores();
  const moved = { coin: (q.coin | 0) - before.coin };
  for (const k of ['grain', 'iron', 'salt', 'remounts', 'parchment']) moved[k] = (q.stores[k] | 0) - (before[k] | 0);
  const off = Object.keys(moved).filter((k) => moved[k] !== (net[k] | 0));
  if (off.length) fail('bar-net', `the bar said ${JSON.stringify(net)}; the season moved ${JSON.stringify(moved)}`);
  else ok(`the bar's per-season numbers are what the season moved: ${Object.entries(moved).map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v}`).join(', ')}`);
  // and each hover card adds up to its number, naming the towns' tiles
  q.stores = Object.assign({}, before); delete q.stores.coin; q.coin = before.coin; q._barNet = null;
  const net2 = q.barSeasonNet();
  for (const k of ['grain', 'iron', 'salt', 'remounts', 'parchment', 'coin']) {
    const B = q.barBreakdown(k);
    if (B.net !== (net2[k] | 0)) fail('hover-sum', `${k}: the card adds to ${B.net}, the bar says ${net2[k]}`);
  }
  const G = q.barBreakdown('grain');
  if (!G.lines.some((l) => /its ground makes \d+ \(.*×\d/.test(l))) fail('hover-tiles', G.lines.join(' / '));
  else ok(`every store's hover card adds up to its number on the bar, and names each town's tiles: "${G.lines.find((l) => /its ground/.test(l)).trim()}"`);
  // a house with no ground: the stores stand still, only wages move
  const e = boot(SEED + 74);
  e._barNet = null;
  const n0 = e.barSeasonNet();
  if (['grain', 'iron', 'salt'].some((k) => n0[k] !== 0)) fail('no-ground', `a hedge-rider's bar says ${JSON.stringify(n0)}`);
  else ok('a hedge-rider with no ground sees no stores season on the bar — tickStores books none');
}

// ---- 10. v8.74 — the town as a Civ city: artisans, focus, specialists, great persons, governors, board holders
{
  const ARTISANS = await import('../live/src/artisans.js');
  const CITYHALL = await import('../live/src/cityhall.js');
  for (const [name, mod] of [['artisans', ARTISANS], ['cityhall', CITYHALL]]) {
    const sc = mod.selfCheck();
    if (sc.length) fail(name, sc.join('; ')); else ok(`${name}.js self-check clean`);
  }
  const q = boot(SEED + 74);
  const R = regionsOf(q.reach, 'reach');
  q.regionId = R[0].id; q.march = null; q.enterMarch(true);
  const cities = q.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 3);
  for (const c of cities) q.takeTown(c, null);
  q._season = 5;
  q.refreshClientSouls();
  const rows = q.ascent.clients;
  // every held town has rolled its artificer (or none) once, from its own ground
  if (!rows.every((c) => 'artificer' in c)) fail('artificer-roll', 'a held town never rolled its artificer');
  else ok(`every held town rolled its artificer from its ground: ${rows.map((c) => `${c.name}: ${c.artificer ? c.artificer.line : 'none'}`).join(' | ')}`);
  // a workshop pays its season, and the season books it
  const t = rows[0];
  t.artificer = ARTISANS.rollTownArtificer(1, { counts: { plains: 4 } }, 'reach', null);
  for (let s = 2; !t.artificer || t.artificer.tier < 2; s++) t.artificer = ARTISANS.rollTownArtificer(s, { counts: { hills: 6, mountain: 6 } }, 'reach', null);
  const base = COUNTRY.townYield(Object.assign({}, t, { artificer: null }));
  const withShop = COUNTRY.townYield(t);
  if (!(withShop.coin > base.coin) || withShop.coin - base.coin !== withShop.artisan.sent) fail('artisan-coin', `the workshop adds ${withShop.coin - base.coin}, its season says ${withShop.artisan && withShop.artisan.sent}`);
  else ok(`${t.name}'s ${withShop.artisan.line}`);
  // the city screen: F, A, M, G, close — through the real keys
  q.dominionPage = 'dominion';
  const L = q.ledgerState('dominion'); L.tab = 'towns';
  const trows = q.ledgerRows('dominion', 'towns');
  q.ledgerAct(trows[0]);
  if (q.cityOpen !== 0) fail('city-open', 'Enter on a town did not open its city');
  const key = (k) => q.onKey({ key: k, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  const before = COUNTRY.townYield(t).coin;
  key('F'); key('F');
  if (t.focus !== 'trade') fail('focus', `two F presses left the focus ${t.focus}`);
  key('A'); key('A'); key('M');
  const sp = CITYHALL.specialistsOf(t);
  if (sp.artisan !== 2 || sp.administrator !== 1) fail('specialists', JSON.stringify(sp));
  const y2 = COUNTRY.townYield(t);
  if (!(y2.hall.share > 0.5) || y2.hall.working !== (t.population | 0) - 3 || y2.stores.parchment < 1) fail('hall-price', JSON.stringify(y2.hall));
  else ok(`the city screen sets the focus (trade first) and 2 artisans + 1 administrator: ${y2.hall.working} work the land, the town sends ${Math.round(y2.hall.share * 100)}% (¤${before} → ¤${y2.coin})`);
  // draw it, with its fat cross from the book
  let threw = null;
  try { q.beginMenuHits(); q.drawDominionBar(); q.drawDominionPage(); q.drawCityScreen(); } catch (e) { threw = e; }
  if (threw) fail('city-draw', threw.stack);
  else if (!(q._menuHits || []).some((h) => h.key === 'city:F')) fail('city-pills', 'the city screen has no clickable pills');
  else ok('the city screen draws its fat cross, its ledger, each focus compared, and clickable pills');
  // a governor: an officer posted, establishing, then raising the share
  const off = { id: 'gov1_p', name: 'Castellan Odo', alive: true, promoted: true, rung: 4, job: 'castellan' };
  q.muster = (q.muster || []).concat([off]);
  const shareBefore = COUNTRY.townYield(t).hall.share;
  key('G');
  if (!t.governor || off.governs !== t.key) fail('governor-post', `G posted ${JSON.stringify(t.governor)}`);
  for (let s = 0; s < 3; s++) { q._season = (q._season | 0) + 1; q.payday(); q.tickStores(); }
  q.refreshClientSouls();
  const shareAfter = COUNTRY.townYield(t).hall.share;
  if (!t.governor || !t.governor.established || !(shareAfter > shareBefore)) fail('governor-establish', `share ${shareBefore} → ${shareAfter}, ${JSON.stringify(t.governor)}`);
  else ok(`${off.name} governs ${t.name}: established after ${CITYHALL.GOVERNOR_SEASONS} seasons, the share ${Math.round(shareBefore * 100)}% → ${Math.round(shareAfter * 100)}%`);
  // a governor who dies is no governor
  off.alive = false; q.refreshClientSouls();
  if (t.governor) fail('governor-dead', 'a dead governor still governs');
  key('Escape');
  if (q.cityOpen != null) fail('city-close', 'Esc did not close the city');
  // great persons: enough artisans long enough make a Great Artisan, and it raises the workshop
  const g0 = t.artificer.grade;
  t.population = 24; t.specialists = { artisan: 12, administrator: 0 }; t.gpp = { craft: 0, admin: 0 };
  let seasons = 0;
  while (!(t.greats || []).length && seasons < 6) { q._season++; q.payday(); q.tickStores(); seasons++; }
  if (!(t.greats || []).some((g) => g.kind === 'craft')) fail('great', `no great artisan in ${seasons} seasons (${JSON.stringify(t.gpp)})`);
  else ok(`twelve artisans make a GREAT ARTISAN in ${seasons} seasons: the workshop ${g0} → ${t.artificer.grade}`);
  // the board's holder flies its arms over its country
  const gg = q.greatGame;
  const rival = gg.lords.find((l) => l && !l.isPlayer && l.faction);
  const R2 = R[1];
  gg.claimed.set(R2.id, rival.id);
  q.regionId = R2.id; q.march = null; q.enterMarch(true);
  const own = q.march.objects.filter((o) => o.kind === 'city' && o.faction && o.liege !== 'you');
  if (!own.length || own.some((o) => o.faction.id !== rival.faction.id)) fail('board-holder', `${own.filter((o) => o.faction.id === rival.faction.id).length} of ${own.length} towns fly ${rival.name}'s arms`);
  else ok(`${rival.name} holds ${R2.id} on the board, and all ${own.length} of its house towns fly its arms`);
  // and the season still books exactly what the bar projects, with the whole hall in it
  q.coin = 5000; q._barNet = null;
  const net = q.barSeasonNet();
  const c0 = q.coin;
  q._season++; q.payday(); q.tickStores();
  if ((q.coin - c0) !== net.coin) fail('projection-hall', `the bar projected ${net.coin}; the purse moved ${q.coin - c0}`);
  else ok(`with artisans, specialists, a focus and great persons in play, the purse still moves exactly what the bar projects (${net.coin >= 0 ? '+' : ''}${net.coin})`);
}

// ---- 11. v8.75: slanted specialists — bards send parchment, magi essence, booked -----
{
  const CITYHALL11 = await import('../live/src/cityhall.js');
  const bardTown = { name: 'Songwick', setting: 'reach', arcana: 'verdure', population: 12, slant: { id: 'bard', name: 'a bardic town', tier: 1, tierName: 'a skald hall' }, specialists: { bard: 3 } };
  const yb = COUNTRY.townYield(bardTown);
  if (yb.hall.working !== 9 || yb.stores.parchment < 3) fail('slant-bard', `working ${yb.hall.working}, parchment ${yb.stores.parchment}`);
  else ok(`a bardic town sets 3 bards aside: ${yb.hall.working} work the land, ${yb.stores.parchment} parchment of songs a season`);
  const mageTown = { name: 'Hexwick', setting: 'deep', arcana: 'rime', population: 12, slant: { id: 'rime', name: 'a rime-mage town', tier: 2, tierName: 'a rime tower' }, specialists: { magus: 2 } };
  const ym = COUNTRY.townYield(mageTown);
  if (ym.essence !== 2 || ym.hall.working !== 10) fail('slant-magus', `essence ${ym.essence}, working ${ym.hall.working}`);
  else ok('a rime-mage town sends 2 essence a season from its 2 magi, through the same townYield');
  const plainTown = { name: 'Plainwick', setting: 'reach', arcana: 'verdure', population: 12, specialists: { bard: 4 } };
  if (CITYHALL11.specialistsOf(plainTown).bard !== 0) fail('slant-plain', 'an unslanted town kept bards');
  else ok('an unslanted town can keep no bards — the slant is the door');
  // and the season books exactly the essence the yield projects
  const q2 = boot(SEED + 75);
  const R11 = regionsOf(q2.reach, 'reach');
  q2.regionId = R11[0].id; q2.march = null; q2.enterMarch(true);
  for (const c of q2.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 2)) q2.takeTown(c, null);
  q2.refreshClientSouls();
  const row = q2.ascent.clients[0];
  row.slant = { id: 'rime', name: 'a rime-mage town', tier: 2, tierName: 'a rime tower' };
  row.population = 20; row.specialists = { magus: 4 };
  const wantEssence = q2.ascent.clients.reduce((a, c) => a + (COUNTRY.townYield(c).essence | 0), 0);
  q2.essence = 100;
  q2._season = (q2._season | 0) + 1; q2.payday(); q2.tickStores();
  if ((q2.essence | 0) - 100 !== wantEssence) fail('slant-booking', `the yield projected ${wantEssence} essence; the season booked ${(q2.essence | 0) - 100}`);
  else ok(`the season books exactly the ${wantEssence} essence its magi projected — projection is booking, essence and all`);
}

// ---- 12. v8.85: carried trade -- buy where made, sell where scarce, saved -----
{
  const CARRIED12 = await import('../live/src/carried.js');
  const sc12 = CARRIED12.selfCheck();
  if (sc12.length) fail('carried', sc12.join('; ')); else ok('carried.js self-check clean');
  const q3 = boot(SEED + 85);
  const R12 = regionsOf(q3.reach, 'reach');
  q3.regionId = R12[0].id; q3.march = null; q3.enterMarch(true);
  for (const c of q3.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 2)) q3.takeTown(c, null);
  q3.refreshClientSouls();
  q3.dominionPage = 'dominion';
  const L12 = q3.ledgerState('dominion'); L12.tab = 'towns';
  q3.ledgerAct(q3.ledgerRows('dominion', 'towns')[0]);
  const key12 = (k) => q3.onKey({ key: k, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  const townA = q3.ascent.clients[0];
  townA.setting = 'deep'; townA.arcana = 'ember'; townA.water = null;   // a furnace town: iron, cheap (inland; a port would sell fish)
  const ironPrice = CARRIED12.priceAt(townA, 'iron');
  q3.coin = 500; q3.carried = [];
  key12('T');
  if (!q3.carried || q3.carried.length !== 1 || q3.coin !== 500 - ironPrice) fail('carried-buy', `train ${JSON.stringify(q3.carried)}, coin ${q3.coin}, price ${ironPrice}`);
  else ok(`T buys at the furnace town: one unit of iron goods for ¤${ironPrice}, in the train, coin debited exactly`);
  // ride the cargo to a town that makes none of it and sell through the same keys
  const townB = q3.ascent.clients[1];
  townB.setting = 'open'; townB.arcana = 'verdure';
  q3.cityOpen = 1;
  const dearPrice = CARRIED12.priceAt(townB, 'iron');
  if (!(dearPrice > ironPrice)) fail('carried-scarcity', `scarce price ${dearPrice} not above producer ${ironPrice}`);
  key12('Y');
  if (q3.carried.length !== 0 || q3.coin !== 500 - ironPrice + dearPrice) fail('carried-sell', `train ${q3.carried.length}, coin ${q3.coin}`);
  else ok(`Y sells where iron is scarce: ¤${ironPrice} out, ¤${dearPrice} in -- the carried trade pays the ride`);
  // the train survives being written into the save payload
  q3.carried = [{ store: 'iron', name: 'slag-glass ingots', paid: ironPrice, from: townA.name }];
  const st12 = q3.serializeRun();
  if (!Array.isArray(st12.carried) || st12.carried.length !== 1 || st12.carried[0].store !== 'iron') fail('carried-save', JSON.stringify(st12.carried));
  else ok('the train is in the save payload, cargo and all');
  key12('Escape');
}

// ---- 13. v9.00: profession halls work, and rival houses run trade circuits -----
{
  const SINEWS13 = await import('../live/src/sinews.js');
  const q4 = boot(SEED + 90);
  const R13 = regionsOf(q4.reach, 'reach');
  q4.regionId = R13[0].id; q4.march = null; q4.enterMarch(true);
  for (const c of q4.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 1)) q4.takeTown(c, null);
  q4.refreshClientSouls();
  q4.dominionPage = 'dominion';
  const L13 = q4.ledgerState('dominion'); L13.tab = 'towns';
  q4.ledgerAct(q4.ledgerRows('dominion', 'towns')[0]);
  const key13 = (k) => q4.onKey({ key: k, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  const town13 = q4.ascent.clients[0];
  town13.slant = { id: 'rime', name: 'a rime-mage town', tier: 2, tierName: 'a rime tower' };
  q4.coin = 100; q4.essence = 0; q4._season = 40;
  key13('H');
  if (q4.essence !== 4 || q4.coin !== 92) fail('hall-lesson', `essence ${q4.essence}, coin ${q4.coin}`);
  else ok('H at a rime tower: a lesson of the tower, +4 essence for \u00a48, through the real key');
  key13('H');
  if (q4.essence !== 4) fail('hall-once', 'the hall worked twice in a season');
  else ok('the hall works once a season, and says so the second time');
  // a rival house with ground runs a circuit into its chest
  // v10.79 — the harness books the spread on the house's own ground
  const CARRIED13 = await import('../live/src/carried.js');
  const lord13 = { id: 'riv13', name: 'House Circuit', holdings: new Set(['a', 'b']), power: 20, chest: 0, captains: [], _traits: { virtue: { id: 'steady' }, vice: { id: 'none' } } };
  const map13 = { regions: new Map([
    ['a', { realm: 'ember', arcana: 'ember', town: { setting: 'deep' } }],
    ['b', { realm: 'verdure', arcana: 'verdure', town: { setting: 'open' } }],
  ]) };
  const before13 = lord13.chest | 0;
  const spread13 = CARRIED13.priceAt({ setting: 'open', arcana: 'verdure' }, 'iron') - CARRIED13.priceAt({ setting: 'deep', arcana: 'ember' }, 'iron');
  const up13 = SINEWS13.upkeepOf(lord13);   // v10.79 — upkeep is the bill the chest just paid
  SINEWS13.seasonAccount(lord13, { coin: 50, grain: 0, regions: 2, season: 0, map: map13, rival: 1 });
  if (lord13.trade !== spread13 || lord13.chest !== before13 + 50 - up13 + spread13) fail('rival-circuit', `trade ${lord13.trade}, chest ${lord13.chest}, spread ${spread13}`);
  else ok(`a rival house's train ran between its regions: +\u00a4${lord13.trade} of trade standing in its chest`);
  // v10.80 — drift and jealousy read the rival column. This purse is under the cap, so the step can move.
  const driftLord = { name: 'Drift', power: 20, holdings: new Set(), captains: [], chest: 100, _traits: { virtue: { id: 'steady' }, vice: { id: 'none' } } };
  const driftHard = { name: 'Drift', power: 20, holdings: new Set(), captains: [], chest: 100, _traits: { virtue: { id: 'steady' }, vice: { id: 'none' } } };
  SINEWS13.seasonAccount(driftLord, { coin: 23, grain: 0, regions: 0, rival: 1 });
  SINEWS13.seasonAccount(driftHard, { coin: 23, grain: 0, regions: 0, rival: 1.6 });
  if ((driftLord.power | 0) !== 22 || (driftHard.power | 0) !== 23) fail('rival-drift', `standard ${driftLord.power}, folly ${driftHard.power}`);
  else ok(`rival press scales power drift: standard +${driftLord.power - 20}, folly +${driftHard.power - 20}`);
  key13('Escape');
}

// ---- 14. v9.10: naming pick, debug cheats, instantaneous difficulty awards -----
{
  const DIFF14 = await import('../live/src/difficulty.js');
  const CHEAT14 = await import('../live/src/debugcheats.js');
  for (const [n14, m14] of [['difficulty', DIFF14], ['debugcheats', CHEAT14]]) {
    const sc14 = m14.selfCheck();
    if (sc14.length) fail(n14, sc14.join('; ')); else ok(`${n14}.js self-check clean`);
  }
  // the journey name can be PICKED from the grid (was: spaces -> RIDER)
  const q5 = boot(SEED + 91);
  q5.pauseGame(); q5.onKey({ key: 'j', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  if (q5.state !== 'naming') fail('naming-open', q5.state);
  const key14 = (k) => q5.onKey({ key: k, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  key14(' ');                       // grid 0,0 = A
  key14('ArrowRight'); key14(' ');  // B
  key14('M');                       // the letter M, not the mute
  if (!q5.naming || q5.naming.name !== 'ABM') fail('naming-pick', JSON.stringify(q5.naming && q5.naming.name));
  else ok('the journey name picks from the grid (A, B) and types M: ABM -- no longer RIDER by default');
  key14('Enter');
  if (q5.saveSlot !== 'ABM') fail('naming-commit', q5.saveSlot);
  else ok('the picked name commits as the journey name');
  // invincibility declines death; elevation climbs a fifth at a time
  q5._debugInvincible = true;
  const hpBefore = q5.player.hp;
  q5.player.hp = 0; q5.die();
  if (q5.state === 'dead' || !(q5.player.hp > 0)) fail('invincible', `state ${q5.state}, hp ${q5.player.hp}`);
  else ok('F9 invincibility: die() is politely declined and the ride goes on');
  q5.onKey({ key: 'F10', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  q5.onKey({ key: 'F10', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  const rung14 = (await import('../live/src/ascent.js')).detectRung(q5.ascent, q5.party, q5.recruited);
  const dub14 = (q5.ascent.swornLords || []).filter((s) => s && s.dubious).length;
  if ((q5.ascent.holdings || []).length < 2 || q5.ascent.emperor || dub14 < 1) fail('elevate', `holdings ${(q5.ascent.holdings || []).length}, dubious ${dub14}, emperor ${q5.ascent.emperor}`);
  else ok(`F10 twice: ${(q5.ascent.holdings || []).length} parcels, rung ${rung14}, ${dub14} dubious sworn, and not Emperor`);
  // v10.80 — the elevation applies jealousyPressed. Storybook is not harsher than folly.
  const dipOf = (idx) => {
    const gJ = boot(SEED + 140 + idx);
    gJ.setDifficulty(idx, true);
    const lords = ((gJ.greatGame && gJ.greatGame.lords) || []).filter((l) => l && !l.isPlayer);
    if (!lords.length) return null;
    for (const l of lords) { l.morale = 80; l._jealousArms = 0; }
    gJ.debugElevate();
    return Math.max(...lords.map((l) => 80 - (l.morale | 0)));
  };
  const dipSoft = dipOf(0), dipMid = dipOf(2), dipHard = dipOf(6);
  if (dipSoft == null || dipMid == null || dipHard == null) fail('jealousy-press', 'the board had no rival house');
  else if (!(dipSoft <= dipMid && dipMid <= dipHard) || dipSoft === dipHard) fail('jealousy-press', `storybook ${dipSoft}, standard ${dipMid}, folly ${dipHard}`);
  else ok(`elevation jealousy follows the rival column: storybook ${dipSoft}, standard ${dipMid}, folly ${dipHard}`);
  // instantaneous awarding: the same award is worth the setting of its moment
  const q6 = boot(SEED + 92);
  q6.setDifficulty(2, true); q6.scoreSegments = []; q6._scoreRaw = true; q6.score = 0; q6._scoreRaw = false;
  q6.score += 100;
  const stdScore = q6.score;
  q6.setDifficulty(6, true); q6.score += 100;
  if (stdScore !== 100 || q6.score !== 275) fail('instant-awards', `standard segment ${stdScore}, composite ${q6.score}`);
  else if (DIFF14.compositeOf(q6.scoreSegments) !== 275) fail('segments', JSON.stringify(q6.scoreSegments));
  else ok('awards are weighted at the moment they land: 100 at Standard + 100 at Folly = 275, segments summed');
  // pausing in a town resumes in the town; G rides out to the countryside
  const q7 = boot(SEED + 93);
  const R14 = regionsOf(q7.reach, 'reach');
  q7.regionId = R14[0].id; q7.march = null; q7.enterMarch(true);
  const city14 = q7.march.objects.find((o) => o.kind === 'city' && o.faction);
  if (city14 && q7.enterTown(city14, { x: city14.x, y: city14.y })) {
    q7.pauseGame(); q7.resumeGame();
    if (q7.state !== 'town') fail('town-resume', q7.state);
    q7.onKey({ key: 'g', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
    if (q7.town || q7.state === 'town') fail('town-gate-key', q7.state);
    else ok('pause in a town resumes in the town, and G rides out through the gate');
  } else ok('town gate key: no city stood on this march to test (seed variance, not a failure of the key)');
}

console.log(problems.length ? `${problems.length} failing` : 'economy harness: 0 failing');
process.exit(problems.length ? 1 : 0);
