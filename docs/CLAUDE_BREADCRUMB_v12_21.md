# CLAUDE BREADCRUMB — v12.21 "MOUNTED, AND THE MOAT" (Claude Opus 5.5, 2026-11-14)

*On 77 % of a 5 h session (Douglas: "fully vigorously work and ship the next version, exactly as you were going to") - the 12.21
bookmark in its order. Read `docs/CLAUDE_1222_MIDPOINT.md` (the bookmark), then `docs/CLAUDE_BREADCRUMB_v12_20.md` .. `v12_12.md`, then
the top of `ROADMAP.md`. 12.20 stays sealed. Nothing uploaded; Douglas uploads.*

## What 12.21 is (every item gated in `tools/v1221_harness.mjs`, OK 9)
1. **V1221_FIELD_MOUNTS - Aura's 3D mounts off the 80 panes, on the Great Field** (`live/src/fieldmounts.js` written whole;
   `tools/mountpalette.py` -> `live/src/mountpalette.js`; wired by `_out/v1221/graft_v1221_field_mounts.py`). Douglas, 2026-11-13: "make the
   3D total war battle representations the cavaliers would ride OFF the better 2D panes ... so when a retinue guy or gal gets one of these
   they look correct riding around". Aura's recipe (12.11), done as written:
   - THE TINT, sampled once per pane: `tools/mountpalette.py` reads each of the 80 cut-out panes' OPAQUE pixels (the creature) - `coat`, the
     most populous 32-level bin; `accent`, the same over its bright saturated pixels when they are >= 2 % of it (64 have one: behemoth
     #271734 / #6b2eaf). A JS data module, not .json, so the game and node import it alike; `--check` reproduces it byte for byte.
   - THE BODY: the mount's own Fable body where one exists (unicorn, nightmare, kelpie, drowned grey - drawn UNTINTED, in their own
     colours), else its class kit by `arcscenes.classOf` (of the 80: horse 23, eldritch 20, construct 14, drake 10, beast 9, winged 4).
     A pane coat is mostly shadow, so it is tinted by its HUE at value 200; a designed colour (MOUNTS.color) and the companies' natural
     coats (bay, chestnut, grey, black, dun) are used as given.
   - THE RIDER: Aura's `troop-horse` seated with his hips at 0.74 of the mount and his feet hanging as the cutscene's rider's do
     (`arcscenes.paintRider`, so the two agree), tinted to the unit's livery.
   - THE DECAL: the mount's own touches (`spriteranks.mountFamilyOf`: flame, horn, antlers, ghost) - flame tongues on its back line, the
     horn, the antlers, a ghost at alpha 0.62.
   - The rider's OWN wing rides the rider's mount; every other horse company rides its sprite family's class. Until BOTH bodies are
     loaded (`monstermodels.loaded`, new) - and always headless - the field draws its sprite exactly as 12.20 did.
   - MEASURED AND FIXED ON THE WAY (Electron stills, `_out/v1221/tour*/`): my first loading fallback drew a grey slab in the saddle (now:
     the sprite until both bodies are in); a company's black coat was lifted to pale tan (now: coats as given); and the riders lost their
     tint because the field's livery reaches the painters as a heraldic TINCTURE OBJECT ({hex, fur, base}) - the tour logged
     "[object Object]". **V1221_LIVERY_CSS** reads both liveries through `fieldmounts.cssOf` (a tincture -> its hex as heraldry paints it;
     a colour string as it is). The sprite path also hands that object to `ctx.fillStyle` (a canvas ignores it), but a 12.20/12.21 still of
     the tour's foot companies shows NO visible change - no sprite damage is claimed.
   - The coloured blocks seen under the horses end-on are the field's own ASCII glyph cells for the unit (`Y`, `|`, `/`, `Omega` visible in
     them), which the wide 2D sprites used to cover - existing drawing, not a second sprite; left as it is.
2. **V1221_WATER - the moat where water can reach** (`live/src/fortwater.js` written whole; `_out/v1221/graft_v1221_water.py`). Douglas's
   "bring in bodies of water ... how the moats and stuff align appropriately". Before 12.21 a ditch was only DRAWN. Now every kind whose plan
   has a ditch (30) has it CUT into the ground along the drawn band (2.2-3.6 before the wall; the gate's causeway whole); a ditch the plan
   means WET (the 14 moat kinds) holds water only where the field's OWN water lies within REACH (12 paces - a leat) and is waded
   (sites.PACE.wade 0.45); else it is a DRY ditch, scrambled (x0.6), and the card says so; the painter's water glyph follows the real state.
   MEASURED, reported not tuned (gate 8): the same assault on a wasserburg by a river, moat dug or not - taken 4/4 at 42 s either way,
   120 vs 121 attackers lost. The storm went in by the GATE, over the causeway the moat leaves whole; a moat stands only before ladders.
   OWED (12.22 bookmark): a wet moat filled with fascines or bridged before an escalade or a tower reaches the wall.
3. **Measured, 12.21 bookmark 3b - why the 8-company assault broke on the hill** (`_out/v1221/measure_break_v1221.mjs`, fieldcraft.moraleTick
   split per tick): on the hill the morale drained 64 % to FLANK/REAR blows, 23 % to losses, 14 % to rout contagion; the first company broke
   at 34.3 s and six more within 0.2 s at ~37.5 s. Off the hill the same assault's morale went 70 % to losses and only two companies broke
   (~79 s).

NOTE: the tour's FIRST run's stills in `_out/v1221/tour/` were cleared by me before its re-shoot (my own stills of minutes before, not a
build); every later run went to a new folder (`tour2`, `tour3`, `tour4`), the last being the proof.

## Verification
`v1221 harness OK 9` · `v1220 OK 10` (its gate 1 now holds the water off: 12.21 digs a ditch whatever CONFORM says) · full
`tools/battery.sh _out/battery-v1221`: **BATTERY DONE 201 ok / 6 not - the known six** (207 harnesses; the siege harness's reds at their
counts, 4 and 1) · `tools/mountpalette.py --check` reproduces the palette · stamped AFTER the battery; the version-asserting harnesses
re-run (v1132, v1219, screens green; v1203, v1184 the known reds). Line count **2,834,678 hand-written / 4,711 files**. PLAN v12.21:
itch 745 · FULL 858 (6 bundles holding 1,127) · ARCHIVE 4,643.

## Grafts and tools (`_out/v1221/`)
graft_v1221_field_mounts.py · graft_v1221_models_loaded.py · graft_v1221_livery_css.py · graft_v1221_water.py (+ live/src/fieldmounts.js,
live/src/fortwater.js, live/src/mountpalette.js from tools/mountpalette.py) · measure_break_v1221.mjs · ship_v1221_prep.py · ship_chain.sh ·
tools/v1221_harness.mjs · tools/v1221_mounts_tour.js · tools/v1220_harness.mjs gate 1 isolated from the water (test-only).

## Seal
Receipt `_out/release-v12_21.sha256`, sealed 2026-11-13:
```
e11c8f522773fa38429b2270ab459f71cf2e3c1b0eaf7a69c099984e285cec53  rider-of-the-nine-planes-v12_21-itch.zip  (371.0 MB)  745 files
3eafab53661f47448857b141f0c48d40641250703254296eee6b18c66ab7b0e0  rider-of-the-nine-planes-v12_21-win-unpacked.zip  (604.6 MB)  196 files
325d6aa33ce11e887723285c40067b43c5fd56014c8eb9a5edead1bd7c3615e3  rider-of-the-nine-planes-v12_21_ARCHIVE_FULL.zip  (1709.2 MB)  4643 files
e4771173c0563c3e23060e7c2877e5b81a2c2dcdfa2247074a12b67b25fcf7d9  rider-of-the-nine-planes-v12_21_FULL.zip  (405.0 MB)  858 files
344c82704b2f5fa8fc0f6387fed48e358120dc27c694d99f43d0ca148fa4fda2  riders-of-the-nine-planes-v12_21-win64.exe  (515.3 MB)
344c82704b2f5fa8fc0f6387fed48e358120dc27c694d99f43d0ca148fa4fda2  dist-desktop/RidersOfTheNinePlanes-v12.21.0-win64.exe  (515.3 MB)
```
