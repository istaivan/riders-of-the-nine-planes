# Steam upload procedure — Riders of the Nine Planes v7.50

Read this sitting down. Valve's own pages win if anything here disagrees.

Canonical: `_playbooks/CONFORMING_TO_VALVE_PLAYBOOK.md`
Soundtrack: `steam/soundtrack/README.md`
Achievements: `steam/ACHIEVEMENTS.md`

This is **Riders of the Nine Planes**. Do not paste Hidden Warmth copy,
heat-beast bullets, or another game's AppID.

---

## What this sitting already built (the machine half)

| Piece | Where |
|---|---|
| Electron wrap of `live/` | `desktop/main.js` + `desktop/preload.js` |
| Privileged origin `rnp://app` | wasm/house formats fetch for real |
| Crash-safe file saves | `%APPDATA%\riders-of-the-nine-planes\saves\*.json` |
| Eight named journeys | `MAX_SLOTS = 8` |
| Career honours (56) | `live/src/steamach.js` + `steam/ACHIEVEMENTS.md` |
| Standard Gamepad, last-input glyphs | `live/src/mobile.js` |
| Boot bar + quit flush + SAVED | `index.html` + desktop IPC |
| Steam depot target | `npm run dist:steam` → `dist-desktop/win-unpacked/` |
| Jam/itch portable | `npm run dist` → `RidersOfTheNinePlanes-v11.94.0-win64.exe` |
| Capsules | `steam/assets/` (title + art; library hero has **no words**) |
| Soundtrack app kit | `steam/soundtrack/` (associated soundtrack, **not** DLC) |
| IGA file | `steam/input/actions.vdf` |
| Store copy / survey / EULA / privacy | this folder |
| UE5 tandem | `tools/tandem_windows.ps1` + same `rider_kernel.c` |
| Steam blossom `live/steam-extra/` | extra beds, portraits, lists plate — omitted from itch | |

AppID is **5538240**, Depot is **5538241**. Do not write 480.

---

## Your steps, in Valve's order

### 0. You, once, before any upload

1. Steamworks onboarding (tax/bank name must match).
2. Pay the $100 Steam Direct fee. First titles: **30-day clock starts here**.
3. Steamworks creates the **game AppID**. Write it down.
4. Still no `steam_appid.txt` until that integer exists.

### 1. Partner site — store checklist (do this before the build queue)

Paste from this folder:

1. `STORE_COPY.md` → short + full description, tags, sysreq.
2. `CONTENT_SURVEY.md` → IARC + Germany + Indonesia + AI field.
3. `EULA.md` / `PRIVACY.md` if the questionnaire asks.
4. Upload capsules from `steam/assets/` (sizes on the filenames).
   - Library hero: **no words**. Already true of `library_hero_3840x1240.png`.
5. Upload **≥ 5 gameplay** screenshots, 1920×1080, HUD on.
   - Splash crops bounce. Capture them from the running exe (F12 unpackaged, or Print Screen in play). Put them in `steam/assets/screenshot_01_1920x1080.jpg` … `_05`.
   - Mark ≥ 4 "suitable for all ages".
6. Upload a **Gameplay** trailer (HUD on, play in the first seconds). Spec in the Valve playbook. File: `steam/assets/trailer_1920x1080.mp4` when you have it.
7. Price. Coming-soon blurb = short description.
8. Mark store presence **ready for review**. Typical 3–5 business days. Submit ≥ 7 before you want the page live.

### 2. Auto-Cloud (after AppID)

Steamworks → Cloud:

- Root: `WinAppDataRoaming`
- Path: `riders-of-the-nine-planes/saves`
- Pattern: `*.json`

Do not cloud `.tmp` / `.bak`. Do not put resolution in those files (we don't).

### 3. Steam Input

Upload `steam/input/actions.vdf` as the default config.
Until then, Steam's Xbox template plus the in-game Standard mapping already reaches every verb.

### 4. The depot (the unpacked folder, not the portable exe)

```
npm run dist:steam
```

Upload `dist-desktop/win-unpacked/`.

steamcmd templates (AppID still 0 until you paste):

- `steam/app_build.vdf`
- `steam/depot_build.vdf`

After AppID:

1. Put that integer in both VDFs.
2. Place `steam_appid.txt` (one line, the AppID) next to
   `Riders of the Nine Planes.exe` inside `win-unpacked/` for **local**
   testing outside the Steam client. Never 480.
3. Upload to a **passworded beta branch**. Soak.
4. Set default in App Admin (cannot auto-set default from the uploader).
5. Mark build ready for review **only after** store is in/after review.

### 5. Coming Soon, then Release

- Coming Soon must be live **≥ 14 days**.
- Inside 14 days of the shown date the date is locked unless you write Valve.
- Both checklists approved → you press **Release App → Publish Now → Release Now**.
  Approved titles do not auto-ship.
- Deck / Machine compat is a **separate** queue. Request it after a
  standard build review. Do not claim Steam Frame.

### 6. Achievements (short distance from now)

The 56 ids already fire in-game. After AppID:

1. Upload `<appid>-achievements-definitions.csv` and
   `<appid>-achievements-localization.csv` from `steam/achievements/`.
   The CSVs have no icon column.
2. Upload `<API_NAME>_ACHIEVED.png` and `<API_NAME>_UNACHIEVED.png`.
   Plain `.png` and `_gray.png` do not attach. Click **Save imported data**.
3. Add `steamworks.js` and call the same ids from `steamach.js` `fire()`.
4. Then you may mention Achievements on the store page.

### 7. Soundtrack app (not DLC)

Valve: https://partner.steamgames.com/doc/store/application/soundtrackapp

1. On the **game** landing: Associated Packages, DLC, Demos, And Tools
   → create an associated **soundtrack** (not Downloadable Content).
2. Anyone can buy it; it downloads without the game; files land in Steam Music.
3. Upload the zip `riders-of-the-nine-planes-v7_50-soundtrack-mp3.zip`
   (KEEP-FOREVER at the repo root after `python tools/build_soundtrack.py`).
4. Capsules in `steam/soundtrack/assets/` (title + "Original Soundtrack").
5. Paste `steam/soundtrack/STORE_COPY.md`.
6. Soundtrack AppID into `steam/soundtrack/app_build.vdf` when Steamworks issues it.
7. Associated soundtrack + released parent → ships as soon as the
   soundtrack's store and content are approved (no extra 14-day Coming Soon).

Do not put the album in the **game** depot. In-game beds stay `live/assets/music/`.

### 8. itch stays

`python tools/package_zips.py` still writes the lean HTML zip.
Kind=HTML ceilings do not apply to the Steam depot. Do not fatten the
itch zip because Steam can take it. Two payloads.

---

## Commands on this box (one heavy job at a time)

```
python tools/linecount.py
python tools/package_zips.py          # dual zips ALONE
npm run dist                          # portable exe ALONE
npm run dist:steam                    # win-unpacked ALONE
python tools/build_soundtrack.py      # soundtrack zip
python tools/steam_capsules.py        # capsules
python tools/valve_check.py           # tree half of the checklist
```

32 GB host. Do not stack zip + electron-builder + UBT.

KEEP-FOREVER: never delete `v7_11` zips to make room for `v7_50`.
