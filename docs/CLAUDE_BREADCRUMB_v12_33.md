# CLAUDE BREADCRUMB — v12.33 "THE SHELF DRAWS THE WINGED MOUNTS" (Claude Opus 5.5, 2026-11-16)

*battery 218 ok / 0 not (`_out/battery-v1233/SUMMARY`); ship receipt `_out/release-v12_33.sha256`.* Read `docs/CLAUDE_1234_MIDPOINT.md`. Nothing uploaded; Douglas uploads.

Douglas, 2026-11-16: "with 49% remaining, vigorously work and ship the next version with enough room to actualy ship before running out"; and from the 12.32 window's multiple choice: Riders adopts the shelf "12.33, behind a knob".

## What 12.33 is
1. **V1233_SHELF_BODIES - Riders' nine winged mounts are built by the house's forms shelf** (polyasset bodykit 1.40.1 + shelf recipes, vendored in `live/polyasset/forms/`, fetched at import): roc, griffon, hippogriff, batbeast and wingedstag recipes, each mount in its card's stops with its own colours and its own details as extra parts in the shelf grammar (the Tempest Roc's lightning, the Bonded Roc's band riding the talon pivot - bodykit 1.40.1 `legs.with` - the Tourney's crest and harness, the Crag Griffon's harness, the Dread's barding, the Sable's collar, the Null Roc's glass - bodykit 1.40.1 `glass`). MEASURED against 12.32's own builders (`tools/v1233_harness.mjs`): in fold, up, glide and stoop the worst differences are top 0.000, seat 0.001, wing reach 0.000 body heights; the harness also proves which builder ran (`shelf:griffon` by `polyasset bodykit 1.40.1`), so a silent fallback cannot pass. LOOKED AT side by side in Riders' renderer (`_out/claude-v1233/shots/02-*`): the same bodies; the shelf draws heads a shade lighter (untextured head). Knob `setShelfBodies(false)`, or no shelf fetched, = 12.32.
2. **V1233_HURL_CORRECTED - my 12.32 measurement was wrong.** 12.32 recorded a Roc hurling clumps "~86 units, beyond every company". Measured at the moment of the grab: the clump starts beside the levy and lands ~10 units back over the Roc's own wing ("carried off toward the flyer's own side", as skyfight says; the throw formula holds). 12.32 had measured against where the levy stood at the END of the fight. No rule changed; the v1232 harness message is corrected.
3. **The shelf (polyasset 1.40.1):** the boar's tusks and the rat's head enlarged (12.32's look); `legs.with` and `glass` added for the adoption.

Gates: `tools/v1233_harness.mjs` OK 4; v1230 OK 7, v1231 OK 6, v1232 OK 8; 231 self-checks 0 failing (before the battery).
