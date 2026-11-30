# AURA BREADCRUMB — Riders of the Nine Planes, v8.60 (the ground, said on the bar)

*Aura (Fable), 2026-10-12/13. Read after `AURA_BREADCRUMB_v8_50.md`. The v8.60 plan
Antigravity staged (`AURA_BREADCRUMB_v8_60.md`, same folder) was read in full and
**partly executed, partly refused** — see §3. Code of record: `live/src/game.js`,
`live/src/dominionplate.js` (new), `live/src/demesne.js`, `live/src/dominion.js`,
`tools/screens_harness.mjs` (fixture 79), `tools/linecount.py`.*

---

## 1. The complaint, and the root cause

**Complaint.** A rider rises from cavalier to lord, takes a town or a parcel, and the
Civ-1 bar across the top of the playfield does not acknowledge the territory at all.

**Root cause (two halves, both verified in the live code, not guessed):**

1. `drawDominionBar` (game.js) drew **only the tab labels on the left and the five stores
   on the right**. Nothing on the bar itself ever changed when a holding or a town was
   gained. The bar is 20 px tall (not 42 as the staged plan assumed).
2. `detectRung` (ascent.js) lifts a rider to *seated* (rung 2, the bar appears) on **one
   client town alone** — `(ascent.clients || []).length >= 1` — but the legacy DOMINION
   plate listed **`ascent.holdings` only**. So the first lord-by-town opened DOMINION and
   read *"Nothing is entered against your name."* Client towns were visible only on
   EXCHEQUER › VASSALS and DEMESNE › TOWNS (rung 3), which a new lord has not reached.

**Orphan audit** (import graph of all 90 `live/src/*.js`): nothing lost. Every module is
imported; only `planesHeld` and `isStanchiar` are imported-but-unused in game.js. The gap
was **wiring to the interface**, not missing or orphaned systems.

## 2. What v8.60 ships

| Piece | Where | What |
|---|---|---|
| **Territory ribbon** | `drawDominionBar`, between the tabs and the stores | `14 souls · 2 parcels, 1 town · 2/9 of 2 planes` and, at the Assize, `· power 70 #1`. Pieces drop from the right as the bar narrows; when the *places* would be cut, every piece switches to its `short` twin (`75 souls · 5p 1t`). Never collides with the stores (probed at 1024/1280/1920 × seated/housed/assize/emperor). Flashes gold for 2.5 s when the count of places changes. Click = drops the DOMINION list. State for harnesses on `game._ribbon = {parts, shown, text, left, right}`. |
| **DOMINION as a LEDGERS plate** | `live/src/dominionplate.js`; `LEDGERS.dominion` (prefix `do`, sound `ledger-open`) | Tabs `1 PARCELS · 2 TOWNS · 3 YIELD · 4 WATCH`. Row kinds `holding`, `clienttown`, `yield`, `watch` (unique across plates; `ledgerAct` dispatches on kind). Enter: parcel → DEMESNE › TOWNS (if rung ≥ 3), town → EXCHEQUER › VASSALS, yield → STORES, watch → MUSTER. Footer keeps the legacy coin/strongbox/works line and the `C` campaign line. Every row/header registers through `ledgerHit` (the v3.74 "looks clickable, is not" trap). |
| **Client-town souls** | `game.refreshClientSouls()`; `ascent.clients[i].founded/garrison` (stamped at `clients.push`) | Derived by `town.js townPopulation` from the client's refounding season, its watch and `DEMESNE.holdBonus` of the plane — written to `c.population` so DEMESNE › TOWNS and the bar agree. Old saves without `founded` count from now (≥ 1 soul). `dominion.populationOf` remains the **sole** holding-population authority; this touches client rows only. |
| **The drop** | `dropItemsFor('dominion')` | Up to 4 parcels (`souls · n/9`), up to 3 towns, `YOUR GROUND`, `PLANES`, `YIELD A SEASON` — each a door to its tab. |
| **Emblems** | `live/assets/gen/ledger-{dominion,stores,house,muster,board}.svg`, manifest, `LEDGER_EMBLEM` | Vault repacked: **2,545 members**. |
| **Trap 0** | `tools/domstub.mjs` `hasFocus: () => true`; game.js:795 guarded | Unblocked every harness. |
| **Fixture 79** | `tools/screens_harness.mjs` | 10 gates: module self-check; landless rider → no ribbon; **town alone → bar says `1 soul · 1 town`, DOMINION opens, TOWNS lists it, hover, Enter → EXCHEQUER/vassals**; two parcels → ribbon souls == Σ populationOf; all four tabs through the registry (hits `do:tab/sort/row`), sort, walk, hover, drop, Enter → DEMESNE/towns; other plates still draw. |
| **linecount optimizer** | `tools/linecount.py gather()` | `count()` read every file in full *before* checking the extension: 14 keep-forever `.exe` in the root (7.0 GB) + 650 MB mp3 + 700 wasm = **7.9 GB read to count 17 MB of source, twice** → 12 min. Now relevance is decided before the open. 12 min → ~20 s (the rest is interpreter start + the 1.15 MB ROADMAP rewrite). Duplicate content is *not* a factor: 20 identical files, 1.7 MB. |

**Proof on the shipped tree:** 90 module self-checks 0 failing · screens harness 79 fixtures
green · census 15/15 · ascent reaches Emperor (season 26, seed 8840) · vault 2,545 members
byte-identical. Fixture 76's sheet line is **seed-random** (the sergeant's folk name differs
per process) and flaked once; it is not a regression.

## 3. What the staged v8.60 plan got wrong (and why it was not run verbatim)

- **`graft_topbar_v860.py` / `calculateFactionPower`** would have **overwritten
  `greatGame.playerLord.power` every season with a formula**. Power in this game is an
  *event-driven ledger* moved symmetrically for player and rivals by greatgame.js /
  sinews.js (`lord.power += …` at ~40 sites). Overwriting the player's copy breaks the
  CRITICAL symmetry rule (Acclamation, claim weight, coalition, Emperor eligibility).
  **Refused.** The ribbon reads `housebook.playerPower()` (display aggregate) and never writes.
- **`dominion_v860.js.txt`** had a hard `ReferenceError` (`cultureRung` vs `cultRung`),
  looked up `h.id`/`h.name` (holdings have `designation`), fabricated regions, mana
  spheres and corruption from the array index, and returned hover as a string (plates
  use arrays). **Replaced** by `dominionplate.js`, real data only.
- **`graft_plates_v860.py`** re-registered LEDGERS but never rewired `drawDominionPage`,
  and renamed the live `dm` prefix (fixture 78 keys on `dm:`). **Not run.** The staged
  STORES/HOUSE/MUSTER/BOARD modules were not installed — same fabricated-data pattern;
  those plates stay legacy and still show their real numbers.
- Bar height 42 px, `ascent.closedPlanes`, `this.dominion().ledger.coin` as net coin,
  `game.js:28728` line anchors — all wrong against the live file. Anchors in the real
  grafts are exact-text, asserted `count == 1`, idempotent.
- The breadcrumb's harness line `node --import ./tools/ascent_harness.mjs …` is wrong;
  use `--import ./tools/register_hooks.mjs` for every harness.

## 4. Runbook (exact-match grafts, idempotent; mirrored to `_out/`)

```
python _out/graft_domstub_v860.py      # Trap 0
python _out/graft_emblems_v860.py      # 5 SVGs + manifest + LEDGER_EMBLEM (needs _out/emblems/)
python _out/graft_dominion_v860.py     # module + registry + ribbon + drop + ledgerAct + fixture 79
python _out/graft_linecount_v860.py    # the optimizer
python live/tools/pack_gen_vault.py    # vault after any new gen asset
node --import ./tools/register_hooks.mjs tools/selfcheck.mjs
node --import ./tools/register_hooks.mjs tools/screens_harness.mjs
node --import ./tools/register_hooks.mjs tools/census_harness.mjs
node --import ./tools/register_hooks.mjs tools/ascent_harness.mjs
node --import ./tools/register_hooks.mjs tools/vault_harness.mjs
python _out/bump_v860.py && python tools/linecount.py && python tools/package_zips.py
```
`graft_dominion_v860.py` rebuilds from a pristine game.js (`_out/game_js_pre_v860.bak`
is the v8.52+Trap0 base). The Aura text tool refuses `.js/.mjs`: stage as `.txt`, graft copies.

## 5. Open board (carried)

- STORES / HOUSE / MUSTER / BOARD still legacy-drawn (real data, not sortable). The
  7-step registry recipe in game.js above `LEDGERS` is the path; `dominionplate.js` is
  the template (pure rows + COLS summing to 1 ± 0.02 + hoverFor arrays + unique kinds).
- v8.40 §4.2 clientela chain; v8.51 Edge consequence at pressure 12; MARCHES plate.
- Heavy-tier plate art exists for exchequer/arsenal/demesne only; dominion wears the
  v8.51 face (`drawPlateFace`) under its emblem.
- `look_harness` `/pit/i` → `\bpit\b`.
- The 14 root `.exe` files (7 GB) are what made every root-walking tool slow; any new
  tool that walks ROOT must filter by extension before opening.
