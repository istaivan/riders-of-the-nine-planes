# Riders 12.44 midpoint

Gemini 4 Neon, 2026-11-19. 12.44's record is `docs/NEON_BREADCRUMB_v12_44.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.44
- [x] **v12.43 sealed & shipped** (battery `230 ok / 0 not`, `SHIP DONE v12.43 (9/9)`, `_out/release-v12_43.sha256`).
- [x] **Total War battlefield optimization sweep** (`V1244_BATTLE_OPT`): still frames 4.7x–6.0x faster (`26.2 -> 5.6 ms` humans, `42.2 -> 7.0 ms` beasts); panning frames 2.2x–2.5x faster (`124.3 -> 56.8 ms` humans, `146.1 -> 57.3 ms` beasts) with 3x–3.8x lower max spikes (`656 -> 171 ms`). `tools/v1244_harness.mjs` OK 5.

## Next, in Douglas's order
- [ ] **Further panning smoothness (optional follow-up):** During continuous camera pan/orbit, `paintFieldVectors` + `paintRelief` still account for ~11ms/f and `BF.render` steep raymarch on cache miss is ~12ms/f. If Douglas still feels stutter during fast camera orbit on huge battles, consider half-rate ground raycast during active drag (snapping to full resolution when the camera settles) or caching `rampSprite` off-main-thread / WebGL shader ramp.
- [ ] **Aura's bodies for the 12.43 forms' shapes:** `docs/AURA_FORMS_TODO_v1243.md` (18 prompt cards + one-line swaps).
- [ ] **Douglas on itch (12.43 + 12.44):**
  - Total War battle smoothness on still camera and during camera pan/orbit (both human and mixed-beast hosts).
  - 12.43 checks: corner X mid-fight -> Z summary -> second X leaves; plane hosts as monsters; house beasts in livery + standard; griffon/roc runs & rallies; ogre/elephant throws.
- [ ] **Decision still open from 12.42:** may an attacker call a siege assault off before A?
- [ ] **Still carried:** framing camera tour (`tools/v1236_tour.js`, `_out/claude-v1243/beast_tour.js`), 12.39–12.41 itch checks, tail-tip spikes (T3), fielded tail-slappers (T4), eight-heading stills (L1), textured shelf heads, `disorderUntil`, hover at high DPR, shelf gaps, `V1227_SOON_FLYING_DRAGONS`.

## Release records
Battery: `_out/battery-v1244/SUMMARY`. Ship: `_out/ship-v12_44/SHIP_STATUS.txt`. Receipt: `_out/release-v12_44.sha256`. Nothing uploaded; Douglas uploads.
