# Riders 12.50 breadcrumb: tactical caster wing aiming, the Wolf's Head completed (THE BILL, Wager of Battle, rival outlaws), neighbour restitution escheat & March hover cards

Gemini 4 Neon, 2026-11-19. Continues directly from v12.49 (`docs/NEON_BREADCRUMB_v12_49.md`), closing three long-standing Douglas-approved roadmap & deferral ledger milestones (v11.77–v12.05) with full parity knobs and muted-Electron visual proof.

## 1. Tactical Caster Wing Aiming & Lock-On Reticles (`V1250_CASTER_TACTICS`)
Closes `DEFERRAL_LEDGER.md` v11.77–v11.82 open item (*"ordinary caster wings still aim their own casts at the nearest foe (only the essence surge has a tactician)"*):
- Added pure module `live/src/castertactics.js` (master knob `CASTERTACTICS.setCasterTactics(false)` = exact 12.49 nearest-foe parity) and wired `live/src/battlefield.js` (`casterTick` + `render`) and `live/src/game.js` (`paintCanvasReticles`):
- **One Function, One Scale (`55 / 30`):** Ordinary battle magi wings read the exact same Destiny-of-an-Emperor tactician scale (`surgeAdvice` + unit veterancy/officer rank):
  - `< 30` (`eye`): nearest in-reach foe.
  - `30..54` (`clump`): picks highest-value single in-reach enemy company using `SLOPES.maskedUnits` line-of-sight + `SLOPES.blastFactor` ridge shadow math + target priority multipliers (giant beasts / Edge Beasts `x1.45`, active siege engine crews `x1.40`, enemy ranged/casters `x1.20`).
  - `55+` (`whole`): evaluates pairwise midpoints of close in-reach enemy clusters (for `burst`/`ring`/`cloud`) and piercing multi-company rays (for `line`), with friendly-fire avoidance on slowing zones.
- **Visual Lock-On Reticles:** While tactically aimed spells are in flight (`now < sm.land`), paints both CP437 ground reticles (`paintTacticalReticle`) and crisp 2D-canvas projected 3D ground ellipses / piercing beam corridors with tactical tags (`CLUSTER x2`, `ANTI-BEAST`, `ANTI-SIEGE`).

## 2. The Wolf's Head Completed (`V1250_WOLFS_HEAD_COMPLETE`)
Closes `docs/ROADMAP_SOON_THE_WOLFS_HEAD.md` & `live/src/outlaw.js` (lines 31–35) remaining playable/visual items plus `DEFERRAL_LEDGER.md` v11.97 open items (`rival-attainder-ground`, `session-card`, `hover-cards-unseen`):
- Added pure module `live/src/wolfplate.js` (master knob `WOLFPLATE.setWolfPlate(false)` = 12.49 parity) and wired `live/src/game.js` and `live/src/journey.js` (leaving `OUTLAW.rows` & `OUTLAW.selfCheck` 100% untouched):
  - **`THE BILL` Interactive Parchment Plate (`L` on Customs -> `paintWolfBill`):** Displays wax seal, outlaw status ribbon, **Signatories table** (dealt Accusers struck through in crimson ink, steered Accusers highlighted with clientela link, standing Accusers numbered `[1..5]` with deterministic Wager of Battle odds), all 16 Wolf's Head variant titles/blurbs (`VARIANT_INFO`), open roads back (`F/G/O/A/K/J`), **Rival Outlaw Roll**, and **Last Landsraad Yearly Session** record. Standard close-X and `Escape`/`E`/`L` exit cleanly.
  - **Playable Wager of Battle (`[1..5]` inside `THE BILL`):** Calls `OUTLAW.wager` deterministically; winning defeats the Accuser's champion in the Lists (`how: 'lists'`), shortens the outlawry term by 25%, sings Ballad, and opens the `the-accuser` arc scene; losing bloodies the rider and raises `HUE`.
  - **Rob-an-Accuser's-Train -> Endow:** Captured spoils from a standing Accuser's caravan (`raidTheirCaravan`) carry real provenance (`fromAccuser` / `fromAccuserName`); endowing them upon a town (`endowTownSpoils`) awards double Ballad and `+1` extra good deed on future Bills.
  - **March Map `"BILL"` Marker & `exposePrice`:** Clientela-steered Accuser columns stamp `steeredAccuser` + `steeredBy`, record `OUTLAW.exposePrice`, identify the signatory in `describeCaravan`, and paint a pulsing crimson-gold ring + `BILL` badge on the March map.
  - **Symmetric Rival Outlaws & Neighbour Restitution Escheat (`benchSeason` + `wolfSeason` + `journey.js`):**
    - Attainted rival parcels are restored to the living wronged neighbour (`b.against`) when present on the Great Game board (falling back to unclaimed if none, keeping `v1197_harness` 100% green).
    - Rivals facing a ruinous bill (`OUTLAW.ruinous(bill.net, parcelsBefore)`) defy the Landsraad and ride out as symmetric `OUTLAW.rivalOutlaw` wolf's heads, ticking seasonally to earn `folkHero` / `ballad`, sparking the player's `marsh-host` variant, and persisting cleanly across `journey.js` save/load.
    - Structured `this._lastBenchSession` captures every sitting's outcomes for `THE BILL`.
  - **March HUD `HUE` Hover Tooltip + Visual Verification of `DAY`/`TRAVEL`/`HUE`:** Fixed missing `marchStatCard('HUE')` tooltip and visually verified `HUE`, `DAY` (with storm sky), and `TRAVEL` (with tack wear) hover cards in muted Electron.

## 3. Visual Verification (Muted Electron)
Captured and visually inspected all 5 live screenshots (`_out/neon-v1250/v1250_tour.js` -> `_out/neon-v1250/shots/` & `shots-v2/`):
- `00-01-caster-tactics-reticles.png`: Live 3D battlefield with luminous cyan piercing beam corridor (`ANTI-BEAST`) and projected dashed orange 3D blast ellipse (`CLUSTER x2`) + crosshair centered between enemy formations.
- `01-02-the-bill-plate.png`: Illuminated parchment `THE BILL OF ATTAINDER & ACCUSERS` plate with crimson wax seal, struck-through Engineer Accuser, steered-near & standing signatories with `[1]`/`[2]` Wager odds, 3 active honours, open roads, Rival Outlaw Roll, and Landsraad Yearly Session record.
- `02-03-march-bill-mark-and-hue-hover.png`: Live March showing the pulsing gold-ringed crimson `BILL` steered-Accuser marker beside the rider AND the `HUE 2/5 — WOLF'S HEAD` hover card cleanly above `HUE 2`.
- `03-04-march-day-hover.png` & `04-05-march-travel-hover.png`: Live `DAY 1 storm` and `TRAVEL 17/17` hover cards rendered cleanly with zero clipping.

## 4. Records
- New modules: `live/src/castertactics.js`, `live/src/wolfplate.js`.
- Grafts: `_out/graft_v1250_caster.py`, `_out/graft_v1250_wolf.py`, `_out/graft_v1250_stamp.py`, `_out/graft_v1250_record.py`.
- Harness: `tools/v1250_harness.mjs` (18 ok, 0 failed).
- Battery: `237 ok / 0 not` (`_out/battery-v1250/SUMMARY`).
- Verifier: `_out/verify_asar_v1250.py`.
