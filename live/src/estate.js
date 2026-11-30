// ============================================================================
// THE HONOUR — the whole of what a cavalier holds, and of whom, and who holds
// of them.
//
// v3.30. "Honour" is the right medieval word and not a boast: an honour is the
// entire complex of lands, rights and people attached to one seat. It is what
// a chancery would have on one sheet, and it is the thing the corner HUD can
// only ever hint at.
//
// ── WHY IT EXISTS ─────────────────────────────────────────────────────────
// The game grew a real ladder — followers, squads, platoons, officers,
// parcels, clients, houses, the Assize, the Seat — and the only readouts were
// a five-row corner panel and a Company card that stopped at the party. There
// was nowhere to see the SHAPE of a station: what you hold, what it yields,
// who you answer to, and who answers to you.
//
// ── THE CHAIN RUNS BOTH WAYS, WHICH IS THE POINT ──────────────────────────
// Subinfeudation is not a ladder you stand on top of. It is a chain you are a
// LINK in. Above you is the patron who spoke for your first parcel, and above
// them whoever they hold of, up to a Seat that is very often empty. Below you
// are your officers, your clients, your parcels — each of which is somebody
// else's whole world.
//
// A player at the stirrup has neither, and this screen says so plainly rather
// than showing an empty scaffold. It fills in as the station does.
//
// ── THE REGISTER IT IS DRAWN IN ───────────────────────────────────────────
// The presentation borrows the first Civilization's status/demographics habit:
// a plain full-page report, ruled columns, a rank against rivals for every
// figure, and no ornament that is not a number. That register is chosen
// deliberately — the rest of this game is heraldic and florid, so the moment
// the player starts governing, the game should start handing them a FORM.
//
// This module computes; it draws nothing. game.js renders what it returns.
// ============================================================================

import { detectRung, detectHost, hostSize, captainCount, titheOf, RUNG,
         RUNG_LABEL, HOST_LABEL, holdingCutOff, planeLedger, planesHeld,
         wholePlanes, isStanchiar, isMarcher, planeTithes,
         swornParcelsOf, swornPowerOf } from './ascent.js';
import { rankOfAscent, rankOfLord, titleCase, titleOf } from './peerage.js';
import { squadSize } from './squads.js';

/**
 * WHO YOU HOLD OF, upward, nearest first.
 *
 * The chain stops when it runs out of named superiors, which is the normal
 * case: most worlds have no Emperor and most patrons hold of nobody in
 * particular. An honest short chain beats an invented long one.
 */
export function chainAbove(ascent, greatGame, era) {
  const out = [];
  if (!ascent) return out;

  const swornNames = new Set(((ascent.swornLords || []).map((s) => s && s.name).filter(Boolean)));
  const named = ascent.seatedBy || (ascent.holdings || []).map((h) => h.grantedBy).find(Boolean);
  // v6.79 — a lord who took wages is BELOW you. Do not list them as a superior
  // just because their name is on the first sitting.
  const namedUp = named && !swornNames.has(named) ? named : null;
  const lords = (greatGame && greatGame.lords) || [];
  const byName = (n) => lords.find((l) => l && !l.isPlayer && l.name === n) || null;

  let cur = namedUp ? byName(namedUp) : null;
  if (namedUp && !cur) {
    // The patron is remembered by name even after their house has gone under —
    // which is a real medieval situation and worth showing rather than hiding.
    out.push({ name: namedUp, rank: null, note: 'spoke for your first parcel', gone: true });
  }

  const seen = new Set();
  let guard = 0;
  while (cur && guard++ < 6 && !seen.has(cur.id)) {
    seen.add(cur.id);
    const peer = rankOfLord(cur, era);
    out.push({
      id: cur.id,
      name: cur.name,
      rank: peer ? titleCase(peer.name) : null,
      arms: cur.arms || null,
      holdings: cur.holdings ? cur.holdings.size : 0,
      power: cur.power | 0,
      note: out.length === 0 ? 'spoke for your first parcel' : 'holds of, in turn',
    });
    cur = cur.cadetOf ? lords.find((l) => l.id === cur.cadetOf) : null;
  }

  // The top of the chain is a fact about the world, not about you.
  const victor = greatGame && greatGame.victor;
  if (victor && !victor.isPlayer) {
    out.push({ name: victor.name, rank: 'Emperor', note: 'has settled the board', crown: true });
  } else if (ascent.emperor) {
    out.push({ name: 'you', rank: 'Emperor', note: 'there is nobody above', crown: true });
  } else {
    out.push({ name: 'the Imperial Seat', rank: null, note: 'stands empty', empty: true });
  }
  return out;
}

/**
 * WHO HOLDS OF YOU, downward. Officers, then clients, then parcels.
 *
 * Each row carries the one number that makes it legible: an officer's service,
 * a client town's temper, a parcel's tithe and whether you can currently reach
 * it. Reachability matters — a cut-off parcel yields nothing.
 */
export function chainBelow(ascent, party, muster, currentPlaneId) {
  const rows = [];
  const isOfficer = (c) => !!(c && (c.promoted || /_p$/.test(c.id || '')));

  // v3.34 - an officer is reported by what they COMMAND, because a promoted
  // man with nobody under him is a title and the page should not flatter it.
  const officerRow = (c, fallback) => {
    const n = squadSize(c, muster);
    const where = c.detachedTo || null;
    return {
      kind: 'officer',
      name: c.name || 'a serjeant',
      detail: where
        ? `holding ${where} with ${n}`
        : (c.peerTitle || c.job || 'promoted'),
      figure: where ? 'DETACHED' : (n ? `${n} under them` : fallback),
      detached: !!where,
    };
  };
  for (const c of (party || [])) {
    if (!c || !c.alive || !isOfficer(c)) continue;
    rows.push(officerRow(c, `${c.planesServed | 0} planes served`));
  }
  for (const c of (muster || [])) {
    if (!isOfficer(c)) continue;
    rows.push(officerRow(c, 'in the muster'));
  }
  for (const s of ((ascent && ascent.swornLords) || [])) {
    const n = s.parcels | 0;
    rows.push({
      kind: 'sworn',
      name: s.name || 'a sworn house',
      detail: 'holds of you',
      figure: n
        ? `${n} parcel${n === 1 ? '' : 's'} · power ${s.power | 0}`
        : `power ${s.power | 0}`,
    });
  }
  // v11.28 — display town county title // V1128_ESTATE_COUNTY_MARKER
  for (const t of ((ascent && ascent.clients) || [])) {
    rows.push({
      kind: 'client',
      name: t.name || 'a town',
      detail: t.tenantName ? `tenant of ${t.tenantName}` : (t.countyTitle || (t.county ? `County of ${t.county}` : 'came over')),
      figure: t.mood || 'sworn',
    });
  }
  for (const h of ((ascent && ascent.holdings) || [])) {
    const cut = holdingCutOff(ascent, h, currentPlaneId);
    rows.push({
      kind: 'parcel',
      name: `Parcel ${h.designation}`,
      detail: h.planeName,
      figure: cut ? 'CUT OFF' : (h.garrison ? `held \u00b7 yields ${h.tithe}` : `yields ${h.tithe}`),
      cut,
      strength: h.strength | 0,
    });
  }
  return rows;
}

/**
 * THE DEMOGRAPHICS PAGE — every figure with a rank against the rivals.
 *
 * The first Civilization's trick was never the numbers, it was the RANK beside
 * each number: "3rd of 7" tells you what to do next in a way that "power 44"
 * never does. So every row here carries its standing on the board.
 */
export function demographics(ascent, party, muster, greatGame, currentPlaneId, cube) {
  const lords = ((greatGame && greatGame.lords) || []).filter((l) => l && !l.isPlayer);
  const rankAmong = (value, pick) => {
    const all = lords.map(pick).filter((v) => typeof v === 'number');
    if (!all.length) return null;
    const better = all.filter((v) => v > value).length;
    return { place: better + 1, of: all.length + 1 };
  };

  const power = ((ascent && ascent.power) | 0) + swornPowerOf(ascent);
  const held = ((ascent && ascent.holdings) || []).length + swornParcelsOf(ascent);
  const host = hostSize(party, muster);
  const t = titheOf(ascent, party, currentPlaneId, muster);

  return [
    { label: 'Power', value: power,
      rank: rankAmong(power, (l) => l.power | 0) },
    { label: 'Parcels held', value: held,
      rank: rankAmong(held, (l) => (l.holdings ? l.holdings.size : 0)) },
    { label: 'The host', value: host, note: HOST_LABEL[detectHost(party, muster)] || '' },
    { label: 'Officers', value: captainCount(party, muster),
      note: detachedCount(muster) ? `${detachedCount(muster)} detached to ground` : '' },
    // POLYASSET IS LOAD-BEARING HERE, not decorative.
    //
    // The standing complaint against the first polyasset pass was that the odd
    // formats were used as attract-page thumbnails and nothing else. The NDC
    // cube is a genuinely multidimensional artefact - plane x family x measure
    // - and `yieldTithe()` already pays the rider out of it. So the figure
    // this page reports is the CUBE's, read through the same cell, and the
    // note says which reading the player is looking at. If the decoder is late
    // the formula answers and the page says so rather than lying.
    revenueRow(t, ascent, currentPlaneId, cube),
    { label: 'Cut off', value: t.cut, note: t.cut ? 'parcels you cannot reach' : 'nothing unreachable' },
  ];
}

/**
 * The revenue figure, preferring the polyasset NDC cube over the formula.
 *
 * `cube` is `houseground.titheCell` or anything with its shape: (depth,
 * arcana, measure) -> a number or null. Null means the decoder has not landed
 * yet, which is a normal state on the first frames of a run and must not be
 * reported as zero revenue.
 */
function revenueRow(t, ascent, currentPlaneId, cube) {
  const live = ((ascent && ascent.holdings) || [])
    .filter((h) => !holdingCutOff(ascent, h, currentPlaneId));
  let fromCube = null;
  if (typeof cube === 'function' && live.length) {
    let sum = 0;
    let read = 0;
    for (const h of live) {
      const cell = cube(h.depth | 0, h.arcana || null, 0);
      if (cell == null) continue;
      read += 1;
      sum += Math.max(1, Math.round((cell / 40) * 2));
    }
    if (read) fromCube = Math.max(0, sum - (t.wages | 0));
  }
  const value = fromCube == null ? t.essence : fromCube;
  return {
    label: 'Revenue',
    value,
    note: fromCube == null
      ? `${t.gross} gross less ${t.wages} in wages (by formula)`
      : `off the NDC cube, less ${t.wages} in wages`,
  };
}

function detachedCount(muster) {
  return (muster || []).filter((m) => m && m.detachedTo).length;
}

/**
 * v6.65 — WHO IS COMING FOR YOU. The houses that outweigh the player's house
 * and hold ground on the frontier of its planes — the same two gates the war
 * engine reads when it chooses prey, shown to the player before the blow
 * lands. The Honour page prints them so the downward half of the ladder is
 * legible; the board clock sounds the horn when a new one appears.
 */
function threatsRows(ascent, greatGame) {
  if (!ascent || !greatGame || typeof greatGame.threatsOf !== 'function') return [];
  if (!(ascent.holdings || []).length || !greatGame.playerLord) return [];
  return greatGame.threatsOf(greatGame.playerLord).map((t) => ({
    name: t.name, power: t.power | 0, holdings: t.holdings | 0,
    pact: !!t.pact, beaten: !!t.beaten,
  }));
}

/** The whole report, in one call. */
export function honour(ascent, party, recruited, muster, greatGame, currentPlaneId, era, cube) {
  const rung = detectRung(ascent, party, recruited);
  const peer = rankOfAscent(ascent);
  return {
    rung,
    rungLabel: RUNG_LABEL[Math.max(0, Math.min(RUNG_LABEL.length - 1, rung))],
    title: peer ? titleCase((titleOf(peer, (ascent && ascent.houseName) || 'you') || peer).name || peer.name) : null,
    house: (ascent && ascent.houseName) || null,
    above: chainAbove(ascent, greatGame, era),
    below: chainBelow(ascent, party, muster, currentPlaneId),
    figures: demographics(ascent, party, muster, greatGame, currentPlaneId, cube),
    // v6.65 — the houses that could take what you hold, ranked by power.
    threats: threatsRows(ascent, greatGame),
    // v6.67 — THE PLANES. The plane is the boundary between House Minor and
    // House Major, and the ledger shows how much of each plane is actually
    // yours — parcels of nine, whether it is whole, and whether a Marcher's
    // reach is complete. The peerage always carried this dimension; the
    // Honour page now shows it.
    planes: planeLedger(ascent, currentPlaneId),
    planesHeld: planesHeld(ascent),
    wholePlanes: wholePlanes(ascent).length,
    stanchiar: isStanchiar(ascent),
    marcher: isMarcher(ascent),
    // v6.67 — WHAT THE PLANES BRING IN. One row per yielding plane with the
    // season's tithe: parcels, the whole-plane premium, garrison, and the
    // client towns standing on it.
    planeTithes: planeTithes(ascent),
    // A plain cavalier gets a page that says so, rather than an empty form.
    barren: rung <= RUNG.rider,
  };
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const empty = {
    rung: 0, holdings: [], clients: [], power: 0, houseName: null,
    emperor: false, seatedBy: null,
  };

  // A cavalier has no chain below and is told so honestly.
  const plain = honour(empty, [{ alive: true, id: 'footman', name: 'a footman' }], [], [], null, null, 0);
  if (!plain.barren) problems.push('a plain cavalier does not read as barren');
  if (plain.below.length) problems.push('a cavalier has vassals');

  // The chain above always terminates — an empty Seat is still a top.
  if (!plain.above.length) problems.push('the chain above never terminates');
  const top = plain.above[plain.above.length - 1];
  if (!top.crown && !top.empty) problems.push('the chain above ends on neither a crown nor an empty Seat');

  // A seated rider reports parcels below, and a cut-off parcel says so.
  const seated = Object.assign({}, empty, {
    holdings: [
      { planeId: 'material', planeName: 'Material', designation: 'IX', tithe: 2, strength: 8 },
      { planeId: 'fire', planeName: 'Fire', designation: 'XI', tithe: 3, strength: 8 },
    ],
    power: 16,
  });
  const rep = honour(seated, [], [], [], null, 'material', 0);
  if (rep.barren) problems.push('a seated rider reads as barren');
  const parcels = rep.below.filter((r) => r.kind === 'parcel');
  if (parcels.length !== 2) problems.push(`expected 2 parcels below, got ${parcels.length}`);
  if (!parcels.some((r) => r.cut)) problems.push('no parcel reads as cut off while standing on the other');

  // v6.79 — A SWORN LORD HOLDS OF YOU, not the other way.
  {
    const fealty = Object.assign({}, empty, {
      holdings: [{ planeId: 'material', planeName: 'Material', designation: 'I', tithe: 2, strength: 8, grantedBy: 'Hesk' }],
      power: 16,
      seatedBy: null,
      swornLords: [{ id: 'h', name: 'Hesk', parcels: 4, power: 30 }],
    });
    const r = honour(fealty, [], [], [], null, 'material', 0);
    if (!r.below.some((row) => row.kind === 'sworn' && row.name === 'Hesk')) {
      problems.push('a sworn lord does not appear below the cavalier');
    }
    if (r.above.some((row) => row.name === 'Hesk')) {
      problems.push('a sworn lord was listed as a superior');
    }
  }

  // v6.96 — A TOWN SNATCHED AS A TENANT NAMES THE OFFICER.
  {
    const tenanted = Object.assign({}, empty, {
      clients: [{ name: 'Quickford', tenantOf: 'hesk', tenantName: 'Hesk' }],
      power: 2,
    });
    const r = honour(tenanted, [], [], [], null, null, 0);
    if (!r.below.some((row) => row.kind === 'client' && row.detail === 'tenant of Hesk')) {
      problems.push('a tenant town did not name its officer on the honour');
    }
  }

  // Every figure must be present even with no board to rank against.
  if (rep.figures.length < 6) problems.push('the demographics page lost rows without a board');
  for (const f of rep.figures) {
    if (typeof f.value !== 'number' || Number.isNaN(f.value)) {
      problems.push(`figure "${f.label}" is not a number`);
    }
  }
  // The cube must be PREFERRED when it answers, and must not be reported as
  // zero revenue while its decoder is still in flight.
  const withCube = honour(seated, [], [], [], null, 'material', 0, () => 80);
  const rev = withCube.figures.find((f) => f.label === 'Revenue');
  if (!rev || !/NDC cube/.test(rev.note)) {
    problems.push('the cube answered and the page still quoted the formula');
  }
  const lateCube = honour(seated, [], [], [], null, 'material', 0, () => null);
  const rev2 = lateCube.figures.find((f) => f.label === 'Revenue');
  if (!rev2 || !/by formula/.test(rev2.note)) {
    problems.push('a late decoder did not fall back to the formula');
  }
  return problems;
}
