# CLAUDE BREADCRUMB — v9.62 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_56.md`. Version step 9.56 → 9.62 (+0.06:
works of the age, invented from each run's history, raised by any house
through one rule). Also in this step: Wonder's own harness was fixed
(playbook §6g).

## 1. WONDERS (`live/src/wonders.js`, new, pure)

Douglas: wonders "procedurally made to fit the game's plot as it unfolds
… not just Sid Meier clones"; "effects up-to-faction-wide or more … like
magic effects"; "in rare cases … a resistance buff to everyone in a
faction"; a rising one frightens rivals into agents, coalitions and war.

- **Invented, never listed.** `inventWonder` composes a name and purpose
  from the run's own pieces: the house, the town or region it stands in, a
  rare the town works, and a deed name pulled from the chronicle
  (`deedNames`, which strips sentence-openers and bare titles).
  - Measured in the self-check: 120+ distinct names in 400, and over 150
    of 200 carrying the run's own history.
  - Real-world and Civ wonder names are pinned out.
  - Samples: "The King's Deer Remount Field", "The Warding-stone of Corran
    Ford", "The Great Orrery of Emberlin Ford".
- **Five house-wide effects**, wired where the systems already look, the
  same for the player and every rival:

  | effect | the player | a rival |
  |---|---|---|
  | **proof** (rare, ~12%) | every soul proof against one arcana, up to `PROOF_CAP_WONDER` 60% (the rider and followers) | joins `proofForged`, so it shapes the field edge |
  | **sinews** | +8–12% on every wing (`lord.wonderEdge` in `seize`) | the same |
  | **renown** | +1 power a season, and +4 press weight | +1 power a season |
  | **harvest** | +3 grain a season | +6 chest a season |
  | **mounts** | +1 March move, and +5% field edge | +5% field edge |

## 2. Raising one

- **Yours.** The Hall of a town you hold now opens THE WORKS. The masons
  propose three wonders invented for this town and season. 15 coin breaks
  ground. Each season the work takes its needs from your stores and purse
  (`workSeason`): +1 progress, +2 on a surplus, and nothing while
  materials are short. Breaking ground cools every other house a little.
- **Theirs.** From the eighth season, a rich house with three or more
  holdings may break ground (`rivalBegins`, seeded) and pays from its
  chest. Its wonder is named from its own region, so a rival without a
  town is not "of its seat". `wonders_harness` caught that placeholder
  and now pins it out.
- **Three quarters raised** is the public moment. For a rival builder the
  Great Game's own `coalitionAgainst` fires; for you, `playerCoalition`
  rises and every hall cools.
- **Agents.** A Saboteur can *undo a quarter of their wonder* (`wreck`,
  hard 50). Hostile houses aim their saboteurs at your rising work through
  `rivalErrand(..., { playerWork })`. Both directions are proved.

## 3. Proof

`tools/wonders_harness.mjs` (new, in the battery), 9 checks:
- your hall opens the Works with three proposals from this run;
- ground broken; idle without materials, advancing on them;
- it stands, and the fear moment raised `playerCoalition`;
- every boon, measured: March 17→18, press +4, a rime blow 40→18 above
  the coat's cap, power and grain paid, field edge +15%;
- a rival raises "The Great Loom of the Still Water, The Rime Expanse",
  is feared, and the coalition takes it from power 24 to 9;
- wrecks both ways;
- the save keeps raised wonders, and an older save restores none.

## 4. Honest limits

- Materials are drawn from stores, not yet carried by physical caravans.
  The caravans (and the Courier who escorts them) are the next slice.
- "Relic races" and war declared *specifically* over a wonder are not
  built. The coalition is the war-before-completion that exists today.
- A rival's wonder materials other than coin are assumed sent from its own
  lands (rivals keep no store ledger).

## 5. Wonder's harness (see playbook §6g)

Measured: every escalated call is offered only Allow once / Reject and
skips the LLM judge, so Wonder could never persist an approval (41
prompts, median 2.7 minutes apart). Fixes:
- `D:\DPS Phaser Projects\wonder.cmd`: a judged launch, not `--yolo`.
- A root `AGENTS.md`, so Muse loads this game's rules instead of
  `~/.codex/AGENTS.md`.
- `tools/muse_session_report.py`, the approval budget as a number.
- graftkit imports every patched module and rolls back if one will not
  load. Proved on purpose with the exact comment-swallowed call from this
  run.

## 6. Next

Physical caravans carrying wonder materials. They are capturable for rich
loot, a capture draws an armed response, your own caravans are raided
through the same function, and Couriers escort. Then WP4 rivals roster in
the save, WP3 hall door, WP7 `mu_*`, WP8 sky, relief.
