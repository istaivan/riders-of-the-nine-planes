# WONDER BREADCRUMB — v8.75 (2026-10-13)

After `docs/CLAUDE_BREADCRUMB_v8_74.md`. First Muse Wonder sitting.

## 0. What Douglas asked

Enable MCP safely for DPS Phaser games; infer approval classes so work
zooms without constant prompting (later widened: Z0 drive-reads, Z0-W
drive-writes through a playbook gate, precedent counts, every approval
mined for the playbook); then "improve the game specifically in the ways
Wonder would be best at", per `docs/CLAUDE-TO-META-WONDER.md`.

## 1. MCP and the fast lane (no game code)

- MCP: one server, `filesystem-dps` — pinned
  `@modelcontextprotocol/server-filesystem@2026.8.31`, stdio, rooted at
  `D:\DPS Phaser Projects`, `mode: optional`, in Muse `settings.json`.
  Probe-verified (initialize answered); takes effect next Muse launch.
- `_playbooks/META-MUSE-WONDER-PLAYBOOK.md` created: philosophy, zoom
  classes Z0/Z0-W/Z1–Z5 + never-auto, personality triangulation from ~60
  prior DPS games (§5b), the Wonder fast lane (§6: phase-batched approvals,
  file-tools first, verbatim templates, approval mining). Parent copy at
  `D:\DPS Phaser Projects\` still pending one approved copy.
- `docs/DEFERRAL_LEDGER.md`: WP1 evidence audit, first pass, file:line.

## 2. WP3 — slanted specialists (the game change)

A town whose ground leans to a profession (`townground.slantOf`, rolled
once per town in `refreshClientSouls` beside its artificer) may now set
souls aside AS that profession, under the same half-the-souls cap:

- BARDS (bardic town): parchment — their songs, written down. SONG points;
  a GREAT BARD doubles the town's bard parchment.
- MAGI (mage town of its own arcanum): essence for the rider. LORE points;
  a GREAT MAGUS doubles the magi's essence.

One function prices it: `cityhall.hallOf` → `country.townYield` returns
`essence`; `seasonFlow` projects it and `tickStores` books exactly it.
City screen: B/V keys and pills for the slanted kind, a SLANT ledger line.
Graft: `_out/graft_slantspecialists_v875.py` (exact-match, idempotent,
also bumps 8.74 → 8.75 in screens/linecount/package).

## 3. Proof (`_out/wonder-v875/`, whole logs)

- economy_harness §11 (new, durable): bardic town prices, mage town
  essence, unslanted town keeps no bards, season books exactly the
  projected essence. 0 failing; §10's coin projection invariant holds.
- selfcheck, country_harness, screens_harness, scope_check --self-test,
  linecount: all exit 0.
- FINDING (pre-existing, not v8.75): `tools/verify_js.py` exits 1 on
  unused imports across many untouched files (boardplate, field, game,
  greatgame, holding, market, overworld, retinue, roads). Its parse /
  method / scope / glyph checks all pass. Removing imports is subtraction
  — Douglas's call, not chased here.

## 4. Delivery (same sitting, Douglas: "continue cleanly to the zip
deliveries and the EXE delivery")

- Battery `_out/battery-875/`: 40 ok / 1 not — country_harness
  `fringe-open` (0.63 vs 0.65), intermittent: two immediate reruns both
  0 failing. Whole logs kept; cause not named beyond intermittency.
- Zips (822 builds on disk, none removed): `-itch` 462 files / 239.9 MB,
  `_FULL` 934 / 265.5 MB, `_ARCHIVE_FULL` 3386 / 1020.6 MB.
- EXE: `dist-desktop/RidersOfTheNinePlanes-v8.75.0-win64.exe`, 530.5 MB;
  `check_portable` ok; asar 12/12 markers (`SLANT_SPECIALIST`,
  `citySlantSpecialist`, `essence: hall.essence`, VERSION 8.75…);
  muted probe of the unpacked app: `version 8.75.0, game 8.75, desk
  true, failed []`.
- Steam depot: `rider-of-the-nine-planes-v8_75-win-unpacked.zip` (178
  files) + portable copy `riders-of-the-nine-planes-v8_75-win64.exe`.
- Receipt: `_out/release-v8_75.sha256` (SHA-256 for all six artefacts).
- Nothing uploaded — Douglas uploads.

## 5. Next

Plate shots for the city screen's new SLANT line; the profession hall
door/page (WP3 remainder); WP2 carried trade per the ledger.
