# CLAUDE 12.16 MIDPOINT — the bookmark (opened 2026-11-13 as 12.15 sealed)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1217_MIDPOINT.md` at the seal. Read first: `docs/CLAUDE_BREADCRUMB_v12_15.md`, `v12_14.md`, `v12_13.md`, `v12_12.md`, the top of `ROADMAP.md`.
Rules: grafts in `_out/v1216/`; do NOT edit packed files while `package_zips.py` runs; write the breadcrumb with the phrase
"appended below at seal time." BEFORE packaging; stage new modules in `_out/` while a battery runs.

## 12.16 — in order (12.15 shipped only the cognomen line on the holdings page)
- [x] 1 DONE (V1216_COGNOMEN_HOUSES; v1216 harness 2a-2d): COGNOMEN for the Great Game houses (board battles -> `cognomen.creditField(lord, ...)`), and the style where a house is named
      (Honour page, audience, gate cards). 12.15 already shows it on the holdings page (V1215_COGNOMEN_SHOWN).
- [x] 2 MEASURED (V1216_FOOTPRINT_TURN, exp 2): attacking 3 companies holds (ogres 96/100) but DEFENDING a shorter line at host scale cannot (attacker wins vs ogres 0->29, bugbears 21->63): the narrower slot shortens the line and it is overlapped. FOOTPRINT_DEPLOY stays OFF; ASK DOUGLAS realism vs parity. THE FOOTPRINT, mechanical half (flank/frontage compensation so `FOOTPRINT_DEPLOY = true` holds the odds within 5 points;
      measured 12.13: ogres 24/24 -> 18/24).
- [x] 3 DONE (V1216_RENOWN, renown.js + graft; v1216 harness gate 4 on the real noticeClearance): V1213_SOON_RENOWN (hooks into `game.noticeClearance`).
- [x] 4b DONE (V1216_COMPOSITE; v1216 gate 5; fort harnesses unchanged): wire `fortcomposite`. [ ] 4a the 3D mounts off the 80 panes (12.17).
- [x] 5c DONE civil consequences (V1216_CIVIL_CONSEQUENCES; gate 6). [>] MASS, BEAST_FORT -> 12.17.
- [ ] SHIP 12.16 (copy `_out/v1215/ship_v1215_prep.py`; full battery; reds vs the known six; linecount; zips; electron; check_portable; seal)

- [x] 0 DONE (V1216_SEED_V1191; 3/3 seeded runs OK): seed `tools/v1191_harness.mjs` (it boots `g.newRun(MOUNTS[0])` unseeded -> `runSeed = Date.now() % 1e6`; gate 11a's 24-stride
      ride is world-random and failed once in the 12.15 battery, then passed twice alone). Pass `{ seed: <fixed> }` so it is a real gate.

## Known reds carried (pre-existing; proven red on 12.11's own code in 12.12)
fortress 1i · siege 4+5 · v1203 (VERSION pinned to 12.06) · v1206 (12.06 statures) · v1184 + v1194 (the Steam vdf names v12.06).

## Where I am
- 2026-11-13: opened at the 12.15 seal.
- 2026-11-13 (fresh 5 h budget): items 0, 1, 2 (measured; Douglas: parity), 3, 4b, 5c done; v1216 harness OK 9; shipping; bookmark -> CLAUDE_1217_MIDPOINT.md.
