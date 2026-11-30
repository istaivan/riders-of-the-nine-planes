# WONDER BREADCRUMB — v9.76 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_72.md`. Version step 9.72 → 9.76 (+0.04:
one deferral off the "Still not built" list, plus the harness repair that
made this sitting possible).

## RAIDS ABROAD, HOUSE ON HOUSE

v9.72 sent every train abroad by days, but only the rider's trains met
the raid rule on the way; a rival's train abroad always arrived. Now
`raidAbroad` tests **every** house's train once a trip: yours guarded by
couriers alone (unchanged), a rival's by its own guards, the raider the
strongest hostile house. Loot pays the raider's chest and a wonder train
taken on the way costs its work a season — one function, one scale, both
sides. News of a rival's loss reaches the rider "from the road", in
ochre; a rival train that beats its raiders off is not news.

- `travelAbroad` now raid-tests any unraided train (reprisal columns
  still give up first).
- No save change: `raided` already rode with the train; older saves
  restore as before.

## Proof

`tools/caravans_harness.mjs`, now 14 checks, one of them new:
- 12 house on house abroad: 12/16 rival trains taken by another house;
  the raider's chest paid and the victim's wonder went a season back
  every time (`_out/wonder/logs/v976_caravans.log`).

Battery `_out/battery-v976/SUMMARY`: **46 ok / 0 not**.
Graft `_out/graft_raids_abroad_v976.py` (graftkit, `--check` first).

## The harness repair (same sitting, before the game work)

Douglas: `wonder.cmd` "not recognized" and "MCP is disabled for this
runtime" every sitting. Measured causes, in order:

1. `D:\DPS Phaser Projects\wonder.cmd` existed and was correct, but its
   folder was not on PATH, so the bare name only resolved standing in it.
2. Deeper: Muse 1.4.7 cannot read a folder's identity on exFAT at
   all. `--trust-workspace` failed on **any** D: folder ("workspace
   trust target is unavailable or changed", empty folders included;
   a C: junction into D: fails too — Muse resolves through it), and
   MCP startup died reading the project folder ("its details could not
   be read (I/O error); MCP is disabled for this runtime") although the
   `filesystem-dps` server in user settings was healthy (direct
   JSON-RPC handshake answered). From any C: folder the same config
   loads trusted with MCP tools present.

Fix (playbook §6g.9): `wonder.cmd` v2 + `doorway.ps1` in
`D:\DPS Phaser Projects\` (v1 kept as `wonder.cmd.bak-2026-10-14`;
sources in `tools/wonder_v2.cmd`, `tools/doorway.ps1`). A real NTFS
folder at `C:\Users\exede\DPS\Rider Of The Nine Planes` holds 971
junctions/symlinks into the game on D: — Muse trusts the root, rules
and MCP load, every game byte stays on D:. Launch sync moves any real
file written at the doorway root back to D: and links it. Bare
`wonder` / `wonder.cmd` now resolve from any folder in PowerShell, cmd
and Git Bash (shims in the muse install dir + `~/.local/bin`, and
`D:\DPS Phaser Projects` appended to the user PATH). Verified end to
end standing in the D: game root: doorway entered, `workspace trust:
trusted`, `filesystem-dps` tools in the session log, 0 "MCP is
disabled". Plain `muse` on D: still starts untrusted without MCP —
that is Muse on exFAT; `wonder` is the door around it. This sitting
itself ran the old way (launched before the fix), so its shell calls
still escalated; the next sitting starts judged. Douglas's ask behind
all of it, in his words: bugged at about the same seldom-ratio as
Opus, not "super unsafe yolo necessarily" — recorded in §6g.9.

## Still not built

Relic races; a declared Great-Game war over a wonder. Then WP4 rivals
roster in the save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief
extras.
