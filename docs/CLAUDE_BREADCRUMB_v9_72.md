# CLAUDE BREADCRUMB — v9.72 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_68.md`. Version step 9.68 → 9.72 (+0.04:
a small round that removes v9.68's first honest limit, plus two
roundings-out).

## CARAVANS ABROAD

v9.68's limit was that trains moved only on the March the rider was
riding. One left behind froze forever, and a wonder on another March could
not be sent a caravan.

- **Every train not on your March travels by days.**
  `caravans.etaDays` turns road into days (~16 tiles a day, at least one).
  A day passes for them at each March day (`endMarchDay` →
  `travelAbroad(1)`), and the rest at the season's turn (`worksSeason` →
  `travelAbroad(30)`). Arrival is the same `caravanArrives`: trade pays its
  house, and wonder-stone raises its work a season.
- **Your wonder on another March:** C in the Works now sends a caravan
  **abroad** (three days) instead of refusing. It meets the one raid rule
  once a trip on the way (`raidAbroad`), guarded by its own guards and your
  Couriers, with no rider alongside abroad. The news comes "from the road".
- **Rivals raising a wonder** send stone abroad some seasons (about one in
  three, seeded), a season faster on arrival, the same as yours.
- **Rounding out:** a reprisal column left on a March you've ridden off
  gives up instead of lingering in the save. A train arriving after its
  wonder already stands unloads into your stores and purse instead of
  losing its load.
- The save carries `eta` (additive).

## Proof

`tools/caravans_harness.mjs`, now 13 checks, three of them new:
- a train left on another March arrives after 4 days, and the column there
  gives up;
- an abroad caravan to a distant wonder arrives in 3 days (2 → 3);
- a late train unloads (iron 48 → 50, ¤194 → ¤200).

Battery `_out/battery-v972/SUMMARY`: **46 ok / 0 not**.

## Still not built

Relic races; a declared Great-Game war over a wonder; rival-on-rival raids
of trains abroad. Then WP4 rivals roster in the save, WP3 hall door, WP7
`mu_*`, WP8 sky data, relief extras.
