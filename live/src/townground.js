// ============================================================================
// TOWN GROUND — a town wears the section it stands in. v8.30.
//
// Douglas, 2026-09-19: *"make the towns' internal layouts, when the player is
// walking around them, vary the way the particular section of the planar
// reach's biome characteristics differ as to resources and different terrain
// … maybe a town is slanted to a particular profession like Bard or
// Magic-user … multiple developmental tiers of each."*
//
// ── WHAT THIS READS ───────────────────────────────────────────────────────
// The section's CENSUS (holding.js / sinews.js: the same ground the economy
// pays on) — its dominant kind of ground, its seams, and the plane's arcana.
//
// ── WHAT IT CHANGES ───────────────────────────────────────────────────────
//   THE FORM     stony ground favours the close casbah and the bastion; wet
//                ground the water forms; open turf the one street and the
//                grid; glass and brass the wheel. A tilt on `formFor`, never
//                an override of a water town.
//   THE INK      street, plaza, garden and wall tints from the ground: turf
//                towns are green at the verges, slag towns are rust and
//                soot, ice towns are pale, marsh towns are reed-brown, glass
//                towns are brass and bottle.
//   THE WORKS    trade-yard marks laid on the plaza and the streets — ore
//                heaps and a forge glow on bedrock, reed stacks and fish
//                racks on the marsh, pens and hayricks on turf, kilns on
//                ash, salt pans on the flats, a lens-works on glass — each a
//                CP437 glyph with its ink, so the yard reads at a glance.
//   THE MARKET   what the town's stalls lean to (holding.js GOODS of the
//                ground), for the market pages that read `plan.market`.
//   THE SLANT    a town leans to a PROFESSION with a TIER (see PROFESSIONS
//                below): the data is here and on the plan; the halls that
//                use it (a bardic college's songs, a magus tower's spells,
//                a cavalier school's drills) are ROADMAPPED — see the Aura
//                breadcrumb, §Towns of a profession.
// Pure; town.js and the painter call in.
// ============================================================================

import { GOODS, LITH_YIELD } from './holding.js';

/** The dominant kind of ground in a census, by share. */
export function dominantOf(census) {
  if (!census || !census.liths || !census.open) return 'sward';
  let best = 'sward', n = -1;
  for (const [id, c] of Object.entries(census.liths)) if (c > n) { best = id; n = c; }
  return best;
}

/** What each kind of ground does to a town. */
export const GROUND_TOWN = {
  sward:   { forms: ['main', 'grid'],      street: '#2c3128', plaza: '#3c4436', garden: '#3f6a3a', wall: '#6a5a44', works: [{ glyph: 'π', ink: '#c9a86a', name: 'a pen' }, { glyph: 'Ω', ink: '#d8c88a', name: 'a hayrick' }, { glyph: '♠', ink: '#7fa860', name: 'an orchard tree' }] },
  soil:    { forms: ['main', 'grid'],      street: '#2f2a22', plaza: '#403a2e', garden: '#4a6a3a', wall: '#6a5a44', works: [{ glyph: '≡', ink: '#d8c88a', name: 'a threshing floor' }, { glyph: 'Ω', ink: '#d8c88a', name: 'a hayrick' }] },
  stone:   { forms: ['casbah', 'bastion', 'grid'], street: '#2e2e30', plaza: '#3f3f42', garden: '#3a4a3a', wall: '#7a7a72', works: [{ glyph: '▲', ink: '#9fb0c0', name: 'an ore heap' }, { glyph: '¶', ink: '#ff8a3c', name: 'a forge' }, { glyph: '■', ink: '#8a8a82', name: 'cut stone' }] },
  scree:   { forms: ['casbah', 'brick'],   street: '#30302c', plaza: '#42423c', garden: '#3a4a3a', wall: '#7a7268', works: [{ glyph: '∙', ink: '#9fb0c0', name: 'a rubble yard' }, { glyph: '¶', ink: '#ff8a3c', name: 'a forge' }] },
  crag:    { forms: ['bastion', 'casbah'], street: '#2a2a2e', plaza: '#3a3a40', garden: '#3a4a3a', wall: '#7a7a72', works: [{ glyph: '▲', ink: '#9fb0c0', name: 'an ore heap' }] },
  marsh:   { forms: ['main', 'brick'],     street: '#2a2e24', plaza: '#383e30', garden: '#4a5a30', wall: '#5a5a3a', works: [{ glyph: '‼', ink: '#a8b870', name: 'a reed stack' }, { glyph: '≡', ink: '#8fb0c0', name: 'a fish rack' }, { glyph: '~', ink: '#6f8a6a', name: 'a peat cut' }] },
  water:   { forms: ['main', 'ring'],      street: '#26303a', plaza: '#34404c', garden: '#3a5a4a', wall: '#5a6a74', works: [{ glyph: '≡', ink: '#8fb0c0', name: 'a fish rack' }, { glyph: '╧', ink: '#8a6a44', name: 'a boat on trestles' }, { glyph: '◊', ink: '#e6eef4', name: 'a salt pan' }] },
  ice:     { forms: ['casbah', 'ring'],    street: '#2e343c', plaza: '#404852', garden: '#3a4a52', wall: '#8a98a8', works: [{ glyph: '◊', ink: '#e9f4ff', name: 'an ice store' }, { glyph: '≡', ink: '#8fb0c0', name: 'a fish rack' }] },
  thinice: { forms: ['ring'],              street: '#2e343c', plaza: '#404852', garden: '#3a4a52', wall: '#8a98a8', works: [{ glyph: '◊', ink: '#e9f4ff', name: 'an ice store' }] },
  ash:     { forms: ['casbah', 'brick'],   street: '#2e2622', plaza: '#40322c', garden: '#4a3a2a', wall: '#6a4a3a', works: [{ glyph: '¶', ink: '#ff8a3c', name: 'a kiln' }, { glyph: '▒', ink: '#c98f6a', name: 'a cinder heap' }, { glyph: '◘', ink: '#ffb060', name: 'a glassworks' }] },
  salt:    { forms: ['grid', 'ring'],      street: '#34322c', plaza: '#48453c', garden: '#4a4a3a', wall: '#8a8272', works: [{ glyph: '◊', ink: '#e6eef4', name: 'a salt pan' }, { glyph: '≡', ink: '#e6eef4', name: 'a salt store' }] },
  glass:   { forms: ['radial', 'cross'],   street: '#2c2a22', plaza: '#403c2c', garden: '#3a4a3a', wall: '#8a7a40', works: [{ glyph: '◘', ink: '#ffe08a', name: 'a lens-works' }, { glyph: '╬', ink: '#c8a94a', name: 'a brass lattice' }] },
  road:    { forms: ['cross', 'main'],     street: '#33302a', plaza: '#46423a', garden: '#3f5a3a', wall: '#6a5a44', works: [{ glyph: '†', ink: '#c9a86a', name: 'a waystone' }, { glyph: '╤', ink: '#8a6a44', name: 'a toll bar' }] },
  bridge:  { forms: ['cross', 'main'],     street: '#33302a', plaza: '#46423a', garden: '#3f5a3a', wall: '#6a5a44', works: [{ glyph: '╤', ink: '#8a6a44', name: 'a toll bar' }] },
};

/**
 * THE PROFESSIONS a town may lean to, with their tiers. The slant is rolled
 * here and carried on the plan; what each hall DOES at each tier is the
 * roadmapped work (Aura breadcrumb §Towns of a profession). The magic
 * systems are the game's own: the five arcana schools for the non-cavalier
 * magic-users, the Code for the cavaliers.
 */
export const PROFESSIONS = [
  { id: 'cavalier',  name: 'a cavalier school',   tiers: ['a riding yard', 'a tilt-yard', 'a chapter house', 'a college of the Code'] },
  { id: 'bard',      name: 'a bardic town',       tiers: ['a tavern stage', 'a skald hall', 'a college of song', 'the Eisteddfod'] },
  { id: 'verdure',   name: 'a green-mage town',   tiers: ['a hedge-wizard', 'a root cellar of lore', 'a green tower', 'the Bloom Conclave'] },
  { id: 'ember',     name: 'an ember-mage town',  tiers: ['a fire-hedge', 'a kiln school', 'an ember tower', 'the Cinder Synod'] },
  { id: 'rime',      name: 'a rime-mage town',    tiers: ['a frost-hedge', 'an ice library', 'a rime tower', 'the Still Council'] },
  { id: 'umbra',     name: 'a shadow-mage town',  tiers: ['a dusk-hedge', 'a hushed school', 'an umbral tower', 'the Unlit Chapter'] },
  { id: 'aether',    name: 'a brass-mage town',   tiers: ['a node-hedge', 'a lattice school', 'an aether tower', 'the Node Assembly'] },
  { id: 'chirurgy',  name: 'a chirurgeons\' town', tiers: ['a barber', 'a hedge-hospital', 'a guild infirmary', 'the Physicians\' Hall'] },
  { id: 'smith',     name: 'a smiths\' town',     tiers: ['a village smithy', 'an armoury row', 'a master forge', 'the Artificers\' Guild'] },
];

function mix(seed, a, b) {
  let x = (seed >>> 0) ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** Roll the town's profession and its tier (0..3) from its seed, size and arcana. */
export function slantOf(seed, size, arcana) {
  const r = mix(seed, 3, 9) % 100;
  if (r < 40) return null;                       // most towns are just towns
  const pool = PROFESSIONS.filter((p) => !['verdure', 'ember', 'rime', 'umbra', 'aether'].includes(p.id) || p.id === arcana || mix(seed, 5, 5) % 4 === 0);
  const prof = pool[mix(seed, 7, 11) % pool.length];
  const sizeRank = { hamlet: 0, village: 0, town: 1, city: 2, seat: 3, capital: 3 }[size] || 0;
  const tier = Math.min(3, Math.max(0, sizeRank + (mix(seed, 13, 17) % 3) - 1));
  return { id: prof.id, name: prof.name, tier, tierName: prof.tiers[tier] };
}

/** The ground's reading of a town: form families, inks, works, market, slant. */
export function townGround(census, seed, size, arcana) {
  const dom = dominantOf(census);
  const T = GROUND_TOWN[dom] || GROUND_TOWN.sward;
  const goods = [];
  for (const [id, n] of Object.entries((census && census.liths) || {})) {
    const row = LITH_YIELD[id];
    if (row && row.good && GOODS[row.good]) goods.push({ id: row.good, share: n / Math.max(1, census.open), worth: GOODS[row.good].worth });
  }
  goods.sort((a, b) => b.share - a.share);
  return {
    dominant: dom, forms: T.forms,
    ink: { street: T.street, plaza: T.plaza, garden: T.garden, wall: T.wall },
    works: T.works, market: goods.slice(0, 4),
    slant: slantOf(seed, size, arcana),
  };
}

/** Lay the works on a plan's open tiles. Deterministic; returns the marks. */
export function layWorks(plan, ground, seed, TILE) {
  const out = [];
  if (!plan || !ground || !ground.works || !ground.works.length) return out;
  const open = [];
  for (let y = 1; y < plan.h - 1; y++) {
    for (let x = 1; x < plan.w - 1; x++) {
      const t = plan.tiles[y][x];
      if (t === TILE.plaza || t === TILE.garden) open.push([x, y, t]);
    }
  }
  const n = Math.min(open.length, Math.max(3, Math.round(open.length * 0.12)));
  for (let i = 0; i < n; i++) {
    const at = open[mix(seed, i, 31) % open.length];
    if (out.some((w) => w.x === at[0] && w.y === at[1])) continue;
    const w = ground.works[mix(seed, i, 37) % ground.works.length];
    out.push({ x: at[0], y: at[1], glyph: w.glyph, ink: w.ink, name: w.name });
  }
  return out;
}

export function groundLineOf(ground) {
  if (!ground) return '';
  const bits = [`${ground.dominant} ground`];
  if (ground.market.length) bits.push(`trades in ${ground.market.slice(0, 2).map((g) => g.id).join(' and ')}`);
  if (ground.slant) bits.push(`${ground.slant.name}: ${ground.slant.tierName}`);
  return bits.join(' · ');
}

/**
 * v10.76 — NPC SCHEDULES & DAY/NIGHT ROUTINES (Ultima / Cartridge survey).
 * Townsfolk follow time-of-day routines:
 *   day (dawn/noon/afternoon): working artisans, merchants at stalls, scholars in libraries.
 *   night (dusk/night): night watchmen patrolling walls with lanterns, taverners, warm braziers.
 */
export const TOWN_SCHEDULE = {
  DAY: 'day',
  NIGHT: 'night',
};

export function townTimeOfDay(turn = 0) {
  const t = (turn | 0) % 40;
  return (t >= 10 && t < 30) ? TOWN_SCHEDULE.DAY : TOWN_SCHEDULE.NIGHT;
}

export function generateTownFolk(plan, seed = 1, turn = 0) {
  if (!plan || !plan.w || !plan.h) return [];
  const time = townTimeOfDay(turn);
  const isNight = time === TOWN_SCHEDULE.NIGHT;
  const folk = [];
  const openTiles = [];
  for (let y = 1; y < plan.h - 1; y++) {
    for (let x = 1; x < plan.w - 1; x++) {
      const t = plan.tiles[y][x];
      if (t === 1 || t === 2 || t === 7) openTiles.push({ x, y, t });
    }
  }
  if (!openTiles.length) return folk;

  let idx = 0;
  for (const b of (plan.buildings || [])) {
    if (b.door) {
      const dx = b.door.x, dy = b.door.y;
      const spot = openTiles.find((p) => (Math.abs(p.x - dx) <= 1 && Math.abs(p.y - dy) <= 1) && !(p.x === dx && p.y === dy));
      if (spot && !folk.some((f) => f.x === spot.x && f.y === spot.y)) {
        const calling = isNight
          ? (b.service === 'tavern' || b.service === 'inn' ? 'patron' : 'attendant')
          : (b.service === 'forge' ? 'smith' : b.service === 'market' ? 'trader' : b.service === 'guild' ? 'artisan' : 'servant');
        folk.push({
          id: `folk_${idx++}`,
          x: spot.x, y: spot.y,
          homeX: spot.x, homeY: spot.y,
          service: b.service,
          calling,
          glyph: isNight ? (b.service === 'tavern' ? '!' : 'p') : (b.service === 'forge' ? '&' : 'p'),
          color: isNight ? '#c9a86a' : (b.color || '#9fb0c0'),
          schedule: time,
          say: isNight
            ? (b.service === 'tavern' ? 'The tavern fire is warm against the chill.' : 'The shutters are barred for the night.')
            : (b.service === 'forge' ? 'Work the bellows! The iron yields to hammer and coal.' : `Welcome to ${b.name}. Step through the door.`),
        });
      }
    }
  }

  const patrolCount = Math.max(2, Math.min(6, Math.floor(openTiles.length / 40)));
  for (let i = 0; i < patrolCount; i++) {
    const p = openTiles[(mix(seed, i + 17, 43) >>> 0) % openTiles.length];
    if (p && !folk.some((f) => f.x === p.x && f.y === p.y)) {
      if (isNight) {
        folk.push({
          id: `folk_${idx++}`,
          x: p.x, y: p.y,
          homeX: p.x, homeY: p.y,
          calling: 'night watchman',
          glyph: '§',
          color: '#ffd76a',
          schedule: time,
          say: 'All is quiet under the town wall. Lantern oil burns steady.',
        });
      } else {
        folk.push({
          id: `folk_${idx++}`,
          x: p.x, y: p.y,
          calling: 'town citizen',
          glyph: 'p',
          color: '#9fb0c0',
          schedule: time,
          say: 'A fair day inside the charter. Travel well, rider.',
        });
      }
    }
  }
  return folk;
}

export function townFolkTick(folk = [], plan = null, seed = 1) {
  if (!folk || !folk.length || !plan || !plan.tiles) return;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < folk.length; i++) {
    const f = folk[i];
    if (f.calling === 'night watchman' || f.calling === 'town citizen') {
      const step = mix(seed, i, f.x * 7 + f.y * 13) % 4;
      const [dx, dy] = D[step];
      const nx = f.x + dx, ny = f.y + dy;
      if (nx > 0 && nx < plan.w - 1 && ny > 0 && ny < plan.h - 1) {
        const t = plan.tiles[ny][nx];
        if ((t === 1 || t === 2 || t === 7) && !folk.some((other) => other !== f && other.x === nx && other.y === ny)) {
          if (Math.abs(nx - f.homeX) <= 4 && Math.abs(ny - f.homeY) <= 4) {
            f.x = nx;
            f.y = ny;
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const stony = { liths: { stone: 70, sward: 30 }, open: 100 };
  const g = townGround(stony, 11, 'town', 'ember');
  if (g.dominant !== 'stone' || !g.forms.includes('casbah')) problems.push('stony ground wants the casbah');
  if (!g.market.length || g.market[0].id !== 'ore') problems.push('a stone town trades ore');
  const wet = townGround({ liths: { marsh: 60, water: 40 }, open: 100 }, 5, 'village', 'verdure');
  if (!wet.works.some((w) => /reed|fish|peat/.test(w.name))) problems.push('a marsh town has reed and fish works');
  const plan = { w: 12, h: 10, tiles: Array.from({ length: 10 }, (_, y) => Array.from({ length: 12 }, (_, x) => (y > 2 && y < 7 && x > 2 && x < 9) ? 2 : 1)) };
  const marks = layWorks(plan, g, 3, { plaza: 2, garden: 7 });
  if (marks.length < 3) problems.push('no works laid');
  if (marks.some((m) => plan.tiles[m.y][m.x] !== 2)) problems.push('works only on open ground');
  const slants = new Set(); let none = 0;
  for (let s = 0; s < 200; s++) { const sl = slantOf(s * 7 + 1, 'city', 'rime'); if (!sl) none++; else slants.add(sl.id); }
  if (!(none > 40 && none < 140)) problems.push(`slant odds ${none}/200 towns plain`);
  if (slants.size < 5) problems.push('too few professions seen');
  if (!PROFESSIONS.every((p) => p.tiers.length === 4)) problems.push('four tiers each');
  if (!groundLineOf(g)) problems.push('ground line');
  const d = townTimeOfDay(15), n = townTimeOfDay(35);
  if (d !== TOWN_SCHEDULE.DAY || n !== TOWN_SCHEDULE.NIGHT) problems.push('townTimeOfDay');
  const tf = generateTownFolk(plan, 5, 12);
  if (!tf || tf.length < 2) problems.push('generateTownFolk');
  townFolkTick(tf, plan, 9);
  return problems;
}
