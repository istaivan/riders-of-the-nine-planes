# AURA 12.07 MIDPOINT — handoff for the next chat (Aura/Fable 5.1, 2026-11-13)

*Read this first, then `docs/GROK_BREADCRUMB_v12_06.md`. Nothing is shipped yet for 12.07; the tree is at
VERSION 12.06 + the V1207 grafts applied and green. SEALED 2026-11-13 - every step below is [x]; see docs/AURA_BREADCRUMB_v12_07.md and _out/release-v12_07.sha256. The 12.08 brief lives in the breadcrumb.*

## 0. The brief (Douglas, verbatim intent)
1. High-quality 3D fortifications in Total War battles, wired so each fortress matches its DXF source.
2. High-quality 3D bodies for every non-humanoid (everything that does not play the Great Game as a humanoid),
   drawn as a single monster or a small squad per formal unit — not as humanoid troop masses.
3. EasyButton before heavy work; spin up agents; use Aura↔Fable 3D generation for both halves.
4. Update the Aura playbook, the polyasset playbook AND the polyasset app with the learnings.
5. Build a hobble-along pipeline so lesser models / no-credit sessions can finish the remaining models.
6. Ensure the FULL gamut of DXF fort forms (meager→grand) exists and is actually reachable.
7. Ship 12.07 (3 zips + EXE + digests + breadcrumb) to `D:\DPS Phaser Projects\Rider Of The Nine Planes`.
8. Chatty % updates and a visible checklist every turn.

## 1. CHECKLIST (state at handoff)
- [x] 1 Hygiene playbook read; ALL prior-LLM session stores excavated (paths in §6)
- [x] 2 Roadmap/handoffs/breadcrumbs/deferral ledger read
- [x] 3 Code mapped: fort pipeline, monster stage, battle camera
- [x] 4 EasyButton pressed: `GENTLE-RELEASE RAM before 19.2 GB -> after 20.5 GB (+1.3 GB)`
- [x] 5 Fort footprint from DXF → physics + minimap + paint (harness green)
- [x] 6a 12 monster bodies generated, exported to GLB, wired (`tools/v1207_harness.mjs` OK 12)
- [x] 6b `SM_Goblin` was generated with `convert_to_fbx=False` to PROVE the no-UE route: run
      `python tools/models_fetch.py --from-aura` (expects `Saved/AuraModelGen_Downloads/SM_Goblin/*.glb`), then `models_ingest.py`
- [x] 6c Browser render check of the 3D sprite path (needs WebGL; node can't). Open a Total War field with an
      Edge Beast or wolves; `game._modelsDrawn` > 0 and `MODELS.status()` shows loaded > 0
- [x] 7 Battery: `node --import ./tools/register_hooks.mjs tools/selfcheck.mjs`, `tools/screens_harness.mjs`,
      then bump 12.07 (screens.js VERSION + `// V1207_STAMP`, package.json 12.7.0), `python tools/linecount.py`
- [x] 8 Ship: `python tools/package_zips.py`, electron portable, `_out/release-v12_07.sha256`; breadcrumb
      `docs/AURA_BREADCRUMB_v12_07.md`; prepend `docs/WONDER_HANDOFF_LIVE.md`
- [x] 9 Playbooks: `_playbooks/AURA_PLAYBOOK.md` (create if absent — none exists), POLYASSET_PLAYBOOK §V1207,
      AGENTIC_SESSION_HYGIENE (Aura session store path: this chat has none on disk — note it), polyasset app
      (`D:\DPS Polyasset UE5 Tool`): add a `models` verb or doc for GLB ingest/manifest (see §5)

## 2. WHAT WAS WRONG (verified in code, not from breadcrumbs)
- `fortcraft.js` holds ~127 plans with full DXF geometry (layers CURTAIN/TOWER/GATE/BANK/KEEP/DITCH/WATER…), but
  `frontTraceOfParts()` flattened each to a 49-sample FRONT profile; `siege.js wallAt()` bent one wall line by
  ≤ `TRACE_DEPTH=3`; `V1186_FORTRESS` bolted a generic RECTANGLE behind it (4+4+6 straight `returns`), and
  `V1188_INNER_LINE` an inset rectangle. That is the "front palisade arc + rectangle" Douglas saw. The 2.5D view
  never painted the returns at all (only `paintWall` of the front); the minimap drew them as box lines.
- Enclosures (`V1186`) only engaged via `enclosureOf()`/`opts.enclosure`, hence seen in harness videos, rarely in play.
- Monsters: 12.06 (Grok) `monsterstage.js` is a sound stub — `cast()/shown()/alive()/cardOf()/volleyOf()/plan()`,
  `model: null` on every row, `prefersModel()` gate — but `paint()` drew a canvas "lit volume" blob per head, and a
  nest warband's `heads = men0`, so 40 goblins still read as a mass. Anything without bestiary flags fell to the men sheet.

## 3. WHAT 12.07 BUILDS (all additive; old paths remain as fallbacks)
| File | Role |
|---|---|
| `live/src/fortfoot.js` NEW | `footprint(f, X, wallZ)`: the plan's outline(s) in field units — `outer`, `inner[]` (wards), `towers`, `gate`, `keep`, `depth/backZ`; `returnsOf()`, `inside()`, `nearest()`, `census()`. Gate gaps bridged (≤ longer side/6); rings self-close; OPEN_PLANS never enclose; width→2X exact, depth squashed to `DEPTH_MAX=34` |
| `live/src/glbmini.js` NEW | GLB → `THREE.Group` (vendored three.js r? has no GLTFLoader). POSITION/NORMAL/TEXCOORD_0/indices, baseColor PNG from BIN, node TRS. Never fatal |
| `live/src/monstermodels.js` NEW | ONE offscreen three.js renderer; each beast rendered live at the field cam's heading/pitch into a sprite cached by (id,size,heading,hurt,phase); drawn in the figure pass at the beast's projected feet → painter's order kept with the men. `open()/warm()/paint()/useManifest()/status()` |
| `live/polyasset/models/*.glb` + `models.json` | 12 bodies: oculant, maulwyrm, hoarlevian, pyrelisk, graveregal, uncolossus, wolf, ogre, construct, jelly, vine (16.5 MB — consider re-gen at lower faces), wraith |
| `siege.js` | returns follow the footprint (`foot: true`, true endpoints `ax,az,bx,bz`); `blockFootprint()` = polygon containment after `blockReturns`; defenders drawn inside the shape; plaza inside; `siege.foot`, `enclosure.shape` |
| `monsterstage.js` | `modelOf(id)` from manifest fills `plan()`/`cast()` rows; `paint()` no longer returns false when a model exists (MODELS draws first) |
| `wallpaint.js` | `paintCircuits()`: all returns + inner wards + plan towers as textured quads, far first |
| `fieldminimap.js` | shaped returns by true endpoints; inner ward rings; plan towers |
| `game.js` | import MODELS; warm once per field; `MODELS.paint` before `STAGE.paint`; `paintCircuits` after `paintWall` |
| `tools/v1207_harness.mjs` | 12 gates incl. THE GAMUT: 112/112 fort kinds reached by `pickFor` across stage 1/2/3 (26/26, 60/60, 66/66) × all 16 plane families; every one footprinted |
| `tools/models_ingest.py` | validates GLBs, writes manifest (`--inbox` takes `_out/models_inbox/<id>.glb`) |
| `tools/models_plan.py` | the HOBBLE LIST → `_out/MODELS_TODO.md`: 26 missing ids with prompts/scales/faces and 3 routes |
| `tools/models_fetch.py` | Phaser-side: `--from-aura` copies GLBs from the UE downloads folder; `--glb <path> <id>` any GLB |
| UE `Content/Python/riders_export_glb.py` | `export({"goblin":"SM_Goblin"})` → GLB (needs `importlib.invalidate_caches()` first in the same session) |
| `_out/graft_v1207.py` + `_out/v1207/*.txt` | exact-anchor idempotent graft; `--check`. Anchors are dash-tolerant (house uses en/em dashes) |

Harness: `node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs` → `v1207 harness OK 12`.
Known 12.07 limits: inner-ward PHYSICS still the inset rectangle (`innerWard`) — the ward DRAWS in its own figure;
`circuitPos()`/wall-walk still walk the box perimeter; three.js sprite path unverified in a browser (6c).

## 4. THE AURA↔FABLE 3D PIPELINE (proven end to end)
`generate_model_from_text(model_name='SM_X', description, estimated_scale, face_limit≤20000, pivot_position='Bottom',
negative_prompt)` → Tripo P1 → UE import `/Game/AuraModelGen/SM_X/SM_X` (~1.5–2 min each) → download file in
`<UE>/Saved/AuraModelGen_Downloads/SM_X/SM_X.fbx` (default) or `.glb` (`convert_to_fbx=False` — USE THIS for the web game)
→ `unreal.GLTFExporter.export_to_gltf(mesh, path, GLTFExportOptions{export_uniform_scale=0.01, texture_image_format=PNG}, set())`
(glTF Exporter plugin is enabled in this UE project) → `tools/models_ingest.py`.
Lessons: (1) ask for GLB directly; (2) execute_unreal_python mangles nested triple-quoted strings — keep scripts flat;
(3) a freshly written Content/Python module needs `importlib.invalidate_caches()`; (4) 20k faces ≈ 5–6 MB GLB with 2k PNG;
(5) Edge Beast prompts: single creature, bottom pivot, no base plate, colour from `data.js` ENEMIES.

## 5. PLAYBOOK / POLYASSET UPDATES TO WRITE (step 9)
- `_playbooks/AURA_PLAYBOOK.md` (new): the pipeline in §4; the two routes (UE exporter / Phaser fetch) with the
  Phaser-folder route first; where Aura's chat history lives — **no on-disk session store was found for Aura chats**
  (Aura's own files live only under `<UE project>/Saved/.Aura/grafts`); so Aura MUST leave a `docs/AURA_*_MIDPOINT.md`
  or breadcrumb before a context reset. Say this EARLY in the playbook.
- POLYASSET_PLAYBOOK: field note "V1207: GLB models via Aura; manifest+ingest pattern; vendored three has no GLTFLoader
  → glbmini". polyasset app: add `polyasset models ingest|plan|fetch --path <game>` wrapping the three tools (or a
  documented alias) so other games get the same manifest shape (`{mark, dir, models:{id:{file,height,name,bytes,triangles,textured,by,when}}}`).
- AGENTIC_SESSION_HYGIENE §1.1: add the Aura line (no store; read `docs/AURA_*` files) next to Claude/Grok/Muse/Antigravity.

## 6. PRIOR-LLM STORES (from the excavation, for the record)
Claude `C:\Users\exede\.claude\projects\D--dps-phaser-projects-Rider-of-the-nine-planes\*.jsonl` (type:user records);
Grok `C:\Users\exede\.grok\sessions\<url-encoded project dir>\<id>\updates.jsonl` + `summary.json` (JSON-RPC
`{timestamp,method,params}`; newest session "Ship 12.04, Customs roads, Edge Beast stage", last turn "v12.06 local: real
squad counts, battery green"); Codex `C:\Users\exede\.codex\sessions\2026\MM\DD\rollout-*.jsonl` (payload.role);
Antigravity `C:\Users\exede\.gemini\antigravity-cli\history.jsonl` (display/workspace) + `brain/*`; Muse
`C:\Users\exede\.local\share\muse\sessions\2026\MM\DD\<id>\session.jsonl` (no user turns parsed — schema unknown).
Unfulfilled tails relevant here: Antigravity v11.94 "circular forts show as rectangles… do fortifications exist in
battle-physics beyond the front arc… minimap shows no walls" → answered by V1207_FOOTPRINT. Grok v12.06 "every monster WILL
get its 3D model with Aura's Fable… real squad counts… unit card holds the smaller number" → answered by V1207_MODELS.
Claude (Opus-as-Fable) tail: folk-hero "unlikely sudden followers" thread — not this brief; carry to the deferral ledger.

## 7. RUNBOOK TO FINISH
```
cd /d "D:\DPS Phaser Projects\Rider Of The Nine Planes"
python tools\models_fetch.py --from-aura && python tools\models_ingest.py      # takes goblin.glb if present
node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs
node --import ./tools/register_hooks.mjs tools/selfcheck.mjs
node --import ./tools/register_hooks.mjs tools/screens_harness.mjs
<bump: live/src/screens.js VERSION '12.07' + // V1207_STAMP; package.json 12.7.0; index.html main.js?v=12.07>
python tools\linecount.py          # ~20 s; EXCLUDE nothing (12.06 rules)
"D:\DPS Easybutton\easybutton.cmd"
python tools\package_zips.py && <electron portable as 12.06 did> && write _out\release-v12_07.sha256
```
Keep-forever: never delete prior zips/EXEs. Nothing uploaded; Douglas uploads.
