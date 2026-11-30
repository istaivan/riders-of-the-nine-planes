// ============================================================================
// EXIT HARNESS — every way OFF a plane, driven for real, in node.
//
//   node --import ./tools/register_hooks.mjs tools/exit_harness.mjs
//
// The v3.26 report was: "the stairs marked > do not take you anywhere, but the
// moongate does." A renderer cannot answer that; only a real turn can. So this
// boots a real Game against tools/domstub.mjs, walks the rider onto each
// travel feature in turn, and asserts the state actually changed.
//
// It also answers every PROMPT the game can raise, because the second half of
// the same report was "y did nothing" — a prompt whose handler is filed under
// the wrong state is invisible to a syntax check and to the eye.
//
// Exit 1 if any exit is a dead end.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
// A FIXED MOUNT, because `rollTitleMounts()` uses unseeded Math.random() and
// the front panel is therefore different every process. A fixture whose result
// depends on which horse turned up is not a fixture - it is a coin toss that
// occasionally accuses the code of a bug it does not have. (Learned the hard
// way: the fallen-lord fixture passed alone and failed in the batch.)
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

/** A Game with the render loop and the audio unhooked. */
function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();          // one live Game per fixture, or the keys cross
  const g = new Game(dom.canvas);
  g.render = () => {};          // the harness is about rules, not pixels
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  return g;
}

/** Start a run on plane 1 with a known mount, skipping the shuffle theatre. */
function startRun(g, mountIdx) {
  g.newRun(MOUNTS[mountIdx || 0]);
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  // A fresh run opens on the prologue card, and a card legitimately owns the
  // next keystroke. Dismiss it the way a player does, so every fixture below
  // is testing its own subject rather than the opening beat.
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' ');
  }
  if (g.cutscene) throw new Error('a cutscene will not dismiss: ' + g.cutscene.beat);
  return g;
}

function put(g, x, y) { g.player.x = x; g.player.y = y; }

function clearPlane(g) {
  for (const e of g.enemies) if (!e.benign) e.hp = 0;
  g.enemies = g.enemies.filter((e) => e.hp > 0);
}

// ---------------------------------------------------------------------------
// 1. THE STAIRS DOWN — the sanctioned exit. > sits over the portal.
// ---------------------------------------------------------------------------
{
  const g = boot(1001);
  startRun(g);
  if (g.state !== 'play') fail('1-boot', 'state is ' + g.state + ', wanted play');
  else {
    clearPlane(g);
    put(g, g.portal.x, g.portal.y);
    g.player.momentum = 9;                 // ride it down at speed: breaks the ward
    let threw = null;
    try { g.checkTileEvents(); } catch (err) { threw = err; }
    if (threw) fail('1-stairs-throw', 'checkTileEvents threw: ' + threw.message + '\n' + threw.stack);
    else if (g.state !== 'march') fail('1-stairs', 'stepping on > left state at ' + g.state);
    else ok('1  > over a cleared plane reaches the March');
  }
}

// ---------------------------------------------------------------------------
// 1b. THE SAME DESCENT WITHOUT THE SPEED — the ward holds, but you still go.
// ---------------------------------------------------------------------------
{
  const g = boot(1011);
  startRun(g);
  if (g.state === 'play') {
    clearPlane(g);
    put(g, g.portal.x, g.portal.y);
    g.player.momentum = 0;
    let threw = null;
    try { g.checkTileEvents(); } catch (err) { threw = err; }
    if (threw) fail('1b-stairs-throw', threw.message + '\n' + threw.stack);
    else if (g.state !== 'march') fail('1b-stairs', 'ambling onto > left state at ' + g.state);
    else ok('1b > without speed still reaches the March (the ward merely holds)');
  }
}

// ---------------------------------------------------------------------------
// 1c. THE > KEY ITSELF, from the keyboard, standing on the tile.
// ---------------------------------------------------------------------------
{
  const g = boot(1021);
  startRun(g);
  if (g.state === 'play') {
    clearPlane(g);
    put(g, g.portal.x, g.portal.y);
    let threw = null;
    try { pressKey('>'); } catch (err) { threw = err; }
    if (threw) fail('1c-key-throw', threw.message + '\n' + threw.stack);
    else if (g.state !== 'march') fail('1c-key', "pressing > on the portal left state at " + g.state);
    else ok('1c the > key on the tile descends');
  }
}

// ---------------------------------------------------------------------------
// 2. THE MOONGATE — the control. This one was reported WORKING.
// ---------------------------------------------------------------------------
{
  const g = boot(1002);
  startRun(g);
  if (g.state === 'play') {
    g.moongate = { x: g.player.x, y: g.player.y };
    let threw = null;
    try { g.checkTileEvents(); } catch (err) { threw = err; }
    if (threw) fail('2-moon-throw', threw.message);
    else ok('2  moongate answers without throwing');
  }
}

// ---------------------------------------------------------------------------
// 3. EVERY PROMPT IS ANSWERABLE IN THE STATE IT IS RAISED IN.
//
// The rule the codebase already wrote down at v2.37: "a pending modal must be
// answered ahead of every state branch." This asserts it instead of trusting it.
// ---------------------------------------------------------------------------
const PROMPTS = [
  { field: 'pendingHire',      make: () => ({ name: 'A', wage: 1, rung: 0, x: 1, y: 1, kind: 'traveller' }) },
  { field: 'pendingDemand',    make: () => ({ name: 'B', rung: 0, x: 1, y: 1, kind: 'traveller' }) },
  { field: 'pendingChallenge', make: () => ({ name: 'C', rung: 0, x: 1, y: 1, kind: 'rival' }) },
  { field: 'pendingErrand',    make: () => ({ name: 'D', rung: 0, x: 1, y: 1, kind: 'traveller',
                                              errand: 'fetch a thing', errandClose: 'done' }) },
  { field: 'pendingDrink',     make: (g) => (g.springs && g.springs[0])
                                            || { x: 1, y: 1, id: 'spring', kind: 'spring', draws: 2 } },
];

for (let i = 0; i < PROMPTS.length; i++) {
  const P = PROMPTS[i];
  for (const where of ['play', 'march']) {
    const g = boot(2000 + i);
    startRun(g);
    if (g.state !== 'play') { fail('3-' + P.field + '-boot', 'no run'); continue; }
    if (where === 'march') {
      try { g.enterMarch(); } catch (e) { fail('3-' + P.field + '-march', e.message); continue; }
    }
    g[P.field] = P.make(g);
    let threw = null;
    try { pressKey('n'); } catch (e) { threw = e; }   // 'n' = ride on, the safe answer
    if (threw) fail('3-' + P.field + '-' + where + '-throw', threw.message);
    else if (g[P.field]) {
      fail('3-' + P.field + '-' + where, "prompt survives a keypress in state '" + where + "' — unanswerable");
    } else ok('3  ' + P.field + ' answerable in ' + where);
  }
}

// ---------------------------------------------------------------------------
// 4. 'y' MEANS YES TO WHATEVER IS ASKING.
//
// On the March, 'y' was bound to postCompanion() ABOVE the prompt block, so a
// standing offer could not be accepted even where its handler did live.
// ---------------------------------------------------------------------------
{
  const g = boot(3001);
  startRun(g);
  try { g.enterMarch(); } catch (e) { /* reported above */ }
  g.pendingHire = { name: 'E', wage: 0, rung: 0, x: 1, y: 1, kind: 'traveller' };
  pressKey('y');
  if (g.pendingHire) fail('4-y-march', "'y' did not reach the standing offer on the March");
  else ok("4  'y' answers the offer rather than posting a companion");
}

// ---------------------------------------------------------------------------
// 5. NO PROMPT OUTLIVES A DESCENT.
// ---------------------------------------------------------------------------
{
  const g = boot(4001);
  startRun(g);
  if (g.state === 'play') {
    g.pendingHire = { name: 'F', wage: 0, rung: 0, x: 1, y: 1, kind: 'traveller' };
    clearPlane(g);
    put(g, g.portal.x, g.portal.y);
    try { g.checkTileEvents(); } catch (e) { /* reported in 1 */ }
    if (g.pendingHire) fail('5-carry', 'an offer from the last plane is still standing on the March');
    else ok('5  a plane offers nothing that follows you off it');
  }
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' failing');
  process.exit(1);
}
console.log('exit harness: every way off a plane works, every prompt answers.');
process.exit(0);
