# Electron + Polyasset

The desktop EXE is the **same** `live/` folder itch already hosts.
Do not copy assets into `desktop/`. `package.json` `files` stays
`["desktop/**", "live/**"]`.

House formats (DOI/DOA/TLD/GLD) ride inside `live/polyasset/` with
PNG/WAV twins. Electron is Chromium, so `fetch()` of those files
works under `file://` the same way Wasm does — the twin is still
the fail-soft answer.

Steam depot = unpacked electron-builder `--dir` output, not the
NSIS installer. Doctrine: `ELECTRON_DESKTOP_PLAYBOOK` ·
`POLYASSET_PLAYBOOK` §The three floors.
