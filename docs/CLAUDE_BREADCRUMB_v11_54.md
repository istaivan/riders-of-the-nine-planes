# CLAUDE BREADCRUMB — v11.54: The Men Wear Their House

**Date:** 2026-10-21 · **Agent:** Claude (Fable 5.1, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_53.md`

## The brief

Douglas's notes this session: the troop types "all look like infantry to me"; the 2D panes want class portraiture "like the class icons of the characters in the status screen of 8-bit Famicom like Final Fantasy 1J thru 3J"; surcoats should carry arms "the way Longshanks famously had his red coat with his three lions", and "ripple or stretch the way fabric really does"; the non-rider spellcasting has no sound and one look; and a gratis pass of "deep systems analysis and asset fixes that correct deficiencies … particularly where Fable can help".

## The men wear their house (`_out/graft_spriteranks_v1154.py`, `_out/graft_game_units_v1154.py`)

Measured before: the tabard took the two tinctures and nothing else; `livery.charge` was a slot nothing filled; the shield was the field tincture with a stripe; the sprite pass already knew each unit's arms (for its tinctures) and threw the coat away.

- **The coat reaches the men.** `specOf` takes `opts.arms`; the atlas key carries the blazon, so each house's men are painted once a run (`sheetForUnit` passes `unitArms`).
- **The tabard is cloth.** The coat is rendered once per spec (`heraldry.drawArmsRect`) onto a small cloth canvas and drawn in six vertical strips, each displaced by a travelling ripple whose amplitude is the plane's wind (`WIND_OF`: the Rime 1.0, the Nodes 0.9, the Salt 0.7, the Ember 0.6, the Steppe 0.35, the Caverns 0), stretched with the stride, and folded (the far third narrowed and shadowed) at the three-quarter facings; baked per frame into the atlas, so it costs nothing at draw.
- **The shield bears the arms** (`drawArms` on the heater, `drawArmsRect` on the pavise); the saddle-cloth bears them.
- **Silhouettes that survive the scale:** the pike stands upright at rest (a block of pikes is a hedgehog of verticals), the bow is a taller arc, the magi wear a robe to the ground and a glow; the archetype's glyph stands at the head of every company's staff, and the flag cloth takes a travelling light and shadow in the plane's wind.
- **Engines as machines** (`paintEngines`): the ram a roofed frame on wheels with its beam and iron head, the tower a tall hide-covered frame with its bridge down when docked and flames when burnt, the ladders leaning, the onager a frame with its arm cocked or thrown, the ballista a bow on a stand; projected and scaled like the men.
- **Spellcraft heard and seen:** a company's cast is mirrored into the rider's surge painter (a beam, rolling veils, a shockwave disc) and the arcana's synth sounds as it lands (`cast-fire`, `cast-frost`, `cast-storm`, `cast-dark`, `spell-snare`). Still open: the ten traditions reaching the field and naming the card (company wings are aggregates without a school).
- **Class icons** (`live/src/classicons.js`): 26 icons, 16 × 16, five inks (clear, dark, mid, light, accent), every figure three-quarters left with its feet on row 15 and the class told by the hands or the head: foot, pike, pavise, shock, archer, crossbow, sling, javelin, naphtha, magi, the ten traditions (Chirurgy, Hedgecraft, Plainsong, Ironwork, Beast-speech, Precedent, Lamplight, Drill, Larceny, the Vault), horse, flyers, siege, lord, the rider, levy. Minted as **one SLD sprite ledger** (`live/polyasset/classicons/classicons.sld`, 3,159 bytes, 78 tiles, 4bpp) with a PNG twin drawn from the DECODED ledger (`tools/gen_classicons.mjs`); the Company page's rows and the field's unit cards carry them (the ledger when it has loaded, the recipe when not).
- **Proof:** `tools/units_harness.mjs` (7). **Shots:** `_out/shots-v1154/00-units-siege-close.png` (the onager, the tower, the ladders, the coats, the glyphs over the standards), `01-units-company-icons.png`.

## The 20%: two fixes measured, one finding written up

- **One reading of the rider's power** (`_out/graft_player_sync_v1154.py`). 11.51 measured the board paying the player's lord ground income every tick while `ascent.power` stood still (8 → 218–242 over 200 idle ticks; a 94% unopposed press with the rider idle). The board's player lord is now synced to the roll after every background turn. **Measured after:** idle 200 ticks on three seeds, board power 8 = ladder power 8, unopposed 0%.
- **A cadet of a cadet is the younger branch** (`_out/graft_cadet_names_v1154.py`): `cadetName` counts the generation (cadet, younger, third …) instead of stacking ", the cadet branch" three deep.
- **The Great Field's shape dependence, measured and NOT changed** (`_out/probe_fieldmass_v1154.mjs`, `_out/probe_fewbig_v1154.mjs`; the tried weights withdrawn, `_out/graft_field_mass_v1154.WITHDRAWN.py`):
  - At the host level numbers tell, decisively: a 1.4× army wins 12/12 in ~38 s; 2× and 2.8× win 12/12 in 22–28 s; even armies split 4–8 with the defending square favoured.
  - At EQUAL men the shape decides everything: 2 companies of 2,100 lose 0/16 to 6 of 700 (16 s); 3 × 1,400 lose 0/16 to 9 × 467; 4 × 1,050 against 4 × 1,050 is 7/16. The rider's company (few large wings) is the side that loses.
  - Three weights were tried on the melee's per-pairing loss and measured: the root of the men ratio (0.6–1.6) moved the few-big case to 4/16; a linear ratio flipped it to 16/16; the ratio split across a company's pairings (physically even) still 16/16, and so did adding a rout contagion that scales by the men that broke. The test is **bistable**: under an even exchange the many small companies cannot all engage at once (the big one fights two while four queue) and are beaten in turn; under the shipped rule they bury it. The hinge is **frontage**, not a weight. Withdrawn so no unproven knob ships; the shipped field is byte-identical to 11.53's. **For 11.55:** a frontage model (men a company brings to bear across its front; the queue behind) with these probes as the brief.

## Owed

- The ten traditions on the field and the card naming them (company wings need a school).
- The walls from the DXF plan (the 3D curtain still a straight line).
- The frontage model (above).
- The music hosting (SOON, 11.53's note).

## V1154_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 by `tools/ship.sh 11.54`. Battery `_out/battery-v1154`: 133 ok / 0 not. Probe `11.54.0`; receipt `_out/release-v11_54.sha256`. Nothing uploaded; the root stayed ASCII. (V1154_RELEASE_RECEIPT)
