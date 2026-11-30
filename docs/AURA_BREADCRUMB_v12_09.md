# AURA BREADCRUMB — v12.09 "THE WOLF'S HEAD AND THE GREENWOOD" (Aura / Fable 5.1, 2026-11-13)

*Read with `docs/AURA_1209_MIDPOINT.md` (the living checklist) and `docs/AURA_BREADCRUMB_v12_08.md`. 12.08 stays sealed. Nothing
uploaded; Douglas uploads. 12.10 begins at once with `docs/AURA_1210_MIDPOINT.md` (the 12.08 carry-overs first), per Douglas.*

## What 12.09 is
The outlaw arcs made VISIBLE, and the mounts made HONEST — on the last $27 of a $240 runway opened 2026-11-12:

1. **ARC SCENES** (`live/src/arcscenes.js`, V1209_ARC_SCENES, module #196): eight actions for the Wolf's Head / Greenwood arcs — the-choice,
   the-flight, the-accuser, the-greenwood, the-endowment, the-redemption, the-ruin, the-unmaking — each a COMPOSE (reads the save into a
   plain spec) + PAINT (draws only the spec). Three malleables on a main action: the RETINUE (living companions only, lead at the left
   stirrup), the MOUNT (its silhouette class out of six, derived from the 96 `MOUNTS` by `CLASS_RULES`: horse 26 · winged 9 · drake 11 ·
   beast 16 · construct 14 · eldritch 20), the ENVIRONMENT (plane tint/floor/wall/accent, tile, season, night, weather, feature).
2. **THE UNMAKING DEATH** (Dragon's Lair's Dirk): stand 0.8 → flash 0.15 → BONE 0.8 (12 Hz flicker, bone-white on dark joints, the mount's
   skeleton BY CLASS — a pegasus has wing bones, a dray has pistons — the retinue a beat behind) → crumble 0.8 → black 0.6 = 3.15 s; not
   skippable before the bones; `onClose → die()` exactly once; chronicle "The Unmaking took <rider> and <mount> at <place>, with <n> companions."
3. **WIRING** (15 anchors, all count==1) at every plot point, and the bug that mattered: **the March renderer never called `drawCutscene()`** —
   every overland cutscene had been invisible. Also: the-flight composed before the dirty flight's kill (drew the dead) — fixed.
4. **THE MOUNT KIT** (V1209_MOUNT_BODY): `MOUNT_BODY` class → body chain (own 'mount-<id>' → 'mount-<class>' → the 12.07 alias → lit volume);
   `paintMount` draws the Fable body, never in the bone phase. ONE body generated: **SM_Mount_Horse** → `mount-horse` (9,913 tris). Kit 2/6
   own (horse; the 12.07 `construct` is the class id), 4 alias. polyasset **1.38.2** `models plan --mounts` → `_out/MOUNTS_TODO.md`: 6
   imaginative class cards + 96 per-mount cards from each row's own blurb, classes read from the game's `CLASS_RULES` (no mirror).
5. **THE MOUNT CARDS** (V1209_MOUNT_CARDS, `live/src/mountcards.js`, module #197) — Douglas's "redundant images that don't relate to their
   text". Audit: 16 bespoke portraits; 6 rows named a shared FAMILY PLATE as their portrait; 74 fell through `mountArt()` to 8 plates (up
   to 30 mounts on one generic steed). Fix: a card PAINTED at runtime per mount (arcana plate, own colour/glyph/name, the SAME class
   silhouette the arc scenes and skeleton draw), cached through `getImg('card:mount:<id>')`; `mountArt()` = Steam extra → bespoke → card →
   plate; followers' horses route through it. ALL 17 call sites inherit (title shuffle, naming, stable, HUD, roster, stair, the JOUST ×3).
   Title: **24 slots, 24 distinct pictures.** Audit: 0 duplicate files, 0 wrong creature. 2D/3D concordance gate: variation allowed, no
   wild disagreement (54 ride an alias body).

## Verification (all green on the grafted tree)
- `selfcheck` **197/0** · `v1209_arcs_harness` **27 combos, 412 ok / 0 fail** (+ 1728-scene matrix, none blank) · `screens_harness` "every
  page opens, draws, and lets you out" · `v1208_harness` OK 9 · `v1208_errand_harness` OK 8 · `v1207_harness` OK 12 · VERSION 12.09.
- Browser proof on the live Electron renderer: `_out/v1209/tour2/` 27 arc stills (0 BLANK 0 MISSING); `_out/v1209/cards/` 7 stills (0 BLANK
  0 SHARED). `tools/mountcards_audit.py`, `tools/mountart_consumers.py` exit 0.
- `python tools/linecount.py` → **2,758,102 hand-written lines in 4,569 files** (HAND-WRITTEN CODE row; 12.08: 2,754,013 / 4,538); grand
  total 3,202,000 lines / 5,011 files (nothing excluded).

## Deferred to 12.10 by budget (`docs/AURA_1210_MIDPOINT.md`)
6b beasts as siege engines (THE TOSS) → 6c composite capitals (`fortjoin`, 4→32, map symbols, roguelike analogue, barbarian long-shot, DXF
text wrapping) → 6d concordance leftovers → 8 civil buildings → the 5 remaining class bodies + per-mount bodies → Douglas's Steam-shield
decision (`mountcards.isBespoke`) → the terrain brief (steep hills by surrounding terrain, classic slope math, roguelike corridors as heights).

## Grafts (`<UE>/Saved/.Aura/grafts/v1209/`, mirrored in `_out/v1209/`)
graft_v1209_game.py · graft_v1209_flight_order.py · graft_v1209_march_hook_{short,bare}.py · stamp_v1209.py · docs_v1209.py · playbooks_v1209.py ·
graft_v1209_mounts{,2,3}.py · mountcards.js + graft_v1209_mountcards{,2,3}.py · mountcards_audit.py · mountart_consumers.py ·
v1209_cards_tour.js · docs_v1209b.py · seal_v1209.py

## Seal
Receipt `_out/release-v12_09.sha256` (appended below by `tools/seal_v1209.py`). No prior zip, EXE, win-unpacked or receipt was removed.
```
62827deb6eae0c3dbcfea4af2d223a629dc0ae89b55c694eabd438f1833feb68  rider-of-the-nine-planes-v12_09-itch.zip  (263.2 MB)  612 files
380e0888545bd237388b085837f22efea948ff95884a2262cedd0f14354cf3a9  rider-of-the-nine-planes-v12_09-win-unpacked.zip  (496.8 MB)  196 files
f868ec1bde5c9da9d3ed36a606cf39625716258dd4dcfb6793b8f9ec84c4173c  rider-of-the-nine-planes-v12_09_ARCHIVE_FULL.zip  (1601.2 MB)  4447 files
6427451481c228e9e041cb2821d39aa4572bde84885736c69ffed8a84b335e21  rider-of-the-nine-planes-v12_09_FULL.zip  (296.9 MB)  726 files
1d512d486169eef87a9879a70fa918bbf17f9bcbcf0845f3d7207eb1ddd5b863  riders-of-the-nine-planes-v12_09-win64.exe  (410.1 MB)
1d512d486169eef87a9879a70fa918bbf17f9bcbcf0845f3d7207eb1ddd5b863  dist-desktop/RidersOfTheNinePlanes-v12.9.0-win64.exe  (410.1 MB)
```
