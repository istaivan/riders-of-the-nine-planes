// ============================================================================
// THE WOLF'S HEAD — v11.98 (V1198_WOLFS_HEAD). The Robin Hood arc, first cut.
//
// Douglas, 2026-11-11 (docs/ROADMAP_SOON_THE_WOLFS_HEAD.md keeps his words whole):
// a house sentenced to death, or to a ruinous demotion, may evade the court; it
// is outlawed and fights harder than a lawful house; it becomes "something of a
// folk hero", a standing it holds from then on; and it can reverse its outlawry
// if it stays alive long enough. The Bill has named Accusers; ridding them makes
// the reversal faster and cheaper; the retainers go after them intelligently;
// and the clientela arranges for their columns to come within reach, and says so.
//
// This module is the law of the arc: plain data on the ascent, pure functions,
// no ROT.RNG (every chance is a hash of the journey's seed and the facts, so a
// reload cannot re-roll a flight). game.js holds the doors.
//
// The five rules Douglas made VARIABLE, and the picking rule he confirmed for
// each ("no you got it right"), are termFor, mayRefuseFlight (submitOffered),
// killCounts, accuserCount and remnantFor below.
//
// Built in this cut: the choice and the flight; the outlaw's standing; the
// Accusers (named from facts, three kinds, dealt with five ways); heavier hosts
// and shut halls; the folk hero and the Ballad; the term; three roads back (the
// term outlasted, the pardon for service, redemption by fine); the retainers'
// errands; the clientela's steering.
// V1199_HUNT — the hunt is in: the fence, the trail, sanctuary.
// V1204_WOLFS_HEAD_BACK — the records for steps 8 to 11 are in this file:
// variant ids, the five remaining roads as data, a rival house's outlaw
// record, and the price of a steered link, the wager's odds, and an
// Accuser's train. Nothing here draws a plate, an honour, or a map mark.
// The playable rest of the arc is v12.05.
// Owed as play, v12.05: the other five roads, captivity and rescue,
// the levy's steadings beyond one night, rob-and-endow as a played action,
// the wager as a played action, the map mark and its price on the March,
// rival houses running the arc, the sixteen variants as played shapes,
// THE BILL as its own plate, the honours, and the splash.
// ============================================================================

export const MARK = 'V1198_WOLFS_HEAD';

// ---- the dials -------------------------------------------------------------
export const RUINOUS_NET = 9;          // a session's Attainder at this weight is ruinous
export const TERMS = { short: 4, middle: 8, long: 12 };   // seasons (Douglas: variable among these)
export const TERM_CUT = 0.25;          // each Accuser dealt with shortens the term by a quarter
export const TERM_FLOOR = 1;           // a term never falls below a season still to serve
export const HOST_SHIFT = 3;           // added to a house's jealousy: hosts.JEALOUSY_TILT, one tier's lean
export const ACCUSER_SHIFT = 2;        // and this much more from a house that signed the Bill
export const FINE_MULTIPLES = [5, 4, 3, 2];   // redemption: seasons of yield, falling with each Accuser dealt with
export const FINE_PER_PARCEL = 40;     // coin a lost parcel is priced at, a season
export const MAX_ACCUSERS = 5;
export const BALLAD = { season: 1, field: 3, accuser: 4, endowed: 2 };

export const KIND = { WRONGED: 'wronged', RIVAL: 'rival', ENGINEER: 'engineer' };

/**
 * FNV-1a, then murmur3's fmix32: the arc's only source of chance.
 *
 * The finaliser is not decoration. FNV-1a alone barely moves its HIGH bits
 * when only the last characters of the key change ("unlikely:5:0" ...
 * "unlikely:5:399"), and unit() reads exactly those bits: measured, 0 of 400
 * consecutive seasons fell under 0.15. fmix32 avalanches every input bit into
 * every output bit. (ground.js's sky reads the LOW bits with % 100, which FNV
 * does mix; its year-distribution check holds, so it is left as shipped.)
 */
export function hash(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
const unit = (text) => hash(text) / 4294967296;

// ---- state -----------------------------------------------------------------

/** Is this house outside the law right now? */
export function outlawed(a) { return !!(a && a.outlaw && !a.outlaw.ended); }
export function folkHero(a) { return !!(a && a.folkHero); }
export function ballad(a) { return (a && a.folkHero && a.folkHero.ballad) | 0; }

/** The wrongs a house has done that someone could sign a Bill over. Kept short. */
export function noteWrong(a, house, why) {
  if (!a || !house || house.id == null) return;
  if (!Array.isArray(a.wrongs)) a.wrongs = [];
  a.wrongs.push({ houseId: String(house.id), name: house.name || 'a house', why });
  if (a.wrongs.length > 12) a.wrongs.shift();
}

// ---- the five variable rules (confirmed) -----------------------------------

/** 1. The term: a ruinous Attainder defied is 4; a death sentence fled is 8; fled dirty, or by a house in breach of the Accord, 12. */
export function termFor({ sentence, dirty = false, accordBreaker = false } = {}) {
  if (sentence !== 'death') return TERMS.short;
  return (dirty || accordBreaker) ? TERMS.long : TERMS.middle;
}

/** 2. The death card: with a friend on the Bench both rows are offered; a wholly hostile Bench leaves flight only. */
export function submitOffered(sentence, friendsOnBench) {
  return sentence !== 'death' || (friendsOnBench | 0) > 0;
}

/** 3. What ridding an Accuser counts for, and whether it is a new breach. `how`: field, lists, errand, ruined, reconciled, exposed, refused. */
export function killCounts(kind, how) {
  if (kind !== KIND.WRONGED) return { weight: 1, breach: false };
  if (how === 'errand') return { weight: 1, breach: true };        // a knife in a true grievance is a new breach
  if (how === 'refused') return { weight: 0.5, breach: false };    // dead after a reconciliation was refused
  return { weight: 1, breach: false };                              // open field, the Lists, reconciled, ruined
}

/** 4. How many sign: always three for the engineered shapes, three to five after a lost war, else what the facts name (1 to 5). */
export function accuserCount(named, { engineered = false, lostWar = false } = {}) {
  const n = Math.max(0, named | 0);
  if (engineered) return 3;
  if (lostWar) return Math.min(MAX_ACCUSERS, Math.max(3, n));
  return Math.min(MAX_ACCUSERS, Math.max(1, n));
}

/** 5. The ruinous remnant: a great house keeps half; a middling one three; past twelve points, or a second time, the seat only. */
export function remnantFor(parcels, net, secondTime) {
  const held = Math.max(1, parcels | 0);
  if ((net | 0) > 12 || secondTime) return 1;
  if (held >= 10) return Math.ceil(held / 2);
  return Math.min(held, 3);
}

/** Is a session's order ruinous? */
export function ruinous(net, parcels) { return (net | 0) >= RUINOUS_NET && (parcels | 0) > 1; }

// ---- the Accusers ----------------------------------------------------------

/**
 * Name the Accusers from what the bill was made of. `candidates` come in the
 * order the facts were found: [{ houseId, name, why, kind }] with kind WRONGED
 * for a true grievance and RIVAL for a house that stands to gain. One row a
 * house (its first, so a wrong outranks an advantage); padded from `others`
 * (the heaviest houses) only when the count rule asks for more than the facts
 * name. A Rival is secretly an Engineer about one time in three, by the seed.
 */
export function nameAccusers(candidates, others, seed, opts = {}) {
  const seen = new Set(), rows = [];
  const take = (c, kind) => {
    if (!c || c.houseId == null || seen.has(String(c.houseId))) return;
    seen.add(String(c.houseId));
    rows.push({ houseId: String(c.houseId), name: c.name || 'a house', why: c.why || 'signed for advantage', kind, state: 'standing', how: null, reach: 0, share: 1, lastSeen: null });
  };
  for (const c of candidates || []) take(c, c.kind || KIND.RIVAL);
  const want = accuserCount(rows.length, opts);
  for (const o of others || []) { if (rows.length >= want) break; take(o, KIND.RIVAL); }
  const out = rows.slice(0, want);
  for (const r of out) {
    if (r.kind === KIND.RIVAL && unit(`engineer:${seed | 0}:${r.houseId}`) < 1 / 3) { r.kind = KIND.ENGINEER; r.known = false; r.kindKnown = false; }
    else { r.known = true; r.kindKnown = true; }
  }
  if (opts.engineered && !out.some((r) => r.kind === KIND.ENGINEER) && out.length) {
    const r = out.find((x) => x.kind === KIND.RIVAL) || out[out.length - 1];
    r.kind = KIND.ENGINEER; r.known = false; r.kindKnown = false;
  }
  return out;
}

export function accusers(a) { return (a && Array.isArray(a.accusers)) ? a.accusers : []; }
export function standing(a) { return accusers(a).filter((r) => r.state === 'standing'); }
export function accuserOf(a, houseId) { return accusers(a).find((r) => r.houseId === String(houseId)) || null; }

/** How much of the Bill has been answered: the sum of the weights of the Accusers dealt with. */
export function dealtWeight(a) { return accusers(a).reduce((n, r) => n + (r.state === 'dealt' ? (r.weight || 1) : 0), 0); }

/**
 * An Accuser is dealt with. Returns { row, breach, exposed } or null when the
 * house did not sign or is already dealt with. An Engineer beaten in the field
 * or found by an errand is EXPOSED: his kind becomes known.
 */
export function deal(a, houseId, how) {
  const r = accuserOf(a, houseId);
  if (!r || r.state !== 'standing') return null;
  const c = killCounts(r.kind, how);
  r.state = 'dealt'; r.how = how; r.weight = c.weight; r.reach = 0;
  const exposed = r.kind === KIND.ENGINEER && !r.known;
  if (exposed) { r.known = true; r.kindKnown = true; }
  if (a.folkHero) a.folkHero.ballad = (a.folkHero.ballad | 0) + BALLAD.accuser;
  return { row: r, breach: c.breach, exposed };
}

// ---- the flight ------------------------------------------------------------

/**
 * Breaking from the court. Odds from facts: the mount's top speed, the people
 * at the rider's back, a sworn lord to hold the door; the condemned run harder.
 * Returns { outcome: 'clean' | 'dirty' | 'lost', odds }.
 */
export function flight({ seed = 0, serial = 0, speed = 5, followers = 0, sworn = 0, sentence = 'death' } = {}) {
  const odds = Math.max(0.2, Math.min(0.95,
    0.35 + Math.min(8, speed | 0) * 0.04 + Math.min(6, followers | 0) * 0.03 + (sworn > 0 ? 0.1 : 0) + (sentence === 'death' ? 0.1 : 0)));
  const roll = unit(`flight:${seed | 0}:${serial | 0}`);
  const outcome = roll < odds * 0.6 ? 'clean' : roll < odds ? 'dirty' : 'lost';
  return { outcome, odds: Math.round(odds * 100) };
}

/** Begin the outlawry. `list` is nameAccusers()'s. Returns the outlaw record. */
export function begin(a, { season = 0, sentence = 'death', dirty = false, accordBreaker = false, list = [], flight = null, facts = null } = {}) {
  const shape = Object.assign({
    sentence, flight: flight || null, dirty: !!dirty, defied: sentence !== 'death',
  }, facts || {});
  a.outlaw = {
    since: season | 0, served: 0, term: termFor({ sentence, dirty, accordBreaker }),
    sentence, dirty: !!dirty, ended: null, lostParcels: 0,
    times: ((a.outlaw && a.outlaw.times) | 0) + 1,
    variantIds: variantsFor(shape), flight: shape.flight || null,
  };
  a.accusers = list;
  return a.outlaw;
}

// ---- the wolf's head -------------------------------------------------------

/** What an outlaw adds to a house's jealousy when it decides what to send. */
export function hostShift(a, houseId) {
  if (!outlawed(a)) return 0;
  const r = accuserOf(a, houseId);
  return HOST_SHIFT + (r && r.state === 'standing' ? ACCUSER_SHIFT : 0);
}

// ---- the hunt --------------------------------------------------------------
// V1199_HUNT. Town markets through a fence. A trail beside the day. Sanctuary.

export const FENCE_BUY = 5 / 4;     // a quarter more coin than a lawful house pays
export const FENCE_SELL = 3 / 4;    // and a quarter less when the fence buys
export const TRAIL_MAX = 5;
export const SANCTUARY_DAYS = 40;

export function fenceBuy(price, a) {
  const p = Math.max(0, price | 0);
  if (!outlawed(a)) return p;
  return Math.max(1, Math.round(p * FENCE_BUY));
}

export function fenceSell(price, a) {
  const p = Math.max(0, price | 0);
  if (!outlawed(a)) return p;
  return Math.max(1, Math.round(p * FENCE_SELL));
}

export function trailOf(a) { return outlawed(a) ? (a.outlaw.trail | 0) : 0; }

export function raiseTrail(a) {
  if (!outlawed(a)) return 0;
  a.outlaw.trail = Math.min(TRAIL_MAX, (a.outlaw.trail | 0) + 1);
  return a.outlaw.trail;
}

/** One night in a steading. The trail falls a step. The ride is not skipped. */
export function shelterNight(a) {   // V1202_MARCH_OUT
  if (!outlawed(a)) return 0;
  const before = a.outlaw.trail | 0;
  a.outlaw.trail = Math.max(0, before - 1);
  a.outlaw.sheltered = (a.outlaw.sheltered | 0) + 1;
  return before - (a.outlaw.trail | 0);
}

export function inSanctuary(a, day) {
  return outlawed(a) && (day | 0) < (a.outlaw.sanctuaryUntil | 0);
}

/** The forty days begin. The door spends them; this only names the last morning. */
export function beginSanctuary(a, day) {
  if (!outlawed(a)) return 0;
  a.outlaw.sanctuaryUntil = (day | 0) + SANCTUARY_DAYS;
  return a.outlaw.sanctuaryUntil;
}

/** More of the country turns out for a folk hero. Open country most of all. */
export function levyLift(folk, openCountry) {
  if (!folk) return 1;
  return openCountry ? 1.35 : 1.15;
}

// ---- the folk hero ---------------------------------------------------------

/** Earned by a season survived or a bounty host beaten; never lost. True the first time. */
export function makeFolkHero(a, season) {
  if (!a || a.folkHero) return false;
  a.folkHero = { since: season | 0, ballad: 0 };
  return true;
}

export function sing(a, n) { if (a && a.folkHero) a.folkHero.ballad = (a.folkHero.ballad | 0) + (n | 0); return ballad(a); }

/** What the Ballad adds to the renown the acclamation road is read from. */
export function balladRenown(a) { return ballad(a) * 12; }

// ---- the term and the roads back -------------------------------------------

/** Seasons still to serve, after every Accuser dealt with. */
export function termLeft(a) {
  if (!outlawed(a)) return 0;
  const o = a.outlaw;
  const term = Math.max(TERM_FLOOR, Math.ceil((o.term | 0) * Math.max(0, 1 - TERM_CUT * dealtWeight(a))));
  return Math.max(0, term - (o.served | 0));
}

/** What redemption by fine costs today. */
export function redemptionFine(a) {
  if (!outlawed(a)) return 0;
  const step = Math.min(FINE_MULTIPLES.length - 1, Math.floor(dealtWeight(a)));
  return FINE_MULTIPLES[step] * FINE_PER_PARCEL * Math.max(1, a.outlaw.lostParcels | 0);
}

/** The outlawry ends. `how`: 'term' | 'service' | 'fine'. The folk hero and the Ballad stay. */
export function reverse(a, how, season) {
  if (!outlawed(a)) return false;
  a.outlaw.ended = { how, season: season | 0 };
  return true;
}

/** A season passes on the outlaw. Returns { lapsed, becameHero }. */
export function season(a, seasonNow) {
  if (!outlawed(a)) return { lapsed: false, becameHero: false };
  a.outlaw.served = (a.outlaw.served | 0) + 1;
  const becameHero = makeFolkHero(a, seasonNow);
  sing(a, BALLAD.season);
  const lapsed = termLeft(a) <= 0;
  if (lapsed) reverse(a, 'term', seasonNow);
  return { lapsed, becameHero };
}

// ---- the retainers are not stupid ------------------------------------------

/**
 * The errand a column would run this season, or null. `people`: living
 * followers [{ name, level, school }]. The target is the standing Accuser whose
 * removal is worth most for the least risk: an unknown Engineer first for a
 * finder (lamplight, clerk), else a Rival, and a Wronged house last (a knife in
 * a true grievance is a breach). Nobody is sent at odds worse than even.
 */
export function proposeErrand(a, people, seed, seasonNow) {
  const targets = standing(a);
  if (!outlawed(a) || !targets.length || !(people || []).length) return null;
  const finder = (p) => /lamp|clerk|herald/i.test(String(p.school || p.job || ''));
  const rank = (r) => (r.kind === KIND.ENGINEER ? 0 : r.kind === KIND.RIVAL ? 1 : 2);
  const best = people.slice().sort((p, q) => (finder(q) - finder(p)) || ((q.level | 0) - (p.level | 0)))[0];
  const target = targets.slice().sort((r, s) => rank(r) - rank(s))[0];
  const odds = Math.min(0.85, 0.3 + Math.min(10, best.level | 0) * 0.04 + (finder(best) ? 0.15 : 0) + (target.reach ? 0.1 : 0));
  if (odds < 0.5) return null;
  const won = unit(`errand:${seed | 0}:${seasonNow | 0}:${target.houseId}`) < odds;
  return { who: best.name || 'a retainer', target, odds: Math.round(odds * 100), won, how: finder(best) && target.kind === KIND.ENGINEER ? 'exposed' : 'errand' };
}

// ---- the clientela arranges the meeting ------------------------------------

/**
 * One season's steering. `links`: the living clientela [{ name }] (client
 * towns, sworn men, kin). Each link has one try at drawing a standing Accuser's
 * column within reach; at most one succeeds a season. Returns
 * { link, target } and marks the target `reach`, or null.
 */
export function steer(a, links, seed, seasonNow) {
  const targets = standing(a).filter((r) => !r.reach);
  if (!outlawed(a) || !targets.length) return null;
  for (let i = 0; i < (links || []).length; i++) {
    if (unit(`steer:${seed | 0}:${seasonNow | 0}:${i}`) >= 0.5) continue;
    const target = targets[hash(`which:${seed | 0}:${seasonNow | 0}`) % targets.length];
    target.reach = 1; target.by = links[i].name || 'a friend'; target.lastSeen = 'within reach';
    return { link: links[i], target };
  }
  return null;
}

/** The Accuser the clientela has drawn within reach, if any: the next host sent is his, and near. */
export function withinReach(a) { return outlawed(a) ? (standing(a).find((r) => r.reach) || null) : null; }

// ---- the unlikely followers (folk heroes only) ------------------------------
//
// Douglas, 2026-11-11: "slight chances of people who would never have followed
// the cavalier, being a range of semi-powerful to quite powerful, who become
// unlikely sudden followers of the Folk Hero ... not large armies but very high
// quality in profession-class and which mounts they have and what gear they
// wear and other items that the small number of people possess" — and "only
// activated in the folk hero/outlaw thing". So: never for a house without the
// folk hero's standing; one at a time; rare; each a person with a reason.
//
// Shapes borrowed (names and words are the game's own): the knight who lent
// the outlaw money and rode out with him; the fighting friar; the sheriff's
// man who changed sides; the clerk who kept the bad accounts; the forester who
// knows every ride; the champion who would not fight for a lie; the heir of a
// house the same court ruined; the marshal of an absent lord's steward (the
// exile's desert); the seer of the Seat who saw it coming.

export const UNLIKELY_BASE = 0.04;      // a season, for a folk hero with no Ballad yet
export const UNLIKELY_PER_BALLAD = 0.004;
export const UNLIKELY_CAP = 0.15;
export const UNLIKELY_MAX = 3;          // never an army: three at most, ever, on a journey

/** The three grades, by how much of the world they leave to follow you. */
export const GRADE = {
  semi: { word: 'of some standing', hp: 34, atk: 7, pieces: 3, hostility: 10, mountShare: 0.5, accoutrement: 'mantle' },
  powerful: { word: 'of real power', hp: 44, atk: 9, pieces: 4, hostility: 14, mountShare: 0.25, accoutrement: 'signet' },
  quite: { word: 'of great power', hp: 56, atk: 11, pieces: 6, hostility: 18, mountShare: 0.1, accoutrement: 'signet', relic: true },
};

/** Who they are. `finder` people help an errand find an Engineer (proposeErrand reads the school). */
export const UNLIKELY = [
  { id: 'banneret', job: 'Knight-Banneret', school: 'drill', behavior: 'lancer', grade: 'powerful', why: 'sat with the court that condemned you, and will not sit with it again' },
  { id: 'friar', job: 'Friar-at-Arms', school: 'chirurgy', behavior: 'guard', grade: 'semi', why: 'keeps a rule older than the Bench, and the rule says the hungry are fed' },
  { id: 'sheriffcaptain', job: "Captain of the Bench's Guard", school: 'drill', behavior: 'guard', grade: 'powerful', why: 'was sent to bring you in, and came to see who was right' },
  { id: 'clerk', job: 'Clerk of the Exchequer', school: 'clerk', behavior: 'skirmish', grade: 'semi', why: 'kept the accounts your Accusers paid from, and has brought the ledger' },
  { id: 'verderer', job: 'Verderer of the Seat', school: 'lamplight', behavior: 'skirmish', grade: 'semi', why: 'knows every ride in the wood, and is tired of what the wood is used for' },
  { id: 'champion', job: 'Champion of the Lists', school: 'drill', behavior: 'lancer', grade: 'quite', why: 'would not ride for a lie in the sand' },
  { id: 'heir', job: 'Disinherited Heir', school: 'herald', behavior: 'lancer', grade: 'powerful', why: 'lost a house to the same court, and means to have it back beside you' },
  { id: 'marshal', job: "Marshal of the Steward's Host", school: 'drill', behavior: 'guard', grade: 'quite', why: "deserted the steward's host with the best of its harness" },
  { id: 'seer', job: 'Lamplighter of the Seat', school: 'lamplight', behavior: 'mage', grade: 'quite', why: 'saw this coming in the lamps, and chose the side the songs are sung for' },
];

/** This season's chance, or nought for a house without the standing, or with its three already. */
export function unlikelyChance(a) {
  if (!folkHero(a)) return 0;
  if (((a.unlikely && a.unlikely.length) | 0) >= UNLIKELY_MAX) return 0;
  return Math.min(UNLIKELY_CAP, UNLIKELY_BASE + ballad(a) * UNLIKELY_PER_BALLAD);
}

/**
 * Does somebody come this season? Returns the archetype and grade, or null.
 * Never twice the same kind of person. The Ballad lifts the grade: a long song
 * draws the great.
 */
export function unlikelyArrives(a, seed, seasonNow) {
  const p = unlikelyChance(a);
  if (!(p > 0) || unit(`unlikely:${seed | 0}:${seasonNow | 0}`) >= p) return null;
  const had = new Set((a.unlikely || []).map((u) => u.id));
  const open = UNLIKELY.filter((u) => !had.has(u.id) && (u.grade !== 'quite' || ballad(a) >= 8));
  if (!open.length) return null;
  const who = open[hash(`who:${seed | 0}:${seasonNow | 0}`) % open.length];
  return { archetype: who, grade: GRADE[who.grade], gradeId: who.grade };
}

/** Enter one on the house's record, so it is never the same person twice. */
export function noteUnlikely(a, archetype, name) {
  if (!a.unlikely) a.unlikely = [];
  a.unlikely.push({ id: archetype.id, name });
}

/** The mounts an unlikely follower may ride: the dearest share of the register, never a legend or the starting cob. */
export function mountPool(mounts, share) {
  const ordinary = (mounts || []).filter((m) => m && m.tier !== 0 && m.tier !== 8 && m.tier !== 16 && (m.cost | 0) > 0);
  const dear = ordinary.slice().sort((p, q) => (q.cost | 0) - (p.cost | 0));
  return dear.slice(0, Math.max(1, Math.round(dear.length * share)));
}

// ---- the records the rest of the arc reads (V1204_WOLFS_HEAD_BACK) --------
// Not played here. v12.05 draws the roads, the rivals, the shapes, THE BILL,
// the honours, and the splash. These functions only name the data.

export const VARIANT_IDS = [
  'greenwood', 'disinherited', 'engineered', 'list', 'fen', 'exiles-sword',
  'lesser', 'marsh-host', 'desert-power', 'returning-king', 'mask',
  'inherited-name', 'arena', 'vanished', 'loyal-forty-seven', 'browncoat',
];

/** Which of the sixteen shapes the facts light. Several may. Never a menu. */
export function variantsFor(facts) {
  const f = facts || {};
  const on = [];
  if (f.sentence === 'death' && f.flight === 'clean' && f.wild) on.push('greenwood');
  if (f.sentence === 'ruinous' && f.defied) on.push('disinherited');
  if (f.engineered) on.push('engineered');
  if ((f.accusers | 0) >= 3 && f.taken) on.push('list');
  if (f.water && f.waterMount) on.push('fen');
  if (f.offPlane) on.push('exiles-sword');
  if (f.sentence === 'lesser') on.push('lesser');
  if ((f.ballad | 0) >= 8 && f.otherOutlaws) on.push('marsh-host');
  if (f.nest && (f.nestRegard | 0) > 0) on.push('desert-power');
  if (f.emperorAbsent && f.wardenAccuser) on.push('returning-king');
  if (f.maskedCompanion) on.push('mask');
  if (f.diedHero && f.heirOfAge) on.push('inherited-name');
  if (f.flight === 'lost' && f.sentence === 'ruinous' && f.captive) on.push('arena');
  if (f.termOutlasted && !f.pardonSought && !f.reconciled) on.push('vanished');
  if (f.riderDown && f.retainersLive) on.push('loyal-forty-seven');
  if (f.lostWar) on.push('browncoat');
  return on;
}

/** Write the ids the facts light onto the outlaw record. */
export function stampVariants(a, facts) {
  if (!a || !a.outlaw) return [];
  const ids = variantsFor(facts);
  a.outlaw.variantIds = ids;
  if (facts && facts.flight) a.outlaw.flight = facts.flight;
  return ids;
}

/** Odds a new Emperor clears the roll. Favour and the Ballad, nothing else. */
export function amnestyOdds(a, facts) {
  const f = facts || {};
  const fav = Math.max(-8, Math.min(8, f.favour | 0));
  const song = Math.min(20, ballad(a));
  return Math.max(5, Math.min(90, 20 + fav * 4 + song * 2));
}

/**
 * The five roads still unplayed, as records. The term, the pardon for service,
 * and the fine stay on season() and redemptionFine(). Nothing here is a button.
 */
export function roadsOpen(a, facts) {
  if (!outlawed(a)) return [];
  const f = facts || {};
  const open = [];
  if (f.featReady) open.push({ id: 'feat', how: 'feat' });
  if (accusers(a).some((r) => r.kind === KIND.ENGINEER && r.known && r.state === 'dealt')) {
    open.push({ id: 'overturned', how: 'overturned' });
  }
  if (f.seatChanged) open.push({ id: 'amnesty', how: 'amnesty', odds: amnestyOdds(a, f) });
  if (f.acclaim || f.conquest) open.push({ id: 'seat', how: 'seat', election: false, precedent: false });
  const down = accusers(a).filter((r) => r.state === 'dealt').length;
  if (ballad(a) >= 8 && down >= 2) open.push({ id: 'judgment', how: 'judgment' });
  return open;
}

/** Record one of those roads. Returns false when the facts do not open it. */
export function takeRoad(a, how, seasonNow, facts) {
  if (!outlawed(a)) return false;
  if (!roadsOpen(a, facts).some((r) => r.how === how)) return false;
  a.outlaw.roadTaken = how;
  return reverse(a, how, seasonNow);
}

/** A rival house's outlawry, the same record begin() writes. Not drawn. */
export function rivalOutlaw(facts) {
  const f = facts || {};
  const sentence = f.sentence === 'death' ? 'death' : 'ruinous';
  const record = { houseId: f.houseId != null ? String(f.houseId) : null, name: f.name || 'a house' };
  begin(record, {
    season: f.season | 0, sentence, dirty: !!f.dirty, accordBreaker: !!f.accordBreaker,
    list: f.list || [], flight: f.flight || null, facts: Object.assign({ sentence }, f),
  });
  record.outlaw.lostParcels = f.lostParcels | 0;
  return record;
}

/** What using a clientela link costs, as data. The March does not draw it yet. */
export function exposePrice(link) {
  if (!link) return null;
  return { name: link.name || 'a friend', exposed: true, investedNext: true };
}

/** The wager's odds only. The Lists are not called. */
export function wager(seed, a, accuser) {
  if (!outlawed(a) || !accuser || accuser.houseId == null) return null;
  const odds = Math.max(0.2, Math.min(0.8,
    0.45 + (accuser.reach ? 0.1 : 0) - (accuser.kind === KIND.WRONGED ? 0.05 : 0)));
  const won = unit(`wager:${seed | 0}:${accuser.houseId}`) < odds;
  return { houseId: String(accuser.houseId), odds: Math.round(odds * 100), won };
}

/** Spare gear on an Accuser's train. The plate that endows it is v12.05. */
export function trainSpoils(accuser, pieces) {
  if (!accuser) return [];
  const from = String(accuser.houseId || '');
  const out = [];
  for (const it of pieces || []) {
    if (!it || it.consumable || it.sworn || it.cursed) continue;
    if (!it.slotType && !it.device && !it.ammo) continue;
    out.push({ name: it.name || 'a piece', from, worth: Math.max(4, it.worth | 0) });
  }
  return out;
}

// ---- what the Customs page says --------------------------------------------

export function rows(a) {
  if (!a || (!a.outlaw && !a.folkHero)) return [];
  const out = [];
  if (outlawed(a)) {
    out.push(`Your house is a wolf's head: outlawed for ${a.outlaw.sentence === 'death' ? 'fleeing a sentence of death' : 'defying a ruinous Attainder'}. ${termLeft(a)} season${termLeft(a) === 1 ? '' : 's'} of the term remain.`);
    out.push(`Every house sends heavier hosts and the halls are shut. F on the Customs page pays the redemption, ${redemptionFine(a)} coin. Break an outsider host and the Seat pardons you for the service.`);
    out.push(`The hue stands at ${trailOf(a)}. Two nights on one square, or a walled town, raises it. A shrine or a chapter house spends ${SANCTUARY_DAYS} days in one breath, and then the ride goes on.`);   // V1200_ONE_SUM
    // V1198_FINE_KEY — P is pause; the redemption is F on the Customs page
  } else if (a.outlaw && a.outlaw.ended) {
    const how = { term: 'the term was outlasted', service: 'pardoned for service', fine: 'redeemed by fine', feat: 'pardoned for the feat', overturned: 'the Bill was overturned', amnesty: 'cleared by a new Emperor', seat: 'the Seat pardoned its own house', judgment: 'you sat in judgment' }[a.outlaw.ended.how] || 'reversed';   // V1205_WOLF_ROAD
    out.push(`The outlawry is over: ${how}.`);
  }
  if (folkHero(a)) out.push(`Something of a folk hero, for good. The Ballad stands at ${ballad(a)}: it speaks for you on the acclamation road.`);
  for (const r of accusers(a)) {
    const kind = r.known ? (r.kind === KIND.WRONGED ? 'wronged' : r.kind === KIND.ENGINEER ? 'the engineer of it' : 'a rival') : 'a rival, as far as is known';
    const state = r.state === 'dealt' ? `dealt with (${r.how})` : r.reach ? `within reach: ${r.by} has drawn his column near` : 'standing';
    out.push(`Accuser: ${r.name}, ${kind} (${r.why}): ${state}.`);
  }
  return out;
}

// ---- self-check ------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // the hash is uniform where unit() reads it (the high bits): about a tenth of 2000 consecutive keys under 0.1
  let under = 0;
  for (let t = 0; t < 2000; t++) if (unit(`probe:1:${t}`) < 0.1) under += 1;
  if (under < 150 || under > 250) problems.push(`the arc's chance is not uniform: ${under} of 2000 under a tenth`);
  // the five variable rules
  if (termFor({ sentence: 'ruinous' }) !== 4 || termFor({ sentence: 'death' }) !== 8 || termFor({ sentence: 'death', dirty: true }) !== 12 || termFor({ sentence: 'death', accordBreaker: true }) !== 12) problems.push('the term does not vary as decided');
  if (!submitOffered('death', 1) || submitOffered('death', 0) || !submitOffered('ruinous', 0)) problems.push('the death card does not vary with the Bench');
  if (killCounts(KIND.WRONGED, 'field').breach || !killCounts(KIND.WRONGED, 'errand').breach || killCounts(KIND.WRONGED, 'refused').weight !== 0.5 || killCounts(KIND.RIVAL, 'errand').breach) problems.push('ridding a Wronged accuser does not vary by how he died');
  if (accuserCount(1, {}) !== 1 || accuserCount(9, {}) !== 5 || accuserCount(1, { engineered: true }) !== 3 || accuserCount(2, { lostWar: true }) !== 3 || accuserCount(0, {}) !== 1) problems.push('the number of Accusers does not vary as decided');
  if (remnantFor(12, 9, false) !== 6 || remnantFor(6, 9, false) !== 3 || remnantFor(6, 13, false) !== 1 || remnantFor(6, 9, true) !== 1 || remnantFor(2, 9, false) !== 2) problems.push('the ruinous remnant does not vary as decided');
  if (!ruinous(9, 4) || ruinous(8, 4) || ruinous(20, 1)) problems.push('the ruinous band is not nine points on a house with ground to lose');

  // the Accusers: one row a house, a wrong before an advantage, capped, padded only when asked
  const facts = [{ houseId: 'a', name: 'A', why: 'arms kept', kind: KIND.WRONGED }, { houseId: 'a', name: 'A', why: 'coalition', kind: KIND.RIVAL }, { houseId: 'b', name: 'B', why: 'coalition', kind: KIND.RIVAL }];
  const pad = [{ houseId: 'c', name: 'C' }, { houseId: 'd', name: 'D' }];
  let list = nameAccusers(facts, pad, 7, {});
  if (list.length !== 2 || list[0].kind !== KIND.WRONGED || list[0].why !== 'arms kept') problems.push('the Accusers are not one row a house with the wrong first');
  list = nameAccusers(facts, pad, 7, { engineered: true });
  if (list.length !== 3 || !list.some((r) => r.kind === KIND.ENGINEER) || list.find((r) => r.kind === KIND.ENGINEER).known) problems.push('an engineered Bill does not have three signatures and a hidden Engineer');
  if (nameAccusers([], [], 7, {}).length !== 0) problems.push('Accusers were invented from nothing');

  // the flight: the same seed and serial is the same flight; the three outcomes all occur
  const seenOutcomes = new Set();
  for (let s = 0; s < 200; s++) seenOutcomes.add(flight({ seed: s, speed: 5, followers: 2 }).outcome);
  if (seenOutcomes.size !== 3) problems.push('a flight cannot end all three ways');
  if (flight({ seed: 3, serial: 1 }).outcome !== flight({ seed: 3, serial: 1 }).outcome) problems.push('a reload re-rolls a flight');
  if (!(flight({ sentence: 'death' }).odds > flight({ sentence: 'ruinous' }).odds)) problems.push('the condemned do not run harder');

  // the arc on a stub ascent
  const a = {};
  if (outlawed(a) || hostShift(a, 'x') !== 0 || termLeft(a) !== 0) problems.push('a lawful house is treated as an outlaw');
  begin(a, { season: 5, sentence: 'death', list: nameAccusers([{ houseId: 'x', name: 'X', kind: KIND.WRONGED, why: 'arms kept' }, { houseId: 'y', name: 'Y', kind: KIND.RIVAL, why: 'coalition' }], [], 1, {}) });
  a.outlaw.lostParcels = 2;
  if (!outlawed(a) || a.outlaw.term !== 8 || termLeft(a) !== 8) problems.push('a death sentence fled is not eight seasons');
  if (hostShift(a, 'x') !== HOST_SHIFT + ACCUSER_SHIFT || hostShift(a, 'nobody') !== HOST_SHIFT) problems.push('an Accuser’s house does not lean harder than the rest');
  if (redemptionFine(a) !== 5 * FINE_PER_PARCEL * 2) problems.push('redemption is not five seasons of the lost ground');
  let s1 = season(a, 6);
  if (!s1.becameHero || !folkHero(a) || ballad(a) !== BALLAD.season || termLeft(a) !== 7) problems.push('a season survived does not make a folk hero and shorten the term');
  const d = deal(a, 'x', 'errand');
  if (!d || !d.breach || termLeft(a) !== 5 || redemptionFine(a) !== 4 * FINE_PER_PARCEL * 2) problems.push('an Accuser dealt with does not cut the term by a quarter and the fine by a step');
  if (deal(a, 'x', 'field') !== null || deal(a, 'nobody', 'field') !== null) problems.push('an Accuser was dealt with twice, or a stranger was');
  // the retainers choose well; the clientela steers and says who
  const errand = proposeErrand(a, [{ name: 'Wat', level: 2, school: 'drill' }, { name: 'Ysolde', level: 6, school: 'lamplight' }], 11, 7);
  if (!errand || errand.who !== 'Ysolde' || errand.target.houseId !== 'y') problems.push('the best finder was not sent at the standing Accuser');
  if (proposeErrand(a, [{ name: 'Green', level: 0 }], 11, 7) !== null) problems.push('a retainer was sent at worse than even odds');
  let steered = null;
  for (let t = 0; t < 12 && !steered; t++) steered = steer(a, [{ name: 'Lorncastle' }, { name: 'Sir Hob' }], 11, 100 + t);
  if (!steered || !withinReach(a) || withinReach(a).by !== steered.link.name) problems.push('the clientela never drew an Accuser within reach, or did not say who did');
  deal(a, 'y', 'field');
  if (withinReach(a) !== null || termLeft(a) !== 3) problems.push('a second Accuser dealt with did not clear the reach and halve the term');
  // roads back; the hero stays
  const b = JSON.parse(JSON.stringify(a));
  if (!reverse(b, 'fine', 9) || outlawed(b) || !folkHero(b) || hostShift(b, 'x') !== 0) problems.push('a redeemed house is still hunted, or lost its Ballad');
  let lapsed = false;
  for (let t = 0; t < 12 && !lapsed; t++) lapsed = season(a, 8 + t).lapsed;
  if (!lapsed || outlawed(a) || a.outlaw.ended.how !== 'term') problems.push('the term outlasted did not reverse the outlawry');
  if (balladRenown(a) !== ballad(a) * 12 || !(ballad(a) > 0)) problems.push('the Ballad does not speak on the acclamation road');
  const text = rows(a).join(' ');
  if (!/folk hero/.test(text) || !/Accuser: X/.test(text) || /undefined|NaN/.test(text)) problems.push('the page does not say the arc: ' + text);
  // the unlikely followers: never without the standing; rarer than common; never the same person twice; never an army
  if (unlikelyChance({}) !== 0 || unlikelyChance({ outlaw: { ended: null } }) !== 0) problems.push('an unlikely follower can come to a house that is not a folk hero');
  const hero = { folkHero: { ballad: 0 } };
  if (unlikelyChance(hero) !== UNLIKELY_BASE) problems.push('a new folk hero’s chance is not the base');
  hero.folkHero.ballad = 1000;
  if (unlikelyChance(hero) !== UNLIKELY_CAP) problems.push('the Ballad lifted the chance past its cap');
  let came = 0; const kinds = new Set();
  for (let t = 0; t < 400; t++) {
    const u = unlikelyArrives(hero, 5, t);
    if (!u) continue;
    came += 1; if (kinds.has(u.archetype.id)) problems.push('the same kind of person came twice');
    kinds.add(u.archetype.id); noteUnlikely(hero, u.archetype, 'x');
    if (!u.grade || !(u.grade.hp >= GRADE.semi.hp)) problems.push('an unlikely follower came without a grade');
  }
  if (came !== UNLIKELY_MAX) problems.push(`unlikely followers came ${came} times on a journey, not ${UNLIKELY_MAX}`);
  const low = { folkHero: { ballad: 0 } };
  for (let t = 0; t < 400; t++) { const u = unlikelyArrives(low, 9, t); if (u && u.gradeId === 'quite') { problems.push('a great follower came to a song not yet sung'); break; } if (u) noteUnlikely(low, u.archetype, 'y'); }
  const pool = mountPool([{ tier: 0, cost: 0 }, { tier: 8, cost: 99 }, { tier: 3, cost: 40, id: 'a' }, { tier: 6, cost: 30, id: 'b' }, { tier: 2, cost: 10, id: 'c' }, { tier: 5, cost: 20, id: 'd' }], 0.5);
  if (pool.map((m) => m.id).join('') !== 'ab') problems.push('the unlikely followers’ mounts are not the dearest half of the ordinary register');

  // the hunt. `a` has already outlasted the term, so this is a fresh outlawry.
  const wolf = {};
  begin(wolf, { season: 1, sentence: 'death', list: [] });
  if (fenceBuy(40, {}) !== 40 || fenceSell(40, {}) !== 40) problems.push('a lawful house trades through the fence');
  if (fenceBuy(40, wolf) !== 50 || fenceSell(40, wolf) !== 30) problems.push('the fence is not a quarter worse both ways');
  if (raiseTrail({}) !== 0 || trailOf(wolf) !== 0) problems.push('a trail was raised before anybody camped');
  if (raiseTrail(wolf) !== 1 || raiseTrail(wolf) !== 2) problems.push('the hue does not rise');
  for (let t = 0; t < 10; t++) raiseTrail(wolf);
  if (trailOf(wolf) !== TRAIL_MAX) problems.push('the hue does not stop');
  if (inSanctuary(wolf, 10) || beginSanctuary(wolf, 10) !== 50 || !inSanctuary(wolf, 49) || inSanctuary(wolf, 50)) problems.push('sanctuary is not forty days');
  if (levyLift(false, true) !== 1 || levyLift(true, false) !== 1.15 || levyLift(true, true) !== 1.35) problems.push('the folk hero does not raise more of the country on open ground');
  // plain data: it survives JSON
  const back = JSON.parse(JSON.stringify(a));
  if (!folkHero(back) || accusers(back).length !== 2 || outlawed(back)) problems.push('the arc did not survive the save');

  // V1204_WOLFS_HEAD_BACK — the records. The page does not grow a plate.
  if (VARIANT_IDS.length !== 16) problems.push('the sixteen variants are not sixteen');
  const sparks = [
    ['greenwood', { sentence: 'death', flight: 'clean', wild: true }],
    ['disinherited', { sentence: 'ruinous', defied: true }],
    ['engineered', { engineered: true }],
    ['list', { accusers: 3, taken: true }],
    ['fen', { water: true, waterMount: true }],
    ['exiles-sword', { offPlane: true }],
    ['lesser', { sentence: 'lesser' }],
    ['marsh-host', { ballad: 8, otherOutlaws: true }],
    ['desert-power', { nest: true, nestRegard: 2 }],
    ['returning-king', { emperorAbsent: true, wardenAccuser: true }],
    ['mask', { maskedCompanion: true }],
    ['inherited-name', { diedHero: true, heirOfAge: true }],
    ['arena', { flight: 'lost', sentence: 'ruinous', captive: true }],
    ['vanished', { termOutlasted: true }],
    ['loyal-forty-seven', { riderDown: true, retainersLive: true }],
    ['browncoat', { lostWar: true }],
  ];
  for (const [id, facts] of sparks) {
    const got = variantsFor(facts);
    if (!got.includes(id)) problems.push('variant ' + id + ' did not light');
  }
  if (variantsFor({}).length !== 0) problems.push('a ride with no facts was given a variant');
  const both = variantsFor({ sentence: 'death', flight: 'clean', wild: true, lostWar: true });
  if (!(both.includes('greenwood') && both.includes('browncoat'))) problems.push('two variants were not true of one ride');
  const stamped = {};
  begin(stamped, { season: 1, sentence: 'death', flight: 'clean', facts: { sentence: 'death', flight: 'clean', wild: true } });
  if (!stamped.outlaw.variantIds.includes('greenwood') || stamped.outlaw.flight !== 'clean') problems.push('a flight does not stamp its variant');
  if (!JSON.parse(JSON.stringify(stamped)).outlaw.variantIds.includes('greenwood')) problems.push('variant ids did not survive the save');
  if (stampVariants(stamped, { lostWar: true }).join(',') !== 'browncoat') problems.push('stamping did not replace the ids');

  const road = {};
  begin(road, {
    season: 1, sentence: 'death',
    list: nameAccusers([
      { houseId: 'e', name: 'E', kind: KIND.RIVAL, why: 'signed' },
      { houseId: 'f', name: 'F', kind: KIND.RIVAL, why: 'signed' },
      { houseId: 'g', name: 'G', kind: KIND.WRONGED, why: 'arms kept' },
    ], [], 1, { engineered: true }),
  });
  makeFolkHero(road, 2);
  sing(road, 8);
  const eng = accusers(road).find((r) => r.kind === KIND.ENGINEER);
  if (!eng || eng.kindKnown || eng.share !== 1) problems.push('an engineer was not hidden, or had no share');
  deal(road, eng.houseId, 'exposed');
  if (!eng.kindKnown) problems.push('an exposed engineer is still hidden');
  const other = standing(road)[0];
  if (other) deal(road, other.houseId, 'field');
  if (roadsOpen({}, { featReady: true }).length !== 0) problems.push('a lawful house had a road back');
  const open = roadsOpen(road, { featReady: true, seatChanged: true, favour: 2, acclaim: true });
  const openIds = open.map((r) => r.id);
  for (const id of ['feat', 'overturned', 'amnesty', 'seat', 'judgment']) {
    if (!openIds.includes(id)) problems.push('the road ' + id + ' is not a record');
  }
  const seatRoad = open.find((r) => r.id === 'seat');
  if (!seatRoad || seatRoad.election || seatRoad.precedent) problems.push('the Seat road opened election or precedent');
  const amnesty = open.find((r) => r.id === 'amnesty');
  if (!amnesty || !(amnesty.odds >= 5) || amnesty.odds > 90) problems.push('an amnesty has no odds');
  if (takeRoad(road, 'feat', 4, {}) !== false || !outlawed(road)) problems.push('a road opened with no fact');
  const copy = JSON.parse(JSON.stringify(road));
  if (!takeRoad(copy, 'feat', 4, { featReady: true }) || outlawed(copy) || copy.outlaw.ended.how !== 'feat') problems.push('a road was not recorded on the outlaw');

  const rival = rivalOutlaw({
    houseId: 'reed', name: 'House Reed', sentence: 'ruinous', season: 3,
    list: nameAccusers([{ houseId: 'you', name: 'you', kind: KIND.RIVAL, why: 'signed' }], [], 2, {}),
  });
  if (rival.outlaw.term !== 4 || !rival.outlaw.variantIds.includes('disinherited') || !season(rival, 4).becameHero) problems.push('a rival house does not run the same outlaw record');

  const w1 = wager(9, road, accusers(road)[0]);
  const w2 = wager(9, road, accusers(road)[0]);
  if (!w1 || w1.odds !== w2.odds || w1.won !== w2.won) problems.push('the wager is not odds, or a reload re-rolls it');
  if (wager(9, {}, accusers(road)[0]) !== null) problems.push('a lawful house was offered the wager');
  const spoils = trainSpoils(accusers(road)[0], [{ name: 'a ration', consumable: true }, { name: 'a mail shirt', slotType: 'body', worth: 10 }]);
  if (spoils.length !== 1 || spoils[0].worth !== 10 || spoils[0].from !== accusers(road)[0].houseId) problems.push('an Accuser\'s train did not keep the spare');
  if (exposePrice(null) !== null) problems.push('a missing link was priced');

  const linkWolf = {};
  begin(linkWolf, { season: 1, sentence: 'death', list: nameAccusers([{ houseId: 'z', name: 'Z', kind: KIND.RIVAL, why: 'signed' }], [], 3, {}) });
  let drew = null;
  for (let t = 0; t < 12 && !drew; t++) drew = steer(linkWolf, [{ name: 'Lorncastle' }], 11, 200 + t);
  if (!drew || drew.target.lastSeen !== 'within reach') problems.push('a steered Accuser has no last place');
  const price = exposePrice(drew && drew.link);
  if (!price || price.name !== 'Lorncastle' || !price.exposed || !price.investedNext) problems.push('a steered link has no price');
  if (/THE BILL|splash/.test(rows(linkWolf).join(' '))) problems.push('the Customs page drew a plate that is not playable');
  return problems;
}
