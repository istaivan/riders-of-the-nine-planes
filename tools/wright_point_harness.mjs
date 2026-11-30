// tools/wright_point_harness.mjs
// ============================================================================
// v11.60 — point a wright band, and a nest band's torch.
//
//   1. wrights.selfCheck and nests.selfCheck (a nest id burns one stage; a
//      house does not burn its own; a ward holds; the owner string is a nest).
//   2. g orders the seen square under the pointer. o, with the pointer
//      elsewhere, orders the square under the rider, then fortifies it.
//   3. g on fog, and g with no pointer, leave that order where it is.
//   4. g on a town of yours orders its walls.
//   5. a nest band steps onto a house furrow and burns it one stage, by the
//      same pillage and the same odds. A ward on the same call does not burn.
//
//   node --import ./tools/register_hooks.mjs tools/wright_point_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const WRIGHTS = await import('../live/src/wrights.js');
const NESTS = await import('../live/src/nests.js');
const { regionsOf } = await import('../live/src/reach.js');
const { moveCost, objectAt } = await import('../live/src/overworld.js');
const { claimParcel } = await import('../live/src/ascent.js');
const CARAVANS = await import('../live/src/caravans.js');
const { hashKey, seededRng } = await import('../live/src/wonders.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('wright point harness');
const _wv = String(VERSION).split('.');
const _wMaj = parseInt(_wv[0], 10), _wMin = parseInt(_wv[1], 10);
if (!(_wMaj > 11 || (_wMaj === 11 && _wMin >= 60))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);   // V1162_WRIGHT_PIN

{
  const s = WRIGHTS.selfCheck();
  if (s.length) fail('1 wrights', s.join('; ')); else ok('1 wrights.js self-check, nest torch included');
  const n = NESTS.selfCheck();
  if (n.length) fail('1 nests', n.join('; ')); else ok('1 nests.js self-check, pillage owner included');
  if (NESTS.pillageOwner({ id: 'nest:9' }) !== 'nest:nest:9') fail('1 owner', NESTS.pillageOwner({ id: 'nest:9' }));
  else if (WRIGHTS.PILLAGE_ODDS !== 0.25) fail('1 odds', String(WRIGHTS.PILLAGE_ODDS));
  else ok('1 one owner string, one odds');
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
    const towns = g.march.objects.filter((o) => (o.kind === 'city' || o.kind === 'town') && !o.gone);
    if (towns.length >= 2) { g.state = 'march'; return towns; }
  }
  return null;
}

const g = boot(11600);
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
const towns = onMarch(g);
const m = g.march;
if (!towns || !m) { fail('0 march', 'no March with two towns'); process.exit(1); }

function seenAt(x, y, on) {
  if (!m.seen) m.seen = Array.from({ length: m.h }, () => Array(m.w).fill(false));
  if (!m.seen[y]) m.seen[y] = [];
  m.seen[y][x] = on;
}
function plains(x, y) {
  return x >= 0 && y >= 0 && x < m.w && y < m.h && m.tiles[y] && m.tiles[y][x] === 'plains'
    && moveCost(m, x, y) != null && !objectAt(m, x, y);
}

const home = towns[0];
home.liege = 'you';
home.wallStage = 0;
g.coin = 500;
g.stores = g.stores || {};
g.stores.iron = 40;
g.wrights = [];
const band = g.raiseWrights(home, 'hedge');
if (!band) fail('2 band', 'no hedgewrights raised');

let pointed = null;
for (let y = 0; y < m.h && !pointed; y++) for (let x = 0; x < m.w && !pointed; x++) {
  if (!plains(x, y)) continue;
  if (Math.abs(x - m.x) + Math.abs(y - m.y) < 3) continue;
  if (Math.abs(x - home.x) + Math.abs(y - home.y) < 1) continue;
  pointed = { x, y };
}
let under = null;
for (let y = 0; y < m.h && !under; y++) for (let x = 0; x < m.w && !under; x++) {
  if (!plains(x, y)) continue;
  if (pointed && x === pointed.x && y === pointed.y) continue;
  if (x === home.x && y === home.y) continue;
  under = { x, y };
}

if (!band || !pointed || !under) fail('2 squares', `band ${!!band} point ${!!pointed} under ${!!under}`);
else {
  seenAt(pointed.x, pointed.y, true);
  g.hoverTile = { x: pointed.x, y: pointed.y };
  g.state = 'march';
  pressKey('g');
  const atPoint = band.order && { x: band.order.x, y: band.order.y, fort: !!band.order.fort, town: !!band.order.town };
  if (!atPoint || atPoint.x !== pointed.x || atPoint.y !== pointed.y || atPoint.fort || atPoint.town) {
    fail('2 g', `order ${JSON.stringify(atPoint)} wanted ${pointed.x},${pointed.y}; ${g.marchMsg && g.marchMsg.text}`);
  } else ok(`2 g orders the band to the seen square under the pointer (${pointed.x},${pointed.y})`);

  m.x = under.x; m.y = under.y;
  seenAt(under.x, under.y, true);
  pressKey('o');
  const atRider = band.order && { x: band.order.x, y: band.order.y, fort: !!band.order.fort };
  if (!atRider || atRider.x !== under.x || atRider.y !== under.y || atRider.fort) {
    fail('3 o', `with the pointer still on ${pointed.x},${pointed.y}, o ordered ${JSON.stringify(atRider)}`);
  } else {
    pressKey('o');
    if (!band.order || !band.order.fort || band.order.x !== under.x) fail('3 fort', JSON.stringify(band.order));
    else ok(`3 o ignores the pointer and orders ${under.x},${under.y}; o again fortifies it`);
  }

  const kept = band.order && { ...band.order };
  let fog = null;
  for (let y = 0; y < m.h && !fog; y++) for (let x = 0; x < m.w && !fog; x++) {
    if (!plains(x, y)) continue;
    if (kept && x === kept.x && y === kept.y) continue;
    fog = { x, y };
  }
  if (!fog) fail('4 fog', 'no square to hide');
  else {
    seenAt(fog.x, fog.y, false);
    g.hoverTile = fog;
    pressKey('g');
    const same = band.order && kept && band.order.x === kept.x && band.order.y === kept.y && !!band.order.fort === !!kept.fort;
    const said = g.marchMsg && g.marchMsg.text || '';
    if (!same) fail('4 fog', `the fog order moved the band to ${JSON.stringify(band.order)}`);
    else if (!/fog/.test(said)) fail('4 fog-line', said);
    else ok('4 g on fog leaves the order, and says the square is in the fog');
    g.hoverTile = null;
    pressKey('g');
    const still = band.order && band.order.x === kept.x && band.order.y === kept.y;
    if (!still) fail('4 none', JSON.stringify(band.order));
    else if (!/Point at a square/.test(g.marchMsg && g.marchMsg.text || '')) fail('4 none-line', g.marchMsg && g.marchMsg.text);
    else ok('4 g with no pointer leaves the order');
  }

  seenAt(home.x, home.y, true);
  g.hoverTile = { x: home.x, y: home.y };
  pressKey('g');
  if (!band.order || !band.order.town || band.order.x !== home.x || band.order.y !== home.y) {
    fail('5 town', `${JSON.stringify(band.order)} ${g.marchMsg && g.marchMsg.text}`);
  } else ok(`5 g on ${home.name || 'the town'} orders its walls`);
}

// ---- a nest band burns the furrow it steps onto; a ward does not ----
{
  m.objects = (m.objects || []).filter((o) => !o || o.kind !== 'nest');
  m._nestsSeeded = true;
  m._nestDay = m.day | 0;
  const nestTowns = g.nestTownsHere();
  const occupied = (x, y) => (m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y);
  const stepOk = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && moveCost(m, x, y) != null
    && !(x === m.x && y === m.y) && !occupied(x, y) && !g.raidersAt(x, y);
  let picked = null;
  for (let y = 1; y < m.h - 1 && !picked; y++) for (let x = 1; x < m.w - 1 && !picked; x++) {
    if (m.tiles[y][x] !== 'plains' || occupied(x, y)) continue;
    const tg = NESTS.bandTarget({ x, y }, { x: m.x, y: m.y }, nestTowns);
    if (!tg || tg.kind !== 'town') continue;
    if (Math.abs(x - tg.x) + Math.abs(y - tg.y) <= 1) continue;
    const s = CARAVANS.stepToward(x, y, tg.x, tg.y, stepOk);
    if (!s || m.tiles[s.y][s.x] !== 'plains' || occupied(s.x, s.y)) continue;
    picked = { x, y, to: s };
  }
  if (!picked) fail('6 step', 'no open step from a band toward a town');
  else {
    const nest = { id: 'nest:harness', species: 'gnolls', name: 'Ash Kraal', bands: [], strength: 12, nextBand: 99999, seq: 0 };
    const b = { id: 'nest:harness:b1', x: picked.x, y: picked.y, strength: 4, stuck: 0 };
    nest.bands.push(b);
    m.objects.push({ kind: 'nest', x: picked.x, y: picked.y, nest, name: nest.name });
    // the nest object now stands on the band's start, which would block a later step back; the step off it is what we want
    const again = CARAVANS.stepToward(b.x, b.y, NESTS.bandTarget(b, { x: m.x, y: m.y }, g.nestTownsHere()).x,
      NESTS.bandTarget(b, { x: m.x, y: m.y }, g.nestTownsHere()).y, (x, y) => stepOk(x, y));
    const to = again || picked.to;
    m.works = m.works || {};
    m.works[WRIGHTS.keyOf(to.x, to.y)] = { imp: 'furrow', stage: 1, seasons: 0, road: 0, by: 'you' };
    let win = 0;
    for (let t = 2; t < 800; t += 2) {
      const roll = seededRng(hashKey(`pillage:${b.id}:${t}:${g.runSeed | 0}`))();
      if (roll < WRIGHTS.PILLAGE_ODDS) { win = t; break; }
    }
    if (!win) fail('6 roll', 'no even tick burned within 800');
    else {
      seenAt(to.x, to.y, true);
      m._nestTick = win - 1;
      g.tickNests();
      const w = WRIGHTS.workAt(m, to.x, to.y);
      const stood = b.x === to.x && b.y === to.y;
      if (!stood) fail('6 stood', `band at ${b.x},${b.y}, furrow at ${to.x},${to.y}`);
      else if (!w || (w.stage | 0) !== 0) fail('6 burn', `work ${JSON.stringify(w)}`);
      else ok(`6 the gnolls step onto ${to.x},${to.y} and burn the water-meadow back to a furrow`);
      const ward = { imp: null, stage: 0, seasons: 0, road: WRIGHTS.WARDED, by: 'you' };
      m.works[WRIGHTS.keyOf(to.x, to.y)] = ward;
      const held = g.torchWorks(m, to.x, to.y, NESTS.pillageOwner(nest), `pillage:${b.id}:${win}:${g.runSeed | 0}`, true, 'The gnolls of Ash Kraal put');
      if (held || (m.works[WRIGHTS.keyOf(to.x, to.y)].road | 0) !== WRIGHTS.WARDED) fail('6 ward', JSON.stringify(held));
      else ok('6 the same call leaves a warded way');
      m.works[WRIGHTS.keyOf(to.x, to.y)] = { imp: 'furrow', stage: 1, seasons: 0, road: 0, by: 'you' };
      const own = g.torchWorks(m, to.x, to.y, 'you', `pillage:${b.id}:${win}:${g.runSeed | 0}`, true, 'You put');
      if (own || (WRIGHTS.workAt(m, to.x, to.y).stage | 0) !== 1) fail('6 own', JSON.stringify(own));
      else ok('6 a house does not burn its own furrow on a roll that would burn');
      delete m.works[WRIGHTS.keyOf(to.x, to.y)];
    }
  }
}

if (problems.length) {
  console.log(`wright point harness: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('wright point harness: point the band, and the nest burns one stage');
