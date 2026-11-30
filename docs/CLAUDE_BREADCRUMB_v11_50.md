# CLAUDE BREADCRUMB — v11.50: The Works and the Forts

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_49.md`

## Douglas's asks

1. "continue on the direct deferrals and present concerns to get us a ship of 11.50".
2. "start putting mines out there as something that workers could build besides roads, that full gamut of out-building improvements on squares within a city's radius and to draw from the full range of sid meier's civ series and colonization and master of magic 1 and 2 in a noninfringing manner … with the specific flavor of this game and the plane-specific exotic edge cases. and also freestanding fortresses."
3. Then: Rome Total War 1-style siege battles (rams, towers and the rest), the river battles of that era, and six to twelve battlefield locales in 3D (mountains, shorelines, each plane's geodetic profile and exotics).

These were staged and announced:

| Version | Content |
|---|---|
| 11.50 (this) | the works and the forts |
| 11.51 | siege battles against those forts and the walled towns |
| 11.52 | river battles (bridges, fords) |
| 11.53 | the battlefield locales |

## The present concern, closed: verify_js tells the truth (`_out/graft_verify_baseline_v1150.py`)

`tools/verify_js.py` had exited 1 on every clean tree since v4.77, so the suite shipped amber and Astra's 11.44 finisher stopped on it. Two causes, both measured:

1. **The re-export false positives.** `scope_check.free_constants` read the names inside `export { A } from '...'` as constant reads (factor.js's four). Such a statement is now blanked before the scan, as imports are.
2. **The inherited unused imports.** The 137 of them, across 12 modules, are now a baseline (`tools/verify_baseline.json`). Only a NEW unused import fails the run.
   - `--write-baseline` re-records the list after a cleanup.
   - Removing them would be subtraction, which stays Douglas's call.

verify_js now exits 0 on a clean tree. With an empty baseline it reports the 137 again, which proves the baseline does the filtering.

## In it: the gamut (`live/src/wrights.js`; grafts `_out/graft_wrights_gamut_v1150.py`, `_out/graft_wrights_mills_v1150.py`, `_out/graft_wrights_orders_v1150.py`)

The ideas come from the old games; every name and number is ours. Shafts (the mines) have stood since 11.47.

| Work (stage 1 → 2) | Ground and gate | Lent by |
|---|---|---|
| watermill → mill-race | plains beside water or a ford | Civ IV, Colonization |
| windmill → post-mill | hills | Civ IV |
| toll-house → waystation | any ground with a way under it | Civ V trading post |
| leystone circle → ley-node | beside a shrine or obelisk; waywardens; 8 essence; pays essence | Master of Magic node-melding |
| cinder-kiln → slagworks | Ember sand | the plane's exotic |
| ice-house → frost-cellar | Rime plains and hills | the plane's exotic |
| tended grove → elder grove | Verdure forest | the plane's exotic |
| gloam-orchard → shade-garden | Umbra swamp; essence when grown | the plane's exotic |
| star-well → astrolabe tower | Aether hills; waywardens; essence when grown | the plane's exotic |

- **Context.** `tileCtx(march, x, y)` reads the March's arcana, set by game from its plane (`arcanaOfMarch`), and whether water or a ley site lies beside the tile. `jobFor` takes it.
- **The mills lean toward coin.** Measured: at grain 2 a post-mill out-bid the water-meadow (4.32 vs 3.84), so every hill town would have chosen mills over furrows. The mill's second stage is now grain 1, coin 2 (`V1150_MILLS`).
- **Automatic choices never spend essence.** A band never builds a leystone on its own; it takes an order.

**THE FORTS**, a layer like the ways, can stand on any open ground, in or out of a town's radius:

| Fort | Built by |
|---|---|
| stockade | any band |
| fort | waywardens only |
| fortress | waywardens only |

This follows Colonization's stockade, fort and fortress, Civ's fortress and Civ V's citadel.
- `fortBlocks`: a fort bars every house's hostile column except its builder's.
- Columns never pillage a fort; its fall belongs to the 11.51 sieges.

**Pillage.** `pillage()` burns another house's works back a stage: a grown work drops to its first stage, a first stage becomes bare ground, and a way drops a grade. Warded ways and forts hold.

**Rival towns** improve by their house's agenda (`rivalFocus`: war gives industry, hoard gives trade, expand gives food). They build their plane's exotics too.

## In it: the game (`_out/graft_game_works_v1150.py`, `_out/graft_help_o_v1150.py`)

- **`o` on the March** orders your nearest band to the rider's square:
  - first press: the best work the ground allows (a leystone where the ground offers one);
  - `o` again: fortify the square instead;
  - a third `o` releases the band to its town's charge;
  - when the fort's next stage is beyond the band (hedgewrights asked for a fort), the second `o` releases it and says why.
  - Not on a town's own square. The order comes first in the band's choice and clears when done. It rides the save with the band.
- **Hostile columns** (reprisals, bandits, field hosts, planar warps) treat another house's fort as impassable and step around it.
  - Bandits, field hosts and warps may also pillage: a quarter of their marching steps, seeded.
- **Essence each season** from the leystones and the grown exotics: yours goes to your purse, a rival's to its house's `essenceBank`. That is the bank its 11.48 surges spend.
- **Drawing:** a fort is a palisade square with one crenel per stage, in its builder's colour. The new works have their own marks.
- **Help:** the March help lists `o` and `o o`.
- **Two deferrals closed:**
  - the trainer's card says "N in the stalls: T to choose" (owed since 11.49);
  - a click on the small Speculum opens the governor view (owed since 11.48).
- **Proof:** `tools/works_harness.mjs`, 9 checks:
  1. self-check;
  2. the plane gates the kiln;
  3. o, o o, the stockade raised, the release;
  4. a stockade bars a field host, with a control run where the same host crosses without it;
  5. pillage;
  6. essence, yours and a rival's;
  7. the fort and marks drawn, and LOOK;
  8. the card's stalls line;
  9. the Speculum click.
- **Shots:** `_out/shots-v1150/00-works-forts-march.png`, with the close-up in `01-forts-closeup.png`.

## Owed (next)

- **11.51 sieges.** A hostile host that reaches a fort or a walled town fights an RTW1-style assault: walls, gates, rams, siege towers, ladders and artillery. Forts are the first targets.
- **Rival forts.** Rival houses don't raise forts yet; `rivalChoice` builds works only. They should fortify their borders once sieges exist.
- **Ordering where to aim.** `o` works on the rider's own square; a cursor-picked square would be kinder on the big March.
- **11.52 river battles; 11.53 battlefield locales,** as announced.

## V1150_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 10:03 by `tools/ship.sh 11.50`. Battery `_out/battery-v1150` 128 ok / 0 not (the earlier run is kept as `_out/battery-v1150-speculum-fail`: 127/1, panorama_harness §6, where the new Speculum click took the F10 toggle's press; fixed by `_out/graft_speculum_buttons_v1150.py` and `_out/graft_speculum_pane_v1150.py`). Probe `11.50.0`; receipt `_out/release-v11_50.sha256`. Nothing uploaded; the root stayed ASCII. (V1150_RELEASE_RECEIPT)
