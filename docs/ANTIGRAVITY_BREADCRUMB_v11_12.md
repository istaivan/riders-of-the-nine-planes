# ANTIGRAVITY BREADCRUMB — v11.12 (2026-10-18)

**Version:** `11.12` (`package.json` `11.12.0`)
**Grafts:** `_out/graft_v1112.py` through `_out/graft_v1112f.py`

## 1. What Shipped in v11.12

1. **Lowercase `t` Town Press vs Uppercase `T` Tap-Room Split (`screens.js`, `game.js`, `mobile.js`)**:
   - Fixed the issue where pressing `t` at a town intercepted into `"There is no tap-room here"`.
   - In `live/src/screens.js`, split key handling: `'t'` invokes `press` (claiming/pressing a town) while `'T'` invokes `tavern` (tap-room). Updated `HINTS.march` to show `(t) town` and `(T) tap-room`.
   - In `live/src/game.js`, updated `tryTavern()` to guard that `T` operates in towns/cities (`this.hereCity()`), while `tryPress()` (`t`) executes the town press.
   - In `live/src/mobile.js`, updated `FACE.tavern` to `'T'` so touch/mouse buttons and tooltips reflect the uppercase tap-room key.

2. **Aleph Wonder Direct Access & March `Tab` Key (`game.js`, `screens.js`)**:
   - Added direct `[VIEW ALEPH (9 PLANES)]` clickable button in `drawDebugPanoramaButtons()` whenever F10 cheats are active (`this._debugElevation > 0`).
   - Wired `f10:open_aleph` in `game.js` to immediately open the Aleph SuperPanorama from play, march, town, pause, or atlas.
   - Wired `Tab` key on the March screen (`MARCH_KEYS['Tab'] = 'aleph'`) to open the Atlas / Aleph SuperPanorama.
   - Added prominent banner in `drawSpeculum()` and `drawAleph()` detailing that the Aleph displays the aggregate 9 planes.

3. **Overland Warband Loot & Gear Booty (`game.js`, `tools/v1112_harness.mjs`)**:
   - Defeating small red armies (nest warbands) on overland maps now awards real spoils beyond coin:
     - 50% chance of a weapon/armour piece (`forgeLoot`) added directly to the rider's pack, dressing low-ranking foot soldiers, or selling as scrap if full.
     - 50% chance of a utility/consumable (`potions`, `scrolls`, etc.) added to the pack.
     - Dropped coin and spoils logged to message bar and recorded via `noteSpoil()`.

4. **Planar Spatial Integration — Dwarf Fortress Embark Scheme (`game.js`, `screens.js`, `panorama.js`)**:
   - Differentiated open countrysides (`country: 'open'`, pastoral ground with town sites) from delve/maze embark zones (`country: 'maze'`, subterranean bedrock with embark bastion marker `⛊`).
   - Rendered embark bastion symbol `⛊` in `drawLatticeMap()`, `drawSpeculum()`, and `drawAleph()` to clearly delineate roguelike delve embark sites within each plane's geography.

5. **Force Ratio Clash Odds — Army Size Scheme §4 (`caravans.js`, `tools/v1112_harness.mjs`)**:
   - Implemented `CARAVANS.clash` calculation from actual force ratios clamped between 10% and 90%:
     `odds = Math.round((a / (a + b)) * 100); odds = Math.max(10, Math.min(90, odds));`

## 2. Verification & Release Receipt (`_out/release-v11_12.sha256`)

- **Battery**: `_out/battery-v1112/SUMMARY` — `BATTERY DONE 86 ok / 0 not`
- **ASAR Verification**: `_out/verify_asar_v1112.py` — `ASAR OK v11.12` (8/8 markers verified inside `app.asar`)
- **Muted Probe**: `probe reported: "version":"11.12.0"`
- **Artefacts**:
  - `4d56c2c571258776282e7e479ff8ffadb82910eecca29b67ab9b5251a57cdf0f`  `rider-of-the-nine-planes-v11_12-itch.zip` (243.2 MB, 479 files)
  - `5a5a59e1e2aa6a0033adf7f03375ddbd8c87df4a3820c02c5c80b7fee61f6537`  `rider-of-the-nine-planes-v11_12-win-unpacked.zip` (629.1 MB, 178 files)
  - `3955250e219b8bf738967b923fb1aa4c0d1ef57e605051f4f3fcd818663d2bb6`  `rider-of-the-nine-planes-v11_12_ARCHIVE_FULL.zip` (1027.4 MB, 3554 files)
  - `bd3c5565714fe614a9926cb2306023c309d66d92329579d558e7baac89992bcc`  `rider-of-the-nine-planes-v11_12_FULL.zip` (272.2 MB, 823 files)
  - `177082cec5756f03ea0618657cfc9366c37bc814ef9430d32b2a4578a1b0d5b1`  `riders-of-the-nine-planes-v11_12-win64.exe` (530.5 MB)
  - `177082cec5756f03ea0618657cfc9366c37bc814ef9430d32b2a4578a1b0d5b1`  `dist-desktop/RidersOfTheNinePlanes-v11.12.0-win64.exe` (530.5 MB)
