// tools/closex_harness.mjs
// ============================================================================
// THE CORNER X CLOSES THE EMPERORS LIST (v11.47, _out/graft_emperors_closex_v1147.py).
//
// A playtester opened the Emperors list from an accession bulletin and its X
// did nothing: a paused click was always Enter. By a real pointer on the X as
// drawn:
//   1. bulletin -> E -> X closes the list, back to the bulletin's pause, and
//      the run's end is NOT armed;
//   2. pause -> E -> X closes it too (every way in);
//   3. the House and Customs pages (TAB) close by their X;
//   4. a click on the bare pause where the X stood does not arm the end.
//
//   node --import ./tools/register_hooks.mjs tools/closex_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const IMPERIUM = await import('../live/src/imperium.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('closex harness');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11473;
g.newRun(MOUNTS[0], { seed: 11473 });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';

/** Draw a frame, find the X's hit, click its middle with a real pointer event. */
function clickX() {
  g.render();
  const hit = [...(g._menuHits || [])].reverse().find((r) => r.key === 'Escape');
  if (!hit) return false;
  g.onPointerDown({ pointerId: 1, clientX: hit.x + hit.w / 2, clientY: hit.y + hit.h / 2, preventDefault() {}, button: 0 });
  g._pointers && g._pointers.clear();
  return true;
}

// ---- 1. the playtester's path: an accession, then the Emperors list ----
{
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  const reign = IMPERIUM.crown(g.imperium, { key: `h:${lord.id}`, given: 'Ottar', houseId: lord.id, houseName: lord.name }, g.turns | 0, 'pressed');
  g.queueSeatBulletin('claimed', reign);
  g.openQueuedSeatBulletin();
  const bulletin = !!g.seatBulletin && g.state === 'paused';
  pressKey('e');
  const opened = !!g.emperorsListOpen;
  const clicked = clickX();
  if (!bulletin) fail('1 setup', 'the accession bulletin did not open over the pause');
  else if (!opened) fail('1 open', 'E did not open the Emperors list');
  else if (!clicked) fail('1 hit', 'the X registered no hit');
  else if (g.emperorsListOpen) fail('1 close', 'the X did not close the list');
  else if (g.state !== 'paused' || !g.seatBulletin) fail('1 back', 'closing the list did not return to the bulletin\'s pause');
  else if ((g.pauseIdx | 0) !== 0) fail('1 armed', 'the X armed the end of the run');
  else ok('1 bulletin -> E -> the X closes the Emperors list, back to the accession pause, the end not armed');
}

// ---- 2. any other way in: the plain pause ----
{
  g.seatBulletin = null; g.pauseIdx = 0;
  pressKey('e');
  const opened = !!g.emperorsListOpen;
  clickX();
  if (!opened || g.emperorsListOpen || (g.pauseIdx | 0) !== 0) fail('2 pause', `opened ${opened}, still open ${g.emperorsListOpen}, armed ${g.pauseIdx}`);
  else ok('2 pause -> E -> the X closes it too');
}

// ---- 3. the House and Customs pages ----
{
  for (const [tabs, name] of [[1, 'House'], [2, 'Customs']]) {
    pressKey('e');
    for (let i = 0; i < tabs; i++) pressKey('Tab');
    const on = name === 'House' ? g.housePageOpen : g.customsPageOpen;
    clickX();
    if (!on || g.emperorsListOpen || g.housePageOpen || g.customsPageOpen || (g.pauseIdx | 0) !== 0) fail(`3 ${name}`, `on ${on}, still open ${g.emperorsListOpen}`);
    else ok(`3 the ${name} page closes by its X`);
  }
}

// ---- 4. the bare pause: a click where the X stood does not arm the end ----
{
  g.pauseIdx = 0;
  const where = [...(g._menuHits || [])].reverse().find((r) => r.key === 'Escape');   // the X as last drawn
  g.render();                                                                          // the next frame, as play draws one
  const survives = (g._menuHits || []).some((r) => r.key === 'Escape');
  if (where) g.onPointerDown({ pointerId: 2, clientX: where.x + where.w / 2, clientY: where.y + where.h / 2, preventDefault() {}, button: 0 });
  if (survives) fail('4 stale', 'the X hit survived on the bare pause');
  else if ((g.pauseIdx | 0) !== 0) fail('4 stale', 'a click on the bare pause armed the end of the run');
  else ok('4 on the bare pause the X hit is gone, and a click where it stood arms nothing');
}

console.log(problems.length ? `closex harness: ${problems.length} problem(s)` : 'closex harness: the X closes the list');
process.exit(problems.length ? 1 : 0);
