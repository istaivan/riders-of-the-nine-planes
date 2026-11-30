# Riders 12.41 breadcrumb

Wonder's completed 12.40 session `01a1ed91` carried forward Copilot's five instructions in `e6b4a207`. The shared history extractor recovered project conversations across Muse, Claude, Copilot, Codex, Grok, Antigravity and Cursor. Aura's project midpoints and breadcrumbs supply its local record. The source pass indexed 1,191 active first-party source and configuration files before the edits. Douglas then identified obsolete battle orders and changing facings, height and terrain as the urgent work.

## The battle

`tools/v1241_harness.mjs` reproduced seven failed scenarios in 12.40. It drives the field and siege clocks. In 12.41 a company releases an attack when its opponent falls, breaks, withdraws or leaves the opposing roster. Melee contact expires when the companies separate. Replacement clicks clear pending approach and siege orders. A living player attack retains command. A skilled open-field commander uses the existing contact multiplier and the terrain pace halfway to each target. A new target needs a 25 percent advantage over the current target to change a sound commitment. Both sides use the same decision. Crews retire work on the particular gate or wall that has opened, including returns. A destroyed or abandoned pickup releases the company walking to it. The seven cases pass. The previous ten 12.37 siege gates passed again.

## The section cleft

`tools/v1241_chasm_harness.mjs` reproduced the old wall bump in a naturally generated section. A grounded rider now falls onto a ledge and scrambles back, losing momentum and health, with at least one health left from the fall. A flying or hovering mount can clear up to five tiles to an open bank. Spell charges also need enough remaining travel to land. These moves retain the current plane and section. New saves remember whether that section had a cleft, and its seed reconstructs the bridge and drop. Older saves retain their previous restore behavior. The normal ride, charge, save round trip and legacy save passed. The Material-plane and moongate checks in `tools/v1240_harness.mjs` also passed.

## Next

The framed camera tour and Douglas's itch playtest remain open. See `docs/CODEX_1241_MIDPOINT.md` for these and the other carried items. The battery and release outcome are recorded in `_out/battery-v1241/SUMMARY` and `_out/ship-v12_41/SHIP_STATUS.txt`. The four ZIPs precede the portable EXE in delivery.


## Refresh-rate gate

The first battery exposed a 13.5-second spread in the same open-field battle at 20, 60, 144 and 240 Hz. A fixed 60 Hz simulation step now drives both contacts and orders on the open field. The original two-second tolerance passed. Siege and river steps remain paired with their respective controllers. The original battery is preserved in `_out/battery-v1241-first-red/SUMMARY`.

## The two reds, and the seal (Claude Opus 5.5, session 14457afd)

Codex's second battery finished `225 ok / 2 not`. It is kept in `_out/battery-v1241-second-red/SUMMARY`. The retry supervisor stopped at its own green gate and did not ship. Both reds came from the 12.41 battle changes, and both checks had passed in 12.40. Each was measured before anything was changed.

**`v1222_harness` #3, the moot climb.** The behaviour held: the ladder party was done and inside through the breach at 5.6 s. `V1241_FORT_WORK` had replaced every crew's line with one generic sentence, so the ladder party no longer said it was leaving the ladders and going in through the breach. `V1241_MOOT_WORDS` (in `siege.js`) gives the ladder party its line back and gives a ram at an open gate a line of its own. Every other crew keeps Codex's sentence.

**`v1236_harness` #4, the wyrm's sweep.** The same probe was run against 12.40 and 12.41 (`_out/claude-v1241/sweep_probe.mjs`). With `V1236_SWEEP_TURN` off, both versions make **0 pivots** on all three seeds. On seed 9001 the 12.41 approach brings a third foe to 4.66, which is within tail reach (in 12.40 it stayed at 7.09, out of reach). The wyrm turns to face the flanker, which puts the third foe behind it, and a plain 12.35 rear sweep follows. The flanker is never in the swept arc. The check required zero sweeps of any kind, but the knob only controls the swing. `V1241_SWEEP_CLAIM` now checks the knob's real claim: with the knob off there is no swing and the flanker is never swept. The knob-off sweeps are printed (0/2/0). With the knob on, the flanker loses 175/217/193 men in 10 s, against 52/71/59 with it off.

The graft is `_out/graft_v1241_reds.py`. The green battery and the ship are recorded in `_out/battery-v1241/SUMMARY` and `_out/ship-v12_41/SHIP_STATUS.txt`.

## SOULS after a lost field (Douglas's question, answered and shown to the player)

Douglas asked whether SOULS barely moving after a lost Total War field was (a) a bug, with the dead not deducted, or (b) reasonable, because a house is many places besides the road its cavalier rides. He also asked that retainers who actually die come off SOULS. The probe `_out/claude-v1241/souls_probe.mjs` (a real Game, a real field, `combatLeave`) measured a defeat by 25,000 that killed 4,974 of the 7,044 men brought. Board power fell 30 -> 9 and the next host fell 7,044 -> 4,001. The muster fell 30 -> 3 and SOULS 48 -> 20. The riding's -27 is exactly the 26 fallen muster plus the fallen Shield-Captain, because commander succession lifts the heir out of the muster. The host is raised by `BATTLE.armyOf` from board power and the levy (`levyAnswer` gives a multiplier, not a headcount), and `hostSize` counts only the living riding. So the answer is (b), and named deaths already came off SOULS one for one. Douglas accepted this.

`V1241_SOULS_SPLASH` adds "WHO THE FIELD'S DEAD WERE" to the BATTLE page of the deck. `V1241_SOULS_SAID` adds a line after each field: "N of them rode with you: SOULS -N. The rest were your house's host: they cost board power, and the next host you raise is smaller." `tools/v1241_souls_harness.mjs` holds the page and the report to those numbers. The graft is `_out/graft_v1241_souls.py`. A third battery was stopped at 99/227, all ok, so the graft could go in. It is kept in `_out/battery-v1241-third-presouls/`.
