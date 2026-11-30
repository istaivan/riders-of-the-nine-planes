# Gemini 4 Neon / Claude Opus 5.5 — v12.51 Midpoint & Handoff

Date: 2026-11-28. Ships **v12.51** cleanly from v12.50 to resolve Steam Build Review BuildID `26804626`'s External-Service / AI-Content-Survey objection without altering any gameplay, art, audio, or UI.

## What Shipped in v12.51
1. **`V1251_LOCAL_PYTHON_RUNTIME`** (`live/polyitch/pkg-python/pyodide_loader.js`, `main.py`, `webpy/main.py`, `live/src/library.js`, `live/src/devnotes.js`):
   - Eliminated the sole runtime external CDN import (`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs`) with a 100% local, zero-network offline Python-subset runtime reading bundled `./main.py` directly, synced across all 37 `CONCEPTS` + `RECALL` + `shelf_count()`.
2. **`V1251_OFFLINE_LOCKDOWN`** (`desktop/main.js`, `live/index.html`, `package.json`, `tools/valve_check.py`, `steam/CONTENT_SURVEY.md`, `steam/BUILD_REVIEW_READINESS.md`):
   - Silenced Chromium background networking, installed dual-session `webRequest.onBeforeRequest` cancelling `http/https/ws/wss/ftp`, enforced strict offline CSP (HTTP header + `<meta>`), added targeted privacy-only permission blocking (preserving `fullscreen`/`clipboard`/`gamepad`), excluded non-runtime jam/Rosebud/dev/tools files from `app.asar`, verified 0 remote web fonts across 323 runtime files, and preserved `V1193_UNDER_STEAM` scoping.
3. **Playbook Doctrine Propagated:** Updated `CONFORMING_TO_VALVE_PLAYBOOK.md`, `ELECTRON_DESKTOP_PLAYBOOK.md`, `POLYGLOT_ITCH_PLAYBOOK.md`, `STEAM_PROFESSIONALISM_UPSCALE_PLAYBOOK.md`, and `ELECTRON_CAPSTONE_FROM_JS_PLAYBOOK.md` across all synced landing pads.

## Verification
- `tools/v1251_harness.mjs`: 14 ok / 0 failed (323 runtime files scanned, 0 forbidden external refs).
- `tools/valve_check.py`: OK.
- Muted Electron `PROBE`: `offlineLockdown: true`, `pythonOffline: true`, `pythonSelfCheck: []`, `blockedNetCount: 0`, `blockedNet: []`.
- Full battery `_out/battery-v1251/SUMMARY` + `_out/verify_asar_v1251.py` + `tools/ship.sh 12.51` + `promo/v12.51/` playthrough video & store art suite + SteamPipe upload via `steamcmd` (archived in `_out/ship-v12_51/steam_upload/`).

## Next Natural Priorities (for v12.52+)
- Address Steam Build Review's separate **Full Controller Support** store-page item (either remove the store tag in Steamworks Partner Site per Valve's suggestion, or complete a physical-pad verification pass covering every menu/quit verb). **Resolved 2026-11-28: Douglas dropped the Full Controller Support declaration on the Partner Site, so the reviewers no longer test for it; a later pad pass is optional.**
- Resume v12.50+ gameplay / visual roadmap items (`docs/DEFERRAL_LEDGER.md` & `docs/AURA_FORMS_TODO_v1243.md`).
