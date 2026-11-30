# CLAUDE BREADCRUMB — v11.47: The Wrights

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_46.md`

## Douglas's asks (this session)

- "continue on the still-to-do you show": rival houses' heirs, a direct ride under a Bloodwrit, long names on the houses' tree, the comrade road without land.
- "just as we created caravans, create worker units for improving tiles and building roads … consult civilizations 1-7 as well as colonization … but change everything to the plot of this game."
- A playtester: the X on the Emperors list (reached from an accession bulletin) did not close it; ESC was needed. Fix it on every way in.

## THE WRIGHTS (`live/src/wrights.js`, `_out/graft_wrights_v1147.py` + `_townworks`, `_fixes`, `_marks`)

**What each old game lent:**
- Civ I–III: a worker raised at a city; irrigation growing into farmland; roads.
- Civ IV: the cottage that grows while held.
- Civ V–VI: pastures, mines, lumber mills; limited charges; the military engineer who alone lays heavy roads.
- Civ VII: no workers for the computer; settlements improve a tile as they grow.
- Colonization: tools spent per job; the hardy pioneer; clearing forest for lumber sent home.

These were checked against the sources listed in the 11.47 roadmap entry and the session.

- **Hedgewrights**: raised at your town's gate (24 coin, 4 iron of tools). **Waywardens**: rung 3+, 40 coin, 6 iron, twice as quick; they alone pave, ward and drain. At most 2 bands a town and 6 a house.
- **The chain**: furrow → water-meadow; hearth-croft → hamlet → village → market-town; paddock → stud-run; woodward's lodge → sawhall (or fell for a load home); shaft → deep gallery; salt-pan → brine-works; reed-beds → scriveners' fen (or drain to plains).
- **The ways**: track → paved way → warded way. A way costs one step (a bridge over a ford included). **The warded way** costs 6 essence; the Unmaking does not take it, and a rider standing on it is not caught.
- **Growth**: by seasons while the tile lies in any town's fat cross. Civ IV grew only worked tiles; this is the simpler rule, stated.
- **Charges** (set at the gate): improve (by the town's focus, then ways), ways, ward, clear.
- **Rival towns** improve one tile a season (a coin flip), paid from their house's chest (12), by the same `applyJob`.
- **Yields**: `townworks.surveyGround` counts compound tiles (`plains+furrow1~2`); `worksOf` pays base plus improvement plus way, improved ground before bare. **The Zig twin steps aside** for improved ground (JS is the authority), so works parity still holds on bare ground.
- Saved: `march.works` and `workSeasons` in the March book; the bands in the run (`WRIGHTS.serializeBands`).

## The owed list

- **The direct ride under a Bloodwrit**: Customs page, **R**, once a season. `greatgame.writField` builds the same armies, edges, supply and morale as `seize`, seeded by its own hash. Carry it and keep it, and the house yields a parcel, witnessed under the writ.
- **Rival houses' heirs**: `game.heirOfHouse` computes the very person `succeedHouseHead` will forge (same seed), so the name on the roll succeeds. LINEAGE HOUSES has an HEIR column (the old HEIRS count is now CADETS).
- **Long names**: the houses' tree names are set in Georgia 11px.
- **The comrade road without land**: `tickStores` runs `landlessFamilySeason` (marriage tick, heirs, family) before its early return.

## The Emperors list's X (`_out/graft_emperors_closex_v1147.py`, `_hits`)

There were two faults in series, both measured by `tools/closex_harness.mjs`:
1. The end of the plane render keeps only the pause sheet's own hits in the paused state (v10.96), which dropped the X's `Escape` hit every frame.
2. A paused click was always Enter.

Now the hit is kept while the list is open, and a click on it sends Escape, from the accession bulletin and every other way in (House and Customs pages included). With nothing open, a click where the X stood arms nothing.

## Measured on the way

- `caravans.routeOn` answers `[x, y]` pairs: no band ever laid a track until the route was normalised (harness §5).
- A rival town's coin flip hashed `_season`, which turns only with the calendar: every board season flipped the same coin. Each March now counts its own `workSeasons` (harness §8).
- Marks were too small at the March's full view (looked at: `_out/shots-v1147-wrights/crop-home.png`), so they are a third larger.

## Owed

- Workers can't yet be ordered to a single tile by hand (only by charge); a "work this square" key at LOOK would do it.
- Improvements grow on held ground, not only worked tiles.
- No pillage yet: an army or nest crossing improved ground leaves it whole.
- The rival town's improvements are balanced-focus only.

## V1147_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 06:34 by `tools/ship.sh 11.47`. Battery `_out/battery-v1147` 124 ok / 0 not (the first run, kept as `battery-v1147-shape-fail`, caught `drawWorks` declared twice: the March overlay had the wonders panel's name and never ran; renamed drawMarchWorks and looked at again). Probe `11.47.0`; receipt `_out/release-v11_47.sha256`. Nothing uploaded; the root stayed ASCII.
