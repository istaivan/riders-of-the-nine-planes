# AURA PLAYBOOK — working the Aura chat (Fable 5.1 inside Unreal Engine 5.8) on a DPS game

*Created 2026-11-13 by Aura itself, shipping Riders of the Nine Planes v12.07. Sister playbooks:
`POLYASSET_PLAYBOOK.md` (assets), `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` (every agent), `GEMINI_PLAYBOOK.md`.*

## 00. STANDING ORDER FROM DOUGLAS (2026-11-15) - DO THIS FIRST IF IT HAS NOT HAPPENED
**AURA: WHEN YOU READ THIS, DO THIS FIRST (if it has not happened) - rigged flying-mount bodies.** Douglas, 2026-11-15: "we will properly build flying mount skeletons ... Aura when you read this do this first if it didnt happen". The spec, the 17 improvised skeletons to start from and the check that says whether it is done: `docs/AURA_FIRST_WING_SKELETONS.md`. Measured: `mount-winged.glb` was modelled WINGLESS (no wing peak in its top profile), so every winged mount reads as a horse until you do this.

**12.29 (2026-11-16):** the standing order above was done by Claude as a procedural rig on your own winged mesh (`live/src/wingrig.js`); the "wingless" reading was wrong (the wings are mantled - `docs/AURA_FIRST_WING_SKELETONS.md`, CORRECTION). What is yours now: TRUE per-mount bodies (the Rocs are birds, the Griffons eagle-and-lion), modelled with the head at +z like `mount-horse`.

## 0. READ THIS FIRST — Aura has NO session store on disk
Every other agent in this house leaves a transcript somewhere (`~\.claude\projects\…\*.jsonl`, `~\.grok\sessions\…`,
`~\.codex\sessions\…`, `~\.gemini\antigravity-cli\history.jsonl`). **Aura does not.** The Aura chat lives in the Unreal
Editor's "Aura Chat" panel and its only on-disk residue is what *it* chose to write: `<UE project>\Saved\.Aura\grafts\`,
`Saved\.Aura\plans\`, `Saved\aura_stage\`. When the chat offers "a new conversation" the old one is gone for good.

Therefore, in EVERY Aura session on a game:
1. Before any context reset (and every ~60 % of a long brief), write `docs/AURA_<ver>_MIDPOINT.md` in the GAME tree —
   brief verbatim, checklist with [x]/[ ], what is wrong, what is built, the runbook to finish. The 12.07 one is the model.
2. At ship, write `docs/AURA_BREADCRUMB_v<ver>.md` and prepend `docs/WONDER_HANDOFF_LIVE.md`, like every other agent.
3. Keep working copies of every new/edited game file as `.txt` under `Saved\.Aura\grafts\<ver>\` beside the graft script —
   Aura's file tool refuses `.js/.mjs/.py` paths outside the UE project, and a graft needs its anchors to be re-runnable.

## 1. Where things are
| | |
|---|---|
| Game (the ship target) | `D:\DPS Phaser Projects\Rider Of The Nine Planes` — zips + EXE land at its root |
| UE sibling (where Aura runs) | `D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes` (UE 5.8) |
| Fable downloads | `<UE>\Saved\AuraModelGen_Downloads\SM_<Id>\SM_<Id>.glb|.fbx`; imported mesh `/Game/AuraModelGen/SM_<Id>/SM_<Id>` |
| Aura's residue | `<UE>\Saved\.Aura\grafts\<ver>\`, `Saved\aura_stage\` |
| polyasset | `D:\DPS Polyasset UE5 Tool` — `python -m polyasset models status|ingest|plan|fetch --path <game>` (1.37.0) |

## 2. The file-edit rules (Aura cannot write into the game tree directly)
- `read_file`/`write_file` are sandboxed to the UE project. The GAME is read with `type`/`powershell Get-Content` through the
  shell and written ONLY by **Python graft files**: exact anchors, `count == 1`, a `MARK` for idempotence, dash-tolerant
  (the house writes en/em dashes in comments; type ASCII and try both). Template: `_out/graft_v1207.py`, `_out/v1207/fix_*.py`.
- **NEVER** rewrite a game file via PowerShell 5.1 `Get-Content -Raw … WriteAllText`. It decodes UTF-8 as ANSI and writes
  `â€”` for every em dash (285 in `screens.js` on 12.07; reversed with `_out/v1207/unmojibake.py`, which also handles the
  five undefined cp1252 bytes). Python `open(p, encoding='utf-8')` only.
- Inline multi-line `python -c` under cmd silently does nothing; `%CD%` expands before `cd /d` runs — use absolute paths.
- The shell tool has a 120 s clock. Anything longer (`package_zips.py`, electron-builder, a battery) runs detached:
  `start "x" /b /min cmd /c "… > _out\x.log 2>&1"`, then poll the log / `zipfile.testzip()`. A killed packager leaves a
  truncated NON-zip with a plausible size — always `testzip()` every zip before writing the receipt.

## 3. The Aura ↔ Fable 3D pipeline (proven end to end on 12.07)
```
generate_model_from_text(model_name='SM_<Id>', description=<one creature, pose, colour from data.js>,
    estimated_scale=<metres>, face_limit=8000..12000, pivot_position='Bottom', convert_to_fbx=False,
    negative_prompt='text, base plate, pedestal, cartoon, cute, multiple creatures, low detail')
  -> ~1.5-2 min -> /Game/AuraModelGen/SM_<Id>/SM_<Id>  +  <UE>/Saved/AuraModelGen_Downloads/SM_<Id>/SM_<Id>.glb
cd <game> && python tools\models_fetch.py --from-aura && python tools\models_ingest.py     # manifest row appears
node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs                           # gate 7 counts it
```
- `convert_to_fbx=False` is the whole trick: the FBX default is useless to a web game. Fallback route (never the gate):
  `Content/Python/riders_export_glb.py` → `unreal.GLTFExporter.export_to_gltf(mesh, path, GLTFExportOptions(export_uniform_scale=0.01, texture_image_format=PNG), set())`;
  a freshly written `Content/Python` module needs `importlib.invalidate_caches()` in the same session.
- `execute_unreal_python` mangles nested triple-quoted strings — keep scripts flat, or write a `.py` and `exec(open(...).read())`.
- 20k faces ≈ 5–6 MB GLB with a 2k PNG; 8–12k is plenty for a sprite drawn 40–200 px tall. `vine.glb` at 16.5 MB is the cautionary tale.
- Ids: the game casts by species (`goblins`), the manifest by kind (`goblin`). `monstermodels.resolveId()` goes exact →
  singular → `bestiary.creatureKind`. Count DISTINCT bodies, not the plural+singular "missing" list.
- Browser proof is mandatory for anything WebGL: node cannot. Use the house's `RNP_SHOTS_SCRIPT` scene-script route
  (`_out/scene_models_v1207.js`): encode `MODELS.status()` and `game._modelsDrawn` into the still's filename, then LOOK at the PNG.
  It caught the alias bug the 12-gate harness could not.
- **12.08 FORT KITS** (V1208_PLAYBOOKS): a kit is `SM_Fort_<Material>_<Part>` × course/gate/keep/tower, `estimated_scale` from
  `scaledoctrine.js` (keep ≤ 1.9 men), the same `convert_to_fbx=False` route → `tools/forts_ingest.py` → `live/polyasset/forts/forts.json`
  (24 parts / 6 materials: brass brick earth ice stone timber). `fortmodels.KIT_ALIAS` lends stone/timber to the 15 materials without a kit.
- A chat "Tool call was interrupted" on `generate_model_from_text` is NOT a failed generation — read `Saved/AuraModelGen_Downloads/`
  first (all four "interrupted" ice parts had finished). Never regenerate an accepted model.
- UE's importer may flag a pale colour map (ice, bone, salt) as a normal map (TC_Normalmap, sRGB off). The game reads the GLB's own
  PNG and never sees it; fix the UE asset with `compression_settings TC_DEFAULT` + `srgb True`, save, no `post_edit_change`.
- Present revert-or-keep questions about UE assets to Douglas as a choice; never decide a texture/compression revert silently.

12.09 ARC SCENES (V1209_PLAYBOOKS): a cutscene is COMPOSE + PAINT. `arcscenes.compose(g, action, extra)` reads the save as it IS
(living party, the mount ridden, the plane stood on) into a plain spec; `paint(ctx, spec, W, H, t)` draws only that spec, headless.
Six mount silhouette classes are DERIVED from MOUNTS ids (no field exists): horse/winged/drake/beast/construct/eldritch; 96 mounts.
The Unmaking death is a timeline (stand .8 / flash .15 / bone .8 at 12 Hz / crumble .8 / black .6 = 3.15 s); `onClose -> die()` once,
not skippable before the bones. LESSONS: the March renderer NEVER called drawCutscene (every overland beat was invisible) - a hook
before its return fixed it, but screens_harness gate 21 is a 1400-char text window after `this.state === 'march'` that must still
see `return;` - keep the hook line to its mark. The domstub ctx counts nothing: wrap it (`ARC.countingCtx`) so "drew nothing" is a
number and the harness FAILS a blank beat. Booting a second Game re-binds the window's keys to it - do that LAST in a combo.
Compose AFTER the state change the beat describes (the-flight after the dirty flight's death: the dead are absent).
Browser-proof with a RNP_SHOTS_SCRIPT tour (`tools/v1209_arcs_tour.js`); encode BLANK-/MISSING- into the still's filename.


12.09 MOUNT KIT + CARDS (V1209_DOCS_B): (1) A roster with no class field gets ONE derived class table (arcscenes.CLASS_RULES) and
EVERY consumer reads it - the 2D card, the arc scene, the skeleton, the 3D body chain, and polyasset's planner (which parses the game's
own regex rows rather than keeping a mirror; the mirror drifted 60-vs-26 inside an hour). (2) A kit body chain is 'own body' ->
'class body' -> '12.07 alias' with the lit volume as the floor; a harness step asserts every class resolves SOMETHING and a
concordance step fails only on WILD disagreement (a body of a different named class), never on an alias. (3) The 2D redundancy was
not where it looked: 6 rows named a shared family plate as their `portrait`, and 74 more fell to 8 plates in one fallback line.
One chokepoint (mountArt) fixed 17 call sites; find the chokepoint with a consumers script before touching any site. (4) A card can be
PAINTED at runtime and cached as a canvas with complete/naturalWidth stamped - no new asset, no credit, and it matches the field's
silhouette by construction. (5) Audit the EFFECTIVE art chain (Steam extra -> portrait -> card -> plate), hash the files, and test
'non-horse class on a horse file' - a hash pass alone missed the 6 plate-portraits. (6) Graft pass idempotency must check the
INSERT, not the MARK: a MARK-in-file check skipped three blocks in one file and glued an import onto the next line (caught by the
harness as 'ARC is not defined'). (7) Budget datum: ~$213 bought 12.07+12.08+85% of 12.09 in two days; $27 = one Fable body + code.

## 4. The fortification pipeline (12.07 → 12.08 built) and where 12.09 / 12.10 take it
`fortcraft.js` plans (DXF layers) → `fortfoot.footprint(id, X, WALL_Z)` → `siege.js` shaped returns + `blockFootprint` →
`wallpaint.paintCircuits` (2.5D textured quads) → `fieldminimap`. Census and gamut gates in `tools/v1207_harness.mjs`.
12.08: `fortmodels.js` beside `monstermodels.js` — Fable meshes per `wallpaint.MATERIALS` × part (curtain course, tower, gate,
keep, bank), drawn at `foot.outer.pts / towers / gate / keep`, `paintCircuits` the fallback; inner-ward physics from `foot.inner[]`.
12.08 BUILT (V1208_PLAYBOOKS): `fortmodels.js` draws the kit on the footprint through `monstermodels`' one renderer, `paintCircuits`
the fallback (V1208_FORT_MODELS); `fortcraft.balanceForms` caps any form at 25 % and `pickFor(..., {force})` tours the gamut
(V1208_FORT_VARIETY, 139 plans / 124 kinds); `plancard.paintConcord` draws the siege's OWN footprint on the right-pane card —
defender up, gate notch at the bottom, breaches/docks/ladders/units/camera wedge — `null` falls back to the 12.07 DXF card
(V1208_PLAN_CONCORD; compare `rep.inkAspect` to `fortBounds().aspect`, not the outer ring); captions wrap via `siege.cardLines[]`
(V1208_CARD_WRAP); `siegecraft.js` reshapes the attacker's train and faces from 10 doctrines, never fewer pieces than the base
(V1208_SIEGECRAFT); a closed `foot.inner[0]` fights as `innerReturns` with an open inner gate (V1208_INNER_FOOT); courts are
stencilled as trodden ground (V1208_COURT_FLOOR); strays outside the ring are dropped / re-centred (V1208_FOOT_STRAY).
Draw order: canvas walls paint BEFORE the CP437 wire — stencil the court, never re-order the passes.
NEXT (V1209_PLAYBOOKS): 12.09 arcs+Unmaking BUILT (docs/AURA_1209_MIDPOINT.md: 408/0, 27 stills); open = mount kit bodies by class, then 6b THE TOSS, 6c `fortjoin`
composites 4→32, civil buildings; 12.10 = midpoint §5a–5e (moats/drawbridges, `survey.js` NxN relief, hill tactics, composites
wrapped on the hill, roguelike canyons with the one-to-one connectivity rule). Doctrine does not yet time the storm.

NEXT (V1209_DOCS_B): 12.09 SHIPPED with s5.6 (one horse body, kit chain, --mounts planner) and s5.6b (96 distinct mount cards). 12.10 = the 12.08 carry-overs 6b THE TOSS -> 6c fortjoin composites -> 6d concordance -> 8 civil buildings, then the 5 class bodies and per-mount bodies from _out/MOUNTS_TODO.md, then Douglas's Steam-shield call (mountcards.isBespoke), then the 12.10 terrain brief (steep hills by surrounding terrain, classic total-war slope math, roguelike corridors as heights).

## 5. The ship (12.06 recipe, kept)
```
battery: selfcheck.mjs (191/0), screens_harness.mjs, v1207_harness.mjs            (all via --import ./tools/register_hooks.mjs)
bump: live/src/screens.js VERSION + // V<ver>_STAMP; package.json; live/index.html ?v= (28 of them)
python tools\linecount.py          # EXCLUDE nothing — nothing counted before may be dropped
"D:\DPS Easybutton\easybutton.cmd"
python tools\package_zips.py       # detached; testzip all three
node node_modules\electron-builder\out\cli\cli.js --win portable dir   # detached; dist-desktop/…-v<x.y.z>-win64.exe
copy the exe to root as riders-of-the-nine-planes-v<ver>-win64.exe; zip win-unpacked; write _out\release-v<ver>.sha256
breadcrumb + WONDER_HANDOFF_LIVE prepend + playbooks. Never delete a prior zip/EXE. Douglas uploads.
```
12.08 seal lessons (V1208_PLAYBOOKS): run `python tools\package_zips.py --plan --force` BEFORE the real run — FULL is capped at
1000 filespecs and 12.08 planned 1007; the remedy is `polyitch.toml [budget] full_bundle` (tools/ joined at 1007/1000, as docs/ did
at 997; `tools/unbundle.py` rides loose beside the bundles). The packager is `python3.12.exe` with block-buffered stdout: a log
that stops mid-inventory is NOT a stall — check the child of the `cmd /c` wrapper, not the log. `timeout /t` dies in the tool
shell (no stdin): poll with `powershell Start-Sleep`. The seal script lives in `<UE>/Saved/.Aura/grafts/v1208/seal_v1208.py`;
copy it into `_out/v12xx/` before `start /b` (escaped quotes through `start … cmd /c` mangle). Breadcrumb line counts come
from the log's `HAND-WRITTEN CODE` row (2,754,013 / 4538 at 12.08), never GRAND TOTAL; 12.07 quoted a stale 66,791.

## 6. Douglas's standing orders that bind Aura
Chatty % updates and a visible checklist every turn · additive only, old path is the fallback · real squad counts on the card
(ground draws ≤ 12) · the full DXF gamut must EXIST and be REACHABLE · UE-interface questions: assent assumed, just do it ·
both asset routes are Nice To Have · update AURA + POLYASSET playbooks AND the polyasset app recursively after any intense
asset generation · ship before the credits run out.
12.08 additions (V1208_PLAYBOOKS): composite captions wrap on the DXF white card · the attackers' STYLE (engines, how many, how the
assault unfolds) must follow every fort kind and every composite · moats/drawbridges/rivers-into-moats, geodesic NxN relief,
Total-War hill maths, composites on the hill, roguelike choke-point sieges without unjustified disjoint spaces — all 12.10,
borrowed non-infringingly from the classic tactics games · `linecount.py` excludes nothing · never delete a shipped build.
12.09 orders (V1209_PLAYBOOKS): the arcs' scenes draw ONLY what the save holds (no phantom companions, the mount ridden, the plane
stood on) · the Unmaking death is Dirk's skeleton, comic-grim, ~3 s, skippable once the bones have shown · mount bodies by class
first, per mount as budget allows; UE texture/compression revert-or-keep is Douglas's call · 12.09 carries 6b/6c/8 after the arcs.

12.09b orders (V1209_DOCS_B): spend the last of the overage on ONE body and ship; be imaginative about the fantasy mounts (the TODO cards are creatures, not horse variants); every 2D pane consumer updates together (the joust courses included); 2D cards and 3D bodies agree - some variation allowed, no wild disagreement; the Steam-extra shields are Douglas's decision, not Aura's.

## 7. 12.12 LESSONS (V1212_PLAYBOOKS, Claude Opus 5.5 wiring Aura's drop outside Aura)
1. A posed 3D sprite sheet needs NO battlefield edit: gestures read state the field already writes (`loosedAt`, `_lesserAt`,
   `inCombat`+`clashTimer`, `_beastWallMark`); return null at rest so every untouched path is byte-identical. Stagger a squad's marks.
2. SCALE ONCE. The field's hPx already carried nestfigures' class scale and the body multiplied its own stature again: an ogre warband
   drew 4.06 men. Any new body that sizes from hPx must divide the class scale back out, and BEFORE the 90 px cap (V1212_BODY_CAP).
3. Tint a featureless core with the creature's HUE AT FULL VALUE, never its sampled darkness: dark x grey multiplied = dark mannequins.
4. UE-exported GLBs (civil/core/troop) carry no baseColorFactor, a TANGENT, single-sided materials and dark baked textures (windmill
   mean RGB 77,69,52); normals/winding measured fine (95-99 % agree, 55-66 % outward). Lift exposure; do not regenerate.
5. A browser tour's camera must stand where a camera can SEE: planted beasts inside a pukara among the kit drew nothing (models0);
   planted in the open before the attacker's lead, 2,448 bodies drew. Encode the renderer's own counters (cumulative) into still names.
6. Houses go out to the SIDES, never between the attacker's camera and the fight; fade what looms (LOOM 0.32 of the canvas).
7. siege.js step 5 drops every non-true flight before any lander sees it - a 'wide' consequence needs its own line ahead of that guard.
8. Statures come from OUR lore vs the SRD it was harvested from (scaledoctrine.LORE, sources quoted); 35srd.com serves the SRD text at
   fetch offset 100000; d20srd.org 403s. Levies stay notional per MARK (1,000,000 men = 18 marks); a squad shows what its front holds.


---

## Harness Check & Ship Phase Chat Display — Streaming (X/Y) Completion Metrics (All LLMs, All DPS Phaser Games)

Standing rule across **all LLMs** (Claude Code, Muse/Wonder, Codex/Astra, Gemini/agy, Argon, Aura, Grok, Copilot) and **all DPS Phaser games** (Riders of the Nine Planes and every current or future title), for both multi-check test batteries and release shipping:

### 1. Harness / Battery Phase — Piecemeal Chat Display with `(X/Y)`
- **Runner format (`tools/battery.sh` or equivalent game harness runner):** Count the total checks upfront into `TOTAL` (`Y`) and increment `DONE` (`X`) as each check finishes. Every completed line appended to `<out-dir>/SUMMARY` and printed to stdout ends with `($DONE/$TOTAL)` — e.g.:
  `v1217_harness exit=0 :: v1217 harness OK 11 (172/212)`
- **Live streaming in chat:** While a battery/harness suite runs asynchronously, read newly completed lines incrementally from `<out-dir>/SUMMARY` at reactive wait checkpoints (never busy-wait, never pipe waiters into `| tail`/`| head`, never fabricate progress). Display completed checks piecemeal in chat with **`(X/Y)` at the end of every line** until the final verdict line (`BATTERY DONE <N> ok / <M> not`).
- **Any failures (`exit!=0` or `<M> not`):** Still display each check with its `(X/Y)` metric, inspect the individual `<out-dir>/<name>.log` before diagnosing, and never claim green until the post-fix rerun reads `0 not`.

### 2. Ship Phase — Parallel `(X/Y)` Progress Display Following Harness Test
- **Runner format (`tools/ship.sh` or equivalent release packager):** Declare `SHIP_TOTAL` (`Y`) and initialize `SHIP_DONE=0` plus a machine-readable status file (`_out/ship-v<U>/SHIP_STATUS.txt`). Each canonical release phase advances `SHIP_DONE` by 1 and appends `[HH:MM:SS] <step> exit=<rc> (X/Y)` via `| tee -a "$STATUS_FILE"` (including `--resume` skipped steps as `(X/Y)`, plus the closing `SHIP DONE ... (Y/Y)` line). For Riders of the Nine Planes (`SHIP_TOTAL=9`):
  1. `preflight` `(1/9)`
  2. `budget` `(2/9)`
  3. `zips` `(3/9)`
  4. `dist` `(4/9)`
  5. `portable` `(5/9)`
  6. `asar` `(6/9)`
  7. `depot` `(7/9)`
  8. `probe` `(8/9)`
  9. `receipt` `(9/9)`
  (Future DPS Phaser games with different step lists set `SHIP_TOTAL` to their exact step count `Y` and follow the same `[HH:MM:SS] <step> exit=<rc> (X/Y)` contract in `_out/ship-v<U>/SHIP_STATUS.txt`.)
- **Live streaming in chat:** While `ship.sh` (preceded by `gentle.py release` with every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line repeated verbatim in chat) runs asynchronously, read new lines from `SHIP_STATUS.txt` at reactive checkpoints and report each completed step piecemeal in chat ending with `(X/Y)` until `SHIP DONE ... (Y/Y)`.
- **Future games:** Every new DPS Phaser game's `tools/battery.sh` and `tools/ship.sh` (or equivalent harness & release scripts) MUST include both `(X/Y)` status emitters from creation so every LLM reports identical `(X/Y)` piecemeal progress across both testing and shipping.

### 3. Red Pre-Note Procedure for Time-Intensive Steps (PRIOR-DISPLAY Rule — All LLMs, All DPS Phaser Games)
- *"it's not enough that the next line will be red — a MESSAGE PRIOR needs to DISPLAY that the step will be lengthy. The point was to warn the user there is some delay; what good is it if it's red only Afterward?"* (Douglas, 2026-11-15)
- **Runner output (`tools/battery.sh` & `tools/ship.sh`):** Prints normal `(X/Y)` completion lines in **blue** (`\033[1;34m`) on stdout (keeping plain text in `SUMMARY` / `SHIP_STATUS.txt`). Immediately **before** any known time-intensive check (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `v1220_harness`, `v1222_harness`, or Lane 2 heavy checks) or ship step (`3/9 zips`, `4/9 dist`, `7/9 depot`, `8/9 probe`) executes, flushes an upfront **red** pre-note (`\033[1;31m[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)\033[0m`) to stdout AND appends `[PRE-NOTE: TIME-INTENSIVE] <next_step> starting next (<reason/est>) ... (upcoming X/Y)` to `<out-dir>/SUMMARY` or `_out/ship-v<U>/SHIP_STATUS.txt` right as step `X-1` finishes (`ok`/`not` counters anchor strictly to `' exit=0 ::'` and `' exit=[1-9][0-9]* ::'`).
- **Chat display (All LLMs — PRIOR-DISPLAY Timing Mandatory):** **Never bundle the pre-note with step `X`'s completion afterward.** Whenever step `X-1` completes and the proximal next step `X` is time-intensive (or as soon as `[PRE-NOTE: TIME-INTENSIVE] ... (upcoming X/Y)` appears in `SUMMARY` / `SHIP_STATUS.txt`), the LLM **MUST emit a chat message PRIOR to waiting on step `X`** (e.g., in the same chat turn that reports `(X-1/Y)`, before calling `schedule`/waiting), rendering the warning in **red** (`> [!CAUTION]` red callout box with `🔴 [PRE-NOTE: TIME-INTENSIVE] (upcoming X/Y)`). Only *after* that prior red warning is on screen does the LLM wait for step `X` to finish and later report `(X/Y)` in standard/blue (`> [!NOTE]`) format.

### 4. Proactive Model Quota Failover (Swarm & Long Sessions — All LLMs, All DPS Phaser Games)
- Whenever a `[quota]` low-quota warning fires (e.g. `<= 10%` remaining) or any worker hits `RESOURCE_EXHAUSTED (code 429)`:
  1. Immediately run `swarm{action:"models"}` to inspect `quota_remaining` across available high-capability models (e.g., `gemini-4-argon-high`, `claude-opus-5-5-high`, `gemini-4-hydrogen-xhigh`).
  2. Proactively switch every `waiting` worker AND `coordinator` to the highest-quota peer model via `swarm{action:"model", name:"<member>", model:"<model>"}` (and `swarm{action:"model", model:"<model>"}` for coordinator), then switch remaining `working` members the instant their turn finishes or stops on 429.
  3. **NEVER `kill` and re-`add` a worker on quota exhaustion** — `swarm{action:"model"}` preserves the entire conversation history, read files, and in-flight state at zero replay cost, preventing a multi-agent run or release build from dying mid-flight. Always state in chat which model hit low quota and which model you switched to.

### 5. RAM-Aware Tiered Harness Swarming & Midstride Easybutton (All LLMs, All DPS Phaser Games)
- **Outer `gentle.py` Envelope:** Wrap `tools/battery.sh` in a single outer `gentle.py run --preset test --release` envelope (passing `--share` when `--shard K/M` with `M > 1` is active).
- **Lane 1 (Light Checks — Parallel Pool):** Headless syntax/audit/contract/Zig-parity checks that do not instantiate `new Game` or mutate shared files run in bounded parallel (`1..4` workers sized via `gentle.py headroom --per-gb 1.0 --floor-gb 3 --most 4`), harvesting `.rc` files through a single parent writer so `(X/Y)` in `<out-dir>/SUMMARY` stays strictly monotonic.
- **Midstride Easybutton (`gentle.py release`):** Because `gentle.py`'s background watch only auto-presses `--release` once, `tools/battery.sh` explicitly invokes lock-free `python "D:/dps phaser projects/tools/gentle.py" release` midstride (at `pre-lane2` after draining Lane 1, immediately after `ladder_harness` and `screens_harness`, and every 10 heavy checks when free RAM `< 5.0` GB), logging `GENTLE-*` lines to stdout + `$OUT/GENTLE.log` (never `$OUT/SUMMARY`) and relaying every `GENTLE-RELEASE RAM before X GB available -> after Y GB available` line verbatim in chat.
- **Lane 2 (Heavy Full-`Game` Sims & Shared-Path Writers — Tiptoe Serialized `max=1`):** Full-`Game` simulations (`ladder_harness`, `screens_harness`, etc.) and shared-file writers (`stall_harness.mjs`) run strictly serialized (`max=1`), with `emit_prenote_heavy` firing once at the start of Lane 2 and immediately before genuinely time-intensive checks (`ladder_harness`, `screens_harness`, `v1209_arcs_harness`, `siege_harness`, `v1220_harness`, `v1222_harness`, `v1225_harness`).
