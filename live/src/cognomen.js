// ============================================================================
// COGNOMEN - V1214_COGNOMEN (Riders 12.14, Claude Opus 5.5). What they'll call you.
//
// Douglas, 2026-11-13: the player earns a cognomen for slaying a certain monster a lot, and certainly for slaying a great Edge beast;
// humorously Latin; any Great Game house can earn one too; Claude decides the tally and a fail rate that applies even with enough
// kills; an Edge Unique's tally is one kill. ROADMAP V1213_SOON_COGNOMEN holds the decision:
//   TALLY of a lesser kind = ceil(TALLY_WEIGHT / mass) HEADS of that kind slain on fields the house fought (heads are V1213's view:
//         men / scaledoctrine.massOf): ogre 9, sky-reaver 10, gnoll and bugbear 19, beastman 24, lizardfolk 28, hobgoblin 31,
//         kobold / goblin / boggart / troglodyte / wolf 40.
//   FAIL: once the tally is met, each further field on which that kind falls to the house rolls - BESTOW 30 %, 70 % it does not stick
//         (the song is sung about someone else that season). Never more than one roll a kind a field.
//   EDGE UNIQUE: one kill, no roll - certain.
//   A house wears at most MAX_NAMES; an Edge cognomen outranks a lesser one in the style; the FIRST earned is kept for the Chronicle.
// The ledger lives on the holder (the rider's `ascent`, a Great Game lord later): { slain: {kind: heads}, names: [kind], first, at }.
// 12.14 credits the PLAYER's house from the field's own count; the Great Game houses (the same function, their board battles) are 12.15.
// ============================================================================
import * as SCALE from './scaledoctrine.js';
import * as STAGE from './monsterstage.js';

export const MARK = 'V1214_COGNOMEN';
export const TALLY_WEIGHT = 40;
export const BESTOW = 0.30;
export const MAX_NAMES = 3;

/** The names: [the house's dog-Latin, what the alehouse means by it]. One per lesser kind, one per Edge Unique. */
export const NAMES = {
  kobold: ['Koboldorum Flagellum', 'Scourge of Kobolds'],
  goblin: ['Goblinifugax', 'Who Sends Goblins Running'],
  boggart: ['Domus Purgator', 'Cleaner of Houses'],
  gnoll: ['Gnollicida', 'Gnoll-Slayer'],
  bugbear: ['Ursicimicida', 'Slayer of the Bug-Bear, Both Halves'],
  ogre: ['Ogrifragus', 'Ogre-Breaker'],
  troglodyte: ['Nasus Fortis', 'Of the Stout Nose'],
  lizard: ['Lacertomachus', 'Who Fights Lizards'],
  hobgoblin: ['Hobgoblinicida Iterum', 'Hobgoblin-Slayer, Again'],
  beastman: ['Cornuum Contemptor', 'Despiser of Horns'],
  sky: ['Caelipraedonicida', 'Slayer of the Sky-Thieves'],
  wolf: ['Lupifugax', 'Who Sends Wolves Running'],
  oculant: ['Oculi Extinctor', 'Snuffer of the Eye'],
  maulwyrm: ['Vermifrangens', 'Worm-Breaker'],
  hoarlevian: ['Leviathanomachus Frigidus', 'Who Fought the Cold Leviathan'],
  pyrelisk: ['Qui Non Aspexit', 'Who Did Not Look'],
  graveregal: ['Regicida Sepulcralis', 'King-Slayer of the Grave'],
  uncolossus: ['Colossoclastes Rarissimus', 'Breaker of Colossi (Very Rarely)'],
  post: ['Portitorum Terror', 'Terror of the Toll-Takers'],   // V1248_WARDEN_POSTS
};
const EDGE = new Set(['oculant', 'maulwyrm', 'hoarlevian', 'pyrelisk', 'graveregal', 'uncolossus']);
export function isEdge(kind) { return EDGE.has(kind); }

/** The cognomen kind of a field unit's cast: the species' own body kind (kobolds are kobolds, beastmen beastmen), an Edge id, or null. */
export function kindOf(c) {
  if (!c) return null;
  if (c.edge) return EDGE.has(c.id) ? c.id : null;
  const k = (SCALE.SPECIES_KIND && SCALE.SPECIES_KIND[c.id]) || c.kind || c.id;
  return NAMES[k] ? k : null;
}

/** Heads of a kind the house must slay before the roll begins: ceil(40 / mass); an Edge Unique 1. */
export function tallyOf(kind) {
  if (EDGE.has(kind)) return 1;
  if (kind === 'post') return 3;   // V1248_WARDEN_POSTS - three toll-posts broken
  const m = SCALE.massOf ? SCALE.massOf(kind) : 1;
  return Math.ceil(TALLY_WEIGHT / Math.max(1, m));
}

export function ledgerOf(holder) {
  if (!holder) return null;
  if (!holder.cognomen || typeof holder.cognomen !== 'object') holder.cognomen = { slain: {}, names: [], first: null, at: {} };
  const L = holder.cognomen;
  L.slain = L.slain || {}; L.names = L.names || []; L.at = L.at || {};
  return L;
}

/** Give `kind` to the holder (keeping at most MAX_NAMES; an Edge name displaces the lowest lesser one). Returns true if it stuck. */
export function bestow(holder, kind, where) {
  const L = ledgerOf(holder);
  if (!L || !NAMES[kind] || L.names.includes(kind)) return false;
  if (L.names.length >= MAX_NAMES) {
    if (!EDGE.has(kind)) return false;
    const lesser = L.names.filter((k) => !EDGE.has(k));
    if (!lesser.length) return false;
    L.names.splice(L.names.indexOf(lesser[lesser.length - 1]), 1);
  }
  L.names.push(kind);
  if (!L.first) L.first = kind;
  L.at[kind] = where || null;
  return true;
}

/**
 * Credit one DECIDED field to the house that fought on `side` ('left' | 'right'). Each foe unit staged as a creature adds the heads it
 * lost to that kind's tally; a slain Edge Unique bestows at once; a lesser kind past its tally rolls once (rng() < BESTOW).
 * Returns the cognomens bestowed this field: [{ kind, latin, english, edge }].
 */
export function creditField(holder, bf, side, rng = Math.random, where = null) {
  const L = ledgerOf(holder);
  if (!L || !bf) return [];
  const foes = side === 'right' ? (bf.left || []) : (bf.right || []);
  const fell = {};
  for (const u of foes) {
    if (!u) continue;
    let c = null; try { c = STAGE.cast(u); } catch (_) { c = null; }
    const kind = kindOf(c);
    if (!kind) continue;
    if (EDGE.has(kind)) { if ((u.men | 0) <= 0) fell[kind] = (fell[kind] | 0) + 1; continue; }
    const lost = (STAGE.headsOfMen ? STAGE.headsOfMen(u.men0, c) - STAGE.headsOfMen(u.men, c) : (u.men0 | 0) - (u.men | 0));
    if (lost > 0) fell[kind] = (fell[kind] | 0) + lost;
  }
  const out = [];
  for (const [kind, n] of Object.entries(fell)) {
    L.slain[kind] = (L.slain[kind] | 0) + n;
    if (L.names.includes(kind) || L.slain[kind] < tallyOf(kind)) continue;
    const sticks = EDGE.has(kind) || rng() < BESTOW;
    if (sticks && bestow(holder, kind, where)) out.push({ kind, latin: NAMES[kind][0], english: NAMES[kind][1], edge: EDGE.has(kind) });
  }
  return out;
}

/** The house's style: its name and its leading cognomen (an Edge one first), or the bare name. */
export function styleOf(holder, baseName) {
  const L = holder && holder.cognomen;
  if (!L || !L.names || !L.names.length) return baseName || '';
  const lead = L.names.find((k) => EDGE.has(k)) || L.names[0];
  return `${baseName || ''} ${NAMES[lead][0]}`.trim();
}


// ---- V1216_COGNOMEN_HOUSES - deeds that are not a field (a nest razed on the board, an Edge beast felled on a plane or by a house's riders)
/** The cognomen kind of a nest species ('kobolds' -> 'kobold', 'beastmen' -> 'beastman', 'gnolls' -> 'gnoll'), or null. */
export function kindOfSpecies(species) {
  let c = null; try { c = STAGE.cast({ species, fig: { job: 'wing', name: species }, men: 1, men0: 1 }); } catch (_) { c = null; }
  return kindOf(c);
}
/** The Edge Unique of an enemy record ({ type | id, name, glyph }), or null for anything else. */
export function kindOfEdgeEnemy(e) {
  if (!e) return null;
  let c = null; try { c = STAGE.cast({ fig: { job: 'outsider', id: e.type || e.id, name: e.name, glyph: e.glyph, heads: 1 }, men: 1, men0: 1 }); } catch (_) { c = null; }
  return kindOf(c);
}
/** Heads of a kind in `men` man-equivalents (12.13's view: men / mass); an Edge Unique is one. */
export function headsOf(kind, men) {
  if (EDGE.has(kind)) return 1;
  const m = SCALE.massOf ? SCALE.massOf(kind) : 1;
  return Math.max(0, Math.round((men | 0) / Math.max(1, m)));
}
/** Credit `heads` of `kind` to the holder from a deed that was not a field; the same rule as creditField. Returns the names bestowed. */
export function creditKills(holder, kind, heads, rng = Math.random, where = null) {
  const L = ledgerOf(holder);
  if (!L || !kind || !NAMES[kind] || !((heads | 0) > 0)) return [];
  L.slain[kind] = (L.slain[kind] | 0) + (heads | 0);
  if (L.names.includes(kind) || L.slain[kind] < tallyOf(kind)) return [];
  const sticks = EDGE.has(kind) || rng() < BESTOW;
  return sticks && bestow(holder, kind, where) ? [{ kind, latin: NAMES[kind][0], english: NAMES[kind][1], edge: EDGE.has(kind) }] : [];
}

export function selfCheck() {
  const p = [];
  const want = { ogre: 9, gnoll: 19, bugbear: 19, kobold: 40, goblin: 40, sky: 10, uncolossus: 1 };
  for (const [k, t] of Object.entries(want)) if (tallyOf(k) !== t) p.push(`tally ${k} ${tallyOf(k)} (want ${t})`);
  for (const k of Object.keys(NAMES)) if (!(NAMES[k][0] && NAMES[k][1])) p.push(`${k} has no name`);
  // nine ogres on one field meet the tally; the roll decides
  const ogres = (men) => ({ species: 'ogres', fig: { job: 'wing', name: 'ogres' }, men, men0: 41 });
  const yes = {}, no = {};
  if (creditField(yes, { left: [], right: [ogres(0)] }, 'left', () => 0.1).map((x) => x.kind).join() !== 'ogre') p.push('nine ogres slain and a good roll did not name the house');
  if (creditField(no, { left: [], right: [ogres(0)] }, 'left', () => 0.9).length !== 0) p.push('a bad roll still named the house');
  if ((no.cognomen.slain.ogre | 0) !== 9) p.push(`the tally kept ${no.cognomen.slain.ogre} ogres, not 9`);
  // an Edge Unique slain: certain, whatever the roll
  const ed = {};
  const got = creditField(ed, { left: [], right: [{ fig: { job: 'outsider', name: 'the Un-Colossus', id: 'uncolossus', heads: 1 }, men: 0, men0: 1 }] }, 'left', () => 0.99);
  if (!got.length || got[0].latin !== 'Colossoclastes Rarissimus') p.push('an Un-Colossus slain did not name its slayer');
  if (styleOf(ed, 'House Harness') !== 'House Harness Colossoclastes Rarissimus') p.push('the style does not carry the cognomen');
  // three at most; an Edge name displaces a lesser
  const h = {};
  for (const k of ['gnoll', 'ogre', 'kobold']) bestow(h, k);
  if (bestow(h, 'wolf')) p.push('a fourth lesser name stuck');
  if (!bestow(h, 'pyrelisk') || h.cognomen.names.length !== 3 || !h.cognomen.names.includes('pyrelisk') || h.cognomen.first !== 'gnoll') p.push('an Edge name did not displace a lesser, or the first was lost');
  // V1216_COGNOMEN_HOUSES - a nest razed on the board, an Edge beast felled off the field
  if (kindOfSpecies('kobolds') !== 'kobold' || kindOfSpecies('beastmen') !== 'beastman' || kindOfSpecies('reavers') !== null) p.push('kindOfSpecies');
  if (kindOfEdgeEnemy({ type: 'pyrelisk', name: 'the Pyrelisk', glyph: '\u03a8' }) !== 'pyrelisk' || kindOfEdgeEnemy({ type: 'imp', name: 'fen imp' }) !== null) p.push('kindOfEdgeEnemy');
  { const lord = {}; const a = creditKills(lord, 'ogre', headsOf('ogre', 45), () => 0.1); if (headsOf('ogre', 45) !== 10 || a.length !== 1 || styleOf(lord, 'Lord Aelred') !== 'Lord Aelred Ogrifragus') p.push('a house razing 45 men of ogres was not named'); }
  { const lord = {}; if (creditKills(lord, 'pyrelisk', 1, () => 0.99).length !== 1) p.push('a house felling the Pyrelisk was not named'); }
  // men of the field are never credited
  const men = {};
  if (creditField(men, { left: [], right: [{ fig: { name: 'men' }, men: 0, men0: 400 }] }, 'left', () => 0).length) p.push('men were credited as monsters');
  return p;
}
