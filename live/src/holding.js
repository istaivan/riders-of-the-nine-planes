// ============================================================================
// THE HOLDING — a parcel as a PLACE with an economy. v8.18.
//
// Douglas, 2026-09-19, three playtest notes in one breath:
//
//   "if you won a parcel's territory, if you leave the Reach it doesn't
//    persist and you have to speak the Y option to reclaim it"
//   "the 4X strategy economy isn't fully wired: if I have 1 parcel I'm already
//    running a deficit, the parcels don't produce resources per turn ... it
//    seems unlikely my only parcel would be all 0's"
//   "completely wire up the resources from the terrain types in its territory
//    like hills etc ... use the environmental cues of the planes to build the
//    economy resource types ... parcels also have gold and item inventory
//    stores ... an 'initial shuffle' where some of the party become the
//    parcel garrison, or the parcel already has a decent garrison, or a
//    spectrum — the entire spectrum"
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Three registers that did not agree. `ascent.holdings` (the roll the player
// reads), the Great Game's `claimed` map (the board), and the Surveyor's Odin
// cadastre (rights, unrest, corridors). Only a DOWRY parcel was ever filed
// with the Surveyor; every other path (the hall's Y, a bought sitting, a
// sworn lord, a conquest, an opening fortune) made a roll entry and nothing
// else. The board's `syncPlayer` then DELETED every 'you' claim that had no
// roll entry — so ground won on the board evaporated on the next step, and
// the campaign season (v7.98) reset the Odin's plane slots underneath the
// Surveyor every season, so a filed parcel could "go over" to nobody. Output
// was one table keyed by the Reach biome above the plane, unread when the
// biome could not be found, and the stores were not even in the save.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// Pure. The economy of ONE holding, from the ground it stands on:
//
//   THE GROUND      a census of the plane's own tiles (terrain.js lithology:
//                   turf, soil, scree, bedrock, marsh, water, ice, ash, salt,
//                   fused glass, roads) plus the arcana seams in its walls,
//                   the plane section's name and the Reach country above it.
//                   Read once when the parcel is entered and kept on the
//                   holding, so it survives the save and reads the same in
//                   every browser. Off-plane (a conquest from afar) it is
//                   drawn from the plane's arcana and section by a fixed
//                   table — every plane has cues, and they are used.
//   THE PRODUCE     the five stores (dominion.js), COIN, and GOODS — named
//                   trade goods the ground gives (ore off bedrock, reeds off
//                   the marsh, salt fish off the water, fused glass off the
//                   Kiln Floor) — scaled by population and the season, plus
//                   what the Surveyor's RIGHTS pay (a Toll is coin, a Mint is
//                   a lot of coin, a Warren is grain and hides).
//   THE STRONGBOX   every parcel keeps its own coin and goods. A season's coin
//                   pays the garrison first, then a share is REMITTED to the
//                   rider's purse by tenure (a seat remits most, conquered
//                   ground least), and the rest waits in the strongbox for
//                   the rider to come to the hall.
//   THE GARRISON    the initial shuffle. When a parcel is entered — by any
//                   road — the ground is held by somebody from that moment,
//                   along a spectrum: a standing garrison that changes its
//                   colours, a levy raised on the spot, a promoted officer
//                   and his squad, one or two followers who stay, or nobody
//                   at all and the unrest that follows.
//
// game.js owns the roll, the board and the Surveyor and calls this for the
// numbers; `adoptHolding` there is the one door every path now goes through.
// ============================================================================

import { STORES, YIELD_BY_BIOME, populationOf } from './dominion.js';
import { LITH, LITH_ID, lithAt } from './terrain.js';
import { RIGHTS, rightsOf, rightSurvives } from './surveyor.js';
import { calcFrontierDefense, calcDemesneYield } from './polybrag.js';
import { FAR_SEAM, FAR_GOODS, FAR_CENSUS, FAR_NUDGE } from './farther.js'; // V1181_FARTHER

// ---------------------------------------------------------------------------
// 1. THE GROUND — what the tiles are, and what each kind gives
// ---------------------------------------------------------------------------

/**
 * What a season of one kind of ground gives, per FULL parcel of it, before
 * population. A parcel is a share of each kind, so a plane that is 60% turf
 * and 40% bedrock pays 0.6 of the first row and 0.4 of the second.
 */
export const LITH_YIELD = {
  sward:   { grain: 6, remounts: 3, coin: 1, good: 'fleeces' },      // the wool clip is sold
  soil:    { grain: 9, coin: 1, good: 'grain sacks' },
  scree:   { iron: 3, coin: 2, good: 'cut stone' },
  stone:   { iron: 6, coin: 3, good: 'ore' },
  crag:    { iron: 5, coin: 2, good: 'ore' },
  marsh:   { salt: 3, grain: 2, good: 'reeds' },
  water:   { salt: 3, coin: 3, good: 'salt fish' },
  ice:     { remounts: 3, salt: 2, good: 'brine blocks' },
  thinice: { salt: 2 },
  ash:     { iron: 3, salt: 2, good: 'cinder glass' },
  salt:    { salt: 9, good: 'salt blocks' },
  glass:   { coin: 5, parchment: 2, good: 'fused glass' },
  road:    { coin: 6 },
  bridge:  { coin: 6 },
  chasm:   {},
  void:    {},
};

/** The arcana seams in a plane's walls: what quarrying them gives. */
export const SEAM_YIELD = {
  verdure: { grain: 2, parchment: 2, good: 'gall ink' },
  rime:    { salt: 2, remounts: 2, good: 'brine blocks' },
  ember:   { iron: 5, good: 'slag iron' },
  aether:  { coin: 5, parchment: 2, good: 'brass filings' },
  umbra:   { parchment: 5, good: 'void-knot ink' },
  ...FAR_SEAM, // V1181_FARTHER
};

/** The goods, and what a factor pays for one. */
export const GOODS = {
  'fleeces':        { worth: 3, of: 'the open turf' },
  'grain sacks':    { worth: 2, of: 'the diggable soil' },
  'cut stone':      { worth: 3, of: 'the scree' },
  'ore':            { worth: 5, of: 'the bedrock' },
  'reeds':          { worth: 2, of: 'the marsh' },
  'salt fish':      { worth: 4, of: 'the water' },
  'brine blocks':   { worth: 3, of: 'the ice' },
  'cinder glass':   { worth: 4, of: 'the burnt ground' },
  'salt blocks':    { worth: 4, of: 'the salt flat' },
  'fused glass':    { worth: 7, of: 'the fused glass' },
  'gall ink':       { worth: 4, of: 'the bramble seams' },
  'slag iron':      { worth: 5, of: 'the slag seams' },
  'brass filings':  { worth: 6, of: 'the brass lattice' },
  'void-knot ink':  { worth: 8, of: 'the void-knot' },
  'hides':          { worth: 3, of: 'the warren' },
  'struck coin':    { worth: 9, of: 'the mint' },
  ...FAR_GOODS, // V1181_FARTHER
};

/**
 * What the Surveyor's RIGHTS pay on top of the ground. The rights table
 * (surveyor.js) already carries a `yield`; that is the abstract figure the
 * cadastre reasons with. This is what it means in the stores.
 */
export const RIGHT_PAYS = {
  toll:      { coin: 4 },
  levy:      { garrison: 2 },                 // men, not coin: the garrison grows
  warren:    { grain: 2, good: 'hides' },
  mint:      { coin: 9, good: 'struck coin' },
  sanctuary: { parchment: 1 },
  wardship:  { coin: 2, parchment: 1 },
};

/** The season's hand on the harvest. Index as campaign.js SEASON_NAMES. */
export const SEASON_MOD = [
  { name: 'thaw',    grain: 0.6, remounts: 0.8, salt: 1.0, iron: 1.0, parchment: 1.0, coin: 0.9 },
  { name: 'grass',   grain: 1.0, remounts: 1.5, salt: 1.0, iron: 1.0, parchment: 1.0, coin: 1.0 },
  { name: 'harvest', grain: 1.6, remounts: 1.0, salt: 1.1, iron: 1.0, parchment: 1.0, coin: 1.2 },
  { name: 'frost',   grain: 0.5, remounts: 0.7, salt: 1.3, iron: 1.1, parchment: 1.2, coin: 0.9 },
];

/**
 * THE CENSUS OF A LOADED PLANE. Counts every open tile's lithology and every
 * wall's arcana seam. `world` is game.js's plane (tiles / lith / decor).
 */
export function censusOfWorld(world, opts = {}) {
  const liths = {};
  const seams = {};
  let open = 0, total = 0;
  if (!world || !world.tiles) return null;
  for (let y = 0; y < (world.h | 0); y++) {
    for (let x = 0; x < (world.w | 0); x++) {
      total++;
      const walled = world.tiles[y] && world.tiles[y][x] !== 0;
      if (walled) {
        const seam = world.lith && world.lith[y] && world.lith[y][x];
        if (seam && SEAM_YIELD[seam]) seams[seam] = (seams[seam] | 0) + 1;
        continue;
      }
      open++;
      const l = LITH[lithAt(world, x, y, opts)];
      const id = l ? l.id : 'sward';
      liths[id] = (liths[id] | 0) + 1;
    }
  }
  return { liths, seams, open, total, of: 'plane' };
}

/**
 * THE CENSUS OF A PLANE YOU ARE NOT STANDING ON. Every plane has cues — its
 * arcana and the name of the section the parcel sits in — and they are used
 * rather than guessed at. Deterministic in (arcana, section, seed).
 */
export function syntheticCensus(arcana, section, seed) {
  const base = {
    verdure: { sward: 50, soil: 20, marsh: 10, water: 8, stone: 7, road: 5 },
    ember:   { ash: 40, scree: 20, stone: 20, glass: 8, road: 7, sward: 5 },
    rime:    { ice: 40, stone: 20, water: 12, thinice: 10, salt: 8, sward: 10 },
    umbra:   { stone: 40, sward: 20, ash: 12, chasm: 10, road: 8, marsh: 10 },
    aether:  { glass: 22, road: 22, stone: 22, sward: 22, water: 6, void: 6 },
    ...FAR_CENSUS, // V1181_FARTHER
  }[arcana] || { sward: 40, stone: 30, road: 15, water: 15 };
  const nudge = {
    'green deep': { sward: 20, marsh: 10 }, 'root galleries': { soil: 30 }, 'bloomfield': { sward: 25, soil: 10 },
    'cinder reach': { ash: 20 }, 'slagworks': { stone: 20, scree: 10 }, 'kiln floor': { glass: 15, ash: 10 },
    'frost halls': { stone: 20 }, 'blue ice': { ice: 25 }, 'still water': { water: 30 },
    'long shadow': { stone: 15, sward: 10 }, 'hushed ground': { marsh: 15 }, 'unlit': { chasm: 15, stone: 10 },
    'thin air': { void: 10, sward: 15 }, 'node fields': { glass: 25 }, 'between': { road: 20, void: 10 },
    ...FAR_NUDGE, // V1181_FARTHER
  };
  const key = String(section || '').toLowerCase().replace(/^the\s+/, '');
  const liths = Object.assign({}, base);
  for (const [k, v] of Object.entries(nudge[key] || {})) liths[k] = (liths[k] | 0) + v;
  // a little grit from the seed, so two parcels of one plane are not twins
  let h = (seed >>> 0) ^ 0x9e3779b9;
  const ids = Object.keys(liths);
  for (let i = 0; i < 3; i++) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    const id = ids[h % ids.length];
    liths[id] = (liths[id] | 0) + 4 + (h % 7);
  }
  const open = Object.values(liths).reduce((a, b) => a + b, 0);
  const seams = {};
  if (arcana && SEAM_YIELD[arcana]) seams[arcana] = Math.round(open * 0.15);
  return { liths, seams, open, total: open + (seams[arcana] | 0), of: 'cues' };
}

/** The Odin's four ground kinds for `cd_add`: 0 open · 1 wood · 2 marsh · 3 crag. */
export function groundCode(h) {
  const g = h && h.ground;
  if (!g || !g.liths || !g.open) return 0;
  const share = (id) => (g.liths[id] | 0) / g.open;
  if (share('stone') + share('scree') + share('crag') > 0.35) return 3;
  if (share('marsh') + share('water') + share('thinice') > 0.3) return 2;
  if (share('sward') > 0.6 && (g.seams && g.seams.verdure)) return 1;
  return 0;
}

/** The ground, in a phrase: the two commonest kinds by share. */
export function groundLine(h) {
  const g = h && h.ground;
  if (!g || !g.liths || !g.open) return 'unsurveyed ground';
  const rows = Object.entries(g.liths).map(([id, n]) => [id, n / g.open]).sort((a, b) => b[1] - a[1]);
  const name = (id) => { const l = LITH.find((x) => x.id === id); return l ? l.name : id; };
  const bits = rows.slice(0, 2).map(([id, s]) => `${Math.round(s * 100)}% ${name(id)}`);
  const seam = g.seams && Object.entries(g.seams).sort((a, b) => b[1] - a[1])[0];
  if (seam && seam[1] > 0) bits.push(`${seam[0]} seams`);
  return bits.join(', ');
}

// ---------------------------------------------------------------------------
// 2. THE PRODUCE — what one holding makes in one season
// ---------------------------------------------------------------------------

/**
 * `ctx`: { season (0..3), rights (bitfield or null), unrest, cutOff, biome
 * (the Reach country above, or null) }. Returns
 * { stores: {grain,...}, coin, goods: [{id, n}], garrison, pop, cutOff }.
 */
export function produce(h, ctx = {}) {
  const out = { stores: {}, coin: 0, goods: [], garrison: 0, pop: populationOf(h), cutOff: !!ctx.cutOff, notes: [] };
  for (const k of STORES) out.stores[k] = 0;
  if (!h) return out;
  if (ctx.cutOff) { out.notes.push('cut off from the seat: it yields nothing'); return out; }
  const season = SEASON_MOD[((ctx.season | 0) % 4 + 4) % 4] || SEASON_MOD[1];
  const scale = 1 + out.pop / 8;
  const acc = {};
  const add = (k, v) => { if (v) acc[k] = (acc[k] || 0) + v; };
  const goods = {};
  const good = (id, w) => { if (id && w > 0) goods[id] = (goods[id] || 0) + w; };

  // the ground, by share
  const g = h.ground;
  if (g && g.liths && g.open > 0) {
    for (const [id, n] of Object.entries(g.liths)) {
      const row = LITH_YIELD[id];
      if (!row) continue;
      const share = n / g.open;
      for (const [k, v] of Object.entries(row)) if (k !== 'good') add(k, v * share);
      if (row.good) good(row.good, share);
    }
    const seamTotal = Object.values(g.seams || {}).reduce((a, b) => a + b, 0);
    if (seamTotal > 0 && g.total > 0) {
      for (const [arc, n] of Object.entries(g.seams || {})) {
        const row = SEAM_YIELD[arc];
        if (!row) continue;
        const share = Math.min(0.5, n / g.total);
        for (const [k, v] of Object.entries(row)) if (k !== 'good') add(k, v * share);
        if (row.good) good(row.good, share * 0.8);
      }
    }
  } else {
    // no census at all: the old biome table, so nothing is ever all zeros
    const table = YIELD_BY_BIOME[ctx.biome] || { grain: 2, iron: 1, salt: 0, remounts: 0, parchment: 0 };
    for (const k of STORES) add(k, table[k] | 0);
  }
  // the country above the plane still trades with the parcel
  if (ctx.biome && YIELD_BY_BIOME[ctx.biome]) {
    for (const k of STORES) add(k, (YIELD_BY_BIOME[ctx.biome][k] | 0) * 0.5);
  }
  // the rights, when unrest has not silenced them
  const rights = ctx.rights == null ? null : rightsOf(ctx.rights);
  if (rights) {
    for (const r of rights) {
      if (!rightSurvives(r, ctx.unrest | 0)) continue;
      const pays = RIGHT_PAYS[r.id];
      if (!pays) continue;
      for (const [k, v] of Object.entries(pays)) {
        if (k === 'good') good(v, 0.5);
        else if (k === 'garrison') out.garrison += v;
        else add(k, v);
      }
    }
  }
  // population and season
  for (const k of STORES) out.stores[k] = Math.max(0, Math.round((acc[k] || 0) * scale * (season[k] || 1)));
  out.coin = Math.max(0, Math.round((acc.coin || 0) * scale * (season.coin || 1)));
  // goods: a share ≥ 0.5 is a unit a season, and a big share two
  for (const [id, w] of Object.entries(goods)) {
    const n = Math.round(w * 1.4);
    if (n > 0) out.goods.push({ id, n });
  }
  out.goods.sort((a, b) => (GOODS[b.id] ? GOODS[b.id].worth : 0) * b.n - (GOODS[a.id] ? GOODS[a.id].worth : 0) * a.n);
  if (h && (h.surveyed || ctx.surveyed)) {
    for (const k of STORES) if (out.stores[k]) out.stores[k] = calcDemesneYield(out.stores[k]);
    if (out.coin) out.coin = calcDemesneYield(out.coin);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. THE STRONGBOX — the parcel's own coin and goods
// ---------------------------------------------------------------------------

export const GOODS_CAP = 24;      // units a strongroom holds before the factor sells

/** The share of a season's coin that goes to the rider, by tenure. */
export function remitShare(h) {
  const t = String((h && h.tenure) || '');
  if (h && h.seat) return 0.7;
  if (/conquest|won/.test(t)) return 0.35;
  if (/fealty/.test(t)) return 0.6;
  if (/bought|resented/.test(t)) return 0.5;
  return 0.5;
}

/**
 * Book one season into the strongbox. `made` is `produce()`'s answer.
 * Returns { wages, remit, kept, sold, grumble } and mutates the holding.
 */
export function account(h, made) {
  h.coin = (h.coin | 0);
  h.goods = Array.isArray(h.goods) ? h.goods : [];
  const out = { wages: 0, remit: 0, kept: 0, sold: 0, soldCoin: 0, grumble: false };
  // goods into the strongroom
  for (const g of made.goods || []) {
    const row = h.goods.find((x) => x.id === g.id);
    if (row) row.n += g.n; else h.goods.push({ id: g.id, n: g.n });
  }
  // the factor sells the overflow
  let units = h.goods.reduce((a, g) => a + g.n, 0);
  while (units > GOODS_CAP && h.goods.length) {
    h.goods.sort((a, b) => (GOODS[a.id] ? GOODS[a.id].worth : 0) - (GOODS[b.id] ? GOODS[b.id].worth : 0));
    const g = h.goods[0];
    g.n -= 1; units -= 1; out.sold += 1;
    out.soldCoin += GOODS[g.id] ? GOODS[g.id].worth : 1;
    if (g.n <= 0) h.goods.shift();
  }
  h.coin += (made.coin | 0) + out.soldCoin;
  // the garrison is paid first, from the parcel's own box
  const men = (h.garrisonStrength | 0);
  out.wages = Math.min(h.coin, Math.ceil(men / 20));
  h.coin -= out.wages;
  if (men > 0 && out.wages < Math.ceil(men / 20)) out.grumble = true;
  // the remittance — V1187_KEPT: a parcel cut off from the seat remits nothing;
  // its garrison above is still paid from its own box (the cadastre rule, holding-side).
  out.remit = (made && made.cutOff) ? 0 : Math.floor(h.coin * remitShare(h));
  h.coin -= out.remit;
  out.kept = h.coin;
  return out;
}

/** Empty the strongbox into the rider's hands. Returns { coin, goods, goodsCoin }. */
export function collect(h) {
  const coin = h.coin | 0;
  const goods = (h.goods || []).map((g) => ({ id: g.id, n: g.n }));
  const goodsCoin = goods.reduce((a, g) => a + (GOODS[g.id] ? GOODS[g.id].worth : 1) * g.n, 0);
  h.coin = 0;
  h.goods = [];
  return { coin, goods, goodsCoin };
}

export function goodsLine(h) {
  const gs = (h && h.goods) || [];
  if (!gs.length) return 'no goods';
  return gs.slice(0, 4).map((g) => `${g.id}×${g.n}`).join(', ') + (gs.length > 4 ? ` +${gs.length - 4}` : '');
}

// ---------------------------------------------------------------------------
// 4. THE INITIAL SHUFFLE — who holds the ground the moment it is yours
// ---------------------------------------------------------------------------

export const SHUFFLE = [
  { id: 'standing-strong', name: 'a standing garrison' },
  { id: 'standing-thin',   name: 'a thin garrison' },
  { id: 'levy',            name: 'a levy raised on the spot' },
  { id: 'detach',          name: 'an officer and his squad' },
  { id: 'followers',       name: 'followers who stay' },
  { id: 'bare',            name: 'nobody' },
];

/**
 * Roll the spectrum. `ctx`: { rights (bits), followers (count of non-officer
 * living companions), officers (count that canDetach), tenure, roll (0..99),
 * roll2 }. Pure — returns a PLAN; game.js applies it.
 *   { kind, standing (men), followers (how many stay), detach (bool), line }
 */
export function garrisonSpectrum(h, ctx = {}) {
  const r = ((ctx.roll | 0) % 100 + 100) % 100;
  const r2 = ((ctx.roll2 | 0) % 100 + 100) % 100;
  const rights = ctx.rights == null ? [] : rightsOf(ctx.rights).map((x) => x.id);
  const levy = rights.includes('levy');
  const t = String(h.tenure || '');
  const conquered = /conquest|won/.test(t);
  const bought = /bought/.test(t);
  const fealty = /fealty/.test(t);
  // the weights — the whole spectrum is always reachable, the ground tilts it
  const w = { 'standing-strong': 14, 'standing-thin': 22, levy: 10, detach: 12, followers: 22, bare: 20 };
  if (levy) { w.levy += 22; w.bare -= 8; }
  if (conquered) { w['standing-strong'] -= 10; w['standing-thin'] += 6; w.bare += 8; }
  if (bought || fealty) { w['standing-strong'] += 12; w['standing-thin'] += 6; w.bare -= 8; }
  // followers stay only when the column can spare them: never the last hand
  if ((ctx.followers | 0) >= 4) w.followers += 12; else if ((ctx.followers | 0) < 2) w.followers = 0;
  if (!(ctx.officers | 0)) w.detach = 0;
  for (const k of Object.keys(w)) w[k] = Math.max(0, w[k]);
  const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  let pick = 'bare';
  let acc = 0;
  const at = (r / 100) * total;
  for (const k of ['standing-strong', 'standing-thin', 'levy', 'detach', 'followers', 'bare']) {
    acc += w[k];
    if (at < acc) { pick = k; break; }
  }
  const plan = { kind: pick, standing: 0, followers: 0, detach: false, line: '' };
  const who = h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'the parcel');
  switch (pick) {
    case 'standing-strong':
      plan.standing = 40 + (r2 % 25);
      plan.line = conquered
        ? `${plan.standing} of the beaten house's men take your colours rather than the road. ${who} has a garrison.`
        : `${who} comes with a garrison already standing: ${plan.standing} men, and a serjeant who has seen lords come and go.`;
      break;
    case 'standing-thin':
      plan.standing = 8 + (r2 % 14);
      plan.line = `A gatehouse watch of ${plan.standing} holds ${who}. Thin, and they know it.`;
      break;
    case 'levy':
      plan.standing = 16 + (r2 % 16);
      plan.line = `The Levy is read at the cross of ${who}: ${plan.standing} answer it, with what they had to hand.`;
      break;
    case 'detach':
      plan.detach = true;
      plan.line = `An officer and his squad stay to hold ${who}. The column is shorter for it.`;
      break;
    case 'followers':
      plan.followers = Math.min(Math.max(1, (ctx.followers | 0) - 1), 1 + (r2 % 2 === 0 && (ctx.followers | 0) >= 4 ? 1 : 0));
      plan.standing = plan.followers * 6;
      plan.line = `${plan.followers === 1 ? 'One of your own stays' : 'Two of your own stay'} to hold ${who} in your name. The ground is theirs to keep now.`;
      break;
    default:
      plan.line = `Nobody stands on ${who}. It is yours on paper, and the paper is what a rival reads first.`;
  }
  return plan;
}

// ---------------------------------------------------------------------------
// 5. FORTIFICATIONS & DEFENSE — the parcel as a fortified place. v11.21.
// ---------------------------------------------------------------------------

export const FORTIFICATIONS = {
  none:     { id: 'none',     name: 'open ground',               defenseMult: 1.0,  bonusPower: 0, glyph: '·' },
  palisade: { id: 'palisade', name: 'timber palisade & stakes',  defenseMult: 1.25, bonusPower: 3, glyph: 'H' },
  sconce:   { id: 'sconce',   name: 'earthen sconce & braziers', defenseMult: 1.40, bonusPower: 5, glyph: '▲' },
  ravelin:  { id: 'ravelin',  name: 'ravelin outwork',           defenseMult: 1.60, bonusPower: 8, glyph: '▲' },
  bastion:  { id: 'bastion',  name: 'star bastion citadel',      defenseMult: 1.85, bonusPower: 12, glyph: '█' },
};

/**
 * Evaluates the defensive power and rating of a holding.
 * Takes into account fortifications, natural lithology (crags/bedrock/scree grant +0.10 mult, +2 power),
 * seat status (+0.15 mult, +4 power), and garrison strength.
 */
export function holdingDefense(h) {
  if (!h) return { mult: 1.0, bonusPower: 0, kind: 'none', name: 'open ground', glyph: '·', totalPower: 0 };
  const fortKey = h.fortification || (h.bastion ? 'bastion' : (h.palisade ? 'palisade' : 'none'));
  const fort = FORTIFICATIONS[fortKey] || FORTIFICATIONS.none;
  let mult = fort.defenseMult;
  let bonusPower = fort.bonusPower;

  const g = h.ground;
  if (g && g.liths && g.open > 0) {
    const stony = ((g.liths.stone || 0) + (g.liths.crag || 0) + (g.liths.scree || 0)) / g.open;
    if (stony >= 0.35) {
      mult += 0.10;
      bonusPower += 2;
    }
  }
  if (h.seat) {
    mult += 0.15;
    bonusPower += 4;
  }
  if (h.boundaryRun || h.cadastreBound) {
    bonusPower = calcFrontierDefense(bonusPower);
  }
  const men = (h.garrisonStrength | 0);
  const totalPower = Math.round((men + bonusPower) * mult);
  return {
    mult: Math.round(mult * 100) / 100,
    bonusPower,
    kind: fort.id,
    name: fort.name,
    glyph: fort.glyph,
    totalPower,
  };
}

// ---------------------------------------------------------------------------
// 6. LINES
// ---------------------------------------------------------------------------

export function seasonLine(rows) {
  const n = rows.length;
  if (!n) return null;
  const remit = rows.reduce((a, r) => a + r.remit, 0);
  const kept = rows.reduce((a, r) => a + r.kept, 0);
  const stores = {};
  for (const r of rows) for (const k of STORES) stores[k] = (stores[k] | 0) + (r.made.stores[k] | 0);
  const bits = STORES.filter((k) => stores[k] > 0).map((k) => `${stores[k]} ${k}`);
  return `The parcels yield: ${bits.length ? bits.join(', ') : 'nothing'}; ${remit} coin remitted, ${kept} in the strongbox${n === 1 ? '' : 'es'}.`;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const world = { w: 10, h: 4, tiles: [], lith: [], decor: [] };
  for (let y = 0; y < 4; y++) {
    world.tiles.push([]); world.lith.push([]); world.decor.push([]);
    for (let x = 0; x < 10; x++) {
      const wall = x === 0;
      world.tiles[y].push(wall ? 1 : 0);
      world.lith[y].push(wall ? 'ember' : null);
      world.decor[y].push(x >= 7 ? { kind: 'water' } : x >= 5 ? { kind: 'scree' } : null);
    }
  }
  const c = censusOfWorld(world);
  if (!c || c.open !== 36 || (c.liths.water | 0) !== 12 || (c.liths.scree | 0) !== 8 || (c.seams.ember | 0) !== 4) problems.push('census counts');
  const h = { designation: 'A', planeName: 'Test', tenure: 'by service of the road', strength: 8, ground: c, seat: true };
  const made = produce(h, { season: 2, rights: 1 | 4, unrest: 0, biome: 'downs' });
  if (!(made.stores.grain > 0 && made.stores.salt > 0 && made.stores.iron > 0)) problems.push('the ground did not yield grain, salt and iron');
  if (!(made.coin > 0)) problems.push('a Toll and water paid no coin');
  if (!made.goods.length) problems.push('no goods');
  const zero = produce({ designation: 'B', strength: 6 }, { season: 1 });
  if (!(zero.stores.grain > 0)) problems.push('a parcel with no census must still yield (never all zeros)');
  const cut = produce(h, { season: 1, cutOff: true });
  if (cut.coin !== 0 || cut.stores.grain !== 0) problems.push('cut off must yield nothing');
  const syn = syntheticCensus('ember', 'the Kiln Floor', 7);
  if (!(syn.liths.glass > 0 && syn.liths.ash > 0 && syn.seams.ember > 0)) problems.push('synthetic census from cues');
  if (groundCode({ ground: { liths: { stone: 60, sward: 40 }, open: 100, total: 100 } }) !== 3) problems.push('a stony plane is crag ground');
  if (groundCode({ ground: { liths: { marsh: 40, sward: 60 }, open: 100, total: 100 } }) !== 2) problems.push('a wet plane is marsh ground');
  const a = account(h, made);
  if (a.remit + a.kept + a.wages !== made.coin + a.soldCoin) problems.push('the strongbox does not balance');
  if (!(h.goods.length > 0)) problems.push('goods not banked');
  const got = collect(h);
  if (got.coin !== a.kept || h.coin !== 0 || h.goods.length) problems.push('collect did not empty the box');
  // the spectrum: every kind reachable, and the ground tilts it
  const kinds = new Set();
  for (let r = 0; r < 100; r += 3) kinds.add(garrisonSpectrum(h, { rights: 2, followers: 4, officers: 1, roll: r, roll2: r * 7 }).kind);
  if (kinds.size < 6) problems.push(`the spectrum is not whole (${[...kinds].join(',')})`);
  const noFollow = garrisonSpectrum(h, { followers: 0, officers: 0, roll: 80, roll2: 1 });
  if (noFollow.kind === 'followers' || noFollow.kind === 'detach') problems.push('followers stayed who do not exist');
  for (let r = 0; r < 100; r += 5) { const one = garrisonSpectrum(h, { followers: 1, officers: 0, roll: r, roll2: 3 }); if (one.kind === 'followers') problems.push('the last follower must never be left behind'); }
  for (let r = 0; r < 100; r += 5) { const two = garrisonSpectrum(h, { followers: 2, officers: 0, roll: r, roll2: 2 }); if (two.kind === 'followers' && two.followers !== 1) problems.push('two followers: only one may stay'); }
  if (!garrisonSpectrum(h, { roll: 99, roll2: 1 }).line) problems.push('a bare parcel says nothing');
  if (!seasonLine([{ remit: 3, kept: 2, made }])) problems.push('season line');
  if (!groundLine(h)) problems.push('ground line');
  const defNone = holdingDefense({ garrisonStrength: 10 });
  if (defNone.totalPower !== 10 || defNone.kind !== 'none') problems.push('holdingDefense default');
  const defFort = holdingDefense({ garrisonStrength: 10, fortification: 'bastion', seat: true });
  if (defFort.totalPower < 20 || defFort.kind !== 'bastion') problems.push('holdingDefense bastion');
  return problems;
}
