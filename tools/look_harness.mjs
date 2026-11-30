// ============================================================================
// LOOK HARNESS — everything that is there is reported, and everything that is
// HIDDEN stays hidden.
//
//   node --import ./tools/register_hooks.mjs tools/look_harness.mjs
//
// v5.10. Two requirements that pull in opposite directions, which is exactly
// why they need one harness holding both:
//
//   1. LOOK MUST NOT MISS THINGS. `(L)` filtered on a hand-written allow-list
//      of sixteen kinds, and `trick` and `vault` had never been added to it —
//      so a trap you had spotted and a greater room you were standing beside
//      did not appear at all. An allow-list fails SILENTLY by construction:
//      add a new kind of thing to the world and Look simply stops seeing it,
//      with no error anywhere. It is a deny-list of scenery now, the way the
//      directional `(l)` always was.
//
//   2. AND IT MUST NOT SPOIL ANYTHING. Hidden things — the diamond caches, a
//      hollow wall, an unsprung trick — are the whole reward for a seeking
//      spell or a divining relic. Inverting the filter makes the default
//      "report it", so the gate that keeps a secret secret is now load-bearing
//      in a way it was not before, and it is asserted here rather than assumed.
//
// The gate is layered: `seen` (in range AND line of sight), then `canIdentify`
// (distance, `keen`, `hawkeye`), and secrets additionally need `canSenseSecret`
// (`seeking` within 3, `divining`, `hawkeye` within 4, or the base sense
// range). This drives the real `Game` and checks both edges of it.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const look = await import('../live/src/look.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey(' '); else pressKey(' ');
  }
  return g;
}

/**
 * A tile near the rider with NOTHING already on it.
 *
 * The first cut just offset by (dx, dy) and landed a fixture on top of a party
 * member, then reported the game for describing a trick as `party` — which is
 * `describeTile` getting its priority exactly right and the fixture standing
 * in somebody. A harness that fights the game over its own furniture is a
 * harness nobody will keep running.
 */
function beside(g, want, minR, maxR) {
  const px = g.player.x | 0, py = g.player.y | 0;
  for (let r = minR || 1; r <= (maxR || 12); r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dy) !== r) continue;
        const x = px + dx, y = py + dy;
        const d = look.describeTile(g, x, y);
        if (d.kind === (want || 'floor')) return { x, y };
      }
    }
  }
  return { x: px + 1, y: py };
}

console.log('look harness — nothing missed, nothing spoiled');
console.log('');

const g = boot(5101);

// --- THE FILTER IS A DENY-LIST, AND SCENERY IS WHAT IT DENIES --------------
{
  const S = look.LOOK_SCENERY;
  if (!S || !S.size) fail('there is no scenery set — the filter is not there');
  else {
    const wanted = ['floor', 'wall', 'void', 'fog', 'self', 'terrain'];
    const missing = wanted.filter((k) => !S.has(k));
    if (missing.length) fail(`scenery set omits ${missing.join(', ')}`);
    else ok(`${S.size} scenery kinds are skipped, everything else is reported by default`);
    // The thing that must NEVER be in here: an entity kind. That is how the
    // allow-list failed, only inverted.
    const bad = ['foe', 'folk', 'loot', 'trick', 'vault', 'secret', 'sack', 'corpse']
      .filter((k) => S.has(k));
    if (bad.length) fail(`the scenery set hides real things: ${bad.join(', ')}`);
    else ok('and no entity kind is in the scenery set, so none can vanish from Look');
  }
}

// --- A TRICK YOU HAVE SPOTTED IS REPORTED ---------------------------------
// This is the case that was broken: `trick` was never in the old allow-list.
{
  const at = beside(g);
  g.tricks = [{ x: at.x, y: at.y, seen: true, sprung: false,
                def: { name: 'stone-fall', hint: 'the flagstone rocks' } }];
  const d = look.describeTile(g, at.x, at.y);
  if (d.kind !== 'trick') fail(`a trick beside you described as ${d.kind}`);
  else if (!d.identified) fail('a trick you have SEEN is still unidentified beside you');
  else {
    const lines = look.lookAround(g);
    const found = lines.some((l) => /stone-fall|trick|floor is not quite honest/i.test(l));
    if (!found) fail(`Look did not mention a spotted trick: ${JSON.stringify(lines.slice(0, 4))}`);
    else ok('a trick you have spotted appears in Look — the case the allow-list missed');
  }
}

// --- AN UNSPOTTED TRICK STAYS UNSPOTTED ------------------------------------
{
  const far = beside(g, 'floor', 7);
  g.tricks = [{ x: far.x, y: far.y, seen: false, sprung: false, def: { name: 'pit' } }];
  const lines = look.lookAround(g);
  if (lines.some((l) => /pit/i.test(l))) {
    fail('an unspotted trick was named in Look — the surprise is spoiled');
  } else ok('an unspotted trick is not named, however the filter is written');
  g.tricks = [];
}

// --- A HOLLOW WALL IS ONLY THERE IF YOU CAN SENSE IT ----------------------
// The diamond. This is the easter-egg guarantee, and the inverted filter makes
// it load-bearing, so it is checked from both sides.
{
  const W = g.world;
  const at = beside(g, 'wall');
  if (!W || !W.secret) {
    fail('the plane has no secret layer to test against');
  } else {
    if (!W.secret[at.y]) W.secret[at.y] = [];
    W.secret[at.y][at.x] = true;               // present, NOT yet found
    // A hollow WALL has to be a wall. The first cut of this marked a secret on
    // an open floor tile and then reported the game for describing it as
    // floor — the fixture being wrong, not the game. `describeTile` reaches
    // its secret branch only for a blocked tile, which is correct: a hollow
    // wall you can walk through is a doorway.
    if (W.tiles && W.tiles[at.y]) W.tiles[at.y][at.x] = 1;
    if (W.walls && W.walls[at.y]) W.walls[at.y][at.x] = 1;
    g.player.buffs = g.player.buffs || {};
    g.player.relics = g.player.relics || {};
    delete g.player.buffs.seeking;
    delete g.player.relics.divining;
    delete g.player.relics.hawkeye;
    const senseR = g.secretSenseRange ? g.secretSenseRange() : 0;

    // Compared against the ACTUAL distance, not a literal. The first cut
    // measured against 3 while `beside` was placing the wall six or more tiles
    // out, so the check condemned the game for a range it was entitled to —
    // and did it intermittently, which is the worst way for a check to be
    // wrong: it looks like a real bug that comes and goes.
    const dist = Math.max(Math.abs(at.x - g.player.x), Math.abs(at.y - g.player.y));
    const blind = look.canSenseSecret(g, at.x, at.y);
    if (blind && dist <= senseR) {
      ok(`the base sense range is ${senseR} and the wall is ${dist} out — legitimately felt`);
    } else if (blind) {
      fail(`a hollow wall ${dist} away was sensed with no buff, no relic, and a `
         + `base range of only ${senseR}`);
    } else {
      const lines = look.lookAround(g);
      if (lines.some((l) => /hollow wall/i.test(l))) {
        fail('an unsensed hollow wall was named in Look — the easter egg is given away');
      } else ok('an unsensed hollow wall is NOT named — the secret stays a secret');
    }

    // AND THE ABILITY REALLY BUYS IT. If seeking does not reveal it, the
    // spell is decoration.
    //
    // v5.42 - AND IT IS MEASURED, not assumed. This asserted flatly that
    // seeking finds the wall, and `beside()` does not promise a distance: on
    // roughly one seed in twelve it places the wall further out than even a
    // seeking rider can feel, and the harness reported the GAME for it. That
    // is the same fixture bug the comment forty lines above records having
    // fixed once already, one check later and still there. A check that fails
    // intermittently for a reason that is not the code's fault is worse than
    // no check: it is the thing that teaches everybody to re-run the suite
    // until it goes green.
    g.player.buffs.seeking = 5;
    const seekR = g.secretSenseRange ? g.secretSenseRange() : 0;
    if (!look.canSenseSecret(g, at.x, at.y) && dist > seekR) {
      ok(`seeking reaches ${seekR} and this wall landed ${dist} out — out of reach, `
       + 'and rightly not felt');
    } else if (!look.canSenseSecret(g, at.x, at.y)) {
      fail(`seeking reaches ${seekR} and a wall ${dist} away was still not sensed`);
    } else {
      const d = look.describeTile(g, at.x, at.y);
      if (d.kind !== 'secret' || !d.identified) {
        fail(`with seeking up, the wall described as ${d.kind}/${d.identified}`);
      } else ok('and with SEEKING up the same wall is found — the ability is what buys it');
    }
    delete g.player.buffs.seeking;
  }
}

// --- DISTANCE AND SIGHT STILL GATE EVERYTHING ELSE ------------------------
{
  const near = look.canIdentify(g, 1);
  const far = look.canIdentify(g, 99);
  if (!near) fail('something at arm’s length could not be identified');
  else if (far) fail('something ninety-nine tiles away could be identified');
  else ok('identification is still gated by distance');

  g.player.buffs = g.player.buffs || {};
  g.player.buffs.keen = 5;
  if (!look.canIdentify(g, 99)) fail('KEEN bought nothing at all');
  else ok('and KEEN lifts that gate, which is what the buff is for');
  delete g.player.buffs.keen;
}

// --- A VAULT IS NAMED ONCE, NOT FORTY TIMES -------------------------------
{
  const W = g.world;
  const cells = [];
  for (let i = 0; i < 6; i++) {
    const c = beside(g);
    cells.push([c.x, c.y]);
  }
  W.vault = { cells };
  const lines = look.lookAround(g);
  const hits = lines.filter((l) => /greater room/i.test(l)).length;
  if (hits === 0) {
    fail('a vault beside you is not mentioned at all — the other allow-list miss');
  } else if (hits > 1) {
    fail(`a vault was named ${hits} times — a room is a place, not ${hits} things`);
  } else ok('a vault is named exactly once, however many of its cells you can see');
  W.vault = null;
}

// --- AND THE TWO LOOKS AGREE ABOUT WHAT COUNTS ----------------------------
// `(l)` has always been a deny-list and `(L)` was an allow-list; that
// disagreement is the whole bug. They are checked against each other.
{
  // Placed on the tile the ray will actually cross, rather than assuming east:
  // `beside` returns the nearest empty ground in any direction, so aiming the
  // ray at a fixed heading was testing whichever tile happened to be there.
  const at = beside(g);
  g.tricks = [{ x: at.x, y: at.y, seen: true, sprung: false, def: { name: 'snare' } }];
  const dx = Math.sign(at.x - g.player.x);
  const dy = Math.sign(at.y - g.player.y);
  const ray = look.lookRay(g, dx, dy);
  const sawRay = ray.some((h) => h.kind === 'trick');
  const sawAll = look.lookAround(g).some((l) => /snare|trick|honest/i.test(l));
  if (sawRay !== sawAll) {
    fail(`(l) and (L) disagree about a trick: ray ${sawRay}, around ${sawAll}`);
  } else ok('(l) and (L) agree about what is worth mentioning');
  g.tricks = [];
}


// --- ONE TILE, TWO ANSWERS -------------------------------------------------
// v5.25. `groundOnly` is what makes the sub-cell hover possible: the middle of
// a cell asks about whoever is standing there, the corners ask about the floor
// they are standing on. It must skip EVERYTHING alive and skip nothing else.
{
  const at = beside(g);
  const foe = { x: at.x, y: at.y, hp: 20, hpMax: 20, name: 'a test foe',
                type: 'brigand', xp: 1, essence: 0, color: '#fff' };
  g.enemies.push(foe);

  const core = look.describeTile(g, at.x, at.y);
  const margin = look.describeTile(g, at.x, at.y, { groundOnly: true });

  if (core.kind !== 'foe') fail(`the centre of an occupied tile described ${core.kind}`);
  else ok('the centre of an occupied tile names the occupant');

  if (margin.kind === 'foe') fail('the margin still described the occupant');
  else if (!margin.brief) fail('the margin described nothing at all');
  else ok(`the margin names what they are standing on instead (${margin.kind})`);

  // AND IT MUST NOT BECOME A SECOND SET OF RULES. The ground answer has to be
  // the same answer an empty tile would give, or the hover has invented a
  // description the look commands do not share.
  g.enemies = g.enemies.filter((q) => q !== foe);
  const empty = look.describeTile(g, at.x, at.y);
  if (empty.brief !== margin.brief) {
    fail('the margin answer differs from what the same tile says when empty');
  } else ok('and it is the same description an empty tile gives — one source of truth');

  // The zone split itself: a core, a margin, and a cell too small to have one.
  if (typeof g.zoneFromFraction !== 'function') fail('there is no zone rule to test');
  else {
    if (g.zoneFromFraction(0.5, 0.5) !== 'core') fail('dead centre is not core');
    else if (g.zoneFromFraction(0.02, 0.02) !== 'margin') fail('the corner is not margin');
    else if (g.zoneFromFraction(0.5, 0.02) !== 'margin') fail('an edge is not margin');
    else ok('centre reads as core, corners and edges read as margin');
  }
}
console.log('');
if (problems.length) {
  console.log(`${problems.length} look problem(s)`);
  process.exit(1);
}
console.log('look harness: it sees what is there, and keeps what is hidden.');
process.exit(0);
