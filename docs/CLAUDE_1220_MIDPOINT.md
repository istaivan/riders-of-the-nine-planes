# CLAUDE 12.20 MIDPOINT — the bookmark (opened 2026-11-13 as 12.19 sealed)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1221_MIDPOINT.md` at the seal. Read first: `docs/CLAUDE_BREADCRUMB_v12_19.md` .. `v12_12.md`, `docs/FORT_SITING_RESEARCH_v12_17.md`, the top of `ROADMAP.md`.
Rules: grafts in `_out/v1220/`; do NOT edit packed files while `package_zips.py` runs; write the breadcrumb with the phrase
"appended below at seal time." BEFORE packaging; stage new modules in `_out/` while a battery runs; create new files with an
open that refuses to overwrite ('x'); a new red is re-run alone and measured before it is called anything.

## 12.20 — in order (12.19 did: the rider styled by their earned names; open-field razings reach the ground's holder; a burnt mill idles a season)
- [x] (12.20) V1220_CONFORM DONE - the fort SEATED on its ground + the hug + cliffs + neck ditch (v1220 OK 10; the bending plan was dropped, see the 12.20 breadcrumb). WAS: 1 V1216_SOON_CONFORM geometry (needs a FULL budget): lay fortfoot's courses on the relief by `fortsiting.sitingOf` (contour ring,
      summit keep, spur neck ditch, plateau cliff wall; plain stays square only on the flat); then the composite CHAIN along ridges; LATER water.
      Gates in FORT_SITING_RESEARCH_v12_17.md section 3. A flat field must lay every fort exactly as before.
- [ ] 2 Aura's item 2: the 3D mounts OFF the 80 panes (class body + pane tint + one-read decal; knight seated at 0.74 h) - an Electron tour.
- [ ] 3 V1212_SOON_MASS: levies as a photoreal crowd card per mark (public-domain photo, licence quoted), damage in sixteenths,
      bubbling deaths at killMarks' rate, fractal Essence craters.
- [ ] 4 The contour lines on the MARCH and the plane maps - ONLY when Douglas says go on V1218_SOON_PLANE_CONTOURS (APPROVED, not built).
- [x] (12.20) V1220_SHRINE_FOE DONE (only if you were its foe). WAS: 5 Small, owed by 12.19: the shrine's insult on an open field (12.19 kept it a besieger's - a field has no gate); the
      countryside's own memory of a razing on no one's ground (LEVY anger) - only if Douglas wants it.
- [x] (12.20) MEASURED: v1115 GREEN in a clean baseline battery (199/6) - the seed graft is staged, NOT applied. WAS: 6 MEASURE v1115 test 5: red in both of 12.19's (doubled) battery runs, 19/19 green alone; its casualties are unseeded Math.random
      (harness line 26). Run one clean battery first; if it is red there, seed its mock (nestRngFor) - do not name a cause unmeasured.
- [x] SHIP 12.20 (see CLAUDE_1221_MIDPOINT.md). WAS: SHIP 12.20 (copy `_out/v1219/ship_v1219_prep.py`; full battery; reds vs the known six; linecount; zips; electron; check_portable; seal)

## Known reds carried (pre-existing; proven red on 12.11's own code in 12.12)
fortress 1i · siege 4+5 · v1203 (VERSION pinned to 12.06) · v1206 (12.06 statures) · v1184 + v1194 (the Steam vdf names v12.06).

## Douglas's standing decisions (2026-11-13)
FOOTPRINT: parity (FOOTPRINT_DEPLOY off). RENOWN: horse-icon people = rival cavaliers; orange = flat moderate deed + beasts by count.
Cognomen tallies/fail as ROADMAP V1213_SOON_COGNOMEN. PLANE_CONTOURS: approved, NOT built until he says.

## Where I am
- 2026-11-14: opened at the 12.19 seal. Nothing started. FIRST: THE SURGE PLAN below (Douglas answered its four questions).

## THE SURGE PLAN for 12.20 (written at the 12.19 seal, 2026-11-14, on 12 % left; Douglas: "roadmap what you would like to wire in greater detail ... so when the 26 minutes are up we 'surge'")

**Sizing (this session's data):** a big wired item with harness ~20-25 % of 5 h (12.16, 12.17), a small one ~5 % (12.19's three),
the ship ~7 %. So a fresh 5 h holds THE FORT THAT HUGS THE HILL (A + B below, ~40 %), the RIDGE CHAIN (~15 %), the ship (~7 %), and
a margin. The mounts and THE MASS wait for 12.21: each needs its own tour or asset research.

**The reflection that changes the plan:** the conforming does NOT need a new wall model. `siege.wallAt(S, x)` already reads a per-column
offset table `S.trace = { off: [...], scale }` (V1168_LIE_OF_THE_LAND's sites; plus the `S.arc` bow), and EVERY wall consumer goes
through it: `segAt`, `passage`, `circuitPos`, the overlay, the battle minimap, beastsiege's walkers and flyers, the civil `inside` test,
the deploy. So the fort hugs the hill by writing ONE trace from the one height function (`slopes.heightOf`): everything follows.
The flat-field promise is then structural: no relief, no trace written, the siege is byte-identical.

### 0. First ten minutes
- Start ONE clean battery into a NEW dir (`_out/battery-v1220-base`) as the baseline, and stage the new module in `_out/v1220/` while it
  runs (battery-while-staging). It also measures v1115 in a clean run (bookmark item 6).
- `ls live/src/fortconform.js` before writing (the relief.js lesson); create with an 'x' open.
- Read: `siege.makeSiege` 160-360 (where `trace` / `arc` / `half` are set for sites), `wallAt` 92, `segAt` 416, `circuitPos` 511 (does
  the plaza read PLAZA_DEPTH off `wallAt`?), `fortsiting.sitingOf` 45, `fortcomposite.compose(spec, X, wallZ)` 101, `contours.levelsFor`.

### A. V1220_CONFORM core: `live/src/fortconform.js` + one line in makeSiege
`traceFor(bf, S, siting)` returns `{ off, scale: 1, how }` or null, called in makeSiege after the V1168 site trace, ONLY when
CONFORM_ON (knob + `setConform`, as `slopes.setSlopes`) and the field has relief (`contours.levelsFor` range >= MIN_RANGE .12), and
only where the site wrote no trace of its own (a site's lie of the land stays the site's). N = 24 columns over [-X, X]; the sway D = 6
field units either side of WALL_Z; a 3-tap smoothing so no course kinks more than a segment can bend.
- **contour** (8 kinds): h0 = the height at the gate column; each column's wall z = the crossing of h0 nearest the nominal line, so
  the ring IS a contour line.
- **summit** (22): as contour, at the band just under the local top; the PLAZA moves to the highest ground inside (an `S.plazaAt`
  override if circuitPos reads a fixed depth).
- **plateau** (4): each column's wall on the steepest line within D (the cliff edge); columns steeper than CLIFF are marked
  `S.cliff[k]`: the cliff IS the wall (segment hp x2, no ladders there, reusing V1168's "the ground is the wall").
- **spur** (6): the walls on the steep sides; a NECK DITCH (`S.ditch`, slowing like V1168's rough ground) across the flattest approach
  column band.
- **hillplain** (11): the keep and the gate on the hill (as summit); the composite's wards laid down the foot (12.16's planFor wards).
- **plain** (41) on a slope: not reshaped; the whole fort slides along x (within X/3) to the flattest window. Flat ground changes nothing.
- **terraced** (4): an inner ring a band higher, only if the composite's circuits allow nesting; else as contour, and the terraces go
  to 12.21.
- **water** (17) / **free** (20): untouched (water is 12.21+).

**Gates** (`tools/v1220_harness.mjs`, the real makeSiege and siege.tick):
- G1: all 139 kinds on a FLAT field are JSON-identical with CONFORM on and off.
- G2: contour on a hill: at least 90 % of columns lie within one contour band of h0.
- G3: summit: the plaza is within one cell of the inside's highest point.
- G4: plateau: at least 60 % of columns sit on the steepest line; a cliff column refuses ladders.
- G5: spur: the ditch lies across the flattest approach.
- G6: plain on a slope: footprint height variance falls and the fort never leaves the field.
- G7: the known-red siege gates keep their counts (4 and 1); siege OUTCOMES on fixed seeds (9001, 350311) are measured and REPORTED,
  not tuned away. A fort on a hill should be harder: that is the history (FORT_SITING_RESEARCH s.1).
- G8: an Electron still (adapting `tools/v1218_contour_tour.js`): the wall drawn along the minimap's contour lines.

### B. V1220_RIDGE_CHAIN: the composite strung along the crest
For siting `ridge` (6 kinds), and a capital's composite on ridged ground: the crest per column = argmax heightOf in z within the
defender's half; `fortcomposite.compose(spec, X, wallZ)` already takes the wall as a function, so pass the crest. The chain turns
where the ridge turns.
- Gate: element z within 1 unit of the crest; a flat field composes as 12.16.

### C. SHIP 12.20 (copy `_out/v1219/ship_v1219_prep.py` + `ship_chain.sh`, shift the versions, point the asar check at fortconform.js)

### Douglas's answers (2026-11-14, asked while the 12.19 seal ran)
- HILL FORTS: **stronger, as history.** Cliff columns refuse ladders and the attackers climb into the walls; measure on fixed seeds and
  REPORT; do not tune it away.
- SHRINE ON AN OPEN FIELD: **an insult only if you were its foe**, i.e. you fought against that house on its own ground; not when you
  defended it or the field was a third party's. (A small add to 12.19's `CIVIL.book`: insultOk = !sg && ground is a lord's && that
  lord's side was not yours; harness it in v1220.)
- v1115: **seed its mock** (test-only: the mock `nestRngFor` gets a fixed seed) if the clean baseline battery shows it red again.
- SCOPE: **hill forts + ridge chain** (A + B + the shrine add + ship). Mounts and THE MASS stay 12.21.

### SOON (roadmap only; Douglas 2026-11-14: "roadmap work not real coding yet") - V1219_SOON_WARDEN_POSTS: the red warden as a mini-fort fight
Douglas: "have we determined in better detail exactly what the red warden things -do- on the overland maps when we do defeat them.
look into their origins and maybe make them mini-fort fights too, they dont seem to have any Forces to them like monsters or anything".
**WHAT THEY ARE NOW (read 2026-11-14):**
- ORIGIN: `overworld.js` section 5, "guardians, parked where they are most annoying" (lineage: Heroes of Might & Magic V's adventure-map
  guardians on the good routes, register only). v10.84 recast them as TOLL-WARDENS (`overworld.KINDS.guardian`, the red glyph,
  `#ff5566`): "a red warden posted where a writ still runs". `regard.guardianAccount` is the one account that the hover, the look and the
  fight read; the house is just the nearest town within 9 tiles, or "the open road" if none.
- NUMBERS: 2 + floor(depth/2) wardens a March (40 % chance of one more); toll 3 .. 5+depth essence; ride-down speed 2 + floor(depth/3).
- WHAT THEY DO: shut the tile. You PAY the toll (essence; the towns note "the road was bought, not cleared"), RIDE THEM DOWN (mount
  momentum >= the threshold; +40 x depth score), or SET TO (`game.js` ~7525: ONE momentum-plus-spell check, `regard.guardianSetTo`).
  A win removes it (+55 x depth score), sometimes drops a named artifact (source 'guardian'), and is chronicled. A loss throws you
  (HP lost; "Pay, ride harder, or go around").
- WHAT DEFEATING ONE DOES: `creditRoad('slay')` -> `noteRoadDeed`. The nearby towns hear "the road is clear", and each runs
  `settleTown`, an allegiance tick, so a town may COME OVER to you. That is all. The posting house loses nothing: no power, no
  income, no favour. It never reposts. No men stand behind the stone.
- SO DOUGLAS IS RIGHT: a red warden has NO FORCES: no garrison, no monsters, no field. The set-to is a dice check, not a fight.
**WHAT IT WOULD BECOME (to decide with Douglas, then build):**
1. A TOLL-POST, a real mini-fort: one of fortcraft's small kinds (a stockade gate, a palisade tower, a tollgate barbican; one gate, 0-1
   towers, siege level 0-1), sited by `fortsiting` and hugging its ground (12.20's CONFORM).
2. ITS GARRISON IS THE POSTING HOUSE'S. The nearest town's faction leads to its Great Game lord; the men come from that lord's real army
   scale (a few marks, tiered by depth and the house's power). "The open road" means outlaws (V1175's orange house). On beast-heavy
   ground a NEST may hold the stretch: the garrison is that nest's beasts, with the lore statures, the footprints and the
   beasts-at-the-wall rules (12.12-12.17).
3. SET-TO opens a SMALL SIEGE on the real engine (a short clock, about 180 s instead of 600). Your momentum becomes the charge's
   opening shock, not the whole verdict. PAY and RIDE-DOWN stay exactly as now (gate: byte-identical).
4. CONSEQUENCES: the house loses that road's toll income (a per-season figure through `GreatGame.accrue`) and favour with you
   (you broke its writ). The towns hear it as now. A cleared post REPOSTS after N seasons while that house's writ runs, unless you
   hold the nearest town. Deeds feed RENOWN (deedOf 'post') and perhaps a cognomen ("Portitorum Terror", Terror of the Toll-Takers).
5. GATES WHEN BUILT: pay and ride-down unchanged; a set-to opens a siege whose garrison count is derived from the house's real power;
   the house's ledger is booked once; an open-road warden fights outlaws; a nest-held one fights beasts; repost timing on fixed seeds.
**QUESTIONS FOR DOUGLAS, before it is built:** should riding a warden down stay a free pass, or should the garrison sortie? Should
wardens repost? Should the toll scale with the house's power? Must every set-to be a siege, or only past a depth?

### 12.21 candidates, in order
Aura's 3D mounts off the 80 panes (a tour) · WATER: wet ditches only where the field's river or lake can reach, sea and lake forts ·
terraced rings · THE MASS (PD crowd photo, licence first) · PLANE_CONTOURS only on Douglas's go.
