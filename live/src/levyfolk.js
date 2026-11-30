// ============================================================================
// THE COUNTRYSIDE'S ANSWER — v11.79. One levy, every lord, no question asked.
// V1179_LEVY_FOLK
//
// The term is the select fyrd's and the feudal host's: about forty days, and
// then the people go home even when they are content, because the fields do
// not wait. A great call in harvest is shorter still. Calling the same
// country again tires it; a country that has decided it likes the lord tires
// slowly and forgets a grudge in a few quiet seasons; a country that has
// decided otherwise tires fast and, past a point, will not come. Past that,
// it arms. The armed country is one company on one square, never a carpet.
//
// Town morale is this module's number (a town's regard, where a town has
// one, only pulls it). House morale is sinews.moraleOf, passed in. The size
// the field already uses is battle.js levy strength and unittypes men; this
// file returns the one scale both sides multiply. It does not ask the player
// anything. A rival's peasants use this function with that rival's id.
// ============================================================================

import { levyLift } from './outlaw.js';   // V1199_HUNT — a folk hero, one scale, both sides

export const TERM_DAYS = 40;
export const LIKE = 40;
export const DISLIKE = -40;
export const RISE_ANGER = 78;
export const RISING_CAP_MAX = 4;

const RACES = ['human', 'ashling', 'stonewrought', 'thornborn', 'rimeling', 'duskborn', 'fenkin', 'brasskin'];

/** term / tire / memory are multipliers on the human. `home` is the arcana
 *  where that people are on their own ground. `harvest` shortens the term
 *  in the harvest season only. */
const KIN = {
  human:        { term: 1.00, tire: 1.00, memory: 1.00, home: null },
  ashling:      { term: 0.85, tire: 1.25, memory: 0.70, home: 'ember' },
  stonewrought: { term: 1.20, tire: 0.75, memory: 1.40, home: 'aether' },
  thornborn:    { term: 1.00, tire: 1.00, memory: 1.00, home: 'verdure', harvest: 0.55 },
  rimeling:     { term: 1.05, tire: 0.90, memory: 1.10, home: 'rime' },
  duskborn:     { term: 0.95, tire: 1.05, memory: 0.90, home: 'umbra' },
  fenkin:       { term: 1.10, tire: 0.80, memory: 0.85, home: null },
  brasskin:     { term: 1.00, tire: 0.85, memory: 1.15, home: 'aether' },
};

const PEOPLE = {
  human: 'human freeholders',
  ashling: 'ashling crofters',
  stonewrought: 'stonewrought masons',
  thornborn: 'thornborn planters',
  rimeling: 'rimeling herders',
  duskborn: 'duskborn smallholders',
  fenkin: 'fen-kin of the wet ground',
  brasskin: 'brasskin tenants',
};

function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

export function emptyBook() {
  return { regions: {}, pending: [], day: 0, seasonIndex: 0, seasonOfYear: 0, pressure: 1 };
}

export function raceOf(regionId) {
  return RACES[hashStr(regionId) % RACES.length];
}

// V1237_LEVY_PEOPLE - the plane's own people turn out (Douglas, 2026-11-17: "whatever the exotic plane suggests not necessarily humans")
export const HOME_SHARE = 60, MATERIAL_HUMANS = 70, SEABOARD_FENKIN = 12;
let PLANE_PEOPLE = true;
export function setPlanePeople(v) { PLANE_PEOPLE = !!v; return PLANE_PEOPLE; }
/** A countryside's people: on an exotic plane mostly its own (the KIN homes), on the Material plane mostly men. No arcana: raceOf. */
export function peopleOf(regionId, arcana = null, plane = null, seaboard = false) {
  if (!PLANE_PEOPLE || !arcana) return raceOf(regionId);
  const h = hashStr(`${regionId}|people`), r = h % 100;
  if (seaboard && r < SEABOARD_FENKIN) return 'fenkin';
  const home = RACES.filter((k) => KIN[k].home === arcana);
  if (plane === 'material') return r < MATERIAL_HUMANS ? 'human' : (r < 85 && home.length ? home[(h >>> 8) % home.length] : RACES[(h >>> 12) % RACES.length]);
  if (home.length && r < HOME_SHARE) return home[(h >>> 8) % home.length];
  if (r < HOME_SHARE + 20) return 'human';
  return RACES[(h >>> 12) % RACES.length];
}
export function peopleNameOf(race) { return PEOPLE[race] || null; }

export function termDays(race, seasonOfYear, arcana) {
  const kin = KIN[race] || KIN.human;
  let t = TERM_DAYS * kin.term;
  if ((seasonOfYear | 0) === 2 && kin.harvest) t *= kin.harvest;
  if (kin.home && arcana === kin.home) t *= 1.1;
  return Math.max(12, Math.round(t));
}

/** How many wild levies may stand at once. Standard and calm is one.
 *  High jealousy and high difficulty together can reach four. Never more. */
export function risingCap(pressure) {
  const p = Number(pressure) || 1;
  let n = 1;
  if (p > 1.35) n = 2;
  if (p > 1.9) n = 3;
  if (p > 2.5) n = 4;
  return Math.min(RISING_CAP_MAX, n);
}

/** rival is difficulty.rival; jealousyMean is hosts.jealousy averaged, 0..1. */
export function pressureOf(rival, jealousyMean) {
  const r = Math.max(0.7, Number(rival) || 1);
  const j = clamp(Number(jealousyMean) || 0, 0, 1);
  return r * (1 + j);
}

/** One square's worth of angry country. A war-band, or a small raid when
 *  both the anger and the pressure are high. Never a host of thousands. */
export function risingHeadcount(anger, pressure) {
  const a = clamp(anger | 0, 0, 100);
  const p = clamp(Number(pressure) || 1, 0.7, 2.4);
  let men = 60 + Math.round(a * 0.7);
  if (a >= 90 && p >= 1.9) men = 200 + Math.round((a - 90) * 4);
  return clamp(men, 50, 600);
}

function ensure(book, id) {
  if (!book.regions) book.regions = {};
  if (!book.regions[id]) book.regions[id] = { morale: 60, fatigue: 0, anger: 0, regard: {}, quiet: 0 };
  if (!book.regions[id].regard) book.regions[id].regard = {};
  return book.regions[id];
}

function moodScale(rec, regard) {
  const m = 1 + ((rec.morale | 0) - 60) / 200;
  const g = 1 + clamp(regard | 0, -40, 40) / 400;
  const f = Math.max(0.25, 1 - (rec.fatigue | 0) / 140);
  return m * g * f;
}

function say(rec, seasonIndex, lordId, kind, race, name, player) {
  if (!kind) return null;
  if (kind !== 'rise' && kind !== 'refused' && !player) return null;
  const key = `${seasonIndex}:${lordId}:${kind}`;
  if (rec.told === key) return null;
  rec.told = key;
  const people = PEOPLE[race] || PEOPLE.human;
  const where = name || 'that country';
  if (kind === 'rise') return `The ${people} of ${where} have left the fields armed. A wild levy is on the roads.`;
  if (kind === 'home') return `The ${people} of ${where} have gone back to the fields. Their term is served.`;
  if (kind === 'refused') return `The ${people} of ${where} will not come. They have had enough of being called.`;
  if (kind === 'thin') return `Few of the ${people} of ${where} turned out. That country has been called too often.`;
  if (kind === 'glad') return `The ${people} of ${where} turned out readily.`;
  return null;
}

/**
 * One country answers one caller. Mutates the book. `scale` 1 is the levy
 * the field already had; 0 means they are not on it. No question is asked.
 */
export function answer(book, q = {}) {
  const id = String(q.regionId || '');
  if (!book || !id) return { scale: 1, line: null, kind: null };
  const rec = ensure(book, id);
  const lordId = String(q.lordId || 'you');
  const day = q.day | 0;
  const seasonIndex = q.seasonIndex | 0;
  const race = RACES.includes(q.race) ? q.race : peopleOf(id, q.arcana || null, q.plane || null, !!q.seaboard);   // V1237_LEVY_PEOPLE
  const kin = KIN[race] || KIN.human;
  rec.race = race;
  if (q.name) rec.name = String(q.name);
  const pressure = clamp(Number(q.pressure) || (book.pressure || 1), 0.7, 2.4);

  if (rec.morale == null) rec.morale = 60;
  if (typeof q.townRegard === 'number') {
    const pulled = clamp(60 + (q.townRegard | 0) * 4, 5, 100);
    rec.morale = Math.round((rec.morale | 0) * 0.7 + pulled * 0.3);
  }
  if (typeof q.holderMorale === 'number') {
    rec.morale = Math.round((rec.morale | 0) + ((q.holderMorale | 0) - (rec.morale | 0)) * 0.15);
  }
  rec.morale = clamp(rec.morale | 0, 5, 100);

  const inTerm = rec.termUntil != null && (rec.termSeason | 0) === seasonIndex && day < (rec.termUntil | 0);
  const goneHome = rec.termUntil != null && (rec.termSeason | 0) === seasonIndex && day >= (rec.termUntil | 0);
  if (goneHome) {
    return {
      scale: 0, kind: 'home', regionId: id, lordId,
      line: say(rec, seasonIndex, lordId, 'home', race, rec.name, !!q.player),
    };
  }

  let serving = 1;
  if (inTerm && String(rec.termLord) !== lordId) serving = 0.35;
  if (!inTerm) {
    rec.termUntil = day + termDays(race, q.seasonOfYear, q.arcana);
    rec.termSeason = seasonIndex;
    rec.termLord = lordId;
  }

  const regard0 = rec.regard[lordId] | 0;
  const fond = regard0 >= LIKE;
  const hard = regard0 <= DISLIKE;
  if (serving >= 1) {
    let tire = kin.tire * (fond ? 0.45 : hard ? 1.75 : 1);
    if (kin.home && q.arcana && q.arcana !== kin.home) tire *= 1.15;
    if (kin.home && q.arcana === kin.home) tire *= 0.85;
    if (race === 'fenkin' && q.seaboard) tire *= 0.85;
    const angerMul = fond ? 0.35 : hard ? 2.2 : 1;
    rec.fatigue = clamp(Math.round((rec.fatigue | 0) + 10 * tire * pressure), 0, 100);
    const angerAdd = (6 + ((rec.fatigue | 0) > 40 ? 6 : 0)) * angerMul * pressure;
    rec.anger = clamp(Math.round((rec.anger | 0) + angerAdd), 0, 100);
    rec.lastSeason = seasonIndex;
    rec.quiet = 0;
    const nextRegard = (rec.fatigue | 0) > 45
      ? regard0 - (hard ? 6 : 3)
      : ((rec.morale | 0) >= 70 ? regard0 + (fond ? 2 : 1) : regard0);
    rec.regard[lordId] = clamp(nextRegard, -100, 100);
    rec.morale = clamp((rec.morale | 0) - 2 - Math.round((rec.fatigue | 0) / 25), 5, 100);
  }

  const regard = rec.regard[lordId] | 0;
  let scale = moodScale(rec, regard) * serving;
  let kind = null;
  if ((rec.anger | 0) >= RISE_ANGER && regard <= DISLIKE && (rec.fatigue | 0) >= 55) {
    scale = 0;
    kind = 'rise';
    rec.pendingRise = true;
  } else if ((rec.fatigue | 0) >= 72 && regard <= DISLIKE) {
    scale = 0;
    kind = 'refused';
  } else if (scale < 0.62) kind = 'thin';
  else if (scale > 1.08 && regard >= LIKE) kind = 'glad';
  if (kind !== 'rise' && kind !== 'refused') scale = clamp(scale, 0, 1.25);
  if (q.folkHero && scale > 0 && kind !== 'rise' && kind !== 'refused') {
    scale = Math.min(1.6, Math.round(scale * levyLift(true, !!q.openCountry) * 100) / 100);   // V1199_HUNT
  }
  const rising = kind === 'rise' ? {
    regionId: id, lordId, name: rec.name || id, race,
    men: risingHeadcount(rec.anger, pressure),
    line: null,
  } : null;
  const line = say(rec, seasonIndex, lordId, kind, race, rec.name, !!q.player);
  if (rising) rising.line = line;
  return { scale, kind, line, regionId: id, lordId, rising, race, peopleName: PEOPLE[race] || null };   // V1237_LEVY_PEOPLE - who turned out
}

/**
 * Quiet countries forget a step. Countries that armed this season are handed
 * back, angriest first, at most risingCap of them.
 */
export function seasonRest(book) {
  if (!book || !book.regions) return { risings: [] };
  const season = book.seasonIndex | 0;
  const pressure = Number(book.pressure) || 1;
  const cap = risingCap(pressure);
  const cooldown = pressure > 2 ? 2 : 3;
  for (const rec of Object.values(book.regions)) {
    if (rec.lastSeason == null) continue;
    if ((rec.lastSeason | 0) === season) { rec.quiet = 0; continue; }
    const mem = (KIN[rec.race] || KIN.human).memory || 1;
    rec.fatigue = Math.max(0, (rec.fatigue | 0) - Math.round(8 / mem));
    rec.anger = Math.max(0, (rec.anger | 0) - Math.round(12 / mem));
    rec.quiet = (rec.quiet | 0) + 1;
    if (rec.quiet >= Math.round(4 * mem)) {
      rec.anger = 0;
      rec.quiet = 0;
      for (const k of Object.keys(rec.regard || {})) rec.regard[k] = Math.round((rec.regard[k] | 0) * 0.5);
    }
    if ((rec.morale | 0) < 70) rec.morale = Math.min(100, (rec.morale | 0) + 2);
  }
  const due = [];
  for (const [id, rec] of Object.entries(book.regions)) {
    if (!rec.pendingRise) continue;
    if (rec.risenAt != null && season - (rec.risenAt | 0) < cooldown) { rec.pendingRise = false; continue; }
    due.push({ id, rec });
  }
  due.sort((a, b) => (b.rec.anger | 0) - (a.rec.anger | 0));
  const risings = [];
  if (!Array.isArray(book.pending)) book.pending = [];
  const queued = new Set(book.pending.map((p) => p && p.regionId));
  for (const row of due) {
    if (risings.length + book.pending.length >= cap) break;
    if (queued.has(row.id)) { row.rec.pendingRise = false; continue; }
    const one = {
      regionId: row.id,
      lordId: row.rec.termLord || null,
      name: row.rec.name || row.id,
      race: row.rec.race || raceOf(row.id),
      men: risingHeadcount(row.rec.anger, pressure),
      since: season,
    };
    one.line = `The ${PEOPLE[one.race] || PEOPLE.human} of ${one.name} have left the fields armed. A wild levy is on the roads.`;
    row.rec.pendingRise = false;
    row.rec.risenAt = season;
    risings.push(one);
  }
  return { risings };
}

/**
 * V1236_DEFEAT_FELT - a levy cut to pieces on a field: its country mourns. `share` is the levy's dead over the levy's men. The
 * country's morale falls, its anger rises and its regard for the lord who led them falls, each by the share (a design scale: a levy
 * wholly lost costs 30 morale, 20 anger, 25 regard). Any lord's levy, one function. Returns the line, or null under 5%.
 */
export function mourn(book, regionId, lordId, share, name = null) {   // V1236_MOURN_NAME - the place's own name when the caller knows it
  const id = String(regionId || '');
  const s = clamp(Number(share) || 0, 0, 1);
  if (!book || !id || !(s > 0.05)) return null;
  const rec = ensure(book, id);
  const who = String(lordId || 'you');
  if (rec.morale == null) rec.morale = 60;
  rec.morale = clamp(Math.round((rec.morale | 0) - 30 * s), 5, 100);
  rec.anger = clamp(Math.round((rec.anger | 0) + 20 * s), 0, 100);
  rec.regard[who] = clamp(Math.round((rec.regard[who] | 0) - 25 * s), -100, 100);
  return `${name || rec.name || 'The country'} mourns the levy it sent: ${Math.round(s * 100)}% of them did not come home.`;
}

export function selfCheck() {
  const problems = [];
  if (termDays('human', 0, 'verdure') !== 40) problems.push('a human term is not forty days');
  if (!(termDays('thornborn', 2, 'verdure') < termDays('human', 2, 'verdure'))) problems.push('harvest did not shorten the thornborn term');
  if (!(termDays('stonewrought', 0, 'aether') > termDays('ashling', 0, 'ember'))) problems.push('the stonewrought do not serve longer than ashling');
  if (raceOf('vale') !== raceOf('vale')) problems.push('a country changed its people');
  const seen = new Set();
  for (let i = 0; i < 64; i++) seen.add(raceOf('region-' + i));
  if (seen.size < 6) problems.push('raceOf did not cover the peoples');
  if (risingCap(1) !== 1 || risingCap(1.5) !== 2 || risingCap(3.2) !== 4 || risingCap(9) !== 4) problems.push('the rising cap is not sparse');
  if (risingHeadcount(100, 1) >= 200 || risingHeadcount(100, 2) < 200 || risingHeadcount(100, 2) > 600) problems.push('a wild levy is the wrong size');
  if (pressureOf(1, 0) !== 1 || !(pressureOf(1.6, 1) > pressureOf(1, 0))) problems.push('pressure does not read difficulty and jealousy');

  const fresh = emptyBook();
  const homeRace = raceOf('home');
  const homeTerm = termDays(homeRace, 0, '');
  const first = answer(fresh, { regionId: 'home', lordId: 'you', day: 0, seasonIndex: 0, seasonOfYear: 0, pressure: 1, player: true, name: 'the Home Vale', holderMorale: 60 });
  if (!(first.scale > 0.7 && first.scale < 1.15) || first.kind === 'home') problems.push('a first call did not turn out: ' + first.scale);
  const home = answer(fresh, { regionId: 'home', lordId: 'you', day: homeTerm, seasonIndex: 0, player: true, name: 'the Home Vale' });
  if (home.scale !== 0 || home.kind !== 'home' || !/gone back/.test(home.line || '')) problems.push('a served term did not send them home (' + homeRace + ' ' + homeTerm + ' ' + home.kind + ')');
  const loved = answer(fresh, { regionId: 'home', lordId: 'you', day: 40, seasonIndex: 0, player: true });
  loved; // told once
  const again = answer(fresh, { regionId: 'home', lordId: 'you', day: 0, seasonIndex: 1, seasonOfYear: 0, player: true, holderMorale: 90 });
  if (!(again.scale > 0)) problems.push('a new season did not call them again');

  const sour = emptyBook();
  sour.regions.vale = { morale: 40, fatigue: 0, anger: 0, regard: { hate: -50 }, quiet: 0 };
  const fondB = emptyBook();
  fondB.regions.vale = { morale: 80, fatigue: 0, anger: 0, regard: { fond: 50 }, quiet: 0 };
  let sourLast = null;
  let fondLast = null;
  for (let s = 0; s < 5; s++) {
    const q = { regionId: 'vale', day: s * 90, seasonIndex: s, seasonOfYear: 0, pressure: 1, player: true, name: 'the Ash Vale' };
    sourLast = answer(sour, Object.assign({ lordId: 'hate' }, q));
    fondLast = answer(fondB, Object.assign({ lordId: 'fond' }, q));
  }
  if (!(sourLast.scale === 0 && (sourLast.kind === 'refused' || sourLast.kind === 'rise'))) problems.push('a hated country kept coming: ' + sourLast.kind + ' ' + sourLast.scale);
  if (!(fondLast.scale > 0.5)) problems.push('a loved country was treated as a hated one: ' + fondLast.scale);
  if (!(sour.regions.vale.fatigue > fondB.regions.vale.fatigue)) problems.push('dislike did not tire the country faster');

  const shared = emptyBook();
  for (let s = 0; s < 4; s++) answer(shared, { regionId: 'shared', lordId: 'a', day: s * 90, seasonIndex: s, pressure: 1 });
  const tired = answer(shared, { regionId: 'shared', lordId: 'b', day: 4 * 90, seasonIndex: 4, pressure: 1 });
  const other = answer(emptyBook(), { regionId: 'other', lordId: 'b', day: 0, seasonIndex: 0, pressure: 1 });
  if (!(tired.scale < other.scale)) problems.push('a tired country answered a new lord as if fresh');

  const mood = emptyBook();
  const low = answer(mood, { regionId: 'low', lordId: 'you', day: 0, seasonIndex: 0, holderMorale: 10, townRegard: -6, pressure: 1 });
  const highB = emptyBook();
  const high = answer(highB, { regionId: 'high', lordId: 'you', day: 0, seasonIndex: 0, holderMorale: 95, townRegard: 8, pressure: 1 });
  if (!(high.scale > low.scale)) problems.push('town morale did not change the levy');

  const restBook = emptyBook();
  restBook.seasonIndex = 0;
  answer(restBook, { regionId: 'mem', lordId: 'you', day: 0, seasonIndex: 0, pressure: 1 });
  const anger0 = restBook.regions.mem.anger | 0;
  restBook.seasonIndex = 1;
  seasonRest(restBook);
  if (!((restBook.regions.mem.anger | 0) < anger0)) problems.push('a quiet season did not cool the country');
  restBook.seasonIndex = 8;
  for (let i = 0; i < 6; i++) { restBook.seasonIndex = 2 + i; seasonRest(restBook); }
  if ((restBook.regions.mem.anger | 0) !== 0) problems.push('they did not forget to be angry');

  const flood = emptyBook();
  flood.pressure = 3.2;
  flood.seasonIndex = 3;
  for (let i = 0; i < 12; i++) {
    flood.regions['r' + i] = { morale: 20, fatigue: 90, anger: 90 - i, regard: { z: -80 }, pendingRise: true, race: 'human', name: 'country ' + i, lastSeason: 3 };
  }
  const got = seasonRest(flood);
  if (got.risings.length !== 4) problems.push('high pressure still spawned more than four wild levies: ' + got.risings.length);
  if (got.risings.some((r) => (r.men | 0) > 600)) problems.push('a wild levy exceeded one raid');
  return problems;
}
