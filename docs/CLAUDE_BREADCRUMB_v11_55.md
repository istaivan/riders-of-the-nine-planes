# CLAUDE BREADCRUMB — v11.55: The Things You Did Not Know to Look For

**Date:** 2026-10-21 · **Agent:** Claude (Fable 5.1, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_54.md`

## The brief

Douglas, in order: oddball and partly-fantasy units visibly distinct on the field, and "the edge piece monsters really would be big dragon-size things"; the terrain hover's full detail about five squares further for a beginning cavalier, and "+SIGHT as a buff in the gear for every person-entity … on mount's items too … up to being able to see all the way across the map"; "a few exotic resources … hidden until finding certain classes of items or doing certain quests unlocks their visibility for the first time … -add- the new resource as one that never existed"; each unlocking a Steam achievement, plus "25 more achievements that are sensible and robustly foster interactions and good performance" over everything since the last batch, wired into the achievements splash. Then, mid-session, a flight recorder: an Emperor overtaken by the Unmaking "suspiciously didn't qualify for a high score" and was told he had "staked 0 claims and reigned 0 seasons".

## SIGHT (`_out/graft_sight_v1155.py`, `_out/graft_game_v1155.py`)

Measured first: the hover's full detail (`look.describeTile`) reaches `lookRange`, the kernel's 6 plus buffs and the kit's `look`; the March revealed 5 (7 with the night-owl). Now `lookRange = kernel + SIGHT_BASE (5) + the kit's sight (rider's pieces and the mount's tack both sum into kitBonuses) + the company's best sight`, capped at the map's longer side — so +SIGHT can reach across the whole map; the kernel and its Zig/C twins are untouched. `sight` is a bonus key; new pieces carry it (a far-seeing visor, a hawk's circlet, a seer's caparison) and the Forge's exotic work makes the strong ones (to +99). The HUD's SIGHT is look + sight as one figure; the March's reveal is `revealReach()`.

## The exotics (`live/src/exotics.js`, `_out/graft_seams_v1155.py`, `_out/graft_game_v1155.py`)

Five names checked against the whole tree before they were given: **moonmilk** (the Rime, the Nodes; shown by carrying the lens-jelly), **wyrmglass** (the Ember, the Kiln; shown by taking ground under a Bloodwrit), **gloamthread** (the Umbral, the Seal; an obelisk's verse), **thunderbrass** (the Cog, the Bureau; the first reduction filed at the Forge), **greenamber** (the Verdant, the Material, the Under; a fort taken). Once shown: **seams** on every March (a new `overworld.OBJECTS` kind, placed 2–3 a March, invisible and unsteppable-as-anything until its exotic is known, drawn in the exotic's glyph and colour, worked by stepping on it for 1–3 units), a **deep gallery** of yours brings up one a season, and **THE EXOTIC WORK** sits under the Forge's fodder board (q w e r t y u i — the row under the numbers; F still leaves): eight pieces for rider and mount, every one with SIGHT, through `kit.stampBase` into the pack. State `this.exotics {known, held, seams, forged}` rides the save; an older save has seen none.

## The honours (`_out/graft_steamach_v1155.py`; 54)

The review by version is in the graft's docstring. Twenty-five deeds — the wrights, the water-meadow, the warded way, a ley-node, the stockade, the fortress, the gate is down, the walls held, Form S-9, a very surprised fish, the far bank, the bank held, the tide, high ground, the shore, under the roof, unopposed, the houses have formed (500 moves), the stalls, the line goes on, a Bloodwrit, the Aleph, well turned out, a clean siege (< a tenth lost), the long road (2,000 moves) — and the five sightings. Each is noted where it happens (`noteHonour`), most by the event itself, three by the heralds' own lines (Form S-9 returns; "arrives as"; THE TIDE). **THE DEEDS** roll draws under MOUNT MASTERY on the achievements splash (hidden ones fogged until earned); the death screen's tally carries `Deeds n/54`; `tools/steam_capsules.py achievements()` minted the 60 new capsules (108 files).

## The bestiary (`live/src/bestiary.js`, `_out/graft_bestiary_v1155.py`)

An outsider wing (`job: 'outsider'`) is **one body** at the unit's centre, four men tall, each of the six drawn as itself (the Tyrant's lidless eye on stalks, the Maulwyrm's coils and maw, the Leviathan's ridged ice, the Pyrelisk in flame, the Grave-Regal on a bier of bone, the Un-Colossus with a hole where the chest was), sagging and darkening as the wing's men fall. Kin wings and plane enemies draw creature bodies per mark (wolves, wraiths, goblins, constructs, vines, wisps, clerks, jellies; a hunched beast with its glyph otherwise). Path work in the figure's colour, projected like the men.

## The Emperor enters the Hall (`_out/graft_hall_emperor_v1155.py`)

From `rider-flightrec-v11.54-1792617114167`: (1) `finishRun()` returned to the `dead` screen the moment `wonEmperor` was set, before `qualifiesRank` was asked — an Emperor's run was never weighed for the Hall; (2) a season is 90 days: crowned day 107, the snapshot at day 129 — 22 days, the first reign-season due at 180; (3) "N claims weighed and held" counts claims pressed against the Seat and beaten; none came in the honeymoon. Now the Seat's screen stays and ENTER enters the Hall when the score ranks (the prompt says the rank); the tally says the days of a short reign and "no claim pressed against the Seat"; the reign remembers its first calendar day (older saves fall back to the title register's crowning day).

## The 20%: the board's incomes, measured (`_out/graft_board_scale_v1155.py`)

The locales harness's pump check failed after the seams re-dealt a seed. Measured before touching anything: `_out/probe_pump_v1155.mjs` on ten seeds — six deals in ten reach ×24–×141 of the median after 200 ticks, **on the shipped 11.54 source and this tree alike** (the 11.53 zero-sum had closed the Surveyor's path; the harness's two seeds were quiet deals). `_out/probe_pump_sources_v1155.mjs` attributed every write of a house's power: `GreatGame.step` pays `groundTurn` **every tick** (+1,500 to a nine-parcel house in 200 ticks; `hoard` +3 and `keep` +1 a tick too), and `Game.rivalsWork`'s household clamp `power = min(powerHigh + 4, power + amount)` takes it all back — but only from a house whose hashed household schools include a 'power' school (four of eight; about four houses in five), pinning those at first power + 4 for the whole game; the fifth ran away. Douglas's save at board turn 43: Highgarde 645 with nine parcels, Gloamwood 326 with one, the median 32, the rider 20. `_out/probe_pump_fix_v1155.mjs` emulated the corrections: the clamp made add-only alone inflates everyone (median 478–1,711); with the per-tick ground withheld the median returns but a `hoard` house tops at exactly 638 on every seed. The board ticks ~30 times a season (43 ticks in 1.43 seasons, from the save), so: the three incomes accrue through `GreatGame.accrue` at `TICKS_A_SEASON = 30`, and the clamp bounds only its own sustain. **After, ten seeds:** top 84–201, median 23–47, ×2.3–×4.5. Locales §6 now runs four seeds including the two that ran away.

## Also

- The siege's plan inset clears the lowest right-hand card (`V1155_INSET_CARDS`, staged in 11.54).
- The field wrap was applied, measured (`_out/probe_fewbig_v1154.mjs`: 0/16 → 0/16, 9/16 → 9/16) and left siege §5 undecided; withdrawn the same run (`_out/graft_field_wrap_v1155_REVERT.py`). The frontage model remains the brief.

## Owed

- The frontage model; the traditions on the field; the walls from the DXF plan; the music hosting (SOON).
- `reign.since` is `this._season`, which is not saved (restarts at 0 on reload); `reign.sinceDay` now carries the calendar day, but the season index itself is still transient.
- A probe over the great field's `_battleCardHits` and the control bar for overlaps (the HUD probe covers `menuHit` only).

## V1155_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 by `tools/ship.sh 11.55`. Battery `_out/battery-v1155`: 133 ok / 0 not (a first run failed on the errand fixture's same-turn retry, kept as `_out/battery-v1155-errand-fixture`). Probe `11.55.0`; receipt `_out/release-v11_55.sha256`. Nothing uploaded; the root stayed ASCII. (V1155_RELEASE_RECEIPT)

