# v11.76 — Council continuity

2026-10-23. Continued from Claude 11.75 and Grok's local game histories.

The Downloads F8 dump `rider-flightrec-v11.75-1792807515077.json` contains three
snapshots, seed 907128. The Chronicle records defeat by the Under-Vaults Vanguard,
then a 51% council removal. Replaying the last snapshot reproduces 505 power
against and 486 for; favour survives, while house power falls from 14 to 10.
The old hearing still has Election 100, Acclamation 100, and wins by 11. This
is a disconnected hearing, not evidence that favour was forgotten.

The council's current majority now also governs restoration, for player and rival.
Its original cause and historical ballot are preserved on the reign. Current
votes are recounted from favour, ties, feuds, and power. There is no cooldown or
fabricated favour penalty. In the real dump, moving one 34-power house to favour
6 reverses the majority and the succession Enter key immediately restores the
rider. The four-road scoring itself is unchanged.

Two procedural defects were reproduced: casualty ratios could call a council
after a costly victory, and load cleared pending councils. Council eligibility
now reads the resolved field (or the plan when no live field has begun); unresolved
fields are not declared defeats. Pending councils round-trip through the save.
New ballots round-trip inside the existing imperial history. Old saves use current
support and the retained defeat cause; they do not acquire a fabricated old ballot.

Grafts: `_out/graft_council_continuity_v1176.py` and
`_out/graft_council_release_v1176.py`, checked before application.
Regression: `tools/council_continuity_harness.mjs`; add
`RNP_COUNCIL_DUMP=_out/codex-v1176/flightrec-v1175.json` for the real save test.
The regression ran red on untouched 11.75, then green after the graft. Desktop
smoke also calls downfall's self-check. Focused logs are in `_out/codex-v1176/`.
Focused validation passed: council continuity (including the real F8 input), v1170, presst, save, and scope self-test. `verify_js` parses all 216 modules and resolves methods/names, but exits 1 for an unused FORTIFICATIONS import in townwalls.js; that file is byte-identical to the sealed 11.75 FULL archive. This pre-existing warning is retained, not suppressed. <!-- V1176_VALIDATION_BASELINE -->

Release completion is authoritative only in `_out/battery-v1176/SUMMARY`,
`_out/codex-v1176/SHIP_STATUS.txt`, and `_out/release-v11_76.sha256`.

Limits: F8 does not contain the resolved battle, so the Chronicle's recorded
defeat cannot be independently reconstructed as a full combat replay. The complete
conversation files were collected and parsed (31 files, 90,016 records), and 705
code/document files inventoried, including local/shared playbooks and ROADMAP.
This was not an exhaustive manual review of every line. Provenance and complete
searchable conversation text are under `_out/codex-v1176`; the outstanding full
read is recorded in ROADMAP and DEFERRAL_LEDGER. At the usage checkpoint, unrelated
roadmap work was not started.
