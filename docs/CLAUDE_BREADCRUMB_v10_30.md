# CLAUDE BREADCRUMB — v10.30 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v10_20.md`. Version step 10.20 → 10.30
(+0.10). Douglas's steers given while v10.20 shipped, plus two deferrals.

## WHAT YOU CAN SEE, YOU CAN CLICK

- **The green circled D** ("easy-button distribution out of the clogged
  inventory"). Measured (`_out/probes/probe_dbutton_v1030.mjs`,
  `probe_dbutton_kit.mjs`, `probe_hits_v1030.mjs`): with the pack closed a
  click on the D worked; with the pack OPEN — the moment the D exists for —
  it had no click region (v7.85 restores the HUD's regions only when no
  overlay is open), and the pack page is drawn OVER the D (its rows start at
  x=312, the D's circle spans 294–324). Now, with the pack page open, the
  two D's are drawn in the page's own top-left corner, after it, so they are
  seen and win; and the D's click region covers its label (it stopped 60px
  in, half-way through "to the retinue").
- **Every draw-only slider** (audit: the party pane's bar was the only one
  the mouse could hold): the event log's vertical bar, its horizontal bar,
  and `drawVScroll` (long pages, and a plate). `scrollBarHit` registers each
  bar's geometry every frame; one pointer path drags the thumb or jumps to a
  track click and keeps holding. Checked before the pack's zones, never
  through an overlay's row (a pane's own `pane:` swallow does not block its
  bar); it needs no menu region, so the splash pages work too.
- **The wage strip** never ends in an ellipsis: the longest of three forms
  that fits the panel ("Coin 52  Wages 2 (26 seasons)" in the real HUD).

## AFTER F10, THE LEFT-HAND PLATES READ REAL COIN

Douglas: "the F1 menus show the towns generating zero revenue right after
F10 … the leftmost menus suggest they aren't hooked up; the stuff to the
right is happier." Measured (`_out/probes/probe_f10_plates_v1030.mjs`): F10
x3 → 3 parcels, coin 0 on every DOMINION/EXCHEQUER/STORES row ("parcels
remit 0 · towns 0 · factor 0"), two of three cut off. Cause: `debugElevate`
claimed parcels with `claimParcel` alone, skipping `adoptHolding` — the one
door every parcel takes (its ground census, where coin comes from; the
Surveyor; the board; the first garrison). No census → coin 0; no garrison
on another plane → bare → cut off. F10's parcels now come in by the door:
after F10 x3, ¤28 a season across 3 parcels, none cut off (shot
`_out/shots-v1030/02-dominion-after-f10.png`: ¤10 / ¤8 / ¤14).

## TWO DEFERRALS

- **`towncraft.unmetFor`** (ledger CANDIDATE since v9.62): a town's
  improvements read only its works' stores, not what its worked rares
  produce, though `assessTown` paid the rares out. Production is works +
  rares now: a star-metal town (3 iron) raises its Forge. Also answers the
  v9.50 note that rival Reach towns rarely forge (those working an iron
  rare now do, by the same rule).
- **Relief: fog of war over enemy reliefs** (relief.js header since v9.20):
  `scoutReport` — the outriders' word is only as good as the company's
  intel; at 3 it is the truth, below it the count and countdown err, and a
  poor company can be fed a feint (no breach). The HUD and the warning show
  the report; the arrival says when the count was wrong.

## Proof

`tools/mouse_controls_harness.mjs` 8 checks, red before the grafts on all
seven claims; selfcheck 113/0 (towncraft star-metal, relief fog); battery
`_out/battery-v1030/SUMMARY` 53/0 first run. Shots `_out/shots-v1030b/`.
Grafts `_out/graft_mouse_v1030.py` (+ `_b_`, `_c_`, `_d_` — each pass
measured first), `_out/graft_unmet_v1030.py`, `_out/graft_relief_fog_v1030.py`,
`_out/graft_version_v1030.py`.

## SOON (Douglas): do the artisans' outputs reach the soldiers?

Read from the code, 2026-10-14:
- your officers/retainers (the party): **partly** — an artificer's pieces
  reach them only on a hall visit, at a price (`issueSpecialty` →
  `SPECIALTY.issue(spec, this.party, …)`);
- your ordinary soldiers (the muster): **no** — nothing kits them; each
  counts a flat 2 to the levy (`syncCompany`), whatever the workshops make;
- other factions: **no** — a board town's artificer (`sinews.regionArtificer`)
  feeds `townYield` as coin only; no equipment reaches their men.
Proposed (one rule, both sides): a held town's workshop sends part of each
season's pieces to the house's own men — your muster's levy value and your
officers' kit (issued at the season's turn, not only on a visit), and a
rival's `wonderEdge`-style field edge from its towns' workshops.

## Receipt (tools/ship.sh 10.30)

```
ae9a188828be823b93020629a83e10ee26963ec1d1737e0c1dc263f92599d0f1  rider-of-the-nine-planes-v10_30-itch.zip  (240.1 MB)  473 files
4fe1351b217c13b9621fb63bdc7271e84d8da20ed26a28a6a2a4f14c9ece75fe  rider-of-the-nine-planes-v10_30-win-unpacked.zip  (625.9 MB)  178 files
f9c7eeca4b41a9f32d3ca42d140d1d025528f430a6da2399d0bbd441d9bb2db5  rider-of-the-nine-planes-v10_30_ARCHIVE_FULL.zip  (1020.9 MB)  3436 files
ecbb16fb4a912fc536e8f94de92ebf17f176f5e3a2737c05931e9f195bbcac93  rider-of-the-nine-planes-v10_30_FULL.zip  (265.8 MB)  983 files
237ccd9e1d4fa2ef4d66c9ce73832d3affa765f8db7b7d229c081cb524b4c4b7  riders-of-the-nine-planes-v10_30-win64.exe  (530.6 MB)
237ccd9e1d4fa2ef4d66c9ce73832d3affa765f8db7b7d229c081cb524b4c4b7  dist-desktop/RidersOfTheNinePlanes-v10.30.0-win64.exe  (530.6 MB)
```

Nothing uploaded; Douglas uploads.
