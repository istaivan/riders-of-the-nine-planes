// tools/wrights_harness.mjs
// ============================================================================
// THE WRIGHTS, and the owed list (v11.47, _out/graft_wrights_v1147.py).
//
// On a real March:
//   1. wrights.selfCheck();
//   2. a band is raised at a town of yours by real keys at its gate, paying
//      coin and iron (its tools);
//   3. it walks, works and finishes an improvement in the town's fat cross,
//      spending tools; the town's survey counts it and its works pay more;
//      the Zig twin steps aside for improved ground;
//   4. held seasons grow it a stage;
//   5. charged to lay ways, it lays tracks toward your next town, and a way
//      costs one step;
//   6. a warded way holds against the Unmaking, and a rider on it is not caught;
//   7. a band out of tools walks home and takes fresh iron;
//   8. a rival town improves its own ground as it grows, paid from its chest;
//   9. LOOK names the works; the works and the bands draw;
//  10. bands and works ride the save;
// and the owed list:
//  11. a rival house's heir is the person who succeeds;
//  12. a ride under a Bloodwrit is fought, once a season;
//  13. a landless rider still meets the comrade road.
//
//   node --import ./tools/register_hooks.mjs tools/wrights_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const WRIGHTS = await import('../live/src/wrights.js');
const TOWNWALLS = await import('../live/src/townwalls.js');   // V1175_FIXTURE
const TW = await import('../live/src/townworks.js');
const { regionsOf } = await import('../live/src/reach.js');
const { moveCost, advanceUnmaking } = await import('../live/src/overworld.js');
const { describeMarchTile } = await import('../live/src/look.js');
const { claimParcel } = await import('../live/src/ascent.js');
const CULTURE = await import('../live/src/culture.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('wrights harness');
{
  const s = WRIGHTS.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 wrights.js self-check');
}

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
function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const towns = g.march.objects.filter((o) => (o.kind === 'city' || o.kind === 'town') && o.faction && !o.gone);
    if (towns.length >= 3) { g.state = 'march'; return towns; }
  }
  return null;
}

const g = boot(11470);
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
const towns = onMarch(g);
const m = g.march;
const key = g.marchKeyNow();
if (!towns) { fail('0 march', 'no March with three towns'); process.exit(1); }
if (!g.marchBook) g.marchBook = {};
if (!Object.values(g.marchBook).includes(m)) g.marchBook[key] = m;
const home = towns[0], second = towns.slice(1).sort((a, b) => (Math.abs(a.x - home.x) + Math.abs(a.y - home.y)) - (Math.abs(b.x - home.x) + Math.abs(b.y - home.y)))[0];
for (const t of [home, second]) { t.liege = 'you'; t.townKey = t.townKey || `${key}@${t.x},${t.y}`; }
m.seen = m.seen || [];
for (let y = 0; y < m.h; y++) { m.seen[y] = m.seen[y] || []; for (let x = 0; x < m.w; x++) m.seen[y][x] = true; }

// ---- 2. raise a band by keys at the gate -------------------------------------------------------
let band = null;
{
  g.coin = 200; g.stores = g.stores || {}; g.stores.iron = 30;
  g.approachTown(home);
  const ways = (g.townApproach && g.townApproach.ways) || [];
  const i = ways.findIndex((w) => w.id === 'wrights-hedge');
  const keyFor = (n) => (n < 9 ? String(n + 1) : n === 9 ? '0' : String.fromCharCode(97 + n - 10));
  const c0 = g.coin, i0 = g.stores.iron;
  if (i >= 0) pressKey(keyFor(i));
  band = (g.wrights || [])[0];
  if (i < 0) fail('2 way', `the gate of a town of yours offers no wrights (${ways.map((w) => w.id).join(', ')})`);
  else if (!band) fail('2 raise', 'pressing the way raised no band');
  else if (c0 - g.coin !== WRIGHTS.BANDS.hedge.coin || i0 - g.stores.iron !== WRIGHTS.BANDS.hedge.tools || band.tools !== WRIGHTS.BANDS.hedge.tools) fail('2 cost', `coin ${c0 - g.coin}, iron ${i0 - g.stores.iron}, tools ${band.tools}`);
  else ok(`2 at ${home.name}'s gate, a key raises hedgewrights for ${WRIGHTS.BANDS.hedge.coin} coin and ${WRIGHTS.BANDS.hedge.tools} iron of tools`);
}

// ---- 3. a job done; the town's works pay for it --------------------------------------------------------
let imp = null;
{
  const beforeGround = TW.surveyGround(m, home);
  const before = TW.worksOf({ setting: 'reach', population: 12, ground: beforeGround });
  let n = 0;
  const count = () => Object.values(m.works || {}).filter((w) => w.imp && w.by === 'you').length;
  while (count() === 0 && n++ < 200) g.tickWrights();
  const k = Object.keys(m.works || {}).find((kk) => m.works[kk].imp && m.works[kk].by === 'you');
  imp = k ? { k, ...m.works[k] } : null;
  const [ix, iy] = k ? k.split(',').map(Number) : [0, 0];
  const survey = TW.surveyGround(m, home);
  const after = TW.worksOf({ setting: 'reach', population: 12, ground: survey });
  const sum = (w) => Object.values(w.stores).reduce((a, b) => a + b, 0) + w.coin;
  // Twelve souls on this march fill the roads, the ford and the water. The
  // windmill stands on hills past that labour. It pays when a soul reaches it.
  let payPop = 0, afterPay = null;
  for (let pop = 1; pop <= 24; pop++) {
    const w = TW.worksOf({ setting: 'reach', population: pop, ground: survey });
    if (w.tiles.some(([id]) => String(id).includes('+'))) { payPop = pop; afterPay = w; break; }
  }
  const beforePay = payPop ? TW.worksOf({ setting: 'reach', population: payPop, ground: beforeGround }) : null;
  const fakeZ = { tw_begin: () => { throw new Error('the twin was asked'); }, tw_survey: () => {}, tw_tile: () => {}, tw_town: () => {}, tw_site: () => {} };
  let stepped = null;
  try { stepped = TW.surveyViaZig(fakeZ, m, home); } catch (e) { stepped = e; }
  if (!imp) fail('3 work', `no improvement in ${n} steps`);
  else if (!WRIGHTS.inFatCross(ix - home.x, iy - home.y)) fail('3 cross', `${imp.imp} at ${k} is outside ${home.name}'s fat cross`);
  else if (band.tools >= WRIGHTS.BANDS.hedge.tools) fail('3 tools', 'no tools were spent');
  else if (!Object.keys(survey.counts).some((id) => id.includes('+'))) fail('3 survey', 'the survey did not count the improved tile');
  else if (!payPop || sum(afterPay) <= sum(beforePay)) fail('3 works', `works at ${payPop || 'no'} souls ${beforePay ? sum(beforePay) : sum(before)} -> ${afterPay ? sum(afterPay) : sum(after)} imp ${imp.imp} terrain ${m.tiles[iy] && m.tiles[iy][ix]} worked12 ${after.tiles.map(([id, c]) => id + 'x' + c).join(',')}`);
  else if (stepped !== null) fail('3 zig', `the twin answered for improved ground (${stepped && stepped.message})`);
  else ok(`3 in ${n} steps: ${WRIGHTS.IMPROVEMENTS[imp.imp].stages[0].name} at ${k}; ${home.name}'s works at ${payPop} souls ${sum(beforePay)} -> ${sum(afterPay)}; the twin steps aside`);
}

// ---- 4. held seasons grow it ------------------------------------------------------------------------
{
  const w = m.works[imp.k];
  const def = WRIGHTS.IMPROVEMENTS[w.imp];
  let s = 0;
  while ((w.stage | 0) === 0 && s++ < 40) g.wrightsSeason();
  if ((w.stage | 0) < 1) fail('4 grow', `${def.stages[0].name} did not grow in ${s} seasons`);
  else if (s !== def.grow[0]) fail('4 pace', `grew in ${s} seasons, not ${def.grow[0]}`);
  else ok(`4 ${def.stages[0].name} grows to ${def.stages[1].name} in ${s} held seasons`);
}

// ---- 5. ways toward the next town ------------------------------------------------------------------------
{
  g.chargeWrights(home, 'ways');
  g.stores.iron = 40; band.tools = 4;
  let n = 0;
  const tracks = () => Object.values(m.works || {}).filter((w) => (w.road | 0) >= 1).length;
  while (tracks() < 3 && n++ < 400) { g.tickWrights(); if (band.tools <= 0 && band.x === home.x && band.y === home.y) g.stores.iron = 40; }
  const tk = Object.keys(m.works).find((kk) => (m.works[kk].road | 0) >= 1 && m.tiles[Number(kk.split(',')[1])][Number(kk.split(',')[0])] !== 'road');
  const [tx, ty] = tk ? tk.split(',').map(Number) : [0, 0];
  if (tracks() < 3) fail('5 ways', `${tracks()} tracks in ${n} steps`);
  else if (tk && moveCost(m, tx, ty) !== 1) fail('5 step', `a track costs ${moveCost(m, tx, ty)}`);
  else ok(`5 charged with ways, the band lays ${tracks()} tracks toward ${second.name} in ${n} steps; a track costs one step`);
}

// ---- 6. the warded way holds ------------------------------------------------------------------------------
{
  const col = (m.unmade | 0);
  let y = 0; while (y < m.h && moveCost(m, col, y) == null) y++;
  m.works[`${col},${y}`] = { imp: null, stage: 0, seasons: 0, road: WRIGHTS.WARDED, by: 'you' };
  const bareY = (y + 2) % m.h;
  const rx = m.x, ry = m.y;
  m.x = col; m.y = y;
  const caught = advanceUnmaking(m);
  const held = m.tiles[y][col] !== 'unmade';
  const bareGone = m.tiles[bareY][col] === 'unmade' || !m.works[`${col},${bareY}`];
  m.x = rx; m.y = ry;
  if (!held) fail('6 ward', 'the Unmaking took the warded tile');
  else if (caught) fail('6 caught', 'a rider on a warded way was caught');
  else if (!bareGone) fail('6 bare', 'the Unmaking spared bare ground');
  else ok('6 the Unmaking takes its column, but the warded way holds and the rider standing on it is not caught');
}

// ---- 7. out of tools: home for more -------------------------------------------------------------------------
{
  band.tools = 0; band.job = null; band.x = Math.min(m.w - 1, home.x + 3); band.y = home.y;
  g.chargeWrights(home, 'improve');
  g.stores.iron = 9;
  let n = 0;
  while (band.tools === 0 && n++ < 80) g.tickWrights();
  if (band.tools !== WRIGHTS.BANDS.hedge.tools || g.stores.iron !== 9 - WRIGHTS.BANDS.hedge.tools) fail('7 refill', `tools ${band.tools}, iron ${g.stores.iron}`);
  else ok(`7 a band out of tools walks home (${n} steps) and takes ${band.tools} iron in fresh tools`);
}

// ---- 8. a rival town improves as it grows ---------------------------------------------------------------------
{
  const rival = towns.find((t) => t.liege !== 'you');
  const lord = rival && rival.faction ? g.lordOfFaction(rival.faction) : null;
  if (!lord) fail('8 setup', 'no rival town with a house');
  else {
    lord.chest = 1000;
    const c0 = lord.chest;
    const mineOf = () => towns.filter((t) => t && t.faction && t.faction.name === lord.name && t.liege !== 'you');   // V1175_FIXTURE — the chest also raises walls
    const st0 = new Map(mineOf().map((t) => [t, TOWNWALLS.stageOf(t)]));
    for (let s = 0; s < 20; s++) g.wrightsSeason();
    let walls = 0;
    for (const [t, a0] of st0) for (let st = a0; st < TOWNWALLS.stageOf(t); st++) walls += WRIGHTS.RIVAL_COST * (st + 2);
    const theirs = Object.entries(m.works || {}).filter(([kk, w]) => w.by === lord.id && WRIGHTS.inFatCross(Number(kk.split(',')[0]) - rival.x, Number(kk.split(',')[1]) - rival.y));
    const spent = c0 - lord.chest;
    if (!theirs.length) fail('8 rival', `${rival.name} improved nothing in 20 seasons`);
    else if (spent !== theirs.reduce((n, [, w]) => n + ((w.fort | 0) > 0 ? 2 : 1) * WRIGHTS.RIVAL_COST, 0) + walls) fail('8 chest', `spent ${spent} for ${theirs.length} improvements and ${walls} of walls`);   // V1175_FIXTURE
    else ok(`8 ${rival.name} improves ${theirs.length} tiles in 20 seasons from ${lord.name}'s chest (${spent}, ${walls} of it walls), by the same function`);
  }
}

// ---- 9. LOOK and drawing -------------------------------------------------------------------------------------
{
  const [lx, ly] = imp.k.split(',').map(Number);
  // stand the rider beside the square, as LOOK names only what is near
  const rx = m.x, ry = m.y;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    if (moveCost(m, lx + dx, ly + dy) != null) { m.x = lx + dx; m.y = ly + dy; break; }
  }
  const look = describeMarchTile(g, lx, ly, {});
  m.x = rx; m.y = ry;
  let drew = null;
  try { g.drawMarchWorks(g.ctx, m, 0, 0, 16); g.drawWrights(g.ctx, m, 0, 0, 16); } catch (e) { drew = e; }
  if (!/Worked:/.test(look.detail || '')) fail('9 look', `LOOK says: ${look.detail}`);
  else if (drew) fail('9 draw', drew.message);
  else ok(`9 LOOK: "${(look.detail.match(/Worked:[^.]*\./) || [''])[0]}"; works and bands draw`);
}

// ---- 10. the save ----------------------------------------------------------------------------------------------
{
  const payload = JSON.parse(JSON.stringify(g.serializeRun()));
  const dst = boot(11471);
  dst.deserializeRun(payload);
  const book = dst.marchBook || {};
  const again = Object.values(book).find((mm) => mm && mm.works && mm.works[imp.k]);
  const b2 = (dst.wrights || [])[0];
  if (!b2 || b2.home.name !== band.home.name || b2.tools !== band.tools) fail('10 bands', 'the band did not ride the save');
  else if (!again) fail('10 works', 'the March book lost the works');
  else ok(`10 the band (${b2.tools} tools) and ${Object.keys(again.works).length} works ride the save`);
}

// ---- 11. a rival house's heir succeeds ---------------------------------------------------------------------------
{
  const lord = (g.greatGame.lords || []).find((l) => l && !l.isPlayer);
  const heir = g.heirOfHouse(lord);
  const head = g.houseHead(lord);
  const next = g.succeedHouseHead(lord, (head.gen | 0) + 1);
  const rows = g.lineagePlateData().houses;
  const row = rows.find((r) => r.id === lord.id);
  if (!heir || heir.given !== next.given) fail('11 heir', `heir ${heir && heir.given}, successor ${next.given}`);
  else if (!row || !row.heirName || row.heirName === '—') fail('11 roll', 'the HOUSES roll names no heir');
  else ok(`11 ${lord.name}'s heir on the roll (${heir.given}) is the one who succeeds; the HOUSES tab names heirs`);
}

// ---- 12. a ride under a Bloodwrit ---------------------------------------------------------------------------------
{
  const gg = g.greatGame;
  gg.seatPlayer(g.ascent);
  g.coin = 100;
  const quarry = g.customsTarget();
  CULTURE.fileWrit(g.culture, g.customsYou(), quarry, 'blood', gg.turn | 0);
  const docket0 = g.culture.docket.length, p0 = g.ascent.power | 0;
  const res = g.rideAgainstWrit();
  const again = g.rideAgainstWrit();
  const e = g.culture.docket[g.culture.docket.length - 1];
  const moved = (g.culture.docket.length > docket0 && e && e.how === 'writ') || (g.ascent.power | 0) !== p0;
  if (!res) fail('12 ride', 'the ride was refused');
  else if (again) fail('12 season', 'a second ride in one season was allowed');
  else if (!moved) fail('12 outcome', 'the field changed nothing');
  else ok(`12 riding under the writ against ${quarry.name}: outcome ${res.outcome}${res.took ? ', ground taken under the writ' : ''}; a second ride this season is refused`);
}

// ---- 13. the comrade road without land -----------------------------------------------------------------------------
{
  const g2 = boot(11472);
  const want = g2.riderSex === 'f' ? 'm' : 'f';
  const c = (g2.party || []).find((x) => x && !x.heir) || g2.party[0];
  c.sex = want; c.planesServed = 14; c.alive = true; c.hp = c.hp || 10;
  g2.match = null;
  const landless = !((g2.ascent.holdings || []).length) && !((g2.ascent.clients || []).length);
  g2.tickStores();
  if (!landless) fail('13 setup', 'the rider was not landless');
  else if (g2.comradeReady !== c.id) fail('13 comrade', 'a landless rider was not offered the comrade road');
  else ok('13 a landless rider is offered the comrade road (and keeps a family season)');
}

console.log(problems.length ? `wrights harness: ${problems.length} problem(s)` : 'wrights harness: the ground is worked and the ways hold');
process.exit(problems.length ? 1 : 0);
