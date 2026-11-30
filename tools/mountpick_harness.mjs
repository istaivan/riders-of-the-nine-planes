// ============================================================================
// MOUNT PICK HARNESS — v10.96: "Pick Specific Animal", a nobleman's privilege.
//
//   node --import ./tools/register_hooks.mjs tools/mountpick_harness.mjs
//
// Douglas, 2026-10-17: the toggle lives only in the PAUSE menu, enabled once
// the most recent game you ended or saved as a Journey held a parcel (Baron)
// or higher — a continued Journey that holds one counts too — with a small
// explanation under it naming the preconditions; while it is on, clicking an
// animal on the title screen starts the next game on THAT animal.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const MP = await import('../live/src/mountpick.js');
const { persistRemove } = await import('../live/src/persist.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('mount pick harness');
const sc = MP.selfCheck();
if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 mountpick.js self-check');

persistRemove('ridernineplanes:mountpick');
const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 10961;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
g.cutscene = null; g.state = 'play';
// A click as a mouse makes it: down, then up (a down with no up is a finger still on the glass).
const click = (x, y, id) => {
  const ev = { clientX: x, clientY: y, pointerId: id, button: 0, shiftKey: false, ctrlKey: false, preventDefault() {} };
  g.onPointerDown(ev);
  try { g.onPointerUp(ev); } catch (_) { g._pointers && g._pointers.delete(id); }
};
const landless = () => { g.ascent.holdings = []; g.ascent.rung = 0; g.ascent.emperor = false; };
const parcel = () => { g.ascent.holdings = [{ designation: 'A', planeName: 'Test', garrisonStrength: 0 }]; };

// ---- 1. a fresh rider may not pick; the pause menu says why --------------------
g.state = 'paused';
const logN = (g.log || []).length;
pressKey('a');
if (MP.loadPick().enabled) fail('1 locked', 'the toggle flipped with no noble game behind it');
else if (!((g.log || []).length > logN)) fail('1 why', 'a refused toggle said nothing');
else ok('1 a fresh rider: A in the pause menu is refused, and the log says what earns it');
g.render();
const hit = (g._menuHits || []).find((h) => h.key === 'a');
const lockedLines = MP.explainLines(MP.loadPick(), g.pickAscent());
if (!hit) fail('1 drawn', 'no clickable toggle in the pause menu');
else if (!lockedLines.some((l) => /Baron/.test(l) && /parcel/.test(l))) fail('1 small print', 'the locked explanation does not name the preconditions');
else ok('1 the toggle is drawn and clickable, with the preconditions in small type under it');
{
  const diff = (g._menuHits || []).find((h) => h.key && String(h.key).startsWith('difficulty:'));
  if (!diff) fail('1 difficulty', 'the pause sheet lost its difficulty slider');
  else if (g.menuKeyAt(diff.x + diff.w / 2, diff.y + diff.h / 2) !== diff.key) fail('1 difficulty', 'the difficulty slider is buried');
  else ok('1 the difficulty slider still takes its own click');
}

// ---- 2. a game that ends holding a parcel earns it ------------------------------
parcel();
g.finishRun();
let rec = MP.loadPick();
if (!rec.noble || rec.how !== 'ended') fail('2 earned', `record after a noble ending: ${JSON.stringify(rec)}`);
else ok('2 a game ended holding a parcel is recorded as noble');

// ---- 3. the toggle flips, by key and by click ------------------------------------
g.state = 'paused'; landless();   // the NEW run is landless; the record still grants it
pressKey('a');
if (!MP.loadPick().enabled) fail('3 key', 'A did not turn it on for a noble record');
g.render();
const h2 = (g._menuHits || []).find((h) => h.key === 'a');
if (h2) {
  click(h2.x + h2.w / 2, h2.y + h2.h / 2, 4);
  const offAfterClick = !MP.loadPick().enabled;
  click(h2.x + h2.w / 2, h2.y + h2.h / 2, 4);
  // v10.96 — the ends of the label are the toggle
  if (!offAfterClick || !MP.loadPick().enabled) fail('3 click', 'a click on the toggle did not flip it');
  else if (g.state !== 'paused') fail('3 stays', 'clicking the toggle resumed the game');
  else if (g.menuKeyAt(h2.x + 8, h2.y + h2.h / 2) !== 'a' || g.menuKeyAt(h2.x + h2.w - 8, h2.y + h2.h / 2) !== 'a') fail('3 edges', 'the ends of the toggle belong to the spell bar under the sheet');
  else {
    click(h2.x + 8, h2.y + h2.h / 2, 6);
    const leftOff = !MP.loadPick().enabled;
    click(h2.x + h2.w - 8, h2.y + h2.h / 2, 7);
    if (!leftOff || !MP.loadPick().enabled || g.state !== 'paused') fail('3 edges', 'a click on either end of the label did not flip it');
    else ok('3 A and a click both flip it, on the ends as well as the middle, and the pause menu stays open');
  }
} else fail('3 click', 'no toggle hit to click');

// ---- 4. the title: a click on an animal rides THAT animal --------------------------
g.state = 'title'; g._titleGreeted = true;
g.render();
g.saddleReadyAt = 1;   // the saddle arms on a 480 ms wall clock; held already
const box = g._menagerieBox, panel = g.titleMounts || [];
const want = Math.min(panel.length - 1, 5);
if (!box || !panel.length) fail('4 grid', 'no title grid to click');
else {
  const c = want % box.cols, r = Math.floor(want / box.cols);
  const x = box.gx0 + c * box.slot + box.slot / 2, y = box.bandTop + r * box.rowH + box.box / 2;
  if (!g.saddleHeld()) fail('4 saddle', 'the saddle would not arm in the stub');
  else {
    click(x, y, 5);
    if (g.state !== 'shuffle') fail('4 draw', `a click on an animal led to ${g.state}, not the draw (pickActive ${MP.pickActive(null)}, under the click ${(g.titleMountAt(x, y) || {}).name}, record ${JSON.stringify(MP.loadPick())})`);
    else if (g.shuffle.winner !== panel[want]) fail('4 pick', `the draw's winner is ${g.shuffle.winner && g.shuffle.winner.name}, not ${panel[want].name}`);
    else {
      for (let i = 0; i < 400 && g.state === 'shuffle'; i++) g.updateShuffle(0.05);
      for (let i = 0; i < 1200 && g.state === 'booting'; i++) g.tickBoot();   // the boot installs the new mount
      const rode = g.mount && g.mount.name;
      if (g.state === 'shuffle') fail('4 lands', 'the draw never finished');
      else if (rode && rode !== panel[want].name) fail('4 lands', `rode ${rode}, picked ${panel[want].name}`);
      else ok(`4 a click on ${panel[want].name} runs the draw and lands on it`);
    }
  }
}

// ---- 5. a later landless game locks it again; a continued noble Journey reopens it --
while (g.state === 'booting' && k++ < 1200) g.tickBoot();
g.cutscene = null; g.state = 'play';
landless();
g.finishRun();
if (MP.mayPick(MP.loadPick(), null)) fail('5 relock', 'a landless ending left the privilege open');
else if (MP.pickActive(null)) fail('5 title', 'the title still picks after a landless ending');
else ok('5 a later landless game locks it again (the toggle keeps its setting, inert)');
g._continuedJourney = true; parcel();
if (!MP.mayPick(MP.loadPick(), g.pickAscent())) fail('5 journey', 'a continued Journey holding a parcel was refused');
else ok('5 a continued Journey that holds a parcel opens it');

// ---- 6. a saved Journey counts as the most recent game ------------------------------
g._continuedJourney = false; landless(); g.ascent.rung = 4;   // a title above Baron, no parcel
g.saveSlot = 'HARNESS';
g.autosave();
rec = MP.loadPick();
if (!rec.noble || rec.how !== 'saved') fail('6 saved', `record after saving a titled Journey: ${JSON.stringify(rec)}`);
else ok('6 saving a Journey with a rank above Baron (no parcel) records it as noble');
try { (await import('../live/src/saves.js')).erase('HARNESS'); } catch (_) { /* the stub store dies with the run */ }

persistRemove('ridernineplanes:mountpick');
console.log(problems.length ? '\nMOUNT PICK: ' + problems.length + ' problem(s)' : '\nMOUNT PICK: all clear');
process.exit(problems.length ? 1 : 0);
