# AURA BREADCRUMB — Riders of the Nine Planes, after v8.30 (2026-09-19)

*Written by Claude for Aura, who takes the game next. Read this before the
ROADMAP's tail and before touching `live/src/game.js`. Everything here is
true as of the v8.30 zips; the hashes are in `_out/release-v8_30.sha256`.*

---

## 0. How to stand up and prove the game in ten minutes

```
cd "D:\DPS Phaser Projects\Rider Of The Nine Planes"
node --import ./tools/register_hooks.mjs tools/selfcheck.mjs          # 85 module self-checks
node --import ./tools/register_hooks.mjs tools/screens_harness.mjs    # fixtures 1–76 (75 = the holding, 76 = the sinews/faces/field/town)
for f in tools/*_harness.mjs tools/*_audit.mjs tools/*_parity.mjs; do node --import ./tools/register_hooks.mjs $f; done
"D:\DPS Polyglot UE5 Tool\polyitch\target\release\polyitch.exe" brag  # must exit 0
python -m polyasset budget --path .   # from D:\DPS Polyasset UE5 Tool; heavy tier (steam-extra/) reported apart
node tools/perf_soak.mjs --soak 40    # ~16.7 ms mean; re-run if the machine is busy — first readings lie
```

Live in Electron (the Odin/Grain/Go/Zig modules are only present here, never
in the harness): copy `_out/probe_v830.mjs` — it attaches CDP, starts a run,
and drives `settleClaim`, `tickStores`, `sinewsSeason`, `orderCampaign`,
`campaignSeason`, `ensurePerson`, `faceFor`, `enterCombatView`. The pattern
for any new probe is in `_out/probe_grain.mjs` (twenty lines).

Release recipe: bump `live/src/screens.js` VERSION, `live/src/linecount.js`
TALLY_VERSION, `package.json`; `python tools/linecount.py`; the gates above;
`python tools/package_zips.py`; `node node_modules/electron-builder/out/cli/cli.js --win portable dir`
(ALONE — it is a RAM event; electron-builder normalises `8.07.0` → `8.7.0`
in the file name, rename to the house version); copy the exe to the root as
`riders-of-the-nine-planes-v<ver>-win64.exe`; sha256 into `_out/release-v*.sha256`;
ROADMAP entry inserted ABOVE the previous newest (`### 2026-09-19 — v8.30`);
playbooks appended (`_playbooks/*` and `D:\DPS Phaser Projects\*` pads).
Version arithmetic: +0.01 × the magnitude of what shipped, stated in the entry.
KEEP-FOREVER: never delete a prior zip or exe. Nothing is uploaded to itch or
Steam by an agent.

---

## 1. The map of the machine (what owns what)

| Concern | Owner | Twin / kernel | Proof |
|---|---|---|---|
| The roll of the player's parcels | `ascent.holdings` (ascent.js `claimParcel`) | — | fixture 75 |
| **The one door** every parcel goes through | `game.adoptHolding(h, how)` | — | fixture 75 |
| The ground of a parcel, its produce, strongbox, goods, the garrison spectrum | `holding.js` | — | its self-check |
| The Surveyor's register (rights, unrest, corridors, revolts) | `surveyor.js` — **the JS twin is the only state**; the Odin (`odin/cadastre.odin`, `chancery.wasm`) is re-uploaded before it is read (`odinDirty()`), decides `cd_turn` / `cd_settle`, and is read straight back | `tools/surveyor_parity.mjs` |
| The board (lords, regions, claims, wars) | `greatgame.js`; `syncPlayer` is ADDITIVE since v8.18 | — | greatgame_harness |
| The campaign season (every house campaigns by Odin designs) | `campaign.js` + `game.campaignSeason` | `odin/campaign.odin` | fixture 73 |
| **The sinews** — income from ground, chest, supply, morale, power drift, company wings, campaign order | `sinews.js`; `greatgame.economySeason`; `game.sinewsSeason`, `syncCompany`, `orderCampaign` | — | fixture 76 |
| Armies at every scale | `battle.js armyOf` (takes `opts.scale`, `house.company`) → `fight` | `odin/battle.odin bt_*` | battle self-check |
| The artificers (a narrow gear slice per place) | `specialty.js`; `game.issueSpecialty`, `townSpecialty`, `adoptHolding` | — | its self-check |
| Faces and names | `faces.js`; `game.ensurePerson`, `faceFor`, `mountArtFor` | — | fixture 76 |
| The Total War field's look per plane | `battlefield.js PLANE_LOOK`; `game.paintFieldSky`, `paintFieldVectors` | — | fixture 76 |
| A town wearing its section | `townground.js`; `town.js generateTown({ ground })`; the painter in `game.drawTown…` | C `townplan.c` stamps the plan | fixture 76 |
| The tilt (flapping Lists) | `tilt.js`; judged by Grain `lists.gr`, crowd by `herald.gr` | Grain (started by the glue since v8.07) | fixtures 72, 74 |
| The music DB | `live/MusicManager.js` ← `tools/music_master.py` == `polyasset musicdb` | master `D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt` | audit in ROADMAP v7.98 |

The rule that saved this sitting twice: **wasm is an optimisation, never an
authority.** If two JS modules ever share a kernel's slots again, one of them
owns the state and the other calls `…Dirty()`.

---

## 2. What v8.30 wired (so you do not re-wire it)

**The 4X link (the ask Douglas weighted most):**
- `sinews.regionIncome(region)` reads a board region as three parcels of its
  plane through `holding.produce` on a cue-drawn census (`syntheticCensus`),
  so **every house's yield is what its ground pays** — the Slagworks pays
  iron and coin, the Bloomfield grain. `greatgame.step`'s arrears now use
  that yield (`houseInArrears({ yield })`).
- `greatgame.economySeason(season, playerIncome)` runs once a season from
  `game.sinewsSeason()` (called right after `payday()` in the season block
  in `game.js` ~line 3455): every rival's `chest`, `income`, `morale`,
  `power` drift (±4), `wingScale`; the player's house through
  `sinews.playerSeason` from the REAL remit and stores (drift −2…+4).
- `battle.armyOf(house, { scale })` multiplies every wing by supply × morale;
  `house.company` (set by `game.syncCompany()` each season: mounted
  followers → horse, foot followers → foot, muster → levy, garrisons → a
  square when defending) adds the player's real people as wings.
  `greatgame`'s war branch passes `wingScale` and calls `afterField` on
  both houses (streaks move morale).
- `campaign.planPlane(…, holdingGarrison)`: the player's parcels defend with
  the garrison actually standing on them (+20 + power); rivals' with power ×
  supply. `campaign.runPlane(…, playerBudget)`: the player's house campaigns
  when an ORDER stands.
- **The campaign order**: `C` on any Dominion page → `game.orderCampaign()`
  takes a quarter of the purse (≥20) into `this.campaignOrder`; at the
  season the player's local house runs `cp_season` with `coin × 1.5 + power`
  on every plane it holds; parcels it takes are set on the board and
  `adoptBoardGround` enters them on the roll; the order is spent (or the
  coin returned when no plane could act). Saved in `serializeRun`.
- The standings rows (`drawStandings`, ~line 34160) print each house's
  morale word and coin/season; `greatgame.moraleLine(lord)` exists for any
  page that wants the chest.

**Followers:**
- `game.ensurePerson(c, i)`: rolls `c.look` (faces.js), sets `c.race`,
  `c.sex`, and christens a roster noun name into `folkName(seed, i)` with
  the noun kept as `c.role`. Called from the party panel every frame
  (cheap), `portraitFor`, `drawInkBust`, the sheet, and after promotion
  (which now carries look/name/mount/record onto the new object — see the
  promotion block ~line 6255).
- `faces.paintFace` is a 48×56-cell pixel painter on an offscreen canvas,
  cached by `faceKey` (look + age bucket + scars + job headgear).
- `companions.followerForce(c)` = fighting power × horse × barding; used by
  the sheet, `syncCompany`, and the garrison shuffle's `followers` outcome
  should use it too (it uses a flat 6 per follower — see §4).
- The sheet (`drawChainPane`) shows the look line, the horse's picture
  (`mountArtFor`: remount art by arcana, or the named mount's own), the
  horse's barding, and the force line.

**The artificers:** `specialty.rollSpecialty(seed, census)` → none 52% /
workshop 24% / journeymen 14% / masters 8% / legend 2%; the slice is ONE
`kit.js` base item of a slot type the ground breeds; `issue()` wears it on
every follower without better (mount pieces onto `c.mount.barding`), sells
it at once for those already better shod, charges `price × worth` (masters
and legends free; a parcel you hold halves the price again). Issued at
`adoptHolding`, at `enterHall` (the town's and your parcels' on that plane).

**The field per plane:** `battlefield.PLANE_LOOK[arcana]` — glyph register,
ink ramp, water ink, contour style (width/dash/jitter/every), sky kind.
`game.paintFieldSky` draws sun / ember / halo / eclipse / lattice;
`paintFieldVectors` sets the dash and width. `bf.arcana` is set in
`openGreatField` from the scene or the plane.

**Towns:** `townground.townGround(census, seed, size, arcana)` → dominant
ground, form families (tilt in `town.formFor`), inks (street/plaza/garden/wall
in the painter), works (`layWorks` on plaza and garden tiles, drawn as
CP437 glyphs), market goods, and a `slant` (profession + tier — DATA ONLY,
see §4).

---

## 3. What v8.18 wired (the parcel that stays)

Three root causes of "the parcel vanishes, press Y again": `syncPlayer`
deleted board claims without roll entries; the campaign season reset the
Odin's slots the Surveyor read as its own; only dowry parcels were ever
filed. All three fixed; `adoptHolding` is the door; `holding.js` is the
economy; the strongbox is handed over at the hall; stores and the register
survive the save (`refileRegister` on load). Fixture 75 is the proof and
the specification.

---

## 4. ROADMAPPED — named, designed, not built (Aura's board)

Ordered by Douglas's emphasis. Each has a file, an anchor and an acceptance
test so it can be started cold.

1. **Towns of a profession, with tiers** (`townground.PROFESSIONS`, four
   tiers each: cavalier school, bardic town, one per arcana magic school,
   chirurgeons, smiths). The slant is rolled and printed
   (`groundLineOf`). NOT YET: the halls that use it. Design: a slanted town
   adds ONE building of the profession at its tier (`town.js` building
   services — see `roof-<service>.png` in `assets/gen/`) whose door opens a
   page: cavalier school → drills/Practicum entries at a discount and a
   tilt-yard sparring partner; bardic → the skald's songs (a morale buff
   for the company for N seasons, `sinews` `streak`); an arcana school →
   one spell of that arcana taught to a follower of the kind (or the
   player's Practicum); chirurgeons → healing and `regen`; smiths → the
   artificers' grade +1 for that town. Tier gates by town size (hamlet…seat)
   already computed in `slantOf`. Acceptance: fixture — a `city` with
   `slant.id === 'bard'` has a building whose door opens the page; the page
   draws; the buff lands on `playerLord.morale`.
2. **Goods as carried inventory items.** Parcel goods (`holding.GOODS`) are
   sold by the factor at the hall. NOT YET: carrying them (a trade-good
   slot in the baggage train `who.baggage`) and selling them in another
   town's market at that town's price (`townground.market` gives the
   town's leaning; a town short of a good pays more). Acceptance: carry ore
   from a stone parcel to a marsh town and sell above the factor's price.
3. **`co_*` — the columnar codec as the roster's save format.** The rivals
   roster (`rivals.js`, 256 riders × 8 int columns) is NOT in the save
   (`rivalsBegin` re-seeds it each March; standings and grudges are lost on
   load). `c/codec.c` (34 exports, varint/zigzag/delta/rle + FNV) is its
   shape. Job: eight columns per rider → `co_set_cell` … `co_encode` →
   base64 under `rivalsCo` in `serializeRun`; `co_decode` after
   `rivalsBegin` on load; a JS twin of `codec.c` so `save_harness` proves
   the round-trip without wasm. ROADMAP NEXT #1.
4. **The garrison spectrum's `followers` outcome should use `followerForce`**
   (holding.js `garrisonSpectrum` sets `plan.standing = followers × 6`;
   game.js `shuffleGarrison` could sum `followerForce(c)` of the ones who
   stay). Ten lines; fixture 75 already asserts consistency.
5. **The tally page for the sinews**: a Dominion tab (`dominion.MENUS`)
   listing every house's chest / income / supply / morale and your own
   campaign order history. `greatgame.moraleLine` is ready.
6. **Morale into the Odin battle**: `bt_add_*` takes strength only; morale
   rides the strength multiplier today. If `odin/battle.odin` grows a
   morale input, thread `sinews.moraleOf` through `battle.fight(opts)`.
7. **Grain feeds the garrison**: a parcel's garrison eats from the parcel's
   own stores before the muster does; unpaid AND unfed garrisons desert
   (unrest +, `garrisonStrength` −). `holding.account` is the place.
8. **Lithology `enum(u5)`** and **leftover `mu_*`** (ROADMAP NEXT #2, #3);
   testimony's `credibility` has no JS page.
9. **Field detail per plane**: the Ember corona could animate; the Rime's
   second moon could set; the wireframe `every`/`jitter` fields in
   `PLANE_LOOK.contour` are set but only `dash`/`width` are applied in
   `paintFieldVectors` — apply them (skip rows by `every`, offset by
   `jitter`) for the full "vector character".
10. **Playtest asks still open**: play a run from Y through three seasons on
    the exe and watch the strongbox and the order; hear the crowd turn in a
    full tilt against a lord.

---

## 5. Traps (each cost time this week)

- **The audits count names; they never call anything.** Five Grain engines
  passed every audit for twenty versions without running (`_start` never
  called). Probe one export per module live before believing a bridge.
- **Two writers, one kernel** (Surveyor + campaign on the Odin's nine
  slots). Owner + `odinDirty()`.
- **`syncPlayer` used to delete what it did not recognise.** It is additive
  now; do not "clean up" claims in it.
- **`makeCompanion` on promotion makes a NEW object.** Carry the person over
  (the block ~line 6255 lists the fields).
- **Heredocs in the Bash tool mangle backslashes.** Write patch scripts with
  the Write tool; use `python graft.py` to apply exact-match replacements
  with `assert s.count(old) == 1`.
- **electron-builder renames `x.0y.0` → `x.y.0`.** Rename the exe.
- **Soak readings right after a build read 25–33 ms.** Re-run; the honest
  number is ~16.7.
- **Never run two music harvesters at once** (shared cache); the master
  now keeps `_out/master_backups/` before every rewrite.

---

## 6. Where everything else is written down

- `ROADMAP.md` — newest entries first under the 2026-09-19 headings
  (v8.30, v8.18, v8.07, v7.98, v7.85, v7.80); the NEXT list at the very
  tail; the line-count, polyasset and budget blocks are regenerated, never
  hand-edited.
- `_playbooks/` — AGENTIC_SESSION_HYGIENE (method), POLYGLOT_ITCH (kernels),
  POLYASSET (assets and budget), MUSIC_CONVERSION (the master file),
  ELECTRON_DESKTOP (the wrap), STEAM_PROFESSIONALISM. The same pads live in
  `D:\DPS Phaser Projects\`.
- `_out/` — every graft script of these sittings (`graft_*_v8*.py`), the
  probes, the harness sweeps (`harness_sweep_v8_*.txt`), the release
  digests, the perf soaks, the screenshots (`v820_dominion_shot.png`,
  `v830_field_ember.png`).
- The tools: `D:\DPS Polyglot UE5 Tool` (polyitch 0.1.16 — the glue starts
  Grain) and `D:\DPS Polyasset UE5 Tool` (polyasset 1.23 — budget tiers,
  musicdb backups); both snapshot into their `prior versions\`.

---

## 7. polyjev (new, 2026-09-19) — the third tool

`D:\DPS PolyJEV UE5 Tool` — PREPREP names the slices where an AI
decision-assistant ("Jev") would help (this game's `docs/JEV_PREPREP.md`:
top slice `decide:greatgame._agendaFor`, a lord's agenda rolled from his
coat); SWEEP asks ONE question under a hard $5 cap and stops. **Nothing has
been spent; the sweep refuses until Douglas writes `JEV_DOCTRINE.md`.** Do
not run `--spend` on his behalf. Read the tool's ROADMAP §"Aggregate
learnings" before touching `polyjev/preprep.py KINDS`.
