# Riders 12.47 breadcrumb: L1 8-heading rotation audit, monster facing & chirality, 2D wing depth, sky occlusion & 12 shelf-gap bodies

Gemini 4 Neon, 2026-11-19. Continues directly from v12.46 (`docs/NEON_BREADCRUMB_v12_46.md`), closing the final two agent-owned carried concerns (**L1 eight-heading stills** and **shelf gaps**).

## 1. L1 Eight-Heading Visual Tour & Three Rotation/Visibility Bugs Fixed
Ran a muted-Electron 8-heading (`0°..315°` step `45°`) overlay tour (`_out/neon-v1247/rotate8_tour.js`, baseline in `shots_l1_before/`, verified in `shots_l1_final/`) on the Dusk-Bat (`true-giantbat`), Pegasus (`mount-winged`), Djinn (2D procedural wings), and wheeling/routing Eclipse Dragon (staged monster). Visual inspection caught three real defects:

1. **`V1247_MONSTER_FACING` & `V1247_MONSTER_CHIRALITY` (`live/src/monstermodels.js`, knob `setMonsterFacing(false)` = 12.46):**
   - Baseline Shot 3 showed all 4 wheel/rout headings (`0°/90°/180°/270°`) of the staged Eclipse Dragon pixel-identical because `monstermodels.paint()` and `paintPose()` ignored `u.heading` and only read `u.dir < 0`.
   - After wiring `u.heading`, visual inspection of `shots_l1_after/02-03-l1-djinn-and-dragon-wheel.png` caught the chirality inversion between left-handed `battlefield.project` (`rx = sin(u.heading - cam.heading)`) and right-handed Three.js (`dot(+z, R) = -sin(H)`). Fixed via `H = u.heading - cam.heading + PI - modelYaw(id)` (verified across all 64 `(8×8)` heading pairs in `v1247_harness.mjs` and visually confirmed in `shots_l1_final/02-03-l1-djinn-and-dragon-wheel.png`: `0°` away, `90°` right/East, `180°` front, `270°` left/West).
2. **`V1247_SKY_OCCLUSION` (`live/src/skyfight.js` + `live/src/game.js`, knob `setSkyOcclusion(false)` = 12.46):**
   - Baseline Shots 1–2 revealed airborne Dusk-Bats and Pegasi vanishing (`m3d=0` at `90°/135°/180°/225°`, `1/5` at `270°`) during 360° camera rotation because `game.js:35596` tested `STEEP.hidden` and screen bounds at ground height `gh + manH` instead of airborne altitude `gh + manH + airAlt`.
   - Exported `SKY.skyAltitudeOf(u, t)` (`V1247_SKY_ALT_EXPORT`) and tested both `pAir` screen bounds and `STEEP.hidden(..., gh + manH + airAlt, wz)`. Visually verified in `shots_l1_final/`: `m3d=5/5` across `0°/45°/90°/180°/270°/315°` (and `5` Dusk-Bats / `3` Pegasi at `225°`).
3. **`V1247_WINGS_DEPTH` (`live/src/skyanim.js` + `live/src/game.js`, knob `setWingsDepth(false)` = 12.46):**
   - Upgraded `paintWings(ctx, u, k, t, x, y, hPx, view, only = 0)` to split oblique (`|sin(view)| >= 0.15`) 2D procedural wings into far (`only = -1`, behind body) and near (`only = +1`, in front of body and shifted lower by `|sin(view)| * mH * 0.10`), using exact camera-frame projection `rx = wSide * cos(view)`, `rz = wSide * sin(view)` across all 4 quadrants. Dead-behind/front draws both behind (`only = -1`); `only = 0` remains backward compatible.

## 2. Shelf Gaps (`V1247_SHELF_GAPS`, `V1247_LEVIATHAN_FEET`)
Measured all 3,275 plane enemies cast as beasts (`_out/claude-v1247/shelf_gaps_probe.mjs`) alongside `FORMS_GAPS.md` (34 DPS games):
- **12 new shelf recipes** added to `live/polyasset/forms/recipes.json` (total `32 -> 44` recipes, keeping `bodykit.VERSION = '1.41.0'` and all 32 prior recipes untouched; all 12 pass `bodykit.check(THREE, r)` with `0` problems and were visually verified on the 4×3 contact sheet `_out/neon-v1247/shots_l1_final/03-04-shelf-gaps-12bodies-ok12of12.png`):
  - `squirrel` (`FORMS_GAPS` #1, 18 games), `moth` (#11, 8 games, 24 Riders enemies, 7-frame wings), `raven` (#12, 8 games, 12 Verdure shrikes + corvids, 7-frame wings), `leviathan` (#13, 7 games, `hoarlevian`, fluke tail rig), `crab` (#16, 6 games, 8 legs + raised pincers), `camel` (#18, 6 games), `hare` (#19, 6 games, `hare` & `grasswrit`), `goat` (#20/#29/#39, `tithesheep` & horned bovids), `swan` (#30/#37, waterfowl distinct from raptors, 7-frame wings), `hydra` (#32, 3 heads + spade tail rig, `stairhydra`), `scorpion` (#35, 8 legs + pincers + arched barbed stinger tail rig), and `gargoyle` (14 Umbra enemies, 7-frame membrane wings).
- **Bestiary casting & tail wiring (`live/src/beastforms.js`, `live/src/dragons.js`):**
  - Expanded distinct fielded bodies from `36 -> 47` (`v1243_harness` gate 3: `3,275/3,276` plane enemies cast as their own bodies, only `brigand` as men).
  - Direct head-noun matches rose **`1,269 -> 1,615` (+346)** and random arcana pool fallbacks dropped **`1,486 -> 1,360` (-126)**; upgraded English prepositional head-noun parsing (`of|with|who|that|in|under`) rescuing *the Hare With a Writ* (`grasswrit -> form-hare`), *the Tithe-Sheep* (`tithesheep -> form-goat`), 12 shrikes (`-> form-raven`), 14 gargoyles (`-> form-gargoyle`), 24 moths (`-> form-moth`), `hoarlevian -> form-leviathan`, `stairhydra -> form-hydra`, `dove -> form-swan`, plus pool rescues (`larva`/`slug`/`snail`, `drone`/`swarm`/`stinger`, `juggernaut`, `reaper`, `badger`, `flea`).
  - Wired `form-moth`, `form-raven`, `form-swan`, `form-gargoyle` into `DRAGONS.WINGED_FORMS` and `scorpion` (`sting`), `hydra` (`slap`), `leviathan` (`sweep`) into `DRAGONS.monsterTailOf` / `tailstrike.js`.

## 3. Records
- Grafts: `_out/graft_v1247_rotation.py`, `_out/graft_v1247_shelf_gaps.py`, `_out/graft_v1247_leviathan_feet.py`, `_out/graft_v1247_sky_alt.py`, `_out/graft_v1247_chirality.py`, `_out/graft_v1247_stamp.py`, `_out/graft_v1247_record.py`.
- Harness: `tools/v1247_harness.mjs` (5 gates, all green ON and knob-OFF).
- Visual tour & probes: `_out/claude-v1247/shelf_gaps_probe.mjs`, `_out/neon-v1247/rotate8_tour.js` → `_out/neon-v1247/shots_l1_before/` & `shots_l1_final/` (all 4 final PNGs visually inspected).
- Verifier: `_out/verify_asar_v1247.py`.
