# Grok breadcrumb — v11.61 (2026-10-21)

Point the engines, and lay the river on the ground's own water. v11.60 is shipped (zips and the Windows exe). This tree keeps that code.

## What landed

- A right-click was already `orderMove`. The siege tick put a ram, tower, or ladder bearer back on its assigned stretch every step. A click or a manoeuvre now sets `_playerOrder`, and that steer is left alone. A tower or the ladders work the wall stretch that was pointed at. A ram still only beats the gate: pointed somewhere else, it goes there and bites nothing. When the engine's work is done, the company is released.
- A move whose destination is on the other bank is sent to the near lip of the nearest open crossing, then across, then on (`aimCrossing`, `_thenCross`). Ice and a dry bed are not routed. An order aimed at a crossing is not cleared when the company meets the water off one.
- `layRiver` with `fromGround` reads the battle ground. Where that ground has water, the course is that water, and a short wet cluster is the ford. Where it has none, the band stays across the middle. `openRiverBattle` passes the ground.

## Proof

`tools/field_orders_harness.mjs`: siege, river, and fieldcraft self-checks; `orderMove` owns the company; `orderHalt` clears it; a move across goes to the near lip. Stamps: screens `11.61`, package `11.61.0`, tally `11.61`.

## Still open, on purpose

- v11.62: the provocateur's sale (ROADMAP, V1149_SOON_PROVOCATEURS and the regard, badge, web, and honest-mistake notes). The picture: painted engines still have CP437 marks on top; river and locale marks have no painted twin; gnoll and boggart bodies in the bestiary are still the glyph beast.
- 3D nest soldiers stay SOON (V1159_SOON_NEST_FIGURES). Music hosting stays SOON. The C wage ladder stays bridged, not adopted. No upload.
