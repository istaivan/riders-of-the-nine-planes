# WONDER → CLAUDE HANDOFF — mid-sitting swap (2026-10-13)

Douglas stopped this Wonder sitting at ~98% of the session to swap to Opus.
This file is the exact state. Preserve the shipped checkpoints; do not
restart orientation from zero.

## Shipped and preserved

- **v9.28** (battle package): battery 42/42, zips/EXE/depot/receipt done.
  Receipt `_out/release-v9_28.sha256`; portable EXE 530.6 MB
  `922a14ad…77f297735f2`. Detail: `docs/WONDER_BREADCRUMB_v9_28.md`.
- **v9.38** (towns/resources): battery 42/42, zips/EXE/depot/receipt/roadmap
  done. Receipt `_out/release-v9_38.sha256`; portable EXE 530.6 MB
  `c5cc3ad3…428e2c0932a`. Detail: `docs/WONDER_BREADCRUMB_v9_38.md`,
  ROADMAP entry at `ROADMAP.md` (search `v9.38 — WHAT A TOWN MAKES`).
- Nothing was uploaded to itch or Steam. Douglas uploads.
- Note: breadcrumb delivery stamps and roadmap entries were written after
  packaging in house order, so the shipped FULL zips hold the pre-stamp
  copies of those two docs.

## Exactly where I stopped

1. **JavaScript error box (diagnosed, fix drafted, NOT applied).**
   Douglas saw a separate “JavaScript error” box he had never seen.
   Evidence: no error text in any battery/build/shot log; a fresh packaged
   probe exits cleanly; F10 passes in every wired state on a fresh run;
   no first-party `alert` and no ROT WebGL backend exists to spawn one.
   At first inspection a still-running probe instance from this sitting
   (the v9.38 `RNP_PROBE` launch) had its renderer child absent; by the
   next inspection it was gone. Best current reading: Electron's default
   main-process error dialog from that lingering instance, exact stack
   lost on dismissal (inference, not observed). Root defect regardless:
   `desktop/main.js` keeps no uncaught-error log.
2. **Error-capture + F10 graft is written but NOT landed.**
   `_out/graft_errf10_v944.py` patches `desktop/main.js` (main/renderer
   error capture to `saves/error.log`, dialog naming the log),
   `live/src/debugcheats.js` (cheat-key rule + per-press grant counts),
   `live/src/game.js` (`debugTestGrants`), and `live/src/screens.js`
   (help text). First run FAILED on a desktop anchor
   (`createWindow();\n});` count 0) and aborted before writing any file.
   I fixed the anchor to `app.whenReady().then(createWindow);` and fixed
   a heal-phial fallback bug in the draft. **The rerun's approval was
   cancelled at the swap, so the graft is unapplied and unproved.**
   `_out/wonder/go.sh` BODY still holds that graft+prove bundle
   (graft ×2, `node --check desktop/main.js`, selfcheck, screens,
   F10 shots). Next action: run the fixed line
   `& "C:\Program Files\Git\bin\bash.exe" _out/wonder/go.sh` (escalated),
   read `_out/wonder/logs/graft_errf10.log` FIRST if exit ≠ 0, then chase
   any suite exit. Review `app.exit(1)` on main-uncaught before shipping;
   that choice was mine, not Douglas's.
3. Diagnostics on disk: `_out/diag_probe_v938.ps1` (clean repro: started,
   exited 0, no dialog; it stops its own instance), `_out/scene_diag_f10.js`
   (all six F10 steps returned ok names), shots in `_out/shots-diag-f10/`,
   `_out/shots-towns-v938/`, `_out/shots-battle-v928/`.

## Newest Douglas steers not yet built (in his order)

### A. Town grants must weigh clout, not lock on a bodyguard — PROBE FIRST

Douglas, verbatim sense: after being upjumped 1/5 of the way to Emperor,
the player's individual clout could not convince a town to become their
territory merely for lack of a personal bodyguard/main retinue. Town
grants must NOT be a hard lock on that. Holding other lands must be
recognized, and faction size must increase the chance by **the Right
Amount**. Not probed yet: find the actual grant/convince check (start at
`claimParcel`, `grantParcel`, town-taking and any bodyguard/retinue gate),
measure what it reads today, then replace the hard prerequisite with a
weighted clout sum (rank, lands/parcels held, faction size/power, fame,
retinue as one factor among them). Balance the weights against the
existing chance so a large faction is meaningfully likelier, not certain.

### B. F10 test-grant slant (drafted in the graft above)

Core elevation unchanged (1/5 per press, 5 max, never the throne). Each
press additionally, in ALL wired contexts (play 17846, march 18464, town
18958, paused 19005 at last reading): hire 2 elite retainers in elite
gear (real `makeCompanion`/`enlistFollower`/`makeItem` at debug depth),
grant 2 extreme pack items and an EQUAL 2 powerful utilities (grand heal
phials), modest garrison boost (+2) and army/power boost (+2) — expressly
so party, kit, pack, muster and dominion menus can be tested. The standing
rule is already written at the top of `ROADMAP.md` ("Standing cheat-key
rule") and in the graft's `debugcheats.js` header text. Check the draft's
garrison cap expression and utility loop by eye before trusting them.

### C. Resistance progression (not probed yet)

All the player's followers AND enemies/rivals alike should be on an
ascending mid-to-late-game attempt to gain resistances to attack types in
their gear choices. Town resource collection, forging and manufacture
chains should feed it; artisans and Great Persons can help. Rare wonders
may grant a resistance buff to everyone in a faction. Same one-function
symmetry as everything else; tie material/rare inputs to specific attack
types (arcana at minimum) through `towncraft` rares and artisan/Great
Person machinery.

### D. Agents and spies in Inns, then procedural wonders and caravans

- Agents: TW (Shogun/Medieval) + Civ/CtP/ToT classes, met/hired in town
  Inns, 8/16-bit Nintendo presentation. Hooks standing: inn service
  (`restAtInn`), `companions.tavernOffer`, household-spy disclosure reads
  `this.spiesOn[f.name]` in `disclosureOn` (game.js ~12283) but NOTHING
  writes `spiesOn` — an authored-but-not-delivered wire to land first.
  Agents must ship the shared mission function the wonders call:
  spy, sabotage, assassinate, steal plans/relic, escort and intercept
  caravans, counterintelligence, diplomacy/coalition work.
- Wonders: PROCEDURAL and history-fit only — generated name, materials,
  and effect from chronicle deeds, houses, places and rares as each
  world's plot unfolds; never real-world or Sid Meier clones. EVERY
  wonder's headline effect is faction-wide or broader (plane, Reach,
  world, magic, mounts, sinews, relief, gates, Seal), varied, tied to
  its deed; rare ones grant faction-wide resistance (see C). Projects
  are PUBLIC world events: rising wonders frighten rivals into agent
  sabotage, relic races (Raiders of the Lost Ark is Douglas's picture),
  caravan interception, coalitions, and war before completion; the
  player's agents defend, escort, counter-spy and race rivals in kind.
- Caravans: physical, ferrying wonder materials early-Civ style; rich
  inventory/gold when captured; capture provokes powerful armed response
  from the victim; the player's own caravans are attacked equally
  disastrously through ONE shared attack function. No physical caravan
  entity exists yet; build on carried trade + relief/war hooks. Every
  new persistent entity follows the WP4 save pattern (additive optional
  `serializeRun` field with old-save default + round-trip self-check).

### E. Standing WP deferrals after that

WP4 rivals roster in the save (codec BUILT in `c/codec.c`, no save field
yet — ship this before wonder/caravan save fields), WP3 walk-in hall door
(inn door pattern helps), WP7 `mu_*` only (lithology probed BUILT in
`zig/ground.zig`; do not re-probe it into existence), WP8 sky data fields
(corona/second-moon data over the hardcoded switch, pixels identical
first), relief extras, D wagon intercepted. Ledger:
`docs/DEFERRAL_LEDGER.md` (v9.28 and v9.38 updates at its end).

## What v9.28 and v9.38 actually contain (so you trust the tree)

- v9.28: `heraldry.liveryOf`; patterned per-wing standards + livery tabards
  in `battlefield.js`; commander flags at 11px floor; `battleArms`
  lord/faction/chronicle resolution and `armsByName` relief livery;
  `battlefield.unitCards` + `game.paintBattleCards`; pitched flights
  styled arc (oriented head + ground shadow) and beam (contiguous +
  flare), styles stamped in `cutaway.js`/`generalship.js`.
- v9.38: new pure `live/src/towncraft.js` (12 rares, feeding rule,
  supply lines, improvement progression, `assessTown`,
  `advancedFromCrafts`); `country.townYield` composes craft (rare pay at
  sent share, +1 coin per standing improvement); `armyOf` reads
  `opts.advanced`; `game.battleAdvanced` counts it per house;
  `sinews.companyWings` takes siege/flyers/retinue; March + plane
  overlays show rares; `describeMarchTile` names resource + fed town
  (look AND hover); `paintSupplyLines` draws dotted lines with a
  travelling packet; city screen reads RARE GROUND / IMPROVED / NEXT /
  ADVANCED; seven Ultima/Famicom town FORMS over existing families.
  Honest limits: beam flights are harness-proved, not photographed (no
  device wing fights at host scale); supply lines are geometry-proved
  but none was visible on the photographed seed (no worked site within
  reach of a town); Ultima NPC day/night schedules were NOT built.

## Orientation already paid for (do not re-buy it)

- All findable histories were recovered by bounded tails: Claude 4 logs
  in `~/.claude/projects/D--dps-phaser-projects-Rider-of-the-nine-planes`
  (main `48bed3ae…` ends v9.20 shipped 42/42); Codex cwd-matched
  rollouts 2026-09-16, 09-27, 10-03 (tails end at usage limits); Muse's
  own 2026-10-13 sessions `01a1371b…` and `01a13726…` (record stands in
  the WONDER breadcrumbs); Antigravity brain `5d020d26…`; Grok
  `01a04664…` and `01a0abc7…` in the Rider bucket; Aura by breadcrumbs.
  **Freebuff store NOT FOUND** at searched C: levels — needs a path from
  Douglas. Tails log: `_out/wonder/logs/orient_tails.log`; structural
  map: `_out/orient-map-20261013.txt`.
- Read in full and current: `docs/CLAUDE-TO-META-WONDER.md`,
  `live/AGENTS.md`, `_playbooks/META-MUSE-WONDER-PLAYBOOK.md` (I added
  changelog entry 2026-10-13i: root counts-only, PYTHONUTF8, PowerShell
  UTF-16 logs, bounded search slicing), Polyglot Itch + PolyAsset,
  all 16 breadcrumbs, the ledger. The rest of `_playbooks/` is mapped
  by headings + last sections in the orient map, not read line-by-line.
- MCP: `filesystem-dps` is present and enabled in
  `C:\Users\exede\.config\muse\settings.json` (optional, pinned server,
  rooted at `D:\DPS Phaser Projects`). It loads on the NEXT Muse launch;
  it was never live in my session. Do not re-add it.
- This folder is NOT a git repo. Changes go in `_out/graft_*.py`
  exact-match idempotent scripts; whole logs to files; ship steps on
  their own prompted lines; probes muted; check who is live before
  touching `live/`; never name an unmeasured cause.

## Working the shell here (learned the hard way)

- Default sandboxed PowerShell FAILS on this folder (sandbox ACL: "no
  DACL"). Escalated PowerShell works and runs as administrator
  (`admin=True`, measured). Prior Wonder mode: on-request approvals,
  file tools first, routine shell through the one fixed line
  `& "C:\Program Files\Git\bin\bash.exe" _out/wonder/go.sh` with the body
  rewritten by file tools (its guard refuses deletions/network/ship).
  I asked Douglas once for that line as localPersistent; whether he set
  it is his UI state, not recorded here.
- Ship recipe that just worked twice: version graft → linecount →
  battery (read SUMMARY whole) → polyasset budget → zips → `npm run dist`
  alone → `check_portable` → verify_asar (copy previous, update markers)
  → depot → muted probe → release receipt → roadmap entry script →
  stamp breadcrumb. PowerShell `>` makes UTF-16 logs the file reader
  chokes on; measure artefacts directly instead.
- GUI probes launched with `& exe` do NOT block the shell and may linger;
  verify the process you started is gone before ending a turn.

## Open Douglas-only items (unchanged)

- Contributor vs Standard mode: still undecided; ask before changing.
- Uploads remain Douglas's.
- Parent-copy sync of the Wonder playbook still needs his approval
  (outside-workspace write, never-auto).
- Freebuff store path, if its histories are wanted.

## First moves for Opus, in order

1. Re-run the fixed `go.sh` body (error+F10 graft) and chase exits.
2. Probe and fix the town-grant clout lock (section A) — Douglas hit it
   in play, so it outranks its size.
3. Ship that as v9.44 by the recipe above (version graft filenames
   already assume 9.44 in comments; screens/package still say 9.38).
4. Agents in Inns (land `spiesOn` first), then procedural wonders and
   caravans on the shared mission function, baking in section C's
   resistance progression as their gear logic is written.
