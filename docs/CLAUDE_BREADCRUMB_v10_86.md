# BREADCRUMB — v10.86 (2026-10-17, Claude) — sixteen times the names, nests on the March, the bottom line explains itself, the D rides the March

Douglas: "continue equally vigorously down the remaining roadmap items exactly as you suggest". The v10.85 list was names, nests, the overland bottom-line hovers, and the green D on the March. All four are in this ship.

## Names at sixteen times, compounded (Douglas 2026-10-16 07:33)

`live/src/onomasty.js` is the name forge. It does not replace the old lists: every caller still draws from its own list one time in four, so the names already met keep turning up. The rest of the time the forge compounds:

- **A given name** is two Old English / Norman themes fused (78 first themes against 45 masculine and 46 feminine endings: Ald+ric, Ead+gyth). A neutral set adds plain words (Sloe, Tarn) and its own endings (Ashling). The seam fuses the way names do: a doubled letter is spoken once (Wulfrith), and colliding vowels drop out (Beeen became Ben).
- **A byname** takes one of six forms: a patronymic (FitzAldric, ap Osric, Godwinson; verch / -sdaughter for a woman), a home town (of Thornhythe), a place in town (of the Low Causeway), a trade (the Lorimer, from 90), a nickname (Crook-Shank, 48×40), or a quality (the Unhurried, from 90).
- **A town** is a head and a tail fused (130×70, which includes the settlers' old 20×16). It may carry a word before (Nether, Chipping), a word after (Magna, under Edge), or belong to somebody (Hulme's Folly). A house town keeps its house stem first, so the map still says whose it is (130 endings, where there were 7). A deep town has 149 endings and adjectives (the Drowned Gallery, Vael's Sump).
- **House stems** are 48×30 compounds, beside heraldry's twenty.

Old against new, counted (`_out/probes/probe_namespace_old_v1086.mjs`, `onomasty.spaces()`, both proved in the self-check):

| Name | Old | New |
|---|---|---|
| A person | 21,888 | 255,193,624 |
| One gender's given names | 12 | ≥1,489 |
| Epithets | 12 | 30,179 |
| House stems | 20 | 1,440 |
| Settlers' towns | 320 | 9,094 |
| Endings per house town | 7 | 5,432 |
| Endings per deep town | 9 | 3,427 |

Sites wired (`_out/graft_names_v1086.py`): folk (every retainer and soldier, and rivals' kin), rulers' given names and epithets, house stems, the inn's agents, stepchildren, vassals and their roads, settlers' foundings, March house towns, country towns, deep towns. Every site that drew one `rng()` still draws exactly one, so the rest of a seed's world (arms, mottoes, portraits, the March's layout) is unchanged. The peers (`folk.peerName`) are unchanged because they mirror `go/peerage.go`.

Found on the way and fixed (`_out/graft_orderstem_v1086.py`): "The Order of Ardley"'s town was named "Order Edge". The stem-strip removed "The " and kept "Order"; the old ends made it "Order Ford". "The Order of" is now stripped as one prefix.

Douglas also asked, in the same message, for names for "monsters and equipment and all the item types, and named artifacts". That is NOT in this ship; it is roadmapped.

## Nests on the March (Douglas 07:58)

`live/src/nests.js` holds the rules and their self-check; `_out/graft_nests_v1086.py` puts them on the March.

- **18 peoples** in four forms: bandit lairs (brigands, reavers, sky-reavers, deserters), native villages (hobgoblins, gnolls, ogres, lizardfolk, boggarts, hill-clans, cinderfolk, rimefolk), dens (goblins, bugbears, beastmen), and barrows, the small dungeons (kobolds, troglodytes, gloamkin). Three nests in four are of a people of the plane's arcana.
- **Civ 1–3's red barbarians, mapped:**
  - Nests are placed away from every town and from the rider.
  - A war-band leaves every 3–5 days, with a third to all of the nest's strength.
  - Bands make for the nearest town, or for the rider within 5.
  - A band that beats a town's guard carries coin home to the hoard.
  - A new camp rises in unscouted country (12% a day, under the cap).
  - Nests and bands are drawn red, with their own arms in the corner.
- **One clash rule:** `caravans.clash`, the same rule the reprisal column uses. Strength sits on the road's scale: 6 + 3×depth + the people's bonus.
- **Storming:** riding onto a nest asks y/n with the odds, the gold and the booty count; y storms it.
  - **Gold** is "fairly good": (40 + 15×depth + 2×strength) × the people's purse, plus the hoard. A caravan, by comparison, carries 10–48.
  - **Booty is war gear first** (`gatherBooty`), about a piece for every four of the nest's strength.
  - **Booty dresses the low foot en masse** (`dressTheFoot`). The lowest-ranked man who can use a piece and is improved by it takes it, and nobody gets a second piece while another man could still use one.
  - **The down-sale:** what a man takes off sells at half its worth, and a piece nobody is improved by sells at six-tenths. These are the artificers' rates and worth (`specialty.issue`), so there is one scale. The comparisons go to the log (`re-armed — <man>: <piece> (<worth>) over <old piece> (<worth>)`) and every piece goes on the spoils ledger.
  - With no army, the booty goes to the pack and the overflow is sold.
- **Everybody else does it too:** a rival house with a town within 14 of a nest goes for it (8% a day), by the same clash. Won: the gold goes to its chest and its power rises by one (its foot re-armed). Lost: its power drops by one.
- **Measured fault fixed:** the first booty drew any item, and thirty draws gave five pieces a Household man can wear (`_out/probes/probe_nests_dbg_v1086.mjs`). That is now `gatherBooty`. A raw LCG's first draw on neighbouring seeds sat in 0.62–0.78; `nestRng` now scrambles its seed first.
- **Save:** the nest's state (including its bands) rides in one `nest` field on the site, and a razed nest stays razed (`journey.packSite`). Bands live inside their nest, not in `caravans`, whose serializer would have turned a band into a trade train.

`tools/nests_harness.mjs` covers seeding, the hover, a band closing on a town, n and y through the real `marchMove` and keys, gold and dressed soldiers, a band on the rider, a house razing, and the save round-trip. Screens: `_out/shots-v1086-nests`.

## The March's bottom line, and the D on the March (Douglas 07:56; roadmap 4)

- DAY, TRAVEL, ESSENCE, HP and MOUNT each show a card above the bar on hover.
- The MOUNT card carries her picture, her name, and her share of the hit points. That share is her own base, plus levels, plus what the pair wear, which is how `applyKit` builds the pool. It also lists the worn effects: hers (barding), the rider's, and both, by the kit page's own `kitBonuses` / `bonusLine`.
- The green D is drawn on the March after the frame clears its rows, beside the bar (or under the heading when the bar is full). A real pointer click on it hands down the company (`tools/passdown_harness.mjs` §4–5).

## Found by the battery and fixed: a wonder that was never feared

The first battery (`_out/battery-v1086-first`) failed `wonders_harness` §5, "no fear moment". Measured (`_out/probes/probe_wonders_copy_v1086.mjs`): the rival's work (11 required) went from 8 to 11 in one season. A season's work adds at most 2; the third point was a wonder-stone train arriving (`caravanArrives`), which never asked whether three quarters were crossed and could finish the work outright. The rule is older than this version. The new house stems changed the lords' ids, and the ids seed which trains set out when; that is how this seed met it. Now `wonders.fearDue` (three quarters reached, not yet feared) is read by both sides each season, and a train's stone raises the work but leaves the finish to the season (`_out/graft_wonderfear_v1086.py`).

The same first battery failed `save_harness` 1-coin once (137 coin came back as 81). It did not happen again in five reruns of the harness or in a traced restore (`_out/probes/probe_savecoin_v1086.mjs`), and it has not appeared in any earlier battery. Its cause is not measured. It is recorded here and not claimed fixed.

## Ship

See the ship section of `docs/WONDER_HANDOFF_LIVE.md` and the receipt `_out/release-v10_86.sha256` once shipped.
