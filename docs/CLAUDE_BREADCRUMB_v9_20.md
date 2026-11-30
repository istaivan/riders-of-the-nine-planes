# CLAUDE BREADCRUMB — v9.20 (2026-10-13)

After `docs/WONDER_BREADCRUMB_v9_10.md` (v9.10, finished and shipped by Claude
from the exact call where Wonder's quota ran out). Claude Opus 5.5, one
sitting, while Muse Wonder waited for its window. Version step 9.10 → 9.20
(+0.10, the same order of change as Wonder's 9.00 → 9.10).

## 0. What Douglas asked

> "take the stuff that Wonder had to give up on, and get those achieved, then
> go down deferrals off main roadmap ... bump the version number by 0.01 x the
> magnitude of change"

And, mid-sitting, from play: a green circled **D** to hand an over-full pack
to the troops; a second **D** of another colour for armies and garrisons
beyond the retinue; **visible ranged attacks** (arrows lobbed, wands and rods
a straight bolt, and the same when it is done to us); **reinforcements** with
a HUD countdown and a portal arrival, waylaid on a road through shaky
loyalty, and the enemy's own, sometimes with intel.

## 1. What Wonder had set aside — fixed at the cause

- **One cause under three "flaky" harnesses.** `_bootReset` replaced
  `runSeed` with the clock, so every harness that wrote `g.runSeed = seed`
  before `newRun` ran a different world each boot (probe: one seed, six
  worlds; pinned, four identical). `newRun(mount, { seed })` now pins it;
  nine harnesses + country pass their seed. Play is unchanged (no seed → the
  clock).
- **ranged #6** ("the arrow did no damage") — the harness checked the landing
  tile, not the flight; one boot in forty had a wall between. Now it checks
  the whole flight. And the miss line said "The arrows goes wide" — now "One
  of your arrows goes wide" (`oneOf`).
- **country fringe-open** — compared the band toward open country with the
  opposite band, which on a wrapping lattice can ALSO border open country
  (seed 8870: 0.58 vs 0.61, both fringes; cave sides 0.42/0.40). It now
  compares against a side that borders cave. The game was right all along.

## 2. Douglas's asks from play

- **Shots you can see.** `spawnFlight` takes a style: `arc` (a lobbed round —
  shaft, head and fletching turned along a parabola, a ground shadow, a
  trail; stones and spit are balls) or `beam` (a wand's bolt — glow, body,
  white core, crackle, flare). The rider's bow, a companion's bow, the
  column's back-rank volley (the "-8 over and over" — it flew ~0.1 s), wands,
  and — new — **every enemy shooter** (`spawnEnemyShot`: casters zap, the rest
  lob; a red rim where it lands on you). Seen in `_out/claude-v920/shots-proj2`.
- **The two D's** beside the party pane. GREEN ⓓ (60% full; pulses near full)
  is the rummage as a button. GOLD ⓓ appears once an officer holds a parcel
  or a governor a town, and ships the pack's surplus to them round-robin — a
  detached officer spends surplus RECRUITING for the parcel
  (`trickle.tickRecruit`), so it becomes men. The rider keeps a draught, a
  ration, fodder and the rounds for the bow in hand; nothing sworn, owed,
  cursed or named leaves.
- **Relief** — `live/src/relief.js` (pure, self-checked) + game wiring. On a
  plane that OUTCLASSES the company (peril = depth×2 + difficulty − level/3 −
  host/6 ≥ 4), the garrisons hear: a captain takes up to 40% of the spare
  men (one kept on every parcel), and rides 5–12 turns. The road's soundness
  is loyalty (prep, standing, dubious sworn men, unpaid wages, vassal
  grudges): a column can be MAULED (some arrive) or LOST (none), and the news
  comes at the halfway mark. Arrival is **the DAWNBREACH** — a seam of
  morning light, a turning rune ring, a banner on the breach's own clock.
  **The DUSKBREACH** is theirs: on a perilous plane its masters may send 2–5
  more; outriders and lamplighters in the company may warn you (a countdown)
  or not (the breach is the first you hear). HUD pills below the bar. Saved.

## 3. Down the deferral ledger

- **WP9 — every maze section its own cave.** `planeSeed()` folds the section
  into the seed behind `caveSeedV` (an older save keeps its one cave); the
  Zig ground's guard key names the section. Proved on the GENERATOR's output
  (finished sections differ anyway by their gates — a check on those passed
  for the wrong reason in the harness's first cut).
- **WP9 — the GREAT CAPTAIN** (Civ's great general). A landed house earns war
  points from kills; at 60 (×1.5 each time) a great captain rises from the
  cavalier's-yard town (else the largest) and rides in through the
  Dawnbreach; while they ride, every man strikes one harder. Saved.
- **WP9 — the campaign record on THE BOARD.** Every order: season, coin,
  planes, what it took, refunded or not — on the WARS tab, newest first.
- **WP5 — grain feeds the garrison.** Measured: the men on a parcel ate
  NOTHING (the upkeep counted only named, empty garrisons). Now a grain a
  season per ten men, in the ONE upkeep figure — the projection is still the
  booking (proved: 36 projected, 36 booked). Unpaid AND unfed, a sixth walk.
- **WP6 — morale into the Odin battle.** `bt_set_morale` (start = morale + 40,
  30..150; sixty is the old hundred). The Odin rebuild recipe — never written
  down before — was first proved **byte-identical** to the shipped module:
  `odin build "D:/DPS Phaser Projects/Rider Of The Nine Planes/odin"
  -target:js_wasm32 -no-entry-point -o:size -out:<dir>/odin_module.wasm`
  (the source paths and the output's own name are embedded, so the folder's
  CASE and the file name matter). 400 random battles: new = shipped with no
  morale given; morale 60 = no call; attackers win 116 at morale 20, 127 at
  100. The twin echoes it, lighter, and says so.
- **WP8 — the field's contours per plane.** The width was set before
  `ctx.save()` and overwritten inside it, so no plane's width ever reached the
  mesh; `every` and `jitter` were never read. Now: majors every N runs at the
  plane's width, faint minors, a slow heat-shimmer where the plane has jitter.
  Seen in `_out/claude-v920/shots-contour/triptych.png`.

## 4. Tools

- `tools/relief_harness.mjs` — 39 checks over all of the above.
- `RNP_SHOTS_SCRIPT=<file.js>` (desktop/main.js §SHOTS) — a scene script in
  place of the plate tour, so any visual can be photographed:
  `_out/claude-v920/scene_projectiles.js`, `scene_relief.js`,
  `scene_contour.js`.
- `_out/wonder/go.sh` — Wonder's one fixed, self-policing runner (see the
  Wonder playbook §6d).

## 5. Found, measured — and fixed

- **Odin battles that trapped.** ~8% of random armies made the shipped Odin
  `battle_round` hit `unreachable`. Measured (`probe_odin_trap.mjs`): EVERY
  one had a side whose wings had all been refused their formation — an empty
  army. `battle_open` already answers `NoWings` for that, but the export
  returns the BattleError as an i32 (`1`), and `battle.js` read `>= 0` as
  success, so the empty army went on to `bt_run` and trapped; the catch then
  gave the battle to the twin. Now only `0` (None) opens: 340 of 400 fight,
  0 trap, and the 60 empty ones reach the twin by the front door. A JS fix —
  the Odin was right.
- `verify_js` still exits 1 on the pre-existing unused-import list only.

## 6. Next

The sky half of WP8 (the Ember corona, the Rime's second moon); WP3 hall
DOORS as walk-in pages; WP4 the columnar rivals roster in the save (C codec);
WP7 lithology `enum(u5)`; relief: fog-of-war over enemy reliefs (false
counts, feints, the far side of the plane), client towns' militias as a second
source, a recall order, rival houses' reliefs on the board, relief on the
March; the D wagon intercepted on shaky roads.
