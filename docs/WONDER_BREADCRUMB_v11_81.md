# WONDER BREADCRUMB v11.81 — The farther ring

_Grok, 2026-10-24. Douglas: double the counts of harvestable resources, march terrains, troop types, random-name elements, equipment of every kind, and the planes. The new planes are new kinds, and the systems that already read a plane, a terrain, a troop, a name, or a piece of gear read the new ones._

Counts, not yields. Grade odds, the four troop caps, the six wing kinds, the twelve founding spells, the pack, the worn slots, and the nine home planes stay as they were.

## What doubled

- **Planes.** `PLANES` is 54. The nine home planes stay. A farther ring of twenty-seven sits after the Outer Eighteen, depths 28–54, `home: false`. Five new arcana (brine, silt, gale, marrow, gilt) form a second ring: brine beats silt, silt beats gale, gale beats brine, marrow beats gilt, gilt beats marrow. A match across the two rings is 0. The old five are unchanged. `arcanaMatch` was not rewritten. Sunder opens a far membrane by the same `by` it already uses. No spells were added.
- **The rider kernel.** `plane_count` is 54. `home_plane_count` stays 9. New match cases fire only for kernel ids 6–10, which are not the `ARCANA_ORDER` indexes. ABI stays 78. `tools/wasm/test_rider_kernel.mjs` printed `PASS  wasm === twin across all 20,379 checks`. The duel edge is a separate index space; `jsArcanaEdge` carries the five new pairs, and the harness calls that function.
- **March ground.** Eleven new terrains (heath, mead, chalk, brake, orchard, tor, scarp, pan, drift, fen, bog), emitted only on a farther arcana, after the waters are carved. Old marches stay byte-identical. Scarp is passable at cost 4.
- **Harvest.** Twelve farther rares, including tide-mane, so `RARE_RESOURCES` is 24. Five new seam rows. A far plane's census, water, relief, and fluids are read by the systems that already had those tables.
- **Troops.** `TYPES` is 24. The canon twelve stay in front. No wing kind was added. An unnamed retainer is still knights.
- **Names and gear.** The name pools and the kit tables double at runtime (`doubleNamePools`, `twinSlotTable`, `twinList`). Letters and apostrophes only. No new pack slot and no new power.

## Town works

The first battery was `BATTERY DONE 156 ok / 4 not`. The works miss was real: `surveyGround` skipped any terrain absent from `TILE_WORK`, and a wright's `on` list named only the old eleven. `V1181_FARTHER_WORKS` pays each new ground its parent's magnitude into the new good's store. Children sit with their parent in the reeve's order, and the old eleven keep their order among themselves. A way may be laid on the new grounds, including scarp. Felling and draining stay the player's call, on forest and swamp.

The Zig twin's `Tile` was `enum(u4)` and could not hold 22 kinds. It is `enum(u8)`. The window was already `u8`. The module was built to `_out/zig-works-v1181/z.wasm`, `works_parity.mjs` agreed on 4000 surveys and 12072 works, and that file was then copied onto `live/polyitch/pkg-zig/zig_module.wasm`.

## The other three reds

Measured, then fixed in the fixtures. The press rules were not retuned.

- **Seat.** One house is generated per plane, so the board is 54 lords. On seeds 9410 and 113404 that field's coalition buried the planted giant. The two harnesses set every other lord to power 1, no vassals, and at most one holding. The planted house is then the claim the test describes.
- **Siege.** Seed 11550's first Reach region is `reach:0,0` over `siltbed_1`. The fort there is theodosian, six towers. The bar was telling the truth. The harness now requires `towers ${laid}/${laid}` and a gate at 100%.
- **Wrights.** On seed 11470 the band raises a windmill on hills. Twelve souls fill the roads, the ford, and the water, and do not reach that hill. The thirteenth soul works it, and the town's take goes from 58 to 60.

## Proof

`tools/v1181_harness.mjs` printed `V1181 OK` (50 checks) before the battery. Grafts: `_out/graft_farther_v1181.py`, `_out/graft_farther_say_v1181.py`, `_out/graft_farther_works_v1181.py`. Cache-bust: every `?v=` in `live/index.html` is 11.81.

`tools/battery.sh _out/battery-v1181` — `BATTERY DONE 160 ok / 0 not`. Asar checker `_out/verify_asar_v1181.py` printed `ASAR OK v11.81`. `tools/ship.sh 11.81` printed `SHIP DONE`. Probe `"version":"11.81.0"`. Receipt `_out/release-v11_81.sha256`: itch `27e4d66c527e3962c4815febc0aa77adf3148c81c0566df58e1db22f8cdca219`, exe `b8725a0c656335188ca9bdfb5ee974313cee9d5b42011fd0db8f40df2c2e4760` (same hash for `dist-desktop/RidersOfTheNinePlanes-v11.81.0-win64.exe`). Nothing uploaded.

## Left as they were

Squared bite rates. Tactician thresholds 55/30, on the essence surge only. `assizeVote`. The ceremony shortlist of five. Council continuity. The countryside scale. The sixteen dungeon lithologies (`enum(u4)`). The eight Reach biomes. The Odin cadastre, still 9×8. The twelve spells. The rust modulus in `lists.rs`, still the old five; JS is the authority. Mounts, still 24. `HOME_PLANE_COUNT` 9. The "nine planes" line in the Unmaking log, the Nine as home, and the shell's "Nine planes, one Seal."

Extending `PLANES` from 27 to 54 gives each non-seed Reach cell its own plane. The 27 seed cells stay. The beneath-map of the other cells changed. History docs and `_out/prior-*` that hardcode 27 were not rewritten.

## Still open

Nested submenu routes other than the housebook-over-plate path. Ordinary caster wings still aim at the nearest foe. Seed 8840: a united coalition of about 195 outgrows a capped claim of about 140 at the squared bite. Play that. Do not retune it. Polyasset and polyitch stay on their own approved line.
