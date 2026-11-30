// ============================================================================
// OUTSIDERS — the monsters that are NOT in the Great Game.
//
// v7.00. Every lord on the board is a player: houses hold, covet, marry,
// betray, and press claims at the Assize. The things in this file are not
// players. They are huge sentient monsters — Beholder-Demon equivalents and
// their kin — whose magical weight sits near the top of the peerage (rank
// 6–8: ducal to near-imperial), who hate every humanoid riding in the game,
// and who hold nothing, vote for nothing, and cannot be treated with.
//
// THE ANSWER TO THE DESIGN QUESTION (2026-08-27, Douglas): would their
// pitched battles read like the humanoid ones? YES — a battle is a battle.
// The cutaway is the same field the houses get (the same `beatsFor` /
// `layOut` shape at company scale), because the READER is the same size.
// What tells the tiers apart is the register: scale line, ink, and the
// names on the line. A monster host is drawn exactly as grandly as a
// house war — the game refuses to make the out-players a lesser spectacle.
//
// THE PLOT ARC (the answer to "does dispatching them band houses
// together?"): their ruin is the one cause the board will share. When a
// host musters, every house on the plane may answer the call — houses that
// hate each other sign the same truce, and whoever breaks the host stands
// in front of the whole board. The saviour rides home with `saviours`
// points on the acclamation road and a truce that decays; their best
// rival races to do it first, or to break the truce early for a free
// conquest. The throne follows, in mechanics, from the monster's fall.
//
// PURE FILE: no RNG, no game object — everything reads what it is handed.
// The spawning lives in game.js; the Great Game reads these tables. Every
// rule here has a self-check.
// ============================================================================

import { ENEMIES } from './data.js';
import { beatsFor, SCALE, SCALE_LINE } from './cutaway.js';

// ---------------------------------------------------------------------------
// THE TIER
// ---------------------------------------------------------------------------

/** Every outsider on the bestiary, keyed for the spawn roll. */
export const OUTSIDERS = Object.fromEntries(Object.entries(ENEMIES)
  .filter(([, p]) => p && p.outside));

/** Their wreck-host adjuncts (the miniboss-level kin). */
export const OUTSIDER_MINIONS = Object.fromEntries(Object.entries(ENEMIES)
  .filter(([, p]) => p && p.outsideMinion));

/**
 * A plane invites its outsider when it is deep enough and the moons are
 * wrong. PURE: seed in, verdict out.
 *   depth  9+ : the tier exists
 *   depth 12+ : likelier
 *   depth 16+ : a host may pick the WORST of the ladder (rank 8)
 * Roughly one visit in four at depth 10, one in three by 12, half by 16.
 */
export function outsiderChance(depth, seed) {
  const d = depth | 0;
  if (d < 9) return 0;
  let base = d >= 16 ? 0.5 : d >= 12 ? 0.33 : 0.25;
  // A gentle per-plane wobble, so the deep planes do not all feel the same:
  // the seed picks a ±0.06 swing around the base.
  const wobble = ((seed >>> 3) % 13) / 100 - 0.06;
  return Math.max(0.1, Math.min(0.6, base + wobble));
}

/** Which outsider the plane draws — its arcana first, weight by depth. */
export function pickOutsider(planeArcana, depth, seed) {
  const ids = Object.keys(OUTSIDERS);
  if (!ids.length) return null;
  const keyed = ids.filter((id) => {
    const p = OUTSIDERS[id];
    // The plane's own element answers first when it can; depth gates the
    // heaviest. A rank-8 thing does not walk at depth 9.
    return (!planeArcana || p.arcana === planeArcana || ((seed >>> 7) % 3) === 0)
      && p.rank <= (depth >= 16 ? 8 : depth >= 12 ? 7 : 6);
  });
  const pool = keyed.length ? keyed : ids;
  return pool[(seed >>> 5) % pool.length];
}

/**
 * THE WRECK-HOST. An outsider does not walk alone: its adjunct kin ride
 * with it, one per 12 of the outsider's rank, capped by depth.PURE.
 */
export function hostOf(outsiderId, depth, seed) {
  const p = OUTSIDERS[outsiderId];
  if (!p || !p.adjunct) return [];
  const want = Math.min(depth >= 16 ? 4 : depth >= 12 ? 3 : 2,
    1 + ((p.rank | 0) / 12 | 0));
  const out = [];
  for (let i = 0; i < want; i++) {
    if (ENEMIES[p.adjunct]) out.push(p.adjunct);   // the roster, not the name
  }
  return out;
}

// ---------------------------------------------------------------------------
// THE PITCHED BATTLE — the same spectacle the houses get
// ---------------------------------------------------------------------------

/**
 * A MONSTER HOST SCENE. Same machinery as `columnScene` / `fieldScene`:
 * `layOut` builds two lines, `beatsFor` runs the battle, the reader sees a
 * real field. Named for the register, not reduced for the tier.
 *
 * `host` = [{ glyph, color, name, men }] — the monster and its adjuncts,
 *   already scaled. `defenders` = the humanoid line that stands against it.
 */
export function monsterScene(outsiderId, host, defenders, placeName, o = {}) {
  const proto = OUTSIDERS[outsiderId] || {};
  // The monster is its own wing; its adjuncts are the line behind it.
  const kinCount = new Map();
  for (const h of host || []) {
    const id = typeof h === 'string' ? h : (h && (h.id || h.type));
    if (!id) continue;
    kinCount.set(id, (kinCount.get(id) || 0) + 1);
  }
  const kin = [];
  for (const [id, n] of kinCount) {
    const m = ENEMIES[id] || {};
    kin.push({
      glyph: m.glyph || 'x', color: m.color || '#ff9a6a', name: m.name || 'kin',
      job: 'adjunct', men: (m.hp | 0) * 10 * n, strength: Math.max(1, n),
      heads: n,   // V1206_MONSTER_STAGE — one squad, the kin that are there
      ranged: !!m.ranged, brainy: false, brandish: null, shot: null,
      act: { kind: 'press', glyph: m.glyph || 'x', color: m.color, verb: 'swarms', name: 'the flank' },
    });
  }
  const left = [
    {
      glyph: proto.glyph || 'Ω', color: proto.color || '#ff5566',
      name: proto.name || 'the host', job: 'outsider',
      men: (proto.hp | 0) * 12, strength: Math.max(1, (proto.rank | 0) * 2),
      heads: 1,   // V1206_MONSTER_STAGE — one beast, not a regiment of it
      brainy: true, ranged: false, brandish: { glyph: proto.glyph || 'Ω', color: proto.color || '#ff5566' },
      shot: null, act: { kind: 'press', glyph: proto.glyph || 'Ω', color: proto.color, verb: 'grinds', name: 'the line' },
    },
    ...kin,
  ];
  const right = defenders.map((d) => ({
    glyph: d.glyph || 'W', color: d.color || '#8a9fc0', name: d.name || 'the field',
    job: d.job || 'wing', men: d.men | 0, strength: Math.max(1, d.strength | 0),
    ranged: !!d.ranged, brainy: false, brandish: null, shot: d.ranged
      ? { glyph: '/', color: '#c9a86a', kind: 'bolt', verb: 'looses', name: 'the volley' }
      : null,
    reserve: !!d.reserve,
  }));
  const beats = beatsFor(left, right, 5, 8);
  return {
    kind: 'field', scale: SCALE.company,
    nameA: proto.name || 'the host',
    nameB: placeName ? `the houses of ${placeName}` : 'the combined field',
    left, right, beats,
    ink: proto.color || '#ff5566', foeInk: '#e8c268',
    armsA: o.armsA || null, armsB: o.armsB || null, armsByName: o.armsByName || null, // v10.76 — monsterScene heraldic arms propagation
    scaleLine: SCALE_LINE.company,
    outsider: outsiderId,
  };
}

// ---------------------------------------------------------------------------
// THE BAND CALL — the ruin of an outsider as the board's shared cause
// ---------------------------------------------------------------------------

/** What answering a band call costs a house, and what it buys. */
export const PACT = {
  // The truce that holds while the host stands. It decays after.
  truceTurns: 40,
  // Acclamation points a saviour's deed is worth on the road to the Seat.
  saviourDeeds: 3,
  saviourRenown: 2,
  // The share of the wreck a house may claim before the rest is contested.
  wreckShare: 0.34,
};

/**
 * WHO ANSWERS THE BAND CALL. Every house on the plane with power to spare,
 * weighted by how much the host threatens THEM. Houses at war with each
 * other still answer — that is the point of the arc.
 *
 * `lords` = the greatgame field. Returns the truce roster.
 */
export function bandCall(lords, outsider, planeId, seed) {
  const answer = [];
  for (const l of lords || []) {
    if (!l || l.id == null || l.isPlayer) continue;
    if ((l.power | 0) < 10) continue;          // too small to matter, again
    // The call is felt by every house on the plane; the seed keeps the
    // roster from being the same every time. A house in ARREARS has men
    // at home and answers more readily (the call is also a wage).
    const here = !l.planeId || l.planeId === planeId;
    const weight = (l.power | 0) * (here ? 2 : 1) * (l.arrears ? 2 : 1);
    if (((seed >>> (answer.length + 1)) % Math.max(2, weight / 8 | 0)) < 3) {
      answer.push({ id: l.id, name: l.name, power: l.power | 0, truce: true });
    }
  }
  // The outsider itself is the reason the truce exists.
  return { outsider: outsider, planeId, truceTurns: PACT.truceTurns, members: answer };
}

/**
 * WHAT THE TRUCE IS WORTH AT THE ASSIZE — and when it breaks.
 *
 * A truce between houses that hate each other is a treaty, and the game
 * already knows what treaties are worth on the election road. Each truce
 * member is an elector who owes the saviour standing; the debt decays
 * with the truce.
 */
export function truceWorth(truce) {
  if (!truce || !truce.members) return 0;
  const left = Math.max(0, truce.truceTurns | 0);
  if (!left) return 0;
  // An elector at full truce is worth what a favoured lord is (1 elector);
  // the debt halves with the truce's life.
  const full = truce.members.length;
  return left > PACT.truceTurns / 2 ? full : Math.ceil(full / 2);
}

/**
 * THE SAVIOUR'S ROAD. Breaking the host feeds acclamation directly — the
 * road a landless rider can walk, and the one this arc is aimed at.
 * `deeds` and `renown` are the claim inputs scoreRoads already reads.
 */
export function saviourGain(broken) {
  if (!broken) return { deeds: 0, renown: 0, electors: 0 };
  return {
    deeds: PACT.saviourDeeds,
    renown: PACT.saviourRenown,
    electors: truceWorth(broken.truce),
  };
}

/**
 * THE RIVAL'S RACE. The board is not a queue. When the call goes out, the
 * strongest house in the field tries to break the host FIRST — and if it
 * cannot (or will not), the strongest tries to break the TRUCE instead,
 * because a saviour standing in front of a grateful board is worse than a
 * monster. PURE: reads the field, returns the move.
 */
export function rivalMove(field, saviourId, hostStanding, seed) {
  const rivals = (field || []).filter((l) => l && !l.isPlayer
    && l.id !== saviourId && (l.power | 0) >= 16);
  if (!rivals.length) return null;
  rivals.sort((a, b) => (b.power | 0) - (a.power | 0));
  const strongest = rivals[0];
  // The host still standing: the strongest rides it. The host broken: the
  // strongest either honours the truce to its face and schemes behind it,
  // or — one time in three, if its power is near the saviour's — breaks it
  // outright for a free conquest of whatever the saviour was covering.
  if (hostStanding) return { kind: 'ride', house: strongest.id };
  const near = rivals.some((l) => (l.power | 0) >= (strongest.power | 0) - 6);
  if (near && ((seed >>> 9) % 3) === 0) {
    return { kind: 'break-truce', house: strongest.id };
  }
  return { kind: 'scheme', house: strongest.id };
}

/**
 * WHAT BREAKING THE TRUCE IS WORTH — to the breaker. A free conquest: the
 * houses under truce have marched away from their ground, and the breaker
 * takes what the saviour was covering. The board punishes it on the
 * election road (an oathbreaker's electors walk), and pays it on conquest.
 */
export function truceBreakGain(truce, boardParcels = 40) {
  const worth = truceWorth(truce);
  return {
    parcels: Math.max(1, Math.round(worth / 3)),
    boardParcels,
    // The cost is real: every member of the truce is an elector LOST to
    // the breaker, and the game's favour system reads grudges already.
    electorsLost: worth,
  };
}

// ---------------------------------------------------------------------------
// WHAT IT LOOSES — one record, the maze's existing shot picture.
// A beam is a ray, a breath, a spout, a gaze. An arc is a lobbed round.
// The blow is still proofBlow. This only says how far, and what flies.
// ---------------------------------------------------------------------------

export const OUTSIDER_LOOSE = {
  oculant:    { style: 'beam', reach: 8, glyph: '✶', round: false, still: false, breath: false },
  maulwyrm:   { style: 'beam', reach: 6, glyph: '≈', round: false, still: false, breath: true },
  hoarlevian: { style: 'beam', reach: 7, glyph: '*',      round: false, still: false, breath: true },
  pyrelisk:   { style: 'beam', reach: 5, glyph: 'Ψ', round: false, still: true,  breath: false },
  graveregal: { style: 'arc',  reach: 6, glyph: '·', round: true,  still: false, breath: false },
  uncolossus: { style: 'arc',  reach: 5, glyph: '●', round: true,  still: false, breath: false },
};

export function outsiderShot(id) {
  return OUTSIDER_LOOSE[id] || null;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  // THE ROSTER IS REAL. Every outsider names an adjunct that exists, and
  // every adjunct is marked as its master's kin.
  for (const [id, p] of Object.entries(OUTSIDERS)) {
    if (!p.adjunct) problems.push(`${id} has no adjunct`);
    else if (!ENEMIES[p.adjunct]) problems.push(`${id} names an adjunct that is not in the bestiary`);
    else if (!ENEMIES[p.adjunct].outsideMinion) problems.push(`${p.adjunct} is not marked as outsider kin`);
    if (!((p.rank | 0) >= 6 && (p.rank | 0) <= 8)) problems.push(`${id} is not near the top of the peerage`);
    if (!p.name || !p.glyph || !p.color) problems.push(`${id} does not present itself`);
  }
  for (const [id, m] of Object.entries(OUTSIDER_MINIONS)) {
    if (m.outside) problems.push(`${id} is both master and kin`);
    if (m.xp > 40) problems.push(`${id} outshines its master's fall`);
  }

  // THE SPAWN GATE. Nothing below depth 9; never more than half; the
  // heaviest thing waits for the deepest planes.
  if (outsiderChance(5, 1) !== 0) problems.push('a shallow plane called an outsider');
  if (!(outsiderChance(10, 1) > 0.1 && outsiderChance(10, 1) < 0.6)) {
    problems.push('the chance is not a chance');
  }
  for (let s = 0; s < 40; s++) {
    const pick = pickOutsider('ember', 10, s * 7919);
    if (pick && (OUTSIDERS[pick].rank | 0) > 6) {
      problems.push(`rank above 6 walked at depth 10: ${pick}`);
    }
  }
  let sawHost = 0;
  for (let s = 0; s < 40; s++) {
    const host = hostOf('maulwyrm', 12, s * 104729);
    if (host.length && host.some((h) => h !== 'wyrling')) problems.push('a host rode strange kin');
    if (host.length) sawHost++;
  }
  if (!sawHost) problems.push('no maulwyrm ever brought its adjuncts');

  // THE SCENE IS A REAL FIELD, AND GRAND. Same machinery as a house war.
  const scene = monsterScene('uncolossus',
    ['unshard', 'unshard', 'unshard'],
    [
      { glyph: 'W', color: '#ff8a3c', name: 'the first wing', men: 480, strength: 2 },
      { glyph: 'W', color: '#8a9fc0', name: 'the second wing', men: 480, strength: 2, ranged: true },
    ], 'Embermarch');
  if (scene.kind !== 'field') problems.push('the monster field is not a field');
  if (scene.left.length !== 2) problems.push('the host field lost its squad');   // V1206_MONSTER_STAGE
  if (scene.left[0].heads !== 1) problems.push('the beast was counted as a regiment');
  if (!scene.left[1] || scene.left[1].heads !== 3) problems.push('the kin squad is not the three who came');
  if (!(scene.beats >= 5)) problems.push('the monster battle had no battle in it');
  if (scene.scale !== SCALE.company) problems.push('the monster field was drawn lesser than a house war');
  if (!/Un-Colossus/.test(scene.nameA)) problems.push('the field does not name the monster');
  if (!/the houses of/.test(scene.nameB)) problems.push('the field does not name who stood');

  // THE BAND CALL GATHERS HOUSES THAT HATE EACH OTHER.
  const lords = [
    { id: 'a', name: 'A', power: 30, planeId: 'ember' },
    { id: 'b', name: 'B', power: 24, planeId: 'ember', arrears: true },
    { id: 'me', name: 'Me', power: 99, isPlayer: true },
    { id: 'c', name: 'C', power: 4, planeId: 'ember' },
  ];
  const truce = bandCall(lords, 'pyrelisk', 'ember', 99);
  if (truce.members.some((m) => m.id === 'me')) problems.push('the cavalier answered his own call');
  if (truce.members.some((m) => m.id === 'c')) problems.push('a house too small to matter answered the call');
  if (!truce.members.length) problems.push('nobody ever answers a band call');
  if (truce.truceTurns !== PACT.truceTurns) problems.push('the truce has no term');

  // THE TRUCE PAYS THE ELECTION ROAD AND DECAYS.
  const full = truceWorth(truce);
  truce.truceTurns = 4;
  const decayed = truceWorth(truce);
  truce.truceTurns = 0;
  if (!(full > decayed)) problems.push('the truce did not decay');
  if (truceWorth(truce) !== 0) problems.push('a dead truce still paid electors');

  // THE SAVIOUR'S ROAD FEEDS ACCLAMATION, NOT CONQUEST.
  const gain = saviourGain({ truce });
  if (gain.deeds !== PACT.saviourDeeds) problems.push('the deed was not a deed');
  if (gain.electors !== 0) problems.push('a dead truce paid the saviour electors');
  const gainFull = saviourGain({ truce: { ...truce, truceTurns: 40 } });
  if (gainFull.electors !== full) problems.push('the saviour was not paid the board the truce gathered');

  // THE RIVAL RACES — AND SOMETIMES BREAKS THE TRUCE.
  const field = [
    { id: 'x', name: 'X', power: 40 },
    { id: 'y', name: 'Y', power: 36 },
    { id: 'me', name: 'Me', power: 99, isPlayer: true },
  ];
  const riding = rivalMove(field, 'me', true, 4);
  if (!riding || riding.kind !== 'ride') problems.push('a standing host was not ridden');
  let broke = 0;
  for (let s = 0; s < 60; s++) {
    const mv = rivalMove(field, 'me', false, s * 31 + 7);
    if (mv && mv.kind === 'break-truce') broke++;
    if (mv && !['ride', 'scheme', 'break-truce'].includes(mv.kind)) problems.push('a rival invented a move');
  }
  if (!broke) problems.push('no rival ever broke a truce — the arc has no betrayal');
  const scheme = rivalMove(field, 'me', false, 3);
  if (!scheme) problems.push('a quiet board did nothing at all');

  // BREAKING THE TRUCE IS PAID IN GROUND AND BILLED IN OATHS.
  const broken = truceBreakGain(truce, 60);
  if (broken.parcels < 1) problems.push('an oathbreaker took no ground');
  if (broken.electorsLost !== broken.electorsLost) problems.push('the bill is not a number');

  // v10.85 — an outsider looses, and the shot already knows the picture.
  for (const id of Object.keys(OUTSIDERS)) {
    const s = outsiderShot(id);
    if (!s) problems.push(id + ' has no loose');
    else if (s.style !== 'beam' && s.style !== 'arc') problems.push(id + ' invented a picture');
    else if (!(s.reach >= 2 && s.reach <= 8)) problems.push(id + ' reaches past a maze shot');
  }
  if (outsiderShot('oculant').style !== 'beam' || outsiderShot('oculant').reach !== 8) problems.push('the tyrant does not ray');
  if (!outsiderShot('maulwyrm').breath) problems.push('the wyrm has no breath');
  if (!outsiderShot('pyrelisk').still) problems.push('the gaze does not still a rider');
  if (outsiderShot('graveregal').style !== 'arc' || !outsiderShot('graveregal').round) problems.push('the regal does not lob');
  if (outsiderShot('uncolossus').style !== 'arc') problems.push('the colossus does not hurl');
  if (outsiderShot('no-such')) problems.push('a stranger loosed');

  return problems;
}
