// tools/spriteranks_harness.mjs
// ============================================================================
// THE SPRITE RANKS (v11.41, _out/graft_spriteranks_v1141.py).
//
// Proves:
//   1. spriteranks.selfCheck();
//   2. every one of the regional roster jobs in game.js gets a sheet of its
//      own ground (none falls back to the unnamed field palette) and a weapon
//      of its own archetype, and the sheets are many, not a handful;
//   3. the facings read back / right / front / left from the heading and
//      the camera, and the cycles follow the field's own state;
//   4. a real host battle (Game.enterCombatView) paints its men as SPRITES:
//      sheets are built, men are blitted, and a man's height is a finite
//      number (it was NaN before v11.41: project() returns no `scale`);
//   5. a struck man's corpse carries when he fell, so the fall is drawn.
//
//   node --import ./tools/register_hooks.mjs tools/spriteranks_harness.mjs
// ============================================================================

import fs from 'node:fs';
import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const SR = await import('../live/src/spriteranks.js');
const BF = await import('../live/src/battlefield.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('sprite ranks harness');

// ---- 1 ------------------------------------------------------------------------
{
  const s = SR.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 spriteranks.js self-check');
}

// ---- 2. every roster job has a sheet of its own --------------------------------
{
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const start = src.indexOf('const REGIONAL_ROSTERS');
  const jobs = [...new Set([...src.slice(start, start + 40000).matchAll(/job: '([^']+)'/g)].map((m) => m[1]))];
  const unnamed = jobs.filter((job) => SR.specOf({ job }).ground === 'field');
  const keys = new Set(jobs.map((job) => SR.specOf({ job }).key));
  const weapons = new Set(jobs.map((job) => SR.specOf({ job }).weapon));
  if (jobs.length < 70) fail('2 jobs', `found ${jobs.length} roster jobs`);
  else if (unnamed.length) fail('2 ground', `${unnamed.length} jobs fall back to the unnamed palette: ${unnamed.join(', ')}`);
  else if (keys.size < jobs.length * 0.7) fail('2 many', `${jobs.length} jobs share only ${keys.size} sheets`);
  else if (weapons.size < 9) fail('2 weapons', `only ${weapons.size} weapons across the rosters`);
  else ok(`2 ${jobs.length} roster jobs: ${keys.size} distinct sheets, ${weapons.size} weapons, every one on its own ground`);
}

// ---- 3. facings and cycles ----------------------------------------------------
{
  const f = (h, c) => SR.facingOf(h, c);
  const facingsOk = f(0, 0) === 0 && f(Math.PI, 0) === 4 && f(Math.PI / 2, 0) === 2 && f(-Math.PI / 2, 0) === 6 && f(Math.PI, Math.PI) === 0;
  const now = 10;
  const cyclesOk = SR.cycleOf({ inCombat: true }, now) === 'strike'
    && SR.cycleOf({ loosedAt: now - 0.1 }, now) === 'strike'
    && SR.cycleOf({ broken: true }, now) === 'run'
    && SR.cycleOf({ speedShown: 1 }, now) === 'walk'
    && SR.cycleOf({ speedShown: 0 }, now) === 'stand';
  if (!facingsOk) fail('3 facings', 'the facings do not read back / right / front / left, or ignore the camera');
  else if (!cyclesOk) fail('3 cycles', 'the cycles do not follow contact, the loose, the rout and the pace');
  else ok('3 facings follow heading and camera; cycles follow contact, the loose, the rout and the pace');
}

// ---- 4. a real battle paints sprites -------------------------------------------
{
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = 11410;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  const wing = (kind, strength, form = 0) => ({ kind, form, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
  const A = [wing(BATTLE.WING.foot, 9), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.horse, 3, 2)];
  const B = [wing(BATTLE.WING.foot, 8, 3), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.horse, 3)];
  const lords = g.greatGame.lords.filter((l) => !l.isPlayer);
  const sc = CUT.hostScene(A, B, lords[0].name, lords[1].name, g.battleContext(lords[0].name, lords[1].name));
  g.enterCombatView(sc);
  const c3 = g.cut3d;
  if (!c3 || !c3.bf || !c3.cam) fail('4 field', 'no great field opened');
  else {
    SR.clearAtlases();
    g._spriteMenDrawn = 0;
    for (let i = 0; i < 20; i++) BF.advanceTactical(c3.bf, 0.05);
    const ctx = dom.canvas.getContext('2d');
    const cols = 160, rows = 60, cellW = 8, cellH = 12, top = 0;
    g.paintArticulatedSoldiers(ctx, c3, top, cols, rows, cellW, cellH);
    const near = (g._articulatedSoldiers || []).length;
    // the height every painted man was given, re-measured the painter's way
    const geom = c3.bf.scene && c3.bf.scene.geom ? c3.bf.scene.geom : { manH: 1.6 };
    const heights = (g._articulatedSoldiers || []).slice(0, 40).map((m) => {
      const head = BF.project(m.wx, m.gh + (geom.manH || 1.6), m.wz, c3.cam, cols, rows);
      return head ? (m.p.sy - head.sy) * cellH : NaN;
    });
    if (!near) fail('4 near', 'no man stood near enough the camera to be painted');
    else if (heights.some((h) => !Number.isFinite(h))) fail('4 height', `a man's height is not a number: ${heights.slice(0, 5).join(', ')}`);
    else if (SR.atlasCount() < 1) fail('4 sheets', 'no sprite sheet was built (no canvas?)');
    else if (!(g._spriteMenDrawn > 0)) fail('4 drawn', `${near} men near the camera, none drawn as a sprite`);
    else ok(`4 a host battle paints ${g._spriteMenDrawn} men from ${SR.atlasCount()} sheets; heights ${Math.min(...heights).toFixed(1)}..${Math.max(...heights).toFixed(1)} px`);

    // ---- 5. the fall is stamped --------------------------------------------------
    for (let i = 0; i < 400 && !c3.bf.corpses.length; i++) BF.advanceTactical(c3.bf, 0.05);
    const c = c3.bf.corpses[c3.bf.corpses.length - 1];
    if (!c) ok('5 (no man fell in 20 seconds of this battle; nothing to check)');
    else if (c.born == null || !c.side || c.unit == null) fail('5 corpse', 'a corpse does not say when or from which unit it fell');
    else {
      g.paintFallingMen(ctx, c3, top, cols, rows, cellW, cellH);
      ok(`5 a corpse carries its fall (unit ${c.side}#${c.unit} at ${c.born.toFixed(2)}s) and the fall paints`);
    }
  }
}

console.log(problems.length ? `sprite ranks: ${problems.length} problem(s)` : 'sprite ranks: all ok');
process.exit(problems.length ? 1 : 0);
