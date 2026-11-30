# v12.03 — The panes answer

2026-11-12, Grok. 11.97 through 12.02 stay sealed. 12.03 is shipped. Nothing is uploaded.

## What this version is

The spell bar, the event log, and the party pane draw the window triple: – scrunches, □ restores, ✕ hides to a pip. In a town those buttons were drawn and then ignored. `drawHUD` runs in a town, and the only handler lived in the play fallthrough, after the town branch had returned. The same return sat on the march. One path now answers `pane:<id>:<verb>` before those returns.

Home is Reset Navigation Panes. On a plane, in a town, and on the march it puts the spell bar, the event log, and the party pane back at once. The Atlas keeps Home for the Aleph. A dominion plate keeps its own Home. A two-part `pane:` key is still a swallow, not a verb. Modals keep the plain red X.

The town map at zoom 1 is fitted between the title and the live spell pane, so the south `@` is not left under the open bar. Zooming in can still slide the map under it. The triple is how you clear that. The march does not draw the triple, and this cut does not add it there. Home on the march still restores the panes for the return.

A Home chip sits beside the spell ribbon, and beside the pip when the bar is hidden. The ribbon hits are stamped again after the log's swallow, and before a trade card or the forge, so the corner beats the band and a later modal still wins.

## The party pane, the same day

The inner six stay the floor. A personal hire still becomes a new row until those six are spoken for, and the seventh still joins the muster. That split is old: the party was the half-dozen on the floor, and the men under a cavalier were a count.

Those men are rows now, under the six. The list is not cut at five lines, and a riding squad is not closed at the old mark of six. A short pane scrolls to the last of them. The footer still says how many squads. A parcel can still be fully manned. The field company still grows on the command cap already set. A thick riding squad is still a harder sell: the purse-hire roll thins as the company grows, and it goes quiet around ten.

`tools/v1203_party_rows_harness.mjs` printed `v1203 party rows OK 20`.

## The pages a town key already named

`I` inside a town set `kitOpen` and the town renderer returned before `drawKitOverlay`. The pack's own keys were gated to the plane and the march, so the page would not have answered even if it had been drawn. `O` did the same for the company. `i` opened the saddlebag on the plane and on the march, and did nothing in a town. The town branch now draws the saddlebag, the pack, and the company, after the honour sheet and before a person met in the street. Escape closes each one and leaves you in the town. A step does not walk under the company page or the saddlebag.

## What this cut does not finish

The pack-loot scheme from 12.02 is untouched. The green circle, the Endow row on a house town, and the one essence purse stay schemed and unbuilt. The larger Wolf's Head work stands as it did. Steam paste sheets, the kernel equivalence proof, the Polyitch merge, Aura's SQLite history, and the adjudication of the five history stores stay unstarted.

## Proof

`tools/v1203_harness.mjs` printed `v1203 harness OK 34`. In a drawn town at 1280×800 and zoom 1, the spell, log, and party corners answer, the Home chip answers, and the south glyph sits above the open spell pane (503 < 590), and still above it when the bar is scrunched or hidden. Atlas Home leaves a hidden bar hidden. `I` draws the pack and Escape closes it. `O` draws the company, a step does not walk under it, and Escape closes it. `i` draws the saddlebag, a step does not walk under it, and Escape closes it. `tools/selfcheck.mjs`: 187 module self-checks, 0 failing. Battery `_out/battery-v1203/SUMMARY`: `BATTERY DONE 186 ok / 0 not`. Screens `12.03`, package `12.3.0`, tally `12.03`.

The v11.85 pane harness still looked for the five-line squad block. It now looks for the roster rows. The v11.90 harness wrote `runSeed` and then `newRun()` replaced it with the clock, so one battery passed and the next failed five stride checks. It now passes `{ seed: 1190 }` into `newRun`, and that harness passed twice.

Shipped 2026-11-12. The muted probe reported `12.3.0`. Receipt `_out/release-v12_03.sha256` (itch `c3bd942c…`, exe `2922221a…`). Electron was not opened for play. The zip's copy of this note was packed before these hashes. Steam build on file is still 11.82. The depot desc says v12.03. Nothing is uploaded. Douglas uploads.

## Unshipped, the same day

A click on a skinny vertical bar keeps the wheel while the pointer stays on that strip. The bars are the party track, the log's 3px bar, the splash and reference-plate 7px bar, and the Aleph realm column. Leaving the strip gives the wheel back. The log band, the splash page, and a reference plate still scroll where they already did. The rest of a pane still zooms. This is not a new version. `tools/v1203_party_rows_harness.mjs` printed `v1203 party rows OK 47`.
