# CLAUDE BREADCRUMB — v12.27 "THE AUDIT AND THE SKY FIGHT" (Claude Opus 5.5, 2026-11-15)

*Battery and ship numbers are appended below at seal time.* Read `docs/CLAUDE_1227_MIDPOINT.md` first (the bookmark: the audit
H1-H18, Douglas's decisions, and every measurement in "Where I am"), then this file, then the top of `ROADMAP.md`. Nothing uploaded;
Douglas uploads.

## How 12.27 was made (a relay of five agents in one day)
- Claude Fable 5.2 audited Hydrogen's 12.26 (H1-H18); Claude Opus 5.5 measured H2-H13, wrote `skyfight.js` and two grafts, took
  Douglas's drake decision (06:43).
- Gemini 4 Hydrogen and seven swarm workers (06:48-07:27, Antigravity brain `992af580`) widened both grafts, revised skyfight, and
  staged a sky probe, a stills tour, a harness graft, a stamp graft and a docs draft - none of it `--check`'d or applied. Then Hydrogen
  and its Opus failover ran out of quota. Claude (08:45), Codex (08:48-08:57) and Muse (09:35) each ran out within minutes.
- Claude Opus 5.5 (from 12:40, a fresh window) applied everything as written (additive: the predecessor's candidate is installed, not
  rewritten), then measured every red and corrected only what a measurement named.

## What 12.27 is
1. **V1227_SKY** (`live/src/skyfight.js`, new): the rider's own wing carries the rider's mount (`mountOwnWing`); a flyer on the move
   OVERFLIES the press instead of being caught by the foot under it; a talon flyer TEARS a wall work down; a breather STRAFES a line
   along its pass and tires (BREATH_FOR 3 s, back in 9); a WALKING breather breathes a cone 3.4 paces ahead at the company before it;
   the counters bite (the wall ballista's anti-flyer value now applies - H1). Proof: `_out/claude-v1227/probe3_sky.mjs` 137/0.
2. **V1227_DRAKES_WALK** (Douglas, 2026-11-15): the seven drakes and wyrms (wardrake, tariff, consignment, escrowdrake, writwyrm,
   clockdrake, firedwyrm) and the Letter-of-Marque Manticore WALK and BREATHE; the Cinder Djinn keeps its levitation. 16 mounts fly.
   Douglas may overrule the manticore and the djinn (neither was in his answer). Flying dragons: ROADMAP V1227_SOON_FLYING_DRAGONS.
3. **The audit's fixes** (`graft_v1227_audit.py`, `graft_v1227_game.py`): V1227_OWN_MOUNT (traitsOf live, FLY_FAMILY), V1227_ROLE_WORDS
   (whole words: "rock throwers" are not rocs, a monarch's guard is not archers), V1227_TACTICS_APTITUDE (a rival learns toward its own
   ceiling, 38..99; the rider has none), V1227_TACTICS_SHOWN (the band on the lord's card), V1227_EMPLACEMENT_TEETH (planar works seat
   by id/stem across all 54 planes; a flyer is read from its mount id; no floor of 1 a step), V1227_ARSENAL_TRUE (the organ gun's
   `kill` is a share, not 22 companies; salvo, shake and bridged are read), V1227_ENGINE_AIM (siege.wallZ exists; engines aim at the
   wall, not the constant 8), V1227_SUMMIT_HOLD (the x0.68 named as a tuning value, with a knob), V1227_FORTWATER_NOTES (the deleted
   comments restored), and Hydrogen's V1227_TACTICS_SIEGE_WAYS, V1227_TACTICS_ODIN_PARITY, V1227_SECTOR_BREACH, V1227_FORTMODELS_FOOT_REF,
   V1227_DEFENDER_ENGINE_AIM, V1227_WALL_RELIEF_MATCH, V1227_PER_MARK_SLOPE, V1227_MOUNT_WOUND_SCALE.
4. **Measured corrections** (each bisected; logs in `_out/claude-v1227/bisect/`):
   - **V1227_H8_MEASURED** (`tactics.js`): Hydrogen's "honour the chosen target in a siege" sent all six storming companies at one
     defender; v1220 gate 6's motte on its hill fell at 52 s on every seed (FAIL). Bisected by whole file, then by hunk: that one line.
     12.26's SPREAD (`foes[i % n]`) is the default; `setChosenInSiege(true)` keeps the focus for a later, measured design.
   - **V1227_TEETH_MEASURED / _COVERED / _MEN / _DEFAULTS** (`fortemplacements.js`): the works' bite as multiples of 12.26's shares.
     Hydrogen's x18 killed a lone onager at 38 s (v1210 gate 5) and, with its x5 on men and x9 on covered works, reddened v1222 gates 1
     and 7. Measured: open engines and hulls **x6** (x10 kills the onager), covered works **x1** (a sap or a mine is roofed or underground:
     at x6 the sappers and miners died before the props fired or the mine blew), men **x2** (x5 kept 2 of 5 companies out of the breach).
     Knobs: setTeethMultiple, setCoveredMultiple, setMenMultiple, setLaddersAsMen; setTeeth(false) is 12.26 exactly.
   - probe3's two failures were the FIXTURE's (a dry ditch killed the same flyers as the lava - the garrison shot them; a concentric plan
     seats its own citadel battery, so the composite pass rightly does not double-seat). The game was not changed for them.

## What the storms now do (probe2, a level-3 concentric fort, 14-16 works)
The organ gun no longer takes the fort (12.26: taken at 64 s, a defender company dead at 58 s; 12.27: repulsed at 74 s, none dead);
the bell-wain kills no company; planar works seat (a void spire on void_hush, arcane sconces on the Nodes; none on the material plane);
the works take 210-226 hp off a train (12.26: 185-207). The works are silenced by about 60 s; the storms end in 67-100 s.

## Stills, looked at (`_out/claude-v1227/shots/`, Hydrogen's tour `visual_tour_v1227.js`)
Proven by eye: engines face the wall from the front, the flank and from behind it, at a believable size (00, 03, 04) - Ask C; the works
are drawn on the towers (02) - Ask I; 3D riders, ogres and the Maulwyrm stand on a 1.79 grade with their feet on the ground (06, 07) -
Ask B. NOT proven: Aura bodies at 1/3 (01 had no 3D bodies on its field); the planar works on screen (05's camera is against a cliff);
the walking drake's breath (08's drake is out of frame); **a flyer in the air (09): a wing given mountId 'roc' by hand is drawn as
horsemen on the ground.** Read in the code, not yet measured: the lift is applied in the per-soldier marks loop (`game.js` V1227_SKY,
counter `_skyDrawn` stayed 0), and the mount's picture comes from `this.mount` only for the commander's mark, `spec.mount` ('horse')
for every other; the tour also bypassed `mountOwnWing`. OWED FIRST in 12.28: a still of a real rider on a Roc after `mountOwnWing`.

## Owed (12.28, in order)
1. The flyer in the air on screen (above), then a tour with cameras that frame the planar works, the drake's breath and the Aura bodies.
2. The works still kill only 1 engine of 7 before they are silenced: they bite (x6) but die fast. Measure who silences them and how;
   do not raise the multiple past what v1210 gate 5 allows.
3. From the bookmark: H12 (Odin parity, Hydrogen's version is in - check it against the WASM twin), H14 (harness edits), H15
   (fortfoot bbox census), the wing decals; then V1224_SOON_CHASM_BRIDGES, V1225_SOON_SKY_CASTLE, V1227_SOON_FLYING_DRAGONS.

## At seal
- battery 212 ok / 0 not (`_out/battery-v1227/SUMMARY`)
