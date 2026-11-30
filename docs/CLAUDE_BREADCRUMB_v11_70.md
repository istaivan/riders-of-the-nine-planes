# CLAUDE BREADCRUMB — v11.70: Reversals of Fortune

**Date:** 2026-10-22 · **Agent:** Claude (Opus 5.5), session dab8751b · **Previous:** my 11.69 (`docs/CLAUDE_BREADCRUMB_v11_69.md`; shipped locally, `_out/release-v11_69.sha256`, battery 148 ok / 0 not)

## The brief

Douglas asked for "the 11.70 release cycle as well", and then, mid-cycle:

> "we need the edge cases in the game where you take the Emperorship but you can be Demoted after a bad battle or a council kicking you lower"
>
> "getting kicked lower could be a from a really bad barbarian incursion, we need like Emilian Pugachev type barbarian disasters just kind of uncommon. also these reversals of fortune need to be built for all factions not just the player"

## What was there

An Emperor could lose the Seat one way: a pretender pressing at the season and winning the hearing (`coronation.reignSeason`). A lost battle only "bled" the reign, making the next pretender bolder. A rival Emperor lost the Seat when its head died, its house fell, or its claim stopped carrying for two counts (`tickImperialSeat`). Nothing put a house down a rank except a rival's sword, and no disaster came from below.

## What 11.70 is

One new module and two grafts for the game (`_out/graft_v1170.py`), plus one for its harness (`v1170b`).

- **`live/src/downfall.js` (new), impartial.** Like `reversals.js`, nothing in it knows which house is the player's.
  - **The great rising** is Pugachev's (1773–75), with the Jacquerie, 1381, Bolotnikov and Razin behind it. A pretender who says they are a dead heir raises the nests and the countryside against a house with ground to burn. "A dead heir" means a dead Emperor from the roll if one died, else "the true heir of the house, wronged".
    - Each season the rising is betrayed by its own (15% from its second season), or broken in the field (the house's power against its strength), or it ravages a parcel (two when it is half again the house's power), costs 12% of the house's power, and grows 15%.
    - Losing three parcels, or half its ground, to one rising **kicks the house lower**. It is spent after five seasons.
    - It is uncommon by construction: 5% a season, never two at once, never within 8 seasons of the last, never before season 4.
  - **The council** sits on any Emperor (the rider or a rival) after a great or pitched battle lost, or lands ravaged by a rising. The precedents are Charles the Fat (887), Adolf of Nassau (1298) and Wenceslaus (1400).
    - A house at feud deposes. Ties of blood, marriage, adoption or oath stand by the Seat.
    - The rest vote by favour toward the rider: 6 or more keeps; below the cause's sway (3 after a great defeat or a rising, 2 after a pitched one) deposes. Toward a rival Emperor they vote by ambition (power within 70% of the Emperor's, or 40% after a great defeat or a rising, deposes).
    - Votes are weighed by power. Under half, the Seat stands. Half or more unseats. Two thirds strips a parcel of ground, four fifths two, to the heaviest houses that voted, and the rank on that ground falls with it.
- **The wiring** (V1170_DOWNFALL, game.js).
  - The rising rolls once a season (`downfallSeason`, after the reign's season).
  - The rider's ground goes through the seizure's own door (`loseParcel`, `noteRung`), so the board and the ascent agree.
  - The council is queued by the rider's lost battle (where the reign already bled), by a rival Emperor's house losing a board battle, and by a rising ravaging an Emperor's lands. It sits on the board's next turn (`sitCouncils`, one a turn).
  - An unseated rider loses the Seat to a vacancy (the interregnum reopens), not to a rival. His arms take the abatement and his score loses 1,500, as with a pretender.
  - The rising is saved with the journey. An older save has none abroad.
- **Z fights a siege out** (V1170_SIEGE_RESOLVE). On a siege's field, Z (or its button) runs the siege to its end, unseen, at the field's own rules, with both sides commanded by the field. Any other field keeps the commanders' count.
- **Help:** a "downfall" row, and the ground row says Z fights a siege out.

## Proof

`tools/v1170_harness.mjs` has 7 sections and is green:
- **Resentful council:** after a great battle lost, resentful houses (100% to unseat) unseat and strip 2 parcels. The Seat stands empty, ground goes 4 → 2 and rung 5 → 3.
- **Loyal council:** the houses that carried him (0%) let the Seat stand.
- **A real lost assault** as Emperor queues the council, and on the board's next turn it strips him.
- **A rival Emperor** beaten on the board: its peers (94%) unseat it and strip 2 parcels.
- **A rising against a weak rider** ravaged 3 parcels in 2 seasons and kicked him to rung 0, with board and ascent agreeing every season.
- **Rarity and impartiality:** over 480 seasons on four runs there were 20 risings (one in 24 seasons), never two at once: 12 against rival houses, 8 against the rider's.
- **Z on 8 sieges at parity:** the head-count alone took the fort 8 times. Fought out at the field's rules it took it once, on level ground, and every scarp held.

Also green: `coronation_sides`, `save`, `season_save`, `rivals_save`, `world`, `v1167`, `v1169`, `siege`, `screens` harnesses, `selfcheck` and `scope_check`. The fixture faults were mine (the house unnamed, the field not begun, the rung not derived), read in game.js and fixed in `v1170b`. Battery: `_out/battery-v1170`.

## For Douglas

- **Assaults rarely carry in 300 s.** Fought out unseen, an assault at about 1.4 to 1 on a stage-3 fort carried once in eight. Z now gives the answer you would get by watching: walls usually hold within the siege's 300 s. If assaults should carry more often, that is a dial (the siege clock, or the engines' pace) and your call.
- **The rising's dials** are `RISING` in downfall.js, the council's are `COUNCIL`. They are set to "uncommon" (about one rising in 24 seasons, roughly one every six family years at four seasons a year).
- Unchanged: the nest siege's scale; `polyitch -opus` in the canonical tool; the sound test's fallback; the thoroughfare wavs; the deed table.

## Next

The rising is abstract: it ravages ground on the board and in the log. Its host on the March (a band the rider can ride against, weakening the rising) is the next step. So is a bulletin when a rising or a council touches the rider: today they are log and chronicle lines.
