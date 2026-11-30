// ============================================================================
// THE COUNTRY — open land on every plane, and the towns that stand in it. v8.70.
//
// Douglas, 2026-10-12: *"when on regular roguelike planes we haven't yet
// encountered any towns where we can enter them and interact, only just the
// mount-sellers and the outdoor shops. we need to see the ability to acquire
// or visit towns on all the planar types of planes without exception."*
// Then: *"perhaps mix in screen-size areas that are parallel in form to the
// planar reach that are large-scale overland travel areas, so that they are
// mixed with the roguelike mazes"* — *"a small number of towns are truly also
// IN the roguelike parts too"* — *"agricultural is in the open planes and some
// weird niche industries are better suited to be connected to towns in the
// mazes"* — and *"should transit from maze areas into flatlands have some
// kind of nice graduality to it."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// `reach.js` has rolled a TOWN onto about one plane region in five since
// v3.54, and the Atlas has drawn every one of them as ⌂ on the plane's
// lattice. Nothing ever put one in the world. A rider who read the Atlas,
// rode to the square and looked found a cave — the map promised towns on
// the planes for sixty versions and the ground never kept the promise.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// Pure. It decides, once per lattice and deterministically from the seed:
//
//   COUNTRY    which sections of each plane are OPEN COUNTRY (an overland
//              map grown by the March's own generator, `overworld.js`) and
//              which stay MAZE (the cave `world.js` grows). Every plane has
//              open country; how much is the plane's arcanum — the Bloomfield
//              planes are wide, the Unlit ones are mostly rock.
//   TOWNS      every open section carries a town (the lattice's own, or one
//              founded here, additively); a maze section keeps a DEEP town
//              only where the lattice already rolled one, so they stay rare.
//   INDUSTRY   what a town lives by. Open country farms (grain, remounts);
//              a deep town works the plane's strange trade — glass-slag,
//              ice-salt, shade-ink, spore-silk, lattice-brass — and pays in
//              iron, salt, parchment and better coin.
//   YIELD      `townYield` is THE price of a town's season. The player's
//              client towns, the Exchequer's VASSALS rows and the rival
//              houses' regions all read this one function, so the two sides
//              of the Great Game are charged by the same arithmetic (the
//              v4.70 symmetry rule).
//   FRINGE     the graduality. A maze section that borders open country has
//              its walls thinned toward that side; an open section that
//              borders maze roughens toward it. Riding across reads as the
//              caves opening out, broken ground, then the plain.
//
// Nothing here touches a game object. game.js owns the sections, the towns
// and the season; this file owns the rules and their self-check.
// ============================================================================

import { worksOf } from './townworks.js';   // v8.72 — a town works the ground around it
import { artisanSeason } from './artisans.js';   // v8.74 — the artisans have a season
import { hallOf } from './cityhall.js';          // v8.74 — specialists, great persons, governors
import { assessTown } from './towncraft.js';       // v9.38 — rares, earned improvements, advanced troops
import { edgeLift } from './edgepieces.js';        // v11.04 — EDGE PIECES worked onto a town
import { FAR_OPEN, FAR_FARMING, FAR_NICHE } from './farther.js'; // V1181_FARTHER

export const OPEN_BY_ARCANA = { verdure: 4, rime: 3, aether: 3, ember: 2, umbra: 2, ...FAR_OPEN }; // V1181_FARTHER
export const OPEN_DEFAULT = 3;
export const FRINGE_BAND = 14;          // tiles of graduality on each side of a seam

function mix(a, b, c) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ b, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ c, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// INDUSTRY
// ---------------------------------------------------------------------------

/** Open country farms. One per arcanum; the stores are what the fields send. */
export const FARMING = {
  verdure: { id: 'orchard', name: 'orchards and horse-runs', goods: 'fruit and foals', main: 'grain', side: 'remounts' },
  ember:   { id: 'ashmillet', name: 'ash-millet terraces', goods: 'millet and charcoal', main: 'grain', side: 'iron' },
  rime:    { id: 'icebarley', name: 'ice-barley and reindeer runs', goods: 'barley and draught-deer', main: 'grain', side: 'remounts' },
  umbra:   { id: 'lanternfarm', name: 'lantern-mushroom farms', goods: 'caps and lamp-oil', main: 'grain', side: 'parchment' },
  aether:  { id: 'skywheat', name: 'sky-wheat on the node fields', goods: 'wheat and spun light', main: 'grain', side: 'parchment' },
  ...FAR_FARMING, // V1181_FARTHER
};

/** The deep towns' trades: the odd work only the maze makes possible. */
export const NICHE = {
  verdure: { id: 'sporesilk', name: 'spore-silk looms', goods: 'spore-silk', main: 'parchment', side: 'remounts' },
  ember:   { id: 'glassslag', name: 'glass-slag furnaces', goods: 'slag-glass ingots', main: 'iron', side: 'salt' },
  rime:    { id: 'icesalt', name: 'ice-salt pans', goods: 'blue salt', main: 'salt', side: 'iron' },
  umbra:   { id: 'shadeink', name: 'shade-ink grottoes', goods: 'shade-ink', main: 'parchment', side: 'salt' },
  aether:  { id: 'latticebrass', name: 'lattice-brass works', goods: 'lattice-brass', main: 'iron', side: 'parchment' },
  ...FAR_NICHE, // V1181_FARTHER
};

/** The Reach's own towns (the Planar Reach March): market country, mixed. */
export const MARKET = { id: 'market', name: 'a market and its roads', goods: 'tolls and wool', main: 'grain', side: 'parchment' };

/** v9.10 -- A PORT: the fishery and the quay. Food and salt off the water. */
export const PORT = { id: 'port', name: 'the fishery and the quay', goods: 'salt fish', main: 'grain', side: 'salt' };

export function industryFor(setting, arcana) {
  if (setting === 'port') return PORT;
  if (setting === 'deep') return NICHE[arcana] || NICHE.aether;
  if (setting === 'open') return FARMING[arcana] || FARMING.verdure;
  return MARKET;
}

const ZERO = () => ({ grain: 0, iron: 0, salt: 0, remounts: 0, parchment: 0 });

/**
 * THE PRICE OF A TOWN'S SEASON. One function for every town in the game.
 *
 *   open   farms: grain first and plenty of it, a little of the side trade,
 *          modest coin — a farming town feeds a demesne, it does not fill a
 *          strongbox.
 *   deep   the strange trade: its main store in quantity, the side store,
 *          NO grain (the maze eats what the country grows), and the best coin
 *          — rare goods are what a purse is made of.
 *   reach  the Planar Reach's market towns: coin and grain, a little paper.
 *
 * `town` is { setting, arcana, population, ground? }. Population is the
 * town's souls (the census number), never less than one.
 *
 * v8.72 — AND THE TOWN WORKS ITS GROUND (townworks.js): one tile of its fat
 * cross for each soul, best first, and the mine, harbour, stud or shrine on
 * its ground — the surveyed ground when the town has been surveyed, its
 * setting's typical ground otherwise (every rival town on the board). The
 * dues above are the town's own trade; the works are added to them, and
 * `works` rides the result so a page can say which tiles.
 */
export function townYield(town) {
  const t = town || {};
  const setting = t.water === 'port' || t.setting === 'port' ? 'port'
    : t.setting === 'deep' || t.setting === 'open' ? t.setting : 'reach';
  const pop = Math.max(1, (t.population | 0) || 1);
  const ind = industryFor(setting, t.arcana);
  const stores = ZERO();
  let coin = 0;
  if (setting === 'open') {
    coin = Math.ceil(pop / 4);
    stores[ind.main] += 2 + Math.floor(pop / 2);
    stores[ind.side] += Math.floor(pop / 5);
  } else if (setting === 'deep') {
    coin = 1 + Math.ceil(pop / 3);
    stores[ind.main] += 1 + Math.floor(pop / 3);
    stores[ind.side] += Math.floor(pop / 6);
  } else if (setting === 'port') {
    // v9.10 -- the fishery feeds and salts; the quay tolls in coin.
    coin = 1 + Math.ceil(pop / 3);
    stores[ind.main] += 2 + Math.floor(pop / 3);   // fish, counted as food
    stores[ind.side] += Math.floor(pop / 4);       // salt off the pans
  } else {
    coin = Math.ceil(pop / 3);
    stores[ind.main] += Math.floor(pop / 3);
    stores[ind.side] += Math.floor(pop / 8);
  }
  // v8.72 — a town SENDS half of what its works make and keeps the rest (the
  // parcels remit a share by tenure, holding.remitShare; a town is no
  // different). The probe that tuned this: five Reach towns sending their
  // whole works paid ~¤86 a season, enough wages for thirty men.
  // v8.74 — THE HALL: souls set aside as artisans and administrators do not
  // work the land; administrators, a great administrator and an established
  // governor raise the share sent; the artificer's workshop sells its pieces
  // (artisans add to them). A rival's town has none of these and pays exactly
  // as before — the same function, empty hall.
  const hall = hallOf(t, WORKS_SHARE, !!t.artificer);
  const works = worksOf({ setting, population: pop, working: hall.working, ground: t.ground, focus: t.focus });
  coin += Math.floor(works.coin * hall.share);
  for (const k of Object.keys(stores)) stores[k] += Math.floor((works.stores[k] | 0) * hall.share);
  const artisan = t.artificer ? artisanSeason(t.artificer, hall.artisanPieces, hall.share) : null;
  if (artisan) coin += artisan.sent;
  coin += Math.floor(hall.artisanCoin * hall.share);
  stores.parchment += hall.parchment;
  // v9.38 — RARE GROUND AND EARNED IMPROVEMENTS (towncraft.js). The rares a
  // town works pay their store (and coin) at the same sent share as its
  // works; every standing improvement sends a coin of tolls and fees. The
  // assessment itself rides the yield so the city screen, the battle and
  // the ledger all read one town the same way. `worksOf` is untouched, so
  // the Zig works twin's parity is untouched with it.
  const craft = assessTown(t, works);
  coin += Math.floor(craft.rareCoin * hall.share) + craft.coinBonus;
  for (const k of Object.keys(stores)) stores[k] += Math.floor((craft.rareStores[k] | 0) * hall.share);
  // v8.75 — a slanted town's magi send essence; it rides the yield so the
  // bar's projection and tickStores' booking are the same number.
  // v11.04 — EDGE PIECES worked onto this town (edgepieces.js), for every
  // house: a piece's lift is whole (the hall worked it; it is not a share of
  // the works), and it rides the yield so projection and booking agree.
  const edge = edgeLift(t);
  coin += edge.coin;
  for (const [k, v] of Object.entries(edge.stores)) if (k in stores) stores[k] += v;
  return { setting, coin, stores, industry: ind, pop, works, artisan, hall, craft, essence: hall.essence | 0, edge };
}

/** v8.72 — the share of its works a town sends to whoever holds it. */
export const WORKS_SHARE = 0.5;

/**
 * v8.72 — THE SOULS A TOWN IS COUNTED AT, ON ONE SCALE FOR EVERY HOUSE.
 * The board has priced a rival's lattice town at 4 / 10 / 18 souls by its
 * size since v8.30 (sinews.regionIncome); a town the player took was counted
 * from ONE soul and grew a soul every five seasons — while the town itself
 * stood on the March as a walled house town and was drawn, walked into, as a
 * seat. Both sides now stand on this table: a hamlet or chapter house 4, a
 * town 10 (a house's walled town on the March is a town), a seat 18.
 */
export const SOULS_BY_SIZE = { hamlet: 4, chapter: 4, town: 10, seat: 18 };

/** The size a client town stood at when it came over: its lattice town's, or a house town's. */
export function standingSizeOf(row) {
  const r = row || {};
  if (r.size && SOULS_BY_SIZE[r.size]) return r.size;
  if (r.kind === 'city') return 'town';
  return 'hamlet';
}

/** One line for a hover card or a VASSALS row: what the town sends. */
export function yieldLine(y) {
  if (!y) return '';
  const bits = [`¤${y.coin}`];
  for (const k of ['grain', 'iron', 'salt', 'remounts', 'parchment']) if (y.stores[k]) bits.push(`${y.stores[k]} ${k}`);
  return `${bits.join(' · ')} a season (${y.industry.name}${y.works ? `; works ${y.works.worked} of its ground` : ''}${y.artisan ? `; ${y.artisan.craft} ¤${y.artisan.sent}` : ''})`;
}

// ---------------------------------------------------------------------------
// COUNTRY: which sections of a plane are open
// ---------------------------------------------------------------------------

/**
 * Mark every plane region `country: 'open' | 'maze'`, give every open region
 * a town, and tag every plane town with its setting and trade. Mutates the
 * lattice built by `reach.buildReach` and returns a summary per plane.
 * Deterministic: same seed, same country. Additive: no town is removed.
 */
export function assignCountry(map, seed) {
  if (!map || !map.regions) return {};
  const byRealm = new Map();
  for (const r of map.regions.values()) {
    if (r.realm === 'reach') continue;
    if (!byRealm.has(r.realm)) byRealm.set(r.realm, []);
    byRealm.get(r.realm).push(r);
  }
  const summary = {};
  for (const [realm, list] of byRealm) {
    list.sort((a, b) => (a.ry - b.ry) || (a.rx - b.rx));
    const arcana = list[0].arcana;
    const want = Math.min(list.length - 1, OPEN_BY_ARCANA[arcana] || OPEN_DEFAULT);
    const h = hashStr(realm);
    // Grow the open country from one seeded section along the lattice's own
    // links, so the plains of a plane are one country, not scattered rooms.
    const open = new Set();
    const first = list[mix(seed, h, 17) % list.length];
    const frontier = [first];
    open.add(first.id);
    let guard = 0;
    while (open.size < want && guard++ < 200) {
      const cur = frontier[mix(seed, h + guard, 29) % frontier.length];
      const nbrs = (cur.links || []).filter((id) => !open.has(id) && map.regions.has(id));
      if (!nbrs.length) {
        frontier.splice(frontier.indexOf(cur), 1);
        if (!frontier.length) break;
        continue;
      }
      const nid = nbrs[mix(seed, h + guard, 41) % nbrs.length];
      open.add(nid);
      frontier.push(map.regions.get(nid));
    }
    let deep = 0, founded = 0;
    for (const r of list) {
      r.country = open.has(r.id) ? 'open' : 'maze';
      if (r.country === 'open' && !r.town) {
        const roll = mix(seed, h + r.rx * 7 + r.ry * 13, 53) % 100;
        r.town = {
          name: null, holder: null,
          size: roll < 12 ? 'seat' : (roll < 45 ? 'town' : 'chapter'),
          yield: 1 + (roll % 3), regard: 0,
          key: `${r.id}#town`,
          founded: true,                 // v8.70 — stood up by the country, not the v3.54 roll
        };
        founded += 1;
      }
      if (r.town) {
        r.town.setting = r.country === 'open' ? 'open' : 'deep';
        r.town.industry = industryFor(r.town.setting, r.arcana).id;
        if (r.town.setting === 'deep') deep += 1;
      }
    }
    summary[realm] = { open: open.size, maze: list.length - open.size, deep, founded };
  }
  return summary;
}

export function countryOf(map, id) {
  const r = map && map.regions ? map.regions.get(id) : null;
  if (!r) return null;
  if (r.realm === 'reach') {
    // v11.13 — Dwarf Fortress embark integration on the Reach: regions with subterranean descents/labyrinths are embark bastions ('maze'), rolling open plains are settled country ('open')
    if (r.country) return r.country;
    const hasDescent = r.crossings && r.crossings.some((c) => c && c.kind === 'descent');
    return hasDescent ? 'maze' : 'open';
  }
  return r.country || 'maze';
}

export function isOpenCountry(map, id) { return countryOf(map, id) === 'open'; }

/** Which sides of a section face the other kind of ground (the seams). */
export function fringeSides(map, id, neighboursByDir) {
  const here = countryOf(map, id);
  if (!here) return [];
  const nb = neighboursByDir(map, id) || {};
  const out = [];
  for (const dir of ['left', 'right', 'up', 'down']) {
    const other = nb[dir] ? countryOf(map, nb[dir]) : null;
    if (other && other !== here) out.push(dir);
  }
  return out;
}

/** 0..1: how far into the band a tile is (1 at the seam, 0 at the band's end). */
export function fringeWeight(x, y, w, h, sides, band = FRINGE_BAND) {
  let best = 0;
  for (const dir of sides || []) {
    const d = dir === 'left' ? x : dir === 'right' ? (w - 1 - x) : dir === 'up' ? y : (h - 1 - y);
    if (d < band) best = Math.max(best, 1 - d / band);
  }
  return best;
}

/**
 * MAZE SIDE OF A SEAM: the walls thin toward open country. Only ever turns
 * wall into floor (never the reverse), so nothing that was reachable stops
 * being reachable; the outer border ring is left alone except where a gate
 * already cut it. Returns how many tiles were opened.
 */
export function thinCaveFringe(tiles, w, h, sides, rng) {
  if (!sides || !sides.length) return 0;
  const fresh = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== 1) continue;
      const f = fringeWeight(x, y, w, h, sides);
      if (f <= 0) continue;
      if (rng() < f * (0.3 + 0.55 * f)) { tiles[y][x] = 0; fresh.push(y * w + x); }   // ~85% open at the seam, easing to rock
    }
  }
  // v8.72 — AND NEVER A POCKET. An opened tile stays open only if it joins the
  // cave's own floor; one the thinning opened in the middle of the rock is a
  // sealed cell, and the rider's start could land in it. Flood from every tile
  // that was floor before the thinning; whatever fresh tile it does not reach
  // goes back to rock (the RNG stream is already spent, so the rest of the
  // section is exactly as before).
  if (!fresh.length) return 0;
  const isFresh = new Uint8Array(w * h);
  for (const i of fresh) isFresh[i] = 1;
  const seen = new Uint8Array(w * h);
  const q = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (tiles[y][x] === 0 && !isFresh[i]) { seen[i] = 1; q.push(i); }
  }
  while (q.length) {
    const i = q.pop();
    const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (seen[j] || tiles[ny][nx] !== 0) continue;
      seen[j] = 1; q.push(j);
    }
  }
  // v8.74 — a stranded opening is JOINED to the cave, not walled up again
  // (walling cost the graduality in some worlds: the band toward the country
  // came out less open than the far side). From each stranded cell, the
  // shortest way through rock to the cave's floor is carved — inside the
  // border ring — and everything it reaches joins the flood.
  for (const i of fresh) {
    if (seen[i] || tiles[(i / w) | 0][i % w] !== 0) continue;
    const prev = new Int32Array(w * h).fill(-1);
    const vis = new Uint8Array(w * h);
    const q2 = [i]; vis[i] = 1;
    let hit = -1;
    for (let qi = 0; qi < q2.length && hit < 0; qi++) {
      const c = q2[qi];
      const cx = c % w, cy = (c / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
        const j = ny * w + nx;
        if (vis[j]) continue;
        vis[j] = 1; prev[j] = c;
        if (seen[j]) { hit = j; break; }
        q2.push(j);
      }
    }
    if (hit < 0) { tiles[(i / w) | 0][i % w] = 1; continue; }   // no cave to join at all: rock
    for (let c = prev[hit]; c >= 0; c = prev[c]) {
      tiles[(c / w) | 0][c % w] = 0;
      if (c === i) break;
    }
    // the joined pocket and the corridor are cave now
    const q3 = [i]; seen[i] = 1;
    while (q3.length) {
      const c = q3.pop();
      const cx = c % w, cy = (c / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (seen[j] || tiles[ny][nx] !== 0) continue;
        seen[j] = 1; q3.push(j);
      }
    }
  }
  let opened = 0;
  for (const i of fresh) if (tiles[(i / w) | 0][i % w] === 0) opened++;
  return opened;
}

/**
 * OPEN SIDE OF A SEAM: the country roughens toward the maze. Plains and
 * scrub become hills, wood and scree-scrub — all PASSABLE terrain, so a gate
 * can never be walled off by the roughening. Roads are kept.
 */
export function roughenCountryFringe(tiles, w, h, sides, rng) {
  if (!sides || !sides.length) return 0;
  let changed = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = tiles[y][x];
      if (t !== 'plains' && t !== 'scrub' && t !== 'sand') continue;
      const f = fringeWeight(x, y, w, h, sides);
      if (f <= 0) continue;
      const r = rng();
      if (r < f * 0.55) { tiles[y][x] = 'hills'; changed++; }
      else if (r < f * 0.8) { tiles[y][x] = 'forest'; changed++; }
      else if (r < f * 0.95) { tiles[y][x] = 'scrub'; changed++; }
    }
  }
  return changed;
}

/** A section's seed for its open-country map: stable per run and per region. */
export function countrySeed(runSeed, id) {
  return mix(runSeed >>> 0, hashStr(String(id)), 0x0c0) >>> 0;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // A synthetic lattice: three planes of 3x3, each fully linked on the torus.
  const regions = new Map();
  const planes = [['p_verdure', 'verdure'], ['p_ember', 'ember'], ['p_umbra', 'umbra']];
  for (const [realm, arcana] of planes) {
    for (let ry = 0; ry < 3; ry++) {
      for (let rx = 0; rx < 3; rx++) {
        const id = `${realm}:${rx},${ry}`;
        const links = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) =>
          `${realm}:${(rx + dx + 3) % 3},${(ry + dy + 3) % 3}`);
        regions.set(id, { id, realm, rx, ry, arcana, links, town: (rx === 2 && ry === 2) ? { size: 'town' } : null });
      }
    }
  }
  regions.set('reach:0,0', { id: 'reach:0,0', realm: 'reach', rx: 0, ry: 0, links: [] });
  const map = { regions };
  const s1 = assignCountry(map, 1234);
  const snap = [...regions.values()].map((r) => `${r.id}=${r.country || '-'}:${r.town ? r.town.setting : '-'}`).join('|');
  // Deterministic.
  const regions2 = new Map([...regions.entries()].map(([k, v]) => [k, Object.assign({}, v, { country: undefined, town: (v.rx === 2 && v.ry === 2 && v.realm !== 'reach') ? { size: 'town' } : null })]));
  assignCountry({ regions: regions2 }, 1234);
  const snap2 = [...regions2.values()].map((r) => `${r.id}=${r.country || '-'}:${r.town ? r.town.setting : '-'}`).join('|');
  if (snap !== snap2) problems.push('country is not deterministic for a seed');
  for (const [realm, arcana] of planes) {
    const s = s1[realm];
    if (!s) { problems.push(`${realm}: no summary`); continue; }
    if (s.open !== (OPEN_BY_ARCANA[arcana] || OPEN_DEFAULT)) problems.push(`${realm}: ${s.open} open sections, wanted ${OPEN_BY_ARCANA[arcana]}`);
    if (s.maze < 1) problems.push(`${realm}: no maze left`);
    const list = [...regions.values()].filter((r) => r.realm === realm);
    if (list.some((r) => r.country === 'open' && !r.town)) problems.push(`${realm}: an open section without a town`);
    if (list.filter((r) => r.town && r.town.setting === 'deep').length > 1) problems.push(`${realm}: deep towns were added (they must stay rare)`);
    // The open country is one piece.
    const open = list.filter((r) => r.country === 'open');
    const seen = new Set([open[0].id]);
    const q = [open[0]];
    while (q.length) {
      const c = q.pop();
      for (const n of c.links) {
        const nr = regions.get(n);
        if (nr && nr.country === 'open' && !seen.has(n)) { seen.add(n); q.push(nr); }
      }
    }
    if (seen.size !== open.length) problems.push(`${realm}: the open country is in pieces`);
  }
  if (regions.get('reach:0,0').country) problems.push('a Reach region was given a country');
  // Yield: open farms, deep trades, the same arithmetic for anybody.
  const open = townYield({ setting: 'open', arcana: 'verdure', population: 12 });
  const deep = townYield({ setting: 'deep', arcana: 'ember', population: 12 });
  const reach = townYield({ setting: null, arcana: null, population: 12 });
  if (!(open.stores.grain > deep.stores.grain)) problems.push('an open town does not out-farm a deep one');
  if (deep.stores.grain !== 0) problems.push('a deep town grows grain');
  if (!(deep.stores.iron > 0)) problems.push('the glass-slag furnaces make no iron');
  if (!(deep.coin > open.coin)) problems.push('the strange trade does not out-earn the farm');
  if (!(reach.coin > 0)) problems.push('a Reach town pays nothing');
  if (JSON.stringify(townYield({ setting: 'open', arcana: 'rime', population: 7 }))
      !== JSON.stringify(townYield({ setting: 'open', arcana: 'rime', population: 7 }))) problems.push('yield is not a pure function');
  if (townYield({ setting: 'open', arcana: 'verdure', population: 0 }).pop !== 1) problems.push('a town of nobody is not counted as one soul');
  for (const a of Object.keys(OPEN_BY_ARCANA)) {
    if (!FARMING[a] || !NICHE[a]) problems.push(`arcanum ${a} has no farming or no trade`);
  }
  if (!yieldLine(open).includes('grain')) problems.push('the yield line does not name the grain');
  // Fringe: weights and the two carving passes.
  if (fringeWeight(0, 10, 50, 40, ['left']) !== 1) problems.push('the seam tile is not full weight');
  {
    // v8.72 — the thinning never leaves a pocket: every opened tile joins the cave's floor
    const W = 50, H = 40;
    const t = Array.from({ length: H }, () => new Array(W).fill(1));
    for (let x = 20; x < 45; x++) t[20][x] = 0;               // one corridor, far from the left seam
    let rs = 99;
    const r = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
    thinCaveFringe(t, W, H, ['left'], r);
    const seen = new Set(['20,20']); const q = [[20, 20]];
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(`${nx},${ny}`) || t[ny][nx] !== 0) continue; seen.add(`${nx},${ny}`); q.push([nx, ny]); } }
    let floor = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y][x] === 0) floor++;
    if (floor !== seen.size) problems.push(`the fringe left ${floor - seen.size} floor tile(s) in sealed pockets`);
  }
  if (fringeWeight(30, 10, 50, 40, ['left']) !== 0) problems.push('the band reaches past its width');
  let n = 7;
  const rng = () => { n = (n * 1103515245 + 12345) >>> 0; return (n >>> 8) / 16777216; };
  const W = 40, H = 30;
  const cave = Array.from({ length: H }, () => new Array(W).fill(1));
  for (let x = 2; x < W - 1; x++) cave[15][x] = 0;   // v8.72 — a cave has floor for the thinning to join
  const before = cave.flat().filter((v) => v === 0).length;
  const opened = thinCaveFringe(cave, W, H, ['right'], rng);
  if (!(opened > 0)) problems.push('the cave fringe opened nothing');
  if (cave.some((row) => row[0] === 0)) problems.push('the cave fringe opened the wrong side');
  if (cave[0].some((v) => v === 0) || cave[H - 1].some((v) => v === 0)) problems.push('the cave fringe broke the border ring');
  if (cave.flat().filter((v) => v === 0).length < before) problems.push('the cave fringe closed a floor');
  const land = Array.from({ length: H }, () => new Array(W).fill('plains'));
  land[5][38] = 'road';
  roughenCountryFringe(land, W, H, ['right'], rng);
  if (land[5][38] !== 'road') problems.push('the country fringe broke a road');
  if (land.flat().some((t) => t === 'mountain' || t === 'water')) problems.push('the country fringe made impassable ground');
  if (!land.some((row) => row[W - 1] !== 'plains')) problems.push('the country fringe did not roughen the seam');
  if (fringeSides(map, 'reach:0,0', () => ({})).length) problems.push('a Reach region has fringe sides');
  if (countrySeed(5, 'a:0,0') === countrySeed(5, 'a:1,0')) problems.push('two sections share a seed');
  return problems;
}
