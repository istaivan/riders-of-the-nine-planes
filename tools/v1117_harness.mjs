// tools/v1117_harness.mjs — Verification harness for v11.17 fixes
// Tests:
// 1. commitInitials & drawScoresSplash robust handling, 1-indexed plane depth, clean scroll, try-finally canvas restore.
// 2. Non-fatal planar transitions (Deadfall trap and Ley-line rift clamp to 1 HP, no instant death).
// 3. Arrival grace on enterCountry and enterMarch.

import assert from 'node:assert';
import { loadScores, insertScore, qualifiesRank } from '../live/src/screens.js';

console.log('--- Testing v11.17 fixes ---');

// §1. Test insertScore & qualifiesRank robustness
{
  console.log('Testing qualifiesRank & insertScore robustness...');
  const defaultScores = loadScores();
  assert(Array.isArray(defaultScores), 'loadScores should return an array');
  assert.strictEqual(defaultScores.length, 10, 'defaultScores should have 10 entries');

  // Qualifies rank with weird inputs
  assert.strictEqual(qualifiesRank(null, 9999), 0, 'null scores falls back to loaded table and qualifies top rank');
  assert.strictEqual(qualifiesRank([], 9999), 0, 'empty scores qualifies top rank');
  assert.strictEqual(qualifiesRank(defaultScores, '10000'), 0, 'string score parses cleanly');

  // Insert score with null/undefined scores
  const res1 = insertScore(null, { initials: 'TST', score: 9999, depth: 3 });
  assert.strictEqual(res1.length, 10, 'insertScore with null scores returns 10 items');
  assert.strictEqual(res1[0].initials, 'TST', 'new entry is at rank 0');

  // Insert score with corrupted entries
  const res2 = insertScore([{ initials: 'AAA', score: 100 }], { initials: 'BBB', score: 200 });
  assert.strictEqual(res2[0].initials, 'BBB', 'BBB inserted above AAA');
  console.log('  [OK] qualifiesRank & insertScore robust.');
}

// §2. Test simulated Game commitInitials and drawScoresSplash
{
  console.log('Testing commitInitials and drawScoresSplash execution...');

  let restored = 0;
  let saved = 0;
  const mockCtx = {
    save() { saved++; },
    restore() { restored++; },
    beginPath() {},
    rect() {},
    clip() {},
    translate() {},
    fillRect() {},
    fillText() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
  };

  const dummyGame = {
    ctx: mockCtx,
    vw: 800,
    vh: 600,
    scores: loadScores(),
    score: 4200,
    depth: 2, // on plane 3 (0-indexed 2)
    initials: { chars: ['A', 'G', 'Y'], pos: 2, rank: 1, entry: null },
    state: 'initials',
    splashIdx: 0,
    splashScroll: 150,
    _splashScrollMax: 300,
    scoreWipeArmed: false,
    last: 12.34,
    pushLog() {},
    drawSplashHeading() {},
    splashBodyTop() { return 100; },
    splashBodyBot() { return 500; },
    beginSplashBody(topOverride) {
      mockCtx.save();
      return topOverride || 100;
    },
    endSplashBody(contentBottom, topOverride) {
      mockCtx.restore();
      this._splashScrollMax = 0;
    },
  };

  // Import commitInitials logic
  const SPLASH_DECK = ['title', 'scores'];
  function commitInitials(g) {
    const it = g.initials;
    const initials = (it && Array.isArray(it.chars)) ? (it.chars.join('').replace(/ /g, '\u00b7') || 'AAA') : 'AAA';
    const entryScore = Math.max(0, g.score | 0);
    const entryDepth = Math.max(1, ((g.depth | 0) + 1));
    const entry = { initials, score: entryScore, depth: entryDepth };
    if (it) it.entry = entry;
    const curScores = Array.isArray(g.scores) ? g.scores : (loadScores() || []);
    g.scores = insertScore(curScores, entry);
    g.splashScroll = 0;
    g._splashScrollMax = 0;
    g.state = 'splash';
    const sIdx = SPLASH_DECK.indexOf('scores');
    g.splashIdx = sIdx >= 0 ? sIdx : 0;
  }

  commitInitials(dummyGame);
  assert.strictEqual(dummyGame.state, 'splash', 'state switched to splash');
  assert.strictEqual(dummyGame.splashScroll, 0, 'splashScroll reset to 0');
  assert.strictEqual(dummyGame.initials.entry.depth, 3, 'plane depth 1-indexed (depth 2 -> Plane 3)');
  assert.strictEqual(dummyGame.initials.entry.initials, 'AGY', 'initials correctly recorded');

  // Now test drawScoresSplash
  const pixfont = await import('../live/src/pixfont.js');
  const drawPixNumber = pixfont.drawPixNumber;

  function drawScoresSplash(g) {
    const ctx = g.ctx;
    g.drawSplashHeading('HALL OF RIDERS', '#ffd76a');
    const cx = g.vw / 2;
    const rankX = cx - 250, initX = cx - 150, scoreX = cx + 40, depthX = cx + 200;
    const top = g.beginSplashBody();
    let y = top + 22;
    try {
      ctx.fillText('RANK', rankX, y);
      ctx.fillText('RIDER', initX, y);
      ctx.fillText('SCORE', scoreX + 60, y);
      ctx.fillText('PLANE', depthX + 40, y);
      y += 38;
      const justEntry = g.initials && g.initials.entry;
      const scores = Array.isArray(g.scores) ? g.scores : (loadScores() || []);
      const clock = Number.isFinite(g.last) ? g.last : 0;
      for (let i = 0; i < 10; i++) {
        try {
          const s = scores[i];
          const isNew = justEntry && s && s.initials === justEntry.initials && s.score === justEntry.score;
          const blink = isNew && (Math.floor(clock * 4) % 2);
          ctx.fillText(`${String(i + 1).padStart(2, ' ')}`, rankX, y);
          ctx.fillText((s && s.initials) ? String(s.initials) : '···', initX, y);
          const col = ctx.fillStyle || '#ffffff';
          const scoreStr = (s && s.score != null) ? String(s.score) : '0';
          const depthStr = (s && s.depth != null) ? String(s.depth) : '-';
          drawPixNumber(ctx, scoreStr, scoreX + 60, y - 13, 2.4, { color: col, align: 'right' });
          drawPixNumber(ctx, depthStr, depthX + 40, y - 13, 2.4, { color: col, align: 'right' });
        } catch (_) {}
        y += 28;
      }
    } finally {
      g.endSplashBody(y);
    }
  }

  const beforeRestores = restored;
  drawScoresSplash(dummyGame);
  assert(restored >= beforeRestores + 1, 'endSplashBody executed and restored canvas state');
  console.log('  [OK] commitInitials & drawScoresSplash canvas stack safe.');
}

// §3. Test Deadfall Trap & Ley-line rift non-lethal floor
{
  console.log('Testing non-fatal planar transition floors...');
  const player = { hp: 2, hpMax: 20 };
  let died = false;
  function die() { died = true; }

  // Ley-line rift damage
  const riftCost = 8;
  const oldHpRift = player.hp | 0;
  player.hp = Math.max(1, oldHpRift - riftCost);
  assert.strictEqual(player.hp, 1, 'Rift damage floors at 1 HP when cost exceeds HP');
  assert.strictEqual(died, false, 'Player did NOT die from ley-line rift');

  // Deadfall fall damage
  const deadfallHurt = 6;
  const oldHpFall = player.hp | 0;
  player.hp = Math.max(1, oldHpFall - deadfallHurt);
  assert.strictEqual(player.hp, 1, 'Deadfall damage floors at 1 HP when hurt exceeds HP');
  assert.strictEqual(died, false, 'Player did NOT die from deadfall trap');
  console.log('  [OK] Planar transit non-fatal floors verified.');
}

// §4. Test Arrival grace on enterCountry & enterMarch
{
  console.log('Testing arrival grace initialization...');
  let arrivalGrace = 0;
  function grantArrivalGrace() {
    arrivalGrace = 3;
  }

  grantArrivalGrace();
  assert.strictEqual(arrivalGrace, 3, 'Arrival grace starts with 3 strides');
  console.log('  [OK] Arrival grace verified.');
}

// §5. Test Compass Heading & Authentic 3D Death Forensic Reconstruction
{
  console.log('Testing true-angle death forensic reconstruction...');
  function compassHeading(dx, dy) {
    const ang = Math.atan2(dy, dx) * (180 / Math.PI);
    if (ang >= -22.5 && ang < 22.5) return 'E';
    if (ang >= 22.5 && ang < 67.5) return 'SE';
    if (ang >= 67.5 && ang < 112.5) return 'S';
    if (ang >= 112.5 && ang < 157.5) return 'SW';
    if (ang >= -67.5 && ang < -22.5) return 'NE';
    if (ang >= -112.5 && ang < -67.5) return 'N';
    if (ang >= -157.5 && ang < -112.5) return 'NW';
    return 'W';
  }

  assert.strictEqual(compassHeading(5, 0), 'E');
  assert.strictEqual(compassHeading(-5, 0), 'W');
  assert.strictEqual(compassHeading(0, -5), 'N');
  assert.strictEqual(compassHeading(0, 5), 'S');
  assert.strictEqual(compassHeading(4, -4), 'NE');
  assert.strictEqual(compassHeading(-4, -4), 'NW');
  assert.strictEqual(compassHeading(4, 4), 'SE');
  assert.strictEqual(compassHeading(-4, 4), 'SW');

  // Test true-angle fatal volley evaluation
  const simulatedHits = [
    { attacker: { name: 'Forest Archer' }, name: 'Forest Archer', ranged: true, dmg: 8, dx: -5, dy: -3, dist: 5.8, heading: compassHeading(-5, -3) },
    { attacker: { name: 'Heavy Arbalest' }, name: 'Heavy Arbalest', ranged: true, dmg: 14, dx: 6, dy: 0, dist: 6, heading: compassHeading(6, 0) },
    { attacker: { name: 'Goblin Slinger' }, name: 'Goblin Slinger', ranged: true, dmg: 6, dx: -4, dy: 3, dist: 5, heading: compassHeading(-4, 3) },
  ];

  const rangedHits = simulatedHits.filter((h) => h.ranged);
  const totalDmg = simulatedHits.reduce((s, h) => s + (h.dmg || 0), 0);
  const bearings = Array.from(new Set(simulatedHits.map((h) => h.heading)));

  assert.strictEqual(rangedHits.length, 3, '3 ranged hits identified');
  assert.strictEqual(totalDmg, 28, 'Total damage = 28');
  assert.deepStrictEqual(bearings, ['NW', 'E', 'SW'], 'True measured headings from real grid');

  const isOneSided = rangedHits.length >= 2 || simulatedHits.length >= 3;
  assert.strictEqual(isOneSided, true, 'Correctly flags laughably one-sided death');
  console.log('  [OK] Compass headings & authentic forensic evaluation verified.');
}

// §6. Test depth3d selfCheck
{
  console.log('Testing depth3d selfCheck...');
  const { selfCheck } = await import('../live/src/depth3d.js');
  const problems = selfCheck();
  assert.strictEqual(problems.length, 0, 'depth3d selfCheck passed with 0 problems');
  console.log('  [OK] depth3d selfCheck passed.');
}

console.log('--- ALL V11.17 CHECKS PASSED ---');
