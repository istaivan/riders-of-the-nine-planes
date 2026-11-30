// ============================================================================
// THE EXCHEQUER — what comes in, what goes out, and to whom. v8.40.
//
// Douglas, 2026-09-20 (the brief to Aura): *"the early ascent into the mid
// game fully qualified with all the civilization 1 sid meier style dropdowns
// showing what the cavalier's subinfeudated vassalages and towns have for
// income and military salary upkeep of all the retainers, wire all that
// together … fully legible in the menus and submenus with full mouse click
// capability, hotkey capability, mouse hover capability."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Every number on this page EXISTED and was CHARGED. `payday()` took a wage
// from each retainer at the season; `holding.account` paid a garrison out of
// its own strongbox and remitted a share by tenure; `sinews.economySeason`
// kept a chest for every rival house; `planeTithe` paid essence off a plane's
// parcels and client towns. None of it stood on one page. The player felt
// the purse fall at the season and could not say to whom it had gone.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// Pure. It reads THE SAME formulas the season charges through — `paydayWage`
// is payday()'s own line, `remitShare` is holding.js's — and lays them out
// as Civ 1 laid out a treasury: a row per source, a row per mouth, a total,
// a net, and how many seasons the purse lasts at that net. Nothing here
// moves coin. game.js owns the objects and draws the plate; this file owns
// the arithmetic, the columns, the hover words and the sort.
//
//   INCOME     each parcel: what the ground makes, the garrison's wages off
//              the top of the strongbox, the share REMITTED to the purse by
//              tenure, the rest KEPT in the box. The plane tithes (essence).
//   UPKEEP     each retainer: rank, the wage payday() actually charges, the
//              horse, the force that wage buys. Column and muster apart. The
//              garrisons are paid from the strongboxes and never touch the
//              purse — and the page says so, because a bill the player
//              cannot find is worse than a bill.
//   VASSALS    client towns (their plane, whose tenant they are), sworn
//              lords and the parcels they hold of you, the planes' tithes.
//   HOUSES     every house's chest, income, upkeep, supply, morale and power
//              — the tally the v8.30 breadcrumb (§4.5) asked for.
// ============================================================================

import { companionRank, rankName, followerForce, wageFor } from './companions.js';   // v10.20 — wageFor: the one wage
import { upkeepOf, supplyOf, moraleOf, moraleWord, wingScale } from './sinews.js';
import { remitShare, GOODS } from './holding.js';
import { STORES } from './dominion.js';
import { planeTithes } from './ascent.js';
import { townYield, yieldLine, WORKS_SHARE } from './country.js';   // v8.70 — one price for a town's season
import { worksLine } from './townworks.js';            // v8.72 — what a town works

/** The sub-tabs of the plate, in bar order. `key` is the hotkey while it is open. */
export const TABS = [
  { id: 'income',  label: 'INCOME',  key: '1', note: 'Everything that comes in: each parcel, each town, and the factor — what it makes, what reaches you, what it keeps.' },
  { id: 'upkeep',  label: 'UPKEEP',  key: '2', note: 'Every retainer, the wage the season takes, and what it buys.' },
  { id: 'vassals', label: 'VASSALS', key: '3', note: 'Client towns, sworn lords and the planes\' tithes.' },
  { id: 'houses',  label: 'HOUSES',  key: '4', note: 'Every house\'s chest, income, upkeep, supply and morale.' },
];

/**
 * THE WAGE PAYDAY CHARGES. The same line as game.js `payday()` — kept here so
 * the page can never print a number the season does not take. If payday
 * changes, change this, and the self-check below will tell you if you forgot.
 */
export function paydayWage(who) {
  if (!who) return 0;
  return wageFor(who);   // v10.20 — WP7: payday's own function, not a copy of its line
}

// ---------------------------------------------------------------------------
// COLUMNS — the plate iterates these; widths are shares of the table
// ---------------------------------------------------------------------------

export const COLS = {
  income: [
    { id: 'name',      label: 'PARCEL',    w: 0.30, align: 'left' },
    { id: 'gross',     label: 'MADE',      w: 0.09, align: 'right', coin: true },
    { id: 'wages',     label: 'GARRISON',  w: 0.12, align: 'right', coin: true, tint: '#c98f6a' },
    { id: 'remit',     label: 'TO YOU',    w: 0.10, align: 'right', coin: true, tint: '#7fe08a' },
    { id: 'kept',      label: 'KEPT',      w: 0.09, align: 'right', coin: true },
    { id: 'strongbox', label: 'STRONGBOX', w: 0.13, align: 'right', coin: true, tint: '#e8c268' },
    { id: 'tenureWord', label: 'TENURE',   w: 0.17, align: 'left',  tint: '#9fb0c0' },
  ],
  upkeep: [
    { id: 'name',     label: 'RETAINER', w: 0.30, align: 'left' },
    { id: 'rankName', label: 'RANK',     w: 0.14, align: 'left', tint: '#9fb0c0' },
    { id: 'where',    label: 'STANDS',   w: 0.10, align: 'left', tint: '#7f8a96' },
    { id: 'wage',     label: 'WAGE',     w: 0.09, align: 'right', coin: true, tint: '#c98f6a' },
    { id: 'force',    label: 'FORCE',    w: 0.09, align: 'right', tint: '#8fd694' },
    { id: 'perCoin',  label: 'PER COIN', w: 0.11, align: 'right', tint: '#8fd6c8' },
    { id: 'mountName', label: 'HORSE',   w: 0.11, align: 'left', tint: '#c9a86a' },
    { id: 'askWord',  label: 'ASKS',     w: 0.06, align: 'left', tint: '#c98f6a' },   // v8.72
  ],
  vassals: [
    { id: 'name',   label: 'WHO',      w: 0.34, align: 'left' },
    { id: 'kindWord', label: 'HOLDS',  w: 0.18, align: 'left', tint: '#9fb0c0' },
    { id: 'where',  label: 'WHERE',    w: 0.24, align: 'left', tint: '#7f8a96' },
    { id: 'pays',   label: 'PAYS',     w: 0.24, align: 'right', tint: '#e8c268' },
  ],
  houses: [
    { id: 'name',    label: 'HOUSE',   w: 0.26, align: 'left' },
    { id: 'power',   label: 'POWER',   w: 0.09, align: 'right', tint: '#e8c268' },
    { id: 'chest',   label: 'CHEST',   w: 0.10, align: 'right', coin: true },
    { id: 'income',  label: 'INCOME',  w: 0.10, align: 'right', coin: true, tint: '#7fe08a' },
    { id: 'upkeep',  label: 'UPKEEP',  w: 0.10, align: 'right', coin: true, tint: '#c98f6a' },
    { id: 'supplyWord', label: 'SUPPLY', w: 0.10, align: 'right', tint: '#8fd6c8' },
    { id: 'moraleWord', label: 'MORALE', w: 0.14, align: 'left', tint: '#9fb0c0' },
    { id: 'regions', label: 'GROUND',  w: 0.11, align: 'right', tint: '#7f8a96' },
  ],
};

// ---------------------------------------------------------------------------
// INCOME — the parcels
// ---------------------------------------------------------------------------

export function tenureWord(h) {
  if (!h) return 'held';
  if (h.seat) return 'the Seat';
  const t = String(h.tenure || h.whence || '').toLowerCase();
  if (/conquest|won/.test(t)) return 'conquered';
  if (/fealty/.test(t)) return 'in fealty';
  if (/bought/.test(t)) return 'bought';
  if (/resented/.test(t)) return 'resented';
  if (/dowry/.test(t)) return 'dowry';
  if (/grant/.test(t)) return 'granted';
  return t || 'held';
}

/**
 * One parcel's row: the NEXT season's booking, exactly as `holding.account`
 * would book it — the strongbox plus what the ground makes, the garrison paid
 * first (a coin a season for every twenty men), the remit by tenure, the rest
 * kept. `produceFn(h)` is game.js's `holdingProduce` (season, rights, unrest).
 */
export function parcelRow(h, made) {
  made = made || { coin: 0, stores: {}, goods: [], cutOff: false, pop: 0 };
  const men = h.garrisonStrength | 0;
  const gross = made.coin | 0;
  // V1188_CONSUMMATE — account() sells strongbox overflow before wages; count it here too
  const merged = ((h.goods || []).concat(made.goods || [])).map((x) => ({ id: x.id, n: x.n | 0 }));
  let mUnits = merged.reduce((a, x) => a + x.n, 0), soldCoin = 0;
  while (mUnits > 24 && merged.length) { const x = merged[0]; soldCoin += (GOODS[x.id] ? GOODS[x.id].worth : 1); x.n -= 1; mUnits -= 1; if (x.n <= 0) merged.shift(); }
  const pool = (h.coin | 0) + gross + soldCoin;
  const wages = Math.min(pool, Math.ceil(men / 20));
  const share = remitShare(h);
  const remit = made.cutOff ? 0 : Math.floor((pool - wages) * share);
  const kept = Math.max(0, pool - wages - remit);
  const goodsWorth = (made.goods || []).reduce((a, g) => a + (GOODS[g.id] ? GOODS[g.id].worth : 1) * g.n, 0);
  const stock = (h.goods || []).reduce((a, g) => a + g.n, 0);
  return {
    kind: 'parcel', id: `${h.designation}:${h.planeId}`,
    name: h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'a parcel'),
    designation: h.designation, planeId: h.planeId, planeName: h.planeName,
    seat: !!h.seat, cutOff: !!made.cutOff, tenureWord: tenureWord(h), share,
    gross, wages, men, remit, kept, strongbox: h.coin | 0, stock, goodsWorth,
    stores: made.stores || {}, pop: made.pop | 0,
    garrison: h.garrison ? (h.garrison.name || 'held') : null,
    specialty: h.specialty ? h.specialty.line : null,
  };
}

export function parcelRows(holdings, produceFn) {
  return (holdings || []).filter(Boolean).map((h) => parcelRow(h, produceFn ? produceFn(h) : null));
}

/**
 * v8.73 — THE TOWNS ON THE INCOME TAB. One row per client town, read off its
 * VASSALS row (the same townYield): MADE is its dues and its whole works, TO
 * YOU what it sends, KEPT the share of its works it keeps. Display only —
 * the statement sums the towns once, from VASSALS.
 */
export function townIncomeRows(vassals) {
  return (vassals || []).filter((v) => v && v.kind === 'town').map((v) => {
    const y = v.dues || { coin: v.tithe | 0, works: null };
    const works = (y.works && y.works.coin) | 0;
    const share = (y.hall && y.hall.share) || WORKS_SHARE;          // v8.74 — the hall raises it
    const kept = works - Math.floor(works * share) + ((y.artisan && y.artisan.kept) | 0);
    return {
      kind: 'town_income', id: `in:${v.id}`, name: v.name, townId: v.id,
      gross: (y.coin | 0) + kept, wages: 0, remit: y.coin | 0, kept, strongbox: 0,
      tenureWord: v.tenant ? 'town, in tenancy' : 'client town', where: v.where, pays: v.pays,
      souls: v.souls | 0, worksWord: v.worksWord || '',
    };
  });
}

/** v8.73 — the factor's projected sale as an INCOME row (factor.factorSale). */
export function factorIncomeRow(sale) {
  if (!sale || !(sale.coin > 0)) return null;
  return {
    kind: 'factor_income', id: 'factor', name: 'The factor — surplus stores',
    gross: sale.coin | 0, wages: 0, remit: sale.coin | 0, kept: 0, strongbox: 0,
    tenureWord: 'sold at the season', lines: sale.lines || [],
  };
}

// ---------------------------------------------------------------------------
// UPKEEP — the retainers
// ---------------------------------------------------------------------------

export function retainerRow(c, where, owed, forgives) {
  const wage = paydayWage(c);
  const force = followerForce(c);
  return {
    kind: 'retainer', id: c.id || c.name, name: c.name || c.id || 'a retainer',
    role: c.role || c.job || rankName(c), rank: companionRank(c), rankName: rankName(c),
    where, wage, force, perCoin: wage > 0 ? Math.round((force / wage) * 10) / 10 : 0,
    mounted: !!c.mount, mountName: c.mount ? (c.mount.name || 'a remount') : '—',
    owed: owed | 0, kin: !!c.kin, officer: !!(c.officer || c.detachedTo),
    // v8.72 — whether payday will ASK this wage (motive.forgives, payday's own call)
    asks: !forgives, askWord: forgives ? 'no' : 'yes',
  };
}

/** `owedFn(c)` and `forgivesFn(c)` are optional — game.js passes the arrears ledger and payday's motive. */
export function retainerRows(party, muster, owedFn, forgivesFn) {
  const rows = [];
  for (const c of party || []) if (c && c.alive !== false) rows.push(retainerRow(c, 'column', owedFn ? owedFn(c) : 0, forgivesFn ? forgivesFn(c) : false));
  for (const m of muster || []) if (m && m.alive !== false) rows.push(retainerRow(m, 'muster', owedFn ? owedFn(m) : 0, forgivesFn ? forgivesFn(m) : false));
  return rows;
}

// ---------------------------------------------------------------------------
// VASSALS — towns, sworn lords, the planes
// ---------------------------------------------------------------------------

export function vassalRows(ascent, planeNameOf) {
  const out = [];
  if (!ascent) return out;
  const nameOf = (id) => (planeNameOf && planeNameOf(id)) || id || 'a plane';
  for (const c of ascent.clients || []) {
    if (!c) continue;
    // v8.70 — what the town itself sends, by country.townYield: farms in open
    // country, the strange trades in the deep towns, markets on the Reach.
    // (The plane's tithe share for a client town stays in the PLANE row below.)
    const y = townYield(c);   // v8.72 — and its ground
    const settingWord = y.setting === 'open' ? 'open country' : y.setting === 'deep' ? 'a deep town' : 'the Reach';
    out.push({ kind: 'town', id: `town:${c.name}:${c.x},${c.y}`, name: c.name || 'a town', kindWord: c.tenantName ? `a client town, in tenancy · ${settingWord}` : `a client town · ${settingWord}`,
      where: nameOf(c.planeId), tenant: c.tenantName || null, pays: yieldLine(y), tithe: y.coin, dues: y,
      souls: y.pop, worksWord: worksLine(y.works), surveyed: !!(c.ground && c.ground.counts) });
  }
  for (const s of ascent.swornLords || []) {
    if (!s) continue;
    const n = s.parcels | 0;
    out.push({ kind: 'lord', id: `lord:${s.id || s.name}`, name: s.name || s.id || 'a sworn lord', kindWord: n ? `${n} parcel${n === 1 ? '' : 's'} of you` : 'sworn, landless',
      where: s.planeName || (s.planeId ? nameOf(s.planeId) : 'the board'), pays: n ? `${n} to your power` : 'a sword when called' });
  }
  for (const t of planeTithes(ascent)) {
    out.push({ kind: 'plane', id: `plane:${t.planeName}`, name: t.planeName, kindWord: t.whole ? 'a whole plane (Stanchiar)' : `${t.parcels} of nine parcels`,
      where: [t.garrison ? 'garrisoned' : null, t.clients ? `${t.clients} town${t.clients === 1 ? '' : 's'}` : null].filter(Boolean).join(', ') || 'nobody stands on it',
      pays: `${t.tithe} essence a season`, tithe: t.tithe, whole: !!t.whole });
  }
  return out;
}

// ---------------------------------------------------------------------------
// HOUSES — the tally
// ---------------------------------------------------------------------------

export function houseRow(l) {
  const income = (l.income && l.income.coin) | 0;
  const up = upkeepOf(l);
  const m = moraleOf(l);
  const s = supplyOf(l);
  const holdings = l.holdings ? ((l.holdings.size != null ? l.holdings.size : l.holdings.length) | 0) : 0;
  return {
    kind: 'house', id: l.id, name: l.name || l.id, you: !!l.isPlayer, ruined: !!l.ruined,
    power: l.power | 0, chest: l.chest | 0, income, upkeep: up, balance: income - up,
    supply: s, supplyWord: `×${s.toFixed(2)}`, morale: m, moraleWord: `${moraleWord(m)} (${m})`,
    scale: wingScale(l), regions: (l.income && l.income.regions) | 0 || holdings, holdings,
  };
}

export function houseRows(lords) {
  return (lords || []).filter((l) => l && !l.ruined).map(houseRow);
}

// ---------------------------------------------------------------------------
// THE STATEMENT — one paragraph the whole plate stands under
// ---------------------------------------------------------------------------

function sum(arr, key) {
  return (arr || []).reduce((n, x) => n + ((x && x[key]) | 0), 0);
}

/**
 * ctx: { parcels, retainers, vassals, purse, essence, arrearsOwed, lastRemitted }
 * Returns totals, the net a season, the runway, and the sentence.
 */
export function statement(ctx) {
  const P = ctx.parcels || [], R = ctx.retainers || [], V = ctx.vassals || [];
  const townDues = sum(V.filter((v) => v.kind === 'town'), 'tithe');   // v8.70 — was 'clienttown', which no row is
  const gross = sum(P, 'gross'), garrisonWages = sum(P, 'wages'), remit = sum(P, 'remit') + townDues, kept = sum(P, 'kept');
  const strongboxes = sum(P, 'strongbox');
  const salaries = sum(R, 'wage');
  // v8.72 — what payday will ASK: the wage of everyone who does not forgive it
  const asked = sum(R.filter((r) => r.asks !== false), 'wage');
  const forgiven = salaries - asked;
  const salariesColumn = sum(R.filter((r) => r.where === 'column'), 'wage');
  const salariesMuster = salaries - salariesColumn;
  const essenceIn = sum(V.filter((v) => v.kind === 'plane' && v.whole), 'tithe');   // V1187_KEPT — only whole planes tithe, as booked
  const purse = ctx.purse | 0;
  // v8.72 — THE FACTOR: what the house factor will sell of the stores above
  // their reserve at the season (factor.js; game.js projects it with the same
  // function tickStores sells with).
  const factor = ctx.factor | 0;
  const ways = ctx.ways | 0;   // V1145_CULTURE — shares in the Ways and a warden's stipend (culture.js)
  const net = remit + factor + ways - asked;
  const runway = net >= 0 ? Infinity : Math.floor(purse / -net);
  const mouths = R.length;
  const owed = ctx.arrearsOwed | 0;
  let line;
  const nTowns = V.filter((v) => v.kind === 'town').length;
  const towns = (townDues ? ` (${townDues} of it from ${nTowns} town${nTowns === 1 ? '' : 's'})` : '') + (factor ? ` and the factor ${factor} for the surplus stores` : '') + (ways ? ` and the Seat ${ways}` : '');
  if (!P.length && !R.length && !townDues) line = 'Nothing comes in and nobody is owed. That is the whole account of a hedge-rider.';
  const wagesWord = forgiven ? `${asked} in wages asked (${forgiven} more forgiven by men who are not here for the money)` : `${salaries} in wages`;
  if (!P.length && !R.length && !townDues) { /* the hedge-rider's line stands */ }
  else if (net >= 0) line = `${P.length ? 'The parcels and towns send' : 'Your towns send'} ${remit} a season${towns} against ${wagesWord}: ${net >= 0 ? '+' : ''}${net} a season into a purse of ${purse}.${owed ? ` ${owed} coin in arrears still stands.` : ''}`;
  else line = `${P.length ? 'The parcels and towns send' : 'Your towns send'} ${remit} a season${towns} against ${wagesWord}: ${net} a season. The purse of ${purse} lasts ${runway} season${runway === 1 ? '' : 's'} at that rate.${owed ? ` ${owed} coin in arrears besides.` : ''}`;
  return { gross, garrisonWages, remit, kept, strongboxes, salaries, asked, forgiven, salariesColumn, salariesMuster, essenceIn, purse, net, runway, mouths, owed, townDues, factor, ways, line };
}

// ---------------------------------------------------------------------------
// SORT — every column header is a sort; the same key twice flips it
// ---------------------------------------------------------------------------

export function sortRows(rows, key, dir) {
  const d = dir < 0 ? -1 : 1;
  const out = rows.slice();
  out.sort((a, b) => {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') return (y - x) * d;
    const sx = String(x == null ? '' : x), sy = String(y == null ? '' : y);
    return sx.localeCompare(sy) * d;
  });
  return out;
}

/** The next sort when the same header is struck again, or a new column. */
export function nextSort(state, key) {
  if (state && state.key === key) return { key, dir: -(state.dir || 1) };
  return { key, dir: 1 };
}

// ---------------------------------------------------------------------------
// HOVER — what a row says when the pointer rests on it
// ---------------------------------------------------------------------------

export function hoverFor(row) {
  if (!row) return [];
  const c = (n) => `${n | 0} coin`;
  switch (row.kind) {
    case 'parcel': {
      const L = [`${row.name} — ${row.tenureWord}${row.seat ? '' : `, ${Math.round(row.share * 100)}% of the box comes to you`}.`];
      if (row.cutOff) L.push('Cut off from the seat: it yields nothing this season.');
      else L.push(`The ground makes ${c(row.gross)} a season${row.men ? `; the garrison of ${row.men} takes ${c(row.wages)} first, from the strongbox` : '; no garrison to pay'}.`);
      L.push(`${c(row.remit)} is remitted to your purse; ${c(row.kept)} waits in the box (${c(row.strongbox)} there now${row.stock ? `, ${row.stock} goods worth ${row.goodsWorth + 0 ? '' : ''}` : ''}).`);
      const st = STORES.filter((k) => (row.stores[k] | 0) > 0).map((k) => `${row.stores[k]} ${k}`);
      if (st.length) L.push(`Stores: ${st.join(', ')}.`);
      if (row.specialty) L.push(`Artificers: ${row.specialty}.`);
      L.push('· click opens the parcel on the DOMINION plate');
      return L;
    }
    case 'retainer': {
      const L = [`${row.name}, ${row.role === row.rankName ? row.rankName : `${row.role} (${row.rankName})`} of the ${row.where}.`];
      L.push(`The season takes ${c(row.wage)} — the same line payday() charges — for a force of ${row.force}${row.mounted ? `, mounted on ${row.mountName}` : ', afoot'}.`);
      L.push(`${row.perCoin} force to the coin${row.perCoin >= 8 ? ': a bargain' : row.perCoin < 3 ? ': dear' : ''}.`);
      if (row.owed) L.push(`${c(row.owed)} owed in back wages.`);
      if (row.kin) L.push('Somebody\'s nephew: the stipend arrives for this one.');
      return L;
    }
    case 'town_income': return [`${row.name}: ¤${row.remit} a season to you.`, `${row.souls} souls; ${row.worksWord || 'works its ground'}.`,
      `It makes ¤${row.gross} and keeps ¤${row.kept} of its works. Sends ${row.pays}.`, 'Enter opens it on the VASSALS tab.'];
    case 'factor_income': return ['The house factor', `Sells ${row.lines.join(', ')} above four seasons' reserve: ¤${row.remit} at the season.`, 'Remounts and parchment are never sold. The STORES plate shows each reserve.'];
    case 'town': return [`${row.name}, ${row.kindWord} on ${row.where}.`, row.tenant ? `Held in tenancy of ${row.tenant}.` : 'Came over to you and stays while the plane is yours.',
      `${row.souls | 0} souls; ${row.worksWord || 'works its ground'}${row.surveyed ? '' : ' (its setting\'s typical ground; not yet surveyed)'}.`,   // v8.72
      `Sends ${row.pays}. Also one share of the plane's tithe in essence.`];
    case 'lord': return [`${row.name}, ${row.kindWord}.`, `Stands on ${row.where}; ${row.pays}.`, 'A sworn lord\'s parcels count to your power on the board and to the rung the Assize reads.'];
    case 'plane': return [`${row.name}: ${row.kindWord}.`, `${row.where}. Pays ${row.pays}${row.whole ? ' — a whole plane pays double' : ''}.`, 'Essence is the Great Game\'s blood; coin is what everybody below a cavalier counts.'];
    case 'house': {
      const L = [`${row.name}${row.you ? ' (your house)' : ''}: power ${row.power}, ${row.holdings} region${row.holdings === 1 ? '' : 's'}.`];
      L.push(`Chest ${c(row.chest)}; income ${c(row.income)} a season off the ground against ${c(row.upkeep)} in upkeep (${row.balance >= 0 ? '+' : ''}${row.balance}).`);
      L.push(`Supply ${row.supplyWord}, morale ${row.moraleWord}: every wing fights at ×${row.scale.toFixed(2)}.`);
      return L;
    }
    default: return [String(row.name || '')];
  }
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // THE WAGE IS PAYDAY'S WAGE — the one line the whole plate must not drift from.
  if (paydayWage({ wage: 3 }) !== 3) problems.push('a set wage was not charged as set');
  if (paydayWage({ rung: 2 }) !== wageFor({ rung: 2 })) problems.push('a rung-2 retainer is not paid the one wage');   // v10.20
  if (paydayWage({}) !== 2) problems.push('a bare retainer is not paid the rank-1 wage (2), as the strip shows');
  // THE COLUMNS FILL THE TABLE.
  for (const [tab, cols] of Object.entries(COLS)) {
    const w = cols.reduce((a, cc) => a + cc.w, 0);
    if (Math.abs(w - 1) > 0.02) problems.push(`the ${tab} columns sum to ${w.toFixed(2)}`);
    if (new Set(cols.map((cc) => cc.id)).size !== cols.length) problems.push(`the ${tab} columns repeat an id`);
    if (!TABS.find((t) => t.id === tab)) problems.push(`the ${tab} columns have no tab`);
  }
  if (new Set(TABS.map((t) => t.key)).size !== TABS.length) problems.push('two tabs share a key');
  // A PARCEL'S ROW BOOKS LIKE THE STRONGBOX. 40 men = 2 coin; conquest remits 35%.
  {
    const h = { designation: 'B', planeId: 'fire', planeName: 'the Ember Wastes', tenure: 'conquest', coin: 10, garrisonStrength: 40, goods: [] };
    const r = parcelRow(h, { coin: 20, stores: { grain: 4, iron: 6, salt: 0, remounts: 0, parchment: 0 }, goods: [{ id: 'ore', n: 2 }], pop: 6 });
    if (r.wages !== 2) problems.push(`forty men cost ${r.wages}, not 2`);
    if (r.remit !== Math.floor(28 * 0.35)) problems.push(`conquest remitted ${r.remit}`);
    if (r.remit + r.kept + r.wages !== 30) problems.push('the parcel row does not balance');
    if (r.tenureWord !== 'conquered') problems.push(`tenure read ${r.tenureWord}`);
    if (r.goodsWorth !== 10) problems.push(`two ore worth ${r.goodsWorth}`);
    if (!hoverFor(r).length || !hoverFor(r)[0].includes('Ember')) problems.push('a parcel says nothing on hover');
    const cut = parcelRow(h, { coin: 20, stores: {}, goods: [], cutOff: true });
    if (cut.remit !== 0) problems.push('a cut-off parcel remitted');
  }
  // THE RETAINERS AND THE STATEMENT.
  {
    const party = [{ id: 'a', name: 'Pryce', job: 'Retainer', rung: 1, alive: true, atk: 4, hp: 12, hpMax: 12 },
                   { id: 'b', name: 'Oran', job: 'Outrider', wage: 5, alive: true, atk: 6, hp: 18, hpMax: 18, mount: { name: 'a remount', hp: 20 } },
                   { id: 'c', name: 'Dead', alive: false }];
    const muster = [{ id: 'm', name: 'Levy', rung: 0 }];
    const R = retainerRows(party, muster, (c) => (c.id === 'a' ? 4 : 0));
    if (R.length !== 3) problems.push(`three living retainers read as ${R.length}`);
    if (R[0].wage !== 2 || R[1].wage !== 5 || R[2].wage !== 1) problems.push(`wages read ${R.map((r) => r.wage).join('/')}`);
    if (!(R[1].force > R[0].force)) problems.push('a mounted outrider is worth no more than a footman');
    if (R[0].owed !== 4) problems.push('the arrears did not reach the row');
    if (!hoverFor(R[1]).some((l) => /remount/.test(l))) problems.push('the horse is not on the hover');
    const P = [parcelRow({ designation: 'A', planeId: 'p', planeName: 'P', coin: 0, garrisonStrength: 0, goods: [] }, { coin: 12, stores: {}, goods: [] })];
    const S = statement({ parcels: P, retainers: R, vassals: [], purse: 40, arrearsOwed: 4 });
    if (S.salaries !== 8 || S.remit !== 6 || S.net !== -2) problems.push(`the statement reads remit ${S.remit}, wages ${S.salaries}, net ${S.net}`);
    if (S.runway !== 20) problems.push(`the runway reads ${S.runway}`);
    if (!/20 seasons/.test(S.line)) problems.push('the statement does not say how long the purse lasts');
    const rich = statement({ parcels: P, retainers: [], vassals: [], purse: 40 });
    if (rich.runway !== Infinity || !/\+6/.test(rich.line)) problems.push('a surplus did not read as one');
    if (!/hedge-rider/.test(statement({ parcels: [], retainers: [], vassals: [], purse: 0 }).line)) problems.push('an empty account has no sentence');
  }
  // THE VASSALS: towns, lords and planes each make a row that speaks.
  {
    const ascent = { holdings: [{ designation: 'A', planeId: 'fire', planeName: 'the Ember Wastes', share: 9, garrison: { name: 'x' } }],
      clients: [{ name: 'Slag Row', x: 1, y: 2, planeId: 'fire', tenantName: 'House Ash' }], swornLords: [{ id: 'l1', name: 'Lord Cinder', parcels: 2 }] };
    const V = vassalRows(ascent, (id) => (id === 'fire' ? 'the Ember Wastes' : id));
    const kinds = new Set(V.map((v) => v.kind));
    if (!kinds.has('town') || !kinds.has('lord')) problems.push(`vassal rows: ${[...kinds].join(',')}`);
    for (const v of V) if (!hoverFor(v).length) problems.push(`a ${v.kind} says nothing on hover`);
    const town = V.find((v) => v.kind === 'town');
    if (!town || town.where !== 'the Ember Wastes' || !/tenancy/.test(town.kindWord)) problems.push('the client town does not know its plane or its tenant');
  }
  // THE HOUSES: a rich house reads richer, and the ruined are not listed.
  {
    const rich = { id: 'r', name: 'Rich', power: 20, chest: 60, income: { coin: 40, regions: 3 }, captains: [], morale: 80, holdings: new Set(['a', 'b', 'c']) };
    const poor = { id: 'p', name: 'Poor', power: 60, chest: -10, income: { coin: 6, regions: 1 }, captains: [{}, {}], morale: 20, holdings: new Set(['d']) };
    const H = houseRows([rich, poor, { id: 'x', name: 'Gone', ruined: true }]);
    if (H.length !== 2) problems.push('a ruined house was tallied');
    if (!(H[0].supply > H[1].supply) || !(H[0].balance > H[1].balance)) problems.push('the rich house does not read richer');
    if (!/exultant/.test(H[0].moraleWord) || !/mutinous/.test(H[1].moraleWord)) problems.push(`morale words: ${H[0].moraleWord} / ${H[1].moraleWord}`);
    if (H[0].regions !== 3) problems.push('the regions did not count');
    const s = sortRows(H, 'power', 1);
    if (s[0].id !== 'p') problems.push('sort by power did not put the powerful first');
    const s2 = sortRows(H, 'power', -1);
    if (s2[0].id !== 'r') problems.push('the flipped sort did not flip');
    const byName = sortRows(H, 'name', 1);
    if (byName[0].id !== 'p') problems.push(`sort by name read ${byName.map((r) => r.name).join(',')}`);
    const ns = nextSort({ key: 'power', dir: 1 }, 'power');
    if (ns.dir !== -1) problems.push('striking a header twice did not flip it');
    if (nextSort(ns, 'chest').dir !== 1) problems.push('a new header did not start descending');
  }
  return problems;
}
