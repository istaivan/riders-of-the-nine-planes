# CLAUDE BREADCRUMB — v12.17 "THE LIE OF THE LAND" (Claude Opus 5.5, 2026-11-13)

*Read `docs/CLAUDE_1218_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_16.md` .. `v12_12.md`, then the top of `ROADMAP.md`
(V1216_SOON_RELIEF and V1216_SOON_CONFORM hold Douglas's full asks). 12.16 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.17 is (every item gated in `tools/v1217_harness.mjs`, OK 11)
1. **V1217_BEAST_FORT - the lesser beasts at the wall** (`beastsiege.aimLesser`, called beside the Edge beasts' aim in siege.tick).
   WALKERS (brute / colossus plans: ogres, bugbears, constructs) butt the nearest course or the gate in contact - weight heads x (mass - 1)
   x the matter: timber takes it, earth less, STONE NOT AT ALL; a gate is iron-bound wood. FLYERS (winged: sky-reavers) go over the wall
   for the ENGINE PLACEMENTS - the wall towers and the defenders' own engines - silencing a tower and pulling its crew off the wall; the
   towers shoot back. Real siege.tick: 300 men's weight of ogres break a stockade gate in 26.1 s (a ram 6.9), beat at stone 60 s with no
   scratch, breach timber in 20 s; sky-reavers silence a fort's tower in 21 s; goblins and beast-free sieges untouched.
2. **V1217_SLOPES - the slope physics** (`live/src/slopes.js`, written whole; NOT relief.js - see the note below). One height function
   (the field's ground x relief) now drives: the CHARGE (its shock grows with the drop it runs down, dies uphill: the same horse charge
   x7.02 down a hill, x0.88 up it - 12.16 gave x4.68 from the standing bonus only); MISSILES (a shot reaches x1.35 down, x0.70 up; a crest
   between HIDES the target); ESSENCE BLASTS (spreading down the fall, shadowed to x0.4 behind a ridge); THE AI - the cat and mouse: the
   side on the higher ground walks to its MILITARY CREST and waits for the foe to climb into it (first contact 12 s instead of 7; every
   field still ends, HOLD_MAX 90 s). On FLAT ground every factor is exactly 1: 12 flat fields identical to 12.16 man for man. The same 450
   men win 8 % on the flat and 100 % holding a hill against 480. March pace by grade x ground was already there (slopeFactor x terrainPace).
   MEASURED AND FIXED ON THE WAY: my first hold waited at the BACK of the plateau - the attackers walked up onto the flat top and the hill
   gave nothing (the hill side won 30 %, not 100 %); holding the crest fixed it.
3. **V1217_FORT_SITING - the research first** for THE FORT THAT HUGS THE HILL: `docs/FORT_SITING_RESEARCH_v12_17.md` (12 cited sources:
   contour and promontory hillforts, the Japanese yamajiro / hirayamajiro / hirajiro, Vegetius and the castra's level ground, the spur
   castle's neck ditch, Masada's cliff-edge wall and ramp, the Indian giri-durga) and `live/src/fortsiting.js`: a SITING for all 139 fort
   kinds (summit 22, contour 8, spur 6, plateau 4, hill-on-plain 11, terraced 4, plain 41, ridge 6, water 17, free 20). The conforming
   geometry that lays the footprints on the relief by these rules is 12.18.

## A mistake, caught and undone
Writing the slope module I first named it `live/src/relief.js` and OVERWROTE the existing v9.20 relief-columns module (the Dawnbreach and
the Duskbreach; imported by game.js, greatgame.js and five harnesses) - the Write tool said "updated", not "created". It was restored
byte-exact from the sealed 12.16 ARCHIVE zip (sha256 20a57b50..., the same as the FULL zip's copy) before anything ran on it, and the
relief harness passes; the slope module is `slopes.js`. New modules since are created with an open that refuses to overwrite.

## Verification
`v1217 harness OK 11` · `v1216 OK 9` · every battle harness (fieldcraft, field orders, live battle, casualties, field motion/freeze, army
size, field schools, match, autofire, press grace, footprint) passes · selfcheck 207/0 · full `tools/battery.sh _out/battery-v1217`: **BATTERY DONE 197 ok / 6 not - the known six.** But one known-red
gate MOVED and was measured: `siege_harness` gate 5 went from 1 to 5 company-steps inside unbroken stone; with SLOPES_ON off it was 1
again - the crest walk was carrying companies into the walls. FIXED: `slopes.holdsRidge` stands aside in a siege (the high ground there
IS the wall, and the siege moves its own men); gate 5 is back to 1 and gate 4 to 4 (both as 12.11-12.16); v1217 OK 11, v1210 OK 14,
civil OK 7, v1216 OK 9, v1208 OK 9 re-run after the fix. Line count **2,831,157 hand-written / 4665 files**. PLAN v12.17: itch 740 files · FULL 854 files (6 bundle(s) holding 1107) · ARCHIVE 4619 files.

## Grafts (`_out/v1217/`)
graft_v1217_beast_fort.py · graft_v1217_slopes.py (+ live/src/slopes.js, live/src/fortsiting.js written whole) · ship_v1217_prep.py.

## Seal
Receipt `_out/release-v12_17.sha256`, sealed 2026-11-13:
```
2ac626037ffc03e752ad08aec6a21fac39e3cd3386b93aec06a22d100b024962  rider-of-the-nine-planes-v12_17-itch.zip  (371.0 MB)  740 files
b6aedf374cd2c73034932bdbcb4041e21006968061f57043386e2a4a3b9b18e0  rider-of-the-nine-planes-v12_17-win-unpacked.zip  (604.6 MB)  196 files
c526e58d87bcf9ba954041f514a59e4e34a3627acc83df597c0d2c775e102158  rider-of-the-nine-planes-v12_17_ARCHIVE_FULL.zip  (1709.1 MB)  4619 files
2be4a483bf113583fc7d5436d59b9dc4df6b6fd5796a3886902cf6ddd04dd73a  rider-of-the-nine-planes-v12_17_FULL.zip  (404.9 MB)  854 files
5210c8ea5a0ede7fbc999239a67e96d516e8638d17963c161dbce6791256b1a2  riders-of-the-nine-planes-v12_17-win64.exe  (515.3 MB)
5210c8ea5a0ede7fbc999239a67e96d516e8638d17963c161dbce6791256b1a2  dist-desktop/RidersOfTheNinePlanes-v12.17.0-win64.exe  (515.3 MB)
```
