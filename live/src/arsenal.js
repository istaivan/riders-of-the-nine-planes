// ============================================================================
// THE ARSENAL — what the ground forges, what the fights yield, where it went,
// and what the stores are turned into. v8.40.
//
// Douglas, 2026-09-20 (to Aura): *"look for any aspects of the Great Game to
// do with military production, gear distribution from the fights the cavalier
// has on the roguelike map, the towns themselves producing gear that they're
// specialized in producing, all the utility item production, all this I want
// it wired and fully legible in the menus and submenus."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Three productions, none of them on a page. `specialty.js` (v8.30) gave a
// parcel or a town ONE narrow slice of gear at a grade and issued it to the
// column at the hall — said once in the log and then gone. The fights dropped
// kit on the floor and `pickUpLoot` took it into the pack — no record of
// what a March had yielded or what became of it. The five stores were made
// and eaten and the STORES plate said what ate them, but never what they
// were FOR in the hand: how many mouths a sack feeds, how many sets of tack
// an ingot shoes, how many sheets make a patent.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// Pure. Three tables and their words:
//
//   ARTIFICERS  every place that keeps one: your parcels (issue free or
//               half-price) and the towns you have walked into (issue at the
//               hall for the grade's price). The slice, the grade, the one
//               item, what a sample piece is worth and what it would cost
//               you to shoe the column in it.
//   SPOILS      a ledger of the pieces the fights and the artificers put in
//               your hands, each with its FATE: packed, worn, issued to a
//               follower, sold on, left. Capped, oldest first out; kept in
//               the save. Summed by fate and by slot so a March reads as a
//               haul and not a scatter of log lines.
//   UTILITY     what each store is turned into, at a stated rate: grain into
//               mouths fed, iron into sets of tack, salt into march-weeks,
//               remounts into horses, parchment into patents. The rates are
//               named here so the page and the season can never disagree.
// ============================================================================

import { GRADES, forge, worthOf } from './specialty.js';
import { STORES, STORE } from './dominion.js';

export const TABS = [
  { id: 'artificers', label: 'ARTIFICERS', key: '1', note: 'Every place that forges one thing well, and what it costs you to be shod in it.' },
  { id: 'spoils',     label: 'SPOILS',     key: '2', note: 'What the fights and the artificers put in your hands, and what became of it.' },
  { id: 'utility',    label: 'UTILITY',    key: '3', note: 'What the five stores are turned into, at a stated rate.' },
];

export const COLS = {
  artificers: [
    { id: 'place',     label: 'PLACE',   w: 0.26, align: 'left' },
    { id: 'craft',     label: 'CRAFT',   w: 0.17, align: 'left', tint: '#9fb0c0' },
    { id: 'gradeName', label: 'GRADE',   w: 0.15, align: 'left', tint: '#8fd6c8' },
    { id: 'item',      label: 'THE PIECE', w: 0.22, align: 'left', tint: '#d7dee6' },
    { id: 'worth',     label: 'WORTH',   w: 0.09, align: 'right', coin: true, tint: '#e8c268' },
    { id: 'each',      label: 'TO YOU',  w: 0.11, align: 'right', coin: true, tint: '#7fe08a' },
  ],
  spoils: [
    { id: 'name',   label: 'PIECE',  w: 0.36, align: 'left' },
    { id: 'slot',   label: 'SLOT',   w: 0.14, align: 'left', tint: '#9fb0c0' },
    { id: 'tier',   label: 'TIER',   w: 0.08, align: 'right', tint: '#8fd6c8' },
    { id: 'worth',  label: 'WORTH',  w: 0.10, align: 'right', coin: true, tint: '#e8c268' },
    { id: 'fate',   label: 'FATE',   w: 0.12, align: 'left', tint: '#7fe08a' },
    { id: 'where',  label: 'WHERE',  w: 0.20, align: 'left', tint: '#7f8a96' },
  ],
  utility: [
    { id: 'storeName', label: 'STORE',   w: 0.16, align: 'left' },
    { id: 'stock',     label: 'IN HAND', w: 0.11, align: 'right' },
    { id: 'made',      label: 'MADE',    w: 0.10, align: 'right', tint: '#7fe08a' },
    { id: 'spent',     label: 'EATEN',   w: 0.10, align: 'right', tint: '#c98f6a' },
    { id: 'makes',     label: 'BECOMES', w: 0.22, align: 'left', tint: '#9fb0c0' },
    { id: 'product',   label: 'IN HAND →', w: 0.15, align: 'right', tint: '#8fd6c8' },
    { id: 'perSeason', label: 'A SEASON →', w: 0.16, align: 'right', tint: '#8fd694' },
  ],
};

// ---------------------------------------------------------------------------
// ARTIFICERS
// ---------------------------------------------------------------------------

/**
 * `places`: [{ place, planeName, spec, own }] — game.js gathers them (your
 * parcels' `h.specialty`; the towns' rolled specs). A row per place that
 * keeps an artificer; `each` is what one piece costs YOU there (a parcel you
 * hold halves the grade's price again — specialty.js's rule).
 */
export function artificerRow(p, sample) {
  const spec = p.spec;
  const g = GRADES.find((x) => x.id === spec.grade) || GRADES[0];
  const piece = sample || forge(spec, 0);
  const worth = piece ? worthOf(piece) : 0;
  const factor = (spec.price == null ? g.price : spec.price) * (p.own ? 0.5 : 1);
  return {
    kind: 'artificer', id: `${p.own ? 'parcel' : 'town'}:${p.place}`,
    place: p.place, planeName: p.planeName || null, own: !!p.own,
    craft: spec.craft, grade: spec.grade, gradeName: g.name, tier: spec.tier | 0,
    slice: spec.slice, slot: spec.slotType, mount: !!spec.mount,
    item: piece ? piece.name : (spec.base ? spec.base.name : '?'),
    worth, factor, each: Math.round(worth * factor), free: factor === 0,
  };
}

export function artificerRows(places) {
  return (places || []).filter((p) => p && p.spec).map((p) => artificerRow(p));
}

/** What shoeing `n` followers in this slice would cost at this place. */
export function columnCost(row, n) {
  return Math.max(0, (row.each | 0) * Math.max(0, n | 0));
}

// ---------------------------------------------------------------------------
// SPOILS — the ledger
// ---------------------------------------------------------------------------

export const FATES = ['packed', 'worn', 'issued', 'sold', 'left'];
export const SPOILS_CAP = 80;

/** Append one entry; the oldest falls off the far end. Returns the ledger. */
export function recordSpoil(ledger, entry) {
  const L = Array.isArray(ledger) ? ledger : [];
  if (!entry || !entry.name) return L;
  const fate = FATES.includes(entry.fate) ? entry.fate : 'packed';
  L.push({
    t: entry.t | 0, name: String(entry.name), slot: entry.slot || 'kit', tier: entry.tier | 0,
    worth: Math.max(0, entry.worth | 0), fate, where: entry.where || 'the field', who: entry.who || null,
    coin: entry.coin | 0,
  });
  while (L.length > SPOILS_CAP) L.shift();
  return L;
}

/** An item into an entry. `worthOf` is specialty.js's factor's eye. */
export function spoilOf(item, fate, where, who, t, coin) {
  if (!item) return null;
  return { t, name: item.name || 'a piece', slot: item.slotType || 'kit', tier: item.tier | 0, worth: worthOf(item), fate, where, who, coin: coin | 0 };
}

export function spoilRows(ledger) {
  return (ledger || []).slice().reverse().map((e, i) => Object.assign({ kind: 'spoil', id: `spoil:${i}` }, e));
}

export function spoilsSummary(ledger) {
  const L = ledger || [];
  const byFate = {}, bySlot = {};
  let worth = 0, coin = 0;
  for (const f of FATES) byFate[f] = 0;
  for (const e of L) {
    byFate[e.fate] = (byFate[e.fate] | 0) + 1;
    bySlot[e.slot] = (bySlot[e.slot] | 0) + 1;
    worth += e.worth | 0;
    coin += e.coin | 0;
  }
  const top = Object.entries(bySlot).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${n} ${k}`);
  let line;
  if (!L.length) line = 'Nothing has come off a field or out of a forge yet. The ledger opens with the first piece.';
  else line = `${L.length} piece${L.length === 1 ? '' : 's'} worth ${worth} to a factor: ${byFate.packed} packed, ${byFate.worn} worn, ${byFate.issued} issued to followers, ${byFate.sold} sold on${coin ? ` for ${coin} coin` : ''}${byFate.left ? `, ${byFate.left} left` : ''}. Mostly ${top.join(', ')}.`;
  return { count: L.length, worth, coin, byFate, bySlot, line };
}

// ---------------------------------------------------------------------------
// UTILITY — what a store is FOR
// ---------------------------------------------------------------------------

/**
 * The rates. `rate` is products per unit of the store. These are the rates
 * the rest of the game already implies (dominion.upkeep feeds two mouths to
 * the sack; three sheets to a patent is the paper road's price), stated once.
 */
export const UTILITY = [
  { store: 'grain',     makes: 'mouths fed',      rate: 2,     unit: 'mouths', note: 'two mouths to the sack; the muster eats before the column' },
  { store: 'iron',      makes: 'sets of tack',    rate: 1,     unit: 'sets',   note: 'shoes, bits and buckles — the Nine Points of the Saddle' },
  { store: 'salt',      makes: 'march-weeks',     rate: 1,     unit: 'weeks',  note: 'each block keeps a column fed one week past the second' },
  { store: 'remounts',  makes: 'fresh horses',    rate: 1,     unit: 'horses', note: 'a horse a head; the one thing this game is about' },
  { store: 'parchment', makes: 'patents',         rate: 1 / 3, unit: 'patents', note: 'three sheets to a sealed patent — the paper road to the Seat' },
];

export function utilityRows(totals, cost, stock) {
  totals = totals || {}; cost = cost || {}; stock = stock || {};
  return UTILITY.map((u) => {
    const s = STORE[u.store];
    const have = stock[u.store] | 0, made = totals[u.store] | 0, spent = cost[u.store] | 0;
    return {
      kind: 'utility', id: `util:${u.store}`, store: u.store, storeName: `${s.glyph} ${s.name}`, tint: s.tint,
      stock: have, made, spent, net: made - spent, makes: u.makes, unit: u.unit, rate: u.rate, note: u.note,
      product: Math.floor(have * u.rate), perSeason: Math.floor(Math.max(0, made - spent) * u.rate),
      feeds: s.feeds,
    };
  });
}

// ---------------------------------------------------------------------------
// HOVER
// ---------------------------------------------------------------------------

export function hoverFor(row, ctx = {}) {
  if (!row) return [];
  switch (row.kind) {
    case 'artificer': {
      const L = [`${row.place}${row.planeName ? ` on ${row.planeName}` : ''}: ${row.gradeName} — ${row.craft}.`];
      L.push(`They make one thing: ${row.item} (${row.mount ? 'a mount piece' : row.slot}), tier ${row.tier}, worth ${row.worth} to a factor.`);
      L.push(row.free ? 'Free to your forces — masters and legends take no coin.'
        : `${row.each} coin a piece to you${row.own ? ' (your own parcel: the grade\'s price, halved again)' : ' at the hall'}.`);
      const n = ctx.followers | 0;
      if (n) L.push(`To shoe ${n} follower${n === 1 ? '' : 's'}: ${columnCost(row, n)} coin. Anybody already better shod sells the piece on the spot.`);
      return L;
    }
    case 'spoil': return [`${row.name} — ${row.slot}, tier ${row.tier}, worth ${row.worth}.`, `${row.fate === 'issued' ? `Issued to ${row.who || 'a follower'}` : row.fate === 'sold' ? `Sold on${row.who ? ` by ${row.who}` : ''} for ${row.coin} coin` : row.fate === 'worn' ? `Worn${row.who ? ` by ${row.who}` : ''}` : row.fate === 'left' ? 'Left where it lay' : 'Taken into the pack'} at ${row.where}.`];
    case 'utility': return [`${row.storeName.trim()}: ${row.stock} in hand, ${row.made} made and ${row.spent} eaten a season (${row.net >= 0 ? '+' : ''}${row.net}).`, `Becomes ${row.makes}: ${row.product} ${row.unit} in hand now, ${row.perSeason} more a season.`, row.note + '.', `· ${row.feeds}`];
    default: return [String(row.place || row.name || '')];
  }
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  for (const [tab, cols] of Object.entries(COLS)) {
    const w = cols.reduce((a, c) => a + c.w, 0);
    if (Math.abs(w - 1) > 0.02) problems.push(`the ${tab} columns sum to ${w.toFixed(2)}`);
    if (!TABS.find((t) => t.id === tab)) problems.push(`the ${tab} columns have no tab`);
  }
  if (new Set(TABS.map((t) => t.key)).size !== TABS.length) problems.push('two tabs share a key');
  // EVERY STORE HAS A USE, AND THE RATES ARE SANE.
  if (UTILITY.length !== STORES.length) problems.push('a store has no utility');
  for (const u of UTILITY) {
    if (!STORES.includes(u.store)) problems.push(`${u.store} is not a store`);
    if (!(u.rate > 0) || !u.makes || !u.unit || !u.note) problems.push(`${u.store} has no rate or no words`);
  }
  {
    const rows = utilityRows({ grain: 10, iron: 3, salt: 2, remounts: 1, parchment: 4 }, { grain: 6, iron: 1, salt: 0, remounts: 0, parchment: 0 }, { grain: 20, iron: 5, salt: 1, remounts: 2, parchment: 7 });
    const g = rows.find((r) => r.store === 'grain'), p = rows.find((r) => r.store === 'parchment');
    if (g.product !== 40 || g.perSeason !== 8) problems.push(`grain feeds ${g.product} now, ${g.perSeason} a season`);
    if (p.product !== 2 || p.perSeason !== 1) problems.push(`parchment makes ${p.product} patents now, ${p.perSeason} a season`);
    for (const r of rows) if (hoverFor(r).length < 3) problems.push(`${r.store} says too little on hover`);
  }
  // THE SPOILS LEDGER: capped, summed, and it speaks.
  {
    let L = [];
    for (let i = 0; i < SPOILS_CAP + 5; i++) L = recordSpoil(L, { t: i, name: `piece ${i}`, slot: i % 2 ? 'head' : 'body', tier: 1, worth: 3, fate: FATES[i % FATES.length], where: 'a test' });
    if (L.length !== SPOILS_CAP) problems.push(`the ledger holds ${L.length}`);
    if (L[0].name !== 'piece 5') problems.push('the oldest did not fall off first');
    const S = spoilsSummary(L);
    if (S.count !== SPOILS_CAP || S.worth !== SPOILS_CAP * 3) problems.push('the summary miscounts');
    if (!/packed/.test(S.line) || !/issued/.test(S.line)) problems.push('the summary line names no fates');
    if (!/opens with the first piece/.test(spoilsSummary([]).line)) problems.push('an empty ledger has no sentence');
    const bad = recordSpoil([], { t: 0, name: 'x', fate: 'eaten' });
    if (bad[0].fate !== 'packed') problems.push('an unknown fate was not folded to packed');
    const it = spoilOf({ name: 'a good helm', slotType: 'head', tier: 2, bonuses: { ac: 3 } }, 'issued', 'Slag Row', 'Pryce', 9, 0);
    if (!it || it.worth <= 0 || it.slot !== 'head') problems.push('an item did not become an entry');
    const rows = spoilRows(L);
    if (rows[0].name !== `piece ${SPOILS_CAP + 4}`) problems.push('the newest is not first on the page');
    if (!hoverFor(rows[0]).length) problems.push('a spoil says nothing on hover');
  }
  // THE ARTIFICERS: a master is free, a workshop on your own parcel is a quarter.
  {
    const base = { id: 'test-helm', name: 'a steel cap', bonuses: { ac: 2, hp: 2 } };
    const master = { grade: 'masters', tier: 3, price: 0, slice: 'helms', slotType: 'head', mount: false, base, craft: 'helm-smiths' };
    const shop = { grade: 'workshop', tier: 1, price: 0.5, slice: 'helms', slotType: 'head', mount: false, base, craft: 'helm-smiths' };
    const rows = artificerRows([{ place: 'Parcel A', planeName: 'P', spec: master, own: true }, { place: 'Slag Row', spec: shop, own: false }, { place: 'Ownshop', spec: shop, own: true }, { place: 'nothing', spec: null }]);
    if (rows.length !== 3) problems.push(`a place with no artificer made a row (${rows.length})`);
    if (!rows[0].free || rows[0].each !== 0) problems.push('the masters charged');
    if (!(rows[1].each > 0) || Math.abs(rows[1].factor - 0.5) > 1e-9) problems.push(`the town workshop factor read ${rows[1].factor}`);
    if (Math.abs(rows[2].factor - 0.25) > 1e-9 || !(rows[2].each < rows[1].each)) problems.push('your own workshop is not cheaper than the town\'s');
    if (!(rows[0].worth > rows[1].worth)) problems.push('a master\'s piece is worth no more than a workshop\'s');
    if (columnCost(rows[1], 4) !== rows[1].each * 4) problems.push('the column cost does not multiply');
    if (!hoverFor(rows[1], { followers: 4 }).some((l) => /shoe 4/.test(l))) problems.push('the hover does not price the column');
  }
  return problems;
}
