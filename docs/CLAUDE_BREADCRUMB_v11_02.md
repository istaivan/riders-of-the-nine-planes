# BREADCRUMB — v11.02 (2026-10-17, Claude) — the pointer's square, the pots' key, and faces by a look

Douglas, picking up after Grok's week: "continue on grok's concerns and your own … look for any wrongheaded moves by Grok and fix". Mid-sitting: "'x examines' always incorrectly examines only the spot where your cavalier/rider is and not the same coordinates that the hover tooltip is talking about … its welcome to describe the square the rider is on IF that's identically also where the mouse happens to BE at", and "grok decided to be weird about not versioning as 11.00 or 11.01, take us back to xx.xx versioning with like 11.02".

## Back to xx.xx

Douglas asked for 11.00 or 11.01 after 10.99. v11.1 shipped as "11.1" instead. Two causes, measured:

- `tools/ship.sh` refused any minor with a leading zero. That guard dates from v9.00, when the depot compared version strings.
- At 21:14, after v11.1's zips were sealed at 20:59, Grok's sitting hand-edited `tools/package_steam_depot.py`, with no graft, to drop its `int()` and `:02d`. Diffed against the copies in the v10.99 and v11.1 FULL zips. The depot as shipped through v10.99 already wrote two-digit minors.

Now the house name is always major and two minor digits: 11.02, 11.10. Semver forbids a leading zero, so `package.json` and electron-builder's exe carry the minor as an integer: 11.2.0. That mapping keeps the same order (11.02 < 11.10 and 11.2.0 < 11.10.0). `ship.sh` computes it as `PV` and refuses a one-digit minor. `release_receipt.py` uses the same mapping, and the depot's two lines are restored verbatim (`_out/graft_xxversion_v1102.py`).

11.01 is skipped on purpose. Its semver, 11.1.0, is the sealed v11.1 exe's name, and the pre-flight now checks the semver name and would stop there. v11.1 stays sealed as it is.

## X examines the pointer's square

`doExamineHere` read the rider's square and nothing else. The tooltip reads `hoverTile` through the same `describeTile`. Now X reads the hovered square in the hover's own zone (the margin asks about the ground, the core about whoever stands there), in the maze and on the March. The rider's square is the answer when the pointer is on it. With no square under the pointer (over a pane, or outside the window), X still answers for the rider's square, and the line starts "Underfoot:" so the two can't be confused.

`pointerleave` used to clear only the cursor style, so X would have examined the last square the pointer crossed on its way out. Leaving the window now clears the hover (`_out/graft_examinehover_v1102.py`, `tools/examinehover_harness.mjs`).

## The pots get a key you can reach

v11.1 bound the strike to W inside the Works modal. That hall opens only on your own town, and the strike wants a town you don't hold within two squares, so in play it almost never fired. On the March itself, W is "ride north". The breadcrumb said "W on the March", but the code never had it there. Its harness called `looseWildfireNear` directly, so it passed.

- Z on the March looses the pots. Without them, Z says what it is for. The hall's W stays as a second door.
- When your pots stand, the announcement names Z, on both roads to standing.
- A rival's camel bringing the last stone of a rival's work used to finish it in silence. It is now announced. Your own camel already said "It stands", and that is said once (the first cut doubled it; `_out/graft_potskey_once_v1102.py` records the correction).
- `tools/potskey_harness.mjs` presses the real keys.

## A night's camp mends

Douglas: "camping in the overland overnight doesnt heal you and really it should at least do what a super nintendo RPG camping with a camp or a tent item in final fantasy should do for you, for hp". Measured: `endMarchDay` reset the travel, counted the red days, moved the road abroad and the relief, and advanced the Unmaking. Nothing in it touched a hit point.

Now every night on the March (Space, or the day turning when the travel runs out) wakes the rider, the mount, and every living member of the party and the muster at full HP, the way a tent at a save point does. The night's line says what it gave back. The dead stay dead. The night keeps its price: a day spent, and between the planes another league to the Unmaking, which still kills a rider it catches. The inn keeps its own trade: a roof for coin, and three seasons of the board while you sleep (`_out/graft_campmend_v1102.py`, `tools/campmend_harness.mjs`).

## Faces by a look

Five versions said "Portraits were not looked at." Claude looked, from contact sheets of every person plate:

- **The 72 generated panels match their index layout.** 00–23 are men, 24–47 are women, and 48–71 are hatted faces that don't commit to a sex (neutral).
- **The house busts:** cyan-lady, red-queen, and rose-lady are women. Ember, frost, gold-king, parchment-elder, verdant, and violet are men.
- **The school plates:** chirurgeon, clerk, farrier, hedgemage, herald, lamplighter, ostler, pikeman, and scout are painted men. **Seventeen are not faces at all:** arbalest, bard, bill, bosun, guard, household, lancer, navigator, oarsman, retainer, sap, serjeant, shipmaster, sling, spear, thief, and veteran-retainer render as stacked coloured rings over a dark chin block. The v6.42 note says `gen_rider_art.py` paints them "in the same painterly register". By eye, it does not.
- **The one painting** (`portrait-companion.webp`) is a man.

The faults, measured:
- House busts went by field colour alone, so a lord of gules wore the red queen and a lady of Or the gold king.
- School plates went by job alone.
- The painting went to the top of the standings, queen or king.
- A companion's drawn panel read `who.set`, which a companion doesn't carry (v10.97 stores `who.sex`), so a woman companion drew from the neutral set.

Now `visage.js PLATE_SEX` records each tag and who looked. A plate is handed out only when its tag fits the one sex fact (`gender.js sexOf`). Otherwise the person's own drawn panel, of their own sex, answers. A ring plate is never handed out. Every file and table stays. `tools/platesex_harness.mjs` checks a real world: 29 lords (11 women, 11 men), every school in both sexes, the party, and the folk. Nobody gets the wrong sex, and no ring plate is handed out.

## Measured

- `tools/examinehover_harness.mjs`: all ok. Before the graft, the maze X named the rider at (99,78) while the pointer was on (64,44).
- `tools/potskey_harness.mjs`: all ok. Z burns a town of 10 to 6 for 4 iron and 12 coin; a second Z in the same season burns nothing; W rides north.
- `tools/platesex_harness.mjs`: all ok.
- `tools/campmend_harness.mjs`: all ok. Before the graft, a wounded company woke from a night on the March with the rider at 14/42 and the party at 1 HP. After it, everyone is whole (+226 HP), the dead stay dead, and a whole company is not told it mended.
- First battery, before the camp steer: `_out/battery-v1102a/SUMMARY` 75 ok / 0 not.
- Battery `_out/battery-v1102/SUMMARY`: 76 ok / 0 not. One earlier run is kept void at `_out/battery-v1102-mixed` (two batteries wrote into it; see the playbook's orphan note). `screens_harness` 76-sheet was a harness flake: its test follower shared the id `sergeant` with a real one. It now has its own id.
- Asar `ASAR OK v11.02`. The muted probe reported `11.2.0`.

## What Grok's five versions got right, checked

The gender wire (v10.97) settles one sex before the face and the name. The nest's square (v10.99) and the name forge (v10.98) hold. The grade (v11.1) pays through `towncraft.js`, the one town function both sides use. The pause sheet's click rows (v10.96) are only the toggle and the difficulty slider, and both work. The pots' burn reaches a rival town's yield, because `townRecordOf` reads the map object's population for a town you don't hold.

Grok filed its breadcrumbs v10.96 through v11.1 under `CLAUDE_BREADCRUMB_*` names. Each one's header says Grok, and the ROADMAP links those paths, so they are left where they are.

## Not this version

- The 17 ring plates want repainting, then a look, then a retag. Until then their schools draw the panel.
- The remaining he/him sentences are next (v11.03).
- Not chosen here: the player's own sex, and the three army-size numbers.
- Not built: Edge pieces, countryside and Great-Game armies, the two wage ladders, and rival trains only on the ridden March. The first combat frame was still not opened in a window.

## Receipt

`_out/release-v11_02.sha256`. Nothing uploaded.

- itch `517fa337d15a915a31214e079092052d5653983c14d4f6b8b04f6f05b3c0838a`, 473 files, 240.2 MB
- win-unpacked `65c1108e18a85e3a12c4fba4c08720e316efaff28ab24b13a753e6ca60cac416`, 178 files, 623.2 MB
- archive `4c72408a61ac27b04183cfd11d1745fb9a18c0e7218395fd5a16489d79f35ff7`, 3528 files, 1024.4 MB
- FULL `4f7a44aacb72aa6c00c84af40c35e5c13b14d4bab516486b9f2df6c606433ffe`, 797 files, 269.1 MB
- exe `6fcf97bcf0f5d8618836232f03155ffecf82923c57d02d53e802ddbd05fcbc3e`, 527.9 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.2.0-win64.exe`
