# BREADCRUMB — v10.80 (2026-10-15) — one stake, and the rival column

## What was left open at v10.79

Three items. Each was read again before it was changed.

1. **The frontier claim had two purses.** A rival staked from a chest over 60 and paid ¤40. The player staked from coin of at least 200 and paid ¤100. Same verb, two gates. The wagon was never that verb: `SETTLE_COST` is still ¤60 for you and ¤30 for a rival, and each keeps twice that in reserve before a town is sent.

2. **`difficulty.rival` scaled the circuit only.** The column's own comment also names jealousy and power drift.

3. **Artisans were logged as still the v10.30 Soon.** That row was stale. v10.40 already sums workshop tiers for both sides (`artisanTiersOf`), adds them to the player's muster, issues specialty pieces to the player's officers every season, and stamps `artisanEdge` on every lord for the deciding battle.

## What v10.80 does

1. **One claim.** `claimFrontier` in `reach.js` is the only stake. The price is the one the chronicle already named, ¤100, and the house must hold twice that (¤200) before it spends. That is the player's old gate, and it is the wagon's reserve shape. The rival's chest now uses it too. A rival who used to claim at a chest of 61 no longer can. Both sides take the same frontier (`frontierOf`, then anything not already claimed) on the same sixth-season beat. A town is still the wagon in `settlersArrive`. The reach self-check stakes a real lattice from a coin purse and from a chest and gets the same region and the same ¤100.

2. **Drift reads the column.** `seasonAccount` already held `press`. The power step was `round(balance / 8)` and ignored it. It is now `round((balance / 8) * press)`, still clamped to −4..4. Standard is the old step. On the fixture (balance 16, upkeep of 20 men) the economy harness measured standard +2 and folly +3. Storybook's 0.70 steps +1 on that same balance (`sinews` self-check). The player's own `playerSeason` is a different, gentler bill and is not this column. Trade is still the one pressed number booked into the chest.

3. **Jealousy reads the column at the elevation, and `jealousyFor` stays pure.** `jealousyPressed` multiplies the dip and the arms and keeps the caps (dip 9, arms 3). The first F10 on a fresh board is the prepped path, because the parcel takes a garrison, so the unscaled dip is 1. The economy harness measured that elevation: storybook 1, standard 1, folly 2. Storybook does not separate from standard there, because 1 × 0.70 rounds back to 1. The unprepped self-check does separate: step 1 dips 2, 3, and 5.

4. **The artisan outputs are one pair of functions.** `workshopLevyBonus` (cap 6) and `workshopEdge` (cap 24, four per tier) live next to `artisanTiersOf`. The muster and every lord's edge call them. The numbers are the v10.40 numbers. The artisan harness still sees levy 12 at tier 2, a master's sallet on the retainer, and an edge stamped on the lord. Rivals have no kit roster, so their men take the edge, which is the analogue v10.40 already wired. Nothing issues a second set of pieces to `this.party`.

The first full battery failed once on `66p2`, "T on March city tile did not press and acquire town". Run alone, that check passed. The press salt is `x * 31 + y * 17 + turns + 811`. On this fixture the cut is 95, so a roll of 95 or more leans and the town does not take the oath. The march's start tile is not stable across processes, so about one tile in twenty never comes over. The check now stands the rider on 0,0, marks anything already there gone, and presses. That tile rolls 11 and joins. A later screens run then failed `57-archspot`: the boot's cave had no open floor within bow range of the archer. The same check had passed on the run before. The fixture now clears three floor tiles on the archer's row and drops ice walls on that span, so the check is the shot. Neither miss was the claim, the drift, or the jealousy. The rerun reads `BATTERY DONE 56 ok / 0 not`, and `screens_harness` is one of the ok lines.

## Proved before the battery

`tools/selfcheck.mjs`: 114 modules, 0 failing. Economy harness: 0 failing, including the drift step and the elevation dip. Artisan pipeline harness: all checks passed.

## Ship

The battery at `_out/battery-v1080/SUMMARY` reads `BATTERY DONE 56 ok / 0 not`. `tools/ship.sh 10.80` packed the zips, the exe, and the depot, and the muted probe reported `"version":"10.80.0"`. Receipt `_out/release-v10_80.sha256`. Nothing was uploaded.

This paragraph was written after the zips were packed, so it is not inside them.
