// ============================================================================
// THE STORES PLATE (v8.61). The Imperial Treasury & Logistics Ledger.
// Modernized into the Civ-1 LEDGERS architecture (Call to Power Public Works
// + warehouse logistics + deficits).
//
// Tabs: COMMODITIES · WORKS · LOGISTICS · DEFICITS
// Reads from live game stores, dominion(), ascent, and civics.WORKS.
// ============================================================================

import { STORES, STORE } from './dominion.js';
import { WORKS, canBuild } from './civics.js';
import { townYield } from './country.js';           // v8.70 — one price for a town's season

// ============================================================================
// THE FACTOR (v8.72, v10.77 web resilience) — the stores have a market.
// Defined in storesplate directly so boot requires zero loose factor.js fetches.
// ============================================================================
export const PRICE_PER_TEN = { grain: 5, iron: 15, salt: 15 };
export const RESERVE_FLOOR = { grain: 20, iron: 8, salt: 8 };
export const RESERVE_SEASONS = 4;
export const SOLD = Object.keys(PRICE_PER_TEN);

export function reserveOf(k, cost) {
  const per = Math.max(0, ((cost && cost[k]) | 0));
  return Math.max(RESERVE_FLOOR[k] | 0, per * RESERVE_SEASONS);
}

export function factorSale(stores, cost) {
  const sold = {};
  const reserve = {};
  let coin = 0;
  const lines = [];
  for (const k of SOLD) {
    reserve[k] = reserveOf(k, cost);
    const over = ((stores && stores[k]) | 0) - reserve[k];
    if (over <= 1) continue;
    let n = Math.floor(over / 2);
    const got = Math.floor((n * PRICE_PER_TEN[k]) / 10);
    if (got <= 0) continue;
    n = Math.ceil((got * 10) / PRICE_PER_TEN[k]);
    sold[k] = n;
    coin += got;
    lines.push(`${n} ${k}`);
  }
  return { sold, coin, lines, reserve };
}

export function saleLine(s) {
  if (!s || !s.coin) return 'The factor sold nothing: every store is at or under its reserve.';
  return `The factor sold ${s.lines.join(', ')} above the reserve for ¤${s.coin}.`;
}

export function factorSelfCheck() {
  const problems = [];
  const cost = { grain: 6, iron: 1, salt: 1 };
  const none = factorSale({ grain: 24, iron: 8, salt: 8 }, cost);
  if (none.coin || Object.keys(none.sold).length) problems.push(`sold under the reserve: ${JSON.stringify(none)}`);
  const st = { grain: 124, iron: 48, salt: 9, remounts: 40, parchment: 40 };
  const s = factorSale(st, cost);
  for (const k of SOLD) {
    const left = (st[k] | 0) - ((s.sold[k]) | 0);
    if (left < s.reserve[k]) problems.push(`${k} sold below its reserve (${left} < ${s.reserve[k]})`);
  }
  if (s.sold.remounts || s.sold.parchment) problems.push('the factor sold remounts or parchment');
  for (const k of Object.keys(s.sold)) {
    if (Math.floor((s.sold[k] * PRICE_PER_TEN[k]) / 10) < 1) problems.push(`${k}: ${s.sold[k]} units for no coin`);
  }
  const want = Object.keys(s.sold).reduce((a, k) => a + Math.floor((s.sold[k] * PRICE_PER_TEN[k]) / 10), 0);
  if (want !== s.coin) problems.push(`the sale paid ¤${s.coin}, the units are worth ¤${want}`);
  if (!(s.coin > 0) || !/grain/.test(saleLine(s))) problems.push(`a big surplus sold for ¤${s.coin}: "${saleLine(s)}"`);
  if (reserveOf('grain', { grain: 20 }) !== 80) problems.push('the grain reserve is not four seasons of upkeep');
  return problems;
}

export const FACTOR = {
  PRICE_PER_TEN,
  RESERVE_FLOOR,
  RESERVE_SEASONS,
  SOLD,
  reserveOf,
  factorSale,
  saleLine,
  selfCheck: factorSelfCheck,
};

export const TABS = [
  { id: 'commodities', label: 'COMMODITIES', key: '1', note: 'Imperial stockpiles, seasonal inflows from parcels and client towns, upkeep outflows, and net balances.' },
  { id: 'works',       label: 'WORKS',       key: '2', note: 'Public Works construction pool and building projects. Broad territory builds faster.' },
  { id: 'logistics',   label: 'LOGISTICS',   key: '3', note: 'Overland and planar supply corridors across your held ground and sworn towns.' },
  { id: 'deficits',    label: 'DEFICITS',    key: '4', note: 'Active resource shortages, garrison starvation risks, and remediation advice.' },
];

export const COLS = {
  commodities: [
    { id: 'name',    label: 'RESOURCE',   w: 0.22, align: 'left' },
    { id: 'stock',   label: 'STOCK',      w: 0.12, align: 'right', tint: '#d7dee6' },
    { id: 'inflow',  label: 'INFLOW',     w: 0.14, align: 'right', tint: '#7fe08a' },
    { id: 'outflow', label: 'OUTFLOW',    w: 0.14, align: 'right', tint: '#ff8a8a' },
    { id: 'netWord', label: 'NET/SEASON', w: 0.14, align: 'right', tint: '#ffd76a' },
    { id: 'feeds',   label: 'PURPOSE',    w: 0.24, align: 'left',  tint: '#9fb0c0' },
  ],
  works: [
    { id: 'name',     label: 'PROJECT',   w: 0.28, align: 'left' },
    { id: 'category', label: 'CATEGORY',  w: 0.16, align: 'left',  tint: '#e8c268' },
    { id: 'cost',     label: 'COST',      w: 0.12, align: 'right', tint: '#8fd6c8' },
    { id: 'progress', label: 'PROGRESS',  w: 0.16, align: 'right', tint: '#7fe08a' },
    { id: 'benefit',  label: 'BENEFIT',   w: 0.28, align: 'left',  tint: '#9fb0c0' },
  ],
  logistics: [
    { id: 'planeName', label: 'PLANE',    w: 0.24, align: 'left' },
    { id: 'parcels',   label: 'PARCELS',  w: 0.12, align: 'right', tint: '#8fd6c8' },
    { id: 'towns',     label: 'TOWNS',    w: 0.12, align: 'right', tint: '#e8c268' },
    { id: 'supply',    label: 'SUPPLY',   w: 0.18, align: 'left',  tint: '#7fe08a' },
    { id: 'status',    label: 'SECURITY', w: 0.34, align: 'left',  tint: '#9fb0c0' },
  ],
  deficits: [
    { id: 'name',    label: 'RESOURCE',   w: 0.20, align: 'left',  tint: '#ff8a8a' },
    { id: 'deficit', label: 'DEFICIT',    w: 0.14, align: 'right', tint: '#ff8a8a' },
    { id: 'effect',  label: 'EFFECT',     w: 0.34, align: 'left',  tint: '#c98f6a' },
    { id: 'remedy',  label: 'REMEDY',     w: 0.32, align: 'left',  tint: '#8fd6c8' },
  ],
};

/** COMMODITIES. Stockpiles and seasonal flows from holdings and client towns. */
/**
 * v8.72 — `flow` is game.js's projection of the season: { factor: the
 * factor's sale (factor.factorSale), remit: the parcels' remit, towns: the
 * towns' coin, wages: the company's wages }. The coin row is IN and OUT now —
 * it said "-0" while the season took every wage out of it.
 */
export function commodityRows(stores = {}, dLedger = {}, dCost = {}, coin = 0, clients = [], flow = null) {
  const rows = [];
  for (const k of STORES) {
    const s = STORE[k];
    const have = (stores[k]) | 0;
    let inn = (dLedger.totals && dLedger.totals[k]) | 0;
    // v8.70 — the client towns' dues, by country.townYield (what tickStores books)
    for (const c of clients) {
      if (!c) continue;
      inn += townYield(c).stores[k] | 0;
    }
    inn += (flow && flow.worksYield && flow.worksYield[k]) | 0;   // V1186_UNPROMISED — tickStores books worksYield; the plate omitted it
    const sold = (flow && flow.factor && flow.factor.sold && flow.factor.sold[k]) | 0;   // v8.72
    const out = ((dCost && dCost[k]) | 0) + sold;
    const net = inn - out;
    rows.push({
      kind: 'store_commodity',
      id: k,
      name: `${s.glyph} ${s.name}`,
      stock: have,
      inflow: `+${inn}`,
      outflow: `-${out}`,
      net,
      netWord: `${net >= 0 ? '+' : ''}${net}`,
      feeds: SOLD.includes(k)
        ? `${s.feeds || 'General realm upkeep'}${sold ? ` · the factor sells ${sold} above a reserve of ${reserveOf(k, dCost)}` : ` · the factor keeps ${reserveOf(k, dCost)} in reserve`}`
        : (s.feeds || 'General realm upkeep'),
      sold,
      tint: s.tint,
    });
  }
  // Add coin row
  let coinIn, coinOut;
  if (flow) {
    coinIn = (flow.remit | 0) + (flow.towns | 0) + ((flow.factor && flow.factor.coin) | 0);
    coinOut = (flow.asked != null ? flow.asked : flow.wages) | 0;   // what payday will ask
  } else {
    coinIn = (dLedger.coin | 0);
    for (const c of clients) if (c) coinIn += townYield(c).coin;
    coinOut = 0;
  }
  const netCoin = coinIn - coinOut;
  rows.push({
    kind: 'store_commodity',
    id: 'coin',
    name: '¤ Coin',
    stock: coin | 0,
    inflow: `+${coinIn}`,
    outflow: `-${coinOut}`,
    net: netCoin,
    netWord: `${netCoin >= 0 ? '+' : ''}${netCoin}`,
    feeds: flow
      ? `parcels remit ${flow.remit | 0} · towns ${flow.towns | 0} · factor ${(flow.factor && flow.factor.coin) | 0} · wages asked ${(flow.asked != null ? flow.asked : flow.wages) | 0} of ${flow.wages | 0}`
      : 'Tolls, strongbox savings, wages, purchases',
    tint: '#e8c268',
  });
  return rows;
}

/** WORKS. Public works projects that can be built with accumulated works pool. */
export function worksRows(worksPool = 0) {
  return WORKS.map((w) => {
    const able = canBuild(w, worksPool | 0);
    const prog = Math.min(w.cost, worksPool | 0);
    return {
      kind: 'store_work',
      id: w.id || w.name,
      name: w.name,
      category: w.kind || 'Public Work',
      cost: w.cost,
      progress: `${prog} / ${w.cost}`,
      benefit: w.note || 'Enhances demesne output',
      ok: able.ok,
    };
  });
}

/** LOGISTICS. Supply routes across held planes and client towns. */
export function logisticsRows(ascent) {
  const holdings = (ascent && ascent.holdings) || [];
  const clients = (ascent && ascent.clients) || [];
  const planes = new Map();
  for (const h of holdings) {
    if (!h || !h.planeId) continue;
    const p = planes.get(h.planeId) || { planeId: h.planeId, planeName: h.planeName || h.planeId, parcels: 0, towns: 0 };
    p.parcels++;
    planes.set(h.planeId, p);
  }
  for (const c of clients) {
    if (!c || !c.planeId) continue;
    const p = planes.get(c.planeId) || { planeId: c.planeId, planeName: c.planeName || c.planeId, parcels: 0, towns: 0 };
    p.towns++;
    planes.set(c.planeId, p);
  }
  if (!planes.size) {
    return [{
      kind: 'store_logistics',
      id: 'road',
      planeName: 'Planar March (Road)',
      parcels: 0,
      towns: 0,
      supply: 'Saddlebags Only',
      status: 'Open March: forage and buy on the road',
    }];
  }
  const rows = [];
  for (const p of planes.values()) {
    const secure = p.parcels >= 3 || p.towns >= 1;
    rows.push({
      kind: 'store_logistics',
      id: p.planeId,
      planeName: p.planeName,
      parcels: p.parcels,
      towns: p.towns,
      supply: secure ? 'Corridor Secured' : 'Frontier Route',
      status: secure ? 'Grain and remounts move freely' : 'Vulnerable to raiders; post a watch',
    });
  }
  return rows;
}

/** DEFICITS. Active commodity shortages and their consequences. */
export function deficitRows(stores = {}, dCost = {}) {
  const rows = [];
  const EFFECTS = {
    // v8.70 — effects are what the season actually does when a store runs dry
    // (the hearth loses a point; the upkeep goes unmet); remedies name where
    // the game actually makes the store.
    grain: { effect: 'every hearth loses a point this season (the town waits or wanes)', remedy: 'open-country farm towns; grain-ground parcels' },
    iron: { effect: 'the upkeep that wants iron goes unmet', remedy: 'a deep town of glass-slag or lattice-brass; stony parcels' },
    salt: { effect: 'the upkeep that wants salt goes unmet', remedy: 'a deep town of ice-salt; salt-plane parcels' },
    remounts: { effect: 'the upkeep that wants remounts goes unmet', remedy: 'open-country horse-runs; a stable on the March' },
    parchment: { effect: 'the upkeep that wants parchment goes unmet', remedy: 'a deep town of shade-ink or spore-silk' },
  };
  for (const k of STORES) {
    const s = STORE[k];
    const have = (stores[k]) | 0;
    const needed = (dCost && dCost[k]) | 0;
    if (have < needed && needed > 0) {   // V1187_KEPT — a crumb in store is not enough
      const eff = EFFECTS[k] || { effect: 'Upkeep penalty', remedy: 'Acquire more land' };
      rows.push({
        kind: 'store_deficit',
        id: k,
        name: `${s.glyph} ${s.name}`,
        deficit: `-${needed - have}`,   // V1187_KEPT — short by this much, not by the whole bill
        effect: eff.effect,
        remedy: eff.remedy,
      });
    }
  }
  if (!rows.length) {
    rows.push({
      kind: 'store_deficit',
      id: 'none',
      name: 'No Deficits',
      deficit: '0',
      effect: 'Stores are fully balanced against all realm obligations',
      remedy: 'Stockpiles are secure',
    });
  }
  return rows;
}

/** Hover tooltips for Stores rows. Returns array of lines. */
export function hoverFor(r) {
  if (!r) return [];
  switch (r.kind) {
    case 'store_commodity':
      return [
        r.name,
        `Current stockpile: ${r.stock}`,
        `Seasonal net flow: ${r.netWord} (${r.inflow} in, ${r.outflow} out)`,
        `Maintenance: ${r.feeds}`,
      ];
    case 'store_work':
      return [
        r.name,
        `Category: ${r.category} · Cost: ${r.cost} works`,
        `Current pool progress: ${r.progress}`,
        r.ok ? 'Ready to construct' : 'Accumulating works pool from territory',
        `Benefit: ${r.benefit}`,
      ];
    case 'store_logistics':
      return [
        r.planeName,
        `Holdings: ${r.parcels} parcel(s), ${r.towns} sworn town(s)`,
        `Supply line: ${r.supply}`,
        r.status,
      ];
    case 'store_deficit':
      return [
        r.name,
        `Shortfall: ${r.deficit} per season`,
        `Consequence: ${r.effect}`,
        `Action needed: ${r.remedy}`,
      ];
    default:
      return [r.name || 'Store item'];
  }
}

export function selfCheck() {
  const problems = [];
  for (const t of TABS) {
    const cols = COLS[t.id];
    if (!cols) { problems.push(`missing cols for tab ${t.id}`); continue; }
    const sum = cols.reduce((a, c) => a + c.w, 0);
    if (Math.abs(sum - 1.0) > 0.02) problems.push(`tab ${t.id} col width sum is ${sum.toFixed(3)}`);
  }
  const comm = commodityRows({}, {}, {}, 10, []);
  if (comm.length < STORES.length) problems.push('commodityRows missing entries');
  const hov = hoverFor(comm[0]);
  if (!Array.isArray(hov) || !hov.length) problems.push('hoverFor must return non-empty array');
  const fProb = factorSelfCheck();
  if (fProb && fProb.length) problems.push(...fProb);
  if (problems.length) throw new Error('storesplate selfCheck failed: ' + problems.join('; '));
  return true;
}
