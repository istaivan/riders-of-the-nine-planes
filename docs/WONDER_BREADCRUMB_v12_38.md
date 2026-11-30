# WONDER BREADCRUMB — v12.38 "THE SKY CASTLE, CAST BY IDENTITY, THE BODY IN EVERY POSTURE" (Muse Code / Wonder, 2026-11-17, continuing Claude's thread)

*battery 223 ok / 0 not (`_out/battery-v1238/SUMMARY`; the first run 222 / 1 kept at `_out/battery-v1238-first-run`); ship receipt `_out/release-v12_38.sha256`.* Nothing uploaded; Douglas uploads. Next: `docs/WONDER_1239_MIDPOINT.md`.

Douglas, 2026-11-17: "continue fully to the next version working the present and past concerns, then ship"; then, from playing 12.37: "i have a
regular pegasus and the army also has a pyrolisk but the user suspects an issue where if there are multiple flying mounts that they're
co-located in coordinates right on top of each other, the alternate theory is the game wrongly thinks the cavalaier in one sense has a
pegasus as its primary identity but a corrupted identity where the cavalier also rides a pyrolisk"; "the high detail 3D model of pyrolisk
showed beautifully in the one angle rotation but in all others it showed the crude beneath-form ... high detail when not doing things but
when attacking it drops to the debase form"; "use the crude base form in the other action postures to interpolate the way the high detail
form should look then encode its high detail forms for the other action postures, and do it for all 96 mounts eventually (roadmap what
doesnt fit as a SOON) ... the crude forms we have built still have utility".

## 1. THE SKY CASTLE (V1238_SKY_CASTLE, V1238_SKY_BRIDGE, V1238_SKY_BRIDGE2, V1238_CHASM_DEPTH) — V1225_SOON_SKY_CASTLE, owed since 12.25
The spec (12.37 midpoint): a fort on a peak reached by a span - a siege whose approach is a chasm with the bridge to its gate; ladders and
towers cannot cross the cleft. And 12.26's: the mountain fort drawn above a cloud deck; only a really powerful house's capital, only
where the seat's square or a neighbour is MOUNTAIN.
MEASURED FIRST (`_out/claude-v1238/probe_sky3.mjs`): the `skycastle` kind exists with its "one way up" train (no ram, no ladders, no tower;
onagers and ballistas) but was NEVER picked (`pickFor` L3 material 0/400). A chasm laid on a real siege field already channels companies
(207 steps on the span, 0 off it) - but two faults, each bisected:
- The bearers froze at the near lip forever: siege re-steers a `_siegeSteer` bearer to its wall stretch EVERY tick, clobbering the river's
  `_thenCross` hop before its lip phase could advance (V1238_SKY_BRIDGE: while a hop owns the target, the siege does not re-steer).
- Then they ping-ponged at the FAR lip (`probe_sky5.mjs`: hop completes at z 3.15, next tick a new hop to (0,-3.55)): a company past the
  centre line but still in the water band carries a stale `_bank 'near'`, `sideSign` trusted the stamp, and its far-side goal read as the
  other bank (V1238_SKY_BRIDGE2: stamp and ground disagree - the ground is right).
- The flat-field cleft answered h=0 against lips of ~0.36 (V1238_CHASM_DEPTH: `lipH - 6`; measured -5.33 against 0.67, the deck at lip height).
NOW: `chasm.skyCastleAt(3x3, {capital, power>=60, level 3, not nest/circuit})`; openSiege picks the skycastle kind, lays its cleft and span
before the wall, flies the opening round the bridgehead, and the painter draws the cloud deck billowing along both lips (canvas + glyph).
MEASURED (v1238 gates 1-4): the ram crosses (far z 5.9 past lip 3), **the gate is down in 116 s**, 198 steps on the span, 0 in the drop.
Knobs `chasm.setSkyCastles(false)`, `setChasmDepth(false)`. NOT LOOKED AT in the page: the cloud deck's read at field distances (no tour
this seal; the gates hold the mechanics) - Douglas's eye on itch decides.

## 2. CAST BY IDENTITY (V1238_CAST_BY_IDENTITY) — Douglas's corrupted-identity theory, measured TRUE in one road
`monsterstage.edgeIdOf` matched BY_GLYPH alone: any fig carrying Ψ cast as the Pyrelisk, Ѧ as the Maulwyrm, Θ/Ҥ/₲/Ʊ likewise. Mount glyphs
collide with Edge glyphs - Cloud Pegasus Ψ = Pyrelisk, Rime Elk Ѧ = Maulwyrm - and the cutaway rider fig carries `glyph: mount.glyph`.
Measured (`probe_identity.mjs`): such a fig cast as the Edge Beast whole (its model, power and loose); the great field's own wing was NOT
miscast (`fig.glyph '%'`, cast null), so the corruption bites where a glyph-carrying fig reaches the painter (duel/company scenes, a
glyphOnly plane foe that is not that beast). NOW: an Edge Beast is known by id/type/outside stamp or name; by glyph only for an outsider
or glyphOnly fig. THE CO-LOCATION THEORY, measured: flyer marks were never exactly co-located in the probe fight (min mark distance 2.42,
unit centres distinct, formation offsets sound) - the stack Douglas saw is this cast drawing one Edge body over a wing's own marks. If a
true stack shows in play, its seed is wanted.

## 3. THE BODY IN EVERY POSTURE (V1238_POSE_ON_IDENTITY) — the crude cores keep their utility, as drivers
12.37's painter cross-faded the identity GLB sprite OUT and a tinted gesture-core mannequin IN over the strike envelope: high detail at
rest, crude at the blow, exactly as reported. NOW each of the 15 strike gestures ALSO carries an encoded DEFORM (`gesturecore.DEFORM`:
rot/sx/sy/dy at the peak, read from what that core posture does - a lunge leans long, a slam comes down, a crouch coils to sy 0.82, a dive
pitches 0.34 rad), `pose()` interpolates it by the same envelope k (wind-up core first, at its own strength), and `paintPose` draws the
IDENTITY sprite under that deformation - one high-detail body at rest, in the coil, at the blow, at every heading (the sprite cache is
24 heading buckets of the same GLB). The cores' timing and envelopes are unchanged and still drive everything; with the knob off the
12.37 cross-fade returns whole (`monstermodels.setPoseOnIdentity(false)`). MEASURED (gates 6-7): all 15 gestures encoded; pounce rot
0 -> 0.09 -> 0.18 across k; a Pyrelisk loosing in the press poses on its own body. Scope: every staged body (Edge Beasts, nest kin,
creatures). The 96 mounts' paintMan road is `V1238_SOON_POSE_MOUNTS` (ROADMAP).

## The seal's one red
First battery 222 ok / 1 not (kept): v1237 gate 5b's literal source string for the moat's terrain argument, renamed `aroundHere` by the
sky graft (same call, computed once). V1238_H1237 checks both halves. V1238_H1236 likewise strengthens v1236 gate 11 to the deeper cut.

## Owed, carried
Douglas proves 12.38 on itch: a sky-castle siege (mighty capital by a mountain: the span, the cloud deck, the gate); his Pegasus and the
army's Pyrelisk in one fight (identity, stacking); a Pyrelisk striking (one body in every posture). Then the midpoint order: the composite
along the ridge; roguelike-section chasms; the oath after a rout; V1238_SOON_POSE_MOUNTS; T3, T4, L1; the hover at high DPR.

Gates: `tools/v1238_harness.mjs` OK 7; selfcheck 235 modules 0 failing (in the battery); battery 223 ok / 0 not.
