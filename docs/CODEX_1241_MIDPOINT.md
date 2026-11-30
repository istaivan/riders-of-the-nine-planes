# Riders 12.41 midpoint

Wonder session `01a1ed91` finished 12.40, continuing Copilot `e6b4a207`. Douglas's next instruction gave battle decisions priority. The seven new battle regressions went from seven failures on 12.40 to seven passes. The section-chasm test now rides both banks and reloads the same generated cleft.

## Next sitting

- [ ] Douglas playtests battles in which a clicked company dies, a return wall collapses, or a target turns on uneven ground. Keep the observed seed and the last order if a company stalls.
- [ ] Frame and inspect the sky castle's cloud deck and span, the ridge capital, moat ring, terraces, Pyrelisk and mount postures. Start from `tools/v1236_tour.js`.
- [ ] Douglas tests Material section gates and early moongates on itch, plus the ridge, postures, section bridge and oaths from 12.39. The 12.40 six-gate automated test passed again.
- [ ] Carry the tail-tip spikes, fielded tail-slappers, eight-heading stills, textured heads, projection, disorder timer, high-DPR hover, shelf gaps, flying-dragon research and the autoresolve pursuit/oath work from Wonder's midpoint.

## Release records

The battery writes `_out/battery-v1241/SUMMARY`. The nine-step ship writes `_out/ship-v12_41/SHIP_STATUS.txt`. The release receipt is `_out/release-v12_41.sha256`. The deliverables are the itch, full, archive-full and unpacked-Windows ZIPs, followed by the portable Windows EXE.

## Claude's seal (2026-11-18)

- [x] Both reds left by Codex's second battery (`v1222` #3 moot words, `v1236` #4 sweep claim) were measured, grafted (`_out/graft_v1241_reds.py`) and rerun green. The second red run is kept in `_out/battery-v1241-second-red/SUMMARY`.
- [ ] Douglas, on itch: in 12.41 a wyrm wing engaged by a second company turns to face it, so a third company it had been facing can end up behind it and take a rear sweep even with the swing knob off. That follows from the 12.41 facing rules. If it plays as too sharp a turn, the place to look is the `combatTarget` hand-off in `battlefield.js` (`V1241_FIELD_ORDERS`, "Only a collision on this tick sustains a melee").
- [x] SOULS after a lost field: Douglas chose (b), with numbers measured. The BATTLE splash and the post-field report now say which dead were SOULS (the riding's own, one for one) and which were the house's host (board power and the next host). `tools/v1241_souls_harness.mjs`.
- [ ] Douglas, on itch: lose a Total War field and read the line after "Your forces suffer...". Check that it says how many rode with you and that SOULS on the O page fell by that much.
