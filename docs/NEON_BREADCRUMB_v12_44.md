# Riders 12.44 breadcrumb: Total War battlefield optimization sweep

Gemini 4 Neon, 2026-11-19. First sealed Claude Opus 5.5's in-progress **v12.43** (battery `230 ok / 0 not`, `SHIP DONE v12.43 (9/9)`, receipt `_out/release-v12_43.sha256`), then carried forward directly into **v12.44** per Douglas's request ("we're going to need an optimization sweep of total war battles in general after this because it does stutter already even with simplified humans, the monsters will slow it way down unless something is done").

## 1. Measured baseline in Electron (`_out/neon-v1244/perf_probe.js`)

Before changing a single line, a muted-Electron frame profiler measured `drawGreatField` and each sub-stage across 4 scenarios (30 frames each after warm-up):

| Scenario | 12.43 Before | 12.44 After | Speedup |
|---|---:|---:|---:|
| **H-STILL** (humans, still camera) | `26.2 ms/f` (`max 52ms`, `oth 21.6ms`, `pic 86.4ms`) | **`5.6 ms/f`** (`max 23ms`, `oth 2.8ms`, `pic 6.0ms`) | **4.7x faster** |
| **H-PAN** (humans, panning + orbiting) | `124.3 ms/f` (`max 656ms`, `gnd 24.4ms`, `oth 95.8ms`, `ren 3.1/f`) | **`56.8 ms/f`** (`max 171ms`, `gnd 10.5ms`, `oth 43.9ms`, `ren 1.6/f`) | **2.2x faster** (3.8x lower max) |
| **B-STILL** (beasts, still camera) | `42.2 ms/f` (`max 72ms`, `sold 7.7ms`, `oth 30.0ms`, `pic 105.0ms`) | **`7.0 ms/f`** (`max 19ms`, `sold 1.6ms`, `oth 2.8ms`, `pic 6.0ms`) | **6.0x faster** |
| **B-PAN** (beasts, panning + orbiting) | `146.1 ms/f` (`max 566ms`, `gnd 26.7ms`, `oth 109.1ms`, `pic 143.1ms`) | **`57.3 ms/f`** (`max 191ms`, `gnd 11.9ms`, `oth 17.4ms`, `pic 12.4ms`) | **2.5x faster** (3.0x lower max) |

### Root causes measured
1. **`battlefield.js` `render()` raymarched every cell on every frame even when still** (`oth = 21.6–30.0 ms/f`, 85% of a still frame), and `steepCell` allocated a fresh `{ X, Z, rz, depth, y }` object on every ray step (~160k objects per panning frame).
2. **`monstermodels.js` `paintPose()` wasted WebGL renders and `getImageData`:** even when `POSE_IDENTITY && pose.deform` was true (the default since 12.38), it still ran `dominantOf(id, rest)` and `poseSprite(L.core, ...)` for every core layer and then discarded `drawn`. In addition, `SPRITE_CAP = 96` FIFO thrashed on multi-beast fields, and `phase` multiplied the WebGL cache 4x for a `0.02 rad` breath wobble.
3. **`civilbuildings.js` `spriteOf()`** quantized heading at `heading * 12` (4.7 deg) and height at `8px` with a 48-entry FIFO, causing `3.1` WebGL renders/frame and CPU `deformFrontEdge` spikes up to `656 ms` even on humans-only fields.
4. **`fieldrelief.js` `paintRelief()`** re-parsed 4 hex strings per quad (`9,216 parseInt` calls per panning frame) and drew off-screen quads.

## 2. What 12.44 builds (`V1244_BATTLE_OPT`)

All four optimizations are controlled by `BATTLEOPT.setOpt(false)` (`live/src/battleopt.js`) for exact 12.43 parity:
- **`V1244_GROUND_CELL_CACHE`** (`live/src/battlefield.js`, `_out/graft_v1244_foc_hoist.py`): caches static ground cells and `Float32Array` z-buffer per camera pose (animated fluid cells still update in O(#wet)); zero-allocation `steepCell` using module-level scratch.
- **`V1244_SPRITE_OPT`** (`live/src/monstermodels.js`): moves `POSE_IDENTITY && pose.deform` fast-path ahead of `dominantOf()` and `poseSprite()`; upgrades `sprites` (320) and `poseSprites` (384) to O(1) `Map` LRU; removes breath `phase` from WebGL `keyOf` (applied via 2D `ctx.rotate` in `paint()`); adds flat fast-path and 15-deg heading bucket to `deformFrontEdge`.
- **`V1244_CIVIL_CACHE`** (`live/src/civilbuildings.js`): 15-deg heading, 16px height buckets, 128-entry O(1) LRU.
- **`V1244_RELIEF_FAST`** (`live/src/fieldrelief.js`): `WeakMap` pre-parsed geology RGB triples + viewport quad culling.

## 3. Records
- Grafts: `_out/graft_v1244_battle_opt.py`, `_out/graft_v1244_foc_hoist.py`, `_out/graft_v1244_stamp.py`, `_out/graft_v1244_record.py`.
- New module: `live/src/battleopt.js` (copy in `_out/neon-v1244/proposed/battleopt.js`).
- Harness: `tools/v1244_harness.mjs` (5 gates, including cell-for-cell parity vs 12.43).
- Profiler & logs: `_out/neon-v1244/perf_probe.js`, `_out/neon-v1244/perf_after.log`.
- Verifier: `_out/verify_asar_v1244.py`.
