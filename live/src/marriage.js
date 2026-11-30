// ============================================================================
// MARRIAGE — a treaty with a horse in the dowry, and the fastest ladder in
// the game.
//
// v4.90. Roadmapped at v4.83 and built here. Everything under it was already
// standing: `lineage.js` draws a marriage edge and DELIBERATELY excludes
// affinity from `bloodBetween`, which is exactly the distinction a
// claim-by-marriage has to argue with; `interregnum.js` scores four roads to
// the Seat; `dominion.js` knows what a parcel is worth; `elevation.js` knows
// what turns a retainer into a cavalier.
//
// ── WHAT A MARRIAGE IS HERE ───────────────────────────────────────────────
// A TREATY. There is no courtship, no romance, and no modelling of the spouse
// as a personality with opinions — this is a game about a horse and a board,
// and that boundary is recorded in the roadmap so it is not re-proposed. What
// a marriage is, mechanically, is the only path in the game that can raise
// you WITHOUT A SINGLE DEED:
//
//   THE DOWRY IS TERRITORY.  A spouse holding three parcels hands you a
//                            dominion you did not conquer.
//   AND STEPCHILDREN.        Shogun-style: already blooded, already broad in
//                            what they can use, and already close to
//                            `readyToRide`. A teenage stepson with six fights
//                            behind him is two planes from being a cavalier
//                            with his own company.
//
// ── AND THAT IS WHY IT IS CAPPED, AND WHY IT COSTS ────────────────────────
// TWO RUNGS AT MOST, and never straight to the Seat. A Great Game with one
// move in it is not a game. And the board holds it against you exactly as it
// holds a borrowed nephew against you (`kinship.js`), only larger — because
// everybody can see that the land came with a wife rather than with a lance.
//
// ── THE RULE THAT MAKES IT A DECISION ─────────────────────────────────────
// WIDOWHOOD. If the spouse dies, does the land stay? Historically it usually
// did not, and a player should be able to see that coming from the day of the
// wedding: a marriage WITH ISSUE keeps the land, a marriage WITHOUT IT returns
// the land to the spouse's house. The tree shows which you have. So the whole
// arrangement quietly rewards the one thing a hurried player will not do,
// which is wait.
// ============================================================================

import { RUNG } from './ascent.js';
import { givenName as forgeGiven } from './onomasty.js';   // v10.86 — the name forge

/** Rungs a marriage may lift you, however grand the match. */
export const MAX_LIFT = 2;

/** Nobody marries their way onto the Imperial Seat. */
export const CEILING = RUNG.assize;

/**
 * WHAT A HOUSE WANTS, and it is not coin.
 *
 * Each term is something the player has already been building for other
 * reasons, which is the point: a marriage is not a separate minigame, it is
 * the board reading your position back to you and putting a price on it.
 */
export const TERMS = [
  { id: 'rung', label: 'your standing', weight: 14 },
  { id: 'retinue', label: 'the people who follow you', weight: 10 },
  { id: 'renown', label: 'what is said of you', weight: 8 },
  { id: 'lists', label: 'whether you have put their champion on the sand', weight: 12 },
  { id: 'favour', label: 'what they already owe you', weight: 6 },
];

/**
 * How badly a house wants the match, 0..100.
 *
 * PURE. `me` carries the player's position; `house` is a lord from the field.
 * A house that is much stronger than you wants it less; a house you have
 * beaten in the Lists wants it a great deal more, because a marriage is how
 * a defeat stops being a defeat.
 */
export function appetite(me, house) {
  if (!me || !house) return 0;
  let n = 18;
  n += Math.min(28, (me.rung | 0) * 7);
  n += Math.min(20, Math.floor((me.retinueWeight | 0) / 3));
  n += Math.min(14, Math.floor((me.renown | 0) / 8));
  n += house.beaten ? 18 : 0;
  n += Math.min(10, (house.favour | 0));
  // Strength gap: a house twice your size is doing you a favour and knows it.
  const gap = (house.power | 0) - (me.power | 0);
  n -= Math.max(0, Math.min(40, Math.floor(gap / 2)));
  if (house.pact) n += 6;                       // already friendly
  if (house.bloodClaim) return 0;               // never, and it will not be discussed
  return Math.max(0, Math.min(100, n));
}

/** Below this they will hear you out and say no. */
export const CONSENT_AT = 55;

export function willMatch(me, house) {
  return appetite(me, house) >= CONSENT_AT;
}

/**
 * WHY NOT, in words, when they refuse.
 *
 * Same discipline as `parley.js`: a refusal names the rule it hit, because
 * "nothing happened" teaches a player that a system is broken rather than
 * that it has an opinion.
 */
export function refusalOf(me, house) {
  if (!house) return 'There is nobody to ask.';
  if (house.bloodClaim) {
    return `${house.name} has a blood claim against you. There is nothing to `
         + 'discuss, and there will not be.';
  }
  const a = appetite(me, house);
  if (a >= CONSENT_AT) return '';
  const gap = (house.power | 0) - (me.power | 0);
  if (gap > 20) {
    return `${house.name} is a great deal larger than you are, and can see it. `
         + 'Come back holding something.';
  }
  if ((me.rung | 0) < RUNG.seated) {
    return `${house.name} does not marry its people to a cavalier with no seat.`;
  }
  if ((me.retinueWeight | 0) < 16) {
    return `${house.name} counts the men behind you before it counts anything `
         + 'else, and there are not enough of them.';
  }
  return `${house.name} will hear you and will not have you. Not yet.`;
}

// ---------------------------------------------------------------------------
// THE DOWRY
// ---------------------------------------------------------------------------

/**
 * What comes with the match.
 *
 * PURE; `seed` decides the family, not a random number. The land is drawn
 * from the house's own holdings, so a marriage never conjures territory that
 * did not exist on the board a moment earlier — the player can look at a
 * house and know roughly what marrying it is worth.
 */
export function dowryOf(house, seed) {
  if (!house) return null;
  const parcels = Math.max(0, Math.min(4, Math.floor((house.power | 0) / 9)));
  const kids = childrenOf(house, seed);
  return {
    parcels,
    coin: 40 + (house.power | 0) * 6,
    children: kids,
    // Issue is what keeps the land through a widowhood. It is not granted at
    // the wedding: it is the thing waiting earns you. See `widowed`.
    issue: false,
  };
}

/** Names for stepchildren. Plain, so they read as people and not as units. */
const CHILD_NAMES = ['Ancel', 'Bryse', 'Coren', 'Dessa', 'Enid', 'Fell',
                     'Gareth', 'Hesper', 'Ilse', 'Joss', 'Kerrow', 'Lys'];

/**
 * THE STEPCHILDREN, Shogun-style.
 *
 * They arrive HIGH-SKILL and they arrive READY-ISH: already blooded, broad in
 * what they can use, and close to `elevation.js`'s bar. A house with real
 * power sends teenagers who have already been in a shield wall, because that
 * is what a house with real power does with its children.
 *
 * They are the fastest route to the elevation payoff and they cost nothing
 * but a marriage, which is precisely why the whole arrangement is capped.
 */
export function childrenOf(house, seed) {
  const power = house.power | 0;
  const n = power >= 24 ? 3 : power >= 14 ? 2 : power >= 8 ? 1 : 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    const h = mix(seed, i, power);
    const age = 14 + (h % 5);
    out.push({
      id: `step-${house.id}-${i}`,
      // v5.47 - AND THE SHIFT IS UNSIGNED.
      //
      // This was `(h >> 4) % CHILD_NAMES.length`. `h` comes out of `mix` with
      // the top bit set about half the time, and JavaScript's `>>` KEEPS THE
      // SIGN — so `h >> 4` is negative, `negative % length` is negative, and
      // `CHILD_NAMES[-3]` is `undefined`. Roughly one stepchild in three
      // arrived with no name at all and the party pane printed the word
      // "undefined" where a person should be. Reported from play.
      //
      // `>>>` is the whole fix, and it is the same trap the C twin of the
      // town planner was written to avoid: the JS `>>` on a value at or above
      // 2^31 came back negative and put a building at x = -3.
      name: forgeGiven(h >>> 4, undefined, CHILD_NAMES),
      job: 'Household',
      age,
      // Blooded already. Elevation wants 8; a house's child arrives most of
      // the way there and finishes it in a plane or two.
      blooded: 4 + (h % 4),
      // v5.47: `hpMax`, not `maxhp`. Three places in this tree wrote the
      // lowercase spelling and SEVENTY-FIVE read the camelCase one, so every
      // person these three made had `hpMax === undefined`, the bar computed
      // `hp / Math.max(1, undefined)` = NaN, and drew as EMPTY. A stepchild
      // at full health looked like a corpse. Both spellings are set so an old
      // save keeps working; `hpMax` is the one anything should read.
      hp: 26 + age, hpMax: 26 + age, maxhp: 26 + age,
      atk: 5 + Math.floor(age / 5),
      alive: true,
      // They command from the first day. A house's child is not a spearman.
      promoted: true,
      stepchild: true,
      ofHouse: house.id,
      // AND THEY ARE ON THE TREE, which is the sting in the tail: a stepchild
      // elevated takes a house with a real descent, and the PRECEDENT road may
      // then run through them.
      generation: (house.generation | 0) + 1,
      parentId: house.id,
    });
  }
  return out;
}

function mix(seed, a, b) {
  let h = ((seed | 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (a | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (b | 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

// ---------------------------------------------------------------------------
// WHAT IT DOES TO YOUR STANDING
// ---------------------------------------------------------------------------

/**
 * How far the match lifts you. Capped at two rungs, and never to the Seat.
 *
 * Returns `{ from, to, lift, capped }` so the caller can SAY that it was
 * capped. A cap the player cannot see is a cap that reads as a bug.
 */
export function liftFrom(rung, dowry) {
  const from = rung | 0;
  const p = dowry ? (dowry.parcels | 0) : 0;
  // WHAT THE MATCH IS WORTH, before either ceiling touches it. The first cut
  // of this applied MAX_LIFT and then asked whether the result had been
  // capped, comparing an already-capped number against itself — so the two-
  // rung limit was real and completely invisible, and the line explaining it
  // to the player could never fire. Keep the uncapped want; report against it.
  const want = p > 0 ? Math.floor(p / 2) + 1 : 0;
  const raw = Math.min(MAX_LIFT, want);
  let to = Math.min(CEILING, from + raw);
  if (to < from) to = from;
  return { from, to, lift: to - from, want, capped: from + want > to };
}

/**
 * WHAT THE BOARD MAKES OF IT.
 *
 * Everybody can see the land came with a wife rather than with a lance. This
 * is the same mechanism as `kinship.js`'s borrowed standing and deliberately
 * larger, because the leg-up is larger — and it does not fade, because the
 * marriage does not fade.
 */
export function borrowedByMarriage(match) {
  if (!match) return 0;
  return 4 + ((match.dowry && match.dowry.parcels) | 0) * 3;
}

/** Seal it. Returns the match record the run carries from here on. */
export function wed(me, house, seed) {
  if (!willMatch(me, house)) {
    return { ok: false, why: refusalOf(me, house), match: null };
  }
  const dowry = dowryOf(house, seed);
  const lift = liftFrom(me.rung | 0, dowry);
  return {
    ok: true,
    why: '',
    match: {
      houseId: house.id,
      houseName: house.name,
      dowry,
      lift: lift.lift,
      seasons: 0,
      issue: false,
      widowed: false,
      returned: false,
    },
    lift,
    line: `You are married to ${house.name}. ${dowry.parcels} parcel`
        + `${dowry.parcels === 1 ? '' : 's'} came with it`
        + (dowry.children.length
          ? `, and ${dowry.children.length} of their children ride with you from today.`
          : ', and nobody else did.')
        + (lift.capped
          ? ' The match was worth more than the ladder will give you for it; two rungs '
            + 'is what a marriage may lift a man, whoever he marries.'
          : ''),
  };
}

// ---------------------------------------------------------------------------
// ISSUE, AND WIDOWHOOD
// ---------------------------------------------------------------------------

/** Issue is what waiting earns. Four seasons of a kept marriage. */
export const ISSUE_AT = 4;

export function tickMarriage(match) {
  if (!match || match.widowed) return null;
  match.seasons = (match.seasons | 0) + 1;
  if (!match.issue && match.seasons >= ISSUE_AT) {
    match.issue = true;
    return {
      issue: true,
      line: `There is an heir of your body and ${match.houseName}'s. Whatever else `
          + 'happens now, the land stays.',
    };
  }
  return null;
}

/**
 * THE SPOUSE DIES.
 *
 * With issue, the land stays and the house is bound to you by blood. Without
 * it, the land goes home — which is the historical answer and, more to the
 * point, the answer a player can see coming from the wedding day.
 */
export function widowed(match) {
  if (!match || match.widowed) return null;
  match.widowed = true;
  if (match.issue) {
    return {
      kept: true, parcels: 0,
      line: `${match.houseName} buries their own. The land stays with your heir, `
          + 'and so does the alliance.',
    };
  }
  match.returned = true;
  const back = (match.dowry && match.dowry.parcels) | 0;
  return {
    kept: false, parcels: back,
    line: `${match.houseName} buries their own, and sends for the land the same `
        + `week. ${back} parcel${back === 1 ? '' : 's'} went home. There was no issue, `
        + 'and everybody had always known what that meant.',
  };
}

/** One line for the LINEAGE plate. */
export function matchLine(match) {
  if (!match) return '';
  if (match.widowed) {
    return match.issue
      ? `Widowed of ${match.houseName}; there is an heir, and the land stayed.`
      : `Widowed of ${match.houseName}; there was no issue, and the land went home.`;
  }
  return `Married to ${match.houseName}, ${match.seasons} season`
       + `${match.seasons === 1 ? '' : 's'}`
       + (match.issue ? ', with issue.' : ' — no issue yet, and the land is not yours to keep.');
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const strong = { id: 'a', name: 'Dunhallow', power: 30, generation: 0 };
  const small = { id: 'b', name: 'Kettle', power: 6 };
  // A house of about your own size is the one that will actually have you.
  // `strong` is deliberately kept as the house that says no: it is fifty per
  // cent larger, and the first draft of this check assumed it would consent —
  // which was the fixture being wrong and the rule being right.
  const mid = { id: 'c', name: 'Wold', power: 18, generation: 0 };
  const me = { rung: RUNG.housed, retinueWeight: 30, renown: 64, power: 20 };
  const nobody = { rung: 0, retinueWeight: 0, renown: 0, power: 2 };
  if (willMatch(me, strong)) problems.push('a house half again your size consented');
  if (!willMatch(me, mid)) problems.push(`a house of your own size refused: ${refusalOf(me, mid)}`);

  // A HOUSE MUCH LARGER THAN YOU IS NOT INTERESTED, AND SAYS WHY.
  if (willMatch(nobody, strong)) problems.push('a nobody married a great house');
  if (!refusalOf(nobody, strong)) problems.push('the refusal said nothing');
  if (refusalOf(me, small) !== '' && willMatch(me, small)) {
    problems.push('a consenting house still produced a refusal');
  }

  // BEATING THEM IN THE LISTS IS THE LEVER. A marriage is how a defeat stops
  // being a defeat, and this is the one term a player can go and change.
  const proud = { ...strong };
  const beaten = { ...strong, beaten: true };
  if (appetite(me, beaten) <= appetite(me, proud)) {
    problems.push('putting their champion on the sand did not help the match');
  }

  // A BLOOD CLAIM IS ABSOLUTE.
  const feud = { ...small, bloodClaim: true };
  if (appetite(me, feud) !== 0) problems.push('a house with a blood claim still considered it');
  if (!/blood claim/.test(refusalOf(me, feud))) problems.push('the refusal does not name the claim');

  // THE DOWRY COMES OFF THE BOARD, not out of the air.
  const d = dowryOf(strong, 7);
  if (d.parcels <= 0) problems.push('a great house brought no land');
  if (dowryOf(small, 7).parcels >= d.parcels) problems.push('a small house brought as much land');
  if (JSON.stringify(dowryOf(strong, 7)) !== JSON.stringify(dowryOf(strong, 7))) {
    problems.push('the dowry is not pure');
  }

  // STEPCHILDREN ARE HIGH-SKILL AND NEARLY READY, which is the Shogun rule.
  if (!d.children.length) problems.push('a great house sent no children');
  if (!dowryOf(mid, 7).children.length) problems.push('a middling house sent no children');
  for (const k of d.children) {
    if ((k.blooded | 0) < 4) problems.push(`${k.name} arrived green`);
    if ((k.blooded | 0) >= 8) problems.push(`${k.name} arrived ALREADY elevatable, which skips the game`);
    if (!k.promoted) problems.push(`${k.name} arrived without a command`);
    if (!k.parentId) problems.push(`${k.name} is not on the family tree`);
    if (k.age < 14 || k.age > 19) problems.push(`${k.name} is ${k.age}, which is not a teenager`);
  }
  if (childrenOf({ id: 'z', power: 2 }, 1).length) problems.push('a tiny house sent children anyway');

  // THE LIFT IS CAPPED, AND SAYS SO.
  const big = liftFrom(RUNG.retained, { parcels: 4 });
  if (big.lift > MAX_LIFT) problems.push(`a marriage lifted ${big.lift} rungs`);
  if (!big.capped) problems.push('a match worth more than the cap did not report being capped');
  const top = liftFrom(RUNG.assize, { parcels: 4 });
  if (top.to > CEILING) problems.push('somebody married their way onto the Imperial Seat');
  if (liftFrom(RUNG.rider, { parcels: 0 }).lift !== 0) problems.push('a landless match still lifted');

  // AND THE BOARD HOLDS IT AGAINST YOU, in proportion.
  const w = wed(me, mid, 7);
  if (!w.ok) problems.push(`a consenting match failed: ${w.why}`);
  if (borrowedByMarriage(w.match) <= 0) problems.push('marrying into land costs nothing at all');
  if (borrowedByMarriage({ dowry: { parcels: 4 } })
      <= borrowedByMarriage({ dowry: { parcels: 1 } })) {
    problems.push('a larger dowry is not more obvious to the board');
  }
  if (!/married/i.test(w.line)) problems.push('nothing was said at the wedding');

  // ISSUE TAKES TIME, AND TIME IS THE POINT.
  const m = w.match;
  if (m.issue) problems.push('there was issue on the wedding day');
  let announced = null;
  for (let i = 0; i < ISSUE_AT; i++) announced = tickMarriage(m) || announced;
  if (!m.issue) problems.push(`no issue after ${ISSUE_AT} seasons`);
  if (!announced || !/heir/.test(announced.line)) problems.push('the heir arrived silently');

  // WIDOWHOOD: with issue the land stays, without it the land goes home.
  const kept = widowed(m);
  if (!kept.kept) problems.push('a marriage with issue lost the land anyway');
  if (widowed(m)) problems.push('a widow was widowed twice');

  const w2 = wed(me, mid, 9);
  const lost = widowed(w2.match);
  if (lost.kept) problems.push('a marriage with no issue kept the land');
  if (lost.parcels !== w2.match.dowry.parcels) problems.push('the wrong amount of land went home');
  if (!/no issue/.test(lost.line)) problems.push('the reason the land went home was not given');

  // AND THE PLATE READS DIFFERENTLY IN ALL THREE STATES.
  const lines = [matchLine(w2.match), matchLine(m), matchLine({ houseName: 'X', seasons: 1 })];
  if (new Set(lines).size !== 3) problems.push('the lineage plate cannot tell the three states apart');
  if (matchLine(null) !== '') problems.push('an unmarried rider had a marriage line');

  return problems;
}
