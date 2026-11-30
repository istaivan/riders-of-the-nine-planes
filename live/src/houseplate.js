// ============================================================================
// THE HOUSE PLATE (v8.61). The Dynastic Housebook & Fealty Ledger.
// Modernized into the Civ-1 LEDGERS architecture (household offices,
// fealty bonds, sworn lords, and chronicle deeds).
//
// Tabs: FEALTY · VASSALS · COUNCIL · DEEDS
// Reads from live ascent, greatGame, party, chronicle, and achievements.
// ============================================================================

import { livingLords, playerPowerParts } from './housebook.js';
import { callHim } from './elevation.js';
import { callHer } from './naming.js';
import { musterRoll } from './trickle.js';          // v8.70 — the captains are the real roll
import { readyToRide } from './elevation.js';
import { townYield } from './country.js';           // v8.70 — one price for a town's season

export const TABS = [
  { id: 'fealty',  label: 'FEALTY',  key: '1', note: 'Your dynastic house, its arms, standing, and diplomatic pacts with rival great houses.' },
  { id: 'vassals', label: 'VASSALS', key: '2', note: 'Client towns, sworn lords, and subordinate tenures held from your seat.' },
  { id: 'council', label: 'CAPTAINS', key: '3', note: 'The captains of your household: who commands, how many follow them, and whether they are ready to ride as cavaliers of their own.' },
  { id: 'deeds',   label: 'DEEDS',   key: '4', note: 'Deeds entered upon the roll, stanchions loosened, and artifacts recovered.' },
];

export const COLS = {
  fealty: [
    { id: 'name',     label: 'HOUSE',     w: 0.28, align: 'left' },
    { id: 'arms',     label: 'ARMS',      w: 0.14, align: 'left',  tint: '#e8c268' },
    { id: 'standing', label: 'STANDING',  w: 0.16, align: 'left',  tint: '#9fb0c0' },
    { id: 'power',    label: 'POWER',     w: 0.14, align: 'right', tint: '#ffd76a' },
    { id: 'favour',   label: 'FAVOUR',    w: 0.14, align: 'right', tint: '#7fe08a' },
    { id: 'status',   label: 'RELATION',  w: 0.14, align: 'left',  tint: '#8fd6c8' },
  ],
  vassals: [
    { id: 'name',     label: 'VASSAL / CLIENT', w: 0.32, align: 'left' },
    { id: 'kindWord', label: 'NATURE',          w: 0.18, align: 'left',  tint: '#8fd6c8' },
    { id: 'where',    label: 'LOCATION',        w: 0.24, align: 'left',  tint: '#9fb0c0' },
    { id: 'tribute',  label: 'TRIBUTE',         w: 0.26, align: 'right', tint: '#e8c268' },
  ],
  council: [
    { id: 'office',  label: 'CAPTAIN',  w: 0.26, align: 'left',  tint: '#e8c268' },
    { id: 'officer', label: 'SQUAD',    w: 0.14, align: 'right' },
    { id: 'mount',   label: 'MOUNT',    w: 0.20, align: 'left',  tint: '#8fd6c8' },
    { id: 'temper',  label: 'TEMPER',   w: 0.14, align: 'left',  tint: '#9fb0c0' },
    { id: 'perk',    label: 'TOWARD A SADDLE', w: 0.26, align: 'left',  tint: '#7fe08a' },
  ],
  deeds: [
    { id: 'deed',     label: 'DEED',     w: 0.34, align: 'left' },
    { id: 'category', label: 'CATEGORY', w: 0.18, align: 'left',  tint: '#8fd6c8' },
    { id: 'season',   label: 'SEASON',   w: 0.14, align: 'right', tint: '#9fb0c0' },
    { id: 'reward',   label: 'REPUTE',   w: 0.34, align: 'left',  tint: '#ffd76a' },
  ],
};

/** FEALTY. Your house and all houses with whom relations exist. */
export function fealtyRows(ascent = {}, greatGame = null) {
  const rows = [];
  // Player row
  const parts = playerPowerParts({ greatGame, ascent });   // V1177_ONE_WEIGHING — board scope in the column
  const myPower = parts.board;
  const myHouse = ascent.houseName || (greatGame && greatGame.playerLord && greatGame.playerLord.name) || 'Your House';
  rows.push({
    kind: 'house_lord',
    id: 'player',
    name: `${myHouse} (You)`,
    arms: ascent.arms ? 'Quartered' : 'Hedge banner',
    standing: `Rung ${ascent.standing | 0}`,
    power: myPower,
    boardPower: parts.board,
    aggregate: parts.total,
    favour: '—',
    status: 'High Seat',
    lordId: (greatGame && greatGame.playerLord && greatGame.playerLord.id) || null,   // V1180_BAR_ACTS
    isPlayer: true,
  });
  // Sworn or allied lords
  const lords = livingLords({ greatGame, ascent });
  for (const l of lords) {
    if (l.isPlayer) continue;
    const fav = l.favour | 0;
    const sworn = (ascent.swornLords || []).some((s) => s && (s.id === l.id || s.name === l.name));
    const status = sworn ? 'Sworn Lord' : fav >= 6 ? 'Warm Ally' : fav <= -3 ? 'Vowed Foe' : 'Watchful Rival';
    rows.push({
      kind: 'house_lord',
      id: l.id,
      name: l.name || l.house || l.id,
      arms: l.arms ? 'Bearing arms' : 'Uncrested',
      standing: `Lord`,
      power: l.power | 0,
      favour: `${fav >= 0 ? '+' : ''}${fav}`,
      status,
      lordId: l.id,   // V1180_BAR_ACTS — Enter opens this house's book
      isPlayer: false,
    });
  }
  return rows;
}

/** VASSALS. Client towns and sworn lords. */
export function vassalRows(ascent = {}, planeNameOf = (x) => x) {
  const rows = [];
  for (const c of ascent.clients || []) {
    if (!c) continue;
    const pop = Math.max(1, (c.population | 0) || 1);
    const pName = planeNameOf(c.planeId) || c.planeId || 'The Steppe';
    // v8.70 — the dues are country.townYield, the same number the season books
    const y = townYield(Object.assign({}, c, { population: pop }));   // v8.74 — its own row: ground, focus, hall, artificer
    rows.push({
      kind: 'house_vassal',
      id: `client:${c.x},${c.y}`,
      name: c.name || 'Client town',
      kindWord: `Client Town (${pop} souls)`,
      where: pName,
      tribute: `¤${y.coin} · ${y.industry.goods}`,
    });
  }
  for (const s of ascent.swornLords || []) {
    if (!s) continue;
    const n = s.parcels | 0;
    rows.push({
      kind: 'house_vassal',
      id: `lord:${s.id || s.name}`,
      name: s.name || s.id || 'Sworn Lord',
      kindWord: n ? `${n} parcels` : 'Landless Oath',
      where: s.planeName || 'The Great Game',
      tribute: n ? `+${n} house power` : 'Service in war',
    });
  }
  if (!rows.length) {
    rows.push({
      kind: 'house_vassal',
      id: 'none',
      name: 'No Vassals Sworn',
      kindWord: 'Independent',
      where: 'No clientela',
      tribute: 'None remitted',
    });
  }
  return rows;
}

/**
 * CAPTAINS. v8.70 — the household as it actually stands: every officer on the
 * muster roll, the men under them, their horse, their temper, and what they
 * still need before they may ride as a cavalier of their own (readyToRide —
 * the same gate the legacy MUSTER page and the E key read). Agy's v8.61 tab
 * listed five offices with bonuses the game does not have; a row that names
 * a +10% nobody pays is the fabricated-data pattern Aura refused at v8.60.
 */
export function councilRows(party = [], muster = []) {
  const roll = musterRoll(party || [], Array.isArray(muster) ? muster : []);
  if (!roll.length) {
    return [{ kind: 'house_advisor', id: 'none', office: 'No captain yet', officer: 0, mount: '—', temper: '—', perk: 'raise somebody first (H, the Honour)' }];
  }
  return roll.map((r, i) => {
    const o = r.officer || {};
    const gate = readyToRide(o, Array.isArray(muster) ? muster : []);
    return {
      kind: 'house_advisor',
      id: o.id || `cap:${i}`,
      office: callHim(o),
      officer: r.size | 0,
      mount: o.mount ? callHer(o.mount) : 'on foot',
      temper: o.temper || '—',
      perk: gate.ready ? 'ready — E raises him' : ((gate.missing || []).join(', ') || '—'),
      officerRef: o,
    };
  });
}

/** DEEDS. Historical milestones and notable achievements. */
export function deedRows(chronicle = null, achievements = null, season = 1) {
  const rows = [];
  if (chronicle && chronicle.entries) {
    // v8.70 — the chronicle's entries are { kind, text, meta, at }; the row
    // reads those, not fields the chronicle never writes.
    for (const e of chronicle.entries.slice(-24).reverse()) {
      rows.push({
        kind: 'house_deed',
        id: `chron:${e.at | 0}`,
        deed: e.text || 'A deed was entered.',
        category: e.kind || 'chronicle',
        season: e.at | 0,
        reward: (e.meta && e.meta.still) ? 'entered with a picture' : 'entered on the roll',
      });
    }
  }
  if (!rows.length) {
    rows.push({
      kind: 'house_deed',
      id: 'first_ride',
      deed: 'Saddled and rode forth into the Nine Planes',
      category: 'Foundation',
      season: 1,
      reward: 'The ride begins',
    });
  }
  return rows;
}

/** Hover tooltips for House rows. */
export function hoverFor(r) {
  if (!r) return [];
  switch (r.kind) {
    case 'house_lord':
      return [
        r.name,
        `Arms: ${r.arms} · Standing: ${r.standing}`,
        `Faction power: ${r.power}`,
        `Diplomatic stance: ${r.status}`,
      ];
    case 'house_vassal':
      return [
        r.name,
        `Status: ${r.kindWord}`,
        `Seat / Location: ${r.where}`,
        `Seasonal tribute: ${r.tribute}`,
      ];
    case 'house_advisor':
      return [
        r.office,
        `Men under them: ${r.officer}`,
        `Mount: ${r.mount}`,
        `Temper: ${r.temper}`,
        `Toward a saddle: ${r.perk}`,
      ];
    case 'house_deed':
      return [
        r.deed,
        `Category: ${r.category}`,
        `Recorded in season ${r.season}`,
        `The roll: ${r.reward}`,
      ];
    default:
      return [r.name || 'House record'];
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
  const f = fealtyRows({}, null);
  if (!f.length) problems.push('fealtyRows returned empty');
  const hov = hoverFor(f[0]);
  if (!Array.isArray(hov) || !hov.length) problems.push('hoverFor must return non-empty array');
  if (!('lordId' in f[0])) problems.push('a fealty row has no house to open');
  if (problems.length) throw new Error('houseplate selfCheck failed: ' + problems.join('; '));
  return true;
}
