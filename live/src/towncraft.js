// ============================================================================
// TOWNCRAFT — rare resources, and what a town's production earns it. v9.38.
//
// Douglas, 2026-10-13: *"a progression for improvements to cities that
// allows advanced troop types married to the resources the cities produce"*
// — *"a wide array of rare resources that are only sometimes seeded in each
// plane's layout and that of the reach, with their own icons"* — *"the
// resources don't have a (l)ook hover or mouse hover tooltip specific to a
// square necessarily having a resource nor what town it feeds"* — and the
// dotted, moving supply lines of Galactic Civilizations' asteroid mines,
// here from a resource tile to the town it feeds.
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// `townworks.js` works a town's fat cross into five stores and coin, one
// function for both sides of the board, and `country.townYield` prices the
// season. Resources on the map were a terrain overlay icon (overworld.js
// RESOURCE_ICON, every seventh cell of a terrain) with no name a look could
// answer to and no town attached. Nothing a town produced ever changed what
// troops it could field: `battle.armyOf` reads power, ground and captains.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// Pure, like townworks. Three things, all derived, nothing saved:
//
//   RARES     a wide array of rare resources. Which of them a plane (or a
//             Reach March) is seeded with at all is a hash of its seed —
//             some planes have star-metal and no sunhoney, some neither.
//             Where a seeded rare shows on a tile is a second hash of the
//             tile, so the same layout shows the same veins on every visit
//             and no rare state rides the save. Each rare has its own icon
//             (glyph and colour) and pays into a store (or coin) when a
//             town works its tile.
//   FEEDING   a resource tile feeds the nearest town — the same nearest
//             rule `surveyGround` splits the fat cross by, ties to the
//             first town listed. `fedTownFor` answers it for look, hover
//             and the supply lines, so all three name the same town.
//   CRAFT     the improvement progression. An improvement is not bought; a
//             town EARNS it when what it produces crosses the line — a
//             forge where iron runs, war stables where remounts run, an
//             aerie only where a sky-rare is worked. `assessTown` reads a
//             town's works (townworks' own numbers) and its rares, and
//             returns the improvements standing, the next unlock and what
//             it is missing, and the advanced troop strengths those
//             improvements field. Derived, like `townStation`: an old save
//             stands at whatever its towns produce, and a rival's town is
//             assessed by exactly the same arithmetic (the symmetry rule).
//
// `worksOf` is untouched, so the Zig twin's parity is untouched with it;
// country.townYield composes this module's assessment on top.
// ============================================================================
import { forgeProofTypes } from './proof.js';   // v9.50 — FORGED PROOF
import { richnessAt, scaledBundle, gradeNote, goodById, commonGoodAt } from './richness.js';   // v11.1 — the grade pays

import { companiesStanding } from './companies.js';   // v10.81 — a plane's host dresses the wing
import { FAR_RARES } from './farther.js'; // V1181_FARTHER

function mix(a, b, c) {
  let h = ((a | 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c | 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s == null ? '' : s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function cellHash(seedKey, x, y, salt) {
  return mix(hashStr(seedKey), (x * 374761393 + salt) | 0, (y * 668265263) | 0);
}

// ---------------------------------------------------------------------------
// THE RARE RESOURCES. `arcana` is which planes seed it ('all' seeds
// anywhere, the Reach included); `terrains` the overworld terrain it veins
// in; `density` one showing tile in about that many eligible tiles; `store`
// what a worked tile pays (or coin). `troop` tags the rares the war
// improvements ask for by kind rather than by name.
// ---------------------------------------------------------------------------
export const RARE_RESOURCES = [
  { id: 'heartwood',   name: 'heartwood',    glyph: '♣', color: '#7fe08a', store: 'parchment', amount: 2, coin: 0, terrains: ['forest'],            arcana: ['verdure'],          density: 41, troop: null },
  { id: 'sunhoney',    name: 'sunhoney',     glyph: '●', color: '#ffd76a', store: 'grain',     amount: 2, coin: 1, terrains: ['plains', 'scrub'], arcana: ['verdure'],          density: 43, troop: null },
  { id: 'starmetal',   name: 'star-metal',   glyph: '✦', color: '#ffe9a8', store: 'iron',      amount: 3, coin: 1, terrains: ['mountain', 'hills'], arcana: ['ember', 'aether'], density: 53, troop: 'warmetal' },
  { id: 'emberglass',  name: 'emberglass',   glyph: '◆', color: '#ff9a5a', store: 'iron',      amount: 2, coin: 2, terrains: ['sand', 'mountain'], arcana: ['ember'],           density: 47, troop: 'warmetal' },
  { id: 'rimepearls',  name: 'rime pearls',  glyph: '○', color: '#dff2ff', store: 'salt',      amount: 2, coin: 2, terrains: ['water', 'ford'],   arcana: ['rime'],             density: 43, troop: 'sky' },
  { id: 'mammothivory', name: 'mammoth ivory', glyph: '▲', color: '#f2ead8', store: 'parchment', amount: 2, coin: 1, terrains: ['scrub', 'hills'], arcana: ['rime'],             density: 47, troop: null },
  { id: 'voidopal',    name: 'void opal',    glyph: '◆', color: '#b39ddb', store: 'parchment', amount: 3, coin: 1, terrains: ['swamp', 'mountain'], arcana: ['umbra'],          density: 53, troop: 'sky' },
  { id: 'graveamber',  name: 'grave amber',  glyph: '●', color: '#d8a84a', store: 'salt',      amount: 2, coin: 2, terrains: ['forest', 'swamp'], arcana: ['umbra'],            density: 43, troop: null },
  { id: 'skyiron',     name: 'sky iron',     glyph: '✦', color: '#8fd6ff', store: 'iron',      amount: 2, coin: 1, terrains: ['mountain'],        arcana: ['aether'],           density: 47, troop: 'sky' },
  { id: 'sunflax',     name: 'sunspun flax', glyph: 'π', color: '#fff3b0', store: 'parchment', amount: 2, coin: 0, terrains: ['plains', 'water'], arcana: ['aether'],           density: 41, troop: null },
  { id: 'tollstone',   name: 'tollstones',   glyph: '■', color: '#e8c268', store: null,        amount: 0, coin: 3, terrains: ['road', 'ford'],    arcana: ['all'],              density: 59, troop: null },
  { id: 'kingsdeer',   name: "king's deer",  glyph: '♠', color: '#c9e29a', store: 'grain',     amount: 2, coin: 1, terrains: ['forest', 'scrub'], arcana: ['all'],              density: 43, troop: null },
];
RARE_RESOURCES.push(...FAR_RARES); // V1181_FARTHER
export const RARE_BY_ID = Object.fromEntries(RARE_RESOURCES.map((r) => [r.id, r]));

/** The stable seed key a March's rares are hashed from, shared by every reader. */
export function rareSeedKeyForMarch(march) {
  if (!march) return 'march:0';
  const n = (march.objects || []).length | 0;
  return `march:${march.seed | 0}:${march.depth | 0}:${march.w | 0}x${march.h | 0}:${n}`;
}

/** Which rares this seed's layout carries at all — sometimes seeded, sometimes not. */
export function raresSeededFor(seedKey, arcana) {
  const out = [];
  for (const r of RARE_RESOURCES) {
    if (!r.arcana.includes('all') && arcana && !r.arcana.includes(arcana)) continue;
    if ((mix(hashStr(seedKey), hashStr(r.id), 0x5eed) % 100) < 46) out.push(r.id);
  }
  return out;
}

/** The rare showing on one tile, or null. Deterministic in (seedKey, x, y). */
export function rareAt(seedKey, arcana, terrainId, x, y) {
  if (!terrainId) return null;
  for (const id of raresSeededFor(seedKey, arcana)) {
    const r = RARE_BY_ID[id];
    if (!r.terrains.includes(terrainId)) continue;
    if (cellHash(seedKey, x, y, hashStr(id) & 0xffff) % r.density === 0) return r;
  }
  return null;
}

function townsOf(march) {
  return (march && march.objects || []).filter((o) => o && (o.kind === 'town' || o.kind === 'city'));
}
export function townName(site) {
  if (!site) return 'no town';
  return site.name || (site.faction && site.faction.name) || 'the nearest town';
}

/** Stamp the list's name onto a site that was born without one. One name. */
export function bindTownName(site) {
  if (!site) return 'no town';
  if (!site.name) site.name = townName(site);
  return site.name;
}

/**
 * THE TOWN A SQUARE FEEDS: the nearest town by the same rule the fat cross
 * is split by (Chebyshev, ties to the first listed). `worked` says whether
 * the square is inside that town's fat cross, where its souls reach it.
 */
export function fedTownFor(march, x, y) {
  const towns = townsOf(march);
  let best = null, bd = 1e9;
  for (const t of towns) {
    const d = Math.max(Math.abs(t.x - x), Math.abs(t.y - y));
    if (d < bd) { bd = d; best = t; }
  }
  if (!best) return null;
  const adx = Math.abs(x - best.x), ady = Math.abs(y - best.y);
  const worked = adx <= 2 && ady <= 2 && !(adx === 2 && ady === 2);
  return { site: best, name: townName(best), dist: bd, worked };
}

/** The rare tiles of one town's worked ground: [[rare, x, y], …]. */
export function rareTilesFor(march, site, seedKey, arcana) {
  const out = [];
  if (!march || !site || !march.tiles) return out;
  const key = seedKey || rareSeedKeyForMarch(march);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (adx === 2 && ady === 2) continue;
      const x = site.x + dx, y = site.y + dy;
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const fed = fedTownFor(march, x, y);
      if (!fed || fed.site !== site) continue;
      const r = rareAt(key, arcana, march.tiles[y] && march.tiles[y][x], x, y);
      if (r) out.push([r, x, y]);
    }
  }
  return out;
}

/** Counts of the rares a town works: [[id, n], …] for a town row's `rares`. */
export function surveyRares(march, site, seedKey, arcana) {
  const counts = {};
  const pay = {};
  const key = seedKey || rareSeedKeyForMarch(march);
  for (const [r, x, y] of rareTilesFor(march, site, seedKey, arcana)) {
    counts[r.id] = (counts[r.id] | 0) + 1;
    pay[r.id] = (pay[r.id] | 0) + richnessAt(key, x, y).pay;
  }
  return Object.entries(counts).map(([id, n]) => [id, n, pay[id]]);
}

/** The common showings a town works, graded. Not rares: they do not unlock a rare troop. */
export function surveyCommons(march, site, seedKey) {
  const counts = {};
  const pay = {};
  if (!march || !site || !march.tiles) return [];
  const key = seedKey || rareSeedKeyForMarch(march);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
      const x = site.x + dx, y = site.y + dy;
      if (x < 0 || y < 0 || x >= march.w || y >= march.h) continue;
      const fed = fedTownFor(march, x, y);
      if (!fed || fed.site !== site) continue;
      const id = march.tiles[y] && march.tiles[y][x];
      const under = march.roadUnder && march.roadUnder[x + ',' + y];
      const baseId = id === 'road' ? (under || 'plains') : id;
      if (rareAt(key, march.flavor && march.flavor.id, baseId, x, y)) continue;
      const good = commonGoodAt(march, baseId, x, y);
      if (!good) continue;
      counts[good.id] = (counts[good.id] | 0) + 1;
      pay[good.id] = (pay[good.id] | 0) + richnessAt(key, x, y).pay;
    }
  }
  return Object.entries(counts).map(([id, n]) => [id, n, pay[id]]);
}

/**
 * THE SUPPLY LINES of a March: every worked site (mine, harbour, stud,
 * shrine) and every rare tile in a town's ground, joined to the town it
 * feeds. Pure geometry — game.js draws them dotted and moving, the way
 * GalCiv draws a mining starbase's line home. Capped so a rich March
 * stays legible.
 */
export const SUPPLY_SITE_KINDS = { mine: 'a mine', harbor: 'a harbour', harbour: 'a harbour', stable: 'a stud', shrine: 'a shrine' };
export function supplyLines(march, seedKey, arcana) {
  const out = [];
  if (!march || !march.objects) return out;
  const key = seedKey || rareSeedKeyForMarch(march);
  for (const o of march.objects) {
    if (!o || o.gone || !SUPPLY_SITE_KINDS[o.kind]) continue;
    const fed = fedTownFor(march, o.x, o.y);
    if (!fed || fed.dist > 3) continue;
    out.push({ x0: o.x, y0: o.y, x1: fed.site.x, y1: fed.site.y, kind: o.kind, name: SUPPLY_SITE_KINDS[o.kind], town: fed.name, rare: null });
  }
  for (const t of townsOf(march)) {
    for (const [r, x, y] of rareTilesFor(march, t, key, arcana)) {
      out.push({ x0: x, y0: y, x1: t.x, y1: t.y, kind: 'rare', name: r.name, town: townName(t), rare: r.id });
    }
  }
  return out.slice(0, 64);
}

// ---------------------------------------------------------------------------
// THE IMPROVEMENT PROGRESSION. Each improvement is earned by what the town
// PRODUCES (its works' stores, before the sent share) and by the rares in
// its ground. `needs` names production thresholds; `rareTroop` asks for a
// worked rare of a war kind; `unlock` is the advanced troop strength the
// improvement fields (battle.js wing kinds by name). Order is the chain:
// an improvement stands only when everything it requires stands.
// ---------------------------------------------------------------------------
export const IMPROVEMENTS = [
  { id: 'portal',      name: 'Portal',      needs: {},                               unlock: {},             line: 'a low ring that can receive a company' },   // V1163_PORTAL
  { id: 'granary',     name: 'Granary',     needs: { grain: 4 },                    unlock: { levy: 2 },    line: 'a full granary keeps a levy in the field' },
  { id: 'levy-fields', name: 'Levy fields', needs: { grain: 9 },  requires: 'granary',     unlock: { levy: 3 },    line: 'drilled ploughmen, mustered by the field' },
  { id: 'forge',       name: 'Forge',       needs: { iron: 2 },                     unlock: { foot: 2 },    line: 'shod and speared from its own iron' },
  { id: 'siege-works', name: 'Siege works', needs: { iron: 6 },   requires: 'forge', rareTroop: 'warmetal', unlock: { siege: 3 }, line: 'engines framed in star-metal and emberglass' },
  { id: 'stables',     name: 'Stables',     needs: { remounts: 2 },                 unlock: { horse: 2 },   line: 'a remount herd worth the name' },
  { id: 'war-stables', name: 'War stables', needs: { remounts: 5 }, requires: 'stables',    unlock: { horse: 3 },   line: 'chargers bred on the town runs' },
  { id: 'aerie',       name: 'Aerie',       needs: { parchment: 3 }, rareTroop: 'sky',      unlock: { flyers: 2 },  line: 'wings roost where the sky rares show' },
  { id: 'muster-hall', name: 'Muster hall', needs: { parchment: 4 }, coinAtLeast: 8,        unlock: { retinue: 2 }, line: "a standing household on the town's rolls" },
  // v10.81 — the field asked for three things the chain did not make.
  { id: 'mark-loft',   name: 'Mark loft',   needs: { parchment: 2, iron: 1 }, requires: 'forge',       unlock: { shot: 2 },  line: 'quarrels marked for the plane they will be shot across' },
  { id: 'ringwall',    name: 'Ringwall',    needs: { iron: 4 },               requires: 'forge',       unlock: { wall: 3 },  line: 'the town\'s own wall, and the defender stands on it' },
  { id: 'drill-close', name: 'Drill close', needs: { grain: 6 },              requires: 'levy-fields', unlock: { drill: 2 }, line: 'the levy drilled on the close until a rout next door does not take it' },
];
export const IMPROVEMENT_BY_ID = Object.fromEntries(IMPROVEMENTS.map((i) => [i.id, i]));

function rarePairsOf(town) {
  const raw = (town && town.rares) || null;
  if (Array.isArray(raw)) {
    return raw.map((e) => {
      if (!Array.isArray(e)) return [e, 1, null];
      const pay = e.length >= 3 && e[2] != null ? (e[2] | 0) : null;
      return [e[0], e[1] | 0, pay];
    }).filter(([id]) => RARE_BY_ID[id]);
  }
  return null;
}

/**
 * The rare an unsurveyed town trades in, derived from its own key the way
 * its typical ground is derived from its setting — sometimes one, often
 * none, the same for a rival as for a client until a survey replaces it.
 * A deep town never derives a grain rare (the maze grows none).
 */
export function derivedRaresForTown(town) {
  const t = town || {};
  const key = `town:${t.key || t.name || 'unknown'}:${t.setting || 'reach'}:${t.arcana || ''}`;
  const seeded = raresSeededFor(key, t.arcana || null)
    .filter((id) => t.setting !== 'deep' || RARE_BY_ID[id].store !== 'grain');
  if (!seeded.length) return [];
  if ((mix(hashStr(key), 0x9a17, 7) % 100) >= 42) return [];
  const id = seeded[mix(hashStr(key), 31, 7) % seeded.length];
  return [[id, 1]];
}

function unmetFor(imp, stores, coin, rareIds, built) {
  const missing = [];
  if (imp.requires && !built.has(imp.requires)) missing.push(`needs ${IMPROVEMENT_BY_ID[imp.requires].name} first`);
  for (const [k, v] of Object.entries(imp.needs || {})) {
    if (((stores && stores[k]) | 0) < v) missing.push(`${k} ${((stores && stores[k]) | 0)}/${v} a season`);
  }
  if (imp.coinAtLeast && (coin | 0) < imp.coinAtLeast) missing.push(`coin ${coin | 0}/${imp.coinAtLeast} a season`);
  if (imp.rareTroop && ![...rareIds].some((id) => RARE_BY_ID[id] && RARE_BY_ID[id].troop === imp.rareTroop)) {
    missing.push(imp.rareTroop === 'warmetal' ? 'a worked war-metal rare' : 'a worked sky rare');
  }
  return missing;
}

/**
 * ASSESS A TOWN: its rares and what they pay, the improvements its
 * production has earned, the next unlock and what it lacks, and the
 * advanced troop strengths standing improvements field. `works` is
 * townworks.worksOf's result. Pure; country.townYield composes it.
 */
export function assessTown(town, works) {
  const pairs = rarePairsOf(town) || derivedRaresForTown(town);
  const rareStores = { grain: 0, iron: 0, salt: 0, remounts: 0, parchment: 0 };
  let rareCoin = 0;
  const rareIds = new Set();
  for (const [id, n, payNumer] of pairs) {
    const r = RARE_BY_ID[id];
    if (!r || !(n > 0)) continue;
    rareIds.add(id);
    const got = scaledBundle(r.amount, r.coin, n, payNumer);
    if (r.store) rareStores[r.store] += got.store;
    rareCoin += got.coin;
  }
  const commonBits = [];
  for (const row of (town && town.commons) || []) {
    if (!Array.isArray(row)) continue;
    const good = goodById(row[0]);
    const n = row[1] | 0;
    if (!good || !(n > 0)) continue;
    const payNumer = row.length >= 3 && row[2] != null ? (row[2] | 0) : null;
    const got = scaledBundle(good.amount, good.coin, n, payNumer);
    if (good.store) rareStores[good.store] += got.store;
    rareCoin += got.coin;
    commonBits.push(`${good.name}${n > 1 ? ` ×${n}` : ''}${gradeNote(n, payNumer)}`);
  }
  const stores = (works && works.stores) || {};
  const coin = (works && works.coin) | 0;
  // v10.30 — what the town PRODUCES is its works and its rare ground together
  const produced = {};
  for (const k of new Set([...Object.keys(stores), ...Object.keys(rareStores)])) produced[k] = ((stores[k] | 0) + (rareStores[k] | 0));
  const built = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const imp of IMPROVEMENTS) {
      if (built.has(imp.id)) continue;
      if (!unmetFor(imp, produced, coin, rareIds, built).length) { built.add(imp.id); changed = true; }
    }
  }
  if (town && (town.portalYoung || town.portalBroke || town.portalHurt)) built.delete('portal');   // V1163_PORTAL — too new, or the ring was broken
  const troops = { levy: 0, foot: 0, horse: 0, siege: 0, flyers: 0, retinue: 0, shot: 0, wall: 0, drill: 0 };
  for (const id of built) {
    for (const [k, v] of Object.entries(IMPROVEMENT_BY_ID[id].unlock || {})) troops[k] = (troops[k] | 0) + v;
  }
  // v10.81 — a named host stands only when the plane, both rares, the building and the bench meet.
  const companies = companiesStanding({
    arcana: (town && town.arcana) || '',
    tier: town && town.artificer ? (town.artificer.tier | 0) : 0,
    slice: town && town.artificer ? (town.artificer.slice || '') : '',
    built, rareIds,
  });
  let next = null;
  for (const imp of IMPROVEMENTS) {
    if (built.has(imp.id)) continue;
    next = { id: imp.id, name: imp.name, missing: unmetFor(imp, produced, coin, rareIds, built) };
    break;
  }
  const rareLine = pairs.length
    ? pairs.map(([id, n, payNumer]) => `${RARE_BY_ID[id].name}${n > 1 ? ` ×${n}` : ''}${gradeNote(n, payNumer)}`).join(' · ')
    : 'no rare ground worked';
  const builtNames = IMPROVEMENTS.filter((i) => built.has(i.id)).map((i) => i.name);
  return {
    rares: pairs, rareStores, rareCoin, rareLine,
    commonLine: commonBits.join(' · '),
    improvements: [...built], builtNames, next, troops, companies,
    companyLine: companies.map((c) => c.name).join(' · '),
    coinBonus: built.size,
    line: builtNames.length ? `improved: ${builtNames.join(', ')}` : 'unimproved',
    nextLine: next ? `next: ${next.name} (${next.missing.join('; ')})` : 'fully improved',
    troopLine: Object.entries(troops).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(' · '),
    // v9.50 — what this town's forge is proof against: the arcana of every
    // rare it works, when a Forge stands. One rule, client or rival.
    proof: forgeProofTypes([...rareIds].map((id) => RARE_BY_ID[id]), [...built]),
  };
}

/** Sum advanced troop strengths over town assessments (a house's towns). */
export function advancedFromCrafts(crafts, cap = 12) {
  const out = { levy: 0, foot: 0, horse: 0, siege: 0, flyers: 0, retinue: 0, shot: 0, wall: 0, drill: 0 };
  const proof = new Set();
  const companies = [];
  const seenHost = new Set();
  for (const c of crafts || []) {
    if (!c || !c.troops) continue;
    for (const k of Object.keys(out)) out[k] = Math.min(cap, out[k] + (c.troops[k] | 0));
    for (const t of c.proof || []) proof.add(t);   // v9.50 — a house's forged proof
    for (const co of c.companies || []) {
      if (!co || seenHost.has(co.id)) continue;
      seenHost.add(co.id);
      companies.push(co);
    }
  }
  out.proof = [...proof].sort();
  out.companies = companies;
  return out;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // v10.30 — a town that works star-metal and has no iron works still forges from it
  {
    const a = assessTown({ key: 'check:starmetal', rares: [['starmetal', 1]] }, { stores: {}, coin: 0 });
    if (!a.improvements.includes('forge')) problems.push('a town working star-metal (3 iron) raised no Forge: improvements read the works alone');
    const fair = assessTown({ rares: [['starmetal', 1, 2]] }, { stores: {}, coin: 0 });
    const prime = assessTown({ rares: [['starmetal', 1, 5]] }, { stores: {}, coin: 0 });
    if (a.rareStores.iron !== 3 || fair.rareStores.iron !== 3) problems.push('a fair vein no longer pays its listed iron');
    if (!(prime.rareStores.iron > 3)) problems.push('Prime star-metal did not outpay fair');
    const shown = assessTown({ rares: [], commons: [['grain', 1, 5]] }, { stores: {}, coin: 0 });
    if (shown.rareStores.grain !== 5 || shown.commonLine.indexOf('Prime') < 0) problems.push('Prime grain did not pay, or the town line forgot the grade');
    if ((shown.rares || []).some((row) => row && row[0] === 'grain')) problems.push('a common showing was counted as a rare');
  }
  // every rare is well-formed and icon-distinct from its arcana pool-mates
  const seenIcons = new Set();
  for (const r of RARE_RESOURCES) {
    if (!r.id || !r.name || !r.glyph || !r.color || !r.terrains.length) problems.push(`rare ${r.id} is malformed`);
    const icon = `${r.glyph}|${r.color}`;
    if (seenIcons.has(icon)) problems.push(`two rares share the icon ${icon}`);
    seenIcons.add(icon);
    if (r.store && !['grain', 'iron', 'salt', 'remounts', 'parchment'].includes(r.store)) problems.push(`${r.id} pays an unknown store`);
  }
  if (RARE_RESOURCES.length < 10) problems.push('the rare array is not wide');
  // sometimes seeded: across many layouts a given rare comes and goes
  {
    let withStar = 0, layouts = 0;
    for (let s = 1; s <= 40; s++) {
      layouts++;
      if (raresSeededFor(`march:${s}:1:80x50:9`, 'ember').includes('starmetal')) withStar++;
    }
    if (!(withStar > 2 && withStar < layouts - 2)) problems.push(`star-metal seeded in ${withStar}/${layouts} ember layouts (want sometimes)`);
    // deterministic tiles
    const a = rareAt('march:7:1:80x50:9', 'ember', 'mountain', 12, 9);
    const b = rareAt('march:7:1:80x50:9', 'ember', 'mountain', 12, 9);
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('rareAt is not deterministic');
    if (rareAt('march:7:1:80x50:9', 'ember', 'plains', 12, 9)
      && !rareAt('march:7:1:80x50:9', 'ember', 'plains', 12, 9).terrains.includes('plains')) {
      problems.push('a rare showed on ground it does not vein');
    }
  }
  // feeding: nearest town, tie to the first; worked only in its fat cross
  {
    const march = { w: 20, h: 12, tiles: Array.from({ length: 12 }, () => new Array(20).fill('plains')),
      objects: [{ kind: 'city', x: 4, y: 5, name: 'Firstwick' }, { kind: 'city', x: 8, y: 5, name: 'Secondwick' }, { kind: 'mine', x: 6, y: 5 }] };
    const fed = fedTownFor(march, 6, 5);
    if (!fed || fed.name !== 'Firstwick' || !fed.worked) problems.push(`a tied square fed ${fed && fed.name} (want Firstwick, worked)`);
    const far = fedTownFor(march, 18, 5);
    if (!far || far.worked) problems.push('a far square reads as worked ground');
    const lines = supplyLines(march, 'march:test', 'verdure');
    if (!lines.some((l) => l.kind === 'mine' && l.town === 'Firstwick')) problems.push('no supply line from the mine to the town it feeds');
  }
  // the progression: thresholds and chains gate the advanced troops
  {
    const poor = assessTown({ setting: 'reach', rares: [] }, { stores: { grain: 1, iron: 0, salt: 0, remounts: 0, parchment: 0 }, coin: 2 });
    if (poor.improvements.length !== 1 || poor.improvements[0] !== 'portal') problems.push(`a poor town stands improved: ${poor.improvements.join(',')}`);
    if (!poor.next || poor.next.id !== 'granary') problems.push('the granary is not the first unlock');
    const rich = assessTown({ setting: 'reach', rares: [['starmetal', 1], ['skyiron', 1]] },
      { stores: { grain: 12, iron: 8, salt: 2, remounts: 6, parchment: 5 }, coin: 12 });
    for (const id of ['granary', 'levy-fields', 'forge', 'siege-works', 'stables', 'war-stables', 'aerie', 'muster-hall']) {
      if (!rich.improvements.includes(id)) problems.push(`a rich town lacks ${id} (has ${rich.improvements.join(',')})`);
    }
    if (!(rich.troops.siege > 0 && rich.troops.flyers > 0 && rich.troops.horse > 0)) problems.push('advanced troops do not follow the improvements');
    const noRare = assessTown({ setting: 'reach', rares: [] },
      { stores: { grain: 12, iron: 8, salt: 2, remounts: 6, parchment: 5 }, coin: 12 });
    if (noRare.improvements.includes('siege-works') || noRare.improvements.includes('aerie')) {
      problems.push('siege or wings without a worked rare');
    }
    if (!(rich.rareStores.iron > 0)) problems.push('worked rares pay nothing');
    const deep = derivedRaresForTown({ setting: 'deep', arcana: 'verdure', key: 'deep-test' });
    if (deep.some(([id]) => RARE_BY_ID[id].store === 'grain')) problems.push('a deep town derived a grain rare');
    const adv = advancedFromCrafts([rich, rich], 12);
    if (adv.siege !== 6) problems.push(`advanced sum ${adv.siege}, want capped sum 6`);
    if (!(rich.troops.shot > 0 && rich.troops.wall > 0 && rich.troops.drill > 0)) {
      problems.push('the mark loft, ringwall and drill close did not follow the chain');
    }
  }
  // v10.81 — the host is the confluence, not the store.
  {
    const stores = { stores: { grain: 12, iron: 4, salt: 0, remounts: 6, parchment: 4 }, coin: 10 };
    const bench = { tier: 2, slice: 'saddles' };
    const host = assessTown({ arcana: 'verdure', rares: [['heartwood', 1], ['sunhoney', 1]], artificer: bench }, stores);
    if (!host.companies.some((c) => c.id === 'barded-household')) problems.push('verdure did not raise its barded household');
    const ember = assessTown({ arcana: 'ember', rares: [['heartwood', 1], ['sunhoney', 1]], artificer: bench }, stores);
    if (ember.companies.some((c) => c.id === 'barded-household')) problems.push('ember raised a verdure household');
    const one = assessTown({ arcana: 'verdure', rares: [['heartwood', 1]], artificer: bench }, stores);
    if (one.companies.length) problems.push('one rare raised a host');
    const smith = assessTown({ arcana: 'verdure', rares: [['heartwood', 1], ['sunhoney', 1]], artificer: { tier: 3, slice: 'helms' } }, stores);
    if (smith.companies.length) problems.push('helm-smiths raised a barded household');
  }
  // v10.84 — the press uses the name the list already shows
  {
    const seat = { kind: 'town', faction: { name: 'House Hesk' } };
    if (townName(seat) !== 'House Hesk') problems.push('a nameless seat did not wear the house the list shows');
    if (bindTownName(seat) !== 'House Hesk' || seat.name !== 'House Hesk') problems.push('binding a seat invented a second name');
    const kept = { name: 'Hesk Ford', faction: { name: 'House Hesk' } };
    if (bindTownName(kept) !== 'Hesk Ford') problems.push('binding renamed a town that already had one');
    if (/undefined/i.test(bindTownName({}))) problems.push('a nameless town still speaks a hole');
  }
  return problems;
}
