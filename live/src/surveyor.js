// ============================================================================
// THE SURVEYOR — the Cadastre that actually files. v5.42.
//
// ── THE TWO CADASTRES ─────────────────────────────────────────────────────
// `cadastre.js` has, since v1.20, named the ground: a plane is a parcel, it
// has a designation, a holder and a tithe, and its own comment says so
// plainly — "Additive: this names and describes. It changes no rule, no stat,
// no cost." It is a very good joke about the Brass Bureau and it administers
// nothing.
//
// `odin/cadastre.odin` is the other half: 41 exports of a real land register
// with rights, unrest, borders, garrisons, corridors home, and parcels that
// change hands without a battle. It compiles. It ships in `chancery.wasm`. It
// carries THIRTEEN SELF-TESTS ABOUT ITS OWN CORRECTNESS, all of which pass,
// and it has never once been called by the game.
//
// This module is the join, and it is not a wrapper: it gives the parcel system
// content it has never had. Until now a holding was
//
//     { designation: 'A', strength: 6, tithe: 2, seasonsHeld: 0 }
//
// — two numbers that never moved. A parcel now carries RIGHTS that pay
// differently and fail differently, UNREST that rises from being cut off and
// surrounded and falls from garrisons and neighbours and sanctuary, and a
// corridor home that an enemy can stand in the middle of. A mine you cannot
// walk to stops paying without anybody besieging it.
//
// ── WHY THE TWIN IS WRITTEN OUT IN FULL ───────────────────────────────────
// House rule: wasm is an optimisation, never an authority. So every rule below
// exists twice — once in Odin and once here — and `tools/surveyor_parity.mjs`
// drives both over the same boards and fails on any disagreement. That is a
// real cost and it buys the only thing that makes a second implementation
// worth having: if they disagree, somebody is wrong and we find out on the
// same day rather than in a save file.
//
// The constants are lifted from the Odin, deliberately with its reasoning
// attached, because a number copied without its argument is a number that will
// drift.
// ============================================================================

import { pickModule } from './polyglot.js';

/** Eight parcels a plane, nine planes. The Odin cap, and it is a hard one. */
export const MAX_PARCELS = 8;
export const MAX_PLANES = 9;
export const NOBODY = -1;

/**
 * THE SIX RIGHTS, in the order `odin/cadastre.odin` declares them. The order
 * IS the wire format — a rights value is a bitfield — so this array may be
 * added to at the end and never reordered.
 */
export const RIGHTS = [
  { id: 'toll', bit: 1, name: 'Toll', yield: 4, floor: 60,
    note: 'the roads pay' },
  { id: 'levy', bit: 2, name: 'Levy', yield: 2, floor: 40,
    note: 'men may be raised here' },
  { id: 'warren', bit: 4, name: 'Warren', yield: 3, floor: 75,
    note: 'the hunt, and the food that comes with it' },
  { id: 'mint', bit: 8, name: 'Mint', yield: 9, floor: 50,
    note: 'coin may be struck — rare, and worth a war' },
  { id: 'sanctuary', bit: 16, name: 'Sanctuary', yield: 1, floor: 100,
    note: 'no violence here without a reckoning' },
  { id: 'wardship', bit: 32, name: 'Wardship', yield: 2, floor: 65,
    note: 'the holder speaks for minors and their lands' },
];

export const RIGHT_BY_ID = Object.fromEntries(RIGHTS.map((r) => [r.id, r]));

/**
 * What a quiet, connected parcel forgives each turn.
 *
 * Four, and the Odin says why: a single failed assault leaves +20, so five
 * peaceful turns undo it — long enough to matter and short enough that a lord
 * can wait it out. Its comment also records what happened without this:
 * sixty turns produced 180 battles and NOT ONE parcel changing hands, because
 * a grievance that can only accumulate is not a grievance, it is a ratchet.
 */
export const PEACE_HEALS = 4;

/** Sanctuary's floor is 100 — it is the one right no amount of fury stops. */
export function rightSurvives(right, unrest) {
  return (unrest | 0) < right.floor;
}

/** The rights a parcel carries, decoded from its bitfield. */
export function rightsOf(bits) {
  return RIGHTS.filter((r) => ((bits | 0) & r.bit) !== 0);
}

/** The bitfield for a list of right ids. */
export function rightsBits(ids) {
  let b = 0;
  for (const id of ids || []) {
    const r = RIGHT_BY_ID[id];
    if (r) b |= r.bit;
  }
  return b;
}

/**
 * WHAT RIGHTS A PARCEL WAS BORN WITH.
 *
 * Deterministic from the parcel's own identity, so the same journey always
 * reads the same — which is `cadastre.js`'s rule and it is a good one. A Mint
 * is deliberately rare: it is worth nine, more than twice anything else, and
 * the Odin's own note is that it is "worth a war."
 */
export function bornRights(planeId, designation, seed) {
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  const key = `${planeId || '?'}:${designation || '?'}`;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  const roll = (n) => { h = Math.imul(h ^ 0x9e3779b9, 16777619) >>> 0; return h % n; };

  const ids = [];
  if (roll(100) < 62) ids.push('toll');
  if (roll(100) < 55) ids.push('levy');
  if (roll(100) < 44) ids.push('warren');
  if (roll(100) < 8) ids.push('mint');          // rare, and worth a war
  if (roll(100) < 18) ids.push('sanctuary');
  if (roll(100) < 22) ids.push('wardship');
  // A parcel with nothing at all is a parcel nobody would accept as a grant,
  // so the floor is one right and it is the commonest one.
  if (!ids.length) ids.push('toll');
  return rightsBits(ids);
}

// ---------------------------------------------------------------------------
// THE BOARD, IN JAVASCRIPT. The twin's whole state.
// ---------------------------------------------------------------------------

function emptyPlane() {
  return { parcels: [], adj: [], turn: 0 };
}

let boards = Array.from({ length: MAX_PLANES }, emptyPlane);
let useOdin = false;

/** Which side is answering. The harness flips it; the game asks it. */
export function backend() { return useOdin ? 'odin' : 'twin'; }

function rawOdin() {
  const m = pickModule ? pickModule('odin_module', 'odin') : null;
  return m && typeof m.cd_reset === 'function' ? m : null;
}

// ---------------------------------------------------------------------------
// v8.18 — THE TWIN IS THE STATE; THE ODIN IS ASKED.
//
// Found by Douglas in play: a parcel "went over" to nobody the season after
// it was entered. The campaign season (v7.98, campaign.js) uploads the nine
// home planes into the SAME Odin plane slots this register uses — the Odin
// has nine, there are no spares — and the Surveyor had been reading the
// Odin's memory as if it were its own. After a season the Odin held the
// campaign's board; `holderOf` answered about somebody else's parcel; the
// holding was struck off the roll.
//
// The house rule already said it: wasm is an optimisation, never an
// authority. So the JS twin below is now the ONLY state. Every write lands
// on the twin and marks the Odin stale; every read that wants the Odin
// first re-uploads the twin (cheap: nine planes of eight parcels) if
// anything — this file or anybody else — has touched the module since. A
// turn and a settlement still ask the Odin to DECIDE (so the parity of the
// shipped module is proved live), and its answer is read straight back into
// the twin, so the two cannot drift apart between calls.
//
// Anyone else who uses the Odin's cadastre calls `odinDirty()` when done.
// ---------------------------------------------------------------------------
let odinStale = true;

/** Somebody else has written to the Odin's cadastre; re-upload before reading. */
export function odinDirty() { odinStale = true; }

function uploadPlane(m, p) {
  const b = boards[p];
  m.cd_reset(p);
  if (!b || !b.parcels.length) return;
  for (const q of b.parcels) m.cd_add(p, q.holder | 0, (q.rights | 0) & 0x3f, q.ground | 0, q.seat ? 1 : 0);
  for (let i = 0; i < b.parcels.length; i++) {
    for (let j = i + 1; j < b.parcels.length; j++) if (b.adj[i] && b.adj[i][j]) m.cd_border(p, i, j);
  }
  for (let i = 0; i < b.parcels.length; i++) {
    const q = b.parcels[i];
    if (q.unrest) m.cd_set_unrest(p, i, q.unrest | 0);
    if (q.garrison) m.cd_set_garrison(p, i, q.garrison | 0);
  }
}

/** Copy the Odin's answer for a plane back into the twin (after cd_turn / cd_settle). */
function readBack(m, p, took) {
  const b = boards[p];
  if (!b) return;
  for (let i = 0; i < b.parcels.length; i++) {
    const q = b.parcels[i];
    const holder = m.cd_holder(p, i);
    const u = m.cd_unrest(p, i);
    if (typeof u === 'number' && u >= 0) q.unrest = u | 0;
    if (typeof holder === 'number' && (holder | 0) !== q.holder) {
      // the Odin exports no garrison/seat readers; the rule for a parcel that
      // changed hands is the same in both twins (revolt: garrison 0; a taken
      // field: the victor's ground × 5) and it is applied here
      q.holder = holder | 0;
      q.seat = false;
      q.garrison = took ? (took.ground | 0) * 5 : 0;
    }
  }
}

/** The Odin, with the twin's whole state on it. null when absent or not wanted. */
function odin() {
  if (!useOdin) return null;
  const m = rawOdin();
  if (!m) return null;
  if (odinStale) {
    for (let p = 0; p < MAX_PLANES; p++) uploadPlane(m, p);
    odinStale = false;
  }
  return m;
}

/**
 * Point the register at the wasm module, or back at the twin.
 *
 * Returns what it actually got. A caller that asks for Odin and is handed
 * 'twin' has not failed at anything — the module is late or absent and every
 * rule below still runs.
 */
export function useModule(want) {
  useOdin = !!want && !!rawOdin();
  return backend();
}

// ---------------------------------------------------------------------------
// WRITING THE REGISTER
// ---------------------------------------------------------------------------

/** Clear a plane's register. */
export function reset(plane) {
  const p = plane | 0;
  if (p < 0 || p >= MAX_PLANES) return;
  boards[p] = emptyPlane();
  odinStale = true;
}

/**
 * File a parcel. Returns its index, or -1.
 *
 * `seat` is the holder's own seat and it is load-bearing: a seat cannot be cut
 * off from itself, does not revolt, and is what every other parcel of that
 * house must find a corridor to.
 */
export function add(plane, holder, rights, ground, seat) {
  const p = plane | 0;
  if (p < 0 || p >= MAX_PLANES) return -1;
  const b = boards[p];
  if (b.parcels.length >= MAX_PARCELS) return -1;
  const i = b.parcels.length;
  b.parcels.push({
    holder: holder | 0,
    rights: (rights | 0) & 0x3f,
    unrest: 0,
    ground: ground | 0,
    seat: !!seat,
    garrison: 0,
  });
  b.adj.push(new Array(MAX_PARCELS).fill(false));
  for (const row of b.adj) while (row.length < MAX_PARCELS) row.push(false);
  odinStale = true;
  return i;
}

/**
 * Two parcels border each other.
 *
 * SYMMETRIC, always, and there is deliberately no way to set only one side.
 * The Odin's comment: a map where A borders B and B does not border A is a bug
 * rather than a design.
 */
export function border(plane, a, b2) {
  const p = plane | 0;
  if (p < 0 || p >= MAX_PLANES) return;
  const b = boards[p];
  const i = a | 0, j = b2 | 0;
  if (i === j || i < 0 || j < 0 || i >= b.adj.length || j >= b.adj.length) return;
  b.adj[i][j] = true;
  b.adj[j][i] = true;
  odinStale = true;
}

export function setUnrest(plane, i, u) {
  const b = boards[plane | 0];
  if (!b || !b.parcels[i | 0]) return;
  b.parcels[i | 0].unrest = Math.max(0, Math.min(100, u | 0));
  odinStale = true;
}

export function setGarrison(plane, i, s) {
  const b = boards[plane | 0];
  if (!b || !b.parcels[i | 0]) return;
  b.parcels[i | 0].garrison = Math.max(0, s | 0);
  odinStale = true;
}

// ---------------------------------------------------------------------------
// READING IT
// ---------------------------------------------------------------------------

const at = (plane, i) => {
  const b = boards[plane | 0];
  return b && b.parcels[i | 0] ? b.parcels[i | 0] : null;
};

export function count(plane) {
  const m = useOdin && odin();
  if (m) return m.cd_count(plane | 0);
  const b = boards[plane | 0];
  return b ? b.parcels.length : 0;
}

export function holderOf(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_holder(plane | 0, i | 0);
  const q = at(plane, i);
  return q ? q.holder : NOBODY;
}

export function unrestOf(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_unrest(plane | 0, i | 0);
  const q = at(plane, i);
  return q ? q.unrest : 0;
}

export function borders(plane, a, b2) {
  const m = useOdin && odin();
  if (m) return m.cd_borders(plane | 0, a | 0, b2 | 0) === 1;
  const b = boards[plane | 0];
  return !!(b && b.adj[a | 0] && b.adj[a | 0][b2 | 0]);
}

/** The seat of a house on this plane, or -1. */
export function seatOf(plane, house) {
  const b = boards[plane | 0];
  if (!b) return -1;
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].seat && b.parcels[i].holder === (house | 0)) return i;
  }
  return -1;
}

/**
 * IS THIS PARCEL CUT OFF FROM ITS HOLDER'S SEAT?
 *
 * Through FRIENDLY GROUND only. The Odin's argument, and it is the best rule
 * in the module: an enemy sitting between a lord and their mine does not need
 * to besiege it — the mine simply stops paying.
 */
export function cutOff(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_cut_off(plane | 0, i | 0) === 1;
  const b = boards[plane | 0];
  const q = at(plane, i);
  if (!b || !q) return false;
  if (q.seat) return false;
  const seat = seatOf(plane, q.holder);
  if (seat < 0) return true;
  // A walk restricted to the holder's own parcels.
  const seen = new Set([seat]);
  const stack = [seat];
  while (stack.length) {
    const cur = stack.pop();
    if (cur === (i | 0)) return false;
    for (let j = 0; j < b.parcels.length; j++) {
      if (seen.has(j) || !b.adj[cur][j]) continue;
      if (b.parcels[j].holder !== q.holder) continue;
      seen.add(j);
      stack.push(j);
    }
  }
  return true;
}

/**
 * WHAT A PARCEL PAYS THIS TURN.
 *
 * Three ways to earn nothing, and the Odin insists all three be legible to a
 * player looking at the map: cut off, unrest past that particular right's
 * floor, or no rights worth exercising at all.
 */
export function parcelYield(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_parcel_yield(plane | 0, i | 0);
  const q = at(plane, i);
  if (!q) return 0;
  if (cutOff(plane, i)) return 0;
  let total = 0;
  for (const r of rightsOf(q.rights)) {
    if (!rightSurvives(r, q.unrest)) continue;
    total += r.yield;
  }
  return total;
}

export function houseYield(plane, house) {
  const m = useOdin && odin();
  if (m) return m.cd_house_yield(plane | 0, house | 0);
  const b = boards[plane | 0];
  if (!b) return 0;
  let total = 0;
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder === (house | 0)) total += parcelYield(plane, i);
  }
  return total;
}

export function houseParcels(plane, house) {
  const m = useOdin && odin();
  if (m) return m.cd_house_parcels(plane | 0, house | 0);
  const b = boards[plane | 0];
  if (!b) return 0;
  return b.parcels.filter((q) => q.holder === (house | 0)).length;
}

export function houseGround(plane, house) {
  const m = useOdin && odin();
  if (m) return m.cd_house_ground(plane | 0, house | 0);
  const b = boards[plane | 0];
  if (!b) return 0;
  return b.parcels.reduce((a, q) => a + (q.holder === (house | 0) ? q.ground : 0), 0);
}

/** Neighbours NOT held by this parcel's holder. The thing unrest rises from. */
export function pressureOn(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_pressure(plane | 0, i | 0);
  const b = boards[plane | 0];
  const q = at(plane, i);
  if (!b || !q) return 0;
  let n = 0;
  for (let j = 0; j < b.parcels.length; j++) {
    if (j === (i | 0) || !b.adj[i | 0][j]) continue;
    if (b.parcels[j].holder !== q.holder) n += 1;
  }
  return n;
}

/** Neighbours that ARE held by this parcel's holder. */
export function friendsOf(plane, i) {
  const m = useOdin && odin();
  if (m) return m.cd_friends(plane | 0, i | 0);
  const b = boards[plane | 0];
  const q = at(plane, i);
  if (!b || !q) return 0;
  let n = 0;
  for (let j = 0; j < b.parcels.length; j++) {
    if (j === (i | 0) || !b.adj[i | 0][j]) continue;
    if (b.parcels[j].holder === q.holder) n += 1;
  }
  return n;
}

/** Yield x3, plus ground, minus six for every cut-off parcel. */
export function houseStanding(plane, house) {
  const m = useOdin && odin();
  if (m) return m.cd_house_standing(plane | 0, house | 0);
  const b = boards[plane | 0];
  if (!b) return 0;
  let score = houseYield(plane, house) * 3 + houseGround(plane, house);
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder !== (house | 0)) continue;
    if (cutOff(plane, i)) score -= 6;
  }
  return score;
}

/** Who presses hardest on a parcel, or -1 when nobody does or it is tied. */
export function strongestNeighbour(plane, i) {
  const b = boards[plane | 0];
  const q = at(plane, i);
  if (!b || !q) return -1;
  const counts = new Map();
  for (let j = 0; j < b.parcels.length; j++) {
    if (j === (i | 0) || !b.adj[i | 0][j]) continue;
    const h = b.parcels[j].holder;
    if (h === q.holder || h < 0) continue;
    counts.set(h, (counts.get(h) || 0) + 1);
  }
  let best = -1, bestN = 0, tied = false;
  for (const [h, n] of [...counts.entries()].sort((x, y) => x[0] - y[0])) {
    if (n > bestN) { bestN = n; best = h; tied = false; }
    else if (n === bestN && bestN > 0) tied = true;
  }
  return (bestN === 0 || tied) ? -1 : best;
}

// ---------------------------------------------------------------------------
// THE TURN
// ---------------------------------------------------------------------------

/**
 * ONE TURN ON ONE PLANE. Returns how many parcels revolted.
 *
 * Land changes hands without a battle, and that is the point: the strategic
 * layer has to be able to move on its own or it is a scoreboard for the
 * tactical one.
 *
 * Two ordering rules are copied from the Odin because both were bugs there
 * first, and a twin that gets them wrong is worse than no twin:
 *
 *   · WHO IS BOILING IS CAPTURED BEFORE ANY HEALING. Adding PEACE_HEALS first
 *     made revolts flatly impossible — a parcel pinned at 100 was knocked to
 *     96 by the first line of the sweep, and the revolt test asks for 100.
 *   · REVOLTS RESOLVE AFTER EVERY PARCEL HAS MOVED, so the order parcels were
 *     registered in cannot change the outcome. A turn that depends on
 *     declaration order will differ between the wasm and the twin for no
 *     visible reason.
 */
export function advance(plane) {
  const m = useOdin && odin();
  const p = plane | 0;
  if (m) {
    const r = m.cd_turn(p);
    readBack(m, p);
    if (boards[p]) boards[p].turn += 1;
    return r;
  }
  const b = boards[p];
  if (!b) return 0;
  b.turn += 1;
  let revolts = 0;

  const boiling = b.parcels.map((q) => q.unrest >= 100);

  for (let i = 0; i < b.parcels.length; i++) {
    const q = b.parcels[i];
    let delta = -PEACE_HEALS;
    if (cutOff(p, i)) delta += 12;
    delta += pressureOn(p, i) * 3;
    delta -= friendsOf(p, i) * 4;
    if (q.garrison > 0) delta -= Math.min(Math.floor(q.garrison / 50), 8);
    if ((q.rights & RIGHT_BY_ID.sanctuary.bit) !== 0) delta -= 5;
    if (q.seat) delta -= 6;
    q.unrest = Math.max(0, Math.min(100, q.unrest + delta));
  }

  for (let i = 0; i < b.parcels.length; i++) {
    if (!boiling[i]) continue;
    const q = b.parcels[i];
    if (q.seat) continue;                                    // a seat does not revolt
    if ((q.rights & RIGHT_BY_ID.sanctuary.bit) !== 0) continue;  // nor a sanctuary
    const claimant = strongestNeighbour(p, i);
    if (claimant < 0) continue;
    q.holder = claimant;
    q.unrest = 55;
    q.garrison = 0;
    revolts += 1;
  }
  return revolts;
}

export function turnNumber(plane) {
  const b = boards[plane | 0];
  return b ? b.turn : 0;
}

/**
 * SETTLE A DECIDED BATTLE ONTO A PARCEL.
 *
 * The rule the battle module could not see on its own: winning does NOT
 * transfer the parcel. A victor whose surviving wings cannot hold ground —
 * flyers, siege trains — takes the field, rides away, and leaves the parcel
 * merely furious. An army has to be built for what you intend to do with it
 * rather than for winning fights.
 */
export function settle(plane, i, victor, took, ground) {
  const m = useOdin && odin();
  if (m) {
    const r = m.cd_settle(plane | 0, i | 0, victor | 0, took ? 1 : 0, ground | 0);
    readBack(m, plane | 0, took ? { ground } : null);
    return r;
  }
  const q = at(plane, i);
  if (!q) return 1;
  if (!took) {
    q.unrest = Math.min(100, q.unrest + 20);
    return 0;
  }
  if (q.holder === (victor | 0)) return 6;
  q.holder = victor | 0;
  q.garrison = (ground | 0) * 5;
  q.unrest = 70;
  q.seat = false;
  return 0;
}

// ---------------------------------------------------------------------------
// SAYING IT OUT LOUD
// ---------------------------------------------------------------------------

/** How a parcel reads on the Honour page. */
export function parcelLine(plane, i, designation) {
  const q = at(plane, i);
  if (!q) return '';
  const rs = rightsOf(q.rights);
  const live = rs.filter((r) => rightSurvives(r, q.unrest));
  const lost = rs.filter((r) => !rightSurvives(r, q.unrest));
  const bits = [`${designation || String.fromCharCode(65 + i)}`];
  bits.push(cutOff(plane, i) ? 'CUT OFF' : `${parcelYield(plane, i)}/turn`);
  if (live.length) bits.push(live.map((r) => r.name).join(', '));
  if (lost.length) bits.push(`(${lost.map((r) => r.name).join(', ')} withheld)`);
  bits.push(unrestWord(q.unrest));
  return bits.join(' · ');
}

/** Unrest, in words, because a number out of a hundred is not a feeling. */
export function unrestWord(u) {
  const n = u | 0;
  if (n >= 95) return 'at the point of revolt';
  if (n >= 75) return 'furious';
  if (n >= 50) return 'sullen';
  if (n >= 25) return 'grumbling';
  if (n >= 8) return 'uneasy';
  return 'quiet';
}

/** One line for the graft page: which side files, and how much is on the roll. */
export function surveyorLine() {
  let filed = 0;
  for (let p = 0; p < MAX_PLANES; p++) filed += count(p);
  return `the register is kept in ${backend() === 'odin' ? 'Odin' : 'JavaScript'}`
       + `: ${filed} parcel${filed === 1 ? '' : 's'} on the roll`;
}

/** Drop everything. The harness calls it between boards. */
export function clearAll() {
  boards = Array.from({ length: MAX_PLANES }, emptyPlane);
  odinStale = true;
}

/** v8.18 — the twin's row for a parcel, for the save. */
export function snapshot(plane, i) {
  const q = at(plane, i);
  return q ? { holder: q.holder, rights: q.rights, unrest: q.unrest, ground: q.ground, seat: !!q.seat, garrison: q.garrison } : null;
}

/** v8.18 — the garrison strength the register holds for a parcel. */
export function garrisonOf(plane, i) {
  const q = at(plane, i);
  return q ? (q.garrison | 0) : 0;
}

// ===========================================================================
// THE SEASON — `odin/campaign.odin`, twinned. v5.42.
//
// Twenty-five more exports, shipped in the same wasm, equally dark. This half
// is where the register stops being bookkeeping and starts being a strategy
// game: it says what the weather ALLOWS, and what a house INTENDS.
//
// Both halves are worth having for reasons the Odin argues better than a
// summary would, so its reasoning is carried across rather than paraphrased.
// ===========================================================================

/** The four seasons, in the Odin's declared order. The order is the wire. */
export const SEASONS = [
  { id: 'thaw', name: 'Thaw', note: 'roads are mud: nothing heavy moves' },
  { id: 'grass', name: 'Grass', note: 'the campaigning season proper — horses have forage' },
  { id: 'harvest', name: 'Harvest', note: 'everyone is needed at home; levies melt away' },
  { id: 'frost', name: 'Frost', note: 'hard ground, short days: good for a charge, bad for a siege' },
];

/** The six kinds of wing, from `odin/battle.odin`. Order is the wire. */
export const WINGS = [
  { id: 'foot', name: 'Foot', note: 'the line. Slow, and the only thing that holds ground.' },
  { id: 'horse', name: 'Horse', note: 'the charge. Decisive once, then spent.' },
  { id: 'flyers', name: 'Flyers', note: 'ignore terrain entirely, cannot hold anything' },
  { id: 'siege', name: 'Siege', note: 'breaks a line, breaks its own footing' },
  { id: 'levy', name: 'Levy', note: 'numerous, brittle' },
  { id: 'retinue', name: 'Retinue', note: "a lord's own: small, and worth three of anything else" },
];

const FOOT = 0, HORSE = 1, FLYERS = 2, SIEGE = 3, LEVY = 4, RETINUE = 5;

/**
 * WHAT MAY TAKE THE FIELD, by season.
 *
 * This is the rule that makes a calendar mean something instead of counting.
 * Mud stops a siege train and founders horses; the levy is in the fields at
 * harvest and will not come, whoever asks.
 */
const FIELDABLE = [
  [FOOT, FLYERS, LEVY, RETINUE],                          // Thaw
  [FOOT, HORSE, FLYERS, SIEGE, LEVY, RETINUE],            // Grass
  [FOOT, HORSE, FLYERS, SIEGE, RETINUE],                  // Harvest
  [FOOT, HORSE, FLYERS, LEVY, RETINUE],                   // Frost
];

/** Ten is ordinary. Anything else is the weather having an opinion. */
const VIGOUR = [
  { [FOOT]: 8, [FLYERS]: 12 },                            // Thaw: slogging; mud is not their problem
  { [HORSE]: 12 },                                        // Grass: forage, and room to run
  { [LEVY]: 5, [RETINUE]: 11 },                           // Harvest: professionals have no fields
  { [HORSE]: 12, [SIEGE]: 6, [FLYERS]: 8 },               // Frost: you cannot dig frozen earth
];

/** Which season a turn falls in. */
export function seasonOf(turn) {
  const m = useOdin && odin();
  if (m && typeof m.cp_season_of === 'function') return m.cp_season_of(turn | 0);
  return ((turn | 0) % SEASONS.length + SEASONS.length) % SEASONS.length;
}

/** May this kind of wing march at all this season? */
export function seasonAllows(season, wing) {
  const m = useOdin && odin();
  if (m && typeof m.cp_season_allows === 'function') {
    return m.cp_season_allows(season | 0, wing | 0) === 1;
  }
  const row = FIELDABLE[season | 0];
  return !!row && row.indexOf(wing | 0) >= 0;
}

/** How well it fights if it does. Ten is ordinary. */
export function seasonVigour(season, wing) {
  const m = useOdin && odin();
  if (m && typeof m.cp_season_vigour === 'function') {
    return m.cp_season_vigour(season | 0, wing | 0);
  }
  const row = VIGOUR[season | 0];
  if (!row) return 10;
  const v = row[wing | 0];
  return v === undefined ? 10 : v;
}

/** What a parcel WOULD pay if it were reachable and calm. The bidding figure. */
export function potentialYield(plane, i) {
  const m = useOdin && odin();
  if (m && typeof m.cp_potential_yield === 'function') {
    return m.cp_potential_yield(plane | 0, i | 0);
  }
  const q = at(plane, i);
  if (!q) return 0;
  return rightsOf(q.rights).reduce((a, r) => a + r.yield, 0);
}

export const AIMS = ['hold', 'consolidate', 'seize', 'punish'];

export const CAMPAIGN_FLOOR = 70;
export const CAMPAIGN_PER_YIELD = 11;

/** What a house can put in the field on a plane this season. */
export function campaignBudget(plane, house) {
  const m = useOdin && odin();
  if (m && typeof m.cp_budget === 'function') return m.cp_budget(plane | 0, house | 0);
  return CAMPAIGN_FLOOR + houseYield(plane, house) * CAMPAIGN_PER_YIELD;
}

/**
 * WHAT A HOUSE INTENDS THIS SEASON, and it can explain itself.
 *
 * The order of preference is the lord's personality showing, and the Odin is
 * emphatic about why: relieving your own stranded land beats taking somebody
 * else's, because a cut-off parcel is bleeding you every turn while an
 * unclaimed one merely is not yours yet. A lord who grabs while their own
 * holdings starve is playing badly, and the AI should not play badly BY
 * CONSTRUCTION.
 *
 * Returns `{ aim, target, from, worth, feasible }`. `aim` is an index into
 * AIMS; -1 targets mean there is nothing to do.
 */
export function designFor(plane, house) {
  const m = useOdin && odin();
  if (m && typeof m.cp_design_aim === 'function') {
    const aim = m.cp_design_aim(plane | 0, house | 0);
    return {
      aim,
      target: m.cp_design_target(plane | 0, house | 0),
      from: -1,
      worth: m.cp_design_worth(plane | 0, house | 0),
      feasible: aim !== 0,
    };
  }
  const b = boards[plane | 0];
  const none = { aim: 0, target: -1, from: -1, worth: 0, feasible: false };
  if (!b || !b.parcels.length) return none;
  const h = house | 0;
  let d = none;

  // 1. RELIEVE MY OWN CUT-OFF GROUND.
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder !== h || !cutOff(plane, i)) continue;
    for (let j = 0; j < b.parcels.length; j++) {
      if (b.parcels[j].holder === h || !b.adj[i][j]) continue;
      const w = potentialYield(plane, i) * 3 + 6;
      if (w > d.worth) d = { aim: 1, target: j, from: i, worth: w, feasible: true };
    }
  }
  if (d.feasible) return d;

  // 2. OTHERWISE TAKE SOMETHING WORTH HAVING, and weigh what it is defended by.
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder !== h) continue;
    for (let j = 0; j < b.parcels.length; j++) {
      if (b.parcels[j].holder === h || !b.adj[i][j]) continue;
      let w = potentialYield(plane, j) * 2 + b.parcels[j].ground;
      w += Math.floor(b.parcels[j].unrest / 10);
      w -= Math.floor(b.parcels[j].garrison / 40);
      if (w > d.worth) d = { aim: 2, target: j, from: i, worth: w, feasible: true };
    }
  }
  return d;
}

/**
 * WOULD THIS ATTACK BE HOPELESS?
 *
 * The Odin calls this "the third part of the runaway bug, and the one that was
 * actually a missing IDEA rather than a missing number." Lords used to attack
 * every turn regardless of prospects, because the design weighed what a target
 * was WORTH and never what it would COST: sixty turns produced a hundred and
 * eighty doomed assaults, each leaving +20 unrest, and the plane strangled
 * itself.
 *
 * The margin is a quarter again, because the defender will be in a square and
 * a square is the strongest formation on the field. Attacking at parity is how
 * you lose an army.
 */
export const ASSAULT_MARGIN_NUM = 5;
export const ASSAULT_MARGIN_DEN = 4;

export function prospects(plane, house, target) {
  const m = useOdin && odin();
  if (m && typeof m.cp_prospects === 'function') {
    return m.cp_prospects(plane | 0, house | 0, target | 0) === 1;
  }
  const q = at(plane, target);
  if (!q) return false;
  const mine = campaignBudget(plane, house);
  let theirs = q.garrison | 0;
  if (theirs <= 0) theirs = 40;
  if (!cutOff(plane, target)) theirs += campaignBudget(plane, q.holder);
  return mine * ASSAULT_MARGIN_DEN >= theirs * ASSAULT_MARGIN_NUM;
}

/**
 * HOW A RIVAL'S SEASON READS, for a player who has earned the right to know.
 *
 * `detail` is 0..3 and is the fog: 0 tells you nothing, 1 that they are
 * moving, 2 what they mean to do, 3 exactly where and whether they can. That
 * ladder is what a friendly lord volunteering, a spy, and a one-off leak are
 * each worth, and it is deliberately a parameter rather than a rule here —
 * `surveyor.js` should not know who your spies are.
 */
export function designLine(plane, house, detail, nameOfParcel) {
  const d = designFor(plane, house);
  const lvl = Math.max(0, Math.min(3, detail | 0));
  if (lvl === 0) return '';
  if (!d.feasible) {
    return lvl >= 2 ? 'they intend to sit still this season' : 'their people are quiet';
  }
  if (lvl === 1) return 'something is being got ready';
  const naming = (i) => (typeof nameOfParcel === 'function'
    ? nameOfParcel(i) : String.fromCharCode(65 + (i | 0)));
  const what = d.aim === 1
    ? `to break through to their own stranded ${naming(d.from)}`
    : `to take ${naming(d.target)}`;
  if (lvl === 2) return `they mean ${what}`;
  return `they mean ${what}`
    + (prospects(plane, house, d.target)
        ? ' — and they have the men for it'
        : ' — and they have not got the men for it, yet');
}

/** One line: the season, and what it is stopping. */
export function seasonLine(turn) {
  const s = seasonOf(turn);
  const def = SEASONS[s] || SEASONS[0];
  const barred = WINGS.filter((w, i) => !seasonAllows(s, i)).map((w) => w.name);
  return `${def.name} — ${def.note}`
       + (barred.length ? `. ${barred.join(' and ')} cannot take the field.` : '');
}


export function selfCheck() {
  const out = [];
  const was = useOdin;
  useOdin = false;                          // the twin is what is being checked
  clearAll();

  // The wire format must not drift. A rights bitfield is written into wasm.
  RIGHTS.forEach((r, i) => {
    if (r.bit !== (1 << i)) out.push(`${r.id} is bit ${r.bit}, not ${1 << i}`);
  });
  if (rightsBits(['toll', 'mint']) !== 9) out.push('toll+mint is not 0b1001');
  if (rightsOf(9).map((r) => r.id).join(',') !== 'toll,mint') out.push('bits do not decode');

  // Sanctuary survives anything; everything else does not.
  if (!rightSurvives(RIGHT_BY_ID.sanctuary, 99)) out.push('sanctuary broke under unrest');
  if (rightSurvives(RIGHT_BY_ID.toll, 60)) out.push('a toll paid at its own floor');
  if (!rightSurvives(RIGHT_BY_ID.toll, 59)) out.push('a toll failed below its floor');

  // A three-parcel line: seat — middle — far. Take the middle and the far one
  // is cut off, which is the whole argument for the corridor rule.
  const seat = add(0, 1, rightsBits(['toll']), 4, true);
  const mid = add(0, 1, rightsBits(['toll']), 3, false);
  const far = add(0, 1, rightsBits(['mint']), 2, false);
  border(0, seat, mid); border(0, mid, far);
  if (seat !== 0 || mid !== 1 || far !== 2) out.push('parcels were not filed in order');
  if (cutOff(0, far)) out.push('a parcel with a friendly corridor read as cut off');
  if (parcelYield(0, far) !== 9) out.push(`a quiet mint paid ${parcelYield(0, far)}, not 9`);

  // Now an enemy stands in the middle.
  boards[0].parcels[mid].holder = 2;
  if (!cutOff(0, far)) out.push('an enemy in the corridor did not cut the far parcel off');
  if (parcelYield(0, far) !== 0) out.push('a cut-off mint went on paying');
  if (cutOff(0, seat)) out.push('a seat was cut off from itself');
  boards[0].parcels[mid].holder = 1;

  // Unrest silences rights one at a time, dearest floor first.
  setUnrest(0, far, 55);
  if (parcelYield(0, far) !== 0) out.push('a mint paid through unrest past its floor');
  setUnrest(0, far, 49);
  if (parcelYield(0, far) !== 9) out.push('a mint stopped paying below its floor');
  setUnrest(0, far, 0);

  // House sums.
  if (houseParcels(0, 1) !== 3) out.push(`house 1 holds ${houseParcels(0, 1)} parcels, not 3`);
  if (houseGround(0, 1) !== 9) out.push('house ground does not sum');
  if (houseYield(0, 1) !== 4 + 4 + 9) out.push(`house yield is ${houseYield(0, 1)}`);
  if (houseStanding(0, 1) !== houseYield(0, 1) * 3 + 9) out.push('standing does not add up');

  // Pressure and friends, and they must not double-count.
  if (friendsOf(0, mid) !== 2) out.push('the middle parcel has two friends');
  if (pressureOn(0, mid) !== 0) out.push('an all-friendly line has pressure');

  // A turn heals a quiet board and never goes below zero.
  setUnrest(0, mid, 3);
  advance(0);
  if (unrestOf(0, mid) !== 0) out.push('unrest went below zero');
  if (turnNumber(0) !== 1) out.push('the turn did not advance');

  // THE ORDERING RULE, asked of the FUNCTION and not the comment: a parcel at
  // 100 must revolt on the turn it is at 100, even though the sweep heals
  // first. This is the bug the Odin records having had.
  clearAll();
  const s2 = add(1, 1, rightsBits(['toll']), 4, true);
  const t2 = add(1, 1, rightsBits(['toll']), 2, false);
  const e2 = add(1, 2, rightsBits(['toll']), 2, false);
  const e3 = add(1, 2, rightsBits(['toll']), 2, false);
  border(1, s2, t2); border(1, t2, e2); border(1, t2, e3);
  setUnrest(1, t2, 100);
  const rev = advance(1);
  if (rev !== 1) out.push(`a parcel at boiling point did not revolt (got ${rev})`);
  if (holderOf(1, t2) !== 2) out.push('the revolt did not go to the house pressing hardest');

  // A seat and a sanctuary never revolt, whatever the fury.
  clearAll();
  const s3 = add(2, 1, rightsBits(['sanctuary']), 4, true);
  const q3 = add(2, 1, rightsBits(['sanctuary']), 2, false);
  const x3 = add(2, 2, rightsBits(['toll']), 2, false);
  const x4 = add(2, 2, rightsBits(['toll']), 2, false);
  border(2, s3, q3); border(2, q3, x3); border(2, q3, x4);
  setUnrest(2, q3, 100); setUnrest(2, s3, 100);
  if (advance(2) !== 0) out.push('a sanctuary or a seat revolted');

  // Winning without being able to hold ground does not move the parcel.
  clearAll();
  const w = add(3, 1, rightsBits(['toll']), 3, true);
  settle(3, w, 2, false, 3);
  if (holderOf(3, w) !== 1) out.push('a battle nobody could hold moved the ground');
  if (unrestOf(3, w) !== 20) out.push('an unheld victory left no anger behind');
  settle(3, w, 2, true, 3);
  if (holderOf(3, w) !== 2) out.push('a taken parcel did not change hands');
  if (unrestOf(3, w) !== 70) out.push('a conquest was not resented');

  // Borders are symmetric and there is no way to make them otherwise.
  clearAll();
  add(4, 1, 1, 1, true); add(4, 1, 1, 1, false);
  border(4, 0, 1);
  if (!borders(4, 1, 0)) out.push('a border was set one way only');

  // The cap is a cap.
  clearAll();
  for (let i = 0; i < MAX_PARCELS; i++) add(5, 1, 1, 1, i === 0);
  if (add(5, 1, 1, 1, false) !== -1) out.push('the register took a ninth parcel');

  // Born rights are stable and a mint is rare.
  const a1 = bornRights('material', 'A', 7);
  if (a1 !== bornRights('material', 'A', 7)) out.push('born rights are not deterministic');
  let mints = 0;
  for (let i = 0; i < 400; i++) {
    if ((bornRights('p', String(i), 3) & RIGHT_BY_ID.mint.bit) !== 0) mints += 1;
  }
  if (mints === 0 || mints > 80) out.push(`${mints} mints in 400 parcels — the rate is wrong`);
  for (let i = 0; i < 60; i++) {
    if (bornRights('p', String(i), 1) === 0) out.push('a parcel was born with no rights');
  }


  // --- THE SEASON ---------------------------------------------------------
  if (SEASONS.length !== 4 || WINGS.length !== 6) out.push('the season/wing tables have drifted');
  if (seasonOf(0) !== 0 || seasonOf(5) !== 1 || seasonOf(-1) !== 3) {
    out.push('the calendar does not wrap');
  }
  // The rule that makes a calendar mean something: mud stops the siege train
  // and founders the horses, and the levy goes home at harvest.
  if (seasonAllows(0, 3)) out.push('a siege train marched through the Thaw');
  if (seasonAllows(0, 1)) out.push('horses campaigned in the mud');
  if (seasonAllows(2, 4)) out.push('the levy turned out at harvest');
  if (!seasonAllows(1, 3)) out.push('nothing may be besieged in the campaigning season');
  if (seasonVigour(1, 1) !== 12) out.push('horse are not at their best on grass');
  if (seasonVigour(3, 3) !== 6) out.push('a siege in the frost is not hard enough');
  if (seasonVigour(0, 5) !== 10) out.push('an unremarkable pairing is not ten');

  // --- WHAT A HOUSE INTENDS ----------------------------------------------
  // A house with a stranded parcel must try to RELIEVE it before it goes
  // shopping. This is the rule the Odin says the AI must not break by
  // construction, so it is asked of the function rather than trusted.
  clearAll();
  const ks = add(6, 1, rightsBits(['toll']), 4, true);      // their seat
  const kw = add(6, 2, rightsBits(['toll']), 3, false);     // a rival wedge
  const kf = add(6, 1, rightsBits(['mint']), 2, false);     // their stranded mint
  const kg = add(6, 2, rightsBits(['toll']), 9, false);     // a fat rival prize
  border(6, ks, kw); border(6, kw, kf); border(6, ks, kg);
  if (!cutOff(6, kf)) out.push('the wedge did not strand the far parcel');
  const d1 = designFor(6, 1);
  if (AIMS[d1.aim] !== 'consolidate') {
    out.push(`a house with stranded land aimed to ${AIMS[d1.aim]}, not consolidate`);
  }
  if (d1.target !== kw) out.push('it went for the prize rather than the wedge in its throat');

  // With nothing of its own cut off, it goes shopping - and picks the fat one.
  clearAll();
  const ms = add(7, 1, rightsBits(['toll']), 4, true);
  const mp = add(7, 2, rightsBits(['mint']), 6, false);
  const mq = add(7, 2, rightsBits(['toll']), 1, false);
  border(7, ms, mp); border(7, ms, mq);
  const d2 = designFor(7, 1);
  if (AIMS[d2.aim] !== 'seize') out.push(`a clear house aimed to ${AIMS[d2.aim]}`);
  if (d2.target !== mp) out.push('it bid for the cheap parcel over the mint');

  // A house with nowhere to go holds.
  clearAll();
  add(8, 1, rightsBits(['toll']), 4, true);
  if (designFor(8, 1).feasible) out.push('a house alone on a plane found something to attack');

  // And it will not ride at a garrison it cannot beat.
  clearAll();
  const gs = add(0, 1, rightsBits(['toll']), 1, true);
  const gt = add(0, 2, rightsBits(['toll']), 1, false);
  border(0, gs, gt);
  setGarrison(0, gt, 4000);
  if (prospects(0, 1, gt)) out.push('a pauper house fancied its chances against 4000 men');
  setGarrison(0, gt, 1);
  if (!prospects(0, 1, gt)) out.push('a house would not attack an empty parcel');

  // The fog ladder must actually withhold.
  clearAll();
  const fs = add(1, 1, rightsBits(['toll']), 4, true);
  const ft = add(1, 2, rightsBits(['mint']), 3, false);
  border(1, fs, ft);
  if (designLine(1, 1, 0) !== '') out.push('level 0 told the player something');
  if (!/ready/.test(designLine(1, 1, 1))) out.push('level 1 should say only that something is moving');
  if (!/take/.test(designLine(1, 1, 2))) out.push('level 2 should name the intention');
  if (!/men for it/.test(designLine(1, 1, 3))) out.push('level 3 should weigh whether they can');
  if (designLine(1, 1, 2) === designLine(1, 1, 3)) out.push('levels 2 and 3 say the same thing');
  clearAll();
  useOdin = was;
  return out;
}

export default {
  reset, add, border, advance, parcelYield, houseYield, cutOff, selfCheck,
};
