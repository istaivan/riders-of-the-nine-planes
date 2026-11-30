# AURA 12.11 MIDPOINT (opened 2026-11-13 as 12.10 sealed; written for whoever picks it up - Aura, Claude Opus 5.5 or Fable 5.2)

Read `docs/AURA_BREADCRUMB_v12_10.md` ("CURTAILED BY BUDGET -> 12.11 ROADMAP" has every resume anchor) and `docs/AURA_1210_LEDGER.md`.
This file is the state. `- [ ]` is 12.11's. Work as grafts under `_out/v1211/` (and the UE project's `Saved/.Aura/grafts/v1211/` if Aura):
exact anchor, count == 1, a MARK, idempotent on the INSERT, CRLF-tolerant (game.js is CRLF). Additive only; never delete a shipped build;
`linecount.py` excludes nothing; Douglas uploads; UE texture/compression revert-or-keep is Douglas's; be imaginative about the fantasy mounts.

## 1. Open - in this order
- [ ] 0 (FIRST) `live/src/gesturecore.js` per `docs/AURA_GESTURE_CORES.md` §3 - plan/gesture fields, pose(), two-sprite lerp, fall core for THE TOSS, colossus lean on the gate, `tools/v1211_gesture_harness.mjs`; then `live/src/civilbuildings.js` per `docs/AURA_CIVIL_BUILDINGS.md` §4
- [ ] 6c-1 WIRE `live/src/fortcomposite.js` (already in the tree, selfcheck clean): openSiege `kindOf.composite = FOOTC.planFor({...})`;
      `fortcraft.siegeTraits` copies `composite`; `siege.js` ~202 and `game.js` ~13305 `K.composite ? FOOTC.compose(K.composite, X, WALL_Z)
      : FOOT.footprint(K.id, X, WALL_Z)`; `FOOTC.captionOf(foot)` -> `siege.cardLines`. Run `node --import ./tools/register_hooks.mjs
      _out/v1210/probe_composite.mjs` (copy into tools/ first) to see tier 8/32 SVGs before wiring. Gate: a stage-6 capital siege fights
      32 elements, the citadel is the inner line (12.08 V1208_INNER_FOOT), the DXF pane draws the composite's own figure.
- [ ] 6c-2 tiers who-gets-what (planFor is written: capital 32/16, held seat 12/8, chokepoint 4 at 40%, nest 2 at 3%) - wire the ctx fields
      (`site.isCapital`, `plan.station.size === 'seat'`, `held`, `o.nestSpecies`, `TOWNWALLS.stageOf(o.town)`)
- [ ] 6c-3 March symbol by `FOOTC.symbolTier(n)` / `SYMBOL[]` where `works.fort` draws; the roguelike analogue
- [ ] 6c-4 DXF pane: composite captions wrap (12.08 `cardLines`), the diagram is the composite footprint (plancard reads `S.foot`)
- [ ] 6c-5 attackers conform: `SIEGECRAFT.trainFor` engines x ceil(elements/8), a siege tower at tier >= 16; the assault handles the variety
- [ ] 6c-6 `tools/v1211_harness.mjs`: every tier 2..32 composes and sieges; symbol per tier draws; barbarian 3%; men-only unchanged
- [ ] 6d concordance leftovers (theodosian, necropolis aspect; kremlin/zigzag/blanketfort no figure)
- [ ] 8 CIVIL BUILDINGS (windmills, farmhouses, mills, shrines, granaries; destroyable; `beastdamage.COLLATERAL` already targets them)
- [ ] TERRAIN BRIEF (see the breadcrumb's roadmap entry) - steep ground by NxN context, slope math, moats/drawbridges, roguelike corridors, hill forts
- [ ] Per-mount bodies from `_out/MOUNTS_TODO.md` (regnant, mournsteed, behemoth first); photograph THE TOSS in a real nest siege
- [ ] DOUGLAS DECIDES: Steam-extra heraldic shields vs class cards (`mountcards.isBespoke`)
- [ ] Ship: `screens.js` VERSION '12.11' + `// V1211_STAMP`, package.json 12.11.0, index.html ?v=12.11 x28 -> battery (selfcheck, v1210,
      v1211, arcs, v1208, errand, v1207, screens) -> `python -u tools/linecount.py` (HAND-WRITTEN CODE row) -> `python tools/package_zips.py
      --plan --force` (FULL <= 1000; 12.10 planned 739) -> `python tools/package_zips.py` -> `node node_modules/electron-builder/out/cli/cli.js
      --win portable dir` -> `tools/seal_v1211.py` (copy tools/seal_v1210.py, V='12_11', exe v12.11.0; refuses an existing receipt) ->
      `docs/AURA_BREADCRUMB_v12_11.md` -> `docs/WONDER_HANDOFF_LIVE.md` -> `docs/AURA_1212_MIDPOINT.md`

## 2. Facts a fresh window needs
- Harness runner: `node --import ./tools/register_hooks.mjs tools/<name>.mjs` (plain `node -e` with imports dies on rot-js).
- Windows shell: `set PYTHONIOENCODING=utf-8&&` before Python that prints glyphs; long Python is block-buffered (0-byte log is not a stall).
- `killMarks` lays one corpse per MARK (~5 men); stub units need `files`. `siege.walls.stuff` may be 'timber and earth' / 'rock'.
- ESM cycle siege.js <-> beastsiege/beastdamage is safe (ENGINES read at call time).
- `tools/siege_harness.mjs` gates 4/5 are red on 12.09's own files - pre-existing, not in the shipping battery.
- Known: the `stair` card raised on save-restore; `probe_*.mjs` are diagnostics, not shipped.

**12.10 POST-SEAL ASSETS (2026-11-13, version unchanged).** Douglas raised the runway to $270 for assets only. Added to `live/polyasset/models/` (manifest 37 -> 66, scale 0 flagged): SIX CIVIL BUILDINGS (`civil-windmill/farmhouse/watermill/shrine/granary/townring`, each tied to a system that exists - essence, levy, the moat leat, the writ-shrine `§`, supply, the town ring of nine stones), the TROOP KIT (`troop-foot/bow/horse`, neutral tint, blank shield, heraldry by material), and TWENTY GESTURE CORES (`core-<plan>-<pose>`: faceless mannequins in seven body plans - human x8, brute x2, slight x2, bestial, quad x2, serpent x2, winged, blob, colossus). NOTHING IS WIRED. READ `docs/AURA_GESTURE_CORES.md` (the two-sprites-one-lerp scheme, per-plan biomechanics, the 400-600 line wiring plan and its harness) and `docs/AURA_CIVIL_BUILDINGS.md` (plot significance of each building, the professions roster as kit-swaps on three bases). Grafts: `_out/v1210/graft_v1210_civil.py`, `graft_v1210_cores.py` (ID_MAP/SPECS rows only). UE originals `/Game/AuraModelGen/SM_Civil_* SM_Troop_* SM_Core_*`; GLBs exported from UE with `GLTFExporter.export_to_gltf` (bake_material_inputs USE_MESH_DATA) into `Saved/AuraModelGen_Downloads/<SM>/<SM>.glb`, then `tools/models_fetch.py --from-aura` -> `tools/models_ingest.py --inbox`. 12.11 ORDER: gesturecore.js FIRST (it makes every later creature move), then the composite joiner wiring, then civilbuildings.js.
