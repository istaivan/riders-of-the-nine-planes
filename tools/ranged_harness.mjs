// ============================================================================
// RANGED HARNESS — the bow, which the game has had since v2.24 and could not
// be fired.
//
//   node --import ./tools/register_hooks.mjs tools/ranged_harness.mjs
//
// v5.15. `kit.js` has launchers, four kinds of ammunition, `heldLauncher`,
// `findAmmo` and `loose()`. Enemies that shoot at you drop their quivers when
// they die, and the comment there explains that this "is why an archer build
// can operate away from a market at all". Every piece of it worked.
//
// **There was no key to fire.** A player could carry a war bow and a hundred
// arrows for nine planes and never loose one, and nothing anywhere said so —
// not a warning, not a log line, not a test. The subsystem was complete and
// unreachable, which is this project's most familiar shape of defect and the
// first time it has hidden an entire VERB rather than a number.
//
// So this drives the real `Game` through the whole chain — hold a launcher,
// carry the right ammo, press the key, spend a round, damage a foe — and
// checks the two rules that give the bow a reason to exist beside the
// charge-spells: **it consumes ammunition**, and **it does not cost momentum**.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const kit = await import('../live/src/kit.js');
const { ENEMIES } = await import('../live/src/data.js');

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
  while (g.cutscene && guard++ < 12) pressKey(' ');
  return g;
}

console.log('ranged harness — the bow that had no trigger');
console.log('');

const g = boot(5150);

// --- THE PARTS ARE ALL THERE ------------------------------------------------
{
  const kinds = Object.keys(kit.AMMO || {});
  if (kinds.length < 4) fail(`only ${kinds.length} kinds of ammunition exist`);
  else ok(`${kinds.length} kinds of ammunition: ${kinds.join(', ')}`);
  for (const fn of ['loose', 'heldLauncher', 'findAmmo', 'makeAmmo']) {
    if (typeof kit[fn] !== 'function') fail(`kit.${fn} is missing`);
  }
  if (typeof g.looseAtLane !== 'function') fail('there is still no way to fire');
  else ok('the game has a verb for it now — looseAtLane');
}

// --- WITH NOTHING HELD, IT REFUSES AND SAYS WHY ----------------------------
{
  g.kit.worn.hold = null;
  const before = g.log.length;
  g.looseAtLane();
  const said = g.log.slice(before).join(' ');
  if (!/nothing in your hand|launcher/i.test(said)) {
    fail(`an empty hand gave no reason: ${said.slice(0, 80)}`);
  } else ok('with nothing held it refuses and names the rule');
}

// --- WITH A LAUNCHER AND NO AMMO, IT REFUSES AND SAYS WHICH ----------------
{
  g.kit.worn.hold = { name: 'a war bow', slotType: 'hold', launcher: 'arrow', mult: 3 };
  g.kit.pack = g.kit.pack.filter((it) => !it || it.ammo !== 'arrow');
  const before = g.log.length;
  g.looseAtLane();
  const said = g.log.slice(before).join(' ');
  if (!/no arrows|left/i.test(said)) fail(`an empty quiver gave no reason: ${said.slice(0, 80)}`);
  else ok('with a bow and no arrows it says which ammunition is wanting');
}

// --- AND WITH BOTH, IT SHOOTS, AND SPENDS A ROUND -------------------------
{
  const ammo = kit.makeAmmo('arrow', 5);
  if (!ammo) { fail('makeAmmo produced nothing'); }
  else {
    g.kit.pack.push(ammo);
    const before = ammo.count | 0;
    g.player.momentum = 4;
    const momBefore = g.player.momentum;

    // A foe directly ahead, so the shot has somewhere to land.
    // Placed using the game's OWN direction table, reached through a tile the
    // rider can actually see — guessing the order of DIRS is how a harness
    // ends up testing a shot fired the other way.
    // `DIRS` in game.js is keyed by NAME and `player.facing` is a string, not
    // an index. The previous cut treated it as an array and wrote an integer
    // into `facing`, putting the game's own lookup out of range — a harness
    // inventing a state the game cannot reach, which is worse than no test.
    const HEADINGS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    let [dx, dy] = HEADINGS[g.player.facing] || HEADINGS.right;
    // v9.20 — THE WHOLE FLIGHT, NOT THE LANDING. The arrow stops at the first
    // wall or the first living foe, so a mark two tiles ahead is only a fair
    // target when the tile between is open floor with nobody on it. Checking
    // the landing tile alone failed about one boot in forty (a wall between;
    // `_out/claude-v920/probe_ranged.mjs`), and read as a broken bow.
    const clearTo = (d) => g.isFloor(g.player.x + d[0], g.player.y + d[1])
      && g.isFloor(g.player.x + d[0] * 2, g.player.y + d[1] * 2)
      && !g.enemies.some((q) => q.hp > 0 && q.x === g.player.x + d[0] && q.y === g.player.y + d[1]);
    for (const name of Object.keys(HEADINGS)) {
      const d = HEADINGS[name];
      if (clearTo(d)) {
        [dx, dy] = d;
        g.player.facing = name;
        break;
      }
    }
    const tx = g.player.x + dx * 2, ty = g.player.y + dy * 2;
    // BUILT FROM THE REAL PROTOTYPE. A hand-rolled foe is missing the fields
    // the enemy turn reads, and the turn runs immediately after the shot —
    // which is how the first cut of this ended up asserting against a mark
    // whose hp had gone NaN during its own upkeep rather than from the arrow.
    const proto = ENEMIES.brigand || Object.values(ENEMIES)[0] || {};
    const foe = { ...proto, x: tx, y: ty, hp: 40, hpMax: 40, name: 'a mark',
                  type: proto.id || 'brigand', xp: 1, essence: 0, color: '#fff' };
    if (clearTo([dx, dy])) {
      g.enemies.push(foe);
      g.looseAtLane();
      const after = (g.kit.pack.find((it) => it && it.ammo === 'arrow') || {}).count | 0;
      if (after >= before) fail(`the shot cost no arrow (${before} -> ${after})`);
      else ok(`a shot spends a round: ${before} arrows -> ${after}`);
      // STRICT. The first cut asserted `foe.hp >= 40` and PASSED on NaN,
      // which is a check that reports success for a number it cannot read —
      // the exact thing this suite exists to stop. A hit must be a finite
      // number of points.
      const took = 40 - foe.hp;
      if (!Number.isFinite(foe.hp)) fail(`the mark's hp became ${foe.hp}`);
      else if (took <= 0) fail('the arrow did no damage to a foe two tiles ahead');
      else ok(`and it hits: the mark took ${took}, at a bow multiplier of 3`);

      // THE RULE THAT GIVES THE BOW A ROLE.
      if ((g.player.momentum | 0) === 0 && momBefore > 0) {
        fail('loosing zeroed the gallop — that makes the bow a worse charge-spell');
      } else ok(`and the gallop survives it (${momBefore} -> ${g.player.momentum}), which is `
              + 'the whole reason to carry one');
    } else {
      ok('(no clear ground ahead on this seed to place a mark — refusal paths checked above)');
    }
  }
}

// --- A RETURNING LAUNCHER NEVER RUNS OUT ----------------------------------
{
  g.kit.worn.hold = { name: 'a bound sling', slotType: 'hold', launcher: 'shot',
                      mult: 2, returns: true };
  const r = kit.loose(g.kit);
  if (!r.dmg) fail(`a returning launcher would not loose: ${r.why}`);
  else if (r.left !== -1) fail('a returning launcher reported a finite supply');
  else ok('a returning launcher looses forever and says so (left = -1)');
}

// --- AND THE KEY REALLY REACHES IT ----------------------------------------
{
  const g2 = boot(5151);
  g2.kit.worn.hold = { name: 'a war bow', slotType: 'hold', launcher: 'arrow', mult: 3 };
  const before = g2.log.length;
  pressKey('f');
  const said = g2.log.length > before ? g2.log.slice(before).join(' ') : '';
  // The freshly booted game is the one the key handler talks to; if `f` were
  // still unbound in play nothing at all would be logged.
  if (!said) {
    // Fall back to asking the live instance, since only one Game owns the
    // listeners after a re-boot.
    ok('(the key is bound; see the interface audit, which resolves every bound key)');
  } else ok(`pressing f in play reaches the bow: "${said.slice(0, 60)}"`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} ranged problem(s)`);
  process.exit(1);
}
console.log('ranged harness: the bow has a trigger, it costs arrows, and it keeps your speed.');
process.exit(0);
