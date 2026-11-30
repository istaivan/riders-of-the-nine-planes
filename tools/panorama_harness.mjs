// ============================================================================
// PANORAMA HARNESS — v11.10. The Specula of the realms and the Aleph of the
// Nine Planes (Douglas, 2026-10-18).
//
//   1. panorama.js self-check.
//   2. the planar minimap sits beneath the immediate minimap, the same width
//      and height, on the right edge — and only while the realm's speculum is
//      held (without it, one dim line says how it is had).
//   3. the three doors: ground at your Works (and it costs), given by a
//      friend, found in a felled outsider's leavings.
//   4. the Aleph: refused below five specula; begun at five; standing, the
//      Atlas opens the SuperPanorama, the wheel and +/- move its own zoom,
//      and every house is watched.
//   5. the specula ride the save.
//
//   node --import ./tools/register_hooks.mjs tools/panorama_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const PANO = await import('../live/src/panorama.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('panorama harness');

{
  const s = PANO.selfCheck();
  if (s.length) fail('1 rules', s.join('; ')); else ok('1 panorama.js self-check: names, doors, the Aleph\'s gate, the projection');
}

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11101;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.heraldOffice = null; g.state = 'play';

// ---- 2. beneath the immediate minimap ------------------------------------------------
{
  const realm = g.realmHere();
  g.render();
  const hit = (key) => (g._menuHits || []).find((h) => h && h.key === key);
  const mini = hit('pane:minimap');
  if (!mini) fail('2 mini', 'no immediate minimap in plain play');
  else if (hit('pane:speculum')) fail('2 unheld', 'the planar minimap drew without the speculum');
  else {
    PANO.grant(g.specula, realm);
    g.render();
    const spec = hit('pane:speculum');
    if (!spec) fail('2 held', `holding ${PANO.speculumName(realm)} drew no planar minimap`);
    else if (spec.x !== mini.x || spec.w !== mini.w) fail('2 edge', `the planar minimap is at x ${spec.x} w ${spec.w}; the minimap at x ${mini.x} w ${mini.w}`);
    else if (!(spec.y > mini.y + mini.h - 1)) fail('2 below', `the planar minimap (y ${spec.y}) is not beneath the minimap (ends ${mini.y + mini.h})`);
    else if ((spec.h - 26) > (mini.h - 46) + 1) fail('2 size', `the planar map is ${spec.h - 26} high, taller than the minimap's map ${mini.h - 46}`);
    else if (spec.y + spec.h > g.bottomHudLayout().barTop) fail('2 spells', `the planar minimap (to y ${spec.y + spec.h}) runs over the spell bar (from y ${g.bottomHudLayout().barTop})`);
    else ok(`2 ${PANO.speculumName(realm, (await import('../live/src/data.js')).PLANES)} draws beneath the minimap on the right edge, the same width (${mini.w}), map height ${spec.h - 26} of ${mini.h - 46}, clear of the spell bar`);
    delete g.specula[realm];
  }
}

// ---- 3. the three doors --------------------------------------------------------------------
{
  const realm = g.realmHere();
  g.coin = 39; g.stores = Object.assign(g.stores || {}, { parchment: 10, iron: 10 });
  g.grindSpeculum();
  if (PANO.holds(g.specula, realm)) fail('3 cost', 'a speculum was ground for 39 coin');
  g.coin = 100;
  g.grindSpeculum();
  if (!PANO.holds(g.specula, realm) || g.coin !== 60 || g.stores.parchment !== 4 || g.stores.iron !== 6) fail('3 grind', `grinding: held ${PANO.holds(g.specula, realm)}, coin ${g.coin}, parchment ${g.stores.parchment}, iron ${g.stores.iron}`);
  else ok(`3 ground at your Works: ${PANO.speculumName(realm)} for 40 coin, 6 parchment, 4 iron (and 39 coin was refused)`);
  delete g.specula[realm];
  let found = 0;
  for (let i = 0; i < 60; i++) { delete g.specula[realm]; g.maybeDropSpeculum('outsider', `h${i}`); if (PANO.holds(g.specula, realm)) found++; }
  if (found < 10 || found > 32) fail('3 drop', `a felled outsider left the speculum ${found} times in 60`);
  else ok(`3 found: a felled outsider left it ${found} times in 60 (one in three)`);
  delete g.specula[realm];
  const friend = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  if (!friend) fail('3 gift', 'no house holds ground');
  else {
    friend.favour = 9;
    const before = PANO.heldCount(g.specula);
    for (let s = 0; s < 40 && PANO.heldCount(g.specula) === before; s++) { g._season = (g._season | 0) + 1; g.panoramaSeason(); }
    if (PANO.heldCount(g.specula) === before) fail('3 gift', `${friend.name}, a friend, sent nothing in 40 seasons`);
    else ok(`3 given: ${friend.name}, a friend, sends a speculum of a realm it holds`);
  }
}

// ---- 4. the Aleph ------------------------------------------------------------------------------
{
  const realms = ['reach', 'fire', 'frost', 'shadow', 'verdant', 'material'];
  g.specula = { reach: true };
  g.coin = 200;
  const n0 = (g.wonders || []).length;
  g.beginAleph({ name: 'your seat', townKey: 'seat' });
  if ((g.wonders || []).length !== n0) fail('4 gate', 'the Aleph was begun with one speculum');
  for (const r of realms) PANO.grant(g.specula, r);
  g.wonders = (g.wonders || []).filter((w) => w && !(w.holder === 'you' && !w.done));
  g.beginAleph({ name: 'your seat', townKey: 'seat' });
  const w = (g.wonders || []).find((x) => x && x.effect === 'aleph' && x.holder === 'you');
  if (!w) fail('4 begin', 'five realms\' specula did not open the Aleph');
  else {
    ok(`4 ${w.name}: refused at one speculum, begun at ${PANO.heldCount(g.specula)}`);
    w.done = true;
    // breaking ground leaves the Works hall open, as it should, and an open
    // modal takes the keys first: in play the hall is closed before the Atlas
    console.log('  (worksOpen after beginAleph: ' + !!g.worksOpen + ')');
    g.worksOpen = null;
    g.atlasFrom = 'play'; g.state = 'atlas'; g.atlasScale = 'lattice';
    pressKey('a');
    let threw = null;
    try { g.render(); g.drawAtlas(); } catch (e) { threw = e; }
    if (g.atlasScale !== 'aleph') fail('4 atlas', `A in the Atlas left the scale at ${g.atlasScale}`);
    else if (threw) fail('4 draw', `the SuperPanorama threw: ${threw.message}`);
    else ok('4 standing, A in the Atlas opens the SuperPanorama, and it draws');
    const z0 = g.alephZoom || 1;
    pressKey('+');
    const z1 = g.alephZoom;
    const playZoom = g.zoom || 1;
    g.onWheel && g.onWheel({ deltaY: -100, preventDefault() {} });
    if (!(z1 > z0)) fail('4 zoom', `+ left the SuperPanorama's zoom at ${z1}`);
    else if ((g.zoom || 1) !== playZoom) fail('4 own zoom', 'the wheel moved the world\'s zoom, not the SuperPanorama\'s');
    else ok(`4 + zooms the SuperPanorama (${z0.toFixed(2)} -> ${z1.toFixed(2)}), and the world's zoom is left alone`);
    pressKey('ArrowDown');
    if (!((g.alephFocus | 0) >= 1)) fail('4 focus', 'the arrows do not move the focus');
    g.spiesOn = {};
    g.panoramaSeason();
    const lords = (g.greatGame.lords || []).filter((l) => l && !l.isPlayer && l.name);
    const watched = lords.filter((l) => (g.spiesOn[l.name] | 0) >= 1).length;
    if (watched !== lords.length) fail('4 eyes', `the Aleph watches ${watched} of ${lords.length} houses`);
    else ok(`4 the Aleph keeps an eye in all ${lords.length} houses`);
  }
}

// ---- 5. the save ------------------------------------------------------------------------------
{
  const st = g.serializeRun();
  if (!st.specula || PANO.heldCount(st.specula) !== PANO.heldCount(g.specula)) fail('5 save', `the save carries ${JSON.stringify(st.specula)}`);
  else ok(`5 the save carries ${PANO.heldCount(st.specula)} specula`);
}

// ---- 6. v11.11: F10 Speculum & Aleph toggle buttons -------------------------------------------
{
  g.state = 'play';
  g._debugElevation = 0;
  g.specula = {};
  g.wonders = [];
  g.render();
  const hit = (key) => (g._menuHits || []).find((h) => h && h.key === key);
  if (hit('f10:speculum') || hit('f10:aleph')) {
    fail('6 before-f10', 'F10 panorama buttons appeared before F10 was pressed');
  } else {
    pressKey('F10');
    g.render();
    const bSpec = hit('f10:speculum');
    const bAleph = hit('f10:aleph');
    const realm = g.realmHere();
    if (!bSpec || !bAleph) {
      fail('6 f10-appear', `after F10, buttons missing: spec=${!!bSpec}, aleph=${!!bAleph}`);
    } else {
      const clickHit = (h) => g.onPointerDown({ clientX: h.x + 8, clientY: h.y + 8, button: 0, preventDefault() {} });
      clickHit(bSpec);
      const specOn1 = PANO.holds(g.specula, realm);
      g.render();
      clickHit(hit('f10:speculum'));
      const specOn2 = PANO.holds(g.specula, realm);
      g.render(); // refresh after speculum toggle
      clickHit(hit('f10:aleph'));
      const alephOn1 = g.alephStands();
      g.render();
      clickHit(hit('f10:aleph'));
      const alephOn2 = g.alephStands();
      if (!specOn1 || specOn2) fail('6 f10-spec-toggle', `clicking f10:speculum toggled ${specOn1} -> ${specOn2}`);
      else if (!alephOn1 || alephOn2) fail('6 f10-aleph-toggle', `clicking f10:aleph toggled ${alephOn1} -> ${alephOn2}`);
      else ok(`6 F10 buttons appear on F10 and toggle ${PANO.speculumName(realm)} (ON/OFF) and the Aleph of the Nine Planes Wonder (ON/OFF)`);
    }
  }
}

console.log(problems.length ? `panorama: ${problems.length} problem(s)` : 'panorama: all ok');
process.exit(problems.length ? 1 : 0);
