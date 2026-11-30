# Grok breadcrumb v11.83 — The window closes

_2026-10-31. Written after `SHIP DONE v11.83`. Not inside the zips._

The Windows saddle can close itself. On the title, the splash, and the pause plate, a gold control at the top left says close the window. Q or Back does the same, twice. The second press calls `app.quit()`, and the existing flush still saves the ride. A browser tab has no quit method, so the control stays off that glass. On pause, Back still ends the ride. On the customs page, Q still files the Quiet War writ.

The pad work from 2026-10-30 rides in this build. One scheme. Xbox, DualShock, DualSense. Steam Input when Steam launched the process as app 5538240.

`tools/v1183_harness.mjs` printed `V1183 OK`. Battery `_out/battery-v1183/SUMMARY`: `BATTERY DONE 162 ok / 0 not`. Asar checker printed `ASAR OK v11.83`. `tools/ship.sh 11.83` printed `SHIP DONE`. Probe `"version":"11.83.0"`. Receipt `_out/release-v11_83.sha256`: itch `c68e82a3ea5b4b294847b86a8cbc570636b704a9d58eec4b34f84c5222214730`, win-unpacked zip `1fda4b31e502eb1346a9d112fa959ba73575613e4e3a0b0768536bc08e7b7644`, exe `202a9f8bfd9541e64eb11bde74758eb36f537074e20e88f1931233349ece40e0`. Nothing uploaded.

Steam build 26341018 is the October 11.82 tree. It does not contain this exit or the pad. The next depot is `dist-desktop\win-unpacked\` after this ship. The launch executable stays `Riders of the Nine Planes.exe`.
