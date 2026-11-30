// ============================================================================
// THE LATTICE, ASKED IN ZIG — v5.42.
//
// ── WHAT WAS WRONG ────────────────────────────────────────────────────────
// `zig/reach.zig` is a complete, tested, no-allocation implementation of every
// bulk question the Great Game asks about ground: how far, how many pieces, how
// wide a frontier, how many towns, and whether the map is one connected thing
// at all. It compiles. It ships. `pkg-zig/zig_module.wasm` carries all ten of
// its exports into the player's browser on every load.
//
// Nothing has ever called one of them.
//
// The v3.62 "peristaltic sweep" wrote a bridge for six of the ten and then
// nothing called the bridge either, so `reachDistance`, `reachLobes`,
// `reachFrontier` and `reachWhole` sat in `polyglot.js` for eight versions as
// declarations. And the four it did NOT bridge included `reach_hold` — the one
// that says who holds what — which means that even if something had called the
// six, every region's holder was still 0xFFFF and every answer would have been
// about an empty board.
//
// Six uncalled, four uncallable, and a comment above them explaining at length
// why Zig was the right language for the job.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// The join. `reach.js` owns the map and answers with CONTENTS — the list of
// frontier regions, the actual lobes. Zig answers with COUNTS over a flat
// copy, with no allocation and no rebuild per call. Those are different
// questions and both are wanted, so this module does not replace `reach.js`;
// it puts the cheap question in front of the dear one.
//
//     if (lobeCount(map, held, house) > 1) { ...then walk the lobes in JS }
//
// The gate is the common case and it is now a bitset walk in wasm; the walk
// behind it only runs when the answer is interesting. That is a real saving
// and, much more importantly, it is a real CROSS-CHECK: `tools/lattice_parity`
// drives both sides over every house of every seed and fails if they ever
// disagree. Two independent implementations that must agree is worth more than
// either of them alone, and it is the only reason a second implementation is
// ever justified.
//
// ── FAIL-SOFT, LIKE EVERY OTHER GRAFT ─────────────────────────────────────
// Every reader takes the JS twin as a thunk and calls it when the module is
// absent, late, or has not been loaded with this map. Nothing here can make
// the game depend on wasm; the worst a missing module can do is make the
// answer slower.
// ============================================================================

import {
  reachLoad, reachHold, reachDistance, reachLobes, reachFrontier,
  reachWhole, reachBorders, reachHoldings, reachTowns, watEdgeHash,
} from './polyglot.js';
import {
  regionAt, neighboursOf, frontierOf, lobesOf, bordersAny, pathBetween,
} from './reach.js';

/** Nobody. Matches `reach.zig`'s NONE. */
export const NO_HOUSE = 0xFFFF;

/**
 * What the module currently believes.
 *
 * Deliberately module-level rather than hung off the map: there is ONE Zig
 * module with ONE lattice in it, and pretending otherwise by storing a handle
 * per map would let two maps quietly overwrite each other's upload and leave
 * the reader with no way to notice. `loadedFor` is the guard — every reader
 * checks that the lattice in wasm is the one being asked about, and falls to
 * the twin when it is not.
 */
let loadedFor = null;          // the map object last uploaded
let indexOf = new Map();       // region id -> flat index
let houseIndex = new Map();    // house id -> small integer
let uploaded = false;

/** Has the module got this map? Readers use it; so does the harness. */
export function isLoaded(map) {
  return uploaded && loadedFor === map;
}

/**
 * THE BORDER HASH, in WebAssembly text. v5.48.
 *
 * A border is identified by the UNORDERED pair of the regions it joins, so the
 * hash must give the same answer whichever way round it is asked. `wat/mix.wat`
 * exists to settle exactly this kind of arithmetic — in WAT there is no signed
 * shift by accident, because `i32.mul` IS wrapping multiply and there is no
 * other kind — and it was compiled, proved, and in no package until now.
 */
/**
 * The run's seed, for anything that hashes. Set by `loadLattice` so the border
 * keys of one world differ from another's — which is what the seed argument
 * was for, and what the two-argument bridge was silently throwing away.
 */
let latticeSeed = 0;
export function seedFor() { return latticeSeed >>> 0; }
export function setLatticeSeed(s) { latticeSeed = (s | 0) >>> 0; }

export function borderKey(a, b) {
  const lo = Math.min(indexFor(a), indexFor(b));
  const hi = Math.max(indexFor(a), indexFor(b));
  if (lo < 0) return -1;
  const n = watEdgeHash(seedFor(), lo, hi);
  return n || ((lo * 73856093) ^ (hi * 19349663)) >>> 0;
}

/** The flat index of a region, or -1. */
export function indexFor(id) {
  const i = indexOf.get(id);
  return i === undefined ? -1 : i;
}

/** The small integer a house is known by inside the module, or NO_HOUSE. */
export function houseFor(id) {
  const i = houseIndex.get(id);
  return i === undefined ? NO_HOUSE : i;
}

/**
 * UPLOAD THE MAP.
 *
 * Call once per world. Returns true if the module took it; false is not an
 * error, it is "no module today" and every reader below already handles it.
 *
 * The realm byte follows `reach.zig`: 0 is the Reach, a plane is its index
 * plus one. That is why `planeIds` is wanted — a plane's identity has to
 * survive the trip as a NUMBER, and inventing one here that the caller does
 * not share would make the two sides disagree about which plane is which
 * without either of them being wrong.
 */
export function loadLattice(map) {
  uploaded = false;
  loadedFor = null;
  indexOf = new Map();
  if (!map || !map.regions) return false;

  const regions = [...map.regions.values()];
  regions.forEach((r, i) => indexOf.set(r.id, i));

  // `reachLoad` builds its own id -> index table from exactly this array and
  // writes `reach_set` per region, so it is handed the regions themselves
  // rather than a translation. One place that knows the wire format is better
  // than two that must agree about it.
  //
  // NOTE, honestly: `reach_set` takes a realm byte and `reachLoad` collapses
  // every plane to 1. No reader in `reach.zig` looks at `realm` today, so this
  // costs nothing — but it is a field the module stores and cannot use, and if
  // a per-realm question is ever added this is where it will be wrong.
  if (!reachLoad(regions)) return false;

  loadedFor = map;
  uploaded = true;
  return true;
}

/**
 * TELL THE MODULE WHO HOLDS WHAT.
 *
 * `lords` is anything with `{ id, holdings }` where holdings is a Set or array
 * of region ids. Call after every turn that moves ground; the module keeps no
 * history and an out-of-date holder table is worse than none, because it
 * answers confidently.
 *
 * Returns the number of regions written, so a caller can assert it moved as
 * much ground as it thought it did.
 */
export function holdLattice(map, lords) {
  if (!isLoaded(map)) return 0;
  houseIndex = new Map();
  let n = 0;

  // Everybody starts unheld. A region that changed hands to nobody would
  // otherwise keep its last owner forever.
  for (const [, i] of indexOf) reachHold(i, NO_HOUSE);

  (lords || []).forEach((lord, li) => {
    if (!lord) return;
    const key = lord.id || lord.name;
    if (key == null) return;
    houseIndex.set(key, li);
    const held = lord.holdings instanceof Set ? lord.holdings : new Set(lord.holdings || []);
    for (const id of held) {
      const i = indexOf.get(id);
      if (i === undefined) continue;
      if (reachHold(i, li)) n += 1;
    }
  });
  return n;
}

// ---------------------------------------------------------------------------
// THE READERS. Every one takes the map it is asking about, so a stale upload
// can never answer for a map it does not describe.
// ---------------------------------------------------------------------------

/**
 * How many contiguous pieces a house's ground falls into.
 *
 * This is the gate in front of the expensive question. `greatgame.js` splits a
 * house that has been cut in two, and the split needs the CONTENTS of the
 * lobes — but only ever after asking whether there is more than one, which is
 * the cheap half and the answer almost every turn.
 */
export function lobeCount(map, held, houseKey) {
  const h = houseFor(houseKey);
  if (isLoaded(map) && h !== NO_HOUSE) {
    const n = reachLobes(h, () => -1);
    if (n >= 0) return n;
  }
  return lobesOf(map, held).length;
}

/** How many regions a house could attack. No frontier, no war. */
export function frontierCount(map, held, houseKey) {
  const h = houseFor(houseKey);
  if (isLoaded(map) && h !== NO_HOUSE) {
    const n = reachFrontier(h, () => -1);
    if (n >= 0) return n;
  }
  return frontierOf(map, held).length;
}

/** How many regions a house holds. */
export function holdingCount(map, held, houseKey) {
  const h = houseFor(houseKey);
  if (isLoaded(map) && h !== NO_HOUSE) {
    const n = reachHoldings(h, () => -1);
    if (n >= 0) return n;
  }
  return held instanceof Set ? held.size : (held || []).length;
}

/** How many towns stand on a house's ground. */
export function townCount(map, held, houseKey) {
  const h = houseFor(houseKey);
  if (isLoaded(map) && h !== NO_HOUSE) {
    const n = reachTowns(h, () => -1);
    if (n >= 0) return n;
  }
  let n = 0;
  for (const id of (held instanceof Set ? held : new Set(held || []))) {
    const r = regionAt(map, id);
    if (r && r.town) n += 1;
  }
  return n;
}

/** Is `id` on that house's frontier? */
export function onFrontier(map, id, held, houseKey) {
  const h = houseFor(houseKey);
  const i = indexFor(id);
  if (isLoaded(map) && h !== NO_HOUSE && i >= 0) {
    const n = reachBorders(i, h, () => -1);
    if (n >= 0) return n === 1;
  }
  return bordersAny(map, id, held);
}

/**
 * Steps between two regions, or -1.
 *
 * -1 is UNREACHABLE and 0 is "you are already there". `reach.zig`'s own
 * comment makes the point that a caller who cannot tell those apart will march
 * an army to where it is standing, so the twin below returns the same two
 * answers rather than a convenient null.
 */
export function stepsBetween(map, a, b) {
  const ia = indexFor(a), ib = indexFor(b);
  if (isLoaded(map) && ia >= 0 && ib >= 0) {
    const n = reachDistance(ia, ib, () => -2);
    if (n !== -2 && n !== null) return n;
  }
  if (a === b) return 0;
  const path = pathBetween(map, a, b);
  return path ? path.length - 1 : -1;
}

/**
 * IS THE LATTICE ONE PIECE OVER ITS LINKS ALONE?
 *
 * ── AND WHY THIS IS TWO FUNCTIONS AND NOT ONE ─────────────────────────────
 * `reach.zig` calls this "is the whole lattice one piece?" and its comment
 * says a map with an island is a broken map, because a house would be seeded
 * where nobody can fight it. That is the right thing to want. It is also NOT
 * what `reach_whole` can answer on this game's board, and the first run of
 * `tools/lattice_parity` is what found out:
 *
 *     crossRealm = false : a walk from region 0 reaches  54 of 135
 *     crossRealm = true  : a walk from region 0 reaches 135 of 135
 *
 * A region's `links` never leave its realm — the hops between the Reach and a
 * plane live in `crossings`, and `reachLoad` has no field to put them in. So
 * the module is told about twenty-eight separate islands and correctly reports
 * that they are not one piece. Had anything called `reach_whole` in the eight
 * versions since v3.62, it would have declared EVERY map broken, on every
 * seed, forever.
 *
 * The honest repair is not to make the module agree with a question it was
 * never given the data for. It is to say which question each side answers:
 * this one is the module's, `worldWhole` below is the game's, and the parity
 * harness now compares like with like.
 */
export function linksWhole(map) {
  if (isLoaded(map)) {
    const n = reachWhole(() => -1);
    if (n >= 0) return n === 1;
  }
  return wholeTwin(map, false);
}

/**
 * IS THE WORLD ONE PIECE — crossings included?
 *
 * This is the question that means something: can a rider get from anywhere to
 * anywhere at all. JS only, and it will stay JS only until the wire format
 * grows a place to put a crossing.
 */
export function worldWhole(map) {
  return wholeTwin(map, true);
}

/**
 * The JS twin. `crossRealm` picks which of the two questions above is being
 * asked, and there is no default — a caller that has not decided which one it
 * wants is a caller about to compare two different things.
 */
export function wholeTwin(map, crossRealm) {
  if (!map || !map.regions || !map.regions.size) return true;
  const all = [...map.regions.keys()];
  const seen = new Set([all[0]]);
  const q = [all[0]];
  while (q.length) {
    const cur = q.pop();
    for (const n of neighboursOf(map, cur, { crossRealm: !!crossRealm })) {
      if (seen.has(n)) continue;
      seen.add(n);
      q.push(n);
    }
  }
  return seen.size === all.length;
}

/** One line for the devnotes: which side answered, and about how much. */
export function latticeLine(map) {
  if (!isLoaded(map)) {
    return 'the lattice is answered in JavaScript — the Zig module is not loaded';
  }
  return `the lattice is answered in Zig: ${indexOf.size} regions, `
       + `${houseIndex.size} houses, no allocation`;
}

export function selfCheck() {
  const out = [];

  // A fake map, small enough to reason about: two pieces of two, deliberately
  // NOT connected, so `wholeTwin` has something to fail on.
  const mk = (ids) => ({
    planeIds: ['p'],
    regions: new Map(ids.map((r) => [r.id, r])),
  });
  const split = mk([
    { id: 'a', realm: 'p', links: ['b'], crossings: [] },
    { id: 'b', realm: 'p', links: ['a'], crossings: [] },
    { id: 'c', realm: 'p', links: ['d'], crossings: [] },
    { id: 'd', realm: 'p', links: ['c'], crossings: [] },
  ]);
  if (wholeTwin(split, false)) out.push('a map in two pieces was reported whole');

  const joined = mk([
    { id: 'a', realm: 'p', links: ['b'], crossings: [] },
    { id: 'b', realm: 'p', links: ['a', 'c'], crossings: [] },
    { id: 'c', realm: 'p', links: ['b'], crossings: [] },
  ]);
  if (!wholeTwin(joined, false)) out.push('a connected map was reported broken');

  // With no module loaded EVERY reader must still answer, from the twin.
  loadedFor = null; uploaded = false; indexOf = new Map(); houseIndex = new Map();
  const held = new Set(['a', 'b']);
  if (lobeCount(joined, held, 'nobody') !== 1) out.push('lobeCount twin is wrong');
  if (frontierCount(joined, held, 'nobody') !== 1) out.push('frontierCount twin is wrong');
  if (holdingCount(joined, held, 'nobody') !== 2) out.push('holdingCount twin is wrong');
  if (townCount(joined, held, 'nobody') !== 0) out.push('townCount twin counted a town');
  if (!onFrontier(joined, 'c', held, 'nobody')) out.push('onFrontier twin missed a border');
  if (onFrontier(joined, 'a', new Set(['c']), 'nobody')) {
    out.push('onFrontier twin invented a border');
  }

  // The distance twin, and the distinction the Zig comment insists on.
  if (stepsBetween(joined, 'a', 'a') !== 0) out.push('a region is not zero steps from itself');
  if (stepsBetween(joined, 'a', 'c') !== 2) out.push('a-c should be two steps');
  if (stepsBetween(split, 'a', 'c') !== -1) out.push('across a break should be -1, not a number');

  // Two lobes, counted.
  if (lobeCount(split, new Set(['a', 'b', 'c', 'd']), 'nobody') !== 2) {
    out.push('a holding in two pieces did not count as two lobes');
  }

  // A reader must never answer from a STALE upload. Pretend a different map is
  // loaded and check the readers fall back rather than lying.
  loadedFor = joined; uploaded = true;
  if (isLoaded(split)) out.push('a stale upload claimed to describe another map');

  loadedFor = null; uploaded = false;
  if (indexFor('a') !== -1) out.push('indexFor answered after the upload was dropped');
  if (houseFor('x') !== NO_HOUSE) out.push('houseFor invented a house');

  return out;
}

export default { loadLattice, holdLattice, lobeCount, frontierCount, linksWhole, worldWhole, selfCheck };
