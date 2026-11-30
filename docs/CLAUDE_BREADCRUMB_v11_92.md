# CLAUDE BREADCRUMB — v11.92, closed out: Whole Men

**Date:** 2026-11-10 · **Agent:** Claude (Fable 5.2) · **Previous:** Wonder's own 11.92 crumb, `docs/WONDER_BREADCRUMB_v11_92.md` (read that first; this one only adds)

Douglas: Wonder ran out of quota with one task still running; pick up exactly where it left off, ship 11.92
the rest of the way, then go on readying the game for Valve's build review. Mid-sitting he added: battle
result dialogues must show whole casualties; make it Steam Deck compatible as far as it can be made without
a Deck to hand; and read Valve's build-review doctrine as of November 2026 and predict what to fix.

## Where Wonder actually stopped (from its session log, not its handoff)

Session `01a1c689-bf2d-7551-82a6-ce5def9c9e94`. The todo list read: battery + valve green *(in progress)*,
play 11.92 by eye *(pending)*, ship *(pending)*. The facts under that:

- A first v1192 battery was 171 ok / 2 not (`panehover`, `screens`: the party pane's auto-scrunch hid the
  roster). Wonder fixed it (`_out/graft_partyfit_v1192.py`) and started the battery again. That run is the
  "one last task": it finished **173 ok / 0 not** at 14:25, after the quota error.
- `valve_check OK` ran. Two nest-siege stills were taken and one was opened. Its last thought, in the
  reasoning summary, was that zoom alone could not show the figures and the eye had to move. It was right,
  and it never got to act on it: **both stills are bare turf.**

## What this sitting did to close 11.92

1. **Saw the nest peoples.** `_out/shot_nest2_v1192.js` puts the view's look point on the centroid of the
   units that carry a species and writes what it found into each still's name
   (`_out/shots-nest1192-take2/`). Four gnoll companies on the right: horn arcs and manes over the helms,
   house livery unchanged; the rider's company beside the ram unchanged. Wonder's `shot_nest_v1192.js` and
   its two stills are kept as they were.
2. **Lost a seat-press, live.** Wonder's harness proves the pure hearing and the escheat helper apart; nothing
   had driven `Game.pressTheClaim()` through to a loss. `_out/press_probe2_v1192.mjs` does, 128 times (four
   seeds, four elector shares, eight press serials): 53 carried, 47 refused plainly, 28 made examples of,
   0 thrown. Parcels leave the roll (5 → 3 on a rout), the electors withdraw, the chronicle is stamped.
   A fresh rider cannot be heard at all (`press_probe_v1192.mjs`, 18 of 18 "the Assize will not hear it"),
   which is right.
   *A trap I walked into and out of:* topping up `game.score` to watch the standing cost land also raised the
   Acclamation road (score feeds renown), so two wins looked 25 points away from the plates. It was the
   staging. Stage before you weigh.
3. **Fixed what the hearing said** (`V1192_WHOLE_MARGIN`, interregnum.js + one field in `myClaim`). A claim's
   weight after a coalition's bite is fractional whenever the bite is, and the sentences interpolated the
   margin raw: "the heavier by 3.719999999999999", with a fractional standing cost behind it. The decision
   still reads the raw margin (a margin that is not nought is never said as nought); what is said and charged
   is whole. The hearing also said "Daring to be Emperor" to a rider the next log line called Empress: the
   claim now carries `ruler`.
4. **Whole men** (`V1192_WHOLE_MEN`; Douglas's order). The melee carries fractions of a man by design
   (v10.95 `carryLoss`; the siege and river hand `killMarks` fractional shares). Four places wrote
   `bf.outcome` as `men0 - men` from those floats — the tick's resolution, the autoresolve, `siege.finish`,
   `river.finish` — and the result dialogue printed the record as it stood. The Ledger's booking
   (`applyBattleCasualties`) already counted whole men company by company, so the dialogue and the booking
   could also disagree. There is now one count, `battlefield.fieldCount(bf)`, read by all four sites, by the
   booking and by the dialogue; the report line after a battle is clamped whole on every road it can arrive
   by. The melee itself is untouched.
5. Graft `_out/graft_wholemen_v1192.py` (graftkit, one job a file, `--check` first, 15 anchors).
   `tools/wholemen_harness.mjs` was run **before** the graft (13 failures, among them
   `165.88099999999997/720`) and after (`WHOLE MEN OK`). Battery re-run whole after the graft.

## Decisions (each one line to undo)

- A part of a man is not standing: the count floors each company's standing men, exactly as the booking
  already did. A field that ends with 0.4 of a man in a company reports that company dead.
- `saidMargin` is `max(1, round(|margin|))` for any margin that is not exactly nought.
- Nothing was done to the plates: they still preview `assizeVote` without the swing, by Wonder's design.

## Seen and not fixed (ledger V1192 has each)

- On the Great Field the "Acting Tactician … essence targeting" line is drawn across the mouse-hint line.
- The branch that crowns another house from under the rider was never reached by a staged live press.

## Valve's build review, as of this week

Valve's Steamworks post of 2026-11-03 ("Updates to the Pre-Release Review Process"): reviews are running to
about twelve business days because builds fail and are reviewed again, often because they were never run
through Steam. The measured state of this game against that checklist, the three defects found in the tree
and in the paste sheets, and what only Douglas can do on the partner site, are in
**`steam/BUILD_REVIEW_READINESS.md`**. Read it before the next upload.

## Proof

`tools/wholemen_harness.mjs`, `tools/v1192_harness.mjs`, `_out/press_probe2_v1192.mjs`,
`_out/shots-nest1192-take2/`, battery `_out/battery-v1192/SUMMARY`, `tools/valve_check.py`,
ship `tools/ship.sh 11.92`, receipt `_out/release-v11_92.sha256`. Nothing uploaded; Douglas uploads.
