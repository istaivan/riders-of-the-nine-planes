# ANTIGRAVITY BREADCRUMB — v11.14 (2026-10-18)

**Version:** `11.14` (`package.json` `11.14.0`)
**Grafts:** `_out/graft_v1114.py`

## 1. What Shipped in v11.14

1. **Total War Battle Defeat HP Scaling to Rider & Mount (`live/src/game.js`, `tools/v1114_harness.mjs`)**:
   - Fixed the issue where losing a Total War-style cutaway battle left the player at full hitpoints in the roguelike or overland screen.
   - In `applyBattleCasualties(scene, c)`, both `this.player.hp` and `this.mount.hp` are now scaled down proportionally to the defeat's severity:
     - Player and foe losses are measured as exact fractions of men brought onto the field (`actualLossFrac = loss / men0`, `foeLossFrac = foeLoss / foeMen0`).
     - On a defeat (`actualLossFrac > foeLossFrac && actualLossFrac >= 0.25` or `actualLossFrac >= 0.50`), the surviving HP ratio is `remainRatio = Math.max(0.08, 1.0 - (actualLossFrac * 0.90))`.
     - In severe defeats (e.g. 80% loss), player HP drops from 36 down to ~10 HP; in complete wipeouts (100% loss), HP drops to ~2–3 HP.
     - On draws or pyrrhic victories with casualties, HP scales moderately (`remainRatio = Math.max(0.30, 1.0 - (actualLossFrac * 0.45))`), while clean victories leave HP completely untouched.
     - Mount HP (`this.mount.hp`) is synchronized with player wounds.
     - On extreme routs (`casF.res.riderFalls`), `riderFallsInBattle()` triggers immediate death and the Unmaking screen.

2. **Rome Total War-Style Regional & Terrain Recruitment Up-Spikes (`live/src/game.js`, `tools/v1114_harness.mjs`)**:
   - Implemented specialized regional recruitment spikes inspired by Rome Total War mercenaries (like Balearic Slingers in the Balearic Islands or Cretan Archers):
     - **Subterranean Mazes / Scree / Caverns / Undermost** (`country === 'maze'` or `caverns` or `under` or crags): Spikes **Balearic Slingers** (`kind: 'slinger'`, `job: 'Balearic Slinger'`).
     - **Forests / Woods / Verdant Snarl** (`forest` or `verdant` or `verdure`): Spikes **Verdure Rangers** (`kind: 'archer'`, `job: 'Verdure Ranger'`).
     - **Rime Expanse / Glaciers / Frost** (`frost` or `rime` or `unmade`): Spikes **Rime Ice-Striders** (`kind: 'spearman'`, `job: 'Rime Ice-Strider'`).
     - **Ember Wastes / Basalt Crags / Sand** (`fire` or `ember` or `kiln` or `sand`): Spikes **Ash-Legionaries** (`kind: 'footman'`, `job: 'Ash-Legionary'`).
     - **Salt Shallows / Coast / Water** (`salt` or `water` or `ford`): Spikes **Brine Corsairs** (`kind: 'slinger'`, `job: 'Brine Corsair'`).
     - **Umbral Reach / Sunless Void / Swamp** (`shadow` or `seal` or `umbra` or `void` or `swamp`): Spikes **Shadow Stalkers** (`kind: 'archer'`, `job: 'Shadow Stalker'`).
     - **Brass Bureau / The Great Cog / Paved Highway** (`bureau` or `cog` or `gilded` or `road`): Spikes **Siege Arbalestiers** (`kind: 'shieldbearer'`, `job: 'Siege Arbalestier'`).
     - **Open Plains / Steppes** (`material` or `plains` or `open`): Spikes **Steppe Outriders** (`kind: 'outrider'`, `job: 'Steppe Outrider'`).
   - Regional up-spikes award bursts of +2 to +4 veteran recruits with elevated attributes (+2 to +3 HP, +1 to +2 ATK), marked `specialized: true`, and accompanied by thematic golden narrative banners.

3. **Fluctuating Down-Pressure & Accrual Balance (`live/src/game.js`, `tools/v1114_harness.mjs`)**:
   - Soldier accrual no longer only ticks upward. Active fluctuating down-pressure (attrition, camp disputes, desertion) is introduced for wilderness marching when squads exceed 1 soldier.
   - **Accrual Balance**: Across all wilderness expeditions, $\ge 75\%$ of accrual pressure is upward ($\sim 88–92\%$ observed across 1,500 march steps).
   - **Rare Sharp Downs**: 90% of down events are a single recruit departure (-1); sharp downs (-2 to -3 soldiers) are statistically rare ($\le 0.45\% \ll 2–3\%$).
   - Retainers never drop below 1 soldier from down-pressure.
   - In friendly towns and the player's own-town territory, down-pressure is completely suppressed (0% in own-towns, $\le 1\%$ in visited towns).
   - Great Game rival vassals and sworn lords similarly experience subtle wilderness lance drift.

4. **Planar-Type Troop Up and Down Biases Across the Nine Planes (`live/src/game.js`, `tools/v1114_harness.mjs`)**:
   - Each plane of existence now exerts distinct environmental biases on troop recruitment and retention:
     - **The Ember Wastes**: Footmen and shield-bearers enjoy +10% recruitment up-bias and heat immunity; unaccustomed spearmen and mounted outriders face +2.5% wilderness down-pressure (*"furnace heat and choking ash of the Wastes"*).
     - **The Rime Expanse**: Spearmen and Ice-Striders enjoy +10% recruitment up-bias; slingers and cavalry suffer +2.5% down-pressure (*"bitter whiteout blizzards and numbing frost"*).
     - **The Verdant Snarl**: Archers and rangers enjoy +10% up-bias; mounted outriders face root-snarl attrition (*"choking briars and strangling root-ways"*).
     - **The Umbral Reach & Caverns**: Subterranean slingers and shadow stalkers enjoy +10% up-bias; open cavalry face dread attrition (*"creeping dread of the lightless abyss"*).
     - **The Salt Shallows**: Corsairs and marine slingers thrive (+10% up-bias); heavy shield-bearers face salt rust and tidal shallows attrition.
     - **The Brass Bureau**: Arbalestiers and pavisiers thrive under mercenary contracts; wild rangers and nomads chafe under bureaucratic stamps and tolls.
     - **The Material Steppe**: Open cavalry and phalanxes thrive on sweeping plains; cavern skulkers feel exposed on the vast steppe.

## 2. Verification & Test Suite

- **Harness**: `tools/v1114_harness.mjs` — All 4 test suites passed:
  - Defeat HP scaling (80% defeat drops 36 -> 10 HP, 100% loss wipeout drops 36 -> 3 HP, 0% victory keeps 36 HP).
  - Rome Total War up-spikes (Balearic Slingers in maze/scree, Verdure Rangers in forest, Rime Ice-Striders in frost, Ash-Legionaries in ember).
  - Accrual balance (91.7% up ratio, 0.46% sharp down rate, 0% down in own-town).
  - Planar troop biases (Archers thriving vs cavalry attrition in Verdant; Footmen thriving vs cold troops in Ember).
- **Regression Suite**: `tools/edgepieces_harness.mjs` and `tools/campmend_harness.mjs` — all ok.
- **Battery**: `tools/battery.sh _out/battery-v1114` — `BATTERY DONE 88 ok / 0 not` (all 88 tests, harnesses, parity suites, and audits passed).
- **Line Count**: `tools/linecount.py` — `1,048,076` lines of hand-written code across 18 languages; `1,167,005` lines grand total.
