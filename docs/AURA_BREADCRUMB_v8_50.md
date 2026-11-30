# AURA BREADCRUMB — Riders of the Nine Planes, after v8.50 (2026-09-20)

*Written by Aura (Fable) for whoever takes the game next — Opus, Claude Code,
Grok Build, Codex. Read `docs/AURA_BREADCRUMB_v8_30.md` for the map of the
machine and `docs/AURA_BREADCRUMB_v8_40.md` for the two plates and the road
to Emperor; this document is the delta and the board. Everything here is true
as of the v8.50 zips; digests in `_out/release-v8_50.sha256`.*

*The brief for this sitting: "mid-to-late game closer toward making it to
Emperor, the stuff about holding many parcels and sometimes an entire plane of
existence, and what it means to hold parcels on the roguelike planes with towns
actually growing in size over time and all that this implies … the tilt is
more toward building scaffolding so that after Claude gets it back it operates
nearly at the level of Fable with the aid of the wiring that Aura left behind."
So §1 is what was built and §2 is the wiring — read §2 even if you skip §1.*

---

## 0. Prove it in five minutes

```
cd "D:\DPS Phaser Projects\Rider Of The Nine Planes"
node --import ./tools/register_hooks.mjs tools/selfcheck.mjs         # 88 module self-checks (demesne new)
node --import ./tools/register_hooks.mjs tools/census_harness.mjs    # THE TOWNS GROW AND THE PLANE GATES THEM (new, see §1.3)
node --import ./tools/register_hooks.mjs tools/screens_harness.mjs   # fixtures 1–78 (78 = the DEMESNE plate + the registry)
node --import ./tools/register_hooks.mjs tools/ascent_harness.mjs    # rider → EMPEROR, now with the demesne's reckoning at the top
python "D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes\Saved\.Aura\grafts\sweep_v850.py"   # or: _out/sweep_v850.py — all 39 gates
```

Every graft of this sitting is in `_out/graft_*_v850.py` (exact-match
`assert count == 1` scripts, the house pattern) and mirrored under the UE
project's `Saved/.Aura/grafts/`. Two traps repeated from v8.40 and worth
repeating: the read tool re-indents by two spaces (the patcher now dedents up
to four times before it gives up); the Windows cmd shell has no heredoc and
eats `| 0` — write scripts to disk, never inline them. New this sitting: the
Aura text tool will not write `.js` / `.mjs` — stage them as `.txt` beside the
graft and let the graft copy them (see `graft_demesne_v850.py`).

---

## 1. What v8.50 built (so you do not re-build it)

### 1.1 `demesne.js` — THE DEMESNE (`E`, at the house, rung 3)

The plate of the middle game. Four sub-tabs, every one a sortable table with
hover cards and an act on Enter / click, exactly as the Exchequer and Arsenal:

| Tab | Rows | What a row says | Enter / click |
|---|---|---|---|
| PLANES | one per plane you stand on | `shareWord` ("3 of 9" / "WHOLE"), the **tithe the season pays** (`ascent.planeTithe`, unchanged), garrison, client towns, souls (summed over every holding on the plane), unrest, and **TO CLOSE**: how many parcels short and who stands on them | DOMINION |
| TOWNS | one per holding, then the client towns | tier word, souls, **the hearth** (`n/need`), the last four seasons' trend, garrison, **HELD BY** — what the gate wants before it may grow (or "grows to a burgh at 20") | DOMINION (a client: HOUSE) |
| CENSUS | the record, newest first | season, place, grew / waned / TIER UP / TIER DOWN, the change, the souls, the why | jumps to TOWNS |
| FRONTIER | one per rival house per plane of yours it stands on | regions, power, standing (weak / standing / strong / sworn / ruined), **TAKING IT**: "closes Verdure (7 + 2 = 9)" / "a third of Verdure" / "4 of 9" — sorted so what CLOSES a plane is on top | THE BOARD |

Beneath: the statement — souls in how many places by tier, planes / closed /
at a third / client towns, and one line saying where the demesne stands
("1 plane closed: the Stanchiar's premium is paid and a city may stand there").
The drop (`dropItemsFor('demesne')`) carries the souls, the first three planes,
the two largest places and a door to each tab.

### 1.2 THE HEARTH — towns grow, and the plane gates them

**What was there.** `dominion.populationOf(h)` DERIVED a holding's people from
strength, garrison and seasons — a number that could be re-read but not
watched. Everything downstream (`holding.produce`'s scale, the DOMINION town
list, `column.js`'s souls) reads that one function.

**What is there now.** `populationOf` returns `h.pop` when the place has been
COUNTED, else the old derivation (now `derivedPopulation`, exported). The first
season a holding is booked, `DEMESNE.seedCensus` sets `h.pop` from the
derivation — so an old save loads with the numbers it had and starts growing
from there. Then, every season in `tickStores` after the produce loop
(`graft_demesne_v850.py` 'hearth'), `DEMESNE.applyGrowth(h, ctx)`:

```
points  +1 a season fed (−1 if the dominion ran short of grain: d.short)
        +1 its own ground makes grain ≥ ceil(pop/4)
        +1 a garrison of 20 or more ("worth settling behind")
        +1 the plane is WHOLE (the Stanchiar's peace)
        −1 unrest ≥ 50, −2 unrest ≥ 80 (SURVEY.unrestOf)
        −2 cut off (holding.produce's cutOff) — and nothing else counts
hearth += points;  ≥ need → +1 soul (hearth -= need);  ≤ −need → −1 soul (never below 1)
```

Six tiers by souls, and **the gate** between them is the whole point of the
sitting — what holding parcels MEANS:

| tier | souls | need | quarters | works | to grow past it |
|---|---:|---:|---:|---:|---|
| a steading | 1 | 3 | 40 | 0 | nothing; people come |
| a hamlet | 4 | 4 | 80 | 0 | a garrison (any), or it is the seat |
| a village | 8 | 5 | 120 | 0 | a trade: an artificer (`h.specialty`), a client town on the plane, or a garrison of 20 |
| a town | 13 | 6 | 160 | 1 | **a third of the plane** (3 of 9 parcels) |
| a burgh | 20 | 8 | 200 | 2 | **the whole plane** (9 of 9) |
| a city | 30 | 10 | 220 | 3 | — |

A place whose hearth is full but whose gate is shut WAITS at the top of its
tier with the hearth full, and `h.heldWhy` says why ("held at a town: a burgh
needs a third of its plane around it (2 of 9 parcels; 3 wanted)"); the TOWNS
tab prints it under HELD BY and the FRONTIER tab says whose ground would open
it. At the best a season gives (4 points) a steading is a city in ~42 seasons;
at what a real run gives (2–3) it is a long reign's work — the ascent harness
reaches the Seat at season 21 with the largest place a village of 12 and three
places waiting at a gate. That is intended: the city is the post-Emperor
project.

**What a tier implies elsewhere** (all in `tickStores`):
- `h.garrisonStrength` grows no further than `DEMESNE.garrisonCap(h)` (a
  garrison already larger is never shrunk).
- the Public Works pool takes `DEMESNE.worksOf(holdings)` a season on top of
  `worksRate` — a town 1, a burgh 2, a city 3.
- output scales with souls exactly as before (`1 + pop/8` in `holding.produce`
  and `dominion.outputOf`), so a grown place pays more, remits more, and moves
  the house's power through `sinews` — growth is now the mid-game economy.
- **the March's own towns**: `town.townPopulation(site, { seasons, held })`
  takes `DEMESNE.holdBonus(parcels)` — a soul per third of the plane you hold
  (3 for the whole) — threaded in `townPlanFor`. A town on a plane you have
  closed is three souls larger when you ride in, and its station / charter
  follow (`townStation`, `charterOf` read `site.population`).
- a tier crossed is said (`pushLog`), heard (`town-grow` up / `town-wane`
  down, both synth) and stamped in the chronicle; every soul moved is a line in
  `game.census` (capped 60, `DEMESNE.recordCensus`, in the save as `census`).

### 1.3 The proofs

- `tools/census_harness.mjs` (new): drives the real Game 30 seasons — the seat
  is counted at the old derivation, grows (8 → 19 at seed 8850 and then WAITS
  at 19 because 1 of 9 is not a third), the DEMESNE opens at the house with
  every tab / sort / row / hover / drop / Escape, the TOWNS sum equals the
  holdings' count equals the DOMINION list ("one number, two plates"), the
  gate holds a town at 19 at 2 of 9 and lets a city stand at 9 of 9 (43 souls
  after 60 fed seasons), caps follow tiers, the FRONTIER lists the houses on
  your planes, the March bonus is +3 on a whole plane, the census rides the
  save.
- fixture 78 in `screens_harness.mjs`: the bar (E at the house, not the seat),
  a season counts every place, the plate through the registry, EXCHEQUER and
  ARSENAL still open through the registry, the gate, the March bonus.
- `ascent_harness.mjs` now ends with the demesne's reckoning: planes listed =
  planes held; the census grew on the road; the FRONTIER count; the save.
  Seed 8840 still sits the Seat (season 21, Acclamation) with growth running.

### 1.4 Two more things

- **THE MOMENT on THE SUCCESSION (v8.40 §4.1, closed).** `drawSuccession`'s
  act line runs `pressClaim(mine, rivals, co)` DRY and prints "THE MOMENT: it
  carries by 7 against House X. ENTER presses the claim." in green, or "NOT
  YET: House X is the heavier by 12. A refusal costs standing and hardens the
  coalition — wait, or thin the field." in red. The player now sees what the
  harness learned.
- A third vector emblem (`assets/gen/ledger-demesne.svg`, a walled town with a
  pennon), two synth sounds (`demesne-open`, `town-wane`), vault repacked
  (2,540 members). Three heavy-tier plate paintings (§4.9).
- The full sweep once flagged `look_harness` ("an unspotted trick was named")
  and passed it on a direct rerun: its test greps Look's lines for `/pit/i`,
  which any word containing "pit" trips. Pre-existing, seed-dependent, not
  of this sitting; tighten the regex to `\\bpit\\b` when you are in there.

---

## 2. THE WIRING — how to add a Civ-1 plate in one sitting (the scaffolding)

This is the part written for you. Before v8.50 the plate machinery knew its
plates by name (`page === 'arsenal' ? ARSENAL : EXCHEQUER` in eight places).
Now it reads ONE table, `LEDGERS`, at the top of game.js beside
`LEDGER_EMBLEM`:

```js
const LEDGERS = {
  exchequer: { mod: EXCHEQUER, pre: 'xq', open: 'ledger-open',  rows: (g, t) => ... },
  arsenal:   { mod: ARSENAL,   pre: 'ar', open: 'arsenal-open', rows: (g, t) => ... },
  demesne:   { mod: DEMESNE,   pre: 'dm', open: 'demesne-open', rows: (g, t) => ... },
};
```

`ledgerState`, `ledgerRows`, `ledgerKey`, `drawLedgerTabs`, `drawLedgerTable`,
`drawLedgerHover` and `toggleDominion`'s sound all read it. **To add a plate
(say a LEDGER OF THE SEASON, §4.2):**

1. **A pure module** `live/src/<name>.js` exporting `TABS` (`{id,label,key,note}`,
   keys `'1'..'4'`), `COLS` (`{tab: [{id,label,w,align,tint?,coin?}]}`, widths
   summing to 1), `hoverFor(row) → string[]` (first line gold, `· lines` grey),
   `selfCheck() → string[]`, and row builders. Every row carries a `kind` —
   **unique across all plates** (the Exchequer owns `parcel retainer plane town
   lord house`, the Arsenal `artificer spoil utility`, the Demesne `realm
   settlement client census frontier`) because `ledgerAct` dispatches on it.
   Copy `demesne.js`'s shape; `selfcheck.mjs` discovers the module by itself.
2. **One line in `LEDGERS`** with a fresh two-letter `pre` and a `rows(g, t)`.
3. **`<name>Data()` and `draw<Name>Page(px, py, pw, ph, y)`** beside
   `drawDemesnePage` (copy it: `L.hits = {}`, plate, tabs, table, statement).
4. **`dominion.MENUS`**: `{ id, label, key, at, note }` — the key must be unique
   in MENUS and not `C`, `S`, `Tab`, `Enter`, arrows, `1`–`4`, `Escape`
   (the plate owns the keyboard while open; `ledgerKey` runs before the MENUS
   lookup). Free letters today: B D F I L M N P Q R T U W Z.
5. **A branch in `drawDominionPage`** after the demesne's; **a block in
   `dropItemsFor`** (the glance + a door per tab); **the row kinds in
   `ledgerAct`**.
6. **An emblem** `assets/gen/ledger-<name>.svg` in `LEDGER_EMBLEM`, in
   `gen-art-manifest.js` (sorted) AND the vault (`python
   live/tools/pack_gen_vault.py`) or `vault_harness` fails; **a synth sound**
   in `audio.js` (case + `SFX_EVENTS`).
7. **A fixture** in `screens_harness.mjs` (copy 78: bar, open, every tab,
   `pre:tab:` and `pre:sort:` hits, hover, row click through `onKey`, drop,
   Escape) and, if the plate reads a number the season charges, an assertion in
   `ascent_harness.mjs` that the two agree.

Everything the plate needs from the game is already exposed: `holdingProduce(h)`
(what a parcel makes this season, incl. `cutOff`), `SURVEY.unrestOf(plane, idx)`
with `plane = this._registerPlanes.indexOf(h.planeId)`, `parcelsOfHolding(h)`,
`planeTithe(ascent, planeId)`, `this.greatGame.lords[].holdings` (region keys;
`regionAt(this.greatGame.map, key).plane` is the plane), `this.census`,
`this.spoils`, `this.powerHistory`, `EXCHEQUER.statement`, `ARSENAL.spoilsSummary`,
`DEMESNE.statement`.

**The invariants the plates must never break** (the harnesses assert them):
- `exchequer.paydayWage(who)` IS `payday()`'s line. Change both.
- `dominion.populationOf` is THE count. Never read `h.pop` directly for a
  number the player sees; never write it outside `demesne.applyGrowth` /
  `seedCensus`.
- The PLANES tithe is `ascent.planeTithe` — the same number the season logs.
- Player and rival claims use the same arithmetic (v8.40 §2). If you touch
  `myClaim` / `rivalClaims`, rerun `_out/diag_claim_v840.mjs`.
- Every new row is a `ledgerHit` (a `menuHit` + hover lines + an act). Never
  draw a row without registering it — a row that looks clickable and is not
  is the v3.74 trap.

---

## 3. Traps of this sitting

- `planeRows` first read only the FIRST holding on a plane; the hall's grants
  put several holdings on one plane (the harness's seat had three), so the
  row now sums souls and garrisons over `holdings.filter(planeId ===)` and
  takes the largest share (`graft_planerow_v850.py`). `planeTithe` still reads
  the first holding — that is the season's arithmetic and was left alone.
- Row kinds collided: the Exchequer's VASSALS already used `plane` and `town`.
  The Demesne's are `realm` and `settlement`. Check `ledgerAct` before naming.
- `townPlanFor` runs on the March with `this.planeDef` set to the plane the
  March crosses; the held bonus finds the holding by `planeDef.id`. If a
  future caller invokes it off-plane the bonus is simply 0.
- The growth runs AFTER `holdingProduce` in the same season, so the season's
  output is at last season's count and next season's at this one. Do not move
  it above the produce loop or the Exchequer's INCOME (which calls
  `holdingProduce` fresh) will disagree with what the season booked.
- `d.short` in `tickStores` is computed BEFORE this season's produce lands in
  the stores; `shortGrain` therefore means "we were short going into the
  season", which is the honest reading of a hungry place.

---

## 4. ROADMAPPED — named, designed, not built (the board)

Ordered by Douglas's emphasis (the strategy pathway first; assets last).

1. **THE CLIENTELA CHAIN on the Exchequer (v8.40 §4.2, still open).** VASSALS
   lists towns, sworn lords, tithes. NOT YET: what each sworn lord's chain
   pays and costs (`retinue.chainOf(house.vassals)`, `greatgame.swearHouse`),
   the electors (`favour ≥ 6`) as a column with the quorum, `payTribute` as the
   row's act. Anchor: `exchequer.vassalRows`, `ledgerAct` (`kind === 'lord'`).
   Acceptance: a fixture where a sworn lord's row shows favour and whether they
   would vote, and Enter opens the parley when the lord is on the plane.
2. **A LEDGER OF THE SEASON — the fourth plate, or a fifth Exchequer tab.**
   `greatgame.step` moves wars, pacts, escheats and `_note`s them; nothing on
   the bar lists LAST season's moves. Design: `season.js` with `lineRows(notes)`
   (kind `move`), the houses they touched as a column, Enter → THE BOARD on
   that house. Build it by §2 in one sitting — that is what §2 is for.
3. **THE CENSUS BACK INTO THE BOARD.** Souls are a house's weight in every 4X;
   here rival houses have `power` and `regions` but no souls. Design: give the
   board's houses a `souls` that grows by the same hearth (`sinews.economySeason`
   is the anchor; a rival's "parcels" are `holdings.size`, its "whole plane" is
   holding every region of a plane), feed it into `power` at `souls / 10`, and
   put a SOULS column on HOUSES. **Symmetry rule**: the same `applyGrowth`
   for both sides, or do not do it.
4. **CITY RIGHTS.** A city (30 souls, a closed plane) should DO something a
   burgh does not: a charter (`charterOf` returns 3 = capital for a grown seat
   already — make it read the tier), an Assize sitting there (Election road),
   a second artificer (`SPECIALTY.rollSpecialty` with a different salt), a
   claim-weight bonus (+5 Acclamation per city, applied to rivals by rule 3).
   Anchor: `tickStores` after the hearth block; `myClaim` / `rivalClaim`.
5. **THE POWERGRAPH ON THE EXCHEQUER (v8.40 §4.4)** and a SOULS strip on the
   DEMESNE: `recordPower` keeps `powerHistory.seasons[]`; add `census` totals
   per season beside it and draw both as slim strips under HOUSES / TOWNS.
6. **SPOILS FROM EVERY HAND (v8.40 §4.5)**: `noteSpoil` at `wearItem`-from-pack
   (worn), the market's sell (sold), `dropLoot` (left), the rummage.
7. **A SECOND SEED, A SECOND ROAD (v8.40 §4.8)**: `--seed` sweeps of the ascent
   harness; assert one run sits the Seat by Conquest or Election.
8. **THE REST OF v8.30 §4**: halls of the profession slants; goods as carried
   inventory; `co_*` as the roster's save; morale as an Odin input; grain
   feeding garrisons (the hearth's `grain` is the natural hook: a garrison of
   20 should EAT the grain it settles behind); Lithology u5; `every`/`jitter`.
9. ~~**PLATE ART (heavy tier).**~~ **DONE this sitting**: three 1536×1024
   plates (counting-house, armoury, a walled town under a second plane) in
   the parchment-void-CRT idiom are in `live/steam-extra/plates/*.webp`
   (63 / 88 / 110 KB) and the manifest carries `plates.{exchequer,arsenal,
   demesne}` (`_out/plates_v850.py`; the PNG sources are keep-forever in
   `_out/plates_v850/`). `drawLedgerPlate` draws them at 14%. The lean itch
   and FULL zips stay without them by design; the Windows EXE and
   ARCHIVE_FULL carry them. Left for art: the DOMINION / STORES / HOUSE /
   MUSTER / BOARD / SUCCESSION / LINEAGE plates are still bare — the same
   recipe, one key each in `LEDGER_EMBLEM`-style lookups is NOT wired for
   them yet (`drawLedgerPlate` is only called by the three ledger pages).

---

## 5. Where everything is written

- `ROADMAP.md` — `### 2026-09-20 — v8.50` above v8.40.
- `_out/graft_demesne_v850.py` (+ `demesne_v850.js.txt`, the module as staged),
  `graft_planerow_v850.py`, `graft_fixture78_v850.py` (+ `census_harness_v850.mjs.txt`),
  `graft_moment_v850.py`, `bump_v850.py`, `sweep_v850.py`, `release_v850.py`,
  `roadmap_v850.py`.
- `_out/census_v850_*.txt`, `_out/ascent_v850_*.txt`, `_out/screens_v850_*.txt`,
  `_out/harness_sweep_v8_50.txt`, `_out/release_v850.log`, `_out/release-v8_50.sha256`.

---

## 6. v8.51 (quarter-sitting, same day) — THE SPINE

`live/src/spine.js` (pure): `PHASES` rider→seated→housed→assize→emperor→reign→the Edge with `nextStep(state)`; `MENU_SPEC` (every Civ-1 plate, key, tab, act, hover, and its plate FACE); `edgeSeason` — THE EDGE, the threat outside the Great Game: +1 pressure per closed plane once housed, +2 on the Seat; answered by garrisons of 20 on closed planes, a campaign order (4), sworn lords (1); at 12 THE UNMAKING is said (`war-declared`). Wired: `game.edgePressure` moves in `tickStores` after the hearth and rides the save; `drawPlateFace` gives all ten pages a face from the three paintings (hue-rotate + mirror); the HOUSE drop ends with NOW / next step. Doc: `docs/CIV1_MENUS_AND_THE_REST.md` (the full menu table, what is list vs ledger, the Edge design incl. the unbuilt consequence at 12). Grafts: `_out/graft_spine_v851.py`, the drop-order fix moved NOW to the END of the HOUSE drop (fixture 66f keys drop rows by number). Screens harness green after; ascent/census not rerun for v8.51 — run them first.
