# PLAYTHROUGH VIDEO HARNESS PLAYBOOK — Skilled Human-Grade 5-Minute Playthroughs & Cross-Game Retro Utility (All DPS Phaser Games)

**v1.4 · 2026-11-23 · Established on *Someone Has Inevitably Forgotten Tuesday* (S.H.I.F.T.) v0.75–v0.83 and recursively upgraded across 18 full production captures — *Glacier Aid Call* (v8.17), *Riders of the Nine Planes* (v12.50), *Return to Castle Hu-Nam* (v5.50), *Meaty Tesseract* (v3.20), *Flight of the Flightless* (v27.0.8), *The Vibe Shift* (v3.50), *Spiracle* (v6.30), *Warpweaver* (v1.18), *Clover Delve* (v4.20), *Wyrm Blaster* (v4.50), *Cask of Amontillado* (v5.00), *Faithful or Fickle* (v12.24), *Life of Rixlor* (v1.22.01), *March of the 72 Demons II* (v3.50), *Chiral Mirror* (v1.64), *Occult Penthouse* (v2.10), and *Archipelago Zero* (v2.80) — at Douglas P. Stoothoff's direction.**

© 2026 Douglas P. Stoothoff · **Philosophy: additive only, honest live input, master-player quality.**

**Landing pads — keep in sync:**
- `D:\Dps phaser projects\PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`
- `D:\Dps phaser projects\_playbook_shelf\2026-10-01\PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`
- `D:\DPS Unreal Engine Projects\PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`
- `D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`
- Game copies: `<game>/_playbooks/PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`

Related:
- `PROMO_PLAYBOOK.md` — harness-run screenshots, phase logs, visual inspection, and keep-forever `/promo/v<V>/` packs.
- `PLATFORM_PRESENTATION_PLAYBOOK.md` — Y8 / itch.io / Game Jolt sizes, `< 50 MB` bitrate budget, audio mix, NP rules.
- `Y8_COMPLIANCE_PLAYBOOK.md` — no external URLs on the glass, gameplay-first first 20 seconds, MP4 H.264 High L4.0 `< 50 MB`.
- `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` — `gentle.py` RAM envelope, midstride RAM release reporting, red `PRIOR-DISPLAY` pre-notes.

---

## 1. The Quality Floor (Mandatory for ALL DPS Phaser Games Going Forward)

**Every playthrough video placed in any DPS Phaser game's `promo/` folder MUST meet or exceed the quality floor established on S.H.I.F.T. v0.75 take 2 (2026-11-22):**

1. **Substantive Full-Tour Runtime (~5 Minutes / 300 s default, unless a specific jam strictly caps shorter):**
   - Budget video + audio bitrate so **both** the required `1280x720` (16:9) MP4 and optional `960x720` (4:3) MP4 land safely under Y8's **50 MB ceiling** (`audioKbps = 128`, `targetKbps = floor(0.84 * 50_000_000 * 8 / seconds / 1000) - audioKbps`, e.g., ~992k video + 128k AAC ≈ 41–44 MB at 300.0 s, H.264 High L4.0, `-movflags +faststart`).
   - Gameplay MUST begin within the opening seconds so Y8's 20-second hover preview shows vibrant, skillful live action immediately.
2. **Rich Variety of Scenes — *Riders of the Nine Planes* Seminal Waypoint-Progression Model (Enshrined):**
   - Never linger on one corridor, one arena, or repetitive level-1 grind. Modeled directly on **Riders of the Nine Planes (`tools/steam_trailer.mjs`)**, split every 5-minute playthrough video across curated **partway-through progression waypoints** spanning the whole arc of the game: early opening play -> mid-game systems/hubs/dispatches/towns -> alternate biomes/eras/planes/modes -> high-stakes escalation (combat, sieges, specialist challenges, bosses) -> late-game power & climax/coronation/victory -> concise readable splash explanations & high-score hall.
3. **Zero Dumb Repetitive Moves — Purposeful, Winning Human Play (Enshrined):**
   - Think deeply about **how a real human player plays each game purposefully in order to WIN**, using the **entire `ROADMAP.md` discussion, handoffs, and historical breadcrumbs** as the Primary Source and the **actual in-game splash screen explanations** (`HOW TO PLAY`, `COMMAND REFERENCE`, `TUTORIALS`, `SPLASH_DECK` in `screens.js`/`ui.js`) as the **enjoined Secondary Authoritative Source**.
   - **STRICTLY FORBIDDEN:**
     - Jumping pointlessly up and down in front of ladders, vines, walls, switches, doors, or ledges (`ladderJumps === 0` mandatory!).
     - Brainless "hold right and tap jump every N frames" autopilot.
     - Spamming projectiles/attacks/specials into thin air when out of range or while a boss is invulnerable.
     - Spawning/warping into solid terrain (causing frantic stuck-jump oscillation).
     - Walking aimlessly past switches, NPCs, doors, or collectibles the scene was chosen to showcase.
4. **Bottom Music Display System MUST Stay Visible & Synced Like Normal (Enshrined):**
   - NEVER crop out, hide, or omit the game's bottom music display system (`#music-hud` / `#music-mini` / `#music-toast` / `#track-title`) during gameplay video capture! Always capture the full browser viewport (`Page.captureScreenshot`), verify `verifyMusicHudVisible()`, and keep `MusicManager` UI actively synced to the real Douglas P. Stoothoff track playing in the audio mix so viewers indirectly pick up track names, release numerals, and albums.
5. **Tested Game Version Enshrined in Every Video Filespec:**
   - Every gameplay video filename MUST explicitly include the tested version (`v<VERSION>`):
     - `<Slug>_Gameplay v<VERSION>[ take N] - Y8 Itch GameJolt 1280 x 720.mp4`
     - `<Slug>_Gameplay v<VERSION>[ take N] - Y8 960 x 720.mp4`
   - Enforced automatically by `videoFilespec()` and `auditVideo()` (`filename_has_version`) + `auditPromoPack()`.
6. **Genuine In-Game Understanding & Objective Solving:**
   - Drive the game strictly through real player input paths (`Input.hold` / `Input.press`, keyboard/DOM/gamepad events — NO god-mode rainbow tell, NO faked kills or state-injected victories).
   - Actually **solve** puzzles, sideworks, switches, environmental gimmicks, and bosses live on camera (e.g., center-rung ladder climbing with clean top-ledge dismount, ballistic arc aiming before throwing, matching plane/color/timing puzzles, fighting bosses during real vulnerability windows until defeated, entering unlocked exits).
5. **Cross-Version Seeded Path & Screenshot Diversity (Never Record the Same Spots Twice!):**
   - Videos and promo screenshots across game versions MUST NOT look like clones of the prior version's take!
   - Every recording run generates a **fresh random `TAKE_SEED`** (reproducible via `TAKE_SEED=<N>` if ever needed, never hardcoded by default) and, whenever the game has procedural generation, injects a fresh **`runSeed`** into the game itself so terrain, enemy rosters, loot/sprouts, puzzle variants, and visual pacing genuinely differ between versions.
   - Maintain an append-only **`<game>/promo/PLAYTHROUGH_HISTORY.json`** recording prior takes' `(takeSeed, runSeed, stages, bosses, forms, hubWing, screenshotKeys)` so each new take actively rotates unseen bosses, alternate worlds/weeks/branches, alternate hub sections, alternate forms/loadouts, shuffled mid-act pacing (no back-to-back bosses), and jittered still-frame timestamps.
6. **`DRY=1` Telemetry Verification Gate BEFORE Recording:**
   - Every playthrough recorder MUST provide a fast headless `DRY=1` mode (full logic ticks, zero screenshots/ffmpeg, completes in seconds) that outputs per-window solver telemetry (`solver-log.json`) and **exits non-zero** if:
     - `ladderJumps > 0` (any pointless jump near a ladder),
     - excessive jump count / stuck-loop detected in any window,
     - required puzzle/sidework/boss/progression objectives were not genuinely solved.
7. **Combined Y8 + Game Jolt + itch.io Store Art Suite (Catty Spec — 100% Local, `ytcmd` Strictly Optional):**
   - Alongside the 5-minute 16:9 (`1280×720`) & 4:3 (`960×720`) `< 50 MB` playthrough videos, every run garners the full combined platform screenshot array into `<game>/promo/v<V>/` (modeled directly on *It's Time To Get Catty!* / `PLATFORM_PRESENTATION_PLAYBOOK.md`, enforced by `dps-playthrough storeart` & `verify-pack`):
     - **itch.io:** `ItchSize 630 x 500` cover (`≤ 3 MB`), `Itch 960 x 300` banner, `Itch 640 x 360` embed.
     - **Game Jolt:** `GameJolt 1280 x 720` thumbnail (`≤ 2 MB`), `GameJolt 2000 x 500` central-framed 4:1 header (`≤ 5 MB`).
     - **Y8 9 Promo Slots (all gameplay, 9 distinct moments):** 3× `1920 x 1080` landscape (`≤ 5 MB`), 3× `1080 x 1920` center-cropped portrait (`≤ 5 MB`), 3× `760 x 570` game card (`≤ 2 MB`).
     - **Y8 6 Gameplay Pairs (all gameplay):** 6× `1280 x 720` widescreen (`≤ 5 MB`) + 6× `760 x 570` standard (`≤ 2 MB`).
     - **itch.io + Game Jolt Misc (`≥ 10`, numbered `Misc01..NN`):** `1280 x 720` (plus optional `1280 x 960` for 4:3 command reference sheets) covering Title, splash/concept cards, Command Reference, and distinct gameplay moments.
   - Any YouTube CLI uploader (`ytcmd`) is strictly optional and never required for local video + store art generation.
8. **Visual Proof Before Declaring Victory:**
   - Generate a contact sheet (`contact_sheet.jpg`) AND inspect the contact sheet plus key mid-action video frames (e.g., mid-ladder climb, mid-puzzle solve, mid-boss defeat) with the image viewer (`read_file`) before shipping. Never claim a video is good from file size or exit code alone.

---

## 2. Vision & Blueprint — Cross-Game Retro-Playthrough Video Utility (`D:\DPS Playthrough Utility`)

*(Pre-work & doctrine lodged 2026-11-22 at `D:\DPS Playthrough Utility\` parallel to `D:\polyitch` and `D:\DPS Polyasset UE5 Tool` per Douglas's direction so multiple existing and future DPS Phaser games can be serviced retrospectively and consistently.)*

### Four-Phase Utility Architecture

```text
Phase 0: Document & Breadcrumb Recon  (fast context understanding)
   │   Reads saved promo/PLAYTHROUGH_RECIPE.json first, then ROADMAP.md,
   │   HANDOFF*.md, AGENTS.md, CHECKLIST.md, docs/*, README.md, and
   │   Making-Of notebooks to understand making-of concerns, controls,
   │   setpieces, progression spine, and known gotchas.
   ▼
Phase 1: Existing Harness Harvesting  (save effort — reuse what works!)
   │   Scans tools/ (smoke.mjs, systems.mjs, battery.sh, *_harness.mjs,
   │   verify*.mjs, record_take.mjs) to reuse existing boot URLs, probe
   │   flags, window globals, fixed-step hooks, input wrappers, and
   │   proven progression/mechanic assertions.
   ▼
Phase 2: Genre-Aware Solver Composition + DRY=1 Gate
   │   Selects reusable skilled-player pilot primitives (ladder climber,
   │   ballistic aimer, vertical ledge pathfinder, shmup lead-targeter,
   │   puzzle state solver, dialogue/menu reader, anti-repetition guard),
   │   stages scenes safely (surface-scanning placement), and iterates in
   │   DRY=1 until telemetry proves 0 ladderJumps, 0 stuck loops, and
   │   genuine objective completions across a rich variety of scenes.
   ▼
Phase 3: Capture, Audio/SFX Reconstruction, Budgeted Encode & Persistence
       Runs under gentle.py (--release, relaying every GENTLE-RELEASE RAM
       line + PRIOR-DISPLAY red pre-note), captures native 16:9 frames,
       reconstructs bundled music (-16 LUFS) + offline SFX bus, encodes
       < 50 MB 16:9 + 4:3 MP4s (keep-forever take N), verifies ffprobe +
       contact sheet + action stills, and persists the game's reusable
       method & learnings back into that game's repo!
```

### Phase 0 — Hastening Analysis from Roadmaps, Handoffs & Breadcrumbs

Before parsing thousands of lines of gameplay JS, the utility MUST read the game's own authored documentation in priority order:

1. **`promo/PLAYTHROUGH_RECIPE.json` & `promo/PLAYTHROUGH_LEARNINGS.md`** (if a prior video was made — instant warm-start! Skip already-solved discovery).
2. **`ROADMAP.md`, `HANDOFF*.md`, `BREADCRUMB*.md`, `AGENTS.md`, `CHECKLIST.md`, `README.md`, `docs/*.md`** *(PRIMARY SOURCE)* — read the full roadmap discussion, handoffs, and historical breadcrumbs to understand how a real human plays purposefully to WIN, plus `Standing rules` (**Keys never drift**) and **"What was wrong before it"** fossils.
3. **Actual In-Game Splash Screen Explanations (`screens.js`, `ui.js`, `splash*.js`, `attract*`, `howto*`)** *(ENSHRINED SECONDARY AUTHORITATIVE SOURCE)* — automatically scanned by `lib/analyze.mjs` (`harvestSplashExplanations()`): `HOW TO PLAY`, `COMMAND REFERENCE`, `TUTORIALS`, `SPLASH_DECK`, and in-game tip cards directly document controls, scoring multipliers, hazards, and winning rules.
4. **In-game data tables & music manifests** (`MusicManager.js`, `world.js`, `data.js`) — lists every biome, mount, stage, era, boss, and Douglas P. Stoothoff soundtrack track directly from source.

### Phase 1 — Reusing Existing Harness Testing First

Never rewrite boot/stepping/input plumbing that the game's own test suite already built! Scan `tools/` (and `tests/`, `scripts/`) for:

| Existing Artifact | What the Utility Reuses |
|---|---|
| `tools/smoke.mjs` / `tools/probe.mjs` | Local server helper (`serve.mjs`), `?probe=1` / `?promo=1` flags, readiness predicate (`window.<GAME>.ready`), headless Chrome flags |
| `tools/systems.mjs` / `tools/*_harness.mjs` | Scene jumping (`S.start(code)`), fixed-step ticking (`manualStep(n)`), real input injection (`S.hold`, `S.press`), and proven multi-step mechanic assertions |
| `tools/sfxbus.mjs` / music hooks | Offline SFX mixing (`setSfxListener` -> 48 kHz WAV bus) and `MusicManager.onPlay` soundtrack reconstruction |
| `tools/record_take.mjs` (if present) | Existing take-numbering keep-forever convention, store art crop templates, and prior `solver-log.json` baselines |

### Phase 2 — Reusable Skilled-Player Pilot Primitives (Cross-Game Library)

- **Safe Surface Staging (`placeOnGround(sc, col, minRow)`):** Never set `player.x` without scanning for a guaranteed standable tile with 2 open tiles above it (`minRow` respects overhanging platforms/switches!).
- **Zero-Jump Ladder Climber (`climbLadderTo(sc, col, targetBottomY, exitDir)`):** Clears carry/blocking state, walks center-rung with nearby jump triggers disabled, climbs past the one-way landing margin (`targetBottomY - 2`), and dismounts horizontally (`ladderJumps === 0`).
- **Tower / Wall Ladder Detector:** Before any wall-jump, checks adjacent tiles for climbable ladders/vines and climbs smoothly instead of bouncing; triggers authentic super-jumps / abilities on tall ladderless cliffs.
- **Exact Ballistic Trajectory Simulator (`willThrowHit` / `willShotHit`):** Simulates ACTUAL live projectile physics (verified in `DRY=1`) against target AABBs + solid tiles before firing.
- **Platform-Span-Aware Vertical Pathfinder (`findNextVerticalTarget`):** Computes the current walkable floor span `[spanL..spanR]` first, clears solid overhangs horizontally, jumps straight through one-way ledges.
- **Anti-Repetition & Cadence Guards:** Enforces projectile-in-flight checks and human cooldowns between throws/specials/switch bumps.
- **Lead-Targeting Pilot (Shmups / Action — from Catty v2.84):** Measures step-to-step target delta, finishes damaged craft first, sweeps power-ups purposefully, releases fire briefly for shared-cooldown secondary weapons.

---

## 3. Mandatory Per-Game Persistence — Save the Method & Learnings!

**Standing rule (Douglas, 2026-11-22):** Every game serviced by this harness or utility MUST persist **how the video was made AND every game-specific learning discovered** inside `<game>/promo/` so cutting a new video months or versions later reuses 100% of that knowledge:

1. **`<game>/promo/PLAYTHROUGH_RECIPE.json`** (machine-readable): hooks, reused harnesses, controls, measured physics calibration, scene pools, seeding hook (`runSeed`), and named edit presets (`full_5min_300s`, `jam_60s`, etc.).
2. **`<game>/promo/PLAYTHROUGH_LEARNINGS.md`** (stratigraphic human/LLM log): making-of summary, winning pilot tactics, and **"What Was Wrong Before It"** fossils caught during `DRY=1` and visual inspection.
3. **`<game>/promo/PLAYTHROUGH_HISTORY.json`** (append-only diversity ledger): records each take's `takeSeed`, `runSeed`, visited stages, bosses shown, forms/hubs/branches covered, and still timestamps so the NEXT version's take automatically chooses fresh paths and spots!
4. **Central Additive Out-Tickler Ledger (`D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_LEDGER.txt` + `PLAYTHROUGH_LEDGER.json`, via `lib/ledger.mjs`):** Automatically updated by the utility-flow (`appendHistory()` and `dps-playthrough record`, inspectable anytime via `dps-playthrough ledger`). Strictly additive / keep-forever: maintains an always-current **Master Summary Table** across every game & take ever recorded PLUS an append-only **Chronological Out-Tickler History Log** at the bottom so no video take, store art pack, music HUD verification, or visual-inspection note is ever lost!
5. **`SOON` Roadmap Concept — Back-Propagation into the Game's Own Live `ROADMAP.md`:** Express learnings from attempting to make the playthrough video per the Utility Analysis **back into** the target game's live `ROADMAP.md` as structured deferrals for later versions of that game (*"you were crawling all over the game anyway, and had the context, does it show glaring obsolete problems in the game now that AI in general is better plus from the differing viewpoint of the utility giving some robustness"*).

---

## 4. Verification Checklist (Before Any Promo Playthrough Video Is Accepted)

- [ ] **Phase 0 & 1 done:** Read `ROADMAP.md` / handoffs / breadcrumbs AND reused existing harnesses where present.
- [ ] **Scene variety & cross-version freshness:** Fresh `TAKE_SEED` + game `runSeed` (when procedural), diverged from `promo/PLAYTHROUGH_HISTORY.json` (fresh bosses/worlds/branches/stills), covering opening play, core verbs, hubs/menus/systems, sideworks/puzzles, distinct biomes/gimmicks, multiple bosses, climax, and concise readable attract/tutorial cards.
- [ ] **`DRY=1` gate passed:** `ladderJumps === 0`, zero stuck/repetitive jump loops, zero leaked game-over/pause overlays (`assertNoUnwantedOverlays`), and verified solver telemetry showing real objectives solved.
- [ ] **Heavy run hygiene & 5% `(X/20)` Milepost Streaming:** Captured and encoded inside `gentle.py run --preset test --release`, emitted red `PRIOR-DISPLAY` pre-note BEFORE waiting, relayed EVERY `GENTLE-RELEASE RAM before X -> after Y` line verbatim in chat, and used `createCaptureWatchdog({ totalFrames: TOTAL_SECS * FPS, mileposts: 20, statusFile: path.join(OUT_DIR, 'VIDEO_STATUS.txt') })` to stream **5% completion mileposts of the main playthrough video (`(1/20)`..`(20/20)`)** (mirroring *Riders of the Nine Planes*'s `(X/Y)` `SUMMARY` / `SHIP_STATUS.txt` display), followed by secondary `/promo` output milestones (`PROMO (1/4)..(4/4)`: 16:9+4:3 mux, 39-image store art, ffprobe/`PACK PASS` audit, Out-Tickler Ledger + visual review).
- [ ] **Anti-stall CDP, Zero-Edit ESM/IIFE Hooks & Capture Performance (`v0.19`):**
  - Built-in `Inspector.targetCrashed` + `proc.exit` + `ws.close` + `45s` CDP timeout + `30s` ffmpeg drain watchdog + per-frame `25s` stall abort + `--disable-gpu-vsync --disable-frame-rate-limit` + `optimizeForSpeed: true` in `lib/cdp.mjs`.
  - **Zero-Edit ESM Introspection:** For ES Module games without `window.game`, use `startStaticServer(LIVE, { rewrite })` to expose hooks in memory with ZERO edits to game files on disk.
  - **Pure-2D & Software-Canvas Speed:** Use `cpu2d: true` (`--disable-gpu`) for pure-2D `<canvas>` games (especially `putImageData` renderers) to avoid CPU->GPU texture stalls; pin native adaptive `perfLevel` under frozen `rafPump` clocks; strip headless-stalling CSS `mix-blend-mode` / `flicker` animations in memory during capture.
  - **Active-Scene Blocking Modal Guard:** Never rely solely on calling internal move methods to prove unobstructed gameplay — assert that NO typewriter narrative/dialogue card (`tCard`, `transmissionCard`, etc.) stays open on whichever scene is active (`window.__activeScene()`) in `DRY=1`, AND verify visually via `contact_sheet.jpg`!
  - **Action-First Title Frame (`titleAtSec`):** Pass `titleAtSec` (or `phaseMarks.title`) to `buildStoreArtSuite()` whenever the video opens directly into action and displays its Title Screen in a later waypoint so all 5 Y8 / itch.io / Game Jolt cover/header/banner slots pull the crisp, iconic Title Screen.
  - **Three.js / Phaser WebGL Memory Hygiene:** Avoid per-shot `THREE.PointLight` shader-cache leaks, `.dispose()` far chunks / clear prior Phaser `terrain` & timers before `buildWorld()`, guard `createNowPlayingText()` to destroy prior `nowPlayingContainer`, and use **Persistent-Pipe Chrome Recycling** every 3–4 waypoints on heavy 3D worlds.
- [ ] **`ffprobe` verified:** Exact target runtime (~300.0 s for full tour), H.264 High L4.0 `yuv420p`, AAC 48 kHz, `-movflags +faststart`, **both 16:9 (`1280x720`) and 4:3 (`960x720`) strictly `< 50 MB`**, keep-forever take numbering, and tested `v<VERSION>` enshrined in every MP4 filename.
- [ ] **Visual inspection passed:** Inspected `contact_sheet.jpg` AND mid-action frames via image viewer (`read_file`), confirming the bottom Music Display System is visible & synced.
- [ ] **Method, learnings & Out-Tickler Ledger saved:** Updated `<game>/promo/PLAYTHROUGH_RECIPE.json`, `<game>/promo/PLAYTHROUGH_LEARNINGS.md`, `<game>/promo/PLAYTHROUGH_HISTORY.json`, and confirmed the new entry landed in `D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_LEDGER.txt`.
- [ ] **Roadmap feedback filed (`v0.21`, Douglas's 2026-11-22 SOON):** Ran `dps-playthrough roadmap-feedback <game-dir> --write` after the take, and put its `> **SOON - PLAYTHROUGH FINDINGS vX.**` paragraph (graftkit games, through a graft) or its dated `## Deferred Improvements Surfaced by Playthrough Utility Analysis` block (`--apply`) into the game's `ROADMAP.md`. Findings are measured telemetry plus a static runtime scan; it never names a cause it did not see.
- [ ] **Browser launch trap (2026-11-28, Chrome 158):** `chrome.exe` now exits with code 0 straight away and hands the session to a detached browser that opens the DevTools port ~1 s later. Utility `v0.21` waits for the port and sweeps the profile on cleanup; a per-game recorder with its own launcher must do the same. A launcher's exit 0 is not "Chrome failed": check for the port a few seconds later before diagnosing policy, sandbox or `gentle.py`. This touches only the browser/itch promo tooling; an Electron desktop or Steam build ships its own Chromium.
