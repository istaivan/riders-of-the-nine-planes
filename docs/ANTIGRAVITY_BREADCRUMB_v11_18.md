# ANTIGRAVITY BREADCRUMB — v11.18 (2026-10-19)

**Version:** `11.18` (`package.json` `11.18.0`)
**Receipt:** `_out/release-v11_18.sha256`

## 1. What Shipped in v11.18

1. **Total War Commander Squad Headcounts & Battlefield Mark Scaling (`live/src/cutaway.js`, `live/src/battlefield.js`, `live/src/squads.js`)**:
   - In `cutaway.js` `yourRank`, party companions and promoted muster officers command their full squad headcounts (`fig.men = 1 + squadCount`) rather than deploying as solitary 1-man units.
   - Squad members assigned to officers are tracked in `squadSet` and are not duplicated as isolated fighters.
   - Unassigned loose muster men rally into cohesive company wings (`<Kind> company`, e.g. `foot company`, `archer company`, `spearman company`) grouping headcount together (`fig.men = list.reduce(...)`), preventing the battlefield from being cluttered with dozens of 1-man units.
   - Figures preserve commander IDs (`fig.id`).
   - In `battlefield.js` `marksFor`, close-magnitude squads (`!g.marksPer`) draw multiple soldier marks scaling up to full squad size (`Math.max(1, Math.min(MARKS_MAX, (men | 0) || 1))`) clamped to `MARKS_MAX` (18), allowing multi-man squads to visually march, maneuver, and fight in formation.
   - In `squads.js` `officersOf`, all living party companions (`c && c.alive !== false && c.id`) are recognized as officers, preventing `formSquads` from clearing assignments or stranding loose soldiers without a command.

2. **Active Remote Great Game Battles for Player Faction (`live/src/greatgame.js`, `live/src/game.js`)**:
   - In `greatgame.js` `syncPlayer`, the player house actively tracks garrison power across all held planes in `playerLord.garrisons = new Map()`.
   - `strengthAt(lord, at)` for `lord.isPlayer` reads local garrison strength from `playerLord.garrisons.get(at)`.
   - In `game.js` `surveyGreatGameDispatches`, remote Great Game battles involving the player's own faction (`defIsPlayer`, `atkIsPlayer`) are fully surfaced as tactical dispatches:
     - `[TERRITORY DEFENSE · <Ground>] Your frontier garrison held against <Attacker>!`
     - `[TERRITORY DEFENSE · <Ground>] Mutual ruin: Your garrison clashed with <Attacker> in <Ground>; heavy field casualties.`
     - `[TERRITORY ALARM · <Ground>] Your garrison in <Ground> was overwhelmed by <Attacker> and the ground was lost!` (calls `contestHoldings()`).
     - `[TERRITORY OFFENSIVE · <Ground>] Your forces carried the field against <Defender> in <Ground>!`
   - Chronicles stamp remote dominion battles in the official history.

3. **Civ 1–Style Territorial Defense Cycle (`live/src/game.js`, `live/src/ascent.js`)**:
   - `stepTerritoryCycle()`: Integrated into `tickBackgroundGreatGame()`, stepping through `this.ascent.holdings` one parcel every 48 player turns on the road in strict sequential order.
   - `cycleTerritoryDefense(season, fullSweep)`: Invoked at every seasonal transition in `endPlayerTurn()`, running a comprehensive review sweep across all parcels held by the house.
   - `evaluateHoldingDefense(h, quiet)`: Evaluates parcel security against neighboring Great Game rival lords:
     - Factors in detached officers with full squads (`(sq + 1) * 3`), standing garrisons, local levy, and physical cavalier retinue presence (`+12` bolster).
     - Identifies bordering rival lords from the Great Game lattice and frontier reach map.
     - Simulates border assaults and probes:
       - **Defense Held**: Garrison beats back the assault (`[TERRITORY DEFENSE · Parcel <Desig> (<Plane>)] <Garrison> repulsed an assault by <Rival>! The parcel stands fast.`), inflicting power attrition on the rival house.
       - **Overwhelmed**: Detached officers retreat with surviving retainers (`<Officer> retreated with surviving retainers`), parcel transfers to the conqueror via `loseParcel`, and triggers the dramatic parcel lost ceremony (`parcelScene('lost', ...)`).
       - **Quiet Borders**: Reports steady vigil (`[TERRITORY CYCLE · Parcel <Desig> (<Plane>)] <Garrison> stands guard. Borders quiet.`).

4. **Splash Screen Tactical Reference Updates (`live/src/screens.js`)**:
   - `STORY.holding`: Updated heading to `A PARCEL & TERRITORIAL DEFENSE`. Features complete explanation of the 48-pace turn stepping, seasonal review sweep, detached officer garrisons, and includes a clear ASCII territorial flow diagram:
     ```
       [Parcel A]  ──────>  [Parcel B]  ──────>  [Parcel C] ...
           │                    │                    │
        Standing             Detached             Frontier
        Garrison             Officer              Watch
        (Local Watch)        (Squad at Arms)      (Border Probe)
     ```
   - `STORY.warledger`: Updated heading to `THE WAR LEDGER & REMOTE WARS`. Explains the background Great Game battles across all 27 planes and garrison defense counterplay.
   - `STORY.battle`: Updated heading to `HOW A FIGHT PLAYS OUT & SQUADS`. Explains full squad fielding for commanders, company wing grouping for loose muster, and includes an ASCII tactical squad diagram:
     ```
         [ Cavalier ] ─────── [ Retinue Companion ] ─────── [ Muster Wing ]
             │                         │                           │
          Personal                 Squad of                   Foot Company
           Banner                  6-12 Marks                  Front Line
     ```

## 2. Verification & Test Suite

- **Harness**: `tools/v1118_harness.mjs` — All 5 test suites passed cleanly:
  1. `marksFor` multi-soldier scaling on close magnitude squads (1, 6, 12, clamped to 18).
  2. `squads.js` `officersOf` & `formSquads` retinue preservation and squad assignment.
  3. `cutaway.js` squad integration in Total War column scenes with company wings.
  4. Territorial Defense Cycle (`stepTerritoryCycle`, `cycleTerritoryDefense`, `evaluateHoldingDefense`) & Great Game remote battle evaluation.
  5. `screens.js` splash screen content, headings, explanations, and diagrams.
- **Battery**: `tools/battery.sh _out/battery-v1118` — All test suites, parity suites, self-checks, and audits verified.
- **Line Count**: `tools/linecount.py` updated `live/src/linecount.js` — 219,076 JS lines, 1,052,200 hand-written code lines across 1,190 files.
- **ASAR Integrity**: Built and verified with `tools/ship.sh 11.18`.
