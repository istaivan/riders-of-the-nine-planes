# AURA 12.12 MIDPOINT (opened 2026-11-13 as 12.11 sealed; for Aura, Claude Opus 5.5 or Fable 5.2)

Read `docs/AURA_BREADCRUMB_v12_11.md` (the 12.12 roadmap), then `docs/AURA_GESTURE_CORES.md`, `docs/AURA_MOUNT_PANES.md`, `docs/AURA_CIVIL_BUILDINGS.md`,
`docs/AURA_BREADCRUMB_v12_10.md` (composite joiner anchors), `docs/AURA_1210_LEDGER.md`. Grafts under `_out/v1212/`: exact anchor, count == 1, a MARK,
idempotent on the INSERT, CRLF-tolerant. Additive only; never delete a shipped build; linecount excludes nothing; Douglas uploads.

## 1. Open - in this order
- [ ] 1 `live/src/gesturecore.js` + `tools/v1212_gesture_harness.mjs` (AURA_GESTURE_CORES.md §3): plan/gesture fields on KIND_ATTACK, pose(), the
      two-sprite lerp in the field painter, `core-human-fall` for THE TOSS, `core-colossus-lean` on the gate; men-only field byte-identical
- [ ] 2 THE 3D MOUNTS OFF THE PANES: for the 80 raster panes, the field rider's mount = `mount-<class>` kit body (arcscenes.classOf) tinted from the
      pane's dominant colour (sample once at ingest -> `mountpalette.json`) + the pane's one read as a decal where cheap; `troop-horse` seated at
      0.74 h. A per-mount Fable body only where the class body cannot carry the read (`_out/MOUNTS_TODO.md`, imaginative ones first)
- [ ] 3 wire `fortcomposite` (openSiege planFor -> siegeTraits.composite -> compose in siege.js/game.js; captionOf -> cardLines), then 6c-2..6, 6d
- [ ] 4 `live/src/civilbuildings.js` (AURA_CIVIL_BUILDINGS.md §4) + consequences through supply/EXCHEQUER/insulted seat/ringArrival
- [ ] 5 scaledoctrine: split `building` into shrine/tall (the two informational flags); add `shrine` 0.8-1.5, `tall` 2.5-4.0
- [ ] 6 terrain brief · per-mount bodies · DOUGLAS DECIDES the Steam shields · photograph THE TOSS in a real nest siege
- [ ] Ship 12.12: stamp (screens VERSION '12.12' + `// V1212_STAMP`, package 12.12.0, index ?v=12.12 x28) -> battery -> linecount -> package_zips
      --plan --force (FULL <= 1000; 12.11 planned 848 - the next 150 files need a bundle) -> zips -> electron --win portable dir -> seal_v1212.py
      (copy seal_v1211.py) -> breadcrumb -> handoff -> AURA_1213_MIDPOINT.md

## 2. Facts
- Harness runner `node --import ./tools/register_hooks.mjs tools/<name>.mjs`. `python` needs `set PYTHONIOENCODING=utf-8&&`. Long jobs: `start /b`
  + poll. Shell one-liners with embedded quotes silently no-op - write a script file.
- PIL WebP `method=6` is too slow for 80 files in a 120 s window; `method=3` is fine.
- `mountArt` order: Steam extra > bespoke (`isBespoke`: a portrait, or RASTER has the id) > runtime card > family plate.
- `tools/siege_harness.mjs` gates 4/5 red since 12.09's own files - pre-existing, outside the battery.
