# BREADCRUMB — v10.79 (2026-10-15) — Wonder's well-meant misses, measured

## What v10.78 already was

v10.78 shipped Medieval Total War tactical commands: unit selection, rally, withdraw, and mid-battle autoresolve. The code is marked in `live/src/battlefield.js` and `live/src/game.js`. No breadcrumb was written for it. This note does not reopen that work.

## What was wrong, and what v10.79 does

Each item was read in the tree before it was changed. The marches harness checks 0–10 pass. The battery at `_out/battery-v1079/SUMMARY` reads `BATTERY DONE 56 ok / 0 not`.

1. **Treaty rows invented pacts.** `treatyRows` used to read `wars`, `truces`, and `pacts`. The board has none of those fields. The plate now reads coat kinship (`relationOf` / `RELATION`) and an outsider truce. A feud is the only row that counts as war. Harness check 5.

2. **Militia and March relief were written and not called.** A populous client with no garrison now raises militia through `planRelief`. An outclassed March dispatches `planMarchRelief`, and that column can arrive while `state === 'march'`. Harness checks 6 and 7. Rival houses on the board send columns through the same `planRelief` (`boardRelief`).

3. **Rival carried trade was a hash stipend.** `rivalCircuit` now buys and sells with `priceAt` on the house's own towns. A board town is read at `region.town.setting`, which is where the country puts the market. No map, or no spread, books 0. Difficulty `rival` scales that profit, and the chest, the standings, and the running total all book that one number (`sinews.js` season account).

4. **A frontier claim said it had founded a town.** Both the rival path (`greatgame.js`, chest over 60, ¤40) and the player's path (`game.js`, coin at least 200, ¤100) only annex a region. The log now says so, and the rival path no longer increments `founded`. A town is still the wagon in `settlersArrive`. The two purses were left as they are.

5. **`foeHp` was never read.** `foeHpNow` applies `difficultyNow().foeHp` at the ten combat spawns that used `proto.hp`. Standard stays 1. Storybook turns 100 into 65. Harness check 8. Benign fauna (`hare`, `hart`, `dove`) are not scaled.

6. **A rival's wonder was declared by whoever disliked the player.** `favour` is the house's feeling toward the rider. For the player's own wonder that is the right hatred. For a rival's wonder the declarer is the house at feud with the builder, or, if nobody is, the strongest other house. Harness check 10.

7. **The smiths' fee minted a great person, including at the top grade.** A paid grade now raises the workshop one step and refuses, without taking the coin, at the top. It does not push `greats`. Harness check 9.

## Left open

- The two settler purses: a rival stakes ground from a chest over 60 for ¤40; the player stakes from coin of at least 200 for ¤100. Same verb, two gates. Not silently unified.
- `difficulty.rival` scales the circuit. The column's comment also names jealousy and power drift. Those still do not read it.
- Artisans' outputs equipping soldiers and officers remains the v10.30 Soon item.
- Wagon interception was already `raidCaravan`. It was not rebuilt.

## Ship

`tools/ship.sh 10.79` finished. Probe reported `10.79.0`. Asar verify, portable check, and the depot step all exited 0. Receipt: `_out/release-v10_79.sha256` (itch zip 240.1 MB, 474 files; exe 530.7 MB). Nothing was uploaded. The zips were packed before this receipt paragraph was added to the breadcrumb.
