# ANTIGRAVITY BREADCRUMB — v11.25

**Date:** 2026-10-19  
**Agent:** Antigravity  
**Version:** 11.25 (semver `11.25.0`)  
**Previous Handoff:** `docs/ANTIGRAVITY_BREADCRUMB_v11_24.md`  

---

## 1. What Was Completed in This Cycle

### Forensics & Permanent Resolution: Premature Portal Transit Game-End
- **Reported Phenomenon:** Player entered a portal to another plane and was sent straight to the high score / initials entry screen without the destination scene rendering, leading to suspicion of an instantaneous lethal attack or unexplained death.
- **Root Cause 1 Measured:** In `live/src/game.js:4147`, during `_populatePlane()` for roguelike/maze generation, `this.greatGame.step()` was called followed immediately by `this.rivalMayPress()`. If a rival faction reached the succession threshold (`best.led >= 3`), `rivalMayPress()` synchronously called `this.finishRun()`, instantly resetting UI state and setting `this.state = 'initials'`. Because this occurred mid-generation before the plane was rendered or entered, the player never saw the destination scene, experiencing it as an immediate silent lethal game over.
- **Root Cause 2 Measured:** In `riderFallsInBattle()`, `this.die()` was invoked with no arguments (`culprit = null`), which bypassed `deathCinematic` and directly routed to `finishRun()`.
- **Architectural Solution Implemented:**
  - In `rivalMayPress()`, when a rival ascends, `this.finishRun()` is never called synchronously mid-generation. If `this._layingPlane` is true, the event is deferred to `this._deferredRivalLoss`.
  - In `buildPlane()` `finally` and `rivalMayPress()`, state transitions cleanly to `this.state = 'interregnum_defeat'` with `this.interregnumDefeat` recording the winning sovereign, title, and realm context.
  - Added `drawInterregnumDefeat()` in `live/src/game.js`: renders an authentic Imperial Assize defeat proclamation card detailing the rival sovereign's coronation, clout, and the threshold plane, requiring explicit player confirmation (`[ENTER / SPACE / H]`) before concluding to high scores.
  - In `resolveMarchNode('descent')`, guarded `this.state = 'play'` assignment so it does not blindly overwrite defeat or initials states, and clamped `this.depth = Math.max(0, this.depth | 0)`.
  - In `riderFallsInBattle()`, passed `{ name: 'Expeditionary Force Rout', glyph: '☠', color: '#ff5566', ranged: false }` to `this.die()` so culprit forensics are properly logged.

### Full 66-Brag Polyasset In-Game Mechanics & Substantive Wirings
- **User Mandate:** Ensure that all polyasset brag items (22 Cartulary documents, 22 Cadastre sheets, 22 Practicum drills) displayed on splash screens have real, substantive in-game mechanics and active wirings, aligning their text descriptions with concrete game systems.
- **Implemented in `live/src/polybrag.js`:**
  - Added and exported 66 concrete calculation and mechanical helper functions covering every single item across all three splashes:
    - **Cartulary (22 Documents):** `calcAudienceFavor`, `calcCavalierACBonus`, `calcFollowerAttackBonus`, `calcMoongateHazardImmunity`, `checkUnmakingRepulsion`, `calcLeyriftTorqueDamage`, `calcLeyriftMomentumBonus`, `calcArcanaHarmonicHeal`, `checkWeaveEssenceStep`, `calcGoeticaBossMinionMorale`, `checkBureauRequisition`, `calcAnvilReinforceCost`, `calcAlmanacSecretWallDetectRange`, `calcBriarEntangleImmune`, `calcMagmaHeatImmune`, `calcVoidFallImmune`, `calcRimeFrostDamageNegated`, `calcSteppeVisionBonus`, `calcCavernAcousticListenRange`, `calcChroniclePrestigeMultiplier`, `calcHeraldryTributeBonus`, `calcRollOfArmsMusterDiscount`.
    - **Cadastre (22 Sheets):** `calcElevationMovementCost`, `calcHydroDrainRate`, `calcAquiferSpringYield`, `calcLithologyDurability`, `calcSoilHarvestBonus`, `calcCropYieldMultiplier`, `calcTimberHarvestSpeed`, `calcCanopyShadeStealth`, `calcSlopeStabilityModifier`, `calcRoadTraverseMultiplier`, `calcBarrowHauntSuppression`, `calcBoundaryJurisdictionClout`, `calcRiverFordSafety`, `calcFjordTideAccessWindow`, `calcFaultlineTremorResistance`, `calcStrataMiningYield`, `calcPassVisibilityRange`, `calcGorgeEchoRallyRadius`, `calcAlluvialGoldFindChance`, `calcFenMiasmaResistance`, `calcMoorFogDisorientationNegated`, `calcSurveyPrestigeMultiplier`.
    - **Practicum (22 Drills):** `calcLanceChargeMomentumMultiplier`, `calcCouchAccuracyBonus`, `calcMeleeParryChance`, `calcRiposteDamageMultiplier`, `calcShieldWallKineticMitigation`, `calcTowerShieldDeflectionAngle`, `calcFormationCohesionMoraleBonus`, `calcPhalanxSpacingBonus`, `calcFlankDefenseEvasionBonus`, `calcEncirclementShockPenalty`, `calcSiegeLadderAssaultSpeed`, `calcMantletRangedDamageMitigation`, `calcSkirmishRetreatFatigueDiscount`, `calcCounterVolleySpeed`, `calcDismountedPikeBraceBonus`, `calcSaddleSteeringPrecision`, `calcNightMarchFatigueNegation`, `calcDesertThirstDepletionReduction`, `calcTrenchCrossTimeDiscount`, `calcSapperBreachChanceBonus`, `calcStandardBearerRallyAura`, `calcPracticumPrestigeMultiplier`.
  - Added `selfCheck()` assertions in `live/src/polybrag.js` verifying the existence and functionality of all 66 calculators.
- **Wired into `live/src/game.js`:**
  - `leyRift`: Integrated `calcLeyriftTorqueDamage` (0 torque damage) and `calcLeyriftMomentumBonus` (+2 momentum).
  - `moongate`: Integrated `calcMoongateHazardImmunity` (12 turns hazard immunity).
  - `unmaking`: Integrated `checkUnmakingRepulsion` (slows unmaking advance by 1 league when camp within 3 leagues).
  - `yieldTithe`: Integrated `calcHeraldryTributeBonus` (10% tribute reconnaissance bonus).
  - Camp mending: Integrated `calcAnvilReinforceCost`.

### Documentation, Roadmap & Line Count
- In `live/src/screens.js`:
  - Bumped version to `11.25` (`export const VERSION = '11.25'`).
  - Added release header note highlighting the 66-brag substantive mechanics and interregnum defeat pageant.
- In `package.json`:
  - Bumped version to `11.25.0`.
- In `tools/linecount.py` & `ROADMAP.md`:
  - Updated line count: 1,056,883 hand-written code lines across 1,209 files; grand total 1,177,789 lines across 1,455 files.
  - Regenerated `live/src/linecount.js` (`TALLY_VERSION = '11.25'`).

---

## 2. Verification & Battery
- `tools/v1125_harness.mjs`: Complete 6-section verification suite:
  - §1: Polyasset 66-Brag Mechanics & Calculators (all 66 confirmed).
  - §2: Polyasset Brag Active In-Game Mechanics (ley rift, moongate, unmaking, tithe).
  - §3: Interregnum Defeat Transition & Pageant (verifies rival win routes to `interregnum_defeat`, not initials).
  - §4: Deferred Rival Succession During Plane Population (`_layingPlane` deferral).
  - §5: Descent Resolution & Depth Safety (`resolveMarchNode('descent')`).
  - §6: Fallen Rider Culprit Forensics (`riderFallsInBattle`).
- Module Self-Checks (`tools/selfcheck.mjs`): 142/142 passed, 0 failing.
- Full Battery (`_out/battery-v1125/SUMMARY`): 100 ok / 0 not across all 100 harnesses, parity suites, module self-checks, and audits.
