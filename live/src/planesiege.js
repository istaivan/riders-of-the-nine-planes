// ============================================================================
// PLANE PHYSICS & SIEGE ARCHITECTURE — V1249_PLANE_SIEGE
// Closes V1222_SOON_PLANE_SIEGE (docs/PLANE_PHYSICS_SIEGE_v12_22.md §3a/3b/3c).
//
// §3a Fort geometry & physics by planar traits:
//   - Heavy gravity: thick squat walls (+30% HP, -1 tower), steeper climb drag
//   - Light gravity: taller towers (+1), roofed batteries against arcing fire
//   - Subjective gravity: Conviction Hill — unit morale acts as high-ground height
//   - Erratic time: 1-in-4 wall courses phase translucent every 20s (6s window)
//   - Static morphic: masonry refuses to hug contours (hugMult = 0)
//   - Highly morphic: 2x terrain hug + unoccupied breaches knit at 1 HP/s
//   - Ley 4–5 nexus: towers reload 20% faster & wrights favour ley nexus siting
//   - Void / Between: abyssal void-moat harms unbridged crossers; floating fort
//
// §3b Altered siege engines by plane & classic counter-siege:
//   - Ember / Kilns: fire-pots ride ash updraft (1.3x range); bombard cook-off
//     risk; mine magma flood risk
//   - Rime / Frost: ice ramps cut ramp/dry-fill need to 0.7x
//   - Brass Bureau: mines require 2 Form S-9 stamps
//   - Umbra / Shadow: inkwater mist trims enemy tower hit rate (-25%)
//   - Nodes / Void: resonant Node-Ram engine (shatters phased/morphic stone)
//   - Gale / Loess: tower canvas sails (1.5x push) & crow kite grapples (1.3x)
//   - Marrow / Ossuary: tireless bone-ram (+20% cadence)
//   - Countermining: defenders within 16 paces earshot can counter-dig & cave in
//     an active mine gallery (40% / 55% collapse chance)
//   - Chateau Gaillard garderobe chute: unguarded rear flank on a fortress can
//     slip a postern bypass straight into the courtyard
//
// §3c Battle <-> March persistence:
//   - Persistent site.siegeScars across sieges (breaches/filled courses/saps)
//   - Mining victory strips an extra town wall stage
//   - wrightsSeason mends siegeScars seasonally
//   - lord.blastScarred memory after losing a siege to an Essence blast
//   - wrights.rivalFortChoice reads planar siting, ley, and blastScarred
//
// Master knob: setPlaneSiege(false) restores exact 12.48 behavior.
// ============================================================================

import { traitsFor, familyKey } from './data.js';

export const MARK = 'V1249_PLANE_SIEGE';

let ENABLED = true;
export function setPlaneSiege(v) { ENABLED = !!v; return ENABLED; }
export function planeSiegeOn() { return ENABLED; }

export const NODERAM_DEF = Object.freeze({
  id: 'noderam',
  name: 'a Node-Ram',
  glyph: '❖',
  hp: 185,
  rate: 13,
  planar: true,
  breachBonus: 1.45,
  color: '#94f2ff',
  desc: 'Ley-crystal Node-Ram forged for Nodes & Void sieges — resonates through phased and morphic walls.',
});

const NEUTRAL = Object.freeze({
  active: false,
  planeId: 'material',
  family: 'material',
  gravity: 'normal',
  time: 'normal',
  magic: 'normal',
  morphic: 'alterable',
  ley: 1,
  wallHpMult: 1,
  towerBonus: 0,
  heightWeight: 1,
  climbFatigue: 1,
  roofDef: 1,
  convictionHill: false,
  phasedWalls: false,
  phasePeriod: 20,
  phaseWindow: 6,
  noHug: false,
  hugMult: 1,
  breachKnitRate: 0,
  leyNexus: false,
  towerReloadMult: 1,
  leySitingBonus: 0,
  voidMoat: false,
  floatingFort: false,
  nodeRamAvail: false,
  emberUpdraft: false,
  bombardCookoff: 0,
  magmaMineFlood: false,
  rimeIceRamp: false,
  bureauTwoStamp: false,
  umbraInkCover: false,
  galeSails: false,
  marrowBoneRam: false,
  lines: Object.freeze([]),
});

/** Compute the full planar fort & siege profile for any planeId. Neutral on material or knob OFF. */
export function fortProfile(planeId) {
  if (!ENABLED || !planeId || planeId === 'material') return NEUTRAL;
  const fam = familyKey(planeId) || String(planeId);
  if (fam === 'material') return NEUTRAL;
  const tr = traitsFor(planeId);
  const gravity = (tr && tr.gravity && tr.gravity.id) || 'normal';
  const time = (tr && tr.time && tr.time.id) || 'normal';
  const magic = (tr && tr.magic && tr.magic.id) || 'normal';
  const morphic = (tr && tr.morphic && tr.morphic.id) || 'alterable';
  const ley = (tr && Number.isFinite(tr.ley)) ? tr.ley : 1;

  const lines = [];
  let wallHpMult = 1;
  let towerBonus = 0;
  let heightWeight = 1;
  let climbFatigue = 1;
  let roofDef = 1;
  let convictionHill = false;
  if (gravity === 'heavy') {
    wallHpMult = 1.30;
    towerBonus = -1;
    heightWeight = 1.60;
    climbFatigue = 1.35;
    lines.push('Heavy gravity: squat thick masonry (+30% wall HP, steeper uphill climbs).');
  } else if (gravity === 'light') {
    wallHpMult = 0.90;
    towerBonus = 1;
    heightWeight = 0.70;
    roofDef = 1.25;
    lines.push('Light gravity: tall soaring towers (+1) and roofed batteries.');
  } else if (gravity === 'subjective') {
    convictionHill = true;
    lines.push('Subjective gravity: Conviction Hill — higher morale grants downhill advantage.');
  }

  const phasedWalls = time === 'erratic';
  if (phasedWalls) {
    lines.push('Erratic time: 1-in-4 wall courses phase translucent every 20s.');
  }

  const noHug = morphic === 'static';
  const hugMult = noHug ? 0 : morphic === 'highly' ? 2.0 : 1.0;
  const breachKnitRate = morphic === 'highly' ? 1.0 : 0;
  if (noHug) lines.push('Static morphic: walls refuse to bend with the terrain.');
  if (morphic === 'highly') lines.push('Highly morphic: 2x terrain hug; unoccupied breaches knit at 1 HP/s.');

  const leyNexus = ley >= 4;
  const towerReloadMult = leyNexus ? 0.80 : 1.0;
  const leySitingBonus = leyNexus ? 18 : ley >= 3 ? 8 : 0;
  if (leyNexus) lines.push(`Ley ${ley} nexus: wall towers reload 20% faster.`);

  const voidMoat = fam === 'void';
  const floatingFort = fam === 'void' || fam === 'spume';
  const nodeRamAvail = fam === 'nodes' || fam === 'void';
  if (voidMoat) lines.push('Void abyss: the moat opens into nothingness — bridges are mandatory.');
  if (nodeRamAvail) lines.push('Node-Ram resonant siege engines may be fielded here.');

  const emberUpdraft = fam === 'fire' || fam === 'kiln';
  const bombardCookoff = emberUpdraft ? 0.12 : 0;
  const magmaMineFlood = emberUpdraft;
  if (emberUpdraft) lines.push('Ember/Kiln air: fire-pots ride updrafts (1.3x); bombards risk cook-off; mines risk magma flood.');

  const rimeIceRamp = fam === 'frost';
  if (rimeIceRamp) lines.push('Rime frost: ice ramps halve dry approach work (0.7x ramp fill).');

  const bureauTwoStamp = fam === 'bureau';
  if (bureauTwoStamp) lines.push('Brass Bureau: siege mines require two Form S-9 stamps.');

  const umbraInkCover = fam === 'shadow';
  if (umbraInkCover) lines.push('Umbra inkwater mist: enemy wall tower accuracy reduced 25%.');

  const galeSails = fam === 'gale' || fam === 'loess';
  if (galeSails) lines.push('Gale winds: siege towers hoist sails (1.5x push) and crows cast kites.');

  const marrowBoneRam = fam === 'marrow' || fam === 'ossuary';
  if (marrowBoneRam) lines.push('Marrow ossuary: tireless bone-rams strike 20% faster.');

  return {
    active: true,
    planeId,
    family: fam,
    gravity,
    time,
    magic,
    morphic,
    ley,
    wallHpMult,
    towerBonus,
    heightWeight,
    climbFatigue,
    roofDef,
    convictionHill,
    phasedWalls,
    phasePeriod: 20,
    phaseWindow: 6,
    noHug,
    hugMult,
    breachKnitRate,
    leyNexus,
    towerReloadMult,
    leySitingBonus,
    voidMoat,
    floatingFort,
    nodeRamAvail,
    emberUpdraft,
    bombardCookoff,
    magmaMineFlood,
    rimeIceRamp,
    bureauTwoStamp,
    umbraInkCover,
    galeSails,
    marrowBoneRam,
    lines,
  };
}

// ----------------------------------------------------------------------------
// §3a LIVE GEOMETRY & PHYSICS HELPERS (matches siege.js native S.segs & u.men!)
// ----------------------------------------------------------------------------

function segsOf(S) { return (S && (S.segs || S.segments)) || []; }
function segIsGate(seg) { return !!(seg && (seg.gate || seg.isGate)); }
function segHpMax(seg) { return (seg && (seg.hp0 || seg.hpMax)) || 100; }
function segMidX(seg) { return seg && seg.x0 != null && seg.x1 != null ? (seg.x0 + seg.x1) * 0.5 : (seg && seg.x) || 0; }
function uMen(u) { return u ? (u.men != null ? (u.men | 0) : (u.count | 0)) : 0; }
function uSetMen(u, v) { if (!u) return; const n = Math.max(0, v | 0); if (u.men != null) u.men = n; if (u.count != null) u.count = n; }
function uX(u) { return u.vx != null ? u.vx : (u.x != null ? u.x : (u.ax || 0)); }
function uZ(u) { return u.vz != null ? u.vz : (u.z != null ? u.z : (u.az || 0)); }

/** True when erratic-time wall segment `segIdx` is currently phased out (translucent & passable). */
export function isSegPhased(S, segIdx, t) {
  const P = S && S.planeProfile;
  if (!ENABLED || !P || !P.phasedWalls) return false;
  const list = segsOf(S);
  if (list[segIdx] && segIsGate(list[segIdx])) return false;
  const period = P.phasePeriod || 20;
  const win = P.phaseWindow || 6;
  const elapsed = Math.max(0, Number(t) || 0);
  const cycle = Math.floor(elapsed / period);
  const inCycle = elapsed - cycle * period;
  const activeMod = cycle % 4;
  return (segIdx % 4) === activeMod && inCycle >= 7 && inCycle < (7 + win);
}

/** Update `seg.phased` flags on all wall segments and emit a single callout when a phase shift begins. */
export function tickPhasedWalls(S, t, logFn) {
  const P = S && S.planeProfile;
  const list = segsOf(S);
  if (!ENABLED || !P || !P.phasedWalls || !list.length) return 0;
  let phasedCount = 0;
  for (let i = 0; i < list.length; i++) {
    const seg = list[i];
    const was = !!seg.phased;
    const now = !seg.breached && isSegPhased(S, i, t);
    seg.phased = now;
    if (now) phasedCount++;
    if (now && !was && !S._phaseLoggedCycle) {
      S._phaseLoggedCycle = Math.floor(t / (P.phasePeriod || 20)) + 1;
      if (logFn) logFn('Erratic time slips: every fourth wall course flickers translucent!');
    }
  }
  const cyc = Math.floor(t / (P.phasePeriod || 20)) + 1;
  if (phasedCount === 0 && S._phaseLoggedCycle === cyc) S._phaseLoggedCycle = 0;
  return phasedCount;
}

/** Highly morphic breach knitting: damaged/breached segments mend at 1 HP/s when unoccupied. */
export function tickMorphicKnitting(S, bf, dt, logFn) {
  const P = S && S.planeProfile;
  const list = segsOf(S);
  if (!ENABLED || !P || !(P.breachKnitRate > 0) || !list.length) return 0;
  const units = (bf && bf.units) || [];
  const wz = S.z != null ? S.z : (S.wallZ != null && typeof S.wallZ !== 'function' ? S.wallZ : 8);
  let knitted = 0;
  for (const seg of list) {
    if (!seg || segIsGate(seg)) continue;
    const hpMax = segHpMax(seg);
    if (seg.hp >= hpMax) continue;
    const sx = segMidX(seg);
    const occupied = units.some((u) => u && uMen(u) > 0 && Math.abs(uX(u) - sx) < 3.5 && Math.abs(uZ(u) - wz) < 4.0);
    if (occupied) continue;
    const wasBreached = !!seg.breached;
    seg.hp = Math.min(hpMax, seg.hp + P.breachKnitRate * dt);
    if (wasBreached && seg.hp >= hpMax * 0.25) {
      seg.breached = false;
      if (logFn) logFn('The morphic stone flows shut and knits the breach closed!');
    }
    knitted++;
  }
  return knitted;
}

/** Subjective gravity Conviction Hill: steady morale yields virtual elevation advantage. */
export function convictionElevation(unit, prof) {
  if (!ENABLED || !prof || !prof.convictionHill || !unit) return 0;
  const raw = Number.isFinite(unit.morale) ? unit.morale : 1;
  // Support both 0..1.5 battlefield morale scale and 0..100 test scale!
  const norm = raw <= 2.5 ? (raw - 0.65) * 3.0 : ((raw - 50) / 100) * 3.0;
  return Math.max(-2.0, Math.min(2.5, norm));
}

/** Heavy-gravity uphill climb multiplier for slopes / fieldcraft. */
export function climbWeight(prof) {
  if (!ENABLED || !prof) return 1;
  return prof.climbFatigue || 1;
}

/** Void-moat abyss harm for unbridged non-flying units trying to cross a Void moat. */
export function tickVoidMoat(S, bf, dt, logFn) {
  const P = S && S.planeProfile;
  if (!ENABLED || !P || !P.voidMoat || !S.moat || !bf || !bf.units) return 0;
  const s = S.s || 1;
  const wz = S.z != null ? Math.abs(S.z) : 8;
  const mz = S.moat.z != null ? S.moat.z : s * (wz - 4.2);
  const halfW = (S.moat.width || 3.2) * 0.5;
  const bridged = segsOf(S).some((g) => g && g.filled) || (S.moat.filled >= (S.moat.fillNeed || 100) * 0.9)
    || (S.engines || []).some((e) => e && e.id === 'bridge' && e.done);
  if (bridged) return 0;
  let harmed = 0;
  for (const u of bf.units) {
    const men = uMen(u);
    if (!u || men <= 0 || u.flying) continue;
    if (Math.abs(uZ(u) - mz) <= halfW && Math.abs(uX(u)) < (S.X || 26)) {
      u._voidTick = (u._voidTick || 0) + dt;
      if (u._voidTick >= 1.2) {
        u._voidTick = 0;
        const drop = Math.max(1, Math.ceil(men * 0.06));
        uSetMen(u, men - drop);
        harmed += drop;
        if (logFn && !S._voidWarned) {
          S._voidWarned = true;
          logFn('Void abyss moat! Unbridged troops plunge into the featureless gap!');
        }
      }
    }
  }
  return harmed;
}

// ----------------------------------------------------------------------------
// §3b COUNTERMINING & CHATEAU GAILLARD GARDEROBE CHUTE
// ----------------------------------------------------------------------------

/**
 * Defenders within earshot (<= 16 paces of an active mine gallery) may countermine.
 * Gate-7 safe: distracted defenders farther away than 16 paces never trigger it.
 */
export function tickCountermine(S, bf, dt, rand, logFn) {
  if (!ENABLED || !S || !bf || !Array.isArray(S.engines)) return null;
  const P = S.planeProfile || NEUTRAL;
  const defSide = S.defender || S.defSide || 'right';
  const defenders = (bf.units || []).filter((u) => u && uMen(u) > 0 && u.side === defSide);
  for (const eng of S.engines) {
    if (!eng || eng.id !== 'mine' || eng.done || eng.dead || eng.collapsed || eng.hp <= 0) continue;
    // Bureau 2-stamp mine check (additive to permit)
    if (P.bureauTwoStamp && (eng.stamps || 0) < 2) {
      eng._stampTimer = (eng._stampTimer || 0) + dt;
      if (eng._stampTimer >= 5.5) {
        eng._stampTimer = 0;
        eng.stamps = (eng.stamps || 0) + 1;
        if (logFn) logFn(`Brass Bureau clerk affixes Form S-9 stamp ${eng.stamps}/2 to the mine gallery.`);
      }
      continue;
    }
    // Ember/Kilns magma flood hazard on mines
    if (P.magmaMineFlood && !eng._magmaChecked && ((eng.work || 0) >= 6 || (eng.progress || 0) >= 0.45)) {
      eng._magmaChecked = true;
      if (rand() < 0.25) {
        eng.collapsed = true;
        eng.dead = true;
        eng.hp = 0;
        if (logFn) logFn('Magma bursts into the Ember mine gallery — sappers scramble clear!');
        return { kind: 'magma-flood', engine: eng };
      }
    }
    // Countermining only when living defenders stand within 12 paces earshot of the gallery!
    const nearDef = defenders.find((d) => Math.abs(uX(d) - (eng.x || 0)) <= 12);
    if (!nearDef) continue;
    eng._counterTimer = (eng._counterTimer || 0) + dt;
    if (eng._counterTimer >= 9.0 && !eng._counterRolled) {
      eng._counterRolled = true;
      const chance = (P.gravity === 'heavy' || P.marrowBoneRam) ? 0.55 : 0.40;
      if (rand() < chance) {
        eng.collapsed = true;
        eng.dead = true;
        eng.hp = 0;
        if (logFn) logFn('Countermine! Defenders broke into the sapper gallery and caved it in!');
        return { kind: 'countermine', engine: eng };
      } else if (logFn) {
        logFn('Defenders counter-dug beside the mine gallery, but missed the timber shoring.');
      }
    }
  }
  return null;
}

/**
 * Chateau Gaillard garderobe chute pivot: on a stone fortress, an unguarded
 * rear flank allows an infiltrating attacker company to force the garderobe
 * chute and open a postern bypass straight into the courtyard.
 */
export function tickGarderobePivot(S, bf, dt, logFn) {
  if (!ENABLED || !S || !bf || S.garderobeOpen) return false;
  const wid = (S.walls && S.walls.id) || S.wallId;
  if (wid !== 'fortress') return false;
  const atkSide = S.attacker || S.atkSide || 'left';
  const defSide = S.defender || S.defSide || 'right';
  const X = S.X || 24;
  const wz = S.z != null ? S.z : 8;
  const units = bf.units || [];
  // Real Chateau Gaillard garderobe infiltration requires humanoid foot flankers
  // slipping up the unbarred chute mid-siege while the garrison is tied up in combat (or explicit opt-in).
  if (!S.garderobeEnabled && !((S.time || 0) >= 35 && units.some((d) => d && uMen(d) > 0 && d.side === defSide && d.inCombat))) {
    return false;
  }
  const flanker = units.find((u) => u && uMen(u) > 0 && u.side === atkSide
    && !u.species && !u.mounted && !(u.fig && u.fig.mount)
    && Math.abs(uX(u)) > X * 0.62 && Math.abs(uZ(u) - wz) < 6.0);
  if (!flanker) return false;
  const guarded = units.some((d) => d && uMen(d) > 0 && d.side === defSide
    && Math.abs(uX(d) - uX(flanker)) < 10);
  if (guarded) return false;
  S._garderobeT = (S._garderobeT || 0) + dt;
  if (S._garderobeT >= 16.0) {
    S.garderobeOpen = true;
    S.garderobeX = uX(flanker);
    const list = segsOf(S);
    if (list.length) {
      const idx = uX(flanker) < 0 ? 0 : list.length - 1;
      list[idx].breached = true;
      list[idx].hp = 0;
      list[idx].garderobe = true;
    }
    if (logFn) logFn('Chateau Gaillard! Flankers climbed an unbarred garderobe chute and unbolted the postern!');
    return true;
  }
  return false;
}

// ----------------------------------------------------------------------------
// §3c BATTLE <-> MARCH PERSISTENCE (siegeScars, blastScarred, planar siting)
// ----------------------------------------------------------------------------

/** Capture persistent Battle -> March siege scars onto a town/fort site. */
export function recordSiegeScars(site, S, outcome, opts = {}) {
  if (!ENABLED || !site || !S) return null;
  const list = segsOf(S);
  const breachedSegs = [];
  let hpSum = 0, hpMaxSum = 0;
  for (let i = 0; i < list.length; i++) {
    const seg = list[i];
    if (!seg) continue;
    hpSum += Math.max(0, seg.hp || 0);
    hpMaxSum += Math.max(1, segHpMax(seg));
    if (seg.breached || (seg.hp || 0) <= 0) breachedSegs.push(i);
  }
  const mined = !!(S.engines && S.engines.some((e) => e && e.id === 'mine' && e.done && !e.collapsed && !e.dead));
  const filledDitch = !!(list.some((g) => g && g.filled) || (S.moat && S.moat.filled > 0));
  const wallDamageFrac = hpMaxSum > 0 ? Math.max(0, Math.min(1, 1 - hpSum / hpMaxSum)) : 0;

  // Mining victory strips an extra town wall stage!
  let extraStageLost = false;
  if (outcome === 'taken' && mined && (site.wallStage | 0) > 0) {
    site.wallStage = Math.max(0, (site.wallStage | 0) - 1);
    extraStageLost = true;
  }

  if (breachedSegs.length || mined || filledDitch || wallDamageFrac > 0.08) {
    site.siegeScars = {
      breachedSegs,
      mined,
      filledDitch,
      wallDamageFrac: Math.round(wallDamageFrac * 100) / 100,
      recordedAt: opts.turn | 0,
      seasonsLeft: Math.max(1, Math.min(4, breachedSegs.length + (mined ? 1 : 0))),
    };
  }
  return { scars: site.siegeScars || null, extraStageLost };
}

/** Apply existing persistent site.siegeScars when a previously battered site is besieged again. */
export function applySiegeScarsToSiege(S, scars) {
  if (!ENABLED || !S || !scars) return 0;
  const list = segsOf(S);
  let applied = 0;
  if (Array.isArray(scars.breachedSegs) && list.length) {
    for (const idx of scars.breachedSegs) {
      const seg = list[idx];
      if (!seg) continue;
      seg.hp = 0;
      seg.breached = true;
      seg.scarred = true;
      applied++;
    }
  }
  if (scars.wallDamageFrac > 0.1 && list.length) {
    for (const seg of list) {
      if (!seg || seg.breached) continue;
      seg.hp = Math.max(10, Math.round(seg.hp * (1 - scars.wallDamageFrac * 0.5)));
    }
  }
  if (scars.filledDitch) {
    if (list.length) list[0].filled = true;
    if (S.moat && S.moat.fillNeed) S.moat.filled = Math.max(S.moat.filled || 0, Math.round(S.moat.fillNeed * 0.45));
  }
  return applied;
}

/** Seasonal wrights maintenance: mend 1 breached scar per season until repaired. */
export function mendSiegeScarsSeason(site) {
  if (!ENABLED || !site || !site.siegeScars) return false;
  const sc = site.siegeScars;
  if (Array.isArray(sc.breachedSegs) && sc.breachedSegs.length) {
    sc.breachedSegs.shift();
  }
  sc.wallDamageFrac = Math.max(0, Math.round(((sc.wallDamageFrac || 0) - 0.35) * 100) / 100);
  sc.seasonsLeft = Math.max(0, ((sc.seasonsLeft | 0) || 1) - 1);
  if (sc.seasonsLeft <= 0 && (!sc.breachedSegs || sc.breachedSegs.length === 0) && sc.wallDamageFrac <= 0.05) {
    delete site.siegeScars;
  }
  return true;
}

/** Record permanent blast-scar memory on a Great Game lord after an Essence blast siege loss. */
export function recordBlastScar(lord, opts = {}) {
  if (!ENABLED || !lord) return false;
  lord.blastScarred = true;
  lord.blastScarNote = opts.place ? `walls broken by Essence blast at ${opts.place}` : 'walls broken by Essence blast';
  return true;
}

/**
 * Planar siting score modifier for wrights.rivalFortChoice.
 * Returns 0 on flat material / no-geo test boards so wrights.selfCheck() stays exact!
 */
export function planarSitingScore(rm, x, y, planeId, lord) {
  if (!ENABLED || !rm) return 0;
  const P = fortProfile(planeId);
  if (!P.active && !(lord && lord.blastScarred)) return 0;
  let bonus = 0;
  const h = (rm.geo && rm.geo.elev && rm.geo.elev[y]) ? (rm.geo.elev[y][x] || 0) : 0;
  if (h > 0) bonus += Math.round(h * (P.heightWeight - 1) * 12);
  // Ley nexus siting preference (deterministic ley pocket check on map grid)
  if (P.leyNexus && (((x * 7 + y * 13) & 7) === 0)) bonus += P.leySitingBonus;
  // Blast-scarred lords prefer high rocky ground or thick inner siting
  if (lord && lord.blastScarred && h >= 0.4) bonus += 10;
  return bonus;
}

// ----------------------------------------------------------------------------
// SELF-CHECK
// ----------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  // 1. Material must be neutral
  const mat = fortProfile('material');
  if (mat.active || mat.wallHpMult !== 1 || mat.phasedWalls) problems.push('material should be neutral');
  // 2. Heavy gravity (frost/caverns)
  const fr = fortProfile('frost');
  if (fr.wallHpMult <= 1.2 || !fr.noHug || !fr.rimeIceRamp) problems.push('frost profile mismatch');
  // 3. Erratic time (shadow) + Umbra ink cover + Conviction Hill
  const sh = fortProfile('shadow');
  if (!sh.phasedWalls || !sh.convictionHill || !sh.umbraInkCover) problems.push('shadow profile mismatch');
  // 4. Void + Nodes -> Node-Ram & Void moat & Ley 4-5
  const vd = fortProfile('void_hush');
  if (!vd.voidMoat || !vd.nodeRamAvail || !vd.leyNexus || vd.towerReloadMult >= 1) problems.push('void_hush profile mismatch');
  // 5. Erratic phasing toggles cleanly across 20s cycle
  const mockS = { planeProfile: sh, segments: Array.from({ length: 8 }, (_, i) => ({ x: i * 4 - 14, hp: 100, hpMax: 100, isGate: i === 4 })) };
  if (isSegPhased(mockS, 0, 2) !== false) problems.push('seg 0 should not phase at t=2');
  if (isSegPhased(mockS, 0, 10) !== true) problems.push('seg 0 should phase at t=10');
  if (isSegPhased(mockS, 4, 10) !== false) problems.push('gate must never phase');
  // 6. Battle -> March scars round-trip & mend
  const site = { name: 'Stoneford', wallStage: 2 };
  mockS.segments[1].hp = 0; mockS.segments[1].breached = true;
  mockS.engines = [{ id: 'mine', done: true, collapsed: false }];
  const rec = recordSiegeScars(site, mockS, 'taken', { turn: 12 });
  if (!rec.extraStageLost || site.wallStage !== 1 || !site.siegeScars) problems.push('mining scar/stage loss failed');
  mendSiegeScarsSeason(site);
  mendSiegeScarsSeason(site);
  if (site.siegeScars) problems.push('siege scars did not finish mending');
  // 7. Knob OFF restores neutral
  setPlaneSiege(false);
  if (fortProfile('void_hush').active) problems.push('knob OFF should be neutral');
  setPlaneSiege(true);

  return { ok: problems.length === 0, problems };
}
