// ============================================================================
// THE FORTIFIED TOWN — v11.58. A town's walls as a built progression, and the
// town besieged over them.
//
// Douglas, 2026-10-21: "take the entirety of the fortress designs in total war
// and finally, then, have sieges of fortresses of civilian towns, just as
// constantinople was ALSO a huge fortress in real life … the foregoing implies
// the entire fortress city wall improvement progression" … "in 11.58 start
// seriously working the fortified town".
//
// Until now a town had no walls in the siege model; the one wall figure it
// carried was edgepieces' `edgeLift().walls`, a bonus to its guard, never drawn
// and never besieged. Here a town's walls have STAGES, each one a real kind of
// town fortification from the fortcraft catalogue (so each has its DXF plan, and
// the siege's wall follows that plan's front, v11.56), raised by the wrights
// the way the March's forts are, counted in the town's guard, drawn round the
// town, and fought over when a host comes to them:
//
//   0  open                      no wall: the town is taken in the field
//   1  a ditch and palisade      palisade, ringfort, palisaded longhouse village
//   2  an earth-and-timber wall  burh, gord, oppidum, earth-walled city
//   3  a stone curtain with towers   the walled cite, castrum, pukara
//   4  flanking towers and a barbican   barbican city, Joseon fortress city
//   5  a double circuit and a moat      double-walled city (TWO circuits)
//   6  the great land walls             the triple land wall (THREE circuits)
//
// A circuit is its own siege. Taking the outer wall of a double-walled city
// puts the attackers in front of the inner one, and the town falls only when
// the last is taken: a capital is a siege of stages, as Constantinople was.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   STAGES, MAX_STAGE, stageOf(site), nameOf(site)
//   kindFor(stage, family, seed, circuit)  the fortcraft kind a stage is, here
//   circuitsOf(stage)                      how many walls a besieger must take
//   siegeLevel(stage)                      the siege's wall strength (1..3)
//   guardBonus(stage)                      what the walls add to the town's guard
//   nextJob(site, guild)                   the wrights' job for the next stage, or null
//   raise(site, stage), slight(site)       a stage up (built), a stage down (taken)
//   capFor(site)                           how high this town may build (a capital the highest)
//   selfCheck()
// ============================================================================

import { byId, siegeTraits } from './fortcraft.js';   // V1177_TOWNWALLS_IMPORT — FORTIFICATIONS was imported and never read; the catalogue is reached through byId

/** The stages. `kinds` are fortcraft ids, the first that suits the plane family wins (by seed among those that do). */
export const STAGES = [
  { stage: 0, name: 'no wall', short: 'open', kinds: [], level: 0, circuits: 0, guard: 0, tools: 0, work: 0, guild: false },
  { stage: 1, name: 'a ditch and palisade', short: 'palisade', kinds: ['palisade', 'ringfort', 'longhousevillage', 'boma'], level: 1, circuits: 1, guard: 3, tools: 2, work: 8, guild: false },
  { stage: 2, name: 'an earth-and-timber wall with a gatehouse', short: 'earthwork', kinds: ['burh', 'gord', 'oppidum', 'ganuwa'], level: 1, circuits: 1, guard: 6, tools: 3, work: 10, guild: false },
  { stage: 3, name: 'a stone curtain with towers', short: 'stone curtain', kinds: ['cite', 'castrum', 'pukara', 'hirajiro'], level: 2, circuits: 1, guard: 10, tools: 4, work: 14, guild: true },
  { stage: 4, name: 'flanking towers and a barbican', short: 'barbican', kinds: ['wengcheng', 'hwaseong', 'kremlin'], level: 3, circuits: 1, guard: 14, tools: 5, work: 18, guild: true },
  { stage: 5, name: 'a double circuit and a moat', short: 'double circuit', kinds: ['doublewall', 'concentric', 'cite'], level: 3, circuits: 2, guard: 18, tools: 6, work: 22, guild: true },
  { stage: 6, name: 'the great land walls', short: 'land walls', kinds: ['theodosian', 'doublewall', 'kremlin'], level: 3, circuits: 3, guard: 24, tools: 8, work: 30, guild: true },
];
export const MAX_STAGE = STAGES.length - 1;

export const stageOf = (site) => Math.max(0, Math.min(MAX_STAGE, (site && site.wallStage) | 0));
export const nameOf = (site) => STAGES[stageOf(site)].name;
export const circuitsOf = (stage) => (STAGES[Math.max(0, Math.min(MAX_STAGE, stage | 0))] || STAGES[0]).circuits;
export const siegeLevel = (stage) => (STAGES[Math.max(0, Math.min(MAX_STAGE, stage | 0))] || STAGES[0]).level;
export const guardBonus = (stage) => (STAGES[Math.max(0, Math.min(MAX_STAGE, stage | 0))] || STAGES[0]).guard;

/** How high a town may build its walls: a capital to the land walls, a seat to a double circuit, a town to a barbican, a chapter house to stone. */
export function capFor(site) {
  const size = (site && site.size) || (site && site.kind === 'city' ? 'seat' : 'town');
  return size === 'capital' ? 6 : size === 'seat' ? 5 : size === 'chapter' ? 3 : 4;
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}

/**
 * The fortcraft kind this stage is, for this town. A plane family's own kinds (a fortification with `planes` naming the
 * family) are preferred when the stage lists one; otherwise the seed picks among the stage's kinds. The inner circuits
 * of a multi-circuit town step down a stage each (the inner wall of the land walls is a double circuit's, and so on).
 */
export function kindFor(stage, family, seed, circuit = 0) {
  const st = STAGES[Math.max(1, Math.min(MAX_STAGE, (stage | 0) - (circuit | 0)))];
  if (!st || !st.kinds.length) return null;
  const all = st.kinds.map((id) => byId(id)).filter(Boolean);
  if (!all.length) return null;
  const own = all.filter((f) => Array.isArray(f.planes) && f.planes.includes(family));
  const pool = own.length ? own : all;
  return pool[hashStr(`townwall:${seed}:${stage}:${circuit}`) % pool.length];
}
/** The siege traits of that kind (fortcraft.siegeTraits), for siege.makeSiege's `kind`. */
export const traitsFor = (stage, family, seed, circuit = 0) => siegeTraits(kindFor(stage, family, seed, circuit));

/** The wrights' job that raises this town's walls a stage, or null at its cap. Stone stages want waywardens (the guild). */
export function nextJob(site, guild) {
  const now = stageOf(site), cap = capFor(site);
  if (now >= cap) return null;
  const st = STAGES[now + 1];
  if (st.guild && !guild) return null;
  return { act: 'townwall', stage: st.stage, tools: st.tools, work: st.work, name: st.name, guild: st.guild };
}
export function raise(site, stage) {
  if (!site) return 0;
  const before = stageOf(site);
  site.wallStage = Math.max(before, Math.min(capFor(site), stage | 0));
  if (site.wallStage > before) site.portalBroke = false;   // V1163_PORTAL
  return site.wallStage;
}
export function slight(site) {
  if (!site) return 0;
  site.wallStage = Math.max(0, stageOf(site) - 1);
  site.portalBroke = true;   // V1163_PORTAL — a slighted wall breaks the ring
  return site.wallStage;
}

export function selfCheck() {
  const problems = [];
  if (STAGES.length !== 7) problems.push(`${STAGES.length} stages, not seven`);
  for (const st of STAGES.slice(1)) {
    for (const id of st.kinds) if (!byId(id)) problems.push(`stage ${st.stage} names ${id}, which the catalogue does not have`);
    if (!(st.level >= 1 && st.level <= 3)) problems.push(`stage ${st.stage} has siege level ${st.level}`);
  }
  for (let s = 1; s < STAGES.length; s++) if (STAGES[s].guard <= STAGES[s - 1].guard) problems.push(`stage ${s} guards no more than stage ${s - 1}`);
  if (circuitsOf(6) !== 3 || circuitsOf(5) !== 2 || circuitsOf(3) !== 1) problems.push('the circuits are wrong');
  const site = { kind: 'town', size: 'town' };
  if (stageOf(site) !== 0 || !nextJob(site, false) || nextJob({ ...site, wallStage: 2 }, false)) problems.push('a hedgewright band should raise to earthwork and no further');
  if (!nextJob({ ...site, wallStage: 2 }, true)) problems.push('waywardens cannot raise the stone curtain');
  if (nextJob({ ...site, wallStage: 4 }, true)) problems.push('a town built past its cap (a barbican)');
  if (!nextJob({ kind: 'city', size: 'capital', wallStage: 5 }, true)) problems.push('a capital cannot raise the land walls');
  const k = kindFor(6, 'material', 7, 0), k1 = kindFor(6, 'material', 7, 1), k2 = kindFor(6, 'material', 7, 2);
  if (!k || !k1 || !k2) problems.push('the land walls have no kinds for their three circuits');
  const s2 = { kind: 'town', wallStage: 3 }; slight(s2);
  if (stageOf(s2) !== 2) problems.push('slighting does not take a stage off');
  if (!s2.portalBroke) problems.push('a slighted town kept its ring');
  raise(s2, 3);
  if (s2.portalBroke) problems.push('raising the walls left the ring broken');
  return problems;
}
