# BREADCRUMB — v10.96 (2026-10-17, Grok, from Claude's stopped sitting) — Pick Specific Animal

Douglas: a Pick Specific Animal toggle, only in the pause menu. It turns on once the most recent game you ended, or saved as a Journey, held a parcel (Baron) or any higher rank. A continued Journey that holds one counts too. Small type under the toggle names the preconditions. The default stays a random draw. With the toggle on, a click on an animal on the title screen starts the next game on that animal. A later landless game you end or save locks it again. The toggle's own setting is remembered.

Claude wrote `live/src/mountpick.js`, wired it, and proved it. The usage limit cut the sitting off before the version bump. This ship is that version.

## One concern, measured, fixed before the bump

The pause sheet covers the spell bar, and then the frame puts the spell bar's click boxes back on top of the sheet. On a 1280×686 canvas the label sits at y 540. Spell boxes 3 and 4 sit at y 498 and are 74px tall, so they cover the label. A click on the left end of the label was spell 3. A click on the right end was spell 4. The harness had been clicking the 10px gap between those two boxes, which is why it passed.

The pause sheet now keeps only its own rows: the difficulty slider, and Pick Specific Animal. `_out/probes/probe_pausepick_v1096.mjs` prints `TOGGLE-WINS`. The harness checks both ends of the label and that the difficulty slider still takes its own click.

## What the privilege does

- `isNoble`: one parcel, or a rank from Baron up, or the throne.
- `recordGame` on `finishRun` (ended) and `autosave` (saved). The latest record wins, both ways.
- `mayPick`: that record, or a continued Journey that is noble right now (`_continuedJourney` is set in `_restoreRun` and cleared when a new draw starts).
- The toggle is the pause menu, key A or a click. The title prompt changes while it is on.

`live/src/gender.js` is in the tree from the same sitting and is not wired. It is the next slice, not this one.

## Measured

- `tools/mountpick_harness.mjs`: all clear, including both ends of the label and the difficulty slider.
- Battery `_out/battery-v1096/SUMMARY`: 68 ok / 0 not.
- Asar verifier: `ASAR OK v10.96`. The muted probe reported `10.96.0`.
- Receipt `_out/release-v10_96.sha256`: itch 469 files (240.2 MB), FULL 780 files (269.1 MB), archive 3511 files, win-unpacked 178 files, exe 527.9 MB. Nothing uploaded.
