# Breadcrumb — v12.26 (2026-11-15)

## Summary of Landed Work (`v12.26`)
- **`V1226_FLYING_MOUNTS`:** Stamped all `96` `MOUNTS` entries in `live/src/data.js` (`L456-1007`) with the explicit `flight` / `hover` / `wings` / `altitude` / `stoop` / `moatImmune` / `flyTags` schema (no `canard` field exists). Added `live/src/mounttraits.js` (`MARK = 'V1226_FLYING_MOUNTS'`, `mountEntryOf`, `traitsOf`, `resolveUnitMount`, `isFlyingUnit`, `isHoverUnit`, `altitudeOf`, `stoopBonus`, `moatImmune`, `flyerCounterMultiplier`, `selfCheck`), with verified imports across `live/src/tactics.js`, `live/src/fieldmounts.js`, `live/src/fieldcraft.js`, `live/src/fortwater.js`, and `live/src/siege.js`.
- **Siege & Tactics Work:**
  - `live/src/siegearsenal.js` (`MARK = 'V1226_SIEGE_DIVERSITY'`, `16` diversified `ARSENAL_ENGINES`; `V1226_FIXES6` explicit `const say = ctx && ctx.say` binding at `L123`), wired into `live/src/siege.js` (`ARSENAL`, plus `EMPLACEMENTS` `V1226_FORT_EMPLACEMENTS`).
  - `live/src/tactics.js` (`MARK = 'V1226_TACTICS_BRAIN'` / `V1226_TACTICS_STAT`, `unitRole`, `rpsMultiplier`, `thinkField`; `V1226_FIXES9_TACTICS` preserving `SLOPES.holdsRidge` and holding uncommitted reserves until `6.5` s / `9` paces) and `live/src/fieldcraft.js` (`V1226_FIXES9_FC` restoring unclamped upper `meleeFactor` via `Math.max(0.25, f)`).
  - `tools/v1226_harness.mjs` defines Gates `1–6` covering `V1226_SIEGE_WITS` (`1–3`: spent click noticing breach via `SIEGE.setWits`, side-wall breach `waysIn` on `castrum`, `SIEGE.insideWalls` across `pukara`, `ringfort`, `concentric`), `V1226_FLYING_MOUNTS` (`4`), DXF/`plancard`/`fieldminimap` concord (`5`), and `32`-element composite / `game.js` `planeTown` wiring (`6`).
- **Plan/Scale & Composite Concord:** `V1226_COMPOSITE_SCALE` (`live/src/fortcomposite.js`: `MATERIAL_HP`, `stuffHpMul`, `elementStuffAt`, `traitsOfComposite`), `V1226_PLANCARD_CONCORD` (`live/src/plancard.js`), and `V1226_AURA_SHOW` (`live/src/scaledoctrine.js`: `AURA_SHOW = 1 / 3`, `setAuraShow`, `auraShow`; Electron visual still pending confirmation).
- **Harness & Version Alignment:** `tools/v1206_harness.mjs` updated (`V1226_FIXES6`/`7`/`8`) for `STAGE.headsOfMen` (`V1213_FOOTPRINT`) and `SCALE.tallOf` (`V1208_SCALE` `EDGE_TALL`). `live/src/screens.js` (`VERSION = '12.26'`), `package.json` (`"version": "12.26.0"`), and `live/src/linecount.js` (`TALLY_VERSION = '12.26'`, `2,849,233` code lines across `4814` code files; `3,297,317` grand total lines across `5307` files) match `ROADMAP.md` (`<!-- LINECOUNT:START/END -->`).

## Verification & Full Battery (`_out/battery-v1226/SUMMARY`)
- **Full Battery (`212/212`):** `BATTERY DONE 212 ok / 0 not` (`_out/battery-v1226/SUMMARY`), including all 14 resolved checks (`country_harness` `13/212`, `edgepieces_harness` `17/212`, `field_schools_harness` `25/212`, `hall_door_harness` `33/212`, `nests_harness` `47/212`, `panehover_harness` `51/212`, `passdown_harness` `53/212`, `screens_harness` `72/212`, `town_walls_harness` `84/212`, `v1184_harness` `132/212`, `v1194_harness` `142/212`, `v1217_harness` `169/212`, `v1223_harness` `175/212`, `wrights_harness` `188/212`), `fortress_harness` (`29/212`, `FORTRESS OK`), `selfcheck` (`74/212`, `SELF-CHECK PASSED: 205 checks, 0 failures`), `v1226_harness` (`178/212`, `v1226 harness OK 24`), `unship_audit` (`90/212`), and `scope_check` (`191/212`, `0 findings across 155 files`).
- **Tiered RAM-Aware Swarm Smoke (`_out/battery-v1226-swarm-smoke --shard 1/18`):** `BATTERY DONE 13 ok / 0 not` under `gentle.py run --preset test --release --share` with Lane 1 parallel workers (`4 workers`), midstride `gentle.py release` (`11.9 GB -> 20.6 GB (+8.7 GB)`), and `PRIOR-DISPLAY` `[PRE-NOTE: TIME-INTENSIVE]` warnings.

## Deferred to `v12.27`
- Fancy wing/shadow decals, flying engine-tearing, breath strafing.

## Seal Receipt
- **Version:** `v12.26` (`package.json` `12.26.0`, `live/src/screens.js` `'12.26'`, `live/src/linecount.js` `'12.26'`)
- **Line & File Tally (`ROADMAP.md` / `live/src/linecount.js`):** `2,849,233` code lines across `4,814` code files; **`3,297,317` grand total lines across `5,307` files**
- **Ship Pipeline (`_out/ship-v12_26/SHIP_STATUS.txt`):** `SHIP DONE v12.26 (9/9) - nothing uploaded; Douglas uploads.` (`probe reported: "version":"12.26.0"`)
- **Release Archives (`_out/release-v12_26.sha256`):**
```text
9a10d2db3619929f258ff29acde8c3512c8335923f2e0bc49b1963971ca28228  rider-of-the-nine-planes-v12_26-itch.zip  (354.1 MB)  758 files
8cc8c6eab14d2c46a393a00036dc5bfcc086b46d06c45b1a1f5eb6ff95d2c37d  rider-of-the-nine-planes-v12_26-win-unpacked.zip  (576.9 MB)  196 files
95cd5014947ea18143492ebb0fc2c8211f8737a1b18054feab224682dbdbb03c  rider-of-the-nine-planes-v12_26_ARCHIVE_FULL.zip  (1630.5 MB)  4682 files
bfa1410c4b9672066f1ec4da5ce2fa215d225e56d7e9b9bcd63eb63b0f638e52  rider-of-the-nine-planes-v12_26_FULL.zip  (386.6 MB)  872 files
8b852d3bd990f6adc35270ded0b5a9123137d14092ce3981747581d7949a7749  riders-of-the-nine-planes-v12_26-win64.exe  (491.7 MB)
8b852d3bd990f6adc35270ded0b5a9123137d14092ce3981747581d7949a7749  dist-desktop/RidersOfTheNinePlanes-v12.26.0-win64.exe  (491.7 MB)
```
