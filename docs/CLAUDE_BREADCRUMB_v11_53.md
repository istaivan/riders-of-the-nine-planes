# CLAUDE BREADCRUMB — v11.53: The Ground

**Date:** 2026-10-21 · **Agent:** Claude (Fable 5.1, session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_52.md`

## The brief

The 11.50 plan's third stage: "six to twelve more things that are unique formational locales that have to do with exotic terrain or geologic formations that would suggest distinct total war maps … for that to conform to the geodetic profile of the various planes, also the fact of fighting on a shoreline … and also the exotic cases per-plane for all the planes in the game." Plus the first of the 20%'s fixes, measured in 11.52 and applied here.

## The locales (`live/src/locales.js`; `_out/graft_game_locales_v1153.py`)

The great field already stood on the real March square (`battleground.reachGround`, a sampler `at(x, z) → {h, water, wood, road}`). A locale is a **formation composed over that ground**: its own heightfield at the field's extent (x −30..30, z −36..36, a cell a unit), blended two thirds formation to one third real ground, so a ford on hilly country is a ford in a defile.

- **Twelve formations:** a mountain pass, a ridge, a defile (one company wide; void in its floor), a river bend (an oxbow, three banks), a shoreline (sea on the east flank, beach, dunes), a mesa (one ramp), a crater (rim over bowl), a scree slope, a salt flat (numbers and nerve only), a causeway through the marsh, a terraced hill, a sinkhole (void in the middle).
- **Picked per square:** by the tiles within two of it (hills, mountain, sand, swamp, water, forest…) and the plane family's geodetic profile (`PROFILES`: the Ember's craters and fissures, the Rime's shelves and crevasses, the Salt's dead shore, the Caverns' roofed halls, the Nodes' pieces, the Cog's brass terraces, the Bureau's filing-steps, the Umbral Reach's reflected ground), seeded by the square. A battle on a plane keeps its own room.
- **The plane's laws on ground** (`groundLaws`): heavy gravity makes every climb steeper and tiring; light gravity lets horse leap a defile; subjective gravity holds a company with conviction on a cliff face and slides one without; erratic time runs the far half of the field slow; a highly morphic plane's ground drifts (the hill moves, and says so); the Caverns and the Under have a roof of stalactites; the Nodes and the Void are in pieces (step off one and there is nothing); the Salt's shore is where the tide went out.
- **Polyasset need, not brag:** every formation is minted as **one NDC rank-3 cube** (`live/polyasset/locales/locales.ndc`, locale × z × x, 12 × 73 × 61 f32, 214 KB) with a PNG contact-sheet twin drawn from the DECODED cube (`tools/gen_locales.mjs`), and the field reads its heights from the cube when it has loaded (bilinear), from the recipe when it has not; the harness proves cube and recipe agree within f32. One file for twelve heightfields, prior mints parked under `_out/locales-prior/`.
- **Measured and fixed on the way:** `hashStr` (FNV-1a scaled by 2³²) gave 0.559, 0.555, 0.552… for `locale:0..7`, so every weighted pick landed near 0.55 of its pool and the Salt never reached its shoreline; a finalising mix fixed it, and the same hash in `fortcraft.pickFor` got the same mix. The drift's offset now starts at zero. The polyasset decoders bind to `window` under the test DOM, so the lookups try `window` first.
- **Proof:** `tools/locales_harness.mjs` (6). **Shots:** `_out/shots-v1153/` (a crater on the Steppe, a causeway on the Rime, a salt flat under the Caverns' roof).

## The 20%: the Surveyor's re-filing is zero-sum (`_out/graft_escheat_zero_sum_v1153.py`)

11.52 attributed the runaway house to `GreatGame.escheat` paying every taker +2 power a parcel and charging the loser nothing, so land churned every turn at a low allowance and the smallest receiver was paid every turn. Two knobs: the taker's +2 is the loser's −2, and a house receives escheated land only while it stays within the allowance after receiving. **Measured, 200 real background ticks:** seed 1151 top house 1,937 → 320 against a median of 25 → 31; seed 2026 1,966 → 39 against 29 → 32. The world harness's shape invariants hold in the battery. Still open for 11.55: the player's lord paid each tick while `ascent.power` stands still; the Great Field's size-blind melee.

## For 11.54 (the next asset-heavy version), from Douglas's notes this session

- **Battlefield spellcraft:** company casters cast today (`casterTick`), but every shape gets the same fireball and no sound is wired to the live field, though `cast-fire/frost/storm/light/dark/heal` synths exist (audio.js 946–966); the ten retinue traditions (`retinuemagic.js`) never reach the field and every caster's card says "battle magi". 11.54: shape through the rider's surge painters, the arcana's synth on landing, a gather before the cast, the tradition deciding the working and the card's name.
- **Units look like themselves:** `spriteranks.specOf` gives every archetype its own hands, armour and mount, but house-battle wings have no job words (foot and levy both fall to sword-and-heater) and a figure is a handful of pixels, so all read as infantry. 11.54: silhouette-level distinctions, a job word per wing, the archetype's glyph on the standard.
- **Class icons in the 2D panes:** FF1–3-style tiny icons per archetype, wing kind and tradition, minted as one SLD sprite ledger with a PNG twin; the Company pane, the muster, the unit cards and the ledgers read it.
- **Surcoats with arms:** figures wear the tinctures (tabard, pavise, saddle-cloth) but never the charge; `livery.charge` is a slot nothing fills, and `heraldry.drawArms` renders any coat at any size. 11.54: the arms on the heater and the pavise, the coat on the lord's own and the horse, the livery pattern across the rank and file, baked per house into the atlas, and **the cloth moving**: stretch with the stride, a travelling ripple by the plane's wind, a fold at the three-quarter facing, the standard in the same wind.
- **The walls from the plan** and **engines as sprites** as announced in 11.51.
- **Music (SOON, noted, not done):** the 500 MB cap stopped the catalogue at 70 tracks. MP3 bytes do not shrink; Opus from the masters at 80–96 kbps is the realistic 3–5×; the structural answer is hosting the catalogue (an R2 bucket, or the Internet Archive, both of which serve direct URLs with CORS; not SoundCloud or the streaming services, whose terms forbid it) with the title track in the zip and `MusicManager` falling back to local files. Owned by `MUSIC_CONVERSION_PLAYBOOK`; measure the 70 tracks first.

## Two harnesses the busier board broke (measured, fixed in the harnesses) V1153_HARNESS_BOARD

The first battery (`_out/battery-v1153-pre-harness`, 130/2) failed `culture_harness` §11 and `ridersex_harness` §5. Traced with preloads that wrap the board's methods (`scratch wrap_witness.mjs`, `wrap_identity.mjs`): neither was a defect in the game.
- **ridersex §5:** the test captured `lords[0]` as its friend, then ran a seize; `consolidate` REPLACES the lords array and had removed that house from the board (`guild_whitwicket → bureau_whitcombe` as first non-player), so the friend it set to favour 9 was no longer a lord and could not send. The test now reads its friend off the live board.
- **culture §11:** the customs docket is capped (`DOCKET_KEEP`, 40); at the cap a witness is a push and a shift, so "the docket grew by one" is false exactly when the board has witnessed forty transfers, which the zero-sum board reaches by that point. The witness itself was right (`how: 'writ'`); the test now tells the new entry by identity.
- **Seen on the way, for 11.55:** a fissioned house's name stacks its suffix every generation ("The Whithorne Directorate, the cadet branch, the cadet branch, the cadet branch"); `consolidate`'s cadet naming should name the second cadet "the younger branch" or number them.

## V1153_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 by `tools/ship.sh 11.53`. Battery `_out/battery-v1153` 132 ok / 0 not (the first run, kept as `-pre-harness`, 130/2: two harness assumptions the busier board broke, culture §11 at the docket's cap and ridersex §5's stale friend; both read the live board now). Probe `11.53.0`; receipt `_out/release-v11_53.sha256`. Nothing uploaded; the root stayed ASCII. (V1153_RELEASE_RECEIPT)
