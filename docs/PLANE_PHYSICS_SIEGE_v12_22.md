# Plane physics in the siege — what the lore already says, what 12.22 built, and the SOON (Claude Opus 5.5, 2026-11-14)

*Douglas, 2026-11-14: "decide what moats are filled with other-than-water when the plane is exotic, consider all the fantasy stuff for the
terrain ... would people make different fort decisions based on the magic system, lets get that full rationalisation wiring both
directions between rest of the game and the total war battles"; "especially the weird purple roguelike planes, are their physics weird
and stuff what does our lore Already Say about that and then from there decide fort geometry variations"; "come up with the altered
siege engines and stuff too then (either now or as a SOON)". This doc is the rationalisation; ROADMAP V1222_SOON_PLANE_SIEGE points here.*

## 1. What the lore already says (read in the code, 2026-11-14)
- **Every plane has PLANAR TRAITS** (`data.js` GRAVITY / TIMEFLOW / MAGIC_TRAIT / MORPHIC, `traitsFor(plane)`; the Nine their own, the Outer
  Eighteen share six families, the Farther ring nine), plus a LEY strength 0..5:
  - gravity: normal "a stride is worth a stride" · light "you carry further" · heavy "the plane pulls" · subjective "down is a matter of conviction"
  - time: normal · swift "the plane moves twice for each move of yours" · slow "everything here is late" · erratic "does not keep its appointments"
  - magic: normal · enhanced "the air itself wants to burn" · impeded "like shouting underwater" · wild "nobody, including the plane, knows"
  - morphic: alterable "ordinary stone" · static "does not consent to be rearranged" · highly "the walls are suggestions. Charge them."
- **The siege already reads them** (`siege.planeLaws`): light gravity carries stones x1.45 and softer; heavy x0.7 and harder, so the
  onagers are hauled close; subjective gravity makes a stone fall "only as truly as its crew believes"; swift/slow/erratic time scale
  reloads; wild magic transmutes 6 % of stones in flight; a static plane's walls take x0.6; a highly morphic plane's take x1.25 and
  REGROW; the Ember and the Kilns' ash falls upward (fire pots ride it); the Bureau and the Gilded require Form S-9 per engine.
- **Every plane has a FLUID below its sea** (`geodesy.FLUIDS`, `fluidOf`): water (Material, Verdant), molten glass (Ember, Cog), the
  still (Rime, Salt), light-drinking water (Umbra), thin water / quicksilver (Bureau, Gilded, the void: the Hush, the Standing Chord,
  the Between), raw arcana (the Aetheric Nodes: "do not drink it"), slag-melt (the Kilns), black water (Caverns, the Seal, the
  Undermost); the Farther ring's tide, slurry, the blow (wind pooled until it would hold a hull), ichor, leaf-water.
- **The weird purple planes** are the aether/void family: the Hush ("No sound carries. Your own hoofbeats arrive a moment after you
  do."), the Standing Chord ("One note, held since before there were planes"), the Between ("There is no floor. You have simply agreed
  there is, and so has the horse.") - light gravity, erratic time, WILD magic, HIGHLY morphic, ley 5, quicksilver; and the Aetheric
  Nodes - light, swift, wild, highly morphic, ley 4, raw arcana pooled in the low ground.

## 2. Built in 12.22 (gated, `tools/v1222_harness.mjs`)
- **V1222_MOAT_FLUIDS** (`fortwater.MOAT_FLUIDS`): a moat fills with its PLANE's fluid - molten glass burns the men in it (3 % a second)
  and is filled with stone, not fascines (x2); quicksilver is walked on slowly and must be bridged (fascines float, x2); raw arcana
  harms (1.5 %/s); the blow throws men back (pace 0.3) and needs weighted nets (x3); slurry is half earth already (x0.5); the still,
  black water, ichor, the tide, leaf-water each their own pace and fill; the card quotes the fluid's own lore line.
- **The morphic trait decides the digging**: a STATIC plane is not dug - no leat, no cut ditch, no sap, no undermining, no mine (the
  card: "THE PLANE DOES NOT CONSENT TO BE DUG"); a HIGHLY MORPHIC plane heals a filled course open after 30 s unworked.
- **V1222_MAGIC_SITING**: where Essence is enhanced (+0.3) or wild (+0.5), the fort's seat values a crest between the approach and the
  plaza (12.17 already shadows a blast behind a crest to x0.4). MEASURED: in this game a crest masks only if it rises above a man's eye
  (1.4 height units), so the term decides seats only on big relief and near-even heights; on the test hill-and-ridge field the hill
  still won on the wild Nodes.

## 3. SOON - the rest, decided (V1222_SOON_PLANE_SIEGE)
### 3a. Fort geometry by the traits (fortconform + fortcraft, read through `traitsFor`)
- **Heavy gravity**: lower, thicker walls (segHp x1.2, towers -1), the seat weights height x1.3 (a climb under heavy gravity is dearer:
  slopeFactor x gravity), glacis rather than tall curtains.
- **Light gravity**: taller, thinner walls (segHp x0.85, towers +1, roofed against flyers), deeper concentric works (the stones carry
  x1.45: depth is the defence), height worth less (x0.7) - a climb is cheap.
- **Subjective gravity** ("down is a matter of conviction"): the CONVICTION HILL - the fort's ground is as high as its garrison believes;
  the slope's charge and reach advantage goes to the side with the higher morale (fieldcraft.chargeFactor reads conviction), and the
  seat prefers the ground the garrison's morale makes the summit. The Shadow and the Seal, the Chainworks, the Ossuary, the Gilt.
- **Erratic time**: walls built in staggered courses that are not all "now" - one course in four is out of phase each 20 s (it neither
  takes nor gives damage); towers fire on erratic reloads already.
- **Static**: no conforming hug (the walls do not bend to the ground), square plans keep their square; no digging (built).
- **Highly morphic**: the hug sways twice as far (the walls are suggestions; they follow the ground more), walls regrow (built), and
  a breach may close (a filled course reopens - built; a breach knits at 1 hp/s while no company stands in it).
- **Ley**: at ley 4-5 the seat values a LEY NEXUS above height (the essence income; Palladium's ley lines are already in data.js), and
  the fort's towers draw on it (a node-fed tower reloads x0.8).
- **The void and the Between** ("there is no floor"): forts there FLOAT - the free class's no-conforming already; their moat is the
  void itself (quicksilver over nothing): a company that falls into it is lost, not slowed - ladders and towers need a BRIDGE first.

### 3b. Altered siege engines by plane (siegeworks + planeLaws)
- **Ember/Kilns (the ash falls upward)**: fire-pot throwers become the main engine (range x1.3 on the updraft, already loft); the
  bombard is barred where molten glass lies near (powder cooks off); sappers cannot mine under molten glass (the gallery floods with it).
- **Rime (static, heavy, impeded)**: no mines, no saps (nothing is dug); the trebuchet and the bore are the siege; ice ramps instead of
  fascines (a company builds a ramp of brine-ice over the still: fill x0.7 but melts in swift time).
- **Bureau/Gilded (Form S-9)**: every new engine needs its permit (built for all engines via laws.permit); the mine needs TWO stamps.
- **Umbra/Caverns (light-drinking water, black water)**: the crow and the ladders are the siege - a company in the inkwater moat cannot
  be seen from the wall (towers do not shoot into it: maskedUnits treats inkwater as cover).
- **The Nodes and the void (wild, light, ley)**: wild magic transmutes the new stones too (built: transmute applies to any `loose`);
  a "node-ram" - an engine of raw arcana that breaches by unmaking (ley 4+): breach rate x2, 10 % chance a turn it unmakes its crew.
- **Gale/Spume (the blow)**: sails on the towers (a siege tower rolls x1.5 with the wind), kites for the crow (lifts from twice the
  distance); the blow-moat needs weighted nets (built: fill x3).
- **Marrow/Ossuary (ichor)**: bone-rams that do not tire (the ram's crew loses no strength); the ichor moat clings (pace 0.4, built).
- **Countermining** (all dug planes): the garrison's own sappers dig toward a mine they hear; if they meet it before it is fired, the
  mine is lost (a 40 % chance per mine, more on slow time - they hear longer). Henry V's Harfleur again: Macmorris's "the enemy is dig
  himself four yard under the countermines".
- **The latrine-chute pivot** (Chateau Gaillard, 1204): a few men up a garderobe chute open a gate from within - a once-a-siege
  contingency for a fort whose plan has a garderobe (fortcraft detail), slow and small, but it opens the gate without the ram.

### 3c. Both directions: the game and the battles
- **Game -> battle (exists or built)**: the March square's height (geodesy) is the field's ground; the plane's traits are the siege's
  laws; its fluid the moat's; the fort's kind its siting; the house's means its train (extraTrain).
- **Battle -> game (SOON)**: a siege's damage PERSISTS on the March - breaches, filled courses, saps and blown mines stay on that
  town's walls (TOWNWALLS stage damage) until the wrights mend them over seasons (wrightsSeason already grows works); the next siege of
  that town opens with them. A town taken by mining loses a wall stage. The rival AI chooses where to raise a fort on the March by the
  SAME siting scores (fortsiting + plane traits + magic shadow + ley) - `wrights.rivalFortChoice` reads `fortconform.scoreOf`.
- **The magic both ways**: a plane where Essence is wild makes the Great Game's houses build fewer, deeper forts on crests (rivalFortChoice
  weights the shadow); a house that lost a siege to a blast relocates its next fort behind a ridge (the house remembers).

## 4. The siege pivots (V1222_SIEGE_CONTINGENCY, built) and where they come from
Pour through any breach; climb another company's parked tower or its ladders; the gate when it is down; a found postern; spread the
press; wait by the work instead of pushing at stone; drop a moot climb; a click at a foe inside routed in, then resumed. Sources
consulted (2026-11-14, web; accounts disagree in detail and are marked so in the harness lines):
- Jerusalem 1099: Godfrey's tower, its wattle screen turned into a bridge; who was first over is disputed (the Gesta: Lethold and
  Engelbert; others Ludolf of Tournai); a gate was then opened - [Siege of Jerusalem (1099)](https://military-history.fandom.com/wiki/Siege_of_Jerusalem_(1099)), [worldhistory.org](https://worldhistory.org/article/1254), [history.com](https://www.history.com/this-day-in-history/jerusalem-captured-in-first-crusade).
- Badajoz 1812: the breaches failed, the diversionary escalades of the castle (Picton) and San Vicente got in - [Siege of Badajoz (1812)](https://en.wikipedia.org/wiki/Siege_of_Badajoz_(1812)), [historyofwar.org](https://www.historyofwar.org/articles/siege_badajoz_3rd.html).
- Constantinople 1453: the Kerkoporta postern left open (Dukas; disputed by modern historians) - [historyofwar.org](https://www.historyofwar.org/articles/battles_constantinople1453.html), [turkiyetoday.com](https://www.turkiyetoday.com/culture/kerkoporta-gate-myth-debunked-in-conquest-of-istanbul-3202100).
- Chateau Gaillard 1204: the outer ward undermined; a few men up a latrine chute into the chapel opened the middle bailey - [stormthecastle.com](https://stormthecastle.com/medievalcastles/essays/the-siege-of-chateau-gaillard.htm).
- Total War players on the failure modes this handler avoids - units blobbing at ladder bases, stuck at gates, not leaving towers; the
  cure they use is to spread across entry points (ideas only) - [CA forum: how to fix siege battles](https://community.creative-assembly.com/total-war/total-war-warhammer/forums/10-battles/threads/6010-suggestion-how-to-fix-siege-battles?page=1), [Steam: WH3 gate/ladder pathing](https://steamcommunity.com/app/1142710/discussions/0/4298194451988049070).
- Mining: Harfleur 1415 in Shakespeare's Henry V (III.ii, Captain Macmorris and Fluellen on "the mines" and "the countermines"), public domain.
