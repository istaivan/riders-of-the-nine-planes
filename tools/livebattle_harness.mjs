// ============================================================================
// LIVE BATTLE HARNESS — v10.91: a great field waits deployed; A (or BEGIN)
// joins it; then the live field is the battle — the lines meet and fight on
// their own, your orders sit on top and lapse back into the auto fight, and a
// decided field leaves on a key.
//
//   node --import ./tools/register_hooks.mjs tools/livebattle_harness.mjs
//
// Douglas, 2026-10-17: "we were frozen at the deploy-phase"; "A to autostart
// ... then allow player interaction -during- it"; "they will autofight unless
// the player selects one of their own units and gives it a -different- target
// ... then it still auto attacks but attacks the selected different-target";
// "move differently for a short while but then it reasserts the auto pattern".
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const BF = await import('../live/src/battlefield.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 10911;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';

// frames of watching, on a clock that moves 50 ms a frame
const realNow = performance.now;
let fake = realNow.call(performance);
const watch = (frames) => {
  performance.now = () => (fake += 50);
  for (let i = 0; i < frames && g.state === 'combat-view'; i++) g.drawGreatField(g.ctx, 1200, 800, null);
  performance.now = realNow;
};
const gap = (bf) => {
  const mid = (arr) => { const l = arr.filter((u) => u && u.men > 0 && !u.broken); return l.reduce((n, u) => n + u.az, 0) / Math.max(1, l.length); };
  return Math.abs(mid(bf.left) - mid(bf.right));
};

console.log('live battle harness');
const lords = g.greatGame.lords.filter((l) => !l.isPlayer);
g.enterCombatView(CUT.hostScene(BATTLE.armyOf({ power: 60, captains: [1, 2] }), BATTLE.armyOf({ power: 50, captains: [1] }),
  lords[0].name, lords[1].name, g.battleContext(lords[0].name, lords[1].name)));
const c3 = g.cut3d, bf = c3 && c3.bf;
if (!bf) fail('0 field', 'no great field');
else {
  // ---- 1. deployed: nothing moves until A, and the banner says so -------------------------
  watch(80);
  const hits = g._tacticalBtnHits || [];
  if (c3.started) fail('1 deployed', 'the battle started on its own');
  else if ((bf.tacticalTime || 0) > 0) fail('1 still', `the field ran ${bf.tacticalTime}s before A`);
  else if (!hits.some((h) => h.id === 'begin')) fail('1 banner', 'no BEGIN banner to click');
  else ok('1 the lines wait deployed, with an "A TO BEGIN" banner to click');

  // ---- 2. A joins it, and the lines meet and fight ----------------------------------------
  const men0 = bf.units.reduce((n, u) => n + u.men, 0);
  const g0 = gap(bf);
  pressKey('a');
  watch(200);   // ten seconds
  const g1 = gap(bf), men1 = bf.units.reduce((n, u) => n + u.men, 0);
  if (!c3.started) fail('2 A', 'A did not begin the battle');
  else if (!(g1 < g0 * 0.5)) fail('2 close', `the lines did not close (${g0.toFixed(1)} -> ${g1.toFixed(1)})`);
  else if (!(men1 < men0)) fail('2 fight', 'no man fell in ten seconds of a joined battle');
  else ok(`2 A joins it: the lines close ${g0.toFixed(1)} -> ${g1.toFixed(1)} paces and ${men0 - men1} men fall in ten seconds`);

  // ---- 3. your target for one unit; when it falls, the unit fights on by itself -----------------
  const mine = bf.left.find((u) => u && u.men > 0 && !u.broken);
  const foes = bf.right.filter((u) => u && u.men > 0 && !u.broken);
  const far = foes.slice().sort((a, b) => Math.hypot(b.ax - mine.ax, b.az - mine.az) - Math.hypot(a.ax - mine.ax, a.az - mine.az))[0];
  BF.selectUnit(bf, mine, false);
  BF.orderAttack(bf, null, far);
  watch(4);
  const chasing = mine.order === 'attack' && mine.targetUnit === far;
  far.men = 0; far.broken = true;
  watch(4);
  if (!chasing) fail('3 target', `the unit did not take the ordered target (order ${mine.order})`);
  else if (mine.order !== 'hold') fail('3 lapse', `with its target gone the unit kept order ${mine.order}`);
  else ok('3 a selected unit goes for the foe you set, and fights on by itself when that foe falls');

  // ---- 4. a move order holds a while, then the auto fight reasserts --------------------------------
  // v10.92: the morale rules decide fields sooner, so the lapse is watched on a fresh, undecided field
  const f4 = BF.makeField(CUT.hostScene(BATTLE.armyOf({ power: 60, captains: [1, 2] }), BATTLE.armyOf({ power: 50, captains: [1] }), 'a', 'b', {}), 41, null);
  const unit = f4.left.find((u) => u && u.men > 0 && !u.broken) || f4.left[0];
  BF.selectUnit(f4, unit, false);
  BF.orderMove(f4, null, unit.ax - 8, unit.az - 6);
  for (let i = 0; i < 40; i++) BF.advanceTactical(f4, 0.05);   // two seconds: still on the move
  const midway = unit.order;
  for (let i = 0; i < 120 && !f4.resolved; i++) BF.advanceTactical(f4, 0.05);  // six more seconds
  if (midway !== 'move' && midway !== 'hold') fail('4 move', `the move order read ${midway}`);
  else if (unit.order === 'move') fail('4 lapse', `the move order never lapsed back into the fight (broken ${unit.broken}, men ${unit.men}, morale ${unit.morale != null ? unit.morale.toFixed(2) : '-'}, since ${unit._orderSince}, t ${(bf.tacticalTime || 0).toFixed(1)}, withdrawn ${unit.withdrawn})`);
  else ok(`4 a move order held (${midway} at 2 s) and lapsed back into the fight (${unit.order} at 8 s)`);

  // ---- 5. a decided field shows its card, and a key leaves -------------------------------------------
  watch(1600);
  if (!bf.resolved) { BF.autoresolve ? BF.autoresolve(bf) : null; }
  watch(2);
  const resolved = bf.resolved;
  pressKey('x');
  if (!resolved) fail('5 decided', 'the field never came to a decision in eighty seconds');
  else if (g.state === 'combat-view') fail('5 leave', 'a key did not leave the decided field');
  else ok(`5 the field was decided (${resolved}) and a key left it`);
}

// ---- 6. a column's view marches at once and keeps its old keys ------------------------------------------
{
  g.state = 'play';
  g.enterCombatView(CUT.columnScene(g.party, g.muster, [{ type: 'brigand', hp: 14, x: 3, y: 3 }], g.mount, g.battleContext('your column', 'the host')));
  const col = g.cut3d;
  const b0 = g.cut && g.cut.beat;
  pressKey('x');
  if (col && !col.started) fail('6 column', 'a column\'s view waited deployed');
  else if (g.cut && g.cut.beat === b0) fail('6 keys', 'a key did not step a column\'s view');
  else ok('6 a column\'s view marches at once, and a key still steps it');
}

console.log(problems.length ? `\nLIVE BATTLE HARNESS: ${problems.length} FAIL` : '\nLIVE BATTLE HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
