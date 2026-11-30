# CLAUDE BREADCRUMB — v11.97, The Bench Sits

2026-11-11, Claude (Fable 5.2), same day as 11.95 (sealed) and 11.96 (shipped). Douglas's ask: carry on
down the missing wiring and deferrals, stay Steam-compliant, make the same functionality present
slightly better, and get the tutorials and splash pages current.

## The law (`live/src/bench.js`, V1197_THE_BENCH)

Astra's 11.95 note said the 11.94 Landsraad was narrower than claimed. Measured again, it was:

- `rashTownPresses` weighed three points a press and **nothing counted one**. Now `pressTownWithLord`
  counts it in the branch where the riding is too small to sway a town, once a town a season.
- The ladder is one pure function for every house: `particulars()` then `sentence()` then `settle()`.
  Bands and weights are 11.94's (2 a refusal, 3 a rash press; Censure to 1, Fine to 3 at 15 coin a
  point, Attainder to 6, Capital past 6). New: a breach of custom on the Assize's register weighs 2.
  Attainder releases a sworn lord and, from five points, escheats a parcel; with no lord it is paid in
  ground; the last ground is never taken; an Attainder that can take nothing is a fine.
- `benchSeason()` sits every fourth season (`this._season % 4`). Rivals are tried on their untried
  breaches in `culture.breaches`; a fine is paid in power at `WEREGILD_COIN / WEREGILD` (5 coin a
  point); an Attainder takes their newest parcel, which goes unclaimed. The rider's house is tried by
  the same call unless its record is clean or generous (11.94's shield, kept).
- A session's heaviest sentence is Attainder. Capital stands only at a failed press for the Seat.
- Tried once: breaches get `tried`, sentenced particulars are zeroed.
- `applyLandsraadVerdict()` returns early into `landsraadSentence({ capital: true })`; the 11.94 body
  is kept beneath it, unreached.

## The glass

- THE CUSTOMS page has a section THE LANDSRAAD IN SESSION: the bill, what the Bench would do today,
  the next sitting, the last sitting. The page says "lines a to b of n" when it scrolls.
- The March's DAY chip reads `3 storm` / `3 rain`; the DAY and TRAVEL hover cards carry
  `ground.skyLines()` and `ground.tackLine()`.
- V1197_FIT, both SEEN in stills first: the Exchequer's clocks line is two rows; the Landsraad's long
  row is two rows.
- V1197_CURRENT in screens.js: THE GATE NETWORK under EVERY CROSSING IS BLIND; the Landsraad on the
  Customs splash; nine field notes (the sky, the tack, a plane's heart, the full measure, the gates,
  the council's ground, the Landsraad, J on the field, kept in the save).

## Evidence

`tools/v1197_harness.mjs` 28 checks; `bench.js` selfCheck; stills `_out/fable_v1197/shots` (00 the
March on a storm day, 03 the Exchequer BEFORE the fit fix, 04 the Customs page BEFORE the fit fix).
Battery `_out/battery-v1197/SUMMARY`. Receipt, if shipped: `_out/release-v11_97.sha256`.

## Truth boundary

- Not played. No season has been ridden to a sitting by hand.
- The hover cards did not draw in the stills (the shot script set `g.mx/g.my`; the hover reads
  something else). Their text is harness-checked; their look is not.
- The fit fixes were re-photographed only if `_out/fable_v1197/shots-after` exists.
- I did not read every splash page for currency. I grepped screens.js for the systems 11.94-11.97
  touched and fixed what that found. Pages about untouched systems were not re-read.
- A rival's escheated parcel is left unclaimed rather than re-filed to a neighbour.
- `_lastSession` (the "last sitting" row) is not saved; it is empty after a reload until the next sitting.

## Owed to Douglas: one question

**The Parcel Card.** Its promise is "no decay for a detached garrison". Garrisons do not decay, and
rival houses have no per-parcel garrisons at all, so there is no "both sides" to build a decay for.
Choices: (a) give rival houses garrisons first, then decay both; (b) a rider-only decay the card
forgives (breaks the symmetry rule); (c) re-word the plate to something the game already does.

## Still approved, not started

Steam paste sheets; kernel equivalence proof; Polyitch merge up to deletion; Aura's SQLite history;
the semantic adjudication of the five harvested history stores.
