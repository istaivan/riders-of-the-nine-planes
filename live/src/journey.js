// ============================================================================
// THE JOURNEY'S STATE — everything a save was quietly throwing away.
//
// v3.34. Raised at the end of v2.23 and carried on the roadmap ever since as
// "a LIVE DEFECT rather than merely future work". It was still live at v3.30.
//
// ── WHAT WAS BEING LOST ───────────────────────────────────────────────────
// `serializeRun()` stored the seed, some scalars, the party, the artifacts and
// the contract. It was written when that genuinely was everything. Every
// mutable thing added since was absent:
//
//   coin          the mundane currency (v2.21)
//   planeVisits   the revisit ledger (v2.21)
//   slainNamed    who is dead and STAYS dead (v2.21)
//   townShops     what each town has left in stock (v2.23)
//   springs       how many draws are left in a well
//   planeDeeds    what you did on each plane, which the folk react to
//   thread/origin the Reckoning's prologue and pressure
//   marchBook     the overworld you scouted
//   greatGame     THE ENTIRE WORLD HISTORY
//
// ── THE EXPLOIT ───────────────────────────────────────────────────────────
// Shop stock and spring draws are the sharp end. Buy a town out, reload, and
// the shelves are full again — an infinite-item exploit whose only cost is
// quitting, which is the worst possible thing to reward in a roguelike. Same
// for a well: drink it dry, reload, drink again.
//
// ── AND SINCE v3.30, THE BIGGER HALF ──────────────────────────────────────
// The Great Game was REGENERATED FROM THE SEED on load. That was defensible
// when the board only drifted. It is not defensible now that houses conquer,
// break into cadet branches, get ruined and fall out of the peerage: reloading
// erased every conquest, un-ruined every fallen lord, and put the world back
// to turn zero while your own holdings stayed where they were. A player could
// watch a rival house be destroyed and find it standing again after lunch.
//
// ── WHY THIS IS ITS OWN FILE ──────────────────────────────────────────────
// Two of these structures cannot simply be JSON.stringify'd, and finding that
// out inside `game.js` is how the next person reintroduces the bug:
//
//   * `GreatGame.lords[].holdings` is a **Set**, and `claimed` is a **Map**.
//   * March town objects grow a `larder` whose ordeal stages hold **functions**
//     (`test: (ctx, st) => ...`). JSON drops a function SILENTLY, so a naive
//     round-trip yields an ordeal that looks fine and can never be passed.
//
// So everything here is explicit whitelists, never a blind clone, and
// `selfCheck()` round-trips each structure and asserts on the far side.
// ============================================================================

import { AGENDAS } from './greatgame.js';
import { seedTactics, clampTactics } from './tactics.js';   // V1226_TACTICS_STAT

// ---------------------------------------------------------------------------
// THE GREAT GAME
// ---------------------------------------------------------------------------

export function serializeGreatGame(gg) {
  if (!gg) return null;
  return {
    turn: gg.turn | 0,
    era: gg.era | 0,
    playerCoalition: gg.playerCoalition | 0,   // V1177_ONE_WEIGHING — how often the board decided you are the problem; it hardens myCoalition
    boardCap: gg.boardCap | 0,
    cadetSeq: gg._cadetSeq | 0,
    victorId: gg.victor ? gg.victor.id : null,
    lords: (gg.lords || []).filter((l) => l && !l.isPlayer).map((l) => ({
      id: l.id,
      name: l.name,
      factionId: l.faction ? l.faction.id : null,
      agendaId: l.agenda ? l.agenda.id : null,
      power: l.power | 0,
      research: l.research | 0,
      // Set -> Array. The single most likely thing to be got wrong here.
      holdings: Array.from(l.holdings || []),
      favour: l.favour | 0,
      lastAct: l.lastAct || '',
      cadetOf: l.cadetOf || null,
      blamesPlayer: !!l.blamesPlayer,
      pact: !!l.pact,       // V1177_ONE_WEIGHING — sworn out of any coalition against you
      oathWaver: !!l.oathWaver,   // V1239_OATH_AFTER_ROUT — one rout from breaking (optional, as pact)
      beaten: !!l.beaten,   // V1177_ONE_WEIGHING — its champion fell in the Lists; out likewise
      landlessSince: l.landlessSince | 0,
      // v9.50 — additive, optional: an older save has none and restores [].
      proofLearned: Array.isArray(l.proofLearned) ? l.proofLearned.slice(0, 3) : [],
      // v10.10 — SETTLERS: where a house keeps towns, and its last train (optional; older saves have none)
      towns: Array.isArray(l.towns) ? l.towns.map(String).slice(0, 64) : null,
      settledSeason: l.settledSeason == null ? null : l.settledSeason | 0,
      founded: l.founded | 0,
      edgePurse: (l.edgePurse && typeof l.edgePurse === 'object') ? { ...l.edgePurse } : null,   // v11.05 — a house's Edge pieces
      foundedHS: l.foundedHS == null ? null : l.foundedHS | 0,   // V1146_FAMILY — a cadet's founding, in the house's reckoning
      essenceBank: Math.round((l.essenceBank || 0) * 100) / 100,   // V1148_RIVAL_SURGE — a house's reserves
      parcelCard: l.parcelCard ? 1 : 0,   // V1200_ONE_SUM — the punched card, and the file on each parcel
      parcelGarrison: (l.parcelGarrison && typeof l.parcelGarrison === 'object') ? Object.assign({}, l.parcelGarrison) : null,
      cognomen: (l.cognomen && typeof l.cognomen === 'object') ? JSON.parse(JSON.stringify(l.cognomen)) : null,   // V1216_COGNOMEN_HOUSES - what the board calls the house
      millsIdle: l.millsIdle | 0,   // V1219_MILL_SEASON - a house's burnt mills
      tactics: l.tactics | 0,
      gearGrudge: l.gearGrudge | 0,   // V1249_FIELD_REINFORCE - refused gear pieces boost wronged party portaling
      owedItems: Array.isArray(l.owedItems) ? l.owedItems.slice(0, 12).map(String) : null,
      blastScarred: !!l.blastScarred,   // V1249_PLANE_SIEGE - Essence blast siege loss memory
      blastScarNote: l.blastScarNote ? String(l.blastScarNote) : null,
      outlaw: (l.outlaw && typeof l.outlaw === 'object') ? JSON.parse(JSON.stringify(l.outlaw)) : null,   // V1250_WOLFS_HEAD_COMPLETE - symmetric rival outlawry
      folkHero: (l.folkHero && typeof l.folkHero === 'object') ? JSON.parse(JSON.stringify(l.folkHero)) : null,
      accusers: Array.isArray(l.accusers) ? JSON.parse(JSON.stringify(l.accusers.slice(0, 6))) : null,
    })),
    countryside: gg.countryside ? JSON.parse(JSON.stringify(gg.countryside)) : null,   // V1179_LEVY_FOLK — a country's fatigue survives the save
    fallen: (gg.fallen || []).map((f) => ({
      id: f.id, name: f.name, takenBy: f.takenBy, turn: f.turn | 0,
      mayRetain: !!f.mayRetain, blamesPlayer: !!f.blamesPlayer,
      // The rank is kept by NAME rather than by object: a peer row is a table
      // entry, and carrying a copy of it would drift from the table.
      wasRankId: f.wasRank ? f.wasRank.id : null,
      hired: !!f.hired,
    })),
  };
}

/**
 * Overlay saved history onto a board rebuilt from the seed.
 *
 * The board is REGENERATED first (same seed, same factions, same arms), then
 * the saved state is laid over it. That way the parts that are pure functions
 * of the seed — coats, names, home planes — cannot drift, and only what
 * actually happened is carried in the save file.
 */
export function restoreGreatGame(gg, saved) {
  if (!gg || !saved) return gg;
  gg.turn = saved.turn | 0;
  gg.playerCoalition = saved.playerCoalition | 0;   // V1177_ONE_WEIGHING — absent on an older save: never yet the problem
  if (saved.boardCap) gg.boardCap = saved.boardCap | 0;
  // Carry the cadet counter or a restored board re-issues ids it already used.
  gg._cadetSeq = Math.max(gg._cadetSeq | 0, saved.cadetSeq | 0);

  const bySeedId = new Map();
  for (const l of gg.lords) bySeedId.set(l.id, l);
  const factionOf = (id) => {
    for (const l of gg.lords) {
      if (l.faction && l.faction.id === id) return l.faction;
    }
    return null;
  };

  const rebuilt = [];
  for (const row of saved.lords || []) {
    let lord = bySeedId.get(row.id);
    if (!lord) {
      // A cadet branch, filed after the world began. It has no seed identity,
      // so it is rebuilt from what the save remembers plus its parent's coat.
      const parent = bySeedId.get(row.cadetOf) || null;
      lord = {
        id: row.id,
        faction: factionOf(row.factionId) || (parent && parent.faction) || null,
        name: row.name,
        arms: parent ? parent.arms : null,
        cadetOf: row.cadetOf || null,
        agenda: AGENDAS[row.agendaId] || AGENDAS.keep,
        research: 0,
        favour: 0,
        lastAct: '',
      };
    }
    lord.name = row.name || lord.name;
    lord.agenda = AGENDAS[row.agendaId] || lord.agenda;
    lord.power = row.power | 0;
    lord.research = row.research | 0;
    lord.holdings = new Set(row.holdings || []);
    lord.favour = row.favour | 0;
    lord.lastAct = row.lastAct || lord.lastAct;
    lord.cadetOf = row.cadetOf || lord.cadetOf || null;
    lord.blamesPlayer = !!row.blamesPlayer;
    if (row.pact != null) lord.pact = !!row.pact;       // V1177_ONE_WEIGHING — an older save keeps the regenerated standing
    if (row.oathWaver != null) lord.oathWaver = !!row.oathWaver;   // V1239_OATH_AFTER_ROUT
    if (row.beaten != null) lord.beaten = !!row.beaten;
    lord.landlessSince = row.landlessSince | 0;
    lord.proofLearned = Array.isArray(row.proofLearned)
      ? row.proofLearned.filter((t) => ['ember', 'verdure', 'rime', 'umbra', 'aether'].includes(t)).slice(0, 3)
      : [];   // v9.50 — older saves
    if (Array.isArray(row.towns)) lord.towns = row.towns.map(String);   // v10.10 — absent: rebuilt from holdings when first needed
    lord.settledSeason = row.settledSeason == null ? undefined : row.settledSeason | 0;
    lord.founded = row.founded | 0;
    if (row.edgePurse && typeof row.edgePurse === 'object') lord.edgePurse = { ...row.edgePurse };   // v11.05
    if (row.cognomen && typeof row.cognomen === 'object') lord.cognomen = JSON.parse(JSON.stringify(row.cognomen));   // V1216_COGNOMEN_HOUSES
    if (row.millsIdle) lord.millsIdle = row.millsIdle | 0;   // V1219_MILL_SEASON
    if (row.foundedHS != null) lord.foundedHS = row.foundedHS | 0;   // V1146_FAMILY
    if (row.essenceBank != null) lord.essenceBank = +row.essenceBank || 0;   // V1148_RIVAL_SURGE
    if (row.parcelCard) lord.parcelCard = 1;   // V1200_ONE_SUM
    if (row.parcelGarrison && typeof row.parcelGarrison === 'object') lord.parcelGarrison = Object.assign({}, row.parcelGarrison);
    lord.tactics = row.tactics != null ? clampTactics(row.tactics) : seedTactics(lord.id, lord.agenda ? lord.agenda.id : 'keep', lord.power);
    if (row.gearGrudge) lord.gearGrudge = row.gearGrudge | 0;   // V1249_FIELD_REINFORCE
    if (Array.isArray(row.owedItems)) lord.owedItems = row.owedItems.map(String);
    if (row.blastScarred) lord.blastScarred = true;   // V1249_PLANE_SIEGE
    if (row.blastScarNote) lord.blastScarNote = String(row.blastScarNote);
    if (row.outlaw && typeof row.outlaw === 'object') lord.outlaw = JSON.parse(JSON.stringify(row.outlaw));   // V1250_WOLFS_HEAD_COMPLETE
    if (row.folkHero && typeof row.folkHero === 'object') lord.folkHero = JSON.parse(JSON.stringify(row.folkHero));
    if (Array.isArray(row.accusers)) lord.accusers = JSON.parse(JSON.stringify(row.accusers));
    rebuilt.push(lord);
  }
  if (rebuilt.length) gg.lords = rebuilt;

  gg.claimed = new Map();
  for (const l of gg.lords) {
    for (const p of l.holdings) gg.claimed.set(p, l.id);
  }
  gg.fallen = (saved.fallen || []).map((f) => Object.assign({}, f));
  gg.victor = saved.victorId
    ? (gg.lords.find((l) => l.id === saved.victorId) || null)
    : null;
  gg.countryside = (saved.countryside && typeof saved.countryside === 'object')
    ? JSON.parse(JSON.stringify(saved.countryside)) : null;   // V1179_LEVY_FOLK — an older save has no countryside yet
  return gg;
}

// ---------------------------------------------------------------------------
// THE MARCH BOOK
// ---------------------------------------------------------------------------

/**
 * Fields on a March SITE that are worth keeping. Everything not named here is
 * regenerated, which is the point: `larder` and any live ordeal hold functions
 * and must never be written to a save file.
 */
const SITE_KEEP = [
  'kind', 'x', 'y', 'used', 'done', 'spent', 'cleared', 'toll', 'threshold',
  'name', 'owner', 'realm', 'sworn', 'mood', 'price', 'bought',
  'tier', 'seed', 'glyph', 'note', 'claimed', 'visited',
  // v8.70 — what a town is and whose it is survive the save: its setting and
  // trade (open country / deep / Reach), its plane, the lattice town it wears,
  // and the allegiance a taken town had lost on every reload (liege, regard,
  // lean) along with its water (a river town came back dry).
  'planeId', 'setting', 'industry', 'arcana', 'regionTown', 'deep',
  'liege', 'regard', 'lean', '_founded', 'water', 'waterEdge', 'waterName',
  // v8.71 — WHICH town it is: the map it stands on plus its square. Two
  // sections' towns on the same square are two towns.
  'townKey',
  'heldBy',   // v8.74 — the board's holder of the country it stands in
  'nest',     // v10.86 — nests on the March: its people, strength, hoard, clock and bands
  'errand',   // v10.87 — the town's errand: on the town its state, on the § where it leads
  'volunteered',   // v10.93 — volunteers: the season this town last sent men
  'offer', 'stalls', 'chosen',   // V1149_OSTLERS — a road stable's beast and its stalls (its offer had never been kept)
  'repostSeason', 'postHolder', 'postLordId',   // V1248_WARDEN_POSTS — cleared toll-warden repost clock & posting house
  'wallStage', 'siegeScars', 'portalBroke',   // V1249_PLANE_SIEGE — town wall stage, persistent siege scars & portal state
];

/**
 * A FACTION IS STORED BY ID, NEVER BY VALUE.
 *
 * `faction.ruler` carries a `fullName()` method. JSON drops a function without
 * a word, so a stored faction comes back looking complete and throws the first
 * time anything asks a ruler their name. The factions themselves are a pure
 * function of the run seed, so the id is all that needs to travel and the
 * object is re-linked on the far side.
 */
function packSite(o) {
  const out = {};
  for (const k of SITE_KEEP) if (o[k] !== undefined) out[k] = o[k];
  if ((o.kind === 'nest' || o.kind === 'guardian') && o.gone) out.gone = true;   // a razed nest or cleared toll-post stays gone until reposted
  if (o.faction && o.faction.id) out.factionId = o.faction.id;
  // v8.71 — the house a taken town will go back to, by id like its faction.
  if (o.homeFaction && o.homeFaction.id) out.homeFactionId = o.homeFaction.id;
  return out;
}

const MARCH_KEEP = ['w', 'h', 'tiles', 'entry', 'exit', 'x', 'y', 'seen',
                    'day', 'depth', 'unmade', 'moveMax', 'move',
                    // v8.70 — a plane's open country, and the gates every march is cut with
                    'country', 'planeId', 'regionOf', 'fringe', 'gates',
                    // v8.71 — the book key a march was filed under; its towns' keys hang off it
                    'bookKey',
                    // V1175_GEODESY — the plane's relief this March was laid on (thirty hex characters and the window)
                    'geo',
                    // V1147_WRIGHTS — the wrights' improvements and ways
                    'works', 'workSeasons',   // V1147_WRIGHTS_FIXES
                    // v10.99 — red ground already divided, and who on the road noticed
                    'absorbed', 'folkNotice', 'rivalMarks'];

export function serializeMarchBook(book) {
  if (!book) return null;
  const out = {};
  for (const [depth, march] of Object.entries(book)) {
    if (!march) continue;
    const m = {};
    for (const k of MARCH_KEEP) if (march[k] !== undefined) m[k] = march[k];
    m.objects = (march.objects || []).map(packSite);
    if (march.faction && march.faction.id) m.factionId = march.faction.id;
    out[depth] = m;
  }
  return out;
}

/**
 * `paint` is `overworld.paintRealms` — the realm colouring is a pure function
 * of the sites, so it is recomputed rather than stored.
 */
export function restoreMarchBook(saved, paint, factions) {
  const book = {};
  if (!saved) return book;
  const byId = new Map((factions || []).map((f) => [f.id, f]));
  const relink = (o) => {
    const out = Object.assign({}, o);
    if (out.factionId && byId.has(out.factionId)) out.faction = byId.get(out.factionId);
    if (out.homeFactionId && byId.has(out.homeFactionId)) out.homeFaction = byId.get(out.homeFactionId);
    return out;
  };
  for (const [depth, m] of Object.entries(saved)) {
    if (!m || !Array.isArray(m.tiles)) continue;
    const march = relink(m);
    march.objects = (m.objects || []).map(relink);
    march.log = [];
    if (typeof paint === 'function') {
      try { paint(march); } catch (_) { /* a march that will not paint still rides */ }
    }
    book[depth] = march;
  }
  return book;
}

// ---------------------------------------------------------------------------
// SHOP STOCK AND WELL DRAWS — the two actual exploits
// ---------------------------------------------------------------------------

export function serializeShops(townShops) {
  if (!townShops) return {};
  const out = {};
  for (const [key, shops] of Object.entries(townShops)) {
    const built = {};
    for (const [id, stock] of Object.entries(shops || {})) {
      // A scalar on the shelf (the restock stamp `restockedDay`) rides along
      // with the stock, so a town that restocked stays restocked.
      if (Array.isArray(stock)) built[id] = stock.map((it) => Object.assign({}, it));
      else built[id] = stock;
    }
    out[key] = built;
  }
  return out;
}

export function restoreShops(saved) {
  const out = {};
  for (const [key, shops] of Object.entries(saved || {})) {
    const built = {};
    for (const [id, stock] of Object.entries(shops || {})) {
      if (Array.isArray(stock)) built[id] = stock.map((it) => Object.assign({}, it));
      else built[id] = stock;
    }
    out[key] = built;
  }
  return out;
}

/**
 * Home storage is deliberately a plain item ledger. A stored item is not a
 * live kit slot and must never carry methods or references into the rider.
 */
export function serializeHomeStore(homeStore) {
  if (!homeStore) return { items: [], coin: 0 };
  return {
    items: Array.isArray(homeStore.items)
      ? homeStore.items.map((it) => Object.assign({}, it)) : [],
    coin: homeStore.coin | 0,
    planeId: homeStore.planeId || null,
    siteKey: homeStore.siteKey || null,
  };
}

export function restoreHomeStore(saved) {
  if (!saved || typeof saved !== 'object') return { items: [], coin: 0, planeId: null };
  return {
    items: Array.isArray(saved.items)
      ? saved.items.map((it) => Object.assign({}, it)) : [],
    coin: saved.coin | 0,
    planeId: saved.planeId || null,
    siteKey: saved.siteKey || null,
  };
}

/** A well is remembered by plane and position, because the plane regenerates. */
export function springKey(depth, sp) {
  return `${depth | 0}:${sp.x | 0},${sp.y | 0}`;
}

// ---------------------------------------------------------------------------
// SELF-CHECK — round-trip each structure and assert on the far side.
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  // --- the Great Game, including the Set and the Map -----------------------
  const fakeFaction = { id: 'f1', name: 'a house' };
  const gg = {
    turn: 12, era: 3, boardCap: 35, victor: null, fallen: [], playerCoalition: 6,
    lords: [
      { id: 'f1', name: 'a house', faction: fakeFaction, agenda: AGENDAS.expand,
        power: 30, research: 4, holdings: new Set(['material', 'fire']),
        favour: 2, pact: true, beaten: true, lastAct: 'took something', arms: { blazon: 'Or' } },
      { id: 'f1-cadet7', name: 'a cadet', faction: fakeFaction, cadetOf: 'f1',
        agenda: AGENDAS.hoard, power: 9, research: 0,
        holdings: new Set(['rime']), favour: 0, lastAct: 'was given a third' },
      { id: 'you', isPlayer: true, name: 'you', holdings: new Set(['aether']),
        power: 10, research: 0, favour: 0 },
    ],
  };
  gg.victor = gg.lords[0];
  const packed = JSON.parse(JSON.stringify(serializeGreatGame(gg)));

  if (packed.lords.length !== 2) {
    problems.push(`the player was written into the board file (${packed.lords.length} lords)`);
  }
  if (!Array.isArray(packed.lords[0].holdings)) {
    problems.push('holdings did not survive as an array — a Set JSONs to {}');
  }

  const fresh = {
    turn: 0, era: 3, boardCap: 35, victor: null, fallen: [], claimed: new Map(),
    lords: [
      { id: 'f1', name: 'a house', faction: fakeFaction, agenda: AGENDAS.keep,
        power: 18, research: 0, holdings: new Set(['material']), favour: 0,
        lastAct: '', arms: { blazon: 'Or' } },
    ],
  };
  restoreGreatGame(fresh, packed);
  if (fresh.turn !== 12) problems.push('the turn count did not restore');
  if ((fresh.playerCoalition | 0) !== 6) problems.push('the board coalition tally did not restore (V1177)');
  if (fresh.lords.length !== 2) problems.push(`expected 2 lords back, got ${fresh.lords.length}`);
  const back = fresh.lords.find((l) => l.id === 'f1');
  if (!back || !(back.holdings instanceof Set)) problems.push('holdings did not come back as a Set');
  else if (!back.holdings.has('fire')) problems.push('a conquest was lost across the save');
  if (back && !(back.pact && back.beaten)) problems.push('a pact or a Lists beating was lost across the save (V1177)');
  const cadet = fresh.lords.find((l) => l.id === 'f1-cadet7');
  if (!cadet) problems.push('a cadet branch did not survive the save');
  else if (!cadet.arms) problems.push('a restored cadet branch has no coat');
  if (fresh.claimed.get('fire') !== 'f1') problems.push('the claimed map was not rebuilt');
  if (!fresh.victor || fresh.victor.id !== 'f1') problems.push('the victor did not restore');

  // --- the March book, and the function-bearing larder ---------------------
  const book = {
    1: {
      w: 2, h: 1, tiles: [['plains', 'hill']], entry: [0, 0], exit: [1, 0],
      x: 0, y: 0, seen: [[true, false]], day: 3, depth: 1, unmade: 2,
      objects: [
        { kind: 'town', x: 1, y: 0, used: true, name: 'a seat',
          // The trap: a live ordeal, holding a function.
          larder: { ordeal: { stages: [{ def: { test: () => true } }] } } },
        { kind: 'descent', x: 1, y: 0 },
      ],
      log: [{ text: 'transient' }],
    },
  };
  const liveFaction = { id: 'fx', name: 'a power', ruler: { fullName() { return 'a ruler'; } } };
  book[1].faction = liveFaction;
  book[1].objects[0].faction = liveFaction;
  const mpacked = JSON.parse(JSON.stringify(serializeMarchBook(book)));
  if (/fullName/.test(JSON.stringify(mpacked))) {
    problems.push('a faction was stored by value; its ruler method is already gone');
  }
  const mback = restoreMarchBook(mpacked, null, [liveFaction]);
  if (!mback[1]) problems.push('the March book lost its only march');
  else {
    if (mback[1].unmade !== 2) problems.push('the Unmaking was reset by a save');
    if (!mback[1].seen[0][0]) problems.push('the fog of war was reset by a save');
    const town = mback[1].objects.find((o) => o.kind === 'town');
    if (!town) problems.push('a March site was lost');
    else {
      if (!town.used) problems.push('a used site came back unused — the exploit is open');
      if ('larder' in town) {
        problems.push('a live ordeal was written to the save file; its test() is gone and it can never be passed');
      }
      if (town.faction && typeof town.faction.ruler !== 'object') {
        problems.push('a faction came back as a stub rather than the real thing');
      }
    }
  }

  // --- shops: the exploit itself ------------------------------------------
  const shops = { '2:4,5': { provisioner: [{ id: 'rope', price: 3 }] } };
  const sback = restoreShops(JSON.parse(JSON.stringify(serializeShops(shops))));
  if (!sback['2:4,5'] || !sback['2:4,5'].provisioner) problems.push('shop stock did not round-trip');
  else if (sback['2:4,5'].provisioner.length !== 1) problems.push('a bought-out shelf refilled itself');

  const home = restoreHomeStore(JSON.parse(JSON.stringify(serializeHomeStore({
    items: [{ id: 'rope', name: 'rope' }], coin: 7, planeId: 'material',
  }))));
  if (home.items.length !== 1 || home.coin !== 7 || home.planeId !== 'material') {
    problems.push('Home storage did not round-trip');
  }

  if (springKey(3, { x: 7, y: 9 }) !== '3:7,9') problems.push('the spring key is not stable');
  return problems;
}
