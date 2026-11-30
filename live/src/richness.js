// ============================================================================
// RICHNESS — grades of the same good, and the odd goods of the other planes.
// v11.1.
//
// A tile that already shows a resource is not merely present or absent.
// It is scant, fair, rich, or Prime: four grades of that one good, the way
// a prime crop is the top of its own kind. Fair pays what the good listed.
// Prime pays more of the same store. Nothing here is a second commodity.
//
// The Reach keeps grain, game, ore, reeds, salt, fish and herbs. A March
// that is another plane's open country, and a plane's own floors, show that
// arcana's odd goods instead, on the same squares that already grew an icon.
// A square with no icon is not given one.
// ============================================================================

import { FAR_REACH_GOODS, FAR_ODDITIES } from './farther.js'; // V1181_FARTHER

export const RICHNESS = [
  { id: 'scant', name: 'scant', pay: 1 },
  { id: 'fair', name: 'fair', pay: 2 },
  { id: 'rich', name: 'rich', pay: 3 },
  { id: 'prime', name: 'Prime', pay: 5 },
];
export const FAIR_PAY = 2;
const BY_PAY = Object.fromEntries(RICHNESS.map((g) => [g.pay, g]));

/** The Reach's common goods, keyed by the terrain that already shows them. Amount 2 so the four grades pay 1, 2, 3 and 5 and do not collapse. */
export const REACH_GOODS = {
  plains:   { id: 'grain', name: 'grain', store: 'grain', amount: 2, coin: 0 },
  forest:   { id: 'game', name: 'game', store: 'grain', amount: 2, coin: 0 },
  hills:    { id: 'ore', name: 'ore', store: 'iron', amount: 2, coin: 0 },
  mountain: { id: 'ore', name: 'ore', store: 'iron', amount: 2, coin: 0 },
  swamp:    { id: 'reeds', name: 'reeds', store: 'parchment', amount: 2, coin: 0 },
  sand:     { id: 'salt', name: 'salt', store: 'salt', amount: 2, coin: 0 },
  water:    { id: 'fish', name: 'fish', store: 'grain', amount: 2, coin: 0 },
  scrub:    { id: 'herbs', name: 'herbs', store: 'parchment', amount: 2, coin: 0 },
};

/** Odd goods of the planes that are not the Reach. Each pays a store the towns already keep. */
export const PLANE_ODDITIES = {
  verdure: [
    { id: 'sporevine', name: 'spore-vine', glyph: '♣', color: '#7fe08a', store: 'grain', amount: 2, coin: 0 },
    { id: 'bloompitch', name: 'bloom-pitch', glyph: '●', color: '#d6e86a', store: 'parchment', amount: 2, coin: 0 },
    { id: 'rootglass', name: 'root-glass', glyph: '◊', color: '#9ad7b0', store: 'salt', amount: 2, coin: 0 },
  ],
  ember: [
    { id: 'cindersalt', name: 'cinder-salt', glyph: '◊', color: '#ffb080', store: 'salt', amount: 2, coin: 0 },
    { id: 'slaghoney', name: 'slag-honey', glyph: '●', color: '#ff9a3c', store: 'grain', amount: 2, coin: 1 },
    { id: 'kilnbone', name: 'kiln-bone', glyph: '▲', color: '#e07040', store: 'iron', amount: 2, coin: 0 },
  ],
  rime: [
    { id: 'frostsilk', name: 'frost-silk', glyph: 'π', color: '#e8f4ff', store: 'parchment', amount: 2, coin: 0 },
    { id: 'palemarrow', name: 'pale marrow', glyph: '▲', color: '#d5e6f5', store: 'grain', amount: 2, coin: 0 },
    { id: 'iceink', name: 'ice-ink', glyph: '≡', color: '#9ec9e8', store: 'parchment', amount: 2, coin: 0 },
  ],
  umbra: [
    { id: 'nightpitch', name: 'night-pitch', glyph: '●', color: '#6a5a88', store: 'salt', amount: 2, coin: 1 },
    { id: 'gravesalt', name: 'grave-salt', glyph: '◊', color: '#8a8098', store: 'salt', amount: 2, coin: 0 },
    { id: 'hushiron', name: 'hush-iron', glyph: '◆', color: '#9a90b0', store: 'iron', amount: 2, coin: 0 },
  ],
  aether: [
    { id: 'starpollen', name: 'star-pollen', glyph: '✦', color: '#ffe9a8', store: 'grain', amount: 2, coin: 0 },
    { id: 'latticeglass', name: 'lattice-glass', glyph: '◆', color: '#c8b6ff', store: 'iron', amount: 2, coin: 0 },
    { id: 'voidflax', name: 'void-flax', glyph: 'π', color: '#d4c8ff', store: 'parchment', amount: 2, coin: 0 },
  ],
};

Object.assign(REACH_GOODS, FAR_REACH_GOODS); // V1181_FARTHER
Object.assign(PLANE_ODDITIES, FAR_ODDITIES);
const GOOD_BY_ID = {};
for (const g of Object.values(REACH_GOODS)) GOOD_BY_ID[g.id] = g;
for (const list of Object.values(PLANE_ODDITIES)) for (const g of list) GOOD_BY_ID[g.id] = g;

export function goodById(id) { return GOOD_BY_ID[id] || null; }
export function goodForTerrain(terrainId) { return REACH_GOODS[terrainId] || null; }

function cellHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** The same test the March overlay has used since the icon existed. */
export function reachCommonShows(x, y) { return cellHash(x, y) % 7 === 0; }
/** The same test a plane floor has used. */
export function planeCommonShows(x, y) { return cellHash(x * 3 + 1, y * 5 + 2) % 9 === 0; }

function mix(a, b, c) {
  let h = (Math.imul(a >>> 0, 2246822519) ^ Math.imul(b >>> 0, 3266489917) ^ Math.imul((c | 0) >>> 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/** The grade of this square. The same square is always the same grade. 1/12 scant, 7/12 fair, 3/12 rich, 1/12 Prime. */
export function richnessAt(seedKey, x, y) {
  const roll = mix(hashStr(seedKey), cellHash(x, y), 0x91ce) % 12;
  if (roll === 0) return RICHNESS[0];
  if (roll <= 7) return RICHNESS[1];
  if (roll <= 10) return RICHNESS[2];
  return RICHNESS[3];
}

export function richnessName(good, grade) {
  const name = good || 'good';
  if (!grade) return name;
  if (grade.id === 'prime') return `Prime ${name}`;
  return `${grade.name} ${name}`;
}

/** What a surveyed pile pays. No third field means fair, which is amount × n. */
export function scaledBundle(amount, coin, n, payNumer) {
  const a = amount | 0, c = coin | 0, nn = n | 0;
  if (!(nn > 0)) return { store: 0, coin: 0 };
  if (payNumer == null) return { store: a * nn, coin: c * nn };
  const p = payNumer | 0;
  let store = a > 0 ? Math.floor(a * p / FAIR_PAY) : 0;
  if (a > 0 && p > 0 && store < 1) store = 1;
  const coinOut = c > 0 ? Math.floor(c * p / FAIR_PAY) : 0;
  return { store, coin: coinOut };
}

export function gradeNote(n, payNumer) {
  if (payNumer == null || !(n > 0)) return '';
  const hit = BY_PAY[(payNumer | 0) / n];
  if (hit && hit.pay * n === (payNumer | 0)) return hit.id === 'prime' ? ' (Prime)' : ` (${hit.name})`;
  return ' (mixed grades)';
}

export function gradeInk(grade) {
  const id = grade && grade.id;
  if (id === 'scant') return { alpha: 0.5, scale: 0.85, bold: false };
  if (id === 'rich') return { alpha: 1, scale: 1, bold: true };
  if (id === 'prime') return { alpha: 1, scale: 1.28, bold: true };
  return { alpha: 0.85, scale: 1, bold: false };
}

/** One odd good of this arcana, or null when the arcana has none. */
export function oddityFor(arcana, x, y) {
  const list = PLANE_ODDITIES[arcana];
  if (!list || !list.length) return null;
  return list[mix(hashStr(arcana), cellHash(x, y), 0x0dd1) % list.length];
}

/**
 * The common good on a March square that already shows an icon, or null.
 * Another plane's country uses that plane's odd goods. The Reach keeps its own.
 */
export function commonGoodAt(march, terrainId, x, y) {
  if (!goodForTerrain(terrainId) || !reachCommonShows(x, y)) return null;
  if (march && march.country) {
    const odd = oddityFor(march.flavor && march.flavor.id, x, y);
    if (odd) return odd;
  }
  return goodForTerrain(terrainId);
}

/** The good on a plane floor that already shows an icon, or null. */
export function planeGoodAt(arcana, x, y) {
  if (!planeCommonShows(x, y)) return null;
  return oddityFor(arcana, x, y) || goodForTerrain('forest');
}

/** Stamp the grade and what one worked tile of this good pays, onto the overlay layer. */
export function adorn(layer, seedKey, x, y, good) {
  const grade = richnessAt(seedKey, x, y);
  const g = good || {};
  layer.grade = grade;
  layer.titled = richnessName(g.name || layer.name, grade);
  layer.store = g.store || null;
  layer.amount = g.amount | 0;
  layer.coin = g.coin | 0;
  const got = scaledBundle(layer.amount, layer.coin, 1, grade.pay);
  layer.payStore = got.store;
  layer.payCoin = got.coin;
  if (g.color && !layer.color) layer.color = g.color;
  if (g.glyph && !layer.glyph) layer.glyph = g.glyph;
  return layer;
}

/** The one sentence look and the mouse share. `feeds` is already spaced. */
export function resourceSentence(layer, feeds) {
  if (!layer) return '';
  const title = layer.titled || layer.name || 'a resource';
  const glyph = layer.glyph ? `${layer.glyph} ` : '';
  const bits = [];
  if ((layer.payStore | 0) > 0 && layer.store) bits.push(`${layer.payStore} ${layer.store}`);
  if ((layer.payCoin | 0) > 0) bits.push(`${layer.payCoin} coin`);
  const pay = bits.length ? ` A worked tile pays ${bits.join(' and ')}.` : '';
  const tail = feeds || '';
  if (layer.layer === 'rare') return ` ${glyph}${title} — a rare resource.${pay}${tail}`;
  return ` ${glyph}${title} shows here.${pay}${tail}`;
}

/** The best grade of each good actually showing along a road. No good, no grade invented. */
export function routeGradeLine(showings) {
  const best = new Map();
  for (const s of showings || []) {
    if (!s || !s.name || !s.grade) continue;
    const prev = best.get(s.name);
    if (!prev || s.grade.pay > prev.pay) best.set(s.name, s.grade);
  }
  if (!best.size) return 'The road shows no resource.';
  const bits = [...best.entries()]
    .sort((a, b) => b[1].pay - a[1].pay || String(a[0]).localeCompare(String(b[0])))
    .slice(0, 4)
    .map(([name, g]) => richnessName(name, g));
  return `The road runs ${bits.join(', ')}.`;
}

export function selfCheck() {
  const problems = [];
  const seen = new Set();
  for (let i = 0; i < 240; i++) seen.add(richnessAt('k', i, 3).id);
  if (seen.size !== 4) problems.push(`the grades are not all real: ${[...seen].join(',')}`);
  if (richnessAt('k', 4, 9).id !== richnessAt('k', 4, 9).id) problems.push('a square changed its grade');
  const fair = scaledBundle(3, 4, 2, null);
  if (fair.store !== 6 || fair.coin !== 8) problems.push('a missing grade did not pay fair');
  const fair2 = scaledBundle(3, 4, 2, 4);
  if (fair2.store !== 6 || fair2.coin !== 8) problems.push('an explicit fair pile did not pay fair');
  const oneFair = scaledBundle(2, 0, 1, null);
  const rich = scaledBundle(2, 0, 1, 3);
  const prime = scaledBundle(2, 0, 1, 5);
  const scant = scaledBundle(2, 0, 1, 1);
  if (!(prime.store > rich.store && rich.store > oneFair.store && oneFair.store > scant.store)) problems.push(`the ladder collapsed: ${scant.store}/${oneFair.store}/${rich.store}/${prime.store}`);
  if (scant.store !== 1) problems.push('a scant good paid nothing');
  if (scaledBundle(3, 3, 1, 1).coin !== 1) problems.push('a scant coin vanished');
  if (richnessName('grain', RICHNESS[3]) !== 'Prime grain') problems.push('Prime was not titled Prime');
  if (richnessName('grain', RICHNESS[2]) !== 'rich grain') problems.push('a rich good grew a second name');
  const ember = new Set();
  for (let i = 0; i < 40; i++) ember.add(oddityFor('ember', i, 2).name);
  if (ember.size < 3) problems.push('ember does not show all its odd goods');
  if (oddityFor('nope', 1, 1)) problems.push('an unknown plane invented a good');
  if (commonGoodAt({ country: false }, 'plains', 0, 0) && !reachCommonShows(0, 0)) problems.push('a Reach square grew a good it does not show');
  let countryOdd = false, reachPlain = false;
  for (let i = 0; i < 80; i++) {
    if (!reachCommonShows(i, 1)) continue;
    const c = commonGoodAt({ country: true, flavor: { id: 'aether' } }, 'plains', i, 1);
    const r = commonGoodAt({ country: false, flavor: { id: 'aether' } }, 'plains', i, 1);
    if (c && c.name !== 'grain') countryOdd = true;
    if (r && r.name === 'grain') reachPlain = true;
  }
  if (!countryOdd) problems.push('another plane\'s country still shows only Reach grain');
  if (!reachPlain) problems.push('the Reach lost its grain');
  const line = resourceSentence({ layer: 'resource', glyph: 'π', titled: 'Prime grain', payStore: 5, store: 'grain' }, ' Feeds Wick.');
  if (line.indexOf('Prime grain') < 0 || line.indexOf('5 grain') < 0 || line.indexOf('Feeds Wick') < 0) problems.push(`the hover forgot the grade: ${line}`);
  const road = routeGradeLine([{ name: 'grain', grade: RICHNESS[1] }, { name: 'grain', grade: RICHNESS[3] }, { name: 'ore', grade: RICHNESS[0] }]);
  if (road.indexOf('Prime grain') < 0 || road.indexOf('scant ore') < 0) problems.push(`the road did not keep its best grades: ${road}`);
  if (routeGradeLine([]).indexOf('no resource') < 0) problems.push('an empty road invented a grade');
  return problems;
}
