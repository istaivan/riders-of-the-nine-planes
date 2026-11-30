# CLAUDE BREADCRUMB — v12.22 "THE WAY IN" (Claude Opus 5.5, 2026-11-14)

*A fresh 5 h, "super aggressively ... push hard", and Douglas's live asks folded in as they came. Read `docs/CLAUDE_1223_MIDPOINT.md`
(the bookmark), then `docs/PLANE_PHYSICS_SIEGE_v12_22.md` (the plane-physics rationalisation and its SOON), then
`docs/CLAUDE_BREADCRUMB_v12_21.md` .. `v12_12.md`, then the top of `ROADMAP.md`. 12.21 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.22 is (every item gated in `tools/v1222_harness.mjs`, OK 10)
1. **V1222_SIEGE_CONTINGENCY - the way in** (Douglas, critical: besiegers "get up near a section of wall and then confusedly waggle back
   and forth ... don't yet know to Pivot ... nor Know to Pour Through X now that X is wiped out"; "map all the contingencies based on
   available nearby equipment, like ... Different Allied Unit's Original Siege Tower"). MEASURED FIRST (`_out/v1222/measure_waggle_v1222.mjs`):
   companies pressed at the wall ~113 s reversing ~5 times a second, and after the onagers broke a course none went in for 42-48 s.
   The cause, in the code: only goRound (open-ended sites) ever sent a company held at the wall elsewhere; the field's general sends a
   'hold' company at its nearest foe (behind the wall) each step, the wall pushes it back, a slide toward the nearest passage drags it
   the other way. The handler (`siege.js contingency()`): every way in the field has, WHOEVER MADE IT - a breach, the gate when it is
   down, a found postern, ANOTHER COMPANY'S PARKED TOWER, ladders another company left - costed by the walk, the climb and the press
   already headed there; a chosen way kept until reached; with no way yet, the company STANDS by the nearest work (battlefield honours
   `_siegeWaitUntil`); a moot climb (its course breached) dropped; a click at a foe inside routed in and resumed. Gate 1: OFF 5.1
   reversals/s and 0 in; ON 0.0/s, 2 in, 3 fighting the garrison in the breach (the breach is defended, as at Badajoz). Gate 2: a tower
   another company docked, climbed at 14.1 s; its ladders 15.6 s. MEASURED AND FIXED ON THE WAY: siege.js released a done engine's company
   to 'hold' EVERY tick, undoing the way in each tick (gate 3) - now once (`e.released`).
2. **V1222_MOAT_FILL - the moat before the escalade** (12.21 measured a dug wet moat changing nothing): ladders and towers at a wet moat,
   towers at a dry ditch, fill it first (fascines, under fire). Gate 5: first ladder at 13.7 s with no moat, 22.9 s at a wet one.
3. **V1222_MOAT_FLUIDS - the plane's fluid in the moat; the morphic trait decides the digging** (Douglas: "what moats are filled with
   other-than-water when the plane is exotic ... what does our lore Already Say"). `fortwater.js` rewritten whole: molten glass burns and
   fills with stone (38 men of a company burnt in 5 s, gate 6), quicksilver is walked and bridged, raw arcana harms, the blow throws men
   back ... a STATIC plane (the Rime) is not dug at all; a HIGHLY MORPHIC one (the Ember) heals a filled course open after 30 s.
4. **V1222_ENGINES - the siege train tripled, 5 -> 17** (Douglas: "about triple ... sappers digging ditch things too and the mining (meaning
   explosive stuff) ... a la captain macmorris in henry V"). `live/src/siegeworks.js` written whole: the trebuchet, the mangonel, the
   bombard, fire-pots, the springald at range; SAPPERS (an approach sap that halves the towers' shot, the ditch filled, the course
   undermined and its props fired), THE MINE (Harfleur's powder: two courses blown, the men on them thrown down), the bore, the fascine
   cart, the crow (men lifted over a wet moat unfilled); the sow over the ram's crew (oil x0.3) and mantlets before the ladder parties
   (shot x0.5). Each worker is its own party (40 men) walking to its course - MEASURED: loaded onto the assault companies the workers did
   NOTHING in 120 s (one bearer, rams first, then the bearer fighting in the gate; `_out/v1222/trace_workers_v1222.mjs`). A real siege's
   train adds them by the fort and the means (`extraTrain`). Gate 8, the real March: 6 sieges brought all 12 new engines and in 120 s dug
   3 saps, filled 3 courses, blew 2 mines, undermined 1, bored 1, burnt 2, crowed 1, with no throw.
5. **V1222_MAGIC_SITING** (Douglas: "would people make different fort decisions based on the magic system"): where Essence is enhanced
   (+0.3) or wild (+0.5) the seat values a crest between the approach and the plaza (the blast's shadow). MEASURED: a crest masks only
   if it rises above a man's eye (1.4), so on the test hill-and-ridge field the hill still won on the wild Nodes - the term decides
   only near-even ground. The rest of the plane-physics ask (geometry by every trait, altered engines by plane, countermines, the
   latrine-chute pivot, both-way wiring with the March) is decided in `docs/PLANE_PHYSICS_SIEGE_v12_22.md` and ROADMAP
   V1222_SOON_PLANE_SIEGE.
**DEFERRED: THE MASS** (12.22's planned big item) - the new asks took this version; it leads 12.23.

## Verification
`v1222 harness OK 10` · the neighbours re-run alone: siege (the known reds at 4 and 1), fortress (1i), v1207 OK 12, v1208 OK 9, v1210
OK 14, v1213 footprint OK 5, v1216 OK 9, v1217 OK 11, v1218 OK 2, v1219 OK 9, v1220 OK 10, v1221 OK 9, civil OK 7, v1168, v1171 · full
`tools/battery.sh _out/battery-v1222`: **BATTERY DONE 202 ok / 6 not - the known six** (208 harnesses) · stamped AFTER the battery; the
version-asserting harnesses re-run (v1132, v1219, screens green; v1203, v1184 the known reds). Line count **2,836,284 hand-written /
4,729 files**. PLAN v12.22: itch 746 · FULL 859 (6 bundles holding 1,132) · ARCHIVE 4,649.

## Grafts and tools (`_out/v1222/`)
graft_v1222_moat_fill.py · graft_v1222_contingency.py · graft_v1222_moat_fluids.py · graft_v1222_engines.py · graft_v1222_engines_bearers.py
(superseded by) graft_v1222_engines_crews.py · graft_v1222_magic_siting.py · graft_v1222_release_once.py (+ live/src/siegeworks.js written
whole, live/src/fortwater.js rewritten whole) · measure_waggle_v1222.mjs · trace_workers_v1222.mjs · trace_fill_v1222.mjs ·
smoke_engines_v1222.mjs · tools/v1222_harness.mjs · docs/PLANE_PHYSICS_SIEGE_v12_22.md.

## Seal
Receipt `_out/release-v12_22.sha256`, sealed 2026-11-13:
```
023fa5c42bf55f4ad3627c941b708bc511bcc2c13eb4b036b49b8bd7c4604b9c  rider-of-the-nine-planes-v12_22-itch.zip  (371.0 MB)  746 files
0a445dde6209002ea6c14b660be87d686e0d6a941e385d412c259aa95fc5a3c6  rider-of-the-nine-planes-v12_22-win-unpacked.zip  (604.6 MB)  196 files
0c97615a58da65a6af4123be621737f72651e5bfab5e3079eeb3587f1946f64d  rider-of-the-nine-planes-v12_22_ARCHIVE_FULL.zip  (1709.3 MB)  4649 files
b46501496fc0787393c934b27c95f3be62333529597e066168653efba57f2222  rider-of-the-nine-planes-v12_22_FULL.zip  (405.0 MB)  859 files
14536e5ab83745aef6398bc904135bdf24e3a12f2887711810cc202771efebd3  riders-of-the-nine-planes-v12_22-win64.exe  (515.3 MB)
14536e5ab83745aef6398bc904135bdf24e3a12f2887711810cc202771efebd3  dist-desktop/RidersOfTheNinePlanes-v12.22.0-win64.exe  (515.3 MB)
```
