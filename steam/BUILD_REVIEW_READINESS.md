# Build review readiness — Riders of the Nine Planes

**Written:** 2026-11-10, Claude (Fable 5.2), updated to v11.94 (Antigravity). **AppID** 5538240, **depot** 5538241.
This sheet is newer than `UPLOAD_ROADMAP.md` (reconciled v11.94) and `ACHIEVEMENTS.md` (all 56 honours listed;
CSV definitions and icons match). Where they disagree with this sheet, this sheet was measured today. Valve's own pages win over all
three.

## What Valve's build team is doing this month

Source: the Steamworks post "Updates to the Pre-Release Review Process", 2026-11-03, and the reporting on it
(links at the foot). In Valve's words, reviews that should take 3-5 days are "taking up to 12 business
days", and "much of that delay is due to having to re-review games"; "sometimes we review builds that have
not ever been played through Steam." The release checklist in Steamworks was changed so that a build cannot
be marked ready until it clears these, and the reviewers then check the same things by hand:

| # | What the checklist now asks | Where it comes from |
|---|---|---|
| 1 | The build has **Steam playtime**: run through the Steam client (reported as at least five minutes), by any account, since the last build upload or within seven days. Playtime shows a few minutes after exit. | 2026-11-03 post |
| 2 | **Redistributables** are declared (DirectX, Visual C++, .NET, XNA …) or explicitly set to none. | 2026-11-03 post |
| 3 | **Achievements are ready**: none left half-configured. | 2026-11-03 post |
| 4 | If the store says Steam Cloud, a **save has been detected in the cloud**. | 2026-11-03 post |
| 5 | **Five screenshots marked as gameplay** (reported; not in the excerpt of the post I could read). | reporting |
| 6 | Reminders, feature by feature, that **everything the store page lists is in this build**. | 2026-11-03 post |
| 7 | The build **starts** on every OS the page lists; in-game purchases only through Steam Wallet, and the product "cannot link to other store pages" that do not offer it. | `doc/store/review_process` |

Two rejections developers described in public this autumn are both about reaching things: a resolution
setting that could not be reached with a controller on a page that claimed controller support, and a local
co-op mode the reviewer could not find. The lesson for us is row 6: a reviewer tries what the page claims.

A failed review now costs a second wait in a twelve-day queue. Nothing below is worth risking that for.

## The measured state of this build, row by row

### 1. Steam playtime — OWED, Douglas
The build on Steam is **26341018, the 11.82 tree**. No build after it has been uploaded, so none has Steam
playtime. After uploading (command in the Valve playbook, Riders section): install it from the Steam
client, play ten minutes, exit, wait a few minutes, and check that the checklist row turns green **for the
build you are about to submit**. A double-click on the exe does not count.

### 2. Redistributables — A REAL DEPENDENCY, found today
`steamworksjs.win32-x64-msvc.node` (the Steam bridge, `node_modules/steamworks.js/dist/win64/`) imports
**`VCRUNTIME140.dll`** and the Universal CRT (`api-ms-win-crt-*`). Neither DLL is in `win-unpacked`.
The game's own exe (Electron) does not need them, so the game starts on a clean machine, but **the Steam
bridge will not load there**: no achievements, no Steam Input. A reviewer's test machine is the likeliest
clean machine this build will ever meet.

- **Partner site → Installation → Redistributables: tick "Visual C++ Redist 2022" (x64).** Do not answer
  "none". This is the one checklist answer that the tree proves.
- DirectX: not needed as a redistributable (`d3dcompiler_47.dll` ships beside the exe).
- Not measured: whether a machine without the redistributable fails quietly (the code catches a failed
  `init`) or shows a loader error. The tick box removes the question.

### 3. Achievements — the tree is ready; the partner site is Douglas's
56 honours. `tools/valve_check.py` proves, id for id, that `live/src/steamach.js`, the two CSVs in
`steam/achievements/` and both icons for each agree, and that every id is fired somewhere. On the partner
site all 56 must exist **and be published** ("Publish" on the Steamworks changes page), or the checklist
flags them incomplete. To prove one fires through Steam: `FIRST_CHARGE` unlocks on entering the first
plane, well inside the ten minutes of row 1.
`steam/ACHIEVEMENTS.md` still lists 24. The CSVs are the truth.

### 4. Steam Cloud — THE DOCUMENTED PATH IS WRONG; do not paste it
`UPLOAD_ROADMAP.md` §2 and a comment in `desktop/main.js` say saves land in
`%APPDATA%\Riders of the Nine Planes\saves`. **Measured on this machine and in the packed app: they land in
`%APPDATA%\riders-of-the-nine-planes\saves`** (the packed `package.json` carries only the npm name; there is
no top-level `productName`, so Electron names the folder after the package). An Auto-Cloud rule on the
documented path would never see a file, and row 4 would never turn green.

If Cloud is wanted at launch, the Auto-Cloud rule is:

- Root `WinAppDataRoaming` · Subdirectory `riders-of-the-nine-planes/saves` · Pattern `*.json` · OS Windows.
- That pattern takes `journey-*.json`, `achievements.json`, `recall.json`, `options.json`, and leaves
  `*.json.bak` and `error.log` out, which is right.
- Then: play through Steam, save, exit, and look for the file under Steamworks → Cloud before submitting.

If Cloud is not wanted at launch: leave it off, and keep the word off the store page.
Do **not** rename the folder to match the old sentence: that would strand every existing save.

### 5. Screenshots — eleven are on file; three of them are not gameplay
`Steamworks Stuff 2026-10-30`: `01-title`, `02-menagerie` and `03-heraldry` are a title and two menus. The
other eight are play. Mark those eight as gameplay; put four of them first. Valve's page rule is
"screenshots must only contain gameplay", so the first three are the ones a store reviewer would pull.

### 6. Features the page lists — where the paste sheet over-claims
`steam/STORE_COPY.md` was written at v7.50 and has drifted:

- **"Keyboard and Standard Gamepad (Steam Deck / Steam Input)"** and the tag **Controller**. No build has
  been played with a pad by a person. Until one has, this bullet and tag are the likeliest single cause of
  a failed build review (it is exactly the public rejection described above). Either take them off for
  launch, or play the uploaded build with a pad first. On the Great Field in 11.92 three orders have no
  button at all (see "Deck" below), so in 11.92 "every verb" is not yet true of a battle.
- **"twenty-four saddles"**, **"forty-eight for a long entry"**: the game has 96 mounts and 96 masteries.
- **Steam Achievements**: listable once row 3 is done. **Steam Cloud**: only with row 4. **Steam Trading
  Cards, Workshop, Remote Play, Family Sharing extras**: none; leave unticked.
- Single-player: yes. Languages: English only (interface; no audio or subtitles claimed).

### 7. Starts; no purchases; outbound links — ONE THING TO DECIDE
- Starts: `tools/ship.sh` launches the packed exe muted and reads back its version on every ship.
  Single-instance lock, `asInvoker`, no network call, DevTools closed when packed (`valve_check`).
- Purchases: none.
- **Outbound links.** The music bar at the foot of every screen has five buttons, and in the desktop build
  each opens the playing track's page: Spotify, SoundCloud, Tidal, **Amazon** and **Apple** (a native
  "Open in browser?" box, then the system browser; `desktop/main.js` `dps-open-listen`). The Amazon links
  are product pages (`B0…` ids): a store page that does not take Steam Wallet, one click from the title
  screen. Whether a reviewer objects is a judgement, and I have not found a published case either way. What
  is certain is that it is the only place this build leaves Steam, that the same music is intended for a
  Steam soundtrack app, and that the box cannot be worked with a controller (which matters on a Deck).
  **Built in v11.93 (V1193_UNDER_STEAM) & hardened in v12.51 (V1251_OFFLINE_LOCKDOWN):**
  When launched by Steam, the bar keeps its title, transport and volumes and hides all five outbound
  external-site buttons (itch and the plain exe keep them). Across the entire build, the Pyodide CDN
  loader (`cdn.jsdelivr.net`) was replaced by a 100% local offline Python runtime; Chromium background
  networking is silenced, `webRequest.onBeforeRequest` cancels all `http/https/ws/wss/ftp` traffic,
  strict offline CSP is enforced, and non-runtime dev/jam metadata is excluded from `app.asar`.

## Steam Deck

Deck review is a separate queue from build review and is not requested by this sheet. Douglas cannot test
on a Deck, and nothing here has been tested on one, so **nothing here may be claimed on the store page**.
What can be done without the hardware is to remove the things that would certainly fail Valve's published
Deck criteria (input, display, seamlessness, system support). Measured against 11.94:

| Criterion | 11.92 | Built in 11.93 / 11.94 |
|---|---|---|
| Default controller config reaches all content | On the Great Field a pad can begin the battle (confirm falls through to `combatBeat`), pause, rally, halt and leave. Z autoresolve, R run/walk and B essence have no button, the view cannot be wheeled, and RT sounds the retreat (`f`) with nothing on the glass saying so. Picking a company and its target is pointer-only (the companies fight on their own without it). | Done in 11.93 (`V1193_FIELD_PAD`): dedicated battle gamepad mapping for autoresolve, run/walk, and essence surge; RT sounds rally/pace. |
| Glyphs match the controller | The ride, March and town show pad words. The field's button row and hint lines always show keyboard letters. | Done in 11.93: Field button hints and banners follow the last input dynamically. |
| No mouse/keyboard needed for text | Names are entered on the game's own grid. | — |
| No launcher, no external browser | The music bar's outbound buttons open a native box and a browser. | Done in 11.93 (`V1193_UNDER_STEAM`): Hidden under Steam. |
| 1280×800, legible text | The window opens at 1280×800. Smallest font not yet measured against Valve's 9-pixel floor. | Done in 11.93 (`V1193_TEXT_FLOOR`): raised remaining 8px captions to 9px; verified zero canvas text < 9px. |
| Runs under Proton | Not tested. Electron generally does; cannot be asserted. | — |

## Order of work for Douglas, once a build is chosen

1. Upload that build's `dist-desktop\win-unpacked` with steamcmd. Do not upload a zip.
2. Partner site: launch option `Riders of the Nine Planes.exe`; redistributable Visual C++ 2022 x64;
   achievements uploaded and published; Auto-Cloud rule as in row 4, or Cloud off.
3. Store page: correct the bullets in row 6; mark the eight play screenshots as gameplay.
4. Install from Steam. Play ten minutes with keyboard and mouse. Unlock `FIRST_CHARGE`. Save a named
   journey. Exit from the in-saddle exit, not the task bar. Wait five minutes.
5. Read the release checklist. Every row green, then "Mark as ready for review".

## Sources

- Valve, "Updates to the Pre-Release Review Process", 2026-11-03: https://steamcommunity.com/groups/steamworks/announcements/detail/696528162820984746
- Valve, Review Process: https://partner.steamgames.com/doc/store/review_process
- Valve, Steam Deck compatibility review: https://partner.steamgames.com/doc/steamdeck/compat
- VGC, 2026-11: https://www.videogameschronicle.com/news/steam-says-its-running-behind-when-reviewing-pre-release-games-because-of-how-many-re-reviews-it-has-to-do/
- Shacknews, 2026-11: https://www.shacknews.com/article/151261/valve-steam-store-process-update
- PC Gamer, 2026-11: https://www.pcgamer.com/gaming-industry/valve-admits-its-running-behind-on-approving-steam-games-because-it-has-to-keep-re-reviewing-them-which-surely-has-nothing-to-do-with-ai/
