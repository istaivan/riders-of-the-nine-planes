---
name: dps-battery-ship
description: Enforces DPS Phaser Games harness battery & ship phase (X/Y) streaming, PRIOR-DISPLAY red pre-notes for time-intensive steps, RAM-aware 2-lane harness swarming with midstride gentle.py release, and proactive model quota failover.
---

# DPS Battery & Ship Execution Skill (All LLMs, All DPS Phaser Games)

Activate this skill whenever running or supervising `tools/battery.sh`, `tools/ship.sh`, `gentle.py`, or multi-agent swarm sessions across any DPS Phaser game.

### 1. Harness / Battery Phase (`tools/battery.sh` — `(X/Y)` Streaming)
- **Runner output:** Counts `TOTAL` (`Y`) upfront, increments `DONE` (`X`), and writes `<name> exit=<rc> :: <summary> (X/Y)` to stdout (in ANSI blue `\033[1;34m`) and `<out-dir>/SUMMARY` (plain text) until `BATTERY DONE <N> ok / <M> not`.
- **Chat display:** Read new `SUMMARY` lines reactively (no polling loops) and display completed checks piecemeal in chat ending with **`(X/Y)`** on every line.

### 2. Ship Phase (`tools/ship.sh` — `(X/9)` Streaming)
- **Runner output:** Sets `SHIP_TOTAL=9` (`preflight` `1/9` -> `budget` `2/9` -> `zips` `3/9` -> `dist` `4/9` -> `portable` `5/9` -> `asar` `6/9` -> `depot` `7/9` -> `probe` `8/9` -> `receipt` `9/9`) and writes `[HH:MM:SS] <step> exit=<rc> (X/9)` + `SHIP DONE ... (9/9)` to stdout (ANSI blue `\033[1;34m`) and `_out/ship-v<U>/SHIP_STATUS.txt` (plain text).
- **Chat display:** Run `python "D:/dps phaser projects/tools/gentle.py" release` before shipping (relaying every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat), then read `SHIP_STATUS.txt` reactively and display each completed ship step piecemeal in chat ending with **`(X/9)`**.

### 3. Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Rule — All LLMs, All DPS Phaser Games)
- **Runner output (`tools/battery.sh` & `tools/ship.sh`):** Prints normal `(X/Y)` completion lines in **blue** (`\033[1;34m`) on stdout (keeping plain text in `SUMMARY` / `SHIP_STATUS.txt`). Immediately **before** any known time-intensive check (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `siege_harness`, `v1220_harness`, `v1222_harness`, `v1225_harness`, or the start of Lane 2) or ship step (`3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`) executes, flushes an upfront **red** pre-note (`\033[1;31m[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)\033[0m`) to stdout AND appends `[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)` to `<out-dir>/SUMMARY` or `_out/ship-v<U>/SHIP_STATUS.txt` right as step `X-1` finishes (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`).
- **Chat display (All LLMs — PRIOR-DISPLAY Timing Mandatory):** **Never bundle the pre-note with step `X`'s completion afterward.** Whenever step `X-1` completes and the proximal next step `X` is time-intensive (or as soon as `[PRE-NOTE: TIME-INTENSIVE] ... (upcoming X/Y)` appears in `SUMMARY` / `SHIP_STATUS.txt`), the LLM **MUST emit a chat message PRIOR to waiting on step `X`** (e.g., in the same chat turn that reports `(X-1/Y)`, before calling `schedule`/waiting), rendering the warning in **red** (`> [!CAUTION]` red callout box with `🔴 [PRE-NOTE: TIME-INTENSIVE] (upcoming X/Y)`). Only *after* that prior red warning is on screen does the LLM wait for step `X` to finish and later report `(X/Y)` in standard/blue (`> [!NOTE]`) format.

### 4. Proactive Model Quota Failover (Swarm & Long Sessions — All LLMs, All DPS Phaser Games)
- Whenever a `[quota]` low-quota warning fires (e.g. `<= 10%` remaining) or any worker hits `RESOURCE_EXHAUSTED (code 429)`:
  1. Immediately run `swarm{action:"models"}` to inspect `quota_remaining` across available high-capability models (e.g., `gemini-4-argon-high`, `claude-opus-5-5-high`, `gemini-4-hydrogen-xhigh`).
  2. Proactively switch every `waiting` worker AND `coordinator` to the highest-quota peer model via `swarm{action:"model", name:"<member>", model:"<model>"}` (and `swarm{action:"model", model:"<model>"}` for coordinator), then switch remaining `working` members the instant their turn finishes or stops on 429.
  3. **NEVER `kill` and re-`add` a worker on quota exhaustion** — `swarm{action:"model"}` preserves the entire conversation history, read files, and in-flight state at zero replay cost, preventing a multi-agent run or release build from dying mid-flight. Always state in chat which model hit low quota and which model you switched to.

### 5. RAM-Aware Tiered Harness Swarming & Midstride Easybutton (All LLMs, All DPS Phaser Games)
- **Outer `gentle.py` Envelope:** Wrap `tools/battery.sh` in a single outer `gentle.py run --preset test --release` envelope (passing `--share` when `--shard K/M` with `M > 1` is active).
- **Lane 1 (Light Checks — Parallel Pool):** Headless syntax/audit/contract/Zig-parity checks that do not instantiate `new Game` or mutate shared files run in bounded parallel (`1..4` workers sized via `gentle.py headroom --per-gb 1.0 --floor-gb 3 --most 4`), harvesting `.rc` files through a single parent writer so `(X/Y)` in `<out-dir>/SUMMARY` stays strictly monotonic.
- **Midstride Easybutton (`gentle.py release`):** Because `gentle.py`'s background watch only auto-presses `--release` once, `tools/battery.sh` explicitly invokes lock-free `python "D:/dps phaser projects/tools/gentle.py" release` midstride (at `pre-lane2` after draining Lane 1, immediately after `ladder_harness` and `screens_harness`, and every 10 heavy checks when free RAM `< 5.0` GB), logging `GENTLE-*` lines to stdout + `$OUT/GENTLE.log` (never `$OUT/SUMMARY`) and relaying every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat.
- **Lane 2 (Heavy Full-`Game` Sims & Shared-Path Writers — Tiptoe Serialized `max=1`):** Full-`Game` simulations (`ladder_harness`, `screens_harness`, etc.) and shared-file writers (`stall_harness.mjs`) run strictly serialized (`max=1`), with `emit_prenote_heavy` firing once at the start of Lane 2 and immediately before genuinely time-intensive checks (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `siege_harness`, `v1220_harness`, `v1222_harness`, `v1225_harness`).
