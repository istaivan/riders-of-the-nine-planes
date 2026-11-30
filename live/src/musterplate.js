// ============================================================================
// THE MUSTER PLATE (v8.61). Military Host, Companies & Tactics Ledger.
// Modernized into the Civ-1 LEDGERS architecture (company wings, roster,
// garrisons, and battlefield doctrines).
//
// Tabs: COMPANIES · ROSTER · GARRISONS · TACTICS
// Reads from live party, muster, ascent, and holding/demesne garrisons.
// ============================================================================

import { HOST_LABEL, detectHost } from './ascent.js';
import { musterRoll } from './trickle.js';
import { readyToRide, callHim } from './elevation.js';
import { callHer } from './naming.js';
import { advanceLine } from './advance.js';
import { garrisonCap } from './demesne.js';
import { postedMen } from './squads.js';   // V1200_ONE_SUM
import { men as watchMen, rich as watchRich, strongpoint as watchStrongpoint, CAP as WATCH_CAP, CAP_RICH as WATCH_CAP_RICH } from './townwatch.js';

export const TABS = [
  { id: 'companies', label: 'COMPANIES', key: '1', note: 'The four arms of your host: Horse, Foot, Levies, and Garrisons.' },
  { id: 'roster',    label: 'ROSTER',    key: '2', note: 'Every retainer riding with your banner: their job, horse, purse, and readiness for command.' },
  { id: 'garrisons', label: 'GARRISONS', key: '3', note: 'Garrison postings across all parcels and client towns holding your frontier.' },
  { id: 'tactics',   label: 'WINGS',     key: '4', note: 'The wings your company puts in a pitched battle: what armyOf fields for your house, by the board\'s own count.' },
];

export const COLS = {
  companies: [
    { id: 'wing',      label: 'WING',        w: 0.24, align: 'left' },
    { id: 'strength',  label: 'MEN',         w: 0.14, align: 'right', tint: '#8fd694' },
    { id: 'officer',   label: 'COMMANDER',   w: 0.24, align: 'left' },
    { id: 'mount',     label: 'MOUNT',       w: 0.18, align: 'left',  tint: '#8fd6c8' },
    { id: 'readiness', label: 'READINESS',   w: 0.20, align: 'left',  tint: '#ffd76a' },
  ],
  roster: [
    { id: 'name',    label: 'RETAINER',      w: 0.28, align: 'left' },
    { id: 'role',    label: 'ROLE / JOB',    w: 0.20, align: 'left',  tint: '#8fd6c8' },
    { id: 'mount',   label: 'MOUNT',         w: 0.18, align: 'left',  tint: '#e8c268' },
    { id: 'purse',   label: 'PURSE',         w: 0.14, align: 'right', tint: '#ffd76a' },
    { id: 'advance', label: 'SADDLE GATE',   w: 0.20, align: 'left',  tint: '#7fe08a' },
  ],
  garrisons: [
    { id: 'place',     label: 'HOLDING / TOWN', w: 0.30, align: 'left' },
    { id: 'planeName', label: 'PLANE',          w: 0.20, align: 'left',  tint: '#9fb0c0' },
    { id: 'men',       label: 'GARRISON',       w: 0.16, align: 'right', tint: '#8fd694' },
    { id: 'cap',       label: 'CAP',            w: 0.14, align: 'right', tint: '#7f8a96' },
    { id: 'order',     label: 'STATUS',         w: 0.20, align: 'left',  tint: '#8fd6c8' },
  ],
  tactics: [
    { id: 'drill',  label: 'WING',              w: 0.26, align: 'left' },
    { id: 'tier',   label: 'STRENGTH',          w: 0.14, align: 'right', tint: '#e8c268' },
    { id: 'req',    label: 'FORMATION',         w: 0.24, align: 'left',  tint: '#9fb0c0' },
    { id: 'effect', label: 'DRAWN FROM',        w: 0.36, align: 'left',  tint: '#7fe08a' },
  ],
};

/** COMPANIES. The host wings. */
export function companyRows(party = [], muster = []) {
  const roll = Array.isArray(muster) ? musterRoll(party, muster) : [];
  const band = detectHost(party, Array.isArray(muster) ? muster : []);
  const rows = [];
  const mountedFollowers = party.filter((p) => p && p.alive && p.mount);
  const footFollowers = party.filter((p) => p && p.alive && !p.mount);
  rows.push({
    kind: 'muster_company',
    id: 'horse',
    wing: 'Horse (Vanguard)',
    strength: mountedFollowers.length,
    officer: mountedFollowers[0] ? callHim(mountedFollowers[0]) : 'You, leading',
    leadId: mountedFollowers[0] ? mountedFollowers[0].id : null,   // V1180_BAR_ACTS
    mount: mountedFollowers[0] && mountedFollowers[0].mount ? callHer(mountedFollowers[0].mount) : 'Destrier',
    readiness: mountedFollowers.length ? `${mountedFollowers.length} horsed` : 'you alone are horsed',
  });
  rows.push({
    kind: 'muster_company',
    id: 'foot',
    wing: 'Foot (Shieldwall)',
    strength: footFollowers.length,
    officer: footFollowers[0] ? callHim(footFollowers[0]) : 'Footman',
    leadId: footFollowers[0] ? footFollowers[0].id : null,
    mount: 'On foot',
    readiness: footFollowers.length >= 2 ? 'Formed column' : 'Scattered files',
  });
  rows.push({
    kind: 'muster_company',
    id: 'host',
    wing: HOST_LABEL[band] || 'The Host',
    strength: party.filter((p) => p && p.alive).length,
    officer: roll[0] && roll[0].officer ? callHim(roll[0].officer) : 'you',
    leadId: roll[0] && roll[0].officer ? roll[0].officer.id : null,
    mount: `${roll.length} captain${roll.length === 1 ? '' : 's'}`,
    readiness: `${(Array.isArray(muster) ? muster : []).filter((m) => m && m.alive !== false).length} on the muster`,   // v8.70 — counted, not titled
  });
  return rows;
}

/** ROSTER. Companions and retainers in the column. */
export function rosterRows(party = [], muster = []) {
  const mList = Array.isArray(muster) ? muster : [];
  const rows = [];
  party.forEach((p, idx) => {
    if (!p) return;
    const gate = readyToRide(p, mList);
    const adv = advanceLine(p);
    rows.push({
      kind: 'muster_roster',
      id: p.id || `ret:${idx}`,
      idx,
      name: callHim(p),
      role: p.job || p.role || 'Cavalier',
      mount: p.mount ? callHer(p.mount) : 'On foot',
      purse: `¤${(p.purse | 0)}`,
      advance: gate.ready ? 'Ready to command' : (adv || 'Serving banner'),
      officer: p,
      canMount: !p.mount,
      canElevate: gate.ready,
    });
  });
  if (!rows.length) {
    rows.push({
      kind: 'muster_roster',
      id: 'none',
      idx: 0,
      name: 'Riding alone',
      role: 'Cavalier',
      mount: 'Your mount',
      purse: '¤0',
      advance: 'Hire followers in town taverns',
      officer: null,
      canMount: false,
      canElevate: false,
    });
  }
  return rows;
}

/** GARRISONS. Garrisons stationed on holdings and client towns. */
export function garrisonRows(ascent = {}, season = 0) {
  const rows = [];
  for (const h of ascent.holdings || []) {
    if (!h) continue;                       // v8.70 — was `return`: one gap dropped every later row
    const cap = garrisonCap(h);
    const men = postedMen(h);   // V1200_ONE_SUM — the same men the campaign counts, once
    const unrest = (h.unrest | 0);
    let order = unrest > 10 ? `Unrest ${unrest}%` : 'Orderly';
    if ((h.garrisonSize | 0) > 0) order += `, ${h.garrisonSize | 0} detached`;
    rows.push({
      kind: 'muster_garrison',
      id: `holding:${h.planeId}:${h.designation}`,
      place: h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'Holding'),
      planeName: h.planeName || h.planeId || 'Steppe',
      men,
      cap,
      order,
    });
  }
  for (const c of ascent.clients || []) {
    if (!c) continue;
    // V1200_ONE_SUM — the watch the battle already stands. A strongpoint stays 0.
    const site = {
      liege: c.liege || 'you', size: c.size, setting: c.setting, artificer: c.artificer,
      watchSince: c.watchSince, founded: c.founded, _founded: c._founded,
      garrison: !!c.garrison, isCapital: !!c.isCapital, faction: c.faction,
    };
    const standing = watchMen(site, season | 0);
    const strong = watchStrongpoint(site);
    rows.push({
      kind: 'muster_garrison',
      id: `town:${c.x},${c.y}`,
      place: c.name || 'Client Town',
      planeName: c.planeName || c.planeId || 'Steppe',
      men: standing,
      cap: strong ? '—' : (watchRich(site) ? WATCH_CAP_RICH : WATCH_CAP),
      order: strong ? 'a household strongpoint' : (standing ? 'the town watch' : 'no watch yet'),
    });
  }
  if (!rows.length) {
    rows.push({
      kind: 'muster_garrison',
      id: 'none',
      place: 'No garrisons posted',
      planeName: '—',
      men: 0,
      cap: 0,
      order: 'Mobile column only',
    });
  }
  return rows;
}

/**
 * WINGS. v8.70 — the company as the field reads it: `house.company` (set each
 * season by game.syncCompany: mounted followers → horse, foot → foot, the
 * muster → levy, garrisons → a square when defending) is what battle.armyOf
 * turns into wings. Agy's TACTICS listed four doctrines with effects the
 * combat code does not have; that list is kept below as `legacyDoctrines`,
 * unread by the plate, so the design text survives for whoever builds them.
 */
export function tacticRows(company = null) {
  const c = company || {};
  const rows = [];
  const add = (id, wing, n, form, from) => { if ((n | 0) > 0) rows.push({ kind: 'muster_tactic', id, drill: wing, tier: n | 0, req: form, effect: from }); };
  add('horse', 'Horse', c.horse, 'wedge', 'your mounted followers');
  add('foot', 'Foot', c.foot, c.defending ? 'square' : 'line', 'your followers on foot');
  add('levy', 'Levy', c.levy, 'line', c.artisanNote || 'the muster');
  add('garrison', 'Garrison', c.garrison, 'square (defending only)', 'the garrisons on your parcels');
  if (!rows.length) rows.push({ kind: 'muster_tactic', id: 'none', drill: 'No company yet', tier: 0, req: '—', effect: 'a season musters what you have; ride with followers' });
  return rows;
}

/** Agy's v8.61 doctrine list — design text only; no mechanic reads it. */
export function legacyDoctrines() {
  return [
    {
      kind: 'muster_tactic',
      id: 'charge',
      drill: 'Heavy Lance Charge',
      tier: 'Tier 1',
      req: 'Mounted, momentum ≥ 4',
      effect: '+150% hoof & lance impact on impact tile',
    },
    {
      kind: 'muster_tactic',
      id: 'trample',
      drill: 'Overrunning Trample',
      tier: 'Tier 2',
      req: 'Heavy mount tier ≥ 2',
      effect: 'Ride down weak infantry without losing stride',
    },
    {
      kind: 'muster_tactic',
      id: 'volley',
      drill: 'Horse Archery Volley',
      tier: 'Tier 2',
      req: 'Follower with bow kit',
      effect: 'Softens incoming packs 3 tiles ahead of line',
    },
    {
      kind: 'muster_tactic',
      id: 'ward',
      drill: 'Sanctified Circle',
      tier: 'Tier 3',
      req: 'Retinue weight ≥ 4',
      effect: 'Prevents ambush when dismounting or camping',
    },
  ];
}

/** Hover tooltips for Muster rows. */
export function hoverFor(r) {
  if (!r) return [];
  switch (r.kind) {
    case 'muster_company':
      return [
        r.wing,
        `Active strength: ${r.strength} soldiers`,
        `Leading commander: ${r.officer}`,
        `Mounted on: ${r.mount}`,
        `Current status: ${r.readiness}`,
      ];
    case 'muster_roster':
      return [
        r.name,
        `Role: ${r.role} · Mount: ${r.mount}`,
        `Accumulated purse: ${r.purse}`,
        `Ascent gate: ${r.advance}`,
      ];
    case 'muster_garrison':
      return [
        r.place,
        `Plane: ${r.planeName}`,
        `Garrison strength: ${r.men} / ${r.cap} cap`,
        `Civil order: ${r.order}`,
      ];
    case 'muster_tactic':
      return [
        r.drill,
        `Doctrinal tier: ${r.tier}`,
        `Prerequisite: ${r.req}`,
        `Field effect: ${r.effect}`,
      ];
    default:
      return [r.wing || r.name || 'Muster item'];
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
  const comp = companyRows([], []);
  if (!comp.length) problems.push('companyRows empty');
  const hov = hoverFor(comp[0]);
  if (!Array.isArray(hov) || !hov.length) problems.push('hoverFor must return non-empty array');
  if (!('leadId' in comp[0])) problems.push('a company row does not name its captain');
  const named = companyRows([{ alive: true, id: 'ann', name: 'Ann', mount: { name: 'Mare' } }], []);
  if (named[0].leadId !== 'ann') problems.push('the horse wing did not name its captain');
  const wings = tacticRows({ horse: 2, foot: 1, levy: 3 });
  if (wings.some((w) => w.id === 'charge' || w.id === 'trample')) problems.push('a doctrine with no mechanic is on the plate');
  const watch = garrisonRows({
    holdings: [],
    clients: [{ name: 'Bloom', x: 1, y: 1, size: 'town', setting: 'open', watchSince: 0, garrison: false }],
  }, 0);
  if (!watch.length || watch[0].men !== 4) problems.push('a peaceful client town does not show its watch');
  const seat = garrisonRows({
    holdings: [],
    clients: [{ name: 'Seat', x: 2, y: 2, size: 'seat', liege: 'you', watchSince: 0, garrison: false }],
  }, 2);
  if (!seat.length || seat[0].men !== 0) problems.push('a seat showed a town watch');
  if (problems.length) throw new Error('musterplate selfCheck failed: ' + problems.join('; '));
  return true;
}
