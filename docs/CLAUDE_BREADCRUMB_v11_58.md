# CLAUDE BREADCRUMB — v11.58: The Fortified Town

**Date:** 2026-10-21 · **Agent:** Claude (Opus 5.5, xhigh, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_57.md`

## The brief

Douglas: "in 11.58 start seriously working the fortified town" (ROADMAP `V1156_SOON_TOWN_SIEGES`: "take the entirety of the fortress designs in total war and finally, then, have sieges of fortresses of civilian towns, just as constantinople was ALSO a huge fortress in real life … the entire fortress city wall improvement progression"), and "the precise total war minimap innovation … red … blue … click on the minimap to rapid-slew … manipulate the view angle in a horizontal sense … a brand new minimap specific to -inside- the total war battles."

## Where it started from (read, not assumed)

A town had no walls in the siege model; the one wall figure was edgepieces' `edgeLift().walls`, a guard bonus read by `NESTS.townGuard`. Bands and hosts met towns as a dice clash against the guard; sieges opened only at the March's freestanding forts; `orderWrightsHere` refused at a town ("A town keeps its own walls"). Towns change hands through `takeTown` and the allegiance path.

## The fortified town (`live/src/townwalls.js`, `V1158_TOWNWALLS`)

- **Stages** (`STAGES`): open → a ditch and palisade → an earth-and-timber wall with a gatehouse → a stone curtain with towers → flanking towers and a barbican → a double circuit and a moat (2 circuits) → the great land walls (3). Each lists real catalogue kinds; `kindFor(stage, family, seed, circuit)` prefers the plane family's own and steps an inner circuit down a stage. `capFor`: chapter house 3, town 4, seat 5, capital 6.
- **Raising**: "Raise its walls" at the gate of a town of yours, or `o` at its gate; `orderTownWalls` sends the nearest band that can (stone stages are waywardens'); the band's order, revalidation and completion run through the existing wrights loop (`wrightsChoose`, the `still` check, `applyTownWall`). Rival houses with twice the stage's cost raise theirs (warlike 35% a season, others 12%), said when seen.
- **Guard**: `townGuard`'s walls = edge pieces + `guardBonus(stage)` (3, 6, 10, 14, 18, 24).
- **The March**: a ring round a walled town, heavier for stone, one ring per circuit.
- **The siege**: "Lay siege to …" at a rival's walled town (`besiegeTown`); a rival host reaching your walled town with you in it (`meetRivalArmy`) must assault the walls. `openSiege({ town, circuit })` lays the stage's kind (its plan's traced wall, its material); `townSiegeAftermath`: taken with circuits left → `_pendingCircuit`, opened by `combatLeave` the moment the field closes; taken at the last → slighted a stage and `takeTown` (yours) or `townFallsTo` (theirs); held → the host goes home lighter.
- `tools/town_walls_harness.mjs` (5): raised in 8 steps, guard 8 → 11; the siege laid over a concentric castle; two circuits, concentric then kremlin, the town changing hands only after the second, slighted to a barbican; a host must assault your stone curtain.

## The battle minimap (`live/src/fieldminimap.js`, `V1158_FIELD_MINIMAP`)

Bottom-left above the controls, square, a fifth of the screen's height. The field from above: the siege's traced wall (gate and breaches coloured), towers and plaza; the river, its ford and bridge; companies as blocks as wide as their fronts, the rider's side (always the left) blue, the other red, the broken grey, the selected outlined, the engaged edged; the camera as a wedge from the eye to its look point. A press and release slews the eye so the view looks at that spot (`slewTo`/`tickSlew`, eased, about 0.2 s to 95%, 0.40 s to rest); a drag orbits the heading about the look point (`orbit`). The edge scroll keeps off the map. `tools/field_minimap_harness.mjs` (4), through the game's own pointer handlers.

## Owed

Town walls on the town pages and the city screen; honours for walls and circuits; a besieged empty walled town of yours still resolves by the guard (walls counted) rather than a field; the inner circuits in the plan inset.
