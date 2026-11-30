# WONDER BREADCRUMB v11.77 — One Weighing, and the Clump Ledger

_Wonder (Muse Code), 2026-10-24, continuing `docs/PLAN_v11_77_SYSTEMS_AND_MENUS.md`
where Agy stopped at its threshold (orientation only, no edits). Cursor
produced nothing on this game (Douglas). The user's own marker for being on
the right track: "too easily re-elected emperor after being demoted from
losing a Total War battle", evidenced by the F8 dump in Downloads
(seed 907128), plus the Civ-1 top-bar menu reconciliation._

## What 11.77 does

**One weighing (the F8 politics, all measured on 11.76 first).**
- `claimForHouse(id)` evaluates an incumbent directly; `tickImperialSeat`
  no longer deposes by absence from the top-five display list.
- `rivalClaimsAll()` is the complete eligible set ranked by
  `effectiveWeight` (post-coalition); `rivalClaims()` truncates for display
  only. The hearing, `successionOpen` and `rivalMayPress` read the full set.
- `myCoalition` returns RAW coalition strength; the road bite is applied
  exactly once in `contestedWeight`, rider and rival alike, and the plate's
  argued-off number derives from that same function (the kernel's legacy
  reading stays on the record as `biteKernel`). **Rates squared by
  Douglas's call at the ship gate** (`V1177_BITE_SQUARED`: 1.96/0.64/0.25/1.0
  in `interregnum` + the JS twin; compiled kernels keep legacy constants,
  JS is the authority, no parity suite covers the function): through 11.76
  the bite was applied twice, so argued-off was rate²×raw; once at the
  designed rates a united board (measured 195) argues every capped claim
  (~140) to nothing. Squared-once reproduces 11.76 outcomes honestly.
- The coronation **hearing seats five** leading pretenders by announced
  claim (`hearingRivals`, Douglas's call); deposition, rival pressing and
  openness read the complete set. A hearing is ceremony; eligibility is not.
- **Ascent determinism finding:** the ladder harness was clock-seeded
  (`newRun` overwrites `runSeed` from `Date.now`; season sim draws
  `Math.random`), so its verdict was a per-process coin flip — five runs,
  five blocking houses. It now passes its seed through the game's own seam
  and seeds `Math.random`; diff-zero across runs. On the fixed seed-8840
  history the arc stalls heard-but-outweighed (coalition outgrows the
  capped claim); per the harness header's doctrine and Douglas's call that
  is a noted balance finding, not a failure. Clock-drawn runs of this tree
  crowned at seasons 15 and 40 the same night.
- The save now carries `playerCoalition`, per-lord `pact`/`beaten`
  (journey) and `claimRefusals` (run). Older saves default cleanly.
  Rival claim scores were measured identical across reload (vassals and
  generation regenerate from seed; no extra fields needed).
- `playerPowerParts` names board power vs the faction in full; the HOUSE
  Fealty column and BOARD houses column are board scope (aggregate carried
  as a named field), footers state both scopes in words.
- `pressEligibility()` (grace, restoration, incumbency, openness,
  pressability, in handler order) feeds the SUCCESSION press row and
  footer. The council that removed you is recounted live, so a genuine
  reversal clears the bar at the next reading — but becoming formidable on
  paper alone does not.
- DOMINION: "GROUND YIELD A SEASON (gross)" plus "of it, reaches your
  purse", the same remit the EXCHEQUER prints. 20 vs 10 on the F8 save was
  wages + tenure share, now named rather than conflated.
- `townwalls.js` unused `FORTIFICATIONS` import removed; `verify_js` exits 0.

**The Acting Tactician (Douglas, added mid-sitting).** The B essence surge
used to land on whichever foe stood nearest the galloping wing. Now
`surgeAdvice` names the side's best magic commander (caster wing, then
school wing, then commander) and rates their essence targeting from what
the field knows: kind, command, corps standing, and casts made this
battle (veterancy, Destiny-of-an-Emperor style; no forged rank field —
none reaches the field today). `surgeAim` maximises the exact casterTick
damage rule: skill 55+ also tries two-clump midpoints; 30+ takes the best
single clump; below that, nearest foe as ever. Same decider for rival
cavaliers. The field HUD prints "Acting Tactician: <name> · essence
targeting <skill>" under the surge button; the log names the catch.

**THE CLUMP LEDGER (Form B).** Player tacticians ranked across all runs
by men actually removed with B (counted in casterTick by men who fell,
banked once per delta by the game loop), beside the high scores in the
same persistence. Seeded: Zhu Ge Liang 8000, Merlin 6200, Baba Yaga 5400,
Väinämöinen 4600, Circe 3900, Morgan le Fay 3200, Abe no Seimei 2600,
Simon Magus 1900, Prospero 1100, John Dee 400. R then y wipes it from its
own splash page only. The page stands over a subdued slideshow: real
fields from the same makeField/render, demonstration surges fired across
them, a fresh battle roughly every twenty seconds; it banks nothing and
touches no run state.

## Proof

- `tools/v1177_harness.mjs` — sections 0–9; red on the untouched 11.76
  tree (14 failures + surge/ledger absences), green after. In the battery.
- Codex's probe `_out/codex-v1176/analysis_v1177.mjs` re-run against the
  fixed tree: sixth Emperor reigns, coalition 109→109 across reload,
  adapted == raw, 48/48 tabs clean. Before-state kept as
  `analysis-v1177.before.json`.
- Focused suites green: selfcheck, scope, verify_js, council continuity
  (with the F8 dump), presst, save, v1170, spendessence, economy, screens,
  interface audit.
- Shots read with eyes: `_out/shots-v1177/` (succession PRESS shows
  BARRED + grace; claimants ordered by effective weight; HOUSE footer
  scopes), `_out/shots-ledger/` (the Ledger over a live dimmed field).

## Ship-gate coda (2026-10-24, after Douglas's itch report)

First ship attempt stopped by Wonder after the zips step: Douglas's itch
title screen was silently black (music HUD only, track "—", no console
errors) while 11.76 rendered. Measured, in order: desktop probe clean;
itch zip file lists identical (only the 12 changed sources differ);
fresh-profile and returning-profile Chrome boots of both zips clean over
local HTTP. Reproduced by mixing graphs (11.77 tree + 11.76
`battlefield.js`/`screens.js`): module link fails
("does not provide an export named 'surgeAdvice'"), no Game, black canvas,
HTML HUD alone. Cause: no cache-busting anywhere in the build, so a stale
cached module can link into a new graph and kill it before any game code
runs. Fix `V1177_CACHE_BUST`: `main.js?v=11.77` plus import-map `?v=11.77`
entries for the twelve changed modules in `live/index.html` (bump with
VERSION every ship). Verified after: desktop RNP probe (the rnp:// handler
reads `url.pathname`, query ignored) and Chrome-over-HTTP boot of `live/`,
both title + track + zero exceptions. The three zips from the stopped
attempt were renamed `*.partial-FAILED.zip` (KEEP-FOREVER) and 11.77
re-shipped fresh. Also from this gate: the ascent harness was clock-seeded
for years (verdicts were draws); it is deterministic now.

## Not claimed

- The recursive every-route submenu cover: verified corrections shipped;
  unvisited nested routes are ledgered as unverified, per the plan's own
  fallback. Ordinary caster wings still aim nearest-foe. The STORES
  zero-pool candidate did not reproduce. No human playtest of the surge
  feel or the restored-Emperor arc; the numbers are harness-true, the fun
  is Douglas's to judge. Nothing uploaded.
