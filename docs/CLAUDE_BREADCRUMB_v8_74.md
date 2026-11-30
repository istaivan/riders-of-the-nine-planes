# CLAUDE BREADCRUMB — v8.74 (2026-10-13)

After `_v8_73.md` / `_v8_72.md`. The town is now a Civilization city.

## 0. What Douglas asked

> "roll all the learnings from the struggle … into the playbooks and then
> promptly continue … remaining Great Game hookups and if thats judged to be
> done, the remaining roadmap deferrals"

> (mid-turn) "we have not yet allowed civ 4 things but from 4/5/6/7 roll into
> artisans and administrators and governors whether-or-not-theyre a Great
> Person in the sense of civ 4 onward"

## 1. The playbooks

AGENTIC_SESSION_HYGIENE ("the economy that paid ¤1, and eleven rules it
taught" — 14 rules), POLYASSET (the budget sweep, the vault, the bridge's
copies), POLYGLOT_ITCH (a Zig twin added to a shipped module, safely) — root
and in-game copy of each. v8.72's ELECTRON_DESKTOP note stands.

## 2. The artisans have a season (`artisans.js`)

specialty.js (v8.30) rolled artificers onto places and they only ever ISSUED
gear on arrival; a held town never rolled one. Now every town you hold rolls
ITS artificer once from its own ground (march terrain → lithology; a deep
town is cut into its plane's rock). Each season the workshop makes pieces
(1 workshop · 2 journeymen/masters · 3 a legend) worth `specialty.worthOf`,
sells them and sends its share. A rival's board town rolls from its region's
census (`sinews.regionArtificer`) — one rule both sides.

## 3. The city (`townworks` FOCUS, `cityhall.js`)

- **Focus** (Civ's city governor): balanced · food first · trade first ·
  industry first — the order a town's souls take its tiles.
- **Specialists** (Civ IV/VII): up to half a town's souls off the land as
  ARTISANS (every two add a workshop piece; without a workshop ¤2 of small
  goods each) or ADMINISTRATORS (+5 points of the share sent each, to +20; a
  roll of parchment each).
- **Great persons** (Civ IV onward): a point a season per specialist (+2 for an
  established governor's admin); at 24 (×1.5 each after) a GREAT ARTISAN (the
  workshop rises a grade, or masters are founded) or a GREAT ADMINISTRATOR (+10
  points of share, for good).
- **Governors** (Civ VI): an officer (squads.isOfficer) or a follower of
  serjeant's rung, posted (`governs` = the town's key; `c.governor` on the
  row, restored from the rows on load). Establishes in 2 seasons, then +10
  points of share and 2 admin points a season. Dead or gone → no governor.
  Hunger at the muster takes the last man PRESENT — never a governor or a
  detached officer (it used to take whoever stood last on the list).
- **Share cap** 85%: a town keeps something whoever governs it.
- **One function**: `country.townYield(c)` prices all of it, and EVERY reader
  now passes the town's own row (exchequer, storesplate, seasonbreakdown,
  houseplate — which had priced towns without their ground — dominionplate,
  game). A rival's town is an empty hall and pays exactly as before.

## 4. The city screen

DOMINION → TOWNS is the Civ city list (FOCUS · SENDS · CRAFT · HALL). Enter
opens the CITY: the fat cross drawn from the town's own map (gold = worked
this season, dim = another town's), the sites, its works, what it sends, the
share and why, the workshop, specialists, governor, great-person progress,
and what EACH focus would send. Keys F · A/Z · M/N · G · Esc, each a pill.
The bar's hover (v8.73) names the workshop and the hall in each town's line.

## 5. The houses are the cities of the country they hold

`boardHoldsCountry`: riding into a section (open country or the Reach) that a
rival holds on the board (`greatGame.claimed`), every house town not yours
flies that house's arms — the treat reaches that lord, the realms paint in
its colours, a country that changes hands shows it. Saved (`heldBy`).

## 6. polyitch

`zig/works.zig` learned the focus (comptime orders from tile names, each
checked to name every tile once — needed `@setEvalBranchQuota`) and accepts
zero souls working (all specialists). 149 → 150 exports. **works_parity found
a real disagreement** (647 cases: JS worked no tiles at zero working souls,
Zig clamped to one) before it shipped — fixed in Zig (JS is the authority);
4,000 surveys / 12,072 works agree over every focus and specialist count.

## 7. Proof

economy_harness §10 (and §1–9): artificers rolled; a workshop's season; the
city screen through real keys; specialists change the price; the screen draws
with pills; a governor posts, establishes, raises the share, and is lost when
he dies; a Great Artisan raises a workshop; a board holder's arms; and the
purse still moves EXACTLY what the bar projects with all of it in play.
`tools/battery.sh` keeps every suite's whole log (`_out/battery-874/`).

## 8. Next

Deep-town goods as carried trade; per-section cave seeds for maze sections;
the budget tool counting FULL; townground PROFESSIONS (a town's slant) as
specialist kinds beyond artisan/administrator (bards → parchment/renown,
magi → essence); a great person who JOINS the company (Civ's great general).

## 9. Later in the sitting (the WONDER brief)

- **docs/CLAUDE-TO-META-WONDER.md** (also at `D:\DPS Phaser Projects\` and in
  Aura's grafts) — the first-run brief for Meta Muse Code / Muse Wonder
  (released 2026-10-12, researched the next day): setup on this machine, the
  privacy choice that is Douglas's, what Wonder is measured best at and the
  work to give it, the house rules, the exact ship recipe, the campaign of ALL
  remaining deferrals (verified against the code), and the request that it
  build and keep `META-MUSE-WONDER-PLAYBOOK.md`. **`MUSE.md`** at the game
  root points Muse Code there (Muse reads it as project instructions; FULL
  carries it).
- **polyasset ornaments for the city hall**: five stings QUOTED from the canon
  score (`polyasset ornament`, seed 874) — great-person (bgm05 flourish),
  governor-posted (bgm02 toll), governor-established (bgm07 swell), workshop
  (bgm03 pulse), factor-sale (bgm08 sting); each `.doa` a quarter of its `.wav`
  twin; mapped in `rider_ornaments.js`, listed in `polyasset_rider.json`, fired
  with `audio.fx(...)` at the moments themselves.
- **`tools/plate_shots.mjs`** + `desktop/main.js` §SHOTS (`RNP_SHOTS=<dir>`):
  the game photographs all 10 plates × tabs, the city screen, the bar's
  hovers and the March — 44 PNGs — so a multimodal agent can SEE the plates.
  **The first shots found three faults no harness counts**: every ledger
  plate's footer was overdrawn by the frame's generic line (garbled text
  under the EXCHEQUER since v8.40); the city map's caption ran under its
  ledger; the bar's hover read "sends 0; sends 55% (hall)". All fixed and
  re-shot.
- **The battery (whole logs kept) caught three more**: the city screen had no
  close-X (interface_audit); the v8.72 pocket fix cost the fringe's
  graduality in some worlds (country_harness) — a stranded opening is now
  JOINED to the cave by the shortest carve instead of walled up (6 worlds
  57–66% open toward the country, 60 worlds pocket-free); screens fixture 79
  asserted the old Enter → EXCHEQUER (now Enter opens the CITY — updated).
- **Hunger at the muster** takes the last man PRESENT — never a governor or a
  detached officer (found by the harness: the governor deserted for want of
  grain).
