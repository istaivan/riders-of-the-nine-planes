# ANTIGRAVITY BREADCRUMB — v11.15 (2026-10-18)

**Version:** `11.15` (`package.json` `11.15.0`)
**Grafts:** `_out/graft_v1115.py`, `_out/graft_v1115_caps.py`

## 1. What Shipped in v11.15

1. **Post-Battle Medical Care (Triage from Pack) (`live/src/game.js`, `tools/v1115_harness.mjs`)**:
   - In minor overland fights (warbands, road skirmishes, nest clashes) and Total War field battles, hurt retainers and ordinary soldiers (and rider) intelligently inspect the baggage/pack for healing supplies.
   - `triageInjuredFromPack()`:
     - Scans for living combatants with `hp < hpMax` across `this.party`, `this.muster`, and `this.player`.
     - Prioritizes treatment by need: the most severely injured combatant (lowest HP percentage) is treated first.
     - Draws healing draughts, elixirs, tonics, salves, and healing food/rations from `this.kit.pack`.
     - Restores hit points up to maximum capacity and consumes items from the pack.
     - Logs comprehensive post-battle triage reports (e.g. *"Post-battle triage: wounded retainers and soldiers treat injuries with Draught of Mending, Hardtack Rations from the pack (+32 HP total)."*).
     - Fully integrated into `afterCasualties(res)`, `roadCasualties`, and `applyBattleCasualties`.

2. **Ordinary Soldier Roguelike Assistance & Arsenal Scaling (`live/src/game.js`, `tools/v1115_harness.mjs`)**:
   - In roguelike dungeon screens (`state === 'play'`), ordinary soldiers under retainers actively contribute to combat:
     - **Combat Damage Assist**: In `companionStrike(c)`, soldiers in `c`'s squad join their officer in battle. Blandly equipped soldiers provide +1 chip assist damage; soldiers equipped with quality weapons, shields, and armor from the town arsenal or nest spoils (`soldierGearQuality(s) >= 3`) provide +2 to +5 assisting strike damage.
     - **Incoming Hit Interception**: In `hurtCompanion(c, raw, striker, ranged)`, living squad soldiers step forward to absorb blows. Bland soldiers intercept 1–2 damage (~25% chance); well-armored soldiers from the arsenal intercept 3–6 damage or up to 50% of the incoming blow (~50% chance) with heavy shields (*"An armored soldier of Brannoc's squad intercepts the strike with heavy shield (-5 dmg)!"*).
     - **Mount & Rider Protection**: In `enemyTurn()`, company soldiers occasionally turn melee strikes away from the rider and mount (-1 to -5 damage).

3. **Rare Battlefield Promotions (`live/src/game.js`, `tools/v1115_harness.mjs`)**:
   - Exceptional ordinary soldiers who distinguish themselves on the battlefield can now rise from the ranks to join the inner retinue:
     - `tryBattlefieldPromotion(tag)`: when `this.party` has open slots (`< Game.MAX_PARTY`) and `this.muster` has living soldiers, the standout soldier is promoted to retainer caliber.
     - Endowed with a unique personal name via `personalName(who, seed)`, elevated hit points (28–36 HP), higher attack (6–8 ATK), and an officer vocation (`Knight`, `Serjeant`, `Veteran`, `Champion`, `Scout`, `Shield-bearer`).
     - Triggered on slaying hostile foes in roguelike combat (~4%) and upon winning overland warband battles (~12%) and nest assaults (~15%).
     - Stamped into the Chronicle and announced with golden fanfare.

4. **Total War Commander Succession (`live/src/game.js`, `tools/v1115_harness.mjs`)**:
   - In Total War field battles and casualty aftermath (`afterCasualties(res)`):
     - When a retainer commander falls on the field (`d.where === 'party'`), the next ordinary soldier in their squad steps forward as replacement commander of that unit.
     - The heir inherits the fallen commander's kit/gear, livery, and squad command.
     - Given a distinctive personal name via `personalName(heir, seed)`, promoted to commander attributes, and placed in `this.party`.
     - Remaining living soldiers in the squad are seamlessly reassigned to follow their new commander (`s.squadOf = heir.id || heir.name`).
     - *"Unless the entire unit is exterminated"*: if the squad was wiped out to the last man, no successor remains, the unit is lost, and the chronicle records the squad's total annihilation.

5. **Dynamic Retainer Squad Caps (Level & Feudal Rank Scaling) (`live/src/squads.js`, `live/src/trickle.js`, `live/src/game.js`, `tools/v1115_harness.mjs`)**:
   - The caps on the number of soldiers in a unit commanded by a retainer dynamically scale based on the retainer's level and feudal rank:
     - `squadCapOf(officer)`: Base riding squad cap is 6 (`SQUAD_MAX`). Increases to 7, 8, 9, up to 12 soldiers for high level (`level >= 3, 5, 7`) and high feudal rank (`rung >= 2, 3, 5`, Serjeant, Knight, Baron, Lord).
     - `squadAccrualCap(officer)`: Base muster unit accrual cap is 24 soldiers. Scales up to 26, 29, 32, up to 40 soldiers for veteran and noble commanders.
     - Governs squad formation (`formSquads`), recruitment ceilings (`tickRecruit`), and overland soldier accrual (`tickRetainerSoldierAccrual`).

## 2. Verification & Test Suite

- **Harness**: `tools/v1115_harness.mjs` — All 6 test suites passed:
  1. Post-Battle Medical Care: Wounded retainers, soldiers, and player healed (+32 HP), pack items consumed, empty pack handled cleanly.
  2. Soldier Roguelike Assistance & Arsenal Scaling: Bland squad (+1 assist) vs Arsenal squad (+4 assist), heavy shield damage interception (raw 16 reduced to 2).
  3. Rare Battlefield Promotions: Standout soldier promoted to Veteran (28/28 HP, 6 ATK), added to party, chronicle stamped.
  4. Total War Commander Succession: Heir inherits command and gear of fallen officer; exterminated squad produces no successor.
  5. Battle & Road Casualties Integration: Automatic post-battle triage on casualty resolution.
  6. Dynamic Retainer Squad Caps: Base (6 / 24) -> Knight (8 / 29) -> Noble (12 / 40).
- **Battery**: `tools/battery.sh _out/battery-v1115` — `89 ok / 0 not` across all harnesses, parity suites, 137 module self-checks, and audits.
- **Line Count**: `tools/linecount.py` — `1,049,465` lines of hand-written code across 18 languages; `1,168,533` lines grand total.

## 3. Shipped Artifacts & Release Receipt

Shipped via `tools/ship.sh 11.15` (receipt `_out/release-v11_15.sha256`):
- `139027532b982eea88c89c4e9099d21d51263ca78cd81ee252f27fa796268cd7` `rider-of-the-nine-planes-v11_15-itch.zip` (243.2 MB, 479 files)
- `7c2942c10973efd6f6d29660c5dc5023ba3be4ef7b6af1574169640ca423fd1f` `rider-of-the-nine-planes-v11_15-win-unpacked.zip` (629.1 MB, 178 files)
- `ac2d0c5eedba0d72ac8e76a3e9d1ba36d32ccc9564d23120eeecd1025366d03c` `rider-of-the-nine-planes-v11_15_ARCHIVE_FULL.zip` (1027.5 MB, 3561 files)
- `bee711b77313d561c42bd83f4c40adab4a2550d08976834fcb79a95ef0dd0aad` `rider-of-the-nine-planes-v11_15_FULL.zip` (272.2 MB, 830 files)
- `fb511bf50c6ca90efa470f3ecc449c8b3d5e0d411e68fbc3a4da3c64ee71e0d2` `riders-of-the-nine-planes-v11_15-win64.exe` (530.5 MB)
- `fb511bf50c6ca90efa470f3ecc449c8b3d5e0d411e68fbc3a4da3c64ee71e0d2` `dist-desktop/RidersOfTheNinePlanes-v11.15.0-win64.exe` (530.5 MB)
- **Probe Report**: `"version":"11.15.0"`, self-terminating, zero lingering instances.

