# Grok breadcrumb — v11.60 (2026-10-21)

Point a wright band, and let a nest band burn works. v11.59 (unopposed shields, town-wall pages, red-fort flavor) is in this tree and was not shipped on its own. 11.58 artifacts were left in place.

## What landed

- `o` still orders the square under the rider, and at a town of yours it still raises the walls. Again fortifies; a third time releases.
- `g` gives that same order (`orderWrightsAt`) to the square under the pointer, once the square has been seen. Fog is refused. A left click on the March still rides one step. A town of yours under the pointer takes its walls. The band draws its line to the named square.
- A nest war-band calls `WRIGHTS.pillage` through `torchWorks`, the same burn a hostile column uses, at `PILLAGE_ODDS` (one try in four on the step). The owner string is `nests.pillageOwner` (`nest:` plus the nest id), so a house does not burn its own work by that name. A ward and a fort hold. The band does not open a field.

## Proof

`tools/wright_point_harness.mjs` (pointer order, fog, town walls, the gnolls' step onto a furrow, the ward, the house's own work). `tools/works_harness.mjs` still passes, including `o` and a bandit column's torch. Stamps: screens `11.60`, package `11.60.0`, tally `11.60`.

## Still open, on purpose

- v11.61: a right-click already calls `orderMove`. The siege tick overwrites a ram, tower, or ladder bearer's order, and the river tick clears a move that steps into water off a crossing. `layRiver` still lays a straight band at `COURSE_Z = 0`.
- v11.62: the provocateur's sale (ROADMAP, V1149_SOON_PROVOCATEURS and the regard, badge, web, and honest-mistake notes). The picture: painted engines still have CP437 marks on top; river and locale marks have no painted twin; gnoll and boggart bodies in the bestiary are still the glyph beast.
- 3D nest soldiers stay SOON (V1159_SOON_NEST_FIGURES). Music hosting stays SOON. The C wage ladder stays bridged, not adopted. No upload.
