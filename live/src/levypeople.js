// ============================================================================
// LEVY PEOPLE - V1237_LEVY_PEOPLE (Riders 12.37, Claude Opus 5.5). WHO TURNS OUT FOR THE LEVY, AND WHAT THEY LOOK LIKE.
//
// Douglas, 2026-11-17: "let the species of the peasant levies be whatever the exotic plane suggests not necessarily humans, figure out
// what nonhuman peasant masses look like. also that levies could have monsters that are friendly in them (small amounts)".
//
// WHO: levyfolk.peopleOf decides a countryside's people (one source: the levy book's own record, the KIN homes). On an exotic plane
// most of its folk are that plane's people; on the Material plane most are men. This module only dresses and draws them.
//
// WHAT A NONHUMAN PEASANT MASS LOOKS LIKE (faces.js KIND_LOOK: the palettes, ears and marks the followers' portraits already use):
//   - the crowd's HEADS take the people's skin instead of the livery (the head is rows 1-18 of the 44-row torso tile, measured on
//     mass-atlas.png; the shoulders begin at row 19), one of the people's own skins a figure, so the crowd is not one flat colour;
//   - EARS by kind: point (rimeling, duskborn), leaf (thornborn), fin (fen-kin), plate (brasskin), flat or round (no change drawn);
//   - the kind's MARK: ember flecks rising off ashling heads, frost glints on rimeling shoulders, a leaf sprig on thornborn, a violet
//     haze round duskborn heads, gill-fins on fen-kin, brass rivets on brasskin, a crack across a stonewrought brow;
//   - STONEWROUGHT are broad (the torso drawn 1.15 wide), the rest a man's breadth.
// On the far field (the glyph layer) the head cell takes the skin colour, and a beast mark is the beast's own letter.
//
// THE BEASTS: some countrysides keep a few friendly monsters - the plane's own nest peoples that are not men (nests.js by arcana,
// nestfigures classes), settled among the farms. A sky-reaver is a raider and nobody's neighbour, so the aether planes bring none.
// They add BEAST_SHARE of the levy's weight (one rule, both sides, the board and the field), in heads that weight split by their bulk:
// the form's drawn height (nestfigures SCALE) cubed - an ogre is about three men's weight, a goblin about a third of one.
// One mark of the levy (its middle) is theirs on the field, drawn as their own form.
// ============================================================================

import { KIND_LOOK } from './faces.js';
import { SPECIES, SPECIES_BY_ID } from './nests.js';
import * as NESTFIG from './nestfigures.js';

export const MARK = 'V1237_LEVY_PEOPLE';
let ON = true, BEASTS = true;
export function setLevyPeople(v) { ON = !!v; return ON; }
export function setLevyBeasts(v) { BEASTS = !!v; return BEASTS; }
export function levyPeopleOn() { return ON; }

export const BEAST_SHARE = 0.03;     // the beasts' weight against the levy's
export const BEAST_CHANCE = 35;      // of 100 countrysides that hold such neighbours keep them
export const BEAST_MIN_MARKS = 4;    // a levy drawn in fewer marks has no mark to spare for them
export const HEAD_ROWS = 18 / 44;    // measured: the head in the mass torso tile
export const NOT_NEIGHBOURS = new Set(['skyreavers']);
const FRIEND_INK = '#9a8a62';        // a neighbour, never the nest's red

function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mixInk(a, b, t) {
  const pa = /^#?([0-9a-f]{6})$/i.exec(String(a || '')), pb = /^#?([0-9a-f]{6})$/i.exec(String(b || ''));
  if (!pa || !pb) return a || b;
  const va = parseInt(pa[1], 16), vb = parseInt(pb[1], 16);
  return '#' + [16, 8, 0].map((s) => Math.round(((va >> s) & 255) * (1 - t) + ((vb >> s) & 255) * t).toString(16).padStart(2, '0')).join('');
}

/** The people's look, or null for men (and with the knob off). */
export function lookOf(people) {
  if (!ON || !people || people === 'human') return null;
  const L = KIND_LOOK[people];
  if (!L) return null;
  return { id: people, skins: L.skins, hairs: L.hairs, ears: L.ears, mark: L.mark, eye: L.eyeInk, broad: people === 'stonewrought' ? 1.15 : 1 };
}

/** Friendly beasts a countryside on this arcana keeps, or null. */
export function beastsOf(key, arcana) {
  if (!BEASTS || !key || !arcana) return null;
  const list = SPECIES.filter((s) => s.arcana === arcana && NESTFIG.classOf(s.id) !== 'human' && !NOT_NEIGHBOURS.has(s.id));
  if (!list.length) return null;
  const h = hashStr(`${key}|beasts`);
  if (h % 100 >= BEAST_CHANCE) return null;
  const sp = list[(h >>> 8) % list.length];
  return { id: sp.id, name: sp.name, plural: sp.plural, cls: NESTFIG.classOf(sp.id), glyph: sp.glyph };
}
/** A beast's weight in men: its drawn height cubed. */
export function bulkOf(id) { const s = NESTFIG.scaleOf({ species: id }); return s * s * s; }

/**
 * Dress a levy wing's gear with its people and its beasts (battle.armyOf, every house, the board and the field alike).
 * Returns the new gear; the beasts' weight goes onto the wing's strength and their heads onto its men.
 */
export function dress(gear, w, opts = {}) {
  if (!gear || !w) return gear;
  const people = ON && opts.levyPeople ? String(opts.levyPeople) : null;
  const beast = beastsOf(opts.levyKey, opts.levyArcana);
  if (!people && !beast) return gear;
  const out = Object.assign({}, gear);
  if (people) { out.people = people; out.peopleName = opts.levyPeopleName || null; }
  if (beast) {
    const men = Math.max(0, w.men | 0);
    const n = Math.max(1, Math.round((men * BEAST_SHARE) / Math.max(0.2, bulkOf(beast.id))));
    out.beasts = Object.assign({ n }, beast);
    w.strength = Math.max(1, (w.strength | 0) + Math.round((w.strength | 0) * BEAST_SHARE));
    w.men = men + n;
  }
  const who = out.peopleName ? `${out.peopleName}: ` : '';
  const among = out.beasts ? `; ${out.beasts.n} ${out.beasts.n === 1 ? out.beasts.name : out.beasts.plural} among them, friendly` : '';
  out.line = `${who}${gear.line}${among}`;
  return out;
}

function gearOf(u) { return (u && u.fig && u.fig.levyGear) || null; }
/** The one mark of a levy that its beasts fill (its middle), or -1. */
export function beastMarkOf(u) {
  const g = gearOf(u);
  if (!g || !g.beasts || !BEASTS) return -1;
  const m0 = (u.marks0 | 0) || (u.marks | 0);
  return m0 >= BEAST_MIN_MARKS ? (m0 >> 1) : -1;
}
export function isBeastMark(u, k) { return k === beastMarkOf(u) && k >= 0; }
/** The beasts' form for that mark (nestfigures' own painter), in a neighbour's ink; null otherwise. */
export function beastForm(u, k) {
  if (!isBeastMark(u, k)) return null;
  const f = NESTFIG.formOf({ species: gearOf(u).beasts.id });
  return f ? Object.assign({}, f, { ink: mixInk(f.ink, FRIEND_INK, 0.7) }) : null;
}
/** Height of a mark against a man's: the beasts' form, or 1. `rel` shrinks it where the mark is a mass card's crowd. */
export function markScale(u, k, rel = 1) {
  if (!isBeastMark(u, k)) return 1;
  return NESTFIG.scaleOf({ species: gearOf(u).beasts.id }) * rel;
}
export function markWidth(u, k) {
  if (isBeastMark(u, k)) return NESTFIG.widthOf({ species: gearOf(u).beasts.id });
  const L = lookOf(gearOf(u) && gearOf(u).people);
  return L ? L.broad : 1;
}

/** The far field: a levy mark's glyphs, with the people's skin on the head, or the beasts' own letter and ink. */
export function glyphMark(lmark, u, k) {
  if (!lmark || !ON) return lmark;
  const g = gearOf(u);
  if (isBeastMark(u, k)) {
    const b = g.beasts, ink = mixInk((SPECIES_BY_ID[b.id] || {}).ink || FRIEND_INK, FRIEND_INK, 0.7);
    return Object.assign({}, lmark, { head: b.glyph || lmark.head, headInk: ink, body: ink, weapon: b.glyph || lmark.weapon, buckle: null, beast: b.id });
  }
  const L = lookOf(g && g.people);
  if (!L) return lmark;
  return Object.assign({}, lmark, { headInk: L.skins[(k | 0) % L.skins.length], people: L.id });
}

/**
 * Paint a people's ears and mark on one head: (cx, cy) its centre, rx / ry its half breadth and height, `i` the figure (a fixed
 * variation), `now` the field's clock (the embers rise, the haze breathes).
 */
export function paintHead(ctx, L, cx, cy, rx, ry, i = 0, now = 0) {
  if (!ctx || !L || !(rx >= 0.8)) return false;
  ctx.save();
  const skin = L.skins[(i | 0) % L.skins.length];
  const ears = L.ears;
  if (ears === 'point' || ears === 'leaf' || ears === 'fin' || ears === 'plate') {
    ctx.fillStyle = ears === 'leaf' ? mixInk(skin, '#4f7a2e', 0.4) : skin;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (ears === 'point') { ctx.moveTo(cx + s * rx * 0.8, cy - ry * 0.1); ctx.lineTo(cx + s * rx * 1.75, cy - ry * 0.85); ctx.lineTo(cx + s * rx * 0.95, cy + ry * 0.25); }
      else if (ears === 'leaf') { ctx.ellipse(cx + s * rx * 1.25, cy - ry * 0.2, rx * 0.5, ry * 0.22, s * -0.6, 0, Math.PI * 2); }
      else if (ears === 'fin') { ctx.moveTo(cx + s * rx * 0.85, cy - ry * 0.45); ctx.lineTo(cx + s * rx * 1.6, cy); ctx.lineTo(cx + s * rx * 0.85, cy + ry * 0.45); }
      else { ctx.rect(cx + s * rx * 0.85 - (s < 0 ? rx * 0.45 : 0), cy - ry * 0.3, rx * 0.45, ry * 0.55); }
      ctx.closePath(); ctx.fill();
    }
  }
  const m = L.mark;
  if (m === 'embers') {   // flecks rising off the head, a few a figure, drifting up and fading
    for (let j = 0; j < 3; j++) {
      const t = ((now * 0.9 + (i * 0.37) + j * 0.33) % 1);
      ctx.globalAlpha = 0.9 * (1 - t);
      ctx.fillStyle = j % 2 ? '#ff9a4a' : '#ffd070';
      ctx.fillRect(cx + (j - 1) * rx * 0.6, cy - ry * (1.1 + t * 1.6), Math.max(1, rx * 0.22), Math.max(1, rx * 0.22));
    }
  } else if (m === 'frost') {
    ctx.fillStyle = '#e9f4ff'; ctx.globalAlpha = 0.85;
    for (const s of [-1, 1]) ctx.fillRect(cx + s * rx * 1.1, cy + ry * 1.25, Math.max(1, rx * 0.25), Math.max(1, rx * 0.25));
  } else if (m === 'leaves') {
    ctx.fillStyle = '#5f8a48';
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.2, cy - ry * 1.05, rx * 0.42, ry * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
  } else if (m === 'dusk') {
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(now * 2 + i);
    ctx.fillStyle = '#c39bff';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.5, ry * 1.25, 0, 0, Math.PI * 2); ctx.fill();
  } else if (m === 'rivets') {
    ctx.fillStyle = '#ffe08a';
    for (const s of [-1, 1]) ctx.fillRect(cx + s * rx * 0.45, cy + ry * 0.15, Math.max(1, rx * 0.18), Math.max(1, rx * 0.18));
  } else if (m === 'cracks') {
    ctx.strokeStyle = 'rgba(40,40,40,0.75)'; ctx.lineWidth = Math.max(0.6, rx * 0.12);
    ctx.beginPath(); ctx.moveTo(cx - rx * 0.5, cy - ry * 0.55); ctx.lineTo(cx, cy - ry * 0.2); ctx.lineTo(cx + rx * 0.2, cy + ry * 0.3); ctx.stroke();
  } else if (m === 'gills') {
    ctx.strokeStyle = 'rgba(30,60,40,0.8)'; ctx.lineWidth = Math.max(0.6, rx * 0.1);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * rx * 0.55, cy + ry * 0.3); ctx.lineTo(cx + s * rx * 0.75, cy + ry * 0.75); ctx.stroke(); }
  }
  ctx.restore();
  return true;
}

/** One man of a small levy (the sprite path): a skin wash over the head and the people's ears and mark. */
export function paintSpriteHead(ctx, u, cx, cy, r, k, now) {
  if (!ON || !ctx || isBeastMark(u, k)) return false;
  const L = lookOf(gearOf(u) && gearOf(u).people);
  if (!L || !(r >= 1.5)) return false;
  ctx.save();
  ctx.globalAlpha = 0.55; ctx.fillStyle = L.skins[(k | 0) % L.skins.length];
  ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.75, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return paintHead(ctx, L, cx, cy, r * 0.75, r * 0.85, k, now);
}

export function selfCheck() {
  const problems = [];
  for (const p of ['ashling', 'stonewrought', 'thornborn', 'rimeling', 'duskborn', 'fenkin', 'brasskin']) if (!lookOf(p)) problems.push(`no look for ${p}`);
  if (lookOf('human')) problems.push('a man was given a look');
  const seen = new Set();
  for (const a of ['verdure', 'ember', 'rime', 'umbra', 'aether']) for (let i = 0; i < 400; i++) { const b = beastsOf(`r${i}`, a); if (b) seen.add(`${a}:${b.id}`); }
  if ([...seen].some((s) => s.endsWith(':skyreavers'))) problems.push('a sky-reaver turned out with a levy');
  if (![...seen].some((s) => s.startsWith('rime:'))) problems.push('no rime countryside keeps beasts');
  const w = { men: 3000, strength: 40 };
  const g = dress({ line: 'street clothes, a pitchfork' }, w, { levyPeople: 'ashling', levyPeopleName: 'ashling crofters', levyKey: 'x', levyArcana: null });
  if (g.people !== 'ashling' || !/ashling crofters/.test(g.line) || g.beasts) problems.push('dress lost the people');
  if (Math.abs(bulkOf('ogres') - 1.45 ** 3) > 1e-9) problems.push('an ogre is not its drawn height cubed');
  return problems;
}
