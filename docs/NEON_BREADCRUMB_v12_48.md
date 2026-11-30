# Riders 12.48 breadcrumb: the surveyor's planes & the toll-posts

Gemini 4 Neon, 2026-11-19. Continues directly from v12.47 (`docs/NEON_BREADCRUMB_v12_47.md`), closing two explicitly Douglas-approved roadmap milestones: **Every Plane Its Own Contours** (`V1218_SOON_PLANE_CONTOURS`, approved 2026-11-13) and **The Red Warden as a Mini-Fort Fight** (`V1219_SOON_WARDEN_POSTS`, all four design rulings answered 2026-11-14 at the 12.22 seal).

## 1. Every Plane Its Own Contours (`V1248_PLANE_CONTOURS`)
Implemented Claude's Douglas-approved implicit contour scheme across all 54 planes and the Interplanar March (`live/src/contours.js`, `live/src/battleground.js`, `live/src/game.js`, master knob `CONTOURS.setPlaneContours(false)` = 12.47):
- **One pure deterministic height function per plane (`CONTOURS.heightOfPlane`):** Reads each plane's seeded 3-sheet `GEODESY` relief (`GEODESY.heightAt`) shaped by its family law (`downs` rolling swells on Material/Verdant, `ridge` slag blades on Ember/Kilns, `terrace` floes on Rime/Salt, `sink`/`chain` karst on Caverns/Under/Marrow, `lattice`/`isle` on Aether/Nodes/Void), with cavern-class planes blending their smoothed tile walls (`0.40` geodesy + `0.60` tiles).
- **Flat-law planes (`FLAT_PLANES`):** `bureau`, `gilded_approach`, `gilded_exchange`, `salt_shallows`, and `void_hush` return constant `0.5` and draw **0 contour lines** (verified both in harness and visually on *The Brass Bureau*).
- **Map <-> Total War field agreement:**
  - **March:** `CONTOURS.paintMarch` draws cached rectangular marching squares (`52×32` grid, index line every 5th, respecting `march.seen` fog-of-war and omitting open water) directly from `march.geo`, matching `battleground.reachGround` at the battle square with `0.000000` elevation difference.
  - **Plane:** `CONTOURS.paintPlane` draws viewport-culled, plane-arcana-harmonized surveyor contour lines (`64×44` grid, cached per `(runSeed, planeId)`) beneath the ASCII glyphs; `battleground.planeGround(..., planeOpts)` samples the exact same `heightOfPlane` (`corr = 0.9985` on open floor), so the ridge on the plane map IS the ridge on the Total War battlefield. Two visits to a plane produce byte-identical contour lines.

## 2. Red Toll-Wardens as Real Mini-Fort Posts (`V1248_WARDEN_POSTS`)
Added pure module `live/src/wardenposts.js` (master knob `WARDENPOSTS.setWardenPosts(false)` = 12.47) and wired `regard.js`, `look.js`, `renown.js`, `cognomen.js`, `journey.js`, and `game.js` to implement all four of Douglas's 2026-11-14 answers:
1. **Riding down stays a free pass:** `resolveGuardian` tramples fast-enough wardens at a canter without opening a siege even on deep Marches, while booking the cleared post's seasonal repost and house writ loss once.
2. **Toll & garrison scale with posting house's real power:** One function `WARDENPOSTS.postOf(march, guardian, lords)` drives hover/look (`regard.guardianAccount`), toll payment, quick set-to, and the mini-siege. Raising the posting house's real board power (`10 -> 90`) scales both toll (`6 -> 10`) and garrison (`75 -> 133`).
3. **Real 180s mini-fort siege only past depth (`SIEGE_DEPTH = 2`):**
   - Shallow Marches (`depth < 2`) retain the quick charge-check set-to.
   - Deep Marches (`depth >= 2`) open a real Stage-1 toll-post mini-siege (`palisade`, `blockhouse`, `ringfort`, `redoubt`, or `bastle`; `180s` clock; mount momentum drives opening vanguard charge shock `openingShockOf`).
   - Three garrison archetypes: posting Great Game house men, open-road outlaws (`syntheticLordFor`), or nest-held beast warbands (`nestSpecies` stamped onto defenders with 12.43–12.47 true monster bodies).
   - Two live gameplay bugs caught and fixed during real-`Game` testing: un-elevated hedge riders (`!greatGame.playerLord`) storm toll-posts with their riding company (`V1248_WARDEN_HEDGE`), and roadside toll-posts field only their stamped garrison without summoning countryside levies or Great-Game vassal relief armies (`V1248_WARDEN_GARRISON`, `856 -> 133` defenders).
4. **Consequences, seasonal repost & save/load:**
   - Breaking a house's toll-post books once (`guardian._booked`): deducts road toll income (`greatGame.accrue(lord, -2)` + power `-1`) and `favour -2`, feeds `RENOWN.deedOf('post')` (`POST_FLAT = 18`), and unlocks the dog-Latin cognomen **`Portitorum Terror`** (*"Terror of the Toll-Takers"*, tally `3` posts).
   - Cleared posts repost after `REPOST_SEASONS` (`3–4` seasons) in `seasonTurn()` while the posting house's writ still runs — **never** if the player holds the nearest town (`town.liege === 'you'`) or if the house is ruined / nest razed. `gone`, `repostSeason`, `postHolder`, and `postLordId` persist cleanly across `serializeMarchBook`/`restoreMarchBook`.

## 3. Visual Verification (Muted Electron)
Captured and visually inspected all 4 live screenshots (`_out/neon-v1248/v1248_tour.js` -> `_out/neon-v1248/shots/`):
- `00-01-march-contours-bands7-warden.png`: USGS/Fonstad altitude contours sweeping cleanly across hills, passes, and lakes on the Interplanar March.
- `01-02-plane-contours-fire7-frost7.png`: Side-by-side *Ember Wastes* (slag-ridge amber contours, 7 bands) and *Rime Expanse* (terraced frost-slate contours, 7 bands).
- `02-03-flat-law-bureau-bands0.png`: *The Brass Bureau* with 0 contour lines on its paved corridors.
- `03-04-warden-post-mini-siege-palisade-180s.png`: Live depth-3 Toll-Post mini-fort siege (`SIEGE (timber palisade) ... 180s left`), stamped 100-man garrison, siege ram + onager, concord plan card, and matching battle minimap contours.

## 4. Records
- New module: `live/src/wardenposts.js`.
- Grafts: `_out/graft_v1248_contours.py`, `_out/graft_v1248_warden_posts.py`, `_out/graft_v1248_warden_hedge.py`, `_out/graft_v1248_warden_garrison.py`, `_out/graft_v1248_stamp.py`, `_out/graft_v1248_record.py`.
- Harness: `tools/v1248_harness.mjs` (7 gates, all green ON and knob-OFF).
- Verifier: `_out/verify_asar_v1248.py`.
