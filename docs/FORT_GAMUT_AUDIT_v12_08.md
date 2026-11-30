# FORT GAMUT AUDIT — v12.08 (Aura / Fable 5.1, 2026-11-13)

*Douglas's order: "re-check that the possible forts are genuinely diverse and come from the full range of historical and fictional forts
out there (non-infringingly)." Method: `tools/fort_gamut_dump.mjs` dumped every plan in `fortcraft.FORTIFICATIONS` with its form, layers,
closedness and `pickFor` reach (3 stages × 16 families × 64 seeds), then each archetype on the checklist in `docs/AURA_1208_MIDPOINT.md` §3
was looked for by name or by distinguishing geometry. Non-infringing = generic architectural archetypes under their real historical
names; no named franchise fortresses anywhere in the list.*

## Verdict
The gamut was already broad and honestly sourced — 112 kinds on four shelves (60 historic, 32 fantasy, 15 trope, 15 crossings), with
real provenance lines on every entry — and it is now **124 kinds / 139 plans**, every kind reachable at some stage/family, every plan
footprinted (130/139; the nine open ones are walls, cliff holds and crossings that fight open by design), 117 closed.

## Coverage by era/region (present before the audit)
| Band | Plans present |
|---|---|
| prehistoric / ancient | palisade, ringfort, crannog, pā, boma, gord, oppidum, hillfort (multivallate), broch, nuraghe, cyclopean, murusdacicus, stonecircle, zimbabwe, buhen, ganuwa |
| classical | castrum, marchcamp, shorefort, limes, theodosian (triple wall), greatwall |
| medieval Europe | motte, shellkeep, towerhouse, peel, kirchenburg, concentric, crusader, ordensburg, kremlin, cite, doublewall, burh, trelleborg, sich, tidal, tidalabbey |
| Islamic / Africa / Asia / Americas / Pacific | kasbah, ribat, alcazaba, mughalfort, durg, tulou, wengcheng, hwaseong, sanseong, hirajiro, yamajiro, pukara, zigzag, plateau, presidio, pā |
| gunpowder | sconce, redoubt, traceitalienne (star), vauban, martello, blockhouse, wagenburg |
| fantasy / trope | 47 (treecity … library), each tied to a plane family |

## Gaps found and filled (V1208_GAMUT, appended after the crossings so no sheet index moved)
| id | archetype | form | why it was missing |
|---|---|---|---|
| gusuku | Ryukyu curved‑wall castle | contour, 2 rings, cliff | East Asian coverage stopped at Japan/Korea/China |
| bastle | Border fortified farmhouse | tower, square, barmkin | the smallest stone fort tier had only towers |
| wasserburg | moated water castle | castrum, rounded, moat | moats existed only on concentric/japan forms |
| promontory | Iron Age headland fort | contour, 1 ring, cliff, ditch | banks‑across‑a‑neck was absent |
| ziggurat | stepped temple‑platform precinct | concentric, 3 rings, brick | Mesopotamia had only Buhen‑type river forts |
| polygonal | 19th‑c. polygonal fort | star, 6 points, no ravelins | gunpowder stopped at Vauban/Martello |
| cliffdwelling | cliff‑alcove pueblo | cliff | no Americas cliff hold (fights open, like mountainhold) |
| moatedtemple | Khmer moated temple‑city | concentric, wide moat | Southeast Asia absent |
| mudtowers | Hadramawt/Sahel tower‑city | kasbah, tall, 6 towers | mud tower‑houses behind one wall absent |
| castlecompound | Ethiopian royal compound | enclosure, inner 3 | sub‑Saharan stone had only Great Zimbabwe |
| coastalwalled | Yucatán walled coastal city | castrum, 3 gates, sea side | Mesoamerica absent |
| bergfried | German refuge‑tower hill castle | motte, stone keep | Central European hill castles absent |

## Still deliberately absent
Named franchise fortresses of any kind; modern concrete lines beyond the generic `polygonal`/`blockhouse` (out of period for the game);
anything requiring a form the generator does not have (a true trace with orillons — `star` approximates it).

## Proof
`node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs` → gate 11: **124/124 fort kinds reached by stage 1/2/3 = 28/28 68/68 75/75;
every one footprinted**; census 130/139 footprinted, 117 closed; selfcheck 192/0. Dump: `_out/fort_gamut_v1208.txt` / `.json`.

## For the fort‑mesh phase (6)
The materials actually used across the 139 plans: stone 51, earth 20, timber 15, brick 9, brass 6, rock 5, obsidian 5, ice 4, thorn 3, and
singletons (crystal, paper, glass, livingwood, bone, fungus, salt, shadow, cake, cloth, water, rope). Mesh kits in that order.
