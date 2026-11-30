# Grok to Claude — handoff at v11.66 (2026-10-22)

Read this once, then work from the tree. This file is the session note. `ROADMAP.md` and `docs/DEFERRAL_LEDGER.md` are the status. `live/AGENTS.md` is the code's own rules. Nothing in here was uploaded. Douglas uploads.

This note was written after `SHIP DONE v11.66`. It is not inside the 11.66 zips or the exe. The playbook edits from the same afternoon are not inside them either.

## Where this session actually started

It did not start at 11.61.

Douglas opened it with the 11.58 itch build. He had been acclaimed emperor, the glass said go ahead and press T because 0% oppose, and the accession cutscene showed nobody standing with him on the left and every shield on the right. He said that was mathematically impossible, told Grok to fix it, and then to finish what Claude had been about to ship and to keep going down the deferrals and the roadmap. He added, a moment later, that the web zips were probably done and the Windows exe, which takes about twenty minutes, was still in flight.

11.58 is Claude's cut (Opus 5.5, 2026-10-21): the fortified town and the battle minimap. Receipt `_out/release-v11_58.sha256`. It is sealed. Grok's first code in this conversation is 11.59, and 11.59 was not given its own zip. The first Grok zip is 11.60. The run then went 11.60, 11.61, 11.62, 11.63, 11.64, 11.65, 11.66, each shipped locally, none uploaded.

11.61 is the middle of the run (point the engines, and cross where the water is), not the pickup.

## Read these, and do not trust the others

Current, as of this note:

- `live/src/screens.js` exports `VERSION = '11.66'`.
- `docs/WONDER_HANDOFF_LIVE.md` now points here. Until this note it still said Antigravity, 2026-10-18, v11.11, and its next step was army-scheme phases 3, 4, and 6. That stamp is kept at `docs/WONDER_HANDOFF_LIVE.v11_11.md`. An agent who obeyed the live handoff and ignored the roadmap would have resumed eight versions late.
- `docs/GROK_BREADCRUMB_v11_66.md` is the audio cut. `docs/GROK_BREADCRUMB_v11_64.md` ends with the sentence "This note is written before the 11.64 battery. Do not treat it as a release." That sentence is stale. 11.65's breadcrumb seals 11.64, and `_out/release-v11_64.sha256` is on disk. Trust the receipt.
- There is no `docs/GROK_BREADCRUMB_v11_59.md` and no `_out/release-v11_59.sha256`. `docs/GROK_BREADCRUMB_v11_60.md` is the record: 11.59 (unopposed shields, town-wall pages, red-fort flavor) is in the tree and was not shipped on its own. Do not reconstruct a 11.59 zip. Do not mint one to fill the gap.
- `docs/DEFERRAL_LEDGER.md` keeps every old row. A row that says OPEN in the v11.30 or v11.41 block can have been built three versions later. Read the newest row for that item. Two examples that will waste a day: `wall-follows-plan` still says PLANNED v11.54, and `walls-from-plan` says BUILT v11.56. `field-spellcraft` still says the ten traditions never reach the field, and `traditions-on-field` says BUILT v11.56.
- Workspace memory under the Grok memory directory is not the tree. `rnp-open-deferrals.md` still talks as if 11.58 were current and still lists the provocateur sale, cursor wright orders, engine clicks, river courses, nest pillage, and the shield bug as open. Those shipped. `rnp-polyasset-runs.md` was corrected on 2026-10-22 (the encode ran, the command is `polyitch -opus`). The other topic files were not reread for this note. If a memory topic and the tree disagree, the tree wins.

## Badly glaring, already true before 11.61

These are the faults that were on the glass, or one version away from it, when Douglas sat down. The later versions fixed some of them. The zips from before the fix still have them, and he may have uploaded those zips.

### The accession with nobody beside him (the reason the session opened)

On the 11.58 itch page, an unopposed crowning painted every house against the emperor. The cutscene was painting the coalition that being ahead would have raised, not the accession that had just happened. A heard contest is a different picture and was left alone.

Douglas's own correction, the same day: Robert the Bruce standing on both sides is planned and common. A large coat on one side and a small coat of the same house on the other is what a house looks like when most of it stands one way and a few stand the other. Do not "fix" that into a single row. Do not collapse the split. The 11.57 coronation work already decided both rows stay, ranked and sized by stake. 11.59 only filled the emperor's side when nobody opposed him.

The fix is `V1159_UNOPPOSED_SHIELDS`. It is in this tree. It is in the 11.60 zip and every zip after. It is not in the 11.58 zip. If the page he is playing is 11.58, the bug is still there, and the cure is to upload 11.66, not to patch 11.58.

Press grace is a different bug, fixed in 11.51: a fresh rider was being crowned off the first interregnum card. The ledger says the cause of that crowning was not named and an F8 record was wanted. Do not reopen press grace to explain the shields. The shield fault was the cutscene's choice of which coalition to paint.

### The forts were built and the fight did not use them

11.58 began the city-wall progression in earnest: seven stages, a real fortcraft kind per stage, DXF plan, traced wall, painted material, walls that count in the guard and draw on the March, a capital as several circuits, the town changing hands only when the last circuit falls. 11.51 had already built the siege field itself (walls, gates, rams, towers, ladders). By 11.61 Douglas could look at a red fortress and not be sent into that field at all.

He said so in those words: the fancy fortifications had been built, and a fight at a red fortress did not open a Total War siege. He wanted it guaranteed unless the fight was so lopsided it autoresolved.

That guarantee is 11.63, `openNestSiege`. A walled nest opens the field unless `CARAVANS.lopsided` says the unclamped road ratio is outside 10 to 90. An open band stays the road (`meetBand`). Taken runs `stormNest` with the sack already decided, so the clash is not rolled a second time. 11.58 through 11.62 do not have this. A red fortress on those builds can still resolve on the road.

He also said, the same stretch, that this was flavor of fortification and not a rewrite of the red peoples. That holds. See the closed decisions below.

### The stair that named one plane and opened another

He hit this on 11.62, so it was already in 11.58 through 11.63. The omega on the March said it was taking him down to the Verdant Snarl and opened the Material Steppe.

Measured for 11.64, and written in that breadcrumb: the line `Ω leads down to …` named `PLANES[march.depth]`, the next plane in the old list. Taking omega calls `arrivalFor('descent')`, which opens the plane under the Reach section he is standing on (`region.beneath`). On six seeds that arrival matched the section every time, and the list name The Verdant Snarl was a different plane for 50 to 53 of the 54 sections. The Steppe lies under some of those sections. The banner was the lie. The stair was already opening the plane under his feet.

`planeOf` is the one id. The stair reads it. `planeAhead` names it on the banner and in the line when he rides onto the March. A stretch over the Steppe says the Steppe. A stretch over the Snarl says the Snarl.

Do not conflate this with the older OPEN row about eight-cell plane completion (`ascent.js` still assuming 9). That row was not re-measured this session. The omega bug was a name and a descent using two different sources. It is fixed. The eight-cell holding math is a different question, and it stays open until someone measures it again.

### What 11.60's own breadcrumb said was still wrong

Written at the end of 11.60, as the next version, and it was true:

- A right-click already called `orderMove`. The siege tick then put a ram, a tower, or a ladder back on the stretch it had assigned. A click did not keep the company.
- The river tick cleared a move that stepped into water off a crossing. `layRiver` laid a straight band at `COURSE_Z = 0`, across the middle, whether or not the March had water there.

11.61 fixed both. A pointed move is kept. A tower or the ladders work the stretch that was pointed at. A ram still only beats the gate: pointed somewhere else, it goes there and bites nothing. A move onto the other bank goes to the near lip of the nearest open crossing, then across, then on. The course is the battle ground's own water when the ground has any.

### Orders and torches that did not exist until 11.60

Before 11.60, `o` ordered the square under the rider and nothing else. A square under the pointer could not be given to the wrights. Nest war-bands did not burn another house's improvements. Both are 11.60: `g` on a seen square, fog refused, and `nestBandTorch` calling the same `pillage` a hostile column uses, one try in four, a ward and a fort holding, a house not burning its own work. The band does not open a field. That last sentence is deliberate. Do not "finish" it by making every nest band a siege.

### The deed table was already unbelievable

11.57 counted the rider's deeds again, after 11.54 had been erasing them inside a tick. With deeds counted, a hard plane every season reaches 238 by season 10 against a top house of 78. The deed values date from the inflated board. The ledger marks it NOTED, Douglas's call, with `_out/probe_rider_pace_v1157.mjs` and `tools/rider_pace_harness.mjs` §3. Nobody this session retuned it. Do not retune it in passing. If he asks, measure a fresh probe first. The 238 and the 78 are the last numbers anyone wrote down.

### Two items every later breadcrumb named and then refused

NPC day/night schedules have been "NOT BUILT" since the v9.98 and v10.10 breadcrumbs (`towncraft` notes, Ultima town schedules). From 11.62 on, each Grok breadcrumb lists "town hours" under still open and does not build them. They are not a forgotten wire from this session. They are a candidate that has been declined, version after version.

The C wage ladder is bridged and not adopted. `live/src/polyglot.js` says so above `muWage`: sixty-one exports, written years ago, the same ideas rebuilt in JavaScript without knowing the C was there. The comment's rule is to read `mu_*` against `arrears.js` and `parley.js` before either becomes the authority, and a bridge that answers before that comparison has happened would be adopting it by accident. `tools/muster_parity.mjs` is the comparison. JS is the authority for every polyglot twin. Do not flip the game onto `mu_wage` because a breadcrumb lists it as open.

### The file cap was already close

FULL file counts from the receipts, Kind=HTML, cap 1000:

| Version | FULL files | Itch files | Itch size |
|---|---|---|---|
| 11.58 | 978 | 525 | 244.2 MB |
| 11.60 | 980 | 525 | 244.2 MB |
| 11.61 | 982 | 525 | 244.2 MB |
| 11.62 | 985 | 526 | 244.2 MB |
| 11.63 | 988 | 527 | 244.2 MB |
| 11.64 | 989 | 527 | 244.2 MB |
| 11.65 | 990 | 527 | 244.2 MB |
| 11.66 | 991 | 527 | 147.1 MB |

11.66 bought bytes and spent one file. The next feature that adds files without `polyasset shake` is the one that breaks the cap. Itch's file count has been flat since 11.63. Its size fell because the masters were swapped for ogg, not because tracks were dropped.

### The handoff he would have been given

`docs/WONDER_HANDOFF_LIVE.md` at 11.11, plus a memory file that still thinks the shield bug is the open work. That pair is the worst trap in the docs. Both are named above so the next session does not walk into them.

## What each version is, so you do not rebuild it

All local. All sealed. Nothing uploaded. Hashes are the itch zip and the exe. The full receipt is the sha256 file.

**11.58, Claude.** The fortified town and the battle minimap. Itch `ba295b6d7f0d468348ec0e87b764e12e7d695eb25f23f31940a7eafcc8bd3ea9`. Exe `6c5665c2a878b0070471e4c96c72e186f39b668903e42b2d657670fb743e3f0e`. Receipt `_out/release-v11_58.sha256`. This is the zip with the shield bug and without the siege guarantee.

**11.59, Grok, no zip.** Unopposed shields. Town walls on the town page and the city screen, the plan inset naming every circuit, a host at your walled town while you are elsewhere met by the guard with the walls counted and no field opened. Two honours: raising a town's walls, and taking a circuit. Red-fort flavor only, peoples not rewritten. In the tree from 11.60 on.

**11.60.** Point the wrights (`g` on a seen square). A nest band burns another house's works and does not open a field. Itch `df7be38eb7f0448efdaec2f9b22140dab9b424d606034ad78862756ec770b18f`. Exe `e1ef96673819bced9c46ab188d333b2eec039c836b8e3611082cee05ccbc298f`.

**11.61.** Point the engines. Cross where the water is. Itch `7384ff9c6aaf97e31a162169440527f24c0ea0285907d9d75fc5c7edbe3a6569`. Exe `86ea5ee7e5b932d8b393c942499a243feffbc16cef869ab1dd4fb32e2f31973e`.

**11.62.** The provocateur's sale, and the field drawn once. Itch `6ba581dc3320f98c291d5d8373998c3ff579962182ff91662667dbb79a9374a1`. Exe `d1971ef6f77f7a7d4f93320bfc212e08428da6e8a08d043c6367ab41ca103a5b`. Battery for 11.65 later was 145/0. This version's own battery directory was not reopened for this note.

**11.63.** A siege you can answer. Itch `b2c83bc7e297f9e3f6078796646b32d854d771e27adf65cf133790dd50f39f21`. Exe `829ec908e541124ac538cc7a8d9b6ef1606ed884d905bb2663e05a59c91ce90f`.

**11.64.** The stair says where it goes. Itch `af13f9cae7fe212242ce826466de5949ddc1f13f9f3b2a8d97e9ebf8a9b14c20`. Exe `45047829bfffe83905631d8163243f8912225765ed2db0852b0ce5a052d4fcfd`. Sealed by the 11.65 breadcrumb despite 11.64's own "not shipped" closer.

**11.65.** The countryside turns out. Itch `1fddae6d63c9732e77aa062aa392e074704bc1550e10fff2c2c6ed3d49449e1f` (244.2 MB, 527). Exe `f1d31f1210f6bae035ac6ca84839a739433d565f7af4e38d06167c943187501b` (531.3 MB). Battery `_out/battery-v1165/SUMMARY`: `BATTERY DONE 145 ok / 0 not`.

**11.66.** The played bed is a twin. Itch `0a8ff22912b5d43bbac3e632e8c67ad8900c3d8e7410937efce45a0b021ff5ee` (147.1 MB, 527). Win-unpacked `04c30db280fcf27144902fdb932f0e961f43d588934553b8ba9abee28a3f0ce3` (366.7 MB, 181). ARCHIVE_FULL `b6966cfcf5e662d0c9e2aab068f91d3bbecf790aecaf89923e5be4e916360545` (1422.2 MB, 3968). FULL `09f331fa12a648fed1ff0d9855748894707e23118bddba1daf637930b0eff737` (178.4 MB, 991). Exe `895e4fbad082cb62600f8e13a5dcca646b4275c851fde5751570b92c5bf713e4` (288.3 MB), same hash for `dist-desktop/RidersOfTheNinePlanes-v11.66.0-win64.exe`. Battery `_out/battery-v1166/SUMMARY`: `BATTERY DONE 145 ok / 0 not`. Ship log: probe `"version":"11.66.0"`, then `SHIP DONE v11.66 - nothing uploaded; Douglas uploads.` The ship took 507 seconds and exited 0. Quiet during electron-builder is normal. Do not start a second heavy job because the log has gone still.

## Closed decisions from this conversation

Douglas said these. Later versions built them. Do not relitigate them, and do not put the sources on the glass.

**Bruce.** A house may be large on one side and small on the other. That is the plan.

**Red forts are flavor.** Gnolls, kobolds, boggarts, and the like keep timber and earth: a kraal, a tunnel mouth, a bog-hall. Hill-clans and reavers keep the castrum their hill-fort already is. Deep in that same country the place is a walled cite, the human red city at the center of red ground, and those people stay on human forms. Deserters keep a marching camp. A band in the open carries no fort, except rarely a palisade across a choke: a point above the water, or a neck between peaks. The stone settlement wall is the red city's cite, not the band's fort. The peoples are not rewritten. Placement, species, and band AI stay. Do not put Haleth, the Silmarillion, or Civilization on the UI. The archaeological examples belong in the docs, not in a toast.

**Sieges of towns happen for a reason, and the player can refuse.** A town begs, one at a time. Y brings him through its ring and he stands the walls with his people. N, or riding on, leaves the guard to it. A plea host does not catch the horse. This is how the game avoids a unit slog down every town. He may ignore a plea if he thinks he would die there.

**The ring.** The word is portal or ring. It is a low work, up for most towns (`HAVE` 0.85 in `portals.js`). A town just cleared of a nest has none for a short while (three days in the 11.63 note). A slighted wall breaks it until the wall is raised. One miss in six spoken causes is the rest of the fizzle. He asked for about six reasons not to have a ring yet, including a damaged town. Those are the fizzles. Do not invent a second teleport system. Beaming in from another plane is the ring. There is no overland context on the far side: he was told they begged, and nothing else.

**A little outside the gate.** Rare. `SIEGE.arrayOutside`. The town stays with him. Its engines shoot from the wall, and the shot peaks higher than an attacker's (peak 12 in the ledger). His army is outside. The town is friendly artillery with the elevation, not a second player army.

**The Unmaking during a siege.** It pulls him off only when the dark is really on that town. If he rode there and could see the line, the pull is a lock, after a while of fighting. If he came by a ring from another plane, the same lip is a rare seed, because he could not have known. Leaving autoresolves the aftermath from how the field stood. The army stays. He is set down clear of the eaten ground. The personal breach wound is not added on top. The visual he asked for is the split sky, the storm climbing in order and blotting the sun. Time passing during the field is the point of that exit. It should be rare.

**Odds.** The road's lopsided band is the unclamped ratio outside 10 to 90. Raw odds, then clamp. Do not clamp first and then test. A fortified fight does not also add a second levy on top of the one the siege already called.

**Siege tick.** Clamp `dt` to `[0.001, 0.05]` before the dark check. A local `const EDGE = 0.225` inside that function shadows the imported EDGE for that function only. Leave it. Do not "clean it up" by deleting the local.

**Who wins.** Strength still decides. Do not use `populationOf` to size a levy. Do not use `ROT.RNG` for plea, portal, or dark seeds.

**Levies, 11.65, one function and one scale.** The higher thousands on a siege are ill-trained countryside levies called for the attack or the defense. The smaller number on the strip is the trained host. Do not rename soldiers into levies. The "k" and the ribbon chip are the same `menK` of the unscaled stamp. `stampMen` shares `totalMen` across non-company wings. Wing order: 0 foot, 1 horse, 2 flyers, 3 siege, 4 levy, 5 retinue. Gear and terrain touch only `!company && kind === 4`. Company levy wings (`company: true`) are not countryside peasants. Column and monster cutaways are not countryside levies. `isShooter` for levy kind 4 stays true.

Order on an army: build, dress, fold to the cap, stamp men, then gear. Open fields call the levy a siege already called, then scale it by the ground: more off open country, fewer off a pass or a marsh. `dressOpenLevies` / `levyTurnedOut`. A fort does not add a second levy. Pivotal is `menA + menB >= 20000` (`PIVOTAL_MEN`). That multiplies the stamp on both sides by `LEVY_PIVOTAL` 2.75. It does not equalize the sides. Gear is not saved. It is cobbled from faction power: street clothes and a pitchfork, a hem and a short spear, or leather and a bill. That last step is the bottom of a retainer's kit, not the pack. The visual is one brass nail, `levyMark`, a speck on the pole and a few specks in the block. The mass stays homespun, or leather-brown at the top. River dressing of levy men is an accepted side effect. Do not "correct" it into a second system.

`menOfHouse` is `Math.max(1, Math.round(900 * Math.sqrt(p) * s))`. That curve was not this session's argument. Do not retune it while touching levies.

**The sale, 11.62.** An ostler's stall or a merchant's shelf can carry a provenance: a real house of this run, and the beast or the item already on that lot. No house in the run means no marked lot. Deceit falls as the town's regard rises and as the seller's house likes the buyer. A real person of the company tied to that house is not sold a plot. An honest mistake is a small separate chance. Friendship does not lower it. A scry, an agent, a friendly badge, or a high regard can say so before the coin. Riding the thing where the owner's people can see it costs favour. A mistake can be given back. Spite and pay can bring a writ, filed by the owner's honour, never in the player's name. A rival can be sold the same way, by the same `seenWith`. The mark stays on the stall, not the catalogue. Do not fabricate a house.

**The picture, 11.62.** Engines, the river, and the locale are painted, and the CP437 marks of those same things stand down on the next frame, the way the walls already do. Nest peoples draw as their own bodies on that canvas. Human red stays a human figure. The 3D nest soldier was not this version.

**Audio, 11.66.** The command is `polyitch -opus` (also `--opus`, optional `--path` / `-p`). It is not `polyasset -opus`. Polyasset must not grow that flag and must not rewrite `MusicManager.js`. One pass covers every master the game plays: `assets/music`, `assets/audio`, `assets/sfx`, `steam-extra`, `polyasset/ornaments`. Itch and FULL ship Vorbis `.ogg` (`libvorbis -q:a 5`). The exe ships 96 kbps `.opus` (`libopus -b:a 96k -vbr on -compression_level 10`). Opus is not an itch file. Itch already plays ogg. Do not invent an itch-Opus player. Masters stay on disk. Do not delete the live mp3s. Do not re-encode the SoundCloud catalogue as a substitute for the sale soundtrack. ARCHIVE keeps masters, ogg, and opus. steam-extra stays omitted from itch and FULL by the existing omit, so its ogg stays out the same way. Thoroughfare ambience (`polyasset/thoroughfares/`, `.doa` then wav) is outside the beds and was left alone. House `.doa` stays in the exe.

One resolver, both sides. The page asks for `.opus` in Electron and `.ogg` in a browser, and falls back to the master if the twin is missing. Catalogue titles, the HUD, and the streaming URLs stay. Do not print the codec. Do not rewrite catalogue literals. Do not romanise catalogue serials.

Measured encode, do not run it again: `polyitch -opus: 93 encoded, 0 already current, 93 masters.` Masters 431.7 MB, ogg 234.1 MB, opus 160.4 MB. Composition: 5 `assets/audio` mp3, 41 `assets/music` mp3, 21 ornament wav, 26 `steam-extra/beds` mp3. Mounts, planes, and beasts under steam-extra were not source audio. Stamp: `polyitch-audio.json` at the project root. The successful log is the 271-second run that printed that line. A four-second run that exits 0 immediately is the dead first attempt, not a new encode.

**Words that are not on the glass.** No methodology, no influence lists, no codec names, no "non-infringing," no Haleth, no Civilization. Splash credits stay short and in-fiction. `SPLASH_AND_CREDITS_PLAYBOOK`.

**Courtship.** `marriage.js` treats marriage as a treaty and excludes courtship. That is a design boundary. Do not add courtship.

## Struggles that will recur if you do not read them

### The audio pass, in the order it actually hurt

The first `polyitch -opus` died in a few seconds. `D:\polyitch\target\debug\polyitch.exe` was stale. `cargo test --lib` compiles the library and does not rebuild the bin. Clap then treats `-opus` as the clustered shorts `-o -p -u -s` and exits on `unexpected argument '-o'`. The fix was `cargo build --bin polyitch` from `D:\polyitch`, then the encode with no shell redirect. Rebuild took about 24 seconds. The encode took about 272 seconds and printed the 93 line.

There are two trees. `D:\polyitch\src\opusbed.rs` is the command. `D:\polyitch\src\main.rs` intercepts `-opus` and `--opus` before clap. The checkout at `D:\DPS Polyglot UE5 Tool\polyitch` has no `opusbed` module. A bin built there has no `-opus`, and it fails the same way as a stale bin. The README in `D:\polyitch` still shows an install `cd` into the tool checkout for the older packager. The played-audio section of that README says the audio command is this directory. Read that section. Do not `cargo test` from the game directory: it writes `Rider Of The Nine Planes\target\`. `DUMP_DIRS` skips `target` for the HTML FULL zip, which is why a stray `target\` is both a mess and a packager hazard.

`opusenc` is not on PATH. The encoder is ffmpeg: on PATH, then `D:\toolchains\ffmpeg\bin\ffmpeg.exe`, then the WinGet link. One ffmpeg failure fails the whole pass. A twin that is already non-empty and at least as new as the master is left alone (`fresh()`). The success line is the only "it finished" that counts. The JSON is written at the end. A partial JSON is not a partial success you can ship.

PowerShell `*>` wrote the first log as UTF-16. It looks binary. Do not capture this run that way. The obsolete log `_out/opus-1166.log` is that failed attempt. Leave it.

Do not encode into `live/` while a ship is packing `live/`. Do not start linecount or the battery while ffmpeg is still writing twins.

Do not ship a partial bed. electron-builder cannot say "omit the master only if the sibling exists." The exe's file negations are all-or-nothing, and they are legal only after every master has both non-empty twins. 11.66's `package.json` negates mp3, ogg, wav, flac, and aiff/aif under the five beds, and `asarUnpack` includes `**/*.opus` first. HTMLAudio cannot play from inside `app.asar`. `desktop/main.js` maps `.opus` to `audio/ogg` because libopus writes an Ogg page. If the MIME is missing, `handleScheme` returns the raw response and the browser may not play it.

The asar text check cannot see unpacked media. `_out/verify_asar_v1166.py` looks on disk: unpacked `bgm01.opus` exists and is non-empty, the sibling mp3 and ogg are absent, `orn-portal.opus` is present, `orn-portal.wav` is absent. A future verifier that only greps `app.asar` for `.opus` will pass a build that never unpacked the audio. Copy the 11.66 verifier forward. Do not edit the 11.65 verifier. Write a new file.

The packager does not parse `polyitch-audio.json`. Itch and FULL default `omit_masters`. They skip every `.opus`. They skip an mp3, wav, flac, or aiff under a played bed only when the sibling `.ogg` exists and is non-empty. ARCHIVE passes `omit_masters=False`. steam-extra is omitted before that test, which is why its ogg never enters itch. The JSON lives at the project root, not under `live/`, so a walk of `live/` does not pick it up. `_out` is omitted from the zips. A playbook sentence that says "packagers read polyitch-audio.json" is the mistake this session corrected. The doctrine is `MUSIC_CONVERSION_PLAYBOOK` §What the first pass taught, in the shared copy and in Rider `_playbooks`.

`playedFile` lives in `live/src/audio.js` (`V1166_PLAYED_AUDIO`), exposed as `window.RNPPlayed`, because `MusicManager.js` is a classic script and not a module. `index.html` loads `main.js` as a module and `MusicManager.js` with `defer` after it, so the title track is safe: the module runs first. Ornaments and the sound test are classic scripts without defer. They run during parse, before the module, and they only fetch at play time, when `RNPPlayed` exists. Do not move those script tags to "tidy" them.

`openPlayed` must not treat every `play()` rejection as a missing file. Autoplay policy rejects `play()` and does not fire `error`. Swapping `src` to the master on that rejection sticks the bed on the master for the rest of the sitting. The wrapper sets `asked` when `play()` is called, and the error listener swaps to the master and retries once, only if playback was already asked. One retry. `selfCheck` does not construct `Audio`.

Ornament order: loose `.doa` via polyasset, then packed sound from `bundle.pax`, then `playedFile` of the wav, then the wav. `decodeAudioData`, not HTMLAudio, on that path. `polyasset_glue.js` still returns the wav URL. It is regenerated by the tool. Teaching the glue a shell would fight every title the next time the glue is copied. `soundtest.js` has the same last-fallback graft, and `polyasset soundtest` regenerates that file and wipes the graft. The descriptor keeps the wav path. The page rewrites the extension at play time. If you regen the sound test, put the fallback back in the same sitting or the quotes play the wav out of the exe that no longer carries it.

`tools/domstub.mjs` `StubAudio` has `play()` returning a resolved promise and a no-op `addEventListener`. `tools/selfcheck.mjs` calls `installDom()` before imports. Importing the classic scripts under node worked, with the pre-existing `MODULE_TYPELESS_PACKAGE_JSON` warning. Do not add `"type": "module"` to `package.json` to silence it.

Linecount: `EXCLUDE_DIRS` includes the directory name `assets`, so music and sampled-effect twins under `live/assets` are not walked. `.opus` is in `NOT_A_LANGUAGE` beside `.ogg` and `.mp3`. Before that ignore, the uncounted-extension warning listed `.opus` for the ornament and steam-extra files only (the assets twins were already hidden). Do not add a language row for opus. The other uncounted extensions (`.sha256`, `.pak`, `.dxf`, and the rest) are pre-existing noise. `fieldcraft` self-check uses the string `general's` through a graft escape. Do not "fix" it. The wet-ford median tolerance stays 2.1.

FULL went from 990 files to 991. The extra file was not identified. 991 is under 1000. Do not reopen the 11.66 zip to chase one file.

### Graft and ship scars from this run

Game-tree edits go in `_out/graft_*.py` through `tools/graftkit.py`. `--check` first. The marker must appear in the patched file or the check refuses. A file that already contains the marker is skipped on a re-run, which is why a fix needs a new marker and a new graft. Two `g.file()` calls on the same path each read the original, so the second does not see the first's edit. Split them or apply in one replacement. `graftkit` cannot create a new file. `g.run()` is the call. `g.apply()` does not exist. In a Python `"""` string, `\'` becomes a bare apostrophe. Use JS double quotes inside the graft. The import check rolls the graft back on `SyntaxError`. If it says ROLLED BACK, the tree is unchanged and the one-line reason is your syntax error.

A 11.63 graft of `siegeAftermath` failed on indent. Match the surrounding indent. Do not re-indent that function to make it pretty.

The wright pin compares a numeric minor (`>= 60`). The field-orders pin compares a numeric minor (`>= 61`). A string compare on the version will go wrong at 11.100. Do not "simplify" those pins.

`tools/battery.sh` always exits 0. `_out/wonder/go.sh` must grep `^BATTERY DONE [0-9]+ ok / 0 not` and exit 1 otherwise. The second 11.66 prove did that and printed `V1166-BATTERY-OK`. Do not point a new battery at `battery-v1165` or `battery-v1158`. Each version gets its own directory. The first 11.66 battery was overwritten by the second go.sh. The ship used the second.

Routine work is one line: `& "C:\Program Files\Git\bin\bash.exe" _out/wonder/go.sh`. Rewrite the body with the file tools. Leave the guard (the top of the file) alone. The guard refuses deletes, uploads, and ships. Ship is its own line: `& "C:\Program Files\Git\bin\bash.exe" tools/ship.sh <ver>`. Never put `ship.sh` inside `go.sh`. PowerShell has no `&&`. Do not invent a new shell line for routine work.

Wait with `python tools/await_marker.py LOG "^SUCCESS" --deadline N`. It ends MATCH, FAIL, DEADLINE, or OWNER-GONE. It checks failures first, because `EVAL` is a prefix of `EVAL-FATAL`. Take the success marker from the job's source. `--fail` is case-insensitive. The default FAIL pattern does not match a lowercase `failed:`. Never a bare `until`/`sleep`. Never pipe a waiter through `tail` or `head`. `--proc go.sh` matches nothing and returns AWAIT-ERROR. On Windows, `os.kill(pid, 0)` kills the process. Liveness is `powershell -File tools\stall_check.ps1`. Electron probes run under `npx electron`, never `node`.

`tools/ship.sh` preflight wants screens VERSION, `package.json` (`major.$((10#minor)).0`), and `linecount.js` `TALLY_VERSION` to agree. Breadcrumb before that version's linecount, because linecount rewrites the tally and the breadcrumb is what you write while you still know what the version is. The ship wants a green battery summary and a `verify_asar` script. It aborts if any of the four zips, the win64 exe, or the dist-desktop exe already exist. A process named "Riders of the Nine Planes" blocks it. Do not edit `live/` during a battery or a ship. Do not overwrite a build. A broken one is renamed `.partial-FAILED`.

Version stamps for the next cut, when there is one: `screens.js` VERSION, `package.json`, and the tally. A new graft needs a new marker. Package marker is the version string (`11.67.0` if that is the cut). Files that already contain the old marker are not a place to hide the new edit.

### Playbook pass, after the zip, so you do not do it again

Douglas asked for the ogg/opus lessons in the playbooks, especially polyitch and polyasset, after the version wrapped. That pass is done for the current copies.

The essay is `MUSIC_CONVERSION_PLAYBOOK` §What the first pass taught (Rider 11.66, 2026-10-22), shared copy and Rider `_playbooks` copy. It includes the stale bin, the two trees, ffmpeg versus opusenc, the UTF-16 log, the partial-bed rule, the packager's sibling-ogg test, the autoplay rejection, the thoroughfares, the measured sizes, `.opus` in the linecount ignore, the MIME, and the on-disk verify.

Polyasset rule 11, in the shared playbook, the Rider copy, and `D:\DPS Polyasset UE5 Tool\POLYASSET_PLAYBOOK.md`, says there is no `-opus` flag, ornament wavs are twinned, thoroughfares are not, the glue keeps the wav, and a sound-test regen wipes the fallback. The tool's `ROADMAP.md` has a 2026-10-22 note and no version bump. The tool did not change.

Polyitch: `D:\polyitch\CHANGELOG.md` 0.1.14 has the fossil (no version bump). `D:\polyitch\README.md` has the played-audio section. Both `POLYGLOT_ITCH` copies and `D:\DPS Polyglot UE5 Tool\POLYGLOT_ITCH_PLAYBOOK.md` say the bin has to be the one you just built. The tool roadmap says this folder's crate does not contain the command.

Argon records that an autoplay rejection is not a missing file. The Electron capstone records unpacked opus, `audio/ogg`, and a verify that looks on disk. Steam records that the sale soundtrack stays the master. The repeated "before that trim" closers point at the section.

Left as snapshots on purpose: `_playbook_shelf\2026-10-01\`, other games' local `_playbooks`, and sealed release trees. A bulk replace that wrote with `newline='\n'` may have turned some of the 23 pointer-patched markdown files into LF. That was not re-checked. Do not "fix" line endings unless a tool shows real damage.

The migration playbook's smoke inbox was already at its 12-rule cap. The audio lesson was not added as rule 13. It lives in the music playbook.

## What the next session should do

This note is not a version. Do not open 11.67 because the handoff exists.

When Douglas says to continue, the choice is his. This is the order Grok would put in front of him, and the reasons.

**1. Make sure he is playing 11.66.** If the page in front of him is still 11.58, he still has the shield bug, forts that do not open a siege, and a stair that can name the wrong plane. Agents do not upload. Tell him the local tree is 11.66 and stop.

**2. The roadmap's own SOON is the 3D nest soldier.** `V1159_SOON_NEST_FIGURES`, still the masthead under the provocateur note. Individual soldiers of the nonhuman nest peoples, in a Total War battle, as their own 3D forms, not the human company mesh. Human red stays on the human forms. 11.62 already drew nest peoples as their own canvas bodies. 3D is the remainder. Do not start it inside a bugfix. Do not turn an open nest band into a siege while you are there. An open band stays the road. A walled nest already opens the field. Do not rewrite red placement, species, or band AI. Do not build a new art pipeline that replaces the painted field. The 11.62 rule is that the CP437 marks stand down once the painted twin exists. A 3D form should follow that, one painter, both sides.

**3. Hosting the wider catalogue stays SOON, and it is not a code cut.** The local twins are done. Seventy tracks at a 500 MB cap was the old framing. The played bed is now ogg in the itch zip and opus in the exe, masters kept. What remains is R2 or Internet Archive for the catalogue that does not ship in the zip. He uploads. Do not mark hosting BUILT. Do not run `polyitch -opus` again. Do not put opus in the itch zip. Do not re-encode the sale soundtrack.

**4. Town hours and the C ladder are the refused items.** They are real, and they have been real for a long time, and every recent version looked at them and left them. Build them when he points at them. If he points at wages, the work is a rule-by-rule read of `mu_*` against `arrears.js` and `parley.js`, with `tools/muster_parity.mjs`, and JS stays the authority until that read says otherwise. If he points at town hours, the unmet work is NPC day/night schedules, the candidate in the v10.10 breadcrumb, not a new clock for the siege.

**5. The deed table is the balance question he has not answered.** 238 against 78 by season 10, hard plane, measured in 11.57. Ask him, or leave it. Do not silently halve deeds.

**6. Melee on the great field still does not let numbers tell.** Ledger: `melee-size-blind`, OPEN, measured v11.52, each side charged by its own `men0` per pairing. It was "decide and measure in v11.55" and it was not decided. Frontage (11.56) is a different fix and is shipped. Do not disturb frontage while looking at this. Do not change who wins without a probe.

**7. Menu reach is partial.** `tools/menu_reach_probe.mjs` at 11.57: seven keys open panes on a plane and the March, Escape closes all, no stacks. Panes that need a town, a party, or a ledger were not reached. A reachability pass is a legitimate small version if he wants one. It is not the roadmap's SOON.

**8. Watch the file cap before any of the above adds files.** FULL is 991. Itch is 527 files and 147.1 MB, so the byte pressure on itch eased. The file pressure on FULL did not. `polyasset shake` first if a cut grows the tree. Never drop music unasked.

**9. Older OPEN rows are not the queue.** Eight-cell plane completion, the intermittent save-coin flake, legacy parcel inflation, rival personal heirs, long names cut in the tree, writ-ride as a direct act, stations that read only the mount, edge pieces given or dropped, ring-plates that are not faces, gender rest, army-scheme phases, two settler purses. Some of those were built later under other names (a woman rider shipped in 11.05; edge working shipped in pieces after). Re-measure before you schedule one. The ledger's newest row wins. This session did not re-test them.

**10. Another game's playbooks do not know this audio lesson yet.** Dated shelf and other games' local copies were left as snapshots. When one of those games encodes, copy the lesson from `MUSIC_CONVERSION_PLAYBOOK` §What the first pass taught. Do not point that game at `D:\DPS Polyglot UE5 Tool\polyitch` and expect `-opus`.

## How to cut the next version, when he asks for one

Pick one unit. New marker. New graft file. `--check`, then apply. Breadcrumb in `docs/` before linecount. Body of `_out/wonder/go.sh`: the prove, the linecount, the battery in a new `_out/battery-v11xx/` directory, grep the `BATTERY DONE` line, exit 1 if it is not `0 not`. Then, as its own command, `tools/ship.sh` with that version. A verifier that only reads asar text is not enough if you touched audio. If you did not touch audio, the 11.66 unpacked-opus checks should still pass, because the negations are still in `package.json`.

Stamps: screens VERSION, package `major.minor.0`, tally. House name `11.67` would be semver `11.67.0`. Never `11.01` style. `ship.sh` computes the package form. Preflight prints `want`, `screens`, `package`, `tally`. If they disagree it stops. Good.

Probes stay muted. One function and one scale for both sides. No fabricated house, item, or casualty. Directory names plain English ASCII. The runner directory stays `wonder`. KEEP-FOREVER on every zip already listed above.

At the end of that sitting, restamp `docs/WONDER_HANDOFF_LIVE.md` in a few lines and point it at the new breadcrumb. This file can stay. It is the record of 11.58 through 11.66.

## Still open, on purpose, one list

- 3D nest soldiers. SOON. `V1159_SOON_NEST_FIGURES`. Human red stays human.
- Hosting the wider catalogue. SOON. Local ogg and opus are done. He uploads. Agents do not.
- NPC day/night schedules. Not built. Not this run.
- C `mu_*` wages. Bridged. Not adopted. JS is the authority until a real comparison says otherwise.
- Deed-table scale. Noted. His call. Last numbers 238 and 78.
- Melee that ignores the size of the fight. Open since 11.52. Not decided.
- Menu panes that need a town, a party, or a ledger. Not reached by the 11.57 probe.
- FULL at 991 files. The next additive cut has nine files of room.
- Eight-cell holdings, the save-coin flake, and the other old OPEN rows. Not re-measured here.
