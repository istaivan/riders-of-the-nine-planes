# THE GESTURE CORES — a 3D "sprite sheet" of posed body plans for every humanoid and monster on the field
*(Aura / Fable 5.1, 2026-11-13. Version stays 12.10. Assets exist and are in the manifest; NO renderer code is written. This is the
verbose handoff for Claude Opus 5.5 / Fable 5.2 to wire immediately. Read with `docs/AURA_CIVIL_BUILDINGS.md` (the troop kit and the
professions roster) and `docs/AURA_1211_MIDPOINT.md`.)*

## 0. The idea in one paragraph
Every creature in the game that moves is one of **seven body plans**; every plan has **two or more posed, featureless mannequins** (its
"cores"); a creature's own textured model (gnoll, ogre, wraith, maulwyrm — 37 of them already in the manifest) is its **identity sprite**.
The field never animates a creature's own model. It draws the identity sprite at rest, and when the creature *moves or strikes* it draws the
**plan's core, tinted and scaled to that creature**, blending from the rest core to the strike core and back (two sprites, one lerp). Because
a core has no face, fur, scales or clothing, one Human-plan `SwordSwing` serves a footman, a retainer, a hobgoblin and a wraith alike — colour,
height and the one prop decide who it is. That is the re-use: **20 cores cover 66 bodies and every profession on the roster**, and a new
species costs one identity model and a row, never a new animation.

## 1. What exists (all in `live/polyasset/models/`, rows in `models.json`, heights in men; UE originals under `/Game/AuraModelGen/SM_Core_*`)

| Plan | Cores (id → pose) | Who uses it (manifest ids / professions) | Biomechanics the lerp must respect |
|---|---|---|---|
| **Human** (upright biped) | `core-human-walk` stride · `core-human-charge` sprint · `core-human-sword` horizontal cut · `core-human-poleaxe` overhead two-hand · `core-human-throw` javelin release · `core-human-bow` full draw · `core-human-brace` low behind shield · `core-human-fall` struck, airborne | troop-foot / troop-bow / troop-horse (upper body only, seated), clerk, goblin, hobgoblin, lizard, cinder, rime, gloam, sky, boggart (scaled 1.1), every profession in the roster, the rider and companions | Hip is the pivot; shoulders counter-rotate the hips (swing: hips lead, shoulders follow a frame later); feet stay planted on strikes (the lerp must NOT slide the planted foot — lock the root at the front foot); walk cycle = walk ↔ mirrored walk, 0.6 s |
| **Brute** (heavy biped) | `core-brute-stomp` raised foot · `core-brute-slam` club overhead | ogre, bugbear (scaled 0.8), beastman when it thumps, troll-class later | Mass goes first: the torso drops before the limb lands (anticipation 2 frames, impact 1, recovery 4); stomp ends with a camera-free `thump` ring (beastfx `LESSER_CONTACT.ogre`) |
| **Slight** (small, hunched) | `core-slight-throw` crouched dart · `core-slight-scurry` knuckle-run | kobolds, goblin volleyers (`the dart`), wisp-handlers, boggart | Quick and low: half the human frame times; the scurry is a 4-beat gait with the hands down — never lerp it to an upright human walk (snap instead) |
| **Bestial** (digitigrade) | `core-bestial-lunge` | gnoll (`lunge`), beastman (`slash`), troglodyte (`stench` = lunge held), wolf-men | Hock bends backward: the lunge is a spring from the hind foot; weight travels forward along the spine — lerp rest→lunge with an ease-in (coil) then a hard ease-out (release); recovery returns through the Human walk core at 0.8 scale on the spine |
| **Quad** (four-legged predator) | `core-quad-crouch` · `core-quad-pounce` | wolf, beast, mount-beast when riderless, kelpie out of water, the Pyrelisk's rush | Spine is the engine: crouch compresses it, pounce extends it; the pounce core is CENTER-pivoted — place its centre on the parabola from the launch point to the bite point (`beastfx` already has the ballistic lerp for THE TOSS; reuse `G = 9.2`) |
| **Serpent** (limbless) | `core-serpent-coil` · `core-serpent-strike` | maulwyrm (a wyrm), vine (`lash`), hoar-leviathan on the ground, jelly tentacles abstractly | No legs to plant: the ANCHOR is the rear third (keep the tail root fixed, lerp the head along a shallow S); the strike length is 4 men — scale the strike core by the creature's reach, not its height |
| **Winged** | `core-winged-dive` | sky (skyreaver), mount-winged riderless, the Grave-Regal's descent (`the stone` = `dive` in beastfx) | Dive is a straight line steeper than 45°; wings fold as speed rises — lerp from the creature's identity sprite high above to the dive core at the target, then snap to rest on the ground |
| **Amorphous** | `core-blob-surge` | jelly, the engulf volley (`the splash`), oozes later | No skeleton: the "animation" is a stretch — scale X by 1.6 and Y by 0.6 at mid-surge; the surge core IS the mid-pose, lerp the identity sprite's bbox into it and out |
| **Colossal biped** | `core-colossus-lean` | uncolossus on the gate (`beastsiege` aim 'gate'), graveregal hurling, construct siege | Slow: 2× human frame times; the lean is the gate-push pose of V1210_BEAST_SIEGE — show it whenever `fate.gate` is set, with the body's own identity sprite cross-faded at 50 % |

Troop kit (textured, tintable): `troop-foot`, `troop-bow`, `troop-horse` (seated; sits any mount-kit back at 0.74 h, V1210_RIDER_SEAT).

## 2. The clever re-use (what makes it one sprite sheet)
1. **Plan, not species.** `monsterstage.KIND_ATTACK` already names the attack per kind (`the dart`, `the hex`, contact ids gnoll/ogre/…).
   Add a `plan` field per kind (`human|brute|slight|bestial|quad|serpent|winged|blob|colossus`) and a `gesture` per attack
   (`throw|bow|sword|poleaxe|brace|stomp|slam|lunge|pounce|strike|dive|surge|lean`). That is the entire data change.
2. **Two sprites, one lerp.** For a gesture at age `t` over duration `D`: draw the rest sprite (identity model, or the plan's rest core
   when the identity has none) at weight `1-k` and the strike core at weight `k`, with `k = ease(t/D)` from the plan's biomechanics row.
   Both are the same silhouette class, so a 50 % cross-fade reads as motion at field scale (men are 10–20 px tall).
3. **Tint + scale + one prop.** Cores are grey-beige; `glbmini` already supports a per-sprite tint — tint by species palette (the identity
   model's dominant colour, sampled once at ingest) and by house colour for troops; scale to `SPECS.height` of the species, not the core.
   Props (weapon shapes) are baked into the cores that need them; the roster's kit-swaps are a later prop layer.
4. **Mirror for free.** Every core is drawn facing +x; the renderer already flips `u.dir`. A walk cycle is walk ↔ mirrored walk.
5. **Fall is universal.** `core-human-fall` is CENTER-pivoted and serves THE TOSS (`beastfx.paintTossed` can draw it instead of the glyph
   when `prefersModel`), the spearwall's casualties, and every biped's death tumble; quads use the pounce core upside-down.
6. **New creature = one identity model + one manifest row + one `plan` word.** No new cores unless a new PLAN appears (an eighth plan — e.g.
   many-legged — costs two cores).

## 3. Wiring plan for Opus (all additive; estimated 400–600 lines)
- `live/src/gesturecore.js` (new): `planOf(kind)`, `gestureOf(kind, attackName)`, `coreFor(plan, gesture)` → manifest id, `ease(plan, k)`,
  `pose(u, now)` → `{ restId, strikeId, k, pivot, scale, tint, flip }`. Self-check: every manifest creature maps to a plan; every
  `KIND_ATTACK` entry maps to a gesture that has a core; every core is in the manifest; Human walk mirrored = a cycle.
- `monsterstage.js`: `plan` and `gesture` fields on KIND_ATTACK / the cast; `cast(u)` returns `plan`.
- `battlefield.js`: where a unit starts a volley or `BFX.noteContact` fires, stamp `u._gesture = { name, born }` (1 line each).
- `game.js` field painter: where a creature sprite is drawn via `monstermodels`, if `u._gesture` is live call `GESTURE.pose(u, now)` and draw
  the two sprites with the weights (glbmini draws a GLB to a sprite once and caches — the cores are 23 more cache entries, nothing per frame).
  Walking units with `prefersModel` alternate walk/mirrored-walk at 0.6 s when `u.moving`.
- `beastfx.paintTossed`: `core-human-fall` for airborne men when `prefersModel` (keep the glyph fallback).
- `beastsiege`: when `fate.gate`, the Un-Colossus draws `core-colossus-lean` cross-faded 50 %.
- Harness `tools/v1211_gesture_harness.mjs`: every kind has a plan; every attack a core; a gnoll contact produces a lunge pose with k rising
  then falling over 0.6 s; a wolf pounce's centre follows the parabola; the serpent strike keeps its tail root fixed; men-only field with
  `prefersModel` off draws exactly as 12.10 (byte-identical call counts).
- Scale check: `python -m polyasset models scale --path .` must stay at 0 flagged (cores are 1.1–4.5 men, all within the doctrine bands).

## 4. Significance
This is the last structural asset gap on the total-war field. With it, the 2D glyph battle becomes a posed 3D-sprite battle without a rigging
pipeline, a skeleton format, or per-species animation: the game's 60-odd creatures and every profession move with 20 shared poses, and the
Edge Beasts' siege acts (lean, dive, strike, surge) have bodies that match the numbers `beastdamage` already computes. Later Fable budgets add
cores (a Human `pike-thrust`, a Quad `trot`, a Winged `glide`), never species animations.

## 5. Known: the scale checker flags cores (expected)
`python -m polyasset models scale` reads a `core-*` row as a creature and applies the nest band (0.4-2 fortress walls, doctrine 1.7 men): it flags `core-colossus-lean` (4.5) and `core-serpent-strike` (4.0) and a few others. A core is a POSE of a PLAN, drawn at the SPECIES height (section 2.3), so its own manifest height is nominal. Opus: add a `pose` class to `live/src/scaledoctrine.js` (ids starting `core-` exempt from the creature bands, checked instead against their plan: human 1.6-2.2, brute 2.4-3.2, slight 1.0-1.3, bestial 1.8-2.2, quad 1.4-2.4, serpent 2.0-4.5 by reach, winged 2.0-2.6, blob 1.6-2.4, colossus 4.0-5.0) and `civil-*` as a `building` class (2-8 men). Until then the flags are informational; 12.07-12.10 batteries do not read scale.json.
