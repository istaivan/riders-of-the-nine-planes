# WONDER HANDOFF (LIVE) — rewrite at every todo completion

Keep this short and current (playbook §6c.7, §6h.6). Earlier stamps: `docs/WONDER_HANDOFF_LIVE.v11_11.md`, `.v11_66.md` … `.v11_70.md`.

- **Stamped:** 2026-10-22, **Claude** (Opus 5.5), v11.71 — The Burning Script (six jobs for Malbolge from the stanchions; Malbolge 6.25x).
- **Read next:** `docs/CLAUDE_BREADCRUMB_v11_71.md`, `live/src/burning.js` (its header is the web of reasons), `tools/gen_burning.py`; then `ROADMAP.md` from the top.
- **11.70 shipped** locally (`_out/release-v11_70.sha256`, battery 149 ok / 0 not). Nothing uploaded.
- **Regenerating the programs:** `node --import ./tools/register_hooks.mjs _out/claude-v1171/export_corpus.mjs`, then `python tools/gen_burning.py --corpus _out/claude-v1171/corpus.json` (refuses nothing by itself: the go.sh body guarded against overwriting `burning-ciphers.js`).
- **Proof for 11.71:** `tools/v1171_harness.mjs` (9); battery `_out/battery-v1171/SUMMARY`; `_out/verify_asar_v1171.py`; shots `_out/shots-v1171`.
- **11.71 shipped** locally 2026-10-22 (`_out/release-v11_71.sha256`: itch c4bb5412…, exe 68826a59…; battery 150 ok / 0 not, the first run's 149 / 1 kept in `_out/claude-v1171/logs/battery_first/`). Nothing uploaded.
- **Waiting on Douglas:** the assault carry-rate; the nest siege's scale; `polyitch -opus`; the sound test's fallback; the thoroughfare wavs; the deed table.
- **Next:** the rising's host on the March; a downfall bulletin; a picture for the augury.
