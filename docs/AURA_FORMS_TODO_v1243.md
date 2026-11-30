# Aura: the bodies the house forms stand in for (12.43)

12.43 casts every plane monster on a Total War field as its own body (V1243_EVERY_BEAST). Aura AI's 66 models (Fable 5.1 / Tripo, ingested by `tools/models_fetch.py --from-aura` and `tools/models_ingest.py`) cover the Edge Beasts and 21 creature kinds. For the shapes Aura never made, `live/src/beastforms.js` builds a house form from the polyasset forms shelf. It then finishes that form with sculpted masses, a skin map, fur on the mammals and baked occlusion, and colours it from the monster's own card, using the same ramp as Aura's bodies.

**Measured in the page** (`_out/claude-v1243/beast_tour.js`, stills in `_out/claude-v1243/shots5/`):

- Colour treatment matches. Mean saturation is 0.40 for Aura's bodies and 0.32 for the forms; mean luminance is 97 and 94.
- The winged forms (roc, drake, bat) and the insects hold up beside Aura's bodies at field scale.
- The round-bodied mammals and the frog still read as simpler animals than Aura's sculpts: a round torso, tube legs and a small head.
- The faithful fix is Aura's own generation, with the same pipeline and the same ingest. A registered builder wins over a manifest row of the same id (`monstermodels.load` consults the builders first; checked 2026-11-19). So ingest each GLB under the plain kind name in the second column (`bear`, `boar`, ...), then change that body's row in `beastforms.BODIES` from the form to the plain id with `src: 'aura'`. That is a one-line edit per body, and `beastforms.RULES` and `POOLS` name the form ids, so they would take the same rename.

The cards (one body each, neutral pose, standing, head toward +z, feet at 0, no rider, no base, about 30k triangles like the creature set):

| form id (today) | ingest as | stands in for | prompt card |
|---|---|---|---|
| form-bear | bear | glacierborn, cave bears, mauling beasts | a massive wild bear, shaggy fur in clumps, heavy shoulders and head, standing on four legs |
| form-boar | boar | green mauler, war hogs | a huge wild boar with bristled back ridge, long curved tusks, muddy hide |
| form-rat | rat | gloam rat, vault rats | a giant rat the size of a dog, matted fur, long naked tail, hunched |
| form-greatcat | greatcat | sabre, lynx, lions | a great sabre-toothed cat, lean muscular body, long tail, crouching to spring |
| form-stag | stag | harts, elk of the rime | a great stag with spreading antlers, thick neck ruff |
| form-horse | horse | kelpies, fell steeds (riderless) | a wild warhorse, riderless, mane and tail flowing |
| form-cow | cow | aurochs, bulls of the planes | an aurochs, massive forward-curving horns, heavy dewlap |
| form-elephant | elephant | behemoths, mammoths | a woolly mammoth, long curved tusks, shaggy hair |
| form-frog | frog | fen biters, toads | a giant warty toad, wide mouth, crouched on thick legs |
| form-serpent | serpent | deep crawlers, worms, eels on land | a giant serpent coiled to strike, heavy scaled body |
| form-fish | fish | shiverfish, sharks of the sky-seas | a large predatory fish with spined fins, as if swimming through air |
| form-beetle | beetle | slag crawlers, scorpions, crabs | a giant armoured beetle, segmented plates, six legs, mandibles |
| form-bee | bee | ember wasps, moths | a giant wasp, striped abdomen, translucent wings, stinger |
| form-owl | owl | the owl kin | a great horned owl, wings folded, standing on talons |
| form-roc | roc | ravens, hawks, rocs | a giant raven-like bird of prey, wings half folded |
| form-drake | drake | wyrlings, folio drakes | a young dragon, four legs and leathery wings, long tail |
| form-batbeast | batbeast | sworn bats, dusk bats | a giant bat on four limbs, leathery wings folded |
| form-griffon | griffon | griffons | an eagle-headed lion with folded wings |

Douglas sends them when he chooses. Nothing is uploaded by an agent.
