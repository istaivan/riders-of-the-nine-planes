# v11.32 — The Flight Recorder (Claude, 2026-10-20)

V1132_HANDOFF. Read this, then `docs/CODEX_BREADCRUMB_v11_31.md` (its
V1131_RELEASE_RECEIPT note), then ROADMAP newest-first.

## Where this sitting picked up

Codex built v11.31 and stopped mid-ship; a Muse session after it only read and
searched (no file writes, verified from its session log) and queued Douglas's
new asks without starting them. v11.31 had **not** shipped: no receipt, no exe.

## v11.31 — shipped this sitting

Receipt `_out/release-v11_31.sha256`, battery 106/0. What it took (all measured):
Douglas's fine-layout steering had been written and never applied; the screens
suite held seven failures, all stale tests (Material is 4x2 since v11.29; the
breach friend is staggered on purpose). The game was right every time. Details in
the v11.31 breadcrumb.

## v11.32 — what is in it

1. **The bar counts parcels** (`_out/graft_ribbon_parcels_v1132.py`). Douglas:
   towns rise and the top bar still says "1 parcel". TRUE, and measured:
   `ribbonParts` printed `S.holdings` (one record per plane); the real sum rode
   only in the planes chip, which the top bar never draws because it always
   passes the host. The selfCheck had the bug written into it. Now it reads `S.parcels`,
   the flash watches parcels, and the statement plate says "holdings" for holdings.
2. **The flight recorder** (`live/src/flightrec.js`, `_out/graft_v1132.py`). A
   ring of 12 real run states: every Great Field (tagged `house-field` /
   `column-cutaway`) and every parcel ceremony (tagged by kind) that opens, and
   every threshold autosave just before. **F8** downloads it as one JSON file.
   Local only, out of Steam Cloud, never uploaded; on the command plate.
   Restore never records. Replay: `new Game()` then `_restoreRun(entry.state)` in a
   muted probe.
3. **Sometimes begin on open country** (`V1132_COUNTRY_START`). About a third of
   starts from the draw (7/30 measured; planes without open country stay in the
   galleries) ride onto open country of the first plane through `buildPlane`.
   Harness `newRun` never rolls it, so the battery is untouched.
4. Proof: `tools/v1132_harness.mjs` (11 checks). Playbooks: the recorder is now
   a standing rule (`D:\DPS Phaser Projects\FAST_FAULT_ISOLATION_PLAYBOOK.md`
   §13, with pointers in INITIAL_UNSPOOL, AGENTIC_SESSION_HYGIENE and POLYGLOT_ITCH).

## Owed, honestly

- **Total War cadence ("jumped on every new map, every session").** NOT
  reproduced, so NOT fixed, and no cause named. Fresh-boot probes found nothing
  (`_out/probe_battlecadence_v1132.mjs`: 0/72 maps even with a column of four;
  `_out/probe_fieldlanding_v1132.mjs`: no house field laid on 0/128 arrivals).
  Three paths in the code COULD open a battle on arrival, and each is unproven:
  (a) the column cutaway at `endPlayerTurn` needs only one live foe anywhere on
  the map, with no distance or sight test; (b) `layBattleOnPlane` lays the house field
  at an offset from the PLAYER, not where the armies are; (c) `evaluateHoldingDefense`
  rolls 28% against bordering rivals, and a lost-parcel ceremony raised while the
  plane is laid is deferred (`_dueParcel`) and shown on arrival. **Next step:
  Douglas presses F8 on itch after it happens; restore the entry; measure which
  `cause` fired and why; then make it positional** (his red-army rule).
- **Parcel identity redesign** (countryside + N towns, jigsaw, multi-map,
  mixed overland/roguelike, rare non-contiguous; factions too). Not started. It
  reshapes holdings, clients, the Great Game and saves, so it needs a design
  pass with Douglas first. His words are in the Muse session `01a159ff…` (see
  `rider-session-history-locations`).
- **F8 on itch is unverified.** itch runs the game in a sandboxed iframe; check
  the download on the first itch upload of 11.32. If it is blocked, the log says
  "cannot download"; a clipboard or text-panel fallback is then owed.
- From v11.31: house-war wings' regional jobs on figures; the save-harness coin trace.

## Process note

The runner `_out/wonder/go.sh` was damaged once this sitting. A Python splice
matched `# ---- BODY ----` inside the guard's own `sed` pattern and truncated
the guard. It was restored verbatim before anything ran. Splice on
`'\n# ---- BODY ----\n'` (the line itself), never on the bare text.
