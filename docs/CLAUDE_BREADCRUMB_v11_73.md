# CLAUDE BREADCRUMB — v11.73: The Nest's Own Men

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.72 (shipped, battery 151 / 0) · **Decisions:** `docs/DOUGLAS_DECISIONS_2026-10-22.md`

## What Douglas decided, and what 11.73 does with it

One graft (`_out/graft_v1173.py`) plus a harness fixture fix (`v1173b`).

- **The nest dice** (V1173_NEST_DICE, unittypes.js). His words: "1d3 randomness between these three tiers ad a super unlucky rare 4th tier of 40+3d8 per point", with the rare tier at 1 nest in 50.
  - `nestMenPerPoint(h)` gives 1d3 of 5, 8 or 15 men a point, and 40 + 3d8 for 1 nest in 50.
  - `game.nestMenPer(N)` reads the dice from the nest's own id and the run, so a nest keeps them for good and needs no save field.
  - `menOfNest(strength, perPoint)`. The band and storm lines name the nest's own men.
- **A nest's siege is the nest's own men** (V1173_NEST_SIEGE). It was the rider's whole house (8,538) against a stand-in house (1,743).
  - The nest now fields its warband (strength × its men a point), stamped to the head.
  - The rider brings what he has with him: his company's wings (`companyWings`), or, with no company, him and his column.
  - The road-clash path for a lopsided storm (`CARAVANS.lopsided`) is unchanged.
- **The siege clock is 600 s** (V1173_SIEGE_CLOCK; `siege.LIMIT`, was 300). `siege_harness`'s `fightOut` runs to 630.
- **The deeds, rescaled to today's board** (V1173_DEED_SCALE, greatgame.influence's TABLE).
  - Measured first with `_out/claude-v1173/probe_pace_v1173.mjs`, the 11.57 probe moved onto the game's own deed path (`boardDeed`). The old one called `influence` directly and never moved the rider.
  - A hard plane a season reached **238** by season 10 against a top house of 95; a plane a season reached **158** against 101.
  - Deed power ×0.4: clear 1, warden 3, stanchion 5, seal 12, jest 2, march 1; secret stays 1. Favour is unchanged.
  - A hard plane a season now comes to about 98 by season 10, beside the top house.

## Proof

`tools/v1173_harness.mjs` has 5 sections and is green:
- Over 5,000 nests: 1,646 at 5 a point, 1,646 at 8, 1,608 at 15, and 100 (1 in 50) at 40 + 3d8.
- A kraal of strength 10 at 5 a point fields its own 50. The rider brings his company of 2 (a fresh rider), not his house of 2,546.
- The clock is 600.
- The deeds read 1 / 3 / 5 / 12 / 2 / 1 / 1.

**`v1168_harness` §2 (fixed fixture).** Its ride round the scarp was laid on a nest's siege. With the rider's company now all he brings, that is a single company of two men, and the test's company never got in. §2 tests the ground, so it now lays an ordinary siege of a rival's fort: round the rock and inside in 6.0 s, at 1.20 paces a second on rock against 2.36 on open ground.

Also green: `siege`, `nests`, `casualties`, `v1167`, `v1170`, `rider_pace` and `world` harnesses, `selfcheck` and `scope_check`. Battery: `_out/battery-v1173`.

## For Douglas

- **A fresh rider at a nest has only his column now.** With a company of a handful against a warband of 40 to 375 (or a rare 1,000-plus), most early nest sieges will be lost if he storms without followers and muster. The lopsided check still sends a hopeless storm to the road clash. This is the decision as made; if early nests should be gentler, the dial is the rider's side (his garrison's nearest company, or a share of his house).

## Next

11.74: a rider who can be a woman, chosen at the start. Alongside it, the polyitch merge.
