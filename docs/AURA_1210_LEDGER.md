# 12.10 — THE DEFERRALS LEDGER (live; ticked as each item lands, 2026-11-13)

Every item deferred from an earlier version, by origin. `docs/AURA_1210_MIDPOINT.md` is the detailed state; this is the one-page view.
Game edits are grafts under `Saved/.Aura/grafts/v1210/` (mirrored in `_out/v1210/`). Additive only · never delete a shipped build ·
`linecount.py` excludes nothing · Douglas uploads · UE texture/compression decisions are Douglas's · Fable spends resume (new overage).

## From 12.08 — §6b/6c/6d/8 (deferred twice; 12.09 by budget)
- [x] 6b-1 BEAST DAMAGE TABLE `live/src/beastdamage.js` (V1210_BEAST_DAMAGE): wall damage per beast in onager units, MATTER multipliers
      (timber/earth/stone/ice), `seg.burning`, men casualty `frac` by LOOSE style, counters (braced spearwall, ballista, oil), collateral, ledger
- [x] 6b-2 BEASTS AS SIEGE ENGINES `live/src/beastsiege.js` (V1210_BEAST_SIEGE): an Edge Beast in reach of a wall fires a `kind:'beast'`
      flight; `siege.js` resolves it beside the onager branch (beam -> segment; fire breath -> burning; frost -> ice 0 / stone shatter;
      arc -> tower first; Un-Colossus -> the GATE like a ram)
- [x] 6b-3 THE TOSS - TIER 1 VISUALS `live/src/beastfx.js`: `flingMarks` wraps `killMarks` - tossed men in ballistic arcs (35-70 deg, hang,
      2-3 tumbles, shrinking shadow, landing puff; 1 in 6 a GORE hooked skyward), cap 14 airborne per beast, `flinch` beat; beams, fire
      and frost cones, grave-slab arc, Un-Colossus lunge, breach rubble + drifting dust
- [x] 6b-4 TIER 2 VISUALS: lesser monsters' abilities against troops and walls alike, <= 20 canvas calls each, keyed off
      `KIND_ATTACK[kind].style/glyph`; a kind with no effect falls to today's generic arc
- [x] 6b-5 HARNESS GATES (`tools/v1210_harness.mjs`): maulwyrm breaches a stockade course < 40 s and never ice; hoarlevian vs ice 0 hp;
      Un-Colossus breaks a fort gate < 15 s; one onager still ~90 s on a fortress course; a colossus stride on 120 men -> 10 lost /
      14 airborne; braced spearwall -> 5 lost, beast -3 hp; men-only fields identical to 12.07; a recording ctx draws every Tier-2 id
- [ ] 6c-1 `fortjoin` THE SIAMESE JOINER `live/src/fortcomposite.js` (V1210_COMPOSITE): `compose(spec, seed)` -> one footprint from <= 32
      elements by ROLE (land-wall, sea-wall, harbour boom, citadel, palace-ward, gatehouse-quarter, suburb, landmarks), de-overlapped by
      outline, courses carry each element's `stuff`; elegant joins, never a crude stack
- [ ] 6c-2 TIERS: 4 / 8 / 12 / 16 / 32 elements; 32 only for plane/regional capitals; lesser composites at chokepoints; a TINY chance
      barbarians / brigands composite (2 chained)
- [ ] 6c-3 Tiered COUNTRYSIDE MAP SYMBOLS + a ROGUELIKE-SCREEN analogue for composite seats
- [ ] 6c-4 DXF RIGHT PANE: composite text elements WRAP on the white display; the diagram is the composite's own footprint (concord with the left)
- [ ] 6c-5 ATTACKERS CONFORM: engine STYLE (which engines, how many) and the assault's unfolding handle the composite AND the wider
      plain-fort variety; units wrapped on strong hill positions by real physical logic
- [ ] 6c-6 HARNESS: every tier composes without overlap, courses sum, siege resolves per element, a map symbol per tier draws, the
      barbarian long-shot fires at its rate
- [ ] 6d RIGHT-PANE <-> FIELD CONCORDANCE leftovers (the 3/117 open plans from 12.08's gate)
- [x] 8 CIVIL BUILDINGS: windmills, farmhouses, mills, shrines, granaries - non-combatant, destroyable (and by accident: 6b collateral),
      in-universe topical variation per plane, scale band `civil` 0.3-1.5 walls

## From 12.08 — Douglas's requests of 2026-11-13 folded into 6c (terrain brief)
- [ ] DRAWBRIDGES AND MOATS: impassable water moats of greatly varying forms, sometimes a river feeding the moat in varying configurations
- [ ] STEEP GROUND: hills/mountains only where the surrounding overland terrain (NxN) justifies them; every lesser slope tier, escarpments,
      geological variation; exotic planes with exotic physics
- [ ] CLASSIC SLOPE MATH: uphill movement cost and attack effectiveness in the Medieval TW 1/2 and Rome TW 1 idiom, non-infringing
- [ ] ROGUELIKE-SECTION BATTLES: corridors as coral-reef / cavernous heights, forts at the choke points, corridor walls as nearby heights,
      no disjoint spaces except where one-to-one justified
- [ ] HILL FORTS: composites wrap a strong hill; barbarians smart about two-peak hills with two chained forts; medieval and classical
      examples worldwide (stale internet)

## From 12.09 — §5.6 the mount kit (the horse landed; the rest by budget)
- [x] CLASS BODY winged   `SM_Mount_Winged`    -> `mount-winged`    (card: `_out/MOUNTS_TODO.md`)
- [x] CLASS BODY drake    `SM_Mount_Drake`     -> `mount-drake`
- [x] CLASS BODY beast    `SM_Mount_Beast`     -> `mount-beast`
- [x] CLASS BODY construct `SM_Mount_Construct` -> `mount-construct` (the 12.07 `construct` monster stands in today)
- [x] CLASS BODY eldritch `SM_Mount_Eldritch`  -> `mount-eldritch`
- [x] PER-MOUNT BODIES by tier, the imaginative fantasy ones first (96 cards)
- [x] HARNESS 13/14 re-run: every class resolves its OWN body; concordance still "variation allowed, no wild disagreement"
- [ ] DOUGLAS DECIDES - Steam-extra shields: ~64 of the 74 desktop webps are heraldic shields, not creatures. Keep as the paid extras,
      or let the class card beat a shield (`mountcards.isBespoke`, one line)?
- [ ] Leftover `probe_skip.mjs` diagnostic in `_out/v1209/` and the v1209 grafts dir (nothing depends on it)

## From 12.07 — carried, not 12.10's unless Douglas says
- [ ] The `stair` card raised on save-restore (noted in 12.09 §3; not an arc scene)
- [ ] `tools/siege_harness.mjs` gates 4/5 ("company-steps stood inside unbroken stone") are RED on the 12.09 FULL zip's own siege.js/battlefield.js/game.js - pre-existing, outside the shipping battery; 12.10 did not change it

## Playbooks and polyasset (after each heavy step)
- [ ] AURA_PLAYBOOK §3 lessons (beast siege, composites, terrain) · §4 NEXT · §6 orders
- [ ] POLYASSET field note(s), synced to `D:\DPS Polyasset UE5 Tool\POLYASSET_PLAYBOOK.md`; version bump if a new verb lands
- [x] `docs/AURA_1210_MIDPOINT.md` ticked in step with this ledger

## Ship 12.10 (like usual)
- [x] Stamp: `screens.js` VERSION '12.10' + `// V1210_STAMP`; `package.json` 12.10.0; `index.html` `?v=12.10` x28
- [x] Full battery green: selfcheck · arcs · screens · v1207 · v1208 · errand · v1210
- [x] `python tools/linecount.py` (the HAND-WRITTEN CODE row for the breadcrumb)
- [x] `tools/package_zips.py --plan --force` (FULL <= 1000 filespecs) -> real zips (itch / FULL / ARCHIVE), testzip'd
- [x] Electron portable + dir -> `dist-desktop/RidersOfTheNinePlanes-v12.10.0-win64.exe`
- [x] `seal_v1210.py` (copy of 12.09's; refuses an existing receipt) -> `_out/release-v12_10.sha256`
- [x] `docs/AURA_BREADCRUMB_v12_10.md` + `WONDER_HANDOFF_LIVE.md` stamped; `docs/AURA_1211_MIDPOINT.md` opened
- [x] Keep-forever count reported; nothing uploaded - Douglas uploads
