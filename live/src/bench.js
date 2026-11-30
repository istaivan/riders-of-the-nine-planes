// ============================================================================
// THE BENCH SITS — v11.97 (V1197_THE_BENCH).
//
// v11.94 gave the Landsraad a Bill of Particulars and a four-tier ladder, and
// v11.95 (Astra) wrote down what it did not have:
//
//   - "rash town presses" weighed three points each and NOTHING ever counted one
//   - the tier called Escheatment took coin and no ground; Attainder released a
//     sworn lord or, with none, did nothing at all
//   - the Bench sat only when the rider failed a press for the Seat
//   - no rival house was ever tried, though culture.js has kept every house's
//     breaches in one register since v11.45
//
// This module is the one law for all of it. A house's grievance is read off
// what it did; the same ladder sentences the rider and every rival; and the
// Landsraad sits in session once a family year (four seasons) whether or not
// anyone has pressed for the Seat.
//
// Rules of the house, kept here:
//   - One function and one scale for both sides: particulars() and sentence()
//     take a house's facts and do not know whose they are. A rival pays a fine
//     in power at culture.js's own exchange (WEREGILD_COIN coin = WEREGILD power).
//   - The existing weights and bands are kept (2 a refusal, 3 a rash press;
//     Censure to 1, Fine to 3, Attainder to 6, Capital past 6).
//   - Only a failed press for the Seat can end a ride. A session never does: its
//     heaviest sentence is Attainder.
//   - A grievance is tried once. A sitting marks the breaches it judged and
//     strikes the particulars it sentenced; a house is not fined twice for one act.
//   - No ROT.RNG, no board rng: nothing here rolls.
// ============================================================================

import { WEREGILD, WEREGILD_COIN } from './culture.js';

export const MARK = 'V1197_THE_BENCH';

export const SESSION_EVERY = 4;     // seasons between sittings: a family year
export const REFUSAL_WEIGHT = 2;    // a house's arms worn out of its hall (v11.94)
export const RASH_WEIGHT = 3;       // a town pressed by a riding too small to press it (v11.94)
export const BREACH_WEIGHT = 2;     // a breach of the customs on the Assize's register (undeclared war, a knife, a broken accord)
export const CLOUT_CAP = 5;         // holdings that speak for a house, at most (v11.94)
export const FINE_PER_POINT = 15;   // coin a point of net grievance (v11.94)
export const COIN_PER_POWER = WEREGILD_COIN / WEREGILD;   // culture.js's own exchange, not a new one

export const TIER = { CENSURE: 1, FINE: 2, ATTAINDER: 3, CAPITAL: 4 };
export const TITLE = { 1: 'Censure', 2: 'Fine', 3: 'Attainder', 4: 'Capital condemnation' };

/**
 * The Bill of Particulars for one house. `facts`:
 *   refusals, rash   the rider's own particulars (a rival has none: it wears its own arms)
 *   breaches         untried breaches of the customs against this house
 *   holdings         parcels held (clout, capped)
 *   yields           good deeds that speak for it (kit returned, towns endowed)
 */
export function particulars(facts = {}) {
  const raw = (facts.refusals | 0) * REFUSAL_WEIGHT + (facts.rash | 0) * RASH_WEIGHT + (facts.breaches | 0) * BREACH_WEIGHT;
  const clout = Math.min(CLOUT_CAP, Math.max(0, facts.holdings | 0));
  const yields = Math.max(0, facts.yields | 0);
  return { raw, clout, yields, net: Math.max(0, raw - clout - yields) };
}

/**
 * What a net grievance comes to. `capital` is true only at a failed press for
 * the Seat; in session the ladder stops at Attainder.
 *
 * Attainder is graded: a sworn lord is released, and past five points a parcel
 * is escheated as well. `lords` and `parcels` are what the Bench ORDERS; the
 * caller reports what the house actually had to give (see settle()).
 */
export function sentence(net, opts = {}) {
  const n = Math.max(0, net | 0);
  if (n <= 1) return { tier: TIER.CENSURE, title: TITLE[1], fine: 0, lords: 0, parcels: 0, death: false, net: n };
  if (n <= 3) return { tier: TIER.FINE, title: TITLE[2], fine: n * FINE_PER_POINT, lords: 0, parcels: 0, death: false, net: n };
  if (n <= 6 || !opts.capital) {
    return { tier: TIER.ATTAINDER, title: TITLE[3], fine: 0, lords: 1, parcels: n >= 5 ? 1 : 0, death: false, net: n };
  }
  return { tier: TIER.CAPITAL, title: TITLE[4], fine: 0, lords: 0, parcels: 0, death: true, net: n };
}

/**
 * An Attainder is never empty. A house with no sworn lord to release gives a
 * parcel instead; with neither (or only its last ground, which the Bench does
 * not take) it pays the fine its grievance would have come to. Returns the
 * order as it can actually be carried out against `has` = { lords, parcels }.
 */
export function settle(order, has = {}) {
  const out = Object.assign({}, order);
  if (order.tier !== TIER.ATTAINDER) return out;
  const lords = Math.max(0, has.lords | 0);
  const spare = Math.max(0, (has.parcels | 0) - 1);   // the last ground is not taken
  let wantLords = order.lords | 0, wantParcels = order.parcels | 0;
  if (wantLords > lords) { wantParcels += wantLords - lords; wantLords = lords; }
  if (wantParcels > spare) wantParcels = spare;
  out.lords = wantLords; out.parcels = wantParcels;
  if (!wantLords && !wantParcels) out.fine = (order.net | 0) * FINE_PER_POINT;
  return out;
}

/** A coin fine, in a rival house's power (never less than one point for a fine that is owed). */
export function fineInPower(coin) { return coin > 0 ? Math.max(1, Math.round(coin / COIN_PER_POWER)) : 0; }

/** Is this the season the Landsraad sits? */
export function sits(season) { return (season | 0) > 0 && (season | 0) % SESSION_EVERY === 0; }

/** The breaches against one house that no sitting has tried. */
export function untried(culture, houseId) {
  if (!culture || !Array.isArray(culture.breaches)) return [];
  const id = String(houseId);
  return culture.breaches.filter((b) => b && b.by === id && !b.tried);
}

/** Mark them tried. Returns how many. */
export function markTried(list, season) {
  for (const b of list || []) { b.tried = (season | 0) || 1; }
  return (list || []).length;
}

/** The sentence, in a sentence. `name` is the house; `got` is what settle() left. */
export function verdictLine(name, bill, got) {
  const head = `The Landsraad, in session, on ${name}: grievance ${bill.raw}, less ${bill.clout} for its ground and ${bill.yields} for its deeds, is ${bill.net}.`;
  if (got.tier === TIER.CENSURE) return `${head} Censure, and nothing taken.`;
  const bits = [];
  if (got.fine) bits.push(`a fine of ${got.fine} coin`);
  if (got.lords) bits.push(`${got.lords === 1 ? 'a sworn lord' : `${got.lords} sworn lords`} released from fealty`);
  if (got.parcels) bits.push(`${got.parcels === 1 ? 'a parcel' : `${got.parcels} parcels`} escheated`);
  return `${head} ${got.title}: ${bits.join(', ') || 'entered on the roll'}.`;
}

// ---------------------------------------------------------------------------
// Self-check: the ladder, on plain numbers.
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const bill = particulars({ refusals: 1, rash: 1, breaches: 1, holdings: 9, yields: 1 });
  if (bill.raw !== 7 || bill.clout !== CLOUT_CAP || bill.net !== 1) problems.push('the Bill of Particulars does not add up');
  if (particulars({}).net !== 0) problems.push('a house with no record has a grievance');
  if (particulars({ holdings: 9, yields: 9 }).net !== 0) problems.push('good standing went below nought');

  // the bands are the v11.94 bands
  const tiers = [0, 1, 2, 3, 4, 5, 6, 7, 20].map((n) => sentence(n, { capital: true }).tier);
  if (tiers.join('') !== '112233344') problems.push(`the ladder's bands moved: ${tiers.join('')}`);
  if (sentence(3, {}).fine !== 3 * FINE_PER_POINT) problems.push('a fine is not fifteen a point');
  // a session never kills
  if (sentence(20, {}).death || sentence(20, {}).tier !== TIER.ATTAINDER) problems.push('a session passed a capital sentence');
  if (!sentence(7, { capital: true }).death) problems.push('a failed press past six is not capital');
  // attainder is graded: ground past five points
  if (sentence(4, {}).parcels !== 0 || sentence(5, {}).parcels !== 1 || sentence(4, {}).lords !== 1) problems.push('attainder is not graded at five');

  // and never empty
  const order = sentence(6, {});
  const rich = settle(order, { lords: 2, parcels: 4 });
  if (rich.lords !== 1 || rich.parcels !== 1 || rich.fine) problems.push('a house with lords and ground did not give one of each');
  const noLords = settle(order, { lords: 0, parcels: 4 });
  if (noLords.lords !== 0 || noLords.parcels !== 2) problems.push('a house with no sworn lord did not give ground instead');
  const lastGround = settle(order, { lords: 0, parcels: 1 });
  if (lastGround.parcels !== 0 || lastGround.fine !== 6 * FINE_PER_POINT) problems.push('the last ground was taken, or an empty attainder was not fined');
  if (settle(sentence(2, {}), { lords: 0, parcels: 0 }).fine !== 30) problems.push('settle changed a fine');

  // the exchange is culture's
  if (fineInPower(WEREGILD_COIN) !== WEREGILD || fineInPower(0) !== 0 || fineInPower(1) !== 1) problems.push('a fine does not convert at the weregild’s exchange');

  // the session: every fourth season, never the nought
  if (sits(0) || !sits(4) || sits(5) || !sits(8)) problems.push('the Landsraad does not sit once a family year');

  // a breach is tried once
  const culture = { breaches: [{ by: 'a', kind: 'undeclared' }, { by: 'b', kind: 'knife' }, { by: 'a', kind: 'accord' }] };
  const mine = untried(culture, 'a');
  if (mine.length !== 2 || markTried(mine, 4) !== 2 || untried(culture, 'a').length !== 0 || untried(culture, 'b').length !== 1) problems.push('a breach was tried twice, or another house’s was struck');

  const line = verdictLine('House Probe', particulars({ breaches: 4, holdings: 2 }), settle(sentence(6, {}), { lords: 1, parcels: 3 }));
  if (!/Attainder/.test(line) || !/sworn lord/.test(line) || !/parcel/.test(line) || /undefined|NaN/.test(line)) problems.push('the verdict does not say its sentence: ' + line);
  return problems;
}
