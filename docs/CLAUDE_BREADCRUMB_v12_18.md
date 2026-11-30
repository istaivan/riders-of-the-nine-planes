# CLAUDE BREADCRUMB — v12.18 "THE SURVEYOR'S LINES" (Claude Opus 5.5, 2026-11-13)

*A deliberately modest release on 37 % of a session (Douglas: "choose responsibly so we ship before we run out"). Read
`docs/CLAUDE_1219_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_17.md` .. `v12_12.md`, then the top of `ROADMAP.md`.
12.17 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.18 is
**V1218_CONTOURS - the altitude lines** (`live/src/contours.js` written whole + `_out/v1218/graft_v1218_contours.py`). ROADMAP
V1216_SOON_RELIEF's LOOK, as Douglas asked: USGS-style contour lines - or Strachey's 'Journeys of Frodo' / Fonstad's 'Atlas of
Middle-earth' - modestly crude, COMPUTED (marching squares over a 40-cell grid of the one height function the fight reads,
`slopes.heightOf`; about nine bands, a heavier index line every fifth, the surveyor's brown), never a contours file. The battle MINIMAP
draws them under the river, the walls and the companies, cached per field and zoom. A flat field draws none - its minimap is 12.17's.
Electron still `_out/v1218/tour/01-*.png`: a real siege on 'a terraced hill' (the Steppe) - 5 lines, 547 segments, 1 index line on the
minimap; the same still shows 12.12's civil houses standing out to the sides by the wall line.
Chosen over the fort conforming geometry (12.19's first item) because it changes no battle and fits the budget; the slope physics it
draws are 12.17's.

## Verification
`v1218 harness OK 2` (the module; the real minimap draw: a hill adds 328 strokes, a flat field none) · field minimap harness passes ·
selfcheck 208/0 · `verify_js` clean · full `tools/battery.sh _out/battery-v1218`: **BATTERY DONE 198 ok / 6 not - the known six** (the siege gates at their 12.11-12.16
counts, 4 and 1). Line count **2,831,445 hand-written / 4,671 files**. PLAN v12.18: itch 741 · FULL 855 · ARCHIVE 4,625. Douglas
APPROVED (not built) the per-plane contour scheme: ROADMAP V1218_SOON_PLANE_CONTOURS.

## Grafts (`_out/v1218/`)
graft_v1218_contours.py (+ live/src/contours.js) · ship_v1218_prep.py · tools/v1218_harness.mjs · tools/v1218_contour_tour.js.

## Seal
Receipt `_out/release-v12_18.sha256`, sealed 2026-11-13:
```
7362e18f261eb4a0fb2d050b57b8c8e86a01ccbb5f27ca691cfbad4db6f62c97  rider-of-the-nine-planes-v12_18-itch.zip  (371.0 MB)  741 files
d7f6250aa598665f4879183b89bf19c82e248ecaaf47b20f2a0dc0340c4e01ab  rider-of-the-nine-planes-v12_18-win-unpacked.zip  (604.6 MB)  196 files
7163297c71e62279dc3e8dc01c8c5375b32ddb153ec3e490fc83af3a25655001  rider-of-the-nine-planes-v12_18_ARCHIVE_FULL.zip  (1709.2 MB)  4625 files
6f31243e07501a6cf308b8dc3987eda13ad216ecbb94f89e6a03cc287af9b3a5  rider-of-the-nine-planes-v12_18_FULL.zip  (404.9 MB)  855 files
07a193e8648c06416c3545734ec6a8ef37e71c2ea8fccb0319cfe53f514dffc0  riders-of-the-nine-planes-v12_18-win64.exe  (515.3 MB)
07a193e8648c06416c3545734ec6a8ef37e71c2ea8fccb0319cfe53f514dffc0  dist-desktop/RidersOfTheNinePlanes-v12.18.0-win64.exe  (515.3 MB)
```
