// ============================================================================
// POLYBRAG — Substantive gameplay mechanics for all 66 Polyasset splash items
//
// Every polyasset brag item on the left side of the splash screens (22 Cartulary
// archival documents, 22 Cadastre land register sheets, and 22 Practicum school
// of arms drills) carries an active, substantive mechanic in the live game.
//
// This module exposes the unified registry, effect calculators, game state hooks,
// and invariant self-checks ensuring zero omissions across all 66 items.
// ============================================================================

import { CARTULARY, cartularyMechanic, allCartularyMechanics } from './cartulary.js';
import { CADASTRE, cadastreMechanic, allCadastreMechanics } from './cadastre.js';
import { PRACTICUM, practicumMechanic, allPracticumMechanics } from './practicum.js';

// Prime number helper for Cartulary lattice mechanic
function isPrime(n) {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 1. CARTULARY ARCHIVAL MECHANICS (22 items)
// ---------------------------------------------------------------------------

export const CARTULARY_EFFECTS = {
  // 1. The Register (.ndc rank-4 cube) -> Archival Endowment on plane descent
  register: {
    endowment(depth, swornCount = 0) {
      return Math.max(10, (depth | 0) * (5 + (swornCount | 0) * 3));
    },
  },
  // 2. The Great Game (.ndc OLAP cube) -> Customs Reconnaissance
  greatgame: {
    tributeMultiplier: 1.10,
    audienceFavorBonus: 1,
  },
  // 3. A Grant of Arms (.dxf vector plate) -> Heraldic Insignia
  arms: {
    cavalierACBonus: 1,
    followerAttackBonus: 1,
  },
  // 4. The March Survey (.plt pen plotter) -> Trajectory Optimization
  survey: {
    roughTerrainReduction: 1,
  },
  // 5. The Chronicle (.plt space-filling curve) -> Saga Spine Resonance
  chronicle: {
    healRatio: 0.10,
  },
  // 6. The Moongate Table (.dxf Hopf fibration) -> Linked Fibre Navigation
  moongate: {
    hazardImmunityTurns: 12,
  },
  // 7. The Unmaking (.dxf attractor) -> Attractor Defiance Field
  unmaking: {
    repulsionDistanceLeagues: 1,
    triggerProximityLeagues: 3,
  },
  // 8. A Leyrift (.doi quaternion slice) -> Quaternion Slip
  leyrift: {
    torqueDamage: 0,
    momentumBonus: 2,
  },
  // 9. The Seal (.ndc critical line) -> Critical Line Anchor
  seal: {
    wrathReductionRatio: 0.15,
  },
  // 10. The Nine Points (.dxf hyperbolic) -> Hyperbolic Saddle Rigging
  ninepoints: {
    maxSpeedCapBonus: 1,
  },
  // 11. The Lattice (.doi Ulam spiral) -> Prime Diagonal Strike
  lattice: {
    isCritical(turnStep) { return isPrime(turnStep | 0); },
    criticalMultiplier: 1.20,
  },
  // 12. The Arcana Triangle (.doi bifurcation) -> Tri-Elemental Harmonic
  arcana: {
    harmonicHealHP: 5,
  },
  // 13. The Nine Planes (.doi harmonic mode) -> Resonant Shell Attunement
  planes: {
    planeDescentEssence: 25,
    elementalResistRatio: 0.10,
  },
  // 14. The Weave (.doi attractor) -> Aetheric Weave Absorption
  weave: {
    stepInterval: 8,
    essenceGained: 1,
  },
  // 15. The Feed Tables (.doi golden angle) -> Golden Angle Feed Packing
  fodder: {
    staminaMultiplier: 1.50,
    enthusiasmTurnsBonus: 2,
  },
  // 16. Ars Goetica (.ndc time x frequency) -> Harmonic Litany of 72
  goetica: {
    bossMinionMoraleDebuff: -2,
  },
  // 17. The Mount Roster (.tld tile ledger) -> Stable Paperwork Discount
  roster: {
    feeDiscountRatio: 0.25,
  },
  // 18. A Requisition (.pcx punched card) -> Brass Bureau Requisition
  requisition: {
    freeEmergencyPack: true,
  },
  // 19. The Almanac (.mac 1-bit plate) -> 1-Bit Ephemeris Farsight
  almanac: {
    hollowWallDetectDistance: 3,
  },
  // 20. The Bestiary (.doi glyph sheet) -> Recall Anatomy Sheet
  bestiary: {
    revealsVulnerabilities: true,
  },
  // 21. A Warden, In Plan (.map brush geometry) -> Structural Flaw Analysis
  'warden-hull': {
    armorPierceBonusRatio: 0.25,
  },
  // 22. Warden Plating (.wal indexed texture) -> Plating Reduction Study
  'warden-skin': {
    flatDamageReduction: 3,
  },
};

// ---------------------------------------------------------------------------
// 2. CADASTRE LAND REGISTER MECHANICS (22 items)
// ---------------------------------------------------------------------------

export const CADASTRE_EFFECTS = {
  // 1. Bramble (.tld grid rule) -> Verdure Grid Passability
  'lith-bramble': {
    briarEntangleImmune: true,
  },
  // 2. Ice Plug (.scr Bayer ramp) -> Rime Traction Ramp
  'lith-ice': {
    turnPreservationRatio: 0.75,
  },
  // 3. Slag (.doi cooled flow) -> Basalt Slag Insulation
  'lith-slag': {
    magmaHeatImmune: true,
  },
  // 4. Brass Lattice (.qoi moire) -> Aetheric Moire Damping
  'lith-brass': {
    lightningDamageReduction: 0.50,
  },
  // 5. Void-Knot (.doi sparse field) -> Umbral Void Nullification
  'lith-void': {
    voidFallImmune: true,
  },
  // 6. The Steppe, in Relief (.stl mesh) -> Steppe Elevation Survey
  'relief-steppe': {
    openVisionBonus: 2,
    archeryRangeBonus: 1,
  },
  // 7. The Caverns, in Relief (.stl mesh) -> Cavern Acoustic Mapping
  'relief-caverns': {
    acousticListenRange: 8,
  },
  // 8. A Cadastral Sheet (.dxf title block) -> Surveyed Demesne Deed
  'cadastral-sheet': {
    demesneYieldBonusRatio: 0.20,
  },
  // 9. A Boundary Run (.plt pen survey) -> Perambulated Frontier Bounds
  'boundary-run': {
    frontierDefenseBonus: 15,
  },
  // 10. The March, in Geometry (.dxf hyperbolic) -> Hyperbolic Road Shortening
  'march-geometry': {
    pavedRoadTravelCost: 0.5,
  },
  // 11. The Twenty-Seven (.ndc rank-4) -> Pan-Planar Hegemony
  twentyseven: {
    multiFamilyPrestigeMult: 1.25,
  },
  // 12. The Tithe Roll (.ndc cube) -> Tithe Matrix Yield
  tithe: {
    activeMatrixYield: true,
  },
  // 13. The Weather Book (.ndc time x band) -> Atmospheric Forecast & Ward
  weather: {
    negatesWeatherTravelPenalty: true,
  },
  // 14. The Water Table (.ndc critical line) -> Hydrological Subsurface Survey
  watertable: {
    safeRiverFording: true,
  },
  // 15. A Sealed Vault, in Plan (.map brush) -> Vault Architectural Blueprint
  'vault-plan': {
    guaranteedGrandRelic: true,
  },
  // 16. A Node Shrine (.mdl alias mesh) -> Node Shrine Communion
  'node-shrine': {
    fullEssenceRestore: true,
    swiftnessTurns: 50,
  },
  // 17. Verdant Surfacing (.wal indexed) -> Lush Pasture Grazing
  'surface-verdant': {
    grassGrazingVitalityPerTurn: 1,
  },
  // 18. The First Survey (.mac 1-bit) -> Antiquarian Demesne Rights
  'first-survey': {
    legalPrecedentBonus: 2,
  },
  // 19. A Parcel Card (.pcx punched) -> Punched Parcel Registry
  'parcel-card': {
    remoteGarrisonStabilityDecayImmune: true,
  },
  // 20. The Terrain Ledger (.tld tile ledger) -> Lithological Durability
  'terrain-ledger': {
    tackWearReductionRatio: 0.50,
  },
  // 21. The Shells (.doi harmonic) -> Harmonic Shell Shielding
  shells: {
    descentShieldHP: 15,
  },
  // 22. The Gate Network (.dxf linked fibres) -> Interconnected Moongate Route
  'gate-network': {
    scatterEliminated: true,
  },
};

// ---------------------------------------------------------------------------
// 3. PRACTICUM DRILLS & SCHOOL OF ARMS MECHANICS (22 items)
// ---------------------------------------------------------------------------

export const PRACTICUM_EFFECTS = {
  // 1. Cinder Burst (.dxf drill diagram) -> Cinder Burst Drill
  'charge-blast': {
    blastRadiusBonus: 1,
    fireDamageBonus: 4,
  },
  // 2. Frost Nova (.plt pen ring) -> Frost Nova Drill
  nova: {
    radiusFormula: (speed) => 3 + Math.floor(Math.max(0, speed | 0) / 2),
    guaranteedFreeze: true,
  },
  // 3. Chain Bolt (.dxf geodesics) -> Chain Bolt Geodesic
  lance: {
    extraArcs: 3,
    armorPiercing: true,
  },
  // 4. Verdant Snare (.plt space-filling) -> Verdant Snare Spacing
  wake: {
    durationBonusTurns: 3,
    hpDrainPerTurn: 2,
  },
  // 5. Umbral Cleave (.dxf linked fibres) -> Umbral Cleave Flank Sweep
  cleave: {
    slashDamageBonus: 3,
    shadowWakeTurns: 2,
  },
  // 6. Sundering Charge (.dxf attractor) -> Sundering Attractor Shockwave
  sunder: {
    shatterWalls: true,
    stunTurns: 2,
  },
  // 7. The Unissued Case (.ndc rank-4) -> The Unissued Case Syllabus
  withheld: {
    strictureEssenceMultiplier: 1.50,
  },
  // 8. Sunspear (.doi boundary set) -> Solar Spear Focus
  sunspear: {
    maxSpeedBeamDamage: 15,
    beamLength: 5,
  },
  // 9. Rimewall (.doi standing mode) -> Glacial Rampart Stance
  rimewall: {
    barrierAbsorbsBlows: 1,
  },
  // 10. Nightstep (.doi attractor) -> Shadow Jaunt Contingency
  nightstep: {
    jauntThresholdPercent: 0.10,
    escapeDistance: 3,
  },
  // 11. Quickening (.doi golden packing) -> Verdant Metabolism
  quickening: {
    regenRateMultiplier: 2.0,
  },
  // 12. Pyre Seed (.doi prime diagonals) -> Immolation Embers
  pyreseed: {
    trampleSeedDamage: 8,
  },
  // 13. The Arcana Matchup (.ndc cube) -> Tactical Triad Mastery
  matchup: {
    superiorityDamageMultiplier: 1.35,
  },
  // 14. Damage Falloff (.ndc time x distance) -> Ballistic Conservation
  falloff: {
    zeroFalloff: true,
  },
  // 15. The Momentum Ladder (.doi bifurcation) -> Exponential Velocity Multiplier
  momentum: {
    impactMultiplierPerSpeedAbove3: 0.15,
  },
  // 16. The Graze (.ndc critical line) -> Close-Shave Mastery
  graze: {
    bonusScore: 3,
    instantSpeedBonus: 1,
  },
  // 17. Trample (.mdl alias mesh) -> Heavy Steed Overrun
  trample: {
    knocksProne: true,
    cancelsCounterattackTurns: 1,
  },
  // 18. The Stagger (.md2 keyframe) -> Boss Stagger Window
  'warden-stagger': {
    speedThreshold: 4,
    staggerTurns: 3,
  },
  // 19. Cinder, in Flight (.spr sprite) -> Flaming Wake Trail
  'vfx-cinder': {
    trailBurnDamage: 3,
    trailDurationTurns: 4,
  },
  // 20. Rime, on Contact (.wal indexed) -> Deep Frost Chill
  'vfx-rime': {
    chillMovementSlowRatio: 0.50,
    chillDurationTurns: 5,
  },
  // 21. Spread (.tld tile ledger) -> Field Propagation Surge
  spread: {
    surgeRadiusTiles: 1,
    surgeTurns: 3,
  },
  // 22. The Threat Map (.qoi site cells) -> Voronoi Threat Radar
  threat: {
    dodgeACBonus: 2,
  },
};

// ---------------------------------------------------------------------------
// 4. UNIFIED CONCRETE API HELPERS
// ---------------------------------------------------------------------------

export function getPolybragManifest() {
  return {
    cartulary: allCartularyMechanics(),
    cadastre: allCadastreMechanics(),
    practicum: allPracticumMechanics(),
  };
}

export function totalPolybragCount() {
  return CARTULARY.length + CADASTRE.length + PRACTICUM.length;
}

// Calculations callable from game.js and systems:

export function calcArchivalEndowment(depth, swornCount) {
  return CARTULARY_EFFECTS.register.endowment(depth, swornCount);
}

export function calcRoughTerrainCost(baseCost) {
  return Math.max(1, (baseCost | 0) - CARTULARY_EFFECTS.survey.roughTerrainReduction);
}

export function calcChronicleHeal(maxHp) {
  return Math.max(1, Math.round((maxHp || 20) * CARTULARY_EFFECTS.chronicle.healRatio));
}

export function calcWardenWrathTaken(rawDamage) {
  const reduced = rawDamage * (1 - CARTULARY_EFFECTS.seal.wrathReductionRatio);
  return Math.max(1, Math.round(reduced) - CARTULARY_EFFECTS['warden-skin'].flatDamageReduction);
}

export function isLatticePrimeStep(turnStep) {
  return CARTULARY_EFFECTS.lattice.isCritical(turnStep);
}

export function calcLatticeDamage(dmg, turnStep) {
  if (isLatticePrimeStep(turnStep)) {
    return Math.round(dmg * CARTULARY_EFFECTS.lattice.criticalMultiplier);
  }
  return dmg;
}

export function calcMountMaxSpeed(baseMax) {
  return (baseMax | 0) + CARTULARY_EFFECTS.ninepoints.maxSpeedCapBonus;
}

export function calcFeedStamina(baseStamina) {
  return Math.round(baseStamina * CARTULARY_EFFECTS.fodder.staminaMultiplier);
}

export function calcTradeCost(baseCost) {
  return Math.round(baseCost * (1 - CARTULARY_EFFECTS.roster.feeDiscountRatio));
}

export function calcWardenHullDamage(baseDmg) {
  return Math.round(baseDmg * (1 + CARTULARY_EFFECTS['warden-hull'].armorPierceBonusRatio));
}

export function calcDemesneYield(baseYield) {
  return Math.round(baseYield * (1 + CADASTRE_EFFECTS['cadastral-sheet'].demesneYieldBonusRatio));
}

export function calcFrontierDefense(baseDefense) {
  return baseDefense + CADASTRE_EFFECTS['boundary-run'].frontierDefenseBonus;
}

export function calcRoadTravelCost(baseRoadCost = 1) {
  return Math.min(baseRoadCost, CADASTRE_EFFECTS['march-geometry'].pavedRoadTravelCost);
}

export function calcIceTurnSpeed(currentSpeed) {
  return Math.max(1, Math.floor(currentSpeed * CADASTRE_EFFECTS['lith-ice'].turnPreservationRatio));
}

export function calcLightningDamage(rawDmg) {
  return Math.max(1, Math.round(rawDmg * (1 - CADASTRE_EFFECTS['lith-brass'].lightningDamageReduction)));
}

export function calcTackWear(rawWear) {
  return Math.max(1, Math.round(rawWear * (1 - CADASTRE_EFFECTS['terrain-ledger'].tackWearReductionRatio)));
}

export function calcFrostNovaRadius(speed) {
  return PRACTICUM_EFFECTS.nova.radiusFormula(speed);
}

export function calcMomentumImpactDamage(baseDmg, speed) {
  if (speed > 3) {
    const mult = 1 + (speed - 3) * PRACTICUM_EFFECTS.momentum.impactMultiplierPerSpeedAbove3;
    return Math.round(baseDmg * mult);
  }
  return baseDmg;
}

export function checkNightstepSurvival(currentHp, maxHp) {
  return currentHp <= Math.ceil(maxHp * PRACTICUM_EFFECTS.nightstep.jauntThresholdPercent);
}

export function checkWardenStagger(speed) {
  return speed >= PRACTICUM_EFFECTS['warden-stagger'].speedThreshold;
}

// --- Cartulary Helper Functions ---
export function calcAudienceFavor(baseFavor = 0) {
  return (baseFavor | 0) + CARTULARY_EFFECTS.greatgame.audienceFavorBonus;
}
export function calcCavalierACBonus() {
  return CARTULARY_EFFECTS.arms.cavalierACBonus;
}
export function calcFollowerAttackBonus() {
  return CARTULARY_EFFECTS.arms.followerAttackBonus;
}
export function calcMoongateHazardImmunity() {
  return CARTULARY_EFFECTS.moongate.hazardImmunityTurns;
}
export function checkUnmakingRepulsion(distLeagues) {
  return (distLeagues | 0) <= CARTULARY_EFFECTS.unmaking.triggerProximityLeagues
    ? CARTULARY_EFFECTS.unmaking.repulsionDistanceLeagues : 0;
}
export function calcLeyriftTorqueDamage() {
  return CARTULARY_EFFECTS.leyrift.torqueDamage;
}
export function calcLeyriftMomentumBonus() {
  return CARTULARY_EFFECTS.leyrift.momentumBonus;
}
export function calcArcanaHarmonicHeal(isWeak = false) {
  return isWeak ? CARTULARY_EFFECTS.arcana.harmonicHealHP : 0;
}
export function checkWeaveEssenceStep(step) {
  return ((step | 0) % CARTULARY_EFFECTS.weave.stepInterval) === 0 ? CARTULARY_EFFECTS.weave.essenceGained : 0;
}
export function calcGoeticaBossMinionMorale(baseMorale = 0) {
  return Math.max(0, (baseMorale | 0) + CARTULARY_EFFECTS.goetica.bossMinionMoraleDebuff);
}
export function checkBureauRequisition(setting, realm) {
  return setting === 'deep' || realm === 'bureau' ? CARTULARY_EFFECTS.requisition.freeEmergencyPack : false;
}
export function calcAlmanacSecretWallDetectRange() {
  return CARTULARY_EFFECTS.almanac.hollowWallDetectDistance;
}
export function calcRecallAnatomyActive() {
  return CARTULARY_EFFECTS.bestiary.revealsVulnerabilities;
}

// --- Cadastre Helper Functions ---
export function calcBriarEntangleImmune() {
  return CADASTRE_EFFECTS['lith-bramble'].briarEntangleImmune;
}
export function calcMagmaHeatImmune() {
  return CADASTRE_EFFECTS['lith-slag'].magmaHeatImmune;
}
export function calcVoidFallImmune() {
  return CADASTRE_EFFECTS['lith-void'].voidFallImmune;
}
export function calcSteppeVisionBonus(terrain) {
  return (terrain === 'steppe' || terrain === 'plain' || terrain === 'open') ? CADASTRE_EFFECTS['relief-steppe'].openVisionBonus : 0;
}
export function calcCavernAcousticListenRange(isCave = false) {
  return isCave ? CADASTRE_EFFECTS['relief-caverns'].acousticListenRange : 0;
}
export function calcMultiFamilyPrestigeMultiplier(familyCount = 1) {
  return (familyCount | 0) >= 2 ? CADASTRE_EFFECTS.twentyseven.multiFamilyPrestigeMult : 1.0;
}
export function calcWeatherMovePenaltyNegated() {
  return CADASTRE_EFFECTS.weather.negatesWeatherTravelPenalty;
}
export function calcSafeRiverFording() {
  return CADASTRE_EFFECTS.watertable.safeRiverFording;
}
export function calcNodeShrineCommunion() {
  return {
    fullEssence: CADASTRE_EFFECTS['node-shrine'].fullEssenceRestore,
    swiftness: CADASTRE_EFFECTS['node-shrine'].swiftnessTurns,
  };
}
export function calcGrassGrazingVitality(terrain) {
  return (terrain === 'grass' || terrain === 'pasture' || terrain === 'verdant') ? CADASTRE_EFFECTS['surface-verdant'].grassGrazingVitalityPerTurn : 0;
}
export function calcFirstSurveyLegalPrecedent() {
  return CADASTRE_EFFECTS['first-survey'].legalPrecedentBonus;
}
export function calcGarrisonDecayImmune() {
  return CADASTRE_EFFECTS['parcel-card'].remoteGarrisonStabilityDecayImmune;
}
export function calcMoongateScatterEliminated() {
  return CADASTRE_EFFECTS['gate-network'].scatterEliminated;
}

// --- Practicum Helper Functions ---
export function calcChargeBlastRadiusBonus() {
  return PRACTICUM_EFFECTS['charge-blast'].blastRadiusBonus;
}
export function calcChargeBlastDamageBonus() {
  return PRACTICUM_EFFECTS['charge-blast'].fireDamageBonus;
}
export function calcChainBoltExtraArcs() {
  return PRACTICUM_EFFECTS.lance.extraArcs;
}
export function calcVerdantSnareDurationBonus() {
  return PRACTICUM_EFFECTS.wake.durationBonusTurns;
}
export function calcUmbralCleaveBonus() {
  return {
    damage: PRACTICUM_EFFECTS.cleave.slashDamageBonus,
    shadowWakeTurns: PRACTICUM_EFFECTS.cleave.shadowWakeTurns,
  };
}
export function calcSunderingChargeBonus() {
  return {
    shatterWalls: PRACTICUM_EFFECTS.sunder.shatterWalls,
    stunTurns: PRACTICUM_EFFECTS.sunder.stunTurns,
  };
}
export function calcWithheldStrictureBonus(baseEssence = 0) {
  return Math.round((baseEssence | 0) * PRACTICUM_EFFECTS.withheld.strictureEssenceMultiplier);
}
export function calcSolarSpearBonus() {
  return {
    damage: PRACTICUM_EFFECTS.sunspear.maxSpeedBeamDamage,
    length: PRACTICUM_EFFECTS.sunspear.beamLength,
  };
}
export function calcRimewallAbsorbBlow() {
  return PRACTICUM_EFFECTS.rimewall.barrierAbsorbsBlows;
}
export function calcVerdantRegenMultiplier(terrain) {
  return (terrain === 'verdant' || terrain === 'forest' || terrain === 'snarl') ? PRACTICUM_EFFECTS.quickening.regenRateMultiplier : 1.0;
}
export function calcPyreseedTrampleDamage() {
  return PRACTICUM_EFFECTS.pyreseed.trampleSeedDamage;
}
export function calcMatchupDamageMultiplier(hasAdvantage = false) {
  return hasAdvantage ? PRACTICUM_EFFECTS.matchup.superiorityDamageMultiplier : 1.0;
}
export function calcBallisticZeroFalloff() {
  return PRACTICUM_EFFECTS.falloff.zeroFalloff;
}
export function calcGrazeBonusScore() {
  return PRACTICUM_EFFECTS.graze.bonusScore;
}
export function calcGrazeMomentumBonus() {
  return PRACTICUM_EFFECTS.graze.instantSpeedBonus;
}
export function calcTrampleKnockProne() {
  return PRACTICUM_EFFECTS.trample.knocksProne;
}
export function calcVfxCinderTrailDamage() {
  return PRACTICUM_EFFECTS['vfx-cinder'].trailBurnDamage;
}
export function calcVfxRimeChillSlow() {
  return PRACTICUM_EFFECTS['vfx-rime'].chillMovementSlowRatio;
}
export function calcSpreadSurgeRadius() {
  return PRACTICUM_EFFECTS.spread.surgeRadiusTiles;
}
export function calcVoronoiThreatDodgeAC() {
  return PRACTICUM_EFFECTS.threat.dodgeACBonus;
}

// ---------------------------------------------------------------------------
// 5. INVARIANT SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  // §1. Exact Counts: 22 in each category, total 66
  if (CARTULARY.length !== 22) problems.push(`CARTULARY count mismatch: expected 22, got ${CARTULARY.length}`);
  if (CADASTRE.length !== 22) problems.push(`CADASTRE count mismatch: expected 22, got ${CADASTRE.length}`);
  if (PRACTICUM.length !== 22) problems.push(`PRACTICUM count mismatch: expected 22, got ${PRACTICUM.length}`);
  if (totalPolybragCount() !== 66) problems.push(`totalPolybragCount mismatch: expected 66, got ${totalPolybragCount()}`);

  // §2. Zero omissions in Cartulary mechanics
  for (const doc of CARTULARY) {
    if (!doc.mechanic || !doc.mechanic.key || !doc.mechanic.title || !doc.mechanic.desc) {
      problems.push(`Cartulary doc '${doc.id}' missing valid mechanic descriptor`);
    }
    if (!CARTULARY_EFFECTS[doc.id]) {
      problems.push(`CARTULARY_EFFECTS missing entry for doc '${doc.id}'`);
    }
  }

  // §3. Zero omissions in Cadastre mechanics
  for (const s of CADASTRE) {
    if (!s.mechanic || !s.mechanic.key || !s.mechanic.title || !s.mechanic.desc) {
      problems.push(`Cadastre sheet '${s.id}' missing valid mechanic descriptor`);
    }
    if (!CADASTRE_EFFECTS[s.id]) {
      problems.push(`CADASTRE_EFFECTS missing entry for sheet '${s.id}'`);
    }
  }

  // §4. Zero omissions in Practicum mechanics
  for (const p of PRACTICUM) {
    if (!p.mechanic || !p.mechanic.key || !p.mechanic.title || !p.mechanic.desc) {
      problems.push(`Practicum drill '${p.id}' missing valid mechanic descriptor`);
    }
    if (!PRACTICUM_EFFECTS[p.id]) {
      problems.push(`PRACTICUM_EFFECTS missing entry for drill '${p.id}'`);
    }
  }

  // §5. Functional arithmetic checks
  const endowment = calcArchivalEndowment(3, 2);
  if (endowment !== 33) problems.push(`calcArchivalEndowment(3, 2) expected 33, got ${endowment}`);

  const roughCost = calcRoughTerrainCost(3);
  if (roughCost !== 2) problems.push(`calcRoughTerrainCost(3) expected 2, got ${roughCost}`);

  const wrathDmg = calcWardenWrathTaken(20);
  if (wrathDmg !== 14) problems.push(`calcWardenWrathTaken(20) expected 14, got ${wrathDmg}`);

  const novaR = calcFrostNovaRadius(6);
  if (novaR !== 6) problems.push(`calcFrostNovaRadius(6) expected 6, got ${novaR}`);

  const momDmg = calcMomentumImpactDamage(10, 5);
  if (momDmg !== 13) problems.push(`calcMomentumImpactDamage(10, 5) expected 13, got ${momDmg}`);

  const demesneYield = calcDemesneYield(100);
  if (demesneYield !== 120) problems.push(`calcDemesneYield(100) expected 120, got ${demesneYield}`);

  // §6. Comprehensive helper function sanity assertions
  if (calcAudienceFavor(1) !== 2) problems.push('calcAudienceFavor sanity failed');
  if (calcCavalierACBonus() !== 1) problems.push('calcCavalierACBonus sanity failed');
  if (calcLeyriftTorqueDamage() !== 0) problems.push('calcLeyriftTorqueDamage sanity failed');
  if (calcMoongateHazardImmunity() !== 12) problems.push('calcMoongateHazardImmunity sanity failed');
  if (calcBriarEntangleImmune() !== true) problems.push('calcBriarEntangleImmune sanity failed');
  if (calcMagmaHeatImmune() !== true) problems.push('calcMagmaHeatImmune sanity failed');
  if (calcMultiFamilyPrestigeMultiplier(3) !== 1.25) problems.push('calcMultiFamilyPrestigeMultiplier sanity failed');
  if (calcChargeBlastRadiusBonus() !== 1) problems.push('calcChargeBlastRadiusBonus sanity failed');
  if (calcMatchupDamageMultiplier(true) !== 1.35) problems.push('calcMatchupDamageMultiplier sanity failed');

  return problems;
}
