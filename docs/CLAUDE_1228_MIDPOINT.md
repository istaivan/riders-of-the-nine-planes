# CLAUDE 12.28 MIDPOINT — the bookmark (opened 2026-11-15 13:55, Claude Opus 5.5, at the 12.27 seal)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1229_MIDPOINT.md` at the seal. Read first: this file, `docs/CLAUDE_BREADCRUMB_v12_27.md`, the foot of
`docs/CLAUDE_1227_MIDPOINT.md` ("Where I am" and "TICKS AT THE 12.27 SEAL"), the top of `ROADMAP.md`.
Rules unchanged: grafts and probes in `_out/claude-v1228/`; routine work through `_out/wonder/go.sh` (BODY via
`_out/claude-v1167/set_go_body.py <file>` - write the body file with the Write tool: a printf'd CR byte makes the setter refuse, and
the guard refuses any body line containing the text `tools/ship.sh`, even a grep); one `g.file()` job per file; ONE battery at a time;
a new red is re-run alone and MEASURED (bisect: `_out/claude-v1227/g6_bisect.mjs` + `make_hunks.py` are the template; the sealed
version's src is in its itch zip); no packed file edited while the ship runs.

## 12.27 sealed (2026-11-15 13:53)
Battery 212 ok / 0 not (`_out/battery-v1227/SUMMARY`, 1709 s under gentle). Ship 9/9 (`_out/ship-v12_27/SHIP_STATUS.txt`).
itch 6d27b2ad... 759 files; FULL e8957225... 873 files; ARCHIVE_FULL 683cd591... 4685 files; win-unpacked 684d9174...; exe c2a141a7...
(receipt `_out/release-v12_27.sha256`). Nothing uploaded; Douglas uploads.

## 12.28 - in order
- [ ] 1 THE FLYER IN THE AIR, ON SCREEN (Ask J's picture). Still 09 of 12.27 drew a wing given mountId 'roc' as horsemen on the ground.
      READ, not yet measured: the lift is applied in game.js's per-soldier marks loop (V1227_SKY, counter `_skyDrawn` stayed 0); the
      mount's picture comes from `this.mount` only for the commander's mark (`game.js` ~35406, FIELDMOUNTS.mountOf(u, spec, ownMount)),
      `spec.mount` ('horse') for every other mark; the tour set mountId by hand and bypassed `mountOwnWing`. FIRST: a still of a REAL
      rider on a Roc after `mountOwnWing` (the tour's step 09 rewritten to go through the game's own path), and count `_skyDrawn`
      AFTER the frame, not before. Then fix what the still shows.
- [ ] 2 A tour whose cameras FRAME what they claim: planar works on the Nodes (still 05 looked at a cliff), the walking drake's breath
      (08: drake out of frame), Aura bodies at 1/3 beside the walls (01: no 3D bodies on the field). LOOK at every PNG.
- [ ] 3 The works still kill only 1 engine of 7 (probe2): they bite at x6 but are silenced by ~60 s. Measure WHO silences them and how
      fast; do not raise TEETH_MULTIPLE past what v1210 gate 5 allows (x10 kills the lone onager).
- [ ] 4 From the 12.27 audit: H12 (Hydrogen's ODIN parity vs the WASM twin), H14 (harness edits re-read), H15 (fortfoot bbox census),
      E's PROOF (flank/rear contacts per arm, before/after), F photographed (the band on the lord's card), siege harness gate 4.
- [ ] 5 Then: V1224_SOON_CHASM_BRIDGES, V1225_SOON_SKY_CASTLE, V1227_SOON_FLYING_DRAGONS (research first), the fort owed, fatigue owed.
- Housekeeping noticed, not touched: `_playbooks/ARGON_PLAYBOOK.md` and `..\ARGON_PLAYBOOK.md` have 45 LF-only lines (398-442) in a
  CRLF file, older than 12.27.

## Where I am
- 2026-11-15 13:55 (Opus 5.5): 12.27 sealed; this bookmark opened. Nothing of 12.28 started.

## TICKS AT THE 12.28 SEAL (Claude Opus 5.5, 2026-11-15)
- [x] 1 THE FLYER IN THE AIR: measured working (sky9: _skyDrawn 285, the Roc wing lifted over its shadow); the blanks were the tour (paused = frozen).
- [~] 2 Tours that frame: the sky stills frame now (sky_tour.js); the drake's breath, planar works and Aura bodies still unframed.
- [ ] 3 The works silenced at ~60 s - not touched.
- [ ] 4 H12 / H14 / H15 / E / F / gate 4 - not touched.
- Built beyond the plan, at Douglas's asks: THE TALON GRAB, V1228_MORALE_ONLY_FALLS, V1228_SKY_ANIM (cards, connector, 17 skeletons), the doctrine, the Aura standing order.
