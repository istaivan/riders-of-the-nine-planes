# CLAUDE BREADCRUMB — Riders of the Nine Planes, v8.70 (towns in every plane)

*Claude (Opus 5.5), 2026-10-12/13. Read after `AURA_BREADCRUMB_v8_60_SHIPPED.md`.
Picks up the Antigravity (agy) CLI sitting `caef3fb9` that had changed code after
v8.60 shipped and exited before delivering it. Code of record: `live/src/country.js`
(new), `live/src/reach.js`, `live/src/game.js`, `live/src/exchequer.js`,
`live/src/sinews.js`, `live/src/peerage.js`, `live/src/journey.js`,
`live/src/overworld.js`, the four `*plate.js`, `tools/country_harness.mjs` (new).
Every graft is in `_out/*_v870.py` (exact-match, asserted once, idempotent).*

---

## 0. Orientation (what was read, so you need not re-read it blind)

- All five Aura breadcrumbs, `CIV1_MENUS_AND_THE_REST.md`, `HOW_WE_ARE_NOW_FREE.md`.
- The agy transcript (`~/.gemini/antigravity-cli/brain/caef3fb9…/logs/transcript_full.jsonl`):
  its prompts, its reasoning on the towns question, its full harness record.
- The long view of every other CLI's Riders prompts (Grok `prompt_history.jsonl`,
  Freebuff `~/.config/manicode/projects/Rider Of The Nine Planes/chats/*/chat-messages.json`,
  Codex `history.jsonl`, Claude `~/.claude/projects/D--dps-phaser-projects-Rider-of-the-nine-planes`).
- The playbooks (game `_playbooks/` and the `D:\DPS Phaser Projects` pads), the ROADMAP's
  head, tail and newest entries. Note: **v8.60 had no ROADMAP entry** — one is now written.
- `D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\…\Saved\.Aura\grafts\` —
  Aura's own working files for v8.60 (no transcripts are kept there; the breadcrumbs are
  Aura's record).

## 1. Douglas's brief, in his words, in the order he gave it

1. "the problem of moment is to get the Great Game fully wired up … Towns in planes
   other than the Planar Reach … the critical piece right now: towns in the roguelike areas"
2. "mix in screen-size areas that are parallel in form to the planar reach that are
   large-scale overland travel areas, so that they are mixed with the roguelike mazes"
3. "a small number of towns are truly also IN the roguelike parts too"
4. "resource-production being specialized where agricultural is in the open planes and
   some weird niche industries are better suited to be connected to towns in the mazes"
5. "should transit from maze areas into flatlands have some kind of nice graduality"
6. carried from the agy sitting: full tabulation (no "+7 more"), wheel scrolling,
   "why the resource generation and revenue isn't fully hooked up", one Emperor on the
   Armigerous Powers splash, deliver the zips and the EXE.
7. "extra respect for Aura's viewpoint … if agy does have some small point take the
   proper synthesis".

## 2. The finding that made the design obvious

`reach.js` has rolled a TOWN onto ~18% of plane regions since **v3.54**, and the Atlas has
drawn each as ⌂ on the plane's lattice. **Nothing ever put one in the world.** The map has
promised towns on the planes for sixty versions. v8.70 makes the ground keep the promise.

## 3. What v8.70 ships

| Piece | Where | What |
|---|---|---|
| **The country** | `country.js` (pure, self-check), called at the end of `reach.buildReach` | Every plane region is `country: 'open' \| 'maze'`. Open count per arcanum: verdure 4, rime 3, aether 3, ember 2, umbra 2 (of 9), grown as ONE contiguous piece along the lattice links. Every open region carries a town (the lattice's own, or one stood up here: `town.founded`). Maze regions keep a town only where the v3.54 roll put one → `setting: 'deep'` (0–2 a plane, ~1 on most). Deterministic from the run seed; the Reach is rebuilt from seed on load, so old saves get the country with no migration. |
| **Open country** | `game.enterCountry(arr)` | A section that is open land is an overland map grown by `overworld.generateMarch` (the Planar Reach's own generator) with the plane's water flavour — towns, house cities, rivers, harbours, roads, stables, folk, rival riders — kept in the march book as `country:<regionId>`. Its gates are the plane's section gates (`carveSectionGates(m, 'country')`); its Ω becomes `ascent` (↑, the road up out of the plane → `enterMarch()`, as a cave portal). The Guild town wears the lattice town's name and key. No Unmaking in a plane's country (`endMarchDay`). The whole March toolset (treat, press, bribe, market, tavern, settleTown) works unchanged. |
| **The one door** | `buildPlane()` returns `'country'` and diverts | Descent, moongate, rift, deadfall and load all come through `buildPlane`; `crossBorder` (section to section) branches on `COUNTRY.isOpenCountry(target)`. The callers that forced `state='play'` after `buildPlane` now check the return. |
| **The deep town** | `_populatePlane` (agy's `planeTown`, kept and narrowed) | Only in a maze section whose lattice town is `deep`. Spot seeded from the REGION (`countrySeed(runSeed, id#deep)`), so it stands in the same place on every visit and after a load (agy's spot depended on the arrival tile). Kind `city`, matched to the client roll by `regionTown` key (agy matched by x,y, which moved). Its gate offers **the writ** (`approachTown` adds a `writ` way → `treatWithHouse(site)`): gift, aid, press, purse — the March's whole hall, in the galleries. `drawTownApproach` + `drawTreatPane` now draw in play (they were March-only: agy's approach was raised and never drawn). `setMarchMsg` also logs while on a plane. |
| **The fringe (graduality)** | `country.thinCaveFringe` in `_surveyPlane`; `roughenCountryFringe` in `enterCountry` | A maze section's band of 14 tiles toward open country thins (wall → floor only; ~85% open at the seam easing to rock; local seeded RNG so no other section's stream moves; `world.floors` updated). The open side roughens toward the maze (plains → hills / wood / scrub — passable only, roads kept). Harness measured 55–62% floor in the band vs 37–44% on the far side. |
| **One yield rule** | `country.townYield({ setting, arcana, population })` | open: grain-first + side trade (remounts / iron / parchment by arcanum), modest coin. deep: the plane's strange trade (glass-slag → iron; ice-salt → salt; shade-ink, spore-silk → parchment; lattice-brass → iron), NO grain, best coin. reach: market coin + grain. Read by **tickStores** (client towns' dues → coin + stores; replaces agy's ad-hoc block), the **Exchequer VASSALS** row (`pays` = `yieldLine`, `tithe` = coin) and statement (`townDues`; agy filtered `'clienttown'`, a kind no row has, so it never summed), the **STORES** plate commodities, the **HOUSE** vassal tribute, and **every rival house's board region** (`sinews.regionIncome` adds the region town's dues) — the v4.70 symmetry rule. The plane's tithe share for client towns (`ascent.planeTithe`) is untouched (Aura's invariant). |
| **A taken town remembers** | `takeTown` client row | `setting`, `arcana`, `industry`, `regionTown`. Old clients default to `'reach'`. |
| **The plates, corrected** | `houseplate.js`, `musterplate.js`, `storesplate.js`, `boardplate.js` | Agy's four v8.61 ledger plates kept, fabricated cells replaced with real data (Aura's v8.60 standard): COUNCIL → **CAPTAINS** (the muster roll, squad, horse, temper, `readyToRide`) instead of five offices with bonuses the game does not pay; DEEDS read the chronicle's real `{kind,text,at}`; TACTICS → **WINGS** (`playerLord.company` as `armyOf` fields it), agy's doctrines kept as `legacyDoctrines()`; client garrisons say "its watch", not 12/4; `garrisonRows` `return`→`continue` bug; POWERGRAPH reads `civics.record`'s `{seasons:[{turn,share}]}` (agy read a shape nothing writes and invented "Dominant House 50"); WARS = the real coalition (`myCoalition()`) + the board's own log lines; deficits say what a dry store actually does. |
| **THE ROLL** | `drawLegacyRoll`, `ROLL_PAGES`, `ledgerKey` | The ~500 lines agy cut from `drawDominionPage` (STORES, THE BOARD, MUSTER, HOUSE long pages — throne room, feudal pyramid, board chains with the housebook, culture flip, breakaway, sea-power, officers' saddle gates, works) are back verbatim from the v8.60 source (`_out/legacy_rolls_v870.js.txt`), one key away: **L** (or the pill, `roll:toggle`). On the roll, HOUSE digits build works and MUSTER E/M raise/horse an officer — acts that had been unreachable since the plate began owning the keyboard (MENUS took E for DEMESNE at v8.50). |
| **The Edge, as Aura designed it** | `edgeUnmakes(h)` | At 12 for three seasons the Edge unmakes ONE SECTION of the closed plane **for every house standing in it**: the player's holding loses a parcel (no longer whole, which also stops it waking the Edge); every rival holding that section loses it from the board (`holdings`, `claimed`, −4 power). Agy's cut struck the player's entire holding and no rival. The coalition relief (pressure ≥ 6) now also applies to rivals' claims in `rivalClaims` (agy applied it to the player only). |
| **One Emperor** | `peerage.belowTheSeat`, `rankOfLord`, `rankOf` | A rank READ from land / holdings / power tops out one rung below the Seat (archon); the Emperor is only the Seat's holder (`lord.emperor` / `isVictor`, `ascent.emperor`). Late-game rivals with power in the thousands had all read as Emperor on the standings splash. Self-check 3b. |
| **The opening** | `_bootPlane` | A journey begins in a MAZE section of the first plane (the boot always grows a cave; before this a run whose (0,0) was open land stood in a cave the lattice called a plain). |
| **Agy's v8.61 work, shipped** | various | Wheel scrolling (drop lists, plates, the town approach, home store), full tabulation (no `slice` clamps in the drops), ↑↓/Enter on the town approach, the plate data methods, the Edge counter in the save. |
| **The splash** | THE CADASTRE; `screens.COMMANDS` | THE COUNTRY of the plane under the rider (open / galleries, every town and its trade); L, ↑ and the writ in the command reference. The Atlas tints open sections. |
| **Saves** | `journey.js` | SITE_KEEP + `planeId setting industry arcana regionTown deep liege regard lean _founded water waterEdge waterName` (a taken March town had lost its allegiance, and a river town its river, on every reload); MARCH_KEEP + `country planeId regionOf fringe gates`. `serializeRun.where` can be `'country'`. |

## 4. Where agy was right, where Aura was, and the synthesis

- **Agy right**: a walled precinct carved into the cave is the cheapest honest deep town;
  the plates SHOULD be ledgers; the wheel and the full tabulation; the Edge needed a
  consequence; client towns must pay. All kept.
- **Aura right (and followed)**: no fabricated data on a plate; power is an event ledger
  (nothing here writes `playerLord.power`); `populationOf` stays the only holding count;
  symmetry between the player and the rivals; the Edge unmakes for everyone.
- **Agy wrong (corrected)**: a town in every cave (Douglas: a small number); spot and
  ownership keyed to coordinates; approach never drawn in play; statement summed a kind
  no row has; coalition relief for the player only; five invented offices, four invented
  doctrines, an invented powergraph; ~500 lines of working pages deleted.

## 5. Proofs (all on the shipped tree)

`node --import ./tools/register_hooks.mjs tools/country_harness.mjs` — 19 checks:
module; all 27 planes; the maze thins toward the country (measured); crossing into
open country (towns, ↑, the lattice town, the roughened side, gates back); a country
town's dues booked by the season = townYield = the Exchequer row and statement; back
into the caves; the country rides the save; a deep town stands, stays put, offers the
writ, is still yours after a rebuild, and yields its trade; a rival town pays by the same
rule; the Edge strikes both sides; the four plates draw every tab from real data and L
flips the roll. Run four times on four worlds (the run seed is re-rolled by `newRun`):
0 failing each time. Plus the full battery — see the ROADMAP entry for the verdict.

## 6. Traps of this sitting

- `newRun` re-rolls `runSeed`; setting `g.runSeed` before it does not pin the world.
  Harnesses that need a pinned world must set the seed after `newRun` or accept variance
  (the country harness is written to pass on any world).
- While a plate is open `onKey` returns before the play-state handlers — any act a page
  wants must be routed in `ledgerKey` (this is why the legacy E/M and digit acts died).
- `drawTownApproach` / `drawTreatPane` were March-only draws; a modal raised on a plane
  must be drawn in the play path too, or it swallows keys invisibly.
- A March object kind needs an `OBJECTS` row or the renderer skips it (v6.51).
- The Bash heredoc mangles quoting; write graft scripts with the Write tool (as v8.30 said).
- Never edit `live/` or `tools/` while the battery runs (each harness is its own process;
  a mixed run is a smoke, not a verdict).

## 7. Open board (named, designed, not built)

1. **Rival lords riding their own plane-country towns.** Board houses that hold an open
   section should appear as that country's `city` faction (today the March generator draws
   the city factions from the whole chronicle). Anchor: `enterCountry`, after
   `generateMarch`, map `gg.claimed.get(regionId)` → the section's cities.
2. **The deep town's industry as a market.** `townground.market` could stock the town's
   trade good (slag-glass, blue salt, shade-ink…) and buy it dear elsewhere — the "goods as
   carried inventory" item of v8.30 §4.2, now with somewhere for the goods to come from.
3. **Per-section caves.** `_surveyPlane` still seeds the cave by `depth` only; all maze
   sections of a plane share one cave shape with different gates. Seed by region when the
   save format can carry it (positions are restored by `nearestFloor`).
4. Carried: clientela chain (v8.40 §4.2), LEDGER OF THE SEASON, the census on the board,
   CITY RIGHTS, `look_harness` `/pit/i` → `\bpit\b`, Aura's MARCHES plate (rung 5).

## 8. Shipped

- **Shipped** (digests in `_out/release-v8_70.sha256`; nothing earlier was overwritten —
  802 builds on disk, none removed):
  - `rider-of-the-nine-planes-v8_70-itch.zip` — 440 files, 239.7 MB (Kind=HTML; verified: index at root, forward slashes, every ref present)
  - `rider-of-the-nine-planes-v8_70_FULL.zip` — 960 files, 297.6 MB (Kind=HTML; **only 40 files of headroom under itch's 1,000** — the next content pass must trim the sidecar or move something to ARCHIVE_FULL first)
  - `rider-of-the-nine-planes-v8_70_ARCHIVE_FULL.zip` — 3,348 files, 1,020.3 MB
  - `riders-of-the-nine-planes-v8_70-win64.exe` — 530.3 MB (electron 43.7.1, builder 26.15.3; built as `RidersOfTheNinePlanes-v8.70.0-win64.exe`, renamed to the house name)
  - `rider-of-the-nine-planes-v8_70-win-unpacked.zip` — 173 files under `win-unpacked/`, 625.5 MB (the Steam depot; `tools/package_steam_depot.py`, new for this game)
  - The packaged `app.asar` was opened and carries VERSION 8.70, `country.js`, `enterCountry`, `drawLegacyRoll`, `belowTheSeat`, the reach's `assignCountry`, package 8.70.0 (`_out/verify_asar_v870.py`). The packaged exe booted muted in probe mode: `{"version":"8.70.0","origin":"rnp://app","game":"8.70","desk":true}`. The probe also read `loaded: []`, `kernel: null` at the moment the game object first exists; no earlier version's probe record exists to compare against, and the polyglot loader was not touched this sitting — recorded here as unverified rather than claimed either way.

