# WONDER BREADCRUMB — v9.10 (2026-10-13)

After `docs/WONDER_BREADCRUMB_v9_00.md` (whose EXE is misnamed
v9.0.0 by semver normalisation and whose depot was refused on that
mismatch — kept forever, superseded here). Version step 9.00 → 9.10.

## 1. Debug cheats (Douglas, for testing the 4X honestly)

- **F9 invincible** — every death routes through `die()`; it is now
  politely declined there while the flag stands.
- **F10 ELEVATE** — one fifth of the way to Emperor per press, five
  presses at most, never the throne: parcels (1→7), power (12→90), up
  to three whole planes on the board, and per Douglas's fiction a
  clientela of dubious, eager sworn lords (Ser Brisket the Ready,
  Madame Vouchsafe…) plus capped jealousy — softer when the prep work
  was done (a governor posted, a garrison standing). The player is, as
  intended, rather suckered into rank. `live/src/debugcheats.js`.

## 2. Seven difficulties, instantaneous awards

Storybook · Easy · Standard · Hard · Severe · Brutal · Emperor's Folly
(`live/src/difficulty.js`), as a slider tab on the title splash AND in
the pause menu, fiddlable mid-life (arrows or click). The setting
scales foe hp/damage and rival pressure, and **every point award is
multiplied by the setting in force at the instant it lands** (the
score setter itself), with `scoreSegments` compositing the durations.
Standard is exactly ×1. Saved and restored (a restore is not an award).

## 3. Town and naming fixes

- **SPACE PICK could never pick**: the type-a-letter class included the
  space, so the documented grid pick only typed blanks that trimmed to
  RIDER. Space now reaches the grid (clicks too, `name:` hits), and the
  mute key no longer eats the letter M while spelling. Initials entry
  untouched.
- **Pause in a town resumes in the town** (was: the roguelike).
- **G rides out** through the gate from anywhere in town.
- **Towns open on several sides**: 4 cardinal gates walled, 3
  unwalled, 2 on broken ground, 1 only where crag/stone terrain clasp
  demands it. South gate unchanged (C-kernel parity holds).
- **The first click is grounded** (Douglas's word, in the earth-wire
  sense): it discharges harmlessly into re-selecting the title pip and
  taking focus, instead of shocking the player by saddling into a run.

## 4. Water, flight, overlays, roads-and-rivers, settlers

- Seas grown vast (220+ cells) are named **oceans**; flyer mounts
  cross deep water and peaks at cost in `moveCostRidden`; the unmade
  refuses wings. Everyone else keeps the correct impassability.
- **The N-layer overlay stack** (`overlayStack` / `planeOverlayStack`):
  terrain, water kind, resource icon, road, bridge — drawn on the
  March and in the roguelike alike, as many layers as a cell needs.
- **Road + river together pay** (`townworks.worksOf` trade bonus): an
  entrepot takes a cut of the combination. Through `townYield`, so
  every faction's towns get it by the same rule.
- **Automated settlers found new cities** (Civ I–III style, no unit to
  walk): every sixth season a solvent house — the player's included —
  raises a town on an unclaimed frontier region.
- **Port towns** produce: `country.PORT` (the fishery and the quay),
  salt fish on the carried market, claimed with their water intact.

## 5. Moria's run

`.` then a direction runs until a wall, a foe at hand, or anything
worth stopping for — in the wild and inside town walls.

## 6. Proof

economy_harness §14/§15 (naming pick + M, cheats, instantaneous
awards 100+100=275, town resume + G, gates census, port fishery),
self-checks in the new modules, town_parity and interface audits in
the battery. `verify_js` still exits 1 on the pre-existing
unused-import list only.

## 7. Shipped (Claude, 2026-10-13, from Wonder's stopping point)

Wonder's quota ran out at the Zig rebuild. Claude picked up at that exact
call: re-proved the v8.72 Zig recipe byte-identical against v9.00, rebuilt
the v9.10 twin (works_parity green), battery 41/0, and shipped with a
pre-flighted, stop-at-first-failure script (`_out/ship910_claude.sh`).
Artefacts and SHA-256: `_out/release-v9_10.sha256` and the v9.10 ROADMAP
entry. The mid-state exe the stopped ship script built under v9.0.0's name
is kept as `dist-desktop/…v9.0.0-win64.exe.MISLABELED-v910-midstate-FAILED`.

Next Wonder sitting: read `_playbooks/META-MUSE-WONDER-PLAYBOOK.md` §6c and
§6d first, and ask Douglas once for `_out/wonder/go.sh` as localPersistent.
