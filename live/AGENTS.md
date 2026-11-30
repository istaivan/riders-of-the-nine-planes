# AGENTS.md — Riders of the Nine Planes

<!-- DIRECTORY_NAMES_ASCII_REQUIRED_20261020 -->
**DIRECTORY NAMES ARE MANDATORY PLAIN-ENGLISH ASCII.** Douglas has repeatedly
prohibited partially kanji or other mixed-script folder names. This applies to
every directory an agent creates directly or through a tool, including scratch,
cache, profile, probe and generated-output folders. Configure the paths before
launching tools and check for unexpected directories afterward. Preserve all
contents and references when correcting an existing name; never delete or
overwrite a build. See the mandatory rule at the top of the Migration Batching,
Electron Desktop and Meta-Muse-Wonder playbooks (local and shared copies).


> **⚠ ADDITIVE PHILOSOPHY (project-wide working rule — honor this above convenience):**
> This project is built by ADDING, not subtracting. When a request asks to reduce,
> tone down, or "make less prominent" a feature, achieve it by ADJUSTING (probabilities,
> weights, frequency, gating, visibility, tuning) — NOT by deleting the underlying
> content, systems, data, or code. Existing features, flavor, and content stay in the
> codebase even when dialed down to a light touch.
> **Large deletions require explicit user instruction.** Do not remove modules, data
> tables, mechanics, assets, or substantial code blocks unless the USER explicitly asks
> for that removal. If a goal seems to call for gutting something, prefer a
> frequency/visibility knob and leave the content intact.
> Example already applied: the corporatism/Guild bureaucracy was made "very lightly
> present" by lowering how often it surfaces in `buildOrdeal()` (approachable trainers
> are the strong default), while ALL bureaucracy + endorsement content remains in
> `/src/bureaucracy.js`.

> **⛔ KEEP-FOREVER (packaging):** NEVER delete or overwrite a prior version's
> build artifacts — `*-itch.zip`, `*_FULL.zip`, `*_ARCHIVE_FULL.zip`, frozen reference trees, batch
> notes. Packaging is ADDITIVE: a new version writes a new filename beside the
> old ones. `tools/package_zips.py` refuses to overwrite without `--force`.
> (Enshrined after `rm -f …-v0_*.zip` destroyed the shipped v0.75/0.80/0.84.)
> This is the packaging half of the additive philosophy above.

> **📏 LINE COUNT (every version):** `../ROADMAP.md` carries a breakdown by
> programming language with grand totals, at the TOP, between
> `<!-- LINECOUNT:START -->` and `<!-- LINECOUNT:END -->`. Regenerate it with
> `python tools/linecount.py` as the last step before packaging — the packager
> runs it automatically and refuses to build if the block is stale. It always
> goes in the same spot; never move it, never hand-edit it.

> **✅ THE CHECKS, AND WHAT EACH ONE IS BLIND TO (v3.30).** Run all five before
> packaging. Each exists because the one before it missed something real:
>
> ```
> python tools/verify_js.py            parse as MODULES + this.x() resolves + NAME IN SCOPE
> python tools/scope_check.py --self-test   proves the scope check catches the v3.26 bug
> node --import ./tools/register_hooks.mjs tools/selfcheck.mjs        every module's own selfCheck()
> node --import ./tools/register_hooks.mjs tools/exit_harness.mjs     every way OFF a plane, every prompt
> node --import ./tools/register_hooks.mjs tools/screens_harness.mjs  every full page opens, draws, closes
> node --import ./tools/register_hooks.mjs tools/world_harness.mjs    the Great Game's history holds shape
> node --import ./tools/register_hooks.mjs tools/save_harness.mjs      the journey survives being put down
> node tools/stall_harness.mjs                                        the two historic freezes stay fixed
> node --import ./tools/register_hooks.mjs tools/shape_audit.mjs       nothing declared twice, nothing hiding behind a brace
> node --import ./tools/register_hooks.mjs tools/ordinance_parity.mjs  the city's law is the same law in C++ and JS
> ```
>
> **v7.11 added the last two, and both were found by a sweep rather than
> designed.** `shape_audit` catches the two defects a parser forgives and a
> reader never sees: a method opened on the brace that closed the one before
> it (`}  drawMountNaming() {` shipped in v7.01 and made `scope_check.py`
> blind to the whole method), and the same method declared twice in one class
> — the likeliest artefact of a file edited by more than one agent.
> `ordinance_parity` runs the ten self-checks each of `cpp/ordinance.cpp` and
> `cpp/district.cpp` had carried, uncalled, since v6.67, and compares the C++
> law against its JavaScript twin charter by charter and ward by ward.
>
> **AND A NOTE ABOUT REACHING C++ HEADLESSLY.** Emscripten minifies
> `cpp_module.wasm`'s export names to single letters and puts the real names
> in the glue beside it. Every audit that instantiates the raw wasm and looks
> a function up by name therefore finds nothing and skips it in silence — this
> is why `bridge_audit` covered no C++ at all while reporting a healthy count.
> `tools/emglue.mjs` parses the glue's own map; use it for anything that must
> call the C++ kernel outside a browser.
>
> `tools/domstub.mjs` is the smallest browser the Game will accept — window,
> document, a no-op 2D context, a never-resolving Image, a Map localStorage, a
> silent Audio. It is why `selfcheck.mjs` no longer SKIPS `game.js`, which is
> where the v3.26 stairs defect had been hiding: **a skip is not a pass.**
>
> A parse check answers "is this plausible", never "will this run". `>` broke
> in v3.26 because `companionRank` was used and never imported — one word, no
> syntax error, and it threw out of the only path off a plane. Drive the game,
> do not merely read it.

**Summary / core loop:** Turn-based mixed-ASCII roguelike. Ride a mount across procedural multiverse planes. Moving in the same heading builds SPEED (momentum); casting a spell SPENDS all momentum, leaving you STATIONARY and vulnerable (2x damage taken). Ride → unleash → ride again. Clear foes (or reach portal) to descend to the next plane.

**Important files:**
- `/main.js` — bootstrap, mounts canvas. Hydrates desktop file saves when `window.dpsDesktop` exists.
- `/src/game.js` — all state, turn logic, momentum-magic combat, ASCII effects, canvas rendering, HUD/screens.
- `../desktop/main.js` — Electron wrap of this `live/` tree (Steam / Windows). Privileged scheme `rnp://app`. Not a second game.
- `/src/world.js` — rot.js cellular plane generation (seeded, unique per run/depth).
- `/src/data.js` — planes (now w/ `floorTile`/`wallTile` raster paths), mounts (the centerpiece), spells, enemy archetypes.
- `/src/bureaucracy.js` — the Ostlers' Guild ordeal system: `buildOrdeal()` rolls each trainer as approachable (~40%) or a 1–4 stage bureaucratic gauntlet (fees/quarterage, proof-of-craft, searchers' audit, sworn attestation, reorg, escalation) with historical guild + Dilbert flavor. Stages are stamped via T at the trainer; `stagePasses`/`stageBlurb` drive the requisition card. **`ENDORSEMENTS`** = bespoke named multi-step quests for the four prized mounts (nightmare→"Endorsement of Living Flame", elk→"Writ of Frost-Provenance", peryton→"Umbral Security Clearance", dread→"Master-Cavalier Endorsement"); prized mounts route into their unique saga ~80% of the time (else the generic gauntlet). Offer card shows the quest title/intro with a gold border; `instantiate` freezes concrete goals, `LEVEL_GATED` set handles level-escalation stages.
- `/src/secrets.js` — HIDDEN WALLS & easter-egg powerups. `world.js` seeds ~4% of floor-bordering walls as breakable `secret` blocks (parallel grid + `secretCells`). CHARGING into one at speed (cast-charge in `chargeThrough`, or a momentum≥2 ride that reins up in `playerMove`) calls `game.shatterSecret()`, which opens the tile and applies `resolveShatter(rng, ctx)`. Rewards: COMMON pool (essence/heal/momentum/score/xp/buff, rare comedic 'trap') + `CONDITIONAL_EGGS` tied to very specific circumstances (flat-out top-speed hit, near-death, lone rider, kindred mount+plane pairs, pegasus updraft, dread armory, pacifist streak, graze-hunter, deep-dive, 2-4am night-owl, wealthy 'midas', first break, 5+ collector). Rewards apply via `applyReward`/`grantRelic`: timed `player.buffs` {ward,haste,empower,pyre} ticked in `tickBuffs`, and permanent `player.relics` (trailblazer +speed, frostplate +hp, warspur +pow, olive +kill-essence, wingtip +charge-round, nightowl/divining reveal secrets). Secret walls shimmer '◊' when sensed (range from `secretSenseRange`). Tally shown in HUD/death screen.
- `/src/audio.js` — audio manager (unlock on gesture, mute).
- `/src/screens.js` — front-end/meta layer. `VERSION` (currently `'0.60'`), `COPYRIGHT` string, `SPLASH_DECK` (ordered attract-screen keys: title, 2 story, 3 tutorials, commands, **achievements**, scores) plus `STORY`/`TUTORIALS`/`COMMANDS` content, and localStorage high-scores API (`loadScores`/`saveScores`/`qualifiesRank`/`insertScore`, 10-slot table w/ seeded defaults). Note: `insertScore(scores, entry)` inserts the SAME `entry` object it's handed, so `commitInitials()` pre-sets `initials.entry = entry` to let `drawScoresSplash` highlight/blink the fresh row.
- `/src/achievements.js` — MOUNT ACHIEVEMENTS: one unique skill-based feat per saddle (all 96). Earned ONLY while riding that mount; persists in localStorage. The founding six keep their original titles. Later saddles have authored or gait-tuned feats. `evaluate` only fires the CURRENT mount. Splash is a scrollable roll of honor: known saddles named, unknown Register saddles fogged. Death screen tallies `n/96`. Mastery count still gates the title draw and Register unlocks.
- Library: `rot-js@2.2.0` via importmap (RNG, Path.AStar, Map.Cellular).

**State machine & meta screens (game.js):** states are `title | splash | play | paused | initials | dead`. Title shows version + the animated rainbow COPYRIGHT + menagerie row; **X** enters the `SPLASH_DECK` attract carousel (X cycles, wraps back to title). **P** or **ESC** in-play pauses; from pause **P/Enter** resumes and a **2nd ESC** ends the run (`endRunFromPause`). `finishRun()` (from `die()` or abandonment) routes qualifying scores to arcade `initials` entry, else straight to `dead`. Initials entry = 3-slot arcade picker (`onInitialsKey`/`cycleChar`/`commitInitials`). Animated per-letter copyright via `drawAnimatedCopyright` is reused on title/splash/pause/initials. `update()` only follows the camera while `state==='play'`; effects keep animating in menus (intentional).

**Assets (path_v2, use `assets/...` at runtime). Full justification in `/asset_rationale.md`.**
- Core UI: `assets/plane-backdrop.webp`, `assets/mount-emblem.webp`, `assets/ui-panel-frame.webp`.
- Mount portraits (CENTERPIECE, wired to `MOUNTS[].portrait`): `assets/mount-{courser,pegasus,nightmare,elk,peryton,dread}.webp`. Shown on title "menagerie" row, HUD panel, and trainer offer card.
- Companion: `assets/portrait-companion.webp` (footman running beside a horse — "companions run, not ride").
- Audio (wired via `src/audio.js`): `plane-theme.mp3` (loop), `cast-burst.mp3` (cast), `hoofbeat.mp3` (ride/charge), `graze-crackle.mp3` (graze), `portal-descend.mp3` (descent).
- LIBRARY (generated, mapped in rationale, not yet wired — raster terrain/VFX/prop polish pass): `vfx-*.webp` (6), `tile-*.webp` (8 = 2 per plane), `prop-*.webp` (6).
- Image loading via `game.getImg(path)` cache + `drawContain(img,...)` helper. Playback: audio unlocks on first key/click; M toggles mute.

**Controls:** WASD/Arrows ride · 1/2/3 cast (Cinder Burst / Frost Nova / Chain Bolt) · T trade mount at trainer Ψ · Space wait · M mute · Enter start/restart · **P/ESC pause** (2nd ESC ends run) · **X attract screens** (from title/splash) · in initials entry: WASD/arrows pick letters, type to set, Enter confirm.

**NEXT SESSION: OPEN `ROADMAP.md` AT the v6.25 session log.** Grain/`mu_*`/`co_*`
still not the hunt.

**Status:** **v6.25** — THE COMPANY TAKES POST. On a plane landing, after
foes exist and before the old death swing, rank and `planesServed` post
the party toward the nearest hostiles (contact if they can reach it; +1%
read and greed per jump). Unclaimed threats still get shoved; the rider
keeps the three-stride grace. Reloading is not a crossing.

**Superseded status line, kept for the record:** **v6.24** — A STRIDE THROUGH THE GATE. Crossing no longer spends the destination's enemy phase on the same key.

**Superseded status line, kept for the record:** **v6.23** — NOBODY IS CALLED UNDEFINED. `enlist` is the one door:
missing name/job and a missing hitpoint maximum are filled before anyone
joins or is drawn. The Company pane was printing the word and an empty bar
because it never called that door.

**Superseded status line, kept for the record:** **v6.22** — A FACE WHEN THEY SPEAK. Company, trade, shops, hire
prompts, covet, lists, honour, and the ostler's desk all draw the SNES/Aura
visage. drawInkBust no longer blanks a retainer without a school plate.

**Superseded status line, kept for the record:** **v6.17** — SNES visages
replace the Ultima-blob portraits and enemy sprites.

**Superseded status line, kept for the record:** **v6.12** — EVERY VERB HAS A THUMB. The v6.07 pad now pages the
full play/march/town key table. Prompt chips synthesise Y/N. Company O is
a real key in play. Gamepad LT/RT/sticks. Web is the ship.

**Superseded status line, kept for the record:** **v6.07** — THE SADDLE FITS EVERY POCKET. One input contract:
keyboard, thumbs, Pencil, and a gamepad all write the same keys. Safe-area
insets, visualViewport, 3x backing store, on-screen two-thumb pad, tap-to-
ride, pinch-zoom, DualSense/Backbone/Deck, PWA standalone, fold hinge left
empty. Watch-small glass is named, not crashed.

**Superseded status line, kept for the record:** **v5.97** — THE FIFTH CELL, AND THE DEFERRED LIST STARTS TO MOVE.
Aether star-horse plate (style-locked to Aura's 2x2) covers even/burst/surge
saddles and hangs on Aurel's Own and the Last Cavalier's Mount. Grind aether
(colossus, dray) keeps the gen card. KIN_ARCANA now speaks: Register, naming,
trainer, and the hall when a Duskborn walks in. Cache log is arcanum-flavoured.
Atlas click names days and the first road. A roaming lord's escort stands
beside them. Click a party row to crawl the chain. Drawn panels stay fallback.

**Superseded status line, kept for the record:** **v5.87** — EVERY SEAT AURA NAMED. Lattice FlipBook on `arriveAt`/
gates, cycling portal IFF, Library/Cartulary thumbs, title gate accent. Burst
also stamps the Lists and the mastery toast, hue from arcana. Unmaking overlays
the March west, dresses kiln/void, backs death, stills the Chronicle when a
league is eaten. Tincture/school busts reach Atlas treemap, lineage, audience,
parley, marriage plate, company/hire, naming, and atlas-scale badges. UE Niagara
is a SubUV 4x1 note, not an import. Drawn panels and glyphs stay the fallback.

**Superseded status line, kept for the record:** **v5.77** — THE HOUSE WEARS ITS INK. Aura's 9 tincture nobles, 9
school busts, and 4 arcana mount plates are PLACE: Great Game lords share a face
by field tincture, the party pane shows the school, unpainted verdure-even /
ember-burst / rime-grind / umbra-even saddles stop drawing a gen card. Drawn
panels and C sigils remain the fallback.

**Superseded status line, kept for the record:** **v5.55** — THE AUDITS WERE LYING. wasm_audit no longer overwrites
four Grain modules; bridge_audit no longer calls a Go export missing because
instantiate needs wasm_exec; every town stamps `town_plan` and the south gate
agrees; `lordFor` is an index; the roster actually spawns.

**Superseded status line, kept for the record:** **v5.54** — THE YARD WILL NOT WATCH YOU LEAD HER OUT BARE. A sworn
saddle still rides out on the mare you sold; the yard finds you the chapter
pieces only for slots you have nowhere. A trainer who wears a house's badge
gives better, still-plain tack on the game's own favour bands, and about one
yard in four answers to nobody. `tackAtTier` clamps off the arcana rungs so
a friendly stable cannot hand out an ember caparison.

**Superseded status line, kept for the record:** **v5.53** — THE HORSE WAS THE
TRADE. THE SADDLE WAS NEVER HIS. Fitted tack comes off into the pack (then
the train) when you change horses; sworn and cursed pieces stay fast except
at a Guild Seat; a lost mare keeps hers because she may come home wearing it.

**Superseded status line, kept for the record:** **v4.70** — THE DOMINION. A Civ-1 menu bar that does not exist below
`seated`, grows at a house, completes at the Assize and announces itself; towns
with populations and biome-driven output; **five stores beyond essence and coin**
(grain, iron, salt, remounts, parchment), each eaten by a system that could not
be fed before. `src/civics.js` brings the POWERGRAPH, rank-only Demographics,
the Top Five, the Throne Room, Call to Power's pooled Public Works and Civ III's
culture flip. `tools/interface_audit.mjs` now holds the keyboard to its contract
— it found its own first version not looking, two modals swallowing ESC in
silence, and five bound keys documented nowhere including `z`.

**Superseded status line, kept for the record:** **v4.65** — the in-saddle plates SCROLL (THE RIDE was drawing ~90px
of itself past the bottom of its own panel, with no bar and no key), the deck
sweep found `drawPanelsSplash` crashing on `NaN` whenever anything drew a page
before the render loop had ticked, and the splash deck — which mentioned none
of parley, the Lists, the traditions, commissions, the succession or the fact
that the world wraps — gained three pages and a current `dev4`. Two audits now
guard both: every splash page taller than the screen must scroll to its bottom,
and the longest plate must clamp and reset.

**Superseded status line, kept for the record:** **v4.60** — THE INTERREGNUM. The endgame was two thresholds and a
`y`, and `coalitionAgainst` read `!l.isPlayer` so **nothing had ever opposed the
player**. Four roads now run to the Seat (Election / Conquest / Acclamation /
Precedent), each built by different play and each argued against differently by
the coalition; pressing a claim is a contest against every rival that can be
REFUSED, at a cost. A coalition house sends a champion you can beat in the Lists
to break them out of it, and a rival who leads for two seasons presses on the
third and ends your run. `V` opens the succession.

**Superseded status line, kept for the record:** **v4.50** — a taken commission now stands on the March as a `§`
obstacle the cavalier's six spells cannot touch: without the trade in your
riding it tells you whose trade it wants and goes on standing there. And the
Blades FLASHBACK landed — the Farrier does not mend the horse, he shod her for
this before you left, and the coin leaves at the moment it is declared. Known
gap, written up under DEFERRED FROM v4.50: `verify_js.py` misses an undefined
identifier used as a MEMBER ACCESS rather than a call.

**Superseded status line, kept for the record:** **v4.40** — **`mendRivals` was a no-op**: it looked for
`lord.retinue || lord.household` and neither has ever existed on a lord. Every
house now keeps a HOUSEHOLD derived from its own id (two schools, three for a
great house), and `rivalsWork()` runs it each season — chirurgeons recover what
the season cost, clerks hold favour, lamplighters see past the border. The
Nobilis DOMAIN gate is passed honestly at last: a Herald cites only what is on a
roll, and only the working that cites something FOREIGN is gated. And Toby
Esterhase turns up at about one Seat in seven — same trade as the Lamplighter,
`mastery: 2`, fourteen workings to an ordinary four.

**Superseded status line, kept for the record:** **v4.35** — the systems become visible. The Company page now shows
each follower's SCHOOL and reservoir, the GATE that makes their magic strange,
and what they mend at as a share of your rate; the rider's row shows who named
the mount and whether that name is still yours to change. And the TABOO charge
is written at last — `c.tabooCharge` was read by two whole schools and set by
nothing, so drill now charges by holding post and lamplight by the dark, and
both empty when the taboo is broken.

**Superseded status line, kept for the record:** **v4.30** — the retinue stops being scenery. **Only the footman
had ever mended**; `src/mending.js` is the full model (stride x symbiosis x
tack x ground, capped per plane) and every rival's household mends by the same
call. **Eight companion blurbs promised abilities that had never been
implemented** — all kept now, each through its own TRADITION
(`src/retinuemagic.js`): ten schools, no two burning the same fuel, none
burning the cavalier's momentum-and-essence. `src/orthogonal.js` surveys
tabletop 1974–now for what the cavalier is NOT and takes seven axes, each
keyed to a fact this game already tracks. `src/commissions.js` brings work
addressed to the SCHOOL, scaling across five rank bands. And roadmap item 5 is
closed: `src/naming.js` + `tools/naming_parity.mjs` — `cpp/stable.cpp` proved
the naming rule at compile time and `webpy/names.py` milled the names, and
nothing had ever called either.

**Superseded status line, kept for the record:** **v4.20** — polyasset sweep. `polyasset/ilbm.js` (CRNG colour
cycling, since v3.66) **was not in the glue's load list**, so no page could
reach it, and there were no `.iff` files anyway. `tools/asset_audit.mjs` asks
whether each decoder is REACHABLE and whether anything NAMES it, and whether
each cycling ground's palette actually moves. Four real ILBMs now ship
(`gen_cycling.py` writes them by hand): the Lists' drifting sand and the three
March biomes that move — mire, ash and a rime wold whose frost crawls inward
via the reverse flag. Two numbers moved into the strongest load-bearing
position: each aim's real chance to land (C kernel) and the days to the far
side of the Reach by the cheapest road (`cpp/route.cpp`), both naming which
reading they are showing. New vector art for the four aims and the six crossing
forms.

**Superseded status line, kept for the record:** **v4.10** — peristaltic distillate, and the sweep found that the
polyglot graft was **about 9% shipping**: AssemblyScript 9 exports of 224, Zig
13 of 138, C++ 14 of six translation units, and D/Odin/Grain/Malbolge nothing at
all despite committed working modules. `tools/graft_audit.mjs` asks each shipped
`.wasm` what it exports instead of asking the source what it declares, and now
runs with the suite. polyitch v0.9 compiles every sibling unit, passes C++20,
gives wasm-opt the modern feature set, and adopts committed prebuilts. New
distillates: `zig/gates.zig` (seam agreement, proved by `tools/gates_parity.mjs`
over 10,800 borders — which caught a real one-tile float disagreement),
`rust/src/passes.rs` (the roads have names), `go/marshal.go` (the marshal calls
each pass), `cpp/route.cpp` (Dijkstra over the torus), `assembly/torus.ts`,
`csharp/Parley.cs`, `webpy/lists.py`, and pass chances in the C kernel.

**Superseded status line, kept for the record:** **v4.00** — the world is one country and it WRAPS. `src/seams.js`
borrows Pac Wyrm III's multi-maze thinking: no barred lattice edges at all
(1..4 crossings per border, always), both lattices toroidal so the Reach can be
circumnavigated, a plane is 3x3 sections, and gate offsets are hashed from the
UNORDERED region pair so two separately-generated maps agree where the road is.
`overworld.js`/`world.js` carve to them and flood-verify. **`crossBorder` had
never once been called outside the harness** — walking off an edge now crosses,
on the March and on a plane alike. `verify_js.py` grew a fourth check after
eight doubled `\uXXXX` escapes were found drawing as literal text on the Reach
map.

**Superseded status line, kept for the record:** **v3.90** — `src/parley.js`: riding into anybody raises a pane
built to the trainer's trade-pane pattern (sheet, courses, prices, clickable
rows, ESC out), so a would-be joiner can finally be taken on — on a plane and
on the March alike. **`stepFolk` guarded on `g.world.walkable`, which has never
existed**, so no folk had moved in any version; lords additionally proposed only
right or down. Both fixed, and folk are now DRAWN on the plane (they never were).
`answerAudience` passed empty opts to `say()`, which silently turned every pact,
tribute, ride and parcel into a withdrawal — fixed. `src/duel.js` is the JS twin
of `rust/src/lists.rs`: the duel is playable.

**Superseded status line, kept for the record:** **v3.82** — `src/powers.js`: every worn slot (and barding) carries
an activation drawn from what the piece IS, so magic items stop meaning "things
you drink". Armour that is also magic keeps its bonuses AND gains a power. `z`
on the worn page calls on it. The March finally has PEOPLE on it — the road
carries folk from the same generator the planes use, at a rung or two higher,
meetable and hireable, with any roaming lord of the region riding it. Willing
recruits are a green plus and lords a pulsing gold crown on both minimaps.

**Superseded status line, kept for the record:** **v3.78** — Caches now pay in **coin** and **themed goods** rolled
by the plane's arcanum, with a real chance of nothing at all. The first plane is
crowded with people who will ride with you (testability and onboarding), and
they **step aside** in a corridor instead of blocking it. A lord met on the road
gets the **same four deals** as one in their hall and takes them better, because
the chancellor is not at their elbow. A Reach region now has **1–6 descents**
with decreasing rarity, and the Reach itself can be **walked overland**
(`crossBorder`) — which turned up two latent bugs: `PLANES[depth - 1]` went
negative at depth 0, and the March book was keyed by depth so crossing handed
you back the march you had just left.

**Superseded status line, kept for the record:** **v3.74** — CRITICAL RENDER FIX. The `market` branch of `render()`
had no `return`: it drew the March, drew the shop over it, then fell through to
the PLANE renderer, which painted the cave on top. So a shop was drawn over the
wrong world and then covered by another — and the town's streets, plaza, roofs,
signs and hall had never actually been visible. Almost certainly the root of
the original "the stairs put me back on the prime material plane" report. Every
world-drawing branch now returns, the market picks its ground from
`marketFrom`, and its backdrop is opaque.

**Superseded status line, kept for the record:** **v3.70** — RESIDENT OR ROAMING. A Great Game house now has a
readable DISPOSITION with costs in both directions: seated musters at full
strength and hears the news late, and can only be reached by walking into its
hall; roaming fields ~40% less at home but arrives before the news and **can be
ridden into on its own ground**. `lordAsFolk` places a roaming head of house on
a plane with their real name, arms, power and favour, so the audience is with
the actual house and what is said there moves the actual board.

**Superseded status line, kept for the record:** **v3.66** — THE PERISTALTIC SWEEP, AND THE OLD MACHINES.
The v3.34–v3.58 wave was written in JS; v3.62 devolved it: the region lattice
to **Zig** (`zig/reach.zig`, no-alloc StaticBitSet graph walks), the muster to
**Go** (`go/retinue.go`, goroutine fan-out sorted back into ask-order so the
board stays deterministic), the street plan to **C99** (`c/townplan.c`, 800
plans verified, and the language that would have prevented the signed-shift bug
the JS twin had). All three answer through `prefer()` so the JS twin is still
the reference. v3.66 added `live/polyasset/ilbm.js` — Deluxe Paint IFF with
**CRNG colour cycling**, free animation for an indexed-palette engine — and
`live/tools/niche_render.py`, thirteen representations from braille to HPGL.

**Superseded status line, kept for the record:** **v3.58** — TOWNS ARE PLACES. `src/town.js` makes a town a level
you ride into: four sizes by station, a street plan with gates and a plaza, and
buildings whose ONE door opens the panel that already existed. The old switch
statement is kept as the WAY IN (gate, or straight to the market, or the hall).
`src/retinue.js` gives every NPC house captains — rival former cavaliers with
ranks, sub-vassals and opinions — so an army is people and a muster decides a
seizure. Towns stand on the lattice as factional units the player and rivals
can both take. Wheel zooms every roguelike view; clicking a building walks you
to its door; the kit pages act on a click.

**Superseded status line, kept for the record:** **v3.50** — ONE COHERENT MAP. `src/reach.js` puts a region lattice
above both scales: the Planar Reach is 9x6 = 54 connected biome regions and
every plane is its own 3x2, joined at a seam where the Reach lies over the
planes like a sky. Every crossing (stairs, moongate, rift) is a BLIND JUMP; the
Fold is the late, gated cure. The Great Game now holds REGIONS and can only
take what it borders, so the war has a front, coalitions redistribute along it,
a ruined house is absorbed by a neighbour, and fission splits along the cut. TAB
draws the lattice minimap (biomes, barred edges, holders in their tinctures);
L flips to the local map.

**Superseded status line, kept for the record:** **v3.46** — THE AUDIENCE. `src/audience.js` finally calls the 716
tested C# lines in `csharp/Audience.cs` / `Reply.cs` that had sat uncalled
since v2.20 under the roadmap note "build this first". Riding into a lord opens
a scene joined from what they SAW, what they HEARD (distorted by distance) and
what your name is worth; **a witness beats a rumour**, every line carries its
provenance (`?` shows it), and six replies are gated honestly with withdraw
always available and never free. This is the early Great Game: the cavalier can
see the politics and not yet touch them, so the one instrument they have is
their mouth. Also v3.42: the market could be opened and not used
(`shopsHere()` was gated to `state === 'march'` while `openMarket()` sets
`'market'`), and is now clickable.

**Superseded status line, kept for the record:** **v3.38** — THE PLANES ARE FURNISHED. `src/dressing.js` finally
draws the 36 generated props that had sat unplaced since v0.80, themed per
plane family, purely visual (never blocks, never an entity) — and every path
is under `assets/gen/`, so the whole look of the world decodes through the
polyasset Sprite Ledger. The Honour page now draws real ARMS in the chain
above and standing bars in the reckoning; a ruined lord keeps the lord glyph in
tarnished gold.

**Superseded status line, kept for the record:** **v3.34** — THE JOURNEY IS SAVED AND THE LADDER RUNS BOTH WAYS.
`src/journey.js` closes the save defect that had been on the roadmap since
v2.23 (shop stock, spring draws, the slain, the March book, and the entire
Great Game were all being thrown away on reload; a Set JSONs to `{}` and a
larder's ordeal holds functions, so neither could be blindly stringified).
Ruined houses now stand on the road and will take your wages — you can hire
the lord you ruined. `src/squads.js` gives officers actual units and lets one
be **detached** to a parcel (**D**/**R** on the Honour); a garrisoned parcel is
not cut off, which is the mid-game unblock. `src/coinage.js` makes essence the
halls' currency and coin the countryside's, with a real taste penalty for
offering the wrong one — and puts coin on the HUD at last. Mute now yields
wherever `m` is a noun.

**Superseded status line, kept for the record:** **v3.30** — THE ASCENT BECOMES VISIBLE AND THE WORLD ACQUIRES A
HISTORY. The corner HUD now accretes with station (`stationLines` in
`ascent.js`, self-checked for monotonicity); the peerage is capped by the
world's own age so a fresh world opens with barons and an empty Seat
(`AGE_CEILING`/`capToAge`); the Great Game finally MOVES — expansion takes
ground off the weaker, houses over the age's allowance file cadet branches with
differenced coats, surplus escheats, an over-mighty house draws a coalition
rather than a crown, and a house put off its last parcel becomes a landless
cavalier who will take your wages (`fallOf`/`retainable`). **H** opens THE
HONOUR, a Civ-1-register status page drawing the subinfeudation chain both
ways. The attract deck deepens by rung (`deepeningFor`). Before that, v3.27
fixed the two defects reported off the jam build: the `>` stairs (a missing
import throwing out of `enterMarch`) and five y/n prompts that were raised on a
plane but answerable only on the March.

**Superseded status line, kept for the record:** **v1.86** — peristaltic polyglot sweep after the kit / look /
fodder / Nine Points / 96-feat / pomp wave. Extra languages now twin pomp,
gaze, enthuse, plane-shoes, and the Eighteen / Nine / 96 catalog, and Go
speaks fog, farrier, feed, mastery, fasten, and kiln. ABI 78 untouched.
Highest prior playable ship was v1.83. Title-screen `v{VERSION}` still
centred above the copyright.

**Dual path:** `../tools/wasm/rider_kernel.c` is the C99 rules kernel — compiled
to wasm32 (1,797 bytes, the ACTIVE browser backend) AND compiled in-module by
`../ue5/` (UE5 5.8, C# build scripts + a C++20 runtime module). Parity harness
passes 10,482/10,482. Content flows to UE5 via `../tools/export_bridge.mjs`.

**De-Rosebudded:** no `storage.googleapis.com` scripts, no Rosebud splash, no
`__rosebud/`. rot.js and three.js are vendored under `vendor/`; the build boots
offline. Every asset path is lowercase and forward-slashed for itch's
case-sensitive Linux filesystem. Verified in Chrome: **0 console errors, 0 404s**.

**Status (additive):** **v1.83** is the readable-glass itch HTML zip of v1.50 "THE OUTER WORKS". Click splash ● or in-saddle ? tabs/dots to jump. Quality feed. Nine Points. Mastery 96. Zips: `-itch` / `_FULL` / `_ARCHIVE_FULL`. The
Library, vaults, uniques, artifacts, party HUD, bonds, Seat posting, guardian
set-tos, March persistence, and Great Game contracts are in. Extra-language
Wasm modules live under `live/polyitch/` and are reached only through
`src/polyglot.js` (JS twin always answers). Kernel ABI 78 is untouched.

**Next up** — see `../ROADMAP.md` §4b: ICE keyed-site notes, wiring the
remaining generated props/VFX/items, and the still-open Squaresoft borrowings.