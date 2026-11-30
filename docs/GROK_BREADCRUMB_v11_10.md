# BREADCRUMB — v11.10 (2026-10-18) — the Specula and the Aleph

Claude built this and left it unstamped: the code, the harness, and five plates were in the tree, and the house name was still 11.09. Grok stamped it.

Douglas, 2026-10-18: the planar-wide minimap, had by constructing or being gifted the panorama of that plane, and a higher wonder, like the Apollo Program, that gathers them into one game-wide map you can zoom, with in-universe names. The planar map sits beneath the immediate minimap, the same size, on the right edge.

## The names

A **Speculum**, one per realm: the Speculum of the Material Steppe, and so on. Holding it draws that realm's lattice under your minimap. Every region, who holds it, and where you are.

**The Aleph of the Nine Planes**, a Wonder of the World. Its ground can be broken only once you hold the Specula of five realms. When it stands, the Atlas opens the SuperPanorama, and your house keeps an eye in every other house.

## How a speculum is had

One rule, three doors (`live/src/panorama.js`):

- **Ground.** At a town of yours, in its Works: 40 coin, 6 parchment, 4 iron, for the realm that town stands in.
- **Given.** A house at favour 8 or more that holds ground in a realm may send you that realm's speculum, about one season in ten.
- **Found.** A felled outsider leaves its realm's speculum one time in three. A stormed nest, one time in twelve.

## What the plates showed

`_out/shots-v1110` is the set Claude took. The held pane used `Math.max(40, room)`, so on that window the lattice ran down over the spells. `_out/graft_speculum_fit_v1110.py` stops the frame twelve pixels above the spell bar, and a room under 28 is one line instead of a lattice. `_out/shots-v1110b` is the same five plates after that: the Speculum of the Material Steppe sits under the immediate map, and the spell row is clear.

## Measured

- `tools/panorama_harness.mjs`: all ok. The held map is the minimap's width (319) and beneath it. On that window the map is 75 high of the minimap's 211, and its foot is above the spell bar. A grind at 39 coin is refused; 40 coin, 6 parchment and 4 iron pays. An outsider leaves one 15 times in 60. A friend sends one. The Aleph is refused at one speculum and begun at six. Standing, A opens the SuperPanorama, + zooms it and leaves the world's zoom alone, and the house keeps an eye in all 27 houses. The save carries the specula.
- Self-check before the stamp: 137 modules, 0 failing (`_out/wonder/logs/selfcheck-1110.log`).
- The first battery (`_out/battery-v1110`, before the close control) was 83 ok / 1 not. `interface_audit` named it: `drawAleph` paints a full-screen pane and drew no close-X. Escape and TAB already left. The pane now draws the same red X every other modal draws, and the click is Escape. The green battery is below.
- Battery `_out/battery-v1110/SUMMARY`: 84 ok / 0 not.
- Asar `ASAR OK v11.10`. The muted probe reported `11.10.0`.

## Not this version

- Clickable lists past 9, and endowing towns with spoils. Named for v11.11. Not started.
- The army scheme's phase 3 (your side at its real headcount), phase 4 (the road clash on a ratio), and phase 6 (notice and the Falkirk).
- "Each mark is a host, a thousand men or more" is still printed when a relief unit is 45 men. The mark scale from the headcount is not yet what the field draws.

## Receipt

`_out/release-v11_10.sha256`. Nothing uploaded. The zip was sealed before this receipt was written into the breadcrumb, and it is not rebuilt.

- itch `a748d3890c0d3827b292664d1a36535af4ec3607e47116b1b338a293504ee068`, 479 files, 243.1 MB
- win-unpacked `07f30da42d1fcd8d3d7390ba5542654e195b078a94b7cc1ab619af8f57f7d894`, 178 files, 629.1 MB
- archive `55389fe3d513a25b13726399ce26b4ab4450ff5e52ea056f5b5caaae743003e6`, 3550 files, 1027.4 MB
- FULL `17b9273c2b11c9648eb5716f12f215d349c8228e2c11c0a3ca036b6b8c092995`, 819 files, 272.1 MB
- exe `8b0666e6de252000a349d5f858b7b61d23f2e8f75e27f69e3a70cb772cd89a6f`, 530.5 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.10.0-win64.exe`
