# CLAUDE BREADCRUMB — v12.23 "THE MASS" (Claude Opus 5.5, 2026-11-14)

*Douglas: "we only used 41% go ahead and do almost 1.5X what you did just now, for the next version and ship". Read
`docs/CLAUDE_1224_MIDPOINT.md` (the bookmark: THE GROUND AS STEEP AS MEDIEVAL 1 leads 12.24), then this file, then
`docs/CLAUDE_BREADCRUMB_v12_22.md` .. `v12_12.md`, then the top of `ROADMAP.md`. 12.22 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.23 is (every item gated in `tools/v1223_harness.mjs`, OK 7)
1. **V1223_MASS - the levies as a photoreal crowd** (Douglas: "vaguely medieval ... not 20th century"; "renaissance faire ... re-enactors";
   "a custom slicer so that the peasants look like they're uniformly marching in ranks ... reminiscent of how dps cortex helped with fizz &
   grind"; "keep the old low-tech animations ... in a hybrid with the photorealism"; "half-raster the bottom with cues from the top half like
   a skin that goes over their procedural locomotion ... medieval leggings/pants/trousers/boots"). THE SOURCES: two CC0 1.0 photographs from
   Wikimedia Commons, both by Ypsilon from Finland - "Crowds at 2025 Turku medieval market" and "Turku medieval market 2022 4" (re-enactors
   and visitors in period dress), the licences checked and quoted in `live/src/massdata.js` MASS_SOURCES. (A US Air Force crowd page was
   tried first; its site refused automated reads and was not evaded.) THE SLICER `tools/masscard.py` (`--check` / `--force`): in two bands of
   each photo it finds faces as YCbCr skin blobs (area 40..450, the face in the band's upper half only - measured: lower blobs were arms
   and hands), rejects canopy and paving, de-duplicates by overlap (76 found, 40 placed), and cuts each figure's head and torso as a 32x44
   tile: a silhouette, a RELIEF (luminance to normals, Lambert lit, 40 % of the colour kept) and a LEG SKIN made from the figure's own lower
   cloth with folds, the boots from its shadows. 4 ranks x 10 files, seeded (1223); the atlas `live/assets/mass/mass-atlas.png`, its
   SHA-256 in the data. THE CARD (`live/src/mass.js`): a levy (kind 4 or the levy job) of 500 men or more is a MASS; each mark is a card of
   40 figures in ranks, each figure the OLD sprite cell (the low-tech walk, before Aura's 3D figures) with the leg skin laid over its
   legs (source-in, multiply 0.35, grey), the photo torso above (lifted 0.2 toward white - measured too pale/too faint first), cached by
   state (a second frame is a hit, cap 240). Before the atlas loads, or headless, nothing is drawn and the sprites stand. An Essence blast
   on a mass carves a seeded fractal crater (bf.spellMarks) with smoke; a bubble of deaths is capped at 6 a mark.
2. **V1223_PROPORTIONAL - one bloody figure per share dead** (Douglas: "if theres 50 figures and you have 250,000 people, one is bloody
   when 5,000 are dead ... work it out"). A figure is men0 / (marks0 x COUNT) men; killMarks already keeps marks = ceil(marks0 x men/men0)
   (every mark whole but the last), so the last card loses one more figure per share dead and its next figure is BLOODY past half a share;
   a card empties exactly when killMarks takes its mark. Gate 1, on the real killMarks: 250,000 men in 18 marks, 347.2 men a figure -
   0.4 shares 40, 0.6 40 bloody, 1.0 39, 1.6 39 bloody, 2.0 38; gate 2: a 300,000 levy on the real makeField is 18 cards, never more.
3. **V1223_WOUNDS - every body by its share** (Douglas: "the same proportionalizing of damaged appearance for ... the fancy 3D model type
   of troop types ... and monster enemies too"). `live/src/wounds.js`: a company's wounds are on its PARTIAL mark only, by that mark's
   loss; a single body (an Edge beast, a monster) bleeds by its hurt (men/men0); seeded splashes, at most 5. Wired at 7 painter sites
   in game.js: the old sprites, the 3D models, the staged squads, the gesture poses (hBody x menTall), the monsters (hPx x 3), the
   creatures, the mounts (hPx x 1.6).
4. **V1223_RELIEF_GROUND - the ground in 3D** (Douglas, critical: "the GROUND in total war isn't curved like the contours ... im not
   seeing it in 3D on the battle space"; "the rockyness or not of steep mountains and hills, the geologics (and their planar exotic
   analogues)"). MEASURED in game.js: paintFieldRaster painted the ground as FLAT screen bands; only the wire, the units and the minimap
   followed the heights. `live/src/fieldrelief.js`: the field's one height function (bf.ground.at x bf.g.relief) as a 34 x 36 mesh drawn
   far to near, each quad lit by its own slope and fogged, COLOURED BY GEOLOGY per arcana (10: granite and grass, basalt and cinder, ice
   rock under snow, slate, crystal, salt crust, loess and sandstone, wind-cut stone, bone, brass ore) - rock on a steep grade (0.18-0.45),
   scree then the peak on high ground. A flat field (under contours.MIN_RANGE) paints nothing new: its old bands, exactly.
   THE STEEP PROOF (`tools/v1223_steep_tour.js`, a lowland square with 15 mountains in its 5x5 overland neighbourhood): relief only 2.56.
   MEASURED WHY THE GROUND IS TAME: GEOM.field relief is 1.7 field units and a man (manH) is 1.4 - the field's whole height range is
   about 1.2 men tall (1.8 beside mountains). Douglas: "give it the same sensitivity of medieval total war 1 and shogun 1"; "make it
   possible to be as steep as the most radical slope possible in the level editor OF, medieval 1". That changes every slope physic
   (charge, range, mask, hold, the crest, the forts' seat), so it LEADS 12.24, measured (see the bookmark). No published figure for
   Medieval 1's steepest editor slope was found (web, 2026-11-14); the nearest published number is Creative Assembly's later Warhammer
   heightmap tool, where ground over 45 degrees becomes impassable.
5. **V1223_KNOWN_SIX - the four stale pins** (Douglas: "fix all six"). Test and config only: v1203 1b now asserts the screens version IS
   the package's; v1206's kobold check accepts the body 12.07 gave them at the 12.12 lore stature; steam/app_build.vdf's depot desc names
   the current version (re-run after every stamp). v1206 is still red further on ("gnolls card counts the warband" - more 12.06 pins);
   the two real wall-geometry gaps (siege 4/5: companies inside unbroken stone; fortress 1i: a breach in the return not used as a way in)
   are NOT yet fixed - carried, to be measured first.

## Knobs (the previous version stays reachable)
MASS.setMass(false) - the sprites as 12.22. WOUNDS.setWounds(false). RELIEFG.setRelief(false) - the flat bands as 12.22.

## Verification
`v1223 harness OK 7` · full `tools/battery.sh _out/battery-v1223`: **BATTERY DONE 205 ok / 4 not** (209 harnesses): the known reds fortress 1i, siege 4/5, v1206 - and ONE NEW RED, screens 66af "the raster wash asked for no art at all". MEASURED: the new mesh returned before the tile-art wash, so a hilly field lost its plane's tile art. FIXED (`graft_v1223_relief_art.py`, V1223_RELIEF_ART): the mesh WEARS the art - each quad draws the plane's floor tile (its rock tile on steep or high ground) at the wash's alpha; screens re-run alone: green. v1203, v1184, v1194 green (were three of the known six). Stamped AFTER the battery; the version-asserting harnesses re-run: v1223 OK 7, v1203 OK 34, v1184 OK, v1194 passed (after the line count), v1132, v1219 OK 9. PLAN v12.23: itch 751 · FULL 864 (6 bundles holding 1,139) · ARCHIVE 4,661.

## Grafts and tools (`_out/v1223/`)
graft_v1223_mass.py · graft_v1223_wounds.py · graft_v1223_relief_ground.py · graft_v1223_known_pins.py · graft_v1223_relief_art.py (+ live/src/mass.js, wounds.js,
fieldrelief.js written whole; live/src/massdata.js and live/assets/mass/mass-atlas.png generated by tools/masscard.py) ·
tools/v1223_harness.mjs · tools/v1223_mass_tour.js (stills `_out/v1223/tour`, `tour2`) · tools/v1223_steep_tour.js (`_out/v1223/steep`,
`tour3`) · the source photos in `_out/v1223/mass_src`.

## Seal
Receipt `_out/release-v12_23.sha256`, sealed 2026-11-14:
```
e84243f46531b7a4071a07703efa9702c185f8b9fd1b1ec11cf2a71151501b7e  rider-of-the-nine-planes-v12_23-itch.zip  (371.3 MB)  751 files
f3f731e3aa473f4286ae4a384820ba34f3d017fb79daabdbcc4abd50ae53cafe  rider-of-the-nine-planes-v12_23-win-unpacked.zip  (604.8 MB)  196 files
3a09f814417296d74e694af932947c7af40f7d401a37b8dd6b4ffc01dac33c1b  rider-of-the-nine-planes-v12_23_ARCHIVE_FULL.zip  (1709.5 MB)  4661 files
8113e717ec50a43100706a061b62183534d25b81c198fc79d6a1ea16bf5e94c8  rider-of-the-nine-planes-v12_23_FULL.zip  (405.2 MB)  864 files
97173419f80e347b79d516e1c2570e5eff02542cfceb2e8c9f718969858c0bdc  riders-of-the-nine-planes-v12_23-win64.exe  (515.6 MB)
97173419f80e347b79d516e1c2570e5eff02542cfceb2e8c9f718969858c0bdc  dist-desktop/RidersOfTheNinePlanes-v12.23.0-win64.exe  (515.6 MB)
```
