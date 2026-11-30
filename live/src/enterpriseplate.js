// ============================================================================
// THE ENTERPRISE PLATE (v9.86). The Civ-1 ledger for the four Great Game
// systems that reached play without ever reaching the bar: procedural
// WONDERS (v9.62), Inn AGENTS (v9.56), physical CARAVANS (v9.68), and PROOF
// (v9.50). Until this plate they lived on the city screen, in the Inn, and
// in the Works — a rider who governed from the bar could not see, count or
// jump to any of them.
//
// Pure, like every plate: game.js hands it plain state, it hands back rows.
// No fabricated data: an empty board says so in one honest row per tab.
// Tabs: WONDERS · AGENTS · CARAVANS · PROOF
// ============================================================================

import { CLASS_BY_ID, MISSIONS } from './agents.js';
import { PROOF_TYPES, PROOF_CAP_WONDER } from './proof.js';

export const TABS = [
  { id: 'wonders',  label: 'WONDERS',  key: '1', note: 'Every rising and standing wonder, yours and theirs — wonders are public works; the whole board can see them rise.' },
  { id: 'agents',   label: 'AGENTS',   key: '2', note: 'Your quiet people: where they are posted, what they are about, and how deep your eyes sit in each house.' },
  { id: 'caravans', label: 'CARAVANS', key: '3', note: 'Every train on the roads: trade, wonder-stone and reprisal columns, here and abroad.' },
  { id: 'proof',    label: 'PROOF',    key: '4', note: 'What your house is proof against — steel, shot and the five arcana — and where the proof comes from.' },
];

export const COLS = {
  wonders: [
    { id: 'name',    label: 'THE WORK', w: 0.30, align: 'left' },
    { id: 'holder',  label: 'RAISED BY', w: 0.20, align: 'left',  tint: '#e8c268' },
    { id: 'at',      label: 'AT',        w: 0.18, align: 'left',  tint: '#9fb0c0' },
    { id: 'state',   label: 'STATE',     w: 0.16, align: 'right', tint: '#ffd76a' },
    { id: 'effect',  label: 'WHEN IT STANDS', w: 0.16, align: 'left', tint: '#8fd6c8' },
  ],
  agents: [
    { id: 'name',    label: 'AGENT',   w: 0.26, align: 'left' },
    { id: 'cls',     label: 'CALLING', w: 0.18, align: 'left',  tint: '#e8c268' },
    { id: 'skill',   label: 'SKILL',   w: 0.12, align: 'right', tint: '#ffd76a' },
    { id: 'posted',  label: 'POSTED',  w: 0.20, align: 'left',  tint: '#9fb0c0' },
    { id: 'about',   label: 'ABOUT',   w: 0.24, align: 'left',  tint: '#8fd6c8' },
  ],
  caravans: [
    { id: 'owner',   label: 'TRAIN OF', w: 0.24, align: 'left' },
    { id: 'route',   label: 'THE ROAD', w: 0.30, align: 'left',  tint: '#9fb0c0' },
    { id: 'load',    label: 'CARRIES',  w: 0.22, align: 'left',  tint: '#e8c268' },
    { id: 'state',   label: 'STATE',    w: 0.24, align: 'left',  tint: '#8fd6c8' },
  ],
  proof: [
    { id: 'name',    label: 'PROOF AGAINST', w: 0.30, align: 'left' },
    { id: 'mine',    label: 'YOUR HOUSE',    w: 0.20, align: 'right', tint: '#ffd76a' },
    { id: 'source',  label: 'FROM',          w: 0.50, align: 'left',  tint: '#9fb0c0' },
  ],
};

const noneRow = (kind, id, first, rest) => Object.assign({ kind, id }, first, rest || {});

/** WONDERS. Every project on the board, rising first (nearest done first). */
export function wonderRows(wonders = []) {
  const list = (wonders || []).filter((w) => w && w.id);
  if (!list.length) {
    return [noneRow('ent_none', 'wonder:none', {
      name: 'No wonder is rising anywhere', holder: '—', at: '—', state: '—',
      effect: 'Begin one at your hall (the Works, in a town you hold)',
    })];
  }
  const rows = list.map((w) => {
    const req = Math.max(1, w.required | 0);
    const prog = Math.min(req, w.progress | 0);
    const pct = Math.round((prog / req) * 100);
    return {
      kind: 'ent_wonder',
      id: w.id,
      name: w.name,
      holder: w.holder === 'you' ? 'You' : (w.holderName || w.holder || '—'),
      at: w.atName || '—',
      state: w.done ? 'Stands' : `${prog}/${req} · ${pct}%`,
      effect: w.effect === 'proof' ? `proof ${w.arcana || ''} ${w.pct | 0}%` : (w.effect || '—'),
      mine: w.holder === 'you',
      done: !!w.done,
      feared: !!w.feared,
      war: w.war || null,
      line: w.line || '',
      why: w.why || '',
      atKey: w.at || null,
    };
  });
  rows.sort((a, b) => ((a.done ? 1 : 0) - (b.done ? 1 : 0)) || String(a.name).localeCompare(String(b.name)));
  return rows;
}

/** AGENTS. Your roster, then one line per house your eyes sit in. */
export function agentRows(agents = [], spiesOn = {}) {
  const rows = [];
  for (const a of agents || []) {
    if (!a || a.lost) continue;
    const cls = CLASS_BY_ID[a.cls] || {};
    const mission = a.kind && MISSIONS[a.kind] ? MISSIONS[a.kind].name : null;
    rows.push({
      kind: 'ent_agent',
      id: a.id || a.name,
      name: a.name || 'an agent',
      cls: cls.name || a.cls || '—',
      skill: a.skill | 0,
      posted: a.on ? `at ${a.on}` : (a.townName ? `in ${a.townName}` : 'unposted'),
      about: mission ? `${mission}${a.depth ? ` · depth ${a.depth | 0}` : ''}` : 'idle — orders at an Inn',
      wage: a.wage | 0,
      done: a.done | 0,
    });
  }
  for (const [house, depth] of Object.entries(spiesOn || {})) {
    if (!(depth | 0)) continue;
    rows.push({
      kind: 'ent_eyes',
      id: `eyes:${house}`,
      name: `Eyes in ${house}`,
      cls: 'the watch',
      skill: depth | 0,
      posted: house,
      about: `${depth | 0} deep — their season is less of a secret`,
      wage: 0, done: 0,
    });
  }
  if (!rows.length) {
    return [noneRow('ent_none', 'agent:none', {
      name: 'No agents in your pay', cls: '—', skill: '—', posted: '—',
      about: 'Meet them drinking at town Inns',
    })];
  }
  return rows;
}

/** CARAVANS. Every train, on your March or abroad; reprisals named as such. */
export function caravanRows(caravans = [], myMarch = null) {
  const list = (caravans || []).filter((c) => c && c.id && !c.gone);
  if (!list.length) {
    return [noneRow('ent_none', 'caravan:none', {
      owner: 'The roads are empty', route: '—', load: '—',
      state: 'Call one with C in the Works of a rising wonder',
    })];
  }
  return list.map((c) => {
    const goods = Object.entries((c.load && c.load.goods) || {})
      .filter(([, v]) => (v | 0) > 0).map(([k, v]) => `${k} ${v | 0}`).join(', ');
    const here = myMarch != null && String(c.march) === String(myMarch);
    const state = c.kind === 'reprisal'
      ? (here ? `hunting you · strength ${c.strength | 0}` : 'abroad — will give up')
      : here ? 'on this March'
        : (c.eta != null ? `abroad · ${c.eta | 0} day${(c.eta | 0) === 1 ? '' : 's'} out` : 'abroad');
    return {
      kind: 'ent_caravan',
      id: c.id,
      owner: c.owner === 'you' ? 'You' : (c.ownerName || c.owner || '—'),
      route: `${(c.from && c.from.name) || '?'} → ${(c.to && c.to.name) || '?'}`,
      load: c.kind === 'reprisal' ? 'armed men' : `¤${(c.load && c.load.coin) | 0}${goods ? ` · ${goods}` : ''}${c.purpose === 'wonder' ? ' · wonder-stone' : ''}${c.kind === 'settlers' ? ' · settlers' : ''}`,   // v10.10
      state,
      mine: c.owner === 'you',
      wonderName: c.wonderName || null,
    };
  });
}

/** PROOF. One row per manner, from your finished wonders' boons. */
export function proofRows(boons = null) {
  const b = boons || { proof: {}, sinews: 0, renown: 0, harvest: 0, mounts: 0, names: [] };
  const rows = PROOF_TYPES.map((t) => ({
    kind: 'ent_proof',
    id: `proof:${t}`,
    name: t,
    mine: `${(b.proof && b.proof[t]) | 0}%`,
    source: (b.proof && b.proof[t]) ? 'a standing wonder of yours' : 'worn proof only — see the ARSENAL',
  }));
  rows.push({
    kind: 'ent_proof', id: 'proof:boons', name: 'the rest of it', mine: '—',
    source: `sinews +${b.sinews | 0}% · renown +${b.renown | 0}/season · harvest +${b.harvest | 0} · mounts +${b.mounts | 0}${(b.names || []).length ? ` · from ${(b.names || []).join(', ')}` : ' · no wonder stands yet'}`,
  });
  rows.push({
    kind: 'ent_proof', id: 'proof:cap', name: 'the cap', mine: `${PROOF_CAP_WONDER}%`,
    source: 'worn proof caps lower; a standing wonder lifts the cap for its house',
  });
  return rows;
}

/** The counts the bar's drop shows, from the same state the rows read. */
export function enterpriseCounts(state = {}) {
  const wonders = (state.wonders || []).filter((w) => w && w.id);
  return {
    rising: wonders.filter((w) => !w.done).length,
    standing: wonders.filter((w) => w.done).length,
    myRising: wonders.filter((w) => !w.done && w.holder === 'you').length,
    agents: (state.agents || []).filter((a) => a && !a.lost).length,
    eyes: Object.values(state.spiesOn || {}).filter((n) => (n | 0) > 0).length,
    trains: (state.caravans || []).filter((c) => c && c.id && !c.gone && c.kind !== 'reprisal').length,
    reprisals: (state.caravans || []).filter((c) => c && c.id && !c.gone && c.kind === 'reprisal').length,
    wages: (state.agents || []).filter((a) => a && !a.lost).reduce((n, a) => n + (a.wage | 0), 0),
  };
}

/** Hover tooltips for Enterprise rows. */
export function hoverFor(r) {
  if (!r) return [];
  switch (r.kind) {
    case 'ent_wonder':
      return [
        r.name,
        `Raised by ${r.holder} at ${r.at} — ${r.state}`,
        r.line ? `When it stands, ${r.line}.` : `Effect: ${r.effect}`,
        r.why || '',
        r.war ? `WAR: ${r.war} has declared over this work.` : (r.feared ? 'Three quarters raised: the halls are afraid of it.' : ''),
        r.mine ? '· Enter opens the town it rises at' : '· Saboteurs and caravans answer a rising work (AGENTS, the Works)',
      ].filter(Boolean);
    case 'ent_agent':
      return [
        r.name,
        `${r.cls} · skill ${r.skill} · wage ¤${r.wage} a season`,
        `${r.posted} — ${r.about}`,
        `${r.done} errand${r.done === 1 ? '' : 's'} done`,
        '· Orders are given where you hired them: the Inn',
      ];
    case 'ent_eyes':
      return [r.name, r.about, 'Watchers deepen it; a hunt by their wardens can end it.'];
    case 'ent_caravan':
      return [
        `A train of ${r.owner}`,
        r.route,
        `Carries: ${r.load}`,
        r.state,
        r.wonderName ? `Stone for ${r.wonderName}` : '',
        r.mine ? '· Couriers and your own nearness guard it; one raid a trip, the one rule' : '· Ride into it twice to fall on it — expect a reprisal column',
      ].filter(Boolean);
    case 'ent_proof':
      return [r.name, `Your house: ${r.mine}`, r.source, '· Enter opens the ARSENAL, where worn proof is counted'];
    default:
      return [r.name || r.owner || 'The Enterprise', r.effect || r.about || r.state || ''].filter(Boolean);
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
  // EMPTY BOARDS SAY SO — one honest row, never an invented one.
  for (const [name, rows] of [['wonders', wonderRows([])], ['agents', agentRows([], {})], ['caravans', caravanRows([], null)]]) {
    if (rows.length !== 1 || rows[0].kind !== 'ent_none') problems.push(`an empty ${name} board did not say so plainly`);
  }
  // REAL ROWS CARRY THEIR FIELDS, and rising sorts before standing.
  const ws = wonderRows([
    { id: 'w:1', name: 'The Test Loom', holder: 'you', atName: 'Heskford', progress: 3, required: 12, done: false, effect: 'renown', line: 'the loom sings', why: 'raised at Heskford' },
    { id: 'w:2', name: 'The Old Gate', holder: 'h1', holderName: 'House Test', atName: 'Corran', progress: 10, required: 10, done: true, effect: 'proof', arcana: 'rime', pct: 20 },
  ]);
  if (ws.length !== 2 || ws[0].done) problems.push('a standing wonder sorted above a rising one');
  if (ws[0].state !== '3/12 · 25%') problems.push(`a rising wonder reads "${ws[0].state}"`);
  if (ws[1].effect !== 'proof rime 20%') problems.push('a proof wonder does not name its arcana');
  const as = agentRows([{ id: 'a:1', cls: 'watcher', name: 'Wren the Quiet', skill: 4, wage: 3, on: 'House Test', kind: 'watch', depth: 1, done: 2 }], { 'House Test': 2 });
  if (as.length !== 2 || as[1].kind !== 'ent_eyes') problems.push('eyes in a house are not a row of their own');
  const cs = caravanRows([{ id: 'c:1', owner: 'you', from: { name: 'Heskford' }, to: { name: 'Corran' }, load: { coin: 40, goods: { iron: 3 } }, purpose: 'wonder', march: 'm1', eta: null }], 'm1');
  if (cs.length !== 1 || cs[0].state !== 'on this March' || !/wonder-stone/.test(cs[0].load)) problems.push('a train on this March is misreported');
  const ps = proofRows({ proof: { rime: 20 }, sinews: 8, renown: 1, harvest: 0, mounts: 0, names: ['The Old Gate'] });
  if (ps.length !== PROOF_TYPES.length + 2) problems.push('the proof tab lost a manner');
  if ((ps.find((r) => r.name === 'rime') || {}).mine !== '20%') problems.push('wonder proof is not on its row');
  const counts = enterpriseCounts({ wonders: [{ id: 'w:1', holder: 'you', done: false }], agents: [{ wage: 3 }], spiesOn: { H: 1 }, caravans: [{ id: 'c:1' }] });
  if (counts.myRising !== 1 || counts.agents !== 1 || counts.wages !== 3 || counts.trains !== 1) problems.push('the drop counts disagree with the rows');
  for (const r of [...ws, ...as, ...cs, ...ps]) {
    const hov = hoverFor(r);
    if (!Array.isArray(hov) || !hov.length) { problems.push(`hoverFor is empty for ${r.kind}`); break; }
  }
  return problems;
}
