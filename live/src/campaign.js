// ============================================================================
// THE CAMPAIGN SEASON, ASKED — the Odin cadastre and campaign, finally called.
//
// v7.98 (2026-09-19). `odin/cadastre.odin` (41 exports) and
// `odin/campaign.odin` (25 exports) have shipped inside `odin_module.wasm`
// since v2.20 and only their self-check roll-ups were ever bridged. The
// ROADMAP called it "the most important unfinished sentence in the project":
// *neither of them ever STARTS anything … the board only moves when the
// player does.* v3.30 gave the JS board dice (`rng() < 0.55`); the Odin
// season was written so that nothing is rolled in secret:
//
//     A LORD CAMPAIGNS FOR A REASON, AND THE REASON IS VISIBLE.
//
// This is the JOIN, and it is a polyitch NEED, not a brag: the JS board
// already needed a calendar (thaw / grass / harvest / frost), a design a
// player can read (relieve my cut-off land before I take yours; the richest
// border; do not ride at a square of veterans), and a defence that comes
// out of the same purse as the attack. All of that is in the Odin, tested by
// eleven proofs, and none of it was reachable.
//
// THE SHAPE, once a season, for each of the nine home planes:
//   1. UPLOAD  the plane's six lattice regions as parcels (holder, rights,
//              ground, seat, garrison) and their borders — a fresh register
//              every season, because the JS board is the truth between them.
//   2. ALIGN   the Odin calendar to the game's season (cd_turn × season).
//   3. DESIGN  every house's stated aim before anybody moves (the reason).
//   4. SEASON  every non-player house acts (cp_season) — the player's house
//              is on the board to be attacked and to defend, never to be
//              played by the machine.
//   5. SETTLE  read the register back; every parcel whose holder changed is
//              moved on the JS board (holdings, claimed), and narrated with
//              the aim that moved it.
//
// Fail-soft: with no Odin module every call answers null and the season is
// simply not run — the JS agendas still turn the board as they did. The
// bridge entries live in polyglot.js beside the other Odin families.
// ============================================================================

export const HOME_PLANES = 9;         // MAX_PLANES in the Odin
export const MAX_PARCELS = 8;         // MAX_PARCELS in the Odin
export const MAX_HOUSES = 8;          // MAX_HOUSES in the Odin
export const NO_HOUSE = -1;
/** Percent applied to the Odin's purse for every house alike. */
export const BUDGET_SCALE = 140;

/** Rights bits, matching cadastre.odin's Right enum exactly. */
export const RIGHT = { toll: 1, levy: 2, warren: 4, mint: 8, sanctuary: 16, wardship: 32 };

export const SEASON_NAMES = ['thaw', 'grass', 'harvest', 'frost'];
export const AIM_NAMES = ['hold', 'consolidate', 'seize', 'punish'];
export const AIM_REASON = {
  consolidate: 'to relieve its own cut-off ground',
  seize: 'for the richest border it can reach',
  punish: 'to humble a weak neighbour',
  hold: 'and holds',
};

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/** What a region is worth to the Surveyor: rights by what is on it. */
export function rightsOf(region, isSeat) {
  let bits = RIGHT.levy | RIGHT.warren;
  if (region && region.town) bits |= RIGHT.toll;
  if (region && region.seaboard) bits |= RIGHT.toll;
  if (isSeat) bits |= RIGHT.wardship;
  const h = hash(String((region && region.id) || ''));
  if ((h % 11) === 0) bits |= RIGHT.mint;          // a mint is rare, and worth a war
  if ((h % 13) === 0) bits |= RIGHT.sanctuary;
  return bits;
}

/** The ground's own strength, 0..3 — read off the biome name, stable per region. */
export function groundOf(region) {
  const b = String((region && region.biome) || '');
  if (/crag|mountain|wall|keep|col/.test(b)) return 3;
  if (/mire|marsh|salt|bog/.test(b)) return 2;
  if (/wood|snarl|forest|thicket/.test(b)) return 1;
  return 0;
}

/**
 * Build the season's plan for one plane: the parcels (regions), the local
 * house table (Odin house ids 0..7 ↔ lord ids), the borders. Pure.
 *
 *   regions   the plane's lattice regions (arrays of { id, links, town, biome })
 *   holderOf  region → lord id or null
 *   lords     the board's lords (id, power, isPlayer, seatRegion?)
 */
export function planPlane(regions, holderOf, lords, ascentPower, holdingGarrison) {
  // held ground first, so a plane of nine regions never drops a holding to
  // fit the Odin's eight; the free ground is what gets left out
  const held = regions.filter((r) => holderOf(r) != null);
  const free = regions.filter((r) => holderOf(r) == null);
  const parcels = held.concat(free).slice(0, MAX_PARCELS);
  const houses = [];               // local index → lord id
  const local = new Map();         // lord id → local index
  const lordById = new Map((lords || []).map((l) => [l.id, l]));
  const seated = new Set();
  const label = (r) => r.name || (r.biome ? `${String(r.biome).replace(/_/g, ' ')} (${r.rx | 0},${r.ry | 0})` : r.id);
  const rows = parcels.map((r) => {
    const lordId = holderOf(r);
    let h = NO_HOUSE;
    if (lordId != null) {
      if (!local.has(lordId) && houses.length < MAX_HOUSES) { local.set(lordId, houses.length); houses.push(lordId); }
      h = local.has(lordId) ? local.get(lordId) : NO_HOUSE;
    }
    const lord = lordId != null ? lordById.get(lordId) : null;
    // a house's SEAT on this plane is the first ground it holds here: a
    // seatless house is cut off everywhere (the Odin's own proof), and would
    // spend every season "relieving" itself
    const isSeat = !!(lord && !seated.has(lordId));
    if (lord) seated.add(lordId);
    // v8.30 — the player's ground defends with the garrison actually standing
    // on it (holding.js's shuffle and the Levy), plus the house's weight; a
    // rival's with its power at its supply (sinews.js `wingScale`).
    const own = lord && lord.isPlayer && holdingGarrison ? (holdingGarrison(r) | 0) : 0;
    const garrison = lord
      ? (lord.isPlayer ? Math.min(220, own + 20 + (ascentPower | 0))
        : Math.min(220, Math.round((20 + (lord.power | 0)) * (typeof lord.wingScale === 'number' ? lord.wingScale : 1))))
      : 0;
    return { id: r.id, name: label(r), house: h, lordId, rights: rightsOf(r, isSeat), ground: groundOf(r), seat: isSeat, garrison };
  });
  const index = new Map(rows.map((row, i) => [row.id, i]));
  const borders = [];
  for (const r of parcels) {
    for (const o of (r.links || [])) {
      const a = index.get(r.id), b = index.get(o);
      if (a == null || b == null || a >= b) continue;
      borders.push([a, b]);
    }
  }
  const powers = houses.map((id) => { const l = lordById.get(id); return l ? (l.power | 0) : 0; });
  return { rows, houses, borders, powers };
}

/**
 * Run one plane's season against the Odin through `PG`. Returns the
 * changes: [{ parcel, from, to, aim }] plus the designs narrated.
 *
 *   PG        the bridge: cdReset, cdAdd, cdBorder, cdSetGarrison, cdTurn,
 *             cdHolder, cpDesignAim, cpDesignTarget, cpBudget, cpSeason
 *   planeIdx  0..8
 *   plan      from planPlane
 *   season    the game's season index (aligns the Odin calendar)
 *   playerLocal  the player's local house index, or -1
 */
export function runPlane(PG, planeIdx, plan, season, playerLocal, playerBudget) {
  const out = { designs: [], changes: [], acted: 0, ran: false };
  if (!PG || typeof PG.cdReset !== 'function') return out;
  const n = plan.rows.length;
  // something to fight over: a house, and ground it does not hold (another
  // house's, or free ground it can settle by force of arms)
  if (n < 2 || plan.houses.length < 1) return out;
  if (!plan.rows.some((r) => r.house !== plan.rows.find((q) => q.house >= 0).house)) return out;
  if (PG.cdReset(planeIdx) === null) return out;       // no module
  for (const row of plan.rows) {
    const p = PG.cdAdd(planeIdx, row.house, row.rights, row.ground, row.seat ? 1 : 0);
    if (p === null || p < 0) return out;
    if (row.garrison) PG.cdSetGarrison(planeIdx, p, row.garrison);
  }
  for (const [a, b] of plan.borders) PG.cdBorder(planeIdx, a, b);
  // align the calendar: the Odin's turn counter is its season
  for (let i = 0; i < ((season | 0) % 4 + 4) % 4; i++) PG.cdTurn(planeIdx);
  out.ran = true;
  // the designs, before anybody moves — the reason, visible
  for (let h = 0; h < plan.houses.length; h++) {
    const aim = PG.cpDesignAim(planeIdx, h);
    const target = PG.cpDesignTarget(planeIdx, h);
    out.designs.push({ house: h, lordId: plan.houses[h], aim: AIM_NAMES[aim | 0] || 'hold', target: target | 0, budget: PG.cpBudget(planeIdx, h) | 0 });
  }
  // every non-player house acts. The purse is the Odin's own (70 + 11 a
  // yield) at BUDGET_SCALE, plus the house's board power — every house gets
  // the same scale, which is the Odin's own rule for making a plane more or
  // less warlike without a private advantage. Measured on the shipped
  // module: at 125 a lone house cannot take free ground in any season; at
  // 250 it can. The player's parcels defend with 40 + 2 × ascent power.
  for (let h = 0; h < plan.houses.length; h++) {
    if (h === playerLocal) {
      // v8.30 — THE PLAYER'S CAMPAIGN ORDER. The house is never played for
      // you; but when you have put coin behind a season (game.js
      // `orderCampaign`) your house campaigns with THAT as its purse, by the
      // Odin's own designs, on every plane you hold ground on.
      if ((playerBudget | 0) > 0) {
        const r = PG.cpSeason(planeIdx, h, playerBudget | 0);
        if (r !== null && r >= 0) { out.acted++; out.playerActed = true; }
      }
      continue;
    }
    const power = (plan.powers && plan.powers[h]) | 0;
    const budget = Math.round(((PG.cpBudget(planeIdx, h) | 0) * BUDGET_SCALE) / 100) + power;
    const r = PG.cpSeason(planeIdx, h, budget);
    if (r !== null && r >= 0) out.acted++;
  }
  // settle: what changed hands
  for (let p = 0; p < n; p++) {
    const now = PG.cdHolder(planeIdx, p);
    if (now === null) continue;
    const was = plan.rows[p].house;
    if ((now | 0) !== was) {
      const design = out.designs.find((d) => d.house === (now | 0) && d.target === p);
      // v8.07 — the register's own facts about the ground that changed hands:
      // conquered land starts at 70 unrest and pays nothing (the levy fails
      // at 40), and an overextended parcel may be CUT OFF from its seat,
      // which zeroes it. `cd_unrest` / `cd_cut_off` were bridged in v7.98
      // and never asked; they are what makes a conquest self-limiting.
      const unrest = typeof PG.cdUnrest === 'function' ? PG.cdUnrest(planeIdx, p) : null;
      const cutOff = typeof PG.cdCutOff === 'function' ? PG.cdCutOff(planeIdx, p) : null;
      out.changes.push({ parcel: p, id: plan.rows[p].id, name: plan.rows[p].name,
        from: was, to: now | 0, fromLord: was >= 0 ? plan.houses[was] : null, toLord: (now | 0) >= 0 ? plan.houses[now | 0] : null,
        aim: design ? design.aim : 'seize',
        unrest: unrest === null ? null : unrest | 0, cutOff: cutOff === null ? null : cutOff === 1 });
    }
  }
  // v8.07 — and the player's ground the Odin says is cut off from the seat
  out.cutOffMine = [];
  if (playerLocal >= 0 && typeof PG.cdCutOff === 'function') {
    for (let p = 0; p < n; p++) {
      if ((PG.cdHolder(planeIdx, p) | 0) !== playerLocal) continue;
      if (PG.cdCutOff(planeIdx, p) === 1) out.cutOffMine.push({ parcel: p, id: plan.rows[p].id, name: plan.rows[p].name });
    }
  }
  return out;
}

/** v8.07 — what the register's facts add to a change's sentence. */
export function changeFacts(ch) {
  const bits = [];
  if (ch.cutOff) bits.push('cut off from any seat, so it yields nothing until a corridor opens');
  else if ((ch.unrest | 0) >= 40) bits.push(`${ch.unrest} unrest on the ground: the levy fails and it pays nothing for now`);
  return bits.length ? ` (${bits.join('; ')})` : '';
}

/** The season's headline for the log. */
export function seasonLine(season, planesRan, acted, changes) {
  const s = SEASON_NAMES[((season | 0) % 4 + 4) % 4];
  if (!planesRan) return null;
  if (!acted) return `THE ${s.toUpperCase()} SEASON: the halls muster and nobody rides. ${s === 'thaw' ? 'The roads are mud.' : s === 'harvest' ? 'The levies are in the fields.' : 'Nothing worth the cost.'}`;
  return `THE ${s.toUpperCase()} SEASON: ${acted} campaign${acted === 1 ? '' : 's'} on ${planesRan} plane${planesRan === 1 ? '' : 's'}, ${changes} parcel${changes === 1 ? '' : 's'} changed hands.`;
}

// ============================================================================
// SELF-CHECK — against a fake bridge, so the join's own logic is proved
// without the wasm; the Odin's proofs are cp_check_all / cd_check_all.
// ============================================================================
export function selfCheck() {
  const problems = [];
  const regions = [
    { id: 'p:0,0', links: ['p:1,0', 'p:0,1'], biome: 'downs' },
    { id: 'p:1,0', links: ['p:0,0', 'p:1,1'], biome: 'crag', town: true },
    { id: 'p:0,1', links: ['p:0,0', 'p:1,1'], biome: 'mire' },
    { id: 'p:1,1', links: ['p:1,0', 'p:0,1'], biome: 'wood' },
  ];
  const lords = [{ id: 'A', power: 30, holdings: new Set(['p:0,0', 'p:0,1']) }, { id: 'you', isPlayer: true, power: 10, holdings: new Set(['p']) }];
  const holderOf = (r) => (r.id === 'p:0,0' || r.id === 'p:0,1') ? 'A' : (r.id === 'p:1,1' ? 'you' : null);
  const plan = planPlane(regions, holderOf, lords, 20);
  if (plan.rows.length !== 4 || plan.houses.length !== 2 || plan.borders.length !== 4) problems.push('planPlane shape');
  const rowOf = (id) => plan.rows.find((r) => r.id === id);
  if (!(rowOf('p:1,0').rights & RIGHT.toll)) problems.push('a town should carry the toll');
  if (rowOf('p:1,0').ground !== 3 || rowOf('p:0,1').ground !== 2) problems.push('ground by biome');
  if (plan.rows[0].house < 0) problems.push('held ground should be uploaded first');
  // a fake bridge: house 0 takes the player's parcel
  const yours = plan.rows.findIndex((r) => r.lordId === 'you');
  const reg = { holders: [], turns: 0 };
  const PG = {
    cdReset: () => { reg.holders = []; return 0; },
    cdAdd: (pl, h) => { reg.holders.push(h); return reg.holders.length - 1; },
    cdBorder: () => 0, cdSetGarrison: () => 0, cdTurn: () => { reg.turns++; return 0; },
    cdHolder: (pl, p) => reg.holders[p],
    cpDesignAim: (pl, h) => (h === 0 ? 2 : 0), cpDesignTarget: (pl, h) => (h === 0 ? yours : -1), cpBudget: () => 100,
    cpSeason: (pl, h) => { if (h === 0) { reg.holders[yours] = 0; return 1; } return -1; },
  };
  const out = runPlane(PG, 0, plan, 5, 1);
  if (!out.ran || out.acted !== 1) problems.push('the season did not run');
  if (reg.turns !== 1) problems.push('the calendar was not aligned (season 5 → 1 turn)');
  if (out.changes.length !== 1 || out.changes[0].toLord !== 'A' || out.changes[0].fromLord !== 'you' || out.changes[0].aim !== 'seize') problems.push('the change was not read back with its reason');
  if (!('unrest' in (out.changes[0] || {})) || !Array.isArray(out.cutOffMine)) problems.push('the register facts (unrest, cut off) are not carried');
  if (changeFacts({ cutOff: true }).indexOf('cut off') < 0 || changeFacts({ unrest: 70 }).indexOf('70 unrest') < 0 || changeFacts({ unrest: 10 }) !== '') problems.push('changeFacts');
  if (!/GRASS/.test(seasonLine(5, 1, 1, 1))) problems.push('seasonLine');
  // no module: nothing runs, nothing breaks
  const none = runPlane({ cdReset: () => null }, 0, plan, 0, -1);
  if (none.ran) problems.push('ran without a module');
  return problems;
}
