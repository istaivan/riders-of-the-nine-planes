// fortcomposite.js - V1210_COMPOSITE (Riders 12.10; 12.08 §6c carried). COMPOSITE CAPITALS: aggregate forts of up to 32 ELEMENTS, each a
// fortcraft plan placed by ROLE, Siamese-joined into ONE footprint that siege.js, plancard and the field already know how to fight and draw.
//
// Douglas (2026-11-13): "complex-composite the fort-types into aggregate forts of up to 32 elements for the 'constantinople city' level
// of faction capitals"; lesser composites of 4/8/12/16 for regional chokepoint forts; "Elegante Siamese-ing of the composite elements
// not just crudely stack the forts"; "unlikely that barbarians and brigands would composite fort but i want a tiny chance that yes, they do".
//
// THE JOINER. Elements are placed on a TEMPLATE by role (the land wall across the front, the sea wall or suburbs along the flanks, the
// citadel at the high point to the rear, the palace ward inside, barbican quarters on the land gates, landmarks between). Each element's
// own outline is kept as a WARD (`foot.inner[]`, the citadel's first - the line 12.08 fights as the second line), and the ONE outer
// circuit is the hull of every element - a shared circuit, not stacked rings. Elements in a row stand shoulder to shoulder (the Siamese
// seam: fitted to the row, no gaps, no overlap); the rear row's front overlaps the front row's back by 15% so the two share a wall.
// Towers and gates are the elements' own, transformed; the front gate is the land wall's. Every ward and tower knows its element's
// `stuff` (foot.elements[]). The result is the exact shape fortfoot.footprint() returns, plus { composite, tier, elements, stuff }.
import * as FORT from './fortcraft.js';
import * as FOOT from './fortfoot.js';

export const MARK = 'V1210_COMPOSITE';
export const TIERS = [2, 4, 8, 12, 16, 32];
export const CAPITAL_TIER = 32;
export const BARBARIAN_CHANCE = 0.03;   // the tiny chance: 3 in 100 brigand/barbarian seats composite (2 chained)

/** Roles, in the order the template fills them; `plans` are fortcraft plan families that fit the role. */
export const ROLES = {
  landwall:    { plans: ['triple', 'barbican', 'castrum', 'kremlin', 'star'], share: 0.28, row: 'front' },
  gatequarter: { plans: ['barbican', 'castrum', 'kasbah'], share: 0.12, row: 'front' },
  seawall:     { plans: ['castrum', 'enclosure', 'ring', 'wagons'], share: 0.12, row: 'flank' },
  suburb:      { plans: ['ring', 'enclosure', 'contour', 'tulou'], share: 0.16, row: 'flank' },
  citadel:     { plans: ['concentric', 'motte', 'tower', 'kasbah', 'rock', 'contour'], share: 0.08, row: 'rear' },
  palace:      { plans: ['enclosure', 'castrum', 'japan', 'tulou'], share: 0.10, row: 'rear' },
  landmark:    { plans: ['tower', 'spire', 'tree', 'crystal', 'island'], share: 0.14, row: 'mid' },
};
const ROWS = ['front', 'flank', 'rear', 'mid'];

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
const seeded = (seed) => { let n = 0; return () => hash(`${seed}:${n++}`); };

/** A closed plan for the role, the plane's own stuff favoured. */
function poolFor(role, fam, rnd) {
  const want = ROLES[role].plans;
  const all = FORT.FORTIFICATIONS.filter((f) => f.shelf !== 'crossing' && want.includes(f.plan) && FORT.enclosureOf(f) && FORT.enclosureOf(f).closed);
  const own = all.filter((f) => Array.isArray(f.planes) && f.planes.includes(fam));
  const pool = own.length >= 2 ? own.concat(all) : all;
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
}

// V1226_COMPOSITE_SCALE
export const MATERIAL_HP = {
  stone: 1.15, brick: 1.10, obsidian: 1.35, rock: 1.25, crystal: 1.20, brass: 1.25,
  bone: 1.00, salt: 0.95, ice: 0.95, livingwood: 0.95, earth: 0.90,
  timber: 0.85, thorn: 0.80, fungus: 0.80, rope: 0.72, cloth: 0.65, paper: 0.60, cake: 0.55,
};

export function stuffHpMul(stuff) {
  const s = String(stuff || 'stone').split(/[ ,]/)[0].toLowerCase();
  return MATERIAL_HP[s] != null ? MATERIAL_HP[s] : 1.0;
}

export function elementStuffAt(foot, x, z) {
  if (!foot || !Array.isArray(foot.elements) || !foot.elements.length) return (foot && foot.stuff) || 'stone';
  let bestIn = null, bestInD = Infinity, bestAny = foot.elements[0], bestD = Infinity;
  for (const el of foot.elements) {
    const b = el.box;
    if (!b) continue;
    const cx = (b.mnx + b.mxx) / 2, cz = (b.mnz + b.mxz) / 2;
    const d = Math.hypot(x - cx, z - cz);
    if (x >= b.mnx - 0.5 && x <= b.mxx + 0.5 && z >= b.mnz - 0.5 && z <= b.mxz + 0.5) {
      if (d < bestInD) { bestInD = d; bestIn = el; }
    }
    const dx = x < b.mnx ? b.mnx - x : x > b.mxx ? x - b.mxx : 0;
    const dz = z < b.mnz ? b.mnz - z : z > b.mxz ? z - b.mxz : 0;
    const ed = Math.hypot(dx, dz) + d * 0.05;
    if (ed < bestD) { bestD = ed; bestAny = el; }
  }
  return ((bestIn || bestAny) && (bestIn || bestAny).stuff) || foot.stuff || 'stone';
}

export function traitsOfComposite(footOrSpec, baseK = null) {
  const els = (footOrSpec && footOrSpec.elements) || [];
  if (!els.length) return baseK;
  const tier = Math.max(els.length, (footOrSpec && footOrSpec.tier) | 0);
  const base = Object.assign({}, baseK || {});
  let segSum = 0, gateMax = base.gateMul || 1, twMax = base.towers || 0;
  let oil = !!base.oil, flank = !!base.flank, regrowCount = 0;
  const stuffCounts = {};
  for (const el of els) {
    const f = FORT.byId(el.plan);
    const st = el.stuff || (f && f.stuff) || 'stone';
    stuffCounts[st] = (stuffCounts[st] || 0) + (el.role === 'citadel' ? 2 : 1);
    segSum += ((f && f.segMul) || 1) * stuffHpMul(st);
    if (f && f.gateMul && (el.role === 'landwall' || el.role === 'gatequarter' || el.role === 'citadel')) {
      gateMax = Math.max(gateMax, f.gateMul);
    }
    if (f && f.towers != null) twMax = Math.max(twMax, f.towers | 0);
    if (f && f.oil && (el.role === 'landwall' || el.role === 'gatequarter' || el.role === 'citadel')) oil = true;
    if (f && f.flank && (el.role === 'landwall' || el.role === 'seawall' || el.role === 'gatequarter')) flank = true;
    if ((f && f.regrow) || st === 'livingwood' || st === 'thorn' || st === 'fungus') regrowCount++;
  }
  const tierBoost = 1 + Math.min(0.45, Math.log2(Math.max(2, tier)) * 0.08);
  const segAvg = segSum / els.length;
  const majStuff = (footOrSpec && footOrSpec.stuff) || Object.keys(stuffCounts).sort((a, b) => stuffCounts[b] - stuffCounts[a])[0] || base.stuff || 'stone';
  const sym = SYMBOL_NAME[symbolTier(tier)] || 'a composite seat';
  base.stuff = majStuff;
  base.segMul = Math.round(((baseK && baseK.segMul ? (baseK.segMul * 0.35 + segAvg * 0.65) : segAvg) * tierBoost) * 100) / 100;
  base.gateMul = Math.round((gateMax * (tier >= 16 ? 1.25 : tier >= 8 ? 1.15 : 1.05)) * 100) / 100;
  base.towers = Math.min(6, Math.max(twMax, Math.min(6, tier >= 8 ? 6 : tier >= 4 ? 4 : 2)));
  base.oil = oil || tier >= 8;
  base.flank = flank || tier >= 8;
  base.concentric = tier >= 4 ? true : !!base.concentric;
  if (regrowCount > 0 && (base.regrow || regrowCount >= Math.max(1, Math.floor(els.length * 0.25)))) {
    base.regrow = true;
    base.regrowShare = Math.round((regrowCount / els.length) * 100) / 100;
  }
  base.plazaMul = Math.max(base.plazaMul || 1, tier >= 16 ? 1.25 : tier >= 8 ? 1.15 : 1.05);
  base.compositeTier = tier;
  base.name = baseK && baseK.name ? `${sym} (${baseK.name}, ${els.length} works)` : `${sym} (${els.length} works)`;
  base.enclosure = Object.assign({}, base.enclosure || {}, { closed: true });
  return base;
}

/** Who gets a composite, and how big. ctx = { capital, seat, held, chokepoint, stage, nest, seed, family }. Returns the spec or null.
 *  capital (site.isCapital)              -> 32 at stage >= 5, else 16
 *  a held lord's seat (station 'seat')    -> 12 at stage >= 4, 8 at stage >= 3
 *  a chokepoint fort (level 3, stage >= 3)-> 4, two in five
 *  barbarians / brigands (a nest)         -> 2 chained, three in a hundred
 */
export function planFor(ctx = {}) {
  const rnd = seeded(`composite:${ctx.seed || 0}`);
  const stage = ctx.stage | 0;
  let tier = 0;
  if (ctx.nest) tier = rnd() < BARBARIAN_CHANCE ? 2 : 0;
  else if (ctx.capital) tier = stage >= 5 ? 32 : 16;
  else if (ctx.seat && ctx.held) tier = stage >= 4 ? 12 : stage >= 3 ? 8 : 0;
  else if (ctx.chokepoint && stage >= 3) tier = rnd() < 0.4 ? 4 : 0;
  if (!tier) return null;
  const fam = ctx.family || 'material';
  return { tier, seed: ctx.seed || 0, family: fam, elements: pickElements(tier, fam, rnd, !!ctx.nest) };
}

/** The element list for a tier: roles by share, land wall and citadel always present from tier 4; a barbarian pair is two chained rings. */
export function pickElements(tier, fam, rnd, nest = false) {
  const out = [];
  if (nest || tier <= 2) {
    for (let i = 0; i < Math.max(2, tier); i++) { const f = poolFor('suburb', fam, rnd); if (f) out.push({ plan: f.id, role: i === 0 ? 'landwall' : 'citadel', stuff: f.stuff }); }
    return out;
  }
  const roles = Object.keys(ROLES);
  const floor = (r) => (r === 'citadel' || r === 'landwall' ? 1 : 0);
  const counts = {}; let used = 0;
  for (const r of roles) { counts[r] = Math.max(floor(r), Math.round(ROLES[r].share * tier)); used += counts[r]; }
  while (used > tier) { const r = roles.filter((k) => counts[k] > floor(k)).sort((a, b) => counts[b] - counts[a])[0]; if (!r) break; counts[r]--; used--; }
  while (used < tier) { counts.suburb++; used++; }
  for (const r of roles) for (let i = 0; i < counts[r]; i++) { const f = poolFor(r, fam, rnd); if (f) out.push({ plan: f.id, role: r, stuff: f.stuff }); }
  return out.slice(0, tier);
}

// ---- the joiner -------------------------------------------------------------------------------------------------------------
function hull(points) {
  const P = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = []; for (const p of P) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  const upper = []; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}
const bboxOf = (pts) => { let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity; for (const [x, z] of pts) { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (z < mnz) mnz = z; if (z > mxz) mxz = z; } return { mnx, mxx, mnz, mxz, w: mxx - mnx, d: mxz - mnz }; };

/**
 * Compose the spec into ONE footprint in field units: 2X wide across the front (as fortfoot does), the front at wallZ, depth within
 * FOOT.DEPTH_MIN..DEPTH_MAX. Returns fortfoot's shape { id, from, closed, scale, outer, inner, towers, gate, keep, depth, backZ, strays,
 * frontZ } plus { composite: true, tier, elements: [{ plan, role, stuff, box }], stuff, stuffs }.
 */
// V1239_RIDGE_COMPOSITE - the composite strung along the ground's crest, each module turning with it.
let RIDGE = true;
export function setRidgeCompose(v) { RIDGE = !!v; return RIDGE; }
export const CREST_MIN = 0.5;   // men of height range across the band below which the ground is no ridge
/** The crest line of the fort's ground: [{x, z, h}] across the front, or null on flat ground / no ground. */
export function crestOf(ground, X, wallZ, depth = 34) {
  if (!RIDGE || !ground || typeof ground.at !== 'function') return null;
  const pts = [];
  for (let x = -X; x <= X; x += 4) {
    let bz = wallZ, bh = -Infinity;
    for (let z = wallZ + 2; z <= wallZ + depth; z += 2) { const h = ground.at(x, z).h; if (h > bh) { bh = h; bz = z; } }
    pts.push({ x, z: bz, h: bh });
  }
  for (let i = 1; i < pts.length - 1; i++) pts[i].z = (pts[i - 1].z + pts[i].z * 2 + pts[i + 1].z) / 4;   // one smoothing pass
  const hs = pts.map((p) => p.h), lo = Math.min(...hs), hi = Math.max(...hs);
  const zs = pts.map((p) => p.z);
  if (!(hi - lo > CREST_MIN) && !(Math.max(...zs) - Math.min(...zs) > 4)) return null;
  return pts;
}
export function compose(spec, X, wallZ, crest = null) {
  if (!spec || !spec.elements || !spec.elements.length || !(X > 0)) return null;
  // 1. each element's own footprint, read in a local frame 12 wide with its front at 0
  const parts = [];
  for (const e of spec.elements) {
    let ft = null; try { ft = FOOT.footprint(e.plan, 6, 0); } catch (_) { ft = null; }
    if (!ft || !ft.outer || ft.outer.pts.length < 3) continue;
    parts.push({ e, ft, box: bboxOf(ft.outer.pts) });
  }
  if (!parts.length) return null;
  // 2. the template: FRONT row across the land side, MID landmarks, REAR row (citadel, palace), FLANKS down both sides
  const rows = { front: [], flank: [], rear: [], mid: [] };
  for (const p of parts) rows[ROLES[p.e.role] ? ROLES[p.e.role].row : 'mid'].push(p);
  if (!rows.front.length) rows.front.push(rows.rear.shift() || rows.mid.shift() || rows.flank.shift());
  const sumW = (list) => list.reduce((a, p) => a + p.box.w, 0) || 1;
  const rowW = Math.max(12, sumW(rows.front));
  const placed = [];
  // V1239_RIDGE_COMPOSITE - the crest in this frame: z of the crest at a local x, and its tangent there.
  const crestL = (crest && crest.length >= 3) ? crest.map((p) => [(p.x / (2 * X)) * rowW, p.z - wallZ]) : null;
  const crestAt = (lx) => { if (!crestL) return null; let best = crestL[0], bd = Infinity; for (const q of crestL) { const d = Math.abs(q[0] - lx); if (d < bd) { bd = d; best = q; } } return best; };
  const crestMid = crestL ? (crestAt(0) || [0, 0])[1] : 0;
  const turnOf = (lx) => { if (!crestL) return null; const a = crestAt(lx - 3), b = crestAt(lx + 3); if (!a || !b || a === b) return { ang: 0, dz: ((crestAt(lx) || [0, 0])[1] - crestMid) }; return { ang: Math.atan2(b[1] - a[1], (b[0] - a[0]) || 1), dz: ((crestAt(lx) || [0, 0])[1] - crestMid) }; };
  const place = (list, z0, width) => {
    if (!list.length) return 0;
    const k = width / sumW(list);             // fitted to the row: shoulder to shoulder, no gap, no overlap - the Siamese seam
    let x = -width / 2, deep = 0;
    for (const p of list) {
      const w = p.box.w * k, d = p.box.d * k;
      const rawPts = p.ft.outer.pts.map(([px, pz]) => [x + (px - p.box.mnx) * k, z0 + (pz - p.box.mnz) * k]);
      const turn = crestL ? turnOf(x + w / 2) : null;   // V1239_RIDGE_COMPOSITE - this module turns with the crest and rides it
      const pts = turn ? rawPts.map(([px, pz]) => { const cx = x + w / 2, cz = z0 + d / 2, ca = Math.cos(turn.ang), sa = Math.sin(turn.ang); const dx = px - cx, dz = pz - cz; return [cx + dx * ca - dz * sa, cz + dx * sa + dz * ca + turn.dz]; }) : rawPts;
      placed.push({ p, k, x0: x, z0, w, d, pts, turn, cx: x + w / 2, cz: z0 + d / 2 });
      x += w; if (d > deep) deep = d;
    }
    return deep;
  };
  let z = 0;
  z += place(rows.front, z, rowW) * 0.85;                       // the next row's front sits 15% into this row's back: one shared wall
  z += place(rows.mid, z, rowW * 0.6) * 0.8;
  const rearD = place(rows.rear, z, rowW * 0.8); z += rearD;
  if (rows.flank.length) {
    const L = rows.flank.filter((_, i) => i % 2 === 0), R = rows.flank.filter((_, i) => i % 2 === 1);
    const side = (list, sx) => {
      if (!list.length) return;
      const kk = (z * 0.9) / (list.reduce((a, p) => a + p.box.d, 0) || 1);
      let zz = 0;
      for (const p of list) {
        const pts = p.ft.outer.pts.map(([px, pz]) => [sx + (sx < 0 ? -(px - p.box.mnx) * kk : (px - p.box.mnx) * kk), zz + (pz - p.box.mnz) * kk]);
        placed.push({ p, k: kk, x0: sx < 0 ? sx - p.box.w * kk : sx, z0: zz, w: p.box.w * kk, d: p.box.d * kk, pts });
        zz += p.box.d * kk;
      }
    };
    side(L, -rowW / 2); side(R, rowW / 2);
  }
  // 3. the one circuit: the hull of everything, fitted to 2X wide with the front at wallZ
  const H = hull(placed.flatMap((q) => q.pts));
  const B = bboxOf(H);
  const scale = (2 * X) / B.w;
  let zScale = 1, depth = B.d * scale;
  if (depth > FOOT.DEPTH_MAX) { zScale = FOOT.DEPTH_MAX / depth; depth = FOOT.DEPTH_MAX; }
  if (depth < FOOT.DEPTH_MIN) { zScale = FOOT.DEPTH_MIN / (B.d * scale); depth = FOOT.DEPTH_MIN; }
  const W = (x, zz) => [(x - (B.mnx + B.mxx) / 2) * scale, wallZ + (zz - B.mnz) * scale * zScale];
  const outer = { pts: H.map(([x, zz]) => W(x, zz)), closed: true };
  // 4. wards (citadel first, then the palace, the land wall last), towers and the keep, transformed; the gate is the land wall's
  const order = (q) => (q.p.e.role === 'citadel' ? 0 : q.p.e.role === 'palace' ? 1 : q.p.e.role === 'landwall' ? 9 : 5);
  const wards = placed.slice().sort((a, b) => order(a) - order(b));
  const inner = wards.map((q) => ({ pts: q.pts.map(([x, zz]) => W(x, zz)), closed: true, role: q.p.e.role, plan: q.p.e.plan, stuff: q.p.e.stuff }));
  const towers = [];
  const turnPt = (q, lx, lz) => { if (!q.turn) return [lx, lz]; const ca = Math.cos(q.turn.ang), sa = Math.sin(q.turn.ang); const dx = lx - q.cx, dz = lz - q.cz; return [q.cx + dx * ca - dz * sa, q.cz + dx * sa + dz * ca + q.turn.dz]; };   // V1239_RIDGE_COMPOSITE
  for (const q of placed) for (const t of q.p.ft.towers) {
    const lx = q.x0 + (q.x0 < 0 && q.z0 !== undefined && ROLES[q.p.e.role] && ROLES[q.p.e.role].row === 'flank' && q.x0 < -rowW / 2 + 1e-6 ? (q.w - (t.x - q.p.box.mnx) * q.k) : (t.x - q.p.box.mnx) * q.k);
    const [tlx, tlz] = turnPt(q, lx, q.z0 + (t.z - q.p.box.mnz) * q.k);
    const [x, zz] = W(tlx, tlz);
    towers.push({ x, z: zz, r: Math.max(0.8, t.r * q.k * scale), stuff: q.p.e.stuff });
  }
  const land = placed.find((q) => q.p.e.role === 'landwall') || placed[0];
  const gate = land.p.ft.gate ? (() => { const [glx, glz] = turnPt(land, land.x0 + (land.p.ft.gate.x - land.p.box.mnx) * land.k, land.z0); const [x, zz] = W(glx, glz); return { x, z: zz }; })() : { x: 0, z: wallZ };   // V1239_RIDGE_COMPOSITE
  const cit = inner[0];
  const cb = cit ? bboxOf(cit.pts) : null;
  const backZ = Math.max(...outer.pts.map((p) => p[1]));
  const elements = placed.map((q) => ({ plan: q.p.e.plan, role: q.p.e.role, stuff: q.p.e.stuff, box: bboxOf(q.pts.map(([x, zz]) => W(x, zz))) }));
  const stuffs = {}; for (const e of elements) stuffs[e.stuff] = (stuffs[e.stuff] || 0) + 1;
  const stuff = Object.keys(stuffs).sort((a, b) => stuffs[b] - stuffs[a])[0];
  outer.stuffs = outer.pts.map(([x, zz]) => elementStuffAt({ elements, stuff }, x, zz));
  const keeps = [];
  for (const w of inner) {
    if (w.role !== 'citadel' && w.role !== 'palace' && w.role !== 'landmark') continue;
    const wb = bboxOf(w.pts);
    if (!(wb.w > 0.4 && wb.d > 0.4)) continue;
    keeps.push({ x: (wb.mnx + wb.mxx) / 2, z: (wb.mnz + wb.mxz) / 2, w: wb.w, d: wb.d, pts: w.pts, role: w.role, stuff: w.stuff, plan: w.plan });
    if (keeps.length >= 8) break;
  }
  const keep = keeps[0] || (cb ? { x: (cb.mnx + cb.mxx) / 2, z: (cb.mnz + cb.mxz) / 2, w: cb.w, d: cb.d, pts: cit.pts, role: cit ? cit.role : 'citadel', stuff: cit ? cit.stuff : stuff } : null);
  return {
    id: `composite:${spec.tier}:${spec.seed}`, from: 'composite', closed: true, scale, outer, inner, towers, gate, keep, keeps,
    depth: backZ - wallZ, backZ, strays: 0, frontZ: (x) => FOOT.frontAtX(outer.pts, x, wallZ),
    composite: true, tier: spec.tier, elements: elements.map((e, i) => Object.assign({}, e, placed[i] && placed[i].turn ? { turned: +placed[i].turn.ang.toFixed(3) } : {})), ridge: crestL ? crestL.map(([x, zz]) => W(x, zz)) : null, stuff, stuffs,
  };
}

/** Does the composite read as one country: every ward inside the circuit, the land wall gap-free, a gate, a depth within bounds. */
export function audit(foot) {
  const p = [];
  if (!foot || !foot.composite) return ['not a composite'];
  if (foot.inner.length !== foot.elements.length) p.push(`wards ${foot.inner.length} != elements ${foot.elements.length}`);
  for (const w of foot.inner) {
    let out = 0;
    for (const pt of w.pts) if (!FOOT.inside(foot.outer.pts, pt[0], pt[1]) && FOOT.nearest(foot.outer.pts, pt[0], pt[1]).d > 0.6) out++;   // V1236_AUDIT_SIGHT - nearest() is an object; the bare comparison never counted
    if (out) { p.push(`${out} points of ${w.plan} leave the circuit`); }
  }
  const front = foot.elements.filter((e) => e.role === 'landwall' || e.role === 'gatequarter').sort((a, b) => a.box.mnx - b.box.mnx);
  for (let i = 1; i < front.length; i++) { const gap = front[i].box.mnx - front[i - 1].box.mxx; if (gap > 0.6) p.push(`a gap of ${gap.toFixed(1)} in the land wall between ${front[i - 1].plan} and ${front[i].plan}`); }
  if (!foot.gate) p.push('no gate');
  if (!(foot.depth >= FOOT.DEPTH_MIN - 1e-6 && foot.depth <= FOOT.DEPTH_MAX + 1e-6)) p.push(`depth ${foot.depth}`);
  return p;
}

/** The composite's caption lines for the plan card (plancard wraps them). */
export function captionOf(foot) {
  if (!foot || !foot.composite) return [];
  const byRole = {}; for (const e of foot.elements) (byRole[e.role] = byRole[e.role] || []).push(FORT.byId(e.plan) ? FORT.byId(e.plan).name : e.plan);
  const lines = [`A composite seat of ${foot.elements.length} elements.`];
  for (const r of Object.keys(ROLES)) if (byRole[r]) lines.push(`${r}: ${byRole[r].join(', ')}.`);
  lines.push(`Mostly ${foot.stuff}.`);
  return lines;
}

/** The countryside symbol tier for a composite of N elements: 0 none, 1 (2-4), 2 (8), 3 (12-16), 4 (32). */
export function symbolTier(n) { return !(n > 1) ? 0 : n <= 4 ? 1 : n <= 8 ? 2 : n <= 16 ? 3 : 4; }
export const SYMBOL = ['', '╬', '╬╬', '▓╬▓', '▓▓╬▓▓'];        // the March; the roguelike analogue reads the same tier
export const SYMBOL_NAME = ['', 'a chained fort', 'a composite fort', 'a composite seat', 'a great composite capital'];

export function selfCheck() {
  const p = [];
  for (const tier of TIERS) {
    const spec = { tier, seed: 7 + tier, family: 'material', elements: pickElements(tier, 'material', seeded(`t${tier}`), tier === 2) };
    if (spec.elements.length !== tier) p.push(`tier ${tier} picked ${spec.elements.length}`);
    const foot = compose(spec, 24, 8);
    if (!foot) { p.push(`tier ${tier} did not compose`); continue; }
    const a = audit(foot); if (a.length) p.push(`tier ${tier}: ${a.join('; ')}`);
    const B = bboxOf(foot.outer.pts); if (Math.abs(B.w - 48) > 0.5) p.push(`tier ${tier} width ${B.w.toFixed(1)}`);
    if (tier >= 4 && !foot.inner.some((w) => w.role === 'citadel')) p.push(`tier ${tier} has no citadel`);
  }
  const cap = planFor({ capital: true, stage: 6, seed: 1, family: 'material' }); if (!cap || cap.tier !== 32) p.push('a stage-6 capital should be 32');
  const seat = planFor({ seat: true, held: true, stage: 4, seed: 2 }); if (!seat || seat.tier !== 12) p.push('a held seat at stage 4 should be 12');
  let nests = 0; for (let i = 0; i < 400; i++) if (planFor({ nest: true, stage: 1, seed: i })) nests++;
  if (!(nests >= 3 && nests <= 30)) p.push(`barbarians composite ${nests}/400 (want ~12)`);
  const tr32 = traitsOfComposite(cap, { name: 'a fort', stuff: 'stone', segMul: 1 });
  if (!tr32 || !(tr32.segMul > 1.0) || !tr32.oil || !tr32.concentric) p.push('traitsOfComposite did not elevate tier-32 capital');
  if (planFor({ stage: 2, seed: 3 })) p.push('a plain fort should not composite');
  if (symbolTier(32) !== 4 || symbolTier(4) !== 1 || symbolTier(1) !== 0) p.push('symbol tiers');
  return p;
}
