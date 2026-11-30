# v11.35 — Essence for Speed (Claude, 2026-10-20)

V1135_HANDOFF. Read this, then `docs/CLAUDE_BREADCRUMB_v11_34.md`, then ROADMAP.

## In it (`_out/graft_overcharge_v1135.py`, `live/src/overcharge.js`)

Douglas: once unlocked, spend Essence "at a bad expensive loss" for a charge your
galloping does not have the speed for; Essence as the mana analogue it began as.

- The rule is written against a PERSON ({ momentum, essence, rung }), so every
  Great Game person who carries both uses it unchanged. Today that is only the
  rider (no NPC carries essence or casts on momentum; measured with a grep of
  live/src); v11.37's heirs and cavalier retainers get full sheets and use it.
- Unlocked at rung 1 (a following), announced once.
- Price = base x rush x (1 - station). Base 10/30/60/100 for 1-4 speed short; x1.6
  per earlier rush of the same spell (halves every new plane); station: rank on a
  curve that steepens toward the throne (up to 30%) plus power (up to 10%), capped
  40%. Measured cuts: baron ~0.1%, duke 11%, just below the throne 27%, +10% at full power.
- First press arms and says the price; a second press within 1.6 s pays; a click on
  the card's chip pays at once. The card stays dim; the chip (an open padlock drawn
  in vector, the price, ✦) is lit when affordable, greyed with a red price when not.
  Hovering opens the arithmetic inside the card. ✦ is Essence's sign on the HUD.
- Proof: `tools/v1135_harness.mjs` (14 checks); shots `_out/shots-v1135b`.

## Next (agreed with Douglas, 2026-10-20)

- v11.36 THE FIELD'S RIDERS: a one-press "✦ SPEND ESSENCE" button in the Great Field
  (like the green D), 4x the map price, your cavalier's horse unit gallops out and a
  RANDOM roguelike spell fires with its own projected-3D effect and sound; every
  mounted figure on the field (yours, allied, enemy) wears its mount's silhouette,
  by body family from lore AND portrait (22 of 96 mounts have portraits); a
  `mountshape_audit` records each shape's basis (portrait@hash or procedural) and
  goes red when a mount's art changes, so the revisit is part of every update.
- v11.37 the land and the house; v11.38 marriage, heirs, succession; v11.39 the
  feudal-culture pass (designs in the v11.34 handoff and the conversation record).
