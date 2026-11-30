// ============================================================================
// PARLEY — the pane you get when you ride into somebody.
//
// v3.90, and it closes the oldest complaint in this file's neighbourhood:
// **the offers were not wired.** Somebody who wanted to join printed one line
// into the log — "y to take them on" — and the whole of your relationship with
// that person was a single boolean answered by a single key. A person is not
// a y/n.
//
// ── WHAT THIS IS MODELLED ON ──────────────────────────────────────────────
// The trainer's trade pane (v2.31). That pane works because it does three
// things a log line cannot:
//
//   1. It SHOWS THE COMPARISON before it asks. You see what you have and what
//      you are being offered, side by side, in the same units.
//   2. It NAMES THE PRICE, including the parts that were previously hidden.
//   3. It ASKS, and it can be walked out of for nothing.
//
// So a parley shows who this is, what they are worth, what they want, and
// every course open to you — with the ones you cannot afford still VISIBLE and
// carrying the reason. An option that vanishes when you cannot afford it
// teaches you nothing; an option greyed out with "3 coin, you hold 1" teaches
// you what to go and do.
//
// ── PURE ON PURPOSE ───────────────────────────────────────────────────────
// This file decides WHAT MAY BE SAID and never does any of it. Game.js maps
// `act` to a method. That is the same split `audience.js` uses, for the same
// reason: the rules are testable in a harness and the consequences are not.
// ============================================================================

import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
import { PG } from './polyglot.js';

/** Every course a parley can offer. Ids, not labels — labels are prose. */
export const ACT = {
  take:     'take',       // into the riding, at their wage
  ask:      'ask',        // what can you do?
  work:     'work',       // have you anything that wants doing?
  gift:     'gift',       // press coin on them
  duel:     'duel',       // try their arm, friendly
  audience: 'audience',   // hear them formally — a lord
  match:    'match',      // propose a marriage between the houses (v4.90)
  pressClaim: 'pressClaim', // v6.65 — ride for a fallen house's lost ground
  aside:    'aside',      // stand out of the way
  leave:    'leave',      // ride on
};

/** The keys, in the order the pane lists them. */
const KEYS = '123456789';

export const RUNG_WORTH = ['drover', 'runner', 'spearman', 'serjeant',
                           'armiger', 'household', 'knight', 'baron'];

/** Would this person ride with you if asked? The single most useful fact. */
/**
 * WOULD SOMEBODY OF THIS STANDING RIDE FOR SOMEBODY OF THAT STANDING? v5.46.
 *
 * Reported from play: "I had a baron following me at level 1." He would not.
 * Nothing anywhere compared the two ranks — `willing` asked only whether the
 * person was the sort who takes service at all, so the whole ladder was
 * flat and a peer of the realm fell in behind a nobody without comment.
 *
 * ── AND IT IS A SPECTRUM, WITH A FLOOR ────────────────────────────────────
 * A hard cutoff would be worse than the flat rule it replaces: it would mean
 * a rider learns the ladder as a wall and never sees anything above it. So
 * the chance falls away steeply with the GAP between the two stations and
 * never reaches zero, because there is always the one who does it for the
 * fun of the thing — the way an actor with every award there is will take a
 * bit part for scale, precisely because nobody can accuse them of needing to.
 *
 * A gap of nothing is a near-certainty. Three rungs up is a coin you would not
 * bet on. Six is a story people will retell.
 */
export const STOOP = [
  100,   // no gap at all: an equal rides with an equal
  92,    // one rung up: near-certain
  78,    // two rungs: likely (was 74)
  55,    // three rungs: coin-flip (was 48)
  35,    // four rungs: better than before (was 27)
  20,    // five rungs: the ambitious ride (was 14)
  12,    // six rungs: they have their reasons (was 8)
  7,     // seven rungs: rare but real (was 5)
  4,     // eight rungs (was 3)
  3,     // nine rungs (was 2) — and past here the floor
];

/** The floor, past the end of the table. Small, deliberate, and not zero. */
export const STOOP_FLOOR = 2;

/**
 * The percentage chance that somebody this much grander would stoop.
 *
 * `favour` is what you have DONE about it — regard earned, gifts given, deeds
 * they watched — and it is the half of this the player can actually work on.
 * Rank is slow and favour is not: you cannot climb four rungs this afternoon,
 * and you can put a good horse and a debt of gratitude in front of somebody
 * this afternoon. It is folded in as a multiplier rather than added, so it
 * lifts a bad chance a long way and a good one hardly at all — which is the
 * right shape, because the person who was already going to say yes does not
 * need persuading.
 */
export function stoopChance(theirRung, yourRung, favour = 0) {
  const gap = Math.max(0, (theirRung | 0) - (yourRung | 0));
  const base = gap < STOOP.length ? STOOP[gap] : STOOP_FLOOR;
  const f = Math.max(-40, Math.min(100, favour | 0));
  // Ill-will cuts it as sharply as goodwill lifts it: somebody grand who
  // thinks little of you is further away than the ladder alone says.
  const scaled = Math.round(base * (1 + f / 45));
  return Math.max(f < 0 ? 1 : STOOP_FLOOR, Math.min(100, scaled));
}

/**
 * WHAT YOU HAVE DONE ABOUT IT, as one number.
 *
 * Reads whatever the person happens to carry — the game has three or four
 * words for the same idea depending on which system introduced them — so a
 * caller does not have to know which one this particular figure was built by.
 */
export function favourOf(f) {
  if (!f) return 0;
  const regard = f.regard != null ? f.regard : (f.disposition | 0);
  return (regard | 0)
    + (f.impressed | 0) * 6
    + Math.min(5, (f.gifted | 0) || (f.gifts | 0)) * 8   // V1184_READ_NEVER_WRITTEN — the counter is `gifts`
    + (f.owes ? 15 : 0)
    + (f.listsBeaten ? 28 : 0)
    + (f.tributePaid ? 12 : 0)
    - (f.grudge | 0) * 10;
}

/**
 * AND THE ANSWER IS FIXED PER PERSON, not rolled per glance.
 *
 * Derived from their identity and the run, so walking away and coming back
 * cannot re-roll it. A door that opens if you knock enough times is not a
 * door, it is a delay — and worse, it would teach the player to knock.
 */
export function condescends(f, yourRung, seed, host) {
  if (!f) return false;
  const lift = hostLift(f, { rung: yourRung | 0, host: host | 0 });
  const chance = Math.min(100, stoopChance(f.rung | 0, yourRung | 0, favourOf(f)) + lift);
  if (chance >= 100) return true;
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  const key = String(f.id || f.name || '');
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  // The rung is mixed in as well, so a house that RISES is reconsidered — a
  // baron who would not ride for a nobody may well ride for a banneret, and
  // being told no once should not be permanent.
  h = Math.imul(h ^ ((yourRung | 0) + 1), 16777619) >>> 0;
  // AND SO IS FAVOUR, in bands. Mixing the raw number would re-roll the whole
  // decision every time regard moved by one, which is the flicker this is
  // supposed to prevent; mixing the BAND means a real change of standing in
  // their eyes gets a fresh hearing and a rounding error does not.
  h = Math.imul(h ^ (Math.floor(favourOf(f) / 15) + 8), 16777619) >>> 0;
  return (h % 100) < chance;
}

/**
 * IS THIS SOMEBODY WHO WOULD TAKE SERVICE — from YOU?
 *
 * `ctx.rung` is the cavalier's station. When it is absent the old flat
 * behaviour is kept, because a harness or an old save that does not pass it
 * should not silently lose everybody.
 */
export function isGrand(f) {
  return !!(f && (f.kind === 'lord' || f.kind === 'rival' || f.roaming
    || (f.rung | 0) >= 5));
}

/**
 * How many ride WITH them, as a number we can put against the cavalier's
 * host. An escort is the honest count; without one, standing is a floor
 * so a baron is not compared to a lone spear.
 */
export function followingOf(f) {
  if (!f) return 1;
  const escort = f.escort | 0;
  if (escort > 0) return escort;
  return Math.max(1, (f.rung | 0) + 1);
}

/**
 * v6.92 — A LARGER HOST IS A SMALL NUDGE, not a rewrite of the ladder.
 *
 * People above your station already stoop by the gap. If the cavalier's
 * aggregate following (the Williams SOULS count) is simply bigger than
 * theirs, they give a few extra points — two at a modest lead, eight at
 * a lot. Equals already ride; this only touches the ones who would have
 * to come down.
 */
export function hostLift(f, ctx = {}) {
  if (!f) return 0;
  const theirRung = f.rung | 0;
  const yourRung = ctx.rung | 0;
  if (theirRung <= yourRung && !isGrand(f)) return 0;
  const yours = ctx.host | 0;
  if (yours <= 1) return 0;
  const theirs = followingOf(f);
  if (yours <= theirs) return 0;
  const extra = yours - theirs;
  return Math.min(8, 2 + Math.floor(extra / 4));
}

export function willing(f, ctx = {}) {
  if (!f || f.retained) return false;
  if ((f.grudge | 0) > 0) return false;
  // v10.72 — An unexpected friend who rode in to help against a reprisal column,
  // portal drop / breach, or pitched battle offers their lance to the company
  // and is willing to take wages.
  // v10.99 — the road saw the nest fall, or the column break, and they would take wages.
  if (f.helpedReprisal || f.helpedDuskbreach || f.helpedBattle || f.noticedClear) return true;
  // v6.77 — A COURSE CARRIED IS AN INTRODUCTION. Lords and peers used to
  // refuse service no matter what the Lists had just proved. A grand person
  // beaten in a course will take wages LATER — not at the couch, the next
  // time the writ is offered. A proud few still will not (~one in four).
  if (f.listsBeaten && isGrand(f)) {
    let h = 2166136261 ^ ((ctx.seed | 0) >>> 0);
    const key = String(f.id || f.name || '');
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
    return (h % 100) < Math.min(100, 72 + hostLift(f, ctx));
  }
  const sort = f.kind === 'lesser' || f.kind === 'traveller' || !!f.fallen;
  if (!sort) return false;
  if (ctx.rung == null) return true;
  return condescends(f, ctx.rung | 0, ctx.seed | 0, ctx.host | 0);
}

/**
 * v6.89 — THE MON IS THE TAKE OPTION. The green circle-plus over a head
 * means this person would take wages from YOU, right now, the same test
 * `optionsFor` uses. A glance that skipped the rung was how a baron looked
 * hireable to a nobody.
 */
export function hireable(f, ctx = {}) {
  return willing(f, ctx);
}

/** What they want a season, in coin. Never zero — nobody rides for love. */
/**
 * THE WAGE LADDER, taken from the C muster. v5.48.
 *
 * This was `1 + rung` — linear, so a rung-6 captain cost seven and a spearman
 * cost one, and rank was very nearly free.
 *
 * `c/c_module.wasm` has carried a different and better answer since it was
 * written, and nobody could see it because the module was in no package:
 *
 *     rung   0   1   2   3   4   5   6
 *     C      1   2   4   6  10  15  24
 *     JS     1   2   3   4   5   6   7
 *
 * Superlinear, and it should be. A great captain is not seven spearmen, he is
 * twenty-four of them, and a retinue where rank is cheap is a retinue with no
 * decision in it. The whole arrears system depends on the bill being able to
 * outrun the purse; on the old curve it barely could.
 *
 * This is the first rule settled by the decision to READ THE C MODULE RULE BY
 * RULE rather than assume the JavaScript was the authority because it was the
 * half anybody could see. `tools/muster_parity.mjs` holds the two together.
 *
 * Past the C's seven rungs the curve is continued here rather than left to
 * fall off a cliff — `mu_wage(7)` returns -1, and a retinue does not stop
 * having ranks because a table ran out.
 */
export const WAGE_LADDER = [1, 2, 4, 6, 10, 15, 24];

/**
 * AND THE LADDER IS CHECKED AGAINST THE C, IN THE BROWSER.
 *
 * `WAGE_LADDER` above was taken from `c/muster.c`. Copying a table is how
 * tables drift, so the copy is compared to the original wherever the original
 * is loaded — which, until v5.48, was nowhere, because the module was in no
 * package.
 *
 * Returns the first rung that disagrees, or -1 when they match (or when the
 * module is absent, which is not a disagreement).
 */
export function ladderDrift() {
  const rungs = PG.muRungCount();
  if (rungs < 0) return -1;                    // no module: nothing to disagree with
  for (let r = 0; r < Math.min(rungs, WAGE_LADDER.length); r++) {
    if (PG.muWage(r) !== WAGE_LADDER[r]) return r;
  }
  return -1;
}

/**
 * v11.07 — ONE WAGE LADDER. A rung's wage, for every paid person: a hire's
 * rung and a companion's rank read this one function (companions.wageOf).
 * The C muster's ladder, then half again per rung beyond its table.
 */
export function ladderWage(rung) {
  const r = Math.max(0, rung | 0);
  if (r < WAGE_LADDER.length) return WAGE_LADDER[r];
  // Beyond the table, keep the shape: each further rung costs half again.
  let w = WAGE_LADDER[WAGE_LADDER.length - 1];
  for (let i = WAGE_LADDER.length; i <= r; i++) w = Math.round(w * 1.5);
  return w;
}

export function wageOf(f) {
  if (!f) return 1;
  if (f.wage != null) return Math.max(1, f.wage | 0);
  return ladderWage(f.rung);
}

/**
 * The rows the pane draws above the options: who this is, in the same units
 * the rest of the game uses. Deliberately short — a pane you have to study is
 * a pane you will stop reading.
 */
export function sheetOf(f, ctx = {}) {
  const rows = [];
  const rung = Math.max(0, Math.min(RUNG_WORTH.length - 1, f.rung | 0));
  if (f.kind === 'lesser' || f.fallen) {
    rows.push({ label: 'standing', value: RUNG_WORTH[rung] });
  } else if (f.calling) {
    rows.push({ label: 'calling', value: String(f.calling) });
  }
  if (f.kind === 'lord') {
    rows.push({ label: 'house', value: f.houseName || f.style || 'a hall of their own' });
    rows.push({ label: 'escort', value: (f.escort | 0) + ' riding with them' });
  } else {
    rows.push({ label: 'in a fight', value: (f.hp | 0) + ' of them, and they know it' });
  }
  if (willing(f, ctx)) {
    rows.push({ label: 'wage', value: wageOf(f) + ' coin the season', loud: true });
  }
  if ((f.impressed | 0) !== 0 || (f.grudge | 0) !== 0) {
    const g = f.grudge | 0, i = f.impressed | 0;
    rows.push({
      label: 'toward you',
      value: g > 0 ? 'sour, and they remember why'
           : i >= 6 ? 'they have decided about you, and it was well'
           : i > 0 ? 'warm enough' : 'they have not decided',
      judge: g > 0 ? 'worse' : i > 0 ? 'better' : 'same',
    });
  }
  if (ctx.onTheRoad) {
    rows.push({ label: 'met', value: 'on the open road, with nobody at their elbow' });
  }
  return rows;
}

/**
 * WHAT MAY BE DONE, and — where it may not — WHY NOT.
 *
 * Every option comes back in the list. `can:false` carries a `why` that names
 * the gate in the units the player can act on.
 */
export function optionsFor(f, ctx = {}) {
  const coin = ctx.coin | 0;
  const out = [];
  const wage = wageOf(f);

  if (willing(f, ctx)) {
    out.push({
      act: ACT.take,
      label: 'Take them on — ' + wage + ' coin the season',
      detail: ctx.partyFull
        ? 'The inner six are spoken for; they would ride with the muster.'
        : 'They fall in at your left.',
      // v5.43 - AND HE DOES NOT REFUSE FOR WANT OF COIN.
      //
      // This read `can: coin >= wage`, and a serjeant you could not pay was a
      // wall: the option greyed out and the player learned only "come back
      // richer". The rule now is the one the period ran on. He agrees, he
      // falls in, and he EXPECTS TO BE PAID — see `arrears.js`. The refusal
      // has not been removed, it has moved to the far more interesting place:
      // the day his patience runs out.
      can: true,
      why: '',
      credit: coin >= wage ? 0 : wage - coin,
      whyCredit: coin >= wage ? ''
        : `${pronOf(f).He} will take ${coin} down and carry ${wage - coin} against your name. `
        + `${pronOf(f).He} will not carry it forever.`,
    });
  } else if (f.retained) {
    out.push({
      act: ACT.ask, label: 'They already ride with you',
      detail: 'Nothing to settle here.', can: false,
      why: 'They took your wages already.',
    });
  } else if (f.kind === 'lesser' || f.kind === 'traveller' || f.fallen) {
    // V1187_KEPT — the file's own contract (optionsFor, above): every option comes
    // back in the list. The unwilling take row vanished instead of saying why.
    out.push({
      act: ACT.take,
      label: 'Take them on — ' + wage + ' coin the season',
      detail: '',
      can: false,
      why: (f.grudge | 0) > 0
        ? `${pronOf(f).He} carries a grudge against you (${f.grudge | 0}). Wages will not settle it yet.`
        : `${pronOf(f).He} will not ride for a name of your present standing. A greater name, or a kindness first.`,
    });
  }

  out.push({
    act: ACT.ask,
    label: 'Ask what they can do',
    detail: 'Costs nothing but the time, and time on a plane is not nothing.',
    can: true, why: '',
  });

  if (f.errand) {
    out.push({
      act: ACT.work,
      label: 'Ask whether anything wants doing',
      detail: String(f.errand),
      can: true, why: '',
    });
  }

  // COIN PRESSED ON SOMEBODY IS NOT A BRIBE, it is how a following starts.
  out.push({
    act: ACT.gift,
    label: 'Press two coin on them',
    detail: 'They will not forget it, and neither will anyone watching.',
    can: coin >= 2,
    why: coin >= 2 ? '' : 'Two coin, and you hold ' + coin + '.',
  });

  // THE COURSE. v6.77 — lords ride lists of their own. Refused only by
  // anyone already sworn to you. Carry a course against a lord or a peer
  // and they may take your writ later, for pay.
  if (!f.retained) {
    const grand = f.kind === 'lord' || f.kind === 'rival' || (f.rung | 0) >= 5;
    out.push({
      act: ACT.duel,
      label: grand
        ? 'Challenge them to a course'
        : 'Try their arm — a course, no blood',
      detail: grand
        ? 'Carry it and they may take your writ later, for pay. A close loss is a workout they remember.'
        : 'Win and they think better of you. Lose and they think about it anyway.',
      can: (ctx.hp | 0) > 4,
      why: (ctx.hp | 0) > 4 ? '' : 'Not in this state. Mend first.',
    });
  }

  // v6.65 — A FALLEN HOUSE'S CLAIM. A ruined lord names the house that took
  // them in; carry a course against that house and the ground comes back —
  // to you, with the lord sworn to you for carrying it.
  if (f.fallen && f.takenBy) {
    out.push({
      act: ACT.pressClaim,
      label: 'Press their claim — ride for the ground they lost',
      detail: `A course against ${f.takenBy}'s champion. Carry it and the `
            + 'parcel is yours, and they are yours with it.',
      can: (ctx.hp | 0) > 4,
      why: (ctx.hp | 0) > 4 ? '' : 'Not in this state. Mend first.',
    });
  }

  if (f.kind === 'lord' || f.lordId || f.fallen) {
    out.push({
      act: ACT.audience,
      label: 'Hear them formally',
      detail: 'A hall is a hall wherever it stands. Terms, tribute, and a pact.',
      can: true, why: '',
    });
    // v4.90 — THE MATCH. Stays on the list when it cannot be made, carrying
    // its `why`, exactly like every other option in this file: an offer that
    // disappears when you cannot afford it is an offer the player never learns
    // exists. `ctx.matchWhy` is empty when the house would consent.
    if (ctx.mayMatch) {
      out.push({
        act: ACT.match,
        label: 'Propose a match between the houses',
        detail: 'Land, and their children to command. Two rungs at most, and '
              + 'everybody will know how you got them.',
        can: !ctx.matchWhy && !ctx.married,
        why: ctx.married ? 'You are already married.' : (ctx.matchWhy || ''),
      });
    }
  }

  // STAND ASIDE. The politeness fix of v3.82, made explicit rather than
  // automatic: a person blocking a corridor can simply be ASKED.
  out.push({
    act: ACT.aside,
    label: 'Ask them to stand aside',
    detail: 'They will, if they were ever going to.',
    can: true, why: '',
  });

  out.push({
    act: ACT.leave,
    label: 'Ride on',
    detail: 'Nothing is settled and nothing is lost.',
    can: true, why: '',
  });

  return out.slice(0, KEYS.length).map((o, i) => Object.assign(o, { key: KEYS[i] }));
}

/** The whole pane, ready to draw. */
export function parleyFor(f, ctx = {}) {
  return {
    who: f,
    name: f.name || 'somebody on the road',
    kind: f.kind || 'lesser',
    title: willing(f, ctx) ? 'THEY WOULD RIDE WITH YOU'
         : f.kind === 'lord' ? 'A HALL, ON THE ROAD'
         : 'YOU HAVE MET SOMEBODY',
    rows: sheetOf(f, ctx),
    options: optionsFor(f, ctx),
    onTheRoad: !!ctx.onTheRoad,
  };
}

/** The option a key stands for, or null. */
export function pick(pane, k) {
  if (!pane) return null;
  return (pane.options || []).find((o) => o.key === k) || null;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const joiner = { name: 'Aud', kind: 'lesser', rung: 2, hp: 11, wage: 3 };
  const rich = parleyFor(joiner, { coin: 40, hp: 30 });
  const broke = parleyFor(joiner, { coin: 0, hp: 30 });

  // THE POINT OF THE FILE: a willing joiner can be taken on.
  const takeR = rich.options.find((o) => o.act === ACT.take);
  if (!takeR) problems.push('somebody willing to join offered no way to join');
  else if (!takeR.can) problems.push('a joiner could not be taken on with money in hand');

  // AND WHEN YOU CANNOT, HE COMES ANYWAY — ON ACCOUNT.
  //
  // v5.43 reversed this clause deliberately, and it is worth saying why the
  // old one was wrong rather than merely replacing it. It read
  //
  //     if (takeB.can) problems.push('a joiner was taken on for nothing');
  //
  // and it was guarding something real: free labour would be a bug. But
  // "cannot pay him today" and "gets him for nothing" are not the same thing,
  // and treating them as the same is what made an empty purse a WALL. He is
  // not free now; he is on credit, the debt is filed in `arrears.js`, and he
  // will leave with his kit when his patience runs out. So the assertion is
  // the opposite one, and the thing it really has to guard is that the credit
  // is RECORDED — a joiner who came for nothing and left no debt behind would
  // be the actual bug.
  const takeB = broke.options.find((o) => o.act === ACT.take);
  if (!takeB) problems.push('the offer vanished when it could not be afforded');
  else {
    if (!takeB.can) problems.push('a joiner refused for want of coin — he takes credit now');
    if (!(takeB.credit > 0)) problems.push('a joiner taken on an empty purse left no debt');
    if (!/carry/i.test(takeB.whyCredit || '')) {
      problems.push('the player was not told what is being carried against their name');
    }
    if (!/\d/.test(takeB.whyCredit || '')) problems.push('the credit line names no sum');
  }
  // And with money in hand there is NO credit, or everything is on account.
  if (takeR && (takeR.credit | 0) !== 0) {
    problems.push('a joiner paid in full still opened a debt');
  }

  // NO PANE MAY TRAP YOU, and leaving is always possible.
  for (const p of [rich, broke]) {
    const out = p.options.find((o) => o.act === ACT.leave);
    if (!out || !out.can) problems.push('a parley with no way out');
  }

  // KEYS ARE UNIQUE AND CONTIGUOUS FROM 1.
  const keys = rich.options.map((o) => o.key);
  if (new Set(keys).size !== keys.length) problems.push('two options share a key');
  if (keys[0] !== '1') problems.push('the option list does not start at 1');
  if (!pick(rich, '1')) problems.push('key 1 stands for nothing');
  if (pick(rich, 'z')) problems.push('an unbound key picked an option');

  // A LORD IS HEARD FORMALLY; A DROVER IS NOT.
  const lord = parleyFor({ name: 'Hesk', kind: 'lord', escort: 4, power: 30, hp: 40 },
                         { coin: 10, hp: 30 });
  if (!lord.options.some((o) => o.act === ACT.audience)) {
    problems.push('a lord could not be heard formally');
  }
  if (!lord.options.some((o) => o.act === ACT.duel)) {
    problems.push('a lord could not be challenged to a course');
  }
  if (willing({ name: 'Hesk', kind: 'lord', power: 30 })) {
    problems.push('a lord who had not been beaten offered to ride for pay');
  }
  {
    const high = { name: 'Ava', kind: 'lesser', rung: 7, id: 'ava-high' };
    const ctx = { rung: 0, seed: 1, coin: 40, hp: 30 };
    const take = !!(parleyFor(high, ctx).options.find((o) => o.act === ACT.take && o.can));   // V1187_KEPT — the row is shown greyed; the mon matches the taking, not the showing
    if (hireable(high, ctx) !== take) {
      problems.push('the hire mon and the take option disagreed on a grand lesser');
    }
    if (hireable({ name: 'Hesk', kind: 'lord', power: 30 }, ctx)) {
      problems.push('an unbeaten lord wore the hire mon');
    }
    const beaten = { name: 'Hesk', kind: 'lord', listsBeaten: true, power: 30, id: 'hesk-yes' };
    const paneB = parleyFor(beaten, ctx);
    if (hireable(beaten, ctx) !== !!(paneB.options.find((o) => o.act === ACT.take && o.can))) {   // V1187_KEPT
      problems.push('a beaten lord\'s mon did not match the take option');
    }
  }
  {
    let yes = 0;
    for (let i = 0; i < 40; i++) {
      if (willing({ name: 'Hesk', kind: 'lord', listsBeaten: true, power: 30, id: `lists-${i}` })) yes++;
    }
    if (yes < 20) {
      problems.push('a lord beaten in the lists would not take wages later');
    }
  }
  if (rich.options.some((o) => o.act === ACT.audience)) {
    problems.push('a drover held an audience');
  }

  // SOMEBODY ALREADY YOURS IS NOT OFFERED AGAIN.
  const mine = parleyFor({ name: 'Aud', kind: 'lesser', rung: 2, retained: true, hp: 9 },
                         { coin: 40, hp: 30 });
  if (mine.options.some((o) => o.act === ACT.take && o.can)) {
    problems.push('a follower already sworn was hired a second time');
  }

  // A SOURED PERSON IS NOT WILLING.
  if (willing({ kind: 'lesser', grudge: 2 })) problems.push('somebody sour read as willing');

  // --- THE STOOP -----------------------------------------------------------
  // An equal always will; the gap always costs; and it NEVER reaches zero,
  // because the whole point is that somebody grand occasionally does it for
  // the fun of the thing.
  if (stoopChance(0, 0) !== 100) problems.push('an equal would not ride with an equal');
  for (let gap = 1; gap < 14; gap++) {
    const here = stoopChance(gap, 0);
    const before = stoopChance(gap - 1, 0);
    if (here > before) problems.push(`a wider gap (${gap}) was easier than a narrower one`);
    if (here <= 0) problems.push(`a gap of ${gap} made it impossible — the floor is gone`);
  }
  if (stoopChance(40, 0) !== STOOP_FLOOR) problems.push('an enormous gap left the floor');
  if (stoopChance(2, 5) !== 100) problems.push('somebody LOWER than you refused to ride');

  // FAVOUR IS THE HALF YOU CAN WORK ON. Rank is slow; a gift is this
  // afternoon. It must lift a poor chance a long way and a good one hardly at
  // all, and ill-will must cut as sharply as goodwill lifts.
  if (stoopChance(6, 0, 60) <= stoopChance(6, 0, 0)) problems.push('favour bought nothing');
  if (stoopChance(6, 0, -40) >= stoopChance(6, 0, 0)) problems.push('ill-will cost nothing');
  const liftFar = stoopChance(6, 0, 60) / Math.max(1, stoopChance(6, 0, 0));
  const liftNear = stoopChance(1, 0, 60) / Math.max(1, stoopChance(1, 0, 0));
  if (liftFar <= liftNear) problems.push('favour helped the easy case more than the hard one');
  if (stoopChance(0, 0, 90) > 100) problems.push('a chance ran over a hundred');
  if (stoopChance(9, 0, -999) < 1) problems.push('ill-will made it flatly impossible');
  // And favour really moves people, over a crowd.
  const withGifts = (rung, fav) => {
    let yes = 0;
    for (let i = 0; i < 500; i++) {
      if (condescends({ id: `q${i}`, kind: 'lesser', rung, regard: fav }, 0, 4242)) yes += 1;
    }
    return yes;
  };
  if (withGifts(6, 70) <= withGifts(6, 0)) {
    problems.push('a crowd of barons was unmoved by being courted');
  }

  // Fixed per person: asking twice must give the same answer, or the door is
  // a delay and the player learns to knock.
  const stranger = { id: 'baron-1', kind: 'lesser', rung: 7 };
  const a1 = condescends(stranger, 0, 12345);
  for (let i = 0; i < 20; i++) {
    if (condescends(stranger, 0, 12345) !== a1) {
      problems.push('the same person answered differently on a second look');
      break;
    }
  }
  // But RISING is reconsidered — being told no once must not be permanent.
  let changed = false;
  for (let r = 0; r <= 9; r++) if (condescends(stranger, r, 12345) !== a1) changed = true;
  if (!changed) problems.push('climbing the ladder never changed anybody\'s mind');

  // And the spectrum really is one: over a crowd, a small gap must recruit
  // far better than a large one, and a large one must still recruit somebody.
  const crowdAt = (rung) => {
    let yes = 0;
    for (let i = 0; i < 500; i++) {
      if (condescends({ id: `p${i}`, kind: 'lesser', rung }, 0, 999)) yes += 1;
    }
    return yes;
  };
  const near = crowdAt(1), far = crowdAt(6), absurd = crowdAt(30);
  if (near <= far) problems.push('a small gap recruited no better than a large one');
  if (far <= 0) problems.push('six rungs up, nobody in five hundred would ever stoop');
  if (absurd <= 0) problems.push('at the floor, nobody in five hundred would ever stoop');
  if (absurd > near) problems.push('the absurd gap beat the near one');

  // A baron does not follow a nobody, MOSTLY — the reported complaint, as an
  // assertion over a crowd rather than a single roll.
  if (near < 200) problems.push('somebody one rung up almost never rides — too steep');
  if (far > 120) problems.push('a baron still follows a nobody about as often as not');

  // v6.92 — A LARGER HOST IS A SMALL NUDGE. People above your station
  // stoop a little more often when you simply have more followers than
  // they do. Equals already ride; a smaller host buys nothing; the lift
  // is a few points, not a rewrite of the ladder.
  {
    if (hostLift({ kind: 'lesser', rung: 0 }, { rung: 0, host: 20 }) !== 0) {
      problems.push('an equal was nudged by the host');
    }
    if (hostLift({ kind: 'lesser', rung: 6, escort: 8 }, { rung: 0, host: 6 }) !== 0) {
      problems.push('a smaller host still lifted a baron');
    }
    const aBit = hostLift({ kind: 'lesser', rung: 6, escort: 4 }, { rung: 0, host: 12 });
    if (!(aBit >= 2 && aBit <= 8)) problems.push('the host lift was not a bit: ' + aBit);
    const crowd = (host) => {
      let yes = 0;
      for (let i = 0; i < 500; i++) {
        if (condescends({ id: `h${i}`, kind: 'lesser', rung: 6 }, 0, 999, host)) yes += 1;
      }
      return yes;
    };
    const bare = crowd(0), many = crowd(24);
    if (many <= bare) problems.push('a larger following did not help with barons');
    if (many - bare > 80) problems.push('the following lift was more than a bit');
  }

  // THE SHEET SAYS THE WAGE OUT LOUD when there is one to say.
  if (!rich.rows.some((r) => /coin/.test(String(r.value)))) {
    problems.push('the sheet never named the wage');
  }

  // EVERY REFUSAL EXPLAINS ITSELF.
  for (const p of [rich, broke, lord, mine]) {
    for (const o of p.options) {
      if (!o.can && !o.why) problems.push('"' + o.label + '" refuses without saying why');
    }
  }
  return problems;
}
