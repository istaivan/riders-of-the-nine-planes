# CLAUDE BREADCRUMB — v12.16 "THE BOARD SINGS, THE CAPITAL JOINS, THE GRANARY BURNS" (Claude Opus 5.5, 2026-11-13)

*A full-budget release ("super vigorously work the next version"). Read `docs/CLAUDE_1217_MIDPOINT.md` (the bookmark), then
`docs/CLAUDE_BREADCRUMB_v12_15.md` .. `v12_12.md`, then the top of `ROADMAP.md`. 12.15 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.16 is (every item gated in `tools/v1216_harness.mjs`, OK 9)
0. **V1216_SEED_V1191** - MEASURED: `tools/v1191_harness.mjs` set `g.runSeed = 1191` and then called `g.newRun(MOUNTS[0])`, which
   overwrites runSeed from `Date.now()` unless the seed rides in its opts. The seed it meant is now passed (`{ seed: 1191 }`); 3/3 runs OK.
1. **V1216_COGNOMEN_HOUSES** - every Great Game house earns cognomens by the rider's own rule: a house that razes a nest on the board
   (`housesRazeNests`, by heads of its species), a house whose riders bring down the Edge beast (the outsider ride, certain), and the
   rider felling an Edge beast ON A PLANE (certain). `cognomen.creditKills` / `kindOfSpecies` / `kindOfEdgeEnemy` / `headsOf`. The
   STYLE: earned names lead `address.addressLord`'s cognomens (Edge first), so every place that styles a house says it -
   "Lord Aelred, Thane of a, called Qui Non Aspexit, Ogrifragus, the Patient". A lord's cognomen rides the board's save (journey.js).
2. **THE FOOTPRINT'S MECHANICAL HALF, MEASURED - and kept off by Douglas's choice (PARITY).** V1216_FOOTPRINT_TURN: a narrowed big-bodied
   warband takes flank/rear at footprint^2 (a loose blob of beasts turns to face; tuned exponent 2). Measured on 24 seeds: beasts
   ATTACKING three companies hold the 5-point contract (ogres 96 vs 100 %), but beasts DEFENDING a line at host scale cannot - the
   narrower slot shortens the line and it is overlapped (attacker wins vs ogres 0 -> 29 %, vs bugbears 21 -> 63 %). Douglas chose
   parity: `FOOTPRINT_DEPLOY` stays OFF (the turn code is a no-op while off); the VIEW (heads, bodies, the drawn block) ships as 12.13.
3. **V1216_RENOWN** (`live/src/renown.js` + graft) - Douglas's beast-slayer renown, on the seam that exists (`game.noticeClearance`):
   the DEED WEIGHT is beast heads x (mass - 1) (goblins weigh nothing: impressive means BIG) x the clear's threat - a red SETTLEMENT
   (a nest razed) 2, a red ARMY (a nest war-band) 1.5, an ORANGE outlaw host a moderate flat 20 plus 1x its beasts (Douglas: "flat if no
   beasts, augmented by how many"); the effects: a second notice chance for folk (cap 35 %), extra `impressed` (cap +3 - the existing
   thresholds then bring them to join and send the most impressed riding to your help), a rung up for a strong deed (a finer hire),
   and a second chance for the RIVAL CAVALIERS (the horse-icon riders) to be marked hireable - the lesser share (cap 15 %). Orange
   clears are now noticed at all (meetBanditArmy raised no notice). Real-method gate: 400 folk in hearing - a quiet nest 186 notice,
   impressed 2.0; an ogre nest 255, impressed 5.0, each a rung up; a goblin nest exactly the quiet one.
4. **V1216_COMPOSITE** - Aura's Siamese joiner (`fortcomposite.js`, 12.10) wired on her three anchors: a capital (16/32 elements), a
   held seat at stone (8/12), a fortress chokepoint (4, 40 %), 3 % of barbarian nests (2) fight inside ONE composite ring with wards;
   the siege train reads it; the card speaks it ("A composite seat of 32 elements."). Every other siege is untouched. MEASURED first:
   footprint towers are drawn, the FIGHTING towers stay the wall level's (<= 6), so a 132-tower capital is a picture, not a balance
   change. Fort harnesses unchanged (v1207 12, v1208 9, variety 7, v1210 14, dxf walls).
5. **V1216_CIVIL_CONSEQUENCES** - a house burnt is its owner's loss: a granary burnt INSIDE a besieged circuit cuts the garrison's hold
   by 20 % of what was left, on the field (real siege.tick: 596 s -> 477 s); at the field's report, once, the defending house pays -
   a windmill 2 essence (the rider's purse, or a lord's essenceBank), a farmhouse 1 power (a levy that does not come), a writ-shrine
   thrown down in the rider's assault 2 of that lord's favour (the insulted seat).

## Verification
`v1216 harness OK 9` · selfcheck 205/0 · `verify_js` clean · fort/siege harnesses as before · full `tools/battery.sh _out/battery-v1216`:
**BATTERY DONE 195 ok / 7 not** = the known six + `v1214_cognomen_harness` gate 5, MY OWN brittle gate (it measured the hook's
distance from the field count in characters, < 600; 12.16's civil-consequences block now sits between them, 1,414). The code is right;
the gate is now structural (same method, after the count) and passes alone (OK 7). `v1191` is GREEN since its seed (V1216_SEED_V1191).
Line count **2,830,470 hand-written / 4658 files**. PLAN v12.16: itch 738 files · FULL 852 files (6 bundle(s) holding 1102) · ARCHIVE 4612 files.

## Grafts (`_out/v1216/`)
fix_v1216_seed_v1191.py · graft_v1216_cognomen_houses.py · graft_v1216_cognomen_address.py · graft_v1216_footprint_turn.py ·
graft_v1216_renown.py (+ live/src/renown.js written whole) · graft_v1216_composite.py · graft_v1216_civil_consequences.py ·
ship_v1216_prep.py. civilbuildings.js (mine, 12.12) gained razedNow / consequencesOf / `inside`.

## Seal
Receipt `_out/release-v12_16.sha256`, sealed 2026-11-13:
```
570120039f72505bab25754dbc361f8cc937a153bdfaa9e8224aaf8e6245d807  rider-of-the-nine-planes-v12_16-itch.zip  (371.0 MB)  738 files
50d9088c10a99b31d7988dc1fbddbff501721c6ff64b5fcf97da86e13436cfd2  rider-of-the-nine-planes-v12_16-win-unpacked.zip  (604.6 MB)  196 files
9651f99d8631201221d7bb917b76f85865f60036d0bf81a02ddc0d1b9f688d86  rider-of-the-nine-planes-v12_16_ARCHIVE_FULL.zip  (1709.1 MB)  4612 files
4766bca12ee5919d651351e856c74f88c2f5a91e47ee5d3d07c1c33fc80c0238  rider-of-the-nine-planes-v12_16_FULL.zip  (404.8 MB)  852 files
54ae1eaa0579da065eebb7c9a412ef973fa1e2b178360678d4784e719d1d2c55  riders-of-the-nine-planes-v12_16-win64.exe  (515.3 MB)
54ae1eaa0579da065eebb7c9a412ef973fa1e2b178360678d4784e719d1d2c55  dist-desktop/RidersOfTheNinePlanes-v12.16.0-win64.exe  (515.3 MB)
```
