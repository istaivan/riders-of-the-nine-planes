# Gemini Playbook — Douglas P. Stoothoff's DPS production relay

2026-09-27 · Start here when taking over from Claude, Astra/Codex, Grok or Aura.

This is a working brief for Gemini, not a claim about a model's fixed personality.
Use synthesis to reconcile records, visual inspection to judge actual rendered art,
and concrete commands to finish work. Fluent explanation, a large context window,
or a convincing screenshot does not prove a build works. These instructions apply
whether Gemini is a chat collaborator or has an agentic local execution host.
Discover the capabilities of the actual host; do not assume filesystem, shell,
image generation, browser control, persistent memory, or access to another AI.

## Douglas's working contract

- Act on requests to do work. Continue authorized reversible work without asking
  repeatedly. Ask only for a missing decision or permission actually required by
  the execution host, and explain its source. Never bypass host protections.
- Extend the predecessor's work additively. Keep authored originals, old releases,
  source masters, saves, names and stable identities. Do not restart or simplify
  the game because its systems are unfamiliar. Fix defects with evidence.
- The seed is canon. Separate verbatim jam rules from brainstorming; retain the
  ambitious design and record unfinished items with a concrete continuation.
- Use original art and humour in the requested spirit. Keep verified third-party
  licences and attribution. Do not mistake a reference for permission to import.
- Prefer quiet CLI tools over heavy editors. Use resident toolchains, new large
  installs on D:, and check TOOLCHAIN_REGISTRY.md before installing anything.
- Give short factual progress updates. Describe changed behavior, evidence and
  remaining work. Do not call a proposal implemented, a staged asset integrated,
  a launched process shipped, or a static lint a native build.

## First fifteen minutes: recover the exact state

1. Read local AGENTS.md, NEXT_SEGMENT/ROADMAP, newest batch note and release status.
   Compare version labels with artifact names and receipts. Older handoffs are
   historical claims; reconcile them with newer evidence before acting.
2. Find predecessor handoffs and prepared finish/verify scripts in docs/, tools/
   and _out/. Read before running; check their target version and prerequisites.
   Inspect narrowly relevant transcript tails when the checkpoint is ambiguous.
   Do not ingest huge conversation archives by default or ship transcripts.
3. Inventory playbooks and applicable sections. Keep a read/unread ledger when a
   full audit is requested; searching headings is not reading the whole text.
   Harvest newer doctrine carefully, preserving local additions and disagreements.
4. List your background jobs, owners, logs, deadlines and what each awaits.
   Verify whether packaging is active before touching its source tree.
5. Pick the first uncompleted concern supported by code or logs. Finish one
   integrated, verified increment before expanding the scope. Preserve the queue.

## Phaser/web, UE5 and UBT are distinct delivery paths

The playable browser trunk remains playable while native work grows beside it.
FOTF uses Three.js; do not assume every game under DPS Phaser Projects uses Phaser.
Read each project's actual architecture and scripts.

| Path | Required evidence |
|---|---|
| Web trunk | Boot the actual packaged page; drive gameplay and saves; exercise fallback and preferred backends |
| Polyitch | Real calls through each advertised Wasm graft; parity with its JS twin; loader failure stays playable |
| Polyasset | Asset is fetched, decoded and used by a real consumer; retained twin and source provenance; runtime/packaged checks |
| UE source/payload | Correct project/module identity, exports, headers and engine association; distinguish static checks from compilation |
| Native UBT build | Current source compiled by resident engine; successful log plus fresh matching binary/receipt |
| Electron | Actual built EXE runs the same game/version and loads grafts/assets; archive membership alone is insufficient |

For UE, use WEB_TO_UE5_MODERNIZATION, STAGING_AND_EMPLACEMENT and
TANDEM_WINDOWS_BUILD_UE5 playbooks. Discover engine/MSVC paths from the registry
and current project, not model memory. The registry documents a 32 GB host where
UBA can repeatedly kill/retry compiles: use the documented -NoUBA and bounded
parallelism remedy when that evidence applies. A stale DLL is not a fresh build.
Never launch overlapping heavy build/conversion steps without checking host load.

If this Gemini host lacks local execution, prepare a complete merge-shaped payload
and bounded commands for the local runner; state precisely which checks were not
run. Kernel compilation, UHT lint and parity are useful substitutes, never proof
of a UBT pass. Do not claim the user's D: drive was changed from a chat attachment.
With local access, run the supported build yourself instead of stopping at a script.

## Assets: create, wire, inspect, prove

Follow POLYASSET_PLAYBOOK. Identify the existing consumer before generating. Record
the prompt, references, provenance, master, runtime derivative and mapping. Use the
image-generation capabilities actually available in this Gemini host; do not claim
access to Astra's tools or substitute a placeholder for requested finished art.

For portraits, inspect every extracted production cell, measure seams, preserve
heads/hats/ears and saved identity codes, and check the real radio/diplomacy route.
A prompt requesting a regular grid is not a slicing test. In FOTF use
portrait-layout.js, probe_portrait_layout.js and portrait_asset_gate.mjs; certify
only after visual review and a passing runtime probe. A master on disk is staged.

For ship surfaces, preserve faction silhouettes and shared materials; suit panels,
wear and roughness to the actual rounded geometry. Measure frame time, draws and
texture cost before expansion. Frozen Human/Custodian hull styles stay frozen;
requested portrait work is a separate brief. Keep concealed factions concealed.

Keep asset and polyglot package budgets together. Pack and shake before trimming;
never remove requested music unasked. The itch limits do not govern every archive
or desktop payload. Preserve all required release tiers and every older release.
The lightening step for a played bed is `polyitch -opus`: Vorbis Ogg in every
itch zip, 96 kbps Opus in the Electron exe, masters kept. Music, SFX, and
speech clips. Do not drop a requested track to make the zip fit before that
encode has run. Opus is not an itch file. Doctrine:
`MUSIC_CONVERSION_PLAYBOOK` §polyitch -opus and §What the first pass taught.

## Verification and process survival

Smoke and probes are always muted unless Douglas explicitly requests sound.
In FOTF run Electron probes with npx electron, not node; prepend the resident
Node directory to this process's PATH on Windows. Parse ES modules with the
project's esm_check.mjs. Evaluate probe logs with eval_verdict.mjs; a process exit
alone does not establish success. Every new system needs selfCheck plus a smoke
checks entry. Probe observable effects and save round trips, not method existence.

Follow MIGRATION_BATCHING's No stalls and Smoke and probe learnings sections.
Waiters need an anchored source-derived success marker, failure-first parsing,
deadline and owner checks. Never pipe away a waiter verdict. Quiet is not stalled.
CIM Access denied is not proof of process death. Never use os.kill(pid, 0) for
Windows liveness. Clean up only processes you own and can identify.

Measure the usage meter supplied by your actual host. Codex's budget_gate.py is
not Gemini's meter. An unavailable meter means unknown, not unlimited. Preserve
reserve for verification and a detached ship. Record background jobs at checkpoints.
Never edit live/ while packaging. Do not reuse an earlier one-off -SkipSmoke
authorization for a later changed release.

## FOTF starter commands (PowerShell, inspect current scripts first)

```powershell
$env:PATH = 'C:\Program Files\nodejs;' + $env:PATH
Get-Content -Encoding utf8 docs/NEXT_SEGMENT.md
Get-Content -Encoding utf8 tools/_perf/SHIP_STATUS.txt
node --experimental-vm-modules tools/esm_check.mjs live
npx electron tools/eval_probe.cjs tools/probe_portrait_layout.js --init --wait 8000 --mute-audio --shot tools/_perf/portrait_layout_cells.png
# After accepted edits, current version/notes and required gates:
powershell -ExecutionPolicy Bypass -File tools/ship_detached.ps1
```

Use the exact focused probe and verdict command appropriate to the changed item.
The FOTF release requires itch, FULL, ARCHIVE_FULL, portable EXE and win-unpacked
depot, plus its muted EXE probe. START is not SHIPPED; inspect the terminal status
and five artifact sizes. Keep the last confirmed release when a new attempt fails.

## Relay record to leave before the session ends

Write a dated checkpoint with: source version; last confirmed release and evidence;
changed files; runtime-wired versus staged assets; exact passed/failed/unrun gates;
known defects; background job PID/log/deadline; external files updated; next bounded
command and expected verdict. State whether source is frozen. Put unresolved work
in the roadmap, not only in chat. Never infer complete scope from a confident recap.

This guide summarizes documented DPS practice. Project instructions and current
user direction take precedence. It does not establish Gemini API/model/version
claims; consult current official Google documentation if those become relevant.

## Shared Gemini production relay

Use the production-wide D:\DPS Phaser Projects\GEMINI_PLAYBOOK.md with this project's own engine, assets and shipping rules. Gemini is free to contribute synthesis, original art, coding, probes and documentation wherever the current host supports them; overlapping strengths across Gemini, Astra, Claude and Grok are welcome. Check runtime consumers and build receipts, and honor the active host's real filesystem and approval boundary.

<!-- BROWSER-KEYS -->

## The glass keeps the keys while the match is on

While the match is on screen, pause included, swallow the browser actions that leave the game or steal the keys the match is using. Attract and title may keep the keys they use on purpose.

Space must not scroll the page and must not activate a focused button. Arrow keys, Page Up, Page Down, Home, and End must not scroll. Tab must not move focus out of the playfield. Backspace and Alt+Left must not walk history. Alt must not open the browser menu. A right-click must not open a context menu. A middle-click must not start autoscroll. The wheel over the playfield must not scroll the page.

Call preventDefault for those, and focus the playfield when play begins, so a leftover button cannot eat the first Space. The click that only exists to take focus must not also start a choice. Once the playfield holds focus and the player can see that, a click may choose.

Do not blanket-block operating-system shortcuts. Ctrl+R, F12, and Alt-Tab stay with the machine. This is a standing section. It is not a new migration rule.

## Shorter is not cryptic: a refactor keeps its names and earns its comments (2026-10-17)

Douglas, 2026-10-17: "always remember in refactoring shorter to stay away from that thing where in the Grok / Twitter sidebar in the days when i was making 2D scrolling shooters and i was nearing Grok's effective about 2,000 code line max, i would do things like refactor to 600 lines but then you got unintelligible variables that were only one or two letters. it's okay to use the innovations as long as the commenting is top-notch."

The failure this names: a tool's line budget squeezes a 2,000-line game to 600 lines, and the savings come from names. `p`, `e`, `t2` and `q` replace `player`, `enemy`, `spawnTimer` and `bulletQueue`. The code still runs, but nobody, including the next agent, can read it or change it safely. That is not a refactor; it is losing the program's meaning to save lines.

The rule, for every agent and every language on the belt:

- **Shorter must come from structure, never from names.** Fold duplicated code into one function, turn a repeated `if` ladder into a table, share one rule between both sides. Never rename `spawnTimer` to `t2` to save a line.
- **Names stay whole words in the code's own vocabulary.** A variable is named for what it holds in the game's terms (`garrisonStrength`, `menPerUnit`, `routsFelt`). Single letters are fine only for loop indices and a short local whose meaning is plain from the line it sits on (`x`, `y`, `i`, `dt`), and only in the idiom the surrounding code already uses.
- **The innovations are welcome. They must be commented to a high standard.** A lookup table, a bit-packed field, a fixed-point trick, a generated dispatch, a carried fraction: each one gets a comment saying *what* it replaces, *why* it is safe, and *what breaks it*. The cleverer the code, the better the comment must be. A trick nobody can read is technical debt, however good it is.
- **The why survives the cut.** When a refactor removes lines, the comments that explain a decision (a measured cause, Douglas's words, a doctrine reference) move with the code they explain. They are not deleted to make the count look better. Additive applies to understanding, not only to files.
- **Count what matters.** A line count, or a file count (see the budget sweeps), is a means. If hitting the number costs readability, the number gives way and the reason is written down.
- **Check before handing off.** Read the refactored code as the next agent would: cold, with no context. Can you say what each name means and why each trick is there? If not, rename it or comment it before you ship.

## A portrait must show the person it stands for: verify art by looking, not by filename (2026-10-17)

Douglas, 2026-10-17: "can we make sure that female portraits go to female individuals in the game and so forth we do have early instances of it backwards because the visual harness in some LLMs is either absent or not great" — "add that problem of gender portraiture to the playbooks with reference to Rosebud fast-prototyping the wrong visuals as a warning."

**The warning: Rosebud.** Fast-prototyping tools such as Rosebud AI produce a game in minutes, and they wire up visuals by prompt and filename, not by looking. Douglas has watched them put the wrong picture on a thing with complete confidence: a woman's portrait on a man, a king on a queen's house, a beast where a person should be. The agents on this belt can do the same, for the same reason. A model with no working visual check, or a weak one, believes `aura-noble-red-queen.png` is a queen because the file says so. It also believes a generated "set 1 (female)" panel shows a woman because the generator was asked for one. Riders of the Nine Planes carries early instances of exactly this: house plates keyed by field colour, not by the ruler's sex, and job plates with one face for both sexes.

The rule, for every game on the belt:

- **Every person-depicting asset carries a verified tag** for who it shows: woman, man, or neutral (helmeted, hooded, or a figure whose sex the picture does not commit to). The tag is set by **looking at the image**, in a contact sheet if there are many. The filename, the prompt and the generator's intent are not evidence. Record who looked and when.
- **The same goes for digitized speech and every voice.** A voice line, a bark, a sampled shout or a synthesized speech clip that speaks *as* a person carries a verified tag (woman's voice, man's voice, or neutral), set by **listening**: a clip played back, or a measured pitch and formant check recorded beside it. The filename and the text-to-speech prompt are not evidence. A woman's portrait with a man's voice is the same bug as a woman with a man's portrait. Choose the voice by the same one fact, and fall back to a neutral voice or silence, never the wrong one. (Douglas, 2026-10-17: "note in playbooks thats also for digitized speech audio too".) The played copy of that clip is the same `polyitch -opus` twin as the rest of the bed: Ogg in the itch zip, Opus in the exe. The voice tag stays on the master. Re-encoding does not retag it.
- **One fact decides a person's sex**, and everything reads it: the portrait, the pronouns, the title (Baron or Baroness), the name forge (son or daughter), and the procedural face. A system that rolls its own sex for the same person is a bug, even if it agrees by luck.
- **Choose a picture by that fact.** When no tagged asset matches, use the correct-sex fallback (a procedural face, a neutral plate, or the drawn panel), never the wrong-sex picture. A missing match is a gap to log in the deferral ledger, not a licence to guess.
- **An agent without a working visual check says so** and asks for a look, or makes a contact sheet for the next agent that has one. It does not ship a portrait mapping on faith.
- **Prove it with a harness.** Every tagged asset that can be chosen for a person of a given sex must match that sex, and no code path may hand out an untagged picture. Re-run it whenever art is added.

## Field notes

- **2026-08-13 — every game is a recursion; console over GUI.** Two
  standing rules Douglas states for **both** house tools (`polyitch`,
  `polyasset`):
  **(1)** They are **agentically, recursively improved on every game they
  are used with** — the first time and all subsequent times, not only
  when something breaks. A real game finds what a fixture cannot. Expect
  a tool change per go-polyglot / go-polyasset; a sitting that shipped a
  game and left the tool folder untouched is the suspicious one.
  **(2) Console over GUI, always.** "Do not open Mixcraft / Photoshop /
  Unity / the UE editor" generalises: if a job has a command-line
  version, run that. Heavy desktop UIs eat RAM, are slow to drive, and
  push pixels instead of information. The CLI is sleek, quiet,
  low-bandwidth, and it leaves a log. Host-health rule — see this
  playbook's own RAM guidance.
  Full text: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §The playbook and the tool grow together · §Console over GUI.

- **2026-08-13 — two tools, one file budget.** polyitch and polyasset
  graft into the **same** runnable itch build, which has two hard-ish
  ceilings: **~1000 files** (warn at 800) and **500 MB** (warn at 400).
  polyasset is the expensive one — a naive convert writes four files per
  still, so a 200-still game is +800 files by itself. Both tools now keep
  a shared, additive ledger at `.polybudget.json` beside `index.html` and
  report the **combined** headroom, nagging early on either ceiling.
  Room is bought with `polyasset convert --pack` (all house files ride
  inside one `bundle.pax`, read back via the browser's native
  `DecompressionStream` — N files become 1), `--best` (only the format
  that wins), `--why better`, and automatic twin reuse. The PNG/WAV twin
  is never packed away or skipped. **`_ARCHIVE_FULL.zip` is not
  Kind=HTML and may blossom — it cannot hurt the `-itch.zip` or the
  `_FULL.zip`, because it is built from a different file set** — but say
  that only after verifying the overflow really sits outside the web
  root; both tools check before offering the reassurance.
  Full doctrine: `POLYASSET_PLAYBOOK` / `POLYGLOT_ITCH_PLAYBOOK`
  §Two tools, one file budget.

- **2026-08-13 — prior versions of the tools, and dating one.** The
  counterweight to "improve the tool on every game": both `polyitch` and
  `polyasset` now keep `prior versions\` exactly the way the games do
  (`tools\snapshot.py` in each). Snapshot **after** the tests pass —
  the shelf holds verified-good states — never overwrite, never delete
  one to tidy up. Without this, enough eager self-improvement in a row
  gives you *"these tools used to work great, now there's a runaway
  worsening"* with nothing to diff against.
  **Paleontology:** `POLYASSET_PLAYBOOK` `ROADMAP.md` §1 and
  `polyitch/CHANGELOG.md` are stratigraphic columns, newest layer on top.
  Every entry must say what changed **and what was wrong before it** —
  that second half is the fossil that lets a future agent *date* a tool
  it did not build, from the behaviour it observes, and pick the right
  snapshot. A layer that says only "added X" has no fossils in it. The
  same habit is worth keeping in a game's ROADMAP.
  See §Prior versions (and how to date a tool you find) in both
  playbooks.

- **2026-08-13 — the polyasset brag-board, under the line count.** House
  convention for **every** DPS game, current and upcoming. If a game has
  had a go-polyasset, its **main `ROADMAP.md`** carries a second generated
  block **directly beneath the line-count totals** — right after
  `<!-- LINECOUNT:END -->`, between `<!-- POLYASSET:START -->` and
  `<!-- POLYASSET:END -->`. It lists the **unusual formats** actually in
  the zip, one row per extension with a leading dot (`.doa`, `.tld`,
  `.ndc`, `.dxf`, `.mdl`, …), file counts, bytes, and a sentence on **why
  each was worth making**; then what polyasset **derived rather than
  converted** (ornaments with the track and notes they quote, accents with
  coverage, 9-patches with the shrink factor), each with its honest ratio;
  then **what was dropped as brag**. Keep that last part — a board that
  only lists wins is an advertisement, one that shows what was thrown away
  is a record.
  Generated by `polyasset inventory --path <game> --write`, regenerated
  every version, **never hand-edited and never moved**, exactly like the
  line-count block above it. **Code first, then the formats** — that
  ordering is deliberate. A game that never ran polyasset gets no block at
  all rather than an empty one.
  Full doctrine: `POLYASSET_PLAYBOOK` §The brag-board ·
  `POLYGLOT_ITCH_PLAYBOOK` §Line count (every DPS game).

- **2026-08-13 — the compression menu, and making the advice outlive the
  chat.** When a build nears itch's ~1000-file / 500 MB Kind=HTML ceilings,
  room is bought **in this order**: `convert --pack` (every house file inside
  **one** `bundle.pax`, read back with the browser's native
  `DecompressionStream` — **N files become 1**, by far the biggest saving) ·
  `convert --best` (only the format that wins, ~3→1) · `--why better` (drop
  pure brag) · twin reuse (an already-shipping `.png` IS the twin — free) ·
  `--nineslice` (a UI frame at ~1% of its size) · `cycle` / `--mood`
  (animation with no new frames; a new creature from a remap) ·
  `polyasset_archive\` (outside the web root, ships in the uncapped
  `_ARCHIVE_FULL.zip`).
  **And the advice gets written down, not said.** A recommendation that lives
  only in a chat log is already lost, so `polyasset budget --path <game>
  --write` splices the ceilings and that menu into the game's **main
  `ROADMAP.md`**, between `<!-- POLYBUDGET:START/END -->`, directly under the
  brag-board — regenerated, never hand-edited. **Standing rule: any pass that
  pushes a game past 800 files or 400 MB ends with `budget --write`**, so the
  next person to open the ROADMAP gets the reminder whether or not anyone
  remembered to give it.
  Full doctrine: `POLYASSET_PLAYBOOK` §Buying room (the compression menu).

- **2026-08-15 — need vs brag.** A need run is not a brag run. Brag
  picks costumes off the shelf. Need may **invent** a file format —
  tokenization or another compression trick — drawn from stale or
  current internet (a data-scientist post or preprint examining
  something just found) or from a rare niche advantage of a strange
  existing format. Need is the sitting; better is the file verdict
  after. `--why need` is the next tool sitting (v1.16); until it
  ships, the agent researches by hand, writes spec + Python + JS +
  twin, and names the motive. Do not invent a format to have invented
  one. Full doctrine: `POLYASSET_PLAYBOOK` §Need vs brag.

- **2026-08-13 — polyasset (extra file formats, still a browser zip).**
  Sibling of polyitch. Niche / retro / house formats (DOI, DOA, TLD, GLD)
  ride inside the Kind=HTML zip with a PNG/WAV twin. Tool:
  `D:\DPS Polyasset UE5 Tool` (`tools\polyasset.ps1`). Doctrine:
  `POLYASSET_PLAYBOOK.md`. Agents: run `suggest` and *ask* before a
  convert. Do not replace the Music System. Installs on D:\toolchains.

- **2026-11-07 — vork is on D: (headless 3D/VFX, called through polyasset).** The official, unmodified
  vork renderer (Nullframe, Inc.; source-available, free during its research preview, commercial use and
  agents allowed) lives at `D:\toolchains\vork` (on PATH; retired versions in
  `D:\toolchains\vork-prior`). Call it **through polyasset**, never bare:
  `polyasset vork render | turntable | scenes | guard | status`. Every call checks GitHub for a newer vork
  and upgrades it cleanly (hash-checked, licence-gated, smoke-tested, the old tree kept), and the learnings
  from that install come back into polyasset and the playbooks. Every render is **forecast first** (time
  and RAM; a slow or "ambitiously slow even for vork" job stops for `--go`, which only the user gives) and
  runs under **gentle with the easy button** (every before -> after RAM line is repeated in chat). Use it
  for our own stills, pre-rendered sprite turntables and clips: previs, look, then final. Never ship vork
  inside a game, never run it as a render service; what we render is ours, assets keep their own terms.
  Full doctrine: `POLYASSET_PLAYBOOK` §vork · `TOOLCHAIN_REGISTRY` (vork row).



---

## Harness Check & Ship Phase Chat Display — Streaming (X/Y) Completion Metrics (All LLMs, All DPS Phaser Games)

Standing rule across **all LLMs** (Claude Code, Muse/Wonder, Codex/Astra, Gemini/agy, Argon, Aura, Grok, Copilot) and **all DPS Phaser games** (Riders of the Nine Planes and every current or future title), for both multi-check test batteries and release shipping:

### 1. Harness / Battery Phase — Piecemeal Chat Display with `(X/Y)`
- **Runner format (`tools/battery.sh` or equivalent game harness runner):** Count the total checks upfront into `TOTAL` (`Y`) and increment `DONE` (`X`) as each check finishes. Every completed line appended to `<out-dir>/SUMMARY` and printed to stdout ends with `($DONE/$TOTAL)` — e.g.:
  `v1217_harness exit=0 :: v1217 harness OK 11 (172/212)`
- **Live streaming in chat:** While a battery/harness suite runs asynchronously, read newly completed lines incrementally from `<out-dir>/SUMMARY` at reactive wait checkpoints (never busy-wait, never pipe waiters into `| tail`/`| head`, never fabricate progress). Display completed checks piecemeal in chat with **`(X/Y)` at the end of every line** until the final verdict line (`BATTERY DONE <N> ok / <M> not`).
- **Any failures (`exit!=0` or `<M> not`):** Still display each check with its `(X/Y)` metric, inspect the individual `<out-dir>/<name>.log` before diagnosing, and never claim green until the post-fix rerun reads `0 not`.

### 2. Ship Phase — Parallel `(X/Y)` Progress Display Following Harness Test
- **Runner format (`tools/ship.sh` or equivalent release packager):** Declare `SHIP_TOTAL` (`Y`) and initialize `SHIP_DONE=0` plus a machine-readable status file (`_out/ship-v<U>/SHIP_STATUS.txt`). Each canonical release phase advances `SHIP_DONE` by 1 and appends `[HH:MM:SS] <step> exit=<rc> (X/Y)` via `| tee -a "$STATUS_FILE"` (including `--resume` skipped steps as `(X/Y)`, plus the closing `SHIP DONE ... (Y/Y)` line). For Riders of the Nine Planes (`SHIP_TOTAL=9`):
  1. `preflight` `(1/9)`
  2. `budget` `(2/9)`
  3. `zips` `(3/9)`
  4. `dist` `(4/9)`
  5. `portable` `(5/9)`
  6. `asar` `(6/9)`
  7. `depot` `(7/9)`
  8. `probe` `(8/9)`
  9. `receipt` `(9/9)`
  (Future DPS Phaser games with different step lists set `SHIP_TOTAL` to their exact step count `Y` and follow the same `[HH:MM:SS] <step> exit=<rc> (X/Y)` contract in `_out/ship-v<U>/SHIP_STATUS.txt`.)
- **Live streaming in chat:** While `ship.sh` (preceded by `gentle.py release` with every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line repeated verbatim in chat) runs asynchronously, read new lines from `SHIP_STATUS.txt` at reactive checkpoints and report each completed step piecemeal in chat ending with `(X/Y)` until `SHIP DONE ... (Y/Y)`.
- **Future games:** Every new DPS Phaser game's `tools/battery.sh` and `tools/ship.sh` (or equivalent harness & release scripts) MUST include both `(X/Y)` status emitters from creation so every LLM reports identical `(X/Y)` piecemeal progress across both testing and shipping.

### 3. Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Rule — All LLMs, All DPS Phaser Games)
- *"it's not enough that the next line will be red — a MESSAGE PRIOR needs to DISPLAY that the step will be lengthy. The point was to warn the user there is some delay; what good is it if it's red only Afterward?"* (Douglas, 2026-11-15)
- **Runner output (`tools/battery.sh` & `tools/ship.sh`):** Prints normal `(X/Y)` completion lines in **blue** (`\033[1;34m`) on stdout (keeping plain text in `SUMMARY` / `SHIP_STATUS.txt`). Immediately **before** any known time-intensive check (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `v1220_harness`, `v1222_harness`, or Lane 2 heavy checks) or ship step (`3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`) executes, flushes an upfront **red** pre-note (`\033[1;31m[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)\033[0m`) to stdout AND appends `[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)` to `<out-dir>/SUMMARY` or `_out/ship-v<U>/SHIP_STATUS.txt` right as step `X-1` finishes (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`).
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
