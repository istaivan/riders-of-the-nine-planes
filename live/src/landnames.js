// ============================================================================
// LANDNAMES — v11.43. The land has names, at every scale, and they are new
// every run.
//
// Douglas, 2026-10-20: "should house leaders have regnal numbers of their
// less-than-emperor fiefdom peerages, which likewise brings up what is their
// house to be named ... Mostly their territories should be logically named as
// an aggregate ... like 'you are now Baron of Fuzzknob, but you added more
// towns so you're VisCount Whingadoodle' where Whingadoodle in this
// description is some large geographic feature like a subcontinent ... make
// procedural geographic regions within the planes that are never the same
// each time the game is launched or never the same each different
// session/run, and i think that's both of those."
//
// THE SCALES. A title is named for the largest piece of land its holder
// actually holds at that rank; the lesser titles take the smaller pieces.
//
//   county    one section of a plane (a parcel's ground)      baron, jarl
//   vale      a block of up to 2x2 sections (dale, fen, wold)  viscount .. writ-thane
//   land      the plane's great feature (a subcontinent,       earl .. rim-warden
//             a range, a sea-coast) — one per plane
//   marches   the march between the two planes held most       duke .. unmaking-duke
//   dominion  one name over the Nine                           prince and above
//
// THE NAMES are grown from syllables chosen by the plane's arcanum (Ember's
// are hard and burnt, Rime's are Norse-cold, Umbra's are low and wet), seeded
// by the run, the plane and the place. Two runs never share a map of names;
// one run never renames a place. Nothing is drawn from any real map.
// ============================================================================

/** Peer weight (peerage.js PEERS) to the scale of land a title is named for. */
export function scaleForWeight(weight) {
  const w = weight | 0;
  if (w <= 1) return 'county';
  if (w <= 4) return 'vale';
  if (w <= 10) return 'land';
  if (w <= 14) return 'marches';
  return 'dominion';
}
export const SCALES = ['county', 'vale', 'land', 'marches', 'dominion'];

// Syllables by arcanum: onsets and codas that sound like that kind of ground.
const SYLLABLES = {
  verdure: { on: ['Bram', 'Fen', 'Hollin', 'Whin', 'Ashby', 'Thorn', 'Bryn', 'Lark', 'Elder', 'Moss', 'Fuzz', 'Withy'],
             co: ['ley', 'wick', 'mere', 'hold', 'dale', 'sty', 'combe', 'knob', 'fold', 'brook', 'stead', 'garth'] },
  ember:   { on: ['Cind', 'Brand', 'Scor', 'Ash', 'Kiln', 'Fell', 'Char', 'Sear', 'Clink', 'Smelt', 'Slag', 'Ember'],
             co: ['horn', 'reach', 'pit', 'fast', 'gard', 'scar', 'mark', 'hollow', 'crag', 'wold', 'forge', 'heath'] },
  rime:    { on: ['Hoar', 'Rime', 'Frost', 'Isen', 'Sleet', 'Glim', 'Winn', 'Cold', 'Skel', 'Haf', 'Snae', 'Tarn'],
             co: ['holm', 'fjord', 'mere', 'tarn', 'skerry', 'strand', 'vik', 'gard', 'ness', 'fell', 'by', 'thwaite'] },
  umbra:   { on: ['Gloam', 'Dusk', 'Mur', 'Sable', 'Hush', 'Wan', 'Morrow', 'Vesp', 'Umber', 'Shade', 'Whinga', 'Lour'],
             co: ['mire', 'hollow', 'deep', 'barrow', 'fen', 'doodle', 'nook', 'well', 'moor', 'grave', 'sump', 'wallow'] },
  aether:  { on: ['Sol', 'Aur', 'Bright', 'Lum', 'Coel', 'Ster', 'Gild', 'Zen', 'Halo', 'Clar', 'Vane', 'Chime'],
             co: ['spire', 'reach', 'mount', 'vale', 'crown', 'height', 'span', 'arch', 'gate', 'rise', 'peal', 'ward'] },
};

/** Middle syllables: vowel-led, so any onset and coda join cleanly. */
const MIDS = ['a', 'e', 'i', 'o', 'an', 'en', 'in', 'ow', 'er', 'el'];

/** The kind of feature at each scale, by arcanum: what a vale or a land IS there. */
const FEATURES = {
  verdure: { vale: ['Holt', 'Vale', 'Wold', 'Weald'], land: ['Weald', 'Greenreach', 'Shire-Continent', 'Long Downs'] },
  ember:   { vale: ['Scarp', 'Flats', 'Wastes', 'Caldera'], land: ['Cinder Continent', 'Burning Range', 'Ashlands', 'Great Rift'] },
  rime:    { vale: ['Strand', 'Fells', 'Moor', 'Firth'], land: ['Ice-Shield', 'White Range', 'Frost Coast', 'Glacier Sea'] },
  umbra:   { vale: ['Fen', 'Hollows', 'Moor', 'Mires'], land: ['Underreach', 'Gloaming Sea', 'Low Continent', 'Long Chasm'] },
  aether:  { vale: ['Heights', 'Vale', 'Downs', 'Terraces'], land: ['High Plateau', 'Spires', 'Bright Expanse', 'Bell Range'] },
};

/** A 32-bit mix of the run seed and any number of parts (strings or numbers). */
export function mixKey(seed, ...parts) {
  let h = (seed >>> 0) ^ 0x9e3779b9;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  }
  return (h ^ (h >>> 16)) >>> 0;
}

/** A proper name of one or two syllable pairs, in the arcanum's sound. */
export function nameFrom(seed, arcana, ...parts) {
  const sy = SYLLABLES[arcana] || SYLLABLES.verdure;
  const h = mixKey(seed, arcana, ...parts);
  const on = sy.on[h % sy.on.length];
  const co = sy.co[(h >>> 8) % sy.co.length];
  // one name in four takes a middle syllable, so the map is not all two-beat;
  // a vowel-led joiner, so the seam never jams consonants ("Whinbrfold")
  const pick = ((h >>> 16) % 4) === 0 ? MIDS[(h >>> 20) % MIDS.length] : '';
  const mid = /[aeiou]$/i.test(on) || /^[aeiou]/i.test(co) ? '' : pick;   // never two vowels at a seam ("Coelaarch")
  // V1143_SEAM — Moss + stead is Mosstead, never Mossstead: one letter at a doubled seam
  const tail = on + mid;
  return tail.slice(-1).toLowerCase() === co.charAt(0).toLowerCase() ? tail + co.slice(1) : tail + co;
}

/** The plane's lattice width/height (reach.js shapeOf), passed in to keep this pure. */
function blockOf(rx, ry) { return { bx: Math.floor((rx | 0) / 2), by: Math.floor((ry | 0) / 2) }; }

/** The county of one section. */
export function countyName(seed, plane, rx, ry) {
  return nameFrom(seed, plane.arcana, 'county', plane.id, rx | 0, ry | 0);
}

/** The vale a section lies in: its 2x2 block of the plane. */
export function valeName(seed, plane, rx, ry) {
  const { bx, by } = blockOf(rx, ry);
  const feat = (FEATURES[plane.arcana] || FEATURES.verdure).vale;
  const h = mixKey(seed, 'vale-kind', plane.id, bx, by);
  return `the ${nameFrom(seed, plane.arcana, 'vale', plane.id, bx, by)} ${feat[h % feat.length]}`;
}

/** The plane's great feature — the subcontinent, the range, the coast. */
export function landName(seed, plane) {
  const feat = (FEATURES[plane.arcana] || FEATURES.verdure).land;
  const h = mixKey(seed, 'land-kind', plane.id);
  return `the ${nameFrom(seed, plane.arcana, 'land', plane.id)} ${feat[h % feat.length]}`;
}

/** The march between two planes (order does not matter). */
export function marchesName(seed, a, b) {
  const [p, q] = [a, b].sort((x, y) => String(x.id).localeCompare(String(y.id)));
  return `the ${nameFrom(seed, p.arcana, 'marches', p.id, q.id)}-${nameFrom(seed, q.arcana, 'marches2', p.id, q.id)} Marches`;
}

/** One name over the Nine, for the run. */
export function dominionName(seed) {
  return `the Dominion of ${nameFrom(seed, 'aether', 'dominion')}`;
}

/**
 * THE LAND A HOLDER HOLDS, at every scale, largest first. `holdings` is a
 * list of { planeId, rx, ry, parcels } (a holding's seat section and its
 * parcels); `planes` maps id -> { id, arcana }. Returns
 *   [{ scale, place, planeId }]   one entry per scale reached, and below the
 *   principal, the smaller places of the principal's seat.
 */
export function landsOf(seed, holdings, planes) {
  const byPlane = new Map();
  for (const h of holdings || []) {
    if (!h || !h.planeId || !planes[h.planeId]) continue;
    const row = byPlane.get(h.planeId) || { planeId: h.planeId, parcels: 0, seat: null };
    row.parcels += Math.max(1, h.parcels | 0);
    if (!row.seat) row.seat = { rx: h.rx | 0, ry: h.ry | 0 };
    byPlane.set(h.planeId, row);
  }
  const ranked = [...byPlane.values()].sort((a, b) => b.parcels - a.parcels || String(a.planeId).localeCompare(String(b.planeId)));
  if (!ranked.length) return [];
  const top = ranked[0];
  const plane = planes[top.planeId];
  const out = [];
  out.push({ scale: 'dominion', place: dominionName(seed), planeId: null });
  if (ranked.length >= 2) out.push({ scale: 'marches', place: marchesName(seed, plane, planes[ranked[1].planeId]), planeId: top.planeId });
  out.push({ scale: 'land', place: landName(seed, plane), planeId: top.planeId });
  out.push({ scale: 'vale', place: valeName(seed, plane, top.seat.rx, top.seat.ry), planeId: top.planeId });
  out.push({ scale: 'county', place: countyName(seed, plane, top.seat.rx, top.seat.ry), planeId: top.planeId });
  // the other planes' lands, as further lesser titles
  for (const r of ranked.slice(1)) out.push({ scale: 'land', place: landName(seed, planes[r.planeId]), planeId: r.planeId, other: true });
  return out;
}

/**
 * The seats a title roll names, principal first: the land at the title's own
 * scale, then each smaller scale of the same seat, then other planes' lands.
 * A scale the holder has not reached (marches with one plane) steps down.
 */
export function titleSeats(seed, weight, holdings, planes) {
  const lands = landsOf(seed, holdings, planes);
  if (!lands.length) return [];
  const want = SCALES.indexOf(scaleForWeight(weight));
  const main = lands.filter((l) => !l.other);
  let start = main.findIndex((l) => SCALES.indexOf(l.scale) <= want);
  if (start < 0) start = main.length - 1;
  const seats = main.slice(start).map((l) => ({ place: l.place, kind: l.scale }));
  for (const l of lands.filter((x) => x.other)) seats.push({ place: l.place, kind: 'land' });
  return seats;
}

export function selfCheck() {
  const problems = [];
  const planes = { material: { id: 'material', arcana: 'verdure' }, fire: { id: 'fire', arcana: 'ember' } };
  const a = countyName(7, planes.material, 1, 0), b = countyName(8, planes.material, 1, 0);
  if (a === countyName(7, planes.material, 1, 0) && a !== b) { /* stable within a run, new across runs */ } else problems.push('a county is not stable in a run or not new across runs');
  if (valeName(7, planes.material, 0, 0) !== valeName(7, planes.material, 1, 1)) problems.push('one 2x2 block holds two vales');
  if (scaleForWeight(0) !== 'county' || scaleForWeight(2) !== 'vale' || scaleForWeight(5) !== 'land' || scaleForWeight(11) !== 'marches' || scaleForWeight(19) !== 'dominion') problems.push('the scales do not follow the peerage');
  const seats = titleSeats(7, 2, [{ planeId: 'material', rx: 1, ry: 0, parcels: 3 }], planes);
  if (!seats.length || seats[0].kind !== 'vale' || seats[1].kind !== 'county') problems.push('a viscount is not named for a vale, with the county below');
  const two = titleSeats(7, 11, [{ planeId: 'material', rx: 0, ry: 0, parcels: 9 }, { planeId: 'fire', rx: 0, ry: 0, parcels: 5 }], planes);
  if (two[0].kind !== 'marches') problems.push('a duke of two planes is not named for the marches');
  const lone = titleSeats(7, 11, [{ planeId: 'material', rx: 0, ry: 0, parcels: 9 }], planes);
  if (lone[0].kind !== 'land') problems.push('a duke of one plane does not step down to the land');
  return problems;
}
