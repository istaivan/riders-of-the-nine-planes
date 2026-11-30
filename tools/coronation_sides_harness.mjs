// ============================================================================
// CORONATION SIDES HARNESS — v11.57. A house may stand on both sides, and the
// cutscene shows how hard it leaned each way.
//
//   1. both rows are ranked by their stake (favour for you; bite against you),
//      and every house in both rows is marked so in both
//   2. a house's bite is less the more it favours you (the coalition's own rule),
//      so a two-sided house's two stakes differ
//   3. the cutscene draws the cascades at four sizes without throwing, and the
//      roads begin below the houses' keys
//   4. wrapBalanced: no line wider than asked, no more lines than the plain wrap,
//      and lines more even than the plain wrap's
//   node --import ./tools/register_hooks.mjs tools/coronation_sides_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { coronationScene } = await import('../live/src/coronation.js');
const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('coronation sides harness');
const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 4; g.movesMade = 600; g.ascent.power = 80;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'play';
  for (let t = 0; t < 200; t++) g.tickBackgroundGreatGame();
  g.greatGame.lords.filter((l) => l && !l.isPlayer && !l.ruined).slice(0, 6).forEach((l, i) => { l.favour = (l.favour | 0) + 4 + i; });
  return g;
}
const g = boot(9005);
const sc = coronationScene({ arms: g.ascent.arms, lords: g.greatGame.lords, coalition: g.myCoalition(g.myClaim()), mine: g.myClaim() });
{
  const ranked = (list) => list.every((h, i) => !i || list[i - 1].stake >= h.stake);
  const bothFor = sc.forYou.filter((h) => h.both).map((h) => h.id).sort(), bothAg = sc.against.filter((h) => h.both).map((h) => h.id).sort();
  if (!ranked(sc.forYou) || !ranked(sc.against)) fail('1 ranked', 'a row is not in descending stake');
  else if (bothFor.join() !== bothAg.join()) fail('1 marked', `two-sided marks differ: ${bothFor.length} for, ${bothAg.length} against`);
  else ok(`1 both rows ranked by stake (favour ${sc.forYou.map((h) => h.stake).join(' ')} | bite ${sc.against.map((h) => h.stake).join(' ')}); ${bothFor.length} house(s) marked on both sides in both`);
}
{
  const twoSided = sc.forYou.filter((h) => h.both).map((h) => [h, sc.against.find((a) => a.id === h.id)]);
  const lord = (id) => g.greatGame.lords.find((l) => l && l.id === id);
  const bad = twoSided.filter(([f, a]) => { const l = lord(f.id); const reluct = Math.max(0, Math.min(3, Math.floor((l.favour | 0) / 3))); return a.bite !== Math.max(1, Math.round((l.power | 0) / 8) - reluct); });
  if (!twoSided.length) ok('2 (no two-sided house on this board)');
  else if (bad.length) fail('2 bite', `${bad.length} two-sided house(s) whose bite is not power/8 less reluctance`);
  else ok(`2 a two-sided house's bite is its power / 8 less the reluctance its favour buys: e.g. ${twoSided[0][0].name}: favour ${twoSided[0][0].stake}, bite ${twoSided[0][1].stake}`);
}
{
  let threw = null, bottoms = [];
  for (const [W, H] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 600]]) {
    g.vw = W; g.vh = H;
    g.beginCoronation({ by: 'acclamation', margin: 12, rival: null });
    g.coronation.scene = sc;
    g.coronation.t = 30;
    try { g.drawCoronation(); } catch (e) { threw = `${W}x${H}: ${e.message}`; break; }
    bottoms.push(`${W}x${H} keys to y ${g._coronationHousesBottom | 0}`);
  }
  if (threw) fail('3 draw', threw);
  else ok(`3 the cutscene draws the houses at four sizes (${bottoms.join('; ')})`);
  // V1157_CORONATION_RING — pointing at a side opens its ring
  g.vw = 1920; g.vh = 1080; g.beginCoronation({ by: 'acclamation', margin: 12, rival: null }); g.coronation.scene = sc; g.coronation.t = 30;
  g.mx = -100; g.my = -100; for (let f = 0; f < 3; f++) g.drawCoronation();
  const box = g._corBoxes && g._corBoxes.left;
  if (!box) fail('3 ring', 'no box for the left ring');
  else {
    const closed = g._corSpread.left;
    g.mx = (box.x0 + box.x1) / 2; g.my = (box.y0 + box.y1) / 2;
    for (let f = 0; f < 30; f++) g.drawCoronation();
    if (!(g._corSpread.left > 0.8) || !(closed < 0.05)) fail('3 ring', `spread ${closed} -> ${g._corSpread.left}`);
    else ok(`3 pointing at a side opens its ring (spread ${closed.toFixed(2)} -> ${g._corSpread.left.toFixed(2)}); the other stays closed (${g._corSpread.right.toFixed(2)})`);
  }
}
{
  const ctx = g.ctx;
  ctx.font = '10px "Courier New", monospace';
  const name = 'The Brasswicket Directorate of the Lower Fens';
  const w = 90;
  const lines = g.wrapBalanced(name, w, 3);
  const plain = []; { let cur = ''; for (const word of name.split(' ')) { const nx = cur ? `${cur} ${word}` : word; if (!cur || ctx.measureText(nx).width <= w) cur = nx; else { plain.push(cur); cur = word; } } if (cur) plain.push(cur); }
  const spread = (ls) => Math.max(...ls.map((l) => ctx.measureText(l).width)) - Math.min(...ls.map((l) => ctx.measureText(l).width));
  if (lines.some((l) => ctx.measureText(l).width > w + 0.5)) fail('4 width', `a line is wider than ${w}: ${lines.join(' / ')}`);
  else if (lines.length > Math.min(3, plain.length)) fail('4 lines', `${lines.length} lines where the plain wrap needs ${plain.length}`);
  else if (spread(lines) > spread(plain) + 0.5) fail('4 balance', `balanced ${lines.join(' / ')} is less even than plain ${plain.join(' / ')}`);
  else ok(`4 "${name}" in ${w}px: ${lines.join(' / ')} (plain: ${plain.join(' / ')})`);
}
{
  // V1159_UNOPPOSED_SHIELDS
  const domL = [
    { id: 'a', name: 'Ash', favour: 0, arms: null },
    { id: 'b', name: 'Birch', favour: 3, arms: null },
    { id: 'c', name: 'Cedar', favour: 12, arms: null },
  ];
  const coalition = { members: domL.map((l) => ({ id: l.id, bite: 7 })) };
  const free = coronationScene({ by: 'acclamation, unopposed', unopposed: true, lords: domL, coalition });
  if (free.against.length) fail('5 unopposed', `against has ${free.against.length}`);
  else if (free.forYou.length !== 3) fail('5 stood', `for you ${free.forYou.length}`);
  else if (free.forYou.some((h) => h.both)) fail('5 both', 'an unopposed house was marked on both sides');
  else ok('5 an unopposed accession stands all three houses on the left and none against');
  const heard = coronationScene({ by: 'acclamation', lords: domL, coalition });
  const cedar = heard.forYou.find((h) => h.id === 'c');
  const cedarAg = heard.against.find((h) => h.id === 'c');
  if (!cedar || !cedar.both || !cedarAg) fail('5 bruce', 'Cedar is not on both sides');
  else if (cedar.stake <= cedarAg.stake) fail('5 size', `Cedar favour ${cedar.stake} is not larger than bite ${cedarAg.stake}`);
  else if (heard.forYou.some((h) => h.id === 'a')) fail('5 gate', 'Ash stood for you with no favour');
  else ok(`5 a heard contest keeps the Bruce split (Cedar favour ${cedar.stake} beside bite ${cedarAg.stake})`);
}
console.log(problems.length ? `coronation sides harness: ${problems.length} problem(s)` : 'coronation sides harness: both sides, and how hard each way');
process.exit(problems.length ? 1 : 0);
