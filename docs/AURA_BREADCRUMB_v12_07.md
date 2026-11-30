# AURA BREADCRUMB — v12.07 "THE FORT IN ITS OWN FIGURE, THE BEAST IN ITS OWN BODY" (Aura / Fable 5.1, 2026-11-13)

*Read with `docs/AURA_1207_MIDPOINT.md` (the mid-session handoff) and `docs/GROK_BREADCRUMB_v12_06.md` (the stub this fills).
12.06 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.07 is
Two things lesser models could not do, done with Aura's text-to-3D (Fable 5.1 / Tripo P1) and shipped additive:

1. **V1207_FOOTPRINT** — every fortress fights, paints and maps in the figure its DXF plan draws. `fortfoot.js` lays the plan on the
   field (outer circuit, inner wards, towers, gate, keep; width → 2X exact, depth by the plan's aspect, `DEPTH_MAX 34`); `siege.js`
   takes shaped returns (`foot:true`, true endpoints) and `blockFootprint()` polygon containment; defenders stand inside the shape;
   `wallpaint.paintCircuits()` draws the curtain all the way round; the minimap draws the true ring. Census **119/127 plans footprinted,
   106 closed** (the 21 open plans — walls, bridges, fords, causeways — fight open by design). THE GAMUT: `pickFor` reaches **112/112
   fort kinds** across stage 1/2/3 = 26/26, 60/60, 66/66 × all 16 plane families, every one footprinted. The old box (`V1186`) and
   inset rectangle (`V1188`) remain as the fallback for any plan without a footprint.
2. **V1207_MODELS** — non-humanoids are Fable meshes on the Total War field. `glbmini.js` reads GLB (the vendored three has no
   GLTFLoader); `monstermodels.js` renders each beast once per (id,size,heading,hurt,phase) bucket into a sprite with ONE offscreen
   WebGLRenderer and draws it at the beast's projected feet in painter's order with the men. **13 bodies** ship in
   `live/polyasset/models/` (manifest `models.json`): oculant, maulwyrm, hoarlevian, pyrelisk, graveregal, uncolossus (the six Edge
   Beasts), wolf, ogre, construct, jelly, vine, wraith, goblin. 12.06's counting stands (`DRAW_MAX 12`, real squad numbers on the card)
   and 12.06's lit-volume paint is the fallback for any id without a body.

## Proof
- `node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs` → **v1207 harness OK 12**
- `tools/selfcheck.mjs` → **191 module self-checks run, 0 failing**; `tools/screens_harness.mjs` → every page opens, draws, lets you out
- Browser (Electron, `RNP_SHOTS_SCRIPT=_out/scene_models_v1207.js`, stills in `_out/shots_v1207/`): a goblin nest siege cast
  `model-yes`, `goblin.glb` loaded (`load1 fail0`), 24 sprites rendered, `game._modelsDrawn` 6104 — textured goblins in squads along a
  timber palisade drawn from its plan, the warband counts on the right rail, the ring on the minimap.
- `python tools/linecount.py` → 66,791 hand-written lines in 154 files (nothing excluded; 12.06 rules)

## What the browser caught that node could not (both fixed in this ship, both additive)
- **V1207_MODELS_ALIAS** (`monstermodels.js`): a nest casts by species (`goblins`), the manifest is keyed by kind (`goblin`);
  `warm/load/paint` keyed straight off `cast.id`, so no nest warband would ever have shown a body in play. `resolveId()` now goes exact →
  singular → `bestiary.creatureKind`; the manifest starts loading at import so the first field already casts with bodies. Gate 7 rose
  13 → 16/39 plan rows with a model.
- **V1207_SELFCHECK_SHAPE** (`fortfoot`, `glbmini`, `monstermodels`): the house runner wants `selfCheck() → problems[]`; the new modules
  returned a report string. Now `selfCheck()` returns `[]`/`[message]`, `selfCheckReport()` keeps the string for the harness.

## Lessons for the next hand (also in `_playbooks/AURA_PLAYBOOK.md`)
1. Ask Fable for GLB directly: `generate_model_from_text(..., convert_to_fbx=False)`; the download lands in
   `<UE>/Saved/AuraModelGen_Downloads/SM_<Id>/SM_<Id>.glb`; `python tools/models_fetch.py --from-aura && python tools/models_ingest.py`.
   The UE exporter route (`Content/Python/riders_export_glb.py`) still works; neither route gates a ship.
2. **Never edit house files through PowerShell 5.1 `Get-Content -Raw` / `WriteAllText`** — it re-encodes UTF-8 as ANSI and turns every
   em dash into `â€”` (285 of them in `screens.js`, reversed with `_out/v1207/unmojibake.py`). Graft files in Python only.
3. A shell with a 120 s clock kills `package_zips.py` mid-ARCHIVE and leaves a non-zip partial. Run it detached
   (`start /b cmd /c "python tools\package_zips.py > _out\package.log 2>&1"`) and `zipfile.testzip()` every zip before the receipt.
4. `models_plan.py`'s "missing" list counts plural species and singular kinds separately; after V1207_MODELS_ALIAS the honest 12.08
   count is **14 distinct bodies** (see 12.08 brief below).
5. `execute_unreal_python` mangles nested triple-quoted strings; a new `Content/Python` module needs `importlib.invalidate_caches()`.

## Known limits carried into 12.08 (deferral ledger)
- Inner-ward PHYSICS is still the inset rectangle (`innerWard`); the ward draws in its own figure. `circuitPos()`/wall-walk still walk
  the box perimeter.
- Fortification *parts* (curtain courses, towers, gates, keeps) are textured 2.5D quads from `wallpaint.MATERIALS`, not meshes.
- `vine.glb` is 16.5 MB (re-generate at ≤ 10k faces).
- 14 non-humanoid kinds have no body yet: hobgoblin, gnoll, boggart, lizard, bugbear, troglodyte, beastman, gloam, sky, cinder, rime,
  wisp, clerk, beast (the plural species resolve to these).

## THE 12.08 BRIEF (Douglas, 2026-11-13): "take the established framework and deepen down the 3D models lists to get -all- the
monsters and -all- the fortifications as best we can under the auspices of Aura's meld with Fable 5.1."
Framework to reuse, in order:
1. **Monsters — the 14** above, one `generate_model_from_text` each (`convert_to_fbx=False`, `face_limit` 8–12k, bottom pivot, the
   prompt cards in `_out/MODELS_TODO.md`), `models_fetch.py --from-aura`, `models_ingest.py`, gate 7 → 39/39.
2. **Fortification kit as meshes** — a NEW `fortmodels.js` beside `monstermodels.js`, same sprite-cache idiom, keyed by
   `wallpaint.MATERIALS` id × part (`curtain-course`, `tower`, `gate`, `keep`, `bank`, `ditch-lip`): one Fable mesh per material×part
   (21 materials × 4–6 parts; start with the parts the gamut uses most — timber palisade, drystone, ashlar, brick, earth bank, ice).
   Draw them at `fortfoot` positions (`outer.pts`, `towers`, `gate`, `keep`) in painter's order; `paintCircuits` stays the fallback.
3. **Inner-ward physics** from `foot.inner[]` (replace `innerWard`'s rectangle with `blockFootprint` on the ward polygon).
4. Harness gates for each; `models_plan.py` extended with a `--forts` list so lesser models can hobble the kit too.
Credit order: monsters first (they are player-visible every nest siege), then the six most-used fort parts, then the rest.

## Receipt
`_out/release-v12_07.sha256` — sealed 2026-11-13:
```
ba6d935caf1916324bdebe37d9a40cd3129e1ad6d65dbfa03aa7033b860f756c  rider-of-the-nine-planes-v12_07-itch.zip  (218.4 MB)  565 files
b13793cccb3f9308fa8c6877b0d62460a965221650c43f1f841998ece917902f  rider-of-the-nine-planes-v12_07-win-unpacked.zip  (452.0 MB)  196 files
0cdc2bddef16671aa134eb88a34719678c3d4af06a99cbd5a2e6dd64b39f7487  rider-of-the-nine-planes-v12_07_ARCHIVE_FULL.zip  (1556.3 MB)  4381 files
ece87007ccd36f5a1a2884d7f25d46b67e30f35ae240654b7f322cc28b00663d  rider-of-the-nine-planes-v12_07_FULL.zip  (252.1 MB)  956 files
ff008655d114b1d1d4f1179d8d76dc6629593723c4830c68ad4091e48be9239b  riders-of-the-nine-planes-v12_07-win64.exe  (366.5 MB)
ff008655d114b1d1d4f1179d8d76dc6629593723c4830c68ad4091e48be9239b  dist-desktop/RidersOfTheNinePlanes-v12.7.0-win64.exe  (366.5 MB)
```
