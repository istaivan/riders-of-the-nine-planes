# WONDER BREADCRUMB v11.78 — The vote seats someone else

_Grok, 2026-10-24. Douglas: the 11.77 election systems look better, and a losing vote still made him Emperor. He asked for the mechanism that someone else is Emperor when he does not have the votes._

## What was wrong (measured on the 11.77 rules, then reproduced)

1. `pressTheClaim` weighed `hearingRivals()`, the five pretenders the herald names by raw announced claim. The plate ranks by effective weight. A house ahead on the plate and outside that five was not in the ballot, so the rider could win the hearing while the plate said he was losing. Reproduced: five loud houses at effective 80 lose to a rider at 105; a quiet house at effective 150 is hidden by the shortlist and is the real heaviest claim.
2. A lost `pressClaim` refused the rider and hardened the coalition. It seated nobody. `rivalMayPress` can seat a rival only after that rival has led for three board turns. That clock is not the player's own vote.
3. `pressFromBulletin` crowned on `uncontestedChance`, a power-ratio silence roll, without comparing claims. A large power lead and a losing effective weight still made the rider Emperor.

## What 11.78 does

`assizeVote(me, rivals, coalitionWeight)` in `live/src/interregnum.js` is the one ballot. It uses `contestedWeight`, the same number the plates print.

- The rider is Emperor only when his effective weight is strictly heavier than every claim the Assize can see, including claims it will not hear.
- A tie seats the heaviest claim that is pressable and not restoration-blocked.
- A heavier claim the Assize will not hear stops the rider and seats nobody.
- A lighter unhearable claim does not block the rider.
- `pressClaim` returns `seat` set to that house on a hearable loss, with the old cost `{ standing: 12 + abs(margin), coalition: 3 }` and a line that says they are now Emperor. A win still returns `seat: null` and the old says. An early restoration or unpressable refusal returns `seat: null` and the old says.
- `pressTheClaim` passes `rivalClaimsAll()`. On `out.seat` it pays that cost, chronicles the refusal, calls `seatOtherEmperor`, and returns false. `ascent.emperor` and `wonEmperor` stay unset.
- `seatOtherEmperor` crowns that lord through `IMPERIUM.crown(..., houseHead(lord), turns, 'the vote of the Assize')`, logs the says, and queues the seat bulletin. The same person key does not double-crown.
- `pressFromBulletin` acclaims in silence only when `assizeVote(...).you` is true. Otherwise it logs and falls through to `pressTheClaim`.
- The herald still names five by raw claim (`hearingRivals`). That list is ceremony. Eligibility and the vote read the full effective set.
- The succession plate and the old succession page say who the vote seats, and that Enter makes them Emperor. Enter still fires, so a losing press is the act that crowns them.
- Help gained a row, `the vote`.

Left as they were: squared bite rates `V1177_BITE_SQUARED` (1.96 / 0.64 / 0.25 / 1.0); tactician thresholds 55/30 on the essence surge only; `reignSeason` still presses as the pretender and ignores an extra `seat` (a pretender's loss still holds their own Seat; the rider's press costs are not applied inside the reign). Council continuity from 11.76 stands: an adverse majority blocks restoration; a real 51/49 reversal restores immediately. Cache-bust: every `?v=` in `live/index.html` is 11.78 (`V1178_CACHE_BUST`).

## Proof before the battery

- `tools/v1178_harness.mjs` — `V1178 OK`. Shortlist false crown; full list seats Quiet; says match refused and now Emperor; the old cost is still positive; a tie seats the rival; an unhearable heavier claim seats nobody; a lighter rival still loses; `interregnum.selfCheck()` empty; a booted `pressTheClaim` against five loud houses plus Quiet returns false, leaves the rider uncrowned, and the reign's house is Quiet.
- `tools/presst_harness.mjs` — silence crowns the rider only when the vote is also his (coalition weight 0, one weak pressable house). The same forty-times power lead against Quiet seats Quiet and does not set `ascent.emperor`.
- `tools/v1177_harness.mjs` — `V1177 PASS 0 failures`, including bite-once, hearing raw versus effective, the tactician, the ledger, yield scopes, and the F8 restoration block.
- `successionplate.selfCheck` and `coronation.selfCheck` both empty.

Graft: `_out/graft_vote_seats_v1178.py` (`V1178_VOTE_SEATS`; `package.json` marker is the version string `11.78.0`).

## Ship

`tools/battery.sh _out/battery-v1178` — `BATTERY DONE 157 ok / 0 not`. Asar checker `_out/verify_asar_v1178.py` (built from the 11.77 checker by `_out/make_verify_v1178.py`). `tools/ship.sh 11.78` printed `SHIP DONE`. Probe `"version":"11.78.0"`. Receipt `_out/release-v11_78.sha256`: itch `e12c6f00e1cffad86b69b9e292b82abbc2f099b4cd6bf54939bb200fb4bea83c`, exe `669200469a3051fd7d6591dab5cc9083f4a19fecf41a9419c84ca6ca2113c36e` (same hash for `dist-desktop/RidersOfTheNinePlanes-v11.78.0-win64.exe`). Nothing uploaded.

## Carried open

- Nested submenu routes: 48/48 tabs render; click-through of unvisited nested routes is unverified.
- Ordinary caster wings still aim at the nearest foe. Only the essence surge has the tactician. Extending that aim would put Douglas's open 55/30 dial on every cast. It stays on the surge.
- Seed 8840: a united board coalition of 195 outgrows a capped claim of about 140 at the squared bite rates. That is the balance finding from 11.77. Coalition-breaking play is the counter. The rates were not retuned.
- Polyasset / polyitch brag runs, and the merge from `D:\polyitch`, stay on their own approved line.
