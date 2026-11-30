# Claude's audit of Grok's 11.59–11.66 (2026-10-22)

**Agent:** Claude (Opus 5.5), session dab8751b. **Asked by Douglas:** "pick up where grok left off and vigorously check everything it did since the beginning of its last conversation for stability and for coming to the right conclusions", reading the code, the playbooks, the roadmap and Grok's conversation first.

**What was read.** Grok's whole session `01a16145` (57 prompts; the twelve compaction summaries; the prompt store), its handoff `docs/GROK_HANDOFF_TO_CLAUDE_v11_66.md` and breadcrumbs 11.60–11.66, every DPS playbook in `_playbooks/` plus the shared FAST_FAULT_ISOLATION and CLAUDE-TO-META-WONDER, the ROADMAP's newest entries and the ledger from v11.40 on, the opening comment of all 207 modules, and **every line Grok changed**: the sealed 11.58 FULL zip was diffed against the tree (game.js +734/−53, siege +152, river +160, unittypes +152, nests +126, bestiary +90, battlefield +69, audio +65, two new modules, the harnesses, the packager, the Electron main, package.json).

**How it was checked.** Muted game-driving probes over three seeds (11670, 9001, 350311; 4 for the board), in `_out/claude-v1167/`; Douglas's own v11.54 F8 file; a red run of the new harness against the sealed 11.66 tree; and six shots (`_out/shots-v1167`, `_out/shots-v1167b`) — none had been taken for 11.59–11.66.

**State on arrival.** Nothing running. `live/src` byte-identical to the sealed 11.66 FULL zip (210 files hashed). Batteries 11.60–11.66 green (142–145 / 0).

---

## 1. The session's first fix did not fix what Douglas saw (11.59, the shields)

Douglas: acclaimed emperor on the 11.58 itch build "with it saying 'go ahead and press T because 0% oppose'", and the cutscene showed nobody on the left and every shield on the right.

- The bulletin chip was `T  PRESS YOUR CLAIM (N% unopposed)`. The chance is capped at 0.99, so it can never read 100%. **It reads 0% exactly when the rider is not stronger than the top house — and then T goes to a heard contest.** "0% unopposed" reads as "0% oppose".
- His own v11.54 F8 file (`Downloads/rider-flightrec-v11.54-1792617114167.json`) records that emperor run's seating as `"how": "pressed by the rider"`: the heard-contest path, not `"acclaimed, unopposed"`.
- Grok assumed the uncontested roll, named the cause from reading (no F8 was asked for), and keyed the fix on `/unopposed/.test(by) || !rivalName`.
- **Measured on 11.66** (seed 9001, 120 board ticks, a four-house coalition, chip "0% unopposed"): uncontested roll 8 left / 0 right (fixed); **a won hearing with a pretender 0 left / 4 right — the reported picture, still there**; a won hearing with no pretender 8 / 0 — the coalition that argued against him painted as his supporters, under the line "Nobody stood against it".
- The handoff's "a heard contest is a different picture and was left alone" is not accurate: the `!rivalName` clause changed the no-pretender hearing.

**11.67:** the chip says `(N% no house contests it)`, or at 0 `(the houses will contest it: a hearing)`; after a won hearing the houses that did not combine stand with the emperor at their favour (a house that resents him stands aside), the coalition stays against him, a member with favour ≥ 6 stands on both sides (the Bruce, unchanged); "unopposed" now means nobody combined; the hearing with no pretender says the coalition took its bite and the claim carried. Driven by T in `tools/v1167_harness.mjs` §1.

## 2. Confirmed defects in 11.63 (the plea, the ring, the dark)

| Finding | Measured on 11.66 | 11.67 |
|---|---|---|
| **The plea never lapsed.** Cleared only by Y/N; not in `closeAllModals`. | Outlived riding on, outlived its host being met by the guard (seed 350311: the town had already fallen), barred every later plea; **seed 9001: a Y given afterwards rang the rider into the town and opened a defender siege against a host that was gone.** The handoff's "N, or riding on, leaves the guard to it" was false for riding on. | A near plea lapses with its host or when the rider leaves its road; a far plea at the turn of the rider's day (the guard answers as for N); answered only on the road; the run boundary clears it. §2, §5. |
| **The set-down** put the rider at `unmade + 3` on his own row. | A mountain (seed 11670); x 79 on a March 78 wide. | Nearest standable square on the map, east of the dark. §3, 21 cases. |
| **The split sky never drew on most planes.** It lived inside `paintFieldSkyMotion`, which returns at once on a still sky. | Shot on the Steppe at split 0.8: identical to the plain sky. | Its own painter, every sky. §6; shot `_out/shots-v1167b/01`. |
| **The army's coming through the ring** (Douglas: "write that teleporting in visual effect for the army to pop in") was one log line. | — | A column of the ring's light and an opening ring at each company, 2.4 s of field time. §2; shot `00`. |
| **The circuit inset** (11.59) printed the circuit names over the "from the plan library" line. | Shot: "drawa Romanbcastrumpe". | Its own line; the inset grows. Shot `01`. |

Held up: `openNestSiege`'s lopsided gate, `leaveResolve`, the darkPress odds, the friendly wall engines, the ring's six fizzles, the far beam (its `planeDef` by depth index matches the ordinary March's own convention at game.js 4626 — not a regression).

## 3. The levy (11.65)

- **The gear tiers sat above every house.** `levyGear` stepped at sqrt(power) 8 and 22 (power 64 and 484). Board powers run 8–36 at the start and about 100 after ten seasons; over 323 house samples, 282 pitchforks, 41 nails, **0 leather**. 11.67 steps at power 30 and 60: after ten seasons, 23 / 13 / 15.
- "Same size ranges as the siege accident" was not measured by Grok. Measured now: the siege-stamped levy is p10 822, median 1,688, p90 2,988; open ground scales it ×0.30–×1.12, so the open-field levy sits mostly below the siege's (4 of 24 grounds above it); the great day ×2.75. Within range, skewed low. Not changed — Douglas's taste.
- The levy fell where a house already had one (armyOf's wing). The fights the rider meets as a column carry none. Noted, not changed.

## 4. For Douglas to decide (not changed)

1. **A nest's siege is a house's war.** Shot `02`: "8,538 against 1,743" for a gnoll kraal whose card says "Strength 10 (80 men)" (the 8-men-a-point scheme you approved in 11.06). `openNestSiege` builds a stand-in lord at power max(12, strength×6) and fields the rider's whole house against it; the kraal fields foot with Chirurgy, horse with Beast-speech and a "levy". 11.67 only keeps a countryside levy's cobbled gear off the stand-in. Options: both sides on the road's scale (8 men a point each way, the same ratio the lopsided gate reads), or keep the big numbers and give the kraal its own peoples' wings.
2. **The canonical polyitch has no `-opus`.** Grok built it into `D:\polyitch`, which `DECOUPLING.md` calls the decoupled product copy extracted 2026-09-05 at ~0.1.13, and stamped it "0.1.14" (a number the canonical line used on 2026-09-09). The canonical tool `D:\DPS Polyglot UE5 Tool\polyitch` is at 0.1.27 (Rider 10.94's budget lean switch, tandem, Zig layout) and lacks the command. Five playbooks now tell agents to build from the product copy. Porting `opusbed.rs` and the intercept into the canonical tool (0.1.28, snapshot after its tests) is a write outside this game's tree.
3. **The sound test's fallback lives in a generated file.** `live/polyasset/soundtest.js` carries a hand graft that a `polyasset soundtest` regen wipes, and the exe no longer carries the ornament wavs, so a regen means silent quotes in the exe. POLYASSET's field note "A generated file cannot hold a local fix" says: put it in the tool's template and gate it.
4. **"For all audio."** Thoroughfare ambience wavs and the other polyasset wav twins outside the ornaments were not encoded.
5. Grok hardened your "let polyitch -opus do it" into "Polyasset must not grow that flag". You first asked for `polyasset -opus`; an alias that calls polyitch is still open to you.

## 5. Process

- **No shots for eight versions.** Every visual of 11.59–11.66 went out unlooked-at; the eyes found three faults in six pictures.
- **No game-level harness for 11.63 or 11.64.** `siege_plea_harness.mjs` is eight lines running `portals.selfCheck()`; the 11.64 stair probe was deleted. The new `tools/v1167_harness.mjs` drives T, Y/N and riding in the states the player is in, and was run red against the sealed 11.66 tree first: 11 failures, each for its own reason.
- **Evidence overwritten.** The 11.59 battery ran into `_out/battery-v1158` (Claude's 11.58 SUMMARY lost); the red 11.61 SUMMARY was overwritten by its rerun.
- **ROADMAP receipts.** 11.60–11.66 have no `SHIPPED locally` line (every entry 11.44–11.56 does); 11.67's entry carries them. The ledger had no 11.66 section.
- `tools/package_zips.py` came back wholly CRLF→LF (graftkit writes LF); harmless, noted.
- `_out/wonder/go.sh` was left with a body that re-runs graft_v1166 and the 11.66 battery into `_out/battery-v1166` — it would have truncated the SUMMARY that authorised the 11.66 ship. Replaced before anything ran.

## 6. What held

The plea and portal design follows Douglas's every steer; the river course and crossing route; the pointed engines; the wright point order (its harness presses `g` and `o`); the provocateur's sale (real houses only, the mark on the stall); the red-fort flavor exactly as ruled; the stair fix (reach selfCheck asserts the banner's plane is the stair's on every section); the audio twins, MIME and on-disk verify. KEEP-FOREVER held on every artefact.
