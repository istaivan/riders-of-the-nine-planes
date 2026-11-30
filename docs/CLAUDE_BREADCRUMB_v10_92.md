# BREADCRUMB — v10.92 (2026-10-17, Claude; v10.91 folded in) — the battle you could not see, the battle that would not start, and fieldcraft

## The fault under all of it: a coat of arms kept the canvas clipped (measured)

Every total-war battle since the battle standards (v10.74) drew its unit cards, command bar, help line and, since v10.91, its "A TO BEGIN" banner into nothing.

- **The trace:** `_out/probes/probe_cliplead_v1092.mjs` counted save and restore across `drawGreatField`. The save depth climbed 3 → 17, one per standard.
- **The evidence in Electron:** the deployed banner's own gold border pixel read sky green the instant after it was painted.
- **The cause:** `heraldry.drawArmsRect` saves three times and restores twice. The outer save holds `clip()` to the arms' little box, so after fourteen standards everything else lands in the overlap of fourteen boxes, which is nowhere.
- **Douglas's tester** "clicked and heard noises but the battle wasn't proceeding": the buttons answered their clicks and could not be seen.
- **The fix:** one `restore()` (`_out/graft_armsclip_v1092.py`). Every coat drawn anywhere now gives the canvas back. v10.85's rank card had worked around the same leak.

Also measured on the way: the hidden shot window (`show: false`) presents a stale canvas.
- The shot runner now invalidates before each capture (`_out/graft_shots_fresh_v1092.py`).
- Proof scenes copy the canvas into a full-window `<img>` before capturing (`_out/scene_fieldcraft_v1092.js`).

## "Frozen at the deploy-phase" (v10.91; measured)

- **The cause:** with v10.88's rounds rolling every 2.4 s, each round re-placed every unit at the plan's position. The lines closed to 10.6 paces and were pushed back to 23; without the rounds they met by 8 s (`_out/probes/probe_deployfreeze_v1091.mjs`).
- **A was dead too:** it never reached its toggle, because the camera's pan took it.
- **Now** (`_out/graft_livebattle_v1091.py`):
  - A great field opens deployed, with the banner. A or BEGIN joins it, and any key that used to advance a round also joins it.
  - Once joined, the live field is the battle: nothing re-places anyone, and the round shown follows the field's clock.
  - Both sides fight on their own.
  - Click one of yours, then a foe, and it goes for that foe; when the foe falls or breaks it fights on by itself.
  - A move order holds six seconds, or until it arrives, then the auto fight reasserts itself.
  - A decided field shows Victory or Defeat, and a key leaves. The report counts the live field.
  - A column's view (your company against a pack) keeps its old keys and marches at once.

`tools/livebattle_harness.mjs`, 6 of 6:
1. deployed and still, with BEGIN;
2. A joins it, the lines close 30 → 3.2 paces, and thousands fall in ten seconds;
3. a target taken, then lapsing;
4. a move order lapsing;
5. a decided field leaving on a key;
6. a column unchanged.

## Fieldcraft (`live/src/fieldcraft.js`, pure, self-checked)

Douglas asked for Shogun's deploy choices, "Macro-Global moves ... from real life military ideas ... tailored to This specific fight and the Terrain", and an expansion "from all the informal total war forums from 1999 up to ... rome total war".

- **Formations, while deployed** (keys 1–9). Each is offered only when the army and the field allow it:
  - the Line;
  - Fish Scales (gyorin) and Crane's Wing (kakuyoku), from the Sengoku drill-books;
  - the Arrowhead;
  - the Oblique Order (Epaminondas, Frederick);
  - the Echelon;
  - the Schiltron (Falkirk, Bannockburn), only against horse;
  - the Reverse Slope (Wellington), only with a crest between the lines;
  - the Skirmish Screen (velites), only with shooters.

  The banner lists the allowed ones with a line of why each.
- **Manoeuvres, offered as the fight turns** (a card, keys 1–3, nine seconds, then they lapse; drawn as dotted CP437 paths):
  - envelop them (Cannae; hammer and anvil);
  - refuse the flank;
  - take the high ground;
  - feigned flight (Hastings), whose pursuers lose their ranks;
  - strike where they waver (Schwerpunkt);
  - commit the reserve;
  - fix and flank;
  - withdraw in good order;
  - every bow on their horse (Crécy, Agincourt).

  Each is offered only when its test finds the situation on this field, and its line says why in this field's own facts ("a rise stands 8 paces off, 1.1 above your line").
- **The rules of contact** (the players' lore, as numbers):
  - flank ×1.5, rear ×2, and both shake morale;
  - the hill ±25–30%;
  - a horse's charge strikes hardest (×1.8) in its first second, and spears in a schiltron stop it (×0.6);
  - running and fighting tire men, and tired men hit softer;
  - morale falls with losses, flanks and rears, and a nearby rout spreads it; the general's standard steadies it; below zero a unit breaks;
  - quivers hold 14 volleys and engines 8 stones, then shooters join the line;
  - woods halve arrows.

None of it is copied: the formations and manoeuvres are history by their historical names, and the rules are this game's own numbers.

## Raster fireballs (`live/src/rasterfire.js`, pure, self-checked)

Douglas: "raster fireball effects for magic that hearken to fireballs in 1994 X-wing ... naptha throwers explosions had this rasterization too ... different colors".

- **The look:** a blob of chunky pixels, a white-hot core banding out to smoke, Bayer-dithered between bands, a flickering ragged rim, then breaking into chunks as it cools.
- **The palettes:** ember, rime, umbra, aether, verdure, and naphtha.
- **Where:** a spell landing on the great field, and the naphtha pots' burst (over the existing dome).
- **Measured:** an umbra caster's fireballs painted 4,209 raster pixels in all six of umbra's colours.

`tools/fieldcraft_harness.mjs`, all OK:
- 8 formations offered to a five-wing army, and a key draws it up in Fish Scales;
- a manoeuvre offered and taken by key;
- morale moving and men tiring;
- the umbra raster.

Shots: `_out/shots-v1092-fieldcraft4`.

## Next

- Wings carrying their own arcana to the field (v10.90's note).
- The fireball's size on far lines.
- Formations that keep their shape while marching (today they set the deployment, then the auto fight moves blocks one by one).
- Polyasset raster sheets for the fireball (the painter is procedural today).

## Ship

- **Battery:** the first run (`_out/battery-v1092-first`) failed screens 66ae, the v7.08 contract that "an ordinary key steps a round; A starts a timer of rounds". The fixture now states the v10.91 contract (a key joins the deployed battle; once joined, A holds it and lets it go) and says why. The second battery ran 64 ok / 0 not.
- **FULL zip over the cap:** the first ship stopped there, at 1,002 files against the ~1,000 itch HTML cap. Its verified itch zip is kept as `rider-of-the-nine-planes-v10_92-itch.zip.partial-FAILED`, and its log as `_out/ship-v10_92.partial-FAILED`.
- **What moved to ARCHIVE_FULL** (`tools/package_zips.py is_intermediate`): the ten capsules directly in `steam/assets/` are `tools/steam_capsules.py`'s output from `steam/assets/source/` (which stays), and `tools/stall_last.rtl` is the stall harness's dump. That brought FULL to 991 files.
- **Watch the headroom:** only 9 files remain. The next content pass must move something to ARCHIVE_FULL first.
- **Receipt:** `_out/release-v10_92.sha256`. Nothing was uploaded.
