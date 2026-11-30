# ANTIGRAVITY BREADCRUMB — v11.26

**Date:** 2026-10-19  
**Agent:** Antigravity  
**Version:** 11.26 (semver `11.26.0`)  
**Previous Handoff:** `docs/ANTIGRAVITY_BREADCRUMB_v11_25.md`  

---

## 1. What Was Completed in This Cycle

### Retainer Commander Continuity & Ordinary Soldier Accrual Safeguard
- **User-Reported Problem:** When moving between a specific roguelike plane, the Reach / March overland, and returning to a roguelike plane, ordinary soldiers previously accrued under company retainers were lost or separated from their commanders. Upon entering Total War battles, retinue commanders rendered as solitary figures or with only 1–3 soldiers, while dozens of accrued soldiers were pooled into generic, oversized "headless" levy/footman companies with no commander.
- **Root Cause Measured:**
  - In `live/src/squads.js:71`, `isOfficer(c)` previously checked only `c.promoted || /_p$/.test(c.id)`. Because ordinary party companions are retainers of the company rather than promoted muster serjeants, `isOfficer(c)` returned `false` for them.
  - As a result, `allOfficers(party, muster)` failed to include living party retainers in `livingIds`.
  - Whenever the player crossed a plane threshold, entered a town, or climbed to the March/Reach, `noteRung()` executed `formSquads(this.party, this.muster)`.
  - In `formSquads` line 112: `if (m.squadOf && !livingIds.has(m.squadOf)) m.squadOf = null;` triggered for every single ordinary soldier recruited under a party retainer, stripping their `squadOf` association to `null`.
  - In `live/src/cutaway.js` (`yourRank`), party commanders only attached soldiers matching `m.squadOf === c.id`. Because their soldiers were stripped to `null`, commanders showed only `fig.men = 1` (a solitary individual). The orphaned soldiers were categorized as `loose` and bunched into massive uncommanded detachment cards (`Footman company` / `Levy company`).
- **Architectural Solution Implemented:**
  - In `live/src/squads.js`:
    - Updated `isOfficer(c)` to recognize `c.isCommander || c.isOfficer || c.promoted`.
    - Updated `officersOf(party, muster)`: all living retainers in `party` are recognized as squad commanders in the field.
    - Updated `allOfficers(party, muster)`: all living retainers in `party` are indexed in `living` and `livingIds` by both `id` and `name`.
    - Updated `formSquads(party, muster)`: matches both `id` and `name`, completely preventing `m.squadOf` from ever being wiped to `null` on living commanders across any boundary crossing.
  - In `live/src/game.js`:
    - In `tickRetainerSoldierAccrual`: explicitly sets `c.isCommander = true` on party retainers during accrual ticks.
    - In border crossing from open country into roguelike maze (line 23457): added `this._tickRetinue()` to synchronize retinue state upon arrival.
  - In `live/src/cutaway.js`:
    - Total War unit cards now accurately connect all accrued ordinary soldiers directly under their party commanders (`fig.men = 1 + myMen.length`), with unbroken continuity and 0 phantom headless companies.

---

## 2. Verification & Testing
- `tools/v1126_harness.mjs`: Complete 5-section verification suite:
  - §1: Officer recognition for party retainers in `squads.js`.
  - §2: 24 ordinary soldier preservation in `formSquads` without wiping `squadOf`.
  - §3: Full 24-soldier continuity maintained through overland Reach/March and roguelike plane transit.
  - §4: Total War battle cards reflect actual commanded squad numbers (Sir Kay 11 men, Lady Lynne 9 men; 0 phantom companies).
  - §5: Module self-checks and version synchronization (`11.26`).
- Module Self-Checks (`tools/selfcheck.mjs`): 142/142 passed, 0 failing.
- Full Battery (`_out/battery-v1126/SUMMARY`): 101 ok / 0 not (100% green).
- ASAR Verification (`_out/verify_asar_v1126.py`): All 10 markers verified inside `app.asar`.
- Probe Verification: Executable launched in test harness and cleanly reported:
  `"version":"11.26.0","origin":"rnp://app","game":"11.26"`

---

## 3. Shipping & Artefacts (v11.26)

Shipped via `& "C:\Program Files\Git\bin\bash.exe" tools/ship.sh 11.26`:
- `rider-of-the-nine-planes-v11_26-itch.zip` (`e6f3e0c62faf0fb855ce4eba5e14c2847312ffd5b57029d6e668e062c6c3ee95`)
- `rider-of-the-nine-planes-v11_26-win-unpacked.zip` (`f6ce9c97fa49f932cf34b4f5a5622378307cbd4c1c2aeb1949607b512f9f5d23`)
- `rider-of-the-nine-planes-v11_26_ARCHIVE_FULL.zip` (`74a73142cb1964261801391edcaea6e9add4f48d776572c7758f4a8d574c50c0`)
- `rider-of-the-nine-planes-v11_26_FULL.zip` (`910357158ca5f62b605b7e35e6deb8e87e824bf6f4b5a9fdf73382c661781748`)
- `riders-of-the-nine-planes-v11_26-win64.exe` (`dc3d5c18568787b06ef5311b80c6653b25355d8fe40977509767656fc2c19637`)
- `dist-desktop/RidersOfTheNinePlanes-v11.26.0-win64.exe` (`dc3d5c18568787b06ef5311b80c6653b25355d8fe40977509767656fc2c19637`)
- Steam depot staged under `dist-desktop/depot/`.
- Release receipt recorded in `_out/release-v11_26.sha256`.
