# BREADCRUMB — v11.09 (2026-10-18, Claude) — houses trade everywhere, and the great field seen

Douglas, 2026-10-18: "yes" to rival caravans beyond the March you are riding, and to opening the first battle screen in a real window.

## A house trades whether or not you ride its March

Measured (v9.68 breadcrumb, still true): a rival's trade train was spawned only on the March the rider was on (`spawnCaravans`), and paid its house's chest when it arrived. So a house's trade income depended on where the player happened to be. Wonder stone already travelled abroad (v9.72) and met the house-on-house raid (v9.76).

Now every house with ground and no work rising may send a trade train abroad some seasons: about one in two, seeded per house and season, one on the road at a time (`rivalTradeAbroad`). Abroad it travels by days, meets the same raid rule (`raidAbroad`), and arrives through the same `caravanArrives`, which pays its chest the same half. The trains on your own March are unchanged: you see them and can meet them.

## The first combat frame, opened in a window

`_out/scene_greatfield_v1106.js` through `tools/plate_shots.mjs` (Electron from source, muted) photographed a real house battle with v11.06's headcounts: deployed, closing, engaged, resolved. Render times: 46 ms for the first frame, 7–13 ms after.

**Looking found what no harness had.** The header said "8,068 against 5,474", but the unit list beside it summed to 20,068 for the left side. `_out/wonder/probe_fieldmen.mjs` measured why: six relief contingents joined at strength × 1,000 (2,000 and 3,000 men each), and the header was totted up before they arrived. The army scheme (§1) had measured exactly this row: "a great house's relief = a cousin's".

So this version also does the scheme's **phase 5: relief in its own men.** Strength still decides, as before.
- A sworn house sends 10–25% of its own headcount, by how gladly it comes.
- A vassal captain brings a slice of his liege's headcount: 8% at the first remove, 5% deeper.
- A client town sends ten men a soul, from 40 to 600.

`hostScene` now recounts both sides after the plan brings the relief on. Photographed again: the header reads 9,541 against 5,906, the unit lists sum to exactly that (4,226 + 1,153 + 2,689 + 461 + 461 + 45 + 45 + 461; and 2,838 + 811 + 1,825 + 432), and the verdict reads 1,536 lost against 1,140.

## Measured

- `tools/tradeabroad_harness.mjs`: all ok. Thirty houses sent 364 trade trains abroad in 24 seasons, one on the road at a time each. 95 arrived through `caravanArrives` and paid their chests; most of the rest met the raid rule that wonder stone already meets. The board's chests gain 4,440 over 24 seasons, about 6.2 coin a house a season.
- `caravans`, `enterprise`, `wonders` and `greatgame` harnesses: all exit 0.
- `tools/armysize_harness.mjs` check 6 (new): the header counts the field as fought (8,368 against 4,958), and no relief contingent comes at strength × 1,000 (455, 455, 45, 45, 45, 45).
- `tools/fieldmotion_harness.mjs` check 4 counted shooters after 45 seconds of battle, and a shooter with an empty quiver is not a shooter (v10.92). With relief in its own men, the levy and the engines had loosed 62 volleys and emptied their quivers by then (`_out/wonder/probe_fieldmotion.mjs`). The check now counts shooters before the volleys.
- The first battery (`_out/battery-v1109a`, 81/2) held the fieldmotion check above and `screens_harness` 66y, the known flake. Ruled out as 66y's cause this time: the follower's sex, i.e. v11.08's plates (`_out/wonder/probe_66y_sex.mjs`, fused 12 of 12).
- Battery `_out/battery-v1109/SUMMARY`: 83 ok / 0 not.
- Asar `ASAR OK v11.09`. The muted probe reported `11.9.0`.

## Not this version

- The army scheme's phase 3 (your side at its real headcount), phase 4 (the road clash on a ratio), and phase 6 (notice and the Falkirk).
- "Each mark is a host, a thousand men or more" is still printed when a relief unit is 45 men. The mark scale from the headcount (`unittypes.markScale`) is not yet what the field draws.

## Receipt

`_out/release-v11_09.sha256`. Nothing uploaded.

- itch `14d0870516e876ed809b45a8389bf1c7652512f19b3a593c78d1d84cd77cb618`, 478 files, 243.1 MB
- win-unpacked `b34d63dc420e595011030f3515fcd07401a0a4fff324f76fe27a61b28239b4d8`, 178 files, 629.1 MB
- archive `50a6ce1c3fc5704c6c9b18427014b21a60b0611237b30b830bf6e1931c85a9b8`, 3547 files, 1027.4 MB
- FULL `f31cfc52a8ee084a6cb00eb9140ee3da035775dbcef72e1d14a7a563f61dfa6d`, 816 files, 272.1 MB
- exe `3002817c5899957d90647036914af7920ed6227dc427f76c187c416aa566e39c`, 530.5 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.9.0-win64.exe`
