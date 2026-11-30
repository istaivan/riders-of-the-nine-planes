# Riders 12.42 midpoint

Claude Opus 5.5, session 6ff374fc, 2026-11-18. 12.42 fixed the count for a field left unfought (`docs/CLAUDE_BREADCRUMB_v12_42.md`). Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.42

- [x] The carried "autoresolve twin's plan path has no pursuit" (since 12.36). This was measured, and the fault was larger than a missing pursuit. Z before Begin booked the forecast and not the field it had decided: a won field was charged as a total rout. ESC before Begin booked the forecast whole, which meant every man on every seed. The forecast's winner was compared in the wrong vocabulary. V1242_ONE_COUNT and V1242_PURSUIT_SAID fix this, `tools/v1242_harness.mjs` passes 7 of 7, and the knob `ONECOUNT.setOneCount(false)` restores 12.41.

## For Douglas, on itch (12.42)

- [ ] Open a Total War field and press ESC before A. The log should say "Your captains fight it out without you, and ...". The report should then give the field's own count, with a "THE PURSUIT:" line, and SOULS on the O page should fall only by "N of them rode with you".
- [ ] Press Z (Resolve) before A on a field you can win. The dialogue's "Friendly losses" should be what the report charges, with no "badly beaten from the rout".
- [ ] **A decision that is yours:** today, leaving a siege you are attacking before A also fights it out, unseen. One function for both sides; the twin already charged a battle there in 12.41. If you would rather an attacker could call an assault off before it begins (no one fights; the walls stand), say so. The place is `fightOutLeftField` in `game.js`. Note that the siege and river aftermaths already charge the rider HP for drawing off, so a call-off needs its own rule there too.

## Still open, carried

- [ ] From 12.41, Douglas on itch: a clicked company that dies, a return wall that collapses, a target that turns on uneven ground; the wyrm wing that turns to a second company and puts a third behind it (`V1241_FIELD_ORDERS`, the `combatTarget` hand-off in `battlefield.js`); the SOULS line after a lost field.
- [ ] The framing camera tour: the sky castle's cloud deck and span, the ridge capital, moat ring, terraces, Pyrelisk and mount postures. Start from `tools/v1236_tour.js`. This is the largest visual debt.
- [ ] Douglas tests Material section gates and early moongates (12.40), and the ridge, postures, section bridge and oaths (12.39).
- [ ] Carried: tail-tip spikes (T3), fielded tail-slappers (T4), eight-heading stills (L1), textured shelf heads, the glyph/canvas projection, why `disorderUntil` lengthened a scattered fight, the hover at high DPR, the shelf gaps, and V1227_SOON_FLYING_DRAGONS (research first).
- [ ] Found, not changed: the battle twin (`generalship.js`) counts a routed army as wholly lost, and a relief arriving makes its foe loss negative. After 12.42 the twin's forecast is read only where no live field exists. Whether the twin should count a rout the way the field does (runners walk home) is a separate job.

## Release records

The battery writes `_out/battery-v1242/SUMMARY`. The nine-step ship writes `_out/ship-v12_42/SHIP_STATUS.txt`. The receipt is `_out/release-v12_42.sha256`. The deliverables are the itch, full, archive-full and win-unpacked ZIPs, then the portable Windows EXE last.
