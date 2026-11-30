// ============================================================================
// NEST CLAIM HARNESS — v10.99. A cleared nest's red ground is divided by the
// towns already standing. The rider receives a share only from a town they
// already hold. A cavalier who is not yet a baron may, rarely, be given the
// nest's own square as a first town. People who see it can take a hire-mark.
// A horse-rider who does arrives as a knight, with phials and food.
//
//   node --import ./tools/register_hooks.mjs tools/nestclaim_harness.mjs
// ============================================================================
import { readFileSync } from 'node:fs';
import { installDom, pressKey } from './domstub.mjs';

installDom();

const NC = await import('../live/src/nestclaim.js');
const REG = await import('../live/src/regard.js');
const { rankOfAscent } = await import('../live/src/peerage.js');
const { moveCost } = await import('../live/src/overworld.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const RV = await import('../live/src/rivals.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function text(rel) {
  return readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
}

console.log('nestclaim harness');

{
  const a = NC.selfCheck();
  if (a.length) fail('rules', a.join('; ')); else ok('rules — the ground splits, and the nest square is the first town');
  const b = REG.selfCheck();
  if (b.length) fail('regard', b.join('; ')); else ok('regard — a nest clear is gratitude, and a column does not thank its own town');
}

{
  const game = text('live/src/game.js');
  const needles = [
    ['storm calls the aftermath', 'this.afterNestFallen(o, true)'],
    ['a rival raze divides the ground', 'this.afterNestFallen(o, false)'],
    ['the nest credits the towns', "this.creditClearance('nest'"],
    ['a band is noticed', "this.creditClearance('band'"],
    ['revenge skips its own side', "this.creditClearance('revenge'"],
    ['the road can take the mark', 'this.noticeClearance('],
    ['repaint keeps the claims', 'repaintCountry(m, force)'],
    ['a horse-rider can be taken on', 'takeRivalOn(i, read)'],
    ['the first town uses the nest square', 'NC.firstTownAt(o)'],
    ['the seat is that same square', 'found ? { x: o.x, y: o.y }'],
    ['the log names that square', 'on that same square'],
    ['days in the red country are counted', 'this.noteRedDays()'],
    ['notice survives a fresh spawn', 'this.reapplyRoadNotice()'],
  ];
  const missing = needles.filter(([, s]) => !game.includes(s)).map(([n]) => n);
  if (missing.length) fail('wire', missing.join('; '));
  else ok('wire — game.js calls the one aftermath');
  if (!text('live/src/parley.js').includes('f.noticedClear')) fail('circle', 'the hire test never reads the mark');
  else ok('circle — a person who saw it can wear the plus');
  if (!text('live/src/journey.js').includes("'absorbed'") || !text('live/src/journey.js').includes("'rivalMarks'")) {
    fail('save', 'divided ground would not survive a save');
  } else ok('save — the division is kept on the march');
  const draw = text('live/src/rivals.js');
  if (!draw.includes('mm.hireMark') || !draw.includes("ctx.moveTo(hx, hy - s)")) fail('triangle', 'a willing rider has no triangle');
  else ok('triangle — the plus sits in a triangle');
}

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

function marchOf(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id;
    g.march = null;
    g.enterMarch(true);
    if (!g.march) continue;
    g.state = 'march';
    g.tickNests();
    g.repaintCountry(g.march, true);
    const nests = g.nestsHere();
    if (nests.length) return nests;
  }
  return null;
}

function towns(m) {
  return (m.objects || []).filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));
}

function cityAt(m, x, y) {
  return towns(m).find((o) => o.x === x && o.y === y) || null;
}

function emptySquare(m) {
  for (let y = 2; y < m.h - 2; y++) {
    for (let x = 2; x < m.w - 2; x++) {
      if (moveCost(m, x, y) == null) continue;
      if ((m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue;
      return [x, y];
    }
  }
  return null;
}

const g = boot(10991);
const nests = g && marchOf(g);
if (!nests) {
  fail('march', 'no march carried a nest');
} else {
  const m = g.march;
  const nest = nests[0];
  const zx = nest.x | 0, zy = nest.y | 0;
  const before = towns(m).map((t) => t);
  const mineBefore = before.filter((t) => g.nestTownIsMine(t));
  const zone = NC.zoneTiles(m, nest);
  const near = before.filter((t) => Math.max(Math.abs(t.x - zx), Math.abs(t.y - zy)) <= 9);
  const regardBefore = new Map(before.map((t) => [t, t.regard | 0]));
  const clientsBefore = (g.ascent && g.ascent.clients || []).length;
  if (!zone.some(([x, y]) => x === zx && y === zy)) fail('zone', 'the nest square was not in its own country');
  else ok(`zone — ${zone.length} red squares, and the nest stands on one of them`);

  nest.gone = true;
  nest.nest.razed = true;
  nest.nest.razedBy = 'you';
  const split = g.afterNestFallen(nest, true);
  const founded = cityAt(m, zx, zy);

  if (!split || split.tiles !== zone.length) fail('split', `divided ${split && split.tiles} squares, the zone held ${zone.length}`);
  else if (split.lines < 1) fail('split', 'no town took any ground');
  else ok(`split — ${split.lines} line${split.lines === 1 ? '' : 's'}, ${split.tiles} squares`);

  if (mineBefore.length === 0 && split.yours !== 0) fail('yours', 'the rider was given ground without holding a town on it');
  else ok(mineBefore.length === 0 ? 'yours — none of the red country comes over' : `yours — ${split.yours} squares, from towns already held`);

  let redLeft = 0;
  for (const [x, y] of zone) if (NC.isRed(m.realm[y][x])) redLeft += 1;
  if (redLeft) fail('red', `${redLeft} squares stayed red after the division`);
  else ok('red — the fallen nest is no longer a red country');

  const roseEnough = (t) => {
    const was = regardBefore.get(t) || 0;
    return (t.regard | 0) >= Math.min(8, was + 5);
  };
  const holders = (split && split.shares || []).map((share) => before.find((t) =>
    String(t.townKey || t.name || `${t.x},${t.y}`) === share.key)).filter(Boolean);
  const flat = holders.find((t) => !roseEnough(t));
  const deaf = near.find((t) => !roseEnough(t));
  if (!split) fail('grateful', 'the nest left no division to judge');
  else if (holders.length !== split.shares.length) fail('grateful', 'a share named a town that is not on the march');
  else if (flat) fail('grateful', `${flat.name} took ground and did not become grateful`);
  else if (deaf) fail('grateful', `${deaf.name} is within hearing and did not rise`);
  else ok(`grateful — ${holders.length} towns that took the ground rose, ${near.length} of them within hearing`);

  const added = (g.ascent.clients || []).length - clientsBefore;
  if (founded) {
    if (founded.x !== zx || founded.y !== zy) fail('seat', `the town stands at ${founded.x},${founded.y}, the nest stood at ${zx},${zy}`);
    else if (added !== 1) fail('seat', `founding added ${added} towns`);
    else {
      const row = g.ascent.clients[g.ascent.clients.length - 1];
      if ((row.x | 0) !== zx || (row.y | 0) !== zy) fail('seat', 'the client roll is not the nest square');
      else ok('seat — the first town stands on the square the nest stood on');
    }
    const seat = (m.absorbed || []).find((t) => t.x === zx && t.y === zy);
    if (!seat || seat.owner !== 'you') fail('seat-owner', 'the nest square was not kept for the new town');
    let pulled = 0;
    for (const [x, y] of zone) {
      if (x === zx && y === zy) continue;
      if (m.realm[y][x] !== 'you') continue;
      const owner = before.find((t) => g.nestTownIsMine(t) && Math.max(Math.abs(t.x - x), Math.abs(t.y - y))
        <= before.reduce((bd, o) => Math.min(bd, Math.max(Math.abs(o.x - x), Math.abs(o.y - y))), 1e9));
      if (!owner) pulled += 1;
    }
    if (pulled) fail('swallow', `${pulled} squares around the nest came with the new town`);
    else ok('swallow — the new town did not take the red country around it');
    const said = (g.log || []).some((line) => String(line).includes('same square'));
    if (!said) fail('said', 'the log did not say the town stands where the nest stood');
    else ok('said — the log names that same square');
  } else if (added !== 0) {
    fail('unasked', 'a town came over without the rare founding');
  } else ok('rare — this clear did not found a town');

  // A baron, or anyone who already holds a town, is not given another nest.
  const saved = JSON.parse(JSON.stringify(m.absorbed || []));
  const townCount = towns(m).length;
  if (!g.ascent.clients) g.ascent.clients = [];
  g.ascent.clients.push({ name: 'Already', x: -1, y: -1, key: 'already-a-town' });
  if (!rankOfAscent(g.ascent) && !(g.ascent.clients || []).length) fail('baron-gate', 'a held town did not count');
  const spot = emptySquare(m);
  if (!spot) fail('baron-gate', 'no empty square for a second nest');
  else {
    const decoy = {
      kind: 'nest', x: spot[0], y: spot[1], gone: true,
      nest: { id: 'decoy-nest', name: 'A Second Camp', razed: true, razedBy: 'you' },
    };
    m.objects.push(decoy);
    g.afterNestFallen(decoy, true);
    if (cityAt(m, spot[0], spot[1])) fail('baron-gate', 'a rider who already holds a town was given the nest');
    else ok('baron-gate — a held town closes the rare gift');
    m.objects = m.objects.filter((o) => o !== decoy);
  }
  g.ascent.clients.pop();
  m.absorbed = saved;
  NC.applyClaims(m);

  if (!founded) {
    const had = (g.ascent.clients || []).length;
    g.foundNestTown(nest);
    const city = cityAt(m, zx, zy);
    if (!city) fail('place', 'the nest square was left empty');
    else if (city.x !== zx || city.y !== zy) fail('place', `placed at ${city.x},${city.y}`);
    else if ((g.ascent.clients || []).length !== had + 1) fail('place', 'the client roll did not gain that one town');
    else ok('place — founding puts the town on the nest\'s own coordinates');
    let pulled = 0;
    for (const [x, y] of zone) {
      if (x === zx && y === zy) continue;
      if (m.realm[y][x] === 'you' && mineBefore.length === 0) pulled += 1;
    }
    if (pulled) fail('place-swallow', `${pulled} surrounding squares became the rider's with the town`);
    else ok('place-swallow — only the nest square comes with that town');
  }

  // A lord who has no circle yet can gain one. A grudge still refuses.
  const bare = { id: 'bare-lord', kind: 'lord', name: 'Bare', x: zx, y: zy, grudge: 0 };
  if (g.wouldHire(bare)) fail('circle-live', 'a lord already wore the circle');
  else {
    bare.noticedClear = 'nest';
    if (!g.wouldHire(bare)) fail('circle-live', 'seeing the nest did not make the lord hireable');
    else {
      bare.grudge = 2;
      if (g.wouldHire(bare)) fail('circle-live', 'a grudge kept the circle');
      else ok('circle-live — the mark appears, and a grudge still refuses');
    }
  }

  const heard = [];
  for (let i = 0; i < 12; i++) {
    heard.push({ id: `hear-${i}`, kind: 'lord', name: `Hearer ${i}`, x: zx, y: zy, grudge: 0, redDays: 2 });
  }
  const sour = { id: 'sour-lord', kind: 'lord', name: 'Sour', x: zx, y: zy, grudge: 2, redDays: 4 };
  const prevFolk = g.marchFolk;
  g.marchFolk = heard.concat([sour]);
  g.noticeClearance('nest', zx, zy);
  g.marchFolk = prevFolk;
  const hits = heard.filter((f) => f.noticedClear).length;
  if (!hits) fail('notice', 'nobody standing on the nest took the mark');
  else if (sour.noticedClear) fail('notice', 'somebody with a grudge took the mark');
  else ok(`notice — ${hits} of 12 on the nest took the mark, and the sour one did not`);

  let hired = null;
  try {
    RV.rivalsEach((i) => { if (hired == null) hired = i; });
  } catch (_) { hired = null; }
  if (hired == null) fail('hire', 'the march had no horse-rider');
  else {
    RV.rivalsMarkHire(hired);
    if (!RV.rivalsHireMarked(hired)) fail('hire', 'the triangle mark did not stick');
    else {
      g.takeRivalOn(hired, { name: 'Ser Probe', seen: true });
      const who = (g.party || []).concat(g.muster || []).find((p) => p && p.name === 'Ser Probe');
      const pack = who && who.kit && who.kit.pack || [];
      const worn = who && who.kit && who.kit.worn ? Object.values(who.kit.worn).filter(Boolean).length : 0;
      const phials = pack.filter((it) => it && it.kind === 'phial').length;
      const food = pack.some((it) => it && (it.form === 'victual' || it.form === 'draught'));
      if (!who) fail('hire', 'the rider did not join');
      else if ((who.rung | 0) !== 6) fail('hire', `joined as rung ${who.rung}`);
      else if (phials < 2 || !food || worn < 3) fail('hire', `kit worn ${worn}, phials ${phials}, food ${food}`);
      else if (RV.rivalsHireMarked(hired)) fail('hire', 'the rider stayed marked on the road');
      else ok('hire — a knight joins, mailed, with phials and food, and leaves the road');
    }
  }

  const column = { id: 'red-lord', faction: { id: 'red-house' } };
  const ownTown = { faction: { id: 'red-house' }, x: 2, y: 2, heldBy: 'red-lord' };
  const otherTown = { faction: { id: 'green-house' }, x: 8, y: 8 };
  if (!g.sameSideAsColumn(ownTown, column, { from: { x: 1, y: 1 } })) fail('skip', 'the column\'s own town was not skipped');
  else if (g.sameSideAsColumn(otherTown, column, { from: { x: 1, y: 1 } })) fail('skip', 'a different town was treated as the column\'s own');
  else if (!g.sameSideAsColumn(otherTown, column, { from: { x: 8, y: 8 } })) fail('skip', 'the town the column marched from was not skipped');
  else ok('skip — revenge does not thank its own town');
}

if (problems.length) {
  console.log(`NESTCLAIM HARNESS FAIL ${problems.length}`);
  process.exit(1);
}
console.log('NESTCLAIM HARNESS OK');
