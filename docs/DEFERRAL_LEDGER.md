## Update 2026-11-12 (v12.06 — the monster stage)

Douglas, after 12.05 shipped. Total War battles draw non-humanoids as their own bodies. The authored file for each id is still owed to Aura AI's Fable 5.2. `model` stays null until that file exists. The card counts the beasts that are there.

| # | Item | Status | Evidence |
|---|---|---|---|
| monster-stage | Total War bodies for non-humanoids, with the real squad count on the card | IN v12.06. The stand-in is drawn. Every id is owed one file from Aura AI's Fable 5.2, and `model` is null until that file exists. An Edge Beast is one, and massive. A squad of the same kind is the number that are there. The card says that number. | `V1206_MONSTER_STAGE`; `v1206 monster stage OK 90` |

## Update 2026-11-12 (v12.04, Grok — the bar, the gate, the records, the word)

| # | Item | Status | Evidence |
|---|---|---|---|
| bar-wheel | A clicked skinny vertical bar should take the wheel and not the zoom | FIXED v12.04. Party, log-v, splash, reference plate, Aleph realm. The strip disarms when the pointer leaves. The flat log is not armed | `V1204_BAR_WHEEL`; party rows `OK 47` |
| pack-loot | The three gate notes below | FIXED v12.04. Spare count, Endow on a house town, one essence purse, household line on a seat | `V1204_PACK_LOOT`; `v1204 pack loot OK 25` |
| wolfs-head-records | The five unplayed roads had nowhere to land | FIXED v12.04 as records only. No plate, no button, no map mark | `V1204_WOLFS_HEAD_BACK` |
| map-word | A risen retainer painted as the word undefined | FIXED v12.04. Enlist at promotion and succession. The map mark falls back. Look does not say the word | `V1204_MAP_WORD`; `v1204 map word OK 23` |
| wolfs-head-road | A playable road back on the Customs page | FIXED v12.05. Five keys, and only for a road the ride's facts open. A missed amnesty leaves the outlawry. F still pays the fine | `V1205_WOLF_ROAD`; `v1205 wolf road OK 25` |

## Update 2026-11-12 (v12.03, Grok — the panes answer) V1203_PANE_KEYS

Douglas, after 12.02 shipped. The window triple in a town was drawn and did not answer, and the south of a town sat under the spell pane unless you zoomed out.

| # | Item | Status | Evidence |
|---|---|---|---|
| pane-verbs-town | – □ ✕ on the spell bar, the event log, and the party pane did nothing in a town | FIXED v12.03. One handler ahead of the town return and the march return. The drawn town's three corners answer. Battery `186 ok / 0 not` | `live/src/panes.js`; `tools/v1203_harness.mjs` OK 34 |
| pane-reset | No key put every pane back | BUILT v12.03. Home, on a plane, in a town, and on the march. The Atlas keeps Home. A chip sits on the spell ribbon | harness 2–5, 6c–6d, 8 |
| town-south-glyph | At zoom 1 the rider's `@` in the south of a town was under the open spell pane | FIXED v12.03. The map fits under the live pane. 503 < 590 at 1280×800. Zooming in can still slide it under; the triple clears that | `townGroundCeiling`; harness 7–7c |
| town-kit | `I`, `O`, and the saddlebag's `i` inside a town set a flag and never drew the page | FIXED v12.03. The town branch draws the saddlebag, the pack, and the company. Escape closes each and stays in the town. A step does not walk under the company or the bag | harness 9–11c |
| pack-loot | The green circle, which towns take spare spoils, and the essence bargain | OPEN, unchanged. Schemed in the row below. Not this cut | V1202_SOON_PACK_LOOT |
| party-direct-reports | The pane could say six squads and paint two rows, and a cavalier's men stopped at the old riding mark | FIXED v12.03. The inner six stay the floor. Direct reports are rows under them, and the scroll reaches the last. A parcel can still be fully manned | `paneRoster`; `tools/v1203_party_rows_harness.mjs` OK 20 |

## Update 2026-11-12 (Grok — pack loot at the gate) V1202_SOON_PACK_LOOT

Douglas, while 12.02's battery was still running. Three notes, one scheme. Not built in 12.02. No new plate. The Assize is not in it.

| # | Item | Status | Evidence |
|---|---|---|---|
| pack-loot-witness | The green circle on the overland D does not show whether a town endowment left the pack | FIXED v12.04. The badge is the spare count, under 14 and over | `v1204 pack loot OK 25` |
| pack-loot-towns | Some towns never offer to take the pack's spare spoils, including towns the rider already holds | FIXED v12.04. A house town offers the row. A seat says the household wears them | `offerGateEndow` |
| pack-loot-bargain | Spare spoils should negotiate the way an essence gift already does | FIXED v12.04. One purse. Essence in hand is not spent. Your own town does not come over | `endowTownSpoils` |

## Update 2026-11-12 (v12.02, Grok — the march-out) V1202_MARCH_OUT

| # | Item | Status | Evidence |
|---|---|---|---|
| march-out-film | A Total War field may set the rider on the other map only as a real cutscene, and the reason has to be visible | SHIPPED v12.02. Four pictures: the open door, the pursuit (foe ahead), the withdrawal (a standard stays, and only on a loss back the way they came), the shelter (the named steading on the far side, trail minus one, the ride not skipped). A draw stays. A plain win stays. Both directions. The field's own figurine. Harness 27. Battery `184 ok / 0 not`. Probe `12.2.0`. Receipt `_out/release-v12_02.sha256` | `live/src/marchout.js`, `live/src/fieldfigure.js` |
| steading-night | An outlawed column making for a steading through a door | SHIPPED v12.02, the one night only. The larger hiding is still owed | `live/src/outlaw.js` `shelterNight` |

## Update 2026-11-11 (v12.01, Grok — the march-out bar) V1201_SOON_MARCH_OUT

| # | Item | Status | Evidence |
|---|---|---|---|
| march-out-film | A Total War field may set the rider on the other map only as a real cutscene | The bar was the permission. The film is the v12.02 row above. v12.01 shipped the same-map return and did not paint the film | `ROADMAP.md` V1201_SOON_MARCH_OUT |
| same-map-return | A decided field was sending every host back to the roguelike | SHIPPED v12.01. Battery `183 ok / 0 not`. Probe `12.1.0`. Receipt `_out/release-v12_01.sha256` | `live/src/game.js` V1201_SAME_MAP |

## Update 2026-11-11 (v12.00, Grok — One Sum) V1200_ONE_SUM_BUILT

| # | Item | Status | Evidence |
|---|---|---|---|
| one-sum-souls | A counted town and the Company page disagreed | BUILT v12.00. `population != null` uses that census. No census keeps the strength-6 floor | `column.js`; harness 2a-2b |
| one-sum-garrison | `garrisonSize * 3` was added again on top of a strength that might already include it | BUILT v12.00. `postedMen` is the muster row and the campaign count. Recall subtracts the bake | `squads.js`; harness 3a-3e |
| one-sum-watch | The muster said "its watch" and named no men, after the watch had men | BUILT v12.00. The row shows `WATCH.men`. A seat is 0. Kit is not men | `musterplate.js`; harness 4a-4b |
| one-sum-labels | Bite, ground souls, and board power shared words | LABELED v12.00, not unified. Company and party say BITE. The splash deck says what that figure counts. Ribbon cards name the ground census and board power | `game.js`; `screens.js`; `dominionplate.js` |
| sanctuary-overclaim | Customs and the log said nothing else is done | FIXED v12.00. The forty days pass and the ride goes on | harness 6a, 7e-7f |
| parcel-card | Rival garrisons, then the same decay, a filed card forgives it | BUILT v12.00. File of four. One man a season, this cut's step, not a dial. Once a season, after payday. The player's card is on `ascent.ground` | `ground.js`; harness 5a-5b, 7a-7d |
| wolfs-head-rest | The larger steading-hide, rob-and-endow from an Accuser's train, the wager, the map mark and its price, the other five roads, rivals running the arc, sixteen variants, THE BILL, honours | OPEN. The Parcel Card's decay is no longer in this list. One night in a steading, the trail falling a step, is the v12.02 row | `docs/ROADMAP_SOON_THE_WOLFS_HEAD.md` |

## Update 2026-11-11 (v11.99, Grok — The Hunt) V1199_HUNT_BUILT

| # | Item | Status | Evidence |
|---|---|---|---|
| town-watch | A peaceful town is not a strongpoint, and it still stands a watch | BUILT v11.99. Zero until the town is yours. The season it comes over, a file of 4. Then +4 a season. An ordinary town stops at 12. A town whose season is economically important (deep trade, a port, a Reach market, an artificer) stops at 20. A seat or a capital stays on `townGuard`'s 12 and 16, plus a detached officer. Veterancy does not rise. `KIT_CAP` 8 and `KIT_MAX` 12 are this cut's ceilings, not dials Douglas set | `live/src/townwatch.js`; `tools/v1199_harness.mjs` |
| town-gift-both | The town menu already endows spare pack pieces | BUILT v11.99 as a second result. `endowTownSpoils` keeps the economic act. The same pieces are stored on the watch and add armour, not men. A wearable is still offered to a retainer first; surplus the company cannot use is what the watch receives | harness 4d, ammo `none-such` |
| wolfs-head-hunt | Fence, trail, sanctuary | BUILT v11.99. Fence is coin only, a quarter worse either way; essence is not bought. Hue to 5. Forty days at a shrine or a chapter house, once a place | `live/src/outlaw.js`; harness |
| wolfs-head-levy-ballad | The folk-hero levy, and one Ballad step on an endowment | BUILT v11.99, narrowed. Levy 1.35 on open ground, 1.15 otherwise, cap 1.6. The Ballad hears any spare gift while it can sing. Proving the pieces came off an Accuser's train is still owed | `levyfolk.js`; `greatgame.js` |
| wolfs-head-rest | Steadings as shelter, rob-and-endow from an Accuser's own train, the wager of battle, the map mark and its price, the other five roads, rivals running the arc, sixteen variants, THE BILL as its own plate, honours | OPEN. Steadings on disk are a battlefield, not a march camp. The Parcel Card's decay is a separate row and is still not built | `docs/ROADMAP_SOON_THE_WOLFS_HEAD.md` |

## Update 2026-11-11 (Grok — the town watch) V1199_WATCH_DECIDED

Douglas, beside the Parcel Card. Decided this session, then built in v11.99 (the rows above). The paragraph below is the decision as it was written before the code landed.

| # | Item | Status | Evidence |
|---|---|---|---|
| town-watch | A peaceful town is not a strongpoint, and it still stands a watch | BUILT v11.99. See V1199_HUNT_BUILT. The decision was: zero until the town is yours; a file of 4 the season it comes over; then +4 a season; 12 ordinary, 20 economically important; a seat or a capital stays on `townGuard` | `live/src/townwatch.js` |
| town-gift-both | The town menu already endows spare pack pieces | BUILT v11.99. See V1199_HUNT_BUILT. The economic act remains, and the watch wears the same pieces | `endowTownSpoils` |

## Update 2026-11-11 (v11.98, Grok — The Wolf's Head) V1198_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| wolfs-head-doors | The law in outlaw.js was written and not imported | BUILT v11.98: the card, the flight, Accusers, heavier hosts, shut halls, no tithe and no Ways share, the fine on F, the pardon, the folk hero, errands, steering, at most three unlikely followers | `tools/v1198_harness.mjs` 29 checks; v11.97 28 still pass; culture harness still 10 sections |
| parcel-card | Douglas chose rival garrisons, then the same decay on both sides, a filed card forgives it | DECIDED, NOT BUILT. Not the 11.98 cut | this session's multiple choice |
| wolfs-head-rest | After v11.99: steadings as shelter, rob-and-endow from an Accuser's train, the wager, the map mark and its price, the other five roads, rivals running the arc, sixteen variants, THE BILL, honours. Fence, trail, sanctuary, the folk-hero levy, and the Ballad step on a gift are built | OPEN, narrowed by V1199_HUNT_BUILT | `docs/ROADMAP_SOON_THE_WOLFS_HEAD.md` |

## Update 2026-11-11 (v11.97, Claude, Fable 5.2 — The Bench Sits) V1197_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| rash-press-writers | `rashTownPresses` weighed 3 a press; no code ever counted one (V1194 said "tracked") | BUILT v11.97: counted in `pressTownWithLord`'s too-small-a-riding branch, once a town a season | harness 1a-1d |
| graded-sentences | Tier 2 "Escheatment" took coin only; Attainder released a lord or did nothing | BUILT v11.97: `bench.sentence` + `settle`; ground past five points; never empty; last ground kept | harness 2a-2g; bench selfCheck |
| periodic-trials | The Bench sat only on a failed press | BUILT v11.97: every fourth season (`benchSeason`), Attainder at most | harness 2h, 3a-3b |
| symmetric-judicial | No rival was ever tried | BUILT v11.97: rivals' untried breaches (culture.js register) through the same ladder; fine in power at WEREGILD_COIN:WEREGILD; Attainder in ground | harness 3b-3f |
| tried-once | Nothing stopped a grievance being sentenced again | BUILT v11.97: breaches marked `tried` (saved); sentenced particulars struck | harness 2b-2c, 3e-3f, 3j |
| rival-attainder-ground | A rival's escheated parcel goes UNCLAIMED (as the rider's does with no taker), not to a neighbour | OPEN: a taker by the Surveyor's rule (`escheat`) would be truer; not built | `benchSeason` |
| rival-particulars | A rival has no "kit refused" or "rash press" of its own: its bill is breaches only | OPEN by nature: AI houses do not borrow kit or press towns by riding | bench.js header |
| session-card | The yearly session speaks in the log and on the Customs page; it has no result card of its own | OPEN | |
| exchequer-line-cut (11.96) | The two-clocks line lost "Two wage ladders..." to the ellipsis | FIXED v11.97 after being SEEN: two rows | V1197_FIT; `_out/fable_v1197/shots/03-*.png` (before) |
| landsraad-row-cut | The third Landsraad row ran off the Customs plate | FIXED v11.97: two rows | V1197_FIT |
| sky-on-the-hud (11.96) | Today's sky was said only in a fading banner | BUILT v11.97: beside DAY; DAY and TRAVEL hover cards | V1197_SKY_HUD; harness 4a-4e; still 00 |
| hover-cards-unseen | The DAY / TRAVEL hover cards were asserted by harness but did NOT draw in the stills (the shot script's pointer was not read) | OPEN: not looked at | `_out/fable_v1197/shots/01-*.png` |
| help-stale | Help said every crossing is blind; Customs splash had no Landsraad; no notes for 11.95-11.97 | FIXED v11.97 | V1197_CURRENT |
| parcel-card | Approved 2026-11-11 | DECIDED 2026-11-11, not built: rival houses get per-parcel garrisons first, then the same decay hits a detached garrison on both sides, and a filed Parcel Card forgives it. Not the 11.98 Wolf's Head doors | Douglas, multiple choice, this session |
| ground-unplayed / bench-unplayed | 11.96 and 11.97 rules are harness-proven and partly seen in stills, not played | OPEN: Douglas plays | |

## Update 2026-11-11 (v11.96, Claude, Fable 5.2 — The Ground Under the Plates) V1196_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| weather | Storm penalties did not exist to be negated | BUILT v11.96: a sky a day; storm takes a third, rain a step; the Book is filed per country (a storm ridden out, or the obelisk) | `ground.js` dawn; harness 2a-2d |
| watertable | Flood risk did not exist | BUILT v11.96: a waded ford costs 4 / 5 under rain / storm and a storm ford takes 2 hp, never the last; sounded per country in fair water | harness 3a-3g |
| terrain-ledger | Tack wear did not exist | BUILT v11.96: wear by the step, galled at 400 (a step a day), camp mends 110, the ostler enters the Ledger | harness 4a-4c |
| goetica | A plane had no morale to lower | BUILT v11.96: a heart of 4; comrades and the warden's fall shake it; a broken foe runs six turns, once; the household stands two lower | harness 7a-7d |
| node-shrine-essence | "100% essence" had no measure | BUILT v11.96: the full measure is the most carried at once this journey | harness 5a-5b |
| gate-network | Scatter eliminated against the Fold's blind jump | BUILT v11.96 as Douglas chose: gates you have used land true; first throws and all stairs stay blind | harness 6a-6d |
| twentyseven | x1.25 prestige for ground in two families | BUILT v11.96, one function for rider and rivals (renown into the acclamation road) | harness 8b, 8f |
| first-survey | +2 precedent | BUILT v11.96, same function: a house still on its first ground | harness 8a, 8c-8e, 8g |
| parcel-card | No decay for a detached garrison | OPEN, approved: no garrison decay exists; building one for both sides is a board change of its own | breadcrumb v11.96 |
| sheets-unsaved | The five lithology sheets (v11.90) and the plate tally were dropped by every reload | FIXED v11.96: V1196_PLATES_SAVED in ascent.js and game.js | harness 1a-1f |
| two-clocks | tickStores per plane entry against payday per 90 days | SAID PLAINLY v11.96 on the Exchequer, as Douglas chose; both clocks kept | V1196_TWO_CLOCKS |
| wages | Two wage ladders | KEPT AND SAID v11.96 on the same line, as Douglas chose | V1196_TWO_CLOCKS |
| ground-unplayed | Every rule above is harness-proven, not played; the Exchequer line and the longer day banner were not looked at | OPEN: Douglas plays; dials are the constants at the top of each section of ground.js | |
| sky-on-the-hud | Today's sky is said in the day's banner and on the plate only | OPEN: a March HUD mark | |
| paste-sheets / kernel-proof / polyitch-merge | Approved 2026-11-11, outside the game's own rules | OPEN, not started | breadcrumb v11.96 |
| aura-history | `AuraForUnity/app.sqlite` located by Astra; schema unread | OPEN | ASTRA_BREADCRUMB_v11_95 |

## Update 2026-11-11 (v11.95 sealed, Claude) V1195_SEALED_LEDGER

| Item | Status | Evidence |
|---|---|---|
| outcome-card-no-mouse | Astra's ship stopped on it (battery 176 ok / 1 not): `drawAssizeOutcome` had no close-X | FIXED before the ship: V1195_OUTCOME_CLOSE_X; `tools/v1195_harness.mjs`; `interface_audit` green |
| ladder-leash | `ladder_harness` took about twelve minutes on the re-run against `timeout 900` (232 s at 11.93, 536 s at 11.94) | OPEN: one random playthrough; a longer run would read as a red. Not changed without being asked |

## Update 2026-11-11 (v11.95, Astra recovery) V1195_LEDGER

Heading clearance is retained and visually verified; failed claims now show their actual result; hold fire is reachable on J; judicial counters persist and reset correctly. See `docs/ASTRA_BREADCRUMB_v11_95.md` for behavioral evidence and the full approved-next list.

Correction to V1194_LEDGER: the earlier 'full Landsraad' completion claim is not supported by the tree. Periodic trials, rash-press writers, complete graded land/rank sentencing and symmetric judicial treatment remain OPEN. The present result screen does not claim those rules exist. History adjudication remains INCOMPLETE; 75 extracts/reports and both Fable decision batches are indexed, with Aura's SQLite candidate now located. The approved design decisions in Fable's latest session must not be asked again.

## Update 2026-11-10 (v11.94, Antigravity) V1194_LEDGER

| Item | Status | Evidence |
|---|---|---|
| Candidate #16: Town Restraint & Gifts | Resolved | `live/src/game.js`: `endowTownSpoils` tracks `townGiftsGiven` and `generousYields`; rash pressings without retinue tracked |
| Candidate #41: Marquee Hover Baseline | Resolved | `live/src/game.js`: `marqueeDraw` baseline bounds calculation; `trimTo` delegates to `ellipsize` |
| Candidate #42: Pax-First Audio Loading | Resolved | `live/polyasset/rider_ornaments.js` & `soundtest.js`: queries `bundle.pax` before loose sound fetching |
| Candidate #46: Hold Fire & Shooter Discipline | Resolved | `live/src/battlefield.js`: `V1194_HOLD_FIRE` toggle and discipline check; `tools/v1194_harness.mjs` |
| Candidate #47: Camp & Inn Recovery | Resolved | `live/src/game.js`: `campMend` mount cap fix (`hpMax`/`baseHpMax`/`maxhp`/`hp`); `restAtInn` calls `campMend`; `tools/campmend_harness.mjs` |
| Candidate #49: Heir Marriage Fallback | Resolved | `live/src/family.js`: Marcher house fallbacks when all Great Houses are ruined |
| Candidate #54: Total War Fortress Grandeur & Physics | Resolved | `live/src/siege.js`: Substantive return enclosures across all fortified sites; curtain wall ashlar plinths, machicolations, breastwork embrasures, loops, bartizans |
| Candidate #79: Female Peerage Titles | Resolved | `live/src/ascent.js` & `game.js`: Empress / feminine titles in station strip, succession, and death tally lines |
| Candidate #86: Roguelike Delve Exotic Portals | Resolved | `live/src/game.js`: `tryStairsDown` and `tryStairsUp` activate all exotic portals underfoot (⇣, ⇧, 0, ≈, >); moongates/rifts reset thoroughfare state |

## Update 2026-11-10 (v11.93, Astra completing Fable) V1193_LEDGER

| Item | Status | Evidence |
|---|---|---|
| Splash headings leave the glass | Fixed in the shared renderer, complete text retained | game.js `V1193_SPLASH_HEADINGS`; Fable's `fit_before.txt`, Astra's `fit_after.txt` |
| Fable's Under Steam graft left unapplied | Applied; field controls exercised through real key listeners | `_out/graft_understeam_v1193.py`; `tools/v1193_harness.mjs` |
| Tactician hint collision, allocation/March alignment | Fixed by the recovered graft | game.js `V1193_TEXT_FLOOR` |
| History orphan hunt | All five extracted stores preserved and indexed; candidate references recovered. Exhaustive semantic adjudication remains open, not represented as complete. | `docs/HISTORY_RECOVERY_v11_93.md` |
| Physical pad / Deck / Proton; Steam Cloud and partner settings | Still require their real environment | `steam/BUILD_REVIEW_READINESS.md` |
| Prior balance/design gates | Unchanged; do not infer permission from a history keyword | V1191/V1192 rows |

# DEFERRAL LEDGER — WP1 evidence audit, first pass (2026-10-13, Muse Wonder)

<!-- V1182_FARREAD -->
2026-10-24: The farther reading. A plane id uses its family, so the
salt reaches, the gilded marches, and the farther ring take the water,
ground, and siege laws that family already had. Six dungeon tricks read
those laws: a ring-wall on arcanaMatch, a still-lock, an undertow, a
clerk's stamp, a hollow wall, and a long fall. The Aleph's first look
fits fifty-five realms. The chancery stays nine leaves. Shipped 11.82:
battery `_out/battery-v1182/SUMMARY` 161 ok / 0 not, receipt
`_out/release-v11_82.sha256`, probe `11.82.0`. Nothing uploaded.
Polyitch brag rose by one citation each in C, Odin, Rust, and Zig.
Malbolge stayed 981. Rust and Odin wasm were not rebuilt.
Still open: nested submenu routes other than the housebook path;
ordinary caster wings aim nearest foe (tactician thresholds 55/30 stay
on the essence surge); seed 8840 is a balance finding — play that, the
rates stay; polyasset inventory has not been run.
Not doubled, on purpose: the sixteen lithologies, the eight Reach
biomes, the 9×8 cadastre, the twelve spells, the six wings, Malbolge.

<!-- V1181_FARTHER -->
2026-10-24: The farther ring. Fifty-four planes, five new arcana in a
closed second ring, eleven new march terrains, twenty-four rares,
twenty-four troop types, doubled name pools, doubled kit. Town works
and wrights pay the new ground (`V1181_FARTHER_WORKS`); the Zig tile
enum is `u8` and the proved wasm is installed. Shipped 11.81: battery
`_out/battery-v1181/SUMMARY` 160 ok / 0 not, receipt
`_out/release-v11_81.sha256`, probe `11.81.0`. Nothing uploaded.
Still open: nested submenu routes other than the housebook path;
ordinary caster wings aim nearest foe (tactician thresholds 55/30 stay
on the essence surge); seed 8840 is a balance finding — play that, the
rates stay; polyasset/polyitch stay on their own approved line.
Not doubled, on purpose: the sixteen lithologies (ground tile is a u4),
the eight Reach biomes, the 9×8 Odin cadastre, the twelve spells.
The non-seed Reach cells changed planes when the list went from 27 to
54. The 27 seeds stayed. Rust `lists.rs` still has the old five.

<!-- V1180_BAR_ACTS -->
2026-10-24: The top bar acts with the plates. `ledgerAct` is the one
verb for Enter and for a MUSTER, BOARD, STORES, or HOUSE row. A campaign
order calls `orderCampaign`. A work calls `buildWork`. A house opens the
housebook. A captain is `officerRef`, and the book is drawn over the
plate, takes the keys, and a captain click re-roots it. Wars, the
powergraph, and deeds are spoken, not bonused. Shipped 11.80: battery
`_out/battery-v1180/SUMMARY` 159 ok / 0 not, receipt
`_out/release-v11_80.sha256`, probe `11.80.0`. Nothing uploaded.
Still open: nested submenu routes other than this housebook path;
ordinary caster wings aim nearest foe (tactician thresholds 55/30 stay
on the essence surge); seed 8840 is a balance finding — play that, the
rates stay; polyasset/polyitch stay on their own approved line.

<!-- V1179_LEVY_FOLK -->
2026-10-24: The countryside answers every lord from one function
(`levyfolk.answer`). A term of about forty days, then they go home even
when content. The same country tires when it is called again; regard and
town morale change how many come; quiet seasons forget the anger. A wild
levy is one square, one on a calm board, at most four when jealousy and
difficulty are both high. A commander's company fills to that troop's
unit size (`commandCap`), not a fixed 24. Shipped 11.79: battery
`_out/battery-v1179/SUMMARY` 158 ok / 0 not, receipt
`_out/release-v11_79.sha256`, probe `11.79.0`. Nothing uploaded.
Still open: the Civ-style top bar (MUSTER, BOARD, STORES) was surveyed
and not wired; nested submenu click-through; ordinary caster wings aim
nearest foe (tactician thresholds 55/30 stay on the essence surge); seed
8840 is a balance finding — play that, the rates stay; polyasset/polyitch
stay on their own approved line.

<!-- V1178_VOTE_SEATS -->
2026-10-24: The lost vote now seats someone else. `assizeVote` in
`live/src/interregnum.js` is the ballot `pressClaim`, the succession plate,
the old succession page, and the silence gate all read. A hearable claim
level with the rider or heavier is crowned by `seatOtherEmperor`. An
unhearable heavier claim seats nobody. The ceremony list stays five by raw
claim. Shipped 11.78: battery `_out/battery-v1178/SUMMARY` 157 ok / 0 not, receipt `_out/release-v11_78.sha256`, probe `11.78.0`. Nothing uploaded.
Still open, unchanged from 11.77: nested submenu click-through; ordinary
caster wings aim nearest foe (tactician thresholds 55/30 stay on the essence
surge); seed 8840 is a balance finding (coalition 195 against a capped claim
of about 140 at squared bite 1.96/0.64/0.25/1.0) — play that, the rates stay;
polyasset/polyitch brag runs and the D:\polyitch merge stay on their own
approved line.


<!-- V1177_SYSTEMS_PLAN -->
<!-- V1177_SHIPPED -->
DONE 11.77 by Wonder (`docs/WONDER_BREADCRUMB_v11_77.md`): direct incumbent
evaluation, one effective weighing, single coalition bite, political save
continuity, named power scopes, shared press eligibility, DOMINION gross vs
remit named. Carried open from the plan's own fallback clause: the recursive
cover of every nested submenu route beyond the verified corrections
(48/48 tabs render; unvisited click-through routes remain unverified, not
claimed broken); ordinary caster wings still aim their own casts at the
nearest foe (only the essence surge has a tactician); the STORES zero-pool
alias candidate was not reproduced on the F8 save. BALANCE FINDING (V1177_CLOSEOUT)
(2026-10-24): on deterministic seed 8840 the ascent arc stalls
heard-but-outweighed — a united board's coalition (195 measured) outgrows
the capped claim (~140) even at the squared bite rates Douglas chose to
preserve 11.76 outcomes; coalition-breaking play (pacts, Lists, favour)
is the intended counterweight and wants playtest tuning. The ascent
harness is deterministic as of 11.77 (it was clock-seeded; its historical
greens were favorable draws).


<!-- V1176_COUNCIL_CONTINUITY -->
2026-10-23: Council/removal continuity fixed in 11.76; full-corpus manual reading remains outstanding. See ROADMAP v11.76 and the context inventory under `_out/codex-v1176`. Four-road general balance remains unchanged; old F8 dumps have no resolved-field or historical-ballot evidence.


## v11.44 relay (Astra, 2026-10-20) — V1144_RELAY_LEDGER

- BUILT: heir identity/stats/equipment save round trip, successor marriage and sex correction,
  title/history persistence, FAMILY tab; `game.js` V1144_RELAY, `heirs.js` snapshot/familyRows,
  `ascent.js` V1144_RELAY; `tools/heirs_harness.mjs` checks 6–11.
- NEXT 11.45: Bloodwrit, Arbiter, High Bench, Stations, Old Accord, Quiet War,
  absent wardens, Ways shares, household guard, royal matches; full recovered plan in
  `docs/ASTRA_BREADCRUMB_v11_44.md` and `_out/astra-recovered-culture-plan.txt`.
- OPEN: heirs' own marriages and children within ten years; comrade courtship;
  rival personal heirs; a complete family tree; marriage season/calendar reconciliation.
  Evidence: `heirs.js` only makes immediate sixteen-year-old heirs; `game.js`
  invokes `tickMarriage` in `tickStores`, not from the calendar's `seasonTurn`.
- OPEN: frozen 11.41 release completion; its receipt is absent and its live sources
  have since advanced. Preserve finished artifacts and reconstruct from its sealed sources.


Method: every "NEXT / deferred / named, not built" item in
`docs/CLAUDE-TO-META-WONDER.md` §8 and `docs/CLAUDE_BREADCRUMB_v8_74.md` §8,
checked against the code with file:line evidence (Select-String sweep,
`_out/wonder-v875/`). Status: BUILT / PARTIAL / NOT BUILT. Old lists
overstate the backlog — two Aura v8.30 items were already built when audited
there; expect the same here and re-check before scheduling any item.

| # | Item (source) | Status | Evidence |
|---|---|---|---|
| WP2 | Trade-good slot in baggage (`who.baggage`) | PARTIAL | `live/src/trickle.js:117,130,138` — baggage exists as retainer overflow, not a priced trade slot; no buy/sell-at-town-price path found |
| WP2 | Deep-town niche goods (`country.NICHE`) | BUILT v8.85 (carried trade) | `live/src/carried.js:priceAt` (producer 0.6×, scarce 1.7×); city T/Y keys; economy_harness §12 buys iron ¤6 at a furnace town, sells ¤16 where scarce; train in the save |
| WP3 | Town slant (`townground.slantOf`) | BUILT (data) | `live/src/townground.js:93` `slantOf`, `:117` stamped on town, `:164` self-check |
| WP3 | Profession specialists beyond artisan/administrator | BUILT v8.75 (bard, magus) | `live/src/cityhall.js` `SLANT_SPECIALIST`/`slantSpecialistOf`, `hallOf` parchment/essence; `country.townYield` returns `essence`; game B/V keys, SLANT line; economy_harness §11 |
| WP3 | Profession hall building + page per slanted town | NOT BUILT | No hall-door/page anchor found; the slant now shows on the city screen (SLANT line) but has no door/page of its own yet |
| WP4 | Rivals roster columnar save (`rivalsCo` via C `co_*`) | NOT BUILT | `live/src/game.js:18610` `serializeRun()` exists; no `rivalsCo` anywhere (only `rivalsCount`, rivals.js:1051) |
| WP5 | Grain feeds the garrison (`holding.account`) | UNVERIFIED | Anchor `holding.account` not probed this pass — re-check before scheduling |
| WP6 | Morale into Odin battle | PARTIAL | `live/src/sinews.js:153` `moraleOf` built, read by greatgame.js:361,1399; Odin `bt_add_*` morale input not probed this pass |
| WP7 | Lithology `enum(u5)` in zig/ground.zig; `mu_*` leftover; Grain credibility page | UNVERIFIED | Not probed this pass — re-check before scheduling |
| WP8 | `PLANE_LOOK.contour` applied in `paintFieldVectors`; Ember corona; Rime second moon | PARTIAL | `live/src/battlefield.js:139` `PLANE_LOOK`, `game.js:24325` `paintFieldVectors` both exist; whether `every`/`jitter` are applied not yet read line-by-line |
| WP9 | Per-section cave seeds for maze sections | NOT BUILT | `caveSeed`: 0 hits in live/src — all maze sections of a plane share one cave today |
| WP9 | Great person who JOINS the company (Civ great general) | NOT BUILT | Great persons exist as town events (cityhall); no join-the-company path named in v8.74 §8 as done |
| WP9 | Campaign order history on THE BOARD | NOT BUILT | `orderHistory`: 0 hits in live/src |
| WP9 | `polyasset budget` counts `_FULL.zip` sidecar | UNVERIFIED | Lives in `D:\DPS Polyasset UE5 Tool\polyasset\budget.py` — outside this pass |
| — | verify_js green at v8.74 close | UNKNOWN | `python tools/verify_js.py` exited 1 on 2026-10-13 while Claude's v8.74 sitting (EXE built 14:13) was still live; selfcheck 0, economy_harness 0 ("purse still moves exactly what the bar projects"). Cause not named per house rule — re-run under zoom class Z2 when that sitting closes; log must be written without PowerShell UTF-16 redirection |

## Update 2026-10-13 (v8.85 / v9.00 / v9.10 shipped by Wonder)

- WP2 carried trade: BUILT v8.85; rival circuits v9.00; automated
  settlers founding cities (all factions + player) v9.10.
- WP3: slanted specialists v8.75; hall actions (H) v9.00; a hall
  DOOR/interior page as a walk-in building remains NOT BUILT.
- Debug cheats F9/F10, 7 difficulties with instantaneous awards,
  oceans + flight impassability, N-layer overlays (March + roguelike),
  road+river trade bonus, port fishery production, Moria run,
  grounded first click, SPACE-PICK naming bug, town resume + G gate
  + multi-gate towns: all v9.10. Remaining highs: WP4 rivals columnar
  save, WP5 grain-to-garrison, WP6 Odin morale input probe, WP9 cave
  seeds + great-person-joining + board order history, town interior
  hall pages, verify_js unused-import subtraction (Douglas's call),
  parent copy of the Wonder playbook, Contributor-mode decision.

## Recommended v8.75 scope (Wonder-shaped, in order)

1. Re-run the full battery (`tools/battery.sh _out/battery-875`) once Claude's
   v8.74 sitting closes; chase verify_js to a named cause or a green log.
2. WP3: extend `SPECIALIST_IDS` with the slanted professions (bard → renown,
   magus → essence) through `country.townYield`, one function both sides,
   economy_harness §11 proving projection = booking. Halls page after.
3. WP2 carried trade on the existing `who.baggage` overflow machinery.
4. WP9 cave seeds (small, self-contained, sections_harness exists).

Nothing above touches `live/` until the v8.74 EXE sitting is confirmed closed
(house rule: never edit `live/` while electron-builder is packing it; the
portable EXE is stamped 2026-10-13 14:13, Claude process still live at audit).

## Update 2026-10-13 (v9.20, Claude — Wonder's set-aside items, then the ledger)

Each row re-checked against the code before it was touched; evidence in
`docs/CLAUDE_BREADCRUMB_v9_20.md` and `tools/relief_harness.mjs` (39 checks).

| # | Item | Status v9.20 | Evidence |
|---|---|---|---|
| flake | country fringe-open, ranged #6, screens 66s/66y | ROOT CAUSE FIXED | `_bootReset` overwrote the harness seed; `newRun(mount, { seed })`; ranged + fringe harness asserts corrected |
| WP5 | Grain feeds the garrison | BUILT | was HALF-built: upkeep counted only empty named garrisons; `dominion.garrisonGrain`, `desertersOf` (unpaid AND unfed) |
| WP6 | Morale into the Odin battle | BUILT | was HALF-built (strength only); `bt_set_morale`, Odin recipe proved byte-identical; `probe_morale.mjs` 400 battles |
| WP8 | PLANE_LOOK.contour every/jitter | BUILT (ground) | width was overwritten inside save(); majors/minors + shimmer. Sky half (corona, second moon) NOT BUILT |
| WP9 | Per-section cave seeds | BUILT | `planeSeed()`, `caveSeedV` save flag (older saves keep one cave) |
| WP9 | Great person who JOINS the company | BUILT | the Great Captain — war points, Dawnbreach arrival, +1 strike |
| WP9 | Campaign order history on THE BOARD | BUILT | `orderHistory`, WARS tab `board_order` rows |
| WP3 | Hall DOOR / walk-in page | NOT BUILT | unchanged |
| WP4 | Rivals columnar save (`rivalsCo`) | NOT BUILT | unchanged |
| WP7 | Lithology enum(u5), `mu_*`, credibility page | UNVERIFIED | not probed this run |
| new | Odin `battle_round` traps on ~8% of random armies | FIXED (JS) | `bt_open` returns BattleError; `>= 0` opened empty armies; now `=== 0` — `probe_odin_trap.mjs` 0/340 |
| new | Relief fog of war, militia source, recall, rivals' reliefs, March relief, wagon interception | ROADMAPPED | relief.js header + ROADMAP v9.20 |

## Update 2026-10-13 (v9.28, Wonder — all-histories audit, then the battle package)

Histories recovered under Douglas's "include all findable" (bounded tails,
whole logs in `_out/wonder/logs/orient_tails.log`; map in
`_out/orient-map-20261013.txt`): Claude 4 logs in the Rider bucket (main:
`48bed3ae`, ends v9.20 shipped, battery 42/42), Codex 3 cwd-matched rollouts
(2026-09-16, 09-27, 10-03; tails end at usage limits on relay work), Muse's
own 2 prior sessions (record stands in the WONDER breadcrumbs), Antigravity
brain `5d020d26`, Grok 2 sessions in the Rider bucket, Aura by its
breadcrumbs. **Freebuff: store NOT FOUND** at the searched C: levels —
unresolved, needs a path. MCP `filesystem-dps` was already enabled in
`~/.config/muse/settings.json` (verified by name and shape); it loads on the
next Muse launch, not mid-session.

| # | Item | Status v9.28 | Evidence |
|---|---|---|---|
| battle | Pitched ranged animations equal to the roguelike's (arc/beam) | BUILT | `battlefield.js` flights carry `style`; arc orients + shadow, beam contiguous + flare; cutaway/generalship stamp styles; selfcheck §9b |
| battle | Unit qualification (men, troop type, formation) in the 3D battlespace | BUILT | `battlefield.unitCards` + `game.paintBattleCards`; readable in `_out/shots-battle-v928/` |
| battle | Standards in proper Armigerous Powers arms; uniforms in the same livery | BUILT | `heraldry.liveryOf`; patterned CP437 standards per wing; commander full coat; `battleArms` lord/faction/chronicle resolution; relief in its own livery via `armsByName` |
| promise | Claude v9.20 §6 Next (WP8 sky, WP3 doors, WP4 codec, relief extras, D wagon) | STILL OPEN | untouched by this slice; rows above unchanged |
| WP7 | Lithology enum(u5), `mu_*` | UNVERIFIED | still not probed — probe before repeating |
| new ask | City improvements → advanced troops by city resources; rare seeded resources + icons; resource look/hover tooltips; animated dotted supply lines | NOT BUILT | Douglas steer 2026-10-13; next slice. Anchors: `townworks.js`, `country.js`, `cityhall.js`, overworld overlays |
| new ask | Town layouts from Ultima I–VI incl. NES/Famicom ports (themed service towns, NPC routines/day-night, seamless ground, menu/signage clarity) | NOT BUILT | Douglas steer 2026-10-13; probe against `townground.js` first |
| new ask | Agents/spies (TW + Civ/CtP/ToT classes), met in town Inns (8/16-bit style) | NOT BUILT | hooks only: household spy (`game.js` ~12231), inns in towns; no agent system |
| new ask | PROCEDURAL wonders fit to each world history (generated name/effect/materials from chronicle deeds, houses, places, rares — never real-world or Civ clones); EVERY wonder's headline effect is faction-wide or broader (plane/Reach/world, magic, mounts, sinews, relief, gates, Seal), varied and tied to its deed, never merely local; projects are PUBLIC world-moving events that frighten rivals into agent sabotage, relic theft, caravan interception, coalitions and military response, while your agents defend/escort/counter-spy and race rival projects (Raiders-style) + material caravans; rich captures, armed responses, player's caravans attacked alike | NOT BUILT | Douglas constraints 2026-10-13; caravan/wonder mentions are flavour only; carried trade (v8.85) + chronicle stamps + relief/war hooks are the road to build on; agents slice must ship the shared mission function wonders call |

## Update 2026-10-13 (v9.38, Wonder — towns and resources)

| # | Item | Status v9.38 | Evidence |
|---|---|---|---|
| towns | Rare resources sometimes seeded per plane + Reach, own icons | BUILT | `towncraft.RARE_RESOURCES` (12), `rareAt` in March + plane overlays; self-check sometimes-seeded proof |
| towns | City improvement progression → advanced troops by city resources | BUILT | `towncraft.assessTown` derived from works+rares, both sides; `armyOf` opts.advanced via `battleAdvanced`; city screen RARE/IMPROVED/NEXT/ADVANCED lines photographed |
| towns | Resource (l)ook + mouse-hover tooltips naming fed town | BUILT | `describeMarchTile` resource + fed-town lines (one function under look and hover); look harness green |
| towns | Animated dotted resource→town supply lines | BUILT* | `towncraft.supplyLines` + `paintSupplyLines` (dash offset + travelling packet); *geometry self-check-proved, not visible in the photographed seed (no worked site in reach) |
| towns | Ultima I–VI + NES/Famicom town layout innovations | BUILT (forms) | 7 new FORMS descriptors over existing families in size/water pools; town self-check walks every form. NPC day/night schedules NOT BUILT |
| WP7 | Lithology | PROBED: BUILT in Zig (`zig/ground.zig` gr_*); `mu_*`/credibility NOT BUILT | workflow probe 2026-10-13 |
| WP4 | Rivals columnar save | NOT BUILT (codec ready) | `c/codec.c` co_* built; serializeRun has no rivals field — next WP step |

## Update 2026-10-14 (v9.44, Claude — from Wonder's unapplied graft)

| # | Item | Status v9.44 | Evidence |
|---|---|---|---|
| A | Town grant must weigh clout, not lock on a bodyguard | BUILT | probed: NO gate after F10 (townSway true, sworn 61%); `regard.pressClout` sums lands/clients/power/sworn/host; `pressWeighedLine`; regard self-check "CLOUT BY THE RIGHT AMOUNT" |
| B | F10 test-grant slant (cheat-key rule) | BUILT | `debugcheats.TEST_GRANTS` + self-check; `game.debugTestGrants`; `_out/claude-v944/shots-f10/` names carry `company+2-pack+4` in play/march/paused |
| err | JS error box loses its stack | BUILT | `desktop/main.js` ERROR_LOG; asar verified |
| new | v9.38 advanced troops reach only the PAINTED field, not the battle that decides (`greatgame.js:1407` passes no `advanced`) | FOUND — fix in v9.50 | `game.js:10220` vs `greatgame.js:1407`; v9.50 sets `lord.advanced` each season, read by `armyOf`'s `house.advanced` fallback |
| new | `data.arcanaMatch` authored, never called (the kernel's `arcana_match` does the work) | NOTED | grep: one definition, zero callers |
| C | Resistance progression (followers, foes, rivals; towns/forges/artisans/Great Persons; rare wonders faction-wide) | IN FLIGHT v9.50 | `live/src/proof.js` (self-check green); faction-wide wonder grant waits on wonders (`PROOF_CAP_WONDER`) |
| D | Agents/spies in Inns; `spiesOn` written by nothing | NOT BUILT | `disclosureOn` reads `this.spiesOn`, no writer |
| E | WP4 rivals roster save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras | NOT BUILT | unchanged |

## Update 2026-10-14 (v9.50 / v9.56 / v9.62, Claude)

| # | Item | Status | Evidence |
|---|---|---|---|
| C | Resistances for followers, foes and rivals, ascending mid-late; towns/forges/artisans/Great Persons feed it | BUILT v9.50 | `live/src/proof.js`; `tools/proof_harness.mjs` (11 checks) |
| C' | Rare wonders granting faction-wide resistance | BUILT v9.62 | `wonders.js` effect `proof` (~12%), read under `PROOF_CAP_WONDER` by `proofBlow` / `hurtCompanion` |
| fix | v9.38 advanced troops reached only the painted field, not the deciding battle | FIXED v9.50 | `lord.advanced` stamped each season; `armyOf` `house.advanced` |
| D | Agents/spies met in Inns; `spiesOn` written | BUILT v9.56 | `live/src/agents.js`; `tools/agents_harness.mjs` (9 checks) |
| D' | Procedural wonders fit to each run, house-wide effects, public fear, coalition, agent wrecks | BUILT v9.62 | `live/src/wonders.js`; `tools/wonders_harness.mjs` (9 checks) |
| D'' | Physical caravans (capture, armed response, your own raided by one function, Courier escort) | NOT BUILT | next slice; Courier class held back in `innTables` until then |
| D''' | Relic races; war declared specifically over a wonder | NOT BUILT | coalition at three quarters is the existing stand-in |
| open | Improvement needs read works' stores only, not a worked rare's iron | CANDIDATE | `towncraft.unmetFor` |
| open | Rival Reach towns rarely forge (no iron on default Reach ground) | NOTED | `_out/claude-v950/probe_forge.mjs` |
| E | WP4 rivals roster save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras | NOT BUILT | unchanged |
| harness | Wonder could never persist an approval (escalated calls offer Allow once / Reject only) | FIXED (unobserved) | `D:\DPS Phaser Projects\wonder.cmd`, root `AGENTS.md`, `tools/muse_session_report.py`; playbook §6g |

## Update 2026-10-14 (v9.68, Claude — caravans)

| # | Item | Status | Evidence |
|---|---|---|---|
| D'' | Physical caravans: wonder materials, rich captures, armed response, your own raided by one function, couriers | BUILT v9.68 | `live/src/caravans.js`; `tools/caravans_harness.mjs` (10 checks); camel shots `_out/claude-v968/shots-camels/` |
| D''' | Relic races; a declared war over a wonder | NOT BUILT | reprisal column + coalition stand in |
| open | Rival trains exist only on the March you ride | NOTED | off-screen wonders advance by season from the chest |
| E | WP4 rivals roster save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras | NOT BUILT | next |

## Update 2026-10-14 (v9.76, Wonder — caravans abroad completed, harness repair)

| # | Item | Status | Evidence |
|---|---|---|---|
| D''+ | Rival-on-rival raids of trains abroad (v9.72 left rival trains abroad unraided) | BUILT v9.76 | `raidAbroad` generalized (one function, both sides; `_out/graft_raids_abroad_v976.py`); `tools/caravans_harness.mjs` check 12: 12/16 taken, raider's chest paid, victim's wonder a season back; battery-v976 46/46 |
| D''' | Relic races; a declared war over a wonder | NOT BUILT | unchanged; next slice candidates |
| harness | `wonder.cmd` not recognized off its home folder; "MCP is disabled for this runtime" every sitting | FIXED + VERIFIED | Cause measured: Muse 1.4.7 cannot read folder identity on exFAT (trust + MCP project reads fail on any D: folder); `wonder.cmd` v2 + `doorway.ps1` enter via NTFS doorway `%USERPROFILE%\DPS\<game>` (links only, game stays on D:); PATH shims make bare `wonder` resolve anywhere; playbook §6g.9, `docs/WONDER_BREADCRUMB_v9_76.md` |
| E | WP4 rivals roster save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras | NOT BUILT | unchanged |

## Update 2026-10-14 (v9.86, Wonder — the Enterprise, and war over a wonder)

| # | Item | Status | Evidence |
|---|---|---|---|
| menus | Wonders / agents / caravans / proof reachable from the Civ-1 bar (zero plate mentions before) | BUILT v9.86 | `live/src/enterpriseplate.js` (WONDERS·AGENTS·CARAVANS·PROOF); `dominion.MENUS` ENTERPRISE (R, rung 3); `LEDGERS.enterprise`; `tools/enterprise_harness.mjs` 5 checks; shots `_out/shots-enterprise-v986/` |
| D''' | A declared Great-Game war over a wonder | BUILT v9.86 | `game.declareWonderWar` at the fear season, both sides, once per work; `w.war` in `serializeWonders`; board log "moves against … over …" feeds BOARD WARS; harness check 4 |
| D''' | Relic races | NOT BUILT | unchanged; relic sites exist on the March (`overworld.js`), no race |
| E | WP4 rivals roster save, WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras, MARCHES plate | NOT BUILT | WP4 next — rivals are the last Great Game actor the save drops (`serializeRun` has no rivals field) |
| harness | verify_js exits 1 | PRE-EXISTING | unused-import findings only (zero enterprise); subtraction is Douglas's call; battery gate (47/47) does not include it |

## Update 2026-10-14 (v9.94, Wonder + Claude — the roster in the save, relic races)

| # | Item | Status | Evidence |
|---|---|---|---|
| WP4 | Rivals roster in the save | BUILT v9.94 (Wonder) | `rivalsCo`/`rivalsMarch` in `serializeRun`; JS codec twin of `c/codec.c` co_* in `rivals.js`; `tools/rivals_save_harness.mjs` 4 checks; selfcheck round-trip + corrupt refusal |
| D''' | Relic races | BUILT v9.94 (Claude, from Wonder's red harness) | `game.rivalsRaceForRelic`/`relicRaceStep`, `rivals.rivalsNearest`; `tools/relic_race_harness.mjs` 4 checks; probe `_out/probes/probe_relic_v994.mjs` (seed 9942's Reach has no house rider: wanderers race too) |
| fix | WP4 codec called bare `btoa`/`atob` (scope_check red, battery 48/1) | FIXED v9.94 | `globalThis.btoa/atob`; `_out/graft_scope_v994.py`; battery 49/49 |
| open | Street plan's slant (seedRoll) and the city screen's `c.slant` (countrySeed) are two rolls for one town | FOUND — fix in v9.98 | `game.js` townPlanFor vs refreshClientSouls; inputs differ by inspection |
| E | WP3 hall door, WP7 `mu_*`, WP8 sky data, relief extras, MARCHES plate | NOT BUILT | WP3 + WP8 next (v9.98) |

## Update 2026-10-14 (v9.98, Claude — the hall door, the sky that moves)

| # | Item | Status | Evidence |
|---|---|---|---|
| WP3 | Hall DOOR: a building per slanted town at its tier, whose door opens a page; bards' buff on `playerLord.morale` | BUILT v9.98 | `town.js` service `guild`; `game.openGuildHall`/`guildKey`/`drawGuildHall` -> `cityHallAction`; `guildHalls` in the save; `tools/hall_door_harness.mjs` 6 checks; shot `_out/shots-v998/03-hall-door-*.png` |
| fix | Two slants for one town (street plan vs city screen) | FIXED v9.98 | `game.townSlantFor` / `clientSlantOf`; harness check 6 |
| WP8 | Sky: Ember corona animates, the Rime's second moon sets | BUILT v9.98 | `battlefield.skyMotion` + selfcheck; `game.paintFieldSkyMotion`; shots `_out/shots-v998/00..02` |
| E | WP7 `mu_*` + Grain credibility, relief extras, MARCHES plate | NOT BUILT | next |
| open | `towncraft.unmetFor` (works' stores vs a worked rare's iron); NPC day/night schedules | CANDIDATE | unchanged |

## Update 2026-10-14 (v10.10, Claude — settlers, Douglas's steer)

| # | Item | Status | Evidence |
|---|---|---|---|
| new ask | Need-driven settlers (fewer towns than planes / sparse new ground), every faction incl. the player, guarded like caravans | BUILT v10.10 | `live/src/settlers.js` `settleNeed`; `game.settlersSeason`/`sendSettlers`/`settlersArrive`; caravans kind 'settlers'; `tools/settlers_harness.mjs` 7 checks |
| new ask | Settler shown as a notional covered wagon (own drawing) | BUILT v10.10 | `settlers.WAGON` + `drawCaravans`; `_out/shots-v1010/00b-wagon-zoom.png` |
| fix | screens fixture 71's "panel opened" list predated the v9.98 hall page | FIXED v10.10 | `_out/graft_screens71_v1010.py` |
| open | Founded towns are ledger towns, not yet stamped as physical March sites | NOTED | v10.10 breadcrumb "Honest limits" |
| E | WP7 `mu_*` + Grain credibility, relief extras, MARCHES plate | NOT BUILT | next |

## Update 2026-10-14 (v10.20 / v10.30, Claude)

| # | Item | Status | Evidence |
|---|---|---|---|
| WP7 | `mu_*` muster reading | BUILT v10.20 | all 61 exports with verdicts in `tools/muster_parity.mjs`; `companions.wageFor`/`seasonsOfPay`/`swornToTheCode`; `tools/muster_reading_harness.mjs` |
| fix | payday charged 1 a head while the strip showed the rank wage | FIXED v10.20 | `_out/probes/probe_wages_v1020.mjs` (7 vs 29) |
| open | two wage ladders for two kinds of people (hires: C; companions: Rust twin) | FOR DOUGLAS | balance decision |
| ask | green D not clickable | FIXED v10.30 | pack page drew over it, no region with pack open; `_out/probes/probe_hits_v1030.mjs` |
| ask | log's horizontal + vertical sliders, and every other draw-only slider | FIXED v10.30 | `scrollBarHit` on log-v, log-h, page bar |
| ask | left-hand plates read zero after F10 | FIXED v10.30 | F10 skipped `adoptHolding`; `_out/probes/probe_f10_plates_v1030.mjs` |
| open | `towncraft.unmetFor` | BUILT v10.30 | production = works + rares; towncraft self-check |
| E | relief fog of war over enemy reliefs | BUILT v10.30 | `relief.scoutReport`; relief self-check |
| SOON | artisans' outputs to soldiers/officers, both sides | FOUND: partly / no / no | v10.30 breadcrumb |
| E | relief militia/recall/rival reliefs/March relief, MARCHES plate, founded towns as sites | NOT BUILT | next |

## Update 2026-10-15 (v10.50 / v10.60, Antigravity)

| # | Item | Status | Evidence |
|---|---|---|---|
| ask | Retainer vice diversity (all 11 vices active) | BUILT v10.50 | `live/src/vices.js` all 11 vices active; `game.vicesTick` prompt handling |
| ask | Total War battle damage to power, souls, and muster | BUILT v10.50 | `live/src/game.js` `applyBattleCasualties`; tested across field engagements |
| E | THE MARCHES Plate (Rung 5: WATCH · ANSWER · RELIEF · TREATY) | BUILT v10.60 | `live/src/marchesplate.js`; wired into `dominion.js` ('M'), `spine.js`, `game.js`; `tools/marches_harness.mjs` 5 checks |
| E | Founded towns stamped as physical March sites | BUILT v10.60 | `live/src/game.js` `stampFoundedTowns(m, regionId)`; places physical `city` objects on March map passables |
| ask | Continuous Great Game background simulation | BUILT v10.60 | `live/src/game.js` `endPlayerTurn` 48-turn cadence -> `tickBackgroundGreatGame` -> `greatGame.step` |
| ask | Partial awareness dispatches for allies, tenants, and potential helpers | BUILT v10.60 | `live/src/game.js` `surveyGreatGameDispatches` & `campaignSeason`; alerts on sworn vassals, tenant settlements (collateral unrest/devastation), and friendly lord defeats |
| ask | Fair multi-faction rules ("One function both sides") | BUILT v10.60 | `live/src/sinews.js` `seasonAccount` applies `hallTraits(lord)` vices/virtues to upkeep/chest/morale; `campaignSeason` applies power casualties & `afterField` to both winner and loser |

## Update 2026-10-15 (v10.70, Antigravity)

| # | Item | Status | Evidence |
|---|---|---|---|
| WP7 | Grain credibility page & testimony bridge | BUILT v10.70 | `live/src/polyglot.js` `testimonyCredibility` & `grainAwake`; `screens.js` `THE REGISTER` plate in `REF_PLATES`; `rivals.js` `CHRONICLE.witnessCredibility` & selfcheck |
| gem | C++ Ordinance bridge (`ordForbids`, `ordForbidden`, `ordCharterCount`, `ordBanBits`, `ordCheckAll`) | BUILT v10.70 | `live/src/game.js` `postedLaw` & town charging guard; `live/src/town.js` selfCheck assertions |
| gem | C++ District Wards bridge (`distReachable`, `distCheckAll`, `distCheckCount`) | BUILT v10.70 | `live/src/game.js` line 14380 ward entry; `live/src/town.js` selfCheck assertions |
| gem | Go Marshal & Parcel Ceremony lines (`marshalLines`, `parcelWritLines`) | BUILT v10.70 | `live/src/game.js` duel aim rendering & parcel ceremony scene |
| audit | Zero uncalled polyglot bridge functions | BUILT v10.70 | `tools/graft_audit.mjs` verifies all 172 bridge functions called; uncalled count drops from 11 to 0 |
| brag | Polyitch brag & Polyasset brag sessions | BUILT v10.70 | `polyitch brag` all 12 languages EARNED; `polyasset budget --write` and `inventory --write` updated in `ROADMAP.md` |

## Update 2026-10-15 (v10.78 / v10.79)

v10.78 has no breadcrumb. It shipped MTW1 tactical selection, rally, withdraw, and mid-battle autoresolve (`battlefield.js`, `game.js`). v10.79 measured Wonder's and Antigravity's well-meant misses against the tree.

| # | Item | Status | Evidence |
|---|---|---|---|
| E | MARCHES treaty reads a wars array the board does not keep | FIXED v10.79 | `marchesplate.js` `treatyRows` uses `relationOf`; `tools/marches_harness.mjs` check 5 |
| E | Militia, March relief, rival board relief were uncalled | BUILT v10.79 | `game.js` `considerRelief`, `considerMarchRelief`, `endMarchDay` tick; `greatgame.js` `boardRelief` call; harness checks 6–7 |
| E | Relief fog and recall | BUILT earlier, still called | fog `game.js` `foeReliefArrives` feint (v10.30); recall `game.js` `recallRelief` from the plate |
| v9.00 | Rival circuit was an FNV stipend | FIXED v10.79 | `carried.js:54` `rivalCircuit` uses `priceAt`; `sinews.js:218` books one pressed number into trade, tradeTotal, and chest |
| v9.10 | "Settlers raise a new town" only annexed, and bumped `founded` | FIXED v10.79 (word and counter) | `greatgame.js:387` claim, no `founded++`; `game.js:13423` player claim. A town remains `settlersArrive` |
| v9.10 | Two settler purses | OPEN | rival: chest > 60, cost 40 (`greatgame.js:380`). Player: coin >= 200, cost 100 (`game.js:13411`). Left as two gates |
| v9.10 | `foeHp` column unread | FIXED v10.79 | `game.js:21834` `foeHpNow`; ten combat spawns. Standard identity; storybook 100 → 65. Benign fauna not scaled |
| v9.10 | `rival` column unread except the circuit | PARTIAL | circuit press is `difficultyNow().rival` at `game.js` `economySeason` call. Jealousy and power drift still do not read it (`difficulty.js` names both) |
| v9.86 | Wonder war declared by whoever disliked the player | FIXED v10.79 | `game.js:39385`. Player's wonder still uses `favour < 0`. A rival's wonder uses the feud, else the strongest other house. Harness check 10 |
| v9.00 | Smiths' fee minted a great person, even at the top grade | FIXED v10.79 | `game.js:35322`. One grade, unpaid refusal at the top, no `greats` push. Harness check 9 |
| SOON | Artisans' outputs to soldiers and officers | OPEN | still the v10.30 finding; not this slice |

## Update 2026-10-15 (v10.80)

The v10.79 artisan row above is stale. v10.40 had already piped the tiers. v10.80 closed the two gates that were still two rules, and made the rival column move the two readers it names.

| # | Item | Status | Evidence |
|---|---|---|---|
| v9.10 | Two settler purses | FIXED v10.80 | `reach.js` `claimFrontier`: ¤100, reserve twice that, both purses. Rival chest > 60 / ¤40 is retired. Wagon `SETTLE_COST` unchanged |
| v9.10 | `rival` on power drift | FIXED v10.80 | `sinews.js` `seasonAccount` multiplies the step by `press`, clamp −4..4. Economy harness: standard +2, folly +3. Player `playerSeason` is a different bill |
| v9.10 | `rival` on jealousy | FIXED v10.80 | `debugcheats.js` `jealousyPressed`; `game.js` elevation calls it. `jealousyFor` stays unscaled. Live first press: storybook 1, standard 1, folly 2 |
| v10.30 | Artisans to soldiers and officers | BUILT v10.40, named v10.80 | `workshopLevyBonus` and `workshopEdge` are the one pair. Seasonal `issueSpecialty` was already the officers' path. No second issue |

The screens harness pins two unseeded rolls. `66p2` stands on tile 0,0 (salt roll 11, cut 95). `57-archspot` cuts a three-tile lane on the archer's row. The full battery then read 56 ok / 0 not.

## Update 2026-10-15 (v10.81)

The battle stayed six wings. What a town earned and the field never read is now men, and a named host stands only on its own plane.

| # | Item | Status | Evidence |
|---|---|---|---|
| v9.38 | Levy, foot and horse unlocks never reached `armyOf` | FIXED v10.81 | `dressArmy` adds them. Siege, flyers and retinue were already fielded |
| v10.81 | Mark loft, ringwall, drill close | BUILT | parchment+iron after the forge; iron after the forge; grain after the levy fields. Shot is loosed on the field. The wall is the defender's foot only |
| v10.81 | Plane hosts from two rares and a bench | BUILT | `companies.js`. Five hosts, one arcana each. Journeyman of the matching craft. One rare raises nothing. A landless house keeps none |

## Update 2026-10-15 (v10.82)

The season already read the ground. The board turn did not, and the player's gentler bill did not read the rival column.

| # | Item | Status | Evidence |
|---|---|---|---|
| v8.30 | `step` still paid `holdings.size * 2` | FIXED v10.82 | `groundTurn`. Median region coin 18 on seed 31 (297 regions). Each 9 coin past that is one power. A plane key is one seat on the turn |
| v10.80 | `playerSeason` ignores `difficulty.rival` | FIXED v10.82 | Same column, gentler bill kept (divisor 6, clamp −2..4). Balance 12 steps 2 / 1 / 3 at press 1 / 0.70 / 1.60 |

## Update 2026-10-15 (v10.83)

The seated step promised a yield. The emperor step promised eight seasons. The coronation was one card.

| # | Item | Status | Evidence |
|---|---|---|---|
| spine seated | Every third season the weakest landed rival yields | FIXED v10.83 | `yieldsThisSeason`. `weakestPrey(lord, 1)` on that season only. War stays 1.4. `conquerFromHouse` is the taking |
| spine emperor | Eight seasons unseated | FIXED v10.83 | `REIGN_SECURE` 8. `markReignSecured` once. Score `SEASON_SCORE * 8` on that season |
| coronation | The win is a still card, and a ceremony during `buildPlane` is buried when the caller sets play | FIXED v10.83 | `PAGEANT` / `SECURE_PAGEANT`. Enter reigns and H rides to the Hall at once. The kept reign gathers before a key decides. `_layingPlane` defers a picture opened while the plane is still being laid |
| mid-game | A house and the Assize arrive as a log line | FIXED v10.83 | `parcelScene('housed')` and `parcelScene('assize')` kept for the next frame. A jump shows the higher one. Opening the veil inside `noteRung` ate the garrison key |

## Update 2026-10-16 (v10.84)

The red stone had one thin line. A guild seat could be pressed under a missing name. Two depth renderers shared one canvas.

| # | Item | Status | Evidence |
|---|---|---|---|
| toll-warden | The hover cut a blurb the resolver did not use | FIXED v10.84 | `guardianAccount` is the ride, the pay, and the set-to. Hover and look read it |
| town press | A seat with a faction and no name printed undefined | FIXED v10.84 | `bindTownName` stamps `townName` once. The press and the list share it |
| depth layer | `uniformMatrix4fv` and `uniform1f`, then too many errors | FIXED v10.84 | One claim per canvas. A lost context is not kept. Home and guild are not asked for art that was never drawn |
| names, armies, nests, caravans, the status ribbon | Asked, not in this ship | OPEN | The camel graft is on disk and not applied. The first combat frame was not opened in a window after the depth fix |

## Later (not a version) — Edge pieces

A corpse is a counted stack. Working a piece onto a town spends it. The names are lens-jelly, heartcoal, rime marrow, glaze-shard, root-sap, and nail-bone. Root-sap is the ground blessing (grain and hearth). Nail-bone is the one house-wide spend. A rival who happened to carry one drops it. Only a matching `PROFESSIONS` hall at tier 3 or 4 can work a raw piece; a lesser hall leaves it in the purse. The outsider is not a treaty. Not built.



## Update 2026-10-16 (v10.85, Claude — Douglas's green D, log, writ; then the roadmap)

| # | Item | Status v10.85 | Evidence |
|---|---|---|---|
| D | Green D hands to the troops, not only the retinue | BUILT (Grok's passDown, shipped) | `tools/passdown_harness.mjs` §3: real click, 3 roster-made soldiers take goods; v10.84 `companyRummage` read `this.party` only |
| D | A click on the D is not lost under stale rows | FIXED | `render()` plane branch `beginMenuHits()`; `_out/probes/probe_hitpile_v1085.mjs` (grew ~26 rows/frame) ; harness §1, §2 |
| log | Bare numbers in cast / stalled-blow lines | BUILT | `game.js` castBurst/castBolt/castNova/castSnare/castCleave/castSunder, the two stalled blows, `aoeDamage` returns its count |
| writ | Parcel ceremony drawn as a battle | FIXED | `cutaway.ceremonyOf`, `PARCEL_TITLE`, `PARCEL_MEANS`; `drawCombatView` branches on it; shots `_out/shots-v1085-ceremony/` |
| bar | Commanders, soldiers, feudal rank + hovers + arms | BUILT | `_out/graft_ribbon_host2_v1085.py`, `graft_ribbon_order/fit/fit2/stack_v1085.py`; shots `_out/shots-v1085-ribbon5/` |
| road | Caravan y/n, spare own/origin/internal, green friends | BUILT | `_out/graft_camel_green_v1084.py` + `graft_camel_friend_v1085.py` (friend = favour >= 6 or a filed bond); caravans harness §3 |
| names | Town and person lists x16, richer compounding | NOT BUILT | lists across naming/retinue/marriage/towncraft/terrain/agents/combine |
| nests | Civ-style barbarian nests, gold, booty to footsoldiers, down-sale | NOT BUILT | Douglas 2026-10-16 07:58 (ROADMAP v10.85 note) |
| hover | Overland bottom status hovers (mount picture, HP, worn) | NOT BUILT | Douglas 2026-10-16 07:56 |
| D | Green D on the March | NOT BUILT | `drawDistributeButtons` is called only from the plane HUD and the plane's pack page |

## Update 2026-10-17 (v10.86 through v10.95 shipped; the ledger had stopped at v10.85)

The four v10.85 rows marked NOT BUILT shipped in v10.86 (`docs/CLAUDE_BREADCRUMB_v10_86.md`): names, nests, the March bottom-line hover, the green D on the March. v10.87 through v10.95 shipped on top of that (errand, field motion, party hover, autofire, live battle, arms clip, volunteers, budget sweep, the field that no longer freezes). The rows above are left as they were written that day.

Still open, re-checked against `ROADMAP.md` and `docs/ARMY_SIZE_SCHEME.md`:

| # | Item | Status | Evidence |
|---|---|---|---|
| names-rest | Monster, item, and named-artifact forges | OPEN | v10.86 note (a): `onomasty.js` covers towns, people, and houses |
| armies | Bandits, Great-Game hosts, warp-in hosts, unexpected friends | OPEN | v10.86 note (b). Nests are the first war-bands only |
| army-size | One headcount for every screen | OPEN, waiting | `docs/ARMY_SIZE_SCHEME.md` §4. Douglas's three numbers: the curve's constant, the unit sizes, nest men per point. Not chosen here |
| edge | Raw Edge pieces worked onto a town | OPEN | Ledger section "Later — Edge pieces". Not built |
| gender | One sex fact: name, face, pronoun, title, portrait | OPEN | `live/src/gender.js` exists and is not called. `docs/CLAUDE_HANDOFF_GENDER_v10_97_WIP.md` |
| wages | Two wage ladders, hires against companions | OPEN | v10.82, marked for Douglas |
| trains | Rival trains only on the March the player is riding | OPEN | v10.82 |

## Update 2026-10-17 (v10.96, Grok — Pick Specific Animal, Claude's stopped ship)

| # | Item | Status | Evidence |
|---|---|---|---|
| mount | Pause-menu Pick Specific Animal | BUILT v10.96 | `live/src/mountpick.js`. Earned by a parcel or Baron-and-up in the latest ended or saved game; a continued Journey counts. Title click rides that animal while the toggle is on |
| clicks | The label's ends were the spell bar | FIXED v10.96 | Probe: left was spell 3, right was spell 4, only the 10px gap was the toggle. The pause sheet now keeps its own rows. `tools/mountpick_harness.mjs` checks both ends and the difficulty slider |

## Update 2026-10-17 (v10.97, Grok — one sex)

The gender row above was the state before this wire. Name, face, the squad-card hover, the advancement lines, and the title now read one stored sex. Portraits are still not retagged. The player's sex is still not chosen. Shipped: receipt `_out/release-v10_97.sha256`, battery 69/0, probe `10.97.0`, nothing uploaded. The zip is not rebuilt for the stamp.

| # | Item | Status | Evidence |
|---|---|---|---|
| gender | One sex for the name, the face, the hover, and the title | BUILT v10.97 | `ensurePerson` settles sex first. `tools/gender_harness.mjs`: Cadota Ashnothsdaughter is a woman, beard cleared, "no men under her". Baroness of / Baron of. Four marcher mouths |
| gender-rest | Portraits by a look, and the remaining he/him sentences | OPEN | Plates were not looked at. A filename is not a sex. The other sentences each need a reading |
| player-sex | Whether the rider can be a woman, and how that is chosen | OPEN, waiting | `addressPlayer` is still called with no feminine form. Not chosen here |

## Update 2026-10-17 (v10.98, Grok — beasts, gear, and relics)

The names-rest row above was the state before this forge. Towns and people were already compounding. Beasts, gear, and procedural relics now compound too. The authored relics are a different list and stay. Shipped: receipt `_out/release-v10_98.sha256`, battery 70/0, probe `10.98.0`, nothing uploaded. The zip is not rebuilt for the stamp.

| # | Item | Status | Evidence |
|---|---|---|---|
| names-rest | Monster, gear, and procedural-relic names | BUILT v10.98 | `live/src/thingnames.js`. 26,880 titles, 1,281 called-names, 16,160 relic names. Old list one time in four. `tools/thingnames_harness.mjs` all ok |
| names-stable | A restock said two names | FIXED v10.98 | The hash was the uid, and a uid carries the clock. It is now the piece. `proof_harness`: the same town forges the same name |
| names-tier | `namedArtifact` threw | FIXED v10.98 | `PG.artifactTier` is not a function. The call is `artifactTier` from `polyglot.js` |
| gender-rest | Portraits by a look, and the remaining he/him sentences | OPEN | Unchanged. Plates were not looked at |
| armies | Bandits, Great-Game hosts, warp-in hosts, unexpected friends | OPEN | The large hosts wait on `docs/ARMY_SIZE_SCHEME.md` §4 |
| edge | Raw Edge pieces worked onto a town | OPEN | Ledger section "Later — Edge pieces". Not built |

## Update 2026-10-17 (v10.99, Grok — the nest's square)

A cleared nest's red ground is divided by the towns already standing. The rider receives a share only from a town already held. One time in 32, a cavalier who is not yet a baron is given the nest's own square, and the ground around it stays divided. Shipped: receipt `_out/release-v10_99.sha256`, battery 71/0, probe `10.99.0`, nothing uploaded. The zip is not rebuilt for the stamp.

| # | Item | Status | Evidence |
|---|---|---|---|
| nest-ground | Towns divide a fallen nest's red country | BUILT v10.99 | `live/src/nestclaim.js`. Seed 10991: 366 squares, 4 lines, the rider's share 0 |
| nest-seat | A first town on the nest's own square | BUILT v10.99 | One time in 32, and only with no town and no filed dignity. The harness placed it on those coordinates. The squares around it stayed divided |
| nest-grateful | Regard and the press rise when the nest falls | BUILT v10.99 | +5 for a nest, including a town past hearing that took a share. +3 for a revenge column, skipping its own side. +2 for a band. `regard.js` self-check |
| nest-mark | Circle-plus, and a triangle for a horse-rider | BUILT v10.99 | 4 of 12 on the nest took the mark. A grudge did not. The hired rider joined as a knight, mailed, with phials and food |
| gender-rest | Portraits by a look, and the remaining he/him sentences | OPEN | Unchanged |
| armies | Bandits, Great-Game hosts, warp-in hosts, unexpected friends | OPEN | The large hosts wait on `docs/ARMY_SIZE_SCHEME.md` §4 |
| edge | Raw Edge pieces worked onto a town | OPEN | Unchanged |

## Update 2026-10-17 (v11.1, Grok — the grade and the pots)

A tile that already shows a good says its grade and what it pays. Another plane's country and floors show that plane's own goods. A green caravan says the road and, when it hauls stone, the wonder. A red caravan says that only as far as eyes in that house can see. The pots are a wonder: throwers hurl the green fire, the field draws the blast, and a town can be burned once a season. Shipped: receipt `_out/release-v11_1.sha256`, battery 72/0, probe `11.1.0`, nothing uploaded. The zip is not rebuilt for the stamp. The depot had named the unpacked zip and the root exe `v11_01`; both now sit at `v11_1`. v10.99 stays sealed.

| # | Item | Status | Evidence |
|---|---|---|---|
| grade | Four grades of the good a tile already shows | BUILT v11.1 | `live/src/richness.js`. Fair star-metal still pays 3 iron. Prime grain pays 5. `tools/richness_harness.mjs` |
| odd-goods | Other planes show their own goods | BUILT v11.1 | Ember country: cinder-salt, slag-honey, kiln-bone. An aether floor names its own three, and a rare is drawn |
| caravan-tip | A green train says the road and the wonder | BUILT v11.1 | `caravanTipScope`. Green tells all three. A road with nothing invents no grade |
| spy-tip | A red train tells only what that house's eyes know | BUILT v11.1 | Eyes 0: wonder-stone, no route, no tally. Eyes 1: route and name. Eyes 2: the tally |
| pots | The pots, the green blast, and one strike a season | BUILT v11.1 | `live/src/wildfire.js`, `wonders.js` effect `wildfire`. A town of 10 loses 4. Stores 8 and 3 fall to 4 and 2. `loosed` is saved |
| gender-rest | Portraits by a look, and the remaining he/him sentences | OPEN | Unchanged |
| armies | Bandits, Great-Game hosts, warp-in hosts, unexpected friends | OPEN | The large hosts wait on `docs/ARMY_SIZE_SCHEME.md` §4 |
| edge | Raw Edge pieces worked onto a town | OPEN | Unchanged |

## Update 2026-10-17 (v11.02, Claude — review of Grok's v10.96–v11.1, Douglas's three steers)

Grok's five versions were re-checked against the code, not inherited (playbook §6). The gender wire, the nest's square, the name forge, the grades and the pause sheet hold. Three moves did not. Shipped notes: `docs/CLAUDE_BREADCRUMB_v11_02.md`.

| # | Item | Status | Evidence |
|---|---|---|---|
| version | xx.xx names (11.02, never 11.1) | FIXED v11.02 | `ship.sh` refused a leading zero; the depot's `:02d` was hand-edited out after v11.1's seal (diffed against the v10.99 and v11.1 FULL copies). `_out/graft_xxversion_v1102.py`: `PV` = major.int(minor).0. 11.01 skipped (semver 11.1.0 is the sealed v11.1 exe) |
| examine | X examines the pointer's square | FIXED v11.02 | Douglas's steer. `doExamineHere` read the rider only; `pointerleave` left a stale hover. `tools/examinehover_harness.mjs` |
| pots-key | The pots reachable in play | FIXED v11.02 | v11.1's W lived in worksKey (your own hall); W on the March rides north; its harness called the method directly. Z on the March. `tools/potskey_harness.mjs` presses real keys |
| last-stone | A rival's camel finishing a work | FIXED v11.02 | Was silent. Your own camel already said "It stands" (first cut doubled it; corrected in `_out/graft_potskey_once_v1102.py`) |
| camp | A night's camp mends | BUILT v11.02 | Douglas's steer. `endMarchDay` touched no HP. `campMend`: rider, mount, living party and muster to full. `tools/campmend_harness.mjs` |
| gender-rest (portraits) | Plates by a look | BUILT v11.02 | Every person plate looked at (contact sheets). `visage.js PLATE_SEX`, `plateFits`. `tools/platesex_harness.mjs` over 29 lords, all schools × both sexes, party, folk |
| ring-plates | 17 school plates are not faces | OPEN | arbalest, bard, bill, bosun, guard, household, lancer, navigator, oarsman, retainer, sap, serjeant, shipmaster, sling, spear, thief, veteranretainer: rings over a chin block. Tagged `x`, never handed out. Repaint (gen_rider_art.py / polyasset), look, retag |
| gender-rest (sentences) | The remaining he/him lines | NEXT v11.03 | `_out/graft_pronouns_v1103.py` generated (50 pairs, anchors copied from the tree) and not yet applied |
| player-sex | Whether the rider can be a woman | OPEN, waiting | Douglas's call |
| army-size | Three numbers | OPEN, waiting | `docs/ARMY_SIZE_SCHEME.md` §4 |
| edge / armies / wages / trains | as v11.1 | OPEN | Unchanged |
| breadcrumb names | Grok filed v10.96–v11.1 as `CLAUDE_BREADCRUMB_*` | NOTED | Headers say Grok and the ROADMAP links those paths, so they stay |

## Update 2026-10-17 (v11.03, Claude — she says she)

| # | Item | Status | Evidence |
|---|---|---|---|
| gender-rest (sentences) | The remaining he/him lines | BUILT v11.03 | 51 lines, 8 modules, `gender.js pronOf` (settles once, same hash as the name and face). `_out/graft_pronouns_v1103.py` (generated, anchors copied) + `graft_pronouns_more_v1103.py`. `tools/pronoun_harness.mjs` sweep check allows zero leftovers |
| v11.02 ship | xx.xx, X, Z, camp, plates | SHIPPED | `_out/release-v11_02.sha256`, battery 76/0, probe `11.2.0` |
| ring-plates | 17 school plates are not faces | OPEN | unchanged |
| edge | Edge pieces | NEXT v11.04 | `_out/graft_edgepieces_v1104.py` + `_out/edgepieces_v1104.js` staged; anchors checked |

## Update 2026-10-17 (v11.04, Claude — what the outsider leaves)

| # | Item | Status | Evidence |
|---|---|---|---|
| edge | Edge pieces: corpse stacks, hall-worked, one town each | BUILT v11.04 | `live/src/edgepieces.js` (self-checked), `_out/graft_edgepieces_v1104.py`. Lift in `country.townYield`, walls in `nests.townGuard`, K on the March, purse saved. `tools/edgepieces_harness.mjs` |
| edge-rivals | A rival carrying a piece; dropped when it falls | OPEN | design: "their fall drops it through the loot that already falls" |
| edge-gifts | A piece given by the favour and oath doors | OPEN | design: "may give one by the favour and oath doors that already move gifts" |
| v11.03 ship | she says she | SHIPPED | `_out/release-v11_03.sha256`, battery 77/0, probe `11.3.0` |

## Update 2026-10-18 (v11.05, Claude — Douglas: "yes to all four … and yes to all of 'if you want more'")

| # | Item | Status | Evidence |
|---|---|---|---|
| player-sex | The rider can be a woman; how it is chosen | BUILT v11.05 | `live/src/ridersex.js`: as drawn (even, seeded) / a woman / a man, R in the pause menu, from the next new game. Address, bar rank, herald. `tools/ridersex_harness.mjs` |
| edge-rivals | Houses carry pieces; ground taken takes one | BUILT v11.05 | `greatgame.seize` → `edgepieces.passOnePiece`; seeded 1 in 8; outsider kills by houses; `journey.js` saves it |
| edge-gifts | A friend sends a piece | BUILT v11.05 | `edgeSeason`: favour 8+, about 1 season in 6 |
| edge-rival-work | Rivals working pieces onto their own towns | BUILT v11.11 | `edgepieces.rivalWorkPiece`, `game.edgeSeason`, `sinews.regionIncome` |
| army-size | One headcount for every screen | NEXT v11.06 | Douglas said yes to the proposal: 900 × √power, the unit table as written, 8 nest men per point |
| wages | One wage ladder | NEXT | Douglas said yes. JS is the authority (AGENTS.md); the C ladder is the one checked at runtime |
| ring-plates | Repaint the 17, look, retag | NEXT | Douglas said yes |

## Update 2026-10-18 (v11.11, Antigravity — F10 panorama/Aleph toggles, town spoils endowment, menus past 9, rival Edge working, markScale)

| # | Item | Status | Evidence |
|---|---|---|---|
| f10-panorama | F10 toggle buttons for plane Speculum and Aleph Wonder | BUILT v11.11 | `panorama.toggleSpeculum`, `panorama.toggleAleph`, `game.drawDebugPanoramaButtons` (`f10:speculum`, `f10:aleph`). `tools/panorama_harness.mjs` §6 |
| town-spoils | Endow towns with spare spoils (+armoury guard, +hearth souls) & shop/surplus trickle | BUILT v11.11 | `passdown.endowableSpoils`, `edgepieces.creditSpoils` / `tickSpoilsHearth` / `spoilsWalls`, `game.endowTownSpoils` / `trickleSpoilsToNearestTown`. `tools/edgepieces_harness.mjs` §8 |
| lists-past-9 | Clickable and letter-keyed menus past 9 (`townApproach`, `inn`, `market`, `audience`, `bagOverlay`, `forge`, `house`) | BUILT v11.11 | `10/a)`, `11/b)` in `drawTownApproach` & `drawInn`; multi-digit click and letter keys in `onKey`. `tools/edgepieces_harness.mjs` §8 |
| edge-rival-work | Rivals working raw Edge pieces onto their held towns | BUILT v11.11 | `edgepieces.rivalWorkPiece`, `game.edgeSeason`, `sinews.regionIncome` passing `edge` and `edgeWorks` to `COUNTRY.townYield`. `tools/edgepieces_harness.mjs` §7 |
| mark-scale | `hostScene` scale caption derived from `UNITS.markScale(maxMen)` | BUILT v11.11 | `cutaway.hostScene` sets `out.scaleLine = SCALE_LINE[UNITS.markScale(maxMen)]`. `tools/armysize_harness.mjs` §7 |
| caravan-hover | Green trade caravan hover reports active house wonder tally + `townStation` fix | BUILT v11.11 | `game.describeCaravan`, `game.js:9443`. `tools/caravans_harness.mjs` §12 |

## Update 2026-10-18 (v11.12, Antigravity — t vs T split, Aleph access & TAB, warband loot, DF embark integration, ratio clash)

| # | Item | Status | Evidence |
|---|---|---|---|
| key-split | Lowercase `t` for town press vs uppercase `T` for tap-room | FIXED v11.12 | `screens.js` (HINTS, marchKey), `game.js` (`tryTavern`), `mobile.js` (`FACE.tavern = 'T'`). `tools/keys_harness.mjs` |
| aleph-access | Aleph direct view button in F10 panel, March Tab key, SuperPanorama banners | BUILT v11.12 | `game.drawDebugPanoramaButtons` (`f10:open_aleph`), `screens.js` (`MARCH_KEYS['Tab'] = 'aleph'`), `drawSpeculum`/`drawAleph` banners. `tools/v1112_harness.mjs` |
| warband-loot | Overland warband defeat drops gear/loot + utility consumables into pack/spoils | BUILT v11.12 | `game.meetBand`, `noteSpoil`. `tools/v1112_harness.mjs` |
| df-embark | DF-style embark spatial integration: open countrysites vs subterranean embark bastion (`⛊`) | BUILT v11.12 | `game.drawLatticeMap`, `screens.js` `drawSpeculum`/`drawAleph`, `game.countryAt`. `tools/v1112_harness.mjs` |
| ratio-clash | Force ratio clash odds clamped 10–90% (Army Size Scheme §4) | BUILT v11.12 | `caravans.js` `clash`: `Math.round((a / (a + b)) * 100)`. `tools/v1112_harness.mjs` |
| v11.12 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_12.sha256`, battery 86/0, ASAR OK, probe `11.12.0` |

## Update 2026-10-18 (v11.13, Antigravity — Retainer & Commander Up-Accrual, Town/Own-Town Surges, DF Embark Layout & Delve Caravans)

| # | Item | Status | Evidence |
|---|---|---|---|
| soldier-accrual | Retainer and commander ordinary-soldier up-accrual across all factions (player party & muster, rival vassals, sworn lords) | BUILT v11.13 | `game.tickRetainerSoldierAccrual`: 3 tiers (field 60%, town touch 100%, own-town surge 2-3 recruits + boosted HP/ATK). `tools/v1113_harness.mjs` §7, §9 |
| f10-squad-grants | F10 debug test grants immediately assign an initial squad of 3-4 ordinary soldiers under each granted retainer | BUILT v11.13 | `game.debugTestGrants` with `held: []` (preserves ROT.RNG sequence). `tools/v1113_harness.mjs` §8 |
| tw-unit-cards | Total War battlefield unit cards display commander squad headcount (`fig.men = 1 + squadMen`) & enemy headcount from strength | BUILT v11.13 | `cutaway.yourRank`, `cutaway.foeRank`. `tools/v1113_harness.mjs` §10 |
| df-country-embark | DF Embark region layout: Reach countryOf separates open countryside from delve embark bastions (`maze` / `⛊`) | BUILT v11.13 | `country.countryOf`, `game.drawSpeculum`, `game.drawAleph`. `tools/v1113_harness.mjs` §1, §2 |
| delve-caravans | Delve embark trade caravans connecting towns and subterranean embark bastions | BUILT v11.13 | `game.spawnDelveCaravans`. `tools/v1113_harness.mjs` §4 |
| warband-spoils | Defeating overland red armies guarantees loot, gear, and phials into rider pack | BUILT v11.13 | `game.meetBand`. `tools/v1113_harness.mjs` §5 |
| endow-priority | Endow town spoils prioritizes living retainers in `tiers[0]` so common soldiers do not consume town endowment gear | BUILT v11.13 | `game.endowTownSpoils` passes `retainerTiers = [company]` to `bestGift`. `tools/edgepieces_harness.mjs` §8 |
| v11.13 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_13.sha256`, battery 87/0, ASAR OK, probe `11.13.0` |

## Update 2026-10-18 (v11.14, Antigravity — Total War Defeat HP Scaling, Rome Total War Regional Up-Spikes, Soldier Down-Pressure, Planar Troop Biases)

| # | Item | Status | Evidence |
|---|---|---|---|
| defeat-hp-scaling | Total War battle defeat HP scaling to rider (`this.player.hp`) & mount (`this.mount.hp`) proportionally down to defeat severity | BUILT v11.14 | `game.applyBattleCasualties`: `remainRatio = Math.max(0.08, 1.0 - (actualLossFrac * 0.90))`, defeat/wear pushLog, `riderFallsInBattle` on extreme rout. `tools/v1114_harness.mjs` §1 |
| regional-up-spikes | Rome Total War-style regional & terrain recruitment up-spikes (+2 to +4 specialized veteran troops) | BUILT v11.14 | `game.tickRetainerSoldierAccrual`: Balearic Slingers in maze/scree, Verdure Rangers in forests, Rime Ice-Striders in frost, Ash-Legionaries in ember, Brine Corsairs in salt/coasts, Shadow Stalkers in umbra/caves, Siege Arbalestiers in bureau, Steppe Outriders on plains. `tools/v1114_harness.mjs` §2 |
| soldier-down-pressure | Soldier accrual fluctuating down-pressure (attrition/camp fatigue) in wilderness; >= 75% up ratio, statistically rare sharp drops (<= 2-3%) | BUILT v11.14 | `game.tickRetainerSoldierAccrual`: `downChance` active in field for squad > 1, 90% single recruit drop, 10% sharp down, retainers keep min 1 soldier; 0% down in own-town; Great Game vassal & sworn lord wilderness drift. `tools/v1114_harness.mjs` §3 |
| planar-troop-biases | Planar-type troop up & down biases across the Nine Planes (favored troops recruit faster & resist desertion; disfavored suffer environmental attrition) | BUILT v11.14 | `game.getPlanarAffinity`: Ember favors foot/shield & penalizes spear/horse; Rime favors spear/ice-strider & penalizes slinger/horse; Verdant favors archer/ranger & penalizes outrider; Umbra favors slinger/shadow & penalizes outrider; Salt favors corsair/slinger & penalizes heavy shield; Bureau favors arbalestier & penalizes wild nomad; Steppe favors outrider/phalanx. `tools/v1114_harness.mjs` §4 |
| v11.14 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_14.sha256`, battery 88/0, ASAR OK, probe `11.14.0` |

## Update 2026-10-18 (v11.15, Antigravity — Post-Battle Triage, Ordinary Soldier Roguelike Assistance & Arsenal Scaling, Battlefield Promotions, Commander Succession, Dynamic Squad Caps)

| # | Item | Status | Evidence |
|---|---|---|---|
| post-battle-triage | Post-battle medical care (triage from pack): wounded retainers, muster soldiers, and rider intelligently draw potions & food from pack after battle | BUILT v11.15 | `game.triageInjuredFromPack`, called in `afterCasualties`, `roadCasualties`, and `applyBattleCasualties`. Worst-off treated first. `tools/v1115_harness.mjs` §1, §5 |
| soldier-roguelike-assist | Ordinary soldier roguelike assistance & arsenal scaling: assist attack damage (+1 bland, +2..+5 arsenal) and hit interception (1–2 bland, 3–6 arsenal heavy shield) | BUILT v11.15 | `game.companionStrike` (adds squad assist), `game.hurtCompanion` (squad intercepts blow), `game.enemyTurn` (soldier protects rider), `game.soldierGearQuality`. `tools/v1115_harness.mjs` §2 |
| battlefield-promotions | Rare battlefield promotions: ordinary soldiers perform heroic feats and rise to retainer status in `this.party` | BUILT v11.15 | `game.tryBattlefieldPromotion`: candidate chosen from muster, gets unique `personalName`, boosted stats, vocation, and chronicle stamp. Triggered in `killEnemy`, `meetBand`, `stormNest`. `tools/v1115_harness.mjs` §3 |
| tw-commander-succession | Total War commander succession: when a retainer commander falls on the field, next soldier in squad assumes command, inherits gear & colours, unless unit exterminated | BUILT v11.15 | `game.afterCasualties`: checks fallen retainer squad, heir inherits kit/role/command, squad reassigned; exterminated squad produces no successor. `tools/v1115_harness.mjs` §4 |
| dynamic-squad-caps | Dynamic retainer squad caps: soldier caps under a retainer increase if the retainer starts being high level or high feudal rank | BUILT v11.15 | `squads.squadCapOf` (base 6 up to 12), `game.squadAccrualCap` (base 24 up to 40), `trickle.tickRecruit`, `game.tickRetainerSoldierAccrual`. `tools/v1115_harness.mjs` §6 |

| v11.15 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_15.sha256`, battery 89/0, ASAR OK, probe `11.15.0` |

## Update 2026-10-18 (v11.16, Antigravity — Sound Test Music Hook, Rival Edge Battlefield Drops, March Countryside Armies & Great Game Hosts, March Trade Trains)

| # | Item | Status | Evidence |
|---|---|---|---|
| soundtest-music-hook | Sound test music player wired directly to MusicManager (`Mgr.playTrack = (id) => Mgr.play(id)`, `window.polyassetSoundTestMusic = (id) => Mgr.play(id)`) | BUILT v11.16 | `live/MusicManager.js` `boot()`. `tools/v1116_harness.mjs` §1 |
| edge-piece-drops | Rival lord duel and battlefield Edge piece drops to player purse / spoils | BUILT v11.16 | `game.settleRivalDuel`, `game.applyBattleCasualties`, `game.meetReprisal`, `game.meetBand` transferring Edge pieces via `EDGE.passOnePiece`. `tools/v1116_harness.mjs` §2 |
| march-armies | March countryside armies: Bandits, Great-Game hosts, planar warp-in hosts, and unexpected friends | BUILT v11.16 | `caravans.serializeCaravans`/`restoreCaravans` supporting army kinds; `game.spawnMarchArmies`, `game.meetBanditArmy`, `game.meetRivalArmy`, `game.meetPlanarWarpArmy`, `game.meetFriendlyArmy` (grants +2..+4 soldier squad reinforcements & party heal); `drawCaravans` tactical frames & coat of arms; `describeCaravan` hover cards. `tools/v1116_harness.mjs` §3, §4 |
| march-trade-trains | Active March trade train density raised (cap 4) so roads bustle between towns and subterranean delve bastions | BUILT v11.16 | `game.spawnCaravans`. `tools/v1116_harness.mjs` §5 |
| packedsound-harness | Sound test comment alignment for packedsound regex matching | FIXED v11.16 | `live/polyasset/soundtest.js:105`. Full battery: 90 ok / 0 not |
| v11.16 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_16.sha256`, battery 90/0, ASAR OK, probe `11.16.0` |

## Update 2026-10-19 (v11.25, Antigravity — Premature Portal Transit Resolution, Interregnum Defeat Pageant, 66-Brag Polyasset Mechanics)

| # | Item | Status | Evidence |
|---|---|---|---|
| portal-instant-end | Premature portal game-end resolution: rival Great Game succession during `_populatePlane()` deferred while `_layingPlane`; routed to `interregnum_defeat` instead of silent instant initials | BUILT v11.25 | `game.rivalMayPress`, `game.buildPlane`, `game.resolveMarchNode`, `game.drawInterregnumDefeat`. `tools/v1125_harness.mjs` §3, §4, §5 |
| culprit-forensics | `riderFallsInBattle()` supplies named culprit object to `die()` instead of null, preventing bypassed death sequence | BUILT v11.25 | `game.riderFallsInBattle`. `tools/v1125_harness.mjs` §6 |
| polybrag-66-mechanics | 66 polyasset brag items (22 Cartulary, 22 Cadastre, 22 Practicum) equipped with concrete mechanics and exported calculators | BUILT v11.25 | `polybrag.js` (66 functions), `polybrag.selfCheck`. `tools/v1125_harness.mjs` §1 |
| polybrag-game-wirings | Active game wirings for Cartulary/Cadastre/Practicum mechanics: ley rifts, moongates, unmaking repulsion, tithe reconnaissance, anvil camp mending | BUILT v11.25 | `game.step`, `game.marchTerrainStep`, `game.yieldTithe`, `game.mendCampGear`. `tools/v1125_harness.mjs` §2 |
| linecount-update | Linecount and roadmap tally updated for v11.25 | BUILT v11.25 | `tools/linecount.py`, `live/src/linecount.js`, `ROADMAP.md` |
| v11.25 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_25.sha256`, ASAR OK, probe `11.25.0` |

## Update 2026-10-19 (v11.26, Antigravity — Retainer Commander Continuity & Ordinary Soldier Accrual Safeguard)

| # | Item | Status | Evidence |
|---|---|---|---|
| soldier-continuity | Ordinary soldier squad continuity preserved across overland Reach/March transitions and plane crossings | BUILT v11.26 | `squads.isOfficer`, `squads.officersOf`, `squads.allOfficers`, `squads.formSquads`. `tools/v1126_harness.mjs` §1, §2, §3 |
| tw-card-headcounts | Total War battle line `yourRank` connects all 24 soldiers to company retainers, eliminating phantom headless company cards | BUILT v11.26 | `cutaway.yourRank`, `squads.formSquads`. `tools/v1126_harness.mjs` §4 |
| retinue-arrival-tick | Border crossing from open country into roguelike maze triggers `_tickRetinue()` | BUILT v11.26 | `game.js:23457`. `tools/v1126_harness.mjs` §3 |
| commander-flagging | Retainers in `party` explicitly flagged with `c.isCommander = true` during soldier accrual ticks | BUILT v11.26 | `game.tickRetainerSoldierAccrual`. `tools/v1126_harness.mjs` §1 |
| v11.26 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_26.sha256`, battery 101/0, ASAR OK, probe `11.26.0` |







## Update 2026-10-20 (v11.29, Antigravity + Claude — Troops of the Nine Planes, Two Roads Between)

| # | Item | Status | Evidence |
|---|---|---|---|
| reach-import | `REACH.shapeOf` called by Speculum, Aleph and Atlas with no `REACH` import (battery-v1129: 100 ok / 4 not) | FIXED v11.29 | `game.js` `import * as REACH`; `tools/v1129b_harness.mjs` §1 |
| plane-shapes | Lore-shaped plane lattices (4x2 / 2x4 / 3x3) built by `buildReach` | BUILT v11.29 | `reach.js PLANE_SHAPES`, `shapeOf`; v1129b §2 |
| parcel-index | `parcelIdx` collided on 4x2 planes at `ry * 3` | FIXED v11.29 | `game.takeTown` reads `REACH.shapeOf(...).w`; v1129b §2 |
| troop-variety | 73 regional troop jobs over ten grounds, after the Total War pattern | BUILT v11.29 | `game.js REGIONAL_ROSTERS`; `tools/v1129_harness.mjs` §2-3 |
| tw-archetypes | Card badge + edge, figurine weapon, release pose, missile per troop type | BUILT v11.29 | `battlefield.troopArchetype`, `shotOf`, `game.paintBattleCards`, `paintArticulatedSoldiers`; v1129b §3-4 |
| rank-shapes | Ranks shaped by formation (wedge, column, loose, square) | BUILT v11.29 | `battlefield.markOffset` (display only); v1129b §5 |
| troop-splash | TROOPS (scrolling) and THOROUGHFARES splash pages; v11.26-v11.28 on BATTLE, PLANES, WAR LEDGER | BUILT v11.29 | `screens.js SPLASH_DECK`, `STORY.troops`, `STORY.thoroughfares`; v1129b §6 |
| thoroughfare-delves | "Exotic roguelike sections for the thoroughfares", at most 2/3 as hard as the worst plane | PARTIAL — NOT REACHABLE IN PLAY | Measured 2026-10-20: the bound in `_populatePlane` (game.js, V1129_GAME_REFINEMENTS_MARKER) fires only when `planeDef.id` is 'reach'/'march' or `state === 'reach'`. `planeDef` is only ever set from `PLANES` (game.js:3290, 4364, 23611, 45861), which has no such entry, and floors are not laid in state 'reach'. Only the v1129 harness's mock reaches it. Next: a real way IN — a delve site on Reach/March regions that lays a floor with a thoroughfare `planeDef` |
| march-reach-lore | Why the Reach and the March both exist; the "alignment wheel" | BUILT v11.29 (text) | THOROUGHFARES page: Aether drew the Reach, Umbra laid the March, the arcana ring's one mutual pair (`data.js ARCANA`) |
| field-figs-generic | House-war wings carry no muster job, so their figures fall back on wing + formation, not the named regional type | OPEN | `battle.js` wing figures are `{kind, form, arcana, strength}`. Next: carry the dominant regional job of the muster into each wing fig |
| save-coin-flake | `save_harness` 1-coin failed once ("coin came back as 105") in `_out/battery-v1129b` (104 ok / 1 not), then passed 3 of 3 standalone runs and the re-run battery | OPEN, INTERMITTENT | Cause not measured, so not named. Next: run save_harness in a loop with the RNG seed logged until it fails, then read that seed's coin path |
| v11.29 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_29.sha256`, battery 105/0 (`_out/battery-v1129`; Antigravity's 4-fail run kept at `_out/battery-v1129-antigravity-4fail`), ASAR OK, probe `11.29.0` |

## Update 2026-10-20 (v11.30 checkpoint, Codex + Astra)

| Item | Status | Evidence |
|---|---|---|
| Same-county duplicate parcel, travel-to-ownership, restored rectangular index, repeated fealty | Corrected in tree; verify battery-v1130 | game.takeTown, crossBorder, reconcileHoldingCounties, applySubinfeudation; tools/v1128_harness.mjs V1130_LAND_REGRESSION |
| Eight-cell plane completion | OPEN, reproduced | ascent.js parcelsOfHolding/shareOfHolding/wholePlanes still assume 9; _out/astra_land_probe.mjs whole_actual_plane reports 8/9 whole=false for five actual core planes |
| Legacy saved parcel inflation | OPEN, preserve pending provenance | Old regions/folds do not distinguish travel, duplicate town grants, or legitimate ownership |
| Remaining v11.29 handoff | OPEN | Reach/March delve entry, house-war regional jobs, visual review, seeded save-coin flake; docs/CLAUDE_BREADCRUMB_v11_29.md and preceding ledger |
| Full playbook/codebase semantic audit | INCOMPLETE | 49 playbooks cataloged, recent histories recovered, focused ownership audit completed; not an exhaustive code review |


## v11.31 continuation — V1131_DEFERRALS

Implemented actual geometry and playable thoroughfare delves, plus the user's arrival timing / spacing / label collision correction. Remaining: dominant regional job on house-war wing figures; reproducible indebted/payday save-coin trace (four simple seeded restores passed; cause unproven); comprehensive semantic context audit beyond the generated catalog. See `CODEX_BREADCRUMB_v11_31.md`. Release evidence lives with the receipt, not this note.

## Update 2026-10-20 (v11.40, Claude — The Days Are Kept)

| # | Item | Status | Evidence |
|---|---|---|---|
| calendar | 90-day seasons, HUD date, Ages, creation myth; seasonTurn() from passDays | BUILT v11.40 | `live/src/calendar.js`, `_out/graft_calendar_v1140.py` |
| pots-season-0 | Pots could not be loosed before the first season turned | FIXED v11.40 | `game.looseWildfireNear`; potskey_harness §2 |
| hearths-unlit | Every hearth lit by a worked piece or spoils went out at the next refreshClientSouls | FIXED v11.40 | `town.hearths` + `spoilsHearths` added in refreshClientSouls; probe 11 -> 10 souls before |
| wear-menu | W offered phials, writs and victuals; a refusal moved the item to the end of the pack | FIXED v11.40 | `_out/graft_v1140_wearmenu.py`; `tools/wearmenu_harness.mjs` |
| ladder-pace | Under 90-day seasons the "seasons served" and "wages settled" accruals come slower in real play | OPEN — NOT MEASURED | ladder_harness now turns the calendar itself (stated limit) |
| screens-flakes | screens 66p5 (cheirosiphon loose / AOE) failed once in a re-run, like the known 66s/66y unseeded rolls | OPEN, INTERMITTENT | `_out/wonder/logs/screens_harness.log` run 2, 2026-10-20 |
| field-figure-size | paintArticulatedSoldiers multiplies by p.scale, which project() never returns: height NaN, nothing drawn | OPEN — for 11.41 | `game.js` paintArticulatedSoldiers; `battlefield.js` project returns {sx, sy, depth} |

## Update 2026-10-20 (v11.44, Astra + Claude — The House Endures) V1144_RELEASE_RECEIPT

| # | Item | Status | Evidence |
|---|---|---|---|
| v11.44 ship | Z5 recipe executed clean | SHIPPED | `_out/release-v11_44.sha256`, battery 120/0 (`_out/battery-v1144`), ASAR OK, probe `11.44.0` |
| factor-reexport-flag | verify_js reads `export { X } from` names as free constants (4 in factor.js) | FIXED v11.50 (`scope_check.EXPORT_FROM`) | `_out/astra-verifier-baseline-v1144.json`; teach `scope_check.free_constants` about re-exports |
| stray-spelling-dirs | Electron launches from the Codex host leave `Microsoft/Spelling/neutral` under a mixed-script root folder | OPEN — renamed to ASCII; cause not measured | `recovered-unnamed-folder-20261020-1919`, `-1925`; Claude-host probe made none |
| heirs-owed | Heirs' own marriages/children, comrade marriages, rival personal heirs, marriage clock vs calendar seasons | OPEN | `docs/ASTRA_BREADCRUMB_v11_44.md` |
| culture-sweep | Ten feudal-culture systems (Bloodwrit … royal matches) | NEXT — 11.45 | `_out/astra-recovered-culture-plan.txt` |

## Update 2026-10-21 (v11.45, Claude — The Customs of the Nine Planes) V1145_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| culture-sweep | Bloodwrit, Arbiter, High Bench, Stations, Old Accord, Quiet War, Warden, Shares in the Ways, guard, royal matches | BUILT v11.45 | `live/src/culture.js`; `tools/culture_harness.mjs` §1-11 |
| unseated-rider | The customs could not see a rider not yet seated on the board (`playerLord` null) | FIXED v11.45 | `game.customsYou`; harness §3, §6 |
| warden-in-law | A royal in-law was never in the warden's pool | FIXED v11.45 | `culture.appointWarden(..., you)`; harness §7 |
| flat-costs | Flat costs were nothing at board scale (bench 1,100-1,400 after 60 seeded turns; Douglas's v11.37 run under 47) | FIXED v11.45 | `culture.scaled`; harness §3, §5 |
| writ-yield | A rider's Bloodwrit had no effect on the ground | BUILT v11.45 | `game.customsWritPrey`, `customsWitnessTaking`; harness §11 |
| writ-ride | A direct act against a writ house's border (not waiting for the season) | OPEN | breadcrumb v11.45 |
| stations-kit | Stations read only the mount; dress and arms are text | OPEN | `culture.STATIONS` |
| scratch-appdata | Probes/shots set appData as well as userData (playbook rule) | BUILT v11.45 | `desktop/main.js` V1145_SCRATCH_APPDATA; shot run left the root unchanged |

## Update 2026-10-21 (v11.46, Claude — The Line Goes On) V1146_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| heirs-families | Heirs' own marriages and children within ten years (owed since 11.44) | BUILT v11.46 | `live/src/family.js`; `tools/family_harness.mjs` §2-3 |
| comrade-road | Working relationships that blossom into marriages | BUILT v11.46 | `FAMILY.comradeFor`, `game.wedComrade`; harness §5 |
| marriage-clock | Marriage/board clock vs calendar seasons | RESOLVED v11.46 (Douglas: family clock) | `FAMILY.FAMILY_YEAR`, `hsOf`; dates in the house's reckoning |
| carried-match | Succession dropped the heir's own marriage | BUILT v11.46 | `FAMILY.carriedMatch`; harness §4 |
| trees-crowded | Both LINEAGE trees squeezed every generation into the plate width | FIXED v11.46 | `family.tidyLayout`, `houseSlots` bands; selfCheck stress test |
| garrison-heirs | The territorial review posted heirs away as 'the newest hands' | FIXED v11.46 | `_out/graft_family_fixes_v1146.py` |
| hunger-heirs | A grain shortfall took heirs from the muster | FIXED v11.46 | `_out/graft_family_hunger_v1146.py` |
| rival-heirs | Rival houses' personal heirs as people | OPEN | breadcrumb v11.46 |
| long-names | The houses' tree cuts long names | OPEN | the HOUSES tab carries them |

## Update 2026-10-21 (v11.47, Claude — The Wrights) V1147_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| wrights | Worker units, the improvement chain, roads, the warded way | BUILT v11.47 | `live/src/wrights.js`; `tools/wrights_harness.mjs` §1-10 |
| rival-improve | Rival towns improve their ground (Civ VII) by the same function | BUILT v11.47 | `game.wrightsSeason`; harness §8 |
| writ-ride | A direct ride under a Bloodwrit | BUILT v11.47 | `greatgame.writField`, `game.rideAgainstWrit`; harness §12 |
| rival-heirs | Rival houses' heirs as people | BUILT v11.47 | `game.heirOfHouse`; LINEAGE HOUSES 'HEIR'; harness §11 |
| long-names | The houses' tree cut long names | IMPROVED v11.47 | Georgia 11px |
| comrade-landless | The comrade road needed land | FIXED v11.47 | `landlessFamilySeason`; harness §13 |
| emperors-x | The Emperors list's X did nothing (playtester, via an accession) | FIXED v11.47 | `tools/closex_harness.mjs` |
| work-square | Order a band to one square by hand | BUILT v11.60 | `o` the rider's square; `g` the pointer's seen square; `tools/wright_point_harness.mjs` |
| pillage | Armies and nests leave improvements whole | BUILT v11.60 | columns already burned (`columnPillages`); a nest band now calls the same `pillage` |

## Update 2026-10-21 (v11.48, Claude — Turnabout) V1148_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| rival-surge | Rival cavaliers surge essence on the Great Field; sharper for the Seat | BUILT v11.48 | `game.rivalSurgeTick`; v1148 harness §6 |
| breaches-back | Portal breaches suppressed by the grown muster (measured) | FIXED v11.48 | `relief.foePerilOf`; §1 |
| delve-breaches | Breaches in the thoroughfare delves | BUILT v11.48 | THOROUGHFARE_BOOST; §1 |
| delve-exits | Physical exits from the delves; connector delves | BUILT v11.48 | `placeDelveExits`, `leaveThoroughfareOut`, `deeperThoroughfare`; §2 |
| plane-chip | The plane chip changed form or vanished on a won town; share ignored towns | FIXED v11.48 | `hereOnTheBar` held, core chip; §3 |
| hall-tips | Hall of Riders tooltips | BUILT v11.48 | §4 |
| aleph-view | Aleph scrollbar, drag rotation, deep zoom; the governor view | BUILT v11.48 | `drawAlephView`, `panorama.rotPoint`; §5 |
| speculum-click | Open the governor view by clicking the Speculum panel | BUILT v11.50 | `game.onPointerDown` (`_speculumRect`); `tools/works_harness.mjs` §9 |

## Update 2026-10-21 (v11.49, Claude — The Stalls) V1149_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| ostler-repeat | A rail could offer the breed the rider or a retainer already rode | FIXED v11.49 | `ostlers.riddenIds`; ostlers harness §2 |
| ostler-stalls | 1-6 beasts a rail, a selection menu, depletion | BUILT v11.49 | `ostlers.js`, `ostlerStalls`, `ostlerSold`, `drawOstlerMenu`; §3-4 |
| stable-save | A road stable's offer was never saved | FIXED v11.49 | SITE_KEEP offer/stalls/chosen; §5 |
| card-stalls | The trainer card could name the stalls | BUILT v11.50 | `drawTrainerOffer`; `tools/works_harness.mjs` §8 |
| provocateurs | Ostlers and merchants who sell hot goods to start wars, out of spite or for pay (V1149_SOON_PROVOCATEURS) | BUILT v11.62 | `provocateurs.js`; the mark stays on the stall, not the catalogue |
| verify-baseline | verify_js exits 1 on a clean tree (inherited unused imports) | FIXED v11.50 | `tools/verify_baseline.json`, `verify_js.py --write-baseline`; only new ones fail |
| rival-forts | Rival houses raise forts on their borders | BUILT v11.51 | `WRIGHTS.rivalFortChoice`, `wrightsSeason`; `tools/siege_harness.mjs` §8 |
| order-cursor | `o` orders the rider's own square; a cursor-picked square | BUILT v11.60 | `orderWrightsAt`; `g` on the March; `tools/wright_point_harness.mjs` |
| siege-battles | RTW1-style siege battles (walls, gates, rams, towers, ladders, artillery) | BUILT v11.51 | `live/src/siege.js`, `openSiege`, `siegeAftermath`; `tools/siege_harness.mjs` (9) |
| river-battles | River battles (bridges, fords) | BUILT v11.52 | `live/src/river.js`, `openRiverBattle`, `riverAftermath`; `tools/river_harness.mjs` (7) |
| battle-locales | 6-12 battlefield formations in 3D, shorelines, per-plane geodetics and exotics | BUILT v11.53 | `live/src/locales.js`, `live/polyasset/locales/locales.ndc`; `tools/locales_harness.mjs` (6) |
| press-grace | CRITICAL (Douglas 2026-10-21): a fresh rider crowned unopposed from the first interregnum card | FIXED v11.51 | `Game.PRESS_GRACE` 500 moves, `movesMade`, `pressGraceLeft`; `tools/press_grace_harness.mjs` (6); cause of the crowning not named: F8 record wanted |
| fort-kinds | Every fort is one of 112 kinds (historic, fantasy, trope) with a CAD plan | BUILT v11.51 | `live/src/fortcraft.js`, `live/polyasset/fortifications/`, `tools/gen_fortplans.mjs` |
| dxf-robust | polyasset's DXF reader dropped ARC, bulges, LWPOLYLINE, INSERT, layers | FIXED polyasset 1.27.0 | `_out/graft_dxf_127_v1151.py`; tool tests 25/25; snapshot sealed |
| wall-follows-plan | The 3D siege wall is a straight curtain; lay it from the DXF plan's layers | PLANNED v11.54 | breadcrumb v11.51 |
| engine-sprites | Siege engines are CP437 marks; draw them as sprite ranks | BUILT v11.54 | `paintEngines`; `tools/units_harness.mjs` §6 |
| engine-orders | A click should send the ram, the tower, the ladders | BUILT v11.61 | `V1161_ENGINE_ORDERS`; a pointed move is kept; a ram bites only the gate; `tools/field_orders_harness.mjs` |
| exotic-rivers | The planes' laws on water (ice, slag, conviction, arcana, tide, schedule, Form R-2) | BUILT v11.52 | `river.waterLaws`; `river.selfCheck`; `tools/river_harness.mjs` §5 |
| exotic-locales | The planes' laws on ground (slopes, leaps, cliff faces, two clocks, shifting hills, the dry shore, the roof) | BUILT v11.53 | `locales.groundLaws`, `locales.tick` |
| great-game-analysis | Deep systems analysis of the Great Game, the menus, the HUD and playfield oddities | PLANNED v11.55 | ROADMAP v11.51 track |  V1151_ROADMAP
| melee-size-blind | The Great Field's melee charges each side by its own men0 per pairing; numbers do not tell | OPEN, measured v11.52 | breadcrumb v11.52; decide and measure in v11.55 |
| river-from-ground | The river's course is laid across the middle; follow the March's real water | BUILT v11.61 | `courseFromGround`; `openRiverBattle` passes `fromGround`; dry ground keeps the middle |
| crossing-orders | A click should send a company to a crossing | BUILT v11.61 | `aimCrossing`; an order aimed at a crossing is kept; `tools/field_orders_harness.mjs` |
| escheat-pump | The Surveyor's re-filing printed +2 power per parcel to the taker, nothing from the loser; one house ran to ~1,950 | FIXED v11.53 | `V1153_ESCHEAT_ZERO_SUM`; measured 1,937 -> 320 vs median 31 |
| seeded-pick-hash | FNV-1a without a final mix clustered every seeded weighted pick at ~0.55 | FIXED v11.53 | `locales.hashStr`, `fortcraft.hashStr` |
| field-spellcraft | Company casters: no sound on the live field, one fireball for every shape, the ten traditions never reach the field, every card says 'battle magi' | PART v11.54 (sound, shapes); traditions OPEN | `V1154_UNITS`; wings carry no school yet |
| units-look-alike | House wings have no job words; foot and levy both draw as sword-and-heater; figures too small to tell | BUILT v11.54 | silhouettes, the glyph on the staff; `tools/units_harness.mjs` §5 §6 |
| class-icons | FF1-3-style class icons per archetype, wing and tradition in the 2D panes (one SLD ledger) | BUILT v11.54 | `live/src/classicons.js`, `live/polyasset/classicons/`; `tools/units_harness.mjs` §1 §2 |
| surcoat-arms | Figures wear tinctures, never the charge; `livery.charge` unused; cloth should stretch and ripple | BUILT v11.54 | `V1154_SURCOAT`; `tools/units_harness.mjs` §3 §4 |
| music-hosting | 70 tracks at the 500 MB cap: host the wider catalogue (R2 / Internet Archive). The played bed is local twins | PART v11.66 | local ogg for itch, opus for the exe, masters kept (V1166_PLAYED_AUDIO). Hosting the wider catalogue stays SOON |  V1166_LEDGER
| player-power-drift | The board paid the player's lord each tick while the HUD stood still; `playerPower` took the MAX; an idle rider reached a 94% unopposed press | FIXED v11.54 | `V1154_PLAYER_SYNC`; measured 8 = 8, 0% after 200 idle ticks |
| cadet-name-stack | A fissioned house's name stacked ', the cadet branch' every generation | FIXED v11.54 | `greatgame.cadetName` |
| field-shape-bistable | At equal men the field's shape decided (few large wings lost 0/32 to many small); weights and a wrap tried and withdrawn | FIXED v11.56 | `V1156_FRONTAGE_ADOPTED` (frontage, lines as wide as their men, depth, the rout by share and edge); `_out/probe_frontage_v1156.mjs` 8-26 of 32 on every shape, losses even |
| traditions-on-field | The ten retinue traditions deciding a company's working and naming its card | BUILT v11.56 | `live/src/fieldschools.js`; `V1156_FIELD_SCHOOLS`; `tools/field_schools_harness.mjs` |
| board-income-scale | GreatGame.step paid a season's ground income every tick (+1,500 to nine parcels in 200 ticks), hoard +3 and keep +1 a tick; six deals in ten ran away ×24–×141 | FIXED v11.55 | `V1155_BOARD_SCALE` (`GreatGame.accrue`, `TICKS_A_SEASON = 30` measured from a real save); `_out/probe_pump_v1155.mjs` ten seeds ×2.3–×4.5 after |
| household-clamp | rivalsWork's household sustain clamped a house to first power + 4 — only houses hashing a 'power' school (four in five), which could then never grow; the rest ran away | FIXED v11.55 | `V1155_BOARD_SCALE` (the clamp bounds its own sustain only); `_out/probe_pump_sources_v1155.mjs`, `_out/probe_pump_fix_v1155.mjs` |
| emperor-hall | finishRun returned an Emperor to the Seat's screen before qualifiesRank; the reign tally said 0 seasons and '0 claims' for a 22-day reign nobody pressed | FIXED v11.55 | `V1155_HALL_EMPEROR`; flight recorder v11.54-1792617114167 |
| exotics | New resources hidden until something shows them; seams; the Forge's exotic work; +SIGHT gear | BUILT v11.55 | `live/src/exotics.js`; `V1155_EXOTICS`, `V1155_SEAMS`, `V1155_SIGHT` |
| honours-since-1085 | Career honours stopped at v10.85's 24; the deeds since had none; no roll on the splash | BUILT v11.55 | `V1155_HONOURS` (54); THE DEEDS under MOUNT MASTERY; `steam/achievements` 108 files |
| bestiary-on-field | A monster host drew as a thousand infantry under an Ω; kin and plane enemies as men | BUILT v11.55 | `live/src/bestiary.js`; `V1155_BESTIARY` |
| harness-two-seed-checks | A two-seed bound on a board property can pass on two quiet deals (locales §6 did, 11.53–11.54) | NOTED v11.55 | §6 now four seeds, two of them the deals that ran away; probes over ten seeds in `_out/` |  V1155_ROADMAP
| city-wall-progression | A town's walls as a built progression, each stage a fortcraft kind with its DXF plan, for the rider's towns and rivals' | BUILT (first) v11.58 | `live/src/townwalls.js`; `V1158_TOWNWALLS`; `tools/town_walls_harness.mjs` §1-2 |
| town-sieges | Sieges of walled towns over their own walls; a capital as several circuits | BUILT (first) v11.58 | `V1158_TOWNWALLS` (besiegeTown, townSiegeAftermath, the pending circuit); `tools/town_walls_harness.mjs` §3-5 |
| walls-from-plan | The siege's curtain stood at one depth whatever the place | BUILT v11.56 | `V1156_DXF_WALLS` (fortcraft.frontTrace, siege.wallAt); the shipped DXF and the recipe agree on 112 plans; `tools/dxf_walls_harness.mjs` |
| ward-listing-unseen | The ward's Malbolge listing and the stanchion's passage were set at the portal and never painted (the March never drew them), every build since 2.35 | FIXED v11.56 | `V1156_WARD_LISTING`; `tools/ward_listing_harness.mjs`; probes against 3.30, 5.52, 9.50, 11.30 |
| season-count-unsaved | `_season` was never saved; every reload restarted the seasonal rules' count at 0 | FIXED v11.56 | `V1156_SEASON_SAVE` (an older save counts from its calendar); `tools/season_save_harness.mjs` |
| card-row-seam | Each unit card's click box shared a pixel with the next | FIXED v11.56 | `V1156_CARD_ROWS`; `tools/field_hud_probe.mjs` clean at four sizes |
| cast-wash | A company's mirrored cast washed the whole field in its colour every few seconds | FIXED v11.56 | `V1156_CAST_WASH` |
| frontage-pace | Lopsided battles run longer under frontage (2x hosts ~40 s, were ~28 s); equal fields unchanged | NOTED v11.56 | `_out/probe_frontage_v1156.mjs`; a pace knob was not added (unproven) |  V1156_ROADMAP
| walls-painted | The traced siege wall was drawn as CP437 blocks behind painted engines | BUILT v11.57 | `live/src/wallpaint.js` (21 materials); `live/polyasset/walls/wallmaterials.png`; `V1157_WALLPAINT` |
| deeds-erased | Since V1154_PLAYER_SYNC the board's player lord is read from the roll each tick; the deed sites credited only the board, so the rider's deeds vanished within a tick | FIXED v11.57 | `V1157_DEED_CREDIT` (boardDeed); `tools/rider_pace_harness.mjs` |
| deed-table-scale | With deeds counted, a hard plane a season reaches 238 by season 10 against a top house of 78; the deed values date from the inflated board | NOTED v11.57 (Douglas's call) | `_out/probe_rider_pace_v1157.mjs`, `tools/rider_pace_harness.mjs` §3 |
| coronation-both-sides | The cutscene drew the same houses in both rows (12 of 12 coronations), names cut to ~9 characters | FIXED v11.57 | `V1157_CORONATION_SIDES` / `_RING` / `_STEADY`: both rows kept, ranked and sized by stake on a 2.5D ring, hover to open; `tools/coronation_sides_harness.mjs` |
| menus-reach | Reachability per state and stacked panes (analysis §3) | PART v11.57 | `tools/menu_reach_probe.mjs`: 7 keys open panes on a plane and the March, Escape closes all, no stacks; panes needing a town, a party or a ledger not yet reached |
| battle-minimap | A minimap inside the Total War battles: enemy red, the player blue, click to slew, drag to turn | BUILT v11.58 | `live/src/fieldminimap.js`; `V1158_FIELD_MINIMAP`; `tools/field_minimap_harness.mjs` |  V1157_ROADMAP
| town-walls-next | Town walls on the town's own pages and the city screen; the Steam honours for walls and circuits; rival hosts besieging an empty walled town of yours (now resolved by the guard, walls counted); circuits drawn in the plan inset | BUILT v11.59 | `V1159_TOWN_PAGES`, `V1159_EMPTY_TOWN`, `V1159_CIRCUIT_INSET`; `tools/town_walls_harness.mjs` §6 |
| unopposed-shields | An unopposed accession painted every house against the emperor and none with him | FIXED v11.59 | `V1159_UNOPPOSED_SHIELDS`; the Bruce split (large on one side, small on the other) is unchanged; `tools/coronation_sides_harness.mjs` §5 |
| red-fort-flavor | The walls of the red peoples, named from the catalogue they already fit. Not a rewrite of the peoples | BUILT v11.59 | `V1159_RED_FORTS` (`nests.fortOf`); hill-clans and reavers the castrum, deep the cite; gnolls, kobolds, boggarts timber and earth; a band has no fort |
| nest-figures | 3D individual soldier forms for the nonhuman nest peoples in a Total War battle | SOON | V1159_SOON_NEST_FIGURES. Human red stays on the human forms |  V1159_ROADMAP

## Update 2026-10-21 (v11.60, Grok — Point the wrights) V1160_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| wright-point | Point a wright band at a chosen seen square | BUILT v11.60 | `g` on the March; `orderWrightsAt`; `o` remains the rider's square; `tools/wright_point_harness.mjs` |
| nest-pillage | A nest band burns another house's works | BUILT v11.60 | `nestBandTorch` calls `torchWorks` / `WRIGHTS.pillage` at `PILLAGE_ODDS`; a ward holds; a house does not burn its own |

## Update 2026-10-21 (v11.61, Grok — Point the engines) V1161_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| engine-point | A pointed move on a ram, tower or ladder is kept, and the stretch is the one pointed at | BUILT v11.61 | `V1161_ENGINE_ORDERS`; a ram off the gate does not bite it |
| river-course | The river follows the ground's water, and a crossing order is not deleted | BUILT v11.61 | `V1161_RIVER_COURSE`; `fromGround` on `openRiverBattle` |

## Update 2026-10-21 (v11.62, Grok — A hot sale) V1162_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| provocateur-sale | A stall or a shelf can carry a real house's beast or item | BUILT v11.62 | `provocateurs.js`; `seenWith` for both sides; `tools/provocateur_harness.mjs` |
| field-picture | Engines, river and locale painted once; nest peoples have canvas bodies | BUILT v11.62 | `V1162_FIELD_PICTURE`; human red stays a human figure; 3D nest soldiers stay SOON |

## Update 2026-10-21 (v11.63, Grok — A siege you can answer) V1163_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| nest-siege | A walled nest opens the field unless the fight is past 9 to 1 | BUILT v11.63 | `openNestSiege`; `CARAVANS.lopsided`; taken calls `stormNest` with the sack, no second clash |
| town-plea | A town begs. Y beams you in. N leaves the guard | BUILT v11.63 | `offerTownPlea`; `answerTownPlea`; a plea host does not catch the horse |
| portal | A low ring, up for most towns | BUILT v11.63 | `portals.js` HAVE 0.85; a nest-town is young for 3 days; a slight breaks the ring; six spoken fizzles |
| outside | Rarely the army is a little outside its own gate | BUILT v11.63 | `SIEGE.arrayOutside`; friendly engines, peak 12 |
| dark-exit | The Unmaking pulls the rider off, and the aftermath follows the field | BUILT v11.63 | `darkPress`; `leaveResolve`; split sky; the rider is set down clear |

## Update 2026-10-21 (v11.64, Grok — The stair says where it goes) V1164_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| plane-ahead | The March banner names the plane under the section, which is the plane Ω opens | BUILT v11.64 | `planeOf`; `planeAhead`; the stair and the line read that one id |

## Update 2026-10-22 (v11.65, Grok — The countryside turns out) V1165_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| open-levy | An open field calls the same levy a siege called, scaled by the ground | BUILT v11.65 | `dressOpenLevies`; `levyTurnedOut`; a fort does not add a second levy |
| pivotal | The great day calls many on both sides | BUILT v11.65 | `PIVOTAL_MEN`; `LEVY_PIVOTAL` |
| bling | A slightly better levy shows one brass nail | BUILT v11.65 | `levyGear`; `levyMark`; not saved on the house |

## Update 2026-10-22 (v11.66, Grok — The played bed is a twin) V1167_LEDGER (written by Claude; 11.66 had no section)

| # | Item | Status | Evidence |
|---|---|---|---|
| played-bed | Vorbis ogg in the itch zips, 96 kbps opus in the exe, masters kept, one resolver | BUILT v11.66 | `audio.js` V1166_PLAYED_AUDIO; `polyitch-audio.json`; `_out/verify_asar_v1166.py` |
| opus-canonical | `-opus` lives in `D:\polyitch` (the decoupled product copy); the canonical `D:\DPS Polyglot UE5 Tool\polyitch` (0.1.27) lacks it | OPEN — Douglas's call | `D:\polyitch\DECOUPLING.md`; audit §4.2 |
| soundtest-template | The sound test's twin fallback is a hand graft in a generated file; a regen wipes it and the exe has no ornament wavs | OPEN | POLYASSET field note "A generated file cannot hold a local fix"; audit §4.3 |
| thoroughfare-audio | Thoroughfare ambience wavs and other polyasset wav twins not encoded ("for all audio") | OPEN | audit §4.4 |

## Update 2026-10-22 (v11.67, Claude — The Audit, Measured) V1167_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| heard-shields | A won hearing drew nobody beside the emperor; "0% unopposed" read as "0% oppose"; a no-pretender hearing painted the coalition as support | FIXED v11.67 | V1167_HEARD_SHIELDS; `tools/v1167_harness.mjs` §1; `_out/claude-v1167/probe_levy_shields_v1167.mjs` |
| plea-lapse | A plea outlived its host, the road and the run, and could open a siege against a host already gone | FIXED v11.67 | V1167_PLEA_LAPSE; harness §2 §5; `_out/claude-v1167/probe_plea_v1167.mjs` |
| set-down | The ring set the rider on a mountain or off the March | FIXED v11.67 | V1167_SET_DOWN; harness §3 |
| ring-arrival | The army's coming through the ring was one log line | BUILT v11.67 | V1167_RING_ARRIVAL; harness §2; `_out/shots-v1167b/00` |
| split-sky | The dark exit's split sky drew only on moving skies | FIXED v11.67 | V1167B_EYES `paintSplitSky`; harness §6; shot `01` |
| levy-tiers | No house reached 11.65's leather (steps at power 64/484) | FIXED v11.67 | V1167_LEVY_TIERS (30/60); harness §4 |
| circuit-inset | The circuit names printed over the plan's caption | FIXED v11.67 | V1167B_EYES; shot `01` |
| nest-siege-scale | A nest's siege fields the rider's house (8,538) against a stand-in house army (1,743) for a kraal of 80 men | OPEN — Douglas's call | audit §4.1; shot `02` |
| shots-1159-1166 | No shots were taken for 11.59–11.66 | DONE v11.67 | `_out/shots-v1167`, `_out/shots-v1167b` |
| plea-harness | 11.63/11.64 had no game-level harness (the plea harness ran a self-check; the stair probe was deleted) | DONE v11.67 | `tools/v1167_harness.mjs` |

## Update 2026-10-22 (v11.68, Claude — The Lie of the Land) V1168_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| sites | Thirteen kinds of defended ground, read off the March and laid on the field | BUILT v11.68 | `live/src/sites.js`; `tools/v1168_harness.mjs` §1 |
| wall-ends | The wall closes only the open front; past its ends the ground is the wall, slow to cross | BUILT v11.68 | V1168_LIE_OF_THE_LAND; harness §2 (26 of 48 paces; rock 1.20 against 2.29 paces a second) |
| nest-sense | Nests choose defensible ground | BUILT v11.68 | `raiseNest`; harness §3 (83% against 36%) |
| town-ground | The March shaped round 85% of its towns, nothing cut off; saved Marches unchanged | BUILT v11.68 | overworld.js; harness §4 (83% of 24) |
| go-round | The field's general sends one company round an open end | BUILT v11.68 | V1168_GO_ROUND; harness §2b |
| rear-weight | A rear or flank shock of 0.12 / 0.05 a second whatever the striker's size (45 men broke 1,455) | FIXED v11.68 | V1168_REAR_WEIGHT; `_out/claude-v1168/probe_siege5.mjs` |
| melee-size-blind | Melee that ignores the size of the fight | PART v11.68 | morale half weighed; the loss rate reads the smaller front; `combatTarget` is still the last pairing |
| order-span | A move order lapsed at six seconds, arrived or not | FIXED v11.68 | V1168_ORDER_SPAN |
| rock-paint | Site rock drew as a dark flat bank | FIXED v11.68 | V1168_ROCK_PAINT; `_out/shots-v1168b/00` |
| defenders-answer | A garrison does not turn to meet a wing come round; a held company never wheels to a rear blow | OPEN | breadcrumb v11.68, Next |
| mire-read | The mere's mud ink is faint at the default camera; a drop has no glyph of its own | OPEN | `_out/shots-v1168b/04` |
| hunt-route | Reprisal, bandit and rival-army hunts stepped greedily and stalled behind high ground | FIXED v11.68 | V1168_HUNT_ROUTE / V1168_HUNT_COMMIT; caravans_harness §4 (9 steps); `_out/claude-v1168/make_probe_cn.py`. V1168_BATTERY |
| booty-fixture | nests_harness §3 assumed every booty roll holds gear a foot soldier can wear | FIXED v11.68 | the harness rebuilds the keyed booty and checks `canUse` |
| nest-bands-route | A nest's bands still step greedily toward a town (game.js, the band walk) | OPEN — not measured | the same stall is possible behind a town's arc; nests_harness §2 passes |

## Update 2026-10-22 (v11.69, Claude — The Garrison Answers) V1169_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| melee-size-blind | A company's foe was the last pairing; only it shook morale | FIXED v11.69 | V1169_HEAVIEST; `tools/v1169_harness.mjs` §1 §2 |
| defenders-answer | A garrison never met a wing come round; a held company never wheeled | FIXED v11.69 | V1169_ANSWER (§4), V1169_WHEEL (§3) |
| mire-read | The mere's mud faint; a drop had no glyph | FIXED v11.69 | V1169_SITE_READ; §6; `_out/shots-v1169/01`, `04` |
| nest-bands-route | Nest bands, wright bands and warp hosts walked greedily (79 of 492 walks to a town stalled) | FIXED v11.69 | V1169_WALK_ROUTE; §5 |
| train-fallback | A train with no route at all still steps greedily | KEPT | with no road the routed step has nothing to offer |

## Update 2026-10-22 (v11.70, Claude — Reversals of Fortune) V1170_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| emperor-demotion | An Emperor demoted after a bad battle, or kicked lower by a council | BUILT v11.70 | `downfall.js` councilVerdict; V1170_DOWNFALL; `tools/v1170_harness.mjs` §2 §3 |
| great-rising | Uncommon Pugachev-type risings that can kick any house lower | BUILT v11.70 | `downfall.js` RISING; harness §4 §5 |
| all-factions | The reversals for every house, not only the rider's | BUILT v11.70 | impartial module; rival Emperors meet the council (§3); risings fell 12 of 20 times on rival houses (§5) |
| z-siege | Z on a siege weighed men alone | FIXED v11.70 | V1170_SIEGE_RESOLVE; §6 |
| rising-host | The rising's host on the March, a band to ride against | OPEN | breadcrumb v11.70, Next |
| downfall-bulletin | A bulletin (not only the log) when a rising or a council touches the rider | OPEN | breadcrumb v11.70, Next |
| assault-carry | Fought out, an assault at ~1.4:1 on a stage-3 fort carried 1 time in 8 within 300 s | OPEN — Douglas's call | harness §6; the siege clock or the engines' pace |

## Update 2026-10-22 (v11.71, Claude — The Burning Script) V1171_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| malbolge-six | Six new jobs for Malbolge, rooted in the stanchions, sharply different | BUILT v11.71 | `live/src/burning.js`; `tools/v1171_harness.mjs` §2–§7 |
| malbolge-6x | Malbolge lines six times v11.70's | DONE v11.71 | 25,620 lines, 6.25x (harness §8; ROADMAP linecount) |
| burnt-measure | Burnt programs print almost nothing; legibility was a constant | FIXED v11.71 | soundness (V1171_SOUNDNESS); `_out/claude-v1171/probe_burn2.mjs` |
| augury-picture | The augury and the papers are read in the log and the stall row, with no picture of their own | OPEN | breadcrumb v11.71 |

## Update 2026-10-22 (v11.72, Claude — The Hosts Ride) V1172_ROADMAP

Douglas answered the open calls on 2026-10-22: docs/DOUGLAS_DECISIONS_2026-10-22.md.

| # | Item | Status | Evidence |
|---|---|---|---|
| army-size | §4's three numbers | DECIDED 2026-10-22 | 900 x √power; the unit table accepted; nest men by the dice (11.73) |
| armies | Bandits, house hosts, warp hosts, friends at their real size | BUILT v11.72 | `live/src/hosts.js`; `tools/v1172_harness.mjs` §2–§5 |
| map-field | A map army of 200+ men is a Total War field | BUILT v11.72 | `openHostField`; §3 §4 |
| early-crown | An early Emperor meets the houses that did not back him | BUILT v11.72 | `scheduleCoalition`; §6 |
| coalition-size | All houses unreconciled make a great host of 56,465 | OPEN — Douglas's dial | `HOSTS.COALITION_SHARE`; breadcrumb v11.72 |
| nest-siege-scale | The nest's own men; the rider brings what he has with him | DECIDED — 11.73 | the decisions file |
| assault-carry | Siege clock 600 s | DECIDED — 11.73 | the decisions file |
| deed-table | Rescale to today's board | DECIDED — 11.73 | the decisions file |
| player-sex | The rider can be a woman, chosen at the start | DECIDED — 11.74 | the decisions file |
| opus-canonical / soundtest-template / thoroughfare-audio | Merge D:\polyitch's opus/ogg into the canonical tool; then archive and delete it | DECIDED — alongside | the decisions file |

## Update 2026-10-22 (v11.73, Claude — The Nest's Own Men) V1173_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| nest-men | 1d3 of 5 / 8 / 15 men a point; 1 in 50 at 40 + 3d8 | BUILT v11.73 | V1173_NEST_DICE; `tools/v1173_harness.mjs` §1 |
| nest-siege-scale | The nest's own men against the rider's company | BUILT v11.73 | V1173_NEST_SIEGE; §2 |
| assault-carry | Siege clock 600 s | BUILT v11.73 | V1173_SIEGE_CLOCK; §3 |
| deed-table | Rescaled x0.4 to today's board (238 -> ~98 by season 10) | BUILT v11.73 | V1173_DEED_SCALE; `_out/claude-v1173/probe_pace_v1173.mjs`; §4 |
| early-nests | A fresh rider brings only his column to a nest | NOTED — Douglas's dial | breadcrumb v11.73 |

## Update 2026-10-22 (v11.74, Claude — Her Majesty) V1174_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| player-sex | The rider can be a woman, chosen at the start; chance itself a toggle | BUILT v11.05, read first | `ridersex.js` cycleMode; `tools/v1174_harness.mjs` §1 |
| her-majesty | Seven lines still said Emperor / him for a woman on the Seat | FIXED v11.74 | V1174_HER_MAJESTY; `game.riderRuler`, `riderObj`; §2 §3 |
| rising-host | The rising's host on the March, a band to ride against | OPEN — next | breadcrumb v11.70 |
| downfall-bulletin | A bulletin when a rising or a council touches the rider | OPEN — next | breadcrumb v11.70 |
| polyitch-merge | Merge D:/polyitch's opus/ogg into the canonical tool; archive and delete on its own line | OPEN — alongside | the decisions file |

## Update 2026-10-22 (v11.75, Claude, Fable 5.1 — The Lie of the Whole Plane) V1175_ROADMAP

| # | Item | Status | Evidence |
|---|---|---|---|
| geodesy | A compact per-plane height map, persisting in the save, peculiar to each plane | BUILT v11.75 | `live/src/geodesy.js`; `tools/v1175_harness.mjs` §1–§3 |
| drastic-relief | Hills and mountains on the field from the geodesy, steeper by the plane | BUILT v11.75 | `battleground.geodesyGround`; V1175_GEODESY in battlefield.js; §4 |
| fluids | Water, magma and the exotic fluids below the plane's sea, animated | BUILT v11.75 | `GEODESY.FLUIDS`, `fluidCell`; §4 |
| fumes | Poisonous and other fumes as coloured plumes | BUILT v11.75 (picture) | `live/src/fumes.js`; `fumesAt` unread by the fight: OPEN |
| steadings | Noncombatant structures on the field, Eurasian and the planes' own | BUILT v11.75 | `live/src/steadings.js` (43); §4 |
| host-siege-men | A host at the rider's walls fought with three fifths of its house | FIXED v11.75 | V1175_HOST_SIEGE_MEN, V1175_HOST_RELIEF, V1175_HOST_EVERY_WING; §5 |
| orange-walls | Outlaws at the rider's walled town or fort met the open, or the river | FIXED v11.75 | V1175_ORANGE_WALLS; §5 |
| rising-host | The rising's host on the March, a band to ride against | BUILT v11.75 | V1175_RISING_HOST; §6 |
| downfall-bulletin | A bulletin when a rising or a council touches the rider | BUILT v11.75 | V1175_BULLETIN; §6 |
| plea-dark-reach | The town's plea with the Unmaking at its lip never seen by Douglas | REACHABLE v11.75 | F7 (V1175_PLEA_DEBUG); Teleport to Friendly in trouble; §7 §8 |
| writs | Writs of Phase Door, Teleport, Word of Recall, Phase Plane (x4 chain); Teleport to Friendly / Enemy | BUILT v11.75 | `live/src/writs.js`; victuals, market, `game.phaseRider`; §8 |
| fixtures-terrain | economy §6, siege §3, nests §5 leaned on the old blob terrain | FIXED v11.75 | V1175_FIXTURE in the three harnesses |
| overland-relief | The overland map draws the geodesy only through its tiles; no shading of the relief | OPEN | breadcrumb v11.75 |
| polyitch-merge / brag runs | Merge D:/polyitch; polyasset / polyitch brag runs | OPEN — next | Douglas, 2026-10-22 |

## Update 2026-11-09 (v11.84, Claude, Fable 5.2 — Read, and never written) V1184_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| hall-heal | The hall's care and songs took the coin and mended nothing (`player.maxHp`) | FIXED v11.84 | V1184_READ_NEVER_WRITTEN; `tools/v1184_harness.mjs` §1 |
| ninefold-depth | The Ninefold Answer was cast at depth 1 on every plane | FIXED v11.84 — the +2 a plane is Douglas's dial | §2 |
| recruit-biome | Officers recruited with a null biome; `BIOME_MARKET` priced nothing | FIXED v11.84 | `reachBiomeHere`; §3 |
| reveal-draught | The `reveal` victual called `g.revealRadius`, which did not exist | FIXED v11.84 | `Game.revealRadius`; §4 |
| gifts-gifted | Gifts counted as `gifts`, read as `gifted` | FIXED v11.84, capped at five | motive.js, parley.js; §5 |
| honours-reach-steam | An honour earned with Steam down never reached Steam; a failed pad nulled the client | FIXED v11.84 | V1184_HONOURS_REACH_STEAM; §6 |
| valve-check | `tools/valve_check.py` demanded VERSION 7.50 and failed on every version since | FIXED v11.84, in the battery through §7 | V1184_VALVE_CHECK |
| steam-overlay | Electron needs `in-process-gpu` for the overlay; never run under the client | OPEN — Douglas tries `--steam-overlay` | V1184_STEAM_OVERLAY, opt-in |
| steam-appid-txt | `steam_appid.txt` rides in the depot | OPEN — Douglas's call | breadcrumb v11.84 |
| read-never-written | `edgePiece` on a band, `gearsUpgraded`, `boundaryRun`, `giftsFromYou`, `ratted`, `peerWeight`, `lastMountId` and others | OPEN — each needs a decision | breadcrumb v11.84, the table |
| written-never-read | 8,396 names written and never read, not triaged | OPEN — next | `_out/claude-v1184/prop_audit.json` `writeNever` |

## Update 2026-11-10 (v11.92, Wonder — Made an Example) V1192_LEDGER

<!-- V1192_MADE_AN_EXAMPLE -->
| # | Item | Status | Evidence |
|---|---|---|---|
| seat-press-always-wins | Douglas: "we still kind of critically wrongly win every Imperial seat-press" | DIAGNOSED: not a resolver bug - deterministic weighing, previewed to the point (board-only histories lose 15/15); fixed at the hearing, not the scales | swing + incumbency below |
| argument-swing | a close press was knowable to the point before committing | BUILT v11.92: `argumentSwing` +/-10 hash roll inside `pressClaim` only; plates keep printing the honest weighing | interregnum selfCheck; harness 2b |
| incumbency | a seated Emperor weighed no more than an arrival | BUILT v11.92: +12 both ways in `assizeVote` | harness 2e |
| press-backfire | a failed press cost score and patience only | BUILT v11.92: margin-scaled chance; parcels escheated via `loseGroundToFortune`, electors burned, arms abated past two; symmetric on AI pretenders | `applyPressBackfire`; harness 2c-2d, 4b-4d |
| crown-jealousy | escalation after crowning was one host + slow tide, nothing between | BUILT v11.92: `reign.heat` (hosts size, pretender weight/bide, coalition re-arm; cools 6/season) | harness 2f-2g |
| nest-figures (V1159) | nonhuman soldiers on the human mesh | BUILT v11.92: species threaded nest siege -> field; five silhouette classes on both paint paths; humans unchanged | `live/src/nestfigures.js`; harness 5a-5e |
| six-sounds | clash-volley, banner-wave, planar-rumble, palisade-creak, sconce-flare, error defined, never played (audit-proven the complete set) | WIRED v11.92 to their moments | seam census in harness 3 |
| describe-dead | `describeFolk`/`describeEffects` imported, called nowhere | WIRED v11.92 (folk detail; market + ground victuals) | harness 3/3b |
| undrawn-art | `item-`x32, `throne-`x6, `pennon-`x5 generated, never drawn | DRAWN v11.92 (pack icons, throne backdrop, march pennon image) | harness 3e; by eye |
| jest-veins | 5 veins over 1,162 beasts, surfaced nowhere | NAMED v11.92 on examination; a codex page remains open | harness 3c |
| species-fort | 7 of 18 peoples unmapped to fort kinds | MAPPED v11.92 (same tier-1 kinds) | harness 3d |
| wonders-map | wonders simulated, invisible on any sheet | LISTED v11.92 on the house sheet; a March glyph remains open (wonders sit at towns already glyph-drawn) | |
| register-250 | permille printed as percent at the one consumer | FIXED v11.92 caller-side `/10` (twins agree on permille) | |
| register-brackets | `]]S then TALLY` read as stray brackets | ACQUITTED: literal wipe keys (handler requires them); left alone | text-fit forensics |
| title-captions | menagerie captions cross the blurb by 2px | FIXED v11.92 (band reserves the blurb: 26 -> 40) | by eye |
| company-spill | rows uncapped past a capped panel; tally over "and N more"; header lines 2px apart | FIXED v11.92: clip + row cap + fold count + staggered baselines | by eye |
| party-pane-cards | six-row pane paints over first spell cards | FIXED v11.92: auto-scrunch against `barTop`, rect in lockstep | by eye |
| log-hint | shift+wheel hint over the last log line | FIXED v11.92 (under its track) | |
| splash-footers | header/last-row vs footer across splash pages | STILL OPEN - needs the clip-aware recorder first (unchanged) | |
| far-ring-thin | 5 bespoke far foes; recycled pools; no far music bias | OPEN - authoring, not wiring (scout rank 5) | |
| far-lith | FAR_LITH adds 5 lithologies vs the frozen sixteen | FLAGGED for Douglas; untouched (unchanged) | |
| gen-art-count | `GEN_ART_COUNT` 2526 vs 2,536 entries | OPEN footnote - regenerate via `live/tools/gen_rider_art.py`, never hand-edit | |
| trailer-puppeteer-husk | trailer-temp puppeteer-core is an empty skeleton | OPEN - reinstall in its own package.json folder before any trailer run | |
| whole-men (Claude, close-out) | battle result dialogue printed fractional casualties (`165.88099999999997`); four outcome sites wrote raw `men0 - men` | FIXED v11.92: one count `battlefield.fieldCount`, read by tick, autoresolve, siege, river, the Ledger's booking and the dialogue | `tools/wholemen_harness.mjs` 1a-3 |
| whole-margin (Claude, close-out) | the Assize said "heavier by 3.719999999999999" and charged fractional standing after a fractional coalition bite; said Emperor to an Empress | FIXED v11.92: said and charged whole, decision still on the raw margin; claim carries `ruler` | `tools/wholemen_harness.mjs` 4a-4f; `_out/press_probe2_v1192.mjs` |
| nest-stills | Wonder's two nest-siege stills showed bare turf | RETAKEN v11.92 with the eye on the species' centroid; gnoll horns and manes seen | `_out/shots-nest1192-take2/` |
| field-hint-collision | on the Great Field the "Acting Tactician ... essence targeting" line is drawn across the mouse-hint line above the key rows (seen in every v11.92 field still) | OPEN - text fit; next version | `_out/shots-nest1192-take2/00-*.png` |
| press-seated-other-unseen | 128 staged live presses never reached the branch that crowns ANOTHER house from under the rider (`out.seat`); the pure sweep reaches it | OPEN - stage a hearable heavier rival and drive it live | `_out/press_probe2_v1192.mjs` tally `seatedOther: 0` |

## Update 2026-11-10 (v11.91, Wonder — The Rest, Kept) V1191_LEDGER

<!-- V1191_THE_REST_KEPT -->
| # | Item | Status | Evidence |
|---|---|---|---|
| v1190-unshipped | 11.90 grafted, battery/ship never ran (usage limit after docs) | CLOSED v11.91 sitting: battery 171/0, played, `ship.sh 11.90`, receipt `4eea590e`/`a7121050` | `_out/release-v11_90.sha256` |
| burning-collision | inplay fire at `g.burning` destroyed game.js v11.71 augury (`readAugury` crash) | FIXED: `g._ipFire` + selfCheck sentinel | `_out/graft_batteryfix_v1190.py`; v1171 harness |
| proof-shield-fixture | proof cases 1-2 counted hp through a now-soaking descent shield | FIXTURE: shield isolated like the ward; assertions untouched (probe 15->7 soaked, 0 hp; cleared, 8) | `tools/proof_harness.mjs` |
| requisition | Free provisions or a quiver at a chapter town's gate | KEPT v11.91 (quiver of 12, once a gate, stamped on site) | `INPLAY.requisition`; harness selfCheck |
| bestiary-recall | Examine reveals threshold, range, vulnerabilities | KEPT v11.91 (reach + blow + answering arcana; no defence field exists to print) | look.js foe seam; harness 8a |
| arms-follower | +1 to a follower's attack under arms | KEPT v11.91 (press band, a point a man) | `INPLAY.armsColumn`; harness 6a |
| moongate-gallop | "unhindered gallop" beside the immunity | KEPT v11.91 (`gallopHeld` at both strides) | harness 4a/4b |
| relief-steppe | +2 vision / +1 archery on open ground | KEPT in part: sight yes; no archery range exists to lengthen | harness 7a |
| relief-caverns | footsteps at eight tiles | KEPT v11.91 (pale "(heard)" marks; foes already dotted, now distinguished) | `INPLAY.cavernPing` |
| march-geometry | A paved road at half a travel point | KEPT v11.91 (`rideCost`; spent-tally) | harness 10a |
| vault-plan | One more grand relic from a sealed vault | KEPT v11.91 (trigger built: first stride inside the room) | harness 5b |
| surface-verdant | Grazing vitality | KEPT v11.91 (+1 a turn on verdure ground) | harness 5a |
| withheld | +50% essence a plane for a sworn Withheld Stricture | KEPT v11.91 - and swearable at last (keys 7 8 9 0 - =) | harness 9a-9c |
| threat-hud | the threatened cells are not drawn | KEPT v11.91 (rose cells + wake ink, one pass) | harness 7c; by eye |
| column-object | column log printed `[object Object]` (`betterResult.n || betterResult` at n:0) | FIXED v11.91; the man is named now | harness 6b |
| goetica | Boss-chamber minions -2 morale: a plane has no morale to lower | OPEN - design (unchanged; battlefield morale is a different country) | this table |
| weather / watertable | Storm penalties and flood risk do not exist to be negated | OPEN - design (unchanged; BF fords slow companies - negating there is a balance call) | |
| terrain-ledger | tack wear (no wear exists) | OPEN - design | |
| node-shrine-essence | "100% essence" has no cap to restore to | OPEN in part (unchanged) | |
| twentyseven | x1.25 prestige for ground in two families | OPEN - board balance, Douglas (unchanged) | |
| first-survey / parcel-card | +2 precedent; no garrison decay | OPEN - Great Game, Douglas (unchanged) | |
| gate-network | Moongate scatter eliminated vs the Fold's blind jump (v3.50) | OPEN - Douglas (unchanged) | |
| balance-unplayed | 11.90 rules harness-proven, not played | PLAYED v11.91 sitting (fresh ride, both versions); tuning stays Douglas's dials | play shots 2026-11-10 |
| trailer-puppeteer-husk | `%TEMP%\rnp-trailer-node\node_modules\puppeteer-core` is an empty skeleton (0 files, no package.json) - `tools/steam_trailer.mjs` cannot run until `npm install` there (its own package.json first) | FOUND v11.91; playtests used fresh `%TEMP%\rnp-play-node` | |

## Update 2026-11-10 (v11.90, Claude, Fable 5.2 — In Play) V1190_LEDGER

<!-- V1190_IN_PLAY -->
| # | Item | Status | Evidence |
|---|---|---|---|
| plates-in-play | 66 plates say IN PLAY; 11 of 66 calculators called, about 20 promises kept | 50 of 66 KEPT v11.90 (three in part) | V1190_IN_PLAY; `live/src/inplay.js`; `tools/v1190_harness.mjs` |
| shield-written-never-read | The descent's +15 (`buffs.shield`) absorbed nothing | FIXED v11.90 | harness §6a |
| hazard-immune-never-read | The moongate's twelve turns were set, never read, never counted down | FIXED v11.90 | §12 |
| leyrift-cap | +2 speed capped by `player.momMax`, which never existed (always 5) | FIXED v11.90 | graft #17 |
| immunity-to-nothing | Five lithology sheets promised immunity to bites the ground did not have | BUILT v11.90: the seams bite; opening a seam files the sheet | §11, §14 |
| plate-tally | A plate could not say whether its rule had ever fired | BUILT v11.90 | §16 |
| inplay-kernel | The four integer chains as `rp_inplay_*`; parity 23,487 cases; 55 exports kept, 5 added | BUILT v11.90 | `tools/inplay_parity.mjs` |
| falloff-log | The Cinder and Sunder logs said "less toward the edge" against the plate's "full damage across radius" | RESOLVED v11.90 to the plate | graft #5 |
| goetica | Boss-chamber minions -2 morale: a plane has no morale to lower | OPEN — design | this table |
| requisition | Free provisions or a quiver at a chapter town's gate | OPEN | |
| bestiary-recall | Examine reveals a foe's threshold, range, vulnerabilities | OPEN | look.js |
| arms-follower | +1 to a follower's attack when the rider bears arms (the rider's +1 is kept) | OPEN | |
| moongate-gallop | "unhindered gallop" beside the immunity | OPEN | |
| relief-steppe / relief-caverns | +2 vision and +1 archery on open ground; footsteps at eight tiles | OPEN | |
| march-geometry | A paved road at half a travel point | OPEN | |
| twentyseven | x1.25 prestige for ground in two families | OPEN — board balance, Douglas | |
| weather / watertable | Storm penalties and flood risk do not exist to be negated | OPEN — design | |
| vault-plan | One more grand relic from a sealed vault | OPEN | |
| node-shrine-essence | Swiftness is kept; "100% essence" has no cap to restore to | OPEN in part | graft 2 |
| surface-verdant / terrain-ledger | Grazing vitality; tack wear (no wear exists) | OPEN | |
| first-survey / parcel-card | +2 precedent at the Assize; no decay for a detached garrison | OPEN — Great Game, Douglas | |
| gate-network | Moongate scatter eliminated: every crossing is a blind jump by design (v3.50) | OPEN — contradicts the Fold; Douglas | |
| withheld | +50% essence a plane for a sworn Withheld Stricture | OPEN | |
| threat-hud | The Threat Map's +2 is kept; the threatened cells are not drawn | OPEN in part | |
| polyitch-out-graft | `polyitch build --out <scratch>` in a `graft = true` project REWRITES live/index.html's glue path to the scratch folder | FOUND v11.90, restored byte-identical to the 11.89 zip | breadcrumb v11.90; playbook note |
| balance-unplayed | Every rule above is a buff or a new bite, harness-proven, not played | OPEN — Douglas plays | |

## Update 2026-11-10 (v11.89, Wonder — Doorways) V1189_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| fold-door | tryFold complete, no caller; atlas had aim but no fold | FIXED v11.89 | V1189_DOORWAYS; `tools/v1189_harness.mjs` §1 |
| search-door | doSearch/searchAdjacent complete; plates promised S, S only sold | FIXED v11.89 | §2 |
| honour-events | A_PARCEL_HELD / A_WORD_AT_THE_HALL read extra nobody sent; UNTOUCHED feat-gated | FIXED v11.89 | §3 |
| silent-sounds | 12 played names with no synth case + arrow-hit/blade-clash ternary | FIXED v11.89 | §4 |
| zip-triangulation | v9.98→v11.88: tree only grew; 3 deliberate documented unwirings | CLOSED v11.89 | breadcrumb v11.89 |
| kernel-parity | myPressRule/hearingRivals/registerYield uncalled; JS pressable() is the live rule — kernel swap needs an equivalence proof | OPEN — Douglas | breadcrumb v11.89 |
| unplayed-sounds-left | clash-volley, banner-wave, planar-rumble, palisade-creak, sconce-flare, error defined, still unplayed | OPEN | breadcrumb v11.89 |

## Update 2026-11-10 (v11.88, Wonder — Consummate) V1188_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| hearth-snapshot | Hearth/desertion judged on pre-season stores | FIXED v11.88 | V1188_CONSUMMATE; `tools/v1188_harness.mjs` §1a |
| shortfall-bites | Iron/salt effects were prose; parcelRow dropped overflow coin | FIXED v11.88 | §1b/1c/1d |
| motive-dead-core | ambushChance/isMalicious/motiveLine/standingFromRetinue uncalled | FIXED v11.88 | §2a–2e |
| fumes | fumesAt written, never read by a fight | FIXED v11.88 | §3a/3b |
| eight-cell-rank | peerage capped completion at a flat 9 | FIXED v11.88 | §3c |
| scene-geom | bf.scene.geom read by painters, never written (writeNever high-value attach) | FIXED v11.88 | §3d |
| concentric-inner-line | Plans draw 2-3 rings; battle fought one | FIXED v11.88 | §4; V1188_INNER_LINE |
| steam-appid-depot | steam_appid.txt would ride in the depot | FIXED v11.88 | §5; valve_check watches |
| writenever-class | 8,396 writeNever triaged method-symmetrically: zero rename typos; do not bulk-clear | CLOSED v11.88 | breadcrumb v11.88 |
| polyitch/polyasset | Shipped polyitch tracks external tip; polyasset has no loader — merge is a code project | OPEN — Douglas | breadcrumb v11.88 |
| inner-ladder-rearm | Ladders do not re-arm onto the inner line | OPEN | breadcrumb v11.88 |
| field-figure-size / eight-cell-ascent | Already fixed earlier; ledger rows were stale | CLOSED v11.88 | audit, this sitting |

## Update 2026-11-10 (v11.87, Wonder — Promised, now wired) V1187_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| plane-tithe-credit | Season announced whole-plane tithe, credited none; Exchequer summed all planes | FIXED v11.87 | V1187_KEPT; `tools/v1187_harness.mjs` §1b/1c |
| cutoff-remit | Cut-off strongbox drained 35-70%/season to the rider | FIXED v11.87 | §1a |
| deficits-trigger | Stock of 1 vs upkeep 20 read No Deficits | FIXED v11.87 | §1d |
| payday-sums | Paid/pledged coin discarded by payday | FIXED v11.87 | §1e, `lastPayday` |
| parley-take-row | Unwilling lesser: take row vanished vs the file contract | FIXED v11.87 | §2a/2b |
| inn-town-orders | Town missions unorderable from a client inn | FIXED v11.87 | §2g, `nearestOrderTown` |
| self-caught | Escort/hunt could be caught (lost) at home; escort never reported | FIXED v11.87 | §2c/2d/2e |
| audience-favour-scale | here points (to 17) written raw onto small-integer favour | FIXED v11.87 | §2f |
| company-overlap | Symbiosis line drawn over the pool line (py+58 on py+56) | FIXED v11.87 | §3a |
| field-detail | Barest sun, unkinded ground, no birds/dust, fortress without plan furniture | FIXED v11.87 | §4; V1187_FIELD_DETAIL |
| concentric-inner-line | Second ring drawn in plans, not fought | OPEN | breadcrumb v11.87 |
| two-clocks / shortfall-trigger / motive-core | As recorded | OPEN | breadcrumb v11.86/87 |

## Update 2026-11-09 (v11.86, Wonder — Unpromised things, kept) V1186_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| town-doors-kiln-provender | Both doors refused from inside the walkable town by their March guard | FIXED v11.86 | V1186_UNPROMISED; `tools/v1186_harness.mjs` §1 |
| town-gates | Side gates drowned by town water (70/960 swept) | FIXED v11.86 | §2, BFS over every gate and door |
| town-escape | Bottom panes hide the south rows; the G ride-out was advertised only under them | FIXED v11.86 | §1c/1d; pause plate in a town |
| bribe-temper | Site hash only; identical verdict replayed forever; taste read a never-written lord | FIXED v11.86 | §3; `bribeTemper(site, lean)`, `bribeTried` |
| verbs-that-name | Yield took the wrong artifact; demand-yes took none; gift wrote no counter; March hire duplicated; sell haggle ignored; heal charged at full HP | FIXED v11.86 | §4 |
| agents-save | Town-targeted orders lost their town in the save | FIXED v11.86 | §5 |
| favour-scales | Intervention unreachable from liking; clientela disclosure gated past the band maximum | FIXED v11.86 | §6c/6d |
| works-pool-shadow | Plate read `worksPool` (only accrues); commodity nets omitted `worksYield` | FIXED v11.86 | §6e/6g |
| spoil-silence | Arsenal spoil rows: a click and a silence | FIXED v11.86 | §6f |
| two-clocks | tickStores per plane entry vs payday per 90 days; every per-season net mixes both | OPEN — economy redesign | breadcrumb v11.86 |
| shortfall-trigger | Pre-inflow stock judges the bite; DEFICITS tab disagrees; iron/salt bites unenacted | OPEN | breadcrumb v11.86 |
| cutoff-remit / plane-tithe | Booking and plates disagree on both | OPEN | breadcrumb v11.86 |
| motive-dead-core | ambushChance/isMalicious/motiveLine/standingFromRetinue uncalled | OPEN — design | breadcrumb v11.86 |
| read-never-design | edgePiece, boundaryRun/cadastreBound, lostToRival pageant, mixed-purse language | OPEN — Douglas's call | breadcrumb v11.86 |

## Update 2026-11-09 (v11.85, Claude, Fable 5.2 — The words fit, and what is cut rolls) V1185_LEDGER

| # | Item | Status | Evidence |
|---|---|---|---|
| party-tally-band | The squads' gold rows and the footer ran into the SOULS / POWER line, which had no height | FIXED v11.85 | V1185_PARTY_PANE; `tools/v1185_harness.mjs` §1; `_out/shots-v1185/00`, `03` |
| party-row-fit | A name into the HP bar, the job line under the figures, the owed mark on the scrollbar, "+N more" off the pane | FIXED v11.85 | §1 |
| marquee | Every ellipsis-cut line rolls whole under the pointer; squads past five; the music bar's track and album | BUILT v11.85 | V1185_MARQUEE; §2 §3 §4; `_out/shots-v1185/01` |
| register-header / pause-plate | Lines at fractions of the height crossed fixed-pixel neighbours | FIXED v11.85 | V1185_TEXT_FIT; `_out/shots-v1185/04`, `05` |
| overlap-audit | 133 screens measured in the real window | DONE v11.85 | `_out/claude-v1184/overlap_scene.js`; `overlap_after.txt` |
| text-fit-rest | Company key line, log hint, Honour, title, March bar, succession, marches, city, four splash pages | OPEN — next | V1185_SOON_TEXT_FIT; breadcrumb v11.85, the table |
| pane-over-cards | The party pane at six rows lies over the first spell cards | OPEN — Douglas's call | breadcrumb v11.85 |
| register-250 | "24 of 96 … 250%"; "]]S then TALLY" | OPEN — not measured further | breadcrumb v11.85 |
| squad-roll-seen | The squad roll was not seen by eye | OPEN | the scene's muster formed no squads |
| marquee-pad | A pad or a thumb has no pointer and gets the cut line | OPEN | breadcrumb v11.85 |
