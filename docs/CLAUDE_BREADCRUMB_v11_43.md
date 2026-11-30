# CLAUDE BREADCRUMB — v11.43: The Land Has Names

**Date:** 2026-10-20 · **Agent:** Claude (session `0ee82084`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_42.md`

## Douglas's ask (session `de29e308`, 18:49–18:50)

Regnal numbers for lesser peerages; houses named logically; territories named as aggregates ("Baron of Fuzzknob … VisCount Whingadoodle", a subcontinent-scale feature); procedural regions never the same per run; a house page parallel to the Emperors list, "like (noninfringingly)" the Dune Encyclopedia's House Atreides article.

## In it

- **`live/src/landnames.js`** (pure, seeded by run).
  - **Five scales:** county (a section), vale (a 2×2 block), land (the plane's great feature), marches (two planes), dominion (the Nine).
  - **Names:** syllables per arcanum, and stable within a run.
  - **Title scales:** `scaleForWeight` maps peer weight to scale: 0–1 county, 2–4 vale, 5–10 land, 11–14 marches, 15+ dominion. `titleSeats` puts the principal at the title's scale, then the smaller scales of the same seat, then other planes' lands.
- **`address.seatsOfAscent`** reads `ascent.landSeats` when the game has set it, so the roll reads "Viscount of the X Vale, Baron of Y …".
- **`game.refreshHouse()`**, run each `tickStores` and when the house page opens, keeps:
  - `landSeats`;
  - the house's name, "the House of <first county>", which replaces only the placeholder names;
  - `houseFounded`;
  - `titleRegister`, the holders of each main title in order, for lesser regnal numbers (`regnalOf`: a numeral from the second holder on);
  - `houseLog`, dated by the calendar: a line on each change of title or land.
- **`riderGiven()`:** the forged `cavalierGiven`, else the save's name.
- **THE HOUSE page** (`drawHousePage`): pause, E, then TAB. It shows the style, origins, heads and titles, the lands at every scale, and the record. It follows the shape of an encyclopedia article on a great house; every line is this run's own.

## Not in it

- No text from the Dune Encyclopedia or any fan site: the page takes the article's shape, never its words.
- Rival houses' lesser titles are not yet named from the land, and their heads carry no lesser regnal numbers (only `houseHead.gen` exists).
- 11.28's county strings ("County of Bloomfield", from the biome) are unchanged on the demesne and estate plates. The titles use the procedural county names; reconciling the two is owed.
