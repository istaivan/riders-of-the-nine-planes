// ============================================================================
// CARRIED TRADE — goods in the train, bought where they are made and sold
// where they are scarce. v8.85 (WP2, Aura v8.30 SS4.2).
//
// A trade good is a STORE kind carried as cargo: a town sells what its own
// industry makes (country.js: open farms, deep niches, Reach markets) at
// the producer's price; a town whose industry neither makes nor sides in
// that store pays the scarcity price for it. Buy ore where the furnaces
// stand, ride it to a marsh town that has never seen a mine, sell dear.
//
// Pure. game.js owns the coin, the train (this.carried) and the keys;
// country.townYield still prices every town's season, untouched — carried
// trade is the rider's own venture on top of the towns' dues, so the
// projection-is-booking invariant is not in play here.
// ============================================================================

import { industryFor } from './country.js';

/** What a store kind fetches on an ordinary market, in coin. */
export const WORTH = { grain: 4, iron: 9, salt: 8, remounts: 12, parchment: 10 };
/** Units of cargo the train carries at once. A company has carts, not a fleet. */
export const CARRIED_MAX = 6;

/** The good a town has to sell: its industry's main store, by its own name. */
export function tradeGoodOf(town) {
  const t = town || {};
  const setting = t.water === 'port' || t.setting === 'port' ? 'port'
    : t.setting === 'deep' || t.setting === 'open' ? t.setting : 'reach';
  const ind = industryFor(setting, t.arcana);
  return { store: ind.main, name: ind.goods, industry: ind.id, setting };
}

/**
 * THE MARKET PRICE of one unit of `store` at this town. One function, read
 * by the buy key, the sell key and the city page, so what the page quotes
 * is what the keys charge.
 */
export function priceAt(town, store) {
  const base = WORTH[store] || 5;
  const good = tradeGoodOf(town);
  if (good.store === store) return Math.max(1, Math.ceil(base * 0.6));   // made here
  const ind = industryFor(good.setting, (town || {}).arcana);
  if (ind.side === store) return base;                                   // a side trade
  return Math.ceil(base * 1.7);                                          // scarce here
}

/**
 * v9.00 -- A RIVAL HOUSE'S CARRIED CIRCUIT. A house holding two or more
 * regions runs its own train between them: it buys where its ground makes
 * a good and sells where it does not, by the same priceAt spread the
 * rider trades on -- one rule, both sides of the board. Deterministic
 * from the lord and the season. Returns { profit, regions }.
 */
export function rivalCircuit(lord, season, map) {
  const ids = lord && lord.holdings ? Array.from(lord.holdings) : [];
  if (ids.length < 2) return { profit: 0, regions: ids.length, store: null };
  // A board region keeps its market on the town (assignCountry writes
  // town.setting). A bare town, the shape priceAt already takes, keeps
  // setting on itself. A holding with no stall is not a stop.
  const townOf = (id) => {
    const r = map && map.regions && typeof map.regions.get === 'function' ? map.regions.get(id) : null;
    if (!r) return null;
    if (r.setting || r.water) return { setting: r.setting || 'reach', arcana: r.arcana || null, water: r.water || null };
    if (r.town || r.realm === 'reach') {
      const setting = (r.town && r.town.setting) || (r.realm === 'reach' ? 'reach' : 'open');
      return { setting, arcana: r.arcana || null, water: (r.town && r.town.water) || null };
    }
    return null;
  };
  const sorted = ids.map(String).sort();
  const towns = [];
  for (let i = 0; i < sorted.length; i++) {
    const town = townOf(sorted[i]);
    if (town) towns.push({ id: sorted[i], town });
  }
  if (towns.length < 2) return { profit: 0, regions: ids.length, store: null };
  const offers = [];
  for (let i = 0; i < towns.length; i++) {
    const good = tradeGoodOf(towns[i].town);
    for (let j = 0; j < towns.length; j++) {
      if (i === j) continue;
      const cheap = priceAt(towns[i].town, good.store);
      const dear = priceAt(towns[j].town, good.store);
      if (dear > cheap) offers.push({ profit: dear - cheap, store: good.store, key: towns[i].id + '>' + towns[j].id });
    }
  }
  if (!offers.length) return { profit: 0, regions: ids.length, store: null };
  offers.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const pick = offers[Math.abs(season | 0) % offers.length];
  return { profit: pick.profit, regions: ids.length, store: pick.store };
}

/** Stow one unit in the train. Returns false when the carts are full. */
export function stow(carried, item) {
  if (!Array.isArray(carried) || carried.length >= CARRIED_MAX || !item) return false;
  carried.push(item);
  return true;
}

/** Take the oldest unit of a store out of the train, or null. */
export function takeOut(carried, store) {
  if (!Array.isArray(carried)) return null;
  const i = carried.findIndex((g) => g && g.store === store);
  return i < 0 ? null : carried.splice(i, 1)[0];
}

/** One line for the city page: what this town sells, and at what price. */
export function tradeLine(town) {
  const g = tradeGoodOf(town);
  return `${g.name} (${g.store}) at \u00a4${priceAt(town, g.store)} here`;
}

// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const furnace = { setting: 'deep', arcana: 'ember' };   // glass-slag: iron main
  const marsh = { setting: 'open', arcana: 'verdure' };   // orchards: grain main, remounts side
  if (tradeGoodOf(furnace).store !== 'iron') problems.push('a furnace town does not sell iron');
  const cheap = priceAt(furnace, 'iron'), dear = priceAt(marsh, 'iron');
  if (!(cheap < dear)) problems.push(`ore is not dearer away from the furnaces (${cheap} vs ${dear})`);
  if (priceAt(marsh, 'grain') >= priceAt(furnace, 'grain')) problems.push('grain is not cheapest where it grows');
  const train = [];
  for (let i = 0; i < CARRIED_MAX + 2; i++) stow(train, { store: 'iron', paid: cheap });
  if (train.length !== CARRIED_MAX) problems.push(`the train carried ${train.length}, cap is ${CARRIED_MAX}`);
  const out = takeOut(train, 'iron');
  if (!out || train.length !== CARRIED_MAX - 1 || takeOut(train, 'salt') !== null) problems.push('takeOut');
  if (!tradeLine(furnace).includes('iron')) problems.push('trade line');
  // v10.79 — the circuit is the spread priceAt already charges the rider
  const map = { regions: new Map([
    ['a', { setting: 'deep', arcana: 'ember' }],
    ['b', { setting: 'open', arcana: 'verdure' }],
    ['c', { setting: 'open', arcana: 'verdure' }],
  ]) };
  const house = { id: 'h1', name: 'House Test', holdings: new Set(['a', 'b', 'c']) };
  const spread = priceAt({ setting: 'open', arcana: 'verdure' }, 'iron') - priceAt({ setting: 'deep', arcana: 'ember' }, 'iron');
  const c1 = rivalCircuit(house, 0, map);
  if (c1.profit !== spread || c1.store !== 'iron' || c1.regions !== 3) problems.push(`circuit booked ${c1.profit} ${c1.store}, the iron spread is ${spread}`);
  if (rivalCircuit(house, 0, map).profit !== c1.profit) problems.push('the circuit is not deterministic');
  if (rivalCircuit({ id: 'h2', holdings: new Set(['a']) }, 0, map).profit !== 0) problems.push('a one-region house ran a circuit');
  if (rivalCircuit(house, 0, null).profit !== 0) problems.push('a circuit with no ground invented a profit');
  const board = { regions: new Map([
    ['a', { realm: 'ember', arcana: 'ember', town: { setting: 'deep' } }],
    ['b', { realm: 'verdure', arcana: 'verdure', town: { setting: 'open' } }],
  ]) };
  const onBoard = rivalCircuit({ id: 'h3', holdings: new Set(['a', 'b']) }, 0, board);
  if (onBoard.profit !== spread || onBoard.store !== 'iron') problems.push(`a board town booked ${onBoard.profit} ${onBoard.store}, the iron spread is ${spread}`);
  return problems;
}
