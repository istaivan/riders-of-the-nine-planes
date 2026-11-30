# WONDER BREADCRUMB v11.79 — The countryside answers

_Grok, 2026-10-24. Douglas: the people who join from a green army should fill toward the commander's troop size, which is not always 24, and the same modifiers must apply. Then the peasant levy: enthusiasm, fatigue when the same country is called again, a term after which they go home even if they are content, town morale on the size, the same answer for every great-game lord, automated, and a wild levy only when a country is actually angry — sparse on a calm board, more when jealousy and difficulty are both high, never a carpet of squares._

## The company

`commandCap` in `live/src/unittypes.js` is the one ceiling. A knight's company is 24. Foot is 100, a levy 120, archers 60, flyers 12, and the rest of the unit table the same way. Rank still multiplies it (the old +16 on 24 is the same 40). Supply × morale (`wingScale`) multiplies it. A levy also takes `levyScale` of the ground under the March. `accrualBands` keeps the old 6-and-12 pace at a cap of 24, and stretches those brackets with the cap, so a larger company fills at the same shape.

`squadAccrualCap` reads that. Rival lances are a knight's company, so they use the same cap and the same bands. An unnamed retainer stays knights. Green friends, on the day they join, take one step of `tickRetainerSoldierAccrual` and `syncCompany`, so the field the same day reads the squad the roguelike is already filling. They are not given the host's thousands.

## The countryside

`live/src/levyfolk.js` is the one answer. `answer(book, query)` mutates that country's record and returns a scale. `armyOf` multiplies only the non-company levy wing's strength and men by it. Scale 1 leaves the old levy. Scale 0 takes that wing off the field. The foot does not absorb the people who stayed home. The player's own muster levy (`company: true`) is not this countryside.

What the scale reads, for whichever lord is calling, player or rival:

- **Term.** Forty days for a human freeholder, the select fyrd's term, then they go home for the rest of that season even when regard and morale are high. Ashling serve shorter and tire faster. Stonewrought serve longer and forget slower. Thornborn planters are called home sooner in harvest. A people on their own arcana stay a little longer and tire a little slower; off it, they tire faster. Fen-kin tire slower on a seaboard.
- **Fatigue of the ground.** The fields are one country. Repeated calls raise fatigue and thin the turnout. A lord they have decided they like (regard at 40 or better) adds fatigue slowly. A lord they have decided against (regard at -40 or worse) adds it fast, and past a point they refuse.
- **Town morale.** Invented on the country, 5–100, starting at 60. It drifts toward the holding lord's house morale, and toward the town's existing regard when the rider is standing in a town (`60 + regard × 4`). The levy scale uses the same shape as wing morale: `1 + (morale − 60) / 200`. A call costs a little morale.
- **Forgetting.** A season that does not call them cools fatigue and anger. After about four quiet seasons (longer for stonewrought, shorter for ashling) the anger is gone and regard eases toward none.
- **A wild levy.** Anger at 78, regard against the caller, fatigue at 55: they do not serve, they arm. `seasonRest` hands back the angriest, at most `risingCap`. Calm pressure is one company on the map. High difficulty and high jealousy together can reach four. Never more. Each is one square, kept eight tiles from the next, men from a war-band up to a small raid (at most 600) when both anger and pressure are high. A rising against the rider hunts him. A rising against another lord stays within three tiles of its own square. No question is asked. A line is logged when something notable happens, and not on an ordinary turnout.

The book rides the great-game save (`countryside`). An older save starts empty. Board wars (`seize`, `writField`), sieges, river fights, and a host field all call `levyOpts` for each house's own holdings. A host that already brought its counted men is not restamped by this scale.

## Proof before the battery

`tools/v1179_harness.mjs` — `V1179 OK`. Levyfolk and unittypes self-checks empty. Knight cap 24, foot 100, rank still 40, ground and wing scale move the cap, old bands stay 6 and 12. A levy scale of 0 removes the levy wing and leaves the foot's men and strength. A thin scale cuts levy men and strength together. A glad country still goes home when the term is served. Calm pressure emits one wild levy out of ten angry countries. The worst cap is four, and a wild levy stays at or under 600 men.

Graft: `_out/graft_levy_folk_v1179.py`. Cache-bust: every `?v=` in `live/index.html` is 11.79 (`V1179_CACHE_BUST`).

Left as they were: squared bite rates; tactician thresholds 55/30; ceremony shortlist of five; council continuity. The Civ-style top bar (MUSTER, BOARD, STORES dropdowns and the silent plate rows) was surveyed for this sitting and not wired. Nested submenu click-through, ordinary caster aim, seed 8840, and polyasset/polyitch stay carried open.

## Ship

`tools/battery.sh _out/battery-v1179` — `BATTERY DONE 158 ok / 0 not`. Asar checker `_out/verify_asar_v1179.py` (built from the 11.78 checker by `_out/make_verify_v1179.py`). `tools/ship.sh 11.79` printed `SHIP DONE`. Probe `"version":"11.79.0"`. Receipt `_out/release-v11_79.sha256`: itch `600a241eecadb178c17c6cf5626877ca8adee4018c6666747eccf4b12f8a573f`, exe `00792b4632f9835ae0cac7888b1e29facb3f69a7f046284ad300dfccfe0327e2` (same hash for `dist-desktop/RidersOfTheNinePlanes-v11.79.0-win64.exe`). Nothing uploaded.
