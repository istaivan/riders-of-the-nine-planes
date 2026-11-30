// ============================================================================
// EDGE PIECES — what an outsider leaves, worked onto a town. v11.04.
//
// Douglas, 2026-10-16: "we would get unique technologies from dealing with
// the Edge creatures ... more likely from harvesting their gear or dead
// corpse materials" — "really neat things that are limited supply" — "an
// Edge corpse has a byproduct that does faction wide benefits or buffs a town
// or several towns before the corpse's body parts are exhausted" — "what if
// an edge creature gives 4 chunks of blah, and these blah chunks give Gaia's
// Blessing from master of magic ... to like four towns and then you've run
// out of it" — "only certain artisans would be skill-level enough to process
// the Edge creature pieces".
//
// The design was written down the same day (ROADMAP v10.85 note, ledger
// "Later — Edge pieces") and is built here as written:
//
//   A CORPSE IS A SHORT STACK of one material, and the stack runs out. Each
//   of the six outsiders leaves its own: the Oculant's lens-jelly, the
//   Maulwyrm's heartcoal, the Hoar-Leviathan's rime marrow, the Pyrelisk's
//   glaze-shard, the Grave-Regal's root-sap, the Un-Colossus's nail-bone.
//
//   ONE PIECE, ONE TOWN, and then that piece is gone. Root-sap is the
//   ground's blessing (Gaia's Blessing, in this game's words): grain, and a
//   hearth that grows the town by a soul. Heartcoal lifts iron and coin.
//   Rime marrow keeps grain and salt (this game has no frost season to keep
//   them through; the lift is the keeping). Glaze-shard hardens the town's
//   walls: its defence counts fuller. Lens-jelly lifts parchment. Nail-bone
//   is the house-wide one: every town of that house takes a short works lift
//   for four seasons, and the bone is gone.
//
//   ONLY A MATCHING HALL at its third tier or above (townground PROFESSIONS,
//   tier index 2 or 3: a green tower, an ember tower, a rime tower, an
//   umbral tower, an aether tower, and the tier above each) can work a raw
//   piece. A lesser hall refuses, and the piece stays in the purse.
//
// One function, both sides: the lift rides `country.townYield`, which the
// bar's projection and the season's booking both read, for every house's
// towns. Pure: nothing here draws, saves or rolls.
// ============================================================================

/** The six materials. `from` is the outsider's bestiary id (data.js). */
export const PIECES = {
  lensjelly: {
    id: 'lensjelly', name: 'lens-jelly', plural: 'lens-jellies', from: 'oculant', count: 4, hall: 'aether',
    lift: { parchment: 3 }, coin: 0,
    line: 'the clerks read through it, and the copying goes faster',
  },
  heartcoal: {
    id: 'heartcoal', name: 'heartcoal', plural: 'lumps of heartcoal', from: 'maulwyrm', count: 4, hall: 'ember',
    lift: { iron: 3 }, coin: 2,
    line: 'it does not go out, and the forges run on it',
  },
  rimemarrow: {
    id: 'rimemarrow', name: 'rime marrow', plural: 'lengths of rime marrow', from: 'hoarlevian', count: 3, hall: 'rime',
    lift: { grain: 2, salt: 2 }, coin: 0,
    line: 'the granaries keep, and the salt does not weep',
  },
  glazeshard: {
    id: 'glazeshard', name: 'glaze-shard', plural: 'glaze-shards', from: 'pyrelisk', count: 4, hall: 'ember',
    lift: {}, coin: 0, walls: 6,
    line: 'fired into the wall-tops, it turns a blade',
  },
  rootsap: {
    id: 'rootsap', name: 'root-sap', plural: 'vials of root-sap', from: 'graveregal', count: 4, hall: 'verdure',
    lift: { grain: 4 }, coin: 0, hearth: 1,
    line: 'the ground is blessed: the fields come in heavy, and a hearth is lit',
  },
  nailbone: {
    id: 'nailbone', name: 'nail-bone', plural: 'nail-bones', from: 'uncolossus', count: 2, hall: 'umbra',
    lift: {}, coin: 0, houseWide: { coin: 2, seasons: 4 },
    line: 'driven into the house\'s door, it is felt in every town the house holds',
  },
};

export const PIECE_IDS = Object.keys(PIECES);
const BY_OUTSIDER = Object.fromEntries(Object.values(PIECES).map((p) => [p.from, p]));

/** The tier index a hall must reach to work a raw piece (the third tier). */
export const HALL_TIER = 2;

/** What a felled outsider leaves: { piece, n }, or null for anything else. */
export function corpseOf(outsiderId) {
  const p = BY_OUTSIDER[outsiderId];
  return p ? { piece: p, n: p.count } : null;
}

/** A piece in words, counted: "3 vials of root-sap", "a nail-bone". */
export function countWord(id, n) {
  const p = PIECES[id];
  if (!p) return '';
  return (n | 0) === 1 ? `a ${p.name}` : `${n | 0} ${p.plural}`;
}

/** Add a corpse's stack to a purse ({ id: n }). Returns the purse. */
export function addToPurse(purse, piece, n) {
  const out = purse || {};
  if (piece && PIECES[piece.id || piece]) {
    const id = piece.id || piece;
    out[id] = (out[id] | 0) + (n | 0);
  }
  return out;
}

/**
 * May this town's hall work this piece? `slant` is the town's profession
 * ({ id, tier, tierName }) as townground.slantOf rolls it. Returns
 * { ok, why }; `why` names the hall a refusal wanted.
 */
export function canWork(pieceId, slant) {
  const p = PIECES[pieceId];
  if (!p) return { ok: false, why: 'That is not a piece of anything.' };
  if (!slant || slant.id !== p.hall) {
    return { ok: false, why: `Nobody here can work ${p.name}. It wants a ${hallWord(p.hall)}.` };
  }
  if ((slant.tier | 0) < HALL_TIER) {
    return { ok: false, why: `${cap(slant.tierName || 'This hall')} will not touch ${p.name}. It wants a ${hallWord(p.hall)}. The piece stays in the purse.` };
  }
  return { ok: true, why: '' };
}

const HALL_WORD = {
  aether: 'aether tower or the Node Assembly', ember: 'ember tower or the Cinder Synod',
  rime: 'rime tower or the Still Council', umbra: 'umbral tower or the Unlit Chapter',
  verdure: 'green tower or the Bloom Conclave',
};
function hallWord(hall) { return HALL_WORD[hall] || 'hall of its own kind'; }
function cap(s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); }

/**
 * Work one piece onto a town record. Spends the piece from `purse`; writes
 * the lasting part onto `rec.edge` (a list of piece ids), the hearth onto the
 * population, and returns { ok, why, line, houseWide }. `houseWide` is the
 * nail-bone's lift for the caller to lay on every town of the house (it has
 * the house's town list; this module does not).
 */
export function workPiece(purse, rec, pieceId, slant) {
  const p = PIECES[pieceId];
  if (!p || !((purse && purse[pieceId]) | 0)) return { ok: false, why: `You carry no ${p ? p.name : 'such piece'}.` };
  const can = canWork(pieceId, slant);
  if (!can.ok) return can;
  purse[pieceId] = (purse[pieceId] | 0) - 1;
  if (!purse[pieceId]) delete purse[pieceId];
  const town = rec || {};
  if (!p.houseWide) {
    town.edge = (town.edge || []).concat([pieceId]);
    if (p.hearth) {
      town.population = (town.population | 0) + p.hearth;
      // V1140_HEARTHS_MARKER — counted, so the town's census keeps it lit
      town.hearths = (town.hearths | 0) + p.hearth;
    }
  }
  const name = town.name || 'the town';
  return {
    ok: true, why: '',
    line: `${cap(slant.tierName)} at ${name} works the ${p.name}: ${p.line}. The piece is spent.`,
    houseWide: p.houseWide ? { ...p.houseWide, from: pieceId } : null,
  };
}

/** Lay the nail-bone's lift on one town of the house: `seasons` seasons of works. */
export function layHouseLift(rec, lift) {
  if (!rec || !lift) return rec;
  rec.edgeWorks = { coin: lift.coin | 0, left: lift.seasons | 0, from: lift.from };
  return rec;
}

/**
 * What a town's worked pieces send each season: { coin, stores, walls }.
 * Read by country.townYield for every house, so the bar's projection and the
 * season's booking are the same number. A piece's lift is whole: the
 * hall worked it, and what it sends is not halved by the works share.
 */
export const SPOILS_ARMOURY_TIERS = [40, 100, 200];
export const SPOILS_ARMOURY_NAMES = ['unarmed watch', 'stout harness', 'forged mail', 'full plate of the spoils'];

/** v11.11 — Armoury grade (0..3) from a town's accumulated `spoilsFund`. */
export function spoilsArmouryGrade(fund) {
  const f = Math.max(0, fund | 0);
  if (f >= SPOILS_ARMOURY_TIERS[2]) return 3;
  if (f >= SPOILS_ARMOURY_TIERS[1]) return 2;
  if (f >= SPOILS_ARMOURY_TIERS[0]) return 1;
  return 0;
}

/** v11.11 — Guard bonus (+0 / +3 / +6 / +9) from a town's spoils armoury. */
export function spoilsWalls(rec) {
  if (!rec) return 0;
  return spoilsArmouryGrade(rec.spoilsFund | 0) * 3;
}

/**
 * v11.11 — Credit `worth` of spoils (endowment or trade trickle) to a town record.
 * Advances `spoilsFund`, `spoilsArmoury`, and `spoilsHearthPool`.
 */
export function creditSpoils(rec, worth) {
  const w = Math.max(0, worth | 0);
  if (!rec || !w) return { ok: false, worth: 0, gradeWas: 0, gradeNow: 0, rose: false, fund: rec ? (rec.spoilsFund | 0) : 0 };
  const gradeWas = spoilsArmouryGrade(rec.spoilsFund | 0);
  rec.spoilsFund = (rec.spoilsFund | 0) + w;
  rec.spoilsHearthPool = (rec.spoilsHearthPool | 0) + w;
  const gradeNow = spoilsArmouryGrade(rec.spoilsFund | 0);
  rec.spoilsArmoury = gradeNow;
  return { ok: true, worth: w, gradeWas, gradeNow, rose: gradeNow > gradeWas, fund: rec.spoilsFund | 0 };
}

/**
 * v11.11 — Spend 20 worth from `spoilsHearthPool` to light one hearth (+1 soul).
 * Called at the season turn (and once on direct endowment).
 */
export function tickSpoilsHearth(rec) {
  if (!rec || (rec.spoilsHearthPool | 0) < 20) return 0;
  rec.spoilsHearthPool = (rec.spoilsHearthPool | 0) - 20;
  rec.population = Math.max(1, (rec.population | 0) + 1);
  rec.spoilsHearths = (rec.spoilsHearths | 0) + 1;
  return 1;
}

export function edgeLift(rec) {
  const out = { coin: 0, stores: {}, walls: 0 };
  for (const id of (rec && rec.edge) || []) {
    const p = PIECES[id];
    if (!p) continue;
    out.coin += p.coin | 0;
    out.walls += p.walls | 0;
    for (const [k, v] of Object.entries(p.lift || {})) out.stores[k] = (out.stores[k] | 0) + (v | 0);
  }
  const w = rec && rec.edgeWorks;
  if (w && (w.left | 0) > 0) out.coin += w.coin | 0;
  out.walls += spoilsWalls(rec);
  return out;
}

/**
 * v11.05 — one piece changes hands: from `from.edgePurse` to `to.edgePurse`,
 * the piece the giver holds most of. Used for ground taken in war and for a
 * friendly house's gift, for every house alike. Returns the piece id, or null.
 */
export function passOnePiece(from, to) {
  const p = from && from.edgePurse;
  if (!p || !to) return null;
  const id = PIECE_IDS.filter((k) => (p[k] | 0) > 0).sort((a, b) => (p[b] | 0) - (p[a] | 0))[0];
  if (!id) return null;
  p[id] = (p[id] | 0) - 1;
  if (!p[id]) delete p[id];
  to.edgePurse = addToPurse(to.edgePurse || {}, id, 1);
  return id;
}

/** A season passes for a town: the nail-bone's lift counts down, and spoils hearths light (+1 soul per 20 worth). */
export function tickEdge(rec) {
  const w = rec && rec.edgeWorks;
  if (w && (w.left | 0) > 0) w.left = (w.left | 0) - 1;
  tickSpoilsHearth(rec);
  return rec;
}

/**
 * v11.11 — A rival house works one raw piece from its `edgePurse` onto a town
 * it holds whose hall can work it (`towns` is `[{ town, slant }]`), by the
 * same `workPiece` and `layHouseLift` the player uses. Returns `{ ok, piece, town, line, houseWide }` or null.
 */
export function rivalWorkPiece(lord, towns) {
  const p = lord && lord.edgePurse;
  if (!p || !Array.isArray(towns) || !towns.length) return null;
  const held = PIECE_IDS.filter((k) => (p[k] | 0) > 0).sort((a, b) => (p[b] | 0) - (p[a] | 0));
  if (!held.length) return null;
  for (const id of held) {
    for (const entry of towns) {
      if (!entry || !entry.town) continue;
      if (!canWork(id, entry.slant).ok) continue;
      const res = workPiece(p, entry.town, id, entry.slant);
      if (!res.ok) continue;
      if (res.houseWide) {
        for (const t of towns) if (t && t.town) layHouseLift(t.town, res.houseWide);
      }
      return { ok: true, piece: id, town: entry.town, line: res.line, houseWide: res.houseWide };
    }
  }
  return null;
}

export function selfCheck() {
  const problems = [];
  if (PIECE_IDS.length !== 6) problems.push(`there are ${PIECE_IDS.length} materials, not six`);
  const outs = ['oculant', 'maulwyrm', 'hoarlevian', 'pyrelisk', 'graveregal', 'uncolossus'];
  for (const o of outs) if (!corpseOf(o)) problems.push(`${o} leaves nothing`);
  if (corpseOf('goblin')) problems.push('a goblin left an Edge piece');
  const counts = Object.fromEntries(PIECE_IDS.map((id) => [id, PIECES[id].count]));
  if (counts.lensjelly !== 4 || counts.heartcoal !== 4 || counts.rimemarrow !== 3 || counts.glazeshard !== 4 || counts.rootsap !== 4 || counts.nailbone !== 2) {
    problems.push(`the stacks are not as written: ${JSON.stringify(counts)}`);
  }
  // a hedge hall refuses and the piece stays; a green tower works root-sap
  const purse = addToPurse({}, PIECES.rootsap, 4);
  const town = { name: 'Heskford', population: 8 };
  const hedge = workPiece(purse, town, 'rootsap', { id: 'verdure', tier: 0, tierName: 'a hedge-wizard' });
  if (hedge.ok || purse.rootsap !== 4) problems.push('a hedge hall worked root-sap, or spent it');
  const wrong = workPiece(purse, town, 'rootsap', { id: 'ember', tier: 3, tierName: 'the Cinder Synod' });
  if (wrong.ok) problems.push('an ember hall worked root-sap');
  const done = workPiece(purse, town, 'rootsap', { id: 'verdure', tier: 2, tierName: 'a green tower' });
  if (!done.ok || purse.rootsap !== 3 || town.population !== 9) problems.push('a green tower did not work root-sap, or no hearth was lit');
  const lift = edgeLift(town);
  if ((lift.stores.grain | 0) !== 4) problems.push(`root-sap lifted grain by ${lift.stores.grain}`);
  // four pieces bless four towns, then the purse is empty
  for (let i = 0; i < 3; i++) workPiece(purse, { name: `T${i}`, population: 3 }, 'rootsap', { id: 'verdure', tier: 3, tierName: 'the Bloom Conclave' });
  if (purse.rootsap) problems.push('four vials blessed more than four towns');
  if (workPiece(purse, { name: 'T5' }, 'rootsap', { id: 'verdure', tier: 3, tierName: 'the Bloom Conclave' }).ok) problems.push('a fifth town was blessed from an empty purse');
  // the nail-bone is house-wide and runs out after four seasons
  const bones = addToPurse({}, PIECES.nailbone, 2);
  const nb = workPiece(bones, { name: 'Seat' }, 'nailbone', { id: 'umbra', tier: 2, tierName: 'an umbral tower' });
  if (!nb.ok || !nb.houseWide || nb.houseWide.seasons !== 4) problems.push('the nail-bone was not house-wide');
  const t2 = layHouseLift({ name: 'Far' }, nb.houseWide);
  if (edgeLift(t2).coin !== 2) problems.push('the nail-bone lift paid nothing');
  for (let i = 0; i < 4; i++) tickEdge(t2);
  if (edgeLift(t2).coin !== 0) problems.push('the nail-bone lift outlived its four seasons');
  if (edgeLift({ edge: ['glazeshard'] }).walls !== 6) problems.push('glaze-shard did not harden the walls');
  const giver = { edgePurse: { heartcoal: 2, rootsap: 1 } }, taker = {};
  if (passOnePiece(giver, taker) !== 'heartcoal' || giver.edgePurse.heartcoal !== 1 || taker.edgePurse.heartcoal !== 1) problems.push('a piece did not change hands');
  if (passOnePiece({}, taker) !== null) problems.push('an empty purse gave a piece');
  if (countWord('nailbone', 1) !== 'a nail-bone' || countWord('rimemarrow', 3) !== '3 lengths of rime marrow') problems.push('pieces are miscounted in words');
  const rLord = { edgePurse: { heartcoal: 1, nailbone: 1 } };
  const rTowns = [
    { town: { name: 'Cinderkeep', population: 10 }, slant: { id: 'ember', tier: 2, tierName: 'an ember tower' } },
    { town: { name: 'Duskwatch', population: 10 }, slant: { id: 'umbra', tier: 2, tierName: 'an umbral tower' } },
  ];
  const rw1 = rivalWorkPiece(rLord, rTowns);
  if (!rw1 || !rw1.ok || edgeLift(rTowns[0].town).coin !== 2 || (edgeLift(rTowns[0].town).stores.iron | 0) !== 3) problems.push('a rival house did not work heart-coal onto its ember town');
  const rw2 = rivalWorkPiece(rLord, rTowns);
  if (!rw2 || !rw2.ok || !rTowns[0].town.edgeWorks || !rTowns[1].town.edgeWorks) problems.push('a rival house did not lay the nail-bone lift across its towns');
  const spTown = { name: 'Spoilsford', population: 10 };
  const cr1 = creditSpoils(spTown, 65);
  if (!cr1.ok || !cr1.rose || cr1.gradeNow !== 1 || edgeLift(spTown).walls !== 3) problems.push('65 spoils worth did not raise armoury grade 1 (+3 walls)');
  if (tickSpoilsHearth(spTown) !== 1 || spTown.population !== 11) problems.push('spoils hearth pool did not light a hearth (+1 soul)');
  return problems;
}
