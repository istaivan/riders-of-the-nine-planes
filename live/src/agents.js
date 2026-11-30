// ============================================================================
// AGENTS — the quiet hands of the Great Game, met in town Inns. v9.56.
//
// Douglas, 2026-10-13: "all the major agents and spies and stuff from both
// shogun total war and medieval total war and from the civ series and call
// to power and test of time", "agents can be met in Inns in the towns, just
// like in 8-bit and 16-bit nintendo", and every wonder and caravan to come
// must call ONE shared mission function, for the player's agents and a
// rival's alike.
//
// The classes are those games' classes in the Nine Planes' own words (the
// game is a fantasy; the borrowed role is named beside each, for the reader
// of the code, not the player):
//
//   watcher     the spy / shinobi / Civ spy            — eyes in a household
//   knife       the assassin / geisha / ninja           — removes a captain
//   envoy       the emissary / diplomat / CtP lawyer    — favour, truce, coalition
//   confessor   the bishop / monk / CtP televangelist   — sways a town's regard
//   factor      the merchant / CtP corporate branch     — a cut of a town's trade
//   saboteur    the CtP eco-saboteur / Shogun ninja     — burns a town's works
//   warden      the metsuke / inquisitor / counter-spy  — hunts the others
//   courier     Civ caravan / ToT freight               — carries and escorts
//
// THE ONE MISSION RULE, `runMission(agent, kind, target, ctx, rng)`, decides
// every errand by anyone's agent, and its odds read the same five things on
// both sides: the agent's skill, the target's wardens, the target's regard
// for the sender, how deep the agent already is, and the mission's own
// difficulty. Pure: no game state, no DOM; game.js applies the result.
// ============================================================================

export const AGENT_CLASSES = [
  { id: 'watcher',   name: 'Watcher',   glyph: '◉', color: '#9fd8ff', fee: 6,  missions: ['watch'],
    after: 'spy · shinobi · Civ spy', line: 'Sits in the back of their hall and remembers everything.' },
  { id: 'knife',     name: 'Knife',     glyph: '†', color: '#ff8a8a', fee: 14, missions: ['remove'],
    after: 'assassin · geisha · ninja', line: 'Very polite. Leaves early.' },
  { id: 'envoy',     name: 'Envoy',     glyph: '✉', color: '#ffd76a', fee: 9,  missions: ['court', 'truce'],
    after: 'emissary · diplomat · lawyer', line: 'Carries a letter and a better one in the other sleeve.' },
  { id: 'confessor', name: 'Confessor', glyph: '✚', color: '#e8e2c8', fee: 8,  missions: ['sway'],
    after: 'bishop · monk · televangelist', line: 'Hears what a town is ashamed of, and forgives it for you.' },
  { id: 'factor',    name: 'Factor',    glyph: '¤', color: '#e8c268', fee: 7,  missions: ['trade'],
    after: 'merchant · corporate branch', line: 'Opens a counting-house and calls it a favour.' },
  { id: 'saboteur',  name: 'Saboteur',  glyph: '✶', color: '#ff9a5a', fee: 12, missions: ['sabotage', 'wreck'],
    after: 'eco-saboteur · ninja', line: 'Arrives with a cough and leaves with the granary.' },
  { id: 'warden',    name: 'Warden',    glyph: '⚑', color: '#8fd6c8', fee: 10, missions: ['hunt'],
    after: 'metsuke · inquisitor · counter-spy', line: 'Knows every face at the inn and why it is there.' },
  { id: 'courier',   name: 'Courier',   glyph: '⇄', color: '#c9e29a', fee: 5,  missions: ['escort'],
    after: 'caravan · freight', line: 'Gets it there. Usually with all of it.' },
];
export const CLASS_BY_ID = Object.fromEntries(AGENT_CLASSES.map((c) => [c.id, c]));

/** Missions: who may run them, how hard they are, what a success is. */
export const MISSIONS = {
  watch:    { name: 'set eyes in their household', hard: 20, against: 'house' },
  remove:   { name: 'remove one of their captains', hard: 55, against: 'house' },
  court:    { name: 'court their favour',            hard: 25, against: 'house' },
  truce:    { name: 'carry terms of truce',          hard: 40, against: 'house' },
  sway:     { name: 'sway the town toward you',      hard: 30, against: 'town' },
  trade:    { name: 'open a counting-house',         hard: 20, against: 'town' },
  sabotage: { name: 'burn a season of their works',  hard: 45, against: 'town' },
  wreck:    { name: 'undo a quarter of their wonder',  hard: 50, against: 'house' },   // v9.62
  hunt:     { name: 'hunt the agents set on you',    hard: 25, against: 'self' },
  escort:   { name: 'see a train safely home',       hard: 15, against: 'self' },
};

/** The cut on success, and the floor and ceiling every mission obeys. */
export const ODDS_FLOOR = 5;
export const ODDS_CEIL = 92;

/**
 * THE ONE MISSION RULE — its odds. `agent` { skill 1..9, depth 0..3 },
 * `ctx` { wardens: the target's wardens 0.., regard: their regard for the
 * sender -100..100 }. Same five inputs for every sender.
 */
export function missionOdds(agent, kind, ctx = {}) {
  const m = MISSIONS[kind];
  if (!m) return 0;
  const skill = Math.max(1, Math.min(9, (agent && agent.skill) | 0));
  const depth = Math.max(0, Math.min(3, (agent && agent.depth) | 0));
  const wardens = Math.max(0, (ctx.wardens | 0));
  const regard = Math.max(-100, Math.min(100, ctx.regard | 0));
  // diplomats are helped by goodwill; knives and saboteurs by its absence
  // only in that a hostile house watches strangers less kindly — so regard
  // helps the soft missions and is neutral to the hard ones
  const soft = kind === 'court' || kind === 'truce' || kind === 'sway' || kind === 'trade';
  let p = 50 + skill * 6 + depth * 5 - m.hard - wardens * 12 + (soft ? Math.round(regard / 5) : 0);
  // V1145_CULTURE — under a declared Quiet War (culture.quietErrand) the
  // agent knows the ground: ctx.writ, the same edge for any sender.
  p += Math.max(0, ctx.writ | 0);
  return Math.max(ODDS_FLOOR, Math.min(ODDS_CEIL, p));
}

/**
 * THE ONE MISSION RULE — the roll. Returns { ok, caught, odds, kind }:
 * success, or failure; a failed agent is CAUGHT with a chance that rises
 * with the target's wardens (a caught agent is lost, and the target learns
 * who sent them). Deterministic in its rng.
 */
export function runMission(agent, kind, target, ctx = {}, rng) {
  const r = typeof rng === 'function' ? rng : () => 0.5;
  const odds = missionOdds(agent, kind, ctx);
  const roll = Math.floor(r() * 100);
  const ok = roll < odds;
  let caught = false;
  // V1187_KEPT — nobody is caught in their own house: a self order fails quietly.
  if (!ok && !(MISSIONS[kind] && MISSIONS[kind].against === 'self')) caught = r() * 100 < Math.min(80, 25 + (ctx.wardens | 0) * 15);
  return { ok, caught, odds, kind, target: target || null };
}

/** An agent's skill grows with each success, to nine; depth with each watch. */
export function afterMission(agent, res) {
  if (!agent || !res) return agent;
  if (res.ok) {
    agent.skill = Math.min(9, (agent.skill | 0) + (res.odds < 50 ? 2 : 1));
    if (res.kind === 'watch') agent.depth = Math.min(3, (agent.depth | 0) + 1);
    agent.done = (agent.done | 0) + 1;
  }
  if (res.caught) agent.lost = true;
  return agent;
}

// ---------------------------------------------------------------------------
// THE INN — who is drinking there
// ---------------------------------------------------------------------------

import { givenName as forgeGiven, byname as forgeByname, setFor as forgeSet, hashFromDraw } from './onomasty.js';   // v10.86 — the name forge
const GIVEN = ['Ash', 'Bryn', 'Corra', 'Dace', 'Edda', 'Fen', 'Gilly', 'Hob', 'Isk', 'Jory',
  'Kell', 'Lark', 'Mabb', 'Nim', 'Orrin', 'Pell', 'Quill', 'Rook', 'Sabine', 'Tamsin',
  'Ulla', 'Vane', 'Wren', 'Yarrow'];
const BY = ['the Quiet', 'Two-Coats', 'of the Back Stair', 'the Patient', 'Inkfinger', 'No-Name',
  'the Late', 'Halfpenny', 'of Nowhere Much', 'the Courteous', 'Lantern-Jaw', 'the Lesser'];

function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
export function hashKey(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function seededRng(seed) { return lcg((seed >>> 0) ^ 0x85ebca6b); }

/**
 * Who is drinking at this inn this season: two to four agents, seeded by
 * the town and the season (leave and come back the same season, the same
 * faces; next season, new ones). A seat or capital draws the rarer classes.
 * `rung` (0..5) lifts skill: famous riders are approached by better people.
 */
export function innOffer(townKey, season, size, rung) {
  const r = seededRng(hashKey(`inn:${townKey}:${season | 0}`));
  const n = 2 + Math.floor(r() * (size === 'capital' ? 3 : size === 'seat' ? 2.5 : 2));
  const out = [];
  const pool = AGENT_CLASSES.filter((c) => (c.id !== 'knife' && c.id !== 'saboteur') || size === 'seat' || size === 'capital' || r() < 0.35);
  for (let i = 0; i < n; i++) {
    const cls = pool[Math.floor(r() * pool.length) % pool.length];
    const skill = Math.max(1, Math.min(9, 1 + Math.floor(r() * 3) + Math.floor(Math.max(0, rung | 0) / 2)));
    out.push({
      id: `agent:${townKey}:${season | 0}:${i}`,
      cls: cls.id,
      name: (() => {   // the forge, on the same two draws
        const hg = hashFromDraw(r()), hb = hashFromDraw(r());
        return `${forgeGiven(hg, forgeSet(hg), GIVEN)} ${forgeByname(hb, forgeSet(hg), BY)}`;
      })(),
      skill, depth: 0,
      fee: cls.fee + skill * 2,
      wage: Math.max(1, Math.round((cls.fee + skill) / 4)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// RIVALS SEND THEIRS TOO
// ---------------------------------------------------------------------------

/**
 * Does a rival house send an agent at the player this season, and what?
 * A hostile, rich house tries more often; from the fourth season on. Returns
 * { kind, agent } or null. The agent then runs through runMission like any
 * other — the player's wardens are the target's wardens.
 */
export function rivalErrand(lord, season, regardForPlayer, rng, opts = {}) {
  const r = typeof rng === 'function' ? rng : () => 1;
  if ((season | 0) < 4 || !lord) return null;
  const hostile = (regardForPlayer | 0) < 0;

  // V1127_FEUDAL_FRICTION_MARKER — UNFORGIVING FEUDAL FRICTION: an ambitious, envious,
  // or predatory rival reacts to a rising player without waiting for an active insult.
  const traits = opts.traits || (lord.traits) || {};
  const viceId = (traits.vice && traits.vice.id) || lord.vice || '';
  const agendaId = (lord.agenda && (lord.agenda.id || lord.agenda)) || '';
  const playerProminent = ((opts.playerSouls | 0) >= 12 || (opts.playerHoldings | 0) >= 2 || (opts.playerPower | 0) >= 25);
  const envious = playerProminent && (viceId === 'envy' || viceId === 'wrath' || agendaId === 'Raider' || agendaId === 'war');
  const competitive = playerProminent && (lord.power | 0) >= 20 && r() < 0.35;
  const targetPlayer = hostile || envious || competitive;

  const chance = (targetPlayer ? 0.22 : 0.06) + Math.min(0.12, ((lord.chest | 0) / 400));
  if (r() >= chance) return null;
  // v9.62 — a rising wonder of yours is a target: hostile houses aim at it
  // v11.27 — envious & competitive houses dispatch knives and saboteurs against prominent players
  const kinds = targetPlayer
    ? (opts.playerWork ? ['wreck', 'wreck', 'watch', 'sabotage', 'remove'] : ['watch', 'sabotage', 'remove', 'watch'])
    : ['watch', 'court'];
  const kind = kinds[Math.floor(r() * kinds.length) % kinds.length];
  const skill = Math.max(1, Math.min(9, 2 + Math.floor((lord.power | 0) / 30)));
  return { kind, agent: { skill, depth: 0, cls: kind === 'watch' ? 'watcher' : kind === 'remove' ? 'knife' : kind === 'court' ? 'envoy' : 'saboteur', name: `an agent of ${lord.name}` } };   // a 'wreck' is a saboteur's
}

// ---------------------------------------------------------------------------
// SAVE
// ---------------------------------------------------------------------------

/** The roster as the save keeps it: plain rows, unknown classes dropped. */
export function serializeAgents(list) {
  return (list || []).filter((a) => a && CLASS_BY_ID[a.cls] && !a.lost).map((a) => ({
    id: String(a.id), cls: a.cls, name: String(a.name || 'an agent'),
    skill: Math.max(1, Math.min(9, a.skill | 0)), depth: Math.max(0, Math.min(3, a.depth | 0)),
    wage: Math.max(0, a.wage | 0), on: a.on || null, kind: a.kind || null, done: a.done | 0,
    townKey: a.townKey || null, townName: a.townName || null,   // V1186_UNPROMISED — sway credited nowhere after a reload
  }));
}
export function restoreAgents(rows) {
  return Array.isArray(rows) ? serializeAgents(rows) : [];
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  if (AGENT_CLASSES.length < 8) problems.push('fewer than eight agent classes');
  for (const c of AGENT_CLASSES) for (const m of c.missions) if (!MISSIONS[m]) problems.push(`${c.id} runs an unknown mission ${m}`);
  // the odds read the same five inputs, and move the right way
  const a = { skill: 4, depth: 0 };
  if (!(missionOdds({ skill: 8 }, 'watch') > missionOdds({ skill: 2 }, 'watch'))) problems.push('skill does not help');
  if (!(missionOdds(a, 'watch', { wardens: 3 }) < missionOdds(a, 'watch', { wardens: 0 }))) problems.push('wardens do not hinder');
  if (!(missionOdds(a, 'court', { regard: 60 }) > missionOdds(a, 'court', { regard: -60 }))) problems.push('goodwill does not help an envoy');
  if (missionOdds(a, 'remove', { regard: 60 }) !== missionOdds(a, 'remove', { regard: -60 })) problems.push('goodwill moved a knife');
  if (!(missionOdds({ skill: 4, depth: 3 }, 'remove') > missionOdds({ skill: 4, depth: 0 }, 'remove'))) problems.push('depth does not help');
  if (missionOdds({ skill: 9, depth: 3 }, 'escort') > ODDS_CEIL || missionOdds({ skill: 1 }, 'remove', { wardens: 9 }) < ODDS_FLOOR) problems.push('odds escape their bounds');
  // the roll is the odds, over many seeds
  {
    let wins = 0; const r = lcg(5);
    for (let i = 0; i < 4000; i++) if (runMission(a, 'watch', null, {}, r).ok) wins++;
    const want = missionOdds(a, 'watch') * 40;
    if (Math.abs(wins - want) > 160) problems.push(`watch won ${wins}/4000, want ~${want}`);
  }
  // caught more often by more wardens
  {
    const caught = (w) => { let n = 0; const r = lcg(9); for (let i = 0; i < 3000; i++) if (runMission({ skill: 1 }, 'remove', null, { wardens: w }, r).caught) n++; return n; };
    if (!(caught(4) > caught(0))) problems.push('wardens do not catch more agents');
  }
  // growth
  const g = afterMission({ skill: 3, depth: 0 }, { ok: true, odds: 40, kind: 'watch' });
  if (g.skill !== 5 || g.depth !== 1) problems.push(`a hard watch did not teach (${g.skill}, ${g.depth})`);
  if (!afterMission({ skill: 3 }, { ok: false, caught: true }).lost) problems.push('a caught agent was not lost');
  // the inn: seeded, same faces in a season, new ones next; famous riders draw better
  const o1 = innOffer('reach:1@2,2', 5, 'town', 0), o2 = innOffer('reach:1@2,2', 5, 'town', 0), o3 = innOffer('reach:1@2,2', 6, 'town', 0);
  if (JSON.stringify(o1) !== JSON.stringify(o2)) problems.push('the inn is not seeded');
  if (JSON.stringify(o1) === JSON.stringify(o3)) problems.push('the inn never changes its faces');
  if (o1.length < 2 || o1.length > 5) problems.push(`the inn has ${o1.length} at its tables`);
  {
    let lo = 0, hi = 0;
    for (let s = 0; s < 60; s++) { for (const x of innOffer(`k${s}`, 1, 'seat', 0)) lo += x.skill; for (const x of innOffer(`k${s}`, 1, 'seat', 5)) hi += x.skill; }
    if (!(hi > lo)) problems.push('a famous rider is not approached by better agents');
  }
  // rivals: never before the fourth season; hostile houses try more
  if (rivalErrand({ name: 'X', power: 40 }, 2, -50, () => 0)) problems.push('a rival sent an agent in the first seasons');
  {
    const count = (reg) => { let n = 0; const r = lcg(3); for (let i = 0; i < 3000; i++) if (rivalErrand({ name: 'X', power: 40, chest: 40 }, 8, reg, r)) n++; return n; };
    if (!(count(-50) > count(50))) problems.push('a hostile house does not send more agents');
  }
  // v9.62 — a rising wonder draws saboteurs
  {
    const count = (work) => { let n = 0; const r = lcg(13); for (let i = 0; i < 3000; i++) { const e = rivalErrand({ name: 'X', power: 40, chest: 40 }, 8, -50, r, { playerWork: work }); if (e && e.kind === 'wreck') n++; } return n; };
    if (count(false) !== 0) problems.push('a wreck was sent with no wonder to wreck');
    if (!(count(true) > 0)) problems.push('a rising wonder drew no saboteur');
  }
  // save
  const rows = serializeAgents([{ id: 'a', cls: 'watcher', name: 'Wren', skill: 12, depth: 7, wage: 2, on: 'House X', kind: 'watch' }, { id: 'b', cls: 'nope' }, { id: 'c', cls: 'knife', lost: true }]);
  if (rows.length !== 1 || rows[0].skill !== 9 || rows[0].depth !== 3) problems.push('the agent roster save is not clamped/filtered');
  if (restoreAgents(undefined).length !== 0) problems.push('an older save did not restore an empty roster');
  // v11.27 — prominent players face covert errands from envious lords
  {
    const enviousLord = { name: 'House Vane', power: 30, chest: 200, traits: { vice: { id: 'envy' } } };
    const errand = rivalErrand(enviousLord, 6, 0, () => 0.05, { playerSouls: 15, playerHoldings: 2 });
    if (!errand || (errand.kind !== 'watch' && errand.kind !== 'sabotage' && errand.kind !== 'remove')) {
      problems.push('envious lord did not dispatch covert errand against prominent player');
    }
  }
  return problems;
}
