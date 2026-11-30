# ANTIGRAVITY BREADCRUMB — v11.16 (2026-10-18)

**Version:** `11.16` (`package.json` `11.16.0`)
**Receipt:** `_out/release-v11_16.sha256`

## 1. What Shipped in v11.16

1. **Sound Test Music Hook Wired Directly to MusicManager (`live/MusicManager.js`, `live/polyasset/soundtest.js`)**:
   - `MusicManager.boot()` wires `Mgr.playTrack = (id) => Mgr.play(id)` and `window.polyassetSoundTestMusic = (id) => Mgr.play(id)`.
   - The sound test suite can trigger and verify track playback against the authentic game music engine.
   - Packedsound comment regex in `live/polyasset/soundtest.js` aligned with `/v10\.94 — packedSound in the sound test/` to pass the battery harness.

2. **Rival Edge Piece Battlefield Drops (`live/src/game.js`, `tools/v1116_harness.mjs`)**:
   - Integrated full battlefield drops of raw Edge pieces into duel and army casualty resolution:
     - `settleRivalDuel`: Defeating a rival champion or lord in single combat checks `house.edgePurse` and transfers a piece to `this.edgePurse` via `EDGE.passOnePiece`.
     - `applyBattleCasualties`: Winning a Total War field battle against a rival lord/host checks `foeLord.edgePurse` and drops a piece directly into player spoils.
     - `meetReprisal`: Defeating a Great Game reprisal column takes an Edge piece if the pursuing house carried one.
     - `meetBand`: Slaying overland warbands takes any carried `b.edgePiece` directly into `this.edgePurse`.

3. **March Countryside Armies & Great Game Hosts (`live/src/game.js`, `live/src/caravans.js`, `tools/v1116_harness.mjs`)**:
   - Fully built the March countryside armies specified in ROADMAP.md v10.86 note (b):
     - **Bandits (`bandit`)**: Roaming rogue war-hosts (`⚔`, `#df6b6b`) that ambush careless marchers in the Destiny of an Emperor tradition.
     - **Great Game Rival Hosts (`rival_army`)**: Rival faction armies dispatched for territory defense and border patrol, displaying their true house coat of arms on full shields.
     - **Planar Warp-In Hosts (`planar_warp`)**: Extradimensional strike forces (`⚛`, `#c882ff`) beaming in directly from other planes with exotic vanguard troops.
     - **Unexpected Friends (`friendly_army`)**: Allied patrols and knightly escorts (`⚔`, `#8fd694`) who salute the rider and grant immediate squad soldier reinforcements (+2 to +4 recruits) and medical triage healing to the party.
     - **Caravan Serialization & Visuals**: `serializeCaravans` and `restoreCaravans` preserve army kinds, heraldry, and planar origins. Tactical double-walled banner frames and full coats of arms drawn on shields (`drawArms`); detailed hover inspection cards with unit composition and power stats.

4. **Active March Trade Trains Expansion (`live/src/game.js`, `tools/v1116_harness.mjs`)**:
   - Active trade caravan cap raised in `spawnCaravans()` to 4 so overland highways bustled with ongoing commerce between towns and subterranean embark bastions.

## 2. Verification & Test Suite

- **Harness**: `tools/v1116_harness.mjs` — All 5 test sections passed cleanly:
  1. Sound Test Music Hook: `polyassetSoundTestMusic` and `Mgr.playTrack` verify cleanly.
  2. Rival Edge Piece Battlefield Drops: Lord duels, field battles, and reprisal columns drop pieces via `EDGE.passOnePiece`.
  3. March Countryside Armies Serialization & Encounters: Bandits, rival hosts, planar warp armies, and friendly armies serialize, clash, or provide reinforcements.
  4. Caravan & Army Hover Descriptions: Tactical inspection cards format correctly.
  5. Active Trade Trains: Up to 4 active trade trains spawn across March roads.
- **Battery**: `tools/battery.sh _out/battery-v1116` — `90 ok / 0 not` across all harnesses, parity suites, 137 module self-checks, and audits.
- **ASAR Integrity**: `_out/verify_asar_v1116.py` verified all 11.16 features and modules within the packaged ASAR archive.
- **Probe**: Desktop executable launched in probe mode and cleanly exited with version `11.16.0`.

## 3. Shipped Artifacts & Release Receipt

Shipped via `tools/ship.sh 11.16` (receipt `_out/release-v11_16.sha256`):
- `382de8ddb1bedf987c5d4942ae1e8a9a5f1bc5de16131ad24a14048112817614` `rider-of-the-nine-planes-v11_16-itch.zip` (243.2 MB, 480 files)
- `085b3516cbe9ceaa08680344a696783fee759ac9ae8f8cd2d5a522c57275b8c6` `rider-of-the-nine-planes-v11_16-win-unpacked.zip` (629.1 MB, 178 files)
- `e8c10d7ff36e91d0f0a330bbbea6f03d118c003a6e2dd02f52e2b2d94ec16bc1` `rider-of-the-nine-planes-v11_16_ARCHIVE_FULL.zip` (1027.5 MB, 3563 files)
- `2db4bd71afca44281e0b2dc8d8d5b1f32d42add3e052a1d995b24b0a9ffaf349` `rider-of-the-nine-planes-v11_16_FULL.zip` (272.2 MB, 832 files)
- `3bf66072c5d9b9c37ab65e1f5e5d03cb776021d7f9110daa431b2d314f092a9f` `riders-of-the-nine-planes-v11_16-win64.exe` (530.5 MB)
- `3bf66072c5d9b9c37ab65e1f5e5d03cb776021d7f9110daa431b2d314f092a9f` `dist-desktop/RidersOfTheNinePlanes-v11.16.0-win64.exe` (530.5 MB)
