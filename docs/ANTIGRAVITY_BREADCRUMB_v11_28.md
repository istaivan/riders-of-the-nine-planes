# ANTIGRAVITY BREADCRUMB — v11.28

**Date:** 2026-10-20  
**Agent:** Antigravity  
**Version:** 11.28 (semver `11.28.0`)  
**Previous Handoff:** `docs/ANTIGRAVITY_BREADCRUMB_v11_20.md`  

---

## 1. What Was Completed in This Cycle

### County Parcel Town Wiring, Regional Demesne Expansion & Coordinate Continuity (v11.28)
- **Town Coordinate to County/Parcel Association:**
  - In `live/src/game.js` (`takeTown`):
    - Differentiates between the interplanar Reach (where towns remain client trade hubs with 0 parcel claims) and non-reach, non-march planes (where towns belong to counties and form parcels).
    - Towns taken or annexed on open country (`enterCountry`) or deep maze sections (`this.planeTown`) resolve their region ID (`regId`), plane ID (`pid`), and 3×3 grid coordinates (`rx`, `ry`).
    - Resolves the county name from the region's biome (e.g. `Bloomfield`, `Green Deep`, `Root Galleries`) and formats the official county title (e.g. `County of Bloomfield`).
    - Calculates the lattice parcel index: `parcelIdx = (ry * 3 + rx + 1)` (1..9).
    - Client town entries in `ascent.clients` and `site` objects record:
      - `county: countyName`
      - `countyTitle: 'County of ' + countyName`
      - `parcelIdx: 1..9`
      - `regionId: regId`
      - `holdingId: holding.designation`
      - `coords: { x: site.x, y: site.y, rx, ry }`
- **Holding Demesne Parcel Expansion (`holding.folds++`):**
  - In `live/src/game.js` (`takeTown`):
    - When taking/annexing a town on a non-reach, non-march plane:
      - If no holding exists on that plane yet, taking a town establishes the rider's first holding and county seat (1/9 parcels, seated Baron).
      - If a holding already exists on that plane:
        - Tracks towns (`holding.towns`), counties (`holding.counties`), and regions (`holding.regions`).
        - If the town is in a new region/county not yet folded into the holding, increments `holding.folds = Math.min(8, (holding.folds | 0) + 1)`, strength (+2), and tithe (+1).
        - Legitimately grows `parcelsOfHolding(holding)` from 1 toward 9 (closing the plane as Stanchiar).
        - Triggers `this.notePlaneRung(before, after, holding)` and logs demesne expansion: `"[Town] is annexed to the County of [Name] of [Plane]. Your holdings expand to [N]/9 parcels."`
        - Synchronizes Great Game claimed map (`this.greatGame.claimed.set(regId, 'you')`) and player lord holdings.
- **Barbarian Nest Clearings Shift Parcel Parameters:**
  - In `live/src/game.js` (`afterNestFallen`):
    - When a barbarian nest is cleared on a non-reach plane (in open country or roguelike maps), the security of the surrounding county advances:
      - `holding.strength = Math.min(12, (holding.strength | 0) + 2)`
      - `holding.tithe = Math.min(9, (holding.tithe | 0) + 1)`
      - If the county was not yet folded, advances `holding.folds++` and adds the county to `holding.counties`.
      - When `foundNestTown` founds a town where the nest stood, the new settlement is subordinate to that parcel.
- **Military Capturings & Subordination of Conquered Towns:**
  - In `live/src/game.js` (`conquerFromHouse`):
    - When rival ground or towns are conquered militarily, the parcel parameters shift:
      - Holding strength rises by +4, tithe by +1, and folds advance (`holding.folds++`).
      - Client towns belonging to the conquered region/plane become subordinate to the player's holding (`cl.holdingId = holding.designation`, added to `holding.towns`).
- **Subinfeudation Fealty Parameter Shifts:**
  - In `live/src/game.js` (`applySubinfeudation`):
    - When a lord or house swears fealty (`swearHouse`), their held regions and towns across planes become subinfeudated under the player's banner.
    - If unheld, establishes the player's holding by fealty of that house; if already held, boosts strength (+3), tithe (+1), folds (+1), and records the vassal and subordinate client towns.
- **Overland Border Travel Presence:**
  - In `live/src/game.js` (`crossBorder`):
    - Moving across region gates on a plane registers the new region and county in `holding.regions` and `holding.counties`, reinforcing holding strength (+1).
- **Accurate Parcel Summation & Reporting:**
  - In `live/src/game.js`:
    - `pressWeighedLine()` sums true parcels via `(a.holdings || []).reduce((sum, h) => sum + parcelsOfHolding(h), 0)` rather than flattening to `holdings.length`.
    - `dropItemsFor('dominion')` reports `S.parcels` instead of `S.holdings`.
    - `drawHoldingSplash` displays parcel progression `(${p}/9 parcels)` when `p > 1`.
    - Added `reconcileHoldingCounties()` to synchronize existing client towns and retroactively fold parcels in restored games.
- **Demesne & Estate Plate Presentation:**
  - In `live/src/demesne.js` (`townRows`):
    - Client towns report `parcels: 1` (belonging to their parcel).
    - `heldWord` displays `County of <Name> · parcel <Idx>/9`.
    - `hoverFor` describes the town's county and parent parcel.
  - In `live/src/estate.js` (`estateRows`):
    - Displays `County of <Name>` on client town detail rows.

### Verification & Test Battery
- `tools/v1128_harness.mjs`:
  - 10 test sections covering version sync, town county/coord wiring, 9-parcel fold progression, unheld non-reach acquisition, pressWeighedLine, subinfeudation shifts, barbarian nest clearings, military conquest, overland border travel, and demesne self-checks. All passed.
- `tools/battery.sh _out/battery-v1128`:
  - 103/103 tests passed (0 failing). `BATTERY DONE 103 ok / 0 not`.
- `_out/verify_asar_v1128.py`:
  - Verified pre-ship checks for ASAR packaging.

---

## 2. Release & Battery Status
- Full battery: `bash tools/battery.sh _out/battery-v1128` -> `103 ok / 0 not`.
- Ship command: `tools/ship.sh 11.28`.
