# CLAUDE BREADCRUMB — v9.44 (2026-10-14)

After `docs/WONDER_TO_CLAUDE_HANDOFF_2026-10-13.md` and
`docs/WONDER_BREADCRUMB_v9_38.md`. Version step 9.38 → 9.44 (+0.06: two
fixes Douglas hit in play, and the ship tooling Wonder's playbook had been
asking for). Claude picked up at the exact unapplied graft where Wonder's
quota ran out.

## 1. The JavaScript error box can no longer lose its stack

`desktop/main.js`: every main-process uncaught error and unhandled
rejection, every renderer `error`/`unhandledrejection` (trapped in every
mode, not only under the probe), every failed load, preload error and dead
renderer is appended FIRST to `saves/error.log` (rotates at 512 KB), and
the dialog names the file. The process is not killed after the box:
Electron's own default keeps running, and Wonder's draft `app.exit(1)`
could have cost a player an unsaved run. Wonder's diagnosis stands: the
box Douglas saw most likely came from a lingering probe instance. That is
an inference, never observed, and now any future box leaves its stack behind.

## 2. F10's test grants (the standing cheat-key rule)

Each press keeps its core (a fifth of the way to Emperor, five at most,
never the throne) and also hires two elite retainers (the best not yet in
the company), fastened into hard-plane steel with the same `wearItem` a
gift uses. It adds two extreme pack pieces and an equal two grand phials, +2 to
stationed garrisons (never past what the place quarters), and +2 power.
`debugcheats.TEST_GRANTS` pins the counts and its self-check holds them
small and equal. `debugTestGrants` returns what it granted. Proof scene
`_out/claude-v944/scene_f10_grants.js`: every press, in play, march and
paused, measured `company+2 · pack+4 · power+2` over the elevation.

Wonder's draft (`_out/graft_errf10_v944.py`, kept as evidence) could not
have landed. Its F10 anchors did not exist in the tree, it called the
victuals `makeConsumable(id)` as if it were kit's `(rng, depth)`, and it
filtered `ALL_COMPANION_DEFS` (an object) as an array. The landed graft is
`_out/graft_errf10_v944_claude.py`.

## 3. A town press weighs the house's whole clout

Douglas: upjumped a fifth of the way to Emperor, his clout could not bring
a town over "just because of not having any personal bodyguard". Probed
first (`_out/claude-v944/probe_town_grant.mjs`): after one F10 there is
**no gate**, and a sworn press stood at 61%. The lock was a feeling with
three causes:
1. `pressGameTilt` took the max of power, lands and clients, so lands held
   added nothing.
2. The roll is salted by the turn, so a re-press repeats word for word.
3. The refusal said "a riding that young".

`regard.pressClout` now sums five capped parts: lands 6 a parcel (to 16),
client towns 3 each (to 8), power 1 per 6 (to 10), sworn power 1 per 10
(to 6), and the host 1 per 4 (to 6), so the retinue is one factor of five.
The total is capped at 36 and the cut at 95 (likelier, never certain). An
odious oath keeps its old small cap. Measured: one F10 press, no retinue:
sworn 61 → 69%, alone 11 → 19%. Three presses: sworn 95%, alone 50%. The
refusal now says what was weighed ("on the strength of 1 parcel, 1 sworn
house"). The v6.81 ladder rule stays: a landless stirrup with no oath and
no officers still cannot press. That is the roguelike rung, not a lock on
a lord.

## 4. Ship tooling (for Wonder above all)

- `tools/ship.sh <ver>`: the whole Z5 recipe as ONE prompted line. It
  pre-flights versions, the leading-zero minor, a green battery SUMMARY,
  the per-version asar verifier, KEEP-FOREVER and a lingering instance,
  then stops at the first failure. Proved by this ship.
- `tools/release_receipt.py <ver>`: replaces the per-version receipt scripts.
- `tools/graftkit.py`: every anchor in every file checked before anything
  is written; `--check` writes nothing.
- `_out/wonder/go.sh`: the guard now refuses `ship.sh`, and the body was
  reset to an idle orientation.
- Playbook §6f: where Wonder's sitting ran out, measured from its session
  log.

## 5. Proof and delivery

Battery `_out/battery-v944/SUMMARY`: **42 ok / 0 not**. `tools/ship.sh 9.44`:
budget, zips, dist, portable, asar (10 markers + Odin size), depot and the
muted probe (`"version":"9.44.0"`) all exit 0. Receipt
`_out/release-v9_44.sha256`: itch 240.0 MB / 467 files, FULL 265.6 MB /
951, ARCHIVE_FULL 1020.8 MB / 3404, win-unpacked 625.8 MB / 178, portable
EXE 530.6 MB (`f523710d…2407`). Nothing uploaded; Douglas uploads.

## 6. Next (in Douglas's order)

v9.50 PROOF, resistances, in flight: `live/src/proof.js`. The rider,
followers, foes and rival houses all climb toward proof against steel,
shot and the five arcana through one blow rule. Proof comes from found
gear (mid-to-late), town forges working a rare, master workshops and great
artisans, and rivals learning from the arcana that beat them. Then agents
and spies in Inns (land the authored-but-unwritten `spiesOn` first),
procedural wonders and caravans (one of whose rare effects is faction-wide
proof, `PROOF_CAP_WONDER`), WP4 rivals roster in the save, WP3 hall door,
WP7 `mu_*`, WP8 sky data, relief extras.
