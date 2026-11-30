# CLAUDE BREADCRUMB — v11.57: The Walls Painted

**Date:** 2026-10-21 · **Agent:** Claude (Opus 5.5, xhigh, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_56.md`

## The brief

Douglas: "as soon as that moves do 11.57 and then in 11.58 start seriously working the fortified town", with 11.58's battle minimap added; and, mid-version, the coronation cutscene: identical arms on both sides, names that do not wrap — "maybe they should not be exclusive … robert the bruce in real life was on both sides … ranked in decreasing influence … the physical size of the coat of arms is bigger per the … stake … cascade their coats pleasingly … like the shields of the french army in henry V (1989) … something really sneaky and 2.5D and curved … you mouse hover over the aggregation … shows the missing text".

## The walls painted (`live/src/wallpaint.js`, `V1157_WALLPAINT`)

One painter, two uses: `paintQuad(ctx, mat, Q, k, t, shade)` draws a stretch of wall through a unit-square map Q(u, v), so the same code paints the traced curtain in the field (projected like the engines) and a flat swatch for the contact sheet. Twenty-one materials (the catalogue's: `fortcraft` stuffs counted), each a face, a coursing and a crest. Towers round or bastion-angled (the kind's `flank`), a gatehouse with doors or a portcullis, breaches as rubble ramps, cracks below half strength, a found false wall at a third. While the painter has drawn the wall, the siege overlay leaves out its block characters for the wall and its towers. The contact sheet (`live/polyasset/walls/wallmaterials.png`) is the painter's own output from the desktop build. Shots: `_out/shots-v1157b/`.

## The traditions drawn (`V1157_SCHOOL_FX`)

`fieldschools` records each working as a picture (`bf.schoolFx`); `Game.paintSchoolFx` draws it by school (the dogs are `BESTIARY.drawCreature` wolves) and two standing signs (Drill's bracket, Lamplight's glow).

## The rider's deeds count again (`V1157_DEED_CREDIT`; the 20%)

`_out/probe_rider_pace_v1157.mjs`: a stanchion on the rider's own ground raised the board's player lord 8 → 20 and the next background tick put it back to 8 (the roll never moved); over ten seasons of a hard plane each season the rider stood at 8 while the median house reached 55. Cause, in the code: V1154_PLAYER_SYNC made the roll the authority (`syncPlayer`: power = house.power), and the five deed sites still wrote only the board. `boardDeed(kind, planeId)` carries the gain onto the roll when the deed lands on the rider's house. **For Douglas:** with deeds counted, a hard plane every season reaches 238 by season 10 against a top house of 78. The deed table (clear 3, warden 8, stanchion 12, seal 30) dates from the inflated board; not retuned without his word. `tools/rider_pace_harness.mjs` (3).

## The coronation's houses (`V1157_CORONATION_SIDES`, `_KEYS`, `_RING`, `_HORSESHOE`, `_CLEAR`, `_STEADY`)

Measured first (`_out/probe_coronation_sides_v1157.mjs`): in 12 of 12 coronations the same houses were drawn in both rows (5–8 of the 8 shown), and no two different houses shared arms — Douglas's diagnosis exactly. STOOD FOR YOU was every house with favour ≥ 6, COMBINED AGAINST every coalition member, with nothing between them. Built, each step looked at in the desktop build:
- both rows keep everyone, ranked by stake on that side (favour; the coalition's own **bite** — power ÷ 8 less the reluctance favour buys), each shield sized by it (0.55×–1.35× of the side's largest), a two-way sign on houses in both;
- the cascade (after the painted Azincourt map) became a **2.5D ring** round the Emperor's arms, then a horseshoe beside him (the first ring's front hid his charge), opening downward (it rose through the style line), held below the style line, and reserving its opened depth so nothing below jumps;
- the key's names wrapped and **balanced** (`wrapBalanced`: the narrowest width keeping the plain line count) and curving round the ring's outer edge;
- point at a side: the ring opens, the shield under the pointer lifts with its full name and stake on a banner, its key line lights.
`tools/coronation_sides_harness.mjs` (5). Shots: `_out/shots-v1157/`.

## The menus, a first map (`tools/menu_reach_probe.mjs`)

From a fresh game on a plane and on the March: seven keys open panes (e/p/I the kit, i/E the bag, H the honours, Tab the atlas), Escape closes every one, no key opens a second pane over the first. Not reached by a fresh game: panes that need a town, a party or a ledger, or are kept under other names (the dominion pages). The map is a start, recorded as PART.

## Next: 11.58 (Douglas)

The fortified town in earnest (ROADMAP `V1156_SOON_TOWN_SIEGES`) and a minimap inside the Total War battles (enemy red, the player blue, click to slew, drag to turn) — `V1157_NEXT_1158`.
