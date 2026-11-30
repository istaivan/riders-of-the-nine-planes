// ============================================================================
// LINEAGE — the family tree, and the last plate the Civ-1 bar grows.
//
// v4.77. `dominion.js` grows a menu bar as you climb: DOMINION and STORES at
// the Seat, HOUSE and MUSTER at a house, THE BOARD and SUCCESSION at the
// Assize. This is the sixth and last addition and it arrives at the top, at
// `assize`, because it is the plate that only means anything once the board is
// small enough to read — a family tree of nine houses is a diagram, a family
// tree of two claimants and their cousins is an ARGUMENT.
//
// ── WHAT A FAMILY TREE IS FOR HERE ────────────────────────────────────────
// Not decoration. This game already decides four things by descent and shows
// none of them in one place:
//
//   · the PRECEDENT road to the Seat runs on who may claim from whom;
//   · `heraldry.js` marshals quarters from marriage and adoption, so a coat
//     already IS a family tree, drawn in a notation most players cannot read;
//   · a coalition is mostly cousins;
//   · and since this version, YOUR FOOTMAN MAY BE SOMEBODY'S NEPHEW.
//
// That last one is why the plate exists. `kinship.js` gives about one journey
// in forty a retainer with a house behind him, and until you can SEE the line
// running from a man walking beside your horse up to a chapter with twenty
// power, the feature is a stipend arriving for no visible reason. On the tree
// it is one dotted edge and the whole thing explains itself.
//
// ── DRAWN AS A LADDER, NOT A GRAPH ────────────────────────────────────────
// Real descent is a directed graph with cycles of affinity, and drawing that
// properly is a layout engine. What this returns is TIERS — generations,
// oldest at the top — with each node knowing its parents' column positions.
// A renderer walks tiers and draws elbows. It is the Civ-1 answer: a diagram
// that fits in a character grid and never needs a force simulation.
// ============================================================================

import { RUNG } from './ascent.js';
import { DEGREE_BY_ID } from './kinship.js';

/** The plate does not exist below this. */
export const LINEAGE_AT = RUNG.assize;

/** How an edge is drawn, and what it means. */
export const EDGE = {
  descent: 'descent',     // solid: child of
  marriage: 'marriage',   // doubled: married to
  adoption: 'adoption',   // dashed: taken in, which the halls count as blood
  kinship: 'kinship',     // dotted: the retainer's line to his house
};

/**
 * Build the tree.
 *
 * `houses` is the field of lords; each may carry `parentId`, `spouseId`,
 * `adoptedById`, and `generation`. Everything is optional — a house with no
 * recorded descent is a founder and sits at the top, which is exactly what a
 * roll of arms looks like early in a run.
 *
 * PURE, and it never mutates the field.
 */
export function buildTree(houses = [], opts = {}) {
  const byId = new Map();
  for (const h of houses) if (h && h.id) byId.set(h.id, h);

  // Generation: given, or derived by walking up the parent chain. Capped so a
  // cyclic `parentId` in a save cannot hang the plate — a malformed tree must
  // draw badly, never freeze.
  const genOf = new Map();
  const depth = (h, guard) => {
    if (!h) return 0;
    if (genOf.has(h.id)) return genOf.get(h.id);
    if (guard > 12) return 0;
    const g = (typeof h.generation === 'number')
      ? h.generation
      : (h.parentId && byId.has(h.parentId) ? depth(byId.get(h.parentId), guard + 1) + 1 : 0);
    genOf.set(h.id, g);
    return g;
  };
  for (const h of houses) if (h && h.id) depth(h, 0);

  const nodes = [];
  for (const h of houses) {
    if (!h || !h.id) continue;
    nodes.push({
      id: h.id,
      name: h.name || h.house || h.id,
      generation: genOf.get(h.id) | 0,
      power: h.power | 0,
      you: !!h.you,
      dead: !!h.dead,
      claim: !!h.claim,
      arms: h.arms || null,
      job: h.job || null,
    });
  }

  const edges = [];
  const seenPair = new Set();
  for (const h of houses) {
    if (!h || !h.id) continue;
    if (h.parentId && byId.has(h.parentId)) {
      edges.push({ from: h.parentId, to: h.id, kind: EDGE.descent });
    }
    if (h.adoptedById && byId.has(h.adoptedById)) {
      edges.push({ from: h.adoptedById, to: h.id, kind: EDGE.adoption });
    }
    if (h.spouseId && byId.has(h.spouseId)) {
      // One edge per couple, not two. A marriage drawn twice is a marriage
      // that looks like a disagreement.
      const key = [h.id, h.spouseId].sort().join('~');
      if (!seenPair.has(key)) {
        seenPair.add(key);
        edges.push({ from: h.id, to: h.spouseId, kind: EDGE.marriage });
      }
    }
  }

  // THE RETAINER'S LINE. The reason the plate exists.
  const kin = opts.kin;
  if (kin && kin.sponsorId && byId.has(kin.sponsorId)) {
    const d = DEGREE_BY_ID[kin.degree];
    const id = 'kinsman';
    nodes.push({
      id,
      name: opts.kinsmanName || 'your footman',
      generation: (genOf.get(kin.sponsorId) | 0) + (d && d.closeness >= 4 ? 0 : 1),
      power: 0,
      you: false,
      dead: !!opts.kinsmanDead,
      retainer: true,
      job: opts.kinsmanJob || null,
    });
    edges.push({
      from: kin.sponsorId, to: id, kind: EDGE.kinship,
      note: d ? d.name : 'kin',
      severed: !!kin.bloodClaim,
    });
  }

  // Tiers, oldest first, and a stable column order inside each so the diagram
  // does not reshuffle itself between frames.
  const tiers = [];
  for (const n of nodes) {
    (tiers[n.generation] || (tiers[n.generation] = [])).push(n);
  }
  for (let i = 0; i < tiers.length; i++) {
    if (!tiers[i]) { tiers[i] = []; continue; }
    tiers[i].sort((a, b) => b.power - a.power || a.name.localeCompare(b.name));
    tiers[i].forEach((n, k) => { n.column = k; });
  }

  return { nodes, edges, tiers, generations: tiers.length };
}

/** Every house descended from this one, however far down. */
export function descendantsOf(tree, id, guard = 0) {
  if (!tree || guard > 12) return [];
  const kids = tree.edges
    .filter((e) => e.from === id && (e.kind === EDGE.descent || e.kind === EDGE.adoption))
    .map((e) => e.to);
  const out = [...kids];
  for (const k of kids) out.push(...descendantsOf(tree, k, guard + 1));
  return [...new Set(out)];
}

/**
 * The shortest chain of blood between two houses, or null.
 *
 * This is the question the PRECEDENT road actually asks — *may this house
 * claim from that one* — and the plate answers it by drawing it.
 */
export function bloodBetween(tree, a, b) {
  if (!tree || a === b) return null;
  const adj = new Map();
  for (const e of tree.edges) {
    if (e.kind === EDGE.marriage) continue;        // affinity is not descent
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from).push(e.to);
    adj.get(e.to).push(e.from);
  }
  const seen = new Set([a]);
  let edge = [[a]];
  while (edge.length) {
    const next = [];
    for (const path of edge) {
      const head = path[path.length - 1];
      for (const n of (adj.get(head) || [])) {
        if (seen.has(n)) continue;
        const grown = path.concat(n);
        if (n === b) return grown;
        seen.add(n);
        next.push(grown);
      }
    }
    edge = next;
  }
  return null;
}

/** One sentence about the tree, for a reader who does not read diagrams. */
export function lineageLine(tree, youId) {
  if (!tree || !tree.nodes.length) return 'No descent has been recorded yet.';
  const gens = tree.generations;
  const houses = tree.nodes.filter((n) => !n.retainer).length;
  const kinEdge = tree.edges.find((e) => e.kind === EDGE.kinship);
  const bits = [`${houses} house${houses === 1 ? '' : 's'} over ${gens} generation${gens === 1 ? '' : 's'}`];
  if (youId) {
    const cousins = tree.nodes.filter((n) => !n.retainer && n.id !== youId
      && bloodBetween(tree, youId, n.id)).length;
    bits.push(cousins
      ? `${cousins} of them share blood with you`
      : 'and not one of them shares blood with you');
  }
  if (kinEdge) {
    bits.push(kinEdge.severed
      ? 'the dotted line is severed'
      : `the dotted line is your ${kinEdge.note}`);
  }
  return `${bits.join('; ')}.`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  const field = [
    { id: 'old', name: 'The Elder Chapter', power: 20, generation: 0 },
    { id: 'a', name: 'Dunhallow', power: 16, parentId: 'old' },
    { id: 'b', name: 'Mournhold', power: 12, parentId: 'old' },
    { id: 'you', name: 'Your House', power: 9, parentId: 'a', you: true },
    { id: 'w', name: 'Wold', power: 7, spouseId: 'b' },
    { id: 'ad', name: 'Kettle', power: 4, adoptedById: 'b' },
  ];
  const tree = buildTree(field);

  if (tree.nodes.length !== 6) problems.push(`${tree.nodes.length} nodes, wanted 6`);
  if (tree.generations !== 3) problems.push(`${tree.generations} generations, wanted 3`);

  // ONE EDGE PER MARRIAGE, not two.
  const marriages = tree.edges.filter((e) => e.kind === EDGE.marriage);
  if (marriages.length !== 1) problems.push(`a marriage drew ${marriages.length} edges`);

  // ADOPTION IS DESCENT FOR THE PURPOSES OF A CLAIM, and drawn differently.
  const kids = descendantsOf(tree, 'b');
  if (kids.indexOf('ad') < 0) problems.push('an adopted house is not counted a descendant');
  if (!tree.edges.some((e) => e.kind === EDGE.adoption)) problems.push('adoption drew no edge');

  // BLOOD IS FINDABLE, AND AFFINITY IS NOT BLOOD.
  if (!bloodBetween(tree, 'you', 'b')) problems.push('two cousins have no blood between them');
  if (bloodBetween(tree, 'you', 'w')) problems.push('a marriage was counted as descent');
  if (bloodBetween(tree, 'you', 'you')) problems.push('a house is its own cousin');
  if (bloodBetween(tree, 'you', 'nobody')) problems.push('blood was found to a house that is not there');

  // A CYCLIC SAVE MUST DRAW BADLY, NEVER HANG.
  const cyc = buildTree([
    { id: 'x', name: 'X', parentId: 'y' },
    { id: 'y', name: 'Y', parentId: 'x' },
  ]);
  if (!cyc.nodes.length) problems.push('a cyclic tree produced nothing at all');
  if (descendantsOf(cyc, 'x').length > 4) problems.push('a cyclic tree ran away');

  // THE RETAINER'S LINE IS THE POINT OF THE PLATE.
  const kin = { degree: 'nephew', sponsorId: 'a', sponsorName: 'Dunhallow', bloodClaim: false };
  const withKin = buildTree(field, { kin, kinsmanName: 'Wat' });
  const dotted = withKin.edges.find((e) => e.kind === EDGE.kinship);
  if (!dotted) problems.push('the kinsman has no line to his house');
  else {
    if (dotted.from !== 'a') problems.push('the kinsman is hung off the wrong house');
    if (dotted.note !== 'nephew') problems.push('the line does not say what the degree is');
    if (dotted.severed) problems.push('an unbroken line was drawn severed');
  }
  if (!withKin.nodes.some((n) => n.retainer && n.name === 'Wat')) {
    problems.push('the kinsman is not on the tree by name');
  }

  // AND A BLOOD CLAIM SEVERS IT VISIBLY.
  const cut = buildTree(field, { kin: { ...kin, bloodClaim: true }, kinsmanName: 'Wat' });
  if (!cut.edges.find((e) => e.kind === EDGE.kinship).severed) {
    problems.push('a blood claim did not sever the line on the diagram');
  }

  // COLUMNS ARE ASSIGNED AND STABLE.
  if (tree.tiers.some((t) => t.some((n) => typeof n.column !== 'number'))) {
    problems.push('a node has no column and cannot be drawn');
  }
  const again = buildTree(field);
  if (JSON.stringify(again.tiers) !== JSON.stringify(tree.tiers)) {
    problems.push('the tree reshuffles between frames');
  }

  // THE SENTENCE FOR PEOPLE WHO DO NOT READ DIAGRAMS.
  const line = lineageLine(tree, 'you');
  if (!/house/.test(line) || !/generation/.test(line)) problems.push(`weak lineage line: ${line}`);
  if (!/dotted/.test(lineageLine(withKin, 'you'))) problems.push('the line does not mention the kinsman');
  if (lineageLine(buildTree([]), 'you') !== 'No descent has been recorded yet.') {
    problems.push('an empty tree did not say so plainly');
  }

  // THE PLATE IS A LATE ADDITION, like every other menu in the bar.
  if (LINEAGE_AT !== RUNG.assize) problems.push('the lineage plate arrives at the wrong rung');

  return problems;
}
