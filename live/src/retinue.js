// ============================================================================
// THE RETINUE — where an NPC army actually comes from.
//
// v3.54. The board could already take ground, break, be ruined and combine,
// but a house's strength was ONE NUMBER (`power`) that grew from holdings and
// shrank from war. Nobody was IN the army. So the question the design kept
// asking — *how do NPC armies mesh with subinfeudation, and how do commanders
// aggregate under their feudal leaders* — had no answer, because there were no
// commanders.
//
// ── THE MODEL, IN ONE PARAGRAPH ───────────────────────────────────────────
// A house does not have an army. A house has PEOPLE WHO OWE IT SERVICE, and an
// army is what turns up when it calls them. Each of those people is a rival
// (former) cavalier with a social rank, holding ground of their own, with their
// own opinion of their liege. They may hold sub-vassals in turn. What a house
// can put in the field is therefore a question about loyalty, distance and
// rank — not a stat.
//
// ── WHY THAT IS THE SAME SYSTEM AS THE PLAYER'S ASCENT ────────────────────
// It is deliberately the mirror of `squads.js` and `ascent.js`. The player
// promotes a follower, gives them a unit, and detaches them to hold ground; an
// NPC lord enfeoffs a captain, who brings lances and holds a region. Same
// ladder, same rules, opposite ends — which is what makes a rival legible.
// You know what they are doing because it is what you are doing.
//
// ── THE THREE THINGS THAT DECIDE A MUSTER ─────────────────────────────────
//   RANK      a higher vassal owes more and brings more, but is likelier to
//             have opinions about being called.
//   DISTANCE  service is owed where it can be walked to. A vassal four regions
//             from the front is a vassal who arrives after it.
//   LOYALTY   a grudge is a reason to be busy. This is the seam a player can
//             work: a rival house with a sour vassal is a house that fields
//             less than its paper strength says.
//
// The last is the important one. It is what makes the Great Game playable from
// inside a roguelike: you cannot beat a house's army, but you can be the reason
// a third of it does not show up.
// ============================================================================

import { pathBetween, regionAt } from './reach.js';
import { givenName as forgeGiven, roadWord } from './onomasty.js';   // v10.86 — the name forge

/** How far service will actually walk. Beyond this, they arrive late. */
export const MUSTER_REACH = 3;

/** Sub-vassals under sub-vassals under vassals. Three deep and no further. */
export const MAX_DEPTH = 3;

/**
 * The ranks a vassal can hold, small to large. Deliberately the FOOT ladder
 * rather than the peerage: these are people who ride, not people who sit.
 */
export const VASSAL_RANKS = [
  { id: 'serjeant',  name: 'serjeant',       lances: 2,  owes: 1.0, pride: 0 },
  { id: 'bannerman', name: 'banneret',       lances: 4,  owes: 0.9, pride: 1 },
  { id: 'knight',    name: 'knight of the road', lances: 6, owes: 0.85, pride: 2 },
  { id: 'castellan', name: 'castellan',      lances: 9,  owes: 0.8, pride: 3 },
  { id: 'marcher',   name: 'marcher-captain', lances: 13, owes: 0.7, pride: 5 },
];

export function rankById(id) {
  return VASSAL_RANKS.find((r) => r.id === id) || VASSAL_RANKS[0];
}

function mix(a, b, c) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ b, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ c, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

const NAMES = ['Ferrow', 'Haldane', 'Quist', 'Marrow', 'Emberly', 'Tance',
               'Vaux', 'Rill', 'Ossery', 'Kessel', 'Drane', 'Pell'];

/**
 * Enfeoff a captain under a liege.
 *
 * A captain is a FORMER CAVALIER — somebody who did what the player is doing
 * and stopped, or was stopped. That is not flavour: it is why they have a rank
 * at all, why they hold ground, and why a fallen one can be hired by you
 * (see `greatgame.fallen` and `folk.fallenAsFolk`).
 */
export function makeVassal(seed, liegeId, depth = 0, holds = null) {
  const r = mix(seed, liegeId.length * 31, depth * 7 + 3);
  // Deeper in the chain means smaller. A marcher-captain does not answer to a
  // banneret.
  const ceiling = Math.max(1, VASSAL_RANKS.length - depth);
  const rank = VASSAL_RANKS[r % ceiling];
  return {
    id: `${liegeId}/v${(r % 9973)}`,
    name: `${forgeGiven(r >>> 5, undefined, NAMES)} of the ${((r >>> 11) & 3) === 0 ? NAMES[(r >>> 13) % NAMES.length] : roadWord(r >>> 11)} road`,
    rankId: rank.id,
    liege: liegeId,
    depth,
    holds,                       // a region id, or null for a landless captain
    lances: rank.lances,
    // How they feel about being called. Starts neutral-warm; the player can
    // move it, and a fallen liege sours it hard.
    loyalty: 6 + ((r >>> 17) % 5),
    grudge: 0,
    vassals: [],
  };
}

/** Build a house's retinue: captains, and captains under captains. */
export function enfeoff(seed, lord, holdings = []) {
  const land = [...(holdings || [])];
  const out = [];
  const n = Math.max(1, Math.min(5, 1 + Math.floor((lord.power | 0) / 14)));
  for (let i = 0; i < n; i++) {
    const holds = land.length ? land[i % land.length] : null;
    const v = makeVassal(mix(seed, i, 17), lord.id, 0, holds);
    // A senior captain gets people of their own. This is subinfeudation: the
    // liege does not know these men, and cannot call them directly.
    const sub = rankById(v.rankId).pride >= 2 ? 1 + (mix(seed, i, 41) % 2) : 0;
    for (let j = 0; j < sub; j++) {
      v.vassals.push(makeVassal(mix(seed, i * 7 + j, 53), v.id, 1, holds));
    }
    out.push(v);
  }
  return out;
}

/** Everybody in a chain, flattened, with their depth. */
export function chainOf(vassals, depth = 0, out = []) {
  for (const v of vassals || []) {
    if (depth > MAX_DEPTH) break;
    out.push(v);
    chainOf(v.vassals, depth + 1, out);
  }
  return out;
}

/**
 * WILL THIS ONE COME?
 *
 * Three gates, and every refusal has a reason a player could have caused.
 */
export function willAnswer(v, opts = {}) {
  const rank = rankById(v.rankId);
  if ((v.loyalty | 0) - (v.grudge | 0) * 3 <= 0) {
    return { ok: false, why: 'has found something else to be doing' };
  }
  // Pride: a great captain resents being called for a small thing.
  if (opts.small && rank.pride >= 3 && ((v.loyalty | 0) < 7)) {
    return { ok: false, why: 'does not ride out for a border squabble' };
  }
  if (opts.distance != null && opts.distance > MUSTER_REACH) {
    return { ok: false, why: 'is too far off to arrive in time' };
  }
  return { ok: true, why: 'answers the call' };
}

/**
 * WHAT ACTUALLY TURNS UP, and why the rest did not.
 *
 * `at` is the region being fought over. Distance is measured on the lattice,
 * so a house's real strength depends on where the fighting is — which is the
 * whole reason the lattice exists.
 */
export function muster(map, lord, at, opts = {}) {
  const all = chainOf(lord.vassals || []);
  const came = [];
  const missing = [];
  let lances = 0;

  for (const v of all) {
    let distance = null;
    if (map && at && v.holds) {
      const path = pathBetween(map, v.holds, at);
      distance = path ? path.length - 1 : 99;
    }
    const verdict = willAnswer(v, { distance, small: !!opts.small });
    if (!verdict.ok) { missing.push({ v, why: verdict.why }); continue; }
    const rank = rankById(v.rankId);
    // Service owed thins as it passes down the chain: a sub-vassal owes their
    // own liege, not yours, and only some of that reaches you.
    const throughChain = Math.pow(0.75, v.depth | 0);
    came.push(v);
    lances += Math.round(v.lances * rank.owes * throughChain);
  }
  return {
    lances,
    came,
    missing,
    // The paper strength, for comparison. The gap between these two IS the
    // opening a player can work on.
    onPaper: all.reduce((n, v) => n + v.lances, 0),
  };
}

/**
 * A REASON TO BE BUSY. What the player does to a house's army without ever
 * fighting it: sour one of its captains.
 */
export function sour(v, amount = 1) {
  if (!v) return false;
  v.grudge = (v.grudge | 0) + amount;
  return true;
}

/** And the opposite, which is how a rival captain becomes yours later. */
export function court(v, amount = 1) {
  if (!v) return false;
  v.loyalty = Math.max(0, (v.loyalty | 0) - amount);
  return true;
}

/**
 * A captain who has had enough. Returns the vassal, or null.
 *
 * This is where the retinue feeds back into the board: a defecting captain
 * with land of their own becomes a HOUSE, which is the same event as fission
 * seen from below, and the reason a great house can come apart without ever
 * losing a battle.
 */
export function defector(lord) {
  const all = chainOf(lord.vassals || []);
  for (const v of all) {
    if ((v.grudge | 0) >= 3 && v.holds && rankById(v.rankId).pride >= 2) return v;
  }
  return null;
}

/** Detach a vassal and everyone under them. */
export function detachVassal(lord, target) {
  const strip = (list) => {
    const i = (list || []).indexOf(target);
    if (i >= 0) { list.splice(i, 1); return true; }
    for (const v of list || []) if (strip(v.vassals)) return true;
    return false;
  };
  return strip(lord.vassals);
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const lord = { id: 'house1', power: 40 };
  lord.vassals = enfeoff(11, lord, ['reach:0,0', 'reach:1,0']);

  if (!lord.vassals.length) problems.push('a house with power fielded nobody at all');

  // SUBINFEUDATION EXISTS: somebody has people of their own.
  const all = chainOf(lord.vassals);
  if (all.length <= lord.vassals.length) {
    problems.push('no captain had anybody under them — there is no chain, only a list');
  }
  if (all.some((v) => (v.depth | 0) > MAX_DEPTH)) problems.push('the chain went deeper than it may');

  // A SUB-VASSAL IS NOT SENIOR TO THEIR OWN LIEGE.
  for (const v of lord.vassals) {
    for (const s of v.vassals) {
      if (rankById(s.rankId).pride > rankById(v.rankId).pride) {
        problems.push('a sub-vassal outranked the captain they answer to');
      }
    }
  }

  // WHAT TURNS UP IS LESS THAN WHAT IS OWED, because the chain thins.
  const m = muster(null, lord, null);
  if (!(m.lances > 0)) problems.push('a full retinue mustered nobody');
  if (!(m.lances < m.onPaper)) {
    problems.push(`mustered ${m.lances} of ${m.onPaper} on paper — service does not thin down the chain`);
  }

  // LOYALTY IS THE SEAM. Souring a captain must cost the house real strength.
  const before = muster(null, lord, null).lances;
  const big = chainOf(lord.vassals).find((v) => rankById(v.rankId).pride >= 2) || lord.vassals[0];
  sour(big, 5);
  const after = muster(null, lord, null).lances;
  if (!(after < before)) problems.push('souring a captain cost the house nothing');
  const why = muster(null, lord, null).missing;
  if (!why.length || !why[0].why) problems.push('a captain failed to answer and gave no reason');

  // DISTANCE MATTERS: the same house is weaker far from home.
  {
    const fake = {
      regions: new Map([
        ['a:0,0', { id: 'a:0,0', realm: 'a', links: ['a:1,0'], crossings: [] }],
        ['a:1,0', { id: 'a:1,0', realm: 'a', links: ['a:0,0', 'a:2,0'], crossings: [] }],
        ['a:2,0', { id: 'a:2,0', realm: 'a', links: ['a:1,0', 'a:3,0'], crossings: [] }],
        ['a:3,0', { id: 'a:3,0', realm: 'a', links: ['a:2,0', 'a:4,0'], crossings: [] }],
        ['a:4,0', { id: 'a:4,0', realm: 'a', links: ['a:3,0', 'a:5,0'], crossings: [] }],
        ['a:5,0', { id: 'a:5,0', realm: 'a', links: ['a:4,0'], crossings: [] }],
      ]),
    };
    const l2 = { id: 'h2', power: 40 };
    l2.vassals = enfeoff(3, l2, ['a:0,0']);
    for (const v of chainOf(l2.vassals)) { v.holds = 'a:0,0'; v.grudge = 0; v.loyalty = 9; }
    const near = muster(fake, l2, 'a:1,0').lances;
    const far = muster(fake, l2, 'a:5,0').lances;
    if (!(far < near)) {
      problems.push(`a house fielded as much five regions away (${far}) as next door (${near})`);
    }
    if (far !== 0 && !muster(fake, l2, 'a:5,0').missing.length) {
      problems.push('nobody was recorded as too far off');
    }
  }

  // A CAPTAIN WITH LAND AND A GRUDGE IS A HOUSE WAITING TO HAPPEN.
  {
    const l3 = { id: 'h3', power: 60 };
    l3.vassals = enfeoff(21, l3, ['reach:2,2']);
    const cand = chainOf(l3.vassals).find((v) => rankById(v.rankId).pride >= 2);
    if (cand) {
      cand.holds = 'reach:2,2';
      sour(cand, 4);
      const d = defector(l3);
      if (!d) problems.push('a landed captain with a standing grudge would not defect');
      else {
        const n0 = chainOf(l3.vassals).length;
        if (!detachVassal(l3, d)) problems.push('a defector could not be detached');
        else if (chainOf(l3.vassals).length >= n0) problems.push('detaching removed nobody');
      }
    }
    // A LANDLESS captain has nowhere to defect TO.
    const landless = { id: 'h4', power: 20, vassals: [makeVassal(9, 'h4', 0, null)] };
    landless.vassals[0].grudge = 9;
    if (defector(landless)) problems.push('a landless captain defected to nowhere');
  }
  return problems;
}
