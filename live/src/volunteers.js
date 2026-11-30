// ---------------------------------------------------------------------------
// VOLUNTEERS — a friendly town's drifters follow a commander who has no men
// (v10.93).
//
// Douglas, 2026-10-17: "if we go in a friendly town, and any of the player's
// retinue has no infantry under them yet, let some people in the town want to
// go with whichever of the retinue lacks soldiers of whatever type, but that it
// doesn't drain the town's population (much) its mostly transient people
// wanting to be in an army and not the town's productive farmers etc" — "this
// can be gradual, most of the time but let it be random and sometimes they get
// huge".
//
// Pure. The game asks once per town per season (riding in and out again does
// not shake more loose), and only of a friendly town: one of your clients, or
// one whose mood is warm or grateful.
//
//   WHO WANTS MEN   every living commander of yours with nobody under him.
//   HOW MANY        mostly a trickle (none to two), sometimes a handful (two
//                   to four), and now and then a SURGE (eight to sixteen) —
//                   a muster-day crowd that wants to march.
//   OF WHAT KIND    the recruit his own trade leads (trickle.RECRUITS): bows
//                   and slings for an archer, bills and spears for a
//                   bulwark, oarsmen in a harbour town, spears otherwise.
//   THE TOWN        they are drifters and younger sons, not the farmers:
//                   one soul leaves the town for every twelve who march, and
//                   only from a town of more than three.
// ---------------------------------------------------------------------------

import { RECRUIT_BY_ID } from './trickle.js';
import { SQUAD_MAX } from './squads.js';

function mix(a, b, c) {
  let h = ((a >>> 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

/** A friendly town: yours, or warm or grateful toward you. */
export function isFriendly(site, moodId) {
  if (!site) return false;
  if (site.liege === 'you' || (site.faction && site.faction.id === 'you')) return true;
  return moodId === 'warm' || moodId === 'grateful';
}

/** Commanders of yours with nobody under them. */
export function wantingMen(party, muster) {
  const under = new Set((muster || []).filter((m) => m && m.alive !== false && m.squadOf).map((m) => m.squadOf));
  return (party || []).filter((c) => c && c.alive !== false && !under.has(c.id) && !under.has(c.name));
}

/** The recruit a commander's trade leads. */
export function recruitFor(commander, harbour) {
  if (harbour) return RECRUIT_BY_ID.oarsman;
  const job = String((commander && (commander.job || commander.name)) || '');
  if (/arch|bow|scout|thief|skirm|sling/i.test(job)) return RECRUIT_BY_ID.slinger;
  if (/arbal|crossbow/i.test(job)) return RECRUIT_BY_ID.crossbow;
  if (/bulwark|guard|pike|shield|bill/i.test(job)) return RECRUIT_BY_ID.billman;
  if (/smith|sap|engineer|miner/i.test(job)) return RECRUIT_BY_ID.sapper;
  return RECRUIT_BY_ID.spearman;
}

/** How many come for one commander: a trickle mostly, a handful sometimes, a surge now and then. */
export function draw(h) {
  const r = h % 100;
  if (r < 62) return { n: (h >>> 7) % 3, kind: 'trickle' };              // 0, 1 or 2
  if (r < 92) return { n: 2 + ((h >>> 7) % 3), kind: 'handful' };        // 2, 3 or 4
  return { n: 8 + ((h >>> 7) % 9), kind: 'surge' };                      // 8 .. 16
}

/** Souls the town loses for `n` who march: one in twelve, never below three. */
export function soulsLost(n, population) {
  const pop = population | 0;
  if (pop <= 3) return 0;
  return Math.min(pop - 3, Math.floor((n | 0) / 12));
}

/**
 * One visit: who joins whom. `seed` is the town and the season. Returns
 * [{ commander, recruit, n, kind, inSquad, overflow }], where at most
 * SQUAD_MAX go under the commander and a surge's overflow joins the line.
 */
export function volunteerVisit(seed, party, muster, opts = {}) {
  const out = [];
  const want = wantingMen(party, muster);
  want.forEach((c, i) => {
    const h = mix(seed >>> 0, i + 1, String(c.id || c.name).length * 31 + 7);
    const d = draw(h);
    if (!d.n) return;
    const inSquad = Math.min(d.n, SQUAD_MAX);
    out.push({ commander: c, recruit: recruitFor(c, opts.harbour), n: d.n, kind: d.kind, inSquad, overflow: d.n - inSquad });
  });
  return out;
}

export function selfCheck() {
  const problems = [];
  // the shape of the draw over many towns: mostly gradual, sometimes a surge
  const tally = { trickle: 0, handful: 0, surge: 0 };
  let zero = 0, max = 0;
  for (let i = 0; i < 4000; i++) {
    const d = draw(mix(i, 3, 5));
    tally[d.kind]++;
    if (!d.n) zero++;
    max = Math.max(max, d.n);
  }
  if (!(tally.trickle > tally.handful && tally.handful > tally.surge && tally.surge > 100)) problems.push(`the draw is not mostly gradual with surges: ${JSON.stringify(tally)}`);
  if (!(zero > 600) || max < 12) problems.push(`the draw never comes up empty or never surges (zero ${zero}, max ${max})`);
  // friendly
  if (!isFriendly({ liege: 'you' }, 'cold') || !isFriendly({}, 'warm') || isFriendly({}, 'plain')) problems.push('the friendly test is wrong');
  // who wants men
  const party = [{ id: 'a', alive: true, job: 'Retainer' }, { id: 'b', alive: true, job: 'Archer' }, { id: 'c', alive: false }];
  const muster = [{ id: 'm1', squadOf: 'a', alive: true }];
  const w = wantingMen(party, muster).map((c) => c.id);
  if (w.join(',') !== 'b') problems.push(`the wanting commanders are wrong: ${w}`);
  if (recruitFor({ job: 'Archer' }).id !== 'slinger' || recruitFor({ job: 'Bulwark' }).id !== 'billman' || recruitFor({ job: 'x' }, true).id !== 'oarsman' || recruitFor({ job: 'Retainer' }).id !== 'spearman') problems.push('the recruit for a trade is wrong');
  // the town barely notices
  if (soulsLost(2, 10) !== 0 || soulsLost(14, 10) !== 1 || soulsLost(30, 4) !== 1 || soulsLost(30, 3) !== 0) problems.push('the town is drained, or never touched');
  // a visit caps the squad and sends a surge's overflow to the line
  let surgeSeen = false;
  for (let s = 0; s < 400 && !surgeSeen; s++) {
    for (const v of volunteerVisit(s, party, muster)) {
      if (v.inSquad > SQUAD_MAX) problems.push('a squad was filled past its cap');
      if (v.kind === 'surge') { surgeSeen = true; if (v.overflow !== v.n - SQUAD_MAX) problems.push('a surge\'s overflow is miscounted'); }
    }
  }
  if (!surgeSeen) problems.push('no surge in four hundred visits');
  return problems;
}
