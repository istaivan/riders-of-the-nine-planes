# WONDER HANDOFF (LIVE) — rewrite at every todo completion

Keep this short and current (playbook §6c.7, §6h.6). Earlier stamps: `docs/WONDER_HANDOFF_LIVE.v11_89.md`, `docs/WONDER_BREADCRUMB_v11_89.md`.

- **Stamped:** 2026-11-10, **Claude (Fable 5.2)**, v11.90. In Play — the sixty-six plates, kept.
- **11.90:** new `live/src/inplay.js` keeps what the Cartulary, Cadastre and Practicum plates say is IN PLAY (50 of 66 now, 16 named open in the ledger). The descent's shield soaks, the moongate's twelve turns are read, the seams bite and a seam opened files its sheet, a Nightstep is kept in hand, every plate prints its tally. Four integer chains are `rp_inplay_*` in the C poly kernel (parity `tools/inplay_parity.mjs`). `tools/v1190_harness.mjs`; `docs/CLAUDE_BREADCRUMB_v11_90.md`. Receipt `_out/release-v11_90.sha256` if the ship completed; if absent, 11.90 is grafted and unshipped: battery, then `tools/ship.sh 11.90`.
- **Receipts:** 11.89 (itch 84dc6152…, exe 1dff6a38…, battery 169/0), 11.88, 11.87, 11.86, 11.85 all preserved. Nothing uploaded; Douglas uploads. Steam build on file is still the 11.82 tree.
- **Read first:** `docs/CLAUDE_BREADCRUMB_v11_90.md`.
- **Play first:** 11.85–11.90 are all harness-proven and unplayed. 11.90 changes the feel of the ride (top speed +1, blasts whole to the edge, the seams bite); every number is polybrag.js's, so each is one dial.
- **Open for Douglas (the gated dials):** army sizes, player sex, wages wholesale, siege camera, permadeath, conquest skeleton, dark mode, era-2 joke; two-clock season; inner-ladder re-arm; curved returns; polyasset merge; Argon's Steam web sweep; `--steam-overlay` trial; kernel-parity for the press rule; the sixteen plates still open (ledger V1190).
- **Carried open, unchanged:** V1185_SOON_TEXT_FIT; V1159_SOON_NEST_FIGURES; seed 8840 (play, do not retune); writeNever closed as a class (do not bulk-clear); six defined-but-unplayed sounds; the dead-export list from 11.89 (`describeEffects`, `bondBonus`, `describeFolk`, `distortionFor`, `openSpots`, `court`).
- **Do not "fix" these:** everything on the 11.82 list (the sixteen lithologies, the eight Reach biomes, the Odin cadastre 9x8, the twelve spells, rust modulus 5, the six wings, the Aleph's name). Only the five home lithologies bite; the far ones do not, on purpose.
- **A trap found:** `polyitch build --out <scratch>` in this project (`graft = true`) rewrites the glue path in `live/index.html`. Check `grep polyitch_glue live/index.html` after any polyitch build.
- **Ship line for the next version:** `& "C:\Program Files\Git\bin\bash.exe" tools/ship.sh <ver>` — bump every `?v=` in `live/index.html` with VERSION.
