# ANTIGRAVITY BREADCRUMB — v11.94 Release

**Date**: 2026-11-10  
**Release**: Riders of the Nine Planes v11.94  
**Author**: Antigravity Pair-Programming Agent

---

## 1. Executive Summary

v11.94 delivers on all requested features and candidate deferrals:
1. **Landsraad Inquest & Bill of Particulars System**: A 4-tier judicial verdict ladder for contested Imperial election failures and Great Game disputes (Censure, Escheatment/Demotion, Attainder/Disfranchisement, Capital Condemnation). Includes chivalric mitigation, defense clout, and the Model Citizen shield (zero trial, courteous demotion).
2. **Civic Good Deeds & Restraint**: Endowing towns with spoils/armaments records `townGiftsGiven` and `generousYields`; refraining from rash town pressings preserves clean standing.
3. **Total War Battle Fortifications Substantive Existence & Grandeur**:
   - Fortresses now substantively exist in 2D physics and rendering across all fortified sites (front, side returns, rear returns, concentric inner wards).
   - Circular and ringfort plans render smooth continuous curved returns.
   - Stone town and fortress curtain walls elevated with battered ashlar plinths, machicolations, solid breastwork embrasures, coped merlons, arrow loops, and corner bartizans with roofs and corbels ($H_0 \ge 3.0$).
   - Pure rock scarp sites without fortresses retain open ends for natural rock flanking (`goRound`).
4. **Left-Side Battle Tactical Minimap**: Renders the complete fortress perimeter (front, curved/rectangular returns, inner ward, breaches, docked towers, ladders, keep with corner turrets, and corner bastions) with complete tactical clarity.
5. **Roguelike Exotic Portals in Thoroughfare Delves**: All exotic planar portals (connectors ⇣, far stairs ⇧, moongates 0, ley rifts ≈, and stairs down >) now activate underfoot and respond properly to `>` and `<` keys. Moongate and ley rift crossings properly reset thoroughfare delve state.
6. **Camp Recovery & Inn Rest**: Fixed mount healing in `campMend` (properly resolves `hpMax`, `baseHpMax`, `maxhp`, or `hp`). Resting at an inn now mends the rider, mount, party, and muster.
7. **Gender & Female Peerage Titles**: Empress and feminine peerage titles wired into HUD station strips, succession, and death tally lines (`deathTallyLine`).
8. **Pax-First Audio & Music Autoscroll**: `polyasset/soundtest.js` and `rider_ornaments.js` query `bundle.pax` before loose sound fetching. DOM track and album hover marquee autoscroll restored and CSS styled.

---

## 2. Test Verification & Battery Results

- **Test Battery**: `tools/battery.sh _out/battery-v1194`
  - **Verdict**: `BATTERY DONE 176 ok / 0 not` (100% PASS across all 176 tests).
- **Specialized Test Harnesses**:
  - `tools/v1194_harness.mjs`: PASSED (all v11.94 syntax, markers, and versions).
  - `tools/siege_harness.mjs`: PASSED (9/9 ok).
  - `tools/field_minimap_harness.mjs`: PASSED (4/4 ok).
  - `tools/campmend_harness.mjs`: PASSED (7/7 ok).
  - `tools/fortress_harness.mjs`: PASSED (15/15 ok).
  - `tools/v1168_harness.mjs`: PASSED (all ok).
  - `tools/v1169_harness.mjs`: PASSED (all ok).
  - `tools/v1185_harness.mjs`: PASSED (all ok).
  - `tools/packedsound_harness.mjs`: PASSED (all ok).
- **Valve Compliance**: `tools/valve_check.py`
  - `valve_check OK — tree half. Partner-site half is human (UPLOAD_ROADMAP.md).`

---

## 3. Version Alignment

- `live/src/screens.js`: `VERSION = '11.94'`
- `package.json`: `"version": "11.94.0"`
- `live/src/linecount.js`: `TALLY_VERSION = '11.94'`
- `steam/app_build.vdf`: `"desc" "Riders of the Nine Planes v11.94 win-unpacked"`
- `live/index.html`: query string bumped to `11.94` across all 27 module imports
- `ROADMAP.md`: v11.94 entry added
- `docs/DEFERRAL_LEDGER.md`: Updated with all candidate resolutions

---

## 5. Shipped Release Receipt (`tools/ship.sh 11.94`)

```
c2d2f4d4758ae8ad1c4ff227064b1d7fc6a26d4b34ac2b8143b8983c28aa409f  rider-of-the-nine-planes-v11_94-itch.zip  (147.3 MB)  540 files
3d3eea7a79b1ee4ba179b911157ee4a1d11ceb8505a79dc5123d14168a556682  rider-of-the-nine-planes-v11_94-win-unpacked.zip  (370.0 MB)  196 files
1c63a9fa86d267a71ebb49c18fc465d917be73bc1872d38cc7347a1a17ff03f8  rider-of-the-nine-planes-v11_94_ARCHIVE_FULL.zip  (1423.1 MB)  4323 files
34dea72598a4094d5aff74ad14e005e456222b41dc117d1dcb3dfa4111db53e5  rider-of-the-nine-planes-v11_94_FULL.zip  (179.3 MB)  912 files
a8e47e96ca856d8a83569436d8c26e2ba5757a120b452861f0c7a75546d9da69  riders-of-the-nine-planes-v11_94-win64.exe  (290.5 MB)
a8e47e96ca856d8a83569436d8c26e2ba5757a120b452861f0c7a75546d9da69  dist-desktop/RidersOfTheNinePlanes-v11.94.0-win64.exe  (290.5 MB)
```

Muted probe test reported `"version":"11.94.0"`. All 176 battery tests passed green. ASAR byte verification and source matching passed 100%. Nothing was uploaded (Douglas uploads).
