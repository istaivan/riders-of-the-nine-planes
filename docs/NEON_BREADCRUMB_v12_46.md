# Riders 12.46 breadcrumb: flying dragons, fielded tails, tail-tip spikes, projection alignment & shelf heads

Gemini 4 Neon, 2026-11-19. Continues directly from v12.45 (`docs/NEON_BREADCRUMB_v12_45.md`).

## 1. Researched Flying Dragons (`V1246_FLYING_DRAGONS`, `live/src/dragons.js`)
Closed `V1227_SOON_FLYING_DRAGONS` using verified public-domain heraldry/bestiary and SRD taxonomy (`TAXONOMY`):
- **Arthur Charles Fox-Davies, *A Complete Guide to Heraldry* (1909, PD):** Dragon (4 legs + 2 membrane wings, flies), Wyvern (2 hind taloned legs + 2 membrane wings + barbed stinger tail, flies), Lindworm (2 forelegs or 0, wingless, walks), Drake (4 legs, wingless, walks), Wyrm (0 legs, wingless, crawls).
- **Edward Topsell, *The History of Four-Footed Beasts and Serpents* (1607–1608, PD) & heraldry:** Amphiptere (*amphi-pteron*, 0 legs + 2 feathered wings, flies).
- **D&D 3.5e/5e SRD (*True Dragon*, *Wyvern*, *Salamander*):** True Dragon flies/breathes/tail-sweeps; Wyvern flies, grabs with 2 talons (*Improved Grab*), and delivers a venomous barbed tail sting (no breath); Salamander is a grounded wingless reptilian tail-slapper.

Added five original winged dragon species (`DRAGON_ENEMIES`, merged into `ENEMIES` & home `PLANES` in `live/src/data.js`, leaving `MOUNTS.length` locked at `96`):
- `ashwyvern` (*the Kiln Wyvern*, ember, `fire`/`caverns`, 2 talons + venomous sting, no breath)
- `rimewyvern` (*the Crag Wyvern*, rime, `frost`/`salt_shallows`, 2 talons + venomous sting, no breath)
- `aetheramphiptere` (*the Brass Amphiptere*, aether, `nodes`/`gilded_approach`, 0 legs + feathered wings + breath + tail slap)
- `umbradragon` (*the Eclipse Dragon*, umbra, `shadow`/`seal`, 4 legs + membrane wings + breath + tail sweep)
- `verduredragon` (*the Canopy Dragon*, verdure, `verdant`, 4 legs + membrane wings + breath + tail sweep)

Wired across `cutaway.js`, `beastforms.js` (registering all 7 wingbeat frames `~up..~stoop` for `form-dragon`, `form-wyvern`, `form-amphiptere`, plus fixed English `"the X of Y"` head-noun parsing so *the Drake of Every Filing* casts as `form-drake`), `mounttraits.js` (drakes/wyrms/lindworms stay grounded), `skyfight.js` (breath & wyvern talon-grab), `wingrig.js` (2D wings step aside for 3D winged dragons), and `game.js`/`monstermodels.js`. Knob `setFlyingDragons(false)` = 12.45.

## 2. Shelf Recipes, Textured Shelf Heads & Visual Sculpt Clamp (`V1246_SHELF_HEADS`, `V1246_SCULPT_CLAMP`)
- Added 4 shelf recipes (`dragon`, `wyvern`, `amphiptere`, `salamander`) to `live/polyasset/forms/recipes.json` (all passing `bodykit.check` with 0 problems across every wing frame; existing `drake`/`manticore` untouched, `bodykit.VERSION` kept at `'1.41.0'`). All 19 plane salamanders now cast as `form-salamander` instead of tailless `form-frog`.
- **`V1246_SHELF_HEADS` (`live/polyasset/forms/bodykit.js`):** Gives `M.head` `scallopTex(T, c.mid, c.high, c.light)` when `!P.head` so eagle/bird/dragon/wyvern/amphiptere shelf heads carry scalloped texture matching `truebodies.js` while `manticore`'s flat human face (`P.head`) remains smooth.
- **`V1246_SCULPT_CLAMP` (`live/src/beastforms.js`):** Caught during visual inspection of `_out/neon-v1246/shots/00-01-dragon-shelf-sheet-ok8of8.png`. `beastforms.finish()` displaced every sphere — including tiny `r=0.012` glowing eyes and `r=0.015` brow ridges — by `FINISH.mass * h` (`0.14` on raised-wing `~up` frames), inflating dragon/wyvern/amphiptere brow spheres into cartoon goggles. Clamped sphere displacement to skip `glowing` and `minS < 0.03` spheres and bound `|d| <= minS * 0.32`. Visually verified clean in `_out/neon-v1246/shots2/`.

## 3. Fielded Tail-Slappers, Tail-Tip Spikes & 3D Monster Tails (`V1246_TAIL_FIELD`, `V1246_TAIL_TIP`, `V1246_MONSTER_TAILS`)
- **`V1246_TAIL_FIELD` (T4, `live/src/tailstrike.js`):** Keeps `TAILED` at exactly 8 mounts and adds `setMonsterTail(false)` knob for fielded plane monsters: `dragon`/`wyrm` → `sweep`, `wyvern` → venomous barbed `sting` (`1.5s` slow + `snap` pose), `drake`/`amphiptere`/`salamander` → `slap`.
- **`V1246_MONSTER_TAILS` (`live/src/tailstrike.js`, `live/src/monstermodels.js`, `live/src/game.js`):** Exports `kitPoseOf(u, now)` and passes `cast.tailPose` + `cast.bodyFrame` into `monstermodels.paint`/`paintPose` so fielded dragons, wyverns, drakes, and salamanders lash their 3D tails and beat their 3D wings live on the battlefield.
- **`V1246_TAIL_TIP` (T3, `live/src/tailspikes.js`, `live/src/battlefield.js`):** Measured the snapped manticore tail tip via `KIT.tipOf(THREE, builtManticoreSnap)` = `[0.000, 0.919, -0.181]`. `rangedTick` launches manticore spikes from `tipOrigin(u, ox, oz, g)` (`y0`, `tailTip: true`) and the volley renderer interpolates from the elevated tail tip down to target height. Knob `setTailTip(false)` = 12.45.

## 4. Glyph/Canvas Projection Alignment & `disorderUntil` Measurement (`V1246_PROJECTION_ALIGN`, `V1246_DISORDER_MEASURED`)
- **`V1246_PROJECTION_ALIGN` (`live/src/battlefield.js`, `live/src/skyfight.js`, `live/src/game.js`):** Measured the 12.29 `1.600x` glyph-vs-canvas lift divergence: `battlefield.project()` integer-rounds `sy`, collapsing a `1.4`-unit man at `z=0` from `24.6 px` to `1 cell = 16 px` while `SKY.liftPx` divided by `MAN = 1.6` (`30.0 px` vs glyph `48.0 px`, ratio `1.600`). Added continuous unrounded `BF.projectLiftPx()` + `SKY.exactLiftPx()` (`53.9 px`, within `0.37` cells of glyph `48.0 px`, visually verified with aligned banners and zero detachment in `_out/neon-v1246/shots2/01-02-*.png`). Knob `setExactLift(false)` = 12.45.
- **`V1246_DISORDER_MEASURED` (`live/src/skyterror.js`):** Re-measured `disorderUntil` vs `_openUntil` with `SCATTER.push = 0`: both produce bit-for-bit identical results (`20.10 s`, `2258 men`, `257 grabbed`), proving 12.30's `23.0 s` difference was `SCATTER.push = 3.0`, not `disorderUntil`. Kept `_openUntil` for clean knob isolation and closed the carried question.

## 5. Records
- New module: `live/src/dragons.js` (also at `_out/neon-v1246/proposed/dragons.js`).
- Grafts: `_out/graft_v1246_recipes.py`, `_out/graft_v1246_dragons.py`, `_out/graft_v1246_tails_proj.py`, `_out/graft_v1246_sculpt_clamp.py`, `_out/graft_v1246_stamp.py`, `_out/graft_v1246_record.py`.
- Harness: `tools/v1246_harness.mjs` (6 gates, all green ON and knob-OFF).
- Visual tour: `_out/neon-v1246/dragon_tour.js` → `_out/neon-v1246/shots2/` (all 3 PNGs visually inspected).
- Verifier: `_out/verify_asar_v1246.py`.
