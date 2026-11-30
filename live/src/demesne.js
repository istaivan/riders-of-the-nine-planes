// ============================================================================
// THE DEMESNE — the land held directly, and what it becomes. v8.50.
//
// Douglas, 2026-09-20 (the brief to Aura): *"mid-to-late game closer toward
// making it to Emperor, the stuff about holding many parcels and sometimes an
// entire plane of existence, and what it means to hold parcels on the
// roguelike planes with towns actually growing in size over time and all that
// this implies."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// A holding is one estate on one plane: a parcel at first, and every conquest
// folded into it another parcel of the nine (`ascent.parcelsOfHolding`). Its
// people were DERIVED — `dominion.populationOf` read strength, garrison and
// seasons and produced a number that could not be watched going up, only
// re-read. The March's own towns grew (`town.townPopulation`, by age), but a
// plane you held eight-ninths of grew them no faster than one you held none
// of. A whole plane paid the Stanchiar's premium and said one line a season.
// Nothing on the bar showed the planes as a list, nor who else stood on them.
//
// ── WHAT THIS MODULE IS ───────────────────────────────────────────────────
// Pure. Civ 1's food box, made a HEARTH: every season a settlement earns
// points (fed, its own ground feeds it, a garrison to settle behind, the peace
// of a closed plane) or loses them (grain short, unrest, cut off); when the
// hearth fills a soul is added; when it empties one leaves. Six tiers, and the
// upper ones are GATED BY THE PLANE — a burgh needs a third of its plane
// around it, a city stands only on a plane you have closed. That is the whole
// implication of the parcels asked for, said as a rule the player can read:
// close the plane, and the town becomes a city; lose the parcels, and it will
// not. Nothing here moves people. game.js owns the holdings and calls
// `applyGrowth` once a season; this file owns the arithmetic, the words, the
// columns, the hover and the plate's rows.
//
//   PLANES     one row per plane you stand on: parcels of nine, the share,
//              whether it is whole, what it tithes, the garrison, the client
//              towns, the souls and their tier, unrest, and what CLOSING it
//              would take and give.
//   TOWNS      every settlement of yours: tier, souls, the hearth (n of m),
//              what the last season did to it and why, what holds it at its
//              tier. The client towns, listed as what they are.
//   CENSUS     the record: every soul gained or lost, every tier crossed,
//              season by season (capped, saved).
//   FRONTIER   every rival house with ground on a plane of yours, how much,
//              and whether taking it closes the plane — the conquest list
//              read as a road to the Stanchiar and the Marcher.
// ============================================================================

import { STORES, populationOf, derivedPopulation } from './dominion.js';
import { parcelsOfHolding, capacityOfHolding, planeTithe } from './ascent.js';

/** The sub-tabs of the plate, in bar order. `key` is the hotkey while it is open. */
export const TABS = [
  { id: 'planes',   label: 'PLANES',   key: '1', note: 'Every plane you stand on: how much is yours, what it tithes, and what closing it would mean.' },
  { id: 'towns',    label: 'TOWNS',    key: '2', note: 'Every settlement of yours: its tier, its souls, its hearth, and what holds it where it is.' },
  { id: 'census',   label: 'CENSUS',   key: '3', note: 'The seasons\' record of souls gained and lost, place by place.' },
  { id: 'frontier', label: 'FRONTIER', key: '4', note: 'Who else stands on your planes, and what taking their ground would close.' },
];

// ---------------------------------------------------------------------------
// THE TIERS — and the gates between them
// ---------------------------------------------------------------------------

/**
 * Six tiers by souls. `cap` is the garrison a place of that size can quarter
 * (tickStores grows a garrison no further); `works` is what it adds to the
 * Public Works pool a season; `need` is the hearth it must fill for one soul.
 * At the best a season gives (four points) a steading is a city in ~42
 * seasons; at what a real run gives (two or three) it is a long reign's work.
 */
export const TIERS = [
  { id: 'steading', name: 'a steading', min: 1,  cap: 40,  works: 0, need: 3 },
  { id: 'hamlet',   name: 'a hamlet',   min: 4,  cap: 80,  works: 0, need: 4 },
  { id: 'village',  name: 'a village',  min: 8,  cap: 120, works: 0, need: 5 },
  { id: 'town',     name: 'a town',     min: 13, cap: 160, works: 1, need: 6 },
  { id: 'burgh',    name: 'a burgh',    min: 20, cap: 200, works: 2, need: 8 },
  { id: 'city',     name: 'a city',     min: 30, cap: 220, works: 3, need: 10 },
];

export function tierOf(pop) {
  const n = Math.max(1, pop | 0);
  let t = TIERS[0];
  for (const x of TIERS) if (n >= x.min) t = x;
  return t;
}

export function nextTier(tier) {
  const i = TIERS.indexOf(tier);
  return i >= 0 && i + 1 < TIERS.length ? TIERS[i + 1] : null;
}

export function tierWord(h) { return tierOf(populationOf(h)).name; }

/**
 * THE GATE. What a settlement needs before it may grow past its tier. This is
 * where holding parcels MEANS something: the upper tiers are the plane's.
 *   steading → hamlet   nothing; people come
 *   hamlet → village    a garrison to settle behind, or the seat itself
 *   village → town      a trade (an artificer), a client town on the plane,
 *                       or a garrison of twenty
 *   town → burgh        a third of the plane (3 parcels of 9) around it
 *   burgh → city        the WHOLE plane — a city stands only on closed ground
 * `ctx`: { parcels, garrison, clients, artificer, seat }.
 */
export function gateFor(tier, ctx = {}) { // V1131_GEOMETRY
  const capacity = ctx.capacity || 9;
  const id = tier && tier.id;
  const parcels = ctx.parcels | 0, garrison = ctx.garrison | 0, clients = ctx.clients | 0;
  if (id === 'steading') return { open: true, why: '' };
  if (id === 'hamlet') {
    const open = garrison > 0 || !!ctx.seat;
    return { open, why: open ? '' : 'held at a hamlet: nobody settles where nobody stands guard — leave a garrison' };
  }
  if (id === 'village') {
    const open = !!ctx.artificer || clients > 0 || garrison >= 20;
    return { open, why: open ? '' : 'held at a village: a town needs a trade — an artificer, a client town on the plane, or a garrison of twenty' };
  }
  if (id === 'town') {
    const open = parcels * 3 >= capacity;
    return { open, why: open ? '' : `held at a town: a burgh needs a third of its plane around it (${parcels} of ${capacity} parcels; ${Math.ceil(capacity / 3)} wanted)` };
  }
  if (id === 'burgh') {
    const open = parcels >= capacity;
    return { open, why: open ? '' : `held at a burgh: a city stands only on a closed plane (${parcels} of ${capacity} parcels)` };
  }
  return { open: false, why: 'a city is as large as a place gets' };
}

/** The garrison a place of this size can quarter. Never shrinks a garrison already there. */
export function garrisonCap(h) { return tierOf(populationOf(h)).cap; }

/** What the towns add to the Public Works pool a season, by tier. */
export function worksOf(holdings) {
  return (holdings || []).reduce((a, h) => a + (h ? tierOf(populationOf(h)).works : 0), 0);
}

/**
 * The bonus the March's own towns take from the plane being HELD: a plane you
 * hold a third of grows its towns a soul faster, two thirds two, the whole
 * plane three (`town.townPopulation` adds it). Parcels of nine in, souls out.
 */
export function holdBonus(parcels, capacity = 9) { return Math.max(0, Math.min(3, Math.floor(3 * (parcels | 0) / capacity))); }

// ---------------------------------------------------------------------------
// THE HEARTH — one season of growth or decline
// ---------------------------------------------------------------------------

/** The first census of a place: the number the old derivation gave, so no save moves. */
export function seedCensus(h) {
  if (!h) return 0;
  if (h.pop == null || (h.pop | 0) < 1) h.pop = Math.max(1, derivedPopulation(h));
  if (h.hearth == null) h.hearth = 0;
  return h.pop | 0;
}

/**
 * What one season does to the hearth, and why. Pure: reads, never writes.
 * `ctx`: { grain (the parcel's own grain this season), unrest (0..100), cutOff,
 *          shortGrain (the dominion ran short), garrison (men), whole, parcels,
 *          clients (on the plane), artificer, seat }.
 * Returns { pop, tier, next, points, why: [], gate }.
 */
export function growth(h, ctx = {}) {
  const pop = populationOf(h);
  const tier = tierOf(pop);
  const next = nextTier(tier);
  const why = [];
  let points = 0;
  if (ctx.cutOff) {
    points -= 2; why.push('cut off from the seat: people leave');
  } else {
    if (ctx.shortGrain) { points -= 1; why.push('the grain ran short'); } else { points += 1; why.push('a season fed'); }
    if ((ctx.grain | 0) >= Math.ceil(pop / 4)) { points += 1; why.push('its own ground feeds it'); }
    if ((ctx.garrison | 0) >= 20) { points += 1; why.push('a garrison worth settling behind'); }
    if (ctx.whole) { points += 1; why.push('the plane is closed: the Stanchiar\'s peace'); }
    const u = ctx.unrest | 0;
    if (u >= 80) { points -= 2; why.push(`unrest at ${u}: people leave`); }
    else if (u >= 50) { points -= 1; why.push(`unrest at ${u}`); }
  }
  const gate = gateFor(tier, { ...ctx, capacity: ctx.capacity || capacityOfHolding(h) });
  return { pop, tier, next, points, why, gate };
}

/**
 * Book one season into the place. Mutates `h.pop` and `h.hearth`; keeps the
 * last eight seasons on `h.grew`. Returns { pop, from, to, delta, tier, was,
 * points, why, held, event } — `event` is 'tier-up' / 'tier-down' / null.
 */
export function applyGrowth(h, ctx = {}) {
  if (!h) return null;
  seedCensus(h);
  const g = growth(h, ctx);
  const was = g.tier;
  const from = g.pop;
  let hearth = (h.hearth | 0) + g.points;
  let pop = from;
  let held = null;
  // the hearth fills: a soul — unless the gate is shut, in which case the hearth
  // stays full and the place waits at the top of its tier
  if (hearth >= was.need) {
    if (g.next && pop + 1 >= g.next.min && !g.gate.open) { hearth = was.need; held = g.gate.why; }
    else { pop += 1; hearth -= was.need; }
  }
  // the hearth empties: a soul leaves (never below one)
  if (hearth <= -was.need) {
    if (pop > 1) pop -= 1;
    hearth = 0;
  }
  h.pop = pop;
  h.hearth = hearth;
  h.grew = (Array.isArray(h.grew) ? h.grew : []).concat([pop - from]).slice(-8);
  h.lastWhy = g.why.slice();
  h.heldWhy = held || (g.next && !g.gate.open && pop >= g.next.min - 1 ? g.gate.why : null);
  const tier = tierOf(pop);
  const event = tier !== was ? (TIERS.indexOf(tier) > TIERS.indexOf(was) ? 'tier-up' : 'tier-down') : null;
  return { pop, from, to: pop, delta: pop - from, tier, was, points: g.points, why: g.why, held: h.heldWhy, event };
}

// ---------------------------------------------------------------------------
// THE CENSUS — the record, capped and saved
// ---------------------------------------------------------------------------

export const CENSUS_CAP = 60;

/** One line of the record. `kind`: 'grew' | 'waned' | 'tier'. */
export function censusEntry(h, res, season) {
  const name = h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'a parcel');
  if (res.event) {
    return { kind: 'tier', season: season | 0, name, planeName: h.planeName || null, from: res.was.name, to: res.tier.name, pop: res.pop,
      up: res.event === 'tier-up', why: res.why.join('; '),
      line: res.event === 'tier-up' ? `${name} is ${res.tier.name} now: ${res.pop} souls.` : `${name} has sunk to ${res.tier.name}: ${res.pop} souls.` };
  }
  if (res.delta > 0) return { kind: 'grew', season: season | 0, name, planeName: h.planeName || null, from: res.from, to: res.pop, pop: res.pop, why: res.why.join('; '), line: `${name}: ${res.from} → ${res.pop} souls (${res.why.join('; ')}).` };
  if (res.delta < 0) return { kind: 'waned', season: season | 0, name, planeName: h.planeName || null, from: res.from, to: res.pop, pop: res.pop, why: res.why.join('; '), line: `${name}: ${res.from} → ${res.pop} souls (${res.why.join('; ')}).` };
  return null;
}

/** Append, newest last, capped. Returns the new array (the old is not mutated). */
export function recordCensus(list, e) {
  if (!e) return Array.isArray(list) ? list : [];
  const out = (Array.isArray(list) ? list : []).concat([e]);
  return out.length > CENSUS_CAP ? out.slice(out.length - CENSUS_CAP) : out;
}

// ---------------------------------------------------------------------------
// COLUMNS — the plate iterates these; widths are shares of the table
// ---------------------------------------------------------------------------

export const COLS = {
  planes: [
    { id: 'name',     label: 'PLANE',    w: 0.22, align: 'left' },
    { id: 'shareWord', label: 'HELD',    w: 0.10, align: 'right', tint: '#e8c268' },
    { id: 'tithe',    label: 'TITHE',    w: 0.08, align: 'right', tint: '#8fd6c8' },
    { id: 'garrison', label: 'GARRISON', w: 0.10, align: 'right', tint: '#8fd694' },
    { id: 'clients',  label: 'TOWNS',    w: 0.08, align: 'right', tint: '#9fb0c0' },
    { id: 'souls',    label: 'SOULS',    w: 0.08, align: 'right', tint: '#e8c268' },
    { id: 'unrest',   label: 'UNREST',   w: 0.09, align: 'right', tint: '#c98f6a' },
    { id: 'closeWord', label: 'TO CLOSE', w: 0.25, align: 'left', tint: '#9fb0c0' },
  ],
  towns: [
    { id: 'name',     label: 'PLACE',    w: 0.24, align: 'left' },
    { id: 'tierWord', label: 'TIER',     w: 0.12, align: 'left', tint: '#e8c268' },
    { id: 'souls',    label: 'SOULS',    w: 0.08, align: 'right', tint: '#e8c268' },
    { id: 'hearthWord', label: 'HEARTH', w: 0.09, align: 'right', tint: '#8fd6c8' },
    { id: 'trend',    label: 'SEASON',   w: 0.09, align: 'right', tint: '#8fd694' },
    { id: 'garrison', label: 'GARRISON', w: 0.10, align: 'right', tint: '#9fb0c0' },
    { id: 'heldWord', label: 'HELD BY',  w: 0.28, align: 'left',  tint: '#c98f6a' },
  ],
  census: [
    { id: 'season',   label: 'SEASON',   w: 0.09, align: 'right', tint: '#7f8a96' },
    { id: 'name',     label: 'PLACE',    w: 0.26, align: 'left' },
    { id: 'kindWord', label: 'WHAT',     w: 0.12, align: 'left', tint: '#e8c268' },
    { id: 'change',   label: 'CHANGE',   w: 0.18, align: 'left', tint: '#8fd6c8' },
    { id: 'pop',      label: 'SOULS',    w: 0.08, align: 'right', tint: '#e8c268' },
    { id: 'whyWord',  label: 'WHY',      w: 0.27, align: 'left', tint: '#9fb0c0' },
  ],
  frontier: [
    { id: 'name',     label: 'HOUSE',    w: 0.26, align: 'left' },
    { id: 'planeName', label: 'ON',      w: 0.20, align: 'left', tint: '#9fb0c0' },
    { id: 'regions',  label: 'GROUND',   w: 0.09, align: 'right', tint: '#e8c268' },
    { id: 'power',    label: 'POWER',    w: 0.09, align: 'right', tint: '#c98f6a' },
    { id: 'standing', label: 'STANDS',   w: 0.12, align: 'left', tint: '#7f8a96' },
    { id: 'closeWord', label: 'TAKING IT', w: 0.24, align: 'left', tint: '#8fd6c8' },
  ],
};

// ---------------------------------------------------------------------------
// ROWS
// ---------------------------------------------------------------------------

/** The word for a share: "3 of 9", or "WHOLE". */
export function shareWord(parcels, capacity = 9) { return (parcels | 0) >= capacity ? 'WHOLE' : `${parcels | 0} of ${capacity}`; }

/**
 * The line under TO CLOSE: how many parcels short, who stands on them, and
 * what closing gives. `rivals` is [{ name, regions }] on that plane.
 */
export function closeLine(parcels, rivals = [], capacity = 9) {
  const short = capacity - (parcels | 0);
  if (short <= 0) return 'closed — the tithe is doubled; a city may stand here';
  const on = (rivals || []).filter((r) => (r.regions | 0) > 0);
  const who = on.length ? ` · ${on.slice(0, 2).map((r) => `${r.name} on ${r.regions}`).join(', ')}${on.length > 2 ? ` +${on.length - 2}` : ''}` : ' · nobody else stands here';
  return `${short} short${who}`;
}

/**
 * One row per plane among the holdings. `ctx(h)` → { unrest, cutOff, rivals:
 * [{ id, name, regions, power }] } from game.js (the Surveyor and the board).
 */
export function planeRows(ascent, ctx) {
  const out = [];
  const seen = new Set();
  for (const h of (ascent && ascent.holdings) || []) {
    if (!h || !h.planeId || seen.has(h.planeId)) continue;
    seen.add(h.planeId);
    const c = (ctx && ctx(h)) || {};
    // every holding on the plane: the hall's grants sit beside the seat on the
    // same plane, so the row is the PLANE — the souls and garrisons summed, the
    // largest share of nine, the largest place's tier
    const here = (ascent.holdings || []).filter((q) => q && q.planeId === h.planeId);
    const parcels = here.reduce((a, q) => Math.max(a, parcelsOfHolding(q)), 0);
    const capacity = capacityOfHolding(h);
    const t = planeTithe(ascent, h.planeId);
    const pop = here.reduce((a, q) => a + populationOf(q), 0);
    const biggest = here.reduce((a, q) => Math.max(a, populationOf(q)), 0);
    const rivals = c.rivals || [];
    out.push({
      kind: 'realm', planeId: h.planeId, name: h.planeName || h.planeId, designation: h.designation, places: here.length,
      parcels, of: capacity, share: parcels / capacity, shareWord: shareWord(parcels, capacity), whole: parcels >= capacity, third: parcels * 3 >= capacity,
      tithe: t.tithe | 0, garrison: here.reduce((a, q) => a + (q.garrisonStrength | 0), 0), clients: t.clients | 0, souls: pop, tierWord: tierOf(biggest).name,
      unrest: c.unrest | 0, cutOff: !!c.cutOff, rivals, rivalCount: rivals.length,
      toClose: Math.max(0, capacity - parcels), closeWord: closeLine(parcels, rivals, capacity),
      seat: !!h.seat,
    });
  }
  return out;
}

/** The trend word for the last few seasons: +2, −1, or "—". */
export function trendWord(h) {
  const g = Array.isArray(h && h.grew) ? h.grew : [];
  const n = g.slice(-4).reduce((a, b) => a + (b | 0), 0);
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '—';
}

/** One row per settlement of yours, then the client towns as what they are. */
export function townRows(ascent, ctx) {
  const out = [];
  for (const h of (ascent && ascent.holdings) || []) {
    if (!h) continue;
    const c = (ctx && ctx(h)) || {};
    const pop = populationOf(h);
    const tier = tierOf(pop);
    const next = nextTier(tier);
    const gate = gateFor(tier, { parcels: parcelsOfHolding(h), capacity: capacityOfHolding(h), garrison: h.garrisonStrength | 0, clients: c.clients | 0, artificer: !!h.specialty, seat: !!h.seat });
    out.push({
      kind: 'settlement', name: h.planeName ? `${h.designation} of ${h.planeName}` : (h.designation || 'a parcel'), planeName: h.planeName || null, planeId: h.planeId,
      tierWord: tier.name, tier: tier.id, souls: pop, hearth: h.hearth | 0, need: tier.need, hearthWord: `${Math.max(0, h.hearth | 0)}/${tier.need}`,
      trend: trendWord(h), trendN: (Array.isArray(h.grew) ? h.grew : []).slice(-4).reduce((a, b) => a + (b | 0), 0),
      garrison: h.garrisonStrength | 0, artificer: h.specialty ? h.specialty.line : null, parcels: parcelsOfHolding(h), of: capacityOfHolding(h), whole: parcelsOfHolding(h) >= capacityOfHolding(h),
      why: Array.isArray(h.lastWhy) ? h.lastWhy : [], held: gate.open ? null : gate.why, nextName: next ? next.name : null, nextMin: next ? next.min : null,
      heldWord: gate.open ? (next ? `grows to ${next.name} at ${next.min}` : 'as large as a place gets') : gate.why.replace(/^held at [a-z ]+: /, ''),
      cutOff: !!c.cutOff, seat: !!h.seat, you: !!h.seat,
    });
  }
  // v11.28 — client towns reflect coordinate county and demesne parcel // V1128_DEMESNE_COUNTY_PARCEL_MARKER
  for (const cl of (ascent && ascent.clients) || []) {
    if (!cl) continue;
    const county = cl.countyTitle || (cl.county ? `County of ${cl.county}` : null);
    const parcelNum = cl.parcelIdx ? `parcel ${cl.parcelIdx}/${capacityOfHolding(cl)}` : '1 parcel';
    const heldLine = county
      ? `${county} · ${parcelNum}`
      : (cl.holdingId ? `Parcel ${cl.holdingId} · pays its client's share` : 'pays its client\'s share of the plane\'s tithe');
    out.push({
      kind: 'client', name: cl.name || cl.town || 'a client town', planeName: cl.planeName || null, planeId: cl.planeId || null,
      tierWord: 'client town', tier: 'client', souls: cl.population | 0, hearth: 0, need: 0, hearthWord: '—', trend: '—', trendN: 0,
      garrison: 0, artificer: null, parcels: 1, whole: false, why: [], held: null, nextName: null, nextMin: null,
      heldWord: heldLine, cutOff: false, seat: false, you: false,
      of: capacityOfHolding(cl), county: cl.county || null, countyTitle: county, parcelIdx: cl.parcelIdx || null, holdingId: cl.holdingId || null,
    });
  }
  return out;
}

/** The census, newest first. */
export function censusRows(list) {
  const rows = (Array.isArray(list) ? list : []).slice().reverse();
  return rows.map((e) => ({
    kind: 'census', what: e.kind, season: e.season | 0, name: e.name, planeName: e.planeName || null,
    kindWord: e.kind === 'tier' ? (e.up ? 'TIER UP' : 'TIER DOWN') : e.kind === 'grew' ? 'grew' : 'waned',
    change: e.kind === 'tier' ? `${e.from} → ${e.to}` : `${e.from} → ${e.to} souls`, pop: e.pop | 0,
    whyWord: e.why || '', line: e.line,
    tint: e.kind === 'tier' ? '#e8c268' : e.kind === 'grew' ? '#8fd694' : '#c98f6a',
  }));
}

/**
 * One row per rival house per plane of yours it stands on. `lords` are the
 * board's houses; `planeOfKey(key)` maps a holding key to a plane id (game.js
 * reads the reach); `mine` is [{ planeId, planeName, parcels }].
 */
export function frontierRows(lords, planeOfKey, mine) {
  const out = [];
  const byPlane = new Map((mine || []).map((m) => [m.planeId, m]));
  for (const l of lords || []) {
    if (!l || l.isPlayer || l.id === 'you' || !l.holdings) continue;
    const count = new Map();
    for (const key of l.holdings) {
      const pid = planeOfKey ? planeOfKey(key) : key;
      if (!pid || !byPlane.has(pid)) continue;
      count.set(pid, (count.get(pid) | 0) + 1);
    }
    for (const [pid, n] of count.entries()) {
      const m = byPlane.get(pid);
      const capacity = m.of || capacityOfHolding(m);
      const after = Math.min(capacity, (m.parcels | 0) + n);
      const closes = after >= capacity;
      const third = after * 3 >= capacity && (m.parcels | 0) * 3 < capacity;
      out.push({
        kind: 'frontier', houseId: l.id, name: l.name || l.id, planeId: pid, planeName: m.planeName || pid, regions: n, power: l.power | 0,
        sworn: !!l.sworn, ruined: !!l.ruined, standing: l.ruined ? 'ruined' : l.sworn ? 'sworn to you' : (l.power | 0) >= 60 ? 'strong' : (l.power | 0) >= 25 ? 'standing' : 'weak',
        mine: m.parcels | 0, after, closes, third, of: capacity,
        closeWord: closes ? `closes ${m.planeName || pid} (${m.parcels | 0} + ${n} = ${after})` : third ? `a third of ${m.planeName || pid} (${after} of ${capacity})` : `${after} of ${capacity} on ${m.planeName || pid}`,
        tint: closes ? '#e8c268' : l.sworn ? '#8fd694' : '#d7dee6',
      });
    }
  }
  out.sort((a, b) => ((b.closes | 0) - (a.closes | 0)) || ((b.third | 0) - (a.third | 0)) || (a.power - b.power));
  return out;
}

// ---------------------------------------------------------------------------
// THE STATEMENT — the line beneath the table
// ---------------------------------------------------------------------------

export function statement({ planes = [], towns = [], census = [] } = {}) {
  const mine = towns.filter((t) => t.kind === 'settlement');
  const souls = mine.reduce((a, t) => a + (t.souls | 0), 0);
  const byTier = {};
  for (const t of mine) byTier[t.tier] = (byTier[t.tier] | 0) + 1;
  const tierBits = TIERS.slice().reverse().filter((t) => byTier[t.id]).map((t) => {
    const n = byTier[t.id]; const w = t.name.replace(/^a /, '');
    return `${n} ${n === 1 ? w : (w === 'city' ? 'cities' : `${w}s`)}`;
  });
  const whole = planes.filter((p) => p.whole).length;
  const thirds = planes.filter((p) => p.third && !p.whole).length;
  const held = mine.filter((t) => t.held).length;
  const grew = census.filter((e) => e.kind === 'grew' || (e.kind === 'tier' && e.up)).length;
  const waned = census.filter((e) => e.kind === 'waned' || (e.kind === 'tier' && !e.up)).length;
  let line;
  if (!mine.length) line = 'You hold no ground. There is nothing to count.';
  else if (whole) line = `${whole} plane${whole === 1 ? '' : 's'} closed: the Stanchiar's premium is paid and a city may stand there. ${held ? `${held} place${held === 1 ? ' waits' : 's wait'} at the top of a tier for the ground around it.` : 'Nothing waits on the plane.'}`;
  else if (thirds) line = `A third of ${thirds} plane${thirds === 1 ? '' : 's'}: a burgh may stand there, and the Marcher's road is open. Close a plane for a city.`;
  else line = `${planes.length} plane${planes.length === 1 ? '' : 's'}, none at a third. Towns will not pass a town's size until the ground around them is yours.`;
  return { souls, towns: mine.length, clients: towns.length - mine.length, planes: planes.length, whole, thirds, held, grew, waned, tiers: tierBits.join(', '), line };
}

// ---------------------------------------------------------------------------
// SORT — the same shape the other plates export
// ---------------------------------------------------------------------------

export function sortRows(rows, key, dir) {
  const d = dir < 0 ? -1 : 1;
  const out = rows.slice();
  out.sort((a, b) => {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') return (y - x) * d;
    const sx = String(x == null ? '' : x), sy = String(y == null ? '' : y);
    return sx.localeCompare(sy) * d;
  });
  return out;
}

// ---------------------------------------------------------------------------
// HOVER — what a row says when the pointer rests on it
// ---------------------------------------------------------------------------

export function hoverFor(row) {
  if (!row) return [];
  switch (row.kind) {
    case 'realm': {
      const L = [`${row.name} — ${row.shareWord}${row.whole ? ', closed' : row.third ? ', a third or more' : ''}${row.seat ? ' · your seat' : ''}.`];
      L.push(`It tithes ${row.tithe} essence a season${row.whole ? ' (the Stanchiar\'s premium: doubled)' : ''}: one a parcel, one for a garrison, one for each client town up to the parcels.`);
      L.push(`${row.souls} souls in ${row.places | 0} place${row.places === 1 ? '' : 's'} (the largest ${row.tierWord}); garrison ${row.garrison}; ${row.clients} client town${row.clients === 1 ? '' : 's'}; unrest ${row.unrest}.`);
      if (row.cutOff) L.push('CUT OFF from the seat: it yields nothing and its people leave.');
      L.push(row.whole ? 'Closed: a city may stand here.' : `${row.toClose} parcel${row.toClose === 1 ? '' : 's'} short of closing it. A third lets a burgh stand; the whole lets a city.`);
      if (row.rivals && row.rivals.length) L.push(`Standing here: ${row.rivals.slice(0, 3).map((r) => `${r.name} (${r.regions})`).join(', ')}${row.rivals.length > 3 ? ` and ${row.rivals.length - 3} more` : ''}.`);
      L.push('· click opens the plane on the DOMINION plate; the FRONTIER tab lists who to take it from');
      return L;
    }
    case 'settlement': {
      const L = [`${row.name} — ${row.tierWord}, ${row.souls} souls${row.seat ? ' · your seat' : ''}.`];
      L.push(`The hearth stands at ${row.hearthWord}: it fills a soul at ${row.need}, and empties one at −${row.need}.`);
      if (row.why && row.why.length) L.push(`Last season: ${row.why.join('; ')}.`);
      L.push(row.held ? row.held.charAt(0).toUpperCase() + row.held.slice(1) + '.' : row.nextName ? `It grows to ${row.nextName} at ${row.nextMin} souls.` : 'As large as a place gets.');
      if (row.artificer) L.push(`Artificers: ${row.artificer}.`);
      L.push(`Garrison ${row.garrison}; the plane ${row.whole ? 'is closed' : `${row.parcels} of ${row.of}`}.`);
      L.push('· click opens the parcel on the DOMINION plate');
      return L;
    }
    case 'client': {
      const L = [`${row.name} — a client town${row.planeName ? ` on ${row.planeName}` : ''}${row.county ? ` (${row.countyTitle || `County of ${row.county}`})` : ''}.`];
      if (row.holdingId) L.push(`Belongs to Parcel ${row.holdingId} · parcel ${row.parcelIdx || 1} of ${row.of} on ${row.planeName || 'this plane'}.`);
      L.push('It pays its share of the plane\'s tithe and grows as the March grows it — faster on a plane you hold more of.');
      L.push('· click opens the HOUSE plate');
      return L;
    }
    case 'census':
      return [`Season ${row.season}: ${row.name}.`, row.line, '· the record keeps the last sixty lines and rides the save'];
    case 'frontier': {
      const L = [`${row.name} — ${row.regions} region${row.regions === 1 ? '' : 's'} on ${row.planeName}; power ${row.power}; ${row.standing}.`];
      L.push(row.closes ? `Taking all of it CLOSES ${row.planeName}: the tithe doubles and a city may stand.` : row.third ? `Taking it brings you to a third of ${row.planeName}: a burgh may stand, and the Marcher's road.` : `Taking it brings you to ${row.after} of ${row.of} on ${row.planeName}.`);
      L.push(row.sworn ? 'They are sworn to you: their ground is yours in all but name, and taking it breaks the oath.' : 'Beat their champion in the Lists, or let a campaign order find the border.');
      L.push('· click opens THE BOARD');
      return L;
    }
    default: return [];
  }
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  // the tiers rise, and each has a name, a cap and a need
  for (let i = 1; i < TIERS.length; i++) {
    if (!(TIERS[i].min > TIERS[i - 1].min)) problems.push(`tier ${TIERS[i].id} does not rise`);
    if (!(TIERS[i].cap >= TIERS[i - 1].cap)) problems.push(`tier ${TIERS[i].id} quarters fewer than the one below`);
    if (!(TIERS[i].need > TIERS[i - 1].need)) problems.push(`tier ${TIERS[i].id} fills no slower`);
  }
  if (tierOf(1).id !== 'steading' || tierOf(30).id !== 'city' || tierOf(12).id !== 'village') problems.push('tierOf is off');
  // the gates: a city only on a closed plane; a burgh only at a third
  if (gateFor(tierOf(25), { parcels: 8 }).open) problems.push('a city stood on an unclosed plane');
  if (!gateFor(tierOf(25), { parcels: 9 }).open) problems.push('a closed plane did not let a city stand');
  if (gateFor(tierOf(15), { parcels: 2 }).open) problems.push('a burgh stood without a third of the plane');
  if (!gateFor(tierOf(15), { parcels: 3 }).open) problems.push('a third of the plane did not let a burgh stand');
  if (gateFor(tierOf(5), { garrison: 0 }).open) problems.push('a hamlet grew with nobody standing guard');
  if (!gateFor(tierOf(5), { garrison: 0, seat: true }).open) problems.push('the seat did not grow past a hamlet');
  // the hearth: fed and garrisoned on a closed plane, a steading is a city in sixty seasons
  {
    const h = { designation: 'T', planeName: 'Test', strength: 0, seasons: 0, garrisonStrength: 30, folds: 8, seat: true };
    seedCensus(h);
    const p0 = h.pop;
    let ups = 0;
    for (let s = 0; s < 60; s++) {
      const r = applyGrowth(h, { grain: 9, unrest: 0, cutOff: false, shortGrain: false, garrison: 30, whole: true, parcels: 9, clients: 1, artificer: true, seat: true });
      if (r.event === 'tier-up') ups++;
    }
    if (!(h.pop > p0)) problems.push('a fed, garrisoned, closed plane grew nobody in sixty seasons');
    if (tierOf(h.pop).id !== 'city') problems.push(`sixty fed seasons on a closed plane made ${tierOf(h.pop).name}, not a city (${h.pop})`);
    if (ups < 4) problems.push(`only ${ups} tier(s) crossed in sixty fed seasons`);
  }
  // the gate holds a place at the top of its tier and says so
  {
    const h = { designation: 'U', planeName: 'Test', strength: 0, seasons: 0, garrisonStrength: 30, folds: 1, seat: true };
    seedCensus(h);
    for (let s = 0; s < 40; s++) applyGrowth(h, { grain: 9, unrest: 0, shortGrain: false, garrison: 30, whole: false, parcels: 2, clients: 0, artificer: true, seat: true });
    if (h.pop !== 19) problems.push(`two parcels of nine let a town reach ${h.pop} souls; 19 is the top of a town`);
    if (!h.heldWhy || !/third/.test(h.heldWhy)) problems.push('the held place did not say it wants a third of the plane');
  }
  // cut off, a place empties to one and no lower
  {
    const h = { designation: 'V', planeName: 'Test', strength: 12, seasons: 12, garrison: { name: 'x' }, folds: 0 };
    seedCensus(h);
    const p0 = h.pop;
    for (let s = 0; s < 60; s++) applyGrowth(h, { cutOff: true });
    if (!(h.pop < p0)) problems.push('a cut-off place lost nobody');
    if (h.pop !== 1) problems.push(`a cut-off place emptied to ${h.pop}, not to one`);
  }
  // the seed is the old derivation, so no save moves on load
  {
    const h = { strength: 8, seasons: 4, garrison: { name: 'g' } };
    const before = populationOf(h);
    seedCensus(h);
    if (populationOf(h) !== before) problems.push(`seeding the census moved a population from ${before} to ${populationOf(h)}`);
    if (populationOf({ pop: 17 }) !== 17) problems.push('populationOf does not read a grown census');
  }
  // the census caps and reverses
  {
    let list = [];
    for (let i = 0; i < 70; i++) list = recordCensus(list, { kind: 'grew', season: i, name: 'x', from: 1, to: 2, pop: 2, why: 'fed', line: 'x: 1 → 2 souls (fed).' });
    if (list.length !== CENSUS_CAP) problems.push(`the census holds ${list.length}, not ${CENSUS_CAP}`);
    const rows = censusRows(list);
    if (rows[0].season !== 69) problems.push('the census is not newest first');
  }
  // the frontier: taking the last regions closes the plane
  {
    const lords = [{ id: 'a', name: 'House A', power: 30, holdings: new Set(['r1', 'r2']) }, { id: 'you', isPlayer: true, holdings: new Set() }];
    const rows = frontierRows(lords, (k) => (k === 'r1' || k === 'r2' ? 'p' : 'q'), [{ planeId: 'p', planeName: 'Plane P', parcels: 7 }]);
    if (rows.length !== 1 || !rows[0].closes || rows[0].regions !== 2) problems.push(`frontier rows read ${JSON.stringify(rows)}`);
  }
  // every column has a label and the widths of each tab sum to about one
  for (const [tab, cols] of Object.entries(COLS)) {
    const w = cols.reduce((a, c) => a + c.w, 0);
    if (Math.abs(w - 1) > 0.02) problems.push(`${tab} columns sum to ${w.toFixed(2)}`);
    if (cols.some((c) => !c.label || !c.id)) problems.push(`${tab} has a nameless column`);
  }
  if (TABS.length !== 4 || new Set(TABS.map((t) => t.key)).size !== 4) problems.push('the tabs are not four with four keys');
  for (const k of STORES) if (typeof k !== 'string') problems.push('stores import broke');
  // the plane rows read the tithe the season pays
  {
    const ascent = { holdings: [{ designation: 'A', planeId: 'p', planeName: 'P', folds: 8, garrisonStrength: 10, garrison: { name: 'g' }, pop: 12, seat: true }], clients: [{ planeId: 'p', name: 'Q' }] };
    const rows = planeRows(ascent, () => ({ unrest: 3, rivals: [] }));
    if (rows.length !== 1 || !rows[0].whole || rows[0].tithe !== 20) problems.push(`the plane row reads ${JSON.stringify(rows[0])}`);
    const S = statement({ planes: rows, towns: townRows(ascent, () => ({ clients: 1 })), census: [] });
    if (S.whole !== 1 || S.souls !== 12 || !/closed/.test(S.line)) problems.push(`the statement reads ${JSON.stringify(S)}`);
    for (const r of rows.concat(townRows(ascent, () => ({}))).concat(frontierRows([{ id: 'b', name: 'B', holdings: new Set(['x']) }], () => 'p', [{ planeId: 'p', planeName: 'P', parcels: 8 }]))) {
      if (!hoverFor(r).length) problems.push(`no hover for a ${r.kind} row`);
    }
  }
  return problems;
}
