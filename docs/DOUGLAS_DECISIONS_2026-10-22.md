# Douglas's decisions, 2026-10-22 (asked by Claude as multiple-choice ledger sets)

Douglas, before the sets: "it felt like, the game's development dodged out of having total war battles from small raid
armies on the map, and maybe its because that feature is NOT broken BUT the raid armies are relatively small and we just
haven't amped up higher Tiers of nominal red armies and orange armies trolling around. also this would mean green armies
would scale up with feudal rank AND the size of your holdings AND the jealousy of the houses. Note that the other houses
should be gunning for you fairly soon if you took the bait and crowned Emperor at the earliest point in the game, it
shouldbe Risky to do it" — then: "go ahead and form multiple choice question sets that force me to answer ledger
questions for a moment".

## Armies (docs/ARMY_SIZE_SCHEME.md §4, settled)

| Question | Answer |
|---|---|
| §4.1 a great house's army | **900 × √power** (strongest at the start ~5,800; top late ~81,000) |
| §4.2 the unit sizes | **Accept the table** as proposed (changeable later in unittypes.js) |
| §4.3 nest men per point | **"1d3 randomness between these three tiers and a super unlucky rare 4th tier of 40+3d8 per point"**: each nest rolls 1d3 for 5, 8 or 15 men a point; **1 nest in 50** is the fourth tier, 40 + 3d8 men a point |
| When a map army is a field battle | **Above ~200 men** opens the Total War field; below stays the road clash |
| Red (house) and orange (outlaw/warp) tiers | **Five tiers: warband ~50–150, raid ~200–600, host ~1,000–3,000, army ~4,000–12,000, great host 15,000+** (only houses that big), unlocked by the house's power and its jealousy of the rider |
| Green armies | scale with **rank, holdings, and the houses' jealousy: allies rally when you are threatened**, up to what rank and holdings can feed |
| An early Emperor | **a coalition host within 1–2 seasons**: the houses that did not back him combine and a great host marches on his lands; the less he holds, the sooner |

## Sieges and nests

| Question | Answer |
|---|---|
| Nest siege scale | **The nest's own men**; the rider brings the column and companies he has with him, not the whole house |
| Assault carry-rate | **Siege clock 600 s** (was 300) |

## The rest of the ledger

| Question | Answer |
|---|---|
| The deed table (3/8/12/30) | **Rescale to today's board** |
| Can the rider be a woman | **Yes, chosen at the start**; the address, patents and chronicle follow it |
| polyitch -opus, the sound test fallback, the thoroughfare wavs | **"blend this in a way that we get maximum functionality by the fastest route. use full-sense of d:\polyitch and in fact get rid of that directory so that the known good directory is the only source of truth, but only after fully mining the opus/ogg developments. in a way that breaks nothing"** |
| How D:\polyitch goes | **Zip it to a dated archive beside the canonical tool, then delete it**, on its own command line for Douglas to approve, only after the merge is verified (both builds work; nothing references the old path) |
