# CLAUDE BREADCRUMB — v11.74: Her Majesty

**Date:** 2026-10-22 · **Agent:** Claude (grafted on Opus 5.5, proved and shipped on Fable 5.1) · **Previous:** my 11.73 (shipped, battery 152 / 0) · **Decisions:** `docs/DOUGLAS_DECISIONS_2026-10-22.md`

## What Douglas decided, and what 11.74 does with it

Douglas: the rider can be a woman, "chosen at the start", and "lets be clear i want them to be able to pick randomness of sex -itself- as a toggle if they wish".

**Read in the tree first.** The toggle has existed since v11.05 (`ridersex.js`): R on the mount pick cycles the next rider as drawn, a woman, a man, and the choice is kept between runs. The address (cavalière), the rank titles (Baroness) and the imperial roll already follow `this.riderSex`. Nothing new was needed for the ask as made.

What did not follow it were seven lines that called the rider "the Emperor" or "him", three of them mine (11.70, 11.72). One graft (`_out/graft_v1174.py`, V1174_HER_MAJESTY) adds `game.riderRuler()` (Emperor / Empress) and `game.riderObj()` (him / her) and routes those lines through them:

- the crowning's "The Known Multiverse has an Emperor" (three places);
- the blood after a lost field, log and chronicle (two);
- the council's name for the rider ("the Emperor of a hedge riding");
- the coalition's chronicle line ("began to combine against him").

## Proof

`tools/v1174_harness.mjs` has 3 sections and is green:
- R on the mount pick cycles f, m, draw; "as drawn" is a toggle of its own and drew 199 women in 400 runs; a chosen sex is kept.
- Crowned as a woman: "The Known Multiverse has an Empress"; the council sits on "the Empress of a hedge riding"; the houses "combine against her"; the roll keeps her as a woman; no crowning line still says Emperor.
- Crowned as a man: the same lines say Emperor and him.

Also green: `v1170`, `v1172`, `coronation_sides` and `ridersex` harnesses, `selfcheck` (172 modules) and `scope_check`. Battery: `_out/battery-v1174`.

## For Douglas

Nothing to decide here. The polyitch merge (decided alongside 11.74) is not in this version: it lives in another tree, and its last step is a delete that needs its own approved line.

## Next

Douglas (2026-10-22, on the 11.74 ship): 11.75 deepens the Total War game. Open-field battles overland against the roving-band tiers and the red and orange armies, both where there is no fortification and where there is one; then down the roadmap; and polyasset / polyitch brag runs. Still owed from 11.70: the rising's host on the March and a bulletin when a rising or a council touches the rider.
