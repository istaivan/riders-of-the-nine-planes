# AURA BREADCRUMB — v12.08 "THE KIT ON EVERY WALL, THE CARD THAT IS THE FIELD" (Aura / Fable 5.1, 2026-11-13)

*Read with `docs/AURA_1208_MIDPOINT.md` (the living checklist, the briefs and the 12.10 roadmap) and `docs/AURA_BREADCRUMB_v12_07.md`.
12.07 stays sealed. Nothing uploaded; Douglas uploads. 12.09 begins at once with `docs/AURA_1209_BRIEF.md` (the arcs), per Douglas.*

## What 12.08 is
The 12.07 framework, deepened the way only Aura's text-to-3D meld can, and the fort variety made TRUE rather than nominal:

1. **ALL the monsters** — 14 more Fable bodies (hobgoblin, gnoll, boggart, lizard, bugbear, troglodyte, beastman, gloam, sky, cinder,
   rime, wisp, clerk, beast): manifest **13 → 27**, v1207 gate 7 at 38/39 (the 39th is the plural label `kobolds`, not a mesh).
2. **SCALE DOCTRINE** (`live/src/scaledoctrine.js`, `tools/models_scale_check.mjs`, polyasset 1.38 `models scale`): every height declared,
   27 bodies 0 flagged; Edge Beasts mediated to 5.5–8.4 men ("the largest things on the field, modestly"), keep ≤ 1.9.
3. **THE FORT KIT** (`live/src/fortmodels.js`, V1208_FORT_MODELS): **24 Fable parts, 6 materials** — brass, brick, earth, ice, stone, timber ×
   course/gate/keep/tower — drawn on the DXF footprint through `monstermodels`' one WebGL renderer (trimmed, face-on, stretched to the
   course). `KIT_ALIAS` lends stone/timber to the 15 materials without a kit; `paintCircuits` quads stay the fallback (and paint rubble).
4. **TRUTH IN ADVERTISING** (V1208_FORT_VARIETY, V1208_GAMUT): 139 plans / 124 kinds (12 historical plans added), `balanceForms` caps any
   form at 25 % (rings 46 % → 31 % at stage 1), nests draw from 41 kinds / 14 forms, `pickFor(..., {force})`; the 16-stop forced tour
   is 16/16 MATCH, every one closed, kit loaded.
5. **THE CARD IS THE FIELD** (`live/src/plancard.js`, V1208_PLAN_CONCORD): the right-pane DXF card draws the siege's OWN footprint, defender
   up, the gate a notch at the bottom, breaches red, docks gold, ladders ticked, towers, keep, plaza, the minimap's unit dots and camera
   wedge; a burnt plan prints as a wash into the figure's rect. Composite captions wrap (`siege.cardLines[]`, `cardFrom`,
   V1208_CARD_WRAP). It exposed and we fixed a latent footprint defect (stray keeps at x = −640, V1208_FOOT_STRAY).
6. **THE TRAIN READS THE FORT** (`live/src/siegecraft.js`, V1208_SIEGECRAFT): 10 doctrines (escalade, the gate, the breach, the towers,
   the bastion, the long siege, line by line, over the water, the one way up, the blockade); the attacker's engines are reshaped from
   the kind and footprint (never poorer, never a useless piece); ladder/tower parties go in on the doctrine's faces; the herald says so.
7. **INNER-WARD PHYSICS** (V1208_INNER_FOOT): 29 plans' own inner rings now fight — courses, an open inner gate, the garrison within, the
   plaza inside, a crossing attacker held; V1188's rectangle stays for `concentric` plans. Courts are trodden ground (V1208_COURT_FLOOR).
8. **THE ROAD ERRAND BUG** (V1208_ERRAND_Y): Y on a § after any stray key, re-asking, `t` re-placing a lost §; errand harness OK 8.

## Proof
- `tools/selfcheck.mjs` → **195 module self-checks run, 0 failing**
- `tools/v1207_harness.mjs` **OK 12** · `tools/v1208_harness.mjs` **OK 9** · `v1208_errand_harness.mjs` **OK 8** · `v1208_variety_harness.mjs` **OK 7**
- Browser stills: `_out/shots_v1208kits/` (earth/brick/brass/ice kits: man24 load16 fail0), `_out/shots_v1208tour/` (16 plans),
  `_out/shots_v1208concord/` (the card vs the field, 5 plans), `_out/shots_v1208doct/` (5 doctrines), `_out/shots_v1208/` (bodies, scale)
- `python tools/linecount.py` → 2,754,013 hand-written lines in 4538 files (ROADMAP LINECOUNT row; 12.07 quoted a stale 66,791); grand total 3,196,806 lines / 4974 files (nothing excluded)

## Lessons for the next hand (also in `_playbooks/AURA_PLAYBOOK.md`)
1. A chat "Tool call was interrupted" on `generate_model_from_text` is NOT a failed generation: check `Saved/AuraModelGen_Downloads/`
   first — all four "interrupted" ice parts had finished. Never regenerate an accepted model.
2. UE's importer may flag a pale (ice, bone, salt) colour map as a normal map (TC_Normalmap, sRGB off). The game reads the GLB's own
   textures and never sees it; fix the UE asset with `set_editor_property('compression_settings', TC_DEFAULT)` + `srgb True` and save.
3. Multi-line `python -c` under cmd silently does nothing; `&&`-chained Python one-liners with quotes fail. Every edit is a graft FILE.
4. Browser-proof every visual claim with a forced-plan tour and encode the status into the still's filename; the card concord and the
   stray-keep bug were both invisible to node.
5. Draw order on the great field: canvas walls paint before the CP437 wire, so wire glyphs sit over the kit — stencil the court, do not
   re-order the passes.

## Known limits carried (deferral ledger)
- FULL zip planned at 1007 files (>1000 itch cap) — `tools/` joined `polyitch.toml [budget] full_bundle` (V1208_TOOLS_BUNDLE, FULL 723,
  `tools/unbundle.py` kept loose beside the bundles). ARCHIVE_FULL carries everything loose as before.
- 6b beasts as siege engines (THE TOSS, two visual tiers), 6c composite capitals (fortjoin), 8 civil buildings: designed in the
  midpoint, not built — 12.09 after the arcs brief, then 12.10's ground/water package (midpoint §5: moats & drawbridges, survey relief,
  hill tactics, composites on the hill, roguelike canyons).
- Kits exist for 6 of 21 materials; the rest alias. Singletons (rock, bone, obsidian, crystal, salt…) are budget work.
- Edge wings still draw 12.06's rank bars under the body; squad bodies overlap tightly.
- The doctrine shapes the train and the faces, not yet the storm's timing.

## Receipt
`_out/release-v12_08.sha256` — sealed 2026-11-13:
```
0f4684209893a282104fa70a771e6f3d4e4b8fa331daa051afd1a4d7c15572e7  rider-of-the-nine-planes-v12_08-itch.zip  (261.8 MB)  609 files
0901fa5f5dcc13119ba5307ed93386e2ae23015d3ef1188c87c9744cf97a2e9a  rider-of-the-nine-planes-v12_08-win-unpacked.zip  (495.3 MB)  195 files
ee1d95a9f5f8304d892a9ac016257f9ca0cee391c55d5a9ff42f0700be87286f  rider-of-the-nine-planes-v12_08_ARCHIVE_FULL.zip  (1599.8 MB)  4436 files
8725655164b410de5dab0e9635e4b05690c35a04e22c9c28fcec1efc9f33ed52  rider-of-the-nine-planes-v12_08_FULL.zip  (295.5 MB)  723 files
0346a28f113169f47d88bd9449b2663e545360cd32736947612f6775d7d99309  riders-of-the-nine-planes-v12_08-win64.exe  (408.8 MB)
0346a28f113169f47d88bd9449b2663e545360cd32736947612f6775d7d99309  dist-desktop/RidersOfTheNinePlanes-v12.8.0-win64.exe  (408.8 MB)
```
