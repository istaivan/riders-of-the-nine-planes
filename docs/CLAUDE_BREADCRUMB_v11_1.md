# BREADCRUMB — v11.1 (2026-10-17, Grok) — the grade and the pots

Douglas: a resource tile should say what it is and how rich it is. Other planes grow their own goods. A green caravan says what its road runs, and which wonder it is raising. A red caravan says that only as far as friendly eyes in that house can see. The pots are a wonder. Naphtha throwers hurl the green fire, the field draws the blast, and a town can be burned with them once a season.

## What this version does

- A March tile that already showed a good now says the grade and the pay. The grades are scant, fair, rich, and Prime, four grades of that same good. Fair pays what the good listed. Prime pays more of the same store. A square with no icon is not given one.
- The Reach keeps grain, game, ore, reeds, salt, fish, and herbs. Another plane's open country, and a plane's own floors, show that plane's odd goods on the squares that already grew an icon. A rare still wins, and a rare on a floor is drawn.
- A green train says the best grade of each good actually showing on its road. When the road shows nothing, it says so. When the train is abroad, it says the road is not on this March. When the train hauls stone, it names the wonder and how many seasons of how many. A settler train is not a trade route.
- A red train says that only as far as eyes in that house can see. No eyes: the old tip, and a wonder is wonder-stone, with no name and no tally. One watcher: the road's grades and the wonder's name, and the tally stays the steward's book. Two: the tally as well. Green needs no spy. A spared train that is not green is treated as red.
- The pots are one wonder. Camels haul its stone by the wonder's own road. When it stands, that house's naphtha throwers hurl wildfire and a bow is left a bow. On the great field the blast is larger and green. W on the March, within two of a town you do not hold, burns it once a season. The town loses two fifths of its people, and at least two souls when it had more than two. A town of one soul keeps that one. The stores are halved. It costs 4 iron and 12 coin. A rival with the pots may do the same, about one season in six, never to its own roof.

## Measured

- `tools/richness_harness.mjs`: all ok. Fair star-metal still pays 3 iron, and Prime pays more. Prime grain pays 5 and is not counted as a rare. The show test is the March's own hash: the two mixes disagree at 25000076,1, and the icons follow the old mix. Ember country shows cinder-salt, slag-honey, and kiln-bone. An aether floor names star-pollen, lattice-glass, or void-flax, and a rare vein is drawn. A seen tile says its grade and what it pays, including Prime. A blind red train says neither the road nor the name nor the tally. One eye says the road and the name. Two eyes say the tally. A pot flies green. A bow stays a bow. The green blast covers more ground than the ordinary one.
- Battery `_out/battery-v111/SUMMARY`: 72 ok / 0 not.
- Self-check: 132 modules, 0 failing.

## Not this version

- Portraits were not looked at. The remaining he/him sentences were not rewritten.
- The player's own sex is not chosen.
- The three army-size numbers are not chosen.
- Edge pieces are not built. The two wage ladders are not built. Rival trains still want the March you are riding. The first combat frame was still not opened in a window.

## Learnings

- The March's icon hash mixes with ordinary multiplication and then `>>> 0`. `Math.imul` on that first mix moves icons once the coordinates leave the range where the product is exact. The disagreement was measured at 25000076,1.
- Halving an odd store burns `floor(n / 2)`, so 3 iron leaves 2. Burning the other way left 1, and the pots' own check caught it.
- A missing grade and an explicit fair grade both pay `amount × n`. Common goods are amount 2, so scant, fair, rich, and Prime pay 1, 2, 3, and 5 and do not collapse.
- `battery.sh` exits 0 when a check is red. The verdict is the SUMMARY line and the marker `BATTERY-GREEN` or `BATTERY-RED`.
- A minor of `00` or `01` is refused, because the builder normalises a leading zero. 11.1 is the legal stamp.
- The depot named its zip and its root exe with a zero-padded minor (`v11_01`). The version string is the name. Those two files were renamed to `v11_1` after the seal. The zip was not rebuilt.

## Receipt

`_out/release-v11_1.sha256`. Asar `ASAR OK v11.1`. The muted probe reported `11.1.0`. Nothing uploaded. The zip was sealed before this stamp, and it is not rebuilt.

- itch `bf8bc6c50771a06c8d05b7759f3dc77b52fffd8282ab20fc074c70f8d6c0e330`, 473 files, 240.2 MB
- win-unpacked `735b0e3e53d874cc59dbb218d6dd807b53bb6592310e2c05fe86a49b69302dda`, 178 files, 623.2 MB
- archive `4df5201d7c7e970d84f2baabba17f4cb90f6363dda902ef57b8cdd8ca74b83de`, 3523 files, 1024.4 MB
- FULL `fdaa7d5ad5e32d413ea95a9f89521ad637100b601e6f8f6daf7515513ef5d342`, 792 files, 269.1 MB
- exe `a3a04ced90b1f5539af13fae030b7522eb0bbf6d31452225c5aa454c50fda8a9`, 528.0 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.1.0-win64.exe`
