// ============================================================================
// THE GREAT FIELD — a battle in three dimensions, drawn in code page 437.
// v7.08.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// The cutaway (`cutaway.js`) shows a fight as two ranks of glyphs walking
// into each other. That is a diagram. When the scale shifts — a company
// against a company, a host against a host, a house against a house — the
// fight deserves the treatment the early Total War campaigns gave it: you
// stand ON the field, the ground rolls away from you, the two lines are drawn
// up in front of you with their banners over them, and you ride the camera
// around while the battle happens. That is what this module draws, except
// that every character of it is out of the IBM PC's code page 437 — the same
// DOS glyph set the rest of the game speaks.
//
// ── TWO MAGNITUDES OF THE SAME PICTURE ────────────────────────────────────
// The same renderer draws BOTH the great field and the skirmish, at different
// geometry (`GEOM`):
//
//   'field'  a company or better. A mark is a block of men; each wing carries
//            a standard; the ground runs sixty paces out.
//   'close'  the column — your riding party against a foe band. A mark is ONE
//            MAN, drawn with his own glyph over him instead of a banner, on a
//            tighter piece of ground with the camera down at head height.
//
// The close magnitude is the minified form of the great one, and deliberately
// so: the same ground, the same camera, the same controls, one step down.
//
// ── AND IT IS AUTOMATIC, THE WAY GALCIV II WAS AUTOMATIC ─────────────────
// The player does not command it. Galactic Civilizations II resolved its
// space battles by arithmetic and then SHOWED you the fight it had already
// decided; you could watch it, and that was the whole of your involvement.
// Same here, and for the same reason the cutaway exists at all:
//
//   **Nothing in this file decides anything.** It is pure presentation.
//   The fight is already resolved upstream; `cutaway.js` `step()` hands us
//   the official round — how far the lines have closed, who struck, who
//   charged, who loosed, who broke — and we stage it. No roll, no mutation
//   of the world, no verdict. The telling, in perspective.
//
// ── THE ONE RULE ABOUT WHICH WAY THEY MOVE ────────────────────────────────
// Two lines that DRIFT APART as the rounds pass read as two armies running
// away from each other, and that is a lie about almost every battle. In this
// module the lines CLOSE with `frame.closing`, and the only thing that ever
// opens the gap again is a side that has genuinely decided to go: a wing
// that WAVERS retrenches a step, and the line that BREAKS on the last round
// falls back properly. Distance means flight, and nothing else.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   isGreatField(scene)          is this a fight the field can stage?
//   fieldGrade(scene)            'field' | 'close' | null
//   makeField(scene, seed)       the scene laid out as ground, units, marks
//   defaultCam(scene)            behind your own line, looking across
//   camKey(cam, key, ctrl)       the Total War controls; true if consumed
//   camZoom(cam, dir)            the wheel
//   project(x, y, z, cam, W, H)  world -> { sx, sy, depth }
//   advanceRound(bf, frame)      one official round, staged
//   render(bf, cam, W, H)        a W x H grid of CP437 cells + inks
//
// `render` is a PURE function of the field, the camera and the size — which
// is what lets the harness drive it headless and assert on the cells.
// ============================================================================

import { SCALE } from './cutaway.js';
import * as NESTFIG from './nestfigures.js';   // V1192_NEST_FIGURES
import * as SLOPES from './slopes.js';   // V1217_SLOPES - charge, reach, masking, blast, the ridge held
import * as STAGE from './monsterstage.js';   // V1206_MONSTER_STAGE
import * as SKYRUNS from './skyruns.js';   // V1243_SKY_RUNS - the wings make runs, drop pointless targets, rally
import * as CASTERTACTICS from './castertactics.js';   // V1250_CASTER_TACTICS - tactician aiming & reticles for ordinary caster wings
import * as BFX from './beastfx.js';   // V1210_BEAST_FX - THE TOSS: an Edge Beast in contact flings the men it kills
import { noiseGround } from './battleground.js';
import { fluidCell } from './geodesy.js';   // V1175_GEODESY — the plane's fluid, pulsing
import { terrainPace } from './sites.js';   // V1168_LIE_OF_THE_LAND — what the ground itself is, besides its slope
import { inside as footInside } from './fortfoot.js';   // V1208_COURT_FLOOR - the fort's court is trodden ground
import '../polyasset/dxf.js';
import '../polyasset/scr.js';
import '../polyasset/sld.js';

// ---------------------------------------------------------------------------
// CODE PAGE 437, WHICH IS THE POINT.
//
// The whole conceit is that this is a DOS picture. A glyph that was never on
// an IBM PC breaks the spell, and the self-check below refuses to let one in
// — every character this module can emit is tested against this table.
// Index = byte value; the string is the canonical CP437 -> Unicode map.
// ---------------------------------------------------------------------------
const CP437 = ''
  + ' ☺☻♥♦♣♠•◘○◙♂♀♪♫☼'
  + '►◄↕‼¶§▬↨↑↓→←∟↔▲▼'
  + ' !"#$%&\'()*+,-./0123456789:;<=>?'
  + '@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_'
  + '`abcdefghijklmnopqrstuvwxyz{|}~⌂'
  + 'ÇüéâäàåçêëèïîìÄÅ'
  + 'ÉæÆôöòûùÿÖÜ¢£¥₧ƒ'
  + 'áíóúñÑªº¿⌐¬½¼¡«»'
  + '░▒▓│┤╡╢╖╕╣║╗╝╜╛┐'
  + '└┴┬├─┼╞╟╚╔╩╦╠═╬╧'
  + '╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀'
  + 'αßΓπΣσµτΦΘΩδ∞φε∩'
  + '≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';

const CP437_SET = new Set(CP437.split(''));

/** Is this one character something an IBM PC could actually have drawn? */
export function inCp437(ch) {
  return typeof ch === 'string' && ch.length === 1 && CP437_SET.has(ch);
}

/** The glyph, if the DOS box had it; otherwise the honest substitute. */
function cp(ch, fallback) {
  return inCp437(ch) ? ch : fallback;
}

// ---------------------------------------------------------------------------
// THE GLYPH LANGUAGE.
//
// Ground is SHADE (the ░▒▓ ramp) so it recedes; men are SOLID (█▄■) so they
// read as things standing on it. That separation is the only reason a
// character grid can carry depth at all.
// ---------------------------------------------------------------------------
const GROUND = {
  water: '~',      // ~   0x7E  the wet ground the lines will not cross
  wet: '≈',        // ≈   0xF7  its edge
  plain: '·',      // ·   0xFA  turf
  rough: '░',      // ░   0xB0
  rise: '▒',       // ▒   0xB1
  ridge: '▓',      // ▓   0xB2
  crag: '█',       // █   0xDB
  wood: '♣',       // ♣   0x05  a stand of trees
};

// v8.30 — THE PLANE DECIDES THE PICTURE. Douglas: "the Sun on the horizon
// should be different celestial situations depending what plane we're on …
// the biome should not always be green … the vector character of the contours
// and the semi-raster CP437-ness of the environment should be different for
// each plane." One table, keyed by the plane's arcana:
//   glyphs   the CP437 register the ground is drawn in (the Material Steppe's
//            turf is '·'; the Ember Wastes are cinder and slag; the Rime is
//            floe and rime; the Umbral ground is soot and void; the Aetheric
//            Nodes are lattice and glass)
//   ink      the ground's colour ramp (r,g,b weights) — green only where the
//            ground is green
//   contour  how the wire mesh is drawn: line width, dash, jitter, how many
//            rows between contour lines — soft and sparse on turf, hard and
//            jagged on slag, fine and crystalline on ice, sparse and broken in
//            the dark, dense and exact on the lattice
//   sky      the celestial body: 'sun' (the disc with scanlines), 'ember' (a
//            swollen red disc with a corona), 'halo' (a pale ring sun with a
//            second small moon), 'eclipse' (a black disc with a thin bright
//            ring), 'lattice' (a geometric star)
export const PLANE_LOOK = {
  verdure: { glyphs: GROUND, ink: [0.52, 0.62, 0.50], water: '#1d4a63', contour: { width: 1.0, dash: null, jitter: 0, every: 3 }, sky: 'sun' },
  ember:   { glyphs: Object.assign({}, GROUND, { plain: '.', rough: '∙', rise: '▒', ridge: '▓', wood: '¥', wet: '≈' }), ink: [0.72, 0.42, 0.30], water: '#5a1a0a', contour: { width: 1.4, dash: null, jitter: 1.6, every: 2 }, sky: 'ember' },
  rime:    { glyphs: Object.assign({}, GROUND, { plain: '·', rough: '∙', rise: '░', ridge: '▒', crag: '▲', wood: '↑', wet: '≡' }), ink: [0.56, 0.66, 0.80], water: '#2a4a6a', contour: { width: 0.8, dash: [3, 2], jitter: 0, every: 2 }, sky: 'halo' },
  umbra:   { glyphs: Object.assign({}, GROUND, { plain: ' ', rough: '·', rise: '░', ridge: '▒', crag: '▓', wood: '†', wet: '~' }), ink: [0.48, 0.42, 0.60], water: '#141028', contour: { width: 1.0, dash: [6, 5], jitter: 0.6, every: 4 }, sky: 'eclipse' },
  aether:  { glyphs: Object.assign({}, GROUND, { plain: '·', rough: '+', rise: '╪', ridge: '╫', crag: '╬', wood: '¤', wet: '=' }), ink: [0.70, 0.62, 0.36], water: '#3a3a1a', contour: { width: 1.0, dash: [1, 1], jitter: 0, every: 1 }, sky: 'lattice' },
};
export function planeLook(arcana) { return PLANE_LOOK[arcana] || PLANE_LOOK.verdure; }
/**
 * v9.98 — WP8: THE SKY THAT MOVES, as data. `t` is seconds (the game's own
 * frame clock). 'ember': the corona's eleven rays, each a reach in sun
 * radii, breathing on its own phase. 'halo': the second moon on a
 * ninety-second arc — `xw` its offset from the sun as a fraction of the
 * field's width, `lift` its height above the horizon in sun radii, `up`
 * whether any of it shows. Every other sky is still: null.
 */
export const MOON_PERIOD = 90;
export function skyMotion(sky, t) {
  const s = Number.isFinite(+t) ? +t : 0;
  if (sky === 'ember') {
    const reach = [];
    for (let i = 0; i < 11; i++) reach.push(1.25 + (i % 3) * 0.12 + 0.10 * Math.sin(s * 3.1 + i * 1.7));
    return { kind: 'corona', reach };
  }
  if (sky === 'halo') {
    const ph = (((s % MOON_PERIOD) + MOON_PERIOD) % MOON_PERIOD) / MOON_PERIOD;   // 0..1 through the arc
    const lift = 0.9 - 1.4 * ph;               // high at the start, under the skyline by the end
    return { kind: 'moon', xw: -0.28 + 0.12 * ph, lift, up: lift > -0.22, ph };
  }
  return null;
}

const MAN = {
  near: '█',       // █   0xDB  a file you could count
  mid: '▄',        // ▄   0xDC  men, at the distance you fight at
  far: '■',        // ■   0xFE  a block on the far wing
  haze: '·',       // ·   0xFA  the reserve, over the fold
};
const MARK = {
  routed: '≈',     // ≈   0xF7  a line that has broken and is running
  corpse: '░',     // ░   0xB0  what the line leaves behind it
  pole: '│',       // │   0xB3  a standard
  standard: '♦',   // ♦   0x04
  captain: '☺',    // ☺   0x01  the man under the banner
  shot: '*',       // *   0x2A
  trail: '·',      // ·   0xFA
  boulder: 'O',
  boulderSm: 'o',
  bullet: '•',
  dash: '-',
  slash: '/',
  bslash: '\\',
  spark: '☼',
  wave: '≈',
  beam: '─',
  helm: 'Ω',
  leg: '║',
  pot: 'ô',
  bomb: 'ò',
  cask: 'ö',
  crest: '▲',
  regalia: '☼',
  bannerCloth: '█',
  sconce: '☼',
  brazier: '°',
  stake: 'H',
  stockade: '#',
  trench: '═',
  ravelin: '▲',
  gate: '║',
  fork: 'Y',
  spear: '|',
  cap: 'o',
};

/** Every glyph this module can put on the screen. The self-check walks it. */
const PALETTE = [].concat(
  Object.values(GROUND), Object.values(MAN), Object.values(MARK));

/** One brass nail, or none. Leather nails each file. A hem nails the front man. */
export function levySpeck(gear, k, files) {
  if (!gear || !gear.bling) return false;
  if (gear.cloth === 'leather') return (k % Math.max(1, files | 0)) === 0;
  return k === 0;
}

/** What a peasant mark wears. Street is a fork. Leather is a bill and a nail. */
export function levyMark(gear, speck) {   // V1165_LEVY_BLING
  if (!gear) return null;
  return {
    body: gear.cloth === 'leather' ? '#8a6a4a' : '#6e5a44',
    head: MARK.cap,
    weapon: gear.weapon === 'pitchfork' ? MARK.fork : (gear.weapon === 'spear' ? MARK.spear : MARK.slash),
    buckle: speck && gear.bling ? MARK.bullet : null,
    buckleInk: '#e8c268',
  };
}

// ---------------------------------------------------------------------------
// THE TWO MAGNITUDES.
//
// Everything that differs between a house war and a roadside scrap is a
// number in this table, and nothing else in the file knows which is which.
// ---------------------------------------------------------------------------
const GEOM = {
  field: {
    lineZ: 15, contact: 2.8, extentX: 24, extentZ: 30, relief: 1.7,
    spreadMax: 6.5, spreadMin: 3.2, spreadSpan: 34,
    file: 0.9, rank: 0.8, manW: 0.9, manH: 1.4,
    eye: 7.6, back: 13, pitch: 0.42, step: 1.9,
    banner: true, attrition: true, marksPer: { man: 1, company: 90, host: 900, war: 4000 },
  },
  close: {
    lineZ: 7, contact: 1.6, extentX: 13, extentZ: 16, relief: 0.9,
    spreadMax: 2.1, spreadMin: 1.2, spreadSpan: 11,
    file: 0.6, rank: 0.6, manW: 0.55, manH: 1.15,
    eye: 3.9, back: 7, pitch: 0.38, step: 1.1,
    banner: false, attrition: false, marksPer: null,
  },
};

/**
 * WHICH PICTURE THIS FIGHT GETS.
 *
 * A ceremony is not a battle and never comes here. Everything else does: a
 * company, a host or a war at the great magnitude, a column at the close one.
 */
export function fieldGrade(scene) {
  if (!scene) return null;
  const kind = scene.kind;
  if (kind === 'field' || kind === 'host' || kind === 'war') {
    return (scene.scale === SCALE.company || scene.scale === SCALE.host
      || scene.scale === SCALE.war) ? 'field' : null;
  }
  if (kind === 'column') return 'close';
  return null;
}

export function isGreatField(scene) {
  return fieldGrade(scene) !== null;
}

function geomOf(scene) {
  return GEOM[fieldGrade(scene) || 'field'];
}

// ---------------------------------------------------------------------------
// THE GROUND ITSELF.
// ---------------------------------------------------------------------------

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263)
    + Math.imul(seed | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// The heightfield itself moved to `battleground.js` in v7.08, because it
// stopped being invented: the field now stands on the plane's own tiles or
// the Reach's own terrain. `hash2` stays because the PICTURE still needs a
// deterministic wobble of its own — where a man stands in his rank, where a
// body falls — and that is not terrain.

function groundGlyph(h, wood, wet, G = GROUND) {
  if (wet) return h < 0.13 ? G.water : G.wet;
  if (h < 0.17) return G.water;
  if (h < 0.21) return G.wet;
  if (wood) return G.wood;
  if (h < 0.42) return G.plain;
  if (h < 0.58) return G.rough;
  if (h < 0.72) return G.rise;
  if (h < 0.86) return G.ridge;
  return G.crag;
}

// V1168_ROCK_PAINT — rock laid by a site (sites.layGround) is drawn as broken crag: the plane's two steepest
// glyphs, picked by a hash of the paces under the cell so the face looks fractured rather than tiled.
function rockGlyph(X, Z, G = GROUND) {
  const k = (Math.imul(Math.floor(X * 1.4) | 0, 73856093) ^ Math.imul(Math.floor(Z * 1.4) | 0, 19349663)) >>> 0;
  return (k % 3) === 0 ? G.ridge : G.crag;
}

/** Stone a little brighter than the turf, but still well under the armies' inks; a mire in mud. V1168_ROCK_PAINT */
function siteInk(kind, h, depth) {
  const far = Math.max(0.35, Math.min(1, 1 - depth / 74));
  // V1169_SITE_READ — the mire lifted (at 0.40 it read as dark turf at the default camera); a drop in slate
  const lift = kind === 'rock' ? 0.36 + h * 0.40 : kind === 'drop' ? 0.30 + h * 0.30 : 0.56;
  const w = kind === 'rock' ? [0.74, 0.70, 0.64] : kind === 'drop' ? [0.52, 0.55, 0.62] : [0.66, 0.58, 0.32];
  const v = 255 * lift * far;
  return `rgb(${Math.round(v * w[0])},${Math.round(v * w[1])},${Math.round(v * w[2])})`;
}

/**
 * V1169_WHEEL — how fast a company in the press turns to its heaviest foe: `rate` radians a second for a hundred men,
 * slower as the root of its men (a block of 1,600 turns a quarter as fast), never under `min` nor over `max`.
 */
export const WHEEL = { rate: 1.2, min: 0.2, max: 2.5 };

/** V1169_SITE_READ — a drop beyond a wall's end: '▼' (0x1F) among its ground, one cell in three. */
const DROP_GLYPH = '▼';
function dropGlyph(X, Z, ht, timber, wet, G = GROUND) {
  const k = (Math.imul(Math.floor(X * 1.4) | 0, 83492791) ^ Math.imul(Math.floor(Z * 1.4) | 0, 2654435761 | 0)) >>> 0;
  return (k % 3) === 0 ? DROP_GLYPH : groundGlyph(ht, timber, wet, G);
}

/** V1175_GEODESY — a fluid's ink, dimmed with distance like the turf; a glowing fluid (magma, arcana) dims half as fast. */
function fluidInk(hex, depth, glow) {
  const far = Math.max(glow ? 0.6 : 0.35, Math.min(1, 1 - depth / (glow ? 140 : 74)));
  const n = parseInt(String(hex).slice(1), 16);
  if (!(n >= 0)) return hex;
  const r = Math.round(((n >> 16) & 255) * far), gg = Math.round(((n >> 8) & 255) * far), b = Math.round((n & 255) * far);
  return `rgb(${r},${gg},${b})`;
}

/** The ground's ink: cold and low so the two armies are the only bright things — in the plane's ramp. */
function groundInk(h, depth, look) {
  const L = look || PLANE_LOOK.verdure;
  if (h < 0.17) return L.water;
  const far = Math.max(0.35, Math.min(1, 1 - depth / 74));
  const lift = 0.30 + h * 0.42;
  const v = Math.round(255 * lift * far);
  const r = Math.round(v * L.ink[0]), g = Math.round(v * L.ink[1]), b = Math.round(v * L.ink[2]);
  return `rgb(${r},${g},${b})`;
}

// ---------------------------------------------------------------------------
// LAYING THE BATTLE OUT ON THE GROUND.
// ---------------------------------------------------------------------------

/** The most marks one unit ever draws. Beyond this the eye reads a smear. */
const MARKS_MAX = 18;
const MARKS_MIN = 3;

export function marksFor(men, scale, g) {
  // At the close magnitude a mark IS a man — one figure, one mark, and no
  // arithmetic between the two.
  if (!g.marksPer) return Math.max(1, Math.min(MARKS_MAX, (men | 0) || 1));
  const per = g.marksPer[scale] || g.marksPer.company;
  const n = Math.round(Math.max(1, men | 0) / per);
  return Math.max(MARKS_MIN, Math.min(MARKS_MAX, n || MARKS_MIN));
}

/**
 * Where mark `k` stands relative to its unit's anchor, ranks deep.
 *
 * v11.29 — THE RANKS TAKE THEIR FORMATION'S SHAPE (battle.js FORMATIONS:
 * 0 line, 1 column, 2 wedge, 3 square, 4 loose, 5 reserve). Before this every
 * order stood in the same block. markOffset only PLACES marks (the figures,
 * the corpses, where a volley leaves from); no rule reads it, so the shape is
 * the picture of the order and cannot change who wins.
 *   wedge   row r holds 2r+1 men (rows before it hold r*r), point to the foe
 *   column  half the frontage, so twice the depth
 *   loose   the block opened by half again, each man hashed off his mark
 *   square  the block closed up by a fifth
 *   line and reserve keep the block.
 */
export function markOffset(u, k) {
  // V1129B_ARCHETYPE_MARKER
  const form = u.fig && u.fig.form != null ? (u.fig.form | 0) : 0;
  if (form === 2) {
    const row = Math.floor(Math.sqrt(k));
    const slot = k - row * row;   // 0 .. 2*row, centred on the point
    return { ox: (slot - row) * u.g.file, oz: -u.dir * row * u.g.rank };
  }
  const files = form === 1 ? Math.max(1, Math.ceil(u.files / 2)) : u.files;
  const col = k % files, row = Math.floor(k / files);
  const open = form === 4 ? 1.5 : form === 3 ? 0.8 : 1;
  let ox = (col - (files - 1) / 2) * u.g.file * open;
  let oz = -u.dir * row * u.g.rank * open;
  if (form === 4) {
    ox += (hash2(k, u.i | 0, 4129) - 0.5) * u.g.file * 0.8;
    oz += (hash2(u.i | 0, k, 4129) - 0.5) * u.g.rank * 0.8;
  }
  if (u._openK > 0) {   // V1232_SCATTER_DRAWN - a crowd the shadow split open: its marks spread, its ranks broken
    const s = 1 + 0.6 * u._openK;
    ox = ox * s + (hash2(k, u.i | 0, 7177) - 0.5) * u.g.file * 1.2 * u._openK;
    oz = oz * s + (hash2(u.i | 0, k, 7177) - 0.5) * u.g.rank * 1.2 * u._openK;
  }
  return { ox, oz };
}

function buildSide(figs, side, scale, seed, g) {
  const list = figs || [];
  const n = Math.max(1, list.length);
  const spread = Math.min(g.spreadMax, Math.max(g.spreadMin, g.spreadSpan / n));
  const dir = side === 'left' ? 1 : -1;
  return list.map((fig, i) => {
    const men0 = Math.max(1, (fig.men | 0) || (g.marksPer ? 120 : 1));
    const marks0 = marksFor(men0, scale, g);
    const headsN = Math.max(0, fig.heads | 0);   // V1206_MONSTER_STAGE — a squad stands in a short line
    const files = headsN > 1 ? Math.max(1, Math.min(headsN, 8)) : Math.max(1, Math.ceil(Math.sqrt(marks0 * 1.7)));
    // v11.20 — War Regalia & Standards
    const isCommander = !!(fig.commander || fig.isCommander || (fig.regalia && fig.regalia.isCommander) || i === 0);
      const isFlank = !isCommander && !!(fig.flank || fig.isFlank || (fig.regalia && fig.regalia.isFlank) || i === n - 1);
      const regCrest = isCommander ? '☼' : (isFlank ? '▲' : '♦');
      const regAura = isCommander ? 0.10 : (isFlank ? 0.05 : 0);
      const regalia = fig.regalia || {
        banner: true,
        crest: regCrest,
        livery: fig.livery || {
          primary: fig.color || (side === 'left' ? '#ff8a3c' : '#8a9fc0'),
          secondary: fig.color || (side === 'left' ? '#ff8a3c' : '#8a9fc0'),
          pattern: 'plain', charge: null,
        },
        aura: regAura,
        isCommander,
        isFlank,
      };
      const bannerResolve = (fig.regalia && fig.regalia.aura != null) ? fig.regalia.aura : regAura;
      return {
        side, i, fig, dir, g,
        ax: (i - (n - 1) / 2) * spread * (fig.reserve ? 0.4 : 1)
          + (hash2(i, side === 'left' ? 1 : 2, seed) - 0.5) * g.file,
        az: -dir * g.lineZ - (fig.reserve ? dir * g.lineZ * 0.33 : 0),
        reserve: !!fig.reserve,
        men0, men: men0, wear: 0,
        marks0, marks: marks0,
        files,
        color: fig.color || (side === 'left' ? '#ff8a3c' : '#8a9fc0'),
        livery: fig.livery || {
          primary: fig.color || (side === 'left' ? '#ff8a3c' : '#8a9fc0'),
          secondary: fig.color || (side === 'left' ? '#ff8a3c' : '#8a9fc0'),
          pattern: 'plain', charge: null,
        },
        isCommander,
        isFlank,
        regalia,
        bannerResolve,
        glyph: cp(fig.glyph, MARK.standard),
        mount: fig.mount || fig.mountId || null,
        species: fig.species || null,   // V1192_NEST_FIGURES
        heads: Math.max(0, fig.heads | 0),   // V1206_MONSTER_STAGE
        broken: false, retrench: 0, down: false,
      // v10.78 — MTW1 tactical unit state
      selected: false,
      order: 'hold',
      targetX: null,
      targetZ: null,
      targetUnit: null,
      pace: 'walk',
      heading: side === 'left' ? 0 : Math.PI,
      inCombat: false,
      combatTarget: null,
      clashTimer: 0,
      kills: 0,
      orderMarker: null,
    };
  });
}

/**
 * THE FIELD, LAID OUT. Two lines facing each other across open ground, each
 * unit a block of marks. Nothing has happened yet.
 */
export function makeField(scene, seed, ground) {
  const s = (seed | 0) || 1;
  // V1175_GEODESY — DRASTIC: a geodesy ground brings its recipe's steepness, multiplied into the field's own relief
  const g0 = geomOf(scene);
  const g = ground && ground.reliefScale > 0 ? Object.assign({}, g0, { relief: g0.relief * ground.reliefScale }) : g0;
  if (scene) scene.geom = g;   // V1188_CONSUMMATE — the painters read bf.scene.geom; nothing ever wrote it (writeNever triage)
  const scale = (scene && scene.scale) || SCALE.company;
  const left = buildSide(scene && scene.left, 'left', scale, s, g);
  const right = buildSide(scene && scene.right, 'right', scale, s, g);
  if (MELEE.deploy === 'men') {   // V1156_DEPLOY_MEN — each company as wide as its men; the larger host spans the field
    const front = (side) => side.filter((u) => !u.reserve);
    const menOf = (side) => front(side).reduce((n, u) => n + (u.men0 | 0), 0);
    // V1156_DEPLOY_SPAN — the span is the wider of the two lines the old deploy drew (n x its spacing), never the whole field
    const oldLine = (side) => { const n = Math.max(1, front(side).length); return n * Math.min(g.spreadMax || 6.5, Math.max(g.spreadMin || 1, (g.spreadSpan || 34) / n)); };
    const pace = Math.max(oldLine(left), oldLine(right)) / Math.max(1, menOf(left), menOf(right));
    for (const side of [left, right]) {
      const line = front(side);
      const widths = line.map((u) => Math.max(g.spreadMin || 1, (u.men0 | 0) * pace * STAGE.footprintOf(u)));   // V1213_FOOTPRINT - a big-bodied warband: fewer, wider bodies, deeper
      let x = -widths.reduce((a, b) => a + b, 0) / 2;
      line.forEach((u, k) => { u.ax = x + widths[k] / 2 + (hash2(u.i, side === left ? 1 : 2, s) - 0.5) * g.file; u.frontW = widths[k]; x += widths[k]; });
      // V1156_DEPLOY_RESERVE — the reserve stands behind the centre of its own line
      const res = side.filter((u) => u.reserve);
      res.forEach((u, j) => { u.ax = (j - (res.length - 1) / 2) * (g.spreadMin || 1) * 0.6 + (hash2(u.i, side === left ? 3 : 4, s) - 0.5) * g.file * 0.5; });
    }
  }
  return {
    scene, seed: s, scale, g, grade: fieldGrade(scene) || 'field',
    // v7.08 — THE GROUND IS A REAL PLACE. `battleground.js` hands over the
    // plane's own tiles or the Reach's own terrain, sampled around the
    // coordinates the fight was decided at. Invented turf is the fallback
    // and nothing else.
    ground: ground || noiseGround(s),
    units: left.concat(right),
    left, right,
    corpses: [],
    flights: [],
    round: 0,
    closing: 0,
    broken: null,
    tick: 0,
    // v10.78 — MTW1 tactical field state
    // v10.78 — MTW1 rally, withdraw & mid-battle autoresolve
    tacticalTime: 0,
    paused: false,
    autoAdvance: true,
    sparks: [],
    rallyWaves: [],
    resolved: null,
    outcome: null,
  };
}

// ---------------------------------------------------------------------------
/** V1249_FIELD_REINFORCE — Spawn live Total War reinforcement companies onto an active field (portal or edge entry). */
export function spawnReinforcementUnits(bf, wave, spot) {
  if (!bf || !wave || !spot) return [];
  const side = wave.side === 'right' ? 'right' : 'left';
  const arr = side === 'left' ? (bf.left || (bf.left = [])) : (bf.right || (bf.right = []));
  const g = bf.g || GEOM.field;
  const scale = bf.scale || SCALE.company;
  const totalMen = Math.max(40, (wave.men | 0) || 120);
  const chunks = totalMen >= 380 ? 2 : 1;
  const per = Math.max(30, Math.round(totalMen / chunks));
  const heading = spot.heading != null ? spot.heading : (side === 'left' ? 0 : Math.PI);
  const baseIdx = arr.length;
  const figs = [];
  for (let c = 0; c < chunks; c++) {
    figs.push({
      name: chunks > 1 ? `${wave.name} ${c === 0 ? 'I' : 'II'}` : wave.name,
      men: per,
      kind: wave.kind || 'horse',
      mounted: wave.kind === 'horse' || /cav|horse|vanguard|replevin/i.test(String(wave.kind || wave.name || '')),
      commander: c === 0,
      isCommander: c === 0,
      color: wave.color || (side === 'left' ? '#ffd76a' : '#c39bff'),
      arms: wave.arms || null,
      glyph: wave.kind === 'horse' ? 'N' : 'I',
      reinforced: true,
      reinforceId: wave.id,
      caravanId: wave.caravanId || null,
      lordId: wave.lordId || null,
    });
  }
  const built = buildSide(figs, side, scale, ((bf.seed | 0) ^ (baseIdx * 97 + 1249)) >>> 0, g);
  const added = [];
  const foes = side === 'left' ? (bf.right || []) : (bf.left || []);
  const liveFoe = foes.find((u) => u && u.men > 0 && !u.broken && !u.withdrawn) || null;
  for (let k = 0; k < built.length; k++) {
    const u = built[k];
    u.i = baseIdx + k;
    const off = (k - (built.length - 1) / 2) * 3.8;
    const perpX = Math.cos(heading) * off;
    const perpZ = -Math.sin(heading) * off;
    u.ax = spot.x + perpX;
    u.az = spot.z + perpZ;
    u.vx = u.ax;
    u.vz = u.az;
    u.heading = heading;
    u.frontW = Math.max(g.spreadMin || 3.2, Math.min(g.spreadMax || 6.5, (u.men0 / 120) * 3.6));
    u.morale = 1.05;
    u.reinforced = true;
    u.reinforceMode = wave.mode;
    u.caravanId = wave.caravanId || null;
    u.lordId = wave.lordId || null;
    // Immediately march inward toward enemy center / nearest enemy!
    u.order = 'move';
    u.pace = wave.mode === 'portal' ? 'charge' : 'run';
    u.targetX = liveFoe ? (liveFoe.vx != null ? liveFoe.vx : liveFoe.ax) : 0;
    u.targetZ = liveFoe ? (liveFoe.vz != null ? liveFoe.vz : liveFoe.az) : (side === 'left' ? 4 : -4);
    arr.push(u);
    if (Array.isArray(bf.units)) bf.units.push(u);
    added.push(u);
  }
  return added;
}

// THE CAMERA — the Total War controls, as near as a keyboard gets them.
// ---------------------------------------------------------------------------

export function defaultCam(scene) {
  const g = geomOf(scene);
  return {
    x: 0,
    z: -g.lineZ - g.back,
    heading: 0,          // 0 looks up the field, toward the enemy line
    pitch: g.pitch,      // tilted down, the way the campaign opens
    zoom: 1,
    h: g.eye,            // the eye, above the turf
    ext: { x: g.extentX + 14, z: g.extentZ + 14 },
    rest: { x: 0, z: -g.lineZ - g.back, pitch: g.pitch },
  };
}

function clampCam(cam) {
  const ex = (cam.ext && cam.ext.x) || 38;
  const ez = (cam.ext && cam.ext.z) || 44;
  cam.pitch = Math.max(0.15, Math.min(1.35, cam.pitch));
  cam.zoom = Math.max(0.45, Math.min(3.2, cam.zoom));
  cam.x = Math.max(-ex, Math.min(ex, cam.x));
  cam.z = Math.max(-ez, Math.min(ez, cam.z));
  while (cam.heading > Math.PI) cam.heading -= Math.PI * 2;
  while (cam.heading < -Math.PI) cam.heading += Math.PI * 2;
  return cam;
}

/** The wheel closes on the field and draws back off it. */
export function camZoom(cam, dir) {
  cam.zoom *= dir > 0 ? 1.16 : 1 / 1.16;
  return clampCam(cam);
}

/**
 * RIDE THE CAMERA. Arrows move it over the ground relative to where it is
 * looking; Ctrl+arrows (and Q/E) wheel the view; PgUp/PgDn (and R/F) tilt;
 * +/- close and draw back; HOME re-forms the opening view. Returns true when
 * the key was OURS — which is how the combat view knows not to advance the
 * battle for a camera move. You are watching, not commanding: no camera key
 * ever spends a round.
 */
export function camKey(cam, key, ctrl) {
  if (!cam || !key) return false;
  const step = 1.9 / Math.max(0.5, cam.zoom);
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const ride = (fwd, side) => {
    cam.x += sh * fwd + ch * side;
    cam.z += ch * fwd - sh * side;
  };
  switch (key) {
    case 'ArrowUp': ride(step, 0); break;
    case 'ArrowDown': ride(-step, 0); break;
    case 'ArrowLeft':
      if (ctrl) cam.heading -= 0.14; else ride(0, -step);
      break;
    case 'ArrowRight':
      if (ctrl) cam.heading += 0.14; else ride(0, step);
      break;
    case 'q': case 'Q': cam.heading -= 0.14; break;
    case 'e': case 'E': cam.heading += 0.14; break;
    case 'PageUp': case 'r': case 'R': cam.pitch -= 0.07; break;
    case 'PageDown': case 'f': case 'F': cam.pitch += 0.07; break;
    case '+': case '=': camZoom(cam, 1); break;
    case '-': case '_': camZoom(cam, -1); break;
    case 'Home': {
      const d = cam.rest || {};
      cam.x = d.x != null ? d.x : 0;
      cam.z = d.z != null ? d.z : cam.z;
      cam.heading = 0;
      cam.pitch = d.pitch != null ? d.pitch : 0.42;
      cam.zoom = 1;
      break;
    }
    default: return false;
  }
  clampCam(cam);
  return true;
}

/**
 * v7.85 — THE MOUSE, THE TOTAL WAR WAY. The keyboard had every control the
 * campaigns have; the mouse had only the wheel. Now:
 *
 *   right- or middle-drag   WHEELS the view (heading) and TILTS it (pitch)
 *   left-drag               DRAGS the ground under the camera (pan)
 *   the screen's edges      SCROLL the camera while the pointer rests there
 *
 * All three are camera moves: no round is spent, and the raster key follows
 * the camera so the field repaints. dx/dy are in CSS pixels.
 */
export function camDrag(cam, dx, dy, mode) {
  if (!cam) return cam;
  if (mode === 'rotate') {
    cam.heading += dx * 0.0065;
    cam.pitch += dy * 0.0045;
  } else {
    const step = (1 / 36) / Math.max(0.5, cam.zoom);
    const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
    const fwd = dy * step, side = -dx * step;   // dragging the ground pulls it toward you
    cam.x += sh * fwd + ch * side;
    cam.z += ch * fwd - sh * side;
  }
  return clampCam(cam);
}

/**
 * Edge scrolling. (ex, ey) are how far INTO the edge zone the pointer is, in
 * -1..1 per axis (0 when it is not at an edge); dt in seconds.
 */
export function camEdge(cam, ex, ey, dt) {
  if (!cam || (!ex && !ey)) return cam;
  const speed = 14 * (dt || 0.016) / Math.max(0.5, cam.zoom);
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const fwd = -ey * speed, side = ex * speed;
  cam.x += sh * fwd + ch * side;
  cam.z += ch * fwd - sh * side;
  return clampCam(cam);
}

/**
 * A character cell is taller than it is wide. Every projection in this file
 * pays for that or the field comes out stretched into a letterbox — the
 * vertical focal length is the honest one and the horizontal is derived.
 */
const CELL_ASPECT = 0.55;
/** Where the horizon sits when the camera is level, as a fraction of H. */
const EYE_ROW = 0.56;

/**
 * The focal length, in CELLS, taken from the HEIGHT of the frame. Taking it
 * from the width — which the first cut of this did — puts the horizon off
 * the top of a wide screen and the player never sees the sky at all.
 */
function focalOf(cam, W, H) {
  const fy = H * 0.78 * Math.max(0.35, cam.zoom || 1);
  return { fx: fy / CELL_ASPECT, fy };
}

export function project(x, y, z, cam, W, H) {
  const dx = x - cam.x, dz = z - cam.z, dy = y - cam.h;
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const rx = dx * ch - dz * sh;
  const rz = dx * sh + dz * ch;
  const cpi = Math.cos(cam.pitch), spi = Math.sin(cam.pitch);
  const depth = rz * cpi - dy * spi;
  if (depth <= 0.35) return null;
  const up = dy * cpi + rz * spi;
  const f = focalOf(cam, W, H);
  const sx = Math.round(W / 2 + f.fx * rx / depth);
  const sy = Math.round(H * EYE_ROW - f.fy * up / depth);
  return { sx, sy, depth };
}

/**
 * V1246_PROJECTION_ALIGN - exact continuous vertical screen lift in pixels for world altitude `alt` above `(x, yGround, z)`.
 * Eliminates the 1.60x glyph-vs-canvas height divergence measured on 12.29-12.45 (caused by integer cell rounding in project()
 * collapsing a 1.4-unit man from 24.6 px to 16 px at z=0 while project() lifted alt=3.0 to 48 px).
 */
export function projectLiftPx(x, yGround, z, alt, cam, W, H, cellH) {
  if (!(alt > 0) || !cam || !(cellH > 0)) return 0;
  const dx = x - cam.x, dz = z - cam.z;
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const rz = dx * sh + dz * ch;
  const cpi = Math.cos(cam.pitch), spi = Math.sin(cam.pitch);
  const dy0 = yGround - cam.h, dy1 = (yGround + alt) - cam.h;
  const d0 = rz * cpi - dy0 * spi, d1 = rz * cpi - dy1 * spi;
  if (d0 <= 0.35 || d1 <= 0.35) return 0;
  const u0 = dy0 * cpi + rz * spi, u1 = dy1 * cpi + rz * spi;
  const f = focalOf(cam, W, H);
  const sy0 = H * EYE_ROW - f.fy * u0 / d0;
  const sy1 = H * EYE_ROW - f.fy * u1 / d1;
  return Math.max(0, (sy0 - sy1) * cellH);
}

/**
 * v10.78 — UNPROJECT SCREEN PIXELS/CELLS TO 3D GROUND COORDINATES.
 *
 * Inverts `project(x, y, z, cam, W, H)` analytically to map mouse clicks
 * directly onto ground coordinates (wx, wz) at target elevation `targetY`.
 * Enables authentic Total War tactical command: Left-click select, Right-click
 * ground move, and Right-click enemy attack.
 */
export function unproject(sx, sy, cam, W, H, targetY = 0) {
  if (!cam || !W || !H) return null;
  const CELL_ASPECT = 0.55;
  const EYE_ROW = 0.56;
  const f = focalOf(cam, W, H);
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const cpi = Math.cos(cam.pitch), spi = Math.sin(cam.pitch);

  const sxRel = (sx - W / 2) / f.fx;
  const syRel = -(sy - H * EYE_ROW) / f.fy;
  const denom = syRel * cpi - spi;
  if (Math.abs(denom) < 0.0001) return null;
  const depth = (targetY - cam.h) / denom;
  if (depth <= 0.35) return null;

  const up = syRel * depth;
  const rx = sxRel * depth;
  const rz = depth * cpi + up * spi;
  const dx = rx * ch + rz * sh;
  const dz = -rx * sh + rz * ch;
  return { wx: cam.x + dx, wz: cam.z + dz, depth };
}

// ---------------------------------------------------------------------------
// ONE ROUND, STAGED.
// ---------------------------------------------------------------------------

/** Who took the worse of this round, from the official frame. Presentation. */
function lossShare(frame) {
  const acts = frame.acts || [];
  const shots = frame.shots || [];
  const weight = { left: 0, right: 0 };
  for (const a of acts) {
    const w = a.kind === 'charge' || a.kind === 'break' ? 2.2
      : a.kind === 'breakthrough' || a.kind === 'vault' ? 1.7
        : a.kind === 'stoop' || a.kind === 'commit' ? 1.4
          : a.kind === 'waver' ? -1.2 : 0.8;
    if (a.side === 'left' || a.side === 'right') weight[a.side] += w;
  }
  for (const s of shots) {
    if (s.side === 'left' || s.side === 'right') weight[s.side] += 0.6;
  }
  // The striking side of the beat lands the heavier blow, exactly as the
  // flat cutaway's caption says it does.
  weight[frame.strike ? 'left' : 'right'] += 1.1;
  return weight;
}

/**
 * ADVANCE ONE OFFICIAL ROUND. `frame` is `cutaway.step(scene, beat)` — the
 * round the game already decided. The lines CLOSE by `frame.closing`, the
 * acting wings lunge, the ranged wings loose, men come off the marks, and
 * anyone who has decided to go opens the gap behind them.
 */
export function advanceRound(bf, frame) {
  if (!bf || !frame) return bf;
  const g = bf.g;
  bf.round = (frame.beat | 0) + 1;
  bf.closing = Math.max(0, Math.min(1, frame.closing || 0));
  const acts = frame.acts || [];
  const acting = (side, i, kind) => acts.some((a) => a.side === side && a.i === i
    && (!kind || a.kind === kind));

  // 0. WHERE THE GENERAL ACTUALLY SENT THEM. v7.08.
  //
  // When the round comes from `generalship.js` the positions are not a lerp
  // toward a contact line — they are where two people put their wings. A
  // flank march goes WIDE, a refused flank angles back, a relief column
  // arrives out of a gate on somebody's flank, and all of that is lost the
  // moment the picture insists on drawing two lines walking straight at each
  // other. So the plan's positions win outright, and everything below only
  // runs for a scene nobody generalled.
  if (frame.pos && frame.pos.length) {
    stageFromPlan(bf, frame);
    return bf;
  }

  // 1. THE LINES CLOSE. The gap the flat cutaway shrinks with `closing` is
  //    the same gap here, only it is ground rather than pixels — and it only
  //    ever shrinks. Opening it again is a decision, made below.
  for (const u of bf.units) {
    const held = u.reserve && !acting(u.side, u.i, 'commit') ? g.lineZ * 0.33 : 0;
    const target = -u.dir * (g.lineZ - bf.closing * (g.lineZ - g.contact));
    const lunge = (acting(u.side, u.i, 'charge') || acting(u.side, u.i, 'vault')
      || acting(u.side, u.i, 'breakthrough')) ? g.step : 0;
    // THE RETRENCHMENT. A wing that wavers gives ground on purpose and stands
    // visibly behind its own line — the one honest reason for a gap to grow.
    if (acting(u.side, u.i, 'waver')) {
      u.retrench = Math.min(g.lineZ * 0.4, u.retrench + g.step);
    } else u.retrench = Math.max(0, u.retrench - g.step * 0.4);
    u.az = target - u.dir * held + u.dir * lunge - u.dir * u.retrench;
  }

  // 2. THE VOLLEY CROSSES. One flight per shot, alive for this round.
  bf.flights = [];
  for (const s of (frame.shots || [])) {
    const from = (s.side === 'left' ? bf.left : bf.right)[s.i];
    const foes = s.side === 'left' ? bf.right : bf.left;
    const to = foes[0] || foes[foes.length - 1];
    if (!from || !to) continue;
    const kind = s.kind || 'arrow';
    const isFire = !!(s.fire || kind === 'fire_arrow' || /fire|flame|ember/i.test(s.name || ''));
    const isWild = !!(s.wildfire || kind === 'wildfire');
    const isNaphtha = isWild || !!(s.naphtha || /quick_naphtha|siphon_fuel|vitriol_grenado|sun_naphtha|void_naphtha/i.test(kind) || /naphtha|siphon|grenado/i.test(s.name || ''));
    const nGlyph = (kind === 'vitriol_grenado' ? MARK.bomb : (kind === 'void_naphtha' ? MARK.cask : MARK.pot));
    const flGlyph = isNaphtha ? cp(s.glyph, nGlyph) : cp(s.glyph, isFire ? MARK.shot : MARK.shot);
    bf.flights.push({
      x0: from.ax, z0: from.az, x1: to.ax, z1: to.az,
      glyph: flGlyph,
      ink: isWild ? '#7CFF6B' : (isNaphtha ? (s.color || '#ff5522') : (isFire ? '#ff5522' : (s.color || '#c9a86a'))),
      kind: isWild ? 'wildfire' : (isNaphtha ? kind : (isFire ? 'fire_arrow' : kind)),
      style: s.style || ((kind === 'bolt' || kind === 'dart' || s.device || (isNaphtha && kind === 'siphon_fuel')) ? 'beam' : 'arc'),
      fire: isFire || isNaphtha,
      naphtha: isNaphtha,
      wildfire: isWild,
      variant: s.variant || (isNaphtha ? (kind.includes('siphon') ? 'siphon' : kind.includes('vitriol') ? 'vitriol' : kind.includes('sun') ? 'sun' : kind.includes('void') ? 'void' : 'quick') : null),
      device: s.device || null,
      name: s.name || '',
      side: s.side || 'left',
    });
  }

  // 3. MEN COME OFF THE MARKS — but ONLY where a mark is many men. At the
  //    close magnitude a mark is a named man in the player's own column, and
  //    inventing his death because the round looked rough would be a lie.
  //    There, only an explicit BREAK puts anyone on the ground.
  if (g.attrition) {
    const weight = lossShare(frame);
    const bite = 0.30 + 0.70 * bf.closing;
    const line = (u) => -u.dir * (g.lineZ - bf.closing * (g.lineZ - g.contact));
    for (const u of bf.units) {
      const against = u.side === 'left' ? weight.right : weight.left;
      let frac = (0.055 + Math.max(0, against) * 0.021) * bite;
      if (acting(u.side, u.i, 'hold') || acting(u.side, u.i, 'brace')) frac *= 0.6;
      if (acting(u.side, u.i, 'waver')) frac *= 1.5;
      if (u.reserve && u.az !== line(u)) frac *= 0.4;
      u.wear += u.men0 * frac;
      const n = Math.floor(u.wear);
      u.wear -= n;
      killMarks(bf, u, n);
    }
  } else {
    for (const a of acts) {
      if (a.kind !== 'break') continue;
      const foes = a.side === 'left' ? bf.right : bf.left;
      const target = foes[a.against != null ? a.against : 0] || foes[0];
      if (!target || target.down) continue;
      target.down = true;
      killMarks(bf, target, target.men);
    }
  }

  // 4. AND ON THE LAST ROUND, ONE LINE BREAKS. The side carrying the fewer
  //    men left is the side that runs — which is what the flat cutaway's
  //    closing caption has always said in words.
  if (frame.done) {
    const menOf = (arr) => arr.reduce((n, u) => n + u.men, 0);
    const l = menOf(bf.left), r = menOf(bf.right);
    bf.broken = l === r ? null : (l < r ? 'left' : 'right');
    if (bf.broken) {
      for (const u of (bf.broken === 'left' ? bf.left : bf.right)) {
        u.broken = true;
        u.az -= u.dir * g.lineZ * 0.3;     // running, away from the contact
      }
    }
  }
  return bf;
}

/**
 * v7.08 — THE PICTURE FOLLOWS THE BATTLE.
 *
 * One planned round, staged verbatim: every wing where its general put it,
 * every man it has left, and every body it has left behind. Wings that were
 * not on the field when the scene was built — relief, arriving mid-battle —
 * are stood up here the moment the plan first mentions them, which is the
 * whole point of relief: the line you are looking at is not the line you
 * started looking at.
 */
function stageFromPlan(bf, frame) {
  const g = bf.g;
  // The plan thinks in its own line-depth; the picture may be at a different
  // magnitude. One ratio carries the whole geometry across.
  const scale = g.lineZ / GEN_LINE_Z;
  const flights = [];
  for (const p of frame.pos) {
    const army = p.side === 'left' ? bf.left : bf.right;
    let u = army[p.i];
    if (!u) {
      // A contingent that was not here a round ago. Build it out of the plan.
      const fig = {
        glyph: WING_GLYPH_FALLBACK, color: p.side === 'left' ? '#ffd76a' : '#cfe0f2',
        men: p.men0, reserve: false,
      };
      const scene = bf.scene || {};
      const src = ((p.side === 'left' ? scene.left : scene.right) || [])[p.i];
      u = buildSide([src || fig], p.side, bf.scale, bf.seed, g)[0];
      u.i = p.i;
      u.relief = true;
      army[p.i] = u;
      bf.units.push(u);
    }
    u.ax = p.x * scale;
    u.az = p.z * scale;
    u.dir = p.side === 'left' ? 1 : -1;
    u.reserve = !!p.reserve;
    u.broken = !!p.routed;
    const want = Math.max(0, p.men | 0);
    if (want < u.men) killMarks(bf, u, u.men - want);
    else u.men = want;
  }
  bf.flights = flights;
  for (const s of (frame.shots || [])) {
    const from = (s.side === 'left' ? bf.left : bf.right)[s.i];
    const foes = s.side === 'left' ? bf.right : bf.left;
    const to = foes.find((f) => f && f.marks > 0) || foes[0];
    if (!from || !to) continue;
    const kind = s.kind || 'arrow';
    const isWild = !!(s.wildfire || kind === 'wildfire');
    const isNaphtha = isWild || !!(s.naphtha || /quick_naphtha|siphon_fuel|vitriol_grenado|sun_naphtha|void_naphtha/i.test(kind) || /naphtha|siphon|grenado/i.test(s.name || ''));
    const nGlyph = (kind === 'vitriol_grenado' ? MARK.bomb : (kind === 'void_naphtha' ? MARK.cask : MARK.pot));
    flights.push({
      x0: from.ax, z0: from.az, x1: to.ax, z1: to.az,
      glyph: isNaphtha ? cp(s.glyph, nGlyph) : cp(s.glyph, MARK.shot),
      ink: isWild ? '#7CFF6B' : (isNaphtha ? (s.color || '#ff5522') : (s.color || '#c9a86a')),
      kind: isWild ? 'wildfire' : kind,
      style: s.style || ((s.kind === 'bolt' && s.device) || s.kind === 'zap' || (isNaphtha && kind === 'siphon_fuel') ? 'beam' : 'arc'),
      naphtha: isNaphtha,
      wildfire: isWild,
      fire: isNaphtha || s.fire || isWild,
      variant: s.variant || null,
    });
  }
  bf.closing = Math.max(0, Math.min(1, frame.closing || 0));
  if (frame.done) {
    const menOf = (arr) => arr.reduce((n, u) => n + (u ? u.men : 0), 0);
    const l = menOf(bf.left), r = menOf(bf.right);
    bf.broken = l === r ? null : (l < r ? 'left' : 'right');
  }
  return bf;
}

import { FIELD_SPELLS, POWER_MAX, POWER_RATE, isCasterFig, arcanaOf } from './autofire.js';   // v10.90 — battlefield magic
import * as FC from './fieldcraft.js';   // v10.92 — fieldcraft: the rules of contact
import * as TACTICS from './tactics.js';   // V1226_TACTICS_BRAIN

/** v10.90 — battlefield magic: a casting wing is a magus's, a device-bearer's, or a lord's own. */
export function isCaster(u) {
  const fig = (u && u.fig) || {};
  return isCasterFig(fig) || ((fig.kind != null) && (fig.kind | 0) === 5);
}

/**
 * v10.90 — battlefield magic. A casting wing's power refills; when it can pay
 * its arcana's spell and a foe stands in reach, it casts: a line, a burst, a
 * ring or a cloud, drawn where it lands, the men falling as it lands (at the
 * great magnitude only, like the arrows).
 */
export function casterTick(bf, dt) {
  const now = bf.tacticalTime || 0;
  if (!bf.spellMarks) bf.spellMarks = [];
  bf.spellMarks = bf.spellMarks.filter((m) => now - m.born < m.life);
  for (const m of bf.spellMarks) {
    if (now < m.land) continue;
    // V1187_FIRESTORM — a sustained mark lands, then pulses on its ground;
    // a seeking one first walks onto the greatest clump within reach.
    let pulseScale = 1;
    if (m.applied) {
      if (!m.sustain || !(m.pulsesLeft > 0) || now < (m.nextPulse || 0)) continue;
      m.pulsesLeft -= 1;
      pulseScale = 0.45;
      if (m.seeking && !m.mend) {
        let bestFoe = null, bestMen = 0;
        for (const f of (m.side === 'left' ? bf.right : bf.left)) {
          if (!f || f.men <= 0 || f.broken || f.withdrawn) continue;
          const fx = f.vx != null ? f.vx : f.ax, fz = f.vz != null ? f.vz : f.az;
          if (Math.hypot(fx - m.x, fz - m.z) > 9) continue;
          if ((f.men | 0) > bestMen) { bestMen = f.men | 0; bestFoe = { x: fx, z: fz }; }
        }
        if (bestFoe) { m.x0 = m.x; m.z0 = m.z; m.x = bestFoe.x; m.z = bestFoe.z; }
      }
    }
    m.applied = true;
    if (m.sustain) m.nextPulse = now + (m.pulseEvery || 1.1);
    if (!(bf.g && bf.g.attrition)) continue;
    // V1142_SPEND_ESSENCE — a mending mark (Quickening) lands on its own side:
    // men come back to the ranks, never past what the unit marched out with.
    if (m.mend) {
      for (const f of (m.side === 'left' ? bf.left : bf.right)) {
        if (!f || f.men <= 0 || f.withdrawn) continue;
        const fx = f.vx != null ? f.vx : f.ax, fz = f.vz != null ? f.vz : f.az;
        if (Math.hypot(fx - m.x, fz - m.z) > m.radius) continue;
        const back = Math.max(1, Math.round((f.men0 | 0) * m.frac));
        f.men = Math.min(f.men0 | 0, (f.men | 0) + back);
        f.marks = Math.max(f.marks | 0, Math.ceil((f.marks0 | 0) * (f.men / Math.max(1, f.men0 | 0))));
      }
      continue;
    }
    const foes = (m.side === 'left' ? bf.right : bf.left).filter((f) => f && f.men > 0 && !f.broken);
    let fellHere = 0;   // V1177_TACTICIAN — the Ledger counts only men who actually fell
    for (const f of foes) {
      const fx = f.vx != null ? f.vx : f.ax, fz = f.vz != null ? f.vz : f.az;
      const d = m.shape === 'line'
        ? distToSeg(fx, fz, m.x0, m.z0, m.x, m.z)
        : Math.hypot(fx - m.x, fz - m.z);
      if (!m.all && d > m.radius) continue;   // V1142 — the Ninefold Answer touches every foe
      const beforeMen = f.men | 0;
      killMarks(bf, f, Math.max(1, Math.round(f.men * m.frac * pulseScale * SLOPES.blastFactor(bf, m.x, m.z, fx, fz))));   // V1217_SLOPES - down the fall it spreads, behind a ridge it is shadowed; V1187_FIRESTORM — pulses land lighter
      fellHere += beforeMen - (f.men | 0);
      if (m.slows) f.slowUntil = now + m.slows;
    }
    if (m.byPlayer && fellHere > 0) {
      const book = bf.surgeKills || (bf.surgeKills = {});
      const name = m.tactician || 'the magi';
      const entry = book[name] || (book[name] = { name, kills: 0, best: 0, blasts: 0 });
      entry.kills += fellHere;
      entry.best = Math.max(entry.best, fellHere);
      entry.blasts += 1;
    }
  }
  // V1194_HOLD_FIRE — casters and shooters obey tactical holdFire discipline
  for (const u of bf.units || []) {
    if (!u || !isCaster(u) || u.broken || u.men <= 0 || u.withdrawn || u.holdFire) continue;
    const arc = arcanaOf(u.fig, bf.arcana);
    const sp = FIELD_SPELLS[arc];
    u.power = Math.min(POWER_MAX, (u.power == null ? hash2(u.i, 71, bf.seed) * 6 : u.power) + POWER_RATE * dt);
    if (u.power < sp.cost) continue;
    const reach = sp.reach * ((bf.g && bf.g.contact) || 2.4) / 1.4;
    const foes = (u.side === 'left' ? bf.right : bf.left).filter((f) => f && f.men > 0 && !f.broken && !f.withdrawn);
    const ux = u.vx != null ? u.vx : u.ax, uz = u.vz != null ? u.vz : u.az;
    // V1250_CASTER_TACTICS — ordinary caster wings use the same 55/30 tactician scale & SLOPES.blastFactor as Essence Surges
    const aim = CASTERTACTICS.aimCasterSpell(bf, u, sp, reach, foes, { advice: surgeAdvice(bf, u.side) });
    if (!aim || !aim.target) continue;
    CASTERTACTICS.recordAimStat(bf, aim);
    u.power -= sp.cost;
    u.castAt = now;
    u.castName = sp.name;
    const tx = aim.x, tz = aim.z;
    const fly = sp.shape === 'line' ? 0.25 : 0.8;
    const radius = CASTERTACTICS.spellRadiusOf(sp.shape);
    bf.spellMarks.push({
      side: u.side, arcana: arc, shape: sp.shape, ink: sp.ink, glyph: sp.glyph, frac: sp.frac, slows: sp.slows || 0,
      x0: ux, z0: uz, x: tx, z: tz, radius, born: now, land: now + fly, life: fly + (sp.shape === 'cloud' ? 3.2 : 1.6), applied: false,
      tacticalAim: !!aim.tactical, caughtCompanies: aim.companies | 0, aimReason: aim.reason || 'nearest',
    });
    (bf.volleys || (bf.volleys = [])).push({
      x0: ux, z0: uz, x1: tx, z1: tz, glyph: sp.glyph, ink: sp.ink, kind: 'spell-' + arc,
      style: sp.shape === 'line' ? 'beam' : 'arc', born: now, life: fly, target: null, kill: 0, applied: true,
    });
    (bf.casts || (bf.casts = [])).push({ side: u.side, i: u.i, name: sp.name, at: now });
  }
}

/**
 * V1142_SPEND_ESSENCE — how each roguelike spell's SHAPE lands on the field.
 * Radii are in the field's paces, like casterTick's (burst 3.2, ring 3.8).
 */
export const SURGE_SHAPES = {
  'charge-blast': { shape: 'burst', radius: 3.6 },
  nova:           { shape: 'ring',  radius: 4.4, slows: 2.5 },
  'charge-lance': { shape: 'line',  radius: 1.8 },
  wake:           { shape: 'cloud', radius: 4.4, slows: 3.5 },
  sweep:          { shape: 'ring',  radius: 4.0 },
  sunder:         { shape: 'line',  radius: 2.6 },
  'lance-far':    { shape: 'line',  radius: 1.6, far: 1.6 },
  wall:           { shape: 'cloud', radius: 5.0, slows: 5, fracScale: 0.5 },
  blink:          { shape: 'burst', radius: 3.2, blink: true },
  mend:           { shape: 'ring',  radius: 6.0, mend: true },
  seed:           { shape: 'cloud', radius: 4.0, late: 1.2 },
  crown:          { shape: 'ring',  radius: 4.4, all: true, fracScale: 0.6 },
};

/**
 * V1142_SPEND_ESSENCE — the surge. The side's own wing (its commander, else
 * its first living unit) is ordered to charge the nearest foe at the run, and
 * the spell lands as a spell mark that casterTick applies like any magus's.
 * `plan` = { spellId, name, arcana, shape (the roguelike spell's), frac, ink, glyph }.
 * Returns { rider, target, mark } or null when there is nobody to surge at.
 */
export function essenceSurge(bf, side, plan) {
  if (!bf || bf.resolved || !plan) return null;
  const now = bf.tacticalTime || 0;
  const own = (side === 'left' ? bf.left : bf.right).filter((u) => u && u.men > 0 && !u.broken && !u.withdrawn);
  const rider = own.find((u) => u.isCommander) || own[0];
  const foes = (side === 'left' ? bf.right : bf.left).filter((f) => f && f.men > 0 && !f.broken && !f.withdrawn);
  if (!rider || !foes.length) return null;
  let ux = rider.vx != null ? rider.vx : rider.ax, uz = rider.vz != null ? rider.vz : rider.az;
  const how = SURGE_SHAPES[plan.shape] || SURGE_SHAPES['charge-blast'];
  // V1177_TACTICIAN — the Acting Tactician aims; the wing still gallops.
  const fracEff = (plan.frac || 0.02) * (how.fracScale || 1);
  const advice = surgeAdvice(bf, side);
  const aimed = surgeAim(bf, side, how, fracEff, rider, advice);
  if (!aimed || !aimed.target) return null;
  const target = aimed.target;
  const tx = target.vx != null ? target.vx : target.ax, tz = target.vz != null ? target.vz : target.az;
  const best = Math.hypot(tx - ux, tz - uz);
  if (how.blink) {
    // Nightstep: the wing is suddenly beside its target, a few paces short of it.
    const d = Math.max(0.01, best), back = Math.min(d, 3);
    rider.ax = tx - (tx - ux) / d * back; rider.az = tz - (tz - uz) / d * back;
    rider.vx = rider.ax; rider.vz = rider.az;
    ux = rider.ax; uz = rider.az;
  }
  orderAttack(bf, [rider], target);
  rider.pace = 'run';
  rider.surgeAt = now; rider.surgeArcana = plan.arcana;
  const x = aimed.x, z = aimed.z;   // V1177_TACTICIAN — where the decider put it
  const fly = how.shape === 'line' ? 0.25 : 0.8;
  // V1187_FIRESTORM — the tiers on the tactician's existing scale
  const sustain = !how.mend && (advice.skill | 0) >= 55;
  const seeking = sustain && (advice.skill | 0) >= 68;
  const mark = {
    side, arcana: plan.arcana, shape: how.shape, ink: plan.ink, glyph: plan.glyph,
    frac: fracEff, slows: how.slows || 0,
    x0: ux, z0: uz, x, z, radius: how.radius, born: now, land: now + fly + (how.late || 0),
    sustain, seeking, pulsesLeft: sustain ? 3 : 0, pulseEvery: 1.1, nextPulse: 0,
    life: fly + (how.late || 0) + (how.shape === 'cloud' ? 3.2 : 1.6) + (sustain ? 4.5 : 0), applied: false,
    mend: !!how.mend, all: !!how.all, surge: plan.spellId,
    tactician: plan.tacticianName || advice.name, byPlayer: !!plan.byPlayer,   // V1177_TACTICIAN
  };
  (bf.spellMarks || (bf.spellMarks = [])).push(mark);
  if (!how.mend) {
    (bf.volleys || (bf.volleys = [])).push({
      x0: ux, z0: uz, x1: x, z1: z, glyph: plan.glyph, ink: plan.ink, kind: 'spell-' + plan.arcana,
      style: how.shape === 'line' ? 'beam' : 'arc', born: now, life: fly, target: null, kill: 0, applied: true,
    });
  }
  (bf.surges || (bf.surges = [])).push({
    side, unit: rider.i, at: now, x0: ux, z0: uz, x, z, shape: how.shape, radius: how.radius,
    arcana: plan.arcana, ink: plan.ink, name: plan.name, spellId: plan.spellId,
    mend: !!how.mend, all: !!how.all, sustain, seeking, life: 2.2 + (how.late || 0) + (sustain ? 4.3 : 0),   // V1187_FIRESTORM — the column lives as long as the storm
    tactician: plan.tacticianName || advice.name, skill: advice.skill, caught: aimed.caught, companies: aimed.companies,
  });
  return { rider, target, mark, aim: aimed };
}

// ---------------------------------------------------------------------------
// V1177_TACTICIAN — WHO AIMS THE SURGE, AND HOW WELL.
//
// Douglas's worry, measured: the surge used to land on whichever foe stood
// nearest the galloping wing — the same clump every time, whatever the
// field actually offered. Now the aim is chosen, and the chooser is named.
//
// THE ACTING TACTICIAN is the side's best magic commander on the field:
// a caster wing first (the battle magi), a school wing second (the
// household traditions — the other magics), the commander last. Their
// ESSENCE TARGETING skill is a Destiny-of-an-Emperor tactician stat built
// only from what the field already knows: what they are, whether they
// command, whether their corps is established or a token hedge-mage, and
// veterancy — casts actually made this battle (bf.casts), which every
// troop type accrues the same way. No forged ranks.
//
// Skill gates the reading, in three honest tiers:
//   55+  reads the field whole — company centres AND the midpoints that
//        catch two clumps in one blast; the true optimum of the damage rule.
//   30+  picks the greatest single clump by the same arithmetic.
//   else aims by eye alone — the nearest foe, as it always was.
// ---------------------------------------------------------------------------

const surgePos = (u) => ({ x: u.vx != null ? u.vx : u.ax, z: u.vz != null ? u.vz : u.az });

/** The side's Acting Tactician and their essence-targeting skill (0..100). */
export function surgeAdvice(bf, side) {
  const own = ((side === 'left' ? bf.left : bf.right) || [])
    .filter((u) => u && u.men > 0 && !u.broken && !u.withdrawn);
  const sideMen = own.reduce((n, u) => n + (u.men0 | 0), 0) || 1;
  const castsBy = {};
  for (const c of bf.casts || []) if (c && c.side === side) castsBy[c.i] = (castsBy[c.i] | 0) + 1;
  const scoreOf = (u) => {
    let s = isCaster(u) ? 40 : (u.fig && u.fig.school) ? 22 : 8;
    s += Math.min(15, (castsBy[u.i] | 0) * 3);            // veterancy: casts made under fire
    if (u.isCommander) s += 10;                            // commands, not merely advises
    if ((u.men0 | 0) * 4 >= sideMen) s += 10;              // an established corps, not a token hedge-mage
    return s;
  };
  let unit = null, skill = 0;
  for (const u of own) {
    const s = scoreOf(u);
    if (!unit || s > skill || (s === skill && (u.men | 0) > (unit.men | 0))) { unit = u; skill = s; }
  }
  const fig = (unit && unit.fig) || {};
  const name = fig.name || fig.job || (unit ? troopArchetype(fig).label : 'the commander');
  const tier = skill >= 55 ? 'whole' : skill >= 30 ? 'clump' : 'eye';
  const word = tier === 'whole' ? 'reads the field whole'
    : tier === 'clump' ? 'picks the greatest clump' : 'aims by eye alone';
  return { unit, name, skill, tier, word };
}

/**
 * Where the surge lands. `frac` is the mark's effective fraction (after the
 * shape's scale), so `caught` is the exact number of men casterTick will
 * remove if nobody moves before it lands. Deterministic: score, then more
 * companies, then nearer the rider, then the earlier candidate.
 */
export function toggleHoldFire(bf, units) {
  if (!bf || !bf.left) return false;
  const list = (units && units.length) ? units : bf.left.filter((u) => u.selected && (isShooter(u) || isCaster(u)));
  const targets = list.length ? list : bf.left.filter((u) => isShooter(u) || isCaster(u));
  if (!targets.length) return false;
  const anyFiring = targets.some((u) => !u.holdFire);
  for (const u of targets) u.holdFire = anyFiring;
  return anyFiring;
}

export function surgeAim(bf, side, how, frac, rider, advice) {
  const adv = advice || surgeAdvice(bf, side);
  const rp = surgePos(rider);
  const foes = ((side === 'left' ? bf.right : bf.left) || [])
    .filter((f) => f && f.men > 0 && !f.broken && !f.withdrawn);
  const killsOn = (f) => Math.min(f.men | 0, Math.max(1, Math.round((f.men | 0) * frac)));
  const nearestFoe = () => foes.reduce((a, f) => {
    const p = surgePos(f); const d = Math.hypot(p.x - rp.x, p.z - rp.z);
    return !a || d < a.d ? { f, d } : a;
  }, null);
  if (how.mend) {
    const own = ((side === 'left' ? bf.left : bf.right) || [])
      .filter((f) => f && f.men > 0 && !f.withdrawn && (f.men | 0) < (f.men0 | 0));
    const healedOn = (f) => Math.min((f.men0 | 0) - (f.men | 0), Math.max(1, Math.round((f.men0 | 0) * frac)));
    const charge = nearestFoe();
    if (!own.length || adv.tier === 'eye') {
      return { x: rp.x, z: rp.z, target: charge && charge.f, caught: 0, companies: 0, skill: adv.skill, tier: adv.tier, tactician: adv };
    }
    const cands = own.map((f) => surgePos(f));
    if (adv.tier === 'whole') {
      for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) {
        const a = surgePos(own[i]), b = surgePos(own[j]);
        if (Math.hypot(a.x - b.x, a.z - b.z) <= how.radius * 2) cands.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      }
    }
    let best = null;
    for (const c of cands) {
      let healed = 0, companies = 0;
      for (const f of own) { const p = surgePos(f); if (Math.hypot(p.x - c.x, p.z - c.z) <= how.radius) { healed += healedOn(f); companies += 1; } }
      const d = Math.hypot(c.x - rp.x, c.z - rp.z);
      if (!best || healed > best.caught || (healed === best.caught && (companies > best.companies || (companies === best.companies && d < best.d)))) {
        best = { x: c.x, z: c.z, caught: healed, companies, d };
      }
    }
    return { x: best.x, z: best.z, target: charge && charge.f, caught: best.caught, companies: best.companies, skill: adv.skill, tier: adv.tier, tactician: adv };
  }
  if (!foes.length) return null;
  if (how.all) {
    const biggest = foes.reduce((a, f) => ((f.men | 0) > ((a && a.men) | 0) ? f : a), foes[0]);
    const p = surgePos(biggest);
    return { x: p.x, z: p.z, target: biggest, caught: foes.reduce((n, f) => n + killsOn(f), 0), companies: foes.length, skill: adv.skill, tier: adv.tier, tactician: adv };
  }
  if (adv.tier === 'eye') {
    const near = nearestFoe(); const p = surgePos(near.f);
    if (how.shape === 'line') {
      const far = how.far || 1;
      return { x: rp.x + (p.x - rp.x) * far, z: rp.z + (p.z - rp.z) * far, target: near.f, caught: killsOn(near.f), companies: 1, skill: adv.skill, tier: adv.tier, tactician: adv };
    }
    let caught = 0, companies = 0;
    for (const f of foes) { const q = surgePos(f); if (Math.hypot(q.x - p.x, q.z - p.z) <= how.radius) { caught += killsOn(f); companies += 1; } }
    return { x: p.x, z: p.z, target: near.f, caught, companies, skill: adv.skill, tier: adv.tier, tactician: adv };
  }
  if (how.shape === 'line') {
    const far = how.far || 1;
    let best = null;
    for (const f of foes) {
      const p = surgePos(f);
      const ex = rp.x + (p.x - rp.x) * far, ez = rp.z + (p.z - rp.z) * far;
      let caught = 0, companies = 0, lead = null, leadKills = -1;
      for (const o of foes) {
        const q = surgePos(o);
        if (distToSeg(q.x, q.z, rp.x, rp.z, ex, ez) <= how.radius) {
          const k = killsOn(o); caught += k; companies += 1;
          if (k > leadKills) { leadKills = k; lead = o; }
        }
      }
      const d = Math.hypot(p.x - rp.x, p.z - rp.z);
      if (!best || caught > best.caught || (caught === best.caught && (companies > best.companies || (companies === best.companies && d < best.d)))) {
        best = { x: ex, z: ez, target: lead || f, caught, companies, d };
      }
    }
    return { x: best.x, z: best.z, target: best.target, caught: best.caught, companies: best.companies, skill: adv.skill, tier: adv.tier, tactician: adv };
  }
  const cands = foes.map((f) => surgePos(f));
  if (adv.tier === 'whole') {
    for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) {
      const a = surgePos(foes[i]), b = surgePos(foes[j]);
      if (Math.hypot(a.x - b.x, a.z - b.z) <= how.radius * 2) cands.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    }
  }
  let best = null;
  for (const c of cands) {
    let caught = 0, companies = 0, lead = null, leadKills = -1;
    for (const f of foes) {
      const p = surgePos(f);
      if (Math.hypot(p.x - c.x, p.z - c.z) <= how.radius) {
        const k = killsOn(f); caught += k; companies += 1;
        if (k > leadKills) { leadKills = k; lead = f; }
      }
    }
    const d = Math.hypot(c.x - rp.x, c.z - rp.z);
    if (!best || caught > best.caught || (caught === best.caught && (companies > best.companies || (companies === best.companies && d < best.d)))) {
      best = { x: c.x, z: c.z, target: lead, caught, companies, d };
    }
  }
  return { x: best.x, z: best.z, target: best.target, caught: best.caught, companies: best.companies, skill: adv.skill, tier: adv.tier, tactician: adv };
}

/** Distance from a point to a segment, on the ground. */
function distToSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

// ---------------------------------------------------------------------------
// v10.88 — the field moves: men walk, archers loose, engines throw, the ground
// slows the climb. All of it lives in the picture and the tactical tick.
// ---------------------------------------------------------------------------

/** Archers and engines: any ranged wing, and the levy as bowmen. */
export function isShooter(u) {
  const fig = (u && u.fig) || {};
  if (u && u.outOfAmmo) return false;   // v10.92 — fieldcraft: an empty quiver goes into the line
  if (TAILSPIKES.skirmishes(u)) return true;   // V1234_SPIKE_SKIRMISH - a manticore wing with spikes left throws before it closes, as a jinete
  return !!fig.ranged || ((fig.kind != null) && (fig.kind | 0) === 4);
}

/** What a shooter looses, and how it flies. */
export function shotOf(u) {
  const s = (u && u.fig && u.fig.shot) || null;
  if (s) return {
    kind: s.wildfire ? 'wildfire' : (s.kind || 'arrow'),
    glyph: s.glyph || MARK.slash,
    ink: s.wildfire ? '#7CFF6B' : (s.color || '#c9a86a'),
    style: s.style || 'arc',
    naphtha: !!(s.naphtha || s.wildfire),
    wildfire: !!s.wildfire,
    name: s.name || '',
    variant: s.variant || null,
  };
  // v11.29 — a shooter with no shot of its own looses what its troop type
  // carries: the slinger a bullet, the arbalestier a bolt, the javelinier a
  // javelin (and with it the javelin's shorter reach in shotRange). Archers
  // and the levy keep the arrow they always had.
  if (TAILSPIKES.hasTailSpikes(u)) return { kind: 'javelin', glyph: MARK.slash, ink: TAILSPIKES.SPIKES.ink, style: 'arc', naphtha: false, wildfire: false, name: 'tail spikes', variant: 'spike' };   // V1234_SPIKE_SKIRMISH - it stands off at the javelin's reach
  const arch = troopArchetype(u && u.fig);
  if (arch.id === 'sling') return { kind: 'shot', glyph: MARK.bullet, ink: '#b8c4cf', style: 'arc', naphtha: false, wildfire: false, name: '', variant: null };
  if (arch.id === 'crossbow') return { kind: 'bolt', glyph: MARK.slash, ink: '#a7b3bf', style: 'arc', naphtha: false, wildfire: false, name: '', variant: null };
  if (arch.id === 'javelin') return { kind: 'javelin', glyph: MARK.slash, ink: '#d7b98a', style: 'arc', naphtha: false, wildfire: false, name: '', variant: null };
  return { kind: 'arrow', glyph: MARK.slash, ink: '#c9a86a', style: 'arc', naphtha: false, wildfire: false, name: '', variant: null };
}

/** How far a shooter reaches, in the field's own paces. */
export function shotRange(u, g) {
  const c = (g && g.contact) || 2.4;
  const k = shotOf(u).kind;
  if (k === 'siege') return c * 10;
  if (k === 'wildfire' || k === 'javelin' || k === 'siphon_fuel' || k === 'quick_naphtha') return c * 3.5;
  return c * 7 * (u && u._lit ? 1.15 : 1);   // V1156_FIELD_SCHOOLS — lamplight shows the archers what is there
}

/** Where a unit stops short of its foe: contact for the line, its range for a shooter. */
export function standOff(u, g) {
  return isShooter(u) ? shotRange(u, g) * 0.8 : ((g && g.contact) || 2.4);
}

import { fieldHeight as steepFieldHeight } from './steepground.js';   // V1224_GLYPH_RAY
import * as VIGOUR from './hillvigour.js';   // V1225_HILL_VIGOUR - the beasts on the hill
import * as MOUNTTRAITS from './mounttraits.js';   // V1226_FLYING_MOUNTS
import * as TAILSPIKES from './tailspikes.js';   // V1234_TAIL_SPIKES - the manticore's tail looses the field's javelin
import * as TAILSTRIKE from './tailstrike.js';   // V1235_TAIL_STRIKE - the drakes' tail slap, the wyrms' tail sweep, and their toss
import * as SKY from './skyfight.js';   // V1227_SKY - what a flying wing does: it overflies the press, tears a work down, strafes
import * as SKYWORDS from './skywords.js';   // V1229_SKY_WORDS - what the flyers' own words carry (evade, downdraft, overrun, refuse, blink, line, herald)
import * as TERROR from './skyterror.js';   // V1230_SKY_TERROR - a levy mass under the wings goes to ground, scatters, panics
import * as LEVYPEOPLE from './levypeople.js';   // V1237_LEVY_PEOPLE - the levy's people on the head, the beasts' own letter
import * as FATIGUE from './fatigue.js';   // V1225_FATIGUE - the climb tires; what tired a company is kept
import { planOf as bodyPlanOf } from './gesturecore.js';
import * as BATTLEOPT from './battleopt.js';   // V1244_GROUND_CELL_CACHE

/** V1225_HILL_VIGOUR - a unit's hill vigour, read once from what it is (its body plan, or its mount) and kept on it. */
export function vigourFor(u) {
  if (!u) return null;
  if (u.vigour === undefined) {
    if (MOUNTTRAITS.isFlyingUnit(u)) { u.vigour = VIGOUR.vigourOfPlan('winged', false); return u.vigour; }
    let cast = null; try { cast = STAGE.cast(u); } catch (_) { cast = null; }
    const fig = u.fig || {};
    const mounted = fig.kind === 1 || /horse|lancer|cavalry|knight/i.test(String(fig.job || fig.name || ''));
    u.vigour = VIGOUR.vigourOfPlan(cast ? bodyPlanOf(cast) : null, mounted);
  }
  return u.vigour;
}

/**
 * V1224_GLYPH_RAY - where one screen cell's view ray first meets STEEP ground. The ray is the cell's own (the same algebra as the
 * three-pass solve below): dy is the drop below the eye, and the distance along the view grows in proportion to it. Walk dy down in
 * RAY_STEPS equal steps to the level of the lowest ground, stop at the first step whose ground stands at or above the ray, halve the
 * last gap RAY_HALVINGS times. Returns { X, Z, rz, depth, y } or null (the ray leaves the field without meeting ground).
 */
const RAY_STEPS = 16, RAY_HALVINGS = 6, RAY_FAR = 105;
const _steepScratch = { X: 0, Z: 0, rz: 0, depth: 0, y: 0 };   // V1244_GROUND_CELL_CACHE - zero per-step object allocation
function steepCell(bf, cam, sx, w, num, den, cpi, spi, ch0, sh0, fx, hAt, hScale, maxH) {
  const lowest = Math.max(-cam.h, RAY_FAR * den / (num * cpi));   // stop at level 0, or where the view runs past RAY_FAR
  const nd = num / den, rxFac = (sx - w * 0.5) / fx;
  const cx = cam.x, cz = cam.z, ch = cam.h;
  const fast = !!(hAt && BATTLEOPT.optOn());   // V1245_RAY_FAST - direct heightAt + air-ceiling skip + 4 halvings
  const dyStart = fast && ch > maxH ? Math.max(lowest, maxH - ch) : 0;
  let clear = dyStart, hit = 1;   // hit > 0 sentinel (dy <= 0)
  const spanDy = lowest - dyStart;
  const stepDy = spanDy / RAY_STEPS;
  if (fast) {
    for (let i = 1; i <= RAY_STEPS; i++) {
      const dy = dyStart + stepDy * i;
      const rz = dy * nd, depth = rz * cpi - dy * spi, rx = rxFac * depth;
      if (hAt(cx + rx * ch0 + rz * sh0, cz - rx * sh0 + rz * ch0) * hScale >= ch + dy) { hit = dy; break; }
      clear = dy;
    }
    if (hit > 0) return null;
    for (let i = 0; i < 4; i++) {
      const mid = (clear + hit) * 0.5;
      const rz = mid * nd, depth = rz * cpi - mid * spi, rx = rxFac * depth;
      if (hAt(cx + rx * ch0 + rz * sh0, cz - rx * sh0 + rz * ch0) * hScale >= ch + mid) hit = mid; else clear = mid;
    }
  } else {
    for (let i = 1; i <= RAY_STEPS; i++) {
      const dy = stepDy * i;
      const rz = dy * nd, depth = rz * cpi - dy * spi, rx = rxFac * depth;
      if (steepFieldHeight(bf, cx + rx * ch0 + rz * sh0, cz - rx * sh0 + rz * ch0) >= ch + dy) { hit = dy; break; }
      clear = dy;
    }
    if (hit > 0) return null;
    for (let i = 0; i < RAY_HALVINGS; i++) {
      const mid = (clear + hit) * 0.5;
      const rz = mid * nd, depth = rz * cpi - mid * spi, rx = rxFac * depth;
      if (steepFieldHeight(bf, cx + rx * ch0 + rz * sh0, cz - rx * sh0 + rz * ch0) >= ch + mid) hit = mid; else clear = mid;
    }
  }
  const rz = hit * nd, depth = rz * cpi - hit * spi;
  if (!(rz > 0.6 && depth <= RAY_FAR)) return null;
  const rx = rxFac * depth;
  _steepScratch.X = cx + rx * ch0 + rz * sh0;
  _steepScratch.Z = cz - rx * sh0 + rz * ch0;
  _steepScratch.rz = rz;
  _steepScratch.depth = depth;
  _steepScratch.y = ch + hit;
  return _steepScratch;
}

// V1241_FIELD_ORDERS. Use the same terrain exemptions and contact physics when choosing an approach.
function crossingPace(traits, cell) {
  return traits.moatImmune && (traits.flight || (cell && (cell.water || cell.moat))) ? 1 : terrainPace(cell);
}

function approachImpact(bf, u, foe) {
  const ground = bf.ground;
  const cell = ground && ground.at ? ground.at((u.ax + foe.ax) / 2, (u.az + foe.az) / 2) : null;
  return FC.meleeFactor(bf, u, foe) * crossingPace(MOUNTTRAITS.traitsOf(u), cell);
}

/** How the slope under a unit changes its pace: slower up, a little faster down. */
export function slopeFactor(bf, u, heading) {
  const ground = bf.ground || noiseGround(bf.seed);
  const g = bf.g || u.g;
  const ahead = 1.2;
  const h0 = ground.at(u.ax, u.az).h;
  const h1 = ground.at(u.ax + Math.sin(heading) * ahead, u.az + Math.cos(heading) * ahead).h;
  const grade = ((h1 - h0) * ((g && g.relief) || 1)) / ahead;
  // V1168_LIE_OF_THE_LAND — and what the ground is: rock to scramble, water to wade, mire, a thicket. 1 wherever no
  // site was laid, so every other field paces exactly as before.
  // V1224_STEEP - steep ground brings its own pace on a grade (a scramble, a crawl up a face, a slow steep descent); any other ground 12.23's line
  const mtr = MOUNTTRAITS.traitsOf(u);
  const manPace = typeof ground.paceOnGrade === 'function' ? ground.paceOnGrade : (gr) => Math.max(0.45, Math.min(1.25, 1 - gr * 0.9));
  const onGrade = mtr.flight ? Math.max(1.0, VIGOUR.paceWith(vigourFor(u), grade, manPace)) : VIGOUR.paceWith(vigourFor(u), grade, manPace);   // V1225_HILL_VIGOUR - a man's pace on the grade, then what this body makes of it
  const rawCell = ground.at(u.ax, u.az);
  const groundPace = crossingPace(mtr, rawCell);
  u._grade = mtr.flight ? 0 : grade; u._groundPace = groundPace;   // V1225_FATIGUE - what this step climbs and wades, for the fatigue it costs
  return onGrade * groundPace;
}

/**
 * The shown position walks toward the true one, and the unit's gait counts
 * the paces. A round's jump is caught up at a marching pace that quickens
 * with the distance, so the line arrives without lagging a round behind.
 */
export function glideField(bf, dt) {
  for (const u of bf.units || []) {
    if (!u) continue;
    if (u.vx == null || u.vz == null) { u.vx = u.ax; u.vz = u.az; u.gait = hash2(u.i, u.side === 'left' ? 5 : 6, bf.seed) * 4; }
    const dx = u.ax - u.vx, dz = u.az - u.vz;
    const d = Math.hypot(dx, dz);
    const pace = Math.max(2.6, d * 1.8);
    const step = Math.min(d, pace * dt);
    if (d > 1e-4) { u.vx += (dx / d) * step; u.vz += (dz / d) * step; }
    const speed = dt > 0 ? step / dt : 0;
    u.speedShown = speed;
    if (speed > 0.15) u.gait = (u.gait || 0) + speed * dt * 1.6;
    // a shooter deploying takes the highest ground within three paces along its line
    if (!u.sited && isShooter(u) && !u.broken) {
      u.sited = true;
      const ground = bf.ground || noiseGround(bf.seed);
      let bestX = u.ax, bestH = ground.at(u.ax, u.az).h;
      for (let off = -3; off <= 3; off += 1) {
        const hh = ground.at(u.ax + off, u.az).h;
        if (hh > bestH + 0.02) { bestH = hh; bestX = u.ax + off; }
      }
      u.ax = bestX;
      // shooters stand in a wide line, two deep
      u.files = Math.max(u.files | 0, Math.min(24, Math.ceil((u.marks0 | 0) / 2)));
    }
  }
}

/** A man's leg cells: standing still, or striding on his own phase. */
export function legGlyph(u, k, a, cw, bf) {
  const walking = (u.speedShown || 0) > 0.15 || (u.inCombat && !u.broken);
  if (!walking) return MARK.leg;
  const phase = (u.gait || 0) + k * 0.37 + (u.inCombat ? (bf.tacticalTime || 0) * 2 : 0);
  const f = Math.floor(phase * 2) % 4;
  if (cw >= 2) {
    if (f % 2 === 0) return a === 0 ? MARK.slash : (a === cw - 1 ? MARK.bslash : MARK.pole);
    return MARK.pole;
  }
  return [MARK.slash, MARK.leg, MARK.bslash, MARK.leg][f];
}

/** A man's weapon cell: a swinging blade in the press, a bow that flashes when it looses. */
export function weaponGlyph(u, k, bf, still) {
  if (isShooter(u)) {
    const loosed = (bf.tacticalTime || 0) - (u.loosedAt == null ? -9 : u.loosedAt);
    if (TAILSPIKES.hasTailSpikes(u)) return loosed < 0.35 ? MARK.slash : MARK.pole;   // V1235_THROWER_GLYPH - a thrower, not a bow
    return loosed < 0.35 ? '}' : ')';
  }
  if (u.inCombat && !u.broken) {
    const f = Math.floor(((bf.tacticalTime || 0) * 6) + k * 1.3) % 3;
    return [MARK.slash, '-', MARK.bslash][f];
  }
  return still;
}

/**
 * The shooters' clock. A shooter in reach of a standing foe and not in the
 * press looses a volley when its reload runs out: arrows (or a stone, or
 * javelins) from men in its line to men in the target, each on its own arc,
 * and the target loses men when they land. Casualties only at the great
 * magnitude (g.attrition); a column's close field is a view of the plane's
 * fight and is never charged here.
 */
export function rangedTick(bf, dt) {
  const now = bf.tacticalTime || 0;
  bf.volleys = (bf.volleys || []).filter((v) => now - v.born < v.life + 0.1);
  for (const v of bf.volleys) {
    if (v.applied || now - v.born < v.life) continue;
    v.applied = true;
    if (v.kill > 0 && v.target && v.target.men > 0 && bf.g && bf.g.attrition) killMarks(bf, v.target, v.kill);
    if (v.still && v.target) v.target._stageStillUntil = now + 1.6;   // V1206_MONSTER_STAGE — the gaze holds them
  }
  for (const u of bf.units || []) {
    const stageShot = STAGE.volleyOf(u) || TAILSPIKES.volleyOf(u);   // V1206_MONSTER_STAGE — null for a man; V1234_TAIL_SPIKES - or a marque wing's spikes
    if (stageShot) {
      if (!u || u.broken || u.men <= 0 || u.withdrawn || u.reserve || u.holdFire) continue;
    } else if (!u || !isShooter(u) || u.broken || u.men <= 0 || u.withdrawn || u.inCombat || u.reserve || u.holdFire) continue;
    const foes = (u.side === 'left' ? bf.right : bf.left).filter((f) => f && f.men > 0 && !f.broken && !f.withdrawn);
    if (!foes.length) continue;
    const reach = stageShot ? stageShot.reach * ((bf.g && bf.g.contact) || 2.4) : shotRange(u, bf.g || u.g);   // V1206_MONSTER_STAGE
    const rSkill = u.side === 'left' ? (bf.tacticsA != null ? bf.tacticsA : 45) : (bf.tacticsB != null ? bf.tacticsB : 45);
    const smartPick = TACTICS.pickRangedTarget(u, foes, reach, rSkill, bf, (b, s, t) => SLOPES.reachFactor(b, s, t), (b, s, t) => SLOPES.maskedUnits(b, s, t));
    let target = smartPick ? smartPick.target : foes[0];
    let best = smartPick ? smartPick.dist : Math.hypot(target.ax - u.ax, target.az - u.az);
    // v10.92 — fieldcraft: "every bow on their horse" names a target
    if (u.shootAt && foes.includes(u.shootAt)) {
      const d = Math.hypot(u.shootAt.ax - u.ax, u.shootAt.az - u.az);
      if (d <= reach * SLOPES.reachFactor(bf, u, u.shootAt) && !SLOPES.maskedUnits(bf, u, u.shootAt)) { target = u.shootAt; best = d; }
    } else u.shootAt = null;
    if (best > reach * SLOPES.reachFactor(bf, u, target) || SLOPES.maskedUnits(bf, u, target)) continue;   // V1217_SLOPES - farther down, shorter up; a crest hides the target
    u.reload = (u.reload == null ? hash2(u.i, 31, bf.seed) * 1.5 : u.reload) - dt;
    if (u.reload > 0) continue;
    const shot = stageShot || shotOf(u);
    const siege = shot.kind === 'siege';
    u.reload = stageShot
      ? (stageShot.reload + hash2(u.i, Math.floor(now * 10), bf.seed) * 0.4)
      : ((siege ? 4.5 : 2.6) + hash2(u.i, Math.floor(now * 10), bf.seed) * 0.8);
    u.loosedAt = now;
    if (stageShot && stageShot.spikes) TAILSPIKES.spent(u, now);   // V1234_TAIL_SPIKES - six spikes gone from the 24
    // v10.92 — fieldcraft: a quiver holds so many volleys. A beast does not carry one.
    if (!stageShot) {
      u.ammo = (u.ammo == null ? FC.ammoOf(u) : u.ammo) - 1;
      if (u.ammo <= 0) u.outOfAmmo = true;
    }
    const arrows = stageShot ? (stageShot.darts || 1) : (siege ? 1 : Math.max(2, Math.min(7, Math.round((u.marks | 0) / 5))));
    const frac = stageShot ? stageShot.frac : (shot.wildfire ? 0.06 : (siege ? 0.02 : shot.kind === 'javelin' ? 0.01 : 0.012));
    const rpsR = TACTICS.rpsMultiplier(u, target, false) * MOUNTTRAITS.flyerCounterMultiplier(u, target, false);
    const kill = target.men > 0 ? Math.max(1, Math.round(target.men * frac * rpsR * FC.coverFactor(bf, target))) : 0;   // v10.92 — woods turn arrows
    for (let n = 0; n < arrows; n++) {
      const mk = (n * 7) % Math.max(1, u.marks | 0);
      const o = markOffset(u, mk);
      const tk = (n * 5 + 3) % Math.max(1, target.marks | 0);
      const to = markOffset(target, tk);
      const j = hash2(n, Math.floor(now * 7), bf.seed) - 0.5;
      const tipO = (stageShot && stageShot.spikes && TAILSPIKES.tailTipOn()) ? TAILSPIKES.tipOrigin(u, o.ox, o.oz, bf.g) : null;   // V1246_TAIL_TIP
      bf.volleys.push({
        x0: tipO ? tipO.x0 : ((u.vx != null ? u.vx : u.ax) + o.ox), z0: tipO ? tipO.z0 : ((u.vz != null ? u.vz : u.az) + o.oz),
        y0: tipO ? tipO.y0 : null, tailTip: !!tipO,
        x1: (target.vx != null ? target.vx : target.ax) + to.ox + j * 0.8, z1: (target.vz != null ? target.vz : target.az) + to.oz + j * 0.6,
        glyph: shot.glyph, ink: shot.ink, kind: shot.kind, style: shot.style === 'beam' ? 'beam' : 'arc',
        naphtha: !!shot.naphtha, wildfire: !!shot.wildfire, name: shot.name || '', variant: shot.variant || null,
        fire: !!(shot.wildfire || shot.naphtha),
        born: now + n * 0.04, life: siege ? 1.6 : (shot.wildfire ? 1.35 : 0.9),
        target: n === 0 ? target : null, kill: n === 0 ? kill : 0, applied: false,
        still: !!(stageShot && stageShot.still),   // V1206_MONSTER_STAGE
      });
    }
  }
}

/** The plan's own line depth, so the picture can rescale it to its own. */
const GEN_LINE_Z = 15;
/** A relief wing that arrived with no figure of its own still needs a mark. */
const WING_GLYPH_FALLBACK = '#';

/**
 * v10.95 — the melee carries its fraction. A loss reckoned per frame is a
 * fraction of a man; rounding each frame's share threw it away at a high
 * refresh rate (nobody ever fell) and inflated it at a low one. The fraction
 * waits on the unit until it makes a whole man. Returns the whole men due.
 */
/** v10.95 — the melee's pace: one scale on the melee's bite, both sides alike. */
export const MELEE_PACE = 0.5;
/**
 * V1156_FRONTAGE_ADOPTED — THE MELEE'S MODEL, measured (`_out/probe_frontage_v1156.mjs`; the analysis, §2.6):
 *   model  'frontage': each face exchanges the smaller of the two fronts that meet there; a company on k faces
 *          splits its front k ways. ('pairing', the exchange to 11.55, charged each company its own men0 per pairing.)
 *   deploy 'men': a line is as wide as its men; the larger host spans the field. ('count': spreadSpan / n.)
 *   depth  true: the front stays full while the rear ranks last (front = min(men0, 2 x men)).
 * Probes may flip these to compare; the defaults are the measured model.
 */
export const MELEE = { model: 'frontage', deploy: 'men', depth: true };

function carryLoss(u, x) {
  u._lossCarry = (u._lossCarry || 0) + Math.max(0, x);
  const n = Math.floor(u._lossCarry);
  u._lossCarry -= n;
  return n;
}

/** Take `n` men off a unit and lay the marks that fall on the ground. V1151_SIEGE — exported: the siege kills by this hand */
export function killMarks(bf, u, n) {
  if (n <= 0 || u.men <= 0) return;
  u.men = Math.max(0, u.men - n);
  const want = u.men <= 0 ? 0
    : Math.max(1, Math.ceil(u.marks0 * (u.men / u.men0)));
  while (u.marks > want) {
    u.marks -= 1;
    const o = markOffset(u, u.marks);
    const j = hash2(u.marks, u.i + (u.side === 'left' ? 40 : 80), bf.seed);
    bf.corpses.push({
      x: u.ax + o.ox + (j - 0.5) * u.g.file,
      z: u.az + o.oz + (hash2(u.marks + 7, u.i, bf.seed) - 0.5) * u.g.file,
      ink: u.side === 'left' ? '#6d3326' : '#3f4b5c',
      born: bf.tacticalTime || 0, side: u.side, unit: u.i,   // V1141_CORPSE_BORN — the sprite ranks draw the fall
    });
  }
  if (bf.corpses.length > 520) bf.corpses.splice(0, bf.corpses.length - 520);
}

// ---------------------------------------------------------------------------
// THE PICTURE.
// ---------------------------------------------------------------------------

function manGlyph(depth) {
  if (depth < 16) return MAN.near;
  if (depth < 32) return MAN.mid;
  if (depth < 55) return MAN.far;
  return MAN.haze;
}

/** Dim a hex ink with distance, so the far wing sits behind the near one. */
function fade(hex, depth) {
  const f = Math.max(0.34, Math.min(1, 1 - depth / 88));
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  if (!m) return hex || '#c9d4de';
  const r = Math.round(parseInt(m[1], 16) * f);
  const g = Math.round(parseInt(m[2], 16) * f);
  const b = Math.round(parseInt(m[3], 16) * f);
  return `rgb(${r},${g},${b})`;
}

/**
 * DRAW THE FIELD into a W x H grid of CP437 cells. Pure: same field, same
 * camera, same size, same picture. `cells[y * W + x]` is null (open sky) or
 * `{ ch, ink }`. A depth buffer does the occlusion, so a company on the far
 * side of a ridge is behind the ridge.
 */
export function render(bf, cam, W, H) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = bf.g || GEOM.field;
  const look = planeLook(bf.arcana || (bf.scene && bf.scene.arcana));   // v8.30
  const ground = bf.ground || noiseGround(bf.seed);
  const nCells = w * h;
  const cells = new Array(nCells).fill(null);
  const zbuf = BATTLEOPT.optOn() ? new Float32Array(nCells) : new Array(nCells);
  zbuf.fill(Infinity);
  const plot = (sx, sy, depth, ch, ink) => {
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
    const k = sy * w + sx;
    if (depth >= zbuf[k]) return false;
    zbuf[k] = depth;
    cells[k] = { ch, ink };
    return true;
  };

  // --- THE GROUND, CAST RATHER THAN SPLATTED (V1244_GROUND_CELL_CACHE).
  // Static ground cells and zbuf are cached per quantized camera pose so a still
  // camera copies the baked terrain in <0.1ms instead of raymarching every frame.
  const foc = focalOf(cam, w, h);   // V1244_FOC_HOIST - needed by both ground raycast and unit marks below
  const useCache = BATTLEOPT.optOn();
  const courtF = bf.siege && bf.siege.foot && bf.siege.foot.closed ? bf.siege.foot : null;
  const gKey = useCache
    ? `${w}|${h}|${Math.round(cam.x * 100)}|${Math.round(cam.z * 100)}|${Math.round((cam.h || 0) * 100)}|${Math.round(cam.heading * 200)}|${Math.round(cam.pitch * 200)}|${Math.round((cam.zoom || 1) * 100)}|${g.relief}|${ground.steep ? 1 : 0}|${courtF ? 1 : 0}`
    : null;
  const gCache = useCache ? bf._groundCache : null;
  if (useCache && gCache && gCache.key === gKey && gCache.cells.length === nCells) {
    BATTLEOPT.noteGround(true);
    const gc = gCache.cells, gz = gCache.zbuf;
    for (let i = 0; i < nCells; i++) cells[i] = gc[i];
    zbuf.set(gz);
    if (gCache.fluids && gCache.fluids.length && ground.fluid) {
      const tFl = bf.tacticalTime || 0;
      for (let i = 0; i < gCache.fluids.length; i++) {
        const fl = gCache.fluids[i];
        const fc = fluidCell(ground.fluid, fl.X, fl.Z, tFl);
        cells[fl.k] = { ch: fc.ch, ink: fluidInk(fc.ink, fl.depth, fc.glow) };
      }
    }
  } else {
    if (useCache) BATTLEOPT.noteGround(false);
    const ch0 = Math.cos(cam.heading), sh0 = Math.sin(cam.heading);
    const cpi = Math.cos(cam.pitch), spi = Math.sin(cam.pitch);
    const fluids = useCache && ground.fluid ? [] : null;
    const hAt = ground.steep && ground.heightAt ? ground.heightAt : null;   // V1245_RAY_FAST
    const hScale = (g.relief || 1) / 26;
    const maxH = g.relief || 26;
    for (let sy = 0; sy < h; sy++) {
      const k = (h * EYE_ROW - sy) / foc.fy;       // up / depth for this row
      const den = k * cpi - spi;
      if (den >= -1e-6) continue;                  // at or above the horizon: sky
      const num = cpi + k * spi;
      for (let sx = 0; sx < w; sx++) {
        let y = g.relief * 0.5;
        let rz = 0, depth = 0, X = 0, Z = 0, ht = 0;
        let wet = false, timber = false, stone = false, mud = false, fall = false;   // V1168_ROCK_PAINT; V1169_SITE_READ
        let gKind = null, gRoad = false;   // V1187_FIELD_DETAIL
        let ok = false;
        const steepHit = ground.steep ? steepCell(bf, cam, sx, w, num, den, cpi, spi, ch0, sh0, foc.fx, hAt, hScale, maxH) : null;   // V1224_GLYPH_RAY / V1245_RAY_FAST
        if (steepHit) {
          X = steepHit.X; Z = steepHit.Z; rz = steepHit.rz; depth = steepHit.depth; y = steepHit.y;
          const sample = ground.at(X, Z);
          ht = Math.min(0.57, sample.lay != null ? sample.lay : sample.h);
          wet = sample.water; timber = sample.wood; stone = !!sample.rock; mud = !!sample.mire; fall = !!sample.drop;
          gKind = sample.kind || null; gRoad = !!sample.road; ok = true;
        }
        for (let pass = 0; pass < (ground.steep ? 0 : 3); pass++) {
          const dy = y - cam.h;
          rz = dy * num / den;
          if (!(rz > 0.6)) { ok = false; break; }
          depth = rz * cpi - dy * spi;
          if (depth > 105) { ok = false; break; }
          const rx = (sx - w / 2) * depth / foc.fx;
          X = cam.x + rx * ch0 + rz * sh0;
          Z = cam.z - rx * sh0 + rz * ch0;
          const sample = ground.at(X, Z);
          ht = sample.h;
          wet = sample.water; timber = sample.wood;
          stone = !!sample.rock; mud = !!sample.mire; fall = !!sample.drop;
          gKind = sample.kind || null; gRoad = !!sample.road;   // V1187_FIELD_DETAIL
          y = ht * g.relief;
          ok = true;
        }
        if (!ok) continue;
        if (stone && ground.steep && ((sx * 7 + sy * 13) % 3)) continue;
        if (stone) { plot(sx, sy, depth + 0.9, rockGlyph(X, Z, look.glyphs), siteInk('rock', ht, depth)); continue; }   // V1168_ROCK_PAINT
        if (fall) { plot(sx, sy, depth + 0.9, dropGlyph(X, Z, ht, timber, wet, look.glyphs), siteInk('drop', ht, depth)); continue; }   // V1169_SITE_READ
        if ((wet || ht < 0.17) && ground.fluid && !mud) {   // V1175_GEODESY — the plane's fluid, cycling with the field's clock
          const fc = fluidCell(ground.fluid, X, Z, bf.tacticalTime || 0);
          if (plot(sx, sy, depth + 0.9, fc.ch, fluidInk(fc.ink, depth, fc.glow)) && fluids) fluids.push({ k: sy * w + sx, X, Z, depth });
          continue;
        }
        let gch = groundGlyph(ht, timber, wet, look.glyphs);
        let gink = mud ? siteInk('mire', ht, depth) : groundInk(ht, depth, look);
        if (courtF && !wet && depth < 80 && footInside(courtF.outer.pts, X, bf.siege.s * Z)) { plot(sx, sy, depth + 0.9, '·', gink); continue; }
        if (depth < 60 && !wet) {
          const hsh = Math.imul((Math.round(X * 2) | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((Math.round(Z * 2) | 0), 40503);
          if (gRoad) { gch = '∙'; gink = fade('#9a8a6a', depth); }   // the road at last reads as a road
          else if (gKind === 'scrub' && ((hsh >>> 0) % 5 === 0)) gch = look.glyphs ? look.glyphs.wood : '♣';
          else if (gKind === 'plains' && ((hsh >>> 0) % 9 === 0)) gch = '∙';
          else if (gKind === 'sand' && ((hsh >>> 0) % 11 === 0)) gch = '°';
          else if (gKind === 'hills' && ((hsh >>> 0) % 7 === 0)) gch = '█';
          else if (gKind === 'forest' && ((hsh >>> 0) % 4 === 0)) gch = '░';   // clearings in the wood
        }
        plot(sx, sy, depth + 0.9, gch, gink);
      }
    }
    if (useCache) {
      const saveCells = new Array(nCells);
      for (let i = 0; i < nCells; i++) saveCells[i] = cells[i];
      bf._groundCache = { key: gKey, cells: saveCells, zbuf: new Float32Array(zbuf), fluids };
    }
  }

  // A man standing on a hummock must not be swallowed by the hummock. The
  // ground cast lands where the RAY hits the turf, and a rank standing in a
  // dip a pace beyond that lands behind it by a hair — which hid an entire
  // enemy line the first time this ran. Men, their dead and their arrows all
  // stand this much in front of the ground they stand on; a real ridge is
  // deeper than this and still hides what is behind it.
  const GIVE = 2.2;

  // --- WHAT THE LINES HAVE ALREADY LEFT BEHIND THEM.
  for (const c of bf.corpses) {
    const ht = ground.at(c.x, c.z).h;
    const p = project(c.x, ht * g.relief + 0.05, c.z, cam, w, h);
    if (!p) continue;
    plot(p.sx, p.sy, p.depth - GIVE * 0.6, MARK.corpse, fade(c.ink, p.depth));
  }

  // V1187_FIELD_DETAIL — crows over a strewn field: one bird to a while of dead,
  // circling on the field's own clock (deterministic, like everything here).
  if (bf.corpses.length >= 12) {
    const tBird = bf.tacticalTime || 0;
    for (let ci = 0; ci < bf.corpses.length; ci += 52) {
      const c = bf.corpses[ci];
      const ph = (ci * 0.37) % 6.28;
      const bx2 = c.x + Math.cos(tBird * 0.5 + ph) * 1.6, bz2 = c.z + Math.sin(tBird * 0.5 + ph) * 1.6;
      const bp = project(bx2, ground.at(bx2, bz2).h * g.relief + 2.3 + 0.4 * Math.sin(tBird + ph), bz2, cam, w, h);
      if (bp && bp.depth < 60) plot(bp.sx, bp.sy, bp.depth - GIVE * 0.4, (Math.floor(tBird * 2 + ph) % 2) ? '^' : '·', '#22262e');
    }
  }

  // --- THE MEN. Every mark is a FILE of the unit — or, at the close
  //     magnitude, one man — and a mark close enough to count covers more
  //     than one cell. Drawing it as a single character is why the first cut
  //     of this looked like scattered pepper rather than a line of battle.
  const fill = (sx, sy, cw, chh, depth, ch, ink, ink2, u, k) => {
    const x0 = sx - ((cw - 1) >> 1);
    const fig = u && u.fig;
    const kind = fig && (fig.kind | 0);
    const weaponCh = (kind === 0) ? MARK.slash : (kind === 1 || kind === 5) ? MARK.slash : (fig && fig.ranged) ? MARK.shot : MARK.dash;
    for (let a = 0; a < cw; a++) {
      // v9.28 — the top of the mark wears the livery's second tincture: a
      // tabard over the coat, the way a file in livery actually reads.
      // v10.74 — articulated anatomy in CP437 when near: helm/captain top, weapon mid, legs bottom
      for (let b = 0; b < chh; b++) {
        let glyph = ch;
        let cellInk = (ink2 && b === chh - 1) ? ink2 : ink;
        if (u && !u.broken && depth < 28 && chh >= 2) {
          const lgear = fig && fig.levyGear;
          const lmark = lgear && LEVYPEOPLE.glyphMark(levyMark(lgear, levySpeck(lgear, k, u.files)), u, k);   // V1237_LEVY_PEOPLE
          if (lmark) {
            if (b === chh - 1) { glyph = lmark.head; cellInk = lmark.headInk ? fade(lmark.headInk, depth) : ink; }
            else if (lmark.buckle && b === Math.max(0, chh - 2) && a === (cw >> 1)) { glyph = lmark.buckle; cellInk = fade(lmark.buckleInk, depth); }
            else if (b === 1 && chh >= 3 && a === (u.side === 'left' ? cw - 1 : 0)) {
              const flashed = weaponGlyph(u, k, bf, weaponCh);
              glyph = flashed === '}' ? flashed : lmark.weapon;
            }
            else if (b === 0) { glyph = legGlyph(u, k, a, cw, bf); }
          } else if (b === chh - 1) { glyph = (k === 0) ? MARK.captain : MARK.helm; cellInk = ink2 || ink; }
          else if (b === 1 && chh >= 3 && a === (u.side === 'left' ? cw - 1 : 0)) { glyph = weaponGlyph(u, k, bf, weaponCh); }
          else if (b === 0) { glyph = legGlyph(u, k, a, cw, bf); }   // v10.88 — the field moves: legs stride
        }
        plot(x0 + a, sy - b, depth, glyph, cellInk);
      }
    }
  };
  for (const u of bf.units) {
    let head = null;
    const air = SKY.skyOn() ? MOUNTTRAITS.altitudeOf(u, bf.tacticalTime || 0) : 0;   // V1229_GLYPH_AIR - a company in the air is drawn in the air
    for (let k = 0; k < u.marks; k++) {
      if (air > 0) break;   // V1229_GLYPH_AIR2 - SEEN: lifted glyph-men floated 1.6x above the canvas's riders; the canvas draws a flyer, the glyph layer only its standard
      const o = markOffset(u, k);
      const mx = (u.vx != null ? u.vx : u.ax) + o.ox;   // v10.88 — the field moves: drawn where it has walked to
      const mz = (u.vz != null ? u.vz : u.az) + o.oz;
      // The press churns. A fixed hash on the tick keeps it deterministic.
      const churn = bf.closing > 0.6 && !u.broken
        ? (hash2(k * 13 + (bf.tick / 7 | 0), u.i + (u.side === 'left' ? 3 : 9), bf.seed) - 0.5)
          * g.file * 0.4
        : 0;
      const ht = ground.at(mx, mz).h * g.relief;
      const foot = project(mx + churn, ht + 0.06 + air, mz, cam, w, h);   // V1229_GLYPH_AIR
      if (!foot) continue;
      const cw = Math.max(1, Math.round(g.manW * NESTFIG.widthOf(u) * LEVYPEOPLE.markWidth(u, k) * foc.fx / foot.depth));   // V1192_NEST_FIGURES
      const chh = Math.max(1, Math.round(g.manH * NESTFIG.scaleOf(u) * LEVYPEOPLE.markScale(u, k) * foc.fy / foot.depth));   // V1237_LEVY_PEOPLE
      const liv = u.livery || { primary: u.color, secondary: u.color };
      const lgear = u.fig && u.fig.levyGear;
      const lspeck = !!(lgear && levySpeck(lgear, k, u.files));
      const lmark = lgear && LEVYPEOPLE.glyphMark(levyMark(lgear, lspeck), u, k);   // V1237_LEVY_PEOPLE
      const mainInk = u.broken ? '#7f8a96'
        : (lmark ? ((lspeck && chh <= 1) ? lmark.buckleInk : lmark.body)
        : ((chh <= 1 && cw <= 1 && (k % 3 === 2)) ? (liv.secondary || u.color) : (liv.primary || u.color)));
      // V1187_FIELD_DETAIL — dust at marching feet, file leaders only
      if (!air && (u.speedShown || 0) > 0.15 && !u.broken && foot.depth < 55   /* V1229_GLYPH_AIR - no dust off a flyer's feet */ && (k % Math.max(1, u.files || 1)) === 0
        && hash2(k, (bf.tick / 7 | 0) + u.i, bf.seed) > 0.45) plot(foot.sx, foot.sy, foot.depth - GIVE * 0.5, '░', fade('#9a8a6a', foot.depth));
      fill(foot.sx, foot.sy, cw, chh, foot.depth - GIVE,
        u.broken ? MARK.routed : manGlyph(foot.depth),
        fade(mainInk, foot.depth),
        u.broken ? null : fade(lmark ? lmark.body : (liv.secondary || u.color), foot.depth),
        u, k);
      if (!head || foot.depth < head.depth) {
        head = { sx: foot.sx, sy: foot.sy - chh, depth: foot.depth };
      }
    }
    if (u.marks <= 0) continue;
    if (g.banner && !u._colourTaken) {   // V1231_COLOUR_TAKEN
      // The standard. A pole and the wing's own glyph over the front rank —
      // the one thing on the field you can still find at sixty paces.
      // v9.28 — and the cloth itself: near enough to read, the standard is a
      // small square in the house's livery pattern (per pale, per fess,
      // quarterly, a bend), never side-gold or side-silver. Every wing flies
      // its own house's cloth, allies included; the commander's full coat
      // is painted over this by the canvas layer.
      const bx = (u.vx != null ? u.vx : u.ax), bz = (u.vz != null ? u.vz : u.az) + u.dir * 0.9;
      const bh = ground.at(bx, bz).h * g.relief + (SKY.skyOn() ? MOUNTTRAITS.altitudeOf(u, bf.tacticalTime || 0) : 0);   // V1229_GLYPH_AIR - the standard flies with its company
      const base = project(bx, bh + 0.2, bz, cam, w, h);
      const top = project(bx, bh + 2.9, bz, cam, w, h);
      const livB = (u.regalia && u.regalia.livery) || u.livery || { primary: u.color, secondary: u.color, pattern: 'plain' };
      const ink = fade(u.broken ? '#7f8a96' : (livB.primary || u.color), base ? base.depth : 20);
      const ink2 = fade(u.broken ? '#7f8a96' : (livB.secondary || u.color), base ? base.depth : 20);
      if (base && top && u.fig && u.fig.levyGear) {   // V1165_LEVY_BLING — a hay pole, and one brass nail when the house could spare it
        const mark = levyMark(u.fig.levyGear, true);
        const cloth = fade(u.broken ? '#7f8a96' : mark.body, base.depth);
        for (let sy = top.sy + 1; sy <= base.sy; sy++) {
          plot(base.sx, sy, base.depth - GIVE - 0.25, MARK.pole, fade('#d8c9a8', base.depth));
        }
        plot(top.sx, top.sy, top.depth - GIVE - 0.25, u.glyph, cloth);
        if (mark.buckle && !u.broken) plot(base.sx, top.sy - 1, top.depth - GIVE - 0.28, mark.buckle, fade(mark.buckleInk, top.depth));
      } else if (base && top) {
        for (let sy = top.sy + 1; sy <= base.sy; sy++) {
          plot(base.sx, sy, base.depth - GIVE - 0.25, MARK.pole, fade('#d8c9a8', base.depth));
        }
        // v11.20 — War Regalia & Standards: Commander's Sun/Crest and Flank Standards atop the pole
        if (u.regalia && u.regalia.crest && !u.broken) {
          const crestGlyph = cp(u.regalia.crest, MARK.crest);
          const crestInk = u.isCommander ? fade('#ffd76a', top.depth) : ink;
          plot(base.sx, top.sy - 1, top.depth - GIVE - 0.28, crestGlyph, crestInk);
        }
        const fw = Math.max(1, Math.min(4, Math.round(34 / Math.max(8, base.depth))));
        if (fw <= 1) {
          plot(top.sx, top.sy, top.depth - GIVE - 0.25, u.glyph, ink);
        } else {
          const dx = u.side === 'left' ? 1 : -1;
          const isSec = (fx, fy) => {
            switch (livB.pattern) {
              case 'pale': return fx >= (fw >> 1);
              case 'fess': return fy >= (fw >> 1);
              case 'quarter': return (fx >= (fw >> 1)) !== (fy >= (fw >> 1));
              case 'bend': return fx + fy >= fw - 1;
              case 'check': return ((fx + fy) % 2) === 1;
              default: return false;
            }
          };
          const mid = (fw - 1) / 2;
          for (let fy = 0; fy < fw; fy++) {
            for (let fx = 0; fx < fw; fx++) {
              const sec = isSec(fx, fy);
              const centre = fw >= 3 && Math.abs(fx - mid) < 0.6 && Math.abs(fy - mid) < 0.6;
              plot(base.sx + dx * (1 + fx), top.sy + fy, top.depth - GIVE - 0.25,
                centre ? u.glyph : MAN.near, sec ? ink2 : ink);
            }
          }
        }
        plot(base.sx, base.sy, base.depth - GIVE - 0.3, MARK.captain, ink);
      }
    } else if (head) {
      // At the close magnitude a man carries no banner — he carries his own
      // glyph, over his own head, which is how the column has always been
      // read. The magus is still a `w` and the serjeant still an `o`.
      if (u.regalia && u.regalia.crest && !u.broken && u.isCommander) {
        plot(head.sx, head.sy - 1, head.depth - GIVE - 0.28, MARK.regalia, fade('#ffd76a', head.depth));
      }
      plot(head.sx, head.sy, head.depth - GIVE - 0.25,
        u.broken ? MARK.routed : u.glyph, fade(u.color, head.depth));
    }
  }

  // --- THE VOLLEY, mid-air. It is the only thing allowed to draw over men:
  //     an arrow you cannot see is an arrow that did not happen.
  //     v9.28 — styled as the roguelike's shots are (spawnFlight): a lobbed
  //     round turns along its parabola and drags a ground shadow; a wand's
  //     bolt is a straight contiguous beam with a flare where it lands.
  const tAll = ((bf.tick % 30) / 30) * 0.8 + 0.1;
  const orientGlyph = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) * 2 ? '─'
    : Math.abs(dy) >= Math.abs(dx) * 2 ? '│' : ((dx > 0) === (dy > 0) ? '\\' : '/'));
  for (const fl of bf.flights.concat(bf.volleys || [])) {
    // v10.88 — the field moves: a volley flies on its own clock; a planned round's flights share one
    const t = fl.life ? Math.max(0.02, Math.min(0.98, ((bf.tacticalTime || 0) - fl.born) / fl.life)) : tAll;
    if (fl.life && (bf.tacticalTime || 0) < fl.born) continue;
    if (fl.style === 'beam') {
      let prev = null;
      for (let n = 0; n <= 10; n++) {
        const tt = n / 10;
        const fx = fl.x0 + (fl.x1 - fl.x0) * tt;
        const fz = fl.z0 + (fl.z1 - fl.z0) * tt;
        const p = project(fx, ground.at(fx, fz).h * g.relief + g.manH, fz, cam, w, h);
        if (!p) continue;
        const ch = prev ? orientGlyph(p.sx - prev.sx, p.sy - prev.sy) : (fl.kind === 'rod' ? MARK.wave : MARK.beam);
        plot(p.sx, p.sy, Math.max(0.05, p.depth - GIVE - 1.2), ch, fade(fl.ink, p.depth));
        prev = p;
      }
      if (prev) plot(prev.sx, prev.sy, Math.max(0.05, prev.depth - GIVE - 1.3), fl.kind === 'rod' ? MARK.spark : MARK.shot, fade(fl.ink, prev.depth));
      continue;
    }
    const arcHeight = fl.kind === 'siege' ? g.relief * 3.0 : (fl.kind === 'dart' ? g.relief * 0.4 : g.relief * 1.5);
    for (let n = 0; n < 4; n++) {
      const tt = Math.max(0.03, Math.min(0.97, t - n * 0.07));
      const fx = fl.x0 + (fl.x1 - fl.x0) * tt;
      const fz = fl.z0 + (fl.z1 - fl.z0) * tt;
      const arc = Math.sin(tt * Math.PI) * arcHeight;
      const baseH = fl.y0 != null ? (fl.y0 * (1 - tt) + g.manH * tt) : g.manH;   // V1246_TAIL_TIP - elevated tail-tip start
      const p = project(fx, ground.at(fx, fz).h * g.relief + baseH + arc,
        fz, cam, w, h);
      if (!p) continue;
      let headCh = fl.glyph;
      if (fl.naphtha) {
        headCh = (fl.kind === 'vitriol_grenado' ? MARK.bomb : (fl.kind === 'void_naphtha' ? MARK.cask : MARK.pot));
      } else if (fl.kind === 'fire_arrow') headCh = n === 0 ? MARK.shot : MARK.trail;
      else if (fl.kind === 'siege') headCh = n === 0 ? MARK.boulder : MARK.boulderSm;
      else if (fl.kind === 'shot') headCh = n === 0 ? MARK.bullet : MARK.trail;
      else if (fl.kind === 'dart') headCh = MARK.dash;
      else if (fl.kind === 'javelin') headCh = n % 2 === 0 ? MARK.slash : MARK.bslash;
      else if (n === 0) {
        const pt = Math.max(0.01, tt - 0.04);
        const px2 = fl.x0 + (fl.x1 - fl.x0) * pt;
        const pz2 = fl.z0 + (fl.z1 - fl.z0) * pt;
        const pp = project(px2, ground.at(px2, pz2).h * g.relief + g.manH
          + Math.sin(pt * Math.PI) * arcHeight, pz2, cam, w, h);
        if (pp && (pp.sx !== p.sx || pp.sy !== p.sy)) headCh = orientGlyph(p.sx - pp.sx, p.sy - pp.sy);
      }
      // The shadow the round drags across the turf under it.
      if (n === 0) {
        const sh = project(fx, ground.at(fx, fz).h * g.relief + 0.06, fz, cam, w, h);
        if (sh) plot(sh.sx, sh.sy, sh.depth - GIVE * 0.5, (fl.kind === 'siege' || fl.naphtha) ? MARK.corpse : MARK.trail, fade('#22262e', sh.depth));
      }
      const flightInk = fl.fire ? (n === 0 ? (fl.ink || '#ff5522') : '#ffaa33') : fl.ink;
      plot(p.sx, p.sy, Math.max(0.05, p.depth - GIVE - 1.2),
        n === 0 ? headCh : (fl.naphtha ? (n === 1 ? MARK.spark : MARK.trail) : (fl.fire ? MARK.trail : MARK.trail)), fade(flightInk, p.depth));
    }
    // v10.88 — a stone from an engine throws dust where it falls
    if (fl.kind === 'siege' && fl.life && t > 0.88) {
      const hitP = project(fl.x1, ground.at(fl.x1, fl.z1).h * g.relief + 0.1, fl.z1, cam, w, h);
      if (hitP) {
        plot(hitP.sx, hitP.sy, Math.max(0.05, hitP.depth - GIVE - 1.4), MARK.spark, fade('#d8c9a8', hitP.depth));
        plot(hitP.sx - 1, hitP.sy, Math.max(0.05, hitP.depth - GIVE - 1.4), MARK.corpse, fade('#9a8a6a', hitP.depth));
        plot(hitP.sx + 1, hitP.sy, Math.max(0.05, hitP.depth - GIVE - 1.4), MARK.corpse, fade('#9a8a6a', hitP.depth));
      }
    }
    // Terminal explosive detonation on the field
    if ((fl.naphtha || fl.wildfire) && t > 0.50) {
      const destP = project(fl.x1, ground.at(fl.x1, fl.z1).h * g.relief + 0.12, fl.z1, cam, w, h);
      if (destP) {
        const ink = fl.wildfire ? '#7CFF6B' : fl.ink;
        plot(destP.sx, destP.sy, Math.max(0.05, destP.depth - GIVE - 1.4), MARK.spark, ink);
        plot(destP.sx - 1, destP.sy, Math.max(0.05, destP.depth - GIVE - 1.4), MARK.wave, ink);
        plot(destP.sx + 1, destP.sy, Math.max(0.05, destP.depth - GIVE - 1.4), MARK.wave, ink);
        if (fl.wildfire) {
          for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, -2], [2, 2]]) {
            plot(destP.sx + dx, destP.sy + dy, Math.max(0.05, destP.depth - GIVE - 1.5), MARK.spark, ink);
          }
        }
      }
    }
  }

  // v10.92 — fieldcraft: a manoeuvre's path, dotted, with its head
  for (const ar of bf.orderArrows || []) {
    const age = (bf.tacticalTime || 0) - ar.born;
    if (age < 0 || age > ar.life) continue;
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const x = ar.x0 + (ar.x1 - ar.x0) * t, z = ar.z0 + (ar.z1 - ar.z0) * t;
      const pp = project(x, ground.at(x, z).h * g.relief + 0.3, z, cam, w, h);
      if (!pp) continue;
      plot(pp.sx, pp.sy, Math.max(0.05, pp.depth - GIVE - 1.5), k === 10 ? '\u25ba' : MARK.trail, fade(ar.ink || '#ffd76a', pp.depth));
    }
  }
  // v10.90 — battlefield magic: each spell drawn where it lands, in its own shape
  for (const sm of bf.spellMarks || []) {
    const age = (bf.tacticalTime || 0) - sm.born;
    if (age < 0) continue;
    const landed = (bf.tacticalTime || 0) >= sm.land;
    if (!landed) {
      if (sm.tacticalAim) CASTERTACTICS.paintTacticalReticle(bf, sm, ground, g, cam, w, h, project, plot, fade);   // V1250_CASTER_TACTICS
      continue;
    }
    const lifeLeft = Math.max(0, 1 - (age - (sm.land - sm.born)) / Math.max(0.1, sm.life - (sm.land - sm.born)));
    const pts = [];
    if (sm.shape === 'line') {
      for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([sm.x0 + (sm.x - sm.x0) * t, sm.z0 + (sm.z - sm.z0) * t]); }
    } else {
      const r = sm.radius * (sm.shape === 'burst' ? Math.min(1, 0.4 + (1 - lifeLeft) * 1.2) : 1);
      const n = sm.shape === 'cloud' ? 14 : 18;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (sm.shape === 'cloud' ? age * 0.6 : 0);
        const rr = sm.shape === 'cloud' ? r * (0.5 + 0.5 * hash2(k, 3, bf.seed)) : r;
        pts.push([sm.x + Math.cos(a) * rr, sm.z + Math.sin(a) * rr]);
      }
      if (sm.shape === 'burst') pts.push([sm.x, sm.z]);
    }
    const glyph = cp(sm.glyph, MARK.spark);
    for (const [px, pz] of pts) {
      const pp = project(px, ground.at(px, pz).h * g.relief + 0.15, pz, cam, w, h);
      if (!pp) continue;
      plot(pp.sx, pp.sy, Math.max(0.05, pp.depth - GIVE - 1.3), lifeLeft > 0.5 ? glyph : MARK.trail, fade(sm.ink, pp.depth));
    }
  }

  // v11.21 — DXF Fortifications: sconces, braziers and palisade stakes
  const forts = fortifications(bf, cam, w, h);
  if (forts) {
    for (const sc of forts.sconces) {
      plot(sc.x, sc.y, Math.max(0.05, sc.depth - GIVE - 1.2), sc.glyph, sc.ink);
      plot(sc.x - 1, sc.y, Math.max(0.05, sc.depth - GIVE - 1.1), MARK.brazier, '#ff7722');
      plot(sc.x + 1, sc.y, Math.max(0.05, sc.depth - GIVE - 1.1), MARK.brazier, '#ff7722');
    }
    for (const l of forts.lines) {
      plot(l.x1, l.y1, Math.max(0.05, l.depth - GIVE - 1.1), MARK.stake, '#b8860b');
      plot(l.x2, l.y2, Math.max(0.05, l.depth - GIVE - 1.1), MARK.stockade, '#8a99a8');
    }
  }

  // V1151_SIEGE — the walls, the gate, the towers, the engines and the stones in the air
  if (bf.ground && bf.ground.locale && typeof bf.localeOverlay === 'function') {   // V1153_LOCALES — the roof, the void's edges, the dead shore
    try { for (const p of bf.localeOverlay(bf, cam, w, h)) plot(p.sx, p.sy, p.depth, p.ch, p.ink); } catch (_) { /* the field still draws */ }
  }
  if (bf.river && typeof bf.riverOverlay === 'function') {   // V1152_RIVER — the bridge, the ford, the ice, the slag, the tide
    try { for (const p of bf.riverOverlay(bf, cam, w, h)) plot(p.sx, p.sy, p.depth, p.ch, p.ink); } catch (_) { /* the field still draws */ }
  }
  if (bf.siege && typeof bf.siegeOverlay === 'function') {
    try { for (const p of bf.siegeOverlay(bf, cam, w, h)) plot(p.sx, p.sy, p.depth, p.ch, p.ink); } catch (_) { /* the field still draws */ }
  }
  if (bf.steadings && typeof bf.steadingsOverlay === 'function') {   // V1175_STEADINGS — the mill, the farm, the shrine
    try { for (const p of bf.steadingsOverlay(bf, cam, w, h)) plot(p.sx, p.sy, p.depth, p.ch, p.ink); } catch (_) { /* the field still draws */ }
  }
  if (typeof bf.fumesOverlay === 'function') {   // V1175_FUMES — the plane breathing, in its own inks
    try { for (const p of bf.fumesOverlay(bf, cam, w, h)) plot(p.sx, p.sy, p.depth, p.ch, p.ink); } catch (_) { /* the field still draws */ }
  }
  // v11.22 — Planar Atmospheric Weather & Shading
  const weather = weatherAtmosphere(bf, cam, w, h);
  if (weather && weather.particles) {
    for (const p of weather.particles) {
      plot(p.x, p.y, Math.max(0.05, p.depth - GIVE - 0.6), p.glyph, p.ink);
    }
  }

  return { W: w, H: h, cells };
}

// ---------------------------------------------------------------------------
// THE VECTOR LAYER — Battlezone, and the poster it turned into. v7.08.
//
// The character grid can carry depth but it cannot carry a LINE, and a line is
// what a 1980 vector cabinet drew the world with: a glowing wire mesh over the
// ground and a hard silhouette where the ground meets the sky. That look came
// back forty years later as the cover of every synthwave record ever pressed,
// which is the same picture with a sunset behind it — so one geometry serves
// both readings, and the painter decides whether it is phosphor green or a
// magenta grid running to a chrome horizon.
//
// PURE, and in CELL coordinates (fractional), so the caller multiplies by
// whatever cell size it is painting at. Nothing here knows about a canvas.
// ---------------------------------------------------------------------------

/**
 * WHERE EACH SIDE'S COMMANDER IS STANDING, in fractional cells.
 *
 * v7.08 — so the painter can plant a real battle flag over him: a square of
 * his own arms on a staff, which is how anybody on that field would find him.
 * The commander is the retinue if the house brought one — a lord's own, and
 * the only wing worth three of anything else — and otherwise the wing in the
 * centre of the line, which is where a general stands when he has no guard.
 */
export function commanders(bf, cam, W, H) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = bf.g || GEOM.field;
  const ground = bf.ground || noiseGround(bf.seed);
  const out = [];
  for (const side of ['left', 'right']) {
    const army = (side === 'left' ? bf.left : bf.right).filter((u) => u && u.marks > 0);
    if (!army.length) continue;
    let cmd = army.find((u) => u.fig && u.fig.kind === RETINUE_KIND && !u.reserve);
    if (!cmd) {
      const mid = army.reduce((a, u) => a + u.ax, 0) / army.length;
      cmd = army.reduce((best, u) => (!best || Math.abs(u.ax - mid) < Math.abs(best.ax - mid)
        ? u : best), null);
    }
    if (!cmd) continue;
    const bz = cmd.az + cmd.dir * 0.9;
    const bh = ground.at(cmd.ax, bz).h * g.relief;
    const base = project(cmd.ax, bh + 0.2, bz, cam, w, h);
    const top = project(cmd.ax, bh + 3.4, bz, cam, w, h);
    if (!base || !top) continue;
    const sc = bf && bf.scene;
    const fallbackArms = side === 'left' ? (sc && sc.armsA) : (sc && sc.armsB);
    out.push({
      side, x: base.sx, y: base.sy, topY: top.sy, depth: base.depth,
      broken: !!cmd.broken, i: cmd.i,
      standard: true,
      arms: (cmd.fig && cmd.fig.arms) || cmd.arms || fallbackArms || null, // v10.76 — authentic battle heraldry fallback
      name: (cmd.fig && cmd.fig.name) || cmd.name || (sc && (side === 'left' ? sc.nameA : sc.nameB)) || null,
    });
  }
  return out;
}

/**
 * WHERE EACH INDIVIDUAL MILITARY UNIT IS STANDING, in fractional cells.
 * v10.74 — so the painter can plant a real unit flag over each unit with their full coat of arms.
 */
export function unitFlags(bf, cam, W, H) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = bf.g || GEOM.field;
  const ground = bf.ground || noiseGround(bf.seed);
  const out = [];
  for (const side of ['left', 'right']) {
    const army = (side === 'left' ? bf.left : bf.right).filter((u) => u && u.marks > 0 && !u._colourTaken);   // V1231_COLOUR_TAKEN - a taken colour flies no more
    for (const u of army) {
      const bz = u.az + u.dir * 0.9;
      const bh = ground.at(u.ax, bz).h * g.relief;
      const base = project(u.ax, bh + 0.2, bz, cam, w, h);
      const top = project(u.ax, bh + 2.5, bz, cam, w, h);
      if (!base || !top) continue;
      const sc = bf && bf.scene;
      const uArms = (u.fig && u.fig.arms) || u.arms
        || (sc && sc.armsByName && u.fig && (sc.armsByName[u.fig.name] || sc.armsByName[u.fig.job]))
        || (sc && (side === 'left' ? sc.armsA : sc.armsB)) || null;
      out.push({
        side, x: base.sx, y: base.sy, topY: top.sy, depth: base.depth,
        broken: !!u.broken, i: u.i,
        standard: false,
        arms: uArms,
        name: (u.fig && u.fig.name) || u.name || null,
      });
    }
  }
  return out;
}

/** A lord's own — `battle.js` WING.retinue, named here so this file may ask. */
const RETINUE_KIND = 5;

/** Where the flat horizon falls, in fractional rows. */
export function horizonRow(cam, W, H) {
  const f = focalOf(cam, W, H);
  return H * EYE_ROW - f.fy * Math.tan(cam.pitch);
}

/**
 * THE WIRE MESH AND THE SKYLINE.
 *
 *   grid   lines of constant x and constant z, laid over the real ground, cut
 *          where they pass behind the camera or run out of the world
 *   ridge   the skyline: for each column of the screen, the highest thing the
 *          ground does along that ray — the vector cabinet's one bold stroke
 *   horizon the flat line the whole thing converges on
 *
 * `step` and `spacing` are in world units; the defaults are tuned so a great
 * field gets a mesh you can count and a skirmish gets a finer one.
 */
export function wireframe(bf, cam, W, H, opts = {}) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = bf.g || GEOM.field;
  const ground = bf.ground || noiseGround(bf.seed);
  const spacing = opts.spacing || g.lineZ / 5;
  const step = opts.step || Math.max(0.8, spacing * 0.5);
  const ex = g.extentX, ez = g.extentZ;
  const lift = 0.04;                    // the wire sits just proud of the turf
  const grid = [];

  const pt = (x, z) => {
    const p = project(x, ground.at(x, z).h * g.relief + lift, z, cam, w, h);
    if (!p) return null;
    // Keep a generous margin: a line that leaves the frame still has to be
    // drawn up to the edge or the mesh unravels at the sides.
    if (p.depth > 110) return null;
    return { x: p.sx, y: p.sy, depth: p.depth };
  };
  const runLine = (from, to, at) => {
    let run = [];
    for (let t = from; t <= to + 1e-6; t += step) {
      const p = pt(...at(t));
      if (!p) {
        if (run.length > 1) grid.push(run);
        run = [];
        continue;
      }
      run.push(p);
    }
    if (run.length > 1) grid.push(run);
  };
  for (let z = -ez; z <= ez + 1e-6; z += spacing) runLine(-ex, ex, (t) => [t, z]);
  for (let x = -ex; x <= ex + 1e-6; x += spacing) runLine(-ez, ez, (t) => [x, t]);

  // --- THE SKYLINE. March each screen column outward and keep the highest
  //     thing the ground does along it. This is the voxel-horizon walk, and
  //     it is what makes a ridge read as a ridge rather than as shading.
  const ridge = [];
  const foc = focalOf(cam, w, h);
  const ch0 = Math.cos(cam.heading), sh0 = Math.sin(cam.heading);
  const cols = Math.min(w, opts.ridgeCols || 96);
  for (let i = 0; i <= cols; i++) {
    const sx = (i / cols) * w;
    let best = null;
    for (let d = 2; d < 96; d += d < 20 ? 1.1 : 2.6) {
      // A ray at this column and this depth, in world terms.
      const rx = (sx - w / 2) * d / foc.fx;
      const X = cam.x + rx * ch0 + d * sh0;
      const Z = cam.z - rx * sh0 + d * ch0;
      if (Math.abs(X) > ex + 8 || Math.abs(Z) > ez + 8) continue;
      const p = project(X, ground.at(X, Z).h * g.relief + lift, Z, cam, w, h);
      if (!p) continue;
      if (!best || p.sy < best.y) best = { x: sx, y: p.sy, depth: p.depth };
    }
    if (best) ridge.push(best);
    else if (ridge.length > 1) break;
  }

  return { W: w, H: h, horizon: horizonRow(cam, w, h), grid, ridge };
}

/**
 * v11.21 — DXF Fortifications & Castle Sconces.
 * Generates standard DXF R12 ASCII string containing LINEs, CIRCLEs and POLYLINEs
 * representing procedural fortification layouts:
 * - 'palisade': timber stakes and breastwork curtain with sconce posts
 * - 'sconce': earthen sconce redoubt with corner braziers
 * - 'ravelin': triangular outwork and flanking salients
 * - 'bastion': five-point star bastion citadel with curtain walls & sconces
 */
export function generateFortificationDXF(type = 'palisade', width = 24, depth = 8) {
  const kind = String(type || 'palisade').toLowerCase();
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const lines = [];
  const circles = [];
  const polys = [];

  const addLine = (x1, y1, x2, y2) => lines.push({ x1, y1, x2, y2 });
  const addCircle = (cx, cy, r) => circles.push({ cx, cy, r });
  const addPoly = (verts) => polys.push(verts);

  if (kind === 'bastion') {
    // Star bastion: faceted salient angles, curtain lines and corner sconces
    const rOuter = hw * 0.9;
    const rInner = hw * 0.55;
    const starVerts = [];
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? rOuter : rInner;
      const vx = Math.round(Math.cos(ang) * rad * 10) / 10;
      const vy = Math.round(Math.sin(ang) * (rad * 0.45) * 10) / 10;
      starVerts.push([vx, vy]);
      if (i % 2 === 0) addCircle(vx, vy, 0.8);
    }
    starVerts.push(starVerts[0]);
    addPoly(starVerts);
    addLine(-hw * 0.4, 0, hw * 0.4, 0);
    addLine(0, -hd * 0.6, 0, hd * 0.6);
  } else if (kind === 'ravelin') {
    // Triangular outwork projecting forward
    const tip = [0, -hd * 1.2];
    const leftWing = [-hw * 0.6, 0];
    const rightWing = [hw * 0.6, 0];
    addPoly([leftWing, tip, rightWing, leftWing]);
    addLine(-hw * 0.8, hd * 0.5, hw * 0.8, hd * 0.5);
    addCircle(tip[0], tip[1], 0.7);
    addCircle(leftWing[0], leftWing[1], 0.5);
    addCircle(rightWing[0], rightWing[1], 0.5);
  } else if (kind === 'sconce') {
    // Earthen sconce: square redoubt with 4 corner braziers
    const sq = [
      [-hw * 0.5, -hd * 0.5],
      [hw * 0.5, -hd * 0.5],
      [hw * 0.5, hd * 0.5],
      [-hw * 0.5, hd * 0.5],
      [-hw * 0.5, -hd * 0.5]
    ];
    addPoly(sq);
    for (let i = 0; i < 4; i++) addCircle(sq[i][0], sq[i][1], 0.6);
    addLine(-hw * 0.7, -hd * 0.7, hw * 0.7, -hd * 0.7);
  } else {
    // Default 'palisade': timber barrier line with periodic stakes and flank sconces
    addLine(-hw, 0, hw, 0);
    const count = 7;
    for (let i = 0; i <= count; i++) {
      const px = -hw + (i / count) * (hw * 2);
      addLine(px, -0.6, px, 0.6);
    }
    addCircle(-hw, 0, 0.5);
    addCircle(hw, 0, 0.5);
  }

  // Serialize to standard DXF R12 ASCII format
  let out = '0\nSECTION\n2\nENTITIES\n';
  for (const l of lines) {
    out += `0\nLINE\n8\nFORTIFICATION\n10\n${l.x1.toFixed(2)}\n20\n${l.y1.toFixed(2)}\n11\n${l.x2.toFixed(2)}\n21\n${l.y2.toFixed(2)}\n`;
  }
  for (const c of circles) {
    out += `0\nCIRCLE\n8\nSCONCE\n10\n${c.cx.toFixed(2)}\n20\n${c.cy.toFixed(2)}\n40\n${c.r.toFixed(2)}\n`;
  }
  for (const p of polys) {
    out += '0\nPOLYLINE\n8\nRAMPART\n';
    for (const v of p) {
      out += `0\nVERTEX\n8\nRAMPART\n10\n${v[0].toFixed(2)}\n20\n${v[1].toFixed(2)}\n`;
    }
    out += '0\nSEQEND\n';
  }
  out += '0\nENDSEC\n0\nEOF\n';
  return out;
}

export function parseDXFGeometry(dxfSource) {
  if (typeof globalThis.decodeDXF === 'function') {
    return globalThis.decodeDXF(dxfSource);
  }
  if (typeof window !== 'undefined' && typeof window.decodeDXF === 'function') {
    return window.decodeDXF(dxfSource);
  }
  // Fail-soft fallback
  return { lines: [], circles: [], polys: [] };
}

export function fortifications(bf, cam, W, H, opts = {}) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = (bf && bf.g) || GEOM.field;
  const ground = (bf && bf.ground) || noiseGround(bf ? bf.seed : 0);
  const fortType = (bf && bf.fortification) || ((bf && bf.defending) ? 'palisade' : null);
  if (!fortType) return null;

  const width = opts.width || g.extentX * 0.9;
  const depth = opts.depth || g.lineZ * 0.4;
  const dxfStr = generateFortificationDXF(fortType, width, depth);
  const geom = parseDXFGeometry(dxfStr);

  const zOffset = opts.zOffset != null ? opts.zOffset : (bf.defendingSide === 'right' ? (g.lineZ * 0.5) : (-g.lineZ * 0.5));
  const lift = 0.2;

  const lines = [];
  for (const l of geom.lines) {
    const lx1 = Array.isArray(l) ? l[0] : l.x1;
    const ly1 = Array.isArray(l) ? l[1] : l.y1;
    const lx2 = Array.isArray(l) ? l[2] : l.x2;
    const ly2 = Array.isArray(l) ? l[3] : l.y2;
    const p1 = project(lx1, ground.at(lx1, ly1 + zOffset).h * g.relief + lift, ly1 + zOffset, cam, w, h);
    const p2 = project(lx2, ground.at(lx2, ly2 + zOffset).h * g.relief + lift, ly2 + zOffset, cam, w, h);
    if (p1 && p2) {
      lines.push({ x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy, depth: (p1.depth + p2.depth) * 0.5 });
    }
  }

  const sconces = [];
  for (const c of geom.circles) {
    const cx = Array.isArray(c) ? c[0] : c.cx;
    const cy = Array.isArray(c) ? c[1] : c.cy;
    const cr = Array.isArray(c) ? c[2] : c.r;
    const cz = cy + zOffset;
    const p = project(cx, ground.at(cx, cz).h * g.relief + lift + 1.2, cz, cam, w, h);
    if (p) {
      sconces.push({ x: p.sx, y: p.sy, r: cr, depth: p.depth, glyph: MARK.sconce, ink: '#ffaa33' });
    }
  }

  const polys = [];
  for (const poly of geom.polys) {
    const projectedPoly = [];
    for (const v of poly) {
      const vz = v[1] + zOffset;
      const p = project(v[0], ground.at(v[0], vz).h * g.relief + lift, vz, cam, w, h);
      if (p) projectedPoly.push({ x: p.sx, y: p.sy, depth: p.depth });
    }
    if (projectedPoly.length > 1) polys.push(projectedPoly);
  }

  return {
    kind: fortType,
    lines,
    sconces,
    polys,
    count: lines.length + sconces.length + polys.length,
  };
}

/**
 * v11.22 — Planar Atmospheric Weather & Retro Screen Palettes (SLD/SCR).
 *
 * Drives atmospheric weather particles and retro palette tinting:
 * - 'rime': blizzard hail, frost crystals, severe wind drift
 * - 'ember': ashfall, cinder sparks, thermal rising updraft
 * - 'umbra': gloam motes and void eddy wisps
 * - 'aether': lattice spark resonance
 * - 'verdure': grasswind pollen and heavy rain squalls
 */
export function weatherAtmosphere(bf, cam, W, H, opts = {}) {
  const w = Math.max(8, W | 0), h = Math.max(6, H | 0);
  const g = (bf && bf.g) || GEOM.field;
  const ground = (bf && bf.ground) || noiseGround(bf ? bf.seed : 0);
  const arcana = (bf && bf.scene && bf.scene.arcana) || (bf && bf.arcana) || 'verdure';
  const t = (bf && bf.tacticalTime) || 0;
  const count = opts.particles != null ? opts.particles : 24;

  const weatherConfig = {
    rime: { glyphs: ['*', '∙', '·', '°'], ink: '#c0e8ff', wind: [-1.4, 0.4], lift: 0.1, kind: 'blizzard' },
    ember: { glyphs: ['°', '∙', '·', '☼'], ink: '#ff7722', wind: [0.6, -0.8], lift: 0.2, kind: 'ashfall' },
    umbra: { glyphs: ['·', '░', '·', '∙'], ink: '#9b80d0', wind: [0.2, 0.2], lift: 0.15, kind: 'gloam' },
    aether: { glyphs: ['+', '*', '·', '∙'], ink: '#ffd76a', wind: [0.8, -0.3], lift: 0.3, kind: 'lattice' },
    verdure: { glyphs: ['/', '~', '·', '∙'], ink: '#8fd694', wind: [-0.9, 0.5], lift: 0.1, kind: 'rain' },
  }[arcana] || { glyphs: ['·', '∙'], ink: '#8fd694', wind: [0, 0], lift: 0.1, kind: 'clear' };

  const particles = [];
  const ex = g.extentX * 0.95;
  const ez = g.extentZ * 0.95;

  for (let i = 0; i < count; i++) {
    const seed = ((bf ? bf.seed : 17) + i * 31) >>> 0;
    const h0 = ((seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const h1 = (((seed ^ 0x5a5a5a5a) * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

    const baseX = -ex + h0 * (ex * 2);
    const baseZ = -ez + h1 * (ez * 2);

    const driftX = ((baseX + weatherConfig.wind[0] * t) % (ex * 2) + (ex * 3)) % (ex * 2) - ex;
    const driftZ = ((baseZ + weatherConfig.wind[1] * t) % (ez * 2) + (ez * 3)) % (ez * 2) - ez;

    const gh = ground.at(driftX, driftZ).h * g.relief + weatherConfig.lift + (h0 * 1.8);
    const p = project(driftX, gh, driftZ, cam, w, h);
    if (!p || p.sx < 0 || p.sx >= w || p.sy < 0 || p.sy >= h) continue;

    const gIdx = Math.floor((h0 * 7 + t * 2) % weatherConfig.glyphs.length);
    const glyph = weatherConfig.glyphs[gIdx];

    particles.push({
      x: p.sx,
      y: p.sy,
      depth: p.depth,
      glyph,
      ink: weatherConfig.ink,
      kind: weatherConfig.kind,
    });
  }

  return {
    arcana,
    kind: weatherConfig.kind,
    particles,
    count: particles.length,
  };
}

export function decodePlanarScreenSCR(scrBuf) {
  if (typeof globalThis.decodeSCR === 'function') {
    return globalThis.decodeSCR(scrBuf);
  }
  if (typeof window !== 'undefined' && typeof window.decodeSCR === 'function') {
    return window.decodeSCR(scrBuf);
  }
  const b = scrBuf instanceof Uint8Array ? scrBuf : new Uint8Array(scrBuf);
  if (b.length < 6912) return null;
  const w = 256, h = 192;
  const rgba = new Uint8ClampedArray(w * h * 4);
  return { width: w, height: h, rgba };
}

export function extractPaletteSLD(sldBuf) {
  if (typeof globalThis.parseSLD === 'function') {
    try {
      const dir = globalThis.parseSLD(sldBuf);
      if (dir && dir.groups) {
        return dir.groups.map((g) => ({ name: g.name, colors: g.colors, bpp: g.bpp }));
      }
    } catch (_) {}
  }
  return [];
}


/**
 * v9.28 — UNIT QUALIFICATION, TOTAL-WAR STYLE.
 *
 * Every unit on the field, qualified the way a battle screen qualifies it:
 * how many men it still has of how many it brought, what kind of troops
 * they are, in what formation, under whose livery, and whether it stands,
 * waits in reserve, or has broken. Pure: the painter draws these as the
 * unit cards; the harness asserts on them without a canvas.
 */
// v11.29 — THE TROOP TYPE A UNIT READS AS: its card's badge and edge, the
// figurine's weapon, and the missile it looses (shotOf). A muster job names
// it outright ("Crag-Scree Slinger", "Basalt Phalanx"); a plain wing falls
// back on its kind and formation. The person's NAME is never read: "Sir
// Bowen" is not an archer. Order matters, first match wins: "Siege
// Arbalestier" is a crossbow, "Ether-Wing Flyer Scout" a flyer not a horse.
const ARCHETYPES = [
  { id: 'sling',    re: /sling|bullet|\bshot\b/i,                    glyph: '∘', tint: '#b8c4cf', label: 'slingers' },
  { id: 'javelin',  re: /javelin|peltast|dart|corsair|skirmish/i,            glyph: '↗', tint: '#d7b98a', label: 'javelins' },
  { id: 'crossbow', re: /arbal|crossbow|\bbolt\b/i,                  glyph: '⊥', tint: '#a7b3bf', label: 'crossbows' },
  { id: 'archer',   re: /archer|\bbow|ranger|\barrow/i,               glyph: ')',      tint: '#8fd694', label: 'archers' },
  { id: 'magi',     re: /magi|mage|wand|staff|seer/i,                glyph: '✦', tint: '#66e0ff', label: 'battle magi' },
  { id: 'naphtha',  re: /naphtha|siphon|grenado|wildfire/i,          glyph: '♨', tint: '#ff7a3c', label: 'naphtha' },
  { id: 'flyers',   re: /flyer|soarer|aerie/i,                       glyph: '^',      tint: '#bfe9ff', label: 'flyers' },
  { id: 'pike',     re: /pike|phalanx|halberd|spear|billman/i,       glyph: '↑', tint: '#e8c268', label: 'pikes' },
  { id: 'pavise',   re: /pavis|shield|bracer|watcher/i,              glyph: '▮', tint: '#c9a86a', label: 'shield wall' },
  { id: 'horse',    re: /caval|lancer|cataphract|outrider|dragoon/i, glyph: '♞', tint: '#ff9d5c', label: 'horse' },
  { id: 'shock',    re: /sapper|reaver|breaker|maul|greatsword|flail|blade|shock/i, glyph: '†', tint: '#ff6b6b', label: 'shock foot' },
];
const ARCHETYPE_BY_ID = Object.fromEntries(ARCHETYPES.map((a) => [a.id, a]));
const ARCHETYPE_FOOT = { id: 'foot', glyph: '▪', tint: '#c9d4de', label: 'foot' };
const ARCHETYPE_SIEGE = { id: 'siege', glyph: '¤', tint: '#c9a86a', label: 'engines' };
const ARCHETYPE_LORD = { id: 'lord', glyph: '☼', tint: '#ffd76a', label: "lord's own" };

export function troopArchetype(fig) {
  const f = fig || {};
  const text = [f.job, typeof f.kind === 'string' ? f.kind : '', f.shot && f.shot.kind]
    .filter(Boolean).join(' ');
  for (const a of ARCHETYPES) if (a.re.test(text)) return a;
  // A plain wing: CARD_KINDS order (0 foot, 1 horse, 2 flyers, 3 siege,
  // 4 levy, 5 lord's own) and the FORMATIONS order above.
  const wing = (f.kind != null && typeof f.kind !== 'string') ? (f.kind | 0) : -1;
  const form = f.form != null ? (f.form | 0) : -1;
  if (wing === 1) return ARCHETYPE_BY_ID.horse;
  if (wing === 2) return ARCHETYPE_BY_ID.flyers;
  if (wing === 3) return ARCHETYPE_SIEGE;
  if (wing === 4) return ARCHETYPE_BY_ID.archer;   // the levy loose as bowmen (isShooter)
  if (wing === 5) return ARCHETYPE_LORD;
  if (form === 4) return ARCHETYPE_BY_ID.javelin;   // foot in loose order: skirmishers
  if (form === 3) return ARCHETYPE_BY_ID.pike;      // foot in square: the pike block
  return ARCHETYPE_FOOT;
}

const CARD_KINDS = ['foot', 'horse', 'flyers', 'siege', 'levy', "lord's own"];
const CARD_FORMS = ['line', 'column', 'wedge', 'square', 'loose order', 'reserve'];
export function unitCards(bf) {
  const card = (u) => {
    const fig = u.fig || {};
    const kind = (fig.kind != null && CARD_KINDS[fig.kind | 0]) || fig.job || fig.name || 'foot';
    const form = (fig.form != null && CARD_FORMS[fig.form | 0]) || '';
    const state = u.broken ? 'broken' : u.reserve ? 'in reserve' : u.relief ? 'relief' : '';
    const men = u.men | 0, men0 = u.men0 | 0;
    const stageLine = STAGE.cardOf(u);   // V1206_MONSTER_STAGE — the beasts that are there, not the regiment
    const text = stageLine || (`${kind}${fig.levyGear ? ' · ' + fig.levyGear.line : ''}${fig.schoolName ? ' · ' + fig.schoolName : ''}${form ? ' · ' + form : ''} · ${men.toLocaleString()}`   // V1156_FIELD_SCHOOLS — the card names the tradition
      + (men0 > men ? `/${men0.toLocaleString()}` : '') + (state ? ` · ${state}` : ''));
    const sc = bf && bf.scene;
    const cArms = (fig && fig.arms) || u.arms
      || (sc && sc.armsByName && (sc.armsByName[fig.name] || sc.armsByName[kind]))
      || (sc && (u.side === 'left' ? sc.armsA : sc.armsB)) || null;
    return {
      side: u.side, i: u.i, name: fig.name || kind, kind, form, men, men0,
      broken: !!u.broken, reserve: !!u.reserve, selected: !!u.selected,
      primary: (u.livery && u.livery.primary) || u.color,
      secondary: (u.livery && u.livery.secondary) || u.color,
      arms: cArms,
      text,
      arch: troopArchetype(fig),   // v11.29 — the card's badge and edge
      school: fig.school || null,   // V1156_FIELD_SCHOOLS
      unit: u,
    };
  };
  const side = (arr) => (arr || []).filter(Boolean).map(card);
  return { left: side(bf && bf.left), right: side(bf && bf.right) };
}

// ---------------------------------------------------------------------------
// v10.78 — MEDIEVAL: TOTAL WAR 1 TACTICAL BATTLE SIMULATION & CONTROL SUITE
// ---------------------------------------------------------------------------

/**
 * Continuous sub-round tactical advance: movement, melee engagement,
 * morale wavering, routing, and natural victory/defeat resolution.
 */
export function advanceTactical(bf, dt) {
  if (!bf || !bf.units) return bf;
  // V1241_FIELD_CLOCK. Orders and contact share a fixed simulation clock on the open field.
  // Siege and river controllers bracket each step themselves; their collision clock stays paired.
  if (bf.siege || bf.river) return tacticalStep(bf, dt);
  const frame = 1 / 60;
  const elapsed = Math.min(0.05, Math.max(0.001, dt || 0.016));
  bf._fieldRemainder = (bf._fieldRemainder || 0) + elapsed;
  while (bf._fieldRemainder + 1e-9 >= frame) {
    bf._fieldRemainder = Math.max(0, bf._fieldRemainder - frame);
    tacticalStep(bf, frame);
  }
  return bf;
}

function tacticalStep(bf, dt) {
  const g = bf.g;
  if (!bf.resolved) {
    const nowBrain = bf.tacticalTime || 0;
    if (bf._brainAt == null || nowBrain - bf._brainAt >= 0.45) {
      bf._brainAt = nowBrain;
      if (!(bf.siege && bf.siege.contingencyOn && !bf.siege.contingencyOn())) {   // V1226_FIXES4_BF
        TACTICS.thinkField(bf, 'right', bf.tacticsB != null ? bf.tacticsB : 45, nowBrain, approachImpact);
        TACTICS.thinkField(bf, 'left', bf.tacticsA != null ? bf.tacticsA : 45, nowBrain, approachImpact);
        SKYRUNS.steer(bf, 'right', nowBrain); SKYRUNS.steer(bf, 'left', nowBrain);   // V1243_SKY_RUNS
      }
    }
  }
  const timeStep = Math.min(0.05, Math.max(0.001, dt || 0.016));   // v10.95 — the field's clock keeps time on a fast screen
  bf.tick = (bf.tick || 0) + 1;
  bf.tacticalTime = (bf.tacticalTime || 0) + timeStep;
  if (bf.tossed && bf.tossed.length) BFX.tick(bf, bf.tacticalTime);   // V1210_BEAST_FX - sweep the landed
  if (bf.lesser && bf.lesser.length) BFX.sweepLesser(bf, bf.tacticalTime);   // V1210_TIER2

  glideField(bf, timeStep);   // v10.88 — the field moves: the picture walks to the line
  if (bf.resolved) return bf;
  const skyH = { kill: (uu, n) => killMarks(bf, uu, n), say: (k, t) => { const S = bf.siege; if (!S || !S.lines) return; if (k && S.said) { if (S.said[k]) return; S.said[k] = true; } S.lines.push(t); } };
  SKY.tick(bf, timeStep, skyH);
  SKYWORDS.tick(bf, timeStep, skyH);   // V1229_SKY_WORDS - before the field moves its companies, so a flinch slows this very step
  TERROR.tick(bf, timeStep, bf.tacticalTime || 0);   // V1230_SKY_TERROR - a crowd flat on the ground stays down; a scattering one is carried off
  rangedTick(bf, timeStep);   // v10.88 — the field moves: archers and engines loose on their clock
  casterTick(bf, timeStep);   // v10.90 — battlefield magic

  // 1. Process orders and update unit movement
  for (const u of bf.units) {
    if (u.broken || u.men <= 0) {
      u.inCombat = false;
      const fleeDir = -u.dir;
      const fleeSpeed = 5.6 * timeStep;
      u.az += fleeDir * fleeSpeed;
      u.heading = u.dir > 0 ? Math.PI : 0;
      continue;
    }

    if (u.order === 'withdraw') {
      u.inCombat = false;
      u.combatTarget = null;
      const retreatSpeed = (u.pace === 'run' ? 5.2 : 3.0) * timeStep;
      u.az -= retreatSpeed;
      u.heading = Math.PI;
      if (u.az < -g.extentZ - 4) {
        u.withdrawn = true;
      }
      continue;
    }

    if (u.orderMarker) {
      u.orderMarker.life = (u.orderMarker.life || 1) - timeStep * 1.5;
      if (u.orderMarker.life <= 0) u.orderMarker = null;
    }

    let destX = null, destZ = null;
    let isAttacking = false;
    // v10.91 — the battle waits deployed, A begins it: your orders sit on top of the auto fight.
    // An attack order lasts until its foe falls or breaks; a move order six seconds or until it arrives.
    {
      const key = `${u.order}:${u.targetX}:${u.targetZ}:${u.targetUnit ? u.targetUnit.i + u.targetUnit.side : ''}`;
      if (u._orderKey !== key) {
        u._orderKey = key; u._orderSince = bf.tacticalTime || 0;
        // V1168_ORDER_SPAN — a move lasts as long as its distance needs at a scramble's pace, never less than six seconds
        u._orderSpan = (u.order === 'move' && u.targetX != null && u.targetZ != null)
          // V1225_ORDER_SPAN_STEEP - MEASURED (v1168 gate 2 on the steep fort ground): a company sent 12 units round a wall's end climbed at
          // 0.6 units a second and its order ran out at 14 s, two thirds of the way. On steep ground a move may be a crawl up a face (0.18 of
          // the pace, on rock half that again): the span allows five seconds a unit. An order still ends the moment its company arrives.
          ? Math.max(6, Math.hypot(u.targetX - u.ax, u.targetZ - u.az) * (bf.ground && bf.ground.steep ? 5 : 1) + 2) : 6;
      }
      if (u.order === 'attack' && !TACTICS.activeCompany(u.targetUnit)) {
        TACTICS.finishAttack(u);
      } else if (u.order === 'move' && !u._siegeSteer && (bf.tacticalTime || 0) - (u._orderSince || 0) > (u._orderSpan || 6)) {   // V1168_ORDER_SPAN V1226_FIXES3_ORDER
        u.order = 'hold'; u.targetX = null; u.targetZ = null; u._orderKey = '';
      }
      // v10.92 — fieldcraft: a manoeuvre's move ends in its attack (the envelopment's rear blow)
      if (u.order === 'hold' && u.thenAttack) {
        const t = u.thenAttack; u.thenAttack = null;
        if (TACTICS.activeCompany(t)) { u.order = 'attack'; u.targetUnit = t; }
      }
    }

    if (u.order === 'move' && u.targetX != null && u.targetZ != null) {
      destX = u.targetX;
      destZ = u.targetZ;
    } else if (u.order === 'attack' && u.targetUnit && u.targetUnit.men > 0 && !u.targetUnit.broken) {
      destX = u.targetUnit.ax;
      destZ = u.targetUnit.az;
      isAttacking = true;
    } else if (!u.order || u.order === 'hold') {
      if ((u.side === 'right' || bf.autoAdvance) && (!SLOPES.holdsRidge(bf, u.side) || SLOPES.onPlateau(bf, u))) {   // V1217_SLOPES - the side on the ridge walks to its CREST and waits there for you to come up
        const foes = (u.side === 'left' ? bf.right : bf.left).filter(TACTICS.activeCompany);
        if (foes.length > 0) {
          let closest = foes[0], minD = Infinity;
          for (const f of foes) {
            const d = Math.hypot(f.ax - u.ax, f.az - u.az);
            if (d < minD) { minD = d; closest = f; }
          }
          if (minD > standOff(u, g)) {   // v10.88 — a shooter stops at its range
            destX = closest.ax;
            destZ = closest.az;
          }   // V1155_FIELD_WRAP_WITHDRAWN (and again in V1156_FRONTAGE_ADOPTED: with frontage it changed nothing) — a flanking wrap was tried here and measured: no change (0/16 -> 0/16) and sieges left undecided; it came out
        }
      }
    }

    if ((u._stageStillUntil || 0) > (bf.tacticalTime || 0)) { destX = null; destZ = null; }   // V1206_MONSTER_STAGE — a gaze holds the company
    if ((u._siegeWaitUntil || 0) > (bf.tacticalTime || 0)) { destX = null; destZ = null; }   // V1222_SIEGE_CONTINGENCY - a company waiting by the work at the wall stands
    if (destX != null && destZ != null && !u.inCombat) {
      const dx = destX - u.ax;
      const dz = destZ - u.az;
      const dist = Math.hypot(dx, dz);
      const stopDist = isAttacking ? Math.max(g.contact || 2.4, isShooter(u) ? standOff(u, g) * 0.9 : 0) : 0.4;
      if (dist > stopDist) {
        const targetHeading = Math.atan2(dx, dz);
        let diff = targetHeading - (u.heading || 0);
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        u.heading = (u.heading || 0) + diff * Math.min(1, timeStep * 8);

        // V1188_CONSUMMATE — poison fumes: standing in them is the slow (fumesAt, hooked by the game)
        if (typeof bf.fumesAt === 'function') { const F = bf.fumesAt(bf, u.ax, u.az); if (F && F.poison) u.slowUntil = Math.max(u.slowUntil || 0, (bf.tacticalTime || 0) + timeStep + 0.05); }
        const fatigueBefore = u.fatigue || 0;   // V1225_FATIGUE
        const moveSpeed = (u.pace === 'run' || isAttacking ? 4.8 : 2.4) * timeStep * slopeFactor(bf, u, targetHeading)
          * ((u.slowUntil || 0) > (bf.tacticalTime || 0) ? 0.5 : 1)   // v10.88 — the ground slows the climb; v10.90 — frost and thorns slow the march
          * FC.tire(u, timeStep, true, u.pace === 'run' || isAttacking);   // v10.92 — fieldcraft: running tires, a schiltron is slow
        u.ax += Math.sin(targetHeading) * moveSpeed;
        u.az += Math.cos(targetHeading) * moveSpeed;
        // V1225_FATIGUE - what tire() just added is the run's or the fight's; then the climb, a steep descent and heavy ground
        FATIGUE.account(u, fatigueBefore, u.pace === 'run' || isAttacking);
        FATIGUE.onMove(u, timeStep, u._grade || 0, u._groundPace == null ? 1 : u._groundPace, u.vigour);
      } else if (!isAttacking) {
        u.order = 'hold';
        u.targetX = null;
        u.targetZ = null;
      }
    }
  }

  // 2. Collision & Melee Clashing
  // V1156_FRONTAGE — the faces each company fights on this step, counted before any exchange
  const frontage = MELEE.model === 'frontage';
  if (frontage) {
    for (const u of bf.units) u._faces = 0;
    const reachF = (g.contact || 2.6) + 0.6;
    for (const a of bf.left) {
      if (a.broken || a.men <= 0) continue;
      for (const b of bf.right) {
        if (b.broken || b.men <= 0) continue;
        if (Math.hypot(a.ax - b.ax, a.az - b.az) <= reachF) { a._faces++; b._faces++; }
      }
    }
  }
  // V1169_HEAVIEST — a company's foe is the heaviest it touches this step (it was the last pairing in loop order),
  // and every foe it touches is kept for the morale of flank and rear (fieldcraft.moraleTick reads u._contacts)
  const touch = (u, f) => {
    if (u._contactTick !== bf.tick) { u._contactTick = bf.tick; u._contacts = []; u.combatTarget = f; }
    else if (!u.combatTarget || f.men > u.combatTarget.men) u.combatTarget = f;
    u._contacts.push(f);
  };
  for (const leftU of bf.left) {
    if (!TACTICS.activeCompany(leftU)) continue;
    for (const rightU of bf.right) {
      if (!TACTICS.activeCompany(rightU)) continue;
      const d = Math.hypot(leftU.ax - rightU.ax, leftU.az - rightU.az);
      const contactRange = (g.contact || 2.6) + 0.6;
      if (d <= contactRange && !(bf.siege && bf.siege.meleeBlocked && bf.siege.meleeBlocked(leftU, rightU)) && !SKY.overflies(leftU, rightU)) {
        leftU.inCombat = true;
        rightU.inCombat = true;
        touch(leftU, rightU);
        touch(rightU, leftU);

        leftU.clashTimer = (leftU.clashTimer || 0) + timeStep;
        rightU.clashTimer = (rightU.clashTimer || 0) + timeStep;

        // v10.92 — fieldcraft: flank and rear, the hill, the charge, spears, fatigue, broken ranks
        // V1156_FRONTAGE — the face's contact: the smaller of the two fronts that meet here (pairing: each company's own men0)
        const frontOf = (u) => (MELEE.depth ? Math.min(u.men0, 2 * u.men) : u.men) / Math.max(1, u._faces | 0);   // V1156_DEPTH
        const contactL = frontage ? Math.min(frontOf(leftU), frontOf(rightU)) : leftU.men0;
        const contactR = frontage ? contactL : rightU.men0;
        const leftLoss = (0.012 + (hash2(bf.tick, leftU.i, bf.seed) * 0.015)) * contactL * timeStep * FC.meleeFactor(bf, rightU, leftU);
        const rightLoss = (0.012 + (hash2(bf.tick, rightU.i + 13, bf.seed) * 0.015)) * contactR * timeStep * FC.meleeFactor(bf, leftU, rightU);

        // V1210_BEAST_FX - THE TOSS: when the partner is an Edge Beast the men it kills leave airborne (same count; killMarks still kills)
        const lBeast = BFX.tosserOf(rightU), rBeast = BFX.tosserOf(leftU);   // V1243_TOSS_SQUAD - a squad that throws throws too
        if (lBeast) BFX.flingMarks(bf, leftU, carryLoss(leftU, leftLoss * MELEE_PACE), rightU, killMarks);
        else killMarks(bf, leftU, carryLoss(leftU, leftLoss * MELEE_PACE));     // v10.95 — the melee carries its fraction; the melee's pace
        if (rBeast) BFX.flingMarks(bf, rightU, carryLoss(rightU, rightLoss * MELEE_PACE), leftU, killMarks);
        else killMarks(bf, rightU, carryLoss(rightU, rightLoss * MELEE_PACE));
        if (!lBeast && !rBeast) { BFX.noteContact(bf, leftU, rightU, bf.tacticalTime || 0); BFX.noteContact(bf, rightU, leftU, bf.tacticalTime || 0); }   // V1210_TIER2 - a nest monster's contact beat

        if (!bf.sparks) bf.sparks = [];
        if (Math.random() < 0.28) {
          const midX = (leftU.ax + rightU.ax) * 0.5 + (Math.random() - 0.5) * 1.5;
          const midZ = (leftU.az + rightU.az) * 0.5 + (Math.random() - 0.5) * 1.5;
          bf.sparks.push({ wx: midX, wz: midZ, t: 0, life: 0.35, color: '#ffe66d' });
        }
      }
    }
  }

  // V1235_TAIL_STRIKE - after the melee, the tails: a second of the wing's own melee exchange (this very rate, factors and pace) times
  // the slap's or the sweep's share; the men it kills are thrown (tailstrike.js)
  {
    const frontOfT = (u) => (MELEE.depth ? Math.min(u.men0, 2 * u.men) : u.men) / Math.max(1, u._faces | 0);
    TAILSTRIKE.tick(bf, timeStep, {
      kill: (uu, n) => killMarks(bf, uu, carryLoss(uu, n)),
      perSecond: (a, f) => (0.012 + 0.015 * 0.5) * (frontage ? Math.min(frontOfT(a), frontOfT(f)) : f.men0) * FC.meleeFactor(bf, a, f) * MELEE_PACE,
      say: skyH.say,
    });
  }

  // Only a collision on this tick sustains a melee. A living opponent can have moved away or flown over.
  for (const u of bf.units) {
    if (u._contactTick !== bf.tick || !TACTICS.activeCompany(u)) u.combatTarget = null;
    else if (!TACTICS.activeCompany(u.combatTarget)) u.combatTarget = u._contacts.find(TACTICS.activeCompany) || null;
    u.inCombat = !!u.combatTarget;
  }

  // V1169_WHEEL — a company in the press turns to face its heaviest foe: a small one quickly, a great block slowly
  for (const u of bf.units) {
    if (!u.inCombat || !u.combatTarget || u.broken || u.men <= 0) continue;
    let diff = Math.atan2(u.combatTarget.ax - u.ax, u.combatTarget.az - u.az) - (u.heading || 0);
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const rate = Math.max(WHEEL.min, Math.min(WHEEL.max, WHEEL.rate / Math.sqrt(Math.max(1, u.men) / 100)));
    u.heading = (u.heading || 0) + Math.max(-rate * timeStep, Math.min(rate * timeStep, diff));
  }

  if (bf.sparks && bf.sparks.length) {
    for (let i = bf.sparks.length - 1; i >= 0; i--) {
      bf.sparks[i].t += timeStep;
      if (bf.sparks[i].t >= bf.sparks[i].life) bf.sparks.splice(i, 1);
    }
  }

  if (bf.rallyWaves && bf.rallyWaves.length) {
    for (let i = bf.rallyWaves.length - 1; i >= 0; i--) {
      const w = bf.rallyWaves[i];
      w.t += timeStep;
      w.r += (w.maxR / w.life) * timeStep;
      if (w.t >= w.life) bf.rallyWaves.splice(i, 1);
    }
  }

  // 3. Morale & Routing
  FC.moraleTick(bf, timeStep);   // v10.92 — fieldcraft: losses, flanks, the spreading rout, the general's standard
  for (const u of bf.units) {
    if (!u.broken && u.men0 > 0) {
      const frac = u.men / u.men0;
      // v11.20 — banner morale aura reduces rout threshold from 0.22 to 0.18 for units under the standard
      const routFloor = (u.bannerResolve || (u.regalia && u.regalia.aura)) ? 0.18 : 0.22;
      if (frac <= routFloor || (u.men0 > 54 && u.men <= 12) || (u.morale != null && u.morale < 0 && u.men0 > 1)) {
        u.broken = true;
        u.order = 'rout';
        u.inCombat = false;
        u.combatTarget = null;
      }
    }
  }

  // 4. Resolution
  const leftAlive = bf.left.filter((u) => !u.broken && !u.withdrawn && u.men > 0);
  const rightAlive = bf.right.filter((u) => !u.broken && !u.withdrawn && u.men > 0);

  if (leftAlive.length === 0 && rightAlive.length === 0) {
    bf.resolved = 'draw';
  } else if (rightAlive.length === 0) {
    bf.resolved = 'victory';
  } else if (leftAlive.length === 0) {
    const anyWithdrawn = bf.left.some((u) => u.withdrawn);
    bf.resolved = anyWithdrawn ? 'withdrawn' : 'defeat';
  }

  if (bf.resolved && !bf.outcome) {
    const menOf = (arr) => arr.reduce((n, u) => n + (u ? u.men : 0), 0);
    const men0Of = (arr) => arr.reduce((n, u) => n + (u ? u.men0 : 0), 0);
    const menA0 = men0Of(bf.left), menB0 = men0Of(bf.right);
    bf.outcome = { status: bf.resolved, ...fieldCount(bf), duration: bf.tacticalTime };   // V1192_WHOLE_MEN
  }

  return bf;
}

/**
 * V1192_WHOLE_MEN -- THE FIELD'S COUNT, IN WHOLE MEN. The melee carries
 * fractions of a man on u.men (carryLoss, and the siege's and the river's
 * shares), and that is right for the fight: but nobody reports 41.6 dead.
 * This is the one count every report reads -- the result dialogue, the
 * outcome record, and the Ledger's booking -- so they cannot disagree:
 * each company's standing men counted whole (a part of a man is not
 * standing), losses never below nought.
 */
export function fieldCount(bf) {
  const wholeMen = (value) => Math.max(0, Math.floor(Number(value) || 0));
  const sumOf = (units, key) => (units || []).reduce((total, unit) => total + (unit ? wholeMen(unit[key]) : 0), 0);
  const menA0 = sumOf(bf && bf.left, 'men0'), menB0 = sumOf(bf && bf.right, 'men0');
  return {
    menA0, menB0,
    lossA: Math.max(0, menA0 - sumOf(bf && bf.left, 'men')),
    lossB: Math.max(0, menB0 - sumOf(bf && bf.right, 'men')),
  };
}

export function selectUnit(bf, targetUnit, toggle = false) {
  if (!bf || !bf.left) return;
  for (const u of bf.left) {
    if (u === targetUnit) {
      u.selected = toggle ? !u.selected : true;
    } else if (!toggle) {
      u.selected = false;
    }
  }
}

export function boxSelectUnits(bf, cam, cols, rows, x0, y0, x1, y1, cellW, cellH, top) {
  if (!bf || !bf.left || !cam) return [];
  const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
  const selected = [];
  for (const u of bf.left) {
    if (u.broken || u.men <= 0) continue;
    const p = project(u.ax, 0, u.az, cam, cols, rows);
    if (!p) continue;
    const px = p.sx * cellW + cellW * 0.5;
    const py = top + (p.sy + 1) * cellH;
    if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
      u.selected = true;
      selected.push(u);
    } else {
      u.selected = false;
    }
  }
  return selected;
}

export function orderMove(bf, units, wx, wz) {
  const list = units || (bf && bf.left && bf.left.filter((u) => u.selected)) || [];
  for (const u of list) {
    if (u.broken || u.men <= 0) continue;
    TACTICS.clearApproach(u);
    u.order = 'move';
    u.targetX = wx;
    u.targetZ = wz;
    u.targetUnit = null;
    u.inCombat = false;
    u.orderMarker = { wx, wz, kind: 'move', life: 1.0 };
    u._playerOrder = true;   // V1161_ENGINE_ORDERS — the siege must not steer over a click
    u._siegeSteer = false;
    u._thenCross = null;     // V1161_RIVER_COURSE — the river reads the new destination
  }
}

export function orderAttack(bf, units, targetUnit) {
  if (!targetUnit) return;
  const list = units || (bf && bf.left && bf.left.filter((u) => u.selected)) || [];
  for (const u of list) {
    if (u.broken || u.men <= 0) continue;
    TACTICS.clearApproach(u);
    u.order = 'attack';
    u.targetUnit = targetUnit;
    u.targetX = targetUnit.ax;
    u.targetZ = targetUnit.az;
    u.orderMarker = { wx: targetUnit.ax, wz: targetUnit.az, kind: 'attack', life: 1.0 };
    u._playerOrder = true;   // V1161_ENGINE_ORDERS
    u._siegeSteer = false;
    u._thenCross = null;
  }
}

export function orderHalt(bf, units) {
  const list = units || (bf && bf.left && bf.left.filter((u) => u.selected)) || [];
  for (const u of list) {
    TACTICS.clearApproach(u);
    u.order = 'hold';
    u.targetX = null;
    u.targetZ = null;
    u.targetUnit = null;
    u.orderMarker = null;
    u._playerOrder = false;   // V1161_ENGINE_ORDERS
    u._siegeSteer = false;
    u._thenCross = null;
  }
}

export function togglePace(bf, units) {
  const list = units || (bf && bf.left && bf.left.filter((u) => u.selected)) || [];
  for (const u of list) {
    u.pace = (u.pace === 'run' ? 'walk' : 'run');
  }
}

export function rallyUnits(bf) {
  if (!bf || !bf.left) return 0;
  const cmd = bf.left[0];
  if (!cmd || cmd.men <= 0) return 0;
  if (!bf.rallyWaves) bf.rallyWaves = [];
  bf.rallyWaves.push({ wx: cmd.ax, wz: cmd.az, r: 1, maxR: 45, t: 0, life: 1.2 });
  let count = 0;
  for (const u of bf.left) {
    if (u.broken && u.men > 0 && !u.withdrawn) {
      u.broken = false;
      u.order = 'hold';
      u.targetX = null;
      u.targetZ = null;
      u.targetUnit = null;
      u.heading = 0;
      count++;
    }
  }
  return count;
}

export function withdrawUnits(bf, units) {
  if (!bf || !bf.left) return 0;
  const list = (units && units.length) ? units : bf.left.filter((u) => u.selected);
  const targetList = list.length ? list : bf.left;
  let count = 0;
  for (const u of targetList) {
    if (u.men <= 0 || u.withdrawn) continue;
    u.order = 'withdraw';
    u.inCombat = false;
    u.combatTarget = null;
    u.heading = Math.PI;
    count++;
  }
  return count;
}

export function autoresolveBattle(bf) {
  if (!bf || bf.resolved) return bf;
  const leftAlive = bf.left.filter((u) => !u.broken && !u.withdrawn && u.men > 0);
  const rightAlive = bf.right.filter((u) => !u.broken && !u.withdrawn && u.men > 0);
  const leftMen = leftAlive.reduce((s, u) => s + u.men, 0);
  const rightMen = rightAlive.reduce((s, u) => s + u.men, 0);

  if (leftMen <= 0 && rightMen <= 0) {
    bf.resolved = 'draw';
  } else if (rightMen <= 0) {
    bf.resolved = 'victory';
  } else if (leftMen <= 0) {
    bf.resolved = 'defeat';
  } else {
    const leftRatio = leftMen / (leftMen + rightMen);
    const roll = 0.5 + (hash2(bf.tick || 1, leftMen, bf.seed || 1) - 0.5) * 0.25;
    const playerWins = leftRatio >= roll;
    if (playerWins) {
      bf.resolved = 'victory';
      for (const r of bf.right) {
        killMarks(bf, r, Math.round(r.men * 0.75));
        r.broken = true;
        r.order = 'rout';
      }
      for (const l of bf.left) {
        const lossFrac = Math.max(0.05, Math.min(0.45, (1 - leftRatio) * 0.4));
        killMarks(bf, l, Math.round(l.men * lossFrac));
      }
    } else {
      bf.resolved = 'defeat';
      for (const l of bf.left) {
        killMarks(bf, l, Math.round(l.men * 0.75));
        l.broken = true;
        l.order = 'rout';
      }
      for (const r of bf.right) {
        const lossFrac = Math.max(0.05, Math.min(0.45, leftRatio * 0.4));
        killMarks(bf, r, Math.round(r.men * lossFrac));
      }
    }
  }

  const menOf = (arr) => arr.reduce((n, u) => n + (u ? u.men : 0), 0);
  const men0Of = (arr) => arr.reduce((n, u) => n + (u ? u.men0 : 0), 0);
  const menA0 = men0Of(bf.left), menB0 = men0Of(bf.right);
  bf.outcome = { status: bf.resolved, ...fieldCount(bf), duration: bf.tacticalTime, autoresolved: true };   // V1192_WHOLE_MEN
  return bf;
}

// ---------------------------------------------------------------------------
// THE CHECKS. Every one of these is a thing that was wrong once, or a thing
// the picture stops meaning anything without.
// ---------------------------------------------------------------------------

const FRAMES = [
  { beat: 0, closing: 0.2, strike: true, acts: [], shots: [], done: false },
  { beat: 1, closing: 0.5, strike: false,
    shots: [{ side: 'left', i: 1, glyph: '─', color: '#c9a86a' }],
    acts: [{ side: 'left', i: 0, kind: 'charge' }], done: false },
  { beat: 2, closing: 0.8, strike: true, shots: [],
    acts: [{ side: 'right', i: 0, kind: 'hold' }], done: false },
  { beat: 3, closing: 1, strike: false, shots: [], acts: [], done: true },
];

export function selfCheck() {
  const out = [];
  const fig = (men, glyph, extra) => Object.assign({
    glyph, color: '#ff8a3c', men, name: 'the line', kind: 0, form: 0,
  }, extra || {});

  // --- 1. IT IS A DOS PICTURE, OR IT IS NOTHING.
  for (const ch of PALETTE) {
    if (!inCp437(ch)) out.push(`glyph U+${ch.charCodeAt(0).toString(16)} is not in code page 437`);
  }
  if (CP437.length !== 256) out.push(`the code page has ${CP437.length} entries, not 256`);
  if (inCp437('✦')) out.push('the code page accepted a four-pointed star it never had');
  if (cp('✦', MARK.shot) !== MARK.shot) out.push('a non-CP437 shot glyph was not substituted');
  if (cp('Θ', MARK.shot) !== 'Θ') out.push('theta is CP437 (0xE9) and was substituted anyway');

  // --- 2. EVERY FIGHT GETS THE RIGHT MAGNITUDE, AND A CEREMONY GETS NONE.
  if (fieldGrade({ kind: 'parcel', scale: SCALE.company })) out.push('a ceremony was sent to the field');
  if (fieldGrade({ kind: 'column', scale: SCALE.man }) !== 'close') out.push('a column was refused the close field');
  if (fieldGrade({ kind: 'field', scale: SCALE.company }) !== 'field') out.push('a company field was refused the great field');
  if (fieldGrade({ kind: 'host', scale: SCALE.host }) !== 'field') out.push('a host was refused the great field');
  if (fieldGrade({ kind: 'war', scale: SCALE.war }) !== 'field') out.push('a war was refused the great field');
  if (fieldGrade({ kind: 'field', scale: SCALE.man })) out.push('a man-scale field slipped into the great magnitude');
  if (!(GEOM.close.lineZ < GEOM.field.lineZ) || !(GEOM.close.extentX < GEOM.field.extentX)) {
    out.push('the close magnitude is not smaller than the great one');
  }

  // --- 3. THE GROUND IS A PLACE, AND THE FIELD STANDS ON IT.
  //        The heightfield is `battleground.js`'s job now. What this file must
  //        prove is that it actually USES the ground it was handed — a
  //        renderer that quietly kept its own noise would look identical on
  //        every plane and nobody would ever see the difference.
  {
    const flat = { source: 'test', label: 'a parade ground', cx: 0, cy: 0,
      at: () => ({ h: 0.3, water: false, wood: false, road: false }) };
    const ridged = { source: 'test', label: 'a ridge', cx: 0, cy: 0,
      at: (x, z) => ({ h: z < -6 ? 0.95 : 0.3, water: false, wood: false, road: false }) };
    const sc0 = {
      kind: 'field', scale: SCALE.company, nameA: 'A', nameB: 'B', beats: 4,
      left: [{ glyph: '#', color: '#ff8a3c', men: 480 }],
      right: [{ glyph: 'T', color: '#8a9fc0', men: 480 }],
    };
    const noGround = makeField(sc0, 5);
    if (!noGround.ground || noGround.ground.source !== 'noise') {
      out.push('a field with no map under it did not fall back to invented turf');
    }
    const pFlat = render(makeField(sc0, 5, flat), defaultCam(sc0), 90, 30);
    const pRidge = render(makeField(sc0, 5, ridged), defaultCam(sc0), 90, 30);
    let differ = 0;
    for (let i = 0; i < pFlat.cells.length; i++) {
      const a1 = pFlat.cells[i], b1 = pRidge.cells[i];
      if ((!!a1) !== (!!b1) || (a1 && b1 && a1.ch !== b1.ch)) differ++;
    }
    if (differ < 20) out.push(`a ridge and a parade ground drew the same picture (${differ} cells apart)`);
    const wetGround = { source: 'test', label: 'a ford', cx: 0, cy: 0,
      at: () => ({ h: 0.5, water: true, wood: false, road: false }) };
    const pWet = render(makeField(sc0, 5, wetGround), defaultCam(sc0), 90, 30);
    if (!pWet.cells.some((c) => c && (c.ch === GROUND.water || c.ch === GROUND.wet))) {
      out.push('a battle fought across water drew no water');
    }
    const woodGround = { source: 'test', label: 'a wood', cx: 0, cy: 0,
      at: () => ({ h: 0.5, water: false, wood: true, road: false }) };
    const pWood = render(makeField(sc0, 5, woodGround), defaultCam(sc0), 90, 30);
    if (!pWood.cells.some((c) => c && c.ch === GROUND.wood)) {
      out.push('a battle fought in a wood drew no trees');
    }
  }

  // --- 4. PERSPECTIVE: NEARER IS LOWER ON THE SCREEN, AND WIDER APART.
  const cam = defaultCam({ kind: 'field', scale: SCALE.company });
  const a = project(0, 0, cam.z + 6, cam, 120, 40);
  const b = project(0, 0, cam.z + 26, cam, 120, 40);
  if (!a || !b) out.push('a point in front of the camera projected to nothing');
  else {
    if (!(a.sy > b.sy)) out.push('the nearer ground did not draw lower than the far ground');
    if (!(a.depth < b.depth)) out.push('the depth buffer has the field back to front');
    const aw = project(4, 0, cam.z + 6, cam, 120, 40);
    const bw = project(4, 0, cam.z + 26, cam, 120, 40);
    if (aw && bw && !(Math.abs(aw.sx - a.sx) > Math.abs(bw.sx - b.sx))) {
      out.push('the far line is not narrower than the near one — there is no perspective');
    }
  }
  if (project(0, 0, cam.z - 10, cam, 120, 40) !== null) {
    out.push('something behind the camera was drawn in front of it');
  }

  // --- 5. THE CONTROLS ARE THE CONTROLS, AND THEY CLAMP.
  const c2 = defaultCam({ kind: 'field', scale: SCALE.company });
  if (camKey(c2, 'Enter')) out.push('the camera swallowed a key that should advance the round');
  const z0 = c2.z;
  if (!camKey(c2, 'ArrowUp')) out.push('the camera would not ride forward');
  if (!(c2.z > z0)) out.push('riding forward did not close on the enemy line');
  const hd = c2.heading;
  if (!camKey(c2, 'ArrowLeft', true)) out.push('ctrl+arrow did not wheel the view');
  if (c2.heading === hd) out.push('the view did not wheel');
  for (let i = 0; i < 60; i++) camKey(c2, 'PageUp');
  if (c2.pitch < 0.15) out.push(`the tilt went past its stop: ${c2.pitch}`);
  for (let i = 0; i < 60; i++) camZoom(c2, 1);
  if (c2.zoom > 3.2) out.push(`the zoom went past its stop: ${c2.zoom}`);
  for (let i = 0; i < 200; i++) camKey(c2, 'ArrowUp');
  if (c2.z > c2.ext.z + 0.001) out.push('the camera rode off the field');
  camKey(c2, 'Home');
  if (c2.zoom !== 1 || c2.heading !== 0) out.push('Home did not put the camera back');

  // --- 6. A FIELD IS LAID OUT FACING, ACROSS A GAP.
  const scene = {
    kind: 'field', scale: SCALE.company, nameA: 'A', nameB: 'B', beats: 5,
    left: [fig(480, '#'), fig(240, '%'), fig(120, 'V', { reserve: true })],
    right: [fig(360, 'T'), fig(600, 'i')],
  };
  const bf = makeField(scene, 4242);
  if (bf.units.length !== 5) out.push(`${bf.units.length} units for five wings`);
  if (!bf.left.every((u) => u.az < 0) || !bf.right.every((u) => u.az > 0)) {
    out.push('the two lines are not facing each other across a gap');
  }
  if (bf.left.some((u) => u.marks < MARKS_MIN) || bf.units.some((u) => u.marks > MARKS_MAX)) {
    out.push('a unit drew a number of marks outside the readable band');
  }
  const res = bf.left.find((u) => u.reserve);
  if (!res || !(res.az < -GEOM.field.lineZ)) out.push('the reserve is not standing behind its own line');
  if (res && Math.abs(res.ax) >= Math.abs(bf.left[0].ax)) {
    out.push('the reserve stood out on a wing instead of behind the centre');
  }

  // --- 7. THEY CLOSE. THEY DO NOT RUN AWAY FROM EACH OTHER.
  //        This is the defect the flat cutaway carried: the gap GREW with the
  //        round, so every battle ended with the two sides sprinting for
  //        opposite edges. Distance means flight, and only that.
  {
    const bfc = makeField(scene, 5);
    let prevGap = Infinity;
    for (const f of FRAMES.slice(0, 3)) {
      advanceRound(bfc, f);
      const gap = Math.min(...bfc.right.map((u) => u.az))
        - Math.max(...bfc.left.map((u) => u.az));
      if (gap > prevGap) out.push('the two lines drew APART as the rounds passed');
      prevGap = gap;
    }
    if (!(prevGap < GEOM.field.lineZ)) out.push('three rounds in and the lines have not closed');
  }
  // A WAVERING WING RETRENCHES — the one honest way to open a gap.
  {
    const bfw = makeField(scene, 6);
    advanceRound(bfw, { beat: 1, closing: 0.6, strike: true, shots: [], acts: [], done: false });
    const steady = bfw.left[1].az;
    advanceRound(bfw, {
      beat: 2, closing: 0.6, strike: true, shots: [],
      acts: [{ side: 'left', i: 1, kind: 'waver' }], done: false,
    });
    if (!(bfw.left[1].az < steady)) out.push('a wavering wing did not give ground');
    if (!(bfw.left[0].az >= steady)) out.push('a steady wing gave ground beside the waverer');
  }

  // --- 8. A ROUND TAKES MEN OFF, NEVER PUTS THEM BACK, AND EVERY MARK THAT
  //        LEAVES A UNIT LIES ON THE GROUND. (The conservation law: the
  //        picture must not quietly lose men between the line and the turf.)
  const marks0 = bf.units.reduce((n, u) => n + u.marks, 0);
  let prevMen = bf.units.map((u) => u.men);
  for (const f of FRAMES) {
    advanceRound(bf, f);
    bf.units.forEach((u, i) => {
      if (u.men > prevMen[i]) out.push('a round RAISED a unit from the dead');
    });
    prevMen = bf.units.map((u) => u.men);
    const marksNow = bf.units.reduce((n, u) => n + u.marks, 0);
    if (bf.corpses.length !== marks0 - marksNow) {
      out.push(`${marks0 - marksNow} marks left the line and ${bf.corpses.length} lie on the ground`);
    }
    if (bf.units.some((u) => u.men < 0 || u.marks < 0)) out.push('a unit went negative');
  }
  if (!(bf.corpses.length > 0)) out.push('four rounds of a pitched battle killed nobody');
  if (!bf.broken) out.push('the last round broke neither line');
  const brokenSide = bf.broken === 'left' ? bf.left : bf.right;
  const heldSide = bf.broken === 'left' ? bf.right : bf.left;
  if (brokenSide.reduce((n, u) => n + u.men, 0) > heldSide.reduce((n, u) => n + u.men, 0)) {
    out.push('the side with MORE men left is the one that ran');
  }
  if (!brokenSide.every((u) => u.broken)) out.push('half a broken line stayed in the fight');
  if (bf.flights.length) out.push('a flight outlived the round that loosed it');

  // --- 9. THE CLOSE MAGNITUDE: ONE MARK IS ONE MAN, AND NOBODY DIES OF
  //        ATMOSPHERE. A retainer with a name is not killed off because the
  //        round read rough; only an explicit BREAK puts him down.
  {
    const col = {
      kind: 'column', scale: SCALE.man, nameA: 'your column', nameB: 'the host', beats: 4,
      left: [fig(0, '#'), fig(0, 'w'), fig(0, 'o')],
      right: [fig(0, 'k'), fig(0, '#'), fig(0, '#'), fig(0, 't')],
    };
    const cbf = makeField(col, 31);
    if (cbf.grade !== 'close') out.push('a column did not lay out at the close magnitude');
    if (cbf.units.some((u) => u.marks !== 1)) out.push('a man at the close magnitude drew more than one mark');
    advanceRound(cbf, FRAMES[0]);
    advanceRound(cbf, FRAMES[1]);
    advanceRound(cbf, FRAMES[2]);
    if (cbf.corpses.length) out.push('the close field killed a named man out of atmosphere');
    advanceRound(cbf, {
      beat: 3, closing: 1, strike: true, shots: [],
      acts: [{ side: 'left', i: 0, kind: 'break', against: 1 }], done: true,
    });
    if (cbf.corpses.length !== 1) out.push(`a break put ${cbf.corpses.length} men down, not one`);
    if (!cbf.right[1].down) out.push('the broken man is still standing');
    const cpic = render(cbf, defaultCam(col), 90, 30);
    let heads = 0;
    for (const c of cpic.cells) if (c && (c.ch === 'w' || c.ch === 'o' || c.ch === 't')) heads++;
    if (!heads) out.push('the close field drew no man under his own glyph');
  }

  // --- 9b. v9.28 — LIVERY ON THE MEN, STYLED FLIGHTS, QUALIFIED UNITS.
  {
    const scL = {
      kind: 'field', scale: SCALE.company, nameA: 'A', nameB: 'B', beats: 4,
      left: [{ glyph: '#', color: '#a92b32', men: 480, kind: 0, form: 0, name: 'foot',
        livery: { primary: '#a92b32', secondary: '#e8c268', pattern: 'pale' } }],
      right: [{ glyph: 'T', color: '#2a4d8f', men: 360, kind: 1, form: 2, name: 'horse',
        livery: { primary: '#2a4d8f', secondary: '#e6e9ee', pattern: 'fess' } }],
    };
    const bfL = makeField(scL, 7);
    const cards = unitCards(bfL);
    if (!cards.left.length || cards.left[0].men !== 480 || !/foot/.test(cards.left[0].text)
      || !/480/.test(cards.left[0].text)) out.push('a unit is not qualified with its men and kind');
    if (!/horse/.test(cards.right[0].text) || !/wedge/.test(cards.right[0].text)) {
      out.push('a unit card does not name its troop type and formation');
    }
    advanceRound(bfL, {
      beat: 1, closing: 0.4, strike: true, acts: [], done: false,
      shots: [{ side: 'left', i: 0, glyph: '-', color: '#66e0ff', kind: 'bolt', device: 'wand', style: 'beam' },
        { side: 'right', i: 0, glyph: '─', color: '#c9a86a', kind: 'loose', style: 'arc' }],
    });
    if (!bfL.flights.some((f) => f.style === 'beam')) out.push('a wand volley lost its beam style');
    if (!bfL.flights.some((f) => f.style === 'arc')) out.push('a lobbed volley lost its arc style');
    const picL = render(bfL, defaultCam(scL), 100, 36);
    const manInks = new Set();
    let flightCells = 0;
    for (const c of picL.cells) {
      if (!c) continue;
      if (c.ch === MAN.near || c.ch === MAN.mid || c.ch === MAN.far) manInks.add(c.ink);
      if (c.ch === '─' || c.ch === '│' || c.ch === '/' || c.ch === '\\') flightCells++;
    }
    if (manInks.size < 2) out.push('the livery second tincture never reaches the men');
    if (!flightCells) out.push('no oriented flight glyph reaches the field');
    const after = unitCards(bfL);
    if (after.left[0].men > cards.left[0].men) out.push('a unit card gained men in a round');
  }

  // --- 10. THE PICTURE FITS IN ITS FRAME, AND HAS SOMETHING IN IT.
  const bf2 = makeField(scene, 11);
  advanceRound(bf2, FRAMES[1]);
  const pic = render(bf2, defaultCam(scene), 100, 36);
  if (pic.cells.length !== 100 * 36) out.push('the picture is not the size it was asked for');
  let drawn = 0, bad = 0, men = 0;
  for (let i = 0; i < pic.cells.length; i++) {
    const c = pic.cells[i];
    if (!c) continue;
    drawn++;
    if (!inCp437(c.ch)) bad++;
    if (c.ch === MAN.near || c.ch === MAN.mid || c.ch === MAN.far) men++;
  }
  if (bad) out.push(`${bad} cells hold a glyph the IBM PC never had`);
  if (drawn < 200) out.push(`the field drew ${drawn} cells — that is not a battle`);
  if (!men) out.push('the field drew ground and no men');
  const again = render(bf2, defaultCam(scene), 100, 36);
  for (let i = 0; i < pic.cells.length; i++) {
    const x = pic.cells[i], y = again.cells[i];
    if ((!!x) !== (!!y) || (x && (x.ch !== y.ch || x.ink !== y.ink))) {
      out.push('the same field drew two different pictures');
      break;
    }
  }
  // Nothing draws outside the grid, at any camera the controls can reach.
  const wild = defaultCam(scene);
  wild.zoom = 3.2; wild.pitch = 0.15; wild.heading = 2.4; wild.x = 30; wild.z = 40;
  const pic2 = render(bf2, wild, 64, 24);
  if (pic2.cells.length !== 64 * 24) out.push('a wild camera changed the size of the frame');

  // v10.78 — MTW1 tactical checks: unproject, advanceTactical, unit orders
  {
    const tCam = defaultCam(scene);
    const pOrig = project(8, 0, 12, tCam, 100, 40);
    if (!pOrig) out.push('a point in front of camera failed to project');
    else {
      const up = unproject(pOrig.sx, pOrig.sy, tCam, 100, 40, 0);
      if (!up) out.push('unproject returned null for visible projected point');
      else if (Math.abs(up.wx - 8) > 1.2 || Math.abs(up.wz - 12) > 1.2) {
        out.push(`unproject deviated from original world coordinate: ${up.wx}, ${up.wz}`);
      }
    }
    const tbf = makeField(scene, 99);
    selectUnit(tbf, tbf.left[0], false);
    if (!tbf.left[0].selected) out.push('selectUnit did not select target unit');
    orderMove(tbf, null, 4.0, 5.0);
    if (tbf.left[0].order !== 'move' || tbf.left[0].targetX !== 4.0) out.push('orderMove failed to set move target');
    orderHalt(tbf, null);
    if (tbf.left[0].order !== 'hold' || tbf.left[0].targetX !== null) out.push('orderHalt failed to hold unit');
    togglePace(tbf, [tbf.left[0]]);
    if (tbf.left[0].pace !== 'run') out.push('togglePace did not switch to run');
    advanceTactical(tbf, 0.05);
    if (!(tbf.tacticalTime > 0)) out.push('advanceTactical did not advance tacticalTime');
    tbf.left[0].broken = true;
    const rCount = rallyUnits(tbf);
    if (rCount < 1 || tbf.left[0].broken) out.push('rallyUnits failed to rally broken unit');
    const wCount = withdrawUnits(tbf, [tbf.left[0]]);
    if (wCount < 1 || tbf.left[0].order !== 'withdraw') out.push('withdrawUnits failed to set withdraw order');
    autoresolveBattle(tbf);
    if (!tbf.resolved) out.push('autoresolveBattle failed to resolve battle');
    // v11.20 — War Regalia & Standards
    if (!tbf.left[0].regalia || !tbf.left[0].regalia.crest) out.push('commander unit missing war regalia crest');
    if (!tbf.left[0].bannerResolve) out.push('commander unit missing bannerResolve aura');
  }

  // v9.98 — WP8: the corona breathes and the second moon sets (and rises again)
  {
    const a = skyMotion('ember', 0), b = skyMotion('ember', 0.5);
    if (!a || a.reach.length !== 11 || a.reach.every((v, i) => v === b.reach[i])) out.push('the Ember corona does not move');
    const m0 = skyMotion('halo', 0), m1 = skyMotion('halo', MOON_PERIOD * 0.95), m2 = skyMotion('halo', MOON_PERIOD);
    if (!m0 || !m0.up || m1.up || !m2.up || m1.lift >= 0) out.push('the Rime\'s second moon does not set and rise');
    if (skyMotion('sun', 3) !== null || skyMotion('eclipse', 3) !== null) out.push('a still sky moved');
  }

  // v11.21 — DXF Fortifications & Sconces
  {
    const palDXF = generateFortificationDXF('palisade', 20, 6);
    if (!palDXF || !palDXF.includes('LINE') || !palDXF.includes('CIRCLE')) out.push('generateFortificationDXF failed');
    const fbf = makeField(scene, 99);
    fbf.fortification = 'bastion';
    fbf.defending = true;
    const fcam = defaultCam(scene);
    const fData = fortifications(fbf, fcam, 80, 30);
    if (!fData || fData.kind !== 'bastion' || fData.count < 3) out.push('fortifications failed to project DXF elements');
    const fPic = render(fbf, fcam, 80, 30);
    if (!fPic || !fPic.cells) out.push('render with fortifications failed');
  }

  // v11.22 — Planar Atmospheric Weather & Retro Screen Palettes (SLD/SCR)
  {
    const wbf = makeField(scene, 101);
    wbf.arcana = 'rime';
    wbf.tacticalTime = 2.5;
    const wcam = defaultCam(scene);
    const wData = weatherAtmosphere(wbf, wcam, 80, 24);
    if (!wData || wData.kind !== 'blizzard' || !wData.particles || wData.count < 1) {
      out.push('weatherAtmosphere failed to generate blizzard particles');
    }
    const scrBuf = new Uint8Array(6912);
    const scrDec = decodePlanarScreenSCR(scrBuf);
    if (!scrDec || scrDec.width !== 256 || scrDec.height !== 192) {
      out.push('decodePlanarScreenSCR failed to decode 6912-byte buffer');
    }
  }

  const street = levyMark({ cloth: 'street', weapon: 'pitchfork', bling: 0 }, true);
  const hem = levyMark({ cloth: 'hem', weapon: 'spear', bling: 1 }, true);
  const hemQuiet = levyMark({ cloth: 'hem', weapon: 'spear', bling: 1 }, false);
  const leather = levyMark({ cloth: 'leather', weapon: 'bill', bling: 1 }, true);
  if (!street || street.buckle || street.weapon !== MARK.fork || street.head !== MARK.cap) out.push('a pitchfork levy caught a buckle');
  if (!hem.buckle || hemQuiet.buckle || hem.weapon !== MARK.spear) out.push('the brass nail does not follow the one speck');
  if (leather.weapon !== MARK.slash || leather.body === street.body || !leather.buckle) out.push('leather did not read as leather');
  if (levySpeck({ bling: 0 }, 0, 4)) out.push('street clothes specked');
  if (!levySpeck({ bling: 1, cloth: 'hem' }, 0, 4) || levySpeck({ bling: 1, cloth: 'hem' }, 1, 4)) out.push('a hem specked past the front man');
  if (!levySpeck({ bling: 1, cloth: 'leather' }, 0, 4) || levySpeck({ bling: 1, cloth: 'leather' }, 1, 4)) out.push('leather did not nail each file');

  return out;
}

/** v11.20 — War regalia crest markers for commander, flank and standard-bearer. */
export const WAR_REGALIA_CRESTS = { commander: '☼', flank: '▲', standard: '♦' };

