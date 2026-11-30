// tools/v1129b_harness.mjs
// ============================================================================
// VERIFICATION HARNESS — v11.29, the finishing graft (_out/graft_v1129_finish.py)
//
// Proves:
// 1. game.js imports the REACH namespace its three lattice painters call
//    (battery-v1129 measured four suites failing on "REACH is not defined").
// 2. Every plane lattice built by buildReach has the shape reach.js names, and
//    a parcel index along the plane's own width never collides.
// 3. troopArchetype reads the job (never the person's name), and falls back
//    on the wing and formation; every roster job in game.js lands on a type.
// 4. shotOf gives a slinger a bullet, an arbalestier a bolt, a javelinier a
//    javelin, and the levy still the arrow.
// 5. markOffset shapes the ranks by formation: a wedge has its point forward.
// 6. The TROOPS and THOROUGHFARES pages are in the deck for a fresh rider,
//    are taller than a screen (so they scroll), and name only real rosters.
// ============================================================================

import assert from 'node:assert';
import fs from 'node:fs';
import '../live/src/game.js';
import { SPLASH_DECK, STORY, visibleSplashDeck } from '../live/src/screens.js';
import { PLANE_SHAPES, shapeOf, buildReach, regionsOf } from '../live/src/reach.js';
import { PLANES } from '../live/src/data.js';
import { troopArchetype, shotOf, markOffset } from '../live/src/battlefield.js';

let passed = 0;
const ok = (msg) => { passed++; console.log(`  [OK] ${msg}`); };

// 1 ---------------------------------------------------------------------------
console.log('Test 1: the REACH namespace is imported where it is called');
{
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const calls = (src.match(/\bREACH\.shapeOf\(/g) || []).length;
  assert(calls >= 3, `expected the three painters' REACH.shapeOf calls, found ${calls}`);
  assert(/^import \* as REACH from '\.\/reach\.js';$/m.test(src), 'game.js must import * as REACH');
  ok(`${calls} REACH.shapeOf calls, one namespace import`);
}

// 2 ---------------------------------------------------------------------------
console.log('Test 2: each plane lattice has its named shape; parcel indices are distinct');
{
  const map = buildReach(1129, PLANES.filter((p) => p.home));
  for (const p of PLANES.filter((q) => q.home)) {
    const { w, h } = shapeOf(map, p.id);
    const want = PLANE_SHAPES[p.id];
    assert(want, `${p.id} has no entry in PLANE_SHAPES`);
    assert.deepStrictEqual({ w, h }, { w: want.w, h: want.h });
    const regions = regionsOf(map, p.id);
    assert.strictEqual(regions.length, w * h, `${p.id}: ${regions.length} regions, wanted ${w}x${h}`);
    const idx = new Set(regions.map((r) => Math.min(9, (r.ry | 0) * w + (r.rx | 0) + 1)));
    assert.strictEqual(idx.size, regions.length, `${p.id}: parcel indices collide`);
  }
  ok('nine home planes built at their PLANE_SHAPES, parcel indices one per section');
}

// 3 ---------------------------------------------------------------------------
console.log('Test 3: troopArchetype');
{
  const cases = [
    ['Crag-Scree Slinger', 'sling'], ['Balearic Slinger', 'sling'], ['Ice-Spire Javelinier', 'javelin'],
    ['Crevice Peltast', 'javelin'], ['Cinder-Darter', 'javelin'], ['Siege Arbalestier', 'crossbow'],
    ['Frost-March Arbalest', 'crossbow'], ['Reed-Skiff Archer', 'archer'], ['Basalt Phalanx', 'pike'],
    ['Ordinance Halberdier', 'pike'], ['Freeholder Billman', 'pike'], ['Hoarfrost Pavisier', 'pavise'],
    ['Abyss Watcher', 'pavise'], ['Glacier Cataphract', 'horse'], ['Ether-Wing Flyer Scout', 'flyers'],
    ['Planar Battle-Magi Escort', 'magi'], ['Naphtha Thrower Sapper', 'naphtha'], ['Crucible Greatsword', 'shock'],
  ];
  for (const [job, id] of cases) assert.strictEqual(troopArchetype({ job }).id, id, job);
  assert.strictEqual(troopArchetype({ name: 'Sir Bowen', kind: 0, form: 0 }).id, 'foot', 'a name is not a trade');
  assert.strictEqual(troopArchetype({ kind: 1, form: 2 }).id, 'horse');
  assert.strictEqual(troopArchetype({ kind: 4, form: 0 }).id, 'archer');
  assert.strictEqual(troopArchetype({ kind: 0, form: 4 }).id, 'javelin');
  assert.strictEqual(troopArchetype({ kind: 0, form: 3 }).id, 'pike');
  assert.strictEqual(troopArchetype(null).id, 'foot');
  // Every roster job in game.js lands on a real type, and the whole
  // spectrum is present (no one unit because one was named).
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const start = src.indexOf('const REGIONAL_ROSTERS');
  const jobs = [...src.slice(start, start + 40000).matchAll(/job: '([^']+)'/g)].map((m) => m[1]);
  assert(jobs.length >= 70, `found ${jobs.length} roster jobs`);
  const ids = new Set(jobs.map((job) => troopArchetype({ job }).id));
  for (const id of ['sling', 'javelin', 'crossbow', 'archer', 'pike', 'pavise', 'horse', 'shock']) {
    assert(ids.has(id), `no roster job reads as ${id}`);
  }
  ok(`${cases.length} jobs, wing fallbacks, ${jobs.length} roster jobs over ${ids.size} types`);
}

// 4 ---------------------------------------------------------------------------
console.log('Test 4: each troop type looses its own missile');
{
  assert.strictEqual(shotOf({ fig: { job: 'Umbral Slinger' } }).kind, 'shot');
  assert.strictEqual(shotOf({ fig: { job: 'Void-Seer Arbalestier' } }).kind, 'bolt');
  assert.strictEqual(shotOf({ fig: { job: 'Ice-Spire Javelinier' } }).kind, 'javelin');
  assert.strictEqual(shotOf({ fig: { kind: 4, form: 0 } }).kind, 'arrow');
  assert.strictEqual(shotOf({ fig: { job: 'Slinger', shot: { kind: 'siege' } } }).kind, 'siege', 'a shot of its own wins');
  ok('bullet, bolt, javelin, arrow; an explicit shot still wins');
}

// 5 ---------------------------------------------------------------------------
console.log('Test 5: the ranks take their formation\'s shape');
{
  const unit = (form) => ({ fig: { form }, files: 4, dir: 1, i: 0, g: { file: 1, rank: 1 } });
  const wedge = unit(2);
  assert.deepStrictEqual(markOffset(wedge, 0), { ox: 0, oz: -0 });
  const row1 = [1, 2, 3].map((k) => markOffset(wedge, k));
  assert(row1.every((o) => o.oz === -1), 'marks 1-3 stand in the second rank');
  assert.deepStrictEqual(row1.map((o) => o.ox), [-1, 0, 1]);
  const line = unit(0), column = unit(1);
  assert.strictEqual(markOffset(line, 3).oz, -0, 'a line of 4 files holds mark 3 in front');
  assert.strictEqual(markOffset(column, 3).oz, -1, 'a column of 2 files puts mark 3 in the second rank');
  const loose = unit(4);
  assert.notDeepStrictEqual(markOffset(loose, 5), markOffset(line, 5), 'loose order opens out');
  ok('wedge point forward, column deep, loose opened');
}

// 6 ---------------------------------------------------------------------------
console.log('Test 6: the TROOPS and THOROUGHFARES pages');
{
  for (const id of ['troops', 'thoroughfares']) {
    assert(SPLASH_DECK.includes(id), `${id} is not in SPLASH_DECK`);
    assert(visibleSplashDeck(0).includes(id), `${id} is hidden from a fresh rider`);
    assert(STORY[id] && STORY[id].body.length >= 30, `${id} should be taller than a screen`);
  }
  const text = STORY.troops.body.join('\n');
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  for (const name of ['Basalt Phalanx', 'Hoarfrost Pavisier', 'Interplanar Road-Warden', 'Ley-Line Arbalestier']) {
    assert(text.includes(name.split(' ')[0]) && src.includes(`job: '${name}'`), `${name} must be named and real`);
  }
  const shapes = STORY.thoroughfares.body.join('\n');
  for (const p of PLANES.filter((q) => q.home)) {
    const s = PLANE_SHAPES[p.id];
    assert(shapes.includes(`${p.name}`) && new RegExp(`${p.name}\\s+${s.w} x ${s.h}`).test(shapes), `${p.name} ${s.w}x${s.h} must be on the page`);
  }
  ok('both pages in the deck at rung 0, tall enough to scroll, rosters and shapes real');
}

console.log(`ALL v11.29b VERIFICATION TESTS PASSED (${passed}/6)`);
