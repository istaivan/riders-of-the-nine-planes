// chasm.js - V1236_CHASM_BRIDGES (Riders 12.36, Claude Opus 5.5). THE BRIDGE OVER THE CHASM.
//
// Douglas, 2026-11-14 (V1224_SOON_CHASM_BRIDGES): "with mountainous peaks next to each other, [you should] be able to have ambitious
// fantasy bridges that go over chasms-between. roadmap that for the fort fights". 2026-11-17: "a common and impressive trope is the
// cantilever bridge that spans like a really deep chasm like thousands of feet of precipice, or connects mountain peaks, look into
// clever varations on this so we have roads in the total war map stuff. obviously this is when the overland adjacent map tiles justify
// it, just like any other situation like that with total war interrelations either with roguelike sections OR overland map sections";
// he is fond of the opening of a 2004 strategy game where the view circles a dark tower over its bridge, rising - THE OPENING FLIGHT
// below is our own camera move (an orbit that climbs), and every span here is our own: the great span to a fortress on a peak is as old
// as castles (a causeway and a drawbridge over a rock-cut ditch, a span to a sea stack, a keep reached only by its bridge).
//
// WHEN (the March's own tiles justify it):
//   THE GORGE - a ROAD runs on (or beside) the square and MOUNTAINS stand on both opposite sides of it (north and south, or east and
//               west): the road crosses the cleft between them by a bridge;
//   THE BRINK - the square stands at the edge of the UNMADE (the Unmaking): the drop is thousands of feet of nothing, and the road goes
//               over it on whatever the builders could cantilever out.
// THE FIELD (river.js lays it, as a river with no water and no ford): a cleft across the field, CHASM_W wide, carved to the bottom;
// the SPAN its one way across, one company wide; the attacker takes the far bridgehead, the defender holds it (river.js's own rules:
// nobody crosses but at a crossing; a company on the bridge cannot form; the far bank held HOLD seconds is crossed).
// THE SPANS (each its width, its pace, its glyphs, its line):
import { traitsOf } from './mounttraits.js';

export const MARK = 'V1236_CHASM_BRIDGES';
export const CHASM_W = 6;      // field units, lip to lip (a river is 3.2)
export const SPANS = Object.freeze({
  cantilever: { name: 'a cantilevered bridge', w: 2.2, pace: 1.0, deck: '═', rail: '╪', under: '╲', line: 'Two arms were built out from either lip until they met over the middle: the join is a single keystone of iron, and the wind sings in it.' },
  arch:       { name: 'a stone arch', w: 2.6, pace: 1.0, deck: '═', rail: '│', under: '∩', line: 'One arch of dressed stone, keystoned over the drop; it has carried the road for longer than the road has had a name.' },
  chain:      { name: 'a chain bridge', w: 1.8, pace: 0.7, deck: '≈', rail: '┼', under: '·', line: 'Planks on chains slung between anchor-towers: it sways under a company, and a company on it crosses slow.' },
  rockarch:   { name: 'the rock arch', w: 2.0, pace: 0.9, deck: '▀', rail: '▓', under: '▒', line: 'Nobody built it: the mountain left an arch of its own rock over the cleft, and the road was cut across its back.' },
  piers:      { name: 'a causeway on piers', w: 2.4, pace: 1.0, deck: '═', rail: '│', under: '╥', line: 'A causeway stepping across the gorge on piers as tall as towers, each one founded on a ledge of the far wall below.' },
});
const ORDER = ['cantilever', 'arch', 'chain', 'rockarch', 'piers'];
let ON = true;
export function setChasms(v) { ON = !!v; return ON; }
export function chasmsOn() { return ON; }

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
const tileAt = (tiles, x, y) => (tiles && tiles[y] && tiles[y][x]) || null;

/** The March's justification for a chasm at (x, y): { why: 'gorge'|'brink', axis: 'ns'|'ew' } or null. */
export function chasmAt(tiles, x, y) {
  if (!ON || !tiles) return null;
  const here = tileAt(tiles, x, y);
  if (!here || here === 'water' || here === 'ford') return null;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if ((dx || dy) && tileAt(tiles, x + dx, y + dy) === 'unmade') return { why: 'brink', axis: dx !== 0 && dy === 0 ? 'ew' : 'ns' };
  }
  const road = here === 'road' || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tileAt(tiles, x + dx, y + dy) === 'road');
  if (!road) return null;
  const mt = (dx, dy) => tileAt(tiles, x + dx, y + dy) === 'mountain';
  if (mt(0, -1) && mt(0, 1)) return { why: 'gorge', axis: 'ns' };
  if (mt(-1, 0) && mt(1, 0)) return { why: 'gorge', axis: 'ew' };
  return null;
}

/** The span over a chasm, by what the place is (seeded by the square): the brink cantilevers or hangs chains; a gorge has all five. */
// V1238_SKY_CASTLE / V1238_CHASM_DEPTH (Riders 12.38). The sky castle: only a really powerful house's capital, only
// where a mountain stands in or beside its square (the March 3x3 the moat already reads). The deeper cut: the cleft's
// own ground answers lipH - DEPTH, so a flat field's chasm is a drop in the mesh and not only the dark fill.
export const SKY_POWER = 60;   // a "really powerful" house: its defender lord's power, board points (design)
export const DEPTH = 6;        // men of cut below the lips, in ground-height units (the overlay's abyss is drawn 3-5)
let SKY = true, DEEP = true;
export function setSkyCastles(v) { SKY = !!v; return SKY; }
export function setChasmDepth(v) { DEEP = !!v; return DEEP; }
export function depthCut(lipH) { return DEEP ? (lipH || 0.36) - DEPTH : 0; }
/** Does this siege stand on a peak? tiles = the March 3x3 round the fort's square. */
export function skyCastleAt(tiles, o = {}) {
  if (!ON || !SKY || !tiles || o.nest || (o.circuit | 0) > 0) return false;
  if (!o.capital || (o.power | 0) < SKY_POWER || (o.level | 0) < 3) return false;
  return tiles.some((t) => t === 'mountain');
}

// V1239_ROGUELIKE_CHASM - a cleft in a plane section's own tiles: where the plane's family is cavern, void,
// node, kiln or umbra country, a seeded two-tile band of drop with one span across it.
let ROGUE = true;
export function setRoguelikeChasms(v) { ROGUE = !!v; return ROGUE; }
const ROGUE_FAM = new Set(['caverns', 'void', 'nodes', 'kiln']);
export function roguelikeAt(planeDef, seed) {
  if (!ON || !ROGUE || !planeDef) return false;
  const fam = planeDef.family || planeDef.id || '';
  if (!ROGUE_FAM.has(fam) && planeDef.arcana !== 'umbra') return false;
  return hash(`rogue:${planeDef.id || fam}:${seed}`) < 0.65;
}
/** Carve the cleft into a binary tile grid (1 = the drop, the span stays 0). Returns { cells, bridge, axis } or null. */
export function carveRoguelike(tiles, W, H, seed) {
  if (!tiles || !(W > 16) || !(H > 16)) return null;
  let s = (Math.floor(hash(`carve:${seed}`) * 4294967296) >>> 0) || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const ns = rnd() < 0.5;   // the band runs north-south (varying x) or east-west (varying y)
  const cells = [], bridge = [];
  const at = Math.floor((ns ? W : H) * (0.3 + rnd() * 0.4));
  const spanAt = Math.floor((ns ? H : W) * (0.25 + rnd() * 0.5));
  let off = 0;
  const limit = ns ? H : W;
  for (let i = 0; i < limit; i++) {   // V1239_CHASM_EDGE - edge to edge: no walking round the drop's ends
    if (rnd() < 0.3) off += rnd() < 0.5 ? -1 : 1;
    off = Math.max(-4, Math.min(4, off));
    for (let wdt = 0; wdt < 2; wdt++) {
      const x = ns ? at + off + wdt : i, y = ns ? i : at + off + wdt;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.abs(i - spanAt) <= 1) { tiles[y][x] = 0; bridge.push([x, y]); }
      else { tiles[y][x] = 1; cells.push([x, y]); }
    }
  }
  return cells.length > 20 && bridge.length >= 4 ? { cells, bridge, axis: ns ? 'ns' : 'ew' } : null;
}

// V1241_CHASM_RIDE. A crossing must end on a solid bank within this stride.
export function isDrop(world, x, y) {
  return !!(world && world.chasmMask && world.chasmMask[y] && world.chasmMask[y][x]);
}

export function canGlide(mount) {
  const traits = traitsOf(mount);
  return traits.flight || traits.hover;
}

export function glideLanding(world, x, y, dx, dy, steps = 5) {
  if (!isDrop(world, x, y) || Math.abs(dx) + Math.abs(dy) !== 1) return null;
  for (let cost = 2; cost <= Math.min(5, steps); cost++) {
    x += dx; y += dy;
    if (!isDrop(world, x, y)) return world.tiles[y] && world.tiles[y][x] === 0 ? { x, y, cost } : null;
  }
  return null;
}

export function spanFor(why, seed) {
  const r = hash(`span:${why}:${seed}`);
  if (why === 'brink') return r < 0.65 ? 'cantilever' : 'chain';
  // FNV's high bits cluster on keys this alike (measured: 200 seeds never drew the rock arch); scramble before the pick
  return ORDER[Math.floor(r * 9973) % ORDER.length];
}

/** The lines the field says of its chasm and span. */
export function linesOf(why, spanId) {
  const S = SPANS[spanId] || SPANS.cantilever;
  return [
    why === 'sky'
      ? `THE SKY CASTLE: the fort stands on its peak above a deck of cloud, and the only road to its gate goes over the cleft on ${S.name}, one company wide. No ladder and no tower crosses that drop.`
      : why === 'brink'
      ? `THE BRINK: the road runs to the edge of the Unmade and goes over it on ${S.name}. Under it there is a drop of thousands of feet, and then nothing.`
      : `THE GORGE: the road crosses the cleft between two mountains on ${S.name}. Nobody fords a chasm: the span is the only way, one company wide.`,
    S.line,
  ];
}

/** THE OPENING FLIGHT (our own move): the camera circles the far bridgehead's tower and climbs, about one turn over `dur` seconds. */
export const FLIGHT = Object.freeze({ dur: 7.0, turns: 0.85, r0: 22, r1: 12, eye0: 2.5, eye1: 15, pitch0: 0.22, pitch1: 0.95 });
export function flightAt(intro, t) {
  const k = Math.max(0, Math.min(1, t / FLIGHT.dur));
  const e = k * k * (3 - 2 * k);
  const heading = intro.h0 + e * FLIGHT.turns * Math.PI * 2;
  const R = FLIGHT.r0 + (FLIGHT.r1 - FLIGHT.r0) * e;
  return { R, x: intro.tx - Math.sin(heading) * R, z: intro.tz - Math.cos(heading) * R, heading, pitch: FLIGHT.pitch0 + (FLIGHT.pitch1 - FLIGHT.pitch0) * e,   // V1236_CHASM_LOOK - R: game aims the pitch
    eye: FLIGHT.eye0 + (FLIGHT.eye1 - FLIGHT.eye0) * e, done: k >= 1 };
}

export function selfCheck() {
  const p = [];
  const gap = { tiles: [[0,1,1,0]], chasmMask: [[false,true,true,false]] };
  const landing = glideLanding(gap, 1, 0, 1, 0, 3);
  if (!landing || landing.x !== 3 || glideLanding(gap, 1, 0, 1, 0, 2)) p.push('a glide must reach its far bank');
  const W = 8, H = 8, g = Array.from({ length: H }, () => new Array(W).fill('plains'));
  g[3][4] = 'road'; g[2][4] = 'mountain'; g[4][4] = 'mountain';
  const gorge = chasmAt(g, 4, 3);
  if (!gorge || gorge.why !== 'gorge' || gorge.axis !== 'ns') p.push(`a road between two mountains: ${JSON.stringify(gorge)}`);
  const g2 = g.map((row) => row.slice()); g2[3][4] = 'plains';
  if (chasmAt(g2, 4, 3)) p.push('a gorge with no road was bridged');
  const g3 = Array.from({ length: H }, () => new Array(W).fill('plains')); g3[5][5] = 'unmade';
  const brink = chasmAt(g3, 4, 4);
  if (!brink || brink.why !== 'brink') p.push('the brink of the Unmade was not a chasm');
  if (chasmAt(Array.from({ length: H }, () => new Array(W).fill('plains')), 4, 4)) p.push('open plains were a chasm');
  const g4 = g.map((row) => row.slice()); g4[3][4] = 'water';
  if (chasmAt(g4, 4, 3)) p.push('a river square was made a chasm (the river is its own field)');
  const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(spanFor('gorge', i));
  if (seen.size !== ORDER.length) p.push(`a gorge's spans: ${[...seen].join(',')}`);
  for (let i = 0; i < 50; i++) { const s = spanFor('brink', i); if (s !== 'cantilever' && s !== 'chain') p.push(`the brink spanned by ${s}`); }
  const f0 = flightAt({ tx: 0, tz: 10, h0: 0 }, 0), f1 = flightAt({ tx: 0, tz: 10, h0: 0 }, FLIGHT.dur);
  if (!(f1.eye > f0.eye && f1.pitch > f0.pitch && f1.done && !f0.done && Math.abs(f1.heading - f0.heading) > Math.PI)) p.push('the opening flight does not circle and climb');
  setChasms(false); const off = chasmAt(g, 4, 3); setChasms(true); if (off) p.push('setChasms(false) still bridged');
  return p;
}
