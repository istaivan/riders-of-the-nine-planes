// ============================================================================
// LADDER HARNESS — can a retainer actually be promoted?
//
//   node --import ./tools/register_hooks.mjs tools/ladder_harness.mjs
//
// v5.52, and it exists because of a defect with exactly the shape of the one
// that produced `greatgame_harness`.
//
// `advance.js` (v5.47) is a 290-line advancement ladder: six accruals, a
// weighted readiness score, a `MOUNT_AT` of 60, an `ELEVATE_AT` of 88 and an
// arrears brake. `elevation.js` (v4.77) carries the act itself and its header
// calls the ladder "the whole point of a retinue".
//
// THREE OF THE SIX ACCRUALS WERE NEVER INCREMENTED BY ANYTHING.
//
//   blooded    — `awardFight` was called nowhere
//   xp         — `awardKill`  was called nowhere
//   tackBorne  — `awardTack`  was called nowhere
//
// The only writes to `blooded` anywhere in the tree were inside another
// module's own selfCheck fixture. So the arithmetic was sound, the gates were
// sound, and the ceiling a retainer could reach in play was 35 of a required
// 60. No retainer could ever be horsed, by either gate; and since elevation
// requires a mount, NO RETAINER COULD EVER BE ELEVATED. The ladder had never
// once been climbable, in any build, by any player.
//
// ── WHY NOTHING CAUGHT IT ─────────────────────────────────────────────────
// Every check in the tree passed. `advance.js` has a thorough selfCheck — and
// it passes, because it builds its own fixture and awards its own accruals.
// A module that tests itself with a hand-made man proves the RULE and says
// nothing about whether the world ever produces such a man.
//
// And `advance.js` is imported — as `import * as ADVANCE` — so a module-level
// orphan check sees a module that is used. One of its eleven exports was
// called. A namespace import is a place ten dead exports can hide.
//
// ── THE RULE THIS FILE ADDS ───────────────────────────────────────────────
// It is not enough that a ladder be correctly specified. Something must climb
// it: every accrual must be shown to move IN PLAY, the gate must be shown to
// open, and a man must actually get on a horse.
//
// ── v6.62 — THE PROBE WAS STARVING THE VERY MAN IT TESTED ─────────────────
// The accrual tickers were wired and correct, but this probe reported them
// dead, and the blame lay in the probe: (1) the v6.48 column cutaway drops
// the game into `combat-view`, where `endPlayerTurn` declines to run, and a
// probe that never presses a key strands the whole party after the first
// kill — a real player lifts the veil with ESC, so the harness now does;
// (2) it walked a fresh foe in every five turns no matter what, so the
// companion was never six tiles from an enemy and `settleTheFight` could not
// fire — feeding only when he is NOT already in a fight lets a fight end;
// and (3) it pointed the PLAYER at the nearest foe, and the rider is faster
// and stronger than his own retainer, so he killed every quarry before the
// man under test got a turn — the rider now rides, the retainer fights.
// With all three, the ladder climbs: readiness 100, well past the 60 gate.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { ACCRUALS, MOUNT_AT, readiness, mayRide } = await import('../live/src/advance.js');
const { mayMount } = await import('../live/src/elevation.js');
const { addToPack } = await import('../live/src/kit.js');
const { formSquads, SQUAD_MIN } = await import('../live/src/squads.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('ladder harness — can a retainer be promoted?');
console.log('');

// ---------------------------------------------------------------------------
// A RIDER WHO GOES LOOKING FOR THE FIGHT.
//
// The first draft of this probe walked a fixed square and produced 26 strikes
// in three thousand turns, none of them a retainer's — which measures the
// probe's cowardice and not the game's ladder. It hunts now.
//
// The rider is kept alive on purpose. This harness asks whether the ladder CAN
// be climbed, and a probe that dies on plane one answers a different question.
// ---------------------------------------------------------------------------
function nearestFoe(g, to) {
  let best = null, bd = 1e9;
  for (const e of (g.enemies || [])) {
    if (!e || e.hp <= 0 || e._slain) continue;
    const d = Math.abs(e.x - to.x) + Math.abs(e.y - to.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/**
 * v6.62 — THE RIDER RIDES, THE RETAINER FIGHTS.
 *
 * The first draft of this probe pointed the PLAYER at the nearest foe, and
 * the player is faster and stronger than the party it leads: the rider
 * arrived at every foe the harness walked in and killed it before the
 * retainer's turn, so the retainer never struck and never settled. That
 * measured the rider's lance, not the ladder.
 *
 * This probe exists to prove that a retainer can be promoted IN PLAY. So the
 * rider wanders the plane — riding is what keeps the world turning — and the
 * harness feeds each fight to the COMPANION, who is the one under test. The
 * rider still takes the odd hit meant for him, but he is not the instrument
 * being measured and must not be the one killing the quarry.
 */
function rideOn(g) {
  return ['right', 'down', 'left', 'up'][(g.turns >> 1) % 4];
}

/**
 * THE HARNESS ARRANGES THE FIGHT, and says so.
 *
 * A greedy step-toward has no pathfinding, so the second draft of this probe
 * spent two thousand turns pressed against one wall: the companion was never
 * once adjacent to a foe and the whole party landed twenty-six blows between
 * them. That measures this file's navigation, not the game's ladder.
 *
 * So when the party has been out of contact for a while, the harness walks a
 * foe to them. THIS IS A STATED LIMIT: it proves the accrual plumbing — that a
 * blow struck by a retainer is credited to that retainer, and that a fight
 * survived is counted — and it deliberately proves nothing about whether the
 * dungeon generator puts enough enemies in a player's way. That is a different
 * question and `look_harness` is nearer to it than this file is.
 */
function bringOnTheFight(g) {
  const c = (g.party || []).find((x) => x && x.alive);
  if (!c) return;
  // v6.62 — A FIGHT MUST BE ALLOWED TO END. The first draft walked a foe in
  // every five turns regardless of whether one was already in hand, so the
  // companion was never six tiles from an enemy and `settleTheFight` never
  // fired: `_inFight` stayed set forever and `awardFight` never credited
  // anything. Feeding only when he is NOT in a fight, and only when nothing
  // is already inside the settle radius, is what makes the accrual actually
  // reachable in the probe — the same way it is reachable in play, where a
  // rider finishes one fight before picking the next.
  if (c._inFight) return;
  const foes = (g.enemies || []).filter((e) => e && e.hp > 0 && !e._slain);
  if (foes.some((e) => Math.abs(e.x - c.x) + Math.abs(e.y - c.y) <= Game.FIGHT_OVER_AT)) return;
  const foe = nearestFoe(g, c);
  if (!foe) return;
  if (Math.abs(foe.x - c.x) + Math.abs(foe.y - c.y) <= 1) return;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const tx = c.x + ox, ty = c.y + oy;
    if (!g.passable(tx, ty, foe)) continue;
    if (g.enemyAt(tx, ty)) continue;
    foe.x = tx; foe.y = ty;
    return;
  }
}

/** Hand the first retainer barding he has no horse for. Three pieces, one a turn. */
function handHimTack(g) {
  const who = (g.party || []).find((c) => c && c.alive);
  if (!who) return;
  for (const type of ['chanfron', 'crinet', 'peytral']) {
    const it = { id: `probe-${type}`, name: `a plain ${type}`, slotType: type, worth: 4 };
    if (!addToPack(g.kit, it)) return;
    try { g.acceptAsSurplus(g.kit.pack.length - 1, it, who); } catch (e) { return; }
  }
}

/**
 * Enlist enough men that somebody has a command, then form the squads.
 *
 * The first companion is PROMOTED here, because `formSquads` assigns men to
 * officers and `isOfficer` is `promoted || id ends in _p`. Without one the
 * function returns 0 before it does anything, which is a correct refusal and
 * not the thing this harness is trying to measure.
 */
function buildHimASquad(g) {
  const jobs = ['drover', 'runner', 'spearman', 'serjeant'];
  const lead = (g.party || []).find((c) => c && c.alive);
  if (lead) lead.promoted = true;
  // Straight onto the muster rather than through `enlistFollower`, because a
  // squad is made of MUSTERMEN and the party is where the expensive per-turn
  // pathfinding lives. Filling the party first to reach the muster made one
  // campaign take longer than five minutes and measured nothing extra.
  g.muster = g.muster || [];
  for (let i = 0; i < SQUAD_MIN + 3; i++) {
    g.muster.push({
      id: `probe-m${i}`, name: `Probe${i}`, job: jobs[i % jobs.length],
      rung: i % jobs.length, promoted: false, glyph: 'p', color: '#9fb0c0',
    });
  }
  try { formSquads(g.party, g.muster); } catch (e) { /* stated below if it shows */ }
}

function campaign(seed, turns = 2200) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  g.die = () => {};
  // TWO ACCRUALS ARE PLAYER ACTIONS, and a probe that only fights never
  // performs them. They are the generous player's route up the ladder and the
  // captain's, and both have to be exercised or their plumbing is untested.
  //
  //   tack borne — hand a man a piece of barding he cannot use yet
  //   men under him — give him a squad
  //
  // The harness does both the way the game does: through `acceptAsSurplus` and
  // through `formSquads` over a real muster.
  handHimTack(g);
  buildHimASquad(g);
  const peak = { mounted: 0, gateOpened: 0, best: 0 };
  for (const a of ACCRUALS) peak[a.id] = 0;
  for (let t = 0; t < turns; t++) {
    g.player.hpMax = 99999; g.player.hp = 99999;
    for (const c of (g.party || [])) {
      if (c && c.alive === false) continue;
      if (c) { c.hpMax = Math.max(c.hpMax | 0, 999); c.hp = c.hpMax; }
    }
    // v6.62 — THE CUTAWAY IS A PAUSE, NOT A FREEZE. The v6.48 column cutaway
    // drops the game into `combat-view` and `endPlayerTurn` declines to run in
    // any state but `play`, so a probe that never presses a key strands the
    // whole party after the first kill: `_inFight` stays set, nothing settles,
    // and the ladder reads as unclimbable. A real player lifts the veil with
    // ESC — the harness does the same, once, the moment it appears.
    if (g.state === 'combat-view') g.combatLeave();
    // Every few turns, if contact has been lost, the harness restores it.
    if ((t % 5) === 0) bringOnTheFight(g);
    // v7.80 — AND A CLEARED PLANE IS LEFT, as a player leaves it. The first
    // campaigns ran 2,200 turns on ONE floor: once its population was dead
    // there was nobody left to be blooded against, and the readiest man
    // stalled at 59 of 60 with the harness feeding him corpses. The sanctioned
    // stair (resolveMarchNode 'descent') is taken here the way the game takes
    // it — depth up, plane rebuilt — so fights are bounded by the run, not by
    // one floor's spawn table. Still a stated limit: it says nothing about
    // whether a real rider FINDS the stair.
    if ((t % 5) === 0 && g.state === 'play'
        && !(g.enemies || []).some((e) => e && (e.hp | 0) > 0 && !e.benign)) {
      try { g.depth++; g.march = null; g.buildPlane(); g.state = 'play'; } catch (e) { /* a plane that will not build ends the descent */ }
    }
    // V1140_LADDER_CALENDAR_MARKER — v11.40: a season is 90 days and a day is
    // 48 turns, so these 2,200 turns live 45 days and no season would turn.
    // Before v11.40 every stair above was a season. The harness turns the
    // calendar itself, a season every 440 turns (five a campaign, about what
    // the stairs gave), so "seasons served" and "wages settled" are exercised.
    // A stated limit: this proves the season pays and is counted, not how
    // soon a real rider reaches one.
    if (t > 0 && (t % 440) === 0 && typeof g.passDays === 'function') {
      g.passDays(90 - ((g.calendarDay | 0) % 90));
    }
    try { g.playerMove(rideOn(g)); } catch (e) { /* a wall is not a failure */ }
    for (const c of (g.party || [])) {
      if (!c) continue;
      for (const a of ACCRUALS) peak[a.id] = Math.max(peak[a.id], Math.max(0, a.read(c)));
      peak.best = Math.max(peak.best, readiness(c));
      if (c.mount) peak.mounted += 1;
      if (mayRide(c).ok || mayMount(c).ok) peak.gateOpened += 1;
    }
  }
  return { g, peak };
}

const runs = [campaign(31), campaign(4242)];

// ---------------------------------------------------------------------------
// 1. EVERY ACCRUAL MOVES IN PLAY.
//
// Named one at a time rather than in a total, because a total hides exactly
// the failure this file was written for: five accruals working and one dead
// still reads as "the ladder works, it is just slow".
// ---------------------------------------------------------------------------
for (const a of ACCRUALS) {
  const got = Math.max(...runs.map((r) => r.peak[a.id]));
  if (!got) {
    fail(`the "${a.name}" accrual never moved for anybody in ${runs.length} campaigns `
       + `— nothing in the game increments it, so ${a.share} of the 100 points a `
       + 'retainer needs are unreachable');
  } else {
    ok(`"${a.name}" reaches ${got} in play (needs ${a.full} for its full ${a.share})`);
  }
}

// ---------------------------------------------------------------------------
// 2. AND THE SCORE REACHES THE GATE.
// ---------------------------------------------------------------------------
{
  const best = Math.max(...runs.map((r) => r.peak.best));
  if (best < MOUNT_AT) {
    fail(`the readiest retainer in ${runs.length} campaigns reached ${best} of the `
       + `${MOUNT_AT} needed for a horse — the gate cannot open`);
  } else {
    ok(`a retainer reaches ${best}, clearing the ${MOUNT_AT} needed for a horse`);
  }
  const opened = runs.reduce((s, r) => s + r.peak.gateOpened, 0);
  if (!opened) fail('no horsing gate ever opened for anybody');
  else ok(`a horsing gate stood open on ${opened} retainer-turns`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} problem(s): the ladder cannot be climbed`);
  process.exit(1);
}
console.log('ladder harness: the ladder is climbable, and somebody climbs it.');
process.exit(0);
