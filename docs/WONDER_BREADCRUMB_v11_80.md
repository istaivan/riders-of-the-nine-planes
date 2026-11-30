# WONDER BREADCRUMB v11.80 — The top bar acts

_Grok, 2026-10-24. Douglas: the next full sitting, go hard, and get the open systems deepened and wired. The open item was the Civ-style top bar. MUSTER, BOARD, STORES, and HOUSE listed less than their plates, and several plate rows played a click and then did nothing._

## One act

`ledgerAct` is the verb for both surfaces. Enter on an open plate calls it. A dropdown row calls `seat`, which opens that plate on the row's tab and then calls the same `ledgerAct`. A tab door only opens. Historical lines are spoken into the log. They are not given a bonus, and `legacyDoctrines` stays off the plate and off the field.

What a row does, using a verb the game already had:

- **Order.** A ground with no standing order offers `ORDER A CAMPAIGN`. That row calls `orderCampaign`, the same spend the C key uses. Once the order stands, the row says so and does not spend again. A past order is the record.
- **Works.** A stores row names the real work and calls `buildWork`. Grain and the other commodities still only open STORES. The plate's own Enter on a commodity still goes to the dominion yield.
- **Houses.** A rival house, and the player's own, open the housebook when the knowledge gate allows it. Below rumour, the old "no reliable word" line stands and the book does not open.
- **Captains.** The SQUAD column is a count. The person is `officerRef`. Enter closes the plate and opens that captain's chain.
- **Companies and wings.** A company with a leader opens that person. A wing is read aloud: a garrison opens the Demesne, horse and foot open the muster roster, and a levy opens the companies. The menu does not call `levyfolk.answer`. That would fatigue the country.
- **Wars, the powergraph, and deeds.** A coalition war opens the succession coalition and states the weight. An Edge line states the Edge. Every other war, the powergraph, and a deed are spoken. A deed is the chronicle, not a new reward.

## The housebook over the plate

The book is drawn once, at the end of `drawPeoplePanes`, after the dominion plate. While it is up it takes the keys, before the city and the plate see them. Escape closes the book and leaves the plate. The dim is a full-screen `pane:housebook`, registered after the plate's hits, so a click on the dim does not fall through. A captain row is `hv:` and calls `openChain`, which re-roots the book on that person.

A fresh boot is not a lord. `newRun` leaves `playerLord` empty until `greatGame.seatPlayer`. The player's own book is knowledge `TREE` once seated.

## Proof before the battery

`tools/v1180_harness.mjs` — `V1180 OK` (29 checks). The four drops list the real rows and the tab doors, and they keep `YOUR FACTION POWER`, `TOTAL FACTION POWER`, and the dominion town souls. Ordering spends 20 of a purse of 80 and refuses a second order. A granary spends 12 works and leaves 18. A captain click sets the chain root. Escape clears the book and leaves the board plate open. The book pane is hit-tested after the plate's tabs.

Graft: `_out/graft_bar_acts_v1180.py`. Cache-bust: every `?v=` in `live/index.html` is 11.80.

Left as they were: squared bite rates; tactician thresholds 55/30; the ceremony shortlist of five; council continuity; the countryside scale; `assizeVote`. Other nested routes besides this housebook-over-plate path were not exercised.

## Ship

`tools/battery.sh _out/battery-v1180` — `BATTERY DONE 159 ok / 0 not`. Asar checker `_out/verify_asar_v1180.py` (built from the 11.79 checker by `_out/make_verify_v1180.py`) printed `ASAR OK v11.80`. `tools/ship.sh 11.80` printed `SHIP DONE`. Probe `"version":"11.80.0"`. Receipt `_out/release-v11_80.sha256`: itch `9d45555813ade3c5f11acac79274427a7ace56fcc4787baa93692a3c57a6bb05`, exe `3214f046a8d43f26aa1f09dff32f2273ddf800a8a6596706477f73c621b27f7f` (same hash for `dist-desktop/RidersOfTheNinePlanes-v11.80.0-win64.exe`). Nothing uploaded.
