// ============================================================================
// DOWNFALL — v11.70. The reversals of fortune that take a house DOWN A RANK.
//
// Douglas, 2026-10-22: "we need the edge cases in the game where you take the
// Emperorship but you can be Demoted after a bad battle or a council kicking
// you lower" — and then: "getting kicked lower could be a from a really bad
// barbarian incursion, we need like Emilian Pugachev type barbarian disasters
// just kind of uncommon. also these reversals of fortune need to be built for
// all factions not just the player".
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// An Emperor could lose the Seat one way: a pretender pressing a claim at the
// season and winning the hearing (coronation.reignSeason). A lost battle only
// "bled" the reign, making the next pretender bolder. A rival Emperor lost the
// Seat when its head died, its house fell, or its claim stopped carrying for
// two counts (game.tickImperialSeat). Nothing ever put a house DOWN a rank but
// a rival's sword, and no disaster came from below.
//
// ── THE GREAT RISING ──────────────────────────────────────────────────────
// Pugachev's rising, 1773–75. Yemelyan Pugachev, a Don Cossack deserter, said
// he was the murdered Emperor Peter III, and the frontier rose behind him:
// the Yaik Cossacks, Bashkirs and Tatars, the serfs of the Ural works. He took
// forts, burned Kazan, and was broken by a regular army at Solenikova; his own
// Cossacks bound him and handed him over, and he died on the block in Moscow.
// The realm survived it and was not the same. Before him: the Jacquerie
// (1358), the English rising of 1381, Bolotnikov (1606), Stenka Razin
// (1670–71) — risings that ran for seasons, took towns, and were ended by a
// battle or by betrayal far more often than by time.
//
// Transposed: a pretender who says they are a dead heir raises the barbarian
// nests and the countryside against a house with ground to burn. Each season
// it is betrayed by its own, broken in the field, or it ravages a parcel and
// grows. A house that loses RISING.kickLoss parcels to one rising, or half its
// ground, is KICKED LOWER: whatever rank stood on that ground falls with it.
// Uncommon by construction: RISING.chance a season, never two at once, never
// again inside RISING.gap seasons.
//
// ── THE COUNCIL ───────────────────────────────────────────────────────────
// An Emperor who loses a great or pitched battle, or whose lands a rising
// ravages, is brought before the houses. Charles the Fat bought the Northmen
// off at Paris in 886 and the magnates deposed him the next year; the four
// Rhenish electors deposed Wenceslaus at Oberlahnstein in 1400; the electors
// deposed Adolf of Nassau in 1298. The vote: a house at feud deposes; a house
// tied by blood, marriage or oath stands by the Seat; the rest by their favour
// (to the rider) or their ambition (to a rival Emperor), swayed by the cause.
// Weighed by power. Under half: the Seat STANDS. Half or more: UNSEATED. Two
// thirds or more: unseated and STRIPPED of ground (two parcels at four
// fifths), and the rank that ground carried falls with it.
//
// ── IMPARTIAL ─────────────────────────────────────────────────────────────
// reversals.js's rule: nothing in this module knows which house is the
// player's. One function for every house; game.js applies the verdicts.
// ============================================================================

import { personName } from './onomasty.js';

/** The rising's dials. Season-cadence: a family year is four seasons (rider-family-clock). */
export const RISING = {
  chance: 0.05,     // a season, when none is abroad and the gap has run
  gap: 8,           // seasons from one rising's end to the next roll
  firstSeason: 4,   // the realm has to exist before it can rise
  minGround: 2,     // a house needs this much ground to rise against
  betrayal: 0.15,   // a season, from the second: its own hand it over
  grow: 0.15,       // a season it ravages, more join
  maxSeasons: 5,    // and then it is spent
  kickLoss: 3,      // parcels lost to one rising that kick a house lower
};

/** The council's lines. */
export const COUNCIL = {
  unseat: 0.5,      // the share of power that unseats
  strip: 2 / 3,     // and that strips ground
  stripTwo: 0.8,    // two parcels
  ambition: 0.7,    // a rival Emperor's peer this close in power wants the Seat
  sway: { great: 3, pitched: 2, rising: 3 },   // favour below this deposes after the cause
};

/** How much ground a house holds, whatever shape its register takes. */
export function groundOf(h) {
  if (!h) return 0;
  if (h.holdings instanceof Set) return h.holdings.size;
  if (Array.isArray(h.holdings)) return h.holdings.length;
  return h.parcels | 0;
}

/**
 * Which house the country rises against. Weighed by ground (more ground, more frontier to rise on) and a little by
 * power; a house needs RISING.minGround. `roll` 0..1. Null if no house qualifies.
 */
export function risingTarget(houses, roll) {
  const live = (houses || []).filter((h) => h && !h.ruined && !h.beaten && groundOf(h) >= RISING.minGround);
  if (!live.length) return null;
  const weights = live.map((h) => groundOf(h) + Math.floor((h.power | 0) / 40));
  const total = weights.reduce((a, b) => a + b, 0);
  let n = Math.floor((roll || 0) * total) % total;
  for (let i = 0; i < live.length; i++) {
    n -= weights[i];
    if (n < 0) return live[i];
  }
  return live[live.length - 1];
}

/** May a rising begin this season? */
export function risingMayRise(season, lastEnded, abroad, roll) {
  if (abroad) return false;
  if ((season | 0) < RISING.firstSeason) return false;
  if (lastEnded != null && (season | 0) - (lastEnded | 0) < RISING.gap) return false;
  return (roll || 0) < RISING.chance;
}

/**
 * Raise it. `hash` names the pretender; `claims` is whose heir they say they are (a dead Emperor, a fallen house).
 * Strength 0.6–1.1 of the house's power, and never under 8: a rising is not a riot.
 */
export function raiseRising(house, season, hash, claims, roll) {
  const power = Math.max(1, house.power | 0);
  return {
    id: `rising:${house.id}:${season | 0}`,
    houseId: house.id, houseName: house.name,
    pretender: personName(hash >>> 0),
    claims: claims || 'the true heir',
    strength: Math.max(8, Math.round(power * (0.6 + 0.5 * (roll || 0)))),
    seasons: 0, taken: 0, ground0: groundOf(house), kicked: false,
    began: season | 0, state: 'abroad',
  };
}

/**
 * One season of the rising against its house. Returns
 *   { kind: 'betrayed' | 'broken' | 'ravages', parcels, power, kicked, ended, says }
 * `parcels` and `power` are what the HOUSE loses (deltas the caller applies; the parcels go over to the rising).
 */
export function risingSeason(r, house, betrayRoll, fieldRoll) {
  r.seasons += 1;
  const power = Math.max(1, house.power | 0);
  if (r.seasons >= 2 && (betrayRoll || 0) < RISING.betrayal) {
    r.state = 'ended';
    return { kind: 'betrayed', parcels: 0, power: 0, kicked: false, ended: true,
      says: `The Pretender ${r.pretender} is bound by their own captains and handed to ${r.houseName}. The rising is over.` };
  }
  if ((fieldRoll || 0) < power / (power + r.strength)) {
    r.state = 'ended';
    const cost = Math.max(1, Math.ceil(r.strength * 0.15));
    return { kind: 'broken', parcels: 0, power: -cost, kicked: false, ended: true,
      says: `${r.houseName} meets the rising in the field and breaks it. The Pretender ${r.pretender} is taken. It cost ${cost} power.` };
  }
  const ground = groundOf(house);
  const parcels = Math.min(ground, r.strength >= power * 1.5 ? 2 : 1);
  const loss = Math.max(3, Math.round(power * 0.12));
  r.taken += parcels;
  r.strength = Math.round(r.strength * (1 + RISING.grow));
  let kicked = false;
  if (!r.kicked && (r.taken >= RISING.kickLoss || r.taken * 2 >= Math.max(2, r.ground0))) { r.kicked = true; kicked = true; }
  const ended = r.seasons >= RISING.maxSeasons || parcels >= ground;
  if (ended) r.state = 'ended';
  return { kind: 'ravages', parcels, power: -loss, kicked, ended,
    says: `The rising of ${r.pretender}, who says they are ${r.claims}, ravages the ground of ${r.houseName}: ${parcels} parcel${parcels === 1 ? '' : 's'} go over to it and ${loss} power is lost. It is ${r.strength} strong now.`
      + (kicked ? ` ${r.houseName} is kicked lower: the rank that stood on that ground falls with it.` : '')
      + (ended && r.seasons >= RISING.maxSeasons ? ' And then it is spent: the country goes home.' : '') };
}

/**
 * How one elector votes on an Emperor. `e`: { power, favour (to the rider, or null for a rival Emperor), feud, tie,
 * emperorPower }. `cause`: 'great' | 'pitched' | 'rising'. Returns 'depose' | 'keep'.
 */
export function electorVote(e, cause) {
  if (e.feud) return 'depose';
  if (e.tie) return 'keep';
  const sway = COUNCIL.sway[cause] || 2;
  if (e.favour != null) {
    if ((e.favour | 0) >= 6) return 'keep';   // the houses who carried the Seat
    return (e.favour | 0) < sway ? 'depose' : 'keep';
  }
  const ep = Math.max(1, e.emperorPower | 0);
  if ((e.power | 0) >= ep * COUNCIL.ambition) return 'depose';
  if ((cause === 'great' || cause === 'rising') && (e.power | 0) >= ep * 0.4) return 'depose';
  return 'keep';
}

/**
 * THE COUNCIL SITS. `electors`: [{ id, name, power, favour, feud, tie }]; `emperorPower`; `cause`.
 * Returns { verdict: 'stands' | 'unseated' | 'stripped', share, keep, depose, strip, voters, says }.
 */
export function councilVerdict(emperorName, emperorPower, electors, cause) {
  let keep = 0, depose = 0;
  const voters = [];
  for (const e of electors || []) {
    if (!e) continue;
    const vote = electorVote(Object.assign({ emperorPower }, e), cause);
    const w = Math.max(1, e.power | 0);
    if (vote === 'depose') depose += w; else keep += w;
    voters.push({ id: e.id, name: e.name, vote, power: w });
  }
  const share = keep + depose > 0 ? depose / (keep + depose) : 0;
  const why = cause === 'rising' ? 'with the country risen behind a pretender' : cause === 'great' ? 'after a great battle lost' : 'after a battle lost';
  const pct = Math.round(share * 100);
  if (share < COUNCIL.unseat) {
    return { verdict: 'stands', share, keep, depose, strip: 0, voters,
      says: `The houses sit in council on ${emperorName}, ${why}. ${pct}% of their power would unseat; the Seat stands.` };
  }
  const strip = share >= COUNCIL.strip ? (share >= COUNCIL.stripTwo ? 2 : 1) : 0;
  return { verdict: strip ? 'stripped' : 'unseated', share, keep, depose, strip, voters,
    says: `The houses sit in council on ${emperorName}, ${why}, and ${pct}% of their power votes to unseat. ${emperorName} is UNSEATED.`
      + (strip ? ` The council strips ${strip} parcel${strip === 1 ? '' : 's'} of ground besides, and the rank that ground carried falls with it.` : '') };
}

// V1176_COUNCIL_CONTINUITY — a removal is an adverse judgment, not a fresh vacant throne.
// Recount the SAME electorate and cause at the next hearing. No timer or extra
// penalty: a 51/49 majority can reverse immediately when favour, ties or power change.
// Keep the historical ballot untouched; current support is a separate calculation.
export function restorationVerdict(history, houseId, emperorPower, electors, legacyCause = 'pitched') {
  const reign = [...(history || [])].reverse().find((r) => r && r.kind === 'reign' && r.houseId === houseId);
  if (!reign || reign.to == null || !/deposed by .*council/.test(reign.endedBy || '')) return null;
  const cause = reign.council ? reign.council.cause
    : /country risen|rising/.test(reign.endedBy || '') ? 'rising' : legacyCause;
  const vote = councilVerdict(reign.houseName || reign.given || 'the former Emperor', emperorPower, electors, cause);
  const blocked = vote.share >= COUNCIL.unseat;
  return { ...vote, cause, blocked,
    says: `The restoration vote: ${Math.round(vote.share * 100)}% of house power still opposes your return (${vote.depose} against, ${vote.keep} for). `
      + (blocked ? 'The council maintains its judgment. Win support or change the balance of power before pressing again.'
        : 'The balance has changed; the Assize can hear the claim again.') };
}

/** A casualty comparison is not a verdict: a costly victory is still a victory. */
export function lostImperialBattle(side, result, plannedWinner, fieldStarted) {
  if (side !== 'A' && side !== 'B') return false;
  if (result) return side === 'A' ? result === 'defeat' || result === 'withdrawn' : result === 'victory';
  if (fieldStarted) return false; // a live, unresolved field supplies no verdict
  return (plannedWinner === 'A' || plannedWinner === 'B') && plannedWinner !== side;
}

export function selfCheck() {
  const problems = [];
  const H = (id, power, n) => ({ id, name: id, power, holdings: new Set(Array.from({ length: n }, (_, i) => `${id}${i}`)) });
  // the target: ground first, a house without ground is never risen against
  const board = [H('a', 40, 1), H('b', 60, 6), H('c', 120, 2)];
  const hits = { a: 0, b: 0, c: 0 };
  for (let i = 0; i < 100; i++) { const t = risingTarget(board, i / 100); if (t) hits[t.id]++; }
  if (hits.a) problems.push('a house with one parcel was risen against');
  if (!(hits.b > hits.c)) problems.push('ground did not draw the rising');
  // uncommon, never two at once, never inside the gap
  if (risingMayRise(10, null, { id: 'x' }, 0)) problems.push('two risings abroad at once');
  if (risingMayRise(2, null, null, 0)) problems.push('a rising before the realm stood');
  if (risingMayRise(10, 5, null, 0)) problems.push('a rising inside the gap');
  if (!risingMayRise(10, 1, null, 0.01) || risingMayRise(10, 1, null, 0.5)) problems.push('the season chance is not read');
  // a season: betrayal, the field, the ravage, the kick
  const house = H('b', 60, 6);
  const r = raiseRising(house, 10, 12345, 'the dead Emperor', 0.5);
  if (!(r.strength >= 8) || !r.pretender) problems.push('the rising rose without a name or a strength');
  const first = risingSeason(r, house, 0, 0.999);
  if (first.kind !== 'ravages' || !(first.parcels >= 1) || !(first.power < 0)) problems.push('a first season did not ravage');
  const r2 = raiseRising(house, 10, 9, 'x', 0.5); r2.seasons = 1;
  if (risingSeason(r2, house, 0.01, 0.5).kind !== 'betrayed') problems.push('the betrayal is not read');
  const r3 = raiseRising(house, 10, 9, 'x', 0.5);
  if (risingSeason(r3, house, 0.99, 0).kind !== 'broken') problems.push('a house that wins the field did not break it');
  const r4 = raiseRising(H('d', 30, 6), 10, 7, 'x', 1);
  let kicked = false;
  for (let s = 0; s < 5 && r4.state === 'abroad'; s++) { const ev = risingSeason(r4, H('d', 30, 6 - r4.taken), 0.99, 0.999); kicked = kicked || ev.kicked; }
  if (!kicked) problems.push('a rising that took three parcels did not kick the house lower');
  if (r4.state !== 'ended') problems.push('a rising outlived its seasons');
  // the council: feud deposes, ties keep, favour and ambition by the cause
  if (electorVote({ feud: true, favour: 9 }, 'pitched') !== 'depose') problems.push('a feud did not depose');
  if (electorVote({ tie: true, favour: -9 }, 'great') !== 'keep') problems.push('a tie did not keep');
  if (electorVote({ favour: 2 }, 'pitched') !== 'keep' || electorVote({ favour: 2 }, 'great') !== 'depose') problems.push('the cause did not sway the middle');
  if (electorVote({ favour: null, power: 80, emperorPower: 100 }, 'pitched') !== 'depose') problems.push('an ambitious peer did not depose');
  if (electorVote({ favour: null, power: 30, emperorPower: 100 }, 'pitched') !== 'keep') problems.push('a small house deposed after a pitched loss');
  const stands = councilVerdict('E', 100, [{ power: 50, favour: 8 }, { power: 20, favour: 1 }], 'pitched');
  const unseat = councilVerdict('E', 100, [{ power: 50, favour: 1 }, { power: 40, favour: 8 }], 'pitched');
  const strip = councilVerdict('E', 100, [{ power: 50, feud: true }, { power: 40, favour: -2 }, { power: 10, favour: 9 }], 'great');
  if (stands.verdict !== 'stands') problems.push('a council with the Seat\'s friends the heavier did not stand');
  if (unseat.verdict !== 'unseated') problems.push('a council at 56% did not unseat');
  if (strip.verdict !== 'stripped' || strip.strip !== 2) problems.push('a council at 90% did not strip two parcels');
  // V1176: the council's judgment is live, close reversals are allowed, history stays intact.
  const history = [{ kind: 'reign', houseId: 'a', to: 10, endedBy: 'deposed by the council', council: { cause: 'great' } }];
  const split = (against) => [{ power: against, favour: 0 }, { power: 100 - against, favour: 6 }];
  if (!restorationVerdict(history, 'a', 10, split(51)).blocked) problems.push('51% against restored the same claim');
  if (restorationVerdict(history, 'a', 10, split(49)).blocked) problems.push('49% against barred an immediate reversal');
  if (restorationVerdict(history, 'b', 10, split(99))) problems.push('another house inherited a removal');
  if (lostImperialBattle('A', 'victory', 'B', true)) problems.push('a costly victory called a removal council');
  if (!lostImperialBattle('A', 'defeat', 'A', true)) problems.push('a live defeat ignored for a stale plan');
  if (lostImperialBattle('A', null, 'B', true)) problems.push('an unfinished field counted as lost');
  if (!lostImperialBattle('B', 'victory', null, true)) problems.push('right-hand defeat ignored');
  return problems;
}
