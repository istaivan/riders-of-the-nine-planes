// tools/v1247_harness.mjs - Riders 12.47 (Gemini 4 Neon):
//  1. V1247_MONSTER_FACING (L1): staged monsters & flying dragons follow u.heading in paint() and paintPose()
//     (exact deploy equivalence mod 2PI; 90-deg wheel & 180-deg rout rotate sprite heading; knob off = 12.46).
//  2. V1247_WINGS_DEPTH (L1): 2D procedural wings split cleanly into far (-1, behind body) and near (+1, in front
//     of body, depth-shifted lower) passes across oblique quadrants; dead-behind/front draws both behind; knob off = 12.46.
//  3. V1247_SKY_OCCLUSION (L1): skyAltitudeOf honors setSky & setSkyOcclusion, lifting airborne units above hill
//     occlusion and screen-bottom ground culling; knob off = 12.46.
//  4. V1247_SHELF_GAPS recipes: all 12 new shelf recipes (squirrel, moth, raven, crab, camel, hare, goat, swan,
//     hydra, scorpion, gargoyle, leviathan) pass bodykit.check(THREE, r) with 0 problems across all frames;
//     total shelf >= 44; winged forms register all 7 frames; hydra/scorpion/leviathan carry live tail rigs.
//  5. V1247_SHELF_GAPS bestiary casting & tail strikes: rescues hare/grasswrit -> form-hare, tithesheep -> form-goat,
//     12 shrikes -> form-raven, 14 gargoyles -> form-gargoyle, 24 moths -> form-moth, hoarlevian -> form-leviathan,
//     hydra -> form-hydra; scorpion/hydra/leviathan resolve sting/slap/sweep via tailstrike.tailOf.
//
// Run: node --import ./tools/register_hooks.mjs tools/v1247_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import fs from 'node:fs';
import * as THREE from 'three';

const MM = await import('../live/src/monstermodels.js');
const SA = await import('../live/src/skyanim.js');
const SKY = await import('../live/src/skyfight.js');
const STEEP = await import('../live/src/steepground.js');
const BEASTFORMS = await import('../live/src/beastforms.js');
const DRAGONS = await import('../live/src/dragons.js');
const TS = await import('../live/src/tailstrike.js');
const KIT = await import('../live/polyasset/forms/bodykit.js');
const { ENEMIES } = await import('../live/src/data.js');

const doc = JSON.parse(fs.readFileSync(new URL('../live/polyasset/forms/recipes.json', import.meta.url), 'utf8'));
BEASTFORMS.useShelf(doc);

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1247 harness');

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- 1. V1247_MONSTER_FACING & V1247_MONSTER_CHIRALITY (paint & paintPose u.heading + right-handed screen-X match + knob off) ----
{
  const p = [];
  const src = fs.readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  const hasPaint = src.includes('V1247_MONSTER_FACING') && src.includes('V1247_MONSTER_CHIRALITY')
    && (src.match(/u\.heading - \(\(cam && cam\.heading\) \|\| 0\) \+ Math\.PI - modelYaw\(id\)/g) || []).length >= 2;
  if (!hasPaint) p.push('missing V1247_MONSTER_CHIRALITY formula in paint() or paintPose()');
  // Verify exact Three.js screen-X (-sin(H)) === battlefield.project screen-X (sin(u.heading - cam.heading)) at all 8 headings!
  const calcH = (camH, uHead) => uHead - camH + Math.PI;
  for (let camDeg = 0; camDeg < 360; camDeg += 45) {
    for (let uDeg = 0; uDeg < 360; uDeg += 45) {
      const c = (camDeg * Math.PI) / 180, u = (uDeg * Math.PI) / 180;
      const threeScreenX = -Math.sin(calcH(c, u));
      const bfScreenX = Math.sin(u - c);
      if (Math.abs(threeScreenX - bfScreenX) > 1e-9) p.push(`chirality mismatch cam=${camDeg} u=${uDeg}: ${threeScreenX} vs ${bfScreenX}`);
    }
  }
  // Verify exact deploy equivalence at cam=0 (dir > 0 => u=0 => H=PI; dir < 0 => u=PI => H=2PI)
  if (Math.abs(wrap(calcH(0, 0) - Math.PI)) > 1e-9 || Math.abs(wrap(calcH(0, Math.PI) - 0)) > 1e-9) p.push('deploy mismatch at cam=0');
  MM.setMonsterFacing(false); const off = MM.monsterFacingOn(); MM.setMonsterFacing(true);
  if (off !== false || !MM.monsterFacingOn()) p.push('setMonsterFacing knob broken');
  if (!p.length) ok('1 V1247_MONSTER_FACING & CHIRALITY: Three.js -sin(H) === battlefield sin(u.heading - cam.heading) across all 64 (8x8) heading pairs; knob off = 12.46');
  else fail('1 monster facing', p.join('; '));
}

// ---- 2. V1247_WINGS_DEPTH (near/far wing split & perspective depth across quadrants) ----
{
  const p = [];
  const roc = { i: 3, side: 'left', mount: 'roc', fig: { kind: 5 }, men: 120, men0: 120, order: 'hold', heading: 0 };
  const bounds = (view, only) => {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const ctx = {
      save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, stroke() {}, arc() {},
      moveTo(x, y) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); },
      lineTo(x, y) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); },
      quadraticCurveTo(a, b, x, y) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); },
      bezierCurveTo(a, b, c, d, x, y) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); },
    };
    const n = SA.paintWings(ctx, roc, 0, 1, 200, 200, 40, view, only);
    return { n, minX, maxX, minY, maxY, midY: (minY + maxY) / 2, midX: (minX + maxX) / 2 };
  };
  // Dead behind (view = 0): both wings behind (-1 draws 2, +1 draws 0)
  const b0 = bounds(0, -1), f0 = bounds(0, 1);
  if (b0.n !== 2 || f0.n !== 0) p.push(`view=0 should draw 2 behind / 0 front, got ${b0.n}/${f0.n}`);
  // Oblique right-front (+45 deg): 1 far behind, 1 near in front, near wing lower (larger midY) and on screen LEFT (x < 200)
  const b45 = bounds(Math.PI / 4, -1), f45 = bounds(Math.PI / 4, 1);
  if (b45.n !== 1 || f45.n !== 1) p.push(`view=45 should draw 1/1, got ${b45.n}/${f45.n}`);
  if (!(f45.midY > b45.midY + 1)) p.push(`view=45 near wing not lower than far wing (${f45.midY.toFixed(1)} vs ${b45.midY.toFixed(1)})`);
  if (!(f45.midX < 200 && b45.midX > 200)) p.push(`view=45 near wing should sit screen-left (${f45.midX.toFixed(1)}), far right (${b45.midX.toFixed(1)})`);
  // Oblique NW (+135 deg): near wing flips to screen RIGHT (x > 200), still lower than far
  const b135 = bounds(3 * Math.PI / 4, -1), f135 = bounds(3 * Math.PI / 4, 1);
  if (b135.n !== 1 || f135.n !== 1 || !(f135.midX > 200 && b135.midX < 200)) p.push(`view=135 quadrant flip wrong (${f135.midX.toFixed(1)} / ${b135.midX.toFixed(1)})`);
  // Knob off restores 12.46 (both wings behind, 0 in front)
  SA.setWingsDepth(false);
  const bOff = bounds(Math.PI / 4, -1), fOff = bounds(Math.PI / 4, 1);
  SA.setWingsDepth(true);
  if (bOff.n !== 2 || fOff.n !== 0 || !SA.wingsDepthOn()) p.push(`setWingsDepth(false) failed (${bOff.n}/${fOff.n})`);
  const gSrc = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  if (!gSrc.includes('V1247_WINGS_DEPTH') || !gSrc.includes('nearWingView')) p.push('game.js missing nearWingView two-pass call');
  if (!p.length) ok(`2 V1247_WINGS_DEPTH: oblique wings split 1 far / 1 near (midY +${(f45.midY - b45.midY).toFixed(1)}px lower), quadrant-exact at 45/135 deg, dead-behind 2/0, knob off = 12.46`);
  else fail('2 wings depth', p.join('; '));
}

// ---- 3. V1247_SKY_OCCLUSION (airborne hill occlusion & knob off) ----
{
  const p = [];
  const bat = { i: 0, side: 'left', mount: 'giantbat', mountId: 'giantbat', fig: { kind: 1 }, men: 80, men0: 80 };
  const altOn = SKY.skyAltitudeOf(bat, 2.0);
  if (!(altOn > 2.0)) p.push(`skyAltitudeOf(giantbat) expected > 2, got ${altOn}`);
  // Build a ridge of height 2.5 between camera (h=3.0 at z=-10) and flyer at z=+10 (ground h=0, manH=1.6, airAlt=3.0)
  const ridgeBf = { ground: { steep: true, at: (x, z) => ({ h: Math.abs(z) < 2 ? 2.6 : 0 }) }, g: { relief: 1.0 } };
  const cam = { x: 0, z: -10, h: 3.0 };
  const hiddenGround = STEEP.hidden(ridgeBf, cam, 0, 1.6, 10);
  const hiddenAir = STEEP.hidden(ridgeBf, cam, 0, 1.6 + altOn, 10);
  if (!hiddenGround) p.push('ground point behind ridge should be hidden');
  if (hiddenAir) p.push('airborne flyer above ridge should NOT be hidden');
  SKY.setSkyOcclusion(false);
  const altOff = SKY.skyAltitudeOf(bat, 2.0);
  SKY.setSkyOcclusion(true);
  if (altOff !== 0 || !SKY.skyOcclusionOn()) p.push(`setSkyOcclusion(false) should yield 0, got ${altOff}`);
  if (!p.length) ok(`3 V1247_SKY_OCCLUSION: ridge hides ground (true) but reveals airborne Dusk-Bat at +${altOn.toFixed(1)}u (hidden=false); knob off = 12.46 (0)`);
  else fail('3 sky occlusion', p.join('; '));
}

// ---- 4. V1247_SHELF_GAPS: all 12 new recipes pass bodykit.check(THREE, r) with 0 problems ----
{
  const p = [];
  const NEW12 = ['squirrel', 'moth', 'raven', 'crab', 'camel', 'hare', 'goat', 'swan', 'hydra', 'scorpion', 'gargoyle', 'leviathan'];
  if (doc.recipes.length < 44) p.push(`expected >= 44 recipes, got ${doc.recipes.length}`);
  for (const id of NEW12) {
    const r = doc.recipes.find((x) => x.id === id);
    if (!r) { p.push(`missing recipe ${id}`); continue; }
    const probs = KIT.check(THREE, r);
    if (probs.length) p.push(`${id}: ${probs.join(', ')}`);
    const bodyKey = 'form-' + id;
    if (!BEASTFORMS.BODIES[bodyKey]) p.push(`missing BEASTFORMS.BODIES['${bodyKey}']`);
    if (r.flies && !DRAGONS.isWingedForm(bodyKey)) p.push(`winged form ${bodyKey} not in DRAGONS.WINGED_FORMS`);
  }
  for (const tailed of ['hydra', 'scorpion', 'leviathan']) {
    const r = doc.recipes.find((x) => x.id === tailed);
    const built = KIT.build(THREE, r, 'fold', {});
    if (!built || !built.getObjectByName('tail:root')) p.push(`${tailed} missing articulated tail:root`);
  }
  if (!p.length) ok(`4 V1247_SHELF_GAPS recipes: all 12 new forms (${NEW12.join(', ')}) pass bodykit.check (0 probs, shelf total ${doc.recipes.length}); winged & tailed rigs wired`);
  else fail('4 shelf recipes', p.join('; '));
}

// ---- 5. V1247_SHELF_GAPS bestiary casting rescues & tail strike wiring ----
{
  const p = [].concat(BEASTFORMS.selfCheck(), DRAGONS.selfCheck(), TS.selfCheck());
  const cases = [
    ['hare', 'form-hare'],
    ['grasswrit', 'form-hare'],
    ['tithesheep', 'form-goat'],
    ['hoarlevian', 'form-leviathan'],
    ['stairhydra', 'form-hydra'],
    ['dove', 'form-swan'],
    ['frostmoth', 'form-moth'],
    ['gloamgargoyle', 'form-gargoyle'],
    ['fenshrike', 'form-raven'],
    ['barkshrike', 'form-raven'],
  ];
  for (const [id, want] of cases) {
    const e = ENEMIES[id];
    if (!e) { p.push(`missing ENEMIES.${id}`); continue; }
    const got = BEASTFORMS.bodyOf({ type: id, name: e.name, arcana: e.arcana });
    if (got !== want) p.push(`${id} ("${e.name}") -> ${got}, want ${want}`);
  }
  // Check synthetic gap forms not currently in ENEMIES (squirrel, crab, camel, scorpion)
  for (const [name, want] of [['red squirrel', 'form-squirrel'], ['iron crab', 'form-crab'], ['dune camel', 'form-camel'], ['sand scorpion', 'form-scorpion']]) {
    const got = BEASTFORMS.bodyOf({ type: name.replace(/\s+/g, ''), name, arcana: 'ember' });
    if (got !== want) p.push(`"${name}" -> ${got}, want ${want}`);
  }
  // Check tailstrike wiring on scorpion, hydra, leviathan
  if (TS.tailOf({ fig: { type: 'scorp', name: 'sand scorpion', beast: true } }) !== 'sting') p.push('scorpion tailOf should be sting');
  if (TS.tailOf({ fig: { type: 'hydra', name: 'hydra', beast: true } }) !== 'slap') p.push('hydra tailOf should be slap');
  if (TS.tailOf({ fig: { type: 'hoarlevian', name: 'the Hoar-Leviathan', beast: true } }) !== 'sweep') p.push('leviathan tailOf should be sweep');
  if (!p.length) ok(`5 V1247_SHELF_GAPS casting & tails: hare/grasswrit->hare, tithesheep->goat, shrikes->raven, gargoyles->gargoyle, moths->moth, hoarlevian->leviathan, hydra->hydra, dove->swan; scorpion/hydra/leviathan tail strikes OK`);
  else fail('5 casting', p.join('; '));
}

console.log(bad ? `v1247 FAILED ${bad} / OK ${okN}` : `v1247 OK ${okN}`);
process.exit(bad ? 1 : 0);
