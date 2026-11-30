# Extra-language modules (v1.86)

The itch zip is still a browser HTML game. Extra languages compile to
WebAssembly and ride *inside* `live/polyitch/`. The JS client is the game;
every module has a JS twin in `live/src/polyglot.js` so a missing `.wasm`
never changes the rules.

| Language | Source | Job |
|---|---|---|
| C99 (clang) | `tools/wasm/rider_kernel.c` | rules kernel (ABI 78, unchanged) |
| C99 (clang) | `tools/wasm/rider_poly_kernel.c` | feeling, vault chance, bonds, contracts, feed pomp, gaze range, enthuse scale |
| Rust | `rust/src/lib.rs` | vault geometry, unique names, artifact affixes, plane-shoe index, nine points, retinue wages |
| Zig | `zig/main.zig` | hash, plane feeling, unique slot, feed pomp, look range, saddle/kit point |
| Go (TinyGo) | `go/main.go` | lore, peerage mouths, lean/join/leave bands (`regard.go`) |
| AssemblyScript | `assembly/index.ts` | formation, HUD rows, bond rank, feed pomp, glyph bump, enthuse scale |
| C++ (emcc) | `cpp/main.cpp` | Great Game alliance / betrayal / contract value, feed pomp, enthuse scale |
| C# (.NET wasm) | `csharp/Catalog.cs` | save-schema, Register, Eighteen / Nine / 96, feed pomp, lore-kind count, ClientelaBand |
| Python (Pyodide) | `webpy/main.py` | Library glosses including kit, fodder, saddle, pomp, farrier (CDN optional; JS twin always works) |

Tool: `D:\DPS Polyglot UE5 Tool` · playbook: `_playbooks/POLYGLOT_ITCH_PLAYBOOK.md`.

The table stays here. The attract-deck **HOW THIS WAS MADE** pages (last in
the deck, jam runners only) explain in prose why the languages exist, what
each one does in play, and what the packager is. Title, story, and Library
do not.
