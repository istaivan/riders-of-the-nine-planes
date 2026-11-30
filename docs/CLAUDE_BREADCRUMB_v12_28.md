# CLAUDE BREADCRUMB — v12.28 "THE TALON GRAB, AND THE WINGS SEEN" (Claude Opus 5.5, 2026-11-15)

*battery 213 ok / 0 not (`_out/battery-v1228/SUMMARY`); ship numbers in `_out/release-v12_28.sha256`.* Read `docs/CLAUDE_1229_MIDPOINT.md` first, then `docs/SKY_DOCTRINE_v12_28.md` and `docs/AURA_FIRST_WING_SKELETONS.md`. Nothing uploaded; Douglas uploads.

## What 12.28 is
1. **THE TALON GRAB** (`skyfight.js` V1228_TALON_GRAB/_GRAB_REACH/_GRAB_SHARE): eight talon mounts seize men by their own words; measured in real fields (`_out/claude-v1228/logs/probe_grab3.txt`): a roc wing breaks a line of foot at 26 s against 45 s without the grab, through nerve more than numbers (42 seized of 135 lost); a square denies it (6 denied, the roc wing lost 63 against 18). Gates: `tools/v1228_harness.mjs` OK 6.
2. **V1228_MORALE_ONLY_FALLS**: the field's morale runs below zero; 12.27's breath burn and the first grab RAISED a broken company to 0.05. Fixed.
3. **THE WINGS SEEN** (`skyanim.js` V1228_SKY_ANIM, wired in `game.js`): the beat (own phase per mark), glide, bank, the stoop at a grab; wing shape and colour from each mount's CARD; a shoulder connector at the withers MEASURED from Aura's 66 GLBs (`_out/claude-v1228/measure_bodies.py`); 17 improvised skeletons, 5 imagined (marked as guesses). Cues from public flight-animation work (a Godot procedural bird, devlogs, a Three.js boids sim); no code, names or art taken.
4. **The flyer in the air, measured** (`_out/claude-v1228/sky_tour.js`, runs sky..sky12): 12.27's lift works; every blank still was the tour (a paused field paints a frozen picture; a 24-man wing is 0 marks; a wing parked in the sinkhole). `mount-winged.glb` was modelled WINGLESS.

## A correction to 12.27 (Claude's own fault)
12.27's line count (ROADMAP block and the splash tally) was INFLATED: `tools/linecount.py` walks `_out/`, and Claude's v1227 bisection had left full copies of `live/src` there (`_out/claude-v1227/bis`, `bis2`, `src1226`, ~775 MB): JavaScript read 5,244,212 lines in 8,153 files. Moved to the session scratchpad (nothing deleted); 12.28's count is the honest one: 3,305,667 lines across 5,373 files (12.26: 3,297,317 / 5,307). Rule: never leave source copies under `_out/` - bisect in the scratchpad.

## Owed, in order (the 1229 bookmark)
1. Aura's rigged flying bodies (`docs/AURA_FIRST_WING_SKELETONS.md` - Aura's first job). 2. The glyph layer under an airborne company; the stoop and seize pose. 3. The words not yet built (doctrine). 4. Flying beasts against a levy MASS. 5. From 12.27: the works silenced at ~60 s; H12, H14, H15; the 12.27 tour stills that framed nothing.
