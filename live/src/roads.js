// ============================================================================
// ROADS — worn in by use, built by coin, forgotten by neglect. v5.49.
//
// ── THE DECISION, AND WHAT WAS ALREADY WRITTEN ────────────────────────────
// The standing choice was BOTH: traffic wears a track, and coin turns a track
// into a road. `zig/roads.zig` has carried all 28 exports of exactly that
// since it was written, and it was the last Zig family still dark for its
// original reason — "wants a road network the JS side does not model at all."
//
// It turns out the JS side did not need to model one. The module already does:
//
//   `rd_wear(mode, x, y)`        traffic marks the ground it crossed
//   `rd_wear_line(mode, ...)`    and a whole march marks its whole route
//   `rd_wear_multiplier(mode)`   a siege train wears ground faster than a
//                                flyer, which leaves no trace at all
//   `rd_worn_into(lith)`         what a worn tile BECOMES — the track is not a
//                                flag, the ground actually changes
//   `rd_decay(amount)`           and it goes back if nobody uses it
//   `rd_network_*`               and the tracks that join up are a network,
//                                which is what makes a road system a system
//
// ── WHY THIS IS THE RIGHT MODEL ───────────────────────────────────────────
// A placed road is a decoration a designer chose. A worn road is a RECORD of
// what the world did — where armies actually went, which border is busy, which
// crossing everybody uses. `crossingDays` has read a `b.road` flag since v5.45
// that nothing ever set; the wear is what sets it now, so a well-travelled
// border genuinely becomes cheaper because it has been travelled.
//
// And the asymmetry is the good part: a flyer leaves no trace, so an army of
// griffons crosses a continent and the map forgets it was there, while a siege
// train paves its own way and tells everybody exactly where it went.
// ============================================================================

import { pickModule } from './polyglot.js';
import { GRID_W, GRID_H, MODE, LITH, LITH_ID } from './terrain.js';

function zig() {
  const m = pickModule('zig', 'zig_module');
  return m && typeof m.rd_wear === 'function' ? m : null;
}

/** Which side is keeping the roads. */
export function backend() { return zig() ? 'zig' : 'twin'; }

// ---------------------------------------------------------------------------
// THE TWIN. Kept always, so the roads exist whether or not the module does.
// ---------------------------------------------------------------------------

let wear = null;                   // Uint16Array over the grid
let formed = 0;

function grid() {
  if (!wear) wear = new Uint16Array(GRID_W * GRID_H);
  return wear;
}

/**
 * HOW FAST EACH WAY OF MOVING WEARS THE GROUND.
 *
 * Twinned from `rd_wear_multiplier`. A flyer is ZERO and that is the whole
 * point — it is the one locomotion that crosses a continent and leaves the map
 * not knowing it was there.
 */
export const WEAR_BY_MODE = {
  [MODE.legs]: 10,
  [MODE.flying]: 0,
  [MODE.aquatic]: 2,
  [MODE.burrowing]: 4,
  [MODE.phasing]: 1,
  [MODE.rimeshod]: 8,
  [MODE.hovering]: 0,
  [MODE.siegeweight]: 26,
};

/** The wear at which a track becomes a road. */
export const THRESHOLD = 120;

/** What a worn tile turns into. Only ground that CAN take a road does. */
export const WORN_INTO = {
  [LITH_ID.sward]: LITH_ID.road,
  [LITH_ID.soil]: LITH_ID.road,
  [LITH_ID.scree]: LITH_ID.road,
  [LITH_ID.ash]: LITH_ID.road,
  [LITH_ID.salt]: LITH_ID.road,
  [LITH_ID.stone]: LITH_ID.road,
};

/** Can this ground take a track at all? Rock and water cannot. */
export function canWear(lith) {
  return WORN_INTO[lith | 0] !== undefined;
}

/** What it becomes, or the lithology unchanged. */
export function wornInto(lith) {
  const m = zig();
  if (m) {
    const n = m.rd_worn_into(lith | 0);
    if (n >= 0) return n;
  }
  const into = WORN_INTO[lith | 0];
  return into === undefined ? (lith | 0) : into;
}

export function wearMultiplier(mode) {
  const m = zig();
  if (m) {
    const n = m.rd_wear_multiplier(mode | 0);
    if (n >= 0) return n;
  }
  const w = WEAR_BY_MODE[mode | 0];
  return w === undefined ? 10 : w;
}

export function threshold() {
  const m = zig();
  if (m) {
    const n = m.rd_threshold();
    if (n > 0) return n;
  }
  return THRESHOLD;
}

/** Somebody crossed this tile. Returns the wear now on it. */
export function markWear(mode, x, y) {
  const m = zig();
  if (m) {
    const n = m.rd_wear(mode | 0, x | 0, y | 0);
    if (n >= 0) return n;
  }
  if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return 0;
  const g = grid();
  const i = (y | 0) * GRID_W + (x | 0);
  const before = g[i];
  const add = wearMultiplier(mode);
  g[i] = Math.min(65535, before + add);
  if (before < threshold() && g[i] >= threshold()) formed += 1;
  return g[i];
}

/** A whole march marks its whole route. Returns tiles marked. */
export function markRoute(mode, tiles) {
  let n = 0;
  for (const t of tiles || []) {
    if (!t) continue;
    markWear(mode, t.x, t.y);
    n += 1;
  }
  return n;
}

/**
 * A SEASON OF NEGLECT. Everything fades by `amount`.
 *
 * Roads decay, and they must, or the map becomes a solid sheet of highway
 * after enough turns and the record stops meaning anything. A track that
 * nobody has used for a year is a line in the grass.
 */
export function decay(amount) {
  const m = zig();
  if (m) {
    const n = m.rd_decay(Math.max(0, amount | 0));
    if (n >= 0) return n;
  }
  const g = grid();
  const t = threshold();
  let lost = 0;
  for (let i = 0; i < g.length; i++) {
    if (!g[i]) continue;
    const before = g[i];
    g[i] = Math.max(0, before - Math.max(0, amount | 0));
    if (before >= t && g[i] < t) { lost += 1; formed = Math.max(0, formed - 1); }
  }
  return lost;
}

/** How many tiles are worn enough to be a road. */
export function roadCount() {
  const m = zig();
  if (m) {
    const n = m.rd_roads();
    if (n >= 0) return n;
  }
  const g = grid();
  const t = threshold();
  let n = 0;
  for (let i = 0; i < g.length; i++) if (g[i] >= t) n += 1;
  return n;
}

/** How many carry any trace at all. */
export function wornCount() {
  const m = zig();
  if (m) {
    const n = m.rd_worn();
    if (n >= 0) return n;
  }
  const g = grid();
  let n = 0;
  for (let i = 0; i < g.length; i++) if (g[i] > 0) n += 1;
  return n;
}

/** The wear on one tile. */
export function wearAt(x, y) {
  if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return 0;
  const m = zig();
  if (m && typeof m.rd_census_wear === 'function') {
    // The module keeps its own grid; ask it the way it can be asked.
    const before = m.rd_wear(MODE.flying, x | 0, y | 0);   // a flyer adds nothing
    if (before >= 0) return before;
  }
  return grid()[(y | 0) * GRID_W + (x | 0)];
}

/** Is this tile a road? */
export function isRoad(x, y) {
  return wearAt(x, y) >= threshold();
}

/** The busiest tile on the map, and how busy. */
export function busiest() {
  const m = zig();
  if (m) {
    const w = m.rd_busiest_wear();
    if (w >= 0) return { x: m.rd_busiest_x(), y: m.rd_busiest_y(), wear: w };
  }
  const g = grid();
  let best = -1, at = 0;
  for (let i = 0; i < g.length; i++) if (g[i] > best) { best = g[i]; at = i; }
  return { x: at % GRID_W, y: (at / GRID_W) | 0, wear: Math.max(0, best) };
}

/** How many separate road networks there are. */
export function networkCount() {
  const m = zig();
  if (m) {
    const n = m.rd_network_count();
    if (n >= 0) return n;
  }
  return networksTwin().length;
}

/** The biggest one, in tiles. */
export function largestNetwork() {
  const m = zig();
  if (m) {
    const n = m.rd_largest_network();
    if (n >= 0) return n;
  }
  const nets = networksTwin();
  return nets.length ? Math.max(...nets) : 0;
}

/** Are these two tiles on the same road network? */
export function joined(ax, ay, bx, by) {
  const m = zig();
  if (m) {
    const n = m.rd_joined(ax | 0, ay | 0, bx | 0, by | 0);
    if (n >= 0) return n === 1;
  }
  if (!isRoad(ax, ay) || !isRoad(bx, by)) return false;
  const seen = new Set();
  const stack = [(ay | 0) * GRID_W + (ax | 0)];
  const goal = (by | 0) * GRID_W + (bx | 0);
  const t = threshold();
  const g = grid();
  while (stack.length) {
    const i = stack.pop();
    if (i === goal) return true;
    if (seen.has(i)) continue;
    seen.add(i);
    const cx = i % GRID_W, cy = (i / GRID_W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const ni = ny * GRID_W + nx;
      if (g[ni] >= t && !seen.has(ni)) stack.push(ni);
    }
  }
  return false;
}

function networksTwin() {
  const g = grid();
  const t = threshold();
  const seen = new Uint8Array(g.length);
  const out = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] < t || seen[i]) continue;
    let n = 0;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const c = stack.pop();
      n += 1;
      const cx = c % GRID_W, cy = (c / GRID_W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const ni = ny * GRID_W + nx;
        if (g[ni] >= t && !seen[ni]) { seen[ni] = 1; stack.push(ni); }
      }
    }
    out.push(n);
  }
  return out;
}

/** Start again. A new plane has new ground. */
export function clearRoads() {
  const m = zig();
  if (m) m.rd_clear();
  wear = null;
  formed = 0;
}

/** How many roads have EVER formed here. */
export function roadsFormed() {
  const m = zig();
  if (m) {
    const n = m.rd_roads_formed();
    if (n >= 0) return n;
  }
  return formed;
}

/** One line for the HUD. */
export function roadLine() {
  const r = roadCount();
  if (!r) {
    const w = wornCount();
    return w ? `${w} tiles show traffic; nothing is a road yet` : '';
  }
  const nets = networkCount();
  return `${r} tiles of road in ${nets} network${nets === 1 ? '' : 's'}`
       + (nets > 1 ? ` — the largest is ${largestNetwork()}` : '');
}

export function selfCheck() {
  const out = [];
  clearRoads();

  // A FLYER LEAVES NO TRACE. The asymmetry the whole model turns on.
  if (wearMultiplier(MODE.flying) !== 0) out.push('a flyer wore the ground');
  if (wearMultiplier(MODE.hovering) !== 0) out.push('a hovering mount wore the ground');
  if (wearMultiplier(MODE.siegeweight) <= wearMultiplier(MODE.legs)) {
    out.push('a siege train wears no faster than a pair of boots');
  }
  if (wearMultiplier(MODE.legs) <= 0) out.push('walking wears nothing');

  // Ground that cannot take a road does not take one.
  if (canWear(LITH_ID.water)) out.push('a road was worn across open water');
  if (canWear(LITH_ID.chasm)) out.push('a road was worn across a hole');
  if (canWear(LITH_ID.crag)) out.push('a road was worn up a cliff');
  if (!canWear(LITH_ID.sward)) out.push('turf cannot take a track');
  if (wornInto(LITH_ID.sward) !== LITH_ID.road) out.push('worn turf does not become road');
  if (wornInto(LITH_ID.water) !== LITH_ID.water) out.push('water changed into something');

  // WEAR ACCUMULATES, AND A ROAD FORMS. The core loop.
  clearRoads();
  if (wearAt(5, 5) !== 0) out.push('fresh ground already shows traffic');
  let last = 0;
  for (let i = 0; i < 20; i++) {
    const now = markWear(MODE.legs, 5, 5);
    if (now < last) out.push('wear went down as it was walked on');
    last = now;
  }
  if (!isRoad(5, 5)) out.push(`twenty passages left ${wearAt(5, 5)} wear and no road`);
  if (roadCount() !== 1) out.push(`${roadCount()} roads from one worn tile`);
  if (roadsFormed() < 1) out.push('a road formed and was not counted');

  // A FLYER OVER THE SAME TILE CHANGES NOTHING.
  clearRoads();
  for (let i = 0; i < 100; i++) markWear(MODE.flying, 7, 7);
  if (wearAt(7, 7) !== 0) out.push('a hundred flights wore a track');
  if (roadCount() !== 0) out.push('a flyer built a road');

  // A SIEGE TRAIN PAVES ITS OWN WAY, and faster.
  clearRoads();
  let sieges = 0;
  while (!isRoad(9, 9) && sieges < 100) { markWear(MODE.siegeweight, 9, 9); sieges += 1; }
  clearRoads();
  let walks = 0;
  while (!isRoad(9, 9) && walks < 100) { markWear(MODE.legs, 9, 9); walks += 1; }
  if (sieges >= walks) out.push(`a siege train took ${sieges} passes and boots took ${walks}`);

  // AND IT DECAYS, or the map becomes one sheet of highway.
  clearRoads();
  for (let i = 0; i < 20; i++) markWear(MODE.legs, 3, 3);
  if (!isRoad(3, 3)) out.push('the fixture did not make a road to decay');
  decay(1000);
  if (isRoad(3, 3)) out.push('a road survived a year of total neglect');
  if (wearAt(3, 3) !== 0) out.push('decay left wear behind');
  if (roadCount() !== 0) out.push('a decayed road is still counted');
  // And decay never goes below nothing.
  decay(1000);
  if (wearAt(3, 3) !== 0) out.push('decay went negative');

  // A ROUTE MARKS ITS WHOLE LENGTH.
  clearRoads();
  const route = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }];
  if (markRoute(MODE.legs, route) !== 3) out.push('a route of three marked a different number');
  if (wornCount() !== 3) out.push(`${wornCount()} tiles worn by a route of three`);
  if (markRoute(MODE.legs, null) !== 0) out.push('an empty route marked something');

  // NETWORKS: touching roads are one, separated roads are two.
  clearRoads();
  for (const x of [1, 2, 3]) for (let i = 0; i < 20; i++) markWear(MODE.legs, x, 4);
  for (const x of [40, 41]) for (let i = 0; i < 20; i++) markWear(MODE.legs, x, 4);
  if (networkCount() !== 2) out.push(`${networkCount()} networks from two separate roads`);
  if (largestNetwork() !== 3) out.push(`the largest network is ${largestNetwork()}, not 3`);
  if (!joined(1, 4, 3, 4)) out.push('two tiles of one road are not joined');
  if (joined(1, 4, 40, 4)) out.push('two separate roads are joined');
  if (joined(1, 4, 60, 60)) out.push('a road is joined to bare ground');

  // The busiest tile is found, and it is the one walked on most.
  clearRoads();
  for (let i = 0; i < 5; i++) markWear(MODE.legs, 2, 2);
  for (let i = 0; i < 30; i++) markWear(MODE.legs, 8, 8);
  const b = busiest();
  if (b.x !== 8 || b.y !== 8) out.push(`the busiest tile is ${b.x},${b.y} rather than 8,8`);
  if (b.wear < 300) out.push(`the busiest tile shows ${b.wear} wear from thirty passes`);

  // The line says something true at each stage.
  clearRoads();
  if (roadLine() !== '') out.push('untouched ground reported roads');
  markWear(MODE.legs, 1, 1);
  if (!/traffic/.test(roadLine())) out.push('a worn tile is not reported as traffic');
  for (let i = 0; i < 20; i++) markWear(MODE.legs, 1, 1);
  if (!/road/.test(roadLine())) out.push('a formed road is not reported');

  clearRoads();
  return out;
}

export default { markWear, markRoute, decay, isRoad, roadLine, selfCheck };
