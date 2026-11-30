# CLAUDE BREADCRUMB — v12.13 "FEWER, BIGGER, AND WHAT THEY'LL CALL YOU" (Claude Opus 5.5, 2026-11-13)

*A short release on the last 40 % of the session budget. Read with `docs/CLAUDE_1213_MIDPOINT.md` (ticked) and
`docs/CLAUDE_1214_MIDPOINT.md` (what 12.14 starts with), and the top of `ROADMAP.md`. 12.12 stays sealed. Nothing uploaded;
Douglas uploads.*

## What 12.13 is
1. **THE FOOTPRINT, the half that holds the odds** (V1213_FOOTPRINT + V1213_DEPLOY_KNOB, `_out/v1213/graft_v1213_footprint.py`,
   `fix_v1213_deploy_knob.py`). Douglas decided BOTH rules, value-preserving. A unit's `men` stays its fighting weight in
   man-equivalents everywhere (the melee, the volleys, `fieldCount`, `fieldLossFrac`, the nest lines); HEADS are a view of it -
   men / `scaledoctrine.massOf` (stature cubed, clamped 1..6: an ogre 4.49, a sky-reaver 4.10, a gnoll or bugbear 2.20, a hobgoblin
   1.33; anything no bigger than a man stays 1, its dice still men). The view drives what is SEEN: the unit card counts the beasts
   (`ogres · 114` for 510 men's weight), the bodies drawn follow the heads, and the drawn block narrows to girth / mass of its slot
   (an ogre warband's bodies in a third of the width, deeper). The fight is untouched: **the odds gate (24 fixed seeds x 3 kinds,
   real makeField + advanceTactical) is EXACT - ogres, gnolls, bugbears 100 % -> 100 %, identical losses.**
   MEASURED AND HELD BACK: narrowing the MECHANICAL deploy width too drops an ogre warband's wins 24/24 -> 18/24 (a narrow, deep
   block is enveloped; gnolls/bugbears 100 -> 96 %) - past Douglas's 5-point contract. It ships behind `FOOTPRINT_DEPLOY = false`;
   12.14 builds the flank/frontage compensation that lets it on.
2. **ROADMAP (Douglas's asks this sitting, all SOON in `ROADMAP.md`):** V1213_SOON_RENOWN - the deed weight (mass of big beasts
   slain x threat colour: orange 1, red 1.5, red settlement 2) raises nest-clear notice rates, hire quality, promotes some regular
   hires to the multicoloured rival-knight kind, makes green hosts likelier to merge and help, and - to a lesser extent - turns
   horse-icon people into triangle-plus hires; V1213_SOON_COGNOMEN - humorous dog-Latin cognomens for the player AND every Great
   Game house: tally ceil(40 / mass) heads of a kind (ogre 9 ... kobold 40), then 70 % fail / 30 % bestow per qualifying field;
   an Edge Unique: one kill, certain (OGRIFRAGUS, GOBLINIFUGAX, NASUS FORTIS, OCULI EXTINCTOR, QUI NON ASPEXIT,
   COLOSSOCLASTES RARISSIMUS ...).

## Verification
`v1213 footprint harness OK 5` (the view; the slot unchanged; THE ODDS exact; INFO the deploy drift) · `v1212 scale-lore OK 11` ·
`v1212 gesture OK 19` · `v1212 civil OK 7` · selfcheck 203/0 · full `tools/battery.sh _out/battery-v1213`: **BATTERY DONE 194 ok / 6 not - ZERO NEW REDS** (the same six as
12.12, the same reasons; +1 ok is the new footprint harness). Known pre-existing reds (proven red on 12.11's own code in 12.12): fortress 1i · siege 4+5 · v1203 · v1206 ·
v1184 + v1194 (the Steam vdf still names v12.06). Line count **2,829,201 hand-written / 4,640 files**. Packaging plan: itch 736 · FULL 850 · ARCHIVE 4,599.

## Grafts (`_out/v1213/`)
graft_v1213_footprint.py · fix_v1213_deploy_knob.py · ship_v1213_prep.py. New tool: `tools/v1213_footprint_harness.mjs`, `tools/seal_v1213.py`.

## Seal
Receipt `_out/release-v12_13.sha256`, sealed 2026-11-13:
```
ac47dfeb0f2f01597122dc22b0fae00750604bf81c53c2d472e15a15ec21b7db  rider-of-the-nine-planes-v12_13-itch.zip  (371.0 MB)  736 files
91152efd4225a7cbc1c75c1e63a9a20bb90911183dfd4b0e80254c0f06c5a102  rider-of-the-nine-planes-v12_13-win-unpacked.zip  (604.6 MB)  196 files
6233e777b95e7ad1f296498ea9ebabd4b48d9b948e3a9573d29366b3bbc3231c  rider-of-the-nine-planes-v12_13_ARCHIVE_FULL.zip  (1709.1 MB)  4599 files
20efdda20abe7b9ce664756aa016456f617803e119e787533e2772abe40d1f6f  rider-of-the-nine-planes-v12_13_FULL.zip  (404.8 MB)  850 files
211b20a39d882f9f69d6e470185369b822dc783b708f16a85e6db1073ed9b028  riders-of-the-nine-planes-v12_13-win64.exe  (515.3 MB)
211b20a39d882f9f69d6e470185369b822dc783b708f16a85e6db1073ed9b028  dist-desktop/RidersOfTheNinePlanes-v12.13.0-win64.exe  (515.3 MB)
```
