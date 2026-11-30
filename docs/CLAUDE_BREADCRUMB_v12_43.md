# Riders 12.43 breadcrumb: every monster its own body, no escape by the corner X, the wings think

Claude Opus 5.5, session 6ff374fc, 2026-11-19. Read `docs/CLAUDE_1243_MIDPOINT.md` next. Douglas's asks are kept verbatim in `_out/claude-v1243/PLAN.md`.

## 1. Monsters drawn as men (primary): V1243_EVERY_BEAST

**Measured** (`_out/claude-v1243/bestiary_holes_probe.mjs`). A plane's host comes onto a Total War field through `cutaway.foeRank`, which kept only a foe's glyph, colour and name. `monsterstage.cast` therefore saw `job ''` and no `glyphOnly`, and drew it as men. That was **3,265 of the 3,271** `ENEMIES` types; only the six Edge Beasts, cast by name, escaped. Even if they had been cast, `bestiary.creatureKind` put 2,809 of them in the one generic `beast` body.

**Now** (`live/src/beastforms.js`):

- `foeRank` carries each foe's identity (type, arcana, heads, and `beast` unless it is one of the roster's humans). Only `brigand` is human; the knights, wardens, lords and clerks are the planes' monstrous kin.
- `bodyOf` reads the name's head noun first ("the Folio Drake" is a drake), then any word. Rule words match whole words or word-endings (shiverfish, trenchmaw, pistonhound), except a short list of whole-word-only words (rat, cat, imp...).
- A body is one of Aura's (wolf, wraith, construct, vine, jelly, wisp, clerk, goblin, ogre, gloam, beast, lizard, troglodyte, beastman) where Aura made that shape. Otherwise it is a house form from the polyasset forms shelf (bear, boar, rat, frog, bee, beetle, fish, serpent, roc, owl, great cat, stag, horse, drake, bat, ox, elephant, griffon).
- A name that says nothing takes a body from its arcana's pool, by a hash of its type.
- **Result: 3,270 of 3,271 cast as their own bodies, 36 bodies in use.** `tools/v1243_harness.mjs` gate 3. Knob: `setEveryBeast(false)`.

**Colour, and your "boring black and white" check.** Measured in the page (`_out/claude-v1243/beast_tour.js`), your suspicion was right. Aura's bodies drawn in their natural textures had mean saturation 0.23 and luminance 44 of 255: dark and greyish. Each beast now wears its own card colour through 12.29's card-ramp mapping, keeping 28% of the body's own colours (eyes, teeth, claws). Aura's bodies come out at saturation 0.40 and luminance 97, the forms at 0.32 and 94. The ramp keys both the resting and the posed sprite, so a beast never changes colour mid-strike (gate 4).

**The forms' finish, measured honestly.** `finish()` rebuilds each body sphere at 40×28, sculpts it with world-space noise (broad masses at 9% of the body's height, clumping at 3%), lays a mottled skin map on every flat part, bakes occlusion into the vertex colours, and grows fur on the mammals. Fur is short flat blades lying back, merged into one mesh: about 365 blades on the bear.

- Two of my own faults were found by measuring. A glow test (`emissiveIntensity`, which defaults to 1) held every part out, so the first finish laid no skin and grew no fur. Then 7.5% cones read as porcupine quills.
- Where it stands (stills in `_out/claude-v1243/shots5/`): the winged forms and the insects hold up beside Aura's bodies at field scale. The round-bodied mammals and the frog still read as simpler animals than Aura's sculpts (round torso, tube legs, small head). That is anatomy, not surface.
- The faithful fix is Aura's own Fable/Tripo generation of those shapes. The prompt cards and the one-line swap are in `docs/AURA_FORMS_TODO_v1243.md`.

**Livery: V1243_BEAST_LIVERY.** The field computed each unit's livery and arms but handed them only to the men's sprite sheets, so a lord's nest kin or creature company wore nothing of his. Now every body of a house's beast unit stands on a ring of its livery, and the lead body carries the house's standard. That standard is the coat itself, painted once into a cached banner. A wild plane monster carries nothing (gate 5; still `04-C-livery`).

## 2. The corner X: V1243_NO_ESCAPE

The corner X is drawn by `drawCloseX` and registered as the Escape key, and Escape on the field left at once. **Measured:** in 12.42 a joined, undecided field (one that would end in a defeat) X'd mid-battle booked **0 casualties, power 30→30**.

Now the first X (or ESC) on an undecided field the rider fights in does exactly what Z does. The commanders decide it, and the rider stays on the field to read the summary; the next X leaves. The same field now books its defeat: 4,324 casualties including its 719 pursuit, power 30→9 (gates 1–2). A column's view of the plane's fight charges nothing and is left at once. Knob: `ONECOUNT.setNoEscape(false)`.

## 3. Throwing, the wings' brains, the awe: V1243_TOSS_SQUAD, V1243_SKY_RUNS, V1243_TOSS_AWE, V1243_TOSS_BUDGET, V1243_NO_STOOP

**Throwing.** Only an Edge Beast threw the men it killed (`beastfx.beastOf` requires `cast.edge`). No walking squad ever did: the ogre's one-man toss in `beastdamage.TOSS` was never called. Now `beastfx.tosserOf` also takes walking bodies with a toss share (`beastforms.TOSS_SHARE`: ogre 0.4, elephant 0.55, bear 0.25, boar/ox 0.3, construct 0.35...).

- A squad throws its share of the men it kills, at most one man in the air per body, each from its own body's place along the front and a moment apart.
- A wing's talon grab now releases its men a moment apart, so it reads as many talons rather than one.
- Gate 8: an ogre warband of 12 threw 78 men, up to 12 in the air at once, never more than its bodies.

**The cost of throwing, measured** (a full field frame, 40 frames each, in Electron):

| men in the air | ms per frame |
|---|---|
| 0 | 15–21 |
| 24 | 15–20 |
| 60 | 15–20 |
| 160 | 16–27 |

Free up to about 60 airborne, and up to a third more frame time at the old 160 cap. So what is *drawn* is cut to half the real number, at most 6 per throwing unit (`skyruns.shownFor`). The airborne crowd grows with the number of throwing units and never with the size of one fight. The dead are the same either way. Beast squads came from the sprite cache with 0 WebGL renders per frame on a still camera.

**The wings' brains** (`live/src/skyruns.js`), on the decision clock after tactics, with skill from the side's captain:

- Below 40, a wing keeps what tactics gives it, but drops a dead, broken or departed target.
- From 40 it flies **charging runs**: a true charge at the run (the charge's shock, and the Hippocampus's overrun run-up), over the prey until its talons strike, then pull through and wheel aside.
- From 60 it picks each pass's prey anew (a shaken company, shooters, its friends' foe), and **does not stoop on braced points**: it holds a standoff over a square, which keeps it formed and slow (V1243_NO_STOOP).
- **Measured** (gate 6, griffons at skill 70 against foot that squares): clean grabs 0→8, stoops refused by braced points 3→0, men taken 0→735.
- In a **large battle** (7 or more companies), a winged commander rides every 9 s to its most shaken company and lifts every company within 4.5 (gate 7: 2 rallies, 5 companies lifted).

**The awe.** A toss seen within 10 lifts each struggling company of the thrower's side and shakes each other company of the victim's side, each by its own random amount, at most once per company in 1.5 s.

**Two older gates were met by fixing the code, not by holding a knob off.** `v1229` gate 6 (Hippocampus overrun) and gate 9 (sky mass) failed while passes were flown as `move` orders at a march (top pace 2.5 against 5.0 attacking). Flying them as true charges fixed both. Over-the-prey was then set to the talons' reach (3.4), because a charge holds 3.17–3.22 off in melee.

## Records

- Grafts: `_out/graft_v1243_no_escape.py`, `_out/graft_v1243_every_beast.py`, `_out/graft_v1243_beast_livery.py`, `_out/graft_v1243_toss_runs.py`, `_out/graft_v1243_no_stoop.py`, `_out/graft_v1243_stamp.py`, `_out/graft_v1243_record.py`.
- New modules: `live/src/beastforms.js` and `live/src/skyruns.js` (copies kept in `_out/claude-v1243/proposed/`).
- Probes: `_out/claude-v1243/`.
- The asar verifier `_out/verify_asar_v1243.py` compiles under `-W error`, which caught the comma-in-a-comment slip that stopped 12.42's ship.
