// V1193: feed real pad edges into the game's key listeners, then inspect the field.
import assert from 'node:assert/strict';
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const MOBILE = await import('../live/src/mobile.js');
assert.deepEqual(MOBILE.selfCheck(), []);
const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11931;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let guard = 0;
while (g.state === 'booting' && guard++ < 400) g.tickBoot();
guard = 0;
while (g.cutscene && guard++ < 12) pressKey(g.cutscene.beat === 'pressing' ? 'r' : ' ');
g.cutscene = null; g.state = 'play';
const wing = (kind, men) => ({ kind, form: 0, strength: 1, men, name: BATTLE.WINGS[kind].name });
g.enterCombatView(CUT.hostScene([wing(BATTLE.WING.foot, 600)], [wing(BATTLE.WING.foot, 500)], 'left', 'right', g.battleContext('left', 'right')));
const pad = (button) => {
  const nav = { getGamepads: () => [{ id: 'Xbox', axes: [0,0,0,0], buttons: Array.from({length:18}, (_,i) => ({pressed:i===button,value:i===button?1:0})) }] };
  const edges = MOBILE.pollGamepad(nav, new Set(), g.state);
  assert.equal(MOBILE.pollGamepad(nav, edges.now, g.state).down.length, 0, 'holding a button cannot repeat its order');
  for (const key of edges.down) pressKey(key);
};
const bf = g.cut3d.bf;
pad(0);
assert.equal(g.cut3d.started, true, 'A begins the field'); // V1193_FIXTURE_STATE
const paused = g.cut3d.paused;
pad(9); assert.equal(g.cut3d.paused, !paused, 'Menu pauses');
pad(9); assert.equal(g.cut3d.paused, paused, 'Menu resumes');
const left = bf.left[0];
left.selected = true;
const pace = left.pace;
pad(7); assert.notEqual(left.pace, pace, 'RT changes pace');
assert.notEqual(left.order, 'withdraw', 'RT does not sound retreat');
pad(2); assert.equal(left.order, 'hold', 'X halts the company');
g.essence = 100000;
const essence = g.essence;
pad(10); assert.ok(g.essence < essence, 'stick-click spends essence in the live battle');
pad(8); assert.ok(bf.resolved, 'View resolves the field');
pad(1); assert.notEqual(g.state, 'combat-view', 'B leaves the field');
console.log('V1193 OK: field pad orders reached the game');
process.exit(0);

// V1193_ESSENCE_FIXTURE: the treasury belongs to Game.
