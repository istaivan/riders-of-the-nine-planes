// ============================================================================
// THE FAMILY — v11.46. The heirs marry, and the line goes on.
//
// Douglas, 2026-10-20: heirs are "immediate retainers that are like 16 years
// old and then they would themselves get married and have kids within 10
// years". 11.44 brought the heirs; this brings what they do next.
//
// ── THE FAMILY CLOCK (Douglas chose it, 2026-10-21) ─────────────────────────
// The calendar's year is 360 days, and a run lives a year or two of it, so
// nothing generational could happen on it. The house reckons its own years
// on the clock its heirs already arrive on: a FAMILY YEAR is FAMILY_YEAR
// board seasons (heirs.HEIR_EVERY, one tickStores each). Ages on the family
// page and in the tree are family years; the HUD's date is still the world's
// calendar. The rider's own children still ride in at sixteen from fosterage
// (11.44, Douglas: "immediate retainers"); the HEIRS' children are born here
// and grow on the family clock, coming of age at sixteen family years.
//
// ── WHAT IS HERE ──────────────────────────────────────────────────────────
//   familyAge        a person's age in family years
//   heirWedsNow      an heir weds between 18 and 25 (within ten years of
//                    riding in at sixteen), at an age fixed by their own hash
//   wedHeir          the heir's marriage, to a house's lord or lady, or its
//                    prince or princess (heirs.spouseOf, the rider's own rule)
//   tickHeirMatch    the heir's marriage counts its seasons; children come at
//                    issue (marriage.ISSUE_AT) and one a family year after
//   makeChild        a child of the house, born at age 0
//   comesOfAge       sixteen family years: the child rides as an heir
//   comradeFor       THE COMRADE ROAD — a companion of long service beside an
//                    unmarried rider (Douglas: "working relationships that
//                    blossom into marriages")
//   carriedMatch     an heir who takes up the house brings their marriage
//   familyTree       the tree's layout: generations as rows, each person a
//                    card, each couple side by side, every subtree as wide as
//                    it needs (the page scrolls sideways; it never crowds)
//
// PURE. No game object; every draw is a hash of its inputs.
// ============================================================================

import { HEIR_EVERY, COMES_OF_AGE, spouseOf, makeHeir } from './heirs.js';
import { ISSUE_AT } from './marriage.js';

export const FAMILY_YEAR = HEIR_EVERY;   // board seasons in a family year
export const WED_FROM = 18;              // an heir weds no younger than this
export const WED_SPAN = 8;               // ... and by WED_FROM + WED_SPAN - 1 (25): within ten years of sixteen
export const CHILD_MAX = 3;              // children of one heir's marriage
export const COMRADE_AT = 10;            // planes served beside the rider before a comrade may be wed

// THE HOUSE'S RECKONING. A date is one integer, the house-season (hs): the
// epoch year times FAMILY_YEAR plus the seasons since. FAMILY_YEAR is four,
// so the season of the year is the calendar's own four (thaw, grass,
// harvest, frost).
export const SEASON_WORDS = ['Thaw', 'Grass', 'Harvest', 'Frost'];
export function hsOf(epochYear, seasons) { return (epochYear | 0) * FAMILY_YEAR + (seasons | 0); }
export function yearOfHs(hs) { return Math.floor(hs / FAMILY_YEAR); }
export function hsText(hs) {
  if (hs == null || !Number.isFinite(hs)) return '?';
  return `${SEASON_WORDS[((hs % FAMILY_YEAR) + FAMILY_YEAR) % FAMILY_YEAR]} ${yearOfHs(hs)}`;
}
/** A seeded birth (or founding) `minYears` to `minYears + spanYears - 1` years before `epochHs`. */
export function seededBirthHs(epochHs, key, minYears, spanYears) {
  const h = hashOf(key);
  return epochHs - (minYears + (h % Math.max(1, spanYears))) * FAMILY_YEAR - ((h >>> 8) % FAMILY_YEAR);
}

export function hashOf(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

/** Age in family years. An heir starts at sixteen, a child of an heir at nought. */
export function familyAge(p) {
  if (!p) return 0;
  const start = p.ageAtStart != null ? p.ageAtStart | 0 : COMES_OF_AGE;
  return start + Math.floor(Math.max(0, p.familySeasons | 0) / FAMILY_YEAR);
}

/** A season passes for one person of the house. */
export function tickPerson(p) {
  if (p && p.alive !== false) p.familySeasons = (p.familySeasons | 0) + 1;
  return p;
}

/** The age, in family years, this heir will wed at: their own, fixed by their id. */
export function wedAgeOf(p) {
  return WED_FROM + (hashOf(`wed:${(p && p.id) || ''}`) % WED_SPAN);
}

export function heirWedsNow(p) {
  return !!(p && p.heir && p.alive !== false && (p.hp == null || p.hp > 0) && !p.match && familyAge(p) >= wedAgeOf(p));
}

/** The house an heir marries into: a living house with ground, chosen by the heir's own hash. */
export function houseForHeir(lords, p) {
  const pool = (lords || []).filter((l) => l && !l.isPlayer && !l.beaten && !l.ruined && l.holdings && (((l.holdings.size != null ? l.holdings.size : l.holdings.length) | 0) > 0))
    .slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (!pool.length) {
    // V1194_HEIR_MARRIAGE_RECONCILE: fallback marcher lineage if all Great Houses are ruined or unseated
    const marcherHouses = [
      { id: 'marcher-amber', name: 'House of the Amber March', power: 8, holdings: new Set([1]) },
      { id: 'marcher-rime', name: 'House of the Rime Skerry', power: 7, holdings: new Set([1]) },
      { id: 'marcher-verdure', name: 'House of the Verdant Dale', power: 9, holdings: new Set([1]) },
      { id: 'marcher-umbra', name: 'House of the Shadow Fold', power: 8, holdings: new Set([1]) },
      { id: 'marcher-aether', name: 'House of the High Spire', power: 10, holdings: new Set([1]) },
    ];
    return marcherHouses[hashOf(`fallback:${p ? p.id : ''}`) % marcherHouses.length];
  }
  return pool[hashOf(`house:${p.id}`) % pool.length];
}

/** The heir's own marriage. The spouse follows the rider's rule (heirs.spouseOf). */
export function wedHeir(p, house, turn) {
  if (!p || !house) return null;
  const spouse = spouseOf(house, hashOf(`spouse:${p.id}`), p.sex);
  p.match = {
    houseId: house.id, houseName: house.name || 'a house', spouse,
    seasons: 0, children: 0, weddedAt: familyAge(p), turn: turn | 0,
  };
  return p.match;
}

/** How many children an heir's marriage has earned by now. */
export function childrenDue(match) {
  if (!match || match.widowed) return 0;
  const s = match.seasons | 0;
  if (s < ISSUE_AT) return 0;
  return Math.min(CHILD_MAX, 1 + Math.floor((s - ISSUE_AT) / FAMILY_YEAR));
}

/** A season of the heir's marriage. Returns how many children are due now. */
export function tickHeirMatch(p) {
  if (!p || !p.match || p.match.widowed) return 0;
  p.match.seasons = (p.match.seasons | 0) + 1;
  return Math.max(0, childrenDue(p.match) - (p.match.children | 0));
}

/**
 * A child of an heir, born now at age nought. The name and sex come from
 * heirs.makeHeir's own draw for this child, so the names are the house's.
 */
export function makeChild(parent, n, day) {
  const seed = hashOf(`child:${parent.id}:${n}`);
  const pick = makeHeir(n, seed, { name: parent.match ? parent.match.houseName : null });
  return {
    id: `child-${parent.id}-${n}`, name: pick.name, given: pick.name, sex: pick.sex,
    parentId: parent.id, parentName: parent.name, otherParent: parent.match && parent.match.spouse ? parent.match.spouse.given : null,
    otherHouse: parent.match ? parent.match.houseName : null, otherHouseId: parent.match ? parent.match.houseId : null,
    birthOrder: n | 0, generation: ((parent.generation | 0) || 1) + 1,
    familySeasons: 0, ageAtStart: 0, bornDay: day | 0, alive: true, child: true,
  };
}

export function comesOfAge(child) { return !!(child && child.alive !== false && familyAge(child) >= COMES_OF_AGE); }

/**
 * THE COMRADE ROAD. The companion an unmarried rider may wed: alive, in the
 * company, not of the blood, of the other sex (the convention heirs.spouseOf
 * keeps), with COMRADE_AT planes served. The longest-serving first.
 */
export function comradeFor(party, riderSex) {
  const want = riderSex === 'f' ? 'm' : 'f';
  return (party || []).filter((c) => c && c.alive !== false && (c.hp == null || c.hp > 0) && !c.heir && !c.child
    && c.sex === want && (c.planesServed | 0) >= COMRADE_AT)
    .sort((a, b) => ((b.planesServed | 0) - (a.planesServed | 0)) || String(a.id).localeCompare(String(b.id)))[0] || null;
}

/** The marriage a comrade makes: no house, no dowry, the same issue as any marriage. */
export function comradeMatch(c) {
  return {
    houseId: null, houseName: 'the company', comrade: true, companionId: c.id,
    dowry: { parcels: 0, children: [], coin: 0 }, lift: 0, seasons: 0, issue: false, widowed: false, returned: false,
    spouse: { given: c.name, sex: c.sex, kind: `your comrade of ${c.planesServed | 0} planes, who rides beside you`, houseName: 'the company', companionId: c.id },
  };
}

/**
 * An heir who takes up the house brings their own marriage: it becomes the
 * rider's, its seasons kept. `heirsBorn` is set to what the clock already owes
 * so that no sixteen-year-olds arrive at once; the heir's own children are
 * the new rider's children, still growing.
 */
export function carriedMatch(heir, heirsDueFn) {
  const m = heir && heir.match;
  if (!m || m.widowed) return null;
  const out = {
    houseId: m.houseId, houseName: m.houseName, spouse: m.spouse,
    dowry: { parcels: 0, children: [], coin: 0 }, lift: 0,
    seasons: m.seasons | 0, issue: (m.children | 0) > 0 || (m.seasons | 0) >= ISSUE_AT,
    widowed: false, returned: false, carried: true, heirLine: `carried-${heir.id}`,
  };
  out.heirsBorn = typeof heirsDueFn === 'function' ? heirsDueFn(out) : 0;
  return out;
}

// ---------------------------------------------------------------------------
// THE TREE — generations as rows, couples side by side, children beneath.
// ---------------------------------------------------------------------------

/**
 * Lay out the family. `heads` are the former riders, oldest first, each
 * { name, spouse }; `rider` the living one { name, sex, spouse }; `heirs` the
 * heirs of the body (party and muster) with `generation` and, for a child of
 * an heir who came of age, `parentId`; `children` the heirs' children not yet
 * of age. Returns { nodes, links, width, gens } where each node has
 * { id, name, kind, gen, slot (left edge, in card slots), span (1, or 2 with
 * a spouse), person } and each link { from, to }. A subtree is as wide as
 * its widest generation: the tree never squeezes; the page scrolls instead.
 */
export function familyTree({ heads = [], rider = null, heirs = [], children = [] } = {}) {
  const nodes = new Map();
  const add = (n) => { nodes.set(n.id, n); return n; };
  heads.forEach((h, i) => add({ id: `head-${i}`, name: h.name, kind: 'head', gen: i, parent: i ? `head-${i - 1}` : null, spouse: h.spouse || null, person: h }));
  const riderGen = heads.length;
  if (rider) add({ id: 'rider', name: rider.name, kind: 'rider', gen: riderGen, parent: riderGen ? `head-${riderGen - 1}` : null, spouse: rider.spouse || null, person: rider });
  const headOf = (gen) => (gen === riderGen ? 'rider' : gen >= 0 && gen < riderGen ? `head-${gen}` : 'rider');
  for (const p of heirs) {
    if (!p) continue;
    const gen = p.generation != null ? p.generation | 0 : riderGen + 1;
    add({ id: p.id, name: p.name, kind: 'heir', gen, parent: p.parentId || headOf(gen - 1), spouse: p.match ? p.match.spouse : null, person: p });
  }
  for (const c of children) {
    if (!c) continue;
    add({ id: c.id, name: c.name, kind: 'child', gen: c.generation | 0, parent: c.parentId, spouse: null, person: c });
  }
  // parents that are not on the roll (a fallen heir's child): hang them from the rider
  for (const n of nodes.values()) if (n.parent && !nodes.has(n.parent)) n.parent = rider ? 'rider' : null;
  // ONE HOME, REFERENCES ELSEWHERE: a spouse who is also someone on this
  // tree (a cousin marriage) is drawn in full under their own parents; beside
  // the partner they are a reference card (`spouseRef`), never a second entry.
  for (const n of nodes.values()) {
    const sid = n.spouse && (n.spouse.personId || n.spouse.companionId);
    if (sid && nodes.has(sid)) n.spouseRef = sid;
  }
  const order = (a, b) => ((a.person && a.person.bornDay != null ? a.person.bornDay : 0) - (b.person && b.person.bornDay != null ? b.person.bornDay : 0))
    || ((a.person && a.person.birthOrder) | 0) - ((b.person && b.person.birthOrder) | 0) || String(a.id).localeCompare(String(b.id));
  const laid = tidyLayout({
    items: [...nodes.values()], idOf: (n) => n.id, parentOf: (n) => n.parent,
    spanOf: (n) => (n.spouse ? 2 : 1), order, rowOf: (n) => n.gen | 0,
  });
  for (const n of nodes.values()) { n.slot = laid.slot.get(n.id); n.span = n.spouse ? 2 : 1; }
  const cursor = laid.width;
  const links = [...nodes.values()].filter((n) => n.parent).map((n) => ({ from: n.parent, to: n.id }));
  const gens = 1 + Math.max(0, ...[...nodes.values()].map((n) => n.gen | 0));
  return { nodes: [...nodes.values()], links, width: cursor, gens };
}


/**
 * THE ONE LAYOUT for every tree on the LINEAGE plate: the family's and the
 * houses'. A tidy tree in the Reingold–Tilford line (1981; Walker's n-ary
 * form, with Buchheim, Jünger and Leipert's 2002 correction to its running
 * time), by CONTOURS rather than blocks:
 *
 *   - each subtree keeps, for every ROW it reaches, its leftmost and
 *     rightmost occupied slot (its contour);
 *   - siblings are laid left to right, and each is shifted right only as far
 *     as the contours of the siblings before it demand, row by row, so a
 *     narrow subtree tucks in under a wide neighbour's empty rows;
 *   - a parent is centred over its first and last child.
 *
 * Rows are ABSOLUTE (`rowOf`), not depth below the root, because a house's
 * generation is not always its parent's plus one (your footman's kinsman can
 * stand on the sponsor's own row); the contour compares the rows the cards
 * are actually drawn on, so no two cards on one row can overlap.
 *
 * The plate never squeezes a tree to fit: it scrolls sideways. Together with
 * ONE HOME, REFERENCES ELSEWHERE (every cross-branch marriage is a reference
 * card beside the partner, see houseSlots/familyTree) the drawing is a
 * forest, and a tidy forest has NO crossings by construction — the
 * NP-hard crossing problem of general layered drawings (Garey and Johnson
 * 1983) is avoided, not attacked. selfCheck proves it on random forests.
 *
 * Simple O(n · rows) contour merge: these trees are tens to a few hundred
 * cards, where the linear-time threading of Buchheim et al. buys nothing.
 * Cycles in `parentOf` are cut, so a malformed save draws badly, never hangs.
 * Returns { slot: Map(id -> left edge, in slots), width }.
 */
export function tidyLayout({ items = [], idOf = (x) => x.id, parentOf = () => null, spanOf = () => 1, order = () => 0, rowOf = null } = {}) {
  const byId = new Map(items.map((x) => [idOf(x), x]));
  const kids = new Map(items.map((x) => [idOf(x), []]));
  const parentFor = new Map();
  for (const x of items) {
    let p = parentOf(x);
    let up = p, guard = 0;
    while (up != null && byId.has(up) && guard++ < 64) { if (up === idOf(x)) { p = null; break; } up = parentOf(byId.get(up)); }
    if (p != null && byId.has(p) && p !== idOf(x)) { parentFor.set(idOf(x), p); kids.get(p).push(x); }
  }
  for (const list of kids.values()) list.sort(order);
  // rows: given, or depth below the root
  const row = new Map();
  const depth = (x, g = 0) => {
    const id = idOf(x);
    if (row.has(id)) return row.get(id);
    const p = parentFor.get(id);
    const r = rowOf ? (rowOf(x) | 0) : (p != null && g < 64 ? depth(byId.get(p), g + 1) + 1 : 0);
    row.set(id, r);
    return r;
  };
  for (const x of items) depth(x);

  // A laid subtree: `rel` = Map(id -> centre relative to the subtree's root
  // centre), `contour` = Map(row -> [left, right]) in the same frame.
  const merge = (into, from, dx) => {
    for (const [r, [l, h]] of from) {
      const had = into.get(r);
      if (!had) into.set(r, [l + dx, h + dx]);
      else into.set(r, [Math.min(had[0], l + dx), Math.max(had[1], h + dx)]);
    }
  };
  const lay = (x, g = 0) => {
    const id = idOf(x);
    const half = spanOf(x) / 2;
    const ks = g < 64 ? kids.get(id) : [];
    const rel = new Map();
    const contour = new Map();
    if (!ks.length) {
      rel.set(id, 0);
      contour.set(row.get(id), [-half, half]);
      return { rel, contour };
    }
    // pack the children left to right against the merged contour so far
    const placed = [];
    const front = new Map();
    for (const k of ks) {
      const sub = lay(k, g + 1);
      let dx = 0;
      if (placed.length) {
        dx = -Infinity;
        for (const [r, [l]] of sub.contour) {
          const f = front.get(r);
          if (f) dx = Math.max(dx, f[1] - l);
        }
        if (dx === -Infinity) dx = placed[placed.length - 1].dx;   // no shared row: may stand at the same place
      }
      placed.push({ k, sub, dx });
      merge(front, sub.contour, dx);
    }
    // the parent centred over its first and last child
    const mid = (placed[0].dx + placed[placed.length - 1].dx) / 2;
    for (const p of placed) for (const [cid, c] of p.sub.rel) rel.set(cid, c + p.dx - mid);
    merge(contour, front, -mid);
    rel.set(id, 0);
    // the parent's own card, on its own row (which may be a child's row too)
    const own = contour.get(row.get(id));
    if (!own) contour.set(row.get(id), [-half, half]);
    else if (own[0] < half && own[1] > -half) {
      // a child stands on the parent's own row and under its card: move the
      // children clear to the right of the parent (rare: a same-row kinsman)
      const push = half - own[0];
      for (const p of placed) for (const [cid] of p.sub.rel) rel.set(cid, rel.get(cid) + push);
      const moved = new Map();
      merge(moved, contour, push);
      contour.clear();
      for (const [r, v] of moved) contour.set(r, v);
      const o2 = contour.get(row.get(id));
      contour.set(row.get(id), [Math.min(o2[0], -half), Math.max(o2[1], half)]);
    } else contour.set(row.get(id), [Math.min(own[0], -half), Math.max(own[1], half)]);
    return { rel, contour };
  };

  // the roots, packed against each other the same way
  const centre = new Map();
  const front = new Map();
  let lastDx = 0, first = true;
  for (const r of items.filter((x) => !parentFor.has(idOf(x))).sort(order)) {
    const sub = lay(r);
    let dx = 0;
    if (!first) {
      dx = -Infinity;
      for (const [rr, [l]] of sub.contour) { const f = front.get(rr); if (f) dx = Math.max(dx, f[1] - l); }
      if (dx === -Infinity) dx = lastDx;
    }
    first = false;
    lastDx = dx;
    for (const [id, c] of sub.rel) centre.set(id, c + dx);
    merge(front, sub.contour, dx);
  }
  let lo = Infinity, hi = -Infinity;
  for (const [, [l, h]] of front) { lo = Math.min(lo, l); hi = Math.max(hi, h); }
  if (!Number.isFinite(lo)) { lo = 0; hi = 0; }
  const slot = new Map();
  for (const x of items) slot.set(idOf(x), centre.get(idOf(x)) - spanOf(x) / 2 - lo);
  return { slot, width: hi - lo, row };
}

/**
 * The houses' tree (lineage.js buildTree) laid out by tidyLayout: each house
 * beneath the house it descends from (or was adopted into, or, for your
 * footman, the house that sponsors them); roots by power. Sets `n.slot` on
 * every node and returns the width in slots.
 */
export function houseSlots(tree, opts = {}) {
  if (!tree || !tree.nodes) return 0;
  const parent = new Map();
  for (const e of tree.edges || []) {
    if (e.kind === 'marriage') continue;
    const rank = e.kind === 'descent' ? 0 : e.kind === 'adoption' ? 1 : 2;
    const had = parent.get(e.to);
    if (!had || rank < had.rank) parent.set(e.to, { id: e.from, rank });
  }
  // ONE HOME, REFERENCES ELSEWHERE. A house stands once, beneath the house
  // it descends from. A marriage (lineage.js keeps one edge per couple,
  // from -> to) puts a REFERENCE card of `to` beside `from`, joined by a short
  // double line, instead of a line across the whole diagram.
  const refsBeside = new Map();
  for (const e of tree.edges || []) {
    if (e.kind !== 'marriage') continue;
    if (!refsBeside.has(e.from)) refsBeside.set(e.from, []);
    refsBeside.get(e.from).push(e.to);
  }
  const parentOf = (n) => (parent.get(n.id) || {}).id || null;
  const spanOf = (n) => 1 + (refsBeside.get(n.id) || []).length;
  const order = (a, b) => ((b.power | 0) - (a.power | 0)) || String(a.name || '').localeCompare(String(b.name || ''));
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const rowsPer = 1 + Math.max(0, ...tree.nodes.map((n) => n.generation | 0));
  tree.rowsPer = rowsPer;
  tree.bands = 1;
  for (const n of tree.nodes) n.band = 0;
  let laid;
  const bandsWanted = Math.max(1, opts.bands | 0);
  if (bandsWanted <= 1) {
    laid = tidyLayout({ items: tree.nodes, idOf: (n) => n.id, parentOf, spanOf, rowOf: (n) => n.generation | 0, order });
  } else {
    // SHELVES: each house's descent is its own block (laid by tidyLayout);
    // blocks are packed left to right into bands no wider than `target`, so
    // a board of many founders wraps into rows instead of one endless line.
    // Within a band every block is a tidy tree side by side: still a forest,
    // still no crossings, no overlaps.
    const rootOf = (n) => { let q = n, guard = 0; while (parentOf(q) && byId.has(parentOf(q)) && guard++ < 64) q = byId.get(parentOf(q)); return q; };
    const groups = new Map();
    for (const n of tree.nodes) { const r = rootOf(n); if (!groups.has(r.id)) groups.set(r.id, { root: r, items: [] }); groups.get(r.id).items.push(n); }
    const blocks = [...groups.values()].sort((a, b) => order(a.root, b.root)).map((gp) => {
      const L = tidyLayout({ items: gp.items, idOf: (n) => n.id, parentOf, spanOf, rowOf: (n) => n.generation | 0, order });
      return { items: gp.items, slot: L.slot, width: L.width };
    });
    const total = blocks.reduce((t, b) => t + b.width, 0);
    const target = Math.max(Math.max(0, ...blocks.map((b) => b.width)), Math.ceil(total / bandsWanted));
    const slot = new Map();
    let band = 0, x = 0, widest = 0;
    for (const b of blocks) {
      if (x > 0 && x + b.width > target + 1e-9) { band++; x = 0; }
      for (const n of b.items) { slot.set(n.id, x + b.slot.get(n.id)); n.band = band; }
      x += b.width;
      widest = Math.max(widest, x);
    }
    tree.bands = band + 1;
    laid = { slot, width: widest };
  }
  tree.refs = [];
  for (const n of tree.nodes) {
    n.slot = laid.slot.get(n.id) || 0;
    (refsBeside.get(n.id) || []).forEach((to, i) => {
      const home = byId.get(to);
      if (home) tree.refs.push({ id: `ref-${to}-by-${n.id}`, of: to, beside: n.id, slot: n.slot + 1 + i, generation: n.generation, band: n.band | 0, home });
    });
  }
  tree.width = laid.width;
  return laid.width;
}

// ---------------------------------------------------------------------------
// SAVE
// ---------------------------------------------------------------------------

export function serializeChildren(list) { return (list || []).filter(Boolean).map((c) => ({ ...c })); }
export function restoreChildren(raw) { return Array.isArray(raw) ? raw.filter((c) => c && c.id).map((c) => ({ ...c })) : []; }

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const heir = { id: 'heir-x-1', name: 'Bran', sex: 'm', heir: true, alive: true, hp: 30, generation: 1, familySeasons: 0 };
  if (familyAge(heir) !== COMES_OF_AGE) problems.push('an heir does not start at sixteen');
  const at = wedAgeOf(heir);
  if (at < WED_FROM || at > WED_FROM + WED_SPAN - 1) problems.push('an heir weds outside eighteen to twenty-five');
  let n = 0;
  while (!heirWedsNow(heir) && n++ < 400) tickPerson(heir);
  if (familyAge(heir) !== at) problems.push(`the heir wed at ${familyAge(heir)}, not ${at}`);
  if ((at - COMES_OF_AGE) > 10) problems.push('an heir does not wed within ten years of riding in');
  const lords = [{ id: 'b', name: 'House B', power: 20, holdings: new Set(['x']) }, { id: 'a', name: 'House A', power: 3, holdings: new Set(['y']) }];
  const house = houseForHeir(lords, heir);
  wedHeir(heir, house, 1);
  if (!heir.match || !heir.match.spouse || heir.match.spouse.sex !== 'f') problems.push('the heir\'s spouse is not a person of the other sex');
  let born = 0;
  const season = () => { const k = tickHeirMatch(heir); heir.match.children += k; born += k; };   // the caller books what is due, as the game does
  for (let s = 0; s < ISSUE_AT - 1; s++) season();
  if (born) problems.push('a child before issue');
  season();
  if (born !== 1) problems.push('no child at issue');
  for (let s = 0; s < 100; s++) season();
  if (born !== CHILD_MAX) problems.push('children past the cap');
  const child = makeChild(heir, 1, 500);
  if (familyAge(child) !== 0 || child.parentId !== heir.id || child.generation !== 2) problems.push('a child is not born at nought to its parent');
  for (let s = 0; s < COMES_OF_AGE * FAMILY_YEAR - 1; s++) tickPerson(child);
  if (comesOfAge(child)) problems.push('a child came of age early');
  tickPerson(child);
  if (!comesOfAge(child)) problems.push('a child did not come of age at sixteen family years');
  const party = [{ id: 'c1', sex: 'f', planesServed: 12, alive: true }, { id: 'c2', sex: 'f', planesServed: 9, alive: true }, { id: 'c3', sex: 'm', planesServed: 30, alive: true }];
  if ((comradeFor(party, 'm') || {}).id !== 'c1') problems.push('the comrade road chose the wrong companion');
  if (comradeFor(party, 'f') && comradeFor(party, 'f').id !== 'c3') problems.push('the comrade road chose the wrong companion for a woman');
  heir.match.children = 2;
  const cm = carriedMatch(heir, () => 7);
  if (!cm || !cm.issue || cm.heirsBorn !== 7 || cm.houseName !== heir.match.houseName) problems.push('the carried marriage lost its issue or its house');
  // the tree: two heads, a rider and spouse, three heirs, one married with two children
  const t = familyTree({
    heads: [{ name: 'Old' }, { name: 'Mid', spouse: { given: 'S' } }],
    rider: { name: 'Now', spouse: { given: 'W' } },
    heirs: [{ id: 'h1', name: 'A', generation: 3, bornDay: 1, match: { spouse: { given: 'Z' } } }, { id: 'h2', name: 'B', generation: 3, bornDay: 2 }, { id: 'h3', name: 'C', generation: 3, bornDay: 3 }],
    children: [{ id: 'k1', name: 'K', parentId: 'h1', generation: 4, bornDay: 9 }, { id: 'k2', name: 'L', parentId: 'h1', generation: 4, bornDay: 10 }],
  });
  const byId = Object.fromEntries(t.nodes.map((x) => [x.id, x]));
  if (t.gens !== 5 || t.width !== 4) problems.push(`the tree is ${t.gens} rows by ${t.width} slots, not 5 by 4`);
  const overlap = t.nodes.some((a) => t.nodes.some((b) => a !== b && a.gen === b.gen && a.slot < b.slot + b.span && b.slot < a.slot + a.span));
  if (overlap) problems.push('two cards overlap in one generation');
  if (byId.k1.slot < byId.h1.slot - 1 || byId.k2.slot > byId.h1.slot + 2) problems.push('the children are not beneath their parent');
  if (t.links.length !== 7) problems.push('the tree lost a line of descent');
  const ht = { nodes: [{ id: 'r', name: 'R', power: 9, generation: 0 }, { id: 'c1', name: 'C1', power: 1, generation: 1 }, { id: 'c2', name: 'C2', power: 5, generation: 1 }, { id: 'o', name: 'O', power: 3, generation: 0 }],
    edges: [{ from: 'r', to: 'c1', kind: 'descent' }, { from: 'r', to: 'c2', kind: 'descent' }, { from: 'r', to: 'o', kind: 'marriage' }] };
  const hw = houseSlots(ht);
  const R = ht.nodes[0], C1 = ht.nodes[1], C2 = ht.nodes[2];
  if (hw !== 3 || !(R.slot >= Math.min(C1.slot, C2.slot) && R.slot <= Math.max(C1.slot, C2.slot))) problems.push('a house does not stand over its cadets');
  if (ht.refs.length !== 1 || ht.refs[0].of !== 'o' || ht.refs[0].slot !== R.slot + 1) problems.push('a marriage did not put a reference card beside the partner');
  {   // shelves: forty founders and a few lines wrap into bands with no overlap in any band row
    const nodes = [];
    for (let i = 0; i < 40; i++) nodes.push({ id: 'f' + i, name: 'F' + i, power: 100 - i, generation: 0 });
    const edges = [];
    for (let i = 0; i < 6; i++) { nodes.push({ id: 'c' + i, name: 'C' + i, power: 1, generation: 1 }); edges.push({ from: 'f' + i, to: 'c' + i, kind: 'descent' }); }
    edges.push({ from: 'f7', to: 'f8', kind: 'marriage' });
    const shelf = { nodes, edges };
    const w = houseSlots(shelf, { bands: 5 });
    const clash = shelf.nodes.some((a) => shelf.nodes.some((b) => a !== b && a.band === b.band && a.generation === b.generation && a.slot < b.slot + 1 - 1e-9 && b.slot < a.slot + 1 - 1e-9))
      || (shelf.refs || []).some((r) => shelf.nodes.some((b) => b.band === r.band && b.generation === r.generation && r.slot < b.slot + 1 - 1e-9 && b.slot < r.slot + 1 - 1e-9));
    if (shelf.bands < 2 || shelf.bands > 6 || w > 12 || clash) problems.push(`shelves: ${shelf.bands} bands, ${w} wide, clash ${clash}`);
  }
  const cyc = tidyLayout({ items: [{ id: 'a', p: 'b' }, { id: 'b', p: 'a' }], parentOf: (x) => x.p });
  if (cyc.width !== 2) problems.push('a cyclic descent did not draw as two roots');
  // THE STRESS TEST: 2,000 seeded random forests (up to 60 cards, spans 1-3,
  // some on a parent's own row). On every one: no two cards overlap on a row;
  // no two lines of descent cross (rows by depth); and compact: measured
  // 2026-10-21 at 69% of the old block layout's total width, never more than
  // a quarter slot wider on any one forest (Reingold–Tilford centres a parent
  // over its first and last child, not its whole subtree, which can cost a
  // fraction of a slot). The bound below is half a slot, and 80% in total.
  {
    let seed = 0x1145;
    const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
    let overlaps = 0, crossings = 0, wider = 0, sumC = 0, sumB = 0;
    for (let t = 0; t < 2000; t++) {
      const n = 2 + Math.floor(rnd() * 59);
      const items = [];
      for (let i = 0; i < n; i++) items.push({ id: 'n' + i, p: i && rnd() < 0.9 ? 'n' + Math.floor(rnd() * i) : null, span: 1 + Math.floor(rnd() * 3), same: rnd() < 0.05 });
      const by = new Map(items.map((x) => [x.id, x]));
      const depthOf = (x) => { let d = 0, q = x; while (q.p && d < 99) { q = by.get(q.p); d++; } return d; };
      const absolute = t % 4 === 3;   // every fourth forest: absolute rows with same-row kin
      const rowOf = absolute ? (x) => { let d = 0, q = x; while (q.p && d < 99) { d += q.same ? 0 : 1; q = by.get(q.p); } return d; } : null;
      const L = tidyLayout({ items, parentOf: (x) => x.p, spanOf: (x) => x.span, order: (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0), rowOf });
      const rowFor = (x) => (rowOf ? rowOf(x) : depthOf(x));
      const cards = items.map((x) => ({ x, l: L.slot.get(x.id), r: L.slot.get(x.id) + x.span, row: rowFor(x) }));
      for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
        const A = cards[i], B = cards[j];
        if (A.row === B.row && A.l < B.r - 1e-9 && B.l < A.r - 1e-9) overlaps++;
      }
      if (!absolute) {
        const seg = cards.filter((c) => c.x.p).map((c) => { const pc = cards.find((d) => d.x.id === c.x.p); return [(pc.l + pc.r) / 2, pc.row, (c.l + c.r) / 2, c.row, pc.x.id, c.x.id]; });
        const cross = (a, b) => {
          if (a[4] === b[4] || a[4] === b[5] || a[5] === b[4]) return false;   // lines sharing a person meet, they do not cross
          if (a[1] !== b[1]) return false;                                      // adjacent rows only: a tidy forest's lines span one row
          const d1 = a[0] - b[0], d2 = a[2] - b[2];
          return (d1 < -1e-9 && d2 > 1e-9) || (d1 > 1e-9 && d2 < -1e-9);
        };
        for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) if (cross(seg[i], seg[j])) crossings++;
        // the old block layout's width, for the compactness bound
        const kidsOf = (id) => items.filter((x) => x.p === id);
        const bw = (x) => Math.max(x.span, kidsOf(x.id).reduce((s2, k) => s2 + bw(k), 0));
        const block = items.filter((x) => !x.p).reduce((s2, r) => s2 + bw(r), 0);
        if (L.width > block + 0.5 + 1e-9) wider++;
        sumC += L.width; sumB += block;
      }
    }
    if (overlaps) problems.push(`the stress test found ${overlaps} overlapping card(s)`);
    if (crossings) problems.push(`the stress test found ${crossings} crossing line(s)`);
    if (wider) problems.push(`the contour layout was over half a slot wider than blocks on ${wider} forest(s)`);
    if (sumC > 0.8 * sumB) problems.push(`the contour layout is ${Math.round(100 * sumC / sumB)}% of blocks, not 80% or less`);
  }
  if (hsText(hsOf(431, 0)) !== 'Thaw 431' || hsText(hsOf(431, 7)) !== 'Frost 432') problems.push('the house reckoning dates wrongly');
  { const b = seededBirthHs(hsOf(412, 0), 'house:x', 20, 100); if (yearOfHs(b) < 412 - 120 || yearOfHs(b) > 412 - 20 || b <= 0) problems.push('a founder was born outside the century before the epoch, or before year one'); }
  return problems;
}

export default { tidyLayout, houseSlots, familyAge, tickPerson, heirWedsNow, wedHeir, tickHeirMatch, makeChild, comesOfAge, comradeFor, comradeMatch, carriedMatch, familyTree, selfCheck };
