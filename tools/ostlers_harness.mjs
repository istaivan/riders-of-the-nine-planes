// tools/ostlers_harness.mjs
// ============================================================================
// THE OSTLERS' STALLS (v11.49, _out/graft_ostlers_v1149.py).
//
//   1. ostlers.selfCheck() (stock sizes fall away, six is rare; no ridden
//      breed; distinct; depletion);
//   2. a plane trainer whose beast the rider already rides offers another;
//   3. a trainer with several in the stalls opens the menu by T; 2 picks the
//      second beast and its comparison pane opens;
//   4. y buys her: she leaves the stalls, the rail stays open with the rest,
//      and the next is offered; the last sale empties it;
//   5. a road stable on the March keeps stalls too, sells down, and its offer
//      and stalls ride the save.
//
//   node --import ./tools/register_hooks.mjs tools/ostlers_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const OSTLERS = await import('../live/src/ostlers.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('ostlers harness');
{ const s = OSTLERS.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 ostlers.js self-check'); }

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  return g;
}
/** A trainer beside the rider, its ordeal already cleared. */
function railBeside(g, stalls) {
  const t = { x: g.player.x + 1, y: g.player.y, offer: stalls ? stalls[0].mount : MOUNTS[3], used: false,
    ordeal: { stages: [], approachable: true }, stageIdx: 0, msg: null, msgTtl: 0, houseId: null };
  if (stalls) t.stalls = stalls.map((s) => ({ ...s }));
  g.trainer = t;
  g.essence = 5000;
  return t;
}

// ---- 2. never the breed the rider rides ----
{
  const g = boot(11490);
  const t = railBeside(g);
  t.offer = { ...g.mount };   // the rail was made with the very breed the rider rides
  g.tryTrainer();
  const offered = (g.pendingTrade && g.pendingTrade.offer) || (g.ostlerMenu && t.offer) || t.offer;
  if (!t.stalls || t.stalls.some((s) => s.mount.id === g.mount.id)) fail('2 stalls', 'the stalls hold the breed the rider rides');
  else if (offered && offered.id === g.mount.id) fail('2 offer', 'the rail still offers the rider\'s own breed');
  else ok(`2 a rail made with the rider's own breed (${g.mount.name}) offers ${offered.name} instead (${t.stalls.length} in the stalls)`);
}

// ---- 3 + 4. the menu, a pick, the sale, depletion ----
{
  const g = boot(11491);
  const three = MOUNTS.slice(4, 7).map((m) => ({ mount: m, price: null }));
  const t = railBeside(g, three);
  g.tryTrainer();
  const menu = !!g.ostlerMenu;
  pressKey('2');
  const pane = g.pendingTrade;
  const picked = pane && pane.offer && pane.offer.id;
  pressKey('y');
  const afterOne = (t.stalls || []).map((s) => s.mount.id);
  const nextOffer = t.offer && t.offer.id;
  const openAfter = !t.used;
  // buy the rest, one by one
  let guard = 0;
  while (!t.used && guard++ < 6) {
    g.tryTrainer();
    if (g.ostlerMenu) pressKey('1');
    if (g.pendingTrade) pressKey('y');
  }
  if (!menu) fail('3 menu', 'T did not open the stalls for three beasts');
  else if (picked !== MOUNTS[5].id) fail('3 pick', `2 picked ${picked}, not ${MOUNTS[5].id}`);
  else if (afterOne.includes(MOUNTS[5].id) || afterOne.length !== 2) fail('4 sale', `after one sale the stalls hold ${afterOne.join(',')}`);
  else if (!openAfter || nextOffer !== afterOne[0]) fail('4 next', `rail open ${openAfter}, next offer ${nextOffer}`);
  else if (!t.used || (t.stalls || []).length) fail('4 empty', `after buying them all: used ${t.used}, ${(t.stalls || []).length} left`);
  else ok(`3 T opens the stalls (3 beasts); 2 picks the ${MOUNTS[5].name} and its pane opens. 4 bought: 2 remain and the next is offered; bought out, the rail is spent`);
}

// ---- 5. a road stable on the March, and the save ----
{
  const g = boot(11492);
  let node = null;
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    node = (g.march.objects || []).find((o) => o && o.kind === 'stable' && !o.used);
    if (node) break;
  }
  if (!node) fail('5 setup', 'no road stable on any March');
  else {
    g.state = 'march';
    node.stalls = null;
    const stalls = g.ostlerStalls(node, true);
    const n0 = stalls.length;
    const first = node.offer && node.offer.id;
    g.ostlerSold({ x: node.x, y: node.y, offer: node.offer, node });
    const n1 = (node.stalls || []).length;
    const payload = JSON.parse(JSON.stringify(g.serializeRun()));
    const dst = boot(11493);
    dst.deserializeRun(payload);
    const again = Object.values(dst.marchBook || {}).flatMap((m) => (m && m.objects) || []).find((o) => o && o.kind === 'stable' && o.x === node.x && o.y === node.y);
    if (!n0 || stalls.some((s) => s.mount.id === g.mount.id)) fail('5 stalls', `a road stable stocked ${n0} (or the rider's breed)`);
    else if (n1 !== n0 - 1 || (n1 === 0) !== !!node.used) fail('5 sale', `${n0} -> ${n1}, used ${node.used}`);
    else if (!again || (again.stalls || []).length !== n1 || (n1 && (!again.offer || again.offer.id !== node.offer.id))) fail('5 save', `after a load: ${again ? (again.stalls || []).length : 'no node'} stalls`);
    else ok(`5 a road stable keeps ${n0} (first ${first}); one sold leaves ${n1}${n1 ? ', its next offered' : ', spent'}; the stalls and offer ride the save`);
  }
}

console.log(problems.length ? `ostlers harness: ${problems.length} problem(s)` : 'ostlers harness: the stalls fill and run out');
process.exit(problems.length ? 1 : 0);
