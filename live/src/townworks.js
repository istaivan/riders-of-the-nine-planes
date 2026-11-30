// ============================================================================
// TOWN WORKS — a town works the ground around it. v8.72.
//
// Douglas, 2026-10-13: *"the towns don't seem to generate any resources or
// operate at a loss … more likely, a bunch of that part of the game is
// unfinished so their resource generation from artisans or mines or resource
// tiles, are all zero because it doesnt even exist yet."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// The March has painted every tile to the town nearest it since v2.49
// (`overworld.paintRealms`), and a town's realm was a colour and nothing else.
// The mines on the March were one-time essence. `townground.js` reads the
// ground for a town's LOOK. Nothing read the ground for what a town MAKES:
// `country.townYield` priced a town by its souls alone.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// Civilization's city radius. A town works the tiles of its FAT CROSS (the
// 5×5 around it, corners off — twenty tiles and the centre), one tile for
// each soul, best tiles first; the centre is always worked. A tile goes to
// the nearest town (ties to the earlier one), so two towns side by side
// split their ground the way the realm paint splits it. Sites standing on
// the town's own ground within three — a mine, a harbour, a stable, a shrine
// — are worked as well, every season: the mine that paid essence once now
// pays its ore to whoever holds the town.
//
// The yields are stores (grain, iron, salt, remounts, parchment) and coin.
// A town nobody has surveyed — a rival's town on the board, a deep town in
// the galleries, an old save's row — works its setting's TYPICAL ground
// (`DEFAULT_GROUND`), so both sides of the board are paid by one rule.
//
// Pure. country.townYield composes it; game.js surveys the March for it;
// the Zig twin (zig/works.zig) works the same fat cross over a packed grid.
// ============================================================================

export const STORES = ['grain', 'iron', 'salt', 'remounts', 'parchment'];
import { compoundId, parseCompound, addOf, IMPROVEMENTS, ROADS } from './wrights.js';   // V1147_WRIGHTS — improved ground

/** V1147_WRIGHTS — what one worked tile makes, an improved one included: the base and what the works add. */
export function tileWorkOf(id) {
  if (TILE_WORK[id]) return TILE_WORK[id];
  const c = parseCompound(id);
  const base = TILE_WORK[c.base];
  if (!base) return {};
  const out = { ...base };
  for (const [k, v] of Object.entries(addOf({ imp: c.imp, stage: c.stage, road: c.road }))) out[k] = (out[k] | 0) + v;
  return out;
}

/** V1147_WRIGHTS — a compound tile in words: 'plains (a water-meadow, a track)'. */
export function tileLabel(id) {
  if (TILE_WORK[id]) return id;
  const c = parseCompound(id);
  const bits = [];
  const def = c.imp && IMPROVEMENTS[c.imp];
  if (def && def.stages) bits.push(def.stages[Math.min(def.stages.length - 1, c.stage)].name);
  if (c.road > 0 && ROADS[c.road]) bits.push(ROADS[c.road].name);
  return bits.length ? `${c.base} (${bits.join(', ')})` : c.base;
}

/** What one worked tile makes in a season. Keyed by overworld TERRAIN id.
 *  V1181_FARTHER_WORKS — farther ground pays its parent's magnitude into the new good's store. */
export const TILE_WORK = {
  plains:   { grain: 2 },
  heath:    { parchment: 2 },
  mead:     { grain: 2 },
  chalk:    { iron: 2 },
  scrub:    { grain: 1, remounts: 1 },
  road:     { grain: 1, coin: 2 },
  ford:     { grain: 1, coin: 2 },
  forest:   { iron: 1, parchment: 1 },
  brake:    { grain: 2 },
  orchard:  { grain: 2 },
  hills:    { iron: 2, coin: 1 },
  tor:      { iron: 2, coin: 1 },
  sand:     { salt: 1, coin: 1 },
  pan:      { salt: 1, coin: 1 },
  drift:    { salt: 1, coin: 1 },
  swamp:    { salt: 1, parchment: 1 },
  fen:      { parchment: 2 },
  bog:      { parchment: 2 },
  water:    { grain: 1, salt: 1, coin: 1 },     // the fishing
  mountain: { iron: 2, coin: 1 },               // the quarry
  scarp:    { iron: 2, coin: 1 },
  unmade:   {},                                 // the Unmaking has it
};

/** The order a town's reeve takes the tiles in (the Civ governor: food, then trade).
 *  V1181_FARTHER_WORKS — children sit with their parent. The old eleven keep their order among themselves. */
export const TILE_ORDER = ['road', 'ford', 'plains', 'heath', 'mead', 'chalk', 'water', 'hills', 'tor', 'mountain', 'scarp', 'scrub', 'sand', 'pan', 'drift', 'forest', 'brake', 'orchard', 'swamp', 'fen', 'bog', 'unmade'];

/**
 * v8.74 — THE FOCUS. Civ's city governor: the order a town's souls take its
 * tiles in. BALANCED is the v8.72 order (food, then trade); FOOD takes every
 * grain tile first; TRADE the coin; INDUSTRY the iron, salt and paper. The
 * holder chooses (the city screen); a rival's town is balanced.
 */
export const FOCUS = {
  balanced: TILE_ORDER,
  food:     ['plains', 'mead', 'brake', 'orchard', 'heath', 'chalk', 'road', 'ford', 'water', 'scrub', 'swamp', 'fen', 'bog', 'sand', 'pan', 'drift', 'hills', 'tor', 'mountain', 'scarp', 'forest', 'unmade'],
  trade:    ['road', 'ford', 'water', 'hills', 'tor', 'mountain', 'scarp', 'sand', 'pan', 'drift', 'plains', 'heath', 'mead', 'chalk', 'scrub', 'forest', 'brake', 'orchard', 'swamp', 'fen', 'bog', 'unmade'],
  industry: ['hills', 'tor', 'mountain', 'scarp', 'chalk', 'forest', 'brake', 'orchard', 'sand', 'pan', 'drift', 'swamp', 'fen', 'bog', 'heath', 'water', 'road', 'ford', 'plains', 'mead', 'scrub', 'unmade'],
};
export const FOCUS_IDS = ['balanced', 'food', 'trade', 'industry'];
export const FOCUS_WORD = { balanced: 'balanced', food: 'food first', trade: 'trade first', industry: 'industry first' };

/** What the town centre always makes, by setting: the Reach town's market
 * square, the farm town's own fields, the deep town's workshops (no fields
 * under the rock — a deep town grows no grain; country.js holds it to that).
 */
export const CENTRE = {
  reach: { grain: 1, coin: 2 },
  open:  { grain: 2, coin: 1 },
  deep:  { coin: 2 },
};

/** Sites on the town's ground, worked every season. */
export const SITE_WORK = {
  mine:    { iron: 2, coin: 2, name: 'a mine' },
  harbour: { coin: 3, salt: 1, name: 'a harbour' },
  stable:  { remounts: 2, name: 'a stud' },
  shrine:  { parchment: 1, name: 'a shrine' },
};
export const SITE_REACH = 3;

/**
 * The ground a town of each setting typically stands on: the counts of the
 * twenty tiles of a fat cross. A Reach market town has roads and mixed land;
 * an open-country farm town plains; a deep town the hard country of the maze.
 */
export const DEFAULT_GROUND = {
  reach: { counts: { road: 3, plains: 6, water: 2, hills: 2, scrub: 3, forest: 3, swamp: 1 }, sites: {} },
  open:  { counts: { road: 2, plains: 9, water: 2, scrub: 4, forest: 3 }, sites: {} },
  deep:  { counts: { hills: 5, mountain: 6, sand: 3, swamp: 4, forest: 2 }, sites: { mine: 1 } },
};

/** Is (dx, dy) in the fat cross? */
export function inFatCross(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  return ax <= 2 && ay <= 2 && !(ax === 2 && ay === 2) && !(ax === 0 && ay === 0);
}

/**
 * SURVEY a town's ground on a March (or a plane's open country).
 * `march` is { w, h, tiles[y][x] = terrain id, objects }. Returns
 * { counts, sites } — the tiles of the fat cross that are this town's (nearer
 * to it than to any other town; a tie goes to whichever town is listed
 * first), and the sites within SITE_REACH that are its too.
 */
export function surveyGround(march, site) {
  const out = { counts: {}, sites: {} };
  if (!march || !site || !march.tiles) return out;
  const towns = (march.objects || []).filter((o) => o && (o.kind === 'town' || o.kind === 'city'));
  const mine = towns.indexOf(site);
  const ownerOf = (x, y) => {
    let best = -1, bd = 1e9;
    for (let i = 0; i < towns.length; i++) {
      const d = Math.max(Math.abs(towns[i].x - x), Math.abs(towns[i].y - y));
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  const ours = (x, y) => mine < 0 || ownerOf(x, y) === mine;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!inFatCross(dx, dy)) continue;
      const x = site.x + dx, y = site.y + dy;
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const t = march.tiles[y] && march.tiles[y][x];
      if (!t || !TILE_WORK[t]) continue;
      if (!ours(x, y)) continue;
      const tid = compoundId(t, march.works && march.works[`${x},${y}`]);   // V1147_WRIGHTS
      out.counts[tid] = (out.counts[tid] | 0) + 1;
    }
  }
  for (const o of march.objects || []) {
    if (!o || !SITE_WORK[o.kind]) continue;
    if (Math.max(Math.abs(o.x - site.x), Math.abs(o.y - site.y)) > SITE_REACH) continue;
    if (!ours(o.x, o.y)) continue;
    out.sites[o.kind] = (out.sites[o.kind] | 0) + 1;
  }
  return out;
}

/** The ground a town works: its survey, or its setting's typical ground. */
export function groundFor(town) {
  const t = town || {};
  if (t.ground && t.ground.counts && Object.keys(t.ground.counts).length) return t.ground;
  const setting = t.setting === 'deep' || t.setting === 'open' ? t.setting : 'reach';
  return DEFAULT_GROUND[setting];
}

/**
 * WHAT A TOWN'S WORKS MAKE IN A SEASON. `town` is { setting, population,
 * ground }. The centre always; then one tile per soul in TILE_ORDER, as far
 * as the ground goes; then every site. Returns { stores, coin, worked,
 * tiles: [[id, n], …], sites: [[kind, n], …] } — integers, deterministic.
 */
export function worksOf(town) {
  const t = town || {};
  const pop = Math.max(1, (t.population | 0) || 1);
  // v8.74 — souls set as specialists (cityhall.js) do not work the land
  const working = t.working != null ? Math.max(0, t.working | 0) : pop;
  const setting = t.setting === 'deep' || t.setting === 'open' ? t.setting : 'reach';
  const order = FOCUS[t.focus] || TILE_ORDER;
  const g = groundFor(t);
  const stores = { grain: 0, iron: 0, salt: 0, remounts: 0, parchment: 0 };
  let coin = 0;
  const add = (row, n) => {
    for (const k of STORES) if (row[k]) stores[k] += row[k] * n;
    if (row.coin) coin += row.coin * n;
  };
  add(CENTRE[setting], 1);
  let left = working;
  const tiles = [];
  // V1147_WRIGHTS — improved ground of a kind is worked before bare ground of the same kind, richest first
  const sum = (row) => Object.values(row).reduce((a, b) => a + (b | 0), 0);
  const expanded = [];
  for (const base of order) {
    const improved = Object.keys((g.counts) || {}).filter((id) => id.startsWith(base + '+')).sort((a, b) => (sum(tileWorkOf(b)) - sum(tileWorkOf(a))) || (a < b ? -1 : 1));
    expanded.push(...improved, base);
  }
  for (const id of expanded) {
    if (left <= 0) break;
    const have = (g.counts && g.counts[id]) | 0;
    if (!have) continue;
    const n = Math.min(have, left);
    add(tileWorkOf(id), n);   // V1147_WRIGHTS
    tiles.push([id, n]);
    left -= n;
  }
  const sites = [];
  for (const [kind, n] of Object.entries(g.sites || {})) {
    if (!SITE_WORK[kind] || !(n > 0)) continue;
    add(SITE_WORK[kind], n | 0);
    sites.push([kind, n | 0]);
  }
  // v9.10 -- ROAD AND RIVER TOGETHER: an entrepot takes its cut of the
  // combination, not of either alone.
  const byTile = Object.fromEntries(tiles);
  const roadsW = (byTile.road | 0), watersW = ((byTile.water | 0) + (byTile.ford | 0));
  let tradeBonus = 0;
  if (roadsW > 0 && watersW > 0) tradeBonus = roadsW + watersW;
  else if (roadsW > 0) tradeBonus = Math.floor(roadsW / 2);
  else if (watersW > 0) tradeBonus = Math.floor(watersW / 2);
  coin += tradeBonus;
  return { stores, coin, worked: working - Math.max(0, left), tiles, sites, trade: { roads: roadsW, waters: watersW, bonus: tradeBonus }, focus: FOCUS[t.focus] ? t.focus : 'balanced' };
}

/** "works 6 of its ground: plains ×3, road ×2, water ×1 · a mine". */
export function worksLine(w) {
  if (!w) return '';
  const tiles = w.tiles.map(([id, n]) => `${tileLabel(id)} ×${n}`).join(', ');   // V1147_WRIGHTS
  const sites = w.sites.map(([k, n]) => (n > 1 ? `${n} × ${SITE_WORK[k].name}` : SITE_WORK[k].name)).join(', ');
  return `works ${w.worked} of its ground${tiles ? `: ${tiles}` : ''}${sites ? ` · ${sites}` : ''}`;
}

// ---------------------------------------------------------------------------
// THE ZIG TWIN (zig/works.zig) — the same survey and works over a packed
// window. `z` is the zig_module's exports. The JS above is the authority;
// tools/works_parity.mjs holds the two equal. Returns null when the module
// lacks the exports, so a caller falls back to the twin.
// ---------------------------------------------------------------------------
export const SITE_KINDS = ['mine', 'harbour', 'stable', 'shrine'];
const SETTING_CODE = { reach: 0, open: 1, deep: 2 };

export function surveyViaZig(z, march, site) {
  if (!z || typeof z.tw_begin !== 'function' || typeof z.tw_survey !== 'function') return null;
  if (!march || !site || !march.tiles) return null;
  // V1147_WRIGHTS — the twin knows no improvements: let JS answer for improved ground
  for (const k of Object.keys(march.works || {})) {
    const [wx, wy] = k.split(',').map(Number);
    if (Math.max(Math.abs(wx - site.x), Math.abs(wy - site.y)) <= 3) return null;
  }
  z.tw_begin();
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const x = site.x + dx, y = site.y + dy;
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const t = march.tiles[y] && march.tiles[y][x];
      const code = TILE_WORK[t] ? TILE_ORDER.indexOf(t) + 1 : 0;
      if (code) z.tw_tile(dx, dy, code);
    }
  }
  // the towns that could be nearer than ours to anything in reach stand within
  // six; they go up IN THE MAP'S ORDER so a tie breaks the same way
  let n = 0;
  for (const o of march.objects || []) {
    if (!o || (o.kind !== 'town' && o.kind !== 'city')) continue;
    if (Math.max(Math.abs(o.x - site.x), Math.abs(o.y - site.y)) > 6) continue;
    if (++n > 32) return null;                       // more than the twin's buffer: let JS answer
    z.tw_town(o.x - site.x, o.y - site.y, o === site ? 1 : 0);
  }
  let k = 0;
  for (const o of march.objects || []) {
    const kind = o ? SITE_KINDS.indexOf(o.kind) : -1;
    if (kind < 0) continue;
    if (Math.max(Math.abs(o.x - site.x), Math.abs(o.y - site.y)) > SITE_REACH) continue;
    if (++k > 32) return null;
    z.tw_site(kind, o.x - site.x, o.y - site.y);
  }
  z.tw_survey();
  const out = { counts: {}, sites: {} };
  TILE_ORDER.forEach((id, i) => { const c = z.tw_count(i + 1) | 0; if (c) out.counts[id] = c; });
  SITE_KINDS.forEach((kind, i) => { const c = z.tw_site_count(i) | 0; if (c) out.sites[kind] = c; });
  return out;
}

/** The works of a town through the twin: upload its ground's counts, then tw_works. */
export function worksViaZig(z, town) {
  if (!z || typeof z.tw_works !== 'function') return null;
  const t = town || {};
  const g = groundFor(t);
  z.tw_begin();
  // a survey's counts go back up as a window the twin can count: lay them on
  // the fat cross in TILE_ORDER (the works only read the counts)
  const cross = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inFatCross(dx, dy)) cross.push([dx, dy]);
  let i = 0;
  for (const id of TILE_ORDER) {
    for (let c = 0; c < ((g.counts && g.counts[id]) | 0) && i < cross.length; c++, i++) z.tw_tile(cross[i][0], cross[i][1], TILE_ORDER.indexOf(id) + 1);
  }
  let s = 0;
  for (const [kind, n] of Object.entries(g.sites || {})) {
    const kk = SITE_KINDS.indexOf(kind);
    for (let c = 0; c < (n | 0) && kk >= 0; c++, s++) z.tw_site(kk, (s % 3) - 1, 3);
  }
  z.tw_town(0, 0, 1);
  z.tw_survey();
  const setting = t.setting === 'deep' || t.setting === 'open' ? t.setting : 'reach';
  if (typeof z.tw_focus === 'function') z.tw_focus(Math.max(0, FOCUS_IDS.indexOf(FOCUS[t.focus] ? t.focus : 'balanced')));
  else if (t.focus && t.focus !== 'balanced') return null;   // an older twin cannot answer a focus
  const working = t.working != null ? Math.max(0, t.working | 0) : Math.max(1, (t.population | 0) || 1);
  z.tw_works(working, SETTING_CODE[setting]);
  const stores = {};
  STORES.forEach((k, j) => { stores[k] = z.tw_yield(j) | 0; });
  return { stores, coin: z.tw_yield(5) | 0, worked: z.tw_worked() | 0 };
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // the fat cross is twenty tiles
  let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inFatCross(dx, dy)) n++;
  if (n !== 20) problems.push(`the fat cross has ${n} tiles, not 20`);
  // every ordered tile has a row, and every row is ordered
  for (const id of TILE_ORDER) if (!TILE_WORK[id]) problems.push(`TILE_ORDER names ${id} with no TILE_WORK`);
  for (const id of Object.keys(TILE_WORK)) if (!TILE_ORDER.includes(id)) problems.push(`${id} is never worked (not in TILE_ORDER)`);
  // a bigger town works more, never less
  for (const setting of ['reach', 'open', 'deep']) {
    let prev = -1;
    for (let pop = 1; pop <= 24; pop++) {
      const w = worksOf({ setting, population: pop });
      const v = w.coin + STORES.reduce((a, k) => a + w.stores[k], 0);
      if (v < prev) problems.push(`${setting}: ${pop} souls make less than ${pop - 1}`);
      prev = v;
      if (w.worked > pop) problems.push(`${setting}: ${pop} souls work ${w.worked} tiles`);
    }
    // a typical town makes something real
    const w4 = worksOf({ setting, population: 4 });
    if (w4.coin < 3) problems.push(`${setting}: a town of four souls makes ¤${w4.coin}`);
  }
  if (worksOf({ setting: 'deep', population: 24 }).stores.grain !== 0) problems.push('a deep town works fields');
  // v8.74 — the focus does what it says, on mixed ground
  {
    const ground = { counts: { plains: 5, road: 3, hills: 4, mountain: 3, forest: 3, water: 2 }, sites: {} };
    const at = (focus) => worksOf({ setting: 'reach', population: 6, ground, focus });
    const b = at('balanced'), f = at('food'), tr = at('trade'), ind = at('industry');
    if (!(f.stores.grain >= b.stores.grain && f.stores.grain > ind.stores.grain)) problems.push(`FOOD does not feed (${f.stores.grain} vs ${b.stores.grain}/${ind.stores.grain})`);
    if (!(tr.coin >= b.coin && tr.coin > f.coin)) problems.push(`TRADE does not earn (${tr.coin} vs ${b.coin}/${f.coin})`);
    if (!(ind.stores.iron > b.stores.iron)) problems.push(`INDUSTRY does not quarry (${ind.stores.iron} vs ${b.stores.iron})`);
    for (const id of FOCUS_IDS) if (FOCUS[id].length !== TILE_ORDER.length || TILE_ORDER.some((x) => !FOCUS[id].includes(x))) problems.push(`focus ${id} does not order every tile`);
    if (worksOf({ setting: 'reach', population: 6, working: 2, ground }).worked !== 2) problems.push('specialists still worked the land');
  }
  // the survey: two towns split their ground; a mine in reach is worked; the unmade make nothing
  const W = 12, H = 7;
  const tiles = Array.from({ length: H }, () => new Array(W).fill('plains'));
  tiles[3][9] = 'unmade';
  const a = { kind: 'city', x: 3, y: 3 }, b = { kind: 'city', x: 7, y: 3 };
  const m = { w: W, h: H, tiles, objects: [a, b, { kind: 'mine', x: 1, y: 1 }, { kind: 'mine', x: 9, y: 5 }] };
  const ga = surveyGround(m, a), gb = surveyGround(m, b);
  const na = Object.values(ga.counts).reduce((x, y) => x + y, 0), nb = Object.values(gb.counts).reduce((x, y) => x + y, 0);
  // four apart, their crosses share the column between them (three tiles); a tie is the first town's
  if (na !== 20 || nb !== 17) problems.push(`two towns four apart did not split their ground (${na} + ${nb}, want 20 + 17)`);
  if ((ga.sites.mine | 0) !== 1 || (gb.sites.mine | 0) !== 1) problems.push(`each town should work its own mine (${ga.sites.mine}, ${gb.sites.mine})`);
  if ((gb.counts.unmade | 0) !== 1) problems.push('the unmade tile was not surveyed');
  const wb = worksOf({ population: 30, ground: gb });
  if (wb.worked !== nb) problems.push(`a town works ${wb.worked} tiles of the ${nb} it has`);
  const wa = worksOf({ population: 1, ground: ga });
  if (wa.stores.iron !== 2 || wa.coin < 4) problems.push(`the mine did not pay its ore and coin (${JSON.stringify(wa)})`);
  if (!/works 1 of its ground: plains ×1 · a mine/.test(worksLine(wa))) problems.push(`worksLine reads "${worksLine(wa)}"`);
  return problems;
}
