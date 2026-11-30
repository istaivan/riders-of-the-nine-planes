# v12.01 — The Same Map

2026-11-12, Grok. 11.97, 11.98, 11.99 and 12.00 stay sealed. Nothing in this cut is uploaded. Douglas uploads.

The receipt is `_out/release-v12_01.sha256`, written at the end of `tools/ship.sh 12.01`. This note was packed before that file existed. The tree copy of this breadcrumb is updated with the hashes after `SHIP DONE`. The zip keeps this earlier text.

## What this version is

A gentle cut. A Total War field returns the rider to the map it was opened on.

`openHostField` already stored the March on `cut.from`. `combatLeave` kept that origin only for a parcel ceremony, a siege, and a river, and sent every other decided field to `'play'`. That is why a win on the overland map opened the roguelike under or over that stretch. A plane house-field and a column cutaway open while `state === 'play'` and already return there.

`enterCombatView` now records `'play'` or `'march'` before the field replaces the cut. `combatLeave` restores that origin for every scene kind. A parcel, a siege, and a river still honour a recorded from when it is some other state. A field with no recorded origin still leaves on the plane. Casualties, who won, and the battle math are unchanged.

The march-out film is roadmapped as SOON (`V1201_SOON_MARCH_OUT`). This version does not paint it, and it does not print a sentence that claims the company marched.

## Proof so far

`tools/v1201_harness.mjs` printed `v1201 harness OK 8`. The battery printed `BATTERY DONE 183 ok / 0 not`. Screens `12.01`, package `12.1.0`, tally `12.01`. Steam desc names `v12.01 `. `valve_check OK`. Electron was not opened for play.

`SHIP DONE v12.01`. The muted probe reported `"version":"12.1.0"`. Nothing uploaded. The hashes below were written into this tree copy after the zip was packed. The zip keeps the earlier text.

```
a7fc90ce81f7a55f1d6ee1563bd6a72da38bb494b90becdd0fc8c09370f6b14c  rider-of-the-nine-planes-v12_01-itch.zip  (147.3 MB)
2029bba6331e2c5bb423faa36789958e031f79e09f49152a91523323d5c0de56  rider-of-the-nine-planes-v12_01-win-unpacked.zip  (370.1 MB)
7bff9a400130928294b2cabb85f47977c890fab646d0b7e5c84feec1bf5903a8  rider-of-the-nine-planes-v12_01_ARCHIVE_FULL.zip  (1423.2 MB)
7d7bf9b5f65af3b4fb0c8d9d785db61ed747bf3f09a6ae1820214dfe6dd235d2  rider-of-the-nine-planes-v12_01_FULL.zip  (179.5 MB)
1fc9ce6002e355d11585833b4e0bc6b841482906d793e6b5bfc16a2cfa765df7  riders-of-the-nine-planes-v12_01-win64.exe  (290.5 MB)
1fc9ce6002e355d11585833b4e0bc6b841482906d793e6b5bfc16a2cfa765df7  dist-desktop/RidersOfTheNinePlanes-v12.1.0-win64.exe  (290.5 MB)
```

Graft `_out/graft_same_map_v1201.py` is applied. Do not run it again. `_out/graft_pins_v1201.py` stamps the version. The 12.00 verifier is not edited. `KIT_CAP` 8 and `KIT_MAX` 12 are unchanged. No new honours. Steam build on file is still 11.82.
