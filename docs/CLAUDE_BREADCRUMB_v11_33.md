# v11.33 — The Hall Reads the Whole Rider (Claude, 2026-10-20)

V1133_HANDOFF. Read this, then `docs/CLAUDE_BREADCRUMB_v11_32.md` (its "Owed"
list still stands), then ROADMAP newest-first.

## In it

1. **Hall of Riders columns** (`_out/graft_hall_columns_v1133.py`). Douglas:
   "highest rank attained (displayed as their coronet cap rather than the
   word), commander tally at death, troop tally at death, parcel tally at
   death, town tally at death, planes held tally at death, faction power at
   death". `noteRung` keeps `ascent.peakPeer` (highest `weight` reached; never
   lowered); `finishRun` stamps `deathTally()` right after its own `noteRung`
   (armyCounts, the dominion statement, playerPower); the entry carries it. The
   table is eleven columns on a band that scales to the window, and position is now
   "No.". Old entries and the defaults read "-". Shots: `_out/shots-v1133b`.
2. **The peak survives a reload** (`_out/graft_hall_peak_save_v1133.py`).
   Found by the harness: `serializeAscent`/`restoreAscent` name every kept field.
3. **Probes and shots never touch the player's saves**
   (`_out/graft_scratch_userdata_v1133.py`). Measured this sitting: the Hall
   shots wrote two test rows (DPS 987654) into the REAL desktop Hall at
   `%APPDATA%\riders-of-the-nine-planes\saves\scores.json`, and rewrote
   `register.json` and `ridernineplanes_mountpick.json`. Now RNP_PROBE /
   RNP_SHOTS / RNP_SHOTS_SCRIPT runs get a temp userData; a full shot run
   was then proven to leave the real folder untouched.
4. Proof: `tools/v1133_harness.mjs` (8 checks). v1132 harness no longer pins a version literal.

## Left for Douglas

- **His desktop Hall still holds the two test rows.** Rewriting a save outside the
  project was correctly refused to the agent. Reconstructed table (the two test rows
  removed, HEX 600 restored as the tenth row; it was the next shipped default
  below ELK 900): `_out/scores.restored_v1133.json`. It is
  his to copy over `scores.json`, or to clear with R on the Hall. `register.json`
  and `ridernineplanes_mountpick.json` were rewritten by the same runs, and their
  prior contents are unknown (the `.bak` files were also written by the shots).
  He plays itch, so the desktop store is secondary.
