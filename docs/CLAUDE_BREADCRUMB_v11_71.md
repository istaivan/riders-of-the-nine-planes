# CLAUDE BREADCRUMB — v11.71: The Burning Script

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.70 (`docs/CLAUDE_BREADCRUMB_v11_70.md`; shipped locally, `_out/release-v11_70.sha256`, battery 149 ok / 0 not)

## The brief

Douglas:

> "find six new completely different things for Malbolge to do in the game and increase the number of Malbolge lines to a factor of six times as many Malbolge lines by rationalizing enough Malbolge interaction in the game to get us up to that line count"
>
> "Let the stanchions be part of a web of reasons why the other five applications exist yet at the same time the five Malbolge usages should still diverge sharply"

## The web of reasons

The stanchions are cut in a script that re-enciphers itself as it is read. It is Malbolge, which overwrites every cell it executes. Two facts follow from that, and every new job rests on one of them:

- **(a)** it cannot be copied: whoever holds the words does not hold the thing;
- **(b)** a second reading says what nobody knows in advance.

| # | Job | Who writes in the script, and why | What the machine's output does | Kind |
|---|---|---|---|---|
| 1 | THE AUGURS (b) | the Seal's augurs read a spent seal's burnt stanchion | how many of its parts still hold together picks the omen grade; the omen is read from their own book | oracle |
| 2 | THE WRIGHTS' PLANS (a) | the men who raised the stanchions became the first fort-wrights, and kept each plan in the script to show it once | prints the kind's plan as a 38 x 32 drawing (the siege inset draws it). Read fresh, the engines strike where the wall is thin (x1.25 on the ram and the onager); read again, it is burnt | picture, and knowledge spent by reading |
| 3 | THE MANIFESTOS (a) | only the Seal writes in the script, so a pretender forges it | a rising proclaims the fresh reading. Each season it ravages, the burnt reading's soundness sways its strength (x0.9 to x1.1) | rate |
| 4 | THE TARIFF (a) | the Bureau keeps the Guild's surcharges in the script so no clerk can amend a figure | prints the digits the guild charges (quarterage 35%+2, entry fine 25%+1, as before) | numbers |
| 5 | THE PAPERS (a) | the Ostlers' Guild seals a horse's papers in the script | papers run and print the horse's name. A planted horse (provocateurs' `pay`/`spite`) carries another saddle's papers, which name that horse. One sold by honest `mistake` kept its own | authentication |
| 6 | THE ORDO (b) | the Assize sits for as long as its ordo takes to burn | the machine's steps over the reading are the sitting's length (2,400 a board turn): fresh 2,348 (one turn), burnt 2,513 (two) | duration |

## What 11.71 is

- **`tools/gen_burning.py`** compiles the corpus into **4,054 Malbolge programs**. Every one was executed and printed exactly its fragment before it was written: 147,302 characters carried in 836 KB of program. It writes `live/src/burning-ciphers.js` and 246 `.mb` files in `malbolge/progs` (`plan-*`, `papers-*`, `omen-*`, `manifesto-*`, `ordo`, `tariff`).
  - **The plans** are drawn at build time from `fortcraft.planOf` by `_out/claude-v1171/export_corpus.mjs`: 127 kinds, cropped to their drawn rows.
  - **The papers** come from data.js's 96 mounts.
  - **The authored text** is in `tools/burning_corpus.py`: the augurs' 27 omens, 12 manifestos, the 8-article ordo, the tariff.
  - Names are folded to ASCII, because the generator cannot print `}`, `~` or bytes above 126. The ditch glyph is therefore `=`.
- **`live/src/burning.js`** is the runtime. A sequence's k-th reading is that sequence burnt k times, and only the counts are saved (`this.burning.reads`).
- **Soundness, not legibility.** I measured burnt programs (`_out/claude-v1171/probe_burn2.mjs`): they print almost nothing.
  - 81 burnt stanchions printed 0 to 1% of their fresh bytes, with no letters.
  - What varies is how many parts still halt cleanly: 50 to 100% (quartiles 71, 86, 100), and steps at 0.98 to 1.34 of the fresh run.
  - So the augury grades and the manifesto's sway read soundness. Clear means every part holds; clouded means 70% or more.
- **Wiring** (V1171_BURNING_SCRIPT):
  - **game.js:**
    - the augury replaces "nothing left to burn" once a seal: clear gives 12 turns of ward, clouded 6 of haste;
    - `readPlanForSiege` runs in `openSiege` (both sides);
    - the siege inset draws the printed plan;
    - the manifesto is read in `raiseRisingAgainst` and its sway applied in `applyRisingSeason`;
    - `readStallPapers` runs after the provocateurs mark the stalls, and the stall row shows the papers;
    - the ordo wait is set in `queueCouncil` and `sitCouncils`.
  - **siege.js:** `planEdge`. **bureaucracy.js:** `BURN.surcharge`. **seals.js:** `stanchionProgs`, `burntProgs`. **tools/linecount.py:** the Malbolge row's description.

## Proof

`tools/v1171_harness.mjs` has 9 sections and is green:
- All 4,054 programs ran and halted (357,800 steps), and the module's source holds none of what they print.
- The augurs read all 9 spent seals once each: 4 clear, 5 clouded.
- The plans: the first siege of the stone circle read its plan fresh (edge 1.25) and the second read it burnt (edge 1). In four minutes the wall took 252 without the plan and 294 with it.
- A rising proclaimed its manifesto and was heard burnt in its ravaging season.
- The tariff is read off the machine.
- All 96 horses' papers name them, and a planted Rime Elk's papers name a Clinker Colt.
- The ordo burned 2,348 steps fresh (one turn) and 2,513 burnt (two).
- **Malbolge: 25,620 lines in 337 files, 6.25 times v11.70's 4,097** (21,605 of them the burning script's, counted the way the harness counts). The ROADMAP's line-count block is the official figure.

Also green: `v1170`, `v1169`, `siege`, `seal`, `ostlers`, `provocateur`, `screens` and `save` harnesses, `selfcheck` and `scope_check`. Shots: `_out/shots-v1171` (the multivallate hill fort's plan printed in the inset).

**What the first battery found** (149 ok / 1 not, kept in `_out/claude-v1171/logs/battery_first/`): `casualties_harness` timed out. It storms one nest 160 times, and each storm opens a siege of the same kind and reads its plan. `burning.read` rebuilt the k-th reading by burning the stored programs k times, and burnt rows run up to the step budget, so the cost grew quadratically. Two changes (`_out/graft_v1171j.py`, V1171_BURN_CACHE):
- The burnt sequence a key has reached is kept in memory beside the counts (never saved), so each reading is one pass.
- A plan burnt once shows the same burnt drawing when unrolled again.

Casualties then ran in 2 s. The linecount description's apostrophes (inside a single-quoted Python string) were fixed in `v1171h`/`v1171i`. The official count: **Malbolge 25,948 lines in 337 files, 6.33 times v11.70's 4,097**.

## Not done, or for Douglas

- The augury and the papers are read in the log and on the stall row. There is no new full-screen picture for either.
- The plans are about 70% of the new lines. That is because a plan is a drawing, and 127 kinds are 3,132 drawn rows. Each row is one verified program that prints it.

## Next

From the ledger: the rising's host on the March, and a bulletin for the downfall. Waiting on Douglas: the assault carry-rate, the nest siege's scale, and the open tool calls.
