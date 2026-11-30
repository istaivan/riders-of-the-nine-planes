# CLAUDE BREADCRUMB — v11.40: The Days Are Kept

**Date:** 2026-10-20 · **Agent:** Claude (two sessions: `de29e308` wrote the calendar, `0ee82084` finished and shipped it)
**Previous:** `docs/CLAUDE_BREADCRUMB_v11_38.md` (11.39 is in the ROADMAP head entry)

## 0. The relay

Session `de29e308` shipped 11.31-11.39. It then applied `_out/graft_calendar_v1140.py` and stopped at
16:09 PDT with `_out/battery-v1140-first` at 199 ok / 6 not. The 199 is doubled, because a stray
earlier battery appended to the same SUMMARY; the 6 are four distinct suites. v1114 then passed on
re-run, which left edgepieces, ladder and potskey.

## 1. In it

- **The calendar** (`live/src/calendar.js`, `graft_calendar_v1140.py`): 30-day months, 90-day seasons,
  360-day years. A camp is a day, and 48 plane turns are a day. Entering a plane is not a day. Every
  90 days `seasonTurn()` runs the whole former plane-arrival season block. The HUD shows the date and
  the days until wages. There are Ages, and four creation-myth pages in the deck.
- **Pots (fixed, real):** `(pots.loosed | 0) === (this._season | 0)` made never-loosed pots read as
  loosed in season 0. Under the calendar, that is your first 90 days.
- **Hearths (fixed, real, older than 11.40):** `refreshClientSouls` rewrote population and never
  counted a hearth, so every hearth lit by a worked piece or by spoils went out at the next refresh.
  Measured with `_out/probe_edge_v1140.mjs`: 11 souls dropped to 10. Towns now carry `hearths`
  (beside `spoilsHearths`), and the refresh adds both.
- **Edge-pieces harness §5:** it projected from a town never surveyed (`ground` unset). The first
  refresh surveys it and grain falls from 17 to 13. It now refreshes first, as every page does.
- **Ladder harness:** 2,200 turns is 45 days, so no season turned. The harness now turns the
  calendar every 440 turns, with the limit stated. Open question for play: with 90-day seasons, a
  retainer's "seasons served" and "wages settled" points come far slower than before. Not yet
  measured in real play.
- **Screens 55:** the fixture read `g.log.slice(lg5)`. A full log (`LOG_KEEP`) shifts as it pushes,
  so the length need not grow. It now reads the newest lines.
- **W menu (Douglas: "it lets you wear potions and writs"):** `graft_v1140_wearmenu.py`.
  - w offers only letters that fasten, and greys the rest.
  - A non-wearable letter names its own verb (q / r / u / z) and keeps the prompt open.
  - A refused item goes back to its own letter instead of the end of the pack.
  - The row click is u for non-wearables.
  - Proof: `tools/wearmenu_harness.mjs`.

## 2. Found for 11.41 (not fixed here)

`paintArticulatedSoldiers` sizes a man as `manH * p.scale * cellH`. `battlefield.project` returns
`{sx, sy, depth}` with no `scale`, so the height is NaN and canvas draws nothing. If that is confirmed
in a shot, no articulated figurine has ever shown on the Great Field (v10.74 onward, including the
11.29 weapons). 11.41's sprite ranks must size men from the projection, for example by projecting
the head and the feet.

## 3. Queue (agreed with Douglas in `de29e308`)

- **11.41 the sprite ranks:** procedural 8-facing atlases for all 73 troop jobs and the base
  archetypes (stand 1, walk 4, run 4, strike 3, fall 3), livery-tinted. Mount-family bodies come from
  lore and portraits (22 of 96 mounts have portraits), and `mountshape_audit` tracks the art.
- **11.42 SPEND ESSENCE in battle:** one press at 4x the map price. Your horse unit gallops, a
  random roguelike spell fires, and each spell gets its own 3D effect and sound.
- **11.43 named lands and the house:**
  - procedural regions and super-regions per run;
  - titles named from the aggregate ("Baron of X, then Viscount of a sub-continent");
  - lesser regnal numbers;
  - a house history page beside the Emperors list (Dune Encyclopedia's House Atreides article as the pattern, never its text).
- **11.44 marriage, heirs, succession:**
  - heirs are full cavaliers at 16 on new mounts, and the eldest takes over;
  - three roads to marriage (envoy, a house's prince or princess, comrades);
  - marriage lifts as far as the land justifies, never onto the Seat;
  - years per season scoped so heirs come in reasonable time.
- **11.45 the feudal-culture pass.**
