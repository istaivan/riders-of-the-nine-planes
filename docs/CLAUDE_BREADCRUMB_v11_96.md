# CLAUDE BREADCRUMB — v11.96, The Ground Under the Plates

2026-11-11, Claude (Fable 5.2). Picked up from Astra (Codex), who stopped at its usage limit with
the 11.95 release mid-flight.

## What happened to 11.95

Astra's detached ship ran the whole battery and stopped on the one red: `interface_audit`, because
the new failed-claim result card (`drawAssizeOutcome`) had no close-X. Fixed by
`_out/graft_outcome_closex_v1195.py`; battery re-run 177 ok / 0 not; `tools/ship.sh 11.95` completed.
Receipt: `_out/release-v11_95.sha256` (itch `0380c0e9…`, exe `4e669c9b…`). Nothing uploaded.

## What 11.96 is

Douglas answered two question batches on 2026-11-11 (kept in `_out/astra_v1195/history_manifest.json`;
do not ask them again). This version builds the answers that live inside the game's own tree.

New module `live/src/ground.js` (V1196_THE_GROUND), pure, with a `selfCheck()`; game.js imports it
as `FOOTING` (the name `GROUND` is already terrain.js there).

| Plate | The ground built | How the sheet is filed |
|---|---|---|
| Weather Book | Each March day has a sky (fair / rain 22 in 100 / storm 12 in 100), a hash of run seed, country and day. A storm takes a third of the day's steps, rain one. | Per country: ride a storm out there, or read that country's obelisk. Filed, the day keeps its measure. |
| Water Table | A waded ford costs 4 in rain and 5 in a storm, and a storm ford takes 2 hp (never the last). | Per country: wade any ford there in fair water. |
| Terrain Ledger | Tack wears 10 a plain step, 30 a rough one; at 400 it galls and each day is a step short. A night's camp mends 110. | An inn's ostler mends it to nought and enters the Ledger the first time; after that wear is polybrag's `calcTackWear`. |
| Ars Goetica | A plane's foes have a heart of 4. A comrade killed within 6 tiles shakes it by 1, the warden's fall shakes every heart by 3. A broken foe runs for 6 turns, steadies, and never breaks twice. | The warden's household (within 7 tiles at muster) stands at the plate's figure, two lower. Wardens, outsiders, rooted and harmless things do not break. |
| Node Shrine | The full measure is the most essence carried at once this journey; a shrine restores to it. | Always on. |
| Gate Network | A moongate's first throw is blind and is entered both ways; the same gate lands true afterwards. Stairs and rifts are still the Fold's blind jump. | By use. |
| Twenty-Seven | Ground in two plane families multiplies the renown the acclamation road is read from by 1.25. | `councilGroundOf(lord)` — one function for the rider and every rival. |
| First Survey | A house still holding the first ground it took has +2 on the paper road. | Same function. A rival's `firstSurvey` is stamped the first time it is read. |

Also: **the save.** `serializeAscent` is a whitelist and never carried `sheets`, so the five lithology
sheets of v11.90 were un-filed by every reload, and the plate tally (`g._inplay`) was not saved at all.
Both ride in the save now (V1196_PLATES_SAVED), with the new ground. Older saves load with nothing filed.

Also: the Exchequer says the two clocks and the two wage ladders in one line (V1196_TWO_CLOCKS),
drawn only when the statement above it leaves the row free.

## Evidence

`tools/v1196_harness.mjs`, 37 checks through the Game's own doors (serializeRun into a second Game,
endMarchDay, marchMove over a ford, restAtInn, resolveMarchNode on a shrine, crossBy, killEnemy and
enemyTurn, myClaim and claimOfLord). Battery: `_out/battery-v1196/SUMMARY`. Receipt, if the ship
completed: `_out/release-v11_96.sha256`; if it is absent, the tree is at 11.96 and unshipped.

## Truth boundary

- **Harness-proven, not played.** No one has ridden a storm day or chased a broken foe by hand. The
  numbers above are first figures and are Douglas's dials: `STORM_IN_100`, `RAIN_IN_100`, `WEAR_*`,
  `HEART`, `ROUT_TURNS` in ground.js.
- **Not looked at.** The Exchequer's new line and the day banner's longer sentence were not
  screenshotted this sitting. Both go through `ellipsize`, so they cannot leave the plate, but nobody
  has seen them.
- **The Parcel Card is NOT built.** A detached garrison does not decay in this game
  (`squads.garrisonHold`), so there is nothing for the card to forgive; a decay for both sides is a
  board change of its own. Douglas approved the card; it is owed.
- **The shrine can be gamed on purpose**: spend down, then pray. It is the plate's literal promise
  (100%); if it plays too rich, cap the gift, not the measure.
- A rival's `firstSurvey` lives on the lord object; if the board's save does not carry unknown lord
  fields it is re-stamped from the first holding after a reload. Not measured.
- A known gate skips one `ROT.RNG` draw that a blind throw would have made. Only that crossing differs.
- The sky is not drawn anywhere but the day's banner and the plates. A March HUD mark is owed.

## Still approved and not done (do not re-ask)

Parcel Card; Steam paste sheets reconciled (56 honours, the `riders-of-the-nine-planes/saves` path);
kernel equivalence proof without swapping rules; Polyitch merge, stopping before deletion; Aura's
history (`C:/Users/exede/AppData/Roaming/AuraForUnity/app.sqlite`, schema unread) and the unfinished
semantic adjudication of the five harvested stores (`docs/HISTORY_RECOVERY_v11_93.md`); the judicial
rules Astra listed as missing (periodic trials, rash-press writers, graded land and rank penalties).

## Traps

- `selfcheck.mjs` scans `live/src` and battery.sh globs `tools/*_harness.mjs`: stage new files in
  `_out/` while a battery or ship runs.
- `ladder_harness` is one random playthrough: 232 s, 536 s, about 720 s on three runs against a 900 s
  leash. Quiet at 35 completed is that harness working.
- One graftkit job per file. An import alias that already exists rolls the whole graft back (it did).
