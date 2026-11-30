# CLAUDE BREADCRUMB — v9.56 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_50.md`. Version step 9.50 → 9.56 (+0.06:
agents, met in town Inns; one mission rule for both sides).

## 1. AGENTS (`live/src/agents.js`, new, pure)

Douglas: "all the major agents and spies" of Shogun and Medieval Total War,
Civ, Call to Power and Test of Time, "met in Inns in the towns, just like in
8-bit and 16-bit nintendo"; and the wonders and caravans to come must call
ONE shared mission function, for the player's agents and a rival's alike.

Eight classes in the Nine Planes' own words. The borrowed role is shown in
small type on the Inn plate, so the lineage is legible without breaking the
fiction:

| class | after | mission |
|---|---|---|
| Watcher | spy · shinobi · Civ spy | set eyes in their household |
| Knife | assassin · geisha · ninja | remove one of their captains |
| Envoy | emissary · diplomat · lawyer | court their favour; carry terms of truce |
| Confessor | bishop · monk · televangelist | sway the town toward you |
| Factor | merchant · corporate branch | open a counting-house |
| Saboteur | eco-saboteur · ninja | burn a season of their works |
| Warden | metsuke · inquisitor · counter-spy | hunt the agents set on you |
| Courier | caravan · freight | see a train home: **held back** until caravans exist |

**The one mission rule** (`missionOdds` / `runMission`) reads the same five
things for any sender: skill, the target's wardens, the target's regard
(it helps only the soft missions), how deep the agent already is, and the
mission's difficulty. Odds stay within 5–92%. A failure may be caught, more
often against more wardens, and a caught agent is lost and named. Skill grows
with success, and depth grows with each watch.

## 2. The Inn

The Inn's door (`town.js` SERVICES) now opens a plate, an 8/16-bit inn
window with a double frame and square corners:
- **B, a bed:** the old `restAtInn`, unchanged.
- **At the back tables:** 2–4 agents, seeded by town and season. The same
  faces come back within a season; new ones arrive the next. Seats and
  capitals draw knives and saboteurs, and a famous rider is approached by
  better people.
- **Your agents:** ENTER cycles each one's orders through what *this* town
  allows: the house that holds it, or the town itself.

Hiring costs a fee, and a wage is paid each season. An unpaid agent leaves.

## 3. The season (`agentsSeason`, in `sinewsSeason`)

Wages are paid first, then every errand you set, then at most two rival
errands at you (`RIVAL_ERRANDS_A_SEASON`, the most hostile houses first).
Every roll is privately seeded, so the board's rng is untouched.

- **Watch** finally WRITES `spiesOn`. `disclosureOn` had read it since long
  before anything wrote it, so a watcher now raises what you can see of a
  hostile house's season (measured 0 → 2).
- **Remove** costs them a captain and power. **Court** and **truce** raise
  favour and set grievances aside. **Sway** banks regard, paid when you
  next ride into that town (`paySwayBank`). **Trade** pays coin each
  season. **Sabotage** cuts power and chest. A caught knife or saboteur
  makes them blame you.
- Theirs at you: eyes (their next agent goes in deeper), a fire in your
  stores, a knife for one of your muster (or a wound in the party), an
  envoy's charm. Your hunting wardens are the wardens their odds face.

## 4. Save

`serializeRun` gains `agents`, `spiesOn`, `swayBank` and `innHired`, all
additive and optional. An older save restores an empty roster with no eyes.

## 5. Proof

`tools/agents_harness.mjs` (new, in the battery): the door; the plate drawn;
hire (fee, the face leaves the table); orders aimed at the holding house; a
watcher writing `spiesOn` (disclosure 0 → 2); an unpaid agent leaving;
hostile houses reaching you (32 lines in 36 seasons with every house
hostile, after the cap); the save. Photographs: `_out/claude-v956/shots-inn/`.

## 6. Next

Procedural wonders and the physical caravans. The Courier and a wonder's
rare faction-wide proof (`PROOF_CAP_WONDER`) both wait on them, and wonders
call `runMission` for the sabotage, relic races and escorts Douglas
described. Then WP4 rivals roster in the save, WP3 hall door, WP7 `mu_*`,
WP8 sky, relief.
