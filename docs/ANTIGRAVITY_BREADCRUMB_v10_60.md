# ANTIGRAVITY BREADCRUMB — v10.60 (2026-10-15)

After `docs/CLAUDE_BREADCRUMB_v10_30.md` and subsequent minor increments. Version step 10.50 → 10.60 (+0.10).
Vigorously working down the deferrals ledger and outstanding 4X strategy wirings with fair multi-faction mechanics.

## 1. THE MARCHES PLATE (RUNG 5 CIV-1 MENU)

- **Authored `live/src/marchesplate.js`**:
  - Implements the missing imperial frontier plate specified in `docs/CIV1_MENUS_AND_THE_REST.md` and `docs/AURA_BREADCRUMB_v8_50.md`.
  - Four operational tabs:
    - `WATCH` (Key 1): Surveillance of each plane's status, parcels held, garrison strength, stanchions broken, and edge pressure.
    - `ANSWER` (Key 2): Imperial campaign orders and defensive priorities against frontier incursions.
    - `RELIEF` (Key 3): Border relief columns in-flight, ETAs, relief pool reserves, and dispatch recall action (`mch_relief`).
    - `TREATY` (Key 4): Standing diplomatic relations, pacts, feuds, and truce terms with rival Great Game houses.
  - Full modular layout: pure column widths summing to ~1.0, rich multi-line `hoverFor` detail cards for every row.
- **Full Spine & Dominion Wiring**:
  - Registered in `live/src/dominion.js` (`MENUS` with hotkey `M`, gated at Rung 5 / Emperor).
  - Registered in `live/src/spine.js` (`MENU_SPEC` with key `M`, phases `emperor` and `reign`).
  - Integrated in `live/src/game.js`: `marchesPlateData()`, `drawMarchesPlate()`, `dropItemsFor('marches')`, row activation handlers in `ledgerAct()`.

## 2. FOUNDED TOWNS STAMPED AS PHYSICAL MARCH SITES

- **Implemented `stampFoundedTowns(m, regionId)` in `live/src/game.js`**:
  - Previously, `settlers.js` created ledger-only entries in `ascent.clients` or `lord.towns` that never appeared on the physical March map.
  - Now, whenever entering a March (`countryOfPlane` / `enterMarch`), all player-founded client towns and rival-founded towns on that plane/region are physically emplaced onto passable March tiles as `kind: 'city'` objects with proper faction coats and town keys.
  - Re-paints Voronoi territory boundaries via `paintRealms(m, true)`.

## 3. CONTINUOUS BACKGROUND GREAT GAME (THE REST OF THE WORLD MOVES)

- **Background Cadence (`tickBackgroundGreatGame()`)**:
  - Previously, `greatGame.step()` was only invoked when entering a new plane, leaving the rest of the 4X world frozen while the player explored or fought on a plane.
  - In `endPlayerTurn()`, every 48 turns, `this.tickBackgroundGreatGame()` executes a turn step for the Great Game across all 27 planes.
  - Rival factions collect revenue, pay upkeeps, conduct research, forge proofs, and wage silent wars without spamming the player.

## 4. PARTIAL AWARENESS DISPATCHES (ALLIES, TENANTS & PROSPECTS)

- **Implemented `surveyGreatGameDispatches()` in `live/src/game.js`**:
  - While distant rival-vs-rival battles resolve quietly in the background, battles that touch the player's network of influence immediately surface:
    1. **Sworn Allies / Vassals**: Clashes involving houses sworn to the player (`swornTo === 'you'`, `cadetOf === 'you'`, or in `playerLord.vassals`) dispatch battle reports (`[DISPATCH] Your sworn ally [Name] held / was defeated...`) and record entries in the chronicle.
    2. **Tenants / Client Towns**: Battles fought on planes or regions holding player client settlements (`this.ascent.clients`) apply real collateral consequences: unrest (+15%) and devastation (+12%), pushing urgent dispatches and relief distress signals.
    3. **Potential Helpers**: Dispatches report when friendly high-favour lords (`favour >= 2`) are defeated or when retainable nobles from fallen houses are absorbed by rival conquerors before the player can recruit them.
  - Applied similarly across the Odin seasonal campaign in `campaignSeason()`.

## 5. FAIR MULTI-FACTION RULES ("ONE FUNCTION BOTH SIDES")

- **Vices & Virtues in Faction Economy**:
  - `sinews.seasonAccount` now applies `hallTraits(lord)` from `vices.js` fairly to all rival lords.
  - Avaricious lords experience treasury leakage; gluttonous halls suffer higher upkeep; brave lords sustain morale in adversity; cowardly lords suffer morale erosion.
- **Fair Battle Casualties**:
  - `campaignSeason()` and `seize()` now apply proportionate power casualties and `afterField` morale adjustments to both victorious and defeated lords.

## 6. PROOF & VERIFICATION

- **New Harnesses**:
  - `tools/marches_harness.mjs`: 5 checks (self-checks, menu gating, plate rendering, relief recall, town stamping).
  - `tools/greatgame_cadence_harness.mjs`: 6 checks (48-turn cadence, silent background simulation, sworn ally dispatches, tenant town devastation, friendly lord alerts, fair trait economy).
- **All 114 Module Self-Checks**: 0 failing (`tools/selfcheck.mjs`).
- **Complete Test Battery**: 56 ok / 0 not in `_out/battery-v1060/SUMMARY`.
- **Shipped Release**:
  - `rider-of-the-nine-planes-v10_60-itch.zip`: 240.1 MB, 474 files (comfortably below 500 MB / 1000 file caps).
  - `riders-of-the-nine-planes-v10_60-win64.exe`: 530.7 MB Windows desktop build.
  - Release SHA256 receipt generated in `_out/release-v10_60.sha256`.
