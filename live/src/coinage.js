// ============================================================================
// THE TWO CURRENCIES — and the fact that they belong to two different worlds.
//
// v3.34. The game has had ESSENCE since the beginning and COIN since v2.21,
// and nothing anywhere said what the difference was. They were two numbers
// with an exchange rate. This file is the doctrine that makes them mean
// different things to different people.
//
// ── ESSENCE ───────────────────────────────────────────────────────────────
// The lifeblood. It is what a charge is made of and what a ward is broken
// with, and everybody who plays the Great Game understands that this — not
// revenue — is the real measure of a house. A hall that is rich in coin and
// thin in essence is a hall that will be taken, and every lord at the table
// knows it. Offering essence is a statement in the language they think in.
//
// ── COIN ──────────────────────────────────────────────────────────────────
// Revenue. The measure of a countryside: what the roads carry, what the
// markets clear, what the levy is worth. It is not contemptible — it is what
// feeds the people who feed the riders, and a house with no coin has no
// soldiers. But it is the outer measure. Halls take it and remember that it
// was gold.
//
// ── AND THE PEOPLE ────────────────────────────────────────────────────────
// The distinction is the SPINE of the ascent, not a flavour note. The player
// begins among people who count in coin, because they begin as one of them —
// and the whole climb is the slow discovery that the people who decide things
// count in something else. A hedge-farrier will not be moved by essence; a
// Stanchiar-Earl will be faintly embarrassed for you if you offer gold.
//
// Three standings, and the words for them are in-fiction:
//
//   COMMONS      the unlettered; those who never took a stirrup. Traders,
//                townsfolk, hedge-folk, the levy. They count in coin and are
//                right to: coin is what their year is measured in.
//   STIRRUP      riders. They can see both. Most of a cavalier's life is
//                spent here, which is why both numbers are on the panel.
//   THE GAME     lords, halls, houses, anybody with a writ. They count in
//                essence and regard coin as a fact about a countryside
//                rather than a fact about a person.
//
// Nothing here is a hard gate. A lord will take gold. They will simply take
// it the way a scholar takes a bribe — and the Chronicle will say so.
// ============================================================================

export const STANDING = {
  commons: 'commons',
  stirrup: 'stirrup',
  game: 'game',
};

export const STANDING_LABEL = {
  commons: 'the unlettered',
  stirrup: 'the stirrup',
  game: 'the Game',
};

/** What a person of this standing counts in. */
export const COUNTS_IN = {
  commons: 'coin',
  stirrup: 'both',
  game: 'essence',
};

const GAME_KINDS = new Set(['lord', 'lady', 'house', 'hall', 'peer', 'rival']);
const STIRRUP_KINDS = new Set(['cavalier', 'rider', 'knight', 'errant']);

/**
 * Where somebody stands, from whatever the caller happens to have.
 *
 * Deliberately forgiving about shape — folk, Great Game lords, March sites and
 * companions are all different objects in this codebase, and a currency rule
 * that only worked on one of them would be used on one of them.
 */
export function standingOf(who) {
  if (!who) return STANDING.commons;
  if (who.isPlayer || who.emperor) return STANDING.game;
  // A Great Game lord: has holdings and power.
  if (who.holdings && (typeof who.holdings.size === 'number' || Array.isArray(who.holdings))) {
    return STANDING.game;
  }
  if (who.rung != null && (who.rung | 0) >= 3) return STANDING.game;
  const kind = String(who.kind || who.job || '').toLowerCase();
  if (GAME_KINDS.has(kind)) return STANDING.game;
  if (who.peerTitle || who.liege === 'you') return STANDING.game;
  if (STIRRUP_KINDS.has(kind) || who.mount || who.promoted) return STANDING.stirrup;
  return STANDING.commons;
}

/**
 * HOW AN OFFER LANDS. Returns a multiplier on its face value and a line.
 *
 * The numbers are gentle on purpose: this must colour a decision, never
 * decide one. Offering the wrong thing to the wrong person costs about a
 * quarter of its worth and a little standing — enough that a player who
 * notices is rewarded, and a player who never notices is not punished for it.
 */
export function tasteOf(standing, kind) {
  const s = standing || STANDING.commons;
  if (s === STANDING.game) {
    return kind === 'essence'
      ? { weight: 1.25, apt: true,
          line: 'They take it the way one takes a thing that was understood.' }
      : { weight: 0.75, apt: false,
          line: 'They take the gold. They will remember that it was gold.' };
  }
  if (s === STANDING.commons) {
    return kind === 'coin'
      ? { weight: 1.25, apt: true,
          line: 'Coin they know the weight of. It goes straight into a pocket.' }
      : { weight: 0.7, apt: false,
          line: 'They take it because it is offered, and have no idea what it is worth.' };
  }
  return { weight: 1, apt: true, line: 'It is taken without comment.' };
}

/**
 * The exchange, and it is BAD IN BOTH DIRECTIONS on purpose.
 *
 * Two coins to the essence going out, three coming back. The spread is the
 * whole point: these are not two denominations of one currency, they are two
 * economies that touch at the edges, and a player who tries to live by
 * arbitrage should find it a poor trade. `purseOf` in regard.js uses the
 * out-rate, and this keeps the two readings in step.
 */
export const COIN_PER_ESSENCE = 2;
export const COIN_PER_ESSENCE_BUYING = 3;

export function coinToEssence(coin) {
  return Math.floor((coin | 0) / COIN_PER_ESSENCE_BUYING);
}

export function essenceToCoin(essence) {
  return (essence | 0) * COIN_PER_ESSENCE;
}

/** Face value of an offer, in the units the RECEIVER thinks in. */
export function offerWorth(standing, coin, essence) {
  const s = standing || STANDING.commons;
  const c = coin | 0;
  const e = essence | 0;
  if (s === STANDING.game) {
    return Math.round((e * tasteOf(s, 'essence').weight)
                    + ((c / COIN_PER_ESSENCE) * tasteOf(s, 'coin').weight));
  }
  if (s === STANDING.commons) {
    return Math.round((c * tasteOf(s, 'coin').weight)
                    + (e * COIN_PER_ESSENCE * tasteOf(s, 'essence').weight));
  }
  return Math.round(e + (c / COIN_PER_ESSENCE));
}

/**
 * One line naming what somebody counts in, for the look/aid descriptions.
 * Never uses a modern word for the commons — they are the unlettered, the
 * hedge, the trade, and the game is a fantasy.
 */
export function countsInLine(who) {
  const s = standingOf(who);
  if (s === STANDING.game) return 'Counts in essence, as the halls do.';
  if (s === STANDING.stirrup) return 'Counts in both, as riders must.';
  return 'Counts in coin, and is right to.';
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // A Great Game lord is read as such from either shape it comes in.
  if (standingOf({ holdings: new Set(['a']), power: 20 }) !== STANDING.game) {
    problems.push('a lord with holdings did not read as of the Game');
  }
  if (standingOf({ kind: 'lord' }) !== STANDING.game) {
    problems.push('a folk lord did not read as of the Game');
  }
  if (standingOf({ kind: 'trader' }) !== STANDING.commons) {
    problems.push('a trader did not read as of the commons');
  }
  if (standingOf(null) !== STANDING.commons) {
    problems.push('an unknown party did not default to the commons');
  }

  // The doctrine: essence talks to halls, coin talks to the countryside.
  const lordEss = tasteOf(STANDING.game, 'essence');
  const lordCoin = tasteOf(STANDING.game, 'coin');
  if (!(lordEss.weight > lordCoin.weight)) {
    problems.push('a hall does not prefer essence — the doctrine is inverted');
  }
  const folkCoin = tasteOf(STANDING.commons, 'coin');
  const folkEss = tasteOf(STANDING.commons, 'essence');
  if (!(folkCoin.weight > folkEss.weight)) {
    problems.push('the commons do not prefer coin — the doctrine is inverted');
  }
  if (!lordEss.apt || lordCoin.apt) problems.push('aptness is not tracking the doctrine at a hall');

  // But nothing is a hard gate: the wrong offer must still be worth something.
  if (lordCoin.weight <= 0 || folkEss.weight <= 0) {
    problems.push('an inapt offer is worth nothing — that is a gate, not a taste');
  }
  // And the penalty must stay gentle. This is a colour, not a cliff.
  if (lordCoin.weight < 0.5 || folkEss.weight < 0.5) {
    problems.push('the taste penalty is harsh enough to decide the game for the player');
  }

  // The spread must lose you something in both directions.
  const there = essenceToCoin(9);
  const back = coinToEssence(there);
  if (back >= 9) problems.push(`round-tripping 9 essence returned ${back} — arbitrage is free`);

  // The receiver's own reading is what counts.
  const atHall = offerWorth(STANDING.game, 20, 0);
  const atHallEss = offerWorth(STANDING.game, 0, 10);
  if (!(atHallEss > atHall)) {
    problems.push('ten essence did not beat twenty coin at a hall');
  }
  const inTown = offerWorth(STANDING.commons, 20, 0);
  const inTownEss = offerWorth(STANDING.commons, 0, 10);
  if (!(inTown > inTownEss)) {
    problems.push('twenty coin did not beat ten essence in a market town');
  }
  return problems;
}
