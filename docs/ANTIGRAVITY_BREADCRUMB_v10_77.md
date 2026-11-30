# BREADCRUMB — v10.77 (2026-10-15) — Itch.io Web Boot Resilience, Inline Factor Bundling & Asset 404 Guards

## Overview
Shipped **v10.77**. Resolved the showstopper boot bug on itch.io where `src/factor.js` returned an HTTP 502 Bad Gateway during initial ES module loading, which crashed module evaluation and produced a completely black screen on the title screen after the boot progress bar timed out while the title background music was playing. Also resolved secondary console errors in `steamextra.js` (cross-origin iframe access & spurious `steam-extra/manifest.json` 404) and `flipbook.js` (ArrayBuffer slice & missing loose `.fbk` 404). Executed all release rituals (`polyasset budget --write`, `polyasset inventory --write`, `polyitch brag`, full 56-suite green battery, and `tools/ship.sh 10.77`).

---

## 1. Showstopper Diagnosis & Fix: Itch.io 502 Bad Gateway on `src/factor.js`
- **Root Cause**:
  - `html-classic.itch.zone` runs behind reverse proxies fronting itch storage clusters.
  - When `main.js` booted, it statically imported `game.js`, which had **154 static ES module imports**.
  - The browser fired ~154 parallel HTTP requests at once during the first seconds of loading.
  - Itch's proxy timed out or dropped one concurrent connection (`src/factor.js`), returning an HTTP 502 Bad Gateway.
  - In standard ECMAScript module resolution, a failure in any static import halts the entire module graph evaluation before `main.js` executes.
  - `#boot-overlay` auto-hid after its 12-second timeout, leaving an unrendered (black) `#game-canvas`. Meanwhile, `<script defer src="MusicManager.js">` booted independently and played title background music over the black screen.
- **Architectural Solution (Zero Boot Requests for `factor.js`)**:
  - In `live/src/storesplate.js`:
    - Defined `PRICE_PER_TEN`, `RESERVE_FLOOR`, `RESERVE_SEASONS`, `SOLD`, `reserveOf`, `factorSale`, `saleLine`, and `factorSelfCheck` directly.
    - Exported named functions as well as the namespace object `FACTOR`.
  - In `live/src/game.js`:
    - Replaced the top-level static `import * as FACTOR from './factor.js'` with `const FACTOR = STORESPLATE.FACTOR` (since `STORESPLATE` was already imported at line 327).
  - In `live/src/factor.js`:
    - Cleanly re-exports all factor exports from `storesplate.js` for 100% backward compatibility with test runners (`tools/economy_harness.mjs`, `tools/selfcheck.mjs`).
  - **Result**: `main.js`, `game.js`, and `storesplate.js` make **zero** HTTP requests for `src/factor.js` during initial boot. Itch's reverse proxy cannot return a 502 for `factor.js` on boot.

---

## 2. Guarding `steamextra.js` & `MusicManager.js`
- **Root Cause of Line 12 & `steam-extra/manifest.json` 404**:
  - In sandboxed cross-origin iframes on itch.io, evaluating `window.location.protocol` or `window.location.hostname` without guards can trigger cross-origin `DOMException` / `SecurityError` warnings.
  - Furthermore, `heavyTierLikely()` previously checked for `localhost` without verifying if running the lean itch web tier, causing `fetch('steam-extra/manifest.json')` to 404 on web platforms where `steam-extra` is omitted.
- **Fix**:
  - Wrapped `heavyTierLikely()` in `try / catch` in both `live/src/steamextra.js` and `live/MusicManager.js`.
  - Explicitly returned `false` if `hostname` contains `itch.zone`, `itch.io`, or `hwcdn.net`, guaranteeing that web players never attempt to fetch the omitted `steam-extra/manifest.json`.

---

## 3. Robust Buffer Handling & 404 Elimination in `flipbook.js`
- **Root Cause of Line 81 & `fx-lattice-crossing.fbk` 404**:
  - When `bytes = vault.bytesOf(shortName)` returned null (e.g. before the Atelier Vault opened or if a network hiccup delayed `gen.pax`), `flipbook.js` fell back to `fetch(def.file)`.
  - Because the Atelier Vault holds all `.fbk` files, the itch packager (`tools/package_zips.py`) deliberately omitted loose `.fbk` files to respect itch's 1000-file cap.
  - `fetch('assets/gen/fx-lattice-crossing.fbk')` was guaranteed to return an HTTP 404.
  - Additionally, `bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)` could throw if the buffer was shared or offset.
- **Fix**:
  - Extracted bytes safely into a clean ArrayBuffer copy (`new Uint8Array(bytes.byteLength); copy.set(bytes);`).
  - If the asset is vaulted or the game is running on itch web, avoided fetching the missing loose `.fbk` file, cleanly resolving `null` and allowing the engine to fall back to the guaranteed PNG twin or ASCII burst without browser console errors.

---

## 4. Release Rituals & Battery
- **`polyitch brag`**:
  - All 13 languages earned citations across 50,222 extra language lines (`D:/DPS Polyglot UE5 Tool/polyitch`).
- **`polyasset budget --write` & `polyasset inventory --write`**:
  - 499 / 1000 files (501 headroom left).
  - 259.3 MB / 500.0 MB (240.7 MB headroom left).
  - Updated `<!-- POLYBUDGET:START -->` and `<!-- POLYASSET:START -->` in `ROADMAP.md`.
- **Full Test Battery**:
  - `tools/battery.sh _out/battery-v1077`: **56 ok / 0 not** clean green run.
- **Asar Verification**:
  - `_out/verify_asar_v1077.py`: Passed all checks for v10.77 markers.

---

## 5. Shipped Release Receipt (`tools/ship.sh 10.77`)
```
4c1ae7b4e9dbe48efd7eb48a516d361cdf76dfcad1bfccc517f3d0c59c3a4b86  rider-of-the-nine-planes-v10_77-itch.zip  (240.1 MB)  474 files
41a4dd73c17acd90f8d9b8c5c2653d9b0fec09362d47945113b48bd2d05a3693  rider-of-the-nine-planes-v10_77-win-unpacked.zip  (625.9 MB)  178 files
8cbb3cfe7c57998d91c285abaf70a0d46086e9531fc9238163c5153bb0bdaf88  rider-of-the-nine-planes-v10_77_ARCHIVE_FULL.zip  (1021.0 MB)  3446 files
04a28edbd04e59c9905f95b617e0d92d61588a1c2103c1b192239f1cfc3134a9  rider-of-the-nine-planes-v10_77_FULL.zip  (265.9 MB)  993 files
4eac07f6a853be14177ebfd7c50b05635e7bca40e242fb6180bb21c2a879679d  riders-of-the-nine-planes-v10_77-win64.exe  (530.7 MB)
4eac07f6a853be14177ebfd7c50b05635e7bca40e242fb6180bb21c2a879679d  dist-desktop/RidersOfTheNinePlanes-v10.77.0-win64.exe  (530.7 MB)
```
Nothing uploaded; Douglas uploads.
