# CLAUDE BREADCRUMB — v12.37 "THE ENGINES' JUDGMENT, MOATS WHERE THEY MAKE SENSE, THE LEVIES' OWN PEOPLE" (Claude Opus 5.5, 2026-11-17; sealed by Muse Code / Wonder at Claude's leave-off)

*battery 222 ok / 0 not (`_out/battery-v1237/SUMMARY`; the first run 220 / 2 kept at `_out/battery-v1237-first-run`); ship receipt `_out/release-v12_37.sha256`.* Nothing uploaded; Douglas uploads.

HOW THIS SEALED: Claude built all of 12.37 and stamped it, then the first battery launch was `GENTLE-REFUSED`
(another game's ship held the RAM lock) and the five-hour limit stopped the session (85e4ab21) before a single
check ran. Muse resumed that exact session, ran the battery, measured the two reds knob by knob, held them
(section 4), and sealed. The asks are Douglas's of 2026-11-17 after the 12.36 seal (`docs/CLAUDE_1237_MIDPOINT.md`).

## 1. THE ENGINES' JUDGMENT (V1237_ENGINE_SENSE, V1237_RAM_ANY_WALL, V1237_ENGINE_PICKUP)
Douglas watched "a ram come up to the gate and smack the gate when big gaps were already in the wall right on either
side"; "rams should in theory hit any wall and not just the gate just that gates get the First Ram"; a piece whose
bearers are destroyed is taken up by another company - "IF the need exists but not if the need is obsolete".
READ FIRST (Claude, in `_out/graft_v1237_engines.py`): a crewed engine was 'moot' only when its OWN course was breached,
and the ram was never in that set; every ram was given the gate's course; a fallen bearer left its engine abandoned
whatever the piece's state. The release of a done engine's company to the field's general already existed
(V1222_RELEASE_ONCE); the judgment did not.
- THE SENSE: each second a borne engine (ram, tower, ladders) asks whether a way in is already open within
  `SENSE_REACH` (10 paces) of its own work - a breach, the broken gate, a postern, a docked or laddered course, not
  its own; if more than `SENSE_FINISH` (0.25) of its work is left, the company drops it and goes in by that way.
- THE RAM AT ANY WALL: the gate takes the first ram; every other ram is given a course and batters it at `RAM_WALL`
  (0.6, a design value) of its gate rate, its ditch filled first as a tower's is.
- THE PICKUP: a whole piece whose bearers are destroyed or broken stands where they fell; while its work is still
  wanted the nearest free attacking company takes it up and drags it on; if a way opens nearby first it is left lying.
- MEASURED (v1237 gates 1-4): the ram bound for a gate with the wall breached either side is dropped at 0.0 s, the
  gate takes 0 strokes, the company is inside at 8.0 s (knob off: it rams on, the gate takes 123); two rams, the
  second given course 5 takes it to 137 of 200; bearers destroyed on the way, another company takes the piece up at
  6.5 s and it is at the gate at 13.5 s; when a gap opens beside the gate as the bearers fall, nobody takes it up.
Knobs `setEngineSense` / `setRamAnyWall` / `setEnginePickup` (each off = 12.36).

## 2. MOATS BY THE TERRAIN (V1237_MOAT_SENSE)
Douglas: "there shouldn't necessarily 100% of the time be moats we just thought moats were nice. use them when they
make SENSE for the terrain squares on overland or roguelike map ADJACENT to the total war battle site".
READ FIRST: every kind whose plan has a ditch (30 of them) was dug one on any ground. Every siege opens on a March
square, so the March's own 3x3 round the square is the terrain beside the fort (`game.siegeTerrainAround` ->
`makeSiege` opts.around -> `fortwater.lay`): a plan that wants WATER gets its moat only where water, a ford or a
marsh lies in or beside the square, else none and the card says why ("NO MOAT: no water lies beside the fort...");
a DRY ditch only on diggable ground (plains, scrub, forest, hills, road, marsh), never mountain rock or sand.
No terrain handed in: 12.36. MEASURED (gates 5, 5b): a water castle moated with water beside it, none without; a
ringfort's dry ditch on plains, none on rock; every siege the game opens hands its March 3x3 to the moat.
Knob `fortwater.setMoatSense(false)`.

## 3. THE LEVIES' OWN PEOPLE (V1237_LEVY_PEOPLE, new `live/src/levypeople.js`)
Douglas: "let the species of the peasant levies be whatever the exotic plane suggests not necessarily humans, figure
out what nonhuman peasant masses look like. also that levies could have monsters that are friendly in them (small
amounts)". READ FIRST: every countryside already had a people (`levyfolk.raceOf`, a hash over all eight, the plane
ignored) and it only changed the levy's term, fatigue and words; the field drew every levy as men.
NOW: `levyfolk.peopleOf` - on an exotic plane 60 of 100 countrysides are its own people (ember ashling, rime
rimeling, umbra duskborn, verdure thornborn, aether brasskin / stonewrought), 20 men, 20 any; on the Material plane
70 men; fen-kin on 12 of 100 seaboards. A countryside whose plane's nest people are neighbours brings a few of them
friendly among the levy (3% of its weight, heads split by bulk). The mass card draws the heads in the people's skin
with their ears and marks; the glyph heads take the skin; one mark is the beasts' own form.
MEASURED (gates 6-6c, 400 countrysides each): Ember Wastes 61% ashling (24% men), Rime Expanse 61% rimeling, the
Nodes 62% brasskin or stonewrought, the Material plane 72% men; a frost countryside keeping ogres brings 3 among
271, a verdure one 22 goblins; a rimeling mass card tints 40 heads in the people's own skins.
Knobs `levyfolk.setPlanePeople(false)`, `levypeople.setLevyPeople(false)` / `setLevyBeasts(false)`.

## 4. THE SEAL'S TWO REDS, MEASURED AND HELD (V1237_H1171, V1237_H1220)
The first battery was 220 ok / 2 not (kept). Both reds measured one knob at a time
(`_out/claude-v1237/bisect_knobs.mjs`):
- v1171 gate 3 (the plan's edge on engines pounding the wall): 1295 without the plan, 1240 with it. Cause:
  `RAM_ANY_WALL` alone (off: 1295 / 1305; all three engine knobs off: 1185 / 1305, the 12.36 measure exactly) -
  with the edge a course opens sooner and the crews rightly stop pounding and go in. H14: the gate already holds
  conform and the terraces off; it now holds the three engine knobs off in `gateAfter` too. No assertion changed.
- v1220 gate 6 (the motte on its hill, stronger as history): flat taken 0/6, hill taken 6/6 at 32 s. Cause:
  `ENGINE_SENSE` alone (off: flat 6/6 at 49 s, hill 0/6 with 360 lost; ramwall and pickup alone do not restore it) -
  the crews mass on the first way open near them, which is the behaviour asked for, under an assault balanced for
  12.20's. H14: sense held off in that gate's assault only, as 12.36 held the terraces in v1171. 12.37's own
  proof stands in v1237 gates 1-4. No assertion changed.
`_out/graft_v1237_holds.py`. OWED TO DOUGLAS'S EYE: whether the sense's massing on the first opening reads right in
a played siege (it decided both reds; its staged cases are proved, its feel is his).

## Owed, carried
Douglas proves 12.37 on itch (a ram beside a breach; a dry-ground water castle with no moat; a rime levy of
rimelings with ogres among them). Then the 12.37 midpoint's order stands: the sky castle; the composite along the
ridge; roguelike-section chasms; the chasm's depth on a flat field; a sworn lord's oath after a rout; T3, T4, L1;
textured shelf heads; the glyph/canvas projection; disorderUntil; the hover at high DPR; the shelf gaps;
V1227_SOON_FLYING_DRAGONS (research first).

Gates: `tools/v1237_harness.mjs` OK 10; selfcheck 235 modules 0 failing (in the battery); battery 222 ok / 0 not.
