# WONDER BREADCRUMB — v11.88: Consummate

**Date:** 2026-11-10 · **Agent:** Muse Code (muse-wonder-full-1.0) · **Previous:** 11.87 (`_out/release-v11_87.sha256`)

Douglas: a full-budget interaction, down the rest of the roadmap and deferral ledger, consummate the rest of the game. Six auditors; the Douglas-gated dials (army size, player sex, wage weights, siege camera, prince-finale text, permadeath, conquest skeleton) were left exactly where he put them.

## Wired (grafts `_out/graft_consummate_v1188.py`, `_out/graft_concentric_v1188.py`; proof `tools/v1188_harness.mjs`)

- **Dominion booking:** the hearth gate, desertion and muster quality are judged on the stores *after* this season books (a stale snapshot made a rich season lose men and hearth); iron short ebbs every garrison's strength (the tack unkept), salt short slackens every holding's strength — the DEFICITS tab's named effects now happen somewhere real; the Exchequer's parcel row counts strongbox-overflow coin as `account()` books it.
- **Motive's dead core, alive:** an unpaid coin-man at the walk-off can turn robber (`MOTIVE.ambushChance`, deterministic per debt — takes what he is owed from the purse, costs blood, the debt is settled, the Chronicle stamps it); malice is rolled once at the one enlistment door (`MOTIVE.isMalicious`, stamped `malicious`, serializes with no save change) and bites in the volley beside the faithless — spoils do *not* buy it off, that is the difference; the tell (`motiveLine`) reads on the hover card at bond 1 and the sheet at bond 2 (0 is not a rung); a standing retinue borrows longer (`standingFromRetinue` added read-time at both paired standing reads, never baked into the save).
- **Poison fumes fight:** `bf.fumesAt` is hooked (was display-only); standing in poison refreshes the same slow frost and thorns use.
- **Eight-cell planes complete for rank:** `peerage.planesOfAscent` capped at a flat 9 after ascent learned `parcelCapacity`; an eight-cell plane is now whole at eight there too.
- **The scene carries its geometry:** `makeField` writes `scene.geom` (the writeNever triage's one high-value attach of 8,396 — the painters' per-scale figure placement was dead code on a `{1.6,1.0}` fallback for every battle).
- **Concentric inner line:** `siege.innerReturns` — an inset second wall (18 segs) around a moved plaza for the seven concentric-flagged kinds. `blockInner` (four lines, breach-slide), garrison exemption at its own inner gate, outer-walk descent lands in the outer ward (`_innerIn=false`), plaza hold requires `_innerIn`, onager pool stages to the inner line once the outer stands open, overlay draws it. No inner circuit (a laddered inner stretch is a ground passage, as returns are); ladders re-arming onto the inner line is recorded, not built; shallow plans (`encDepth<28`) keep one line.
- **Steam:** the depot excludes `steam_appid.txt`; `valve_check.py` now fails without the exclusion. The appid file itself stays in the tree root (playbook §6.7: present for dev, excluded from depots) — the `--steam-overlay` trial remains Douglas's.
- **WriteNever closed as a class:** full method-symmetric re-audit of all 8,396 found **zero** literal rename typos (four dead stamps with near readers — `turns`, `depthRows`, `outpost.plane`, `scratch.id` — are spelled correctly at their readers; they are benign, left). The 11.84 warning stands: do not bulk-clear this list.

## Audited, recorded, not changed

- **Polyitch/polyasset:** the shipped `live/polyitch` tracks `D:\polyitch` tip (19/20 wasms identical; nothing external is newer). `D:\polyasset` has no loader in `live/` — the game's "PolyAsset" is its own unrelated in-tree format; no uptake exists without a code merge (Douglas's call, roadmap Book II). UPLOAD_ROADMAP's v11.34-era "current" text is stale by ~50 versions, but its 11.80–11.82 footnote already records the built depot — leave the history.
- **Already fixed before this sitting** (ledger rows stale): `field-figure-size` (no live `p.scale`), ascent's eight-cell fix (peerage was the last copy).
- Still Douglas's: the gated dials; two-clock season unification; inner-ladder re-arm; curved returns; `.doa` generation (tool-owned); Argon's web research (Steam pitfalls sweep) — never redone, local playbooks + valve_check carried the tree half.

## Proof

`tools/v1188_harness.mjs` (`V1188 OK, 21/21`; red 16 before the grafts), fortress + siege harnesses green, battery `_out/battery-v1188/SUMMARY`. Receipt `_out/release-v11_88.sha256` is the authority on whether the ship completed.
