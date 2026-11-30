# AURA BREADCRUMB — v12.11 "THE PANES AND THE CORES" (Aura / Fable 5.1, 2026-11-13)

*Ratification release: everything generated after the 12.10 seal is now IN the zips and the codebase. Read with `docs/AURA_1212_MIDPOINT.md`
(what 12.12 starts with), `docs/AURA_GESTURE_CORES.md`, `docs/AURA_CIVIL_BUILDINGS.md`, `docs/AURA_MOUNT_PANES.md`. 12.10 stays sealed. Nothing
uploaded; Douglas uploads.*

**FOR THE SUCCESSOR (Claude Opus 5.5 / Fable 5.2, outside Aura):** no Aura tool is required for anything below. Every change is a Python
graft in `_out/v1211/` you can read; harnesses are `node --import ./tools/register_hooks.mjs tools/<name>.mjs`; the ship is
`_playbooks/AURA_PLAYBOOK.md` §5. Standing orders: additive only; never delete a shipped build; `linecount.py` excludes nothing; Douglas uploads.

## What 12.11 is
1. **THE 80 MOUNT PANES** (`live/assets/mount-<id>.webp`, V1211_RASTER_PANES). Douglas: the 2D mount panes were never meant to be geometric
   silhouettes — "as good as the Rosebud 2D assets" and "semantically match the text index of what creature the mount IS". Five 4×4 contact
   sheets were briefed cell by cell from each row's own id/name/arcana/colour, a second pass reshaped every figure into an animal's
   forequarters (withers, chest, forelegs — a mount, not an animal-person), and the slicer bound cell → row BY POSITION. `docs/AURA_MOUNT_PANES.md`
   indexes all 80 (id, name, arcana/gait/colour, file, sheet:cell, the brief it was painted to). The sixteen Rosebud busts are untouched (97 webps).
   Code: `mountcards.RASTER` + `portraitOf`, `isBespoke` true for the 80, `game.mountArt` returns `portraitOf` — so the title shuffle, Company
   page, jousting courses, arc cutscenes and the Unmaking skeleton all pick them up through the one `mountArt`. The 12.09 runtime card stays the
   fallback. Sheets kept in `_out/v1211/sheets/`.
2. **THE ASSET DROP RATIFIED** (generated post-12.10-seal, now shipped): manifest **37 → 66** bodies in `live/polyasset/models/` — six CIVIL
   BUILDINGS (`civil-*`), the TROOP KIT (`troop-foot/bow/horse`), TWENTY GESTURE CORES (`core-<plan>-<pose>`, nine body plans). None wired.
3. **V1211_SCALE_CLASSES** (the one stability fix): `scaledoctrine.js` gains `BAND.pose/building/mount/troop`, `PLAN_TALL`, `classOf(id)`,
   `expectOfClass(id)`; `tools/models_scale_check.mjs` checks a `core-*` row against its PLAN's band instead of calling a 4.5-man colossus
   pose a kaiju. `models_scale_check`: 66 bodies, 2 flagged (the writ-shrine 2 men and the windmill 7 men against a single `building` band —
   informational; the band wants a `shrine`/`tall` split, one line, 12.12).
4. **`live/src/fortcomposite.js`** (#201) still LANDED, self-checking, NOT WIRED.

## Verification
selfcheck **201/0** · `v1210_harness` **OK 14** · `v1209_arcs_harness` **412/0** · `v1208_harness` OK 9 · errand OK 8 · `v1207_harness` OK 12
(manifest 66) · `screens_harness` every page · VERSION 12.11. Known/carried: `tools/siege_harness.mjs` gates 4/5 red since 12.09's own files.

## 12.12 ROADMAP (unchanged order from 12.10's "curtailed" list, plus the new asset wiring)
1. `live/src/gesturecore.js` — `docs/AURA_GESTURE_CORES.md` §3 (two sprites, one lerp; the fall core for THE TOSS; the colossus lean on the gate).
2. **The 3D mounts OFF the panes** (Douglas, 2026-11-13: "make the 3D total war battle representations the cavaliers would ride OFF the better
   2D panes as a corrected extrapolation, so when a retinue guy or gal gets one of these they look correct riding around"): for each of the 80,
   `mount-<class>` kit body + tint sampled from the pane's dominant colour + the pane's one read (horns, veil, chains, gears) as a decal; the
   knight troop body seated at 0.74 h. Generate per-mount bodies only where the class body cannot carry the read (`_out/MOUNTS_TODO.md`).
3. Wire the composite joiner (three anchors in `docs/AURA_BREADCRUMB_v12_10.md`), then 6c-2..6, 6d.
4. `live/src/civilbuildings.js` — `docs/AURA_CIVIL_BUILDINGS.md` §4; the professions roster as kit-swaps.
5. Terrain brief; Douglas's Steam-shield call; photograph THE TOSS in a live nest siege.

## Grafts (`_out/v1211/`)
graft_v1211_scale_classes.py · slice_v1211_panes.py (+ carded.txt, the 80 ids in cardedMounts order) · index_v1211_panes.py · ship_v1211_prep.py ·
sheets/ (5 originals + 5 `edited_*_quad_1` used) · also the post-seal 12.10 grafts graft_v1210_civil.py / graft_v1210_cores.py / stamp_v1210_postseal.py.

## Seal
Receipt `_out/release-v12_11.sha256` (appended below by `tools/seal_v1211.py`). No prior zip, EXE, win-unpacked or receipt was removed.
```
38c6e238f10ceb95f174e28f0aa5f1b81af39079f48ac438c7e3bdcf7cdaa904  rider-of-the-nine-planes-v12_11-itch.zip  (371.0 MB)  734 files
4bf66d80c7a62a7a2cfb675bd239b26b904dc8c94b154b010ec20255fd81cf13  rider-of-the-nine-planes-v12_11-win-unpacked.zip  (604.5 MB)  196 files
4b18f34a4a6ff8cafe509dae54a6f80f59bbeb8bcf2e35714177bd81918dca40  rider-of-the-nine-planes-v12_11_ARCHIVE_FULL.zip  (1709.0 MB)  4583 files
dd283fcdb3db5627f1f8fae0804f1b6029c170632555e9c9648bb1529f210b29  rider-of-the-nine-planes-v12_11_FULL.zip  (404.7 MB)  848 files
561e8d3dd09dc9e4969a7ae1f8991f3068ea76537eee922b06c774d142f60523  riders-of-the-nine-planes-v12_11-win64.exe  (515.3 MB)
561e8d3dd09dc9e4969a7ae1f8991f3068ea76537eee922b06c774d142f60523  dist-desktop/RidersOfTheNinePlanes-v12.11.0-win64.exe  (515.3 MB)
```
