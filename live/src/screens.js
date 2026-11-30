// ============================================================================
// SPLASH / ATTRACT-MODE SCREEN SYSTEM + HIGH SCORES
//
// A cycling deck of full-screen splash pages, advanced with the "X" key, that
// loops back to the title. Includes a high-scores table, a demonstrative
// tutorial sequence, a full command reference, and a few story splashes — the
// kind of attract-mode deck an 80s arcade cabinet would run between plays.
//
// The Game owns the actual rendering (so it can use its canvas helpers); this
// module supplies the ORDERED DECK + the text content + high-score persistence.
// ============================================================================

// v11.28 — County Parcel Town Wiring, Regional Demesne Expansion & Coordinate Continuity: // V1128_SCREENS_MARKER
// Connected towns taken or annexed on open country and deep sections of every plane to their coordinate
// counties and lattice parcels (1..9). Holding demesnes expand dynamically (holding.folds++) as towns
// across distinct regions of a plane are brought under the rider's banner, properly growing parcels
// toward Stanchiar closure and eliminating 0-parcel detached town orphaning. +0.01.
//
// v11.27 — Feudal Counter-Strokes, Covert Errands & Emergent Rivalry: // V1127_SCREENS_MARKER
// Introduced dynamic, un-railed feudal friction and counter-strokes (Civ 1-3 & Total War spirit):
// ambitious, envious, and predatory rival lords actively dispatch covert agents (knives, saboteurs,
// watchers) against prominent growing companies; treacherous lords with low favour can break faith
// and dissolve sworn pacts; expansionist and raider lords experience emergent border friction on new
// frontier claims and settlements, providing living geopolitical down-pressure without artificial rails. +0.01.
//
// v11.26 — Retainer Commander Continuity & Ordinary Soldier Accrual Safeguard: // V1126_SCREENS_MARKER
// Preserved ordinary soldier squad assignments across planar transitions, Reach/March crossings,
// and roguelike boundary crossings. Company party retainers are recognized as commanding officers,
// preventing squad wiped-to-null detachments, ensuring proper Total War headcount continuity,
// and eliminating phantom oversized headless levy detachments. +0.01.
//
// v11.25 — Non-Lethal Portal Transit Protection, Imperial Proclamation & 66-Polyasset Brag Mechanics Suite:
// Safeguarded planar transit against abrupt high score routing with interregnum defeat pageants,
// non-lethal border crossings, safe depth handling, and complete substantive wiring for all 66
// Cartulary, Cadastre, and Practicum polyasset splash brag mechanics. +0.01.
//
// v11.24 — Ancient Planar Inscriptions, FBK Codex & Choral Drone:
// Ancient megalith and stele rune matrices encoded in binary FlipBooks (.fbk),
// pulsing multi-frame planar illuminations resonance-tuned to each plane's arcana,
// Library inscription chambers, and 3 synthesized SFX events (choral-drone, monolith-hum, glyph-resonate). +0.01.
//
// v11.23 — Heraldic Mantling, Accoutrements & Retainer Livery (PAX/QOI):
// Retainers invest in house livery and accoutrements (mantle, signet, pennon,
// baldric, gorget), procedural QOI heraldic badge generation and PAX packaging,
// prestige scaling, and 3 synthesized SFX events (tack-clink, parchment-unroll, seal-stamp). +0.01.
//
// v11.22 — Planar Atmospheric Weather & Retro Screen Palettes (SLD/SCR):
// Dynamic planar weather particles (blizzards, ashfall, gloam motes, rain squalls),
// retro screen palette extraction (.scr / .sld), atmospheric terrain friction,
// and 3 synthesized SFX events (gale-howl, frost-crackle, thunder-roll). +0.01.
//
// v11.21 — Polyasset DXF Fortifications & Castle Sconces:
// Procedural vector bastions, ravelins and palisades rendered on holdings,
// brazier sconces flaring in CP437, holdingDefense rating (+15% to +85%),
// and 3 synthesized SFX events (palisade-creak, sconce-flare, drawbridge-drop). +0.01.
//
// v11.20 — War Regalia, Livery Standards & Tactical Morale Aura:
// Commander crests and flank livery standards on the Great Field,
// +10% combat resolve banner aura steadying nearby squads against routs,
// dual brass fanfare horn-call, banner-flutter, and triumphal victory-cheer. +0.01.
//
// v11.19 — polyasset/polyitch sweep & audio-visual depth: Direct Audio (.doa)
// and Grain Ledger (.gld) decoders load-bearing across audio pipeline,
// Geothermal Overlay (.geo) in terrain and volcanic planes (depth 1-2),
// and 4 synthesized SFX events (geothermal-vent, planar-rumble, clash-volley, banner-wave). +0.01.
//
// v3.26 — left-click on a spell button is the key painted on it.
// The mouse does not get its own cast path. +0.01.
//
// v3.25 — CRITICAL. The 60% writ-bar ("the first plane is surveyed")
// was rot.js Cellular.connect walking every leftover pocket with
// Object.keys on 128×88. joinPockets is one flood. Survey and
// settle yield. World History opens on 12th-c natal coats; the
// tree adds the quarters. +0.01.
//
// v3.24 — the armigerous splash is a roll of arms. Long blazons
// break on commas and semicolons, hang the rest, and no longer
// write through the house below. +0.01.
//
// v3.23 — the stall speaks. Rider Trace Language (.rtl): wall time
// of the frame (dt was clamped and hid the freeze), blit counts,
// a dump localStorage rider.rtl. Harness replays v2.88 and v3.14
// until they FAIL. +0.03.
//
// v3.20 — CRITICAL. Shuffle-select must not freeze. The lamp lock no
// longer runs the whole new run on one frame. The ledger does not wipe
// decoded portraits. At most two ledger blits a frame. A writ-bar
// shows the chapter filing while the first plane is surveyed. +0.03.
//
// v3.17 — the heater is a filing. Charges and the reasons they are
// borne (the Stair takes sons; the Bureau will not file an empty name)
// now move the board, the hall, the writ, and the Chronicle. +0.03.
//
// v3.14 — the manuals, not the memory. Fox-Davies XXXI/XXXIII, Parker
// chapé/chaussé and Nicolas on brisures, Davis on papelonné and the
// Champagne cotices, goutté, naissant, a canton of difference, the
// label flush with the chief and sometimes charged, the impaled
// bordure stopping at the pale. +0.03.
//
// v3.11 — the rolls, not the Victorian tidy-up. English and French
// practice of the late 1100s–1485: semé cut by the edge, dimidiation
// that bisects the beast, a fess between six cross-crosslets, cotises,
// bars gemel, labels over all, counterchanging, barry of six or ten.
// +0.03.
//
// v3.08 — the roll of arms grows, and the history forces the quarters.
// Adoption quarters or lays an inescutcheon. Heirs may take a third
// coat. The charge-book is threefold, biased to tack and the lists.
// +0.03.
//
// v3.05 — the blazon reads the shield. Charges are a closed device
// book: a lion is painted as a lion, a fleur as a fleur. No hash
// onto a chessman. Marshalling was already honest. +0.03.
//
// v3.02 — the long stair is plot. The First Rider walked a dive that
// is not a plane. First contact is a beat. Halls can ask you to file
// the joke. The attract page is absent until you have met it. +0.04.
//
// v2.98 — the long stair. Strange kit of every ordinance the slate
// already stamps, and the beasts of the dive, recast to this plot:
// sitting summons, late-stamp hounds, phials that unmake, writs that
// call. Fifth vein. The glass does not name the stair. +0.04.
//
// v2.94 — CRITICAL. The title draw froze the page. The Sprite Ledger
// rebuilt every menagerie card, every frame, and F12 could not open.
// Decode once. Keep the canvas. +0.03.
//
// v2.91 — the second bestiary. Weird monsters recast to this plot:
// walking tithes, sack-thieves, backwards brigands, wandering tables.
// Rare on the roads. Glyphs only. +0.03.
//
// v2.88 — the kitchen ordinance. A second drawer of joke arms and
// armour, recast to this plot: slicers, glass charges, hoes, dancing
// boots, stapled brigandine. Four veins. The glass does not name
// where the jokes came from. +0.03.
//
// v2.85 — Ringil can still sit on fifty feet. One in four thousand
// a named unique is in the grass; one in four thousand a march is
// already yours. The halls usually hate both. Baron and platoon
// rates unchanged. +0.01.
//
// v2.80 — the door is open a crack. One in forty a platoon is at
// the gate. One in a thousand a writ is already filed. +0.01.
//
// v2.79 — leave the title any way (X, a dot, J) and the menagerie
// shuffles. The Courser is in the pool, not nailed to the top. +0.01.
//
// v2.78 — a town, a parcel, a House Major, the Seat: letters patent.
// To all and singular to whom these presents shall come, welcome! +0.01.
//
// v2.77 — the hall opens with both of you reciting the full roll.
// They first. Then you. The hall lets that stand. +0.01.
//
// v2.76 — forms of address: main title, five lesser, then cognomens
// from feats, favours, kept dates, and how they ride. +0.01.
//
// v2.75 — Register columns get their own multi-stroke. ]]S then TALLY.
// Achievements stay ]]A / FORGET. The two are not the same ledger. +0.01.
//
// v2.74 — two separate multi-strokes, hard to type by accident.
// ]]W then Y folds the World. ]]A then FORGET the masteries. +0.01.
//
// v2.73 — regard is garnish until the riding is a platoon with
// leaders. Then towns come over. That is the lowest lord. +0.01.
//
// v2.72 — nine halls, nine landings. Listed and heavy are two
// different offers. The gold can buy the gate, buy a thought, or
// draw steel. +0.01.
//
// v2.71 — a heavy purse usually buys the gate. A tiny number are
// insulted by any gold and come for you. +0.01.
//
// v2.70 — turn one is coin and kit. A tiny chance the Game saw you.
// A glimpse, not a lecture. +0.01.
//
// v2.69 — no-significance means D&D: charge, coin, kit, done.
// Politics stays off those packs. +0.01.
//
// v2.68 — early charges are mostly no writ. Even an almost-Emperor
// still has a few percent that nobody files. +0.01.
//
// v2.67 — they do not only notice. A warm road sends a purse and men.
// A cold one sends riders, or takes a parcel. +0.01.
//
// v2.66 — folk notice feats, finished errands, and kept or broken
// promises. Rivals sour. Halls move. +0.01.
//
// v2.65 — ascent distillates: Odin reachability, Rust wages on the
// tithe, C#/Go clientela band. The Surveyor still files in JS. +0.01.
//
// v2.64 — the peerage has many mouths: thane, jarl, emir, khan,
// daimyo, knyaz, and invented filings (writ-thane, rim-warden,
// unmaking-duke, ninefold, archon). +0.01.
//
// v2.63 — see the politics from the first ride; do nothing but
// combat and loot until you have a following, then a captain. +0.01.
//
// v2.62 — the ascent stays quiet while you are only a cavalier.
// Buyouts, Favour, and "your writ" wait until you have sat ground. +0.01.
//
// v2.61 — once the purse is heavy, b buys a town and p buys a plane
// sitting. House Major can be paid for. +0.01.
//
// v2.60 — while a town only thinks of coming over they send a lesser
// purse (essence, coin, a small piece). While they think of leaving,
// the larder closes. +0.01.
//
// v2.59 — towns lean, then join or leave. Folk do the same.
// The March writs repaint when they do. +0.03.
//
// v2.56 — towns remember the road, folk remember the fight, a hall
// takes back what was owed. Inverse of each courtesy. +0.03.
//
// v2.53 — splash horse coronet is THIS journey's Great Game rank,
// parked just above the poll. No holdings, no coronet. +0.01.
//
// v2.52 — the peerage: baron to emperor, one ladder for cavalier,
// rivals and vassals. Coronet on the splash horse if the journey sat.
// +0.03 = 0.01 × 3.
//
// v2.49 — political map on the March: house towns, heraldry at the
// gate, moving dotted borders in the coat's tincture, Y to treat.
// +0.03 = 0.01 × 3.
//
// v1.86 — peristaltic polyglot sweep. Twins for pomp / gaze / enthuse /
// plane-shoes; Go speaks fog, farrier, feed, mastery, fasten, kiln;
// catalog Eighteen / Nine / 96. +0.03 = 0.01 × 3.
//
// v1.83 — click ● on the in-saddle ? plates (and their tabs) too. +0.01.
//
// v1.82 — click a splash ● to jump to that page. +0.01.
//
// v1.81 — quality feed looks imposing: bigger mount, gold wake, richer casts
// when topped off (career). +0.01.
//
// v1.80 — Nine Points of the Saddle: five plates, cloth, shoeing, stirrups,
// seat. Farrier at a Seat. Plane-shod. Plot: Eighteen and Nine. +0.01.
//
// v1.79 — Mount Mastery is one feat per saddle (96), earned in the ride,
// persisted, fogged until the Guild has shown you the mount. +0.01.
//
// v1.78 — Eight Points of the Saddle on the same Kit page as the rider.
// No second key. =-=-= divider. Barding stays on the mount. +0.01.
//
// v1.77 — appetite gradations: sworn Guild chains, hearty eaters, and
// one omnivore in 96 (the Quivering Mount) that stacks every course. +0.01.
//
// v1.76 — tripe spectrum per mount: tin, simple offal, or raw. +0.01.
//
// v1.75 — Forge errands vary per mount: home-plane harvest + favourite.
// Each saddle has its own Career mash. +0.01.
//
// v1.74 — Seat Forge: harvest on the right plane, file a mild kiln writ,
// reduce career-feed. High-performance mash. The errand is the point. +0.01.
//
// v1.73 — named fastenings: a slate of unique artifacts, one of each,
// keyed to planes, the Seal, the moons, the Unmaking, prior riders. +0.02.
//
// v1.71 — the Eighteen Points of the Kit: 18 worn fastenings, a 23-letter
// pack, phials and writs, house-stamped loot. Relics are pieces you fasten.
// +0.03 = 0.01 × 3.
//
// v1.68 — tripe ration is a combat writ: upward-seeking bonus only.
// Never a penalty. Throw distracts or falls; it does not worsen a fight. +0.01.
//
// v1.67 — no starvation. Favourite food is enthusiasm (harder hits),
// not a hunger clock. Guild larder writs at a Seat (R) for the right
// sack. +0.01.
//
// v1.66 — carcass, butcher, cook, tinning kit. Kills leave bodies.
// E dresses flesh. C cooks or tins. Hunters like it raw. Benign
// fauna flee and do not hold Ω. +0.01.
//
// v1.65 — tripe ration wired: floor sacks, g get, t throw (distracts
// what loves it), E feed, i bag. +0.01.
//
// v1.64 — saddlebag: feed the mount (E / i). Favourites, tolerated
// fodder, and foods that are a mistake. Tripe is the famous sack. +0.02.
//
// v1.63 — l look along a heading, L look around, x examine, S search,
// >/< stairs. Detection buffs: Keen, Seeking, Farsight. +0.01.
//
// v1.62 — three zip designations: itch / FULL / ARCHIVE_FULL (third
// only when the complete tree exceeds ~1000 files). +0.01 = 0.01 × 1.
//
// v1.61 — splash explanations current: Outer Eighteen, six spells, the
// March, wardens, Atlas, ? plates. +0.01 = 0.01 × 1.
//
// v1.60 — ? during a journey opens paged in-saddle command plates.
// +0.01 = 0.01 × 1.
//
// v1.59 — walked back leftover "FULL is archive / itch-only" language.
// Doctrine is only: FULL Plays as Kind=HTML + full source + <1000 files.
// +0.01 = 0.01 × 1.
//
// v1.58 — FULL zip is Kind=HTML too: playable at root + authored source,
// compiler dumps left out so it stays under itch's ~1000-file cap.
// +0.01 = 0.01 × 1.
//
// v1.57 — remaining HUD / atlas / tariff / code / trainer / register
// overlaps ellipsized or stacked; dense pages scroll. +0.01 = 0.01 × 1.
//
// v1.56 — menagerie no longer overlaps at 96 mounts; splash pages scroll;
// HUD names/relics/party lines ellipsize. +0.03 = 0.01 × 3.
//
// v1.53 — itch-ready polyglot zip. Making-of pages name the languages by job;
// playbook standing rules; Wasm fetches resolve from the glue file so an
// itch HTML zip (index.html at the root) actually loads every module.
// Title-screen version stays where it always was: centred, above copyright.
//
// v1.50 — "THE OUTER WORKS". The Library, greater vaults, named uniques,
// artifacts, party HUD, companion bonds, Seat posting, guardian set-tos,
// March persistence, and Great Game contracts. Base loop unchanged.
// HOW THIS WAS MADE is now 5 pages: the last three name the extra languages
// and the packager. They stay last in the deck.
//
// v1.40 — "TWICE THE GAME". Everything doubled, and the world made much larger.
//
// Maps 80x56 -> 128x88 (2.57x the ground). The March 52x30 -> 78x46. Spells
// 3 -> 6. Enemies 16 -> 32. Wardens 12 -> 24. Companions 8 -> 16 (with 16
// promotions). Mounts 48 -> 96. Sound events 24 -> 48. Generated art 145 -> 366.
//
// And THE GREAT GAME: the lords and ladies were always armigerous, and are now
// visibly playing a 4X campaign against one another across all twenty-seven
// planes. You do not play it. Your influence is the only thing that crosses.
//
// v1.20 — "THE OUTER EIGHTEEN". Planes 9 -> 27 and mounts 24 -> 48.
//
// The Nine are now explicitly HOME: a beloved provincial backwater that the
// wider multiverse finds charming, and that turns out to hold the head of the
// nail. Eighteen grander planes lie beyond them in six families. The second
// twenty-four mounts are not for sale — they are entered against your name in
// the Ostlers' Register and persist between journeys.
//
// Plus the marginalia: the Cavalier's Code (swearable strictures with real
// teeth), the Ostlers' Almanac, the Guild's schedule of fees, the Almanac's
// back page, and three development-process pages written for the jam runners.
//
// v1.06 — "THE ROLL". The project crosses 1.00. A full HUD sweep (the bottom
// bar is now a measured, bottom-anchored stack that cannot overlap at any size);
// a named-slot SAVE system with a Legend-of-Zelda register file screen and
// alphabet-grid name entry, resumed with (J) from the title; per-plane MINIMAPS
// and a TAB ATLAS showing the whole descent; a real PARTY of up to three with
// formation posts; Fire-Emblem PROMOTION at the Guild Seat; the run's wardens
// foreshadowed in the Chronicle prologue and rolled on their own codex page;
// and MOUNT MASTERY now unlocking higher tiers in the title-screen draw.
//
// v0.95 — "THE WARDENS". Bosses and minibosses bound to the stanchions, with a
// braced/breach/wrath rhythm that forces charge-then-flee; four travel methods
// (< > stairs, Ultima-register moongates on a two-moon clock, Palladium-register
// ley-line rifts); planar traits after the Manual of the Planes; ICE-register
// layout archetypes and dungeon tricks; per-plane portal animation routines; and
// a charge preview that shows the lane before you spend everything on it.
//
// v0.84 — "MAKE WAY". The companion no longer costs you momentum: it clears
// your charge lane proactively, swaps with you on contact (the Life of Rixlor
// rule), and is shoved aside by a charge instead of stopping it. Companions
// also became a ROSTER you recruit in tavern-taps on the March, Final Fantasy
// style, each with a job that changes the run. Plus the title-screen mount
// DRAW: a Wheel-of-Fortune lamp-chase over the menagerie with Zookeeper-style
// blips and a medieval trumpet fanfare on the lock.
//
// v0.80 — "THE INTERPLANAR MARCH" (+0.05 over v0.75): the overworld between
// planes. A Heroes-of-Might-&-Magic-style adventure map in Dwarf Fortress's
// code page 437, with a per-day travel allowance, dwellings, mines, obelisks,
// shrines, caches, guardians — and One Way Heroics' Unmaking eating the map
// from behind you, so a detour always costs something.
//
// v0.75 — "THE NINTH SEAL". A +0.15 bump: the largest single increment this
// project will take. 6 mounts → 24, 4 planes → 9, a macro plot (the Chronicle),
// a real armigerous political system, the 32-track music system, a procedural
// SFX bank, a C/WASM kernel, a three.js depth layer, and the UE5 dual path.
// V1129_SCREENS_MARKER
export const VERSION = '12.51'; // V1251_STAMP // V1250_STAMP // V1249_STAMP // V1248_STAMP // V1247_STAMP // V1246_STAMP // V1245_STAMP // V1244_STAMP // V1243_STAMP // V1242_STAMP // V1241_STAMP // V1240_STAMP // V1239_STAMP // V1238_STAMP // V1237_STAMP // V1236_STAMP // V1235_STAMP // V1234_STAMP // V1233_STAMP // V1232_STAMP // V1231_STAMP // V1230_STAMP // V1229_STAMP // V1228_STAMP // V1227_STAMP // V1226_STAMP // V1225_STAMP // V1208_STAMP // V1207_STAMP // V1206_STAMP // V1205_STAMP // V1205_WOLF_ROAD // V1204_STAMP // V1204_MAP_WORD // V1204_WOLFS_HEAD_BACK // V1204_PACK_LOOT // V1204_BAR_WHEEL // V1203_PANE_KEYS // V1202_MARCH_OUT // V1201_SAME_MAP // V1200_ONE_SUM // V1199_HUNT // V1198_WOLFS_HEAD // V1194_VALVE_READY // V1194_HOVER_AUTOSCROLL // V1192_MADE_AN_EXAMPLE // V1191_THE_REST_KEPT // V1190_IN_PLAY // V1189_DOORWAYS // V1188_CONSUMMATE // V1187_KEPT // V1186_UNPROMISED // V1185_MARQUEE // V1185_PARTY_PANE // V1184_READ_NEVER_WRITTEN // V1183_LEAVE_WINDOW // V1182_FARREAD // V1181_FARTHER // V1180_BAR_ACTS // V1179_LEVY_FOLK // V1178_VOTE_SEATS // V1177_ONE_WEIGHING // V1176_COUNCIL_CONTINUITY // V1175_GEODESY — follows V1174_HER_MAJESTY, V1173_NEST_SIEGE, V1172_HOSTS, V1171_BURNING_SCRIPT, V1170_DOWNFALL, V1169_GARRISON, V1168_LIE_OF_THE_LAND, V1167_AUDIT and V1166_PLAYED_AUDIO
export const COPYRIGHT = '(c) 2026 Douglas P. Stoothoff';

// The ordered attract deck. Each id maps to a draw routine in game.js.
// 'title' is index 0; pressing X walks forward and wraps back to 'title'.
export const SPLASH_DECK = [
  'title',      // the main title + animated copyright
  'story1',     // lore: the Nine Planes
  'story2',     // lore: motion-magic & the Guild
  'myth1', 'myth2', 'myth3', 'myth4',   // V1140_CALENDAR — the story the calendar is counted from
  'tutorial1',  // demo: ride & momentum
  'tutorial2',  // demo: charge-cast (1-6), preview, trample, graze
  'tutorial3',  // demo: secret walls & powerups
  'tutorial4',  // demo: the Interplanar March
  'tutorial5',  // demo: wardens, charge, the Atlas
  'commands',   // full command reference
  'peerage',    // who is out there, and the dignity ladder (v2.22)
  'coinage',    // essence and coin, and who counts in which (v3.34)
  'victuals',   // what the rider eats, drinks, and finds in the ground (v2.22)
  'waters',     // v6.69 — the deep, the ferry, the naval lane: what the planes' water IS
  'menagerie',  // all 96 mounts, arcana + gait
  'chronicle',  // the macro plot: the Seal, the prologue, the run's record (v0.75)
  'politics',   // the armigerous powers, blazoned and drawn (v0.75)
  'greatgame', 'succession', 'retinue', 'battle', 'lists',  // the 4X campaign the lords and ladies are playing (v1.40)
  'troops',     // v11.29 — every troop type by its ground, and how each fights (scrolls) // V1129B_SPLASH_MARKER
  'thoroughfares', // v11.29 — why the Reach and the March both exist; the planes' shapes
  'customs',    // V1145_CULTURE — the Bloodwrit, the High Bench, the Accord, the Seat's gifts; never rung-gated
  'family',     // V1146_FAMILY — heirs' marriages, children, the comrade road, the trees
  'wrights',    // V1147_WRIGHTS — hedgewrights, waywardens, the improvement chain, the warded way
  'warledger',  // v6.75 — the war ledger and counterplay; ABSENT until rung 2
  'library',    // the Library: concepts, recall, houses (v1.50)
  'wardens',    // who stands on the stanchions this journey (v1.06)
  'registerpage', // the Ostlers' Register: 96 mounts and how to earn them
  'code',       // the Cavalier's Code — swearable strictures (v1.20)
  'tariff',     // the Guild's schedule of fees (v1.20)
  'panels',     // the Almanac's back page (v1.20)
  'cartulary',  // the Guild's archive: what it filed, and in what form (v1.99)
  'practicum',  // the school of arms: twelve drills, six issued (v2.00)
  'cadastre',   // the land register: what the ground IS, and who holds it (v2.01)
  'holding',    // v2.43 — ABSENT until a saved journey has been seated (§2g)
  'roads',      // v6.65 — how a cavalier becomes a landholder, rung-gated
  'planes',     // v6.67 — the plane is the boundary; ABSENT until rung 2
  'ordinance',  // v6.67 — what you may not do inside the walls; ABSENT until rung 2
  'stair',      // v3.02 — ABSENT until the long stair has been met
  'chancery',   // the fourth office: who owes whom, and by what date (v2.11)
  'achievements', // roll of honor: one feat per saddle, fog for unknown
  'scores',     // high-score table
  'tacticians', // V1177_TACTICIAN — THE CLUMP LEDGER: your tacticians, by men removed with essence
  // Written for the jam runners; last in the deck so they are never in the way.
  // v7.08 — dev6 was WRITTEN IN v6.75 AND NEVER PUT IN THE DECK. A page the
  // deck does not name is a page nobody can reach, which is the same defect
  // as a self-check nobody runs. It goes in here beside dev7, the great
  // field, so both are reachable from the attract carousel.
  'dev1', 'dev2', 'dev3', 'dev4', 'dev5', 'dev6', 'dev7', 'dev8', 'dev9',   // v7.80 — the deck names dev9 the same sitting it is written
  'tally',      // the line count, regenerated by tools/linecount.py
];

// ---- STORY SPLASHES ----
/**
 * §2g — the deck opens by the furthest rung ANY saved journey reached.
 * The first ascent page is ABSENT, not redacted. After it is earned the
 * page stays forever. Do not show a greyed ??? on a fresh install.
 */
export function visibleSplashDeck(highestRung, flags = {}) {
  const r = highestRung | 0;
  return SPLASH_DECK.filter((id) => {
    if (id === 'holding') return r >= 2;
    // v6.65 — the roads page is ABSENT for a fresh cavalier and curtailed at
    // rung 1: the moment a hall will hear you, the page says that there ARE
    // roads and lets the deepened versions name them.
    if (id === 'roads') return r >= 1;
    // v6.67 — the plane is the boundary between House Minor and House Major:
    // a rider with no ground has no plane-share to be told about. Appears
    // with the first parcel, like 'holding'.
    if (id === 'planes') return r >= 2;
    // v6.67 — the ordinance is the price of holding ground: a rider with
    // nothing to protect has no reason to mind anybody's walls.
    if (id === 'ordinance') return r >= 2;
    // v6.75 — the war ledger is the counterplay to threats: a rider with
    // no ground has no board position to defend.
    if (id === 'warledger') return r >= 2;
    if (id === 'stair') return !!flags.sawStair;
    return true;
  });
}

export const STORY = {
  // v4.65 — THE SPLASH CURRENCY SWEEP.
  //
  // Six versions of systems had landed and **not one of them appeared anywhere
  // in the deck**: no parley, no Lists, no traditions, no commissions, no
  // succession, no mention that the world wraps. The standing instruction in
  // ROADMAP.md is explicit — *"A graft is not finished when it compiles; it is
  // finished when it has a ROW in the line count and a MENTION in the splash
  // deck"* — and the same rule has to hold for GAME systems, not only for
  // languages. A page nobody wrote is a system nobody will find.

  succession: {
    heading: 'THE SEAT IS VACANT',
    accent: '#ffd76a',
    body: [
      'The throne has been empty for longer than anybody writing now can',
      'account for. That is not a gap in the record. It is the record.',
      '',
      'FOUR ROADS RUN TO IT, and they are not four names for the same climb.',
      '',
      '  ELECTION      The Assize votes. Electors are lords whose favour you',
      '                hold — and favour moves, which makes this the fastest',
      '                road and the most fragile.',
      '',
      '  CONQUEST      The throne follows the ground. Every parcel is a point',
      '                and a provocation. It is the road they see coming.',
      '',
      '  ACCLAMATION   The road, not the halls. Deeds people repeat. The only',
      '                road a landless rider can walk, and the only one that',
      '                does not need anybody’s consent.',
      '',
      '  PRECEDENT     The paper. Patents, wards read, a genealogy that',
      '                survives being looked at. The slowest road, and the one',
      '                a coalition cannot argue with.',
      '',
      'YOU DO NOT REACH A NUMBER AND WIN. You PRESS A CLAIM, at a moment you',
      'choose, and the Assize weighs it against every other claimant’s. Press',
      'too early and you are refused in front of everyone who matters. Press',
      'too late and somebody else has pressed theirs.',
      '',
      'AND THE FIELD COMBINES. Grow past what the age will carry and the halls',
      'begin to talk, then to agree, then to send somebody. Three ways out:',
      'swear a pact, hold enough favour that they drag their feet, or put',
      'their champion on the sand in front of witnesses.',
      '',
      'V opens the succession, once anybody is in a position to press.',
    ],
  },



  // v6.65 — HOW A CAVALIER BECOMES A LANDHOLDER. Visible from the moment a
  // hall will hear you (rung 1); the routes themselves are a deepening at
  // rung 2, because telling somebody who has never held anything the exact
  // price of the Surveyor's attention is noise wearing the costume of depth.
  roads: {
    heading: 'THE ROADS TO GROUND',
    accent: '#c9a86a',
    body: [
      'A rider who holds nothing is a shock to other people\u2019s boards. A',
      'rider who holds ground is on the board, and the board can read them.',
      '',
      'There are roads between the two, and a hall will tell you about them',
      'once it will hear you. Somebody has to speak for the first sitting \u2014',
      'you cannot sit alone. Tribute (essence, coin, or a named weapon) is',
      'how a hall learns the name well enough to speak. The rest of the',
      'page arrives with the ground.',
      '',
      'H shows the Honour, and what is above and below you on it.',
    ],
  },



  // v6.67 — THE PLANE IS THE BOUNDARY. Absent until a saved journey holds
  // ground (rung 2, like 'holding'); the Stanchiar and Marcher tests are a
  // deepening at rung 3, because a rider with a single parcel does not yet
  // need the name of the thing they are growing toward. The Honour page's
  // THE PLANES ledger is the live version of this page.
  // v11.19 — GEOTHERMAL OVERLAYS & PLANAR VENTS: Thermal matrices (.geo)
  // map volcanic heat, fissure vents, and direct acoustic resonance (.doa).
  planes: {
    heading: 'THE PLANE IS THE BOUNDARY, GEOTHERMAL MATRIX & PLANAR WEATHER',
    accent: '#8fd6c8',
    body: [
      'A parcel is one ninth of a plane. Nine parcels, one plane — and the',
      'plane is the line between a House Minor and a House Major. A rider',
      'who holds one parcel holds a number on a plate. A rider who holds a',
      'whole plane holds a country, and the peerage has a word for it.',
      '',
      'COUNTIES (v11.28). Every section of a plane is a county named for its',
      'ground: the County of Bloomfield, of the Green Deep. A town belongs to',
      'the county it stands in. Taking towns in new counties, clearing a',
      'barbarian nest, conquest, and a house swearing fealty each fold more',
      'of the plane under you. Not every plane is square any more: the',
      'THOROUGHFARES page lists their shapes.',
      '',
      'GEOTHERMAL OVERLAYS & PLANAR VENTS. Fiery and fissured planes simmer',
      'with active thermal fields — magma seams, vent pockets, and basalt ridges',
      'emitting distinct acoustic rumbles and thermal hazards mapped directly',
      'via geothermal overlays (.geo) and direct audio resonance (.doa).',
      '',
      'PLANAR ATMOSPHERIC WEATHER & PALETTES. Each plane breathes through its',
      'own atmospheric weather and screen palette: blizzard crystals over Rime floes,',
      'ashfall updrafts over Ember slag, and void mist in the Umbra, driven by',
      'retro screen attributes (.scr) and sprite ledger palettes (.sld).',
      '',
      'The Honour page prints how much of each plane you actually hold,',
      'parcels of nine, with a bar you can read at a glance. That is where',
      'the plane stops being a word and becomes a number you watch.',
      '',
      'A whole plane YIELDS. The season turns on it — the nine parcels pay,',
      'a whole plane pays double, a garrison holds it steady, and the towns',
      'that have come over each add their share. The season says so, once,',
      'and the Honour page shows the people standing on the plane.',
      '',
      'H shows the Honour. THE PLANES is the middle column.',
    ],
  },



  // v6.67 — THE ORDINANCE. Absent until the rider is a landholder (rung 2):
  // a cavalier with no ground has no reason to be careful of anybody's
  // walls, and the page says so at the level of a market town — the place
  // the middle of the game actually lives. A free city and a capital are
  // the same idea grown strict, and the deepenings name them.
  ordinance: {
    heading: 'THE ORDINANCE',
    accent: '#c9a86a',
    body: [
      'A town is not one thing. It is a CHARTER: what the place is decides',
      'what you may do inside it, and the gate reads it to you at the door.',
      '',
      'The one rule every walled place shares is the charge. No gallop, no',
      'charge-cast, no spellfire inside the walls — the toolkit the whole',
      'game is built on is switched off, and the watch is not an encounter,',
      'it is a consequence. Ride fast anyway and it MARKS you: noticed,',
      'warned, fined, seized, expelled, outlawed. A fine costs coin; a',
      'refusal is refused at the gate.',
      '',
      'A market town only minds the charge and the duel. The rest of the',
      'page arrives with the ground, the way the roads did.',
    ],
  },



  retinue: {
    heading: 'THEY DO NOT CAST LIKE YOU — HERALDIC LIVERY & ACCOUTREMENTS',
    accent: '#8fd6c8',
    body: [
      'Your magic is the Guild’s: six spells, charged by MOMENTUM, spent from',
      'ESSENCE, aimed down a lane. It wants a horse, a road and a licence.',
      '',
      'Nobody riding with you has any of those. So nobody riding with you does',
      'a smaller version of it. Each calling has its own tradition, and the',
      'fuel is the design:',
      '',
      '  CHIRURGY      mends by taking the hurt into herself. It costs the',
      '                caster, and her maximum does not come back.',
      '  HEDGECRAFT    a satchel of cantrips, rerolled every plane. Nobody',
      '                chooses what is in it, including him.',
      '  PLAINSONG     builds while nothing interrupts him. A long note broken',
      '                is a long note wasted.',
      '  IRONWORK      touches TACK, not flesh — and he shod her before you',
      '                left, which is why the leg is sound now.',
      '  BEAST-SPEECH  calls what is already out there. The dogs eat first.',
      '  PRECEDENT     cites a rule until it is true. Only what is on a roll:',
      '                a thing with no name cannot be cited at all.',
      '  LAMPLIGHT     shows what is there, harms nothing, and charges in the',
      '                dark — so he is at his best when you are worst off.',
      '  DRILL         no fuel and no magic. Holding post is the whole of it.',
      '',
      'HERALDIC LIVERY & ACCOUTREMENTS. Retainers wear house livery packed in',
      '.pax archives carrying .qoi heraldic badges. Investing companions with',
      'heraldic accoutrements (mantle, signet ring, pennon, baldric, gorget) scales',
      'their prestige, battle prowess, and steadfast loyalty.',
      '',
      'AND THE WORLD NOTICES WHO RIDES WITH YOU. Work arrives addressed to the',
      'TRADE rather than to you — they did not ask for you, they asked whether',
      'the riding with the chirurgy in it had come this way — and what they ask',
      'for grows with your station. A drover’s hand at the bottom. At the top,',
      'a surgeon who will not talk, for a patient who does not exist.',
      '',
      'O shows the Company: each one’s school, what is left in it this plane,',
      'and the strangeness that gates it.',
      '',
      'The tally on that page says BITE: the column, the ground, and',
      'sworn houses. It is not the ribbon\u2019s census of souls on your',
      'ground, and it is not Fealty\u2019s board power.',
    ],
  },



  // v6.69 — HOW A FIGHT PLAYS OUT. The cutaway arrived with the column and
  // the spoil: fights larger than one-on-one cut away so you can watch them
  // progress, and a house war stages wing against wing. It was described in
  // the command rows and nowhere in the deck a new rider actually reads.
  // v11.20 — WAR REGALIA, STANDARDS & TACTICAL MORALE: Total War commanders
  // field full squads under personal war regalia crests (☼) and company flank
  // standards (▲), radiating a +10% combat resolve aura steadying nearby squads.
  battle: {
    heading: 'WAR REGALIA, STANDARDS & SQUADS',
    accent: '#ff9d5c',
    body: [
      'Your magic is the Guild\u2019s, and it wants a horse, a road and a',
      'licence. Nobody riding with you has any of those \u2014 so they do not',
      'fight the way you do, and the ones who are not beside you are still',
      'in the fight.',
      '',
      'WAR REGALIA & STANDARDS. Commanders fly personal regalia crests (\u263c)',
      'and company flanks fly heraldic standards (\u25b2) atop the line. Standing',
      'within twelve paces of a commander\u2019s standard grants a +10% combat',
      'resolve aura, damping squad rout panic and rallying the front ranks.',
      '',
      'COMMANDERS & SQUADS. Every companion and promoted muster officer in',
      'your retinue commands a full squad of soldiers on the battlefield,',
      'rather than fighting as an isolated unit. Unassigned loose muster',
      'rally together into cohesive company wings:',
      '',
      '    [ Cavalier ] ─────── [ Retinue Companion ] ─────── [ Muster Wing ]',
      '        │                         │                           │',
      '     Personal                 Squad of                   Foot Company',
      '      Regalia                6-12 Marks                  Front Line',
      '      (\u263c Gold)               (\u25b2 Standard)                (\u2666 Standard)',
      '',
      'THE COLUMN. Every man still on the road throws his strength in: the',
      'muster beyond the party fights with you as a column, so having',
      'people wins you fights. They keep a share of every fight\u2019s spoil',
      'and spend it on better blades, and a squad gone to hold a parcel',
      'fights where it stands, not with you.',
      '',
      'THE CUTAWAY. A fight larger than one-to-one cuts away so you can',
      'watch it progress \u2014 the way Umoria showed a single duel and',
      'Destiny of an Emperor showed an army. A house war stages wing',
      'against wing, and the naval lane is its own fight: clear the deck,',
      'build the CHARGE, break the HULL.',
      '',
      'O shows the Company \u2014 who rides with you, at readable size. The',
      'Honour page shows who holds of you, which is the same column.',
      '',
      'BITE is the fighting figure on that page. It counts the column,',
      'the ground you hold, and sworn houses. The souls beside it are',
      'the people in that same count. The ribbon counts only who lives',
      'on your ground. Fealty and the POWERGRAPH are board power.',
      'BITE is not either of those.',   // V1200_BITE_SAID
      '',
      'WHO THE FIELD’S DEAD WERE (12.41).',   // V1241_SOULS_SPLASH
      'The thousands on a Total War field are your HOUSE’s host: raised',
      'by its board power, with the levy its country sends. Most of them',
      'never rode with you. A house is many places besides the road its',
      'cavalier rides. When a field goes badly:',
      '  - each retainer or muster man of YOUR riding who falls is named in',
      '    the casualty line and comes off SOULS, one for one;',
      '  - the rest of the dead come off board power, as much as seven',
      '    tenths of it in one field, so the next host you raise is smaller;',
      '  - the house’s spirit falls, rivals see you bleed, the country that',
      '    sent the levy mourns it, and a town of yours on that plane can',
      '    lose a soul in the fighting.',
      'So SOULS falls by the people you saw die, not by the field’s whole',
      'count. The report after the field says which is which.',
      '',
      'A FIELD LEFT UNFOUGHT (12.42).',   // V1242_ONE_COUNT
      'Leaving a field before A begins it, or resolving it unwatched,',
      'does not spare your house the battle. Your captains fight it out',
      'without you, and the house is charged what that field cost: its',
      'dead, its pursuit, its spirit and its levy, as if you had watched.',
      '',
      'THE RANKS TAKE THEIR ORDER’S SHAPE (v11.29). A wedge comes on',
      'point-first, a column is half as wide and twice as deep, a square',
      'closes up, and loose order opens out with every man off his mark.',
      'Each card wears its troop type’s badge, each figure carries its own',
      'weapon, and each type looses its own missile (see TROOPS).',
      '',
      'THE SQUADS ARE KEPT (v11.26). A retainer’s men stay his across the',
      'Reach, the March and every plane. A squad is not raised again from',
      'nothing each time the ground changes under it.',
    ],
  },

  // v11.29 — THE TROOPS PAGE. Douglas, 2026-10-20: "having now made all
  // these troop types, please update the splash screens with a new splash
  // screen ... explaining the troop types ... make sure it has a slider bar".
  // Every name below is a roster entry in game.js (REGIONAL_ROSTERS); it is
  // taller than any screen, so the deck's own scroll and bar carry it.
  troops: {
    heading: 'TROOPS OF THE NINE PLANES — WHO MUSTERS WHERE',
    accent: '#e8c268',
    body: [
      'Your retainers raise ordinary soldiers as you ride, and the GROUND',
      'decides what kind. Every roster follows the pattern of the whole',
      'Total War series — skirmishers, missile foot, spears and pikes,',
      'shock troops, shield walls, light and heavy horse, and the strange —',
      'never one famous unit because one was named.',
      '',
      'A region’s own speciality turns up more often than the rest. Each',
      'plane favours some kinds and wears others down: the favoured accrue',
      'faster and desert less, the disfavoured thin out in the wild.',
      '',
      'THE STEPPE — the Material Steppe and open plains',
      '  Steppe Outrider · Steppe Lancer Host · Freeholder Billman',
      '  High-Garrison Pavisier · Border Arbalester',
      '  Prairie Sling-Skirmisher · Balearic Slinger · Plains Great-Flail',
      '',
      'THE DEEP GROUND — mazes, the Sunless Caverns, hills and mountains',
      '  Crevice Peltast · Crag-Scree Slinger · Balearic Slinger',
      '  Cavern Deep-Pikeman · Obsidian Sapper · Gloom-Chasm Arbalestier',
      '  Sub-Tectonic Cataphract · Scree-Stalker Infiltrator',
      '',
      'THE GREENWOOD — the Verdant Snarl and every forest',
      '  Verdure Ranger · Briar-Pikeman · Canopy Strider',
      '  Green-Maul Linebreaker · Weald Warden Footman',
      '  Thorn-Lancer Outrider · Bramble-Skirmisher',
      '',
      'THE RIME — the Rime Expanse and the unmade cold',
      '  Rime Ice-Strider · Glacial Reaver · Ice-Spire Javelinier',
      '  Hoarfrost Pavisier · Frost-March Arbalest · Rime-Wolf Outrider',
      '  Glacier Cataphract',
      '',
      'THE EMBER — the Ember Wastes, the kilns and the sand',
      '  Ash-Legionary · Basalt Phalanx · Pyroclast Arbalestier',
      '  Cinder-Darter · Crucible Greatsword · Lava-Drift Cataphract',
      '  Scorched Steppe Outrider',
      '',
      'THE SALT — water, fords and the salt planes',
      '  Brine Corsair · Tide-Runner Marine · Reed-Skiff Archer',
      '  Brine-Scale Spearmen · Harpoon Shock-Trooper · Shoal-Outrider',
      '',
      'THE DARK — the Umbral Reach, the Ninth Seal, the swamps and the void',
      '  Shadow Stalker · Gloom-Blade Infiltrator · Dusk-Shield Phalanx',
      '  Abyss Watcher · Umbral Slinger · Night-Barded Dragoon',
      '  Void-Seer Arbalestier',
      '',
      'THE BRASS — the Brass Bureau, the roads and the gilded towns',
      '  Siege Arbalestier · Castellan Cohort · Ordinance Halberdier',
      '  Crucible Sapper · Toll-Road Dragoon · Writ-Guard Skirmisher',
      '  Guild Paymaster Pavisier',
      '',
      'THE NODES — the Aetheric Nodes',
      '  Ley-Line Arbalestier · Resonance Pikeman · Aetheric Skirmisher',
      '  Node-Ward Shock-Troop · Flux-Strider Outrider',
      '',
      'THE THOROUGHFARES — the Interplanar Reach and the March',
      '  Half are borderland exotics: Interplanar Road-Warden,',
      '  Hedge-Lance Cavalier, Dimensional Rift-Stalker, Caravan',
      '  Shield-Bracer, Wandering Void-Peltast, Crossroads Arbalestier,',
      '  Aetheric Caravan Dragoon, Planar Boundary-Breaker, Naphtha',
      '  Thrower Sapper, Planar Battle-Magi Escort, Ether-Wing Flyer Scout.',
      '  The other half are travellers off every other roster above.',
      '',
      'ON THE FIELD every unit card wears its type’s badge and edge:',
      '  ∘ slingers   ↗ javelins   ⊥ crossbows   ) archers',
      '  ↑ pikes      ▮ shield wall  ♞ horse     ^ flyers',
      '  † shock foot ✦ battle magi  ♨ naphtha   ¤ engines',
      '  ☼ lord’s own ▪ foot',
      'and each type looses its own missile: the slinger a bullet off a',
      'whirling cord, the arbalestier a bolt with a kick, the javelinier a',
      'thrown shaft at half a bow’s reach, the archer the arrow.',
      '',
      'Specialists who ride with you count toward their own wings in a',
      'house war: horse to the horse, sappers and arbalests to the engines,',
      'flyers to the flyers, the elite to the retinue.',
    ],
  },

  // v11.29 — WHY THERE ARE TWO ROADS. Douglas, 2026-10-20: "the user
  // accidentally created two concordant opposition like multidimensional
  // thoroughfares by saying interplanar march and interplanar reach are not
  // the same. now that we have them we'll leave them that way but we need to
  // make up an explanation why both exist" — and asked whether they sit at
  // "opposite ends of the alignment wheel". The game's wheel is the arcana
  // ring (data.js ARCANA): Ember, Verdure and Rime beat each other round a
  // triangle; Umbra and Aether are the one pair that beat EACH OTHER. The
  // shapes are reach.js PLANE_SHAPES, word for word.
  wrights: { // V1147_WRIGHTS — the ground worked, the roads laid (wrights.js)
    heading: 'THE WRIGHTS',
    accent: '#c9a86a',
    body: [
      'A town of yours can raise HEDGEWRIGHTS at its gate: a band of the',
      'commons with mattocks, who carry their tools as iron from your',
      'stores and spend them job by job. From the rank of viscount the Guild',
      'will swear WAYWARDENS, twice as quick, who alone pave, ward and drain.',
      '',
      'They work the town\u2019s ground by its focus, and the work grows while',
      'the ground is held:',
      '  plains   the furrow, then a water-meadow',
      '  plains   a hearth-croft, a hamlet, a village, a market-town',
      '  scrub    a paddock, then a stud-run',
      '  wood     a woodward\u2019s lodge, then a sawhall; or fell it for timber',
      '  hills    a shaft, then a deep gallery',
      '  sands    a salt-pan, then brine-works',
      '  mire     reed-beds, then a scriveners\u2019 fen; or drain it to plains',
      '',
      'And the ways: a track, a paved way, and the WARDED WAY. The Unmaking',
      'takes the March a league a camp; only a warded way holds against it,',
      'and a ward is paid in essence.',
      '',
      'Rival towns keep no wrights. They improve their ground as they grow,',
      'a tile a season from their house\u2019s chest, by the same rule as yours.',
      '',
      'At a town of yours: raise a band, or set its charge (improve, ways,',
      'ward, clear). LOOK at a square to see what has been made of it.',
    ],
  },
  family: { // V1146_FAMILY — the line goes on (family.js)
    heading: 'THE LINE GOES ON',
    accent: '#e8c268',
    body: [
      'A house that endures has children, and its children have theirs.',
      '',
      'Your own heirs ride in at sixteen from fosterage at the spouse’s',
      'hall. They do not stay children: they wed, between eighteen and',
      'twenty-five, a lord or lady of a real house, or its prince or',
      'princess, and within ten years there are children in the cradle.',
      'Those children grow, and at sixteen they ride with the house.',
      '',
      'When the rider falls, the eldest takes up the house, and brings',
      'their own marriage with them. A companion who has ridden beside an',
      'unmarried rider long enough may become more than a companion: THE',
      'COMRADE ROAD, no house and no dowry, the same children.',
      '',
      'THE HOUSE’S RECKONING. The family counts its years on its own',
      'clock, four seasons to a year from the year the journey began, and',
      'every birth, death and marriage is dated by it.',
      '',
      'THE FAMILY TREE (LINEAGE, 5) draws them all: each person’s own',
      'arms, differenced from their parent’s as the old royal charts did,',
      'a lozenge for a woman, the marriage date in the middle of the union',
      'and the couple’s arms impaled beneath it. THE TREE (1) draws every',
      'house the same way. Neither ever crowds: they read sideways.',
    ],
  },
  customs: { // V1145_CULTURE — the customs of the Nine Planes (culture.js)
    heading: 'THE CUSTOMS OF THE NINE PLANES',
    accent: '#d9b26a',
    body: [
      'The houses are old, and old houses keep customs. A war is a war;',
      'whether it is a SCANDAL is a matter of form.',
      '',
      'THE BLOODWRIT. A house that means war files it before the Assize,',
      'and for a term the war is lawful. A house that strikes without one',
      'pays for it in standing, whoever it is, your own included.',
      '',
      "THE SURVEYOR'S ARBITER witnesses every parcel that changes hands.",
      'Ground taken in a war nobody declared goes before THE HIGH BENCH:',
      'the five heaviest houses. Kin acquit; a house with its own',
      'undeclared war will not cast the first stone. A censure costs a',
      'weregild, and the board hands back its own ground.',
      '',
      'THE LANDSRAAD sits once a year, every fourth season, on every',   // V1197_CURRENT
      'house alike. It reads a Bill of Particulars: breaches of custom,',
      "arms worn out of a hall that says they are its own, a town pressed",
      'by a riding too small to press it. Ground held and good deeds',
      '(kit returned, a town endowed) speak for a house. The sentence is',
      'Censure, a Fine, or Attainder: a sworn lord released and, past',
      'five points, ground escheated. A house keeps its last ground. Only',
      'a failed press for the Seat is ever capital. The Customs page (E',
      'from pause) shows where your house stands and the next sitting.',
      '',
      'THE QUIET WAR is a feud fought by agents alone, declared like a',
      'Bloodwrit. A knife sent without one is a breach.',
      '',
      'THE OLD ACCORD. Burn a town with its folk in it and every hall',
      "remembers, and the Seat's HOUSEHOLD GUARD rides against the burner.",
      '',
      'The Seat names a WARDEN-IN-ABSENCE to steward for it, and allots',
      'ten SHARES IN THE WAYS, which pay each season. Marry into the',
      'reigning house and it is a ROYAL MATCH: a seat at the table, never',
      'the throne. And THE STATIONS say what each rank may ride and wear;',
      'ride above yours and the halls remark on it.',
      '',
      'In play: pause, E, TAB twice. B files a Bloodwrit, Q a Quiet War.',
    ],
  },
  thoroughfares: { // V1131_ROADS_TEXT
    heading: 'THE REACH AND THE MARCH — TWO ROADS BETWEEN',
    accent: '#c39bff',
    body: [
      'There are two ways between the planes, and they are not one road.',
      '',
      'THE INTERPLANAR REACH is the map: one lattice laid over every plane',
      'like a sky, nine regions by six, surveyed and named, and walkable',
      'from any part of it to any other. It is the country as the Guild’s',
      'brass instruments see it, and it holds still.',
      '',
      'THE INTERPLANAR MARCH is the ground: what is under the hooves from',
      'one gate to the next. Terrain costs travel and roads are cheap, and',
      'at every camp the Unmaking takes another league. It does not hold.',
      '',
      'WHY BOTH. When the Seal was set and the Nine were pinned to their',
      'stanchions, something had to run between them, and two things',
      'answered from the two ends of the arcana ring. AETHER, high air and',
      'brass, drew the Reach: the road as it is measured. UMBRA, the long',
      'dark, laid the March: the road as it is lost.',
      '',
      'Ember, Verdure and Rime chase each other round the ring. Umbra and',
      'Aether are the one pair that beat EACH OTHER, so they sit opposite,',
      'and so do their roads: concordant opposites, each the correction',
      'of the other. A rider who only reads the map is lost on the ground;',
      'one who only rides the ground never learns where it goes.',
      '',
      'Both are thoroughfares, so both muster the same strange mix (see',
      'TROOPS): borderland exotics, and travellers from every plane.',
      '',
      'RIDE WITHIN THE ROADS. On the March, seek ◇ for the Surveyor’s',
      'Skyway: pale bridges, suspended brass and singing high air. Seek ◒',
      'for the Hollow Mile: winding lanes, lanterns and wheels in the dark.',
      'Ride onto either gate or press >. Inside, Ω completes the passage;',
      '< returns you to your entrance. Each first crossing pays 12 essence.',
      'These roads hold no stanchion and claim none of the Nine’s counties.',
      '',
      'THE PLANES’ OWN SHAPES. Under the Reach each plane is a smaller',
      'lattice, and since v11.29 it is cut to its nature:',
      '',
      '  The Material Steppe   4 x 2  a wide east-west horizon of steppe',
      '  The Ember Wastes      2 x 4  a tectonic rift with ash chimneys',
      '  The Rime Expanse      3 x 3  one radial ice-shelf plateau',
      '  The Umbral Reach      2 x 4  a narrow chasm toward the unmade dark',
      '  The Verdant Snarl     4 x 2  a riverine canopy and root galleries',
      '  The Sunless Caverns   4 x 2  mined drift galleries on fault-lines',
      '  The Brass Bureau      3 x 3  a municipal ledger folio, ruled square',
      '  The Aetheric Nodes    3 x 3  an equilateral harmonic matrix',
      '  The Ninth Seal        3 x 3  the capstone that holds the rest',
      '',
      'Every plane still wraps at its edges. The corner lattice, the Atlas',
      'and the Aleph draw each one at its own shape, and a holding is still',
      'counted against that world’s actual number of counties.',
    ],
  },

  lists: {
    heading: 'THE LISTS',
    accent: '#e8c268',
    body: [
      'A COURSE is a series of passes. Each pass both riders choose where the',
      'lance goes and commit before the horses move, which is what makes it a',
      'choice rather than a reflex.',
      '',
      '  1  THE SHIELD   safe. Scores one, and almost never unhorses.',
      '  2  THE BODY     the workmanlike stroke, and the one most courses are',
      '                  actually won on.',
      '  3  THE HELM     scores three, MISSES MOST, and puts people down.',
      '  4  THE HORSE    a FOUL. It scores nothing, it costs two, and the',
      '                  marshal counts it at the end.',
      '',
      'The horse is on the list because a rider CAN do it, not because it is',
      'worth doing. Everybody in the yard will remember who did.',
      '',
      'TWO AXES, NOT ONE. Your arcanum against theirs is worth fifteen either',
      'way — real, and deliberately not decisive — so WHICH MOUNT YOU RIDE',
      'matters before a blow is struck.',
      '',
      'AND WIND. Every pass costs it, and below a third a rider strikes worse.',
      'That is why a long course is a different problem from a short one, and',
      'why "ride again" is a real question.',
      '',
      'A claim not proven is a claim refused: on a tie, the defender holds.',
    ],
  },



  // v2.43 — THE HOLDING. Absent from the deck until a saved journey has
  // sat a parcel. In-fiction. No "unlock" language. No 4X lecture.
  // v11.18 — THE TERRITORIAL DEFENSE CYCLE: Civ 1 style turn stepping
  // and seasonal defense sweeps through holdings and detached garrisons.
  holding: {
    heading: 'A PARCEL, FORTIFICATIONS & TERRITORIAL DEFENSE',
    accent: '#c9a86a',
    body: [
      'The Surveyor does not ask how you came by it. The Surveyor asks the',
      'designation, the tithe, and whether anybody else has filed.',
      '',
      'A cavalier who finishes a plane sometimes finds a patron willing to',
      'speak for them. The field is entered. The tithe is small. The ground',
      'is yours until somebody stronger wants it.',
      '',
      'POLYASSET DXF FORTIFICATIONS & SCONCES. Holdings can be fortified with',
      'vector-drawn timber palisades, ravelin outworks, and star bastions (dxf.js).',
      'Braziers and iron sconces flare on the battlements, and heavy drawbridges',
      'drop to repel border incursions. Fortified holdings gain up to +85% defense rating.',
      '',
      'THE TERRITORIAL DEFENSE CYCLE. Once you hold ground, the Great Game',
      'cycles through your holdings in turn — every 48 paces on the road, and',
      'in a seasonal review sweep. Distant rival houses test your borders:',
      '',
      '  [Parcel A]  ──────>  [Parcel B]  ──────>  [Parcel C] ...',
      '      │                    │                    │',
      '   Standing             Detached             Frontier',
      '   Garrison             Officer              Watch',
      '   (Local Watch)        (Squad at Arms)      (Border Probe)',
      '',
      'GARRISONS & DETACHED OFFICERS. Leave an officer on a parcel (D) and',
      'they hold it with their full squad. When a rival strikes, the garrison',
      'fights for the ground: repelling border probes, or retreating with',
      'survivors if overwhelmed. Parcels with standing garrisons resist;',
      'unattended ground falls to the nearest rival lord.',
      '',
      'It yields, if you ride it. It thins, if you do not. A house that never',
      'visits its own march is a house that will read the taking in a dispatch',
      'and have no one to blame but the road.',
      '',
      'You are still a rider. The SPEED gauge is still in the corner. You have',
      'simply acquired a number on a plate, and a reason to mind who holds',
      'the next one.',
    ],
  },


  stair: {
    heading: 'THE LONG STAIR & ANCIENT INSCRIPTIONS',
    accent: '#c9a86a',
    body: [
      'The First Rider walked a stair that is not a plane. The Surveyor',
      'keeps that dive in a second drawer of the slate.',
      '',
      'ANCIENT PLANAR INSCRIPTIONS & FLIPBOOK CODEX (.fbk). Along the stair and',
      'in deep sanctums stand megalithic steles and stanchion obelisks carrying',
      'animated pulsing runic matrices decoded from binary FlipBooks (.fbk). Sacred',
      'choral drones and monolith hums resonate across the stone when deciphered.',
      '',
      'Phials that unmake. Writs that call the hall. Sitting things that',
      'will not walk, and file for company. Hounds of the late stamp.',
      'The jokes on the road are filings from it.',
      '',
      'A charge still opens a ward. The SPEED gauge is still in the corner.',
      'The door is open a crack. Sometimes the crack is a sitting thing.',
      'Sometimes it is a lamp that outlasts the clerk.',
      '',
      'The Surveyor will not look up. The Chronicle will file it anyway.',
    ],
  },


  // v2.11 — THE CHANCERY. The fourth office, and the one the covetous table of
  // v2.10 made necessary: once houses could CLAIM your gear and extract
  // promises with dates on them, somebody had to be keeping the account. Its
  // arithmetic is the Odin graft in `odin/chancery.odin` — a standing matrix
  // and a struct-of-arrays ledger — and the player reads the same figures in
  // the Great Game standings.
  chancery: {
    heading: 'THE CHANCERY',
    accent: '#8ce8d8',
    body: [
      'The Cartulary records deeds. The Cadastre records ground. The Assay',
      'Office certifies what a writ is worth. None of the three can answer the',
      'question the Great Game actually turns on:',
      '',
      '            GIVEN EVERY CLAIM MADE AND EVERY PROMISE ENTERED,',
      '                     WHERE DOES THE OBLIGATION SIT?',
      '',
      'So there is a fourth office, and it keeps no deeds and holds no ground.',
      'The Chancery keeps ACCOUNTS — of who stopped you on the road, what they',
      'said was theirs, what you answered, and what you swore instead.',
      '',
      'It does not care whether you were right. It cares what was witnessed,',
      'and on what date, and whether the date has passed.',
      '',
      'Three things the Chancery knows that you would rather it did not:',
      '',
      '  OBLIGATION TRAVELS.  If a house is owed by a house that is owed by',
      '  you, the first house has a hold on you at one remove. Weaker, but',
      '  real, and it compounds every turn you leave it standing.',
      '',
      '  PATIENCE IS A NUMBER.  A house you have kept faith with gives you',
      '  longer. A house you have failed twice will not offer you the bargain',
      '  at all — it will send riders and consider the matter closed.',
      '',
      '  AN OPEN PROMISE IS WORTH NOTHING.  Not to you, not to them. A promise',
      '  is not credit until it is discharged. Only keeping it pays, and only',
      '  the date decides which of the two it becomes.',
      '',
      'The clerks are unfailingly polite. That is not the same as being on',
      'your side.',
    ],
  },


  // v2.22 — THE ROADS ARE NOT EMPTY. Added when the planes finally got people
  // on them: folk.js (the JS caller for go/world.go), the peerage, and the
  // victuals/springs the rider can actually use.
  peerage: {
    heading: 'THE ROADS ARE NOT EMPTY',
    accent: '#ffd76a',
    body: [
      'For a long while the planes held nothing but things that wanted to kill',
      'you. That is a shooting gallery, not a world. It has been fixed.',
      '',
      'WHO IS OUT THERE NOW:',
      '',
      '  RIVALS      mounted, and doing exactly what you are doing — riding,',
      '              collecting standing, picking fights they think they win.',
      '  LESSER FOLK drovers, runners, spearmen, serjeants, armigers and the',
      '              household heavy. Without a lord, and looking for one.',
      '  TRAVELLERS  a hedgewitch, a relicwright, a quencher, a herald. Their',
      '              own business, and sometimes an errand for you.',
      '  LORDS       and these are SOMEBODY now.',
      '',
      'A lord used to be "a lord of the Ninth Gate". Now it is Lord Merrow',
      'Marchwarden, Baron of Long Tally, who holds a parcel and wants the next.',
      '',
      'THE DIGNITY LADDER. The Surveyor files a holding the same wherever it',
      'sits. The houses do not agree what to call the person who holds it.',
      '',
      '  A parcel is a baron, or a thane, or a sheikh, or a laird, or a jarl.',
      '  Short of a plane: viscount, graf, voivode, satrap, writ-thane.',
      '  A whole plane: earl, stanchiar, emir, raja, cadastre-lord. House Major.',
      '  The rim of a march: marquess, margrave, shugo, rim-warden, jiedushi.',
      '  Several planes: duke, khan, daimyo, herceg, unmaking-duke.',
      '  The Assize: prince, knyaz, ninefold, archon, seal-prince.',
      '  The throne: emperor. Also padishah, basileus, huangdi, shahanshah,',
      '    qaghan, nail-emperor. Empty. Filed vacant.',
      '',
      'The clerks keep one ladder. The houses keep their own words — some',
      'filed in the old Assize tongue, some from farther planes, some the',
      'Guild never admitted and uses anyway.',
      '',
      'A viscount may knight their own. An earl may raise a baron. That is',
      'how the foot become landed, and why a household man stays in service.',
      '',
      'NOBODY IS EMPEROR. Not at the start of a Journey, and possibly not at',
      'the end of one. The throne has been vacant for as long as anyone writes',
      'down, and every house you meet is playing for it whether you noticed or',
      'not. You are a cavalier. You ride through it.',
      '',
      'Ride into somebody to speak to them. y answers. Most will let you pass.',
    ],
  },


  // v2.22 — the rider finally eats. Food as solid potions, and the springs.
  // v3.34 - THE TWO CURRENCIES. Always in the deck, because it is not a
  // spoiler and not an unlock: it is how the world works, and a player who
  // never learns it will spend a whole run offering the wrong thing to the
  // wrong people. The mechanics are in src/coinage.js.
  coinage: {
    heading: 'ESSENCE, AND COIN',
    accent: '#8fd6c8',
    body: [
      'Two currencies. They are not two denominations of one thing.',
      '',
      'ESSENCE is the lifeblood. It is what a charge is made of and what a',
      'ward is broken with. Everybody who plays the Great Game understands',
      'that this, and not revenue, is the real measure of a house: a hall',
      'rich in coin and thin in essence is a hall that will be taken, and',
      'every lord at the table knows it.',
      '',
      'COIN is revenue. What the roads carry, what the markets clear, what',
      'the levy is worth. It is not contemptible. It feeds the people who',
      'feed the riders, and a house with no coin has no soldiers. It is',
      'simply the outer measure.',
      '',
      'THE DIFFERENCE IS PEOPLE, NOT ARITHMETIC.',
      '',
      'The unlettered — traders, townsfolk, hedge-folk, the levy, everyone',
      'who never took a stirrup — count in coin, and are right to: coin is',
      'what their year is measured in. Offer them essence and they will take',
      'it because it is offered, with no idea what it is worth.',
      '',
      'The halls count in essence. Offer a Stanchiar-Earl gold and they will',
      'take the gold, and remember that it was gold.',
      '',
      'A cavalier stands between the two and can see both, which is why both',
      'numbers are on the panel — and why the climb is, in the end, the slow',
      'discovery that the people who decide things are counting in something',
      'else. Look at anyone (l) and the description says which they are.',
      '',
      'The exchange runs two coin out to the essence and three coming back.',
      'The spread is deliberate. These are two economies that touch at the',
      'edges, and living by the difference is meant to be a poor trade.',
    ],
  },


  victuals: {
    heading: 'VICTUALS, DRAUGHTS AND STANDING WATER',
    accent: '#8fd694',
    body: [
      'The mount has eaten well since the beginning — fodder, tripe, diets,',
      'opinions. The rider had nothing at all. That is now twenty-nine things,',
      'and they are built on one idea:',
      '',
      '            THERE IS NO HUNGER CLOCK. FOOD IS A SOLID POTION.',
      '',
      'Nothing here starves you and nothing ever will. The only difference',
      'between the two forms is TEMPO:',
      '',
      '  a DRAUGHT acts at once and briefly — drink it mid-fight',
      '  a VICTUAL takes a moment and lasts far longer — eat it before one',
      '',
      'Same effects, two shapes. You learn to carry both.',
      '',
      'And everything is themed to the plane you are standing on. You do not',
      'buy rime-cordial in the Ember Wastes.',
      '',
      'THE SPRINGS are the other half, and they ask a question nothing else in',
      'this game asks:',
      '',
      '                    EITHER OF YOU MAY DRINK.',
      '',
      'A spring is static — you cannot carry it away — and it has a strictly',
      'limited number of draws. An ostler’s trough is nearly useless to a',
      'rider and excellent for a horse. The Long Draught has ONE draw and has',
      'had one draw for as long as anyone has written it down.',
      '',
      'You are hurt. The mount is blown. There is one left. That decision does',
      'not exist anywhere else in the game, which is the whole reason springs',
      'are a feature rather than another potion.',
      '',
      'Q drinks from what you are standing on. Then y, or m for the mount.',
    ],
  },


  // v6.69 — THE WATERS. The naval expansion was wired into the game and into
  // its reference plate, but the attract deck — the pages a new rider actually
  // reads — never grew a page for it. Water is a whole system: what a body of
  // water IS differs by plane, the deep wants a water mount, harbours ferry,
  // and the sea can raise a hull. Generally available from the start, like the
  // March it belongs to.
  waters: {
    heading: 'THE WATERS',
    accent: '#7fb4d8',
    body: [
      'The planes do not read as Earth. What a body of water IS changes by',
      'the plane: ember water is molten glass, rime a still that has not',
      'moved in ages, umbra water that drinks light, aether thin places',
      'that pool, and verdure water that is alive. The names, the hulls and',
      'the fleets all follow the plane.',
      '',
      'RIDING IT. Every mount wades a FORD at cost three. Only a water-bred',
      'mount swims the DEEP at cost one \u2014 any other is refused it. A port',
      'town\u2019s boatwright will fit your mount with sea legs for essence, so',
      'the deep costs one on any mount for the rest of that March.',
      '',
      'THE FERRY. At a harbour, F crosses the water to the far quay for the',
      'price of a day. It runs on the tide; when the tide is out the',
      'ferryman says so instead of pretending there is no far shore.',
      '',
      'THE NAVAL LANE. On the deep, a water mount sometimes finds a HULL',
      'ahead. It is a boarding fight fore to aft: clear the deck, build the',
      'CHARGE, break the HULL. Every key is one round; ESC swims clear.',
      '',
      'NAVAL HANDS. J on the quay hires a crew by how deep you ride \u2014',
      'oarsman, bosun, navigator, shipmaster. A hull wants a crew, and the',
      'fleets ride the board: a house is worth two galleys per seaboard it',
      'holds, and the Tidewrights bank yours.',
    ],
  },

  // v6.75 — THE WAR LEDGER. Houses that outweigh you on your own ground,
  // and what to do about them. The Honour page shows the THREATS column;
  // this page explains the mechanics behind it and the counterplay.
  // v11.18 — REMOTE WARS & TERRITORIAL DEFENSE: The Great Game simulates
  // remote battles across all planes, and the Territorial Defense Cycle defends parcels.
  warledger: {
    heading: 'THE WAR LEDGER & REMOTE WARS',
    accent: '#ff6b6b',
    body: [
      'The Honour page prints a THREATS column: houses that outweigh you on',
      'your own ground, ranked by strength, before the blow lands. That is',
      'the war ledger — and the counterplay is on the same page.',
      '',
      'THE REST OF THE GREAT GAME IS ACTIVE. Wars between rival houses,',
      'allied vassals, and your distant outposts are continuously fought in',
      'the background across all fifty-four planes. Dispatches reach you as borders',
      'shift, garrisons clash, and client settlements plead for relief.',
      '',
      'A house takes ground it can reach off a house it outweighs. Ground',
      'yields, and yield is what pays for the next taking. Neglect is read',
      'before strength: a parcel nobody is standing on is a parcel somebody',
      'else is about to.',
      '',
      'THREE WAYS OFF THE LIST:',
      '',
      '  A SWORN PACT   A house that has sworn cannot take from you, and',
      '                 does not appear. The oath is witnessed by the',
      '                 Chancery and breaks only by mutual release.',
      '',
      '  A BEATEN LORD  Beating a house\u2019s champion in the Lists costs that',
      '                 house a parcel. A house with fewer parcels weighs',
      '                 less on the list, and may fall off it entirely.',
      '                 A lord or peer you put on the sand may take your',
      '                 writ later, for pay \u2014 not at the couch, the next',
      '                 time you offer it.',
      '',
      '  A STRONG GARRISON  Leave an officer and their squad detached to',
      '                 the holding, or raise a standing levy. When the',
      '                 Territorial Defense Cycle sweeps that parcel, a',
      '                 strong garrison beats back rival assaults.',
      '',
      'THE BOARD PUSHES BACK, AND NOT ON RAILS (v11.27). A company that grows',
      'is noticed. An envious or predatory lord sends agents against it: a',
      'knife, a saboteur, a watcher. A lord whose favour has soured may break',
      'a sworn pact. A new frontier rubs against a raider’s border. None of',
      'it is a ceiling: a good run still climbs fast. It has to be defended.',
      '',
      'THE HORN SOUNDS the first time a new house appears on the list. After',
      'that, the Honour page shows the coats and the numbers. The board is',
      'not hidden — it is printed, and the counterplay is on the same page.',
    ],
  },


  story1: { // V1181_FARTHER_SAY
    heading: 'THE NINE PLANES',
    accent: '#bfe9ff',
    body: [
      'The Nine are HOME — a provincial cluster that holds the head of the nail.',
      'Eighteen grander planes lie beyond them, and a farther ring of twenty-seven',
      'whose laws the nail never named. Fifty-four in all.',
      '',
      'Between each plane, the INTERPLANAR MARCH: a country you must cross',
      'while the Unmaking eats the west. Houses paint their writs on it.',
      'Then the portal Ω, and down again.',
      '',
      'Cavaliers ride mounts from every world — coursers, pegasi, living flame,',
      'rime-elk, and worse. Few riders return. Fewer still are sung of.',
    ],
  },


  story2: {
    heading: 'MOTION IS MAGIC',
    accent: '#e8c268',
    body: [
      'A cavalier\u2019s power is not in books but in the GALLOP. Speed becomes',
      'spellfire. Six spells, all bought with motion. Stand still and you are',
      'a target. Ride, unleash, and ride again — this is the whole art.',
      '',
      'The Ostlers\u2019 Guild hoards the finest mounts, and mostly hands them over',
      'with a handshake. The second stables are not for sale: they are entered',
      'against your name in the Register, and they persist between journeys.',
      '',
      'The First Rider fastened the Eighteen Points of the Kit before the Ninth',
      'was struck, and nine more on the horse — half as many: five plates, the cloth,',
      'how they are shod, the stirrups, and the seat. I opens both. The Guild still',
      'issues the lamp, the reins, a chapter saddle, and chapter irons.',
      '',
      'Take up the reins. The Nine hold the nail. The Outer Eighteen are its length.',
    ],
  },


};

Object.assign(STORY, MYTH);   // V1140_CALENDAR — the four pages of the Count join the story

// ---- TUTORIAL SCREENS (each has a live mini-diagram drawn in game.js) ----
export const TUTORIALS = {
  tutorial1: {
    heading: 'RIDING & MOMENTUM',
    accent: '#8fd694',
    demo: 'ride',
    body: [
      'WASD or ARROW KEYS to ride one tile per turn.',
      'Keep the SAME heading to build SPEED (momentum) — watch the bar fill.',
      'Turning or stopping bleeds speed. A stationary rider takes DOUBLE damage.',
    ],
  },


  tutorial2: {
    heading: 'CHARGE-CASTING, TRAMPLE & GRAZE',
    accent: '#ff8a3c',
    demo: 'cast',
    body: [
      'Press 1 \u2013 6 to cast. Hold a number to preview the charge lane first.',
      'Casting SPENDS all speed. Most spells CHARGE you forward, trampling the lane.',
      'A near-miss GRAZES. A kill from pure graze scores big.',
    ],
  },


  tutorial3: {
    heading: 'SECRET WALLS & POWERUPS',
    accent: '#ffd76a',
    demo: 'secret',
    body: [
      'Some walls shimmer with a \u25ca — they are HOLLOW. CHARGE one at speed',
      'for essence, healing, buffs, or a piece of the KIT. Deeper rooms hide a',
      'named unique. When it falls, a named fastening of the slate hits the floor.',
    ],
  },


  tutorial4: {
    heading: 'THE INTERPLANAR MARCH',
    accent: '#bfe9ff',
    demo: 'march',
    body: [
      'Between planes you ride the MARCH. Terrain costs travel; roads are cheap.',
      'SPACE makes camp: the day turns, and the Unmaking takes another league.',
      'Towns hang arms over the gate. The country is painted in their colours.',
      'C cooks over the fire. T a tap-room. F a guardian. \u03a9 to descend.',
    ],
  },


  tutorial5: {
    heading: 'WARDENS & THE ATLAS',
    accent: '#ff5566',
    demo: 'warden',
    body: [
      'A WARDEN stands on each stanchion. Braced, it shrugs off a standing rider.',
      'Only a CHARGE at speed opens it. Then ride — wrath follows.',
      'The corner map keeps a CENSUS: what is on this plane, named and counted.',
      'TAB opens the Atlas: this plane, and the whole descent.',
    ],
  },


};

// ---- COMMAND REFERENCE ----
export const COMMANDS = [
  ['?', 'In-saddle command plates. Click a \u25cf or a tab to jump.'],
  ['\u2190', 'DIFFICULTY (title and pause): seven settings, Storybook to'],
  ['', '      Emperor’s Folly. \u2190 \u2192 or click fiddle it mid-life; a point is'],
  ['', '      worth the setting in force at the moment it is earned.'],
  ['E', 'In the pause: THE EMPERORS LIST -- every reign and interregnum of the'],   // V1134_IMPERIUM
  ['', '      journey, with its regnal numbers and how many turns each lasted.'],
  ['H', 'When the Seat changes hands the game pauses with the news: ENTER rides'],
  ['', '      on; H ends the journey for the Hall of Riders, if the score qualifies.'],
  ['F8', 'FLIGHT RECORDER: download the last moments worth replaying -- every'],   // V1132_FLIGHTREC
  ['', '      battle and ceremony that opened, and the threshold before it --'],
  ['', '      as one file, to hand to whoever is fixing the game. Nothing is sent.'],
  ['F9', 'DEBUG: invincible. Death is politely declined.'],
  ['F10', 'DEBUG: ELEVATE a fifth of the way to Emperor per press (five at'],
  ['', '      most, never the throne) -- parcels, planes, fame, dubious'],
  ['', '      clientela and a little capped jealousy, for testing the 4X.'],
  ['', '      v9.44: each press also hires 2 elite retainers in elite gear,'],
  ['', '      grants 2 extreme pack items and 2 grand phials, and modestly'],
  ['', '      boosts garrisons and armies -- so the plates can be tested.'],
  ['G', 'In a town: ride straight out through the gate, from anywhere.'],
  ['.', "Moria's run: . then a direction -- run until a wall, a foe at"],
  ['', '      hand, or anything worth stopping for. In town as in the wild.'],
  ['', '      ↑↓ or the wheel scroll a plate that is longer than the panel.'],
  ['K', 'THE DOMINION. Once you hold ground a bar appears at the top of the'],
  ['', '      screen and grows as you rise — your parcels, what lives in them,'],
  ['', '      what they make, and the five stores beyond essence and coin.'],
  ['', '      From the page: K towns · J stores · H house · O muster ·'],
  ['', '      G the POWERGRAPH · V the succession. The POWERGRAPH is board'],
  ['', '      power. The Company\u2019s BITE is the column, the ground, and'],
  ['', '      sworn houses.'],
  ['L', 'On STORES, HOUSE, MUSTER or THE BOARD: the long roll — the full'],
  ['', '      page behind the ledger (the throne room, the feudal pyramid,'],
  ['', '      the officers\' saddle gates, works by number). L again returns.'],
  ['↑', 'THE ROAD UP. Every plane has open country between its galleries —'],
  ['', '      towns, farms, roads, rivers. Its ↑ is the way out of the plane;'],
  ['', '      > on it, or ride onto it. A few towns stand deep in the galleries'],
  ['', '      instead: ride onto the ⌂ and ask for the writ at the gate.'],
  ['z', 'CALL ON WHAT YOU ARE WEARING. On the kit page, invoke the magic in'],
  ['', '      the piece under the cursor — a cloak blinks, a shield braces, a'],
  ['', '      helm reads the ground. Armour that is magic keeps its bonuses.'],
  ['b / B', 'At a house town: bribe the gate, modestly or hugely. It is'],
  ['', '      remembered either way, and hugely is remembered longer.'],
  ['j / k', 'Down and up in the kit and the pack, for hands that expect it.'],
  ['V', 'The SUCCESSION — four roads to the Seat, who else is walking'],
  ['', '      them, and who has combined against you. Press a claim from here.'],
  ['R', 'THE RUMMAGE. When the pack is full, every follower looks through it'],
  ['', '      at once: fastens what is an upgrade, carries what nobody can wear,'],
  ['', '      pockets draughts and rations of a utility nature. You keep one'],
  ['', '      healing draught. On the March it is R (r is the larder).'],
  ['n', 'Name your mount. A name you give her can always be replaced;'],
  ['', '      a name the world gives her cannot.'],
  ['MORE (thumbs)', 'Pages every in-saddle verb on a phone. Same keys as here.'],
  ['WASD / Arrows', 'Ride one tile (build SPEED by keeping heading)'],
  ['— on the MARCH', 'Travel one tile; terrain costs differ, roads are cheap'],
  ['1 \u2013 6', 'Cast: Cinder Burst / Frost Nova / Chain Bolt /'],
  ['', '      Verdant Snare / Umbral Cleave / Sundering Charge'],
  ['Hold 1 \u2013 6', 'Preview the charge lane before you spend the speed'],
  ['l then a direction', 'Look along a heading (names what you can tell)'],
  ['L', 'Look around — everything in sight, summarised'],
  ['O', 'THE COMPANY — who rides with you, at readable size. Shows the'],
  ['', '      commander (you and your mount share one pool) and every'],
  ['', '      follower with their bond, hitpoints and planes served.'],
  ['', '      The tally reads SOULS and BITE. BITE is the fighting figure:'],
  ['', '      the column, the ground, and sworn houses. The souls beside'],
  ['', '      it are the people in that count. The ribbon is only who lives'],
  ['', '      on your ground. Fealty and the POWERGRAPH are board power.'],
  ['', '      The muster beyond the party fights with you as a COLUMN: every man'],
  ['', '      still on the road throws his strength in, so having people wins you'],
  ['', '      fights. They pay themselves a wage, spend it on a better blade, and'],
  ['', '      a squad gone to hold a parcel fights where it stands, not with you.'],
  ['', '      They keep a share of every fight’s spoil and spend it on better'],
  ['', '      blades; a fight larger than one-on-one cuts away so you can watch'],
  ['', '      it progress, and a house war stages wing against wing.'],
  ['H', 'THE HONOUR \u2014 the status page. What you hold, of WHOM, and who'],
  ['', '      holds of YOU. Subinfeudation is a chain you are a link in, not'],
  ['', '      a ladder you stand on top of, so it is drawn both ways: the'],
  ['', '      patron who spoke for your first parcel and everyone above them,'],
  ['', '      against your officers, your client towns and your parcels. A'],
  ['', '      reckoning at the foot gives every figure its rank among the'],
  ['', '      rival houses. At the stirrup it says, in one line, that you'],
  ['', '      hold nothing and nothing is held of you \u2014 which is not a'],
  ['', '      deficiency, it is the whole of the game so far.'],
  ['RIDE INTO A LORD', 'THE AUDIENCE \u2014 a lord is spoken to, not announced. What'],
  ['', '      they say is joined from three sources that often disagree:'],
  ['', '      what they SAW themselves, what they HEARD from the heralds,'],
  ['', '      and what your name is worth. A witness beats a rumour \u2014 a'],
  ['', '      lord who was there believes what they saw, whatever is being'],
  ['', '      said, which is why a rumour can be argued with and a memory'],
  ['', '      cannot. 1\u20136 answers \u00b7 ? shows where each line came from \u00b7'],
  ['', '      ESC takes your leave, which is always possible and never'],
  ['', '      free. Every reply costs something somewhere.'],
  ['RESIDENT OR ROAMING', 'A house is either KEEPING ITS HALL or OUT ON THE ROAD, and'],
  ['', '      the trade runs both ways. A seated lord musters at full'],
  ['', '      strength anywhere they hold and hears the news late and'],
  ['', '      wrong \u2014 and cannot be met at all except by walking into'],
  ['', '      their hall. A ROAMING one is out with their best captains,'],
  ['', '      so the house fields less at home, but they arrive before the'],
  ['', '      news does and can be ridden into on their own ground like'],
  ['', '      any other rider. What is said at that audience moves the'],
  ['', '      real board: their favour changes, and every rule that reads'],
  ['', '      favour changes with it. Watch for it on the Honour page \u2014'],
  ['', '      a liege who keeps the hall is a liege you must go to.'],
  ['TAB \u2014 THE ATLAS', 'TWO SCALES. The LATTICE first: the Planar Reach is 54'],
  ['', '      connected regions and every plane is six, all one geography.'],
  ['', '      Cells are tinted by biome, barred edges are drawn in red (you'],
  ['', '      cannot cross those), holders are ringed in their own tincture'],
  ['', '      so a frontier is two colours meeting, \u2726 is you, \u25bc and \u25b2 are'],
  ['', '      crossings, \u2302 is a town. The section you stand in wears the'],
  ['', '      glyphs of what is in it, and the corner map counts every kind'],
  ['', '      of thing on the plane beneath it. L flips to the local map.'],
  ['TOWNS', 'A PLACE YOU WALK INTO. Ride up to one and choose where to'],
  ['', '      come IN: at the gate like anybody else, or straight to the'],
  ['', '      market, or to the hall. Whichever you pick you are then in'],
  ['', '      the town and may walk anywhere. Every building carries its'],
  ['', '      own glyph and colour so you know which is the inn before'],
  ['', '      you go in; standing on a DOOR opens it, and standing on the'],
  ['', '      GATE rides you out. A street damps momentum rather than'],
  ['', '      forbidding it \u2014 cantering through a market is possible,'],
  ['', '      rude, and remembered. The plaza lets you pass without cost;'],
  ['', '      the garden slows you. S opens the market in sell mode.'],
  ['', '      Click a building to walk to its door.'],
  ['THE WATERS', 'A town on water brings the water IN. A river runs down its main'],
  ['', '      street with bridges over it; a port sits inside its own sea'],
  ['', '      gate; a cove curls around a bay. Every March keeps a port, a'],
  ['', '      coast and a river town, and what the water IS — glass, ice,'],
  ['', '      blackness, ley, living green — is the plane’s own.'],
  ['F at a HARBOUR', 'THE FERRY — across the water to the far quay, for the price of a'],
  ['', '      day. Runs on the tide; when it is out the ferryman says so.'],
  ['B at a PORT TOWN', 'THE BOATWRIGHT — for essence she fits the mount with sea legs,'],
  ['', '      so the deep costs one for the rest of this March, any mount.'],
  ['J on the QUAY', 'NAVAL HANDS — oarsman, bosun, navigator, shipmaster, by depth.'],
  ['RIDE THE DEEP', 'Only a water-bred mount swims the deep at cost one; any other'],
  ['', '      is refused it but wades a ford. On the deep the sea may raise'],
  ['', '      a HULL — the naval lane, a boarding fight you can win or swim'],
  ['', '      clear of. FLEETS ride the board: a house is worth two galleys'],
  ['', '      per seaboard it holds, and the Tidewrights work banks yours.'],

  ['MOUSE WHEEL', 'ZOOMS, in every roguelike view \u2014 a plane, a town, and the'],
  ['', '      Reach lattice. The log band and the command plates keep the'],
  ['', '      wheel where they already had it.'],
  ['CLICK THE KIT', 'On the equipment and pack pages the LEFT of a line selects'],
  ['', '      it and the RIGHT of the same line acts: takes a piece off if'],
  ['', '      something is worn, puts one on if the slot is empty.'],
  ['–  □  ✕', 'The spell bar, the event log and the party pane each carry'],
  ['', '      a window triple in their corner. – scrunches it to a visage'],
  ['', '      that still tells you something, □ puts it back, ✕ puts it'],
  ['', '      away entirely and leaves one pip to bring it back. The spell'],
  ['', '      bar returns on its own the moment you press a spell key.'],
  ['', '      Modals — the market, the Atlas, the kit — keep the plain red'],
  ['', '      X instead: you are INSIDE those, not looking past them.'],
  ['', '      Home resets all three at once.'],
  ['Home', 'Reset Navigation Panes. Puts the spell bar, the event log and'],
  ['', '      the party pane back at once, on a plane, in a town, and on'],
  ['', '      the march. The corner triple in those views does the same,'],
  ['', '      one pane at a time.'],
  ['ESSENCE ✦', 'Once you have a following, essence can stand in for speed. A'],   // V1135_OVERCHARGE
  ['', '      dim spell card shows its price (padlock, number, ✦): click it,'],
  ['', '      or press the spell key twice. It is a bad trade on purpose; the'],
  ['', '      same spell rushed again costs more (it cools each new plane), and'],
  ['', '      rank and power ease it, a little more near the throne.'],
  ['ONE TILE, TWO ANSWERS', 'Hover the MIDDLE of a tile and it tells you about whoever'],
  ['', '      is standing there — a foe’s condition, a retainer’s rank and'],
  ['', '      how many follow him, a stranger’s disposition. Hover the'],
  ['', '      CORNERS and it tells you about the ground underneath them'],
  ['', '      instead. The glyph is drawn in the middle, so the middle is'],
  ['', '      the creature and the margin is where the floor shows.'],
  ['', '      x examines properly; the hover is the lighter answer.'],
  ['THE LOG READS BOTH WAYS', 'The band on the left scrolls UP through history with the'],
  ['', '      wheel, and ALONG a long line with shift+wheel (or a'],
  ['', '      sideways flick, or SHIFT+LEFT/RIGHT). That bar'],
  ['', '      is measured against the LONGEST LINE IN THE WHOLE LOG, so'],
  ['', '      it is there at every vertical position or at none — you'],
  ['', '      never have to scroll to the bottom to find it. END puts'],
  ['', '      both back: newest line, left margin.'],
  ['BACKSPACE', 'A full alias for ESCAPE everywhere except the two text-entry'],
  ['', '      screens. ESC keeps everything it has ever done; this is'],
  ['', '      simply a second key that does it, because browser fullscreen'],
  ['', '      eats ESC and the page never sees it.'],
  ['EVERY CROSSING IS BLIND', 'Stairs, moongates and rifts all put you somewhere you did'],
  ['', '      not choose. You know you are going down, or through \u2014 not'],
  ['', '      where to. The sanctioned stair is merely BIASED toward the'],
  ['', '      plane beneath you; a moongate throws you across the sky; a'],
  ['', '      ley-rift puts you anywhere at all, which is the whole'],
  ['', '      objection to it.'],
  ['THE GATE NETWORK', 'A moongate\u2019s first throw is blind, and is entered. The'],   // V1197_CURRENT
  ['', '      same gate lands you where it landed you before, and the'],
  ['', '      country it threw you to remembers the way back. Stairs'],
  ['', '      and rifts are still blind.'],
  ['THE FOLD', 'The late privilege of arriving where you MEANT to. Gated'],
  ['', '      three ways: seated or better (the Reach does not fold for'],
  ['', '      the unseated), three stanchion wards read (you cannot fold'],
  ['', '      what you have not read), and essence by the distance. A'],
  ['', '      refusal always names the gate that stopped you.'],
  ['D \u2014 on the HONOUR', 'Leave an officer and their squad holding a parcel. Ground with'],
  ['', '      somebody on it stops being CUT OFF and yields again \u2014 which is'],
  ['', '      how the ascent gets past two parcels, since a rider can only'],
  ['', '      ever be in one place. Needs a promoted man WITH a unit under'],
  ['', '      him: a title is not a command.'],
  ['R \u2014 on the HONOUR', 'Call a detached officer and their squad back to the column.'],
  ['R — on the SCORES page', 'Clear the Hall of Riders back to defaults (asks first)'],
  ['HOVER THE MOUSE', 'THE AID SYSTEM — point at anything on the field and it names'],
  ['', '      itself. Says exactly what l would say, because it is the same'],
  ['', '      description. "You cannot make it out from here" is shown too.'],
  ['M — on the MARCH', 'THE MARKET. Chapter houses keep one; bigger towns keep more'],
  ['', '      The Reach and the outer planes keep a Lancewright and a'],
  ['', '      Harness-maker as often as a Provisioner. A hard plane stocks'],
  ['', '      harder steel. 1–8 picks a house · a–w buys · TAB swaps to'],
  ['', '      selling · ESC out'],
  ['S — on the MARCH', 'THE MARKET in SELL mode — opens the shelf with your pack already'],
  ['', '      showing, so the sale is one key fewer. Works in a town too.'],
  ['— THREE CONTAINERS', 'Moria had two. This has three: the animal carries things too.'],
  ['', '      All three work BOTH in the saddle and on the March.'],
  ['i', 'THE SADDLEBAG — the mount’s provisions. Fodder, tripe, what it eats'],
  ['p', 'THE PACK — gear you CARRY. Lettered a–w; the letters shift'],
  ['e', 'THE KIT — what you and the mount WEAR, and what it is doing.'],
  ['', '      Lettered by slot (a–r rider, 1–9 saddle). A slot keeps its'],
  ['', '      letter whether or not anything is in it.'],
  ['f', 'LOOSE a shot down your facing. Needs a launcher HELD (not'],
  ['', '      wielded) and matching ammo in the pack. It is the one attack'],
  ['', '      that does NOT spend your momentum — weaker than a'],
  ['', '      charge-spell, and usable while you are still closing. Foes'],
  ['', '      that shoot at you drop their quivers.'],
  ['d', 'DROP the highlighted thing out of the pack. On the ground at'],
  ['', '      your feet, where you can pick it up again — not destroyed,'],
  ['', '      and not sold. On the March there is no ground, so it goes'],
  ['', '      into the baggage of whoever is nearest instead.'],
  ['', '      d is a MOVE key everywhere else. Inside a container the'],
  ['', '      container decides what a letter means, the same way w means'],
  ['', '      wield in here and walk out there.'],
  ['w', 'Wear or wield — asks the PACK; the item moves into the KIT'],
  ['T', 'Take off — asks the KIT; the item returns to the PACK'],
  ['/', 'While picking an item, swap which list you are looking at'],
  ['U', 'Use — eat, drink a phial, enact a writ, or zap a device from the pack'],
  ['q', 'Quaff a potion — a phial or a draught from the pack (Q is the spring)'],
  ['r', 'Read a writ (?) — the paper spends itself'],
  ['Q', 'Drink from a spring you stand on — you OR the mount'],
  ['y', 'Answer somebody who has just spoken to you'],
  ['x', 'Examine the tile under you'],
  ['S', 'Search adjacent stone for hollow walls (a charge at SPEED 2 opens one). At a plane counter, S sells instead'] /* V1189_DOORWAYS */,
  ['— THE TWO PRICES', 'Speed is not flavour. Two things in the game cost it outright:'],
  ['', '      a hollow wall wants SPEED 2 · a stanchion ward wants 2 rising'],
  ['', '      to 12 by the 27th plane. Ride straight to build it; turning'],
  ['', '      sheds it and casting spends all of it. Too slow at a portal and'],
  ['', '      you still descend — the ward simply holds, and says what it wanted.'],
  ['> / <', 'Descend / climb when you stand on Ω or stairs'],
  ['E', 'On a carcass: butcher. Else feed — the favourite makes them lean in'],
  ['C', 'Cook raw meat, or tin offal into a tripe ration'],
  ['R at a Seat', 'Requisition the mount\'s proper food from the Provender'],
  ['F at a Seat', 'The Forge — this mount\'s harvest, then its Career'],
  ['i', 'Open the saddlebag (fodder)'],
  ['I', 'The Kit: pack (23), rider above, Nine Points of the Saddle below'],
  ['g  or  ,', 'Pick up a sack or a piece of kit under you'],
  ['G', 'Give — pass something from the pack to a follower. They wear it if it is better'],
  ['t', 'Trainer if beside Ψ; else throw tripe (combat writ — only helps)'],
  ['T', 'Trade mount at a trainer \u03a8. Her tack comes off into your pack'],
  ['Space / .', 'Wait in place (also swears Guild oaths)'],
  ['— on the MARCH', 'Make camp: the day turns, and the Unmaking advances'],
  ['P', 'Pause (CAPITAL P — lowercase p is the pack; ESC also pauses) menu  ·  ESC ends the run from the pause menu'],
  ['Q', 'Close the window, twice, from the title or from pause, when this saddle can. A customs page still files its writ with Q.'], // V1183_LEAVE_WINDOW
  ['PAD', 'A standard pad needs no toggle. Xbox, DualShock (USB or Bluetooth), and DualSense (USB) all ride. The ribbon names the verb. Prompts use the pad in your hands.'],
  ['ESC', 'Pause  ·  press ESC again from pause to end the run'],
  ['X', 'Cycle attract screens. Click a ● to jump to any page.'],
  ['M', 'Toggle mute'],
  ['Enter', 'Begin a journey (register a name first)'],
  ['J', 'Continue a saved journey \u2014 eight named files'],
  ['TAB', 'The ATLAS \u2014 this plane large, and the whole descent'],
  ['\u2014 at a Guild Seat', '1-6 swear or forswear a stricture of the Cavalier\u2019s Code'],
  ['[ / ] at a Seat', 'Cycle who rides at your left — the lead'],
  ['Y at a Seat', 'Post a companion back to the chapter (they live)'],
  ['Y at a house town', 'A word at the gate. g a gift · a ask aid · t press if a lord rides with you (a seat may stall a new baron)'],
  ['F at a guardian', 'Set to — fight it instead of paying or riding it down'],
  ['1 / 2 / 3 in the Library', 'Concepts · Bestiary · Houses'],
];

// In-saddle briefing plates. Pulled with ? during a journey: a paged
// command plate over the live ride, one subject per plate.
export const REF_PLATES = [
  {
    id: 'ride',
    title: 'THE RIDE',
    rows: [
      ['WASD / Arrows', 'Ride one tile. Keep the heading to build SPEED.'],
      ['MORE (thumbs)', 'Pages every verb. The buttons spell the same keys as this plate.'],
      ['Space / .', 'Wait. A stationary rider takes double.'],
      ['Hold 1 \u2013 6', 'Preview the charge lane before you spend the speed.'],
      ['l then a direction', 'Look along a heading. Fog hides what you cannot tell.'],
      ['L', 'Look around — everything in sight.'],
      ['x', 'Examine the tile under you.'],
      ['S', 'Search adjacent stone for hollow walls. (At a plane counter: sell.)'],
      ['E', 'On a carcass: butcher. Else feed. Some want the tin, some want it raw.'],
      ['C', 'Cook raw meat, or tin offal into a tripe ration.'],
      ['i', 'Open the saddlebag.'],
      ['I', 'The Kit — pack, then worn: rider above, Nine below.'],
      ['g  or  ,', 'Pick up a sack or a piece of kit.'],
      ['G', 'Give from the pack. A follower wears it if it is better.'],
      ['t', 'Throw a tripe ration: a combat writ. It only helps.'],
      ['T', 'Trade the mount at a trainer \u03a8. g puts a retainer up — he pays first from his keep.'],
    ],
  },

  {
    id: 'pad',
    title: 'THE PAD',
    note: 'Xbox, DualShock, and DualSense reach every verb. There is no toggle to flip.',
    rows: [
      ['Stick / D-pad', 'Ride. Keep a heading to build SPEED.'],
      ['Right stick', 'Pick a verb on the ribbon. The lit one is the one you use.'],
      ['A / Cross', 'Use that verb on the ride. Confirm everywhere else. Begin.'],
      ['B / Circle', 'Pause. Back. On the pause plate, twice ends the ride.'],
      ['X / Square', 'Wait. Camp on the March. Files on the title. Keep the journey while paused.'],
      ['Y / Triangle', 'Look along a heading. Erase a file in the register.'],
      ['LB / L1, RB / R1', 'Page the verb ribbon.'],
      ['LT / L2, RT / R2', 'Pick up. Loose a shot.'],
      ['View / Share / Create', 'The command plates. Create is the DualSense name for Share.'],
      ['Menu / Options', 'Pause.'],
      ['Stick-click', 'Kit on the left, Honour on the right.'],
      ['Touchpad click', 'Look around, on a DualShock or a DualSense.'],
      ['Title', 'The shoulder pages the attract. Confirm begins. The west button opens the files.'],
      ['Close the window', 'On the title, Back twice. On pause, the gold control does, and Back still ends the ride.'], // V1183_LEAVE_WINDOW
      ['A name', 'The register grid moves with the stick. The west button picks a letter.'],
      ['Glyphs', 'Xbox shows A B X Y. DualShock shows Cross, Circle, Square, Triangle, Share. DualSense shows Create.'],
    ],
  },

  {
    id: 'cast',
    title: 'THE CAST',
    note: 'Casting spends ALL speed. Ride, unleash, ride again.',
    rows: [
      ['1  Cinder Burst', 'Charge-blast. Trample, then fire ahead.'],
      ['2  Frost Nova', 'Hold ground. A freeze around you.'],
      ['3  Chain Bolt', 'Charge-lance, then a bolt down your facing.'],
      ['4  Verdant Snare', 'A rooting wake behind you.'],
      ['5  Umbral Cleave', 'Scythe both flanks as you pass.'],
      ['6  Sundering Charge', 'Longest charge. Biggest blast. Shatters walls.'],
    ],
  },


  {
    id: 'march',
    title: 'THE MARCH',
    rows: [
      ['WASD / Arrows', 'Travel. Terrain costs differ; roads are cheap.'],
      ['Space / .', 'Make camp. The day turns. The Unmaking advances.'],
      ['C', 'Cook over the trail fire. A Seat kitchen tins offal.'],
      ['R at a Seat', 'Requisition the favourite from the Provender.'],
      ['T at \u25a0', 'The tap-room, if the town keeps one.'],
      ['t at \u25a0', 'Press the hall to bring the town over to your house.'],
      ['Y at \u25a0', 'A word at a house town. g a gift · a ask aid · t press (a sworn lord; a seat may stall a new baron) · r return what is theirs.'],
      ['M at \u25a0', 'The market. Reach towns keep steel and harness, not just rations.'],
      ['o', 'Order your nearest wrights to the square under you: the best work the ground allows.'],   // V1150_HELP_O
      ['g', 'Point at a seen square, then g: the same order, on that square. A town of yours takes its walls.'],   // V1160_VERSION
      ['o  o', 'Fortify it instead: stockade, fort, fortress. A fort bars other houses.'],
      ['ride at a fort', 'Twice: assault a rival house\'s walls. A SIEGE: rams, towers, ladders.'],   // V1151_HELP_SIEGE
      ['in your fort', 'A rival host that reaches you must assault your walls.'],
      ['at a ford', 'A host met at a ford or a bank is fought across the river: the bridge, the ford, the far bank.'],   // V1152_VERSION
      ['on the field', 'Right-click sends the company you have marked. A ram, a tower or ladders work the stretch you pointed at. A ram still only beats a gate. A move across a river goes to the nearest crossing that is open, and then on.'],   // V1161_VERSION
      ['a hot sale', "An ostler or a merchant may sell you a real house's horse or steel, out of spite, for pay, or by mistake. A town that knows you, a badge that likes you, or one of your people tied to that seller, makes a plot rare. When the owner's people see a mistake, Y returns it."],   // V1162_PROVOCATEURS
      ['a plea', "A town of yours may beg. Most towns keep a low ring and can receive you. Y brings you through it, inside the walls, with your people. N leaves the guard to hold; so does letting it stand until the host reaches the walls, or riding off that road. Rarely you arrive a little outside your own gate: the town is with you, and its engines shoot from the wall. A red fortress is a siege, unless the fight is past 9 to 1."],   // V1163_SIEGE_PLEA
      ['Ω', "Ω names the plane under the ground you are crossing. The stair opens that plane."],   // V1164_PLANE_AHEAD
      ['the levy', "The thousands under a levy are peasants off the ground nearby, the same call-up on both sides. Open country turns out more than a pass or a marsh. On the great day both sides call many. A richer house cobbles them a little better: one brass nail on the pole, never a retainer's harness."],   // V1165_LEVY_BLING
      ['the ground', "A camp or a town stands where the ground holds it: under a scarp, up terraces, across a gorge, on a col, a spur, a crown or a table, on the point between two waters, in a river's bend, on a headland, in a mere, behind a thicket. On the field its wall closes only the open front. Past its ends the rock, the drop, the water or the mire is the wall, and a company can go round, slowly. The other side's general knows it too, and a garrison turns a company to meet whoever gets inside. Z fights a siege out at the field's own rules."],   // V1168_LIE_OF_THE_LAND; V1168_GO_ROUND; V1169_GARRISON; V1170_SIEGE_RESOLVE
      ['the hosts', 'Armies ride the March in five sizes: a war-band, a raid, a host, an army, a great host. A house sends what it can spare, more the more it resents you; outlaws and warp vanguards grow with the March and your rank; friends come larger the more you are threatened, and a large one rides with you into your next fight. Two hundred men or more, and it is fought on the field. Crown yourself early and the houses that did not back you combine.'],   // V1172_HOSTS
      ['the burning script', 'The stanchions are cut in a script that burns as it is read, and others write in it for that reason. The augurs read a spent seal for an omen. The wrights keep each fort\'s plan in it: read fresh before a siege, the engines strike where it is thin. A pretender forges it for a manifesto. The Bureau keeps the Guild\'s tariff in it. A horse\'s papers are sealed in it, and planted papers name another horse. The Assize sits as long as its ordo takes to burn.'],   // V1171_BURNING_SCRIPT
      ['downfall', 'Fortune can take any house down, yours too. An Emperor who loses a great or pitched battle, or whose lands a rising ravages, answers to a council of the houses: feud deposes, kin and oath stand by the Seat, the rest by favour. Unseated, the Seat falls empty; stripped, the ground goes and the rank on it falls. And rarely the country rises behind a pretender, nests and peasants together, against a house with ground to burn.'],   // V1170_DOWNFALL
      ['the vote', 'The Assize seats the heaviest claim it can hear. If that claim is not yours, someone else is Emperor. A tie does not elect you. A silence acclamation cannot crown you over a heavier claim.'],   // V1178_VOTE_SEATS
      ['the seams', 'Beside a seam the ground bites. Bramble takes a stride of speed; a turn on ice spins you out; slag is hot; a brass lattice arcs; a void-knot draws on a rider standing still. Open a seam of that stone and its Cadastre sheet is filed against your name: it will not do it to you again. The ground never kills.'],   // V1190_NOTES
      ['the plates', 'Every plate of the Cartulary, the Cadastre and the Practicum that says IN PLAY is. Under its line each says how often it has been called on this journey.'],
      ['Nightstep', 'A Nightstep cast is kept in hand: the next blow that would kill you lands on the dark instead, and sets you three tiles back.'],
      ['the threat ink', 'The floor a foe can strike next turn is printed rose; the Cinder wake burns orange where it lies. What the Threat Map knows, the glass now shows.'],   // V1191_NOTES
      ['heard', 'In the caverns a foe close enough to hear wears pale blue on the map and is named (heard). The rock carries eight tiles.'],
      ['the card', 'At a chapter town the gate honours your Requisition card once: a free quiver from the Bureau. At a Guild Seat the number row now swears the whole Code - 1 to 6 the taught six, 7 8 9 0 - = the Withheld, whose oaths pay essence on a plane cleared.'],
      ['the argument', 'The plates print the weighing honestly. They cannot print the hearing: on the day, the argument can move a close claim either way, and a seated Emperor weighs heavier for sitting. Inside that margin a press is a gamble.'],   // V1192_NOTES
      ['the sky', 'Each day on the March has a sky. Rain costs the day a step and a storm a third of it; a waded ford costs four under rain and five in a storm, and a storm ford bites. Ride a storm out, or read that country\u2019s obelisk, and its Weather Book is yours: the day keeps its measure there. Wade a ford in fair water and that country\u2019s Water Table is yours: its fords stay at three.'],   // V1197_CURRENT (11.96)
      ['the tack', 'The road wears the tack, rough ground three times as fast. Left a week it galls her and each day is a step short. A night\u2019s camp mends some. An inn\u2019s ostler makes it whole and enters it in the Terrain Ledger: after that it wears half as fast.'],
      ['a plane\u2019s heart', 'Foes are shaken when a comrade falls within six tiles, and all of them when the warden falls. A shaken foe breaks and runs for six turns, once. The warden\u2019s own household breaks sooner.'],
      ['the full measure', 'A wayside shrine restores your essence to the most you have carried at once on this journey, besides its boon.'],
      ['the gates', 'A moongate you have used lands you where it landed you before. Its first throw is still blind.'],
      ['the council\u2019s ground', 'At the Assize, ground in two plane families is heard louder, and a house still holding the first ground it took has that much more on paper. The same for every house.'],
      ['the Landsraad', 'Every fourth season it sits on every house: Censure, a Fine, or Attainder. Returned kit and endowed towns speak for you. The Customs page shows your standing.'],   // V1197_CURRENT (11.97)
      ['a wolf\'s head', 'A death or a ruinous Attainder may be broken from. The house is outlawed: heavier hosts, halls shut, no tithe and no share of the Ways. F on the Customs page pays the redemption. Break an outsider host and the Seat pardons the service. Something of a folk hero, and the Ballad, stay.'],   // V1198_WOLFS_HEAD
      ['J on the field', 'Missile companies hold fire, or fire at will. F is still the retreat.'],   // V1197_CURRENT (11.95)
      ['kept in the save', 'Cadastre sheets you have filed, and how often each plate has been called on, now survive putting the journey down.'],
      ['made an example', 'Lose a hearing heavily and the Assize may open your books: parcels escheated, electors burned, your arms abated on the worst of it. Daring to be Emperor on a thin weighing is how examples are made. Win, and the houses stay jealous a while: hosts swell and pretenders press sooner until the crown cools.'],
      ['their own forms', 'On the field the nest peoples stand in their own shapes now — the small, the hunched and horned, the tall, the tailed, the winged. The human peoples keep the human mesh. A foe known by sight is named whole: examine (l) recalls its reach, its blow, and the arcana that answers it.'],
      ['SIGHT', 'How far the hover tells all and the March reveals: five more for every rider; +SIGHT on gear, the mount\'s tack and the company\'s eyes, as far as the map.'],   // V1155_VERSION
      ['a seam ◌', 'An exotic in the ground — unseen until something first shows you it (a lens-jelly carried, an obelisk, the Forge, a Bloodwrit, a fort taken). Step on it to work it.'],
      ['F  q–i', 'At a town\'s forge, under the fodder board: THE EXOTIC WORK. Eight pieces for rider and mount, every one with SIGHT.'],
      ['X  the deeds', 'Under MOUNT MASTERY: THE DEEDS, 56 career honours earned across journeys; hidden ones stay fogged until done.'],
      ['traditions', 'A wing takes its tradition to the field: a house\'s household schools, your followers\' own. Chirurgy mends, Drill holds, Lamplight lights the archers. The card names it.'],   // V1156_VERSION
      ['the walls', 'A besieged place\'s wall follows its plan: a ring curves, a star fort juts and recedes, a castrum runs straight with its towers out.'],
      ['the coronation', 'The houses that stood for you and against you ring your arms, each shield as large as its stake on that side. An accession nobody opposed stands every house with you. Point at a side to open it and read every name.'],   // V1159_VERSION
      ['town walls', 'At a town of yours: Raise its walls (or o at its gate), from a palisade to the great land walls. At a rival\'s walled town: Lay siege; each circuit is its own siege.'],   // V1158_VERSION
      ['the minimap', 'In battle, bottom-left: yours blue, theirs red. Click it to look there; drag across it to turn the view.'],
      ['red walls', 'A nest keeps the walls its people already have: a gnoll kraal, a kobold tunnel mouth, a boggart bog-hall. Hill-clans and reavers hold a castrum, and deep it is their red city. Rarely, where the ground chokes — a point above the water, or a neck between peaks — a band throws a palisade across it.'],   // V1159_RED_FORTS
      ['the ground', 'Every field on the March has a shape: a pass, a ridge, a defile, a shore, a mesa, a crater … by the plane.'],   // V1153_VERSION
      ['F at a Seat', 'The Forge — file a career-feed reduction.'],
      ['F', 'Set to \u2014 fight a guardian instead of paying.'],
      ['\u03a9  or  >', 'Descend when you stand on the way down.'],
      ['<', 'Climb stairs back to the March.'],
    ],
  },


  {
    id: 'seat',
    title: 'THE SEAT',
    note: 'Sworn and posted only at a Guild Seat on the March.',
    rows: [
      ['1 \u2013 6 at a Seat', 'Swear or forswear a stricture of the Code.'],
      ['[ / ] at a Seat', 'Cycle who rides at your left \u2014 the lead.'],
      ['Y at a Seat', 'Post a companion back to the chapter. They live.'],
      ['C at a Seat', 'The kitchen cooks raw meat and tins offal into tripe.'],
      ['R at a Seat', 'File with the Provender for the mount\'s proper food.'],
      ['F at a Seat', 'The Forge. File a reduction. The harvest is the errand.'],
      ['I at a Seat', 'Unfasten a sworn piece. Armoury and farrier restock the pack.'],
      ['H', 'The Honour — what you hold, of whom, and who holds of you.'],
      ['K', 'THE DOMINION — your parcels, their people and their output.'],
      ['', 'A bar appears at the top of the screen once you hold ground,'],
      ['', 'and grows at a house and again at the Assize.'],
      ['G on the bar', 'THE POWERGRAPH. Every house’s share of the board, every'],
      ['', 'season of the run. Yours is the white band.'],
      ['V', 'The SUCCESSION. Four roads to the Imperial Seat, the other'],
      ['', 'claimants walking them, and who has combined against you.'],
      ['ENTER on V', 'Press the claim. It can be refused, and a refusal costs.'],
      ['n', 'Name the mount. The world may name her instead, and keep it.'],
    ],
  },


  {
    id: 'kit',
    title: 'THE KIT',
    note: 'Rider above. Saddle below. One key. Named fastenings are unique this journey.',
    rows: [
      ['I', 'Open the pack. [ / ] flips to the worn points.'],
      ['a – r', 'Select a rider fastening.'],
      ['1 – 9', 'Select a Point of the Saddle (plates, cloth, shoes, irons, seat).'],
      ['W / Enter', 'Fasten from the pack — onto you, or onto the mount.'],
      ['T', 'Take off a worn point (sworn pieces: at a Seat).'],
      ['U', 'Use — eat, drink a phial, enact a writ, or zap a device.'],
      ['q', 'QUAFF a phial or a draught. Q is the spring — q is the potion.'],
      ['r', 'READ a writ (?) — the paper spends itself.'],
      ['G', 'Give the highlighted thing to a follower beside you.'],
      ['D', 'Drop. g picks it up.'],
      ['x', 'Read the maker\'s mark.'],
      ['z', 'CALL ON IT. If the piece under the cursor is magic, invoke it —'],
      ['', 'a cloak blinks, a shield braces, a helm reads the ground. Armour'],
      ['', 'that is also magic keeps every bonus AND gains the working.'],
      ['j / k', 'Down and up, for hands that expect it.'],
    ],
  },


  {
    id: 'glass',
    title: 'THE GLASS',
    rows: [
      ['?', 'These plates. Click a ● or a tab to jump. ? or ESC closes.'],
      ['TAB', 'The Atlas \u2014 this plane, and the whole descent.'],
      ['P', 'Pause.'],
      ['ESC', 'Pause. From pause, ESC again ends the run.'],
      ['M', 'Mute.'],
      ['X', 'Attract screens. Click a ● to jump.'],
      ['J', 'Continue a named journey \u2014 from the title.'],
    ],
  },


  {
    id: 'waters',
    title: 'THE WATERS',
    note: 'The planes do not read as Earth. What a body is, and what you may cross, change by the plane you are on.',
    rows: [
      ['THE DEEP', 'Only a water-bred mount swims the deep at cost one. Any other is refused it \u2014 but every mount wades a FORD, and a ford costs three. The deep is where the sea can raise a hull.'],
      ['F at a HARBOUR', 'The FERRY \u2014 across the water to the far quay, for the price of a day. Runs on the tide; when the tide is out the ferryman says so instead of pretending there is no far shore.'],
      ['B at a PORT TOWN', 'The BOATWRIGHT \u2014 for essence she fits your mount with sea legs, so the deep costs one for the rest of this March, on any mount.'],
      ['J on the QUAY', 'NAVAL HANDS \u2014 hire from the quay, by how deep you ride: oarsman, bosun, navigator, shipmaster. A hull wants a crew.'],
      ['THE NAVAL LANE', 'Riding the deep on a water mount, the sea sometimes puts a hull ahead of you. It is a boarding fight fore to aft: clear the deck, build the CHARGE, break the HULL. Every key is one round; ESC swims clear.'],
      ['THE PLANES', 'Ember water is molten glass and slag; rime a still that has not moved in ages; umbra water that drinks light; aether thin places that pool; verdure water that is alive. The names, the hulls and the fleets all follow the plane.'],
    ],
  },


  {
    id: 'register',
    title: 'THE REGISTER',
    note: 'Silence is not contradiction. What the Register enters and who it believes (Grain testimony).',
    rows: [
      ['CLERK (sworn)', 'Weight 10. Sworn to a Seat. Enters the deed in the Register.'],
      ['STRANGER (neutral)', 'Weight 6. Heard as a disinterested eye; carries no house interest.'],
      ['RETAINER (bound)', 'Weight 5. Bound to a house — interested, and discounted for it.'],
      ['COMPANION (loyal)', 'Weight 3. Loyal to the rider; discounted for allegiance.'],
      ['THE ACCUSED (you)', 'Weight 2. Heard, but weighed lowest: you cannot judge yourself.'],
      ['SILENCE', 'Silence is not contradiction. A witness who saw nothing convicts nobody.'],
      ['DISAGREEMENT', 'Naming different actors is a contradiction. The clerk’s weight prevails.'],
      ['CORROBORATION', 'Two silences do not corroborate. Agreement must be substantive.'],
      ['SAME HOUSE', 'Two retainers of one house corroborate for 2, not 6: one interest, one voice.'],
    ],
  },
];

// ============================================================================
// HIGH SCORES — localStorage-persisted, classic 10-slot arcade table.
// ============================================================================
import { persistGet, persistSet, persistRemove } from './persist.js';
import { MYTH } from './calendar.js';   // V1140_CALENDAR
import { PG, grainAwake, testimonyCredibility } from './polyglot.js';

const HS_KEY = 'ridernineplanes_highscores_v1';
const INITIALS_KEY = 'ronp.initials';   // v2.28 — remembered initials
const HS_MAX = 10;

const DEFAULT_SCORES = [
  { initials: 'DPS', score: 5000, depth: 6 },
  { initials: 'ACE', score: 3800, depth: 5 },
  { initials: 'ROT', score: 3000, depth: 4 },
  { initials: 'FOX', score: 2400, depth: 4 },
  { initials: 'JИX', score: 1800, depth: 3 },
  { initials: 'ZAP', score: 1300, depth: 3 },
  { initials: 'ELK', score: 900,  depth: 2 },
  { initials: 'HEX', score: 600,  depth: 2 },
  { initials: 'CUB', score: 350,  depth: 1 },
  { initials: 'NEW', score: 150,  depth: 1 },
];

export function loadScores() {
  try {
    const raw = persistGet(HS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) return arr.slice(0, HS_MAX);
    }
  } catch (_) { /* storage unavailable — fall through to defaults */ }
  return DEFAULT_SCORES.slice();
}

/**
 * Wipe the table back to the shipped defaults, and forget the last initials.
 *
 * v2.28. Returns the fresh table so the caller can adopt it without a reload.
 * Clearing the KEY rather than writing defaults over it matters: a future
 * change to DEFAULT_SCORES should then be picked up, whereas a stored copy of
 * today's defaults would shadow it forever.
 */
export function resetScores() {
  try {
    persistRemove(HS_KEY);
    persistRemove(INITIALS_KEY);
  } catch (_) { /* storage unavailable — the in-memory reset below still holds */ }
  return DEFAULT_SCORES.slice();
}

export function saveScores(scores) {
  try { persistSet(HS_KEY, JSON.stringify(scores.slice(0, HS_MAX))); }
  catch (_) { /* ignore persistence failure */ }
}

// Would this score make the table? Returns the 0-based rank, or -1 if not.
export function qualifiesRank(scores, score) {
  const list = Array.isArray(scores) ? scores : (loadScores() || []);
  const sc = typeof score === 'number' && !isNaN(score) ? score : (Number(score) || 0);
  for (let i = 0; i < HS_MAX; i++) {
    if (!list[i] || sc > (list[i].score || 0)) return i;
  }
  return -1;
}

// Insert a new entry at its rank, trim to HS_MAX, persist, and return the table.
export function insertScore(scores, entry) {
  const list = Array.isArray(scores) ? scores.slice() : (loadScores() || []).slice();
  const entryScore = (entry && entry.score != null && !isNaN(entry.score)) ? Number(entry.score) : 0;
  const rank = qualifiesRank(list, entryScore);
  if (rank < 0) return list;
  list.splice(rank, 0, entry);
  const trimmed = list.slice(0, HS_MAX);
  saveScores(trimmed);
  return trimmed;
}

// ============================================================================
// THE CLUMP LEDGER (V1177_TACTICIAN) — Being a True Account of Men Removed
// by Essence, Filed per Tactician (Form B). The player's own tacticians
// only, across every run ever played, kept beside the high scores exactly
// as they are kept. Seeded with the folklore greats, Zhu Ge Liang at their
// head, to be outdone only by doing. Rival burns are filed in some other
// bureau, if anywhere.
// ============================================================================
const TAC_KEY = 'ridernineplanes_tacticians_v1';
const TAC_MAX = 25;   // kept on file; the Ledger page shows the first ten

const DEFAULT_TACTICIANS = [
  { name: 'Zhu Ge Liang', kills: 8000, best: 0, blasts: 0 },
  { name: 'Merlin', kills: 6200, best: 0, blasts: 0 },
  { name: 'Baba Yaga', kills: 5400, best: 0, blasts: 0 },
  { name: 'Väinämöinen', kills: 4600, best: 0, blasts: 0 },
  { name: 'Circe', kills: 3900, best: 0, blasts: 0 },
  { name: 'Morgan le Fay', kills: 3200, best: 0, blasts: 0 },
  { name: 'Abe no Seimei', kills: 2600, best: 0, blasts: 0 },
  { name: 'Simon Magus', kills: 1900, best: 0, blasts: 0 },
  { name: 'Prospero', kills: 1100, best: 0, blasts: 0 },
  { name: 'John Dee', kills: 400, best: 0, blasts: 0 },
];

export function loadTacticians() {
  try {
    const raw = persistGet(TAC_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) return arr.slice(0, TAC_MAX);
    }
  } catch (_) { /* storage unavailable — fall through to the seeded roll */ }
  return DEFAULT_TACTICIANS.map((e) => ({ ...e }));
}

/** Wipe the Ledger back to the seeded roll (R, on its own page only). */
export function resetTacticians() {
  try { persistRemove(TAC_KEY); } catch (_) { /* the in-memory reset still holds */ }
  return DEFAULT_TACTICIANS.map((e) => ({ ...e }));
}

/** File one blast's account under its tactician, and keep the roll ranked. */
export function recordTactician(name, kills = 0, best = 0, blasts = 0) {
  const who = String(name || 'the magi');
  const list = loadTacticians().slice();
  let e = list.find((x) => x && String(x.name).toLowerCase() === who.toLowerCase());
  if (!e) { e = { name: who, kills: 0, best: 0, blasts: 0 }; list.push(e); }
  e.kills = (e.kills | 0) + Math.max(0, kills | 0);
  e.best = Math.max(e.best | 0, best | 0);
  e.blasts = (e.blasts | 0) + Math.max(0, blasts | 0);
  list.sort((a, b) => ((b.kills | 0) - (a.kills | 0)) || ((b.best | 0) - (a.best | 0)) || String(a.name).localeCompare(String(b.name)));
  const trimmed = list.slice(0, TAC_MAX);
  try { persistSet(TAC_KEY, JSON.stringify(trimmed)); } catch (_) { /* ignore persistence failure */ }
  return trimmed;
}

// ============================================================================
// DEEPENINGS — the attract deck tells you more as you become more.
//
// v3.30. `visibleSplashDeck` already decides which PAGES exist by the furthest
// rung any saved journey reached. This is the finer instrument: it decides how
// much a page that is already visible actually SAYS.
//
// The reason to separate the two is the reveal rule the whole ascent is built
// on — the cavalier can always SEE the politics and at first can do nothing
// about them. Hiding the Great Game page from a new player would break that.
// But printing the tithe arithmetic, the cut-off rule and the coalition
// mechanic at somebody who has never held anything is just noise wearing the
// costume of depth. So the page is always there, and it grows.
//
// A deepening is appended to the page body, never substituted, so nothing a
// player has already read is ever taken away. Rungs are the ones in
// ascent.js RUNG: 1 retained, 2 seated, 3 housed, 4 assize, 5 emperor.
// ============================================================================

export const DEEPENINGS = {
  greatgame: [
    { atRung: 1, lines: [
      '',
      '— You have people with you now, so a hall will hear you out. —',
      '',
      'A house weighs three things before it answers: what you hold, what',
      'you can bring, and whether it is at feud with whoever spoke for you.',
      'The second of those you already have.',
    ] },
    { atRung: 2, lines: [
      '',
      'HOW A BOARD MOVES, now that you are on it:',
      '',
      'A house takes ground it can reach off a house it outweighs. Ground',
      'yields, and yield is what pays for the next taking. A house holding',
      'more than the age allows cannot keep it under one seal, and files a',
      'cadet branch with a differenced coat — which is why old worlds are',
      'crowded with cousins and young ones are not.',
    ] },
    { atRung: 3, lines: [
      '',
      'AND WHY NOBODY HAS WON YET:',
      '',
      'A house that grows past what the age will carry stops being a rival',
      'and becomes a common enemy. The others combine, the surplus is',
      'escheated, and the board settles again one notch below where it was',
      'reaching. The Seat is only sittable once the world is old enough to',
      'have the idea of an Emperor at all.',
    ] },
  ],
  politics: [
    { atRung: 2, lines: [
      '',
      'You are in this list now. The blazon beside your name was drawn the',
      'day somebody first spoke for you, and it will acquire quarterings',
      'the same way theirs did — by marriage, by adoption, and by purchase.',
    ] },
    { atRung: 4, lines: [
      '',
      'A house at the Assize is read differently: what it holds is assumed,',
      'and what is discussed is what it intends. Expect fewer offers and',
      'more visits.',
    ] },
  ],
  holding: [
    { atRung: 2, lines: [
      '',
      'THE ARITHMETIC, since it is now yours:',
      '',
      'Each live parcel yields. Wages come off the top. A parcel you cannot',
      'reach yields nothing at all — the Surveyor calls it cut off, and the',
      'only cure is to go and stand on it. Press H for the whole sheet.',
    ] },
    { atRung: 3, lines: [
      '',
      'Two parcels make a house, and a house can be taken from. Strength',
      'grows on the parcel you are standing on and thins on the ones you',
      'are not. Rivals read that number before they read your arms.',
    ] },
  ],
  peerage: [
    { atRung: 1, lines: [
      '',
      'The ladder runs DOWN as well as up. A house put off the last of its',
      'ground is not a lesser baron — it is a cavalier again, with a horse',
      'and a grievance and nothing to file. Some of them will take wages.',
    ] },
    { atRung: 2, lines: [
      '',
      'And it runs down from YOU: a follower who has served enough planes',
      'can be raised, and a raised man can stand for you where you are not.',
      'That is the whole of subinfeudation and it is why the Honour page',
      'has two columns.',
    ] },
  ],
  cadastre: [
    { atRung: 2, lines: [
      '',
      'Your own parcels are entered on this register under their',
      'designations. The plate is re-cut whenever a house is taken into',
      'another, which in an old world is most seasons.',
    ] },
  ],
  roads: [
    { atRung: 2, lines: [
      '',
      'THE ROADS, NOW THAT YOU ARE ON THE BOARD:',
      '',
      '  A WORD        "Ask them to speak for a parcel." A lord who owes you',
      '                favour will promise to speak for you before the',
      '                Surveyor — and the next sitting you claim carries',
      '                their name. The promise is spent when the parcel is',
      '                entered. Tribute (essence, coin, or a named weapon)',
      '                is the road that makes the word likely. A lord who',
      '                takes your wages brings their first sitting with them',
      '                if you hold nothing — and then they hold of YOU. A',
      '                marquis kneeling files you a baron that afternoon,',
      '                and the oath settles toward duke over a few seasons.',
      '',
      '  A CLAIM       On any plane you have cleared, with a patron to put',
      '                their name to it. The first needs the patron; later',
      '                ones need only that you already hold ground.',
      '',
      '  A PURCHASE    A house town will sell a sitting, for essence or',
      '                coin, if it holds one and you can pay. Bought, and',
      '                entered — the welcome is thinner than earned.',
      '',
      '  A DOWRY       A match between the houses brings land with the',
      '                bride or groom, and the land is what keeps the match',
      '                honest.',
      '',
      '  THE ROAD      Towns come over when the regard runs high enough —',
      '                they are clients before they are holdings, and a',
      '                client is not ground until it is claimed outright.',
    ] },
    { atRung: 3, lines: [
      '',
      'AND THE ROADS THEY CAN SEE COMING:',
      '',
      '  CONQUEST      Beat a house in the Lists — its champion, or one of',
      '                its riders met on the road — and the house yields a',
      '                parcel. Every parcel taken raises the claim to the',
      '                Seat, and every one raises the coalition too.',
      '',
      '  THE FALLEN    A house put off the last of its ground names the',
      '                house that took it in. Ride a course for their claim',
      '                and the ground comes back — to you, with the lord',
      '                sworn to you for carrying it.',
      '',
      '  AND THE DOWN  The board runs both ways. A stronger house whose',
      '                frontier reaches one of your planes can take the',
      '                parcel there. Neglect is read before strength: a',
      '                parcel nobody is standing on is a parcel somebody',
      '                else is about to.',
    ] },
    { atRung: 4, lines: [
      '',
      'THE HONOUR PAGE PRINTS THE THREAT. Houses that outweigh you on your',
      'own ground are listed there, ranked, before the blow lands — and the',
      'horn sounds the first time a new one appears. A sworn pact keeps a',
      'house off the list; beating its champion in the Lists keeps it off',
      'too. That is the whole of the counterplay, and it is all on the',
      'same page as the coats.',
    ] },
  ],
  planes: [
    { atRung: 3, lines: [
      '',
      'THE PLANE, NOW THAT YOU HOLD GROUND:',
      '',
      '  THE FOLD     Every conquest on ground you already hold thickens the',
      '                parcel instead of opening a new one — the Surveyor',
      '                folds the field into the standing holding. Nine is a',
      '                whole plane.',
      '',
      '  STANCHIAR    When the ninth parcel closes, the plane is whole: the',
      '                stanchion answers to one hall, and the peerage calls',
      '                the holder an earl — Stanchiar-Earl of the plane. The',
      '                Surveyor files it, and the ceremony is watched.',
      '',
      '  THE BOUNDARY House Major begins here. The roads that were parcels',
      '                become roads a plane can lose — and the Honour page',
      '                prints the houses whose frontier touches yours,',
      '                because a whole plane is worth taking.',
    ] },
    { atRung: 4, lines: [
      '',
      'AND ACROSS:',
      '',
      '  THE MARCHER  The ladder lets a rider reach across before filling',
      '                anything. A third of TWO planes — three parcels of',
      '                each — makes a Marcher, and the peerage\u2019s planes',
      '                column (earl one plane, duke two) is read at last.',
      '',
      '  THE LEDGER   The Honour page\u2019s THE PLANES column lists every',
      '                plane you hold, parcels of nine, whole or cut off —',
      '                and the \u2020 marks the ones that are yours entirely.',
      '',
      '  THE CADASTRE The Atlas\u2019s holders\u2019 lists count every house\u2019s',
      '                share of every plane. Yours is one of them now, and',
      '                the board reads it the same way it reads any other.',
    ] },
  ],
  warledger: [
    { atRung: 3, lines: [
      '',
      'THE BOARD READS YOU NOW:',
      '',
      'A house that grows past what the age will carry stops being a rival',
      'and becomes a common enemy. The others combine, the surplus is',
      'escheated, and the board settles again one notch below where it was',
      'reaching. The Honour page shows the COMBINATION forming — multiple',
      'houses listed as threats at once means the field is closing.',
      '',
      'AND YOUR OWN NOTORIETY HELPS THEM FIND YOU. Deeds on the roll, a',
      'named mount, a retinue and a blazon — every one makes you easier to',
      'read on a dispatch. Riding on is a real answer, but only while the',
      'rumour has not reached the next plane.',
    ] },
    { atRung: 4, lines: [
      '',
      'THE COUNTERPLAY, FULLY:',
      '',
      '  SWORN PACTS    The Honour page shows pacts beside the coats. A',
      '                 pact keeps a house off the list and off the board.',
      '                 Break it and the Grudge follows you.',
      '',
      '  THE FALLEN     A house put off its last ground names the one that',
      '                 took it. Ride for their claim and the ground comes',
      '                 back — to you, with the lord sworn for carrying it.',
      '',
      '  THE NAVAL LANE The water between planes is its own fight. Clear',
      '                 the deck, break the hull, and a fleet is a corridor',
      '                 a rival cannot reach.',
    ] },
  ],
  ordinance: [
    { atRung: 3, lines: [
      '',
      'THE WALLS, NOW THAT YOU HOLD GROUND:',
      '',
      '  THE GATE     Every town reads its charter to you at the door: the',
      '                notice, the entry price, and what it will take off',
      '                you before you may come in. A lance is peace-bonded,',
      '                not taken — it comes back at the gate.',
      '',
      '  THE FREE CITY A liberty on the water that can defy a lord — and',
      '                your enemies enjoy it too. It forbids the charge,',
      '                the lance, the duel and the retinue, and it turns',
      '                nobody away who can reach it.',
      '',
      '  THE CAPITAL  A lord\u2019s own seat, where their word IS the',
      '                ordinance. Everything you carry is noted, and so are',
      '                you: a capital forbids the charge, the lance, drawn',
      '                steel, devices, the duel, the retinue and the wing.',
      '',
      '  THE WATCH    Escalates and never fights. Noticed, warned, fined,',
      '                seized, expelled, outlawed — each rung reached only',
      '                from the one before, and a fine costs coin. Standing',
      '                buys leniency, and behaving cools the watch slowly.',
    ] },
    { atRung: 4, lines: [
      '',
      'AND THE LAST CHARTER:',
      '',
      '  THE IMPERIAL The Emperor\u2019s own city, and everything is',
      '                forbidden to everyone: wear no colours, carry',
      '                nothing, ride nothing. Most riders see it once, from',
      '                the outside, and that is the whole point of it.',
      '',
      '  THE WARDS    Inside the walls, where you may go is standing, not',
      '                streets: the gate, the market, the common wards, the',
      '                temple (nobody is refused), the guildhall, the high',
      '                street, the keep, and at last the presence. A city',
      '                is a series of thresholds, and each one thinks of',
      '                you what you have earned.',
    ] },
  ],
};

/**
 * Extra body lines for a page at a given furthest rung. [] when there are none.
 *
 * Appended, never substituted: a deepening may add to what a page says and may
 * never take away something a player has already read.
 */
export function deepeningFor(pageId, highestRung) {
  const tiers = DEEPENINGS[pageId];
  if (!tiers) return [];
  const r = highestRung | 0;
  const out = [];
  for (const t of tiers) {
    if (r >= (t.atRung | 0)) out.push(...t.lines);
  }
  return out;
}

/** How deep the deck currently reads, for the footer to say so. */
export function deckDepth(highestRung) {
  const r = Math.max(0, Math.min(5, highestRung | 0));
  return ['a cavalier reads the deck', 'a retained rider reads further',
          'a seated rider reads the arithmetic', 'a house reads the board',
          'the Assize reads everything', 'the Seat reads its own record'][r];
}
