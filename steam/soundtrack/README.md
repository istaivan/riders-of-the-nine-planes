# Riders of the Nine Planes — Steam soundtrack app

This folder is the **partner-site kit** for the album. It is not classic
DLC. Valve's name for it is a **soundtrack app** associated with the
game.

Canonical how-to: `steam/UPLOAD_ROADMAP.md` §7.

Valve: https://partner.steamgames.com/doc/store/application/soundtrackapp

Do not put this document on splash, attract, or game store copy.

## Why a soundtrack app, not DLC

Anyone can buy it. It downloads without the game. Files land in Steam
Music. Revenue still counts toward the parent.

We have never shipped soundtrack-as-DLC, so there is nothing to convert.

Rebuild (copy, never re-encode):

```
python tools/build_soundtrack.py
```

Upload zip (KEEP-FOREVER at repo root):

`riders-of-the-nine-planes-v7_50-soundtrack-mp3.zip`

Steam Music play order is the **filename** (`01 - Title.mp3`). Leading
zeros because there are 41 tracks.

AppIDs stay 0 until Steamworks issues them. Never 480.
