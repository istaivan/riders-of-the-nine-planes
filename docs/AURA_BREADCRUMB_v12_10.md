# AURA BREADCRUMB — v12.10 "THE TOSS AND THE KIT" (Aura / Fable 5.1, 2026-11-13)

*Read with `docs/AURA_1210_LEDGER.md` (the deferral ledger, ticked), `docs/AURA_1210_MIDPOINT.md` (the state) and
`docs/AURA_1211_MIDPOINT.md` (what 12.11 starts with). 12.09 stays sealed. Nothing uploaded; Douglas uploads.*

**FOR THE SUCCESSOR (Claude Opus 5.5 / Fable 5.2, working OUTSIDE Aura):** everything you need is in `docs/`, `tools/` and the game tree.
No Aura tool is required. Every 12.10 change is a Python graft under `_out/v1210/` (mirror of the UE project's `Saved/.Aura/grafts/v1210/`):
read a graft to see exactly what was inserted where. Harnesses run with `node --import ./tools/register_hooks.mjs tools/<name>.mjs`.
Browser proof runs with `set RNP_SHOTS=_out\<dir>&& set RNP_SHOTS_SCRIPT=tools\<tour>.js&& node node_modules\electron\cli.js . --mute-audio`.
3D bodies were generated with Aura's Fable text-to-3D; without it, the same `.glb` can be made by any text-to-3D tool and dropped through
`tools/models_fetch.py` → `tools/models_ingest.py` (manifest `live/polyasset/models/models.json`, heights in men, scale doctrine
`live/src/scaledoctrine.js`). The prompt cards are in `_out/MOUNTS_TODO.md` (regenerate with
`python -m polyasset models plan --mounts --path <game>` from `D:\DPS Polyasset UE5 Tool`).

## What 12.10 is
1. **BEASTS AS SIEGE ENGINES** (`live/src/beastdamage.js` #198, `live/src/beastsiege.js` #199): an attacking Edge Beast with no foe in reach
   turns on the wall — beam to the course, fire breath sets timber burning (+0.4 onager-units/s for 12 s), frost shatters stone and does 0
   to ice, the Grave-Regal hurls at towers, the Un-Colossus leans on the GATE like a ram (fort gate in 11 s). One beast ≈ one engine and
   a half, never a battery; one onager on a fortress course is still 69 s; `unbreachable` kinds take 0; `siege.ledger.beast[id]`.
2. **THE TOSS** (`live/src/beastfx.js` #200): the melee casualty made visible — the men an Edge Beast kills leave AIRBORNE in ballistic arcs
   (35–70°, a hang, 2–3 tumbles, shrinking shadow, landing dust, 1 in 6 a GORE hooked skyward), cap 14 per beast, corpses laid where they
   land. The number killed is unchanged (`killMarks` still kills); only the picture is new. Tier-1 wall effects (lance, fire/frost cones,
   grave-slab, dust rings, breach burst); **Tier 2** lesser effects for all 13 nest volleys and 8 contact kinds (≤ 20 canvas calls each),
   keyed off `monsterstage.KIND_ATTACK` names — a man's arrow still draws the 12.07 arc.
3. **THE MOUNT KIT COMPLETE**: 6/6 class bodies (horse, winged, drake, beast, construct, eldritch) + 4 per-mount bodies (Ember Nightmare,
   Verdant Unicorn, Free-Port Kelpie, Drowned Grey — the fantasy that hid in the horse class). Manifest **37**, scale 0 flagged. Every arc
   scene rides a body of its own class (0 alias); the rider sits on the body's back (V1210_RIDER_SEAT). polyasset **1.38.3**: per-mount
   prompt cards lead with the mount's NATURE from its name, then its blurb.
4. **`live/src/fortcomposite.js` #201** — the Siamese joiner for composite capitals, LANDED and SELF-CHECKING (every tier 2→32 composes to one
   48-wide circuit, wards inside, land wall gap-free, citadel from tier 4, capital→32, held seat→12, barbarians 3 %) but **NOT WIRED** into
   the siege (see Curtailed).

## Verification
selfcheck **201/0** · `v1210_harness` **OK 14** · `v1209_arcs_harness` **412/0** · `v1208_harness` OK 9 · errand OK 8 · `v1207_harness` OK 12 ·
`screens_harness` every page · VERSION 12.10. Browser: `_out/v1210/toss/` (14 airborne on the live renderer), `_out/v1210/bodies/` (drake,
beast, eldritch, the Nightmare on its own body). Known/carried: `tools/siege_harness.mjs` gates 4/5 are red on 12.09's own files too.

## CURTAILED BY BUDGET → 12.11 ROADMAP (in this order; each with its resume point)
The $240 runway (opened 2026-11-12) ran to $221 at the ship decision; 12.10 shipped at ~$8 of code and 9 Fable bodies. These were cut:
- **6c-1 WIRE the composite joiner** — `fortcomposite.compose(spec, X, wallZ)` already returns fortfoot's exact shape. Three anchors, all
  verified: `game.js openSiege` (~13296, after `kindOf`): build `FOOTC.planFor({ capital: site.isCapital, seat: station size 'seat', held,
  chokepoint: lvl >= 3, stage: TOWNWALLS.stageOf(o.town), nest: !!o.nestSpecies, seed: key, family })` and `kindOf = {...kindOf, composite}`;
  `fortcraft.siegeTraits` copies `composite`; `siege.js` 202 and `game.js` 13305: `K.composite ? FOOTC.compose(K.composite, X, WALL_Z) :
  FOOT.footprint(K.id, X, WALL_Z)`. `captionOf(foot)` → `siege.cardLines` (12.08 wraps it in the DXF pane). `_out/v1210/probe_composite.mjs`
  dumps tier 8/32 SVGs — look before wiring.
- **6c-2..6** — map symbol by `FOOTC.symbolTier` / `SYMBOL[]` where `works.fort` draws on the March; the roguelike analogue; attackers conform
  (`SIEGECRAFT.trainFor`: engines × ceil(elements/8), a tower at tier ≥ 16); harness gates (every tier sieges; symbol per tier; 3 %).
- **6d** right-pane↔field concordance leftovers (3/117: theodosian, necropolis aspect; kremlin/zigzag/blanketfort no figure).
- **8 CIVIL BUILDINGS** — `beastdamage.COLLATERAL` already names the target (`over: 2, within: 3`); the buildings don't exist yet.
- **Terrain brief** (Douglas, 2026-11-13): steep ground only where NxN surrounding terrain justifies it; all slope tiers, escarpments,
  exotic-plane physics; Medieval TW 1/2 + Rome TW 1 slope math (uphill cost, attack effectiveness); moats of varying forms, rivers
  feeding moats, drawbridges; roguelike sections as coral-reef/cavernous corridors with corridor walls as heights and forts at chokes,
  no disjoint spaces except one-to-one justified; composites wrapped on strong hills, barbarians smart about two-peak hills.
- **92 per-mount bodies** (`_out/MOUNTS_TODO.md`, nature-led cards; the imaginative ones first: regnant, mournsteed, behemoth, …).
- **Douglas decides**: Steam-extra heraldic shields vs class cards (`mountcards.isBespoke`, one line).
- **THE TOSS in the live melee** — harness gate 10 proves the hook on the real `killMarks`; the browser tour's planted colossus (step B)
  never reached contact in 3 s. Stage a real nest siege with an Edge Beast in the attacking host to photograph a trample.

## Grafts (`_out/v1210/`)
graft_v1210_beastsiege.py (+fix_v1210_brace.py) · graft_v1210_beastfx.py · graft_v1210_tier2.py · graft_v1210_rider_seat.py ·
graft_polyasset_mount_nature.py (+fix_polyasset_nature_bound.py) · ship_v1210_prep.py · tick_ledger.py · beastdamage.js · beastsiege.js ·
beastfx.js · fortcomposite.js · v1210_harness.mjs · v1210_toss_tour.js · v1210_bodies_tour.js (make_bodies_tour.py) · probe_composite.mjs

## Seal
Receipt `_out/release-v12_10.sha256` (appended below by `tools/seal_v1210.py`). No prior zip, EXE, win-unpacked or receipt was removed.
```n8b951e7411159b64a1f949e4c0896128db4a8d2c403d83d54ee76249c9635a70  rider-of-the-nine-planes-v12_10-itch.zip  (274.9 MB)  625 files
0976c3f45c00e8bb9f78c3a66af9aff1e246a8293243569624db4388ec1d1005  rider-of-the-nine-planes-v12_10-win-unpacked.zip  (508.4 MB)  196 files
e20a8e4a2b7d542185b1fb758a80c24475560fe4ee1f530a25621a4746508f17  rider-of-the-nine-planes-v12_10_ARCHIVE_FULL.zip  (1612.9 MB)  4468 files
192a01615b20c034426650a864940672e591e58745f91bac4ad3e00d641587c1  rider-of-the-nine-planes-v12_10_FULL.zip  (308.6 MB)  739 files
7d84f2869ae9a5a2da80bd056f21feadf567c9fa7945e401d4b31cbb6c806b9e  riders-of-the-nine-planes-v12_10-win64.exe  (421.4 MB)
7d84f2869ae9a5a2da80bd056f21feadf567c9fa7945e401d4b31cbb6c806b9e  dist-desktop/RidersOfTheNinePlanes-v12.10.0-win64.exe  (421.4 MB)
```n

**12.10 POST-SEAL ASSETS (2026-11-13, version unchanged).** Douglas raised the runway to $270 for assets only. Added to `live/polyasset/models/` (manifest 37 -> 66, scale 0 flagged): SIX CIVIL BUILDINGS (`civil-windmill/farmhouse/watermill/shrine/granary/townring`, each tied to a system that exists - essence, levy, the moat leat, the writ-shrine `§`, supply, the town ring of nine stones), the TROOP KIT (`troop-foot/bow/horse`, neutral tint, blank shield, heraldry by material), and TWENTY GESTURE CORES (`core-<plan>-<pose>`: faceless mannequins in seven body plans - human x8, brute x2, slight x2, bestial, quad x2, serpent x2, winged, blob, colossus). NOTHING IS WIRED. READ `docs/AURA_GESTURE_CORES.md` (the two-sprites-one-lerp scheme, per-plan biomechanics, the 400-600 line wiring plan and its harness) and `docs/AURA_CIVIL_BUILDINGS.md` (plot significance of each building, the professions roster as kit-swaps on three bases). Grafts: `_out/v1210/graft_v1210_civil.py`, `graft_v1210_cores.py` (ID_MAP/SPECS rows only). UE originals `/Game/AuraModelGen/SM_Civil_* SM_Troop_* SM_Core_*`; GLBs exported from UE with `GLTFExporter.export_to_gltf` (bake_material_inputs USE_MESH_DATA) into `Saved/AuraModelGen_Downloads/<SM>/<SM>.glb`, then `tools/models_fetch.py --from-aura` -> `tools/models_ingest.py --inbox`. 12.11 ORDER: gesturecore.js FIRST (it makes every later creature move), then the composite joiner wiring, then civilbuildings.js.
