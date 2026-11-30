// ============================================================================
// PLANE SHAPES — a plane is not a rectangle.
//
// v2.24. The core roguelike loop is the thing being sold, and its weakest point
// was that every one of the twenty-seven planes was the SAME RECTANGLE filled
// by the same cellular pass. Different colours, different monsters, identical
// silhouette. A rider crossing plane 19 was crossing plane 1 again.
//
// ADDITIVE, per the project's standing philosophy: nothing here replaces the
// cave generator. The cellular pass still does what it has always done — it
// simply now happens INSIDE a silhouette, and the silhouette is chosen per RUN
// rather than per plane, so the same plane is a different country next Journey.
//
// THE THREE RULES THIS MODULE HOLDS:
//
//   1. IT MUST STAY CONNECTED. A shape that strands the portal is a run that
//      cannot be finished, and no amount of interesting outline is worth that.
//      Every mask is followed by a component walk and corridors carved between
//      whatever it separated.
//   2. IT MUST STAY RIDEABLE. This game is about momentum. A shape that is all
//      corners is a shape that never lets you build speed, so every silhouette
//      is checked for open runs and the tightest ones are widened.
//   3. IT MUST BE LEGIBLE FROM INSIDE. A rider should be able to tell a ring
//      from a spiral by riding it, not by opening the map.
//
// AND IT SEEDS THE ASCENT. The shapes are not only scenery: an archipelago is
// a plane where holdings are naturally separated and reachability matters; a
// spine is a plane with one road worth holding. When the Cadastre and the
// Great Game arrive, the SHAPE of a plane is already an argument about how it
// would be governed — which is the early game quietly teaching the late one.
// ============================================================================

// ---------------------------------------------------------------------------
// THE SILHOUETTES
//
// Each returns true when a cell is INSIDE the shape. Normalised coordinates
// (0..1) so a shape does not care about map size.
// ---------------------------------------------------------------------------

export const SHAPES = [
  {
    id: 'field', name: 'open field', ride: 5,
    blurb: 'It goes on. That is the whole of the terrain report.',
    mask: () => true,
  },
  {
    id: 'disc', name: 'a great disc', ride: 5,
    blurb: 'The edges fall away into nothing. You can see the whole of it.',
    mask: (u, v) => {
      const dx = u - 0.5, dy = v - 0.5;
      return dx * dx + dy * dy < 0.235;
    },
  },
  {
    id: 'ring', name: 'a ring', ride: 4,
    blurb: 'There is a hole in the middle of this world and nobody will say why.',
    mask: (u, v) => {
      const dx = u - 0.5, dy = v - 0.5;
      const r2 = dx * dx + dy * dy;
      return r2 < 0.235 && r2 > 0.045;
    },
  },
  {
    id: 'crescent', name: 'a crescent', ride: 4,
    blurb: 'A long curve of ground with the sea of nothing on both sides.',
    mask: (u, v) => {
      const dx = u - 0.45, dy = v - 0.5;
      const inBig = dx * dx + dy * dy < 0.235;
      const bx = u - 0.68, by = v - 0.5;
      const inBite = bx * bx + by * by < 0.13;
      return inBig && !inBite;
    },
  },
  {
    id: 'cross', name: 'a cross of causeways', ride: 4,
    blurb: 'Four arms and a crossing. Everyone meets in the middle eventually.',
    mask: (u, v) => Math.abs(u - 0.5) < 0.17 || Math.abs(v - 0.5) < 0.19,
  },
  {
    id: 'spine', name: 'a spine', ride: 5,
    blurb: 'One road the length of the world, and ribs off it into the dark.',
    mask: (u, v) => {
      if (Math.abs(v - 0.5) < 0.11) return true;          // the road
      const rib = Math.abs(((u * 9) % 1) - 0.5) < 0.16;   // the ribs
      return rib && Math.abs(v - 0.5) < 0.42;
    },
  },
  {
    id: 'canyon', name: 'canyon country', ride: 5,
    blurb: 'Long parallel runs. Good ground for a horse and bad for an ambush.',
    mask: (u, v) => {
      const band = Math.abs(((v * 5) % 1) - 0.5);
      if (band < 0.31) return true;
      return Math.abs(u - 0.5) < 0.08;                    // the connecting pass
    },
  },
  {
    id: 'archipelago', name: 'an archipelago', ride: 3,
    blurb: 'Islands. What you can reach is not the same as what you can see.',
    mask: (u, v) => {
      // Six overlapping discs plus causeways, so it is islands and not confetti.
      const isles = [
        [0.22, 0.28, 0.030], [0.52, 0.20, 0.024], [0.78, 0.33, 0.028],
        [0.30, 0.68, 0.028], [0.62, 0.72, 0.032], [0.84, 0.62, 0.020],
      ];
      for (const [cx, cy, r2] of isles) {
        const dx = u - cx, dy = v - cy;
        if (dx * dx + dy * dy < r2) return true;
      }
      return Math.abs(v - 0.47) < 0.035;                  // the causeway
    },
  },
  {
    id: 'wedge', name: 'a wedge', ride: 5,
    blurb: 'It narrows. You will know how far in you are without being told.',
    mask: (u, v) => Math.abs(v - 0.5) < 0.06 + u * 0.40,
  },
  {
    id: 'spiral', name: 'a spiral', ride: 3,
    blurb: 'The road turns in on itself. You have been here before, further out.',
    mask: (u, v) => {
      const dx = u - 0.5, dy = v - 0.5;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r > 0.48 || r < 0.03) return false;
      const a = Math.atan2(dy, dx);
      const arm = ((a / (Math.PI * 2) + 1) % 1);
      const want = ((r * 3.1) % 1);
      const d = Math.abs(arm - want);
      return Math.min(d, 1 - d) < 0.14;
    },
  },
  {
    id: 'lattice', name: 'a lattice of chambers', ride: 3,
    blurb: 'Rooms and doorways, all the way out. Somebody built this.',
    mask: (u, v) => {
      const gx = Math.abs(((u * 6) % 1) - 0.5);
      const gy = Math.abs(((v * 4) % 1) - 0.5);
      return gx < 0.36 || gy < 0.34;
    },
  },
  {
    id: 'shards', name: 'shards', ride: 4,
    blurb: 'Broken ground with long gaps. It was one piece once.',
    mask: (u, v) => {
      const slab = Math.abs(((u * 4 + v * 1.4) % 1) - 0.5) < 0.36;
      return slab || Math.abs(v - 0.5) < 0.05;
    },
  },
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

// ---------------------------------------------------------------------------
// CHOOSING ONE
// ---------------------------------------------------------------------------

/**
 * Which silhouette a plane wears THIS RUN.
 *
 * Keyed on (seed, depth), so it is stable inside a Journey — ride back to
 * plane 3 and it is the same plane 3 — and different next Journey, which is
 * the whole point.
 *
 * PLANE 1 IS ALWAYS THE OPEN FIELD. The first thing a new player sees must be
 * the readable one, and the shapes should arrive as a discovery on plane 2 or
 * 3 rather than as the opening statement.
 */
export function shapeFor(seed, depth) {
  if (depth <= 0) return SHAPE_BY_ID.field;
  const m = mixShape(seed, depth, 977);
  // Weight the easier-to-ride shapes early and the strange ones deep.
  const pool = depth < 4
    ? ['field', 'disc', 'canyon', 'wedge', 'spine']
    : depth < 12
      ? ['disc', 'ring', 'cross', 'spine', 'canyon', 'wedge', 'crescent', 'shards']
      : SHAPES.map((s) => s.id);
  return SHAPE_BY_ID[pool[m % pool.length]] || SHAPE_BY_ID.field;
}

const MASK32 = 0xFFFFFFFF;
export function mixShape(seed, a, b) {
  let x = (seed ^ ((a * 374761393) & MASK32) ^ ((b * 668265263) & MASK32)) >>> 0;
  x = (Math.imul(x, 2246822519) & MASK32) >>> 0;
  x ^= x >>> 15;
  x = (Math.imul(x, 3266489917) & MASK32) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

// ---------------------------------------------------------------------------
// APPLYING IT
// ---------------------------------------------------------------------------

/**
 * Carve a silhouette into an already-generated tile grid, then MAKE SURE IT IS
 * STILL CONNECTED.
 *
 * Order matters and is the whole correctness argument: mask first, then
 * reconnect. Masking after connecting would be the obvious way round and would
 * strand the portal, which is a run that cannot be finished — the one outcome
 * no amount of interesting outline is worth.
 *
 * Mutates `tiles` in place. Returns the surviving floor list.
 */
export function applyShape(tiles, shape, w, h, rand) {
  if (!shape || shape.id === 'field') return joinPockets(tiles, w, h);

  // 1. everything outside the silhouette becomes wall
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== 0) continue;
      const u = x / (w - 1), v = y / (h - 1);
      if (!shape.mask(u, v)) tiles[y][x] = 1;
    }
  }

  // 2. find what that separated, then join. One flood, not rot.js connect.
  joinPockets(tiles, w, h);

  // 3. a shape that cannot be ridden is not worth having — widen the pinches
  widenPinches(tiles, w, h, shape.ride);

  return collectFloors(tiles, w, h);
}

/**
 * Join every rideable pocket to the largest one. O(n).
 *
 * rot.js Cellular.connect walks leftover cells with `while (Object.keys)`
 * and a full closest-point scan each time. On 128×88 that is the 60%
 * writ-bar freeze: the surveyor never returns. One component pass, then
 * a corridor to the main cave, is the same guarantee without the stall.
 */
export function joinPockets(tiles, w, h) {
  const comps = components(tiles, w, h);
  if (!comps.length) return punchRidingField(tiles, w, h);
  comps.sort((a, b) => b.cells.length - a.cells.length);
  const main = comps[0];
  for (let i = 1; i < comps.length; i++) {
    const c = comps[i];
    // Tiny fragments are not worth a corridor; wall them off instead.
    if (c.cells.length < 12) {
      for (const [cx, cy] of c.cells) tiles[cy][cx] = 1;
      continue;
    }
    carveBetween(tiles, nearestPair(main.cells, c.cells), w, h);
    main.cells = main.cells.concat(c.cells);
  }
  const floors = collectFloors(tiles, w, h);
  if (floors.length < 80) return punchRidingField(tiles, w, h);
  return floors;
}

/** Last-ditch open ground so a failed cave cannot leave the rider nowhere. */
export function punchRidingField(tiles, w, h) {
  const x0 = 4, y0 = 4, x1 = Math.max(5, w - 5), y1 = Math.max(5, h - 5);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) tiles[y][x] = 0;
  }
  return collectFloors(tiles, w, h);
}

function collectFloors(tiles, w, h) {
  const out = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (tiles[y][x] === 0) out.push([x, y]);
  return out;
}

const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function components(tiles, w, h) {
  const seen = Array.from({ length: h }, () => new Array(w).fill(false));
  const out = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== 0 || seen[y][x]) continue;
      const cells = [];
      const stack = [[x, y]];
      seen[y][x] = true;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push([cx, cy]);
        for (const [dx, dy] of NB4) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
          if (seen[ny][nx] || tiles[ny][nx] !== 0) continue;
          seen[ny][nx] = true;
          stack.push([nx, ny]);
        }
      }
      out.push({ cells });
    }
  }
  return out;
}

/** The closest pair of cells between two components. Sampled, not exhaustive —
 *  an exact search over two 3,000-cell components is 9 million comparisons per
 *  join and this runs at level generation. */
function nearestPair(a, b) {
  let best = null, bestD = Infinity;
  const stepA = Math.max(1, Math.floor(a.length / 240));
  const stepB = Math.max(1, Math.floor(b.length / 240));
  for (let i = 0; i < a.length; i += stepA) {
    for (let j = 0; j < b.length; j += stepB) {
      const dx = a[i][0] - b[j][0], dy = a[i][1] - b[j][1];
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = [a[i], b[j]]; }
    }
  }
  return best;
}

/** Carve a two-wide corridor. TWO wide, not one: a one-tile corridor is a
 *  place you cannot build momentum, and momentum is the game. */
function carveBetween(tiles, pair, w, h) {
  if (!pair) return;
  let [[x0, y0], [x1, y1]] = pair;
  const open = (x, y) => {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1) tiles[ny][nx] = 0;
      }
    }
  };
  while (x0 !== x1) { open(x0, y0); x0 += x0 < x1 ? 1 : -1; }
  while (y0 !== y1) { open(x0, y0); y0 += y0 < y1 ? 1 : -1; }
  open(x1, y1);
}

/** Open up single-tile pinch points so a rider can keep speed through them.
 *  `ride` is the shape's own tolerance: a lattice is meant to be tight. */
function widenPinches(tiles, w, h, ride) {
  const passes = ride >= 5 ? 2 : ride >= 4 ? 1 : 0;
  for (let p = 0; p < passes; p++) {
    const add = [];
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        if (tiles[y][x] !== 0) continue;
        // a corridor cell: open left-right but walled above and below (or v.v.)
        const lr = tiles[y][x - 1] === 0 && tiles[y][x + 1] === 0;
        const ud = tiles[y - 1][x] === 0 && tiles[y + 1][x] === 0;
        if (lr && tiles[y - 1][x] === 1 && tiles[y + 1][x] === 1) add.push([x, y + 1]);
        else if (ud && tiles[y][x - 1] === 1 && tiles[y][x + 1] === 1) add.push([x + 1, y]);
      }
    }
    for (const [x, y] of add) tiles[y][x] = 0;
  }
}

// ---------------------------------------------------------------------------
// SELF-CHECKS
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const W = 96, H = 64;

  for (const shape of SHAPES) {
    // A shape must enclose a usable amount of the map.
    let inside = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (shape.mask(x / (W - 1), y / (H - 1))) inside++;
    const frac = inside / (W * H);
    if (frac < 0.10) problems.push(`${shape.id}: encloses only ${(frac * 100) | 0}% of the map`);
    if (frac > 0.995 && shape.id !== 'field') problems.push(`${shape.id}: is the whole rectangle`);
    if (!shape.name || !shape.blurb) problems.push(`${shape.id}: no name or blurb`);
    if (!(shape.ride >= 1 && shape.ride <= 5)) problems.push(`${shape.id}: bad ride rating`);

    // AND IT MUST STAY CONNECTED once carved. This is the rule that matters.
    const tiles = Array.from({ length: H }, () => new Array(W).fill(0));
    for (let x = 0; x < W; x++) { tiles[0][x] = 1; tiles[H - 1][x] = 1; }
    for (let y = 0; y < H; y++) { tiles[y][0] = 1; tiles[y][W - 1] = 1; }
    const floors = applyShape(tiles, shape, W, H, Math.random);
    if (floors.length < 200) {
      problems.push(`${shape.id}: only ${floors.length} floor tiles survive`);
      continue;
    }
    const comps = components(tiles, W, H);
    if (comps.length !== 1) {
      problems.push(`${shape.id}: left ${comps.length} disconnected regions`);
    }
  }

  // A split cave must join in one pass — the rot.js connect stall.
  {
    const split = Array.from({ length: H }, () => new Array(W).fill(1));
    for (let y = 8; y < 20; y++)
      for (let x = 8; x < 24; x++) split[y][x] = 0;
    for (let y = 40; y < 54; y++)
      for (let x = 50; x < 72; x++) split[y][x] = 0;
    const joined = joinPockets(split, W, H);
    const after = components(split, W, H);
    if (joined.length < 200) problems.push('joinPockets left too little ground');
    if (after.length !== 1) problems.push(`joinPockets left ${after.length} regions`);
  }

  // Plane 1 must always be the readable one.
  if (shapeFor(12345, 0).id !== 'field') problems.push('plane 1 is not the open field');

  // And the shape must be STABLE within a run and VARY between runs.
  if (shapeFor(999, 5).id !== shapeFor(999, 5).id) problems.push('shape is not stable for a seed');
  const seen = new Set();
  for (let s = 0; s < 60; s++) seen.add(shapeFor(s * 7919, 5).id);
  if (seen.size < 3) problems.push(`only ${seen.size} shapes appear across 60 runs at depth 5`);

  return problems;
}
