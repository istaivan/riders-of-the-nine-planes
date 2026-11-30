# AURA BREADCRUMB — Riders of the Nine Planes, after v8.40 (2026-09-20)

*Written by Aura (Fable) for whoever takes the game next — Opus, Claude Code,
Grok Build, Codex. Read `docs/AURA_BREADCRUMB_v8_30.md` first for the map of
the machine; this document is the delta and the board. Everything here is
true as of the v8.40 zips; digests in `_out/release-v8_40.sha256`.*

---

## 0. Prove it in five minutes

```
cd "D:\DPS Phaser Projects\Rider Of The Nine Planes"
node --import ./tools/register_hooks.mjs tools/selfcheck.mjs        # 87 module self-checks (exchequer, arsenal new)
node --import ./tools/register_hooks.mjs tools/screens_harness.mjs  # fixtures 1–77 (77 = the two plates)
node --import ./tools/register_hooks.mjs tools/ascent_harness.mjs   # THE ROAD TO EMPEROR, end to end (see §2)
python "D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes\Saved\.Aura\grafts\sweep_v840.py"   # or: _out/sweep_v840.py — all 38 gates
```

Every graft of this sitting is in `_out/graft_*_v840.py` (exact-match
`assert count == 1` scripts, the house pattern) and mirrored under the UE
project's `Saved/.Aura/grafts/`. The Windows cmd shell has no heredoc and
eats `| 0` — write scripts to disk, never inline them.

---

## 1. What v8.40 built (so you do not re-build it)

**Two plates on the Civ-1 bar, at the seat (rung 2):**

| Plate | Key | Sub-tabs (1–4, Tab) | Module | Reads |
|---|---|---|---|---|
| EXCHEQUER | `X` | INCOME · UPKEEP · VASSALS · HOUSES | `exchequer.js` | every parcel's made / garrison wages / remit / kept / strongbox / tenure; every retainer's rank, the wage `payday()` charges, force, force-per-coin, horse; client towns, sworn lords, plane tithes; every house's chest / income / upkeep / supply / morale / power |
| ARSENAL | `A` | ARTIFICERS · SPOILS · UTILITY | `arsenal.js` | every place that keeps an artificer (your parcels, the towns you walked into), grade, the one piece, its worth, the price to you, the cost to shoe the column; the spoils ledger (`game.spoils`, capped 80, saved); what each store becomes at a stated rate |

**The surface** (all in game.js, block above `drawDominionBar`): `ledgerState`,
`ledgerHit` (a `menuHit` + hover lines + an act), `ledgerRows`, `exchequerData`,
`arsenalData`, `noteSpoil`, `ledgerKey`, `ledgerAct`, `drawLedgerPlate`,
`drawLedgerTabs`, `drawLedgerTable`, `drawExchequerPage`, `drawArsenalPage`,
`drawLedgerHover`. Every header and row is a `menuHit` keyed `xq:…` / `ar:…`,
so a CLICK arrives at `ledgerKey` as that key through the existing pointer path
(`onPointerDown` → `menuKeyAt` → `onKey`). A header click sorts; again flips;
`S` cycles. `↑↓` walk rows (kept in view); `Enter` or a click acts (a parcel
opens DOMINION, a house THE BOARD, a utility STORES, a vassal HOUSE, a column
retainer the chain sheet). The hover card reads `_ledgerHoverKey` (set in
`onPointerMove`) and draws LAST (`drawLedgerHover` after `drawDominionPage`).
The drop menus (`dropItemsFor`) carry the treasury at a glance and a door to
each sub-tab. Sounds: `ledger-open`, `ledger-sort`, `ledger-row`,
`arsenal-open` (synth, in `SFX_EVENTS`). Emblems: `assets/gen/ledger-*.svg`
(in the manifest and the vault). Heavy plate art: `steam-extra/manifest.json`
`plates: { exchequer, arsenal }` is READ (`drawLedgerPlate`) but NOT YET
WRITTEN — no image exists; fetch-404 is the normal answer.

**The one rule the plate must never break:** `exchequer.paydayWage` IS
`payday()`'s line (`max(1, wage || 1 + rung)`). The ascent harness asserts the
UPKEEP tab's sum equals what payday charges. If payday changes, change both.

**The spoils ledger:** `noteSpoil(item, fate, where, who, coin)` is called at
`pickUpLoot` (packed) and `issueSpecialty` (issued / sold). NOT YET at
`wearItem` from the pack (worn), the market's sell (sold), or `dropLoot` left
behind (left) — §4.

**Breadcrumb v8.30 §4.4 closed:** the garrison shuffle's `followers` outcome
holds with `Σ max(4, followerForce/2)`, not `followers × 6`.

---

## 2. THE ROAD TO EMPEROR — proven, and two defects found on it

`tools/ascent_harness.mjs` drives the real `Game` from hedge-rider to the Seat
using only what play uses: the hall's grant (`grantParcel` → `adoptHolding`),
the season (`payday` → `tickStores` → `sinewsSeason` → `greatGame.step` →
`campaignSeason` → `noteRung`), a conquest every third season from the weakest
landed rival (`conquerFromHouse`), a campaign order when the purse allows
(`orderCampaign`), a sworn lord once housed (`greatGame.swearHouse` +
`ascent.swornLords`), and the claim (`myClaim` → `pressable` → a DRY
`pressClaim` → `pressTheClaim` only when it carries). At every rung it opens
every plate and every drop, reads the Exchequer, and checks the powergraph
grew a row.

Result at seed 8840: **seated s0 · housed s4 · Assize s7 · EMPEROR s18** by the
Acclamation road, one claim pressed, 6 conquests, 9 orders, 1 sworn lord.

Before the fixes below it stalled at the Assize for 48 seasons with power 357
and nine parcels, 28–34 claims pressed, all refused. Two defects, both against
the v4.70 doctrine *"the same arithmetic ranks the player's claim and every
rival's"*:

1. **Acclamation was asymmetric.** `interregnum.rivalClaim` reads a rival's
   renown off board power (`power × 6`, `deeds = power / 25`); `myClaim` read
   `this.renown()` (level, score, artifacts), which the board never fed. A
   power-215 house stood at Acclamation 1 against rivals at 96. FIX in
   `myClaim`: `renown = max(this.renown(), playerLord.power × 6)`, deeds
   `+ power / 25`. Your own deeds still count on top.
2. **The coalition bit only the player.** `rivalClaims` never set
   `coalitionWeight`, so a runaway rival stood uncontested while 24–26 houses
   (weight 100–150) came off you. FIX: each rival is weighed by
   `coalitionAgainst({ id, weight: weighClaim(scores) }, field + you)` and
   carries its `coalitionWeight` into `pressClaim`.

And one finding that is DESIGN, not defect: every refusal hardens the
coalition (`claimRefusals × 6`, `playerCoalition + 3`). Pressing the moment
the rule is met loses; pressing when the SUCCESSION plate's weighing carries
wins. The harness now plays it that way. **The SUCCESSION plate should say
this out loud** — §4.1.

---

## 3. Traps of this sitting

- `graft_game_v840.py`'s first pass missed three anchors by two spaces of
  indentation; the patcher now tolerates a 2-space dedent and skips files
  carrying the `v8.40` marker. Read anchors from the file, not from a tool
  that re-indents its output.
- The screens harness is `.mjs`; some readers refuse the extension. Use
  PowerShell `Get-Content` with an index range.
- New files under `assets/gen/` must be in `gen-art-manifest.js` (sorted) AND
  in the vault: run `python live/tools/pack_gen_vault.py` or
  `vault_harness` fails with "file(s) on disk that the vault does not hold".
- `tools/linecount.py` and the full sweep exceed a 120 s shell cap; run them
  detached (`start /b`) and poll the file they write.
- `dominion.MENUS` keys must stay unique; X and A were free. Inside a plate
  the page owns the keyboard, so `ledgerKey` runs BEFORE the MENUS lookup.

---

## 4. ROADMAPPED — named, designed, not built (Opus's board)

Ordered by Douglas's emphasis (strategy pathway first; assets last).

1. **The SUCCESSION plate says the moment.** It already draws the four roads;
   it should print the DRY verdict of `pressClaim(mine, rivals, coalition)`
   ("carries by 7 against House X" / "the heavier by 12 — wait") and the
   cost of a refusal, so the player learns what the harness learned.
   Anchor: `drawDominionPage` `'succession'` branch (~line 29500); `pressClaim`
   is pure. Acceptance: fixture — the page's text contains "carries" or
   "heavier" and matches `pressClaim().won`.
2. **Clientela on the Exchequer.** VASSALS lists towns, sworn lords and plane
   tithes. NOT YET: what each SWORN LORD's chain pays and costs (`chainOf(house
   .vassals)`, `greatgame.swearHouse`), the electors (`favour ≥ 6`) as a
   column with the quorum, and the tribute path (`payTribute`) as an act on
   the row. Design: a `lord` row's hover prints favour and whether they would
   vote; `Enter` on it opens the parley when the lord is on the plane.
3. **Wheeling and dealing at the season.** `greatgame.step` moves wars,
   pacts, escheats; nothing on the bar shows the LAST season's moves. Design: a
   `LEDGER OF THE SEASON` sub-tab on HOUSES listing `greatGame`'s last
   season lines (already pushed to the log) with the house rows they touched.
4. **The powergraph on the Exchequer.** `drawPowergraph` exists on THE BOARD;
   HOUSES should carry a slim strip of it (chest history per house is not kept
   — add `chestHistory` beside `powerHistory` in `tickStores`).
5. **Spoils from every hand.** `noteSpoil` at `wearItem`-from-pack (worn),
   the market's sell (sold, with the coin), `dropLoot` left (left), and the
   rummage (`R`). Ten lines each; `spoilsSummary` already sums the fates.
6. **The rest of v8.30 §4**: the halls of the profession slants; goods as
   carried inventory; `co_*` as the roster's save; morale as an Odin input;
   grain feeding garrisons; Lithology u5; the field's `every`/`jitter`.
7. **Plate art (heavy tier).** `drawLedgerPlate` reads
   `steam-extra/manifest.json` `plates.exchequer` / `plates.arsenal`; paint two
   1536×1024 counting-house / armoury plates in the parchment-void-CRT idiom,
   drop them in `steam-extra/plates/`, add the two keys. The lean itch zip
   stays without them by design.
8. **A second seed and a second road.** The ascent harness proves one seed by
   Acclamation. Add `--seed` sweeps (3–5 seeds) and assert at least one run
   sits the Seat by Conquest or Election, so no single road is the only door.

---

## 5. Where everything is written

- `ROADMAP.md` — `### 2026-09-20 — v8.40` above v8.30; the NEXT list at the tail.
- `_out/graft_exchequer_v840.py`, `graft_arsenal_v840.py`, `graft_game_v840.py`,
  `graft_arithmetic_v840.py`, `graft_moment_v840.py`, `graft_fixture77_v840.py`,
  `graft_ascent_harness_v840.py`, `bump_v840.py`, `release_v840.py`, `sweep_v840.py`,
  `diag_claim_v840.mjs` (the contest's inner numbers — rerun it before touching the roads).
- `_out/aura_ascent_1..3.txt` — the three runs of the ladder: stalled, stalled, sat.
- `_out/harness_sweep_v8_40.txt`, `_out/release_v840.log`, `_out/release-v8_40.sha256`.
