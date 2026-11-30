// ============================================================================
// THE BATTLEGROUND — the great field stands on the ground you were just
// riding over. v7.08.
//
// ── THE DEFECT THIS FIXES ─────────────────────────────────────────────────
// `battlefield.js` grew its own value noise, and that was the right first
// move for a renderer: it gave the perspective something to be perspective
// OF. But it meant the battlefield was a place that existed nowhere. You
// walked round a fold in the ground, found four thousand men in it, looked at
// the fight — and the fight was happening on invented turf that had nothing
// to do with the corridor you were standing in.
//
// The plane already IS a terrain map. `world.tiles` is floor and rock at
// 128x88; the Reach is `march.terrain` at 78x46 with plains, wood, hills,
// mire, sand, peaks, road and water in it. Both are exactly the thing a
// battlefield wants. So the battle now stands on the REAL LOCAL MAP, sampled
// around the coordinates where the decision to fight was taken:
//
//   · on a plane — rock reads as high ground and open floor as the killing
//     ground, so the two lines form up in the room you found them in and the
//     walls of it are the ridges on the skyline;
//   · on the Reach — every terrain kind maps to its own height, wetness and
//     cover, so a battle fought in the hills is uphill, a battle at a ford is
//     fought across water, and a wood is a wood.
//
// ── AND IT IS STILL SMOOTH ────────────────────────────────────────────────
// A tile grid sampled raw gives a staircase. Every reading here is a BILINEAR
// blend of the four tiles around the point plus a small deterministic wobble,
// so the ground rolls the way ground rolls while still being unmistakably the
// map you were just on.
//
// PURE. Nothing here reads the game object, rolls, or mutates anything: it
// takes a grid and gives back a sampler.
//
//   planeGround(world, cx, cy, seed)   floor/rock -> low ground / ridge
//   reachGround(march, cx, cy, seed)   TERRAIN ids -> height, water, cover
//   noiseGround(seed)                  the old invented turf, kept as fallback
//
// Each returns `{ at(x, z), label, source, cx, cy }` where `at` gives
// `{ h, water, wood, road }` — h in 0..1, the rest flags.
// ============================================================================

import { MAP_W, MAP_H } from './world.js';
import { OW_W, OW_H } from './overworld.js';
import * as GEODESY from './geodesy.js';   // V1175_GEODESY — the plane's relief, continuous, under the tiles
import * as CONTOURS from './contours.js';   // V1248_PLANE_CONTOURS — the plane's own height function under both map and battle

/** World units per map tile. One to one: the field IS the room you are in. */
export const UNITS_PER_TILE = 1;

// ---------------------------------------------------------------------------
// THE SHARED MACHINERY.
// ---------------------------------------------------------------------------

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263)
    + Math.imul(seed | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * A sampler over any tile grid.
 *
 * `read(tx, ty)` must return `{ h, water, wood, road }` for one tile — out of
 * bounds included, because a battle near the edge of a plane must not fall off
 * the world; the caller decides what lies past the border and it is usually
 * high rock, which is exactly right: the map's edge IS a mountain wall.
 */
function samplerOver(read, seed, o = {}) {
  const per = o.unitsPerTile || UNITS_PER_TILE;
  const wobble = o.wobble == null ? 0.05 : o.wobble;
  const cx = o.cx | 0, cy = o.cy | 0;
  return {
    source: o.source || 'grid',
    label: o.label || 'the ground',
    cx, cy,
    at(x, z) {
      // World (x east, z north) -> tile, centred on the battle's coordinates.
      const fx = cx + x / per;
      const fy = cy + z / per;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const a = read(ix, iy), b = read(ix + 1, iy);
      const c = read(ix, iy + 1), d = read(ix + 1, iy + 1);
      // Smoothstep the blend so a tile boundary is a slope, not a stair.
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const h = (a.h + (b.h - a.h) * sx) * (1 - sy)
        + (c.h + (d.h - c.h) * sx) * sy;
      // The nearest tile owns the FLAGS: half a wood is still a wood, and a
      // ford blended into dry land is a place you can drown in.
      const near = (sx < 0.5 ? (sy < 0.5 ? a : c) : (sy < 0.5 ? b : d));
      const jitter = (hash2(Math.round(fx * 3), Math.round(fy * 3), seed) - 0.5) * wobble;
      return {
        h: Math.max(0, Math.min(1, h + jitter)),
        water: !!near.water, wood: !!near.wood, road: !!near.road,
        kind: near.id || null,   // V1187_FIELD_DETAIL — the renderer may paint scrub as scrub
      };
    },
  };
}

// ---------------------------------------------------------------------------
// A PLANE. Floor and rock, and rock is the high ground.
// ---------------------------------------------------------------------------

/** What one plane tile is worth as terrain. */
const PLANE_FLOOR = { h: 0.33, water: false, wood: false, road: false };
const PLANE_ROCK = { h: 0.82, water: false, wood: false, road: false };
const PLANE_EDGE = { h: 0.95, water: false, wood: false, road: false };

/**
 * THE ROOM YOU FOUND THEM IN. Rock stands up as ridge and crag; open floor is
 * the ground the lines form up on. A rock tile with floor all round it is a
 * knoll rather than a wall, and reads a little lower for it — which is what
 * stops a cave map from drawing as a field of towers.
 */
export function planeGround(world, cx, cy, seed = 1, planeOpts = null) {
  const tiles = world && world.tiles;
  const secret = world && world.secret;
  const read = (tx, ty) => {
    if (!tiles) return PLANE_FLOOR;
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return PLANE_EDGE;
    const row = tiles[ty];
    if (!row) return PLANE_EDGE;
    if (row[tx] !== 1) return PLANE_FLOOR;
    // How walled-in this rock is. A lone block in the open is a knoll; a rock
    // with rock on every side is the wall of the room.
    let walls = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const r = tiles[ty + dy];
        const v = (r && tx + dx >= 0 && tx + dx < MAP_W) ? r[tx + dx] : 1;
        n++; if (v === 1) walls++;
      }
    }
    const solid = n ? walls / n : 1;
    // A breakable block is a cairn, not a cliff: it reads lower on purpose,
    // because the player has been taught that it is a thing you ride through.
    const soft = secret && secret[ty] && secret[ty][tx] ? 0.14 : 0;
    return { h: PLANE_ROCK.h * (0.62 + 0.38 * solid) - soft, water: false, wood: false, road: false };
  };
  const base = samplerOver(read, seed, {
    cx, cy, source: 'plane', wobble: 0.06,
    label: 'the ground you were riding over',
  });
  // V1248_PLANE_CONTOURS — when the plane is named, blend the plane map's own height function so the ridge on the map is the ridge on the field.
  if (planeOpts && planeOpts.planeId && CONTOURS.planeContoursOn() && !CONTOURS.isFlatPlane(planeOpts.planeId)) {
    const pid = planeOpts.planeId;
    const arc = planeOpts.arcana || 'verdure';
    const rSeed = planeOpts.runSeed | 0;
    const geo = CONTOURS.planeGeo(rSeed, pid, arc);
    const R = GEODESY.reliefOf(pid, arc);
    const cav = CONTOURS.CAVERN_PLANES.has(pid);
    const gw = cav ? 0.40 : 0.72, tw = 1 - gw;
    return Object.assign({}, base, {
      planeId: pid, geo, reliefScale: R.relief,
      label: `the ground you were riding over: ${R.says}`,
      at(x, z) {
        const s = base.at(x, z);
        const gh = CONTOURS.heightOfPlane(pid, cx + x, cy + z, { runSeed: rSeed, arcana: arc, geo });
        return Object.assign({}, s, { h: Math.max(0, Math.min(1, gh * gw + s.h * tw)) });
      },
    });
  }
  return base;
}

// ---------------------------------------------------------------------------
// THE REACH. Every terrain kind is its own ground.
// ---------------------------------------------------------------------------

/**
 * What each of the Reach's terrains is worth to a battle. The order is the
 * order the map already reads in: water lowest, then the wet ground, the open
 * ground, the cover, and the ground you would rather be standing on.
 */
export const REACH_GROUND = {
  water: { h: 0.09, water: true, wood: false, road: false },
  ford: { h: 0.15, water: true, wood: false, road: false },
  swamp: { h: 0.23, water: false, wood: false, road: false },
  road: { h: 0.33, water: false, wood: false, road: true },
  plains: { h: 0.36, water: false, wood: false, road: false },
  scrub: { h: 0.41, water: false, wood: false, road: false },
  sand: { h: 0.44, water: false, wood: false, road: false },
  forest: { h: 0.48, water: false, wood: true, road: false },
  hills: { h: 0.68, water: false, wood: false, road: false },
  mountain: { h: 0.91, water: false, wood: false, road: false },
  unmade: { h: 0.55, water: false, wood: false, road: false },
};
for (const [k, v] of Object.entries(REACH_GROUND)) v.id = k;   // V1187_FIELD_DETAIL
const REACH_DEFAULT = REACH_GROUND.plains;
const REACH_EDGE = REACH_GROUND.mountain;

export function reachGround(march, cx, cy, seed = 1) {
  const grid = march && (march.terrain || march.tiles);
  const read = (tx, ty) => {
    if (!grid) return REACH_DEFAULT;
    if (tx < 0 || ty < 0 || tx >= OW_W || ty >= OW_H) return REACH_EDGE;
    const row = grid[ty];
    if (!row) return REACH_EDGE;
    const cell = row[tx];
    const id = typeof cell === 'string' ? cell
      : (cell && (cell.terrain || cell.id || cell.kind)) || null;
    return REACH_GROUND[id] || REACH_DEFAULT;
  };
  const base = samplerOver(read, seed, {
    // The Reach's tiles are LEAGUES, not paces. One league of ground would
    // swallow the whole field, so a battle spreads across a handful of them
    // rather than standing inside one — three world units to the tile.
    cx, cy, source: 'reach', unitsPerTile: 3, wobble: 0.045,
    label: 'the league you halted in',
  });
  const geo = march && march.geo ? GEODESY.geoFromStored(march.geo) : null;   // V1175_GEODESY
  return geo ? geodesyGround(base, geo, cx, cy, 3) : base;
}

/**
 * V1175_GEODESY — THE GROUND IS THE PLANE'S OWN. Over a March laid on a geodesy, the height at every pace is read
 * off the plane's three sheets at the league the pace falls in (continuous: a hill is a hill with sides, not a
 * plateau at 0.68), while the tiles keep their flags. A water tile is the plane's FLUID and lies low whatever the
 * sheets say; dry ground never reads as water. `reliefScale` is the recipe's steepness (battlefield multiplies it
 * into the field's relief); `fluid` and `fumes` are what the field paints and breathes.
 */
export function geodesyGround(base, geo, cx, cy, per) {
  const R = GEODESY.reliefOf(geo.planeId, geo.arcana);
  const fluid = GEODESY.fluidOf(geo.planeId, geo.arcana);
  const fumes = GEODESY.fumesOf(geo.planeId, geo.arcana);
  return Object.assign({}, base, {
    source: 'geodesy', label: `${base.label}: ${R.says}`, geo, fluid, fumes, reliefScale: R.relief, sea: R.sea,
    at(x, z) {
      const s = base.at(x, z);
      const h = GEODESY.heightAt(geo, cx + x / per, cy + z / per);
      return { h: s.water ? Math.min(0.14, h) : Math.max(0.22, h), water: !!s.water, wood: !!s.wood, road: !!s.road, fluid: s.water ? fluid.id : null };
    },
  });
}

// ---------------------------------------------------------------------------
// AND THE FALLBACK, which is the turf the renderer invented for itself.
// ---------------------------------------------------------------------------

function vnoise(x, z, seed, cell) {
  const fx = x / cell, fz = z / cell;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}

/** Invented turf. Only reached where there is no map to stand on. */
export function noiseGround(seed = 1) {
  return {
    source: 'noise', label: 'open country', cx: 0, cy: 0,
    at(x, z) {
      const h = Math.max(0, Math.min(1,
        vnoise(x, z, seed, 13) * 0.60
        + vnoise(x, z, seed + 77, 5.1) * 0.28
        + vnoise(x, z, seed + 991, 2.3) * 0.12));
      const wood = Math.abs(z) >= 13 && vnoise(x, z, seed + 4242, 3.4) > 0.79 && h > 0.24;
      return { h, water: h < 0.17, wood, road: false };
    },
  };
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const out = [];

  // --- A PLANE: rock is the high ground and floor is the killing ground.
  const tiles = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));
  // A wall of rock across the north of the battle, and open ground south.
  for (let x = 0; x < MAP_W; x++) for (let y = 0; y < 6; y++) tiles[y][x] = 1;
  const world = { tiles };
  const pg = planeGround(world, 64, 40, 9);
  const open = pg.at(0, 0).h;
  const rock = pg.at(0, -36).h;          // z north, toward the rock band
  if (!(rock > open + 0.25)) out.push(`rock (${rock.toFixed(2)}) did not stand over floor (${open.toFixed(2)})`);
  if (pg.at(0, 0).water) out.push('open cave floor came back wet');
  if (pg.source !== 'plane') out.push('the plane sampler did not name itself');
  // Off the edge of the world is a wall, not a hole.
  if (!(pg.at(0, -400).h > 0.7)) out.push('the edge of the plane was not high ground');
  // Deterministic and in range.
  if (pg.at(3.5, -2.25).h !== pg.at(3.5, -2.25).h) out.push('the plane ground is not deterministic');
  let lo = 1, hi = 0;
  // Scan the whole field the renderer draws, north far enough to reach the
  // rock band — a sweep that only ever samples open floor proves nothing.
  for (let i = 0; i < 500; i++) {
    const v = pg.at((i % 25) * 2 - 24, Math.floor(i / 25) * 2.5 - 42).h;
    lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  if (lo < 0 || hi > 1) out.push(`the plane ground ran out of range: ${lo}..${hi}`);
  if (hi - lo < 0.2) out.push('the plane ground is a billiard table — the map is not showing through');

  // IT IS SMOOTH. A tile boundary must be a slope, not a stair: walking one
  // tile across the rock line takes more than one step to climb it.
  {
    const steps = [];
    for (let z = -8; z <= 0; z += 0.25) steps.push(pg.at(0, z).h);
    let jumps = 0;
    for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i] - steps[i - 1]) > 0.30) jumps++;
    if (jumps) out.push(`${jumps} cliff-edges in eight paces — the ground is a staircase`);
  }

  // --- THE REACH: every terrain is its own ground, and water is water.
  const grid = Array.from({ length: OW_H }, () => new Array(OW_W).fill('plains'));
  for (let x = 0; x < OW_W; x++) grid[10][x] = 'water';
  for (let x = 0; x < OW_W; x++) grid[20][x] = 'mountain';
  for (let x = 0; x < OW_W; x++) grid[16][x] = 'forest';
  const rg = reachGround({ terrain: grid }, 30, 16, 5);
  if (!rg.at(0, 0).wood) out.push('a battle in a wood was not in a wood');
  const wet = rg.at(0, (10 - 16) * 3);
  if (!wet.water) out.push('the river did not come back as water');
  if (!(wet.h < 0.2)) out.push('the river stood as high as the bank');
  const peak = rg.at(0, (20 - 16) * 3).h;
  if (!(peak > 0.8)) out.push(`the peaks did not stand up: ${peak.toFixed(2)}`);
  if (rg.source !== 'reach') out.push('the Reach sampler did not name itself');
  if (!(reachGround({ terrain: grid }, 30, 16, 5).at(0, -400).h > 0.7)) {
    out.push('the edge of the Reach was not high ground');
  }
  // Every terrain the Reach can draw has a ground here — a map kind with no
  // height would silently become plains and nobody would ever notice.
  for (const id of ['plains', 'scrub', 'road', 'forest', 'hills', 'sand',
    'swamp', 'mountain', 'water', 'ford', 'unmade']) {
    if (!REACH_GROUND[id]) out.push(`the Reach terrain '${id}' has no ground under it`);
  }
  // The order the map reads in must survive: water under mire under plains
  // under hills under peaks, or the battlefield contradicts the campaign map.
  const order = ['water', 'ford', 'swamp', 'plains', 'hills', 'mountain'];
  for (let i = 1; i < order.length; i++) {
    if (!(REACH_GROUND[order[i]].h > REACH_GROUND[order[i - 1]].h)) {
      out.push(`${order[i]} does not stand above ${order[i - 1]}`);
    }
  }

  // --- THE FALLBACK still works, and still is not flat.
  const ng = noiseGround(3);
  if (ng.source !== 'noise') out.push('the fallback did not name itself');
  let nlo = 1, nhi = 0;
  for (let i = 0; i < 400; i++) {
    const v = ng.at((i % 20) * 2.1 - 20, Math.floor(i / 20) * 2.6 - 26).h;
    nlo = Math.min(nlo, v); nhi = Math.max(nhi, v);
  }
  if (nhi - nlo < 0.2) out.push('the invented turf is flat');
  if (nlo < 0 || nhi > 1) out.push('the invented turf ran out of range');

  // --- A MISSING MAP IS NOT A CRASH. Every sampler answers for a place that
  //     is not there, because a battle raised in a save-load seam still has
  //     to draw.
  for (const s of [planeGround(null, 0, 0, 1), reachGround(null, 0, 0, 1)]) {
    const v = s.at(2, -3);
    if (!v || typeof v.h !== 'number' || v.h < 0 || v.h > 1) {
      out.push(`${s.source} threw or answered nonsense with no map under it`);
    }
  }

  return out;
}
