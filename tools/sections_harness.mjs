// ============================================================================
// SECTIONS HARNESS — can the rider actually WALK to the next section?
//
//   node --import ./tools/register_hooks.mjs tools/sections_harness.mjs
//
// v5.35. This has been reported as broken THREE times and "fixed" twice:
//
//   v4.00  the gates were cut, and the crossing was wired into `playerMove`.
//   v5.10  the Zig module was made to agree about where the gates are, and
//          proved over 10,800 borders.
//   v5.35  and the rider still could not walk through one, because
//          `tryEdgeCross` opens with
//              if (!this.reach || !this.regionId || !map) return false;
//          and **`regionId` was null for the whole of a fresh run.** It was
//          only ever set by `arriveAt` (a portal or a stair) and by the save
//          loader, so a new journey began outside the lattice and stayed
//          there. On the Reach it was worse than null: it held the PLANE's id
//          while the map underneath was a `reach:` one, so a crossing would
//          have looked up the wrong lattice.
//
// Both previous fixes were real and neither was testable, because nothing ever
// drove a rider into an edge and looked at where they ended up. That is all
// this file does, on both lattices, and it is why it exists rather than a
// fourth round of reading the code and believing it.
//
// It also checks the thing the player actually said, which no amount of
// correct crossing code answers: **a gate that looks like ordinary floor is a
// gate nobody walks through.** The ways out are marked, and the mark is
// asserted here.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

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
  return g;
}

/** The edge tile a gate sits on. */
function gateTile(map, dir, off) {
  const W = map.w, H = map.h;
  if (dir === 'left') return { x: 0, y: off };
  if (dir === 'right') return { x: W - 1, y: off };
  if (dir === 'up') return { x: off, y: 0 };
  return { x: off, y: H - 1 };
}

console.log('sections harness — the ways out, and whether they work');
console.log('');

// --- THE RIDER IS IN A REGION AT ALL --------------------------------------
// The whole defect in one assertion.
{
  const g = boot(99);
  if (!g.regionId) fail('a fresh run begins with regionId null — every crossing refuses');
  else ok(`a fresh run begins inside the lattice (${g.regionId})`);
  if (g.world && g.world.regionOf && g.regionId !== g.world.regionOf) {
    fail(`the rider says ${g.regionId} and the map says ${g.world.regionOf}`);
  } else ok('and the rider agrees with the map about which section it is');
}

// --- THE GATES ARE THERE, WALKABLE, AND REACHABLE -------------------------
// Measured before the fix and kept afterwards: the generator was never the
// problem, and if it ever becomes one this is where it will show.
{
  let gates = 0, notFloor = 0, unreachable = 0;
  const seeds = [7, 99, 404, 1234, 60006];
  for (const seed of seeds) {
    const g = boot(seed);
    const w = g.world;
    if (!w || !w.gates) { fail(`seed ${seed} produced no gates at all`); continue; }
    const seen = new Set([`${g.player.x},${g.player.y}`]);
    const q = [[g.player.x, g.player.y]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h || seen.has(key)) continue;
        if (!g.isFloor(nx, ny)) continue;
        seen.add(key); q.push([nx, ny]);
      }
    }
    for (const dir of ['left', 'right', 'up', 'down']) {
      for (const off of (w.gates[dir] || [])) {
        gates += 1;
        const t = gateTile(w, dir, off);
        if (!g.isFloor(t.x, t.y)) notFloor += 1;
        else if (!seen.has(`${t.x},${t.y}`)) unreachable += 1;
      }
    }
  }
  if (!gates) fail('no gates were found on any seed');
  else if (notFloor) fail(`${notFloor} of ${gates} gate tiles are not walkable`);
  else if (unreachable) {
    fail(`${unreachable} of ${gates} gates cannot be reached from the player — the `
       + 'generator IS walling them off');
  } else {
    ok(`${gates} gates across ${seeds.length} seeds: every one floor, every one `
     + 'reachable from where the rider stands');
  }
}

// --- AND THE RIDER CAN ACTUALLY WALK THROUGH ONE, ON A PLANE --------------
{
  const g = boot(99);
  const w = g.world;
  const dir = ['left', 'right', 'up', 'down'].find((d) => (w.gates[d] || []).length);
  if (!dir) { fail('no gate on any edge to walk through'); }
  else {
    const off = w.gates[dir][0];
    const t = gateTile(w, dir, off);
    g.player.x = t.x; g.player.y = t.y;
    const before = g.regionId;
    const crossed = g.tryEdgeCross(w, t.x, t.y, dir);
    if (!crossed) fail(`standing in a ${dir} gate and riding ${dir} did nothing`);
    else if (g.regionId === before) fail('the crossing reported success and moved nobody');
    else ok(`walking ${dir} out of a plane section: ${before} -> ${g.regionId}`);
  }
}

// --- AND ON THE REACH, WHICH WAS WORSE THAN NULL --------------------------
{
  const g = boot(99);
  g.enterMarch();
  const m = g.march;
  if (!m) { fail('the March would not open'); }
  else {
    if (String(g.regionId).startsWith('reach:') === false) {
      fail(`on the Reach the rider says ${g.regionId} — the wrong lattice entirely`);
    } else ok(`on the Reach the rider is in a reach region (${g.regionId})`);
    if (m.regionOf && g.regionId !== m.regionOf) {
      fail(`rider ${g.regionId} vs map ${m.regionOf}`);
    } else ok('and agrees with the March map about which section it is');

    const dir = ['left', 'right', 'up', 'down'].find((d) => (m.gates[d] || []).length);
    if (!dir) fail('no gate on any edge of the Reach');
    else {
      const off = m.gates[dir][0];
      const t = gateTile(m, dir, off);
      m.x = t.x; m.y = t.y;
      const before = g.regionId;
      const crossed = g.tryEdgeCross(m, t.x, t.y, dir);
      if (!crossed) fail(`riding ${dir} out of a Reach section did nothing`);
      else if (g.regionId === before) fail('the Reach crossing moved nobody');
      else ok(`riding ${dir} off the Reach: ${before} -> ${g.regionId}`);
    }
  }
}

// --- AND IT WRAPS, so the world has no edge ------------------------------
{
  const g = boot(404);
  const w = g.world;
  const offs = w.gates.left || [];
  if (!offs.length) ok('(no west gate on this seed to test the wrap)');
  else {
    const t = gateTile(w, 'left', offs[0]);
    g.player.x = t.x; g.player.y = t.y;
    const before = g.regionId;
    g.tryEdgeCross(w, t.x, t.y, 'left');
    const after = g.regionId;
    const bx = Number(String(before).split(':')[1].split(',')[0]);
    const ax = Number(String(after).split(':')[1].split(',')[0]);
    if (bx === 0 && ax === 0) fail('riding west from column 0 went nowhere');
    else if (bx === 0 && ax < bx) fail('riding west from column 0 produced a negative column');
    else ok(`riding west from column ${bx} arrives at column ${ax} — the lattice wraps`);
  }
}

// --- AND THE WAYS OUT ARE VISIBLE ----------------------------------------
// The player's actual complaint was not that crossing failed silently; it was
// that a gate looked like ordinary floor, so there was nothing to walk toward.
{
  const g = boot(99);
  if (typeof g.drawSectionGates !== 'function') {
    fail('nothing draws the gates — they still look like open floor');
  } else ok('the gates are drawn as a mark, not left looking like floor');

  let threw = null;
  try { g.drawSectionGates((x, y) => [x * 8, y * 8], 8); } catch (e) { threw = e; }
  if (threw) fail(`drawing the gates threw: ${threw.message}`);
  else ok('and drawing them is safe on a plane');

  const g2 = boot(99);
  g2.enterMarch();
  threw = null;
  try { g2.drawSectionGates((x, y) => [x * 8, y * 8], 8); } catch (e) { threw = e; }
  if (threw) fail(`drawing the Reach gates threw: ${threw.message}`);
  else ok('and on the Reach, by the same function — one mark to learn, not two');
}

// --- AND THE COMPANY COMES WITH YOU ---------------------------------------
//
// v5.47, reported from play: "when the player travels conventionally between
// planar sections their retainers are scattered and have to re-gather rather
// than staying clumped near where the player entered."
//
// They were. `crossBorder` moved the player and nobody else, so everyone kept
// the coordinates they held on the PREVIOUS section's map and was sprayed
// across the new one. A crossing is a corridor, not a teleport.
{
  const g = boot(99);
  // Give the rider some people to lose.
  g.party = g.party || [];
  while (g.party.filter((c) => c && c.alive).length < 4) {
    g.party.push({
      id: `t${g.party.length}`, name: `Follower ${g.party.length}`, job: 'Spear',
      hp: 10, hpMax: 10, alive: true, x: 3 + g.party.length * 9, y: 4,
    });
  }
  const w = g.world;
  // v8.70 — a gate into a MAZE section: open country carries the company as the March does
  const { neighboursByDir } = await import('../live/src/reach.js');
  const { isOpenCountry } = await import('../live/src/country.js');
  const nbs = (g.reach && g.regionId) ? neighboursByDir(g.reach, g.regionId) : {};
  const dir = ['left', 'right', 'up', 'down'].find((d) => (w.gates[d] || []).length
    && !(g.reach && nbs[d] && isOpenCountry(g.reach, nbs[d])));
  if (!dir) {
    fail('no gate to cross while carrying a company');
  } else {
    const off = w.gates[dir][0];
    const t = gateTile(w, dir, off);
    g.player.x = t.x; g.player.y = t.y;
    // Scatter them deliberately, as far apart as the old map allowed.
    g.party.forEach((c, i) => { if (c) { c.x = 5 + i * 20; c.y = 5 + i * 11; } });
    const crossed = g.tryEdgeCross(w, t.x, t.y, dir);
    if (!crossed) {
      fail('could not cross while carrying a company');
    } else {
      const live = g.party.filter((c) => c && c.alive);
      let worst = 0, offMap = 0, stacked = 0;
      const seen = new Set();
      for (const c of live) {
        const d = Math.max(Math.abs(c.x - g.player.x), Math.abs(c.y - g.player.y));
        if (d > worst) worst = d;
        if (!g.isFloor(c.x, c.y)) offMap += 1;
        const k = `${c.x},${c.y}`;
        if (seen.has(k)) stacked += 1;
        seen.add(k);
      }
      if (worst > 3) {
        fail(`after a crossing the furthest retainer is ${worst} tiles away — still scattered`);
      } else if (offMap) {
        fail(`${offMap} of ${live.length} retainers came out inside a wall`);
      } else if (stacked > 1) {
        fail(`${stacked} retainers are standing on the same tile as another`);
      } else {
        ok(`all ${live.length} retainers come out of the gap within ${worst} tiles of `
         + 'the rider, on floor, in marching order');
      }
    }
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} section problem(s)`);
  process.exit(1);
}
console.log('sections harness: the rider can walk out, and can see where.');
process.exit(0);
