# Riders 12.45 breadcrumb: panning optimization sweep, battle twin count, framing tour & viewport clip

Gemini 4 Neon, 2026-11-19. Continues directly from v12.44 (`docs/NEON_BREADCRUMB_v12_44.md`).

## 1. Total War Panning Optimization Sweep (`V1245_PAN_OPT`)

Measured first with a deep per-stage muted-Electron profiler (`_out/neon-v1245/pan_probe.js`): on v12.44, still frames were already fast (`5.6–6.5 ms/f`), but active panning/orbiting still cost `57.6 ms/f` (humans) and `61.8 ms/f` (beasts, `sold = 30.1 ms/f` at `4.0` WebGL renders/f).

### Root causes measured & fixed (all behind `BATTLEOPT.setOpt(false)`):
1. **`V1245_WEBGL_VIEWPORT` (`live/src/monstermodels.js`):** `renderSprite` / `renderGroupSprite` called `renderer.setSize(W, H, false)` on every cache miss, destroying and reallocating the antialiased WebGL drawing buffer in ANGLE/Chromium (~10–20 ms per miss). Replaced with a grow-only `512x512` backing canvas using `setViewport(0, 0, W, H)` + `setScissor(0, 0, W, H)` + bottom-left source copy (`srcY = _glH - H`).
2. **`V1245_DEFORM_FAST` (`live/src/monstermodels.js`):** Replaced per-vertex `Vector3.applyMatrix4(matrixWorld)` + `applyMatrix4(inv)` on 30k-triangle meshes with the exact affine identity `inv * (wp + [0, dy, 0]) == orig + dy * invColY` and 45-deg heading buckets.
3. **`V1245_RAMP_LUT` (`live/src/monstermodels.js`):** Cached 256-entry `Uint8Array(768)` RGB lookup table per `(calId, ramp.key)`, applied in-place on `willReadFrequently` canvas (no extra canvas allocation or float band-search per pixel).
4. **`V1245_GROUND_SURFACE` (`live/src/game.js`):** Stopped reassigning `surface.width = fieldW; surface.height = fieldH` when reusing a same-size cached ground canvas in `paintGreatFieldGround`.
5. **`V1245_RAY_FAST` (`live/src/battlefield.js`), `V1245_CIVIL_NOBLUR` (`live/src/civilbuildings.js`), `V1245_RELIEF_TILE_LOD` (`live/src/fieldrelief.js`):** Hoisted `heightAt` + `hScale` and air-ceiling skip in `steepCell`; baked `EXPOSURE` brightness once into cached civil sprites so undamaged houses skip per-frame `ctx.filter`; skipped washed tile transform+drawImage on sub-10px horizon quads.

### Measured Electron results (`12.43 -> 12.44 -> 12.45`)
| Scenario | 12.43 Baseline | 12.44 | **12.45** | Total Speedup vs 12.43 |
|---|---:|---:|---:|---:|
| **H-STILL** | `26.2 ms/f` | `5.6 ms/f` | **`5.5 ms/f`** | **4.8x** |
| **H-PAN** | `124.3 ms/f` (max `656 ms`) | `57.6 ms/f` (max `140 ms`) | **`28.3 ms/f`** (max **`84 ms`**) | **4.4x** (7.8x lower spike) |
| **B-STILL** | `42.2 ms/f` | `6.5 ms/f` | **`5.7 ms/f`** (max **`20 ms`**) | **7.4x** |
| **B-PAN** | `146.1 ms/f` (max `566 ms`) | `61.8 ms/f` (max `215 ms`, `sold 30.1 ms`) | **`32.0 ms/f`** (max **`133 ms`**, **`sold 5.8 ms`**) | **4.6x** (4.3x lower spike) |

## 2. Battle Twin Count (`V1245_TWIN_COUNT`, `live/src/generalship.js`)
Closed the v12.42 carried defect: `plan()` previously froze `menA0`/`menB0` before `reliefWatch` added relief contingents (causing negative losses when relief arrived) and subtracted `armyMen()` which ignores routed units (booking every surviving runner of a broken line as dead). Now `menA0`/`menB0` sum every fielded unit's `men0` (including arrived relief) and `lossA`/`lossB` count `max(0, fielded - sum(max(0, u.men)))`. Knob `setTwinCount(false)` restores 12.44.

## 3. Framing Camera Tour & Visual Fixes (`V1245_FIELD_CLIP`, `V1245_SKY_HUD_STACK`)
Ran `_out/neon-v1245/framing_tour.js` in muted Electron (`shots_tour`, `shots_tour2`) and visually inspected all six owed views: Sky Castle (cloud deck + chasm span), ridge composite capital, moat ring, mountain terraces & abutment, Pyrelisk pose-on-identity (`5/5`), and mount postures with seated riders. Inspection caught two real UI defects, both fixed in `live/src/game.js`:
- **`V1245_FIELD_CLIP`:** Tall ridge/water castles had no viewport clip and bled upward over the top battle header banner; world-space painters are now clipped to `(0, top, W, fieldH)` with the siege/river/locale HUD bars drawn cleanly above.
- **`V1245_SKY_HUD_STACK`:** On Sky Castles (both `bf.siege` and `bf.river` active), `drawRiverBar` drew at `top + 12` right on top of `drawSiegeBar`; it now stacks at `top + 34` when `bf.siege` is present.

## 4. Records
- Grafts: `_out/graft_v1245_pan_opt.py`, `_out/graft_v1245_field_clip.py`, `_out/graft_v1245_sky_hud.py`, `_out/graft_v1245_stamp.py`, `_out/graft_v1245_record.py`.
- Harness: `tools/v1245_harness.mjs` (5 gates).
- Tour & profiler: `_out/neon-v1245/pan_probe.js`, `_out/neon-v1245/framing_tour.js`, `_out/neon-v1245/shots_tour2/`.
- Verifier: `_out/verify_asar_v1245.py`.
