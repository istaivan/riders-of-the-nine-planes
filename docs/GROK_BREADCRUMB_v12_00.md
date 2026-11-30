# v12.00 — One Sum

2026-11-11, Grok. 11.97, 11.98 and 11.99 stay sealed. Nothing in this cut is uploaded. Douglas uploads.

The receipt is `_out/release-v12_00.sha256`, written at the end of `tools/ship.sh 12.00`. This note was packed before that file existed. The tree copy of this breadcrumb is updated with the hashes after `SHIP DONE`. The zip keeps this earlier text.

## What this version is

About a third larger than the hunt, on the same idea: the present concerns first, then about twice that on one deepening, and no new plate.

The present concerns are numbers that showed up in more than one place and did not agree, and one sentence that overclaimed.

- **Client souls.** A town whose census is already counted adds that count on the Company page. A town with no census keeps the old strength-6 floor, so an uncounted market still adds people. Sworn houses are unchanged.
- **Garrison men, once.** `postedMen` is the muster row and the campaign count. A detached squad is three a head, written once into `garrisonStrength`. An older shuffle that already baked that weight is not counted again. An older bare detach, which never wrote the weight, is counted once. Recall takes the bake back. The stored map does not invent four men. A fight still floors a garrison's contribution at four.
- **The town watch on the muster.** A client town's garrison row shows the watch the battle already stands. A peaceful town is four the season it comes over. A seat is zero. Kit stays armour. The battle math is unchanged.
- **Labels, where the scopes are honestly different.** The Company page and the party pane say BITE, and a line under them: the column, the ground, and sworn houses. The ribbon is the ground census. Fealty is board power. The splash deck says the same thing, in sentences, on the retinue page, the battle page, and the command page: BITE counts the column, the ground, and sworn houses. The souls beside it are the people in that count. The ribbon counts only who lives on the ground. Fealty and the POWERGRAPH are board power. The ribbon's souls card and power card say the same thing. The party pane's tally band is 30 pixels so that sentence sits under the pixel line and the squad rows start below it. Board power, faction-in-full, region count, cadastre parcels, gross yield and remit are left as they were.
- **Sanctuary.** Customs and the log say the forty days pass in one breath and the ride goes on. They no longer say nothing else is done.

The deepening is the Parcel Card, the board change Douglas chose.

- A rival house keeps a file of four on each parcel it holds, the same file as the town watch. A parcel it has lost drops the file. Those men are added once at `strengthAt`, including a house with no retinues. They are not added on top of the retinue roll.
- One decay, both sides. A detached garrison loses one man a season. A standing levy does not. A filed Parcel Card keeps the men. The plate's immunity is `calcGarrisonDecayImmune()`. The file of four is the watch's file. One man a season is this cut's step, the way the watch's kit cap is, not a dial Douglas set.
- The card punches when a detached file was standing and the house met the season's wages. The player's card is `ascent.ground.parcelCard`, which the save already keeps. A rival's card and per-parcel file ride in the Great Game save. Decay runs once from `seasonTurn`, after payday, and not on the board tick. `garrisonHold` still does not thin a parcel's yield.

## Proof so far

`tools/v1200_harness.mjs` printed `v1200 harness OK 26`. That run includes the column, dominion, ground, squads and muster self-checks, and the three splash lines that say what BITE counts. The battery printed `BATTERY DONE 182 ok / 0 not`. Screens `12.00`, package `12.0.0`, tally `12.00`. Steam desc names `v12.00 `. `valve_check OK`. The muted probe reported `"version":"12.0.0"`. Electron was not opened for play.

`SHIP DONE v12.00`. Nothing uploaded. The hashes below were written into this tree copy after the zip was packed. The zip keeps the earlier text, which says the receipt did not exist yet.

```
cbe4fabdc0309a97b5b40407ccbb5c516f2d6d178da7d6d9785855c97e38da86  rider-of-the-nine-planes-v12_00-itch.zip  (147.3 MB)
7727c25abe6f8f72ba4ac234ddb4a3dafab2aefb2227f7ad9aef55d5c4917b8e  rider-of-the-nine-planes-v12_00-win-unpacked.zip  (370.1 MB)
71e0218dc309a10a5fa2d54010b086a81d7d1ca6b2ba8055ace2e040898b4ae3  rider-of-the-nine-planes-v12_00_ARCHIVE_FULL.zip  (1423.2 MB)
fce9669947bb896e9eacf67211797013c59cbfc896b49a730f5c1cb09e62c604  rider-of-the-nine-planes-v12_00_FULL.zip  (179.4 MB)
05a9c5fe497b3672077b674885a08d42f7cb63800c5dbd9cc7a98a49c0dd763f  riders-of-the-nine-planes-v12_00-win64.exe  (290.5 MB)
05a9c5fe497b3672077b674885a08d42f7cb63800c5dbd9cc7a98a49c0dd763f  dist-desktop/RidersOfTheNinePlanes-v12.0.0-win64.exe  (290.5 MB)
```

Graft `_out/graft_one_sum_v1200.py` is applied. Do not run it again. The first check refused because the screens anchor required a newline the live version line does not have there. The second apply rolled back: `house` was already bound in `ground.js` selfCheck. The third apply imported all ten files. `KIT_CAP` 8 and `KIT_MAX` 12 are unchanged. No new honours. The content survey was not changed. Steam build on file is still 11.82.

## Owed, and not this cut

Steadings as shelter. Rob-and-endow from an Accuser's own train. The wager of battle. The map mark and its price. The other five roads back. Rival houses running the whole arc. The sixteen variants. THE BILL as its own plate. New honours.

## Still approved, not started

Steam paste sheets; kernel equivalence proof; Polyitch merge up to deletion; Aura's SQLite history; the semantic adjudication of the five harvested history stores.
