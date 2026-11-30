// tools/works_harness.mjs
// ============================================================================
// THE GAMUT OF WORKS, AND THE FREESTANDING FORTS (v11.50,
// _out/graft_wrights_gamut_v1150.py, _out/graft_wrights_orders_v1150.py,
// _out/graft_game_works_v1150.py).
//
// On a real March:
//   1. wrights.selfCheck() (the gates, the forts, orders, pillage);
//   2. a March's plane sets the exotics: Ember's ground takes a cinder-kiln,
//      the Material Steppe's does not;
//   3. `o` orders the nearest band to the rider's square; `o` again, to
//      fortify it; the band walks there and raises a stockade; a third `o` on
//      a fresh order releases them;
//   4. a stockade bars a rival house's field host (it never stands on it),
//      where the same host without the fort walks straight over;
//   5. a hostile column on your grown works burns them back a stage;
//   6. a ley-node pays you essence a season; a rival's shade-garden pays its
//      house's bank;
//   7. the forts and the new marks draw; LOOK names a fort;
//   8. the trainer's card says how many beasts the stalls hold;
//   9. a click on the small Speculum opens the governor view.
//
//   node --import ./tools/register_hooks.mjs tools/works_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const WRIGHTS = await import('../live/src/wrights.js');
const OSTLERS = await import('../live/src/ostlers.js');
const { regionsOf } = await import('../live/src/reach.js');
const { moveCost, objectAt } = await import('../live/src/overworld.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('works harness');
{ const s = WRIGHTS.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 wrights.js self-check (gates, forts, orders, pillage)'); }

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  return g;
}
function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const towns = g.march.objects.filter((o) => (o.kind === 'city' || o.kind === 'town') && o.faction && !o.gone);
    if (towns.length >= 2) { g.state = 'march'; return towns; }
  }
  return null;
}

const g = boot(11500);
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
const towns = onMarch(g);
if (!towns) { fail('0 march', 'no March with two towns'); process.exit(1); }
const m = g.march;
const key = g.marchKeyNow();
if (!g.marchBook) g.marchBook = {};
if (!Object.values(g.marchBook).includes(m)) g.marchBook[key] = m;
const home = towns[0];
home.liege = 'you'; home.townKey = home.townKey || `${key}@${home.x},${home.y}`;
m.seen = m.seen || [];
for (let y = 0; y < m.h; y++) { m.seen[y] = m.seen[y] || []; for (let x = 0; x < m.w; x++) m.seen[y][x] = true; }
const pass = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && moveCost(m, x, y) != null && !objectAt(m, x, y);
const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);

// ---- 2. the plane sets the exotics ----
{
  const was = m.planeId;
  m.planeId = 'fire';
  const ember = g.arcanaOfMarch(m);
  m.planeId = 'material';
  const verdure = g.arcanaOfMarch(m);
  m.planeId = was;
  const kilnE = WRIGHTS.jobFor('sand', null, 'improve', 'kiln', false, { arcana: ember });
  const kilnM = WRIGHTS.jobFor('sand', null, 'improve', 'kiln', false, { arcana: verdure });
  if (ember !== 'ember' || verdure !== 'verdure') fail('2 arcana', `fire ${ember}, material ${verdure}`);
  else if (!kilnE || kilnM) fail('2 kiln', `Ember ${!!kilnE}, Steppe ${!!kilnM}`);
  else ok('2 the Ember Wastes\' ground takes a cinder-kiln; the Material Steppe\'s (verdure) does not');
}

// ---- 3. o: work this square, again to fortify, the stockade raised ----
let fortAt = null;
{
  g.coin = 500; g.stores = g.stores || {}; g.stores.iron = 60;
  g.wrights = [];
  const band = g.raiseWrights(home, 'hedge');
  // an open square two to four steps from the town, out of its fat cross if we can
  let spot = null;
  for (let r = 3; r <= 6 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
    const x = home.x + dx, y = home.y + dy;
    if (pass(x, y) && m.tiles[y][x] === 'plains' && !WRIGHTS.workAt(m, x, y)) spot = { x, y };
  }
  if (!band || !spot) fail('3 setup', `band ${!!band}, spot ${!!spot}`);
  else {
    m.x = spot.x; m.y = spot.y;
    pressKey('o');
    const first = band.order && { ...band.order };
    pressKey('o');
    const second = band.order && { ...band.order };
    let k = 0;
    while (k++ < 400 && !((WRIGHTS.workAt(m, spot.x, spot.y) || {}).fort > 0)) { band.tools = Math.max(band.tools | 0, 3); g.tickWrights(); }
    const w = WRIGHTS.workAt(m, spot.x, spot.y);
    if (!first || first.fort || first.x !== spot.x) fail('3 o', `first order ${JSON.stringify(first)}`);
    else if (!second || !second.fort) fail('3 oo', `second order ${JSON.stringify(second)}`);
    else if (!w || (w.fort | 0) !== 1 || w.by !== 'you') fail('3 stockade', `after ${k} steps the square holds ${JSON.stringify(w)}`);
    else if (band.order) fail('3 done', 'the order outlived its stockade');
    else {
      pressKey('o');   // a fresh order: a work beside the stockade's palisade
      const fresh = band.order && { ...band.order };
      pressKey('o');   // fortify: a fort is waywardens' work, so the hedgewrights are released
      const msg = (g.marchMsg && (g.marchMsg.text || g.marchMsg)) || '';
      if (!fresh || fresh.fort) fail('3 fresh', `a fresh o at the stockade ordered ${JSON.stringify(fresh)}`);
      else if (band.order) fail('3 release', `asking hedgewrights for a fort left ${JSON.stringify(band.order)}`);
      else { fortAt = spot; ok(`3 o orders the band to the rider's square, o again to fortify; a stockade stands at ${spot.x},${spot.y} after ${k} steps; asked for a fort, hedgewrights are released (${String(msg).slice(0, 60)})`); }
    }
  }
}

// ---- 4. a stockade bars a rival field host ----
{
  // a straight run of seven open squares; the host at one end, the rider at the other
  let run = null;
  for (let y = 1; y < m.h - 1 && !run; y++) for (let x = 1; x + 6 < m.w - 1 && !run; x++) {
    let all = true;
    for (let i = 0; i <= 6; i++) if (!pass(x + i, y) || WRIGHTS.workAt(m, x + i, y)) all = false;
    if (all) run = { x, y };
  }
  const trial = (withFort) => {
    const fx = run.x + 1, fy = run.y;
    if (withFort) m.works[WRIGHTS.keyOf(fx, fy)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 1, by: 'you' };
    else delete m.works[WRIGHTS.keyOf(fx, fy)];
    m.x = run.x + 6; m.y = run.y;
    const host = { id: `rival_army:${lord.id}:test${withFort ? 1 : 0}`, kind: 'rival_army', owner: lord.id, ownerName: lord.name, color: '#a83232',
      march: key, x: run.x, y: run.y, tx: m.x, ty: m.y, strength: 3, arms: lord.arms, days: m.day | 0 };
    g.caravans = [host];
    m._caravanDay = m.day;
    let onFort = false;
    for (let i = 0; i < 8; i++) { g.tickCaravans(); if (host.x === fx && host.y === fy) onFort = true; }
    delete m.works[WRIGHTS.keyOf(fx, fy)];
    g.caravans = [];
    return onFort;
  };
  if (!run) fail('4 setup', 'no straight run of seven open squares');
  else {
    const barred = trial(true), open = trial(false);
    if (barred) fail('4 bar', `${lord.name}'s host stood on your stockade`);
    else if (!open) fail('4 control', 'without the stockade the host never crossed that square either (the test proves nothing)');
    else ok(`4 a stockade bars ${lord.name}'s field host (it steps round); without it the host walks straight over the same square`);
  }
}

// ---- 5. pillage ----
{
  let spot = null;
  for (let y = 0; y < m.h && !spot; y++) for (let x = 0; x < m.w && !spot; x++) if (pass(x, y) && m.tiles[y][x] === 'plains' && !WRIGHTS.workAt(m, x, y)) spot = { x, y };
  m.works[WRIGHTS.keyOf(spot.x, spot.y)] = { imp: 'furrow', stage: 1, seasons: 0, road: 0, by: 'you' };
  const host = { id: 'bandit:test', kind: 'bandit', owner: null, ownerName: 'Bandits', x: spot.x, y: spot.y };
  let hit = null;
  for (let t = 0; t < 80 && !hit; t += 2) { m._caravanTick = t; hit = g.columnPillages(m, host); }
  const w = WRIGHTS.workAt(m, spot.x, spot.y);
  if (!hit || !w || (w.stage | 0) !== 0) fail('5 pillage', `hit ${JSON.stringify(hit)}, work ${JSON.stringify(w)}`);
  else ok(`5 bandits on your water-meadow put it to the torch: ${hit.was} -> ${hit.now}`);
  delete m.works[WRIGHTS.keyOf(spot.x, spot.y)];
}

// ---- 6. the essence of the works ----
{
  const free = [];
  for (let y = 0; y < m.h && free.length < 2; y++) for (let x = 0; x < m.w && free.length < 2; x++) if (pass(x, y) && !WRIGHTS.workAt(m, x, y)) free.push({ x, y });
  m.works[WRIGHTS.keyOf(free[0].x, free[0].y)] = { imp: 'leystone', stage: 1, seasons: 0, road: 0, by: 'you' };
  m.works[WRIGHTS.keyOf(free[1].x, free[1].y)] = { imp: 'gloam', stage: 1, seasons: 0, road: 0, by: lord.id };
  const e0 = g.essence | 0, b0 = lord.essenceBank || 0;
  g.wrightsSeason();
  const de = (g.essence | 0) - e0, db = (lord.essenceBank || 0) - b0;
  if (de < 2) fail('6 mine', `a ley-node paid ${de}`);
  else if (!(db >= 1)) fail('6 rival', `a rival's shade-garden paid its bank ${db}`);
  else ok(`6 a ley-node pays you ${de} essence a season; ${lord.name}'s shade-garden pays its bank ${db}`);
  delete m.works[WRIGHTS.keyOf(free[0].x, free[0].y)];
  delete m.works[WRIGHTS.keyOf(free[1].x, free[1].y)];
}

// ---- 7. drawn; LOOK names a fort ----
{
  const drawn = [];
  const ctx = g.ctx;
  const ft = ctx.fillText, sr = ctx.strokeRect;
  let rects = 0;
  ctx.fillText = function (s, ...a) { drawn.push(String(s)); return ft && ft.call(this, s, ...a); };
  ctx.strokeRect = function (...a) { rects++; return sr && sr.call(this, ...a); };
  const spot = fortAt || { x: 1, y: 1 };
  if (!WRIGHTS.workAt(m, spot.x, spot.y)) m.works[WRIGHTS.keyOf(spot.x, spot.y)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 2, by: 'you' };
  let mill = null;
  for (let y = 0; y < m.h && !mill; y++) for (let x = 0; x < m.w && !mill; x++) if (pass(x, y) && !WRIGHTS.workAt(m, x, y)) mill = { x, y };
  m.works[WRIGHTS.keyOf(mill.x, mill.y)] = { imp: 'windmill', stage: 0, seasons: 0, road: 0, by: 'you' };
  let err = null;
  try { g.drawMarchWorks(ctx, m, 0, 0, 16); } catch (e) { err = e; }
  ctx.fillText = ft; ctx.strokeRect = sr;
  const look = WRIGHTS.describe(m, spot.x, spot.y) || '';
  if (err) fail('7 draw', String(err && err.stack || err));
  else if (!rects) fail('7 fort', 'no palisade drawn');
  else if (!drawn.includes('X')) fail('7 mark', `the windmill's mark not drawn (${drawn.join(' ')})`);
  else if (!/stockade|fort/.test(look) || !/barring/.test(look)) fail('7 look', look);
  else ok(`7 the fort draws as a palisade, the windmill its mark; LOOK: "${look}"`);
  delete m.works[WRIGHTS.keyOf(mill.x, mill.y)];
}

// ---- 8. the trainer's card counts the stalls ----
{
  const g2 = boot(11501);
  g2.state = 'play';
  const stalls = MOUNTS.slice(2, 5).filter((x) => x.id !== g2.mount.id).map((mount) => ({ mount, price: null }));
  g2.trainer = { x: g2.player.x + 1, y: g2.player.y, offer: stalls[0].mount, used: false, ordeal: { stages: [], approachable: true }, stageIdx: 0, msg: null, msgTtl: 0, houseId: null, stalls };
  const drawn = [];
  const ft = g2.ctx.fillText;
  g2.ctx.fillText = function (s, ...a) { drawn.push(String(s)); return ft && ft.call(this, s, ...a); };
  let err = null;
  try { g2.drawTrainerOffer(); } catch (e) { err = e; }
  g2.ctx.fillText = ft;
  const line = drawn.find((s) => /in the stalls/.test(s));
  if (err) fail('8 draw', String(err && err.stack || err));
  else if (!line || !line.startsWith(`${stalls.length} in the stalls`)) fail('8 card', `card lines: ${drawn.join(' | ')}`);
  else ok(`8 the trainer's card reads "${line}"`);
  void OSTLERS;
}

// ---- 9. the Speculum click ----
{
  const g3 = boot(11502);
  g3.state = 'play';
  const realm = g3.realmHere();
  g3.specula = g3.specula || {};
  try { const PANO = await import('../live/src/panorama.js'); if (PANO.grant) PANO.grant(g3.specula, realm); } catch (_) { /* below */ }
  const PANO = await import('../live/src/panorama.js');
  if (!PANO.holds(g3.specula, realm)) {
    if (Array.isArray(g3.specula)) g3.specula.push(realm); else g3.specula[realm] = true;
  }
  let err = null;
  try { g3.drawSpeculum(600, 300, 120, 90); } catch (e) { err = e; }
  const S = g3._speculumRect;
  if (err || !S) fail('9 rect', `held ${PANO.holds(g3.specula, realm)}, err ${err}`);
  else {
    const cx = S.x + S.w / 2, cy = S.y + S.h / 2;
    const r = g3.canvas.getBoundingClientRect ? g3.canvas.getBoundingClientRect() : { left: 0, top: 0, width: g3.vw, height: g3.vh };
    const sx = (r.width || g3.vw) / g3.vw, sy = (r.height || g3.vh) / g3.vh;
    g3.onPointerDown({ pointerId: 1, button: 0, clientX: (r.left || 0) + cx * sx, clientY: (r.top || 0) + cy * sy, offsetX: cx, offsetY: cy, preventDefault() {} });
    if (g3.state !== 'atlas' || g3.atlasScale !== 'speculum' || g3.alephSpecRealm !== realm) fail('9 click', `state ${g3.state}, scale ${g3.atlasScale}, realm ${g3.alephSpecRealm}`);
    else ok(`9 a click on the small Speculum opens the governor view of ${realm}`);
  }
}

console.log(problems.length ? `works harness: ${problems.length} problem(s)` : 'works harness: the gamut is built, the forts stand and bar');
process.exit(problems.length ? 1 : 0);
