# PLAYTHROUGH LEARNINGS — Riders of the Nine Planes

Governed by `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md` (v1.2) and powered by `D:\DPS Playthrough Utility` (`v0.15`).
This title is the **seminal waypoint-progression reference model** enshrined in `D:\DPS Playthrough Utility`.

## Making-Of & Recon Summary
- **Version:** `12.50` · **Genre:** `topdown_rpg` · **Engine:** Hybrid CP437 2D Canvas + Three.js 3D Depth & Total War Battlefield Layer
- **Primary Source:** `ROADMAP.md` (v12.24–v12.50: Steep Ground, Hill Vigour, Flying Mounts & True Bodies, Unit Hover Vector Beam-Font, Chasm Bridges & Sky Castles, v12.46–v12.47 Flying Dragons & 8-Heading Chirality & 47 Monster Bodies, v12.48 Plane Contours & Red Warden Toll-Posts, v12.49 Live Dawnbreach/Duskbreach 3D Portals & Plane-Physics Siege, v12.50 Caster Tactics Lock-On Reticles & THE BILL + Wager of Battle).
- **Secondary Authoritative Source (In-Game Splash Explanations):** `live/src/screens.js` (`SPLASH_DECK`, `TUTORIALS` 1–5, `STORY`, `COMMANDS`, `battle`, `troops`, `succession`, `retinue`, `planes`, `ordinance`).
- **Music System:** `live/MusicManager.js` (`window.RiderMusic`, 40 instrumental Douglas P. Stoothoff tracks, bottom `#music-hud` with bobbing 8th notes `♪`, track title, `#NNNN` catalogue serial, `[ROMAN]` release numeral, Greek remaster letter, and album).

## Winning Human-Grade Pilot Tactics (`lib/pilots/topdown_rpg.mjs`)
1. **Longest-Corridor Momentum Gallop:** `chooseAim()` + `nextDir()` prefer keeping current heading down open 3+ neighbor corridors so momentum builds cleanly to `momMax - 1` before unleashing `cast(1)`/`cast(2)` straight through aligned foes.
2. **15-Waypoint Progression Spine (5× More Extensive than Steamworks 62s Trailer):**
   Title -> Material Plane Cavalry -> Deep Plane Contours -> Retinue Skirmish + Unexpected Friend + Duskbreach -> Interplanar March -> Walled Town & Honour -> 3D Battle #1 (Flying Dragons + Winged Mounts + Caster Tactics Reticles + Naphtha) -> 3D Battle #2 (v12.49 Plane-Physics Siege) -> 3D Battle #3 (v12.49 Live Swirling Dawnbreach & Duskbreach 3D Portals) -> 3D Battle #4 (Steep Beast Warband + Beam-Font Unit Hover) -> v12.50 THE BILL + Live Wager of Battle -> Dominion/Powergraph/Succession -> Emperor Coronation -> In-Game Splash Explanations -> Hall of Riders!
3. **Bottom `#music-hud` Kept 100% Visible & Synced:** Unlike old `tools/steam_trailer.mjs` (which hid `#music-hud` with `display: none` and used only `bgm01.mp3`), `tools/record_take.mjs` preserves `Game.HUD_SAFE` and `#music-hud` at the bottom of the screen and syncs `RiderMusic.play(trackId)` 1:1 with the 10-track offline mix.

## What Was Wrong Before It (Fossil Log)
- **Old Steamworks trailer hid `#music-hud` (`tools/steam_trailer.mjs` line 88):** Setting `hud.style.display = 'none'` stripped Douglas's music display bar from the entire video. Permanently corrected and audited via `verifyMusicHudVisible()` across all 15/15 waypoints.
- **Missing `VERSION` file (caught on `DRY=1` #1):** Riders stores its canonical version in `live/src/screens.js` (`export const VERSION = '12.50'`) and `package.json`, not a root `VERSION` file; `readLiveVersion()` now checks `live/src/screens.js` first.
- **Overwriting `g.successionOpen()` method (caught in `DRY=1` #1):** Setting `g.successionOpen = false` in `tidy()` clobbered the `Game.prototype.successionOpen()` method called inside `tickImperialSeat()`. Removed immediately — caught in 3 seconds by `DRY=1`!

## v12.51 take (2026-11-28, DPS Playthrough Utility v0.21)
- **Chrome 158 launcher handoff:** `chrome.exe` exits 0 straight away and a detached browser opens the DevTools port ~1 s later. Utility v0.20 called that a crash, and every `record_take.mjs` died before frame 1. v0.21 waits for the port and sweeps the session's profile on cleanup.
- **Takes:** DRY gate seed `#C2775248` (moves 365, casts 16, music HUD 15/15, 0 errors); full take seed `#5454FFE4` / run `#CA638655` (9000 frames, moves 277, casts 29, music HUD 15/15, 0 errors), 16:9 35.2 MB, 4:3 34.79 MB, 42 images, PACK PASS.
- **Hall of Riders still:** the `hall_of_riders` waypoint (`splashIdx 47`, `id: scores`) shows the title screen with no score table in both the v12.50 and v12.51 stills, so `Misc16_HallOfRiders` is a title shot. Why was not measured.
- **Run alone:** the DRY gate shared the machine with two utility self-tests and gentle pressed the easybutton near the floor (3.4 -> 12.4 GB available). The full capture ran alone: min free 11.1 GB, 1838 s.
- **Roadmap feedback:** `dps-playthrough roadmap-feedback` scored the full take clean; the DRY take's idle ride and the flat "A NAME SPOKEN" plate (seen by eye) went into `ROADMAP.md` as V1251_SOON_PLAYTHROUGH.

