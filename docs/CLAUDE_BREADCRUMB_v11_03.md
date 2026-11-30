# BREADCRUMB — v11.03 (2026-10-17, Claude) — she says she

Douglas, 2026-10-17 (v10.97's ask, still open): "CAdota Ashnothsdaughter should be a female yet the hovertip says no men under HIM yet. lets fully get female ranks and such everywhere in the game consistently". v10.97 wired the one sex fact into the name, the face, the squad card and the advancement lines. It left "the remaining he/him sentences, each needs a reading", and five versions carried that line forward.

## What this version does

Every string that names a person the code holds, and then calls that person he, him, his or himself, now asks the one sex fact (`gender.js pronOf`). That is 51 lines across `game.js`, `elevation.js`, `vices.js`, `parley.js`, `retinuemagic.js`, `nests.js`, `look.js` and `motive.js`:
- a follower helping themself from the pack, taking a gift, or walking out over arrears;
- buying a horse with their own keep;
- a commander's colours;
- a farrier's leg-work;
- a vice's night;
- a hire's terms;
- a lord's quiet settling of a debt.

`pronOf(who)` settles a sex nobody has settled yet before it chooses a word. It uses the same `settleSex` the name forge and the face use, hashed on the person's id or name, so the answer is the same whoever asks first. So a line never reads "they has", and never disagrees with the face drawn later. A lord whose office is neutral (`ruler.set` 'n') is not settled: that house reads "they".

Two lines had no person in hand and now say "their": the party pane's "hover a captain for their men", and the fog footer's "a town of theirs".

Left as written, by reading:
- the elevation self-check's own message;
- the hired troop type ("went to pay for him"): a kind of soldier, not a person;
- the unnamed ostler, where "her" is the mare;
- holding's unnamed officer;
- the Blind Doge: Enrico Dandolo, 1204, was a man in his nineties, and that is history.

The graft (`_out/graft_pronouns_v1103.py`) was GENERATED from the tree: every anchor is a whole source line copied by a script, never retyped (playbook §6f). `--check` counted all of them before a byte was written. The harness's sweep then found one line the first scan had missed (a follower's tune breaking off, `retinuemagic.js`), and `_out/graft_pronouns_more_v1103.py` converted it.

## Measured

- `tools/pronoun_harness.mjs`: all ok.
  - Two hundred people settle once and keep it (99 she, 101 he), and none is called "they".
  - A neutral office stays unsettled and reads "they". A name that says daughter is "she".
  - For 40 people, the face drawn later agrees with the pronoun said first.
  - A woman's vice reads "She is grey for a week". A gift to a woman reads "She has a quiver for it".
  - No swept line names a person and then says "he", outside the lines left as written.
- Battery `_out/battery-v1103/SUMMARY`: 77 ok / 0 not.
- Asar `ASAR OK v11.03`. The muted probe reported `11.3.0`.

## Not this version

- The 17 school plates that are not faces still want repainting.
- Not chosen here: the player's own sex, and the three army-size numbers.
- Edge pieces are v11.04.

## Receipt

`_out/release-v11_03.sha256`. Nothing uploaded.

- itch `4d4d0eda2c82fcb9c26681a6d17476c68951f5893b3eac67a37f7d243d31c255`, 473 files, 240.2 MB
- win-unpacked `9340f28e16d8c98f1cdc44ca1a4cb345679ebf332cee0c05ab80b675f604c5f1`, 178 files, 623.2 MB
- archive `9870b561a798c2d07729669f06ace2d20423b58d540653c22847bf4c4469c841`, 3530 files, 1024.4 MB
- FULL `921a2fcdeed34b056e0841f4a5df4863937872276bba0780a138a42a0ecc2eaa`, 799 files, 269.1 MB
- exe `627c0deb39aa891e676b933308588ab0189c22647d006ccbee5c3627879bb9f6`, 528.0 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.3.0-win64.exe`
