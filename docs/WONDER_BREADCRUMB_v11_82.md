# WONDER BREADCRUMB v11.82 — The farther reading

_Grok, 2026-10-24. Douglas: double the tricks, and the new ones must be consistent with the game and make it richer._

The six new dungeon tricks read laws the game already had. No second damage scale, no seventh wing, no extra Malbolge seals, and the cadastre stays nine leaves.

## What a plane id now does

`familyKey` resolves a plane id, a family id, or the plane object to the family, which is where the law sits. Home ids are their own keys, so the Steppe, the Ember Wastes, and the rest of the Nine stay byte-identical under the old calls. An outer id such as `salt_shallows` or `gilded_approach`, and a farther id such as `shoal_1` or `under_most`, now take that family's traits and the water, ground, and siege sentences that family already owned.

Three farther families add a flag the field already knew, with their own sentence:

- Shoal and tidemarsh are tidal, the same flood the salt already uses. The sentence is theirs, not "an age ago."
- Gilt takes a permit of 8. The mint's receipt is not Form S-9.
- Marrow and ossuary have a roof. The line says vault or crypt, not stalactites.

Gale does not take the fire-pot loft. Light weight already carries its stones. Siltbed and loess add no flag; their traits are the law.

## The six tricks

Layouts stay eight. The trick list goes from six to twelve. A deadfall and a long fall are both withheld on the first plane. Deeper planes roll either. The old deadfall is still one plane.

- **Ring-wall.** Opens the cross of wall only when `arcanaMatch` says the mount beats the plane. That is the lists' edge, and the lists now speak the same sentence under the arcanum line. A cross-ring pair scores 0 and the wall stays, with a nick of 2. The edge number was not changed.
- **Still-lock.** The rune-lock's opposite. It pays three essence plus the depth only at momentum 0. Any stride leaves it shut.
- **Undertow.** Always takes the stride. On the salt family, or on a farther family whose law is tidal, it also hurts and shifts the rider. One tide.
- **Clerk's stamp.** Gilt, gilded, and the bureau ask for four essence or the stamp stays. Every other plane asks for two. The pay is one scale everywhere: two plus the depth.
- **Hollow wall.** Highly morphic opens the cross. Static stays and bites 3. Alterable opens the one stone and is spent.
- **Long fall.** The deadfall's hurt. Heavy weight falls two planes. Light weight does not go through. Subjective weight falls one plane only when the rider arrived with a stride. The chronicle and the shatter sound happen only when the floor actually gives.

## The Aleph and the book

The wonder's name stays. The first look fits reach plus the fifty-four planes and centers on the middle realm. Home clears that fit so the next opening measures again. A chosen realm stays chosen. The descent ladder is not fifty-four rows. When the window is not already in the farther ring, the line under the title names brine, silt, gale, marrow, and gilt.

The chancery still holds nine leaves. A plane that does not fit is refused once, in the log, and `MAX_PLANES` stays 9. Odin's cadastre was not widened. `FAR_RING :: 27` sits beside it and is not a subscript of the 9×8 book.

## What the languages actually gained

Polyitch brag, after the citations, still marks every language EARNED. The new header lines are one each in C, Odin, Rust, and Zig (39, 28, 20, and 49). Malbolge stayed 981. The other eight languages were not given a second copy of a table. Rust `far_edge` and the Odin farther-slot exports are source. Their wasm was not rebuilt. JS remains the edge the duel and the ring-wall use. The Zig `TILE_N == 22` assert was not recompiled this sitting.

## Proof

`tools/v1182_harness.mjs` printed `V1182 OK` before the battery. Graft `_out/graft_farread_v1182.py`. Cache-bust: every `?v=` in `live/index.html` is 11.82.

`tools/battery.sh _out/battery-v1182` — `BATTERY DONE 161 ok / 0 not`. Asar checker `_out/verify_asar_v1182.py` printed `ASAR OK v11.82`. `tools/ship.sh 11.82` printed `SHIP DONE`. Probe `"version":"11.82.0"`. Receipt `_out/release-v11_82.sha256`: itch `bb9cca4f1654d31f5fd54b9e98d6ab207f23bd3e28317cbbdd51fb5b655947be`, exe `ca4f5510e6cb200075fbce8dca8a9090cffea1ed4bca0e4950d412b769d9afd9` (same hash for `dist-desktop/RidersOfTheNinePlanes-v11.82.0-win64.exe`). Nothing uploaded.

## Left as they were

Squared bite rates. Tactician thresholds 55/30, on the essence surge only. `assizeVote`. The ceremony shortlist of five. Council continuity. The countryside scale. The sixteen dungeon lithologies. The eight Reach biomes. The Odin cadastre, still 9×8. The twelve spells. The rust modulus, still 5. The six wing kinds. Mounts, still 24. `HOME_PLANE_COUNT` 9. Seed 8840 was not retuned. Polyasset inventory was not run.
