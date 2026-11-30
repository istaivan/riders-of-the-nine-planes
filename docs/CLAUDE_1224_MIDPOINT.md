# CLAUDE 12.24 MIDPOINT — the bookmark (opened 2026-11-14 as 12.23 sealed)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1225_MIDPOINT.md` at the seal. Read first: `docs/CLAUDE_BREADCRUMB_v12_23.md` .. `v12_12.md`, `docs/PLANE_PHYSICS_SIEGE_v12_22.md`, the top of `ROADMAP.md`.
Rules: grafts in `_out/v1224/`; do NOT edit packed files while `package_zips.py` runs; write the breadcrumb with the phrase
"appended below at seal time." BEFORE packaging; stage new modules in `_out/` while a battery runs; create new files with an
open that refuses to overwrite ('x'); ONE battery at a time; a new red is re-run alone and measured; Bash heredocs eat
backslashes (write code with the Write tool); Pillow is in the user site-packages (no `python -I`).

## DOUGLAS ON THE GROUND (2026-11-14, word for word where quoted)
- "we have our contours but the GROUND in total war isn't curved like the contours ... im not seeing it in 3D on the battle space which
  is critical" - 12.23 drew the mesh (V1223_RELIEF_GROUND); the heights it draws are still tame.
- "the 3x3 or 5x5 adjacent terrain text representations should all feed into and be supersedent of the height map which should merge
  beautifully and be subordinate to the cues from the data of the overland map"; "your seeding should create truly non-repeating
  playability value in the micro variation of the ground but ... 'well theres mountains in the next square' should on a macro level
  still mean theres a steep hill going up to that mountain".
- "give it the same sensitivity of medieval total war 1 and shogun 1"; "make it possible to be as steep as the most radical slope
  possible in the level editor OF, medieval 1".
- MEASURED (12.23): GEOM.field relief 1.7 field units, a man (manH) 1.4 - the whole field's height range is ~1.2 men; beside 15
  mountains (tools/v1223_steep_tour.js) 2.56 (~1.8 men). No published figure for Medieval 1's steepest editor slope was found
  (web, 2026-11-14); the nearest published number: CA's later Warhammer heightmap tool marks ground over 45 degrees impassable.

## 12.24 — in order (12.23 did: THE MASS; one bloody figure per share; WOUNDS on every body; the ground in 3D; the four stale pins)
- [x] (12.24) V1224_STEEP DONE for open March fields (v1224 OK 10); forts on steep ground carried (V1224_SOON_FORT_ON_SLOPE). WAS: 1 V1223_SOON_STEEP_GROUND - THE GROUND AS STEEP AS MEDIEVAL 1. (a) Hills tens of men tall: the relief scale raised by the
      overland terrain (plains low, hills a real hill, a mountain square a mountainside), a knob (setSteep) keeps 12.23 reachable.
      (b) The grade may reach SHEER: a cliff face, impassable past a grade (start 45 degrees, measured), drawn as rock. (c) The
      overland 5x5 COMMANDS the macro form (battleground.reachGround maps the ids - verify the field rises toward a neighbouring
      mountain and falls toward water), the plane's seeded micro variation subordinate (this IS PLANE_CONTOURS, Douglas's rule).
      (d) A hill HIDES what is behind it (the mesh is far to near; units are drawn after it - occlude by the ridge line). (e) Measure
      every slope physic's fallout (slopes.js CHARGE/RANGE/MASK/HOLD/CREST; the fort seat; siege gates; the census; v1168 v1171
      v1217 v1220) before and after, and a steep-tour still that SHOWS a steep hill beside the mountains.
- [ ] 2 THE KNOWN SIX, the rest: v1206's further 12.06 pins ("gnolls card counts the warband" next); siege 4/5 (companies inside
      unbroken stone) and fortress 1i (a breach in the return not used as a way in) - MEASURE, then fix.
- [ ] 3 MASS owed: the frame cost of a war-scale field with masses vs 12.12; the bubbling count vs killMarks over a second; the
      mass on steep ground (cards follow the slope).
- [ ] 4 V1222_SOON_PLANE_SIEGE (docs/PLANE_PHYSICS_SIEGE_v12_22.md section 3). 5 CONFORM owed. 6 MOUNTS owed.
- [ ] 7 V1219_SOON_WARDEN_POSTS - answered (see CLAUDE_1223_MIDPOINT.md): build when the list reaches it.
- [x] SHIP 12.24 (see CLAUDE_1225_MIDPOINT.md). WAS: SHIP 12.24 (copy `_out/v1223/ship_v1223_prep.py` + `ship_chain.sh`; one battery; reds vs the known reds; linecount; zips; electron; seal)

## Known reds carried
fortress 1i · siege 4+5 (counts 4 and 1) · v1206 (12.06 pins past the kobolds). v1203, v1184, v1194: fixed in 12.23 (stale pins).

## Douglas's standing decisions
FOOTPRINT parity. RENOWN: horse-icon = rival cavaliers. Hill forts STRONGER (measured). Shrine on an open field: only if you were its
foe. v1115: seed only if red in a clean battery. Old builds moved by Douglas for space. Siege engines 5 -> 17; sappers dig, mines
blow; every way in is any company's. THE MASS from CC0 re-enactor photographs (Turku medieval market). The ground: Medieval 1's
steepness, the overland commanding, the seed subordinate.

## Where I am
- 2026-11-14: opened at the 12.23 seal. 12.24 did the steep ground, feet on the drawn surface, pads under buildings, the lean, the glyph ray and the reusable contact test; items 2-7 untouched; shipped at Douglas's word.
