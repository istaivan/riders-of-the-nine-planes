# AURA 12.09 MIDPOINT — "The Wolf's Head and the Greenwood" (living checklist, opened 2026-11-13 the moment 12.08 sealed)

Read `docs/AURA_1209_BRIEF.md` first (the order is its §5). This file is the state. Whatever is `- [ ]` here is still 12.09's.
Every game edit is a graft under `Saved/.Aura/grafts/v1209/` (UE project), copied into `_out/v1209/` here; run from the game root.

## 1. Done (all green on the grafted tree)
- [x] §5.1 MOUNTS audit: **96** (24 base / 72 unlockable). The brief's "113" was stale. No silhouette field exists; `arcscenes.classOf`
      derives six classes from id+name: horse 26 · winged 9 · drake 11 · beast 16 · construct 14 · eldritch 20 (`classAudit()`).
- [x] §5.2 `tools/v1209_arcs_harness.mjs` — 3 seeds × 3 mounts (horse/winged/construct) × 3 planes = 27 combos, **408 ok / 0 fail**:
      the choice → flight (clean/dirty/lost all handled) → all three Accuser KINDs dealt (term never grows: 12→3, 8→2) → halls shut →
      folk hero by season (+BALLAD.season) → endowment (+BALLAD.endowed) → folk hero AND wolf's head together (renown 36) →
      redemption by fine, by service, by term served → the ruin → the Unmaking death → save/reload mid-arc identical.
      Every raised beat is painted through `ARC.countingCtx`; < 40 primitives FAILS. Matrix: 1728 scenes, none blank.
- [x] §5.3/§5.4 `live/src/arcscenes.js` (V1209_ARC_SCENES): 8 ACTIONS, 3 malleables (retinue from `g.party` living only, lead at the
      left stirrup; mount by class/colour/glyph; environment = plane tint/floor/wall/accent, tile, season, night, weather, feature).
      `compose(g, action, extra)` → plain spec; `paint(ctx, spec, W, H, t)` draws it headless. `selfCheck()` 0 problems (196th module).
- [x] §5.5 The Unmaking death (`the-unmaking`): stand 0.8 → flash 0.15 → bone 0.8 (12 Hz flicker, bone-white/dark joints, mount
      skeleton by class, retinue a beat behind) → crumble 0.8 (bone glyphs) → black 0.6 = 3.15 s. Not skippable before the bones
      (1.35 s); `onClose → die()` exactly once; chronicle line "The Unmaking took <rider> and <mount> at <place>, with <n> companions."
- [x] §5.7 Wiring (graft_v1209_game.py, 15 anchors, all count==1): import; `showArcScene(action, extra)` + `arcSceneT()`;
      `drawCutscene` 'arc' branch; **the March renderer now draws the cutscene overlay (it never did — every arc beat on the
      overland map was invisible)**; dismissal with onClose; plot points at openWolfChoice (the-choice), resolveWolfChoice
      (the-flight — AFTER the dirty flight's death: V1209_FLIGHT_ORDER), wolfSeason + noteWolfAccuserDown (the-accuser),
      becameHero (the-greenwood), payWolfFine / noteWolfService / lapsed (the-redemption), applyRuinousRemnant (the-ruin),
      endowTownSpoils (the-endowment), endMarchDay caught (the-unmaking → die on close).
- [x] §5.8 Battery green: selfcheck 196/0 · screens "every page opens, draws, and lets you out" (gate 21 needed the March hook's
      comment cut to the mark: V1209_MARCH_HOOK_BARE — the gate is a 1400-char text window) · v1208 OK 9 · errand OK 8 · v1207 OK 12.
- [x] Browser proof: `tools/v1209_arcs_tour.js` (RNP_SHOTS_SCRIPT) → `_out/v1209/tour2/` 27 stills on the live Electron renderer,
      0 BLANK, 0 MISSING; read by eye: flight (rider astride, Footman at the stirrup, wall+gate, night), Unmaking bone phase (edge lip
      at the mount's flank, title on its dark strip, pegasus skeleton with wing bones, six retinue skeletons on the flicker frame).
- [x] Stamp: `screens.js` VERSION '12.09' + V1209_STAMP; `package.json` 12.9.0; `index.html` ?v=12.09 ×28.

## 2. Open — in this order
- [x] §5.6 MOUNT KIT BODIES (V1209_MOUNT_BODY, V1209_DOCS_B): `arcscenes.MOUNT_BODY` = class -> body chain ('mount-<class>', then the
      12.07 alias: sky/lizard/beast/construct/wraith; a per-mount 'mount-<id>' wins); `bodyFor()`, `paintMountBody()`; `paintMount`
      draws the Fable body when one exists, NEVER in the bone phase. ONE Fable body generated on the $27 of runway left: SM_Mount_Horse ->
      models.json `mount-horse` (9,913 tris, textured, h 1.6 men). Kit state: 2/6 own bodies (horse; the 12.07 `construct` IS the
      class id), 4 alias. `polyasset models plan --mounts` (1.38.2) -> _out/MOUNTS_TODO.md: 6 class cards (imaginative, in-universe:
      clockwork dray, smoke-and-starfield steed, saddled drake, tusked ox-bear, winged steed) + 96 per-mount cards from each row's
      OWN name+blurb, class read from the game's arcscenes.js CLASS_RULES (no mirror). Harness step 13: every class resolves a body.
      UE texture/compression revert-or-keep decisions are DOUGLAS's, never decided silently (none were made).
- [x] §5.6b MOUNT CARDS 2D (V1209_MOUNT_CARDS) - Douglas: "redundant images that don't relate to their text description; a regular horse
      that totally should not be". AUDIT (tools/mountcards_audit.py, tools/mountart_consumers.py): 16 bespoke `portrait` webps; 6 rows
      (aurelsown, trenchhorse, pistoncourser, ashmare, firstmare, lastcavalier) named a shared AURA_MOUNT FAMILY PLATE as their portrait
      (two the same pegasus); the other 74 fell through game.mountArt() to the 8 arcana:gait plates - on the web/itch build up to 30
      mounts shared one generic steed. FIX: live/src/mountcards.js paints a card per mount at runtime (arcana plate, the mount's OWN
      colour/glyph/name, and the SAME class silhouette the arc scenes and the Unmaking skeleton draw); `game.getImg('card:mount:<id>')`
      caches it like a decoded picture; `mountArt()` = Steam extra -> bespoke portrait (isBespoke: not a family plate) -> card -> plate;
      `mountArtFor()` (followers' horses) now routes through mountArt. ALL 17 call sites inherit it (title shuffle x2, boot, naming,
      stable, HUD, roster, stair, the JOUST x3 at colL/colR/beast, the 51729 `art:` card). Audit: 0 duplicate files, 0 wrong-creature,
      0 shared plates. Browser proof _out/v1209/cards/: title 24 slots / 24 DISTINCT pictures; per-class sheets 0 BLANK 0 SHARED.
      Harness step 14 2D/3D concordance: "allow for some variation, just don't have wild disagreement" - FAIL only when a body's
      class is a different named class from the card's; 54 ride an alias body (allowed). 412 ok / 0 fail. selfcheck 197/0.
      DOUGLAS DECIDES (12.10): the desktop build's 74 Steam-extra webps are unique but ~64 are HERALDIC SHIELDS (glyph on a plate,
      no creature) - keep as the paid extras, or let the class card beat a shield (one-line change in mountcards.isBespoke)?
- [ ] §5.9 DEFERRED TO 12.10 BY BUDGET (V1209_DOCS_B: $153.03 of $180 overage spent, $240 total runway since 2026-11-12 after a week
      idle - 12.07 + 12.08 + 12.09 on ~$213): the 12.08 carry-overs in the 12.08 midpoint's order: 6b beasts as siege engines (THE TOSS,
      two visual tiers, damage wiring) → 6c composite capitals (Siamese joiner, tiers 4→32, map symbols, roguelike analogue, barbarian
      long-shot, composite text wrapping in the DXF pane) → 6d right-pane↔field concordance leftovers → 8 civil buildings. Still `- [ ]`
      in docs/AURA_1208_MIDPOINT.md. Plus: the remaining 5 mount-kit class bodies and 95 per-mount bodies (_out/MOUNTS_TODO.md).
- [x] Playbooks (V1209_PLAYBOOKS + V1209_DOCS_B): AURA §3 arc scenes + mount kit/cards lessons, §4 NEXT = 12.10, §6 orders;
      POLYASSET field note (mount kit by class, the card audit) synced to D:\DPS Polyasset UE5 Tool\POLYASSET_PLAYBOOK.md; polyasset 1.38.2.
- [ ] §5.10 ship: full battery → `tools/package_zips.py --plan --force` → zips → Electron → seal (`seal_v1209.py`: copy of 12.08's with
      the version; refuses an existing receipt) → breadcrumb `docs/AURA_BREADCRUMB_v12_09.md` (line count from the HAND-WRITTEN CODE row).

## 3. Facts a fresh window needs
- `drawCutscene()` is reached from the plane renderer (game.js ~40398) and, since 12.09, the March branch (~39735). Any key dismisses a
  non-pressing cutscene (onKey ~23856); the arc branch sits after the pressing branch.
- `this.cutscene = { beat: 'arc', arc: spec, at, onClose, _closed }`; `g.arcShown[action:serial]` is the once-guard (the-accuser per house).
- `domstub`'s ctx counts nothing — the harness wraps it with `ARC.countingCtx`. Booting a second `Game` re-binds the window's keys to it;
  do that LAST in a combo.
- `advanceUnmaking(m)` (overworld.js 1157) returns `caught`; the death seam is endMarchDay ~7086.
- Known: on restore the pre-existing 'stair' card is raised (not an arc scene) — noted, not 12.09's.
