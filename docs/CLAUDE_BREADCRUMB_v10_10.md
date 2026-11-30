# CLAUDE BREADCRUMB — v10.10 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_98.md`. Version step 9.98 → 10.10 (+0.12;
10.0x is refused by ship.sh's leading-zero rule). One system, from two of
Douglas's steers given mid-sitting:

> "if there are fewer towns than planes, or generally a lot of sparse
> territory recently claimed with no towns, existing towns under a faction
> including the player's will intelligently send a settler unit to found a
> town. usually it is guarded like caravans are guarded"
>
> "as with the camel analogue lets get a notional conestoga wagon thing for
> settler so people are comfortable and remember it from sid meier stuff
> (but made different looking enough to be okay to use)"

## SETTLERS

v9.10's automated settlers CLAIM frontier regions (no unit, every sixth
season). The new settlers FOUND TOWNS in ground a house already holds and
has left empty: the consolidation after the claim. Both stand.

- **`live/src/settlers.js`** (new, pure, self-checked): `settleNeed(units,
  towns)`, the ONE need rule for every faction. "Planes": fewer towns than
  planes held, target the first plane with no town. "Sparse": SPARSE_AT (3)
  or more held units with no town, target the newest (most recently
  claimed). Also `WAGON` (14×10 pixel covered wagon: ox leading, bowed
  canvas on three hoops in the house's livery, dark rear pucker, plank bed,
  two rim-and-hub wheels; our own drawing), `settlerLoad`, `foundingName`
  ("New Coldhold", procedural), SETTLE_COST (you ¤60 / a rival 30, with
  twice that kept in reserve), SETTLE_GAP (3 seasons), SETTLE_DAYS (3).
- **`game.settlersSeason`** (each season, beside caravans abroad): your
  house's units are your holdings' parcels and its towns your client towns
  (each covers its plane); a rival's units are its held regions and its
  towns `lord.towns` (a house that never kept the list starts it with its
  first holding on each plane, its seat there; a town is lost with its
  ground). One train on the road per house.
- **`sendSettlers`**: from one of the house's towns on your March if it has
  one there (the wagon rolls, routed, to the road out, then goes on abroad
  by days), else straight abroad. **`settlersArrive`** founds the town:
  yours becomes a client town (`foundedBy: 'settlers'`, on its plane,
  power +1); a rival's joins `lord.towns` (power +1, `founded` +1, the
  board's log). Ground lost before arrival: no town, said so.
- **Guarded like caravans, because they are caravans**: kind `'settlers'`
  in the caravans list, so `guardsOf`, `raidAbroad` (the one raid rule,
  house on house and against you; couriers escort yours), `maybeRaidMine`
  on your March, and your own fall on a rival's train all apply unchanged.
  A taken train: "the wagons burn and the people scatter". Look/hover and
  the ENTERPRISE caravans tab name them settlers; `drawCaravans` paints
  the wagon where it painted the camel.
- **Save**: `serializeCaravans` keeps kind and target; `serializeGreatGame`
  keeps `towns`, `settledSeason`, `founded` per house; `settledSeason` for
  you in `serializeRun`. Older saves restore with none.

## Proof

- `tools/settlers_harness.mjs` 7 checks, red before the graft ("game.settlersSeason
  is not a function"): two planes and no town send your wagons (¤60);
  one train at a time; arrival founds your town on that plane (power +1);
  a rival with four empty new regions sends to the newest and founds it;
  a settler train is guarded and taken by the one raid rule; on your March
  the wagon rolls out of your town, painted, and takes the road out; the
  save keeps the wagon and the houses' towns. Fixtures stated in the file.
- Selfcheck 113/0 (settlers.js new). Battery `_out/battery-v1010/SUMMARY`
  51/0. First run 50/1: screens fixture 71 rides to the first building of
  seed 9511's town, which since v9.98 can be the profession hall, and its
  "a panel opened" list predated the hall page; it now knows `guildOpen`
  (and the Inn's `innOpen`) and reads "riding straight to guild opens its
  door" (`_out/graft_screens71_v1010.py`).
- Shots `_out/shots-v1010/`: the wagon on the March leaving your town
  (`00b-wagon-zoom.png` enlarged), and the ENTERPRISE caravans tab.
- Grafts `_out/graft_settlers_v1010.py`, `_out/graft_version_v1010.py`,
  `--check` first. Asar markers `_out/verify_asar_v1010.py`.

## Honest limits

A founded town is a real town in the ledgers (client rows, `lord.towns`)
but is not yet stamped as a physical site on a March map; a rival's
settler train abroad is decided by days and the raid rule, not walked. A
wagon on your March whose owner is a rival can be fallen on like any train.

## Still not built

WP7 `mu_*` muster reading + Grain credibility; relief extras; the MARCHES
plate; `towncraft.unmetFor`; NPC day/night schedules; founded towns stamped
onto their March as sites.

## Receipt (tools/ship.sh 10.10)

```
1fd767bf1364284ed393117d33cab7d7e07412d549eeedd85a40a11a521df311  rider-of-the-nine-planes-v10_10-itch.zip  (240.1 MB)  473 files
85208a552fccf2e1771af56a74ed5dbd84a5e3d5ade4b4a01af0e5fffe5055a3  rider-of-the-nine-planes-v10_10-win-unpacked.zip  (625.9 MB)  178 files
8accdada311b5ff03ae024fc5ce1c4e949da0639ddcd4b22120bb3d630bf4a0c  rider-of-the-nine-planes-v10_10_ARCHIVE_FULL.zip  (1020.9 MB)  3433 files
4030fd243ab44b5918f299ada99c159558a3b01d1a560eaeaee41a29f6c3c625  rider-of-the-nine-planes-v10_10_FULL.zip  (265.8 MB)  980 files
eaf2a13c9593e2ecf5c6e9fd9ef4f7935bd85eca68ee6524b1422485374c206d  riders-of-the-nine-planes-v10_10-win64.exe  (530.6 MB)
eaf2a13c9593e2ecf5c6e9fd9ef4f7935bd85eca68ee6524b1422485374c206d  dist-desktop/RidersOfTheNinePlanes-v10.10.0-win64.exe  (530.6 MB)
```

Nothing uploaded; Douglas uploads.
