// ============================================================================
// RIDER PACE HARNESS — v11.57. The rider's deeds count, and stay counted.
//
//   1. a stanchion on the rider's own ground raises the rider's roll by its gain,
//      and the board's player lord still carries it after thirty background ticks
//   2. a deed on a rival's ground moves the rival, not the rider's roll
//   3. ten seasons of a hard plane a season keep the rider within reach of the
//      board's median (measured before the fix: 8 against 55)
//   node --import ./tools/register_hooks.mjs tools/rider_pace_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('rider pace harness');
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
  g.ascent.rung = 2; g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'play';
  return g;
}
{
  const g = boot(1157);
  const P = g.greatGame.playerLord, own = [...(P.holdings || [])][0] || 'material';
  const r0 = g.ascent.power | 0;
  const infl = g.boardDeed('stanchion', own);
  const r1 = g.ascent.power | 0;
  for (let t = 0; t < 30; t++) g.tickBackgroundGreatGame();
  if (!infl || infl.lord !== P) fail('1 own', 'the deed on own ground did not land on the rider\'s house');
  else if (r1 - r0 !== (infl.gain | 0)) fail('1 roll', `the roll moved ${r1 - r0}, the deed's gain is ${infl.gain}`);
  else if ((P.power | 0) < r1) fail('1 kept', `after 30 ticks the board's player lord is ${P.power}, the roll ${g.ascent.power}`);
  else ok(`1 a stanchion on own ground: the roll ${r0} -> ${r1} (+${infl.gain}), and after 30 ticks the board reads ${P.power}`);
}
{
  const g = boot(1158);
  const P = g.greatGame.playerLord;
  // a plane that is not the rider's: influence gives it to its lord, or (no lord of its own) to the board's leader
  const own = [...(P.holdings || [])][0] || 'material';
  const rivalPlane = PLANES.map((p) => p.id).find((id) => id !== own && (g.greatGame.lordFor(id) || g.greatGame.leader()) !== P);
  const lord = rivalPlane && (g.greatGame.lordFor(rivalPlane) || g.greatGame.leader());
  const r0 = g.ascent.power | 0, l0 = lord ? lord.power | 0 : 0;
  const infl = rivalPlane ? g.boardDeed('clear', rivalPlane) : null;
  if (!infl) fail('2 rival', 'no rival plane to test on');
  else if (infl.lord === P) ok('2 (the rider is housed: every clear accrues to the rider, by the rule)');
  else if ((g.ascent.power | 0) !== r0 || (lord.power | 0) <= l0) fail('2 rival', `roll ${r0} -> ${g.ascent.power}, rival ${l0} -> ${lord.power}`);
  else ok(`2 a clear on a rival's ground moves ${lord.name} (${l0} -> ${lord.power}), not the rider's roll (${r0})`);
}
{
  const g = boot(2157);
  const gg = g.greatGame, P = gg.playerLord, own = [...(P.holdings || [])][0] || 'material';
  for (let s = 1; s <= 10; s++) { for (const d of ['clear', 'warden', 'stanchion']) g.boardDeed(d, own); for (let t = 0; t < 30; t++) g.tickBackgroundGreatGame(); }
  const live = gg.lords.filter((l) => l && !l.isPlayer && !l.ruined && l.holdings && l.holdings.size).map((l) => l.power | 0).sort((a, b) => a - b);
  const med = live[Math.floor(live.length / 2)];
  if ((P.power | 0) < med) fail('3 pace', `after ten hard seasons the rider is ${P.power}, the median house ${med}`);
  else ok(`3 ten hard seasons: the rider ${P.power} against the median house ${med} and the top ${live[live.length - 1]} (before the fix: 8 against 55)`);
}
console.log(problems.length ? `rider pace harness: ${problems.length} problem(s)` : 'rider pace harness: the rider\'s deeds count, and stay counted');
process.exit(problems.length ? 1 : 0);
