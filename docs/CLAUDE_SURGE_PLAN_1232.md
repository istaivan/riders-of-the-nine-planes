# CLAUDE SURGE PLAN — the next 5-hour window (written 2026-11-16 at 13% of the window, Claude Opus 5.5)

Douglas, 2026-11-16: "use the 13% left to super-well plan how youre going to surge when the 5hrs reset comes, take the learnings from
what you just worked on and let that somewhat influence how you will do the next release ... just prep really well to start moving
again without doing the real code changes". Nothing below has been started. Read this first, then `docs/CLAUDE_1232_MIDPOINT.md`.

## 0. The first ten minutes (exact, in order)
1. `python "D:/dps phaser projects/tools/gentle.py" release` and relay the GENTLE-RELEASE line verbatim.
2. `python "D:/dps phaser projects/tools/gentle.py" preflight --preset test`. On PREFLIGHT-WAIT, read the lock's `pid`. The Voidcut UE
   renders hold it for 1-3 minutes, and the holder is a **python3.12 gentle pid, not UnrealEditor** (12.30's wait loop watched the wrong process).
3. If Douglas has said anything from his itch playtest (true bodies, wolves, hover, terror), those items go FIRST, ahead of section 2.
4. Open `docs/CLAUDE_1232_MIDPOINT.md`'s "Where I am" and write the first line of this window there before any code.

## 1. The budget shape (MEASURED across 12.30, 12.31 and the shelf work)
- **A seal costs about 45 minutes of wall time and about 10% of the window.** That is the battery (1,668-1,702 s), the ship (5.5 min), records and linecount (2 min), the asar verify and the RAM press, plus 0-10 min of Voidcut lock waits. Most of its token cost is relaying the (X/Y) lines and pre-notes.
- 12.30 (big: 4 features + 1 ask) took about 46% of the window, including a second battery after my own ordering fault. 12.31 (5 small items) took about 25%. The shelf (polyasset 1.39 + polyitch 0.1.28) took about 24%.
- **This window: one release (12.32) at up to ~45%, then the shelf surge (polyasset 1.40) at ~25%, then a second release (12.33) only if 30% remains when 12.32 seals.** Decision points:
  - **At 50% used:** if 12.32 is not yet in its battery, cut its scope to what is already gated.
  - **At 70% used:** no new feature; seal what is gated.

## 2. 12.32 - the release (ordered; each item: measure first -> change -> gate -> look)
**A. Dogfood the shelf in Riders and close 1.39.1's facing gap** (cheap; uses Riders' own renderer as the looking glass).
  1. Look tour from `_out/claude-v1231/look_tour.js`. Paint each of the 16 shelf humanoids (`troop-*`, `core-*`) with `MM.paintCore` at camera headings 0, pi/2, pi and 3pi/2 on the overlay sheet. Record each one's true facing by eye into polyasset `forms/meshes.json` (`facing.confirmed`) as polyasset 1.39.2. The toe readings were unreliable: they gave the rider -z, where its true facing is +z.
  2. Shelve Aura's humanoid creature bodies the same way: goblin, hobgoblin, bugbear, gnoll, beastman, ogre, troglodyte, boggart. Use `tools/measure_meshes.py` and `tools/shelve_meshes_1_39_1.py` as templates.
  3. `polyasset forms harvest --path` Riders (the remix rule applies to the house game too).

**B. Flying Edge Beasts + the mass picture** (`CLAUDE_1232_MIDPOINT` item 1).
  1. Measure first. List the edge casts (`live/src/monsterstage.js:171`, `edge: true`) with their words, and find how an edge beast becomes a field unit. Does `mounttraits.traitsOf` see it, or does only a `mountId` carry flight? Decide the hook from that, and no earlier.
  2. Flight goes only to those whose own words or card show wings. Gate: such a beast is aloft (`altitudeOf > 0`) and stoops; a wingless one stays down.
  3. **The clump landing:** a tossed clump that lands in a crowd knocks its neighbours (a small morale ripple). Measure the break time against 12.31, as `probe_terror.mjs` did.
  4. **The scatter drawn:** a company with `u._openUntil > now` has its marks spread outward in the mark loop. Look at it in a still; a still is the gate.

**C. The 12.27 audit leftovers** (each is a measurement first; change code only on a proven fault).
  1. **The works silenced at ~60 s.** `CLAUDE_1227_MIDPOINT.md:106` and `:196` say "1 engine of 7" is still silenced. Probe a storm and log each work's hp per second and WHO took it (ranged, melee, sky, sapper). Name the silencer only from that log.
  2. **H12:** `battle.js` fightTwin's `odin()` path against the JS with `tacticalAdvantage` on both sides; a 1,000-case parity probe. JS is the authority.
  3. **H14:** re-read each harness edit (`v1222` g1, `v1206`, `dxf_walls`, `v1226`) plus the three knob-holds I added (`v1229` g9, `v1221` g2, `v1230` g1). Record a verdict per gate: still tests behaviour, or loosened? Docs only, unless one was loosened.
  4. **H15:** a census of every fort plan's `bbox(outlines[0])` against the bbox of all outlines; list those whose inner outline pokes out. Fix only if the field scale is wrong in a still.

**D. 12.30's found-not-fixed.**
  1. The hover card at high DPR: `live/src/game.js:2984` (`backingScale`). Measure the card's px at DPR 1 and 2 from stills, and size it in CSS px.
  2. The glyph and canvas height projections (`V1229_GLYPH_AIR2`): measure why they differ (1.6x).
  3. Why `disorderUntil` made a scattered levy break later: grep what reads it, and probe it.

**Seal 12.32** (section 4). Records name every measurement, and every cause only where it was measured.

## 3. The shelf surge - polyasset 1.40 (after 12.32 seals)
1. `python -m polyasset forms gaps --top 12 --next` (from `D:\DPS Polyasset UE5 Tool`; about 4 minutes; refreshes `FORMS_GAPS.md`).
2. **New bodykit parts first** (one each, small): `heavy` legs (thick columns), trunk, tusks, cloven horns, a short tail, `insect-wings` (membrane on the beetle's thorax), an owl's facial disc, frog legs.
3. **Recipes from the gap table,** each started from its named shelf form: squirrel, rat (from `wolf`); bee, moth (from `beetle` with insect wings); elephant, cow, bear, pig, boar (from `horse` with heavy legs); owl, raven (from `roc`); frog (from `drake`). Target about 12 new recipes, all passing `forms check`.
4. **Look at them:** `polyasset forms install --path` Riders (it vendors 4 files into `live/polyasset/forms/`; Riders' itch zip is 768 of 1,000 files). Then a look tour builds every shelf recipe through `MM.registerBuilder` on the overlay sheet. This is the first time the ten 1.39.0 starters are looked at.
5. A procedural `humanoid` recipe (torso, head, arms, legs, rider-compatible) for figures no GLB covers.
6. ROADMAP/playbook entry, the polyitch embedded shelf refresh (copy `forms.json` + `recipes.json` into `templates/`; rebuild; 70+ tests), and the CHANGELOG layer.

## 4. The seal order (the 12.30 lesson: I ran the battery before the tally and paid a second battery)
stamp graft -> `python tools/linecount.py` -> battery into **`_out/battery-v<UV>`** (ship.sh reads only that folder) -> records ->
linecount again -> `tools/ship.sh <ver>` -> `python _out/verify_asar_v<UV>.py` -> RAM press.
- **Pre-notes:** wait on ONE pre-note at a time (block until the next PRE-NOTE line, post the red caution, then wait again). In 12.30 I blocked on a whole run of results and posted four pre-notes after their checks had finished. Battery order: `ladder` (52), `screens` (53), `siege` (122), `v1209_arcs` (192), `v1220` (199), `v1222` (201), `v1225` (204) of ~216.
- **A newer feature that changes what an older gate measured:** hold the newer knob off around that gate in a graft (`graft_v1230_h1229.py` pattern), never loosen it, and add the gate to the H14 list.
- **Harnesses that need models.json:** hand the manifest in AFTER a tick (`await new Promise((r) => setTimeout(r, 50))`). monstermodels' own open() empties an early one under node.

## 5. Tooling traps (each cost time this window)
- Write scripts and go.sh bodies with the Write tool. In bash: heredocs choke on quotes and backslashes in long texts; backticks inside a `python -c "..."` string run as commands (12.31's changelog lost a filename that way); `sed` with `\|` alternation mangled a shell file.
- Still names: keep them under ~120 characters (MAX_PATH). Put numbers in short tokens, never full sentences.
- Look at stills through overlay painters, never the field camera (it pins the commander). A still shows the camera from the step BEFORE it. Measure colour in the page.
- polyasset canonical is `D:\DPS Polyasset UE5 Tool\polyasset` and polyitch canonical is `D:\DPS Polyglot UE5 Tool\polyitch`. The product copies `D:\polyasset` and `D:\polyitch` are not edited.

## 6. Guessed asks to be ready for (from this window's pattern)
- More from the shelf: Douglas widens scope mid-version. Keep each new ask a separate graft with its own knob and gate, so it can ride the same seal.
- An itch verdict on the bodies: if a body reads wrong in his playtest, the fix is a recipe or pose edit in `truebodies.js` (Riders) **and** in polyasset `recipes.json` (the shelf). Keep the two in step until Riders adopts bodykit directly (a 12.33+ candidate: replace truebodies' builders with `KIT.build` and the shelf recipes, behind a knob).
- The vector font in more places (DOS-style panes, the minimap legend), and humanoid recipes for other games.
