// ============================================================================
// THE CORONATION, AND THE REIGN — the Seat is sat in front of everyone, and
// then it has to be KEPT.
//
// v7.80 (2026-09-19). Douglas: "get the full path from cavalier to emperor
// fully realized." What the path ended in, from v2.43 through v7.60, was one
// line on the UNHORSED screen with a gold heading. The most consequential
// act in the game — pressing a claim the Assize weighs against every rival,
// which v4.60 made a contest you can lose — resolved, when you WON it, into
// `finishRun()`. The interregnum had a fight; the throne had no room.
//
// Two things, and they are the two halves of every real accession:
//
//   THE CORONATION   a screen. The Assize in session: your arms on the
//                    Seat, the houses that stood for you and the houses that
//                    stood against, the four roads weighed one last time, the
//                    letters patent read in full, the ladder you climbed from
//                    a cavalier and the assigned footman. Then a choice.
//
//   THE REIGN        the game does not end because you won it. Choose to
//                    reign and the run goes on with you on the Seat: every
//                    season held is scored, and every season the strongest
//                    claimant left on the board may PRESS AGAINST YOU — the
//                    same `pressClaim` the interregnum runs, pointed the
//                    other way. Your electors are your coalition now. Lose
//                    the hearing and you are UNSEATED: the interregnum
//                    reopens, your arms take an abatement, and the Hall
//                    remembers how long you reigned.
//
// The rules live here and are pure; game.js draws the screen and owns the
// keys. JS is the front foot (POLYGLOT_ITCH_PLAYBOOK): the arithmetic reuses
// interregnum.js's contest so a pretender is weighed exactly as you were.
// ============================================================================

import { pressClaim, claimWeight, ROADS, ROAD_NAME } from './interregnum.js';
import { RUNG_LABEL } from './ascent.js';

/** Score for every season the Seat is held. */
export const SEASON_SCORE = 250;

// V1138_LONG_REIGN ------------------------------------------------------------
/** How far a season may swing, by seasons held: 2.5% a season past the honeymoon, never past 35%. */
export const TIDE_STEP = 0.025;
export const TIDE_CAP = 0.35;
export function tideOf(seasons) {
  return Math.max(0, Math.min(TIDE_CAP, TIDE_STEP * ((seasons | 0) - HONEYMOON)));
}
/** A second, independent swing from the season's one roll: -1..1, mirrored, so valleys are as common as peaks. */
export function swingOf(roll) {
  const h = Math.imul(Math.floor((roll || 0) * 1e9) | 0, 2654435761) >>> 0;
  return ((h % 10000) / 10000) * 2 - 1;
}
/** Blood in the water: a lost battle's bite and how many seasons it lasts. */
export function bloodFor(menOnField) {
  const m = menOnField | 0;
  if (m >= 10000) return { bite: 0.30, seasons: 5, size: 'great' };
  if (m >= 2000) return { bite: 0.18, seasons: 3, size: 'pitched' };
  return null;
}
/** Wound the reign; a fresh wound renews the scent, the larger bite and the longer count win. */
export function bleed(reign, menOnField) {
  const b = bloodFor(menOnField);
  if (!reign || !reign.held || !b) return null;
  const cur = reign.blood || { bite: 0, seasons: 0 };
  reign.blood = { bite: Math.max(cur.bite || 0, b.bite), seasons: Math.max(cur.seasons | 0, b.seasons), size: b.size };
  return reign.blood;
}
/** The current bite, fading linearly with the seasons left. */
export function biteOf(reign) {
  const b = reign && reign.blood;
  if (!b || (b.seasons | 0) <= 0) return 0;
  return (b.bite || 0) * Math.min(1, (b.seasons | 0) / 3);
}

/** How many seasons a fresh Emperor is left alone before the halls stir. */
export const HONEYMOON = 2;

/**
 * Open the reign. Called once, when the player chooses to reign on rather
 * than ride to the Hall. Idempotent.
 */
export function beginReign(ascent, when = 0) {
  if (!ascent) return null;
  if (!ascent.reign) {
    ascent.reign = {
      since: when | 0,
      seasons: 0,
      pretenders: [],     // { name, margin, season, held }
      unseatedBy: null,
      held: true,
      heat: 0,            // V1192_MADE_AN_EXAMPLE — crown jealousy (minted by crownRider, seasons cool it)
    };
  }
  return ascent.reign;
}

/**
 * THE PRETENDER'S PRESS. One season of the reign.
 *
 * Returns { kind: 'quiet' | 'held' | 'unseated' | 'none', rival, margin, says }
 *
 *   mine     the Emperor's claim ({ scores }) — the roads are still walked
 *   rivals   the strongest claimants on the board ({ id, name, scores })
 *   electors how many lords still vote for the Seat — they are the coalition
 *            against any pretender, and their bite is half their number
 *   rng      0..1
 */
export function reignSeason(ascent, mine, rivals, electors, rng) {
  const reign = ascent && ascent.reign;
  if (!reign || !reign.held) return { kind: 'none', rival: null, margin: 0, says: '' };
  reign.seasons += 1;
  if (reign.seasons <= HONEYMOON || !rivals || !rivals.length) {
    return { kind: 'quiet', rival: null, margin: 0,
      says: reign.seasons <= HONEYMOON ? 'The halls are still bowing. Nobody presses.' : 'No house on the board can weigh a claim against the Seat.' };
  }
  const myW = claimWeight((mine && mine.scores) || {});
  let best = null, bestW = -1;
  for (const r of rivals) {
    const w = claimWeight((r && r.scores) || {});
    if (w > bestW) { bestW = w; best = r; }
  }
  if (!best || myW <= 0) return { kind: 'quiet', rival: null, margin: 0, says: 'Nobody presses.' };
  // V1138_LONG_REIGN — the tide (both ways, wider the longer the reign) and the
  // blood (a lost battle, fading). The pretender is weighed through both.
  const amp = tideOf(reign.seasons), swing = swingOf(rng), bite = biteOf(reign);
  if (reign.blood && (reign.blood.seasons | 0) > 0) reign.blood.seasons -= 1;
  // V1192_MADE_AN_EXAMPLE — crown jealousy: hotter weight, lower bide; cooled below, wound stays longer.
  const heat0 = Math.max(0, Math.min(60, reign.heat | 0));
  reign.heat = Math.max(0, heat0 - 6);
  const valley = amp >= 0.1 && swing <= -0.55 && !bite && heat0 < 20;
  bestW = Math.max(0, Math.round(bestW * (1 + amp * swing + bite + heat0 / 200)));
  const bideAt = 0.85 - 0.05 * (amp / TIDE_CAP) - (bite ? 0.05 : 0) - heat0 / 400;
  if (valley) {
    return { kind: 'quiet', rival: best, margin: Math.round(myW - bestW), tide: amp, swing,
      says: 'A long peace this season: the halls are busy with their own quarrels, and nobody looks up at the Seat.' };
  }
  // A pretender presses when close: at 85% of the Emperor's weight the odds
  // begin (less as a reign wears on, and less again with blood in the water);
  // at parity they are near certain. Below that they bide.
  const ratio = bestW / myW;
  if (ratio < bideAt) {
    return { kind: 'quiet', rival: best, margin: Math.round(myW - bestW),
      says: `${best.name} weighs ${bestW} against the Seat's ${myW}, and bides.` };
  }
  const odds = Math.min(0.95, 0.3 + (ratio - bideAt) * (0.65 / 0.15));   // V1138_LONG_REIGN: from wherever they now bide
  if ((rng == null ? Math.random() : rng) > odds) {
    return { kind: 'quiet', rival: best, margin: Math.round(myW - bestW),
      says: `${best.name} is spoken of for the Seat. This season, they do not press.` };
  }
  // THE HEARING, pointed the other way. The Emperor's electors are the
  // coalition against the pretender; the pretender's own coalition is what
  // they carried in.
  const holdBack = Math.min(0.6, bite + Math.max(0, amp * swing));   // V1138_LONG_REIGN
  const out = pressClaim(best, [mine], { weight: Math.max(0, Math.floor(((electors | 0) / 2) * (1 - holdBack))) });
  const rec = { name: best.name, season: reign.seasons, margin: out.margin | 0, held: !out.won, backfire: out.parcels | 0 };
  reign.pretenders.push(rec);
  if (out.won) {
    reign.held = false;
    reign.unseatedBy = best.name;
    ascent.emperor = false;
    ascent.rung = 4;
    return { kind: 'unseated', rival: best, margin: out.margin | 0,
      says: `${best.name} presses a claim against the Seat, and the Assize weighs it the heavier by ${out.margin | 0}. You are UNSEATED. The interregnum reopens.` };
  }
  reign.heat = Math.min(60, (reign.heat | 0) + 5);   // V1192 — a held-off press warms the halls again
  return { kind: 'held', rival: best, margin: Math.abs(out.margin | 0), parcels: out.parcels | 0,
    says: (out.refused
      ? `${best.name} presses, and the Assize will not even hear it. The Seat holds.`
      : `${best.name} presses a claim against the Seat, and it fails by ${Math.abs(out.margin | 0)}. The Seat holds — and the halls have seen who moved.`)
      + (out.backfire ? ` Daring to be Emperor, ${best.name} is made an example of: its books are opened before the Assize.` : '') };
}

/** The strip line while reigning. */
export function reignLine(ascent) {
  const r = ascent && ascent.reign;
  if (!r) return null;
  if (!r.held) return `♛ unseated by ${r.unseatedBy} after ${r.seasons} season${r.seasons === 1 ? '' : 's'}`;
  const pressed = r.pretenders.length;
  return `♛ season ${r.seasons} of the reign` + (pressed ? ` · ${pressed} claim${pressed === 1 ? '' : 's'} held off` : '') + ((r.heat | 0) >= 20 ? ' · the houses are jealous' : '');
}

/** The tally line for the Hall. */
export function reignTally(ascent, days = null) {
  const r = ascent && ascent.reign;
  if (!r) return '';
  const held = r.pretenders.filter((p) => p.held).length;
  const pressed = r.pretenders.length;
  // V1155_HALL_EMPEROR — a reign shorter than a season (90 days) says its days; no claim pressed is said as such
  const span = (r.seasons | 0) > 0
    ? `Reigned ${r.seasons} season${r.seasons === 1 ? '' : 's'}`
    : (days != null && days >= 0 ? `Reigned ${days} day${days === 1 ? '' : 's'} (not yet a full season of ninety)` : 'Reigned less than a season');
  const claims = pressed ? `${held} of ${pressed} claim${pressed === 1 ? '' : 's'} against the Seat weighed and held` : 'no claim pressed against the Seat';
  return `${span}, ${claims}` + (r.held ? '.' : `, then unseated by ${r.unseatedBy}.`);
}

/**
 * THE SCENE — everything the coronation screen shows, as data.
 *
 *   arms       the player's arms (heraldry object) or null
 *   style      the full style the herald reads
 *   roads      [{ id, name, score }] the four roads as they were weighed
 *   by         the rule the Seat was entered under
 *   margin     over the nearest rival
 *   rival      the nearest rival's name or null
 *   forYou     houses that stood for you (favour ≥ 6), with arms
 *   against    the coalition's members, with arms
 *   ladder     the rungs walked, RUNG_LABEL
 *   patent     the letters patent line
 */
export function coronationScene(o = {}) {
  const scores = (o.mine && o.mine.scores) || {};
  const roads = ROADS.map((id) => ({ id, name: ROAD_NAME[id] || id, score: scores[id] | 0 }));
  const lords = o.lords || [];
  // V1157_CORONATION_SIDES — a house may stand on both sides (the Bruce did): each row is ranked by what the house
  // stakes on THAT side — favour for you, the bite it brings to the combination against you (power / 8, less the
  // reluctance its favour buys) — and the cutscene draws each shield at a size by that stake.
  const members = new Map(((o.coalition && o.coalition.members) || []).map((m) => [m.id, m]));
  // V1159_UNOPPOSED_SHIELDS — an accession nobody opposed cannot paint every house on the right and none on the left.
  // They stand with the emperor, each shield as large as the favour it brought (a stranger still stands).
  // A heard contest is unchanged: a house may be large on one side and small on the other (the Bruce).
  const unopposed = o.unopposed === true || /unopposed/i.test(String(o.by || ''));
  let forYou, against;
  if (unopposed) {
    forYou = lords.filter((l) => l && !l.isPlayer && !l.ruined)
      .map((l) => ({ id: l.id, name: l.name, arms: l.arms || null, favour: l.favour | 0, stake: Math.max(1, l.favour | 0), both: false }))
      .sort((a, b) => b.stake - a.stake).slice(0, 8);
    against = [];
  } else {
    // V1167_HEARD_SHIELDS — a won hearing. The houses that did not combine let the claim carry, and stand with the
    // emperor at the size of the favour they brought (a stranger, small; a house that resents him stands aside). A
    // house that combined stands with him as well only if its favour reached 6: the Bruce, large on one side and
    // small on the other. Measured on 11.66 (_out/claude-v1167/probe_levy_shields_v1167.mjs): a won hearing with a
    // pretender drew nobody on the left and the whole coalition on the right, the picture reported from 11.58.
    forYou = lords.filter((l) => l && !l.isPlayer && !l.ruined && ((l.favour | 0) >= 6 || (!members.has(l.id) && (l.favour | 0) >= 0)))
      .map((l) => ({ id: l.id, name: l.name, arms: l.arms || null, favour: l.favour | 0, stake: Math.max(1, l.favour | 0) }))
      .sort((a, b) => b.stake - a.stake).slice(0, 8);
    against = lords.filter((l) => l && members.has(l.id))
      .map((l) => ({ id: l.id, name: l.name, arms: l.arms || null, bite: members.get(l.id).bite | 0, reluctant: !!members.get(l.id).reluctant, stake: Math.max(1, members.get(l.id).bite | 0) }))
      .sort((a, b) => b.stake - a.stake).slice(0, 8);
    const forIds = new Set(forYou.map((h) => h.id)), againstIdsShown = new Set(against.map((h) => h.id));
    for (const h of forYou) h.both = againstIdsShown.has(h.id);
    for (const h of against) h.both = forIds.has(h.id);
  }
  const ladder = RUNG_LABEL.map((label, i) => ({ rung: i, label, reached: i <= 5 }));
  return {
    arms: o.arms || null,
    style: o.style || 'Emperor of the Known Multiverse',
    roads, by: o.by || 'the roads', margin: o.margin | 0, rival: o.rival || null,
    forYou, against, ladder, patent: o.patent || '',
    holdings: o.holdings | 0, sworn: o.sworn | 0, seasons: o.seasons | 0,
  };
}

/** v10.83 — eight seasons, and the hall is lit. One mark, one score. */
export const REIGN_SECURE = 8;
export const SECURE_SCORE = SEASON_SCORE * REIGN_SECURE;

/** Eligible to be marked. False once marked, and false if the Seat was lost. */
export function reignSecured(ascent) {
  const r = ascent && ascent.reign;
  if (!ascent || !ascent.emperor || !r || !r.held) return false;
  if (r.secured) return false;
  return (r.seasons | 0) >= REIGN_SECURE;
}

/** Sets the flag once. Returns true only on the season it happens. */
export function markReignSecured(ascent) {
  if (!reignSecured(ascent)) return false;
  ascent.reign.secured = true;
  return true;
}

/** The coronation, told in order. Times are seconds from the opening. */
export const PAGEANT = Object.freeze([
  { id: 'dark', at: 0 },
  { id: 'arms', at: 1.1 },
  { id: 'houses', at: 2.4 },
  { id: 'roads', at: 4.0 },
  { id: 'ladder', at: 5.6 },
  { id: 'patent', at: 7.2 },
  { id: 'choice', at: 9.0 },
]);

/** The reign kept. Shorter: the hall has already seen the first one. */
export const SECURE_PAGEANT = Object.freeze([
  { id: 'dark', at: 0 },
  { id: 'arms', at: 0.9 },
  { id: 'seasons', at: 2.2 },
  { id: 'watch', at: 4.0 },
  { id: 'choice', at: 6.2 },
]);

export function pageantTable(kind) {
  return kind === 'secure' ? SECURE_PAGEANT : PAGEANT;
}

export function pageantMark(kind, id) {
  const b = pageantTable(kind).find((x) => x.id === id);
  return b ? b.at : 0;
}

export function pageantChoiceAt(kind) {
  return pageantMark(kind, 'choice') || 9;
}

/** The beat at time t. Pure: the same t is the same sky. */
export function pageantBeat(t, kind) {
  const beats = pageantTable(kind);
  const time = Math.max(0, Number.isFinite(+t) ? +t : 0);
  let i = 0;
  for (let k = 0; k < beats.length; k++) {
    if (time + 1e-9 >= beats[k].at) i = k;
  }
  const cur = beats[i];
  const next = beats[i + 1];
  const span = next ? (next.at - cur.at) : 1;
  const u = next ? Math.max(0, Math.min(1, (time - cur.at) / span)) : 1;
  return { id: cur.id, at: cur.at, u, index: i, choice: cur.id === 'choice' };
}

/** What the kept-reign screen reads. The arithmetic stayed in reignSeason. */
export function secureScene(o = {}) {
  return {
    kind: 'secure',
    style: (o && o.style) || 'Emperor of the Known Multiverse',
    arms: (o && o.arms) || null,
    seasons: (o && o.seasons) | 0,
    holdings: (o && o.holdings) | 0,
    sworn: (o && o.sworn) | 0,
    patent: (o && o.patent) || 'Eight seasons the Seat was kept. Let the halls read it as kept.',
  };
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const a = { emperor: true, rung: 5 };
  beginReign(a, 7);
  if (!a.reign || a.reign.seasons !== 0) problems.push('beginReign did not open a reign');
  const mine = { id: 'you', name: 'you', scores: { election: 90, conquest: 80, acclamation: 70, precedent: 60 } };
  const weak = { id: 'w', name: 'House Weak', scores: { election: 10, conquest: 10, acclamation: 10, precedent: 10 } };
  const strong = { id: 's', name: 'House Strong', scores: { election: 95, conquest: 95, acclamation: 95, precedent: 95 } };
  // honeymoon: nobody presses
  const q1 = reignSeason(a, mine, [strong], 0, 0);
  if (q1.kind !== 'quiet' || a.reign.seasons !== 1) problems.push('honeymoon did not hold');
  reignSeason(a, mine, [strong], 0, 0);
  // a weak field bides
  const q3 = reignSeason(a, mine, [weak], 0, 0);
  if (q3.kind !== 'quiet' || a.emperor !== true) problems.push('a weak pretender should bide');
  // a strong field with the dice against you unseats
  const q4 = reignSeason(a, mine, [strong], 0, 0);
  if (q4.kind !== 'unseated' || a.emperor !== false || a.rung !== 4) problems.push('a stronger claim pressed at 0 should unseat');
  if (!reignLine(a) || !/unseated/.test(reignLine(a))) problems.push('reignLine after unseating');
  // electors defend: a near-equal pretender is held when the electors bite
  const b = { emperor: true, rung: 5 };
  beginReign(b, 0); b.reign.seasons = HONEYMOON;
  const near = { id: 'n', name: 'House Near', scores: { election: 90, conquest: 80, acclamation: 70, precedent: 61 } };
  const q5 = reignSeason(b, mine, [near], 40, 0);
  if (q5.kind !== 'held' || b.emperor !== true) problems.push('electors should hold off a near-equal pretender');
  const sc = coronationScene({ mine, lords: [{ id: 'x', name: 'House X', favour: 9 }], coalition: { members: [{ id: 'x' }] } });
  if (sc.roads.length !== 4 || sc.forYou.length !== 1 || sc.ladder.length !== 6) problems.push('coronationScene shape');
  const free = coronationScene({ by: 'acclamation, unopposed', unopposed: true, lords: [
    { id: 'a', name: 'Ash', favour: 0 }, { id: 'b', name: 'Birch', favour: 2 }, { id: 'c', name: 'Cedar', favour: 11 },
  ], coalition: { members: [{ id: 'a', bite: 9 }, { id: 'b', bite: 8 }, { id: 'c', bite: 4 }] } });
  if (free.against.length || free.forYou.length !== 3) problems.push('an unopposed accession painted houses against the emperor');
  const heard = coronationScene({ by: 'acclamation', lords: [
    { id: 'a', name: 'Ash', favour: 0 }, { id: 'c', name: 'Cedar', favour: 11 },
  ], coalition: { members: [{ id: 'a', bite: 6 }, { id: 'c', bite: 2 }] } });
  const cedar = heard.forYou.find((h) => h.id === 'c');
  if (!cedar || !cedar.both || heard.against.length !== 2 || heard.forYou.some((h) => h.id === 'a')) problems.push('a heard contest lost the Bruce split');
  // V1167_HEARD_SHIELDS — a won hearing stands the houses that did not combine on the left, and keeps the coalition
  const won = coronationScene({ by: 'acclamation', rival: 'X', lords: [
    { id: 'a', name: 'Ash', favour: 0 }, { id: 'b', name: 'Birch', favour: 2 }, { id: 'd', name: 'Dun', favour: -4 }, { id: 'c', name: 'Cedar', favour: 11 },
  ], coalition: { members: [{ id: 'a', bite: 6 }, { id: 'c', bite: 2 }] } });
  if (!won.forYou.some((h) => h.id === 'b')) problems.push('a house that did not combine did not stand with the emperor');
  if (won.forYou.some((h) => h.id === 'a')) problems.push('a house that combined, with no favour, stood with the emperor');
  if (won.forYou.some((h) => h.id === 'd')) problems.push('a house that resents the emperor stood with him');
  if (won.against.length !== 2) problems.push('a won hearing lost its coalition');
  if (SECURE_SCORE !== SEASON_SCORE * REIGN_SECURE) problems.push('the kept reign is not eight seasons of score');
  const rising = (table, name) => {
    for (let i = 1; i < table.length; i++) if (!(table[i].at > table[i - 1].at)) problems.push(name + ' beats do not rise');
    if (table[0].id !== 'dark' || table[table.length - 1].id !== 'choice') problems.push(name + ' does not run from the dark to a choice');
  };
  rising(PAGEANT, 'coronation');
  rising(SECURE_PAGEANT, 'kept reign');
  if (pageantBeat(0, 'coronation').id !== 'dark') problems.push('the pageant does not open in the dark');
  if (!pageantBeat(pageantChoiceAt('coronation'), 'coronation').choice) problems.push('the choice beat is not the choice');
  if (pageantBeat(pageantChoiceAt('coronation') - 0.05, 'coronation').choice) problems.push('the choice arrives early');
  if (pageantBeat(0, 'secure').id !== 'dark' || !pageantBeat(pageantChoiceAt('secure'), 'secure').choice) problems.push('the kept reign pageant');
  const seat = { emperor: true, rung: 5 };
  beginReign(seat, 0);
  seat.reign.seasons = 7;
  if (reignSecured(seat) || markReignSecured(seat)) problems.push('seven seasons is not a kept reign');
  seat.reign.seasons = 8;
  if (!reignSecured(seat)) problems.push('eight seasons should be a kept reign');
  if (!markReignSecured(seat) || !seat.reign.secured) problems.push('the kept reign did not mark');
  if (markReignSecured(seat) || reignSecured(seat)) problems.push('the kept reign marked twice');
  seat.emperor = false;
  if (reignSecured(seat)) problems.push('an unseated reign reads as kept');
  const sec = secureScene({ seasons: 8 });
  if (sec.kind !== 'secure' || (sec.seasons | 0) !== 8 || !sec.patent) problems.push('secure scene');
  return problems;
}
