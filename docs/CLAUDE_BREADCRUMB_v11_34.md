# v11.34 — The Imperial Seat (Claude, 2026-10-20)

V1134_HANDOFF. Read this, then `docs/CLAUDE_BREADCRUMB_v11_33.md` and
`docs/CLAUDE_BREADCRUMB_v11_32.md` (their "owed" lists stand), then ROADMAP.

## The ruling (Douglas, 2026-10-20)

"Having the emperor get designated the FIRST TIME or at ALL is not ITSELF a
LOSE CONDITION. its just that its a WIN CONDITION if the PLAYER (specifically!)
ATTAINS it THEMSELVES." This was the cause of "the sudden game endings":
`rivalMayPress` set `lostToRival` and called `finishRun`.

## In it (`_out/graft_imperium_v1134.py`, `live/src/imperium.js`)

- A rival pressing CROWNS a person and queues a bulletin. The frame loop opens
  it as a PAUSE when pausing is safe (play / march / town; never while a plane
  is laid or a cutaway runs). Every pause function stays; ENTER/P/Space continue
  (the default); H ends the journey for the Hall; ESC twice still ends the run;
  E opens the Emperors list. The legacy `interregnum_defeat` screen and handler
  remain in the code (additive) but nothing reaches them any more.
- The bulletin: parchment band over the pause. It keeps the old screen's lines
  and adds the house's arms, parcels, planes, whom it unseats, the last few
  reigns, and a powergraph (the Seat in gold, the rider in green; the rider is
  on it even when off the board).
- Heads of houses are PEOPLE: `houseHead(lord)` is the faction's ruler or its
  successor; `succeedHouseHead` forges heirs seeded by run, house and
  generation (a reload forges the same person). Cadets get their own head (they
  had shared the parent's ruler record). Heads die at 1.2% per board turn.
- The Seat falls VACANT when the Emperor dies, their house falls, or the Assize
  twice finds no pressable claim; it stays empty until a house with the clout
  presses. The sitting Emperor never presses against themselves.
- The Seat keeps the board's clock: the 48-turn background tick now runs the
  Seat too (it had only moved on plane arrival).
- Regnal numbers by given name across the save; "(2nd reign)" when the same
  person returns; a number only for someone who holds or held the Seat. The
  rider's own reign enters the same roll (given name = the registered journey
  name, e.g. "Rider I"; an unsaved journey is "the Cavalier").
- Proof: `tools/v1134_harness.mjs` (22 checks); screens §48 updated to the
  ruling (`_out/graft_harness_seat_v1134.py`); shots `_out/shots-v1134b`.

## Owed

- **The bar does not project every coin source.** Measured in the first v11.34
  battery: while head deaths drew from the campaign ROT stream, economy_harness
  `bar-net` failed (the bar said +194 coin, the season moved +220). Moving the
  rolls to a local hash (`V1134_LOCAL_ROLL`) restored the old stream, and it
  passes again. So the check passes on one random stream and fails on another:
  some random coin event in the season is outside the bar's projection. Not yet
  traced; do not name it until a probe across several seeds finds the +26.
- Pause menu overlaps that predate this (seen in the bulletin shot): "J — kept as"
  runs into the DIFFICULTY label, and the Pick Specific Animal description runs
  into the "R — the next rider" line.
- 11.35 (land and house) and 11.36 (marriage, heirs, succession) are designed
  in conversation with Douglas on 2026-10-20; see the v11.35/v11.36 breadcrumbs
  when written. Key decisions: four seasons a year; a season per board turn
  (arrival and every 48 turns); people age a year per season
  (`LIFE_YEARS_PER_SEASON`); heirs are full cavaliers at 16 on new mounts;
  three roads to marriage (envoy, a house's prince or princess, comrades);
  marriage lifts as far as the land justifies, never onto the Seat.
