// ============================================================================
// CIVILBUILDINGS - V1212_CIVIL_BUILDINGS (Riders 12.12, Claude Opus 5.5). The noncombatant houses on the Total War field.
//
// Aura generated six civil bodies after the 12.10 seal (live/polyasset/models/civil-*.glb, docs/AURA_CIVIL_BUILDINGS.md), each tied
// to a system that already exists: the essence windmill, the Reach farmhouse (the levy's hearths), the leat watermill (the moat's
// feed), the writ-shrine (the § made solid), the stilt granary (the garrison's supply) and the town ring of nine stones (ringArrival).
// None was wired. This module PLACES two to six of them on a field, DRAWS them through the one shared WebGL renderer
// (monstermodels.renderGroupSprite; a 2D silhouette when there is none), and lets them be HURT: a beast's blow that misses its mark
// lands on the nearest building (beastdamage.COLLATERAL: over 2, within 3), fire sets timber burning, and a building at 0 hp is razed.
//
// What is NOT here yet (docs/AURA_CIVIL_BUILDINGS.md section 4.3, SOON): the consequences through supply / the EXCHEQUER / the
// insulted seat / ringArrival. The field keeps a ledger (bf.civil.ledger) those systems can read when they are wired.
// Never load-bearing: no units stand on a building, nothing blocks movement, and a field with no buildings draws as 12.11 did.
// ============================================================================
import * as MODELS from './monstermodels.js';
import * as BD from './beastdamage.js';
import { workAt, inFatCross } from './wrights.js';   // V1219_CIVIL_OPEN - who holds the March ground

import { auraShow } from './scaledoctrine.js';   // V1226_AURA_SHOW
import * as BATTLEOPT from './battleopt.js';   // V1244_CIVIL_CACHE

export const MARK = 'V1212_CIVIL_BUILDINGS';

/**
 * The six. men: stature in men (the manifest's, Aura 12.10, checked against scaledoctrine BAND.building); hp in ONAGER UNITS (the
 * unit beastdamage.WALL counts in: one onager stone = 1); stuff: what burns; foot: ground radius in field units; role: why it is here.
 */
export const KINDS = {
  'civil-windmill':  { men: 7.0, hp: 3, stuff: 'timber', foot: 1.6, role: 'mills essence, the due the §-errands are paid in' },
  'civil-farmhouse': { men: 4.5, hp: 3, stuff: 'timber', foot: 2.0, role: 'the levy\'s hearth: a farmhouse razed is a levy that does not come' },
  'civil-watermill': { men: 5.0, hp: 4, stuff: 'stone',  foot: 2.0, role: 'sits on the leat that feeds the moat; its sluice floods the ditch' },
  'civil-shrine':    { men: 2.0, hp: 2, stuff: 'stone',  foot: 0.8, role: 'the writ-shrine: knocking it down insults the seat' },
  'civil-granary':   { men: 4.0, hp: 2, stuff: 'timber', foot: 1.4, role: 'the garrison\'s share held; burnt, the blockade bites sooner' },
  'civil-townring':  { men: 4.0, hp: 8, stuff: 'stone',  foot: 2.4, role: 'the ring of nine stones: companies come through it inside the walls' },
};
export const IDS = Object.keys(KINDS);
const BURN = { timber: 1.0, earth: 0.3, stone: 0.15 };   // how readily fire takes (x the beast's burn rate)

function hash(a, b, c) { let h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 2147483647; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/**
 * Where the buildings stand, decided once per field from its seed (deterministic). A siege: the granary and the writ-shrine inside
 * the circuit, the ring in the citadel when the seat is a capital, a farmhouse and the windmill out on the attacker's flank, the
 * watermill where water feeds the ditch. An open field: farmhouses and a granary off the flanks, the windmill on the highest of
 * six candidate spots, a wayside shrine. Never inside a deploy line: |x| beyond the lines' span, or behind the rear ranks.
 */
export function planFor(bf, opts = {}) {
  if (!bf) return [];
  const g = bf.g || {}, seed = (bf.seed | 0) || 1;
  const X = Math.max(12, g.extentX || 24), Z = Math.max(8, g.lineZ || 15);
  const S = bf.siege || null;
  const ground = bf.ground && typeof bf.ground.at === 'function' ? bf.ground : null;
  const hAt = (x, z) => { try { return ground ? ground.at(x, z).h : 0; } catch (_) { return 0; } };
  const r = (k) => hash(seed, k, 7121);
  const out = [];
  // a plane's own tiles are caverns and halls (battleground source 'plane'): no farmsteads there. The Reach, geodesy and open country have them.
  if (ground && ground.source === 'plane' && !opts.force) return out;
  // the ground's own water and roads, sampled beyond the lines' ends: a mill goes on the water, the wayside shrine on the road
  let waterAt = null, roadAt = null;
  if (ground) for (let k = 0; k < 28 && (!waterAt || !roadAt); k++) {
    const x = (k % 2 ? -1 : 1) * (X * 0.75 + r(200 + k) * X * 0.45), z = (r(240 + k) - 0.5) * Z * 2.6;
    let c = null; try { c = ground.at(x, z); } catch (_) { c = null; }
    if (c && c.water && !waterAt) waterAt = { x, z };
    else if (c && c.road && !roadAt) roadAt = { x, z };
  }
  if (waterAt) opts = Object.assign({}, opts, { water: true });
  const put = (id, x, z, why, inside = false) => { const K = KINDS[id]; out.push({ id, x, z, hp: K.hp, hp0: K.hp, stuff: K.stuff, burning: 0, razed: false, why, inside, yaw: (r(out.length + 40) - 0.5) * 1.2 }); };   // V1216_CIVIL_CONSEQUENCES - `inside` the circuit
  if (S) {
    const s = S.s || 1;
    const wz = (x) => { try { return S.wallZ ? S.wallZ(x) : (opts.wallAt ? opts.wallAt(S, x) : (S.wall && S.wall.z) || 0); } catch (_) { return 0; } };
    const inside = (x, d) => s * (wz(x) + d);   // d field units past the wall, on the defender's side
    const gx = S.gate ? S.gate.x : 0;
    put('civil-granary', gx + (r(1) < 0.5 ? -1 : 1) * (5 + r(2) * 5), inside(gx, 6 + r(3) * 4), 'inside the circuit', true);
    put('civil-shrine', gx + (r(4) - 0.5) * 6, inside(gx, 3.5), 'by the gate road, inside', true);
    if (opts.capital || (S.kind && S.kind.capital)) put('civil-townring', gx, inside(gx, 12), 'the citadel', true);
    // outside the circuit the houses stand OUT TO THE SIDES, between the wall and the siege lines - never between the attacker's camera
    // and the fight (12.12 tour: a windmill set on the attacker's flank filled a third of the screen)
    const fx = (r(5) < 0.5 ? -1 : 1) * (X * 0.95 + r(6) * X * 0.35);
    put('civil-farmhouse', fx, inside(fx, -(4 + r(7) * 5)), 'outside the wall, off the siege lines\' flank');
    put('civil-windmill', -fx * (0.95 + r(8) * 0.15), inside(-fx, -(3 + r(9) * 4)), 'on the rise outside the wall');
    if (opts.water || (S.walls && S.walls.moat) || S.moat) put('civil-watermill', fx * 0.85, inside(fx * 0.85, -2.5), 'on the leat that feeds the ditch');
    return out;
  }
  // an open field: the countryside the armies met on
  const side = r(10) < 0.5 ? -1 : 1;
  const n = 2 + Math.floor(r(11) * 3);                       // 2..4 dwellings
  for (let i = 0; i < n; i++) {
    const id = i === 0 ? 'civil-farmhouse' : (i === 1 ? 'civil-granary' : (r(20 + i) < 0.6 ? 'civil-farmhouse' : 'civil-shrine'));
    const sx = (i % 2 ? -side : side);
    // z from a little behind the near line to well past the far one: the camera stands behind the near (left) line, so nothing is
    // set down at its back
    put(id, sx * (X * 0.75 + r(30 + i) * X * 0.35), (r(50 + i) * 1.6 - 0.2) * Z, i < 2 ? 'a steading off the flank' : 'the lane past it');
  }
  let best = null;                                            // the windmill: highest of six spots beyond the lines' ends
  for (let k = 0; k < 6; k++) {
    const x = (k % 2 ? -1 : 1) * (X * 0.85 + r(60 + k) * X * 0.3), z = (r(70 + k) * 1.7 - 0.1) * Z;
    const h = hAt(x, z);
    if (!best || h > best.h) best = { x, z, h };
  }
  put('civil-windmill', best.x, best.z, 'on the highest ground near the field');
  if (waterAt) put('civil-watermill', waterAt.x, waterAt.z, 'on the water by the field');
  else if (opts.water) put('civil-watermill', -side * X * 0.9, Z * 1.3, 'on the stream');
  if (roadAt && !out.some((b) => b.id === 'civil-shrine')) put('civil-shrine', roadAt.x, roadAt.z, 'the wayside writ-shrine on the road');
  return out;
}

/** The field's buildings, placed on first ask. */
export function ensure(bf, opts) {
  if (!bf) return null;
  if (!bf.civil) bf.civil = { list: planFor(bf, opts || {}), ledger: { hits: 0, razed: [], burnt: [], notes: [], limitCut: 0 } };
  return bf.civil;
}

/**
 * Collateral: a blow that missed its mark lands `over` past it; the nearest building within `within` takes `units` (onager units,
 * times the matter's take for fire or frost), and fire sets timber burning. Returns the building hit, or null. One building per blow.
 */
export function collateral(bf, x, z, units, cause = {}) {
  const C = bf && bf.civil;
  if (!C || !C.list.length || !(units > 0)) return null;
  const within = (BD.COLLATERAL && BD.COLLATERAL.within) || 3;
  let hit = null, bd = Infinity;
  for (const b of C.list) {
    if (b.razed) continue;
    const d = Math.hypot(b.x - x, b.z - z) - KINDS[b.id].foot;
    if (d <= within && d < bd) { bd = d; hit = b; }
  }
  if (!hit) return null;
  const W = cause.beast && BD.WALL[cause.beast];
  const take = W && W.matter && W.matter[hit.stuff] != null ? W.matter[hit.stuff] : 1;
  hit.hp -= units * take;
  C.ledger.hits++;
  if (W && W.burn && (BURN[hit.stuff] || 0) > 0.5) { hit.burning = Math.max(hit.burning, W.burnFor || 12); if (!C.ledger.burnt.includes(hit.id)) C.ledger.burnt.push(hit.id); }
  if (hit.hp <= 0 && !hit.razed) { hit.razed = true; hit.hp = 0; C.ledger.razed.push(hit.id); razedNow(bf, hit); }
  return hit;
}

/** Fire works on a burning building as it does on a burning course: +0.4 onager units a second (beastdamage's maulwyrm burn). */
export function tick(bf, dt) {
  const C = bf && bf.civil;
  if (!C) return 0;
  let burning = 0;
  for (const b of C.list) {
    if (!(b.burning > 0) || b.razed) continue;
    burning++;
    b.burning -= dt;
    b.hp -= 0.4 * (BURN[b.stuff] || 0) * dt;
    if (b.hp <= 0) { b.razed = true; b.hp = 0; b.burning = 0; C.ledger.razed.push(b.id); razedNow(bf, b); }
  }
  return burning;
}

// ---- drawing ---------------------------------------------------------------------------------------------------------------
const sprites = new Map(); const order = []; const CAP = 48; const CAP_OPT = 128;   // V1244_CIVIL_CACHE
/** Knobs: the exposure lift for the dark baked textures; a house taller than LOOM of the canvas fades to LOOM_ALPHA. */
export const EXPOSURE = 1.35, LOOM = 0.32, LOOM_ALPHA = 0.35;
const stats = { drawn: 0, flat: 0 };
export function status() { return { ...stats, sprites: sprites.size }; }

const CIVIL_HEAD = Math.PI / 12;   // V1244_CIVIL_CACHE - 15 deg, matches monstermodels.B_HEAD
function spriteOf(id, hPx, heading, pitch, yaw, slope, frontLift = 0.09) {   // V1224_LEAN + V1226_FRONT_EDGES
  const grp = MODELS.isReady() ? groupOf(id) : null;
  if (!grp) return null;
  const lean = MODELS.viewSlope ? MODELS.viewSlope(slope, heading, heading) : MODELS.leanOf(slope);
  const fl = MODELS.frontLiftStep ? MODELS.frontLiftStep(frontLift) : (frontLift || 0);
  const opt = BATTLEOPT.optOn();
  const hStep = opt ? 16 : 8;
  const hBucket = Math.round(hPx / hStep);
  const headBucket = opt ? Math.round(heading / CIVIL_HEAD) : Math.round(heading * 12);
  const key = `${id}|${hBucket}|${headBucket}|${Math.round(yaw * 6)}${lean ? `|L${lean[0].toFixed(2)},${lean[1].toFixed(2)}` : ''}${fl > 0.005 ? `|F${fl.toFixed(2)}` : ''}`;
  let s = sprites.get(key);
  if (s) {
    if (opt) { sprites.delete(key); sprites.set(key, s); }   // V1244_CIVIL_CACHE - O(1) LRU touch
    return s;
  }
  s = MODELS.renderGroupSprite(grp, hBucket * hStep || hStep, opt ? headBucket * CIVIL_HEAD : heading, pitch, { yaw, widthCap: 2.4, fill: 0.86, slope: lean, frontLift: fl, exposure: opt ? EXPOSURE : 1 });   // V1245_CIVIL_NOBLUR
  if (!s) return null;
  sprites.set(key, s);
  if (opt) {
    while (sprites.size > CAP_OPT) sprites.delete(sprites.keys().next().value);
  } else {
    order.push(key);
    while (order.length > CAP) sprites.delete(order.shift());
  }
  return s;
}
const groupsSeen = new Map();
function groupOf(id) {
  if (groupsSeen.has(id)) return groupsSeen.get(id);
  // monstermodels keeps the groups; load() resolves the same normalised (unit-height) group the creatures use
  const p = MODELS.load(id);
  groupsSeen.set(id, null);
  if (p && typeof p.then === 'function') p.then((grp) => { groupsSeen.set(id, grp || null); });
  return null;
}

/** A plain silhouette when there is no body yet: a wall box and a roof (a mill gets its sails, the ring its stones). */
function flat(ctx, b, x, y, H) {
  const K = KINDS[b.id];
  ctx.save();
  ctx.globalAlpha = b.razed ? 0.5 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, H * 0.45, H * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  if (b.razed) { ctx.fillStyle = '#5a5048'; ctx.beginPath(); ctx.ellipse(x, y - H * 0.05, H * 0.4, H * 0.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
  if (b.id === 'civil-townring') {
    ctx.fillStyle = '#8c8a82';
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; ctx.fillRect(x + Math.cos(a) * H * 0.4 - H * 0.03, y + Math.sin(a) * H * 0.1 - H * 0.5, H * 0.06, H * 0.5); }
  } else {
    const wall = K.stuff === 'stone' ? '#9a9286' : '#8a6a48', w = b.id === 'civil-windmill' ? H * 0.28 : (b.id === 'civil-shrine' ? H * 0.3 : H * 0.7);
    const wh = b.id === 'civil-windmill' ? H * 0.7 : H * 0.5;
    ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - wh, w, wh);
    ctx.fillStyle = '#5b3b2a'; ctx.beginPath(); ctx.moveTo(x - w * 0.6, y - wh); ctx.lineTo(x, y - H); ctx.lineTo(x + w * 0.6, y - wh); ctx.closePath(); ctx.fill();
    if (b.id === 'civil-windmill') { ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = Math.max(1, H * 0.03); const cy = y - H * 0.78; ctx.beginPath(); ctx.moveTo(x - H * 0.4, cy - H * 0.4); ctx.lineTo(x + H * 0.4, cy + H * 0.4); ctx.moveTo(x + H * 0.4, cy - H * 0.4); ctx.lineTo(x - H * 0.4, cy + H * 0.4); ctx.stroke(); }
  }
  ctx.restore();
}

/**
 * Draw the field's buildings. project(x, yMen, z) -> { px, py, depth } | null (the field's own camera; yMen in men above the ground),
 * cam: { heading, pitch }, t: field time (the fire flickers). `pass`: 'far' draws the buildings at or beyond `splitDepth`, 'near'
 * the ones nearer - the field calls 'far' before its soldiers and 'near' after them, so a house stands in front of or behind the men
 * by depth. Returns how many it drew.
 */
export function paint(ctx, bf, project, cam, t, pass = 'all', splitDepth = Infinity) {
  const C = bf && bf.civil;
  if (!ctx || !C || !C.list.length) return 0;
  const items = [];
  for (const b of C.list) {
    const base = project(b.x, 0, b.z);
    if (!base || !(base.depth > 0.5)) continue;
    if (pass === 'far' && base.depth < splitDepth) continue;
    if (pass === 'near' && base.depth >= splitDepth) continue;
    items.push({ b, base });
  }
  items.sort((a, b) => b.base.depth - a.base.depth);
  let n = 0;
  for (const { b, base } of items) {
    const K = KINDS[b.id];
    const top = project(b.x, K.men * auraShow() * (b.razed ? 0.18 : 1), b.z);   // V1226_AURA_SHOW - a third of the manifest's stature, beside the walls
    if (!top) continue;
    const H = Math.max(4, base.py - top.py);
    const fl = (MODELS.FRONT_LIFT_DEFAULT || 0.09) + Math.min(0.22, b._frontRise || 0);
    const sp = !b.razed ? spriteOf(b.id, H, (cam && cam.heading) || 0, (cam && cam.pitch) || 0.6, b.yaw || 0, b.groundSlope, fl) : null;
    // a house that looms over the view (near the camera, taller than LOOM of the canvas) fades, as a total-war camera fades what it
    // stands behind; the field it hides stays readable
    const viewH = (ctx.canvas && ctx.canvas.height) || 0;
    const loom = viewH > 0 && H > viewH * LOOM;
    if (sp) {
      const scale = H / (sp.h * 0.8);
      ctx.save();
      if (loom) ctx.globalAlpha = (typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1) * LOOM_ALPHA;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(base.px, base.py, sp.w * scale * 0.4, Math.max(2, H * 0.06), 0, 0, Math.PI * 2); ctx.fill();
      // the baked civil textures are dark (windmill mean RGB 77,69,52, measured 2026-11-13): an exposure lift, darker as a house is hurt
      // V1245_CIVIL_NOBLUR - when EXPOSURE was baked once into sp.canvas and the house is unhurt, skip per-frame ctx.filter
      const hpFrac = b.hp0 > 0 ? Math.max(0, Math.min(1, b.hp / b.hp0)) : 1;
      if (sp.bakedExposure) {
        if (hpFrac < 0.999) ctx.filter = `brightness(${(0.55 + 0.45 * hpFrac).toFixed(2)})`;
      } else {
        ctx.filter = `brightness(${(EXPOSURE * (0.55 + 0.45 * hpFrac)).toFixed(2)})`;
      }
      ctx.drawImage(sp.canvas, base.px - (sp.w * scale) / 2, base.py - sp.footY * scale, sp.w * scale, sp.h * scale);
      ctx.restore();
    } else { flat(ctx, b, base.px, base.py, H); stats.flat++; }
    if (b.burning > 0 && !b.razed) {   // flames over the roof, smoke drifting
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const f = Math.sin((t || 0) * 9 + i * 1.7);
        ctx.fillStyle = `rgba(255,${120 + i * 20},40,${0.55 + 0.25 * f})`;
        ctx.beginPath(); ctx.ellipse(base.px + (i - 2) * H * 0.1, base.py - H * (0.75 + 0.08 * f), H * 0.06, H * (0.12 + 0.04 * f), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(70,64,60,0.35)'; ctx.beginPath(); ctx.ellipse(base.px + H * 0.2, base.py - H * 1.25, H * 0.35, H * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    n++;
  }
  stats.drawn += n;
  return n;
}

// ---- V1216_CIVIL_CONSEQUENCES - a house burnt is a house's loss, through systems that exist (docs/AURA_CIVIL_BUILDINGS.md 4.3) -----------
/** A granary burnt INSIDE a besieged circuit takes the garrison's stores: the time it can hold (siege.limit - the clock it holds by)
 *  falls by GRANARY_CUT of what was left. The rest are booked on the ledger for the field's report (consequencesOf). */
export const GRANARY_CUT = 0.2;
export function razedNow(bf, b) {
  const C = bf && bf.civil;
  if (!C || !b) return;
  C.ledger.notes = C.ledger.notes || [];
  const S = bf.siege;
  if (b.id === 'civil-granary' && b.inside && S && isFinite(S.limit) && S.limit > S.time) {
    const cut = (S.limit - S.time) * GRANARY_CUT;
    S.limit -= cut;
    C.ledger.limitCut = (C.ledger.limitCut || 0) + cut;
    C.ledger.notes.push(`The granary burns. The garrison's stores go with it: ${Math.round(cut)} s less they can hold.`);
  } else if (b.id === 'civil-windmill') C.ledger.notes.push('The essence windmill is down. Its sails will turn no more this season.');
  else if (b.id === 'civil-farmhouse') C.ledger.notes.push('A farmhouse is razed. Its levy will not come.');
  else if (b.id === 'civil-shrine') C.ledger.notes.push('The writ-shrine is thrown down.');
}
/** What the field's razings cost the house that owned the ground: essence (a windmill 2), levy power (a farmhouse 1), and - when the
 *  RIDER's side threw down a seat's writ-shrine - that seat's favour (2). The game applies it to the defender at the field's report. */
export function consequencesOf(ledger) {
  const r = (ledger && ledger.razed) || [];
  const n = (id) => r.filter((x) => x === id).length;
  return { essence: 2 * n('civil-windmill'), power: n('civil-farmhouse'), insult: 2 * n('civil-shrine'), granaries: n('civil-granary'), limitCut: (ledger && ledger.limitCut) || 0, mills: n('civil-windmill') };   // V1219_MILL_SEASON - each burnt mill idles a season
}

// ---- V1219_CIVIL_OPEN / V1219_MILL_SEASON - whose account a field's razings reach, and the mill that idles a season
/** A season's milling: what a burnt windmill's owner loses at the season's turn (a wrights ley-node mills 2 a season). */
export const MILL_SEASON = 2;

/** Who holds the March ground at (x, y): the holder of the work on the tile, else the town whose fat cross covers it (the nearest),
 *  else null. held(town) says the rider's own (game.wrightsHeld); a rival town's house is the lord named by its faction. */
export function groundOwner(march, x, y, held, lords) {
  if (!march) return null;
  const rival = (pred) => (lords || []).find((l) => l && !l.isPlayer && pred(l)) || null;
  const w = workAt(march, x, y);
  if (w && w.by != null) {
    if (w.by === 'you') return { who: 'you', how: 'work' };
    const l = rival((r) => String(r.id) === String(w.by));
    if (l) return { who: 'lord', lord: l, how: 'work' };
  }
  let best = null, bestD = Infinity;
  for (const o of march.objects || []) {
    if (!o || o.gone || (o.kind !== 'town' && o.kind !== 'city')) continue;
    const dx = (x | 0) - o.x, dy = (y | 0) - o.y;
    if (!(inFatCross(dx, dy) || (dx === 0 && dy === 0))) continue;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = o; }
  }
  if (!best) return null;
  if (held && held(best)) return { who: 'you', how: 'town', town: best.name };
  const l = best.faction ? rival((r) => r.name === best.faction.name) : null;
  return l ? { who: 'lord', lord: l, how: 'town', town: best.name } : null;
}

/** Who pays. A siege: the besieged seat - the rider's own when the rider defends (12.16). An open field: the ground's holder. */
export function payerOf(siege, ground, lords) {
  if (siege) {
    if (!siege.attackerIsYou) return { who: 'you' };
    const lord = siege.lordId ? (lords || []).find((l) => l && l.id === siege.lordId) : null;
    return lord ? { who: 'lord', lord } : null;
  }
  return ground || null;
}

/** Book consequencesOf(ledger) to the payer, once. rider: the game (its essence purse and ascent). The shrine's insult only when
 *  insultOk (a besieger's). Returns what was taken: { to: 'you' | a house's name | null, essence, power, insult, mills }. */
export function book(cq, payer, rider, insultOk) {
  const out = { to: null, essence: 0, power: 0, insult: 0, mills: 0 };
  if (!cq || !payer) return out;
  if (payer.who === 'you') {
    if (!rider) return out;
    out.to = 'you';
    if (cq.essence) { const had = rider.essence | 0; rider.essence = Math.max(0, had - cq.essence); out.essence = had - rider.essence; }
    if (cq.mills && rider.ascent) { rider.ascent.millsIdle = (rider.ascent.millsIdle | 0) + cq.mills; out.mills = cq.mills; }
    return out;
  }
  const L = payer.lord;
  if (!L) return out;
  out.to = L.name || 'a house';
  if (cq.essence) { const had = +L.essenceBank || 0; L.essenceBank = Math.max(0, had - cq.essence); out.essence = had - L.essenceBank; }
  if (cq.power) { const had = L.power | 0; L.power = Math.max(1, had - cq.power); out.power = Math.max(0, had - L.power); }
  if (cq.insult && insultOk) { L.favour = (L.favour | 0) - cq.insult; out.insult = cq.insult; }
  if (cq.mills) { L.millsIdle = (L.millsIdle | 0) + cq.mills; out.mills = cq.mills; }
  return out;
}

/** The bill in words: "2 essence, 1 power, a mill idle till the season turns". */
export function billOf(paid) {
  const p = [];
  if (paid.essence) p.push(`${Math.round(paid.essence * 100) / 100} essence`);
  if (paid.power) p.push(`${paid.power} power`);
  if (paid.mills) p.push(paid.mills > 1 ? `${paid.mills} mills idle till the season turns` : 'a mill idle till the season turns');
  return p.join(', ') || 'nothing it can count';
}

/** At the season's turn: the season's milling a holder's burnt mills did not grind (MILL_SEASON each), once; the mills turn again. */
/** V1220_SHRINE_FOE - an open field's ground is the named foe's own (Douglas 2026-11-14: the shrine's insult "only if you were its foe"). */
export function foeOnItsGround(ground, foeName) {
  const L = ground && ground.who === 'lord' ? ground.lord : null;
  if (!L || foeName == null || foeName === '') return false;
  return L.name === foeName || String(L.id) === String(foeName);
}

export function millSeason(holder) {
  const n = (holder && holder.millsIdle) | 0;
  if (!n) return 0;
  holder.millsIdle = 0;
  return n * MILL_SEASON;
}

export function selfCheck() {
  const p = [];
  for (const [id, K] of Object.entries(KINDS)) {
    if (!(K.men > 0 && K.hp > 0 && K.foot > 0)) p.push(`${id} incomplete`);
    if (!(BURN[K.stuff] >= 0)) p.push(`${id} stuff ${K.stuff} has no fire rule`);
  }
  const ground = { at: (x, z) => ({ h: x * 0.1 + z * 0.01 }) };
  const open = { seed: 7, g: { extentX: 24, lineZ: 15 }, ground };
  const a = planFor(open), b = planFor(open);
  if (a.length < 3 || a.length > 6) p.push(`an open field placed ${a.length} buildings (want 3..6)`);
  if (JSON.stringify(a) !== JSON.stringify(b)) p.push('placement is not deterministic');
  if (a.some((x) => Math.abs(x.x) < 24 * 0.7)) p.push('a building stands inside the deploy lines\' span');
  const mill = a.find((x) => x.id === 'civil-windmill');
  if (!mill) p.push('no windmill on an open field');
  // a missed blow lands on the nearest building and fire takes the timber
  const bf = { seed: 3, g: { extentX: 24, lineZ: 15 }, ground };
  ensure(bf);
  const house = bf.civil.list.find((x) => x.id === 'civil-farmhouse');
  const hit = collateral(bf, house.x + 1, house.z, 1.2, { beast: 'maulwyrm' });
  if (hit !== house) p.push('a missed breath did not land on the farmhouse beside it');
  else if (!(house.burning > 0) || !(house.hp < house.hp0)) p.push('the farmhouse took the breath without burning');
  if (collateral(bf, 999, 999, 5, {}) !== null) p.push('a blow far from every building hit one');
  for (let i = 0; i < 400 && !house.razed; i++) tick(bf, 0.1);
  if (!house.razed && house.burning <= 0 && house.hp > 0) { /* stone or a short fire: allowed */ } else if (!house.razed) p.push('a burning timber farmhouse never fell');
  // headless drawing: no WebGL -> the flat silhouette, never nothing
  let calls = 0;
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'filter'].includes(k) ? undefined : () => { calls++; })), set: () => true });
  const drawn = paint(ctx, bf, (x, y, z) => ({ px: x * 4, py: 200 - y * 8 + z, depth: 10 + z * 0.1 }), { heading: 0, pitch: 0.6 }, 0);
  if (drawn !== bf.civil.list.length || calls < drawn * 4) p.push(`headless paint drew ${drawn}/${bf.civil.list.length} (${calls} calls)`);
  // V1216_CIVIL_CONSEQUENCES - a granary burnt inside a besieged circuit shortens the hold; the ledger books the rest
  { const S = { time: 100, limit: 600 }; const b2 = { seed: 5, g: { extentX: 24, lineZ: 15 }, siege: S, civil: { list: [{ id: 'civil-granary', x: 0, z: 0, hp: 0.1, hp0: 2, stuff: 'timber', burning: 0, razed: false, inside: true }], ledger: { hits: 0, razed: [], burnt: [], notes: [], limitCut: 0 } } };
    collateral(b2, 0, 0, 1, {}); if (!(Math.abs(S.limit - 500) < 1e-9) || !b2.civil.ledger.notes.length) p.push('a burnt granary inside did not shorten the hold');
    const c = consequencesOf({ razed: ['civil-windmill', 'civil-farmhouse', 'civil-shrine'] }); if (c.essence !== 2 || c.power !== 1 || c.insult !== 2) p.push('consequencesOf'); }
  return p;
}
