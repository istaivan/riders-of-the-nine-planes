// ============================================================================
// TOWNS — a place you walk into, not a menu you press a key for.
//
// v3.54, and it closes the complaint that started the design: *"the towns do
// not have their own roguelike area or level representation in the same way
// planes do"*, and *"entering a town is like going back down the `<` stair to
// the prime material plane."*
//
// ── WHAT A TOWN USED TO BE ────────────────────────────────────────────────
// A TILE ON THE MARCH with a switch statement behind it. Riding onto it healed
// you, stocked the shops, maybe promoted somebody, and printed four log lines.
// You never left the overworld. Everything a town HAD — market, tavern, forge,
// Provender, the Herald's Office — was a full-screen panel drawn over the map.
// A town was a menu bar attached to a map pin, and the game had nine richly
// furnished planes and settlements that were a tooltip.
//
// ── THE REGISTER: ULTIMA III–VI, AND THE CARTRIDGES ───────────────────────
// Ultima gives the town its RULES: you walk in through a gate and the map IS
// the town; the building is the tile you are standing on; the shopkeeper is a
// person behind a counter, not a screen that opens. The cartridge era gives it
// its MANNERS: every building legible from outside, a terse one-line
// townsperson, the inn as a punctuation beat, and a town that visibly changes
// when the world does.
//
// The one deliberate departure from both: MOMENTUM. In Ultima you walk. Here
// the rider is mounted and speed is the entire game, so a street DAMPS
// momentum rather than forbidding it. Cantering through a market is possible,
// rude, and remembered.
//
// ── SCALE BY STATION, which is how it ties to the ascent ──────────────────
//   chapter   one street, three doors, no wall. A waypoint with a shop.
//   town      a square, a wall, gates, a tavern with somebody in it.
//   seat      a lord's hall stands over it, and the hall can be walked into.
//   capital   plane-sized, a keep, and the Assize sits in it.
//
// ── WHAT THIS MODULE DOES NOT DO ──────────────────────────────────────────
// It generates and it answers questions. It draws nothing and it opens no
// panels: `game.js` renders the plan and, when the rider steps on a DOOR, opens
// exactly the panel that already existed. The whole point is that the market,
// the tavern and the forge are unchanged — they simply have somewhere to be.
// ============================================================================

import { layWorks } from './townground.js';
import {
  PG,
  townPlan, townStranded, townDoors, townDoorX, townDoorY,
  townGateX, townGateY, townKernelTile, townWalkableReached,
} from './polyglot.js';

export const TILE = {
  outside: 0,   // beyond the wall. Not walkable; the edge of the level.
  street: 1,    // walkable
  plaza: 2,     // walkable, open, where people gather
  wall: 3,      // the town wall, or a building's outer wall
  door: 4,      // walkable, and stepping on it is an ACTION
  inside: 5,    // a building's floor
  gate: 6,      // walkable; stepping on it leaves the town
  garden: 7,    // walkable, decorative
  // v6.46 — THE WATER TOWNS. A town that stands on a river or a shore
  // brings its water INSIDE its walls: a canal down the main street, a bay
  // where the plaza was, a basin inside the sea gate. Water is not walkable;
  // a BRIDGE is — the span that carries the street across it.
  water: 8,     // not walkable — the river, the sea, the harbour basin
  bridge: 9,    // walkable — a span across the water
};

export const WALKABLE = new Set([TILE.street, TILE.plaza, TILE.door, TILE.inside,
                                 TILE.gate, TILE.garden, TILE.bridge]);

export const SIZES = {
  chapter: { w: 40, h: 26, blocks: 2, wall: false, plaza: false, doors: 3 },
  town:    { w: 62, h: 38, blocks: 3, wall: true,  plaza: true,  doors: 6 },
  seat:    { w: 84, h: 52, blocks: 4, wall: true,  plaza: true,  doors: 8 },
  capital: { w: 108, h: 68, blocks: 5, wall: true, plaza: true,  doors: 11 },
};

/**
 * THE SERVICES, and the panel each one opens.
 *
 * `opens` is the name of a Game method. That indirection is the whole design:
 * the market, the tavern and the forge are untouched, they simply acquire a
 * PLACE. A door is a keystroke you reach by walking.
 */
export const SERVICES = [
  { id: 'market',    name: 'the Market',           glyph: '$', color: '#e8c268',
    opens: 'openMarket',    sign: 'Traders. Everything has a price and most of it is fair.' },
  { id: 'tavern',    name: 'the Tavern',           glyph: '!', color: '#c98f6a',
    opens: 'tryTavern',     sign: 'Somebody in here wants out of wherever they are.' },
  { id: 'forge',     name: 'the Kiln',             glyph: '&', color: '#ff8a6a',
    opens: 'tryForge',      sign: 'Heat, and a man who will not be hurried.' },
  { id: 'provender', name: 'the Provender',        glyph: '%', color: '#8fd694',
    opens: 'tryLarderRequisition', sign: 'The commissary. Bring the right paperwork.' },
  { id: 'herald',    name: "the Herald's Office",  glyph: '=', color: '#bfe9ff',
    opens: 'openHeraldOffice', sign: 'Where a name is entered, and where it is read back.' },
  { id: 'inn',       name: 'the Inn',              glyph: '⌂', color: '#9fd8ff',
    opens: 'openInn',       sign: 'A bed, a bowl, the world moving on, and quiet people at the back tables.' },   // v9.56
  { id: 'hall',      name: 'the Hall',             glyph: '♛', color: '#ffd76a',
    opens: 'enterHall',     sign: 'Whoever holds this town holds it from in here: treat with the lord or press the writ.' },
  { id: 'home',      name: 'your Home',             glyph: '⌑', color: '#d7dee6',
    opens: 'openHome',      sign: 'A dry room for the things you are not carrying.' },
  { id: 'guild',     name: 'the Profession Hall',   glyph: '¶', color: '#c9a86a',
    opens: 'openGuildHall', sign: "The town's calling, kept in one house: its masters take pupils for coin." },   // v9.98 — WP3 THE HALL DOOR
];

const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s]));

/** Which services a town of each size keeps, in the order they are placed. */
const ROSTER = {
  chapter: ['market', 'provender', 'tavern'],
  town:    ['market', 'tavern', 'inn', 'forge', 'provender', 'herald'],
  seat:    ['hall', 'home', 'market', 'tavern', 'inn', 'forge', 'provender', 'herald', 'market'],
  capital: ['hall', 'market', 'tavern', 'inn', 'forge', 'provender', 'herald',
            'market', 'tavern', 'forge', 'inn'],
};

function mix(a, b, c) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ b, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ c, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

/** Which size a town is, from what the world says about it. */
export function sizeFor({ isCapital, holder, population, seedRoll } = {}) {
  if (isCapital) return 'capital';
  if (holder) return 'seat';
  if ((population | 0) > 1 || (seedRoll | 0) % 100 < 45) return 'town';
  return 'chapter';
}

// ---------------------------------------------------------------------------
// THE FORMS — the street plans, taken from the cartridge era.
//
// v6.42. A town used to be one plan: a walled grid with a plaza punched out
// of the middle, in four sizes. The complaint that closes here is that the
// grid is LEGIBLE and always the same, and a world of twenty towns looked
// like twenty copies of one town at different zoom levels.
//
// The register this borrows from is the JRPG town survey of 1985–1998: the
// walled grids of Ultima IV, the one-street hamlets of Dragon Quest, the
// hub-and-ring markets of Phantasy Star, the curved lanes of Chrono Trigger,
// the courtyard clusters of Lufia, the star forts of Shining Force, the
// terraces of Breath of Fire. Every one of those towns was legible from
// OUTSIDE — you knew which building was the inn before you walked in — and
// none of them was the same rectangle. "Several dozen forms" is a table,
// not a feature flag: each entry is a descriptor the builder interprets, so
// adding a town layout is adding a row.
//
// `family` picks the street skeleton; the rest are parameters. `wall` still
// means "a west gate", because the kernel stamps the gate arithmetic and it
// must not drift.
// ---------------------------------------------------------------------------

/**
 * Every named street plan. `kind` marks cells the builder stamps differently:
 * 'building' takes a service from the roster, 'house' is scenery with no
 * door, 'garden' is green. Sizes gate which forms are offered where — a
 * hamlet gets the one-street forms, a capital the star fort — which is the
 * same era dial the heraldry uses, and it is how a town GROWS: re-entering a
 * settlement that has had seasons to fill out re-rolls it on a bigger form.
 */
export const FORMS = [
  // ── grid — the Ultima walled grid (and the classic, kernel-stamped) ──
  { id: 'grid-standard',  name: 'the gridded burgh',    family: 'grid',    cols: 3, rows: 2, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'grid-spacious',  name: 'the open grid',        family: 'grid',    cols: 3, rows: 3, plaza: 'center', wall: true,  street: 3, kind: 'building' },
  { id: 'grid-compact',   name: 'the close grid',       family: 'grid',    cols: 2, rows: 2, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'grid-open',      name: 'the unwalled grid',    family: 'grid',    cols: 3, rows: 2, plaza: 'center', wall: false, street: 2, kind: 'building' },
  // ── brick — rows stepped like a bricklayer's wall ─────────────────────
  { id: 'brick-standard', name: 'the bricklayer town',  family: 'brick',   cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'brick-dense',    name: 'the crooked rows',     family: 'brick',   cols: 4, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'brick-terraces', name: 'the terraces',         family: 'brick',   cols: 3, rows: 3, plaza: 'none',   wall: false, street: 2, kind: 'building', shift: 1 },
  // ── main — one street, buildings on both sides (the Dragon Quest hamlet) ──
  { id: 'main-short',     name: 'the hamlet street',    family: 'main',    cols: 2, rows: 2, plaza: 'none',   wall: false, street: 2, kind: 'building' },
  { id: 'main-standard',  name: 'the one street',       family: 'main',    cols: 3, rows: 2, plaza: 'none',   wall: true,  street: 2, kind: 'building' },
  { id: 'main-long',      name: 'the ribbon town',      family: 'main',    cols: 5, rows: 2, plaza: 'none',   wall: true,  street: 2, kind: 'building' },
  // ── ring — blocks around a central market (the Phantasy Star hub) ─────
  { id: 'ring-standard',  name: 'the bullring',         family: 'ring',    cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'ring-double',    name: 'the double ring',      family: 'ring',    cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building', ring: 2 },
  { id: 'ring-open',      name: 'the market ring',      family: 'ring',    cols: 3, rows: 3, plaza: 'center', wall: false, street: 2, kind: 'building' },
  // ── radial — spokes from the plaza to the wall ────────────────────────
  { id: 'radial-standard', name: 'the wheel',           family: 'radial',  cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'radial-eight',   name: 'the eight-spoke wheel', family: 'radial', cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building', ring: 2 },
  // ── cross — the crossroads, four quarters ─────────────────────────────
  { id: 'cross-standard', name: 'the crossroads',       family: 'cross',   cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'cross-walled',   name: 'the four quarters',    family: 'cross',   cols: 3, rows: 3, plaza: 'center', wall: true,  street: 3, kind: 'building' },
  // ── casbah — dense, crooked, narrow (the Lufia warren) ────────────────
  { id: 'casbah-dense',   name: 'the casbah',           family: 'casbah',  cols: 4, rows: 3, plaza: 'none',   wall: true,  street: 1, kind: 'building' },
  { id: 'casbah-courtyards', name: 'the courtyard houses', family: 'casbah', cols: 4, rows: 3, plaza: 'none', wall: true, street: 1, kind: 'building', ring: 1 },
  // ── cathedral — one huge square, buildings round the rim ──────────────
  { id: 'cathedral-square', name: 'the cathedral square', family: 'cathedral', cols: 3, rows: 3, plaza: 'cathedral', wall: true, street: 2, kind: 'building' },
  { id: 'cathedral-minster', name: 'the minster',       family: 'cathedral', cols: 3, rows: 3, plaza: 'cathedral', wall: true, street: 3, kind: 'building', ring: 2 },
  // ── harbor — a quay, and the town hugging it ──────────────────────────
  { id: 'harbor-quay',    name: 'the quay',             family: 'harbor',  cols: 3, rows: 2, plaza: 'harbor', wall: true,  street: 2, kind: 'building' },
  { id: 'harbor-docks',   name: 'the docks',            family: 'harbor',  cols: 4, rows: 2, plaza: 'harbor', wall: true,  street: 2, kind: 'building' },
  // ── bazaar — many small stalls, no square (the Dragon Quest market) ───
  { id: 'bazaar-packed',  name: 'the bazaar',           family: 'bazaar',  cols: 4, rows: 3, plaza: 'none',   wall: true,  street: 1, kind: 'building' },
  { id: 'bazaar-stalls',  name: 'the stall rows',       family: 'bazaar',  cols: 5, rows: 2, plaza: 'none',   wall: true,  street: 1, kind: 'building' },
  // ── twin — two plazas joined by an avenue ─────────────────────────────
  { id: 'twin-avenue',    name: 'the twin plazas',      family: 'twin',    cols: 4, rows: 2, plaza: 'twin',   wall: true,  street: 2, kind: 'building' },
  { id: 'twin-moot',      name: 'the moot',             family: 'twin',    cols: 4, rows: 3, plaza: 'twin',   wall: true,  street: 3, kind: 'building' },
  // ── checker — blocks and gardens alternating ──────────────────────────
  { id: 'checker-gardens', name: 'the garden town',     family: 'checker', cols: 4, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'checker-park',   name: 'the park ring',        family: 'checker', cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building', ring: 1 },
  // ── diagonal — the sheared diamond (the Phantasy Star skew) ───────────
  { id: 'diagonal-diamond', name: 'the diamond',        family: 'diagonal', cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'diagonal-shear', name: 'the shear',            family: 'diagonal', cols: 4, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  // ── crescent — a curved lane (the Chrono Trigger bow) ─────────────────
  { id: 'crescent-bow',   name: 'the bow',              family: 'crescent', cols: 3, rows: 3, plaza: 'crescent', wall: true, street: 2, kind: 'building' },
  { id: 'crescent-horn',  name: 'the horn',             family: 'crescent', cols: 3, rows: 3, plaza: 'crescent', wall: true, street: 2, kind: 'building', ring: 2 },
  // ── bastion — a star fort, grid within (the Shining Force citadel) ────
  { id: 'bastion-star',   name: 'the star fort',        family: 'bastion', cols: 3, rows: 2, plaza: 'center', wall: true,  street: 2, kind: 'building' },
  { id: 'bastion-citadel', name: 'the citadel',         family: 'bastion', cols: 3, rows: 3, plaza: 'center', wall: true,  street: 2, kind: 'building', ring: 2 },
  // ── metropolis — the capital of capitals ──────────────────────────────
  { id: 'metropolis-royal', name: 'the royal capital',  family: 'metropolis', cols: 5, rows: 4, plaza: 'cathedral', wall: true, street: 2, kind: 'building' },
  // ── v6.46 — THE WATER TOWNS. JRPGs never walled the water out: Venice's
  // canals (Suikoden's Two River, Terranigma's towns), the town on both
  // banks of a river with the market bridge between (FFVI's riverside
  // towns), the boardwalk built on piers over the sea (FFVIII's Fisherman's
  // Horizon), the cove of buildings around a bay (FFX's Besaid, Chrono
  // Cross's Arni), and the walled port with the basin inside the sea gate
  // (FFI's Pravoka, FFIX's Lindblum). Each form's layout RESERVES its water
  // — a `waterway` the builder fills after the buildings are down.
  { id: 'canal-row',    name: 'the canal town',    family: 'canal', cols: 3, rows: 2, plaza: 'none',   wall: true,  street: 2, kind: 'building', water: 'river' },
  { id: 'canal-col',    name: 'the cross-canal',   family: 'canal', cols: 2, rows: 3, plaza: 'none',   wall: true,  street: 2, kind: 'building', water: 'river', vertical: 1 },
  { id: 'span-town',    name: 'the span town',     family: 'span',  cols: 3, rows: 2, plaza: 'span',   wall: true,  street: 2, kind: 'building', water: 'river' },
  { id: 'quay-town',    name: 'the boardwalk',     family: 'quay',  cols: 2, rows: 3, plaza: 'none',   wall: false, street: 2, kind: 'building', water: 'coast' },
  { id: 'cove-bay',     name: 'the cove',          family: 'cove',  cols: 3, rows: 2, plaza: 'cove',   wall: false, street: 2, kind: 'building', water: 'coast' },
  { id: 'port-docks',   name: 'the port',          family: 'port',  cols: 3, rows: 2, plaza: 'port',   wall: true,  street: 2, kind: 'building', water: 'port' },
  // ── v9.38 — THE ULTIMA ROWS. Ultima I–VI and their NES/Famicom ports,
  // read as descriptors over the existing families (no new skeleton, so the
  // kernel and parity hold): Britain's castle-and-market twin squares,
  // Moonglow's wheel around its observatory green, Yew's garden checkerboard
  // under the trees, Minoc's stepped craft terraces, Trinsic's walled port,
  // and the ports' own grammar — every service in one readable menu row
  // under one sign, the Famicom town you can shop blindfold.
  { id: 'ultima-britain', name: 'the castle-and-market (Ultima)', family: 'twin', cols: 4, rows: 3, plaza: 'twin', wall: true, street: 2, kind: 'building' },
  { id: 'ultima-moonglow', name: 'the moongate wheel (Ultima)', family: 'radial', cols: 3, rows: 3, plaza: 'center', wall: true, street: 2, kind: 'building' },
  { id: 'ultima-yew', name: 'the druid checkerboard (Ultima)', family: 'checker', cols: 4, rows: 3, plaza: 'center', wall: true, street: 2, kind: 'building' },
  { id: 'ultima-minoc', name: 'the craft terraces (Ultima)', family: 'brick', cols: 4, rows: 2, plaza: 'none', wall: true, street: 2, kind: 'building', shift: 1 },
  { id: 'nes-menu-row', name: 'the menu row (Famicom)', family: 'main', cols: 4, rows: 2, plaza: 'none', wall: true, street: 3, kind: 'building' },
  { id: 'nes-castle-town', name: 'the castle town (Famicom)', family: 'bastion', cols: 3, rows: 2, plaza: 'center', wall: true, street: 2, kind: 'building' },
  { id: 'ultima-trinsic', name: "the paladin's port (Ultima)", family: 'port', cols: 3, rows: 2, plaza: 'port', wall: true, street: 2, kind: 'building', water: 'port' },
];

/** Which forms a size may wear. Growth re-rolls upward; a chapter is never a star fort. */
export const FORMS_BY_SIZE = {
  chapter: ['main-short', 'main-standard', 'crescent-bow', 'bazaar-stalls', 'grid-open', 'nes-menu-row'],
  town:    ['main-long', 'grid-standard', 'grid-compact', 'brick-standard', 'ring-open',
            'cross-standard', 'bazaar-packed', 'twin-avenue', 'diagonal-shear', 'harbor-quay',
            'ultima-yew', 'ultima-minoc', 'nes-menu-row'],
  seat:    ['grid-standard', 'grid-spacious', 'ring-standard', 'ring-double', 'cross-walled',
            'cathedral-square', 'radial-standard', 'brick-dense', 'twin-moot', 'harbor-docks',
            'checker-gardens', 'crescent-horn', 'casbah-courtyards',
            'ultima-britain', 'ultima-moonglow', 'nes-castle-town'],
  capital: ['bastion-star', 'bastion-citadel', 'cathedral-minster', 'radial-eight',
            'ring-double', 'metropolis-royal', 'checker-park', 'diagonal-diamond',
            'casbah-dense', 'cross-walled', 'ultima-britain', 'ultima-moonglow'],
};

// v6.46 — THE WATER TOWNS. A town that stands on water draws its form from
// its OWN pool — the canal towns, the spans, the boardwalks, the coves, the
// ports — so a riverside settlement visibly lives on its river and a dry
// settlement never pretends to. Small settlements get the humbler water
// shapes; only a seat or a capital may be a walled port.
export const WATER_FORMS_BY_SIZE = {
  chapter: ['cove-bay', 'quay-town', 'canal-row'],
  town:    ['canal-row', 'canal-col', 'span-town', 'quay-town', 'cove-bay', 'port-docks', 'ultima-trinsic'],
  seat:    ['span-town', 'canal-col', 'port-docks', 'quay-town', 'canal-row', 'cove-bay', 'ultima-trinsic'],
  capital: ['port-docks', 'canal-col', 'span-town', 'cove-bay'],
};

export const FORM_BY_ID = Object.fromEntries(FORMS.map((f) => [f.id, f]));

/**
 * A town's form, stable per site so it survives re-entry, gated by size.
 * v6.46 — a town on water draws from the WATER pool: the layout matrix gains
 * a whole water axis (canal, span, quay, cove, port) rather than a patch.
 */
export function formFor(size, seedRoll, water, ground) {
  const pool = water
    ? (WATER_FORMS_BY_SIZE[size] || WATER_FORMS_BY_SIZE.town)
    : (FORMS_BY_SIZE[size] || FORMS_BY_SIZE.town);
  // v8.30 — THE GROUND TILTS THE FORM (townground.js): a dry town on stony
  // ground leans to the casbah and the bastion, on turf to the one street,
  // on glass to the wheel. Two rolls in three follow the ground; the third
  // keeps the old spread so no section is only ever one shape.
  if (!water && ground && ground.forms && ground.forms.length) {
    const liked = pool.filter((id) => ground.forms.includes((FORM_BY_ID[id] || {}).family));
    if (liked.length && (mix(seedRoll | 0, 23, 29) >>> 0) % 3 !== 0) {
      return liked[(mix(seedRoll | 0, size.length, 13) >>> 0) % liked.length];
    }
  }
  if (water) {
    // v6.46 — the KIND of water picks the KIND of town: a port wears a
    // port, a river a canal or a span, a coast a cove or a boardwalk. The
    // rest of the water pool stays for the other kinds, so the axis has
    // variety without ever putting a dry town on the water.
    const match = pool.filter((id) => (FORM_BY_ID[id] || {}).water === water);
    if (match.length) {
      return match[(mix(seedRoll | 0, size.length, 11) >>> 0) % match.length];
    }
  }
  return pool[(mix(seedRoll | 0, size.length, 11) >>> 0) % pool.length];
}

/**
 * THE STATION A TOWN HAS GROWN TO.
 *
 * v6.42 — towns GROW. The old `sizeFor` was a snapshot of the world at
 * generation; this one is a derivation of what the world has SINCE done, on
 * the same dial the heraldry uses (`era`) plus the town's own seasons. A
 * chapter house that has stood through three eras is a town by now; a town
 * held long enough is a seat; nobody demotes. `seasons` is the world clock
 * the game already keeps, and `site._founded` is the season the site became
 * a town (or was last taken), so an old save grows the moment it is loaded
 * instead of reading a frozen size.
 */
export function townStation(site, { era = 0, seasons = 0, water } = {}) {
  const s = site || {};
  // v6.46 — the March tags a riverside site with `water`; honour that tag
  // even when the caller forgets to pass it through.
  water = water || s.water;
  const founded = s._founded | 0;
  const age = Math.max(0, (seasons | 0) - founded);
  const pop = Math.max(0, s.population | 0);
  const held = !!(s.liege || (s.faction && s.faction.name));
  let size;
  if (s.isCapital) size = 'capital';
  else if (held) size = 'seat';
  else if (era >= 3 && (age >= 10 || pop >= 4)) size = 'seat';
  else if (era >= 2 && (age >= 5 || pop >= 2)) size = 'town';
  else if (pop >= 2) size = 'town';
  else size = 'chapter';
  const seedRoll = (s.seedRoll | 0) || ((s.x | 0) * 31 + (s.y | 0) * 17 + 7) >>> 0;
  return { size, form: formFor(size, seedRoll, water) };
}

/**
 * What a town's population is DERIVED to be — the same "old saves grow"
 * trick `dominion.populationOf` uses: strength is what the world tracks, and
 * age is what the world has done. A town with a garrison and ten seasons
 * behind it is a town people move to.
 */
export function townPopulation(site, { seasons = 0, held = 0 } = {}) {
  const s = site || {};
  const age = Math.max(0, (seasons | 0) - (s._founded | 0));
  // v8.50 — a town on a plane you HOLD grows faster: `held` is demesne.js's
  // holdBonus (a soul per third of the plane that is yours, three for the whole)
  return 1 + (s.garrison ? 1 : 0) + Math.min(8, Math.floor(age / 5)) + Math.max(0, held | 0);
}

// ---------------------------------------------------------------------------
// GENERATION
// ---------------------------------------------------------------------------

/**
 * Build a town plan.
 *
 * `opts.form` names a street plan from FORMS; the builder draws that family's
 * skeleton (grid, ring, crescent, quay…) and stamps a service into each
 * building cell. Legibility is not decoration: a player must know which
 * building is the inn before walking in, so every building carries a glyph, a
 * colour and a sign, and the renderer paints them over the roof.
 *
 * The classic `grid-standard` form is byte-identical to every pre-v6.42 town
 * — same gates, same plaza, same blocks — so the kernel stamps it unchanged
 * and old saves re-enter the towns they left.
 */
export function generateTown(seed, opts = {}) {
  const size = opts.size || sizeFor(opts);
  const S = SIZES[size] || SIZES.town;
  const W = S.w, H = S.h;
  // v6.46 — a water town with no form of its own draws from the WATER pool,
  // so `generateTown(seed, { water: 'river' })` is a river town and not a
  // dry grid pretending to be one. Dry towns keep the classic default.
  // (`formFor` returns an id; FORM_BY_ID turns it into the form itself.)
  const form = FORM_BY_ID[opts.form]
    || FORM_BY_ID[formFor(size, seed, opts.water, opts.ground)]
    || FORM_BY_ID['grid-standard'];
  const tiles = Array.from({ length: H }, () => new Array(W).fill(TILE.street));

  // --- the bound --------------------------------------------------------
  // A bastion gets its notches (the star), and the wall rule comes from the
  // form, not the size table, so a walled hamlet is possible and an unwalled
  // seat is.
  for (let x = 0; x < W; x++) { tiles[0][x] = TILE.wall; tiles[H - 1][x] = TILE.wall; }
  for (let y = 0; y < H; y++) { tiles[y][0] = TILE.wall; tiles[y][W - 1] = TILE.wall; }
  if (form.family === 'bastion') {
    const notches = 4;
    for (let i = 0; i < notches; i++) {
      const nx = 2 + Math.floor(((W - 4) * (i + 0.5)) / notches);
      tiles[0][nx] = TILE.wall; tiles[H - 1][nx] = TILE.wall;
      if (i % 2 === 0) { tiles[1][nx] = TILE.wall; tiles[H - 2][nx] = TILE.wall; }
    }
  }

  // --- gates ------------------------------------------------------------
  // v9.10 -- SEVERAL WAYS OUT. A walled town opens on all four cardinal
  // walls; an unwalled one on three; two where the ground is broken; and
  // ONE only where the terrain truly demands it -- a town clasped by
  // mountains or crags (its ground's dominant rock), where the other
  // walls would open onto a cliff. The south gate is gates[0], exactly
  // where the C kernel stamps it (town_parity holds).
  const gates = [];
  const addGate = (x, y) => { tiles[y][x] = TILE.gate; gates.push({ x, y }); };
  const gx = 2 + (mix(seed, 1, 3) % (W - 5));
  addGate(gx, H - 1);
  {
    const dom = (opts.ground && opts.ground.dominant) || '';
    const clasped = dom === 'crag' || dom === 'stone' || dom === 'scree';
    const hilly = dom === 'ash' || dom === 'ice' || dom === 'thinice';
    let want = form.wall ? 4 : 3;
    if (hilly) want = Math.min(want, 2 + (mix(seed, 9, 4) % 2));
    if (clasped && mix(seed, 11, 6) % 3 === 0) want = 1;        // the mountains demand it
    else if (clasped) want = Math.min(want, 2);
    if (opts.water === 'port') want = Math.max(want, 2);        // a port always has its sea side too
    const gy = 2 + (mix(seed, 2, 7) % (H - 5));
    if (want >= 2) addGate(0, gy);
    if (want >= 3) addGate(W - 1, 2 + (mix(seed, 4, 9) % (H - 5)));
    if (want >= 4) addGate(2 + (mix(seed, 6, 13) % (W - 5)), 0);
  }

  // --- the skeleton: cells (where buildings may stand) + the plaza -------
  const layout = layoutFor(form, W, H, seed);
  const plaza = layout.plaza || null;
  if (plaza) {
    for (let y = plaza.y; y < plaza.y + plaza.h; y++) {
      for (let x = plaza.x; x < plaza.x + plaza.w; x++) tiles[y][x] = TILE.plaza;
    }
  }

  // --- buildings, one per cell -------------------------------------------
  const buildings = [];
  const roster = (ROSTER[size] || ROSTER.town).slice();
  // v9.98 — WP3: a slanted town keeps its profession's hall, placed second so
  // it stands even where a form runs out of cells before the roster does.
  if (opts.slant && opts.slant.id) roster.splice(1, 0, 'guild');
  const overlapsPlaza = (bx, by, bw, bh) => plaza
    && bx < plaza.x + plaza.w + 1 && bx + bw + 1 > plaza.x
    && by < plaza.y + plaza.h + 1 && by + bh + 1 > plaza.y;

  let n = 0;
  for (let i = 0; i < layout.cells.length; i++) {
    const cell = layout.cells[i];
    if (cell.kind === 'garden') {
      for (let gy = cell.y; gy < cell.y + cell.h; gy += 2) {
        for (let gx = cell.x; gx < cell.x + cell.w; gx += 2) {
          if (tiles[gy][gx] === TILE.street) tiles[gy][gx] = TILE.garden;
        }
      }
      continue;
    }
    // NB `>>>`, not `>>`. `mix` returns a uint32, and the signed shift on a
    // value at or above 2^31 comes back NEGATIVE - which put buildings at
    // x = -3 and threw on the first seed tried. Unsigned everywhere here.
    const r = form.family === 'grid'
      ? mix(seed, cell.cx * 13 + cell.cy, n + 5)
      : mix(seed, i * 13 + 7, n + 5);
    const bw = Math.max(5, Math.min(cell.w - 1, 5 + (r % 4)));
    const bh = Math.max(4, Math.min(cell.h - 1, 4 + ((r >>> 4) % 3)));
    const bx = cell.x + ((r >>> 8) % Math.max(1, cell.w - bw));
    const by = cell.y + ((r >>> 12) % Math.max(1, cell.h - bh));
    if (bx + bw >= W - 1 || by + bh >= H - 1) continue;
    if (overlapsPlaza(bx, by, bw, bh)) continue;

    // Houses are scenery: walled blocks with no door and no service. They are
    // what the player cannot enter, and that is a real thing in a town.
    const serviceId = cell.kind === 'house' ? null : roster.shift();
    if (!serviceId) {
      if (form.family === 'grid') break;      // classic stops when stocked
      stampHouse(tiles, bx, by, bw, bh);
      continue;
    }
    const svc = SERVICE_BY_ID[serviceId] || SERVICES[0];

    // Walls, then a hollow interior.
    for (let y = by; y < by + bh; y++) {
      for (let x = bx; x < bx + bw; x++) {
        const edge = (x === bx || x === bx + bw - 1 || y === by || y === by + bh - 1);
        tiles[y][x] = edge ? TILE.wall : TILE.inside;
      }
    }
    // ONE door, on the side facing the most street. South is preferred — a
    // door a player cannot see from the street is a door they will not find —
    // but a door that faces ANOTHER building's wall is a door into a wall, so
    // the side is picked by what is beyond it: the first of south, north,
    // east, west whose far side is open ground.
    const door = pickDoor(tiles, bx, by, bw, bh, W, H);
    tiles[door.y][door.x] = TILE.door;

    buildings.push({
      x: bx, y: by, w: bw, h: bh, door,
      service: svc.id, glyph: svc.glyph, color: svc.color,
      // v9.98 — the profession hall wears its tier: "A skald hall", "The Eisteddfod"
      name: svc.id === 'guild' && opts.slant && opts.slant.tierName
        ? opts.slant.tierName.charAt(0).toUpperCase() + opts.slant.tierName.slice(1) : svc.name,
      sign: svc.id === 'guild' && opts.slant && opts.slant.name
        ? `The hall of ${opts.slant.name}. Its masters take pupils for coin, once a season.` : svc.sign,
      locked: (svc.id === 'hall' && !opts.holder)
        || (svc.id === 'home' && !opts.home),
    });
    n += 1;
  }

  // --- the doorstep, cleared ----------------------------------------------
  // The rider arrives just inside the south gate, and a house that grew
  // across the doorstep would strand the flood and the town with it. A small
  // clear zone is stamped last so no form can brick its own front door.
  for (const g of gates) {
    const ix = g.x === 0 ? 1 : g.x === W - 1 ? W - 2 : g.x;
    const iy = g.y === 0 ? 1 : g.y === H - 1 ? H - 2 : g.y;
    if (tiles[iy][ix] === TILE.wall) tiles[iy][ix] = TILE.street;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = ix + dx, ny = iy + dy;
      if (nx >= 1 && ny >= 1 && nx < W - 1 && ny < H - 1
          && tiles[ny][nx] !== TILE.wall && tiles[ny][nx] !== TILE.gate) tiles[ny][nx] = TILE.street;
    }
  }
  {
    const ey = Math.max(1, gates[0].y - 1);
    if (tiles[ey][gates[0].x] !== TILE.street) tiles[ey][gates[0].x] = TILE.street;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gates[0].x + dx, ny = ey + dy;
      if (nx >= 1 && ny >= 1 && nx < W - 1 && ny < H - 1
          && tiles[ny][nx] !== TILE.wall) tiles[ny][nx] = TILE.street;
    }
  }

  // --- gardens, so the leftovers are not all pavement ---------------------
  for (let i = 0; i < W * H * 0.02; i++) {
    const x = 1 + mix(seed, i, 21) % (W - 2);
    const y = 1 + mix(seed, i, 33) % (H - 2);
    if (tiles[y][x] === TILE.street) tiles[y][x] = TILE.garden;
  }

  // v6.46 — THE WATER TOWNS. A town that stands on a river or a shore brings
  // its water inside the walls: the waterway the form reserved is filled
  // now, with bridges where the streets cross it. The gate tile and every
  // door are sacred — a port's sea gate sits at the foot of a pier instead.
  if (opts.water && layout.waterway) {
    carveWater(tiles, W, H, gates, buildings, seed, layout.waterway, opts.water);
  }

  const plan = {
    size, w: W, h: H, tiles, buildings, gates, plaza,
    name: opts.name || 'a town',
    holder: opts.holder || null,
    seed, form: form.id, formName: form.name,
    // v6.46 — what water this town stands on, and the colour it wears (the
    // plane's own reading: molten glass on the Ember Wastes, still ice on
    // the Rime Expanse).
    water: opts.water || null,
    waterColor: opts.waterColor || null,
    // Where the rider stands on arrival: just inside the first gate.
    entry: { x: gates[0].x, y: Math.max(1, gates[0].y - 1) },
    // v8.30 — the section's ground: inks, works, market, slant (townground.js)
    ground: opts.ground || null,
    slant: opts.slant || null,   // v9.98 — WP3: the one slant this town's hall door answers to
  };
  ensureReachable(plan);
  consultKernel(plan, S);
  if (plan.ground) plan.works = layWorks(plan, plan.ground, seed, TILE);
  return plan;
}

/**
 * THE DOOR, CHOSEN BY WHAT IS BEYOND IT.
 *
 * ONE door, on the side facing the most street. South is preferred — a door
 * a player cannot see from the street is a door they will not find — but a
 * door that faces ANOTHER building's wall is a door into a wall, so the side
 * is picked by what is beyond it: the first of south, north, east, west
 * whose far side is open ground.
 */
function pickDoor(tiles, bx, by, bw, bh, W, H) {
  const beyond = (px, py) => {
    if (px < 0 || py < 0 || px >= W || py >= H) return TILE.outside;
    return tiles[py][px];
  };
  const OPEN = new Set([TILE.street, TILE.plaza, TILE.garden, TILE.bridge]);
  const cands = [
    { x: bx + Math.floor(bw / 2), y: by + bh - 1, out: [0, 1] },
    { x: bx + Math.floor(bw / 2), y: by, out: [0, -1] },
    { x: bx + bw - 1, y: by + Math.floor(bh / 2), out: [1, 0] },
    { x: bx, y: by + Math.floor(bh / 2), out: [-1, 0] },
  ];
  let door = cands[0];
  for (const c of cands) {
    if (OPEN.has(beyond(c.x + c.out[0], c.y + c.out[1]))) { door = c; break; }
  }
  if (door.y >= H - 1) door.y = by;
  return door;
}

/**
 * v6.46 — FILL THE WATER THE FORM RESERVED.
 *
 * The water-native forms leave a `waterway` — a band (horizontal or
 * vertical) or a region — and this pass fills it AFTER the buildings are
 * stamped, so no building ever stands in the river and the water never
 * paints over a building. Bridges carry the streets across: the gate's own
 * street always crosses, and one or two more seed-driven spans join the
 * banks, so every door stays reachable from every gate. The gate tile and
 * every door tile are sacred — water never replaces them; a port's sea gate
 * sits at the foot of a PIER instead, riding the basin to the quay.
 */
function carveWater(tiles, W, H, gates, buildings, seed, waterway, water) {
  if (!waterway) return;
  const sacred = new Set([TILE.door, TILE.gate, TILE.bridge, TILE.water]);
  const inBand = (x, y) => waterway.axis === 'v'
    ? (x >= waterway.x0 && x <= waterway.x1)
    : (y >= waterway.y0 && y <= waterway.y1);
  const inRegion = (x, y) => waterway.region
    && x >= waterway.region.x && x < waterway.region.x + waterway.region.w
    && y >= waterway.region.y && y < waterway.region.y + waterway.region.h;

  // 1. drown the waterway. Plaza cells are kept where the form asked (the
  //    span's market bridge is a plaza deck); everywhere else the water
  //    takes the street, the garden, the plaza — and, at the walls, the
  //    wall itself, so a river visibly flows out through the town's walls
  //    and a port's sea gate opens onto its basin.
  const drowned = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (waterway.region ? !inRegion(x, y) : !inBand(x, y)) continue;
      const t = tiles[y][x];
      if (sacred.has(t)) continue;
      if (waterway.keepPlaza && t === TILE.plaza) continue;
      if (t === TILE.street || t === TILE.garden || t === TILE.plaza || t === TILE.wall) {
        tiles[y][x] = TILE.water;
        drowned.push([x, y]);
      }
    }
  }
  void drowned;

  // 2. the bridges. The gate's street always crosses; one or two more spans
  //    are thrown at seed-driven streets, so the far bank is never a dead
  //    end. A region (a port's basin, a cove's bay) instead lays PIERS: the
  //    gate column rides the water to the far shore, and a second pier
  //    reaches a lantern island in the middle of it.
  if (waterway.axis === 'h') {
    const gx = gates[0] ? gates[0].x : Math.floor(W / 2);
    const cols = [gx];
    const span = Math.max(6, Math.floor(W / 3));
    const add = (x) => {
      let v = ((x + span) % (W - 4)) + 2;
      if (v < 2) v = 2;
      if (cols.every((c) => Math.abs(c - v) >= 5)) cols.push(v);
    };
    add(gx);
    if (waterway.y1 - waterway.y0 >= 2) add(cols[cols.length - 1]);
    for (const x of cols) {
      for (let y = waterway.y0; y <= waterway.y1; y++) {
        const t = tiles[y][x];
        if (t === TILE.water || t === TILE.plaza) tiles[y][x] = TILE.bridge;
      }
    }
  } else if (waterway.axis === 'v') {
    const ey = Math.max(2, gates[0] ? gates[0].y - 1 : Math.floor(H / 2));
    const rows = [ey];
    const span = Math.max(5, Math.floor(H / 3));
    const add = (y) => {
      let v = ((y + span) % (H - 4)) + 2;
      if (v < 2) v = 2;
      if (rows.every((r) => Math.abs(r - v) >= 4)) rows.push(v);
    };
    add(ey);
    for (const y of rows) {
      for (let x = waterway.x0; x <= waterway.x1; x++) {
        if (tiles[y][x] === TILE.water) tiles[y][x] = TILE.bridge;
      }
    }
  } else if (waterway.region) {
    const r = waterway.region;
    const gx = gates[0] ? gates[0].x : Math.floor(W / 2);
    for (let y = r.y; y < r.y + r.h; y++) {
      if (tiles[y][gx] === TILE.water) tiles[y][gx] = TILE.bridge;   // the sea gate's pier
    }
    const isx = Math.max(r.x + 2, Math.min(r.x + r.w - 3, Math.floor(W / 2)));
    const islandY = r.y + Math.max(1, Math.floor(r.h / 2) - 1);
    for (let y = r.y; y <= islandY; y++) {
      if (tiles[y][isx] === TILE.water) tiles[y][isx] = TILE.bridge; // the reach to the island
    }
    if (tiles[islandY][isx] === TILE.bridge) tiles[islandY][isx] = TILE.plaza; // the island
  }

  // 3. no building may straddle the water. The water-native forms reserve
  //    their water so none ever do; this is the guard that keeps a geometry
  //    slip from leaving a door on the far side of a river.
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i];
    let wet = false;
    for (let y = b.y; y < b.y + b.h && !wet; y++) {
      for (let x = b.x; x < b.x + b.w && !wet; x++) {
        if (tiles[y] && tiles[y][x] === TILE.water) wet = true;
      }
    }
    if (wet) buildings.splice(i, 1);
  }
}

/** A scenery house: walls and a hollow interior, but no door to find. */
function stampHouse(tiles, bx, by, bw, bh) {
  for (let y = by; y < by + bh; y++) {
    for (let x = bx; x < bx + bw; x++) {
      const edge = (x === bx || x === bx + bw - 1 || y === by || y === by + bh - 1);
      tiles[y][x] = edge ? TILE.wall : TILE.inside;
    }
  }
}

/**
 * THE SKELETON — cells and plaza, per family.
 *
 * Every family returns a list of cell rects (the area a building may be
 * stamped inside, with a one-tile margin) plus an optional plaza rect. The
 * classic grid returns exactly the cells the pre-v6.42 builder used, in the
 * same order, so `grid-standard` is byte-identical.
 *
 * The register, for the record: grid and brick are Ultima IV's walled grid
 * and its bricklayer variant; main and bazaar are the Dragon Quest hamlet
 * and its market; ring and radial are Phantasy Star's hub towns; crescent
 * is Chrono Trigger's curved lane; casbah and twin are Lufia's warrens and
 * its double squares; cathedral and metropolis are the Final Fantasy
 * capitals; bastion is the Shining Force star fort; harbor is the quay of
 * the water-side towns; checker and diagonal are the garden towns and the
 * sheared plan of the later 16-bit titles.
 *
 * v6.46 — the water families RESERVE their water in the skeleton: canal and
 * span leave a river band down the middle of the town, quay leaves a sea
 * channel, cove leaves a bay where the plaza would be, and port leaves a
 * harbour basin inside the sea gate. Each returns a `waterway` rect (or
 * band) in its layout; `generateTown` fills it after the buildings are
 * stamped, and lays the bridges across it.
 */
function layoutFor(form, W, H, seed) {
  const { family, cols, rows } = form;
  const cellW = Math.max(8, Math.floor((W - 4) / cols));
  const cellH = Math.max(8, Math.floor((H - 4) / rows));
  const gx = (cx) => 2 + cx * cellW + 1;
  const gy = (cy) => 2 + cy * cellH + 1;
  const centerPlaza = (frac) => ({
    x: Math.floor((W - Math.max(6, Math.floor(W * (frac || 0.22)))) / 2),
    y: Math.floor((H - Math.max(4, Math.floor(H * (frac || 0.22)))) / 2),
    w: Math.max(6, Math.floor(W * (frac || 0.22))),
    h: Math.max(4, Math.floor(H * (frac || 0.22))),
  });
  const cell = (x, y, w, h, kind, cx, cy) =>
    ({ x, y, w, h, kind: kind || 'building', cx: cx == null ? 0 : cx, cy: cy == null ? 0 : cy });

  switch (family) {
    // ── the classic ────────────────────────────────────────────────────────
    // cy-major, exactly as before, with the cell's grid coords carried so the
    // hash chain is unchanged. `grid-standard` is byte-identical to v6.41.
    case 'grid': {
      const cells = [];
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          cells.push(cell(gx(cx), gy(cy), cellW - 2, cellH - 2, 'building', cx, cy));
        }
      }
      return { cells, plaza: form.plaza === 'center' ? centerPlaza() : null };
    }

    // ── brick — rows stepped sideways like a bricklayer's wall ─────────────
    case 'brick': {
      const cells = [];
      const sh = Math.floor(cellW / (form.shift ? 2 : 3));
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const ox = (cy % 2) ? sh : 0;
          cells.push(cell(gx(cx) + ox, gy(cy), cellW - 2, cellH - 2, 'building', cx, cy));
        }
      }
      return { cells, plaza: form.plaza === 'center' ? centerPlaza() : null };
    }

    // ── main — one street, shops on both sides (the Dragon Quest hamlet) ───
    case 'main': {
      const cells = [];
      const streetY = Math.floor(H / 2);
      const topH = Math.max(6, streetY - 2 - form.street);
      const botY = streetY + form.street;
      const botH = Math.max(6, H - 3 - botY);
      for (let i = 0; i < cols; i++) {
        const w = Math.max(8, Math.floor((W - 8) / cols));
        cells.push(cell(4 + i * w, 2, w - 2, topH - 1, 'building', i, 0));
        cells.push(cell(4 + i * w, botY, w - 2, botH - 1, 'building', i, 1));
      }
      return { cells, plaza: null };   // the street IS the plaza
    }

    // ── ring — blocks around a central market (the Phantasy Star hub) ──────
    // Four corner blocks; the "double ring" adds four edge blocks between the
    // corners, which is the octagon town. Blocks never overlap because the
    // corners stop a third of the way in and the edges fill the gaps between
    // them, one street apart.
    case 'ring': {
      const cells = [];
      const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
      const pw = Math.max(8, Math.floor(W * 0.16));
      const ph = Math.max(6, Math.floor(H * 0.16));
      const plaza = { x: midX - Math.floor(pw / 2), y: midY - Math.floor(ph / 2), w: pw, h: ph };
      const qw = Math.max(8, Math.floor((W - 4) / 3));
      const qh = Math.max(8, Math.floor((H - 4) / 3));
      const corners = [
        { x: 2, y: 2 }, { x: W - 2 - qw, y: 2 },
        { x: 2, y: H - 2 - qh }, { x: W - 2 - qw, y: H - 2 - qh },
      ];
      let i = 0;
      for (const c of corners) {
        cells.push(cell(c.x + 1, c.y + 1, qw - 2, qh - 2, 'building', i, 0));
        i++;
      }
      if (form.ring === 2) {
        const ew = Math.max(6, qw - 2), eh = Math.max(6, qh - 2);
        cells.push(cell(midX - Math.floor(ew / 2), 2, ew, Math.max(5, Math.floor(qh * 0.5)), 'building', 4, 1));
        cells.push(cell(midX - Math.floor(ew / 2), H - 2 - Math.max(5, Math.floor(qh * 0.5)), ew, Math.max(5, Math.floor(qh * 0.5)), 'building', 5, 1));
        cells.push(cell(2, midY - Math.floor(eh / 2), Math.max(5, Math.floor(qw * 0.5)), eh, 'building', 6, 1));
        cells.push(cell(W - 2 - Math.max(5, Math.floor(qw * 0.5)), midY - Math.floor(eh / 2), Math.max(5, Math.floor(qw * 0.5)), eh, 'building', 7, 1));
      }
      return { cells, plaza };
    }

    // ── radial — spokes from the plaza to the wall ─────────────────────────
    case 'radial': {
      const cells = [];
      const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
      const pw = Math.max(6, Math.floor(W * 0.13));
      const ph = Math.max(5, Math.floor(H * 0.13));
      const plaza = { x: midX - Math.floor(pw / 2), y: midY - Math.floor(ph / 2), w: pw, h: ph };
      const qw = Math.max(8, Math.floor((W - 4) / 3));
      const qh = Math.max(8, Math.floor((H - 4) / 3));
      const corners = [
        { x: 2, y: 2 }, { x: W - 2 - qw, y: 2 },
        { x: 2, y: H - 2 - qh }, { x: W - 2 - qw, y: H - 2 - qh },
      ];
      let i = 0;
      for (const c of corners) {
        cells.push(cell(c.x + 1, c.y + 1, qw - 2, qh - 2, 'building', i, 0));
        i++;
      }
      if (form.ring === 2) {
        // the four spokes: long blocks from the plaza's edge out to the wall
        const ew = Math.max(6, qw - 2), eh = Math.max(6, qh - 2);
        cells.push(cell(midX - Math.floor(ew / 2), 2, ew,
                        Math.max(5, Math.floor((H - ph) / 2) - 3), 'building', 4, 1));
        cells.push(cell(midX - Math.floor(ew / 2), midY + Math.floor(ph / 2) + 3, ew,
                        Math.max(5, Math.floor((H - ph) / 2) - 3), 'building', 5, 1));
        cells.push(cell(2, midY - Math.floor(eh / 2),
                        Math.max(5, Math.floor((W - pw) / 2) - 3), eh, 'building', 6, 1));
        cells.push(cell(midX + Math.floor(pw / 2) + 3, midY - Math.floor(eh / 2),
                        Math.max(5, Math.floor((W - pw) / 2) - 3), eh, 'building', 7, 1));
      }
      return { cells, plaza };
    }

    // ── cross — the crossroads, four quarters ──────────────────────────────
    case 'cross': {
      const cells = [];
      const cx0 = Math.floor(W / 2), cy0 = Math.floor(H / 2);
      const sw = form.street, sh = form.street;
      const qw = Math.max(8, Math.floor((W - 4 - sw) / 2));
      const qh = Math.max(8, Math.floor((H - 4 - sh) / 2));
      let i = 0;
      for (let qy = 0; qy < 2; qy++) {
        for (let qx = 0; qx < 2; qx++) {
          cells.push(cell(2 + qx * (qw + sw) + 1, 2 + qy * (qh + sh) + 1,
                          qw - 1, qh - 1, 'building', i, 0));
          i++;
        }
      }
      // the central crossing, which is the town square
      const plaza = {
        x: cx0 - Math.floor(sw / 2) - 1, y: cy0 - Math.floor(sh / 2) - 1,
        w: sw + 2, h: sh + 2,
      };
      return { cells, plaza };
    }

    // ── casbah — dense, crooked, narrow (the Lufia warren) ─────────────────
    case 'casbah': {
      const cells = [];
      const cw = Math.max(6, Math.floor((W - 4) / cols));
      const ch = Math.max(6, Math.floor((H - 4) / rows));
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const off = (cy % 2) ? Math.floor(cw / 2) : 0;
          const isCourt = form.ring === 1 && (cx + cy) % 2 === 0;
          cells.push(cell(2 + cx * cw + 1 + off, 2 + cy * ch + 1,
                          Math.max(5, cw - 2), Math.max(5, ch - 2),
                          isCourt ? 'garden' : 'building', cx, cy));
        }
      }
      return { cells, plaza: null };
    }

    // ── cathedral — one huge square, buildings round the rim ───────────────
    case 'cathedral': {
      const cells = [];
      const pw = Math.max(10, Math.floor(W * 0.42));
      const ph = Math.max(8, Math.floor(H * 0.40));
      const plaza = {
        x: Math.floor((W - pw) / 2), y: Math.floor((H - ph) / 2), w: pw, h: ph,
      };
      const rim = form.ring === 2 ? 2 : 1;
      // rim blocks at the four corners and, on the minster, along the sides
      const qw = Math.max(8, Math.floor((W - pw) / 2) - 3);
      const qh = Math.max(8, Math.floor((H - ph) / 2) - 3);
      const corners = [
        { x: 2, y: 2, w: qw, h: qh },
        { x: W - 2 - qw, y: 2, w: qw, h: qh },
        { x: 2, y: H - 2 - qh, w: qw, h: qh },
        { x: W - 2 - qw, y: H - 2 - qh, w: qw, h: qh },
      ];
      let i = 0;
      for (const c of corners) {
        cells.push(cell(c.x + 1, c.y + 1, Math.max(6, c.w - 2), Math.max(6, c.h - 2), 'building', i, 0));
        i++;
        if (rim === 2) {
          const midW = Math.max(6, Math.floor((W - pw) / 2) - 3);
          cells.push(cell(2, Math.floor(H / 2) - Math.floor(qh / 2), midW - 1, Math.max(6, qh - 1), 'house', i, 1));
          cells.push(cell(W - 2 - midW + 1, Math.floor(H / 2) - Math.floor(qh / 2), midW - 1, Math.max(6, qh - 1), 'house', i, 2));
          i++;
        }
      }
      return { cells, plaza };
    }

    // ── harbor — a quay, and the town hugging it ───────────────────────────
    case 'harbor': {
      const cells = [];
      const qh = Math.max(4, Math.floor(H * 0.12));
      const plaza = { x: 3, y: H - 2 - qh, w: W - 6, h: qh };   // the quay
      const topH = Math.max(8, H - 4 - qh);
      const cw = Math.max(8, Math.floor((W - 6) / cols));
      for (let i = 0; i < cols; i++) {
        cells.push(cell(3 + i * cw, 2, cw - 2, Math.floor(topH / 2) - 1, 'building', i, 0));
        cells.push(cell(3 + i * cw, 2 + Math.floor(topH / 2), cw - 2,
                        topH - Math.floor(topH / 2) - 2, 'building', i, 1));
      }
      return { cells, plaza };
    }

    // ── bazaar — many small stalls, no square ──────────────────────────────
    case 'bazaar': {
      const cells = [];
      const cw = Math.max(7, Math.floor((W - 4) / cols));
      const ch = Math.max(7, Math.floor((H - 4) / rows));
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const off = (cy % 2) ? Math.floor(cw / 2) : 0;
          cells.push(cell(2 + cx * cw + 1 + off, 2 + cy * ch + 1,
                          Math.max(5, cw - 2), Math.max(5, ch - 2),
                          (cx + cy) % 2 === 0 ? 'building' : 'house', cx, cy));
        }
      }
      return { cells, plaza: null };
    }

    // ── twin — two plazas joined by an avenue ──────────────────────────────
    case 'twin': {
      const cells = [];
      const pw = Math.max(6, Math.floor(W * 0.16));
      const ph = Math.max(5, Math.floor(H * 0.24));
      const midX = Math.floor(W / 2);
      const west = { x: 3, y: Math.floor((H - ph) / 2), w: pw, h: ph };
      const east = { x: W - 3 - pw, y: Math.floor((H - ph) / 2), w: pw, h: ph };
      const blocks = [
        { x: 3, y: 2, w: midX - 6, h: Math.floor((H - ph) / 2) - 3 },
        { x: 3, y: Math.floor((H + ph) / 2) + 1, w: midX - 6, h: H - 4 - Math.floor((H + ph) / 2) },
        { x: midX + 3, y: 2, w: W - 4 - midX - 3, h: Math.floor((H - ph) / 2) - 3 },
        { x: midX + 3, y: Math.floor((H + ph) / 2) + 1, w: W - 4 - midX - 3, h: H - 4 - Math.floor((H + ph) / 2) },
      ];
      blocks.forEach((b, i) => cells.push(cell(b.x + 1, b.y + 1, Math.max(6, b.w - 2), Math.max(6, b.h - 2), 'building', i, 0)));
      // a second row on the moot
      if (form.rows === 3) {
        const midW = midX - 6;
        cells.push(cell(3 + 1, Math.floor(H / 2) - 1, Math.max(6, midW - 2), 5, 'house', 4, 1));
        cells.push(cell(midX + 3 + 1, Math.floor(H / 2) - 1, Math.max(6, midW - 2), 5, 'house', 5, 1));
      }
      return { cells, plaza: { x: west.x, y: west.y, w: west.w + (east.x - west.x) + east.w, h: ph } };
    }

    // ── checker — blocks and gardens alternating ───────────────────────────
    case 'checker': {
      const cells = [];
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const garden = form.ring === 1 ? ((cx + cy) % 2 === 0) : ((cx + cy) % 2 === 1);
          cells.push(cell(gx(cx), gy(cy), cellW - 2, cellH - 2,
                          garden ? 'garden' : 'building', cx, cy));
        }
      }
      return { cells, plaza: form.plaza === 'center' ? centerPlaza() : null };
    }

    // ── diagonal — the sheared diamond (the Phantasy Star skew) ────────────
    // Every other column is shoved sideways by half a cell and made narrower
    // by the same amount, so the row reads as a diamond run without any two
    // cells overlapping — the shifted column's loss is its neighbour's gain.
    case 'diagonal': {
      const cells = [];
      const sh = Math.max(2, Math.floor(cellW / 3));
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const shifted = ((cy + cx) % 2) === 1;
          cells.push(cell(gx(cx) + (shifted ? sh : 0), gy(cy),
                          Math.max(5, cellW - 2 - (shifted ? sh : 0)), cellH - 2,
                          'building', cx, cy));
        }
      }
      return { cells, plaza: form.plaza === 'center' ? centerPlaza() : null };
    }

    // ── crescent — a curved lane (the Chrono Trigger bow) ──────────────────
    case 'crescent': {
      const cells = [];
      const cy0 = Math.floor(H / 2);
      const pMid = Math.floor(W * 0.5);
      const pW = Math.max(8, Math.floor(W * 0.30));
      // the bow: a curved band approximated by three plaza rects
      const ph = Math.max(4, Math.floor(H * 0.07));
      const plaza = { x: pMid - Math.floor(pW / 2), y: cy0 - Math.floor(ph / 2), w: pW, h: ph };
      const arms = form.ring === 2;
      const topH = Math.max(7, cy0 - 2 - ph);
      const botY = cy0 + ph;
      const botH = Math.max(7, H - 3 - botY);
      const cw = Math.max(8, Math.floor((W - 8) / 3));
      for (let i = 0; i < 3; i++) {
        cells.push(cell(4 + i * cw, 2, cw - 2, topH - 1, 'building', i, 0));
        cells.push(cell(4 + i * cw, botY, cw - 2, botH - 1, 'building', i, 1));
      }
      if (arms) {
        cells.push(cell(2, Math.floor(H / 2) - 3, Math.max(6, Math.floor(pW * 0.22)), 6, 'house', 3, 2));
        cells.push(cell(W - 2 - Math.max(6, Math.floor(pW * 0.22)), Math.floor(H / 2) - 3,
                        Math.max(6, Math.floor(pW * 0.22)), 6, 'house', 4, 2));
      }
      return { cells, plaza };
    }

    // ── bastion — a star fort, grid within (the Shining Force citadel) ─────
    case 'bastion': {
      const cells = [];
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          cells.push(cell(gx(cx), gy(cy), cellW - 2, cellH - 2, 'building', cx, cy));
        }
      }
      return { cells, plaza: form.plaza === 'center' ? centerPlaza() : null };
    }

    // ── metropolis — a capital's capital: the octagon round a royal square ──
    // The same geometry as the double ring — four corner quarters and four
    // edge blocks filling the gaps between them, one street apart — around a
    // square big enough to hold a coronation. The corner blocks take the
    // services; the edge blocks are the royal household's houses.
    case 'metropolis': {
      const cells = [];
      const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
      const pw = Math.max(10, Math.floor(W * 0.30));
      const ph = Math.max(8, Math.floor(H * 0.26));
      const plaza = { x: midX - Math.floor(pw / 2), y: midY - Math.floor(ph / 2), w: pw, h: ph };
      const qw = Math.max(8, Math.floor((W - 4) / 3));
      const qh = Math.max(8, Math.floor((H - 4) / 3));
      const corners = [
        { x: 2, y: 2 }, { x: W - 2 - qw, y: 2 },
        { x: 2, y: H - 2 - qh }, { x: W - 2 - qw, y: H - 2 - qh },
      ];
      let i = 0;
      for (const c of corners) {
        cells.push(cell(c.x + 1, c.y + 1, qw - 2, qh - 2, 'building', i, 0));
        i++;
      }
      const ew = Math.max(6, qw - 2), eh = Math.max(6, qh - 2);
      const ehH = Math.max(5, Math.floor(qh * 0.5));
      const ewW = Math.max(5, Math.floor(qw * 0.5));
      cells.push(cell(midX - Math.floor(ew / 2), 2, ew, ehH, 'house', 4, 1));
      cells.push(cell(midX - Math.floor(ew / 2), H - 2 - ehH, ew, ehH, 'house', 5, 1));
      cells.push(cell(2, midY - Math.floor(eh / 2), ewW, eh, 'house', 6, 1));
      cells.push(cell(W - 2 - ewW, midY - Math.floor(eh / 2), ewW, eh, 'house', 7, 1));
      return { cells, plaza };
    }

    // ── v6.46 — THE WATER FAMILIES ────────────────────────────────────────
    // Each reserves its water in the skeleton and returns it as a `waterway`
    // the builder fills AFTER the buildings, so no building is ever stamped
    // over water and the water is never painted over a building.

    // ── canal — a river down the middle of the town, banks of buildings ────
    // (Suikoden's Two River, Terranigma's towns). Row runs east–west, col
    // runs north–south; the bridges land on the gate's street and on two
    // seed-driven streets, so every bank is reachable from every bank.
    case 'canal': {
      const cells = [];
      const cw = Math.max(8, Math.floor((W - 8) / cols));
      const ch = Math.max(8, Math.floor((H - 8) / rows));
      if (form.vertical) {
        const x0 = Math.floor(W / 2) - 2, x1 = x0 + 3;
        for (let cy = 0; cy < rows; cy++) {
          for (let cx = 0; cx < cols; cx++) {
            const bx = cx === 0 ? 3 : x1 + 2;
            cells.push(cell(bx, 3 + cy * (ch + 1), Math.max(6, x0 - 5), Math.max(6, ch - 2), 'building', cx, cy));
          }
        }
        return { cells, plaza: null, waterway: { axis: 'v', x0, x1 } };
      }
      const y0 = Math.floor(H / 2) - 2, y1 = y0 + 3;
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const by = cy === 0 ? 3 : y1 + 2;
          cells.push(cell(3 + cx * (cw + 1), by, Math.max(6, cw - 2), Math.max(6, y0 - 5), 'building', cx, cy));
        }
      }
      return { cells, plaza: null, waterway: { axis: 'h', y0, y1 } };
    }

    // ── span — both banks of the river, the market bridge between ─────────
    // (the FFVI riverside towns). The plaza is the BRIDGE: a deck the width
    // of the market, straddling the band, kept when the water is filled.
    case 'span': {
      const cells = [];
      const cw = Math.max(8, Math.floor((W - 8) / cols));
      const ch = Math.max(8, Math.floor((H - 8) / rows));
      const y0 = Math.floor(H / 2) - 2, y1 = y0 + 3;    // a wide band: the river
      const deck = { x: Math.floor(W / 2) - 4, y: y0 + 1, w: 8, h: 2 };
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const by = cy === 0 ? 3 : y1 + 2;
          cells.push(cell(3 + cx * (cw + 1), by, Math.max(6, cw - 2), Math.max(6, y0 - 5), 'building', cx, cy));
        }
      }
      return { cells, plaza: deck, waterway: { axis: 'h', y0, y1, keepPlaza: true } };
    }

    // ── quay — a town on a pier: a sea channel down the middle, the
    // buildings on two boardwalks, bridges between (FFVIII's Fisherman's
    // Horizon). Unwalled — the sea is the wall.
    case 'quay': {
      const cells = [];
      const ch = Math.max(8, Math.floor((H - 8) / rows));
      const x0 = Math.floor(W / 2) - 2, x1 = x0 + 3;    // a wide sea channel
      for (let cy = 0; cy < rows; cy++) {
        const by = 3 + cy * (ch + 1);
        cells.push(cell(3, by, Math.max(6, x0 - 5), Math.max(6, ch - 2), 'building', 0, cy));
        cells.push(cell(x1 + 2, by, Math.max(6, W - 4 - (x1 + 2)), Math.max(6, ch - 2), 'building', 1, cy));
      }
      return { cells, plaza: null, waterway: { axis: 'v', x0, x1 } };
    }

    // ── cove — a crescent of buildings around a bay where the plaza would
    // be, a pier to a lantern island in the middle (FFX's Besaid, Chrono
    // Cross's Arni). The bay is the waterway; the pier is a bridge to the
    // island, so the town still crosses its own water.
    case 'cove': {
      const cells = [];
      const bw = Math.max(10, Math.floor(W * 0.24));
      const bh = Math.max(6, Math.floor(H * 0.20));
      const bay = {
        x: Math.floor((W - bw) / 2), y: Math.floor(H * 0.42),
        w: bw, h: bh,
      };
      const topH = Math.max(6, bay.y - 3);
      const botY = bay.y + bay.h + 2;
      const botH = Math.max(6, H - 3 - botY);
      const cw = Math.max(8, Math.floor((W - 8) / cols));
      for (let cx = 0; cx < cols; cx++) {
        cells.push(cell(3 + cx * (cw + 1), 3, Math.max(6, cw - 2), Math.max(5, topH - 3), 'building', cx, 0));
        cells.push(cell(3 + cx * (cw + 1), botY, Math.max(6, cw - 2), Math.max(5, botH - 2), 'building', cx, 1));
      }
      return { cells, plaza: bay, waterway: { region: bay } };
    }

    // ── port — the walled harbour: the town above a quay, the basin inside
    // the sea gate, the gate itself at the foot of a pier (FFI's Pravoka,
    // FFIX's Lindblum). The waterway region covers the basin AND the wall
    // row, so the sea gate opens onto water; the pier keeps the way in.
    case 'port': {
      const cells = [];
      const k = Math.min(4, Math.max(3, Math.floor(H * 0.06)));
      const quayY = H - 2 - k;                          // the boardwalk row
      const topH = Math.max(8, quayY - 4);
      const cw = Math.max(8, Math.floor((W - 6) / cols));
      for (let cx = 0; cx < cols; cx++) {
        cells.push(cell(3 + cx * cw, 2, cw - 2, Math.floor(topH / 2) - 1, 'building', cx, 0));
        cells.push(cell(3 + cx * cw, 2 + Math.floor(topH / 2), cw - 2,
                        topH - Math.floor(topH / 2) - 2, 'building', cx, 1));
      }
      const quay = { x: 3, y: quayY, w: W - 6, h: 1 };
      return {
        cells, plaza: quay,
        waterway: { region: { x: 2, y: quayY + 1, w: W - 4, h: k + 1 }, port: true },
      };
    }

    default:
      return { cells: [], plaza: null };
  }
}

/**
 * ASK THE C STREET PLANNER THE SAME QUESTION.
 *
 * v5.55. `town_plan` / `town_check` have shipped and loaded since v5.48, and
 * nothing in the client ever generated a town that way — the JS twin walked,
 * the kernel sat in the package. The player still walks the JS tiles (they
 * carry services, signs, locked halls); the kernel stamps the SAME seed and
 * size and reports how many of ITS doors cannot be reached from ITS gate.
 *
 * Those numbers live on the plan. A generator that disagrees with its twin
 * about the gate is a generator whose hash has drifted, and `selfCheck`
 * fails it rather than papering over it.
 */
function consultKernel(plan, S) {
  plan.kernelBuildings = -1;
  plan.kernelStranded = -1;
  plan.kernelDoors = -1;
  plan.kernelGate = null;
  const n = townPlan(plan.seed >>> 0, plan.w | 0, plan.h | 0, S.blocks | 0,
                     S.wall ? 1 : 0, S.plaza ? 1 : 0);
  if (n < 0) return;
  plan.kernelBuildings = n | 0;
  plan.kernelStranded = townStranded() | 0;
  plan.kernelDoors = townDoors() | 0;
  plan.kernelWalkable = townWalkableReached() | 0;
  const gx = townGateX() | 0, gy = townGateY() | 0;
  if (gx >= 0 && gy >= 0) {
    plan.kernelGate = { x: gx, y: gy };
    plan.kernelGateTile = townKernelTile(gx, gy);
  }
  if (plan.kernelDoors > 0) {
    plan.kernelFirstDoor = { x: townDoorX(0), y: townDoorY(0) };
  }
}

/**
 * EVERY DOOR MUST BE REACHABLE FROM A GATE.
 *
 * A building you cannot walk to is worse than one that does not exist: the
 * player can SEE the inn and cannot get in, and there is nothing to do about
 * it but leave. So the plan is flood-filled from the entry and any door the
 * flood did not touch has a street carved to it.
 */
export function ensureReachable(plan) {
  const { tiles, w, h } = plan;
  const walk = () => {
    const seen = new Set();
    const start = `${plan.entry.x},${plan.entry.y}`;
    const stack = [[plan.entry.x, plan.entry.y]];
    seen.add(start);
    while (stack.length) {
      const [x, y] = stack.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const k = `${nx},${ny}`;
        if (seen.has(k)) continue;
        if (!WALKABLE.has(tiles[ny][nx])) continue;
        seen.add(k);
        stack.push([nx, ny]);
      }
    }
    return seen;
  };

  let guard = 0;
  for (;;) {
    const seen = walk();
    const orphan = plan.buildings.find((b) => !seen.has(`${b.door.x},${b.door.y}`));
    if (!orphan) {
      // V1186_UNPROMISED — side gates could drown: the gate tile is spared by carveWater,
      // its inward neighbour is not. Bridge or street from an orphan gate to the flood.
      const gate = (plan.gates || []).find((gt) => !seen.has(`${gt.x},${gt.y}`));
      if (!gate || guard++ > 40) return;
      let gx = gate.x, gy = gate.y;
      for (let step = 0; step < w + h; step++) {
        if (seen.has(`${gx},${gy}`)) break;
        if (tiles[gy][gx] === TILE.water) tiles[gy][gx] = TILE.bridge;
        else if (!WALKABLE.has(tiles[gy][gx])) tiles[gy][gx] = TILE.street;
        if (gx !== plan.entry.x) gx += Math.sign(plan.entry.x - gx);
        else if (gy !== plan.entry.y) gy += Math.sign(plan.entry.y - gy);
        else break;
      }
      continue;
    }
    if (guard++ > 40) return;
    // Carve straight out from the door until the flood is met.
    let { x, y } = orphan.door;
    const dy = orphan.door.y === orphan.y ? -1 : 1;
    for (let step = 0; step < h; step++) {
      y += dy;
      if (y <= 0 || y >= h - 1) break;
      if (WALKABLE.has(tiles[y][x]) && seen.has(`${x},${y}`)) break;
      if (tiles[y][x] === TILE.wall && isBuildingWall(plan, x, y, orphan)) break;
      tiles[y][x] = TILE.street;
    }
  }
}

function isBuildingWall(plan, x, y, except) {
  return plan.buildings.some((b) => b !== except
    && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
}

// ---------------------------------------------------------------------------
// READING A TOWN
// ---------------------------------------------------------------------------

export function tileAt(plan, x, y) {
  if (!plan || x < 0 || y < 0 || y >= plan.h || x >= plan.w) return TILE.outside;
  return plan.tiles[y][x];
}

/**
 * THE WARD GRID — how far into the city each tile is. v7.11.
 *
 * `cpp/district.cpp` has known since v6.67 that a city has WARDS: rings of
 * ground you may only stand in if your standing carries you there, some of
 * them sanctuary, some of them no place for a horse. The client has been
 * reading the ward table for a footer line and nothing else, because the
 * town had no ward LAYER — there was nowhere in the streets for a ward to be.
 *
 * This is that layer, and it is the obvious one: a ward is DEPTH. The gates
 * are the outside (ward 0) and the ward climbs with the walking distance
 * inward, so the heart of a capital is somewhere you have to be somebody to
 * reach. Measured as a real breadth-first walk over walkable ground from
 * every gate at once — not straight-line distance, because a town wraps
 * round its own water and a bridge is a long way even when it is close.
 *
 * PURE, and it does not consult the kernel: the caller passes how many wards
 * there are, because that number is the kernel's to own.
 */
export function wardGrid(plan, wardCount) {
  const W = plan.w | 0, H = plan.h | 0;
  const wards = Math.max(1, wardCount | 0);
  const dist = Array.from({ length: H }, () => new Array(W).fill(-1));
  const queue = [];
  for (const g of (plan.gates || [])) {
    if (g.x < 0 || g.y < 0 || g.x >= W || g.y >= H) continue;
    if (dist[g.y][g.x] !== -1) continue;
    dist[g.y][g.x] = 0;
    queue.push([g.x, g.y]);
  }
  // A town with no gate at all is measured from its own rim, so the layer
  // still means something rather than collapsing to a single ward.
  if (!queue.length) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if ((x && y && x < W - 1 && y < H - 1) || !WALKABLE.has(plan.tiles[y][x])) continue;
        dist[y][x] = 0; queue.push([x, y]);
      }
    }
  }
  let head = 0, far = 0;
  while (head < queue.length) {
    const [x, y] = queue[head++];
    const d = dist[y][x];
    if (d > far) far = d;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (dist[ny][nx] !== -1) continue;
      if (!WALKABLE.has(plan.tiles[ny][nx])) continue;
      dist[ny][nx] = d + 1;
      queue.push([nx, ny]);
    }
  }
  // Depth to ward. The deepest walkable tile is the innermost ward; a wall or
  // a stretch of water carries the ward of the ground it stands in, which is
  // what the walk enforcer wants when it asks "may I step here".
  const out = Array.from({ length: H }, () => new Array(W).fill(0));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = dist[y][x];
      if (d <= 0) { out[y][x] = 0; continue; }
      out[y][x] = far > 0
        ? Math.max(0, Math.min(wards - 1, Math.round((d / far) * (wards - 1))))
        : 0;
    }
  }
  // Unreached ground (inside a sealed building, across water with no bridge)
  // takes the ward of its nearest reached neighbour rather than reading as
  // the outside, which would put sanctuary at the gate.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (dist[y][x] !== -1) continue;
      let best = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (dist[ny][nx] > 0) best = Math.max(best, out[ny][nx]);
      }
      out[y][x] = best;
    }
  }
  return out;
}

export function walkable(plan, x, y) {
  return WALKABLE.has(tileAt(plan, x, y));
}

/** The building whose door is on this tile, or null. */
export function doorAt(plan, x, y) {
  if (!plan) return null;
  return plan.buildings.find((b) => b.door.x === x && b.door.y === y) || null;
}

/** The building this tile is inside, or null. */
export function insideOf(plan, x, y) {
  if (!plan) return null;
  return plan.buildings.find((b) => x > b.x && x < b.x + b.w - 1
                                 && y > b.y && y < b.y + b.h - 1) || null;
}

export function gateAt(plan, x, y) {
  if (!plan) return null;
  return plan.gates.find((g) => g.x === x && g.y === y) || null;
}

/** Somewhere sensible to put a townsperson: a street or plaza, not a doorway. */
export function openSpots(plan, count, seed) {
  const out = [];
  let tries = 0;
  while (out.length < count && tries++ < count * 40) {
    const x = 1 + mix(seed, tries, 3) % (plan.w - 2);
    const y = 1 + mix(seed, tries, 9) % (plan.h - 2);
    const t = tileAt(plan, x, y);
    if (t !== TILE.street && t !== TILE.plaza && t !== TILE.garden) continue;
    if (out.some((p) => p.x === x && p.y === y)) continue;
    out.push({ x, y });
  }
  return out;
}


// ---------------------------------------------------------------------------
// ARRIVING — the switch statement, kept, and turned into a PLACE
// ---------------------------------------------------------------------------

/**
 * WHERE YOU COME IN.
 *
 * The old town was a switch statement and no town at all. The instinct on
 * building the streets was to throw the switch away — and that would have been
 * wrong, because the menu was never the problem. The problem was that the menu
 * was the WHOLE town.
 *
 * So it stays, and it now answers a different question: not *what do you want
 * to do here* but *where do you want to come in*. Ride up to a town and you
 * choose between walking in at the gate like anybody else, or riding straight
 * to the market, or to the hall — and whichever you pick, you are then IN THE
 * TOWN, standing outside that door, free to walk anywhere else.
 *
 * That gets both things at once. A player who wants the place gets the place.
 * A player who wants to do the diplomacy and get out is one keypress from
 * standing at the palace door, and has lost nothing but the walk.
 *
 * Returns [{ id, label, at }] — `at` is the tile you would start on.
 */
export function approachesTo(plan) {
  const out = [{
    id: 'gate',
    label: 'Ride in at the gate.',
    note: 'The long way. You see the town.',
    at: { x: plan.entry.x, y: plan.entry.y },
  }];
  const seen = new Set();
  for (const b of plan.buildings) {
    if (b.locked || seen.has(b.service)) continue;
    seen.add(b.service);
    const at = standingOutside(plan, b);
    if (!at) continue;
    out.push({
      id: b.service,
      label: `Ride straight to ${b.name}.`,
      note: b.sign,
      at,
      building: b,
    });
  }
  return out;
}

/** A walkable tile just outside a building's door, or null. */
export function standingOutside(plan, b) {
  const d = b.door;
  const tries = [
    { x: d.x, y: d.y + 1 }, { x: d.x, y: d.y - 1 },
    { x: d.x + 1, y: d.y }, { x: d.x - 1, y: d.y },
  ];
  for (const t of tries) {
    const tile = tileAt(plan, t.x, t.y);
    if (tile === TILE.street || tile === TILE.plaza || tile === TILE.garden) return t;
  }
  return null;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  for (const size of Object.keys(SIZES)) {
    for (const seed of [1, 17, 512, 90210]) {
      const plan = generateTown(seed, { size, name: 'a town', holder: size === 'seat' ? 'x' : null });

      // IT IS THE SIZE IT SAYS.
      if (plan.w !== SIZES[size].w || plan.h !== SIZES[size].h) {
        problems.push(`${size}/${seed}: wrong dimensions`);
      }
      // THERE IS A WAY IN.
      if (!plan.gates.length) problems.push(`${size}/${seed}: a town with no gate`);
      if (!walkable(plan, plan.entry.x, plan.entry.y)) {
        problems.push(`${size}/${seed}: the rider arrives inside a wall`);
      }
      // THERE IS SOMETHING TO DO.
      if (!plan.buildings.length) problems.push(`${size}/${seed}: a town with no buildings`);

      // NO TWO BUILDINGS OVERLAP — a shop inside a shop is not a town.
      for (let i = 0; i < plan.buildings.length; i++) {
        for (let j = i + 1; j < plan.buildings.length; j++) {
          const a = plan.buildings[i], b = plan.buildings[j];
          if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) {
            problems.push(`${size}/${seed}: two buildings overlap`);
            i = plan.buildings.length;
            break;
          }
        }
      }

      // EVERY DOOR IS REACHABLE FROM THE GATE. The one that matters most: a
      // building you can see and cannot enter is worse than none at all.
      const seen = new Set();
      const stack = [[plan.entry.x, plan.entry.y]];
      seen.add(`${plan.entry.x},${plan.entry.y}`);
      while (stack.length) {
        const [x, y] = stack.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          const k = `${nx},${ny}`;
          if (seen.has(k) || !walkable(plan, nx, ny)) continue;
          seen.add(k);
          stack.push([nx, ny]);
        }
      }
      for (const b of plan.buildings) {
        if (!seen.has(`${b.door.x},${b.door.y}`)) {
          problems.push(`${size}/${seed}: ${b.name} cannot be walked to`);
          break;
        }
      }
      // And the way OUT is reachable too.
      if (!seen.has(`${plan.gates[0].x},${plan.gates[0].y}`)) {
        problems.push(`${size}/${seed}: the gate cannot be reached from inside`);
      }

      // EVERY BUILDING IS LEGIBLE FROM OUTSIDE — the cartridge rule.
      for (const b of plan.buildings) {
        if (!b.glyph || !b.color || !b.sign) {
          problems.push(`${size}/${seed}: ${b.service} has no sign to read`);
          break;
        }
        if (!SERVICE_BY_ID[b.service]) problems.push(`${size}/${seed}: unknown service ${b.service}`);
      }

      // v5.55 — THE KERNEL STAMPS THE SAME SEED. When the module is present
      // the south gate MUST agree, because the hash is the same arithmetic
      // (imul vs uint32 multiply) written twice. A disagreement is a drifted
      // twin, not a difference of opinion.
      if (plan.kernelGate && plan.gates[0]
          && (plan.kernelGate.x !== plan.gates[0].x
              || plan.kernelGate.y !== plan.gates[0].y)) {
        problems.push(`${size}/${seed}: kernel gate ${plan.kernelGate.x},${plan.kernelGate.y} `
          + `against JS ${plan.gates[0].x},${plan.gates[0].y}`);
      }

      // A DOOR OPENS SOMETHING THAT EXISTS.
      for (const b of plan.buildings) {
        const svc = SERVICE_BY_ID[b.service];
        if (!svc.opens) { problems.push(`${size}/${seed}: ${b.service} opens nothing`); break; }
      }

      // THE DOOR TILE IS A DOOR, and standing on it is how you get in.
      for (const b of plan.buildings) {
        if (tileAt(plan, b.door.x, b.door.y) !== TILE.door) {
          problems.push(`${size}/${seed}: ${b.name}'s door is not a door tile`);
          break;
        }
        if (!doorAt(plan, b.door.x, b.door.y)) {
          problems.push(`${size}/${seed}: doorAt cannot find ${b.name}'s door`);
          break;
        }
      }
    }
  }

  // v6.46 — THE WATER TOWNS. A town on water wears its water: the plan has
  // water tiles and a bridge or a pier across it, every door is still
  // reachable from the gate, and no building stands in the river.
  const assertWater = (plan, problems, tag) => {
    let waterN = 0, bridgeN = 0;
    for (let y = 0; y < plan.h; y++) {
      for (let x = 0; x < plan.w; x++) {
        if (plan.tiles[y][x] === TILE.water) waterN++;
        else if (plan.tiles[y][x] === TILE.bridge) bridgeN++;
      }
    }
    if (waterN < 5) problems.push(`${tag}: no water in a water town`);
    if (!bridgeN) problems.push(`${tag}: a water town with no bridge`);
    if (!walkable(plan, plan.entry.x, plan.entry.y)) {
      problems.push(`${tag}: the rider arrives in the water`);
    }
    if (plan.buildings.length < 3) problems.push(`${tag}: a water town with no buildings`);
    for (const b of plan.buildings) {
      for (let y = b.y; y < b.y + b.h; y++) {
        for (let x = b.x; x < b.x + b.w; x++) {
          if (plan.tiles[y][x] === TILE.water) {
            problems.push(`${tag}: ${b.name} stands in the water`);
            return;
          }
        }
      }
    }
    const seen = new Set();
    const stack = [[plan.entry.x, plan.entry.y]];
    seen.add(`${plan.entry.x},${plan.entry.y}`);
    while (stack.length) {
      const [x, y] = stack.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        const k = `${nx},${ny}`;
        if (seen.has(k) || !walkable(plan, nx, ny)) continue;
        seen.add(k);
        stack.push([nx, ny]);
      }
    }
    for (const b of plan.buildings) {
      if (!seen.has(`${b.door.x},${b.door.y}`)) {
        problems.push(`${tag}: ${b.name} cannot be walked to`);
        break;
      }
    }
    if (!seen.has(`${plan.gates[0].x},${plan.gates[0].y}`)) {
      problems.push(`${tag}: the gate cannot be reached from inside`);
    }
  };
  for (const size of Object.keys(SIZES)) {
    for (const seed of [1, 17, 512, 90210]) {
      assertWater(generateTown(seed, { size, water: 'river', name: 'a river town',
                                       holder: size === 'seat' ? 'x' : null }), problems, `${size}/${seed}/river`);
      assertWater(generateTown(seed, { size, water: 'coast', name: 'a coast town' }), problems, `${size}/${seed}/coast`);
      assertWater(generateTown(seed, { size, water: 'port', name: 'a port' }), problems, `${size}/${seed}/port`);
    }
  }

  // A SEAT HAS A HALL, AND IT IS OPEN WHEN SOMEBODY HOLDS IT.
  {
    const held = generateTown(5, { size: 'seat', holder: 'a lord' });
    const hall = held.buildings.find((b) => b.service === 'hall');
    if (!hall) problems.push('a seat has no hall to walk into');
    else if (hall.locked) problems.push('a held seat locked its own hall');
    const empty = generateTown(5, { size: 'seat', holder: null });
    const h2 = empty.buildings.find((b) => b.service === 'hall');
    if (h2 && !h2.locked) problems.push('an unheld hall stood open with nobody in it');
  }

  // SIZE FOLLOWS STATION.
  if (sizeFor({ isCapital: true }) !== 'capital') problems.push('a capital is not a capital');
  if (sizeFor({ holder: 'x' }) !== 'seat') problems.push('a held town is not a seat');

  // THE APPROACH MENU IS KEPT, AND IS NOW A PLACE.
  {
    for (const size of ['chapter', 'town', 'seat']) {
      const plan = generateTown(3, { size, holder: 'a lord' });
      const ways = approachesTo(plan);
      if (!ways.length) problems.push(`${size}: no way to approach the town at all`);
      if (ways[0].id !== 'gate') problems.push(`${size}: the gate is not the first way in`);
      for (const w of ways) {
        if (!w.at) { problems.push(`${size}: approach ${w.id} arrives nowhere`); continue; }
        if (!walkable(plan, w.at.x, w.at.y)) {
          problems.push(`${size}: approach ${w.id} puts the rider in a wall`);
        }
      }
      // A shortcut must actually be a shortcut: standing next to that door.
      const market = ways.find((w) => w.id === 'market');
      if (market && market.building) {
        const d = market.building.door;
        const near = Math.abs(market.at.x - d.x) + Math.abs(market.at.y - d.y);
        if (near !== 1) problems.push(`${size}: riding to the market did not arrive at its door`);
      }
      // And a locked hall is not offered as a destination.
      const empty = generateTown(3, { size, holder: null });
      if (approachesTo(empty).some((w) => w.id === 'hall')) {
        problems.push(`${size}: an empty hall was offered as a shortcut`);
      }
    }
  }

  // DETERMINISM.
  const a = generateTown(77, { size: 'town' });
  const b = generateTown(77, { size: 'town' });
  if (JSON.stringify(a.tiles) !== JSON.stringify(b.tiles)) {
    problems.push('the same seed built two different towns');
  }

  // v6.42 — EVERY FORM IS A REAL TOWN: buildings that do not overlap, doors
  // that can be walked to, a way in and a way out. The classic grid had one
  // plan to police; thirty-six forms need the same promises, or a form is a
  // picture of a town.
  for (const size of Object.keys(FORMS_BY_SIZE)) {
    for (const form of FORMS_BY_SIZE[size]) {
      for (const seed of [1, 17, 512, 90210]) {
        const plan = generateTown(seed, { size, form, holder: size === 'seat' ? 'x' : null });
        if (!plan.buildings.length) {
          problems.push(`${size}/${form}/${seed}: a town with no buildings`);
          continue;
        }
        if (!plan.gates.length) problems.push(`${size}/${form}/${seed}: a town with no gate`);
        if (!walkable(plan, plan.entry.x, plan.entry.y)) {
          problems.push(`${size}/${form}/${seed}: the rider arrives inside a wall`);
        }
        for (let i = 0; i < plan.buildings.length; i++) {
          for (let j = i + 1; j < plan.buildings.length; j++) {
            const x = plan.buildings[i], y = plan.buildings[j];
            if (x.x < y.x + y.w && x.x + x.w > y.x && x.y < y.y + y.h && x.y + x.h > y.y) {
              problems.push(`${size}/${form}/${seed}: two buildings overlap`);
              i = plan.buildings.length;
              break;
            }
          }
        }
        const seen = new Set();
        const stack = [[plan.entry.x, plan.entry.y]];
        seen.add(`${plan.entry.x},${plan.entry.y}`);
        while (stack.length) {
          const [x, y] = stack.pop();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            const k = `${nx},${ny}`;
            if (seen.has(k) || !walkable(plan, nx, ny)) continue;
            seen.add(k);
            stack.push([nx, ny]);
          }
        }
        for (const b of plan.buildings) {
          if (!seen.has(`${b.door.x},${b.door.y}`)) {
            problems.push(`${size}/${form}/${seed}: ${b.name} cannot be walked to`);
            break;
          }
        }
      }
    }
  }

  // A FORM IS A NAMED, DISTINCT THING — no two ids, and every id resolves.
  if (new Set(FORMS.map((f) => f.id)).size !== FORMS.length) {
    problems.push('two forms share an id');
  }
  for (const f of FORMS) {
    if (!f.name || !f.family) problems.push(`the ${f.id} form is not describable`);
  }
  for (const size of Object.keys(FORMS_BY_SIZE)) {
    for (const id of FORMS_BY_SIZE[size]) {
      if (!FORM_BY_ID[id]) problems.push(`${size} names a form that does not exist (${id})`);
    }
  }
  // v6.46 — every water pool names a real water form, and every water form
  // wears a family that actually reserves water.
  for (const size of Object.keys(WATER_FORMS_BY_SIZE)) {
    for (const id of WATER_FORMS_BY_SIZE[size]) {
      if (!FORM_BY_ID[id]) problems.push(`water ${size} names a form that does not exist (${id})`);
    }
  }
  for (const f of FORMS) {
    if (f.water && !['canal', 'span', 'quay', 'cove', 'port'].includes(f.family)) {
      problems.push(`the ${f.id} water form is not a water family`);
    }
  }

  // v6.42 — TOWNS GROW. The same site at the world's start is a chapter; the
  // same site after three eras of history is a seat; and nobody demotes — a
  // capital stays a capital and a held town stays at least a town.
  {
    const site = { x: 9, y: 3, seedRoll: 100 };
    const young = townStation(site, { era: 0, seasons: 0 });
    const old = townStation(site, { era: 4, seasons: 40 });
    if (young.size === 'seat') problems.push('a brand-new settlement is already a seat');
    if (!(old.size !== young.size)) problems.push('forty seasons changed nothing');
    const held = townStation({ x: 1, y: 1, liege: 'you', seedRoll: 5 }, { era: 0, seasons: 0 });
    if (held.size !== 'seat') problems.push('a held town is not a seat');
    const cap = townStation({ x: 1, y: 1, isCapital: true, seedRoll: 5 }, { era: 0, seasons: 0 });
    if (cap.size !== 'capital') problems.push('a capital is not a capital');
    if (!FORM_BY_ID[young.form]) problems.push(`townStation gave an unknown form ${young.form}`);
    // v6.46 — a town on water draws its form from the WATER pool.
    const wet = townStation({ x: 3, y: 9, water: 'river', seedRoll: 7 }, { era: 0, seasons: 0 });
    if (!FORM_BY_ID[wet.form]) problems.push(`a river town got an unknown form ${wet.form}`);
    if (!(WATER_FORMS_BY_SIZE[wet.size] || []).includes(wet.form)) {
      problems.push(`a river town got the dry form ${wet.form}`);
    }
    // A town's population derives and grows with its age.
    if (townPopulation(site, { seasons: 30 }) <= townPopulation(site, { seasons: 0 })) {
      problems.push('an old town has no more people than a new one');
    }
  }

  // The ordinance and district twins: proofs hold monotonic strictness and ward reachability.
  if (PG.ordCheckAll() < PG.ordCheckCount()) problems.push('ordinance twin check failed');
  if (PG.distCheckAll() < PG.distCheckCount()) problems.push('district twin check failed');
  if (PG.ordCharterCount() <= 0) problems.push('no charters in ordinance twin');
  if (PG.ordBanBits() <= 0) problems.push('no ban bits in ordinance twin');

  return problems;
}
