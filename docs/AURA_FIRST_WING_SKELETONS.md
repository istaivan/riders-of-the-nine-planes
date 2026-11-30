# AURA: WHEN YOU READ THIS, DO THIS FIRST (if it has not happened yet) — rigged flying-mount bodies

**Standing order from Douglas, 2026-11-15 (12.28):** "roadmap for Aura AI later that we will properly build flying mount skeletons ...
intend that foregoing strongly as a low hanging fruit suggestion for 'Aura when you read this do this first if it didnt happen'."
CHECK FIRST: open `live/polyasset/models/models.json`. If `mount-winged` (and the per-mount bodies below) carry an animation clip named
`flap`, this is done: write one line under "Done" at the foot of this file and move on. If not, this is your first job.

## Why it is low-hanging
- The fight is done and gated: every flyer's behaviour is in `live/src/skyfight.js` (12.27 overfly, tear, strafe; 12.28 THE TALON GRAB,
  `tools/v1228_harness.mjs`), and every flyer is drawn in the air over its shadow (12.27 lift, measured in 12.28's sky9 run).
- What the eye still lacks is the BODY: the winged kit `mount-winged.glb` (models.json: "a winged mount (mount kit: winged)", 8,964
  triangles, height 1.7, static) reads at battle distance as a horse; no mount GLB has a skeleton or a clip.
- 12.28 stands in with a procedural layer, `live/src/skyanim.js` (V1228_SKY_ANIM): 2D wings drawn behind the static body, a sine beat
  per mark, the glide, the bank, the stoop at a grab. It is the placeholder for your bodies, not a replacement for them.

## What to build (by each mount's own words: `docs/SKY_DOCTRINE_v12_28.md`)
1. **Bodies by silhouette**, then per mount where its words differ (`arcscenes.MOUNT_BODY`: a per-mount `mount-<id>` wins over its class):
   a roc (`mount-roc`: the Tempest, Bonded and Null Rocs), a griffon (`mount-griffon`: Crag Griffon, Griffon of the Tourney),
   a hippogriff (`mount-hippogriff`: Dread Hippogriff, Sable Sergeant - "talon and hoof": eagle forequarters, horse hind),
   the winged stag (`mount-peryton`: "a stag-winged shadow-beast" - antlers), the bat (`mount-giantbat`: membrane, "paper-boned"),
   the winged horse (`mount-winged` itself: Cloud Pegasus, Aurel's Own, the Last Cavalier's Mount).
   Hoverers stay wingless (the djinn's smoke, the Hippocampus that "swims through solid air", the void hoverers).
2. **A skeleton**: spine, neck, head; per side shoulder, elbow, wrist and the primaries (feathered) or the fingers (membrane); the
   legs (talons forward for the grab); a tail. Glyph-safe names (`wing_L_shoulder` ...).
3. **Clips** (looped where marked): `flap` (loop), `glide` (held, wings open, slight dihedral), `stoop` (wings swept back, talons forward),
   `climb` (hard beats), `grab` (talons close), `bank_L` / `bank_R` (or leave the roll to the game). Real-time, under 2 s a cycle.
4. **Scale and facing as the kit already is**: `height` in men in models.json and scale.json (V1212_LORE_STATURE: a mount's stature from
   its lore), the same facing as `mount-horse`.

## How the game will use them (the code side, for whoever wires it)
- `monstermodels.js` draws GLBs through three.js into the 2D field; it needs an AnimationMixer per drawn body and a `hasClip(id, name)`.
- `skyanim.wingPose(u, k, t)` already computes the state each mark is in (beat phase and rate, glide, the stoop's 0.35 s, the climb's
  1.2 s, the bank) - map it to the clips: glide -> `glide`, the stoop -> `stoop`, the climb -> `climb` at x1.6, else `flap` at the
  mount's own rate (`skyanim.beatRate`), each mark at its own phase (never in unison).
- When a body has its own `flap`, skyanim's 2D wings step aside for it (`setSkyAnim(false)` per body, or a `hasClip` test in
  `paintWings`) - one picture of a wing, never two.

## Done
(none yet)
- 2026-11-16, 12.29 (Claude Opus 5.5, Aura on Voidcut): done as a PROCEDURAL RIG on your own `mount-winged` mesh - `live/src/wingrig.js` (a shoulder hinge and a wrist; frames fold / up / middown / down / midup / glide / stoop, adopted by monstermodels as `mount-winged~<frame>`; the 2D wings step aside). No clip in models.json, so the CHECK above still reads "not done" for a real `flap` clip - that is right: what remains for you is TRUE BODIES (a roc that is a bird, a griffon that is eagle-and-lion, the antlered peryton), and the rig takes any of them once its wing vertices are measured (RIG in wingrig.js).

## CORRECTION (12.29)
12.28 wrote that `mount-winged.glb` "was modelled WINGLESS (no wing peak in its top profile)". WRONG: its wings are there, MANTLED - rooted beside the withers (|z| 0.155, y 0.30 in its model space, head at +x), falling to the tips at |z| 0.38, y 0.0 - and they hide inside the body's outline from the side, which is all 12.28 measured (`_out/claude-v1229/wing_measure.py`, `silhouettes.py`). Also measured in 12.29: your ten mount bodies face five ways in their model space (`arcscenes.BODY_YAW` now turns each to +z); please keep the horse kit's +z for new bodies.
- 2026-11-16, 12.30 (Claude Opus 5.5, Aura on Voidcut; Douglas: "Claude builds them now"): TRUE BODIES for nine winged mounts, built procedurally in the browser by their cards (`live/src/truebodies.js` - a bird for the Rocs, eagle-and-lion for the Griffons, hippogriffs, a bat, a winged stag), head at +z like `mount-horse`, wings articulated in the rig's frames. They are primitives, not an artist's mesh: a real model from you would replace any of them by giving it a `mount-<id>` row with its wings measured (truebodies.BODY_OF names each mount).
