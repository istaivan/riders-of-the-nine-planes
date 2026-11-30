# CLAUDE BREADCRUMB — v12.35 "THE TAILS LASH AND THE WINGS TURN" (sealed by Claude Opus 5.5, 2026-11-17)

*battery 220 ok / 0 not (`_out/battery-v1235/SUMMARY`); ship receipt `_out/release-v12_35.sha256`.* Read `docs/CLAUDE_1236_MIDPOINT.md`. Nothing uploaded; Douglas uploads.

A relay built this version: Claude Opus 5.5 wrote the handoff (`docs/CLAUDE_1235_HANDOFF.md`, 2026-11-16, nothing applied);
Antigravity (Claude Opus 5.5 High, 2026-11-17 00:58-01:07) applied the facing, the 2D wings and the thrower's glyph; Grok 4.7 Build
(02:48-03:37) applied the tail rig, the tail strike and the manticore's face, stamped 12.35 and ran the battery; Claude Opus 5.5
(from 08:00) measured the tail strike's balance, wrote these records and shipped.

Douglas, mid-12.33 (2026-11-16): "he saw his cavalier riding the dusk-bat but it didnt really rotate its angle when rotating the
playfield"; "it should also intelligently rotate the procedural wings attached to the body"; "add prehensile procedural Tails to the
flying creatures and any other monster that would have a Tail Attack, and then some AI governing that and the same toss mechanisms".
His answers, 2026-11-17 01:00: (1) the rotation was seen in the itch BROWSER build; (2) drakes slap, wyrms slap AND sweep; (3) the
manticore gets the AD&D man's face. (4), the tail strike's balance, was left open: "measure and report" - below.

## What 12.35 is
1. **V1235_BODY_FACING** (`fieldmounts.js`, knob `setBodyFacing(false)` = 12.34): the 3D body and its rider face where the UNIT
   faces (`u.heading`: wheeling, charging on a diagonal, running), not only the sign of `u.dir`. Gates 1-4 of `tools/v1235_harness.mjs`:
   at deploy the two agree; a wing wheeled 90 deg is drawn turned 90; a running wing is drawn turned about 180; after 30 s of a real
   fight all 5 bodies are within 0.0 deg of their units' facing.
2. **V1235_WINGS_VIEW** (`skyanim.js` + the `paintWings` call in `game.js`, knob in skyanim = 12.34): the 2D wings (the fallback when
   no 3D body is loaded) foreshorten by the camera's view angle - side-on the span drawn is at most 0.3 of the span seen from behind;
   from behind, or with no view handed in, it is exactly 12.34's (skyanim selfCheck).
3. **V1235_TAIL_RIG** (polyasset bodykit **1.41.0**, vendored `live/polyasset/forms/bodykit.js` and canonical
   `D:\DPS Polyasset UE5 Tool\polyasset\js\bodykit.js`): a segmented prehensile tail (`buildTail`, `poseTail`, `tipOf`, `TAIL_POSES`:
   rest, curl, lashL/R, sweep, snap); the shelf drake's static tube replaced by a spade tail; Aura's `mount-drake` GLB wears one kit
   tail laid on at load (`monstermodels.attachKitTail`). **V1235_TAIL_POSE**: the field's drawn tail follows the strike
   (`fieldmounts` -> `paintCore` -> the sprite cache key carries the tail pose).
4. **V1235_MAN_FACE** + **V1235_MANTICORE_JSON** + **V1235_WING_CLEAR**: a new human head on the shelf (`HEADS.human`), the manticore
   recipe (greatcat body, a man's face, membrane wings raised to clear the belly, a spiked tail with six tip spikes), registered as
   `mount-marque` from the shelf so the field's Letter-of-Marque Manticore is drawn as its own body, not the drake kit.
5. **V1235_TAIL_STRIKE** (new `live/src/tailstrike.js`, knob `setTailStrike(false)` = 12.34) + **V1235_TAIL_RELOAD**: the four drakes
   and the Magma Salamander SLAP (SRD 3.5: a true dragon from Large, the salamander); the three wyrms (Gargantuan by the lore stature
   rule) SLAP and SWEEP the half circle behind. The bite is one rule with the melee: a second of the wing's own melee exchange
   (battlefield hands its own rate, every factor in) times 0.5 (slap: the SRD's secondary attack, -5) or 0.8 (sweep, split by men).
   The killed men are thrown through the Roc grab's one record (`bf.tossed`, clumps in a levy mass). The marque has no slap (its
   tail attack is its spikes). A sweep holds the slap's reload too.
6. **V1235_THROWER_GLYPH** (`battlefield.js`): a marque wing holding spikes shows a thrower's glyph, not the bow (12.34's known cost).

## MEASURED at the seal: the tail strike's balance (Douglas's question 4)
`_out/claude-v1235/measure_tail_balance.mjs` (log `_out/claude-v1235/tail_balance.log`): 12.34's harness fight (6 foot + 2 horse
against 8 foot), the horse wing on each mount, seeds 101 / 9001 / 350311, knob on and off. The field is deterministic per seed here
(the courser's on/off pairs are identical to the man).
- **Drake (Scoria War-Drake):** 6-7 slaps a battle, 18-22 men killed by the tail = **1.0-1.2% of the foes it kills**; total foes
  killed on vs off differs by 0-1 man; the battle resolves 0.4-0.6 s sooner (33.2 s vs 33.7 s on average).
- **Wyrm (Writ Wyrm):** the same 6-7 slaps and 18-22 men; **the sweep never fired** in this frontal fight (0 sweeps on all three
  seeds) - no foe came within its reach in the half circle behind while it was off its reload. The sweep is proved only by the
  module's self-check (a foe set behind it). It will show when a wyrm is flanked or surrounded; that fight is not yet measured.
- **Courser (no tail):** 0 strikes; its knob pairs are identical.
So at slap 0.5 / sweep 0.8 the tail is a flourish, not a weapon: about one man in a hundred of a drake's kills, and the throws are
seen. Raising the share is Douglas's call; the knob and the two shares are in `TAIL` in `tailstrike.js`.

## Known costs and what is owed
- The spikes still leave from the wing's marks, not the drawn tail tip (`KIT.tipOf` exists; nothing on the field calls it).
- Only the mounts wear the tail; the SRD's other tail-slappers fielded as monsters (Douglas: "any other monster that would have a
  Tail Attack") do not yet. The wyvern's sting stays on the shelf (we field no wyvern).
- The 3D bodies at all eight camera headings were NOT looked at this version (the handoff's §1.3 stills); the facing is proved by
  the numeric gates only. Douglas proves it on itch.
- Carried: textured shelf heads; works vs a stone; the glyph/canvas height projection; `disorderUntil`.

Gates: `tools/v1235_harness.mjs` OK 9 (31/220); v1234 OK 4; v1233 OK 4 (pins bodykit 1.41.0); 232 self-checks 0 failing (52/220);
`python tools/valve_check.py` OK (tree half).


## CORRECTION (12.36, 2026-11-17, Claude Opus 5.5)
The balance above said the tail kills "1.0-1.2% of the foes it kills". That was its share of the whole ARMY's kills. Of the drake WING's own kills the slap is 6.5% (wyrm 5.9%), measured in 12.36 (`_out/claude-v1236/measure_tail_v1236.mjs`) - already inside the 5-8% band Douglas chose. See `docs/CLAUDE_BREADCRUMB_v12_36.md` section 2.
