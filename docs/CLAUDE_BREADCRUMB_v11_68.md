# CLAUDE BREADCRUMB — v11.68: The Lie of the Land

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.67 (`docs/CLAUDE_BREADCRUMB_v11_67.md`; shipped locally 2026-10-22, receipt `_out/release-v11_67.sha256`, battery `_out/battery-v1167` 146 ok / 0 not)

## The brief

Douglas: "continue vigorously on a full scale deepening of the game especially of the fortifications arc of the game. get me the stuff where the nest-humanoids are actually smart about terrain and their stocade arc if it isnt complete ike abuts AGAINST rock formations, you can ride up around them but it's slow because topologically the path is steep to the outflank in the back. do all variations of that from all the total war maps you can find online in a noninfringing way. and then do it again for walled towns that are at a smartly chosen geographic feature. back-justify the topology of the entire planes to situate towns at hard defensible positions (for the most part)"

## What was there

A siege's wall ran the full width of the field and on past its ends as "ditch and bank" (siege.js `segAt`), so nothing could go round it. The ground behind a fort was whatever the locale laid. A nest stood on whatever open square the camp's dice found; a town on any passable square of the March. A move order lasted six seconds, arrived or not (v10.91), so any move longer than about fourteen paces on open ground stopped short. I measured that while building the ride round the rock.

## What 11.68 is

Eight grafts (`_out/graft_v1168.py`, `v1168b`–`v1168h`, plus `graft_v1168_docs.py` and `graft_v1168_docs2.py` for the docs) and one new module.

- **`live/src/sites.js` (new): thirteen sites.** Ideas only, taken from how Total War's makers and players describe their siege and settlement maps (mountainside fortresses, terraced hill castles, hill forts and river towns, chokepoints) and from the Oxford Hillforts Atlas classes and Historic England's promontory forts. Every name is the game's own: under the scarp, on the tiers, in the gorge, on the saddle, on the spur, on the crown, on the mesa, on the point, in the bend, on the headland, in the mere, in the thicket, on level ground. Each site has `half` (the share of the field's width its wall closes), `arc` (the stockade's bow), `flank`/`back` (rock, drop, water, deep, mire, wood), `front` (glacis, causeway) and `hold` (what the ground adds to a guard). `siteOf(tiles,x,y)` reads the site off the real March around a square. `layGround` lays it on the field. `terrainPace` slows rock (0.5), wading (0.45), deep water (0.22), mire (0.55) and thicket (0.68) on top of the slope the field already charged. The same function serves both sides.
- **The wall closes only the open front** (V1168_LIE_OF_THE_LAND, siege.js). The wall is `max(8, FX*half)` paces either side of the middle and bows by `arc`. Beyond its ends there is no wall, only the ground. A company that goes round is inside when it comes in behind the wall's line. The towers scale with the wall, and the defenders hold inside its ends. The siege's log opens with `THE GROUND: …`.
- **The nests choose their ground** (game.js `raiseNest`). A nest scouts up to six squares and takes the best-scoring site with probability `NEST_SENSE` 0.8. Its account names the site.
- **The country grew up round its towns** (overworld.js, sites.js `justifyTown`). On a fresh March, 85% of towns and cities get their ground shaped round them: a point (fords), a crown (centre hills) or a scarp/tiers (a mountain arc on the high side). Roads, water and the unmade are never touched. Any shaping that would cut off a square that was reachable is undone. The shaping uses a local hash and draws nothing from the run's stream. Saved Marches keep their tiles, so only new Marches change. The planes' open country uses the same generator.
- **A town's ground holds** (game.js). A town siege is laid on the town's own site. A host at an empty town meets "the guard with the ground" (`guard + guardLift`). The town page names the site.
- **The other side's general goes round too** (V1168_GO_ROUND, siege.js). Before this, a company the field commands walked at the closest foe, was held at the wall, and slid toward the nearest gate or breach. Nothing ever sent it round an open end. Now one company per end goes round, provided it is held at the wall, carries no engine, and has no way through nearer than the going round costs at that ground's pace. Behind the wall's line it is released to fight on as the field commands. Deep water (pace 0.22, under `GO_ROUND_PACE` 0.4) is never tried. The rider's companies go only where he sends them, unless he has set the field fighting on its own (autoAdvance).
- **A blow from behind is weighed** (V1168_REAR_WEIGHT, fieldcraft.js). Measured with `_out/claude-v1168/probe_siege5.mjs` on siege_harness §5 (seed 11520, a fortress on a thicket site): with the go-round, 45 men who came round the end broke both defending companies (1,091 and 1,455 men, morale 0), and the fortress fell at 56.7 s. With the go-round cancelled every step, the same fight held. The cause was `moraleTick`: a rear cost 0.12 morale a second (a flank 0.05) whatever the striker's size. A company's `combatTarget` is also simply the last foe it touched in the field's loop order. The shock now scales with the striker: full from a company a quarter of the struck one's size or more (`REAR_SHARE` 0.25), proportionally less below that. With the fix the fortress holds at 57.9 s, and one defending company ends at morale 0.03 (0.36 without the go-round). This is the morale half of the ledger's `melee-size-blind`.
- **The siege harness's stone stops where the wall does** (V1168_GO_ROUND in tools/siege_harness.mjs). Its check counted a company on its way round, past the wall's line but beyond its end, as standing in stone. With the exemption the count is 0, so all 17 steps were round the end.
- **A move lasts as long as its distance needs** (V1168_ORDER_SPAN, battlefield.js): at least six seconds, or one second per pace plus two.
- **Rock reads as rock** (V1168_ROCK_PAINT, battlefield.js). Rock samples paint as broken crag in a stone ink, and a mire in mud. The picture is all that changes.
- **Help** gains a "the ground" row. **FULL** carries `docs/` as a verified inner zip (polyitch.toml), because 11.67's FULL stood at 997 of its ~1000 files.

## Proof

`tools/v1168_harness.mjs` is green on all six sections, and the self-checks of sites.js and siege.js pass:
- Under the scarp the wall spans 26 of 48 paces. One order took a company round the rock and inside in 8.3 s, at 1.20 paces a second on the rock against 2.29 on open ground. On open ground the same ride is held at the wall the whole way.
- Nests stand on defensible ground 83% of the time (29 camps), against 36% for random open squares.
- 83% of 24 towns on 24 fresh Marches stand on defensible ground, and none is cut off.
- A town siege is laid on its own ground ("on the point"), and a host at an empty town meets the guard with the ground.
- §2b: besieging the rider under a scarp, the other side's general sent one company round the rock, and it came in behind the wall's end (85 s run). On open ground none went round, and off a headland none.

`siege`, `locales`, `field_orders`, `river`, `v1167`, `fieldcraft`, `livebattle`, `field_schools` and `field_minimap` harnesses are green. Shots looked at: `_out/shots-v1168` and `_out/shots-v1168b` (scarp, spur, point, crown, mere, a March town in a bend). Battery: `_out/battery-v1168`.

## What the first battery found

The first full battery (`_out/claude-v1168/logs/battery_first_SUMMARY.txt`, with the three failing logs beside it) came back **144 ok / 3 not**. I measured each one with an instrumented copy of its harness (`_out/claude-v1168/make_probe_cn.py`), and fixed them in `_out/graft_v1168g.py` and `_out/graft_v1168h.py`.

- **Hostile columns stalled behind high ground** (V1168_HUNT_ROUTE, V1168_HUNT_COMMIT, game.js `huntStep`). In caravans §4 (seed 9682) the reprisal column stepped back and forth between 35,34 and 35,35 for sixty steps, beside two mountains from a justified town's arc. Column and rider shared one 3,047-square pocket, and `CARAVANS.routeOn` found a 10-step road. The reprisal, bandit and rival-army hunts used the greedy `stepToward`, whose own v9.68 note says it oscillates on real Marches. My first fix (greedy first, the routed road when stalled) oscillated the same way, because the road round starts by going no nearer. The hunt now follows the routed road every step. The column caught the rider in 9 steps.
- **scope_check** does not follow a destructured `for (const [id, make] of …)`. The self-check loop in sites.js no longer destructures.
- **nests §3:** the nest now stands where its sense put it, so its keyed booty roll changed. This roll was arm-bands, greaves and bracers (arms, legs, arms), slots no foot soldier is trained in, so all three were sold by the rule. The harness now rebuilds the storm's booty from its keyed stream (the names match the spoils ledger). It passes "none dressed" only when no soldier could use any piece. A usable piece left undressed still fails.

## Not done, or for Douglas

- The mire's mud ink is faint at the field's default camera. The causeway reads mostly by where the men walk.
- A drop beyond a wall's end shows only as the ground falling away. It has no glyph of its own.
- The nest siege's scale (8,538 against a kraal of 80 men) is still Douglas's call (ledger `nest-siege-scale`). It decides who rides round the rock.
- The rider's garrison does not turn to meet a company that has come round. Only his orders (or autoAdvance) move it. The AI's garrison walks at its closest foe as before (battlefield.js, read, not measured against a wing). No held company wheels: a company's heading changes only when it moves. One company per end is a deliberately small wing: two or more were not tried.
- The melee-loss half of `melee-size-blind` is unchanged. Losses already read the smaller front, but a company's `combatTarget` is still the last pairing in loop order.
- Other open decisions are unchanged from 11.67: polyitch -opus in the canonical tool, the sound test's fallback, the thoroughfare wavs, the deed table.

## Next

Teach the defenders to answer a wing coming round: a company of the garrison turns to meet it, and a held company wheels to face a blow from behind at a pace set by its size. The roadmap's SOON is still the nest figures (V1159_SOON_NEST_FIGURES), behind the nest-scale decision.
