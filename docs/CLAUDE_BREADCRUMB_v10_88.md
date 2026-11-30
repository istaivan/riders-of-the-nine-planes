# BREADCRUMB — v10.88 (2026-10-17, Claude) — a battle's report is its own count, nobody is broken at the start, and the field moves

## "Invariably exactly 42 field casualties and a loss of 1 power" — measured

`_out/probes/probe_totalwar_v1088.mjs` builds each kind of battle through the game's own path.

- **The column battle** (your company against a host, the commonest) carries no plan; `columnScene` and `warScene` never call `generalled`. So `applyBattleCasualties` took its fallback: 4 beats, a ratio capped at 0.35, and 120 × 0.35 = 42 of an assumed 240. That is 17.5%, which on a small power rounds to −1, sometimes −2. It was the same every time.
- The column's great field, fought out over 4,000 ticks, never resolves and loses no man. `columnScene` says why: "The OFFICIALLY decided fight is untouched; this is the viewing." The real blows land on the plane, on real HP.

**Now** (`_out/graft_battle_truth_v1088.py`, `…truth2…`, `…truth3…`):
- A column's cutaway charges nothing at the close; it would be the same fight counted twice.
- A host or war is counted from its plan when it has one (the plan is the battle the pictures stage). Otherwise it is counted from the great field: the men each side brought onto it, and the men still standing. With neither, it uses the scene's own men.
- The line reads "N field casualties of the M you brought onto the field".
- No losses means no power lost (the old `max(1, …)` floor charged 1 for nothing).

## "Everybody's morale ... 'broken' already" — measured

On a column field every figure is one man (`men0 = 1`, 13 units). The v10.78 tactical morale rule broke any unit at `men <= 12`, so all 13 were broken on the first tick. The floor of twelve now applies only to units that came with more than 54 (12 is 22% of 54). Small units break on the 22% rule alone. After the fix, 0 of 13 units were broken on the first tick.

## "Seamless ... legs moving ... archery salvos ... archers should form lines ... the topology of the terrain" — first pass

Douglas: "lets get this started as a preliminary and then we can refine it". `_out/graft_fieldmotion_v1088.py`, in the picture and the tactical tick only. The plan, the rounds and every rule that decides an outcome are untouched.

- **Glide.** Each unit has a shown position that walks to the true one. A round's jump is caught up at a marching pace (at most 1.94 paces a tick, measured) instead of teleporting.
- **Legs.** A moving man's leg cells stride (`/\` then `││` for a two-cell man; `/ ║ \ ║` for one cell), on his own phase, at the pace the unit really moves. Melee swings its blade; a bow is `)` and flashes `}` when it looses.
- **Salvos.** Ranged wings, and the levy as bowmen (there is no archer wing type yet), hold at their own range (14.1 paces against a contact of 2.8, measured) and loose on a reload clock. Each arrow flies its own arc from a man in the line to a man in the target, and the target loses men when they land, at the great magnitude only. Engines throw stones that raise dust where they fall.
- **Lines.** Shooters stand in a wide line, two deep.
- **Ground.** On a measured slope a unit walks at 0.45× uphill and 1.25× downhill. Shooters deploying take the highest ground within three paces along their line.
- **Rounds roll on.** Every 2.4 seconds of watching the field advances a round, keys still advance them, and the field says when it is decided.

`tools/fieldmotion_harness.mjs` covers:
- no unit broken at the start;
- the glide;
- legs out of step;
- volleys and stones costing men;
- bowmen stopping at range;
- the slope;
- the draw;
- rounds rolling on;
- a column's view charging nothing.

## A note on the photographs

The shot runner's window is hidden (`show: false`), and in this sitting `capturePage` returned stale composited frames: the header kept "round 1/14" while the game was on round 3. The step labels in `_out/shots-v1088-field3` were therefore read from the field's own rendered grid inside Electron. They show 3–12 units walking, 10–35 stride cells, bows up, and a stone in flight. The proof is the grid, not the pixels. Treat a still from a hidden window with care.

## Next (not in this ship)

- A true archer wing type.
- Body bob and arm cycles beyond the weapon cell.
- Formation changes as a unit wheels.
- Cavalry gallop frames.
- Volleys visible from the first round (the lines start 30 paces apart, so bows only reach later).
