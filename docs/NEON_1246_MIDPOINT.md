# Riders 12.46 midpoint

Gemini 4 Neon, 2026-11-19. 12.46's record is `docs/NEON_BREADCRUMB_v12_46.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.46
- [x] **Researched Flying Dragons (`V1246_FLYING_DRAGONS`, `live/src/dragons.js`):** Closed `V1227_SOON_FLYING_DRAGONS` with Fox-Davies (1909), Topsell (1608), and SRD 3.5e/5e taxonomy. Added 5 winged dragon species (`ashwyvern`, `rimewyvern`, `aetheramphiptere`, `umbradragon`, `verduredragon`) across planes while walking drakes/wyrms/lindworms stay grounded and `MOUNTS.length` stays at `96`. Added 4 shelf recipes (`dragon`, `wyvern`, `amphiptere`, `salamander`) with full 7-frame wingbeats (`~up..~stoop`); fixed `"the X of Y"` head-noun parsing so *the Drake of Every Filing* casts as `form-drake`, and recast all 19 plane salamanders from `form-frog` to `form-salamander`.
- [x] **Textured Shelf Heads & Sculpt Clamp (`V1246_SHELF_HEADS`, `V1246_SCULPT_CLAMP`):** Scalloped head texture in `bodykit.js` matching `truebodies.js` (keeping `manticore`'s smooth human face). Muted-Electron visual inspection of the 8-body contact sheet caught `beastforms.finish()` inflating tiny eye/brow spheres on raised-wing frames; clamped and visually verified clean in `_out/neon-v1246/shots2/`.
- [x] **Fielded Tail-Slappers, Wyvern Sting, Tail-Tip Spikes & 3D Monster Tails (`V1246_TAIL_FIELD`, `V1246_TAIL_TIP`, `V1246_MONSTER_TAILS`):** Closed T4 (dragons/wyrms sweep, wyverns sting with 1.5s venom slow + `snap` pose, drakes/amphipteres/salamanders slap, wired live into 3D `cast.tailPose`) and T3 (manticore tail spikes now launch from measured snapped tail tip `[0, 0.919, -0.181]` instead of unit centre).
- [x] **Glyph/Canvas Projection Alignment & `disorderUntil` Measurement (`V1246_PROJECTION_ALIGN`, `V1246_DISORDER_MEASURED`):** Fixed the 12.29 `1.600x` glyph-vs-canvas altitude mismatch via continuous `BF.projectLiftPx` (`30.0 -> 53.9 px` vs glyph `48.0 px`, aligned banners verified visually). Measured `disorderUntil` vs `_openUntil` with `SCATTER.push = 0` (bit-exact `20.10 s`, `2258 men`, `257 grabbed`), closing the carried 12.30 question.

## Next, in Douglas's order
- [ ] **Douglas on itch (12.43–12.46):**
  - Flying dragons in battle (Eclipse/Canopy Dragons, Kiln/Crag Wyverns with talons & barbed sting, Brass Amphipteres on feathered wings), aligned flyer banners, fielded tail lashes, manticore tail-tip spikes.
  - Total War battle smoothness (12.44–12.45 still & pan), Sky Castle HUD stacking, ridge-castle header clip.
  - 12.43 checks: corner X mid-fight -> Z summary -> second X leaves; plane hosts as monsters; house beasts in livery + standard; griffon/roc runs & rallies; ogre/elephant throws.
  - 12.39–12.41 checks: Material section gates, early moongates, ridge composite, postures, bridges, oaths, obsolete orders, SOULS line.
- [ ] **Aura's bodies for the 12.43 forms' shapes:** `docs/AURA_FORMS_TODO_v1243.md` (18 prompt cards + one-line swaps).
- [ ] **Decision still open from 12.42:** may an attacker call a siege assault off before A?
- [ ] **Still carried (agent-owned next candidates):**
  - Eight-heading stills (L1) and shelf gaps (remaining low-priority polish items from `docs/DEFERRAL_LEDGER.md`).

## Release records
Battery: `_out/battery-v1246/SUMMARY`. Ship: `_out/ship-v12_46/SHIP_STATUS.txt`. Receipt: `_out/release-v12_46.sha256`. Nothing uploaded; Douglas uploads.
