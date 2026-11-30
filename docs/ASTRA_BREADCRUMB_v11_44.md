# Astra relay — v11.44, 2026-10-20

Recovered Claude conversations `b51bb7a3-96dc-44c5-a906-27e56f7929eb`
and `de29e308-4b20-4e0d-93a7-e3455f2b9eb1` from the project-specific
Claude history directory. Claude shipped 11.43, applied heirs at 01:54 UTC,
and hit its limit. The latest numbering is **11.44 heirs; 11.45 culture**.

The inherited five heir checks passed. A real save probe found that party
heirs lost heir status, sex, age, and combat stats; they arrived without kit
and had different `name`/`given` fields. Succession kept the parent's marriage
and stale player/ascent sex. The 11.43 title history also was not serialized.

`_out/graft_heirs_relay_v1144.py` fixes those measured problems. Heirs now carry
real starter gear, retain all personal stats through both party and muster
saves, and take their own kit into the saddle. The former rider's items become
household baggage without loss or duplication. The former marriage is archived,
the successor is unmarried, and a subsequent marriage gets unique heir IDs.
The LINEAGE plate has a FAMILY tab, key 4, with actual people and former heads.
Age display follows the existing 360-day calendar. Desktop smoke checks heirs.
`tools/heirs_harness.mjs` now has 11 passing checks including actual key input,
wounded save/restore, two successions' identity boundaries, and item conservation.

Verification and release are tracked in `_out/ASTRA_BATTERY_STATUS.txt`,
`_out/ASTRA_SHIP_STATUS.txt`, `_out/battery-v1144/SUMMARY`, and finally
`_out/release-v11_44.sha256`. Do not claim shipping from this note alone.
V1144_RELAY_CLOSE: the first sandboxed screenshot lost its GPU process. The
elevated muted retry succeeded and Astra visually reviewed
`_out/shots-v1144-astra-elevated/00-family.png`: FAMILY tab, actual names,
ages, mounts and spouse are visible. The detached release owner PID is in
`_out/ASTRA_SHIP_OWNER_PID.txt`; its status file is the authority until the receipt.
At 19:28 the ladder harness was still running: 395.72 → 398.63 CPU seconds
over a three-second sample, so it was working, not declared hung. The battery
has a 900-second per-suite deadline and the owner a 1,500-second deadline.

Orientation: `_out/astra-orientation-v1144.json` indexes source files and the
handbook/roadmap corpus by content hash and structural outline. This is a full
structural scan, **not a line-by-line semantic review of the entire codebase**.
Detailed review covered the handoff, save schemas, calendar, heirs, marriage,
equipment, lineage UI and release machinery. Other modules still need review
as their work begins. Never equate an index with understanding every line.

## Next: the culture sweep, 11.45

The full recovered promise is `_out/astra-recovered-culture-plan.txt` (Claude's
original version number was 11.37 and moved as urgent fixes were inserted).
Build original mechanics and wording through existing systems, with one rule
for both sides and effects measured by harnesses:

1. Bloodwrit: formally declared, limited house feuds; cost for undeclared war.
2. Surveyor's Arbiter: witnessed fief transfers and an appeal through the Assize.
3. High Bench: the five heaviest houses hear disputes.
4. Stations: rank-sensitive display of arms, dress and pomp.
5. Old Accord: consequences for harming occupied hearths, for any faction.
6. Quiet War: limited feuds conducted by existing agents.
7. Warden-in-Absence: the reigning house appoints a steward of a plane.
8. Shares in the Ways: combine shares accounted for in the real Exchequer.
9. Household guard: enforcement of the Accord.
10. Royal matches: connect the existing prince/princess marriage road.

Still owed from the heirs brief: heirs' own marriages and children within ten
years, working relationships leading to marriage, rival personal heirs, a true
multi-generation family tree, and reconciliation of the marriage/board clock
with calendar seasons. Claude's fosterage explanation compresses the admission
of a sixteen-year-old; it is not yet a simulation of sixteen years of childhood.
Rival land-title names and old biome-based county strings remain separate work.
11.41's incomplete release is preserved; do not blindly --resume it from the
11.44 live tree (the version preflight correctly refuses that).

The five-hour usage meter reached 43% before the battery, then 57% during
verification. Per Douglas's standing gate, no culture implementation was begun;
finish this release and resume directly with the list above next sitting.

## V1144_RELEASE_RECEIPT (Claude, 2026-10-20 21:46)

SHIPPED locally by `tools/ship.sh 11.44`: budget, zips, dist, portable, ASAR,
depot, the muted probe (reported `11.44.0`) and the receipt all exited 0.
SHA256: `_out/release-v11_44.sha256`. Existing builds preserved; nothing uploaded.

What finishing took: Astra's detached finisher (`_out/astra_finish_v1144.py`)
stopped at `verify_js` exit 1 (`ASTRA_SHIP_STATUS.txt` still says FAIL; it is
superseded by the receipt). That exit is the known clean-tree quirk. The
four `NOT IN SCOPE` reads in `factor.js` are names re-exported through
`export { ... } from './storesplate.js'`, which the constant check does not
model; `_out/astra-verifier-baseline-v1144.json` shows factor.js byte-identical
to shipped 11.43 and no new finding anywhere. The five verdicts at the tail
passed. The battery was 120 ok / 0 not; the scope self-test and linecount passed.

Directory rule: Astra's 19:19 and 19:25 screenshot launches left two
mixed-script root folders, each an empty `Microsoft/Spelling/neutral` tree
(the shape of the 11.31 one). Renamed with contents preserved:
`recovered-unnamed-folder-20261020-1919` and `-1925`. The ship's own muted probe,
launched from Claude Code, created no folder (root listing diffed before and
after), so the producer is tied to those launches. The mechanism is NOT measured.
Next step for 11.45: set `appData` beside `userData` under V1133_SCRATCH_USERDATA
(as the Electron playbook's new rule says), then re-run a muted shot from the
Codex host and diff the root.

Next: the 11.45 culture sweep, list above.
