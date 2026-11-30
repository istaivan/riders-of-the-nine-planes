# BREADCRUMB — v11.06 (2026-10-18, Claude) — one army size

Douglas, 2026-10-17 (`docs/ARMY_SIZE_SCHEME.md`): "armies WILL eventually be big when you get close to emperor like 10's of thousands" — "just like total war our men per unit varies by whether theyre archers and stuff" — "everything where an army-size is a needed concept in the whole game". On 2026-10-18, to the scheme's three open numbers: "yes". So the proposal stands as written:
- a house fields **900 × √power** men;
- the unit table is as written (levy 120, foot 100, billmen 80, archers 60, crossbows 60, light horse 40, knights 24, engines with crew 36, naphtha 24, flyers 12, battle magi 8, marines 100);
- a nest is **8 men per point** of its strength.

## What this version does (the scheme's phases 1 and 2, the counting half)

**The defect, measured in the scheme (§1).** The same house was strength × 1,000 men on the host screen and the war screen, and strength × 120 on the field laid out on the plane. "How many men" had no answer.

`live/src/unittypes.js` is the rule, pure and self-checked:
- `menOfHouse(power, scale)` = 900 × √power, at the house's supply × morale.
- The unit table, cutting a body into units of its type's full size, and one man's worth by type.
- The marks the headcount calls for, and a herald's rounding ("4,600 men").

`battle.armyOf` stamps each of a house's wings with its men: the house's one headcount, shared by the wings' strength. Every screen reads that one number:
- the host screen and the war screen (`cutaway.houseFigure` had multiplied by 1,000);
- the field on the plane (`field.layOut` had multiplied by 120);
- the great field (`wingFigure` already preferred a wing's men).

The player's company wings count real people, so they keep their own count.

A war-band, a nest and a band on the road now say their men: a strength of 12 is "96 men".

**Who wins does not change.** Every decision, the board's wars and the field's, still reads each wing's strength exactly as before. A wing's men are its share of the headcount by that same strength, so the Great Game's balance holds by construction, and its harnesses are the proof.

## Measured

- `tools/armysize_harness.mjs`: all ok.
  - A 26-power house fields 4,589 men across its wings; at half supply, 2,295. A 2,000-power house fields 40,249: tens of thousands, not millions.
  - The player's company keeps its count, and the house's men are unchanged by it.
  - The host screen and the war screen both count 4,589 for the same house, and the field on the plane counts the same two houses (44,838).
  - The board's battle reads strength, and stamping men leaves every strength as it was.
  - The nest lines say their men.
- `tools/greatgame_harness.mjs`: the board moves, and somebody is winning.
- `tools/nests_harness.mjs` check 1 had pinned the old hover sentence. It now requires the nest's men in it. The first battery's run is kept at `_out/battery-v1106a` (79/1).
- Battery `_out/battery-v1106/SUMMARY`: 80 ok / 0 not.
- Asar `ASAR OK v11.06`. The muted probe reported `11.6.0`.

## Not this version (the scheme's later phases, each its own version)

- **3. Your side at its real headcount.** `syncCompany` and the column, one count across every screen, so a six-man squad is six on the host screen too.
- **4. The road.** The clash on a ratio of worth (6 against 12 is 6,000 against 12,000), and caravan and settler guards in men.
- **5. Relief and friends.** Contingents sized from the relieving house, and the friend's real retinue.
- **6. Notice and threat, then the Falkirk plot.**
- **Decided on worth.** The battle deciding on men × worth per type rather than strength; it must keep the board's winners.

## Receipt

`_out/release-v11_06.sha256`. Nothing uploaded.

- itch `47ccf481fa589fbbeb838cb0385bba2cc460303289ce4e6c3c5fcafe1ac13569`, 477 files, 240.2 MB
- win-unpacked `e14b2c5ce723c84a2c99513f69afb6536727a6fc3cb5b16e720952ea5c25b9db`, 178 files, 623.3 MB
- archive `f964a8e828a3788b41318ad1e5af3f19bb89e0895068b3db1cc7911e8fb3c631`, 3540 files, 1024.4 MB
- FULL `d95ebb24eb4bbcb97e6221aa22d050a7ce4192372007225909a570a310dfc661`, 809 files, 269.2 MB
- exe `6c1f0071812463be9ef4df502c5fe0eb19b864daa507e410f1a6b66b730d117b`, 527.9 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.6.0-win64.exe`
