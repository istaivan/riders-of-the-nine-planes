# CLAUDE BREADCRUMB — v11.72: The Hosts Ride

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.71 (`docs/CLAUDE_BREADCRUMB_v11_71.md`; shipped, battery 150 / 0) · **Decisions:** `docs/DOUGLAS_DECISIONS_2026-10-22.md`

## The brief

Douglas: "it felt like, the game's development dodged out of having total war battles from small raid armies on the map, and maybe its because that feature is NOT broken BUT the raid armies are relatively small and we just haven't amped up higher Tiers of nominal red armies and orange armies trolling around. also this would mean green armies would scale up with feudal rank AND the size of your holdings AND the jealousy of the houses. Note that the other houses should be gunning for you fairly soon if you took the bait and crowned Emperor at the earliest point in the game, it shouldbe Risky to do it"

He then answered the ledger's army questions (the decisions file):
- 900 × √power for a house's army;
- the field above ~200 men;
- five tiers (50 / 300 / 1.5k / 6k / 20k+);
- allies rally when the rider is threatened;
- a coalition host within 1–2 seasons of an early crown.

## What was there (read in game.js)

- Outlaws (orange) at strength 6–17, a house's host (red) at `reprisalStrength(power)`, a warp vanguard (purple) at 8–15, friends (green) at 6–10.
- Every meeting was `CARAVANS.clash` on those road points, never the field. The one exception was outlaws met at a river crossing (`openRiverBattle`, the rider's house against the foe), which is the precedent followed here.

## What 11.72 is

- **`live/src/hosts.js` (new): five tiers.** War-band 50–150, raid 200–600, host 1,000–3,000, army 4,000–12,000, great host 15,000+.
  - **Red:** a house sends at most three fifths of its men (`unittypes.menOfHouse`, 900 × √power, × sinews). It leans toward its larger tiers by its JEALOUSY of the rider, built from favour below zero, blame, the rider's rung, his ground against theirs, and an Emperor it did not back.
  - **Orange:** outlaws and warp vanguards grow with the March's depth and the rider's rung, and never become a great host.
  - **Green:** friends are 60 × (1 + rung) + 120 × holdings, × (1 + 3 × the houses' mean jealousy).
- **Wiring** (V1172_HOSTS, game.js):
  - `spawnMarchArmies` cuts every army at its size (`c.men`, `c.tier`) from its own stream, so the day's old draws are untouched.
  - A meeting with 200 men or more opens the field (`openHostField`): the rider's house against the host, stamped to its headcount (V1172_HOST_MEN).
  - Winning pays as the clash paid, more by tier (`mapHostAftermath`); a house's host broken costs the house power.
  - A friend of 200 or more rides with the rider into his next field within three days (`_rally`).
  - **The early crown:** `scheduleCoalition` at the crowning. The houses that did not back him (favour under 6, no tie) combine, due in 1 season if he holds 2 parcels or fewer, else 2. `coalitionSeason` musters three tenths of every member's men under the strongest one's banner; `spawnCoalitionHost` puts it on his March, past the cap, coming for him.
  - Saved with the journey.

## Proof

`tools/v1172_harness.mjs` has 7 sections and is green:
- **What the March sends (160 days):** houses at peace sent 68 hosts, 31% host-sized or larger. Resentful houses (favour −10, blame, rider rung 4 with 6 parcels) sent 91, 77% host-sized or larger, the largest 5,846. Friends came 234 men strong at rank 0 and 3,554 at rank 4 under threat. No orange army was ever a great host.
- **Meetings:** a war-band of 120 is the road clash. A host of 1,500 outlaws opens the field and pays ¤199 when won. On the field it is 1,260 men: probed, it is stamped 643 foot and 857 levy, and the levy turns out 617 by the ground (V1165, every field's rule).
- **House hosts:** a house's host of 2,500 broken costs it 6 power.
- **The rally:** a friend of 900 rides into the next field beside the rider's house.
- **The early crown:** an Emperor holding 2 parcels meets the coalition the next season.

Also green: `caravans`, `v1170`, `v1167`, `siege_plea`, `river`, `town_walls`, `save` and `screens` harnesses, `selfcheck` and `scope_check`. Battery: `_out/battery-v1172`.

## For Douglas

- **The coalition can be enormous.** In the harness every house had favour 0, so all 27 combined: a great host of **56,465** men. In play the houses that backed the crown (favour 6 or more) and the rider's kin stay out, so it is smaller. If even that is too much, the dial is `HOSTS.COALITION_SHARE` (three tenths of each member's men), or a cap at the great host's top.
- The rider brings his house to a map field, as at a river crossing. The nest sieges (next version) take only what he has with him, as you chose.

## Next

11.73, the nests and sieges you decided:
- the nest's own men by the dice (1d3 of 5 / 8 / 15 a point; 1 in 50 nests 40 + 3d8);
- the 600 s siege clock;
- the deed table rescaled.

Then 11.74, a rider who can be a woman. The polyitch merge runs alongside.
