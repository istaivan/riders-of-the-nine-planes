# CLAUDE BREADCRUMB — v8.71 (2026-10-13)

After `docs/CLAUDE_BREADCRUMB_v8_70.md`. Read that first; this is a short patch on it.

## 0. What Douglas asked

> "address that a) we're capped at holding only 4 towns somehow? b) either
> overland areas are all still wrongly part of the Planar Reach, or that
> overland areas that are not of the Reach but part of a normal plane, are
> wrongly labeled the Reach. c) do the budget sweep"

## 1. (a) The four-town cap — two bugs, one wall

- **Every section of the Reach at one depth was the same map.** v3.78 filed the
  March book by region, but `enterMarch` still seeded the generator by depth
  alone (`runSeed + seedDepth*104729`). Ride a border on the Reach and you got a
  copy: the same rivers, the same 3–4 house towns ■ on the same squares.
- **A client town was recognised by its square.** `takeTown` asked
  `clients.some(c => c.x === site.x && c.y === site.y)`. The copy of a town you
  held was "already yours", so it hoisted your arms (liege `'you'`, +2 power) and
  never got a row. The roll — and everything that counts towns (DOMINION, the
  Exchequer, the rungs, the census) — topped out at however many distinct house
  town squares one map had: **four, at most.**
- **Fix.** The seed carries the region
  (`COUNTRY.countrySeed(runSeed + depth*104729, 'march:'+bookKey)`), so each
  Reach section is its own country. Every town and city is stamped with a
  `townKey` when its map is made — `<bookKey>@x,y` for a March or a plane's open
  country, `deep:<region>` for a deep town (as at v8.70). Client rows carry
  `key`, and `sameTown(c, site)` matches by key (a row from before keys falls
  back to the square). Shops and town plans read the same key (`townKey(o)`).
- **Old saves are squared on load.** `reconcileClients()` runs after the March
  book is restored: it stamps keys on every saved march, gives each pre-key row
  the key of its town, and **writes a row for every town under your arms that
  has none** — the towns the bug swallowed. Power is not touched: it was booked
  (+2) the day each came over. A town's shelves filed under the old depth key
  follow it to the new key.
- **A held town lost its arms on every load.** `packSite` stores a faction by
  id; `'you'` is not a chronicle house, so `restoreMarchBook` could not relink
  it and a held town came back with no faction (the hall read "empty", the realm
  paint forgot it). The reconcile relinks it to `playerHouse(ascent)`. The town's
  home house (`homeFaction`) now rides the save too (`homeFactionId`).
- **The holdings splash** clamped its parcel list at four (`slice(0, 4)`). It
  lists every parcel now, in columns when the roll is long, plus the town count.

## 2. (b) The open country said it was the Reach

v8.70's open country reused the March screen whole, so a plane's open section
was headed **THE INTERPLANAR MARCH** and "Ω leads down to …". The game data
was right (`m.country`, the plane's region, `planeId`); the words were not.
Now, in a plane's open country:

- heading `<PLANE NAME> — THE OPEN COUNTRY`, subtitle "↑ is the road up out of
  the plane · its edges are <plane>'s own sections";
- footer hint "↑ road up" where the March says "Ω descend" (`countryWords`);
- the save slot is labelled `<plane> — open country`, not "The March";
- `<` on the ↑ takes the road up (the March still "has no up");
- a dropped item stays "on the open ground" (no Unmaking there);
- the edge with no section beyond says "The plane ends here."

The Reach keeps all of its own words. The identical-copies bug in §1 is the
other half of "overland areas are all still the Reach": every Reach section
looked like every other.

## 3. (c) The budget sweep

`POLYASSET_PLAYBOOK` §Two tools, one file budget. `polyasset budget` reads the
web root — **465/1000 files, 258.4 MB/500 MB, comfortable** — but the Kind=HTML
`_FULL.zip` carries the source sidecar too and stood at **960/1000** at v8.70,
which the budget tool does not see. Read the packager before believing a
ceiling (the v8.07 lesson), so the sweep went to FULL's file list:

- `ue5/Content/RiderNinePlanes/ImportStaging/Polyasset/` — **64 files** that are
  `polyasset bridge` output (19 byte copies of polyasset ornaments, 45 PNG
  renders of `live/assets/*.webp` stills), staged for the UE5 import. They now
  ride ARCHIVE_FULL only (`package_zips.is_intermediate`, the same rule as the
  soundtrack's `content/` at v7.80). The Bridge manifest that names them stays
  in FULL; nothing is deleted from disk.
- `polyasset budget --write` refreshed the ROADMAP's POLYBUDGET block.
- Still open: the budget tool should count `_FULL.zip`'s sidecar, not only the
  web root — a tool change for `D:\DPS Polyasset UE5 Tool`, not made here.

## 4. Proof

`tools/country_harness.mjs` §10 (new): three Reach sections grow three
different maps; taking every house town across three Reach sections and a
plane's open country fills the roll with one row per town, each by its own
key; the save keeps them all, each still under your arms after the load; an
old save's two copies of one held town become two rows; the open country's
heading names its plane and the Reach keeps its own.

## 5. Open board (carried from v8.70 §7)

Rival houses as the cities of the open country they hold; deep-town goods as
carried trade; per-section cave seeds for maze sections; the budget tool
counting FULL.
