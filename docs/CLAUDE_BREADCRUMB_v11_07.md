# BREADCRUMB — v11.07 (2026-10-18, Claude) — one wage

Douglas, 2026-10-18, to "the two wage ladders" (open since v10.20 as "a balance decision, not a bug, so it is left for you"): "yes".

## What was there, measured

Two ladders stood for two kinds of people:
- **A hire** agreed a wage off the C muster's ladder (`parley.WAGE_LADDER`: 1 2 4 6 10 15 24, then half again per rung). The browser checks it against `c/muster.c` (`ladderDrift`), and `tools/muster_parity.mjs` checks it again.
- **A companion** was paid on `companions.RANK_WAGE` (1 2 3 5 8 13 16 21), the Rust retinue twin's table. Nothing bridges that table into JS and no harness compared it. Past rank 7 it simply stayed at 21.

So a rung-5 hire cost 15 and a rank-5 companion cost 13. The harness's before-run printed it: hires `1 2 4 6 10 15 24 36 54 81`, companions `1 2 3 5 8 13 16 21 21 21`.

## What this version does

One function, `parley.ladderWage(rung)`, prices every rank, for hires and companions alike. `parley.wageOf` (a hire) and `companions.wageOf` (a companion's rank) both read it. An agreed wage is still what was agreed.

The C ladder is the one kept because:
- it is the one checked against its original at runtime;
- it already continues past its table instead of stopping;
- JS is the authority for every polyglot twin (AGENTS.md).

`RANK_WAGE` stays exported as the Rust twin's record. `rust/src/retinue.rs Rank::wage` follows on its next rebuild (ledger).

**What it costs.** Companions of rank 2 and up cost more than they did: 3 → 4, 5 → 6, 8 → 10, 13 → 15, 16 → 24, 21 → 36. The strip shows the new bill, and payday charges that same bill.

## Casualties, as a battle would have them (Douglas's critical steer, taken into this version)

Douglas, 2026-10-18:
- "when clearing a central town of a barbarian (red) region: you correctly lose hitpoints if you don't immediately win, but it wrongly never lets any retainers die and always the same retainer is 'badly hurt' instead of truly having random casualty results as if it was a total war battle";
- "look for where we are failing to have a possibility of random small casualties including rarely retainers when fighting small red armies on the overland map too … unless the free roaming red army is BIG which SOMETIMES will happen";
- "that includes the missions to the section-symbol … where the errand is to FIGHT something";
- "in the edge-cases you can be super badly unlucky and lose several retainers or a total party kill but if youre more powerful than the bandits this is astronomically rare … scale that to size realistically and sensibly".

**Measured, before.**
- Storming a nest, and a reprisal column, hurt `party.find(p => p.alive && p.id !== 'footman')`: the first such follower, so always the same one. They were floored at 1 HP, so nobody could die.
- A war-band falling on you, and a town errand's fight, hurt the rider alone.
- Winning cost nobody anything.
- The Total-War aftermath floored every follower at 1 HP, and spliced the first n men off the muster.

**Now.** `live/src/casualties.js` is one rule for all five, on a win and a loss. Everything scales with the force ratio f = their strength ÷ yours, the same numbers the clash compared:

| | Struck (each person) | A struck soldier falls | A struck retainer falls |
|---|---|---|---|
| won | 0.12 × f², at most 35% | 25% | 5% |
| lost | 0.20 × f, 8% to 60% | 40% | 15% |

- Both fall chances grow by half for every step outnumbered past even.
- A struck person who lives is hurt by a quarter to three quarters of their hit points, never below one.
- **A rout** is the edge case: on a loss only, 0.002 × f³. That's 0.03% at half their strength, 0.2% even, 1.6% at two to one, and 25% against a big army five times yours. Then nine in ten are struck, most fall, and the rider falls with them one time in two (the Unmaking's death). That is the total party kill.

Rolls are per person, so who is struck is never the same one by rule. Losing all six retainers in a fight you won at four times their strength is about 3 × 10⁻²¹.

Tabulated over 5,000 fights (6 retainers, 20 soldiers):

| | Retainers lost per fight | Soldiers lost per fight |
|---|---|---|
| a win at four times their strength | 0.003 | 0.03 |
| an even win | 0.03 | 0.6 |
| an even loss | 0.19 | 1.6 (rout 0.26%) |
| a loss at two to one against | 0.57 | 5 (rout 1.4%) |
| a loss to a big army, five to one | 2.0 | 11 (rout 26%, all six retainers 0.6%, the rider 13%) |

On a Total-War field, each soldier is struck at the field's own loss share, and a struck soldier falls. So the expected dead is the count the field reported, but who falls is rolled. Retainers there are struck more lightly and fall rarely, more often as the loss grows.

## Measured

- `tools/onewage_harness.mjs`: all ok after the graft. Before it, check 1 failed with the two ladders above.
  - A hire and a companion of the same height cost the same: 1 2 4 6 10 15 24 36 54 81.
  - The ladder is the C muster's, and it rises with rank. An agreed wage is what was agreed.
  - In a real game after F10, a company of 3 is shown 18 a season, every head priced by the one ladder.
- `muster_parity`, `muster_reading_harness`, `ascent_harness`, `economy_harness` and `exit_harness`: all exit 0 after the graft.
- `tools/casualties_harness.mjs`: all ok.
  - The module's own self-check: 2,000 seeded fights a case.
  - 149 lost storms of a real nest at 1.5× your strength: all 3 retainers were struck at one time or another, 30 fell, and 280 of the muster fell.
  - 160 war-bands a quarter your strength (147 won): 134 clean, no retainer lost, never a wipe.
  - A field that lost a quarter: 10.2 of 40 soldiers fall on average, and only the first n of the list 0 times in 300.
- After the casualty graft, the `nests`, `caravans`, `errand`, `livebattle` and `nestclaim` harnesses all exit 0.
- `screens_harness` 77-wage had pinned the Rust table's rank-2 wage (3). It now checks the upkeep row against payday's own `wageFor`, which is its stated claim; the row reads 4. The first battery's run is kept at `_out/battery-v1107a` (80/1).
- `screens_harness` 55-draught was a 1-in-4 flake, measured over seven runs. The check read new log lines as `g.log.slice(lengthBefore)`, and the log is capped at 40, so whenever the boot left it full, the slice was empty. The three reads in that block now read the tail; four runs since are clean.
- Battery `_out/battery-v1107/SUMMARY`: 82 ok / 0 not, with the casualty rule in. Earlier runs are kept at `_out/battery-v1107a` (80/1, the pinned wage) and `_out/battery-v1107b` (81/0, before the casualties).
- Asar `ASAR OK v11.07`. The muted probe reported `11.7.0`.
- The first ship attempt was stopped by Douglas as the casualty steer arrived. It was shipped after the fix, as one version.

## Not this version

- The Rust twin's own table, until the Rust module is rebuilt.

## Receipt

`_out/release-v11_07.sha256`. Nothing uploaded.

- itch `a4d62534f6aa15a63f898c0db985cbc637a32154d858feab7f70daa2230a9fb6`, 478 files, 240.2 MB
- win-unpacked `49ba650955f97bf412499d52a6b774f1f35c8de9fd8499b3be697226e9956e81`, 178 files, 623.3 MB
- archive `25ca91391f8c29a7ce60bf13870b1f4bc1ec0e6ca4fc7b029c80a33df694ade4`, 3544 files, 1024.5 MB
- FULL `15a05cd72b64dcfc7f20bcaff21717213bf36f7239987eb7dd506b6d5b92d494`, 813 files, 269.2 MB
- exe `7c8f68e143fd582e87d3d1afbd8e0added8ceba5f8ee48e88f4b872cd499dd91`, 528.0 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.7.0-win64.exe`
