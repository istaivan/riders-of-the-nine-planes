# v11.31 — Roads within the Roads

V1131_HANDOFF. Continue here, then ROADMAP / DEFERRAL_LEDGER.

v11.30 is SHIPPED LOCALLY: 105/0 battery, portable, ASAR, depot, muted probe and SHA256 receipt `_out/release-v11_30.sha256`. Initial failed desktop attempt is preserved separately. Nothing uploaded.

v11.31 implementation:
- Actual per-world geometry drives closure, share, tithe, growth, caps and captions. New saves retain realmShapes; older pre-11.29 saves infer their 3x3 worlds. Ambiguous coordinate evidence is retained conservatively.
- Two optional roguelike entrances on the interplanar overworld: ◇ Surveyor's Skyway (Reach) and ◒ Hollow Mile (March). Connected geometry, distinct Polyasset terrain and SFX ambience, early return `<`, passage exit Ω, saved return gate and one-time 12 essence crossing reward. These do not grant counties or stanchions or turn the campaign season.
- Breach labels cascade. The prior two handlers synchronously summoned the unexpected friend; rescues now have independent saved 2–6 turn delays (8% immediate), random free floor at least 10 tiles from other breach origins, and safe retry when space is unavailable.
- Muted real-Game regression uses actual entry/exit keys and JSON restoration. `tools/v1131_harness.mjs` includes geometry, both delves and 100 seeded arrival cases. `thoroughfares.selfCheck()` checks connected layouts.

Proof locations: `_out/context-v1131/`, `_out/shots-v1131/`, `_out/battery-v1131/`, release receipt when sealed. Do not claim a ship without its receipt. Source changes are all reproducible `_out/graft_*v1131.py` / preparation files.

Outstanding:
1. House-war wings still need dominant regional troop jobs carried onto visual figures; v11.29 troop display exists but that producer remains uncorrected.
2. The intermittent save-harness coin issue is NOT resolved by changing RNG. Four correctly seeded real restores preserved 137 coin. Inspection found seasonal/arrears work outside the restore guard and `_season` absent from the explicit save payload; trace those with indebted and payday fixtures before naming a cause. The old save harness sets runSeed before newRun, which boot overwrites; repair its fixture separately.
3. Broad codebase context inventory covers 96 docs, 54 playbook/brief paths, 484 code/tool files, with hashes and headings in `_out/context-v1131/`. This is NOT a completed semantic audit of all ~48k playbook lines or ~17k roadmap lines. Continue the prepared handoff/roadmap extracts and main roadmap newest-first.
4. Browser-twin fallback and normal-plane regressions remain part of release verification; review logs rather than inferring from successful imports.

Tooling: Polyasset is `D:/DPS Polyasset UE5 Tool`; emsdk Python lacked Pillow. Pillow is installed locally in `_out/pydeps-v1131`, so PYTHONPATH must include both paths. Never overwrite these new assets; house/twin ratios are recorded in the Polyasset output. Audio probes remain muted.


V1131_LAYOUT_STEERING: Douglas clarified the new roguelikes need the fine detail of regular plane delves, not broad corridors. Revised both generators to jittered keyed chambers (rotundas, cruciforms, bevelled halls, pillared courts), a randomized connected graph, extra loops, doglegs, narrow links and alcove side rooms. Overland countryside untouched. Mixed-script root folder renamed `recovered-unnamed-folder-20261020`, contents preserved; ASCII folder rule added to AGENTS.md.

V1131_RELEASE_RECEIPT (Claude, 2026-10-20): SHIPPED locally. Battery `_out/battery-v1131` 106 ok / 0 not (Codex's 104/2 kept as `SUMMARY.pre-claude`); portable, ASAR, depot and muted 11.31.0 probe passed; itch zip checked for V1131_FINE_LAYOUT. SHA256: `_out/release-v11_31.sha256`. Existing builds preserved; nothing uploaded.
What finishing took: Douglas's fine-layout steering (`_out/graft_layout_v1131.py`) had been written but never applied, so it went in; the screens suite held seven failures, not one — five stale fixtures that still read Material as nine parcels (it has been 4x2 since v11.29) and two that expected the breach friend synchronously (staggered on purpose in v11.31). Repaired in `_out/graft_release_fixes_v1131.py`; the game was right in all seven. v1121's exit 125 was a fork failure (0xC0000142) and passed on the full rerun.
