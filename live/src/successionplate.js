// ============================================================================
// THE SUCCESSION PLATE (v8.72). The Seat, as a Civ-1 ledger.
//
// Douglas, 2026-10-13: *"move on to fully implementing the remaining missing
// pieces of the great game … hook up all remaining civ1-style menus across
// the top."* SUCCESSION and LINEAGE were the two of the eleven that never
// became plates: SUCCESSION drew the old V modal inside the frame (no tabs,
// no sort, no hover, no click, and the coalition clamped at six with "and N
// more"), LINEAGE a diagram and nothing to read off it.
//
// Every number here is the game's own: `myClaim` / `rivalClaims` /
// `myCoalition` (game.js) and interregnum.js's weighing, rules and bite. The
// plate computes nothing the Assize does not; it lays it out.
//
// Tabs: ROADS · CLAIMANTS · COALITION · PRESS
// ============================================================================

import {
  ROADS, ROAD_NAME, ROAD_NOTE, ROAD_BUILT_BY, PRESS_RULES, COALITION_BITE,
  claimWeight, pressable, contestedWeight,
} from './interregnum.js';

export const TABS = [
  { id: 'roads',     label: 'ROADS',     key: '1', note: 'Your four roads to the Seat: how far along each you stand, and what builds it.' },
  { id: 'claimants', label: 'CLAIMANTS', key: '2', note: 'Every claimant the Assize would weigh, you among them, before and after the halls argue.' },
  { id: 'coalition', label: 'COALITION', key: '3', note: 'Every house combined against you, what each argues away, and how each can be taken out.' },
  { id: 'press',     label: 'PRESS',     key: '4', note: 'The three ways a claim may be pressed, how near you stand to each, and the press itself.' },
];

export const COLS = {
  roads: [
    { id: 'name',      label: 'ROAD',      w: 0.16, align: 'left' },
    { id: 'score',     label: 'STANDING',  w: 0.12, align: 'right', tint: '#ffd76a' },
    { id: 'nextWord',  label: 'NEXT MARK', w: 0.16, align: 'left',  tint: '#8fd6c8' },
    { id: 'biteWord',  label: 'ARGUED',    w: 0.12, align: 'right', tint: '#ff8a8a' },
    { id: 'builtBy',   label: 'BUILT BY',  w: 0.44, align: 'left',  tint: '#9fb0c0' },
  ],
  claimants: [
    { id: 'name',      label: 'CLAIMANT',  w: 0.30, align: 'left' },
    { id: 'bestWord',  label: 'BEST ROAD', w: 0.20, align: 'left',  tint: '#e8c268' },
    { id: 'weight',    label: 'WEIGHS',    w: 0.12, align: 'right', tint: '#ffd76a' },
    { id: 'weighed',   label: 'AFTER',     w: 0.12, align: 'right', tint: '#8fd6c8' },
    { id: 'standing',  label: 'AGAINST YOU', w: 0.26, align: 'left', tint: '#9fb0c0' },
  ],
  coalition: [
    { id: 'name',      label: 'HOUSE',     w: 0.34, align: 'left' },
    { id: 'bite',      label: 'BITE',      w: 0.10, align: 'right', tint: '#ff8a8a' },
    { id: 'mood',      label: 'MOOD',      w: 0.18, align: 'left',  tint: '#c9a86a' },
    { id: 'remedy',    label: 'TAKE THEM OUT BY', w: 0.38, align: 'left', tint: '#8fd6c8' },
  ],
  press: [
    { id: 'name',      label: 'RULE',      w: 0.22, align: 'left' },
    { id: 'need',      label: 'NEEDS',     w: 0.24, align: 'left',  tint: '#e8c268' },
    { id: 'metWord',   label: 'STANDS',    w: 0.14, align: 'left',  tint: '#7fe08a' },
    { id: 'gapWord',   label: 'SHORT BY',  w: 0.12, align: 'right', tint: '#ff8a8a' },
    { id: 'how',       label: 'NEAREST WAY', w: 0.28, align: 'left', tint: '#9fb0c0' },
  ],
};

const bestRoad = (s) => ROADS.reduce((a, r) => ((s[r] | 0) > (s[a] | 0) ? r : a), ROADS[0]);

/** ROADS. Your four; the next mark on each; the one the coalition argues against. */
export function roadRows(mine, coalitionWeight = 0) {
  const s = (mine && mine.scores) || {};
  const w = contestedWeight(s, coalitionWeight | 0);
  return ROADS.map((r) => {
    const v = s[r] | 0;
    const next = [45, 65, 90].find((m) => v < m);
    const argued = w.argued === r;
    return {
      kind: 'succ_road', id: r, name: ROAD_NAME[r], score: v,
      nextWord: next ? `${next} (${next - v} to go)` : 'past every mark',
      bite: argued ? w.bite : 0, biteWord: argued ? `−${w.bite}` : '—',
      argued, builtBy: ROAD_BUILT_BY[r], note: ROAD_NOTE[r], biteRate: COALITION_BITE[r] || 1,
    };
  });
}

/** CLAIMANTS. You and every rival the Assize would weigh. */
export function claimantRows(mine, rivals = [], coalitionWeight = 0) {
  const rows = [];
  const mineW = contestedWeight((mine && mine.scores) || {}, coalitionWeight | 0);
  const row = (c, you, co) => {
    const s = c.scores || {};
    const b = bestRoad(s);
    const w = contestedWeight(s, co | 0);
    return {
      kind: 'succ_claimant', id: you ? 'you' : (c.id || c.name), name: you ? `${c.name || 'You'} (you)` : (c.name || c.id),
      you, best: b, bestWord: `${ROAD_NAME[b]} ${s[b] | 0}`, weight: claimWeight(s), weighed: w.weight, bite: w.bite,
      pressable: !!pressable(s), scores: Object.assign({}, s),
      standing: you ? (pressable(s) ? 'may press now' : 'cannot press yet')
        : !pressable(s) ? (w.weight > mineW.weight ? `heavier by ${w.weight - mineW.weight}, and cannot press` : `behind you by ${mineW.weight - w.weight}`)
        : w.weight > mineW.weight ? `ahead of you by ${w.weight - mineW.weight} — the vote seats them`   // V1178_VOTE_SEATS
        : w.weight === mineW.weight ? `level with you — the vote seats them`
        : `behind you by ${mineW.weight - w.weight}`,
    };
  };
  if (mine) rows.push(row(mine, true, coalitionWeight));
  for (const r of rivals || []) if (r) rows.push(row(r, false, r.coalitionWeight));
  return rows;
}

/** COALITION. Every member, no clamp; the Edge's relief as its own line. */
export function coalitionRows(co, edgePressure = 0) {
  const rows = [];
  for (const m of (co && co.members) || []) {
    rows.push({
      kind: 'succ_member', id: m.id || m.name, name: m.name || m.id, bite: m.bite | 0,
      mood: m.reluctant ? 'reluctant (they owe you)' : 'combined',
      remedy: 'a sworn pact · favour, to slow them · their champion beaten in the Lists',
    });
  }
  if ((edgePressure | 0) >= 6) {
    rows.push({
      kind: 'succ_edge', id: 'edge', name: 'THE EDGE', bite: -Math.floor((edgePressure | 0) * 1.5),
      mood: `pressure ${edgePressure | 0}`, remedy: 'the houses look to their own borders while the Edge presses',
    });
  }
  if (!rows.length) rows.push({ kind: 'succ_member', id: 'none', name: 'Nobody has combined against you. Yet.', bite: 0, mood: '—', remedy: 'a house of power 8 or more may; a pact keeps one out entirely' });
  return rows;
}

/** PRESS. The three rules; and the press itself as the last row when it may be made. */
export function pressRows(mine, open = false, eligibility = null, vote = null) {
  const s = (mine && mine.scores) || {};
  const vals = ROADS.map((r) => s[r] | 0);
  const top = [...vals].sort((a, b) => b - a);
  const rows = PRESS_RULES.map((rule) => {
    let gap, how;
    if (rule.id === 'overwhelming') {
      gap = Math.max(0, 90 - top[0]);
      how = `raise ${ROAD_NAME[bestRoad(s)]} to 90`;
    } else if (rule.id === 'two-strong') {
      gap = Math.max(0, 65 - top[0]) + Math.max(0, 65 - top[1]);
      const two = ROADS.slice().sort((a, b) => (s[b] | 0) - (s[a] | 0)).slice(0, 2).map((r) => ROAD_NAME[r]);
      how = `bring ${two.join(' and ')} to 65`;
    } else {
      gap = ROADS.reduce((n, r) => n + Math.max(0, 45 - (s[r] | 0)), 0);
      const low = ROADS.filter((r) => (s[r] | 0) < 45).map((r) => ROAD_NAME[r]);
      how = low.length ? `raise ${low.join(', ')} to 45` : 'every road stands at 45';
    }
    const met = rule.test(s);
    return { kind: 'succ_rule', id: rule.id, name: rule.id.replace('-', ' ').toUpperCase(), need: rule.need, met, metWord: met ? 'MET' : 'not yet', gap, gapWord: met ? '—' : String(gap), how };
  });
  const can = !!pressable(s);
  // V1177_ONE_WEIGHING — readiness is the handler's whole answer (grace,
  // restoration, incumbency), not only the four roads and an open Seat.
  const blocked = !!(eligibility && eligibility.blocked);
  rows.push({
    kind: 'succ_press', id: 'press', name: 'PRESS THE CLAIM', need: 'any one rule above',
    met: can && open && !blocked, metWord: blocked ? 'BARRED' : !open ? 'Seat not vacant' : can ? 'READY' : 'not yet', gap: 0, gapWord: '',
    how: blocked ? (eligibility.says || 'barred') : !open ? 'the Seat is not open to a claim' : (vote && vote.seat) ? `the vote seats ${vote.seat.name || 'another house'}. Enter makes them Emperor` : can ? 'Enter presses — irreversible, and a close weighing can move on the day' : 'meet a rule first', ready: can && open && !blocked,
  });
  return rows;
}

export function hoverFor(r) {
  if (!r) return null;
  switch (r.kind) {
    case 'succ_road': return [`${r.name}: ${r.score} of 100.`, r.note, `Built by ${r.builtBy}.`,
      r.argued ? `This is the road the coalition argues against: ${r.biteWord} off your weight (×${r.biteRate} a point of coalition).` : `A coalition argues this road at ×${r.biteRate} a point.`];
    case 'succ_claimant': return [r.name, `${r.bestWord}; weighs ${r.weight}, ${r.weighed} after the halls (${r.bite} argued away).`,
      ROADS.map((x) => `${ROAD_NAME[x]} ${r.scores[x] | 0}`).join(' · '), r.standing];
    case 'succ_member': return [r.name, r.bite ? `Argues ${r.bite} off your claim at the Assize.` : '', r.mood, `Out of it by: ${r.remedy}.`].filter(Boolean);
    case 'succ_edge': return ['The Edge', `At pressure ${r.mood.replace('pressure ', '')} the houses look to their own borders: ${-r.bite} of the coalition's weight is lifted.`];
    case 'succ_rule': return [`${r.name}: ${r.need}.`, r.met ? 'Met. This rule alone lets the claim be pressed.' : `Short by ${r.gap}. Nearest: ${r.how}.`];
    case 'succ_press': return ['PRESS THE CLAIM', r.ready ? 'The Assize weighs everyone at once — then argues. A close weighing can move on the day, and a heavy defeat can open your books: parcels escheated, electors burned. You can lose, and the loss is public.' : r.how];
    default: return null;
  }
}

export function selfCheck() {
  const problems = [];
  const mine = { name: 'You', scores: { election: 70, conquest: 66, acclamation: 20, precedent: 10 } };
  const R = roadRows(mine, 6);
  if (R.length !== 4 || R.filter((r) => r.argued).length !== 1) problems.push('ROADS: four roads, exactly one argued');
  if (R.find((r) => r.id === 'election').nextWord !== '90 (20 to go)') problems.push(`ROADS: next mark reads ${R[0].nextWord}`);
  const C = claimantRows(mine, [{ id: 'a', name: 'House A', scores: { election: 99, conquest: 30, acclamation: 0, precedent: 0 }, coalitionWeight: 0 }], 6);   // weighs 109 against your 96
  if (C.length !== 2 || !C[0].you || !/ahead/.test(C[1].standing)) problems.push(`CLAIMANTS: ${JSON.stringify(C.map((c) => c.standing))}`);
  const many = { members: Array.from({ length: 11 }, (_, i) => ({ id: `h${i}`, name: `House ${i}`, bite: 2, reluctant: i % 2 === 0 })) };
  if (coalitionRows(many, 0).length !== 11) problems.push('COALITION: clamped (every member must be listed)');
  if (!coalitionRows(many, 8).some((r) => r.kind === 'succ_edge')) problems.push('COALITION: the Edge relief is not a row');
  const P = pressRows(mine, true);
  const two = P.find((r) => r.id === 'two-strong');
  if (!two || !two.met) problems.push('PRESS: two roads at 65 is met and the plate says not');
  if (!P[P.length - 1].ready) problems.push('PRESS: the press row is not ready when a rule is met and the Seat is open');
  if (pressRows(mine, false)[3].ready) problems.push('PRESS: ready while the Seat is not open');
  const barred = pressRows(mine, true, { blocked: true, says: 'the council still holds' })[3];
  if (barred.ready || !/council/.test(barred.how)) problems.push('PRESS: an eligibility bar did not reach the press row (V1177)');
  for (const t of TABS) if (!COLS[t.id]) problems.push(`tab ${t.id} has no columns`);
  for (const [k, cols] of Object.entries(COLS)) {
    const w = cols.reduce((a, c) => a + c.w, 0);
    if (Math.abs(w - 1) > 0.011) problems.push(`${k} columns sum to ${w.toFixed(2)}`);
  }
  for (const r of [...R, ...C, ...P, ...coalitionRows(many, 8)]) if (!hoverFor(r)) problems.push(`no hover for ${r.kind}`);
  return problems;
}
