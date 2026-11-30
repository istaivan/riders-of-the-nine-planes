# ANTIGRAVITY BREADCRUMB — v11.11 (2026-10-18)

**Version:** `11.11` (`package.json` `11.11.0`)
**Grafts:** `_out/graft_v1111.py` through `_out/graft_v1111j.py`

## 1. Conversational Histories & Unfulfilled Concerns Audited

Read all direct conversational histories across `C:\` and `D:\` for **Riders of the Nine Planes**:
- **Claude Code**: `C:\Users\exede\.claude\projects\D--dps-phaser-projects-Rider-of-the-nine-planes\e1f5f239-faf0-4e2c-a04b-8c4b8f3f3d57.jsonl` (6,372 JSONL entries) and `memory/MEMORY.md` — recovered the exact v11.11 asks from lines 6225, 6292, and 6363 that were interrupted when Claude hit its rate limit.
- **Grok Build**: `C:\Users\exede\.grok\sessions\01a14fa3-2bde-74f0-999c-c1b37d50cd34\` and `C:\Users\exede\.grok\agents\memory\D--dps-phaser-projects-rider-of-the-nine-planes\rnp-open-deferrals.md`.
- **Muse Wonder**: `C:\Users\exede\.config\muse\tui-history.jsonl` and `docs/WONDER_BREADCRUMB_v*.md`.
- **Antigravity**: `C:\Users\exede\.gemini\antigravity-cli\brain\` and `docs/ANTIGRAVITY_BREADCRUMB_v10_60.md`, `docs/ANTIGRAVITY_BREADCRUMB_v10_70.md`.

## 2. What Shipped in v11.11

1. **F10 Debug-Cheat Toggle Buttons for Plane Speculum & Aleph Wonder (`panorama.js`, `game.js`, `tools/panorama_harness.mjs`)**:
   - Added `toggleSpeculum(held, realm)` and `toggleAleph(wonders, holder, holderName, atName)` in `live/src/panorama.js`.
   - Added `toggleDebugSpeculum()`, `toggleDebugAleph()`, and `drawDebugPanoramaButtons(bx, by, bw)` in `live/src/game.js`.
   - Whenever the player has pressed `F10` (`this._debugElevation > 0`), a pair of clickable buttons (`F10 MAP (<REALM>): ON/OFF` and `F10 ALEPH WONDER: ON/OFF`) renders beneath the minimap/Speculum on `play` (and on top if a modal covers the minimap), `march`, `town`, `paused`, `atlas`/`aleph`, and `combat-view` (the parcel ceremony opened immediately after `F10`).
   - Also rendered clickable rows `4` (Aleph) and `5` (Speculum) on the Works hall canvas (`drawWorks`).

2. **Town Spoils Endowment & Shop/Surplus Prosperity Trickle (`passdown.js`, `edgepieces.js`, `game.js`, `tools/edgepieces_harness.mjs`)**:
   - Added `endowableSpoils(pack, keep)` in `live/src/passdown.js`.
   - Added `SPOILS_ARMOURY_TIERS` (`[40, 100, 200]`), `SPOILS_ARMOURY_NAMES`, `spoilsArmouryGrade(fund)`, `spoilsWalls(rec)`, `creditSpoils(rec, worth)`, and `tickSpoilsHearth(rec)` in `live/src/edgepieces.js`, wired into `edgeLift(rec).walls` (`+3 / +6 / +9` guard on the one `NESTS.townGuard` scale) and `tickEdge(rec)` (`+1` soul per 20 worth in `spoilsHearthPool`).
   - Added the `"Endow <town> with the pack's spare spoils"` option to `approachTown(site)` (`w.endow = true`), and wired `passDown()` (`D`) so when retainers have plateaued out at a town, pressing/clicking `D` endows the town with the spare spoils.
   - Wired lesser prosperity trickle (`trickleSpoilsToNearestTown`): `1/4` of `worthOf(given)` when retainers cannibalize surplus gear (`acceptAsSurplus`), and `1/6` of `price` when selling at any shop (`sellSelected`).

3. **Clickable & Letter-Keyed Lists Past 9 (`game.js`, `tools/edgepieces_harness.mjs`)**:
   - Supported multi-digit click (`10`, `11`, ...) and letter keys (`a`, `b`, `c`, ... for rows `10+`, displayed as `10/a)`, `11/b)`) across `drawTownApproach` / `this.townApproach`, `drawInn` / `innKey`, `drawMarket` (`shop:row:<idx>` and multi-digit house rows), `AUDIENCE_KEYS`, `forgeOpen`, `bagOpen` / `drawBagOverlay`, and `dominionPage === 'house'` / `ledgerKey`.

4. **Mark Scale from Headcount (`cutaway.js`, `game.js`, `tools/armysize_harness.mjs`)**:
   - `hostScene` in `live/src/cutaway.js` derives `captionScale = SCALE[ms.scale] || SCALE.host` (`ms = markScale(Math.max(out.menA, out.menB))`) and `out.scaleLine` from the actual headcount while keeping `out.scale = captionScale === SCALE.man ? SCALE.company : captionScale` so `battlefield.js` `fieldGrade` stays on the pitched-battle path. `drawCombatView` reads `sc.scaleLine || SCALE_LINE[sc.scale]`.

5. **Rival Edge Piece Working (`edgepieces.js`, `sinews.js`, `game.js`, `tools/edgepieces_harness.mjs`)**:
   - Added `rivalWorkPiece(lord, towns)` in `live/src/edgepieces.js`, wired in `edgeSeason()` in `live/src/game.js`, and passed `edge` and `edgeWorks` into `COUNTRY.townYield` in `live/src/sinews.js` (`regionIncome`), closing `edge-rival-work` from `docs/DEFERRAL_LEDGER.md`.

6. **Green Caravan Hover & `townStation` Fix (`game.js`, `tools/caravans_harness.mjs`)**:
   - Fixed `live/src/game.js` to call imported `townStation(...)` instead of `this.townStation(...)`, and enhanced `describeCaravan(c)` so friendly green trade caravans also report active house Wonders (`Trade feeds ${CARAVANS.wonderTallyLine(w)}`).

## 3. Verification & Release Receipt (`_out/release-v11_11.sha256`)

- **Battery**: `_out/battery-v1111/SUMMARY` — `BATTERY DONE 84 ok / 0 not`
- **ASAR Verification**: `_out/verify_asar_v1111.py` — `ASAR OK v11.11`
- **Muted Probe**: `probe reported: "version":"11.11.0"`
- **Artefacts**:
  - `1079ade407303c6d8345dd718638e884875c3f2949ad5dffe68c9673a616f603`  `rider-of-the-nine-planes-v11_11-itch.zip` (243.2 MB, 479 files)
  - `1b11f70952a572c9924b3d93adeaa8f5937c959b8d822fe9cb71c9368c856129`  `rider-of-the-nine-planes-v11_11-win-unpacked.zip` (629.1 MB, 178 files)
  - `ad6a741a0f470192363a46f136cd51eccad3f984cb209cb9bf3466804fc4e458`  `rider-of-the-nine-planes-v11_11_ARCHIVE_FULL.zip` (1027.4 MB, 3551 files)
  - `79d6a98ecae3edd66a30bd3ef50aa80b6d0c4e72c09bd7a159d30974790ad6e9`  `rider-of-the-nine-planes-v11_11_FULL.zip` (272.1 MB, 820 files)
  - `87658ee40eefe37e3e5fc001dcd6cb3210b7eade33e5243f55d5a6d8b03a9023`  `riders-of-the-nine-planes-v11_11-win64.exe` (530.5 MB)
  - `87658ee40eefe37e3e5fc001dcd6cb3210b7eade33e5243f55d5a6d8b03a9023`  `dist-desktop/RidersOfTheNinePlanes-v11.11.0-win64.exe` (530.5 MB)

