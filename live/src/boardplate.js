// ============================================================================
// THE BOARD PLATE (v8.61). The Grand Strategy & Faction Power Ledger.
// Modernized into the Civ-1 LEDGERS architecture (houses, powergraph history,
// wars/coalitions, and strategic intel + THE EDGE).
//
// Tabs: HOUSES · POWERGRAPH · WARS · INTEL
// Reads from greatGame, powerHistory, civics, and edgePressure.
// ============================================================================

import { livingLords } from './housebook.js';
import { topFive, cultureOf, willFlip, breakaway } from './civics.js';

export const TABS = [
  { id: 'houses',     label: 'HOUSES',     key: '1', note: 'All living great houses of the Nine Planes, their faction power, treasuries, and disposition toward you.' },
  { id: 'powergraph', label: 'POWERGRAPH', key: '2', note: 'Seasonal powergraph records and historical momentum shifts across the realm.' },
  { id: 'wars',       label: 'WARS',       key: '3', note: 'Active military campaigns, rival coalitions, and border clashes.' },
  { id: 'intel',      label: 'INTEL',      key: '4', note: 'Strategic intelligence: five greatest holdings, culture flip risks, sea power, and breakaway houses.' },
];

export const COLS = {
  houses: [
    { id: 'name',     label: 'HOUSE',        w: 0.28, align: 'left' },
    { id: 'arms',     label: 'ARMS',         w: 0.14, align: 'left',  tint: '#e8c268' },
    { id: 'power',    label: 'POWER',        w: 0.14, align: 'right', tint: '#ffd76a' },
    { id: 'chest',    label: 'CHEST',        w: 0.14, align: 'right', tint: '#8fd694' },
    { id: 'holdings', label: 'HOLDINGS',     w: 0.14, align: 'right', tint: '#9fb0c0' },
    { id: 'status',   label: 'DISPOSITION',  w: 0.16, align: 'left',  tint: '#8fd6c8' },
  ],
  powergraph: [
    { id: 'season',   label: 'SEASON',       w: 0.16, align: 'left' },
    { id: 'leader',   label: 'LEADER',       w: 0.28, align: 'left',  tint: '#ffd76a' },
    { id: 'leadPower',label: 'LEAD POWER',   w: 0.16, align: 'right', tint: '#ffd76a' },
    { id: 'myPower',  label: 'YOUR POWER',   w: 0.16, align: 'right', tint: '#8fd6c8' },
    { id: 'shift',    label: 'BOARD DRIFT',  w: 0.24, align: 'left',  tint: '#9fb0c0' },
  ],
  wars: [
    { id: 'target',   label: 'THEATRE',      w: 0.28, align: 'left' },
    { id: 'aggressor',label: 'AGGRESSOR',    w: 0.24, align: 'left',  tint: '#ff8a8a' },
    { id: 'strength', label: 'MIGHT',        w: 0.16, align: 'right', tint: '#ffd76a' },
    { id: 'status',   label: 'WAR STATE',    w: 0.32, align: 'left',  tint: '#8fd6c8' },
  ],
  intel: [
    { id: 'topic',     label: 'INTEL REPORT', w: 0.26, align: 'left',  tint: '#e8c268' },
    { id: 'focus',     label: 'SUBJECT',      w: 0.26, align: 'left' },
    { id: 'metric',    label: 'METRIC',       w: 0.18, align: 'right', tint: '#8fd6c8' },
    { id: 'assessment',label: 'ASSESSMENT',   w: 0.30, align: 'left',  tint: '#9fb0c0' },
  ],
};

/** HOUSES. Living great game lords + THE EDGE row. */
export function houseRows(greatGame = null, edgePressure = 0, playerPowerVal = 1) {
  const lords = (greatGame && greatGame.lords) || [];
  const rows = [];
  // Player
  const pl = greatGame && greatGame.playerLord;
  rows.push({
    kind: 'board_house',
    id: 'you',
    name: (pl && pl.name) || 'Your House',
    arms: 'Quartered',
    power: (pl && pl.power) | 0,   // V1177_ONE_WEIGHING — board scope, like every other row in this column
    aggregate: playerPowerVal | 0,
    chest: (pl && pl.chest | 0) || 0,
    holdings: (pl && pl.holdings ? (pl.holdings.size || pl.holdings.length) : 1) | 0,
    status: 'High Seat Contender',
    lordId: (pl && pl.id) || null,   // V1180_BAR_ACTS — Enter opens the book, not a dead row
    isPlayer: true,
  });
  // Rivals
  for (const l of lords) {
    if (l.isPlayer || l.ruined) continue;
    const hCount = l.holdings ? (l.holdings.size != null ? l.holdings.size : l.holdings.length) : 0;
    const fav = l.favour | 0;
    const disp = fav >= 6 ? 'Affined (+)' : fav <= -3 ? 'Hostile (-)' : 'Neutral';
    rows.push({
      kind: 'board_house',
      id: l.id,
      name: l.name || l.house || l.id,
      arms: l.arms ? 'Quartered' : 'Ancient',
      power: l.power | 0,
      chest: l.chest | 0,
      holdings: hCount,
      status: disp,
      isPlayer: false,
    });
  }
  // THE EDGE (Roadmap §3)
  if (edgePressure > 0) {
    rows.push({
      kind: 'board_edge',
      id: 'edge',
      name: 'THE EDGE (Unmaking)',
      arms: 'Void Umbra',
      power: edgePressure * 8,
      chest: 0,
      holdings: edgePressure >= 12 ? 'Unmaking' : 'Menace',
      status: edgePressure >= 12 ? 'THE UNMAKING' : edgePressure >= 6 ? 'Presses' : 'Held back',
      isEdge: true,
    });
  }
  return rows;
}

/**
 * POWERGRAPH. v8.70 — read off the powergraph's own record (civics.record:
 * `{ seasons: [{ turn, share: { houseId: permille } }] }`), the same rows
 * drawPowergraph draws. Agy's version read an array of `{ top, playerPower }`
 * that nothing writes and fell back to a made-up "Dominant House 50".
 */
export function powergraphRows(powerHistory = null, lords = [], playerPowerVal = 1) {
  const rows = [];
  const seasons = (powerHistory && Array.isArray(powerHistory.seasons)) ? powerHistory.seasons : [];
  const nameOf = (id) => {
    const l = (lords || []).find((x) => x && x.id === id);
    if (l && l.isPlayer) return 'You';
    return (l && (l.name || l.id)) || id;
  };
  const meId = ((lords || []).find((l) => l && l.isPlayer) || {}).id || 'you';
  for (let i = seasons.length - 1; i >= 0 && rows.length < 12; i--) {
    const s = seasons[i];
    const prev = seasons[i - 1];
    let lead = null, lv = -1;
    for (const [id, v] of Object.entries(s.share || {})) if ((v | 0) > lv) { lv = v | 0; lead = id; }
    const mine = (s.share && s.share[meId]) | 0;
    const before = prev && prev.share ? (prev.share[meId] | 0) : mine;
    const d = mine - before;
    rows.push({
      kind: 'board_powergraph',
      id: `pg:${s.turn | 0}:${i}`,
      season: `turn ${s.turn | 0}`,
      leader: lead ? nameOf(lead) : '—',
      leadPower: `${(lv / 10).toFixed(1)}%`,
      myPower: `${(mine / 10).toFixed(1)}%`,
      shift: d > 0 ? `you +${(d / 10).toFixed(1)}` : d < 0 ? `you ${(d / 10).toFixed(1)}` : 'you held',
    });
  }
  if (!rows.length) {
    rows.push({ kind: 'board_powergraph', id: 'pg:none', season: '—', leader: 'no season recorded yet', leadPower: '—', myPower: `power ${playerPowerVal | 0}`, shift: 'a season must turn first' });
  }
  return rows;
}

/**
 * WARS. v8.70 — the board's own record. The coalition is the real one
 * (`game.myCoalition()` → interregnum.coalitionAgainst, the weight the Assize
 * charges you), and the war moves are the board's log lines (`greatGame.log`,
 * `_note`), newest first. Agy's version invented a "league" from a power
 * difference and read a `target` field no house carries.
 */
const WAR_WORDS = /moves against|takes|has taken|breaks faith|is put off|cannot pay|come for/;
function houseWarRows(greatGame = null, edgePressure = 0, coalition = null) {
  const rows = [];
  const lords = (greatGame && greatGame.lords) || [];
  if (coalition && (coalition.members || []).length) {
    rows.push({
      kind: 'board_war',
      id: 'coalition',
      target: 'your claim',
      aggressor: coalition.members.slice(0, 3).map((m) => m.name || m.id).join(', ') + (coalition.members.length > 3 ? ` +${coalition.members.length - 3}` : ''),
      strength: coalition.weight | 0,
      status: `${coalition.members.length} house${coalition.members.length === 1 ? '' : 's'} would combine`,
    });
  }
  const log = (greatGame && Array.isArray(greatGame.log)) ? greatGame.log : [];
  for (let i = log.length - 1; i >= 0 && rows.length < 14; i--) {
    const e = log[i];
    if (!e || !WAR_WORDS.test(e.text || '')) continue;
    const who = lords.find((l) => l && l.name && (e.text || '').startsWith(l.name));
    rows.push({
      kind: 'board_war',
      id: `log:${i}`,
      target: e.text,
      aggressor: who ? who.name : '—',
      strength: who ? (who.power | 0) : 0,
      status: `turn ${e.turn | 0}`,
    });
  }
  // The Edge threat
  if (edgePressure >= 6) {
    rows.push({
      kind: 'board_war',
      id: 'edge_threat',
      target: 'The Outer Frontier',
      aggressor: 'The Edge',
      strength: edgePressure * 8,
      status: edgePressure >= 12 ? 'Unmaking Breach' : 'Incursion Watching',
    });
  }
  if (!rows.length) {
    rows.push({
      kind: 'board_war',
      id: 'peace',
      target: 'The Nine Planes',
      aggressor: 'None',
      strength: 0,
      status: 'Uneasy Truce Across the Realm',
    });
  }
  return rows;
}

/**
 * v9.20 — WP9: YOUR OWN CAMPAIGNS. The houses' wars, and then every campaign
 * order you put coin behind, newest first (eight shown): the season, the coin,
 * what it took — or that it rode out and took nothing, or found no plane and
 * the coin came home.
 */
export function orderRows(orders = [], standing = null) {
  // V1180_BAR_ACTS — a house with ground can order from this tab. Past
  // orders stay the record. No standing, no invented order.
  const rows = (orders || []).slice(-8).reverse().map((o, i) => ({
    kind: 'board_order',
    id: `order_${o.season | 0}_${i}`,
    target: `Season ${o.season | 0} — your order`,
    aggressor: 'your house',
    strength: `¤${o.coin | 0}`,
    status: (o.took | 0) > 0
      ? `took ${o.took} parcel${o.took === 1 ? '' : 's'} on ${o.planes} plane${o.planes === 1 ? '' : 's'}`
      : o.refunded ? 'found no plane; the coin came home'
      : `rode out on ${o.planes} plane${o.planes === 1 ? '' : 's'}, took nothing`,
  }));
  if (standing && !standing.offer && (standing.coin | 0) > 0) {
    rows.unshift({
      kind: 'board_order',
      id: 'order:stands',
      target: `Season ${standing.season | 0} — the order that stands`,
      aggressor: 'your house',
      strength: `¤${standing.coin | 0}`,
      status: 'the captains have the coin; the season has not turned',
    });
  } else if (standing && standing.offer) {
    rows.unshift({
      kind: 'board_order',
      id: 'order:now',
      target: 'Order a campaign',
      aggressor: 'your house',
      strength: `¤${standing.coin | 0}`,
      status: 'one order a season, from the ground you hold',
    });
  }
  return rows;
}

export function warRows(greatGame = null, edgePressure = 0, coalition = null, orders = [], standing = null) {
  const mine = orderRows(orders, standing);
  const now = mine.filter((r) => r && (r.id === 'order:now' || r.id === 'order:stands'));
  const past = mine.filter((r) => r && r.id !== 'order:now' && r.id !== 'order:stands');
  return now.concat(houseWarRows(greatGame, edgePressure, coalition)).concat(past);
}

/** INTEL. Strategic analysis. */
export function intelRows(game = {}) {
  const rows = [];
  const dm = typeof game.dominion === 'function' ? game.dominion() : { ledger: { rows: [] } };
  const lr = (dm.ledger && dm.ledger.rows) || [];
  // Top 5 holdings
  const five = topFive(lr);
  if (five.length) {
    rows.push({
      kind: 'board_intel',
      id: 'top_holdings',
      topic: 'Greatest Holding',
      focus: five[0].name,
      metric: `${five[0].pop} souls`,
      assessment: 'Heart of realm tax base & garrisons',
    });
  }
  // Sea-power
  const rivalGals = ((game.greatGame && game.greatGame.lords) || [])
    .filter((l) => l && !l.isPlayer)
    .reduce((n, l) => n + (typeof game.greatGame.fleetOf === 'function' ? game.greatGame.fleetOf(l) : 0), 0);
  rows.push({
    kind: 'board_intel',
    id: 'sea_power',
    topic: 'Naval Dominance',
    focus: 'Tidewrights Fleet',
    metric: `${game.fleet | 0} vs ${rivalGals} galleys`,
    assessment: (game.fleet | 0) >= rivalGals ? 'You hold naval supremacy' : 'Rival houses outnumber your sails',
  });
  // Culture flip risk
  const mineCulture = {
    parchment: (game.stores && game.stores.parchment) | 0,
    generations: (game.ascent && game.ascent.generations) | 0,
    seasonsHeld: (game.ascent && game.ascent.seasons) | 0,
  };
  const cultScore = cultureOf(mineCulture);
  rows.push({
    kind: 'board_intel',
    id: 'culture',
    topic: 'Realm Culture',
    focus: 'Imperial Preponderance',
    metric: `Rating ${cultScore}`,
    assessment: 'Parchment archives and dynastic seasons secure border loyalty',
  });
  // Breakaway
  const rivals = ((game.greatGame && game.greatGame.lords) || []).filter((l) => l && !l.isPlayer);
  const away = breakaway(game.powerHistory, rivals);
  if (away) {
    rows.push({
      kind: 'board_intel',
      id: 'breakaway',
      topic: 'Rising Rival',
      focus: away.name,
      metric: `+${away.gain} share`,
      assessment: `Holds ${away.share} of the Great Game; primary peer competitor`,
      lordId: away.id,
    });
  } else {
    rows.push({
      kind: 'board_intel',
      id: 'breakaway_none',
      topic: 'Balance of Power',
      focus: 'The Multiverse',
      metric: 'Balanced',
      assessment: 'No single rival house has pulled away from the pack',
    });
  }
  return rows;
}

/** Hover tooltips for Board rows. */
export function hoverFor(r) {
  if (!r) return [];
  switch (r.kind) {
    case 'board_house':
      return [
        r.name,
        `Arms: ${r.arms} · Power: ${r.power}`,
        `Treasury chest: ¤${r.chest}`,
        `Holdings: ${r.holdings} territories`,
        `Disposition: ${r.status}`,
      ];
    case 'board_edge':
      return [
        r.name,
        `Cosmic threat level: ${r.power}`,
        `Status: ${r.status}`,
        'The unmaking force outside the Great Game. Answer with garrisons and campaigns.',
      ];
    case 'board_powergraph':
      return [
        r.season,
        `Dominant power: ${r.leader} (${r.leadPower})`,
        `Your power: ${r.myPower}`,
        `Trend: ${r.shift}`,
      ];
    case 'board_war':
      return [
        r.target,
        `Aggressor: ${r.aggressor}`,
        `Force might: ${r.strength}`,
        `Status: ${r.status}`,
      ];
    case 'board_order':
      return [
        r.target,
        `Coin behind it: ${r.strength}`,
        `What came of it: ${r.status}`,
        r.id === 'order:now'
          ? 'Enter spends the coin. The captains ride when the season turns.'
          : 'The record of an order. C on THE BOARD files the next one.',
      ];
    case 'board_intel':
      return [
        r.topic,
        `Focus: ${r.focus}`,
        `Data: ${r.metric}`,
        r.assessment,
      ];
    default:
      return [r.name || r.topic || 'Strategic report'];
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
  const h = houseRows(null, 6, 10);
  if (!h.length) problems.push('houseRows empty');
  const hov = hoverFor(h[0]);
  if (!Array.isArray(hov) || !hov.length) problems.push('hoverFor must return non-empty array');
  const ord = orderRows([{ season: 3, coin: 40, planes: 1, took: 2 }, { season: 4, coin: 30, planes: 0, took: 0, refunded: true }]);
  if (ord.length !== 2 || ord[0].target.indexOf('Season 4') < 0) problems.push('order rows are not newest first');
  if (!/took 2 parcels/.test(ord[1].status) || !/coin came home/.test(ord[0].status)) problems.push('order rows misreport what came of them');
  const offer = orderRows([], { offer: true, coin: 20, season: 1 });
  if (offer.length !== 1 || offer[0].id !== 'order:now') problems.push('a house with ground cannot order from the wars tab');
  const stands = orderRows([{ season: 2, coin: 10, planes: 1, took: 0 }], { offer: false, coin: 40, season: 5 });
  if (stands[0].id !== 'order:stands' || stands.length !== 2) problems.push('a standing order did not lead the record');
  const led = warRows(null, 0, null, [], { offer: true, coin: 20, season: 1 });
  if (!led.length || led[0].id !== 'order:now') problems.push('the wars tab hid the order behind the record');
  if (problems.length) throw new Error('boardplate selfCheck failed: ' + problems.join('; '));
  return true;
}
