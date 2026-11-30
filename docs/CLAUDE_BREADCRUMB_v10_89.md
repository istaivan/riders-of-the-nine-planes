# BREADCRUMB — v10.89 (2026-10-17, Claude) — the party pane holds the pointer, and its chip shows the squad's kit

## "it ignores the party pane but runs its hover tool tip on the terrain underneath" — measured

`_out/probes/probe_panehover_v1089.mjs`: after a plain-play frame, no `pane:party` row and no party row existed. The v7.85 restore puts the world layer's rows back only when nothing drawn after the frame's clear registered a row of its own. The Dominion bar (its tabs, the ribbon, the stores) always does. So once the bar showed, the world's rows were never put back: the party pane, its rows, the HUD pane, the minimap, the log band and the pane buttons. The pointer fell through to the map, and the map's card described the tile under the pane. Only the green D's row was kept, which is the v10.85 fix this mirrors.

The bar's rows (`tab:`, `ribbon:`, `store:`) are a strip along the top, not an overlay over the field, and no longer count (`_out/graft_panehover_v1089.py`). After the fix, a frame keeps `pane:party` and one `chain:` row per member, and a pointer over a row names the member, not the tile.

## "INF28 ... a breakdown ... a rebus ... a shield or a weapon or magic items"

The chip is `N+ Inf 28`: N men under the commander, their troop type, and **his own** fighting power (`followerFightingPower`), not the number of men. Hovering the right-hand part of a row (the chip and the health bar) now draws the squad card:
- what the chip means, word by word;
- a quality word for the men's kit (bare / poorly / fairly / well / finely kitted, by the average worth of what each man wears, on the artificers' `specialty.worthOf` scale);
- one row per kind of kit (weapon, shield, helm, body armour, something magic, a bow or launcher, a horse), each led by a drawn icon, with one pip per man, lit if he has it, and `k/N`. Over 30 men, a pip stands for several.

The counting is `live/src/squadkit.js` (pure, self-checked). The member's own card still shows on the rest of the row, and now points to the chip.

`tools/panehover_harness.mjs` uses real pointer moves to check:
- the rows survive with the bar showing;
- a row answers for its member;
- the chip draws the rebus with a pip per man per row;
- a buckler put on one man is counted.

Shots: `_out/shots-v1089-pane2`.
