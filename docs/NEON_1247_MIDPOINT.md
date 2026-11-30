# Riders 12.47 midpoint

Gemini 4 Neon, 2026-11-19. 12.47's record is `docs/NEON_BREADCRUMB_v12_47.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.47 (Closes ALL Remaining Agent-Owned Carried Concerns)
- [x] **L1 Eight-Heading Visual Tour & Rotation Fixes (`V1247_MONSTER_FACING`, `V1247_MONSTER_CHIRALITY`, `V1247_WINGS_DEPTH`, `V1247_SKY_OCCLUSION`):** Captured and inspected muted-Electron 8-heading (`0°..315°`) sheets of Dusk-Bat, Pegasus, Djinn, and wheeling Eclipse Dragon (`_out/neon-v1247/shots_l1_final/`). Fixed three defects caught visually:
  1. Staged monsters & flying dragons now rotate with `u.heading` in `monstermodels.paint`/`paintPose` with true right-handed Three.js chirality (`H = u.heading - cam.heading + PI - modelYaw`, verified across all 64 heading pairs; `setMonsterFacing(false)` = 12.46).
  2. Airborne flyers now check hill occlusion (`STEEP.hidden`) and screen bounds at airborne height `gh + manH + airAlt` instead of ground shadow height, eliminating disappearing Dusk-Bats/Pegasi during 360° camera orbits (`setSkyOcclusion(false)` = 12.46).
  3. 2D procedural wings (`skyanim.paintWings`) now split into far (`-1`, behind body) and near (`+1`, in front of body & lower) passes when viewed obliquely across all 4 quadrants (`setWingsDepth(false)` = 12.46).
- [x] **Shelf Gaps (`V1247_SHELF_GAPS`, `V1247_LEVIATHAN_FEET`):** Added 12 verified `bodykit.js` shelf recipes (`squirrel`, `moth`, `raven`, `crab`, `camel`, `hare`, `goat`, `swan`, `hydra`, `scorpion`, `gargoyle`, `leviathan` — shelf `32 -> 44`, 0 `bodykit.check` problems, visually inspected on 4×3 contact sheet). Expanded fielded monster bodies `36 -> 47`, lifted direct head-noun casting `1,269 -> 1,615` (+346), cut random pool fallbacks `1,486 -> 1,360` (-126), rescued `grasswrit`, `tithesheep`, 12 shrikes, 14 gargoyles, 24 moths, `hoarlevian`, `stairhydra`, and `dove`, and wired scorpion/hydra/leviathan 3D tails into `tailstrike.js`.

## Remaining Open Items (Require Douglas or Aura)
- [ ] **Douglas on itch (12.43–12.47):**
  - 12.47: 360° camera orbit around Dusk-Bat / Pegasus / Djinn (airborne visibility over hills, 2D near/far wing depth), wheeling/routing dragons & plane monsters, and the 12 new bestiary forms (moths, shrikes/ravens, gargoyles, hares, goats/sheep, hydras, leviathans, etc.).
  - 12.46: Flying dragons (Eclipse/Canopy Dragons, Kiln/Crag Wyverns with talons & barbed sting, Brass Amphipteres on feathered wings), aligned flyer banners, fielded tail lashes, manticore tail-tip spikes.
  - 12.44–12.45: Total War battle smoothness (still & pan), Sky Castle HUD stacking, ridge-castle header clip.
  - 12.43: corner X mid-fight -> Z summary -> second X leaves; plane hosts as monsters; house beasts in livery + standard; griffon/roc runs & rallies; ogre/elephant throws.
  - 12.39–12.41: Material section gates, early moongates, ridge composite, postures, bridges, oaths, obsolete orders, SOULS line.
- [ ] **Aura's bodies for the 12.43 forms' shapes:** `docs/AURA_FORMS_TODO_v1243.md` (18 prompt cards + one-line swaps).
- [ ] **Decision still open from 12.42:** may an attacker call a siege assault off before A?

## Release records
Battery: `_out/battery-v1247/SUMMARY`. Ship: `_out/ship-v12_47/SHIP_STATUS.txt`. Receipt: `_out/release-v12_47.sha256`. Nothing uploaded; Douglas uploads.
