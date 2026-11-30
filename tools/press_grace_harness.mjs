// tools/press_grace_harness.mjs
// ============================================================================
// THE GREAT HOUSES FORM FIRST (v11.51, _out/graft_press_grace_v1151.py).
//
// Douglas: a fresh rider was offered T at the very first interregnum card and
// crowned unopposed. No imperial claim may be pressed in the first 500
// physical moves on any map, and the card reads exactly as it did before T.
//
//   1. a fresh run: a VACANT bulletin offers no T, the card's foot carries no
//      PRESS line, and T does nothing (no crowning, no hearing);
//   2. the V pane's road (pressTheClaim) is refused with the reason;
//   3. the 11.49 "may be pressed" bulletin is not queued during the grace,
//      and is once the grace is over;
//   4. moves count on the March and on a plane, once each, and only when the
//      rider actually moves;
//   5. at 500 moves the bulletin offers T again;
//   6. the count rides the save (and an older save counts its turns).
//
//   node --import ./tools/register_hooks.mjs tools/press_grace_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const IMPERIUM = await import('../live/src/imperium.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('press grace harness');

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  return g;
}
/** The words drawn on the card's foot, caught off the canvas. */
function cardWords(g) {
  const out = [];
  const ft = g.ctx.fillText;
  g.ctx.fillText = function (s, ...a) { out.push(String(s)); return ft && ft.call(this, s, ...a); };
  try { g.drawSeatBulletin ? g.drawSeatBulletin() : null; } catch (_) { /* the words so far */ }
  g.ctx.fillText = ft;
  return out.join(' | ');
}

// ---- 1 + 2. a fresh run ----
{
  const g = boot(11510);
  // a rider made as strong as any test can, so only the grace can refuse
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.myClaim = () => ({ scores: { acclamation: 99, precedent: 99, purchase: 99, conquest: 99 }, weight: 999 });
  g.uncontestedChance = () => 0.99;
  const moves0 = g.movesMade | 0;
  g.queueSeatBulletin('vacant', null);
  g.openQueuedSeatBulletin();
  const offered = g.bulletinOffersPress(g.seatBulletin);
  const words = cardWords(g);
  let heard = false;
  const orig = g.pressTheClaim.bind(g);
  g.pressTheClaim = () => { heard = true; return orig(); };
  pressKey('t');
  if (moves0 !== 0) fail('1 fresh', `a new run starts at ${moves0} moves`);
  else if (offered) fail('1 offer', 'a fresh run\'s vacant bulletin offered T');
  else if (/PRESS/.test(words)) fail('1 card', `the card shows a press line: ${words.slice(0, 200)}`);
  else if (g.ascent.emperor || heard) fail('1 T', `T at a fresh card crowned ${!!g.ascent.emperor}, heard ${heard}`);
  else ok(`1 a fresh run: a vacant bulletin offers no T, the card has no press line${words ? '' : ' (card drawn off-canvas)'}, and T does nothing`);
  g.pressTheClaim = orig;
  const logs = []; const pl = g.pushLog.bind(g); g.pushLog = (s, c) => { logs.push(s); return pl(s, c); };
  const r = g.pressTheClaim();
  if (r || g.ascent.emperor || !logs.some((l) => /still forming/.test(l))) fail('2 V', `pressTheClaim during the grace: ${r}, ${logs.join(' / ')}`);
  else ok(`2 the V pane's road is refused: "${logs.find((l) => /still forming/.test(l))}"`);
}

// ---- 3 + 5. the open bulletin waits; T returns at 500 ----
{
  const g = boot(11511);
  g.imperium = IMPERIUM.emptyImperium(0);
  g.successionOpen = () => true;
  g._seatBulletins = [];
  g.tickImperialSeat();
  const during = (g._seatBulletins || []).filter((b) => b.kind === 'open').length;
  g.movesMade = Game.PRESS_GRACE;
  g.tickImperialSeat();
  const after = (g._seatBulletins || []).filter((b) => b.kind === 'open').length;
  g._seatBulletins = [];
  g.queueSeatBulletin('vacant', null);
  g.openQueuedSeatBulletin();
  const offered = g.bulletinOffersPress(g.seatBulletin);
  if (during !== 0) fail('3 during', `${during} 'may be pressed' bulletins during the grace`);
  else if (after !== 1) fail('3 after', `${after} 'may be pressed' bulletins once the grace was over`);
  else ok('3 "the Seat may be pressed" waits out the grace, and comes once it is over');
  if (!offered) fail('5 at 500', `at ${g.movesMade} moves the vacant bulletin still offers no T`);
  else ok(`5 at ${Game.PRESS_GRACE} moves the bulletin offers T again`);
}

// ---- 4. moves count, on the March and on a plane ----
{
  const g = boot(11512);
  // a plane: stride until one lands
  let planeMoves = 0;
  for (const d of ['up', 'down', 'left', 'right', 'up', 'down', 'left', 'right']) {
    const x = g.player.x, y = g.player.y, before = g.movesMade | 0;
    g.playerMove(d);
    const moved = g.player.x !== x || g.player.y !== y;
    const counted = (g.movesMade | 0) - before;
    if (counted !== (moved ? 1 : 0)) { fail('4 plane', `a ${moved ? '' : 'blocked '}stride counted ${counted}`); break; }
    if (moved) planeMoves++;
  }
  // the March
  let marchMoves = 0, marchOk = true;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const m = g.march;
  if (m) {
    for (const d of ['up', 'down', 'left', 'right', 'right', 'left']) {
      m.move = 99;
      const x = m.x, y = m.y, before = g.movesMade | 0;
      g.marchMove(d);
      const moved = g.march === m && (m.x !== x || m.y !== y);
      const counted = (g.movesMade | 0) - before;
      if (counted !== (moved ? 1 : 0)) { fail('4 march', `a ${moved ? '' : 'blocked '}March move counted ${counted}`); marchOk = false; break; }
      if (moved) marchMoves++;
    }
  }
  if (!problems.some((p) => p.startsWith('4'))) {
    if (!planeMoves || !marchMoves || !marchOk) fail('4 none', `plane ${planeMoves}, March ${marchMoves}: nothing moved, nothing proven`);
    else ok(`4 every move counts once: ${planeMoves} strides on a plane, ${marchMoves} on the March (${g.movesMade} in all); a blocked one counts nothing`);
  }
}

// ---- 6. the save ----
{
  const g = boot(11513);
  g.movesMade = 321;
  const st = JSON.parse(JSON.stringify(g.serializeRun()));
  const g2 = boot(11514);
  g2.deserializeRun(st);
  const old = { ...st }; delete old.movesMade; old.turns = 777;
  const g3 = boot(11515);
  g3.deserializeRun(old);
  if (g2.movesMade !== 321) fail('6 save', `the save kept ${g2.movesMade} of 321 moves`);
  else if (g3.movesMade !== 777) fail('6 older', `an older save (777 turns) counts ${g3.movesMade}`);
  else ok('6 the count rides the save; an older save counts its turns');
}

console.log(problems.length ? `press grace harness: ${problems.length} problem(s)` : 'press grace harness: the great houses form first');
process.exit(problems.length ? 1 : 0);
