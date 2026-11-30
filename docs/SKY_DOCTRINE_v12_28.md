# THE SKY DOCTRINE — every flying and hovering mount, from its own words (12.28, Claude Opus 5.5, 2026-11-15)

Douglas, 2026-11-15: "come up therefore with logical extrapolations for all the flying mounts in the game based on our own lore, what they
should do how it should look visually even if part of it has to roadmap for Later, get it accurate"; and before it, "the appropriate
'talon grab' stuff for hurling troops", the flying-mount attacks as players describe them, "where those discussions dont violate license".

**Method.** Every row starts from the mount's OWN entry in `live/src/data.js` (blurb, stamps, numbers), extracted by
`_out/claude-v1228/flyers_lore.mjs` (`_out/claude-v1228/logs/flyers_lore.txt`). A behaviour is written only where the words carry it;
where they are silent, the mount keeps what it has. Genre background (public descriptions only, no names, numbers or pictures copied):
a great creature picks a man out of a formation; a beast's signature melee is a trample; flyers rule ground troops and are badly exposed
to massed missiles and fire; flying was new enough in that genre to carry a fly/walk toggle. Sources: PC Gamer's 2016 preview of a
fantasy strategy title (a giant picking up halberdiers; flying a first for its series), a public unit list for a fantasy RTS (flyers
strong against all ground troops, very vulnerable to ranged and fire). Our names, our mechanics, our pictures.

**Status words.** BUILT 12.28 = in the game, gated (`tools/v1228_harness.mjs`). BUILT 12.27 = in since 12.27 (skyfight.js). ROADMAP =
written here and in ROADMAP.md `V1228_SOON_*`, not built.

## What every flyer already does (BUILT 12.27, `live/src/skyfight.js`)
Flies over the press on the move (no melee catch), tears a wall work down (talons and lances alike, by `tear`), is countered by the wall
ballista's anti-flyer value, massed bows and braced points; a breather strafes a line and tires (3 s of breath, 9 s to draw it again).

## THE TALON GRAB (BUILT 12.28, V1228_TALON_GRAB + _GRAB_REACH + _GRAB_SHARE)
A talon flyer against a company on the ground (within 3.4: measured melee contact is 3.17-3.22 centre to centre) seizes `per` men per
talon a grab, as a share of the company's first strength (1 % a man: a roc takes 3 %), every `every` seconds, times the wing's strength.
The seized die by the field's own `killMarks` (the number is honest) and fly THE TOSS's own arc (the field draws them, shadow shrinking
with height, the fall frames where they land). The company that watched loses nerve (0.04; the colour x2; unseen x1.5) and flinches.
A square or pike form DENIES the grab, and the flyers that stooped on it are bloodied (4 % of the wing). `setGrab(false)` is 12.27.
Measured (`_out/claude-v1228/logs/probe_grab3.txt`, a wing of 120 against two companies of 300 foot, flat ground):

| mount | seized | grabs | the line broke at | without the grab |
|---|---|---|---|---|
| Tempest Roc | 42 | 5 | 26 s | 45 s |
| Crag Griffon | 33 | 6 | 29 s | 45 s |
| Sable Hippogriff Sergeant | 33 | 6 | 25 s | 46 s |
| Null Roc | 42 | 5 | 25 s | 45 s |
| Umbral Peryton | 24 | 8 | 29 s | 46 s |
| Cavern Dusk-Bat, Cloud Pegasus | 0 | 0 | 46 s | 46 s (unchanged, by their words) |
| Tempest Roc against a square of pikes | 13 (from the other company) | 2 + 6 denied | 43 s | wing lost 63 (18 against plain foot) |

The grab breaks a line mostly through nerve, not numbers: 42 seized of 135 lost, and the company that watches its men carried off flinches.

## THE SEVENTEEN, ONE BY ONE

| mount | its own words | does (12.28) | should look (ROADMAP unless said) |
|---|---|---|---|
| **Cloud Pegasus** (`pegasus`) | "Winged steed. Builds blazing momentum fast." | the lance from above; no talons (a horse with wings: hooves) | feathered wings in sky-white; a trail that brightens as its momentum builds |
| **Umbral Peryton** (`peryton`) | "A stag-winged shadow-beast. Fast and fierce." | talon and beak; **GORE** grab, 1 man every 3.5 s (the fastest) | antlers on a winged stag, in umbral violet (#b39ddb); the gored man hooked straight up off the antlers |
| **Dread Hippogriff** (`dread`) | "Talon and hoof. The prized war-mount of cavaliers." | **HURL** grab, 1 man every 4.5 s | the forefeet seize, the hind hooves kick him clear: a two-beat snatch-and-kick |
| **Cavern Dusk-Bat** (`giantbat`) | "Paper-boned and impossible to catch. Highest ceiling in the stable." | talon and beak, but **no grab**: paper-boned, it lifts no one | membrane wings, the highest flyer (altitude 3.1), an erratic fluttering line. ROADMAP: "impossible to catch" as a real evasion against massed bows |
| **Crag Griffon** (`griffon`) | "Stoops from height. Momentum keeps climbing while it dives." | **DROP** grab, 2 men every 4.5 s: taken at the stoop's bottom, let fall from the top of the climb | the stoop as a steep dive line, the climb with men hanging from the talons, the drop (THE TOSS's arc from 10 man-lengths up) |
| **Tidal Hippocampus** (`hippocampus`) | "Swims through solid air. Slow to start, unstoppable once it runs." | hovers low (1.4), the lance from above | a sea-horse body rippling through the air, water-pale ripples (#bfe9ff) where it swims. ROADMAP: "unstoppable once it runs" as an overrun at full pace |
| **Tempest Roc** (`roc`) | "Wings that make their own weather. The sky gets out of the way." | **HURL** grab, 3 men every 5.5 s, flung 4 + 8 x its weight man-lengths | wind lines and a gust about it. ROADMAP: the downdraft as its own blow (men knocked flat under its wingbeat) |
| **Cinder Djinn** (`djinn`) | "Not ridden so much as negotiated with. Strongest spellwork in the Planes." | levitates; breathes and strafes (12.27) | smoke and ember (#ff7a2a), no wings. ROADMAP: "negotiated with" as a rare refused order, said in the log |
| **Sable Hippogriff Sergeant** (`sable`) | "Holds rank over the rider, technically, and has read the regulation." | **COLOUR** grab, 2 men every 4.5 s: it takes the man with the colour (a double blow to nerve) | ROADMAP: the company's standard drawn missing after it is taken |
| **Griffon Of The Tourney** (`tourney`) | "Retired champion. Still expects a herald, and waits for one." | **DROP** grab, as a griffon | ROADMAP: a herald's line in the log before its first stoop; its tourney caparison |
| **Bonded Roc** (`bondedroc`) | "Held in escrow against a debt nine centuries old. Flies anyway." | **HURL** grab, as a roc | ROADMAP: an escrow seal on its harness |
| **Aurel's Own** (`aurelsown`) | "The elder moon keeps one horse. It is out on loan, and the moon is patient." | the lance from above (a horse with wings) | moon-silver (its portrait is the aether pegasus) |
| **Shallows Cob** (`shallowscob`) | "Walks on water in the literal, unimpressive, entirely practical sense." | does not fly (hover 0.4): crosses water and moats as ground | drawn at the water's surface with ripple rings; never in the air |
| **Between-Beast** (`betweenbeast`) | "Occupies the space between two places. Both places dispute this." | hovers (void), the lance from above | ROADMAP: drawn twice, ghosted, at two places; a short blink between them |
| **Null Roc** (`nullroc`) | "Wings that displace nothing, because there is nothing to displace." | **SILENT** grab, 3 men every 5.5 s: no wind before it, the company does not see it come (a longer flinch, x1.5 nerve) | no wind lines and no dust under it (its wings move no air) |
| **Standing Wave** (`chordling_m`) | "Not travelling so much as already everywhere along its own length." | hovers (void), the lance from above | ROADMAP: a long standing ribbon; a blow along its whole length (every company on the line) |
| **The Last Cavalier's Mount** (`lastcavalier`) | "Still saddled. Still waiting at the rail. Nobody has told it." | the lance from above, the heaviest in the stable (weight 1.6) | the aether pegasus, saddled and riderless at the rail until ridden |

## THE PICTURE: a flyer drawn in the air - MEASURED in the real renderer (12.28, `_out/claude-v1228/sky_tour.js`, runs sky..sky10)
Douglas, 2026-11-15, looking at the stills: "none of your still harness shots ... yet shows flying things flapping wings or attacking stuff".
- **WORKS (12.27's lift, now seen):** the rider's wing on a Tempest Roc, through the game's own `openGreatField -> mountOwnWing`, is drawn IN
  THE AIR over its shadow (run 9: `_skyDrawn` 285, the wing `lifted`, `_mounts3d` 275; `_out/claude-v1228/sky9/03-*.png`, crop `crop_riders.png`).
- **Why 12.27's still 09 and runs 1-8 showed nothing (all the TOUR's, none the game's):** (1) a PAUSED field paints a frozen picture - the
  camera read back exactly as written while the view never moved; run the tour with `paused=false, auto=false` (the clock stops, the view
  lives); (2) a wing of 24 men at company scale is 0 marks; (3) the wing parked in the field's sinkhole (the locale) was culled. No paint
  error (157-167 calls a frame, none threw); the monster stage swallows no mounted wing (probe_stage.mjs).
- **OWED (ROADMAP V1228_SOON_SKY_PICTURE):** (a) the winged kit body (`mount-winged.glb`) reads at battle distance as a horse - no wing is
  readable; (b) no wing beat on the 3D body (the sprite sheets have one: spriteranks drawWings, flap from the stride); (c) the field's
  glyph layer still draws the company's orange glyph-men ON the turf under a wing that is in the air; (d) no attack pose on the flyer
  itself (the grab's men fly THE TOSS's arc and the breath has its marks; the stoop and the seize are not drawn). (e) A close still at
  zoom 3.2 put the camera inside the near plane - the next tour frames from 6-8 units off at zoom 2.

## ROADMAP (written to ROADMAP.md as V1228_SOON_*)
- V1228_SOON_SKY_PICTURE - the flyer in the air on screen (above), then the per-mount looks in the table (wings by kind - feathered,
  membrane, levitate; wind for the Tempest Roc, none for the Null Roc; the gore, the drop, the colour carried off).
- V1228_SOON_SKY_WORDS - the behaviours the words carry and 12.28 did not build: the Dusk-Bat's evasion, the Hippocampus's overrun, the
  Roc's downdraft, the Djinn's refusals, the Between-Beast's blink, the Standing Wave's line, the Tourney griffon's herald.
- V1228_SOON_FLYING_BEASTS_MASS (Douglas, 2026-11-15): "after you totally solve individual flying cavalier mounts ... look at any edge
  beasts that fly or medium-big flying monsters that could toss 'bunches of people' and not just one person, like what does that do when
  it smacks a peasant mass of notionally thousands". A flying Edge Beast or great flyer seizing or scattering a CLUMP of men; against a
  levy MASS (V1212's MASS scheme: a mark there is a crowd, not a man) - how many die, how many scatter, how the crowd's nerve goes, and
  how THE TOSS draws a clump (its cap is 14 airborne men a beast).
- V1227_SOON_FLYING_DRAGONS (Douglas): flying dragons later, after proper research.

## WHAT 12.28 DREW (V1228_SKY_ANIM, `live/src/skyanim.js`)
Every airborne mark is drawn with its wings behind its body: the beat, the glide, the bank and the stoop, the shape and colours read off the card (the table SKELETONS in skyanim.js carries what each card showed), rooted by a shoulder connector at the withers measured from Aura's bodies (`measure_bodies.py`: mount kit back 0.73; mount-winged 0.67, modelled wingless). The five hoverers carry IMAGINED appendages sized from the aggregate of the twelve (mean span 1.39): the Hippocampus's fins, the Djinn's smoke, the Between-Beast's doubled ghost wings, the Standing Wave's ribbon, the Shallows Cob's spray - all marked guesses. Seen: `_out/claude-v1228/sky12/crop.png`.

## CORRECTIONS AND WHAT 12.29 BUILT (Claude Opus 5.5, 2026-11-16)
- "The company that watched ... flinches" (THE TALON GRAB above) was written but not true in 12.28: nothing in the game read `_flinchUntil`. Since 12.29 a sky flinch is the field's own slow (half pace) - `skywords.flinch`.
- "`mount-winged.glb` reads ... as a horse - no wing is readable" stands for 12.28's picture, but the cause was not "no wings": the body was drawn END-ON under its rider (V1229_MOUNT_FACING) and its wings are mantled. 12.29 turns it and beats its own wings (V1229_WING_RIG).
- The ROADMAP column's V1228_SOON_SKY_WORDS is BUILT (`live/src/skywords.js`, gated in `tools/v1229_harness.mjs`, measured in `_out/claude-v1229/logs/probe_words2.txt`): the Dusk-Bat's evasion, the Tempest Roc's downdraft (not the Null Roc's, not the Bonded Roc's), the Hippocampus's overrun, the Djinn's considering, the Between-Beast's blink, the Standing Wave's line, the Tourney griffon's herald.
- V1228_SOON_FLYING_BEASTS_MASS, first cut (V1229_SKY_MASS): in a levy MASS the talons take clumps, each a figure's worth of the crowd.

## WHAT 12.30 BUILT (Claude Opus 5.5, 2026-11-16)
- THE TERROR (Douglas: "A terror weapon", "All three, by nerve"): a levy mass seized from answers by its nerve - steady goes to ground (prey to the next stoop, half blows), shaken scatters (its ranks open), breaking spreads panic to its neighbours (`skyterror.js`; measured in `_out/claude-v1230/logs/probe_terror.txt`).
- THE DJINN'S CONSIDERING is one function for both sides (`V1230_DJINN_BOTH`).
- The winged mounts fly on bodies of their own (`truebodies.js`); a hovered company shows ALOFT among its states (`unithover.js`).
