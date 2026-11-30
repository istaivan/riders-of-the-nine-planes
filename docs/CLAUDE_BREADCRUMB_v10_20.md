# CLAUDE BREADCRUMB — v10.20 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v10_10.md`. Version step 10.10 → 10.20
(+0.10). Douglas: "work the muster rules now and then ship the zips and exe".

## WP7 — THE C MUSTER, READ RULE BY RULE

Since v5.48 `tools/muster_parity.mjs` named 59 unread `mu_*` rules; only the
wage ladder had been read (and adopted: 1 2 4 6 10 15 24). The reading is
finished: **every one of the 61 exports carries a verdict** in section 2 —
5 ADOPTED, 14 JS KEEPS (each with its reason), 42 C'S OWN (the roll, the
arena, retinues and the 13 `mu_check_*` proofs the browser runs) — and the
check fails if the C ever grows an export nobody has read.

### What the reading changed in the game

1. **One wage, charged as shown.** Measured first
   (`_out/probes/probe_wages_v1020.mjs`, three seeds, a seven-strong
   company after F10): payday billed **7** a season — `(who.wage|0) ||
   (1 + rung)`, and companions carry no rung, so every captain cost 1 —
   while the strip said **"Wages 29/season"** (`companions.wageBill`). The
   C rule is that the wage follows the rank. `companions.wageFor(c)` is now
   the one function: an agreed wage when one was agreed (a hire's, off the
   C ladder), else the rank's wage (`rankOfAny`: a companion's kind, or a
   hire's own rung). Payday, the strip, the EXCHEQUER's UPKEEP tab
   (`exchequer.paydayWage`, which had copied payday's old line by hand) and
   the season projection all read it. **Balance note:** a company now pays
   what it was always shown — roughly four times the old payday for a mixed
   company; arrears was built for the bill to outrun the purse.
2. **The sworn do not walk over money** (the C's `pay_sworn`): a
   household-rank retainer owed past patience says "the oath is to the
   Code and not to you" and stays; the debt stands, owed and remembered.
   A plain retainer still walks (the arrears clock is the JS's, kept).
3. **Seasons of pay** (the C's `mu_seasons_of_pay`): the strip reads
   "Coin 100  Wages 29/season (3 seasons)".

### JS KEEPS, and why (the short of it)

No hire fee (v5.43: nobody refuses at agreement — the wall became a clock);
hp and kit, not a wound counter; the souring bands with goodwill and
forgiveness, not the 5-state table (same shape, richer clock); advance.js's
accrual track, not reach + 3 seasons + half the hire; condescension by rung,
not the 25/60 standing gates; knights and barons are paid (the JS ladder
past the C's), not the C's unpaid Cavalier Afoot. Full table in the file.

## Proof

- `tools/muster_reading_harness.mjs` 4 checks, red before the graft
  (payday 7 vs strip 29; the sworn walked; no seasons): payday bills the
  strip's number; household rank stays owed; a spearman walks; the strip
  line carries the seasons and is not cut by the panel (the first version
  was, "· 3 seasons…" — shortened).
- `tools/muster_parity.mjs` 10 checks: ladder, 61/61 read, seasons of pay
  agree with the C on the C's own roll, 999 when nobody is paid, the C's
  sworn blade owed 90 after six unpaid paydays and still serving, the one
  wage rises with rank and keeps an agreed wage.
- Battery `_out/battery-v1020/SUMMARY` 52/0. On the way: 51/1 (economy:
  projection 194 vs booking 193 — `exchequer.paydayWage` still on the old
  line), then 49/3 (exchequer self-check, ascent harness and screens 77 had
  each copied payday's old line; they now ask `wageFor`).
- Grafts: `_out/graft_muster_v1020.py`, `_out/graft_muster_parity_v1020.py`,
  `_out/graft_muster_strip_v1020.py`, `_out/graft_exchequer_wage_v1020.py`,
  `_out/graft_wage_checks_v1020.py`, `_out/graft_version_v1020.py`.

## Open, for Douglas

Two ladders still stand for two kinds of people: hires agree on the C's
(1 2 4 6 10 15 24); companions are paid on `companions.RANK_WAGE`, the Rust
retinue twin (1 2 3 5 8 13 16 21, "the Rust tests are right for 0–5").
Unifying them is a balance decision, not a bug, so it is left for you.

## Receipt (tools/ship.sh 10.20)

```
11caf1e726929ddd75400c4f069da4ffbc1c60139ee239e211dc3d68a437580e  rider-of-the-nine-planes-v10_20-itch.zip  (240.1 MB)  473 files
4ad3ee834cec533ffc4a9aee7b2edf25602075d02c6797a65bc0d08d04c17170  rider-of-the-nine-planes-v10_20-win-unpacked.zip  (625.9 MB)  178 files
6e190e55d50bcb31a9e2d4d16f9ee178338a74f5313bd5dbdd8f63b90ac59098  rider-of-the-nine-planes-v10_20_ARCHIVE_FULL.zip  (1020.9 MB)  3435 files
8ddf04e405c4340eeb1b1894ab2eab58a4cd22b99143471cd023364ff387e475  rider-of-the-nine-planes-v10_20_FULL.zip  (265.8 MB)  982 files
22c4d40d7e8c7193f673b07cc8a4f35f7c55f607475f5bbb3f32275db03d4ba1  riders-of-the-nine-planes-v10_20-win64.exe  (530.7 MB)
22c4d40d7e8c7193f673b07cc8a4f35f7c55f607475f5bbb3f32275db03d4ba1  dist-desktop/RidersOfTheNinePlanes-v10.20.0-win64.exe  (530.7 MB)
```

Nothing uploaded; Douglas uploads.
