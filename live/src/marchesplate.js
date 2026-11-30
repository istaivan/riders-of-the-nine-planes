// ============================================================================
// THE MARCHES PLATE (v10.60). Rung 5 Civ-1 ledger plate for the imperial frontier,
// the Watch, the Edge outside the Great Game, and border reliefs/treaties.
//
// Designed in docs/CIV1_MENUS_AND_THE_REST.md §3 & docs/AURA_BREADCRUMB_v8_50.md §2:
// "a MARCHES plate (rung 5: WATCH · ANSWER · TREATY) by §2 of the v8.50 breadcrumb".
//
// Pure: game.js hands it plain state, it hands back rows.
// No fabricated data.
// Tabs: WATCH (1) · ANSWER (2) · RELIEF (3) · TREATY (4)
// ============================================================================

import { EDGE, edgeSeason } from './spine.js';
import { parcelsOfHolding } from './ascent.js';
import { populationOf } from './dominion.js';
import { relationOf, RELATION } from './heraldry.js';   // v10.79 — the treaty is the coat's kinship

export const TABS = [
  { id: 'watch',  label: 'WATCH',  key: '1', note: 'Every March and plane frontier: held ground, Watch garrison strength, and the Edge threat.' },
  { id: 'answer', label: 'ANSWER', key: '2', note: 'How the realm answers the Edge: garrisoned thresholds (20 per answer), campaign orders, and sworn lords.' },
  { id: 'relief', label: 'RELIEF', key: '3', note: 'Relief columns across the gates: Dawnbreach dispatches, enemy Duskbreach warnings, and militia reserves.' },
  { id: 'treaty', label: 'TREATY', key: '4', note: 'Border terms and non-aggression pacts with rival houses, sworn peace-bonds, and frontier truces.' },
];

export const COLS = {
  watch: [
    { id: 'plane',    label: 'PLANE',        w: 0.22, align: 'left',  tint: '#ffd76a' },
    { id: 'parcels',  label: 'PARCELS',      w: 0.12, align: 'right', tint: '#8fd6c8' },
    { id: 'garrison', label: 'GARRISON',     w: 0.16, align: 'right', tint: '#8fd694' },
    { id: 'warden',   label: 'WARDEN',       w: 0.24, align: 'left',  tint: '#9fb0c0' },
    { id: 'status',   label: 'EDGE STATUS',  w: 0.26, align: 'left',  tint: '#ff8a8a' },
  ],
  answer: [
    { id: 'source',   label: 'ANSWER SOURCE', w: 0.28, align: 'left',  tint: '#ffd76a' },
    { id: 'type',     label: 'TYPE',          w: 0.20, align: 'left',  tint: '#9fb0c0' },
    { id: 'weight',   label: 'OFFSET',        w: 0.18, align: 'right', tint: '#8fd694' },
    { id: 'status',   label: 'STATUS',        w: 0.34, align: 'left',  tint: '#8fd6c8' },
  ],
  relief: [
    { id: 'column',   label: 'COLUMN',        w: 0.28, align: 'left',  tint: '#ffd76a' },
    { id: 'from',     label: 'ORIGIN',        w: 0.22, align: 'left',  tint: '#9fb0c0' },
    { id: 'riders',   label: 'RIDERS',        w: 0.14, align: 'right', tint: '#8fd694' },
    { id: 'eta',      label: 'ETA',           w: 0.16, align: 'right', tint: '#ffd76a' },
    { id: 'state',    label: 'DISPOSITION',   w: 0.20, align: 'left',  tint: '#8fd6c8' },
  ],
  treaty: [
    { id: 'house',    label: 'HOUSE',         w: 0.26, align: 'left',  tint: '#ffd76a' },
    { id: 'terms',    label: 'TERMS',         w: 0.22, align: 'left',  tint: '#9fb0c0' },
    { id: 'borders',  label: 'BORDERS',       w: 0.18, align: 'right', tint: '#8fd6c8' },
    { id: 'stance',   label: 'STANCE',        w: 0.18, align: 'left',  tint: '#ffd76a' },
    { id: 'tribute',  label: 'TRIBUTE',       w: 0.16, align: 'right', tint: '#e8c268', coin: true },
  ],
};

const noneRow = (kind, id, first, rest) => Object.assign({ kind, id }, first, rest || {});

/**
 * WATCH ROWS.
 * Lists the 9 planes with holdings, watch garrisons, and edge threat status.
 */
export function watchRows(planes = [], ascent = {}, edgePressure = 0) {
  const holdings = (ascent && ascent.holdings) || [];
  const list = Array.isArray(planes) ? planes : [];
  if (!list.length) {
    return [noneRow('mch_none', 'watch:none', {
      plane: 'No planes registered', parcels: '—', garrison: '—', warden: '—', status: 'quiet',
    })];
  }
  return list.map((p) => {
    const planeHoldings = holdings.filter((h) => h && h.planeId === p.id);
    let totalParcels = 0, garrison = 0;
    let warden = 'none posted';
    for (const h of planeHoldings) {
      const pCount = h.parcels != null ? (h.parcels | 0) : parcelsOfHolding(h);
      totalParcels += pCount;
      const g = h.garrisonStrength | 0;
      garrison += g;
      if (h.garrison && h.garrison.name) warden = h.garrison.name;
    }
    const whole = totalParcels >= 9;
    let status = 'Quiet';
    if (edgePressure >= EDGE.unmaking) {
      status = 'UNMAKING THREAT';
    } else if (whole && edgePressure > 0) {
      status = `Edge Pressing (${edgePressure})`;
    } else if (whole) {
      status = 'Held & Closed';
    } else if (totalParcels > 0) {
      status = `${totalParcels}/9 held`;
    }
    return {
      kind: 'mch_watch',
      id: `watch:${p.id}`,
      planeId: p.id,
      plane: p.name || p.id,
      parcels: `${totalParcels}/9`,
      rawParcels: totalParcels,
      whole,
      garrison: garrison ? `${garrison} men` : 'none',
      rawGarrison: garrison,
      warden,
      status,
      edgePressure: edgePressure | 0,
    };
  });
}

/**
 * ANSWER ROWS.
 * Shows each active and potential offset against Edge pressure.
 */
export function answerRows(ascent = {}, edgePressure = 0, campaignOrder = false, swornLords = []) {
  const rows = [];
  const holdings = (ascent && ascent.holdings) || [];
  let closedGarrisons = 0;
  for (const h of holdings) {
    const pCount = h.parcels != null ? (h.parcels | 0) : parcelsOfHolding(h);
    if (pCount >= 9) closedGarrisons += (h.garrisonStrength | 0);
  }
  const garrisonAnswer = Math.floor(closedGarrisons / EDGE.garrison);
  rows.push({
    kind: 'mch_answer',
    id: 'answer:garrison',
    source: 'Closed Plane Garrisons',
    type: 'Garrison watch',
    weight: `-${garrisonAnswer}`,
    rawWeight: garrisonAnswer,
    status: `${closedGarrisons} men on closed planes (${EDGE.garrison} men per -1 pressure)`,
    active: garrisonAnswer > 0,
  });

  const orderAnswer = campaignOrder ? EDGE.order : 0;
  rows.push({
    kind: 'mch_answer',
    id: 'answer:order',
    source: 'Campaign Order',
    type: 'Marshal offensive',
    weight: `-${orderAnswer}`,
    rawWeight: orderAnswer,
    status: campaignOrder ? 'Active campaign order holds the marches' : 'No seasonal campaign order issued (C key)',
    active: !!campaignOrder,
  });

  const lordsList = Array.isArray(swornLords) ? swornLords : [];
  const lordsAnswer = lordsList.length * EDGE.lord;
  rows.push({
    kind: 'mch_answer',
    id: 'answer:lords',
    source: 'Sworn Vassal Lords',
    type: 'Feudal oaths',
    weight: `-${lordsAnswer}`,
    rawWeight: lordsAnswer,
    status: lordsList.length ? `${lordsList.length} sworn lord${lordsList.length === 1 ? '' : 's'} warding frontiers` : 'No sworn lords under your house',
    active: lordsList.length > 0,
  });

  const totalAnswer = garrisonAnswer + orderAnswer + lordsAnswer;
  rows.push({
    kind: 'mch_answer',
    id: 'answer:total',
    source: 'Total Watch Strength',
    type: 'Combined defense',
    weight: `-${totalAnswer}`,
    rawWeight: totalAnswer,
    status: edgePressure <= 0 ? 'The frontiers are tranquil' : (totalAnswer >= edgePressure ? 'The Watch fully checks the Edge' : `Edge outpresses Watch by ${edgePressure - totalAnswer}`),
    active: totalAnswer >= edgePressure,
  });

  return rows;
}

/**
 * RELIEF ROWS.
 * Lists active and standby relief columns, foe warnings, and militia pools.
 */
export function reliefRows(relief = null, foeRelief = null, pool = null, board = null) {
  const rows = [];
  if (relief && relief.size) {
    rows.push({
      kind: 'mch_relief',
      id: 'relief:friendly',
      column: relief.militia ? 'Town Militia' : (relief.onMarch ? 'March Relief' : 'Dawnbreach Relief'),
      from: relief.from ? String(relief.from) : 'Your ground',
      riders: `${relief.told && relief.fate !== 'arrives' ? relief.survivors : relief.size}`,
      eta: `${Math.max(0, relief.left | 0)} turns`,
      state: relief.recalled ? 'Recalled' : (relief.told && relief.fate === 'mauled' ? 'Mauled en route' : 'En route'),
      rawLeft: relief.left | 0,
      friendly: true,
      canRecall: !relief.recalled && (relief.left | 0) > 0,
    });
  }
  if (foeRelief && foeRelief.warned) {
    const skew = foeRelief.saidEta != null && foeRelief.eta != null ? (foeRelief.saidEta | 0) - (foeRelief.eta | 0) : 0;
    const turns = Math.max(0, (foeRelief.left | 0) + skew);
    rows.push({
      kind: 'mch_relief',
      id: 'relief:foe',
      column: 'Duskbreach Incursion',
      from: 'Hostile Domain',
      riders: `~${foeRelief.saidSize != null ? foeRelief.saidSize : foeRelief.size}`,
      eta: `${turns} turns`,
      state: foeRelief.feint ? 'Feint (reported)' : 'Imminent breach',
      rawLeft: turns,
      friendly: false,
      canRecall: false,
    });
  }
  // v10.79 — rival columns the board actually sent
  (board || []).forEach((b, i) => {
    if (!b) return;
    rows.push({
      kind: 'mch_relief',
      id: `relief:board:${i}:${b.from || 'house'}`,
      column: 'Rival Column',
      from: b.from || 'a house',
      riders: `${b.told && b.fate !== 'arrives' ? b.survivors : b.size}`,
      eta: `${Math.max(0, b.left | 0)} turns`,
      state: b.fate === 'lost' ? 'Lost on the road' : `Riding against ${b.against || 'a neighbour'}`,
      rawLeft: b.left | 0,
      friendly: false,
      canRecall: false,
    });
  });
  if (pool && pool.men > 0) {
    rows.push({
      kind: 'mch_relief',
      id: 'relief:reserve',
      column: 'Garrison Militia Pool',
      from: pool.from ? pool.from.name : 'Domain holdings',
      riders: `${pool.men}`,
      eta: 'Ready',
      state: 'Standing watch at holdings',
      rawLeft: 0,
      friendly: true,
      canRecall: false,
    });
  }
  if (!rows.length) {
    rows.push(noneRow('mch_none', 'relief:none', {
      column: 'No relief columns on the road',
      from: '—', riders: '0', eta: '—', state: 'No breaches active',
    }));
  }
  return rows;
}

/**
 * TREATY ROWS.
 * Lists diplomatic status, pacts, truces, and border relations with rival houses.
 */
export function treatyRows(greatGame = {}) {
  const lords = (greatGame && greatGame.lords) || [];
  const player = greatGame && greatGame.playerLord;
  const playerFaction = player && player.faction;
  const rivals = lords.filter((l) => l && !l.isPlayer && !l.ruined);
  if (!rivals.length) {
    return [noneRow('mch_none', 'treaty:none', {
      house: 'No rival houses on the board', terms: '—', borders: '0', stance: 'Solitary', tribute: 0,
    })];
  }
  // v10.79 — the treaty is the coat. greatGame.wars / truces / pacts are not fields the board keeps.
  const truceId = greatGame.outsiderTruce && (greatGame.outsiderTruce.houseId || greatGame.outsiderTruce.id);

  return rivals.map((l) => {
    const kin = relationOf(playerFaction, l.faction) || relationOf(l.faction, playerFaction);
    let terms = 'No Bond Filed';
    let stance = 'Unbound';
    let bond = false;
    if (l.sworn || l.swornTo === 'you' || l.cadetOf === 'you') {
      terms = 'Sworn Fealty';
      stance = 'Vassal';
      bond = true;
    } else if (truceId && l.id === truceId) {
      terms = 'Outsider Truce';
      stance = 'Truce';
      bond = true;
    } else if (kin === RELATION.FEUD) {
      terms = 'At Feud';
      stance = 'Hostile';
      bond = true;
    } else if (kin === RELATION.MARRIED) {
      terms = 'Marriage Bond';
      stance = 'Kindred';
      bond = true;
    } else if (kin === RELATION.HEIR) {
      terms = 'Heir of the Union';
      stance = 'Kindred';
      bond = true;
    } else if (kin === RELATION.CADET) {
      terms = 'Cadet Branch';
      stance = 'Kindred';
      bond = true;
    } else if (kin === RELATION.ADOPTED) {
      terms = 'Adopted House';
      stance = 'Kindred';
      bond = true;
    } else if (kin === RELATION.SWORN) {
      terms = 'Sworn to the House';
      stance = 'Bound';
      bond = true;
    }
    const borderCount = l.holdings ? l.holdings.size : (l.regions ? l.regions.length : 0);
    const tribute = l.tribute | 0;
    return {
      kind: 'mch_treaty',
      id: `treaty:${l.id}`,
      lordId: l.id,
      house: l.name || l.house || l.id,
      terms,
      borders: `${borderCount} region${borderCount === 1 ? '' : 's'}`,
      stance,
      tribute,
      sworn: !!(l.sworn || l.swornTo === 'you'),
      atWar: kin === RELATION.FEUD,
      bond,
    };
  });
}

/**
 * HOVER CARD for Marches plate rows.
 */
export function hoverFor(row) {
  if (!row) return [];
  if (row.kind === 'mch_watch') {
    return [
      row.plane,
      `· Parcels held: ${row.parcels} (whole plane: ${row.whole ? 'yes' : 'no'})`,
      `· Garrison on frontier: ${row.garrison} · Warden: ${row.warden}`,
      `· Edge status: ${row.status}`,
    ];
  }
  if (row.kind === 'mch_answer') {
    return [
      row.source,
      `· Type: ${row.type} · Offset: ${row.weight} pressure`,
      `· ${row.status}`,
      '· 20 garrison = -1, campaign order = -4, sworn lord = -1',
    ];
  }
  if (row.kind === 'mch_relief') {
    return [
      row.column,
      `· Origin: ${row.from} · Strength: ${row.riders} riders`,
      `· Arrival in: ${row.eta} · Status: ${row.state}`,
      row.canRecall ? '· Press Enter or click to issue a RECALL order' : '· Dawnbreach opens to reinforce company; Duskbreach admits foes',
    ];
  }
  if (row.kind === 'mch_treaty') {
    return [
      row.house,
      `· Terms: ${row.terms} · Diplomatic stance: ${row.stance}`,
      `· Border extent: ${row.borders}`,
      row.tribute ? `· Annual tribute remittance: ¤${row.tribute}` : '· No tribute paid or owed across this frontier',
      row.bond ? '· Read off the coats, the same kinship the board fights by' : '· No bond is filed between your house and this one',
    ];
  }
  return [row.name || 'Marches Entry', '· Frontier ledger record'];
}

/**
 * Counts and summary metrics for HUD and plate drop-downs.
 */
export function marchesCounts({ watch = [], answer = [], relief = [], treaty = [] } = {}) {
  const watchCount = watch.filter((r) => r.kind === 'mch_watch' && r.rawParcels > 0).length;
  const edgePressure = watch.length ? (watch[0].edgePressure | 0) : 0;
  const reliefsInFlight = relief.filter((r) => r.kind === 'mch_relief' && r.rawLeft > 0).length;
  const treatiesActive = treaty.filter((r) => r.kind === 'mch_treaty' && r.bond).length;
  return { watchCount, edgePressure, reliefsInFlight, treatiesActive };
}

export function selfCheck() {
  const problems = [];
  if (TABS.length !== 4) problems.push(`expected 4 tabs, got ${TABS.length}`);
  const keys = TABS.map((t) => t.key);
  if (keys.join('') !== '1234') problems.push(`tabs must have keys 1234, got ${keys.join('')}`);
  for (const [tab, cols] of Object.entries(COLS)) {
    const w = cols.reduce((sum, c) => sum + c.w, 0);
    if (Math.abs(w - 1.0) > 0.02) problems.push(`columns for ${tab} sum to ${w.toFixed(2)}, expected ~1.0`);
  }
  const wMock = watchRows([{ id: 'verdure', name: 'Verdure' }], { holdings: [{ planeId: 'verdure', parcels: 9, garrisonStrength: 25 }] }, 3);
  if (!wMock.length || wMock[0].plane !== 'Verdure' || !wMock[0].whole) problems.push('watchRows failed mock assertion');
  const aMock = answerRows({ holdings: [{ planeId: 'verdure', parcels: 9, garrisonStrength: 25 }] }, 3, true, [{ id: 'lord1' }]);
  if (aMock.length !== 4 || aMock[0].rawWeight !== 1 || aMock[1].rawWeight !== 4) problems.push('answerRows failed mock assertion');
  const rMock = reliefRows({ size: 4, left: 3, from: 'hold1' }, { warned: true, size: 3, eta: 5, left: 5 }, { men: 6 });
  if (rMock.length !== 3) problems.push(`reliefRows expected 3 rows, got ${rMock.length}`);
  const you = { id: 'you', relations: [{ kind: RELATION.FEUD, with: 'houseA', withName: 'House A' }] };
  const tMock = treatyRows({
    playerLord: { isPlayer: true, faction: you },
    lords: [
      { id: 'you', isPlayer: true, faction: you },
      { id: 'houseA', name: 'House A', holdings: new Set(['r1']), faction: { id: 'houseA', relations: [{ kind: RELATION.FEUD, with: 'you', withName: 'you' }] } },
    ],
  });
  if (!tMock.length || tMock[0].atWar !== true || tMock[0].terms !== 'At Feud' || !tMock[0].bond) problems.push('treatyRows failed feud assertion');
  const bare = treatyRows({ lords: [{ id: 'houseA', name: 'House A', holdings: new Set(['r1']) }], wars: ['houseA'] });
  if (!bare.length || bare[0].terms !== 'No Bond Filed' || bare[0].atWar) problems.push('treatyRows still believes a wars array the board does not keep');
  const boardRow = reliefRows(null, null, null, [{ from: 'House A', against: 'House B', size: 3, left: 2, board: true }]);
  if (!boardRow.some((r) => r.column === 'Rival Column' && r.riders === '3')) problems.push('a board relief is not on the plate');
  const h = hoverFor(wMock[0]);
  if (!Array.isArray(h) || h.length < 2) problems.push('hoverFor failed on watch row');
  return problems;
}
