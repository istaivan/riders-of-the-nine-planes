// V1131_THOROUGHFARES
// ============================================================================
// THE INTERPLANAR MARCH — the overworld between planes.
//
// Riding a portal no longer drops you straight onto the next plane. It drops
// you onto a MARCH: a stretch of the multiverse you cross at your leisure, or
// rather at the leisure the Unmaking allows.
//
// ── WHAT THIS IS FOR ───────────────────────────────────────────────────────
// The plane levels are tactical and fast (one turn, one stride, spend it all).
// The March is the opposite register: slow, strategic, about ROUTE. Do you
// take the road to the stable and buy a better mount, or cut across the swamp
// to the descent before the dark reaches you? That choice is the whole point.
//
// ── LINEAGE (register only, nothing taken) ─────────────────────────────────
//   · Heroes of Might & Magic V — the adventure map itself: a movement
//     allowance spent per day, dwellings, mines, obelisks, towns, guardians
//     parked on the good routes, and roads that make travel cheap.
//   · Dwarf Fortress — terrain drawn in CODE PAGE 437, which is the house
//     style for an overworld and the reason the tile generator emits it.
//   · Ultima I–V — dithered water, walled towns, a world read at a glance from
//     a tiny vocabulary of chunky tiles.
//   · One Way Heroics — the Unmaking, which eats the March from the edges as
//     the days pass. You cannot dawdle. That is the theme, on the world map.
// ============================================================================

import { MOUNTS, PLANES, ARCANA } from './data.js';
import { carveGate } from './seams.js';
import * as SITES from './sites.js';   // V1168_LIE_OF_THE_LAND — the country grows up round its towns
import * as GEODESY from './geodesy.js';   // V1175_GEODESY — the lie of the whole plane, in three sheets
import { rareAt, rareSeedKeyForMarch, bindTownName } from './towncraft.js';
import { adorn, commonGoodAt, planeGoodAt } from './richness.js';   // v11.1 — the grade of the good

import { townName as forgeTown, hashFromDraw } from './onomasty.js';   // v10.86 — the name forge   // v9.38 — rare resources in the layout
import { FAR_ARCANA, FAR_TERRAIN, FAR_TERRAIN_TILE, FAR_WATER, FAR_ICONS, FAR_PLANE_RESOURCE, remapFarTerrain } from './farther.js'; // V1181_FARTHER

// v1.40: a much larger March. More ground between sites means the travel
// allowance actually has to be spent thoughtfully, and the Unmaking has
// further to come — which makes both mechanics matter more, not less.
export const OW_W = 78;
export const OW_H = 46;

// ---------------------------------------------------------------------------
// TERRAIN — CP437 glyphs, movement costs, and the raster tile each one wears.
// `cost` is in movement points. `null` cost = impassable.
// ---------------------------------------------------------------------------
export const TERRAIN = {
  plains:   { id: 'plains',   glyph: '"', color: '#6f9b5e', cost: 1, name: 'plains' },
  scrub:    { id: 'scrub',    glyph: '·', color: '#8a9464', cost: 1, name: 'scrub' },
  road:     { id: 'road',     glyph: '═', color: '#c2a878', cost: 1, name: 'road', road: true },
  forest:   { id: 'forest',   glyph: '♣', color: '#4a7d46', cost: 2, name: 'wood' },
  hills:    { id: 'hills',    glyph: '∩', color: '#9a8560', cost: 2, name: 'hills' },
  sand:     { id: 'sand',     glyph: '░', color: '#c4ab72', cost: 2, name: 'sands' },
  swamp:    { id: 'swamp',    glyph: '≡', color: '#5e7a55', cost: 3, name: 'mire' },
  mountain: { id: 'mountain', glyph: '▲', color: '#7d7266', cost: null, name: 'peaks' },
  water:    { id: 'water',    glyph: '≈', color: '#3f6f9c', cost: null, name: 'deep water' },
  // v6.43 — THE TIDES. A river that narrows to one cell with dry ground on
  // both sides runs shallow: a FORD. Land mounts wade it at cost 3; a water
  // mount barely notices. It is what makes a carved river a feature and not
  // a wall.
  ford:     { id: 'ford',     glyph: '≈', color: '#7fb4d8', cost: 2, name: 'ford' },
  unmade:   { id: 'unmade',   glyph: '⌁', color: '#ff7ad9', cost: null, name: 'unmade' },
};

// The raster underlay. Reuses the generated CP437 tiles, chosen per terrain.
Object.assign(TERRAIN, FAR_TERRAIN); // V1181_FARTHER
const TERRAIN_TILE = {
  plains:   'assets/gen/tile-material-0.png',
  scrub:    'assets/gen/tile-material-1.png',
  road:     'assets/gen/tile-bureau-0.png',
  forest:   'assets/gen/tile-verdant-0.png',
  hills:    'assets/gen/tile-caverns-1.png',
  sand:     'assets/gen/tile-fire-0.png',
  swamp:    'assets/gen/tile-verdant-1.png',
  mountain: 'assets/gen/tile-caverns-0.png',
  water:    'assets/gen/water-material.png',
  ford:     'assets/gen/water-material.png',
  unmade:   'assets/gen/tile-seal-0.png',
};

Object.assign(TERRAIN_TILE, FAR_TERRAIN_TILE); // V1181_FARTHER
export function terrainTile(id) { return TERRAIN_TILE[id] || null; }

// ---------------------------------------------------------------------------
// v6.44 — WHAT THE WATER MEANS HERE. The planes are not Earth, so their water
// is not Earth's water: on the Ember Wastes the "water" is molten glass and
// slow slag, on the Rime Expanse it is a still that has not moved in ages, in
// the Umbral Reach it drinks light, and in the Aetheric Nodes it is barely
// water at all — it is where the thin places pool. Every name a body of water
// wears, every hull a sea-meet raises, every word a ferryman uses, comes off
// this table. `waterFlavorFor` picks the flavor from the plane's arcana, and
// falls back on the Reach biome when the plane is unknown.
// ---------------------------------------------------------------------------
const WATER_FLAVORS = {
  verdure: {
    id: 'verdure', tint: '#2f6b4a', glyph: '≈',
    lakes: ['the Rootlake', 'the Verdant Mere', 'the Leafwater', 'the Breathing Pool', 'the Green Deep'],
    rivers: ['the Rootrun', 'the Sapway', 'the Moss Rill', 'the Greenwater', 'the Bough Dike'],
    seas: ['the Great Green', 'the Kelp Reach', 'the Tidal Garden'],
    harbours: ['Moss Quay', 'the Rootwater', 'the Bough Dock', 'the Sap Landing'],
    fordWord: 'a root-bridge',
    hulls: ['a weed-hulled galley', 'a living barge', 'a bloom-hull'],
    ferryWord: 'the greenway ferry',
    tideWord: 'the tide',
    deck: ['#1d3a2c', '#2e5c42', 0.42],
    welcome: 'The water here is alive, and knows it.',
  },
  ember: {
    id: 'ember', tint: '#c05a20', glyph: '≈',
    lakes: ['the Cinder Lake', 'the Glass Mere', 'the Slagwater', 'the Molten Hold', 'the Cooling Tarn'],
    rivers: ['the Cinder Run', 'the Molten Way', 'the Glass Rill', 'the Slagway', 'the Ember Dike'],
    seas: ['the Great Burn', 'the Fire Reach', 'the Hot Sea'],
    harbours: ['Glass Dock', 'the Cinder Quay', 'the Slag Landing', 'the Forge Wharf'],
    fordWord: 'a crusted ford',
    hulls: ['a cinder-barge', 'a glass-hulled raider', 'a slag-galley'],
    ferryWord: 'the ash-ferry',
    tideWord: 'the flow',
    deck: ['#2a1410', '#4a1e12', 0.05],
    welcome: 'The water here is fire made slow. It does not cool for you.',
  },
  rime: {
    id: 'rime', tint: '#a8c8e8', glyph: '≈',
    lakes: ['the Still Water', 'the Frozen Mere', 'the Ice Lake', 'the Blue Hold', 'the Winter Tarn'],
    rivers: ['the Ice Run', 'the Frozen Rill', 'the Frostway', 'the Whitewater', 'the Rime Dike'],
    seas: ['the Great Freeze', 'the Ice Reach', 'the Still Sea'],
    harbours: ['the Ice Quay', 'the Frost Dock', 'the Blue Wharf', 'the Winter Landing'],
    fordWord: 'a thin-ice ford',
    hulls: ['an ice-boat', 'a frost-hull', 'a sled-galley'],
    ferryWord: 'the ice-ferry',
    tideWord: 'the freeze',
    deck: ['#1a2230', '#2c3a4c', 0.60],
    welcome: 'The water here has been still a long time, and remembers the last boat\'s shape.',
  },
  umbra: {
    id: 'umbra', tint: '#232a3a', glyph: '≈',
    lakes: ['the Black Mere', 'the Hushwater', 'the Unlit Lake', 'the Shade Tarn', 'the Drowned Hold'],
    rivers: ['the Black Run', 'the Hushway', 'the Shadow Rill', 'the Unlit Dike', 'the Drowned Way'],
    seas: ['the Great Dark', 'the Shadow Reach', 'the Hush Sea'],
    harbours: ['Lantern Quay', 'the Dark Dock', 'the Hush Landing', 'the Unlit Wharf'],
    fordWord: 'a shade-ford',
    hulls: ['a shadow-hull', 'a lantern-raider', 'a hush-galley'],
    ferryWord: 'the lantern-ferry',
    tideWord: 'the hush',
    deck: ['#141018', '#241c28', 0.78],
    welcome: 'The water here drinks light. Cross it quietly or not at all.',
  },
  aether: {
    id: 'aether', tint: '#7a6ac0', glyph: '≈',
    lakes: ['the Node Pool', 'the Between Mere', 'the Light Lake', 'the Anchor Tarn', 'the Foldwater'],
    rivers: ['the Ley Rill', 'the Between Way', 'the Light Run', 'the Foldway', 'the Thin Dike'],
    seas: ['the Great Between', 'the Fold Reach', 'the Thin Sea'],
    harbours: ['Anchor Station', 'the Fold Dock', 'the Thin Quay', 'the Node Wharf'],
    fordWord: 'a fold-step',
    hulls: ['a fold-barge', 'a node-hull', 'a thin-galley'],
    ferryWord: 'the fold-ferry',
    tideWord: 'the drift',
    deck: ['#1a1830', '#2c2850', 0.72],
    welcome: 'The water here is barely water — it is where the thin places pool.',
  },
};

/** The Reach biome's own reading, when the plane beneath is unknown. */
const BIOME_FLAVOR = {
  rimewold: 'rime', saltmarch: 'verdure', mire: 'umbra', gloam: 'umbra',
  ashflat: 'ember', cogwaste: 'ember', thinland: 'aether', downs: 'verdure',
};

/**
 * The flavor the water wears in this March: from the plane's arcana, else
 * the Reach biome, else the plain green water.
 */
Object.assign(WATER_FLAVORS, FAR_WATER); // V1181_FARTHER
export function waterFlavorFor(arcana, biome) {
  const id = (arcana && WATER_FLAVORS[arcana])
    ? arcana : (BIOME_FLAVOR[biome] || 'verdure');
  return WATER_FLAVORS[id];
}

export function waterFlavorIds() { return Object.keys(WATER_FLAVORS); }

/**
 * v6.43 — THE TIDES. The hydrography pass.
 *
 *   · one guaranteed LAKE — a coherent disc of deep water, so every March
 *     has a body of water worth a name;
 *   · RIVERS — 2..4 meanders from the high ground, stepping downhill on the
 *     very elevation field that made the hills, until each finds a lake, a
 *     pool, or the sea at the map edge;
 *   · FORDS — where a river is one cell wide with dry ground on both sides,
 *     the water runs shallow and a land mount can wade.
 *
 * Rivers use `field` (the pre-threshold elevation), so a river's course is
 * downhill by construction and reads as water finding its level rather than
 * a line somebody drew.
 */
function carveWaters(rng, tiles, field) {
  const isWater = (x, y) => tiles[y] && tiles[y][x] === 'water';
  const isLand = (x, y) => {
    const t = tiles[y] && tiles[y][x];
    return t && TERRAIN[t] && TERRAIN[t].cost !== null;
  };

  // --- the Standing Lake: one guaranteed body, roughly round ------------
  const cx = 12 + Math.floor(rng() * (OW_W - 24));
  const cy = 8 + Math.floor(rng() * (OW_H - 16));
  const radius = 3 + Math.floor(rng() * 3);          // 3..5
  for (let y = Math.max(0, cy - radius - 1); y <= Math.min(OW_H - 1, cy + radius + 1); y++) {
    for (let x = Math.max(0, cx - radius - 1); x <= Math.min(OW_W - 1, cx + radius + 1); x++) {
      const dx = (x - cx) * 1.12, dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) tiles[y][x] = 'water';
    }
  }

  // --- rivers: downhill meanders from the heights -----------------------
  const sources = [];
  for (let y = 2; y < OW_H - 2 && sources.length < 8; y++) {
    for (let x = 2; x < OW_W - 2 && sources.length < 8; x++) {
      if (tiles[y][x] === 'mountain' || tiles[y][x] === 'hills') sources.push([x, y]);
    }
  }
  const riverN = 2 + (rng() < 0.5 ? 1 : 0);
  for (let r = 0; r < riverN; r++) {
    if (!sources.length) break;
    const s = sources.splice(Math.floor(rng() * sources.length), 1)[0];
    let x = s[0], y = s[1];
    let guard = 0;
    while (guard++ < 500) {
      if (isWater(x, y)) break;                       // reached a lake or pool
      if (x <= 1 || y <= 1 || x >= OW_W - 2 || y >= OW_H - 2) break;  // the sea
      tiles[y][x] = 'water';
      if (rng() < 0.3 && y > 0 && y < OW_H - 1) tiles[y + (rng() < 0.5 ? 1 : -1)][x] = 'water';
      // Step to the lowest neighbour, with a little wander.
      let bx = x, by = y, bv = field[y][x];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= OW_W || ny >= OW_H) continue;
        const v = field[ny][nx] - rng() * 0.18;
        if (v < bv) { bv = v; bx = nx; by = ny; }
      }
      if (bx === x && by === y) break;                // a spring-fed pool
      x = bx; y = by;
    }
  }

  // --- fords: a river cell with dry ground both ways is a crossing ------
  for (let y = 1; y < OW_H - 1; y++) {
    for (let x = 1; x < OW_W - 1; x++) {
      if (tiles[y][x] !== 'water') continue;
      const ns = isLand(x, y - 1) && isLand(x, y + 1);
      const ew = isLand(x - 1, y) && isLand(x + 1, y);
      if ((ns || ew) && rng() < 0.7) tiles[y][x] = 'ford';
    }
  }
}

/**
 * v6.43 — The biggest body of water on the March and its shore cells.
 * Used by harbour placement and the ferry pairing.
 */
export function waterBodies(march) {
  const seen = new Set();
  const bodies = [];
  const key = (x, y) => y * march.w + x;
  for (let y = 0; y < march.h; y++) {
    for (let x = 0; x < march.w; x++) {
      const t = march.tiles[y][x];
      if ((t !== 'water' && t !== 'ford') || seen.has(key(x, y))) continue;
      // BFS the body.
      const cells = [];
      const shore = [];
      const stack = [[x, y]];
      seen.add(key(x, y));
      while (stack.length) {
        const [sx, sy] = stack.pop();
        cells.push([sx, sy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = sx + dx, ny = sy + dy;
          if (nx < 0 || ny < 0 || nx >= march.w || ny >= march.h) continue;
          const nt = march.tiles[ny][nx];
          if (nt === 'water' || nt === 'ford') {
            if (!seen.has(key(nx, ny))) { seen.add(key(nx, ny)); stack.push([nx, ny]); }
          } else if (nt !== 'unmade' && TERRAIN[nt] && TERRAIN[nt].cost !== null) {
            shore.push([nx, ny]);
          }
        }
      }
      if (cells.length >= 5) bodies.push({ cells, shore: [...new Set(shore.map((p) => key(p[0], p[1])))].map((k) => [k % march.w, Math.floor(k / march.w)]) });
    }
  }
  return bodies.sort((a, b) => b.cells.length - a.cells.length);
}


// ---------------------------------------------------------------------------
// ADVENTURE-MAP OBJECTS.
// ---------------------------------------------------------------------------
export const OBJECTS = {
  reachDelve: { glyph: '◇', color: '#9ce8ee', name: 'The Surveyor’s Skyway', blurb: 'Enter the Reach’s suspended bridges. Ω completes the passage; < returns here.' },
  marchDelve: { glyph: '◒', color: '#efb96c', name: 'The Hollow Mile', blurb: 'A lantern road within the March. Ω completes the passage; < returns here.' },
  descent:  { glyph: 'Ω', color: '#ff7ad9', name: 'The Descent',
              blurb: 'The way down to the next plane. Ride it when you are ready.' },
  town:     { glyph: '⌂', color: '#e8c268', name: 'Guild Seat',
              blurb: 'A chapter house. Rest here, and read whose arms hang over the door.' },
  city:     { glyph: '■', color: '#d7dee6', name: 'A house town',
              blurb: 'A town under a lord. Their arms hang over the gate.' },
  stable:   { glyph: 'Ψ', color: '#8fd694', name: 'Stable',
              blurb: 'A mount dwelling. They will trade, for essence.' },
  mine:     { glyph: '⚒', color: '#c9a86a', name: 'Essence Mine',
              blurb: 'Raw arcana, cut from the ground and stacked.' },
  obelisk:  { glyph: '‡', color: '#9fd8ff', name: 'Obelisk',
              blurb: 'A chronicler cut a verse here. Reading it shows you the country.' },
  shrine:   { glyph: '⌘', color: '#c39bff', name: 'Wayside Shrine',
              blurb: 'Old power, still willing.' },
  chest:    { glyph: '▣', color: '#e8c268', name: 'Cache',
              blurb: 'Somebody buried this and did not come back for it.' },
  relic:    { glyph: '✦', color: '#ffd76a', name: 'Relic',
              blurb: 'An artifact of the old cavalry. It remembers being ridden.' },
  seam:     { glyph: '◌', color: '#dff4ff', name: 'A seam',   // V1155_SEAMS — the exotics' ground; unseen until the exotic is shown
              blurb: 'Something in the ground here that you did not know to look for.' },
  // v10.84 — a red warden is a toll on a writ. The per-stone account
  // (toll, speed, which hall hears) lives in regard.guardianAccount.
  guardian: { glyph: '☗', color: '#ff5566', name: 'Toll-warden',
              blurb: 'A red warden posted where a writ still runs. The tile stays shut until you pay the toll, ride them down, or set to.' },
  waystone: { glyph: '⌂', color: '#9c8f7a', name: 'Waystone',
              blurb: 'A marker. The road goes on.' },
  // v4.50 — THE COMMISSION, STANDING SOMEWHERE.
  //
  // v4.30 brought work to you because of who rides with you, priced it by rank
  // and paid it out — and it resolved in a log line. Its own deferred note said
  // so: *"the work arrives and pays; it does not yet happen anywhere."*
  //
  // This is the anywhere. A taken commission puts its OBSTACLE on the road, and
  // the obstacle is chosen so that **none of the cavalier's six spells can
  // touch it**: a sealed writ, a beast that will not be fought, a name struck
  // from a roll, a dark that is not darkness. You ride to it, and the person
  // riding with you deals with it. If you no longer have them, it tells you
  // whose trade it wants and goes on standing there.
  // v10.87 — the town's errand: a § is either a town's errand (do it once and the press works) or paid work for a trade
  commission: { glyph: '§', color: '#8fd6c8', name: 'An errand',
                blurb: 'A town\'s errand (do it once, then press that town) or paid work for a trade in your riding. Ride onto it.' },
  // v6.51 — THE HARBOUR WAS MISSING FROM THIS TABLE, and the March has been
  // placing harbour objects since v6.43. An object with no entry drew as
  // `undefined.color` — the flaky 41-draw crash — whenever its tile was seen.
  // A harbour is a place: the ferry and the tide live here.
  harbor: { glyph: '⚓', color: '#7fd8ff', name: 'Harbour',
            blurb: 'A harbour. The ferry runs when the tide is in, and the boatwright works the quay.' },
  // v8.70 — THE ROAD UP. In a plane's open country the March's Ω is the way
  // OUT of the plane, up to the March before the next one.
  ascent: { glyph: '↑', color: '#bfe9ff', name: 'The Road Up',
            blurb: 'The long road out of this plane, up to the March. > or ride onto it.' },
  // v10.86 — nests on the March: a barbarian camp, a native village, a bandit
  // lair or a barrow. Red, as Civ drew them. The account lives in nests.js.
  nest: { glyph: '▲', color: '#ff3b3b', name: 'A nest',
          blurb: 'Barbarians keep this place. Their war-bands ride out on a clock and make for the nearest town. Ride onto it to storm it.' },
};

// ---------------------------------------------------------------------------
// GENERATION
// ---------------------------------------------------------------------------
const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Build a March. Deterministic for a given rng stream.
 * @param {() => number} rng   seeded uniform source
 * @param {number} depth       the plane you are ABOUT to descend into (1..9)
 * @param {object} chronicle   for the faction whose writ runs here
 */
export function generateMarch(rng, depth, chronicle, flavor, geo) {   // V1175_GEODESY — `geo`: the plane's relief (geodesy.geoFor); without it, the old blobs
  const pick = (a) => a[Math.floor(rng() * a.length) % a.length];
  // v6.44 — WHAT THE WATER MEANS HERE. The March is a section of a plane,
  // and the plane decides what its water is: molten glass on the Ember
  // Wastes, a still that has not moved on the Rime Expanse, water that
  // drinks light in the Umbral Reach. `flavor` travels with the March so a
  // restored one keeps its reading.
  const _flavor = flavor || waterFlavorFor(null, null);
  const tiles = Array.from({ length: OW_H }, () => new Array(OW_W).fill('plains'));

  // --- 1. a coarse elevation/moisture field, smoothed, then thresholded ----
  // V1175_GEODESY — with a geodesy the field is the plane's own relief, read off its three sheets (so a battle's
  // ground and the map's hills are one shape, and the hydrography below runs down the real slopes); else the blobs.
  const field = geo ? GEODESY.fieldFor(geo, OW_W, OW_H) : Array.from({ length: OW_H }, () => new Array(OW_W).fill(0));
  const blobs = geo ? 0 : 26 + Math.floor(rng() * 14);
  for (let b = 0; b < blobs; b++) {
    const bx = rng() * OW_W, by = rng() * OW_H;
    const br = 4 + rng() * 9, amp = rng() * 2 - 0.7;
    for (let y = 0; y < OW_H; y++) {
      for (let x = 0; x < OW_W; x++) {
        const dx = x - bx, dy = (y - by) * 1.7;   // cells are tall-ish
        field[y][x] += amp * Math.exp(-(dx * dx + dy * dy) / (br * br));
      }
    }
  }
  for (let y = 0; y < OW_H; y++) {
    for (let x = 0; x < OW_W; x++) {
      const v = field[y][x];
      tiles[y][x] = v > 1.05 ? 'mountain'
                  : v > 0.62 ? 'hills'
                  : v > 0.24 ? 'forest'
                  : v > -0.18 ? (rng() < 0.35 ? 'scrub' : 'plains')
                  : v > -0.52 ? 'swamp'
                  : 'water';
    }
  }
  // Deeper planes are drier and harsher; the March degrades as you descend.
  if (depth >= 5) {
    for (let y = 0; y < OW_H; y++)
      for (let x = 0; x < OW_W; x++)
        if (tiles[y][x] === 'plains' && rng() < 0.18 + depth * 0.02) tiles[y][x] = 'sand';
  }

  // v6.43 — THE TIDES. The elevation field scatters water, but scatter is
  // not a country. This pass carves a real hydrography: one guaranteed
  // LAKE, a couple of RIVERS stepping downhill on the very field that made
  // the hills, and FORDS where a river narrows to a wadeable crossing.
  carveWaters(rng, tiles, field);
  if (_flavor && FAR_ARCANA[_flavor.id]) remapFarTerrain(tiles); // V1181_FARTHER

  const passable = (x, y) =>
    x >= 0 && y >= 0 && x < OW_W && y < OW_H && TERRAIN[tiles[y][x]].cost !== null;

  // --- 2. entry (where you arrive) and the descent (where you're going) ----
  const findOpen = (x0, x1) => {
    for (let tries = 0; tries < 900; tries++) {
      const x = x0 + Math.floor(rng() * (x1 - x0));
      const y = 2 + Math.floor(rng() * (OW_H - 4));
      if (passable(x, y)) return [x, y];
    }
    // fall back: carve one
    const x = Math.floor((x0 + x1) / 2), y = Math.floor(OW_H / 2);
    tiles[y][x] = 'plains';
    return [x, y];
  };
  const entry = findOpen(1, 8);
  const exit = findOpen(OW_W - 9, OW_W - 1);

  // --- 3. objects, placed apart, then joined by roads ----------------------
  const objects = [];
  const occupied = new Set();
  const key = (x, y) => y * OW_W + x;
  const place = (kind, near = null, minDist = 5) => {
    for (let tries = 0; tries < 500; tries++) {
      const x = 1 + Math.floor(rng() * (OW_W - 2));
      const y = 1 + Math.floor(rng() * (OW_H - 2));
      if (!passable(x, y) || occupied.has(key(x, y))) continue;
      let ok = true;
      for (const o of objects) {
        if (Math.abs(o.x - x) + Math.abs(o.y - y) < minDist) { ok = false; break; }
      }
      if (!ok) continue;
      if (Math.abs(entry[0] - x) + Math.abs(entry[1] - y) < 3) continue;
      const o = { kind, x, y, used: false };
      objects.push(o);
      occupied.add(key(x, y));
      return o;
    }
    return null;
  };

  // The descent is fixed at the exit; everything else is scattered.
  objects.push({ kind: 'descent', x: exit[0], y: exit[1], used: false });
  occupied.add(key(exit[0], exit[1]));

  // v3.78 - CLAMPED AT BOTH ENDS. `Math.min(depth - 1, 8)` goes NEGATIVE at
  // depth 0, and `PLANES[-1]` is undefined - which threw the moment anything
  // built a March for the first plane from below. It never fired before
  // because nothing did that; overland border crossing does.
  const fi = Math.max(0, Math.min((depth | 0) - 1, PLANES.length - 1));
  const townFaction = chronicle ? chronicle.factionFor(PLANES[fi].id) : null;
  const town = place('town', null, 6);
  if (town) {
    town.faction = townFaction;
    bindTownName(town);
  }

  // v2.49 — HOUSE TOWNS. The Guild Seat is one writ. The other houses
  // keep towns of their own, so the March reads as a political map
  // instead of a single chapter house in empty country.
  const CITY_ENDS = ['Ford', 'Gate', 'March', 'Hold', 'Wick', 'Burgh', 'Staithe'];
  const houses = ((chronicle && chronicle.factions) || []).filter(
    (f) => !townFaction || f.id !== townFaction.id);
  const cityN = Math.min(houses.length, 3 + (rng() < 0.5 ? 1 : 0));
  for (let i = 0; i < cityN; i++) {
    const c = place('city', null, 7);
    if (!c) continue;
    const f = houses[i];
    c.faction = f;
    const stem = (f.name || 'House').replace(/^(House |The Order of |The |Order of )/, '').split(' ')[0];   // v10.86 — "The Order of" is one prefix
    // v10.86 — the name forge, on the same one draw; the stem stays first.
    c.name = forgeTown(hashFromDraw(rng()), stem);
  }

  // A stable stocked from the mounts bred on nearby planes.
  const stableCount = 2 + (rng() < 0.5 ? 1 : 0);
  for (let i = 0; i < stableCount; i++) {
    const s = place('stable', null, 6);
    if (!s) continue;
    // Prefer mounts whose home is at or below this depth — you can buy ahead,
    // but only a little.
    const pool = MOUNTS.filter((m) => m.cost > 0 && m.tier <= Math.min(4, 1 + Math.floor(depth / 2)));
    s.offer = pick(pool.length ? pool : MOUNTS.slice(1));
    s.price = Math.max(4, Math.round(s.offer.cost * (0.8 + rng() * 0.5)));
  }

  for (let i = 0; i < 4 + Math.floor(rng() * 4); i++) {
    const m = place('mine', null, 5);
    if (m) m.amount = 3 + Math.floor(rng() * (3 + depth));
  }
  for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) place('obelisk', null, 6);
  for (let i = 0; i < 2 + Math.floor(rng() * 2); i++) { const s = place('seam', null, 5); if (s) s.units = 1 + Math.floor(rng() * 3); }   // V1155_SEAMS
  for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) {
    const s = place('shrine', null, 6);
    if (s) s.boon = pick(['ward', 'haste', 'empower', 'pyre']);
  }
  for (let i = 0; i < 4 + Math.floor(rng() * 4); i++) {
    const c = place('chest', null, 4);
    if (c) c.essence = 2 + Math.floor(rng() * (4 + depth));
  }
  if (rng() < 0.45 + depth * 0.04) {
    const r = place('relic', null, 6);
    if (r) r.relic = pick(['trailblazer', 'frostplate', 'warspur', 'olive', 'wingtip', 'nightowl', 'divining']);
  }

  // v6.43 — HARBOURS. The FIRST harbour is always a PORT TOWN: the town
  // nearest any big body of water gets its waterfront on that shore — a
  // harbour that is also a town, with a boatwright, a tide, and naval
  // recruits on the quay. A second harbour then stands on another body
  // worth working, a bare quay.
  {
    const bodies = waterBodies({ w: OW_W, h: OW_H, tiles });
    const shoreOf = (b) => b.shore.filter(([sx, sy]) =>
      !occupied.has(key(sx, sy)) && TERRAIN[tiles[sy][sx]] && TERRAIN[tiles[sy][sx]].cost !== null);
    // v6.44 — a harbour is a GLASS DOCK on the Ember Wastes and an ICE QUAY
    // on the Rime Expanse; the names come off the plane's own water.
    const name = () => _flavor.harbours[Math.floor(rng() * _flavor.harbours.length) % _flavor.harbours.length];
    const towns = (objects || []).filter((o) => o.kind === 'town' || o.kind === 'city');
    // The port town: for the biggest body first, the town nearest its shore.
    let portPlaced = null;
    for (const body of bodies) {
      if (portPlaced) break;
      const usable = shoreOf(body);
      if (!usable.length) continue;
      let near = null, nd = 1e9;
      for (const t of towns) {
        for (const [sx, sy] of usable) {
          const d = Math.abs(sx - t.x) + Math.abs(sy - t.y);
          if (d < nd) { nd = d; near = t; }
        }
      }
      const [hx, hy] = usable[Math.floor(rng() * usable.length) % usable.length];
      const h = { kind: 'harbor', x: hx, y: hy, used: false, ferry: true,
                  port: true, town: near, name: name() };
      objects.push(h);
      occupied.add(key(hx, hy));
      portPlaced = h;
    }
    // A second harbour on the biggest body that has none.
    for (const body of bodies) {
      if (objects.filter((o) => o.kind === 'harbor').length >= 2) break;
      if (body.shore.some(([sx, sy]) =>
        objects.some((o) => o.kind === 'harbor' && o.x === sx && o.y === sy))) continue;
      const usable = shoreOf(body);
      if (!usable.length) continue;
      const [hx, hy] = usable[Math.floor(rng() * usable.length) % usable.length];
      const h = { kind: 'harbor', x: hx, y: hy, used: false, ferry: true,
                  port: false, name: name() };
      objects.push(h);
      occupied.add(key(hx, hy));
    }
  }

  // v6.46 — WATER TOWNS. A town that stands on a river, a lake shore, or a
  // harbour wears its water INSIDE its walls — canal towns, ports, coves,
  // boardwalks — and the builder asks which water that is. Tag every town
  // with what it stands on (river / coast / port) and which side the water
  // lies, and GUARANTEE at least one water town in every March — or the
  // whole water axis of the town layout matrix is something the player
  // never sees.
  {
    const isWater = (x, y) => tiles[y] && (tiles[y][x] === 'water' || tiles[y][x] === 'ford');
    const waterNear = (o, rad) => {
      const hits = [];
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const x = o.x + dx, y = o.y + dy;
          if (isWater(x, y)) hits.push([x, y, Math.abs(dx) + Math.abs(dy)]);
        }
      }
      return hits.sort((a, b) => a[2] - b[2]);
    };
    const kindOf = (x, y) => {
      // BFS the connected body: a long thin body is a RIVER, a fat one a
      // COAST. A ford counts as the river it sits in.
      const seen = new Set();
      const stack = [[x, y]];
      seen.add(`${x},${y}`);
      let x0 = x, y0 = y, x1 = x, y1 = y, n = 0;
      while (stack.length && n < 5000) {
        const [cx, cy] = stack.pop();
        n++;
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx;
        if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
        for (const [dx, dy] of NB4) {
          const nx = cx + dx, ny = cy + dy;
          if (!isWater(nx, ny)) continue;
          const k = `${nx},${ny}`;
          if (seen.has(k)) continue;
          seen.add(k);
          stack.push([nx, ny]);
        }
      }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      return (bw <= 3 || bh <= 3) && n >= 8 ? 'river' : 'coast';
    };
    const edgeOf = (o) => {
      const hits = waterNear(o, 2);
      if (!hits.length) return null;
      const [wx, wy] = hits[0];
      if (Math.abs(wx - o.x) >= Math.abs(wy - o.y)) return wx < o.x ? 'w' : 'e';
      return wy < o.y ? 'n' : 's';
    };
    const towns = (objects || []).filter((o) => o.kind === 'town' || o.kind === 'city');
    const portTown = (objects || []).find((o) => o.kind === 'harbor' && o.port && o.town);
    // The port town first — the harbour that was built on its shore is the
    // loudest water claim there is.
    if (portTown && portTown.town && !portTown.town.water) {
      portTown.town.water = 'port';
      portTown.town.waterEdge = edgeOf(portTown.town);
    }
    for (const t of towns) {
      if (t.water) continue;
      const hits = waterNear(t, 2);
      if (hits.length) {
        t.water = kindOf(hits[0][0], hits[0][1]);
        t.waterEdge = edgeOf(t);
      }
    }
    // GUARANTEE — every March shows the whole water axis, not just what
    // chance scattered: at least one town stands on water, and the port
    // town never counts double, so a river town and a coast town are walked
    // into somewhere in every March. Towns are walked DOWN to a free shore
    // of a body of the right shape: a fat lake for a coast town, a thin
    // river for a river town.
    const thinOf = (b) => {
      let x0 = OW_W, y0 = OW_H, x1 = 0, y1 = 0;
      for (const [x, y] of b.cells) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      return (x1 - x0 + 1 <= 3 || y1 - y0 + 1 <= 3);
    };
    const moveToWater = (kind, wantThin) => {
      if (towns.some((t) => t.water === kind)) return;
      const bodies = waterBodies({ w: OW_W, h: OW_H, tiles });
      const shore = [];
      for (const b of bodies) {
        if (b.cells.length < 5) continue;
        if (wantThin != null && thinOf(b) !== wantThin) continue;
        for (const [sx, sy] of b.shore) {
          if (occupied.has(key(sx, sy))) continue;
          const tt = TERRAIN[tiles[sy][sx]];
          if (!tt || tt.cost === null) continue;
          if (towns.some((t) => Math.abs(t.x - sx) + Math.abs(t.y - sy) < 4)) continue;
          shore.push([sx, sy]);
        }
      }
      if (!shore.length) return;
      const [sx, sy] = shore[Math.floor(rng() * shore.length) % shore.length];
      const victim = towns.find((t) => !t.water && t !== (portTown && portTown.town));
      if (!victim) return;
      victim.x = sx; victim.y = sy;
      victim.water = kind;
      victim.waterEdge = edgeOf(victim);
    };
    moveToWater('coast', false);   // a lake shore
    moveToWater('river', true);    // a river bank
  }

  // --- 4. roads: connect entry -> objects -> descent with cheap going -----
  const road = (ax, ay, bx, by) => {
    let x = ax, y = ay, guard = 0;
    while ((x !== bx || y !== by) && guard++ < 400) {
      if (x !== bx && (y === by || rng() < 0.58)) x += Math.sign(bx - x);
      else y += Math.sign(by - y);
      if (tiles[y] && TERRAIN[tiles[y][x]] && TERRAIN[tiles[y][x]].cost === null) {
        tiles[y][x] = 'hills';       // cut a pass through peaks / bridge water
      }
      if (!occupied.has(key(x, y))) tiles[y][x] = 'road';
    }
  };
  // A trunk road entry -> descent, then spurs to about half the objects.
  road(entry[0], entry[1], exit[0], exit[1]);
  for (const o of objects) {
    if (o.kind === 'descent') continue;
    if (rng() < 0.55) road(entry[0], entry[1], o.x, o.y);
  }

  // --- 5. guardians, parked where they are most annoying ------------------
  const guardCount = 2 + Math.floor(depth / 2) + (rng() < 0.4 ? 1 : 0);
  for (let i = 0; i < guardCount; i++) {
    const g = place('guardian', null, 4);
    if (!g) continue;
    g.toll = 3 + Math.floor(rng() * (3 + depth));
    g.threshold = 2 + Math.floor(depth / 3);   // the speed needed to ride it down
  }

  // V1168_LIE_OF_THE_LAND — BACK-JUSTIFYING THE COUNTRY. Douglas, 2026-10-22: "back-justify the topology of the entire
  // planes to situate towns at hard defensible positions (for the most part)". The towns stay where the March put
  // them; the ground round most of them is shaped the way the country already leans (peaks behind where the land is
  // high, water at its corner where water is near, a crown among low hills), sites.justifyTown. It runs after every
  // object and road is placed and draws nothing from the run's stream (a local hash), so nothing moves and no seed
  // changes its world but for that ground; and a shaping that would cost the March a way through is undone.
  {
    let sig = (2166136261 ^ ((depth | 0) * 977)) >>> 0;
    for (const o of objects) sig = Math.imul(sig ^ (((o.x | 0) * 131 + (o.y | 0)) | 0), 16777619) >>> 0;
    const objAt = new Set(objects.map((o) => o.y * OW_W + o.x));
    const free = (cx, cy) => !objAt.has(cy * OW_W + cx) && !(cx === entry[0] && cy === entry[1]) && !(cx === exit[0] && cy === exit[1]);
    const reached = () => {
      const seen = new Uint8Array(OW_W * OW_H);
      const q = [entry[1] * OW_W + entry[0]];
      seen[q[0]] = 1;
      while (q.length) {
        const k = q.pop(), x = k % OW_W, y = (k - x) / OW_W;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!passable(nx, ny)) continue;
          const nk = ny * OW_W + nx;
          if (!seen[nk]) { seen[nk] = 1; q.push(nk); }
        }
      }
      return seen;
    };
    const was = reached();
    const reach = (seen) => objects.every((o) => !was[o.y * OW_W + o.x] || seen[o.y * OW_W + o.x]);
    for (const o of objects) {
      if (o.kind !== 'town' && o.kind !== 'city') continue;
      const res = SITES.justifyTown(tiles, o.x, o.y, SITES.siteHash(`${sig}:${o.x},${o.y}`), free);
      if (res.cells.length && !reach(reached())) SITES.undoJustify(tiles, res);
    }
  }
  const march = {
    w: OW_W, h: OW_H, tiles, objects,
    entry, exit,
    x: entry[0], y: entry[1],
    seen: Array.from({ length: OW_H }, () => new Array(OW_W).fill(false)),
    day: 1,
    depth,
    faction: townFaction,
    unmade: 0,                 // columns eaten from the west by the Unmaking
    log: [],
    flavor: _flavor,
    geo: geo ? GEODESY.storedOf(geo) : null,   // V1175_GEODESY — thirty hex characters, kept in the save (journey MARCH_KEEP)
  };
  nameWaters(march);           // v6.43 — every body of water has a name
  // v6.46 — a water town remembers the NAME of the body it stands on, so
  // the town screen can say "on the Cinder Run" instead of "on some water".
  for (const o of march.objects || []) {
    if ((o.kind !== 'town' && o.kind !== 'city') || !o.water) continue;
    let best = null, bd = 1e9;
    for (const w of march.waters || []) {
      const [cx, cy] = w.label;
      const d = Math.abs(cx - o.x) + Math.abs(cy - o.y);
      if (d < bd) { bd = d; best = w; }
    }
    if (best && bd <= 10) o.waterName = best.name;
  }
  paintRealms(march);
  return march;
}

/**
 * v6.43 — THE NAMED WATERS. Every body of water on the March gets a name
 * and a label point, so the map reads the way a real country does — Gullwater
 * is a lake you crossed, not a blue smudge. A body is a RIVER when it is long
 * and thin (a narrow bounding box and a real length), a SEA when it touches
 * the map edge, a LAKE otherwise. Names are hashed from the body's anchor so
 * a March is the same March every time you ride back into it.
 */
const OCEAN_NAMES = ['the Wide Water', 'the Great Salt', 'the Open Deep', 'the Far Ocean', 'the Endless Water'];

/** v9.10 -- THE OVERLAY STACK: terrain, water kind, resource, road, bridge. */
export const RESOURCE_ICON = {
  plains: { glyph: 'π', name: 'grain' }, forest: { glyph: '♠', name: 'game' },
  hills: { glyph: '▲', name: 'ore' }, mountain: { glyph: '◆', name: 'ore' },
  swamp: { glyph: '≡', name: 'reeds' }, sand: { glyph: '◊', name: 'salt' },
  water: { glyph: '≡', name: 'fish' }, scrub: { glyph: '·', name: 'herbs' },
};
Object.assign(RESOURCE_ICON, FAR_ICONS); // V1181_FARTHER
function cellHash(x, y) { let h = (x * 374761393 + y * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }
export function overlayStack(march, x, y) {
  if (!march || !march.tiles || !march.tiles[y]) return [];
  const id = march.tiles[y][x];
  const t = TERRAIN[id];
  if (!t) return [];
  const layers = [{ layer: 'terrain', id, glyph: t.glyph, color: t.color }];
  const wkind = march.waterKind && march.waterKind[x + ',' + y];
  if (wkind) layers.push({ layer: 'water', kind: wkind });
  const under = march.roadUnder && march.roadUnder[x + ',' + y];
  const baseId = id === 'road' ? (under || 'plains') : id;
  // v9.38 — a RARE showing on this tile stands in place of the common icon:
  // seeded sometimes per layout, hashed per tile (towncraft.js).
  const seedKey = rareSeedKeyForMarch(march);
  const rare = rareAt(seedKey, march.flavor && march.flavor.id, baseId, x, y);
  if (rare) {
    layers.push(adorn({ layer: 'rare', glyph: rare.glyph, name: rare.name, color: rare.color, id: rare.id, of: baseId }, seedKey, x, y, rare));
  } else {
    const res = RESOURCE_ICON[baseId];
    const good = res ? commonGoodAt(march, baseId, x, y) : null;
    if (good) layers.push(adorn({ layer: 'resource', glyph: good.glyph || res.glyph, name: good.name, of: baseId, id: good.id, color: good.color || null }, seedKey, x, y, good));
  }
  if (id === 'road') {
    layers.push({ layer: 'road', glyph: '═' });
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const n = march.tiles[y + dy] && march.tiles[y + dy][x + dx];
      return n === 'water' || n === 'ford';
    });
    if (wet || under === 'water' || under === 'ford') layers.push({ layer: 'bridge', glyph: '╤' });
  }
  return layers;
}
export const PLANE_RESOURCE = { verdure: 'forest', ember: 'sand', rime: 'hills', umbra: 'swamp', aether: 'mountain' };
Object.assign(PLANE_RESOURCE, FAR_PLANE_RESOURCE); // V1181_FARTHER
export function planeOverlayStack(world, x, y, arcana) {
  if (!world || !world.tiles || world.tiles[y][x] !== 0) return [];
  const layers = [{ layer: 'terrain', id: 'floor' }];
  const baseId = PLANE_RESOURCE[arcana] || 'forest';
  // v9.38 — the plane's own rares vein its floors on the same hash rule.
  const seedKey = `plane:${(world && (world.seed | 0)) || 0}:${arcana || ''}`;
  const rare = rareAt(seedKey, arcana || null, baseId, x, y);
  if (rare) {
    layers.push(adorn({ layer: 'rare', glyph: rare.glyph, name: rare.name, color: rare.color, id: rare.id, of: baseId }, seedKey, x, y, rare));
    return layers;
  }
  const good = planeGoodAt(arcana, x, y);
  if (good) layers.push(adorn({ layer: 'resource', glyph: good.glyph, name: good.name, id: good.id, color: good.color || null }, seedKey, x, y, good));
  return layers;
}

export function nameWaters(march) {
  const bodies = waterBodies(march);
  // v6.44 — the names come off the plane's own water: a "lake" on the Ember
  // Wastes is a cooling tarn of glass, a "river" in the Umbral Reach is a
  // black run that drinks light.
  const f = march.flavor || waterFlavorFor(null, null);
  const sea = (b) => b.cells.some(([x, y]) => x <= 0 || y <= 0 || x >= march.w - 1 || y >= march.h - 1);
  const out = [];
  for (const b of bodies) {
    if (b.cells.length < 5) continue;
    let x0 = march.w, y0 = march.h, x1 = 0, y1 = 0;
    for (const [x, y] of b.cells) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const thin = (bw <= 3 || bh <= 3) && b.cells.length >= 8;
    // v9.10 -- a sea grown vast is an OCEAN and is named as one.
    const kind = sea(b) && b.cells.length >= 220 ? 'ocean' : sea(b) ? 'sea' : thin ? 'river' : 'lake';
    const anchor = b.cells[0][0] * 131 + b.cells[0][1] * 17;
    const pool = kind === 'ocean' ? (f.oceans || OCEAN_NAMES) : kind === 'sea' ? f.seas : kind === 'river' ? f.rivers : f.lakes;
    const name = pool[anchor % pool.length];
    const cx = Math.round(b.cells.reduce((n, [x]) => n + x, 0) / b.cells.length);
    const cy = Math.round(b.cells.reduce((n, [, y]) => n + y, 0) / b.cells.length);
    out.push({ id: `w${anchor}`, name, kind, cells: b.cells, label: [cx, cy] });
  }
  march.waters = out;
  march.waterKind = {};
  for (const w of out) for (const [cx, cy] of w.cells) march.waterKind[cx + ',' + cy] = w.kind;
  return march;
}

/** v6.43 — the name of the body of water under a cell, or null. */
export function waterNameAt(march, x, y) {
  if (!march || !march.waters) return null;
  for (const w of march.waters) {
    if (w.cells.some(([cx, cy]) => cx === x && cy === y)) return w;
  }
  return null;
}

/**
 * v4.00 — CARVE THE ROADS OUT OF THE SECTION.
 *
 * *"you failed to create path logic to bust a hole or a tunnel or whatever
 * between sections."* Exactly. `crossBorder` could move the rider between
 * regions and there was nothing on the actual ground to move THROUGH: the
 * March is 78x46 of terrain, and whatever the elevation field put at x=0 is
 * what you rode into. Usually mountain, sometimes water. "The March ends here."
 *
 * This is Pac Wyrm III's connector-corridor pass, with the one adaptation our
 * geometry forces. There the corridors were carved through a shared array
 * along each sub-maze's own mid-row; here two Marches are generated separately
 * and can never see each other, so the ALIGNMENT comes from `seams.js`, which
 * hashes the gate offsets out of the unordered pair of region ids. Both sides
 * compute the same numbers without ever meeting.
 *
 * `gates` is `{left:[y..], right:[y..], up:[x..], down:[x..]}` in tiles.
 *
 * The road is carved as PLAINS three wide where it can be, because a one-tile
 * notch through a mountain range reads as a glitch and a pass reads as a pass.
 * It is then FLOOD-VERIFIED from the entry and, if the flood cannot get there,
 * carved straight to it — a gate you cannot reach from inside is worse than no
 * gate at all.
 */
export function carveMarchGates(march, gates) {
  if (!march || !gates) return march;
  const { w, h, tiles } = march;
  const passable = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h
    && TERRAIN[tiles[y][x]] && TERRAIN[tiles[y][x]].cost !== null;
  const open = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    if (!passable(x, y)) tiles[y][x] = 'plains';
  };
  march.gates = gates;
  march.gateEnds = { left: [], right: [], up: [], down: [] };

  for (const dir of ['left', 'right', 'up', 'down']) {
    const vertical = (dir === 'left' || dir === 'right');
    for (const at of gates[dir] || []) {
      // Three wide: the road, and a shoulder either side where there is room.
      for (const off of [0, -1, 1]) {
        const lane = at + off;
        if (lane < 0 || lane >= (vertical ? h : w)) continue;
        const end = carveGate(dir, lane, w, h, open, passable, Math.floor((vertical ? w : h) * 0.6));
        if (off === 0) march.gateEnds[dir].push({ at, x: end.x, y: end.y });
      }
    }
  }

  // AND IT MUST JOIN THE REST OF THE COUNTRY. A road to a gate that the entry
  // cannot reach is a road nobody will ever ride.
  const reach = new Set();
  const q = [march.entry];
  const key = (x, y) => y * w + x;
  if (passable(march.entry[0], march.entry[1])) reach.add(key(march.entry[0], march.entry[1]));
  while (q.length) {
    const [cx, cy] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!passable(nx, ny) || reach.has(key(nx, ny))) continue;
      reach.add(key(nx, ny));
      q.push([nx, ny]);
    }
  }
  for (const dir of ['left', 'right', 'up', 'down']) {
    for (const g of march.gateEnds[dir]) {
      if (reach.has(key(g.x, g.y))) continue;
      // Straight to the entry, opening as it goes. Deterministic, ugly if it
      // ever fires, and it always works — which is the right trade for a
      // fallback that must never leave a section sealed.
      let x = g.x, y = g.y;
      let guard = 0;
      while ((x !== march.entry[0] || y !== march.entry[1]) && guard++ < w + h) {
        open(x, y);
        if (x !== march.entry[0]) x += Math.sign(march.entry[0] - x);
        else if (y !== march.entry[1]) y += Math.sign(march.entry[1] - y);
      }
      open(x, y);
    }
  }
  return march;
}

/**
 * Voronoi the passable March onto its towns. Each Guild Seat and house
 * town owns the ground nearest it. Borders are derived at draw time.
 */
export function paintRealms(march, force) {
  if (!march) return march;
  if (march.realm && !force) return march;
  const sites = (march.objects || []).filter((o) =>
    (o.kind === 'town' || o.kind === 'city') && o.faction);
  const realm = Array.from({ length: march.h }, () => new Array(march.w).fill(null));
  if (!sites.length) { march.realm = realm; return march; }
  for (let y = 0; y < march.h; y++) {
    for (let x = 0; x < march.w; x++) {
      const t = TERRAIN[march.tiles[y][x]];
      if (!t || t.cost == null) continue;
      let best = sites[0], bd = 1e9;
      for (const s of sites) {
        const d = Math.max(Math.abs(s.x - x), Math.abs(s.y - y));
        if (d < bd) { bd = d; best = s; }
      }
      realm[y][x] = best.faction.id;
    }
  }
  march.realm = realm;
  return march;
}

export function realmOwner(march, x, y) {
  if (!march || !march.realm) return null;
  if (x < 0 || y < 0 || x >= march.w || y >= march.h) return null;
  return march.realm[y][x];
}

export function siteForFaction(march, id) {
  if (!id || !march || !march.objects) return null;
  return march.objects.find((o) => o.faction && o.faction.id === id) || null;
}

// ---------------------------------------------------------------------------
// VISION — a modest radius, widened by obelisks.
// ---------------------------------------------------------------------------
export function revealAround(march, radius) {
  for (let y = march.y - radius; y <= march.y + radius; y++) {
    for (let x = march.x - radius; x <= march.x + radius; x++) {
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const d = Math.max(Math.abs(x - march.x), Math.abs(y - march.y));
      if (d <= radius) march.seen[y][x] = true;
    }
  }
}

export function revealAll(march) {
  for (let y = 0; y < march.h; y++) march.seen[y].fill(true);
}

// ---------------------------------------------------------------------------
// MOVEMENT
// ---------------------------------------------------------------------------
export function moveCost(march, x, y) {
  if (x < 0 || y < 0 || x >= march.w || y >= march.h) return null;
  const t = TERRAIN[march.tiles[y][x]];
  // V1147_WRIGHTS — a way laid by the wrights (wrights.js) costs one step, a bridge over a ford included
  if (t && t.cost != null && march.works && march.works[`${x},${y}`] && (march.works[`${x},${y}`].road | 0) > 0) return 1;
  return t ? t.cost : null;
}

/**
 * v6.43 — THE TIDES. What a step costs, RIDDEN.
 *
 * `moveCost` answers "is this ground passable at all" and is what spawning
 * and routing use. This is the same question asked for a particular mount,
 * and it is where the water opens or stays shut:
 *
 *   · a WATER-kind mount (hippocampus, kelpie, naga, tide-bull …) takes the
 *     deep water at cost 1 — the whole point of riding one;
 *   · every other mount wades a ford at cost 3 but is refused the deep.
 *
 * `kind` is the fodder kind ('water', 'flyer', 'grazer', …).
 */
export function moveCostRidden(march, x, y, kind) {
  if (x < 0 || y < 0 || x >= march.w || y >= march.h) return null;
  const t = TERRAIN[march.tiles[y][x]];
  if (!t) return null;
  // v9.10 -- FLIGHT: a flyer crosses deep water and the peaks at cost;
  // the unmade stays shut to wings -- no air over it to hold them.
  if (kind === 'flyer') {
    if (t.id === 'water' || t.id === 'ford') return 1;
    if (t.id === 'mountain') return 2;
    if (t.id === 'unmade') return null;
    return t.cost;
  }
  if (t.id !== 'water' && t.id !== 'unmade' && march.works && march.works[`${x},${y}`] && (march.works[`${x},${y}`].road | 0) > 0) return 1;   // V1147_WRIGHTS — the way, and the bridge
  if (t.id === 'water') return kind === 'water' ? 1 : null;
  if (t.id === 'ford') return kind === 'water' ? 1 : 3;
  return t.cost;
}

/**
 * v6.43 — THE TIDES self-check. Generates a seeded March and proves the
 * hydrography is real: a lake of eight cells or more, at least one river
 * (a water cell adjacent to dry land on two opposite sides), at least one
 * ford, and a harbour on the water when the biggest body is big enough.
 */
export function selfCheck() {
  const problems = [];
  for (const id of Object.keys(TERRAIN)) {
    const t = TERRAIN[id];
    if (!t.glyph || !t.name || t.cost === undefined) problems.push(`terrain ${id} is not drawable/walkable`);
    if (!terrainTile(id)) problems.push(`terrain ${id} has no raster tile`);
  }
  let seed = 1234567;
  let lake = false, ford = false, harbor = false, waterTown = false;
  for (let i = 0; i < 6; i++) {
    const m = generateMarch(() => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0xffffffff;
    }, 1 + (i % 8), null);
    const bodies = waterBodies(m);
    if (bodies.some((b) => b.cells.length >= 8)) lake = true;
    for (const row of m.tiles) for (const t of row) if (t === 'ford') ford = true;
    if (m.objects.some((o) => o.kind === 'harbor')) harbor = true;
    // v6.46 — every March keeps at least one town on its water, tagged with
    // what it stands on, so the town layouts can be water towns at all.
    const wet = m.objects.filter((o) => (o.kind === 'town' || o.kind === 'city') && o.water);
    if (wet.length) waterTown = true;
    for (const w of wet) {
      if (!['river', 'coast', 'port'].includes(w.water)) {
        problems.push(`a town stood on unknown water ${w.water}`);
      }
    }
  }
  if (!lake) problems.push('no generated March had a lake of 8+ cells');
  if (!ford) problems.push('no generated March had a ford');
  if (!harbor) problems.push('no generated March had a harbour');
  // v6.51 — EVERY KIND THE MARCH PLACES HAS A ROW, so nothing can ever draw
  // as `undefined.color` again. This is the check the harbour crash needed:
  // the object table and the object placements are one contract.
  for (let i = 0; i < 6; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const m = generateMarch(() => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0xffffffff;
    }, 3 + i, null);
    for (const o of m.objects || []) {
      if (!OBJECTS[o.kind]) problems.push(`the March placed kind '${o.kind}' with no OBJECTS row`);
      if (o.kind === 'guardian' && (!(o.toll > 0) || !(o.threshold > 0))) {
        problems.push('a guardian was posted with no toll or speed');
      }
      if ((o.kind === 'town' || o.kind === 'city') && o.faction && !o.name) {
        problems.push('a held town was placed with no name');
      }
    }
  }
  if (!OBJECTS.harbor) problems.push('the harbour has no OBJECTS row after all');
  if (!waterTown) problems.push('no generated March kept a town on its water');

  // v6.44 — THE WATER MEANS SOMETHING HERE. Every arcana's water is a
  // complete flavor: a tint, name pools for every kind of body, a ford word,
  // hull words, a ferry word, a tide word, and a deck for the naval lane.
  for (const id of waterFlavorIds()) {
    const f = waterFlavorFor(id, null);
    if (!f.tint || !f.glyph) problems.push(`the ${id} water has no tint or glyph`);
    if (!(f.lakes && f.lakes.length) || !(f.rivers && f.rivers.length)
      || !(f.seas && f.seas.length)) problems.push(`the ${id} water lacks a name pool`);
    if (!(f.harbours && f.harbours.length)) problems.push(`the ${id} water lacks harbour names`);
    if (!f.fordWord || !(f.hulls && f.hulls.length)
      || !f.ferryWord || !f.tideWord || !f.welcome) {
      problems.push(`the ${id} water lacks its words`);
    }
  }
  // And a flavoured March really wears it: names come off the plane's pools.
  {
    let s2 = 99;
    const m2 = generateMarch(() => {
      s2 = (Math.imul(s2, 1664525) + 1013904223) >>> 0;
      return s2 / 0xffffffff;
    }, 2, null, waterFlavorFor('ember', null));
    if (m2.flavor.id !== 'ember') problems.push('the flavour did not ride the March');
    if (m2.waters.some((w) => w.name === 'Gullwater' || w.name === 'the Salt Run')) {
      problems.push('an ember March wore green-water names');
    }
  }
  return problems;
}

export function objectAt(march, x, y) {
  return march.objects.find((o) => o.x === x && o.y === y && !o.gone) || null;
}

/**
 * The Unmaking advances. Called when a day turns.
 * Columns are eaten from the west — the direction you came from — so the
 * pressure is always "forward, toward the descent".
 */
export function advanceUnmaking(march) {
  march.unmade += 1;
  const col = march.unmade - 1;
  if (col < 0 || col >= march.w) return false;
  // V1147_WRIGHTS — only a WARDED WAY holds (wrights.js): its tile is not unmade, and a rider standing on it is not caught
  const holds = (x, y) => !!(march.works && march.works[`${x},${y}`] && (march.works[`${x},${y}`].road | 0) >= 3);
  for (let y = 0; y < march.h; y++) if (!holds(col, y)) march.tiles[y][col] = 'unmade';
  // Anything standing in the unmade column is gone.
  for (const o of march.objects) if (o.x <= col) o.gone = true;
  return march.x <= col && !holds(march.x, march.y);      // true = the rider was caught
}
