// ============================================================================
// SETTLERS — a wagon of people sent out to found a town. v10.10.
//
// Douglas, 2026-10-14: "if there are fewer towns than planes, or generally a
// lot of sparse territory recently claimed with no towns, existing towns
// under a faction including the player's will intelligently send a settler
// unit to found a town. usually it is guarded like caravans are guarded."
// And: "as with the camel analogue lets get a notional conestoga wagon thing
// for settler so people are comfortable and remember it from sid meier stuff
// (but made different looking enough to be okay to use)".
//
// v9.10's automated settlers CLAIM frontier regions (no unit, every sixth
// season). These FOUND TOWNS in what a house already holds and has left
// empty — the consolidation after the claim. ONE need rule (`settleNeed`)
// for every faction, yours included. The train is a caravan of kind
// 'settlers': caravans.js guards, routes and raids it by caravans' own one
// raid rule; game.js owns the list, the founding and the log. Pure: no game
// state, no DOM.
// ============================================================================

/**
 * THE WAGON — 14×10, facing left: a draught ox leading low, then a bowed
 * canvas tilt on three hoops (the house's livery) with a dark rear pucker,
 * over a plank bed on two spoked wheels drawn as rim and hub. Our own
 * drawing: the covered wagon reads at a glance, but it is not anybody's icon.
 * 'o' ox, 'c' canvas (livery), 'r' hoop/rib, 'd' rear pucker, 'b' bed,
 * 'w' wheel rim, 'h' hub, '.' empty.
 */
export const WAGON = [
  '......rrrrr...',
  '....rcccccccr.',
  '...rccrccrcccd',
  '...rccrccrcccd',
  'oo.rccccccccdd',
  'ooobbbbbbbbbbb',
  '.o.bbbbbbbbbbb',
  '.o.o.www...www',
  '.o.o.whw...whw',
  '.....w.....w..',
];

/** Colours for the wagon's non-livery parts. */
export const WAGON_INK = { o: '#8a6a44', r: '#3a2a1a', d: '#5a4630', b: '#7a5530', w: '#2a2018', h: '#c9a86a' };

/** What it costs a house to send one out, from its own purse; it keeps twice this in reserve first. */
export const SETTLE_COST = { you: 60, rival: 30 };

/** Seasons between one house's trains (one on the road at a time besides). */
export const SETTLE_GAP = 3;

/** Untowned holdings past which territory counts as "a lot of sparse territory". */
export const SPARSE_AT = 3;

/** Days on the road abroad to the new ground. */
export const SETTLE_DAYS = 3;

/**
 * THE ONE NEED RULE, every faction. `units` is the faction's held
 * territory, oldest first (newest last = most recently claimed): each
 * `{ id, plane }`. `towns` is where it already has towns, each `{ id, plane }`:
 * a town with an id marks that unit; a town with no id (a town known only
 * by its plane, as your client towns are) marks its whole plane.
 * Returns `{ why, target }` — the unit to found on — or null.
 *   'planes'  fewer towns than planes held: the first plane with no town
 *   'sparse'  SPARSE_AT or more units with no town: the newest of them
 */
export function settleNeed(units, towns) {
  const U = (units || []).filter((u) => u && u.id != null);
  if (!U.length) return null;
  const T = (towns || []).filter(Boolean);
  const planeHasTown = new Set(T.map((t) => t.plane).filter((p) => p != null));
  const planeCovered = new Set(T.filter((t) => t.id == null).map((t) => t.plane).filter((p) => p != null));
  const unitTowned = new Set(T.map((t) => t.id).filter((i) => i != null));
  const planes = [];
  for (const u of U) if (u.plane != null && !planes.includes(u.plane)) planes.push(u.plane);
  if (T.length < planes.length) {
    const bare = U.find((u) => u.plane != null && !planeHasTown.has(u.plane));
    if (bare) return { why: 'planes', target: bare };
  }
  const empty = U.filter((u) => !unitTowned.has(u.id) && !planeCovered.has(u.plane));
  if (empty.length >= SPARSE_AT) return { why: 'sparse', target: empty[empty.length - 1] };
  return null;
}

/** The settlers' outfit — what a raider takes — scaled by the house. */
export function settlerLoad(power) {
  const p = Math.max(1, power | 0);
  return { coin: 12 + Math.min(24, Math.floor(p / 5)), goods: { grain: 3, timber: 2 } };
}

import { placeWord } from './onomasty.js';   // v10.86 — the name forge
const SYL_A = ['Ash', 'Bram', 'Cold', 'Dun', 'Elm', 'Fen', 'Gar', 'Hal', 'Ire', 'Kes', 'Lan', 'Mor', 'Nor', 'Oak', 'Pell', 'Rook', 'Sal', 'Thorn', 'Wend', 'Yar'];
const SYL_B = ['ford', 'stead', 'wick', 'hold', 'mere', 'ton', 'by', 'well', 'gate', 'combe', 'hithe', 'ley', 'brook', 'thorpe', 'field', 'stow'];

/** A new town's name, from a seed: two parts, procedural. */
export function foundingName(seed) {
  let h = (seed >>> 0) || 1;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  const a = SYL_A[h % SYL_A.length];
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  const b = SYL_B[h % SYL_B.length];
  // v10.86 — the name forge: the forge's heads and tails begin with these
  // twenty and sixteen; one founding in four keeps the old pair.
  if ((h >>> 7) % 4 === 0) return `New ${a}${b}`;
  return `New ${placeWord(h)}`;
}

/** Stable string hash for seeds (FNV-1a). */
export function hashKey(s) {
  let h = 2166136261 >>> 0;
  const t = String(s);
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/** Why the wagons went, in words. */
export function whyWords(why, mine) {
  if (why === 'planes') return mine ? 'a plane you hold has no town' : 'a plane it holds has no town';
  return mine ? 'your new ground stands empty' : 'its new ground stands empty';
}

export function selfCheck() {
  const problems = [];
  if (WAGON.length !== 10 || WAGON.some((r) => r.length !== 14)) problems.push('the wagon is 14x10');
  const all = WAGON.join('');
  if (!all.includes('c') || !all.includes('w') || !all.includes('o')) problems.push('the wagon has a tilt, wheels and an ox');
  // fewer towns than planes: the bare plane
  const a = settleNeed([{ id: 'p1', plane: 'p1' }, { id: 'p2', plane: 'p2' }], [{ id: null, plane: 'p1' }]);
  if (!a || a.why !== 'planes' || a.target.plane !== 'p2') problems.push('settleNeed planes');
  // a lot of sparse territory, recently claimed: the newest empty unit
  const b = settleNeed([{ id: 'r1', plane: 'v' }, { id: 'r2', plane: 'v' }, { id: 'r3', plane: 'v' }, { id: 'r4', plane: 'v' }], [{ id: 'r1', plane: 'v' }]);
  if (!b || b.why !== 'sparse' || b.target.id !== 'r4') problems.push('settleNeed sparse');
  // a plane-wide town covers its plane: no sparse need
  if (settleNeed([{ id: 'v#0', plane: 'v' }, { id: 'v#1', plane: 'v' }, { id: 'v#2', plane: 'v' }, { id: 'v#3', plane: 'v' }], [{ id: null, plane: 'v' }]) !== null) problems.push('settleNeed covered');
  // settled enough: no need
  if (settleNeed([{ id: 'r1', plane: 'v' }, { id: 'r2', plane: 'v' }], [{ id: 'r1', plane: 'v' }]) !== null) problems.push('settleNeed quiet');
  if (settleNeed([], []) !== null) problems.push('settleNeed empty');
  if (foundingName(7) !== foundingName(7) || !/^New [A-Z][a-z]+$/.test(foundingName(7))) problems.push('foundingName');
  return problems;
}
