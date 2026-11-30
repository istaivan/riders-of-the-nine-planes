# CLAUDE BREADCRUMB — v12.20 "THE FORT THAT HUGS THE HILL" (Claude Opus 5.5, 2026-11-14)

*THE SURGE on a fresh 5 h (Douglas: "vigorously do the 'surge' we suggested earlier"), planned at the 12.19 seal with his four answers.
Read `docs/CLAUDE_1221_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_19.md` .. `v12_12.md`, then the top of `ROADMAP.md`.
12.19 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.20 is (every item gated in `tools/v1220_harness.mjs`, OK 10)
1. **V1220_CONFORM - the fort takes its ground** (`live/src/fortconform.js`, written whole; wired in `siege.js` and `sites.js` by
   `_out/v1220/graft_v1220_conform.py`). ROADMAP V1216_SOON_CONFORM, on 12.17's research and siting table. Douglas: hill forts are
   STRONGER, as history says - measured and reported.
   - THE DESIGN TURN (read before you change it): I planned to BEND the fort to the ground. Reading `makeSiege` showed the circuit tells
     the front from the sides by `WALL_Z` (siege.js: within WALL_Z + 2.5 is the front), and that enclosed forts have side and back
     courses laid from the plan's outline - bending the whole fort would ripple through returns, inner wards and the circuit. So the
     fort is SEATED instead: the battle field is a window on the country round the fort's square, and the fort takes the ground its kind
     wants within the window's middle (SEAT_X 12, SEAT_Z 9) - never invented, everything that reads `bf.ground` moves with it (the fight,
     the slopes, the minimap's contours, the painters).
   - THE SEAT, by siting class: a summit kind's plaza on the height; a contour kind enclosing the hill's upper part; a plateau's front on
     its edge; a spur's sides on its falls; a ridge kind's front on the crest; a plain kind on the flattest ground near.
   - THE HUG: the front then sways (HUG 2.0 either way, inside the circuit's front band) to follow its ground - the contour through the
     gate, the crest, or the edge; `siege.wallAt` adds `hugAt`, so every wall consumer follows.
   - THE GROUND'S OWN WORKS: a course whose ground drops CLIFF_DH (1.2) from just inside to just outside stands on a CLIFF - hp x1.5, no
     ladder or tower posted there; a spur's level approach gets a NECK DITCH cut into the height field (0.14) with a scramble (pace x0.6,
     `sites.terrainPace` now multiplies a sample's own `pace`), so the slope physics and the minimap see it.
   - A flat field, a V1168 site, a water or free kind, or `setConform(false)`: byte-identical (gate 1: all 139 kinds).
2. **V1220_RIDGE - the ridge kinds ride the crest** (the Great Wall, the limes, the Dacian walls, the zigzag, the ice wall, the
   chainhold): on a WINDING ridge 25/25 front columns lie within 0.5 of the crest and the front turns 2.95 where the ridge turns.
   CORRECTION TO MY OWN PLAN: I wrote that `fortcomposite.compose` "takes the wall as a function"; it takes `wallZ` as a NUMBER. A
   composite's whole outline strung along a ridge would move the circuit's returns (the risk the seat was designed around) - OWED.
3. **V1220_SHRINE_FOE** (Douglas): a writ-shrine razed on an OPEN field insults the ground's house only if you were its foe - the field's
   other name, matched by name or id as v11.16's Edge-piece drop reads it (`civilbuildings.foeOnItsGround`). A siege is as before.

## Measured on the way (and what it changed)
- **CLIFF_DH**: my first value, 0.3, marked 38 of the real-March census's courses as cliffs. MEASURED over 264 real front courses (4 seeds,
  24 sieges; `_out/v1220/measure_v1220.mjs`): median drop 0.17, 90 % 0.73, 99 % 2.29, max 2.52. 0.3 is a slope (pace ~x0.94), not a
  cliff; 1.2 is the steepest ~2 % (pace ~x0.76 and down). Census after: 4 cliff courses.
- **The contour seat**: weighted front-flatness 1.5 against rise; now 0.5 (the hug follows the contour; the seat's job is to enclose the
  upper part). And I CORRECTED MY GATE: it first measured only a 14-unit strip behind the wall; the class means the fort's own inside
  (its enclosure depth), and over that the seated hillfort stands 0.25 -> 0.39 above its approach.
- **STRONGER, measured** (the motte, a summit kind, on a hill beside it; real makeField + makeSiege + advanceTactical; 6 seeds): on a
  CONTESTED assault (6 companies of 220; with CONFORM off they take it every time) the motte falls at **87 s instead of 58 s**, and the
  attackers lose **202 men instead of 177**. 4 companies: held either way, about the same. 8 companies: off, held at the 300 s clock; on,
  the whole assault BROKE at 56 s - every company's morale below zero with 92 % of its men (fieldcraft.moraleTick: losses x4, flank and
  rear blows, a rout's contagion). I measured that it broke, not which drain did it.
- **The real March** (gate 7, seeds 9001 and 350311): 12 sieges opened by the game, 11 conformed {contour 4, plain 4, summit 1, hillplain 1,
  spur 1; one V1168 site kept its own}; 4 cliff courses; 1 neck ditch; each fought 10 s without a throw.
- **v1115**: GREEN in a clean baseline battery (`_out/battery-v1220-base`: 199 ok / 6 not = the known six). Douglas's rule was "seed its
  mock IF red again" - so `_out/v1220/graft_v1220_v1115_seed.py` is staged and NOT applied. Its red in 12.19 came only from the run
  where two batteries ran at once.
- **Electron still** (`tools/v1220_conform_tour.js` -> `_out/v1220/tour/`): a real siege of a PUKARA (terraced) on "a terraced hill" (the
  Steppe) - the fort seated (10.5, -9) and hugged, 5 contour lines on the minimap, the siege bar, towers, engines and the civil windmill
  standing.

## Verification
`v1220 harness OK 10` · the siege harness gate for gate as the baseline (the known reds keep their counts, 4 and 1; gate 9 draws 252 wall
cells, not 261 - the wall follows its ground) · v1207 OK 12, v1208 OK 9, v1210 OK 14, v1213 footprint OK 5, v1216 OK 9, v1217 OK 11, v1218 OK 2,
v1219 OK 9, civil OK 7 · BASELINE first (`_out/battery-v1220-base`, the 12.19 tree): 199 ok / 6 not = the known six. The 12.20 battery
(`_out/battery-v1220`): **198 ok / 8 not** - the known six PLUS two of 12.20's own, MEASURED green with CONFORM off
(`_out/v1220/off_wrap.mjs`): **v1168 gate 2** (its 'open ground' reference ride ran on a re-seated field: 0.89 paces a second against
2.23) and **v1171 gate 3** (the plan's edge still works with CONFORM on - the gate breaks at 20 s, not 23 - but on the re-seated castrum
the edged run's attackers broke, 'defeat', before the four minutes were up: 625 after 28 + 26 onager shots against 851 after 40 + 38;
`_out/v1220/measure_v1171_v1220.mjs`). Test-only fix, `graft_v1220_isolate.py`: each measured run holds CONFORM off and restores it;
both re-run alone green with their old numbers (1.20 vs 2.23; 851 vs 975) -> **200 ok / 6 not = the known six**. Stamped AFTER the
battery; the version-asserting harnesses re-run (v1132, v1219, screens green; v1203, v1184 the known reds). Line count
**2,833,659 hand-written / 4,696 files**. PLAN v12.20: itch 742 · FULL 855 (6 bundles holding 1,121) · ARCHIVE 4,634.

## Grafts (`_out/v1220/`)
graft_v1220_conform.py (+ fortconform.js, staged then copied with an 'x' open) · graft_v1220_shrine_foe.py · graft_v1220_v1115_seed.py
(STAGED, NOT APPLIED) · graft_v1220_isolate.py (test-only) · measure_v1220.mjs · measure8_v1220.mjs · measure_v1171_v1220.mjs · off_wrap.mjs · ship_v1220_prep.py · ship_chain.sh · tools/v1220_harness.mjs ·
tools/v1220_conform_tour.js.

## Seal
Receipt `_out/release-v12_20.sha256`, sealed 2026-11-13:
```
a3e450fb8a45900c35622bb73ebaeaa063a35bec1e806723684a854ea69a5e56  rider-of-the-nine-planes-v12_20-itch.zip  (371.0 MB)  742 files
cf3215c42e3fdc8ec94e44f5d9efdcaf3f54887cd86df2e2ec116cd53a05a273  rider-of-the-nine-planes-v12_20-win-unpacked.zip  (604.6 MB)  196 files
a1c5cb55f0f62b037a4684d835ceb616c0c5e5907025b4ba79387353706dbbb8  rider-of-the-nine-planes-v12_20_ARCHIVE_FULL.zip  (1709.2 MB)  4634 files
a08ec88327c9fb392138f0caa0e947ba5d39642dfae1a93f7514c13a9652a5e7  rider-of-the-nine-planes-v12_20_FULL.zip  (404.9 MB)  855 files
2323653ac95bf5b61414511e20f2564df9d98b6e49e989a5a7e9d5544e77a824  riders-of-the-nine-planes-v12_20-win64.exe  (515.3 MB)
2323653ac95bf5b61414511e20f2564df9d98b6e49e989a5a7e9d5544e77a824  dist-desktop/RidersOfTheNinePlanes-v12.20.0-win64.exe  (515.3 MB)
```
