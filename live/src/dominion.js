// ============================================================================
// THE DOMINION — what a house actually owns, and what it makes.
//
// v4.70. The promise, made a long way back and never kept:
//
//   *"the cavalier's going to start needing to have status screens that look
//    more like civilization-1"* ... *"gradual morphing into having drop down
//    menus like civ-1 by sid meier as you get into the late game and control
//    territory, like the list of your towns and their populations and output,
//    and the resources that a faction can gain other than essence and gold"*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Two currencies and a list of parcels. `ESSENCE` (the Great Game's blood) and
// `COIN` (what everybody below a cavalier counts), and a holding that carried
// a `tithe` — one number, produced by nothing in particular, spent on nothing
// in particular. A parcel had no PEOPLE in it and made no THINGS.
//
// That is fine for a rider who holds one field. It is nothing at all for a
// house that holds nine, and the ascent ladder has been promising a 4X for
// twenty versions.
//
// ── CIV 1, AND WHAT IS WORTH TAKING FROM IT ───────────────────────────────
// Not the tech tree and not the settlers. Three things:
//
//   1. A SETTLEMENT IS A ROW. Name, size, what it is working on, what it
//      produces. You read your empire as a list and you can sort it.
//   2. PRODUCTION IS VISIBLE AND ATTRIBUTABLE. Every point comes from a
//      named place for a named reason, so a bad number has somewhere to be
//      chased to.
//   3. THE MENUS GROW. Civ 1's menu bar is the same bar all game; what grows
//      is how much of it means anything. Here it is literal: a hedge-rider has
//      no menu at all, and an Emperor has the whole bar.
//
// ── THE FIVE STORES, AND WHY THESE FIVE ───────────────────────────────────
// A resource that feeds nothing is a number on a page. Every store below is
// consumed by a system this game ALREADY HAS:
//
//   GRAIN      feeds the muster. `companions.js` has had a wage bill since
//              v2.x and nothing has ever fed anybody.
//   IRON       tack and barding. The farrier and the Nine Points of the
//              Saddle both want it and both currently want nothing.
//   SALT       keeps food on a long march, and is money where coin is not.
//              The Salt March biome has been on the map since v3.50.
//   REMOUNTS   horses. THE WHOLE GAME IS MOUNTS, and until now the only way
//              to get one was to buy it from somebody.
//   PARCHMENT  patents and the roll — the PRECEDENT road to the Seat (v4.60),
//              which is the slowest road and now has a supply line.
// ============================================================================

/** The stores, in the order every list shows them. */
export const STORES = ['grain', 'iron', 'salt', 'remounts', 'parchment'];

export const STORE = {
  grain:     { name: 'Grain',     glyph: '≡', tint: '#d8c88a',
               feeds: 'the muster eats it, and a house that cannot feed its people loses them' },
  iron:      { name: 'Iron',      glyph: '▮', tint: '#9fb0c0',
               feeds: 'tack, barding and shoes — the Nine Points of the Saddle' },
  salt:      { name: 'Salt',      glyph: '◇', tint: '#e6eef4',
               feeds: 'keeps a march fed past the second week, and buys where coin will not' },
  remounts:  { name: 'Remounts',  glyph: 'Ω', tint: '#c9a86a',
               feeds: 'fresh horses. The one thing this game is about, and the one thing you could only ever buy' },
  parchment: { name: 'Parchment', glyph: '§', tint: '#cfc6a8',
               feeds: 'patents and entries on the roll — the paper road to the Seat' },
};

/**
 * WHAT A PARCEL MAKES, by the land it sits on.
 *
 * Keyed by the Reach biome (`REACH_BIOMES` in reach.js) so a holding's output
 * follows the ground it is on rather than a roll — which is the whole reason
 * the lattice has biomes at all, and the first time anything has read them for
 * a purpose other than travel cost.
 */
export const YIELD_BY_BIOME = {
  downs:     { grain: 3, remounts: 2, iron: 0, salt: 0, parchment: 1 },
  mire:      { grain: 1, remounts: 0, iron: 1, salt: 2, parchment: 0 },
  ashflat:   { grain: 0, remounts: 0, iron: 3, salt: 1, parchment: 0 },
  rimewold:  { grain: 1, remounts: 1, iron: 2, salt: 1, parchment: 0 },
  gloam:     { grain: 1, remounts: 0, iron: 1, salt: 0, parchment: 3 },
  saltmarch: { grain: 1, remounts: 0, iron: 0, salt: 4, parchment: 0 },
  cogwaste:  { grain: 0, remounts: 0, iron: 4, salt: 0, parchment: 1 },
  thinland:  { grain: 0, remounts: 1, iron: 0, salt: 0, parchment: 2 },
};

const DEFAULT_YIELD = { grain: 1, iron: 1, salt: 0, remounts: 0, parchment: 0 };

/**
 * HOW MANY PEOPLE LIVE THERE.
 *
 * Civ 1's size number, and it does the same two jobs: it scales output, and it
 * is the thing a player watches go up. Derived from what the holding IS rather
 * than stored, so it cannot drift from the strength and the garrison the rest
 * of the game already tracks — and so an old save grows populations the moment
 * it is loaded rather than reading zero.
 */
export function derivedPopulation(h) {
  if (!h) return 0;
  const base = 2 + Math.max(0, (h.strength | 0)) / 2;
  const garrisoned = h.garrison ? 2 : 0;
  const seasons = Math.min(6, (h.seasons | 0) / 2);
  return Math.max(1, Math.round(base + garrisoned + seasons));
}

/**
 * v8.50 — A PLACE THAT HAS BEEN COUNTED KEEPS ITS COUNT. demesne.js seeds
 * `h.pop` from the derivation above the first season it is booked (so no save
 * moves on load) and then grows or wanes it a soul at a time through the
 * hearth. Everything downstream — holding.produce, the town list, the column's
 * souls — reads this and so follows the count without knowing it exists.
 */
export function populationOf(h) {
  if (!h) return 0;
  if (h.pop != null && (h.pop | 0) >= 1) return h.pop | 0;
  return derivedPopulation(h);
}

/** What one holding makes a season, before anything is taken off it. */
export function outputOf(h, biome) {
  const table = YIELD_BY_BIOME[biome] || DEFAULT_YIELD;
  const pop = populationOf(h);
  // Population scales output the way it does in Civ: more hands, more of
  // everything the land can give, and none of what it cannot.
  const scale = 1 + pop / 8;
  const out = {};
  for (const k of STORES) {
    out[k] = Math.round((table[k] | 0) * scale);
  }
  return out;
}

/** One row of the town list: everything the page shows about one holding. */
export function ledgerRow(h, biome) {
  return {
    name: h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'a parcel'),
    planeId: h.planeId,
    biome: biome || null,
    pop: populationOf(h),
    strength: h.strength | 0,
    tithe: h.tithe | 0,
    garrison: h.garrison ? (h.garrison.name || 'held') : null,
    cutOff: !!h.cutOff,
    output: outputOf(h, biome),
  };
}

/**
 * THE WHOLE LEDGER. Rows, and the empire totals beneath them.
 *
 * `biomeOf(planeId)` is supplied by the caller so this file never has to know
 * about the lattice — the same split every pure module here follows.
 */
export function ledger(holdings, biomeOf) {
  const rows = (holdings || []).map((h) => ledgerRow(h, biomeOf ? biomeOf(h) : null));
  const totals = {};
  for (const k of STORES) totals[k] = 0;
  let pop = 0;
  for (const r of rows) {
    // A parcel nobody can reach produces for nobody. The cadastre rule, in
    // the one place where it costs something visible.
    if (r.cutOff) continue;
    pop += r.pop;
    for (const k of STORES) totals[k] += r.output[k] | 0;
  }
  return { rows, totals, pop, towns: rows.length };
}

/**
 * WHAT THE HOUSE SPENDS EACH SEASON.
 *
 * Upkeep is what makes a store a decision rather than a score. Grain feeds the
 * riding; iron keeps its tack sound; a garrison eats more than a rider does.
 */
/**
 * v9.20 — WHAT A GARRISON EATS: a grain a season for every ten men standing.
 * The parcel's men were never fed before this (the `garrisons` argument below
 * counted only garrisons with a name and nobody in them).
 */
export function garrisonGrain(men) {
  return Math.ceil(Math.max(0, men | 0) / 10);
}

/** v9.20 — a garrison unpaid AND unfed loses a sixth of its men (one at least). */
export function desertersOf(men, unpaid, unfed) {
  const m = Math.max(0, men | 0);
  if (!m || !unpaid || !unfed) return 0;
  return Math.max(1, Math.ceil(m / 6));
}

export function upkeep(partySize, musterSize, garrisons) {
  const mouths = Math.max(0, partySize | 0) + Math.max(0, musterSize | 0);
  return {
    grain: Math.ceil(mouths / 2) + Math.max(0, garrisons | 0),
    iron: Math.floor(mouths / 6),
    salt: Math.floor(mouths / 8),
    remounts: 0,
    parchment: 0,
  };
}

/** Net movement per season: what came in, less what went out. */
export function balance(totals, cost) {
  const out = {};
  for (const k of STORES) out[k] = (totals[k] | 0) - (cost[k] | 0);
  return out;
}

/**
 * WHAT GOES WRONG WHEN A STORE RUNS OUT.
 *
 * Named consequences, because a resource whose shortfall does nothing is a
 * number on a page — which is exactly what `tithe` has been for twenty
 * versions.
 */
export function shortfalls(stock, cost) {
  const out = [];
  if ((stock.grain | 0) < (cost.grain | 0)) {
    out.push({ store: 'grain', bites: 'the muster',
               says: 'There is not enough grain. People will start deciding they were '
                   + 'never really sworn to you.' });
  }
  if ((stock.iron | 0) < (cost.iron | 0)) {
    out.push({ store: 'iron', bites: 'tack',
               says: 'No iron. Shoes go unreplaced, and the tack will tell you about '
                   + 'it at the worst moment.' });
  }
  if ((stock.salt | 0) < (cost.salt | 0)) {
    out.push({ store: 'salt', bites: 'the march',
               says: 'No salt. What is in the bags will not last the second week of '
                   + 'any march worth making.' });
  }
  return out;
}

// ---------------------------------------------------------------------------
// THE MENUS — Civ 1's bar, and it GROWS
// ---------------------------------------------------------------------------

/**
 * THE BAR.
 *
 * Civ 1's menu bar is the same bar all game and what changes is how much of it
 * means anything. Here that is literal: each menu names the rung at which it
 * becomes real, so a hedge-rider sees no bar at all, a seated cavalier gets
 * one menu, and a house of the Assize has the whole thing.
 *
 * `at` is the RUNG from ascent.js: 0 rider, 1 retained, 2 seated, 3 housed,
 * 4 assize, 5 emperor.
 */
/**
 * v4.70 — THE KEYS ARE CHECKED FREE, and two of the obvious ones were not.
 *
 * `D` is detach-an-officer, `S` is search, `B` is bribe-a-town and `M` is the
 * market — all bound in play since long before this bar existed. Only `K`
 * opens the bar from the saddle; once a page is up it owns the keyboard and
 * every letter below switches between them. `H`, `O` and `V` deliberately
 * match the screens they already open, because a menu that goes somewhere the
 * player already knows is better than a second door to the same room.
 */
export const MENUS = [
  { id: 'dominion', label: 'DOMINION', key: 'K', at: 2,
    note: 'Your towns, what lives in them and what they make.' },
  { id: 'stores', label: 'STORES', key: 'J', at: 2,
    note: 'Grain, iron, salt, remounts, parchment — and what they are eaten by.' },
  // v8.40 — THE EXCHEQUER AND THE ARSENAL. Two more plates at the seat, because
  // the moment you hold ground you are paying somebody out of it. X and A were
  // free while a plate is open (the page owns the keyboard); from the saddle
  // the bar still opens with K. exchequer.js / arsenal.js own the arithmetic.
  { id: 'exchequer', label: 'EXCHEQUER', key: 'X', at: 2,
    note: 'What comes in from every parcel, what every retainer costs, and what is left.' },
  { id: 'arsenal', label: 'ARSENAL', key: 'A', at: 2,
    note: 'Who forges what and at what price, the spoils of your fights, and what the stores become.' },
  // v8.50 — THE DEMESNE. The plate of the middle game: the planes as a list,
  // how much of each is yours, the settlements and their tiers, the census of
  // souls, and who else stands on your ground. At the house (rung 3), because a
  // house is the first thing that holds more than one place. demesne.js owns it.
  { id: 'demesne', label: 'DEMESNE', key: 'E', at: 3,
    note: 'Your planes and how much of each is yours; your towns, their souls and tiers; who else stands on your ground.' },
  { id: 'house', label: 'HOUSE', key: 'H', at: 3,
    note: 'Who holds of you, and of whom you hold.' },
  { id: 'muster', label: 'MUSTER', key: 'O', at: 3,
    note: 'What you can put in the field, and what it eats.' },
  // v9.86 — THE ENTERPRISE. The plate for the Great Game's newest systems —
  // wonders, Inn agents, caravans, proof — which reached play (v9.50–9.68)
  // without ever reaching the bar. At the house: an enterprise needs one.
  // R was free while a plate is open. enterpriseplate.js owns the rows.
  { id: 'enterprise', label: 'ENTERPRISE', key: 'R', at: 3,
    note: 'Wonders rising and standing, your agents and their eyes, every train on the roads, and what your house is proof against.' },
  { id: 'board', label: 'THE BOARD', key: 'G', at: 4,
    note: 'The other houses, their strength and their disposition.' },
  { id: 'succession', label: 'SUCCESSION', key: 'V', at: 4,
    note: 'Four roads to the Seat, and who else is walking them.' },
  // v4.77 — the sixth and last plate, and it arrives at the top on purpose.
  // A family tree of nine houses is a diagram; a family tree of two claimants
  // and their cousins is an ARGUMENT, and the board is only that small once
  // the Assize will hear you. It is also where the retainer's dotted line
  // shows: about one journey in forty your footman is somebody's nephew, and
  // until you can SEE that edge the stipends arrive for no visible reason.
  { id: 'lineage', label: 'LINEAGE', key: 'Y', at: 4,
    note: 'Who descends from whom, who married whom — and whose nephew rides with you.' },
  // v10.60 — MARCHES. The Rung 5 plate for the imperial frontier, the Watch,
  // the Edge outside the Great Game, border reliefs and treaties.
  // M was free while a plate is open; marchesplate.js owns the rows.
  { id: 'marches', label: 'MARCHES', key: 'M', at: 5,
    note: 'The frontier marches of the realm: the Watch, the Edge and its answers, relief across the gates, and border treaties.' },
];

/** Which menus are real at this rung. Below `seated` there is no bar at all. */
export function menusFor(rung) {
  const n = rung | 0;
  if (n < 2) return [];
  return MENUS.filter((m) => n >= m.at);
}

/**
 * The one line the bar shows when it FIRST appears, because a UI that grows
 * without saying so reads as a UI that was always there and you missed it.
 */
export function arrivalLine(rung) {
  const n = rung | 0;
  if (n === 2) return 'You hold ground. There is a ledger now — and a bar at the top of it.';
  if (n === 3) return 'A house. More menus mean more things that are yours to lose.';
  if (n === 4) return 'The Assize. The whole bar, and everything on it is now somebody’s business.';
  if (n === 5) return 'The imperial frontier. The whole Reach, the Watch, and the Edge outside the board.';
  return '';
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // FIVE STORES, EACH WITH A NAME, A MARK AND SOMETHING THAT EATS IT.
  for (const k of STORES) {
    const s = STORE[k];
    if (!s) { problems.push(`${k} is in the list and has no entry`); continue; }
    if (!s.name || !s.glyph || !s.tint) problems.push(`${k} is not drawable`);
    if (!s.feeds) problems.push(`${k} feeds nothing — a number on a page`);
  }
  if (new Set(Object.values(STORE).map((s) => s.glyph)).size !== STORES.length) {
    problems.push('two stores share a mark');
  }

  // EVERY BIOME MAKES SOMETHING, AND NO BIOME MAKES EVERYTHING.
  for (const [biome, y] of Object.entries(YIELD_BY_BIOME)) {
    const total = STORES.reduce((n, k) => n + (y[k] | 0), 0);
    if (total <= 0) problems.push(`the ${biome} produces nothing at all`);
    const kinds = STORES.filter((k) => (y[k] | 0) > 0).length;
    if (kinds >= STORES.length) problems.push(`the ${biome} produces everything`);
  }
  // And the biomes must actually DIFFER, or the ground is decoration.
  {
    const sigs = new Set(Object.values(YIELD_BY_BIOME)
      .map((y) => STORES.map((k) => y[k] | 0).join(',')));
    if (sigs.size < 6) problems.push(`only ${sigs.size} distinct yields across eight biomes`);
  }
  // The salt march must be the salt one, and the cog waste the iron one —
  // if the table stops following the fiction it is a random table.
  if (!(YIELD_BY_BIOME.saltmarch.salt > YIELD_BY_BIOME.downs.salt)) {
    problems.push('the Salt March is not the best place for salt');
  }
  if (!(YIELD_BY_BIOME.cogwaste.iron > YIELD_BY_BIOME.downs.iron)) {
    problems.push('the Cog Waste is not the best place for iron');
  }
  if (!(YIELD_BY_BIOME.downs.remounts > YIELD_BY_BIOME.cogwaste.remounts)) {
    problems.push('the Open Downs are not the best place for horses');
  }

  // POPULATION IS AT LEAST ONE AND GROWS WITH WHAT THE HOLDING IS.
  {
    const thin = { strength: 0 };
    const fat = { strength: 12, garrison: { name: 'a serjeant' }, seasons: 10 };
    if (populationOf(thin) < 1) problems.push('a holding had nobody in it at all');
    if (!(populationOf(fat) > populationOf(thin))) {
      problems.push('a strong garrisoned old parcel is no bigger than a bare one');
    }
    if (populationOf(null) !== 0) problems.push('nothing had a population');
  }

  // OUTPUT FOLLOWS THE GROUND, AND SCALES WITH THE PEOPLE.
  {
    const h = { strength: 6 };
    const salt = outputOf(h, 'saltmarch');
    const iron = outputOf(h, 'cogwaste');
    if (!(salt.salt > iron.salt)) problems.push('a salt march made less salt than a cog waste');
    if (!(iron.iron > salt.iron)) problems.push('a cog waste made less iron than a salt march');
    const big = outputOf({ strength: 20, seasons: 12 }, 'saltmarch');
    if (!(big.salt > salt.salt)) problems.push('a bigger town made no more');
    // An unknown biome must still make SOMETHING rather than nothing.
    const unknown = outputOf(h, 'nowhere-in-particular');
    if (STORES.every((k) => (unknown[k] | 0) === 0)) {
      problems.push('an unmapped biome produced nothing at all');
    }
  }

  // THE LEDGER TOTALS, AND A CUT-OFF PARCEL PRODUCES FOR NOBODY.
  {
    const hs = [
      { designation: 'I', planeName: 'A', strength: 6, planeId: 'a' },
      { designation: 'II', planeName: 'B', strength: 6, planeId: 'b', cutOff: true },
    ];
    const L = ledger(hs, () => 'saltmarch');
    if (L.rows.length !== 2) problems.push('the ledger lost a row');
    if (L.towns !== 2) problems.push('the ledger miscounted the towns');
    const one = outputOf(hs[0], 'saltmarch');
    if (L.totals.salt !== one.salt) {
      problems.push('a cut-off parcel contributed to the totals');
    }
    if (!(L.pop > 0)) problems.push('a ledger with two towns had nobody in it');
    if (!L.rows[0].name) problems.push('a ledger row has no name');
  }

  // UPKEEP IS REAL, AND A SHORTFALL SAYS WHAT IT BITES.
  {
    const cost = upkeep(6, 12, 2);
    if (!(cost.grain > 0)) problems.push('eighteen people ate no grain');
    if (upkeep(0, 0, 0).grain !== 0) problems.push('a house with nobody in it had a grain bill');
    const bad = shortfalls({ grain: 0, iron: 0, salt: 0 }, cost);
    if (!bad.length) problems.push('an empty granary was not a problem');
    for (const s of bad) {
      if (!s.says || !s.bites) problems.push(`the ${s.store} shortfall says nothing`);
    }
    const fine = shortfalls({ grain: 99, iron: 99, salt: 99 }, cost);
    if (fine.length) problems.push('a full granary reported a shortfall');
  }

  // BALANCE IS IN MINUS WHAT IS OUT.
  {
    const b = balance({ grain: 10, iron: 4, salt: 0, remounts: 2, parchment: 1 },
                      { grain: 6, iron: 1, salt: 2, remounts: 0, parchment: 0 });
    if (b.grain !== 4 || b.iron !== 3 || b.salt !== -2) {
      problems.push('the balance does not balance');
    }
  }

  // THE BAR GROWS, AND IT DOES NOT EXIST BEFORE YOU HOLD ANYTHING.
  {
    if (menusFor(0).length) problems.push('a hedge-rider had a menu bar');
    if (menusFor(1).length) problems.push('a retained cavalier had a menu bar');
    const seated = menusFor(2).length;
    const housed = menusFor(3).length;
    const assize = menusFor(4).length;
    if (!(seated > 0)) problems.push('a seated cavalier had no menus at all');
    if (!(housed > seated)) problems.push('the bar did not grow at a house');
    if (!(assize > housed)) problems.push('the bar did not grow at the Assize');
    if (menusFor(5).length !== MENUS.length) problems.push('an Emperor did not have the whole bar');
    // Every menu names a key, a label and what it is for.
    for (const m of MENUS) {
      if (!m.key || !m.label || !m.note) problems.push(`the ${m.id} menu is not describable`);
    }
    if (new Set(MENUS.map((m) => m.key)).size !== MENUS.length) {
      problems.push('two menus share a key');
    }
    // And the arrival is announced, or the bar reads as having always been there.
    for (const r of [2, 3, 4]) {
      if (!arrivalLine(r)) problems.push(`rung ${r} gains menus and says nothing`);
    }
    if (arrivalLine(0)) problems.push('a rider with no bar was told about one');
  }
  return problems;
}
