# CLAUDE 12.36 MIDPOINT — the bookmark (opened 2026-11-17 at the 12.35 seal, Claude Opus 5.5)

Read: this, `docs/CLAUDE_BREADCRUMB_v12_35.md` (what 12.35 is, the tail-strike balance measured), `docs/CLAUDE_1235_HANDOFF.md`
(the rotation derivation, the SRD tail facts), `docs/CLAUDE_SURGE_PLAN_1232.md` (seal order, traps).

## DOUGLAS DECIDED (2026-11-17, multiple choice, at the 12.36 open)
- Tail strike: "A real weapon" - raise it so a lash visibly matters (~5-8% of a drake's kills; a wyrm's sweep hurts a crowd behind
  it); measured before/after; the knob restores 12.35.
- Wyrm sweep: "Turn to sweep" - a wyrm pressed on its flanks or rear pivots its tail into them (an AI that brings the sweep to bear).
- Works vs a stone: "Survive 2-3 stones" - a field work takes a few hits; a knob restores today's one-blow kills.
- Also asked mid-12.36: "check perhaps on whether truly adroitly highly skilled compositing of multi-unit modular fortresses was
  fully realized like the correct way" (his 12.24 ask: "super important for when you siamese-the-forts-to-composite-multi-modules").
  He sharpened it: "where the fortresses were supposed to abut the hill formations and mountain formations and have moats that cleanly
  and elegantly follow the multi-module fortresses contours and stuff, and merging the moats with inflowing and outflowing other water
  sources and lakes".
- And: "generally hit other roadmap concerns or anything in breadcrumbs that were promised (aka also handoffs)".
- And (V1224_SOON_CHASM_BRIDGES, now 12.36): "a common and impressive trope is the cantilever bridge that spans like a really deep chasm
  like thousands of feet of precipice, or connects mountain peaks, look into clever varations on this so we have roads in the total war
  map stuff. obviously this is when the overland adjacent map tiles justify it, just like any other situation like that with total war
  interrelations either with roguelike sections OR overland map sections".

- And, "with some nervousness" (2026-11-17): "no matter how bad battles go in total war when theyre back on the overland or the
  roguelike map it feels like their souls number in the retinue didn't go down by the amount of casualties or proportionally in an
  appropriate way, like their battles dont really hurt the faction if they fail except when the cavalier is themsleves killed".
  FIRST in 12.36: trace and MEASURE the casualties' way home (V1236_CASUALTIES_HOME).

## THE AUDIT, read before measuring (2026-11-17, Opus 5.5) - the composite fort on its ground and its water
- `fortcomposite.compose(spec, X, wallZ)` lays every module on a fixed plan TEMPLATE (front row, mid, rear, flanks) and takes the convex
  HULL as the one circuit; it never sees the ground. 12.20 owed "a composite's whole outline strung along a ridge" (never done).
- 12.25 cuts the whole fort, every module of a composite, to ONE level platform; it owed "stepped bays" for a fort too large for one
  level (terraced wards, a ridge-long composite). Never done.
- `fortwater.withDitch` cuts the moat as ONE band 2.2-3.6 in front of the FRONT wall only (|x| <= X): no moat round a composite's
  sides, back or wards; WET everywhere if any field water lies within REACH 15 of the front band; each cell cut 0.12 below its own
  ground (so on a slope its water follows the slope - the plan said "a moat that would have to run uphill is never drawn"); no feeder
  leat, no outflow, no join with a river or lake is laid or drawn. MEASURE each of these before changing anything.

## MEASURED (2026-11-17, `_out/claude-v1236/probe_composite_ground.mjs`, the real makeSiege)
- THE MOAT DOES NOT FOLLOW THE FORT: on every composite (8, 16, 32 works) the ditch covers 24-29% of the outer circuit - 83-90% of
  the front face and NONE of the flanks or the back; no ward of any composite has a moat of its own.
- THE WATER IS ONE FLAG: a lake on the east flank makes the FRONT moat wet (11 off) while the flank facing the lake has no ditch; no
  feeder, no outflow, no join with the lake or river is laid.
- THE FORT DOES NOT ABUT THE HILL: on the slope (the ground falls 15.6 men across the fort) the one level platform CUTS up to 14 men
  deep into the mountain's flank (castrum 13.98, concentric-16 13.92, wasserburg-32 11.45) - a single castrum as much as a composite.

## Next, in order (12.36)
- [ ] T1 V1236_TAIL_WEAPON (Douglas: a real weapon): raise the slap/sweep bite to ~5-8% of a drake's kills; measured before/after.
- [ ] T2 V1236_SWEEP_TURN (Douglas: turn to sweep): a wyrm pressed on its flanks or rear pivots its tail into them; measure sweeps.
- [ ] W1 V1236_WORKS_HOLD (Douglas: survive 2-3 stones): a field work takes 2-3 engine stones; measured with probe_works.
- [ ] F1 V1236_MOAT_RING: the moat follows the WHOLE outer circuit (an offset of the outline), the gate's causeway whole.
- [ ] F2 V1236_MOAT_LEVEL: water lies level - the ring in REACHES held by dams; a reach is wet only where its source can feed it by
      gravity, else dry (the uphill side of a hill fort).
- [ ] F3 V1236_LEAT_AND_SPILL: a feeder leat from the river or lake above, an outflow to the water below; where the ring meets a lake
      or a river the waters JOIN (the lake is the moat there).
- [ ] F4 V1236_ABUT: a fort backed against rising rock - the rock is its wall there (no moat, no ladders), seated against it.
- [ ] F5 V1236_TERRACES: the platform stepped down the fall line (each step <= a limit), the curtain stepped with it, ramps at the
      seams; the cut and fill per terrace measured against today's 14 men.
- [ ] F6 the picture: ring, reaches, dams, leat and spill drawn; stills LOOKED at (an Electron tour).
- [ ] B1 V1236_CHASM_BRIDGES (Douglas): a chasm across the battle field where the overland (or roguelike) neighbours justify it, the
      road carried over it by our own span kinds (cantilevers meeting, a stone arch, a chain bridge, a rock arch, a causeway on piers);
      a bridge to a fort on a peak; the opening camera circling and rising round the far tower (his favourite opening, ours).
- [ ] T3 spikes from the drawn tail tip; T4 the SRD's tail-slappers fielded as monsters wear the tail; L1 the 8-heading stills.
- [ ] Carried: textured shelf heads; the glyph/canvas projection; `disorderUntil`; the hover at high DPR; the shelf gaps.
- [ ] SEAL: stamp -> linecount -> battery (gentle) -> records -> linecount -> ship -> verify_asar -> RAM press.

## Where I am
- 2026-11-17 12:45 (Opus 5.5): 12.36 SEALED - battery 221 ok / 0 not (`_out/battery-v1236`), ship 9/9, probe "12.36.0", verify_asar 125 ok / 0 fail, receipt `_out/release-v12_36.sha256`. Next: `docs/CLAUDE_1237_MIDPOINT.md`.
- 2026-11-17 (Opus 5.5): 12.36 RECORDS WRITTEN after battery 221 ok / 0 not; next: linecount, tools/ship.sh 12.36. Then docs/CLAUDE_1237_MIDPOINT.md.
- 2026-11-17 (Opus 5.5, after the limit reset) THE v1171 RED, MEASURED: one knob at a time off - only V1236_TERRACES restores it. Its siege
  (seed 11722) stands on the March's hills: four terraces, the back abutting the rock (31 rear courses the cliff); the fort holds 174 s
  (one platform: 75 s), the engines bring down every course, and "the wall took" saturates at the wall's total both ways (1,305 of 1,415)
  - the plan's edge cannot show. A saturated measurement, not a weak wall. H14 hold: V1236_H1171 (gate 3 holds the terraces off as it
  holds conform off, V1220_ISOLATE); v1171 green (1185 / 1270). First battery kept at _out/battery-v1236-first-run (220 / 1); re-run.
- RED IN THE 12.36 BATTERY (159/221): v1171_harness exit=1 - "FAIL 3 edge - the gate took 1305.0 without the plan and 1305.0 with it".
  NOT YET INVESTIGATED (usage limit). First suspects, by what 12.36 touched in siege.js/fortwater.js: the ring moat (V1236_MOAT_RING) or
  V1236_WORKS_HOLD changing what reaches the gate in v1171 gate 3. MEASURE before naming a cause: run tools/v1171_harness.mjs with
  WATER.setMoatRing(false), then EMPLACEMENTS.setWorksHold(false), then STEEP.setTerraces(false); whichever restores it is the cause; if a
  newer knob changed what the old gate measures, hold it off around that gate (H14) - never loosen the gate. DO NOT SHIP until green.
- 2026-11-17 (Opus 5.5) USAGE LIMIT MID-SEAL. ALL 12.36 WORK IS APPLIED AND GATED: tools/v1236_harness.mjs OK 12 (pursuit + cost, won field,
  sweep turn, works hold, moat ring, level, terraces, audit sight, terraced storm, chasm field, chasm game + flight). B1 chasm bridges done
  (chasm.js, river.js, game.js; V1236_CHASM_LOOK after the stills). STAMPED 12.36 (graft_v1236_stamp.py; chasm.js in the importmap),
  linecount run, valve_check OK, _out/verify_asar_v1236.py written. BATTERY RUNNING into _out/battery-v1236 (151/221 green at the cut, 0 not).
  RESUME: (1) wait for BATTERY DONE in _out/battery-v1236/SUMMARY (if it died, re-run `bash tools/battery.sh _out/battery-v1236b` and copy
  the green one's dir to battery-v1236); (2) records, drafted in _out/claude-v1236/records/: copy CLAUDE_BREADCRUMB_v12_36.md and
  CLAUDE_1237_MIDPOINT.md into docs/ (fill BATTERY_LINE), add the ROADMAP top entry (from the breadcrumb), the WONDER_HANDOFF_LIVE
  pointer, and an ADDITIVE correction note at the end of docs/CLAUDE_BREADCRUMB_v12_35.md (the tail is 6.5% of the WING's kills, not 1%);
  (3) python tools/linecount.py; (4) tools/ship.sh 12.36 (relay (X/9), red pre-notes); (5) python _out/verify_asar_v1236.py; RAM press.
- 2026-11-17 (Opus 5.5) W1 + THE FORT'S GROUND AND WATER APPLIED. V1236_WORKS_HOLD(+2): every work that fell took exactly 3 heavy blows
  (12.32: 1) - `_out/claude-v1236/probe_works_v1236.mjs`. V1236_TERRACES + V1236_ABUT (`graft_v1236_terraces.py`): per-terrace deepest
  cut wasserburg 3.0 men (one platform 14.1), castrum 1.7 (8.0), concentric-8 1.2 (7.9), -16 1.1 (8.0), wasserburg-32 3.0 (14.5); the
  mountain end abutted (14-21 courses the rock). V1236_MOAT_RING/LEVEL/WATER_WAY (+SPILL_DOWNSTREAM, CARD_WORDS): the ditch on 91-97%
  of a composite's circuit (was 24-29%), the citadel ward's own ditch, 11-13 level reaches, a leat in (26-42 nodes) and a spill out
  (12-51) on river / lake / both, the lake JOINED where the ring meets it (136 nodes). v1221 g8 now measures the ringed moat: the
  storm 53 s and 214 attackers lost (no moat: 42 s, 118). V1236_AUDIT_SIGHT: fortcomposite.audit's inside check was blind (object vs
  number); 240 composites measured, it hid nothing; it can see now. V1236_FORT_CARD. H14: v1225 runs with terraces OFF (it measures
  12.25's one platform; its contact test reaches 0.4 into the next bay) - V1236_H1225. Harnesses selfcheck 233, v1220-1226, siege,
  fortress, v1216 green. NEXT: tools/v1236_harness.mjs, then B1 bridges, then the stills tour, then the seal.
- 2026-11-17 (Opus 5.5) T1/T2 APPLIED: V1236_SWEEP_TURN (`_out/graft_v1236_sweep_turn.py`) + V1236_TAIL_WEAPON (`graft_v1236_tail_weapon.py`).
  MEASURED: the measurement fights (12.34's) field ONE foe company, and this field spaces companies ~6 paces apart: within 8 paces of a
  wyrm in melee every foe stood in front (793 foe-steps, 0 flank, 0 rear) - so a flank attack must be staged to be seen
  (`_out/claude-v1236/measure_flank_sweep.mjs`, three foe companies, one set at 70 deg off a wyrm locked in front): it swings (1 pivot,
  1 sweep a seed; the flanker dead behind, 177 deg); tail kills 12 vs 6-8 with the swing off; the flanker loses 104-113 men in 10 s vs
  60-63. The sweep is now 2.0 s of the wing's melee across the half circle (12.35 0.8); the slap unchanged (6.5% of a drake wing's kills).
- 2026-11-17 (Opus 5.5) V1236_PURSUIT + V1236_DEFEAT_FELT APPLIED (`_out/graft_v1236_defeat_felt.py`, `live/src/pursuit.js`,
  `_out/graft_v1236_felt_fixes.py`). MEASURED BEFORE (`_out/claude-v1236/probe_defeat_aftermath.mjs`, a real Game): a field ends when the
  loser's morale breaks and the runners walk home - a defeat by a host 6x larger cost 26% of the field, a near-even one 27%; the house's
  morale never moved (the board calls sinews.afterField, the player's fields never did); the victor gained nothing; the levy's country
  forgot it. AFTER: the crushing defeat costs 70% (power 30 -> 9, muster 30 -> 7, souls 48 -> 24, spirit 60 -> 50, the country mourns,
  the holding buries its levy's dead, 62 rivals favour -1); the near-even one 36% (power 30 -> 19); a won field rides the foe down and
  lifts the spirit 60 -> 66. FOUND ON THE WAY (a fault since v11.14): a WON field was told "badly beaten from the rout" (the HP rule read
  the twin's forecast) - V1236_FIELD_RULES. CORRECTION to 12.35's record: the tail is 6.5% of a drake WING's own kills (the 1% was the
  army's) - already in Douglas's chosen band; the slap is left as it is. Harnesses v1114, casualties, council_continuity, selfcheck (233)
  green. OWED: sworn lords' oaths cannot yet break after a rout (a new mechanic); the autoresolve twin's plan path has no pursuit.
- 2026-11-17 (Opus 5.5): 12.35 sealed; nothing of 12.36 started.
