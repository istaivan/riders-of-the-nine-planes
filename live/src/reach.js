// ============================================================================
// THE REACH — one coherent map, above everything.
//
// v3.50, and it is the largest structural change since the March itself.
//
// ── WHAT WAS WRONG WITH THE OLD GEOGRAPHY ─────────────────────────────────
// Every plane was a standalone 128x88 cave keyed to `depth`, and the Planar
// Reach was ONE small 78x46 overworld regenerated per depth. So:
//
//   * the Reach was tiny, and there was only ever one of it at a time;
//   * planes had no relation to each other beyond an index;
//   * `PLANES[depth % 27]` meant the world's order was an accident of how many
//     times you had gone downstairs;
//   * and the Great Game's lords "held planes" as a SET with no adjacency, so
//     a war could be fought between two houses on opposite ends of creation
//     with nothing in between. Supremacy had no geography, which is another
//     way of saying it had no strategy.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// A REGION LATTICE above both scales. It does not replace the tactical maps —
// `world.js` still grows the cave you ride through and `overworld.js` still
// grows the march you cross. It answers the question neither of them could:
// **what is next to what.**
//
//   THE REACH        a vast lattice (9 x 6 = 54 regions) of connected biomes.
//                    Internally consistent: a salt marsh borders a salt flat,
//                    not a kiln. You can walk from any part of it to any
//                    other, and it is meant to be a long walk.
//
//   EACH PLANE       its own smaller lattice (3 x 3 = 9 regions), likewise
//                    connected and likewise coherent, so a plane is a PLACE
//                    with a near side and a far side rather than a single
//                    randomly-regenerated room.
//
//   THE SEAM         the Reach lies over the planes like a sky. Every Reach
//                    region has a plane BENEATH it, assigned in contiguous
//                    territories, so descending from a given part of the Reach
//                    always lands you in the corresponding part of that plane.
//                    Which part of the Material Plane you arrive in depends on
//                    where you came down — which is the ask, exactly.
//
// ── AND THE POINT OF ALL OF IT ────────────────────────────────────────────
// Adjacency makes the Great Game a strategy rather than a set of numbers. A
// house can only take what it can REACH; a holding is only safe if something
// you hold is next to it; a war has a FRONT. Fission along a contiguity break
// stops being an arbitrary rule and becomes the obvious one: a house that has
// been split in two by a rival is two houses now, whatever the seal says.
//
// ── v4.00: WHAT PAC WYRM III KNEW ─────────────────────────────────────────
//
// Douglas: *"meditate on how pac wyrm iii became multi-maze and perhaps borrow
// its thinking... it seems like we're going in circles and i am not seeing
// multi-section connector corridors on any of this in our game here yet."*
//
// Read back, and it is the right instinct. `worldGenerator.js` in that project
// solved EXACTLY this problem, and it solved it by refusing the thing this
// file had done. Four moves, all of them applicable here:
//
//   1. ONE CONTINUOUS SPACE. Sub-mazes are stamped into a single big array at
//      a pitch, with a `gap` band of wilderness left between them. They are
//      not screens joined by invisible warps; they are neighbourhoods of one
//      country. (`buildWilderness3x3`.)
//   2. CONNECTOR CORRIDORS, THREE WIDE, THAT ACTUALLY LINE UP. Carved along
//      each sub-maze's own mid-row and mid-col, so the trunk road meets the
//      maze's internal tunnel mouths instead of dead-ending against its wall.
//      **Alignment is what makes a seam read as a road rather than a warp.**
//   3. THE WHOLE THING IS TOROIDAL. `wx = x => ((x % W) + W) % W`. Ride far
//      enough west and you come back from the east. Circumnavigation is not a
//      feature there, it is a consequence of never special-casing the edge.
//   4. CONNECTIVITY IS PROVEN BY FLOOD FILL BEFORE THE LAYOUT IS RETURNED,
//      with a deterministic carve that cannot leave anything sealed.
//
// ── WHAT WAS WRONG HERE ───────────────────────────────────────────────────
// This file BARRED about a fifth of its lattice edges and then reopened the
// minimum needed to keep the graph connected. Whole graph, minimum edges —
// which is a fine way to build a maze and a terrible way to build a country.
// Two sections could sit side by side on the map with nothing between them,
// `crossBorder` would answer "nothing crosses between here and there", and the
// player quite correctly concluded the sections were not joined up.
//
// And nothing ever carved a hole in the TACTICAL map to match. Even an
// unbarred edge ran into the wall at the end of the level, because `moveCost`
// returns null past the boundary and nobody ever asked what was on the other
// side. That is the "you failed to create path logic to bust a hole or a
// tunnel or whatever between sections" half of the report, and it was the half
// that actually stopped the player moving.
//
// ── SO, BORROWED ──────────────────────────────────────────────────────────
//
//   * NO BARRED EDGES AT ALL. Every pair of adjacent sections is joined by AT
//     LEAST ONE crossing and often several (`seams.js`, 1..4) — the ask,
//     verbatim: *"there should always be at least one and more often, numerous
//     other connection points"*.
//   * THE LATTICE WRAPS, in both realms. `rx - 1` at zero is `W - 1`, and you
//     can ride round the Reach and come back to where you started.
//   * A CROSSING IS A PLACE, NOT A PERMISSION. `seams.js` turns each edge into
//     GATE OFFSETS agreed by both sides — hashed from the UNORDERED pair, so
//     neither section has to know the other exists — and `world.js` and
//     `overworld.js` CARVE to them. That is Pac Wyrm's alignment rule applied
//     to two maps generated separately instead of stamped into one array.
//   * FLOOD-VERIFIED, and carved straight through when the flood cannot get
//     there. A gate you cannot reach from inside is worse than no gate.
//
// The shape still has channels and corners — biome cost does that work now,
// and it does it without lying about what is next to what.
// ============================================================================

// ---------------------------------------------------------------------------
// SHAPE
// ---------------------------------------------------------------------------

import * as PG from './polyglot.js';
import { assignCountry } from './country.js';   // v8.70 — open country on every plane
import { FAR_BIOMES } from './farther.js'; // V1181_FARTHER

export const REACH_W = 9;
export const REACH_H = 6;
export const PLANE_W = 3;
export const PLANE_H = 3;   // v4.00 — Pac Wyrm's 3x3, and now it wraps

// V1129_REACH_SHAPES_MARKER
// v11.29 — LORE-RATIONALIZED RECTANGULAR PLANE GEOMETRIES
// Replaces rigid 3x3 restriction with authentic aspect ratios derived from each plane's nature:
//   material: 4x2 — wide horizontal east-west horizon of open steppes
//   fire:     2x4 — vertical tectonic rift fissure with rising ash chimneys
//   frost:    3x3 — radial continental ice-shelf plateau
//   shadow:   2x4 — narrow vertical chasm dropping toward the unmade dark
//   verdant:  4x2 — horizontal riverine canopy and ancient root-gallery belt
//   caverns:  4x2 — horizontal mined drift galleries along fault-lines
//   bureau:   3x3 — rigid municipal ledger folio grid
//   nodes:    3x3 — equilateral harmonic crystal matrix
//   seal:     3x3 — heavy square capstone anchoring the cosmos
//   reach:    9x6 — surveyed multidimensional super-lattice
export const PLANE_SHAPES = {
  material: { w: 4, h: 2 },
  fire:     { w: 2, h: 4 },
  frost:    { w: 3, h: 3 },
  shadow:   { w: 2, h: 4 },
  verdant:  { w: 4, h: 2 },
  caverns:  { w: 4, h: 2 },
  bureau:   { w: 3, h: 3 },
  nodes:    { w: 3, h: 3 },
  seal:     { w: 3, h: 3 },
  reach:    { w: 9, h: 6 },
};

/** Biomes of the Reach. Clustered, so the map reads as regions not noise. */
export const REACH_BIOMES = [
  { id: 'downs',   name: 'the Open Downs',      tint: '#8fd694', cost: 1 },
  { id: 'mire',    name: 'the Standing Mire',   tint: '#6a8f6a', cost: 3 },
  { id: 'ashflat', name: 'the Ash Flats',       tint: '#c98f6a', cost: 2 },
  { id: 'rimewold', name: 'the Rime Wold',      tint: '#bfe9ff', cost: 3 },
  { id: 'gloam',   name: 'the Gloaming',        tint: '#8a7ab0', cost: 2 },
  { id: 'saltmarch', name: 'the Salt March',    tint: '#9fd8ff', cost: 3 },
  { id: 'cogwaste', name: 'the Cog Waste',      tint: '#c9a86a', cost: 2 },
  { id: 'thinland', name: 'the Thin Country',   tint: '#c39bff', cost: 4 },
];

/** Biomes within a plane, chosen by the plane's own arcanum. */
export const PLANE_BIOMES = {
  verdure: ['the Green Deep', 'the Root Galleries', 'the Bloomfield'],
  ember:   ['the Cinder Reach', 'the Slagworks', 'the Kiln Floor'],
  rime:    ['the Frost Halls', 'the Blue Ice', 'the Still Water'],
  umbra:   ['the Long Shadow', 'the Hushed Ground', 'the Unlit'],
  aether:  ['the Thin Air', 'the Node Fields', 'the Between'],
  ...FAR_BIOMES, // V1181_FARTHER
};

const ADJ = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function mix(a, b, c) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ b, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ c, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

export function regionId(realm, rx, ry) {
  return `${realm}:${rx},${ry}`;
}

// ---------------------------------------------------------------------------
// BUILDING ONE LATTICE
// ---------------------------------------------------------------------------

function lattice(realm, w, h, seed, biomeFor) {
  const regions = new Map();
  for (let ry = 0; ry < h; ry++) {
    for (let rx = 0; rx < w; rx++) {
      const id = regionId(realm, rx, ry);
      regions.set(id, {
        id, realm, rx, ry,
        biome: biomeFor(rx, ry),
        links: [],
        crossings: [],
        holder: null,     // which lord holds it, set by the Great Game
        strength: 0,
        town: null,
      });
    }
  }

  // v4.00 - NO BARRED EDGES, AND THE GRID WRAPS.
  //
  // Every neighbour on the torus is linked, always. The old code barred a
  // fifth of the edges and then reopened the minimum to keep the graph whole,
  // and that minimum is exactly what made the world feel like a set of rooms:
  // two sections adjacent on the map with nothing crossing between them, and a
  // `crossBorder` that answered "you will have to go round".
  //
  // What varies now is HOW MANY ways there are across a given edge, not
  // whether there are any. `ways` is 1..4 and it is a find in itself: an edge
  // with four passes is a highway and an edge with one is a mountain col.
  //
  // The wrap is the second half, and it is Pac Wyrm's `wx`/`wy` verbatim: the
  // edge is never special-cased, so circumnavigation falls out rather than
  // being implemented.
  const wrapX = (x) => ((x % w) + w) % w;
  const wrapY = (y) => ((y % h) + h) % h;
  for (const r of regions.values()) {
    r.links = [];
    r.ways = {};
    for (const [dx, dy] of ADJ) {
      const nx = wrapX(r.rx + dx), ny = wrapY(r.ry + dy);
      const other = regionId(realm, nx, ny);
      // A 1-wide or 2-tall lattice would otherwise link a region to itself or
      // link the same pair twice. Neither is a place you can ride to.
      if (other === r.id || r.links.indexOf(other) >= 0) continue;
      r.links.push(other);
      // Hashed from the UNORDERED pair so both sides agree without either one
      // having to ask the other. Same rule the gate offsets use in seams.js.
      const lo = r.id < other ? r.id : other;
      const hi = r.id < other ? other : r.id;
      r.ways[other] = 1 + (mix(seed, lo.length * 31 + hi.length,
                               hashStr(lo + '|' + hi)) % 4);
    }
  }
  return regions;
}

/** Cheap string hash, so an edge key can seed a roll. */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * v4.00 — `carveConnected` IS GONE, AND ITS ABSENCE IS THE POINT.
 *
 * It reopened the MINIMUM number of barred edges needed to keep every region
 * reachable. That is the correct algorithm for the problem it was given, and
 * the problem was the wrong one: a country is not a maze that merely has to be
 * solvable. Minimum connectivity is exactly what left two sections side by
 * side on the map with nothing between them.
 *
 * Nothing is barred now, so nothing needs reopening. The lattice is complete
 * on the torus BY CONSTRUCTION, which is a stronger guarantee than a flood
 * fill can give after the fact — and the self-check still walks the whole
 * graph, because a guarantee nobody checks is a comment.
 */

// ---------------------------------------------------------------------------
// THE WHOLE MAP
// ---------------------------------------------------------------------------

/**
 * @param {number} seed    the run seed
 * @param {Array}  planes  PLANES from data.js
 */
export function buildReach(seed, planes, realmShapes = null) { // V1131_GEOMETRY
  const layout = { realmShapes };
  const regions = new Map();

  // --- the Reach itself, with clustered biomes ---------------------------
  // Biome by nearest seeded centre, so a biome is a REGION of the map rather
  // than a per-cell roll: a salt march borders a salt march.
  const centres = REACH_BIOMES.map((b, i) => ({
    b,
    cx: mix(seed, i, 11) % REACH_W,
    cy: mix(seed, i, 23) % REACH_H,
  }));
  const reachBiome = (rx, ry) => {
    let best = centres[0], bd = Infinity;
    for (const c of centres) {
      const d = Math.abs(c.cx - rx) + Math.abs(c.cy - ry) + (mix(seed, rx * 7 + ry, c.b.id.length) % 3);
      if (d < bd) { bd = d; best = c; }
    }
    return best.b.id;
  };
  for (const [id, r] of lattice('reach', REACH_W, REACH_H, seed ^ 0x5f3a, reachBiome)) {
    regions.set(id, r);
  }
  // v6.43 — THE TIDES. The Salt March is the sea's own biome, and a region
  // of it is a SEABOARD: it wears a sea-name, and a house-to-house war fought
  // over it turns naval. This is the water of the Reach — not a barrier,
  // but a ground the houses fight differently on.
  for (const r of regions.values()) {
    if (r.realm === 'reach' && r.biome === 'saltmarch') r.seaboard = true;
  }

  // --- the planes beneath, in contiguous territories ----------------------
  // Each plane owns a contiguous pair of Reach regions. Assigned by walking
  // the Reach in boustrophedon order so territories are neighbours on the map
  // as well as neighbours in the list, which is what makes descending from
  // "over there" land you somewhere genuinely else.
  // GROWN THROUGH THE LINKS, NOT WALKED IN ORDER.
  //
  // The first version walked the Reach boustrophedon and cut the list into
  // equal slices. That gives territories contiguous in the LIST and not on the
  // MAP: barred edges cut them into pieces, and the self-check found three
  // scattered territories on the first seed it tried. A territory that is in
  // two halves means descending from "over there" can land you on a completely
  // different plane than the one you were standing over, which defeats the
  // whole seam.
  //
  // So it is a Voronoi grown over the actual graph: seeds spread across the
  // map, then a multi-source flood along LINKS. Contiguity is then a property
  // of the construction rather than a hope.
  const reachIds = [...regions.keys()];
  const seeds = [];
  for (let i = 0; i < planes.length; i++) {
    let pick = null;
    for (let t = 0; t < 60 && !pick; t++) {
      const cand = reachIds[mix(seed, i * 97 + t, 5) % reachIds.length];
      if (!seeds.includes(cand)) pick = cand;
    }
    seeds.push(pick || reachIds[i % reachIds.length]);
  }
  const queue = [];
  seeds.forEach((rid, i) => {
    const r = regions.get(rid);
    r.beneath = planes[i].id;
    r.beneathIndex = 0;
    queue.push(rid);
  });
  let qi = 0;
  while (qi < queue.length) {
    const cur = regions.get(queue[qi++]);
    for (const n of cur.links) {
      const nr = regions.get(n);
      if (!nr || nr.beneath) continue;
      nr.beneath = cur.beneath;
      nr.beneathIndex = (cur.beneathIndex | 0) + 1;
      queue.push(n);
    }
  }
  // Anything the flood could not reach (an island behind bars) takes the
  // plane of whatever it does touch.
  for (const r of regions.values()) {
    if (r.beneath) continue;
    const n = r.links.map((x) => regions.get(x)).find((x) => x && x.beneath);
    r.beneath = n ? n.beneath : planes[0].id;
    r.beneathIndex = n ? (n.beneathIndex | 0) + 1 : 0;
  }

  // --- each plane's own lattice ------------------------------------------
  for (const plane of planes) {
    const names = PLANE_BIOMES[plane.arcana] || PLANE_BIOMES.aether;
    const pseed = mix(seed, plane.id.length * 977, plane.id.charCodeAt(0) || 7);
    const biomeFor = (rx, ry) => names[(rx + ry) % names.length];
    const { w: pw, h: ph } = shapeOf(layout, plane.id);
    for (const [id, r] of lattice(plane.id, pw, ph, pseed, biomeFor)) {
      r.plane = plane.id;
      r.arcana = plane.arcana;
      regions.set(id, r);
    }
  }

  // --- the seam: descents and ascents ------------------------------------
  // A Reach region drops into the part of the plane that lies under it. The
  // mapping is deterministic and spread, so the two Reach regions above a
  // plane do not both land in the same corner of it.
  for (const r of regions.values()) {
    if (r.realm !== 'reach' || !r.beneath) continue;
    // v3.78 - MORE THAN ONE WAY DOWN, and the number is itself a find.
    //
    // One descent per Reach region made every section of the Reach a corridor
    // with a single door, which is neither interesting to cross nor plausible:
    // a stretch of country the size of a march would have several ways into
    // the plane beneath it. Up to SIX, with each extra one rarer than the
    // last, so a six-mouthed region is a genuine discovery and most are two.
    const { w: pw, h: ph } = shapeOf(layout, r.beneath);
    const cells = pw * ph;
    const roll = mix(seed, r.rx * 101, r.ry * 7) % 100;
    // 1:38  2:30  3:17  4:9  5:4  6:2 - decreasing rarity, as asked.
    const howMany = roll < 38 ? 1 : roll < 68 ? 2 : roll < 85 ? 3
                  : roll < 94 ? 4 : roll < 98 ? 5 : 6;
    const used = new Set();
    for (let m = 0; m < Math.min(howMany, cells); m++) {
      const k = (r.beneathIndex * 3 + mix(seed, r.rx + m * 13, r.ry + m * 29)) % cells;
      const px = k % pw, py = Math.floor(k / pw) % ph;
      const into = regionId(r.beneath, px, py);
      if (!regions.has(into) || used.has(into)) continue;
      used.add(into);
      r.crossings.push({ to: into, kind: 'descent' });
      regions.get(into).crossings.push({ to: r.id, kind: 'ascent' });
    }
    if (!used.size) continue;
  }
  // Any plane region nothing lands in still needs a way UP, or a rider who
  // walks there overland is stranded.
  for (const r of regions.values()) {
    if (r.realm === 'reach' || r.crossings.length) continue;
    const above = [...regions.values()].find((x) => x.realm === 'reach' && x.beneath === r.realm);
    if (!above) continue;
    r.crossings.push({ to: above.id, kind: 'ascent' });
  }

  // --- TOWNS, which are what the Great Game is actually about -------------
  //
  // v3.54. A region is ground; a TOWN is the thing on it that produces, pays
  // and can be taken. Placed sparsely and coherently: the Reach carries most
  // of them (it is the settled country), the planes carry a few, and no two
  // sit adjacent, so a town is a destination rather than a texture.
  {
    const all = [...regions.values()];
    const taken = new Set();
    for (const r of all) {
      const roll = mix(seed, r.rx * 71 + r.ry, r.realm.length * 13) % 100;
      const want = r.realm === 'reach' ? 34 : 18;
      if (roll >= want) continue;
      if (r.links.some((n) => taken.has(n))) continue;   // never two in a row
      taken.add(r.id);
      r.town = {
        // A town is a FACTIONAL UNIT: it has a holder, it yields, and both the
        // player and every rival house can take it.
        name: null,                 // named by the caller, which knows the tongue
        holder: null,               // lord id, or 'you'
        size: roll < 6 ? 'seat' : (roll < 16 ? 'town' : 'chapter'),
        yield: 1 + (roll % 3),
        regard: 0,
        key: `${r.id}#town`,
      };
    }
  }

  const out = {
    seed,
    regions,
    reachSize: REACH_W * REACH_H,
    realmShapes: Object.fromEntries(['reach', ...planes.map(p => p.id)].map(id => [id, shapeOf(layout, id)])),
    planeIds: planes.map((p) => p.id),
  };
  // v8.70 — THE COUNTRY. Which sections of each plane are open land (grown by
  // the March's generator) and which stay maze, and the towns that stand in
  // them. Decided here, from the seed, so every caller — the game, the save
  // loader, every harness — sees the same country. See country.js.
  out.country = assignCountry(out, seed);
  return out;
}

// ---------------------------------------------------------------------------
// READING THE MAP
// ---------------------------------------------------------------------------

export function regionAt(map, id) {
  return (map && map.regions.get(id)) || null;
}

/**
 * v4.00 — THE LATTICE'S SHAPE, per realm, so a caller can wrap correctly.
 *
 * The Reach and a plane are different sizes, and both wrap. Anything that
 * needs to answer "what is west of here" has to know which grid it is on.
 */
export function shapeOf(map, realm) {
  // Existing geography wins over today's defaults. A saved 3x3 country must
  // keep its southern row and wrap, even after new worlds became rectangular.
  if (map && map.regions && typeof map.regions.values === 'function') {
    let w = 0, h = 0;
    for (const r of map.regions.values()) if (r.realm === realm) {
      w = Math.max(w, (r.rx | 0) + 1); h = Math.max(h, (r.ry | 0) + 1);
    }
    if (w && h) return { w, h };
  }
  const saved = map && map.realmShapes && map.realmShapes[realm];
  if (saved && Number.isInteger(saved.w) && Number.isInteger(saved.h)
      && saved.w > 0 && saved.h > 0 && saved.w <= 54 && saved.h <= 54) {
    return { w: saved.w, h: saved.h };
  }
  if (realm === 'reach') return { w: REACH_W, h: REACH_H };
  if (PLANE_SHAPES && PLANE_SHAPES[realm]) return PLANE_SHAPES[realm];
  return { w: PLANE_W, h: PLANE_H };
}

/** Persist geometry independently of release defaults; no live Map in the save. */
export function saveShapes(map) {
  const realms = new Set(map && map.regions ? [...map.regions.values()].map(r => r.realm) : []);
  return Object.fromEntries([...realms].map(id => [id, shapeOf(map, id)]));
}

/** Old saves kept a seed and release version, not the region graph. */
export function shapesFromSave(saved, planes) {
  if (saved && saved.realmShapes) return saved.realmShapes;
  const version = String((saved && saved.v) || '').match(/^(\d+)\.(\d+)/);
  const legacy = !version || +version[1] < 11 || (+version[1] === 11 && +version[2] < 29);
  const shapes = Object.fromEntries(planes.map(p => [p.id, legacy ? { w: 3, h: 3 } : shapeOf(null, p.id)]));
  // A journey resumed under 11.29/30 may carry an older world's coordinates.
  // Preserve evidenced legacy rows/columns; never discard their owners.
  const keys = [saved && saved.regionId, ...Object.keys((saved && saved.marchBook) || {}),
    ...(((saved && saved.greatGame) || {}).lords || []).flatMap(l => l.holdings || []),
    ...(((saved && saved.ascent) || {}).holdings || []).flatMap(h => [h.regionId, ...(h.regions || [])])];
  for (const key of keys) {
    const m = typeof key === 'string' && /^([^:]+):(\d+),(\d+)$/.exec(key);
    if (!m || !shapes[m[1]]) continue;
    const shape = shapes[m[1]], x = +m[2], y = +m[3];
    if ((x >= shape.w || y >= shape.h) && x < 3 && y < 3) shapes[m[1]] = { w: 3, h: 3 };
  }
  return shapes;
}

/**
 * WHAT IS IN THAT DIRECTION — with the wrap, always.
 *
 * This is the function the whole of v4.00 hangs off. There is no "nothing is
 * over there": on a torus every direction has a neighbour, and riding west off
 * the western edge of the Reach brings you in from the east. Circumnavigation
 * is a consequence of that and not a feature bolted beside it.
 */
export function neighbourIn(map, id, dir) {
  const r = regionAt(map, id);
  if (!r) return null;
  const { w, h } = shapeOf(map, r.realm);
  const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  if (!d) return null;
  const nx = ((r.rx + d[0]) % w + w) % w;
  const ny = ((r.ry + d[1]) % h + h) % h;
  const other = regionId(r.realm, nx, ny);
  return other === id ? null : other;
}

/** The four neighbours by direction, for `seams.gatesFor`. */
export function neighboursByDir(map, id) {
  return {
    left: neighbourIn(map, id, 'left'),
    right: neighbourIn(map, id, 'right'),
    up: neighbourIn(map, id, 'up'),
    down: neighbourIn(map, id, 'down'),
  };
}

/** How many ways across a given lattice edge. Never fewer than one. */
export function waysBetween(map, fromId, toId) {
  const r = regionAt(map, fromId);
  return (r && r.ways && r.ways[toId]) || 1;
}

export function neighboursOf(map, id, { crossRealm = false } = {}) {
  const r = regionAt(map, id);
  if (!r) return [];
  const out = r.links.slice();
  if (crossRealm) for (const c of r.crossings) out.push(c.to);
  return out;
}

/** Every region of one realm. */
export function regionsOf(map, realm) {
  return [...map.regions.values()].filter((r) => r.realm === realm);
}

/**
 * Shortest overland path, or null. Cross-realm hops are allowed only when
 * asked for, because "how far is that across the Reach" and "how do I get to
 * that plane" are different questions.
 */
export function pathBetween(map, fromId, toId, opts = {}) {
  if (fromId === toId) return [fromId];
  const seen = new Map([[fromId, null]]);
  const q = [fromId];
  while (q.length) {
    const cur = q.shift();
    for (const n of neighboursOf(map, cur, opts)) {
      if (seen.has(n)) continue;
      seen.set(n, cur);
      if (n === toId) {
        const path = [n];
        let step = cur;
        while (step != null) { path.unshift(step); step = seen.get(step); }
        return path;
      }
      q.push(n);
    }
  }
  return null;
}

/** How cumbersome a crossing is, in march-days. Deliberately not free. */
export function travelCost(map, fromId, toId) {
  const a = regionAt(map, fromId);
  const b = regionAt(map, toId);
  if (!a || !b) return Infinity;
  if (a.realm !== b.realm) return 2;
  const biome = REACH_BIOMES.find((x) => x.id === b.biome);
  const cost = biome ? biome.cost : 2;
  // v5.45 - AND A WELL-TRAVELLED BORDER IS CHEAPER, which the kernel has
  // known since v4.10 and nothing had ever asked it. Several ways across is a
  // busier border and worth a day; roads already worn take another. The twin
  // is the flat figure this used to return, so a missing module changes
  // nothing but the texture.
  const ways = (b.links || []).length;
  const roads = b.road ? 1 : 0;
  return PG.crossingDays(cost, ways, roads, () => 1 + cost);
}

/** Is `id` adjacent to anything in `held`? The whole basis of the war. */
export function bordersAny(map, id, held) {
  const set = held instanceof Set ? held : new Set(held || []);
  for (const n of neighboursOf(map, id)) if (set.has(n)) return true;
  return false;
}

/** The regions a holder could attack next: theirs, and what touches them. */
export function frontierOf(map, held) {
  const set = held instanceof Set ? held : new Set(held || []);
  const out = new Set();
  for (const id of set) {
    for (const n of neighboursOf(map, id)) if (!set.has(n)) out.add(n);
  }
  return [...out];
}

/**
 * v10.80 — one stake, both purses.
 * The chronicle names this claim as ¤100. A house keeps twice that in hand
 * before it spends, the reserve a wagon already keeps. The beat is every
 * sixth season. A town is still the wagon, not this claim.
 */
export const CLAIM_STAKE = 100;
export function claimFrontier(map, held, claimed, purse, season) {
  if (!map || ((season | 0) % 6) !== 3) return null;
  if ((purse | 0) < CLAIM_STAKE * 2) return null;
  const taken = claimed && typeof claimed.has === 'function' ? claimed : null;
  const frontier = frontierOf(map, held).filter((id) => !taken || !taken.has(id));
  if (!frontier.length) return null;
  return { id: frontier[0], cost: CLAIM_STAKE };
}

/**
 * Split a holding into CONTIGUOUS lobes.
 *
 * This is what makes fission an obvious rule instead of an arbitrary one: a
 * house whose lands have been cut in two by a rival IS two houses now,
 * whatever the seal says, and the cadet branch takes the far lobe.
 */
export function lobesOf(map, held) {
  const set = new Set(held instanceof Set ? [...held] : (held || []));
  const lobes = [];
  while (set.size) {
    const start = set.values().next().value;
    const lobe = [];
    const stack = [start];
    set.delete(start);
    while (stack.length) {
      const cur = stack.pop();
      lobe.push(cur);
      for (const n of neighboursOf(map, cur)) {
        if (set.has(n)) { set.delete(n); stack.push(n); }
      }
    }
    lobes.push(lobe);
  }
  return lobes.sort((a, b) => b.length - a.length);
}

/** A readable name for a region. */
export function nameOf(map, id, planes) {
  const r = regionAt(map, id);
  if (!r) return 'nowhere';
  if (r.realm === 'reach') {
    if (r.seaboard) {
      const SEA_NAMES = ['the Gull Roads', 'the Salt Straits', 'the Long Sound',
        'the Brine Reach', 'the Tern Channel', 'the Tide Rack'];
      return SEA_NAMES[hashStr(r.id) % SEA_NAMES.length];
    }
    const b = REACH_BIOMES.find((x) => x.id === r.biome);
    return b ? b.name : 'the Reach';
  }
  const plane = (planes || []).find((p) => p.id === r.realm);
  return `${r.biome}${plane ? ', ' + plane.name : ''}`;
}


// ---------------------------------------------------------------------------
// ARRIVAL — the blind jump, and the thing that ends it
// ---------------------------------------------------------------------------

/**
 * WHERE A CROSSING PUTS YOU, and it is not up to you.
 *
 * v3.50. Every way off a plane is a BLIND JUMP. You know you are going down,
 * or through a moongate, or into a rift; you do not know where you will come
 * out. That is the honest reading of the fiction the game already had — a
 * stanchion is a fixed point in a structure nobody has mapped, and the Guild's
 * whole business is pretending otherwise.
 *
 * The methods differ in how wild they are, and that difference IS the choice:
 *
 *   descent  `>`  the sanctioned way. Lands in the plane beneath, biased
 *                 toward the part under you, but not reliably so.
 *   ascent   `<`  back into the Reach, somewhere over the plane you left.
 *   moongate `0`  Ultima's register: it throws you, and the moons decide how
 *                 far. Anywhere in the target plane, and it may not be the
 *                 plane you expected.
 *   ley      `~`  unsanctioned. Anywhere at all. The Guild denies it exists
 *                 and this is why.
 *
 * `roll` is a 0..1 uniform from the caller's seeded rng, so an arrival is
 * reproducible for a given run.
 */
/** The plane a sanctioned stair opens from this region. The banner reads the same one. */
export function planeOf(map, fromId) {   // V1164_PLANE_AHEAD
  const from = regionAt(map, fromId);
  if (!from) return null;
  return from.realm === 'reach' ? (from.beneath || null) : (from.realm || null);
}

// V1240_TRUE_ARRIVALS - knobs: setMoongateStride(false) restores the any-plane throw of 12.39;
// setLeyPlanes(false) lets a rift land on the Reach again; setSectionArrival(false) (read in
// game.crossBorder) restores every plane section counting as a fresh plane arrival.
let STRIDE_ON = true, LEY_PLANES_ON = true, SECTION_ON = true;
export function setMoongateStride(v) { STRIDE_ON = !!v; return STRIDE_ON; }
export function moongateStrideOn() { return STRIDE_ON; }
export function setLeyPlanes(v) { LEY_PLANES_ON = !!v; return LEY_PLANES_ON; }
export function setSectionArrival(v) { SECTION_ON = !!v; return SECTION_ON; }
export function sectionArrivalOn() { return SECTION_ON; }

export function arrivalFor(map, fromId, method, roll, planes) {
  const from = regionAt(map, fromId);
  if (!from) return null;
  const r = typeof roll === 'function' ? roll : () => roll || 0;

  const pick = (list) => (list.length ? list[Math.floor(r() * list.length) % list.length] : null);

  if (method === 'descent') {
    const planeId = planeOf(map, fromId);   // V1164_PLANE_AHEAD
    const cells = regionsOf(map, planeId);
    if (!cells.length) return null;
    // Biased, not fixed: the sanctioned stair mostly puts you where it should.
    const under = from.crossings.find((c) => c.kind === 'descent');
    if (under && r() < 0.55) return under.to;
    return pick(cells).id;
  }

  if (method === 'ascent') {
    const planeId = planeOf(map, fromId);   // V1164_PLANE_AHEAD
    const above = regionsOf(map, 'reach').filter((x) => x.beneath === planeId);
    return (pick(above) || pick(regionsOf(map, 'reach')) || {}).id || null;
  }

  if (method === 'moongate') {
    // The moons throw you across the sky, not down a stair. V1240_MOONGATE_STRIDE:
    // the throw is the lore's own stride - 1-4 planes deeper than the plane you
    // stand on, blind within that plane; at the floor of the world it throws back
    // up. (12.39 picked any plane in the book: a first-plane gate landed a new
    // rider on plane 48 while the log said one plane at a stride.)
    const ids = (planes || []).map((p) => p.id);
    let target = null;
    if (STRIDE_ON && ids.length > 1) {
      const cur = ids.indexOf(planeOf(map, fromId));
      if (cur >= 0) {
        const stride = 1 + Math.floor(r() * 4);
        let ti = Math.min(ids.length - 1, cur + stride);
        if (ti === cur) ti = Math.max(0, cur - stride);
        if (ti !== cur) target = ids[ti];
      }
    }
    if (!target) target = ids.length ? ids[Math.floor(r() * ids.length) % ids.length] : from.realm;
    const cells = regionsOf(map, target);
    return (pick(cells) || {}).id || null;
  }

  // The rift. Anywhere. That is the entire objection to it. V1240_LEY_PLANES:
  // anywhere ON A PLANE - a Reach cell with a plane level built over it was
  // neither place, and read to the rider as a glitch, not a rift.
  const all = [...map.regions.values()].filter((x) => x.id !== fromId && (!LEY_PLANES_ON || x.realm !== 'reach'));
  return (pick(all) || {}).id || null;
}

// ---------------------------------------------------------------------------
// THE FOLDING OF THE REACH
// ---------------------------------------------------------------------------

/**
 * THE LATE PRIVILEGE: arriving where you MEANT to.
 *
 * The blind jump above is how travel works for everybody, for the whole of the
 * early and middle game, and it is the reason the Reach feels vast: you cannot
 * simply go somewhere, you can only set off. The Fold is the answer to that,
 * and it is deliberately the most gated thing in the game.
 *
 * THE SHAPE OF THE PRIVILEGE, stated so it does not drift:
 *
 *   * It is not a spell, an item, or a purchase. It is a STANDING — the Reach
 *     folds for people the Reach has reason to know.
 *   * It costs essence every time, and the cost rises with the distance, so
 *     even a folder plans.
 *   * It is never available at the stirrup, and never for free.
 *
 * The three gates, all of which must hold:
 *
 *   RUNG        seated or better. Somebody has to have entered you in a
 *               register before the Reach will fold to your convenience.
 *   READING     wards loosened. You cannot fold what you have not read, and
 *               the stanchion inscriptions are the reading.
 *   COIN OF THE REALM  essence, scaled by how far you are asking to go.
 *
 * Returns `{ ok, to, cost, why }`. A refusal always says which gate failed,
 * because a late privilege that will not explain itself is a bug report.
 */
export const FOLD_RUNG = 2;        // seated
export const FOLD_WARDS = 3;       // stanchions loosened
export const FOLD_BASE = 8;        // essence, before distance

export function foldCost(map, fromId, toId) {
  const path = pathBetween(map, fromId, toId, { crossRealm: true });
  const steps = path ? path.length - 1 : 12;
  return FOLD_BASE + steps * 2;
}

export function canFold(ctx = {}) {
  if ((ctx.rung | 0) < FOLD_RUNG) {
    return { ok: false, why: 'The Reach does not fold for the unseated. Hold ground first.' };
  }
  if ((ctx.wards | 0) < FOLD_WARDS) {
    return { ok: false,
             why: `You have read ${ctx.wards | 0} wards. The Fold wants ${FOLD_WARDS}. `
                + 'You cannot fold what you have not read.' };
  }
  return { ok: true, why: 'The Reach will fold for you.' };
}

export function fold(map, fromId, toId, ctx = {}) {
  const gate = canFold(ctx);
  if (!gate.ok) return { ok: false, to: null, cost: 0, why: gate.why };
  const cost = foldCost(map, fromId, toId);
  if ((ctx.essence | 0) < cost) {
    return { ok: false, to: null, cost,
             why: `The fold wants ${cost} essence. You have ${ctx.essence | 0}.` };
  }
  if (!regionAt(map, toId)) {
    return { ok: false, to: null, cost, why: 'There is no such place to fold to.' };
  }
  return {
    ok: true, to: toId, cost,
    why: 'The Reach folds, and you step across it rather than through it.',
  };
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const planes = [
    { id: 'material', name: 'Material', arcana: 'verdure' },
    { id: 'fire', name: 'Fire', arcana: 'ember' },
    { id: 'frost', name: 'Frost', arcana: 'rime' },
    { id: 'shadow', name: 'Shadow', arcana: 'umbra' },
    { id: 'nodes', name: 'Nodes', arcana: 'aether' },
  ];

  for (const seed of [1, 7, 99, 4242]) {
    const map = buildReach(seed, planes);

    // THE REACH IS WHOLE. An unreachable region would seed a house nobody can
    // fight and a parcel nobody can visit.
    const reachIds = regionsOf(map, 'reach').map((r) => r.id);
    if (reachIds.length !== REACH_W * REACH_H) {
      problems.push(`seed ${seed}: the Reach has ${reachIds.length} regions, wanted ${REACH_W * REACH_H}`);
    }
    if (lobesOf(map, reachIds).length !== 1) {
      problems.push(`seed ${seed}: the Reach is in ${lobesOf(map, reachIds).length} pieces`);
    }

    // AND SO IS EVERY PLANE.
    for (const p of planes) {
      const ids = regionsOf(map, p.id).map((r) => r.id);
      const { w: pw, h: ph } = shapeOf(map, p.id);
      if (ids.length !== pw * ph) {
        problems.push(`seed ${seed}: ${p.id} has ${ids.length} regions, wanted ${pw * ph}`);
      }
      if (lobesOf(map, ids).length !== 1) {
        problems.push(`seed ${seed}: ${p.id} is not internally connected`);
      }
    }

    // EVERY PLANE REGION HAS A WAY UP, or a rider who walks there is stranded.
    for (const p of planes) {
      for (const r of regionsOf(map, p.id)) {
        if (!r.crossings.length) problems.push(`seed ${seed}: ${r.id} has no way out`);
      }
    }

    // EVERY REACH REGION HAS SOMETHING BENEATH IT.
    for (const r of regionsOf(map, 'reach')) {
      if (!r.beneath) problems.push(`seed ${seed}: ${r.id} is over nothing`);
    }

    // A PLANE'S TERRITORY IS CONTIGUOUS IN THE REACH — descending from "over
    // there" must be a different part of the same plane, not a different plane.
    for (const p of planes) {
      const above = regionsOf(map, 'reach').filter((r) => r.beneath === p.id).map((r) => r.id);
      if (above.length && lobesOf(map, above).length > 2) {
        problems.push(`seed ${seed}: ${p.id}'s territory is scattered over the Reach`);
      }
    }

    // TRAVEL IS POSSIBLE AND NOT FREE.
    const a = reachIds[0], b = reachIds[reachIds.length - 1];
    const path = pathBetween(map, a, b);
    if (!path) problems.push(`seed ${seed}: no way across the Reach`);
    else if (path.length < 3) problems.push(`seed ${seed}: the Reach crosses in ${path.length} steps — not vast`);
    else {
      let cost = 0;
      for (let i = 1; i < path.length; i++) cost += travelCost(map, path[i - 1], path[i]);
      if (cost <= path.length) problems.push(`seed ${seed}: crossing the Reach costs nothing extra`);
    }

    // AND A PLANE CAN BE REACHED FROM THE REACH.
    const anyPlane = regionsOf(map, 'fire')[0];
    if (!pathBetween(map, reachIds[0], anyPlane.id, { crossRealm: true })) {
      problems.push(`seed ${seed}: a plane could not be reached from the Reach at all`);
    }
    // BUT NOT WITHOUT CROSSING THE SEAM.
    if (pathBetween(map, reachIds[0], anyPlane.id)) {
      problems.push(`seed ${seed}: a plane was walked into overland, with no descent`);
    }

    // THE WAR HAS A FRONT.
    const held = new Set(reachIds.slice(0, 3));
    const front = frontierOf(map, held);
    if (!front.length) problems.push(`seed ${seed}: a holding has no frontier at all`);
    if (front.some((id) => held.has(id))) problems.push(`seed ${seed}: the frontier included own ground`);
    for (const id of front) {
      if (!bordersAny(map, id, held)) problems.push(`seed ${seed}: a frontier region borders nothing held`);
    }

    // AND A CUT HOLDING IS TWO HOLDINGS.
    const far = [reachIds[0], reachIds[reachIds.length - 1]];
    if (lobesOf(map, far).length !== 2) {
      problems.push(`seed ${seed}: two opposite corners read as one contiguous holding`);
    }

    // v6.43 — THE TIDES. The sea is on the map: at least one Reach region is
    // a seaboard, and it wears a sea-name rather than a land one.
    const seaboard = regionsOf(map, 'reach').filter((r) => r.seaboard);
    if (!seaboard.length) problems.push(`seed ${seed}: the Reach has no seaboard at all`);
    else {
      const seaNames = seaboard.map((r) => nameOf(map, r.id, planes));
      if (seaNames.some((n) => /Downs|Mire|Flats|Wold|Gloaming|Waste|Thin/.test(n))) {
        problems.push(`seed ${seed}: a seaboard region wore a land name`);
      }
    }
    const unders = new Set();
    for (const r of regionsOf(map, 'reach')) {
      if (planeOf(map, r.id) !== r.beneath) problems.push(`seed ${seed}: the stair from ${r.id} is not the plane under it`);
      const to = arrivalFor(map, r.id, 'descent', () => 0, planes);
      const dest = regionAt(map, to);
      if (!dest || dest.realm !== planeOf(map, r.id)) problems.push(`seed ${seed}: the stair from ${r.id} opened another plane`);
      unders.add(r.beneath);
    }
    if (unders.size !== planes.length) problems.push(`seed ${seed}: the stretches do not sit over every plane`);
    const home = regionsOf(map, 'material')[0];
    if (!home || planeOf(map, home.id) !== 'material') problems.push(`seed ${seed}: a plane section forgot the plane it is`);
  }

  // THE BLIND JUMP LANDS YOU SOMEWHERE REAL, AND NOT ALWAYS THE SAME PLACE.
  {
    const map = buildReach(5, planes);
    const from = regionsOf(map, 'reach')[0];
    let n = 0;
    const seen = new Set();
    for (const method of ['descent', 'ascent', 'moongate', 'ley']) {
      const hits = new Set();
      for (let i = 0; i < 40; i++) {
        let k = i;
        const roll = () => { k = (k * 1103515245 + 12345) >>> 0; return (k % 1000) / 1000; };
        const to = arrivalFor(map, from.id, method, roll, planes);
        if (!to) { problems.push(`${method} arrived nowhere`); break; }
        if (!regionAt(map, to)) { problems.push(`${method} arrived at a region that does not exist`); break; }
        hits.add(to);
        n += 1;
      }
      if (hits.size < 2) problems.push(`${method} always lands in exactly one place - it is not a blind jump`);
      seen.add(hits.size);
    }
    if (!n) problems.push('no arrival was resolved at all');
    // A descent must land IN A PLANE, never back in the Reach.
    let k2 = 77;
    const roll2 = () => { k2 = (k2 * 1103515245 + 12345) >>> 0; return (k2 % 1000) / 1000; };
    for (let i = 0; i < 20; i++) {
      const to = arrivalFor(map, from.id, 'descent', roll2, planes);
      if (regionAt(map, to).realm === 'reach') {
        problems.push('going downstairs left you in the Reach');
        break;
      }
    }
    // And an ascent must land in the Reach, never deeper.
    for (let i = 0; i < 20; i++) {
      const p0 = regionsOf(map, 'fire')[0];
      const to = arrivalFor(map, p0.id, 'ascent', roll2, planes);
      if (regionAt(map, to).realm !== 'reach') {
        problems.push('climbing out did not reach the Reach');
        break;
      }
    }
  }

  // THE FOLD IS GATED, COSTED, AND EXPLAINS ITS REFUSALS.
  {
    const map = buildReach(9, planes);
    const a = regionsOf(map, 'reach')[0].id;
    const b = regionsOf(map, 'fire')[0].id;

    const early = fold(map, a, b, { rung: 0, wards: 9, essence: 999 });
    if (early.ok) problems.push('an unseated rider folded the Reach');
    if (!/unseated/i.test(early.why)) problems.push('the fold refused a cavalier without saying why');

    const unread = fold(map, a, b, { rung: 3, wards: 0, essence: 999 });
    if (unread.ok) problems.push('a rider who has read no wards folded the Reach');
    if (!/ward/i.test(unread.why)) problems.push('the fold refused for wards without saying so');

    const broke = fold(map, a, b, { rung: 3, wards: 9, essence: 0 });
    if (broke.ok) problems.push('the fold was free');
    if (!broke.cost) problems.push('the fold quoted no price');

    const good = fold(map, a, b, { rung: 3, wards: 9, essence: 999 });
    if (!good.ok) problems.push(`a qualified rider could not fold: ${good.why}`);
    else if (good.to !== b) problems.push('the fold did not arrive where it was aimed');
    else if (good.cost <= FOLD_BASE) problems.push('folding across realms cost no more than folding next door');

    // Distance must matter, or the privilege is a teleport.
    const near = foldCost(map, a, neighboursOf(map, a)[0]);
    const far = foldCost(map, a, b);
    if (!(far > near)) problems.push('folding far cost no more than folding near');
  }

  // TOWNS EXIST, ARE SPREAD OUT, AND CAN BE HELD.
  {
    const map = buildReach(12, planes);
    const towns = [...map.regions.values()].filter((r) => r.town);
    if (!towns.length) problems.push('a world with no towns at all');
    if (towns.length > map.regions.size * 0.5) problems.push('every other region is a town');
    for (const t of towns) {
      // v8.70 — the rule is the LATTICE'S roll: a town the open country stood
      // up (`founded`) may neighbour another, because a section of open
      // country is a whole overland map with several towns in it anyway.
      if (!t.town.founded && neighboursOf(map, t.id).some((n) => regionAt(map, n).town && !regionAt(map, n).town.founded)) {
        problems.push('two towns sit adjacent - a town is meant to be a destination');
        break;
      }
      if (!t.town.size || !t.town.yield) problems.push('a town with no size or no yield');
      if (t.town.holder !== null) problems.push('a town began already held');
    }
    // The Reach carries more of them than the planes do: it is settled country.
    const inReach = towns.filter((t) => t.realm === 'reach').length;
    if (!inReach) problems.push('the Reach has no towns in it');
    // v8.70 — AND EVERY PLANE HAS OPEN COUNTRY WITH A TOWN IN IT.
    for (const p of planes) {
      const open = regionsOf(map, p.id).filter((r) => r.country === 'open');
      if (!open.length) problems.push(`${p.id} has no open country`);
      if (open.some((r) => !r.town)) problems.push(`${p.id} has open country without a town`);
      if (!regionsOf(map, p.id).some((r) => r.country === 'maze')) problems.push(`${p.id} has no maze left`);
    }
  }

  // DETERMINISM: the same seed is the same world.
  const m1 = buildReach(31, planes);
  const m2 = buildReach(31, planes);
  const key = (m) => [...m.regions.values()].map((r) => `${r.id}/${r.biome}/${r.links.join('+')}`).join(';');
  if (key(m1) !== key(m2)) problems.push('the same seed built two different worlds');
  // v10.80 — one stake, both purses. Twice the chronicle's ¤100, on the sixth-season beat.
  {
    const map = buildReach(12, planes);
    const heldId = regionsOf(map, 'reach')[0].id;
    const held = new Set([heldId]);
    const poor = claimFrontier(map, held, new Set(), 199, 3);
    const coin = claimFrontier(map, held, new Set(), 200, 3);
    const chest = claimFrontier(map, held, new Set(), 200, 3);
    const off = claimFrontier(map, held, new Set(), 500, 4);
    const blocked = claimFrontier(map, held, new Set(frontierOf(map, held)), 500, 3);
    if (poor) problems.push('a purse under twice the stake claimed frontier');
    if (!coin || coin.cost !== 100 || coin.id === heldId) problems.push('a solvent purse did not stake ¤100 of frontier');
    if (!chest || chest.id !== coin.id || chest.cost !== coin.cost) problems.push('the chest and the coin did not stake the same ground');
    if (off) problems.push('a claim fired off the sixth-season beat');
    if (blocked) problems.push('ground already claimed was offered again');
  }
  return problems;
}
