# AURA 12.10 MIDPOINT (living checklist; rewritten 2026-11-13 at $221 of $240 - the ship starts now)

Read `docs/AURA_1210_LEDGER.md` (the one-page deferral ledger, ticked live) and `docs/AURA_BREADCRUMB_v12_09.md` first. This file is the
state. Whatever is `- [ ]` here is still 12.10's or passes to 12.11. Every game edit is a graft under `Saved/.Aura/grafts/v1210/` (UE
project), mirrored in `_out/v1210/`; run from the game root with `PYTHONIOENCODING=utf-8`. Chatty % + visible checklist; additive only;
never delete a shipped build; `linecount.py` excludes nothing; Douglas uploads; UE texture/compression revert-or-keep is Douglas's.

## 0. Budget
- Runway $240 since 2026-11-12 (base $60 + $180 overage + the 11-13 extension). At this rewrite: **$221 aggregate**. 12.07 + 12.08 + 12.09
  cost ~$213; 12.10 so far ~$8 of code and 9 Fable bodies. SHIP 12.10 BEFORE $240; whatever is open passes to 12.11.

## 1. DONE in 12.10 (all green: selfcheck 201/0 · v1210 OK 14 · v1207 OK 12 · v1208 OK 9 · errand OK 8 · arcs 412/0 · screens)
- [x] THE LEDGER `docs/AURA_1210_LEDGER.md` (+ `tools/tick_ledger.py "<prefix>"` ticks it and mirrors to _out/v1210 and the grafts dir)
- [x] 6b-1 `live/src/beastdamage.js` (#198, V1210_BEAST_DAMAGE) - WALL (onager units, MATTER, burn), MEN (frac by style), MITIGATION,
      COUNTER (spearwall/ballista/oil), TOSS numbers, COLLATERAL; `stuffOf('timber and earth')->'timber'`, `wallDamage`, `menLost`, `tossCount`
- [x] 6b-2 `live/src/beastsiege.js` (#199, V1210_BEAST_SIEGE) - `aim()` (Edge Beast in reach of the wall, no foe in reach -> a `kind:'beast'`
      flight; gate aim leans every 1 s like a ram), `land()` (beam/breath/arc/gate by the table; `seg.burning`+`burnRate`; ledger
      `siege.ledger.beast[id]`), `burn()`. GRAFT `graft_v1210_beastsiege.py` (4 anchors in siege.js: import, step 4b, step 5 branch, glyph;
      the step-5 insert REPLACES the ballista branch tail - a doubled `}` broke it once: `fix_v1210_brace.py`)
- [x] 6b-3 THE TOSS `live/src/beastfx.js` (#200, V1210_BEAST_FX) - `flingMarks(bf,u,n,beast,kill)`: every man killed within the cap (14) flies;
      a MARK that fell carries its corpse (relaid at the landing, fall frames on landing), the rest are LOOSE men (dust only); gores 1 in 6;
      `tossedAt/tick/paintTossed`; Tier-1 `paintBeastFlight` (lance, cones, slab, dust rings), `paintBreachBurst`. GRAFT `graft_v1210_beastfx.py`:
      battlefield melee pair -> flingMarks when the partner is an Edge Beast (`BFX.beastOf`), sweep on the tactical clock; game.js
      `paintBeastFx` after `paintFallingMen`. Browser: `_out/v1210/toss/` 14 airborne / 14 aloft at 1.1 s on the live renderer (step B,
      a planted colossus in the live melee, tossed 0 in 3 s - the harness proves the melee hook on the real killMarks instead)
- [x] 6b-4 TIER 2 - `LESSER_VOLLEY` (13 names -> dart/spear/hex/javelin/embers/frost/drain/dive/wail/piston/writ/engulf), `LESSER_CONTACT`
      (8 kinds -> lunge/rush/thump/swing/slash/stench/lash), each <= 20 calls, a man's arrow falls through. GRAFT `graft_v1210_tier2.py`:
      `noteContact` in the melee (no Edge Beast), `sweepLesser`, game.js paints `bf.volleys` by name + contact beats
- [x] 6b-5 `tools/v1210_harness.mjs` OK 14: maulwyrm breaches a stockade course at 4.9 s (fire + burn), hoarlevian vs ice 0 hp, vs stone
      190 hp/30 s, uncolossus breaks a fort gate at 11.1 s, one onager on a fortress course 69 s (unchanged), 120 men lose 10 / braced 5,
      men-only field raises nothing, a foe in reach keeps the beast off the wall, pyrelisk compounds 19.2 -> 48 capped, THE TOSS on the real
      killMarks (14 airborne, 106 men both ways, corpses relaid), sweep
- [x] MOUNT KIT 6/6 class bodies (winged, drake, beast, construct, eldritch generated 11-13; horse 12.09) + 4 PER-MOUNT (nightmare,
      unicorn, kelpie, drownedgrey - the fantasy hiding in the horse floor); manifest 37 rows, scale 0 flagged; arcs 13/14 = 6/6 own, 0 alias.
      V1210_RIDER_SEAT (`graft_v1210_rider_seat.py`): a Fable body seats the rider at 0.74 h (the drake had the rider standing at its feet).
      Browser `_out/v1210/bodies/` 6 stills (drake, beast, eldritch; the Nightmare rides its OWN ember body). polyasset **1.38.3**: per-mount
      cards lead with the NAME's nature, then the blurb, word-start bound ('remembers' is not 'ember', 'Seal' is not 'sea')
- [x] `live/src/fortcomposite.js` (#201, V1210_COMPOSITE) LANDED, SELF-CHECKING, NOT WIRED - see §2

## 2. OPEN (passes to 12.11 unless the ship leaves room)
- [ ] 6c-1 WIRE the joiner: `fortcomposite.compose(spec, X, wallZ)` returns fortfoot's exact shape (+ composite/tier/elements/stuff) and every
      tier 2..32 composes 48 wide, wards inside, land wall gap-free. TO WIRE (anchors verified): game.js `openSiege` ~13296 after `kindOf`:
      `const comp = FOOTC.planFor({ capital: !!(site && site.isCapital), seat: station size 'seat', held, chokepoint: lvl>=3, stage:
      TOWNWALLS.stageOf(o.town), nest: !!o.nestSpecies, seed: key, family })` -> `kindOf = Object.assign({}, kindOf, { composite: comp })`;
      fortcraft.siegeTraits copies `composite`; siege.js 202 `FOOT.footprint(K.id..)` -> `K.composite ? FOOTC.compose(K.composite, X, WALL_Z)
      : FOOT.footprint(...)`; game.js 13305 `footHere` the same. `captionOf(foot)` -> `siege.cardLines` (12.08 wraps). Then 6c-2..6c-6:
      map symbol by `symbolTier` (`SYMBOL[]`) where works.fort draws; roguelike analogue; attackers conform (`SIEGECRAFT.trainFor` gets
      `foot.elements.length` -> engines x ceil(n/8), tower at tier>=16); harness gates (every tier composes/sieges; symbol per tier draws;
      barbarian 3%). `probe_composite.mjs` (grafts dir) dumps tier 8/32 SVGs to _out/v1210 for the eye - run it first.
- [ ] 6d concordance leftovers (3/117) · 8 CIVIL BUILDINGS (collateral target for beastdamage.COLLATERAL) · terrain brief (steep ground,
      slope math, moats/drawbridges, roguelike corridors, hill forts) · remaining 92 per-mount bodies (`_out/MOUNTS_TODO.md`, nature-led cards)
- [ ] DOUGLAS DECIDES: Steam-extra heraldic shields vs class cards (`mountcards.isBespoke`, one line)
- [ ] Known, carried: `tools/siege_harness.mjs` gates 4/5 ("company-steps stood inside unbroken stone") are RED on the 12.09 FULL zip's own
      siege.js/battlefield.js/game.js (verified by swapping the zip's files in) - pre-existing, outside the shipping battery. The `stair`
      card on restore. `probe_skip.mjs`/`probe_toss.mjs`/`probe_plans.mjs` diagnostics (not shipped).

## 3. Facts a fresh window needs
- Harness runner `node --import ./tools/register_hooks.mjs tools/<name>.mjs`; `node -e` with imports dies - write a .mjs probe and run it.
- `python` in the tool shell is cp1252: `set PYTHONIOENCODING=utf-8&&` before any script that prints a glyph. `read_file` cannot reach
  `D:\DPS Phaser Projects\...` - mirror stills into the UE grafts dir to view them. `set X="..."&&` with quotes mangles the chain.
- Graft idempotency checks the INSERT; anchors are 2-space indented inside functions (`bf.tacticalTime = ...` is 2, not 4).
- `killMarks` lays a corpse per MARK (~5 men); `u.files` must exist on any stub unit or `markOffset` yields NaN.
- ESM cycle siege.js <-> beastsiege/beastdamage is safe: ENGINES is read at call time only.
- `siege.walls.stuff` can be 'timber and earth' / 'rock'; beastdamage.stuffOf takes the first word, rock -> stone.
- Composite tiers: capital(stage>=5)=32 else 16; held seat stage>=4 12, >=3 8; chokepoint lvl3 4 (40%); nest 2 (3%).
- Ship recipe = 12.09's (`AURA_PLAYBOOK` §5): stamp -> battery -> linecount (block-buffered, `start /b ... -u`, poll) -> `package_zips --plan
  --force` (FULL <= 1000) -> zips -> electron portable (several polls) -> `seal_v1210.py` (copy of 12.09's, V='12_10', exe v12.10.0) ->
  breadcrumb (HAND-WRITTEN CODE row) -> handoff -> `docs/AURA_1211_MIDPOINT.md`.
