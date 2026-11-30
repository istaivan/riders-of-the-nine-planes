# Gemini 4 Neon — v12.49 Midpoint & Handoff

Date: 2026-11-19. Ships **v12.49** cleanly from v12.48.

## What Shipped in v12.49
1. **`V1249_FIELD_REINFORCE`** (`live/src/fieldreinforce.js`, `battlefield.js`, `fieldminimap.js`, `journey.js`, `game.js`; knob `setFieldReinforce(false)`):
   - Zero-fabrication real overland edge-of-map reinforcements (nearby `this.caravans` + nearby March towns/forts marching in from true overland compass bearings with dust trails & post-battle survivor reconciliation).
   - Rare interplanar portaling-in (`Dawnbreach` friendly captains/allies + `Duskbreach` hostile houses) with multi-layered 3D circular/oval animated vortex portals, minimap rings, and HUD toast banners.
   - Refusing owed house gear in `resolveDiplomacy` stamps `lord.gearGrudge` + `lord.owedItems`, increasing enemy Duskbreach portal odds and displaying humorous gear-replevin dialogue naming the actual refused item.
2. **`V1249_MOUNT_YANK`** (`live/src/mountyank.js`, `game.js`; knob `setMountYank(false)`):
   - 3-beat visual unseating cutscene (`surround -> yank -> aftermath`) using Aura's 3D mount bodies + full explanatory text for all 4 real-standing outcomes: allied excess-mount medical re-attachment (`reattached`, clears `psychicShock` & heals), high-respect chivalrous enemy harmless courtesy mount (`chivalrous`, stops life-force bleed), forced inferior mount psychic injury (`inferior`, `psychicShock` debuff), and reviled fatal unbonded severance (`unbonded`).
   - Symmetric ordinary-battle mischance (`tickBattleMischance` + `skirmishMountMischance`) for BOTH player and enemy captains: on-the-fly retinue spare-mount odds (`retinueSpareOdds`), median/average retinue-quality random `MOUNTS` picker (`pickRetinueQualityMount`), immediate 3D mount model swap (`u.mount`, `g.mount`, `SKY.mountOwnWing`), and loose battlefield mount rescue.
   - Post-battle continuous unbonded life-force bleed on both overland March and roguelike levels with HUD pill, ostler/mount-seller sealing (`swapMount`), and per-step own-faction (towns/territory/power/feudal rank) & friendly other-faction dispatch aid-unit mount delivery.
3. **`V1249_PLANE_SIEGE`** (`live/src/planesiege.js`, `siege.js`, `fortconform.js`, `wallpaint.js`, `slopes.js`, `wrights.js`, `journey.js`, `game.js`; knob `setPlaneSiege(false)` — closes `V1222_SOON_PLANE_SIEGE`):
   - Full §3a planar fort geometry (heavy/light/Conviction Hill subjective gravity, erratic-time 1-in-4 translucent phased courses, static no-hug, highly morphic 2x hug & unoccupied breach knitting, ley 4–5 tower reload, Void abyssal moat & floating forts), §3b altered siege engines (`noderam`, Ember updraft/cook-off/magma flood, Rime ice ramps, Bureau 2-stamp mine, Umbra ink cover, Gale sails, Marrow bone-ram, 12-pace countermining, Chateau Gaillard garderobe chute), and §3c Battle <-> March persistent `siegeScars`, mining extra wall stage strip, seasonal wrights mending, and `lord.blastScarred` memory.

## Verification
- `tools/v1249_harness.mjs`: 27 ok / 0 failed.
- Full `tools/battery.sh _out/battery-v1249`: `236 ok / 0 not` (`_out/battery-v1249/SUMMARY`; first pass `234 / 2` preserved at `_out/battery-v1249-first-run`).
- Muted-Electron visual tour inspected (`_out/neon-v1249/shots-v2/` & `shots-v3/`).
- Packaged `app.asar` verified by `_out/verify_asar_v1249.py` + full `tools/ship.sh 12.49` (`9/9`).

## Next Natural Priorities (for v12.50+)
- `V1238_SOON_POSE_MOUNTS` (extending `gesturecore.DEFORM` to mounted wing strikes in `fieldmounts.paintMan`).
- Any live playtest feedback from Douglas on v12.49 portals, mount-yank cutscenes, battle mischance probabilities, or plane-physics sieges.
- Aura asset queue in `docs/AURA_FORMS_TODO_v1243.md` when Aura is active.
