# WONDER BREADCRUMB — v9.38 (2026-10-13)

After `docs/WONDER_BREADCRUMB_v9_28.md`. Version step: 9.28 → 9.38
(+0.10 — towns and resources: a new pure module, a yield composition, a
battle input, map overlays, look text, supply lines, Ultima town forms).
Written before the ship steps; delivery is stamped in §5 once run.

## 1. Rare resources, sometimes seeded, each with its own icon

`live/src/towncraft.js` (new, pure). Twelve rares — star-metal, emberglass,
rime pearls, void opal, sky iron and their kin — each with its own glyph
and colour, veining named terrains on named planes (two seed everywhere,
the Reach included). Which rares a layout carries at all is a hash of its
seed (46% per rare, proved sometimes-present sometimes-absent over forty
layouts); which tile shows one is a second hash. Nothing is saved: the
same March shows the same veins on every visit. A rare worked in a town's
fat cross pays its store (or coin) at the town's sent share.

## 2. Improvements a town earns from what it produces

The progression Douglas asked for, with no build menu and no save state:
Granary → Levy fields, Forge → Siege works (needs a worked war-metal
rare), Stables → War stables, Aerie (needs a worked sky rare), Muster
hall. `assessTown` reads the town's own works (townworks' numbers, so
the Zig twin's parity holds) and its rares — surveyed for client towns,
derived from the town's key for unsurveyed ones, one function both sides.
Standing improvements field advanced troops: siege, flyers, horse, levy
and a muster-hall household now reach `armyOf` as `opts.advanced`, counted
per house from its towns by the same `townYield`. The city screen reads
RARE GROUND, IMPROVED, NEXT (with what it lacks, in production terms —
focus is the player's lever) and ADVANCED.

## 3. Look, hover, and the dotted lines home

`describeMarchTile` names the resource on a square — common showing or
rare vein — and the town it feeds, worked or beyond its ground; worked
sites say who they feed. One describe function serves (l)ook and mouse
hover, so they cannot drift. On the March, every worked site and rare
tile is joined to its town by a dotted line with a travelling packet,
GalCiv's asteroid-mine grammar; the geometry is towncraft's pure
`supplyLines`, the dash clock is the realm borders' own.

## 4. Ultima town rows

Seven descriptors over the existing street families (no new skeleton, so
the C kernel and town parity hold): Britain's castle-and-market twin
squares, Moonglow's wheel, Yew's checkerboard, Minoc's craft terraces,
Trinsic's port, and the Famicom ports' menu row and castle town, seated
in the size and water pools. Every form is walked by the town self-check.

## 5. Proof and delivery

Grafts `_out/graft_towns_v938.py` + `_out/graft_towns_lines_v938.py`
(exact-match, idempotent). Focused proof: selfcheck (towncraft's new
checks included), economy, look and screens harnesses all exit 0;
verify_js exit 1 is the pre-existing unused-import list only. Scene
photographs in `_out/shots-towns-v938/`: the city screen's craft lines
read cleanly (Forge standing, Granary next at grain 1/4, ADVANCED foot 2).
On the photographed March no worked site sat within reach of a town, so
no supply line is visible in the still — the line geometry is
self-check-proved (mine → fed town) and the painter runs in the screens
harness; judge the lines on a March where a mine stands by a town.

Run in house order. Battery `_out/battery-v938/SUMMARY`: **42 ok / 0 not**
(107 module self-checks). Polyasset budget, zips, portable EXE,
`check_portable`, asar verification, Steam depot and the muted unpacked
probe all exit 0. Receipt `_out/release-v9_38.sha256`: itch 240.0 MB /
467 files, FULL 265.6 MB / 947 files, ARCHIVE_FULL 1020.7 MB / 3400
files, depot 625.8 MB / 178 files, portable EXE 530.6 MB
(`c5cc3ad3…932a`). Nothing uploaded; Douglas uploads.

A separate "JavaScript error" box Douglas saw once was chased after this
ship: no error text exists in any battery, build or shot log; a fresh
packaged probe and F10 in every wired state run clean. The box's owner
appears to have been a still-running probe instance from this sitting
(renderer child absent at inspection, gone after dismissal). The desktop
shell currently keeps no uncaught-error log, so the stack was lost with
the dismissal — capturing main/renderer errors to a file in the saves
folder is the first fix of the next slice, ahead of F10's test grants.

## 6. Next

Agents and spies of the Total War and Civ/CtP/ToT classes, met in town
Inns (the inn service and tavern offer already stand); wonders built from
material caravans — and the wonders themselves procedural, generated to
fit each run's plot as its world history unfolds (named from chronicle
deeds, houses, places and rares, effects tied to the deed), never a
fixed list of real-world or Sid Meier wonders, and every wonder's
headline effect faction-wide or broader (a plane, the Reach, its magic,
mounts, sinews, relief, gates or the Seal as the deed dictates), never
merely a local bonus. A rising project is a public world event:
frightened rivals answer it with agents (spying, sabotage, relic theft,
caravan interception), coalitions and armies, and the player's agents
defend, escort, counter-spy and race rival projects in kind — rich captures, powerful
armed responses, the player's own caravans attacked by the same
function; then WP4's rivals roster in
the save, WP3's walk-in hall door, WP7's `mu_*` (lithology itself probed
BUILT in Zig this sitting), WP8's sky data, and the relief set.
