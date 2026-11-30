// ============================================================================
// GREAT GAME HARNESS — does the board actually MOVE?
//
//   node --import ./tools/register_hooks.mjs tools/greatgame_harness.mjs
//
// v5.49, and it exists because of a defect nothing else could have found.
//
// A house's `holdings` is a Set, and it was seeded with a PLANE id (`material`)
// while every region on the lattice is `realm:rx,ry`. Two vocabularies in one
// Set. So `frontierOf(map, lord.holdings)` returned zero for every house on
// every turn, `weakestPrey` refused everybody, and **NOT ONE WAR WAS EVER
// FOUGHT**: three hundred turns of a thirty-five house board produced zero
// seizures and zero battles.
//
// Every existing check passed throughout. The self-checks passed, the screens
// harness passed, the standings page drew perfectly — of a board where nothing
// had happened. A strategic layer that has quietly stopped running looks
// exactly like one that is running peacefully.
//
// ── THE RULE THIS FILE ADDS ───────────────────────────────────────────────
// It is not enough to check that the pieces work. Something must check that
// THE GAME HAPPENS: that ground changes hands, that houses rise and fall, and
// that the outcomes are not all the same outcome.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  return g;
}

console.log('great game harness — does the board move?');
console.log('');

const SEEDS = [31, 77, 404, 9001];
const TURNS = 400;

// ---------------------------------------------------------------------------
// 0. THE HOUSES SPEAK THE SAME LANGUAGE AS THE MAP.
//
// The root cause, checked directly rather than through its symptoms. A
// holdings Set that does not contain map keys is a holdings Set nothing can
// ask a question about.
// ---------------------------------------------------------------------------
{
  const g = boot(31);
  const G = g.greatGame;
  if (!G || !G.map) { fail('the Great Game has no map'); }
  else {
    let wrong = 0, checked = 0;
    for (const lord of G.lords) {
      for (const h of lord.holdings) {
        checked += 1;
        if (!G.map.regions.has(h)) wrong += 1;
      }
    }
    if (!checked) fail('no house holds anything at all on turn zero');
    else if (wrong) {
      fail(`${wrong} of ${checked} holdings are not keys of the map — the houses `
         + 'and the lattice are speaking different languages');
    } else {
      ok(`all ${checked} seeded holdings are real regions of the map`);
    }
  }
}

// ---------------------------------------------------------------------------
// 1. EVERY HOUSE HAS SOMEWHERE TO GO.
// ---------------------------------------------------------------------------
{
  const { frontierOf } = await import('../live/src/reach.js');
  const g = boot(77);
  const G = g.greatGame;
  let landlocked = 0;
  for (const lord of G.lords) {
    if (!lord.holdings.size) continue;
    if (!frontierOf(G.map, lord.holdings).length) landlocked += 1;
  }
  if (landlocked) {
    fail(`${landlocked} houses have no frontier on turn zero — they can never `
       + 'attack anybody and nobody can ever attack them');
  } else {
    ok('every seeded house has a frontier, so every house has a war available');
  }
}

// ---------------------------------------------------------------------------
// 2. THE BOARD MOVES.
// ---------------------------------------------------------------------------
{
  let battles = 0, seizures = 0, held = 0, ruined = 0, fieldOnly = 0;
  let groundBefore = 0, groundAfter = 0, wiped = 0;

  for (const seed of SEEDS) {
    const g = boot(seed);
    const G = g.greatGame;
    groundBefore += G.lords.reduce((a, l) => a + l.holdings.size, 0);
    let seen = null;
    for (let t = 0; t < TURNS; t++) {
      G.step();
      const b = G.lastBattle;
      if (b && b !== seen) {
        seen = b;
        battles += 1;
        if (b.res.took) seizures += 1;
        else if (b.res.outcome === 1) fieldOnly += 1;
        else if (b.res.outcome === 2) held += 1;
        else ruined += 1;
      }
    }
    groundAfter += G.lords.reduce((a, l) => a + l.holdings.size, 0);
    wiped += G.lords.filter((l) => !l.holdings.size).length;
  }

  if (!battles) {
    fail(`${SEEDS.length} boards ran ${TURNS} turns each and NOT ONE BATTLE was `
       + 'fought — the strategic layer has stopped running');
  } else {
    ok(`${battles} battles across ${SEEDS.length} boards of ${TURNS} turns`);
  }
  if (!seizures) fail('battles were fought and no ground ever changed hands');
  else ok(`${seizures} of them took ground`);

  // AND THE OUTCOMES ARE NOT ALL ONE OUTCOME. A war the attacker always wins
  // is a scoreboard: the composition of an army has to be able to beat the
  // arithmetic, or `battle.js` is decoration.
  const failures = held + ruined + fieldOnly;
  if (!failures) {
    fail('every single attack succeeded — the defender\'s composition cannot '
       + 'change anything and the battle is decoration');
  } else {
    const pc = Math.round((failures / battles) * 100);
    if (pc > 92) fail(`${pc}% of attacks fail — the map cannot move at all`);
    else ok(`${pc}% of attacks are held, ruined or carry a field they cannot keep`);
  }

  if (groundAfter <= groundBefore) {
    fail(`ground held went ${groundBefore} -> ${groundAfter}: nobody expanded`);
  } else {
    ok(`ground held grows ${groundBefore} -> ${groundAfter} across the sweep`);
  }
  if (!wiped) {
    fail('no house was ever driven off its last parcel — nothing is at stake');
  } else {
    ok(`${wiped} house(s) were driven off the board entirely`);
  }
}

// ---------------------------------------------------------------------------
// 3. AND SOMEBODY IS ACTUALLY WINNING.
//
// A board where everybody ends level is a board where the Great Game is a
// simulation nobody can lose, which is the same failure wearing a smile.
// ---------------------------------------------------------------------------
{
  const g = boot(404);
  const G = g.greatGame;
  for (let t = 0; t < TURNS; t++) G.step();
  const st = G.standings();
  if (!st.length) { fail('the standings are empty after four hundred turns'); }
  else {
    const top = st[0], bottom = st[st.length - 1];
    if ((top.power | 0) <= (bottom.power | 0) * 2) {
      fail(`the board is flat: ${top.power} at the top and ${bottom.power} at the `
         + 'bottom after four hundred turns');
    } else {
      ok(`${top.name} is away at ${top.power} against ${bottom.power} at the foot`);
    }
    const holders = G.lords.filter((l) => l.holdings.size).length;
    if (holders < 2) fail('one house holds everything — the board has collapsed');
    else ok(`${holders} houses still hold ground, so there is still a game`);
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} problem(s): the board is not moving as it should`);
  process.exit(1);
}
console.log('great game harness: the board moves, and somebody is winning.');
process.exit(0);
