# CLAUDE BREADCRUMB — v8.72 (2026-10-13)

After `docs/CLAUDE_BREADCRUMB_v8_71.md` and `_v8_70.md`. First sitting of a
multi-sitting push: *"fully implementing the remaining missing pieces of the
great game … polyitch and polyasset sweeps to hook up all remaining civ1-style
menus across the top."*

## 0. The question Douglas asked, answered

> "the towns don't seem to generate any resources or operate at a loss … is it
> commonsense negative flow from draw by their retainers OR … their resource
> generation from artisans or mines or resource tiles, are all zero because it
> doesnt even exist yet. in the latter case if it's true, completely fix that"

**It was the latter**, measured with `_out/probe_economy_v872.mjs` on a
mid-game house (a parcel, five towns):

| What | v8.71 | Why |
|---|---|---|
| A client town's season | **¤1**, almost no goods | `c.population` was only written when the DOMINION page drew (`refreshClientSouls`); the season priced every town at ONE soul |
| A taken house town's souls | 1–4 | `townPopulation` counts from one; the rival board prices a town at 10 (a seat 18). The walk-in town is drawn as a SEAT. |
| The ground around a town | nothing | the March painted every tile to its nearest town since v2.49 — a colour, never a yield |
| A mine on the March | essence, once | never a season's income |
| Surplus grain/iron/salt | piled up forever | the stores had no market |
| The projection | every wage | payday lets most retainers forgive their wage (MOTIVE.forgives); the EXCHEQUER charged them all — the page read redder than the season |

## 1. What was built

- **`live/src/townworks.js`** (pure, self-check) — Civilization's city
  radius. A town works its **fat cross** (20 tiles), one tile per soul, in a
  fixed order (road, ford, plains, water, hills, mountain, scrub, sand,
  forest, swamp); the centre always; a tile belongs to the NEAREST town (ties
  to the earlier); a **mine / harbour / stud / shrine** within 3 on its ground
  pays every season (a mine whose essence was taken still yields its ore).
  The Unmaking's tiles make nothing. A town never surveyed (every rival town,
  a deep town, an old row) works its setting's **typical ground**
  (`DEFAULT_GROUND`) — the same rule on both sides of the board. A deep town
  works no fields (Douglas's open/deep split: `country.js` holds it).
- **`country.townYield`** = the town's own dues + **half** its works
  (`WORKS_SHARE`; a town keeps the rest, as a parcel keeps its share by
  tenure). `SOULS_BY_SIZE` = hamlet/chapter 4 · town 10 · seat 18 — the board's
  existing scale, now the player's too (a house town ■ is a town).
- **`live/src/factor.js`** (pure, self-check) — the house factor sells HALF of
  grain/iron/salt above a **reserve of four seasons of upkeep** (floors 20/8/8)
  at ¤5/¤15/¤15 per ten. Remounts and parchment are never sold.
- **game.js** — `refreshClientSouls` (board scale + growth; surveys each
  town's ground off its own map by its v8.71 key), `seasonFlow()` (THE
  projection: remit + towns + factor − wages ASKED), `forgivesWage` (payday's
  own MOTIVE call), tickStores counts souls first and runs the factor; the
  walk-in town reads the roll's number.
- **The plates:** EXCHEQUER — VASSALS rows price each town with its ground
  (hover: souls, the tiles it works, surveyed or typical); UPKEEP has an ASKS
  column; the statement includes the factor and says "N in wages asked (M more
  forgiven…)"; the net is the season's. STORES — the coin row is IN and OUT
  (it said "-0" while the season took every wage); commodity rows show the
  factor's sale and reserve. The drops say the same.
- **Tuning, from the probe:** five Reach/open towns ≈ **¤48** a season + the
  factor ≈ ¤16 + a parcel ≈ ¤7 → about **+¤70**, which carries ~a dozen
  mid-rank hires (wages 4/6/10). Forty armigers run red, and the page says the
  red is wages. Before the halving, five towns paid ¤86 — enough for thirty men.

## 2. The bar: SUCCESSION and LINEAGE are ledger plates (all eleven now)

- **`successionplate.js`** — ROADS · CLAIMANTS · COALITION · PRESS. The game's
  own `myClaim / rivalClaims / myCoalition` and interregnum.js's weighing. The
  coalition is listed **in full** (the old page clamped at six, "and N more").
  PRESS lists the three rules, met or short-by, the nearest way, and a
  PRESS THE CLAIM row (Enter presses when the Seat is open and a rule is met).
  V still opens the Assize's own modal.
- **`lineageplate.js`** — TREE (the diagram, exactly as before, under the tab
  strip) · HOUSES (generation, power, of, wed to, heirs, blood to you — hover
  names the chain) · BONDS (every edge, the retainer's dotted line named).
  Early worlds record no descent, and the plate says so rather than invent it.
- LEDGERS registry, drops with a door to each tab, row actions, emblems.

## 3. The sweeps

- **polyitch — `zig/works.zig`** (the 8th Zig unit; comptime fat cross and
  yield tables, EnumArray yields, saturating adds, no allocator). 10 `tw_*`
  exports in `live/polyitch/pkg-zig/zig_module.wasm` (139 → 149 exports; the
  rebuild was first proven to reproduce the shipped 139 exactly:
  `zig build-exe main.zig -target wasm32-freestanding -fno-entry -rdynamic
  -O ReleaseSmall`). `townworks.surveyViaZig / worksViaZig` drive it; the game
  surveys through it when loaded (`surveyClientGround`), JS answering
  otherwise. **`tools/works_parity.mjs`: 4,000 random surveys and 12,072 works
  agree.** gates/terrain/lattice/town/surveyor parity re-run green on the
  rebuilt module.
- **polyasset — the two missing ledger emblems** `ledger-succession.svg`
  (a crown over four roads) and `ledger-lineage.svg` (a roll of descent with
  the dotted line), house 24px vector style, in `gen-art-manifest.js`. Sources
  in `_out/emblems_v872/`.

## 3b. A v8.70 defect the battery caught: the fringe made pockets

`sections_harness` 3 failed about one run in five ("8 of 32 gates cannot be
reached"). `_out/probe_gates_v872.mjs` found the world: the rider began in a
**9-tile sealed pocket** of a maze section bordering open country on two
sides. v8.70's `thinCaveFringe` opened wall tiles at random toward the open
country; one opened in mid-rock was a sealed cell, and the start could land
in it. Now an opened tile stays open only if it joins the cave's own floor
(a flood from the pre-thinning floor); stranded ones go back to rock, after
the RNG stream is spent, so the rest of the section is unchanged. country.js
self-check holds it ("the fringe left N floor tile(s) in sealed pockets");
60 probed worlds and 12 straight sections runs green.

## 3c. The vault

The two emblems live in `assets/gen/`, which the Atelier Vault packs:
`python live/tools/pack_gen_vault.py` (2,545 → 2,547 members, verified pixel-
identical; vault_harness green). Any new file in `assets/gen/` needs this.

## 4. Proof

`tools/economy_harness.mjs` (new): souls counted by the season itself; five
towns pay (¤50 vs v8.71's ¤5); every town surveyed; a worked-out mine pays its
ore every season; the Unmaking lowers a town's works; the factor sells what
the plates projected; **the purse moves exactly what the EXCHEQUER projected**
(payday + tickStores, with forgiven wages); UPKEEP's ASKS; the STORES coin row
nets the season; forty armigers run red; a rival town paid by the same
townYield, works and all; every tab of SUCCESSION/LINEAGE/EXCHEQUER/STORES/
DOMINION/DEMESNE draws and its drop is full. Run on three worlds, green.
`country_harness` §3 now prices the town from its refreshed row.

## 5. Next sittings (the rest of the push)

1. **Artisans.** `h.specialty` (an artificer on a parcel) and townground's
   PROFESSIONS (a town's slant and tier) are data with no season — make an
   artificer town produce its craft's goods / sell at the factor, and the
   ARSENAL's artificers row show it.
2. **The player's say over the works** — a Civ-1 city screen for a client
   town: which tiles it works (food/trade emphasis), from the DOMINION towns
   tab.
3. **Rival houses as the cities of the open country** (v8.70 §7), now that
   their towns earn by the same works.
4. **Deep-town goods as carried trade** (v8.70 §7) — the factor is the
   natural buyer.
5. **The budget tool counting FULL's sidecar** (v8.71 §3).
6. A Zig twin for `factor.factorSale` if a sweep wants one (small; integer).
