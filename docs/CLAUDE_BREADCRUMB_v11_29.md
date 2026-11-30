# CLAUDE BREADCRUMB — v11.29

**Date:** 2026-10-20 · **Agents:** Antigravity (Gemini) began it; Claude finished and shipped it
**Version:** 11.29 (semver `11.29.0`) · **Previous:** `docs/ANTIGRAVITY_BREADCRUMB_v11_28.md`

## 0. The relay

Antigravity hit its weekly limit mid-sitting. Its transcript is at
`C:\Users\exede\.gemini\antigravity-cli\brain\3ccc1f1c-9b85-4d95-b107-295009db4e78\.system_generated\logs\chunks\transcript\*.jsonl`
(209 chunks of ~100KB; rows are `{step_index, source, type, status, created_at, content, thinking, tool_calls}`.
`type == 'USER_INPUT'` rows are Douglas's asks). It shipped 11.28 at step 13030, then took
eleven asks (steps 13031-13654) and wrote three grafts before stopping at step 13899:

- `_out/graft_troop_variety_v1129.py`: 73 regional troop jobs over ten grounds, version 11.29.0
- `_out/graft_v1129_features.py`: `PLANE_SHAPES`, the thoroughfare delve bound, painters via `REACH.shapeOf`
- `_out/graft_v1129_wings.py`: specialist muster wings in `syncCompany`

battery-v1129 was 100 ok / 4 not, all "REACH is not defined". Antigravity was reading the
splash and battle-card painters to do the splash and TW-visual asks when it stopped.

## 1. What Claude added (`_out/graft_v1129_finish.py`)

- **The import.** `import * as REACH from './reach.js'` in game.js. The bare `shapeOf` is
  already the houses' import there, so the namespace is the one that doesn't collide.
- **parcelIdx** runs along the plane's own width (`ry * 3` collided on 4x2 planes).
- **`battlefield.troopArchetype(fig)`**: reads the job (never the person's name), and
  falls back on wing and formation. It drives four things:
  - a badge and edge on each unit card;
  - the figurine's weapon: a whirling sling, a couched javelin, a spanned crossbow, a 2.6x pike, a planted pavise;
  - a release pose for 0.45s after `u.loosedAt`;
  - the missile in `shotOf`: bullet, bolt or javelin. The javelin's shorter `shotRange` comes with it.
- **`markOffset`** shapes ranks by formation: wedge point-first, column half-width, loose
  opened and jittered, square closed up. It places marks only; no rule reads it.
- **Splash.**
  - TROOPS: every roster by ground, the badge legend and the missiles. Taller than a screen, so the deck scrolls it with its bar, and it gets a dot like every page.
  - THOROUGHFARES: why the Reach (Aether, the map) and the March (Umbra, the ground) both exist, as the arcana ring's one mutual pair, plus the nine plane shapes.
  - BATTLE (v11.26 squads kept; rank shapes), PLANES (v11.28 counties) and WAR LEDGER (v11.27 counter-strokes) each got a paragraph.

Proof: `tools/v1129b_harness.mjs` 6/6. The four previously failing suites pass, along with
selfcheck (142 modules) and scope_check. The full battery is `_out/battery-v1129b`.

## 2. Not done, and why (also in `docs/DEFERRAL_LEDGER.md`)

- **Thoroughfare delves are not reachable in play.** The 2/3 bound fires only for a
  `planeDef` of 'reach'/'march' or in state 'reach'. `planeDef` only ever comes from `PLANES`,
  so only the harness mock reaches it. It needs a real way in.
- **House-war wings carry no muster job**, so their figures read by wing and formation,
  not by the named regional type. Next: carry the muster's dominant regional job into each wing.
- No plate shots were taken of the new splash pages or field figures this sitting.

## 3. Note for the next agent

The Write tool turns `\uXXXX` inside a file's text into the literal character. If a graft
anchor must match a source line that holds a literal `\u2014`, anchor on a neighbouring line.
