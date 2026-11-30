# CLAUDE 12.35 HANDOFF — rotation that follows the unit, and tails (written 2026-11-16 by Claude Opus 5.5 at the end of a 5-hour window; NOTHING here is applied)

Douglas, 2026-11-16: "with only 15% left then : without code committals ... write proposed code/details super well in a handoff for the next
version ... plus any 3D modeling asset stuff you want to do to facilitate the rotation or further supported mounts". So: every code block
below is a PROPOSAL; the only new files are staged under `_out/claude-v1235/` (a tail kit and its probe). `live/`, `tools/` and the polyasset
canonical are untouched since the 12.34 seal.

Read with: `docs/CLAUDE_1235_MIDPOINT.md` (the list), `docs/CLAUDE_1234_MIDPOINT.md` (Douglas's rotation and tail asks in his words),
`docs/CLAUDE_BREADCRUMB_v12_34.md` (the spikes), `docs/CLAUDE_SURGE_PLAN_1232.md` (seal order and traps).

---

## 0. The order for 12.35, with what each cost this session

| step | what | est. budget |
|---|---|---|
| 1 | ROTATION measure (§1.3), then fix A (§1.4), then its gate | 8-10% |
| 2 | 2D-wing fallback (§1.5), only if §1.3 finds it ever draws the commander | 4-6% |
| 3 | Tail kit into polyasset bodykit 1.41.0 (§2.2, staged and probed already) + recipes | 6-8% |
| 4 | Tail-strike AI + toss (§2.4), gated like 12.34's spikes | 8-10% |
| 5 | The marque's thrower glyph (§3) | 1% |
| — | Seal: stamp → linecount → battery (~30 min wall; ~2% budget) → records → ship (~9 min) → verify_asar → gentle release | ~10% |

Measured this session: the 12.34 battery waited ~40 min on the gentle lock held by ANOTHER project's ship
(`Epic AI MegaJam ... ship_house.py --run`, `gentle.py run --preset ubt --deadline 10800`). Never go around the lock; queue behind it
(`while gentle preflight ... PREFLIGHT-WAIT lock held; do sleep 15; done; go.sh`), and say so in chat.

---

## 1. ROTATION — "he saw his cavalier riding the dusk-bat but it didnt really rotate its angle when rotating the playfield";
## "it should also intelligently rotate the procedural wings attached to the body"

### 1.1 What is known (read in the code, with lines; 12.33-12.34)
- The drag-rotate is `battlefield.camDrag` (`live/src/battlefield.js:649`): mode 'rotate' changes `cam.heading` (and `cam.pitch`).
- The field hands the LIVE camera to the 3D painter: `game.js:35423` `FIELDMOUNTS.paintMan(ctx, MODELS, fm, px, py, hPx, c3.cam, u, ...)`.
- `fieldmounts.paintMan` (`live/src/fieldmounts.js:156`):
  `const heading = ((cam && cam.heading) || 0) + ((u && u.dir < 0) ? Math.PI : 0) + Math.PI;`
  and both the mount and the rider are painted with this heading (the rider minus its MODEL_YAW). So the body DOES follow the camera —
  `_out/claude-v1233/rotate_tour.js` stills (`_out/claude-v1233/rot/`) show the Dusk-Bats changing (at 135° their spread wings face-on).
- `monstermodels.paintCore` caches sprites by heading in buckets of `B_HEAD = Math.PI / 12` (15°; `monstermodels.js:177`), so a turn
  shows in 15° steps — fine when zoomed, subtle at the field's distance.
- **THE GAP (certain, by reading):** the unit's real facing is `u.heading` — the field turns it toward its target
  (`battlefield.js:2739-2743`: `targetHeading = Math.atan2(dx, dz)`, eased at `timeStep * 8`; `:2845` rate-limited wheel), and a routed
  unit turns to run (`:2659` `u.heading = u.dir > 0 ? Math.PI : 0`). `paintMan` ignores `u.heading` and uses only the SIGN of `u.dir`.
  So a wing that wheels, charges on a diagonal, turns to a flank, or runs away is drawn still facing straight across the field — a
  fleeing wing is drawn facing the enemy while it runs. Its wings (part of the true body) inherit the same wrong yaw.
- **The 2D fallback (certain, by reading):** when the 3D body or rider is not loaded (`paintMan` returns false), the field draws the 2D
  sprite and `skyanim.paintWings` (`live/src/skyanim.js:134`, called at `game.js:35369`). `paintWings` takes NO camera and NO facing:
  its two wings are always spread symmetrically sideways on screen (as if seen from directly behind), so they never turn with the view.

### 1.2 Why the formula is right except for the facing (the derivation, so 12.35 need not re-derive it)
- The field camera sits at `L - (sin h, cos h) · d` (`battlefield.orbit`), so seen from a unit it is at world azimuth `h + π`.
- `paintCore` renders with its own camera at `(sin H, cos H)` around the model (`monstermodels.js:231/300`): `H` is the camera's azimuth
  in the MODEL's frame (after `yawOf`/MODEL_YAW turns every model to face +z).
- A unit facing world angle `ψ` (forward = `(sin ψ, cos ψ)`, the same convention as `atan2(dx, dz)` above) sees the camera at model
  azimuth `(h + π) − ψ`. Today's code is exactly this with `ψ = 0` for `dir > 0` and `ψ = π` for `dir < 0` (left wings advance along +z;
  the routed rule above confirms: a left wing running gets `π`). So the fix is to put the real `ψ = u.heading` in.

### 1.3 MEASURE FIRST (proposed probe, ~2%): does Douglas's build ever draw the 2D fallback for his own wing?
Douglas plays the itch BROWSER build (memory: douglas-playtests-on-itch). If the GLB/manifest for the rider or the Dusk-Bat is not loaded
in the browser, `paintMan` returns false and the 2D sprite + `paintWings` draw instead — and those can never rotate. The counters already
exist: `game._mounts3d` (3D bodies drawn) and `game._wingsDrawn` (2D wings drawn).
1. Electron overlay tour (copy `_out/claude-v1233/rotate_tour.js`): eight headings (0..315 step 45), the commander's wing on
   `giantbat` and on `pegasus`, `cam.zoom 2.6`, the camera PINNED on the commander each step (the shots-tour lesson: overlay painters,
   one-step-late camera). Each step returns `h${deg}-m3d${g._mounts3d}-w2d${g._wingsDrawn}` so the still's NAME carries the counters.
2. The same in the BROWSER: serve the itch zip's folder with `python -m http.server` (port 8130; muted) and load it in Electron's
   BrowserWindow from `http://localhost:8130/` with the same tour (RNP_SHOTS_SCRIPT) — this is the path Douglas uses.
3. Ask Douglas (only if 1-2 disagree): in a battle on the Dusk-Bat, press F8 and send the dump. PROPOSED (one line in the F8 recorder's
   battle section): record `mounts3d`, `wingsDrawn` and `c3.cam.heading` so the dump answers it.

### 1.4 FIX A (proposed graft `_out/claude-v1235/graft_v1235_body_facing.py`) — the body follows the unit's own facing
```python
g.file("live/src/fieldmounts.js", "V1235_BODY_FACING", [
    ("  const heading = ((cam && cam.heading) || 0) + ((u && u.dir < 0) ? Math.PI : 0) + Math.PI;",
     "  // V1235_BODY_FACING - the body faces where its unit faces (u.heading: the field's own atan2(dx, dz), turned as it wheels, charges\n"
     "  // and runs), seen from where the camera is (cam.heading + PI, see the 12.35 handoff 1.2). A unit with no heading keeps 12.34's\n"
     "  // left/right facing. Knob setBodyFacing(false) = 12.34.\n"
     "  const face = (FACING_ON && u && Number.isFinite(u.heading)) ? u.heading : ((u && u.dir < 0) ? Math.PI : 0);\n"
     "  const heading = ((cam && cam.heading) || 0) + Math.PI - face;"),
    ("export function paintMan(",
     "let FACING_ON = true;   // V1235_BODY_FACING\nexport function setBodyFacing(v) { FACING_ON = !!v; return FACING_ON; }\n\nexport function paintMan("),
])
```
Notes: the rider uses the same `heading`, so it turns with its mount (no second change). The `+ Math.PI` of the old line and the
`(dir<0 ? π : 0)` term are both inside the new one (`ψ = 0` → `h + π`; `ψ = π` → `h`, which is the old `h + 2π`).
**Gate (tools/v1235_harness.mjs, 1):** EQUIVALENCE AT DEPLOY — build a field (`BF.makeField(CUT.hostScene(...), 101)`), and for every unit
before the first tick assert new heading ≡ old heading (mod 2π, within 1e-9); if any unit's deploy `u.heading` is not 0/π for its side,
that is a finding to record, not to paper over (check `battlefield.js:3022`/`:3039`, which set 0 and π).
**Gate 2:** after 200 ticks of `advanceTactical(bf, 0.05)` at least one wing's `u.heading` differs from its deploy value by > 15°, and
`paintMan` is handed that heading (spy on a fake `MM.paintCore` recording `opts.heading`) — the body turned with the unit.
**Gate 3:** a routed wing (`u.broken = true` then a tick) is handed `cam.heading + π − (dir > 0 ? π : 0)` — it is drawn running away.
**Look:** the overlay tour of §1.3 at 0/90/180/270 with a wing ordered to wheel 90° (`u.order='move'` to a point on its flank).
**Risk:** H15/emplacement/footprint code that reads `fm`/sprite headings? grep `paintMan(` and `heading - yawOf` before grafting;
the battery's screens/v1229/v1232 gates touch painters.

### 1.5 FIX B (proposed, only if §1.3 shows the 2D path drawing the commander) — the 2D wings know the view
`skyanim.paintWings(ctx, u, k, t, x, y, hPx)` → add `view` (radians: `cam.heading − face`, 0 = seen from behind) and `only`
(-1 far wing, +1 near wing, 0 both = today):
```js
// V1235_WINGS_VIEW - seen from behind (view 0) the wings spread across the screen; seen side-on they point at / away from the camera, so
// the span foreshortens by |cos view| (never below 0.22, a wing is never a line) and the NEAR wing is drawn after the body, lower.
const fore = view == null ? 1 : Math.max(0.22, Math.abs(Math.cos(view)));
const nearSide = view == null ? 0 : (Math.sin(view) >= 0 ? 1 : -1);
const span = mH * S.span * fore;
for (const s of [-1, 1]) {
  if (only && view != null && (s === nearSide) !== (only > 0)) continue;
  const depth = view == null ? 0 : (s === nearSide ? 1 : -1) * Math.abs(Math.sin(view)) * mH * 0.10;   // near wing a shade lower
  ... (today's strokes, with tipY/wrY += depth)
}
```
and at `game.js:35369` call it twice: `only = -1` before the body sprite, `only = +1` after it, both with
`view = c3.cam.heading - (Number.isFinite(u.heading) ? u.heading : (u.dir < 0 ? Math.PI : 0))`.
Gate: the selfcheck at `skyanim.js:228` extended — at `view = π/2` the stroke span is ≤ 0.3 of the `view = 0` span, and `only=+1` draws one wing.

---

## 2. TAILS — "add prehensile procedural Tails to the flying creatures and any other monster that would have a Tail Attack, and then some AI
## governing that and the same toss mechanisms ... where their species directly is supposed to have it based on our Lore"

### 2.1 The lore (confirmed 2026-11-16; our own lore names none, so the SRD rules)
- **Dragons** (SRD 3.5 true dragon): **tail slap** from Large size (one secondary attack, −5, 1½ × Str); **tail sweep** from
  Gargantuan — a half circle behind the dragon (30 ft across; Colossal larger; sources differ on radius vs diameter); **crush** from Huge.
- **Wyvern** (SRD 3.5): a **sting** (1d6+4 + poison, Fort DC 17, 2d6 Con); no slap, no sweep.
- **Manticore**: the spike volley (12.34 shipped it); its tail is also its launcher.
- **Salamander / sahuagin**: tail slap (the salamander's starts a grapple and burns).
- **Ours** (`data.js` mounts): the Letter-of-Marque Manticore (`marque`), the Magma Salamander (`salamander`), and the drake line —
  `wardrake`, `tariff`, `escrowdrake`, `clockdrake` (drakes: Large → **tail slap**) and `consignment`, `writwyrm`, `firedwyrm`
  (wyrms: apply the lore stature rule, memory `rider-lore-stature-rule`; Gargantuan or larger → **tail sweep** too). We have no wyvern
  and no sahuagin: the sting stays on the shelf for later games.

### 2.2 The rig — STAGED and PROBED: `_out/claude-v1235/proposed/tailkit.js` (+ `probe_tailkit.mjs`, output `probe_tailkit.txt`)
A chain of named joints like the wing rig: `tail:root` (aimed by `dir`), `tail:0..n-1`, `tail:tip` (+ a tip: spikes / sting / club /
spade / fin). `poseTail(grp, {curl, lash, wave, amp, sweep, phase})` spreads curl and lash down the chain with a travelling wave;
`TAIL_POSES` = rest, curl, lashL, lashR, sweep (phase 0..1 runs −90°..+90°), snap (the scorpion arc over the back); `tipOf(T, grp)`
gives the tip in the body's space (where spikes or a sting leave from). MEASURED (`probe_tailkit.txt`, on the shelf's own bodies):
- drake: curl lifts the tip 0.22 → 1.11; lash swings it to x ±0.57; the sweep runs x −0.62 → +0.62 behind (deepest z −1.81); the snap
  puts the tip at y 1.00 against a body top of 1.04 — all OK.
- a manticore (the shelf's `greatcat` + `wings` membrane at the shoulder + a 9-joint spiked tail): both wings rigged, six spikes at the
  tip, the snap raises them to y 0.96 over the back — OK.
Into polyasset (canonical `D:\DPS Polyasset UE5 Tool\polyasset`, then vendor into Riders): bodykit 1.41.0 gains `case 'tail':
out.push(buildTail(T, m, p, M[p.tipMat] || M.claw))` in `part()` (`bodykit.js:316` switch), `pose()` (`bodykit.js:273`) gains
`if (frame.tail) poseTail(grp, frame.tail)`, and the exports `TAIL_POSES`, `tipOf`. The drake recipe's ONE static tail tube (the probe
found it: the only tube reaching back past z −0.3) is replaced by `{"kind": "tail", "root": [...], "dir": [0, -0.15, -1], "len": 0.9,
"segs": 10, "radii": [0.07, 0.012], "tip": "spade"}` — VALUE-PRESERVING at rest (12.33's lesson: measure the rest pose against the old
tube's end point; the probe's rest tip is at z −1.77). New recipes: `manticore` (as probed; feline head + mane until a human-faced
head type exists; Douglas's lore check), `salamander` (the serpent recipe + four short legs + a fin-tipped tail), `wyvern` (drake
without forelegs + `sting`; for later games). Shelf records: forms.json entries, licence `house`, origin "Riders 12.35, probed".

### 2.3 Wearing it in Riders
truebodies today rigs only the nine winged mounts (`BODY_OF`). The drake line is drawn by monstermodels' GLB forms (Aura's). Two ways:
(a) a `TAIL_ON` overlay — build the tail alone (tailkit on the shelf) and add it to the GLB body's group at a measured rump point per
form (`meshes.json` gives each mesh's facing and bounds); (b) shelf-built drakes like 12.33's winged mounts. **Recommend (a) first**
(Aura's drakes stay; only a tail is added), measured: the tail root sits inside the GLB's rear bounds (bbox), no gap > 0.03 body heights.

### 2.4 The tail-strike AI and its toss (proposed `live/src/tailstrike.js`, V1235_TAIL_STRIKE)
```js
// who: a wing whose mount's lore gives a tail attack (TAILED = { wardrake:'slap', tariff:'slap', escrowdrake:'slap', clockdrake:'slap',
//      salamander:'slap', marque:'slap', consignment:'sweep', writwyrm:'sweep', firedwyrm:'sweep' } - sweep only where the stature rule
//      makes it Gargantuan; Douglas confirms the wyrms' size).
// when: the field's tick, the wing alive and not routed; a foe within REACH (slap 1.2 contacts, sweep 1.6) in the REAR ARC
//       (|angle(u.heading, foe - u)| > 100 deg) OR the wing locked in melee (a slap at the press); every RELOAD s (slap 3.0, sweep 5.0).
// bite: one rule with the melee - kill = the wing's own melee exchange this second x SLAP_SHARE (0.5: the SRD's secondary at -5) or
//       SWEEP_SHARE (0.8, across every foe in the half circle, split by men) - measure both against a no-tail field (12.34's method).
// toss: a sweep throws clumps out of a levy mass the way the Roc's grab does (bf.tossed entries; the 12.31/12.32 hurl, measured at the
//       grab in 12.33: ~10 units) - reuse that function, do not write a second throw.
// pose: rest while idle; lash (wave 0..1 at the gait) while moving; sweep phase 0..1 over 0.6 s at a strike; snap at a spike volley
//       (u.loosedAt within 0.35 s and stageShot.spikes) - read in truebodies/monstermodels' frame choice like the wing rig's frames.
```
Gates (tools/v1235_harness.mjs): only TAILED mounts strike; a slap needs a rear/flank foe or melee; a sweep hits every foe in the half
circle; kills against a no-tail control on seed 101 (report the numbers, Douglas judges the balance); the toss lands where 12.33
measured; knob `setTailStrike(false)` = 12.34. The spikes then leave from `tipOf` (projected) instead of the wing's marks.

---

## 3. Small, owed by 12.34
- The marque's men show the bow glyph (`battlefield.weaponGlyph`, `isShooter` branch) while they hold spikes. Proposed:
  `if (TAILSPIKES.hasTailSpikes(u)) return loosed < 0.35 ? MARK.slash : MARK.pole;` before the bow's return (a thrower, not a bow).
- Carried: shelf heads textured (12.33); works vs a stone (Douglas); the glyph/canvas height projection (12.29); `disorderUntil` (12.30).

## 4. Questions only Douglas can answer (ask in one multiple-choice round at the start of 12.35)
1. On the Dusk-Bat, was the rotation problem in the itch browser build (as usual)? (decides whether §1.5 is needed)
2. The wyrms (consignment, writwyrm, firedwyrm): Gargantuan by our lore — do they get the SRD's tail sweep?
3. The manticore's face: the AD&D man's face, or a lion's (the shelf has no human-faced head yet)?
4. Tail-strike balance: report the measured kills first, then ask.

Sources (2026-11-16): SRD 3.5 dragon and wyvern via d20srd.org (`/srd/monsters/dragonTrue`, `/srd/monsters/wyvern.htm`), cayzle.com
3Esrd monstersDrtoDw; manticore via d20srd.org and 5thsrd.org.

## 5. MEASURED at the end of the window (read-only probe `_out/claude-v1235/proposed/probe_facing.mjs`, output `probe_facing.txt`)
- AT DEPLOY Fix A (1.4) equals 12.34 exactly: 5 units (seed 101, 6 foot + 2 + 2 horse vs 8 foot + 3 levy), 0 without a heading, worst |new - old| = 0.000000 rad over four camera headings. So Fix A changes nothing until a unit turns: gate 1 will pass as written.
- IN THE FIGHT 12.34 draws bodies away from where their units face: at 10 s max 12 deg (no unit past a 15-deg sprite bucket); at 30 s max 180 deg, 2 of 5 units past a bucket - a wing drawn facing the opposite way from where it is going (running, or turned about). This is the measured size of the rotation gap Fix A closes.

## 6. STAGED AND PROVEN, ready to apply (2026-11-16, the last 7%; still nothing applied to live/)
- `_out/claude-v1235/graft_v1235_body_facing.py` - V1235_BODY_FACING (fieldmounts: knob `setBodyFacing`, body faces `cam.heading + PI - u.heading`) + V1235_THROWER_GLYPH (battlefield.weaponGlyph: a marque wing holding spikes shows the javelin's slash when it looses, a pole otherwise). `--check` against the 12.34 tree: CHECK OK, 2 files, every anchor count 1.
- `_out/claude-v1235/v1235_harness.mjs` (copy to `tools/` with the graft) - 4 gates: deploy equivalence; a 90-deg wheel drawn 90 deg (mount and rider); a routed wing drawn running + knob off = 12.34; after 30 s of a real fight every body within a 15-deg bucket of its unit.
- RED BEFORE: on the live 12.34 tree it fails 3 of 4 (`_out/claude-v1235/logs/v1235_before_graft.txt`: a 90-deg wheel drawn 0 deg; a rout drawn 0 deg; worst 180 deg in the fight).
- GREEN AFTER: the graft's own pairs applied to a SCRATCH COPY of live/ (scratchpad `livecopy`, not the tree): v1235 OK 4 (`_out/claude-v1235/logs/v1235_after_graft_scratch.txt`; worst 0.0 deg).
- To apply in 12.35: go.sh body = `python _out/claude-v1235/graft_v1235_body_facing.py --check && python _out/claude-v1235/graft_v1235_body_facing.py && cp _out/claude-v1235/v1235_harness.mjs tools/ && node --import ./tools/register_hooks.mjs tools/v1235_harness.mjs`; then LOOK (the overlay tour of 1.3 at 0/90/180/270 with a wing wheeling) and run v1229/v1232/v1233 + screens before the battery (painters).
