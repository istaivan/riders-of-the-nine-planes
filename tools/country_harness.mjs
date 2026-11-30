// ============================================================================
// COUNTRY HARNESS — TOWNS IN EVERY PLANE. v8.70.
//
//   node --import ./tools/register_hooks.mjs tools/country_harness.mjs [--seed S]
//
// Douglas, 2026-10-12: *"we need to see the ability to acquire or visit towns
// on all the planar types of planes without exception"* — open country mixed
// with the mazes, a few towns IN the mazes, farming in the open and strange
// trades in the deep, and a graduality between them.
//
// country.js's self-check proves the rules on paper. This proves them in the
// GAME, driven only through what play drives: a maze section borders open
// country and thins toward it; crossing the seam puts the rider on an open
// overland map of that plane with towns standing on it and the road up out;
// crossing back puts the rider in the caves; a country town taken pays its
// dues to the season and the Exchequer reads the same number; a deep town
// stands in its maze section, in the same place on every visit, offers its
// writ at the gate, and once taken is still yours after the plane is rebuilt;
// the open country rides the save; a rival's town pays by the same rule; the
// Edge unmakes a section for every house standing in it; the four corrected
// plates draw and THE ROLL flips them to the long pages and back.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const COUNTRY = await import('../live/src/country.js');
const TOWNWORKS = await import('../live/src/townworks.js');   // v8.72
const { regionsOf, regionAt, neighboursByDir, buildReach } = await import('../live/src/reach.js');
const SINEWS = await import('../live/src/sinews.js');
const EXCHEQUER = await import('../live/src/exchequer.js');

const args = process.argv.slice(2);
const argN = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const SEED = argN('--seed', 8870);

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
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}
const OPP = { left: 'right', right: 'left', up: 'down', down: 'up' };

console.log(`country harness — seed ${SEED}`);

// ---- 0. the module, and every plane of the real game -------------------------
{
  const sc = COUNTRY.selfCheck();
  if (sc.length) fail('module', 'country.js self-check: ' + sc.join('; '));
  else ok('country.js self-check clean (open country per arcanum, one piece, towns, yields, fringe)');
  const map = buildReach(SEED, PLANES);
  let bad = [];
  let open = 0, deep = 0;
  for (const p of PLANES) {
    const regs = regionsOf(map, p.id);
    const o = regs.filter((r) => r.country === 'open');
    open += o.length;
    deep += regs.filter((r) => r.town && r.town.setting === 'deep').length;
    if (!o.length) bad.push(`${p.id} has no open country`);
    if (o.some((r) => !r.town)) bad.push(`${p.id} has open country with no town`);
  }
  if (bad.length) fail('planes', bad.join('; '));
  else ok(`every one of the ${PLANES.length} planes has open country with towns in it (${open} open sections, ${deep} deep towns in the mazes)`);
  if (deep > PLANES.length * 2) fail('deep-rare', `${deep} deep towns — they were meant to be a small number`);
}

// ---- 1. a maze section that borders open country thins toward it -------------
const g = boot(SEED);
startRun(g);
g.coin = 300;
const plane = g.planeDef;
const regs = regionsOf(g.reach, plane.id);
let maze = null, dirToOpen = null;
for (const r of regs) {
  if (r.country !== 'maze') continue;
  const nb = neighboursByDir(g.reach, r.id);
  for (const dir of ['left', 'right', 'up', 'down']) {
    if (COUNTRY.isOpenCountry(g.reach, nb[dir])) { maze = r; dirToOpen = dir; break; }
  }
  if (maze) break;
}
if (!maze) { fail('seam', `${plane.name} has no maze section beside open country`); process.exit(1); }
g.regionId = maze.id;
g.buildPlane();
g.state = 'play';
if (!g.world || !(g.world.fringe || []).includes(dirToOpen)) fail('fringe-maze', `the maze section ${maze.id} did not thin toward the open country (${JSON.stringify(g.world && g.world.fringe)})`);
else {
  // the band toward the open side is more open than the far side
  const W = g.world.w, H = g.world.h, band = COUNTRY.FRINGE_BAND;
  const openIn = (pred) => { let n = 0, f = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (pred(x, y)) { n++; if (g.world.tiles[y][x] === 0) f++; } return f / Math.max(1, n); };
  const near = { left: (x) => x < band, right: (x) => x >= W - band, up: (x, y) => y < band, down: (x, y) => y >= H - band }[dirToOpen];
  // v9.20 — AGAINST A SIDE THAT BORDERS CAVE. The plane wraps, so the side
  // opposite the country can border open country as well; then both bands
  // are fringes and comparing them is a coin flip (seed 8870: 0.58 vs 0.61,
  // both thinned; the cave sides 0.42 and 0.40). The claim is "thinner toward
  // the country than toward the caves", so measure it against a cave side.
  const BANDS = { left: (x) => x < band, right: (x) => x >= W - band, up: (x, y) => y < band, down: (x, y) => y >= H - band };
  const fringed = g.world.fringe || [];
  const caveSide = ['left', 'right', 'up', 'down'].find((d) => !fringed.includes(d));
  const a = openIn(near);
  if (!caveSide) ok(`fringe-open — every side of ${maze.id} borders open country; all four bands thinned (${a.toFixed(2)} toward ${dirToOpen})`);
  else {
    const b = openIn(BANDS[caveSide]);
    if (!(a > b)) fail('fringe-open', `the band toward the country is not more open than the band toward the caves (${dirToOpen} ${a.toFixed(2)} vs ${caveSide} ${b.toFixed(2)})`);
    else ok(`${maze.id} thins toward the open country on its ${dirToOpen}: ${(a * 100).toFixed(0)}% floor in the band against ${(b * 100).toFixed(0)}% toward the caves (${caveSide})`);
  }
}

// ---- 2. across the seam: the open country ------------------------------------
let country = null;
{
  const gates = (g.world.gates && g.world.gates[dirToOpen]) || [];
  if (!gates.length) fail('gate', `no gate on the ${dirToOpen} of ${maze.id}`);
  let threw = null;
  try { g.crossBorder(dirToOpen, 0); } catch (e) { threw = e; }
  if (threw) fail('cross', threw.message + '\n' + threw.stack);
  country = g.march;
  if (g.state !== 'march' || !country || !country.country) fail('country', `crossing into open country left state ${g.state}, march ${!!country}, country ${country && country.country}`);
  else {
    const towns = country.objects.filter((o) => o.kind === 'town' || o.kind === 'city');
    const up = country.objects.filter((o) => o.kind === 'ascent');
    const down = country.objects.filter((o) => o.kind === 'descent');
    if (!towns.length) fail('country-towns', 'the open country has no towns');
    else if (towns.some((t) => t.setting !== 'open' || t.planeId !== plane.id)) fail('country-tag', 'a country town is not tagged open / this plane');
    else ok(`${g.regionId}: the open country of ${plane.name} — ${towns.length} towns (${towns.map((t) => t.name || t.kind).slice(0, 4).join(', ')}), ${COUNTRY.industryFor('open', plane.arcana).name}`);
    if (!up.length || down.length) fail('country-ascent', `the road up: ${up.length}, a stray descent: ${down.length}`);
    else ok('its Ω is the road up out of the plane (↑), not a way down');
    const r = regionAt(g.reach, g.regionId);
    const guild = country.objects.find((o) => o.kind === 'town');
    if (!guild || guild.regionTown !== r.town.key || guild.name !== r.town.name) fail('lattice-town', 'the Guild town does not wear the lattice\'s own town');
    else ok(`the lattice's town stands here at last: ${guild.name} (the ⌂ the Atlas has drawn on this square since v3.54)`);
    if (!(country.fringe || []).includes(OPP[dirToOpen])) fail('fringe-country', `the country does not roughen toward the maze it came from (${JSON.stringify(country.fringe)})`);
    else ok(`the country roughens toward the maze on its ${OPP[dirToOpen]} — the graduality, both sides of the seam`);
    if (!country.gates || !(country.gates[OPP[dirToOpen]] || []).length) fail('country-gates', 'the open country has no gate back the way the rider came');
  }
}

// ---- 3. a country town, taken, pays its dues to the season --------------------
{
  const site = country && country.objects.find((o) => o.kind === 'city' && o.faction);
  if (!site) fail('take', 'no house town in the country to take');
  else {
    g.takeTown(site, 'the harness takes it');
    const c = (g.ascent.clients || []).find((x) => x.x === site.x && x.y === site.y);
    if (!c || c.setting !== 'open' || c.arcana !== plane.arcana) fail('client', `the taken town's row is ${JSON.stringify(c)}`);
    else {
      // v8.72 — the season counts the town's souls on the board's scale and
      // surveys its ground; price it from its own row, as the season does
      g._season = 1;
      g.refreshClientSouls();
      if (!(c.population >= 10) || !c.ground || !c.ground.counts) fail('souls', `the taken house town stands at ${c.population} souls, ground ${JSON.stringify(c.ground)}`);
      else ok(`${site.name} counts ${c.population} souls (a house town is a town on the board's scale) and works its surveyed ground: ${TOWNWORKS.worksLine(TOWNWORKS.worksOf(c))}`);
      const want = COUNTRY.townYield(c);   // v8.74 — its own row: ground, focus, hall, artificer
      const before = Object.assign({}, g.stores || {});
      g.payday(); g.tickStores();
      const grainIn = ((g.stores || {}).grain | 0) - (before.grain | 0);
      if ((g._lastTownDues | 0) !== want.coin) fail('dues', `the season booked ${g._lastTownDues} town coin; townYield says ${want.coin}`);
      else ok(`${site.name} (open country, ${want.industry.name}) pays ¤${want.coin} and ${want.stores.grain} grain a season — booked by the season`);
      if (!(grainIn >= 0)) fail('grain', 'grain fell on a season a farm town paid into');
      const X = g.exchequerData();
      const row = X.vassals.find((v) => v.kind === 'town' && v.name === site.name);
      if (!row || row.tithe !== want.coin || !/grain/.test(row.pays)) fail('exchequer', `the VASSALS row reads ${JSON.stringify(row && { pays: row.pays, tithe: row.tithe })}`);
      else if (X.statement.townDues !== want.coin * X.vassals.filter((v) => v.kind === 'town').length && X.vassals.filter((v) => v.kind === 'town').length === 1) fail('statement', `the statement sums ${X.statement.townDues} of town dues`);
      else ok(`the EXCHEQUER's VASSALS row says "${row.pays}" and the statement sums the towns' dues (${X.statement.townDues})`);
    }
  }
}

// ---- 4. back across the seam into the maze -------------------------------------
{
  let threw = null;
  try { g.crossBorder(OPP[dirToOpen], 0); } catch (e) { threw = e; }
  if (threw) fail('back', threw.message + '\n' + threw.stack);
  else if (g.state !== 'play' || g.regionId !== maze.id || (g.march && g.march.country)) fail('back', `riding back left state ${g.state} in ${g.regionId}`);
  else ok(`riding back puts the rider in the caves of ${maze.id} again`);
}

// ---- 5. the open country rides the save ---------------------------------------
{
  g.regionId = regionsOf(g.reach, plane.id).find((r) => r.country === 'open').id;
  g.buildPlane();
  const st = JSON.parse(JSON.stringify(g.serializeRun()));
  if (st.where !== 'country') fail('save-where', `the save says ${st.where}`);
  const h = boot(SEED);
  startRun(h);
  let threw = null;
  try { h.deserializeRun(st); } catch (e) { threw = e; }
  if (threw) fail('load', threw.message + '\n' + threw.stack);
  else if (h.state !== 'march' || !h.march || !h.march.country || h.regionId !== g.regionId) fail('load', `the load stood in ${h.state}, country ${h.march && h.march.country}, ${h.regionId}`);
  else {
    const taken = (h.ascent.clients || []).length;
    ok(`a journey saved in the open country loads into the open country (${h.regionId}); ${taken} client town(s) kept`);
  }
}

// ---- 6. a deep town in the maze ---------------------------------------------------
{
  let deepR = null;
  for (const p of PLANES) {
    deepR = regionsOf(g.reach, p.id).find((r) => r.town && r.town.setting === 'deep');
    if (deepR) break;
  }
  if (!deepR) fail('deep', 'no plane in this world has a deep town');
  else {
    g.arriveAt(deepR.id, 'fold');
    g.buildPlane();
    g.state = 'play';
    const t1 = g.planeTown;
    if (!t1 || !t1.deep || t1.kind !== 'city' || t1.setting !== 'deep') fail('deep-town', `the deep section ${deepR.id} has town ${JSON.stringify(t1 && { kind: t1.kind, deep: t1.deep })}`);
    else {
      const ind = COUNTRY.industryFor('deep', g.planeDef.arcana);
      ok(`${t1.name} stands in the galleries of ${deepR.id} — a deep town of ${ind.name}`);
      if (g.world.tiles[t1.y][t1.x] !== 0) fail('deep-floor', 'the deep town stands in rock');
      g.buildPlane(); g.state = 'play';
      const t2 = g.planeTown;
      if (!t2 || t2.x !== t1.x || t2.y !== t1.y) fail('deep-stable', `the deep town moved between visits (${t1.x},${t1.y} → ${t2 && t2.x},${t2 && t2.y})`);
      else ok('it stands in the same place on every visit (seeded from the region, not the arrival)');
      // its gate offers the writ, and the writ opens the hall. A rider who
      // rides onto the ⌂ has no other question open (each one of these is a
      // modal that answers ahead of the way in, and a folk met on the plane
      // can raise one at arrival), so the harness clears them as play would.
      g.closePlaneModals();
      for (const k of ['audience', 'pendingClaim', 'pendingFolk', 'pendingDiplomacy', 'cutscene', 'pendingCovet', 'pressing', 'pendingInvasion', 'honourOpen', 'houseChain', 'chainWho', 'dominionPage', 'dropOpen']) g[k] = null;
      g.approachTown(t2);
      const ways = (g.townApproach && g.townApproach.ways) || [];
      const wi = ways.findIndex((w) => w.writ);
      if (wi < 0) fail('writ', 'the deep town\'s gate offers no writ');
      else {
        g.onKey({ key: String(wi + 1), preventDefault() {} });
        if (g.townApproach) {
          const open = Object.keys(g).filter((k) => /^(pending|audience|parley|duel|cutscene|covet|press|honour|house|chain|drop|dominion|mount|give|look|kit|bag|forge|herald)/.test(k) && g[k]);
          fail('writ-key', `the writ way did not answer its number (open ahead of it: ${open.join(', ') || 'nothing'})`);
        }
        else ok(`its gate offers "${ways[wi].label}" — and the number takes it to the hall`);
        g.pendingDiplomacy = null;
      }
      // take it, rebuild, and it is still yours; a deep town's season is its trade
      g.takeTown(t2, 'the harness takes the deep town');
      const c = (g.ascent.clients || []).find((x) => x.regionTown === deepR.town.key);
      if (!c || c.setting !== 'deep') fail('deep-client', `the deep town's client row is ${JSON.stringify(c)}`);
      g.buildPlane(); g.state = 'play';
      if (!g.planeTown || g.planeTown.liege !== 'you') fail('deep-held', 'the deep town forgot it was yours when the plane was rebuilt');
      else ok('taken, it is still yours when the plane is rebuilt (matched by its region, not its tile)');
      if (c) {
        c.population = 9;
        const y = COUNTRY.townYield({ setting: 'deep', arcana: c.arcana, population: 9 });
        const main = ind.main;
        if (!(y.stores[main] > 0) || y.stores.grain !== 0) fail('deep-yield', `a deep town of ${ind.name} yields ${JSON.stringify(y.stores)}`);
        else ok(`a deep town's season is its trade: ${COUNTRY.yieldLine(y)}`);
      }
    }
  }
}

// ---- 7. a rival's town pays by the same rule --------------------------------------
{
  const r = [...g.reach.regions.values()].find((x) => x.town && x.realm !== 'reach' && x.town.setting === 'open');
  const inc = SINEWS.regionIncome(r, 1);
  const souls = r.town.size === 'seat' ? 18 : r.town.size === 'town' ? 10 : 4;
  const y = COUNTRY.townYield({ setting: 'open', arcana: r.arcana, population: souls, artificer: SINEWS.regionArtificer(r) });   // v8.74 — and its workshop
  if (!inc.town || inc.town.coin !== y.coin) fail('symmetry', `a board region's town pays ${JSON.stringify(inc.town)}; townYield says ${y.coin}`);
  else ok(`a rival house's town on ${r.id} pays by the same townYield (¤${y.coin}) — one rule, both sides`);
}

// ---- 8. the Edge unmakes a section for every house in it -----------------------
{
  const h = g.ascent.holdings && g.ascent.holdings[0];
  if (!h) { g.grantParcel('the harness'); }
  const hold = g.ascent.holdings[0];
  hold.folds = 8;                         // the whole plane
  const regsE = regionsOf(g.reach, hold.planeId);
  const rival = (g.greatGame.lords || []).find((l) => l && !l.isPlayer);
  if (rival) { rival.holdings = new Set(regsE.map((r) => r.id)); }
  const out = g.edgeUnmakes(hold);
  if ((hold.folds | 0) !== 7) fail('edge-you', `the holding has ${hold.folds} folds after the unmaking`);
  else if (rival && !(out.struck || []).length) fail('edge-them', 'a rival standing in the section kept it');
  else ok(`the Edge unmade ${out.section}: your holding is no longer whole, and ${(out.struck || []).join(', ') || 'nobody else'} lost it too`);
}

// ---- 9. the corrected plates draw, and THE ROLL flips them ---------------------
{
  let threw = null;
  try {
    g.ascent.holdings[0].folds = 2;
    for (const page of ['stores', 'house', 'muster', 'board']) {
      g.dominionPage = page;
      const L = g.ledgerState(page);
      L.roll = false;
      for (const k of ['1', '2', '3', '4']) {
        g.ledgerKey(k);
        g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage(); g.drawLedgerHover();
      }
      g.ledgerKey('L');
      if (!L.roll) throw new Error(`L did not open the roll on ${page}`);
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      if (!(g._menuHits || []).some((h) => h.key === 'roll:toggle')) throw new Error(`the ${page} roll has no toggle pill`);
      g.ledgerKey('roll:toggle');
      if (L.roll) throw new Error(`the pill did not flip ${page} back to the ledger`);
    }
    const H = g.housePlateData();
    if (H.council.some((r) => /\+\d+%|Spell power|top speed/.test(String(r.perk)))) throw new Error('the CAPTAINS tab still prints a bonus the game does not pay');
    const B = g.boardPlateData();
    if (B.powergraph.some((r) => r.leader === 'Dominant House' || r.leader === 'Great Houses')) throw new Error('the POWERGRAPH still invents a leader');
  } catch (e) { threw = e; }
  g.dominionPage = null;
  if (threw) fail('plates', threw.message + '\n' + threw.stack);
  else ok('STORES · HOUSE · MUSTER · BOARD draw every tab from real data; L (or the pill) opens THE ROLL — the long pages — and closes it');
}

// ---- 10. v8.71 — no cap on towns; the Reach's sections are places ----------------
{
  const q = boot(SEED + 71);
  startRun(q);
  const reachRegs = regionsOf(q.reach, 'reach');
  const sects = reachRegs.slice(0, 3);
  const layouts = [];
  let taken = 0;
  for (const r of sects) {
    q.regionId = r.id;
    q.march = null;
    q.enterMarch(true);
    const m = q.march;
    const cities = m.objects.filter((o) => o.kind === 'city' && o.faction);
    layouts.push(cities.map((o) => `${o.x},${o.y}`).sort().join(' '));
    for (const c of cities) { q.takeTown(c, null); taken += 1; }
  }
  if (new Set(layouts).size !== layouts.length) fail('reach-copies', `sections of the Reach grew the same map: ${layouts.join(' | ')}`);
  else ok(`${sects.length} sections of the Reach are ${sects.length} different countries (house towns on different squares)`);
  // and a plane's open country, too
  const openR = regionsOf(q.reach, q.planeDef.id).find((r) => r.country === 'open');
  q.regionId = openR.id; q.enterCountry(null);
  for (const c of q.march.objects.filter((o) => o.kind === 'city' && o.faction)) { q.takeTown(c, null); taken += 1; }
  const rows = q.ascent.clients || [];
  const keys = new Set(rows.map((c) => c.key));
  if (rows.length !== taken || keys.size !== taken || keys.has(null)) fail('town-cap', `took ${taken} towns; the roll holds ${rows.length} rows, ${keys.size} distinct keys`);
  else ok(`took ${taken} towns across three Reach sections and a plane's open country — the roll holds all ${rows.length}, each by its own key`);

  // the save keeps them, and keeps their arms
  const st = JSON.parse(JSON.stringify(q.serializeRun()));
  const h = boot(SEED + 71);
  startRun(h);
  h.deserializeRun(st);
  const heldSites = Object.values(h.marchBook).flatMap((m) => m.objects.filter((o) => o.liege === 'you'));
  if ((h.ascent.clients || []).length !== taken) fail('town-save', `the load holds ${(h.ascent.clients || []).length} of ${taken} towns`);
  else if (heldSites.some((o) => !o.faction || o.faction.id !== 'you')) fail('town-arms', 'a held town came back from the save without your arms');
  else ok(`the save keeps all ${taken} — and each held town still flies your arms after the load`);

  // an old save: two copies of one town, both under your arms, one row
  const z = boot(SEED + 72);
  startRun(z);
  const mk = () => ({ depth: 2, w: 4, h: 4, objects: [{ kind: 'city', x: 9, y: 9, name: 'Copy Ford', liege: 'you' }] });
  z.marchBook = { 'reach:0,0': mk(), 'reach:1,0': mk() };
  z.ascent.clients = [{ name: 'Copy Ford', x: 9, y: 9 }];
  const found = z.reconcileClients();
  const zk = new Set(z.ascent.clients.map((c) => c.key));
  if (found !== 1 || z.ascent.clients.length !== 2 || zk.size !== 2) fail('migrate', `an old save's lost town: found ${found}, rows ${z.ascent.clients.length}, keys ${[...zk].join(', ')}`);
  else ok('an old save\'s town that came over unwritten is entered on load (one found, two rows, two keys)');

  // the open country is the plane's, and the screen says so
  const said = [];
  const ctx = q.ctx;
  const ft = ctx.fillText;
  ctx.fillText = function (t, ...a) { said.push(String(t)); return ft && ft.call(this, t, ...a); };
  q.regionId = openR.id; q.enterCountry(null);
  said.length = 0; q.drawMarch();
  const inCountry = said.join(' | ');
  q.regionId = sects[0].id; q.march = null; q.enterMarch(true);
  said.length = 0; q.drawMarch();
  const onReach = said.join(' | ');
  ctx.fillText = ft;
  const pname = (PLANES.find((p) => p.id === openR.realm) || {}).name;
  if (/INTERPLANAR|leads down/.test(inCountry) || !/OPEN COUNTRY/.test(inCountry)) fail('country-label', 'the open country still wears the March\'s heading');
  else if (!/INTERPLANAR MARCH/.test(onReach)) fail('reach-label', 'the Reach lost its own heading');
  else ok(`the open country's heading names its plane (${pname} — THE OPEN COUNTRY); the Reach keeps THE INTERPLANAR MARCH`);
}

console.log(problems.length ? `${problems.length} failing` : 'country harness: 0 failing');
process.exit(problems.length ? 1 : 0);
