// ============================================================================
// THE YARD'S GIFT — what a trainer finds for you off the wall, and why.
//
// v5.53a. When a trade leaves a rider with nothing to saddle his new horse
// with, the yard finds him the plain kind. That mercy started as two pieces
// flat, which is right for a stranger and wrong for everybody else: a trainer
// who wears the badge of a house that owes you something does not hand the
// house's friend the same chapter saddle he hands a man off the road.
//
// ── THE BANDS ARE THE GAME'S OWN, NOT NEW ONES ────────────────────────────
// `addressBag` has scored a lord at `>= 4` as warm and `>= 8` as "Friend of
// the Hall" since v4.x, and `regard.js` sets LEAN_JOIN at 4 for the same
// reason. Inventing a third scale for horse tack would mean the game had two
// opinions about what a friendly house is, so this uses the ones already here.
//
//   stranger    no house, or under 4      2 pieces, the plainest      (as before)
//   known       4, warm                   2 pieces, a tier better
//   friend      8, Friend of the Hall     3 pieces, two tiers better
//   sworn       12                        4 pieces, and the caparison
//
// ── AND IT IS STILL ONLY WHAT HE HASN'T GOT ───────────────────────────────
// Every band is filtered by what the rider actually lacks. A man carrying a
// war-saddle he is about to refit does not want a chapter saddle pressed on
// him however fond of him the house is — that is not generosity, it is
// clutter, and it says something untrue about his situation.
//
// The extra slots are chosen in a deliberate order: SADDLE and STIRRUPS first
// because they are what makes a horse rideable at all, then the CAPARISON,
// which is the piece that carries a house's colours. A friendly yard putting
// you in their caparison is the gift saying something. Armour comes last: this
// is a stable being kind, not an armoury being raided.
// ============================================================================

/** Warm — the threshold `addressBag` and `regard.js` already use. */
export const WARM_AT = 4;

/** Friend of the Hall — `addressBag`'s own word for it. */
export const FRIEND_AT = 8;

/** Sworn to you in all but name. */
export const SWORN_AT = 12;

/**
 * The bands, poorest first. `tier` indexes the base tables in `kit.js`, whose
 * lower entries are the plain workmanlike ones — tiers 3 and up are
 * arcana-flavoured (ember, rime, ley) and are not a yard's to give away.
 */
export const BANDS = [
  { id: 'stranger', at: 0,         pieces: 2, tier: 0,
    line: 'off the yard wall, plain and free and nobody says anything about it' },
  { id: 'known',    at: WARM_AT,   pieces: 2, tier: 1,
    line: 'and better than the wall would usually give — they know whose friend you are' },
  { id: 'friend',   at: FRIEND_AT, pieces: 3, tier: 2,
    line: 'out of the good store at the back, because the house owes you and the '
        + 'stablemaster has clearly been told' },
  { id: 'sworn',    at: SWORN_AT,  pieces: 4, tier: 2,
    line: 'in their own colours, fitted by two hands that were sent out to do it. '
        + 'You are not being sold a horse here; you are being seen off' },
];

/** The order slots are offered in. Rideability, then colours, then armour. */
export const GIFT_ORDER = [
  'saddle', 'stirrups', 'caparison', 'shoes', 'chanfron', 'crinet',
  'peytral', 'crupper', 'flanchards',
];

/** Which band a favour score falls in. */
export function bandFor(favour) {
  const n = favour | 0;
  let band = BANDS[0];
  for (const b of BANDS) if (n >= b.at) band = b;
  return band;
}

/**
 * WHAT THE YARD GIVES.
 *
 * `missing` is every mount slot the rider has no piece for, anywhere. Pure —
 * it takes no game, which is what lets the harness walk the whole ladder
 * without booting one.
 *
 * Returns `{ band, give: [{ slotId, tier }], line }`. `give` is never longer
 * than `missing`, and is empty when he wants for nothing however fond of him
 * the house is.
 */
export function yardGift(favour, missing, opts = {}) {
  const band = bandFor(favour);
  const have = new Set(missing || []);
  const give = [];
  for (const slotId of GIFT_ORDER) {
    if (give.length >= band.pieces) break;
    if (!have.has(slotId)) continue;
    give.push({ slotId, tier: band.tier });
  }
  // A house with no name gives what a stranger gives. `houseless` is the
  // trainer beholden to nobody, and it is a real and deliberate outcome
  // rather than an absence of one.
  if (opts.houseless) {
    const plain = bandFor(0);
    return {
      band: plain,
      give: give.slice(0, plain.pieces).map((g) => ({ slotId: g.slotId, tier: 0 })),
      line: plain.line,
    };
  }
  return { band, give, line: band.line };
}

export function selfCheck() {
  const out = [];
  const ALL = GIFT_ORDER.slice();

  // THE LADDER GOES UP AND NEVER DOWN. A band that gave less than a poorer one
  // would be the whole idea backwards.
  let lastPieces = -1, lastTier = -1;
  for (const b of BANDS) {
    if (b.pieces < lastPieces) out.push(`${b.id} gives fewer pieces than the band below`);
    if (b.tier < lastTier) out.push(`${b.id} gives worse tack than the band below`);
    lastPieces = b.pieces; lastTier = b.tier;
  }

  // THE PLAINEST BAND IS EXACTLY WHAT IT WAS. This mercy shipped as two plain
  // pieces, and a stranger's yard must still give precisely that or the change
  // is a buff wearing a spectrum's clothes.
  const stranger = yardGift(0, ALL);
  if (stranger.give.length !== 2) out.push(`a stranger's yard gives ${stranger.give.length}, not 2`);
  if (stranger.give.some((g) => g.tier !== 0)) out.push('a stranger is given better than the plainest');
  if (stranger.give[0].slotId !== 'saddle' || stranger.give[1].slotId !== 'stirrups') {
    out.push('a stranger is not given the saddle and stirrups first');
  }

  // AND MORE FAVOUR IS MORE.
  const friend = yardGift(FRIEND_AT, ALL);
  const sworn = yardGift(SWORN_AT, ALL);
  if (friend.give.length <= stranger.give.length) out.push('a friend gets no more than a stranger');
  if (sworn.give.length <= friend.give.length) out.push('a sworn house gives no more than a friend');
  if (friend.give[0].tier <= stranger.give[0].tier) out.push('a friend gets no better than a stranger');

  // THE CAPARISON IS THE FRIEND'S GIFT. It carries the colours, so it must
  // arrive at the band where the gift starts meaning something and not before.
  if (stranger.give.some((g) => g.slotId === 'caparison')) {
    out.push('a stranger is put in the house colours');
  }
  if (!friend.give.some((g) => g.slotId === 'caparison')) {
    out.push('a Friend of the Hall is not offered the caparison');
  }

  // IT NEVER GIVES WHAT HE ALREADY HAS.
  const rich = yardGift(SWORN_AT, ['crupper']);
  if (rich.give.length !== 1 || rich.give[0].slotId !== 'crupper') {
    out.push('the yard gave something the rider was not short of');
  }
  const nothing = yardGift(SWORN_AT, []);
  if (nothing.give.length) out.push('the yard gave tack to a man who wanted for nothing');

  // A HOUSELESS TRAINER IS A STRANGER'S YARD, whatever the player's standing.
  const free = yardGift(SWORN_AT, ALL, { houseless: true });
  if (free.give.length !== 2 || free.give.some((g) => g.tier !== 0)) {
    out.push('a trainer beholden to nobody gave a friend\'s gift');
  }

  // AND NO BAND REACHES THE ARCANA TIERS. Those belong to the planes and to
  // loot, and a stable handing them out would make the tack ladder pointless.
  // The number 3 is the floor of the flavoured rungs on the LONGEST plain
  // tables (saddle, stirrups). Shorter tables (caparison) run out earlier, and
  // `tackAtTier` clamps those — that clamp is the harness's to prove, because
  // this module does not know the tables.
  for (const b of BANDS) {
    if (b.tier >= 3) out.push(`${b.id} gives an arcana-tier piece off a yard wall`);
  }

  return out;
}

export default { yardGift, bandFor, BANDS, GIFT_ORDER, selfCheck };
