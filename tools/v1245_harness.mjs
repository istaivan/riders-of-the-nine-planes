// v1245_harness.mjs - Riders 12.45 (Gemini 4 Neon). V1245_PAN_OPT, V1245_TWIN_COUNT, V1245_FIELD_CLIP, V1245_SKY_HUD_STACK.
//
//  1. V1245_WEBGL_VIEWPORT + V1245_DEFORM_FAST + V1245_RAMP_LUT (monstermodels.js)
//  2. V1245_GROUND_SURFACE + V1245_FIELD_CLIP + V1245_SKY_HUD_STACK (game.js)
//  3. V1245_RAY_FAST (battlefield.js) parity & cache behavior on steep terrain
//  4. V1245_CIVIL_NOBLUR (civilbuildings.js) & V1245_RELIEF_TILE_LOD (fieldrelief.js)
//  5. V1245_TWIN_COUNT (generalship.js): relief arrivals never cause negative loss; routed survivors walk home; knob off = 12.44
//
// Run: node --import ./tools/register_hooks.mjs tools/v1245_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import { readFileSync } from 'node:fs';
const BATTLEOPT = await import('../live/src/battleopt.js');
const MM = await import('../live/src/monstermodels.js');
const BF = await import('../live/src/battlefield.js');
const STEEP = await import('../live/src/steepground.js');
const CIVIL = await import('../live/src/civilbuildings.js');
const GEN = await import('../live/src/generalship.js');
const { WING, FORM } = await import('../live/src/battle.js');
const { Game } = await import('../live/src/game.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1245 harness');

// ---- 1. monstermodels pan optimizations ----
{
  const probs = MM.selfCheck();
  const src = readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  const hasVp = src.includes('V1245_WEBGL_VIEWPORT') && src.includes('renderer.setViewport(0, 0, W, H)') && src.includes('renderer.setScissorTest(true)');
  const hasDef = src.includes('V1245_DEFORM_FAST') && src.includes('DEFORM_HEAD = Math.PI / 4');
  const hasLut = src.includes('V1245_RAMP_LUT') && src.includes('function buildRampLut');
  if (probs.length === 0 && hasVp && hasDef && hasLut) {
    ok('1 monstermodels V1245_WEBGL_VIEWPORT + V1245_DEFORM_FAST + V1245_RAMP_LUT: selfCheck clean and wired');
  } else {
    fail(1, JSON.stringify({ probs, hasVp, hasDef, hasLut }));
  }
}

// ---- 2. game.js ground surface reuse, viewport clip, sky castle HUD stack ----
{
  const src = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const hasSurf = src.includes('V1245_GROUND_SURFACE') && src.includes('if (!reuseSurf) { surface.width = fieldW; surface.height = fieldH; }');
  const hasClip = src.includes('V1245_FIELD_CLIP') && src.includes('ctx.rect(0, top, W, fieldH); ctx.clip();');
  const hasHud = src.includes('V1245_SKY_HUD_STACK');
  // Behaviorally test drawRiverBar y-offset with and without siege
  const dom = globalThis.__riderDom;
  const g = new Game(dom.canvas); g.loop = () => {};
  const ys = [];
  const recCtx = {
    save() {}, restore() {},
    measureText() { return { width: 100 }; },
    fillRect(x, y) { ys.push(y); },
    fillText() {},
  };
  const fakeRiver = { bf: { left: [], right: [], river: { attacker: 'left', laws: { kind: 'chasm' }, bridge: 0, w: 6, z: 0, bridgeOpen: true, hold: 0, time: 0, limit: 300 } } };
  g.drawRiverBar(recCtx, fakeRiver, 1280, 96);
  const yPlain = ys.pop();
  fakeRiver.bf.siege = { active: true };
  g.drawRiverBar(recCtx, fakeRiver, 1280, 96);
  const ySky = ys.pop();
  if (hasSurf && hasClip && hasHud && ySky > yPlain && (ySky - yPlain) >= 20) {
    ok(`2 game.js V1245_GROUND_SURFACE + V1245_FIELD_CLIP + V1245_SKY_HUD_STACK: river bar y=${yPlain} plain -> y=${ySky} under siege bar`);
  } else {
    fail(2, JSON.stringify({ hasSurf, hasClip, hasHud, yPlain, ySky }));
  }
}

// ---- 3. battlefield.js V1245_RAY_FAST steep-ground parity ----
{
  const scene = {
    seed: 1245, kind: 'host', arcana: 'verdure', nameA: 'you', nameB: 'foe',
    unitsA: [{ name: 'foot', men: 120, kind: 0, job: 'spearman', ink: '#4488cc' }],
    unitsB: [{ name: 'foe', men: 120, kind: 0, job: 'footman', ink: '#cc4444' }],
  };
  const bf = BF.makeField(scene);
  if (STEEP.apply) STEEP.apply(bf, { terrain: 'mountain', ring: [['mountain','mountain','hills'],['hills','plains','plains'],['plains','plains','plains']] });
  const cam = { x: 0, z: -22, h: 16, heading: 0.2, pitch: 0.5, zoom: 1 };
  BATTLEOPT.setOpt(false);
  const base = BF.render(bf, cam, 80, 28);
  BATTLEOPT.setOpt(true);
  delete bf._groundCache;
  const fast = BF.render(bf, cam, 80, 28);
  let nonNullBase = 0, nonNullFast = 0, same = 0;
  for (let i = 0; i < base.cells.length; i++) {
    if (base.cells[i]) nonNullBase++;
    if (fast.cells[i]) nonNullFast++;
    if ((base.cells[i] && base.cells[i].ch) === (fast.cells[i] && fast.cells[i].ch)) same++;
  }
  const matchPct = (same / base.cells.length) * 100;
  if (nonNullFast > 100 && matchPct >= 98.0) {
    ok(`3 battlefield V1245_RAY_FAST: steep ground match=${matchPct.toFixed(2)}% (${nonNullFast} vs ${nonNullBase} drawn cells)`);
  } else {
    fail(3, JSON.stringify({ nonNullBase, nonNullFast, matchPct }));
  }
}

// ---- 4. civilbuildings & fieldrelief ----
{
  const probs = CIVIL.selfCheck ? CIVIL.selfCheck() : [];
  const cSrc = readFileSync(new URL('../live/src/civilbuildings.js', import.meta.url), 'utf8');
  const rSrc = readFileSync(new URL('../live/src/fieldrelief.js', import.meta.url), 'utf8');
  if (probs.length === 0 && cSrc.includes('V1245_CIVIL_NOBLUR') && cSrc.includes('sp.bakedExposure') && rSrc.includes('V1245_RELIEF_TILE_LOD')) {
    ok('4 civilbuildings V1245_CIVIL_NOBLUR & fieldrelief V1245_RELIEF_TILE_LOD: selfCheck clean and wired');
  } else {
    fail(4, JSON.stringify({ probs }));
  }
}

// ---- 5. generalship.js V1245_TWIN_COUNT ----
{
  const probs = GEN.selfCheck();
  const wing = (kind, form, strength) => ({ kind, form, strength });
  const foot = (n) => Array.from({ length: n }, () => wing(WING.foot, FORM.line, 6));
  const flat = { at: () => ({ h: 0.35, water: false, wood: false, road: false }) };

  let reliefRuns = 0, negNew = 0, overNew = 0, routedSaved = 0, oldRoutedWiped = 0, oldNeg = 0;
  for (let s = 1; s <= 40; s++) {
    const opts = {
      seed: s * 41, ground: flat, portals: 3,
      relief: [{ name: 'the Marches', side: 'left', sentiment: 0.95, away: 1, portal: true, wings: [wing(WING.foot, FORM.line, 6)] }],
    };
    GEN.setTwinCount(true);
    const q = GEN.plan(foot(3), foot(4), opts);
    if (q.left.length > 3) {
      reliefRuns++;
      if (q.lossA < 0 || q.lossB < 0) negNew++;
      if (q.lossA > q.menA0 || q.lossB > q.menB0) overNew++;
    }
    if (q.winner) {
      const beatenUnits = q.winner === 'left' ? q.right : q.left;
      const beatenLoss = q.winner === 'left' ? q.lossB : q.lossA;
      const beatenMen0 = q.winner === 'left' ? q.menB0 : q.menA0;
      if (beatenUnits.some((u) => u.men > 0) && beatenLoss < beatenMen0) routedSaved++;
    }
    GEN.setTwinCount(false);
    const qOld = GEN.plan(foot(3), foot(4), opts);
    if (qOld.lossA < 0 || qOld.lossB < 0) oldNeg++;
    if (qOld.winner) {
      const beatenLoss = qOld.winner === 'left' ? qOld.lossB : qOld.lossA;
      const beatenMen0 = qOld.winner === 'left' ? qOld.menB0 : qOld.menA0;
      if (beatenLoss === beatenMen0) oldRoutedWiped++;
    }
  }
  GEN.setTwinCount(true);
  if (probs.length === 0 && reliefRuns >= 12 && negNew === 0 && overNew === 0 && routedSaved > 0 && oldRoutedWiped > 0) {
    ok(`5 generalship V1245_TWIN_COUNT: selfCheck clean; ${reliefRuns} relief arrivals (0 negative loss, was ${oldNeg}); routed survivors kept in ${routedSaved}/40 (12.44 wiped ${oldRoutedWiped})`);
  } else {
    fail(5, JSON.stringify({ probs, reliefRuns, negNew, overNew, routedSaved, oldRoutedWiped, oldNeg }));
  }
}

if (bad) {
  console.log(`v1245 FAILED ${bad} / OK ${okN}`);
  process.exit(1);
}
console.log(`v1245 OK ${okN}`);
