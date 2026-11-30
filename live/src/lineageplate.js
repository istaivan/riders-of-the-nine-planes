// ============================================================================
// THE LINEAGE PLATE (v8.72). The roll of arms, as a Civ-1 ledger.
//
// LINEAGE drew a family tree (lineage.js lays it out) and nothing else: a
// player who wanted to know WHO is whose heir, which houses share blood with
// them, and where the dotted line to their footman's house runs had a diagram
// to squint at and no rows to read, sort or hover. The diagram stays — it is
// the TREE tab, drawn exactly as before — and the rows it is drawn from are
// laid out beside it. Every row is lineage.js's own tree: buildTree's nodes
// and edges, descendantsOf, bloodBetween. Nothing is invented here.
//
// Tabs: TREE · HOUSES · BONDS
// ============================================================================

import { EDGE, descendantsOf, bloodBetween } from './lineage.js';

export const TABS = [ // V1144_RELAY
  { id: 'tree',   label: 'TREE',   key: '1', note: 'The descent of the houses, drawn: solid for blood, doubled for marriage, dashed for adoption, dotted for your retainer\'s line.' },
  { id: 'houses', label: 'HOUSES', key: '2', note: 'Every house on the roll: its generation, its parent and spouse, its heirs, and the blood between it and you.' },
  { id: 'bonds',  label: 'BONDS',  key: '3', note: 'Every tie the roll records — descent, marriage, adoption, and the dotted line to your retainer\'s house.' },
  { id: 'family', label: 'FAMILY', key: '4', note: 'Your rider, spouse, heirs and former heads; their actual ages, mounts and saved history.' },
  { id: 'kin', label: 'FAMILY TREE', key: '5', note: 'Your family drawn as a tree: each person\'s arms, birth, death and marriage, in the house\'s reckoning. Reads sideways.' },   // V1146_FAMILY
];

export const COLS = {
  family: [
    { id: 'name', label: 'NAME', w: 0.25, align: 'left' },
    { id: 'relation', label: 'KIN', w: 0.16, align: 'left' },
    { id: 'age', label: 'AGE', w: 0.06, align: 'right' },
    { id: 'mount', label: 'MOUNT', w: 0.23, align: 'left' },
    { id: 'status', label: 'RECORD', w: 0.30, align: 'left' },
  ],
  tree: [
    { id: 'name', label: 'HOUSE', w: 1.0, align: 'left' },
  ],
  kin: [   // V1146_FAMILY — the FAMILY TREE draws a diagram; no table
    { id: 'name', label: 'PERSON', w: 1.0, align: 'left' },
  ],
  houses: [   // V1147_RIVALHEIRS — HEIR: the person who will succeed the house's head
    { id: 'name',       label: 'HOUSE',      w: 0.22, align: 'left' },
    { id: 'generation', label: 'GEN',        w: 0.06, align: 'right', tint: '#9fb0c0' },
    { id: 'power',      label: 'POWER',      w: 0.08, align: 'right', tint: '#ffd76a' },
    { id: 'parentName', label: 'OF',         w: 0.14, align: 'left',  tint: '#8fa0b0' },
    { id: 'spouseName', label: 'WED TO',     w: 0.13, align: 'left',  tint: '#c9a86a' },
    { id: 'heirName',   label: 'HEIR',       w: 0.15, align: 'left',  tint: '#e8c268' },
    { id: 'heirs',      label: 'CADETS',     w: 0.07, align: 'right', tint: '#8fd6c8' },
    { id: 'bloodWord',  label: 'BLOOD TO YOU', w: 0.15, align: 'left', tint: '#7fe08a' },
  ],
  bonds: [
    { id: 'fromName', label: 'FROM',  w: 0.30, align: 'left' },
    { id: 'kindWord', label: 'BOND',  w: 0.22, align: 'left', tint: '#e8c268' },
    { id: 'toName',   label: 'TO',    w: 0.30, align: 'left' },
    { id: 'note',     label: 'NOTE',  w: 0.18, align: 'left', tint: '#9fb0c0' },
  ],
};

const KIND_WORD = {
  [EDGE.descent]: 'parent of',
  [EDGE.marriage]: 'married to',
  [EDGE.adoption]: 'adopted',
  [EDGE.kinship]: 'kin of (retainer)',
};

/** The TREE tab has no table; the diagram is drawn in its place. */
export function treeRows() { return []; }

/** HOUSES. Every node of the tree; `youId` is the player's lord id. */
export function houseRows(tree, youId) {
  if (!tree || !tree.nodes) return [];
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const parentOf = new Map(), spouseOf = new Map();
  for (const e of tree.edges) {
    if (e.kind === EDGE.descent || e.kind === EDGE.adoption) { if (!parentOf.has(e.to)) parentOf.set(e.to, e.from); }
    if (e.kind === EDGE.marriage) { spouseOf.set(e.from, e.to); spouseOf.set(e.to, e.from); }
  }
  const nameOf = (id) => (id && byId.has(id) ? byId.get(id).name : '—');
  return tree.nodes.map((n) => {
    const chain = youId && n.id !== youId ? bloodBetween(tree, youId, n.id) : null;
    const steps = chain ? chain.length - 1 : 0;
    return {
      kind: 'lin_house', id: n.id, name: n.you ? `${n.name} (you)` : n.retainer ? `${n.name} (your retainer)` : n.name,
      you: !!n.you, retainer: !!n.retainer, dead: !!n.dead, claim: !!n.claim,
      generation: n.generation | 0, power: n.power | 0,
      parentName: nameOf(parentOf.get(n.id)), spouseName: nameOf(spouseOf.get(n.id)),
      heirs: descendantsOf(tree, n.id).length,
      blood: steps, bloodWord: n.you ? '—' : chain ? `${steps} step${steps === 1 ? '' : 's'}` : 'none',
      chainNames: chain ? chain.map(nameOf) : [],
    };
  });
}

/** BONDS. Every edge of the tree, named. */
export function bondRows(tree) {
  if (!tree || !tree.edges) return [];
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const nameOf = (id) => (byId.has(id) ? byId.get(id).name : id);
  return tree.edges.map((e, i) => ({
    kind: 'lin_bond', id: `${e.kind}:${e.from}:${e.to}:${i}`, bond: e.kind,
    fromName: nameOf(e.from), toName: nameOf(e.to), kindWord: KIND_WORD[e.kind] || e.kind,
    note: e.kind === EDGE.kinship ? (e.severed ? 'severed — a blood claim' : (e.note || 'kin')) : e.kind === EDGE.adoption ? 'the halls count it as blood' : e.kind === EDGE.marriage ? 'affinity, not descent' : '',
    severed: !!e.severed,
  }));
}

export function hoverFor(r) {
  if (!r) return null;
  if (r.kind === 'lin_family') return [r.name, `${r.relation}: ${r.status}.`, r.note || 'The family of this run.'];
  if (r.kind === 'lin_house') {
    return [r.name, `Generation ${r.generation}; power ${r.power}${r.dead ? '; the house is ruined' : ''}${r.claim ? '; it has pressed a claim' : ''}.`,
      `Of ${r.parentName}; wed to ${r.spouseName}; ${r.heirs} heir${r.heirs === 1 ? '' : 's'} below it.`,
      r.you ? 'This is your house.' : r.chainNames.length ? `Blood to you: ${r.chainNames.join(' → ')}. The PRECEDENT road reads this.` : 'No blood between this house and yours.'];
  }
  if (r.kind === 'lin_bond') return [`${r.fromName} — ${r.kindWord} — ${r.toName}`, r.note || 'Recorded on the roll.'];
  return null;
}

export function selfCheck() {
  const problems = [];
  const tree = {
    nodes: [
      { id: 'a', name: 'Old House', generation: 0, power: 30 },
      { id: 'b', name: 'Young House', generation: 1, power: 12 },
      { id: 'you', name: 'Your House', generation: 2, power: 8, you: true },
      { id: 'c', name: 'Stranger', generation: 0, power: 20 },
      { id: 'kinsman', name: 'Footman', generation: 1, retainer: true },
    ],
    edges: [
      { from: 'a', to: 'b', kind: EDGE.descent },
      { from: 'b', to: 'you', kind: EDGE.adoption },
      { from: 'a', to: 'c', kind: EDGE.marriage },
      { from: 'c', to: 'kinsman', kind: EDGE.kinship, note: 'nephew' },
    ],
  };
  const H = houseRows(tree, 'you');
  const old = H.find((r) => r.id === 'a');
  if (!old || old.heirs !== 2 || old.spouseName !== 'Stranger' || old.blood !== 2) problems.push(`HOUSES: the old house reads ${JSON.stringify(old)}`);
  if (H.find((r) => r.id === 'c').bloodWord !== 'none') problems.push('HOUSES: marriage counted as blood');
  const B = bondRows(tree);
  if (B.length !== 4 || !B.some((b) => b.kindWord === 'kin of (retainer)' && b.note === 'nephew')) problems.push('BONDS: every edge, the dotted line named');
  if (treeRows().length) problems.push('TREE: the diagram tab has rows');
  for (const r of [...H, ...B]) if (!hoverFor(r)) problems.push(`no hover for ${r.kind}`);
  for (const [k, cols] of Object.entries(COLS)) {
    const w = cols.reduce((a, c) => a + c.w, 0);
    if (Math.abs(w - 1) > 0.011) problems.push(`${k} columns sum to ${w.toFixed(2)}`);
  }
  return problems;
}
