// v12.01 — a decided field returns to the map it was opened on. The march-out film is not this cut.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}

// A victory fought on a door is a march-out (v12.02). These stays are fought off one.
function offDoor(g) {
  const p = g.player;
  const on = (s) => s && p && p.x === s.x && p.y === s.y;
  if (on(g.stairsDown)) g.stairsDown = { x: p.x + 4, y: p.y + 1 };
  if (on(g.stairsUp)) g.stairsUp = { x: p.x + 5, y: p.y + 1 };
  const m = g.march;
  if (m && (m.objects || []).some((o) => o && o.x === m.x && o.y === m.y && o.kind === 'descent')) m.x = (m.x | 0) + 3;
}

const wing = (kind, men, name) => ({ kind, form: 0, strength: 1, men, name });
const host = (g) => CUT.hostScene(
  [wing(BATTLE.WING.foot, 400, 'your spears'), wing(BATTLE.WING.horse, 80, 'your horse')],
  [wing(BATTLE.WING.foot, 500, 'the host')],
  'your house', 'the host', g.battleContext('your house', 'the host'));

{
  const g = boot(12011);
  g.state = 'march';
  const sc = host(g);
  g.enterCombatView(sc);
  ok(g.state === 'combat-view' && g.cut && g.cut.from === 'march' && sc.kind === 'host', '1a a March field records the March');
  const figs = ((g.cut3d && g.cut3d.bf && g.cut3d.bf.left) || []).map((u) => u.fig || u);
  const foot = figs.find((f) => (f.kind | 0) === BATTLE.WING.foot && (f.men | 0) === 400);
  const horse = figs.find((f) => (f.kind | 0) === BATTLE.WING.horse && (f.men | 0) === 80);
  ok(!!foot && !!horse, '1b the field stood the spears and the horse that were brought'
    + (foot && horse ? '' : ' left=' + JSON.stringify(figs.map((f) => ({ k: f.kind, men: f.men, name: f.name })))));
  if (g.cut3d && g.cut3d.bf) g.cut3d.bf.resolved = 'victory';
  offDoor(g);
  g.combatLeave();
  ok(g.state === 'march' && g.cut == null, '1c a victory on the March leaves on the March');
}

{
  const g = boot(12012);
  g.enterCombatView(host(g));
  ok(g.cut && g.cut.from === 'play', '2a a plane field records the plane');
  if (g.cut3d && g.cut3d.bf) g.cut3d.bf.resolved = 'victory';
  offDoor(g);
  g.combatLeave();
  ok(g.state === 'play' && g.cut == null, '2b a victory on the plane leaves on the plane');
}

{
  const g = boot(12013);
  g.state = 'combat-view';
  g.cut = { scene: { kind: 'host', nameA: 'your house', nameB: 'the host' }, beat: 0, from: 'march' };
  g.cut3d = null;
  g.combatLeave();
  ok(g.state === 'march', '3 a host that already stored the March is not sent under it');
}

{
  const g = boot(12014);
  g.state = 'combat-view';
  g.cut = { scene: { kind: 'host', nameA: 'your house', nameB: 'the host' }, beat: 0 };
  g.cut3d = null;
  g.combatLeave();
  ok(g.state === 'play', '4 a field with no recorded origin leaves on the plane');
}

{
  const g = boot(12015);
  g.state = 'combat-view';
  g.cut = { scene: { kind: 'host', nameA: 'your house', nameB: 'the host' }, beat: 0, from: 'march', river: { name: 'the bandits', riderCrosses: true } };
  g.cut3d = null;
  g.combatLeave();
  ok(g.state === 'march', '5 a river that opened on the March still returns there');
}

console.log('v1201 harness OK ' + passed);
