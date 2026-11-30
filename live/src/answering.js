// ============================================================================
// THE ANSWERING — what a name is WORTH, and why it is not a stat bonus.
//
// v4.77. `naming.js` has had eight routes and an esteem number since v4.40.
// Every one of them was INERT. The kit page printed `esteem 15` beside a
// herald-entered name and nothing anywhere read it: the most carefully built
// social system in the game paid out in a number the player could not spend.
//
// ── WHY NOT JUST +10% ─────────────────────────────────────────────────────
// Because the routes are not a ladder, they are DIFFERENT EVENTS, and a single
// scalar would flatten the one thing that makes them interesting. A name a
// rival spat at you after she threw him is worth 7 and a name a hall bestowed
// at table is worth 11, but they are not the same 7 and 11 — one is a horse
// with something to prove and the other is a horse everybody has heard of.
// Collapsing those into "esteem × 0.02 attack" would be the sort of design
// that makes players stop reading flavour text.
//
// SO: THE ROUTE PICKS THE FACULTY, AND THE ESTEEM SETS THE SIZE.
//
//   BOND      she works harder for you when it costs her  -> mending.js
//   NERVE     she does not turn away from a lance         -> duel.js
//   FOOT      she does not baulk at bad ground            -> the crossings
//   STANDING  other people have heard the name            -> parley, commissions
//   HOMING    she comes back                              -> the loss path
//
// A rival's name is nearly all NERVE and costs you STANDING, because the story
// that comes with it is a joke at your expense and everyone at the table has
// heard it. A lord's name is nearly all STANDING and carries a DEBT the Great
// Game can read. A retainer's name is BOND and HOMING: your own people chose
// it, and she will come to them as readily as to you, which is exactly what
// you want the day you are on the ground and they are not.
//
// ── AND THE POINT OF THE HOMING ───────────────────────────────────────────
// This game takes your mount away — thrown in the Lists, drowned at a ford,
// lost when the ground gives. Until now an unhorsing was arithmetic. A mount
// with a name has somewhere to come back TO, and that is the moment a player
// finds out what the naming was for. It is deliberately the faculty that pays
// least often and matters most when it does.
// ============================================================================

import { ROUTE, ROUTE_RULES, ROUTE_NAMES, callHer } from './naming.js';

/** The five faculties, in the order a reader should meet them. */
export const FACULTIES = ['bond', 'nerve', 'foot', 'standing', 'homing'];

/**
 * How each route SPENDS its esteem, in sixteenths.
 *
 * The weights of a route sum to about 16 so that esteem is the only thing
 * setting total magnitude — a route cannot be better than another simply by
 * having more numbers in its row. A NEGATIVE weight is a real cost, and two
 * routes carry one.
 */
export const BOONS = {
  [ROUTE.unnamed]: { bond: 0, nerve: 0, foot: 0, standing: 0, homing: 0 },

  // You named her. It is worth something to the two of you and nothing to
  // anybody else, which is exactly what the esteem table already said.
  [ROUTE.rider]: { bond: 12, nerve: 2, foot: 2, standing: 0, homing: 0 },

  // The people who muck her out and pick her feet named her. They know the
  // ground better than you do, and she learned it from them.
  [ROUTE.stablehands]: { bond: 5, nerve: 1, foot: 8, standing: 2, homing: 0 },

  // A rider you unhorsed named her, and not kindly. She is not the one being
  // insulted, but you are, and everyone at the table has heard the story.
  [ROUTE.rival]: { bond: 1, nerve: 9, foot: 1, standing: -3, homing: 2 },

  // Bestowed at table with witnesses. A public act, and public acts travel.
  [ROUTE.hall]: { bond: 4, nerve: 2, foot: 1, standing: 9, homing: 0 },

  // On the roll after a deed. The highest esteem in the table, and the one
  // that is least about the horse: a herald's entry is a CREDENTIAL — so its
  // BOND weight is the lowest in the table on purpose. A name you chose
  // yourself is worth 2 esteem and almost all of it is bond, and it must stay
  // worth more AT HOME than the grandest entry on the roll, or the cheapest
  // route in the game has no reason to exist. The self-check asserts exactly
  // that, and caught this row set one point too high.
  [ROUTE.herald]: { bond: 1, nerve: 4, foot: 1, standing: 10, homing: 0 },

  // Came down from the last of her line. She has been on roads you have not,
  // and some of them she can still find.
  [ROUTE.heirloom]: { bond: 3, nerve: 2, foot: 6, standing: 2, homing: 3 },

  // She will not answer to anything, and that became her reputation. A refusal
  // is still a fact people repeat — but she answers to YOU, or to nothing.
  [ROUTE.refused]: { bond: 6, nerve: 6, foot: 0, standing: 1, homing: 3 },

  // She arrived already answering to it. Somebody trained her before you and
  // you will never know who; what you get is the training, not the story.
  [ROUTE.byname]: { bond: 2, nerve: 2, foot: 7, standing: 2, homing: 3 },

  // One of your own people named her on the road and it took. The strongest
  // BOND in the table and the strongest HOMING, because she will come to them
  // as readily as to you — which is the whole point on the day you are down.
  [ROUTE.retainer]: { bond: 9, nerve: 1, foot: 1, standing: 1, homing: 4 },

  // A lord bestowed it. Almost pure standing, and it comes with a debt that
  // `interregnum.js` can read: a favour accepted is a favour owed.
  [ROUTE.lord]: { bond: 1, nerve: 1, foot: 1, standing: 12, homing: 1 },
};

/** Routes that put the rider under obligation to the namer. */
export const INDEBTING = [ROUTE.lord, ROUTE.hall];

/**
 * The five faculties for a mount, as small positive numbers (and one that may
 * go negative). Zero for an unnamed mount, which must remain a real, playable,
 * unpenalised state — this is a boon system, not a tax.
 */
export function answeringOf(mount) {
  const flat = { bond: 0, nerve: 0, foot: 0, standing: 0, homing: 0 };
  if (!mount || !mount.given || !mount.given.text) return flat;
  const route = mount.given.route | 0;
  const w = BOONS[route];
  const rule = ROUTE_RULES[route];
  if (!w || !rule) return flat;
  const out = {};
  for (const f of FACULTIES) {
    // esteem × weight / 16, kept in whole points so nothing downstream has to
    // reason about fractions of a horse.
    out[f] = Math.round((rule.esteem * (w[f] || 0)) / 16);
  }
  return out;
}

/** Does this name put the rider in somebody's debt? */
export function indebted(mount) {
  if (!mount || !mount.given) return false;
  return INDEBTING.indexOf(mount.given.route | 0) >= 0;
}

// ---------------------------------------------------------------------------
// WHAT EACH FACULTY DOES, in the one place that decides it
// ---------------------------------------------------------------------------

/**
 * BOND -> the mending rate, as a multiplier on `pairRate()`.
 *
 * Capped, and capped low. A named mount that healed twice as fast would make
 * naming compulsory, and a system you must use is not a reward.
 */
export function bondFactor(mount) {
  const a = answeringOf(mount);
  return 1 + Math.min(0.30, a.bond * 0.03);
}

/**
 * NERVE -> percentage points off the chance of being unhorsed in the Lists.
 *
 * Points, not a multiplier, because `duel.js` works in whole percents and a
 * player reading the pane should be able to see the name in the number.
 */
export function nerveGuard(mount) {
  return Math.min(12, answeringOf(mount).nerve);
}

/**
 * FOOT -> whether she will take a hard crossing without a day's argument.
 *
 * `seams.js` gives every crossing a FORM; the awkward ones (a ford, a drift,
 * a stair) cost an extra day when the mount baulks. Foot buys that day back.
 */
export function footSaving(mount, form) {
  const hard = { ford: 1, drift: 1, stair: 1, gap: 1 };
  if (!hard[form]) return 0;
  const f = answeringOf(mount).foot;
  return f >= 5 ? 1 : 0;
}

/**
 * STANDING -> what the name is worth when other people are deciding about you.
 *
 * May be NEGATIVE. A mount named by a man you unhorsed is a story told at your
 * expense, and the game should not pretend otherwise just because the number
 * next to it is large.
 */
export function standingOfName(mount) {
  return answeringOf(mount).standing;
}

/**
 * HOMING -> the chance in a hundred that a lost mount finds her way back.
 *
 * The faculty that pays least often and matters most. An unnamed mount that is
 * lost is lost; a named one has somewhere to come back to.
 */
export function homingChance(mount) {
  const h = answeringOf(mount).homing;
  return h <= 0 ? 0 : Math.min(45, 12 + h * 7);
}

/**
 * Does she come back? Pure — the caller supplies the roll, so the harness can
 * drive both outcomes and nothing here reaches for a random number.
 */
export function comesBack(mount, roll100) {
  const c = homingChance(mount);
  if (c <= 0) return { back: false, chance: 0, line: '' };
  const back = (roll100 % 100) < c;
  return {
    back,
    chance: c,
    line: back
      ? `${callHer(mount)} came back on her own, two days behind you and lame in one foot.`
      : `You called for ${callHer(mount)} until it got dark. She did not come.`,
  };
}

// ---------------------------------------------------------------------------
// THE LINE THE PLAYER READS
// ---------------------------------------------------------------------------

const PHRASE = {
  bond: 'works harder for you than the tack explains',
  nerve: 'does not turn away from a lance',
  foot: 'takes bad ground without arguing',
  standing: 'the name travels ahead of you',
  homing: 'knows the way back',
};

const AGAINST = {
  standing: 'the story behind the name is told at your expense',
};

/**
 * One sentence naming the two faculties this name actually moved, so the
 * player can tell a herald's entry from a rival's insult by what it DOES
 * rather than by reading the route back off the kit page.
 */
export function answeringLine(mount) {
  const a = answeringOf(mount);
  const ranked = FACULTIES
    .map((f) => [f, a[f]])
    .filter(([, v]) => v !== 0)
    .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
    .slice(0, 2);
  if (!ranked.length) return '';
  const parts = ranked.map(([f, v]) => (v < 0 ? (AGAINST[f] || `costs you ${f}`) : PHRASE[f]));
  return `${callHer(mount)} ${parts.join(', and ')}.`;
}

/** The compact HUD form: `bond 9 · homing 3`. */
export function answeringBrief(mount) {
  const a = answeringOf(mount);
  return FACULTIES.filter((f) => a[f] !== 0).map((f) => `${f} ${a[f]}`).join(' · ');
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY ROUTE HAS A ROW. A route added to naming.js without one here would
  // silently be worth nothing, which is the exact defect this file exists to
  // repair — an esteem number that pays out in nothing.
  for (let r = 0; r < ROUTE_RULES.length; r++) {
    if (!BOONS[r]) problems.push(`route ${ROUTE_NAMES[r]} has no boon row`);
  }
  if (Object.keys(BOONS).length !== ROUTE_RULES.length) {
    problems.push('there are boon rows for routes that do not exist');
  }

  // NO ROUTE IS BETTER SIMPLY BY HAVING MORE NUMBERS IN IT. Esteem must be
  // the only thing setting total size, or the weights become a second, hidden
  // esteem table that disagrees with the visible one.
  for (let r = 1; r < ROUTE_RULES.length; r++) {
    const w = BOONS[r];
    const total = FACULTIES.reduce((s, f) => s + Math.abs(w[f] || 0), 0);
    if (total < 14 || total > 18) {
      problems.push(`${ROUTE_NAMES[r]} spends ${total}/16 — it is a second esteem table`);
    }
  }

  // AN UNNAMED MOUNT IS NOT PENALISED. Naming is a boon system; a rider who
  // never names anything must play a complete game.
  const bare = { name: 'the roan' };
  const a0 = answeringOf(bare);
  if (FACULTIES.some((f) => a0[f] !== 0)) problems.push('an unnamed mount was given faculties');
  if (bondFactor(bare) !== 1) problems.push('an unnamed mount mends at the wrong rate');
  if (homingChance(bare) !== 0) problems.push('an unnamed mount finds its way home');
  if (answeringLine(bare) !== '') problems.push('an unnamed mount had something said about it');

  // THE RIVAL'S NAME REALLY COSTS. If this ever goes non-negative the route
  // has quietly become a straight upgrade and the flavour is a lie.
  const rival = { given: { text: 'Ditchwater', route: ROUTE.rival } };
  if (standingOfName(rival) >= 0) problems.push('a rival name no longer costs standing');
  if (nerveGuard(rival) <= 0) problems.push('a rival name gives no nerve, which was its whole point');
  const line = answeringLine(rival);
  if (!/expense/.test(line)) problems.push('the rival line does not admit the cost');

  // THE HERALD'S NAME IS A CREDENTIAL, and must outrank the rider's own.
  const herald = { given: { text: 'Ninefold', route: ROUTE.herald } };
  const mine = { given: { text: 'Biscuit', route: ROUTE.rider } };
  if (standingOfName(herald) <= standingOfName(mine)) {
    problems.push('a herald entry is worth no more abroad than a name you made up');
  }
  if (bondFactor(mine) <= bondFactor(herald)) {
    problems.push('a name you chose yourself no longer means more at home');
  }

  // THE RETAINER'S NAME IS THE ONE THAT BRINGS HER BACK.
  const ret = { given: { text: 'Marrow', route: ROUTE.retainer } };
  if (homingChance(ret) < homingChance(herald)) {
    problems.push('a retainer name does not bring her home better than a herald entry');
  }
  if (bondFactor(ret) <= bondFactor(herald)) problems.push('a retainer name binds no closer');

  // COMES BACK IS PURE AND ANSWERS BOTH WAYS FROM THE CALLER'S ROLL.
  if (comesBack(ret, 0).back !== true) problems.push('a certain roll did not bring her back');
  if (comesBack(ret, 99).back !== false) problems.push('a hopeless roll brought her back anyway');
  if (comesBack(bare, 0).back !== false) problems.push('an unnamed mount came back');
  if (comesBack(bare, 0).line !== '') problems.push('an unnamed mount got a homecoming line');

  // THE DEBT IS REAL AND NARROW.
  if (!indebted({ given: { route: ROUTE.lord } })) problems.push('a lord name incurs no debt');
  if (indebted(ret)) problems.push('your own people put you in their debt');
  if (indebted(bare)) problems.push('a nameless mount put you in somebody’s debt');

  // THE CAPS HOLD. Every faculty is bounded, because the ceiling is what keeps
  // naming a reward rather than a requirement.
  const best = { given: { text: 'X', route: ROUTE.herald } };
  if (bondFactor(best) > 1.30001) problems.push('bond exceeded its cap');
  if (nerveGuard(best) > 12) problems.push('nerve exceeded its cap');
  if (homingChance(ret) > 45) problems.push('homing exceeded its cap');

  // FOOT ONLY SPEAKS ABOUT HARD GROUND.
  const heir = { given: { text: 'Y', route: ROUTE.heirloom } };
  if (footSaving(heir, 'causeway') !== 0) problems.push('foot bought a day on easy ground');
  if (footSaving(heir, 'ford') !== 1) problems.push('a line-bred mount still baulks at a ford');
  if (footSaving(bare, 'ford') !== 0) problems.push('an unnamed mount crossed a ford for free');

  return problems;
}
