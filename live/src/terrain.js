// ============================================================================
// THE GROUND, UPLOADED — v5.43.
//
// ── THE BLOCKER, AND WHY IT WAS THE ONLY ONE ──────────────────────────────
// `zig/march.zig` answers the question a rider actually asks:
//
//     GIVEN THIS MOUNT, WHAT IS THE WAY FROM HERE TO THERE, AND WHAT DOES IT COST?
//
// It is a Dijkstra with a static binary heap, no allocator, and a comptime
// direction table — and it has been in the shipped bundle since v2.18 without
// ever being asked anything, because NOTHING HAD EVER PUT A PLANE INTO IT.
// `gr_set` writes one tile. Nobody called it. So the module's world was
// permanently whatever `gr_generate` last made up, which was nothing, and a
// path request would have returned Unreachable on an empty grid.
//
// The v5.42 audit named this as the blocker for four Zig modules at once:
// ground (23 exports), march (12), survey (31) and seams (14). All four
// measure or traverse a ground that was not there. This module is the upload,
// and it lights all four.
//
// ── AND THE GRID WAS THE WRONG SHAPE ──────────────────────────────────────
// `ground.zig` declared a 96x96 grid. The game's plane is 128x88. Nobody had
// noticed, because nobody had ever put a plane in: 32 columns of every plane
// would have fallen off the right-hand edge, silently, and every route in the
// east of the map would have come back Unreachable. Widened to 128x88 and the
// module rebuilt — 11,264 cells, still inside march.zig's 14-bit cell index,
// which its own comptime assert checks.
//
// ── WHAT THIS BUYS THE GAME, not the checklist ────────────────────────────
// A flyer's line over the crag and a siege-weight's detour around the bridge
// are THE SAME QUERY with a different cost table, and they produce visibly
// different roads. That is the difference between locomotion existing and
// locomotion mattering, and it is the reason the mount you chose should change
// how the map reads rather than only how fast you cross it.
// ============================================================================

import { pickModule, bitPopcount } from './polyglot.js';

/** The grid the module keeps. Must match `zig/ground.zig`. */
export const GRID_W = 128;
export const GRID_H = 88;

/**
 * THE SIXTEEN LITHOLOGIES, in `ground.zig`'s declared order.
 *
 * The order IS the wire format — it is an `enum(u4)` and the index is what
 * crosses — so this may be appended to and never reordered.
 */
export const LITH = [
  { id: 'void', name: 'nothing at all', foot: 0 },
  { id: 'sward', name: 'open turf', foot: 10 },
  { id: 'scree', name: 'loose stone', foot: 16 },
  { id: 'stone', name: 'bedrock', foot: 11 },
  { id: 'marsh', name: 'marsh', foot: 24 },
  { id: 'water', name: 'water', foot: 0 },
  { id: 'ice', name: 'ice', foot: 14 },
  { id: 'ash', name: 'burnt ground', foot: 13 },
  { id: 'chasm', name: 'a hole', foot: 0 },
  { id: 'crag', name: 'mountain', foot: 0 },
  { id: 'road', name: 'a road', foot: 7 },
  { id: 'bridge', name: 'a bridge', foot: 9 },
  { id: 'thinice', name: 'thin ice', foot: 18 },
  { id: 'soil', name: 'diggable soil', foot: 12 },
  { id: 'salt', name: 'salt flat', foot: 11 },
  { id: 'glass', name: 'fused glass', foot: 15 },
];

export const LITH_ID = Object.fromEntries(LITH.map((l, i) => [l.id, i]));

/** The eight ways of getting about, in `ground.zig`'s order. */
export const LOCOMOTION = [
  { id: 'legs', name: 'on hoof' },
  { id: 'flying', name: 'on the wing' },
  { id: 'aquatic', name: 'through water' },
  { id: 'burrowing', name: 'under it' },
  { id: 'phasing', name: 'through it' },
  { id: 'rimeshod', name: 'rime-shod' },
  { id: 'hovering', name: 'hovering' },
  { id: 'siegeweight', name: 'siege-weight' },
];

export const MODE = Object.fromEntries(LOCOMOTION.map((m, i) => [m.id, i]));

const L = LITH_ID;

/**
 * THE PASSABILITY TABLE, twinned from `ground.zig`'s `crossCost`.
 *
 * Zero means REFUSED, not merely dear. That distinction is the whole point of
 * the table: a siege train does not cross a bridge slowly, it does not cross
 * it. Every non-zero is a cost in tenths of an ordinary step.
 *
 * `tools/terrain_parity.mjs` compares all 128 cells of this against the
 * module's own `gr_cross_cost`, so a drift in either direction is a failure
 * and not a surprise.
 */
function crossCostFor(mode, lith) {
  const foot = LITH[lith].foot;
  switch (mode) {
    case MODE.legs: return foot;

    case MODE.flying:
      return lith === L.void ? 0 : 9;

    case MODE.aquatic:
      if (lith === L.void || lith === L.chasm || lith === L.crag) return 0;
      if (lith === L.water || lith === L.marsh) return 7;
      if (lith === L.ice || lith === L.thinice) return 13;
      if (lith === L.ash || lith === L.glass || lith === L.salt) return 26;
      return 20;

    case MODE.burrowing:
      if (lith === L.void || lith === L.chasm) return 0;
      if (lith === L.stone || lith === L.crag || lith === L.ice
          || lith === L.thinice || lith === L.glass) return 0;
      if (lith === L.soil || lith === L.ash || lith === L.scree
          || lith === L.salt) return 8;
      if (lith === L.water || lith === L.marsh) return 0;
      return 14;

    case MODE.phasing:
      if (lith === L.void) return 0;
      if (lith === L.stone || lith === L.crag) return 22;   // through it, at a price
      if (lith === L.chasm) return 0;
      return foot;

    case MODE.rimeshod:
      if (lith === L.void || lith === L.chasm || lith === L.crag) return 0;
      if (lith === L.ice) return 7;
      if (lith === L.thinice) return 9;
      if (lith === L.water) return 0;
      if (lith === L.ash || lith === L.glass) return 28;    // melts underfoot
      return foot;

    case MODE.hovering:
      if (lith === L.void) return 0;
      if (lith === L.chasm || lith === L.water || lith === L.marsh
          || lith === L.thinice) return 12;
      if (lith === L.road || lith === L.bridge) return 12;  // not touching them
      if (lith === L.crag) return 0;
      return 12;

    case MODE.siegeweight:
      if (lith === L.void || lith === L.chasm) return 0;
      if (lith === L.bridge || lith === L.thinice) return 0;  // collapses under it
      if (lith === L.marsh) return 0;                          // founders
      if (lith === L.water) return 0;
      if (lith === L.stone || lith === L.crag) return 20;
      return 15;

    default: return foot;
  }
}

export const PASSABILITY = LOCOMOTION.map((_, m) => LITH.map((__, l) => crossCostFor(m, l)));

/** The eight neighbours, in `seams.zig`'s build order. Diagonals cost 14/10. */
const DIRS = [];
for (let dy = -1; dy <= 1; dy++) {
  for (let dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dy === 0) continue;
    DIRS.push({ dx, dy, mul: (dx !== 0 && dy !== 0) ? 14 : 10 });
  }
}

// ---------------------------------------------------------------------------
// READING THE GAME'S PLANE AS GROUND
// ---------------------------------------------------------------------------

/**
 * WHICH ARCANA-SEAM READS AS WHICH ROCK — AND THE LIMIT THAT SHAPES IT.
 *
 * The first cut of this mapped bramble to `soil`, an ice plug to `ice`, slag
 * to `ash` and so on, which reads beautifully and is WRONG, because every one
 * of those is ground a pair of legs can walk over. A seamed wall would have
 * been a corridor. The parity harness caught it as a coverage failure — not
 * one route in a hundred and twelve was ever refused — which is the reason
 * that assertion is in there: a sweep where everything succeeds has tested
 * nothing.
 *
 * ── AND THE HONEST PART ───────────────────────────────────────────────────
 * Only four of the sixteen lithologies refuse legs: void, water, chasm and
 * crag. A wall has to be one of those, and NONE of them admits a burrower or
 * a rime-shod mount. So the Zig ground model, as it stands, CANNOT express
 * the game's seam puzzle — "this wall is bramble, and the right answer is to
 * dig" has no representation, because `Lithology` is an `enum(u4)` and all
 * sixteen slots are already spoken for.
 *
 * The choice is between a mapping that is pretty and false and one that is
 * coarse and true. Coarse and true:
 *
 *   every wall is CRAG — refused to legs, aquatic, burrowing, rime-shod and
 *   hovering; over the top for a flyer (9); THROUGH for a phasing mount (22);
 *   and smashable by siege-weight (20).
 *
 * That is three real affordances the pathfinder can act on, which is three
 * more than the game had yesterday. The seam puzzle is untouched and stays
 * where it already works: `seams.js` and the arcana spells, in JavaScript.
 * This is recorded in ROADMAP.md § THE FIVE-ROCK PROBLEM rather than left as
 * a surprise for whoever next wonders why a burrower cannot dig bramble.
 */
export const SEAM_ROCK = {
  verdure: L.crag,
  rime: L.crag,
  ember: L.crag,
  aether: L.crag,
  umbra: L.crag,
};

/** A wall with no seam on it. Same reasoning: a wall must refuse legs. */
export const PLAIN_WALL = L.crag;

/**
 * What one tile of the current plane IS, as a lithology index.
 *
 * The game's map is a floor/wall bitmap with decorations on top, so this is
 * the interpretation layer and it is deliberately conservative: anything it
 * cannot identify becomes `sward` if it is walkable and `stone` if it is not.
 * An unknown tile that guessed `chasm` would refuse every mount on the board.
 */
export function lithAt(world, x, y, opts = {}) {
  if (!world || x < 0 || y < 0 || x >= world.w || y >= world.h) return L.void;
  const walled = world.tiles[y] && world.tiles[y][x] !== 0;

  if (walled) {
    // A seamed wall is the rock its arcana says, so a burrower can go through
    // bramble and a phasing mount can go through anything.
    const seam = world.lith && world.lith[y] && world.lith[y][x];
    if (seam && SEAM_ROCK[seam] !== undefined) return SEAM_ROCK[seam];
    return PLAIN_WALL;
  }

  // Raised ice is ground that has stopped being ground (v1.95) — but it is
  // ice, which is exactly the thing a rime-shod mount is for.
  if (opts.iceWalls) {
    for (const w of opts.iceWalls) if (w.x === x && w.y === y) return L.ice;
  }

  const d = world.decor && world.decor[y] && world.decor[y][x];
  if (d) {
    const k = String(d.kind || d.id || d);
    if (/water|pool|tide|brine|flood/i.test(k)) return L.water;
    if (/mire|marsh|bog|swamp/i.test(k)) return L.marsh;
    if (/chasm|pit|hole|rift|void/i.test(k)) return L.chasm;
    if (/road|causeway|paving|cobble/i.test(k)) return L.road;
    if (/bridge|span|ford/i.test(k)) return L.bridge;
    if (/ash|cinder|scorch/i.test(k)) return L.ash;
    if (/salt|flat/i.test(k)) return L.salt;
    if (/ice|rime|frost/i.test(k)) return L.ice;
    if (/scree|rubble|shale/i.test(k)) return L.scree;
  }
  return L.sward;
}

// ---------------------------------------------------------------------------
// THE UPLOAD
// ---------------------------------------------------------------------------

let loadedKey = null;
let jsGrid = null;              // the twin's copy, always kept

function zig() {
  const m = pickModule('zig', 'zig_module');
  return m && typeof m.gr_set === 'function' ? m : null;
}

/** Has the module got this plane? `key` is whatever the caller calls it. */
export function isLoaded(key) {
  return loadedKey != null && loadedKey === key;
}

/** Which side would answer a path question right now. */
export function backend() {
  return zig() && loadedKey != null ? 'zig' : 'twin';
}

/**
 * PUT A PLANE INTO THE MODULE. Returns the number of cells written.
 *
 * The twin's copy is ALWAYS built, module or no module, because the twin has
 * to be able to answer on its own and because the parity harness needs both
 * sides holding the same ground before it can compare anything.
 *
 * Eleven thousand `gr_set` calls is a real cost, so it is done once per plane
 * and guarded by `key` rather than per query.
 */
export function uploadGround(world, key, opts = {}) {
  if (!world || !world.tiles) return 0;
  const w = Math.min(world.w | 0, GRID_W);
  const h = Math.min(world.h | 0, GRID_H);

  jsGrid = { w, h, lith: new Uint8Array(GRID_W * GRID_H), wet: new Uint8Array(GRID_W * GRID_H) };
  const m = zig();
  let n = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const lith = lithAt(world, x, y, opts);
      // Wet is the one modifier the module applies on top of the table, and
      // it costs +4 to anything actually touching the ground.
      const wet = (lith === L.marsh || lith === L.water) ? 1 : 0;
      jsGrid.lith[y * GRID_W + x] = lith;
      jsGrid.wet[y * GRID_W + x] = wet;
      if (m) m.gr_set(x, y, lith, 0, wet);
      n += 1;
    }
  }
  // Anything outside the plane is off the map, and `void_` refuses every mode
  // — which is what stops a search wandering into the margin.
  if (m) {
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (x < w && y < h) continue;
        m.gr_set(x, y, L.void, 0, 0);
      }
    }
  }
  loadedKey = m ? key : null;
  return n;
}

/** Drop everything. The harness uses it between planes. */
export function clearGround() {
  loadedKey = null;
  jsGrid = null;
}

// ---------------------------------------------------------------------------
// THE TWIN — the same Dijkstra, in JavaScript
// ---------------------------------------------------------------------------

/** What one step onto (x, y) costs this mode, or 0 for refused. */
export function stepCost(mode, x, y) {
  if (!jsGrid || x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return 0;
  const i = y * GRID_W + x;
  const c = PASSABILITY[mode | 0][jsGrid.lith[i]];
  if (!c) return 0;
  const airborne = mode === MODE.flying || mode === MODE.hovering || mode === MODE.aquatic;
  return jsGrid.wet[i] && !airborne ? c + 4 : c;
}

/** Errors, matching `mr_find`'s negative returns exactly. */
export const OUT_OF_BOUNDS = -1;
export const UNREACHABLE = -2;
export const FRONTIER_FULL = -3;
export const SAME_TILE = -4;
export const IMPASSABLE = -5;

let lastPrev = null, lastCost = -1, lastLen = 0, lastFrom = -1;

/**
 * THE TWIN'S SEARCH. Same costs, same eight directions, same tie-breaking.
 *
 * Written out rather than approximated, because the point of a twin is that it
 * gives the SAME answer and not a similar one — a route that differs by a tile
 * between the module and the fallback is a route the player would see change
 * when a module finished loading.
 */
function findPathTwin(mode, sx, sy, gx, gy) {
  lastPrev = null; lastCost = -1; lastLen = 0; lastFrom = -1;
  if (!jsGrid) return OUT_OF_BOUNDS;
  if (sx < 0 || sy < 0 || sx >= GRID_W || sy >= GRID_H) return OUT_OF_BOUNDS;
  if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return OUT_OF_BOUNDS;
  const si = sy * GRID_W + sx, gi = gy * GRID_W + gx;
  if (si === gi) return SAME_TILE;
  const row = PASSABILITY[mode | 0];
  if (!row[jsGrid.lith[si]] || !row[jsGrid.lith[gi]]) return IMPASSABLE;

  const N = GRID_W * GRID_H;
  const dist = new Uint32Array(N).fill(0xffffffff);
  const prev = new Int32Array(N).fill(-1);
  const done = new Uint8Array(N);
  dist[si] = 0;
  // A binary heap of packed (cost, cell), matching the module's bitpacking.
  const heap = [si];
  const keyOf = (i) => dist[i];
  const push = (i) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (keyOf(heap[p]) <= keyOf(heap[c])) break;
      const t = heap[p]; heap[p] = heap[c]; heap[c] = t; c = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let p = 0;
      for (;;) {
        const l = p * 2 + 1, r = l + 1;
        let s = p;
        if (l < heap.length && keyOf(heap[l]) < keyOf(heap[s])) s = l;
        if (r < heap.length && keyOf(heap[r]) < keyOf(heap[s])) s = r;
        if (s === p) break;
        const t = heap[p]; heap[p] = heap[s]; heap[s] = t; p = s;
      }
    }
    return top;
  };

  while (heap.length) {
    const ci = pop();
    if (done[ci]) continue;
    done[ci] = 1;
    if (ci === gi) {
      lastPrev = prev; lastCost = dist[gi]; lastFrom = si;
      let n = 0;
      for (let step = gi; step !== si && step >= 0; step = prev[step]) n += 1;
      lastLen = n + 1;
      return dist[gi];
    }
    const cx = ci % GRID_W, cy = (ci / GRID_W) | 0;
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const ni = ny * GRID_W + nx;
      if (done[ni]) continue;
      const tileCost = row[jsGrid.lith[ni]];
      if (!tileCost) continue;
      let step = Math.floor((tileCost * d.mul) / 10);
      const airborne = mode === MODE.flying || mode === MODE.hovering || mode === MODE.aquatic;
      if (jsGrid.wet[ni] && !airborne) step += 4;
      const nd = dist[ci] + step;
      if (nd < dist[ni]) {
        dist[ni] = nd;
        prev[ni] = ci;
        push(ni);
      }
    }
  }
  return UNREACHABLE;
}

// ---------------------------------------------------------------------------
// THE READERS
// ---------------------------------------------------------------------------

/**
 * WHAT THIS MOUNT'S ROAD COSTS, or a negative reason.
 *
 * The negatives are meaning-bearing and are not interchangeable: -2 is "there
 * is no way", -4 is "you are already there", -5 is "this mount cannot stand on
 * one end or the other". A caller that treats them all as failure will send a
 * rider to where they are standing, which is the same complaint `reach.zig`
 * makes about its own distance function.
 */
export function pathCost(mode, sx, sy, gx, gy, key) {
  const m = zig();
  if (m && isLoaded(key)) {
    const c = m.mr_find(mode | 0, sx | 0, sy | 0, gx | 0, gy | 0);
    if (c !== undefined && c !== null) return c;
  }
  return findPathTwin(mode | 0, sx | 0, sy | 0, gx | 0, gy | 0);
}

/** How many tiles the last road had, including both ends. */
export function pathLength(key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.mr_last_length === 'function') return m.mr_last_length();
  return lastLen;
}

/** How many tiles the search opened. The honest measure of what it cost. */
export function pathExpanded(key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.mr_last_expanded === 'function') return m.mr_last_expanded();
  return 0;
}

/**
 * THE ROAD ITSELF, tile by tile, start first.
 *
 * Call after `pathCost` returned a non-negative number. Returns [] otherwise,
 * which is the only safe answer: half a road is worse than none.
 */
export function pathTiles(mode, sx, sy, gx, gy, key) {
  const c = pathCost(mode, sx, sy, gx, gy, key);
  if (c < 0) return [];
  const n = pathLength(key);
  const m = zig();
  const out = [];
  if (m && isLoaded(key) && typeof m.mr_step === 'function') {
    for (let i = 0; i < n; i++) {
      const cell = m.mr_step(sx | 0, sy | 0, gx | 0, gy | 0, i);
      if (cell < 0) break;
      out.push({ x: cell % GRID_W, y: (cell / GRID_W) | 0 });
    }
    if (out.length) return out;
  }
  if (!lastPrev) return [];
  const rev = [];
  for (let step = gy * GRID_W + gx; step >= 0; step = lastPrev[step]) {
    rev.push({ x: step % GRID_W, y: (step / GRID_W) | 0 });
    if (step === lastFrom) break;
  }
  return rev.reverse();
}

/**
 * WHICH WAY OF MOVING MAKES THIS CROSSING CHEAPEST.
 *
 * The answer a stable makes its money on: a rider looking at a chasm and a
 * marsh should be able to find out that the thing they need is not a faster
 * horse.
 */
export function bestMode(sx, sy, gx, gy, key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.mr_best_mode === 'function') {
    const b = m.mr_best_mode(sx | 0, sy | 0, gx | 0, gy | 0);
    if (b >= 0) return b;
  }
  let best = -1, bestC = Infinity;
  for (let mode = 0; mode < LOCOMOTION.length; mode++) {
    const c = findPathTwin(mode, sx, sy, gx, gy);
    if (c >= 0 && c < bestC) { bestC = c; best = mode; }
  }
  return best;
}

/** A bitmask of the modes that can make the crossing at all. */
/** How MANY ways of moving can make this crossing. Counted in C. */
export function modeCount(sx, sy, gx, gy, key) {
  return bitPopcount(modesThatCan(sx, sy, gx, gy, key));
}

export function modesThatCan(sx, sy, gx, gy, key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.mr_modes_that_can === 'function') {
    const b = m.mr_modes_that_can(sx | 0, sy | 0, gx | 0, gy | 0);
    if (b >= 0) return b;
  }
  let mask = 0;
  for (let mode = 0; mode < LOCOMOTION.length; mode++) {
    if (findPathTwin(mode, sx, sy, gx, gy) >= 0) mask |= (1 << mode);
  }
  return mask;
}

/** Which locomotion a mount uses. Reads what the data already carries. */
export function modeOfMount(mount) {
  if (!mount) return MODE.legs;
  const tags = `${mount.locomotion || ''} ${mount.move || ''} ${(mount.tags || []).join(' ')} ${mount.id || ''}`.toLowerCase();
  if (/\bfly|wing|roc|pegasus|griffon|peryton|bat|drake|wyrm|djinn/.test(tags)) return MODE.flying;
  if (/aquatic|hippocampus|naga|kelpie|shark|tide|brine/.test(tags)) return MODE.aquatic;
  if (/burrow|delve|crawler|beetle|mole/.test(tags)) return MODE.burrowing;
  if (/phas|umbral|gloam|hush|between|shade/.test(tags)) return MODE.phasing;
  if (/rime|frost|ice|snow/.test(tags)) return MODE.rimeshod;
  if (/hover|float|wisp|nodewisp/.test(tags)) return MODE.hovering;
  if (/colossus|behemoth|elephant|siege|engine|dray|yard/.test(tags)) return MODE.siegeweight;
  return MODE.legs;
}

/** One line for the HUD: what your mount makes of a crossing. */
export function crossingLine(mount, sx, sy, gx, gy, key) {
  const mine = modeOfMount(mount);
  const c = pathCost(mine, sx, sy, gx, gy, key);
  if (c === SAME_TILE) return 'you are already there';
  if (c === FRONTIER_FULL) {
    // The static heap filled. `march.zig` RETURNS AN ERROR rather than
    // quietly handing back a worse path, which is the whole argument for a
    // fixed buffer over a growing one, and it deserves to be said out loud.
    return 'too far to work out from here';
  }
  if (c >= 0) {
    // And what the far tile itself costs underfoot, which is the difference
    // between "a long way" and "a long way and then a marsh".
    const last = stepCost(mine, gx | 0, gy | 0);
    const hard = last > 14 ? ' — and hard going at the end' : '';
    return `${LOCOMOTION[mine].name}: ${Math.round(c / 10)} to cross${hard}`;
  }
  const mask = modesThatCan(sx, sy, gx, gy, key);
  if (!mask) return 'nothing alive gets there from here';
  const can = LOCOMOTION.filter((_, i) => (mask & (1 << i)) !== 0).map((m) => m.name);
  return `not ${LOCOMOTION[mine].name} — that wants ${can.join(' or ')}`;
}

/** Which side answered, and about how much ground. For the graft page. */
export function terrainLine() {
  if (backend() !== 'zig') {
    return `the ground is walked in JavaScript — ${GRID_W}x${GRID_H}, no module loaded`;
  }
  return `the ground is walked in Zig: ${GRID_W}x${GRID_H} = ${GRID_W * GRID_H} cells, `
       + 'a static heap and no allocator';
}

// ---------------------------------------------------------------------------
// THE SURVEY — v5.44. `zig/survey.zig` and `zig/seams.zig`, 45 exports.
//
// Both were dark for exactly one reason and it was the same reason as the
// march: they measure a ground that had never been uploaded. With v5.43's
// upload behind them they answer immediately, and what they answer is the
// question this game is actually about:
//
//     HOW MUCH OF THIS PLANE IS ANY USE TO THE BEAST YOU ARE RIDING?
//
// Not "how big is it" — the map shows that. How much of it can this particular
// locomotion REACH, in how many separate pieces, through how many places narrow
// enough that one thing standing in them stops you. A plane that is eighty per
// cent open to a flyer and nine per cent open to a siege train is the same
// plane, and a rider who can see both numbers is playing a different game from
// one who can only see the picture.
//
// The Zig does it over SIMD lanes with no allocation; the twin does it with a
// flood fill. Both are cheap enough at 11,264 cells that the reason to have the
// module is not speed — it is that two implementations that must agree is the
// only way anybody finds out when one of them is wrong.
// ---------------------------------------------------------------------------

/**
 * MEASURE THE UPLOADED PLANE for one way of getting about.
 *
 * Returns `{ passable, cohesion, regions, chokepoints, favoured, of }` where
 * `passable` is cells this mode may enter, `cohesion` is the percentage of
 * those that are in the LARGEST connected piece, and `chokepoints` is how many
 * of them are narrow enough that one thing standing there closes the way.
 *
 * `cohesion` is the number worth reading. A plane can be ninety per cent
 * passable and thirty per cent cohesive, and that is a plane in ten pieces
 * with a great deal of ground you can see and cannot get to.
 */
export function surveyFor(mode, key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.sv_load === 'function') {
    try {
      m.sv_load();
      const passable = m.sv_passable(mode | 0);
      if (passable >= 0) {
        return {
          of: 'zig',
          passable,
          cohesion: m.sv_cohesion(mode | 0),
          regions: m.sv_region_count(),
          largest: m.sv_largest_region(),
          chokepoints: m.sv_chokepoints(mode | 0),
          favoured: m.sv_favoured_mode(),
          roughness: m.sv_roughness(),
          wet: m.sv_wet(),
        };
      }
    } catch (_) { /* fall through to the twin */ }
  }
  return surveyTwin(mode);
}

/** The JS twin of the survey. A flood fill, and the same answers. */
export function surveyTwin(mode) {
  const out = {
    of: 'twin', passable: 0, cohesion: 0, regions: 0, largest: 0,
    chokepoints: 0, favoured: -1, roughness: 0, wet: 0,
  };
  if (!jsGrid) return out;
  const N = GRID_W * GRID_H;
  const row = PASSABILITY[mode | 0];
  const open = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (row[jsGrid.lith[i]]) { open[i] = 1; out.passable += 1; }
    if (jsGrid.wet[i]) out.wet += 1;
  }

  // Connected pieces, and the largest of them.
  const seen = new Uint8Array(N);
  const stack = [];
  for (let i = 0; i < N; i++) {
    if (!open[i] || seen[i]) continue;
    out.regions += 1;
    let size = 0;
    stack.length = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const c = stack.pop();
      size += 1;
      const cx = c % GRID_W, cy = (c / GRID_W) | 0;
      for (const d of DIRS) {
        const nx = cx + d.dx, ny = cy + d.dy;
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const ni = ny * GRID_W + nx;
        if (!open[ni] || seen[ni]) continue;
        seen[ni] = 1;
        stack.push(ni);
      }
    }
    if (size > out.largest) out.largest = size;
  }
  out.cohesion = out.passable ? Math.floor((out.largest * 100) / out.passable) : 0;

  // A CHOKEPOINT: open, with TWO OR THREE open neighbours.
  //
  // The bounds are `survey.zig`'s and the twin was written with `<= 2` on a
  // guess, which the parity harness caught immediately: fifty-four against
  // ten on the same plane. Both halves of the module's rule are better than
  // the guess and it is worth writing down why, because a number this easy to
  // get wrong will be got wrong again.
  //
  //   · ONE neighbour is a DEAD END, not a narrows. Nothing passes through
  //     it, so nothing can be stopped in it, and counting it inflates the
  //     figure with cul-de-sacs.
  //   · THREE still counts, because on an eight-way grid a one-tile passage
  //     with a corner in it gives its cells three neighbours, and a corner in
  //     a corridor is exactly as easy to hold as a straight bit of it.
  for (let i = 0; i < N; i++) {
    if (!open[i]) continue;
    const cx = i % GRID_W, cy = (i / GRID_W) | 0;
    let n = 0;
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      if (open[ny * GRID_W + nx]) n += 1;
    }
    if (n >= 2 && n <= 3) out.chokepoints += 1;
  }

  // Which mode this ground suits best: most passable, ties to the lower index
  // so `legs` wins a draw and the answer is not "buy a griffon" by default.
  let best = -1, bestN = -1;
  for (let m2 = 0; m2 < LOCOMOTION.length; m2++) {
    const r2 = PASSABILITY[m2];
    let n = 0;
    for (let i = 0; i < N; i++) if (r2[jsGrid.lith[i]]) n += 1;
    if (n > bestN) { bestN = n; best = m2; }
  }
  out.favoured = best;
  return out;
}

/**
 * WHAT THE SURVEY SAYS, in a sentence a rider can act on.
 *
 * Deliberately leads with cohesion rather than passability, because "you can
 * enter eighty per cent of this and reach a third of it" is the sentence that
 * changes what somebody does next.
 */
export function surveyLine(mount, key) {
  const mine = modeOfMount(mount);
  const r = surveyFor(mine, key);
  if (!r.passable) return 'nothing here will carry you at all';
  const pc = Math.floor((r.passable * 100) / (GRID_W * GRID_H));
  const bits = [`${pc}% of this plane is open to ${LOCOMOTION[mine].name}`];
  if (r.cohesion < 90) bits.push(`but only ${r.cohesion}% of that is one piece`);
  if (r.chokepoints > 0) bits.push(`${r.chokepoints} narrow places`);
  if (r.favoured >= 0 && r.favoured !== mine) {
    bits.push(`it favours ${LOCOMOTION[r.favoured].name}`);
  }
  return bits.join(' \u00b7 ');
}

/**
 * CAN THIS MODE GET FROM HERE TO THERE AT ALL — asked of `seams.zig`.
 *
 * Cheaper than a path when the answer is all you want, because it is a
 * bitset flood rather than a Dijkstra, and it is the question a lord asks
 * before ordering a march rather than while making one.
 */
export function connected(mode, ax, ay, bx, by, key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.sm_connected === 'function') {
    const c = m.sm_connected(mode | 0, ax | 0, ay | 0, bx | 0, by | 0);
    if (c >= 0) return c === 1;
  }
  return findPathTwin(mode | 0, ax | 0, ay | 0, bx | 0, by | 0) >= 0
      || (ax === bx && ay === by);
}

/** How many cells this mode can reach from a standing start. */
export function reachFrom(mode, x, y, key) {
  const m = zig();
  if (m && isLoaded(key) && typeof m.sm_reachable === 'function') {
    const n = m.sm_reachable(mode | 0, x | 0, y | 0);
    if (n >= 0) return n;
  }
  if (!jsGrid) return 0;
  const row = PASSABILITY[mode | 0];
  const N = GRID_W * GRID_H;
  const start = (y | 0) * GRID_W + (x | 0);
  if (start < 0 || start >= N || !row[jsGrid.lith[start]]) return 0;
  const seen = new Uint8Array(N);
  const stack = [start];
  seen[start] = 1;
  let n = 0;
  while (stack.length) {
    const c = stack.pop();
    n += 1;
    const cx = c % GRID_W, cy = (c / GRID_W) | 0;
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const ni = ny * GRID_W + nx;
      if (seen[ni] || !row[jsGrid.lith[ni]]) continue;
      seen[ni] = 1;
      stack.push(ni);
    }
  }
  return n;
}


export function selfCheck() {
  const out = [];

  // The wire format. Sixteen and eight, and the order is the ABI.
  if (LITH.length !== 16) out.push(`${LITH.length} lithologies, the module knows 16`);
  if (LOCOMOTION.length !== 8) out.push(`${LOCOMOTION.length} locomotions, the module knows 8`);
  if (LITH[0].id !== 'void' || LITH[5].id !== 'water' || LITH[9].id !== 'crag') {
    out.push('the lithology order has drifted from ground.zig');
  }
  if (DIRS.length !== 8) out.push('there must be exactly eight neighbours');
  if (DIRS.some((d) => d.dx === 0 && d.dy === 0)) out.push('a direction goes nowhere');

  // The table's REFUSALS are the interesting half, and each one is a rule
  // somebody could disagree with, so each is asserted rather than assumed.
  const refuse = (mode, lith, why) => {
    if (PASSABILITY[MODE[mode]][LITH_ID[lith]] !== 0) out.push(why);
  };
  refuse('siegeweight', 'bridge', 'a siege train crossed a bridge');
  refuse('siegeweight', 'marsh', 'a siege train crossed a marsh');
  refuse('siegeweight', 'thinice', 'a siege train crossed thin ice');
  refuse('legs', 'chasm', 'somebody walked over a hole');
  refuse('legs', 'water', 'somebody walked on water');
  refuse('legs', 'crag', 'somebody walked up a cliff');
  refuse('rimeshod', 'water', 'a rime-shod mount went into open water');
  refuse('burrowing', 'stone', 'a burrower dug through bedrock');
  refuse('hovering', 'crag', 'a hovering mount cleared a mountain');
  if (PASSABILITY[MODE.flying][LITH_ID.crag] === 0) out.push('a flyer could not clear a crag');
  if (PASSABILITY[MODE.phasing][LITH_ID.stone] === 0) out.push('a phasing mount could not phase');
  if (PASSABILITY[MODE.phasing][LITH_ID.chasm] !== 0) {
    out.push('a phasing mount crossed a hole — there is nothing there to phase INTO');
  }

  // A road is the cheapest ground there is, on legs.
  if (PASSABILITY[MODE.legs][LITH_ID.road] >= PASSABILITY[MODE.legs][LITH_ID.sward]) {
    out.push('a road is not faster than open turf');
  }

  // --- THE TWIN, on ground built here ------------------------------------
  const mk = (rows) => ({
    w: rows[0].length, h: rows.length,
    tiles: rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0))),
    decor: rows.map((r) => [...r].map((c) => (c === '~' ? { kind: 'water' }
      : c === 'x' ? { kind: 'chasm' } : c === '=' ? { kind: 'road' } : null))),
    lith: rows.map((r) => new Array(r.length).fill(null)),
  });

  // A straight run of turf: eight tiles apart, and the cost is what a step
  // costs times the distance.
  clearGround();
  uploadGround(mk([
    '.........',
    '.........',
    '.........',
  ]), 'test');
  const flat = pathCost(MODE.legs, 0, 1, 8, 1, 'test');
  if (flat !== 8 * 10) out.push(`eight tiles of turf cost ${flat}, not 80`);
  if (pathCost(MODE.legs, 0, 0, 0, 0, 'test') !== SAME_TILE) {
    out.push('a tile is not the same tile as itself');
  }
  if (pathCost(MODE.legs, 0, 0, 200, 0, 'test') !== OUT_OF_BOUNDS) {
    out.push('a goal off the grid was not out of bounds');
  }

  // The road really is taken, because it is cheaper.
  clearGround();
  uploadGround(mk([
    '.........',
    '=========',
    '.........',
  ]), 'road');
  const byRoad = pathCost(MODE.legs, 0, 1, 8, 1, 'road');
  if (byRoad !== 8 * 7) out.push(`the road cost ${byRoad}, not 56`);

  // THE ARGUMENT THE WHOLE MODULE EXISTS FOR: a wall of water that legs
  // cannot cross, and a flyer goes straight over it.
  clearGround();
  uploadGround(mk([
    '....~....',
    '....~....',
    '....~....',
  ]), 'wet');
  if (pathCost(MODE.legs, 0, 1, 8, 1, 'wet') !== UNREACHABLE) {
    out.push('legs crossed a river');
  }
  const flyer = pathCost(MODE.flying, 0, 1, 8, 1, 'wet');
  if (flyer < 0) out.push('a flyer could not cross a river');
  const swim = pathCost(MODE.aquatic, 0, 1, 8, 1, 'wet');
  if (swim < 0) out.push('an aquatic mount could not cross a river');
  if (swim <= flyer) out.push('swimming a plain was cheaper than flying it');

  // And the mount that cannot do it is TOLD what could.
  const mask = modesThatCan(0, 1, 8, 1, 'wet');
  if ((mask & (1 << MODE.legs)) !== 0) out.push('legs appear in the modes that can');
  if ((mask & (1 << MODE.flying)) === 0) out.push('flying is missing from the modes that can');
  const best = bestMode(0, 1, 8, 1, 'wet');
  if (best < 0 || (mask & (1 << best)) === 0) out.push('the best mode cannot make the crossing');

  // The road comes back as tiles, both ends included, and every tile is a
  // neighbour of the last.
  clearGround();
  uploadGround(mk(['.....', '.....', '.....']), 'walk');
  const tiles = pathTiles(MODE.legs, 0, 0, 4, 2, 'walk');
  if (!tiles.length) out.push('a path that succeeded returned no tiles');
  else {
    if (tiles[0].x !== 0 || tiles[0].y !== 0) out.push('the road does not start where asked');
    const end = tiles[tiles.length - 1];
    if (end.x !== 4 || end.y !== 2) out.push('the road does not end where asked');
    for (let i = 1; i < tiles.length; i++) {
      const dx = Math.abs(tiles[i].x - tiles[i - 1].x);
      const dy = Math.abs(tiles[i].y - tiles[i - 1].y);
      if (dx > 1 || dy > 1 || (dx === 0 && dy === 0)) {
        out.push('the road jumps'); break;
      }
    }
  }

  // A WALL IS A WALL. This is the assertion the first cut of `SEAM_ROCK`
  // failed silently: every seam mapped to ground legs could walk, so a wall
  // across the map was a corridor. Asked of every mode, so the mapping cannot
  // quietly become pretty again.
  clearGround();
  const walled = mk(['...#...', '...#...', '...#...']);
  uploadGround(walled, 'wall');
  for (const m2 of ['legs', 'aquatic', 'burrowing', 'rimeshod', 'hovering']) {
    if (pathCost(MODE[m2], 0, 1, 6, 1, 'wall') >= 0) {
      out.push(`a ${m2} mount walked through a wall`);
    }
  }
  // And the three that get past one, each in its own way.
  if (pathCost(MODE.flying, 0, 1, 6, 1, 'wall') < 0) out.push('a flyer could not clear a wall');
  if (pathCost(MODE.phasing, 0, 1, 6, 1, 'wall') < 0) out.push('a phasing mount could not phase a wall');
  if (pathCost(MODE.siegeweight, 0, 1, 6, 1, 'wall') < 0) {
    out.push('a siege train could not go through a wall');
  }
  // Through is dearer than over, or the flyer has no advantage worth having.
  if (pathCost(MODE.phasing, 0, 1, 6, 1, 'wall')
      <= pathCost(MODE.flying, 0, 1, 6, 1, 'wall')) {
    out.push('phasing through rock was no dearer than flying over it');
  }
  // A seamed wall is STILL a wall - the seam puzzle lives in seams.js and the
  // arcana spells, not here. See the note on SEAM_ROCK.
  clearGround();
  const seamed = mk(['...#...', '...#...', '...#...']);
  for (let y = 0; y < 3; y++) seamed.lith[y][3] = 'verdure';
  uploadGround(seamed, 'seam');
  if (pathCost(MODE.legs, 0, 1, 6, 1, 'seam') >= 0) {
    out.push('a seamed wall was walkable — SEAM_ROCK has gone pretty again');
  }

  // Mount reading: ask the FUNCTION, not the table.
  if (modeOfMount({ id: 'pegasus' }) !== MODE.flying) out.push('a pegasus is not flying');
  if (modeOfMount({ id: 'hippocampus' }) !== MODE.aquatic) out.push('a hippocampus is not aquatic');
  if (modeOfMount({ id: 'colossus' }) !== MODE.siegeweight) out.push('a colossus is not siege-weight');
  if (modeOfMount({ id: 'destrier' }) !== MODE.legs) out.push('a destrier is not on legs');
  if (modeOfMount(null) !== MODE.legs) out.push('no mount at all is not on legs');


  // --- THE SURVEY ---------------------------------------------------------
  // Ground in two pieces, and the numbers must say so. This is the assertion
  // that makes cohesion worth reading: a plane can be almost entirely
  // passable and almost entirely unreachable, and only one of those two
  // numbers tells you.
  clearGround();
  uploadGround(mk([
    '..#..',
    '..#..',
    '..#..',
  ]), 'split');
  const legs = surveyTwin(MODE.legs);
  if (legs.regions !== 2) out.push(`ground in two pieces surveyed as ${legs.regions}`);
  if (legs.cohesion >= 100) out.push('a split plane read as fully cohesive');
  if (legs.passable !== 5 * 3 - 3) out.push(`passable came to ${legs.passable}`);
  // A flyer does not care about the wall, so for it the plane IS one piece.
  const fly = surveyTwin(MODE.flying);
  if (fly.regions !== 1) out.push('a flyer saw the wall');
  if (fly.cohesion !== 100) out.push('a flyer found the plane in pieces');
  if (fly.passable <= legs.passable) out.push('a flyer had no more ground than legs');

  // Reachability from a standing start is bounded by the piece you are in.
  if (reachFrom(MODE.legs, 0, 0, 'split') !== 6) {
    out.push(`a walker on the near side reached ${reachFrom(MODE.legs, 0, 0, 'split')}, not 6`);
  }
  if (connected(MODE.legs, 0, 0, 4, 0, 'split')) out.push('legs crossed the split');
  if (!connected(MODE.flying, 0, 0, 4, 0, 'split')) out.push('a flyer could not cross');
  if (!connected(MODE.legs, 0, 0, 0, 0, 'split')) out.push('a tile is not connected to itself');

  // Chokepoints are found, and open ground has none.
  clearGround();
  uploadGround(mk(['.....', '.....', '.....']), 'open');
  const wide = surveyTwin(MODE.legs);
  if (wide.regions !== 1) out.push('open ground is not one piece');
  if (wide.cohesion !== 100) out.push('open ground is not cohesive');
  clearGround();
  // A REAL neck: one cell wide. The first fixture here was '..#../...../..#..',
  // which looks like a narrows and is not one - every open cell in it still
  // has five or six open neighbours diagonally. A chokepoint is a cell with
  // two ways out at most, and nothing less than a one-wide passage is that.
  uploadGround(mk(['##.##', '##.##', '##.##']), 'neck');
  if (surveyTwin(MODE.legs).chokepoints < 1) out.push('a neck has no chokepoint');

  // The line says something, and leads with the thing worth acting on.
  clearGround();
  uploadGround(mk(['..#..', '..#..', '..#..']), 'say');
  const said = surveyLine({ id: 'destrier' }, 'say');
  if (!/%/.test(said)) out.push('the survey line names no proportion');
  if (!/one piece/.test(said)) out.push('the survey line does not warn about a split plane');
  clearGround();
  return out;
}

/**
 * v11.19 — Geothermal Overlay Integration.
 * Connects polyasset GEO1 thermal matrix maps to planar elevation and volcanic terrain.
 */
export function decodeThermalOverlay(geoBuf) {
  if (typeof globalThis.decodeGEO === 'function') return globalThis.decodeGEO(geoBuf);
  if (typeof window !== 'undefined' && typeof window.decodeGEO === 'function') return window.decodeGEO(geoBuf);
  const b = geoBuf instanceof Uint8Array ? geoBuf : new Uint8Array(geoBuf);
  if (b.length >= 11 && b[0] === 0x47 && b[1] === 0x45 && b[2] === 0x4F && b[3] === 0x31) {
    const w = (b[5] << 8) | b[6];
    const h = (b[7] << 8) | b[8];
    const cell = b[9];
    const heat = b.subarray(11, 11 + w * h);
    return { width: w, height: h, cell, flags: b[10], heat };
  }
  return null;
}

export function renderThermalField(geoData) {
  if (typeof globalThis.geoToImage === 'function') return globalThis.geoToImage(geoData);
  if (typeof window !== 'undefined' && typeof window.geoToImage === 'function') return window.geoToImage(geoData);
  if (!geoData || !geoData.heat) return null;
  const w = geoData.width, h = geoData.height, heat = geoData.heat;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = heat[i];
    let r, g, b;
    if (v < 48) { r = 140; g = 200; b = 230; }
    else if (v > 200) { r = 232; g = 194; b = 104; }
    else if (v > 150) { r = 255; g = 138; b = 60; }
    else { r = 26 + (v >> 2); g = 36; b = 48; }
    const o = i * 4;
    rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
  }
  return { width: w, height: h, rgba };
}

export function geothermalAt(thermalField, x, y) {
  if (!thermalField || !thermalField.heat) return 0;
  const gx = Math.max(0, Math.min(thermalField.width - 1, x | 0));
  const gy = Math.max(0, Math.min(thermalField.height - 1, y | 0));
  return thermalField.heat[gy * thermalField.width + gx] | 0;
}

export default {
  uploadGround, pathCost, pathTiles, bestMode, modesThatCan, selfCheck,
  decodeThermalOverlay, renderThermalField, geothermalAt,
};

