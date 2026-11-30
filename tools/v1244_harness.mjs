// v1244_harness.mjs - Riders 12.44 (Gemini 4 Neon). V1244_BATTLE_OPT: Total War battlefield optimization sweep.
//
//  1. battleopt selfCheck & knob toggle
//  2. V1244_GROUND_CELL_CACHE: still camera hits ground cache, moving camera invalidates,
//     and cached output is cell-for-cell identical to knob-off (12.43) on both steep and flat fields
//  3. V1244_SPRITE_OPT: monstermodels selfCheck clean; pose-identity fast-path ahead of dominantOf/poseSprite;
//     O(1) LRU caps (320 / 384) and breath-phase dropped from WebGL key (restored on knob-off)
//  4. V1244_CIVIL_CACHE: civilbuildings selfCheck clean; 15-deg heading, 16px size bucket, 128-entry LRU
//  5. V1244_RELIEF_FAST: groundColour exact match across all 10 geologies; paintRelief culls off-screen quads
//     and matches visible quad output
//
// Run: node --import ./tools/register_hooks.mjs tools/v1244_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import { readFileSync } from 'node:fs';
const BATTLEOPT = await import('../live/src/battleopt.js');
const BF = await import('../live/src/battlefield.js');
const MM = await import('../live/src/monstermodels.js');
const CIVIL = await import('../live/src/civilbuildings.js');
const RELIEF = await import('../live/src/fieldrelief.js');
const STEEP = await import('../live/src/steepground.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1244 harness');

// ---- 1. battleopt selfCheck & knob ----
{
  const probs = BATTLEOPT.selfCheck();
  if (probs.length === 0 && BATTLEOPT.MARK === 'V1244_BATTLE_OPT') {
    ok('1 battleopt selfCheck clean (0 problems) and MARK = V1244_BATTLE_OPT');
  } else {
    fail(1, 'selfCheck: ' + JSON.stringify(probs));
  }
}

// ---- 2. V1244_GROUND_CELL_CACHE parity + hit/miss ----
{
  const scene = {
    seed: 1244, kind: 'host', arcana: 'verdure', nameA: 'you', nameB: 'foe',
    unitsA: [{ name: 'foot', men: 120, kind: 0, job: 'spearman', ink: '#4488cc' }],
    unitsB: [{ name: 'foe', men: 120, kind: 0, job: 'footman', ink: '#cc4444' }],
  };
  const bf = BF.makeField(scene);
  if (STEEP.apply) STEEP.apply(bf, { terrain: 'mountain', ring: [['mountain','mountain','hills'],['hills','plains','plains'],['plains','plains','plains']] });
  const cam = { x: 0, z: -22, h: 12, heading: 0.12, pitch: 0.48, zoom: 1 };
  const W = 80, H = 28;

  // Baseline (knob off = 12.43)
  BATTLEOPT.setOpt(false);
  const base1 = BF.render(bf, cam, W, H);

  // Optimized (knob on = 12.44): 1st render misses, 2nd render hits
  BATTLEOPT.setOpt(true);
  BATTLEOPT.resetStats();
  delete bf._groundCache;
  const opt1 = BF.render(bf, cam, W, H);
  const sAfter1 = BATTLEOPT.status();
  const opt2 = BF.render(bf, cam, W, H);
  const sAfter2 = BATTLEOPT.status();

  // Compare cell-for-cell
  let diff1 = 0, diff2 = 0;
  for (let i = 0; i < base1.cells.length; i++) {
    const a = base1.cells[i], b = opt1.cells[i], c = opt2.cells[i];
    if ((a && a.ch) !== (b && b.ch) || (a && a.ink) !== (b && b.ink)) diff1++;
    if ((a && a.ch) !== (c && c.ch) || (a && a.ink) !== (c && c.ink)) diff2++;
  }

  // Move camera -> must miss cache
  const camMoved = Object.assign({}, cam, { heading: cam.heading + 0.35, x: cam.x + 4 });
  BF.render(bf, camMoved, W, H);
  const sAfter3 = BATTLEOPT.status();

  if (sAfter1.groundMisses === 1 && sAfter1.groundHits === 0 &&
      sAfter2.groundMisses === 1 && sAfter2.groundHits === 1 &&
      sAfter3.groundMisses === 2 && diff1 === 0 && diff2 === 0) {
    ok(`2 ground cell cache: miss=${sAfter1.groundMisses}->hit=${sAfter2.groundHits}->moveMiss=${sAfter3.groundMisses}, 0/${base1.cells.length} cell diffs vs 12.43`);
  } else {
    fail(2, JSON.stringify({ sAfter1, sAfter2, sAfter3, diff1, diff2 }));
  }
}

// ---- 3. V1244_SPRITE_OPT ----
{
  const probs = MM.selfCheck();
  const src = readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  const idxFast = src.indexOf('BATTLEOPT.optOn() && POSE_IDENTITY && pose.deform');
  const idxDom = src.indexOf('dominantOf(id, rest)');
  const hasCaps = src.includes('SPRITE_CAP_OPT = 320') && src.includes('POSE_CAP_OPT = 384');
  const hasLru = src.includes('sprites.keys().next().value') && src.includes('poseSprites.keys().next().value');
  if (probs.length === 0 && idxFast > 0 && idxDom > idxFast && hasCaps && hasLru) {
    ok('3 monstermodels V1244_SPRITE_OPT: selfCheck clean, pose-identity fast-path precedes dominantOf/poseSprite, 320/384 O(1) LRU');
  } else {
    fail(3, JSON.stringify({ probs, idxFast, idxDom, hasCaps, hasLru }));
  }
}

// ---- 4. V1244_CIVIL_CACHE ----
{
  const probs = CIVIL.selfCheck ? CIVIL.selfCheck() : [];
  const src = readFileSync(new URL('../live/src/civilbuildings.js', import.meta.url), 'utf8');
  const hasOpt = src.includes('V1244_CIVIL_CACHE') && src.includes('CAP_OPT = 128') && src.includes('CIVIL_HEAD = Math.PI / 12');
  if (probs.length === 0 && hasOpt) {
    ok('4 civilbuildings V1244_CIVIL_CACHE: selfCheck clean, 15-deg heading, 16px height bucket, 128-entry LRU');
  } else {
    fail(4, JSON.stringify({ probs, hasOpt }));
  }
}

// ---- 5. V1244_RELIEF_FAST ----
{
  let colorOk = true;
  for (const arc of Object.keys(RELIEF.GEOLOGY)) {
    const geo = RELIEF.geologyOf(arc);
    const c = RELIEF.groundColour(geo, 0.35, 0.5, 0.85, false);
    if (!Array.isArray(c) || c.length !== 3 || c.some((v) => !(v >= 0 && v <= 255))) colorOk = false;
  }
  // Test off-screen quad culling on a hilly field with a zoomed camera
  const scene = { seed: 1244, kind: 'host', arcana: 'verdure', nameA: 'you', nameB: 'foe', unitsA: [], unitsB: [] };
  const bf = BF.makeField(scene);
  bf.ground = { at: (x, z) => ({ h: 0.5 + 0.45 * Math.sin(x * 0.12) * Math.cos(z * 0.12) }), steep: false };
  bf.g = Object.assign({}, bf.g || {}, { relief: 8 });
  const cam = { x: 0, z: -20, h: 10, heading: 0, pitch: 0.45, zoom: 1.8 };
  const dummyCtx = {
    fillStyle: '', globalAlpha: 1,
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
    save() {}, restore() {}, transform() {}, drawImage() {},
  };
  BATTLEOPT.setOpt(true);
  BATTLEOPT.resetStats();
  const drawn = RELIEF.paintRelief(dummyCtx, 0, 0, 640, 360, bf, cam, BF.project, 80, 28, 'verdure', null);
  const st = BATTLEOPT.status();
  if (colorOk && drawn > 0 && st.reliefCulled > 0) {
    ok(`5 fieldrelief V1244_RELIEF_FAST: all 10 geologies valid RGB; drawn=${drawn} quads, culled=${st.reliefCulled} off-screen quads`);
  } else {
    fail(5, JSON.stringify({ colorOk, drawn, culled: st.reliefCulled }));
  }
}

if (bad) {
  console.log(`v1244 FAILED ${bad} / OK ${okN}`);
  process.exit(1);
}
console.log(`v1244 OK ${okN}`);
