# Gemini 4 Neon — v12.50 Midpoint & Handoff

Date: 2026-11-19. Ships **v12.50** cleanly from v12.49.

## What Shipped in v12.50
1. **`V1250_CASTER_TACTICS`** (`live/src/castertactics.js`, wired in `battlefield.js` & `game.js`; knob `setCasterTactics(false)`):
   - Closes `DEFERRAL_LEDGER.md` v11.77–v11.82 open item: ordinary Total War caster wings now share the `55 / 30` Destiny-of-an-Emperor tactician tiers (`whole` / `clump` / `eye`), `SLOPES.maskedUnits` + `SLOPES.blastFactor` ridge-shadow awareness, multi-company cluster midpoint & piercing `line` aiming, beast/siege-engine/ranged priority, and friendly-fire avoidance on slowing zones.
   - Paints in-flight CP437 + 2D-canvas projected 3D lock-on reticles, piercing beam corridors, and tactical target tags (`CLUSTER x2`, `ANTI-BEAST`, `ANTI-SIEGE`).
2. **`V1250_WOLFS_HEAD_COMPLETE`** (`live/src/wolfplate.js`, wired in `game.js` & `journey.js`; knob `setWolfPlate(false)`):
   - Closes remaining Douglas-approved Wolf's Head / Robin Hood items (`ROADMAP_SOON_THE_WOLFS_HEAD.md` & `outlaw.js` lines 31–35) plus `DEFERRAL_LEDGER.md` v11.97 `rival-attainder-ground`, `session-card`, and `hover-cards-unseen`:
   - **`THE BILL` plate** (`L` on Customs -> `paintWolfBill`): wax seal, crimson-struck dealt signatories, steered & standing Accusers with `[1..5]` playable **Wager of Battle**, all 16 variant titles/blurbs, open roads back, **Rival Outlaw Roll**, and structured **Last Landsraad Yearly Session** record.
   - **Rob-an-Accuser's-Train -> Endow** (`fromAccuser` loot provenance awarding double Ballad + extra good deed), **March `"BILL"` steered-Accuser marker** (`steeredAccuser` + `exposePrice`), **neighbour restitution escheatment** (`b.against`), **symmetric rival outlaws** persisted across `journey.js` saves, and the missing **March HUD `HUE` hover card**.

## Verification
- `tools/v1250_harness.mjs`: 18 ok / 0 failed.
- Full `tools/battery.sh _out/battery-v1250`: `237 ok / 0 not` (`_out/battery-v1250/SUMMARY`).
- Muted-Electron visual tour inspected (`_out/neon-v1250/shots/` & `shots-v2/`), including `DAY`, `TRAVEL`, and `HUE` hover cards, `THE BILL` plate, March `BILL` marker, and tactical caster lock-on reticles.
- Packaged `app.asar` verified by `_out/verify_asar_v1250.py` + full `tools/ship.sh 12.50` (`9/9`).

## Next Natural Priorities (for v12.51+)
- Any live playtest feedback from Douglas on v12.49/v12.50 systems (portals, mount-yank/mischance, plane sieges, tactical caster reticles, THE BILL / Wager of Battle / rival outlaws).
- Remaining `docs/DEFERRAL_LEDGER.md` items (e.g. `nested submenu click-through` audit, Aura asset queue in `docs/AURA_FORMS_TODO_v1243.md` when Aura is active).
