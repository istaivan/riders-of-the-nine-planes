# BREADCRUMB — v11.04 (2026-10-17, Claude) — what the outsider leaves

Douglas, 2026-10-16: "roadmap that we would get unique technologies from dealing with the Edge creatures … more likely from harvesting their gear or dead corpse materials" — "really neat things that are limited supply" — "an Edge corpse has a byproduct that does faction wide benefits or buffs a town or several towns before the corpse's body parts are exhausted" — "what if an edge creature gives 4 chunks of blah, and these blah chunks give Gaia's Blessing from master of magic … to like four towns and then you've run out of it" — "only certain artisans would be skill-level enough to process the Edge creature pieces".

The design was written down that day (ROADMAP v10.85 note, ledger "Later — Edge pieces") and carried as "Not built" for nine versions. This version builds it as written.

## What this version does

**A corpse is a short stack of one material, and the stack runs out.** Each of the six outsiders leaves its own:

| Outsider | Leaves | Worked by | Onto one town |
|---|---|---|---|
| the Oculant Tyrant | 4 lens-jellies | an aether tower or above | parchment +3 |
| the Maulwyrm | 4 lumps of heartcoal | an ember tower or above | iron +3, coin +2 |
| the Hoar-Leviathan | 3 lengths of rime marrow | a rime tower or above | grain +2, salt +2 |
| the Pyrelisk | 4 glaze-shards | an ember tower or above | walls +6 on the town's guard |
| the Grave-Regal | 4 vials of root-sap | a green tower or above | grain +4 and a hearth lit (+1 soul): the ground's blessing |
| the Un-Colossus | 2 nail-bones | an umbral tower or above | house-wide: every town of the house +2 coin for 4 seasons |

- **One piece, one town, and then that piece is gone.** Four vials of root-sap bless four towns, and a fifth asks an empty purse.
- **Only a matching hall at its third tier or above** (`townground.js PROFESSIONS`, tier index 2 or 3) can work a raw piece. A hedge hall, or a hall of another kind, refuses and names the hall the piece wants. The piece stays in the purse.
- **K on the March, at a town of yours,** works the piece its hall can work, the one you hold most of. Anywhere else, K says what you carry.
- The fall of an outsider says what it left and where to take it. The purse rides the save.

**One function, both sides.** A worked piece's lift rides `country.townYield`, which the bar's projection, the season's booking and every rival house's board read. Glaze-shard's walls ride `nests.townGuard`, the one town-guard scale. `townRecordOf` carries a map town's worked pieces, so a rival town reads them by the same functions. The nail-bone's seasons count down in `tickStores`, after the booking, so it pays exactly four seasons.

Rime marrow "keeps grain and salt through frost" in the design. This game has no frost season to keep them through, so the lift is the keeping. That is said here rather than a winter invented.

## Measured

- `tools/edgepieces_harness.mjs`: all ok.
  - Root-sap lifts grain by 4 through `townYield`; heartcoal lifts iron 3 and coin 2; glaze-shard raises a town's guard 8 → 14.
  - The Grave-Regal leaves 4 vials, and the log says what to do. The purse rides the save.
  - A hedge-wizard refuses and names the green tower it wants. A green tower works a vial: the hearth goes 10 → 11 souls, grain 12 → 17, and 3 vials are left.
  - The season books what the towns project. One nail-bone lifts the house for 4 seasons and then is gone.
- `edgepieces.js` self-check is in `tools/selfcheck.mjs`: 133 modules, 0 failing.
- Battery `_out/battery-v1104/SUMMARY`: 78 ok / 0 not.
- Asar `ASAR OK v11.04`. The muted probe reported `11.4.0`.

## Not this version

- A rival carrying a raw piece or a finished rarity, dropped through the loot that already falls when that rival falls.
- A piece given by the favour and oath doors that already move gifts.
- Not chosen here: the player's own sex, and the three army-size numbers.
- Not built: repainting the 17 ring plates, countryside and Great-Game armies, the two wage ladders, and rival trains only on the ridden March. The first combat frame was still not opened in a window.

## Learnings

- `Game.log` is capped at `LOG_KEEP` (40). Once it is full, its length does not move on a push, so `log.slice(lengthBefore)` reads nothing. Read the tail.
- A harness staged for a later version sits outside `tools/` until its module exists: the battery globs `tools/*_harness.mjs` the moment it starts (`_out/edgepieces_harness_v1104.mjs` was installed by the graft).

## Receipt

`_out/release-v11_04.sha256`. Nothing uploaded.

- itch `1cd8f2741b3789abb67d857a93e2735e43823cd049ff72fbb4fd9a284bc066b4`, 474 files, 240.2 MB
- win-unpacked `ebd8e93b16b771c5e143cf82ca025b2554e04c017c311c1e038a8ee0b143c1d9`, 178 files, 623.2 MB
- archive `3bbf35b2e594ba7cc778fa33aec9a667513aa1cbfc70eed784fc5e4ecb6523d3`, 3533 files, 1024.4 MB
- FULL `1a7280ca6f5a0b7e4ad71c695b01f6abaabb336d9765f7e25c1184d6fada3251`, 802 files, 269.1 MB
- exe `ae0625c1adff70cd44b37b3405714f6c28a626efc8cbbdaeb72d9cd005ab8abb`, 527.9 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.4.0-win64.exe`
