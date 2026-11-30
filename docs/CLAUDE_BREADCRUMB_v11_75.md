# CLAUDE BREADCRUMB — v11.75: The Lie of the Whole Plane

**Date:** 2026-10-22 · **Agent:** Claude (Fable 5.1), session e527dae5 · **Previous:** 11.74 (shipped, battery 153 / 0) · **Decisions:** `docs/DOUGLAS_DECISIONS_2026-10-22.md`

## What Douglas asked, on the 11.74 ship

In his words, in order: "really deepen the total war game and really get those open field total war battles with the various tiers of roving bands and red and orange armies going … open field battles in overland that Don't have a fortification as well as those that Do"; "somewhat more drastic hills and mountains in the total war battles. this implies some kind of invented geodetic terrain height map for the entire plane of each of the planes, which persists within-save-state and within session consistently … sneaky and … very compact and yet capable of great massive numbers of possible permutations … peculiar to each plane's exotic features"; "welcome to use actually 2 or 3 file overlays … so that the tripartite result has just stupendous non-repeating variety"; "the water features. rivers, creeks, streams, oceans, seas, lakes. and also of magma instead of water on certain planes. and other exotic fluids if need be"; "if there are poisonous fumes make those elaborate colored animations"; "noncombatant creature-made or man-made structures like just windmills and ordinary farm houses … use the internet … keeping our aesthetic … oriental … middle eastern or central asian … vaguely medieval"; "not once yet have i been beseeched by a town that was attacked by an enemy so that i could test out that rare edge case where the Unmaking was forcing me to teleport away"; the Writs ("stay with the name of Writ rather than scroll"): Phase Door, Teleport, Word of Recall by a factor of 4 in price and reach, Phase Plane 4x the third; then Teleport to Friendly and to Enemy, "comparatively only about 1/16 as expensive as the least of all the other", unpredictable as to plane, Friendly "puts you in that total war battle where youre defending a siege from inside the town walls" when you were already in trouble.

## What 11.75 does

Four new modules and five grafts (`_out/graft_v1175.py`, `_v1175b` the Writs, `_v1175c` the game.js half of the first re-laid as one job, `_v1175d` and `_v1175e` what the harness found).

**THE GEODESY** (`live/src/geodesy.js`). A plane's relief is three sheets: A the broad swell (14–23 leagues), B the ridge (5–9 leagues) that the plane's operator bends, C the detail (under 3). Each sheet is a 32-bit seed and a knob byte (heading, wavelength, weight): thirty hex characters a plane, 2^120 reliefs, drawn afresh each run from the run seed and the plane's id. Operators by arcana: verdure downs; ember ridged (slag blades); rime terraced (the floe); umbra sunk (pits and voids); aether a lattice. Planes with a feature of their own override: the Cogs ring, the Chainworks run in chains, the Between is islands over nothing, the Salt planes drown higher at every step, the Undermost sinks at x3.0. The composite is calibrated per plane (a lattice of 576 raw readings, deterministic) so every plane's terrain shares land near the old blob field's (measured in `_out/claude-v1175/probe_geo.mjs`: peaks ~10%, hills ~18%) while the drowned and cold planes stay wetter by design.
- The March is laid on it: `overworld.generateMarch(rng, depth, chronicle, flavor, geo)` takes its elevation field from `GEODESY.fieldFor`, and the hydrography (one lake, two to four rivers, fords) runs down the real slopes. The March keeps `geo` (planeId, arcana, packed, window) and journey's MARCH_KEEP saves it.
- The field reads it continuously: `battleground.geodesyGround` wraps the tile sampler, the height at every pace off the sheets, the tiles keeping their flags, a water tile the plane's fluid lying low. `reliefScale` (1.4 to 3.0) multiplies into the field's own relief in `makeField`. The locale wrapper carries it through (`battleGroundNow`).
- **THE FLUIDS**: `GEODESY.FLUIDS` (water, magma, brine, inkwater, quicksilver, arcana, slag-melt, black water), each four glyphs and a ring of inks the field cycles with its clock (`fluidCell`; `fluidInk` dims with distance, glowing fluids half as fast).
- **THE FUMES** (`live/src/fumes.js`): sources read once off the ground (over the fluid, out of the mire, from vents, in the low ground), plumes of seven cells rising, swaying and cycling through the plane's inks, poison marked; `fumesAt(bf, x, z)` is the reading a fight could ask, unread yet.
- **THE STEADINGS** (`live/src/steadings.js`): 43 kinds, each a few rows of code-page 437 on the ground's own height, with the ground it wants and the planes it belongs to; one to three a field in the quiet zones behind the lines and out on the wings; a line for the log. Ideas from the English agricultural record (tithe barns, post- and tower-mills, dovecotes, granaries on staddle-stones, sheepfolds, charcoal clamps, fish weirs, hermitages, wayside crosses, packhorse bridges, lime kilns, shielings) and the caravan world (ger camps, caravanserais, norias, qanat shafts, badgirs, pigeon towers, yakhchal ice-houses, ovoos, stupas, tea pavilions, stilt granaries, dyked terraces), and the exotic planes' own (glass-kilns, bone-kilns, lantern-shrines, lattice-looms, cog-shrines, chain-winches, salt pans). Sources read: Wikipedia's tithe barns in Europe; English Heritage on Saxtead Green post mill and agricultural heritage; the Northumberland, Moray and Pembrokeshire records of dovecotes that began as windmills.

**THE HOSTS AT THE WALLS.** A house's host at your walled town or fort fought with three fifths of its house (openSiege's `share`), not the host the March showed you; the host is now stamped on every wing (`hostMen`), including a house's `company` wings, which the 11.72 host field had skipped (V1175_HOST_EVERY_WING: a war-band of 120 had fielded 1,488). The general's plan (v11.09) brought the vassals' relief sliced from the whole house: it now comes in the host's proportion, never more than the host (`scaleHostRelief`). Outlaws of a host's size at your walled town or your fort lay a siege through a stand-in house (`outlawHouse`), before the river's check.

**THE RISING'S HOST AND THE BULLETINS** (owed since 11.70). A rising abroad against a house on this plane puts its host on the March (half the men its strength would raise as a house, `HOSTS.risingMen`), walking and met as the outlaws are; the field won cuts the rising by three tenths, under 2 it is over (`risingHostAftermath`). A rising raised or ravaging against your house, a council's verdict, and the rising's field all go to the March's banner, not only the log.

**F7** (V1175_PLEA_DEBUG). Every link of the plea chain stood (V1163, V1167) but needs a rival host aimed at a walled town of yours with the Unmaking's lip within a league: F7 on a March makes your nearest town yours and walled if none was, lays the lip a league west of it when you stand east of that, puts the first rival's host on its road, and the town begs. Y, the siege, the dark, the ring takes you off after its grace.

**THE WRITS OF PASSAGE** (`live/src/writs.js`, consumables of the form `writ`). Phase Door ¤48 reaches 3; Teleport ¤192, 12; Word of Recall ¤768, home within 48 (the nearest town of yours on the March, else the way in; on a plane the square you arrived on); Phase Plane ¤3,072, through (the March's descent, or the plane's portal uncleared). Teleport to Friendly and to Enemy ¤3 each (a sixteenth of the door): Friendly to a town of yours on any March in the book (so any plane), quiet if you are not in trouble (`riderInTrouble`: hurt, a host near, a plea, a rising); in trouble you arrive inside its walls as the sorest house's host comes on, and one time in four the Unmaking is a league from the gate and the dark will take you off. Enemy puts you outside an enemy town (the sore houses first) and draws your reserves from your garrisons as the rally that rides with you into the next field. Sold by the Reliquary and the Grey Market (`WRITS.SELLERS`, three days in five), the cheaper the commoner. Read with r (or U) from the pack.

## Proof

`tools/v1175_harness.mjs`, 8 sections, green:
1. the four modules' self-checks; 30 hex characters a plane, 2^120 reliefs.
2. a March of salt_drowned laid on its geodesy: peaks read 0.95 against plains 0.55; the field reads it at relief x1.8, its water the still.
3. the March book round-trips the record; the field reads the same heights after the save.
4. a host's field on it: through the locale, relief x3.06; frost-smoke rises in 4 inks; a wayside cross laid; the still pulses.
5. at the walls: a war-band of 120 lays its siege with 152 men (the 120 and its vassals' relief in proportion; three fifths of its house would be 3,240); outlaws' raid of 300 lays theirs with 300.
6. a rising against your house put a host of 2,111 on the March; beaten, it is weaker by 7; both reached the banner.
7. F7: the town begs, the lip beside it; Y rings you in, the dark presses (seen), the ring takes you off after 48 s.
8. the Writs: door 3, teleport 14, recall home, friendly quiet and in trouble (the siege inside the walls), enemy outside the walls with the reserves spoken of; the Reliquary laid one out 23 times in 40; phase plane went through.

Three older fixtures leaned on the old blob terrain and were re-laid (V1175_FIXTURE): economy §6 (forty armigers at ¤25), siege §3 (a fort kind may take no ladder), nests §5 (a city whose lord is not the rider). Also green: `v1172`, `v1173`, `v1170`, `v1169`, `siege`, `nests`, `economy` harnesses, `selfcheck` (176 modules), `scope_check`. Battery: `_out/battery-v1175`.

## A rule learned the hard way

**graftkit: ONE `g.file` job per file.** `Graft.run` stages every job from the file as it is on disk and writes the staged texts in order, so five jobs on game.js left only the last. `_out/graft_v1175c.py` is the first graft's game.js half re-laid as one job (built by `_out/claude-v1175/make_graft_c.py`). Also: the Claude Code Bash tool mangles a backslash inside a heredoc; write files with the Write tool and run them.

## For Douglas

- The overland map shows the geodesy only through its tiles (peaks, hills, water): it does not shade the relief. A contour or hill-shade on the March is the next step if you want to see the shape you ride over.
- The fumes are a picture; `fumesAt` is there for the fight to read (wear, morale) if you want poison to bite.
- The Writ of Phase Plane on a plane opens the portal uncleared; on the March it takes the descent. Both skip the stanchion's ward beat only as the portal always would.

## Next

Down the roadmap; the polyasset / polyitch brag runs; the polyitch merge (its delete on its own line).
