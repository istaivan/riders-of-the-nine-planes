// ============================================================================
// FORTEMPLACEMENTS - V1226_FORT_EMPLACEMENTS (Riders 12.26).
//
// Reciprocal fortifications' own mounted defensive engines & works:
//   - Turret sconces (like tiered white-city citadel trebuchet alcoves)
//   - Counter-trebuchet alcoves recessed behind the curtain
//   - Raised cavalier batteries inside the court overlooking the approaches
//   - Vaulted bastion casemates & embrasures
//   - Timber hoardings & machicolations along the upper wall-walk
//   - Wall-walk ballistae & gatehouse boiling-oil / fire works
//   - Planar & magic defense spires/sconces (aether, ember, void, rime, cog)
//
// Every emplacement sits deterministically on the fort's plan (contact-tested
// via ground + support lift), fires at besiegers/flyers/engines, and acts as
// HIGH-RANKING PRIORITY TARGETS for besieging engines & flying mounts BEFORE
// intact wall courses.
// ============================================================================

export const MARK = 'V1226_FORT_EMPLACEMENTS';
import { isFlyingUnit } from './mounttraits.js';   // V1227_EMPLACEMENT_TEETH
import { PLANES } from './data.js';
// V1227_EMPLACEMENT_TEETH - MEASURED on 12.26 (a level-3 concentric fort, 14 works, storms of 180 s): the works loosed about 120 shots and
// took 1.3 hp off the whole siege train in a minute (a cavalier battery 0.18 hp a shot against an onager's 60); a company under them
// lost a thousandth of its strength a shot. The besieger's engines rightly shot the works first - works that could not hurt them. Now
// a work bites: ENGINE_SHARE of its dmg x antiEngine comes off an open engine a shot (0.045 is 18x 12.26's 0.0025: real counter-battery
// bite without wiping a siege train before a sector tower falls and the curtain breaches), less off a hull or a covered work;
// MEN_SHARE x antiMen of a company's first strength off the men it shoots. Ladders and fascines are men carrying things, shot as men. setTeeth(false) = 12.26's numbers.
let TEETH = true;
export function setTeeth(v) { TEETH = !!v; return TEETH; }
export function teethOn() { return TEETH; }
// V1227_TEETH_MEASURED (Claude, 2026-11-15) - Hydrogen's 0.045 / 0.025 / 0.018 (18x / 8.3x / 9x 12.26's shares) MEASURED against the
// pinned storms: a lone onager on a fortress course (v1210 gate 5) was killed by the 7 standing works at 38 s and never breached
// (12.26: 4.6 hp off it in 60 s, breach at 84 s); v1222 gates 1 and 7 went red too; all green again with setTeeth(false).
// The bite is now TEETH_MULTIPLE x 12.26's shares: a TUNING VALUE, the largest multiple the calibration kept green
// (_out/claude-v1227/bisect/TEETH). setTeethMultiple(k) moves it; setTeeth(false) is 12.26 exactly.
export const ENGINE_SHARE_1226 = Object.freeze({ open: 0.0025, hull: 0.003, covered: 0.002 });
const TEETH_DEFAULT = 6;
let TEETH_MULTIPLE = TEETH_DEFAULT;
export function setTeethMultiple(k) { TEETH_MULTIPLE = k > 0 ? +k : TEETH_DEFAULT; return TEETH_MULTIPLE; }
export function teethMultiple() { return TEETH_MULTIPLE; }
/** The share of a work's blow (dmg x antiEngine) that comes off an engine of this class a shot: 'open', 'hull' or 'covered'. */
// V1227_TEETH_COVERED - a covered work (sap, mine, bore, mantlet, sow ...) is roofed or underground: wall artillery does not answer
// it (countermining does), so it keeps 12.26's share; at x6 the works shot the sappers and the miners out before the props were
// fired or the mine blew (v1222 gate 7, _out/claude-v1227/bisect/TEETH3).
let COVERED_MULTIPLE = 1;
export function setCoveredMultiple(k) { COVERED_MULTIPLE = k > 0 ? +k : 1; return COVERED_MULTIPLE; }
export function engineShare(cls) { return ENGINE_SHARE_1226[cls] * (TEETH ? (cls === 'covered' ? COVERED_MULTIPLE : TEETH_MULTIPLE) : 1); }
export const MEN_SHARE = 0.004;
// V1227_TEETH_MEN - the works' fire on men and on the ladder/fascine carriers, each on its own knob (measured in
// _out/claude-v1227/bisect/TEETH3): men lose MEN_MULTIPLE x 12.26's 0.0008 of a company's first strength a shot.
const MEN_DEFAULT = 2;   // V1227_TEETH_DEFAULTS - Hydrogen's 5 kept 2 of 5 companies out of the breach (v1222 gate 1); 1 and 2 green
let MEN_MULTIPLE = MEN_DEFAULT, LADDERS_AS_MEN = true;
export function setMenMultiple(k) { MEN_MULTIPLE = k > 0 ? +k : MEN_DEFAULT; return MEN_MULTIPLE; }
export function setLaddersAsMen(v) { LADDERS_AS_MEN = !!v; return LADDERS_AS_MEN; }
export function menShare() { return 0.0008 * (TEETH ? MEN_MULTIPLE : 1); }

// V1226_FIXES_EMPLACEMENTS
export const EMPLACEMENT_DEFS = Object.freeze({
  turret_sconce:     { name: 'a turret sconce',          hp0: 24,  range: 34, reload: 6.0, dmg: 20, antiEngine: 1.4, antiFlyer: 1.5, antiMen: 1.2, zone: 'tower',    liftAdd: 1.5, glyph: '╤' },
  trebuchet_alcove:  { name: 'a counter-trebuchet',      hp0: 28,  range: 40, reload: 8.5, dmg: 30, antiEngine: 2.0, antiFlyer: 1.1, antiMen: 1.3, zone: 'alcove',   liftAdd: 0.4, glyph: '╥' },
  cavalier_battery:  { name: 'a cavalier battery',       hp0: 34,  range: 42, reload: 7.5, dmg: 34, antiEngine: 2.1, antiFlyer: 1.3, antiMen: 1.5, zone: 'cavalier', liftAdd: 2.6, glyph: 'Θ' },
  casemate:          { name: 'a bastion casemate',       hp0: 28,  range: 30, reload: 5.0, dmg: 22, antiEngine: 1.5, antiFlyer: 1.3, antiMen: 1.6, zone: 'bastion',  liftAdd: 0.8, glyph: '╬' },
  hoarding:          { name: 'a machicolated hoarding',  hp0: 18,  range: 10, reload: 2.5, dmg: 12, antiEngine: 1.1, antiFlyer: 0.9, antiMen: 1.8, zone: 'curtain',  liftAdd: 1.0, fireVuln: 2.0, glyph: '▀' },
  wall_ballista:     { name: 'a wall-walk ballista',     hp0: 20,  range: 32, reload: 4.5, dmg: 18, antiEngine: 1.7, antiFlyer: 2.3, antiMen: 1.2, zone: 'curtain',  liftAdd: 1.0, glyph: '→' },
  boiling_works:     { name: 'a boiling-oil gate work',  hp0: 20,  range: 7,  reload: 2.2, dmg: 16, antiEngine: 1.8, antiFlyer: 0.8, antiMen: 2.1, zone: 'gate',     liftAdd: 1.2, fire: 2, glyph: '≈' },
  arcane_sconce:     { name: 'an aether pulse sconce',   hp0: 24,  range: 38, reload: 4.8, dmg: 24, antiEngine: 1.7, antiFlyer: 2.4, antiMen: 1.4, zone: 'planar',   liftAdd: 1.8, planar: 'aether', glyph: '◊' },
  ember_brazier:     { name: 'an ember brazier battery', hp0: 24,  range: 30, reload: 5.0, dmg: 22, antiEngine: 1.6, antiFlyer: 1.8, antiMen: 1.7, zone: 'planar',   liftAdd: 1.6, planar: 'ember', fire: 3, glyph: '♠' },
  void_spire:        { name: 'a void ward spire',        hp0: 28,  range: 36, reload: 5.5, dmg: 26, antiEngine: 1.9, antiFlyer: 2.2, antiMen: 1.4, zone: 'planar',   liftAdd: 2.0, planar: 'void', glyph: 'Ω' },
  frost_obelisk:     { name: 'a rime shard obelisk',     hp0: 26,  range: 34, reload: 5.2, dmg: 22, antiEngine: 1.5, antiFlyer: 2.0, antiMen: 1.5, zone: 'planar',   liftAdd: 1.8, planar: 'rime', glyph: '♦' },
  cog_turret:        { name: 'a brass cog-turret',       hp0: 26,  range: 32, reload: 3.4, dmg: 16, antiEngine: 1.6, antiFlyer: 2.3, antiMen: 1.5, zone: 'planar',   liftAdd: 1.5, planar: 'cog', glyph: '▲' },
});

const PLANE_EMPLACEMENT = Object.freeze({
  nodes:   'arcane_sconce',
  void:    'void_spire',
  fire:    'ember_brazier',
  kiln:    'ember_brazier',
  frost:   'frost_obelisk',
  cog:     'cog_turret',
  bureau:  'cog_turret',
  shadow:  'void_spire',
  seal:    'arcane_sconce',
  verdant: 'arcane_sconce',
});
// V1227_EMPLACEMENT_TEETH - the table above is keyed by nine plane ids, but the game has 54 planes (void_hush, kiln_fires, cog_engine,
// gilded_vaults, salt_trench, marrow_2 ...): MEASURED, a fort on any of the rest never seated a planar work. A plane is looked up by
// its id, then by its id's stem, then by its ARCANA (data.js PLANES) - verdure, the Material's, raises none.
const ARCANA_EMPLACEMENT = Object.freeze({ aether: 'arcane_sconce', ember: 'ember_brazier', rime: 'frost_obelisk', umbra: 'void_spire' });
export function planarKindFor(planeId) {
  const id = String(planeId || '');
  if (PLANE_EMPLACEMENT[id]) return PLANE_EMPLACEMENT[id];
  const stem = id.split('_')[0];
  if (PLANE_EMPLACEMENT[stem]) return PLANE_EMPLACEMENT[stem];
  const p = (PLANES || []).find((q) => q && q.id === id);
  return (p && ARCANA_EMPLACEMENT[p.arcana]) || null;
}

/** Seat reciprocal emplacements cleanly onto the fort's towers, curtain, gate, bastions, alcoves, and inner court. */
export function seatEmplacements(bf, siege, wallAtFn) {
  if (!siege) return [];
  const s = siege.s || 1;
  const W = siege.walls || {};
  const K = siege.kind || {};
  const H0 = Math.max(1.8, W.height || 2.0);
  const lvl = W.id === 'fortress' ? 3 : W.id === 'fort' ? 2 : 1;
  const X = siege.X || 24;
  const planeId = (bf && bf.planeId) || siege.planeId || (siege.laws && siege.laws.planeId) || 'material';   // V1227_EMPLACEMENT_TEETH - siege.planeId is where makeSiege puts it
  const zFront = (x) => s * (wallAtFn ? wallAtFn(siege, x) : 8);
  const gH = (x, z) => ((bf && bf.ground && bf.ground.at) ? bf.ground.at(x, z).h * ((bf.g && bf.g.relief) || 1) : 0);

  const list = [];
  const push = (kind, x, z, liftBase, tag, extra = {}) => {
    const D = EMPLACEMENT_DEFS[kind];
    if (!D) return;
    const baseY = gH(x, z);
    list.push(Object.assign({
      i: list.length, kind, name: D.name, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100,
      baseY, lift: liftBase + (D.liftAdd || 0),
      hp: D.hp0, hp0: D.hp0, down: false, reload: 1.2 + (list.length % 4) * 0.65,
      frozenUntil: 0, burning: 0, tag, shots: 0, priorityRank: rankFor(D),   // V1227_SHARED_PRIORITY_RANK
    }, extra));
  };

  // 1. Turret sconces / bastion casemates seated onto every standing wall tower
  const towers = siege.towers || [];
  for (let i = 0; i < towers.length; i++) {
    const tw = towers[i];
    const tz = zFront(tw.x);
    if (K.flank || K.plan === 'star' || K.plan === 'polygonal') {
      push('casemate', tw.x, tz, H0 * 0.45, 'bastion', { towerIdx: i });
    } else {
      push('turret_sconce', tw.x, tz, H0 + 0.6, 'tower', { towerIdx: i });
    }
  }

  // 2. Gatehouse boiling oil / fire works + front curtain hoarding / wall-walk ballistae
  if (siege.gate && (W.oil || lvl >= 2)) {
    const gx = siege.gate.x || 0;
    push('boiling_works', gx, zFront(gx), H0 * 0.85, 'gate');
  }
  const curtainXs = lvl >= 3 ? [-X * 0.62, -X * 0.28, X * 0.28, X * 0.62] : lvl >= 2 ? [-X * 0.42, X * 0.42] : [0];
  curtainXs.forEach((cx, idx) => {
    const cz = zFront(cx);
    push(idx % 2 === 0 ? 'wall_ballista' : 'hoarding', cx, cz, H0 * 0.9, 'curtain');
  });

  // 3. Recessed Counter-Trebuchet Alcoves (white-city / heavy citadel walls: lvl >= 2 or stone/brick)
  if (lvl >= 2 || /stone|brick|brass|obsidian/.test(W.stuff || '')) {
    const alcoveXs = lvl >= 3 ? [-X * 0.46, X * 0.46] : [0];
    for (const ax of alcoveXs) {
      const az = zFront(ax) + s * 3.6;
      push('trebuchet_alcove', ax, az, 0, 'alcove');
    }
  }

  // 4. Raised Cavalier Battery inside the court (level 3, star/concentric/bastion, or deep enclosure)
  if (lvl >= 3 || K.concentric || K.flank) {
    const cz = s * ((Math.abs(zFront(0)) || 8) + 6.5);
    push('cavalier_battery', 0, cz, 0, 'cavalier');
  }

  // 5. Planar / Magic Defenses (matched to planeId or magical/fantasy fort kind)
  const magicKey = planarKindFor(planeId) || (K && (K.floating || /crystal|spire|wizard|magic|void|ember|rime|cog|shadow|arcane/.test(String(K.id || '') + ' ' + String(W.stuff || ''))) ? 'arcane_sconce' : null);
  if (magicKey) {
    const px = lvl >= 3 ? [-X * 0.3, X * 0.3] : [towers[0] ? towers[0].x : 0];
    for (const x of px) {
      const z = zFront(x) + s * 2.2;
      push(magicKey, x, z, H0 * 0.65, 'planar');
    }
  }

  siege.emplacements = list;
  return list;
}

/**
 * HIGH-RANKING PRIORITY SELECTOR (Ask I & Ask J):
 * Returns the best live defender emplacement within maxRange (or closest overall) BEFORE intact wall courses.
 */
// V1226_FIXES2_EMPL2
export function priorityTarget(siege, x, z, maxRange = Infinity, opts = null) {
  const list = (siege && siege.emplacements) || [];
  let best = null, bestScore = -Infinity;
  const laneX = opts && opts.laneX != null ? opts.laneX : x;
  const laneHalf = opts && opts.laneHalf != null ? opts.laneHalf : Infinity;
  const majorOnly = !!(opts && opts.majorOnly);
  for (const em of list) {
    if (!em || em.down || em.hp <= 0) continue;
    if (em.towerIdx != null && siege.towers && siege.towers[em.towerIdx] && siege.towers[em.towerIdx].down) { em.down = true; em.hp = 0; continue; }
    if (majorOnly && (em.kind === 'boiling_works' || em.kind === 'hoarding')) continue;
    if (Math.abs(em.x - laneX) > laneHalf) continue;
    const d = Math.hypot(em.x - x, em.z - z);
    if (d > maxRange) continue;
    const score = (em.priorityRank || 1) * 100 - d * 0.8 - (em.hp / Math.max(1, em.hp0)) * 8;
    if (score > bestScore) { bestScore = score; best = { x: em.x, z: em.z, emplacement: em, dist: d }; }
  }
  return best;
}

/** Damage a fortification emplacement (called by siege flights, beasts, and flying mounts). */
// V1236_WORKS_HOLD - one engine stone takes at most this share of a work's full strength: two stand, the third brings it down
export const STONE_SHARE = 0.4;
let HOLD = true;
export function setWorksHold(v) { HOLD = !!v; return HOLD; }
export function worksHoldOn() { return HOLD; }
export function damageEmplacement(bf, siege, em, rawDmg, opts = {}) {
  if (!em || em.down) return false;
  const D = EMPLACEMENT_DEFS[em.kind] || {};
  let dmg = rawDmg > 0 ? +rawDmg : 0;   // V1227_EMPLACEMENT_TEETH - no floor of 1: a blow a STEP (a beast's, a flyer's) was rounded up to a whole point twenty times a second
  if (!(dmg > 0) && !opts.fire && !opts.freeze) return false;
  if (opts.fire && D.fireVuln) dmg *= D.fireVuln;
  if (HOLD && opts.stone) dmg = Math.min(dmg, ((em.hp0 || D.hp0 || dmg) * STONE_SHARE));   // V1236_WORKS_HOLD
  if (opts.freeze) em.frozenUntil = Math.max(em.frozenUntil || 0, (siege.time || 0) + opts.freeze);
  if (opts.fire) em.burning = Math.max(em.burning || 0, opts.fire);
  em.hp = Math.max(0, em.hp - dmg);
  siege.ledger = siege.ledger || {};
  siege.ledger.emplacementDmg = (siege.ledger.emplacementDmg || 0) + dmg;
  if (em.hp <= 0 && !em.down) {
    em.down = true;
    siege.ledger.emplacementsDown = (siege.ledger.emplacementsDown || 0) + 1;
    if (opts.say) opts.say(null, `A direct hit silences ${em.name}!`);
    return 'destroyed';
  }
  return 'hit';
}

// V1227_SHARED_PRIORITY_RANK - shared helper so composite planar emplacements inherit the same priorityRank tiers as curtain/tower works (e.g. arcane_sconce -> 2)
function rankFor(D) { return D && D.antiEngine >= 1.8 ? 3 : D && D.antiFlyer >= 2.0 ? 2 : 1; }

// V1226_COMPOSITE_EMPLACEMENTS
export function seatCompositeEmplacements(bf, siege) {
  if (!siege || !siege.foot || !siege.foot.composite) return 0;
  const list = siege.emplacements || (siege.emplacements = []);
  const keeps = siege.foot.keeps && siege.foot.keeps.length ? siege.foot.keeps : (siege.foot.keep ? [siege.foot.keep] : []);
  if (!keeps.length) return 0;
  const s = siege.s || 1, H = (siege.walls && siege.walls.height) || 2.2;
  const planeId = (bf && bf.planeId) || siege.planeId || 'material';
  let added = 0;
  for (let i = 0; i < keeps.length && added < 3; i++) {
    const kp = keeps[i];
    if (kp.role !== 'citadel' && kp.role !== 'palace' && kp.role !== 'landmark') continue;
    const zPos = s * kp.z;
    if (list.some((em) => Math.hypot(em.x - kp.x, em.z - zPos) < 2.2)) continue;
    const kind = kp.role === 'landmark' && planeId !== 'material'
      ? 'arcane_sconce'
      : (kp.role === 'citadel' ? 'cavalier_battery' : 'trebuchet_alcove');
    const D = EMPLACEMENT_DEFS[kind];
    if (!D) continue;
    const gh = bf && bf.ground && bf.ground.at ? (bf.ground.at(kp.x, zPos).h * ((bf.g && bf.g.relief) || 1)) : 0;
    list.push({
      id: `comp_em_${list.length}`,
      kind,
      name: `${D.name} (${kp.role})`,
      x: kp.x,
      z: zPos,
      y: gh,
      lift: kp.role === 'citadel' ? H * 1.15 : H * 0.9,
      zone: D.zone || 'cavalier',
      hp: D.hp0,
      hp0: D.hp0,
      reload: 1.5 + added * 0.7,
      shots: 0,
      down: false,
      burning: 0,
      frozenUntil: 0,
      towerIdx: null,
      segIdx: null,
      priorityRank: rankFor(D),   // V1227_SHARED_PRIORITY_RANK
      planar: D.planar || null,
      compositeRole: kp.role,
    });
    added++;
  }
  return added;
}

/** Tick all live defender emplacements: burn/freeze timers and reciprocal defensive fire on besiegers. */
export function tickEmplacements(bf, siege, atk, def, step, helpers = {}) {
  const list = (siege && siege.emplacements) || [];
  if (!list.length) return 0;
  const { killMarks, say } = helpers;
  const now = siege.time || 0;
  const alive = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
  const defendersUp = (def || []).some(alive);
  let fired = 0;

  for (const em of list) {
    if (!em || em.down) continue;
    // Linked wall tower down -> silences turret sconce on that tower
    if (em.towerIdx != null && siege.towers && siege.towers[em.towerIdx] && siege.towers[em.towerIdx].down) {
      em.down = true; em.hp = 0; continue;
    }
    if ((em.burning || 0) > 0) {
      em.burning -= step;
      em.hp = Math.max(0, em.hp - 5 * step);
      if (em.hp <= 0) { em.down = true; if (say) say(null, `Flames consume ${em.name} atop the wall!`); continue; }
    }
    const D = EMPLACEMENT_DEFS[em.kind];
    if (!D) continue;
    // Autonomous planar works still fire when wall crews waver; conventional crews require living defenders
    if (!D.planar && !defendersUp) continue;
    if ((em.frozenUntil || 0) > now) continue;

    em.reload -= step;
    if (em.reload > 0) continue;

    // Acquire highest-threat attacking target in arc: Flyers -> Active Siege Engines -> Clustered Troops
    let bestTarget = null, bestVal = -Infinity;
    for (const u of atk || []) {
      if (!alive(u)) continue;
      const d = Math.hypot(u.ax - em.x, u.az - em.z);
      if (d > D.range) continue;
      const isFly = isFlyingUnit(u) || !!(u.vigour && u.vigour.flies);   // V1227_EMPLACEMENT_TEETH - u.mount is an id (a string): `.flight` of it was never true
      const val = (isFly ? 45 * (D.antiFlyer || 1) : 15 * (D.antiMen || 1)) - d * 0.5;
      if (val > bestVal) { bestVal = val; bestTarget = { type: isFly ? 'flyer' : 'unit', u, x: u.ax, z: u.az, dist: d }; }
    }
    for (const eng of siege.engines || []) {
      if (!eng || eng.dead || eng.friendly) continue;
      if (TEETH && LADDERS_AS_MEN && (eng.id === 'ladders' || eng.id === 'fascines')) continue;   // men carrying things: shot as men (V1227_TEETH_MEN knob)
      const d = Math.hypot(eng.x - em.x, eng.z - em.z);
      if (d > D.range) continue;
      const val = 32 * (D.antiEngine || 1) - d * 0.45;
      if (val > bestVal) { bestVal = val; bestTarget = { type: 'engine', eng, x: eng.x, z: eng.z, dist: d }; }
    }
    if (!bestTarget) { em.reload = 0.8; continue; }

    em.reload = D.reload;
    em.shots++;
    fired++;
    if (siege.flights) {
      siege.flights.push({
        kind: D.planar ? 'arcane' : D.antiEngine >= 1.8 ? 'onager' : 'ballista',
        fate: 'true', born: now, life: Math.max(0.35, Math.min(1.4, bestTarget.dist / 26)),
        x0: em.x, z0: em.z, x1: bestTarget.x, z1: bestTarget.z,
        peak: D.zone === 'alcove' || D.zone === 'cavalier' ? 7.5 : D.antiEngine >= 1.8 ? 4.5 : 1.4,
        friendly: true, fromEmplacement: true,
      });
    }
    if (bestTarget.type === 'engine' && bestTarget.eng) {
      const eid = bestTarget.eng.id;
      const lightAssault = eid === 'ladders' || eid === 'fascines' || eid === 'crow';
      const heavyHull = eid === 'ram' || eid === 'cauldron_ram' || eid === 'tower' || eid === 'gallery';
      const coveredWork = eid === 'sappers' || eid === 'sap' || eid === 'mine' || eid === 'bore' || eid === 'firepot' || eid === 'mantlet' || eid === 'sow' || eid === 'cheval_de_frise';
      const dmgE = D.dmg * (D.antiEngine || 1) * (TEETH
        ? (lightAssault ? 0.0008 : coveredWork ? engineShare('covered') : heavyHull ? engineShare('hull') : engineShare('open'))   // V1227_TEETH_MEASURED
        : (lightAssault ? 0.0008 : coveredWork ? 0.002 : heavyHull ? 0.003 : 0.0025));
      bestTarget.eng.hp = Math.max(0, (bestTarget.eng.hp != null ? bestTarget.eng.hp : 100) - dmgE);
      if (bestTarget.eng.hp <= 0 && !bestTarget.eng.dead) {
        bestTarget.eng.dead = true;
        if (say) say(null, `${em.name[0].toUpperCase() + em.name.slice(1)} shatters ${bestTarget.eng.name}!`);
      }
    } else if (bestTarget.u && killMarks) {
      const underRamRoof = (siege.engines || []).some((eg) => !eg.dead && (eg.id === 'ram' || eg.id === 'cauldron_ram' || eg.id === 'sow' || eg.id === 'gallery') && eg.unit === bestTarget.u);
      const roof = underRamRoof ? 0.22 : 1;
      const mul = bestTarget.type === 'flyer' ? (D.antiFlyer || 1.6) * 0.012 : (D.antiMen || 1) * menShare() * roof;   // V1227_TEETH_MEN
      bestTarget.u._emCarry = (bestTarget.u._emCarry || 0) + (bestTarget.u.men0 || 40) * mul;
      const nKill = Math.floor(bestTarget.u._emCarry);
      bestTarget.u._emCarry -= nKill;
      if (nKill > 0) killMarks(bf, bestTarget.u, nKill);
    }
    if (say) say(`em:first:${em.kind}`, `${em.name[0].toUpperCase() + em.name.slice(1)} answers from the ramparts!`);
  }
  return fired;
}

/** Paint all fort emplacements directly onto the 3D wall/tower/court projection. */
export function paintEmplacements(ctx, siege, bf, at, manH = 1.6) {
  const list = (siege && siege.emplacements) || [];
  if (!ctx || !list.length || !at) return 0;
  const s = siege.s || 1;
  const sc = Math.max(0.85, Math.min(1.9, manH * 0.8));
  let drawn = 0;

  for (const em of list) {
    const pBase = at(em.x, em.z, em.lift || 0);
    if (!pBase) continue;
    ctx.save();
    if (em.down) {
      ctx.fillStyle = '#3a342c';
      ctx.fillRect(pBase.x - 4 * sc, pBase.y - 2 * sc, 8 * sc, 4 * sc);
      ctx.restore();
      drawn++;
      continue;
    }
    const pTop = at(em.x, em.z, (em.lift || 0) + 1.2 * sc);
    const pFwd = at(em.x, em.z - s * 1.1 * sc, (em.lift || 0) + 0.55 * sc);
    const pL = at(em.x - 0.65 * sc, em.z, em.lift || 0);
    const pR = at(em.x + 0.65 * sc, em.z, em.lift || 0);
    const D = EMPLACEMENT_DEFS[em.kind] || {};
    const inkMain = D.planar === 'ember' ? '#c84a20' : D.planar === 'void' ? '#5e3c8a' : D.planar === 'rime' ? '#7ac0e8' : D.planar === 'cog' ? '#c9a248' : D.planar === 'aether' ? '#88d0f4' : '#8b5a2b';
    const inkTrim = D.planar ? '#f0e8ff' : '#d8c9a8';

    // Masonry sconce / alcove plinth or cavalier earthen bank
    if (pL && pR && pTop) {
      ctx.fillStyle = em.zone === 'cavalier' ? '#6a5840' : '#7a7266';
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y);
      ctx.lineTo(pTop.x + 4 * sc, pBase.y - 3 * sc); ctx.lineTo(pTop.x - 4 * sc, pBase.y - 3 * sc);
      ctx.closePath(); ctx.fill();
    }

    // Machine / sconce weapon silhouette
    ctx.strokeStyle = inkMain; ctx.lineWidth = 2.6 * sc; ctx.lineCap = 'round';
    if (pTop) {
      ctx.beginPath(); ctx.moveTo(pBase.x, pBase.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
    }
    if (pFwd) {
      ctx.strokeStyle = inkTrim; ctx.lineWidth = 2.0 * sc;
      ctx.beginPath(); ctx.moveTo(pBase.x, pBase.y - 2 * sc); ctx.lineTo(pFwd.x, pFwd.y); ctx.stroke();
    }
    if (D.planar && pTop) {
      ctx.fillStyle = inkTrim;
      ctx.beginPath(); ctx.arc(pTop.x, pTop.y, 3.0 * sc, 0, Math.PI * 2); ctx.fill();
    }
    // Damage bar when hurt
    if (em.hp < em.hp0) {
      const r = Math.max(0, em.hp / em.hp0);
      ctx.fillStyle = '#222'; ctx.fillRect(pBase.x - 6, (pTop ? pTop.y : pBase.y) - 6, 12, 2.5);
      ctx.fillStyle = '#e85a4a'; ctx.fillRect(pBase.x - 6, (pTop ? pTop.y : pBase.y) - 6, Math.round(12 * r), 2.5);
    }
    ctx.restore();
    drawn++;
    void bf;
  }
  return drawn;
}

export function selfCheck() {
  const p = [];
  if (Object.keys(EMPLACEMENT_DEFS).length !== 12) p.push(`expected 12 emplacement types, got ${Object.keys(EMPLACEMENT_DEFS).length}`);
  const bf = { seed: 3, planeId: 'nodes', g: { relief: 1 }, ground: { at: () => ({ h: 0.5 }) } };
  const S = {
    s: 1, X: 24, walls: { id: 'fortress', height: 2.5, oil: true, stuff: 'stone' },
    kind: { concentric: true, flank: true }, gate: { x: 0, hp: 100, hp0: 100, broken: false },
    towers: [{ x: -8, hp: 80, hp0: 80, down: false }, { x: 8, hp: 80, hp0: 80, down: false }],
    segs: [{ i: 0, x0: -24, x1: 0, hp: 100, hp0: 100, breached: false, gate: false }],
    flights: [], engines: [], time: 0,
  };
  const ems = seatEmplacements(bf, S, () => 8);
  if (ems.length < 8) p.push(`expected >= 8 seated fortress emplacements, got ${ems.length}`);
  if (!ems.some((e) => e.kind === 'trebuchet_alcove') || !ems.some((e) => e.kind === 'cavalier_battery') || !ems.some((e) => e.kind === 'arcane_sconce')) {
    p.push('missing alcove, cavalier battery, or arcane sconce on level 3 nodes fortress');
  }
  const top = priorityTarget(S, 0, -10, 60);
  if (!top || !top.emplacement || top.emplacement.priorityRank < 3) p.push('priorityTarget did not rank high-threat counter battery first');
  for (const [pid, want] of [['void_hush', 'void_spire'], ['kiln_fires', 'ember_brazier'], ['cog_engine', 'cog_turret'], ['salt_trench', 'frost_obelisk'], ['under_most', 'void_spire'], ['material', null]]) {   // V1227_EMPLACEMENT_TEETH
    if (planarKindFor(pid) !== want) p.push(`the plane ${pid} raises ${planarKindFor(pid)}, not ${want}`);
  }
  { const hp0 = ems[0].hp; damageEmplacement(bf, S, ems[0], 0.25, {}); if (Math.abs((hp0 - ems[0].hp) - 0.25) > 1e-9) p.push('a quarter-point blow did not take a quarter point'); }
  damageEmplacement(bf, S, top.emplacement, 999, {});
  if (!top.emplacement.down) p.push('damageEmplacement did not destroy emplacement at 0 hp');
  return p;
}
