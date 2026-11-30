# CLAUDE BREADCRUMB — v11.44: The House Endures

**Date:** 2026-10-20 · **Agent:** Claude (session `0ee82084`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_43.md`

## Douglas's asks (session `de29e308`, 18:55–19:01)

Heirs as in Shogun: Total War; the eldest heir takes over when the rider dies; heirs are "immediate retainers that are like 16 years old", full cavaliers on new mounts with full gear; seasons scoped "so it doesnt take forever to get heirs"; marriages back-filled (envoys, ranking lords or ladies with holdings, princes or princesses "that neither Ride nor Rule"); "marriage never instantly makes you emperor".

## In it (`live/src/heirs.js`, `_out/graft_heirs_v1144.py`)

- **The clock.**
  - The v4.90 marriage counts its own seasons, one per `tickStores` (each plane arrival and each 48-turn tick), with issue at 4.
  - An heir rides in at the first issue, then one a year after (`HEIR_EVERY` 4), up to 5.
  - They arrive at sixteen, fostered at the spouse's hall until then, so the calendar's date never lies about the years.
- **The heir.**
  - Named, blooded 8 (ready for a horse), promoted, `hpMax`/`maxhp` both set (the v5.47 lesson).
  - Mounted on a tier-0/1 horse through `elevation.mountRetainer`.
  - Joins the party if there's room, else the muster.
- **The spouse** (`spouseOf`): a ranking lord or lady with holdings when the house's power is 14 or more, else a prince or princess who neither rides nor rules. Named in the log and on the house page.
- **Succession** (`heirTakesUp`, at the top of `die()` after the debug guard).
  - The eldest living heir becomes the rider: name (`cavalierGiven`), sex, their horse, full health.
  - `ascent.generation`+1; the title register gains the heir, numbered II, III….
  - A dated house-log line, and the run goes on. With no living heir, death is unchanged.
- **The house page:** THE FAMILY (spouse, heirs, ages, horses, fosterage) and THE ROADS TO A MARRIAGE.
- **Never to the throne:** the existing `marriage.CEILING` (the Assize), and `MAX_LIFT` 2, stand.

## Owed (Douglas's words not yet built)

- Heirs' own marriages and children: "they would themselves get married and have kids within 10 years".
- The comrade road: "working relationships that blossom into marriages".
- Rival houses' heirs beyond `houseHead.gen`.
