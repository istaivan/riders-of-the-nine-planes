// ============================================================================
// THE LOCALES — the shapes of ground a battle is fought on, in three dimensions.
// v11.53.
//
// Douglas, 2026-10-21: "six to twelve more things that are unique formational
// locales that have to do with exotic terrain or geologic formations that would
// suggest distinct total war maps. so far the maps have been pretty flat … we
// want all those land formation variations but for that to conform to the
// geodetic profile of the various planes, also the fact of fighting on a
// shoreline next to a sea or ocean … and also the exotic cases per-plane".
//
// ── WHAT A LOCALE IS ──────────────────────────────────────────────────────
// The great field already stands on the real March square (battleground.js:
// a sampler `at(x, z) → { h, water, wood, road }`). A locale is a FORMATION
// composed over that ground: a heightfield of its own shape and the flags it
// implies, laid at the field's scale (x −30..30, z −36..36) and blended with
// the real ground beneath, so a battle at a ford on hilly country is a ford in
// a defile, not a ford on a plate.
//
// ── THE TWELVE FORMATIONS ─────────────────────────────────────────────────
//   pass        two walls of rock and a floor between: the line is a cork
//   ridge       a long crest across the field: hold it, or climb to it under fire
//   defile      a gorge with a floor one company wide; light gravity lets horse leap it
//   riverbend   a river in an oxbow: three banks, one of them the enemy's
//   shoreline   the sea on one flank, the beach a soft road, the dunes behind
//   mesa        a table of rock with one ramp: the hold on top, the siege below
//   crater      a bowl: whoever holds the rim shoots down into it
//   scree       a slope of loose stone: every step up costs, every charge down flies
//   saltflat    a dead flat: no cover, no slope, the whole battle is numbers and nerve
//   causeway    a raised road through a marsh: one company wide for a long way
//   terraces    a terraced hill: steps a line can hold one at a time
//   sinkhole    a collapse in the middle: the ground falls away and does not come back
//
// ── THE PLANE'S PROFILE AND ITS LAWS ON GROUND ────────────────────────────
//   every plane's geodetic profile picks its formations (the Rime's shelves and
//   crevasses, the Ember's craters and fissures, the Salt's flats and dead
//   shores, the Caverns' roofed halls, the Nodes' floating pieces, the Cog's
//   terraces of brass, the Bureau's filing-steps, the Umbral Reach's reflected
//   ground), and its laws (data.js PLANE_TRAITS) bend the fight on it:
//   heavy gravity    every slope is steeper to climb; a fall from a ridge is worse
//   light gravity    horse leaps a defile; nobody tires on the climb
//   subjective       a company with conviction fights on a cliff FACE; without it slides
//   erratic time     the two halves of the field run on different clocks
//   highly morphic   the ground shifts mid-battle: the hill is not where it was
//   the Caverns      a roof: no sky, stalactites, flyers fight low
//   the Nodes        the field floats in pieces: step off one and there is nothing
//   the Salt         the shoreline is where the tide went out and has not been seen since
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   FORMATIONS                  the twelve, with their profiles
//   pickFor(around, family, seed) the formation for a March square's surroundings
//   groundLaws(planeId)         the plane's laws on ground + the herald's lines
//   lay(ground, opts)           { at, label, source, cx, cy, locale } composed over the real ground
//   tick(bf, dt)                the laws at work (slides, leaps, the drift, the two clocks, the void)
//   overlay(bf, cam, W, H)      CP437 marks: the roof, the void's edges, the crest
//   status(bf)                  one line for the bar
//   cube()                      every formation as a rank-3 NDC heightfield (locale × z × x)
//   loadCube() / useCube(c)     the shipped cube (fail-soft to the recipe)
//   heightAt(id, x, z)          the formation's own height, from the cube when loaded
// ============================================================================

import { project } from './battlefield.js';
import { traitsFor, familyKey } from './data.js'; // V1182_FARREAD
import { farLaw } from './farther.js';

export const X0 = -30, X1 = 30, Z0 = -36, Z1 = 36;   // the field the heightfield covers
export const NX = 61, NZ = 73;                        // one cell a unit

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  // a final mix (measured: without it 'locale:0'..'locale:7' all hashed to ~0.55 of the range, and a weighted pick never reached its tail)
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0; }
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sstep = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };

/**
 * Each formation: id, name, a one-line why, the March tiles it suits (`suits`),
 * and `h(x, z)` in 0..1 plus optional `water(x, z)`, `void(x, z)` (nothing to
 * stand on), `wood(x, z)`. Pure functions of x, z; the plane's profile is
 * applied by `lay`.
 */
export const FORMATIONS = [
  { id: 'pass', name: 'a mountain pass', why: 'two walls of rock and a floor between: the line is a cork', suits: ['hills', 'mountain'],
    h: (x, z) => { const wall = sstep(6, 14, Math.abs(x)); return 0.3 + 0.62 * wall + 0.04 * Math.sin(z * 0.4); } },
  { id: 'ridge', name: 'a ridge', why: 'a long crest across the field: hold it, or climb to it under fire', suits: ['hills', 'plains', 'scrub'],
    h: (x, z) => 0.28 + 0.5 * Math.exp(-((z - 4) * (z - 4)) / 40) + 0.03 * Math.sin(x * 0.5) },
  { id: 'defile', name: 'a defile', why: 'a gorge with a floor one company wide; light gravity lets horse leap it', suits: ['mountain', 'hills'],
    h: (x, z) => 0.85 - 0.6 * sstep(1.6, 0.8, Math.abs(x - 2 * Math.sin(z * 0.15))) * 0 - 0.6 * (1 - sstep(1.4, 3.2, Math.abs(x - 2 * Math.sin(z * 0.15)))),
    void: (x, z) => Math.abs(x - 2 * Math.sin(z * 0.15)) < 1.2 && Math.abs(z) < 10 },
  { id: 'riverbend', name: 'a river bend', why: 'a river in an oxbow: three banks, one of them the enemy\'s', suits: ['water', 'ford', 'plains'],
    h: (x, z) => { const d = Math.hypot(x, z - 10) - 14; return Math.abs(d) < 2 ? 0.1 : 0.32 + 0.05 * Math.sin(x * 0.3); },
    water: (x, z) => Math.abs(Math.hypot(x, z - 10) - 14) < 2 && z < 10 },
  { id: 'shoreline', name: 'a shoreline', why: 'the sea on one flank, the beach a soft road, the dunes behind', suits: ['water', 'sand', 'plains'],
    h: (x, z) => (x > 12 ? 0.08 : x > 6 ? 0.2 : 0.3 + 0.22 * Math.abs(Math.sin((x + 14) * 0.5)) * sstep(6, -4, x)),
    water: (x) => x > 12 },
  { id: 'mesa', name: 'a mesa', why: 'a table of rock with one ramp: the hold on top, the siege below', suits: ['mountain', 'sand', 'hills'],
    h: (x, z) => { const top = sstep(13, 10, Math.max(Math.abs(x), Math.abs(z - 6))); const ramp = (Math.abs(x) < 2.5 && z < -4 && z > -16) ? sstep(-16, -4, z) : 0; return 0.3 + 0.6 * Math.max(top, ramp); } },
  { id: 'crater', name: 'a crater', why: 'a bowl: whoever holds the rim shoots down into it', suits: ['sand', 'scrub', 'plains'],
    h: (x, z) => { const r = Math.hypot(x, z); return 0.25 + 0.55 * Math.exp(-((r - 16) * (r - 16)) / 18) - 0.12 * sstep(16, 4, r); } },
  { id: 'scree', name: 'a scree slope', why: 'a slope of loose stone: every step up costs, every charge down flies', suits: ['hills', 'mountain'],
    h: (x, z) => 0.2 + 0.6 * sstep(-30, 24, z) + 0.03 * Math.sin(x * 1.7) * Math.cos(z * 1.3) },
  { id: 'saltflat', name: 'a salt flat', why: 'a dead flat: no cover, no slope, the whole battle is numbers and nerve', suits: ['sand', 'plains'],
    h: () => 0.3 },
  { id: 'causeway', name: 'a causeway through the marsh', why: 'a raised road through a marsh: one company wide for a long way', suits: ['swamp', 'water'],
    h: (x, z) => (Math.abs(x) < 1.6 ? 0.42 : 0.14 + 0.03 * Math.sin(x * 0.7 + z * 0.4)),
    water: (x, z) => Math.abs(x) >= 1.6 && ((Math.sin(x * 0.9) + Math.cos(z * 0.7)) > 0.6) },
  { id: 'terraces', name: 'a terraced hill', why: 'steps a line can hold one at a time', suits: ['hills', 'plains', 'forest'],
    h: (x, z) => 0.25 + 0.12 * Math.min(5, Math.max(0, Math.floor((z + 20) / 8))) },
  { id: 'sinkhole', name: 'a sinkhole', why: 'a collapse in the middle: the ground falls away and does not come back', suits: ['swamp', 'sand', 'plains'],
    h: (x, z) => 0.34 - 0.3 * sstep(11, 6, Math.hypot(x, z)),
    void: (x, z) => Math.hypot(x, z) < 5 },
];
const BY_ID = new Map(FORMATIONS.map((f) => [f.id, f]));
export const byId = (id) => BY_ID.get(id) || null;

/** The plane families' geodetic profiles: what they favour, and the flavour of the name. */
export const PROFILES = {
  material: { favour: ['ridge', 'riverbend', 'pass', 'terraces'], flavour: 'the Steppe' },
  fire: { favour: ['crater', 'scree', 'sinkhole', 'mesa'], flavour: 'the Ember Wastes: craters and fissures' },
  frost: { favour: ['defile', 'shoreline', 'ridge', 'scree'], flavour: 'the Rime: shelves and crevasses' },
  shadow: { favour: ['mesa', 'sinkhole', 'pass', 'crater'], flavour: 'the Umbral Reach: ground that reflects' },
  verdant: { favour: ['terraces', 'riverbend', 'causeway', 'ridge'], flavour: 'the Snarl: roots and banks' },
  caverns: { favour: ['pass', 'defile', 'sinkhole', 'causeway'], flavour: 'the Caverns: halls under a roof' },
  bureau: { favour: ['terraces', 'saltflat', 'causeway', 'mesa'], flavour: 'the Bureau: filing-steps and corridors' },
  nodes: { favour: ['sinkhole', 'defile', 'mesa', 'crater'], flavour: 'the Nodes: pieces afloat' },
  seal: { favour: ['crater', 'pass', 'sinkhole', 'saltflat'], flavour: 'the Seal: the floor of everything' },
  gilded: { favour: ['terraces', 'causeway', 'saltflat', 'ridge'], flavour: 'the Gilded: paved and stepped' },
  salt: { favour: ['shoreline', 'saltflat', 'causeway', 'riverbend'], flavour: 'the Salt: the dead shore' },
  cog: { favour: ['terraces', 'mesa', 'pass', 'defile'], flavour: 'the Cog: terraces of brass' },
  kiln: { favour: ['crater', 'scree', 'mesa', 'sinkhole'], flavour: 'the Kiln: slag and glass' },
  void: { favour: ['sinkhole', 'defile', 'mesa', 'saltflat'], flavour: 'the Void: pieces, and nothing between' },
  under: { favour: ['pass', 'causeway', 'defile', 'terraces'], flavour: 'the Under: beneath the floor' },
};

/** Which formation a battle on this square gets: the surrounding tiles' counts, the family's favour, the seed. */
export function pickFor(around, family, seed) {
  const prof = PROFILES[family] || PROFILES.material;
  const counts = around || {};
  const pool = FORMATIONS.map((f) => {
    let w = 0.4;
    for (const t of f.suits) w += (counts[t] | 0) * 0.5;
    if (prof.favour.includes(f.id)) w += 1.5;
    if ((counts.water | 0) === 0 && (f.id === 'shoreline' || f.id === 'riverbend')) w *= 0.15;
    return [f, w];
  });
  const total = pool.reduce((n, [, w]) => n + w, 0);
  let r = (hashStr(`locale:${seed}`) / 4294967296) * total;
  for (const [f, w] of pool) { r -= w; if (r <= 0) return f; }
  return pool[pool.length - 1][0];
}

export function groundLaws(planeId) {
  const id = String(planeId || 'material');
  const t = traitsFor(id);
  const L = { relief: 1, climb: 1, fall: 1, leap: false, conviction: false, twoClocks: false, drift: 0, roof: false, pieces: false, deadShore: false, lines: [] };
  const g = t.gravity && t.gravity.id, tm = t.time && t.time.id, mo = t.morphic && t.morphic.id;
  if (g === 'heavy') { L.relief = 1.35; L.climb = 1.5; L.fall = 2; L.lines.push('Heavy gravity: every slope is steeper to climb, and a fall from the crest is worse.'); }
  if (g === 'light') { L.relief = 0.85; L.climb = 0.7; L.leap = true; L.lines.push('Light gravity: nobody tires on the climb, and horse will leap a defile.'); }
  if (g === 'subjective') { L.conviction = true; L.lines.push('Subjective gravity: a company with conviction fights on the cliff face. One without slides.'); }
  if (tm === 'erratic') { L.twoClocks = true; L.lines.push('Erratic time: the two halves of this field are not running on the same clock.'); }
  if (mo === 'highly') { L.drift = 1; L.lines.push('A highly morphic plane: the ground is moving. The hill will not be where it was.'); }
  const fam = familyKey(id); // V1182_FARREAD
  const hit = (name) => id === name || fam === name;
  if (hit('caverns') || hit('under')) { L.roof = true; L.lines.push('There is a roof. There is no sky, and the flyers fight low under the stalactites.'); }
  else {
    const law = farLaw(fam);
    if (law && law.roof) { L.roof = true; L.lines.push(law.ground); }
  }
  if (hit('nodes') || hit('void')) { L.pieces = true; L.lines.push('The field is in pieces. Step off one, and there is nothing under you.'); }
  if (hit('salt')) { L.deadShore = true; L.lines.push('The shore is where the tide went out. It has not been seen since.'); }
  return L;
}

// ---------------------------------------------------------------------------
// THE CUBE — every formation's own height, cell by cell; the field reads it
// ---------------------------------------------------------------------------

let CUBE = null, LOADING = null;
/** polyasset's decoders bind to `window` when there is one (the page, or the test DOM), else to globalThis. */
export function ndcDecoder() { const w = typeof window !== 'undefined' ? window : null; return (w && w.decodeNDC) || (typeof globalThis !== 'undefined' && globalThis.decodeNDC) || null; }
export const CUBE_URL = './polyasset/locales/locales.ndc';
export function useCube(c) { CUBE = c || null; }
export function loadCube() {
  if (CUBE || LOADING) return LOADING;
  const dec = ndcDecoder();
  if (typeof fetch !== 'function' || typeof dec !== 'function') return null;
  LOADING = fetch(CUBE_URL).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) CUBE = dec(new Uint8Array(b)); return CUBE; }).catch(() => null);
  return LOADING;
}
/** The formation's own height at a field point: the cube (bilinear) when loaded, the recipe when not. */
export function heightAt(f, x, z) {
  const i = FORMATIONS.indexOf(f);
  if (CUBE && i >= 0 && CUBE.rank === 3 && CUBE.dims[0].size > i) {
    const fx = Math.max(0, Math.min(NX - 1.001, x - X0)), fz = Math.max(0, Math.min(NZ - 1.001, z - Z0));
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const at = (xx, zz) => CUBE.cells[(i * NZ + zz) * NX + xx];
    return (at(ix, iz) * (1 - tx) + at(ix + 1, iz) * tx) * (1 - tz) + (at(ix, iz + 1) * (1 - tx) + at(ix + 1, iz + 1) * tx) * tz;
  }
  return f.h(x, z);
}
/** Every formation as cells, locale-major, z then x: the NDC body in order. */
export function cube() {
  const cells = new Float32Array(FORMATIONS.length * NZ * NX);
  FORMATIONS.forEach((f, i) => { for (let zz = 0; zz < NZ; zz++) for (let xx = 0; xx < NX; xx++) cells[(i * NZ + zz) * NX + xx] = clamp01(f.h(X0 + xx, Z0 + zz)); });
  return { dims: [['locale', FORMATIONS.length], ['z', NZ], ['x', NX]], cells };
}
/** The NDC1 bytes (rank 3, f32 little-endian), the twin of polyasset/formats/ndc.py encode. */
export function cubeBytes() {
  const c = cube();
  const head = [0x4e, 0x44, 0x43, 0x31, 1, 3, 1, 0];
  for (const [name, size] of c.dims) { head.push((size >> 8) & 255, size & 255, name.length); for (const ch of name) head.push(ch.charCodeAt(0)); }
  const out = new Uint8Array(head.length + c.cells.length * 4);
  out.set(head, 0);
  const dv = new DataView(out.buffer, head.length);
  for (let k = 0; k < c.cells.length; k++) dv.setFloat32(k * 4, c.cells[k], true);
  return out;
}

// ---------------------------------------------------------------------------
// LAYING A LOCALE OVER THE REAL GROUND
// ---------------------------------------------------------------------------

/**
 * opts: { formation | id, planeId, seed }. The real ground keeps a third of its say
 * (a ridge on hilly country is hillier), the formation two thirds; the laws set the
 * relief; a drifting plane's formation slides with time (`state.t`, advanced by tick).
 */
export function lay(ground, opts = {}) {
  const f = opts.formation || byId(opts.id) || FORMATIONS[1];
  const laws = groundLaws(opts.planeId);
  const under = ground;
  const state = { t: 0, phase: 0 };
  const locale = { formation: f, laws, state, label: f.name, planeId: opts.planeId || 'material' };
  const at = (x, z) => {
    const dx = laws.drift ? Math.sin(state.phase) * 6 : 0, dz = laws.drift ? Math.sin(state.phase * 0.7) * 4 : 0;   // both from zero: the hill starts where the recipe put it
    const g = under && under.at ? under.at(x, z) : { h: 0.33, water: false, wood: false, road: false };
    const fh = heightAt(f, x - dx, z - dz);
    const isVoid = !!(f.void && f.void(x - dx, z - dz)) || (laws.pieces && Math.hypot(x, z) > 26 && ((Math.sin(x * 0.37) + Math.cos(z * 0.29)) > 0.9));
    const wet = !!(f.water && f.water(x - dx, z - dz)) || (!isVoid && g.water && !(laws.deadShore));
    // V1224_STEEP - over steep ground (its samples carry `lay`) the OVERLAND COMMANDS: the formation is a subordinate feature on the
    // squares' own form (0.25 of its rise over its 0.3 floor; water it lays is cut a little into the ground). Any other ground: 12.23's blend.
    const steepUnder = g.lay != null;
    const h = isVoid ? 0 : steepUnder ? clamp01(g.h + (fh - 0.3) * 0.25 - (wet && !g.water ? 0.03 : 0)) : clamp01(fh * 0.67 + g.h * 0.33);
    return { h, water: wet, wood: !!g.wood && !isVoid && !wet, road: !!g.road && !isVoid, void: isVoid, lay: steepUnder ? g.lay : undefined };
  };
  return { at, label: `${f.name} (${(PROFILES[opts.family] || {}).flavour || locale.planeId})`, source: 'locale', cx: under ? under.cx : 0, cy: under ? under.cy : 0, locale, under };
}

// ---------------------------------------------------------------------------
// THE LAWS AT WORK
// ---------------------------------------------------------------------------

const alive = (u) => u && !u.broken && !u.withdrawn && u.men > 0;
const isHorse = (u) => !!(u.fig && (u.fig.kind === 1 || /horse|lancer|cavalry/i.test(String(u.fig.name || ''))));
function say(loc, key, line) { loc.lines = loc.lines || []; if (key && (loc.said = loc.said || {})[key]) return; if (key) loc.said[key] = true; loc.lines.push(line); }

export function tick(bf, dt) {
  const G = bf && bf.ground, loc = G && G.locale;
  if (!loc || bf.resolved) return loc;
  const step = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const L = loc.laws, st = loc.state;
  st.t += step;
  if (L.drift) st.phase += step * 0.05;
  for (const u of bf.units) {
    if (!alive(u)) continue;
    const here = G.at(u.ax, u.az);
    // the void: nothing to stand on. Horse under light gravity leaps a narrow one; everyone else is put back
    if (here.void) {
      const prevX = u._locX != null ? u._locX : u.ax, prevZ = u._locZ != null ? u._locZ : u.az;
      if (L.leap && isHorse(u)) { const ahead = G.at(u.ax + (u.ax - prevX) * 3, u.az + (u.az - prevZ) * 3); if (!ahead.void) { u.ax += (u.ax - prevX) * 3; u.az += (u.az - prevZ) * 3; say(loc, 'leap', 'Horse leaps the defile. Under this gravity it hardly notices.'); } else { u.ax = prevX; u.az = prevZ; } }
      else { u.ax = prevX; u.az = prevZ; u.order = 'hold'; u.targetX = null; u.targetZ = null; if (L.pieces) say(loc, 'edge', 'A company stops at the edge of its piece. Beyond it there is nothing to stand on.'); }
    }
    // the climb: the field's slopeFactor reads the heightfield (relief set by lay); heavy gravity costs men on a steep climb, the fall is worse
    const grade = (G.at(u.ax, u.az + 1).h - G.at(u.ax, u.az - 1).h) * (G.steep ? G.reliefScale : 1);   // V1224_STEEP - the climb law's 0.12 is in the old heights' scale
    if (L.climb > 1 && Math.abs(grade) > 0.12 && (u.order === 'move' || u.order === 'attack' || !u.order)) {
      u.fatigue = Math.min(1, (u.fatigue || 0) + 0.02 * step * L.climb);
    }
    // conviction: a steep face holds a company that believes; one that does not slides down it
    if (L.conviction && Math.abs(grade) > 0.22) {
      const m = u.morale != null ? u.morale : 1;
      if (m < 0.6) { u.az -= Math.sign(grade) * 1.2 * step; say(loc, 'slide', 'A company stops believing in the cliff face and slides off it.'); }
      else say(loc, 'face', 'A company with conviction fights on the cliff face as if it were a floor.');
    }
    // two clocks: the far half of the field runs slow
    if (L.twoClocks && u.ax > 0 && u._locX != null) { u.ax = u._locX + (u.ax - u._locX) * 0.6; u.az = u._locZ + (u.az - u._locZ) * 0.6; }
    u._locX = u.ax; u._locZ = u.az;
  }
  if (L.drift && Math.floor(st.t / 30) !== (st._driftSaid | 0)) { st._driftSaid = Math.floor(st.t / 30); if (st._driftSaid) say(loc, null, 'The ground has moved again. The hill is not where it was.'); }
  return loc;
}

export function status(bf) {
  const loc = bf && bf.ground && bf.ground.locale;
  if (!loc) return '';
  const L = loc.laws;
  const bits = [loc.formation.name];
  if (L.climb > 1) bits.push('heavy');
  if (L.leap) bits.push('light');
  if (L.conviction) bits.push('conviction');
  if (L.twoClocks) bits.push('two clocks');
  if (L.drift) bits.push('drifting');
  if (L.roof) bits.push('a roof');
  if (L.pieces) bits.push('in pieces');
  if (L.deadShore) bits.push('dead shore');
  return `LOCALE · ${bits.join(' · ')}`;
}

/** Canvas marks for the roof, the void's edge and the dead shore. The CP437 overlay stands down once this has drawn. */
export function paint(ctx, bf, at) {   // V1162_FIELD_PICTURE
  const G = bf && bf.ground, loc = G && G.locale;
  if (!ctx || !loc || typeof at !== 'function') return false;
  const relief = (bf.g && bf.g.relief) || 1;
  const L = loc.laws || {};
  ctx.save();
  ctx.lineWidth = 1;
  if (L.roof) {
    ctx.strokeStyle = '#8a8f98';
    for (let x = X0; x <= X1; x += 8) for (let z = Z0; z <= Z1; z += 12) {
      const p = at(x, 6.5, z);
      if (!p) continue;
      ctx.beginPath(); ctx.moveTo(p.x - 3, p.y - 6); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y - 6); ctx.stroke();
    }
  }
  ctx.fillStyle = L.pieces ? '#b39ddb' : '#5a5048';
  for (let x = X0; x <= X1; x += 6) for (let z = Z0; z <= Z1; z += 6) {
    const cell = G.at(x, z);
    if (!cell.void) continue;
    const edge = !G.at(x + 1.5, z).void || !G.at(x - 1.5, z).void || !G.at(x, z + 1.5).void || !G.at(x, z - 1.5).void;
    if (!edge) continue;
    const p = at(x, cell.h * relief + 0.1, z);
    if (!p) continue;
    ctx.fillRect(p.x, p.y, 3, 3);
  }
  if (L.deadShore) {
    ctx.strokeStyle = '#9fd8e8';
    ctx.beginPath();
    let moved = false;
    for (let z = Z0; z <= Z1; z += 4) {
      const p = at(X1 - 2, 0.15, z);
      if (!p) continue;
      if (!moved) { ctx.moveTo(p.x, p.y); moved = true; } else ctx.lineTo(p.x, p.y);
    }
    if (moved) ctx.stroke();
  }
  ctx.restore();
  return true;
}

export function overlay(bf, cam, W, H) {
  const G = bf && bf.ground, loc = G && G.locale;
  if (!loc || bf.localePainted) return [];   // V1162_FIELD_PICTURE
  const out = [];
  const relief = (bf.g && bf.g.relief) || 1;
  const put = (x, y, z, ch, ink, lift = 0) => { const p = project(x, y, z, cam, W, H); if (p) out.push({ sx: p.sx, sy: p.sy, depth: Math.max(0.05, p.depth - 2.6 - lift), ch, ink }); };
  const L = loc.laws;
  // the roof: stalactites hang over the field
  if (L.roof) for (let x = X0; x <= X1; x += 4) for (let z = Z0; z <= Z1; z += 6) put(x + Math.sin(z) * 1.5, 6.5 + Math.sin(x * 0.7 + z) * 0.8, z, 'V', '#8a8f98', 0.5);
  // the void's edges, and a formation's own void
  for (let x = X0; x <= X1; x += 1.5) for (let z = Z0; z <= Z1; z += 1.5) {
    const g = G.at(x, z);
    if (!g.void) continue;
    const edge = !G.at(x + 1.5, z).void || !G.at(x - 1.5, z).void || !G.at(x, z + 1.5).void || !G.at(x, z - 1.5).void;
    if (edge) put(x, G.at(x, z).h * relief + 0.1, z, '▒', L.pieces ? '#b39ddb' : '#5a5048', 0.1);
  }
  // the dead shore: the tide line, far out
  if (L.deadShore) for (let z = Z0; z <= Z1; z += 2) put(X1 - 2 + Math.sin(z * 0.3), 0.15, z, '≈', '#9fd8e8', 0.1);
  return out;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  if (FORMATIONS.length !== 12) problems.push(`${FORMATIONS.length} formations, not twelve`);
  for (const f of FORMATIONS) for (let k = 0; k < 200; k++) { const x = X0 + (k * 37) % NX, z = Z0 + (k * 53) % NZ; const h = f.h(x, z); if (!(h >= -0.01 && h <= 1.01)) problems.push(`${f.id} is out of 0..1 at ${x},${z}: ${h}`); }
  // the cube round-trips through the field's own reader and matches the recipe
  const bytes = cubeBytes();
  if (bytes.length !== 8 + (3 + 6) + (3 + 1) + (3 + 1) + FORMATIONS.length * NZ * NX * 4 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'NDC1') problems.push('the cube\'s bytes are not NDC1 of the right size');
  const dec = ndcDecoder();
  if (typeof dec === 'function') {
    const c = dec(bytes);
    if (c.rank !== 3 || c.dims[0].name !== 'locale' || c.dims[0].size !== FORMATIONS.length) problems.push('the cube decodes to the wrong shape');
    useCube(c);
    let worst = 0;
    for (const f of FORMATIONS) for (let k = 0; k < 100; k++) { const x = X0 + (k * 37) % NX, z = Z0 + (k * 53) % NZ; worst = Math.max(worst, Math.abs(heightAt(f, x, z) - clamp01(f.h(x, z)))); }
    useCube(null);
    if (worst > 1e-4) problems.push(`the cube disagrees with the recipe by ${worst}`);   // f32 cells: 6e-5 is their precision at these magnitudes
  }
  // laws read the lore
  const L = groundLaws;
  if (!(L('frost').climb > 1) || !L('nodes').leap || !L('shadow').conviction || !L('seal').twoClocks || !(L('fire').drift > 0) || !L('caverns').roof || !L('void').pieces || !L('salt').deadShore) problems.push('the ground laws do not read the lore');
  if (L('material').lines.length) problems.push('the Steppe is not the plain case');
  // the pick: hills pick a hill formation more often than a shoreline; the Salt picks shores
  const flat = { at: () => ({ h: 0.33, water: false, wood: false, road: false }) };
  const hills = {}; for (let s = 0; s < 60; s++) { const f = pickFor({ hills: 4, mountain: 1 }, 'material', s); hills[f.id] = (hills[f.id] | 0) + 1; }
  if ((hills.shoreline | 0) + (hills.riverbend | 0) > 6) problems.push(`hills picked the shore ${(hills.shoreline | 0) + (hills.riverbend | 0)} times in 60`);
  const salt = {}; for (let s = 0; s < 60; s++) { const f = pickFor({ water: 3, sand: 2 }, 'salt', s); salt[f.id] = (salt[f.id] | 0) + 1; }
  if ((salt.shoreline | 0) < 8) problems.push(`the Salt picked a shoreline ${salt.shoreline | 0} times in 60`);
  // laid over flat ground, a pass is high at the walls and low in the floor; a sinkhole's middle is void; a shoreline's east is water
  const pass = lay(flat, { id: 'pass', planeId: 'material' });
  if (!(pass.at(-12, 0).h > pass.at(0, 0).h + 0.25)) problems.push('a pass has no walls');
  const sink = lay(flat, { id: 'sinkhole', planeId: 'material' });
  if (!sink.at(0, 0).void || sink.at(20, 20).void) problems.push('the sinkhole is not void in the middle, or is at the edge');
  const shore = lay(flat, { id: 'shoreline', planeId: 'salt' });
  if (!shore.at(20, 0).water || shore.at(-10, 0).water) problems.push('the shoreline\'s sea is not to the east');
  // the laws at work: a company in the void is put back; a drifting plane moves the hill
  const mk = (x, z, kind) => ({ side: 'left', i: 0, ax: x, az: z, men0: 100, men: 100, marks0: 5, marks: 5, order: 'move', fig: { kind: kind | 0 }, morale: 1 });
  const bf = { ground: sink, units: [mk(0, 0)], left: [], right: [], g: { relief: 1 } };
  bf.units[0]._locX = 8; bf.units[0]._locZ = 0;
  tick(bf, 0.05);
  if (bf.units[0].ax !== 8) problems.push('a company stood in the sinkhole');
  const drift = lay(flat, { id: 'ridge', planeId: 'fire' });
  const crest = (G) => { let best = -1, at = 0; for (let z = Z0; z <= Z1; z++) { const h = G.at(0, z).h; if (h > best) { best = h; at = z; } } return at; };
  const c0 = crest(drift); const bf2 = { ground: drift, units: [], left: [], right: [], g: { relief: 1 } };
  for (let k = 0; k < 2000; k++) tick(bf2, 0.05);
  if (c0 !== 4 || Math.abs(crest(drift) - c0) < 1) problems.push(`the Ember's ground did not drift (crest ${c0} -> ${crest(drift)})`);   // measured 1.4 at this phase; the amplitude is 4
  if (!/LOCALE · a ridge · drifting/.test(status(bf2))) problems.push(`the bar reads "${status(bf2)}"`);
  const locBf = { ground: shore, g: { relief: 1 } };
  const cam = { x: 0, z: -28, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
  const before = overlay(locBf, cam, 80, 40);
  locBf.localePainted = true;
  if (before.length && overlay(locBf, cam, 80, 40).length) problems.push('the locale was drawn again after the painter');
  locBf.localePainted = false;
  const rec = new Proxy({}, { get: (_, k) => (k === 'canvas' ? null : () => 0), set: () => true });
  if (!paint(rec, locBf, () => ({ x: 8, y: 8 }))) problems.push('the locale painter drew nothing');
  return problems;
}
