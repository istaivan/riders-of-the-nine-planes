# CLAUDE BREADCRUMB — v12.12 "THE CORES MOVE, THE HOUSES STAND, THE LORE'S STATURE" (Claude Opus 5.5, 2026-11-13)

*Read with `docs/CLAUDE_1212_MIDPOINT.md` (the ticked checklist and the bookmark scheme), `docs/AURA_GESTURE_CORES.md`,
`docs/AURA_CIVIL_BUILDINGS.md`, and the top of `ROADMAP.md` (12.12 and the SOON items). 12.11 stays sealed. Nothing uploaded;
Douglas uploads.*

**FOR THE SUCCESSOR (Claude / Fable / Aura / Grok):** every change is a Python graft in `_out/v1212/` you can read and re-run
(exact anchors, count == 1, idempotent on the INSERT, CRLF-tolerant - `game.js` and `ROADMAP.md` are CRLF). Two modules were written
whole: `live/src/gesturecore.js`, `live/src/civilbuildings.js`. Harnesses: `node --import ./tools/register_hooks.mjs tools/<name>.mjs`.
Browser proof: `RNP_SHOTS=_out/v1212/tour3 RNP_SHOTS_SCRIPT=tools/v1212_gesture_tour.js node node_modules/electron/cli.js . --mute-audio`.

## What 12.12 is (Douglas's order: Aura's wiring first; the fort and the houses next; the roadmap a distant second)
1. **THE GESTURE CORES** (V1212_GESTURE_CORES, `gesturecore.js` + `graft_v1212_gestures.py`). Aura's twenty posed mannequins on the
   Total War field: every creature is one of ten body plans; when it looses (`u.loosedAt`), strikes in the press (`_lesserAt`, or once a
   plan-period while `inCombat`), blows at the wall (`_wallBlowAt`, one new stamp in `beastsiege.aim`) or walks (sampled motion), the
   painter cross-fades its own textured body into the plan's core - solid cross-fade, min(1,2(1-k)) under min(1,2k) - tinted with the
   body's own hue at full value (V1212_CORE_TINT) and drawn at the creature's stature. Quad and serpent pass through their wind core
   (crouch, coil); a pounce leaps on a parabola and lands ON the bite; the Un-Colossus holds its lean on the gate at 50 %; THE TOSS's
   men tumble as the human fall core. A creature at rest and every man draw exactly as 12.11 (pose() is null; men are never staged).
   No battlefield.js edit: the gestures read state the field already writes.
2. **THE HOUSES** (V1212_CIVIL_BUILDINGS, `civilbuildings.js` + `graft_v1212_civil.py`). Aura's six civil bodies stand on the field: on
   open country a hamlet past the lines' ends (the windmill on the highest of six spots, the shrine on a sampled road, the mill on sampled
   water); in a siege the granary and shrine inside the circuit, the ring of nine stones in a capital's citadel, farm and windmill outside
   off to the sides; none on a plane's own (cavern) tiles. Through the one shared renderer (a flat silhouette until a body loads), far
   houses before the walls, near houses after the falling men; a house that looms over the view fades (LOOM); the dark baked textures
   get an exposure lift (EXPOSURE 1.35, windmill texture mean RGB 77,69,52 measured). A beast's blow that goes WIDE lands on the
   nearest house (`beastdamage.COLLATERAL`), fire takes timber, a house at 0 hp is razed; `bf.civil.ledger` waits for the consequences.
3. **THE LORE'S STATURE** (V1212_LORE_STATURE, `graft_v1212_lore_stature.py`). `scaledoctrine.LORE`: every lesser creature's height from
   our lore and the bestiary it was harvested from, re-fetched from the SRD text 2026-11-13 and quoted in each row (sourced: kobold 2-2.5 ft,
   goblin 3-3.5, gnoll 7.5, ogre 9-10, lizardfolk 6-7, troglodyte 5, stone golem 9; size-only: hobgoblin, bugbear; house: our own kinds,
   Aura's statures kept; unconfirmed: wolf, wraith). Aura's KIND_TALL and EDGE_TALL are KEPT; `STATURE_FROM = 'aura'` draws 12.11's.
   MEASURED DEFECT FIXED: the stage body was scaled twice (nestfigures x stature) - an ogre warband drew 4.06 men tall, 74 % of the smallest
   Edge Beast; it is now 1.65 (V1212_BODY_CAP divides before the 90 px cap, so the ratios hold at every zoom).
4. **THE SQUAD FITS ITS FRONT** (V1212_SQUAD_FIT, `graft_v1212_squad_fit.py`) - Douglas's "tone it down": a staged squad shows only the
   bodies its own frontW holds at their own breadth (`scaledoctrine.girthOf`), 3 deep, never past 12. Drawing only.
5. **Measured and fixed on the way:** beastmen never drew beastman.glb (V1212_BEASTMEN_BODY, resolveId's plural rule); a nest WARBAND never
   got 12.10's Tier-2 contact beat (V1212_NEST_CONTACT, the lookup took the species, not the kind); `siege.js` step 5 dropped every WIDE
   beast flight before it could land anywhere (one line in `graft_v1212_civil.py`).

## Verification
`v1212 gesture harness OK 19` · `v1212 scale-lore harness OK 11` (incl. gate 9 LEVIES NOTIONAL: 1,000,000 men = 18 marks; gate 10 SQUAD
FIT at 510 / ~1,800 heads) · `v1212 civil harness OK 7` · selfcheck 203/0 · v1207 OK 12 · v1208 OK 9 · errand OK 8 · arcs 412/0 ·
v1210 OK 14 · full `tools/battery.sh _out/battery-v1212`: **BATTERY DONE 193 ok / 6 not - ZERO NEW REDS.** Each red was re-run on 12.11's
own code (rebuilt from `rider-of-the-nine-planes-v12_11_ARCHIVE_FULL.zip` into a scratch tree) and fails there for the same reason:
`fortress_harness` 1i (the breach in the return is a way in) · `siege_harness` gates 4+5 (company-steps inside unbroken stone; 12.11 the
same two) · `v1203_harness` (asserts `SCREENS.VERSION === '12.06'`, a stamp that bled into a harness) · `v1206_harness` (12.06's
hard-coded statures; 12.11 trips at boggarts, 12.12 one row earlier at kobolds) · `v1184_harness` + `v1194_harness` (valve_check /
"depot description agrees with screens": `steam/app_build.vdf` still says "v12.06 win-unpacked" in both trees - the Steam depot was not
refreshed after 12.06 and Douglas chose no depot for 12.12; v1194's tally line passed once linecount wrote 12.12). Line count
**2,828,555 hand-written / 4,632 files** (`python tools/linecount.py`, excludes nothing). Packaging plan: itch 736 · FULL 850 · ARCHIVE 4,594. Electron stills
`_out/v1212/tour3/` (05-peak: ogres > gnolls > goblins > wolves, all posed; totals: 2,344 poses, 3,030 core layers, 6,768 bodies, 4 houses).
Known, pre-existing, outside the shipping battery: `tools/v1206_harness.mjs` red on 12.11's own statures (boggarts 1.1 vs its hard-coded
1.05 since V1208_SCALE - measured with the 'aura' knob); `tools/siege_harness.mjs` gates 4/5 (Aura, 12.09).

## Douglas decided (2026-11-13)
- Run the Electron photo tour: yes. Ship 12.12 now: yes (mounts-off-the-panes and the composite joiner -> 12.13).
- THE FOOTPRINT IN THE DEPLOY: BOTH, value-preserving - heads per point by mass AND frontage by girth, power rescaled so a point's
  fighting value is unchanged (gate: nest outcome odds within 5 %). FIRST ITEM OF 12.13.

## 12.13 ROADMAP (in this order)
1. V1212_SOON_FOOTPRINT (decided above).
2. Aura's item 2: the 3D mounts OFF the 80 panes (class body + pane tint + one-read decal; knight seated at 0.74 h).
3. Aura's item 3: wire `fortcomposite` (three anchors in `docs/AURA_BREADCRUMB_v12_10.md`), then 6c-2..6, 6d.
4. V1212_SOON_MASS: levies as a photoreal crowd card per mark (a public-domain crowd photo, silhouetted, lifted to relief), damaged in
   sixteenths like a battleship's smoking holes, bubbling at the real casualty rate, carved by an Essence blast with fractal craters.
5. V1212_SOON_BEAST_FORT: flyers at the engines (the Fellbeast-on-the-trebuchets picture, ours), walkers that butt the wall (the bronze
   colossus).
6. Civil consequences (supply / EXCHEQUER / insulted seat / ringArrival) from `bf.civil.ledger`; scaledoctrine shrine/tall split; the
   troop kit per MARK (never per man); terrain brief; Douglas's Steam-shield call.

## Grafts (`_out/v1212/`)
graft_v1212_gestures.py · graft_v1212_fixes.py · graft_v1212_lore_stature.py · graft_v1212_civil.py · fix_v1212_core_tint.py ·
fix_v1212_body_cap.py · graft_v1212_squad_fit.py · ship_v1212_prep.py · diag_tour.js (scratch diagnostic). New tools:
`tools/v1212_gesture_harness.mjs`, `tools/v1212_scale_lore_harness.mjs`, `tools/v1212_civil_harness.mjs`, `tools/v1212_gesture_tour.js`,
`tools/seal_v1212.py`.

## Seal
Receipt `_out/release-v12_12.sha256`, sealed 2026-11-13 by `tools/seal_v1212.py` (copied here by hand: the seal looks for the phrase
"appended below at seal time." and this breadcrumb was worded otherwise). Every zip testzip'd OK. No prior zip, EXE, win-unpacked or
receipt was removed (the packager: 1,457 builds on disk, none removed). Pack 1's itch zip was KEPT as
`rider-of-the-nine-planes-v12_12-itch.pack1-superseded.zip` (a breadcrumb edit mid-pack made the packager drop its own FULL zip; pack 2
re-ran without --force rather than overwrite).
```
2920b73c044e16d2c467f706b3be6aef99b226d9dc68c11d19950fb3c4cd9dca  rider-of-the-nine-planes-v12_12-itch.zip  (371.0 MB)  736 files
7a0fa7216a6d7c9750794a49e83bc65957e7a82e5f35848cb6dc10106d121694  rider-of-the-nine-planes-v12_12-win-unpacked.zip  (604.6 MB)  196 files
2cfe20e1d1abe52cc0fa1ea8b5ecf1b16f77f11529976f7c910862fa8e48529b  rider-of-the-nine-planes-v12_12_ARCHIVE_FULL.zip  (1709.1 MB)  4594 files
8d6481f3bf7bb5480421b59be3071ff280d657b73a8b88c6e65db919fb9b64ac  rider-of-the-nine-planes-v12_12_FULL.zip  (404.8 MB)  850 files
711dc3ef055b52e5bbedccd0a7dc7dda61dcee3a98afab32a6d1930213a63b63  riders-of-the-nine-planes-v12_12-win64.exe  (515.3 MB)
711dc3ef055b52e5bbedccd0a7dc7dda61dcee3a98afab32a6d1930213a63b63  dist-desktop/RidersOfTheNinePlanes-v12.12.0-win64.exe  (515.3 MB)
```
