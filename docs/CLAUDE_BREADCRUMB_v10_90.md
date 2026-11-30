# BREADCRUMB — v10.90 (2026-10-17, Claude) — autofire, devices that fly by their kind, and magic on the great field

## AUTO (Douglas: "a toggle for autofire ... a slider similar to the music/sfx volume sliders ... understated ... harmonious"; "reasonably fire the wand/rod/stave and pick a sensible target")

- **The control:** the bottom bar carries `AUTO ☐ ═══` before MUS and SFX, in the bar's own small monospace and gold accent (`live/index.html`). `live/main.js` wires it and remembers it with the volumes (persist.js options).
- **The rule:** `live/src/autofire.js` is pure and self-checked.
  - Offence only: a bolt, a nova, the annihilation. Never a mend, a blink, a polymorph or a teleport.
  - A bolt fires only down one of the eight lines, over open floor, at a foe within range. It prefers the foe it should kill, then the one that hits hardest, then the nearest; a piercing bolt counts every foe in the line.
  - A burst fires only when it catches two or more foes (one at eagerness 70+).
  - Never at a benign or dead thing.
- **The slider is eagerness:** at most one shot every 5 turns (cautious) down to every turn (eager). A wand or staff keeps 2, 1 or 0 charges back; a rod has only its cooling.
- **The shot:** `endPlayerTurn` fires it through `fireDevice`, the keypress's own door, with the same damage, flight and charge spent. The log reads "AUTO · <device> at <foe>".

## Devices fly by their kind (Douglas: "the player and retinue actually have their rod/stave/wand firing animations at their targets ... with the appropriate Types")

- **Already there, and kept:** device bolts flew as `beam` flights from the caster's tile, the rider's and a retainer's alike (`deviceBolt` origin, v9.20), and staves' novas drew rings.
- **A rod's bolt** is now a heavier lance.
- **Each arcana has its own trail:** ember sheds sparks, rime frost, umbra a black core in a violet glow, aether a doubled crackle, verdure leaves.
- **Touch effects** that had no flight at all (hurrying or mending a foe, copying one, shoving one away) now send an arcing mote to the one they touch.

## Magic on the great field (Douglas: "make sure they do it in total war battles too ... inspirations noninfringingly from like warhammer total war's magic on the battlefield or similar games")

- **The genre's grammar, in this world's own five arcana:** a caster in the line, a reserve of power that refills (12 max, 1.4 a second), and a few spell shapes.
  - **Aether:** a lance of light down a line.
  - **Ember:** a fire burst at a point.
  - **Rime:** a ring of frost that slows the march.
  - **Verdure:** a snare of thorns that slows the march.
  - **Umbra:** a drifting curtain of shadow.
- No name, look or word is taken from another game.
- **Who casts:** a magus's wing (brainy, a device, or a magus's trade) and a lord's own retinue. Each spell flies from the caster, is drawn on the ground in its shape where it lands, and the men fall on landing, at the great magnitude only, like the arrows.

## Measured

`tools/autofire_harness.mjs`, 7 of 7:
- off fires nothing;
- on fires the wand east at the brigand (30 → 20), as an ember beam from the rider;
- cautious waits its turns and keeps two charges;
- a rod fires a heavy rime lance;
- a shove sends an umbra mote;
- a retainer's wand flies from where he stands;
- 2 casting wings cast 23 spells in 45 seconds of a host battle, and the field draws them.

In Electron (`_out/shots-v1090-auto`): the AUTO control in the bar, toggled through its real DOM events, reached the game (eagerness 90). The autofired wand's ember beam is in the shot, and a host battle cast 21 spells.

## Tooling

`tools/graftkit.py` now skips the import check for `live/main.js` only. It is the browser entry: it builds the page on load and can never import under node. A graft to it is proved in Electron.

## Next

- A wing's own arcana does not yet ride its figure (`cutaway.wingFigure` does not copy it), so every caster on a field works the field's arcana. Carrying it is the first refinement.
- A caster's cast is not yet named on its card or in the log.
