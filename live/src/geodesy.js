// ============================================================================
// GEODESY — v11.75. The lie of a whole plane, in three sheets.
//
// Douglas, 2026-10-22: "somewhat more drastic hills and mountains in the total
// war battles. this implies some kind of invented geodetic terrain height map
// for the entire plane of each of the planes, which persists within-save-state
// and within session consistently. however i'd like you to be sneaky and make
// it very compact and yet capable of great massive numbers of possible
// permutations. also it needs to be peculiar to each plane's exotic features";
// and "you are welcome to use actually 2 or 3 file overlays for that geodetic
// map idea so that the tripartite result has just stupendous non-repeating
// variety"; and "the water features. rivers, creeks, streams, oceans, seas,
// lakes. and also of magma instead of water on certain planes. and other
// exotic fluids if need be"; and "if there are poisonous fumes make those
// elaborate colored animations".
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// A March (overworld.generateMarch) made its hills from thirty-odd random
// blobs, thresholded them into tiles, and threw the elevation away. The great
// field (battleground.reachGround) then read heights back off the TILES: a
// table of one height a terrain kind (plains 0.36, hills 0.68, peaks 0.91),
// bilinearly blended, with a 0.045 wobble. So a hill was a plateau at 0.68,
// a battle two leagues along stood on an unrelated plateau, and a plane had
// no shape of its own that a second March or a later save could agree on.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// THREE SHEETS, laid one over another, make the relief of a plane:
//
//   A  the BROAD sheet: the long swell of the country, a wavelength of
//      fourteen to twenty-three leagues;
//   B  the RIDGE sheet: the bones, five to nine leagues, and this is the one
//      the plane's own operator bends (slag ridges, floe terraces, sink-holes,
//      a lattice, the rings of a cog, the lines of a chain);
//   C  the DETAIL sheet: the knolls and dells, under three leagues.
//
// Each sheet is a seed (32 bits) and a byte of knobs (its heading, its
// wavelength, its weight), so a plane's whole relief is THIRTY HEX CHARACTERS
// (`pack`). Three sheets at 2^40 each are 2^120 distinct reliefs a plane, and
// the sheets are drawn afresh for every run (`sheetsFor`), so no two runs
// share a plane. The string travels in the March (journey's MARCH_KEEP), so
// a save and a session read one shape; with no string, the run's own seed
// draws the same sheets again (`sheetsFor` is deterministic).
//
// THE OPERATORS, by arcana: verdure rolls (downs); ember is RIDGED (the slag
// stands in blades, a 1 - |2n - 1| fold); rime is TERRACED (the floe steps);
// umbra is SUNK (the ridge fold inverted into pits and voids); aether is a
// LATTICE (a periodic crystalline grid bent by the detail). Planes with a
// feature of their own override (PLANE_RELIEF): the Cog Yards, Engine Floor
// and Governor ring like a cog, the Chainworks run in chains, the Between has
// no floor but islands, the Salt planes are drowned higher at every step.
//
// THE FLUIDS. Below a plane's SEA level the ground is its fluid, and the
// fluid is the plane's: water, molten glass (magma), the Rime's still brine,
// the Umbral light-drinking water, the Aether's quicksilver, raw arcana in the
// Nodes, slag-melt in the Kilns, the Caverns' black water. Each fluid is
// four glyphs and a ring of inks that the field cycles with time, so magma
// pulses and quicksilver shimmers. Rivers, creeks and lakes are already
// carved by the March's hydrography on the very field this module hands it,
// so the water on the map is the water on the field.
//
// THE FUMES. Where a plane breathes (over its fluid, out of its mire, from
// its vents), the field draws fume plumes: columns of glyphs rising, swaying
// and cycling through the plane's own inks. The POISONOUS ones (umbra's
// marsh-breath, the Caverns' chokedamp, the Kilns' ash, the Governor's
// steam) are marked so, and the field can ask.
//
// PURE. Nothing here reads the game: it takes seeds and coordinates and gives
// back heights, fluids and fumes. The March generator asks it for a field;
// the battleground asks it for a height; the field asks it how to paint.
//   sheetsFor(runSeed, planeId)      the three sheets of a plane, this run
//   pack(sheets) / unpack(str)       thirty hex characters
//   reliefOf(planeId, arcana)        the plane's recipe (operators, sea, relief)
//   heightAt(geo, gx, gy)            0..1 at a point in leagues
//   fieldFor(geo, w, h)              the March generator's elevation field
//   fluidOf(planeId, arcana)         the plane's fluid
//   fumesOf(planeId, arcana)         the plane's fumes, or null
//   fluidCell(fluid, x, z, t)        one animated cell of fluid
//   fumeInk(fumes, phase)            one ink of the plume's ring
// ============================================================================

import { FAR_RELIEF, FAR_FLUIDS, FAR_ARCANA_FLUID, FAR_FUMES, FAR_ARCANA_FUMES } from './farther.js'; // V1181_FARTHER

// ---------------------------------------------------------------------------
// HASHES AND NOISE. One hash for everything, so the twins can carry it.
// ---------------------------------------------------------------------------

function hash32(x, y, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
const u01 = (h) => h / 4294967296;

/** A string's 32-bit hash (FNV-1a), for seeds drawn from names. */
export function strHash(s) {
  let h = 2166136261 >>> 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/** Value noise, smoothstepped: continuous, with no stair at a cell edge. */
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = u01(hash32(ix, iy, s)), b = u01(hash32(ix + 1, iy, s));
  const c = u01(hash32(ix, iy + 1, s)), d = u01(hash32(ix + 1, iy + 1, s));
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

/** Fractal sum of `oct` octaves, 0..1. */
function fbm(x, y, s, oct) {
  let v = 0, a = 1, n = 0;
  for (let i = 0; i < oct; i++) {
    v += a * vnoise(x, y, (s + i * 7919) | 0);
    n += a; a *= 0.5;
    x = x * 2 + 17.3; y = y * 2 + 9.1;
  }
  return v / n;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const frac = (v) => v - Math.floor(v);

// ---------------------------------------------------------------------------
// THE OPERATORS. Each takes the sheet's own coordinates (already turned,
// scaled and offset) and gives 0..1.
// ---------------------------------------------------------------------------

export const OPS = {
  /** rolling country */
  downs: (x, y, s) => fbm(x, y, s, 4),
  /** blades of ridge: the fold 1 - |2n - 1| of a smoother noise */
  ridge: (x, y, s) => { const n = fbm(x, y, s, 3); const r = 1 - Math.abs(2 * n - 1); return r * r; },
  /** the floe in steps: five terraces with a soft lip */
  terrace: (x, y, s) => { const n = fbm(x, y, s, 3) * 5; const k = Math.floor(n), f = n - k; return clamp01((k + f * f * f) / 5); },
  /** pits and voids: the ridge fold inverted */
  sink: (x, y, s) => { const n = fbm(x, y, s, 3); const r = 1 - Math.abs(2 * n - 1); return 1 - r * r * r; },
  /** a crystalline grid, bent by the noise */
  lattice: (x, y, s) => { const b = fbm(x, y, s, 2) - 0.5; const gx = Math.sin((x + b * 1.4) * Math.PI), gy = Math.sin((y - b * 1.4) * Math.PI); return clamp01(0.5 + 0.5 * gx * gy); },
  /** the rings of a cog: ridges on the radius, teeth on the angle */
  cog: (x, y, s) => { const r = Math.hypot(x, y); const ring = 1 - Math.abs(2 * frac(r + fbm(x, y, s, 2) * 0.3) - 1); const teeth = 0.5 + 0.5 * Math.cos(Math.atan2(y, x) * 12); return clamp01(ring * (0.7 + 0.3 * teeth)); },
  /** chains: ridges along one bearing, a link every so often */
  chain: (x, y, s) => { const w = fbm(x, y, s, 2) - 0.5; const line = 1 - Math.abs(2 * frac(y + w * 0.8) - 1); const link = 0.6 + 0.4 * Math.abs(Math.sin((x + w) * Math.PI)); return clamp01(line * line * link); },
  /** islands: the noise thresholded to standing ground with steep shores */
  isle: (x, y, s) => { const n = fbm(x, y, s, 4); const t = (n - 0.48) * 4; return clamp01(0.5 + 0.5 * Math.tanh(t)); },
};

// ---------------------------------------------------------------------------
// THE SHEETS AND THEIR KNOBS.
// ---------------------------------------------------------------------------

/** Headings a sheet can lie at (eight), wavelengths a sheet can take (eight, in leagues), weights (four). */
const HEADINGS = [0, 0.39, 0.79, 1.18, 1.57, 1.96, 2.36, 2.75];
const WAVELENGTHS = [
  [14, 15.5, 17, 18.5, 20, 21, 22, 23],      // A, broad
  [5, 5.5, 6, 6.6, 7.2, 7.9, 8.5, 9],         // B, ridge
  [1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0],   // C, detail
];
const WEIGHTS = [0.8, 0.9, 1.0, 1.15];

/** A sheet from its seed and knob byte: bits 0-2 heading, 3-5 wavelength, 6-7 weight. */
export function sheetOf(seed, knob, rank) {
  const k = knob & 255;
  return { seed: seed >>> 0, knob: k, rank, ang: HEADINGS[k & 7], wl: WAVELENGTHS[rank][(k >> 3) & 7], wt: WEIGHTS[(k >> 6) & 3],
    ox: u01(hash32(seed, 11, 3)) * 1000, oy: u01(hash32(seed, 13, 5)) * 1000 };
}

/** The three sheets of a plane, drawn for this run and this plane, the same every time they are asked. */
export function sheetsFor(runSeed, planeId) {
  const base = strHash(`${runSeed >>> 0}:${planeId}`);
  const out = [];
  for (let r = 0; r < 3; r++) {
    const seed = hash32(base, r * 101 + 7, 0x9e3779b9);
    const knob = hash32(base, r * 101 + 8, 0x85ebca6b) & 255;
    out.push(sheetOf(seed, knob, r));
  }
  return out;
}

const hex8 = (n) => (n >>> 0).toString(16).padStart(8, '0');
const hex2 = (n) => (n & 255).toString(16).padStart(2, '0');

/** Thirty hex characters: seed and knob, three times. */
export function pack(sheets) { return sheets.map((s) => hex8(s.seed) + hex2(s.knob)).join(''); }
export function unpack(str) {
  if (typeof str !== 'string' || str.length !== 30 || /[^0-9a-f]/i.test(str)) return null;
  const out = [];
  for (let r = 0; r < 3; r++) out.push(sheetOf(parseInt(str.slice(r * 10, r * 10 + 8), 16) >>> 0, parseInt(str.slice(r * 10 + 8, r * 10 + 10), 16), r));
  return out;
}
/** How many distinct reliefs one plane can have: 2^40 a sheet, three sheets. */
export const PERMUTATIONS_LOG2 = 120;

// ---------------------------------------------------------------------------
// THE RECIPES: what each arcana does with its three sheets, and the planes
// with a shape of their own. `amps` weigh A, B, C; `ops` name their operators;
// `sea` is the height below which the ground is the fluid; `relief` is how
// much steeper than the old field this one draws (battleground multiplies it
// into the field's own relief); `y` is the north-south stretch (the March's
// cells are tall, and the old field knew it: 1.7).
// ---------------------------------------------------------------------------

export const ARCANA_RELIEF = {
  verdure: { ops: ['downs', 'downs', 'downs'], amps: [0.55, 0.30, 0.15], sea: 0.30, relief: 1.6, says: 'rolling downs, the long swell of the country' },
  ember:   { ops: ['downs', 'ridge', 'ridge'], amps: [0.42, 0.46, 0.12], sea: 0.27, relief: 2.2, says: 'slag standing in blades, molten glass in the basins' },
  rime:    { ops: ['downs', 'terrace', 'downs'], amps: [0.48, 0.38, 0.14], sea: 0.34, relief: 1.8, says: 'the floe in terraces, the still between them' },
  umbra:   { ops: ['downs', 'sink', 'ridge'], amps: [0.44, 0.42, 0.14], sea: 0.28, relief: 2.0, says: 'ground that falls away into pits and voids' },
  aether:  { ops: ['lattice', 'ridge', 'lattice'], amps: [0.40, 0.36, 0.24], sea: 0.30, relief: 2.0, says: 'a crystalline lattice, bent where the thin places pool' },
  ...FAR_RELIEF, // V1181_FARTHER
};

/** Planes with an exotic feature of their own (merged over the arcana's recipe). */
export const PLANE_RELIEF = {
  caverns: { ops: ['sink', 'sink', 'ridge'], amps: [0.4, 0.42, 0.18], relief: 2.4, says: 'the cavern floor, fallen in where the digging went' },
  nodes: { sea: 0.36, says: 'raw arcana pooling in the low ground of the lattice' },
  gilded_vaults: { ops: ['lattice', 'terrace', 'lattice'], says: 'vaults in tiers, each a step down' },
  salt_shallows: { sea: 0.40, says: 'flats the tide left, drowned at every step' },
  salt_drowned: { sea: 0.50, says: 'roads running down into the water and on' },
  salt_trench: { sea: 0.60, ops: ['downs', 'sink', 'downs'], says: 'the trench, and the weight of the water over it' },
  cog_yards: { ops: ['downs', 'cog', 'ridge'], amps: [0.36, 0.5, 0.14], says: 'the yards ringed like a cog' },
  cog_engine: { ops: ['cog', 'cog', 'ridge'], amps: [0.4, 0.44, 0.16], relief: 2.4, says: 'inside the mechanism: rings within rings' },
  cog_governor: { ops: ['cog', 'ridge', 'ridge'], amps: [0.46, 0.4, 0.14], relief: 2.6, says: 'the Governor, running hot' },
  kiln_yard: { sea: 0.24, says: 'the yard where planes are stacked to cool' },
  kiln_fires: { ops: ['ridge', 'sink', 'ridge'], sea: 0.30, relief: 2.4, says: 'the kilns, and their melt' },
  kiln_slag: { ops: ['ridge', 'ridge', 'sink'], amps: [0.5, 0.36, 0.14], relief: 2.6, says: 'everything that was ever a place, in a heap' },
  void_hush: { amps: [0.5, 0.2, 0.3], relief: 1.4, says: 'ground that carries no sound' },
  void_chord: { ops: ['lattice', 'chain', 'lattice'], says: 'one standing wave, held' },
  void_between: { ops: ['isle', 'downs', 'ridge'], amps: [0.62, 0.2, 0.18], sea: 0.48, relief: 2.2, says: 'no floor: islands of agreed ground over nothing' },
  under_chains: { ops: ['downs', 'chain', 'ridge'], amps: [0.36, 0.5, 0.14], relief: 2.4, says: 'chains as thick as roads, running up and away' },
  under_head: { ops: ['cog', 'chain', 'ridge'], amps: [0.4, 0.44, 0.16], relief: 2.6, says: 'the head of the nail: every chain runs up from here' },
  under_most: { ops: ['sink', 'sink', 'sink'], amps: [0.4, 0.4, 0.2], sea: 0.2, relief: 3.0, says: 'the undermost, with no omen' },
};

export function reliefOf(planeId, arcana) {
  const base = ARCANA_RELIEF[arcana] || ARCANA_RELIEF.verdure;
  return Object.assign({ y: 1.7 }, base, PLANE_RELIEF[planeId] || {});
}

/** A geodesy record: the plane, its arcana, its sheets, and where this March's window sits on the plane. */
export function geoFor(runSeed, planeId, arcana, ox = 0, oy = 0) {
  const sheets = sheetsFor(runSeed, planeId);
  return { planeId, arcana: arcana || 'verdure', sheets, packed: pack(sheets), ox, oy };
}

/** What a March stores of its geodesy: the plane, the arcana, the thirty characters, the window. */
export function storedOf(geo) {
  return geo ? { planeId: geo.planeId, arcana: geo.arcana, packed: geo.packed, ox: geo.ox | 0, oy: geo.oy | 0 } : null;
}

/** A geodesy record from a March's stored form; null if it will not read. */
export function geoFromStored(st) {
  if (!st || !st.packed) return null;
  const sheets = unpack(st.packed);
  if (!sheets) return null;
  return { planeId: st.planeId, arcana: st.arcana || 'verdure', sheets, packed: st.packed, ox: st.ox | 0, oy: st.oy | 0 };
}

/** One sheet's reading at a point in leagues. */
function sheetAt(sh, op, gx, gy, ystretch) {
  const c = Math.cos(sh.ang), s = Math.sin(sh.ang);
  const x = gx, y = gy * ystretch;
  const u = (x * c - y * s) / sh.wl + sh.ox, v = (x * s + y * c) / sh.wl + sh.oy;
  return (OPS[op] || OPS.downs)(u, v, sh.seed);
}

/**
 * THE HEIGHT at a point of the plane, 0..1. `gx`, `gy` are leagues in the March's own frame (its tiles), continuous.
 * The three sheets are weighed by the recipe and the sheet's own weight knob: the broad sheet carries the country,
 * the ridge sheet adds its bones more where the country is already high (so a plain stays a plain and a highland
 * is where the blades stand), the detail sheet rides on both.
 */
export function heightAt(geo, gx, gy) {
  const R = reliefOf(geo.planeId, geo.arcana);
  const cal = geo.cal || calibrate(geo);
  const z = (rawAt(geo, R, gx, gy) - cal.mean) / cal.std;
  // the country's quantiles put where the generator's thresholds want them (measured against the old blob
  // field in _out/claude-v1175/probe_geo.mjs): the median at 0.56, a steeper hand above it than below
  return clamp01(0.56 + z * (z > 0 ? 0.21 : 0.14));
}

/** The three sheets composed, before calibration. */
function rawAt(geo, R, gx, gy) {
  const x = gx + (geo.ox | 0), y = gy + (geo.oy | 0);
  const [A, B, C] = geo.sheets;
  const a = sheetAt(A, R.ops[0], x, y, R.y);
  const b = sheetAt(B, R.ops[1], x, y, R.y);
  const c = sheetAt(C, R.ops[2], x, y, R.y);
  const wA = R.amps[0] * A.wt, wB = R.amps[1] * B.wt, wC = R.amps[2] * C.wt;
  const carry = 0.35 + 0.65 * a;   // the bones stand on the country: the ridge sheet is let in by the broad sheet
  return (a * wA + b * wB * carry + c * wC) / (wA + wB * carry + wC);
}

/**
 * CALIBRATION. Every operator has a distribution of its own (a ridge fold is low more often than high), so the
 * composite is read once over a lattice of the March's window (CAL_N a side, CAL_SPAN leagues) and its mean and
 * spread remembered on the record. Deterministic: the same sheets give the same lattice, so a save and a session
 * calibrate alike; nothing is stored.
 */
export const CAL_N = 24, CAL_SPAN = 80;
export function calibrate(geo) {
  const R = reliefOf(geo.planeId, geo.arcana);
  let n = 0, s = 0, s2 = 0;
  for (let j = 0; j < CAL_N; j++) for (let i = 0; i < CAL_N; i++) {
    const v = rawAt(geo, R, (i + 0.5) * CAL_SPAN / CAL_N, (j + 0.5) * CAL_SPAN / CAL_N * 0.6);
    n++; s += v; s2 += v * v;
  }
  const mean = s / n, std = Math.max(0.02, Math.sqrt(Math.max(0, s2 / n - mean * mean)));
  geo.cal = { mean, std };
  return geo.cal;
}

/**
 * THE MARCH'S FIELD: the elevation grid the generator thresholds (peaks above 1.05, hills above 0.62, forest
 * above 0.24, open ground above -0.18, swamp above -0.52, and water below). The recipe's sea level is put at the
 * water line and the span above it stretched, so the shares of hills and peaks come near the old blob field's
 * (measured in tools/v1175_harness.mjs), only steeper where they stand.
 */
export function fieldFor(geo, w, h) {
  const R = reliefOf(geo.planeId, geo.arcana);
  const field = [];
  for (let y = 0; y < h; y++) {
    const row = new Array(w);
    for (let x = 0; x < w; x++) row[x] = vOf(heightAt(geo, x, y), R.sea);
    field.push(row);
  }
  return field;
}

/** Height to the generator's scale: the sea at -0.52, the open ground round 0, peaks past 1.05. */
export function vOf(hh, sea) {
  const above = (hh - sea) / Math.max(0.05, 1 - sea);   // -1.. 0 below the sea, 0..1 above
  return above < 0 ? -0.52 + above * 0.9 : -0.52 + above * 2.05;
}

// ---------------------------------------------------------------------------
// THE FLUIDS.
// ---------------------------------------------------------------------------

export const FLUIDS = {
  water:       { id: 'water', name: 'water', glyphs: ['~', '≈', '~', '≈'], inks: ['#1d4a63', '#215570', '#1a4259', '#24587a'], period: 2.6, glow: false, deadly: false, says: 'water' },
  magma:       { id: 'magma', name: 'molten glass', glyphs: ['≈', '~', '°', '≈'], inks: ['#b03a10', '#e0601a', '#ffa030', '#ffd060', '#e0601a', '#8a2a08'], period: 1.6, glow: true, deadly: true, says: 'molten glass that stands in the basins and lights the smoke' },
  brine:       { id: 'brine', name: 'the still', glyphs: ['≡', '≈', '≡', '='], inks: ['#2a4a6a', '#3a6a8a', '#8fb8d0', '#2a4a6a'], period: 5.0, glow: false, deadly: false, says: 'the still: water that has not moved on since the cold came' },
  inkwater:    { id: 'inkwater', name: 'light-drinking water', glyphs: ['~', ' ', '~', '·'], inks: ['#141028', '#1e1838', '#0c0a1c', '#2a2050'], period: 3.4, glow: false, deadly: false, says: 'water that drinks light and gives none back' },
  quicksilver: { id: 'quicksilver', name: 'thin water', glyphs: ['=', '≡', '═', '≈'], inks: ['#7a7a9a', '#c0c0e0', '#e8e8ff', '#9090b8'], period: 1.2, glow: true, deadly: false, says: 'thin water: quicksilver where the thin places pool' },
  arcana:      { id: 'arcana', name: 'raw arcana', glyphs: ['≈', '*', '≈', '+'], inks: ['#4a2a8a', '#8a50e0', '#c090ff', '#60c0ff', '#8a50e0'], period: 1.0, glow: true, deadly: true, says: 'raw arcana pooled in the low ground; riders have drunk it' },
  slagmelt:    { id: 'slagmelt', name: 'slag-melt', glyphs: ['≈', '▒', '~', '░'], inks: ['#5a1a0a', '#a03a10', '#d06020', '#5a1a0a', '#2a0a04'], period: 2.2, glow: true, deadly: true, says: 'the melt of everything that was ever a place' },
  blackwater:  { id: 'blackwater', name: 'black water', glyphs: ['~', '~', ' ', '≈'], inks: ['#080a10', '#101420', '#0a0c16', '#182030'], period: 4.0, glow: false, deadly: false, says: 'black water that has never seen a sky' },
};

const ARCANA_FLUID = { verdure: 'water', ember: 'magma', rime: 'brine', umbra: 'inkwater', aether: 'quicksilver' };
Object.assign(FLUIDS, FAR_FLUIDS); // V1181_FARTHER
Object.assign(ARCANA_FLUID, FAR_ARCANA_FLUID);
const PLANE_FLUID = { nodes: 'arcana', caverns: 'blackwater', seal: 'blackwater', kiln_yard: 'slagmelt', kiln_fires: 'slagmelt', kiln_slag: 'slagmelt',
  salt_shallows: 'brine', salt_drowned: 'brine', salt_trench: 'blackwater', cog_yards: 'magma', cog_engine: 'magma', cog_governor: 'magma',
  void_between: 'quicksilver', under_most: 'blackwater' };

export function fluidOf(planeId, arcana) {
  return FLUIDS[PLANE_FLUID[planeId] || ARCANA_FLUID[arcana] || 'water'];
}

/** One cell of fluid as the field paints it at time `t`: the glyph and ink cycle, offset by where the cell is. */
export function fluidCell(fluid, x, z, t) {
  const F = fluid || FLUIDS.water;
  const ph = (t || 0) / F.period + u01(hash32(Math.floor(x * 2), Math.floor(z * 2), F.id.length));
  const n = F.inks.length;
  const k = ((Math.floor(ph * n) % n) + n) % n;
  const gk = ((Math.floor(ph * F.glyphs.length + x) % F.glyphs.length) + F.glyphs.length) % F.glyphs.length;
  return { ch: F.glyphs[gk], ink: F.inks[k], glow: F.glow };
}

// ---------------------------------------------------------------------------
// THE FUMES.
// ---------------------------------------------------------------------------

export const FUMES = {
  mist:        { id: 'mist', name: 'river mist', where: 'fluid', poison: false, glyphs: ['░', '·', '∙', '░'], inks: ['#9fb8c0', '#c0d0d8', '#8fa8b0', '#d8e0e8'], rise: 0.6, sway: 0.4, rate: 0.25 },
  slagsmoke:   { id: 'slagsmoke', name: 'slag-smoke', where: 'fluid', poison: true, glyphs: ['°', '∙', '▒', '░', '·'], inks: ['#ff4010', '#ff8020', '#ffd040', '#c0a080', '#808080', '#505050'], rise: 1.4, sway: 0.8, rate: 0.7 },
  frostsmoke:  { id: 'frostsmoke', name: 'frost-smoke', where: 'fluid', poison: false, glyphs: ['·', '*', '░', '∙'], inks: ['#e8f4ff', '#c0e0ff', '#ffffff', '#a0c8e8'], rise: 0.9, sway: 0.3, rate: 0.35 },
  marshbreath: { id: 'marshbreath', name: 'marsh-breath', where: 'mire', poison: true, glyphs: ['░', '▒', '∙', '°', '·'], inks: ['#40a040', '#80e060', '#c0ff80', '#a060e0', '#6030a0', '#305030'], rise: 1.0, sway: 1.1, rate: 0.6 },
  haze:        { id: 'haze', name: 'arcana-haze', where: 'fluid', poison: false, glyphs: ['+', '·', '*', '∙'], inks: ['#60c0ff', '#c0e8ff', '#ffffff', '#c090ff', '#8060e0'], rise: 1.2, sway: 0.6, rate: 0.5 },
  chokedamp:   { id: 'chokedamp', name: 'chokedamp', where: 'low', poison: true, glyphs: ['▒', '░', '▓', '░'], inks: ['#303828', '#485040', '#607058', '#404838'], rise: 0.3, sway: 0.5, rate: 0.8 },
  kilnash:     { id: 'kilnash', name: 'the kilns’ ash', where: 'fluid', poison: true, glyphs: ['°', '·', '▒', '░', '∙'], inks: ['#ff6020', '#c04010', '#806050', '#a0a0a0', '#d0d0d0', '#606060'], rise: 1.6, sway: 0.5, rate: 0.9 },
  steam:       { id: 'steam', name: 'the Governor’s steam', where: 'vent', poison: true, glyphs: ['░', '▒', '°', '·'], inks: ['#ffffff', '#e0e8f0', '#ffb060', '#c0c8d0', '#909aa0'], rise: 2.0, sway: 0.3, rate: 1.0 },
};
Object.assign(FUMES, FAR_FUMES); // V1181_FARTHER
const ARCANA_FUMES = { verdure: 'mist', ember: 'slagsmoke', rime: 'frostsmoke', umbra: 'marshbreath', aether: 'haze' };
Object.assign(ARCANA_FUMES, FAR_ARCANA_FUMES);
const PLANE_FUMES = { caverns: 'chokedamp', seal: 'chokedamp', kiln_yard: 'kilnash', kiln_fires: 'kilnash', kiln_slag: 'kilnash', cog_governor: 'steam', cog_engine: 'steam', under_most: 'chokedamp', void_hush: null, void_chord: null, void_between: null };

export function fumesOf(planeId, arcana) {
  if (Object.prototype.hasOwnProperty.call(PLANE_FUMES, planeId)) { const id = PLANE_FUMES[planeId]; return id ? FUMES[id] : null; }
  return FUMES[ARCANA_FUMES[arcana] || 'mist'] || null;
}

/** The plume's ink at a phase 0..1 up its height: it cycles through the ring, brightest low, spent at the top. */
export function fumeInk(fumes, phase) {
  const F = fumes || FUMES.mist;
  const n = F.inks.length;
  const k = Math.max(0, Math.min(n - 1, Math.floor(clamp01(phase) * n)));
  return F.inks[k];
}

// ---------------------------------------------------------------------------
// SELF-CHECK.
// ---------------------------------------------------------------------------

export function selfCheck() {
  const p = [];
  const sh = sheetsFor(9001, 'fire');
  if (sh.length !== 3) p.push('a plane does not have three sheets');
  const packed = pack(sh);
  if (packed.length !== 30) p.push(`packed relief is ${packed.length} characters, not 30`);
  const back = unpack(packed);
  if (!back || pack(back) !== packed) p.push('pack/unpack does not round-trip');
  if (pack(sheetsFor(9001, 'fire')) !== packed) p.push('sheetsFor is not deterministic');
  if (pack(sheetsFor(9002, 'fire')) === packed || pack(sheetsFor(9001, 'frost')) === packed) p.push('another run or plane drew the same sheets');
  const geo = geoFor(9001, 'fire', 'ember');
  const h1 = heightAt(geo, 10.25, 7.5), h2 = heightAt(geo, 10.25, 7.5);
  if (h1 !== h2) p.push('heightAt is not deterministic');
  let maxStep = 0;
  for (let i = 0; i < 400; i++) { const a = heightAt(geo, 3 + i * 0.1, 5.3), b = heightAt(geo, 3 + (i + 1) * 0.1, 5.3); maxStep = Math.max(maxStep, Math.abs(a - b)); }
  if (maxStep > 0.2) p.push(`the relief steps ${maxStep.toFixed(2)} in a tenth of a league`);
  for (const op of Object.keys(OPS)) { const v = OPS[op](3.7, 2.2, 5); if (!(v >= 0 && v <= 1)) p.push(`operator ${op} left 0..1`); }
  for (const id of Object.keys(PLANE_RELIEF)) for (const op of (PLANE_RELIEF[id].ops || [])) if (!OPS[op]) p.push(`${id} names an operator ${op} that does not exist`);
  if (fluidOf('fire', 'ember').id !== 'magma' || fluidOf('nodes', 'aether').id !== 'arcana' || fluidOf('material', 'verdure').id !== 'water') p.push('a plane has the wrong fluid');
  if (!fumesOf('shadow', 'umbra') || !fumesOf('shadow', 'umbra').poison || fumesOf('void_hush', 'aether') !== null) p.push('the fumes are wrong');
  const c0 = fluidCell(FLUIDS.magma, 1, 1, 0), c1 = fluidCell(FLUIDS.magma, 1, 1, 0.9);
  if (c0.ink === c1.ink) p.push('magma does not pulse');
  if (vOf(0.27, 0.27) !== -0.52 || vOf(1, 0.27) < 1.05) p.push('the field scale is off');
  const st = storedOf(geo);
  const again = geoFromStored(st);
  if (!again || heightAt(again, 4.5, 6.5) !== heightAt(geo, 4.5, 6.5)) p.push('a stored geodesy does not read back the same height');
  return p;
}
