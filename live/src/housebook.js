// ============================================================================
// HOUSEBOOK — what the player may know about a house, and the tree it buys.
//
// v6.51. The Great Game already keeps a full subinfeudation tree per house
// (retinue.js `enfeoff`/`chainOf`: captains, and captains under captains, each
// with lances, loyalty and grudges), and the HOUSE plate has printed "THE
// BOARD" — four names and a captain count — since v6.42. What it never let
// the player do was OPEN one. The door is what this module IS.
//
// ── THE GATE IS KNOWLEDGE, NOT POWER ──────────────────────────────────────
// You may look into a house's tree exactly as far as you have EARNED the
// right to look, which is the fog-of-war rule for people instead of tiles:
//
//   NONE (0)     a name you cannot even place. Nothing opens.
//   RUMOUR (1)   the name, the seat, how much board it holds. Once you are in
//                the Game at all, every living house is at least a rumour.
//   DEALINGS (2) you know its power band, its agenda and mood, and the NAMES
//                of its top captains — but a captain's own men stay hidden,
//                because "the liege does not name those men to strangers".
//   THE TREE (3) the whole subinfeudation: every captain, every sub-vassal,
//                their lances, loyalty, grudges and holdings.
//
// What raises the level is affinity, and every bump carries its REASON so the
// pane can say why you may look (the same rule as the audience's provenance:
// a game that will not explain its own reactions teaches nothing):
//
//   · you have spoken to the lord            (lord.met)           -> 2
//   · you have had dealings (favour != 0)                          -> 2
//   · you have walked their towns (townBook)                       -> 2
//   · your ground meets theirs (bordersAny on the lattice)         -> 2
//   · a town of theirs now holds of YOU (a client)                 -> 3
//   · you married into the house, or it sponsors your footman,
//     or its claim on you is open (the Reckoning)                  -> 3
//   · long dealing (favour >= 12 and met)                          -> 3
//   · your own house: the whole tree, obviously                    -> 3
//   · and the rumour floor: the stronger you grow, the more the
//     road talks to you — at very high power, the whole board
//     keeps no secrets from you at all.                           -> floor
//
// Everything here is PURE: given the same game and the same lord it answers
// the same way, so a pane and a harness can never disagree.
// ============================================================================

import { chainOf, rankById } from './retinue.js';
import { bordersAny } from './reach.js';

export const KNOW = { NONE: 0, RUMOUR: 1, DEALINGS: 2, TREE: 3 };
export const KNOW_NAME = ['no claim', 'rumour', 'dealings', 'the tree'];

/**
 * THE FOG GLYPH — v6.52. One mark across every surface (the HOUSE plate's
 * THE BOARD rows, the housebook pane, a lord's parley) that means "this is
 * a man or a number behind the fog": present, counted, and not named.
 */
export const FOG = '☁';

/** The living houses of the board, the player's own excluded. */
export function livingLords(g) {
  return ((g && g.greatGame && g.greatGame.lords) || []).filter((l) => l && !l.isPlayer);
}

export function lordById(g, id) {
  return ((g && g.greatGame && g.greatGame.lords) || []).find((l) => l && l.id === id) || null;
}

/** How much of the board the player IS, in one number. */
export function playerPower(g) {
  return playerPowerParts(g).total;
}

/**
 * V1177_ONE_WEIGHING — the same number, with its scopes named. `board` is
 * the player lord's power on the board's own scale, the only figure
 * comparable house-to-house; `total` is the faction in full (the floor the
 * ground guarantees, plus every sworn house and its parcels). A menu that
 * prints one must say which; a column that mixes them is two answers.
 */
export function playerPowerParts(g) {
  if (!g) return { board: 1, base: 0, sworn: 0, swornParcels: 0, total: 0 };
  const pl = g.greatGame && g.greatGame.playerLord;
  const as = g.ascent || {};
  const board = (pl && pl.power) ? (pl.power | 0) : ((as.power | 0) || 1);
  const sworn = (as.swornLords || []).reduce((n, s) => n + (s.power | 0), 0);
  const swornParcels = (as.swornLords || []).reduce((n, s) => n + (s.parcels | 0), 0);
  const base = Math.max(
    (pl && pl.power) | 0,
    (as.power) | 0,
    ((as.holdings && as.holdings.length) | 0) * 10,
    ((as.clients && as.clients.length) | 0) * 6,
  );
  return { board, base, sworn, swornParcels, total: base + sworn + swornParcels * 4 };
}

/**
 * Have we been inside a town this house holds? FOG OF WAR PERMITTING: a
 * town you have walked (knowFaction, stamped on entry) counts, and so does
 * one whose TILE you have merely seen on the March — the map's own fog is
 * the knowledge here.
 */
function walkedTheirTowns(g, lord) {
  const book = g.marchBook || {};
  const seeds = Object.keys(book);
  for (const seed of seeds) {
    const m = book[seed];
    if (!m || !m.objects) continue;
    for (const o of m.objects) {
      if (o.gone || (o.kind !== 'town' && o.kind !== 'city')) continue;
      if (!o.faction || o.faction.id !== lord.id) continue;
      if (o.knowFaction) return true;
      if (m.seen && m.seen[o.y] && m.seen[o.y][o.x]) return true;
    }
  }
  return false;
}

/** Does the player's own ground touch theirs on the lattice? */
function groundMeets(g, lord) {
  const gg = g.greatGame;
  const pl = gg && gg.playerLord;
  if (!pl || !pl.holdings || !pl.holdings.size || !gg.map) return false;
  for (const h of pl.holdings) {
    if (bordersAny(gg.map, h, lord.holdings)) return true;
  }
  return false;
}

/**
 * HOW MUCH YOU MAY SEE. `g` is the live Game (or anything shaped like it);
 * `lord` is a Great Game house. Returns { level, gates, line }.
 */
export function knowledgeLevel(g, lord) {
  const gates = [];
  if (!g || !lord) return { level: KNOW.NONE, gates, line: '' };
  const gg = g.greatGame;
  const as = g.ascent || {};
  let level = KNOW.NONE;
  const bump = (l, why) => {
    if (l > level) {
      level = l;
      if (why) gates.push(why);
    }
  };

  // YOUR OWN HOUSE — the whole tree, obviously.
  if (lord.isPlayer) {
    bump(KNOW.TREE, 'your own house');
    return { level, gates, line: lineFor(lord, level) };
  }

  if (lord.met) bump(KNOW.DEALINGS, 'you have spoken to them');
  if ((lord.favour | 0) !== 0) bump(KNOW.DEALINGS, 'you have had dealings');
  if (walkedTheirTowns(g, lord)) bump(KNOW.DEALINGS, 'you have walked their towns');
  if (groundMeets(g, lord)) bump(KNOW.DEALINGS, 'your ground meets theirs');

  // A town that came over to you was theirs: they keep nothing from a lord
  // who took their town and left them alive to think about it.
  const client = (as.clients || []).find((c) => c && c.homeFaction && c.homeFaction.id === lord.id);
  if (client) bump(KNOW.TREE, `the town of ${client.name || 'a town'} now holds of you`);

  if (g.marriage && g.marriage.houseId === lord.id) bump(KNOW.TREE, 'you married into the house');
  if (g.kin && g.kin.sponsorId === lord.id) bump(KNOW.TREE, 'the house sponsors your footman');
  if (g.thread && g.thread.claimantId === lord.id) bump(KNOW.TREE, 'their claim against you is open');

  // Long dealing: real business, more than once, in both directions.
  if ((lord.favour | 0) >= 12 && lord.met) bump(KNOW.TREE, 'long dealing with the house');

  // THE RUMOUR FLOOR. Once the player is in the Game at all, the standings
  // name every living house; the stronger the player grows, the more the
  // road talks about the rest.
  const pow = playerPower(g);
  if (gg || pow >= 6) bump(KNOW.RUMOUR, 'a name on the board');
  if (pow >= 60) bump(KNOW.DEALINGS, 'the board talks to you now');
  if (pow >= 110) bump(KNOW.TREE, 'they keep no secrets from you');

  return { level, gates, line: lineFor(lord, level) };
}

/** The one-sentence reading of a house at a knowledge level. */
export function lineFor(lord, level) {
  if (!lord) return '';
  const n = lord.holdings ? lord.holdings.size : 0;
  if (level < KNOW.RUMOUR) return `${lord.name || 'a house'}. A name, and nothing more.`;
  if (level < KNOW.DEALINGS) {
    return `${lord.name || 'a house'} holds ${n} region${n === 1 ? '' : 's'} on the board.`;
  }
  const band = lord.power >= 50 ? 'a great house' : lord.power >= 30 ? 'a middling house' : 'a small house';
  const mood = lord.disposition ? `, and its mood is ${lord.disposition.name || lord.disposition}` : '';
  return `${lord.name} — ${band} (power ${lord.power | 0}), ${n} region${n === 1 ? '' : 's'}${mood}.`;
}

/**
 * THE BOARD'S CENSUS OF A HOUSE — v6.52. Counts everyone can know, names
 * none. This is the "still some info, indirectly gotten" half of the fog:
 * the standings know how many captains stand under a house and how many
 * lances they field, even when a stranger could not put a name to one of
 * them. Pure, so a pane and a harness can never disagree with the board.
 */
export function shapeOf(g, lord) {
  if (!lord) return { captains: 0, subVassals: 0, lances: 0, holdings: 0 };
  const all = chainOf(lord.vassals || []);
  let lances = 0;
  for (const v of all) lances += (v.lances | 0);
  return {
    captains: all.filter((v) => (v.depth | 0) === 0).length,
    subVassals: all.filter((v) => (v.depth | 0) >= 1).length,
    lances,
    holdings: lord.holdings ? lord.holdings.size : 0,
  };
}

/** How many men stand under a captain (his own sub-vassals, recursively). */
function menUnder(captain) {
  let n = 0;
  const walk = (v) => {
    for (const s of v.vassals || []) {
      n++;
      walk(s);
    }
  };
  walk(captain);
  return n;
}

/**
 * THE TREE YOU ARE ALLOWED TO SEE.
 *
 * level >= TREE: the whole subinfeudation, depth-indented, with lances,
 *   loyalty, grudges and holdings.
 * level >= DEALINGS: the top captains, by name and rank; a captain's own men
 *   are a fog row under him — the liege does not name those men to strangers.
 * level >= RUMOUR: no names at all, only the CENSUS as fog rows — how many
 *   captains stand under the house, how many lances they field, how many men
 *   sit below them. Something, where there used to be nothing.
 *
 * Returns [{ id, name, rank, depth, lances, loyalty, grudge, holds, fog }]
 * where `fog` is a truthy reason for rows that are present-but-unreadable.
 */
export function visibleChain(g, lord, level) {
  const rows = [];
  if (!lord || level < KNOW.RUMOUR) return rows;
  const all = chainOf(lord.vassals || []);
  if (level < KNOW.DEALINGS) {
    // RUMOUR — the census, never the names. The board knows how many stand
    // under her and how many lances they field; a rumour repeats only that.
    if (!all.length) return rows;
    const shape = shapeOf(g, lord);
    const lines = [
      `${shape.captains} captain${shape.captains === 1 ? '' : 's'} stand under ${lord.name || 'the house'}`,
      `${shape.lances} lance${shape.lances === 1 ? '' : 's'} in their service`,
    ];
    if (shape.subVassals) {
      lines.push(`${shape.subVassals} ${shape.subVassals === 1 ? 'man' : 'men'} below them`);
    }
    for (let i = 0; i < lines.length; i++) {
      rows.push({
        id: `${lord.id}/fog${i}`, name: lines[i], rank: '', depth: 0,
        lances: 0, loyalty: 0, grudge: 0, holds: '', fog: 'rumour',
      });
    }
    return rows;
  }
  for (const v of all) {
    if (level < KNOW.TREE && (v.depth | 0) >= 1) {
      // A sub-vassal is a man the liege does not name to strangers; his
      // captain's row already carries the fog line with the count.
      continue;
    }
    const r = rankById(v.rankId);
    rows.push({
      id: v.id,
      name: v.name,
      rank: r.name,
      depth: v.depth | 0,
      lances: v.lances | 0,
      loyalty: v.loyalty | 0,
      grudge: v.grudge | 0,
      holds: v.holds || '',
      fog: false,
    });
    if (level < KNOW.TREE) {
      const under = menUnder(v);
      if (under > 0) rows.push({
        id: `${v.id}/fog`, name: `${FOG} ${under} ${under === 1 ? 'man' : 'men'} under ${v.name} — not named to strangers`,
        rank: '', depth: 1, lances: 0, loyalty: 0, grudge: 0, holds: '', fog: 'dealings',
      });
    }
  }
  return rows;
}

/** The captain chain of a vassal (for re-rooting the pane at a person). */
export function subtreeOf(lord, id) {
  const all = chainOf(lord.vassals || []);
  return all.find((v) => v.id === id) || null;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const mk = (id, over = {}) => Object.assign({
    id, name: `${id} House`, isPlayer: false, power: 24, favour: 0,
    holdings: new Set(['r0,0']), vassals: [], met: false, disposition: { name: 'cool' },
  }, over);

  // NO CLAIM WITHOUT THE GAME.
  {
    const g = {};
    const l = mk('a');
    const k = knowledgeLevel(g, l);
    if (k.level !== KNOW.NONE) problems.push('a nobody knew a house');
    if (k.gates.length) problems.push('no-claim had reasons');
  }

  // THE RUMOUR FLOOR: in the Game, every living house is at least a rumour.
  {
    const g = { greatGame: { lords: [mk('a')] }, ascent: {} };
    const l = g.greatGame.lords[0];
    const k = knowledgeLevel(g, l);
    if (k.level < KNOW.RUMOUR) problems.push('a house in the Game was not even a rumour');
    if (!/holds 1 region/.test(k.line)) problems.push('the rumour line does not name the seat');
  }

  // MET RAISES TO DEALINGS, AND THE MEN STAY FOG.
  {
    const l = mk('b', { met: true, vassals: [
      { id: 'b/v0', name: 'Ferrow of the Vaux road', rankId: 'knight', depth: 0, lances: 6, loyalty: 8, grudge: 0, holds: 'r1,1', vassals: [
        { id: 'b/v0/v0', name: 'Quist of the Rill road', rankId: 'serjeant', depth: 1, lances: 2, loyalty: 7, grudge: 0, holds: null, vassals: [] },
      ] },
    ] });
    const g = { greatGame: { lords: [l] }, ascent: {} };
    const k = knowledgeLevel(g, l);
    if (k.level !== KNOW.DEALINGS) problems.push(`met did not reach dealings (${k.level})`);
    const rows = visibleChain(g, l, k.level);
    if (!rows.length) problems.push('dealings showed no captains');
    if (!rows.some((r) => r.fog)) problems.push('dealings named the sub-vassals');
    if (!rows.some((r) => !r.fog && r.name.includes('Ferrow'))) problems.push('dealings hid the top captains');
  }

  // RUMOUR SHOWS THE CENSUS, NEVER THE NAMES — something instead of nothing.
  {
    const l = mk('r', { vassals: [
      { id: 'r/v0', name: 'Ferrow of the Vaux road', rankId: 'knight', depth: 0, lances: 6, loyalty: 8, grudge: 0, holds: 'r1,1', vassals: [
        { id: 'r/v0/v0', name: 'Quist of the Rill road', rankId: 'serjeant', depth: 1, lances: 2, loyalty: 7, grudge: 0, holds: null, vassals: [] },
      ] },
    ] });
    const g = { greatGame: { lords: [l] }, ascent: {} };
    const k = knowledgeLevel(g, l);
    if (k.level !== KNOW.RUMOUR) problems.push(`a house in the Game alone was not rumour (${k.level})`);
    const rows = visibleChain(g, l, k.level);
    if (!rows.length) problems.push('rumour showed nothing at all');
    if (!rows.every((r) => r.fog)) problems.push('rumour named somebody it should not have');
    const words = rows.map((r) => r.name).join(' ');
    if (!/captain[s]? stand[s]? under/.test(words)) problems.push('rumour did not count the captains');
    if (!/lances in their service/.test(words)) problems.push('rumour did not count the lances');
    if (words.includes('Ferrow') || words.includes('Quist')) problems.push('rumour named a captain it only censuses');
    const shape = shapeOf(g, l);
    if (shape.captains !== 1 || shape.subVassals !== 1 || shape.lances !== 8) {
      problems.push(`the census counted wrong (${JSON.stringify(shape)})`);
    }
  }

  // DEALINGS NAMES THE CAPTAINS AND FOGS EACH CAPTAIN'S OWN MEN, WITH A COUNT.
  {
    const l = mk('d2', { met: true, vassals: [
      { id: 'd2/v0', name: 'Ferrow of the Vaux road', rankId: 'knight', depth: 0, lances: 6, loyalty: 8, grudge: 0, holds: 'r1,1', vassals: [
        { id: 'd2/v0/v0', name: 'Quist of the Rill road', rankId: 'serjeant', depth: 1, lances: 2, loyalty: 7, grudge: 0, holds: null, vassals: [] },
        { id: 'd2/v0/v1', name: 'Bass of the Hollow road', rankId: 'serjeant', depth: 1, lances: 1, loyalty: 6, grudge: 0, holds: null, vassals: [] },
      ] },
    ] });
    const g = { greatGame: { lords: [l] }, ascent: {} };
    const k = knowledgeLevel(g, l);
    const rows = visibleChain(g, l, k.level);
    const fog = rows.find((r) => r.fog);
    if (!fog) problems.push('dealings did not fog the men under a captain');
    if (fog && !/2 men under Ferrow/.test(fog.name)) {
      problems.push(`dealings fog row lacks the count (${fog.name})`);
    }
    if (fog && !fog.name.includes(FOG)) problems.push('the fog row does not wear the fog glyph');
    if (rows.some((r) => !r.fog && (r.name.includes('Quist') || r.name.includes('Bass')))) {
      problems.push('dealings named a sub-vassal it must not');
    }
  }

  // THE TREE SHOWS EVERYTHING, AND RE-ROOTS AT A PERSON.
  {
    const sub = { id: 'b/v0/v0', name: 'Quist of the Rill road', rankId: 'serjeant', depth: 1, lances: 2, loyalty: 7, grudge: 0, holds: null, vassals: [] };
    const l = mk('c', { vassals: [
      { id: 'c/v0', name: 'Haldane of the Ossery road', rankId: 'castellan', depth: 0, lances: 9, loyalty: 8, grudge: 0, holds: 'r2,2', vassals: [sub] },
    ] });
    const g = { greatGame: { lords: [l] }, ascent: {} };
    const rows = visibleChain(g, l, KNOW.TREE);
    if (rows.length !== 2) problems.push(`the tree showed ${rows.length} rows, wanted 2`);
    const deepest = rows.find((r) => r.id === sub.id);
    if (!deepest || deepest.depth !== 1) problems.push('the tree did not reach the sub-vassal');
    if (!subtreeOf(l, sub.id)) problems.push('a person could not be re-rooted');
  }

  // A CLIENT TOWN OPENS THE TREE.
  {
    const l = mk('d');
    const g = { greatGame: { lords: [l] }, ascent: { clients: [{ name: 'Gullwater', homeFaction: { id: 'd' } }] } };
    const k = knowledgeLevel(g, l);
    if (k.level < KNOW.TREE) problems.push('a client town did not open the tree');
  }

  // THE POWER FLOOR LIFTS EVERYONE.
  {
    const l = mk('e');
    const g = { greatGame: { lords: [l] }, ascent: { power: 120 } };
    const k = knowledgeLevel(g, l);
    if (k.level < KNOW.TREE) problems.push('a very powerful rider was still refused the tree');
  }

  // PURE: the same game and lord answer the same way.
  {
    const l = mk('f', { met: true, favour: 3 });
    const g = { greatGame: { lords: [l] }, ascent: {} };
    const a = JSON.stringify(knowledgeLevel(g, l));
    const b = JSON.stringify(knowledgeLevel(g, l));
    if (a !== b) problems.push('knowledgeLevel is not pure');
    if (livingLords(g).length !== 1) problems.push('livingLords counted wrong');
    if (lordById(g, 'f') !== l) problems.push('lordById missed a living lord');
  }

  return problems;
}
