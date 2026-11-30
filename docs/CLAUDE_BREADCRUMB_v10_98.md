# BREADCRUMB — v10.98 (2026-10-17, Grok) — beasts, gear, and relics

Douglas, 2026-10-16: the hybrid that names towns and people should also name monsters, equipment, every item type, and named artifacts.

Towns and people already compound in `onomasty.js`. This version is the other three.

## What was closed, measured

A unique's title was 20 prefixes by 19 suffixes, 380 names, and the beast's kind was passed into `uniqueName` and never used. A procedural relic was the word Relic plus one of 16 affixes, and nothing called `namedArtifact`. Calling it threw: `PG.artifactTier` is not a function. The tier lives at `artifactTier` in `polyglot.js`. A forge that restocked one town said two names, because the first called-name was hashed from the item's uid and a uid carries the clock. `proof_harness` caught it.

## What this version does

- `live/src/thingnames.js` compounds with the same `fuse` the people's names use. A unique's title has 26,880 forms, a called-name 1,281, a procedural relic 16,160. Each is more than sixteen times the closed list.
- The old title, the old Relic affix, and the bare item name each still come up one time in four.
- The kind of beast is in the unique's name.
- A piece of gear, a phial, a writ, or a device takes a called-name three times in four. The called-name is not a bonus. The wand list itself is not rewritten. The hash is the piece: name, kind, slot, depth, bonuses. The same piece restocks under the same name.
- A unique's ordinary loot wears the procedural relic's name. The steel's bonuses stay the steel's. An authored relic, the Grass-Lamp and the rest, keeps its own name. The relic's grade stays on the relic and is not added to the loot.
- The tier is asked of `artifactTier`, which is the function that exists.

## Not this version

- Portraits were not looked at. A filename is not a sex.
- The player's own sex is not chosen.
- The three army-size numbers are not chosen.
- Edge pieces are not built. Countryside armies and Great-Game hosts are not built.

## Measured

- `tools/thingnames_harness.mjs`: all ok. Four hundred uniques, 101 still the old title, each one a goblin. The goblin keeps the old vigor. Two hundred swords, 45 keep the list name, and none gain a bonus.
- `tools/proof_harness.mjs`: all held. The same town restocks the same name. One shelf read `a hoar travel-tabard, called Hereheard, ember-proof`.
- Self-check: 129 modules, 0 failing.
- Battery `_out/battery-v1098/SUMMARY`: 70 ok / 0 not.
- Asar verifier: `ASAR OK v10.98`. The muted probe reported `10.98.0`.
- Receipt `_out/release-v10_98.sha256`: itch 470 files (240.2 MB), FULL 785 files (269.1 MB), archive 3516 files (1024.4 MB), win-unpacked 178 files (623.2 MB), exe 527.9 MB. Nothing uploaded. The zip was sealed before this stamp, and it is not rebuilt.
