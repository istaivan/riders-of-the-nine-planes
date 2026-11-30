// ============================================================================
// THE ASCENT — a rider who holds ground, and may one day take the Seat.
//
// ROADMAP §2g.i step 1, and it is the only step that matters until it is
// interesting on its own: a rider can HOLD a parcel, KEEP it, LOSE it, and
// feel both. Nothing else. The HUD strip and the gated Almanac page ship
// in the same sitting (§2g.ii — a rung is not done until all three exist).
//
// The original Great Game contract said "you are not playing that game."
// The later design superseded it: you accidentally become a head of state.
// This file is the join. Early on you are still a shock to other lords'
// boards. Once seated, your name is on the cadastre, and they can take
// what you hold.
// ============================================================================

import { parcelFor } from './cadastre.js';
import { rankOfAscent, titleCase, rememberPeer, titleOf } from './peerage.js';
import { feminize } from './gender.js';   // v11.05 — the rider's rank in her form
import { wageBill } from './companions.js';
import { shapeOf } from './reach.js'; // V1131_GEOMETRY
import { TACTICS_DEFAULT_PLAYER, clampTactics } from './tactics.js';   // V1226_TACTICS_STAT

export const RUNG = {
  rider: 0,
  retained: 1,
  seated: 2,
  housed: 3,
  assize: 4,
  emperor: 5,
};

export const RUNG_LABEL = [
  'a cavalier',
  'esquire',
  'baron',
  'viscount',
  'of the Assize',
  'Emperor of the Known Multiverse',
];

export function emptyAscent() {
  return {
    rung: 0,
    holdings: [],
    houseName: null,
    arms: null,
    power: 0,
    lastLost: null,
    emperor: false,
    patents: [],
    generation: 0,
    seasons: 0,
    seatedBy: null,
    clients: [],
    swornLords: [],
    fealtyRise: null,
    tactics: TACTICS_DEFAULT_PLAYER,
  };
}

/** Parcels sworn houses still hold of you. Faction ground, not the cadastre. */
export function swornParcelsOf(ascent) {
  return ((ascent && ascent.swornLords) || []).reduce((n, s) => n + (s.parcels | 0), 0);
}

/** Power sworn houses still bring. Standing is the following, not only the sheet. */
export function swornPowerOf(ascent) {
  return ((ascent && ascent.swornLords) || []).reduce((n, s) => n + (s.power | 0), 0);
}

/** Floor party — Ultima 4/5/6 size. The gaggle beyond this is the muster. */
export const PARTY_CAP = 6;
export const PLATOON_AT = 12;
export const OFFICERS_AT = 2;

export const HOST = {
  stirrup: 0,   // cavalier and the assigned footman
  party: 1,     // a company of half a dozen
  platoon: 2,   // a gaggle, not all on the floor
  officers: 3,  // platoon leaders — nearly a manorial lord
};

export const HOST_LABEL = [
  'you and the footman',
  'a company',
  'a platoon',
  'platoon leaders',
];

/** Living followers you CHOSE. The assigned footman does not count. */
export function choseAFollower(party, recruited) {
  const living = (party || []).filter((c) => c && c.alive);
  if (living.length >= 2) return true;
  const extra = (recruited || []).filter((id) => id && id !== 'footman');
  return extra.length > 0;
}

/** True once this journey holds a town or a parcel. That is the lowest lord. */
export function ascentOpen(ascent) {
  return !!(ascent && (
    (ascent.holdings && ascent.holdings.length)
    || (ascent.clients && ascent.clients.length)
    || ascent.emperor
  ));
}

/**
 * A lord who took wages, or still rides in the company as one.
 * Twin of go/regard.go HasSwornLord — JS holds the names; Go holds the flag.
 */
export function hasSwornLord(ascent, party) {
  if (ascent && ((ascent.swornLords || []).length > 0)) return true;
  return (party || []).some((c) => c && c.alive && (c.kind === 'lord' || c.job === 'lord'));
}

/**
 * How green the writ is. Twin of go/regard.go PressGreen.
 *   2 novice      — first sitting, no towns, a few seasons. A new baron.
 *   1 settling    — a second parcel, or a town already come over, or time.
 *   0 established — a house, a handful of towns, or real power.
 */
export function pressGreen(ascent) {
  if (!ascent) return 2;
  const holds = (ascent.holdings || []).length;
  const clients = (ascent.clients || []).length;
  const power = ascent.power | 0;
  const seasons = ascent.seasons | 0;
  if (holds >= 3 || clients >= 3 || power >= 36) return 0;
  if (holds >= 2 || clients >= 1 || seasons >= 3) return 1;
  return 2;
}

/** A promoted follower — the first person who can stand for you. */
export function hasCaptain(party) {
  return (party || []).some((c) => c && c.alive && (c.promoted || /_p$/.test(c.id || '')));
}

function isOfficer(c) {
  return !!(c && (c.promoted || /_p$/.test(c.id || '')));
}

export function hostSize(party, muster) {
  const living = (party || []).filter((c) => c && c.alive).length;
  return living + ((muster || []).length);
}

export function captainCount(party, muster) {
  let n = 0;
  for (const c of party || []) {
    if (c && c.alive && isOfficer(c)) n += 1;
  }
  for (const c of muster || []) {
    if (isOfficer(c)) n += 1;
  }
  return n;
}

// v10.85 — the bar names the host and the rank.
// Commanders are captainCount. Soldiers are the rest of hostSize.
// The rank is rankOfAscent, the same ladder the peerage already files.
export function armyCounts(party, muster) {
  const commanders = captainCount(party, muster);
  const soldiers = Math.max(0, hostSize(party, muster) - commanders);
  return { commanders, soldiers };
}

export function feudalRankName(ascent) {
  const peer = rankOfAscent(ascent);
  const name = peer && peer.name ? titleCase(peer.name) : null;
  // v11.05 — a woman rider is Baroness, Duchess, Empress (ridersex.js)
  return name && ascent && ascent.sex === 'f' ? feminize(name, ascent.houseName || 'you') : name;
}

export function hostSelfCheck() {
  const problems = [];
  const party = [{ id: 'a', alive: true, promoted: true }, { id: 'b', alive: true }];
  const muster = [{ id: 'm1', squadOf: 'a' }, { id: 'm2', squadOf: 'a' }, { id: 'm3', promoted: true }];
  const n = armyCounts(party, muster);
  if (hostSize(party, muster) !== 5 || n.commanders !== 2 || n.soldiers !== 3) {
    problems.push('the host was not 2 commanders and 3 soldiers');
  }
  if (feudalRankName(null) !== null) problems.push('a rider with no ascent took a title');
  if (feudalRankName({ holdings: [], clients: [] }) !== null) problems.push('a landless rider took a title');
  if (feudalRankName({ emperor: true }) !== 'Emperor') problems.push('the emperor was not named Emperor');
  return problems;
}

/** Twin of go/regard.go HostBand. */
export function detectHost(party, muster) {
  const n = hostSize(party, muster);
  const caps = captainCount(party, muster);
  if (n >= PLATOON_AT && caps >= OFFICERS_AT) return HOST.officers;
  if (n >= PLATOON_AT) return HOST.platoon;
  if (n >= 2 || choseAFollower(party)) return HOST.party;
  return HOST.stirrup;
}

/**
 * Towns come over here. Below this, regard is garnish —
 * grateful, cold, a small purse — not the writ.
 * Twin of go/regard.go TownSway / TownSwayWithLord.
 * v6.81 — a sworn lord at the gate is sway, even a stirrup.
 */
export function townSway(ascent, party, muster) {
  if (ascentOpen(ascent)) return true;
  if (hasSwornLord(ascent, party)) return true;
  return detectHost(party, muster) >= HOST.officers;
}

/**
 * What the cavalier may DO. They always SEE the politics.
 *   stirrup   — combat, loot. Towns are inns. Regard is garnish.
 *   party     — a following: a word at the gate (gift, aid, return).
 *   captain   — a promoted man: the hall takes you seriously.
 *   officers  — platoon leaders: towns can come over. That is the lowest lord.
 */
export function politicsTalk(ascent, party, recruited) {
  return choseAFollower(party, recruited) || ascentOpen(ascent);
}

export function politicsPlay(ascent, party, recruited) {
  return hasCaptain(party) || ascentOpen(ascent);
}

/**
 * Chance a thing carries a writ. A new cavalier is almost all coin-and-kit.
 * A tiny chance the Game saw you anyway — a glimpse, not a lecture.
 * Even an almost-Emperor still has a few percent that nobody enters.
 */
export const WRIT_TRASH = [3, 22, 48, 70, 88, 95];
export const WRIT_DEAL = [5, 42, 72, 88, 94, 96];
export const WRIT_FRESH_TRASH = 0.015;
export const WRIT_FRESH_DEAL = 0.02;

/**
 * The door is open a crack. Twin of go/regard.go OpeningCrack.
 * n is 0..999 from the title draw.
 *   0        — a writ already filed (Baron). One in a thousand.
 *   1..24    — a platoon at the gate. Twenty-four in a thousand, about 1 in 40.
 *   else     — the stirrup. Ride.
 */
export function rollOpeningCrack(n) {
  const r = ((n % 1000) + 1000) % 1000;
  if (r === 0) return 'baron';
  if (r < 25) return 'platoon';
  return 'none';
}

/**
 * The Angband joke. Twin of go/regard.go OpeningFortune.
 * n is 0..3999. One in four thousand the first plane has Ringil
 * in the grass; one in four thousand a march is already yours.
 * Either is a Marquis-scale fortune. Usually the halls hate it.
 */
export function rollOpeningFortune(n) {
  const r = ((n % 4000) + 4000) % 4000;
  if (r === 0) return 'ringil';
  if (r === 1) return 'marquis';
  return 'none';
}

/** First plane, or the first ride, and you have not sat or chosen a following. */
export function stillFresh(ascent, party, recruited, turns, depth) {
  if (ascentOpen(ascent)) return false;
  if (choseAFollower(party, recruited)) return false;
  return (depth | 0) === 0 || (turns | 0) < 28;
}

export function writChance(rung, kind) {
  const t = kind === 'deal' ? WRIT_DEAL : WRIT_TRASH;
  const i = Math.max(0, Math.min(t.length - 1, rung | 0));
  return t[i] / 100;
}

export function rollWrit(rung, kind, rng, fresh) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  let p = writChance(rung, kind);
  if (fresh) p = kind === 'deal' ? WRIT_FRESH_DEAL : WRIT_FRESH_TRASH;
  return r < p;
}

export function detectRung(ascent, party, recruited) {
  if (!ascent) return 0;
  if (ascent.emperor) return RUNG.emperor;
  const n = (ascent.holdings || []).length;
  // v4.60 — REACHING THE THRESHOLDS IS NOT BEING EMPEROR.
  //
  // This returned `RUNG.emperor` for five parcels and sixty-six power, so the
  // HUD, the address, the Register and every rank-scaled system in the game
  // called you Emperor of the Known Multiverse **while the Seat was still
  // vacant and four other houses were pressing claims on it**. The thresholds
  // now mean what they always should have: the Assize will hear you. Only
  // `ascent.emperor` — set by winning a contest in `interregnum.js` — is the
  // throne.
  let rung = RUNG.rider;
  if (n >= 5 && (ascent.power | 0) >= 66) rung = RUNG.assize;
  else if (n >= 3 && (ascent.power | 0) >= 44) rung = RUNG.assize;
  else if (n >= 2) rung = RUNG.housed;
  else if (n >= 1 || ((ascent.clients || []).length >= 1)) rung = RUNG.seated;
  else if (choseAFollower(party, recruited)) rung = RUNG.retained;
  // v6.80 — an oath on the road to duke lifts the HUD with the filing,
  // not ahead of it. Never the Seat.
  const peer = rankOfAscent(ascent);
  if (peer && rung >= RUNG.seated) {
    const w = peer.weight | 0;
    if (w >= 11) rung = Math.max(rung, RUNG.assize);
    else if (w >= 5) rung = Math.max(rung, RUNG.housed);
  }
  return rung;
}

/**
 * First parcel needs a patron — someone else's consent. You cannot sit
 * alone. Later parcels need only that you already hold ground.
 */
export function canClaim(ascent, greatGame, planeId, party, recruited) {
  if (!ascent || !planeId || ascent.emperor) return false;
  if ((ascent.holdings || []).some((h) => h.planeId === planeId)) return false;
  if (ascent.holdings.length >= 9) return false;
  if (!politicsTalk(ascent, party, recruited)) return false;
  if (ascent.holdings.length === 0) {
    const patron = greatGame && typeof greatGame.patron === 'function' && greatGame.patron();
    if (!patron) return false;
    // v6.77 — A PROMISE IS THE FIRST PARCEL. speaksFor outweighs a favour
    // number; tribute is how the promise is earned.
    if (patron.speaksFor || patron.tributePaid) return true;
    return (patron.favour | 0) > 0;
  }
  return true;
}

export function canTakeTheSeat(ascent, greatGame) {
  if (!ascent || ascent.emperor) return false;
  if ((ascent.holdings || []).length < 5) return false;
  if ((ascent.power | 0) < 66) return false;
  const leader = greatGame && typeof greatGame.leader === 'function' && greatGame.leader();
  if (!leader) return true;
  return !!(leader.isPlayer || leader.id === 'you' || (ascent.power | 0) >= (leader.power | 0));
}

export function claimParcel(ascent, planeDef, depth, patron) {
  const p = parcelFor(planeDef, depth);
  const holding = {
    planeId: planeDef.id,
    planeName: planeDef.name || planeDef.id,
    designation: p.designation,
    tithe: p.tithe,
    tenure: 'by service of the road',
    depth: depth | 0,
    strength: 8,
    // v6.67 — HOW MUCH OF THE PLANE IS YOURS. A fresh parcel is ONE of the
    // plane's nine parcels; each conquest folded into it (see
    // conquerFromHouse) is another. `folds` is the honest counter — the old
    // `tithe` field doubles as a flavour line on a fresh parcel and a number
    // after the first fold, which no reader should have to unpick.
    folds: 0,
    grantedBy: patron ? (patron.name || null) : null,
  };
  ascent.holdings.push(holding);
  ascent.power = (ascent.power | 0) + 8;
  const fealty = !!(patron && patron.fealty);
  if (fealty) {
    holding.tenure = `by fealty of ${patron.name}`;
    holding.grantedBy = patron.name || null;
  }
  if (!ascent.houseName) {
    if (fealty) {
      // v6.79 — THEY HOLD OF YOU. A lord who takes wages is not a patron
      // above the rider; the oath puts the cavalier at the apex of that
      // relation. seatedBy stays empty so the Honour chain does not invert.
      ascent.houseName = `the riding of ${patron.name}'s oath`;
      ascent.seatedBy = null;
    } else {
      ascent.houseName = patron
        ? `the riding under ${patron.name}`
        : 'a hedge riding';
      ascent.seatedBy = holding.grantedBy;
    }
  }
  if (ascent.holdings.length >= 2 && ascent.houseName && ascent.houseName.startsWith('the riding')) {
    ascent.houseName = 'a house of the road';
  }
  return holding;
}

export function loseParcel(ascent, planeId, takerName) {
  const i = (ascent.holdings || []).findIndex((h) => h.planeId === planeId);
  if (i < 0) return null;
  const lost = ascent.holdings.splice(i, 1)[0];
  ascent.power = Math.max(0, (ascent.power | 0) - 10);
  ascent.lastLost = {
    planeId: lost.planeId,
    planeName: lost.planeName,
    designation: lost.designation,
    takenBy: takerName || 'a rival house',
  };
  return lost;
}

/**
 * Odin cadastre: YOU CANNOT HOLD WHAT YOU CANNOT REACH.
 * JS grain is one parcel per plane. The first holding is the seat.
 * Any other parcel is cut off unless you are standing on it.
 */
export function holdingCutOff(ascent, h, currentPlaneId) {
  if (!ascent || !h) return true;
  if (ascent.emperor) return false;
  const list = ascent.holdings || [];
  if (!list.length) return true;
  if (h.planeId === currentPlaneId) return false;
  // v3.34 - SOMEBODY IS STANDING ON IT.
  //
  // The cadastre rule (you cannot hold what you cannot reach) is correct and
  // is also the wall the mid-game hits: a rider is only ever in one place, so
  // past two parcels the ascent stalls however well it is played. Leaving an
  // officer and their squad there is the answer, and it is the answer history
  // actually used. See src/squads.js - and note it costs a promoted man and a
  // unit, so it is a real decision rather than a free upgrade.
  if (h.garrison) return false;
  const seat = list[0];
  if (seat && h.planeId === seat.planeId) return false;
  return true;
}

export function titheOf(ascent, party, currentPlaneId, muster) {
  const list = (ascent && ascent.holdings) || [];
  let live = 0;
  let cut = 0;
  for (const h of list) {
    if (holdingCutOff(ascent, h, currentPlaneId)) cut += 1;
    else live += 1;
  }
  const gross = live * 2;
  const wages = wageBill(party, muster);
  return {
    essence: Math.max(0, gross - wages),
    heal: live,
    n: live,
    held: list.length,
    cut,
    gross,
    wages,
  };
}

export function tickHoldings(ascent, currentPlaneId) {
  if (!ascent || !ascent.holdings) return;
  for (const h of ascent.holdings) {
    if (h.planeId === currentPlaneId) h.strength = Math.min(12, (h.strength | 0) + 2);
    else if (holdingCutOff(ascent, h, currentPlaneId)) h.strength = Math.max(0, (h.strength | 0) - 2);
    else h.strength = Math.max(0, (h.strength | 0) - 1);
  }
}

export function weakestHolding(ascent) {
  const list = (ascent && ascent.holdings) || [];
  if (!list.length) return null;
  return list.slice().sort((a, b) => (a.strength | 0) - (b.strength | 0))[0];
}

// ============================================================================
// THE PLANE DIMENSION — how much of a plane is yours (v6.67).
//
// The peerage has carried a `planes` threshold since v3.30 (earl = 1 whole
// plane, duke = 2) and Go's `dignityFor(parcels, planes)` is the landed
// reference — but the JS client never computed the planes dimension, so the
// Stanchiar test could not fire and the ladder read parcels-only. This is
// that test, made real.
//
// THE SHARE. A plane stands on nine parcels (the lattice is 3×3). A holding
// is one parcel of its plane at first; each conquest folded into it (v6.65
// `conquerFromHouse`) adds one more, up to the full nine. So "how much of
// Verdure is yours" is a number the game already kept — the folds — and
// this module is the first reader of it.
//
// THE TESTS, from the ROADMAP's own definitions:
//   STANCHIAR  — dominant on one whole plane (share 9/9 on any holding)
//   MARCHER    — holding across several planes (a third or more of two)
// Both are House Major: the plane is the boundary between Minor and Major.
// ============================================================================

/** Capacity is stamped from the journey's graph at adoption/restoration.
 * Legacy standalone holdings without a stamp use the current plane definition.
 * We retain folds and provenance; this reader does not rewrite old ownership.
 */
export function capacityOfHolding(h) {
  if (h && Number.isInteger(h.parcelCapacity) && h.parcelCapacity > 0) return h.parcelCapacity;
  const shape = shapeOf(null, h && h.planeId);
  return shape.w * shape.h;
}

/** How many parcels of its actual plane a holding covers. */
export function parcelsOfHolding(h) {
  if (!h) return 0;
  const folds = (h.folds | 0);
  return Math.max(1, Math.min(capacityOfHolding(h), 1 + folds));
}

/** How much of a plane one holding covers, 0..1. */
export function shareOfHolding(h) {
  return parcelsOfHolding(h) / capacityOfHolding(h);
}

/**
 * THE PLANES — a per-plane ledger for the Honour page and the Atlas.
 * Returns one row per distinct plane among the holdings, with how much of
 * that plane the rider holds (parcels of nine), whether it is a WHOLE plane,
 * and whether it is cut off from the saddle.
 */
export function planeLedger(ascent, currentPlaneId) {
  const rows = [];
  const seen = new Set();
  for (const h of (ascent && ascent.holdings) || []) {
    if (!h || seen.has(h.planeId)) continue;
    seen.add(h.planeId);
    const cut = holdingCutOff(ascent, h, currentPlaneId);
    // v6.67 — THE PLANE IS A PLACE WITH PEOPLE ON IT. A plane's row now shows
    // what stands on the ground: how many of the nine parcels are yours, how
    // many of its towns have come over (clients), and whether the holding is
    // garrisoned. A whole plane with towns on it and a garrison is a real
    // seat; the same plane bare is a claim nobody is standing on.
    const clients = ((ascent && ascent.clients) || [])
      .filter((c) => c && (c.planeId === h.planeId
        || (c.planeId && h.planeId && c.planeId.startsWith('d:') === h.planeId.startsWith('d:')
          && c.planeId === h.planeId))).length;
    rows.push({
      planeId: h.planeId,
      planeName: h.planeName || h.planeId,
      parcels: parcelsOfHolding(h),
      of: capacityOfHolding(h),
      whole: shareOfHolding(h) >= 1,
      garrisoned: !!h.garrison,
      clients,
      cut,
    });
  }
  return rows;
}

/** Distinct planes among the holdings. */
export function planesHeld(ascent) {
  const seen = new Set();
  for (const h of (ascent && ascent.holdings) || []) if (h && h.planeId) seen.add(h.planeId);
  return seen.size;
}

/** Whole planes: holdings that cover all nine parcels of their plane. */
export function wholePlanes(ascent) {
  return ((ascent && ascent.holdings) || []).filter((h) => h && shareOfHolding(h) >= 1);
}

/** Planes at a third or more — the MARCHER's footprint. */
export function thirdPlanes(ascent) {
  return ((ascent && ascent.holdings) || []).filter((h) => h && shareOfHolding(h) >= 1 / 3);
}

/**
 * THE TESTS. Both are House Major; the plane is the boundary.
 *   STANCHIAR — one whole plane (share 9/9 anywhere)
 *   MARCHER   — across several planes (a third of two or more)
 * A Marcher is necessarily also a Stanchiar under the orthodox reading, but
 * the game's ladder lets a rider reach across before filling anything, so
 * the two are reported separately.
 */
export function isStanchiar(ascent) {
  return wholePlanes(ascent).length > 0;
}

export function isMarcher(ascent) {
  return thirdPlanes(ascent).length >= 2;
}

/**
 * v6.67 — THE PLANE YIELDS A SEASON. What one plane brings in each season:
 * the nine parcels are worth one tithe each, a whole plane pays double (the
 * Stanchiar's premium — a closed plane is a country, not a claim), and the
 * people on it add their part: a garrison holds the ground steady (+1) and
 * every town that has come over pays its client's share (+1 each, capped at
 * the nine). A plane nobody stands on yields nothing but its own name.
 */
export function planeTithe(ascent, planeId) {
  const h = ((ascent && ascent.holdings) || []).find((x) => x && x.planeId === planeId);
  if (!h) return { parcels: 0, tithe: 0, whole: false, garrison: false, clients: 0 };
  const parcels = parcelsOfHolding(h);
  const whole = parcels >= capacityOfHolding(h);
  const clients = ((ascent && ascent.clients) || [])
    .filter((c) => c && c.planeId === planeId).length;
  const garrison = !!h.garrison;
  let tithe = parcels + (whole ? parcels : 0) + (garrison ? 1 : 0)
    + Math.min(parcels, clients);
  return { parcels, tithe, whole, garrison, clients };
}

/** All planes that yield anything this season, for the season's readout. */
export function planeTithes(ascent) {
  const seen = new Set();
  const out = [];
  for (const h of (ascent && ascent.holdings) || []) {
    if (!h || seen.has(h.planeId)) continue;
    seen.add(h.planeId);
    const t = planeTithe(ascent, h.planeId);
    if (t.tithe > 0) out.push(Object.assign({ planeName: h.planeName || h.planeId }, t));
  }
  return out;
}

export function rememberRung(register, rung, peerId) {
  if (!register) return false;
  let changed = false;
  const prev = register.highestRung | 0;
  if ((rung | 0) > prev) {
    register.highestRung = rung | 0;
    changed = true;
  }
  if (peerId && rememberPeer(register, peerId)) changed = true;
  return changed;
}

export function holdingLine(ascent, currentPlaneId) {
  if (!ascent) return '';
  if (ascent.emperor) return ascent.sex === 'f' ? '♛  Empress of the Known Multiverse' : '♛  Emperor of the Known Multiverse';
  const n = (ascent.holdings || []).length;
  if (!n) return '';
  const peer = rankOfAscent(ascent);
  const shown = peer ? titleOf(peer, ascent.houseName || peer.id) : null;
  let title = shown ? titleCase(shown.name) : (peer ? titleCase(peer.name) : null);
  if (title && ascent && ascent.sex === 'f') title = feminize(title, ascent.houseName || 'you');   // V1194_GENDER_STATION
  const clients = (ascent.clients || []).length;
  const clientNote = clients ? ` \u00b7 ${clients} town${clients === 1 ? '' : 's'}` : '';
  let cut = 0;
  for (const h of ascent.holdings) {
    if (holdingCutOff(ascent, h, currentPlaneId)) cut += 1;
  }
  const cutNote = cut ? ` \u00b7 ${cut} cut off` : '';
  if (n === 1) {
    const h = ascent.holdings[0];
    return `\u2302  ${title || 'Baron'} \u00b7 Parcel ${h.designation} \u00b7 ${h.planeName}${clientNote}${cutNote}`;
  }
  return `\u2302  ${title || 'a house'} \u00b7 ${n} holdings${clientNote}${cutNote} \u00b7 ${ascent.houseName || 'your house'}`;
}

// ============================================================================
// THE STATION STRIP — the HUD gets more verbose as the cavalier rises.
//
// v3.27. Until now the corner panel said NOTHING about station until you held
// ground, and then it said everything at once: one `holdingLine()` appearing
// out of a clear sky at rung 2. The whole middle of the game — the pets, the
// retainers, the squad, the platoon, the first promoted officer — was
// mechanically live and visually silent, so the player crossed four distinct
// phases of the design without the game ever acknowledging one of them.
//
// The rule this file now implements, and it is a REVEAL rule as much as a
// display rule:
//
//   stirrup   nothing at all. A first-time player is riding a roguelike and
//             the corner panel must not lecture them about politics.
//   party     one quiet line. You have people now.
//   platoon   the count, because a gaggle is a thing you can lose track of.
//   officers  the officers are named, because they can stand for you.
//   seated+   the holding line, the coronet, the cadastral plate — as before.
//
// Nothing is ever REMOVED as you climb. Each rung adds a line to the ones
// below it, so the strip grows monotonically and the player can feel the
// accretion. `ascentSelfCheck()` asserts exactly that.
// ============================================================================

/** One line about the host, or null at the stirrup where silence is correct. */
export function hostLine(party, muster) {
  const band = detectHost(party, muster);
  if (band <= HOST.stirrup) return null;
  const n = hostSize(party, muster);
  const caps = captainCount(party, muster);
  if (band >= HOST.officers) {
    const out = (muster || []).filter((m) => m && m.detachedTo).length;
    const away = out ? ` · ${out} detached` : '';
    return `⚔  ${HOST_LABEL[band]} · ${n} in the host · ${caps} who can stand for you${away}`;
  }
  if (band === HOST.platoon) {
    return `⚔  ${HOST_LABEL[band]} · ${n} in the host`;
  }
  return `⚔  ${HOST_LABEL[band]} · ${n}`;
}

/**
 * The whole station strip, top to bottom, as {text, color, coronet} rows.
 *
 * Returns [] for a plain cavalier. The caller draws whatever it gets and does
 * not need to know the ladder — which is the point, because the ladder is
 * going to keep growing and the renderer should not have to keep up.
 */
/**
 * THE NEXT RUNG, AND WHAT IT ACTUALLY WANTS — v5.40.
 *
 * The ladder has existed since v0.75 and **a new rider has never been able to
 * see it.** `stationLines` starts reporting the game at `housed`, which is
 * three rungs in; below that the strip says nothing about the ascent at all.
 * So the whole early game — the part a first-time player is actually in — has
 * no visible objective beyond descending, and the first real gate is worse
 * than invisible: `canClaim` refuses your first parcel unless a lord with
 * FAVOUR will sponsor it, and when it refuses it does so silently, from
 * inside a function nothing narrates.
 *
 * This is the answer to “what am I supposed to be doing”, in the game's own
 * terms, and it is deliberately CONCRETE: not “gain standing” but “take one
 * more person on”, not “find a patron” but the patron's NAME and how much
 * more favour they want.
 *
 * Pure. Returns null once the strip has plenty else to say.
 */
export function nextStep(ascent, party, recruited, greatGame) {
  const rung = detectRung(ascent, party, recruited);
  if (rung >= RUNG.housed) return null;          // the bar and the plates take over
  const holdings = ((ascent && ascent.holdings) || []).length;
  const clients = ((ascent && ascent.clients) || []).length;

  if (rung === RUNG.rider) {
    const living = (party || []).filter((cc) => cc && cc.alive).length;
    return {
      rung,
      next: RUNG.retained,
      title: RUNG_LABEL[RUNG.retained],
      need: 'somebody who chose to ride with you',
      how: living >= 2
        ? 'They are with you. It counts from the next reckoning.'
        : 'The footman was assigned. Find somebody who is not — a tavern on '
          + 'the March, or anyone on a plane who would follow.',
    };
  }

  if (rung === RUNG.retained) {
    // The gate nobody has ever been told about.
    const patron = greatGame && typeof greatGame.patron === 'function'
      ? greatGame.patron() : null;
    if (patron) {
      return {
        rung,
        next: RUNG.seated,
        title: RUNG_LABEL[RUNG.seated],
        need: 'ground of your own, and somebody’s consent to hold it',
        how: `${patron.name} would sponsor you. Claim a parcel on a plane and `
           + 'they will put their name to it.',
      };
    }
    return {
      rung,
      next: RUNG.seated,
      title: RUNG_LABEL[RUNG.seated],
      need: 'a patron — you cannot sit alone',
      how: 'No house owes you anything yet. Ask a lord to speak for a parcel, '
         + 'or lay tribute on their table — essence, coin, or a named weapon. '
         + 'Favour is what buys the first sitting, and only the first.',
    };
  }

  // seated: one parcel or one client. The next rung is simply MORE.
  return {
    rung,
    next: RUNG.housed,
    title: RUNG_LABEL[RUNG.housed],
    need: holdings >= 2 ? 'held' : `a second parcel (you hold ${holdings})`,
    how: clients && !holdings
      ? 'A client is not ground. Claim a parcel outright.'
      : 'The second needs no patron. Any plane where you have cleared the way.',
  };
}

/** One line for the station strip. */
export function nextStepLine(ascent, party, recruited, greatGame) {
  const st = nextStep(ascent, party, recruited, greatGame);
  if (!st) return '';
  return `Toward ${st.title}: ${st.need}`;
}

export function stationLines(ascent, party, recruited, muster, currentPlaneId, greatGame) {
  const rows = [];
  const host = hostLine(party, muster);
  if (host) rows.push({ text: host, color: '#8fd6c8', kind: 'host' });

  // v5.40 — THE LADDER, WHILE IT IS STILL INVISIBLE. Below a house the strip
  // said nothing about the ascent at all, so the whole early game had no
  // stated objective. One line, and it goes away the moment the Civ-1 bar and
  // its plates arrive to say more.
  // NOT AT RUNG 0. `selfCheck` has a load-bearing rule that a plain cavalier's
  // strip is EMPTY, and it caught this line the moment it was added — which is
  // the rule working, not the test being awkward. The HUD grows with the rung;
  // a rider still learning to charge does not want a career ladder in the
  // corner. The step appears the moment somebody chooses to ride with them,
  // which is also the moment it starts being true.
  const rungNow = detectRung(ascent, party, recruited);
  if (rungNow >= RUNG.retained) {
    const step = nextStepLine(ascent, party, recruited, greatGame);
    if (step) rows.push({ text: step, color: '#9fb0c0', kind: 'ascent' });
  }

  const hold = holdingLine(ascent, currentPlaneId);
  if (hold) {
    rows.push({
      text: hold,
      color: (ascent && ascent.emperor) ? '#ffd76a' : '#c9a86a',
      kind: 'holding',
      coronet: true,
    });
  }

  // Above a house, the strip starts reporting the GAME rather than the party:
  // power is the number rivals are reading about you, so you should see it too.
  const rung = detectRung(ascent, party, recruited);
  if (rung >= RUNG.housed) {
    const power = (ascent && ascent.power) | 0;
    const clients = ((ascent && ascent.clients) || []).length;
    const bits = [`power ${power}`];
    if (clients) bits.push(`${clients} town${clients === 1 ? '' : 's'} come over`);
    if (rung >= RUNG.assize) bits.push('the Assize will hear you');
    rows.push({ text: `⚖  ${bits.join(' · ')}`, color: '#e8c268', kind: 'power' });
  }
  if (ascent && ascent.lastLost && rung >= RUNG.seated) {
    const L = ascent.lastLost;
    rows.push({
      text: `☠  ${L.designation} of ${L.planeName} was taken by ${L.takenBy}`,
      color: '#ff8a8a',
      kind: 'lost',
    });
  }
  return rows;
}

/**
 * Break-on-purpose: the strip must never SHRINK as station rises.
 *
 * Discovered while writing it that a naive implementation can lose the host
 * line the moment you sit a parcel — the party is still there, and a player
 * who just got promoted should not watch half their HUD vanish as a reward.
 */
export function ascentSelfCheck() {
  const problems = [];
  const P = (n) => Array.from({ length: n }, (_, i) => ({
    alive: true, id: 'c' + i, name: 'c' + i,
  }));
  const officers = P(12).map((c, i) => (i < 2 ? Object.assign(c, { promoted: true }) : c));

  const ladder = [
    ['stirrup', emptyAscent(), P(1), [], []],
    ['party', emptyAscent(), P(3), [], []],
    ['platoon', emptyAscent(), P(6), [], P(6)],
    ['officers', emptyAscent(), officers, [], []],
  ];
  let prev = -1;
  for (const [name, asc, party, recruited, muster] of ladder) {
    const n = stationLines(asc, party, recruited, muster, null).length;
    if (n < prev) problems.push(`the strip shrank at ${name}: ${n} rows after ${prev}`);
    prev = n;
  }
  // Seating a parcel must ADD to the host line, never replace it.
  const seated = emptyAscent();
  claimParcel(seated, { id: 'material', name: 'Material' }, 0, null);
  const withHost = stationLines(seated, P(3), [], [], null);
  if (!withHost.some((r) => r.kind === 'host')) {
    problems.push('seating a parcel silenced the host line');
  }
  if (!withHost.some((r) => r.kind === 'holding')) {
    problems.push('a seated ascent shows no holding line');
  }
  // The plain cavalier must stay silent. This is the load-bearing one.
  if (stationLines(emptyAscent(), P(1), [], [], null).length !== 0) {
    problems.push('a plain cavalier is being lectured about politics');
  }
  // v6.77 — A PROMISE IS THE FIRST PARCEL.
  {
    const a = emptyAscent();
    const party = P(3);
    const spoken = { patron: () => ({ name: 'a lord', speaksFor: true, favour: 0 }) };
    if (!canClaim(a, spoken, 'material', party, [])) {
      problems.push('a lord who promised to speak still could not seat the first parcel');
    }
    const paid = { patron: () => ({ name: 'a lord', tributePaid: true, favour: 0 }) };
    if (!canClaim(a, paid, 'material', party, [])) {
      problems.push('tribute paid still could not seat the first parcel');
    }
  }
  // v6.79 — FEALTY SEATS YOU, AND THE LORD HOLDS OF YOU.
  {
    const a = emptyAscent();
    const h = claimParcel(a, { id: 'material', name: 'Material' }, 0, { name: 'Hesk', fealty: true });
    if (a.seatedBy) problems.push('fealty put the sworn lord above the cavalier');
    if (!h || !/fealty/.test(h.tenure || '')) problems.push('fealty did not mark the sitting');
    a.swornLords = [{ id: 'h', name: 'Hesk', parcels: 5, power: 40 }];
    if (swornParcelsOf(a) !== 5) problems.push('sworn parcels were not counted');
  }
  // v6.81 — A LORD IN THE RETINUE IS SWAY. A stirrup with an oath can
  // press a town; a stirrup without one still cannot.
  {
    if (townSway(emptyAscent(), P(1), [])) {
      problems.push('a stirrup must not pull towns');
    }
    const sworn = emptyAscent();
    sworn.swornLords = [{ id: 'h', name: 'Hesk', parcels: 1, power: 10 }];
    if (!townSway(sworn, P(1), [])) {
      problems.push('a sworn lord at the stirrup still could not press a town');
    }
    const riding = [{ alive: true, id: 'c0', name: 'Hesk', kind: 'lord', job: 'lord' }];
    if (!hasSwornLord(emptyAscent(), riding)) {
      problems.push('a lord riding in the company was not counted as sworn');
    }
    if (!townSway(emptyAscent(), riding, [])) {
      problems.push('a lord riding in the company still could not press a town');
    }
  }
  // v6.82 — A GREEN WRIT IS STILL A WRIT. First sitting is a novice;
  // a house is established.
  {
    if (pressGreen(emptyAscent()) !== 2) problems.push('an empty riding is not a novice writ');
    const first = emptyAscent();
    first.holdings = [{ planeId: 'material' }];
    if (pressGreen(first) !== 2) problems.push('a first sitting is not a novice writ');
    const second = emptyAscent();
    second.holdings = [{ planeId: 'material' }, { planeId: 'fire' }];
    if (pressGreen(second) !== 1) problems.push('a second sitting should be settling');
    const house = emptyAscent();
    house.holdings = [{}, {}, {}];
    if (pressGreen(house) !== 0) problems.push('three parcels should be established');
  }
  return problems;
}

/** The name tools/selfcheck.mjs discovers. */
export function selfCheck() { return ascentSelfCheck().concat(hostSelfCheck()); }   // v10.85 — the host and the rank are checked beside the ascent

export function serializeAscent(ascent) {
  if (!ascent) return emptyAscent();
  return {
    rung: ascent.rung | 0,
    holdings: (ascent.holdings || []).map((h) => Object.assign({}, h)),
    houseName: ascent.houseName || null,
    arms: ascent.arms || null,
    power: ascent.power | 0,
    lastLost: ascent.lastLost ? Object.assign({}, ascent.lastLost) : null,
    emperor: !!ascent.emperor,
    reign: ascent.reign ? JSON.parse(JSON.stringify(ascent.reign)) : null,   // v7.80
    plot: ascent.plot ? JSON.parse(JSON.stringify(ascent.plot)) : null,      // v7.80 — the set-up
    rump: ascent.rump ? JSON.parse(JSON.stringify(ascent.rump)) : null,      // v7.80 — the rump-state
    exposed: ascent.exposed | 0,
    seatedBy: ascent.seatedBy || null,
    clients: (ascent.clients || []).map((c) => Object.assign({}, c)),
    // v4.60 — THE PAPER ROAD MUST SURVIVE BEING PUT DOWN.
    //
    // Patents and generations are the PRECEDENT claim to the Seat, and it is
    // the slowest of the four roads to build — a genealogy is three seasons a
    // line. Losing them to a reload would make the one road that rewards
    // patience the one road it is irrational to walk.
    patents: (ascent.patents || []).map((x) => Object.assign({}, x)),
    generation: ascent.generation | 0,
    // V1144_RELAY — 11.43's house history was absent from the fixed save schema.
    houseFounded: ascent.houseFounded || null,
    houseLog: (ascent.houseLog || []).map((e) => ({ ...e })),
    titleRegister: JSON.parse(JSON.stringify(ascent.titleRegister || {})),
    titleKey: ascent.titleKey || null,
    landSeats: (ascent.landSeats || []).slice(),
    seasons: ascent.seasons | 0,
    swornLords: (ascent.swornLords || []).map((s) => Object.assign({}, s)),
    fealtyRise: ascent.fealtyRise ? Object.assign({}, ascent.fealtyRise) : null,
    // V1196_PLATES_SAVED — the Cadastre's filed sheets (v11.90) and the ground under the plates
    // (v11.96) are deeds done on this journey. This schema is a whitelist: until they were named
    // here a reload silently un-filed every sheet.
    sheets: Object.assign({}, ascent.sheets || {}),
    ground: ascent.ground ? JSON.parse(JSON.stringify(ascent.ground)) : null,
    peakPeer: ascent.peakPeer ? Object.assign({}, ascent.peakPeer) : null,   // V1133_PEAK_SAVE — the Hall's coronet
    outlaw: ascent.outlaw ? JSON.parse(JSON.stringify(ascent.outlaw)) : null,   // V1198_WOLFS_HEAD — the wolf's head, the Ballad, the Bill, the unlikely
    folkHero: ascent.folkHero ? JSON.parse(JSON.stringify(ascent.folkHero)) : null,
    accusers: Array.isArray(ascent.accusers) ? ascent.accusers.map((x) => Object.assign({}, x)) : [],
    wrongs: Array.isArray(ascent.wrongs) ? ascent.wrongs.map((x) => Object.assign({}, x)) : [],
    unlikely: Array.isArray(ascent.unlikely) ? ascent.unlikely.map((x) => Object.assign({}, x)) : [],
    cognomen: ascent.cognomen ? JSON.parse(JSON.stringify(ascent.cognomen)) : null,   // V1214_COGNOMEN - what they call the house, and the tallies toward it
    millsIdle: ascent.millsIdle | 0,   // V1219_MILL_SEASON - burnt mills idle till the season turns
    tactics: clampTactics(ascent.tactics == null ? TACTICS_DEFAULT_PLAYER : ascent.tactics),
  };
}

export function restoreAscent(raw) {
  const a = emptyAscent();
  if (!raw || typeof raw !== 'object') return a;
  a.rung = raw.rung | 0;
  a.holdings = Array.isArray(raw.holdings) ? raw.holdings.map((h) => Object.assign({}, h)) : [];
  a.houseName = raw.houseName || null;
  a.arms = raw.arms || null;
  a.power = raw.power | 0;
  a.lastLost = raw.lastLost ? Object.assign({}, raw.lastLost) : null;
  a.emperor = !!raw.emperor;
  a.reign = raw.reign && typeof raw.reign === 'object' ? raw.reign : null;   // v7.80
  a.plot = raw.plot && typeof raw.plot === 'object' ? raw.plot : null;       // v7.80
  a.rump = raw.rump && typeof raw.rump === 'object' ? raw.rump : null;       // v7.80
  a.exposed = raw.exposed | 0;
  a.seatedBy = raw.seatedBy || null;
  a.clients = Array.isArray(raw.clients) ? raw.clients.map((c) => Object.assign({}, c)) : [];
  a.patents = Array.isArray(raw.patents) ? raw.patents.map((x) => Object.assign({}, x)) : [];
  a.generation = raw.generation | 0;
  a.houseFounded = raw.houseFounded || null;
  a.houseLog = Array.isArray(raw.houseLog) ? raw.houseLog.map((e) => ({ ...e })) : [];
  a.titleRegister = raw.titleRegister && typeof raw.titleRegister === 'object' ? JSON.parse(JSON.stringify(raw.titleRegister)) : {};
  a.titleKey = raw.titleKey || null;
  a.landSeats = Array.isArray(raw.landSeats) ? raw.landSeats.slice() : [];
  a.seasons = raw.seasons | 0;
  a.cognomen = raw.cognomen && typeof raw.cognomen === 'object' ? JSON.parse(JSON.stringify(raw.cognomen)) : null;   // V1214_COGNOMEN - an older save has earned none
  a.millsIdle = raw.millsIdle | 0;   // V1219_MILL_SEASON - an older save has none idle
  a.sheets = raw.sheets && typeof raw.sheets === 'object' ? Object.assign({}, raw.sheets) : {};   // V1196_PLATES_SAVED — an older save has filed nothing
  if (raw.ground && typeof raw.ground === 'object') a.ground = JSON.parse(JSON.stringify(raw.ground));
  a.swornLords = Array.isArray(raw.swornLords) ? raw.swornLords.map((s) => Object.assign({}, s)) : [];
  a.fealtyRise = raw.fealtyRise && typeof raw.fealtyRise === 'object'
    ? Object.assign({}, raw.fealtyRise) : null;
  a.peakPeer = raw.peakPeer && typeof raw.peakPeer === 'object' && raw.peakPeer.coronet
    ? Object.assign({}, raw.peakPeer) : null;   // V1133_PEAK_SAVE
  a.outlaw = raw.outlaw && typeof raw.outlaw === 'object' ? JSON.parse(JSON.stringify(raw.outlaw)) : null;   // V1198_WOLFS_HEAD
  a.folkHero = raw.folkHero && typeof raw.folkHero === 'object' ? JSON.parse(JSON.stringify(raw.folkHero)) : null;
  a.accusers = Array.isArray(raw.accusers) ? raw.accusers.map((x) => Object.assign({}, x)) : [];
  a.wrongs = Array.isArray(raw.wrongs) ? raw.wrongs.map((x) => Object.assign({}, x)) : [];
  a.unlikely = Array.isArray(raw.unlikely) ? raw.unlikely.map((x) => Object.assign({}, x)) : [];
  a.tactics = raw.tactics == null ? TACTICS_DEFAULT_PLAYER : clampTactics(raw.tactics);
  return a;
}
