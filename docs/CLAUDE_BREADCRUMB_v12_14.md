# CLAUDE BREADCRUMB — v12.14 "WHAT THEY'LL CALL YOU" (Claude Opus 5.5, 2026-11-13)

*A conservative release on the last quarter of the session budget, as Douglas asked: one self-contained system, harness-gated.
Read with `docs/CLAUDE_1215_MIDPOINT.md` (the bookmark), `docs/CLAUDE_BREADCRUMB_v12_13.md`, and the top of `ROADMAP.md`.
12.13 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.14 is
**THE COGNOMEN** (V1214_COGNOMEN, `live/src/cognomen.js` written whole + `_out/v1214/graft_v1214_cognomen.py`). ROADMAP
V1213_SOON_COGNOMEN, as decided: the rider's house earns humorous dog-Latin cognomens.
- **Tally** of a lesser kind = ceil(40 / mass) HEADS of that kind slain on fields the house fought (heads are 12.13's view:
  men / `scaledoctrine.massOf`): ogre 9 · sky-reaver 10 · gnoll, bugbear 19 · beastman 24 · lizardfolk 28 · hobgoblin 31 ·
  kobold, goblin, boggart, troglodyte, wolf 40.
- **Fail rate**: once the tally is met, each further field on which that kind falls rolls - 30 % it sticks, 70 % "the song is sung
  about someone else that season" (measured 29.8 % over 1,000 seeded fields).
- **Edge Uniques**: one kill, certain - OCULI EXTINCTOR, VERMIFRANGENS, LEVIATHANOMACHUS FRIGIDUS, QUI NON ASPEXIT ("Who Did Not
  Look"), REGICIDA SEPULCRALIS, COLOSSOCLASTES RARISSIMUS. Lesser: KOBOLDORUM FLAGELLUM, GOBLINIFUGAX, DOMUS PURGATOR, GNOLLICIDA,
  URSICIMICIDA ("Slayer of the Bug-Bear, Both Halves"), OGRIFRAGUS, NASUS FORTIS ("Of the Stout Nose"), LACERTOMACHUS,
  HOBGOBLINICIDA ITERUM, CORNUUM CONTEMPTOR, CAELIPRAEDONICIDA, LUPIFUGAX.
- At most three names; an Edge name displaces the lowest lesser one; the first earned is kept for the Chronicle.
- Credited ONCE per decided field from the field's own count (`BFLOOK.fieldCount` in the field report; `bf._cognomenNoted`), on the
  rider's own side; announced in the log ("The alehouses have a name for House X now: Ogrifragus - 'Ogre-Breaker'."). Saved on the
  ascent (the whitelist now names `cognomen`; an older save loads with none).
- NOT YET (12.15): the Great Game houses earning them from their board battles (`creditField` takes any holder), the style shown on
  the Honour page / audience / gate cards (`styleOf` is ready), RENOWN.

## Verification
`v1214 cognomen harness OK 6` · selfcheck 204/0 · `verify_js` clean · full `tools/battery.sh _out/battery-v1214`: **BATTERY DONE 195 ok /
6 not - ZERO NEW REDS** (the same six as 12.12/12.13; save, rivals_save and season_save green with the new field). Line count **2,829,523
hand-written / 4644 files**. PLAN v12.14: itch 737 files · FULL 851 files (6 bundle(s) holding 1095) · ARCHIVE 4604 files.

## Grafts (`_out/v1214/`)
cognomen.js (staged, copied in) · graft_v1214_cognomen.py · v1214_cognomen_harness.mjs (copied to tools/) · ship_v1214_prep.py.

## Seal
Receipt `_out/release-v12_14.sha256`, sealed 2026-11-13:
```
f7ed3af81839b98711509b6dc9e4a3ef17a7d9dcadce0aaed796308714997984  rider-of-the-nine-planes-v12_14-itch.zip  (371.0 MB)  737 files
904f8b45d7c3a410875b97715d618fab54cf2e57114fa882c9b61d3869012c16  rider-of-the-nine-planes-v12_14-win-unpacked.zip  (604.6 MB)  196 files
5fa5ea3d4c25553eb702cee04ad651b58a6ed2ea59b7e8156ab9b91d9e2acced  rider-of-the-nine-planes-v12_14_ARCHIVE_FULL.zip  (1709.1 MB)  4604 files
18c815f37ffcaf28a800e982b0ef4337d30964627659159f2015d4f3bc8947c3  rider-of-the-nine-planes-v12_14_FULL.zip  (404.8 MB)  851 files
9ef777cc55483fb5fb2153427b9ccdd46f64d2e9d912b856aa7ec1181e0e21a1  riders-of-the-nine-planes-v12_14-win64.exe  (515.3 MB)
9ef777cc55483fb5fb2153427b9ccdd46f64d2e9d912b856aa7ec1181e0e21a1  dist-desktop/RidersOfTheNinePlanes-v12.14.0-win64.exe  (515.3 MB)
```
