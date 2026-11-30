# BREADCRUMB — v9.94 (2026-10-14) — Claude, finishing Wonder's slice

After `docs/WONDER_BREADCRUMB_v9_86.md`. Version step 9.86 → 9.94 (+0.08,
Wonder's own number: its graft was already named `graft_wp4_v994.py`).

Wonder (Muse session `01a13b69-b248-7ed1-a323-4531ff20d10d`, run
`01a13b92…`, Douglas's steer "do another full vigorous action going down
the present concerns … ship the zips and next EXE") hit the provider's
weekly quota (429, resets 2026-10-19) mid-stride. Recovered from its
transcript and its `_out/wonder/logs/`:

1. **WP4 — grafted and proven by Wonder** (`_out/graft_wp4_v994.py`,
   `tools/rivals_save_harness.mjs` 4/4, save harness 12/12, selfcheck
   112/112), unshipped.
2. **Relic races — harness written and run red**
   (`tools/relic_race_harness.mjs`, `_out/wonder/logs/relic_pre.log`:
   "game.rivalsRaceForRelic is not a function"), graft not yet written.

Claude wrote the relic graft, proved it, bumped the version and shipped.

## WP4 — THE ROSTER RIDES THE SAVE (Wonder)

The rivals were the last Great Game actor a save dropped: reload and every
rider on the road was re-rolled to their spawn tile, unwounded, unread.
`serializeRun` now carries `rivalsCo` (+ `rivalsMarch`, the March it
belongs to): the roster's eight mutable columns (tile, destination, hp,
momentum, standing, flags) through `c/codec.c`'s co_* format — R9NP
header, delta + zigzag + varint columns, FNV-1a — by a byte-for-byte JS
twin in `rivals.js` (`rivalsEncodeCo` / `rivalsDecodeCo`), so the round
trip is proved without wasm. Mount, locomotion, arcana, nerve and gear
re-derive from the spawn seed; the save carries only what play changed.
Restore lays the columns over a fresh `rivalsBegin` on the same March
only; a corrupt blob decodes to null and changes nothing. The selfcheck
round-trips the twin and refuses a flipped byte.

## RELIC RACES (ledger D''', the last of it)

A March relic used to wait for the rider forever. Now, when the riders
take the road (`spawnMarchRivals`), every unclaimed relic draws a rider —
nearest pairs first across all relics, so a far relic never ties up the
one rider a near relic needs (`rivalsRaceForRelic`, `rivalsNearest`).
Each March step keeps racers riding (the replanner never talks them out
of it) and **the first hoof on the tile takes it** (`relicRaceStep`),
through the same `used` flag the rider's own taking sets. A house's
rider makes the house stronger (+2 power, the wonder war's own scale)
and the board's log says so; a wanderer takes it for themself. The rider
who gets there first reads "ahead of *House*". Fog-honest: you hear of a
race or a taking only if you can see the relic or the rider; otherwise
"somewhere on the March".

Measured on the way (`_out/probes/probe_relic_v994.mjs`): on the harness
seed the only rider in the first Reach region is an unbound wanderer —
every house's holdings lie on deeper planes — so a house-only first pass
sent nobody. The rule now follows Wonder's harness text ("the nearest
rival on the road"). Check 4 states its fixture (one house handed a
Reach region) to prove the house half: power 24 → 26, on the board.

## Proof

- `tools/relic_race_harness.mjs` 4 checks (Wonder's 3, checks 1 and 3
  tightened to name THIS relic since a March may hold its own; check 4
  new). Red before the graft.
- `tools/rivals_save_harness.mjs` 4 checks (Wonder).
- Battery `_out/battery-v994/SUMMARY` (two new harnesses by glob).
- Grafts: `_out/graft_wp4_v994.py` (Wonder), `_out/graft_relic_race_v994.py`,
  `_b_` (any rider, nearest-first), `_c_`/`_d_` (harness check 4),
  `_out/graft_version_v994.py`. Asar markers `_out/verify_asar_v994.py`.

## Still not built (the next release goes down these)

WP3 hall door; WP7 `mu_*` muster reading + Grain credibility page; WP8
sky data; relief extras (fog over enemy reliefs, militia source, recall,
rivals' board reliefs, March relief, wagon interception); the MARCHES
plate (rung 5); `towncraft.unmetFor` candidate; NPC day/night schedules.

## Receipt (tools/ship.sh 9.94, SHIP DONE; probe reported 9.94.0)

Battery `_out/battery-v994/SUMMARY`: 49 ok / 0 not.

```
b966790e4c4e71558b1357e54f579bfcdb26716315fdbdb48a75ff8b752a8b66  rider-of-the-nine-planes-v9_94-itch.zip  (240.0 MB)  472 files
473298dd089802316ac5ad34b9fe5e006af846735ec3d1b04a4edc6499acfa46  rider-of-the-nine-planes-v9_94-win-unpacked.zip  (625.9 MB)  178 files
62a0c0daf0918a2c77b034f22fe7f94277d0703e9ea4f61018bcbd08a3a59f04  rider-of-the-nine-planes-v9_94_ARCHIVE_FULL.zip  (1020.9 MB)  3429 files
59af28aa9774c71326e152234d63af9b78cb7dac49f9c60ed1c3e44393b6573d  rider-of-the-nine-planes-v9_94_FULL.zip  (265.8 MB)  976 files
6be08ad4b8e1d4f5a099d73d18090ada8fe877e3b874273d3aba52218a85c348  riders-of-the-nine-planes-v9_94-win64.exe  (530.6 MB)
6be08ad4b8e1d4f5a099d73d18090ada8fe877e3b874273d3aba52218a85c348  dist-desktop/RidersOfTheNinePlanes-v9.94.0-win64.exe  (530.6 MB)
```

Nothing uploaded; Douglas uploads.
