# BREADCRUMB — v10.76 (2026-10-15) — Authentic Coats of Arms Across Total War 3D Great Battles, NPC Schedules & General Improvements

## Overview
Shipped **v10.76**. Resolved user-reported issue where coats of arms were missing in the Total War-style 3D Great Battle view (where the text `'A plays it out'` is located at the bottom of the screen). Rolled in a large set of general improvements across town routines (Ultima/Cartridge day-night routines, living townsfolk, night watchmen with lantern glow), client town militia mobilization, and March relief on the overworld. Executed all release rituals (`polyasset budget --write`, `polyasset inventory --write`, `polyitch brag`, full 56-suite green battery, and `tools/ship.sh 10.76`).

## 1. Authentic Coats of Arms in 3D Great Battles
- **Universal Combat Heraldry Guarantee (`ensureCombatArms`)**:
  - Added `Game.prototype.ensureCombatArms(sc)` in `live/src/game.js`, invoked automatically whenever entering combat (`enterCombatView`) or opening the 3D battlefield (`openGreatField`).
  - Resolves authentic coats of arms for `sc.armsA`, `sc.armsB`, and `sc.armsByName` via `battleContext`, `battleArms`, and `armsForPerson({ isPlayer: true })`.
  - Propagates authentic arms down to every individual figure on `sc.left` and `sc.right`.
  - Populates and caches `this.ascent.arms` persistently for the player column.
- **Enriched Battle Cutaways**:
  - `columnScene` in `live/src/cutaway.js` now propagates `o.armsA`, `o.armsB`, and `o.armsByName`.
  - `monsterScene` in `live/src/outsiders.js` accepts `o = {}` and exports `armsA`, `armsB`, and `armsByName`.
  - `endPlayerTurn` in `live/src/game.js` constructs `bCtx = this.battleContext('your column', ...)` and passes it to both `columnScene` and `monsterScene`.
- **Robust Fallbacks Across 3D Battlefield Components**:
  - `BF.commanders()`, `BF.unitFlags()`, and `BF.unitCards()` in `live/src/battlefield.js` now fall back through `bf.scene.armsByName` and side arms (`armsA` / `armsB`).
  - `paintBattleFlags()` and `paintBattleCards()` in `live/src/game.js` fall back to `this.armsForPerson()` so no flag or card ever falls back to plain blank cloth.
  - `paintArticulatedSoldiers()` in `live/src/game.js` renders authentic coats of arms with `drawArms()` directly onto the procedural heater shields of 3D soldiers when visible.
- **Heraldic Standards Flanking the 'A plays it out' Footer**:
  - In `drawGreatField()`, authentic heraldic standards framed with gold borders are rendered at the bottom left (`x = 14, H - 36`) and bottom right (`x = W - 40, H - 36`), prominently displaying the coats of arms of both contending armies directly flanking the `'A plays it out'` control text.
  - `drawCombatView()` battle standards in the top header now fall back to `this.armsForPerson()` to guarantee that the grand spear standards always fly authentic arms.

## 2. General Improvements Rolled In
- **Ultima / Cartridge Survey: Town Day-Night Schedules & Living Townsfolk**:
  - In `live/src/townground.js`, authored `TOWN_SCHEDULE`, `townTimeOfDay(turn)`, `generateTownFolk(plan, seed, turn)`, and `townFolkTick(folk, plan, seed)`.
  - Populated `this.townFolk` in `enterTown()`. By day, artisans, smiths, merchants, and guild attendants staff their shops and works. By night, tavern patrons gather by the hearth, shutters are barred, and night watchmen (`§`) with lanterns patrol perimeter walls and gates.
  - Riding into townsfolk initiates in-world spoken dialogue with chime feedback (`shuffle-tick`). Idle townsfolk take occasional gentle steps in open plazas.
  - `drawTown()` paints warm glowing braziers/torches (`☼`, `#ffb060`) on town gates and perimeter openings during night turns.
- **Relief Extras: Client Town Militia & Overworld March Relief**:
  - Authored `militiaRelief(client, peril)` and `planMarchRelief(holdings, clients, opts)` in `live/src/relief.js`.
  - Wired client towns into `considerRelief()` via `RELIEF.poolOf(ctx.holdings, clients)`, allowing held client towns to mobilize local militia when perilous planes or encounters threaten.
  - Added self-check cases in `live/src/relief.js` and `live/src/townground.js`.

## 3. Polyasset & Polyitch Release Sweeps
- **`polyitch brag --path .`**:
  - Exited 0 cleanly. All 13 backends (AssemblyScript, C, C#, C++, D, Go, Grain, Malbolge, Odin, Python, Rust, WAT, Zig) earned their citations across 50,222 extra language lines.
- **`polyasset budget --write`**:
  - 499 / 1000 files (501 headroom left).
  - 259.3 MB / 500.0 MB (240.7 MB headroom left).
  - Updated `<!-- POLYBUDGET:START -->` block in `ROADMAP.md`.
- **`polyasset inventory --write`**:
  - 8 unusual formats, 35 files (DOA, PAX, FBK, MAP, PET, PLT, PPM, SLD).
  - Derived: 18 ornaments, 4 accents, 1 9-patch.
  - Updated `<!-- POLYASSET:START -->` block in `ROADMAP.md`.

## 4. Full Battery & Verification
- `tools/selfcheck.mjs`: 114 module self-checks run, 0 failing.
- `tools/screens_harness.mjs`: All pages open, draw, and exit clean. Added test section `66af-h` verifying heraldry across commanders, unit cards, standards, and footer escutcheons.
- `tools/battery.sh _out/battery-v1076`: Complete battery passed: **56 ok / 0 not**.
- `_out/verify_asar_v1076.py`: Checked all required v10.76 markers inside `app.asar`.

## 5. Shipped Release Receipt (`tools/ship.sh 10.76`)
```
4c0d9cfe561fdb6dea0ccfafb36a816cb0a4ac3b839295922b7e821453cbf4d1  rider-of-the-nine-planes-v10_76-itch.zip  (240.1 MB)  474 files
2a73c79c03c849183dd71f1168aa23826fe20449cfecbc59beb1ed4025af9949  rider-of-the-nine-planes-v10_76-win-unpacked.zip  (625.9 MB)  178 files
755f2f28a34dd4e45c8638cb1bd0899517157f9161f84a1cc802a98b1b67287e  rider-of-the-nine-planes-v10_76_ARCHIVE_FULL.zip  (1021.0 MB)  3446 files
055ca07382ddf88531248f013b77d13587a3bbefd1c30b4a84d1281ea8f77c3a  rider-of-the-nine-planes-v10_76_FULL.zip  (265.9 MB)  993 files
56ae05b43b329ddaf25e0a310d15152ab7292ddd6468a8eca61966f12b735950  riders-of-the-nine-planes-v10_76-win64.exe  (530.7 MB)
56ae05b43b329ddaf25e0a310d15152ab7292ddd6468a8eca61966f12b735950  dist-desktop/RidersOfTheNinePlanes-v10.76.0-win64.exe  (530.7 MB)
```
Nothing uploaded; Douglas uploads.
