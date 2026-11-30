// ============================================================================
// FORMS OF ADDRESS — the main title, the lesser ones they still hold,
// then the names they were called for what they did.
//
// Heraldic roll, not a level string. Highest dignity first, then up to
// five subsidiary titles descending, then cognomens: feats, favours,
// kept dates, and the way they ride. Henry's Fidei Defensor sits in
// that last clause. Twin of go/peerage.go StyleRoll.
// ============================================================================

import { PLANES } from './data.js';
import {
  PEERS, rankOfAscent, rankOfLord, titleOf, styleOf, titleCase, womanOf,
} from './peerage.js';
import { featOf } from './achievements.js';
import { NAMES as DEED_NAMES } from './cognomen.js';   // V1216_COGNOMEN_HOUSES - the names a house EARNS

export const SUBSIDY_CAP = 5;
export const COGNOMEN_CAP = 6;

const FALLBACK_LESSER = [
  { name: 'lord', style: 'Lord of', styleF: 'Lady of' },
  { name: 'keeper', style: 'Keeper of' },
  { name: 'warden', style: 'Warden of' },
  { name: 'thane', style: 'Thane of' },
  { name: 'of', style: 'of' },
];

const NPC_EPITHETS = [
  'the Quiet', 'the Unbudging', 'Longtally', 'the Patient',
  'Ninefold', 'Coldharbour', 'the Younger', 'the Elder',
];

const AGENDA_COG = {
  expand: 'Warden of the Unclaimed',
  hoard: 'of the Deep Purse',
  study: 'Attendant of the Seal',
  war: 'of the Long Ride',
  keep: 'Keeper of What Stands',
  break: 'who would draw the Ninth',
};

function planeName(id) {
  if (!id) return '';
  const p = PLANES.find((x) => x.id === id);
  return (p && p.name) || String(id);
}

/** Styles below the main dignity, highest remaining first. Twin of Go. */
export function lesserStyles(mainPeer) {
  const w = mainPeer && typeof mainPeer.weight === 'number' ? mainPeer.weight : -1;
  const below = PEERS.filter((p) => p.weight < w).slice().sort((a, b) => b.weight - a.weight);
  const out = below.map((p) => ({ name: p.name, style: p.style, styleF: p.styleF || p.style }));
  let i = 0;
  while (out.length < SUBSIDY_CAP) {
    out.push(FALLBACK_LESSER[i % FALLBACK_LESSER.length]);
    i += 1;
  }
  return out.slice(0, SUBSIDY_CAP);
}

export function seatsOfAscent(ascent) {
  // V1143_LANDNAMES — once the game has named the land the house holds
  // (landnames.titleSeats: the principal at the title's own scale, then each
  // smaller scale of the same seat, then other planes' lands), the roll reads it.
  if (ascent && Array.isArray(ascent.landSeats) && ascent.landSeats.length) {
    const named = ascent.landSeats.map((s) => ({ place: s.place, kind: s.kind }));
    for (const c of (ascent.clients || [])) if (c && c.name) named.push({ place: c.name, kind: 'town' });
    return named;
  }
  const seats = [];
  for (const h of (ascent && ascent.holdings) || []) {
    const place = h.planeName || (h.designation ? `Parcel ${h.designation}` : '');
    if (place) seats.push({ place, kind: 'parcel' });
  }
  for (const c of (ascent && ascent.clients) || []) {
    if (c && c.name) seats.push({ place: c.name, kind: 'town' });
  }
  return seats;
}

export function seatsOfLord(lord) {
  const seats = [];
  const hold = lord && lord.holdings;
  const ids = hold
    ? (typeof hold.forEach === 'function' ? Array.from(hold) : (hold.length ? hold : []))
    : [];
  const home = lord && lord.faction && lord.faction.plane;
  if (home) seats.push({ place: planeName(home), kind: 'plane' });
  for (const id of ids) {
    const place = planeName(id);
    if (place && !seats.some((s) => s.place === place)) seats.push({ place, kind: 'plane' });
  }
  return seats;
}

/**
 * Main title plus up to five lesser, descending.
 * seats[0] is the principal; the rest fill the lesser clause.
 */
export function titleRoll(mainPeer, seats, key, feminine) {
  const shown = mainPeer ? titleOf(mainPeer, key) : { name: 'cavalier', style: 'cavalier', styleF: 'cavalier' };
  // v10.97 — a lord's own sex styles the title
  const mainStyle = mainPeer
    ? styleOf(shown, feminine, key)
    : (feminine ? 'cavalière' : 'cavalier');
  const list = [];
  const principal = (seats && seats[0] && seats[0].place) || '';
  list.push({
    kind: 'main',
    style: mainStyle,
    place: principal,
    name: shown.name || (mainPeer && mainPeer.name) || 'cavalier',
  });
  const lesser = lesserStyles(mainPeer);
  const extras = (seats || []).slice(1, 1 + SUBSIDY_CAP);
  for (let i = 0; i < extras.length; i++) {
    const st = lesser[i] || FALLBACK_LESSER[i % FALLBACK_LESSER.length];
    list.push({
      kind: 'lesser',
      style: styleOf({ style: st.style, styleF: st.styleF || st.style, id: key }, feminine, key),
      place: extras[i].place,
      name: st.name,
    });
  }
  return list;
}

function featCognomen(title) {
  const t = String(title || '').trim();
  if (!t) return '';
  if (t.length <= 22) return t;
  const bits = t.split(/\s+/);
  return bits.slice(0, 2).join(' ');
}

/**
 * Table-driven cognomens. Twin of go/peerage.go PickCognomens.
 * Feats, favours, kept dates, then how they ride.
 */
export function pickCognomens(bag) {
  const b = bag || {};
  const out = [];
  const add = (id, name) => {
    if (!name || out.some((c) => c.id === id || c.name === name)) return;
    if (out.length >= COGNOMEN_CAP) return;
    out.push({ id, name });
  };

  const feats = b.feats || [];
  for (let i = feats.length - 1; i >= 0 && out.length < 2; i--) {
    const n = featCognomen(feats[i]);
    if (n) add(`feat-${i}`, n);
  }

  if ((b.questsKept | 0) >= 2 && (b.questsBroke | 0) === 0) {
    add('fidei', 'Defender of the Word');
  } else if ((b.questsKept | 0) >= 1 && (b.questsBroke | 0) === 0) {
    add('oath', 'Oath-Kept');
  }
  if ((b.errandsKept | 0) >= 2) add('errand', 'Errand-Kept');
  if ((b.questsBroke | 0) >= 2) add('late', 'Date-Passed');
  else if ((b.errandsBroke | 0) >= 2) add('late-errand', 'the Late');

  if ((b.returnedKit | 0) >= 2) add('restorer', 'the Restorer');
  else if ((b.returnedKit | 0) >= 1) add('owed', 'who gives back what was owed');
  if ((b.gifts | 0) >= 3) add('open', 'Open-Handed');
  if ((b.favourWarm | 0) >= 3) add('owed-halls', 'Well-Owed');
  else if ((b.favourMax | 0) >= 8) add('friend', 'Friend of the Hall');

  const grazes = b.grazes | 0;
  const kills = b.kills | 0;
  if (grazes >= 12 && grazes * 2 >= Math.max(1, kills)) add('grazer', 'the Grazer');
  if ((b.waited | 0) >= 24 && kills < 8) add('still', 'the Still');
  if ((b.secrets | 0) >= 5) add('hollow', 'Hollow-Finder');
  if ((b.topSpeed | 0) >= 8) add('career', 'Career-Kept');
  if (kills >= 20 && grazes * 3 < kills) add('charge', 'of the Charge');
  if ((b.bounty | 0) >= 3) add('priced', 'the Priced');

  return out.slice(0, COGNOMEN_CAP);
}

export function npcCognomens(lord) {
  const out = [];
  const add = (id, name) => {
    if (!name || out.some((c) => c.id === id)) return;
    if (out.length >= COGNOMEN_CAP) return;
    out.push({ id, name });
  };
  const ag = lord && lord.agenda;
  const agId = (ag && ag.id) || '';
  if (AGENDA_COG[agId]) add('agenda', AGENDA_COG[agId]);
  const act = String((lord && lord.lastAct) || '');
  if (/sold|resents/.test(act)) add('sold', 'who sold a writ');
  else if (/taken the writ|has taken/.test(act)) add('taker', 'Hall-Taker');
  else if (/consolidat/.test(act)) add('con', 'the Consolidating');
  if (lord && lord.covetous) add('covet', 'the Covetous');
  const n = lord && lord.holdings
    ? (typeof lord.holdings.size === 'number' ? lord.holdings.size : (lord.planes | 0))
    : 0;
  if (n >= 3) add('many', 'of Many Seats');
  const key = String((lord && (lord.name || lord.id)) || '');
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  add('epithet', NPC_EPITHETS[h % NPC_EPITHETS.length]);
  return out;
}

function clauseOf(row) {
  if (!row) return '';
  const st = row.style || '';
  if (/Known$/.test(st)) return `${st} Multiverse`;
  if (!row.place) return st;
  if (st === 'of' || st === 'cavalier' || st === 'cavalière') {
    return st === 'of' ? `of ${row.place}` : st;
  }
  return `${st} ${row.place}`;
}

/** Assemble the roll. Twin of go/peerage.go StyleRoll. */
export function styleRoll(name, titles, cognomens) {
  const who = String(name || '').trim();
  const bits = [];
  const rows = titles || [];
  if (rows.length) {
    const head = clauseOf(rows[0]);
    if (who && head) bits.push(`${who}, ${head}`);
    else if (who) bits.push(who);
    else if (head) bits.push(titleCase(head));
    for (let i = 1; i < rows.length; i++) {
      const c = clauseOf(rows[i]);
      if (c) bits.push(c);
    }
  } else if (who) {
    bits.push(who);
  }
  const cogs = (cognomens || []).map((c) => (c && c.name) || c).filter(Boolean);
  if (cogs.length) bits.push(`called ${cogs.join(', ')}`);
  return bits.join(', ');
}

export function shortRoll(name, titles, cognomens) {
  const who = String(name || '').trim();
  const main = titles && titles[0] ? clauseOf(titles[0]) : '';
  const cog = cognomens && cognomens[0] ? ((cognomens[0].name) || cognomens[0]) : '';
  const head = who && main ? `${who}, ${main}` : (main || who || 'a rider');
  return cog ? `${head}, called ${cog}` : head;
}

export function addressPlayer(ascent, bag, feminine) {
  const seats = seatsOfAscent(ascent);
  const peer = rankOfAscent(ascent);
  const key = (ascent && (ascent.houseName || ascent.seatedBy)) || 'you';
  const titles = titleRoll(peer, seats, key, feminine);
  const bagged = pickCognomens(bag);   // V1219_RIDER_COGNOMEN - the earned names (a monster slain enough, an Edge Unique felled) lead
  const earned = deedCognomens(ascent).filter((c) => !bagged.some((b) => b.name === c.name));
  const cogs = earned.concat(bagged).slice(0, COGNOMEN_CAP);
  let who = feminine ? 'a cavalière' : 'a cavalier';   // v11.05 — her noun
  if (ascent && ascent.emperor) who = '';
  else if (ascent && ascent.houseName && !/^a hedge|^the riding/i.test(ascent.houseName)) {
    who = ascent.houseName;
  } else if (peer) {
    who = titleCase((titleOf(peer, key).name) || peer.name);
  }
  return {
    titles,
    cognomens: cogs,
    full: styleRoll(who, titles, cogs),
    short: shortRoll(who, titles, cogs),
  };
}

/** V1216_COGNOMEN_HOUSES - a house's EARNED cognomens (a monster slain enough, an Edge Unique felled; cognomen.js), Edge names first. */
const DEED_EDGE = new Set(['oculant', 'maulwyrm', 'hoarlevian', 'pyrelisk', 'graveregal', 'uncolossus']);
export function deedCognomens(lord) {
  const L = lord && lord.cognomen;
  if (!L || !Array.isArray(L.names)) return [];
  return L.names.filter((k) => DEED_NAMES[k]).sort((a, b) => (DEED_EDGE.has(b) ? 1 : 0) - (DEED_EDGE.has(a) ? 1 : 0))
    .map((k) => ({ id: 'deed:' + k, name: DEED_NAMES[k][0] }));
}

export function addressLord(lord, feminine) {
  if (!lord) return { titles: [], cognomens: [], full: 'a house', short: 'a house' };
  const seats = seatsOfLord(lord);
  const peer = rankOfLord(lord);
  const key = lord.id || lord.name || '';
  const fem = feminine != null ? feminine : womanOf(lord);
  const titles = titleRoll(peer, seats, key, fem);
  const cogs = deedCognomens(lord).concat(npcCognomens(lord)).slice(0, COGNOMEN_CAP);   // V1216_COGNOMEN_HOUSES - earned names lead
  const name = (lord.faction && lord.faction.ruler && typeof lord.faction.ruler.fullName === 'function')
    ? lord.faction.ruler.fullName()
    : (lord.name || 'a lord');
  return {
    titles,
    cognomens: cogs,
    full: styleRoll(name, titles, cogs),
    short: shortRoll(name, titles, cogs),
  };
}

/** First-person recitation. The joke is that they both do this. */
export function introduceAs(roll) {
  const full = (roll && roll.full) || (typeof roll === 'string' ? roll : '');
  const line = String(full || 'a rider').replace(/^I am /i, '');
  return `I am ${line}.`;
}

export function featTitlesFrom(unlocked) {
  const out = [];
  const src = unlocked && typeof unlocked.forEach === 'function'
    ? Array.from(unlocked)
    : (unlocked || []);
  for (const id of src) {
    const f = featOf(id);
    if (f && f.title) out.push(f.title);
  }
  return out;
}
