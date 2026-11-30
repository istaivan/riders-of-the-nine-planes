# CLAUDE 12.12 MIDPOINT — where Claude is (Opus 5.5, opened 2026-11-13)

**THE SCHEME: this file is my bookmark.** I re-read it after any context summary and tick it at every step that lands.
If you are a successor (or me after a reset): read this first, then `docs/AURA_1212_MIDPOINT.md`, then `docs/AURA_GESTURE_CORES.md`.

## Douglas's asks for 12.12 (2026-11-13, verbatim gist)
1. FIRST: wire what Aura specifically left for Claude — the 3D gesture cores (`docs/AURA_GESTURE_CORES.md` §3): humanoids, big
   monsters and small monsters on the Total War field get their posed 3D bodies.
2. SUBORDINATE: be mindful of the fortress/fortification work (the composite joiner `fortcomposite.js`, unwired) and the CIVIL
   BUILDINGS (`civil-*` .glb, unwired) — noncombatant houses standing on the Total War field.
3. DISTANT SECOND: continue the main roadmap (Aura's 12.12 list: mounts off the panes, scale split, terrain brief, ...).
4. Be realistic; write intermediate handoffs; this file is the reminder.
5. SOON (not 12.12 unless cheap): HOW BEASTS ATTACK FORTIFICATIONS - this game's Fellbeasts-over-Minas-Tirith (flyers ripping up the
   defenders' engine placements: ballistae, onagers on the towers) AND walking building-destroyers that just butt the wall with
   their heads (Dwarf Fortress's bronze colossus). Fit both to the six Edge Beasts and the lesser beasts. Seeds that exist:
   beastsiege.aim/markFor (aim seg|tower|gate), the Un-Colossus gate lean (12.10), beastdamage.WALL/COLLATERAL, siege.engines.
6. THE FOOTPRINT DOCTRINE (Douglas, mid-12.12): lesser beasts are bigger than a man but nowhere near an Edge Beast; a warband of
   many beasts must not take half the field; a few non-humans are SMALLER than a man (kobold, goblin, wisp) - cover those too.
   Mechanically, in the Total War physics (deploy width, frontage, contact range), not just the picture. Measure first:
   battlefield deploy (`widths`, ~line 516), melee `frontOf` (V1156_FRONTAGE), markOffset/greatFieldMarkOffset, STAGE.DRAW_MAX.

## Rules in one breath
Additive only · KEEP-FOREVER (never delete/overwrite a build) · changes as `_out/v1212/graft_*.py` (exact anchor, count==1, MARK,
idempotent on the INSERT, CRLF-tolerant) · new modules may be written whole · JS is the authority · nothing uploaded; Douglas uploads ·
never name an unmeasured cause · harness: `node --import ./tools/register_hooks.mjs tools/<name>.mjs` (from `live/`).

## Plan (ticked as each lands)
- [x] A1 `live/src/gesturecore.js` (written whole): PLANS/PLAN_OF/GESTURE_OF/TIMING, envelope, pose(u, now, cast, bf, manifest, mark), coresFor, selfCheck
- [x] A2 NO battlefield edit needed: pose reads u.loosedAt / u._lesserAt / u.inCombat+clashTimer / u._beastWallMark; ONE stamp line
      in beastsiege.aim (`u._wallBlowAt`). Marks of a squad staggered (mark*0.137 s) so 12 bodies do not strike in lockstep
- [x] A3 `monstermodels.paintPose` + `paintCore` (second sprite cache POSE_CAP 128, tint = identity's sampled dominant colour, multiply
      masked by alpha; solid cross-fade min(1,2(1-k)) / min(1,2k); a core not loaded -> identity alone with the pose's lift/stretch)
      game.js: import, warm cores (`GESTURE.coresFor`), pose line before MODELS.paint inside `if (stageCast)`
- [x] A4 walk: identity with stride bob; walk core (human walk / slight scurry) on the stride peak at WALK_MIX 0.55, mirrored each stride
- [x] A5 THE TOSS: `beastfx.paintTossed` asks `MODELS.paintCore(FALL_CORE)` first, capsule stays the fallback
- [x] A6 Un-Colossus lean held at LEAN_HOLD 0.5 while `_beastWallMark === siege.gate` (proved through real siege.tick)
- [x] A7 `tools/v1212_gesture_harness.mjs` **OK 19** (graft `_out/v1212/graft_v1212_gestures.py`)
- [x] A7b two pre-existing defects MEASURED and fixed (`_out/v1212/graft_v1212_fixes.py`): beastmen never resolved to beastman.glb
      (V1212_BEASTMEN_BODY); nest WARBANDS never got the 12.10 Tier-2 contact beat (V1212_NEST_CONTACT, id was species not kind)
- [x] A8 selfcheck auto-discovers live/src: 202/0 with gesturecore
- [x] A9 BROWSER PROOF (Douglas approved): `tools/v1212_gesture_tour.js`. Tour 1 (_out/v1212/tour) drew houses + the fall core but NO
      creature (models0): my camera/plants sat INSIDE the pukara; `_out/v1212/diag_tour.js` proved 2448 identity + 720 posed draws once
      outside, 0 errors. Seen and fixed: V1212_CORE_TINT (cores went dark grey: dark hue multiplied on grey -> hue at full value),
      civil placement (houses sat between the attacker's camera and the field -> out to the sides by the wall; LOOM fade; EXPOSURE 1.35
      for the dark baked textures), V1212_BODY_CAP (the 90 px cap fell before the divide-out: goblins as tall as gnolls at close zoom).
      Final stills `_out/v1212/tour3/` (05-peak: ogres > gnolls > goblins > wolves, all posed; totals p2344 c3030 models6768 houses4).
- [x] SHIP PREP: stamped 12.12 (`_out/v1212/ship_v1212_prep.py`), `tools/seal_v1212.py` (Aura's shape, CLAUDE breadcrumb);
      full `tools/battery.sh _out/battery-v1212` running (Aura shipped 12.07-12.11 on a selected battery; this one runs every harness)
- [x] D1 THE LORE STATURE (V1212_LORE_STATURE, `_out/v1212/graft_v1212_lore_stature.py`): scaledoctrine.LORE with quoted SRD sources
      (7 sourced: kobold, goblin, gnoll, ogre, lizardfolk, troglodyte, stone golem - fetched from 35srd.com / d20srd.org 2026-11-13;
      2 size-only: hobgoblin, bugbear; 11 house; 2 unconfirmed: wolf, wraith), STATURE_FROM knob ('aura' = KIND_TALL as 12.11),
      statureOf, BAND_LESSER, EDGE_GAP 2.5, girthOf (NOT wired). MEASURED DEFECT FIXED: the stage body was scaled twice (nestfigures
      x stature): an ogre warband drew 4.06 men; game.js now divides nestfigures back out (hBody). `tools/v1212_scale_lore_harness.mjs` OK 9.
- [ ] D2 FOOTPRINT IN THE DEPLOY - DOUGLAS DECIDED 2026-11-13: BOTH, value-preserving (heads/point by mass + girth frontage, power
      rescaled; gate nest odds within 5 %). -> FIRST ITEM OF 12.13 (ROADMAP V1212_SOON_FOOTPRINT).
- Douglas 2026-11-13 also chose: RUN the Electron photo tour (A9); SHIP 12.12 NOW (mounts-off-panes + composite joiner -> 12.13).
- [x] B1 `live/src/civilbuildings.js` (written whole) + `_out/v1212/graft_v1212_civil.py`: 2-6 houses per field (siege: granary +
      shrine inside, ring in a capital's citadel, farm + windmill outside, watermill on the leat; open field: a hamlet past the lines'
      ends, windmill on the highest of 6 spots, shrine on a sampled road, mill on sampled water; NONE on a plane's cavern tiles);
      drawn through the shared renderer (flat silhouette fallback), far pass before the walls / near pass after the falling men;
      COLLATERAL: a wide beast blow lands on the nearest house (onager units x matter), fire takes timber, razed at 0 hp, ledger
      bf.civil.ledger. MEASURED: siege.js step 5 dropped every wide flight before land() - one line routes wide BEAST flights on.
      `tools/v1212_civil_harness.mjs` OK 7. Consequences (supply/EXCHEQUER/insulted seat/ringArrival) = SOON, the ledger is ready.
- [x] D0 `tools/v1206_harness.mjs` is RED on 12.11's own statures too (boggarts 1.1 vs its hard-coded 1.05 since V1208_SCALE) -
      measured with the 'aura' knob; outside the shipping battery; left as history
- [>] B2 composite joiner wiring (AURA_BREADCRUMB_v12_10 three anchors) — if budget  -> MOVED TO 12.13 (Douglas: ship now)
- [>] C  roadmap: scaledoctrine shrine/tall split (one line), mounts off the panes  -> MOVED TO 12.13 (Douglas: ship now)
- [x] SHIP 12.12 - SEALED 2026-11-13: battery 193/6 (zero new reds, all six proven red on 12.11), linecount 2,828,555 / 4,632,
      zips itch/FULL/ARCHIVE testzip OK (pack 1's itch kept as .pack1-superseded.zip), exe check_portable OK, asar holds the new modules,
      receipt `_out/release-v12_12.sha256` (itch 2920b73c, FULL 8d6481f3, ARCHIVE 2cfe20e1, win-unpacked 7a0fa721, exe 711dc3ef),
      breadcrumb + handoff written, `docs/CLAUDE_1213_MIDPOINT.md` opened. Nothing uploaded.

## Where I am (newest last)
- 2026-11-13: oriented. Facts measured:
  - field painter: `game.js` ~35233 `const stageCast = STAGE.cast(u)` then `MODELS.paint(ctx, stageCast, px, py, hPx, c3.cam, u, t, hurt, phase)`.
  - volleys loosed: `battlefield.js rangedTick` (`u.loosedAt = now` ~1482); melee contact: `battlefield.js` ~2699-2705 (flingMarks / noteContact).
  - THE TOSS painter: `beastfx.paintTossed` (capsule glyph per man). Tier-2 contact `beastfx.noteContact`.
  - `monsterstage.KIND_ATTACK` names 21 kinds; EDGE 6; NEST 12 species. `monstermodels` = one offscreen three renderer + sprite cache (cap 96).
  - 20 core .glb present in `live/polyasset/models/`; manifest 66.

- Douglas 2026-11-13, ship calls: pre-existing reds (red on 12.11 too) -> ship and NAME them with proof; any NEW red stops the ship;
  full zip set (itch/FULL/ARCHIVE/win-unpacked/exe) despite D: at 98 % (104 GB free); NO Steam depot (Aura's recipe; Steam stays 11.82);
  civil houses on EVERY open-country and siege field (cavern fields never).
