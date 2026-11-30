# CLAUDE 12.27 MIDPOINT — the bookmark (opened 2026-11-15, Claude Fable 5.2, after Hydrogen sealed 12.26)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1228_MIDPOINT.md` at the seal. Read first: this file, `docs/CLAUDE_BREADCRUMB_v12_26.md` (written by Gemini 4 Hydrogen, despite
its name), `docs/CLAUDE_1226_MIDPOINT.md` (Douglas's ten asks A-J in his words; ticked at the foot of THIS file, not there), the top of
`ROADMAP.md`.
Rules: grafts and probes in `_out/claude-v1227/`; run routine work through `_out/wonder/go.sh` (BODY set by
`_out/claude-v1167/set_go_body.py <body-file>`); do NOT edit ANY packed file (live/, tools/, docs/, steam/, playbooks) while
`package_zips.py` or the seal runs; ONE battery at a time; a new red is re-run alone and MEASURED before anything is changed; write
code with the Write tool, never a Bash heredoc; one `g.file()` job per file in a graft.

## How 12.26 was made (so nobody re-derives it)
- Claude Fable 5.2 opened 12.26 on 2026-11-14 18:30 PST, wrote Douglas's ten asks down (A-J), grafted V1226_AURA_SHOW and began
  V1226_SIEGE_WITS (`_out/v1226/graft_v1226_aura_show.py`, `graft_v1226_siege_wits.py`), and hit the 5-hour limit at 18:50.
- Gemini 4 Hydrogen (Antigravity; coordinator brain `0c4e5817-...`, 8 swarm workers at the end) took over 19:23 and sealed 12.26 at
  03:28 on 2026-11-15: 22 grafts `_out/graft_v1226_*.py` (root of `_out`, not `_out/v1226/`). Battery 212/212. Ship 9/9.
- Douglas's answers to Hydrogen's questions (2026-11-15 01:47-01:49), which still bind: Ask J split - stamp the 96 mounts +
  mounttraits + moat/tactics/combat basics in 12.26, "defer fancy wing/shadow decals & emplacement-tearing polish to 12.27"; melee is
  blocked across intact solid walls; the knob `setContingency(false)` restores 12.21's siege; short verification before a ship.
- The diff 12.25 -> 12.26 is 25 changed files and 4 new modules (tactics.js, mounttraits.js, siegearsenal.js, fortemplacements.js).
  A copy of 12.25's `src/` for diffing can be re-extracted from `rider-of-the-nine-planes-v12_25-itch.zip` (read-only).

## THE AUDIT OF 12.26 (read from the diff; each is MEASURED before it is changed - tick when measured, again when fixed)
- [ ] H1 fortemplacements.tickEmplacements: a flyer is detected by `u.mount.flight` / `u.vigour.flies`, but `u.mount` is a string id
      and vigour is lazy - the anti-flyer value (antiFlyer 2.3 on the wall ballista) may never apply. Use mounttraits.isFlyingUnit.
- [ ] H2 emplacement fire on engines is scaled by 0.0008-0.003 a shot (a cavalier battery: 34 x 2.1 x 0.0025 = 0.18 hp a shot, every
      7.5 s, against engines of 40-180 hp) and on men by 0.0008 x men0: the reciprocal defence is close to inert. MEASURE how long a
      counter-trebuchet takes to break an onager; then give it teeth with a knob that restores 12.26.
- [ ] H3 PLANE_EMPLACEMENT / siegearsenal.PLANE_FIT are keyed 'nodes','void','fire','kiln','frost','cog','bureau','shadow','seal',
      'verdant','caverns','gilded','salt' - check against data.js PLANES ids; seatEmplacements reads bf.planeId / siege.laws.planeId
      and never siege.planeId (set just above its call). If the keys are not the game's, no planar work ever seats.
- [ ] H4 tactics.learnTactics only ever rises (max(1, ...) even for the loser, taper to +1 at 80+): every lord drifts to 99. Douglas:
      "might be great or might be terrible". Needs a per-lord aptitude ceiling (seeded), learning toward it; a loss can teach less.
- [ ] H5 tactics.unitRole and mounttraits use unanchored alternations: /\bfly|roc|drake|...|dragon\b/ matches "rock", "procession";
      /\bbow|arch|.../ matches "monarch", "march"; "cav" matches "cavern"; "mage" matches "damage"; "pike" matches "spike". Anchor
      every alternative; prefer the unit's structured fields (kind, fig.ranged, mount) over its name.
- [ ] H6 fieldcraft.meleeFactor `f *= 0.68` when the fort's conform class is 'summit' and the defender is the fort's
      (V1226_FIXES4_FC): a constant chosen to turn v1220 gate 6 green after the RPS table changed every melee. No measured cause.
      MEASURE gate 6 with and without it and with the RPS table off; keep only what a real cause supports.
- [ ] H7 fortwater: REACH 12 -> 15 and CAUSEWAY 1.5 -> 2.05 with both explaining comments deleted (V1226_FIXES_FORTWATER). Find why
      (transcript, the harness it turned green); restore the comments; keep the value only if measured.
- [ ] H8 tactics.thinkField step 5 in a siege: `u.targetUnit = S ? foes[(u.i | 0) % foes.length] : chosen` - the scored choice is
      thrown away in a siege for an index modulo. Measure what it was for.
- [ ] H9 siegearsenal: which special fields are read anywhere? `salvo` (organ gun), `shake` (bell-wain), `moat.bridged` /
      `seg.bridged` (bridge wain), `freeze`. An engine whose own trick is read by nothing is a re-statted onager.
- [ ] H10 mounttraits.traitsOf is called for every unit on every step, shot and melee pair, uncached (12 candidate lookups + a regex
      + a fresh object). Cache per unit.
- [ ] H11 the 96 flight stamps in data.js: check each against what the mount IS (its name, blurb, pane) - selfCheck lists
      'hippocampus' as a flyer. No fabricated data: a stamp must follow the mount's own lore.
- [ ] H12 battle.js fightTwin now multiplies both sides by tactics.tacticalAdvantage in JS; check the Odin twin path (`odin()`),
      which JS must stay the authority over.
- [ ] H13 siegeworks.engineAim reads `S.wallZ(x)`, which the siege object may not carry (the module function is wallAt(siege, x));
      the fallback is the constant 8. Stills of 20:10 show engines aimed at the wall but drawn several men long and tilted on a
      slope; no still was taken after the later fixes.
- [ ] H14 harness edits to check were not loosened past what Douglas approved: tools/v1222_harness.mjs gate 1 (approved fallback:
      off.inAfter === 0 + on-mode pass), tools/v1206_harness.mjs (12.06 pins re-read from STAGE.headsOfMen / SCALE.tallOf),
      tools/dxf_walls_harness.mjs, tools/v1226_harness.mjs (do its gates test behaviour or markers?).
- [ ] H15 fortfoot: `bbox([outlines[0].pts])` replaced the bbox of every outline (V1226_FIXES_FORTFOOT) - the field scale of any
      plan whose inner outline pokes past its outer changed. Census before/after.
- [ ] H16 game.paintEngines: the five old screen-space pictures were deleted (45 lines) for siegeworks.paintAllEngines. They were the
      wrong-facing ones Douglas named; noted, not restored (12.25's sealed build keeps them).
- [ ] H17 records: the 12.26 breadcrumb is named CLAUDE_ but Hydrogen wrote it; CLAUDE_1226_MIDPOINT was never ticked; ROADMAP's
      V1226_SOON_* entries still read TO DO for what 12.26 built; WONDER_HANDOFF_LIVE not updated; no 12.27 bookmark was opened.
- [ ] H18 process: a swarm worker edited tools/battery.sh at 03:08 while package_zips.py was packing (03:07-03:10); the bundle
      verify caught it, the FULL zip was removed by the packager and the itch zip renamed `.partial-FAILED` (kept). The rule that
      was broken is in this file's header since 12.2x.

## 12.27 - in order
- [ ] 1 Measure and fix the audit (H1-H15). Each fix behind a knob that restores 12.26 where the fight changes.
- [ ] 2 ASK J, the part Douglas deferred to 12.27: a flying wing drawn IN THE AIR with its shadow on the ground; a flyer TEARS DOWN
      an emplacement; a breather STRAFES a line along its pass; a heavy one STOOPS on bows and engines; counters (massed bows, the
      wall ballista, a spear hedge). By what each mount IS in data.js.
- [ ] 3 STILLS, looked at (Fable reads the PNGs): A Aura bodies at 1/3 beside the walls; B front edges on a slope; C every engine
      facing its wall, at a man's scale, from the besieger's side, the flank and behind the wall; the emplacements; a flyer.
- [ ] 4 Gemini's playbooks: `_playbooks/ARGON_PLAYBOOK.md` and `_playbooks/HYDROGEN_PLAYBOOK.md` (+ the shared copies in
      `D:\dps phaser projects\`) - Fable's constructive notes on getting seated faster; REVISED at each milestone of 12.27.
- [ ] 5 Records: tick A-J truthfully below; ROADMAP's SOON entries; breadcrumb `docs/CLAUDE_BREADCRUMB_v12_27.md`; handoff live.
- [ ] 6 SHIP 12.27 (one battery under gentle; (X/Y) lines relayed; red pre-notes BEFORE slow steps; easy button before the ship).
- [ ] 7 Then, in the old order: V1224_SOON_CHASM_BRIDGES, V1225_SOON_SKY_CASTLE, the fort owed, fatigue owed (12.26 midpoint 1-10).

## Douglas's asks A-J of 2026-11-14 - where each really stands (ticked only on evidence)
- [ ] A AURA_SHOW 1/3: grafted (scaledoctrine, civilbuildings, game.js bodies and mounts). A still owed.
- [ ] B FRONT EDGES: grafted (frontLift / _frontRise, monstermodels). A still owed.
- [ ] C ENGINE FACING: grafted (siegeworks.paintAllEngines on each engine's heading). Stills owed; scale and slope tilt in doubt.
- [ ] D SIEGE WITS: grafted (side/rear ways, spent click, re-cost, flankInside, besideShaped). v1226 gates 1-3.
- [ ] E TACTICS BRAIN: grafted (tactics.js thinkField, RPS in melee and shot). The roadmap's PROOF (flank and rear contacts per
      battle by arm, before and after) was never measured.
- [ ] F TACTICS STAT: grafted (lords seeded, saved, learned, off-field factor). Only rises (H4). Where is it SHOWN?
- [ ] G ENGINES WIDE: 16 more (33). Several tricks inert (H9).
- [ ] I EMPLACEMENTS: 12 kinds seated, targeted first, painted. Near-inert fire (H2); planar keys in doubt (H3).
- [ ] J FLYING MOUNTS: stamped, moat/grade/stoop basics. In the air, tearing, strafing owed (item 2).
- [ ] H siege harness gate 4 (defenders inside a shaped fort flagged outside): siege.insideWalls exists now; check the harness uses it.

## DOUGLAS'S DECISIONS, 2026-11-15 (bind 12.27)
- DRAKES AND WYRMS WALK AND BREATHE. Unstamp flight from the 7 of them (wardrake, tariff, consignment, escrowdrake, writwyrm,
  clockdrake, firedwyrm): flight false, wings null, altitude 0, stoop 1.0, moatImmune false. Each keeps its BREATH (skyfight.armsOf),
  loosed on the GROUND at the company in front of it. Pegasi, griffons, rocs, hippogriffs, the peryton, the bat and the void flyers
  keep flying. NOT covered by the answer (arcscenes draws them in the drake class too): the Letter-Of-Marque Manticore (its own words:
  "on four legs") - default WALKS; the Cinder Djinn - default keeps its levitation. Say both in the breadcrumb; Douglas may overrule.
  (My question to him said "9 drakes and wyrms"; the true count is 7, plus these two.)
- "We do want some flying dragons later; some species would qualify; properly research that" -> ROADMAP V1227_SOON_FLYING_DRAGONS.
- 12.27 is NOT shipped from this sitting (Opus 5.5 at 18 %): nothing is applied; the plan below is for the next 5-hour window.

## MEASURED 2026-11-15 (probes in _out/claude-v1227/, logs in _out/claude-v1227/logs/)
- H2 (probe2, level-3 concentric, 14 works, base train): the works loosed ~120 shots and took 1.3 hp off the whole train between
  t29 and t89 s; every work silenced by t89; the storm ends 'defeat' at 104 s. Ticked: measured.
- H3: PLANES has 54 ids; PLANE_EMPLACEMENT matches 7 (nodes fire frost shadow verdant bureau seal); seatEmplacements read
  bf.planeId || siege.laws.planeId (neither set in the probe) -> 'material' -> NO planar work seated even on 'nodes'. VERIFY next
  sitting whether game.js sets bf.planeId at all (grep game.js `planeId` near makeSiege/openSiege).
- H4: five seeded lords (40-59) were all 99 by their 40th battle, alternating win/loss.
- H6: Hydrogen's own later note (brain step 3053): the 12.26 quickening came from meleeBlocked, not meleeFactor - the x0.68 has no
  measured cause. Named and knobbed in the graft (fieldcraft.setSummitHold). Next: v1220 gate 6 with setSummitHold(1).
- H7: CAUSEWAY 1.5 -> 2.05: a gate course is 4 wide; 1.5 left the gate's two edges dug (v1220 gate 3 column x=0). REACH 12 -> 15:
  followed wallAt taking a closed plan's own front (the leat got longer). Both kept; comments restored in the graft.
- H9/H21 (probe2 B/C): an organ gun took the level-3 fort in 64 s (`kill: 22` read as 22 x men0: one hit kills a company; first
  defender company dead 58 s); a bell-wain killed one at 71.5 s. salvo/shake/bridged read by nothing (grep).
- H11 (probe1): 24 flight + 5 hover stamps; all follow the mount's own words EXCEPT the drakes and wyrms (decided above).
- H13: grep - no siege object carries wallZ; engineAim fell back to the constant 8. Fixed in the graft.
- OWN MOUNT: grep - nothing sets fig.mount / fig.mountId on any real field; kind-2 'flyers' wings DID fly (traitsOf reads kind 2),
  the rider's own wing on a flying mount did NOT.
- STILLS: Hydrogen's last stills (_out/v1226/shots_after3, 20:10) predate V1226_ENGINE_SCALE_FIX (02:35); engines there are drawn
  several men long and tilted on the slope. No still since.

## WRITTEN AND --check'd, NOT APPLIED (all in _out/claude-v1227/)
- `stage/skyfight.js` (new module V1227_SKY: own wing, arms, overfly, tear, strafe, lift/shadow/breath; its own selfCheck).
  It sat in live/src for a few minutes and was moved OUT so the tree is exactly 12.26's. COPY IT BACK FIRST: both grafts import it.
- `graft_v1227_audit.py` (10 files, one job each): V1227_OWN_MOUNT (mounttraits), V1227_ROLE_WORDS + V1227_TACTICS_APTITUDE
  (tactics, greatgame), V1227_EMPLACEMENT_TEETH (fortemplacements: isFlyingUnit, planarKindFor by id/stem/arcana, siege.planeId,
  no floor of 1, teeth ENGINE_SHARE/MEN_SHARE + setTeeth knob), V1227_ARSENAL_TRUE (siegearsenal kill as shares, PLANE_FIT by
  stem, bridged -> filled), V1227_ENGINE_AIM (siege.wallZ, salvo, shake), V1227_SKY (battlefield import, overfly in contact, tick),
  fieldmounts (no double lift), V1227_SUMMIT_HOLD (fieldcraft), V1227_FORTWATER_NOTES.
- `graft_v1227_game.py`: SKY import, mountOwnWing in openGreatField, the captaincy log line, flyers drawn lifted over their shadow
  (`const py` -> `let py`), the band on the lord's card.
- `playbook_note.md` -> appended to _playbooks/ARGON_PLAYBOOK.md, _playbooks/HYDROGEN_PLAYBOOK.md, ..\ARGON_PLAYBOOK.md (DONE).

## THE PLAN FOR THE NEXT SITTING (12.27), in order
0. `python "D:/dps phaser projects/tools/gentle.py" release` (relay its before -> after line). Re-read this file only.
1. REVISE before applying:
   a. mounttraits V1227_OWN_MOUNT: drop the WeakMap cache (keyOf builds a 14-field string a call - not shown cheaper than the
      lookups it replaces; measure frame cost or leave it out); keep the FLY_FAMILY read (picture and fight agree).
   b. data.js (a job in the audit graft): unstamp the 7 drakes/wyrms + the manticore. The stamp lines are NOT unique text - anchor
      each on its mount's own `id: '...'` line (read data.js L456-1007 first).
   c. mounttraits.selfCheck: 'wardrake' leaves its flyer list; `flyers >= 20` -> `>= 15` with the reason (24 - 8 = 16).
   d. skyfight: a GROUND breather (not flying) breathes on the company in front of it (a cone 3 paces ahead along its heading, its
      breath BREATH_FOR / BREATH_BACK as now) when it closes or is in contact; the air strafe stays for flyers that breathe (none in
      the stable after (b); a kind-2 'flyers' wing of a breathing species later). selfCheck: a walking wardrake burns the foot ahead.
2. `cp _out/claude-v1227/stage/skyfight.js live/src/` -> `graft_v1227_audit.py --check` -> apply -> `graft_v1227_game.py` same.
3. PROBES before any battery (one at a time): probe2_teeth again (expect the works to break engines; the organ gun no longer
   takes the fort in 64 s; planar works seat on void_hush/nodes); a sky probe (a roc wing in a siege tears a work down; a flying
   wing on the move crosses a line without being caught; a walking drake burns the company it meets).
4. THE MOVERS, alone, Lane 2 serialized, before the battery - expected to move and why: siege, fortress, v1222 (gate 7: works may
   now kill the trebuchet/bombard before they breach - MEASURE time-to-silence vs time-to-breach; decide by the measurement,
   e.g. where the train parks against works' reach 30-42; never loosen the gate), v1220 (gate 6; also with setSummitHold(1)),
   v1226 (gate 3 has engines + works), v1210, v1225, nests, v1173 (teeth); field_schools, v1217, livebattle (ROLE_WORDS, overfly);
   world, ascent, ladder (aptitude; ladder 4-12 min - red pre-note in chat BEFORE it).
5. selfcheck, scope_check, verify_js (read the tail, not the exit code).
6. STILLS (copy _out/v1226/visual_tour.js): engines close, from the flank and from behind the wall, at a man's scale; Aura bodies at
   1/3 beside the walls; front edges on a slope; the works on the walls; a roc wing in the air over its shadow. LOOK at every PNG.
7. Records: ROADMAP top entry for 12.27; breadcrumb docs/CLAUDE_BREADCRUMB_v12_27.md ("appended below at seal time." first);
   tick A-J and H-items here; WONDER_HANDOFF_LIVE; a revision-log line in the three Gemini notes.
8. Stamp 12.27 (pattern: _out/graft_v1226_stamp.py): screens VERSION, package.json 12.27.0, steam/app_build.vdf desc (v1184/v1194
   read it), live/index.html; linecount AFTER the stamp.
9. Battery under gentle (X/Y relayed, red pre-notes BEFORE slow checks) -> gentle release -> `tools/ship.sh 12.27` (9 steps, the
   freeze on every packed file while it runs).
LEFT FOR 12.28: H8, H12, H14, H15, the wing decals; then V1224_SOON_CHASM_BRIDGES, V1225_SOON_SKY_CASTLE, V1227_SOON_FLYING_DRAGONS.

## Where I am
- 2026-11-15 05:30 (Fable 5.2): read Hydrogen's whole session arc, its playbook, the 12.25 -> 12.26 diff; wrote the audit.
- 2026-11-15 ~06:10 (Opus 5.5, 18 % left): measured H2-H13 (above), wrote and --check'd both grafts and skyfight.js, staged it out
  of the tree, appended the Gemini notes, took Douglas's drake decision, roadmapped the flying dragons. Next: the plan, step 0.
- 2026-11-15 06:48-07:27 (Gemini 4 Hydrogen + 7 swarm workers, brain 992af580; read by Claude from its board): did step 1 (a-d) and
  WIDENED both grafts past this plan without --check: V1227_TACTICS_SIEGE_WAYS / _CHOSEN_TARGET (H8!) / _ODIN_PARITY (H12),
  ENGINE_SHARE 18x, V1227_SECTOR_BREACH / WALLAT_WAYS / CIRCUIT_POS_CONTINUOUS / BESIDE_SHAPED_WALLAT, V1227_FORTMODELS_FOOT_REF,
  V1227_DEFENDER_ENGINE_AIM, V1227_WALL_RELIEF_MATCH, V1227_PER_MARK_SLOPE, V1227_MOUNT_WOUND_SCALE; staged probe3_sky.mjs,
  visual_tour_v1227.js, graft_v1227_harness.py, graft_v1227_stamp.py, docs_draft.md. Then Hydrogen and its Opus failover hit quota.
  Claude 08:45 (quota at once), Codex 08:48-08:57 (RAM release 20.2 -> 21.5 GB, three reviewers, no findings, quota), Muse 09:35 (429).
- 2026-11-15 12:40- (Claude Opus 5.5, fresh window): gentle release 12.7 -> 19.1 GB. skyfight.js copied back; all four grafts
  --check OK; audit (11 files), game (4), harness (1) APPLIED; 17 markers on disk; syntax and selfChecks clean.
  probe2 after: organ gun no longer takes the level-3 fort (12.26: taken 64 s; now held to 162 s), bell-wain kills no company,
  void_spire seats on void_hush, none on material; works take 230-266 hp off the train (12.26 185-207) but still kill 1 engine of 7.
  probe3_sky 135/2 -> 137/0 after two FIXTURE fixes, each measured: (1) the flyers over the lava ditch were shot by the 300-man
  garrison (a DRY ditch killed the same men at the same moments; a 1-man garrison: 0) - the moat is innocent; (2) a concentric plan
  seats its own cavalier battery 1.5 from the citadel keep, so the composite pass rightly does not double-seat (2 added, not 3).
  MOVERS 11 ok / 3 not: v1210 g5, v1220 g6, v1222 g1+g7. MEASURED:
    * teeth (Hydrogen's 18x): with setTeeth(false) v1210 OK 14 and v1222 OK 10. A lone onager on a fortress course was killed by the
      7 standing works at 38 s (12.26 shares: 4.6 hp off in 60 s, breach 84 s). -> graft_v1227_teeth_measured.py: the bite is
      TEETH_MULTIPLE x 12.26's shares (knob setTeethMultiple); v1210 g5 green at x4/x6/x8, RED at x10 (_out/claude-v1227/bisect/TEETH).
    * v1220 g6 is NOT the teeth (red with teeth off). Bisected by whole file (12.27 tree, one file put back to 12.26 each): only
      tactics.js restores it; then by hunk: only the H8 line (V1227_TACTICS_CHOSEN_TARGET) restores it exactly (ON held 6/6, attackers
      lost 362). H8 MEASURED: the modulo SPREADS the storming companies over the defenders; "chosen" sends all six at one company and
      the conformed motte falls at 52 s on every seed. -> graft_v1227_h8_measured.py: 12.26's spread by default, setChosenInSiege(true)
      keeps Hydrogen's focus for a later, measured design.

## TICKS AT THE 12.27 SEAL (Claude Opus 5.5, 2026-11-15; on evidence only - the boxes above stay as written)
- H1 [x] measured + fixed (isFlyingUnit; probe3 wall-ballista flyer priority). H2 [x] measured; bite x6 open/hull, x1 covered, x2 men,
  each measured against v1210 g5 / v1222 g1+g7; works still silenced at ~60 s (1 engine of 7) - OWED. H3 [x] (54 planes; void_spire seats
  on void_hush). H4 [x] (ceiling per rival; selfCheck). H5 [x] (whole words; selfCheck). H6 [x] named + knob (setSummitHold); v1220 g6
  green at 0.68 once H8 was measured. H7 [x] comments restored. H8 [x] MEASURED: the modulo spreads storming companies; 12.26's spread
  kept (V1227_H8_MEASURED, knob setChosenInSiege). H9 [x] salvo/shake/bridged read; organ gun no longer takes the fort in 64 s. H10 [x]
  (no WeakMap; traitsOf live). H11 [x] (drakes walk; 16 fly). H12 [~] Hydrogen's ODIN parity is in; not checked against the WASM twin.
  H13 [x] siege.wallZ. H14 [ ] not re-read. H15 [ ] census not run. H16 noted. H17 [x] records written this seal. H18 noted; no edit
  under live/tools/docs/steam/playbooks while the ship runs.
- A [ ] Aura 1/3: still 01 had no 3D bodies - NOT shown. B [x] still 06/07 (3D bodies on a 1.79 grade, feet on the ground).
  C [x] stills 00/03/04 (engines face the wall from front, flank and behind). D [x] v1226 g1-3 green. E [~] tactics brain in; the
  flank/rear-contact PROOF per arm still never measured. F [~] stat seeded, saved, learned toward a ceiling, shown on the lord's card
  (V1227_TACTICS_SHOWN) - not photographed. G [x] tricks read (H9). I [x] works seated, targeted first, bite measured; drawn (still 02).
  J [~] the fight: overfly, tear, strafe, ground breath, counters (probe3 137/0); the picture: a flyer is NOT yet drawn in the air
  (still 09) - OWED FIRST in 12.28. H (siege harness gate 4) [ ] not re-read.
