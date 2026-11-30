# CLAUDE 12.34 MIDPOINT — the bookmark (opened 2026-11-16 at the 12.33 seal, Claude Opus 5.5)

Read: this, `docs/CLAUDE_BREADCRUMB_v12_33.md`, `docs/CLAUDE_SURGE_PLAN_1232.md` (seal order, traps).

## Next
- [ ] Texture the shelf's heads (bodykit draws heads untextured; Riders' 12.32 builders scalloped them) so shelf and old match exactly.
- [ ] Retire truebodies' own SHAPES once the shelf has ridden a version (keep them behind the knob; additive).
- [ ] A procedural humanoid on the shelf; squirrel, moth, raven recipes (gap table).
- [ ] Douglas: should works survive a stone (12.32 probe_works.mjs)? The glyph/canvas height projection (12.29) and `disorderUntil` (12.30) measurements.

## Where I am
- 2026-11-16 (Opus 5.5): 12.33 sealed; nothing of 12.34 started.

## Douglas asked, mid-12.33 (2026-11-16) - FIRST in 12.34

- [ ] **ROTATION.** "he saw his cavalier riding the dusk-bat but it didnt really rotate its angle when rotating the playfield"; "it should also intelligently rotate the procedural wings attached to the body". MEASURED so far (`_out/claude-v1233/rotate_tour.js`, stills `_out/claude-v1233/rot/`): the drag-rotate changes `cam.heading` (`battlefield.camDrag`), `fieldmounts.paintMan` reads it, and the 3D bodies DO change with it (at 135 degrees the bats show their spread wings face-on) - but 0, 45 and 90 degrees looked alike at the field's distance. Next: the painter at all eight headings on the overlay (paintMan; the Dusk-Bat and the Pegasus), then find what keeps the near headings alike (the sprite cache's heading bucket is pi/12; the unit's own facing `u.dir`). FOUND: `skyanim.paintWings` (the 2D wings behind a 2D sprite) reads NO camera heading at all - it cannot turn with the view. Fix: foreshorten and swap the near and far wing by the view angle, or draw every flyer's wings in 3D.
- [ ] **TAILS.** "add prehensile procedural Tails to the flying creatures and any other monster that would have a Tail Attack, and then some AI governing that and the same toss mechanisms ... where their species directly is supposed to have it based on our Lore"; "if you suspect that our lore is incomplete and a strong presumption is the internet would confirm that, go confirm it". Our lore names no tail attack (one mount blurb's joke). CONFIRMED by the SRD (3.5 via cayzle.com and d20srd.org's manticore; 5e via 5thsrd.org): the MANTICORE looses a volley of six tail spikes (ranged; in 5e, 24 spikes that regrow); SALAMANDERS and SAHUAGIN tail-slap (a salamander's slap starts a grapple). NOT YET CONFIRMED (the search did not reach them): the dragons' tail slap and tail sweep, the wyvern's sting - fetch those SRD entries (memory: d20srd.org 403s; 35srd.com works). Then:
  1. a prehensile tail RIG on the shelf (bodykit: a segmented tail with curl / lash / sweep poses per frame, like the wing rig);
  2. the drake, salamander and manticore mounts and the confirmed monsters wearing it (the drake recipe's tail first);
  3. a tail-attack AI: a sweep at foes to the flank or rear within reach every N seconds; the manticore's spike volley as a ranged loose;
  4. its blows tossing men through beastfx's toss (clumps in a levy mass) - each gated and measured, as 12.29-12.32 did.
- [ ] **THE MANTICORE'S TAIL SPIKES** (Douglas: "build out that capability and those spikes are like spanish jinete javelins in medieval total war 1"; "in keeping with that one AD&D statement that manticores fire spikes"). The mount is the Letter-of-Marque Manticore (`marque`: "Licensed piracy, on four legs, with a tail that is also licensed"; class drake). A marque wing looses its tail spikes as a SHORT-RANGE JAVELIN VOLLEY (the field's existing `kind: 'javelin'` shot - arc, the javelin's shorter reach in shotRange - so the bow and javelin rules stay one rule): six spikes a volley, from a quiver of 24 that regrows slowly (the AD&D and 5e manticore), loosed like MTW's jinetes - on the move and at the halt, skirmishing, never in melee. The spikes drawn as small dark darts from the tail tip (the tail rig above). Gate: a marque wing against foot looses volleys, its quiver falls and regrows, its kills land at javelin range; no other mount gains it.

## TICKS AT THE 12.34 SEAL (Claude Opus 5.5, 2026-11-16)
- [x] The manticore's tail spikes, as jinete javelins (V1234_TAIL_SPIKES, V1234_SPIKE_SKIRMISH; measured).
- [ ] Rotation (2D wings), tails (rig, AI, toss), the rest - carried to `docs/CLAUDE_1235_MIDPOINT.md` (Douglas: "judiciously pick what goes in 12.34").
