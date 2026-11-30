# CLAUDE BREADCRUMB — v11.85: The words fit, and what is cut rolls

**Date:** 2026-11-09 · **Agent:** Claude (Fable 5.2) · **Previous:** 11.84 (same sitting, shipped)

Douglas, in order: audit every screen for slight text overlap and correct it, "particularly the party display pane in the left side of the roguelike display"; "the small orange text below the digital clock SOULS & POWER readout ... bleeds upward into the bottom of that turquoise souls and power line"; a roll "like a repeating hi scores list in old arcades ... then slide back"; "everywhere where youve got an ellipsis truncating horizontal script" the same roll under the pointer, "that includes anything in the music display system with long track titles or album titles"; and: what does not fit the week goes on the roadmap.

## The party pane (graft `_out/graft_party_pane_v1185.py`)

Read off the pane's own numbers, then seen in the shot window:

- **SOULS / POWER had no height.** It was drawn at the bottom of the roster and counted in nobody's height. The squads' gold rows began four pixels into it; with no squads the grey footer sat on it; with neither it was drawn below the pane's box. `partyTallyBand()` is 14 px, one number for `drawPartyPanel`, `partyPanelHeight` and `partyPaneRect`.
- A long name ran eighteen pixels into the HP bar (`w - 90`, now `w - 114`).
- The job line ran under the squad / type / power figures. It is cut where they begin.
- The owed mark `¤` sat on the scrollbar's track. It moved left, and the figures give it room.
- "+N more" was drawn at `w - 132` with no `x +` and ran off the pane.

## The roll (graft `_out/graft_marquee_fit_v1185.py`)

- **One place.** All 353 cuts on the canvas go through `Game.ellipsize`. It remembers what it cut (`_mqCut`, cleared each frame). `installMarquee()` wraps the game context's `fillText`: a cut string drawn under the pointer is drawn whole through a clip, holding 0.7 s, sliding out at 45 px/s, holding 0.9 s, sliding back at 110 px/s (`marqueeOffset`). No call site changed. The pointer is mapped through the context's transform, so a line on a scrolled plate answers too. The headless stub has no transform and is left alone.
- **The squads** past five roll under the pointer, a row every 1.1 s to the last captain and back.
- **The music bar**: the track and album titles roll on hover (a few lines of script in `live/index.html`, Web Animations on `text-indent`). The album had no width of its own and could push the buttons; it is cut at 26vw now.

## Two pages that flow (V1185_TEXT_FIT)

Both laid lines at fractions of the height beside neighbours a fixed number of pixels away, so a short window pushed them through each other: the Register's header (the kind line through the tally, the tally through the columns) and the pause plate (the slider's label in the "keep this journey" line). Each keeps its own height now.

## The audit tool

`_out/claude-v1184/overlap_scene.js` is an `RNP_SHOTS_SCRIPT` scene. It wraps the canvas so every text is measured with the real font, reports two texts whose boxes cross with no opaque panel drawn between, and photographs 133 screens (play, company, honour, pause, title, every splash page, the March, all sixty ledger tabs, the city screen). The report leaves through `console.error` into the scratch `saves/error.log`. `_out/claude-v1184/verify_scene.js` is the short one for these fixes: six screens, **0 crossings** after the grafts. Before/after: `_out/shots-overlap-before`, `_out/shots-overlap-after`, `_out/shots-v1185`; the list `_out/claude-v1184/overlap_after.txt`.

Its limits: it does not know about `clip()`, so a scrolling splash page's off-window lines read as crossing the footer; and it only sees what a scene sets up.

## Proof

`tools/v1185_harness.mjs` — `V1185 OK`. Battery `_out/battery-v1185/SUMMARY`. Receipt `_out/release-v11_85.sha256` is the authority on whether the ship completed. Nothing uploaded.

## Measured and NOT fixed — the roadmap (each seen in `overlap_after.txt`, not yet looked at by eye unless said)

| Screen | Crossing | Note |
|---|---|---|
| Company page (O) | the bottom key line "WASD ride · 1-9 cast…" runs through the page's last rows (659 x 16 px) | the largest remaining one |
| Play, bottom log | the "shift+wheel reads on" hint over a log line | |
| The Honour (H) | «101» × «a platoon» | 12 x 14 px |
| Title | four mount names against the "Requisitioned, in triplicate…" line | 2 px |
| March top bar | «-15» × «¤400» | |
| SUCCESSION › Roads | «STANDING» × «NEXT MARK» | column heads |
| MARCHES › Watch | «none» × «none posted» | |
| City screen | «SENDS» × the remit line | |
| Splash: library, achievements, commands, menagerie | header or last row against the footer | needs a clip-aware recorder first |
| Play, seen by eye | the party pane at six rows lies over the first spell cards | a layout question, not a crossing of two labels |
| Pause plate, seen by eye | the plate is translucent over the live log and cards | by design since v0.6; busy on a short window |
| Register, seen by eye | "24 of 96 entered against your name · 250%" | `PG.registerProgress` reads ten times high; and "]]S then TALLY" prints two stray brackets |

Also not done: the squad roll was not seen by eye (the scene's muster did not form squads; the harness holds the arithmetic); the roll needs a pointer, so a pad or a thumb gets the cut line as before; other canvases (offscreen plates) do not roll.

## Still open from 11.84

The readings with no writer (that breadcrumb's table), the 8,396 written-never-read names, the Steam overlay opt-in, `steam_appid.txt`.
