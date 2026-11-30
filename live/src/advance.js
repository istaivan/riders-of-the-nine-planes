// ============================================================================
// A RETAINER'S OWN ADVANCEMENT — v5.47.
//
// ── WHY THIS EXISTS ───────────────────────────────────────────────────────
// `elevation.js` has asked one question about whether somebody may be put on a
// horse since v4.90: has he been in eight fights? That is a fine rule and it
// is one number, and one number is not a career. A man who has followed you
// for nine planes, been paid every season, been handed tack he could not use
// until now, and has four spearmen answering to him is READY in a way that
// somebody who happened to survive eight scraps is not.
//
// So: five accruals, and every one of them is a system this game already has
// rather than a counter invented to fill a table.
//
//   FIGHTS   `blooded` — what elevation.js already counted. Kept, and still
//            the largest single share, because being shot at is the thing.
//   XP       his OWN kills. A retainer who does the work should get the
//            credit for it, and until now every kill fed the cavalier alone.
//   SERVICE  seasons under your banner. Slow, unglamorous, and the reason a
//            quiet spearman eventually outranks a flashy one.
//   PAID     wages actually settled, from `arrears.js`. This is the one worth
//            noticing: a man you have PAID is a man you can put on a horse.
//            A man carrying four seasons of arrears is not, whatever else he
//            has done, and he will tell you so.
//   BORNE    tack and barding he is carrying as surplus, from `trickle.js`.
//            Somebody who has been handed a saddle he cannot use yet is
//            halfway to a rider already, and the player who has been doing
//            that deliberately should get the payoff.
//   HELD     men under him. Command is its own qualification.
//
// ── AND THE POINT OF A SPECTRUM RATHER THAN A GATE ────────────────────────
// `readiness()` returns 0..100 and `advanceLine()` says what is still short.
// A player should be able to look at somebody and know WHICH of the five
// things to go and do — "he wants paying" and "he wants blooding" are
// different afternoons, and a single locked/unlocked flag can say neither.
// ============================================================================

/**
 * THE FIVE ACCRUALS, and what each is worth.
 *
 * `full` is the amount that earns the whole share; anything past it is
 * capped, because a man in ninety fights is not nine times readier than a man
 * in ten and pretending otherwise would make one accrual the only one.
 */
import { pron } from './gender.js';   // v10.97 — the shortfall names her, not him

export const ACCRUALS = [
  { id: 'blooded', name: 'fights survived', share: 30, full: 8,
    read: (w) => w.blooded | 0,
    short: (n, who) => `${n} more fight${n === 1 ? '' : 's'} under ${pron(who).him}` },
  { id: 'xp', name: 'kills of his own', share: 20, full: 14,
    read: (w) => w.xp | 0,
    short: (n, who) => `${n} more of ${pron(who).his} own kills` },
  { id: 'service', name: 'seasons served', share: 15, full: 10,
    read: (w) => w.seasons | 0,
    short: (n) => `${n} more season${n === 1 ? '' : 's'} at your back` },
  { id: 'paid', name: 'wages settled', share: 20, full: 6,
    read: (w) => w.paidSeasons | 0,
    short: (n) => `${n} more season${n === 1 ? '' : 's'} of wages actually paid` },
  { id: 'borne', name: 'tack borne', share: 8, full: 3,
    read: (w) => w.tackBorne | 0,
    short: (n) => `${n} more piece${n === 1 ? '' : 's'} of tack to carry` },
  { id: 'held', name: 'men under him', share: 7, full: 4,
    read: (w) => (w.squad ? w.squad.length | 0 : 0),
    short: (n, who) => `${n} more ${pron(who).man}${n === 1 ? '' : ' or two'} answering to ${pron(who).him}` },
];

/** What a man must reach before anybody will put him on a horse. */
export const MOUNT_AT = 60;

/** And before he is fit to be elevated to a house of his own. */
export const ELEVATE_AT = 88;

/**
 * ARREARS ARE A HARD BRAKE, not a share.
 *
 * A retainer who is owed badly cannot be promoted however good he is, and it
 * is deliberately not folded into the percentage: a brake and a shortfall are
 * different problems and a player should be told which one they have. The
 * number is the souring band from `arrears.js`, 0..4.
 */
export const SOUR_REFUSES_AT = 3;

/** One accrual's earned share, capped. */
export function shareOf(acc, who) {
  if (!acc || !who) return 0;
  const have = Math.max(0, acc.read(who));
  const frac = Math.min(1, have / Math.max(1, acc.full));
  return Math.round(acc.share * frac);
}

/**
 * HOW READY HE IS, 0..100.
 *
 * Pure, and it takes no game: everything it reads is on the person. That is
 * what lets the Great Game score a rival's captains with the same function.
 */
export function readiness(who) {
  if (!who) return 0;
  let n = 0;
  for (const a of ACCRUALS) n += shareOf(a, who);
  return Math.min(100, n);
}

/** Which accruals are still short, dearest share first. */
export function shortfalls(who) {
  if (!who) return [];
  return ACCRUALS
    .map((a) => ({ acc: a, have: Math.max(0, a.read(who)), want: a.full }))
    .filter((r) => r.have < r.want)
    .sort((a, b) => b.acc.share - a.acc.share);
}

/**
 * MAY HE BE PUT ON A HORSE — and if not, WHICH thing to go and do.
 *
 * `sour` is his arrears band (0..4) when the caller has one. The refusal for
 * arrears is separate and worded differently on purpose: it is the one that
 * is the player's own fault.
 */
export function mayRide(who, sour = 0) {
  const p = pron(who);
  const are = p.he === 'they' ? 'are' : 'is';
  if (!who || !who.alive) return { ok: false, why: `${p.he} ${are} in no state to ride` };
  if (who.mount) return { ok: false, why: `${who.name || p.he} already has a horse` };
  if ((sour | 0) >= SOUR_REFUSES_AT) {
    const named = who.name || '';
    const be = (!named && p.he === 'they') ? 'are' : 'is';
    return {
      ok: false,
      sour: true,
      why: `${named || p.He} ${be} owed, and knows it. Offer ${p.him} a horse before ${p.his} `
         + `wages and ${p.he} will take neither.`,
    };
  }
  const n = readiness(who);
  if (n >= MOUNT_AT) return { ok: true, why: '', at: n };
  const need = shortfalls(who)[0];
  return {
    ok: false,
    at: n,
    why: `${who.name || p.He} is ${n} of ${MOUNT_AT}. `
       + (need ? `Wants ${need.acc.short(need.want - need.have, who)}.` : ''),
  };
}

/** And whether he is fit to be sent off with a house of his own. */
export function mayElevate(who, sour = 0) {
  const p = pron(who);
  if (!who || !who.mount) {
    return { ok: false, why: `a ${p.man} on foot does not found a house` };
  }
  if ((sour | 0) >= SOUR_REFUSES_AT) {
    return { ok: false, sour: true, why: `settle with ${p.him} first` };
  }
  const n = readiness(who);
  return n >= ELEVATE_AT
    ? { ok: true, why: '', at: n }
    : { ok: false, at: n, why: `${n} of ${ELEVATE_AT}` };
}

/** The line the kit pane and the party pane show. */
export function advanceLine(who, sour = 0) {
  if (!who) return '';
  const n = readiness(who);
  if (who.mount) {
    const e = mayElevate(who, sour);
    return e.ok ? `ready for a house of ${pron(who).his} own` : `mounted · ${n}/100`;
  }
  const r = mayRide(who, sour);
  return r.ok ? 'ready for a horse' : `${n}/${MOUNT_AT} toward a horse`;
}

// ---------------------------------------------------------------------------
// THE TICKERS. Small, and called from where the thing actually happens.
// ---------------------------------------------------------------------------

/** He was in a fight and came out of it. */
export function awardFight(who) {
  if (!who) return 0;
  who.blooded = (who.blooded | 0) + 1;
  return who.blooded;
}

/**
 * He killed something.
 *
 * Until now every kill in this game fed the cavalier and nobody else, which
 * meant a retainer who did the work got no credit for it anywhere. Worth is
 * the foe's own xp, floored at one so a rat still counts for something.
 */
export function awardKill(who, worth) {
  if (!who) return 0;
  who.xp = (who.xp | 0) + Math.max(1, worth | 0);
  return who.xp;
}

/** A season passed with him still at your back. */
export function awardSeason(who, paid) {
  if (!who) return 0;
  who.seasons = (who.seasons | 0) + 1;
  if (paid) who.paidSeasons = (who.paidSeasons | 0) + 1;
  return who.seasons;
}

/** He was handed a piece of tack he cannot use yet. */
export function awardTack(who, n = 1) {
  if (!who) return 0;
  who.tackBorne = (who.tackBorne | 0) + Math.max(1, n | 0);
  return who.tackBorne;
}

export function selfCheck() {
  const out = [];

  // The shares must total a hundred, or `readiness` is a percentage of
  // nothing and MOUNT_AT means whatever it happens to mean.
  const total = ACCRUALS.reduce((a, x) => a + x.share, 0);
  if (total !== 100) out.push(`the accruals total ${total}, not 100`);
  if (ACCRUALS.length < 5) out.push('fewer than five accruals — this is a gate, not a career');
  if (new Set(ACCRUALS.map((a) => a.id)).size !== ACCRUALS.length) {
    out.push('two accruals share an id');
  }
  for (const a of ACCRUALS) {
    if (!(a.full > 0)) out.push(`${a.id} can never be filled`);
    if (typeof a.read !== 'function') out.push(`${a.id} cannot be read`);
    if (typeof a.short !== 'function') out.push(`${a.id} cannot say what is missing`);
  }

  // NOBODY QUALIFIES ON ONE ACCRUAL ALONE. That is the whole reason for
  // replacing the single `blooded >= 8` gate, so it is asserted rather than
  // assumed: max out any ONE of them and he must still be short.
  for (const a of ACCRUALS) {
    const w = { alive: true, name: 'X' };
    if (a.id === 'held') w.squad = new Array(99).fill(0);
    else w[a.id === 'paid' ? 'paidSeasons' : a.id === 'borne' ? 'tackBorne' : a.id] = 999;
    if (readiness(w) >= MOUNT_AT) {
      out.push(`${a.id} alone is enough to earn a horse — the other four are decoration`);
    }
  }

  // And everything at once must be plenty.
  const done = {
    alive: true, name: 'X', blooded: 20, xp: 40, seasons: 20,
    paidSeasons: 20, tackBorne: 9, squad: [1, 2, 3, 4, 5],
  };
  if (readiness(done) !== 100) out.push(`a complete man scores ${readiness(done)}, not 100`);
  if (!mayRide(done).ok) out.push('a complete man was refused a horse');
  if (!mayElevate(Object.assign({ mount: {} }, done)).ok) {
    out.push('a complete mounted man cannot be elevated');
  }
  if (mayElevate(done).ok) out.push('a man on foot was elevated');

  // A fresh recruit is nowhere near, and is TOLD WHICH THING to go and do.
  const raw = { alive: true, name: 'Y' };
  if (readiness(raw) !== 0) out.push('a fresh recruit is already partway there');
  const r = mayRide(raw);
  if (r.ok) out.push('a fresh recruit may take a horse');
  if (!/fight/.test(r.why)) out.push('the refusal does not name the dearest shortfall');
  if (!/0 of 60/.test(r.why)) out.push('the refusal does not say how far off he is');

  // ARREARS ARE A BRAKE, and worded as the player's fault.
  const owed = mayRide(done, 4);
  if (owed.ok) out.push('a man owed four seasons was handed a horse anyway');
  if (!owed.sour) out.push('an arrears refusal is not marked as one');
  if (!/wages/.test(owed.why)) out.push('the arrears refusal does not mention wages');
  if (!mayRide(done, SOUR_REFUSES_AT - 1).ok) out.push('a mildly-owed man was refused');

  // The shortfall list is ordered by what is worth most, so a player is told
  // the most useful thing first.
  const half = { alive: true, name: 'Z', blooded: 2, xp: 1 };
  const s = shortfalls(half);
  if (!s.length) out.push('a half-made man is short of nothing');
  if (s[0].acc.id !== 'blooded') out.push('the dearest shortfall is not named first');

  // The tickers move what they say they move, and nothing else.
  const t = { alive: true, name: 'T' };
  awardFight(t); awardKill(t, 5); awardSeason(t, true); awardTack(t, 2);
  if (t.blooded !== 1) out.push('a fight was not recorded');
  if (t.xp !== 5) out.push('a kill was not recorded');
  if (t.seasons !== 1 || t.paidSeasons !== 1) out.push('a paid season was not recorded');
  if (t.tackBorne !== 2) out.push('tack borne was not recorded');
  awardSeason(t, false);
  if (t.seasons !== 2 || t.paidSeasons !== 1) out.push('an UNPAID season counted as paid');
  if (awardKill(t, 0) !== 6) out.push('a worthless kill counted for nothing at all');

  // And the line says something different at each stage.
  const early = advanceLine(raw);
  const ready = advanceLine(done);
  const horsed = advanceLine(Object.assign({ mount: {} }, done));
  if (early === ready || ready === horsed) out.push('the advance line reads the same throughout');
  if (!/toward a horse/.test(early)) out.push('an unready man is not told what he is short of');

  const woman = { alive: true, name: 'Cadota', sex: 'f' };
  const ww = mayRide(woman);
  if (/\bhim\b/.test(ww.why) || !/under her/.test(ww.why)) out.push('a woman is still told she has men under him');
  if (!/woman on foot/.test(mayElevate(woman).why)) out.push('a woman on foot was called a man');
  const man = { alive: true, name: 'Wat', sex: 'm' };
  if (!/under him/.test(mayRide(man).why)) out.push('a man lost him');

  return out;
}

export default { readiness, mayRide, mayElevate, advanceLine, awardKill, selfCheck };
