# CLAUDE BREADCRUMB — v12.15 "KNOWN AS" (Claude Opus 5.5, 2026-11-13)

*The most conservative release of the sitting (Douglas: 16 % of the budget left - "ship almost right away after not that much
change"). One visible line. Read `docs/CLAUDE_1216_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_14.md`, `v12_13.md`,
`v12_12.md` and the top of `ROADMAP.md`. 12.14 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.15 is
**THE COGNOMEN SHOWN** (V1215_COGNOMEN_SHOWN, `_out/v1215/graft_v1215_cognomen_shown.py`): the holdings page (`drawHoldingSplash`)
says "known as <house> <cognomen>" under the rider's address and reign line - an Edge name first (`cognomen.styleOf`) - and nothing
for a house that has earned none. 12.14's cognomens were earned and saved but only ever said once, in the log.

## Verification
`v1214 cognomen harness OK 7` (gate 6 new: the line sits under the reign line; none for a house with none) · `verify_js` clean · full
`tools/battery.sh _out/battery-v1215`: **BATTERY DONE 194 ok / 7 not**: the known six, plus `v1191_harness` 11a ("twenty-four strides ...
still riding"), which then PASSED twice run alone (`_out/v1215/v1191_run1.log`, `run2.log`). MEASURED, not a new defect: the harness
boots `g.newRun(MOUNTS[0])` with no seed, so `runSeed = Date.now() % 1000000` and the 24-stride ride crosses a different random plane
each run (it can leave 'play' by chance); 12.15's only change is a drawing line on the holdings page. Seed it (12.16) to make it a
real gate. Line count **2,829,638 hand-written / 4,647 files**. PLAN v12.15: itch 737 · FULL 851 · ARCHIVE 4,607.

## Still owed (in order; `docs/CLAUDE_1216_MIDPOINT.md`)
Great Game houses earning cognomens · the style on the Honour page / audience / gate cards · the footprint's mechanical half
(FOOTPRINT_DEPLOY, measured ogres 24/24 -> 18/24) · RENOWN · Aura's mounts off the panes and the composite joiner · THE MASS ·
beasts vs fortifications · civil consequences.

## Seal
Receipt `_out/release-v12_15.sha256`, sealed 2026-11-13:
```
c4acfa47260e4b3a044d62107bb0e966fb063f7ded50bcbfb24cc325f39a14fb  rider-of-the-nine-planes-v12_15-itch.zip  (371.0 MB)  737 files
1336872893fbf31a6177dd359ea4313a08492234a6b9e5948855b387555fe5e5  rider-of-the-nine-planes-v12_15-win-unpacked.zip  (604.6 MB)  196 files
f48923c65e8129683c5249ac5863c76a52da12f1d07660df30f9ba032a3621e2  rider-of-the-nine-planes-v12_15_ARCHIVE_FULL.zip  (1709.1 MB)  4607 files
483fe24d7a2a6d4d968dc36622049a094b0275bdee3fc6a39ecd8e0f991843a0  rider-of-the-nine-planes-v12_15_FULL.zip  (404.8 MB)  851 files
ffab65cdd6b6464dadaffce09da774d6bace1a3da760316bbb25f11e22988012  riders-of-the-nine-planes-v12_15-win64.exe  (515.3 MB)
ffab65cdd6b6464dadaffce09da774d6bace1a3da760316bbb25f11e22988012  dist-desktop/RidersOfTheNinePlanes-v12.15.0-win64.exe  (515.3 MB)
```
