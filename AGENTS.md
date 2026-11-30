# AGENTS.md — Riders of the Nine Planes (project rules for any agent)

<!-- DIRECTORY_NAMES_ASCII_REQUIRED_20261020 -->
**DIRECTORY NAMES ARE MANDATORY PLAIN-ENGLISH ASCII.** Douglas has repeatedly
prohibited partially kanji or other mixed-script folder names. This applies to
every directory an agent creates directly or through a tool, including scratch,
cache, profile, probe and generated-output folders. Configure the paths before
launching tools and check for unexpected directories afterward. Preserve all
contents and references when correcting an existing name; never delete or
overwrite a build. See the mandatory rule at the top of the Migration Batching,
Electron Desktop and Meta-Muse-Wonder playbooks (local and shared copies).


Muse Code reads this file as project rules when the workspace is trusted
(`D:\DPS Phaser Projects\wonder.cmd` trusts it). Without it, Muse fell back
to `~/.codex/AGENTS.md` and never saw this game's own rules.

## Read first

0. `python "D:/dps phaser projects/tools/llm_hx_extractor.py" brief` (then `who`/`prompts`/`tail`
   for the last worker): the game's state and every agent's history in ~1k tokens instead of
   megabytes. Read playbooks through its `playbooks`/`find`/`section`/`rules`; whole only to edit.
   Doctrine: `LLM_HX_EXTRACTOR_PLAYBOOK.md` on the shared shelf. <!-- HX_FIRST_20261117 -->

1. `MUSE.md`: Wonder's brief and the house rules in one breath.
2. `_playbooks/META-MUSE-WONDER-PLAYBOOK.md`: §6c–§6g before the first shell
   call. §6g is how to work with long, pleasant gaps between asks.
3. The newest `docs/CLAUDE_BREADCRUMB_v*.md` / `docs/WONDER_BREADCRUMB_v*.md`,
   `docs/DEFERRAL_LEDGER.md`, then `ROADMAP.md` newest-first.
4. `live/AGENTS.md`: the code's own rules and the check suite.

## Non-negotiable

Additive only. KEEP-FOREVER: never delete or overwrite a build; rename a
broken one `.partial-FAILED`. Changes go in `_out/graft_*.py` through
`tools/graftkit.py` (`--check` first). No fabricated data. One function
and one scale for both sides. JS is the authority for every polyglot twin.
Probes are muted. Nothing is uploaded by an agent. Never name a cause you
have not measured.

## The three command lines (so approvals can be remembered)

- Routine work, all of it: `& "C:\Program Files\Git\bin\bash.exe" _out/wonder/go.sh`
  (rewrite its BODY with file tools; its guard refuses deletes, uploads, ships).
- Ship a version: `& "C:\Program Files\Git\bin\bash.exe" tools/ship.sh <ver>`.
- Anything on the never-auto list: its own line, asked for, explained.

Never invent a new shell line for routine work. A new line is a new ask.

The directory stays `wonder`. That name is Wonder's maiden path from 2026-10-13, and the approval is the exact line above. The runner serves every agent. The playbook §6d, "Why the folder is still called wonder," is the reason it is not renamed.


<!-- V1131_FOLDER_NAMES -->
Folder names created by agents must use plain English ASCII, per Douglas (2026-10-20); preserve existing contents when renaming unreadable mixed-script folders.


## Harness Check & Ship Phase Chat Display — Streaming (X/Y) Metrics
- **Harness / Battery (`tools/battery.sh`):** Prints and appends `<name> exit=<rc> :: <msg> (X/Y)` into `<out-dir>/SUMMARY`. Any LLM supervising a run must display completed checks piecemeal in chat ending with `(X/Y)`.
- **Ship Phase (`tools/ship.sh`):** Tracks `SHIP_TOTAL=9` (`preflight` `1/9` -> `budget` `2/9` -> `zips` `3/9` -> `dist` `4/9` -> `portable` `5/9` -> `asar` `6/9` -> `depot` `7/9` -> `probe` `8/9` -> `receipt` `9/9`) and writes `[HH:MM:SS] <step> exit=<rc> (X/9)` into `_out/ship-v<U>/SHIP_STATUS.txt`; display each completed step piecemeal in chat ending with `(X/9)`.
- **Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Mandatory):** `tools/battery.sh` and `tools/ship.sh` print normal `(X/Y)` completions in ANSI blue (`\033[1;34m`) and flush a red `[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)` line (`\033[1;31m`) to stdout + `SUMMARY`/`SHIP_STATUS.txt` *before* the slow step runs (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`). Whenever step `X-1` completes and the next step `X` is time-intensive (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `v1220_harness`, `v1222_harness`, or `3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`), the LLM **MUST display a red `> [!CAUTION]` / `🔴 [PRE-NOTE: TIME-INTENSIVE] (upcoming X/Y)` message in chat PRIOR to waiting on step `X`** — never bundle the warning afterward with step `X`'s completion!
- **Proactive Model Quota Failover (Swarm & Long Sessions):** Whenever a `[quota]` low-quota warning (`<= 10%`) fires or any worker hits `RESOURCE_EXHAUSTED (code 429)`, immediately run `swarm{action:"models"}`, switch every `waiting` worker and `coordinator` to the highest-quota peer model via `swarm{action:"model"}` (then `working` members as their turn finishes), **never `kill` and re-`add`**, and state the model switch in chat.
- **RAM-Aware Tiered Harness Swarming & Midstride Easybutton (`tools/battery.sh`):** Runs under a single outer `gentle.py run --preset test --release` envelope (`--share` when `--shard K/M` with `M > 1`), running Lane 1 light checks in bounded parallel (`1..4` via `gentle.py headroom --per-gb 1.0 --floor-gb 3 --most 4`) with single-writer `.rc` harvesting, pressing lock-free `gentle.py release` midstride (`pre-lane2`, post-`ladder_harness`/`screens_harness`, and when free RAM `< 5.0` GB, logged to `$OUT/GENTLE.log` + stdout and relayed verbatim in chat), and running Lane 2 full-`Game`/mutating checks strictly serialized (`max=1`).
