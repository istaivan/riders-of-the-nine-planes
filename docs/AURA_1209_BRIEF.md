# AURA 12.09 BRIEF — "The Wolf's Head and the Greenwood" (banked 2026-11-13, during 12.08)

*Douglas: "for 12.09 let's do everything we are now doing plus a systems-level check that only Fable 5.1 tier could possibly do on
the Wolf's Head and the Robin Hood arcs. For those arcs we want cutscenes for the plot points that customize the visual element of
what the composition of the retinue is, what horse type they are riding out of the 96, and the environmental variation of where they
are. These malleable elements supplement a main action type for each cutscene. Also this is needed for the death when the Unmaking
overtakes the rider on the overland map — a little like one of the skeleton deaths in Dragon's Lair when Dirk dies and is a skeleton."*

## 0. Timing (Douglas, 2026-11-13): DEFERRED TO 12.09, BEGUN IMMEDIATELY AFTER 12.08 SHIPS
Not a someday list. The moment 12.08's receipt is sealed and its breadcrumb written, the next session opens THIS file and starts at §5
step 1. Nothing here is touched before the 12.08 ship, so 12.08 stays small enough to ship on budget.

## 0b. Carry-over
Everything 12.08 ships plus everything it banks as briefs (6b beasts-as-siege-engines + THE TOSS + visual tiers + damage wiring;
6c composite forts with the Siamese joiner, tiered map symbols, roguelike analogue, barbarian long-shot; 6d right-pane↔field
concordance; wider fort kits; civil buildings). Read `docs/AURA_1208_MIDPOINT.md` first; whatever is still `- [ ]` there is 12.09's.

## 1. The two arcs as they stand (facts from the code)
- `live/src/outlaw.js` (V1198_WOLFS_HEAD): the choice, the flight, the Accusers (`MAX_ACCUSERS 5`, `KIND wronged/rival/engineer`),
  the term (`TERMS short 4 / middle 8 / long 12` seasons, `TERM_CUT .25` per Accuser dealt), redemption fines, `RUINOUS_NET 9`.
- The Robin Hood arc IS the folk-hero line in the same module: `folkHero(a)`, `ballad(a)`, `BALLAD = { season 1, field 3, accuser 4,
  endowed 2 }` — the ballad grows by seasons outlawed, fields won, Accusers dealt with, towns endowed (V1204 gate endow).
- Hooks in game.js: `OUTLAW.outlawed()` shuts halls (14844), stops lawful friends riding to a wolf's head (49843), a spent shrine keeps
  the head (8637, V1199_HUNT). No cutscene is attached to any of these beats today.
- Cutscenes are beats: `this.cutscene = { beat, scene, coda }` (`showCutscene(beat)`, `openStairCard`); drawn by the cutscene painter;
  `thread.shown[beat]` guards once-only. There is no per-rider visual composition in any scene.
- The Unmaking death on the overland map: a message ("The Unmaking takes another league behind you", 7088) and `riderFallsInBattle()`;
  no scene at all. The flipbook `unmaking-edge` exists (2756).
- Mounts: `data.js MOUNTS` carries 113 ids today (Douglas says 96 — audit the live count and the retired ones first; the brief binds
  to "every mount in MOUNTS", whatever the number).

## 2. The systems-level check (Fable 5.1 tier)
`tools/v1209_arcs_harness.mjs` drives a headless Game (domstub + pressKey, as v1208_errand_harness does) through BOTH arcs end to end,
on 3 seeds × 3 mounts × 3 planes:
- Wolf's Head: the choice → flight → each Accuser kind met and dealt with (every KIND) → term shortened by TERM_CUT each → redemption
  by fine AND by term served AND by ruin; halls shut while outlawed; a lawful friend never rides; the chronicle has every stamp.
- Greenwood (folk hero): ballad accrues by every BALLAD source; the endowed-town line (V1204) raises it; the ballad changes what towns
  say at the gate and what the Bench writes (V1197); a folk hero who is ALSO a wolf's head is handled (both flags) without contradiction.
- Cross-system: the outlaw's party composition is what the cutscene draws (no phantom companions), the mount is the one ridden, the
  plane is the one stood on; a save/reload mid-arc changes no state (as v1177 proved for politics).
- The harness fails on any "shown" beat whose scene drew nothing (a blank cutscene is a bug, not a style).

## 3. Cutscenes with malleable composition
NEW `live/src/arcscenes.js` (V1209_ARC_SCENES, additive; the existing `cutscene` beats untouched):
- A scene = MAIN ACTION + three MALLEABLES:
  * action (one per plot point): `the-choice` (the Bill read at the gate), `the-flight` (riding out under the wall by night),
    `the-accuser` (one of the three KINDs confronted), `the-greenwood` (the first ballad: a fire, the company, the first verse),
    `the-endowment` (gold left at a town gate at dawn), `the-redemption` (the fine paid / the term served: the gate opens),
    `the-ruin` (RUINOUS_NET: the head on the pike), `the-unmaking` (section 4).
  * retinue: drawn from `g.party` as it IS - count, jobs (lord / chirurgeon / clerk / … by `job`), each with their 12.06 figure or
    12.07 Fable body (monstermodels for creatures that ride with you), the lead at the left stirrup, the dead absent.
  * mount: the rider's `MOUNTS` entry - its silhouette class (horse / dray / lizard / construct / aether…), arcana colour, glyph; a
    per-mount body if `polyasset/models` has one (12.09 generates the mount kit: one body per silhouette class first, then per mount
    as budget allows - "out of the 96", every one must at least have its class and colour right).
  * environment: the plane family (`PLANES`), the terrain tile stood on (`terrainTile`), the season, day/night, the weather of the
    March, and nearby features (a town's walls in the fort kit, the Unmaking's edge as the `unmaking-edge` flipbook).
- Composition rules: the action owns the camera and the beat timing; the malleables fill the slots the action defines (the-flight
  has "rider + mount + N companions under a wall"; the wall is the fort kit of the town just left). No scene may draw a companion,
  mount or ground that the save does not hold.
- Visual grade: 12.06's lit-volume painter + 12.07/12.08's Fable bodies, composed on one canvas; each scene is 3-5 beats with the
  house's synth cues. Harness: a recording ctx draws every action × 4 party sizes × 6 mount classes × 9 plane families without a throw
  and with > N draw calls (not blank).

## 4. The Unmaking death (Dragon's Lair skeleton, after Dirk)
- Trigger: the rider's square is unmade (`tiles[y][x] === 'unmade'` reaching the rider, or hp 0 to the Unmaking's bite).
- The scene (action `the-unmaking`): the rider and mount stand; the pink-white edge (`#ff7ad9`, the game's Unmaking colour) sweeps in;
  a flash; for ~0.8 s the rider and mount are drawn as a SKELETON in the same pose (the lit-volume painter's silhouette, bone-white
  with dark joints, a flicker at 12 Hz as the old laserdisc did), the retinue's skeletons a beat behind; then they crumble to a
  scatter of bone glyphs that the Unmaking's edge takes; cut to black; the death card. Comic-grim, over in 3 s, skippable.
- Malleables apply: the retinue count, the mount's silhouette class (a dray's skeleton is not a horse's), the plane's ground.
- Save/chronicle: "The Unmaking took <rider> and <mount> at <place>, with <n> companions."

## 5. Order
<!-- V1209_PROGRESS 2026-11-13: 1 audit DONE (96) · 2 harness DONE (408/0) · 3 actions DONE · 4 malleables DONE · 5 the Unmaking DONE ·
     6 mount kit bodies OPEN · 7 wiring DONE · 8 harness green DONE · 9 carry-overs OPEN · 10 ship OPEN. State: docs/AURA_1209_MIDPOINT.md -->
1 audit MOUNTS (count, silhouette classes) → 2 arcs harness (fails first, on the blank beats) → 3 arcscenes.js actions with painter
stubs → 4 malleables (retinue, mount, environment) → 5 the Unmaking death → 6 mount kit bodies by class → 7 wire the beats into
outlaw.js's plot points → 8 harness green → 9 the 12.08 carry-overs by budget → 10 ship.
