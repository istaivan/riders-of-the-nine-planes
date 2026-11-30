# CLAUDE BREADCRUMB — v12.34 "THE MANTICORE THROWS ITS SPIKES" (Claude Opus 5.5, 2026-11-16)

*battery 219 ok / 0 not (`_out/battery-v1234/SUMMARY`); ship receipt `_out/release-v12_34.sha256`.* Read `docs/CLAUDE_1235_MIDPOINT.md`. Nothing uploaded; Douglas uploads.

Douglas, 2026-11-16 (mid-12.33): "build out that capability and those spikes are like spanish jinete javelins in medieval total war 1"; "in keeping with that one AD&D statement that manticores fire spikes"; then "with 25% left, judiciously pick what goes in 12.34 and ship". I picked the spikes (his explicit build ask, on the field's existing javelin) and held the 2D-wing rotation and the tail rig for 12.35.

## The lore, confirmed
Our lore names no tail attack (the marque's blurb only jokes "a tail that is also licensed"). SRD 3.5 manticore: "With a snap of its tail, a manticore can loose a volley of six spikes as a standard action." 5e SRD: twenty-four tail spikes, regrown on a long rest. So 24 a battle (a battle is no long rest), six a volley.

## What 12.34 is
1. **V1234_TAIL_SPIKES** (`live/src/tailspikes.js`): any wing whose mount is the Letter-of-Marque Manticore, either side, looses its spikes through battlefield's own volley loop as the field's javelin - kind `javelin` (drawn as a javelin in the glyph field and the canvas), reach 3.5 contacts, bite 0.01 of the men aimed at through the same rps, flyer and cover factors - six darts a volley, never once locked in melee, 24 spikes a battle. Knob `setTailSpikes(false)` = 12.33.
2. **V1234_SPIKE_SKIRMISH - like a jinete.** MEASURED first: the wing loosed ONE volley, then its charge carried it into melee. MTW's jinetes throw until the javelins are gone, then close; the field already has that rule for every shooter (stand off at 0.8 of the shot's reach; "an empty quiver goes into the line"). So a marque wing with a volley left counts as a shooter whose shot is the javelin, and with its 24 spent it is cavalry again. MEASURED after (`tools/v1234_harness.mjs`, seed 101, 6+2 against 8): 4 volleys, 24 darts, none in melee, 0 spikes left, then it closed; 5937 foes standing against 6311 for the same field with a courser wing; the courser looses none.

Costs I know of: in the glyph view a marque wing's men show the bow glyph while they have spikes; the spikes leave from the wing's marks, not a drawn tail tip (no tail rig yet).

Gates: `tools/v1234_harness.mjs` OK 4; v1233 OK 4, v1232 OK 8; 231 self-checks 0 failing (before the battery).
