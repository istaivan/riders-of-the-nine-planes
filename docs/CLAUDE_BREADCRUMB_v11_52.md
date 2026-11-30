# CLAUDE BREADCRUMB — v11.52: The River

**Date:** 2026-10-21 · **Agent:** Claude (Fable 5.1, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_51.md`

## The brief

Douglas (2026-10-21): the next four or five versions go "gangbusters": 80% asset work on the Total War track (polyasset brag and need, budget sweeps and consolidation, additive), 20% deep systems analysis of the Great Game, the menus and the HUD ("include the HUD if there's any weird playfield stuff"). 11.52 is the river battles announced in 11.50's plan, with the exotic physics carried onto water as he asked.

## The river (`live/src/river.js`; `_out/graft_game_river_v1152.py`)

What the old Total War river battles lent, as ideas: a river no company crosses but at a FORD or a BRIDGE; the attacker must take the crossings and the defender holds the bank; a bridge is one company wide; a ford slows and soaks; the far bank is the prize.

- **On the March:** a rival field host or a bandit host met on a FORD square is fought on the great field with the rider mid-crossing (the rider attacks, left); met on a BANK (water beside the square) the host must cross to the rider. Aftermath as the open clash would have had it (the host gone; the score; the rider's hurt).
- **The field:** a course across the middle (bank to bank 3.2), a ford on the left (5 wide), a bridge on the right (2.2, one company). Nobody stands in the water off a crossing: a company that tries is put back on its bank and slides to the nearest crossing. Hold the far bank 14 s uncontested, or the 300 s clock holds the bank.
- **The plane's laws on water** (`waterLaws`, from `data.js` PLANE_TRAITS and the plane): the Rime's river is ICE (ford anywhere; heavy horse goes through it, worse under heavy gravity); the Ember's is SLAG (no ford lives; the basalt bridge is the only way); the Umbral Reach's runs by CONVICTION (a wavering company drowns in a ford); the Nodes' is RAW ARCANA (a company wades out with a different heart); the Salt's is TIDAL and the tide went out an age ago (dry bed, then THE TIDE, all at once); the Cog's bridge SWINGS on a schedule (40 s open, 15 away, with whoever was on it); the Bureau requires Form R-2 (Rivers, Crossing of); the Void has a bridge over nothing.
- **Three things measured and fixed on the way** (scratch probes, kept in this note):
  1. Both fights ran to the clock, 'held' both ways: companies wade toward the nearest foe on a diagonal, left the ford's width mid-stream and were put back on their bank, forever. A wading company now keeps to its crossing.
  2. At power 90 the attacker landed no company on the far bank in 300 s on four seeds: the field halts any company in combat, so whoever stood at a crossing's exit held it by geometry. A company fighting ON a crossing now presses on toward the far bank at a third of its pace; a ford takes two pairings of frontage, the bridge one.
  3. The bank-holder's 4,154-man company walked INTO the ford to meet the host and broke there at the wader's disadvantage. A defender on its own bank now holds the exit and does not wade.
- **After tuning (4 seeds, both ways):** a power-8 rider neither crosses nor holds against hosts of 4–9 companies; a power-90 rider crosses on 2 of 4 and holds the bank against 4- and 5-company hosts while losing it to 7 and 9, in 31–71 s.
- **Proof:** `tools/river_harness.mjs` (7). **Shots:** `_out/shots-v1152/00-river-steppe-crossing.png`, `01-river-ember-slag.png`.

## The crossings in the plan library (`_out/graft_fortcraft_crossings_v1152.py`; 80%)

A fourth shelf, CROSSING, 15 kinds drawn as CAD and minted into the same AutoCAD R12 block library as the forts (127 plans now; pack, do not cut): ford, stepping-stones, timber trestle, stone arch bridge, pontoon bridge, covered bridge, fortified bridge with gate-towers, causeway over the flats, the Cog's swing-bridge, the Ember's basalt bridge over slag, the Rime's ice road, the Void's bridge over nothing, rope bridge, ferry stage, weir with a mill-leat. The picker never hands a crossing out as a fort. `tools/gen_fortplans.mjs --force` re-mints with the prior kept, now parked under `_out/fortifications-prior/` rather than in the web root: the FULL zip counts every loose file against its thousand (940 at 11.51), and a prior is not for the page. Budget measured: the web root at 534 of 1,000 files, 261 of 500 MB; the right moment to pack into one `.pax` is when 11.53's heightfields arrive.

## The 20%: a field-wide finding, measured

Tracing one river fight (seed 11520, power 90 holding) second by second: a 2,654-man horse company lost to two companies of 370 on the bridge. The Great Field's melee (`battlefield.advanceTactical`, since v10.78) takes **each side's losses in proportion to its own `men0` per pairing** (`leftLoss = (0.012 + r·0.015) · leftU.men0 · dt · factor`), and a company breaks on its own fraction (≤ 0.22). So a big company engaged by two small ones loses two pairings' worth and routs while numbers count for nothing; only `fieldcraft.meleeFactor` (flank, rear, hill, charge, spears, fatigue) and the siege's and river's local weightings tell. It explains the sieges' first results (8,500 broke against 3,100 in four seconds) as much as the river's. **For 11.55:** decide whether the melee should weigh mass field-wide (the root of the men ratio, half to double, as the siege gap and the river now do locally) and measure the Great Field's verdicts before and after across the house battles the world lays. The 11.51 findings on the board (the player's lord paid each tick while the HUD stands still; one runaway house per world) stand as recorded there.

## Owed

- A river read from the real ground: the course is laid across the middle; `battleground.reachGround` already carries the March's water, so the course could follow it.
- The locales (11.53) will want the river to bend with the ground.
- Ordering a company to a crossing by a click.

## The runaway house, attributed (the 20%) V1152_ESCHEAT_PUMP

Three probes, kept: `_out/probe_runaway_v1152.mjs` (the top house's income, seizes, wars and bites over 200 real ticks), `_out/probe_attribute_v1152.mjs` (every call of the background tick wrapped: all of the top house's gain is inside `GreatGame.step()`, which runs once a tick) and `_out/probe_attribute2_v1152.mjs` (the phases inside `step()` wrapped).

- Seed 1151: the top house (`keep`, seated, 0→8 holdings, no seizes, no wars) ends at 1,937. Ground income over 200 turns: 676; the agenda: 200; **`consolidate` → `escheat`: +1,516**; coalition bites: −500 (40 of them).
- Seed 2026: the top house (`keep`, a cadet branch, 1–4 holdings) ends at 1,966: income 1,067; agenda 197; **escheat +970**; bites −285.
- **The line:** `GreatGame.escheat(lord)` (greatgame.js 1317) re-files an over-allowance house's surplus parcels to the houses with the FEWEST holdings and pays each taker `+2` power a parcel (1340); the loser pays nothing. At era 0 `holdingAllowance()` is 1, so every house with two holdings is over it; the war and expand houses take ground, the Surveyor re-files it every turn ("cannot hold it all" is the most repeated note on the board), and whichever house is always the smallest receiver is paid every turn. Land churns; power is printed on every transfer. `coalitionAgainst` (1356) pays its takers +2 a parcel the same way.
- **For 11.53 (measured before and after with these probes, the world harness and the battery):** make the transfer zero-sum (the loser −2 as the taker +2), and let a taker receive escheated land only while it stays within the allowance after receiving (which stops the perpetual churn). The player's lord paid each tick while the HUD stands still (11.51's finding) remains separate, and remains for 11.55.

## V1152_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 by `tools/ship.sh 11.52`. Battery `_out/battery-v1152` 131 ok / 0 not. Probe `11.52.0`; receipt `_out/release-v11_52.sha256`; FULL zip 944/1000 files. Nothing uploaded; the root stayed ASCII. (V1152_RELEASE_RECEIPT)
