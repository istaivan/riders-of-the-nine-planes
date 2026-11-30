# ANTIGRAVITY BREADCRUMB — v11.17 (2026-10-18)

**Version:** `11.17` (`package.json` `11.17.0`)
**Receipt:** `_out/release-v11_17.sha256`

## 1. What Shipped in v11.17

1. **High Score Splash Screen Crash Fix & Isolated Render Context Stack (`live/src/game.js`, `live/src/screens.js`)**:
   - `commitInitials`: Resets scroll offsets (`splashScroll = 0`, `_splashScrollMax = 0`) and sets plane depth as 1-indexed (`Math.max(1, (this.depth | 0) + 1)`), aligning scores with table headers and `DEFAULT_SCORES`.
   - `drawScoresSplash`: Encapsulates high scores rendering loop inside a `try ... finally` block that guarantees `this.endSplashBody(y)` calls `ctx.restore()`, preventing 2D canvas clipping stack exhaustion and coordinate translation drift.
   - `insertScore` & `qualifiesRank`: Defensively guards against corrupt or null score arrays with fallbacks to `loadScores() || []`.

2. **Destination Plane Grace Start Coordinates & Non-Fatal Transit Clamping (`live/src/game.js`, `tools/v1117_harness.mjs`)**:
   - `findGraceStart(at)`, `findSafeLanding(at)`, and `findSafeCountryLanding(m, at)`: Evaluates walkable floor, boundary margins, cardinal escape corridors ($\ge 2$ cardinal exits, $\ge 3$ corridor depth), companion formation clearance, and searches outward rings from arrival gates.
   - Integrated into `_populatePlane(at)`, `crossBorder`, and `enterCountry`.
   - Planar transit damage floors: Deadfall traps and ley-line rifts clamp player HP to `Math.max(1, oldHp - damage)`, preventing instant environmental death upon crossing.
   - Transit HP floor guarantees `player.hp = Math.max(1, (player.hp | 0))` during plane initialization.

3. **Arrival Grace & Transit Death Visibility (`live/src/game.js`, `tools/v1117_harness.mjs`)**:
   - `grantArrivalGrace()`: Guarantees at least 3 strides of `arrivalGrace`, centers camera on the rider, sets `this._justCrossed = true`, and suppresses enemy turns and trample damage ticks during entry strides.
   - `clearArrivalThreats()`: Shoves all hostile mobs within 12 tiles to `farTile()` and sweeps cardinal escape corridors up to 8 tiles.
   - `die(culprit)`: Attributes fatal strikes to the true killer, triggers `'FATAL'` combat floats, centers the camera, and forces a synchronous canvas `render()` so the fatal frame is painted before any tallies or score screens.

4. **Authentic 3D Slow-Motion Death Sequence for Overwhelming Deaths ("Roll it all in") (`live/src/game.js`, `live/src/depth3d.js`, `live/main.js`, `tools/v1117_harness.mjs`)**:
   - **Authentic Ballistics Tracking**: Honors the core non-negotiable rule (*"No fabricated data. One function and one scale for both sides. Never name a cause you have not measured."*).
   - `compassHeading(dx, dy)`: Derives exact 8-way compass headings (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`) from real relative attacker-target vectors.
   - `recordPlayerHit(attacker, dmg, ranged, loose)`: Intercepts all strikes in `enemyTurn()` and `wardenTurn()`, recording true attacker name, relative offset $(\Delta x, \Delta y)$, compass heading, damage, and projectile type.
   - **Forensic Evaluation**: Triggers slow-motion sequence when the final turn is laughably one-sided ($\ge 2$ ranged shooters, $\ge 3$ distinct foes, $\ge 3$ compass bearings, or fatal burst $\ge 40\%$ max HP).
   - **Bullet-Time 3D Ballistics in `depth3d.js`**: Dynamic camera FOV tightening ($40^\circ$), slow orbital dolly and Dutch tilt. Projects true $(\Delta x, \Delta y)$ grid trajectories into 3D world space with 16 pooled projectile tracer lines and expanding shockwave rings (`impactRing`).
   - **2D Canvas Rendering**: Staggered comic combat floats (`*THWIP*`, `*CLANG*`, `*TWANG*`, `*THWACK*`, `*OOF*`, `*BONK*` with damage and bearings), dashed trajectory lines, in-flight projectile glyphs (`➳`), porcupine shaft bristles, and skip hint (`[SPACE / ENTER / ESC TO SKIP]`).
   - **Post-Mortem Card**: Forensic card beneath `UNHORSED`: `FORENSIC: <N> hits from [<bearings>] · <flavor> · Overkill +<HP>`.

## 2. Verification & Test Suite

- **Harness**: `tools/v1117_harness.mjs` — All 6 test suites passed cleanly:
  1. High Scores initials entry, canvas stack restore, and 1-indexed plane depth.
  2. Non-fatal transit damage floors (deadfall & rift clamping to $\ge 1$ HP).
  3. Arrival grace corridors, hostile clearing, and stride turn suppression.
  4. 8-way compass headings from true relative attacker vectors.
  5. Forensic evaluation and authentic hit recording for one-sided fatal volleys.
  6. 3D depth ballistic projection selfCheck (`depth3d.js`).
- **Battery**: `tools/battery.sh _out/battery-v1117` — `91 ok / 0 not` across all 91 test suites, parity kernels (Zig, C, Odin, WebAssembly), 137 module self-checks, and audits.
- **Line Count**: `tools/linecount.py` updated `live/src/linecount.js` — 218,627 JS lines, 1,051,750 hand-written code lines.
- **ASAR Integrity**: `_out/verify_asar_v1117.py` verified all 11.17 markers within the packaged `app.asar`.
- **Probe**: Desktop executable launched in probe mode and cleanly exited with version `11.17.0`.

## 3. Shipped Artifacts & Release Receipt

Shipped via `tools/ship.sh 11.17` (receipt `_out/release-v11_17.sha256`):
- `bde194a38b2551de99bf0c82ee1eed2662d5a59094864989a4eda392aab188b7` `rider-of-the-nine-planes-v11_17-itch.zip` (243.2 MB, 480 files)
- `871e47438481ae2a1463c6b5397b1ba74e2b0e0cd7b4d90a8a23ba72645408d7` `rider-of-the-nine-planes-v11_17-win-unpacked.zip` (629.2 MB, 178 files)
- `f2fa1b63f69dbc23c4cd4bd1bd57e8e426c279c68c80971ecca7b1f99aae738b` `rider-of-the-nine-planes-v11_17_ARCHIVE_FULL.zip` (1027.5 MB, 3566 files)
- `8c1410c7fba496a85e7f1b04e4ce137600ea4facf20fb1681cf2e4e22004688f` `rider-of-the-nine-planes-v11_17_FULL.zip` (272.2 MB, 835 files)
- `5794464e8fe0940c63a8d13a5d26d9cab80212629696a44f138fbf605989a40e` `riders-of-the-nine-planes-v11_17-win64.exe` (530.5 MB)
- `5794464e8fe0940c63a8d13a5d26d9cab80212629696a44f138fbf605989a40e` `dist-desktop/RidersOfTheNinePlanes-v11.17.0-win64.exe` (530.5 MB)

