# CLAUDE BREADCRUMB — v11.41: The Sprite Ranks

**Date:** 2026-10-20 · **Agent:** Claude (session `0ee82084`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_40.md`

## In it

- **`live/src/spriteranks.js`** (installed by `_out/graft_spriteranks_v1141.py` from `_out/spriteranks_v1141.js`).
  - **Sheet layout:** each troop type gets a procedural sheet of 8 facings × 15 frames (stand 1, walk 4, run 4, strike 3, fall 3). It is drawn lazily, once per type and livery, on an offscreen canvas.
  - **What a sheet is drawn from:** `specOf(fig, {primary, secondary, mount})` reads the archetype (`battlefield.troopArchetype`), the armour (the job's own words), the ground palette (the job's words, the same ten grounds as the rosters), the unit's livery, and for horsemen the beast's family.
  - **Facing:** `rel = heading - cam.heading`, giving 0 back, 2 right, 4 front, 6 left.
  - **Cycle:** taken from the field's own state (contact or a fresh loose strikes, a rout runs, pace walks).
- **Mount families:**
  - All 96 mounts resolve to a family.
  - The 22 with portraits were looked at by Claude on a contact sheet (`MOUNT_BASIS`, with what each picture shows). One mismatch was recorded honestly: The First Mare's art is an antlered green horse.
  - The other 74 take their family from their own name and blurb.
  - **`tools/mountshape_audit.mjs`** (now in the battery's audit list) records each portrait's hash and goes red when the art changes, so the shape is looked at again.
- **The defect under it:** the painter sized men by `p.scale`, which `battlefield.project` never returns. Height was NaN, so nothing drew; the articulated figurines (v10.74) and the 11.29 weapons were very likely never on screen. Height is now measured by projecting the feet and the head.
- **The fall:** corpses carry `born / side / unit` (`V1141_CORPSE_BORN`), and `paintFallingMen` tips a struck man over through the fall frames for 0.6 s.
- **Proof:**
  - `tools/spriteranks_harness.mjs` passes: 72 roster jobs, 67 distinct sheets, 11 weapons, all on their own ground, and a real host battle painting sprites with finite heights.
  - Shots in `_out/shots-v1141` (scene `_out/scene_spriteranks_v1141.js`): 27 / 36 / 35 men drawn as sprites. Looked at: ranks of helmed men in livery under their banners, archers with bows.

## Not yet

- Wing figures from `battle.js` carry no muster job, so house-war units read by wing and formation (foot, levy, horse), not by named regional type. The sprite system is ready for jobs the moment wings carry them.
- Rival commanders ride a horse by archetype; only the rider's own wing rides the rider's own mount.
- The field draws sprites only for men within depth 36 of the camera (the old figurine limit); the far field stays glyph marks.

## Next

- **11.42 ✦ SPEND ESSENCE** in battle. The price is 4× the 11.35 overcharge quote for a random known spell from a standstill. The surge goes through the field's own magic rule (a spell mark with the spell's shape) at twice the arcana's field fraction. Your wing gallops, each spell has its own effect, sound and colour.
- 11.43 named lands and the house page.
- 11.44 marriage, heirs and succession.
- 11.45 the feudal-culture pass.
