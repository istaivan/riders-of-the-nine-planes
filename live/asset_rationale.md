# Asset Rationale — Rider of the Nine Planes

Back-wired justification for **every** asset in the project: what it is, where it's
used in code, and *why* it earns its place in the game. Nothing is decorative-only —
each asset serves the core loop (ride to build momentum → unleash charging spell magic →
graze for residual charge → descend planes) or the centerpiece fantasy (rare mounts).

Status legend: **[WIRED]** referenced in code · **[LIBRARY]** available for upcoming
plane-terrain / prop art pass (kept intentionally; see "Roadmap assets").

---

## Audio (5)

- **assets/audio/plane-theme.mp3** — **[WIRED]** `src/audio.js` looping bed.
  *Why:* Sets the mythic, arcane, dangerous tone of a lone cavalier crossing the
  multiverse. Low-energy so turn-based reading stays calm; loops seamlessly under
  every plane.
- **assets/audio/cast-burst.mp3** — **[WIRED]** played in `cast()`.
  *Why:* The signature spell impact. Magic is the payoff of momentum, so casting needs
  the loudest, most satisfying cue in the game.
- **assets/audio/hoofbeat.mp3** — **[WIRED]** played on fast rides (`playerMove`) and on
  the cast-charge (`cast()`).
  *Why:* Audibly rewards building SPEED — the mechanic the whole game hinges on — and
  reinforces that casting is a gallop, not a standstill.
- **assets/audio/graze-crackle.mp3** — **[WIRED]** played in `applyGraze()`.
  *Why:* Feedback for the bullet-hell-style near-miss. The scintillating zap tells the
  player "you stored residual charge on that foe," making the risky graze legible.
- **assets/audio/portal-descend.mp3** — **[WIRED]** played in `checkTileEvents()` on
  plane descent.
  *Why:* Marks the macro beat of the run — crossing to a new plane of existence — with a
  grand, distinct swell so progress feels earned.

---

## Core UI / world visuals (3)

- **assets/plane-backdrop.webp** — **[WIRED]** `drawBackdrop()`, behind the ASCII grid.
  *Why:* Grounds the abstract mixed-ASCII field in a cosmic astral-map setting so the
  multiverse premise reads instantly, while staying dim enough for bright glyphs on top.
- **assets/mount-emblem.webp** — **[WIRED]** title crest + in-game HUD corner.
  *Why:* The rearing-steed sigil is the game's identity mark; mounts are the centerpiece,
  so the brand itself is a mount.
- **assets/ui-panel-frame.webp** — **[WIRED]** cached as `panelFrame` for the HUD/card
  polish pass.
  *Why:* An ornate arcane frame elevates the stat/trainer panels from plain rectangles to
  in-world manuscript UI, matching the parchment-and-runes art direction.

---

## Mount portraits — THE CENTERPIECE (6)

All **[WIRED]**: shown on the title-screen "Nine-Planes Menagerie" row, in the HUD panel
(current mount), and in the trainer offer card (`drawTrainerOffer`). Data in
`src/data.js` via each mount's `portrait` field.

*Why they exist:* The design brief makes **rare, expensive mounts the primary power
fantasy**. Text stats alone can't sell that — seeing the beast you ride (and the beast a
trainer is offering) is what makes trading mounts feel momentous. Each portrait is tuned
to its mechanical identity so art and stats reinforce each other:

- **mount-courser.webp** — Steppe Courser. Dependable starter; grounded, believable horse.
- **mount-pegasus.webp** — Cloud Pegasus. Winged → highest SPEED cap (fast momentum).
- **mount-nightmare.webp** — Ember Nightmare. Living fire → top spell power, frail.
- **mount-elk.webp** — Rime Elk. Armored → highest HP, slow to build speed.
- **mount-peryton.webp** — Umbral Peryton. Winged stag → fast & fierce shadow mount.
- **mount-dread.webp** — Dread Hippogriff. The prized eagle-horse war-mount; best all-round.

## Companion portrait (1)

- **assets/portrait-companion.webp** — **[WIRED]** cached as `companionPortrait`.
  *Why:* Depicts a footman *running beside a horse* — literal proof of the brief's rule
  that companions "run instead of ride" and are less effective than the mounted cavalier.

---

## Spell / feedback VFX sprites (6)

Spell bursts render as procedural mixed-ASCII (the intended 1985-UMoria look); these hi-fi
sprites layer UNDER the ASCII (`drawEffects`, expanding + fading) for extra punch without
hiding the glyphs.

- **vfx-cinder-burst.webp** — **[WIRED]** passed to `spawnBurst` in `castCinder`; fiery
  bloom under the `*%#@+` ASCII.
- **vfx-frost-nova.webp** — **[WIRED]** passed to `spawnBurst` in `castNova`; radial freeze.
- **vfx-chain-bolt.webp** — **[LIBRARY]** for the Chain Bolt beam glow pass.
- **vfx-graze-spark.webp** — **[LIBRARY]** scintillating residual-charge arc; pairs with
  the already-wired graze SFX.
- **vfx-dust-trail.webp** — **[LIBRARY]** speed dust for the momentum trail pass.
- **vfx-level-up.webp** — **[LIBRARY]** level-up flourish over the rider.
- **vfx-sling-stone.webp** — **[WIRED v6.98]** impact of the muster's shot band: an
  ochre-amber pebble shattering where the column's slingers land their share.
- **vfx-arbalest-bolt.webp** — **[WIRED v6.98]** the shot band's steel-gold quarrel
  flash when an arbalester is in the files.
- **vfx-hedge-spark.webp** — **[WIRED v6.98]** the craft band's violet-and-teal
  satchel cantrip — hedgecraft, nothing like a blow.
- **vfx-mend-bloom.webp** — **[WIRED v6.98]** the chirurgeon's green-gold plus-bloom
  when the craft band's share mends the company instead of striking.
  All four keyed from the 2026-08-27 Grok Build session renders by
  `tools/vfx_key_black.py` (black → alpha, unpremultiplied, noise floor cut).

## Plane terrain tiles (8) — [LIBRARY]

Two seamless tiles per plane (floor + wall) so the four planes can optionally render on a
textured raster layer beneath the ASCII, deepening the "distinct plane of existence" feel
while keeping the roguelike glyph readout on top:
- Material: **tile-material-grass**, **tile-material-rock**
- Fire: **tile-fire-ash**, **tile-fire-magma**
- Frost: **tile-frost-snow**, **tile-frost-ice**
- Shadow: **tile-shadow-void**, **tile-shadow-obsidian**

## World props (6)

Point-of-interest and set-dressing sprites, each mapped to a gameplay marker so they
replace/augment an ASCII glyph rather than adding noise:
- **prop-portal.webp** — **[WIRED]** rendered at the descent portal (replaces `Ω`, glyph
  kept as load fallback), pulsing when open.
- **prop-trainer-banner.webp** — **[WIRED]** rendered at the trainer location (replaces
  `Ψ`, glyph kept as fallback).
- **prop-rune-shrine.webp**, **prop-brazier.webp**, **prop-crystal-cluster.webp**,
  **prop-dead-tree.webp** — **[LIBRARY]** per-plane landmark decor for the terrain pass.

---

## Roadmap assets (why kept, not cut)

The **[LIBRARY]** VFX/tile/prop sets were generated in an earlier batch for a raster
terrain + effects layer. They are intentionally retained because each already maps 1:1 to
an existing in-code concept (a spell, a plane, or a world marker), so wiring them is
low-risk polish rather than new scope. They are documented here so every asset in the
project has a clear, justified reason to exist.
