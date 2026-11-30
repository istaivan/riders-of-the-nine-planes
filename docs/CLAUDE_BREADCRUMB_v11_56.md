# CLAUDE BREADCRUMB — v11.56: The Front

**Date:** 2026-10-21 · **Agent:** Claude (Opus 5.5, xhigh, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_55.md`

## The brief

Douglas: "an equally vigorous go with opus at delivering 11.56 with the same scope" (80% Total War assets, 20% deep systems on the Great Game, menus and HUD), the 11.55 owed list as its natural next step. Mid-version: "we've lost the listing of the Malbolge in the stanchion display … it used to list out the Malbolge program with the cute animation … check the versions where it still exists"; and two SOON entries for the fortified town.

## The frontage model (the 20%; `V1156_FRONTAGE_ADOPTED`, docs/GREAT_GAME_ANALYSIS_v11_55.md §2.6)

Each change below was measured to move the verdict before it was adopted; `_out/probe_frontage_v1156.mjs` runs the equal-men shapes (32 seeds) and the host ratios under any combination of switches.

1. **The charge was a company's own size.** `(0.012 + jitter) * u.men0` per pairing: a big company bled for being big, never for what it fought. Now each face exchanges the **smaller of the two fronts**, a company on k faces splitting its front k ways. Losses went from 3:1 to even on every shape — but the few now won 16/16 at 2 v 6: the small companies queued and were beaten in detail.
2. **A line was as wide as its company count.** Every host-scale company deploys three marks wide; spacing was `spreadSpan / n`: two companies of 2,100 stood six paces wide, six of 700 twenty-eight. Now **a line is as wide as its men**, its span the wider of the two lines the old deploy would have drawn (so no line is wider than before; the first try spanned the whole field and put a wing off an 80-column camera, screens 66p5). Reserves stand behind their line's centre.
3. **Depth.** A company's front stays full until it has lost half its men (`front = min(men0, 2 x men)`): the shipped pace returns (4 v 4: 38 s as before).
4. **The rout counted companies and centres.** `_out/probe_frontage_trace_v1156.mjs` traced 3 x 1,400 v 9 x 467: an exactly even exchange, every break within half a second at 37 s, decided by a cascade — the rout's reach was 9 paces between **centres**, so it chained down a line of small companies 3.7 apart and never reached between big ones 11.8 apart. Now a rout shakes by the **share of its host** that broke and reaches neighbours **edge to edge**.
5. **Measured and withdrawn:** the flanking wrap (no change, again), a rout weighed against its neighbour (identical figures: neighbours are the same size), the standard's reach by frontage share (34–75%, no better).

**Result, 32 seeds a shape (left wins):** 2x2,100 v 6x700 21; 3x1,400 v 9x467 21; 4v4 16; 6x700 v 2x2,100 15; 1x4,200 v 3x1,400 19; 2x2,100 v 3x1,400 26 — every shape 8–26 of 32 (shipped: 0 or 32), the leans running both ways; losses even on every shape; hosts 1.41x and 2x 12/12, equal 4/12. The siege's and river's mass weights (written because "the field's melee ignores size") are 1 under frontage; their narrowing (a breach, a bridge, a ford), the rubble and the water stay. Lopsided battles run longer (2x hosts ~50 s, were ~28 s); recorded, no pace knob added.

## The wall follows the plan (`V1156_DXF_WALLS` + three fixes)

`fortcraft.frontTrace(f)`: the plan's front (the side its gate faces), the frontmost CURTAIN/TOWER/GATE in 49 columns, gaps bridged. `siege.wallAt(siege, x)`: WALL_Z bent by it, scaled from the plan's width to the field's and held within ±3 paces. Every rule that read WALL_Z for a company, an engine, a tower, a target or the overlay reads `wallAt`. The harness reads the same layers out of the **shipped DXF library** and compares: three consistency bugs surfaced and were fixed — a gate's gap seen through to the back wall (46 paces; a column behind the plan's middle is a gap, from either source), the ram's arrival tested against the gate's stretch while the company was held at its own (siege §5 undecided), and a tangent lost to `8.400000000000006` (3.4 paces). After: the DXF and the recipe agree on all 112 plans, worst 0.005 paces. Shots: `_out/shots-v1156c/00-walls-star-fort-traced.png`, `01-walls-close-traditions-cards.png`.

## The traditions on the field (`live/src/fieldschools.js`, `V1156_FIELD_SCHOOLS`)

A house's wings carry its household schools (the board's own `householdSchools`), one to a wing, engines excepted; the rider's company its followers' schools (`schoolsPresent`); the rider's house is never hashed. All ten work, each true to its lore line (see the file's head). Friends are measured edge to edge (the frontage lesson again); Plainsong's note is six seconds because, measured, even a reserve is in the press by eight. Drill: 0.85 of the melee's bite (fieldcraft); Lamplight: a lit shooter's range x1.15. The card says the school and paints its class icon. Proof: `tools/field_schools_harness.mjs` (5).

## The Malbolge listing (`V1156_WARD_LISTING`)

Measured, not assumed: on a real portal crossing at speed the ward deciphers ("ONE STANCHION IS LOOSE.", 189 bytes, 71 steps) and the passage is set — and both are painted **0 times** over ten seconds, because the same keystroke hands the rider to the March and the March never drew them. The same probe against the shipped 3.30, 5.52, 9.50 and 11.30 builds (extracted to `_out/prior-run-v*/`, run as shipped) gives the same 0; the code is identical in every version since 2.35. The one recorded sighting is the v3.27 entry: in 3.26 the March hand-off crashed, leaving the rider on the plane "after the Malbolge ward listing had already drawn". The March now draws both, last. `tools/ward_listing_harness.mjs`: before, 0 of 384 frames; after, every frame of the 6.4 s and every glyph one of the program's own. Shots: `_out/shots-v1156/`.

## The 20%, smaller

- **The season count rides the save** (`V1156_SEASON_SAVE`): `_season` was never saved; a dozen seasonal rules restarted at 0 on every reload. An older save counts from its calendar (day 129 → season 1).
- **The field's HUD** (`tools/field_hud_probe.mjs`, four sizes): inset and buttons clear, nothing off-screen; every card's click box shared a pixel with the next → 13 px (`V1156_CARD_ROWS`).
- **A company's mirrored cast washed the whole field** (`V1156_CAST_WASH`): the bright surge painter's full-field "press" was written for the rider's own surge; since 11.54 every company cast went through it. Found in the shots; replayed headless to name the cause.

## SOON (recorded at Douglas's word)

`V1156_SOON_TOWN_SIEGES`: the city-wall progression (each stage a fortcraft kind from its DXF plan) and the town besieged over its own walls, the capital as several circuits — the Constantinople case.

## Owed

- The fortified town (SOON). The menus' reachability map (analysis §3). Whether the rider's power keeps pace with the transfer-driven board of 11.55. Music hosting (SOON).

## V1156_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 by `tools/ship.sh 11.56`. Battery `_out/battery-v1156`: 137 ok / 0 not (a first run failed on the v11.20 harness's flat-0.12 rout fixture, kept as `_out/battery-v1156-rout-fixture`; the fixture now reads the rule). Probe `11.56.0`; receipt `_out/release-v11_56.sha256`. Nothing uploaded; the root stayed ASCII. (V1156_RELEASE_RECEIPT)

