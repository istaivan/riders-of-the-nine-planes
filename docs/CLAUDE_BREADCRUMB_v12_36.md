# CLAUDE BREADCRUMB — v12.36 "THE PAIN OF THE FIELD, THE FORT ON ITS GROUND, THE BRIDGE OVER THE CHASM" (Claude Opus 5.5, 2026-11-17)

*battery 221 ok / 0 not (`_out/battery-v1236/SUMMARY`); ship receipt `_out/release-v12_36.sha256`.* Read `docs/CLAUDE_1237_MIDPOINT.md`. Nothing uploaded; Douglas uploads.

Douglas, 2026-11-17, at the open: "with 91% left do the entirety then of 12.36 vigorously. draw a bit more on the playbooks"; then, mid-version,
"generally hit other roadmap concerns or anything in breadcrumbs that were promised"; "check perhaps on whether truly adroitly highly skilled
compositing of multi-unit modular fortresses was fully realized like the correct way" - "where the fortresses were supposed to abut the hill
formations and mountain formations and have moats that cleanly and elegantly follow the multi-module fortresses contours and stuff, and merging
the moats with inflowing and outflowing other water sources and lakes"; the cantilever bridge "like thousands of feet of precipice, or connects
mountain peaks ... roads in the total war map stuff ... when the overland adjacent map tiles justify it" (and his fondness for an opening where
the view circles a tower over its bridge, rising); and, "with some nervousness": "no matter how bad battles go in total war when theyre back on
the overland or the roguelike map it feels like their souls number in the retinue didn't go down ... their battles dont really hurt the faction
if they fail" - "if not then we'd better make the pain FELT". His multiple choice at the open: the tail "a real weapon", wyrms "turn to sweep",
works "survive 2-3 stones".

## 1. THE PAIN OF A LOST FIELD (V1236_PURSUIT, V1236_DEFEAT_FELT, V1236_FIELD_RULES)
MEASURED FIRST on a real Game (`_out/claude-v1236/probe_defeat_aftermath.mjs`: booted, a house raised, a host met, the real field fought to its
end, combatLeave): a field ends when the loser's morale breaks and the men who run walk home. A defeat by a host SIX times larger (43,762 against
7,044) cost 26% of the field - the same as a near-even defeat (27%). The house paid for that quarter (power 30 -> 22) and nothing else: its
morale never moved (the board's own fields call sinews.afterField; the player's never did), the lord who won gained nothing, the levy's
country forgot it. So Douglas's feeling was right, and measurable: no matter how bad, a lost field cost about a quarter.
- **THE PURSUIT** (new `live/src/pursuit.js`): when a field is decided the victor's standing companies ride down the loser's - horse and
  flyers hardest, foot barely, engines not at all; a broken company in disorder, an unbroken one falling back in order far less; the loser's
  own unbroken horse screens the rest; a siege's beaten attackers fall back under the wall, a garrison whose walls are taken has nowhere to
  run. Either side (a won field rides the foe down). Knob `setPursuit(false)`.
- **THE COST, FELT** (`game.feelTheField`, `levyfolk.mourn`): the share of the field counted to 0.9 (was capped at 0.6); the house's power
  falls with it to at most 0.7 of itself (was 0.35); the house's morale and streak by sinews.afterField - the board's own function - and the
  victor's too; the country whose levy died MOURNS it (its morale, anger, and its regard for the house); the holding it was raised from buries
  its levy's dead from its hearths (one able man in five of its souls marches); a house that lost half its field is seen to bleed by every
  rival (favour -1). One line says it all ("THE COST OF THE FIELD: ..."). Knob `setFelt(false)`.
- MEASURED AFTER (v1236 gate 2): the 6:1 defeat costs 70% of the field (12.35: 26%), power 30 -> 9 (12.35: 30 -> 22), spirit 60 -> 50, 62
  rivals' favour -1, the levy's country's regard -18; a near-even defeat 36% (power 30 -> 19); a won field rides the foe down (166 more) and
  lifts the spirit 60 -> 66.
- **FOUND ON THE WAY (a fault since v11.14), V1236_FIELD_RULES**: a WON field was told "You emerge badly beaten from the rout" and lost HP
  as a rout (42 -> 35) - the HP rule read scene.plan.winner, the battle twin's FORECAST. The live field's own result rules now ("bloodied",
  42 -> 38).
- OWED: a sworn lord's oath cannot yet break after a rout (a new mechanic); the autoresolve twin's plan path has no pursuit.

## 2. THE TAILS (V1236_SWEEP_TURN, V1236_TAIL_WEAPON) - and a correction to 12.35's record
- CORRECTION: 12.35's breadcrumb said the tail kills "1.0-1.2% of the foes it kills". That was the share of the whole ARMY's kills. Of the
  drake WING's own kills (`_out/claude-v1236/measure_tail_v1236.mjs`, the melee loss split among the companies pressed on each foe) the slap
  is 6.5% (wyrm 5.9%) - already inside the 5-8% Douglas chose. The slap is left as it is. (The question I put to him rested on the wrong
  share; he chose by the band, and the band is met.)
- MEASURED: within a wyrm's sweep reach in melee every foe stood in FRONT (793 foe-steps, 0 flank, 0 rear) - this field spaces companies ~6
  paces apart and 12.34's test fight fields ONE foe company. So THE SWING: a wyrm pressed by a foe more than 45 deg round swings its tail to it
  (its heading set so that foe is behind it; the field's own steering turns it back within half a second) and sweeps. Proved on a staged flank
  attack (three seeds): one swing and sweep each; the flanker loses 104-113 men in 10 s against 60-63 with the swing off. The sweep now
  strikes as 2.0 s of the wing's melee across the half circle (12.35: 0.8). Knobs `setSweepTurn(false)`, `setTailWeapon(false)`.

## 3. THE WORKS HOLD (V1236_WORKS_HOLD, +2)
12.32 measured every work falling to ONE engine stone from full health. Now one engine missile takes at most 0.4 of a work's strength (two
stand, the third brings it down). A second engine road (bolts at works) was found by the measurement and capped too. MEASURED (v1236 gate 5,
12.32's storms): 11 works fell, each after exactly 3 heavy blows; knob off, 24 of 25 fell to one. The siege harnesses unchanged.

## 4. THE FORT ON ITS GROUND AND ITS WATER (the audit Douglas asked for)
MEASURED FIRST (`_out/claude-v1236/probe_composite_ground.mjs`, the real makeSiege): (a) the moat covered 24-29% of a composite's circuit -
the front face only - and no ward had one; (b) the water was one flag: a lake on the flank made the FRONT moat wet and left the flank facing
it bare; no leat, no outflow, no join; (c) on a slope that falls 15.6 men across the fort, 12.25's ONE level platform cut up to 14 men deep
into the mountain; and 12.20's "composite strung along a ridge" and 12.25's "stepped bays" were owed and never built.
- **V1236_MOAT_RING / V1236_MOAT_LEVEL / V1236_WATER_WAY (+SPILL_DOWNSTREAM, CARD_WORDS)** (`fortwater.js`, laid once onto a half-pace grid):
  the ditch runs before the front and on round the flanks and back, and round a composite's citadel ward inside; water lies LEVEL in reaches
  (one per terrace, else by its run), each wet only where it can be dug down to its source's surface, else a DRY ditch above it; a LEAT cut in
  from the nearest water and a SPILL out to water downstream; where the ring meets a river or a lake the two are ONE water. MEASURED (gates 6,
  7): the ditch on 95-96% of 8/16/32-work circuits (12.35: 31%); by a river every reach wet, a leat in (42 nodes) and a spill out (42); the
  citadel's own ditch; beside a lake the ring JOINS it (148 nodes); on a field rising behind the fort 6 reaches wet and 5 dry above the river.
  v1221 gate 8 now measures the ringed moat in a storm: 53 s and 214 attackers lost (no moat: 42 s, 118). Knob `setMoatRing(false)`.
- **V1236_TERRACES + V1236_ABUT** (`steepground.fortSeat`): a fort whose ground falls more than two men stands on TERRACES down its fall
  line, each levelled to its own ground, the steps at course joints carrying no tower, gate or plaza (the curtain steps bay by bay); an END
  terrace whose own ground falls more than four men and stands above its neighbour is the MOUNTAIN - not cut; the fort abuts it and its
  courses are the rock (the cliff rule). MEASURED (gate 8): deepest cut per terrace castrum 1.67, wasserburg 3.0, concentric-16 1.14,
  wasserburg-32 2.94 men (one platform 6.6-11.4); every course level on its own footing to the one-node stair at each joint (the steep
  ground's 0.5-pace lattice), towers, gate, plaza 0 fail; 1-2 courses abut the rock. Knob `setTerraces(false)`. H14: tools/v1225_harness.mjs
  runs with terraces OFF (it measures 12.25's one platform, its contact test reaching 0.4 into the next bay) - V1236_H1225.
  THE FIRST BATTERY WAS 220 / 1 (kept, `_out/battery-v1236-first-run`): v1171 gate 3 (the plan's edge on the engines) saw the wall take
  1,305 with the edge and without. MEASURED one knob off at a time: only the terraces restore it - its siege on the March's hills stands on
  four terraces with its back abutting the rock (31 rear courses the cliff), holds 174 s instead of 75, and the engines bring down every
  course before it falls: the measurement saturates at the wall's own total. Not a weak wall (the fort holds more than twice as long). H14:
  V1236_H1171 holds the terraces off in that gate as it already holds conform off (V1220_ISOLATE); v1171 green (1185 / 1270).
- **V1236_AUDIT_SIGHT**: fortcomposite.audit's "every ward inside the circuit" compared fortfoot.nearest()'s OBJECT to a number - never true,
  so it never counted. Measured on 240 composites: it hid nothing (the hull holds every module). It sees now (gate 9).
- **V1236_FORT_CARD**: the siege keeps the ring's record; the card says the fort stands on its terraces and abuts the mountain.
- OWED: the composite strung along a RIDGE (its outline still a template hull: compose() never sees the ground); siege engines on terraces
  (they move); the sky castle on its peak with the bridge to its gate (V1225_SOON_SKY_CASTLE).

## 5. THE BRIDGE OVER THE CHASM (V1236_CHASM_BRIDGES, V1236_CHASM_LOOK)
New `live/src/chasm.js` + `river.js` (a chasm is a river with no water and no ford) + game.js. WHEN the March justifies it: a ROAD between two
MOUNTAINS (a gorge), or the brink of the UNMADE (thousands of feet of nothing). THE FIELD: a cleft 6 paces wide carved to the bottom; the
SPAN its only way, one company wide, at its own pace - five of our own: cantilevered arms meeting over the drop (the trope), a keystoned
stone arch, a planked chain bridge that sways (pace 0.7), the mountain's own rock arch (0.9), a causeway on piers as tall as towers; a TOWER
at the far bridgehead. THE OPENING FLIGHT: the camera circles the far tower and climbs (about one turn in 7 s, aimed at the tower); any key
takes the view back. MEASURED (gates 11, 12): five spans fought to the end (13-18 s), 674 company-steps crossed on the spans and 0 in the
cleft off them; on a real Game a road between two mountains is a gorge (a river square is not), the battle opens over the span with the
flight (2.59 rad round the tower, climbed 6.1), and ends with the view it had.
LOOKED AT (`_out/claude-v1236/shots2/`, an Electron tour, tools/v1236_tour.js): the chasm reads as a dark gorge across the field with the
far tower and its span; the first still showed the deck as a fat stroke (a brown slab) and the flight looking at the ground short of the
tower - both fixed (V1236_CHASM_LOOK: the deck a plank with rails; the pitch aimed at the tower). NOT LOOKED AT WELL: the span from the side
(my tour's hand-set camera ended up under the ground's columns - a tour artifact, not measured as a game fault); the moat ring and the
terrace steps are not distinguishable at the tour's distances (their proof is the gates). OWED: roguelike-section chasms (the plane maps);
the chasm on a flat field is shallow in the mesh (its depth is the dark fill), deep only on steep ground.

## Owed, carried
T3 the spikes from the drawn tail tip; T4 the SRD's tail-slappers fielded as monsters; L1 the 8-heading stills; textured shelf heads; the
glyph/canvas projection; disorderUntil; the hover at high DPR; the shelf gaps; V1227_SOON_FLYING_DRAGONS (research).

Gates: `tools/v1236_harness.mjs` OK 12; selfcheck 234 modules 0 failing (before the battery); battery 221 ok / 0 not.
