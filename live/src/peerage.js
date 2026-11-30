// ============================================================================
// THE PEERAGE — one ladder, many mouths.
//
// The Surveyor files a holding the same wherever it sits. The houses do not
// agree what to call the person who holds it. Each rung carries several
// styles — some filed in the old Assize tongue, some from farther planes,
// some the Guild never admitted and uses anyway. A house keeps one style
// for the journey. Go `peerage.go` is the landed reference (parcels × planes).
// House Minor is still anything short of a whole plane.
// ============================================================================

import { feminize, marchVariant, nameSex, sexOf } from './gender.js';   // v10.97 — a woman's mouth, and the marquess's lady varies by house

function T(name, style, styleF) { return { name, style, styleF: styleF || style }; }

// holdings: 99 = extra rung (world or invented). Player sittings still
// climb baron / viscount / earl / marquess / duke / prince / emperor.
// Power and parcels×planes unlock the extras so the roads stay various.
export const PEERS = [
  { id: 'baron', name: 'baron', style: 'Baron of', styleF: 'Baroness of',
    minor: true, parcels: 1, planes: 0, holdings: 1, power: 12, coronet: 'baron', weight: 0,
    titles: [T('baron', 'Baron of', 'Baroness of'), T('thane', 'Thane of'),
      T('sheikh', 'Sheikh of', 'Shaykha of'), T('bey', 'Bey of'), T('laird', 'Laird of'),
      T('tuan', 'Tuan of'), T('hedge-thane', 'Hedge-Thane of')] },
  { id: 'jarl', name: 'jarl', style: 'Jarl of',
    minor: true, parcels: 2, planes: 0, holdings: 99, power: 16, coronet: 'baron', weight: 1,
    titles: [T('jarl', 'Jarl of'), T('boyar', 'Boyar of', 'Boyarina of'), T('beg', 'Beg of'),
      T('hersir', 'Hersir of'), T('nobile', 'Nobile of'), T('temnik', 'Temnik of'),
      T('seal-thane', 'Seal-Thane of')] },
  { id: 'viscount', name: 'viscount', style: 'Viscount of', styleF: 'Viscountess of',
    minor: true, parcels: 3, planes: 0, holdings: 2, power: 22, coronet: 'viscount', weight: 2,
    titles: [T('viscount', 'Viscount of', 'Viscountess of'), T('zaim', 'Zaim of'),
      T('vidame', 'Vidame of'), T('ban', 'Ban of'), T('vicomte', 'Vicomte of', 'Vicomtesse of'),
      T('komes', 'Komes of'), T('toparch', 'Toparch of')] },
  { id: 'graf', name: 'graf', style: 'Graf of', styleF: 'Gräfin of',
    minor: true, parcels: 4, planes: 0, holdings: 99, power: 28, coronet: 'viscount', weight: 3,
    titles: [T('graf', 'Graf of', 'Gräfin of'), T('count', 'Count of', 'Countess of'),
      T('voivode', 'Voivode of'), T('satrap', 'Satrap of'), T('comes', 'Comes of'),
      T('ispan', 'Ispan of'), T('moongate-count', 'Moongate-Count of')] },
  { id: 'writthane', name: 'writ-thane', style: 'Writ-Thane of',
    minor: true, parcels: 5, planes: 0, holdings: 99, power: 32, coronet: 'viscount', weight: 4,
    titles: [T('writ-thane', 'Writ-Thane of'), T('kiln-thane', 'Kiln-Thane of'),
      T('rime-thane', 'Rime-Thane of'), T('hedge-clerk', 'Hedge-Clerk of'),
      T('thin-warden', 'Thin-Warden of'), T('cinder-thane', 'Cinder-Thane of'),
      T('salt-thane', 'Salt-Thane of')] },
  { id: 'earl', name: 'earl', style: 'Stanchiar-Earl of', styleF: 'Stanchiar-Countess of',
    minor: false, parcels: 6, planes: 1, holdings: 3, power: 36, coronet: 'earl', weight: 5,
    titles: [T('earl', 'Stanchiar-Earl of', 'Stanchiar-Countess of'), T('stanchiar', 'Stanchiar of'),
      T('ealdorman', 'Ealdorman of'), T('shehu', 'Shehu of'), T('landgrave', 'Landgrave of'),
      T('nizam', 'Nizam of'), T('plane-jarl', 'Plane-Jarl of')] },
  { id: 'emir', name: 'emir', style: 'High Emir of', styleF: 'High Emira of',
    minor: false, parcels: 8, planes: 1, holdings: 99, power: 42, coronet: 'earl', weight: 6,
    titles: [T('high emir', 'High Emir of', 'High Emira of'), T('atabeg', 'Atabeg of'),
      T('hospodar', 'Hospodar of'), T('nawab', 'Nawab of'), T('wali', 'Wali of'),
      T('pasha', 'Pasha of'), T('stanchion-emir', 'Stanchion-Emir of')] },
  { id: 'cadastre', name: 'cadastre-lord', style: 'Cadastre-Lord of',
    minor: false, parcels: 9, planes: 1, holdings: 99, power: 46, coronet: 'earl', weight: 7,
    titles: [T('cadastre-lord', 'Cadastre-Lord of'), T('tithe-lord', 'Tithe-Lord of'),
      T('parcel-warden', 'Parcel-Warden of'), T('surveyor-lord', 'Surveyor-Lord of'),
      T('plate-holder', 'Plate-Holder of'), T('filed-lord', 'Filed-Lord of'),
      T('yield-thane', 'Yield-Thane of')] },
  { id: 'marquess', name: 'marquess', style: 'Stanchiar-Marquess of', styleF: 'Stanchiar-Marchioness of',
    minor: false, parcels: 10, planes: 1, holdings: 4, power: 50, coronet: 'marquess', weight: 8,
    titles: [T('marquess', 'Stanchiar-Marquess of', 'Stanchiar-Marchioness of'), T('marchwarden', 'Marchwarden of'),
      T('margrave', 'Margrave of'), T('shugo', 'Shugo of'), T('markiz', 'Markiz of'),
      T('jiedushi', 'Jiedushi of'), T('ash-marquess', 'Ash-Marquess of')] },
  { id: 'raja', name: 'raja', style: 'Raja of', styleF: 'Rani of',
    minor: false, parcels: 12, planes: 1, holdings: 99, power: 56, coronet: 'marquess', weight: 9,
    titles: [T('raja', 'Raja of', 'Rani of'), T('maharaja', 'Maharaja of', 'Maharani of'),
      T('oba', 'Oba of'), T('mwami', 'Mwami of'), T('tlatoani', 'Tlatoani of'),
      T('kabaka', 'Kabaka of'), T('moon-raja', 'Moon-Raja of')] },
  { id: 'rimwarden', name: 'rim-warden', style: 'Rim-Warden of',
    minor: false, parcels: 13, planes: 1, holdings: 99, power: 60, coronet: 'marquess', weight: 10,
    titles: [T('rim-warden', 'Rim-Warden of'), T('nail-warden', 'Nail-Warden of'),
      T('march-rim', 'March-Rim of'), T('border-seal', 'Border-Seal of'),
      T('plane-rim', 'Plane-Rim of'), T('stanchion-rim', 'Stanchion-Rim of'),
      T('thin-rim', 'Thin-Rim of')] },
  { id: 'duke', name: 'duke', style: 'Stanchiar-Duke of', styleF: 'Stanchiar-Duchess of',
    minor: false, parcels: 14, planes: 2, holdings: 5, power: 66, coronet: 'duke', weight: 11,
    titles: [T('duke', 'Stanchiar-Duke of', 'Stanchiar-Duchess of'), T('archduke', 'Archduke of', 'Archduchess of'),
      T('grand duke', 'Grand Duke of', 'Grand Duchess of'), T('shogun', 'Shogun of'),
      T('herceg', 'Herceg of'), T('grandee', 'Grandee of'), T('kiln-duke', 'Kiln-Duke of')] },
  { id: 'khan', name: 'khan', style: 'Khan of', styleF: 'Khatun of',
    minor: false, parcels: 16, planes: 2, holdings: 99, power: 70, coronet: 'duke', weight: 12,
    titles: [T('khan', 'Khan of', 'Khatun of'), T('khagan', 'Khagan of'), T('gurkhan', 'Gurkhan of'),
      T('noyan', 'Noyan of'), T('tarkhan', 'Tarkhan of'), T('orlok', 'Orlok of'),
      T('steppe-stanchiar', 'Steppe-Stanchiar of')] },
  { id: 'daimyo', name: 'daimyo', style: 'Daimyo of',
    minor: false, parcels: 18, planes: 2, holdings: 99, power: 74, coronet: 'duke', weight: 13,
    titles: [T('daimyo', 'Daimyo of'), T('taiko', 'Taiko of'), T('kuge', 'Kuge of'),
      T('kokushu', 'Kokushu of'), T('banner-lord', 'Banner-Lord of'),
      T('gate-daimyo', 'Gate-Daimyo of'), T('plane-daimyo', 'Plane-Daimyo of')] },
  { id: 'unmaker', name: 'unmaking-duke', style: 'Unmaking-Duke of',
    minor: false, parcels: 19, planes: 2, holdings: 99, power: 76, coronet: 'duke', weight: 14,
    titles: [T('unmaking-duke', 'Unmaking-Duke of'), T('cinder-duke', 'Cinder-Duke of'),
      T('void-duke', 'Void-Duke of'), T('unmade-lord', 'Unmade-Lord of'),
      T('ash-duke', 'Ash-Duke of'), T('thinning-duke', 'Thinning-Duke of'),
      T('orda-lord', 'Orda-Lord of')] },
  { id: 'prince', name: 'prince', style: 'Prince of the Assize of', styleF: 'Princess of the Assize of',
    minor: false, parcels: 20, planes: 3, holdings: 6, power: 80, coronet: 'prince', weight: 15,
    titles: [T('prince', 'Prince of the Assize of', 'Princess of the Assize of'),
      T('infante', 'Infante of', 'Infanta of'), T('tsarevich', 'Tsarevich of', 'Tsarevna of'),
      T('morza', 'Morza of'), T('assize-prince', 'Assize-Prince of'),
      T('seal-prince', 'Seal-Prince of'), T('bench-prince', 'Bench-Prince of')] },
  { id: 'knyaz', name: 'knyaz', style: 'Knyaz of', styleF: 'Knyaginya of',
    minor: false, parcels: 23, planes: 3, holdings: 99, power: 86, coronet: 'prince', weight: 16,
    titles: [T('knyaz', 'Knyaz of', 'Knyaginya of'), T('veliky knyaz', 'Veliky Knyaz of'),
      T('despot', 'Despot of'), T('exarch', 'Exarch of'), T('sebastokrator', 'Sebastokrator of'),
      T('rime-knyaz', 'Rime-Knyaz of'), T('caesar', 'Caesar of')] },
  { id: 'ninefold', name: 'ninefold', style: 'Ninefold of',
    minor: false, parcels: 24, planes: 3, holdings: 99, power: 88, coronet: 'prince', weight: 17,
    titles: [T('ninefold', 'Ninefold of'), T('ninefold-knyaz', 'Ninefold-Knyaz of'),
      T('ninefold-lord', 'Ninefold-Lord of'), T('plane-paramount', 'Plane-Paramount of'),
      T('seal-nine', 'Seal-Nine of'), T('stanchiar-nine', 'Stanchiar-Nine of'),
      T('moongate-prince', 'Moongate-Prince of')] },
  { id: 'archon', name: 'archon', style: 'Archon of',
    minor: false, parcels: 26, planes: 4, holdings: 99, power: 92, coronet: 'prince', weight: 18,
    titles: [T('archon', 'Archon of'), T('hierarch', 'Hierarch of'), T('aeon', 'Aeon of'),
      T('phylarch', 'Phylarch of'), T('tetrarch', 'Tetrarch of'),
      T('stanchiar-paramount', 'Stanchiar-Paramount of'), T('void-archon', 'Void-Archon of')] },
  { id: 'emperor', name: 'emperor', style: 'Emperor of the Known', styleF: 'Empress of the Known',
    minor: false, parcels: 30, planes: 5, holdings: 7, power: 100, coronet: 'emperor', weight: 19,
    titles: [T('emperor', 'Emperor of the Known', 'Empress of the Known'),
      T('basileus', 'Basileus of the Known', 'Basilissa of the Known'),
      T('padishah', 'Padishah of the Known'), T('huangdi', 'Huangdi of the Known'),
      T('shahanshah', 'Shahanshah of the Known'), T('qaghan', 'Qaghan of the Known'),
      T('nail-emperor', 'Emperor of the Nail')] },
];

// ============================================================================
// THE CEILING OF THE AGE — nobody outranks the world's own history.
//
// v3.30. The heraldry already refuses to be anachronistic: `heraldAge` starts
// at 0 and the shields begin as 12th-century natal coats, a field and one
// thing, accruing quarterings only as the tree forces them. The PEERAGE was
// not held to the same rule, so a freshly-folded world could open with a Duke
// standing on plane one — a hierarchy with no history behind it, which reads
// as scenery rather than as consequence.
//
// So the two dials are now the same dial. At the opening of a world the
// tallest thing standing is a BARON. There is no Emperor, which is the whole
// reason the Imperial Seat is sittable at all — and there is no Duke either,
// because a duchy is something a century of consolidation produces.
//
// A house climbs past the ceiling only by OUTLIVING it: the world folds, the
// age advances, and the ranks that were unreachable open up. Revenue and
// resource decide WHO climbs (see greatgame.js `consolidate`); the age decides
// HOW HIGH anyone may climb at all.
//
// Indexed by era 0..5 and expressed in PEERS[].weight, so inserting a new rung
// between two others does not silently move the ceiling.
// ============================================================================

export const AGE_CEILING = [
  0,    // era 0 — baron, and nothing above it. The world has no history yet.
  2,    // era 1 — viscounts. Somebody has held two things long enough.
  5,    // era 2 — earls. A whole plane answers to one hall.
  8,    // era 3 — marquesses. The marches are worth warding.
  11,   // era 4 — rim-wardens: everything short of a duchy.
  19,   // era 5 — the ladder is open to the top, Seat included.
];

/** The tallest rung the world's history can currently support. */
export function ceilingFor(era) {
  const i = Math.max(0, Math.min(AGE_CEILING.length - 1, era | 0));
  return AGE_CEILING[i];
}

/**
 * Clamp a computed rank down to what the age allows.
 *
 * Returns the same object when nothing is capped, so callers can compare by
 * identity to find out whether the age actually bit.
 */
export function capToAge(peer, era) {
  if (!peer) return peer;
  const lid = ceilingFor(era);
  if ((peer.weight | 0) <= lid) return peer;
  let best = PEERS[0];
  for (const d of PEERS) if ((d.weight | 0) <= lid) best = d;
  return best;
}

/** Old dignity ids still resolve. */
export const DIGNITY_ALIAS = {
  hedge: 'baron',
  stanchiar: 'earl',
  marcher: 'duke',
};

export const DIGNITY_WEIGHT = (() => {
  const o = { hedge: 0 };
  for (const p of PEERS) {
    o[p.id] = p.weight;
    if (p.name) o[p.name] = p.weight;
    for (const t of (p.titles || [])) {
      if (t && t.name) o[t.name] = p.weight;
    }
  }
  const earl = PEERS.find((p) => p.id === 'earl');
  const duke = PEERS.find((p) => p.id === 'duke');
  if (earl) o.stanchiar = earl.weight;
  if (duke) o.marcher = duke.weight;
  return o;
})();

/** Foot first, then the first two peerages a liege can grant. */
export const FOOT = ['drover', 'runner', 'spearman', 'serjeant', 'armiger', 'household', 'knight', 'baron'];

export function peerById(id) {
  const key = DIGNITY_ALIAS[id] || id;
  return PEERS.find((p) => p.id === key) || null;
}

/** A house keeps one mouth for the journey. */
export function titleOf(peer, key) {
  if (!peer) return { name: 'unlanded', style: 'of', styleF: 'of' };
  const titles = peer.titles && peer.titles.length ? peer.titles : [peer];
  let h = 0;
  const s = String(key == null ? peer.id : key);
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) >>> 0;
  return titles[h % titles.length];
}

function highest(...ranks) {
  let best = null;
  for (const r of ranks) {
    if (r && (!best || r.weight > best.weight)) best = r;
  }
  return best;
}

/**
 * Landed dignity from parcels × planes. Twin of go/peerage.go dignityFor.
 * A whole plane is still the Minor/Major boundary.
 */
export function dignityFor(parcels, planes) {
  let best = PEERS[0];
  for (const d of PEERS) {
    if (parcels >= d.parcels && planes >= d.planes) best = d;
  }
  return best;
}

export function rankByHoldings(n, emperor) {
  if (emperor) return peerById('emperor');
  let best = null;
  for (const d of PEERS) if ((n | 0) >= d.holdings) best = d;
  return best;
}

export function rankByPower(power) {
  let best = null;
  for (const d of PEERS) if ((power | 0) >= d.power) best = d;
  return best;
}

/**
 * Great Game / folk lord — whichever reading is kinder.
 *
 * `era` (v3.30) is the world's `heraldAge`. Pass it and no lord may stand
 * taller than the age allows: a world with no history has barons and nothing
 * else. Omit it and the old uncapped behaviour is unchanged, so every existing
 * caller keeps working — the cap is opt-in at the call site.
 *
 * The Emperor is exempt only when somebody has actually WON. A victor is a
 * fact about the world, not a rank the world grew into.
 */
export function rankOfLord(lord, era) {
  if (!lord) return null;
  if (lord.emperor || lord.isVictor) {
    const e = peerById('emperor');
    return Object.assign({}, e, { shown: titleOf(e, lord.id || lord.name) });
  }
  const hold = lord.holdings;
  const n = hold
    ? (typeof hold.size === 'number' ? hold.size : hold.length)
    : (lord.planes | 0);
  const parcels = lord.parcels | 0;
  const planes = lord.planes | 0;
  const byLand = (parcels || planes) ? dignityFor(Math.max(parcels, 1), planes) : null;
  let r = highest(byLand, rankByHoldings(n | 0, false), rankByPower(lord.power | 0));
  if (!r) return null;
  r = belowTheSeat(r);          // v8.70 — one Emperor: whoever holds the Seat, nobody else
  if (era != null) r = capToAge(r, era);
  return Object.assign({}, r, { shown: titleOf(r, lord.id || lord.name || r.id) });
}

/**
 * A HOUSE CAN FALL OUT OF THE PEERAGE ENTIRELY.
 *
 * v3.30, and it is the half of the ladder nobody had written: everything in
 * this file climbs. But a baron who loses the one parcel that made him a baron
 * is not a lesser baron — he is a cavalier again, with a horse and a grievance
 * and nothing to file. That is the same condition the player starts in, which
 * is what makes it interesting: the game already knows how to draw that
 * person, and already knows how to let them offer you their service.
 *
 * Returns what the fall looks like, or null if the house still stands:
 *   { from, to, landless, mayRetain }
 * `mayRetain` is the hook the folk system reads — a fallen lord with nothing
 * left and no grudge will take wages from somebody who is still riding.
 */
export function fallOf(lord, era) {
  if (!lord) return null;
  const was = lord.wasRank || null;
  const now = rankOfLord(lord, era);
  const hold = lord.holdings;
  const n = hold
    ? (typeof hold.size === 'number' ? hold.size : hold.length)
    : (lord.planes | 0);
  const landless = !n && !(lord.parcels | 0);
  if (!landless && (!was || !now || (now.weight | 0) >= (was.weight | 0))) return null;
  return {
    from: was ? was.name : (now ? now.name : 'a house'),
    to: landless ? 'a cavalier' : (now ? now.name : 'a cavalier'),
    landless,
    // Spite is the thing that stops a fallen lord taking service. A house that
    // blames YOU for the fall rides off instead.
    mayRetain: landless && (lord.favour | 0) >= 0 && !lord.blamesPlayer,
  };
}

/** How many campaign seasons an oath takes to settle into its target dignity. */
export const FEALTY_RISE_TURNS = 4;

const CORONET_LADDER = ['baron', 'viscount', 'earl', 'marquess', 'duke', 'prince'];

/**
 * The next filed dignity above this one, by coronet. A marquis (marquess
 * coronet) walks to duke. The Seat is never granted by somebody kneeling.
 */
export function coronetStepAbove(peer) {
  const cor = (peer && peer.coronet) || 'baron';
  let i = CORONET_LADDER.indexOf(cor);
  if (i < 0) i = 0;
  const next = CORONET_LADDER[Math.min(CORONET_LADDER.length - 1, i + 1)];
  if (next === 'prince' && cor !== 'duke') return peerById('duke');
  return peerById(next) || peerById('duke');
}

/** Where the oath has reached, from baron toward the target. */
export function rankAlongFealty(fr) {
  if (!fr) return peerById('baron');
  const from = peerById(fr.fromId) || peerById('baron');
  const toward = peerById(fr.towardId) || peerById('duke');
  const dur = Math.max(1, fr.duration | 0);
  const t = Math.min(1, (fr.progress | 0) / dur);
  const w = Math.round(from.weight + (toward.weight - from.weight) * t);
  let best = from;
  for (const p of PEERS) {
    if (p.id === 'emperor') continue;
    if (p.weight <= w && p.weight >= from.weight) best = p;
  }
  return best;
}

/**
 * Start (or raise) the rapid road from a provisional baron toward one
 * coronet above the sworn lord. A marquis puts duke at the far end.
 * Does not lower an existing target.
 */
export function beginFealtyRise(ascent, swornPeer, byName) {
  if (!ascent) return null;
  const from = peerById('baron');
  let toward = coronetStepAbove(swornPeer || from);
  if (toward && from && toward.weight <= from.weight) toward = coronetStepAbove(from);
  if (!toward || toward.id === 'emperor') toward = peerById('duke');
  const existing = ascent.fealtyRise;
  if (existing && (existing.towardWeight | 0) >= (toward.weight | 0)) return existing;
  const keep = existing ? (existing.progress | 0) : 0;
  ascent.fealtyRise = {
    fromId: from.id,
    towardId: toward.id,
    towardWeight: toward.weight | 0,
    progress: keep,
    duration: FEALTY_RISE_TURNS,
    by: byName || (existing && existing.by) || 'a sworn house',
  };
  return ascent.fealtyRise;
}

/** Advance one season. Returns what the roll now files, or null if settled. */
export function tickFealtyRise(ascent) {
  const fr = ascent && ascent.fealtyRise;
  if (!fr || (fr.progress | 0) >= (fr.duration | 0)) return null;
  fr.progress = (fr.progress | 0) + 1;
  const now = rankAlongFealty(fr);
  const toward = peerById(fr.towardId) || peerById('duke');
  const done = (fr.progress | 0) >= (fr.duration | 0);
  return { now, toward, done, by: fr.by, progress: fr.progress | 0, duration: fr.duration | 0 };
}

/** The seated cavalier's rank. No holdings, no title — still just riding. */
export function rankOfAscent(ascent) {
  if (!ascent) return null;
  if (ascent.emperor) return peerById('emperor');
  const n = (ascent.holdings || []).length;
  // v6.96 — A TENANT TOWN IS STILL YOURS. Followers who snatch a hall
  // on Y file it as a client with `tenantOf`; the resolver counts it
  // the same as a writ you named yourself.
  const towns = (ascent.clients || []).length;
  // v6.80 — SWORN GROUND IS THE FOLLOWING, NOT THE FILING. Adding a
  // marquis's parcels here made a cavalier a duke the same afternoon.
  // Personal sittings and power earn a dignity; an oath starts at baron
  // and climbs `fealtyRise` over a few seasons.
  const earned = (!n && !towns) ? null : highest(
    rankByHoldings(Math.max(n, towns ? 1 : 0), false),
    rankByPower(ascent.power | 0),
    planesOfAscent(ascent),
  );
  let r = earned;
  if (ascent.fealtyRise) {
    r = highest(r, rankAlongFealty(ascent.fealtyRise));
    if (!r && n) r = peerById('baron');
  }
  if (r && r.id === 'emperor') return peerById('duke');
  return r;
}

/**
 * The rank the plane dimension alone earns: how many WHOLE planes the rider
 * holds, through the same parcels×planes table Go's `dignityFor` reads.
 * A rider with a whole plane is at least an earl (the first Major); a rider
 * with two is at least a duke. Falls back to null when neither is true, so
 * the parcel/power readings carry a Minor rider exactly as before.
 */
function planesOfAscent(ascent) {
  // Self-contained: peerage.js cannot import ascent.js (ascent imports this
  // module for the rank), so the plane tests are recomputed here from the
  // same fields — a holding's `folds` is how many of its plane's nine
  // parcels it covers. Kept in step with ascent.js planeLedger/wholePlanes.
  // V1188_CONSUMMATE — capacity is stamped on the holding; an eight-cell plane is whole at eight
  const capOf = (h) => (h && Number.isInteger(h.parcelCapacity) && h.parcelCapacity > 0) ? h.parcelCapacity : 9;
  const parcelsOf = (h) => Math.max(1, Math.min(capOf(h), 1 + ((h && h.folds) | 0)));
  const holdings = (ascent && ascent.holdings) || [];
  const whole = holdings.filter((h) => h && parcelsOf(h) >= capOf(h));
  const thirds = holdings.filter((h) => h && parcelsOf(h) >= Math.ceil(capOf(h) / 3));
  const w = whole.length;
  if (!w && thirds.length < 2) return null;
  const parcels = holdings.reduce((a, h) => a + parcelsOf(h), 0);
  // A Marcher reaching across planes reads as at least one whole plane's
  // worth of ground — the table's `planes` column counts whole planes.
  const planes = w + (thirds.length >= 2 ? 1 : 0);
  return dignityFor(Math.max(parcels, whole.reduce((a, h) => a + capOf(h), 0)), planes);   // V1188_CONSUMMATE
}

/** String the standings table has always printed. */
export function rankOf(power) {
  const r = belowTheSeat(rankByPower(power));   // v8.70 — power alone never crowns
  return r ? r.name : 'unlanded';
}

/**
 * v8.70 — THERE IS ONE EMPEROR. A rank READ from land, holdings or power is
 * capped one rung below the Seat; only the house that holds the Seat (the
 * explicit flag rankOfLord checks first) is the Emperor. Returns the peer
 * unchanged unless it is the emperor.
 */
export function belowTheSeat(peer) {
  if (!peer || peer.id !== 'emperor') return peer;
  const i = PEERS.findIndex((p) => p.id === 'emperor');
  return i > 0 ? PEERS[i - 1] : peer;
}

function ladyMouth(style, key) {
  return String(style || '').replace(/\b(Marchioness|Marquess|Marquis)\b/g, () => marchVariant(key));
}

export function styleOf(peer, feminine, key) {
  if (!peer) return '';
  if (!feminine) return peer.style || '';
  const k = key || peer.id || '';
  const paired = peer.styleF && peer.styleF !== peer.style;
  const base = paired ? peer.styleF : feminize(peer.style, k);
  return ladyMouth(base, k);
}

/** True when this person is a woman. A stored sex wins. A silent record may still be read from the name. */
export function womanOf(who) {
  if (!who) return false;
  const known = sexOf(who);
  if (known) return known === 'f';
  return nameSex(who.name || who.given || who.personal) === 'f';
}

export function titleCase(s) {
  const t = String(s || '');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

/**
 * A viscount may knight. An earl may raise a baron. You cannot grant
 * a dignity you do not outrank — that is the subinfeudation.
 */
export function nextVassalRung(current, liege) {
  const cur = current | 0;
  const next = Math.min(FOOT.length - 1, cur + 1);
  if (next <= 5) return next;
  if (!liege) return cur;
  if (next === 6 && liege.weight >= peerById('viscount').weight) return 6;
  if (next === 7 && liege.weight >= peerById('earl').weight) return 7;
  return cur;
}

export function rungFromHighest(highestRung) {
  const r = highestRung | 0;
  if (r >= 5) return peerById('emperor');
  if (r >= 4) return peerById('earl');
  if (r >= 3) return peerById('viscount');
  if (r >= 2) return peerById('baron');
  return null;
}

export function rememberPeer(register, peerId) {
  if (!register || !peerId) return false;
  const order = PEERS.map((p) => p.id);
  const prev = order.indexOf(register.highestPeer);
  const next = order.indexOf(peerId);
  if (next > prev) {
    register.highestPeer = peerId;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// CORONETS — British crest coronets, drawn small, for the splash horse
// and for any shield that has earned one.
//
// Baron: four pearls. Viscount: many pearls. Earl: pearls on points
// with strawberry leaves. Marquess: leaves and pearls. Duke: leaves.
// Prince / Emperor: closed crown, arches, orb.
// ---------------------------------------------------------------------------
export function drawCoronet(ctx, kind, x, y, w, h) {
  if (!kind || !ctx) return;
  const k = DIGNITY_ALIAS[kind] || kind;
  ctx.save();
  const gold = '#e8c268';
  const pearl = '#f4f1e8';
  const cap = '#6e2338';
  const cx = x + w / 2;
  const base = y + h * 0.78;
  const rw = w * 0.44;
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.ellipse(cx, base - h * 0.16, rw * 0.92, h * 0.28, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.fillRect(cx - rw, base - h * 0.10, rw * 2, Math.max(2, h * 0.12));
  const pearlAt = (px, py, r) => {
    ctx.fillStyle = pearl;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  };
  const leafAt = (px, py, s) => {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(px, py - s);
    ctx.quadraticCurveTo(px + s * 0.7, py - s * 0.15, px, py + s * 0.15);
    ctx.quadraticCurveTo(px - s * 0.7, py - s * 0.15, px, py - s);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px - s * 0.38, py - s * 0.08, s * 0.28, s * 0.18, -0.5, 0, Math.PI * 2);
    ctx.ellipse(px + s * 0.38, py - s * 0.08, s * 0.28, s * 0.18, 0.5, 0, Math.PI * 2);
    ctx.fill();
  };
  const pr = Math.max(1.4, w * 0.07);
  const ly = base - h * 0.22;
  if (k === 'baron') {
    for (let i = 0; i < 4; i++) pearlAt(cx - rw * 0.72 + (rw * 1.44) * (i / 3), ly, pr);
  } else if (k === 'viscount') {
    for (let i = 0; i < 7; i++) pearlAt(cx - rw * 0.82 + (rw * 1.64) * (i / 6), ly, pr * 0.72);
  } else if (k === 'earl') {
    for (let i = 0; i < 5; i++) {
      const px = cx - rw * 0.78 + (rw * 1.56) * (i / 4);
      ctx.strokeStyle = gold;
      ctx.lineWidth = Math.max(1, w * 0.04);
      ctx.beginPath();
      ctx.moveTo(px, base - h * 0.08);
      ctx.lineTo(px, ly - pr);
      ctx.stroke();
      pearlAt(px, ly - pr, pr * 0.85);
    }
    leafAt(cx - rw * 0.38, ly + h * 0.04, pr * 1.1);
    leafAt(cx + rw * 0.38, ly + h * 0.04, pr * 1.1);
  } else if (k === 'marquess') {
    leafAt(cx - rw * 0.62, ly, pr * 1.35);
    leafAt(cx, ly - pr * 0.2, pr * 1.45);
    leafAt(cx + rw * 0.62, ly, pr * 1.35);
    pearlAt(cx - rw * 0.30, ly + pr * 0.2, pr * 0.8);
    pearlAt(cx + rw * 0.30, ly + pr * 0.2, pr * 0.8);
  } else if (k === 'duke') {
    for (let i = 0; i < 5; i++) {
      leafAt(cx - rw * 0.76 + (rw * 1.52) * (i / 4), ly - (i === 2 ? pr * 0.3 : 0), pr * 1.25);
    }
  } else {
    // prince / emperor — closed crown
    ctx.strokeStyle = gold;
    ctx.lineWidth = Math.max(1.2, w * 0.055);
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.85, base - h * 0.08);
    ctx.quadraticCurveTo(cx, y + h * 0.08, cx + rw * 0.85, base - h * 0.08);
    ctx.stroke();
    if (k === 'emperor') {
      ctx.beginPath();
      ctx.moveTo(cx - rw * 0.55, base - h * 0.08);
      ctx.quadraticCurveTo(cx, y + h * 0.18, cx + rw * 0.55, base - h * 0.08);
      ctx.stroke();
    }
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.12, pr * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(cx - pr * 0.15, y + h * 0.02, pr * 0.3, pr * 0.7);
    ctx.fillRect(cx - pr * 0.45, y + h * 0.06, pr * 0.9, pr * 0.22);
    if (k === 'emperor') {
      pearlAt(cx - rw * 0.5, ly, pr * 0.7);
      pearlAt(cx + rw * 0.5, ly, pr * 0.7);
    }
  }
  ctx.restore();
}

// ============================================================================
// SELF-CHECK — the ceiling and the fall, asserted rather than assumed.
// ============================================================================
export function selfCheck() {
  const problems = [];

  // 1. A world with no history has barons and nothing taller.
  const mighty = { id: 'x', name: 'a great house', power: 100, holdings: new Set(['a', 'b', 'c', 'd', 'e', 'f']) };
  const young = rankOfLord(mighty, 0);
  if (!young || young.id !== 'baron') {
    problems.push(`era 0 produced ${young && young.id} — the opening world must top out at baron`);
  }

  // 2. The ceiling must rise, and never fall, as the age advances.
  let prev = -1;
  for (let era = 0; era <= 5; era++) {
    const r = rankOfLord(mighty, era);
    const w = r ? (r.weight | 0) : -1;
    if (w < prev) problems.push(`the ceiling fell between era ${era - 1} and ${era}`);
    prev = w;
  }

  // 3. At the last age the ladder is fully open, or the Seat is unwinnable.
  if (ceilingFor(5) < 19) problems.push('era 5 does not reach the Seat');

  // 3b. v8.70 — ONE EMPEROR. Two vast houses at the last age are both one rung
  //     below the Seat; only the victor is the Emperor.
  {
    const vast = (id) => ({ id, name: id, power: 5000, holdings: new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']), parcels: 40, planes: 6 });
    const a = rankOfLord(vast('a'), 5), b = rankOfLord(vast('b'), 5);
    if ((a && a.id === 'emperor') || (b && b.id === 'emperor')) problems.push('a house read as Emperor by its power alone');
    const v = rankOfLord(Object.assign(vast('v'), { isVictor: true }), 5);
    if (!v || v.id !== 'emperor') problems.push('the victor is not the Emperor');
    if (rankOf(99999) === 'emperor') problems.push('the standings string crowns by power');
  }

  // 4. Omitting the era must not cap anything — every existing caller relies
  //    on that, and a silent behaviour change here would be invisible.
  const uncapped = rankOfLord(mighty);
  if (!uncapped || (uncapped.weight | 0) <= 0) {
    problems.push('an era-less call was capped anyway');
  }

  // 5. A house that loses its last parcel falls out of the peerage entirely,
  //    and may then take service — which is how a rival becomes a retainer.
  const fallen = {
    id: 'y', name: 'a broken house', power: 0, holdings: new Set(),
    wasRank: peerById('baron'), favour: 0,
  };
  const f = fallOf(fallen, 3);
  if (!f) problems.push('a landless ex-baron did not register as a fall');
  else {
    if (!f.landless) problems.push('a house with no holdings is not landless');
    if (!f.mayRetain) problems.push('a landless, unspiteful ex-lord will not take service');
    if (f.to !== 'a cavalier') problems.push(`a fallen house became "${f.to}", not a cavalier`);
  }

  // 6. Blame closes the door. A house that holds YOU responsible rides off.
  const spiteful = Object.assign({}, fallen, { blamesPlayer: true });
  const sf = fallOf(spiteful, 3);
  if (sf && sf.mayRetain) problems.push('a house that blames you still offers service');

  // 7. v6.80 — A MARQUIS KNEELING DOES NOT MINT A DUKE THE SAME DAY.
  {
    const a = {
      holdings: [{ planeId: 'material' }],
      power: 8,
      swornLords: [{ parcels: 12, power: 80 }],
      fealtyRise: { fromId: 'baron', towardId: 'duke', progress: 0, duration: 4, towardWeight: 11 },
    };
    const r0 = rankOfAscent(a);
    if (!r0 || r0.id !== 'baron') {
      problems.push(`a marquis oath filed ${r0 && r0.id} on the first day — it must be a baron`);
    }
    const marquis = peerById('marquess');
    const toward = coronetStepAbove(marquis);
    if (!toward || toward.id !== 'duke') {
      problems.push(`a marquis oath aims at ${toward && toward.id}, not duke`);
    }
    a.fealtyRise.progress = 4;
    const r1 = rankOfAscent(a);
    if (!r1 || r1.id !== 'duke') {
      problems.push(`a settled marquis oath filed ${r1 && r1.id}, not duke`);
    }
    const landOnly = {
      holdings: [{ planeId: 'material' }],
      power: 8,
      swornLords: [{ parcels: 12, power: 80 }],
    };
    const r2 = rankOfAscent(landOnly);
    if (r2 && (r2.weight | 0) > 2) {
      problems.push('sworn parcels still minted a high dignity without an oath settling');
    }
  }

  // 8. v6.96 — A TENANT TOWN FILES THE SAME AS A WRIT YOU NAMED.
  {
    const tenanted = {
      holdings: [],
      clients: [{ name: 'Quickford', tenantOf: 'hesk', tenantName: 'Hesk' }],
      power: 2,
    };
    const named = {
      holdings: [],
      clients: [{ name: 'Quickford' }],
      power: 2,
    };
    const rT = rankOfAscent(tenanted);
    const rN = rankOfAscent(named);
    if (!rT || rT.id !== 'baron') {
      problems.push(`a tenant town filed ${rT && rT.id}, not baron`);
    }
    if ((rT && rT.id) !== (rN && rN.id)) {
      problems.push('a tenant town did not file the same as a writ you named');
    }
  }

  // 9. A standing house is not a fall.
  const standing = { id: 'z', name: 'a house', power: 40, holdings: new Set(['a']), wasRank: peerById('baron') };
  if (fallOf(standing, 3)) problems.push('a house that still holds ground read as fallen');

  // 10. v10.97 — a woman is styled in her own mouth. A house keeps one.
  {
    const baron = peerById('baron');
    if (styleOf(baron, true, 'house-a') !== 'Baroness of') problems.push('a baroness was styled baron');
    if (styleOf(baron, false, 'house-a') !== 'Baron of') problems.push('a baron was styled baroness');
    const mq = peerById('marquess');
    const a = styleOf(mq, true, 'house-a');
    if (a !== styleOf(mq, true, 'house-a')) problems.push('a house changed its lady-style');
    if (!/Marchioness|Marquise|Marchesa|Marchess/.test(a)) problems.push('a marcher lady was styled ' + a);
    if (/\bMarquess\b/.test(a)) problems.push('a marcher lady kept the man\'s style');
    const mouths = new Set();
    for (let i = 0; i < 24; i++) mouths.add(styleOf(mq, true, 'house-' + i));
    if (mouths.size < 2) problems.push('every house was given the same lady-style');
  }

  return problems;
}
