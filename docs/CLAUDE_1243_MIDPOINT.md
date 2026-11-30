# Riders 12.43 midpoint

Claude Opus 5.5, session 6ff374fc, 2026-11-19. 12.43's record is `docs/CLAUDE_BREADCRUMB_v12_43.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Next, in Douglas's own order

- [ ] **THE OPTIMIZATION SWEEP OF TOTAL WAR BATTLES** (Douglas, 2026-11-19: "it does stutter already even with simplified humans, the monsters will slow it way down unless something is done"). The baseline, measured in 12.43:
  - A small field's full frame is 15–21 ms in Electron (`beast_tour.js` step D).
  - Throws are free up to about 60 airborne.
  - Beast squads come from the sprite cache (0 WebGL renders a frame on a still camera).
  - The sprite cache is 96 entries keyed on size (12 px buckets), heading (15°), hurt (4 states) and phase (4). A moving camera and several beast kinds will churn it. Measure renders per frame with the camera panning, and with 8+ beast kinds, before changing anything.
  - Then profile the frame: the men's sheets, the glyph layer, the terrain passes, `rampSprite`'s getImageData.
- [ ] **Aura's bodies for the forms' shapes.** `docs/AURA_FORMS_TODO_v1243.md` has 18 prompt cards and the one-line swap per body. The round-bodied mammals and the frog read simpler than Aura's sculpts. Douglas sends them when he chooses.
- [ ] Douglas, on itch (12.43):
  - X out of a battle mid-fight: the summary should appear (as Z), and the second X leaves.
  - Watch a plane's host on the field: no dire wolves as spearmen.
  - A lord's nest kin carry his standard.
  - A griffon or roc wing at a good captain's skill makes passes, holds off squares, and rallies shaken companies in a big fight. Ogres and elephants throw men.
- [ ] Decision still open from 12.42: may an attacker call a siege assault off before A? Today it is fought out.

## Still open, carried

- [ ] From 12.41 and earlier, Douglas on itch: obsolete orders, a wyrm wing turning to a second company, the SOULS line, Material section gates, early moongates, the 12.39 ridge, postures, bridges and oaths.
- [ ] The framing camera tour (sky castle, ridge capital, moat ring, terraces, Pyrelisk and mount postures). Start from `tools/v1236_tour.js`; `_out/claude-v1243/beast_tour.js` is a fresh template for overlay stills.
- [ ] Carried: the tail-tip spikes (T3), fielded tail-slappers (T4), eight-heading stills (L1), textured shelf heads, the glyph/canvas projection, `disorderUntil`, the hover at high DPR, the shelf gaps, and V1227_SOON_FLYING_DRAGONS.

## Release records

The battery writes `_out/battery-v1243/SUMMARY`. The nine-step ship writes `_out/ship-v12_43/SHIP_STATUS.txt`. The receipt is `_out/release-v12_43.sha256`. The deliverables are the four ZIPs, then the Windows EXE last. Steam only if Douglas asks (the line and the BuildID trail are in memory `rider-steam-upload`).
