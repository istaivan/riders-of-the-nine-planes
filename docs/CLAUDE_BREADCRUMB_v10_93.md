# BREADCRUMB — v10.93 (2026-10-17, Claude) — volunteers: a friendly town's drifters follow a commander who has no men

Douglas: "if we go in a friendly town, and any of the player's retinue has no infantry under them yet, let some people in the town want to go with whichever of the retinue lacks soldiers of whatever type, but that it doesn't drain the town's population (much) its mostly transient people wanting to be in an army and not the town's productive farmers etc" — "gradual, most of the time but let it be random and sometimes they get huge".

## The rules (`live/src/volunteers.js`, pure, self-checked)

- **When:** on arriving at a Guild Seat or a house town that is friendly (your client, or its mood warm or grateful). Once per town per season; the season rides the site (`SITE_KEEP` `volunteered`), so riding in and out, or reloading, shakes nothing more loose.
- **Who:** every living commander of yours with nobody under him. A commander who already leads men draws nobody.
- **How many** for each:
  - mostly a trickle (0–2, about 62% of draws);
  - sometimes a handful (2–4, about 30%);
  - now and then a muster-day surge (8–16, about 8%).

  At most a full squad (6) take his colours; a surge's overflow falls in with the line and `formSquads` places it.
- **Of what kind:** the recruit his own trade leads, from `trickle.RECRUITS`:
  - slingers for archers, scouts and thieves;
  - arbalesters for crossbows;
  - billmen for bulwarks and guards;
  - sappers for smiths;
  - oarsmen in a harbour town;
  - spearmen otherwise.

  Raised through `fundColumnMan`, the one roster maker, named by `personalName`.
- **The town barely notices:** they are drifters and younger sons, not the farmers. Only your own town loses anything: one soul for every twelve who march, never below three souls.

## Measured

`tools/volunteers_harness.mjs`, all OK:
- a cold town sends nobody;
- riding into a friendly town, 4 oarsmen followed the commander with no men;
- riding in again the same season sends nobody;
- 300 visits gave 127 trickles, 89 handfuls and 26 surges (biggest 16), and a surge of 16 takes 1 soul from a town of 9;
- commanders who already lead men draw nobody.

## FULL zip

994 of 1,000 after this ship. Move something to ARCHIVE_FULL before the next content pass.
