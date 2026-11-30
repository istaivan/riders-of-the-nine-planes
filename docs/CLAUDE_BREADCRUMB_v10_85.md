# BREADCRUMB — v10.85 (2026-10-16, Claude) — the green D gives to the troops, the log says its numbers, a ceremony says it is one

Picked up where Grok left off. Grok's v10.85 grafts for the pass-down, the outsider's shot and its sheath were in the tree and unshipped. The ribbon and camel grafts were written and not applied. Douglas's asks for this sitting: the green D, the log's numbers, the writ that looks like a battle, and then the roadmap.

## The green D (measured, not guessed)

Douglas's guess was that the D was wired up and something stole the click. Two things were true, and both were measured.

1. **The v10.84 D never reached the troops.** It ran `companyRummage`, which hands only to `this.party`. A man in the muster line got nothing (`_out/probes/probe_troops_v1085.mjs`, three seeds). Grok's `passDown` (in the tree, unshipped) walks the pack through G's own door to the retinue first, then the soldiers. A real browser pointer event on the D in Electron reaches the canvas and `dist:retinue`, and the pack goes 34 → 18 (`_out/scene_greend_click_v1085.js`).
2. **The click rows piled up every frame.** In plain play `render()` copied the previous frame's rows into `worldHits` and put them all back. The list grew by about 26 rows a frame with no end (`_out/probes/probe_hitpile_v1085.mjs`): every pane swallow, every spell key, and a ghost green D wherever it had ever been drawn. The pack page's D answered on the open map after the pack closed. The plane's world layer now starts each frame with `beginMenuHits()`. Ten frames hold at 24 rows.

`tools/passdown_harness.mjs` proves all three with real pointer events: no pile-up, one D row (the visible one), and one click hands to three soldiers raised by the real roster maker (`_sendStipendMen`).

## The log says what its numbers are

Sampled over three seeds and 1500 turns (`_out/probes/probe_lognumbers_v1085.mjs`), these lines carried bare numbers: `rode 2, 19 dmg r3`, `len 5`, `(spd 5) 13 dmg, freeze 3`, `(need 2)`, `+N pts`, and a stalled blow that ended in `-6`. Each now says what it counts: tiles ridden, damage at the heart and less toward the edge, how far out, rounds frozen, speed spent, the speed you have against the speed it needs, the score, and your HP after the blow. `aoeDamage` now returns how many it reached, so a burst says "it caught 2 foes" or "it caught no foe".

## The writ that looked like a battle

A **parcel ceremony** is land changing hands: promised, granted, conquered, lost, folded, a plane closed, a Marcher, a House, the Assize (`cutaway.parcelScene`, v6.65). It was shown through `drawCombatView`, the battle cutaway. That gave it `A ⚔ B`, `round 1/4`, two ranks closing, the v10.74 battle standards, and a made-up `-1/-2/-3` with clash dust on strike beats. Then the Go mill's writ arrived on the last beat with no label. Now it reads `CEREMONY · LAND GRANTED`, counts pages, and has a bold plain line ("You now hold this parcel of land. It counts toward your rank.") and "Not a battle. The Surveyor files land that has already changed hands; this only shows it." The writ reads "The Surveyor's writ, as filed: “…”". It has no blows, no standards and no dust. The log also gets the same plain line. `cutaway.PARCEL_TITLE`, `PARCEL_MEANS` and `ceremonyOf` are proved in cutaway's self-check.

## The roadmap: the top line and the caravans

- **The bar names the host and the rank** (Douglas, 07:51 and 07:56). Grok's ribbon graft is applied from a corrected copy (`_out/graft_ribbon_host2_v1085.py`). The original had a stale anchor, wrote no marker in two files, and declared a second `selfCheck`. The order is places, commanders, soldiers, rank, then planes and power. Commanders, soldiers and rank each have a hover. The rank card carries the rider's coat of arms, vitals and worn bonuses. The ribbon now measures the stores by their own arithmetic (`barStoresWidth`); the old reserve forgot each store's season and the purse, and the host ran under the icons. On a full bar (1267 CSS px, eleven tabs: 110px of room, measured in Electron) the ribbon stacks into two 9px rows instead of dropping the host or rank.
- **The caravan asks, and a friend's camel is green** (Douglas, 08:00–08:02). Grok's `_out/graft_camel_green_v1084.py` is applied. One finding was corrected: favour sits at 0..2 from ordinary deeds, and the graft counted favour > 0 as an ally. Every train in the caravans harness was spared, and no caravan could be raided. A friend is now favour ≥ 6, the same mark `coronation.js` (`forYou`) and the electors read, or a filed bond (kin, sworn, cadet, the outsiders' truce). A house that merely owes you is asked y/n. Your own trains, trains that set out from you on any plane, and trains on your peaceful ground bound for your own town are spared.

## Not in this ship (roadmapped, with Douglas's words in `ROADMAP.md`)

- Name lists at sixteen times the stock, with more complex compounding. They live in about a dozen modules (`naming.js`, `retinue.js`, `marriage.js`, `towncraft.js`, `terrain.js`, `agents.js`, `combine.js`, …).
- Barbarian nests in the Civ 1–3 red-barbarian manner. Good gold. Booty that dresses the low footsoldiers en masse, and a down-sale scheme for the rest.
- The bottom status line's hovers on the overland (the mount: picture, name, hit points, worn totals).
- Edge pieces (the outsiders' corpse materials). Already written as "Later, not this build".
- The green D on the March. `passDown` accepts the March state, but the D is drawn only on a plane.

## Ship

Battery `_out/battery-v1085/SUMMARY`: 57 ok / 0 not (the new pass-down harness is the 57th). FULL zip 983 files. The packaged app.asar carries every v10.85 marker (`_out/verify_asar_v1085.py`; the first ship run stopped at a quoting slip in that verifier, fixed, then `--resume`). The probe reported 10.85.0. Receipt `_out/release-v10_85.sha256`. Nothing was uploaded.
