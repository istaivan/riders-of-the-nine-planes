# CLAUDE BREADCRUMB — v11.46: The Line Goes On

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_45.md`

## Douglas's asks (this session)

- "ok try again … make it 11.46": the owed list from 11.44/11.45.
- **The family clock** (he chose it from three options): a family year is four board seasons; ages and dates on the family follow it; the HUD keeps the world's calendar.
- The family tree must **scroll sideways** so it never crowds, "the first Rome Total War had the right of how this would work". The same goes for the **houses' tree** of the whole Great Game (LINEAGE, 1), which "promises to be a super crowded situation".
- **Personal heraldic arms of each child** in the tree, after the Capetian fold-out in the 1970s *Heraldry* coffee-table book. I believe that's Neubecker 1976; I didn't confirm the fold-out itself.
- People who belong in two places (the Silmarillion's interrelations): research how it's solved, and make the solver "super super strong so we were avoiding problems".
- **Birth, death and marriage dates**, the marriage date "in the middle of the union-equals", in a made-up year per session so founders born before the start are never negative.

## In it

`live/src/family.js` (pure) and `_out/graft_family_v1146.py` + `_fixes`, `_hunger`, `_view`, `_housearms`, `_widen`:

- **Heirs wed** at an age fixed by their own hash, 18–25 (within ten family years of riding in at 16). The spouse comes from a real house (`heirs.spouseOf`, the rider's rule).
- **Children** are born at issue (`marriage.ISSUE_AT`), then one a family year (max 3). They're kept in `game.houseChildren`, grow on the family clock, and at 16 ride with the house as heirs, mounted and kitted, with `parentId` recorded.
- **Succession carries the marriage**: `FAMILY.carriedMatch` turns the heir's own marriage into the rider's. `heirsBorn` is set to what the clock already owes, so no flood of sixteen-year-olds arrives. The fallen head is dated (born, died).
- **The comrade road**: an unmarried rider and a companion of the other sex with 10+ planes served. Wed by W on THE HOUSE page; the companion's death widows the marriage. No house, no dowry.
- **The house's reckoning**: one integer per date, `hs` = epoch year × 4 + seasons since (`family.hsOf`, `hsText` → "Thaw 431"). The rider is born a seeded 18–24 years before the epoch. Board houses on the board at the start are founded a seeded 20–119 years before it. A cadet raised in the run is stamped when founded (`lord.foundedHS`, saved via `journey.js`).
- **Personal arms** (`game.personalArms`): the head bears the house arms plain; each child bears its parent's coat differenced (`heraldry.cadetArms`); a grandchild differences again; an heir who succeeds drops the difference; women's arms are on a lozenge; each union shows the couple's arms impaled.
- **THE FAMILY TREE** (LINEAGE, key 5): cards with arms, dates, mount or role; spouses side by side with the union's double line, the marriage date in its middle, the impaled arms beneath; children hang from the union.
- **THE TREE** (key 1): every house beneath its parent house. Each house's line of descent is packed as a block into as many bands as the plate holds, and cards widen when the tree fits.
- Both trees open centred on you; ← → / A D / the wheel pan them; Home returns.

## The layout ("super strong"), and what it rests on

- `family.tidyLayout`: a tidy tree in the Reingold–Tilford line (1981; Walker's n-ary form; Buchheim, Jünger & Leipert 2002 fixed its running time). It packs by **contours per absolute row**, so a kinsman on his sponsor's own row is handled.
- **One home, references elsewhere.** A person or house is drawn in full once, beneath its own parents. Every other appearance, such as a cross-branch marriage or a cousin spouse, is a dashed **reference card** beside the partner. The drawing is then a forest, and a tidy forest has **no crossings by construction**. This avoids the NP-hard crossing problem of general layered (Sugiyama) drawings instead of attacking it (Garey & Johnson 1983; even two layers is NP-hard). Family nodes for couples follow yFiles' FamilyTreeLayout. Dual trees (McGuffin & Balakrishnan 2005) and GeneaQuilts (2010) were considered and rejected for a parchment plate: built for thousands of people, and hard to read at a glance.
- **Proof** (`family.selfCheck`, run by `selfcheck.mjs`): 2,000 seeded random forests (up to 60 cards, spans 1–3, some on a parent's own row). Zero overlaps, zero crossings. Compactness measured at 69% of the old block layout's total width, never more than a quarter slot wider on one forest; the assert is half a slot and 80%. Shelves: 40 founders plus cadets in ≤5 bands with no clash.

## Measured and fixed on the way (`tools/family_harness.mjs`, 8 checks)

- **The garrison took the house's children.** The seasonal territorial review leaves "the last to join" to hold a parcel, and the newest were always the heirs who had just come of age. This also exposed the rider's own heirs (11.44). Heirs are now out of both the follower and detached-officer draws.
- **Hunger took them too.** A grain shortfall takes the last man at the muster. Probe: a grandchild "is not at the muster this morning". Heirs are now spared, like governors and detached officers.
- **A house with heirs but no arms** drew blank shields. Such a house is now granted arms at the family's season, from a seeded draw (never the run's RNG).
- Looked at, and fixed in turn (`_out/shots-v1146-family` → `-family-d`):
  - the trees opened on empty space;
  - 35 founders made one 35-card row (six screens of panning);
  - house cards had no arms (the bust above the box had no room);
  - the cards stayed narrow when there was room.

## Owed

- A direct ride against a Bloodwrit house's border (from 11.45).
- **Rival houses' personal heirs** as people (still only `houseHead`).
- The houses' tree cuts long names (the full names are on the HOUSES tab). A proportional serif font would fit more.
- A second parent in another band (adoption beside descent) draws no line; the BONDS tab lists it.
- The comrade road needs the rider to hold land, because `tickStores` returns early without holdings or clients.
- Stations cover dress and arms only as text (from 11.45).

## V1146_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 04:42 by `tools/ship.sh 11.46` (resumed once: electron-builder's first dist hit `getaddrinfo EAI_AGAIN github.com`, a network failure; the retry built clean). Battery `_out/battery-v1146` 122 ok / 0 not; probe `11.46.0`; receipt `_out/release-v11_46.sha256`. Nothing uploaded; the root stayed ASCII.
