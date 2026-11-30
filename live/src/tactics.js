// ============================================================================
// TACTICS - V1226_TACTICS_BRAIN & V1226_TACTICS_STAT (Riders 12.26).
//
// Unified Total War tactical intelligence and Great Game TACTICS acumen across
// open fields, sieges, campaign auto-resolve (`battle.js`), and round-by-round
// generalship (`generalship.js`). Original heuristics & tables; one doctrine.
// ============================================================================

import { isFlyingUnit } from './mounttraits.js';   // V1226_FLYING_MOUNTS

import * as SLOPES from './slopes.js';   // V1226_FIXES9_TACTICS
export const MARK = 'V1226_TACTICS_BRAIN';
export const TACTICS_MIN = 10;
export const TACTICS_MAX = 99;
export const TACTICS_DEFAULT_PLAYER = 38;

export function clampTactics(v) {
  return Math.max(TACTICS_MIN, Math.min(TACTICS_MAX, Math.round(Number(v) || 0)));
}

/** Deterministic seed from house id & agenda (never touches GreatGame.rng). */
export function seedTactics(id, agendaId = 'keep', power = 18) {
  let h = 2166136261 >>> 0;
  const s = String(id || 'house');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const agendaMod = { war: 10, break: 7, expand: 5, study: 3, keep: 0, hoard: -3 }[agendaId] || 0;
  const base = 24 + (h % 35) + agendaMod + Math.min(10, Math.floor((power || 0) / 12));
  return clampTactics(base);
}

export function tacticsBand(score) {
  const s = clampTactics(score);
  if (s >= 72) return { id: 'master', label: 'brilliant tactician' };
  if (s >= 52) return { id: 'seasoned', label: 'seasoned captain' };
  if (s >= 34) return { id: 'capable', label: 'capable leader' };
  return { id: 'novice', label: 'green commander' };
}

/** Learn battlefield acumen from fighting: winners gain faster; tapers near 99.
 *  V1227_TACTICS_APTITUDE - and toward a CEILING, what this commander can ever learn (aptitudeOf). MEASURED on 12.26: the rule only
 *  rose (a loser gained 2, a winner 3, never less than 1), so five seeded lords were all 99 by their fortieth battle - nobody "terrible".
 *  The last twenty points below the ceiling come slowly; at it a win teaches nothing more. No ceiling given: 12.26's rule exactly. */
export function learnTactics(score, won = true, scale = 1, ceiling = null) {
  const cur = clampTactics(score == null ? 36 : score);
  const raw = (won ? 3 : 1.5) * Math.max(0.5, Math.min(2, scale || 1));
  const taper = cur >= 80 ? 0.4 : cur >= 65 ? 0.65 : 1.0;
  if (ceiling == null) return clampTactics(cur + Math.max(1, Math.round(raw * taper)));
  const top = clampTactics(ceiling), room = top - cur;
  if (room <= 0) return cur;
  const gain = Math.round(raw * taper * Math.min(1, room / 20));
  return clampTactics(Math.min(top, cur + Math.max(won ? 1 : 0, gain)));
}
// V1227_H8_MEASURED - in a siege a storming company takes foes[i % n] (12.26: the companies SPREAD over the defenders) unless
// setChosenInSiege(true): then each takes its best-scored foe (Hydrogen's 12.27 change, which sent all six at one company and made
// v1220 gate 6's conformed motte fall at 52 s on every seed; measured in _out/claude-v1227/bisect/G6b).
let CHOSEN_IN_SIEGE = false;
export function setChosenInSiege(v) { CHOSEN_IN_SIEGE = !!v; return CHOSEN_IN_SIEGE; }
/** V1227_TACTICS_APTITUDE - the most a commander can ever learn, 38..99, from who they are (id and agenda; never the board's dice). */
export function aptitudeOf(id, agendaId = 'keep') {
  let h = 2166136261 >>> 0;
  const s = 'aptitude:' + String(id || 'house');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const agendaMod = { war: 8, break: 5, expand: 4, study: 6, keep: 0, hoard: -4 }[agendaId] || 0;
  return clampTactics(42 + (h % 50) + agendaMod);
}

const figOf = (u) => (u && u.fig) || u || {};
const px = (u) => (u && u.ax != null ? u.ax : (u && u.x) || 0);
const pz = (u) => (u && u.az != null ? u.az : (u && u.z) || 0);
export const activeCompany = (u) => !!(u && u.men > 0 && !u.broken && !u.routed && !u.withdrawn);
const alive = activeCompany;

// V1241_FIELD_ORDERS. A new destination supersedes any pending march or siege detour.
export function clearApproach(u) {
  u.thenAttack = null;
  u._resume = null;
  u._way = null;
  u._thenCross = null;
  u._siegeWaitUntil = 0;
  u._flankLeg = null;
  u._aiUntil = 0;
}

export function finishAttack(u) {
  clearApproach(u);
  u.order = 'hold';
  u.targetUnit = null;
  u.targetX = null;
  u.targetZ = null;
  u.orderMarker = null;
  u._playerOrder = false;
  u._siegeSteer = false;
}

function retireMissingTargets(u, opponents) {
  if (u.shootAt && !opponents.has(u.shootAt)) u.shootAt = null;
  const lost = (u.order === 'attack' && !opponents.has(u.targetUnit))
    || (u.thenAttack && !opponents.has(u.thenAttack)) || (u._resume && !opponents.has(u._resume));
  if (lost && u.order !== 'withdraw' && u.order !== 'rout') finishAttack(u);
}

/** Map any tactical unit or strategic wing onto its combat role for RPS & AI. */
// V1227_ROLE_WORDS - every word whole: 12.26's alternations were unanchored ("roc" took rock throwers for flyers, "arch" a monarch's
// guard and the marchers for bows, "cav" a cavern's wardens for horse, "mage" anything that did damage, "pike" a spike).
// Walking drakes/wyrms/manticores drop from flyers and join grounded mounts under 'horse' (the 6-role RPS_MELEE/RPS_RANGED cavalry key).
export function unitRole(u) {
  if (!u) return 'foot';
  const f = figOf(u);
  const job = String(f.job || f.species || f.name || '').toLowerCase();
  const kind = f.kind != null ? f.kind : u.kind;
  if (kind === 2 || kind === 'flyers' || f.fly || f.flight || isFlyingUnit(u) || /\b(fly(er|ers|ing)?|rocs?|pegas\w*|gr[iy]ph\w*|hippogriffs?|wyverns?|dragons?)\b/.test(job)) return 'flyer';
  if (kind === 3 || kind === 'siege' || (f.shot && f.shot.kind === 'siege')) return 'siege';
  if (f.ranged || kind === 'archers' || /\b(\w*bow(s|men|man)?|archers?|arbalest\w*|sling\w*|javelin\w*|skirmish\w*|magi|mages?|magus|wizards?|casters?)\b/.test(job)) return 'ranged';
  if (u.square || f.square || f.form === 3 || /\b(spear\w*|pike\w*|halberd\w*|phalanx\w*|bill(men|man)?)\b/.test(job)) return 'spear';
  if (kind === 1 || kind === 'horse' || job === 'horse' || f.mounted || u.mountId || f.mountId || (u.mount && u.mount !== 'none') || (f.mount && f.mount !== 'none') || /\b(horse\w*|caval\w*|knights?|lancers?|riders?|outriders?|cataphract\w*|dragoons?|drakes?|wardrakes?|escrowdrakes?|clockdrakes?|wyrms?|writwyrms?|firedwyrms?|manticores?)\b/.test(job)) return 'horse';
  if (kind === 4 && !f.ranged && !/\bspear|halberd\b/.test(job)) return 'foot';
  return 'foot';
}

const RPS_MELEE = Object.freeze({
  horse:  { ranged: 1.72, siege: 1.85, flyer: 0.72, spear: 0.56, foot: 1.12, horse: 1.0 },
  spear:  { horse: 1.70, flyer: 1.32, foot: 0.96, ranged: 1.18, siege: 1.35, spear: 1.0 },
  foot:   { ranged: 1.42, siege: 1.50, spear: 1.04, horse: 0.92, flyer: 0.88, foot: 1.0 },
  ranged: { siege: 1.15, horse: 0.55, foot: 0.68, spear: 0.65, flyer: 0.75, ranged: 1.0 },
  siege:  { horse: 0.45, foot: 0.55, spear: 0.55, flyer: 0.50, ranged: 0.75, siege: 1.0 },
  flyer:  { ranged: 1.65, siege: 1.75, foot: 1.28, horse: 1.15, spear: 0.68, flyer: 1.0 },
});

const RPS_RANGED = Object.freeze({
  ranged: { flyer: 1.45, ranged: 1.20, spear: 1.12, horse: 1.15, siege: 1.05, foot: 0.95 },
  siege:  { spear: 1.25, foot: 1.20, siege: 1.30, ranged: 1.10, horse: 0.90, flyer: 0.70 },
});

/** Unified RPS multiplier between any attacker & defender in melee or at range. */
export function rpsMultiplier(att, def, inMelee = true) {
  const ar = unitRole(att), dr = unitRole(def);
  if (!inMelee) return (RPS_RANGED[ar] && RPS_RANGED[ar][dr]) || 1.0;
  let m = (RPS_MELEE[ar] && RPS_MELEE[ar][dr]) || 1.0;
  // Unbraced levy/foot without square holds moderately against horse; explicitly braced spear/square punishes horse
  if (ar === 'horse' && dr === 'spear' && !(def && (def.square || def.form === 3))) m = 0.74;
  return m;
}

/** Strategic-layer RPS & generalship advantage multiplier for `battle.fightTwin`. */
export function tacticalAdvantage(attacker, defender, opts = {}) {
  const tA = clampTactics(opts.tacticsA == null ? 45 : opts.tacticsA);
  const tB = clampTactics(opts.tacticsB == null ? 45 : opts.tacticsB);
  const actA = (attacker || []).filter((w) => w && (w.form | 0) !== 5);
  const actB = (defender || []).filter((w) => w && (w.form | 0) !== 5);
  let sumRPS = 0, weight = 0;
  for (const a of actA) {
    const wa = Math.max(1, a.strength | 0);
    for (const b of actB) {
      const wb = Math.max(1, b.strength | 0);
      const pairW = wa * wb;
      sumRPS += pairW * (rpsMultiplier(a, b, true) / Math.max(0.4, rpsMultiplier(b, a, true)));
      weight += pairW;
    }
  }
  const rpsRatio = weight > 0 ? Math.max(0.80, Math.min(1.25, Math.sqrt(sumRPS / weight))) : 1.0;
  const skillEdge = 1 + ((tA - tB) / 100) * 0.24;
  return {   // V1227_TACTICS_ODIN_PARITY - pure command ratio exported alongside composite factorA/factorB so battle.odin applies tactics without double-counting RPS
    tacticsA: tA,
    tacticsB: tB,
    skillA: Math.max(0.76, Math.min(1.24, skillEdge)),
    skillB: Math.max(0.76, Math.min(1.24, 2 - skillEdge)),
    factorA: Math.max(0.75, Math.min(1.32, skillEdge * rpsRatio)),
    factorB: Math.max(0.75, Math.min(1.32, (2 - skillEdge) / rpsRatio)),
  };
}

/** Smart target priority score used by both ranged shooters and melee flankers. */
export function scoreTarget(attacker, foe, skill = 50, inMelee = true, impact = null) {
  const d = Math.max(0.5, Math.hypot(px(foe) - px(attacker), pz(foe) - pz(attacker)));
  if (skill < 34) return 100 / d;
  const rps = impact == null ? rpsMultiplier(attacker, foe, inMelee) : impact;
  const mr = foe.men0 > 0 ? foe.men / foe.men0 : 1;
  const shaken = (foe.morale != null && foe.morale < 0.55) ? 1.35 : 1.0;
  const role = unitRole(foe);
  const vuln = (inMelee && (role === 'ranged' || role === 'siege')) ? 1.35 : (!inMelee && (role === 'flyer' || role === 'horse')) ? 1.28 : 1.0;
  const engagedBonus = (inMelee && foe.inCombat) ? 1.25 : 1.0;
  return (100 * rps * shaken * vuln * engagedBonus * (1.25 - mr * 0.25)) / (d + 3);
}

/** Pick highest-value ranged target within reach + LoS, scaled by general's TACTICS. */
export function pickRangedTarget(shooter, foes, reach, skill = 50, bf = null, reachFactorFn = null, maskedFn = null) {
  let best = null, bestScore = -1, bestDist = Infinity;
  for (const f of foes || []) {
    if (!alive(f)) continue;
    const d = Math.hypot(px(f) - px(shooter), pz(f) - pz(shooter));
    const rf = reachFactorFn ? reachFactorFn(bf, shooter, f) : 1;
    if (d > reach * rf) continue;
    if (maskedFn && maskedFn(bf, shooter, f)) continue;
    const sc = skill >= 34 ? scoreTarget(shooter, f, skill, false) : 100 / Math.max(0.5, d);
    if (sc > bestScore) { bestScore = sc; best = f; bestDist = d; }
  }
  return best ? { target: best, dist: bestDist } : null;
}

/**
 * Composite real-time Total War brain for `battlefield.advanceTactical`:
 * - Braces spears/foot into square when enemy horse threatens (< 11 paces)
 * - Routes besiegers through multiple breaches/open ends to encircle Plaza (skill >= 48)
 * - Sweeps free horse/flyers past enemy flank edges to rear/ranged (skill >= 58)
 * - Holds & commits reserves into Schwerpunkt (weakest/hardest pressed sector)
 * Leaves `_playerOrder` units untouched so manual clicks remain supreme.
 */
export function thinkField(bf, side, skill = 50, now = 0, approachImpact = null) {
  if (!bf || bf.resolved) return 0;
  const sk = clampTactics(skill);
  const ours = (side === 'left' ? bf.left : bf.right) || [];
  const theirs = (side === 'left' ? bf.right : bf.left) || [];
  const foes = theirs.filter(alive);
  const myAlive = ours.filter(alive);
  const opponents = new Set(foes);
  for (const u of myAlive) retireMissingTargets(u, opponents);
  if (!myAlive.length || !foes.length) return 0;

  const dir = side === 'left' ? 1 : -1;
  const foeXs = foes.map(px);
  const spanLo = Math.min(...foeXs), spanHi = Math.max(...foeXs);
  const midX = (spanLo + spanHi) * 0.5;
  const foeZ = foes.reduce((s, f) => s + pz(f), 0) / foes.length;
  const enemyHorse = foes.filter((f) => unitRole(f) === 'horse');
  const enemySoft = foes.filter((f) => { const r = unitRole(f); return r === 'ranged' || r === 'siege'; });
  const nearest = (u, list) => {
    let b = null, bd = Infinity;
    for (const f of list) { const d = Math.hypot(px(f) - px(u), pz(f) - pz(u)); if (d < bd) { bd = d; b = f; } }
    return b;
  };

  // A live commitment wins a close comparison. A different facing or route must improve it by a quarter.
  function bestObjective(u, melee, candidates = foes) {
    if (sk < 34) return nearest(u, candidates);
    let best = null, bestScore = -Infinity;
    const current = u.targetUnit || u.thenAttack;
    for (const foe of candidates) {
      const impact = melee && !bf.siege && approachImpact ? approachImpact(bf, u, foe) : null;
      const value = scoreTarget(u, foe, sk, melee, impact) * (foe === current ? 1.25 : 1);
      if (value > bestScore) { best = foe; bestScore = value; }
    }
    return best;
  }

  let issued = 0;
  let flankIdx = 0;
  const S = bf.siege || null;   // V1226_FIXES3_SIEGE_BRAIN
  const openSegs = S ? (S.segs || []).filter((sg) => !sg.gate && (sg.breached || sg.laddered || sg.docked || sg.found)) : [];   // V1227_TACTICS_SIEGE_WAYS
  const openRets = S ? (S.returns || []).filter((r) => !r.inner && (r.breached || r.laddered || r.docked || r.open)) : [];
  const openGate = !!(S && S.gate && (S.gate.broken || S.gate.open));
  const engineCrew = new Set((S && S.engines || []).filter((e) => e && e.unit && !e.done && !e.dead).map((e) => e.unit));
  const foeInside = !!(S && foes.some((f) => f._sideIn));

  for (const u of myAlive) {
    if (u._playerOrder || u.order === 'withdraw' || u.order === 'rout') continue;
    const role = unitRole(u);

    // 1. Dynamic Square Discipline vs incoming enemy Cavalry (skill >= 40)
    if (role === 'foot' || role === 'spear') {
      const threatHorse = sk >= 40 && enemyHorse.some((h) => Math.hypot(px(h) - px(u), pz(h) - pz(u)) < 11);
      if (threatHorse && !u.square) { u.square = true; issued++; }
      else if (u.square && (!enemyHorse.length || !enemyHorse.some((h) => Math.hypot(px(h) - px(u), pz(h) - pz(u)) < 15))) {
        u.square = false;
      }
    }

    // 2. Reserve timing: hold back behind the line until ~6.5s (plainsong windup is 6s) or threat closes within 9 paces
    if (u.reserve && !u._committed && sk >= 38) {
      const nearFoe = nearest(u, foes);
      const engagedCount = myAlive.filter((m) => m.inCombat).length;
      const foeNear = nearFoe && Math.hypot(px(nearFoe) - px(u), pz(nearFoe) - pz(u)) <= 9;
      if (!foeNear && (now < 6.5 || !engagedCount)) {
        u.order = 'hold';
        continue;
      }
      u._committed = true;
    }

    // Keep engaged, engine-bound, contingency-steered, or siege-steered units untouched
    if (u.inCombat || u._siegeSteer || u._way || engineCrew.has(u)) continue;
    if (u._skyRun) continue;   // V1243_SKY_RUNS - a wing on its runs is steered by skyruns
    // Ranged priority runs even when holding ridge/walls so crest shooters acquire LoS-valid targets
    if ((role === 'ranged' || role === 'siege') && sk >= 36) {
      const pick = pickRangedTarget(u, foes, role === 'siege' ? 32 : 16, sk, bf,
        (b, s, t) => SLOPES.reachFactor(b, s, t), (b, s, t) => SLOPES.maskedUnits(b, s, t));
      u.shootAt = pick ? pick.target : null;
    }
    // Let SLOPES.holdsRidge / battlefield ridge-crest discipline hold open-field ridge defenders without premature attack orders
    if (!S && SLOPES.holdsRidge(bf, side)) {
      if (u.order === 'attack') { u.order = null; u.targetUnit = null; }
      continue;
    }
    if (S && side === S.defender && role !== 'ranged' && role !== 'siege' && !foeInside && !openGate) continue;
    if ((role === 'ranged' || role === 'siege') && u.order === 'hold' && u._aiMoved && now < (u._aiUntil || 0)) continue;

    if (u.order === 'move' && u.thenAttack && now < (u._aiUntil || 0)) continue;

    // 3. Siege Encircling: distribute breaches, gate & return ways when inside or assaulting (skill >= 48)
    if (S && sk >= 48 && side === (S.attacker || 'left')) {
      const sgn = S.s || 1;
      const wzAt = (x) => sgn * (S.wallZ ? S.wallZ(x) : Math.abs(S.z != null ? S.z : 8));
      const inside = !!u._sideIn || (pz(u) * sgn > Math.abs(wzAt(px(u))) - 1.5);
      if (!inside && (openSegs.length > 0 || openRets.length > 0 || openGate)) {
        const ways = [];
        if (openGate && S.gate) { const gx = S.gate.x || 0; ways.push({ x: gx, z: wzAt(gx), stepX: (flankIdx & 1) ? 1.5 : -1.5, stepZ: sgn * 2.5 }); }
        for (const sg of openSegs) { const sx = ((sg.x0 || 0) + (sg.x1 || 0)) * 0.5; ways.push({ x: sx, z: wzAt(sx), stepX: (flankIdx & 1) ? 1.5 : -1.5, stepZ: sgn * 2.5 }); }
        for (const rt of openRets) ways.push({ x: rt.x, z: sgn * rt.z, stepX: rt.side === 'left' ? 2.5 : rt.side === 'right' ? -2.5 : 0, stepZ: rt.side === 'back' ? -sgn * 2.5 : 0 });
        if (ways.length > 1) {
          const w = ways[flankIdx % ways.length];
          flankIdx++;
          const tgt = foes.slice().sort((a, b) => Math.hypot(px(a) - w.x, pz(a) - w.z) - Math.hypot(px(b) - w.x, pz(b) - w.z))[0];
          u.order = 'move';
          u.targetX = w.x + w.stepX;
          u.targetZ = w.z + w.stepZ;
          u.thenAttack = tgt || foes[0];
          u._aiUntil = now + 2.5;
          issued++;
          continue;
        }
      } else if (inside && (role === 'horse' || role === 'flyer') && foes.length) {
        const tgt = enemySoft.length ? nearest(u, enemySoft) : foes[flankIdx % foes.length];
        const edgeX = px(tgt) + ((flankIdx % 2) ? 4.5 : -4.5);
        flankIdx++;
        u.order = 'move';
        u.targetX = edgeX;
        u.targetZ = pz(tgt) + sgn * 3.0;
        u.thenAttack = tgt;
        u._aiUntil = now + 2.0;
        issued++;
        continue;
      }
    }

    // 4. Open Field Flanking, Encircling & Counter-Targeting (!S: never outside/through siege walls)
    if (!S && (role === 'horse' || role === 'flyer') && sk >= 58 && (!u._aiUntil || now >= u._aiUntil)) {
      const leftFlank = px(u) <= midX;
      const outerX = leftFlank ? Math.max(-23, spanLo - 5.2 - (flankIdx & 1) * 1.6) : Math.min(23, spanHi + 5.2 + (flankIdx & 1) * 1.6);
      const wrapZ = foeZ + dir * 4.5;
      flankIdx++;
      const prey = bestObjective(u, true);
      if (!u._flankLeg || u._flankLeg === 'wrap') {
        const atWing = Math.abs(px(u) - outerX) < 3.0 && (dir > 0 ? pz(u) >= foeZ - 1 : pz(u) <= foeZ + 1);
        if (!atWing && Math.abs(pz(u) - pz(prey)) > 5) {
          u.order = 'move';
          u.targetX = outerX;
          u.targetZ = wrapZ;
          u.thenAttack = prey;
          u._flankLeg = 'wrap';
          u._aiUntil = now + 2.2;
          issued++;
          continue;
        }
      }
      u._flankLeg = null;
      u.order = 'attack';
      u.targetUnit = prey;
      u.thenAttack = null;
      u._aiUntil = now + 1.5;
      issued++;
      continue;
    }

    // 5. Infantry/Spear counter-intercept & Schwerpunkt focus
    const reconsider = !S && sk >= 34 && u.order === 'attack' && approachImpact;
    if (reconsider || !u.order || u.order === 'hold' || !alive(u.targetUnit)) {
      const shooting = role === 'ranged' || role === 'siege';
      const chosen = shooting && opponents.has(u.shootAt) ? u.shootAt : bestObjective(u, !shooting);
      if (chosen) {
        if (role === 'ranged') {
          u.shootAt = chosen;
          const dist = Math.hypot(px(chosen) - px(u), pz(chosen) - pz(u));
          if (dist > 14 && sk >= 42) {
            u.order = 'move';
            u.targetX = px(chosen);
            u.targetZ = pz(chosen) - dir * 11;
            u._aiMoved = true;
            u._aiUntil = now + 2.0;
          }
        } else {
          u.order = 'attack';
          u.targetUnit = (S && !CHOSEN_IN_SIEGE) ? foes[(u.i | 0) % foes.length] : chosen;   // V1227_TACTICS_CHOSEN_TARGET (Audit H8) - V1227_H8_MEASURED: 12.26's spread by default
        }
        issued++;
      }
    }
  }
  return issued;
}

export function selfCheck() {
  const problems = [];
  const departed = { men: 0 }, liveFoe = { men: 10 };
  const rider = { order: 'move', thenAttack: departed, _playerOrder: true };
  retireMissingTargets(rider, new Set([liveFoe]));
  if (rider.order !== 'hold' || rider.thenAttack || rider._playerOrder) problems.push('the dead follow-up still owns its march');
  const s1 = seedTactics('house-a', 'war', 30), s2 = seedTactics('house-a', 'war', 30);
  if (s1 !== s2 || s1 < TACTICS_MIN || s1 > TACTICS_MAX) problems.push(`seedTactics invalid: ${s1}`);
  if (learnTactics(40, true) <= 40 || learnTactics(99, true) !== 99) problems.push('learnTactics bounds failed');
  { let s = 40; for (let n = 0; n < 200; n++) s = learnTactics(s, n % 2 === 0, 1, 55); if (s !== 55) problems.push(`a lord of aptitude 55 ended a long war at ${s}`); }   // V1227_TACTICS_APTITUDE
  { const caps = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((x) => aptitudeOf('house-' + x)); if (Math.max(...caps) - Math.min(...caps) < 15) problems.push(`eight houses' aptitudes are all alike: ${caps}`); }
  if (unitRole({ fig: { name: 'rock throwers' } }) === 'flyer' || unitRole({ fig: { name: "the monarch's guard" } }) === 'ranged' || unitRole({ fig: { name: 'cavern wardens' } }) === 'horse'
    || unitRole({ fig: { name: 'longbowmen' } }) !== 'ranged' || unitRole({ fig: { name: 'outriders' } }) !== 'horse' || unitRole({ fig: { name: 'pikemen' } }) !== 'spear') problems.push('a role was read from part of a word, or a whole word was missed');   // V1227_ROLE_WORDS
  for (const w of ['wardrake', 'tariff', 'consignment', 'escrowdrake', 'writwyrm', 'clockdrake', 'firedwyrm', 'marque']) if (unitRole({ mountId: w }) !== 'horse') problems.push(`walking mount ${w} should resolve to horse role, got ${unitRole({ mountId: w })}`);
  for (const raw of ['Scoria War-Drake', 'feral drake', 'ash wyrm', 'iron manticore']) if (unitRole({ fig: { name: raw } }) !== 'horse') problems.push(`walking ${raw} should resolve to horse role`);
  if (unitRole({ mountId: 'djinn' }) !== 'flyer' || unitRole({ fig: { name: 'wyvern' } }) !== 'flyer') problems.push('djinn and wyvern should stay flyer role');

  const mk = (side, i, kind, x, z, extra = {}) => Object.assign({ side, i, fig: { kind, name: extra.name || String(kind) }, men: 400, men0: 400, ax: x, az: z, dir: side === 'left' ? 1 : -1, broken: false, order: 'hold' }, extra);
  if (unitRole(mk('left', 0, 1, 0, 0, { job: 'horse' })) !== 'horse') problems.push('role: horse');
  if (unitRole(mk('left', 0, 0, 0, 0, { square: true })) !== 'spear') problems.push('role: square->spear');
  if (unitRole(mk('left', 0, 4, 0, 0, { fig: { kind: 4, ranged: true, name: 'archers' } })) !== 'ranged') problems.push('role: ranged');
  if (unitRole(mk('left', 0, 2, 0, 0, { fig: { kind: 2, fly: true, name: 'roc' } })) !== 'flyer') problems.push('role: flyer');

  const horse = mk('left', 0, 1, 0, 0, { job: 'horse' });
  const archer = mk('right', 0, 4, 0, 4, { fig: { kind: 4, ranged: true, name: 'bow' } });
  const spear = mk('right', 1, 0, 0, 4, { square: true, fig: { kind: 0, job: 'spearmen', name: 'spearmen' } });
  if (!(rpsMultiplier(horse, archer, true) > 1.5)) problems.push('horse should trample exposed archers');
  if (!(rpsMultiplier(horse, spear, true) < 0.7)) problems.push('braced spears should blunt horse');
  if (!(rpsMultiplier(spear, horse, true) > 1.5)) problems.push('spears should punish horse');

  // High-tactics brain brackets: braces square near horse and sweeps free horse wide to envelop archers
  const hiBf = {
    tacticalTime: 6,
    left: [
      mk('left', 0, 0, 0, -8, { fig: { kind: 0, job: 'foot', name: 'foot' } }),
      mk('left', 1, 1, 5, -8, { fig: { kind: 1, job: 'horse', name: 'lancers' } }),
    ],
    right: [
      mk('right', 0, 1, 0, 0, { fig: { kind: 1, job: 'horse', name: 'foe horse' } }),
      mk('right', 1, 4, 0, 6, { fig: { kind: 4, ranged: true, name: 'foe bows' } }),
    ],
  };
  thinkField(hiBf, 'left', 86, 6);
  if (!hiBf.left[0].square) problems.push('smart tactician did not square foot near enemy horse');
  if (!(hiBf.left[1].order === 'move' && Math.abs(hiBf.left[1].targetX) > 4.5)) problems.push(`smart tactician did not sweep horse wide to flank: ${JSON.stringify({ o: hiBf.left[1].order, x: hiBf.left[1].targetX })}`);

  // High-tactics advantage in twin beats low-tactics on equal wings
  const eqA = [{ kind: 0, form: 0, arcana: 0, strength: 30 }, { kind: 1, form: 2, arcana: 0, strength: 15 }];
  const adv = tacticalAdvantage(eqA, eqA, { tacticsA: 85, tacticsB: 20 });
  if (!(adv.factorA > 1.1 && adv.factorB < 0.95)) problems.push(`tactics advantage too weak: ${adv.factorA} vs ${adv.factorB}`);
  if (!(adv.skillA > 1.1 && adv.skillB < 0.95)) problems.push(`skill ratio missing/weak: ${adv.skillA} vs ${adv.skillB}`);
  return problems;
}
