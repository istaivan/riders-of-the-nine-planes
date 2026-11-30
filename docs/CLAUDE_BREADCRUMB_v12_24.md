# CLAUDE BREADCRUMB — v12.24 "THE STEEP GROUND" (Claude Fable 5.2, 2026-11-14)

*Douglas: "go full throttle ... on 12.24's objectives"; shipped at his word at 90 % of the block. Read `docs/CLAUDE_1225_MIDPOINT.md` (the
bookmark), then this file, then `docs/CLAUDE_BREADCRUMB_v12_23.md` .. `v12_12.md`, then the top of `ROADMAP.md`. 12.23 stays sealed.
Nothing uploaded; Douglas uploads.*

## What 12.24 is (gated in `tools/v1224_harness.mjs`, OK 10; stills `_out/v1224/steep12`)
1. **V1224_STEEP - the ground as steep as Medieval 1, commanded by the overland map** (`live/src/steepground.js`, written whole). Douglas:
   "the same sensitivity of medieval total war 1 and shogun 1"; "as steep as the most radical slope possible in the level editor OF,
   medieval 1"; the overland's 3x3/5x5 "supersedent of the height map", the seed's micro variation subordinate. MEASURED cause of the tame
   ground: a Reach square was 3 field units wide and the whole field's range was relief 1.7 against a man of 1.4. NOW on an open March
   field: a square is 12 units (the field IS the 5x5 round the square you halted in); each terrain has a RISE in field units (plains 1.6,
   hills 8, mountain 22), merged by one smooth compact kernel; seeded three-octave micro variation by the terrain's ROUGHness, scaled by
   the plane's geodesy recipe; no clamp on the grade. Gate 1 (height range of the field / steepest slope): a plain 0.5 men / 12 deg;
   hill country 1.3 / 28; a lone hill square 2.3 / 24; a lone mountain square 6.7 / 46; a range beside you 10.8 / 59; the edge of a
   massif 15.6 / 61 (12.23's whole field: ~1.2 men). The real March tour: a plains square with 9 mountains round it, range 17 men.
   paceOnGrade: 12.23's climb to grade 0.6, then a scramble, a crawl (0.18) up a face, a steep descent picked down (0.40) - nothing is
   forbidden outright (a company that could never arrive would hang a battle). A LOCALE over steep ground is a subordinate feature
   (locales.lay: 0.25 of the formation's rise; 12.23 let the formation decide two thirds). THE EYE RIDES THE GROUND (not eased: the
   field's raster is cached by where the camera stands - MEASURED, an eased eye left a black hillside); A HILL HIDES the marks behind
   it; A CLICK walks its view ray to the slope (the old level-0 answer had none when looking up a mountainside). Gate 6: a real field
   beside a range still ends (34 s steep, 38 s on 12.23's ground). Knob: STEEP.setSteep(false) = 12.23's ground.
   A FORTIFIED scene keeps 12.23's ground - the fort's seat, scarps and ditches are laid in the old heights (see SOON).
2. **V1224_FEET - no troops swimming in the ground** (Douglas: "troops aren't half swimming in quicksand ... Spiracle"; "walking on the
   curved surfaces"). MEASURED (gate 7): the drawn mesh and the finer true ground differed by up to 0.47 field units (34 % of a man) -
   a figure stood on the true height would sink or float by that. Now the painter stands every mark on the surface AS DRAWN
   (fieldrelief.drawnHeight reads the mesh it just painted); the mesh is 48 x 48 (was 34 x 36; gap now 0.35) and spans the whole view
   from a height.
3. **V1224_SEAT - cut and fill under buildings** (Douglas: "intelligent conformation of buildings to the slopes"; "civil noncombatant
   buildings ... weird submergedness"). steepground.seat levels a pad under every steading and civil building at the MEAN of the ground
   it covers (gate 8: a 6.9-unit slope across a footprint -> 0.00 tilt, cut 3.5 uphill, filled 3.4 downhill) with a 3-unit battered
   skirt; neighbouring pads each stay level (MEASURED by the contact test: applied one after another a later skirt tilted an earlier pad
   by over a unit). The ground itself changes, so the fight, slopes, contours and picture read one terrace.
4. **V1224_LEAN - 3D bodies conform, their skins re-rasterised** (Douglas: "slightly deform them to conform with the slopes ... a scheme to
   re-rasterize the surface skins"). A body on a slope is SHEARED along it in the 3D scene before it is rendered (y' = y + lx x + lz z:
   the base follows the ground, uprights stay upright), clamped to 0.35 and stepped by 0.07; the renderer draws the body's own textured
   skin for the deformed shape. monstermodels.renderGroupSprite (buildings; fort modules later) and renderSprite (creatures via
   MODELS.paint) take it; steepground.slopeAt measures it. NOT yet: the gesture-pose path (paintPose), mounts, the old sprites.
5. **V1224_GLYPH_RAY / V1224_TEXT_CONFORM - the CP437 layer on the surface** (Douglas: "all the mode-437-vibeness of the text-features to
   be on the surface too"). SEEN: water and wood glyphs lay in level rows across the mountainside. MEASURED: each screen cell solved its
   ground point by three fixed-point passes from the mean height. On steep ground each cell's view ray is now WALKED to the first ground
   it meets (16 steps + 6 halvings on the baked lattice): glyphs lie on the slope the eye sees and nothing behind a hill shows through.
   Glyphs pick by what the ground IS (`lay`), capped at 'rough' (the solid shade blocks stood in for relief and hid the mesh); a
   steading's glyph picture stands column by column on its ground.
6. **tools/surface_contact.mjs - the reusable contact test** (Douglas: "do the tests in a manner that we can re-use the building learnings
   to keep troops marching on the surface ... and siege engines too"). ONE RULE for any body { name, x, z, r, baseY }: sunk = the most
   the ground stands above its base across its footprint, float = the most its base stands above the ground; helpers for buildings,
   companies' marks and engines. Gate 9: on a range's slope under a real locale 5 of 5 houses and engines failed as they lay (worst sunk
   2.4 units), 0 on their pads; every mark exactly on the drawn surface, within 0.16 of the true ground.

## Owed, said plainly
- FORTS ON STEEP GROUND (sieges still fight on 12.23's ground): ROADMAP V1224_SOON_FORT_ON_SLOPE - the platform, the stepped curtain, the
  batter, composite (Siamese) modules meeting at one height at every joint; siege engines seated by the same pads and judged by the
  same contact test. The plane's rooms (planeGround) are not steepened.
- V1224_SOON_BEAST_SLOPES (Douglas): creatures' hill vigour - roadmap only. V1224_SOON_CHASM_BRIDGES (Douglas): great bridges between
  peaks for the fort fights, our own - roadmap only.
- The lean on the gesture-pose path, mounts and sprites; a MASS card on a slope (the card is flat); frame cost of the 48 x 48 mesh and
  the glyph ray walk on a slow machine NOT measured.
- The known reds: fortress 1i, siege 4/5, v1206's further 12.06 pins - untouched this version.

## Verification
`v1224 harness OK 10` · full `tools/battery.sh _out/battery-v1224`: **BATTERY DONE 206 ok / 4 not** (210 harnesses): the known reds fortress 1i, siege 4/5, v1206 - and ONE NEW RED, v1175 gate 4 "no plume drew (no source on this field)". MEASURED: that plane's fume rises from its FLUID, and on the steep ground the field is the 5x5 overland squares round the host - with no water square among them (0 wet of 720 samples) there is rightly no source. The gate now sets one source where the field has none and still proves the plume draws; v1175 re-run alone: green. (fumes.js: low ground on steep ground is under 2.2 field units.) Stamped AFTER the battery, the line count after the stamp; re-run: v1224 OK 10, v1223 OK 7, v1203 OK 34, v1184 OK, v1194 passed, v1132, v1219 OK 9, v1217 OK 11, v1218 OK 2. Line count 3,287,874 lines / 5,254 files (grand total). PLAN v12.24: itch 752 · FULL 865 (6 bundles holding 1,145) · ARCHIVE 4,668.

## Grafts and tools (`_out/v1224/`)
graft_v1224_steep.py · graft_v1224_feet.py · graft_v1224_glyph_ray.py · graft_v1224_lean.py (+ live/src/steepground.js written whole; its
final text also at `_out/v1224/steepground.final.js`) · tools/v1224_harness.mjs · tools/surface_contact.mjs · tools/v1224_steep_tour.js
(stills `_out/v1224/steep` .. `steep12`, each pass's fault and fix) · roadmap_beast_slopes.py.

## Seal
Receipt `_out/release-v12_24.sha256`, sealed 2026-11-14:
```
bbaeff20acf608683b756e41bee92be6456589dd86a3165fa91adad98761e688  rider-of-the-nine-planes-v12_24-itch.zip  (371.3 MB)  752 files
02eac9d944c06233e39404243e5a574fbc25a5e9e543b12595a092ee7e206d37  rider-of-the-nine-planes-v12_24-win-unpacked.zip  (604.9 MB)  196 files
80e599fb243545950ef32d9b35625bcdbcd7ec29c8ec05c425a9d3ac085d45be  rider-of-the-nine-planes-v12_24_ARCHIVE_FULL.zip  (1709.5 MB)  4668 files
7268a8332867abe55e2aa3ba2ab7da7a22146b3338bf030c48d82d80607da33f  rider-of-the-nine-planes-v12_24_FULL.zip  (405.3 MB)  865 files
b5023609a2fa2f989428d932ead0c4ec0716ee215983aaef2eda5417b716e9fb  riders-of-the-nine-planes-v12_24-win64.exe  (515.6 MB)
b5023609a2fa2f989428d932ead0c4ec0716ee215983aaef2eda5417b716e9fb  dist-desktop/RidersOfTheNinePlanes-v12.24.0-win64.exe  (515.6 MB)
```
