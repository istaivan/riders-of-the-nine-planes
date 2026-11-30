# BREADCRUMB — v11.05 (2026-10-18, Claude) — she rides

Douglas, 2026-10-18, to "Can the rider be a woman, and how is that chosen?" and to "rivals carrying and dropping Edge pieces, and gifting pieces between houses": "the answer is yes to all four … and yes to all of 'if you want more'". He did not say how the rider's sex is chosen, so this version chooses it the way the mount is chosen, and says so.

## The rider can be a woman

`live/src/ridersex.js` is the rule:
- **As drawn** is the default. A new rider is a woman or a man, an even split, hashed from the run seed, so a seeded run always rides out with the same rider.
- **A woman** or **a man** can be fixed instead. R in the pause menu cycles the three, on its own row under Pick Specific Animal, by key or click. The choice is remembered in its own small store and applies from the next new game, because who started this ride is already settled. No privilege gates it: unlike the mount, this is not a reward.

The one fact sits on `player.sex` and `ascent.sex`, so `gender.sexOf` answers for the rider as for anybody. It rides the save. A Journey saved before v11.05 stored nothing, so its rider stays the man he always was.

What reads it:
- `playerAddress` now passes `feminine`. It never did, so every title the rider earned came out in the man's form. An unranked woman is "a cavalière, cavalière": the leading noun was fixed at "a cavalier", and `_out/graft_ridersex_noun_v1105.py` gives her her own.
- The bar's rank (`ascent.feudalRankName`) feminizes: Baroness, Duchess, Empress, and a Marquess's lady by the house's own variant.
- The kin's herald calls her "my lady".

## Edge pieces among the houses

The two rows v11.04 left open, built with one rule for every house, yours included:

- **Carrying.** About one house in eight starts with one raw piece, seeded per house. A house whose riders break an outsider's host first takes its corpse stack, as you would.
- **Falling.** `greatgame.seize` is the one function by which any house takes ground off another, and the player's own seat goes through it too. When it succeeds, one piece the loser carries passes to the taker. You win one when you take a carrier's ground, and you lose one when yours is taken. The board notes it and the season says it aloud.
- **Gifts.** A house at favour 8 or more that carries a piece may send you one, about one season in six, hashed so a seed repeats.
- **One purse.** The board's seat for you carries the game's own purse. Each season a purse that drifted (a fresh seat, a load) is merged in and re-pointed, so no piece is lost between the two.

## Measured

- `tools/ridersex_harness.mjs`: all ok.
  - The draw splits evenly, a seed repeats, and a choice holds.
  - With "a woman" chosen, rider, ground and body carry one fact. Her address is "a cavalière, cavalière", and her rank on the bar is Baroness (a man would be Baron).
  - The save carries her, a restored Journey keeps her, and a pre-v11.05 Journey keeps its man.
  - The pause sheet carries her row on top, and R cycles it (f → m) without resuming.
  - 3 of 27 houses start carrying a piece. After the board has grown, one house takes ground off a carrier through `seize`, and the heartcoal goes with it. A friend at favour 9 sends a vial of root-sap. The board's seat carries your own purse.
- Two harness traps, measured with probes and recorded in the harness:
  - Booting another game re-points the key listeners at it (`dom.resetListeners`), so a key sent afterwards reaches the last game booted (`_out/wonder/probe_pause_r.mjs`).
  - At turn 0, no house borders another (316 of 316 pairs off the front); after 160 board steps, seizes land (`_out/wonder/probe_seize.mjs`).
- Battery `_out/battery-v1105/SUMMARY`: 79 ok / 0 not.
- Asar `ASAR OK v11.05`. The muted probe reported `11.5.0`.
- `live/tools/gen_job_plates.py` (v11.08's painter) was written just as this battery ended, so it rides in these zips unused. It changes nothing until v11.08.

## Not this version

- Her face. The rider is drawn as the `@` and the mount's pictures, so no portrait of the rider exists to choose.
- Rivals working their own pieces onto their towns. A house carries and trades pieces; working them waits for its towns to be read by `townYield` the way yours are.

## Receipt

`_out/release-v11_05.sha256`. Nothing uploaded.

- itch `1ac6aeb4c4595ce9775b32ac34e9ba5a7ea65ef7895154667e7536ba0a546ad6`, 476 files, 240.2 MB
- win-unpacked `3ac050c5b3e12125c23883d48b57420871dd90021b5f4c722418279804e574d0`, 178 files, 623.2 MB
- archive `d9de1f1451581aa140b75a8d8852465e9ab191823cb5970513f44cfb7892d4fb`, 3537 files, 1024.4 MB
- FULL `d99dc330773877d418034405ce60043edaa643eaf8f022b609276aa859c1a33c`, 806 files, 269.2 MB
- exe `d5a9fdf37a426764a9f1b44398995958f5ec984ead0b23993cd21f37ca61ec93`, 527.9 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.5.0-win64.exe`
