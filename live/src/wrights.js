// ============================================================================
// THE WRIGHTS — the ground worked, and the roads laid. v11.47.
//
// Douglas, 2026-10-21: "just as we created caravans, create worker units for
// improving tiles and building roads … consult civilizations 1-7 as well as
// colonization by sid meier, but change everything to the plot of this game."
//
// ── WHAT EACH OLD GAME LENT (the ideas only; every name and number is ours) ──
//   Civ I–III      a worker unit raised at a city, a tile improved by turns of
//                  work, irrigation growing into farmland, roads cheapening a
//                  step and paying a little trade;
//   Civ IV         the cottage that grows to a hamlet, a village, a town while
//                  it is held: an improvement that MATURES;
//   Civ V–VI       pastures, mines, lumber mills; a builder's limited charges;
//                  the military engineer who alone lays the heavy roads;
//   Civ VII        no worker for the computer's towns: a settlement improves a
//                  tile as it grows — here, a RIVAL town improves one tile a
//                  season from its chest, by the same function as yours;
//   Colonization   the pioneer who carries TOOLS and spends them per job, the
//                  hardy pioneer who works faster, clearing forest for a load
//                  of lumber sent home.
//
// ── IN THIS WORLD ─────────────────────────────────────────────────────────
// HEDGEWRIGHTS are a band of the commons with mattocks, raised at a town you
// hold; their tools are IRON from your stores, spent per job. WAYWARDENS are
// sworn wrights of the Guild, open from the rank of viscount: twice as quick,
// and the only hands that pave a way, ward it, or drain a mire. A ward costs
// essence, because a WARDED WAY is the one thing the Unmaking does not take:
// it eats the March a league a camp, and only the warded ways hold.
//
// Improvements live on the March (`march.works`, "x,y" -> { imp, stage,
// seasons, road, by }), which the March book saves. They MATURE by seasons in
// a town's fat cross (Civ IV grows only worked tiles; here, held ground
// grows — the simpler rule, stated). A town's works read them through
// townworks.surveyGround as compound tiles ('plains+furrow1').
//
// PURE. No game object; the game owns the lists, the map and the log.
// ============================================================================

import * as PS from './planesiege.js';   // V1249_PLANE_SIEGE

export const STORES = ['grain', 'iron', 'salt', 'remounts', 'parchment'];

/**
 * THE CHAIN. `on`: the ground it may stand on. `stages`: what it is and what
 * it adds to a worked tile at each stage; `grow`: seasons in a town's fat
 * cross to reach each next stage. `tools`: iron spent; `work`: steps of
 * labour (a hedgewright does 1 a step, a waywarden 2). `guild`: waywardens
 * only. `terrain`: the job changes the ground instead (and `yieldOnce` is the
 * load sent to the home town, Colonization's lumber).
 */
export const IMPROVEMENTS = {
  furrow: {
    on: ['plains', 'heath', 'mead', 'chalk'], tools: 1, work: 6,
    stages: [{ name: 'the furrow', add: { grain: 1 } }, { name: 'a water-meadow', add: { grain: 2 } }],
    grow: [8],
  },
  croft: {
    on: ['plains', 'heath', 'mead', 'chalk', 'scrub'], tools: 1, work: 6,
    stages: [
      { name: 'a hearth-croft', add: { coin: 1 } },
      { name: 'a hamlet', add: { coin: 2 } },
      { name: 'a village', add: { coin: 3 } },
      { name: 'a market-town', add: { coin: 4, grain: 1 } },
    ],
    grow: [6, 14, 26],
  },
  paddock: {
    on: ['scrub'], tools: 1, work: 6,
    stages: [{ name: 'a paddock', add: { remounts: 1 } }, { name: 'a stud-run', add: { remounts: 2, coin: 1 } }],
    grow: [10],
  },
  lodge: {
    on: ['forest', 'brake', 'orchard'], tools: 1, work: 6,
    stages: [{ name: "a woodward's lodge", add: { iron: 1 } }, { name: 'a sawhall', add: { iron: 1, parchment: 1 } }],
    grow: [10],
  },
  shaft: {
    on: ['hills', 'tor'], tools: 2, work: 8,
    stages: [{ name: 'a shaft', add: { iron: 1 } }, { name: 'a deep gallery', add: { iron: 2, coin: 1 } }],
    grow: [12],
  },
  saltpan: {
    on: ['sand', 'pan', 'drift'], tools: 1, work: 6,
    stages: [{ name: 'a salt-pan', add: { salt: 1 } }, { name: 'brine-works', add: { salt: 2, coin: 1 } }],
    grow: [10],
  },
  reeds: {
    on: ['swamp', 'fen', 'bog'], tools: 1, work: 6,
    stages: [{ name: 'reed-beds', add: { parchment: 1 } }, { name: "a scriveners' fen", add: { parchment: 2 } }],
    grow: [12],
  },
  // V1150_GAMUT — the rest of the gamut (see the graft's header for what each old game lent)
  mill: {
    on: ['plains', 'heath', 'mead', 'chalk'], needsWater: true, tools: 1, work: 7,
    stages: [{ name: 'a watermill', add: { grain: 1, coin: 1 } }, { name: 'a mill-race', add: { grain: 1, coin: 2 } }],   // V1150_MILLS
    grow: [12],
  },
  windmill: {
    on: ['hills', 'tor'], tools: 1, work: 7,
    stages: [{ name: 'a windmill', add: { grain: 1, coin: 1 } }, { name: 'a post-mill', add: { grain: 1, coin: 2 } }],   // V1150_MILLS
    grow: [12],
  },
  tollhouse: {
    on: ['plains', 'heath', 'mead', 'chalk', 'scrub', 'forest', 'brake', 'orchard', 'hills', 'tor', 'sand', 'pan', 'drift', 'swamp', 'fen', 'bog'], needsRoad: true, tools: 1, work: 6,
    stages: [{ name: 'a toll-house', add: { coin: 2 } }, { name: 'a waystation', add: { coin: 3 } }],
    grow: [14],
  },
  leystone: {
    on: ['plains', 'heath', 'mead', 'chalk', 'scrub', 'forest', 'brake', 'orchard', 'hills', 'tor', 'sand', 'pan', 'drift', 'swamp', 'fen', 'bog'], needsLey: true, guild: true, essence: 8, tools: 1, work: 9,
    stages: [{ name: 'a leystone circle', add: { essence: 1 } }, { name: 'a ley-node', add: { essence: 2 } }],
    grow: [16],
  },
  kiln: {
    on: ['sand', 'pan', 'drift'], arcana: 'ember', tools: 1, work: 7,
    stages: [{ name: 'a cinder-kiln', add: { iron: 1, salt: 1 } }, { name: 'slagworks', add: { iron: 2, salt: 1 } }],
    grow: [12],
  },
  icehouse: {
    on: ['plains', 'heath', 'mead', 'chalk', 'hills', 'tor'], arcana: 'rime', tools: 1, work: 7,
    stages: [{ name: 'an ice-house', add: { salt: 1, grain: 1 } }, { name: 'a frost-cellar', add: { salt: 2, grain: 1 } }],
    grow: [12],
  },
  grove: {
    on: ['forest', 'brake', 'orchard'], arcana: 'verdure', tools: 1, work: 7,
    stages: [{ name: 'a tended grove', add: { grain: 1, parchment: 1 } }, { name: 'an elder grove', add: { grain: 2, parchment: 1 } }],
    grow: [12],
  },
  gloam: {
    on: ['swamp', 'fen', 'bog'], arcana: 'umbra', tools: 1, work: 7,
    stages: [{ name: 'a gloam-orchard', add: { parchment: 1 } }, { name: 'a shade-garden', add: { parchment: 1, essence: 1 } }],
    grow: [14],
  },
  starwell: {
    on: ['hills', 'tor'], arcana: 'aether', guild: true, tools: 2, work: 9,
    stages: [{ name: 'a star-well', add: { parchment: 1, coin: 1 } }, { name: 'an astrolabe tower', add: { parchment: 1, coin: 1, essence: 1 } }],
    grow: [16],
  },
  fell: { on: ['forest'], tools: 1, work: 4, terrain: 'plains', yieldOnce: { iron: 2, parchment: 1 }, name: 'felling' },
  drain: { on: ['swamp'], tools: 2, work: 10, terrain: 'plains', guild: true, name: 'draining' },
};

/** THE WAYS, a layer over any passable ground: track, paved way, warded way. */
export const ROADS = [
  null,
  { name: 'a track', tools: 1, work: 3, coin: 1 },
  { name: 'a paved way', tools: 2, work: 5, coin: 1, guild: true },
  { name: 'a warded way', tools: 1, work: 6, coin: 1, guild: true, essence: 6 },
];
export const WARDED = 3;
export const ROADABLE = new Set(['plains', 'heath', 'mead', 'chalk', 'scrub', 'forest', 'brake', 'orchard', 'hills', 'tor', 'scarp', 'sand', 'pan', 'drift', 'swamp', 'fen', 'bog', 'ford', 'road']);   // V1181_FARTHER_WORKS

/** V1150_GAMUT — THE FORTS, a layer over any passable ground, freestanding: stockade, fort, fortress. */
export const FORTS = [
  null,
  { name: 'a stockade', tools: 2, work: 8 },
  { name: 'a fort', tools: 3, work: 10, guild: true },
  { name: 'a fortress', tools: 4, work: 14, guild: true },
];
export const FORTRESS = 3;

/** What a tile offers a band: its plane's arcana, water beside it, a ley site beside it. */
export function tileCtx(march, x, y) {
  const ctx = { arcana: (march && march.wrightsArcana) || null, nearWater: false, nearLey: false };
  if (!march || !march.tiles) return ctx;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const t = march.tiles[y + dy] && march.tiles[y + dy][x + dx];
    if (t === 'water' || t === 'ford') ctx.nearWater = true;
  }
  for (const o of march.objects || []) {
    if (o && !o.gone && (o.kind === 'shrine' || o.kind === 'obelisk') && Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) <= 1) ctx.nearLey = true;
  }
  return ctx;
}

/** Does a fort here bar this owner's column? A fort bars every house but its own. */
export function fortBlocks(march, x, y, owner) {
  const w = workAt(march, x, y);
  return !!(w && (w.fort | 0) > 0 && owner != null && String(w.by) !== String(owner));
}

/** The essence a work pays its holder a season (the leystones, the grown exotics). */
export function essenceOf(w) { return addOf(w).essence | 0; }

/** A rival town's focus, read off its house's agenda (the Civ governor, by temperament). */
export function rivalFocus(lord) {
  const a = (lord && lord.agenda && (lord.agenda.id || lord.agenda)) || '';
  return a === 'war' || a === 'Raider' ? 'industry' : a === 'hoard' ? 'trade' : a === 'expand' ? 'food' : 'balanced';
}

export const BANDS = {
  hedge: { name: 'hedgewrights', coin: 24, tools: 4, pace: 1, guild: false },
  warden: { name: 'waywardens', coin: 40, tools: 6, pace: 2, guild: true },
};
export const WARDEN_RUNG = 3;      // ascent rung (viscount) from which waywardens may be raised
export const BANDS_PER_TOWN = 2;
export const BANDS_MAX = 6;
export const RIVAL_COST = 12;      // chest a rival town spends to improve a tile in a season

/** What a town's bands do next (set at the town's gate). */
export const CHARGES = ['improve', 'ways', 'ward', 'clear'];
export const CHARGE_WORD = {
  improve: "improve the town's ground by its focus, then lay ways",
  ways: 'lay and pave ways to your nearest town',
  ward: 'ward the ways against the Unmaking (essence)',
  clear: 'fell the woods and drain the mires of its ground',
};

/** A wright, 8x10, mattock raised: 'h' hair/hat, 's' skin, 'c' coat (the band's colour), 't' the tool. */
export const FIGURE = [
  '.....tt.',
  '..hh.t..',
  '..ss.t..',
  '.cccct..',
  'c.cc.t..',
  '..cc....',
  '..cc....',
  '..s.s...',
  '..s.s...',
  '.ss.ss..',
];

export const keyOf = (x, y) => `${x | 0},${y | 0}`;
export function workAt(march, x, y) { return (march && march.works && march.works[keyOf(x, y)]) || null; }

/** What an improvement at a stage adds to a worked tile, the way included. */
export function addOf(w) {
  const out = {};
  if (!w) return out;
  const imp = w.imp && IMPROVEMENTS[w.imp];
  const st = imp && imp.stages ? imp.stages[Math.max(0, Math.min(imp.stages.length - 1, w.stage | 0))] : null;
  if (st) for (const [k, v] of Object.entries(st.add)) out[k] = (out[k] | 0) + v;
  if ((w.road | 0) > 0) out.coin = (out.coin | 0) + ROADS[Math.min(WARDED, w.road | 0)].coin;
  return out;
}

/** The compound tile id a town's survey counts ('plains+furrow1~2': furrow at stage 1 on a paved way). */
export function compoundId(terrain, w) {
  if (!w || (!w.imp && !(w.road > 0))) return terrain;
  return `${terrain}+${w.imp && IMPROVEMENTS[w.imp] && IMPROVEMENTS[w.imp].stages ? w.imp + (w.stage | 0) : ''}${(w.road | 0) > 0 ? '~' + (w.road | 0) : ''}`;
}

/** Read a compound id back to { base, imp, stage, road }. */
export function parseCompound(id) {
  const s = String(id || '');
  const plus = s.indexOf('+');
  if (plus < 0) return { base: s, imp: null, stage: 0, road: 0 };
  const base = s.slice(0, plus);
  let rest = s.slice(plus + 1), road = 0;
  const t = rest.indexOf('~');
  if (t >= 0) { road = Number(rest.slice(t + 1)) | 0; rest = rest.slice(0, t); }
  const m = /^([a-z]+)(\d+)$/.exec(rest);
  return { base, imp: m ? m[1] : null, stage: m ? Number(m[2]) | 0 : 0, road };
}

/** What a job would be on this tile for a band: { act, imp?, road?, tools, work, essence } or null. */
export function jobFor(terrain, w, act, imp, guild, ctx) {
  if (act === 'fort') {   // V1150_GAMUT
    if (!ROADABLE.has(terrain) || terrain === 'ford') return null;
    const next = ((w && w.fort) | 0) + 1;
    if (next > FORTRESS) return null;
    const f = FORTS[next];
    if (f.guild && !guild) return null;
    return { act: 'fort', fort: next, tools: f.tools, work: f.work, essence: 0 };
  }
  if (act === 'road') {
    if (!ROADABLE.has(terrain)) return null;
    const next = ((w && w.road) | 0) + 1;
    if (next > WARDED) return null;
    const r = ROADS[next];
    if (r.guild && !guild) return null;
    return { act: 'road', road: next, tools: r.tools, work: r.work, essence: r.essence | 0 };
  }
  const def = IMPROVEMENTS[imp];
  if (!def || !def.on.includes(terrain)) return null;
  if (def.guild && !guild) return null;
  if (w && w.imp && !def.terrain) return null;   // one improvement a tile
  // V1150_GAMUT — the gates a tile's context sets: its plane, water beside it, a ley site, a way under it
  const c = ctx || {};
  if (def.arcana && c.arcana !== def.arcana) return null;
  if (def.needsWater && !c.nearWater) return null;
  if (def.needsLey && !c.nearLey) return null;
  if (def.needsRoad && !((w && w.road) | 0)) return null;
  return { act: def.terrain ? 'terrain' : 'improve', imp, tools: def.tools, work: def.work, essence: def.essence | 0 };
}

/**
 * Lay a finished job on the March. ONE function for every hand: your
 * wrights, and a rival town improving as it grows. Returns { line, once }
 * (`once` the load a felling sends home).
 */
export function applyJob(march, x, y, job, by) {
  if (!march || !job) return null;
  if (!march.works) march.works = {};
  const k = keyOf(x, y);
  const w = march.works[k] || (march.works[k] = { imp: null, stage: 0, seasons: 0, road: 0, by: by || null });
  const terrain = march.tiles[y] && march.tiles[y][x];
  if (job.act === 'road') {
    w.road = Math.max(w.road | 0, job.road | 0);
    return { line: `${ROADS[w.road].name} is laid at ${k}.`, once: null };
  }
  if (job.act === 'fort') {   // V1150_GAMUT — the forts are their builder's
    w.fort = Math.max(w.fort | 0, job.fort | 0); w.by = by || w.by;
    return { line: `${FORTS[w.fort].name} stands at ${k}.`, once: null };
  }
  const def = IMPROVEMENTS[job.imp];
  if (job.act === 'terrain') {
    march.tiles[y][x] = def.terrain;
    if (!w.imp && !(w.road > 0)) delete march.works[k];
    return { line: `The ${terrain === 'forest' ? 'wood' : 'mire'} at ${k} is ${def.name === 'felling' ? 'felled' : 'drained'}: plains now.`, once: def.yieldOnce ? { ...def.yieldOnce } : null };
  }
  w.imp = job.imp; w.stage = 0; w.seasons = 0; w.by = by || w.by;
  return { line: `${def.stages[0].name} is made at ${k}.`, once: null };
}

/** A season passes for every improvement inside some town's fat cross: it may grow a stage. */
export function growSeason(march, inCross) {
  const grown = [];
  for (const [k, w] of Object.entries((march && march.works) || {})) {
    const def = w && w.imp && IMPROVEMENTS[w.imp];
    if (!def || !def.stages) continue;
    const [x, y] = k.split(',').map(Number);
    if (typeof inCross === 'function' && !inCross(x, y)) continue;
    w.seasons = (w.seasons | 0) + 1;
    const need = def.grow[w.stage | 0];
    if (need != null && w.seasons >= need && (w.stage | 0) < def.stages.length - 1) {
      w.stage = (w.stage | 0) + 1;
      w.seasons = 0;
      grown.push({ k, x, y, name: def.stages[w.stage].name });
    }
  }
  return grown;
}

/** The value of what a job adds, weighed by a town's focus (townworks FOCUS ids). */
const FOCUS_WEIGHT = {
  balanced: { grain: 1.2, coin: 1, iron: 1, salt: 0.8, remounts: 1.1, parchment: 0.8 },
  food: { grain: 2.4, coin: 0.6, iron: 0.5, salt: 0.6, remounts: 1, parchment: 0.4 },
  trade: { grain: 0.7, coin: 2.2, iron: 0.6, salt: 0.9, remounts: 0.8, parchment: 1 },
  industry: { grain: 0.6, coin: 0.8, iron: 2.2, salt: 1.4, remounts: 0.8, parchment: 1.4 },
};
export function valueOf(add, focus) {
  const W = FOCUS_WEIGHT[focus] || FOCUS_WEIGHT.balanced;
  let v = 0;
  for (const [k, n] of Object.entries(add || {})) v += (W[k] || 1) * n;
  return v;
}

/** The improvement a band would choose for one tile, by focus, with its value. */
export function bestImprovementFor(terrain, w, focus, guild, ctx) {
  let best = null;
  for (const [id, def] of Object.entries(IMPROVEMENTS)) {
    if (def.terrain) continue;   // ground-changing jobs are the player's call, never automatic
    const job = jobFor(terrain, w, 'improve', id, guild, ctx);   // V1150_GAMUT — the tile's context
    if (!job) continue;
    if (job.essence) continue;   // a leystone costs essence: the player's call, never automatic
    // a maturing improvement is valued at its middle stage: the promise of the croft counts
    const st = def.stages[Math.min(def.stages.length - 1, 1)];
    const v = valueOf(st.add, focus) / (1 + def.tools * 0.25);
    if (!best || v > best.v) best = { job, v };
  }
  return best;
}

/** Is (dx, dy) in a town's fat cross (townworks' 5x5, corners off, centre off)? */
export function inFatCross(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  return ax <= 2 && ay <= 2 && !(ax === 2 && ay === 2) && !(ax === 0 && ay === 0);
}

/**
 * THE BAND'S CHOICE (the automated worker of the old games). Within the home
 * town's fat cross, the most valuable improvement by the town's focus; if
 * nothing is left to improve there, the next stretch of way toward another
 * town of yours (`linkTo`), laid along `route`. Returns { x, y, job } or null.
 */
export function chooseJob(march, home, focus, guild, linkTo, route) {
  if (!march || !home) return null;
  let best = null;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!inFatCross(dx, dy)) continue;
      const x = home.x + dx, y = home.y + dy;
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const t = march.tiles[y][x];
      const w = workAt(march, x, y);
      const b = bestImprovementFor(t, w, focus, guild, tileCtx(march, x, y));   // V1150_GAMUT
      if (!b) continue;
      const v = b.v - Math.max(Math.abs(dx), Math.abs(dy)) * 0.05;   // nearer first, on a tie
      if (!best || v > best.v) best = { x, y, job: b.job, v };
    }
  }
  if (best) return { x: best.x, y: best.y, job: best.job };
  // then the ways: the next tile of the route home->link without a way
  for (const p of (linkTo && typeof route === 'function' ? route(home, linkTo) : []) || []) {
    const t = march.tiles[p.y] && march.tiles[p.y][p.x];
    const job = jobFor(t, workAt(march, p.x, p.y), 'road', null, guild);
    if (job && !(job.road > 1 && !guild)) {
      if (((workAt(march, p.x, p.y) || {}).road | 0) >= 1 && !guild) continue;
      if (job.road === WARDED) continue;   // a ward is the player's call (it costs essence)
      return { x: p.x, y: p.y, job };
    }
  }
  return null;
}

/** A rival town improves one tile of its fat cross as it grows (Civ VII): the best by a balanced eye. */
export function rivalChoice(march, town, focus) {
  return chooseJob(march, town, focus || 'balanced', false, null, null);   // V1150_GAMUT — by the house's agenda
}

/** V1150_ORDERS — what a band builds on one square the rider names; `fort` asks for the fort's next stage. */
export function orderJobAt(march, x, y, guild, fort) {
  const t = march && march.tiles && march.tiles[y] && march.tiles[y][x];
  if (!t) return null;
  const w = workAt(march, x, y);
  if (fort) return jobFor(t, w, 'fort', null, guild);
  const ctx = tileCtx(march, x, y);
  let best = null;
  for (const [id, def] of Object.entries(IMPROVEMENTS)) {
    if (def.terrain) continue;   // felling and draining are the town's 'clear' charge
    const job = jobFor(t, w, 'improve', id, guild, ctx);
    if (!job) continue;
    const st = def.stages[Math.min(def.stages.length - 1, 1)];
    const v = valueOf(st.add, 'balanced') / (1 + def.tools * 0.25) + (def.arcana ? 0.5 : 0) + (def.needsLey ? 1 : 0);   // the rare thing, where the ground offers it
    if (!best || v > best.v) best = { job, v };
  }
  if (best) return best.job;
  const way = jobFor(t, w, 'road', null, guild);
  return way && way.road < WARDED ? way : null;
}

/** V1160_NEST_PILLAGE — how often a hostile step burns another house's work. A ward and a fort still hold. */
export const PILLAGE_ODDS = 0.25;

/** A hostile column on another house's works burns them back a stage. Returns { was, now } or null. */
export function pillage(march, x, y, owner) {
  const w = workAt(march, x, y);
  if (!w || w.by == null || String(w.by) === String(owner)) return null;
  const def = w.imp && IMPROVEMENTS[w.imp];
  if (def && def.stages) {
    const was = def.stages[Math.min(def.stages.length - 1, w.stage | 0)].name;
    if ((w.stage | 0) > 0) { w.stage = (w.stage | 0) - 1; w.seasons = 0; return { was, now: def.stages[w.stage].name }; }
    w.imp = null; w.stage = 0; w.seasons = 0;
    if (!((w.road | 0) > 0) && !((w.fort | 0) > 0)) delete march.works[keyOf(x, y)];
    return { was, now: 'bare ground' };
  }
  if ((w.road | 0) > 0 && (w.road | 0) < WARDED) {
    const was = ROADS[w.road | 0].name;
    w.road = (w.road | 0) - 1;
    return { was, now: w.road ? ROADS[w.road].name : 'bare ground' };
  }
  return null;
}

/** V1151_RIVAL_FORTS — where a warlike house fortifies a town: its own fort a stage higher, or a new stockade two out. */
export function rivalFortChoice(march, town, lordId, opts = null) {
  if (!march || !town || lordId == null) return null;
  const mine = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!inFatCross(dx, dy)) continue;
    const w = workAt(march, town.x + dx, town.y + dy);
    if (w && (w.fort | 0) > 0 && String(w.by) === String(lordId)) mine.push({ x: town.x + dx, y: town.y + dy, w });
  }
  if (mine.length) {
    const f = mine[0];
    if ((f.w.fort | 0) >= FORTRESS) return null;
    const job = jobFor(march.tiles[f.y][f.x], f.w, 'fort', null, true);
    return job ? { x: f.x, y: f.y, job } : null;
  }
  const cx = (march.w | 0) / 2, cy = (march.h | 0) / 2;
  const spots = [];
  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
    const x = town.x + dx, y = town.y + dy;
    if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
    const t = march.tiles[y][x];
    const w = workAt(march, x, y);
    if (w && (w.imp || (w.fort | 0) > 0)) continue;
    if ((march.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue;
    const job = jobFor(t, w, 'fort', null, true);
    if (job) {
      const psBonus = PS.planarSitingScore(march, x, y, march.planeId, opts && opts.lord);
      spots.push({ x, y, job, d: Math.abs(x - cx) + Math.abs(y - cy) - psBonus * 0.25 });
    }
  }
  spots.sort((a, b) => a.d - b.d);
  return spots[0] ? { x: spots[0].x, y: spots[0].y, job: spots[0].job } : null;
}

/** What the Unmaking leaves in a column: only the warded ways. */
export function warded(march, x, y) { return ((workAt(march, x, y) || {}).road | 0) >= WARDED; }

/** One line for LOOK. */
export function describe(march, x, y) {
  const w = workAt(march, x, y);
  if (!w) return null;
  const bits = [];
  const def = w.imp && IMPROVEMENTS[w.imp];
  if (def && def.stages) {
    const st = def.stages[w.stage | 0];
    const next = def.stages[(w.stage | 0) + 1];
    bits.push(`${st.name}${next ? ` (grows to ${next.name} in ${Math.max(0, def.grow[w.stage | 0] - (w.seasons | 0))} season${def.grow[w.stage | 0] - (w.seasons | 0) === 1 ? '' : 's'} held)` : ''}`);
  }
  if ((w.road | 0) > 0) bits.push(ROADS[Math.min(WARDED, w.road | 0)].name + ((w.road | 0) >= WARDED ? ', which the Unmaking does not take' : ''));
  if ((w.fort | 0) > 0) bits.push(`${FORTS[Math.min(FORTRESS, w.fort | 0)].name}${typeof march.fortKindName === 'function' ? ` (${march.fortKindName(x, y, w.fort | 0)})` : ''}, barring every other house's columns`);   // V1150_GAMUT (V1151_FORTCRAFT names the kind)
  return bits.length ? bits.join('; ') : null;
}

// ---------------------------------------------------------------------------
// SAVE (the bands; the works ride the March book)
// ---------------------------------------------------------------------------

export function serializeBands(list) {
  return (list || []).filter((b) => b && b.id).map((b) => ({ ...b, job: b.job ? { ...b.job, job: b.job.job ? { ...b.job.job } : null } : null, home: b.home ? { ...b.home } : null }));
}
export function restoreBands(raw) { return Array.isArray(raw) ? serializeBands(raw) : []; }

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const tiles = [];
  for (let y = 0; y < 9; y++) { tiles.push([]); for (let x = 0; x < 9; x++) tiles[y].push('plains'); }
  tiles[4][2] = 'forest'; tiles[2][4] = 'hills'; tiles[6][4] = 'swamp'; tiles[4][6] = 'scrub';
  const m = { w: 9, h: 9, tiles, works: {} };
  // every improvement on its own ground, nowhere else
  if (jobFor('plains', null, 'improve', 'shaft', false)) problems.push('a shaft on plains');
  if (!jobFor('hills', null, 'improve', 'shaft', false)) problems.push('no shaft on hills');
  if (jobFor('swamp', null, 'improve', 'drain', false)) problems.push('a hedgewright drained a mire');
  if (!jobFor('swamp', null, 'improve', 'drain', true)) problems.push('a waywarden could not drain a mire');
  // roads: track by anyone, paved and warded by the guild only
  if (!jobFor('plains', null, 'road', null, false)) problems.push('no track on plains');
  if (jobFor('plains', { road: 1 }, 'road', null, false)) problems.push('a hedgewright paved a way');
  if ((jobFor('plains', { road: 2 }, 'road', null, true) || {}).essence !== 6) problems.push('a ward costs no essence');
  if (jobFor('water', null, 'road', null, true)) problems.push('a way on deep water');
  // apply, compound, add
  applyJob(m, 3, 3, jobFor('plains', null, 'improve', 'furrow', false), 'you');
  applyJob(m, 3, 3, jobFor('plains', workAt(m, 3, 3), 'road', null, false), 'you');
  const id = compoundId('plains', workAt(m, 3, 3));
  const back = parseCompound(id);
  if (id !== 'plains+furrow0~1' || back.base !== 'plains' || back.imp !== 'furrow' || back.road !== 1) problems.push(`compound ${id}`);
  const add = addOf(workAt(m, 3, 3));
  if (add.grain !== 1 || add.coin !== 1) problems.push(`a furrowed track adds ${JSON.stringify(add)}`);
  // one improvement a tile
  if (jobFor('plains', workAt(m, 3, 3), 'improve', 'croft', false)) problems.push('two improvements on one tile');
  // growth: the furrow becomes a water-meadow after 8 held seasons, not before
  for (let s = 0; s < 7; s++) growSeason(m, () => true);
  if ((workAt(m, 3, 3).stage | 0) !== 0) problems.push('the furrow grew early');
  growSeason(m, () => true);
  if ((workAt(m, 3, 3).stage | 0) !== 1) problems.push('the furrow did not become a water-meadow');
  // an improvement outside every fat cross does not grow
  applyJob(m, 8, 8, jobFor('plains', null, 'improve', 'croft', false), 'you');
  for (let s = 0; s < 40; s++) growSeason(m, (x, y) => !(x === 8 && y === 8));
  if ((workAt(m, 8, 8).stage | 0) !== 0) problems.push('an unheld croft grew');
  // the croft chain grows to a market-town
  for (let s = 0; s < 60; s++) growSeason(m, () => true);
  if ((workAt(m, 8, 8).stage | 0) !== 3) problems.push('the croft did not grow to a market-town');
  // felling changes the ground and sends a load home
  const f = applyJob(m, 2, 4, jobFor('forest', null, 'improve', 'fell', false), 'you');
  if (m.tiles[4][2] !== 'plains' || !f.once || f.once.iron !== 2) problems.push('felling did not clear the wood and send its load');
  // the band's choice: food focus takes a furrow first; industry the shaft
  const home = { x: 4, y: 4 };
  const food = chooseJob(m, home, 'food', false, null, null);
  const ind = chooseJob(m, home, 'industry', false, null, null);
  if (!food || food.job.imp !== 'furrow') problems.push(`food chose ${food && food.job.imp}`);
  if (!ind || ind.job.imp !== 'shaft') problems.push(`industry chose ${ind && ind.job.imp}`);
  // a ward holds
  m.works[keyOf(1, 1)] = { imp: null, stage: 0, seasons: 0, road: WARDED };
  if (!warded(m, 1, 1) || warded(m, 3, 3)) problems.push('the ward reads wrong');
  {   // V1150_GAMUT — the gamut's gates, the forts, the essence
    const ember = { arcana: 'ember' }, rime = { arcana: 'rime' };
    if (!jobFor('sand', null, 'improve', 'kiln', false, ember) || jobFor('sand', null, 'improve', 'kiln', false, rime)) problems.push('the cinder-kiln is not Ember\'s alone');
    if (jobFor('hills', null, 'improve', 'starwell', false, { arcana: 'aether' })) problems.push('a hedgewright raised a star-well');
    if (jobFor('plains', null, 'improve', 'mill', false, {}) || !jobFor('plains', null, 'improve', 'mill', false, { nearWater: true })) problems.push('the watermill does not need water');
    if (jobFor('plains', null, 'improve', 'tollhouse', false, {}) || !jobFor('plains', { road: 1 }, 'improve', 'tollhouse', false, {})) problems.push('the toll-house does not need a way');
    const ley = jobFor('plains', null, 'improve', 'leystone', true, { nearLey: true });
    if (!ley || ley.essence !== 8 || jobFor('plains', null, 'improve', 'leystone', true, {})) problems.push('the leystone is not a ley site\'s, for essence');
    const fm = { w: 3, h: 3, tiles: [['plains', 'plains', 'plains'], ['plains', 'plains', 'plains'], ['plains', 'plains', 'plains']], works: {} };
    applyJob(fm, 1, 1, jobFor('plains', null, 'fort', null, false), 'you');
    if (!fortBlocks(fm, 1, 1, 'rival') || fortBlocks(fm, 1, 1, 'you')) problems.push('a stockade does not bar another house, or bars its own');
    if (jobFor('plains', workAt(fm, 1, 1), 'fort', null, false)) problems.push('a hedgewright raised a fort');
    applyJob(fm, 1, 1, jobFor('plains', workAt(fm, 1, 1), 'fort', null, true), 'you');
    if ((workAt(fm, 1, 1).fort | 0) !== 2) problems.push('waywardens did not raise the stockade to a fort');
    if (essenceOf({ imp: 'leystone', stage: 1 }) !== 2 || essenceOf({ imp: 'gloam', stage: 0 }) !== 0) problems.push('the essence of the works reads wrong');
    if (rivalFocus({ agenda: { id: 'war' } }) !== 'industry' || rivalFocus({ agenda: { id: 'hoard' } }) !== 'trade') problems.push('a rival town ignores its house\'s agenda');
  }
  {   // V1150_ORDERS — an order names the rare work; pillage burns back, a ward and a fort hold
    const om = { w: 3, h: 3, tiles: [['plains', 'plains', 'plains'], ['plains', 'plains', 'plains'], ['plains', 'plains', 'plains']], works: {}, objects: [{ kind: 'shrine', x: 0, y: 0 }] };
    const o = orderJobAt(om, 1, 1, true, false);
    if (!o || o.imp !== 'leystone') problems.push(`an order beside a shrine chose ${o && o.imp}`);
    applyJob(om, 1, 1, o, 'you'); workAt(om, 1, 1).stage = 1;
    const p1 = pillage(om, 1, 1, 'rival');
    if (!p1 || workAt(om, 1, 1).stage !== 0) problems.push('pillage did not burn a ley-node back');
    if (pillage(om, 2, 2, 'rival') || pillage(om, 1, 1, 'you')) problems.push('pillage took bare ground, or a house its own');
    pillage(om, 1, 1, 'rival');
    if (workAt(om, 1, 1)) problems.push('a pillaged first stage left a work');
    om.works[keyOf(2, 1)] = { imp: null, stage: 0, seasons: 0, road: WARDED, by: 'you' };
    om.works[keyOf(0, 1)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 1, by: 'you' };
    if (pillage(om, 2, 1, 'rival') || pillage(om, 0, 1, 'rival')) problems.push('a column pillaged a ward or a fort');
    const f = orderJobAt(om, 0, 1, true, true);
    if (!f || f.fort !== 2) problems.push('an order to fortify a stockade did not ask for a fort');
  }
  {   // V1151_RIVAL_FORTS — a stockade two out, then raised to a fortress, then no more
    const rt = []; for (let y = 0; y < 9; y++) { rt.push([]); for (let x = 0; x < 9; x++) rt[y].push('plains'); }
    const rm = { w: 9, h: 9, tiles: rt, works: {}, objects: [] };
    const town = { x: 2, y: 4 };
    const c1 = rivalFortChoice(rm, town, 'h1');
    if (!c1 || c1.job.fort !== 1 || Math.abs(c1.x - town.x) + Math.abs(c1.y - town.y) !== 2 || c1.x !== 4) problems.push(`a rival's first fort is not a stockade two out toward the middle (${JSON.stringify(c1)})`);
    for (let k = 0; k < 3 && c1; k++) { const c = rivalFortChoice(rm, town, 'h1'); if (c) applyJob(rm, c.x, c.y, c.job, 'h1'); }
    if (!c1 || (workAt(rm, c1.x, c1.y) || {}).fort !== FORTRESS || rivalFortChoice(rm, town, 'h1')) problems.push('a rival\'s fort did not rise to a fortress and stop');
  }
  {   // V1160_NEST_PILLAGE — a nest id burns a house work one stage; the house does not burn its own; a ward holds
    if (PILLAGE_ODDS !== 0.25) problems.push('the torch odds moved');
    const nm = { w: 3, h: 3, tiles: [['plains', 'plains', 'plains'], ['plains', 'plains', 'plains'], ['plains', 'plains', 'plains']], works: {} };
    applyJob(nm, 1, 1, jobFor('plains', null, 'improve', 'furrow', false), 'you');
    workAt(nm, 1, 1).stage = 1;
    const nestHit = pillage(nm, 1, 1, 'nest:gnoll');
    if (!nestHit || (workAt(nm, 1, 1).stage | 0) !== 0) problems.push('a nest band did not burn a house work one stage');
    if (pillage(nm, 1, 1, 'you')) problems.push('a house torched its own furrow');
    nm.works[keyOf(2, 2)] = { imp: null, stage: 0, seasons: 0, road: WARDED, by: 'you' };
    if (pillage(nm, 2, 2, 'nest:gnoll')) problems.push('a nest band burned a ward');
  }
  const bands = restoreBands(JSON.parse(JSON.stringify(serializeBands([{ id: 'b1', kind: 'hedge', tools: 3, home: { x: 1, y: 2 }, job: { x: 1, y: 1, left: 2, job: { act: 'road', road: 1 } } }]))));
  if (bands.length !== 1 || bands[0].job.job.road !== 1) problems.push('a band did not survive a save');
  return problems;
}

export default { IMPROVEMENTS, ROADS, BANDS, jobFor, applyJob, growSeason, chooseJob, rivalChoice, warded, describe, selfCheck };
