# CLAUDE BREADCRUMB — v8.73 (2026-10-13)

After `docs/CLAUDE_BREADCRUMB_v8_72.md` (read that first: the town works, the
factor, the projection, the SUCCESSION/LINEAGE plates, the Zig works twin).

## 0. What Douglas said, playing v8.72

> "we're pulling positive flow correctly in balance once we have towns in 8.72
> but the far-left of the Exchequer still has blank in "1" … and in the
> "remitted a season" … it says "ten towns" for 10 positive gold per turn yet i
> have … only 2 or 3"

> "in the upper right wouldnt it be cool … if you hover on the icon to the left
> of the number indicating increase or decrease/round you can see which towns
> are supplying from their surround's contributing tiles and how much, like a
> breakdown. please create that hover interface and therefore any game
> mechanics feeding those results if theyre not wired"

## 1. EXCHEQUER tab 1 is every source

INCOME listed PARCELS only — a house living on its towns saw a blank first
page. `exchequer.townIncomeRows` / `factorIncomeRow`: a row per town (MADE =
its dues + its whole works, TO YOU = what it sends, KEPT = the half of its
works it keeps) and the factor's sale, under the parcels. Display only — the
statement still sums each source once. `exchequerData().income` feeds the tab;
hover cards for both kinds; Enter on a town opens VASSALS, on the factor
STORES.

## 2. "¤10 towns" was ten coin, read as ten towns

The drop said `¤50 · ¤10 towns`. It now reads COMES IN A SEASON ¤50 / of it,
from 3 towns ¤31 / of it, from your parcels ¤19. The statement says "(41 of it
from 5 towns)" and "Your towns send …" when there is no parcel.

## 3. The bar: each store says its season, and a hover breaks it down

- Every store in the top-right strip shows its stock AND its change over the
  coming season (green/red), and the purse (¤) joins the strip with its net.
  `barSeasonNet()` reads `seasonFlow()` (cached 0.5 s).
- Hover the icon/number: `seasonbreakdown.breakdown(k, parts)` (pure,
  self-check) — each parcel; each town with its own trade and **its ground**:
  "its ground makes 17 (centre 1, road ×3 3, plains ×6 12, water ×1 1), sends
  8" (the half it sends — WORKS_SHARE); public works; upkeep; the factor's
  sale; for coin, the wages asked and the wages forgiven. The lines add up to
  the number on the bar. Click opens STORES.
- **Mechanics fed:** a house with no ground has no stores season (tickStores
  returns early) — `seasonFlow` now says so (`hasGround`), so the bar never
  promises upkeep or a factor sale that will not happen.

## 4. Proof

economy_harness §9: tab 1 lists every town for a house with no parcel and they
sum to the towns' dues; the drop counts the towns; **the bar's numbers equal
what the season moved, for every store and the purse**; every hover card sums
to its bar number and names tiles; a hedge-rider's bar shows no stores season.

## 5. v8.72's desktop build (see ELECTRON_DESKTOP §the cut-off exe)

The v8.72 exe was rebuilt and verified; the cut-off first build is kept as
`.partial-FAILED`. v8.73 ships by the new rule: log to a file, exit tested,
`tools/check_portable.py` before the exe gets its name.

## 6. Next (unchanged from v8.72 §5)

Artisans with a season (h.specialty, townground PROFESSIONS); a Civ-1 city
screen for a client town's works; rival houses as the cities of the open
country; deep-town goods as carried trade; the budget tool counting FULL.
