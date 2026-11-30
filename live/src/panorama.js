// ============================================================================
// PANORAMA — the Specula of the planes, and the Aleph that holds them all.
// v11.10.
//
// Douglas, 2026-10-18: "lets institute the planar-wide minimap but you must
// either Construct or be gifted 'the Panorama for that plane' and then a
// higher wonder of the world that is like the Apollo Program for civ-1 is to
// be able to aggregate the Panoramas and see a Cool Game-wide Realtime Map of
// all the Planes like what their territorial progress of all the factions
// looks like visually and like Civ-4 you can zoom in and out of this 3D
// game-wide SuperPanorama thing. give all these things in-universe impressive
// names and figure out what their unlocks would be. single-plane panoramas
// could be individually item-drops but i want probably the aggregate
// panorama to be a quest or a Wonder of the World" — "and the planar wide
// minimap goes beneath your immediate-map's minimap in the same dimensions,
// on the right edge".
//
// THE NAMES.
//   A SPECULUM, one per realm: "the Speculum of the Ember" and so on. The
//   speculum is the medieval survey-mirror (Speculum Mundi, the mirror of the
//   world): a ground and silvered glass in which a whole plane can be read at
//   once. Holding one draws that plane's lattice beneath your own minimap:
//   every region, who holds it in their own arms, and where you are.
//   THE ALEPH OF THE NINE PLANES, a Wonder of the World (Borges' Aleph: the
//   one point in which all points are seen). Its Apollo: you may break ground
//   only once you hold the Specula of FIVE realms. When it stands, the Atlas
//   opens the SUPERPANORAMA — every realm at once as stacked lattices, each
//   region in its holder's colours from the live board, zoomed from the whole
//   multiverse down to one plane — and your house keeps an eye in every other
//   house (one agent's worth of `spiesOn`), because nothing is hidden from an
//   Aleph.
//
// HOW A SPECULUM IS HAD (three doors):
//   GROUND — at a town of yours, in its Works hall: coin, parchment and iron,
//            for the realm the town stands in.
//   GIVEN  — a house that thinks well of you (favour 8+) and holds ground in
//            a realm may send you that realm's speculum, about one season in
//            ten.
//   FOUND  — a felled outsider leaves its realm's speculum one time in three;
//            a stormed nest one time in twelve.
//
// Pure: realm ids in, names and decisions out. The game owns the drawing.
// ============================================================================

/** What a speculum costs to grind, in a town's Works hall. */
export const GRIND = { coin: 40, parchment: 6, iron: 4 };
/** Specula you must hold before the Aleph's ground can be broken. */
export const ALEPH_NEEDS = 5;
/** The Aleph as a work: its seasons of stone and its needs per season. */
export const ALEPH_WORK = { required: 8, needs: { coin: 30, parchment: 4, iron: 4, salt: 2 } };

const REALM_WORD = {
  reach: 'the Reach', verdure: 'the Verdure', ember: 'the Ember', rime: 'the Rime',
  umbra: 'the Umbra', aether: 'the Aether',
};

/** A realm's own name, from the game's plane names when they are known. */
export function realmName(realm, planes) {
  const p = (planes || []).find((x) => x && x.id === realm);
  // the game's names carry a capital "The" ("The Ember Wastes"); in a phrase it is "the"
  if (p && p.name) return `the ${String(p.name).replace(/^the\s+/i, '')}`;
  return REALM_WORD[realm] || `the ${String(realm || 'unknown').replace(/_/g, ' ')}`;
}

/** "the Speculum of the Ember". */
export function speculumName(realm, planes) {
  return `the Speculum of ${realmName(realm, planes).replace(/^the /, 'the ')}`;
}

/** Does this house hold the speculum of this realm? `held` is { realm: true }. */
export function holds(held, realm) {
  return !!(held && realm && held[realm]);
}

/** How many realms' specula are held. */
export function heldCount(held) {
  return Object.keys(held || {}).filter((k) => held[k]).length;
}

/** Add a realm's speculum; returns true when it is new. */
export function grant(held, realm) {
  if (!held || !realm || held[realm]) return false;
  held[realm] = true;
  return true;
}

/** v11.11 — Flip whether this house holds the speculum of this realm; returns { held, on }. */
export function toggleSpeculum(held, realm) {
  const out = held || {};
  if (!realm) return { held: out, on: false };
  if (out[realm]) delete out[realm];
  else out[realm] = true;
  return { held: out, on: !!out[realm] };
}

/** v11.11 — Flip whether the Aleph of the Nine Planes stands for `holder` in `wonders`; returns { wonder, on }. */
export function toggleAleph(wonders, holder = 'you', holderName = 'your house', atName = 'your seat') {
  const list = Array.isArray(wonders) ? wonders : [];
  let w = list.find((x) => x && x.effect === 'aleph' && x.holder === holder);
  if (!w) {
    w = Object.assign(alephWork(holder), {
      holder, holderName, at: 'your seat', atName,
      progress: ALEPH_WORK.required, done: true, began: 0, feared: false,
    });
    list.push(w);
    return { wonder: w, on: true };
  }
  w.done = !w.done;
  w.progress = w.done ? ((w.required | 0) || ALEPH_WORK.required) : 0;
  return { wonder: w, on: !!w.done };
}

/** May the Aleph's ground be broken? { ok, why }. */
export function alephReady(held) {
  const n = heldCount(held);
  if (n >= ALEPH_NEEDS) return { ok: true, why: '' };
  return { ok: false, why: `The Aleph wants the Specula of ${ALEPH_NEEDS} realms read at once. You hold ${n}.` };
}

/** The Aleph as a Works entry, in the shape wonders.js invents (name, effect, needs, required, line, why). */
export function alephWork(house) {
  return {
    id: `aleph:${house || 'you'}`, name: 'the Aleph of the Nine Planes', effect: 'aleph',
    needs: { ...ALEPH_WORK.needs }, required: ALEPH_WORK.required,
    why: 'the specula of five realms ground into one point of glass, in which every point is seen',
    line: 'the Atlas opens the SuperPanorama of every realm at once, and your house keeps an eye in every other',
  };
}

/** Can a town's hall grind a speculum now? `stores` and `coin` are the purse. */
export function canGrind(stores, coin) {
  const st = stores || {};
  if ((coin | 0) < GRIND.coin) return { ok: false, why: `Grinding a speculum wants ${GRIND.coin} coin; you have ${coin | 0}.` };
  for (const k of ['parchment', 'iron']) {
    if ((st[k] | 0) < GRIND[k]) return { ok: false, why: `Grinding a speculum wants ${GRIND[k]} ${k}; you have ${st[k] | 0}.` };
  }
  return { ok: true, why: '' };
}

/** A drop: a felled outsider one time in three, a stormed nest one time in twelve. */
export function dropOdds(kind) {
  return kind === 'outsider' ? 1 / 3 : kind === 'nest' ? 1 / 12 : 0;
}

/**
 * The SuperPanorama's projection: a realm's lattice as an isometric diamond.
 * Cell (rx, ry) of a realm at layer `layer` maps to screen x, y around the
 * centre (cx, cy). `zoom` scales everything; `focus` is the layer the camera
 * looks at; `gap` is the height between stacked layers.
 */
export function isoPoint(rx, ry, layer, view) {
  const v = view || {};
  const z = Math.max(0.08, v.zoom || 1); // V1182_FARREAD — fifty-five layers may sit inside one view
  const cw = (v.cell || 34) * z, ch = cw * 0.5;
  const gap = (v.gap || 120) * z;
  const x = (v.cx || 0) + (rx - ry) * cw * 0.5;
  const y = (v.cy || 0) + (rx + ry) * ch * 0.5 + (layer - (v.focus || 0)) * gap;
  return { x, y, cw, ch };
}

/**
 * V1148_ALEPH_VIEW — the Aleph's projection, turned and tilted: a cell corner
 * (rx, ry) on layer `layer` rotated by view.yaw about the realm's centre and
 * squashed by view.pitch (0.22 a grazing look, 0.95 nearly overhead), the
 * layers stacked by view.gap. Every cell is drawn from four of these, so a
 * turned grid still tiles.
 */
export function rotPoint(rx, ry, layer, view) {
  const v = view || {};
  const z = Math.max(0.05, v.zoom || 1);
  const cell = (v.cell || 30) * z;
  const c = Math.cos(v.yaw || 0), s = Math.sin(v.yaw || 0);
  const u = rx * c - ry * s, w = rx * s + ry * c;
  const pitch = v.pitch == null ? 0.5 : v.pitch;
  return { x: (v.cx || 0) + u * cell, y: (v.cy || 0) + w * cell * pitch + (layer - (v.focus || 0)) * (v.gap || 110) * z, cell };
}

/** Zoom that stacks n realms inside the viewport, focused on the middle layer. */
export function alephFitZoom(n, gap, H, min) { // V1182_FARREAD
  const layers = Math.max(1, (n | 0) - 1);
  const half = Math.max(1, Math.ceil(layers / 2));
  const cy = (H | 0) / 2 - 30;
  const above = cy - 76;
  const below = (H | 0) - 56 - cy;
  const usable = Math.max(80, Math.min(above, below));
  const z = usable / (half * (gap || 110));
  const floor = typeof min === 'number' ? min : 0.08;
  return Math.max(floor, Math.min(1, z));
}

export function selfCheck() {
  const rp0 = rotPoint(1, 0, 0, { yaw: 0, pitch: 0.5, cell: 10 }), rp1 = rotPoint(1, 0, 0, { yaw: Math.PI / 2, pitch: 0.5, cell: 10 });
  const rotOk = Math.abs(rp0.x - 10) < 1e-9 && Math.abs(rp0.y) < 1e-9 && Math.abs(rp1.x) < 1e-9 && Math.abs(rp1.y - 5) < 1e-9;
  const problems = [];
  const held = {};
  if (!grant(held, 'ember') || grant(held, 'ember')) problems.push('a speculum was granted twice, or not at all');
  if (!holds(held, 'ember') || holds(held, 'rime')) problems.push('holding read wrongly');
  if (alephReady(held).ok) problems.push('the Aleph was ready with one speculum');
  for (const r of ['reach', 'verdure', 'rime', 'umbra']) grant(held, r);
  if (!alephReady(held).ok || heldCount(held) !== 5) problems.push('five specula did not open the Aleph');
  if (speculumName('ember') !== 'the Speculum of the Ember') problems.push(`the name reads "${speculumName('ember')}"`);
  const named = speculumName('fire', [{ id: 'fire', name: 'The Ember Wastes' }]);
  if (named !== 'the Speculum of the Ember Wastes') problems.push(`a plane's own name reads "${named}"`);
  if (canGrind({ parchment: 6, iron: 4 }, 40).ok !== true || canGrind({ parchment: 5, iron: 4 }, 40).ok) problems.push('the grind cost is not held');
  const w = alephWork('you');
  if (w.effect !== 'aleph' || w.required !== 8) problems.push('the Aleph is not a work');
  const a = isoPoint(0, 0, 2, { cx: 100, cy: 100, zoom: 1, focus: 2 }), b = isoPoint(1, 0, 2, { cx: 100, cy: 100, zoom: 1, focus: 2 });
  if (!(b.x > a.x && b.y > a.y)) problems.push('the isometric step does not go right and down');
  const near = isoPoint(0, 0, 3, { cx: 0, cy: 0, zoom: 2, focus: 2 }), far = isoPoint(0, 0, 3, { cx: 0, cy: 0, zoom: 1, focus: 2 });
  if (!(near.y > far.y)) problems.push('zoom does not spread the layers');
  if (dropOdds('outsider') <= dropOdds('nest') || dropOdds('goblin') !== 0) problems.push('the drop odds are wrong');
  const flipH = {};
  if (!toggleSpeculum(flipH, 'ember').on || !holds(flipH, 'ember')) problems.push('toggleSpeculum did not acquire the speculum');
  if (toggleSpeculum(flipH, 'ember').on || holds(flipH, 'ember')) problems.push('toggleSpeculum did not set aside the speculum');
  const flipW = [];
  if (!toggleAleph(flipW, 'you').on || !flipW[0] || !flipW[0].done) problems.push('toggleAleph did not raise the Aleph');
  if (toggleAleph(flipW, 'you').on || flipW[0].done) problems.push('toggleAleph did not lower the Aleph');
  if (!rotOk) problems.push('rotPoint does not turn a quarter turn into the tilted axis');   // V1148_ALEPH_VIEW
  const fit = alephFitZoom(55, 110, 800, 0.08);
  const halfSpan = 27 * 110 * fit;
  if (!(fit < 0.16 && fit >= 0.08 && halfSpan <= 320)) problems.push('fifty-five realms do not fit the Aleph');
  if (alephFitZoom(1, 110, 800, 0.08) !== 1) problems.push('one realm was not left at a full zoom');
  const low = isoPoint(0, 0, 1, { cx: 0, cy: 0, zoom: 0.1, focus: 0, gap: 100, cell: 30 });
  if (Math.abs(low.y - 10) > 0.01) problems.push('a low Aleph zoom was clamped away');
  return problems;
}
