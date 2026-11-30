// ============================================================================
// HEIRS — v11.44. A house that endures has children, and the eldest rides on.
//
// Douglas, 2026-10-20 (session de29e308):
//   "does that mean that similar to shogun total war the rider eventually
//   marries and has heirs? yes it does. we should after enough seasons start
//   to have heirs. if the rider dies their eldest heir can take over"
//   "they would be immediate retainers that are like 16 years old and then
//   they would themselves get married and have kids within 10 years and each
//   time you get a new Cavalier with a new mount"
//   "decide the seasons in a standard year if it doesnt exist and scope that
//   so it doesnt take forever to get heirs"
//   "as cavaliers the heirs have full attributes and inventory and gear"
//   "back-fill how marriages occur ... more often it's a ranking lord/lady
//   with holdings but it could be prince/princesses that neither Ride nor Rule"
//   "marriage never instantly makes you emperor"
//
// THE CLOCK. A marriage has counted its own seasons since v4.90 (marriage.js
// tickMarriage, once per board turn: each plane arrival and each 48-turn
// tick), and issue comes at ISSUE_AT = 4. The calendar's year is four 90-day
// seasons (calendar.js). An heir of the body arrives at the first issue and
// one more every HEIR_EVERY marriage-seasons after, up to HEIR_MAX.
//
// SIXTEEN, ON ARRIVAL. An heir rides in at sixteen — fostered, as great
// houses fostered their children, at the spouse's hall until they were of an
// age to ride. That is how the years compress without the date lying: the
// child was born at issue, and the household sends them on once they can
// hold a lance. They arrive blooded enough to be mounted (elevation wants 8),
// commanding, on a horse of their own.
//
// THE SPOUSE. Who the rider married is a person now, not a house: a ranking
// lord or lady of the house with holdings of their own when the house is
// great, else a prince or princess of it who neither rides nor rules.
// ============================================================================

/** Marriage-seasons between heirs after the first (a year of the calendar's seasons). */
export const HEIR_EVERY = 4; // V1144_RELAY
import { startingKit, stampBase, basePool, wear } from './kit.js';
import { YEAR_DAYS } from './calendar.js';
/** No more heirs of the body than this. */
export const HEIR_MAX = 5;
/** The age an heir rides in at. */
export const COMES_OF_AGE = 16;

const GIVEN_M = ['Aldric', 'Bran', 'Corwin', 'Dafydd', 'Edric', 'Garran', 'Hollis', 'Ivo', 'Jory', 'Kestrel', 'Lothar', 'Merric', 'Osric', 'Piran', 'Rhodri', 'Tamsin', 'Wystan'];
const GIVEN_F = ['Aveline', 'Brisen', 'Cerys', 'Damaris', 'Elowen', 'Gwenllian', 'Hesper', 'Isolde', 'Juliot', 'Kenna', 'Lowena', 'Morwen', 'Nesta', 'Oriel', 'Rhiannon', 'Senara', 'Wenna'];

function mix(seed, a, b) {
  let h = ((seed | 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (a | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (b | 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

/** How many heirs of the body a marriage has earned by now. */
export function heirsDue(match, issueAt = 4) {
  if (!match) return 0;
  const s = match.seasons | 0;
  if (s < issueAt) return 0;
  return Math.min(HEIR_MAX, 1 + Math.floor((s - issueAt) / HEIR_EVERY));
}

/**
 * The spouse, as a person. A great house (power 14 and up) marries you to a
 * ranking lord or lady with holdings of their own; a lesser one to a prince
 * or princess of the house, who neither rides nor rules.
 */
export function spouseOf(house, seed, riderSex) {
  const h = mix(seed, (house && house.power) | 0, 7);
  const sex = riderSex === 'f' ? 'm' : 'f';
  const names = sex === 'f' ? GIVEN_F : GIVEN_M;
  const given = names[h % names.length];
  const great = ((house && house.power) | 0) >= 14;
  const kind = great
    ? (sex === 'f' ? 'a ranking lady of the house, with holdings of her own' : 'a ranking lord of the house, with holdings of his own')
    : (sex === 'f' ? 'a princess of the house, who neither rides nor rules' : 'a prince of the house, who neither rides nor rules');
  return { given, sex, kind, houseName: (house && house.name) || 'a house' };
}

/**
 * An heir of the body, sixteen, ready to ride. `order` is 1 for the eldest.
 * The fields follow marriage.childrenOf (hpMax AND maxhp, promoted, blooded)
 * so every pane that draws a stepchild draws an heir.
 */
export function makeHeir(order, seed, house) {
  // the birth order enters as a multiplied term, so no seed can cancel it
  // (a seed of base ^ order XORed back against order would)
  const h = mix(seed, Math.imul((order | 0) + 1, 0x2c1b3c6d), 0x4e1);
  const sex = (h & 1) ? 'f' : 'm';
  const names = sex === 'f' ? GIVEN_F : GIVEN_M;
  const name = names[(h >>> 1) % names.length];
  const age = COMES_OF_AGE;
  const kit = startingKit();
  // Use the same real equipment as every other rider. The heir keeps this kit
  // as a retainer, through saves, and when taking the player's saddle.
  for (const slot of ['wield', 'head', 'feet', 'shield']) {
    const pool = basePool(slot);
    if (pool && pool.length) wear(kit, stampBase(pool[0], slot));
  }
  return {
    id: `heir-${house && house.line != null ? house.line + '-' : ''}${order}`,
    name, given: name, kit, purse: 0, essence: 0, xp: 0,
    baseHpMax: 30 + age, baseAtk: 6 + Math.floor(age / 4),
    sex,
    job: 'Heir of the House',
    age,
    blooded: 8,   // elevation.mayMount wants 8: an heir is ready for a horse the day they arrive
    hp: 30 + age, hpMax: 30 + age, maxhp: 30 + age,
    atk: 6 + Math.floor(age / 4),
    alive: true,
    promoted: true,
    heir: true,
    birthOrder: order | 0,
    ofHouse: 'you',
    fosteredAt: (house && house.name) || null,
    generation: (house && house.generation) || 1,
    bornDay: ((house && house.day) | 0) - COMES_OF_AGE * YEAR_DAYS,
  };
}

/** The eldest living heir among these people, or null. */
export function eldestHeir(people) {
  const heirs = (people || []).filter((p) => p && p.heir && p.alive !== false && p.hp > 0);
  heirs.sort((a, b) => ((a.bornDay ?? 0) - (b.bornDay ?? 0)) || (a.birthOrder | 0) - (b.birthOrder | 0));
  return heirs[0] || null;
}

/** The roads to a marriage, as the house page tells them. */
export const MARRIAGE_ROADS = [
  'BY ENVOY: an audience with a house, its terms weighed against your standing, your following, your name and your power (the kernel decides whether they will have you).',
  'TO A RANKING LORD OR LADY: a great house marries you to one of its own with holdings; the dowry is land, and the land is capped at two rungs of the ladder.',
  'TO A PRINCE OR PRINCESS: a lesser house sends a child of the house who neither rides nor rules; less land, the same alliance.',
  'NEVER TO THE THRONE: a marriage lifts as far as the Assize and no further. Nobody marries their way onto the Imperial Seat.',
];

/** Personal fields omitted by the older fixed companion save schema. */
export function snapshot(person) {
  if (!person || !person.heir) return null;
  const out = {};
  for (const key of ['heir', 'sex', 'age', 'bornDay', 'birthOrder', 'ofHouse',
    'fosteredAt', 'generation', 'parentId', 'baseHpMax', 'baseAtk', 'hpMax',
    'maxhp', 'hp', 'atk', '_mountHp',
    'match', 'familySeasons', 'ageAtStart', 'bornHS', 'diedHS', 'parentName', 'otherParent']) {   // V1146_FAMILY
    if (person[key] != null) out[key] = person[key];
  }
  return out;
}

export function ageOf(person, day) {
  return Number.isFinite(person && person.bornDay)
    ? Math.max(0, Math.floor(((day | 0) - person.bornDay) / YEAR_DAYS))
    : (person && person.age) | 0;
}

/** A family roll is people from this run, not generated decorative genealogy. */
export function familyRows(rider, match, people, history, day) {
  const rows = [{ kind: 'lin_family', id: 'rider', name: rider, relation: 'Rider', age: '', mount: '', status: 'Reigning head' }];
  if (match) rows.push({ kind: 'lin_family', id: 'spouse', name: match.spouse ? match.spouse.given : match.houseName,
    relation: 'Spouse', age: '', mount: '', status: match.widowed ? 'Deceased' : match.houseName });
  for (const p of people || []) if (p && p.heir) rows.push({
    kind: 'lin_family', id: p.id, name: p.name, relation: 'House heir', age: ageOf(p, day),
    mount: p.mount ? p.mount.name : 'Afoot', status: p.alive !== false && p.hp > 0 ? 'Living' : 'Fallen',
    note: p.fosteredAt ? `Fostered at ${p.fosteredAt}.` : '',
  });
  for (const past of history || []) rows.push({ kind: 'lin_family', id: `past-${rows.length}`,
    name: past.rider, relation: 'Former rider', age: '', mount: '', status: `Fell on day ${past.day}`,
    note: past.match && past.match.spouse ? `Married to ${past.match.spouse.given}.` : '',
  });
  return rows;
}

export function selfCheck() {
  const problems = [];
  if (heirsDue({ seasons: 3 }) !== 0 || heirsDue({ seasons: 4 }) !== 1 || heirsDue({ seasons: 8 }) !== 2 || heirsDue({ seasons: 400 }) !== HEIR_MAX) {
    problems.push('the heirs do not come at issue, then one a year, up to the cap');
  }
  const a = makeHeir(1, 77, { name: 'House X' });
  if (a.age !== COMES_OF_AGE || !a.heir || a.blooded < 8 || !a.name || !(a.hpMax > 0)) problems.push('an heir does not ride in at sixteen, blooded, named');
  if (eldestHeir([makeHeir(2, 1), makeHeir(1, 1), { name: 'x' }]).birthOrder !== 1) problems.push('the eldest is not the first born');
  const sp = spouseOf({ name: 'H', power: 3 }, 9, 'm');
  if (sp.sex !== 'f' || !/princess/.test(sp.kind)) problems.push('a lesser house does not send a princess to a man');
  if (!/lord/.test(spouseOf({ name: 'H', power: 20 }, 9, 'f').kind)) problems.push('a great house does not send a ranking lord to a woman');
  return problems;
}
