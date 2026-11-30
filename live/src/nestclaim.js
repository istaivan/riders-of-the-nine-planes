// ---------------------------------------------------------------------------
// NEST CLAIM — what a cleared barbarian nest leaves on the March (v10.99).
//
// The nest's country is the ground nearer the camp than any town. While the
// camp stands, that ground is red. When it falls, the towns already standing
// beside it divide the ground along the lines between them. A square goes to
// the nearest of those towns. It becomes the rider's only when that town is
// already the rider's.
//
// Separately, and not often: a cavalier who is not yet a baron can be given
// the nest itself as a first town, on the square the nest stood on. That is
// the one square. It does not pull the red country in with it.
//
// People who see the fall can come to want hiring. A horse-rider on the same
// road can too, less often, and the one who does arrives armed, with phials
// and food. One scale for the notice, one claim for the ground.
// ---------------------------------------------------------------------------

import { moveCost } from './overworld.js';
import { rankOfAscent } from './peerage.js';
import { emptyKit, wear, makeItem, makeConsumable as makePhial } from './kit.js';
import { makeConsumable as makeFood } from './victuals.js';
import { followerFightingPower } from './companions.js';

export const RED_PREFIX = 'red:';

/** One nest clear in this many founds a first town. Not common. */
export const FOUND_ONE_IN = 32;

export function isRed(id) {
  return typeof id === 'string' && id.startsWith(RED_PREFIX);
}

export function redId(nestId) {
  return RED_PREFIX + String(nestId || '');
}

function cheb(ax, ay, bx, by) {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

export function townsOf(march) {
  if (!march || !march.objects) return [];
  return march.objects.filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));
}

export function liveNests(march) {
  if (!march || !march.objects) return [];
  return march.objects.filter((o) => o && !o.gone && o.kind === 'nest' && o.nest && !o.nest.razed);
}

/**
 * Ground nearer this nest than any town, and not nearer another live nest.
 * A tie with a town stays the town's. A tie with a nest goes to the lower id.
 * The nest may already be razed: it is still the subject, and only the others
 * have to be standing.
 */
export function zoneTiles(march, subject) {
  const tiles = [];
  if (!march || !subject || !march.tiles) return tiles;
  const towns = townsOf(march);
  const sid = subject.nest && subject.nest.id;
  const others = liveNests(march).filter((o) => o !== subject);
  for (let y = 0; y < march.h; y++) {
    if (!march.tiles[y]) continue;
    for (let x = 0; x < march.w; x++) {
      if (moveCost(march, x, y) == null) continue;
      const dn = cheb(x, y, subject.x | 0, subject.y | 0);
      let townCloser = false;
      for (const t of towns) {
        if (cheb(x, y, t.x | 0, t.y | 0) <= dn) { townCloser = true; break; }
      }
      if (townCloser) continue;
      let lost = false;
      for (const o of others) {
        const d = cheb(x, y, o.x | 0, o.y | 0);
        if (d < dn || (d === dn && String(o.nest.id) < String(sid))) { lost = true; break; }
      }
      if (!lost) tiles.push([x, y]);
    }
  }
  return tiles;
}

function nearestTown(towns, x, y) {
  let best = null;
  let bd = Infinity;
  let bk = '';
  for (const t of towns) {
    const d = cheb(x, y, t.x | 0, t.y | 0);
    const k = String(t.townKey || t.name || `${t.x},${t.y}`);
    if (d < bd || (d === bd && k < bk)) { bd = d; best = t; bk = k; }
  }
  return best;
}

function nearestOwner(march, x, y) {
  const t = nearestTown(townsOf(march), x, y);
  if (!t) return null;
  return (t.faction && t.faction.id) || null;
}

function claimList(march) {
  if (!march.absorbed) march.absorbed = [];
  return march.absorbed;
}

/** Remember who took this square, so a later repaint does not give it back. */
export function claimTile(march, x, y, owner) {
  if (!march || !owner) return;
  const list = claimList(march);
  const hit = list.find((t) => t.x === x && t.y === y);
  if (hit) hit.owner = owner;
  else list.push({ x, y, owner });
}

/**
 * Divide the nest's red ground among the towns already standing.
 * `owns` says whether a town is already the rider's. `seat`, when passed,
 * is the nest's own square kept out of that division (a first town stands
 * there, and only there).
 */
export function absorbZone(march, subject, owns, seat) {
  const tiles = zoneTiles(march, subject);
  const towns = townsOf(march);
  const by = new Map();
  let yours = 0;
  let kept = false;
  for (const [x, y] of tiles) {
    if (seat && x === (seat.x | 0) && y === (seat.y | 0)) {
      claimTile(march, x, y, 'you');
      kept = true;
      continue;
    }
    const town = nearestTown(towns, x, y);
    if (!town) continue;
    const mine = !!(owns && owns(town));
    const owner = mine ? 'you' : ((town.faction && town.faction.id) || null);
    if (!owner) continue;
    claimTile(march, x, y, owner);
    const key = String(town.townKey || town.name || `${town.x},${town.y}`);
    let row = by.get(key);
    if (!row) {
      row = { name: town.name || 'a town', n: 0, yours: mine, key };
      by.set(key, row);
    }
    row.n += 1;
    if (mine) yours += 1;
  }
  const shares = [...by.values()].sort((a, b) => (b.n - a.n) || String(a.name).localeCompare(String(b.name)));
  return { tiles: tiles.length, shares, yours, lines: shares.length, seat: kept };
}

/** Paint live red country over the towns, then the squares already divided. */
export function applyClaims(march) {
  if (!march || !march.realm || !march.tiles) return;
  const live = liveNests(march);
  const absorbed = march.absorbed || [];
  const locked = new Set(absorbed.map((t) => (t.y | 0) * march.w + (t.x | 0)));
  const zones = live.map((o) => ({ o, tiles: zoneTiles(march, o) }));
  const redNow = new Set();
  for (const z of zones) for (const [x, y] of z.tiles) redNow.add(y * march.w + x);
  for (let y = 0; y < march.h; y++) {
    if (!march.realm[y]) continue;
    for (let x = 0; x < march.w; x++) {
      const k = y * march.w + x;
      if (!isRed(march.realm[y][x])) continue;
      if (redNow.has(k) || locked.has(k)) continue;
      march.realm[y][x] = nearestOwner(march, x, y);
    }
  }
  for (const z of zones) {
    const id = redId(z.o.nest.id);
    for (const [x, y] of z.tiles) {
      if (locked.has(y * march.w + x)) continue;
      if (march.realm[y]) march.realm[y][x] = id;
    }
  }
  for (const t of absorbed) {
    if (!march.realm[t.y]) continue;
    march.realm[t.y][t.x] = t.owner;
  }
}

export function splitLine(nestName, split) {
  const name = nestName || 'the nest';
  const shares = (split && split.shares) || [];
  if (!shares.length) {
    return `${name} falls, and no town stands near enough to take the ground.`;
  }
  if (shares.length === 1) {
    const s = shares[0];
    return s.yours
      ? `${s.name} takes the ground that was ${name}: ${s.n} squares, and that town is already yours.`
      : `${s.name} takes the ground that was ${name}: ${s.n} squares. None of it comes to you.`;
  }
  const bits = shares.map((s) => `${s.name} ${s.n}${s.yours ? ' (yours)' : ''}`);
  const tail = split.yours
    ? `Your towns take ${split.yours} of those squares. The rest stays with the towns that hold it.`
    : `None of it comes to you: you hold none of the towns on that ground.`;
  return `The towns divide what was ${name}, along ${shares.length} lines: ${bits.join('; ')}. ${tail}`;
}

/** The first town stands on the nest's own square. Nowhere else. */
export function firstTownAt(nestObj) {
  const n = nestObj && nestObj.nest;
  return {
    x: nestObj ? (nestObj.x | 0) : 0,
    y: nestObj ? (nestObj.y | 0) : 0,
    name: (n && n.name) || (nestObj && nestObj.name) || 'the nest',
  };
}

/**
 * A cavalier with no town and no filed dignity, one time in FOUND_ONE_IN.
 * A baron already, or anyone who holds a town, is past this.
 */
export function mayFoundFirstTown(ascent, roll) {
  if (!ascent) return false;
  if (rankOfAscent(ascent)) return false;
  if ((ascent.holdings || []).length) return false;
  if ((ascent.clients || []).length) return false;
  return ((roll >>> 0) % FOUND_ONE_IN) === 0;
}

/**
 * Chance, in a hundred, that a person who has not yet a hire-mark takes one.
 * A horse-rider is the lower row. Two days in the red country is the extra.
 * The nest itself is the largest extra. It never becomes a certainty.
 */
export function noticeChance(who, kind, redDays) {
  const rival = who === 'rival';
  const base = rival ? 8 : 18;
  const zone = rival ? 12 : 22;
  const nest = kind === 'nest' ? (rival ? 20 : 28) : 0;
  const cap = rival ? 45 : (kind === 'nest' ? 85 : 70);
  let p = base;
  if ((redDays | 0) >= 2) p += zone;
  p += nest;
  return Math.min(cap, p);
}

function mix(a, b, c) {
  let h = ((a >>> 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

function strHash(key) {
  let h = 2166136261 >>> 0;
  const s = String(key || '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

export function considerNotice(who, kind, redDays, seed, key) {
  const p = noticeChance(who, kind, redDays);
  const salt = kind === 'nest' ? 3 : kind === 'revenge' ? 2 : 1;
  const h = mix(seed >>> 0, strHash(key), salt);
  return { p, hit: (h % 100) < p };
}

/** Within hearing, or they have been living in the red country. */
export function hears(fx, fy, x, y, redDays, inRed) {
  if (cheb(fx | 0, fy | 0, x | 0, y | 0) <= 9) return true;
  if ((redDays | 0) >= 2) return true;
  return !!inRed;
}

function rngOf(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/**
 * What hiring a horse-rider means: a knight, mailed, with phials and food
 * in the pack. High, against a fresh footman. Not a second catalog.
 */
export function rivalHireBody(name, depth, rng) {
  const roll = typeof rng === 'function' ? rng : rngOf(depth | 0);
  const rung = 6;
  const hp = 10 + rung * 4;
  const hired = {
    alive: true,
    name: name || 'a rider of the road',
    job: 'knight',
    rung,
    glyph: '\u265e',
    color: '#e8c268',
    kind: 'rival',
    hp, hpMax: hp, atk: 2 + rung, baseHpMax: hp, baseAtk: 2 + rung,
    promoted: true,
    kit: emptyKit(),
  };
  const depthN = (depth | 0) + 8;
  for (const slot of ['body', 'head', 'wield', 'shield']) {
    let it = null;
    try { it = makeItem(roll, depthN, { slotType: slot, noJest: true }); } catch (_) { it = null; }
    if (it) wear(hired.kit, it);
  }
  const pack = hired.kit.pack;
  for (let i = 0; i < 12 && pack.filter((it) => it && it.kind === 'phial').length < 2; i++) {
    let ph = null;
    try { ph = makePhial(roll, depthN); } catch (_) { ph = null; }
    if (ph && ph.kind === 'phial') pack.push(ph);
  }
  for (const id of ['marrow_broth', 'cinder_loaf']) {
    const food = makeFood(id);
    if (food) pack.push(food);
  }
  return hired;
}

function blankMarch(w, h) {
  const tiles = [];
  const realm = [];
  for (let y = 0; y < h; y++) {
    tiles.push(new Array(w).fill('plains'));
    realm.push(new Array(w).fill(null));
  }
  return { w, h, tiles, realm, objects: [] };
}

export function selfCheck() {
  const problems = [];
  if (FOUND_ONE_IN < 16) problems.push('a first town from a nest would be common');
  const cavalier = { holdings: [], clients: [] };
  const baron = { holdings: [{}], clients: [] };
  if (!mayFoundFirstTown(cavalier, 0)) problems.push('a landless cavalier was refused the rare town on the hit');
  if (mayFoundFirstTown(cavalier, 1)) problems.push('a landless cavalier was given a town off the rare roll');
  if (mayFoundFirstTown(baron, 0)) problems.push('a baron was given a nest as a first town');
  if (mayFoundFirstTown({ holdings: [], clients: [{}] }, 0)) problems.push('a rider who already holds a town was given another as a first');
  let hits = 0;
  for (let i = 0; i < FOUND_ONE_IN; i++) if (mayFoundFirstTown(cavalier, i)) hits += 1;
  if (hits !== 1) problems.push(`the rare town fired ${hits} times in ${FOUND_ONE_IN}, not once`);

  const folkBare = noticeChance('folk', 'band', 0);
  const folkZone = noticeChance('folk', 'band', 2);
  const folkNest = noticeChance('folk', 'nest', 2);
  const rivalNest = noticeChance('rival', 'nest', 2);
  const rivalBare = noticeChance('rival', 'band', 0);
  if (!(folkZone > folkBare && folkNest > folkZone && rivalNest > rivalBare && rivalNest < folkNest)) {
    problems.push('notice did not rise for the zone and the nest, or a rider was not the rarer');
  }
  if (folkNest >= 100 || rivalNest >= 100) problems.push('notice became a certainty');
  let all = true;
  for (let i = 0; i < 64; i++) {
    if (!considerNotice('folk', 'band', 0, i, `p${i}`).hit) all = false;
  }
  if (all) problems.push('every bystander took the mark');

  const m = blankMarch(21, 11);
  const west = { kind: 'city', x: 1, y: 5, name: 'Westford', townKey: 'a-west', faction: { id: 'west' } };
  const east = { kind: 'city', x: 19, y: 5, name: 'Eastford', townKey: 'b-east', faction: { id: 'you' } };
  m.objects.push(west, east);
  const nest = { kind: 'nest', x: 10, y: 5, name: 'Redground Warren', nest: { id: 'nest-a', name: 'Redground Warren', razed: false } };
  m.objects.push(nest);
  for (const t of townsOf(m)) {
    const id = t.faction.id;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (m.realm[y][x] == null) m.realm[y][x] = id;
    }
  }
  applyClaims(m);
  const zone = zoneTiles(m, nest);
  if (zone.length < 8) problems.push(`the nest held only ${zone.length} squares of red country`);
  if (!zone.some(([x, y]) => x === 10 && y === 5)) problems.push('the nest square was not in its own country');
  let red = 0;
  for (const [x, y] of zone) if (isRed(m.realm[y][x])) red += 1;
  if (red !== zone.length) problems.push('red country was not painted on the nest');

  const ownsEast = (t) => t.faction && t.faction.id === 'you';
  const split = absorbZone(m, nest, ownsEast, null);
  applyClaims(m);
  if (split.lines < 2) problems.push('two towns did not divide the nest');
  if (!(split.yours > 0 && split.yours < split.tiles)) problems.push('the rider was given all of the red country, or none of an owned town\'s share');
  let stillRed = 0;
  for (const [x, y] of zone) if (isRed(m.realm[y][x])) stillRed += 1;
  if (stillRed) problems.push('divided ground stayed red');
  const youTiles = zone.filter(([x, y]) => m.realm[y][x] === 'you').length;
  const westTiles = zone.filter(([x, y]) => m.realm[y][x] === 'west').length;
  if (youTiles !== split.yours || westTiles + youTiles !== zone.length) problems.push('the lines on the map are not the lines in the count');

  const m2 = blankMarch(21, 11);
  const a = { kind: 'city', x: 1, y: 5, name: 'A', townKey: 'a', faction: { id: 'a' } };
  const b = { kind: 'city', x: 19, y: 5, name: 'B', townKey: 'b', faction: { id: 'b' } };
  const nest2 = { kind: 'nest', x: 10, y: 5, gone: true, nest: { id: 'nest-b', name: 'Old Camp', razed: true } };
  m2.objects.push(a, b, nest2);
  const none = absorbZone(m2, nest2, () => false, null);
  if (none.yours !== 0) problems.push('a rider with no town on the ground was given it');
  if (none.shares.some((s) => s.yours)) problems.push('a share was marked the rider\'s without a town');
  const at = firstTownAt({ x: 10, y: 5, nest: { name: 'Old Camp' } });
  if (at.x !== 10 || at.y !== 5) problems.push('the first town was not put on the nest\'s square');
  const seated = absorbZone(m2, nest2, () => false, { x: 10, y: 5 });
  if (!seated.seat) problems.push('the nest square was not kept for the first town');
  const seatOwner = (m2.absorbed || []).find((t) => t.x === 10 && t.y === 5);
  if (!seatOwner || seatOwner.owner !== 'you') problems.push('the nest square was not the rider\'s town');
  const around = (m2.absorbed || []).filter((t) => !(t.x === 10 && t.y === 5));
  if (around.some((t) => t.owner === 'you')) problems.push('founding the nest pulled the red country in with it');

  const line = splitLine('Old Camp', none);
  if (/undefined/i.test(line) || !/None of it comes to you/.test(line)) problems.push('the division was not said');

  const foot = { alive: true, rung: 0, atk: 2, baseAtk: 2, hpMax: 10, baseHpMax: 10, kit: emptyKit() };
  const hire = rivalHireBody('A Horse Rider', 3, rngOf(7));
  if (!(followerFightingPower(hire) > followerFightingPower(foot))) problems.push('a hired rider was not the stronger');
  const pack = hire.kit.pack || [];
  if (pack.filter((it) => it && it.kind === 'phial').length < 2) problems.push('a hired rider carried no phials');
  if (!pack.some((it) => it && it.form === 'victual')) problems.push('a hired rider carried no food');
  const worn = Object.values(hire.kit.worn || {}).filter(Boolean).length;
  if (worn < 3) problems.push('a hired rider was not mailed');
  if (hire.rung !== 6) problems.push('a hired rider was not a knight');

  if (!hears(0, 0, 3, 3, 0, false)) problems.push('somebody within hearing was ignored');
  if (hears(0, 0, 40, 40, 0, false)) problems.push('somebody far off, and never in the red, was counted');
  if (!hears(0, 0, 40, 40, 2, false)) problems.push('somebody who had lived in the red country was ignored');
  return problems;
}
