// Procedural plane generation using rot.js. Each plane is unique per seed,
// giving deep replayability across the multiverse.
import * as ROT from 'rot-js';
import { stampVault } from './vaults.js';

// v1.40: the world is much larger. 80x56 -> 128x88 is 2.57x the ground, which
// is the single biggest thing that can be done for a momentum game: a charge
// needs room to become a charge, and the old maps were starting to feel like
// corridors once mounts reached speed 9.
import { shapeFor, applyShape, joinPockets } from './shapes.js';
import { carveGate } from './seams.js';
import { FAR_ARCANA, FAR_LITH, FAR_LITH_KEYS } from './farther.js'; // V1181_FARTHER

export const MAP_W = 128;
export const MAP_H = 88;

// tiles: 0 = rideable floor, 1 = obstacle/wall
export function generatePlane(planeDef, seed, depth = 1) {
  ROT.RNG.setSeed(seed);
  // Do NOT call rot.js Cellular.connect. On 128×88 it loops
  // `while (Object.keys(notConnected))` with a full closest-point
  // scan each leftover pocket. That is the v3.24 60% writ-bar stall
  // ("the first plane is surveyed"). Five create passes, dump the
  // fifth, then joinPockets — one flood, bounded corridors.
  const cell = new ROT.Map.Cellular(MAP_W, MAP_H);
  cell.randomize(0.45); // lower = more open riding space; bigger maps can afford it
  const tiles = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(1));
  for (let i = 0; i < 4; i++) cell.create();
  cell.create((x, y, v) => {
    if (x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1) {
      tiles[y][x] = 1;
      return;
    }
    tiles[y][x] = v ? 0 : 1;
  });
  joinPockets(tiles, MAP_W, MAP_H);

  // v2.24 — THE SILHOUETTE. The cave generator above has always produced the
  // same rectangle; this carves the plane's actual OUTLINE into it and then
  // guarantees the result is still one connected piece. Additive: the caves
  // are unchanged, they simply now happen inside a shape.
  const shape = shapeFor(seed, depth - 1);
  const floors = applyShape(tiles, shape, MAP_W, MAP_H, () => ROT.RNG.getUniform());

  // Decorative per-tile glyph indices (chosen once for stability).
  const decor = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++)
      decor[y][x] = Math.floor(ROT.RNG.getUniform() * 5);

  // SECRET WALLS: a scattering of breakable blocks hiding easter-egg powerups.
  // A wall qualifies only if it borders open floor on at least one side (so a
  // charging rider can actually reach and shatter it). Not on the map border.
  const secret = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(false));
  const secretCells = [];
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 2; y < MAP_H - 2; y++) {
    for (let x = 2; x < MAP_W - 2; x++) {
      if (tiles[y][x] !== 1) continue;                 // must be a wall
      let bordersFloor = false;
      for (const [dxn, dyn] of NB) {
        if (tiles[y + dyn] && tiles[y + dyn][x + dxn] === 0) { bordersFloor = true; break; }
      }
      if (!bordersFloor) continue;
      // ~4% of eligible walls hide a secret — sprinkled, not everywhere.
      if (ROT.RNG.getUniform() < 0.04) {
        secret[y][x] = true;
        secretCells.push([x, y]);
      }
    }
  }

  const extra = stampVault(tiles, floors, seed, depth);

  // ── SEAMS: guaranteed passage out of every orphaned pocket ──────────────
  // The cave join guarantees a connected cave — but `stampVault()` runs
  // AFTER it and stamps walls, so a vault can seal a pocket off and nothing
  // was re-checking. A rider who spawned in one had no way through.
  //
  // Rather than silently carving (which would waste the situation), every
  // wall that separates a pocket from the main region is given a LITHOLOGY,
  // and the arcana triangle decides which spell breaks it. Being walled in
  // becomes a puzzle with a known answer instead of a dead run.
  const lith = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(null));
  const lithKeys = (planeDef && FAR_ARCANA[planeDef.arcana]) ? FAR_LITH_KEYS : LITH_KEYS; // V1181_FARTHER
  const repairs = markSeams(tiles, lith, seed, lithKeys);          // safety net
  const taken = new Set(repairs.map(([x, y]) => y * MAP_W + x));
  const membranes = markMembranes(tiles, lith, depth, taken, lithKeys);  // the feature
  const seams = repairs.concat(membranes);

  return {
    shape,
    tiles, floors, decor, secret, secretCells, lith, seams, w: MAP_W, h: MAP_H,
    vault: extra.vault || null,
    inscription: extra.inscription || null,
  };
}

/**
 * v4.00 — THE TUNNELS BETWEEN SECTIONS OF A PLANE.
 *
 * The same pass `overworld.js` runs on the March, on rock instead of terrain.
 * A plane level is a cave inside a SILHOUETTE, and `applyShape` deliberately
 * seals the border — so before this there was no way off the side of a plane
 * at all, in any direction, and every section of every plane was an island
 * reachable only by stairs and portals.
 *
 * *"we still aren't able to travel between sections of the individual planes'
 * overworlds."* Quite so: there was nothing to travel through.
 *
 * A plane tunnel is narrower than a March road — one tile, with the corners
 * knocked off — because a cave passage should read as a passage and not as a
 * hole somebody punched in the level. The offsets come from `seams.js` and are
 * therefore the same offsets the section on the far side will carve to,
 * without either level ever loading the other.
 */
export function carvePlaneGates(world, gates) {
  if (!world || !gates) return world;
  const { tiles } = world;
  const w = world.w || MAP_W, h = world.h || MAP_H;
  const passable = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h && tiles[y][x] === 0;
  const open = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    tiles[y][x] = 0;
    if (world.lith && world.lith[y]) world.lith[y][x] = null;   // no plug in a road
  };
  world.gates = gates;
  world.gateEnds = { left: [], right: [], up: [], down: [] };

  for (const dir of ['left', 'right', 'up', 'down']) {
    const vertical = (dir === 'left' || dir === 'right');
    for (const at of gates[dir] || []) {
      const end = carveGate(dir, at, w, h, open, passable,
                            Math.floor((vertical ? w : h) * 0.7));
      // Knock the corners off the mouth so a rider can turn into it.
      for (const off of [-1, 1]) {
        const lane = at + off;
        if (lane < 1 || lane >= (vertical ? h : w) - 1) continue;
        if (vertical) open(dir === 'left' ? 1 : w - 2, lane);
        else open(lane, dir === 'up' ? 1 : h - 2);
      }
      world.gateEnds[dir].push({ at, x: end.x, y: end.y });
    }
  }

  // AND EVERY MOUTH MUST BE REACHABLE FROM THE CAVE. Flood from the largest
  // open area; anything the flood misses gets dug straight to it.
  const seen = new Set();
  const key = (x, y) => y * w + x;
  let start = null;
  for (const [fx, fy] of world.floors || []) {
    if (passable(fx, fy)) { start = [fx, fy]; break; }
  }
  if (start) {
    const q = [start];
    seen.add(key(start[0], start[1]));
    while (q.length) {
      const [cx, cy] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (!passable(nx, ny) || seen.has(key(nx, ny))) continue;
        seen.add(key(nx, ny));
        q.push([nx, ny]);
      }
    }
    for (const dir of ['left', 'right', 'up', 'down']) {
      for (const g of world.gateEnds[dir]) {
        if (seen.has(key(g.x, g.y))) continue;
        let x = g.x, y = g.y, guard = 0;
        while ((x !== start[0] || y !== start[1]) && guard++ < w + h) {
          open(x, y);
          if (x !== start[0]) x += Math.sign(start[0] - x);
          else if (y !== start[1]) y += Math.sign(start[1] - y);
        }
        open(x, y);
      }
    }
  }
  // The floor list is read by everything that places things, so it has to
  // learn about the new ground or a tunnel is somewhere nothing can stand.
  if (world.floors) {
    const known = new Set(world.floors.map(([x, y]) => key(x, y)));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (tiles[y][x] === 0 && !known.has(key(x, y))) world.floors.push([x, y]);
      }
    }
  }
  return world;
}

// The five lithologies are the five arcana. A wall is broken by the arcana
// that BEATS it (data.js ARCANA.beats), so the rule a player already knows
// for combat is the same rule that opens the ground:
//
//   ember   burns  → verdure   (thicket, bramble, root-choke)
//   verdure cracks → rime      (ice plug, hoarfrost seal)
//   rime    quenches → ember   (slag, cooled magma, cinder-crust)
//   umbra   swallows → aether  (brass lattice, sun-glass)
//   aether  burns away → umbra (void-knot, shadowstone)
export const LITHOLOGY = {
  verdure: { name: 'bramble', by: 'ember',   glyph: '♣', color: '#6f9e57' },
  rime:    { name: 'ice plug', by: 'verdure', glyph: '❄', color: '#8fc8ea' },
  ember:   { name: 'slag',    by: 'rime',    glyph: '▲', color: '#c9682f' },
  aether:  { name: 'brass lattice', by: 'umbra', glyph: '╬', color: '#c8a94a' },
  umbra:   { name: 'void-knot', by: 'aether', glyph: '☾', color: '#8d78b8' },
};
const LITH_KEYS = ['verdure', 'rime', 'ember', 'aether', 'umbra'];
Object.assign(LITHOLOGY, FAR_LITH); // V1181_FARTHER

/** Flood-fill floor from a seed cell. */
function region(tiles, sx, sy, seen) {
  const out = [];
  const stack = [[sx, sy]];
  seen[sy][sx] = true;
  while (stack.length) {
    const [x, y] = stack.pop();
    out.push([x, y]);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      if (seen[ny][nx] || tiles[ny][nx] !== 0) continue;
      seen[ny][nx] = true;
      stack.push([nx, ny]);
    }
  }
  return out;
}

/**
 * MEMBRANES — thin walls between two open areas, marked breakable.
 *
 * Measured over 120 seeds, the cave generator is already fully connected
 * (0 orphaned pockets), so seams are NOT a repair for a broken map — they
 * are a design feature: a shortcut you can take if you are carrying the
 * right arcana, and a wall if you are not. That is the second, utility
 * sense of the spell list.
 *
 * A membrane qualifies only when it is 1–2 tiles thick with real floor on
 * BOTH sides, so opening one always changes the route rather than exposing
 * a pocket of nothing.
 */
function markMembranes(tiles, lith, depth, taken, lithKeys) { // V1181_FARTHER
  const out = [];
  const want = 6 + Math.min(10, depth * 2);   // deeper planes, more of them
  const cand = [];
  for (let y = 2; y < MAP_H - 2; y++) {
    for (let x = 2; x < MAP_W - 2; x++) {
      if (tiles[y][x] !== 1 || taken.has(y * MAP_W + x)) continue;
      // horizontal membrane: floor left and right within 2
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        for (const thick of [1, 2]) {
          const ax = x - dx, ay = y - dy;
          const bx = x + dx * thick, by = y + dy * thick;
          if (tiles[ay][ax] !== 0 || tiles[by][bx] !== 0) continue;
          let solid = true;
          for (let k = 0; k < thick; k++) {
            if (tiles[y + dy * k][x + dx * k] !== 1) { solid = false; break; }
          }
          if (!solid) continue;
          cand.push({ x, y, dx, dy, thick });
          break;
        }
      }
    }
  }
  // Spread them out — a cluster of membranes is just a soft wall.
  const chosen = [];
  for (let guard = 0; guard < 4000 && chosen.length < want && cand.length; guard++) {
    const c = cand[Math.floor(ROT.RNG.getUniform() * cand.length)];
    if (chosen.some((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 12)) continue;
    chosen.push(c);
  }
  for (const c of chosen) {
    const keys = lithKeys || LITH_KEYS;
    const kind = keys[Math.floor(ROT.RNG.getUniform() * keys.length)];
    for (let k = 0; k < c.thick; k++) {
      const wx = c.x + c.dx * k, wy = c.y + c.dy * k;
      if (taken.has(wy * MAP_W + wx)) continue;
      lith[wy][wx] = kind;
      taken.add(wy * MAP_W + wx);
      out.push([wx, wy, kind]);
    }
  }
  return out;
}

/**
 * Find every floor pocket that is cut off from the main region and give the
 * walls between them a breakable lithology. Returns the seam cells.
 */
function markSeams(tiles, lith, seed, lithKeys) { // V1181_FARTHER
  const seen = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(false));
  const regions = [];
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (tiles[y][x] === 0 && !seen[y][x]) regions.push(region(tiles, x, y, seen));
    }
  }
  if (regions.length <= 1) return [];

  regions.sort((a, b) => b.length - a.length);
  const main = new Set(regions[0].map(([x, y]) => y * MAP_W + x));
  const seams = [];

  // For each pocket, breach the THINNEST wall between it and the main
  // region — a one-tile seam a charge can actually answer, not a quarry.
  for (let i = 1; i < regions.length; i++) {
    const pocket = regions[i];
    if (pocket.length < 3) continue;          // a 1-2 tile nook is scenery
    let best = null;
    for (const [x, y] of pocket) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // walk outward through wall until we re-enter floor
        let d = 1;
        while (d <= 4) {
          const wx = x + dx * d, wy = y + dy * d;
          if (wx <= 0 || wy <= 0 || wx >= MAP_W - 1 || wy >= MAP_H - 1) break;
          if (tiles[wy][wx] === 0) {
            if (main.has(wy * MAP_W + wx) && (!best || d < best.d)) {
              best = { x, y, dx, dy, d };
            }
            break;
          }
          d++;
        }
      }
    }
    if (!best) continue;
    // One lithology per pocket, so the answer is legible once you learn it.
    const keys = lithKeys || LITH_KEYS;
    const kind = keys[Math.floor(ROT.RNG.getUniform() * keys.length)];
    for (let k = 1; k < best.d; k++) {
      const wx = best.x + best.dx * k, wy = best.y + best.dy * k;
      lith[wy][wx] = kind;
      seams.push([wx, wy, kind]);
    }
  }
  return seams;
}

// Distance-sorted helper to place things far apart.
/**
 * Squared distance between two places.
 *
 * v5.52 — IT TAKES EITHER SHAPE NOW, and that is a bug fix rather than a
 * convenience.
 *
 * This function read `a[0]` and `a[1]`, because every caller in `world.js`
 * hands it a `[x, y]` pair out of the generator. Five callers in `game.js`
 * hand it ENTITIES — `{x, y, ...}` — and on an entity `a[0]` is `undefined`,
 * so the whole thing returned NaN. Nothing threw. `NaN < best` is simply
 * `false`, forever, so:
 *
 *   - a companion's nearest-enemy search compared NaN against its running
 *     best on every candidate, kept `null`, and CHOSE NO TARGET. Companions
 *     have never attacked anything in this game. `companionAbility`, the
 *     guard/skirmish behaviours, every combat role in `companions.js` — all of
 *     it is downstream of a target that was always null.
 *   - and the enemy's "hunt the nearer of rider and companion" compared NaN
 *     with NaN, took the false branch, and hunted the rider every single time.
 *     Enemies have never gone for a retainer either.
 *
 * So both directions of the fight between a foe and a follower were dead, and
 * the reason `advance.js` could never count a retainer's fights is that there
 * were none to count.
 *
 * Accepting both shapes is the right repair rather than editing five call
 * sites, because the failure mode is silent: a sixth caller written next year
 * would fail exactly the same way and nothing would say so. A helper that
 * quietly returns NaN is worse than one that is generous about its arguments.
 */
export function dist2(a, b) {
  if (!a || !b) return Infinity;
  const ax = a[0] !== undefined ? a[0] : a.x;
  const ay = a[1] !== undefined ? a[1] : a.y;
  const bx = b[0] !== undefined ? b[0] : b.x;
  const by = b[1] !== undefined ? b[1] : b.y;
  const dx = ax - bx, dy = ay - by;
  const d = dx * dx + dy * dy;
  // A place that is not a place is infinitely far away, never nearest. The one
  // thing this must never do again is hand back a number that loses every
  // comparison it is put into.
  return Number.isFinite(d) ? d : Infinity;
}
