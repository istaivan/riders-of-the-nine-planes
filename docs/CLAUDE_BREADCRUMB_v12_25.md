# CLAUDE BREADCRUMB — v12.25 "THE FORT ON THE SLOPE" (Claude Fable 5.2, 2026-11-14)

*Douglas: "ship 12.24, and then as soon as 12.24 ships, on 12.25 ... on 12.24's objectives". Read `docs/CLAUDE_1226_MIDPOINT.md` (the
bookmark), then this file, then `docs/CLAUDE_BREADCRUMB_v12_24.md` .. `v12_12.md`, then the top of `ROADMAP.md`. 12.24 stays sealed.
Nothing uploaded; Douglas uploads.*

## What 12.25 is (gated in `tools/v1225_harness.mjs`, OK 9; stills `_out/v1225/fort`)
1. **V1225_FORT_ON_SLOPE - a siege stands on the steep ground, as real works do** (Douglas: "forts are harmoniously not getting Submerged
   below the ground surface ... real-world fortification mating to the ground"; "super important for when you siamese-the-forts-to-
   composite-multi-modules"). 12.24 kept a fortified scene on 12.23's ground. Now: THE SEAT (fortconform's search, on the real hills -
   it runs on steep ground whatever the site); THE PLATFORM (`steepground.fortSeat`: the rectangle that holds the whole fort - its
   footprint outline, or its front and plaza, plus 3.2 for the front's sway and the wall's thickness - cut and filled to the mean of
   its ground, so every course, tower, gate and every module of a composite fort stands at ONE height and every joint meets); THE SCARP
   (4 units, falling back to the hill; uphill it is a cut face); THE GATE ROAD (14 units, graded from the platform to the natural
   ground). Pads are now circles or rectangles, with their own skirt and a fixed or graded level. THE OLD WORKS: on steep ground a
   site (sites.layGround) lays what the ground IS - rock, a drop, deep water, mire, a thicket - and no heights (the overland's squares
   already are the hill); ditch and moat depths are scaled from the old heights (`ground.depthScale`: a neck ditch 0.24 field units, a
   moat 0.20 - unscaled they were 3.6 and 3.1). `ground.readopt` re-bakes the heights after every layer. No import was added to
   siege.js or fortconform.js: the ground brings fortSeat, readopt and depthScale with it.
   Gate 1 (the one contact test, real makeSiege on a slope under a range): castrum 42 works, 10 fail as the fort lies, 0 on its
   platform; hillfort 40 / 9 / 0; concentric 44 / 11 / 0; great wall 44 / 13 / 0. MEASURED ON THE WAY by that test: a 1.5 margin left
   courses at the swayed front hanging over the scarp by a field unit -> 3.2. Gate 2: the road's steepest grade 0.15, the platform
   1.4 men over the downhill ground. Gate 5: a storm still ends (57 s steep, 51 s on 12.23's ground, the same result).
2. **V1225_ORDER_SPAN_STEEP** - MEASURED (v1168 gate 2 went red): a move order lasted distance + 2 seconds; a company sent 12 units round
   a wall's end on steep rock made 0.6 units a second and its order ran out two thirds of the way. On steep ground an order lasts 5 s a
   unit (it still ends on arrival). The v1168 gate also holds the garrison aside every step (it had come across and met the slower
   company - the gate measures the way round) and runs 60 s.
3. **V1225_HILL_VIGOUR - the beasts on the hill** (`live/src/hillvigour.js`; Douglas: "less penalty going up hill and extra charge bonus
   going down, exacerbated by slope angle"). Each unit's vigour is read once from its body plan (monsterstage.cast -> gesturecore's ten
   plans) or its mount - no new stat on any creature. climb (the share of the slope's pace cost spared), charge (a larger downhill
   bonus that GROWS WITH THE SLOPE'S ANGLE - the drop over the ground between), faces (takes a sheer face as a steep hill), flies.
   Gate 7 on the real slopeFactor / chargeFactor / holdsRidge: up a 22-degree hill a man 0.64, beastmen 0.82; up a 56-degree face a
   man 0.18, kobolds 0.62, sky-reavers 1.00; a charge down a 1-unit drop x1.50 for men on either slope, beastmen x1.66 on the gentle
   one and x1.75 on the steep one; a beast warband does not wait on its ridge; every body the same on the flat.
   Knob: VIGOUR.setVigour(false).
4. **V1225_FATIGUE - how fresh a company is, what tired it, and THE BREATH** (`live/src/fatigue.js`; Douglas: "now that we are going up or
   down hills lets add whether units are exhausted and what tires them out ... in the total war battle sense. they would start out
   fresh"). WAS THERE (fieldcraft.tire, v10.92, unchanged): fatigue 0..1 from 0 each battle; fighting and running tire, standing
   rests; a tired company is slower (to x0.7) and hits softer (to x0.65) - shown nowhere, and a climb cost nothing. ADDED: the CLIMB
   tires (0.1 x the grade a second: a 22-degree hill as tiring as running, a face four times that), spared by hill vigour (a flyer
   not at all); a steep DESCENT (past grade 0.6) tires a little; HEAVY GROUND (wading, mire, thicket, rock) tires by how much it slows.
   What tired a company is kept (the climb / the run / the fight / the heavy ground). FIVE STATES: fresh, warmed, winded, tired,
   spent. THE BREATH - our own mark - is four pips beside every company's banner, going out from the top, green to red; the log says
   the first time one of your companies is tired, and spent, and by what. Gate 8 on the real advanceTactical: twenty units on the
   level a company arrives fresh; the same march up a 22-degree hill, winded by the climb (0.56). Knob: FATIGUE.setFatigue(false).
   NOT changed: morale does not yet read fatigue; the rival's general does not yet rest a spent company.
5. Glyphs: on steep ground one cell in three of a rock flank carries the crag glyph (the solid fill hid the mesh; seen in the fort tour).

## Owed, said plainly
- THE STEPPED CURTAIN and THE BATTER as drawn works: the platform makes every wall level, so no bay steps yet; a fort too large for one
  level (terraced wards, a ridge-long composite) still wants stepped bays. Siege engines are not seated on pads (they move); the
  contact test has not been run over engines in a real storm.
- V1224_SOON_CHASM_BRIDGES, V1225_SOON_SKY_CASTLE (both Douglas, roadmap only; the fort kinds `skycastle`, `cloudmonastery` and
  `mountainhold` already exist in fortcraft.js and are where they will hang).
- Hill vigour: mounts by their own panes (every mounted man is 'the horse under him'); 25 of the 32 body-plan ids could not be probed
  by id alone (they cast by name or edge) - the real field casts them; not measured per species.
- Fatigue: no still was taken of the breath on a tired company; the roster lists do not show the state; morale and the AI ignore it.
- The lean on the gesture-pose path and mounts; a MASS card on a slope; frame cost not measured; the plane's rooms not steepened.
- Known reds: fortress 1i, siege 4/5, v1206.

## Verification
`v1225 harness OK 9` · full `tools/battery.sh _out/battery-v1225`: **BATTERY DONE 208 ok / 3 not** (211 harnesses) - the known reds only: fortress 1i, siege gate 4 (5 company-steps inside unbroken stone; it was 4, and gate 5's single step no longer shows - the count moved, the gap is the same one and is NOT fixed), v1206. v1168 gate 2 went red on the way and is green (see item 2). Stamped AFTER the battery, the line count after the stamp; re-run: v1225 OK 9, v1224 OK 10, v1223 OK 7, v1203 OK 34, v1184 OK, v1194 passed, v1132, v1219 OK 9, v1168 green. Line count 3,289,274 lines / 5,269 files (grand total). PLAN v12.25: itch 754 · FULL 867 (6 bundles holding 1,150) · ARCHIVE 4,675.

## Grafts and tools (`_out/v1225/`)
graft_v1225_fort_on_slope.py · graft_v1225_hill_vigour.py · graft_v1225_fatigue.py (+ live/src/hillvigour.js and live/src/fatigue.js
written whole) · roadmap_sky_castle.py · tools/v1225_harness.mjs · tools/v1225_fort_tour.js (stills `_out/v1225/fort`).

## Seal
Receipt `_out/release-v12_25.sha256`, sealed 2026-11-14:
```
9cada8c3c92e82f7ecf4672c7fe045de15181844061fd1b711d5aac901162b18  rider-of-the-nine-planes-v12_25-itch.zip  (371.3 MB)  754 files
973f75daccabdf77abd1d960d8617d4bee20ae1ec3e6e874809507bbd52e5516  rider-of-the-nine-planes-v12_25-win-unpacked.zip  (604.9 MB)  196 files
a51bf9145911732d24d99dd741481f78df2a787bf904ecb0b4f204413f3b99a7  rider-of-the-nine-planes-v12_25_ARCHIVE_FULL.zip  (1709.6 MB)  4675 files
81452b15f45937365869d1bd7e92faf6be8da4aa065eaa5aff2173a52be66455  rider-of-the-nine-planes-v12_25_FULL.zip  (405.3 MB)  867 files
94a8618c5b0e844c376b541b0ff11c6cc275c2cbdc37a726b7cbcc04e4e23bb3  riders-of-the-nine-planes-v12_25-win64.exe  (515.6 MB)
94a8618c5b0e844c376b541b0ff11c6cc275c2cbdc37a726b7cbcc04e4e23bb3  dist-desktop/RidersOfTheNinePlanes-v12.25.0-win64.exe  (515.6 MB)
```
