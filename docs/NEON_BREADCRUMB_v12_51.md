# Riders 12.51 breadcrumb: zero external connections, local offline Python substitute & Steam Build Review offline lockdown

2026-11-28 (Gemini 4 Neon / Claude Opus 5.5). Continues directly from v12.50 (`docs/NEON_BREADCRUMB_v12_50.md`) to permanently resolve Steam Build Review's External-Service / AI Content Survey objection on BuildID `26804626` while keeping **100% of Riders of the Nine Planes gameplay, visuals, audio, and UI identical**.

## 1. Root Cause Measured (BuildID 26804626)
- Steam Build Review objected: *"The app appears to connect to an external service to provide generative AI features. However, the 'External Service' section of the survey answer is set to 'No'."*
- Forensic audit of v12.50's tree and packaged `app.asar` isolated the exact triggers:
  1. **Live runtime CDN fetch on every launch:** `live/polyitch/pkg-python/pyodide_loader.js` ran `await import("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs")` and fetched ~20+ MB of Pyodide WASM/stdlib from `cdn.jsdelivr.net` solely to read 37 static Library glossary entries (`main.py`).
  2. **Unsilenced Chromium background networking:** `desktop/main.js` lacked Chromium background-networking disable switches, an outbound `webRequest.onBeforeRequest` firewall, and a strict offline `Content-Security-Policy`.
  3. **Non-runtime dev/jam/Rosebud files inside `app.asar`:** `live/JAM_COMPLIANCE.md` (`"majority AI-generated"`), `live/export-metadata.json` (`rosebudBuiltInSplash`), `live/AGENTS.md` (`storage.googleapis.com`), design docs, and 15 build-time art scripts (`live/tools/*.py`) rode inside `app.asar` despite never being read at runtime.
  4. **Fonts & external assets audit:** Confirmed **0 remote web fonts** (`@font-face` remote URLs, Google Fonts, CDN CSS/JS/assets = 0 across all 323 runtime files). Typography is 100% local (system monospace/symbol stacks + local canvas bitmap `live/src/pixfont.js` + local vector beam `live/src/vectorfont.js`).

## 2. Changes Shipped (`_out/graft_v1251_offline.py` + `_out/graft_v1251_stamp.py`)
- **`V1251_LOCAL_PYTHON_RUNTIME`:**
  - Replaced `live/polyitch/pkg-python/pyodide_loader.js` with a 100% local, zero-network offline Python-subset runtime reading bundled `./main.py` over `rnp://app`, exposing the full Pyodide-compatible contract (`globals.get`, `CONCEPTS`, `RECALL`, `concept_gloss`, `recall_line`, `shelf_count`, `runPython`, `runPythonAsync`, `selfCheck()`).
  - Synced all **37** `CONCEPTS` entries into both `live/polyitch/pkg-python/main.py` and `webpy/main.py` (closing an 8-entry drift that had been hidden when Pyodide failed offline), and guarded `live/src/library.js` against the missing-entry sentinel.
  - Clarified `live/src/devnotes.js` (`dev1`, `dev4`) that runtime is 100% offline with zero live AI / external connections.
- **`V1251_OFFLINE_LOCKDOWN` (without over-isolating legitimate game features):**
  - `desktop/main.js`: added Chromium background-networking disable switches (`disable-background-networking`, `disable-component-update`, `disable-client-side-phishing-detection`, `disable-domain-reliability`, `disable-sync`, `disable-default-apps`, `disable-breakpad`, `no-pings`, `metrics-recording-only`, `disable-features=...`), installed `installOfflineFirewall()` on both `session.defaultSession` and `persist:rnp` (`webRequest.onBeforeRequest` cancelling `http/https/ws/wss/ftp`), added targeted privacy-only permission blocking (`geolocation`, `notifications`, `media`, `mediaKeySystem`, `background-sync`, `push`, `openExternal` — explicitly preserving `fullscreen`, `pointerLock`, `clipboard`, and `gamepad`/`hid`), added `will-redirect` guard beside `will-navigate`, added `.py` MIME, served strict offline `Content-Security-Policy` on `.html` responses, and extended `PROBE` JSON to emit `offlineLockdown`, `pythonOffline`, `pythonSelfCheck`, `blockedNetCount`, and `blockedNet`. Kept `V1193_UNDER_STEAM` scoped to Steam launches so itch.io and standalone portable `.exe` remain untouched.
  - `live/index.html`: added matching strict offline `<meta http-equiv="Content-Security-Policy">` (`font-src 'self' data:`, `connect-src 'self' data: blob:`, `frame-src 'none'`, `object-src 'none'`, `form-action 'none'`).
  - `package.json`: excluded `!live/JAM_COMPLIANCE.md`, `!live/AGENTS.md`, `!live/export-metadata.json`, `!live/art_direction.md`, `!live/asset_rationale.md`, `!live/sound_direction.md`, and `!live/tools/**` from `app.asar` (all files preserved on disk and in `_FULL`/`_ARCHIVE_FULL` zips per KEEP-FOREVER).
  - `tools/valve_check.py`: added permanent automated assertions guarding `pyodide_loader.js`, `live/index.html` CSP, `desktop/main.js` switches/firewall/CSP, and `package.json` `app.asar` exclusions.
  - `steam/CONTENT_SURVEY.md` & `steam/BUILD_REVIEW_READINESS.md`: recorded BuildID `26804626` resolution and paste-ready response.

## 3. Playbooks Synced Across All Landing Pads
- `CONFORMING_TO_VALVE_PLAYBOOK.md` (3 copies): new §Zero External Connections & Offline Lockdown (6-layer standard + do-not-over-isolate doctrine).
- `ELECTRON_DESKTOP_PLAYBOOK.md` (3 copies): new §6 Offline Lockdown Without Over-Isolation.
- `POLYGLOT_ITCH_PLAYBOOK.md` (4 copies): new §Python backend on Steam: never leave unvendored Pyodide CDN live.
- `STEAM_PROFESSIONALISM_UPSCALE_PLAYBOOK.md` (2 copies) & `ELECTRON_CAPSTONE_FROM_JS_PLAYBOOK.md` (2 copies): cross-references.

## 4. Verification & Records
- Grafts: `_out/graft_v1251_offline.py`, `_out/graft_v1251_stamp.py`, `_out/graft_v1251_record.py`.
- Harness: `tools/v1251_harness.mjs` (14 checks, 0 failed; 323 runtime files scanned, 0 CDN / remote-font / AI-API refs).
- Tree check: `tools/valve_check.py` OK.
- Live muted Electron `PROBE`: `{"version":"12.51.0","origin":"rnp://app","game":"12.51","desk":true,"offlineLockdown":true,"pythonOffline":true,"pythonSelfCheck":[],"blockedNetCount":0,"blockedNet":[]}` (0 CSP violations, 0 renderer errors).
- Battery: `_out/battery-v1251/SUMMARY` (238 checks).
- Verifier: `_out/verify_asar_v1251.py`.
- Ship, Promo & SteamPipe upload receipts recorded upon completion in `ROADMAP.md`, `_out/ship-v12_51/`, and `promo/v12.51/`.

## 5. Ship, SteamPipe upload & promo receipt (2026-11-28, Claude Opus 5.5)
Gemini 4 Neon's weekly quota ran out with the battery at 234/238. Its detached finisher (`_out/run_v1251_detached_finish.ps1`) was written but never launched, so Claude picked up from there.
- Battery: `BATTERY DONE 238 ok / 0 not` (`_out/battery-v1251/SUMMARY`).
- Record: `_out/graft_v1251_record.py` applied (`ROADMAP.md`, `docs/WONDER_HANDOFF_LIVE.md`); `tools/linecount.py`; `tools/valve_check.py` OK.
- Ship: `tools/ship.sh 12.51` 9/9, SHIP DONE 01:01:22; sha256 receipt `_out/release-v12_51.sha256` (itch 354.4 MB, FULL 387.2 MB, ARCHIVE_FULL 1631.1 MB, win-unpacked 577.0 MB, win64 exe 491.8 MB).
- Packaged exe probe (`_out/ship-v12_51/probe.log`): version 12.51.0, offlineLockdown true, pythonOffline true, blockedNetCount 0, no failed modules.
- SteamPipe: BuildID `26991609`, manifest `6027292650088695354` (baseline `4475967702652639664`, 14 new chunks, 8.7 MB), through the house line (`C:\steamcmd\steamcmd.exe +login exedexesBuild +run_app_build ...\steam\app_build.vdf +quit`, cached login). Logs: `_out/ship-v12_51/steam_upload/`. 12.50's own upload logs (BuildID `26804626`) were still in `steam/output/` and were copied to `_out/ship-v12_50/steam_upload/` first, since steamcmd overwrites them.
- Promo: `promo/v12.51/` (two MP4s, 42 images, PACK PASS) after DPS Playthrough Utility v0.21: Chrome 158's `chrome.exe` exits 0 and hands off to a detached browser, which v0.20 took for a crash.
- Valve's three review items: China block (informational); Full Controller Support (Douglas dropped the declaration on the Partner Site); External Service vs the AI Content Survey (this build's offline lockdown).
- Left for Douglas: set BuildID 26991609 live at partner.steamgames.com/apps/builds/5538240 and paste the Build Review summary from `ROADMAP.md`'s v12.51 entry.
