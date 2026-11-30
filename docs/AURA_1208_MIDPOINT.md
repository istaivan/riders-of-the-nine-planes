# AURA 12.08 MIDPOINT — handoff for the next chat (Aura/Fable 5.1, 2026-11-13)

*Read first, then `docs/AURA_BREADCRUMB_v12_07.md` (what 12.07 built and the 12.08 brief) and `_playbooks/AURA_PLAYBOOK.md`
(§0: Aura has no session store — this file IS the memory). 12.07 is sealed (`_out/release-v12_07.sha256`). The tree is at VERSION 12.07.*

## 0. The brief (Douglas, verbatim intent, 2026-11-13)
1. "take the established framework and for 12.08 deepen down the 3D models lists to get -all- the monsters and -all- the
   fortifications as best we can under the auspices of Aura's meld with Fable 5.1."
2. FORTS, before any fort mesh is generated: "re-check that the possible forts are genuinely diverse and come from the full range
   of historical and fictional forts out there (non-infringingly)." → §3 audit of `fortcraft.FORTIFICATIONS`.
3. AFTER the military forts, IF overage budget remains under Aura's usage stats: "civil_buildings in total war battles …
   noncombatant buildings (which can be destroyed or blown up accidentally) like windmills and farmhouses … nice-to-have
   decorations … with topical style variations that fit THIS game's in-universe." → §4.
4. SCALE REALITY CHECK (Douglas): "make sure the models are not way improperly too big compared to the fortification crude models that existed before … and the same for the new monster models … not ridiculous like 50X too tall on the playfield." -> checklist 3b: manifest `height` (men) vs `monsterstage` stature vs the wall height the field draws; fort meshes scaled to the course height `paintCircuits` already uses.
5. Standing: chatty % + visible checklist every turn; additive only (old path = fallback); real squad counts on the card;
   playbooks + polyasset app updated recursively after intense asset generation; ship before the credits run out.

## 1. CHECKLIST
- [x] 1 12.07 sealed; 12.08 brief written into the 12.07 breadcrumb
- [x] 2 MONSTERS (14/14 generated via convert_to_fbx=False; 'service at capacity' bounces retried clean) — 14 distinct bodies wanted (species plurals resolve to these via `monstermodels.resolveId`):
      accepted by Fable (importing, GLB route `convert_to_fbx=False`): hobgoblin, gnoll, bugbear, boggart, lizard, troglodyte,
      beastman, gloam, sky, cinder, rime, wisp  (12/14)
      bounced "service at capacity" — RETRY: **clerk**, **beast** (prompt cards: `_out/MODELS_TODO.md` §`clerk`, §`beast`)
- [x] 3 `cd <game> && python tools\models_fetch.py --from-aura && python tools\models_ingest.py` → manifest 13 → 27 bodies;
      `node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs` gate 7 → 39/39 rows with a model
- [x] 3b SCALE CHECK: `tools/models_scale_check.mjs` - every manifest height vs NEST_TALL/EDGE menTall and vs the wall; flag > 1.5x off; Edge Beasts <= the 560 px cap and <= ~3 wall heights
- [x] 4 Browser proof of three new kinds (reuse `_out/scene_models_v1207.js`: change `openSiegeOf('goblins', …)` to `gnolls`,
      `bugbears`, `skyreavers`; `RNP_SHOTS_SCRIPT`), LOOK at the stills
- [x] 5 FORT DIVERSITY AUDIT (done: docs/FORT_GAMUT_AUDIT_v12_08.md; +12 historical plans V1208_GAMUT -> 139 plans / 124 kinds, 124/124 reachable, harness OK 12) (§3) — written to `docs/FORT_GAMUT_AUDIT_v12_08.md`; add missing archetypes to `fortcraft.FORTIFICATIONS`
      as DXF-style plans (additive), re-run census + gamut gates
- [x] 5b BUG (Douglas, 2026-11-13, out of band): "player is unable to finish autoquests on the road on a section symbol … it says companions
      are posted at a Seat, not a Road … can't pick Y at the section symbol … and complete the pressing of the town later with t".
      ROOT CAUSE (game.js): the march key handler cleared `pendingTownErrand` on ANY key that was not the answer, so a look/camera/Shift
      between stepping onto the § and pressing Y dropped the question, and Y fell through to postCompanion()'s posting-board refusal; there
      was no way to re-raise the question while standing on the square. FIX V1208_ERRAND_Y (graft_v1208_errand_y.py, four additive grafts):
      A the question stands while the rider is on the § and clears only on leaving it; B Y (or a tally digit) on a § with no question up
      re-raises and answers in one press; C postCompanion's refusal speaks of the errand when on a §; D t at the town re-places a § that a
      rebuilt March lost, so an errand once given can always be finished. PROOF tools/v1208_errand_harness.mjs OK 8 (gate 2 is the report
      verbatim: stray key, then Y, errand done; gate 5: t -> "You did what they asked … names your writ"); selfcheck 192/0; v1207 harness OK 12.
      Note: the v10.87 size gate ("a hall wants a following") is design, not this bug - a rider who was offered a price already had it.
- [x] 6 FORT KIT LIVE (2026-11-13). `live/src/fortmodels.js` (V1208_FORT_MODELS): the Fable fort kit on the DXF footprint, sharing
      monstermodels' one WebGL context (V1208_SHARED_RENDERER: `renderGroupSprite/three/isReady` exported). Kits per wallpaint material,
      four parts each (course/tower/gate/keep); `KIT_ALIAS` lends stone to brick/rock/obsidian/crystal/glass/salt/bone/ice/brass and
      timber to earth/thorn/livingwood/fungus/rope/cloth/paper/cake until their own kits exist; `paintCircuits` (quads) is the fallback
      when 0 drawn, and paints only breaches (`breachesOnly`) when the kit drew the standing courses. Heights are the doctrine's:
      course 1.0 x S.walls.height, tower 1.35, gate 1.3, keep 1.8 (`PART_TALL`, selfCheck against scaledoctrine.BAND). Courses are
      drawn FACE-ON, sprites TRIMMED to their opaque box, and stretched to the course's projected run so neighbours meet (three browser
      rounds taught that: per-course yaw made the far ring a row of toy castles; untrimmed frames left gaps). 8 GLBs (0.6-1.6 MB) in
      live/polyasset/forts/ via tools/forts_ingest.py -> forts.json (8 parts: timber+stone x course/tower/gate/keep).
      PROOF (Electron, RNP_SHOTS_SCRIPT=_out/scene_forts_v1208.js, _out/shots_v1208f4/): `03-fort-stone-close-kit-ready-man8-load8-fail0-
      rend11-drawn10241` - a gord as a continuous ashlar circuit with gatehouse and rear towers, in scale with the siege tower and the
      companies; timber: load4 fail0 rend4. selfcheck 193/0; v1207 harness OK 12; errand harness OK 8. Polish noted: the ward's trees draw
      over the rear courses (ground pass order) - fix in 7 with the inner-ward pass. NEXT kits: earth (20 plans), brick (9), brass (6),
      ice (4), then the singletons as budget allows.
- [x] 5c FORT VARIETY - TRUTH IN ADVERTISING (Douglas, 2026-11-13: "you do have dinosaurs on your DINOSAUR TOUR"). FINDING: the gamut
      existed and was reachable by pickFor() (gate 11) but NOT MET in play: nest sieges (the common siege) chose from nests.SPECIES_FORT /
      RED_FORT = 10 kinds, 8 of them rings; March forts at stage 1 drew 12 rings of 28 kinds (46% rings measured); the proofs opened one
      siege each, so the right pane only ever showed a ring or two. FIX V1208_FORT_VARIETY (graft_v1208_fort_variety.py): A fortcraft
      `balanceForms()` caps any one FORM at FORM_CAP .25 of a pool's weight (the unbalanced path kept behind opts.unbalanced); B
      `pickFor(.., { force })` honours a named plan; C nests `SPECIES_FORT_WIDE` - every red people keeps its V1159 signature at depth <= 1
      (hill-fort castrum, deserters marchcamp, brigands palisade) and widens to form-diverse culture-true kinds from depth 2; a nest
      with `plan` names its own kind. MEASURED (tools/v1208_variety_harness.mjs OK 7): stage 1 rings 46% -> 31% with 11 forms met; stage
      2 17 forms; stage 3 21 forms; nest sieges 10 kinds / 2 forms -> 41 kinds / 14 forms; signatures stand; force honoured.
      THE TOUR (Electron, RNP_SHOTS_SCRIPT=_out/scene_fort_tour_v1208.js -> _out/shots_v1208tour/): 16 forms, 16 forced plans, 16/16
      MATCH, all closed, kit ready load8 fail0 - palisade ring, castrum (tw4), star fort (tw10), kasbah, concentric (ward + tw12),
      hirajiro, theodosian triple (tw14), motte, broch, zimbabwe enclosure, sanseong contour, wengcheng barbican (brick, tw8), labyrinth,
      wagenburg, tulou, icepalace. Viewed: the star fort's bastioned earth trace and the Theodosian wall's 14 drum towers, right pane
      and minimap agreeing with the field. ~70 s a stop in Electron (siege build + capture), so the tour is a proof, not a battery gate.
- [x] 6d RIGHT PANE <-> FIELD CONCORDANCE (Douglas: "the DXF diagrams should make logical connection and similarity to the tactical display
      on the left pane every time they're used"). Today the pane (game.js ~13380) draws `planToDraw(f)` (the recipe/DXF) or the burnt
      `planRows`; the field draws `S.foot` from the same plan, so they agree in SHAPE but share no orientation, landmarks or live state.
      Design (additive, V1208_PLAN_CONCORD in the pane painter): draw from `S.foot` itself (the figure the field fights in) oriented as
      the field is (the main gate at the bottom, toward the attackers, as the camera faces); overlay live state - breached courses in
      the breach colour, the gate's % as a notch, docked towers, `planEdge` thin spots as the burnt script's own marks; a camera wedge
      showing what the left pane is looking at; the units as the minimap's dots (yours/theirs) so the two panes are one map at two
      scales; the caption keeps 'from the burning script' / 'from the DXF plan library' and adds the plan's provenance line (fortcraft
      `from`). The burnt-script variant stays (it is the game's own conceit) but is printed FROM S.foot so a burnt plan is still the
      right fort. Harness: for every tour plan the pane's outline bbox aspect matches the footprint's within 10%, and the gate notch is
      on the bottom edge. 12.10 (§5a) adds the moat rings, the drawbridge bar and the river inlet to this card.
      DONE (2026-11-13): NEW `live/src/plancard.js` (V1208_PLAN_CONCORD + _B + _C): `paintConcord(ctx, bf, cam, box)` draws S.foot in ink -
      front segs along wallAt, the footprint's returns, inner returns/rings, towers, keep, plaza - defender UP, the gate as a notch (gold ->
      red as beaten) at the BOTTOM, breached courses in the breach red, docks a gold bar, ladders their ticks, the fresh-plan hatch on the
      courses the engines work, the companies as the minimap's SIDE_INK dots, the camera wedge; an 8-unit apron before the wall; a long
      wall takes the card's full width. game.js calls it FIRST; the DXF/recipe draw is the fallback (null); the burnt planRows print as a
      .35 wash INTO the figure's own rect (concord.rect) so the two layers share a scale. PROVEN: _out/shots_v1208concord/ (star fort,
      castrum, concentric, tulou, theodosian: gateBOTTOM on all, br2 dk1 u4 shown) - the star is a star, the Theodosian a long wall.
      HARNESS tools/v1208_harness.mjs OK 8: 114/117 closed plans drawn from the field's figure, aspect concord 112/114, gate at the
      bottom + state shown on all 114. FOUND AND FIXED a pre-existing defect the card exposed (V1208_FOOT_STRAY in fortfoot.build):
      motte/shellkeep/bergfried's KEEP sat at another DXF origin (x = -640..-768), theodosian had a tower past the curtain - towers
      outside the figure are dropped, a stray keep is set on the court, `foot.strays` counts them.
- [x] 6f THE TRAIN READS THE FORT (Douglas, 2026-11-13: "update the attackers' STYLE of how they pick which siege engines and how many,
      to conform exactly to the compositing of multi-unit forts, and to the more VARIETY now of regular forts"; "the style of how the
      assaults unfold has to handle all that variety"). WAS: game.js:13236 brought ram 1 / ladders 1-2 / tower by rank / onagers by rank
      / ballista at level 3 to every fort alike; siege.js posted every party centre-first. NOW: NEW `live/src/siegecraft.js`
      (V1208_SIEGECRAFT): 10 DOCTRINES - escalade, gatebreak, breach, towerstorm, bastion, mine, concentric, water, cliff, blockade -
      `styleFor(K, foot)` from the kind's traits (stuff, segMul, towers, flank/star/polygonal, moat/tidal/water, noLadders, noRam,
      unbreachable, concentric/inner wards); `trainFor(K, foot, base, {strength})` reshapes the rank-and-level BASE train (never fewer
      pieces than the base; never a piece the fort makes useless: no towers over water or at a cliff, no onagers at the unbreachable,
      no ladders where noLadders; escalade floor 3 ladder parties; a composite's `foot.elements` adds an onager + a ladder party per two
      inner wards); `facesFor(doctrine)` gives the storm's faces (escalade 3, breach 1, the rest 2); siege.js posts ladder/tower parties
      to the open course nearest each face (old centre-first order when no faces); the herald prints 'THE WAY IN - <DOCTRINE>: ...' with
      the kit. No kind -> the base train exactly. PROVEN: _out/shots_v1208doct/: palisade escalade ram1 lad3 - star fort bastion lad1 ona2
      bal1 (no tower) - wasserburg water ram1 lad1 ona1 bal1 (no tower) - martello cliff ram1 ona2 bal1 (no ladders) - concentric
      line-by-line ram1 lad3 ona2 bal1. selfCheck covers all 10 routes + the never-poorer rule + the composite rule. 12.09/12.10: the
      doctrine should also steer the storm's TIMING (bastion: no storm before the breach; water: nothing before the bridge) and 6c's
      joiner should hand `foot.elements` so the composite sizing fires; 5a's drawbridge states feed the water doctrine.
- [x] 6-cont WIDER KITS DONE (2026-11-13). `forts.json`: **24 parts, 6 materials** (brass, brick, earth, ice, stone, timber x course/gate/
      keep/tower), all 24 GLBs in `<UE>/Saved/AuraModelGen_Downloads/SM_Fort_<Mat>_<Part>/` (the four ice calls reported 'interrupted' at the
      chat but every job finished - checked the folder before deciding; nothing regenerated). `tools/forts_ingest.py` copies + writes.
      BROWSER (RNP_SHOTS_SCRIPT=_out/scene_forts_v1208_kits.js -> _out/shots_v1208kits/): earth@motte, brick@wengcheng, brass@castrum,
      ice@icepalace - **man24 load16 fail0**, kit drawn every time (fk 714..24957; quads painted rubble only). Ice palace reads as a
      white-blue curtain with crazed-ice seams and a timber gate; brass castrum a gold curtain with domed towers and the card's square
      4-tower castrum matching the field. UE side: the importer auto-flagged two ice colour maps as normal maps (pale blue reads like a
      normal map to its heuristic) - reset to TC_Default + sRGB and saved; the game reads the GLB's own textures so it never saw this.
      `KIT_ALIAS` still lends: stone -> rock/obsidian/crystal/glass/salt/bone; timber -> thorn/livingwood/fungus/rope/cloth/paper/cake.
      Singletons (rock, bone, obsidian, crystal, salt ...) are 12.09 budget work.
- [x] 6e CARD WRAP (Douglas, 2026-11-13: "when it composites it should be allowed composite text elements with appropriate wrapping in the
      DXF white background display on the right-side"). V1208_CARD_WRAP + _B in game.js: `wrapCardLines(ctx, text, maxW)` beside
      `ellipsize()`; the plan card reads **`siege.cardLines[]`** (each entry wrapped on its own, the joiner decides where sentences end;
      <= 6 lines) and **`siege.cardFrom`** (the joiner's provenance line, winning over the burning-script line when set); the white box
      grows by 11 px per extra line and the circuits line below shifts with it. No cardLines + a short name = the 12.07 card exactly.
      Proven: still `_out/shots_v1208kits2/08-fort-ice-cardwrap-3lines.png` - 'an ice palace joined to a star fort joined to a tulou' /
      '16 elements: a seat of the Rime' wrapped to 5 lines inside the card, 'joined by the wrights, from three plans' beneath.
- [ ] 6b BEASTS AS SIEGE ENGINES (Douglas, 2026-11-13: "attacking large beasts can damage fortresses like siege weapons … with
      breath or whatever appropriate abilities the monsters have"). Design, grounded in the code that exists:
      * `siege.js` already resolves wall damage through `siege.flights` - an `onager` flight lands on `f.seg` (`seg.hp -= dmg`, breach at
        0: "A BREACH! The wall opens and the rubble makes a ramp") or `f.tower` (`hp -= dmg*1.2`), scaled by `L.wallTake` and
        `siege.planEdge`; the ram does `siege.gate.hp -= ENGINES.ram.rate * strength * L.wallTake * step`. `unbreachable` kinds stay so.
      * `monsterstage.LOOSE` already types each Edge Beast's volley: oculant beam 8 · maulwyrm breath 6 · hoarlevian breath 7 ·
        pyrelisk beam 5 (still) · graveregal arc 6 · uncolossus arc 5. `volleyOf()` fires them at men today.
      * NEW `live/src/beastsiege.js` (additive; MARK V1208_BEAST_SIEGE): when an attacking Edge Beast stands within `reach` of the wall
        and no foe is in reach (or the tactician points it at a stretch, as rams/towers are pointed), its volley becomes a flight of
        `kind: 'beast'` carrying `{ id, style, breath }`; `siege.js` resolves it beside the onager branch with
        `dmg = BEAST_WALL[id] * matter(id, siege.walls.stuff) * L.wallTake * planEdge`:
          beam (oculant, pyrelisk)  -> the segment it faces (the Pyrelisk, still, keeps burning the same course: x1.3 per consecutive hit)
          breath (maulwyrm fire)    -> timber x1.6, earth x0.8, stone x0.6, ice x1.4 (melts); sets `seg.burning` (oil-style smoke, the fire moment)
          breath (hoarlevian frost) -> ice x0 (an ice fort shrugs it off), stone x1.2 (shatter), timber x0.9
          arc (graveregal)          -> a tower first if one is in reach, else the segment
          arc (uncolossus)          -> the GATE, like a ram (`siege.gate.hp -=`), "The Un-Colossus puts its shoulder to the gate."
        BEAST_WALL ~ 0.8-1.4 of `ENGINES.onager.dmg` so one beast is worth one engine, not a battery; a defender's oil / ballista can
        answer it (ballista flights already kill marks on the unit they hit).
      * Collateral (ties to phase 8): a breath that overshoots lands on the nearest civil building in 3 units -> `civil.hp -= dmg`.
      * DAMAGE WIRING (Douglas: "all these attacks obviously need impressive damage calculation wiring"). One table, `live/src/beastdamage.js`
        (V1208_BEAST_DAMAGE), read by beastsiege (walls), by `volleyOf`/melee (men) and by beastfx (the visuals draw what the numbers did):
        ─ against WALLS, per volley, in onager units (`ENGINES.onager.dmg` = 24, reload 6 s, hit .55 => ~2.2 hp/s against a 200-hp fortress
          course, ~90 s to breach). An Edge Beast is one engine and a half, not a battery:
            oculant beam    1.0 x onager, reload 5, hit .9 (a beam does not miss), range 8     -> fortress course ~45 s
            pyrelisk beam   0.8, reload 4, hit 1.0, STILL: x1.3 compounding per consecutive hit on the same course (cap x2.5) -> ~35 s then faster
            maulwyrm breath 1.2, reload 6, hit .85, range 6; MATTER: timber 1.6 / earth .8 / stone .6 / ice 1.4; sets `seg.burning` =
                            +0.4 onager-units/s for 12 s (the oil idiom reversed) -> a stockade course (60 hp) in ~9 s, fortress ~70 s
            hoarlevian breath 1.1, reload 6, hit .85, range 7; MATTER: ice 0 / stone 1.2 (shatter) / timber .9 / earth .7
            graveregal arc  1.4, reload 8, hit .6, towers first (x1.2 as onager), range 6
            uncolossus      the GATE: `ENGINES.ram.rate` (8) x 1.5 per stride in contact, like a ram at strength 1 -> fort gate (95) ~8 s;
                            against a course when no gate: 1.6 x onager per blow, reload 7
          every one of these x `L.dmg` x `L.wallTake` x `siege.planEdge`, exactly as the onager; `unbreachable` kinds take 0; a plan's
          thin spots (planEdge) matter to a breath as to a stone.
        ─ against MEN: today a nest volley kills `frac * men0` (goblin .015, hobgoblin .018, cinder .03) and melee uses `power` (gnoll 1.3,
          ogre 1.5). Edge Beasts get `frac` by LOOSE style: beam .04, breath .06 (cone: hits up to 2 companies in reach, the second at
          half), arc .05, uncolossus contact .08/stride; all x the company's `armsA` mitigation already in `battleContext` (shields vs
          breath .8, vs beam 1.0, vs arc .7). THE TOSS is the melee/contact casualty made visible: `flingMarks` tosses exactly the men
          `killMarks` would have killed - the number is unchanged, the picture is new; a GORE (1 in 6) is one of those men.
        ─ COUNTERS (so a beast is a problem, not a cutscene): a company in `hold` as a braced spearwall (KIND spear/pike arms) halves
          contact casualties and costs the beast `0.6 hp per man it would have tossed`; a ballista flight that hits an Edge Beast does
          `ENGINES.ballista.kill * 40` hp (so ~1 hp a shot; 84-110 hp beasts need the plaza's whole battery or the column's arms);
          oil over the gatehouse burns the uncolossus for `4 * step` like a ram; a breached beast (hp 0) falls as the 12.06 death does.
        ─ COLLATERAL: a breath/arc that overshoots its target by > 2 units lands on the nearest civil building within 3 (`civil.hp -=`
          same onager-units x MATTER) - windmills burn, farmhouses fall, the card says what was lost (phase 8 provides the buildings).
        ─ BOOKKEEPING: `siege.ledger.beast[id] = { wallHp, men, tossed, gored, breaches, gatesBroken }` for the card and the breadcrumb;
          `say()` lines per first event; achievements untouched; nothing saved.
        ─ HARNESS GATES (v1208_harness): maulwyrm vs stockade course breaches < 40 s field time and vs ice never; hoarlevian vs ice 0 hp;
          uncolossus breaks a fort gate < 15 s; one onager still takes ~90 s on a fortress course (unchanged); a 120-man company under
          a colossus stride loses 10 (.08) and 14 are airborne-capped; braced spearwall -> 5 lost and the beast -3 hp; men-only field:
          every number identical to 12.07.
      * VISUALS, TWO TIERS (Douglas: "obviously we need impressive visuals for that, and if lacking please have lesser visuals for
        all the lesser monsters abilities and special attacks … that means against regular troops too"). NEW `live/src/beastfx.js`
        (additive, canvas only, drawn in the flight pass after the bodies, never load-bearing; a `prefersFx()` gate like `prefersModel`):
        TIER 1 - Edge Beasts against walls and men, IMPRESSIVE:
          THE TOSS (Douglas, 2026-11-13, after the Mumakil of the Battle for Middle-earth games, 1 and 2: the beast tramples through a
          company and the ranks go AIRBORNE - soldiers flung in tumbling ballistic arcs, a beat of hang-time, scattered 5-10 man-lengths,
          landing as fallen men; the tusks hook singles skyward. The men's trajectories are what sell the mass.) Ours, generic:
            * when an Edge Beast's body closes on a company (melee contact, or the uncolossus/maulwyrm lunge), `killMarks()` is wrapped by
              `flingMarks(bf, u, n, beast)`: the n marks that die leave as TOSSED MEN - canvas particles with a start at the beast's
              foot-line, a launch angle 35-70 deg away from the beast (and the field's wind), speed scaled by the beast's menTall
              (an 8.4-man colossus throws a man 10 lengths; a 5.5-man pyrelisk 5), gravity, a tumble (the man glyph/sprite rotates
              2-3 turns), a ground shadow that shrinks as he rises, 1.4-2.2 s of flight, and a landing puff; the body then lies as the
              existing fallen-man mark where he landed, not where he stood. One toss in six is a GORE: a single man hooked straight up
              on the beast's facing side (near-vertical arc, higher, longer hang, 2.6 s), the way the tusk-hook read.
            * REFERENCE SHEET (stale analogue - this chat has no live internet; from recollection of the BFME 1/2 Mumak, 2004/2006,
              and the Return of the King Pelennor sequence it quotes; verify against footage when a browsing session has it):
                - the Mumak does not stop to attack: it WALKS THROUGH the formation at a steady pace and the trample IS the attack;
                  men are flung continuously along its path, not in one burst - a wake of bodies, strongest at the forelegs
                - launch: low, forward-and-outward from the legs and tusks, roughly 30-60 deg; the tusk sweep throws SIDEWAYS in a fan,
                  the feet throw FORWARD; bodies reach ~1-1.5 Mumak-heights of apogee at most (so for us 5-8 men), never sky-high
                - hang: a clear beat at the top; they tumble end-over-end (2-3 rotations), limbs loose, no ragdoll jitter - a clean arc
                - distance: ~3-5 Mumak body-lengths from the launch point (our 8.4-man colossus: 6-10 man-lengths; pyrelisk: 4-6)
                - landing: no bounce; a small dust puff; the body stays where it lands - the field after a pass is LITTERED along a line
                - the unit's formation visibly breaks: survivors scatter outward from the path and re-form behind (our 'flinch' beat)
                - sound (audio.js already has the synth idiom): a deep foot-thud per stride, a thin whistle on the thrown men is wrong -
                  use nothing on the men, a crunch on landing is enough; the roar is the beast's volley cue, not the toss's
                - BFME 2 added the trample being stoppable by pikes (the Mumak takes damage walking through pike units): ours - a company
                  in `hold`/braced spearwall halves the toss count and costs the beast hp (`KIND_ATTACK` spear kinds), so there is a
                  counter and the toss is not free
                - what reads as scale is the men's ARCS and the littered line afterwards, far more than the beast's height - this is the
                  companion to the kaiju clause: modest height, enormous consequence
            * `DRAW_MAX`-style cap: at most 14 airborne at once per beast, the rest die in place; nothing airborne blocks or fights.
            * a company that loses >= 25% to a single toss volley takes a one-beat `flinch` (marks sag, the morale line already there);
              the card says "trampled" with the true count. Men-only fields unchanged. Nests: an ogre club gets a one-man toss (Tier 2
              scale, 3 lengths); nothing smaller tosses.
            * harness: a colossus contact on a 120-man company flings 14 marks with landing x beyond the launch by 6-10 units, a pyrelisk
              fewer and shorter; fallen marks are placed at landing; `prefersFx()` off -> plain killMarks exactly as 12.07.
          oculant beam  - a lidless-eye lance: core line + two haloes, heat shimmer along it, a scorch glyph left on the course for 6 s
          pyrelisk beam - still, the same course: the beam thickens per consecutive hit, stone glows cherry then white, sparks fall
          maulwyrm breath - a fire cone (12-16 flame tongues, additive blend), the segment takes `seg.burning` and smokes like oil;
                            on breach the rubble ramp is lit from inside
          hoarlevian breath - a frost cone of crystal motes, the course frosts white, cracks race across stone, shards fall on shatter
          graveregal arc - a hurled grave-slab with a tumbling shadow; the tower it hits sheds masonry (the existing 'slide' line)
          uncolossus arc - the body itself: a two-frame lunge of the sprite toward the gate, the gate shakes (x-jitter 3 frames),
                            dust rings at the foot; on the gate breaking, the doors burst inward
          plus every breach already says 'A BREACH!' - add a rubble burst + a dust column that drifts with the field wind
        TIER 2 - lesser monsters, LESSER visuals, against troops and walls alike (today most nest volleys are the men's generic arc):
          goblin/kobold dart arc (thin, a hiss glyph), hobgoblin spear volley (heavier arc, shield-wall glint on landing),
          boggart curse (a green flicker over the target company, their marks sag for a beat), gnoll lunge (sprite dash + bite flash),
          bugbear morningstar swing (a short heavy arc, a dust puff), beastman cleaver (a red short slash), lizard/troglodyte javelin
          (barbed arc, a splash if into the plaza water), skyreaver dive (the sprite drops from above the field, a wing-shadow first),
          cinder ember spray (orange motes, a brief scorch on timber), rime frost puff (white motes, men slow one beat), wisp light-drain
          (a thin pale thread to the company, their glyphs dim), clerk writ (a paper flutter; the company 'waits for its stamp' one beat),
          ogre club (ground thump rings), wolf pack rush (a wave of dash streaks), construct piston strike, vine lash (a whip arc),
          jelly engulf (a translucent blob slides over the front rank), wraith wail (a grey ring expands, marks flinch)
        Each Tier-2 effect is <= 20 canvas calls, keyed off `KIND_ATTACK[kind].style/glyph` so the data already in monsterstage drives it;
        a kind with no effect falls to the generic arc exactly as today. Harness: a recording ctx draws every id without throwing.
      * Card/log lines through `say(siege, …)`; harness gate: a maulwyrm against a stockade breaches a course in < 40 s of field time,
        against an ice wall never; the uncolossus breaks a fort gate; nothing changes for men-only fields.
- [ ] 6c COMPOSITE CAPITALS (Douglas, 2026-11-13: "complex-composite the fort-types into aggregate forts of up to 32 elements for the
      'constantinople city' level of faction capitals and stuff"). Design, grounded on what exists:
      * `fortcraft` plans are single figures today (even `theodosian`/`doublewall`/`cite`); `fortfoot.footprint()` already returns
        `outer + inner[] + towers[] + gate + keep` and `siege.returns` are per-course, so a footprint made of SEVERAL plans is the same shape.
      * NEW `live/src/fortcomposite.js` (V1208_COMPOSITE, additive): `compose(capitalSpec, seed)` -> one footprint from <= 32 ELEMENTS, each
        `{ plan: <fortcraft id>, at: [dx, dz], rot, scale, role }` with roles: land-wall (a `wall`/`triple` plan run along the land side),
        sea-wall (a `wall` along the water with `water: true`), harbour (a `crossing` chain: `bridgetowers`/`causeway`/`pontoon` as the boom),
        citadel (a `concentric`/`kasbah`/`tower` plan at the high point), palace-ward (an `enclosure`/`castrum` inside), gatehouse-quarter
        (`barbican` plans on the land gates), suburb (ring plans outside the walls, `segMul` low), monastery/tower landmarks (`spire`/`tower`).
        Elements are placed by role on a template per capital kind, de-overlapped by their outlines, and the result's courses carry the
        element's `stuff` (so a brick land wall, a stone citadel and a timber suburb each draw with their own kit - 6's FORTMODELS).
      * TEMPLATES (non-infringing archetypes, by plane family): the triple-walled sea capital (material/reach: land triple wall + sea wall +
        harbour chain + citadel + 2 palace wards + 6 suburbs ≈ 14 elements), the walled river city (brick doublewall + 2 bridgetowers +
        kremlin citadel), the mountain capital (sanseong rings + plateau citadel + 3 gusuku terraces), the island capital (seacitadel + tidal
        causeway + 4 harbour chains), the fantasy seats (icepalace within icewall; darkcitadel within obsidian triple; treecity canopy
        rings; clockwork cog-rings; filingbastion with 8 annexes). Capitals of the five great houses and the Emperor's seat use them;
        `pickFor()` is untouched (nests and towns keep single plans).
      * SIEGE: `siege.js` reads the composite as one `S.foot` (outer = the land wall), with `inner[]` = every other closed element and
        `S.gate` = the main land gate; `planEdge` per element; breaching an outer course exposes the next element's courses (the
        inner-ward physics of 7 is the prerequisite). The card says "the third wall" / "the harbour chain" by element role.
      * SCALE: elements keep the doctrine (a composite is wide, never taller: FORTRESS_WALL unchanged; the citadel's keep is the tallest
        thing a fort has, 1.9 walls, and an Edge Beast still out-tops it).
      * HARNESS: compose() of the sea-capital template yields <= 32 elements, all footprinted, no two outlines overlapping by > 5%,
        exactly one land gate, >= 3 closed inner elements; the 12.07/12.08 single-plan gates unchanged.
      * THE LADDER (Douglas: "only regional or plane-level capital forts [at 32] but … lesser fort composites of 4, 8, 12, 16 and so on
        elements for regional chokepoint forts"). `COMPOSITE_TIERS = { watch: 4, chokepoint: 8, march: 12, seat: 16, provincial: 20,
        regional: 24, plane: 28, imperial: 32 }`; the rank of a place picks its tier: a pass/ford/bridge chokepoint 4-8, a march-lord's
        hold 12, a house Seat 16, a province's chief town 20, the regional capital 24, the plane capital 28, the Emperor's seat 32. Nests,
        towns and ordinary forts stay single plans (pickFor untouched). Element roles per tier: 4 = gate-tower + 2 flank courses + 1
        ward; 8 adds a citadel, a barbican and 2 suburbs; 12 adds a second ring and crossings; 16+ the full capital vocabulary above.
      * THE JOINER (Douglas: "Elegant Siamese-ing of the composite elements, not just crudely stack the forts; that deserves its own logical
        handler"). NEW `live/src/fortjoin.js` (V1208_FORT_JOIN), the one place elements become one organism; `fortcomposite.compose()`
        only CHOOSES and PLACES, `fortjoin.join(elements)` MERGES:
          - shared curtain: where two outlines run within 1.5 units, both courses are replaced by ONE course on the midline, carrying the
            stronger material (`segHp` the max, `stuff` the harder) - no double wall, no slot between
          - seam tower: where two outlines CROSS, a tower is placed at the crossing and the four half-courses meet it (a curtain never
            ends in air)
          - sally-port: an inner element's gate that faces another element becomes a postern between the two wards (gateMul 0.7, no
            portcullis); the composite keeps exactly one MAIN gate on the land side and one WATER gate if there is a sea wall
          - wall-walk continuity: every outer course is reachable from every other along the parapet (the graph of courses is one
            component) - the harness proves it; ladders/towers docking anywhere reach the whole circuit
          - ditch union: moats/ditches of joined elements are unioned, never crossing a shared curtain
          - THE CARD (6e, built): `join()` returns `cardLines[]` and `cardFrom` for the right-pane plan card - one entry per joined
            element phrase ("a castrum joined to a star fort"), one for the tier ("16 elements: a seat of House X"), one for any
            water/citadel note; `cardFrom` = "joined by the wrights, from N plans". The card wraps each entry and grows (V1208_CARD_WRAP);
            the composite's `planToDraw` is the JOINED outline, not the first element's, so the DXF matches the field (6d)
          - terrain fit: an element whose outline falls on water becomes a sea wall there (`water: true`), on a cliff loses its courses
            (the cliff is the wall, `cliff` plans do this alone already)
          - naming: roles survive the join (`course.role = 'land-wall' | 'sea-wall' | 'citadel' | …`) so the siege card can say "the
            citadel wall" and the fort kit can colour by element `stuff`
          - audit: `join()` returns `{ courses, towers, gates, wards, seams, report }`; `report.crude` counts any stack the joiner could
            not resolve (two outlines overlapping > 5% with no shared curtain) - the harness requires 0
      * MAP SYMBOLS (Douglas: "they deserve impressive tiered countryside symbols signifying their presence on the maps").
        `drawMarch()` (game.js:8844) draws every object by one glyph today. NEW `live/src/fortsymbols.js`: a composite's March tile draws
        a TIERED symbol - a 2x2 (8-12), 3x3 (16-24) or 4x4 (28-32) footprint miniature of its joined outline (the real `join()` result
        downscaled, towers as dots, the main gate as a notch, water as a hatched edge), with a crown mark for a capital and the house's
        tincture on the citadel; a 4-element chokepoint draws a single enlarged keep glyph with two flanking ticks. The minimap and the
        MARCHES plate (drawMarchesPlate) use the same miniature at 1 cell. Symbols never cover a road square (the roads route round).
      * ROGUELIKE ANALOGUE (Douglas: "a roguelike screen analog for that other playfield type too"). On the galleries screen
        (`state === 'play'`, deep towns already stand as ⌂ there) a composite fort is a MULTI-ROOM structure: `fortjoin.join()`'s wards
        become rooms, its courses become wall tiles, towers become corner rooms with stairs, the main gate the door, the citadel the
        innermost room holding the writ/plate; the tiered symbol on the galleries map is the same miniature in tile glyphs. Entering it
        is the galleries' siege: the plane's grid-combat rules, room by room, the card naming each ward as it falls.
      * THE LONG-SHOT (Douglas: "unlikely that barbarians and brigands would composite fort but I want a tiny chance that yes they do").
        `COMPOSITE_CHANCE = { house: 1.0 (at its rank), brigands: 0.03, hillclans: 0.04, reavers: 0.03, deserters: 0.02, cinderfolk:
        0.03, rimefolk: 0.03, nests: 0.01 (goblin warrens that grew), beasts: 0 }` - rolled once per place at generation, seeded; when it
        hits, the barbarians' composite is a 4- or 8-tier of THEIR plans (`wagenburg`+`palisade`+`motte` for brigands, `boma` rings for
        hillclans, `warren`+`sich` for a goblin host), the card says "they have built something here", and the chronicle keeps it as a
        named place. Rare enough to be a story when it happens; the harness checks the rate over 2000 seeded places lands in 1-6%.
      * ORDER: after 7 (inner wards) and 6 (kits), since both are what a composite is made of; fortjoin before fortcomposite (the joiner
        is testable on two hand-placed plans before any template exists).
- [x] 7 INNER-WARD PHYSICS (2026-11-13). V1208_INNER_FOOT in siege.js: when the footprint has an inner ring and no V1188 rectangle ward
      was made (29 closed plans: hillfort, zimbabwe, yamajiro, sanseong, pukara, durg, ringfort, broch, gusuku, ziggurat...), the ring's
      courses become `innerReturns` (side 'ifoot'; onagers range them once the outer is open via the staged pool; ladders/towers take
      them), its frontmost course is the inner GATE standing `open` (retOpen honours r.open; the card draws it gold), the garrison and
      the plaza are set inside it, `blockInnerFoot()` mirrors blockFootprint over the ring (a crossing where no course is open is set
      back FACE off), the plaza hold counts only companies with `_innerIn`. `K.concentric` plans keep V1188's rectangle untouched.
      Harness v1208 gate 9 (hillfort): 36 courses, 1 open gate, garrison inside, a crossing company held. POLISH (the trees over the
      rear courses): V1208_COURT_FLOOR in battlefield.js's wire - a cell inside the fort's outline plots the court glyph '·' at the
      ground ink instead of ♣/█/░ texture; outside, and with no footprint, the wire is 12.07's. 12.09: an inner ring's own towers as
      siege.towers; 12.10 §5d puts these wards on the hill.
- [ ] 8 CIVIL BUILDINGS (§4) — only if budget remains after 6
- [x] 9 Harness `tools/v1208_harness.mjs` OK 8 (manifest 24/6; fortmodels + plancard selfChecks; concord 114/117 + aspect + gate/state; open-plan fallback; game.js marks). Bodies 39/39 stay in v1207's gate 7.
- [x] 10 (SEALED 2026-11-13 02:12, receipt _out/release-v12_08.sha256; FULL 1007->723 via V1208_TOOLS_BUNDLE; linecount 2,754,013/4538) Battery (selfcheck / screens / v1207 / v1208) → bump 12.08 (screens.js VERSION + `// V1208_STAMP`, package.json 12.8.0,
      index.html `?v=12.08` ×28) → `linecount.py` → EasyButton → `package_zips.py` (DETACHED, testzip) → electron portable (DETACHED)
      → seal (`_out/v1207/seal_v1207.py` with V='12_08') → breadcrumb `docs/AURA_BREADCRUMB_v12_08.md` → WONDER_HANDOFF_LIVE prepend
- [x] 10b HAND-OFF TO 12.09 (done 2026-11-13: docs/AURA_1209_MIDPOINT.md opened; arcs harness 408/0; see it for 6b/6c/8) (Douglas, 2026-11-13): the moment 12.08 is sealed, open docs/AURA_1209_BRIEF.md and begin it at once -
      the Wolf's Head + Greenwood (folk hero) systems check at Fable 5.1 tier, arc cutscenes with malleable retinue / mount / environment
      over a main action, and the Unmaking death on the overland map as a Dragon's-Lair skeleton. Deferred, not shelved: it is 12.09's
      first work, ahead of the 12.08 carry-overs (6b/6c/6d/civil), which follow it by budget.
- [x] 11 (done 2026-11-13: V1208_PLAYBOOKS in AURA s3-s6 + POLYASSET field note; polyasset 1.38.1 `models plan --forts` -> _out/FORTS_TODO.md 60 cells; WONDER_HANDOFF_LIVE 12.08 stamp) Playbooks: AURA §3 (fortmodels, civil), POLYASSET field note, polyasset `models plan --forts`

## 5. ROADMAP 12.10 - THE GROUND AND THE WATER (Douglas, 2026-11-13, given during 6d; "what doesn't fit, borrow non-infringingly from
those types of games and get it going in 12.10 or so"). Four briefs, one package; 12.09 is the arcs (AURA_1209_BRIEF.md) and comes first.

### 5a. DRAWBRIDGES AND WATER MOATS (Douglas: "don't forget drawbridges and impassable water moats, of greatly varying forms and
sometimes with a river into the moat of varying config")
WHAT EXISTS: fortcraft plans carry DITCH and WATER layers (`moat: true` on wasserburg, crannog, sich, polygonal, kremlin...; `ditch:
true` on ~20 more), and fieldminimap draws PD.ditch/PD.water - but the FIELD has no moat physics and no drawbridge: a company walks
over the painted water. `river.js` has a real crossing model (ford/bridge, wading, bank-holding, the planes' water laws).
DESIGN (additive, V1210_MOAT):
  * `live/src/moat.js`: `layMoat(bf, S, plan)` -> `S.moat = { rings: [{pts, w, kind: 'wet'|'dry'|'tidal'|'slag'|'ice'}], bridge:
    {x, z, w, state: 'down'|'rising'|'up'|'broken', hp, hp0, raiseTime}, feed: {river: bool, inlet: {x,z}, outlet: {x,z}} | null }`.
    FORMS from the plan's own WATER/DITCH geometry (fortfoot.outlinesOf on the WATER layer): a full ring (wasserburg), a ring with a
    causeway (crannog), one straight front moat (the kremlin's river face), a double moat (polygonal: wet outer, dry caponier
    inner), a lake all round (sich: the island), a tidal flat (tidal: dry at the start, flooding on the river's `tidal` clock).
    RIVER-FED: when `bf.river` exists and the fort stands within 10 units of its course, the moat is fed: the inlet is where the
    course meets the ring, the outlet opposite; a fed moat is 'wet' whatever the plan says, takes the river's `laws.kind` (ice on
    Rime: fordable anywhere, heavy horse goes through; slag on Ember: no ford, the bridge is basalt), and its level follows the
    tide/flood. Unfed moats are the plan's: dry ditch = a slope penalty (pace x0.6, ladders need +1 s), wet = IMPASSABLE except at
    the bridge (a company ordered across slews to the bridge, the way river.js slews to a crossing).
  * THE DRAWBRIDGE: `S.moat.bridge` at the main gate. States: down (the attacker's way in: the ram works the gate across it), rising
    (the garrison raises it over `raiseTime` 6 s when a company comes within 4 units - once, at the start; a company ON the bridge
    as it rises is tipped into the water, river.js's `swung` idiom), up (the gate is unreachable: no ram; onagers can shoot the
    bridge's chains - `bridge.hp`, 1.2 onager-units - to drop it; a dropped bridge is 'broken' and stays down), broken. A siege
    tower cannot cross a wet moat (the engine refuses: "the tower would founder"); ladders can at a dry ditch only. Fascines: an
    attacking company ordered onto a dry ditch fills a 4-unit stretch in 20 s (a `S.moat.fills[]` entry) and the ground is passable
    there - the classic counter, and the long way round.
  * THE CARD (6d): moat rings in the minimap's water blue (tidal: sand, slag: ember red, ice: white-blue), the bridge as a bar
    across the gate notch (gold down / grey up / red broken), the inlet/outlet as the river's own stroke entering the ring, fills
    as hatched stubs. fieldminimap draws the same.
  * KITS: a 'bank' part exists in PART_TALL; a moat edge draws as the wallpaint water quad (12.07) under the kit - no new mesh.
  * HARNESS: a wasserburg's company cannot reach the wall off the bridge; raising tips a company; a shot bridge drops; a fed moat
    on Rime is ice; a crannog's causeway is the only dry way; 2000 seeded forts: ~35% carry a moat of some form (the plans say so).

### 5b. RELIEF - THE GROUND IS NOT FLAT (Douglas: "hitherto the landforms have been almost flat; get serious about steep hills and
steep mountains, but always with the geodesic survey logic: only if their overland terrain type justifies steepness - mountains, a
pass - so a sense of the surrounding terrain out to NxN informs the battlespace"; "less-steep in all the possible tiers and
configurations, escarpments and full geological variation, always making in-universe sense; the exotic terrain should have its
exotic physics")
WHAT EXISTS: battleground.js samples the REAL March tiles bilinearly at 3 units/league (REACH_GROUND h: water .09 ... hills .68,
mountain .91), and over a geodesy March reads the plane's three sheets continuously (V1175); `reliefScale` from GEODESY.reliefOf
multiplies into battlefield's `g.relief`; `slopeFactor()` slows a company uphill (grade x0.9, floor .45) and quickens it down
(cap 1.25); `terrainPace` for rock/water/mire. WHY FLAT: the sampler sees only the leagues under the field, h is squeezed to .22-.91
by the tile table, and relief is one scalar per plane - a battle IN the mountains and one on the plains differ by ~0.2 h.
DESIGN (additive, V1210_SURVEY):
  * `live/src/survey.js`: `survey(march, cx, cy, N = 7)` reads the NxN leagues round the battle square (N odd, 5-9 by stage) and
    returns `{ tier, steep, aspect, escarp, pass, valley, ridgeDir, water, says }`:
      tier     flat | rolling | hilly | mountainous | alpine, from the share of hills/mountain tiles in the window and the
               geodesy's local gradient (sheets differenced over the window) - a plains square ringed by mountains is a VALLEY
               FLOOR (flat with high horizon walls), a mountain square among mountains is ALPINE, a hills square between two
               mountain rows is a PASS (steep sides, a saddle along ridgeDir), a lone hills tile is a knoll
      steep    0..1 the relief multiplier the field uses: flat .35, rolling .7, hilly 1.3, mountainous 2.2, alpine 3.0; a pass
               adds .5 on the flanks and 0 along the saddle; an escarpment (one half of the window high, one low, a sharp
               geodesy step) is a single cliff line across the field with a 1-2 h drop over 4 units
      aspect   which way the ground falls (toward the sea/water/the lower half): the field's z axis is laid so the defender
               holds the high side when the plan says 'contour'/'cliff'/'promontory' (hillfort on its hill, promontory on its neck)
  * battleground.js: `reachGround` reads `survey()` and multiplies h's spread about .45 by `steep`, adds the escarpment step, and
    clamps to 0..1 only AFTER (so a mountain field really stands 2-3 man-heights per 10 units). The old path stays for a March
    without a survey (fallback = 12.07's ground).
  * GEOLOGY (the tiers and forms, in-universe): downs (rounded, verdure), karst (towers and sinks, stone planes), basalt steps
    (Ember: terraces, the escarpment is a lava front), moraine (Rime: boulder ridges, the ice sheet's edge), dune seas (Salt:
    the ridges MOVE with the tide clock), the Cog's cut terraces (engineered: every slope a ramp or a stair), Umbra's folds that
    are steeper than they look (conviction: a company that believes the slope is gentle paces it gentle), the Void's ground that
    is not there past the field's edge (a cliff all round, nothing below), Bureau's graded embankments (Form G-4). Each is a
    GEODESY op already (OPS: downs/karst/...) - survey picks the op from the plane and the tier picks the amplitude.
  * EXOTIC PHYSICS on exotic ground (farther.js's farLaw + the planes' laws, as river.js did for water): Rime heavy gravity -
    uphill costs double, a fall from an escarpment kills; Ember updraft - missiles from a height carry +40% not +20%; Umbra -
    the slope is as steep as the company believes (morale < .5: twice as steep); Nodes - the ground re-rolls height at the
    arcana's pulse (a hill is not where it was 30 s ago; cover is a gamble); Cog - the stairs: no slope penalty at all, but a
    company off the stair is on a 1.0 grade; Salt - dunes shift under a halted company (it drifts 1 unit/20 s downslope).
  * RENDER: battlefield's relief is already continuous; the skyline, the ground quads and the kit's `S.foot` heights read `ground.at`
    - a fort on a hill stands on it (curtain bases follow the slope; the keep on the crown). Fog of the valley floor; a cliff face
    paints as the rock quad with a shadow band.
  * HARNESS: a battle on a mountain square among mountains has max(h)-min(h) >= 1.6 x a plains square's; a pass has a saddle;
    a valley floor is flat with a horizon >= .7; an escarpment is one step not many; every plane's op is reached; 12.07's ground
    is byte-identical with the survey off.

### 5c. HILL TACTICS (Douglas: "the same Total War math of classic tactics - harder to walk uphill, whether attacks are more effective
or not, all those nuances from Medieval Total War 1 and 2 and out up to Rome Total War 1"; "borrow non-infringingly")
WHAT EXISTS: `slopeFactor` (pace only). Nothing reads height into the fight.
DESIGN (additive, V1210_HILL_TACTICS, our own names and numbers; the IDEAS are the genre's commons: height is pace, reach, momentum
and morale):
  * PACE: uphill a company walks at (1 - grade x 1.2), floor .35, and RUNS at (1 - grade x 1.8) - a charge uphill arrives as a
    walk; downhill x1.2 cap 1.35. Fatigue (`u.wind` 0..1): running uphill spends wind 3x; a winded company (< .3) fights at .8
    and cannot charge - the classic "they are blown". Wind recovers at rest 1/40 s.
  * THE CHARGE: a charge's impact (MELEE.charge bonus) x (1 + downhill grade x 2) and x (1 - uphill grade x 2.5, floor .2): horse
    coming downhill into infantry is the hammer; horse charging uphill into a spearwall is the anvil's. The 'braced spearwall'
    rule (6b) halves a downhill charge too.
  * MISSILES: range x (1 + (hShooter - hTarget) x 0.6) and the reverse; shooters on a wall or hill out-range the same bows below;
    a volley DOWNHILL hits +15%, UPHILL -15% (the arc is flatter and the target's front is foreshortened).
  * MELEE: the higher company strikes with +10% per .3 h of difference (cap +25%), the lower defends at -10%; a company pushed
    downhill backward (its ax/az slide) breaks sooner (morale -.1 per push).
  * MORALE: holding high ground +.15 morale (the Total War "we hold the hill" idea); fighting uphill -.1; a company that sees
    its line below it in the valley broken loses less (it is not 'surrounded' by what it looks down on).
  * THE AI (fieldschools.js): the defender forms on the crown and does not come down; the attacker seeks the flank with the
    gentlest grade (survey's `aspect`), shooters seek height first; a pass is held at the saddle with the flanks above.
  * UI: the unit card says 'uphill of them' / 'downhill' / 'the high ground'; the field paints a thin contour band every .15 h
    so the player SEES the slope; the minimap and the plan card shade height.
  * HARNESS: the same two companies, one 1.2 h above the other: the higher wins 70%+ of 200 seeded fights; a charge downhill
    kills 1.8x a flat charge; an uphill run arrives winded; with the survey off every number is 12.07's.

### 5d. COMPOSITES ON THE HILL (Douglas: "composite fort types use real physical logic how their units are wrapped around a strong
hill position")
Ties 6c to 5b: `fortjoin.join(elements, ground)` takes the survey'd ground. The CITADEL element goes on the crown (max h within the
footprint), the wards step DOWN the slope in order of rank (each lower ward's curtain follows the contour band .15-.2 h below the
one above: Edinburgh's rock, Carcassonne's lices, a Dzong's stacked courts, a hill-town's girdle walls), the main gate on the
GENTLEST aspect (the only face horse could come up), posterns on the steep faces, no curtain crosses an escarpment (the cliff IS
the wall there: the promontory rule, 'cliff: true' elements own that face), the suburbs at the foot. On flat ground `join()` does
the Siamese merge of 6c unchanged; on a hill the merge is CONTOURED: shared curtains run along the contour, seam towers at the
spurs. The tiered map symbol (6c) adds a hachure ring when the composite stands on a hill.
  * THE REFERENCE SHEET (Douglas: "use stale internet examples from the middle ages all over the world, and in classical and older
    times too"; from recollection, no live internet - every name here is a real place to look up, none of their names is used in
    the game; the game's forts keep their own names and numbers):
      - MEDIEVAL, EUROPE: Edinburgh (castle rock: citadel on the crag, the town down the tail of the ridge - the 'crag and tail'
        form), Carcassonne (double curtain with the lices between, the lower wall following the slope), Dover (Norman keep on
        the summit, concentric curtains stepped down, Saxon/Roman works kept inside), Krak des Chevaliers (spur castle:
        inner ward on the crest, outer on the slope, the steep faces unwalled but for a glacis), Marksburg and the Rhine spur
        castles (long and narrow along the ridge, gate at the low end), Castel del Monte's hill crown, Mont-Saint-Michel
        (tidal rock: abbey at the top, town wrapping the slope, walls at the waterline), Carreg Cennen (cliff on one face,
        wall on three), Montsegur (Cathar pog: one ward on the summit, the slope the defence), Conwy (two wards along a rock
        ridge, the town wall running down to the river)
      - MEDIEVAL, BEYOND EUROPE: a Japanese yamashiro (Takeda-era mountain castles: baileys cut as terraces down the ridge,
        dry moats across the saddles, the honmaru on the peak; Himeji's later hirayamajiro wraps the hill with spiralling
        baileys), a Bhutanese/Tibetan dzong (stacked courts on a spur above the river junction), Kumbhalgarh (the great wall
        following every ridge of the massif round the hill-top citadel), Chittorgarh and the Rajput hill forts (a plateau's
        rim walled where the cliff fails), Sigiriya (rock citadel, walled terraces, moated base - older), Great Zimbabwe's Hill
        Complex (dry-stone enclosures threaded among the boulders of the kopje, the Great Enclosure below), the Ethiopian
        amba (a flat-topped mountain whose cliff is the wall and one path the gate), Korean sanseong (the whole mountain
        ridge walled along the crest, the valley within), Chinese mountain passes (Juyongguan: walls climbing both flanks of
        the pass from a gate-fort on the floor), Van Castle and Hasankeyf (rock-cut citadels on cliffs above the river), the
        Andean pukara and Sacsayhuaman (zigzag terrace walls stepped up the hill - the salients are the slope's own)
      - CLASSICAL AND OLDER: the Greek acropolis (Athens, Mycenae, Tiryns: the citadel on the rock, the lower town walled where
        the rock lets it; Mycenae's Lion Gate on the gentlest approach), Pergamon's terraced city, Masada (plateau rim with a
        casemate wall, the snake path the only way), Maiden Castle and the British multivallate hill forts (ramparts and
        ditches following the contour, entrances funnelled through outworks), Hattusa (walls over ridge and ravine, gates at the
        passes between), the Sardinian nuraghe on a knoll, the Hallstatt/La Tene hill forts (Heuneburg on its river bluff),
        Monte Alban (a flattened hilltop, platforms at the rim), the Cadbury-type refortified hills, the Iron Age Nordic
        fornborgar on rocky islets and hilltops (walls only across the saddles and the gentle faces), Dun Aonghasa (cliff-edge
        ring: three walls landward, the sea cliff seaward)
    THE LESSONS the joiner takes from all of them, as rules: the cliff is a wall (never duplicate it); the crown holds the
    citadel; curtains follow contours; gates go on the gentlest face and are funnelled; saddles and necks get the thickest
    work (ditch + bank + wall) because that is where the attacker can stand level; a long ridge is walled along its crest with
    the valley inside (sanseong), a short crag is wrapped in rings (Edinburgh, Dover); terraces are both ward and glacis.
  * THE LESSER TIERS (Douglas: "this goes for the less powerful tiers too, like barbarians with only 2 composite chained forts,
    but they were smart about doing this versus a hill configuration with 2 peaks etc"). A 2-element composite is not two forts
    stacked: `join()` reads the survey the same way at every tier. TWIN PEAKS -> one element on each crown and the saddle between
    walled (a bank + ditch across the neck, a gate in it: the fornborg/hill-fort idiom), the two linked by a wall-walk along the
    saddle's crest; ONE PEAK + SPUR -> the hold on the peak, the outwork on the spur covering the approach, a ditch across the
    spur's neck (Krak's form at a brigand's scale); A RIDGE -> the two elements at the ridge's ends with a crest wall between
    (a small sanseong); A KNOLL BY WATER -> the hold on the knoll, the second element a bank enclosing the landing; FLAT ->
    6c's Siamese merge. Brigands' wagenburg + palisade on twin peaks is therefore two palisades on the crowns and the wagons
    chained across the saddle. The tier changes the materials and the count, never the intelligence: the joiner's hill rules
    are the same for a 2-element brigand pair and a 32-element imperial seat.
    Harness: a 2-element composite on a twin-peak survey puts one element per crown and the gate on the saddle's bank; on a
    spur, the outwork is on the spur and the ditch across its neck; on flat ground the pair merges as 6c. Harness: a composite on a mountain
square has its keep at max h, every ward's mean h strictly decreasing outward, the gate on the face with the smallest grade.

### 5e. THE ROGUELIKE'S FIELD - CORRIDORS AS CANYONS (Douglas: "total war battles on a roguelike should take into account the narrow
passageways, almost like coral reef or cavernous in their 3D thinking, and the forts would use the choke points; the nearby
corridor walls should be heights in the total war map, nearby-sense")
WHAT EXISTS: `planeGround(world, cx, cy)` already samples the plane's floor/rock tiles at 1 unit/tile round the fight, rock
reading as ridge (PLANE_ROCK.h, softened for lone blocks and breakable cairns) and floor as the killing ground - but the rock
stands as a low ridge (h <= ~.8 before the field's relief), the field's extent ignores the room's shape, and a siege places its
fort on the field's midline whatever the corridors do.
DESIGN (additive, V1210_CANYON): the plane battle's `survey()` is the ROOM SURVEY - the NxN tiles (N = the field's extent, so
'nearby' is literally the walls the player can see from the fight): rock with rock behind it is a CANYON WALL, 2.5-4 h tall
(a true cliff: impassable, un-climbable, a shadow at its foot; the exotic planes' rock takes the plane's op - Ember's glassy
basalt, Rime's blue ice walls, Umbra's walls that are closer than they look), rock one tile thick is a FIN (a reef wall: 1.2 h,
climbable at a scramble, archers on top), a lone block is the KNOLL it already is, a breakable cairn stays low. The FLOOR keeps
its gentle relief; a corridor narrower than 6 tiles is a DEFILE (one company's front: the river.js 'one pairing on the bridge'
frontage rule applies on dry land), a room is an ARENA, a corridor opening into a room is a MOUTH.
  * COMBAT in the canyon: the frontage rule at defiles; missiles cannot shoot through a wall (line of sight against the rock
    mask - fieldcraft's existing cover reads it); a company in a defile cannot be flanked; a company on a fin shoots down
    (5c's height rules apply with the fin's h); cavalry cannot charge in a defile narrower than 4 tiles; a MOUTH is where the
    defender forms (the AI holds the mouth with spears, shooters on the fins behind).
  * FORTS at the chokepoints: a plane siege's `S.foot` is PLACED by the survey, not on the midline - the plan's main gate goes
    in the defile's mouth, its curtain runs wall-to-wall across the corridor (a corridor fort is a WALL plan (limes/greatwall/
    'triple') clipped to the rock, with the canyon walls as its flanks: the cliff-is-a-wall rule of 5d), a room's fort takes
    the room's shape (a ring plan in a round chamber, a castrum in a square one, clipped to the floor), a two-mouth room gets
    a gate at each mouth (the castrum's 4 gates reduced to the ways in), and a composite (6c) on a plane chains one element
    per chamber with the corridors between them walled as the saddle is on a hill (5d's lesser-tier logic: the galleries'
    multi-room analogue IS this, the same join()). The 3D field draws the canyon walls as the kit's rock material (the 'rock'
    alias of stone until a rock kit exists) so the fort and the canyon read as one stone.
  * The reef/cavern THINKING in 3D: overhangs where rock sits above floor in the plane's secret layer (a ledge a company can
    stand on, 1.5 h), pillars (lone rock in a room: cover and a sightline blocker, the knoll made tall), the camera's ceiling
    (the plane battle's sky is the cavern roof: dark, with the plane's fumes), and the field's extent clipped to the room so
    the minimap and the plan card (6d) show the actual chamber outline with the fort inside it.
  * HARNESS: a fight in a 4-tile corridor has frontage 1; a fort placed there has its gate in the mouth and both curtain ends
    on rock; a round chamber gets a ring plan; canyon walls read h >= 2.5 where rock is 2+ deep and <= 1.2 where it is a fin;
    no missile crosses rock; survey off = planeGround as 12.07.
  * CONNECTIVITY (Douglas: "with the complexity of the roguelike surface you would not create disjoint spaces on that map EXCEPT
    where there really is justification one-to-one for it"). The survey's rock mask is read AS IS: the field's walkable floor is
    one connected component wherever the plane's own tiles are connected across the window, and it is disjoint ONLY where the
    tiles themselves are - a sealed side chamber on the plane map is a sealed side chamber on the field (visible over its wall,
    unreachable), never one the field invented. Smoothing, fins, overhangs and the fort's placement may NOT close a corridor
    the plane leaves open (the join()'d curtain across a defile keeps its gate; a wall-to-wall curtain is a gate-wall, never a
    plug), and may not open one the plane keeps shut. The field's extent is clipped to the component the fight is in plus what
    is seen over the walls. Harness: flood-fill the walkable field vs flood-fill the plane's floor tiles in the same window -
    the component count and each component's tile-set match one-to-one; every fort placed leaves the plane's connectivity intact.

ORDER for 12.10: 5b survey + relief (the ground everything else stands on) -> 5c tactics -> 5a moats (needs the ground's water)
-> 5d composites on the hill (needs 6c built in 12.09/12.10) -> 5e the roguelike's canyons (the same survey, the plane's tiles).
The additive rule throughout: survey off = 12.07's field exactly.

## 1b. What phase 2-4 found (2026-11-13)
- manifest 13 -> **27 bodies**; gate 7 **38/39** (the one gap is the plural row `kobolds`, which resolves to goblin.glb by kind).
- `tools/models_fetch.py` ID_MAP needed the short kind names (`SM_Gloam`, `SM_Lizard`, `SM_Sky`, `SM_Cinder`, `SM_Rime`); both spellings now map.
- THE KAIJU CLAUSE. Douglas suddenly pictured a museum-grade Fable hobgoblin, lamellar gleaming, fifty wall-heights tall, filing
  its taxes over the palisade. Fair fear; the fix is doctrine, not vibes: `live/src/scaledoctrine.js` (V1208_SCALE) is the ONE place a
  height lives - a man 1.6 units; walls stockade/fort/fortress = 1.0/1.38/1.88 men; bands in fortress walls: nest 0.4-2, **edge 2-4.5**
  ("the largest things on the field, modestly"), curtain <= 1, tower <= 1.6, gate <= 1.5, **keep <= 1.9** (so every beast out-tops it),
  civil <= 1.5. 12.06's Edge statures max(12, hp/5) = 17-22 men (6-10 walls) were kaiju; mediated to pyrelisk 5.5 / oculant 6 /
  graveregal 6 / maulwyrm 7 / hoarlevian 7.5 / uncolossus 8.4 men, order kept. `monsterstage.cast()` reads it (fallback and body
  agree, no size pop); `tools/models_scale_check.mjs` writes `live/polyasset/models/scale.json`; polyasset **1.38.0** `models scale`
  runs the game's doctrine (or default bands for a game without one). The doctrine's own selfCheck caught my first keep band (2.2 > 2.0).
- Browser (`_out/scene_models_v1208.js`, stills `_out/shots_v1208/`): gnolls model-yes tall 1.6; Oculant Tyrant **6 men = 3.2 walls**,
  model-yes, 2 loaded 0 failed, `_modelsDrawn` 15,125. Looked at: a textured eye-tyrant looming over its purple ranks - big, not absurd;
  gnoll squads in armour along a gord palisade. Polish items for later: squad bodies overlap tightly (spread them), the Edge wing still
  draws its rank bars under the body (12.06 inheritance).
- Pitfall re-hit: inline multi-line `python -c` under cmd silently does nothing. Graft files. Always.

## 2. Rules that bit in 12.07 (do not relearn)
Python graft files only (never PowerShell `Get-Content -Raw`); shell clock is 120 s → run packagers/builders detached and poll;
`zipfile.testzip()` every zip; browser-proof WebGL via `RNP_SHOTS_SCRIPT`; `selfCheck()` returns `problems[]`; count DISTINCT bodies;
Fable "service at capacity" is transient — retry after the queue drains, never regenerate an accepted one.

## 3. FORT DIVERSITY AUDIT — the checklist to run against `fortcraft.FORTIFICATIONS` (127 plans, 112 kinds)
Non-infringing = generic architectural archetypes and their real historical names; no named franchise fortresses.
Historical, by region/era — each should exist as its own plan or be a deliberate alias:
  prehistoric/ancient: hillfort (univallate/multivallate), promontory fort, broch, dun, crannog, ringwork, oppidum, Mycenaean cyclopean
  citadel, Egyptian mud-brick fortress with buttressed walls, Assyrian rectangular walled camp, Great-Wall-type linear wall with towers
  classical: Roman marching camp (playing-card plan), castrum, limes watchtower line, acropolis citadel, Hellenistic polygonal walls
  medieval Europe: motte-and-bailey, ringwork, shell keep, square Norman keep, concentric castle, enceinte with round towers,
  tower house / peel tower, bastle, Welsh-style gatehouse-dominant, zwinger double wall, bergfried hill castle, water castle (moated)
  Islamic/Africa/Asia: kasbah/ksar, ribat, Ottoman star-bastioned fort, Indian hill fort with chhatri bastions, Chinese walled city with
  barbican and corner towers, tulou (round and square), Japanese castle with stone base (ishigaki) and tiered tenshu, gusuku (Okinawan
  curved walls), Korean sanseong mountain fortress, Sahelian tata, Great Zimbabwe-style drystone enclosure, Māori pā (terraced palisades)
  gunpowder: trace italienne / star fort (bastioned, 4–6 points), Vauban-style with ravelins and glacis, Martello tower, coastal battery,
  Sébastopol-style earthwork redoubt, blockhouse, stockade fort (frontier), fieldwork with abatis, polygonal fort (19th c.), Maginot-type
  bunker line (open plan), pillbox cluster
Fictional archetypes (generic): floating ring keep, crystal spire citadel, bone palisade, living-root wall, ice wall with carved galleries,
  bridge-fortress spanning a chasm, cliff-hewn hold, undercroft/underground warren, void-anchored bastion, salt-pan causeway fort,
  clockwork gear-wall, kiln-fired brick ziggurat, bureau counting-house fort (this game's Bureau plane)
For each: does a plan exist? is it REACHABLE by `pickFor` at some stage/family? does its DXF carry the distinguishing geometry
(e.g. star fort = ≥4 bastion salients; motte = inner ring on a mound + outer bailey; tulou = closed ring with ONE gate)? Write the table.

## 4. CIVIL BUILDINGS (phase 3, budget-gated)
New `live/src/civilstage.js`: noncombatant props placed off the lanes (never inside `fortfoot` nor a return band), destructible by
stray volleys/rams (`hp`, collapse to a rubble sprite, never blocks after collapse). Per plane family, in-universe:
  material/reach: windmill, farmhouse, barn, dovecote, roadside shrine · caverns/under: fungus drying racks, ore cribs, lamp-posts
  verdant: beehives, treehouse granary · fire/kiln: brick kiln, charcoal clamp, forge shed · frost: ice-house, fish-drying frames
  salt: salt pans, evaporation sheds · cog: gear-house, pump tower · bureau: counting-house, archive, toll booth · void/shadow: lantern
  cairns, hush-shrines · gilded: tithe-barn, gilt wayside chapel · seal: wax-works, seal-tower
Each a Fable mesh (`generate_model_from_text`, 4–8k faces, bottom pivot) drawn through the same sprite-cache idiom; a 2D fallback glyph.

## 5. RUNBOOK (resume here)
```
retry: generate_model_from_text SM_Clerk, SM_Beast (cards in _out/MODELS_TODO.md), convert_to_fbx=False
cd /d "D:\DPS Phaser Projects\Rider Of The Nine Planes"
python tools\models_fetch.py --from-aura && python tools\models_ingest.py
node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs          # gate 7 -> 39/39
then §1 steps 4..11
```
