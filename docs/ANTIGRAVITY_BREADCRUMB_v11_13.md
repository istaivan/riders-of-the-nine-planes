# ANTIGRAVITY BREADCRUMB — v11.13 (2026-10-18)

**Version:** `11.13` (`package.json` `11.13.0`)
**Grafts:** `_out/graft_v1113.py` through `_out/graft_v1113f_fix_edgepieces.py`

## 1. What Shipped in v11.13

1. **Retainer & Commander Ordinary-Soldier Up-Accrual System (`game.js`, `tools/v1113_harness.mjs`)**:
   - Solved the weirdness where Total War style battles had commanders with only 1 soldier beneath them.
   - Retainers and commanders across ALL factions (the player's companions and muster officers, plus Great Game rival and sworn lords' vassals/escorts) now have an up-accrual chance to attract and accrue ordinary soldiers under their banner on every movement action (`finishStride` in delve, `marchMove` on overland, `townMove`/`townClick` in town).
   - Accrued soldiers are assigned realistic archetypes matching their commander's vocation (Archer, Spearman, Shield-Bearer, Outrider, Footman), given uninjured baseline statistics (`man.hp = man.hpMax`), unique names via `personalName()`, and tracked under `squadOf`.
   - **Three-Tier Intensity Scale**:
     - *Tier 0 (Wilderness / Field)*: 60% chance for <= 1 soldier; 25% for < 6; 10% for < 12; 3% for < 24.
     - *Tier 1 (Visited Town Touch / Stay)*: 100% chance for <= 1 soldier (+50% chance for a second); 65% for < 6; 35% for < 12; 15% for < 24.
     - *Tier 2 (Faction's Own-Town / Territory)*: Immediate surge of 2–3 recruits when <= 1; 90% for < 6 (+50% chance for a second); 65% for < 12; 35% for < 24; recruits receive home-levy stat boosts (+2 HP, +1 ATK).
   - Rival lords' vassals similarly accrue lances (field 50%/20%/8%, visited town 75%/35%/15%, own holding 90%/50%/25%), and sworn lords accrue escorts.

2. **F10 Debug Elevation Initial Squad Grants (`game.js`)**:
   - Pressing F10 (`debugElevate` / `debugTestGrants`) immediately grants an initial squad of 3–4 ordinary soldiers in `this.muster` under each newly recruited retainer.
   - Initial squad recruits are given `held: []` to guarantee preservation of the shared `ROT.RNG` sequence for pack gear and utility items across seeded harnesses.

3. **Total War Battlefield Unit Card Squad Headcounts (`cutaway.js`)**:
   - In `cutaway.js`, `yourRank` now stamps retainer squad headcounts onto unit cards (`fig.men = Math.max(1, (c.men | 0) || (1 + squadMen))`), and loose muster men stamp their own numbers (`fig.men = Math.max(1, (m.men | 0) || 1)`).
   - `foeRank` calculates and stamps unit headcounts for enemy formations based on strength/hp, ensuring neither the player nor the enemy ever enters battle as solitary 1-man units.

4. **Dwarf Fortress Embark Regional Integration & Delve Caravans (`country.js`, `game.js`)**:
   - `countryOf(map, id)` cleanly distinguishes open countryside (`'open'`, pastoral ground where towns and farms thrive) from subterranean delve embark bastions (`'maze'`, bedrock descents marked with `⛊`).
   - Implemented `spawnDelveCaravans()` connecting delve embark bastions with neighboring towns to reflect mutual trade between underground expeditions and surface agricultural centers.

5. **Guaranteed Overland Warband Spoils (`game.js`)**:
   - Defeating overland red armies (nest warbands) guarantees dropped spoils into the pack: at least one piece of forged weapon/armour gear, a restorative/utility draught, and coin.

6. **Endow Town Spoils Retainer Priority (`game.js`, `tools/edgepieces_harness.mjs`)**:
   - In `endowTownSpoils(site)`, `bestGift` pass-down is restricted to living retainers in `tiers[0]`, ensuring common muster soldiers do not absorb town endowment gear.

## 2. Verification & Release Receipt (`_out/release-v11_13.sha256`)

- **Battery**: `_out/battery-v1113/SUMMARY` — `BATTERY DONE 87 ok / 0 not`
- **ASAR Verification**: `_out/verify_asar_v1113.py` — `ASAR OK v11.13` (8/8 markers verified inside `app.asar`)
- **Muted Probe**: `probe reported: "version":"11.13.0"`
- **Artefacts**:
  - `2cddc4d09bc3e8e50d374d69afc9611e2e3f5bf9d90afa3eadbcad5d6ba914c4`  `rider-of-the-nine-planes-v11_13-itch.zip` (243.2 MB, 479 files)
  - `9d1ab720015f17309c4885d8a1d448efb8e0f72b74d9f2eb49f72f7e60b18165`  `rider-of-the-nine-planes-v11_13-win-unpacked.zip` (629.1 MB, 178 files)
  - `da95ef3aca27e9621e8d488fbc28889a4ebc912d4c0d84b5a32b7617ccc406e4`  `rider-of-the-nine-planes-v11_13_ARCHIVE_FULL.zip` (1027.5 MB, 3557 files)
  - `9a32c5f81f7f37d473008bb677969f844b867189358b401025ea197822feaf4f`  `rider-of-the-nine-planes-v11_13_FULL.zip` (272.2 MB, 826 files)
  - `226e8d28ffdcd4760f215a0fe2c6fae9f25b3adee55b6515543e9dea2eff76df`  `riders-of-the-nine-planes-v11_13-win64.exe` (530.5 MB)
  - `226e8d28ffdcd4760f215a0fe2c6fae9f25b3adee55b6515543e9dea2eff76df`  `dist-desktop/RidersOfTheNinePlanes-v11.13.0-win64.exe` (530.5 MB)

