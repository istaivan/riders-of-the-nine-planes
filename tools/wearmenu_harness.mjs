// tools/wearmenu_harness.mjs
// ============================================================================
// THE W MENU OFFERS ONLY WHAT FASTENS (v11.40, _out/graft_v1140_wearmenu.py).
//
// Douglas, 2026-10-20: "we're in the w for (w)ear menu and it lets you wear
// potions and writs, and drinkable phials. probably should fix that".
//
// Proves, through the pack's own keys (onKitKey):
//   1. w names only the letters that fasten;
//   2. a phial's letter names q, a writ's r, a victual's u, a device's z,
//      nothing is worn, nothing moves, and the prompt stays open;
//   3. a wearable letter then fastens it;
//   4. a pack with nothing that fastens says so and opens no prompt.
//
//   node --import ./tools/register_hooks.mjs tools/wearmenu_harness.mjs
// ============================================================================

import { installDom } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { SLOTS } = await import('../live/src/kit.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('wear menu harness');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11400;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();

const headSlot = SLOTS.find((s) => s && s.type);
const cap = () => ({ name: 'a plain arming cap', glyph: '[', slotType: headSlot.type, bonuses: { ac: 1 } });
const phial = { name: 'a phial of career', glyph: '!', consumable: true, form: 'draught', use: { enthusiasm: 10 } };
const writ = { kind: 'writ', name: 'a stipend-writ', glyph: '?', use: { essence: 5 } };
const bread = { name: 'a heel of bread', glyph: '%', consumable: true, form: 'victual' };
const rod = { name: 'a rod of the ember-toll', glyph: '/', device: 'rod', cool: 30, cold: 0 };
const lastLines = (n = 3) => g.log.slice(-n).map(String).join(' | ');

// ---- 1. w names only the letters that fasten ---------------------------------
g.kit.worn = g.kit.worn || {};
for (const s of SLOTS) if (s && s.type === headSlot.type) g.kit.worn[s.id] = null;
g.kit.pack = [phial, writ, cap(), bread, rod];
g.openPack();
g.onKitKey('w');
const asked = lastLines(1);
if (!g.kitPrompt) fail('1 prompt', `w opened no prompt: "${asked}"`);
else if (!/\bc\b/.test(asked) || /\ba\b|\bb\b|\bd\b|\be\b/.test(asked.replace(/^[^?]*\?/, '').replace(/·.*$/, ''))) fail('1 letters', `the prompt offered "${asked}"`);
else ok(`1 w offers only the cap: "${asked.slice(0, 70)}"`);

// ---- 2. each non-wearable names its own verb; nothing moves -------------------
const order = g.kit.pack.map((it) => it.name).join(',');
for (const [letter, want] of [['a', /q, not w/], ['b', /r, not w/], ['d', /u, not w/], ['e', /z, not w/]]) {
  g.onKitKey(letter);
  const line = lastLines(1);
  if (!want.test(line)) fail(`2 ${letter}`, `letter ${letter} said "${line}"`);
  else if (!g.kitPrompt) fail(`2 ${letter} open`, 'the wear prompt closed on a letter that does not fasten');
  else ok(`2 ${letter}) "${line}"`);
}
if (g.kit.pack.map((it) => it.name).join(',') !== order) fail('2 order', `the pack moved: ${g.kit.pack.map((it) => it.name).join(',')}`);
else ok('2 the pack keeps its letters');

// ---- 3. the cap's letter fastens it ------------------------------------------
g.onKitKey('c');
const worn = Object.values(g.kit.worn || {}).some((it) => it && it.name === 'a plain arming cap');
if (!worn) fail('3 wear', `c did not fasten the cap: "${lastLines(2)}"`);
else if (g.kit.pack.some((it) => it.name === 'a plain arming cap')) fail('3 pack', 'the cap is still in the pack');
else ok('3 c fastens the cap');

// ---- 4. nothing that fastens: said, and no prompt -----------------------------
g.kit.pack = [phial, writ];
g.kitPrompt = null;
g.openPack();
g.onKitKey('w');
if (g.kitPrompt) fail('4 prompt', 'a pack of a phial and a writ opened a wear prompt');
else if (!/Nothing in the pack fastens/.test(lastLines(1))) fail('4 say', `it said "${lastLines(1)}"`);
else ok('4 a pack with nothing to fasten says so, and opens no prompt');

console.log(problems.length ? `wear menu: ${problems.length} problem(s)` : 'wear menu: all ok');
process.exit(problems.length ? 1 : 0);
