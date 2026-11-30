# WONDER BREADCRUMB — v8.85 (2026-10-13)

After `docs/WONDER_BREADCRUMB_v8_75.md`. Version step: 8.75 → 8.85
(+0.10 — a new economy with its own module, city keys, page and save;
Douglas: "don't be shy about incrementing greater than 0.01").

## 1. WP2 — carried trade (`live/src/carried.js`)

Goods as carried inventory, per Aura v8.30 §4.2. A trade good is a store
kind carried as cargo in the rider's train (`this.carried`, cap 6):

- Each town sells what its industry makes (`country.industryFor`: open
  farms, deep niches, Reach markets) at the producer's price.
- `carried.priceAt(town, store)` is the one market price: made here
  0.6× worth, a side trade at worth, scarce here 1.7× worth. The city
  page quotes it, the T (buy) and Y (sell) keys charge it.
- Buy slag-glass iron at a furnace town for ¤6, sell it in an open
  farming town at ¤16 — proved in the harness through the real keys.
- The train is in the save (`serializeRun`/`deserializeRun`).
- `townYield` untouched: carried trade is the rider's venture on top of
  the towns' dues, so projection-is-booking is not in play. Rival towns
  still price by the same yield; a rival carried-trade circuit is the
  natural next wire (Great Game: houses already run factors).

Graft: `_out/graft_carriedtrade_v885.py`. Durable proof:
economy_harness §12 (self-check, buy at producer price, sell at scarcity
price, save payload) — all ok; §11's slanted specialists still pass.
screens_harness failed once on a mounted-follower plate (66y) and
passed two reruns clean — intermittent, recorded not chased.
`verify_js` still exits 1 on the pre-existing unused-import list only.

## 2. Delivery

Battery, zips, EXE, depot and receipt as per the house recipe; see the
delivery addendum below once run.
