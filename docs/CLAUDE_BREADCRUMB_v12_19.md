# CLAUDE BREADCRUMB — v12.19 "KNOWN BY NAME, AND WHOSE GROUND" (Claude Opus 5.5, 2026-11-13)

*Sized on 25 % of a session from this session's own data points (12.15 ~9 %, 12.18 ~12 %, the ship itself a steady 6-8 %), then
widened on Douglas's word mid-way: "you could probably do two more items than cognomen. pick just two". The two are the rest of the
12.19 bookmark's item 4. Read `docs/CLAUDE_1220_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_18.md` .. `v12_12.md`,
then the top of `ROADMAP.md`. 12.18 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.19 is (every item gated in `tools/v1219_harness.mjs`, OK 9)
1. **V1219_RIDER_COGNOMEN - the rider styled by the names they EARNED.** Every Great Game house has carried its earned cognomens in
   `addressLord` since 12.16; the rider's own `addressPlayer` never read `ascent.cognomen`, so the Honour page, the audiences, the HUD
   strip and the "I am ..." introductions left out "Ogrifragus" while the holdings page said it on a line of its own (12.15). Now the
   earned names lead the rider's cognomens (an Edge Unique's name first, as for the houses), before the feat-and-deed bag, which follows
   in its own order: "Hawkmere, Nizam of the Verdance, called Ogrifragus, Defender of the Word, Errand-Kept". With nothing earned the
   address is exactly 12.18's. The holdings page's 12.15 "known as" line now shows ONLY when the style line above it is cut short and
   hides the name (measured with a recording canvas on the real `drawHoldingSplash`: wide - the name once; narrow - kept).
2. **V1219_CIVIL_OPEN - an open field's burnt houses reach whoever holds the ground.** 12.16 booked a field's razings (a windmill 2
   essence, a farmhouse 1 power, a writ-shrine 2 favour) only to a SIEGE's seat; on an open field nobody paid. Now the holder of the
   March ground the field is fought on pays: the holder of the WORK on that tile, else the town whose FAT CROSS covers it (the wrights'
   own rule, `wrights.inFatCross`; the nearest if two), else no one ("the countryside counts its own losses"). The rider's own ground
   costs the rider. The writ-shrine's insult stays a besieger's: a field has no gate. A siege books exactly as 12.16 did (gate 7).
3. **V1219_MILL_SEASON - a burnt windmill idles a season.** Beyond 12.16's 2 at once (the store burnt with it), the mill grinds nothing
   till the season turns: at `seasonTurn` its owner loses the season's milling, `CIVIL.MILL_SEASON` = 2 essence a mill (the anchor: a
   wrights ley-node mills 2 a season, the most one work mills), once; then it turns again. A house pays from its `essenceBank`. The idle
   count rides the rider's save (`serializeAscent`) and the board's (`serializeGreatGame`); an older save has none idle.
The booking moved out of game.js into pure functions in `civilbuildings.js` (`groundOwner`, `payerOf`, `book`, `billOf`, `millSeason`), so
the harness drives the same code the field's end runs (12.16's gate 6 could only check the hook's text).

## Verification
`v1219 harness OK 9` · the neighbours re-run alone: gender, landnames, v1214 cognomen OK 7, v1216 OK 9 · full `tools/battery.sh
_out/battery-v1219`: **205 harnesses (12.18's 204 + v1219); red = the known six** (fortress 1i, siege 5, v1184, v1194, v1203, v1206)
**plus v1115**, measured: its test 5 failed in the battery and passed **19 of 19 run alone** (the battery's own `timeout 900 node ...`
line included). Its casualties roll on an unseeded `Math.random` (harness line 26) and the one potion goes to the worst-wounded;
12.19 touches neither `roadCasualties` nor the triage. No cause is named; it is on the 12.20 bookmark. CAUTION, MY SLIP: the
SUMMARY holds TWO batteries interleaved. A battery I stopped with TaskStop (to graft the two extra items) kept running and appending
beside the fresh one (battery.sh truncates SUMMARY only at its start), so its "BATTERY DONE 362 / 14" counts both; the per-harness
dedupe above is the honest figure. Line count **2,832,054 hand-written / 4,677 files**. PLAN v12.19: itch 741 · FULL 854 (6 bundles
holding 1,116) · ARCHIVE 4,628.

## Grafts (`_out/v1219/`)
graft_v1219_rider_cognomen.py · graft_v1219_civil_open.py · ship_v1219_prep.py · docs_v1219.py · ship_chain.sh (12.18's chain, shifted) ·
tools/v1219_harness.mjs.

## Seal
Receipt `_out/release-v12_19.sha256`, sealed 2026-11-13:
```
a8ab379e40b6077dfe168b6937adfda0114e824f9a882dae1febd2d97cf61d72  rider-of-the-nine-planes-v12_19-itch.zip  (371.0 MB)  741 files
f656db2e8124e00043a51fd07c485bbdb70ac993f2874f05a9a227e3f0c94376  rider-of-the-nine-planes-v12_19-win-unpacked.zip  (604.6 MB)  196 files
420e91c2656ed0ee0feb8437c797e8165592746330ac2eff7ff498c615af3a17  rider-of-the-nine-planes-v12_19_ARCHIVE_FULL.zip  (1709.2 MB)  4628 files
df32ca7ec58d3f7939ea54c909c5b4becbe2846135995e90fd1987bc1a3862cc  rider-of-the-nine-planes-v12_19_FULL.zip  (404.9 MB)  854 files
ec6df1ec50b08328a6feb521c18dc2a98ab6415f8ff9654466ad70b73da173d5  riders-of-the-nine-planes-v12_19-win64.exe  (515.3 MB)
ec6df1ec50b08328a6feb521c18dc2a98ab6415f8ff9654466ad70b73da173d5  dist-desktop/RidersOfTheNinePlanes-v12.19.0-win64.exe  (515.3 MB)
```
