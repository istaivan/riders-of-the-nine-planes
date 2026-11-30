// ============================================================================
// FIELD FREEZE HARNESS — v10.95: the great field neither freezes in melee nor
// loses its buttons to a stale click row.
//
//   node --import ./tools/register_hooks.mjs tools/fieldfreeze_harness.mjs
//
// Douglas, 2026-10-17: "total war style battles seem to freeze once the armies
// are closely engaged and the letter commands don't respond ... the battles go
// by maybe a little too fast?" — "the command buttons ... also were
// unresponsive to click find out if the same reason or another one".
//
// Two causes, measured, different: a melee loss rounded per frame (nothing
// fell at 144 Hz), and a combat view that never cleared the click rows the
// screen before it had registered.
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
g.runSeed = 10951;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';

console.log('field freeze harness');
const wing = (kind, men) => ({ kind, form: 0, strength: Math.max(1, Math.round(men / 1000)), men, name: BATTLE.WINGS[kind].name });
const enter = (pa, pb) => g.enterCombatView(CUT.hostScene(
  [wing(BATTLE.WING.foot, pa), wing(BATTLE.WING.horse, Math.round(pa / 3))],
  [wing(BATTLE.WING.foot, pb), wing(BATTLE.WING.foot, Math.round(pb / 2))],
  'the left', 'the right', g.battleContext('the left', 'the right')));
const fight = (dt) => {
  const bf = g.cut3d.bf; g.beginGreatField();
  let t = 0, contact = null;
  while (t < 300 && !bf.resolved) {
    BF.advanceTactical(bf, dt); t += dt;
    if (contact === null && bf.units.some((u) => u.inCombat)) contact = t;
  }
  const out = { resolved: bf.resolved, t, contact };
  g.combatLeave(); g.state = 'play';
  return out;
};

// ---- 1. the melee decides the field at every refresh rate -------------------
const rates = [[20, 0.05], [60, 1 / 60], [144, 1 / 144], [240, 1 / 240]];
const runs = rates.map(([hz, dt]) => { enter(120, 100); return [hz, fight(dt)]; });
const stuck = runs.filter(([, r]) => !r.resolved);
if (stuck.length) fail('1 freeze', 'never decided at ' + stuck.map(([hz]) => hz + ' Hz').join(', '));
else ok('1 the field is decided at ' + runs.map(([hz, r]) => `${hz} Hz in ${r.t.toFixed(1)}s`).join(', '));

// ---- 2. one battle, one length: the refresh rate does not change the fight ---
const ts = runs.filter(([, r]) => r.resolved).map(([, r]) => r.t);
const spread = ts.length ? Math.max(...ts) - Math.min(...ts) : Infinity;
if (!(spread < 2)) fail('2 rate', `the same fight lasted ${ts.map((t) => t.toFixed(1)).join(' / ')}s across rates`);
else ok(`2 the same fight lasts the same at every rate (spread ${spread.toFixed(2)}s)`);

// ---- 3. a little slower: the melee has time to be seen ---------------------------
const r60 = runs.find(([hz]) => hz === 60)[1];
const melee = r60.t - (r60.contact || 0);
if (!(melee >= 18 && melee <= 50)) fail('3 pace', `contact to decision ${melee.toFixed(1)}s (want 18-50)`);
else ok(`3 contact to decision ${melee.toFixed(1)}s at 60 Hz (MELEE_PACE ${BF.MELEE_PACE})`);

// ---- 4. a stale click row from the screen before cannot swallow the command bar ----
enter(600, 500);
g.beginGreatField();
g._menuHits = [{ x: 0, y: 0, w: 5000, h: 5000, key: '0' }];   // what the last screen left
g.render();
const pause = (g._tacticalBtnHits || []).find((b) => b.id === 'pause');
if (!pause) fail('4 bar', 'no pause button on the command bar');
else {
  const was = g.cut3d.paused;
  const r = g.canvas.getBoundingClientRect ? g.canvas.getBoundingClientRect() : { left: 0, top: 0 };
  g.onPointerDown({ clientX: r.left + pause.x + pause.w / 2, clientY: r.top + pause.y + pause.h / 2, pointerId: 3, button: 0, shiftKey: false, ctrlKey: false, preventDefault() {} });
  if (g.cut3d.paused === was) fail('4 click', 'a click on Pause did nothing (a stale row took it?)');
  else ok('4 a click on Pause pauses, whatever the screen before left behind');
}
g.combatLeave(); g.state = 'play';

console.log(problems.length ? '\nFIELD FREEZE: ' + problems.length + ' problem(s)' : '\nFIELD FREEZE: all clear');
process.exit(problems.length ? 1 : 0);
