# BREADCRUMB — v10.82 (2026-10-15) — the turn pays what the ground pays

## What the board still did

v8.30 taught every season to read `houseIncome`: coin and grain from the parcel, the chest, a small drift of power. The board turn never took that reading. `greatgame.step` still added `holdings.size * 2` and subtracted `floor(holdings.size * 0.6)`, every house, every step, including the rider. A Bloomfield and a Slagworks of the same size paid the same two. The season's real purse was a nudge of at most four beside that.

The player's own season was a gentler bill on purpose (divisor 6, clamp −2..4) and it did not read `difficulty.rival`. Rivals' drift and the circuit already did.

## What was measured

Seed 31's lattice: 297 regions, 103 towns. Region coin min 3, p25 9, median 18, p75 24, max 81, mean 20.33. Thirty houses, almost all on one region, old turn-pay summing to 61 against 757 coin. The median is the baseline the turn still pays (2 per holding, and the old upkeep). Each 9 coin past that median is one more power. A plane key on this turn is one seat. The season's `houseIncome` still reads a plane as a country (three times the seat).

A balance of 12 steps the player 2 at standard, 1 on storybook (0.70), 3 on folly (1.60). The gentler clamp stays.

## Proved

`sinews.js` self-check inside the full run: 115 modules, 0 failing. The great-game harness, four seeds, 400 turns each: 400 battles, 186 took ground, 54% did not simply succeed, ground held 123 → 788, 6 houses driven off, 28 still holding. House Thornevale ended at 8620 against 1 at the foot. The board still moves, and a rich seat pulls away.

## Ship

Battery `_out/battery-v1082/SUMMARY`: 56 ok / 0 not. Shipped. FULL zip 978 files (the cap is 1000; 22 left). Receipt `_out/release-v10_82.sha256`. Nothing was uploaded.
