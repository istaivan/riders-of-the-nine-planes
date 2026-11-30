# WONDER BREADCRUMB — v12.39 "THE COMPOSITE ALONG THE RIDGE, EVERY MOUNT IN ITS POSTURES, CHASMS IN THE SECTIONS, OATHS THAT BREAK" (Muse Code / Wonder, 2026-11-17)

*battery 224 ok / 0 not (`_out/battery-v1239/SUMMARY`); ship receipt `_out/release-v12_39.sha256`.* Nothing uploaded; Douglas uploads. Next: `docs/WONDER_1239_MIDPOINT.md` (updated at this seal).

Douglas: "continue entirely to the next version with a full budget interaction". Four builds, each measured first, each behind its knob.

## 1. THE COMPOSITE ALONG THE RIDGE (V1239_RIDGE_COMPOSITE) — owed since 12.20
`compose()` never saw the ground: straight template rows, hull-fitted. NOW `crestOf(ground, X, wallZ)` reads the crest (highest ground in
the fort's depth band per column, smoothed; flat ground answers none and compose is 12.38's exactly). With a crest, every module turns by
the crest's tangent at its own centre and rides the crest's height there; towers and the gate take the same turn; the record says which
modules turned and carries the ridge line. MEASURED (gates 1-2): crest within 1.1 of the true ridge on a known hill; the 32-element capital
strung along it with 10 modules turned (up to 0.26 rad), circuit whole, audit clean. Wired where real sieges compose (siege + the
train-reading footprint). Knob `fortcomposite.setRidgeCompose(false)`. NOT LOOKED AT in the page (no tour this seal).

## 2. EVERY MOUNT IN ITS POSTURES (V1239_POSE_MOUNTS) — V1238_SOON_POSE_MOUNTS done
12.38 posed the staged bodies; the 96 mounts ride `fieldmounts.paintMan`, whose wings and tails posed while the BODY stood still through a
strike. NOW `mountDeform` gives the body gesturecore's encoded DEFORM by its family plan (winged dive, serpent strike, quad pounce) on the
wing's own beat (the press's clashTimer, a loose, the stoop aloft), paintMan draws the high-detail body under it, and the rider stays seated
through it (feet on the deform's lift, 0.7 of its lean). paintCore learned sx/sy/dy for every caller. MEASURED (gates 3-4): horse pounces
rot 0.15 at k 0.82, winged dives, drake strikes as a serpent; at rest and knob-off, no deform. Knob `fieldmounts.setMountPose(false)`.
NOT LOOKED AT in the page: whether 0.15-0.24 rad reads as a blow or a wobble at field scale is Douglas's on itch; the DEFORM table is the dial.

## 3. CHASMS IN THE PLANE SECTIONS (V1239_ROGUELIKE_CHASM, V1239_CHASM_EDGE) — Douglas's "either with roguelike sections OR overland"
Cavern/void/node/kiln/umbra sections may be cleft (seeded, ~65%): a two-tile drop walks edge to edge with a jitter, one span across it. The
tiles stay the binary the whole game reads (drop = wall, span = floor); `world.chasmMask`/`bridgeMask` say which is which, carved BEFORE
`uploadGround` so pathing and the survey read the truth. Drawn ▼ over the dark cleft, ═ planks on the span. MEASURED (gates 5-7): 114 drop
tiles, a 6-tile span; flood fill bank-to-bank only through the span (2,526 reached; span blocked, far bank unreachable at 1,174).
The first carve stopped 2 tiles short and could be walked round - the flood caught it (V1239_CHASM_EDGE). Knob `chasm.setRoguelikeChasms(false)`.
OWED: falling in (today the drop stops you like rock), flying over it in a section, a still of the span. NOT LOOKED AT.

## 4. OATHS THAT BREAK (V1239_OATH_AFTER_ROUT) — owed since 12.36
Deterministic, the house's thresholds not dice: lose half your field (FELT's rivals line) and every oath sworn to you WAVERS (favour -1,
remembered and saved as `pact` is saved); win a field and it steadies; bleed half again while wavering and it BREAKS (`swornTo` cleared,
favour -2, chronicle stamped). One line in THE COST OF THE FIELD says each. `pursuit.oathAfter` is the one function; `setOath(false)` holds
every oath whatever befalls. MEASURED (gate 8): the full sequence `[null at 0.4, wavers at 0.6, steadied by a win, wavers, broken]`, favour
3 -> -1, the save carrying the waver. The autoresolve twin's plan path still has no pursuit/oath (carried).

## Owed, carried
Douglas proves 12.39 on itch: a composite capital on a ridge; his wing striking on its mount's body; a cleft section and its span; a sworn
house through two routs. Then: look again with framing cameras (sky castle, ridge, postures - the tour); T3, T4, L1; textured shelf heads;
disorderUntil; the hover at high DPR; V1227_SOON_FLYING_DRAGONS (research first); falling into / flying over a section chasm.

Gates: `tools/v1239_harness.mjs` OK 8; selfcheck 235 modules 0 failing (in the battery); battery 224 ok / 0 not.
