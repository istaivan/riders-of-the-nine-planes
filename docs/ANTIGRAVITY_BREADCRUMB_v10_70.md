# ANTIGRAVITY BREADCRUMB — v10.70
**Date:** 2026-10-15  
**Version:** 10.70.0  
**Context:** Pairing pass on orphaned gems & polyitch / polyasset brag sweeps.  

---

## 1. Summary of Deliverables

### A. Genuine Orphaned Gems Reconnected
1. **Grain Testimony & Register Credibility (`testimony.gr` -> `polyglot.js` -> `screens.js` / `rivals.js`):**
   - Resolves **WP7** in `docs/DEFERRAL_LEDGER.md` ("Grain credibility page").
   - Added `testimonyCredibility(kind, arg)` and `grainAwake(name)` bridge in `live/src/polyglot.js` connecting to `testimony.wasm`'s `abiCredibility` with full JS twin fallback (Clerk: 10, Stranger: 6, Retainer: 5, Companion: 3, The Accused: 2, NoOne: 0).
   - Added in-game briefing plate `THE REGISTER` to `screens.js` `REF_PLATES` (accessible via `?` in-saddle), detailing the Register's 5 rules of testimony and credibility weighting.
   - Wired `CHRONICLE.witnessCredibility` into `live/src/rivals.js` and verified with `rivalsSelfCheck()`.

2. **C++ Town Ordinance Enforcement (`ordForbids`, `ordForbidden`, `ordCharterCount`, `ordBanBits`, `ordCheckAll`):**
   - Replaced raw bitmasking in `live/src/game.js` `postedLaw(charter)` with `PG.ordForbids(charter, b)` and `PG.ordForbidden(charter)`.
   - Wired `PG.ordForbids(charter, 1 /* Ban::Charge */)` into street movement speed checks so open country permits speed while chartered towns enforce peace ordinances with escalating watch responses and fines.
   - Connected `PG.ordCheckAll()`, `PG.distCheckAll()`, `PG.ordCharterCount()`, `PG.ordBanBits()` into `live/src/town.js` `selfCheck()`.

3. **C++ District Ward Access (`distReachable`, `distCheckAll`, `distCheckCount`):**
   - Replaced indirect `PG.distMayEnter(w, standing, 0)` in `live/src/game.js` (line 14380) with native `PG.distReachable(w, standing)`.
   - Tested ward thresholds and monotonic reachability across all district wards.

4. **Go Marshal & Parcel Ceremony Lines (`marshalLines`, `parcelWritLines`):**
   - Reconnected `marshalLines(aimIdx)` into duel aim evaluation in `live/src/game.js`.
   - Reconnected `parcelWritLines(kind)` into surveyor parcel ceremonies in `live/src/game.js`.

5. **Polyglot Bridge Audit:**
   - `tools/graft_audit.mjs` verifies **all 172 polyglot bridge entries are called from the client** (0 uncalled, down from 11).

---

## 2. Polyitch & Polyasset Brag Sessions
- **Polyitch Brag Gate:**
  - Ran `polyitch brag --path .`.
  - All 12 languages earned: AssemblyScript (39 citations), C (38), C# (58), C++ (29), D (48), Go (44), Grain (34), Malbolge (243), Odin (27), Python (46), Rust (19), Zig (48).
  - Exit code 0.
- **Polyasset Budget & Inventory:**
  - Ran `polyasset budget --write` and `polyasset inventory --write`.
  - Updated `<!-- POLYBUDGET:START -->` and `<!-- POLYASSET:START -->` in `ROADMAP.md`.
  - Headroom: 474/1000 files, 240.1 MB/500 MB (huge comfortable margin).

---

## 3. Battery Results
- Battery suite: **56/56 ok / 0 not** (`_out/battery-v1070/SUMMARY`).
- All 114 module self-checks passed cleanly.

---

## 4. Shipped Artifacts (v10.70)
- `rider-of-the-nine-planes-v10_70-itch.zip`: 240.1 MB, 474 files (itch cap: <= 1000 files, <= 500 MB).
- `rider-of-the-nine-planes-v10_70_FULL.zip`: 265.8 MB, 990 files.
- `rider-of-the-nine-planes-v10_70_ARCHIVE_FULL.zip`: 1020.9 MB, 3443 files.
- `rider-of-the-nine-planes-v10_70-win-unpacked.zip`: 625.9 MB, 178 files (Steam depot).
- `riders-of-the-nine-planes-v10_70-win64.exe`: 530.6 MB.
- `dist-desktop/RidersOfTheNinePlanes-v10.70.0-win64.exe`: 530.6 MB.
- Asar verification: 8/8 checks passed.
- Runtime probe: `"version":"10.70.0"`.
