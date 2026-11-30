# BREADCRUMB — v10.94 (2026-10-17, Claude) — the budget sweep: fewer filespecs, nothing lost

Douglas: "a vigorous budget sweep to get file count down, being careful in refactoring stuff not to lose ANY features per the additive philosophy... polyasset budget for sure, and if polyitch doesnt yet have a budget switch then lets invent one" — "as always polyitch and polyasset themselves get improved as the game gets improved" — "the philosophy of full and archive is to catch all the things so the LLM doesnt fail to give them to the user. with that said the idea is to retain all the Stuff just in fewer Filespecs".

## What moved, and where it still is

**The FULL zip bundles source folders.** `polyitch.toml [budget] full_bundle` names `malbolge/progs`, `ue5`, `steam` and `polyitch_ballast`. The FULL zip carries each one as a single inner `<folder>.bundle.zip`, with a `BUNDLE_MANIFEST.txt` that gives every file's size and sha256.
- After FULL is written, `package_zips.py` re-reads every member and checks its sha256. On a mismatch it removes the FULL zip and the run fails.
- `python tools/unbundle.py <unpacked FULL folder>` puts the folders back. It never overwrites, and `--check` only lists.
- ARCHIVE_FULL is unchanged and holds everything loose.

**v10.92's cut is undone.** v10.92 had kept the Steam capsules and the stall dump out of FULL. They are back: the capsules ride in `steam.bundle.zip` and the stall dump is loose. The only things FULL leaves out are byte-identical copies:
- `steam/soundtrack/content/`;
- the UE5 import staging copy of `live/polyasset`.

ARCHIVE keeps both.

**Polyitch's `budget` switch (new in polyitch 0.1.27).** `polyitch budget [--lean]` lists what a browser never fetches in the web root: compile intermediates (.o, .obj, .pdb, .lib…) and the `.br`/`.gz` twins nothing names.
- With `--lean`, or `[budget] lean = true`, it moves them into `polyitch_ballast/`, keeping the same relative paths. It never deletes. `polyitch build` does the same sweep before zipping when lean is set.
- Here it moved 19 files: 18 `pkg-csharp` `.br`/`.gz` twins and `pkg-d/d_module.o`.
- They now ride in FULL inside `polyitch_ballast.bundle.zip`, and loose in ARCHIVE.

**Ornament voices come from the pax (new in polyasset 1.26.12).**
- `polyasset consolidate --pack --keep --only ornaments` put the 15 loose ornament `.doa` files into `ornaments/bundle.pax` beside the six already there.
  - The tool used to rewrite the pax from the loose files alone, which would have dropped those six. It now carries every existing member byte for byte and reads the whole pax back before replacing it.
  - The pax as it was before this run is kept in `_out/pax-before-v1094/`.
- The glue learns `polyasset.packedSound`. `rider_ornaments.js` and `soundtest.js` now try the loose `.doa`, then the pax, then the `.wav` twin.
- `package_zips.paxed_house_files()` leaves a loose house file out of the itch and FULL zips only when the pax holds `house/<name>` with equal bytes. ARCHIVE keeps them loose.
- A gain: the six voices that were already packed had been falling back to the `.wav`. They now play their house file.

**Counting a built zip (new in polyasset 1.26.12).** `polyasset budget --zip <built.zip>` counts a built zip against both ceilings and opens inner bundles and paxes to report what they carry. On v10.93's FULL it measured 994 of 1,000 files, 1,141 kept.

## Measured

- `tools/packedsound_harness.mjs`, run with the 15 loose `.doa` files serving 404s as they will on itch:
  - each of the 15 decodes from the pax to samples identical to the loose file;
  - all 21 ornament voices play the house file, none the twin;
  - the pax is fetched once.
- `package_zips.py --plan`: itch **467** (v10.93: 483), FULL **770** (v10.93: 994; four bundles hold 267), ARCHIVE **3,501**.
- Tests: polyitch 68 unit tests pass; polyasset's 18 shared tests pass.
- Snapshots: `prior versions/polyitch v0.1.27 …` and `prior versions/polyasset v1.26.12 …`.

## Shipped

- Battery: 66 passed, 0 failed (`_out/battery-v1094`).
- Receipt: `_out/release-v10_94.sha256`. Nothing was uploaded.

| Zip | Files | Size |
|---|---|---|
| itch | 467 | 240.2 MB |
| FULL | 772 | 269.0 MB |
| ARCHIVE_FULL | 3,503 | 1,024.3 MB |

The plan said FULL 770. The two extra files are this breadcrumb and the new harness.

`polyasset budget --zip` on the shipped FULL counts 772 filespecs holding **1,197 files**: 439 of them sit inside 14 inner bundles and paxes. v10.93's FULL held 1,141 files in 994 filespecs.

## For the next sitting

FULL has 230 files of headroom again. If it tightens, add more folders to `[budget] full_bundle`; `unbundle.py` restores them. Other polyasset collections already ship pax-only. `consolidate --keep` plus `paxed_house_files` is the pattern for any collection that still carries loose house files.
