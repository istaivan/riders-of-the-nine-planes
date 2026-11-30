# CIVIL BUILDINGS, THE TROOP KIT, AND THE PROFESSIONS ROSTER — assets that exist, and what they are LATER for
*(Aura / Fable 5.1, 2026-11-13, written at the end of the $240 runway. Version stays 12.10; nothing here is wired. For Claude Opus 5.5 /
Fable 5.2 to flesh out with code.)*

## 1. What exists
Nine Fable bodies, generated and saved in the UE project (`/Game/AuraModelGen/SM_Civil_*`, `/Game/AuraModelGen/SM_Troop_*`), each with its
baked colour texture. Downloads: `<UE project>/Saved/AuraModelGen_Downloads/SM_<Name>/` — the civil six came down as **FBX**, the GLBs were
exported from UE (`GLTFExporter.export_to_gltf` with `bake_material_inputs = USE_MESH_DATA`); if any `.glb` is missing there, re-run that
export (a 20-line Python in the UE editor) or convert the FBX. Then `python tools/models_fetch.py --from-aura` → `python tools/models_ingest.py
--inbox` puts them in `live/polyasset/models/` and the manifest. `tools/models_fetch.py` ID_MAP and `tools/models_ingest.py` SPECS already carry
the `civil-*` rows (V1210_CIVIL, heights in men). The troop rows are NOT yet in those tables — add `SM_Troop_Footman → troop-foot (1.8)`,
`SM_Troop_Archer → troop-bow (1.8)`, `SM_Troop_Knight → troop-horse (1.6, a seated body; sits on any mount-kit back at 0.74 h like the rider)`.

| Body | Role on the field | Plot significance (why it is this, and not a generic prop) |
|---|---|---|
| `SM_Civil_EssenceWindmill` | Tallest civil thing on a field; may top a curtain wall | Its slate vanes are rune-grooved: it mills **essence**, the due the §-errands are paid in ("2 essence, or twice that in coin"). A burning windmill is a house's essence income burning — ties to the EXCHEQUER plate and the DOMINION ledger's goods. Collateral target for `beastdamage.COLLATERAL` (over 2, within 3). |
| `SM_Civil_ReachFarmhouse` | The common building of the Reach (material plane) | The household's **ring-stone** by the door is the small cousin of the town ring: the folk of a plane are tied to its rings. Levy folk come from these (`fieldLevyOpts`); a farmhouse razed in a siege is a levy that does not come next season. |
| `SM_Civil_LeatWatermill` | Sits on the mill leat that feeds a **moat** | The terrain brief's "river into the moat of varying config": the leat IS that channel; its sluice is what a defender opens to flood the ditch and what sappers cut. Spiral-combed race stones: water on the exotic planes behaves (the plane's physics). |
| `SM_Civil_WritShrine` | The §-post made solid | The errand sign (`§`) the game already draws on the March is this shrine: a bronze seal-plate (the Bureau's stamp — Form S-9, the writ), an offering bowl with coins and a folded paper. A wayside shrine on a battlefield is where a stamped host's writ is read; knocking it down is an insult to the seat (the `66p2 insulted seat` armed column). |
| `SM_Civil_StiltGranary` | Supply made visible | `supply scales every wing` (76): a granary standing = the garrison's share held; a granary burnt = the long-siege doctrine ("the blockade") bites sooner. Its notched tally board is the STORES page's count. |
| `SM_Civil_TownRing` | The ring of nine stones, one mineral per plane | **The** plot object: "The town's ring opens. Your companies come through inside the walls." (`ringArrival`, `popIn`). Nine stones = nine planes; the hearth-stone's worn channel is where the rider arrives. A composite capital (fortcomposite) should seat its ring in the citadel ward; a barbarian camp has none, which is why barbarians cannot be reinforced through a ring. |
| `SM_Troop_Footman` | Every house's foot | Plain undyed surcoat, blank kite shield, kettle helm: **heraldry and faction colour are a material tint + a decal, never a new mesh**. One body serves all houses' spear/shield wings (`UNITS` companies). |
| `SM_Troop_Archer` | Every house's bow and every nest's volleyer silhouette | Same tint rule; the quiver and bow are the only read. |
| `SM_Troop_Knight` | The mounted body, horseless | Sits on any of the 6 mount-kit class bodies (seat 0.74 h, V1210_RIDER_SEAT): rider, companions on horse, a house's knights. Lance upright = at rest; the charge pose is a later variant. |

## 2. The reusability rule (Douglas: "reusability being key")
Three bodies, not three hundred. Diversity comes from (a) **tint** (house colour on cloth, dull/bright iron), (b) **a decal slot** on the blank
shield face and surcoat (the house's device from the heraldry tables already in the game), (c) **props** — a small library of hand-held and
back-worn attachments at the same scale: spear, pike, halberd, sword+buckler, crossbow, sling, staff, banner-pole, torch, scroll-case, ledger,
mason's hammer, surveyor's rod, bell, lantern, sack, writ-board. A profession = base body + tint + 1–2 props. Field renderer: draw the body once
per MARK, props as a second small draw — never a mesh per man.

## 3. THE PROFESSIONS ROSTER — notional, mid-90s / early-00s detail (≈1.5–3 k tris, flat shaded, face and hands painted into the texture,
## big readable silhouettes, no heraldry baked). Every one is a CARD for a later Fable run or a kit-swap on the three bases.
Bases: **F** = Footman, **A** = Archer, **K** = Knight (seated).

| Profession (in-game name) | Base | Kit / prop read | Where it already lives in the game |
|---|---|---|---|
| Spearman / shield-wall | F | spear + kite shield (as generated) | `UNITS` foot companies; `COUNTER.spearwallHalves` braces against the toss |
| Deep-Pikeman (Cavern) | F | long pike, no shield, hooded | the subterranean choke-point log line |
| Swordsman | F | sword + round buckler | melee companies |
| Halberdier / gate guard | F | halberd, open-faced helm | town gate, `guard` in TOWNWALLS stages |
| Levy folk | F | no helm, billhook or scythe, tunic only | `fieldLevyOpts`, the farmhouse's people |
| Archer / longbow | A | as generated | missile wings |
| Crossbowman | A | crossbow + pavise on the back | stage-3+ towns |
| Slinger / skirmisher | A | sling, satchel of stones, bare head | barbarian and nest volleyers (`the stone`, `the dart`) |
| Onager crew | F | no shield, mallet, leather apron | `siege.engines.onager` |
| Ballista crew | F | windlass bar, bracers | `siege.engines.ballista`, `COUNTER.ballistaHp` |
| Sapper / miner | F | pick, leather cap, sack | the breach doctrine; the leat sluice |
| Ladder-man / escalader | F | ladder section on the shoulder, no shield | `engines.ladders` |
| Ram crew | F | hooded, carrying a beam section | `engines.ram` |
| Knight / house rider | K | lance + heater shield (as generated) | the rider, `companyWings` |
| Companion of the School | K | staff across the saddle, book-satchel | the 17 companions (school) |
| Companion of the Gate | K | ring-key on a chain, hooded cloak | companions (gate) |
| Companion of the Reservoir | K | flask bandolier, no shield | companions (reservoir) |
| Companion of the Mending | F | satchel, green tonic flask, no helm | companions (mending); `56b the green tonic` |
| Herald | F | tabard (tint + decal), trumpet, no weapon | `drainSiegeLines` heralds; the crowd (74) |
| Clerk of the Bureau | F | ledger + scroll-case, ink-stained cuffs, flat cap | `clerk` already in SPECS; Form S-9; the writ-shrine |
| Waywarden (guild) | F | surveyor's rod, satchel of chalk, hooded | `TOWNWALLS.nextJob` wants waywardens for stone stages |
| Wright / mason | F | mason's hammer, apron, plumb-line | `readPlanForSiege` — the wrights' chest; townwall jobs |
| Retainer | F | house tint, sword, no shield, ledger-board | `the roster lists every unhorsed person`; quaffs the tonic |
| Lord / seat-holder | K | no lance, raised open hand, circlet on the great helm | `greatGame` lords; the Assize; `isCapital` seats |
| Brigand / barbarian | F or A | furs, axe or javelin, no helm, mismatched kit | nests; the 3 % composite barbarians |
| Monk / shrine-keeper | F | robe, bell, lantern | the writ-shrine's keeper; the crowd's mood |
| Miller / farmer / granary-ward | F | sack, flail, tally board | the civil buildings' people — the ones a beast's collateral kills |

Generate (when there is budget) in **batches of a base**: all F-kit props as ONE prop-sheet model, all A-kit props as one, K-kit as one — a
single Fable call per sheet, then split by UE's mesh tools. That keeps the era look uniform and the count small.

## 4. Roadmap for Opus (no code written here)
1. Finish the asset path: confirm six civil GLBs + three troop GLBs in `live/polyasset/models/`, manifest rows (`models scale` must report 0
   flagged — civil heights are in men, a windmill 7, nothing taller than a fortress keep's 8.4 Un-Colossus mediation).
2. `live/src/civilbuildings.js` (new, additive): place 2–6 civil bodies per total-war field by the March square's works (a farm square → farmhouse
   + granary; a river/leat → watermill; a town → ring in the plaza, shrines at the §-posts; a windmill on the highest civil ground). Each has
   `hp` by stuff (beastdamage.stuffOf), burns like a course, and is a `COLLATERAL` target: a beast flight that misses the wall, a stone that
   overshoots, lands here `over: 2, within: 3`.
3. Consequences, through systems that exist: a burnt granary → `supply` share down for that siege; a burnt windmill → the house's essence line in
   the EXCHEQUER for a season; a toppled writ-shrine → the `insulted seat` column; a ring in a captured citadel → the victor's `ringArrival`.
4. Troops: the field draws `troop-foot / troop-bow / troop-horse` bodies per MARK with the house tint (the heraldry tables) replacing the 2D man
   glyphs where `prefersModel`; the knight seated on the mount-kit body of the rider's mount; professions by kit-swap per §3 as props arrive.
5. Harness gates: every civil body footprints and scales; a stone that overshoots lands on a building; a burnt granary moves supply; nothing in
   the men-only or buildings-absent field changes (the 12.07–12.10 batteries stay green).
