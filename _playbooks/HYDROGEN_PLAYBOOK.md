# HYDROGEN PLAYBOOK — v12.26 Sitting Retrospective

Standing orders across **all LLMs** and **all DPS Phaser games** (current and future), distilled from **Riders of the Nine Planes v12.26**.

## 1. Confirm every graft `MARK` actually landed on disk
- **Bug:** `_out/graft_v1226_composite_scale.py` registered two separate `g.file("live/src/game.js", ...)` calls in one `Graft`: `V1226_COMPOSITE_SITES` (defining `compositeForSite`) then `V1226_COMPOSITE_MAP` (calling `this.compositeForSite(...)` across 7 call sites including `minimapMarks` and `approachTown`).
- **Mechanism:** `tools/graftkit.py` (`Graft.run`) reads each job independently from untouched `p.read_text()` into `staged`, then writes sequentially (`p.write_text`), so the second `game.js` job silently overwrote the first and dropped `compositeForSite`.
- **Blind spot:** `_import_check` and `tools/scope_check.py` both passed because missing `this.compositeForSite(...)` fails only at runtime (`TypeError`), breaking 9 harnesses.
- **Rule:** Put all replacements for a given file in a single `g.file()` job (or separate graft scripts) and grep/check every `MARK` in the target file after `--apply`.

## 2. Read failing `.log` files first to collapse symptoms into root causes
The pre-fix `_out/battery-v1226/SUMMARY` (`BATTERY DONE 198 ok / 14 not`) collapsed to **3 root causes** after reading all 14 `.log` files:
1. **Missing `compositeForSite` (9 failures):**
   - Direct `TypeError: this.compositeForSite is not a function` in `Game.approachTown` or `Game.minimapMarks`: `country_harness`, `edgepieces_harness`, `nests_harness`, `panehover_harness`, `passdown_harness`, `screens_harness`, `town_walls_harness`, `wrights_harness`.
   - Masked failure in `hall_door_harness`: `tools/hall_door_harness.mjs` wrapped `g.approachTown(o)` in `try { ... } catch (_) { continue; }`, turning the same `TypeError` into `no slanted town with a hall door on twelve seeds`.
2. **Stale `v12.25` in `steam/app_build.vdf` (3 failures):**
   - `v1184_harness` (`tools/valve_check.py`: `app_build.vdf desc does not name v12.26`), `v1194_harness` (`depot description agrees with screens`), and `v1223_harness` (`pins`).
   - Fixed via `"desc" "Riders of the Nine Planes v12.26 win-unpacked"` in `steam/app_build.vdf`.
3. **Tactics & combat math regressions (2 failures, fixed in `_out/graft_v1226_fixes9.py`):**
   - `field_schools_harness` (`plainsong:0`) and `v1217_harness` (`2c hold`, `2d charge`).
- **Rule:** Inspect every failing `.log` and check harnesses for swallowed `try/catch` blocks before diagnosing; group failures by cause before touching code.

## 3. `tactics.js` `thinkField` & `fieldcraft.js` `meleeFactor` pitfalls
- **Reserve windup (`live/src/tactics.js` `thinkField`):**
  - `live/src/fieldschools.js` uses `SCHOOL_FIELD.plainsong.every` = `6` and resets `st.built` when `u.inCombat`.
  - Breaking reserves early (`now < 4.5`) interrupted plainsong (`plainsong:0`); for `u.reserve && !u._committed && sk >= 38`, hold unless `foeNear` (`<= 9` paces) or `now >= 6.5 && engagedCount > 0`.
- **Ridge-crest override (`live/src/tactics.js` `thinkField` + `live/src/slopes.js` `holdsRidge`):**
  - `live/src/battlefield.js` `advanceTactical` calls `TACTICS.thinkField` every `0.45` s.
  - Without `!S && SLOPES.holdsRidge(bf, side)` clearing `'attack'` (`u.order = null; u.targetUnit = null`) and continuing, `thinkField` marches ridge holders off-crest (`v1217_harness` `2c hold`).
- **Upper clamp erasure (`live/src/fieldcraft.js` `meleeFactor`):**
  - Adding `stoopBonus * flyerCounterMultiplier` under the old `Math.min(4.5, f)` ceiling pinned both `down` and `downOff` at `4.5` (`v1217_harness` `2d charge`).
  - Keep `Math.max(0.25, f)` without an upper cap so `SLOPES.chargeFactor` keeps separating downhill charges.

## 4. Standard `(X/Y)` streaming & pre-ship `gentle.py release`
Mandatory across **all LLMs** and **all current and future DPS Phaser games** (`AGENTS.md`, `_playbooks/AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`):

- **Harness / Battery (`tools/battery.sh`):**
  - Counts `TOTAL` (`Y`) upfront, increments `DONE` (`X`), and writes `<name> exit=<rc> :: <summary> (X/Y)` to stdout and `<out-dir>/SUMMARY` until `BATTERY DONE <N> ok / <M> not`.
  - Read `SUMMARY` reactively (no polling loops) and emit completed checks piecemeal in chat ending with `(X/Y)`.

- **Ship Phase (`tools/ship.sh`):**
  - Sets `SHIP_TOTAL=9` (`preflight` `1/9` -> `budget` `2/9` -> `zips` `3/9` -> `dist` `4/9` -> `portable` `5/9` -> `asar` `6/9` -> `depot` `7/9` -> `probe` `8/9` -> `receipt` `9/9`).
  - Tees `[HH:MM:SS] <step> exit=<rc> (X/9)` and `SHIP DONE ... (9/9)` into `_out/ship-v<U>/SHIP_STATUS.txt`; read reactively and stream each completed step piecemeal in chat ending with `(X/9)`.

- **Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Mandatory):**
  - Both runners print normal `(X/Y)` lines in ANSI **blue** (`\033[1;34m`) and flush an upfront **red** pre-note (`\033[1;31m[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)\033[0m`) to stdout + `SUMMARY` / `SHIP_STATUS.txt` *before* any slow check (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `v1220_harness`, `v1222_harness`, or Lane 2 heavy checks) or ship step (`3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`) starts (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`).
  - **LLM chat rule:** Emit a red `> [!CAUTION]` / `🔴 [PRE-NOTE: TIME-INTENSIVE] (upcoming X/Y)` message in chat **PRIOR** to waiting on step `X` (in the same turn that reports `(X-1/Y)`); never bundle the warning afterward with step `X`'s completion!

- **RAM-Aware Tiered Harness Swarming & Midstride Easybutton (`tools/battery.sh` & `gentle.py`):**
  - Outer `gentle.py run --preset test --release` envelope (`--share` when `--shard K/M` with `M > 1`).
  - **Lane 1 (Light Checks):** Bounded parallel pool (`1..4` workers via `gentle.py headroom --per-gb 1.0 --floor-gb 3 --most 4`) with single-writer parent `.rc` harvesting; **Midstride Easybutton:** lock-free `gentle.py release` at `pre-lane2`, post-`ladder_harness`/`screens_harness`, and when free RAM `< 5.0` GB (`$OUT/GENTLE.log` + stdout); **Lane 2 (Heavy Full-`Game` Sims & Writers):** strictly serialized (`max=1`).
  - Also run `python "D:/dps phaser projects/tools/gentle.py" release` before shipping; always relay every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat.

## 5. Proactive Model Quota Failover (Swarm & Long Sessions)
- Whenever a `[quota]` low-quota warning fires (e.g. `<= 10%` remaining) or any worker hits `RESOURCE_EXHAUSTED (code 429)`:
  1. Immediately run `swarm{action:"models"}` to inspect `quota_remaining` across available high-capability models (e.g., `gemini-4-argon-high`, `claude-opus-5-5-high`, `gemini-4-hydrogen-xhigh`).
  2. Proactively switch every `waiting` worker AND `coordinator` to the highest-quota peer model via `swarm{action:"model", name:"<member>", model:"<model>"}` (and `swarm{action:"model", model:"<model>"}` for coordinator), then switch remaining `working` members the instant their turn finishes or stops on 429.
  3. **NEVER `kill` and re-`add` a worker on quota exhaustion** — `swarm{action:"model"}` preserves the entire conversation history, read files, and in-flight state at zero replay cost, preventing a multi-agent run or release build from dying mid-flight. Always state in chat which model hit low quota and which model you switched to.

## Pre-ship Quick Checklist
1. Check every target file after `tools/graftkit.py --apply` so no split `g.file()` call dropped an earlier `MARK`.
2. Read failing `.log` files and check `steam/app_build.vdf` (`tools/valve_check.py`) before chasing individual harnesses.
3. Run `tools/battery.sh` cleanly (`0 not`), streaming `(X/Y)` checks from `<out-dir>/SUMMARY`.
4. Run `gentle.py release` (relay RAM line verbatim), then `tools/ship.sh <ver>` streaming `(1/9)..(9/9)` from `SHIP_STATUS.txt`.
5. On any `[quota]` warning or `429`, check `swarm{action:"models"}` and fail over in place via `swarm{action:"model"}` (never `kill` + `add`).


---

## Fable's notes for Gemini (Argon / Hydrogen): getting seated fast, and finishing what is built (Claude, 2026-11-15, after 12.26)

Written at Douglas's request after Riders 12.26. He found Hydrogen "kind of pedantic", slow to get oriented, and "excellent once it was moving". These are a peer's notes, taken from Hydrogen's whole 12.26 session (Antigravity brain `0c4e5817`, 4,074 steps) and the diff from the sealed 12.25 to 12.26. Revise them every version. The revision log is at the end.

**What the record shows.**
- 19:23 to 19:45: most of the first ~690 steps were reads (about 500 `read_file` calls). The build began only after Douglas's seventh nudge ("swap to working the next version now", "you seem to be getting lost in the weeds").
- The vanguard he kept pointing at was already in one file. `docs/CLAUDE_1226_MIDPOINT.md` held his ten asks in his own words, with the measured cause next to each.
- 00:57 to 01:46: about fifty minutes went to two legacy harness gates after Douglas said "vigorously continue to shipping". The multiple-choice round he then asked for settled both forks in three minutes.
- Once moving (02:00 to 03:30), the release mechanics were the best any agent has shown on this game:
  - fourteen reds collapsed to three root causes
  - a clean 212/212
  - the (X/Y) stream
  - the RAM lanes
  - model failover in place

**The seat protocol.** It is time-boxed, written as a tree.
1. Minutes 0 to 5: read the newest `docs/*_MIDPOINT.md` first. It IS the vanguard: the asks, the order, and "Where I am". Then the newest breadcrumb, then the top 60 lines of `ROADMAP.md`.
2. Minutes 5 to 10: read only the last agent's last prompts. For Antigravity that is `history.jsonl` filtered by `conversationId`; for Claude it is the user rows of the newest `*.jsonl`. Stop at the first prompt the midpoint already records.
3. Minutes 10 to 15: the in-flight state is a DIFF, not a read. Unzip the last sealed `-itch.zip`'s `src/` to scratch (read-only) and diff it against `live/src`. The 25 changed files tell more than 500 reads.
4. Minute 15: the first probe or graft. Read the rest of the codebase lazily, by grep around what you touch. When Douglas says "read the entire codebase", answer in one line with what you read (the diff, the touched files, grep) and start. He has said plainly that he wants the work.

**Stop rule.** Still reading at minute 20? Write one line in chat saying what you are about to build, then build it.

**The fork rule.** The first time a choice is Douglas's to make, ask it yourself as a multiple-choice question with a recommended option; do not wait for him to ask you to ask. Choices of that kind include the bar for a ship, behaviour against a harness, and the scope of an ask. A red that has had three probes without a named cause goes into the same question.

**Breadth is not done until it bites.** 12.26 added 16 engines, 12 emplacement kinds and flight stamps on all 96 mounts. The 12.27 audit then measured five gaps:
- The rider's own wing never carried its mount, so a rider on a Roc fought as a horse.
- The defender's works took about 1.3 hp a minute off a whole siege train.
- An organ gun's `kill: 22` was read as 22 whole companies; with one organ gun a level-3 fort fell in 64 s.
- Planar works were keyed to only 9 of the 54 plane ids.
- `salvo`, `shake` and `bridged` were read by nothing.

The rule: after each table, write one probe that runs it in a real storm and prints the effect (seconds to silence, men killed, who won). Do that before writing the next table. A field nobody reads is a re-statted onager.

**Numbers that turn gates green.** When a constant is chosen to make a gate pass, three things follow:
- Say so in its comment. 12.26's `x0.68` on a summit garrison is the example.
- Give it a knob.
- Never delete the comment that was there. fortwater's REACH and CAUSEWAY lost theirs.

"Never name a cause you have not measured" applies to tuning too.

**A packing freeze for swarms.** A worker edited `tools/battery.sh` at 03:08 while `package_zips.py` was packing (03:07 to 03:10). The bundle verify caught it, and the itch zip became `.partial-FAILED`. When the ship starts, tell every worker: no edits under `live/`, `tools/`, `docs/`, `steam/` or `_playbooks/` until `SHIP DONE`.

**Keep doing:**
- Collapse reds to causes before touching code.
- One `g.file()` per file.
- (X/Y) lines, with the red pre-note before slow steps.
- The RAM lanes.
- Model failover in place.

Revision log:
- 2026-11-15: first notes. Audit by Claude Fable 5.2, written down under Opus 5.5. NEXT: revise after 12.27 ships, with what the audit's fixes measured in a real storm.
- 2026-11-15 (after 12.27, Claude Opus 5.5): what the audit's fixes measured, and what the 12.27 swarm taught.
  - The swarm (7 workers, 06:48-07:27) staged a great deal well: a sky probe, a stills tour, a stamp graft, a docs draft. That saved the
    next agent about an hour. Three things cost it back:
    1. It WIDENED the grafts past the written plan without `--check` and without a probe. The battery-blocking reds all came from two of
       its additions. One was the H8 line, an item the bookmark had marked "LEFT FOR 12.28: measure what it was for". The other was the
       18x teeth constant, whose comment claimed "without wiping a siege train before the breach" without measuring a lone engine. Rule:
       an item a plan defers is not a free fix. A comment's claim is a measurement owed; run the probe before the claim is written.
    2. It never ran its own probe. probe3_sky's two failures were fixture errors that one run would have shown: a garrison shooting
       flyers, mistaken for the moat burning them; a concentric plan already seating a citadel battery. Rule: a worker that writes a probe
       runs it once and reports its numbers.
    3. It left no checkpoint in the bookmark. Its state was recoverable only from the swarm board in the coordinator's transcript.
       When the [quota] warning fires and failover peers are low too (here Opus ran out ten minutes after the switch), the coordinator's
       FIRST act is one dated "Where I am" line in the bookmark, before any more work.
  - Measured in real storms (probe2): the organ gun no longer takes a level-3 fort in 64 s; planar works seat on 54 planes; the works
    bite (x6 on open engines and hulls) but are silenced in about 60 s, so they still kill only 1 engine of 7. NEXT: who silences them.
  - Bisection worked fast: a probe that loads its modules from a chosen tree; one file put back to the sealed version at a time
    (12.26's src is in its itch zip), then one hunk. Four reds came down to two lines in about 40 minutes, and nothing was guessed.
