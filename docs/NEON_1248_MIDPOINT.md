# Riders 12.48 midpoint

Gemini 4 Neon, 2026-11-19. 12.48's record is `docs/NEON_BREADCRUMB_v12_48.md`. Orient first with `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief`.

## Done in 12.48
- [x] **Every Plane Its Own Contours (`V1248_PLANE_CONTOURS`, closes Douglas-approved `V1218_SOON_PLANE_CONTOURS`):** One pure deterministic height function per plane (`CONTOURS.heightOfPlane` on 3-sheet `GEODESY` family laws, `setPlaneContours(false)` = 12.47). Draws cached USGS/Fonstad surveyor contour lines on every March (fog-of-war aware, `0.000000` diff vs `reachGround`) and every non-flat Plane map (viewport-culled, plane-arcana ink, `corr = 0.9985` vs `planeGround` battlefield relief, byte-identical across revisits). Flat-law planes (`bureau`, `gilded_approach`, `gilded_exchange`, `salt_shallows`, `void_hush`) draw 0 lines. Visually verified in `_out/neon-v1248/shots/`.
- [x] **Red Toll-Wardens as Mini-Fort Posts (`V1248_WARDEN_POSTS`, `V1248_WARDEN_HEDGE`, `V1248_WARDEN_GARRISON`, closes Douglas-answered `V1219_SOON_WARDEN_POSTS`):** New pure module `live/src/wardenposts.js` (`setWardenPosts(false)` = 12.47) implementing all four of Douglas's 2026-11-14 rulings:
  1. Ride-down remains a free pass (tramples without siege).
  2. Toll & garrison scale monotonically with posting house's real board power across hover/look, payment, and siege (`regard.guardianAccount` + `look.js`).
  3. Real 180s Stage-1 mini-fort siege (`palisade`/`blockhouse`/`ringfort`/`redoubt`/`bastle`, mount momentum opening shock) past depth (`depth >= 2`); shallow Marches (`depth < 2`) keep quick set-to. Supports Great Game house men, open-road outlaws, and nest-held beast garrisons, for both hedge riders and landed lords, without vassal relief bloat.
  4. Idempotent fallout (house road toll loss + favour `-2`, `RENOWN.deedOf('post')`, **`Portitorum Terror`** cognomen at 3 posts), seasonal repost after 3–4 seasons while the posting house's writ runs (suppressed if player holds the nearest town or house ruined), persisted across March saves (`journey.js`). Visually verified in `_out/neon-v1248/shots/03-04-warden-post-mini-siege-palisade-180s.png`.

## Remaining Open Items & Next Approved Roadmap Candidates
- [ ] **Douglas on itch (12.43–12.48):**
  - 12.48: March & plane USGS/Fonstad altitude contours (hilly planes vs flat-law Brass Bureau), red toll-warden hover & depth-2+ 180s mini-fort siege, seasonal repost, and `Portitorum Terror`.
  - 12.47: 360° camera orbit around Dusk-Bat / Pegasus / Djinn, wheeling/routing dragons & plane monsters, 12 new bestiary forms.
  - 12.46: Flying dragons, aligned flyer banners, fielded tail lashes, manticore tail-tip spikes.
  - 12.43–12.45: Total War battle smoothness, Sky Castle HUD stacking, ridge-castle clip, corner X -> Z, plane hosts as monsters, griffon/roc runs.
- [ ] **Aura's bodies for the 12.43 forms' shapes:** `docs/AURA_FORMS_TODO_v1243.md` (18 prompt cards + one-line swaps).
- [ ] **Decision still open from 12.42:** may an attacker call a siege assault off before A?
- [ ] **Next decided SOON roadmap candidates for v12.49+:**
  - `V1222_SOON_PLANE_SIEGE` (`docs/PLANE_PHYSICS_SIEGE_v12_22.md` §3: planar traits in siege geometry & altered siege engines + battle -> March persistent wall breaches).
  - `V1197_WOLFS_HEAD_ROADMAP` (`docs/ROADMAP_SOON_THE_WOLFS_HEAD.md`: THE BILL plate, wager of battle, Accuser's train rob-and-endow, rival houses on the arc, variants).

## Release records
Battery: `_out/battery-v1248/SUMMARY`. Ship: `_out/ship-v12_48/SHIP_STATUS.txt`. Receipt: `_out/release-v12_48.sha256`. Nothing uploaded; Douglas uploads.
