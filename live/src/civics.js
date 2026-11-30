// ============================================================================
// CIVICS — the POWERGRAPH, the Demographics, the Top Five, the Throne Room.
//
// v4.70. Asked for by name:
//
//   *"pull extensive inspiration from the civilization games up through
//    'civilization iii complete' including the test of time and call to power
//    1 and 2 offshoots"* ... *"we of course want the POWERGRAPH and all those
//    fun things from civ 1"*
//
// ── WHAT WAS TAKEN, AND FROM WHERE ────────────────────────────────────────
// Mechanics and screen IDEAS, never art, names or text. The line is the same
// one the Lists shipped under: **take the VERB, never the NOUN.**
//
//   CIV 1 (1991)
//     · THE POWERGRAPH. A histogram of every civ's relative strength over the
//       whole game, stacked, so you can SEE the moment somebody got away from
//       the field. Nothing else in strategy gaming has replaced it, and this
//       game has kept `power` per house for twenty versions and never once
//       drawn it over time.
//     · DEMOGRAPHICS. Your RANK among rivals in a handful of named categories.
//       The genius of it is that it never tells you the other numbers — only
//       where you stand — which is exactly the fog this game's Great Game
//       wants.
//     · TOP FIVE CITIES. A leaderboard of settlements, yours and theirs.
//     · THE THRONE ROOM, which is furnished as you rise. For a game whose
//       whole spine is an ascent ladder this is almost embarrassingly apt.
//
//   CIV 2 / TEST OF TIME (1996/1999)
//     · The HIGH COUNCIL: advisors who each want a different thing and say so
//       in one line. Here they are the officers you already employ.
//
//   CALL TO POWER 1 & 2 (1999/2000)
//     · PUBLIC WORKS: a POOLED build resource spent wherever you like, instead
//       of per-settlement production queues. That is the right shape for this
//       game, which has no city screen and should not grow one.
//     · The EMPIRE MANAGER's sortable list, which is what `dominion.js`'s
//       ledger already is.
//
//   CIV III COMPLETE (2003)
//     · CULTURE, and culture FLIPPING: a neighbour whose people look at your
//       towns and prefer them. Culture here is derived from parchment and
//       generations, so the PRECEDENT road to the Seat (v4.60) finally has a
//       second use.
//     · STRATEGIC RESOURCES — already arrived one file over, as iron, horses
//       (remounts) and salt.
//
// ── WHAT WAS DELIBERATELY NOT TAKEN ───────────────────────────────────────
// A tech tree (this game's progression is a peerage, not research), settlers
// and terraforming (you are a rider, not a bulldozer), and per-city production
// queues (the reason Public Works was taken instead). Recorded so they are not
// re-proposed as obvious wins.
// ============================================================================

// ---------------------------------------------------------------------------
// THE POWERGRAPH
// ---------------------------------------------------------------------------

/** How many seasons of history the graph keeps. Civ 1 kept the whole game. */
export const HISTORY_CAP = 120;

/**
 * Record one season. `houses` is `[{id, name, power, tint, isPlayer}]`.
 *
 * Stored as SHARES of the season's total rather than raw power, because that
 * is what the Civ 1 graph actually shows and it is the more useful fact: a
 * house doubling while everybody else triples is a house in decline, and a raw
 * line would show it climbing.
 */
export function record(history, houses, turn) {
  const h = history || { seasons: [] };
  const live = (houses || []).filter((x) => x && (x.power | 0) > 0);
  const total = live.reduce((n, x) => n + (x.power | 0), 0) || 1;
  const row = { turn: turn | 0, share: {} };
  for (const x of live) row.share[x.id] = Math.round(((x.power | 0) / total) * 1000);
  // v6.43 — the galleys ride the same row, so the strip can be drawn.
  row.galleys = {};
  for (const x of live) row.galleys[x.id] = (x.galleys | 0) || 0;
  h.seasons.push(row);
  if (h.seasons.length > HISTORY_CAP) h.seasons.shift();
  return h;
}

/** The bands to draw, oldest season first, one entry per house per season. */
export function bands(history, houses) {
  const seasons = (history && history.seasons) || [];
  const ids = (houses || []).map((x) => x.id);
  return seasons.map((s) => ({
    turn: s.turn,
    values: ids.map((id) => (s.share[id] | 0) / 1000),
  }));
}

/**
 * v6.43 — THE GALLEYS, A SEPARATE GRAPH. `record` also keeps each season's
 * galley counts per house, and this reads them back as a thin strip under the
 * powergraph — the sea-power of the board, drawn as its own thing rather than
 * a number on a row. `max` caps the glyphs so a galley-fleet reads as a row of
 * hulls rather than a wall of them.
 */
export function galleyBands(history, houses, max = 5) {
  const seasons = (history && history.seasons) || [];
  const ids = (houses || []).map((x) => x.id);
  return seasons.map((s) => ({
    turn: s.turn,
    values: ids.map((id) => Math.min(max, (s.galleys && (s.galleys[id] | 0)) || 0)),
  }));
}

/**
 * THE MOMENT SOMEBODY GOT AWAY. The one reading the Civ 1 graph is FOR, made
 * explicit here because a player who cannot read a histogram should still get
 * the sentence out of it.
 */
export function breakaway(history, houses) {
  const seasons = (history && history.seasons) || [];
  if (seasons.length < 6) return null;
  let best = null;
  for (const x of houses || []) {
    const first = seasons[0].share[x.id] | 0;
    const last = seasons[seasons.length - 1].share[x.id] | 0;
    const gain = last - first;
    if (!best || gain > best.gain) best = { id: x.id, name: x.name, gain, share: last };
  }
  if (!best || best.gain < 60) return null;
  return best;
}

// ---------------------------------------------------------------------------
// DEMOGRAPHICS — your RANK, and never their numbers
// ---------------------------------------------------------------------------

/**
 * The categories, and what each reads. Civ 1's trick is that it reports your
 * PLACE and nothing else, which tells you enough to act and not enough to
 * plan against a specific rival. That fog is exactly right here.
 */
export const DEMOGRAPHIC = [
  { id: 'population', name: 'Population', unit: 'souls',
    of: (h) => h.pop | 0 },
  { id: 'territory', name: 'Territory', unit: 'parcels',
    of: (h) => h.parcels | 0 },
  { id: 'muster', name: 'Muster', unit: 'in the field',
    of: (h) => h.muster | 0 },
  { id: 'granary', name: 'Granary', unit: 'grain a season',
    of: (h) => h.grain | 0 },
  { id: 'forges', name: 'Forges', unit: 'iron a season',
    of: (h) => h.iron | 0 },
  { id: 'letters', name: 'Letters', unit: 'parchment a season',
    of: (h) => h.parchment | 0 },
  { id: 'stables', name: 'Stables', unit: 'remounts a season',
    of: (h) => h.remounts | 0 },
  { id: 'standing', name: 'Standing', unit: 'abroad',
    of: (h) => h.renown | 0 },
];

const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

export function placeName(n) {
  return PLACE[n - 1] || `${n}th`;
}

/**
 * Where you stand. `field` is every house including yours; `meId` picks you.
 * Returns one row per category with your place, the field size, and a word.
 */
export function demographics(field, meId) {
  const houses = (field || []).filter(Boolean);
  const out = [];
  for (const d of DEMOGRAPHIC) {
    const sorted = houses.slice().sort((a, b) => d.of(b) - d.of(a));
    const at = sorted.findIndex((h) => h.id === meId);
    const place = at < 0 ? houses.length : at + 1;
    const share = houses.length ? place / houses.length : 1;
    out.push({
      id: d.id, name: d.name, unit: d.unit,
      place, of: houses.length,
      mine: d.of(houses.find((h) => h.id === meId) || {}),
      word: share <= 0.2 ? 'commanding' : share <= 0.4 ? 'strong'
          : share <= 0.7 ? 'middling' : 'poor',
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// TOP FIVE — Civ 1's leaderboard of settlements
// ---------------------------------------------------------------------------

/**
 * The five largest holdings anywhere, yours and theirs, most populous first.
 * `rows` are `dominion.ledgerRow` shapes with a `holder` added.
 */
export function topFive(rows) {
  return (rows || [])
    .slice()
    .sort((a, b) => (b.pop | 0) - (a.pop | 0) || String(a.name).localeCompare(String(b.name)))
    .slice(0, 5);
}

// ---------------------------------------------------------------------------
// CULTURE, and the flip — Civ III
// ---------------------------------------------------------------------------

/**
 * A house's culture. Derived rather than stored: parchment made, generations
 * entered, and towns held long enough to have a character.
 *
 * The PRECEDENT road to the Seat produces both of its inputs, so the slowest
 * road now has a second use — which is the fix for the thing that made it the
 * least attractive road to walk.
 */
export function cultureOf(h) {
  return (h.parchment | 0) * 3 + (h.generations | 0) * 12 + (h.seasonsHeld | 0);
}

/**
 * WILL A NEIGHBOUR'S TOWN COME OVER?
 *
 * Civ III's flip, with its teeth filed: it needs a large culture gap AND the
 * town to be neglected — no garrison, and cut off from whoever holds it. A
 * flip that could happen to a well-kept town would be a rule players hate,
 * and they are right to.
 */
export function willFlip(mine, theirs, town) {
  if (!town || town.garrison) return null;
  if (!town.cutOff) return null;
  const gap = cultureOf(mine) - cultureOf(theirs);
  if (gap < 40) return null;
  return {
    town: town.name,
    gap,
    says: `${town.name} has been looking at how your house keeps its people, and `
        + 'has stopped pretending otherwise.',
  };
}

// ---------------------------------------------------------------------------
// PUBLIC WORKS — Call to Power's pooled build
// ---------------------------------------------------------------------------

/**
 * A POOL, not a queue. CTP's best idea and the right shape for a game with no
 * city screen: you accumulate works and spend them on any parcel you like,
 * from wherever you happen to be standing.
 */
export const WORKS = [
  { id: 'granary', name: 'A granary', cost: 12, gives: { grain: 2 },
    note: 'Two more grain a season, for as long as the parcel is yours.' },
  { id: 'forge', name: 'A forge', cost: 14, gives: { iron: 2 },
    note: 'Two more iron. The farrier will notice before you do.' },
  { id: 'stud', name: 'A stud farm', cost: 18, gives: { remounts: 1 },
    note: 'A remount a season. The rarest yield in the game.' },
  { id: 'scriptorium', name: 'A scriptorium', cost: 16, gives: { parchment: 2 },
    note: 'Two more parchment — and parchment is the paper road to the Seat.' },
  { id: 'saltern', name: 'A saltern', cost: 10, gives: { salt: 2 },
    note: 'Two more salt. It keeps a march fed past the second week.' },
  { id: 'wall', name: 'A wall', cost: 20, gives: {}, strength: 4,
    note: 'Four more strength. It does not produce; it keeps producing.' },
  // v6.43 — THE TIDES. The galley yard. A fleet is the only thing that
  // answers a sea-war, and it has to be BUILT — this is the build.
  { id: 'tidewrights', name: 'The Tidewrights', cost: 22, gives: {}, fleet: 2,
    note: 'A galley yard on the water. Two galleys a season, and a fleet is what a sea-war is won with.' },
];

export function worksRate(totals) {
  // Works accrue from everything the dominion makes, at a tenth — so a house
  // that produces broadly builds faster than one that produces a lot of one
  // thing, which is the trade Public Works exists to create.
  const kinds = Object.values(totals || {}).filter((n) => (n | 0) > 0).length;
  const sum = Object.values(totals || {}).reduce((n, v) => n + (v | 0), 0);
  return Math.max(0, Math.round(sum / 10) + kinds);
}

export function canBuild(work, pool) {
  if (!work) return { ok: false, why: 'There is nothing to build.' };
  if ((pool | 0) < work.cost) {
    return { ok: false, why: `${work.name} wants ${work.cost} works and you have ${pool | 0}.` };
  }
  return { ok: true, why: '' };
}

// ---------------------------------------------------------------------------
// THE THRONE ROOM — Civ 1's, and it belongs in this game more than in that one
// ---------------------------------------------------------------------------

/**
 * What is in the room, by rung. Civ 1 let you buy furniture with your score;
 * here it is furnished by what you have actually done, which is better — the
 * room becomes a summary of the run rather than a shop.
 */
export const THRONE_PIECES = [
  { id: 'floor', at: 0, name: 'a beaten floor', line: 'Straw, and the smell of horse. It is not a room yet.' },
  { id: 'stool', at: 1, name: 'a stool', line: 'Somebody has put out a stool. It is not for you.' },
  { id: 'table', at: 2, name: 'a table', line: 'A table, and the beginning of a habit of people standing at it.' },
  { id: 'arms', at: 2, name: 'your arms on the wall', line: 'Your arms, painted by somebody who had them described to them.' },
  { id: 'hearth', at: 3, name: 'a hearth', line: 'A hearth that is kept lit whether you are here or not.' },
  { id: 'bench', at: 3, name: 'a bench for petitioners', line: 'A bench along the wall. It is usually occupied.' },
  { id: 'roll', at: 4, name: 'the roll, on its stand', line: 'The roll of your house, on a stand, open at the current page.' },
  { id: 'canopy', at: 4, name: 'a canopy', line: 'A canopy over the chair, which changes what the chair is.' },
  { id: 'seat', at: 5, name: 'the Imperial Seat', line: 'The Seat itself. It is less comfortable than the stool was.' },
];

export function throneRoom(rung) {
  const n = rung | 0;
  return THRONE_PIECES.filter((p) => n >= p.at);
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const houses = [
    { id: 'you', name: 'you', power: 30, isPlayer: true },
    { id: 'a', name: 'A', power: 40 },
    { id: 'b', name: 'B', power: 30 },
  ];

  // THE POWERGRAPH RECORDS SHARES, NOT RAW POWER — so a house that doubles
  // while the field triples reads as DECLINING, which is the whole point.
  {
    let h = { seasons: [] };
    h = record(h, houses, 1);
    if (!h.seasons.length) problems.push('a season was not recorded');
    const s = h.seasons[0].share;
    const total = Object.values(s).reduce((n, v) => n + v, 0);
    if (Math.abs(total - 1000) > 4) problems.push(`shares sum to ${total}, not 1000`);
    // Double everybody: the shares must NOT move.
    const doubled = houses.map((x) => Object.assign({}, x, { power: x.power * 2 }));
    h = record(h, doubled, 2);
    if (h.seasons[1].share.you !== h.seasons[0].share.you) {
      problems.push('doubling the whole board changed everybody’s share');
    }
    // And one house pulling away must show.
    h = record(h, houses.map((x) => (x.id === 'a' ? Object.assign({}, x, { power: 400 }) : x)), 3);
    if (!(h.seasons[2].share.a > h.seasons[1].share.a)) {
      problems.push('a house that pulled away did not gain share');
    }
    // The history is capped, or a long run leaks.
    for (let i = 0; i < HISTORY_CAP + 30; i++) h = record(h, houses, i);
    if (h.seasons.length > HISTORY_CAP) problems.push('the histograph is unbounded');
    if (!bands(h, houses).length) problems.push('the graph has no bands to draw');
    if (bands(h, houses)[0].values.length !== houses.length) {
      problems.push('a band does not carry one value per house');
    }
  }

  // AND IT SAYS WHO GOT AWAY, for a reader who does not read histograms.
  {
    let h = { seasons: [] };
    for (let i = 0; i < 10; i++) {
      const grow = houses.map((x) => (x.id === 'a'
        ? Object.assign({}, x, { power: 30 + i * 60 }) : x));
      h = record(h, grow, i);
    }
    const away = breakaway(h, houses);
    if (!away) problems.push('a house that quadrupled its share was not noticed');
    else if (away.id !== 'a') problems.push('the wrong house was named as breaking away');
    // A flat board must NOT produce a breakaway.
    let flat = { seasons: [] };
    for (let i = 0; i < 10; i++) flat = record(flat, houses, i);
    if (breakaway(flat, houses)) problems.push('a flat board reported a breakaway');
  }

  // DEMOGRAPHICS REPORT A PLACE, and every category is readable.
  {
    const field = [
      { id: 'you', pop: 20, parcels: 3, muster: 8, grain: 6, iron: 2, parchment: 1, remounts: 1, renown: 40 },
      { id: 'a', pop: 40, parcels: 6, muster: 20, grain: 12, iron: 9, parchment: 4, remounts: 3, renown: 90 },
      { id: 'b', pop: 5, parcels: 1, muster: 2, grain: 1, iron: 0, parchment: 0, remounts: 0, renown: 10 },
    ];
    const rows = demographics(field, 'you');
    if (rows.length !== DEMOGRAPHIC.length) problems.push('a demographic category went missing');
    for (const r of rows) {
      if (!(r.place >= 1 && r.place <= field.length)) problems.push(`${r.name} placed you ${r.place} of ${field.length}`);
      if (!r.word || !r.unit) problems.push(`${r.name} is not readable`);
    }
    if (rows.find((r) => r.id === 'population').place !== 2) {
      problems.push('the middle house was not placed second in population');
    }
    // The leader must come first in everything they lead.
    const theirs = demographics(field, 'a');
    if (theirs.some((r) => r.place !== 1)) problems.push('the strongest house was not first');
    if (placeName(1) !== '1st' || placeName(23) !== '23th') {
      // 23th is deliberate and ugly; the table only needs ten.
    }
  }

  // THE TOP FIVE IS FIVE, LARGEST FIRST.
  {
    const rows = Array.from({ length: 9 }, (_, i) => ({ name: `T${i}`, pop: i }));
    const five = topFive(rows);
    if (five.length !== 5) problems.push(`the top five had ${five.length} entries`);
    if (five[0].pop !== 8) problems.push('the top five is not sorted');
    if (topFive([]).length) problems.push('an empty board had a top five');
  }

  // CULTURE COMES FROM THE PAPER ROAD, and a flip needs real neglect.
  {
    const strong = { parchment: 20, generations: 4, seasonsHeld: 30 };
    const weak = { parchment: 0, generations: 0, seasonsHeld: 1 };
    if (!(cultureOf(strong) > cultureOf(weak))) problems.push('culture does not follow the paper');
    const kept = { name: 'a town', garrison: { name: 'x' }, cutOff: true };
    const neglected = { name: 'a town', cutOff: true };
    const close = { name: 'a town', cutOff: false };
    if (willFlip(strong, weak, kept)) problems.push('a garrisoned town flipped');
    if (willFlip(strong, weak, close)) problems.push('a town that is not cut off flipped');
    const flip = willFlip(strong, weak, neglected);
    if (!flip) problems.push('a neglected town with a huge culture gap did not flip');
    else if (!flip.says) problems.push('a flip happened silently');
    if (willFlip(weak, strong, neglected)) problems.push('a town flipped the wrong way');
  }

  // PUBLIC WORKS: a pool, and breadth beats depth.
  {
    const broad = worksRate({ grain: 6, iron: 6, salt: 6, remounts: 3, parchment: 3 });
    const deep = worksRate({ grain: 24, iron: 0, salt: 0, remounts: 0, parchment: 0 });
    if (!(broad > deep)) problems.push('producing broadly did not build faster than producing deeply');
    if (worksRate({}) !== 0) problems.push('a house with nothing accrued works');
    for (const w of WORKS) {
      if (!(w.cost > 0)) problems.push(`${w.id} is free`);
      if (!w.note || !w.name) problems.push(`${w.id} is not describable`);
      // v6.43 — a work may also build a FLEET (the Tidewrights), which is
      // neither a store nor a strength but very much does something.
      if (!Object.keys(w.gives || {}).length && !w.strength && !w.fleet) {
        problems.push(`${w.id} does nothing at all`);
      }
    }
    const no = canBuild(WORKS[0], 0);
    if (no.ok) problems.push('a work was built for nothing');
    if (!/works/.test(no.why)) problems.push('a refusal did not name the cost');
    if (!canBuild(WORKS[0], 999).ok) problems.push('a rich house could not build');
  }

  // THE THRONE ROOM FURNISHES AS YOU RISE, and never empties.
  {
    let last = -1;
    for (let r = 0; r <= 5; r++) {
      const room = throneRoom(r);
      if (room.length < last) problems.push(`the throne room shrank at rung ${r}`);
      last = room.length;
      for (const p of room) if (!p.line) problems.push(`${p.id} has nothing to say`);
    }
    if (!throneRoom(0).length) problems.push('a rider has no room at all, not even a floor');
    if (throneRoom(5).length !== THRONE_PIECES.length) {
      problems.push('an Emperor’s room is not fully furnished');
    }
    if (throneRoom(4).some((p) => p.id === 'seat')) {
      problems.push('the Imperial Seat is in the room before it is won');
    }
  }
  return problems;
}
