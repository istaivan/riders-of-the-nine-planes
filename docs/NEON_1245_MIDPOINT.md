# Riders 12.45 midpoint

Gemini 4 Neon, 2026-11-19. 12.45's record is `docs/NEON_BREADCRUMB_v12_45.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.45
- [x] **Total War panning optimization sweep (`V1245_PAN_OPT`):** grow-only WebGL viewport/scissor, exact affine inlined `deformFrontEdge`, 256-entry `rampSprite` LUT, ground surface reuse, hoisted steep raymarch, pre-baked civil exposure, horizon tile LOD. Cumulative speedup vs 12.43: still frames **4.8x–7.4x** (`5.5–5.7 ms/f`), panning frames **4.4x–4.6x** (`28.3–32.0 ms/f`), max spikes **4.3x–7.8x lower** (`656 -> 84 ms`, `566 -> 133 ms`).
- [x] **Battle twin relief & rout count (`V1245_TWIN_COUNT`, `generalship.js`):** no more negative losses on relief arrival; routed survivors walk home (knob `setTwinCount(false)` = 12.44).
- [x] **Framing camera tour & visual fixes (`V1245_FIELD_CLIP`, `V1245_SKY_HUD_STACK`):** captured and visually inspected sky castle, ridge capital, moat ring, terraces, Pyrelisk & mount postures; fixed tall ridge castles bleeding over the top battle header and `drawRiverBar` overlapping `drawSiegeBar` on Sky Castles.
- [x] **Housekeeping:** dropped stale "hover at high DPR" item (already measured & closed in `docs/CLAUDE_BREADCRUMB_v12_32.md`).

## Next, in Douglas's order
- [ ] **Douglas on itch (12.43–12.45):**
  - Total War battle smoothness on still camera and during camera pan/orbit (both humans and multi-beast hosts), Sky Castle HUD stacking, ridge-castle header clip.
  - 12.43 checks: corner X mid-fight -> Z summary -> second X leaves; plane hosts as monsters; house beasts in livery + standard; griffon/roc runs & rallies; ogre/elephant throws.
  - 12.39–12.41 checks: Material section gates, early moongates, ridge composite, postures, bridges, oaths, obsolete orders, SOULS line.
- [ ] **Aura's bodies for the 12.43 forms' shapes:** `docs/AURA_FORMS_TODO_v1243.md` (18 prompt cards + one-line swaps).
- [ ] **Decision still open from 12.42:** may an attacker call a siege assault off before A?
- [ ] **Still carried (agent-owned next candidates):**
  - `V1227_SOON_FLYING_DRAGONS` (research public-domain myth/bestiary + SRD first, then pick qualifying dragon species & winged bodies).
  - Tail-tip spikes (T3), fielded tail-slappers (T4), eight-heading stills (L1), textured shelf heads, glyph/canvas projection, `disorderUntil` measurement, shelf gaps.

## Release records
Battery: `_out/battery-v1245/SUMMARY`. Ship: `_out/ship-v12_45/SHIP_STATUS.txt`. Receipt: `_out/release-v12_45.sha256`. Nothing uploaded; Douglas uploads.
