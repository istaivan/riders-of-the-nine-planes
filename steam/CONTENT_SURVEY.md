# Content survey answers — Riders of the Nine Planes

Use these on Steamworks Content Survey / IARC. Not legal advice.

- Violence: cartoon / fantasy combat against creatures and rival riders. No photorealistic gore, no dismemberment, no real-world military.
- Language: mild. Guild and court voice. No slurs.
- Nudity / sexual content: none.
- Substances: none (in-fiction draughts/phials are healing items, not drugs).
- Gambling: none.
- User-generated content: none.
- Online: none. No accounts, no chat, no ads.
- Purchases: none in-game. Steam store price only. Soundtrack is a separate associated soundtrack app, not an in-game purchase.

Generative AI (Steamworks Content Survey, Jan 2026 wording):

- Pre-generated: **yes, visual.** Some in-game stills, mount portraits, and
  store capsules were produced with an image generator during development
  and then edited. Music is original (Douglas P. Stoothoff). No generated
  voice. Code is authored; any editor assist is a dev tool, not
  player-facing content (Valve, 2026-01-17: efficiency tools are not
  the focus of this section).
- Live-generated: **no.** The game does not call a generator at runtime
  and does not connect to an AI service during play.
- Store-page disclosure text (paste when the AppID exists):
  "Some visual assets (stills, key art) were generated with an
  image model during development and then edited. The game does not
  generate content during play."
- Do **not** put that paragraph on splash. Survey + Steamworks store
  field only. (`SPLASH_AND_CREDITS_PLAYBOOK`)

Age ratings: complete IARC in Steamworks. Germany has a **mandatory**
age-rating path (`doc/gettingstarted/contentsurvey/germany`); Indonesia
has its own (`…/indonesia`). Do not print a guessed PEGI/ESRB string
on a capsule.

Expected: general audience / cartoon fantasy combat. Confirm with the
questionnaire; do not guess a rating onto the capsule.

## Build Review Resolution — External Connection / AI Survey (v12.51, V1251_OFFLINE_LOCKDOWN)

BuildID 26804626 was flagged for an apparent external connection conflicting with
"External Service = No" in the AI Content Survey. Forensic inspection of that
build identified **one live runtime CDN loader**: `live/polyitch/pkg-python/pyodide_loader.js`
imported the Pyodide Python WebAssembly runtime from `https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`
at startup solely to read 37 static in-game Library glossary entries (`main.py`).
It was **never** a generative AI service.

Fixed permanently in **v12.51**:
1. Replaced the Pyodide CDN loader with a 100% local, zero-network offline Python
   runtime reading bundled `main.py` directly (zero `cdn.jsdelivr.net` URLs).
2. Hardened the Electron/Chromium desktop shell (`desktop/main.js`) with
   background-networking disable switches, a `session.webRequest.onBeforeRequest`
   firewall cancelling all `http://`, `https://`, `ws://`, `wss://`, and `ftp://`
   requests, targeted permission blocking (preserving fullscreen/gamepad/clipboard),
   and strict offline `Content-Security-Policy` headers + `<meta>` tag (blocking
   remote scripts, fonts, styles, and fetches).
3. Preserved `V1193_UNDER_STEAM` (hiding the five outbound music-store buttons under
   Steam while leaving itch.io and standalone portable `.exe` unchanged).
4. Verified zero remote web fonts (system stacks + local bitmap/vector font
   renderers) and excluded non-runtime jam/dev docs and build scripts from `app.asar`.
5. Automated Electron probe + `tools/v1251_harness.mjs` + `tools/valve_check.py`
   prove **0 outbound external network connections** at runtime.

Survey truth remains unchanged: **Pre-generated AI visual assets = Yes** (static
stills/portraits generated during development and bundled offline); **Live-generated
AI / External AI Service = No** (100% offline single-player build).
