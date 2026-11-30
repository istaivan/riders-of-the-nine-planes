# JAM COMPLIANCE — AI Browser Game Jam 4

**Entry:** *Riders of the Nine Planes* v1.20 — "The Outer Eighteen"
**Author:** Douglas P. Stoothoff · © 2026
**Jam:** [AI Browser Game Jam 4](https://itch.io/jam/ai-jam-4) (hosted by Focaccia)
**Window:** opens 2026-08-01 03:00 UTC · **closes 2026-08-15 03:00 UTC**
(= Thursday 14 August, 8:00 PM Pacific)

---

## The theme: **CHARGE!**

This is not a game that had the theme applied to it. The theme *is* the verb.

Magic in the Nine Planes comes from **motion**. Riding a consistent heading
builds MOMENTUM; casting **spends all of it**, leaving the rider stationary and
taking **double damage** until they get moving again. Ride → unleash → ride
again. Every mount, spell, foe and plane is tuned around that one commitment.

The macro plot makes it literal: the nine planes are the nine **stanchions** of
a Seal, and *a ward only yields to a rider at full career*. The kernel function
is called `rk_ward_breaks(depth, momentum)`. You cannot finish this game
without charging.

---

## Rule-by-rule

| Jam rule | How this entry satisfies it |
|---|---|
| **Free** | Yes. No payment, no gate, no ads. |
| **Playable in a browser, no download** | Yes — HTML5. `index.html` sits at the zip root. |
| **No external dependencies at play time** | **Fully self-contained.** rot.js and three.js are vendored under `vendor/`; all art, all 34 music tracks and all SFX are local. The game boots with the network unplugged. No CDN, no analytics, no remote asset host. |
| **Heavily AI-assisted; majority AI-generated** | Yes — see "AI usage" below. |
| **Continuing an existing project is OK if most content is new** | v0.59/0.60 existed before the jam. v1.20 is overwhelmingly new: mounts 6 → **48**, planes 4 → **27**, a whole macro plot, an overworld, wardens, a heraldry/politics system, a 34-track music system, a procedural SFX bank, a C99 rules kernel compiled to WebAssembly, a three.js depth layer, a save system, 145 newly generated raster assets, and a UE5 native path. |
| **Only content you legally own** | Yes. All music is the author's own instrumental catalogue. All art is either the author's generated assets or procedurally computed at build time by `tools/gen_rider_art.py`. No third-party assets are bundled. |
| **Credit third-party assets and tools** | See "Credits" below. |
| **No hateful / harassing / malicious content** | None. |

---

## AI usage (the "AI Usage" voting category)

Development was heavily AI-assisted throughout, with human direction, editing
and refinement on every pass:

- **Code** — the momentum/arcana systems, the Chronicle, the heraldry engine,
  the C99 kernel, the three.js layer and the UE5 module were AI-written to a
  human-set design brief, then reviewed and adjusted.
- **Art** — the mount portraits and terrain/prop/VFX source art are AI-generated
  images; the additional 121 raster assets are *procedurally computed* by a
  Pillow/NumPy pipeline (`tools/gen_rider_art.py`) that is itself AI-written.
- **Design** — the flavour slate (see below) was human-chosen; the systems that
  express it were AI-elaborated.
- **Music** — **not AI.** Every track is composed and performed by the author.

---

## Credits

**Music** — Douglas P. Stoothoff, 34 instrumental tracks. Title theme:
*The Crystal Castle*. Full per-track titles, release numbers and album
attributions are in `MusicManager.js` and shown live in the in-game HUD.

**Libraries** (vendored locally, unmodified except for import-path localisation):
- [rot.js](https://ondras.github.io/rot.js/) 2.2.0 — BSD-3-Clause — procedural map generation, RNG, pathfinding.
- [three.js](https://threejs.org/) r169 — MIT — the WebGL depth layer.

**Build tooling** — Pillow, NumPy, LLVM/clang (C99 → wasm32), Node, Playwright.

**Flavour lineage** — non-infringing homage only. No assets, code, text, names
or data were taken from any of these; what is borrowed is *register*:
Master of Magic (Simtex, 1995), Dwarf Fortress, the Fire Emblem series,
Hanjuku Hero, the Umoria → Angband → UnAngband → Sil lineage,
Heroes of Might and Magic V, One Way Heroics, Hero's Hour, Ultima I–V,
the 1st-edition *Manual of the Planes* (planar traits and travel methods),
Palladium's ley-line rifts, Iron Crown Enterprises' keyed-site and dungeon-trick
design practice, Squaresoft's JRPGs (party jobs, recruitment, promotion), the
1986 *Legend of Zelda* file-select screen, and the whole run of TSR's two house
magazines — specifically their recurring obsessions with the Cavalier class,
merchant-guild economics, and the back-page cartoon, whose register the
Ostlers' Almanac borrows. No assets, names, characters or text were taken from
any of these.

**Heraldry** — the armorial system is assembled from the standard public-domain
manuals (Fox-Davies 1909 & 1904, Guillim 1611, Boutell 1867, Parker 1894,
Cussans 1868, Burke 1884, Papworth 1874). Nothing is quoted; what is used is
the ordering system, which is a fact about heraldry rather than anyone's
property. The invented half of the armory is sized to match the real half
exactly — 174 real terms, 174 fantasy charges, enforced by a load-time check.

---

## Shipping notes (itch.io)

- Upload kind: **HTML**. `index.html` is at the **zip root**.
- Zip entries use **forward slashes**; every asset path is **lowercase** —
  itch serves from a case-sensitive filesystem.
- Suggested viewport: **1280 × 720** or larger, "Click to launch" off,
  fullscreen button on.
- Verified in Chrome via Playwright against a deliberately case-sensitive
  static server: **0 console errors, 0 failed requests**.
- Five attract-deck pages (**HOW THIS WAS MADE, 1–5 of 5**), last in the deck,
  explain the build for jam runners: AI usage, the shared C99/wasm kernel and
  its 10,859-check parity harness, why extra languages ride in the zip, what
  each one does in play, and the polyitch packager (graft, not a UE5 HTML5
  export). Title and story pages stay in-fiction.
