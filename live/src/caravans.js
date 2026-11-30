// ============================================================================
// CARAVANS — goods and wonder-stone on the road, and the hands that take
// them. v9.68.
//
// Douglas, 2026-10-13: caravans "physical, ferrying wonder materials early-
// Civ style; rich inventory/gold when captured; capture provokes powerful
// armed response from the victim; the player's own caravans are attacked
// equally disastrously through ONE shared attack function". And: show them
// as a CAMEL, so a player who knows the old caravan icon reads it at once
// (our own pixel camel, packs dyed in the owning house's livery).
//
// ONE raid rule (`raidCaravan`) decides every attack on every caravan —
// you on a rival's, a rival on yours. ONE clash rule (`clash`) decides a
// reprisal column meeting the rider. Pure: no game state, no DOM; game.js
// owns the list, the map and the log.
// ============================================================================

/**
 * THE CAMEL — 12×10, facing left: head and neck, a pack over the hump,
 * four legs. 'h' head/neck, 'b' body, 'p' pack (house livery), '.' empty.
 */
export const CAMEL = [
  '..hh........',
  '.hhh........',
  '..hh...pp...',
  '..hh..pppp..',
  '..hbbbbbbbb.',
  '...bbbbbbbbb',
  '....bbbbbbb.',
  '....b.b..b.b',
  '....b.b..b.b',
  '...bb.bb.b.b',
];

/** What a caravan carries: trade is coin and its town's good; a wonder's is richer. */
export function caravanLoad(purpose, power, store) {
  const p = Math.max(1, power | 0);
  const wonder = purpose === 'wonder';
  const coin = (wonder ? 18 : 10) + Math.min(30, Math.floor(p / (wonder ? 4 : 6)));
  const goods = { [store || 'iron']: wonder ? 4 : 2 };
  return { coin, goods };
}

/** Its guard: a base by load, the house's reach, its escorts, and a rider riding alongside. */
export function guardsOf(caravan, escortSkill, riderNear) {
  const c = caravan || {};
  const base = 2 + Math.floor(((c.load && c.load.coin) | 0) / 12) + Math.min(6, Math.floor((c.power | 0) / 20));
  return base + Math.max(0, escortSkill | 0) + Math.max(0, riderNear | 0);
}

/** The rider's own strength in a fight on the road: party, muster, rank. */
export function riderStrength(partyAlive, musterN, rung) {
  return 3 + 3 * Math.max(0, partyAlive | 0) + Math.min(10, Math.max(0, musterN | 0)) + 2 * Math.max(0, rung | 0);
}

/** A house's reprisal column, which is not small: a powerful armed response. */
export function reprisalStrength(power) {
  return 8 + Math.floor(Math.max(0, power | 0) / 6);
}

const clampOdds = (p, lo, hi) => Math.max(lo, Math.min(hi, Math.round(p)));

/**
 * THE ONE RAID RULE. `raid` and `guards` are strengths. Returns
 * { taken, odds, loot, line }. A taken caravan gives up all it carries; a
 * repelled raid gives nothing. Deterministic in its rng. Never certain
 * either way (8–92%).
 */
export function raidCaravan(caravan, raid, guards, rng) {
  const r = typeof rng === 'function' ? rng : () => 0.5;
  const odds = clampOdds(50 + ((raid | 0) - (guards | 0)) * 8, 8, 92);
  const taken = r() * 100 < odds;
  const load = (caravan && caravan.load) || { coin: 0, goods: {} };
  return {
    taken, odds,
    loot: taken ? { coin: load.coin | 0, goods: Object.assign({}, load.goods || {}) } : { coin: 0, goods: {} },
    line: taken ? 'the caravan is taken' : 'the guards hold',
  };
}

/**
 * THE ONE CLASH RULE: the rider against a reprisal column (scheme §2F, v11.12).
 * Odds come from the ratio of forces, not difference: 6 against 12 and 6,000
 * against 12,000 are the same fight. Clamped 10–90%. { won, odds }.
 */
/** The unclamped road ratio. Both sides empty is an even fight. V1163_RAW_ODDS */
export function rawOdds(riderStr, columnStr) {
  const a = Math.max(0, Number(riderStr) || 0);
  const b = Math.max(0, Number(columnStr) || 0);
  if (!(a > 0 || b > 0)) return 50;
  return Math.round((a / (a + b)) * 100);
}
/** Outside the road clamp of 10 to 90, one side is past 9 to 1. */
export function lopsided(riderStr, columnStr) {
  const odds = rawOdds(riderStr, columnStr);
  return odds <= 10 || odds >= 90;
}
export function clash(riderStr, columnStr, rng) {
  const r = typeof rng === 'function' ? rng : () => 0.5;
  const odds = rawOdds(riderStr, columnStr);
  const clamped = clampOdds(odds, 10, 90);
  return { won: r() * 100 < clamped, odds: clamped };
}

/**
 * One step toward (tx, ty) over ground `ok(x, y)` allows: straight if it
 * can, else the other axis, else a diagonal; null if boxed in.
 */
export function stepToward(x, y, tx, ty, ok) {
  const dx = Math.sign(tx - x), dy = Math.sign(ty - y);
  const tries = Math.abs(tx - x) >= Math.abs(ty - y)
    ? [[dx, 0], [0, dy], [dx, dy], [0, -dy || 1], [0, dy || -1]]
    : [[0, dy], [dx, 0], [dx, dy], [-dx || 1, 0], [dx || -1, 0]];
  for (const [sx, sy] of tries) {
    if (!sx && !sy) continue;
    const nx = x + sx, ny = y + sy;
    if (typeof ok !== 'function' || ok(nx, ny)) return { x: nx, y: ny };
  }
  return null;
}

/**
 * THE ROAD, ROUTED. Breadth-first over the March grid (`ok(x, y)` is its
 * passability; the destination tile always counts, a town being where the
 * road ends). Returns the steps after the start, or null if no road joins
 * them. v9.68 — the greedy `stepToward` alone oscillated on real Marches
 * (caravans_harness: five of sixteen trains still on the road after 800
 * steps, `stuck` never counting because they always "moved").
 */
export function routeOn(w, h, ok, fx, fy, tx, ty) {
  // v9.68 — integers only: a NaN goal once looped the path rebuild forever (OOM)
  if (![w, h, fx, fy, tx, ty].every(Number.isInteger)) return null;
  if (fx === tx && fy === ty) return [];
  const W = w | 0, H = h | 0;
  if (W <= 0 || H <= 0) return null;
  const prev = new Int32Array(W * H).fill(-1);
  const start = fy * W + fx, goal = ty * W + tx;
  if (start < 0 || start >= W * H || goal < 0 || goal >= W * H) return null;
  prev[start] = start;
  const q = [start];
  for (let head = 0; head < q.length; head++) {
    const cur = q[head];
    if (cur === goal) break;
    const cx = cur % W, cy = (cur - cx) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const ni = ny * W + nx;
      if (prev[ni] !== -1) continue;
      if (ni !== goal && typeof ok === 'function' && !ok(nx, ny)) continue;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  if (prev[goal] === -1) return null;
  const path = [];
  for (let at = goal; at !== start; at = prev[at]) path.push([at % W, (at - (at % W)) / W]);
  return path.reverse();
}

/**
 * v9.72 — DAYS ON THE ROAD ABROAD. A train on a March the rider is not on
 * still travels: its distance becomes days (a March day covers ~16 tiles of
 * road, as a rider's travel allowance does), never less than one.
 */
export function etaDays(c) {
  if (!c) return 1;
  if (c.eta != null) return Math.max(0, c.eta | 0);
  const d = Math.abs((c.x | 0) - (c.tx | 0)) + Math.abs((c.y | 0) - (c.ty | 0));
  return Math.max(1, Math.ceil(d / 16));
}

/** A hostile house's chance, per step, of trying for your caravan on the road. */
export function raidChancePerStep(hostiles) {
  return Math.min(0.06, 0.015 * Math.max(0, Math.min(4, hostiles | 0)));
}

/** v10.85 — the favour a house must bear you to count a friend (coronation.js forYou, the electors). */
export const FRIEND_FAVOUR = 6;

/** The green a friend already wears. One ink for your trains and a current ally. */
export const FRIEND_GREEN = '#8fd694';
/** The pack, a step darker, so a green camel still reads as loaded. */
export const FRIEND_PACK = '#3d8f62';

/**
 * v10.84 — a friendly camel is green while the bond holds.
 *
 * ONE standing for the colour, the refusal, and the question. `facts` are
 * the house as it stands this moment (favour, a filed kinship, a feud, whose
 * ground the tile is, whether the train set out from you or is bound for
 * your town). Nothing is written back onto the train, so a bond that sours
 * repaints the same camel.
 *
 *   ours     your train, or one that set out from a town of yours
 *            (any plane). Spared, and green.
 *   allied   favour above zero, or a filed kinship that is not a feud,
 *            and favour has not gone cold. Spared, and green.
 *   internal on your ground, the house is not hostile, and the train is
 *            bound for your town. Spared. Not green unless it is also a friend.
 *   fair     anything else. The sword waits for a yes.
 */
export function camelStanding(c, facts) {
  const f = facts || {};
  const blank = { ours: false, allied: false, green: false, spared: false, fair: false, why: 'column', ink: null };
  if (!c || c.kind === 'reprisal') return blank;
  const ours = c.owner === 'you' || !!f.fromUs;
  const feud = !!f.atFeud;
  const favour = f.favour | 0;
  const cold = favour < 0;
  // v10.85 — a friend is a friend on the Seat's scale: favour 6, the mark
  // coronation.js and the electors already read. Less is a debt, not a bond.
  const allied = !ours && !feud && !cold && (favour >= FRIEND_FAVOUR || !!f.kinBond);
  const green = ours || allied;
  const peaceful = !!f.onOurGround && !feud && !cold;
  const internal = !ours && !allied && peaceful && !!f.toUs;
  let why = 'fair';
  let spared = false;
  if (ours) { spared = true; why = 'ours'; }
  else if (allied) { spared = true; why = 'allied'; }
  else if (internal) { spared = true; why = 'internal'; }
  return { ours, allied, green, spared, fair: !spared, why, ink: green ? FRIEND_GREEN : null };
}

/** The sentence the road says. The same standing the colour used. */
export function camelAsk(c, stand) {
  const dest = (c && c.to && c.to.name) || 'the road';
  const name = (c && c.ownerName) || 'A house';
  if (!stand || stand.why === 'ours') return `Your own train, bound for ${dest}. The wagoners know the colour.`;
  if (stand.why === 'allied') return `${name}'s train, bound for ${dest}. The bond holds, so the sword stays down.`;
  if (stand.why === 'internal') return `On your peaceful ground, bound for ${dest}. You do not draw on a train making for your own town.`;
  const what = c && c.kind === 'settlers' ? 'settlers' : (c && c.purpose === 'wonder' ? 'wonder-stone' : 'trade');
  const coin = (c && c.load && c.load.coin) | 0;
  const guards = guardsOf(c, 0, 0);
  return `${name}'s train carries ${what} for ${dest}: ${coin} coin, ${guards} guards. Fall on it?  y yes, n ride on`;
}

// ---------------------------------------------------------------------------
// SAVE
// ---------------------------------------------------------------------------
export function serializeCaravans(list) {
  return (list || []).filter((c) => c && c.id && !c.gone).map((c) => ({
    id: String(c.id), kind: (c.kind === 'reprisal' || c.kind === 'settlers' || c.kind === 'bandit' || c.kind === 'rival_army' || c.kind === 'planar_warp' || c.kind === 'friendly_army') ? c.kind : 'caravan',   // v10.10 / v11.16
    owner: String(c.owner || ''), ownerName: String(c.ownerName || ''), color: c.color || null,
    march: c.march == null ? null : String(c.march), x: c.x | 0, y: c.y | 0, tx: c.tx | 0, ty: c.ty | 0,
    from: c.from || null, to: c.to || null, purpose: c.purpose || 'trade', wonderId: c.wonderId || null,
    load: { coin: ((c.load && c.load.coin) | 0), goods: Object.assign({}, (c.load && c.load.goods) || {}) },
    power: c.power | 0, strength: c.strength | 0, warned: !!c.warned, days: c.days | 0, stuck: c.stuck | 0,
    raided: !!c.raided,   // one raid a trip survives a save
    eta: c.eta == null ? null : Math.max(0, c.eta | 0),   // v9.72 — days left on the road abroad
    wonderName: c.wonderName || null,
    target: c.target ? { id: String(c.target.id), plane: c.target.plane == null ? null : String(c.target.plane), why: c.target.why || null } : null,   // v10.10 — where the settlers go
    arms: c.arms || null, planeName: c.planeName || null,   // v11.16 — MARCH ARMIES & FULL ARMS
  }));
}
export function restoreCaravans(rows) { return Array.isArray(rows) ? serializeCaravans(rows) : []; }

/**
 * v11.1 — WHAT A HOVER MAY ADD.
 * A green train tells you the road's grades and, when the stone is for a
 * wonder, which wonder and how near it stands. A red train says that only
 * as far as friendly eyes in THAT house can see: one watcher has seen the
 * wagons and heard the work's name; a second season in the hall has seen
 * the steward's tally. Eyes in some other house know nothing about this one.
 */
export function caravanTipScope(green, eyes) {
  const e = Math.max(0, eyes | 0);
  if (green) return { route: true, name: true, tally: true };
  return { route: e >= 1, name: e >= 1, tally: e >= 2 };
}

/** How near a wonder stands. Empty when there is no work to read. */
export function wonderTallyLine(w) {
  if (!w || !w.name) return '';
  const req = Math.max(1, w.required | 0);
  const p = Math.min(req, Math.max(0, w.progress | 0));
  if (w.done || p >= req) return `${w.name} stands finished.`;
  return `${w.name} is ${p} of ${req} seasons raised.`;
}

/** One watcher, not yet deep enough for the tally. */
export function watcherNameLine(name) {
  return `Your watcher names ${name || 'the work'}. The tally is still the steward's book.`;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function selfCheck() {
  const problems = [];
  if (rawOdds(0, 0) !== 50 || rawOdds(1, 1) !== 50) problems.push('an even fight is not even');
  if (rawOdds(1, 9) !== 10 || rawOdds(9, 1) !== 90 || rawOdds(1, 100) !== 1) problems.push('the raw odds are not the road ratio');
  if (!lopsided(1, 9) || !lopsided(9, 1) || lopsided(1, 1) || lopsided(1, 8) || lopsided(0, 0)) problems.push('lopsided is not the road 10 to 90 band');
  if (clash(1, 100, () => 0).odds !== 10) problems.push('the road clamp no longer hides a rout');
  // the camel reads as a camel: a raised head, a pack above the body, four legs
  if (CAMEL.length !== 10 || CAMEL.some((row) => row.length !== 12)) problems.push('the camel is not 12x10');
  if (!/h/.test(CAMEL[0]) || /b/.test(CAMEL[0])) problems.push('the camel has no raised head');
  if (!/p/.test(CAMEL[2]) || !/p/.test(CAMEL[3])) problems.push('the camel carries no pack');
  if ((CAMEL[8].match(/b/g) || []).length !== 4) problems.push('the camel does not stand on four legs');
  // loads: a wonder caravan is richer; power raises it
  if (!(caravanLoad('wonder', 40, 'iron').coin > caravanLoad('trade', 40, 'iron').coin)) problems.push('a wonder caravan is not richer');
  if (!(caravanLoad('trade', 200).coin > caravanLoad('trade', 10).coin)) problems.push('a great house sends no richer trains');
  // the one raid rule: strength matters both ways, never certain
  const c = { load: caravanLoad('trade', 30), power: 30 };
  const takes = (raid, guards) => { let n = 0; const r = lcg(7); for (let i = 0; i < 2000; i++) if (raidCaravan(c, raid, guards, r).taken) n++; return n; };
  if (!(takes(12, 4) > takes(4, 12))) problems.push('raid strength does not matter');
  if (takes(99, 0) === 2000 || takes(0, 99) === 0) problems.push('a raid became certain');
  const got = raidCaravan(c, 99, 0, () => 0);
  if (!got.taken || got.loot.coin !== c.load.coin) problems.push('a taken caravan did not give up its load');
  if (raidCaravan(c, 0, 99, () => 0.99).loot.coin !== 0) problems.push('a repelled raid still took loot');
  // escorts and a rider alongside both guard
  if (!(guardsOf(c, 5, 0) > guardsOf(c, 0, 0)) || !(guardsOf(c, 0, 9) > guardsOf(c, 0, 0))) problems.push('escorts or the rider do not guard');
  // the reprisal is powerful, and the clash is never certain
  if (!(reprisalStrength(120) > reprisalStrength(10)) || reprisalStrength(0) < 8) problems.push('the reprisal is not a powerful response');
  if (clash(99, 0, () => 0.95).won || !clash(0, 99, () => 0.05).won) problems.push('a clash became certain');
  if (clash(6, 12).odds !== clash(6000, 12000).odds || clash(10, 10).odds !== 50) problems.push('clash odds do not follow force ratio');
  // the road: steps toward, around a wall, boxed in is null
  const s = stepToward(0, 0, 5, 0, () => true);
  if (!s || s.x !== 1 || s.y !== 0) problems.push('a caravan does not step toward its town');
  const around = stepToward(0, 0, 5, 0, (x, y) => !(x === 1 && y === 0));
  if (!around || (around.x === 1 && around.y === 0)) problems.push('a caravan walked through a wall');
  if (stepToward(0, 0, 5, 0, () => false) !== null) problems.push('a boxed-in caravan moved');
  if (!(raidChancePerStep(3) > raidChancePerStep(1)) || raidChancePerStep(0) !== 0) problems.push('hostility does not raise raids');
  if (etaDays({ x: 0, y: 0, tx: 40, ty: 0 }) !== 3 || etaDays({ x: 0, y: 0, tx: 0, ty: 0 }) !== 1 || etaDays({ eta: 2 }) !== 2) problems.push('days abroad are miscounted');
  // the routed road: around a long wall, shortest, and into a town tile that is not itself open ground
  {
    const wall = (x, y) => !(x === 5 && y < 8);          // a wall down x=5 with a gap at the bottom
    const p = routeOn(10, 10, wall, 0, 0, 9, 0);
    if (!p || p[p.length - 1][0] !== 9 || p.some(([x, y]) => x === 5 && y < 8)) problems.push('the route did not go round the wall');
    else if (p.length !== 9 + 2 * 8) problems.push(`the route is not shortest (${p.length})`);
    const town = routeOn(5, 1, (x) => x !== 4, 0, 0, 4, 0);
    if (!town || town.length !== 4) problems.push('a route could not end on a town tile');
    if (routeOn(5, 5, () => false, 0, 0, 4, 4) !== null) problems.push('a route crossed solid ground');
    if (routeOn(5, 5, () => true, 0, 0, undefined, undefined) !== null) problems.push('a route to nowhere was attempted');
  }
  // save
  const rows = serializeCaravans([{ id: 'a', kind: 'caravan', owner: 'x', x: 3, y: 4, load: { coin: 12, goods: { iron: 2 } } }, { id: 'b', gone: true }]);
  if (rows.length !== 1 || rows[0].load.goods.iron !== 2) problems.push('the caravan save drops or keeps the wrong ones');
  if (restoreCaravans(undefined).length) problems.push('an older save did not restore no caravans');
  // v10.84 — a friendly camel is green while the bond holds
  {
    const train = { id: 't', kind: 'caravan', owner: 'houseA', ownerName: 'Hesk', to: { name: 'Corran' }, load: { coin: 12, goods: {} }, power: 10 };
    const warm = camelStanding(train, { favour: FRIEND_FAVOUR });
    const owed = camelStanding(train, { favour: 2 });
    if (owed.green || owed.spared || !owed.fair) problems.push('a house that merely owes you a little was treated as an ally');
    const cold = camelStanding(train, { favour: -1, kinBond: true });
    if (!warm.green || !warm.allied || !warm.spared || warm.why !== 'allied' || warm.ink !== FRIEND_GREEN) problems.push('a friendly camel is not green');
    if (cold.green || cold.allied || !cold.fair || train.color) problems.push('a broken bond still paints the camel green');
    const mine = camelStanding({ kind: 'caravan', owner: 'you', to: { name: 'the works' } }, { favour: -9, atFeud: true });
    if (!mine.ours || !mine.green || !mine.spared || mine.why !== 'ours') problems.push('your own camel is not spared');
    const origin = camelStanding({ kind: 'caravan', owner: 'houseB' }, { fromUs: true, favour: -4, atFeud: true });
    if (!origin.ours || !origin.green || origin.why !== 'ours' || origin.fair) problems.push('a train that set out from you is not spared');
    const kin = camelStanding({ kind: 'caravan', owner: 'houseE' }, { favour: 0, kinBond: true });
    if (!kin.green || kin.why !== 'allied') problems.push('a filed bond with no sour favour is not a friend');
    const home = camelStanding({ kind: 'caravan', owner: 'houseC', to: { name: 'Your Wick' } }, { favour: 0, onOurGround: true, toUs: true });
    if (home.green || !home.spared || home.why !== 'internal' || home.fair) problems.push('a train on your peaceful ground bound for your town is not spared');
    const raid = camelStanding({ kind: 'caravan', owner: 'houseC' }, { favour: -2, onOurGround: true, toUs: true });
    if (raid.spared || raid.green || !raid.fair) problems.push('a hostile train on your ground was spared');
    const feud = camelStanding({ kind: 'caravan', owner: 'houseD' }, { favour: 8, atFeud: true, kinBond: true });
    if (feud.green || feud.allied || !feud.fair) problems.push('a feud still counts as a friend');
    const wild = camelStanding({ kind: 'caravan', owner: 'houseF' }, {});
    if (wild.green || !wild.fair || wild.spared) problems.push('a neutral train in the wild was not fair game');
    const col = camelStanding({ kind: 'reprisal', owner: 'houseA' }, { favour: 9, kinBond: true });
    if (col.green || col.fair || col.spared) problems.push('a reprisal column was read as a camel');
    if (camelAsk(train, warm).indexOf('sword stays down') < 0) problems.push('a friend was offered the sword');
    if (camelAsk(train, wild).indexOf('y yes') < 0) problems.push('a fair train was not asked');
  }
  // v11.1 — a red train tells a friendly spy only what that spy could know
  {
    const green = caravanTipScope(true, 0);
    const blind = caravanTipScope(false, 0);
    const one = caravanTipScope(false, 1);
    const two = caravanTipScope(false, 2);
    if (!green.route || !green.name || !green.tally) problems.push('a friend was not told the road and the wonder');
    if (blind.route || blind.name || blind.tally) problems.push('a red train told a stranger its wonder');
    if (!one.route || !one.name || one.tally) problems.push('one watcher was shown the steward\'s book, or missed the wagons');
    if (!two.route || !two.name || !two.tally) problems.push('a second season in the hall still missed the tally');
    const near = wonderTallyLine({ name: 'The Green Vault', progress: 3, required: 8 });
    if (near.indexOf('The Green Vault is 3 of 8 seasons raised.') !== 0) problems.push(`the tally did not say how near: ${near}`);
    if (wonderTallyLine({ name: 'The Green Vault', progress: 8, required: 8, done: true }).indexOf('stands finished') < 0) problems.push('a finished wonder still sounded rising');
  }
  return problems;
}
