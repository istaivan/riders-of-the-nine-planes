# Riders 12.42 breadcrumb: a field left unfought is fought, and counted as the field

Claude Opus 5.5, session 6ff374fc, 2026-11-18. It continues session 14457afd, which sealed 12.41. Read `docs/CLAUDE_1242_MIDPOINT.md` next.

## Why this, first

Douglas asked for the "present concerns" and a whole version. The 12.41 open list is mostly his own itch playtests, plus the framing camera tour. The oldest agent-owned debt that bears on what he keeps raising is "the autoresolve twin's plan path has no pursuit". It has been carried since 12.36. His concerns are that a lost field should hurt the house (2026-11-17: "make the pain FELT") and that SOULS should be counted honestly after a field (2026-11-18). So I measured that path before changing anything.

## What was measured

`_out/claude-v1242/unfought_probe.mjs` uses a real Game, a real host field and `combatLeave`, the same fixture as the 12.41 SOULS probe. It tried four ways off one field, on seeds 4242 (against 25,000 and 6,000) and 9001 (against 12,000):

- **Fought to its end, or Z after Begin.** The books follow the field: its count, its pursuit, the spirit line and the levy line. This was already right.
- **Z before Begin.** The commanders decide the field, and the dialogue prints that result. But `applyBattleCasualties` checked only `cut3d.started`, so it booked the battle twin's forecast (`scene.plan`) instead. On seed 4242 against 6,000 the dialogue said DECISIVE VICTORY, with 1,113 of ours and 4,664 of theirs down. The house was charged a total rout: all 4,796 men of the forecast's host, power 30 to 9, 29 muster dead, SOULS 48 to 17, and "You emerge badly beaten from the rout".
- **ESC before Begin.** Nothing was fought, and the forecast was booked whole. The twin counts a routed army as wholly lost (`generalship.js`: loss = men0 minus the men still in line), so on every seed leaving cost every man the forecast fielded. That is more than fighting cost: 4,796 lost, against 2,278 when the same field was fought. There was no pursuit, no spirit change, no oath and no mourning, because `feelTheField` read the undecided field as neither won nor lost. A relief arriving made one forecast's foe loss negative (-176, seed 9001).
- **The forecast's winner is `'left'`/`'right'`.** The HP rule and `DOWNFALL.lostImperialBattle` compared it with the scene's sides, `'A'`/`'B'`. So the forecast path always ruled the rider badly beaten, even on a forecast win, and it never let the Seat bleed.

## What 12.42 does

**V1242_ONE_COUNT** (new `live/src/onecount.js`; `game.js` `fightOutLeftField`, `playerSideOf`). A field the rider leaves before it is joined is fought out by the captains. It uses the same function the Z key runs: `autoresolveField` settles an open field by the commanders' count, and a siege by its own clock, unseen. Once a live field has been joined or decided, it is the count, never the forecast: its dead, its pursuit, its spirit, its oath and its levy. The forecast is read only where no live field exists. There its winner is translated into the scene's sides (`plannedSide`) for the HP rule and the Seat's bleed. The rider is told: "You leave the field before it is joined. Your captains fight it out without you, and ...". The line drawn up at the start of a field now says "ESC leaves (before A, your captains fight it out without you)". The BATTLE page of the deck has a new five-line block, "A FIELD LEFT UNFOUGHT (12.42)". Knob: `ONECOUNT.setOneCount(false)` restores 12.41.

I considered, and did not build, an exception that would let an attacker call off a siege assault or river crossing before Begin. The siege and river aftermaths already charge the rider HP for drawing off, so an exception would have needed new rules of its own. "One function for both sides" settles it: every field left unjoined is fought out. This is a decision for Douglas to overrule if he wants a call-off (see the midpoint).

No pursuit was added to the forecast path itself. The twin already counts a routed army as wholly lost, so a pursuit there would charge the same dead twice. That closes the 12.36 carried item: the path that needed a pursuit was the live field left early, and it now gets one.

**V1242_PURSUIT_SAID.** The line "THE PURSUIT: ..." is said only by the field's tick, and that tick runs only on a joined field. A field decided before Begin was therefore charged a pursuit that nothing reported (931 of the foe ridden down, seed 4242 against 6,000). `sayUnsaidPursuit` says it once on leaving, under the tick's own `saidDecided` flag.

## Measured after

The same probe, re-run, is in `_out/claude-v1242/unfought_after.log`:

- Z before Begin on the won field is now charged what the dialogue shows: 1,113 lost, power -7, 9 muster, SOULS 48 to 39, no rout line, and the foe ridden down 931.
- ESC before Begin gives exactly the Z result on every seed, with its pursuit.
- Fought fields and Z after Begin are unchanged.

`tools/v1242_harness.mjs` passed 7 of 7 gates:

1. the module's selfCheck, with the knob back to 12.41
2. a won field after Z before Begin: booked = the dialogue = the field count, no rout, the pursuit said once
3. ESC before Begin: fought out, the rider told, booked = the field count with its pursuit
4. a siege the rider attacks, left before Begin: fought out by its clock, and the books follow it
5. knob off = 12.41
6. the forecast read in the scene's sides: a forecast win is "bloodied" (12.41 said "badly beaten")
7. the words on the BATTLE page and on the field

## Grafts

`_out/graft_v1242_one_count.py`, `_out/graft_v1242_pursuit_said.py`, `_out/graft_v1242_stamp.py`, and `_out/graft_v1242_record.py` for the docs. `live/src/onecount.js` was copied in with `cp -n` from `_out/claude-v1242/proposed/onecount.js`. Before the battery, the fast audits passed: selfcheck (236 module self-checks, 0 failing), orphan, shape, interface, graft, unship and scope.

## Battery and ship

The battery finished `BATTERY DONE 229 ok / 0 not` (`_out/battery-v1242/SUMMARY`). It is one check more than 12.41's 228: the new `v1242_harness`. Every check bearing on the changed path passed, including `casualties`, `council_continuity` (downfall), `keys`, `siege`, `v1170` (imperial loss), `v1192`/`wholemen` (the dialogue prints what the Ledger books), `v1236` (pursuit and felt cost), `v1239` (oath) and `v1241_souls`. Gentle released RAM three times during the run: before Lane 2 (13.8 to 15.4 GB), after `ladder_harness` (12.2 to 14.8 GB) and after `screens_harness` (14.8 to 15.7 GB).

The ship finished `SHIP DONE v12.42 (9/9)`. Nothing was uploaded; Douglas uploads. The receipt is `_out/release-v12_42.sha256`. The first run stopped at `asar` (6/9) because my generated `_out/verify_asar_v1242.py` had a comma inside a trailing comment, so Python called a tuple. The build was sound: once that line was fixed, the verifier read the packaged asar 167 ok / 0 FAIL, including every V1242 row and an exact match of `onecount.js`. `tools/ship.sh 12.42 --resume` then skipped the finished `zips` and `dist` and completed `asar`, `depot`, `probe` and `receipt`. Deliverables, the four ZIPs first and the EXE last:

| file | size | sha256 (first 12) |
|---|---|---|
| `rider-of-the-nine-planes-v12_42-itch.zip` | 354.3 MB | 6bc030e63c19 |
| `rider-of-the-nine-planes-v12_42_FULL.zip` | 386.9 MB | e428baac3449 |
| `rider-of-the-nine-planes-v12_42_ARCHIVE_FULL.zip` | 1,630.8 MB | c70dae964767 |
| `rider-of-the-nine-planes-v12_42-win-unpacked.zip` | 577.0 MB | fb9ab779ae1d |
| `riders-of-the-nine-planes-v12_42-win64.exe` | 491.8 MB | c99cf47c03a4 |

## Steam upload (Douglas asked for it, 2026-11-18 23:29)

Douglas asked for the Steamworks upload "the same way as 11.92 was done, precisely". 11.92 had been sent by Douglas himself at 15:16 on 2026-11-10, twenty minutes after its ship, with `CONFORMING_TO_VALVE_PLAYBOOK.md`'s line. That run produced BuildID **26578334** and manifest 3367030816857279916; the record came from its `steam/output` logs, read before this run overwrote them. `steam/depot_build.vdf` was last changed at 05:33 that morning, so it is the same script. `steam/app_build.vdf` differs only in its `desc` (v12.42). The line, unchanged:

`C:\steamcmd\steamcmd.exe +login exedexesBuild +run_app_build "D:\DPS Phaser Projects\Rider Of The Nine Planes\steam\app_build.vdf" +quit`

steamcmd updated itself, then logged in as `exedexesBuild` with cached credentials, so no password or Guard code was needed. It sent `dist-desktop\win-unpacked` (218 files, 830 MB) against 11.92's manifest: there had been no Steam upload in between. Two files changed, `resources\app.asar` and the exe (244.7 MB). 249 chunks were uploaded. The result was **BuildID 26778558**, manifest 7638310323889370548. `setlive` is empty, as in 11.92, so the build is not live on any branch. Set it live at `https://partner.steamgames.com/apps/builds/5538240`. steamcmd rewrites `steam/output/*.log` on every run, so the logs are kept in `_out/ship-v12_42/steam_upload/`.
