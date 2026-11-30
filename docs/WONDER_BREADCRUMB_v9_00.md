# WONDER BREADCRUMB — v9.00 (2026-10-13)

After `docs/WONDER_BREADCRUMB_v8_85.md`. Version step: 8.85 → 9.00
(+0.15 — two systems: halls you can use, and the board trading against
you on the same spread; Douglas asked for 50% more intensity and the
hammer-blows).

## 1. Profession halls work (WP3 remainder)

Every slanted town's hall now has a door on the city screen — H, with a
pill and a HALL ledger line, once a season per town, for coin:

- bardic town: *hear the songs* (¤6) — the rider mended 5.
- chirurgeons' town: *the chirurgeons' care* (¤10) — mended 12.
- cavalier school: *drills at the yard* (¤8) — +8 xp.
- smiths' town: *raise the workshop a grade* (¤20) — through
  `applyGreat`'s own road.
- the five mage towers: *a lesson of the tower* (¤8) — +4 essence.

`cityhall.hallActionOf` is the pure descriptor; the second H in a season
is refused with the reason. Proved through the real key in
economy_harness §13.

## 2. Rival houses run carried-trade circuits (Great Game wire)

`carried.rivalCircuit` — a house holding two or more regions runs its
own train between them on the rider's own `priceAt` spread (one rule,
both sides, Aura's symmetry). `sinews.seasonAccount` banks the profit
in the chest, keeps `trade`/`tradeTotal` on the lord, and the standings
line now names it (`· trade ¤14`). Proved in economy_harness §13: a
three-region house's chest holds its trade after the account.

## 3. Proof and delivery

Grafts: `_out/graft_hallsandcircuits_v900.py`. selfcheck, economy
(§11–13), greatgame and screens harnesses all exit 0 before shipping;
full battery, zips, EXE, portable, asar, depot and SHA receipt run in
house order — results in §4 once stamped.
