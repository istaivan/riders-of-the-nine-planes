// ============================================================================
// THE DOMINION PLATE (v8.60). The Civ-1 city list, served by the LEDGERS
// registry like the Exchequer, the Arsenal and the Demesne before it.
//
// WHY. A rider seated on a town or a parcel rose from cavalier to lord and the
// bar across the top said nothing: ten words and the stores. DOMINION itself
// listed holdings only, so a lord whose first ground was a CLIENT TOWN opened
// it and read "Nothing is entered against your name." This module gives the
// plate four tabs - the parcels you hold, the towns sworn to you, what every
// place yields a season, and who watches each - and gives the bar its one
// line: places, the host, and the rank. Souls stay on the plate.
// v10.85 — the bar names the host and the rank.
//
// Every number here is read from the game's own ledgers (dominion.js,
// holding.js, demesne.js, ascent.js). Nothing is invented from an index.
// `dominion.populationOf` stays the one population authority.
// ============================================================================

import { STORES, STORE, populationOf } from './dominion.js';
import { parcelsOfHolding, capacityOfHolding } from './ascent.js';
import { tierOf } from './demesne.js';
import { townYield } from './country.js';                       // v8.74 — the city list prices each town
import { FOCUS_WORD, worksLine } from './townworks.js';
import { specialistsOf } from './cityhall.js';
import { menK } from './unittypes.js';   // V1165_LEVY_BLING

export const TABS = [
  { id: 'parcels', label: 'PARCELS', key: '1', note: 'Every parcel you hold: its plane, how much of the plane is yours, its souls and tier, and what it makes.' },
  { id: 'towns',   label: 'TOWNS',   key: '2', note: 'Every client town sworn to your banner, and the plane it stands on.' },
  { id: 'yield',   label: 'YIELD',   key: '3', note: 'What every parcel puts into the stores a season, and the coin it mints.' },
  { id: 'watch',   label: 'WATCH',   key: '4', note: 'Who holds each parcel when you are not there, how many men, and the tier that caps them.' },
];

export const COLS = {
  parcels: [
    { id: 'name',     label: 'PARCEL',      w: 0.30, align: 'left' },
    { id: 'planeName',label: 'PLANE',       w: 0.17, align: 'left',  tint: '#9fb0c0' },
    { id: 'shareWord',label: 'SHARE', // V1131_GEOMETRY
             w: 0.08, align: 'right', tint: '#8fd6c8' },
    { id: 'souls',    label: 'SOULS',       w: 0.09, align: 'right', tint: '#e8c268' },
    { id: 'tierWord', label: 'TIER',        w: 0.12, align: 'left',  tint: '#ffd76a' },
    { id: 'coin',     label: 'COIN/SEASON', w: 0.12, align: 'right', tint: '#e8c268', coin: true },
    { id: 'held',     label: 'HELD BY',     w: 0.12, align: 'left',  tint: '#8fd694' },
  ],
  towns: [
    { id: 'name',      label: 'TOWN',     w: 0.22, align: 'left' },
    { id: 'planeName', label: 'PLANE',    w: 0.13, align: 'left',  tint: '#9fb0c0' },
    { id: 'souls',     label: 'SOULS',    w: 0.07, align: 'right', tint: '#e8c268' },
    { id: 'focusWord', label: 'FOCUS',    w: 0.11, align: 'left',  tint: '#8fd6c8' },
    { id: 'sends',     label: 'SENDS',    w: 0.08, align: 'right', tint: '#e8c268', coin: true },
    { id: 'craftWord', label: 'CRAFT',    w: 0.18, align: 'left',  tint: '#c9a86a' },
    { id: 'hallWord',  label: 'HALL',     w: 0.21, align: 'left',  tint: '#9fb0c0' },
  ],
  yield: [
    { id: 'name',      label: 'PARCEL',  w: 0.30, align: 'left' },
    { id: 'grain',     label: 'GRAIN',   w: 0.10, align: 'right', tint: '#d9a05b' },
    { id: 'iron',      label: 'IRON',    w: 0.10, align: 'right', tint: '#9fb0c0' },
    { id: 'salt',      label: 'SALT',    w: 0.10, align: 'right', tint: '#e8e8e8' },
    { id: 'horses',    label: 'MOUNTS',  w: 0.10, align: 'right', tint: '#c98f6a' },
    { id: 'parchment', label: 'PARCH.',  w: 0.10, align: 'right', tint: '#c9d4de' },
    { id: 'coin',      label: 'COIN',    w: 0.10, align: 'right', tint: '#e8c268', coin: true },
    { id: 'goods',     label: 'GOODS',   w: 0.10, align: 'right', tint: '#8fd6c8' },
  ],
  watch: [
    { id: 'name',      label: 'PARCEL',   w: 0.30, align: 'left' },
    { id: 'held',      label: 'HELD BY',  w: 0.22, align: 'left',  tint: '#8fd694' },
    { id: 'men',       label: 'MEN',      w: 0.10, align: 'right', tint: '#8fd694' },
    { id: 'cap',       label: 'CAP',      w: 0.10, align: 'right', tint: '#7f8a96' },
    { id: 'strongbox', label: 'STRONGBOX',w: 0.14, align: 'right', tint: '#e8c268', coin: true },
    { id: 'standing',  label: 'STANDING', w: 0.14, align: 'left',  tint: '#9fb0c0' },
  ],
};

function nameOf(h) {
  if (!h) return 'a parcel';
  return h.planeName ? `${h.designation || 'a parcel'} of ${h.planeName}` : (h.designation || 'a parcel');
}

/**
 * PARCELS. `ledgerRows` is dominion().ledger.rows, one per holding and in the
 * same order (dominion.js builds it that way), so the produce it already
 * computed rides along without a second pass.
 */
export function parcelRows(ascent, ledgerRows) {
  const holdings = (ascent && ascent.holdings) || [];
  const lr = Array.isArray(ledgerRows) ? ledgerRows : [];
  return holdings.map((h, i) => {
    if (!h) return null;
    const r = lr[i] || {};
    const pop = populationOf(h);
    const tier = tierOf(pop);
    const parcels = parcelsOfHolding(h);
    const held = r.garrison || (h.garrison && h.garrison.name) || (r.cutOff ? 'cut off' : 'you, when there');
    return {
      kind: 'holding', id: `holding:${h.planeId}:${h.designation}`, idx: i,
      name: nameOf(h), planeName: h.planeName || h.planeId || '-', planeId: h.planeId || null,
      ofNine: parcels, parcels, of: capacityOfHolding(h), shareWord: `${parcels}/${capacityOfHolding(h)}`, whole: parcels >= capacityOfHolding(h),
      souls: pop, tierWord: tier.name, tier: tier.id,
      coin: r.coin | 0, output: r.output || {}, goods: r.goods | 0,
      held, men: h.garrisonStrength | 0, strongbox: h.coin | 0,
      ground: r.ground || null, specialty: r.specialty || null, tenure: h.tenure || null,
      cutOff: !!r.cutOff, you: !!h.seat, seat: !!h.seat,
    };
  }).filter(Boolean);
}

/** TOWNS. The client towns, as ascent.clients keeps them. */
export function townRows(ascent, planeNameOf) {
  const clients = (ascent && ascent.clients) || [];
  const pn = (id) => (planeNameOf && planeNameOf(id)) || id || 'a plane';
  return clients.map((c, i) => {
    if (!c) return null;
    // v8.74 — THE CITY LIST: its focus, what it sends, its workshop, its hall
    const y = townYield(c);
    const sp = specialistsOf(c);
    const hall = [];
    if (sp.artisan) hall.push(`${sp.artisan} art`);
    if (sp.administrator) hall.push(`${sp.administrator} adm`);
    if (c.governor) hall.push(`gov ${c.governor.name}${y.hall && y.hall.governor && !y.hall.governor.established ? '…' : ''}`);
    if ((c.greats || []).length) hall.push(`${c.greats.length} great`);
    return {
      kind: 'clienttown', id: `clienttown:${c.name}:${c.x},${c.y}`, idx: i,
      name: c.name || 'a client town', planeName: pn(c.planeId), planeId: c.planeId || null,
      souls: c.population | 0,
      tenure: c.tenantName ? `in tenancy of ${c.tenantName}` : 'sworn to you',
      tenant: c.tenantName || null,
      focus: c.focus || 'balanced', focusWord: FOCUS_WORD[c.focus] || 'balanced',
      sends: y.coin | 0, craftWord: y.artisan ? `${y.artisan.craft} ¤${y.artisan.sent}` : (c.artificer === null ? 'none' : '—'),
      hallWord: hall.join(' · ') || '—', worksWord: worksLine(y.works), artisanLine: y.artisan ? y.artisan.line : null,
      share: y.hall ? y.hall.share : 0.5, gpp: c.gpp || null,
    };
  }).filter(Boolean);
}

/** YIELD. One row per parcel: the stores it makes a season, its coin and goods. */
export function yieldRows(ascent, ledgerRows) {
  return parcelRows(ascent, ledgerRows).map((p) => {
    const o = p.output || {};
    const row = { kind: 'yield', id: `yield:${p.id}`, idx: p.idx, name: p.name, planeName: p.planeName, planeId: p.planeId,
      coin: p.coin | 0, goods: p.goods | 0, cutOff: p.cutOff, you: p.you, ground: p.ground, specialty: p.specialty };
    for (const k of STORES) row[k] = o[k] | 0;
    return row;
  });
}

/** WATCH. One row per parcel: who holds it, how many men, the tier's cap. */
export function watchRows(ascent, ledgerRows, capOf) {
  return parcelRows(ascent, ledgerRows).map((p) => {
    const cap = capOf ? capOf(p.tier) | 0 : 0;
    const men = p.men | 0;
    const standing = p.cutOff ? 'cut off' : men >= 20 ? 'keeps the peace' : men > 0 ? 'thin' : 'unwatched';
    return { kind: 'watch', id: `watch:${p.id}`, idx: p.idx, name: p.name, planeName: p.planeName, planeId: p.planeId,
      held: p.held, men, cap, strongbox: p.strongbox | 0, standing, cutOff: p.cutOff, you: p.you, tier: p.tier, tierWord: p.tierWord };
  });
}

/** The hover card for any row of the plate. Arrays of lines, like every plate. */
export function hoverFor(r) {
  if (!r) return null;
  const L = [];
  if (r.kind === 'holding') {
    L.push(r.name);
    L.push(`${r.souls} souls, ${r.tierWord} - ${r.ofNine} of the plane's nine parcels${r.whole ? ' (whole)' : ''}`);
    if (r.tenure) L.push(`held ${r.tenure}`);
    L.push(`held by ${r.held}${r.men ? `, ${r.men} men` : ''}${r.cutOff ? ' - cut off from you' : ''}`);
    if (r.ground) L.push(r.ground);
    if (r.specialty) L.push(`keeps ${r.specialty}`);
    L.push(`${r.coin} coin a season; ${r.strongbox} waiting in the strongbox`);
    L.push('\u00b7 Enter opens the DEMESNE at its towns');
  } else if (r.kind === 'clienttown') {
    L.push(r.name);
    L.push(`a client town on ${r.planeName}${r.souls ? `, ${r.souls} souls` : ''}`);
    L.push(r.tenure);
    L.push(`${r.focusWord}; sends ¤${r.sends} a season (${Math.round((r.share || 0.5) * 100)}% of what it makes)`);
    if (r.worksWord) L.push(r.worksWord);
    if (r.artisanLine) L.push(r.artisanLine);
    if (r.hallWord && r.hallWord !== '—') L.push(`the hall: ${r.hallWord}`);
    L.push('\u00b7 Enter opens the CITY: its focus, specialists, governor and great persons');
  } else if (r.kind === 'yield') {
    L.push(r.name);
    const parts = [];
    for (const k of STORES) if (r[k]) parts.push(`${STORE[k].glyph}${r[k]} ${STORE[k].name.toLowerCase()}`);
    L.push(parts.length ? parts.join(', ') : (r.cutOff ? 'cut off - nothing arrives' : 'nothing into the stores this season'));
    L.push(`${r.coin} coin minted, ${r.goods} goods in stock`);
    if (r.ground) L.push(r.ground);
    L.push('\u00b7 Enter opens the STORES');
  } else if (r.kind === 'watch') {
    L.push(r.name);
    L.push(`held by ${r.held} - ${r.men} men of a ${r.tierWord}'s cap of ${r.cap}`);
    L.push(r.standing === 'keeps the peace' ? 'twenty men or more keep unrest down and feed the hearth'
      : r.standing === 'unwatched' ? 'no watch: the ground pays only while you stand on it' : r.standing);
    L.push(`${r.strongbox} coin in the strongbox`);
    L.push('\u00b7 Enter opens the MUSTER');
  }
  return L;
}

/**
 * THE STATEMENT - and the bar's one line. Counts the ground: parcels, planes
 * touched, planes whole, client towns, souls (populationOf, the one authority).
 */
export function statement(ascent) {
  const holdings = ((ascent && ascent.holdings) || []).filter(Boolean);
  const clients = ((ascent && ascent.clients) || []).filter(Boolean);
  const planes = new Set(holdings.map((h) => h.planeId).filter(Boolean));
  for (const c of clients) if (c.planeId) planes.add(c.planeId);
  let whole = 0, parcels = 0, souls = 0;
  for (const h of holdings) {
    const n = parcelsOfHolding(h);
    parcels += n;
    if (n >= capacityOfHolding(h)) whole++;
    souls += populationOf(h) | 0;
  }
  for (const c of clients) souls += c.population | 0;
  return { holdings: holdings.length, parcels, planes: planes.size, whole, clients: clients.length, souls };
}

/**
 * THE BAR'S RIBBON. Places first, then the host, then the rank, then the
 * planes. Souls stay off this line once the host is passed in. Each piece
 * drops from the right when the bar runs out of room.
 */
export function ribbonParts(S, extra) {
  if (!S) return [];
  const out = [];
  const places = S.holdings + S.clients;
  if (!places) return out;
  const x = extra || {};
  const army = x.commanders != null || x.soldiers != null;
  if (!army && S.souls) out.push({ id: 'souls', text: `${S.souls} soul${S.souls === 1 ? '' : 's'}`, short: `${S.souls} soul${S.souls === 1 ? '' : 's'}`, tint: '#e8c268' });
  const pieces = [], brief = [];
  // V1132_RIBBON_PARCELS — the parcels held, not the number of planes held on
  const held = S.parcels || S.holdings;
  if (held) { pieces.push(`${held} parcel${held === 1 ? '' : 's'}`); brief.push(`${held}p`); }
  if (S.clients) { pieces.push(`${S.clients} town${S.clients === 1 ? '' : 's'}`); brief.push(`${S.clients}t`); }
  out.push({ id: 'places', text: pieces.join(', '), short: brief.join(' '), tint: '#d7dee6' });
  // v10.85 — the host sits beside the places, the rank to its right; the planes after.
  const planesChip = (S.parcels && S.planes) ? { id: 'planes', text: S.whole ? `${S.planes} plane${S.planes === 1 ? '' : 's'}, ${S.whole} whole` : `across ${S.planes} plane${S.planes === 1 ? '' : 's'}`, short: S.whole ? `${S.whole}/${S.planes} whole` : `${S.planes} pl`, tint: S.whole ? '#7fe08a' : '#8fd6c8' } : null;
  if (planesChip && !army) out.push(planesChip);
  if (army) {
    const cdr = x.commanders | 0;
    const sol = x.soldiers | 0;
    out.push({ id: 'commanders', text: `${cdr} commander${cdr === 1 ? '' : 's'}`, short: `${cdr} cdr`, tint: '#e8c268' });
    out.push({ id: 'soldiers', text: `${sol} soldier${sol === 1 ? '' : 's'}`, short: `${sol} sol`, tint: '#d7dee6' });
    if ((x.levies | 0) > 0) out.push({ id: 'levies', text: `${menK(x.levies)} levies`, short: `${menK(x.levies)} lv`, tint: '#c9a86a' });
    if (x.feudal) out.push({ id: 'feudal', text: String(x.feudal), short: String(x.feudal), tint: '#ffd76a' });
    if (planesChip) out.push(planesChip);
  }
  if (x.power != null) out.push({ id: 'power', text: `power ${x.power | 0}${x.rank ? ` #${x.rank}` : ''}`, short: `pw ${x.power | 0}${x.rank ? ` #${x.rank}` : ''}`, tint: '#ffd76a' });
  // V1138_HERE — the plane you stand on, in its own terms; last, so it drops first.
  const h = x.here;
  if (h && (h.cap | 0) > 0 && ((h.parcels | 0) > 0 || (h.towns | 0) > 0)) {
    // V1148_PLANE_CHIP — the share held: parcels and the towns' regions (game.hereOnTheBar `held`)
    const held = h.held != null ? (h.held | 0) : (h.parcels | 0);
    const pct = Math.round(100 * held / (h.cap | 0));
    out.push({ id: 'here', text: `${h.name} ${held}/${h.cap | 0} · ${h.towns | 0} town${(h.towns | 0) === 1 ? '' : 's'} · ${pct}%`,
      short: `${h.name} ${pct}%`, tint: '#9fd6ff' });
  }
  return out;
}

/** The card under a host chip. The same counts the chip printed. */
export function ribbonCard(id, facts) {
  const f = facts || {};
  const cdr = f.commanders | 0;
  const sol = f.soldiers | 0;
  if (id === 'commanders') {
    return [
      `${cdr} commander${cdr === 1 ? '' : 's'}`,
      `${sol} soldier${sol === 1 ? '' : 's'} in the host beside them`,
      'An officer is promoted, or bears a captain mark. The rest of the host are soldiers.',
    ];
  }
  if (id === 'soldiers') {
    return [
      `${sol} soldier${sol === 1 ? '' : 's'}`,
      `${cdr} commander${cdr === 1 ? '' : 's'} over them`,
    ];
  }
  if (id === 'levies') {
    const n = f.levies | 0;
    return [
      menK(n) + ' peasant levies off the ground nearby',
      'Called up for a field. The soldiers beside them are the trained host.',
      'Barren ground turns fewer out. A great day turns many out on both sides.',
    ];
  }
  if (id === 'feudal') {
    const lines = [f.feudal || 'Riding'];
    if (f.vitals) lines.push(f.vitals);
    if (Array.isArray(f.worn) && f.worn.length) lines.push.apply(lines, f.worn);
    else lines.push('Nothing worn is adding to the rider.');
    return lines;
  }
  if (id === 'souls') {   // V1200_ONE_SUM — the ribbon census, not the Company page
    const n = f.groundSouls | 0;
    return [
      `${n} soul${n === 1 ? '' : 's'} on your ground`,
      'Holdings and client towns. The Dominion page prints this census.',
      'The Company page adds the column and sworn houses on top of it.',
    ];
  }
  if (id === 'power') {
    return [
      `Board power ${f.power | 0}${f.rank ? `, rank #${f.rank}` : ''}`,
      'The figure the Fealty column and the Exchequer print for your house.',
      'The Company page prints bite: the host in a fight, on its own scale.',
    ];
  }
  return null;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const bad = [];
  const ascent = {
    holdings: [
      { planeId: 'verdure', planeName: 'Verdure', designation: 'A', folds: 8, pop: 31, garrisonStrength: 40, coin: 12, seat: true, tenure: 'by service of the road' },
      { planeId: 'ember', planeName: 'Ember', designation: 'B', folds: 0, pop: 5, garrisonStrength: 0, coin: 0 },
    ],
    clients: [{ name: 'Bloomfield', x: 1, y: 2, planeId: 'ember', population: 18, tenantName: 'Lord Vane' }],
  };
  const lr = [{ coin: 7, output: { grain: 3, iron: 1 }, goods: 2, garrison: 'Castellan Odo', ground: 'sward' }, { coin: 1, output: {}, goods: 0, cutOff: true }];
  const P = parcelRows(ascent, lr);
  if (P.length !== 2) bad.push('parcelRows: one row per holding');
  if (P[0].ofNine !== 9 || !P[0].whole) bad.push('parcelRows: eight folds is a whole plane');
  if (P[0].souls !== 31 || P[0].tier !== 'city') bad.push(`parcelRows: populationOf -> tier (${P[0].souls} ${P[0].tier})`);
  if (P[0].held !== 'Castellan Odo' || P[1].held !== 'cut off') bad.push('parcelRows: held-by reads the ledger');
  if (P[0].coin !== 7) bad.push('parcelRows: coin rides from the ledger');
  const T = townRows(ascent, (id) => (id === 'ember' ? 'Ember' : null));
  if (T.length !== 1 || T[0].planeName !== 'Ember' || !/Vane/.test(T[0].tenure)) bad.push('townRows: the client, its plane, its tenant');
  const Y = yieldRows(ascent, lr);
  if (Y[0].grain !== 3 || Y[0].iron !== 1 || Y[0].salt !== 0) bad.push('yieldRows: every store a column');
  const W = watchRows(ascent, lr, (tier) => (tier === 'city' ? 220 : 40));
  if (W[0].cap !== 220 || W[0].standing !== 'keeps the peace' || W[1].standing !== 'cut off') bad.push('watchRows: cap and standing');
  for (const r of [P[0], T[0], Y[0], W[0]]) { const h = hoverFor(r); if (!Array.isArray(h) || h.length < 3) bad.push(`hoverFor(${r.kind}) is lines`); }
  const kinds = new Set([...P, ...T, ...Y, ...W].map((r) => r.kind));
  for (const k of ['holding', 'clienttown', 'yield', 'watch']) if (!kinds.has(k)) bad.push(`kind ${k} missing`);
  for (const k of ['parcel', 'town', 'plane', 'lord', 'settlement', 'client', 'census', 'frontier', 'house', 'utility', 'artificer']) if (kinds.has(k)) bad.push(`kind ${k} collides with another plate`);
  const S = statement(ascent);
  if (S.holdings !== 2 || S.clients !== 1 || S.planes !== 2 || S.whole !== 1 || S.parcels !== 10 || S.souls !== 54) bad.push(`statement: ${JSON.stringify(S)}`);
  const R = ribbonParts(S, { power: 66, rank: 2 });
  if (R.length !== 4 || !/54 souls/.test(R[0].text) || !/10 parcels, 1 town/.test(R[1].text) || !/1 whole/.test(R[2].text) || !/66 #2/.test(R[3].text)) bad.push(`ribbonParts: ${R.map((r) => r.text).join(' | ')}`);
  if (R.some((r) => !r.short) || R[1].short !== '10p 1t' || R[2].short !== '1/2 whole') bad.push(`ribbonParts.short: ${R.map((r) => r.short).join(' | ')}`);
  const R2 = ribbonParts(S, { power: 66, rank: 2, commanders: 2, soldiers: 11, feudal: 'Earl' });
  const r2 = R2.map((r) => r.text).join(' | ');
  if (R2.length !== 6 || /soul/.test(r2) || R2[0].text !== '10 parcels, 1 town' || R2[1].text !== '2 commanders' || R2[2].text !== '11 soldiers' || R2[3].text !== 'Earl' || !/1 whole/.test(R2[4].text) || !/66 #2/.test(R2[5].text)) bad.push('ribbonParts host: ' + r2);
  if (R2[1].short !== '2 cdr' || R2[2].short !== '11 sol' || R2[3].short !== 'Earl') bad.push('ribbonParts host short');
  const R3 = ribbonParts(S, { power: 66, rank: 2, commanders: 2, soldiers: 11, feudal: 'Earl', levies: 2200 });
  if (R3.length !== 7 || R3[3].text !== '2.2k levies' || R3[3].short !== '2.2k lv') bad.push('ribbonParts levies: ' + R3.map((r) => r.text).join(' | '));
  const levyCard = ribbonCard('levies', { levies: 2200 });
  if (!levyCard || levyCard[0] !== '2.2k peasant levies off the ground nearby') bad.push('ribbonCard levies');
  const lone = ribbonCard('commanders', { commanders: 1, soldiers: 0 });
  if (!lone || lone[0] !== '1 commander' || !/0 soldiers/.test(lone[1])) bad.push('ribbonCard: one commander');
  const earl = ribbonCard('feudal', { feudal: 'Earl', vitals: 'heart 9/9', worn: ['+2 blows'] });
  if (!earl || earl[0] !== 'Earl' || earl[1] !== 'heart 9/9' || earl[2] !== '+2 blows') bad.push('ribbonCard: the rank');
  const soulCard = ribbonCard('souls', { groundSouls: 54 });
  if (!soulCard || soulCard[0] !== '54 souls on your ground') bad.push('ribbonCard souls');
  const powCard = ribbonCard('power', { power: 66, rank: 2 });
  if (!powCard || !/Board power 66, rank #2/.test(powCard[0])) bad.push('ribbonCard power');
  if (ribbonParts(statement({ holdings: [], clients: [] })).length !== 0) bad.push('ribbonParts: empty for a landless rider');
  const R1 = ribbonParts(statement({ holdings: [], clients: [{ name: 'Bloomfield', planeId: 'ember' }] }));
  if (R1.length !== 1 || R1[0].text !== '1 town') bad.push(`ribbonParts: a town alone says the town (${R1.map((r) => r.text).join(' | ')})`);
  for (const t of TABS) if (!COLS[t.id] || Math.abs(COLS[t.id].reduce((a, c) => a + c.w, 0) - 1) > 0.02) bad.push(`COLS.${t.id} do not sum to 1`);
  return bad;
}
