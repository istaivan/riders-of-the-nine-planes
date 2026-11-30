// ============================================================================
// SQUADS — the step between a gaggle and a chain of command.
//
// v3.34, and it is the piece the ascent has been missing. The bands were
// already detected (`detectHost`: stirrup, party, platoon, officers) and both
// the HUD and the Honour reported which one you were in. But the muster was a
// FLAT LIST. Twelve people orbiting a rider is not a platoon; it is twelve
// people orbiting a rider, and calling it a platoon does not make it one.
//
// ── WHAT A SQUAD IS FOR ───────────────────────────────────────────────────
// The whole point of promoting somebody is that they can stand where you are
// not. Until there is a unit under them there is nothing for them to stand
// with, so promotion is a title and nothing else. A squad is what makes an
// officer into a place you are not obliged to be.
//
// ── AND WHY IT IS THE SAME MECHANISM AS SUBINFEUDATION ────────────────────
// This is deliberately NOT a separate system from holding ground. An officer
// with a squad can be DETACHED to a parcel, and a garrisoned parcel does not
// thin while you are away — which is the exact problem `holdingCutOff` creates
// and the exact thing a real lord solved by enfeoffing somebody. Subinfeudation
// downward and holding ground upward are one loop:
//
//     follower -> served -> promoted -> given a squad -> detached to a parcel
//            -> the parcel holds -> you are free to ride -> more ground
//
// Every arrow there already existed except the middle two. These are those.
//
// ── THE FLOOR RULE ────────────────────────────────────────────────────────
// Nothing here touches the PARTY, which stays the Ultima-sized half-dozen who
// are actually on the floor with you. Squads are drawn from the MUSTER — the
// gaggle beyond the floor — because a roguelike with fourteen sprites underfoot
// is not a roguelike any more.
// ============================================================================

/** How many the muster will follow one officer. Beyond this you need another. */
export const SQUAD_MAX = 6;

/**
 * v11.15 — Dynamic cap on the number of soldiers in a unit commanded by an officer.
 * Base cap is SQUAD_MAX (6). Slightly increases in number of soldiers if the
 * retainer starts being high level or high feudal rank.
 */
export function squadCapOf(officer) {
  if (!officer) return SQUAD_MAX;
  let bonus = 0;

  // 1. High feudal rank bonus (rung >= 2, feudalRank >= 2, or noble titles)
  const rank = (typeof officer.feudalRank === 'number' ? officer.feudalRank
    : typeof officer.rung === 'number' ? officer.rung
    : typeof officer.rank === 'number' ? officer.rank
    : (officer.job && /baron|lord|count|duke|noble/i.test(officer.job)) ? 4
    : (officer.job && /knight|captain|banneret/i.test(officer.job)) ? 3
    : (officer.job && /serjeant|veteran/i.test(officer.job) && officer.promoted) ? 2
    : 1);
  if (rank >= 4) bonus += 3;
  else if (rank >= 3) bonus += 2;
  else if (rank >= 2) bonus += 1;

  // 2. High level bonus (officer.level, lvl, or combat experience)
  const lvl = Math.max(1, (officer.level | 0) || (officer.lvl | 0) || (officer.stats && officer.stats.level | 0) || (officer.blooded ? Math.min(10, Math.floor((officer.blooded | 0) / 4) + 1) : 1));
  if (lvl >= 7) bonus += 3;
  else if (lvl >= 5) bonus += 2;
  else if (lvl >= 3) bonus += 1;

  return SQUAD_MAX + Math.min(6, bonus);
}

/** A squad below this is a knot of people, not a unit. */
export const SQUAD_MIN = 2;

export function isOfficer(c) {
  return !!(c && (c.promoted || c.isCommander || c.isOfficer || /_p$/.test(c.id || '')));
}

/** Living officers on the floor, in the order they were raised. */
export function officersOf(party, muster) {
  // Retainers in the company party lead squads in the field and Total War cutaway
  const fromParty = (party || []).filter((c) => c && c.alive !== false && !c.detachedTo && !c.governs);
  const fromMuster = (muster || []).filter((c) => isOfficer(c) && !c.detachedTo && !c.governs);
  return fromParty.concat(fromMuster);
}

/** All living officers across party and muster, including detached officers holding parcels. */
export function allOfficers(party, muster) {
  const out = [];
  const seen = new Set();
  for (const c of party || []) {
    if (c && c.alive !== false && c.id && !seen.has(c.id)) {
      seen.add(c.id);
      out.push(c);
    }
  }
  for (const m of muster || []) {
    if (m && m.alive !== false && isOfficer(m) && m.id && !seen.has(m.id)) {
      seen.add(m.id);
      out.push(m);
    }
  }
  return out;
}

/**
 * Assign every unattached musterman to an officer, evenly, in place.
 *
 * Idempotent, and it never re-shuffles somebody who already has a serjeant —
 * a unit that reforms itself every time the plane rebuilds is not a unit.
 * Returns the number newly assigned so a caller can decide whether to say so.
 */
export function formSquads(party, muster) {
  // V1126_SQUAD_CONTINUITY_MARKER
  const officers = officersOf(party, muster);
  const living = allOfficers(party, muster);
  const livingIds = new Set();
  for (const o of living) {
    if (o.id) livingIds.add(o.id);
    if (o.name) livingIds.add(o.name);
  }
  const counts = new Map(officers.map((o) => [o.id, 0]));

  // Count what is already assigned, and release anybody whose officer is gone.
  // Detached officers keep their squads; only men assigned to vanished officers are released.
  for (const m of muster || []) {
    if (!m || isOfficer(m)) continue;
    if (m.squadOf && !livingIds.has(m.squadOf)) m.squadOf = null;
    if (m.squadOf) {
      if (counts.has(m.squadOf)) {
        counts.set(m.squadOf, (counts.get(m.squadOf) | 0) + 1);
      } else {
        for (const o of officers) {
          if (o.name === m.squadOf) {
            counts.set(o.id, (counts.get(o.id) | 0) + 1);
            break;
          }
        }
      }
    }
  }

  if (!officers.length) {
    for (const o of living) o.squad = squadOf(o, muster);
    return 0;
  }

  let placed = 0;
  for (const m of muster || []) {
    if (!m || isOfficer(m) || m.squadOf) continue;
    // The thinnest squad takes the next man.
    let best = null;
    for (const o of officers) {
      const n = counts.get(o.id) | 0;
      // V1203_DIRECT_REPORTS — a cavalier's own men are not closed at a mark.
      if (!best || n < (counts.get(best.id) | 0)) best = o;
    }
    if (!best) break;
    m.squadOf = best.id;
    counts.set(best.id, (counts.get(best.id) | 0) + 1);
    placed += 1;
  }

  // v5.52 — AND THE OFFICER CARRIES HIS OWN ROSTER.
  //
  // This module has always stored the relation on the FOLLOWER (`m.squadOf`)
  // and answered "who is under him?" by scanning the muster. That is fine here
  // and wrong for everybody else, because `advance.js` weights "men under him"
  // as an accrual and its readers are PURE — they take a man and no world, so
  // the Great Game can score a rival's captains with the same function. It
  // therefore reads `w.squad`, a field nothing in this tree ever wrote, and
  // that accrual has read zero for every man in every game.
  //
  // Maintained on write, which is the same rule `roster.js` follows: the scan
  // is still correct, and the index is still cheap, and neither can drift
  // because they are set in one place.
  for (const o of living) o.squad = squadOf(o, muster);
  return placed;
}

/**
 * V1203_DIRECT_REPORTS — pane rows. The living party first (the inner six),
 * then every living man who answers to one of them, then anyone still with
 * the riding. No slice. The floor stays the floor; these are not new sprites.
 */
export function paneRoster(party, muster) {
  const floor = (party || []).filter((c) => c && c.alive !== false);
  const rows = floor.map((who) => ({ who, tier: 'floor', of: null }));
  const seen = new Set();
  for (const c of floor) if (c && c.id) seen.add(c.id);
  const claim = (m, of) => {
    if (!m || m.alive === false) return;
    if (m.id && seen.has(m.id)) return;
    if (m.id) seen.add(m.id);
    rows.push({ who: m, tier: 'report', of: of || null });
  };
  for (const c of floor) {
    for (const m of muster || []) {
      if (!m) continue;
      if (m.squadOf === c.id || (c.name && m.squadOf === c.name)) claim(m, c);
    }
  }
  for (const m of muster || []) {
    if (!m || m.alive === false || (m.id && seen.has(m.id))) continue;
    let of = null;
    if (m.squadOf) {
      of = (muster || []).find((c) => c && c !== m && (c.id === m.squadOf || c.name === m.squadOf)) || null;
    }
    claim(m, of);
  }
  return rows;
}

/** Everyone under this officer. */
export function squadOf(officer, muster) {
  if (!officer) return [];
  return (muster || []).filter((m) => m && m.squadOf === officer.id);
}

export function squadSize(officer, muster) {
  return squadOf(officer, muster).length;
}

/** The officers who actually command something, with their numbers. */
export function squads(party, muster) {
  return officersOf(party, muster).map((o) => ({
    officer: o,
    size: squadSize(o, muster),
    detachedTo: o.detachedTo || null,
  })).filter((s) => s.size >= SQUAD_MIN || s.detachedTo);
}

/**
 * Can this officer be left on a parcel?
 *
 * They need a unit to leave, and they must not already be somewhere. A lone
 * promoted man cannot garrison anything — that is the difference between a
 * title and a command, and it is the reason the squad exists.
 */
export function canDetach(officer, muster) {
  if (!officer || officer.detachedTo) return false;
  return squadSize(officer, muster) >= SQUAD_MIN;
}

/** Leave an officer and their squad holding a parcel. Returns a line, or null. */
export function detach(officer, holding, muster) {
  if (!canDetach(officer, muster) || !holding) return null;
  officer.detachedTo = holding.planeId;
  holding.garrison = officer.id;
  holding.garrisonSize = squadSize(officer, muster);
  const add = (holding.garrisonSize | 0) * 3;   // V1200_ONE_SUM — once, into the men the muster already shows
  holding.garrisonStrength = (holding.garrisonStrength | 0) + add;
  holding.garrisonBaked = (holding.garrisonBaked | 0) + add;
  return `${officer.name} is left on ${holding.planeName} with `
       + `${holding.garrisonSize}. They will hold it while you ride.`;
}

/** Call them back in. Returns a line, or null. */
export function recall(officer, holdings) {
  if (!officer || !officer.detachedTo) return null;
  const h = (holdings || []).find((x) => x.planeId === officer.detachedTo);
  if (h) {
    const baked = h.garrisonBaked | 0;   // V1200_ONE_SUM — the weight detach wrote, taken back with the squad
    if (baked) h.garrisonStrength = Math.max(0, (h.garrisonStrength | 0) - baked);
    h.garrison = null; h.garrisonSize = 0; h.garrisonBaked = 0;
  }
  officer.detachedTo = null;
  return `${officer.name} comes back to the column.`;
}

/**
 * A GARRISONED PARCEL IS NOT CUT OFF.
 *
 * `holdingCutOff` in ascent.js is the Odin cadastre rule: you cannot hold what
 * you cannot reach, so every parcel but your seat and the one under your feet
 * yields nothing. That is correct and it is also the wall the mid-game hits —
 * a rider can only ever be in one place, so beyond two parcels the ascent
 * stalls no matter how well it is played.
 *
 * Leaving somebody there is the answer, and it is the answer history used.
 */
export function garrisoned(holding) {
  return !!(holding && holding.garrison);
}

/** Strength does not thin under a garrison; it merely does not grow. */
export function garrisonHold(holding) {
  if (!garrisoned(holding)) return false;
  holding.strength = Math.max(holding.strength | 0, 4);
  return true;
}

/**
 * V1200_ONE_SUM — the men a garrison row shows, and the only men the campaign counts.
 * A detached squad is three a head, written once into garrisonStrength.
 * An older shuffle already baked that weight; an older bare detach did not.
 */
export function postedMen(h) {
  if (!h) return 0;
  const men = h.garrisonStrength | 0;
  const squad = (h.garrisonSize | 0) * 3;
  if ((h.garrisonBaked | 0) > 0) return men;
  if (squad > 0 && men < squad) return men + squad;
  return men;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const man = (i) => ({ id: 'm' + i, name: 'man ' + i });
  const off = (i) => ({ id: 'o' + i, name: 'serjeant ' + i, alive: true, promoted: true });

  // No officers: nothing forms, and nothing throws.
  const loose = [man(1), man(2), man(3)];
  if (formSquads([], loose) !== 0) problems.push('a squad formed with nobody to lead it');
  if (loose.some((m) => m.squadOf)) problems.push('men were assigned to a nonexistent officer');

  // Two officers, seven men: evenly split, nobody left over while there is room.
  const party = [off(1), off(2)];
  const muster = [man(1), man(2), man(3), man(4), man(5), man(6), man(7)];
  const placed = formSquads(party, muster);
  if (placed !== 7) problems.push(`only ${placed} of 7 were assigned`);
  const a = squadSize(party[0], muster);
  const b = squadSize(party[1], muster);
  if (Math.abs(a - b) > 1) problems.push(`squads came out ${a} and ${b} — that is not even`);

  // Idempotent: running it again must not reshuffle anybody.
  const before = muster.map((m) => m.squadOf).join(',');
  formSquads(party, muster);
  if (muster.map((m) => m.squadOf).join(',') !== before) {
    problems.push('the units reformed themselves on a second call');
  }

  // The floor is six sprites. The men under one cavalier are not capped.
  const solo = [off(9)];
  const many = Array.from({ length: 20 }, (_, i) => man(100 + i));
  formSquads(solo, many);
  if (squadSize(solo[0], many) !== 20) {
    problems.push(`one officer took ${squadSize(solo[0], many)} of 20`);
  }
  const rows = paneRoster(solo, many);
  if (rows.length !== 21 || rows[0].tier !== 'floor' || rows[0].who !== solo[0]) {
    problems.push('the pane did not lead with the cavalier');
  }
  if (rows.slice(1).some((r) => r.tier !== 'report' || r.of !== solo[0])) {
    problems.push('a direct report was not listed under his cavalier');
  }

  // An officer whose men are gone releases the ones who remain.
  const orphan = [man(50)];
  orphan[0].squadOf = 'ghost';
  formSquads(party, orphan.concat([]));
  if (orphan[0].squadOf === 'ghost') problems.push('a man still answers to an officer who is not there');

  // Detachment needs a UNIT, not merely a title.
  const lone = off(3);
  if (canDetach(lone, [])) problems.push('a lone promoted man can garrison a parcel');
  if (!canDetach(party[0], muster)) problems.push('an officer with a squad cannot be detached');

  const holding = { planeId: 'fire', planeName: 'Fire', strength: 8 };
  const line = detach(party[0], holding, muster);
  if (!line) problems.push('detaching an eligible officer did nothing');
  if (!garrisoned(holding)) problems.push('the parcel is not garrisoned after a detachment');
  if (canDetach(party[0], muster)) problems.push('an already-detached officer can be detached again');

  // A garrison keeps the ground from thinning away entirely.
  holding.strength = 0;
  garrisonHold(holding);
  if ((holding.strength | 0) < 4) problems.push('a garrisoned parcel still thinned to nothing');
  if (!(holding.garrisonBaked > 0) || postedMen(holding) !== (holding.garrisonStrength | 0)) problems.push('a detached squad was counted twice, or not at all');
  if (postedMen({ garrisonStrength: 20, garrisonSize: 4 }) !== 20) problems.push('a shuffled garrison was counted a second time');
  if (postedMen({ garrisonStrength: 0, garrisonSize: 4 }) !== 12) problems.push('a bare detach lost its men');

  // And they can be called back.
  const rline = recall(party[0], [holding]);
  if (!rline) problems.push('a detached officer could not be recalled');
  if (garrisoned(holding)) problems.push('the parcel is still garrisoned after a recall');
  if (!canDetach(party[0], muster)) problems.push('a recalled officer cannot be sent out again');
  return problems;
}
