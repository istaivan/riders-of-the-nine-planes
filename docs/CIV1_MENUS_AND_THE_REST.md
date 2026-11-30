# THE CIV-1 MENUS, COMPLETE — and the rest of the Great Game as one spine (v8.51)

*Aura (Fable), 2026-09-20. A quarter-sitting. Read after `AURA_BREADCRUMB_v8_50.md`.
The code of record is `live/src/spine.js`; this page is its prose.*

## 1. The bar, as it stands — every plate, every key, every mouse act

The bar exists from rung 2 and GROWS (`dominion.menusFor`). From the saddle `K`
opens it; a click on a tab drops its list (`▾`), a second click or the letter
opens the plate. Inside any plate the page owns the keyboard: `Esc`/`Backspace`
close, any plate letter switches, `C` orders a campaign, and the ledger plates
take `1–4`/`Tab` (sub-tab), a header click (sort; again flips), `S` (cycle sort),
`↑↓` (row), `Enter`/row-click (act), hover (card). Everything is a `menuHit`, so
click and key arrive at the same `onKey`.

| Plate | Key | Rung | Kind | Sub-tabs | Enter / click | Hover | Face (reuse) |
|---|---|---|---|---|---|---|---|
| DOMINION | K | 2 | list | — | a parcel row (v8.18 second line) | parcel | demesne plate |
| STORES | J | 2 | list | — | a work: build when the pool allows | store | exchequer, hue 40, mirrored |
| EXCHEQUER | X | 2 | ledger | INCOME·UPKEEP·VASSALS·HOUSES | parcel→DOMINION, house→BOARD, vassal→HOUSE, retainer→chain | every row/header | exchequer |
| ARSENAL | A | 2 | ledger | ARTIFICERS·SPOILS·UTILITY | artificer→DOMINION, utility→STORES | every row/header | arsenal |
| HOUSE | H | 3 | list | — | a lord’s housebook; **NOW / next step at the top of the drop (v8.51)** | chain | demesne, hue 200, mirrored |
| MUSTER | O | 3 | list | — | elevate / mount | force, mouths | arsenal, hue 150, mirrored |
| DEMESNE | E | 3 | ledger | PLANES·TOWNS·CENSUS·FRONTIER | plane/town→DOMINION, client→HOUSE, frontier→BOARD | every row/header | demesne |
| THE BOARD | G | 4 | list | — | a house’s sheet; the powergraph | power, disposition | demesne, hue 300 |
| SUCCESSION | V | 4 | pane | — | Enter presses **only when THE MOMENT says it carries** | roads, field, coalition | exchequer, hue 300 |
| LINEAGE | Y | 4 | tree | — | a person’s house | descent, the nephew | arsenal, hue 260 |

**What is still “list” and should become “ledger”** (one sitting each, by
breadcrumb v8.50 §2): DOMINION (rows already exist in `dominion.ledger`),
STORES (five rows + the works), HOUSE (chain rows), MUSTER (retainer rows —
the Exchequer’s UPKEEP is 80% of it), THE BOARD (`exchequer.houseRows` +
the powergraph strip). Converting one is: module with TABS/COLS/hoverFor,
a `LEDGERS` line, `<page>Data`, `draw<Page>Page`, fixture. The faces above
are drawn today for all ten pages by `drawPlateFace` — three paintings,
`ctx.filter = hue-rotate(…)` and a mirror give ten looks for zero bytes.

## 2. The spine — the rest of the game, in order

`spine.PHASES` is the ladder written once; `nextStep(state)` is the one line
the player needs (now at the top of the HOUSE drop; put it on the HUD next).

| Phase | Wants | The next step (what the game says) |
|---|---|---|
| rider | a first parcel | the hall grants one; the Lists win one |
| seated | a house (3 parcels, or 2 + a sworn town) | garrison, fold conquests, read EXCHEQUER |
| housed | the Assize (5 & 66 / 3 & 44) | grow towns (DEMESNE), swear a lord, campaigns; a third of a plane lets a burgh stand |
| assize | a road at 90 **and the weighing to carry** | press only at THE MOMENT |
| emperor | keep the Seat eight seasons | rivals press (coronation.js); close a plane for a city; the Edge watches |
| reign | the Edge answered | garrisons / order / lords hold it |
| edge | — | three seasons unanswered on a plane and it is unmade for everyone |

## 3. Outside the Great Game — THE EDGE (wired this sitting, cheaply)

Not a house. One number, `game.edgePressure` (saved), moved once a season in
`tickStores` by `spine.edgeSeason`:

```
wakes   +1 per CLOSED plane once housed, +2 more while you sit the Seat
answers −1 per 20 garrison on closed planes, −4 a campaign order, −1 a sworn lord
says    'presses' when it rises; 'held' when pushed back; at 12 THE UNMAKING (war-declared)
```

It re-uses the objects the game already has as its answers, so nothing new
is charged and the Exchequer/Demesne already show the means. **Not yet
built, designed:** the consequence at 12 for three seasons — `loseParcel` on
the closed plane and `greatGame.claimed.delete` for every house there (the
plane leaves the board for everyone; symmetry rule); an EDGE row on THE BOARD
(`kind: 'edge'`, power = pressure × 8, standing “outside”) so the coalition
arithmetic can weigh it as the common enemy (`coalitionAgainst` with a field
that includes it lowers every house’s weight against you — the late-game
relief valve); a MARCHES plate (rung 5: WATCH · ANSWER · TREATY) by §2 of
the v8.50 breadcrumb; the Edge’s riders as March encounters (re-use
`bosses.js` ‘regrow’ quirk foes with the umbra palette — a hue shift, no art).

## 4. Asset re-use rules used here

- Paintings: 3 files → 10 faces (hue-rotate, saturate 0.8, mirror). Adding a
  page costs one line in `spine.MENU_SPEC`.
- Sounds: `war-declared` is the Edge; `town-grow`/`town-wane` are the same
  chord up and down; `demesne-open` is `ledger-open` with a paper noise. Prefer
  a new `case` that re-uses tones over a new sample.
- Emblems: one SVG per plate, 24px; a new one is ~600 bytes.

## 5. Proofs

`spine.selfCheck()` (unique keys, no plate-key collisions, every page has a
face, phases and the Edge arithmetic); selfcheck.mjs discovers it. Fixtures
77/78 still draw every page (faces are a courtesy under try/finally).
