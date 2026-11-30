# CLAUDE BREADCRUMB — v11.69: The Garrison Answers

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.68 (`docs/CLAUDE_BREADCRUMB_v11_68.md`; shipped locally, `_out/release-v11_68.sha256`, battery 147 ok / 0 not)

## The brief

Douglas, after 11.68: "proceed as you suggest, and work all open item for 11.69, and do the 11.70 release cycle as well."

11.69 takes every item 11.68 left open (its breadcrumb, "Not done", and the ledger's 11.68 section), together with the last part of `melee-size-blind`. It leaves alone the decisions that are Douglas's (the nest siege's scale and the rest) and the older ledger lines that belong to other arcs.

## What 11.69 is

One graft for the game (`_out/graft_v1169.py`) and two for its harness (`v1169b`, `v1169c`).

- **A company's foe is the heaviest it touches** (V1169_HEAVIEST, battlefield.js). It used to be the last pairing in the field's loop order. Every foe in contact is now kept (`u._contacts`). `fieldcraft.moraleTick` sums the flank and rear blows, each weighed by its striker (V1168_REAR_WEIGHT) and each face capped at one full blow. With one foe the result is exactly as before. This closes `melee-size-blind`: the loss rate already read the smaller front, and the morale now reads every blow.
- **The press turns** (V1169_WHEEL). A company in melee turns toward its heaviest foe at `WHEEL.rate` 1.2 radians a second for a hundred men. It is slower by the square root of its men, clamped to 0.2–2.5. Struck from the side, in two seconds a company of 100 turned the full 90° and a block of 1,600 turned 34°. Before this, a company's heading changed only when it moved.
- **The garrison answers** (V1169_ANSWER, siege.js). For each enemy company inside the walls (round an end, or in at a breach, ladder or tower), the nearest garrison company that is inside, not fighting and not under a click goes at it, one to one. It is released when its quarry falls, breaks or is outside again. A click takes it back. The rule is the same for both sides. Under the scarp the wing came in at 18.6 s and a garrison company of 1,455 turned to it in the same step. siege_harness §5's defence holds (69 s).
- **Every walker keeps to its road** (V1169_WALK_ROUTE, game.js `walkStep`). Nest bands, wright bands (home and to a job) and a planar warp host now take the routed road's first step, and use the greedy step only where no road joins. Measured on 18 fresh Marches, walking from each place to a town a road reaches: the greedy step stalled on **79 of 492** walks (16%), and the routed walk arrived on all 492. The reprisal, bandit and rival-army hunts (V1168_HUNT_COMMIT) now share the same step.
- **The site reads** (V1169_SITE_READ, battlefield.js). The mire's mud ink is lifted (lift 0.56, an olive-brown). A drop beyond a wall's end shows `▼` (0x1F, unused by the field until now) in slate, one cell in three. At the field's camera the mere draws 1,638 mud cells against 8 on open ground, and the spur's drops draw 1,192 `▼` against none. Shots: `_out/shots-v1169` (spur `01`, mere `04`).
- **Help:** "the ground" row adds that a garrison turns a company to meet whoever gets inside.

## Proof

`tools/v1169_harness.mjs` has 7 sections and is green. Also green: `v1168`, `fieldcraft`, `field_schools`, `livebattle`, `v1120`, `siege`, `nests`, `caravans`, `wrights`, `works`, `town_walls` and `siege_plea` harnesses, `selfcheck` (169 module self-checks) and `scope_check`. Battery: `_out/battery-v1169`.

My harness had two fixture faults, measured with `_out/claude-v1169/probe_ab.mjs`:
- Setting a company's head-count by hand reads as a loss to `moraleTick`, which keeps `_menPrev`. The company broke and turned for home.
- A fresh March holds about one town, so §5 now walks every other place to the town.

## Not done, or for Douglas

- Douglas's calls, unchanged: the nest siege's scale; `polyitch -opus` in the canonical tool; the sound test's fallback in polyasset's template; the thoroughfare wavs; the deed table.
- The trade-train fallback (`stepToward` when a train has no route at all) is left as is: with no road, the routed step has nothing to offer.

## Next: 11.70

The fortification arc's owed town work (ledger 11.58 scope: "town pages, honours, empty-town sieges, inset circuits owed"), read against the sites.
