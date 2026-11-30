// tools/v1223_harness.mjs - V1223 (12.23, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1223_harness.mjs
// V1223_MASS - THE MASS (mass.js, massdata.js + the atlas from tools/masscard.py, CC0 Turku photographs quoted)
//  0. the self-checks (mass, wounds, fieldrelief); the data quotes its CC0 sources
//  1. PROPORTIONAL, on the real killMarks (Douglas: "50 figures and 250,000 people, one is bloody when 5,000 are dead"): a figure is
//     men0 / (marks0 x COUNT) men; one more figure falls per share dead, the next is bloody at half its share, a card empties exactly
//     when killMarks takes its mark
//  2. a 300,000-man levy on the real makeField draws at most MARKS_MAX cards (18), never more; a foot company is not a mass
//  3. the card: drawn from the old sprite cell (the low-tech locomotion), the leg skin and the torso; cached (a second frame is a hit);
//     headless or before the atlas loads it draws nothing (the sprites stand); an Essence blast carves a seeded crater
// V1223_WOUNDS
//  4. every body's wounds by its share: the partial mark bleeds by its loss, a single body by its hurt; seven painter sites wired
// V1223_RELIEF_GROUND
//  5. the ground in 3D: a flat field paints nothing (the old bands); a hill is a lit mesh coloured by the plane's geology; wired before
//     the bands
// V1223_KNOWN_SIX (the stale pins): the screens version is the package's; the Steam depot desc names it
import fs from 'node:fs';
import { installDom } from './domstub.mjs';
installDom();
const MASS = await import('../live/src/mass.js');
const DATA = await import('../live/src/massdata.js');
const W = await import('../live/src/wounds.js');
const R = await import('../live/src/fieldrelief.js');
const BF = await import('../live/src/battlefield.js');
const SCREENS = await import('../live/src/screens.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1223 harness');

// 0
{
  const p = MASS.selfCheck().concat(W.selfCheck(), R.selfCheck());
  const src = DATA.MASS_SOURCES || [];
  if (!p.length && src.length === 2 && src.every((s) => /CC0/.test(s.licence) && /commons\.wikimedia\.org/.test(s.url)) && fs.existsSync('live/assets/mass/mass-atlas.png'))
    ok(`0 self-checks clean; the crowd from ${src.map((s) => `"${s.title}" by ${s.author} (${s.licence.split(' (')[0]})`).join(' and ')}; the atlas in live/assets/mass/`);
  else fail('0 self', JSON.stringify({ p, src }));
}

// 1
{
  const u = { side: 'left', i: 1, men0: 250000, men: 250000, marks0: 18, marks: 18, ax: 0, az: 0, dir: 1, g: { file: 0.9, rank: 0.6 }, fig: { kind: 4, job: 'levy' } };
  const bf = { corpses: [], tacticalTime: 0, seed: 1 };
  const per = MASS.menPerFigure(u);
  const seq = [];
  for (const share of [0.4, 0.6, 1.0, 1.6, 2.0]) {
    const target = 250000 - per * share;
    BF.killMarks(bf, u, u.men - target);
    const f = MASS.figuresOf(u, u.marks - 1);
    seq.push(`${share}:${f.standing}${f.bloody ? 'b' : ''}`);
  }
  const want = ['0.4:40', '0.6:40b', '1:39', '1.6:39b', '2:38'];
  const u2 = { side: 'left', i: 2, men0: 250000, men: 250000, marks0: 18, marks: 18, ax: 0, az: 0, dir: 1, g: { file: 0.9, rank: 0.6 }, fig: { kind: 4 } };
  BF.killMarks(bf, u2, 250000 / 18 * 0.999);
  const last = MASS.figuresOf(u2, u2.marks - 1);
  BF.killMarks(bf, u2, 250000 / 18 * 0.002);
  if (JSON.stringify(seq) === JSON.stringify(want) && last.standing === 1 && u2.marks === 17)
    ok(`1 proportional on the real killMarks: 250,000 men in 18 marks, ${per.toFixed(1)} men a figure - the last card ${seq.join(', ')} (b = bloody); a card down to its last figure empties as killMarks takes its mark (18 -> 17)`);
  else fail('1 proportional', JSON.stringify({ per, seq, last, marks: u2.marks }));
}

// 2
{
  const scene = { kind: 'host', scale: 'war', left: [{ men: 300000, name: 'levy', job: 'levy', kind: 4 }], right: [{ men: 2000, name: 'foot', job: 'foot' }] };
  const bf = BF.makeField(scene, 7, null);
  const lev = bf.left[0], foot = bf.right[0];
  if (MASS.isMass(lev) && !MASS.isMass(foot) && lev.marks <= 18 && lev.marks0 <= 18)
    ok(`2 a 300,000-man levy on the real makeField is a mass of ${lev.marks} marks (cards), never more than 18; ${MASS.menPerFigure(lev).toFixed(0)} men a figure; a foot company is not a mass`);
  else fail('2 cards', JSON.stringify({ isMass: MASS.isMass(lev), marks: lev.marks, marks0: lev.marks0, foot: MASS.isMass(foot) }));
}

// 3
{
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const u = { side: 'left', i: 3, men0: 5000, men: 5000, marks0: 6, marks: 6, fig: { kind: 4, job: 'levy' } };
  const before = MASS.paintMark(ctx, u, 0, 100, 200, 40, {}, { col: 0, facing: 0 }, '#2a4d8f', 0, null, null);   // no atlas yet: the sprite stands
  MASS.setAtlas({ width: 1280, height: 84, complete: true });
  let blits = 0;
  const SPRITES = { blitMan: () => { blits++; return true; } };
  const b0 = MASS.stats.builds, h0 = MASS.stats.hits;
  const a = MASS.paintMark(ctx, u, 0, 100, 200, 40, {}, { col: 2, facing: 1 }, '#2a4d8f', 0.1, null, SPRITES);
  const b = MASS.paintMark(ctx, u, 0, 100, 200, 40, {}, { col: 2, facing: 1 }, '#2a4d8f', 0.2, null, SPRITES);
  const bf = { spellMarks: [{ x: 0.5, z: 0, radius: 3.2, arcana: 'ember', land: 0.2, born: 0, life: 9 }] };
  const cr = MASS.paintMark(ctx, u, 0, 100, 200, 40, {}, { col: 2, facing: 1 }, '#2a4d8f', 0.3, bf, SPRITES, { wx: 0, wz: 0 });
  if (before === false && a && b && cr && MASS.stats.builds === b0 + 1 && MASS.stats.hits >= h0 + 2 && blits >= DATA.COUNT * 2 && MASS.stats.craters > 0 && u._massCraters[0])
    ok(`3 the card: nothing drawn before the atlas (the sprites stand); then one build - ${blits} old-sprite blits (each figure's cell, and again for its leg skin) - and the next frames cache hits; an ember blast carved crater seed ${u._massCraters[0].seed}`);
  else fail('3 card', JSON.stringify({ before, a, b, cr, builds: MASS.stats.builds - b0, hits: MASS.stats.hits - h0, blits, craters: MASS.stats.craters }));
}

// 4
{
  const u = { side: 'left', i: 4, men0: 1000, men: 1000, marks0: 10, marks: 10, ax: 0, az: 0, dir: 1, g: { file: 0.9, rank: 0.6 } };
  const bf = { corpses: [], tacticalTime: 0, seed: 1 };
  BF.killMarks(bf, u, 50);
  const beast = { men0: 1, marks0: 1, marks: 1, men: 0.25 };
  const src = fs.readFileSync('live/src/game.js', 'utf8');
  const sites = (src.match(/WOUNDS\.after\(ctx, u, m\.k, px, py,/g) || []).length;
  if (Math.abs(W.woundOf(u, u.marks - 1) - 0.5) < 1e-9 && W.woundOf(u, 0) === 0 && Math.abs(W.woundOf(beast, 0) - 0.75) < 1e-9 && sites === 7)
    ok(`4 wounds by share: a company 5 % down bleeds only its last mark, at half (it lost half that mark's share); an Edge beast at a quarter of its strength bleeds 0.75; ${sites} painter sites (old sprites, 3D models, staged squads, gesture poses, monsters, creatures, mounts)`);
  else fail('4 wounds', JSON.stringify({ last: W.woundOf(u, u.marks - 1), first: W.woundOf(u, 0), beast: W.woundOf(beast, 0), sites }));
}

// 5
{
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const cam = { x: 0, z: -40, h: 6, heading: 0, pitch: 0.45, zoom: 1 };
  const flat = { g: { relief: 1.7 }, ground: { at: () => ({ h: 0.4 }) } };
  const hill = { g: { relief: 1.7 }, ground: { at: (x, z) => ({ h: 0.2 + 0.7 * Math.exp(-((x) ** 2 + (z - 10) ** 2) / 150) }) } };
  const n0 = R.paintRelief(ctx, 0, 0, 1000, 500, flat, cam, BF.project, 125, 38, 'verdure');
  const n1 = R.paintRelief(ctx, 0, 0, 1000, 500, hill, cam, BF.project, 125, 38, 'ember');
  const src = fs.readFileSync('live/src/game.js', 'utf8');
  const wired = src.includes('RELIEFG.paintRelief(ctx, ox, oy, w, h, bf, cam, greatFieldProject, cols, rows,');
  if (n0 === 0 && n1 > 200 && wired && Object.keys(R.GEOLOGY).length >= 10) ok(`5 the ground in 3D: a flat field paints no mesh (its old bands); a hill on the real projection is ${n1} lit quads; ${Object.keys(R.GEOLOGY).length} geologies (rock on a steep grade, scree and the peak on high ground)`);
  else fail('5 relief', JSON.stringify({ n0, n1, wired }));
}

// 6
{
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')).version.split('.').slice(0, 2).map((n) => String(+n)).join('.');
  const scr = String(SCREENS.VERSION).split('.').map((n) => String(+n)).join('.');
  const vdf = fs.readFileSync('steam/app_build.vdf', 'utf8');
  if (scr === pkg && vdf.includes(`Riders of the Nine Planes v${SCREENS.VERSION} win-unpacked`)) ok(`6 the known six's stale pins: screens ${SCREENS.VERSION} is the package's ${pkg}; the Steam depot desc names it`);
  else fail('6 pins', JSON.stringify({ scr, pkg }));
}

console.log(bad ? `v1223 FAILED ${bad} / OK ${okN}` : `v1223 OK ${okN}`);
process.exit(bad ? 1 : 0);
