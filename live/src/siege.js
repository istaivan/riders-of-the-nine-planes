import { leaveResolve } from './portals.js';   // V1163_OUTSIDE
import * as FOOTC from './fortcomposite.js';   // V1216_COMPOSITE - the Siamese joiner
import * as BEAST from './beastsiege.js';
import * as ARSENAL from './siegearsenal.js';   // V1226_SIEGE_DIVERSITY
import * as EMPLACEMENTS from './fortemplacements.js';   // V1226_FORT_EMPLACEMENTS   // V1210_BEAST_SIEGE - Edge Beasts damage walls like engines; ENGINES read at call time (no top-level cycle)
// ============================================================================
// THE SIEGE — walls, a gate, towers and the engines that break them, on the
// great field. v11.51.
//
// Douglas, 2026-10-21: "in building fortresses we could have total war type
// battles that have the siege unit stuff where you have battering rams and
// towers and all that, lets go full tilt on having at least rome total war 1's
// type of siege battles and backward." And then: "are there any absurdities in
// the planar physics too … in our lore is there variation to how catapult
// missiles etc would fire … good-humoredly add a little."
//
// ── WHAT ROME: TOTAL WAR (2004) LENT, AS IDEAS ────────────────────────────
//   * a wall across the field the attackers must get over, through or past;
//   * the four ways in: the RAM at the gate, the SIEGE TOWER docked against a
//     stretch of wall, LADDERS thrown up and climbed under fire, and the
//     ONAGER's breach; a BALLISTA to thin the men on the walls;
//   * wall TOWERS that loose on whatever comes close, and boiling OIL over the
//     gatehouse of a proper fortress;
//   * the PLAZA: hold the middle of the place, uncontested, long enough, and it
//     is yours; and a CLOCK, after which the attackers have failed.
// Every name, number and line here is ours. The walls are the freestanding
// forts of v11.50 (stockade, fort, fortress), so a siege is fought over a
// real square of the March.
//
// ── THE PLANE'S LAWS, WHICH ARE NOT A JOKE (MOSTLY) ───────────────────────
// `data.js` PLANE_TRAITS has given every plane its gravity, time, magic and
// morphic law since the beginning, and until now only a rider's stride cared.
// An engine is a machine for arguing with gravity, so here it cares too:
//   gravity light       a stone carries half as far again, arrives gently, and
//                       wanders; now and then one simply keeps going up
//   gravity heavy       short and steep, and it lands like the plane means it
//   gravity subjective  "down is a matter of conviction": a crew that believes
//                       lands true; a wavering crew's stone loses faith in
//                       mid-air and drifts off like a dropped glove
//   time swift/slow     the reload, quicker or later
//   time erratic        the reload keeps its own appointments
//   magic wild          one stone in a while leaves the arm and arrives as
//                       something else entirely (no damage; much comment)
//   morphic static      the walls do not consent to be breached: they take
//                       far less from every stone
//   morphic highly      the walls are suggestions: they break easier and grow
//                       back while nobody is looking
// and the plane's own quirks: the Ember Wastes' ash falls upward, so the fire
// pots ride the updraft further; and the Brass Bureau requires every engine to
// be stamped (Form S-9, Siege, Engines of) before it may loose.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   planeLaws(planeId)            the plane's laws as engine factors + lines
//   makeSiege(bf, opts)           walls, gate, towers, engines, plaza on a field
//   before(bf)                    snapshot (call before advanceTactical)
//   tick(bf, dt)                  the walls, engines, towers, oil and plaza
//   result(bf)                    'taken' | 'held' | null
//   overlay(bf, cam, W, H)        the CP437 marks to plot (walls, engines, stones)
//   status(bf)                    one line for the bar
// Pure but for `bf` itself: no globals, seeded by bf.seed.
// ============================================================================

import { project, isShooter, killMarks, MELEE, fieldCount } from './battlefield.js';   // V1156_FRONTAGE_ADOPTED — the field's model decides whether mass is already told
import { traitsFor, familyKey } from './data.js'; // V1182_FARREAD
import { farLaw } from './farther.js';
import { frontTrace } from './fortcraft.js';   // V1156_DXF_WALLS - the wall follows the fortification's plan
import * as FOOT from './fortfoot.js';   // V1207_FOOTPRINT - the whole plan on the field, not its front
import * as CONFORM from './fortconform.js';   // V1220_CONFORM - the fort takes its ground: the seat, the hug, the cliff, the neck ditch
import * as MOAT from './fortwater.js';
import { isFlyingUnit } from './mounttraits.js';   // V1226_FLYING_MOUNTS   // V1221_WATER - the plan's ditch dug into the ground; a moat wet only where water can reach it
import * as SW from './siegeworks.js';   // V1222_ENGINES - the siege train tripled: sappers, the mine, the bore, the crow, the trebuchet, the bombard ...
import * as PS from './planesiege.js';   // V1249_PLANE_SIEGE — planar fort geometry, altered engines, countermining & battle-march scars
import { layGround, siteLine, terrainPace } from './sites.js';   // V1168_LIE_OF_THE_LAND — where the wall stands, and what the ground does for it; V1168_GO_ROUND — the going beyond its ends

/** The walls, by the March's fort stages (v11.50 FORTS). */
export const WALLS = {
  stockade: { id: 'stockade', name: 'a stockade', stuff: 'timber', segHp: 60, gateHp: 55, towers: 0, oil: false, height: 1.6 },
  fort: { id: 'fort', name: 'a fort', stuff: 'timber and earth', segHp: 110, gateHp: 95, towers: 2, oil: false, height: 2.2 },
  fortress: { id: 'fortress', name: 'a fortress', stuff: 'stone', segHp: 200, gateHp: 150, towers: 4, oil: true, height: 3.0 },
};
export const LEVEL_WALLS = [null, 'stockade', 'fort', 'fortress'];

/** The engines. Rams, towers and ladders go with a company; onagers and ballistae stand alone. */
export const ENGINES = {
  ram: { id: 'ram', name: 'a ram', glyph: '►', hp: 160, rate: 8 },
  tower: { id: 'tower', name: 'a siege tower', glyph: '▲', hp: 110, dock: 6 },
  ladders: { id: 'ladders', name: 'ladders', glyph: '╫', hp: 1, climb: 5 },
  onager: { id: 'onager', name: 'an onager', glyph: '¥', hp: 60, range: 30, reload: 6, dmg: 24, hit: 0.55 },
  ballista: { id: 'ballista', name: 'a ballista', glyph: '┬', hp: 45, range: 34, reload: 4, kill: 0.025, hit: 0.6 },
};

export const WALL_Z = 8;          // the wall stands this far toward the defender from the middle
export const FRIENDLY_PEAK = 12;   // V1163_OUTSIDE — a town engine shoots from the wall, higher than an attacker onager
export const FACE = 2.0;          // a blocked company stands this far off the wall (melee reach is 3.4 across)
export const SEGMENTS = 12;
export const TRACE_DEPTH = 3;      // V1156_DXF_WALLS — the plan's front bends the wall at most this far either way
Object.assign(ENGINES, SW.NEW_ENGINES, ARSENAL.ARSENAL_ENGINES, { noderam: PS.NODERAM_DEF });   // V1226_SIEGE_DIVERSITY + V1249_PLANE_SIEGE (Node-Ram)

/** V1156_DXF_WALLS — how far toward the defender the wall stands at x: WALL_Z, bent by the plan's front. */
// V1226_HARMONIZE_SCALE
export function wallAt(siege, x) {
  const F = siege && siege.foot;
  const T = siege && siege.trace;
  const bow = (siege && siege.arc) ? -siege.arc * (1 - Math.min(1, (x / siege.X) * (x / siege.X))) : 0;
  const hug = siege && siege.hug ? CONFORM.hugAt(siege.hug, x) : 0;
  if (F && F.closed && typeof F.frontZ === 'function') return F.frontZ(x) + bow + hug;
  if (!T) return WALL_Z + bow + hug;
  const u = Math.max(-1, Math.min(1, x / siege.X));
  const f = ((u + 1) / 2) * (T.off.length - 1);
  const k = Math.min(T.off.length - 2, Math.floor(f));
  return WALL_Z + (T.off[k] + (T.off[k + 1] - T.off[k]) * (f - k)) * T.scale + bow + hug;
}
export const PLAZA_DEPTH = 8;     // the plaza lies this far inside the wall
export const PLAZA_HOLD = 12;     // seconds held uncontested to take the place
export const LIMIT = 600;         // seconds before the attackers have failed — V1173_SIEGE_CLOCK (Douglas, 2026-10-22: 300 -> 600)
// measured v11.51: at 0.03 a volley two towers took ~900 men in 30s and broke every assault at the wall
const TOWER_RANGE = 14, TOWER_RELOAD = 2.6, TOWER_KILL = 0.006;
const OIL_KILL = 0.015;   // a company under the gatehouse loses a man in seventy a second

// ---------------------------------------------------------------------------
// THE PLANE'S LAWS
// ---------------------------------------------------------------------------

/** The plane's laws, read as engine factors, with the lines a herald would say about them. */
export function planeLaws(planeId) {
  const t = traitsFor(planeId || 'material');
  const L = { range: 1, dmg: 1, scatter: 1, reload: 1, erratic: false, conviction: false,
    lost: 0, transmute: 0, wallTake: 1, regrow: 0, permit: 0, loft: false, lines: [] };
  const g = t.gravity && t.gravity.id, tm = t.time && t.time.id, mg = t.magic && t.magic.id, mo = t.morphic && t.morphic.id;
  if (g === 'light') { L.range = 1.45; L.dmg = 0.8; L.scatter = 1.35; L.lost = 0.05; L.lines.push('Light gravity: the stones carry half as far again and arrive gently, when they arrive.'); }
  if (g === 'heavy') { L.range = 0.7; L.dmg = 1.35; L.scatter = 0.85; L.lines.push('Heavy gravity: every stone falls short and steep, and lands like the plane means it. The onagers must come close.'); }
  if (g === 'subjective') { L.conviction = true; L.lines.push('Subjective gravity: a stone falls only as truly as its crew believes it will.'); }
  if (tm === 'swift') { L.reload = 0.7; L.lines.push('Swift time: the engines wind before the crews have finished swearing at them.'); }
  if (tm === 'slow') { L.reload = 1.4; L.lines.push('Slow time: every reload is late, on both sides of the wall.'); }
  if (tm === 'erratic') { L.erratic = true; L.lines.push('Erratic time: a reload may finish before it was begun.'); }
  if (mg === 'wild') { L.transmute = 0.06; L.lines.push('Wild magic: not every stone that leaves the arm is a stone when it lands.'); }
  if (mo === 'static') { L.wallTake = 0.6; L.lines.push('A static plane: the walls do not consent to be breached, and take little from any stone.'); }
  if (mo === 'highly') { L.wallTake = 1.25; L.regrow = 0.9; L.lines.push('A highly morphic plane: the walls are suggestions. They break easier, and grow back while nobody is looking.'); }
  const id = String(planeId || '');
  const fam = familyKey(id || 'material'); // V1182_FARREAD
  const hit = (name) => id === name || fam === name;
  if (hit('fire') || hit('kiln')) { L.loft = true; L.range *= 1.15; L.lines.push('The ash falls upward here, and the fire pots ride it further than any crew has paced.'); }
  if (hit('bureau') || hit('gilded')) { L.permit = 8; L.lines.push('The Bureau requires Form S-9 (Siege, Engines of) for every engine. A stamp descends, eventually.'); }
  const law = farLaw(fam);
  if (law && law.permit && !L.permit) { L.permit = law.permit; if (law.siege) L.lines.push(law.siege); }
  return L;
}

// ---------------------------------------------------------------------------
// A SMALL SEEDED HAND
// ---------------------------------------------------------------------------

function roll(s) {
  s.rng = (Math.imul(s.rng >>> 0, 1103515245) + 12345) >>> 0;
  return s.rng / 4294967296;
}
function reloadOf(s, base) {
  const L = s.laws;
  return base * L.reload * (L.erratic ? 0.35 + roll(s) * 1.75 : 1) * (0.9 + roll(s) * 0.2);
}

// ---------------------------------------------------------------------------
// THE SIEGE, LAID OUT
// ---------------------------------------------------------------------------

/**
 * Lay walls, gate, towers, engines and a plaza on a great field.
 * opts: { level: 1..3 | 'stockade'|'fort'|'fortress', defender: 'left'|'right', planeId,
 *         engines: { ram, tower, ladders, onager, ballista }, name }
 */
export function makeSiege(bf, opts = {}) {
  const wid = typeof opts.level === 'number' ? LEVEL_WALLS[Math.max(1, Math.min(3, opts.level | 0))] : (opts.level || 'stockade');
  const W0 = WALLS[wid] || WALLS.stockade;
  // the fortification's kind (fortcraft.siegeTraits): its walls are the stage's, bent by what it is
  let K = opts.kind || null;
  if (K && K.composite) K = FOOTC.traitsOfComposite(K.composite, K);
  const PPROF = PS.fortProfile(opts.planeId);   // V1249_PLANE_SIEGE
  const baseTowers = K && K.towers != null ? Math.min(6, K.towers | 0) : W0.towers;
  const W = Object.assign({}, W0, {
    segHp: Math.round(W0.segHp * ((K && K.segMul) || 1) * (PPROF.wallHpMult || 1)),
    gateHp: Math.round(W0.gateHp * ((K && K.gateMul) || 1) * (PPROF.wallHpMult || 1)),
    towers: Math.max(0, Math.min(6, baseTowers + (baseTowers > 0 || PPROF.towerBonus > 0 ? (PPROF.towerBonus | 0) : 0))),
    oil: !!((K && K.oil) || W0.oil),
    stuff: (K && K.stuff) || W0.stuff, name: (K && K.name) || W0.name,
  });
  const defender = opts.defender === 'left' ? 'left' : 'right';
  const attacker = defender === 'left' ? 'right' : 'left';
  const s = defender === 'right' ? 1 : -1;     // the defender's sign along z
  const FX = ((bf.g && bf.g.extentX) || 24);   // the field's half-width
  // V1168_LIE_OF_THE_LAND — on a site the wall closes only the open front (sites.js `half` of the field); past its
  // ends the ground is the wall: rock, a drop, water, mire or thicket, which a company may cross, slowly. Without a
  // site the wall runs the field's width and on as ditch and bank, as it always did.
  const site = opts.site && opts.site.id && opts.site.id !== 'level' ? opts.site : null;
  const X = site ? Math.max(8, Math.round(FX * site.half * 10) / 10) : FX;
  const segW = (X * 2) / SEGMENTS;
  const gateSeg = Math.floor(SEGMENTS / 2);
  const segs = [];
  for (let i = 0; i < SEGMENTS; i++) {
    segs.push({ i, x0: -X + i * segW, x1: -X + (i + 1) * segW, hp: W.segHp, hp0: W.segHp,
      breached: false, docked: false, laddered: false, gate: i === gateSeg });
  }
  const towers = [];
  const tx = W.towers >= 6 ? [-20, -12, -4, 4, 12, 20] : W.towers >= 4 ? [-16, -6, 6, 16] : W.towers >= 2 ? [-6, 6] : W.towers === 1 ? [0] : [];
  for (const x of tx) towers.push({ x: Math.round(x * (X / FX) * 10) / 10, hp: 80, hp0: 80, reload: 1 + towers.length * 0.4, down: false });   // V1168_LIE_OF_THE_LAND — towers stand along the wall's own span
  const laws = planeLaws(opts.planeId);
  // V1156_DXF_WALLS — the plan's front, scaled from its width to the field's and held within TRACE_DEPTH (shape kept)
  let trace = null;
  const T0 = opts.trace || (K && K.id ? frontTrace(K.id) : null);
  if (T0 && T0.off && T0.off.length > 1) {
    const span = Math.max(...T0.off.map((v) => Math.abs(v))) * 2 * X;
    const scale = 2 * X * (span > TRACE_DEPTH ? TRACE_DEPTH / span : 1);
    trace = { off: T0.off.slice(), scale, from: K && K.id };
  }
  // V1186_FORTRESS / V1194_CIRCULAR_WALLS — an enclosed fort fights enclosed; a bare terrain site (flank: rock) keeps open ends
  const enc = opts.enclosure || (K && K.enclosure) || (!K && !site ? { closed: true, depth: 0.75 } : null);
  const enclosed = !!(enc && enc.closed && !(site && site.flank === 'rock'));
  // V1207_FOOTPRINT - the plan's own outline, scaled to the field. A ringfort is a ring, a tulou an oval, a
  // concentric castle a rounded court with a ward inside; the box below stands only when a plan has no outline.
  const foot = (enclosed && K && K.id) ? (K.composite ? FOOTC.compose(K.composite, X, WALL_Z, FOOTC.crestOf(bf.ground, X, WALL_Z)) : FOOT.footprint(K.id, X, WALL_Z)) : null;   // V1216_COMPOSITE; V1239_RIDGE_COMPOSITE - strung along the ground's crest
  const shaped = !!(foot && foot.closed && foot.outer && foot.outer.pts.length >= 4);
  const encDepth = enclosed ? (shaped ? Math.round(foot.depth * 10) / 10 : Math.max(12, Math.min(30, Math.round(2 * X * (enc.depth || 0.75))))) : 0;
  const encBackZ = WALL_Z + encDepth;
  const returns = [];
  if (enclosed && shaped) {
    const mkRet = (side, x, z, z0, z1, x0, x1) => ({ side, x, z, z0, z1, x0, x1, hp: W.segHp, hp0: W.segHp, breached: false, docked: false, laddered: false, gate: false, ret: true });
    for (const r of FOOT.returnsOf(foot, X, WALL_Z)) returns.push(Object.assign(mkRet(r.side, r.x, r.z, r.z0, r.z1, Math.min(r.x0, r.x1), Math.max(r.x0, r.x1)), { ax: r.ax, az: r.az, bx: r.bx, bz: r.bz, foot: true }));
  } else if (enclosed) {
    const mkRet = (side, x, z, z0, z1, x0, x1) => ({ side, x, z, z0, z1, x0, x1, hp: W.segHp, hp0: W.segHp, breached: false, docked: false, laddered: false, gate: false, ret: true });
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
      const za = WALL_Z + (encDepth * i) / 4, zb = WALL_Z + (encDepth * (i + 1)) / 4;
      returns.push(mkRet(sd < 0 ? 'left' : 'right', sd * X, (za + zb) / 2, za, zb, sd * X, sd * X));
    }
    for (let i = 0; i < 6; i++) {
      const xa = -X + (2 * X * i) / 6, xb = -X + (2 * X * (i + 1)) / 6;
      returns.push(mkRet('back', (xa + xb) / 2, encBackZ, encBackZ, encBackZ, xa, xb));
    }
  }
  // V1188_INNER_LINE — a concentric plan's second wall, inset all round; shallow plans keep one line
  const INSET = 7;
  const innerX = X - INSET, innerFrontZ = WALL_Z + INSET, innerBackZ = encBackZ - INSET;
  const innerWard = (enclosed && K && K.concentric && encDepth - 2 * INSET >= 14 && innerX >= 9)
    ? { inset: INSET, x: innerX, frontZ: innerFrontZ, backZ: innerBackZ } : null;
  const innerReturns = [];
  if (innerWard) {
    const mkIn = (side, x, z, z0, z1, x0, x1) => ({ side, x, z, z0, z1, x0, x1, hp: W.segHp, hp0: W.segHp, breached: false, docked: false, laddered: false, gate: false, ret: true, inner: true });
    for (let i = 0; i < 6; i++) { const xa = -innerX + (2 * innerX * i) / 6, xb = -innerX + (2 * innerX * (i + 1)) / 6; innerReturns.push(mkIn('ifront', (xa + xb) / 2, innerFrontZ, innerFrontZ, innerFrontZ, xa, xb)); innerReturns.push(mkIn('iback', (xa + xb) / 2, innerBackZ, innerBackZ, innerBackZ, xa, xb)); }
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const za = innerFrontZ + ((innerBackZ - innerFrontZ) * i) / 3, zb = innerFrontZ + ((innerBackZ - innerFrontZ) * (i + 1)) / 3; innerReturns.push(mkIn(sd < 0 ? 'ileft' : 'iright', sd * innerX, (za + zb) / 2, za, zb, sd * innerX, sd * innerX)); }
  }
  // V1208_INNER_FOOT - the plan's own inner ward (foot.inner[0]) fights as a second line when no rectangle ward was made: its courses are
  // returns of their own (onagers range them once the outer stands open; ladders and towers take them), the garrison stands within.
  const innerWards = [];
  let innerFoot = null;
  if (enclosed && shaped && !innerWard && foot.inner && foot.inner.length && foot.inner[0].closed && foot.inner[0].pts.length >= 4) {
    const addInnerWard = (ring, wi, roleMul) => {
      if (!ring || !ring.closed || !ring.pts || ring.pts.length < 4) return null;
      const zsI = ring.pts.map((p) => p[1]);
      const fz = Math.min(...zsI), bz = Math.max(...zsI);
      if (!(bz - fz > 1.2)) return null;
      const wf = { pts: ring.pts, closed: true, frontZ: fz, backZ: bz, role: ring.role || 'citadel', stuff: ring.stuff || W.stuff, ward: wi };
      const baseMul = W.stuff ? (FOOTC.stuffHpMul(wf.stuff) / FOOTC.stuffHpMul(W.stuff)) : 1;
      const hpW = Math.max(20, Math.round(W.segHp * roleMul * baseMul));
      const start = innerReturns.length;
      const mkIF = (r) => ({ side: 'ifoot', x: r.x, z: r.z, z0: r.z0, z1: r.z1, x0: Math.min(r.x0, r.x1), x1: Math.max(r.x0, r.x1), hp: hpW, hp0: hpW, breached: false, docked: false, laddered: false, gate: false, ret: true, inner: true, foot: true, ward: wi, role: wf.role, stuff: wf.stuff, ax: r.ax, az: r.az, bx: r.bx, bz: r.bz });
      for (const r of FOOT.returnsOf({ outer: ring, backZ: bz, depth: bz - fz }, X, -1e9)) innerReturns.push(mkIF(r));
      const added = innerReturns.slice(start);
      if (added.length && bz - fz > 4) { const gi = added.reduce((a, b) => (a.z < b.z ? a : b)); gi.gate = true; gi.open = true; }
      innerWards.push(wf);
      return wf;
    };
    innerFoot = addInnerWard(foot.inner[0], 0, foot.composite ? 1.15 : 1);
    if (foot.composite) {
      for (const g of segs) {
        if (g.gate) continue;
        const mx = (g.x0 + g.x1) / 2;
        g.stuff = FOOTC.elementStuffAt(foot, mx, foot.frontZ(mx));
        const m = FOOTC.stuffHpMul(g.stuff) / FOOTC.stuffHpMul(W.stuff);
        g.hp = g.hp0 = Math.max(20, Math.round(g.hp0 * m));
      }
      for (const r of returns) {
        r.stuff = FOOTC.elementStuffAt(foot, r.x, r.z);
        const m = FOOTC.stuffHpMul(r.stuff) / FOOTC.stuffHpMul(W.stuff);
        r.hp = r.hp0 = Math.max(20, Math.round(r.hp0 * m));
      }
      for (const tw of towers) {
        tw.stuff = FOOTC.elementStuffAt(foot, tw.x, foot.frontZ(tw.x));
      }
      const seenRole = new Set(['citadel']);
      for (let k = 1; k < foot.inner.length && innerWards.length < 3; k++) {
        const wr = foot.inner[k];
        if (!wr || !wr.closed || wr.role === 'landwall') continue;
        if (wr.role !== 'palace' && seenRole.has(wr.role)) continue;
        const wxs = wr.pts.map((p) => p[0]);
        const wzs = wr.pts.map((p) => p[1]);
        const cx = (Math.min(...wxs) + Math.max(...wxs)) / 2;
        const cz = (Math.min(...wzs) + Math.max(...wzs)) / 2;
        if (FOOT.inside(foot.inner[0].pts, cx, cz)) continue;
        if (addInnerWard(wr, innerWards.length, wr.role === 'palace' ? 0.95 : 0.8)) seenRole.add(wr.role);
      }
    }
  }
  if (K && K.regrow) laws.regrow = Math.max(laws.regrow, K.regrowShare != null ? 0.6 * K.regrowShare : 0.6);
  if (K && K.flank) laws.flankTowers = true;                                 // bastions and flanking fire: the towers reload quicker
  const siege = {
    walls: W, defender, attacker, s, X, segW, z: s * WALL_Z, trace,   // V1156_DXF_WALLS
    ends: !!site, site: site ? site.id : null, arc: site ? site.arc : 0,   // V1168_LIE_OF_THE_LAND
    gate: { x: (segs[gateSeg].x0 + segs[gateSeg].x1) / 2, hp: W.gateHp, hp0: W.gateHp, broken: false },
    segs, towers, engines: [], flights: [], lines: [],
    laws, planeProfile: PPROF, rng: ((bf.seed | 0) ^ 0x51e6e) >>> 0 || 1,   // V1249_PLANE_SIEGE
    plaza: { x: 0, z: s * (WALL_Z + PLAZA_DEPTH * ((K && K.plazaMul) || 1)), hold: 0 },
    kind: K,
    enclosure: enclosed ? { closed: true, depth: encDepth, backZ: encBackZ, shape: shaped ? foot.id : 'box' } : null, returns,   // V1186_FORTRESS; V1207_FOOTPRINT
    foot: shaped ? foot : null,   // V1207_FOOTPRINT - outer, inner, towers, gate, keep in field units (z unsigned)
    innerWard, innerReturns,   // V1188_INNER_LINE
    innerFoot,   // V1208_INNER_FOOT
    stairs: null,   // V1186_FORTRESS — filled below: gate and towers are the way down inside
    time: 0, limit: opts.limit || LIMIT, result: null, name: opts.name || W.name, said: {},
    contingencyOn: () => CONTINGENCY_ON,
    meleeBlocked: (a, b) => meleeBlocked(siege, a, b),   // V1226_FIXES4_SIEGE
    wallZ: (x) => wallAt(siege, x),   // V1227_ENGINE_AIM - siegeworks.engineAim asked for this and no siege carried it: every engine aimed at the constant 8, wherever a shaped fort's wall stood
  };
  // V1225_FORT_ON_SLOPE - on steep ground the hills are real whatever the site, so the fort takes its seat there too; and with or
  // without a seat the platform is cut (fortconform cuts it after the seat's shift; here when conform did nothing)
  const steepGround = !!(bf.ground && bf.ground.steep);
  const conformed = (site && !steepGround) ? null : CONFORM.conform(bf, siege, K, opts.planeId);
  if (steepGround && !siege.platform && typeof bf.ground.fortSeat === 'function') bf.ground = bf.ground.fortSeat(bf.ground, siege, { wallZ: WALL_Z });   /* V1222_MAGIC_SITING - the plane's magic moves the fort */   // V1220_CONFORM - before the garrison and the engines are placed
  // every company starts on its own side of the wall
  for (const u of bf.units) { u._sideIn = u.side === defender; u._innerIn = u.side === defender; }   // V1188_INNER_LINE — second bit, never overloaded
  for (const u of (defender === 'right' ? bf.right : bf.left)) u.morale = (u.morale != null ? u.morale : 1) + 0.25;   // behind walls
  siege.stairs = [siege.gate.x].concat(towers.map((t) => t.x));   // V1186_FORTRESS
  // the defenders stand inside it
  for (const u of (defender === 'right' ? bf.right : bf.left)) {
    if (siege.ends || enclosed) { u.ax = Math.max(-X + 2, Math.min(X - 2, u.ax)); u.vx = u.ax; }   // V1168_LIE_OF_THE_LAND — inside the span the wall closes; V1186_FORTRESS — inside the enclosure
    const wz = wallAt(siege, u.ax);   // V1156_DXF_WALLS
    if (s * u.az < wz + FACE + 1) u.az = s * (wz + FACE + 3 + (u.reserve ? 4 : 0));
    if (enclosed && s * u.az > encBackZ - FACE - 1) u.az = s * (encBackZ - FACE - 2);
    if (shaped) {   // V1207_FOOTPRINT - inside the plan's own outline, not the box's corners: drawn in toward the court
      const cz = WALL_Z + foot.depth * 0.5;
      for (let k = 0; k < 16 && !FOOT.inside(foot.outer.pts, u.ax, s * u.az); k++) { u.ax *= 0.85; u.az = s * (cz + (s * u.az - cz) * 0.85); }
      u.vx = u.ax;
    }
    if (innerWard) {   // V1188_INNER_LINE — the garrison stands in the inner ward
      u.ax = Math.max(-innerWard.x + 2, Math.min(innerWard.x - 2, u.ax)); u.vx = u.ax;
      if (s * u.az < innerWard.frontZ + FACE + 1) u.az = s * (innerWard.frontZ + FACE + 2 + (u.reserve ? 3 : 0));
      if (s * u.az > innerWard.backZ - FACE - 1) u.az = s * (innerWard.backZ - FACE - 2);
    }
    u.vz = u.az;
  }
  if (enclosed) siege.plaza.z = s * Math.min(s * siege.plaza.z, encBackZ - 5);
  if (shaped && !FOOT.inside(foot.outer.pts, siege.plaza.x, s * siege.plaza.z)) siege.plaza.z = s * (WALL_Z + foot.depth * 0.5);   // V1207_FOOTPRINT
  if (foot && foot.composite) { try { siege.cardLines = [].concat(FOOTC.captionOf(foot) || []); } catch (_) { /* the plain card */ } }   // V1216_COMPOSITE - the card speaks the composite
  if (shaped) siege.lines.push(`The walls close in the plan's own figure: ${foot.outer.pts.length} courses round, ${Math.round(foot.depth)} deep${foot.inner.length ? `, ${foot.inner.length === 1 ? 'a ward' : foot.inner.length + ' wards'} within` : ''}${foot.towers.length ? `, ${foot.towers.length} towers on the plan` : ''}.`);
  if (innerWard) { siege.plaza.z = s * Math.max(innerWard.frontZ + 7, Math.min(s * siege.plaza.z, innerWard.backZ - 7)); siege.lines.push('Inside stands a second wall of its own: the place must be taken twice.'); }   // V1188_INNER_LINE
  if (innerFoot) {   // V1208_INNER_FOOT - the plaza and the garrison within the plan's inner ward
    const cxI = innerFoot.pts.reduce((a, p) => a + p[0], 0) / innerFoot.pts.length, czI = (innerFoot.frontZ + innerFoot.backZ) / 2;
    if (!FOOT.inside(innerFoot.pts, siege.plaza.x, s * siege.plaza.z)) { siege.plaza.x = cxI; siege.plaza.z = s * czI; }
    for (const u of (defender === 'right' ? bf.right : bf.left)) { for (let k = 0; k < 16 && !FOOT.inside(innerFoot.pts, u.ax, s * u.az); k++) { u.ax = cxI + (u.ax - cxI) * 0.8; u.az = s * (czI + (s * u.az - czI) * 0.8); } u.vx = u.ax; u._innerIn = true; }
    siege.lines.push(`Within the circuit stands the plan's own inner ward, ${innerReturns.length} courses round: the place must be taken twice.`);
  }
  // the engines: rams, towers and ladders go with the attacker's companies, foot first
  const atk = attacker === 'left' ? bf.left : bf.right;
  const bearers = atk.filter((u) => !isShooter(u)).sort((a, b) => (b.men0 | 0) - (a.men0 | 0));
  const want = Object.assign({ ram: 1, tower: 0, ladders: 1, onager: 0, ballista: 0 }, opts.engines || {});
  // V1186_FORTRESS — ladders are unexciting and indispensable: an array that brings a ram
  // or a tower brings ladders too, unless the caller named them (0 stays 0 in a self-check).
  if (opts.engines && opts.engines.ladders == null && (((opts.engines.ram | 0) > 0) || ((opts.engines.tower | 0) > 0))) want.ladders = Math.max(1, want.ladders | 0);
  if (K && K.noLadders) { want.ladders = 0; want.tower = 0; }   // a cliff, a spire, a tower house: nothing to lean a ladder on
  if (K && K.noRam) want.ram = 0;                               // a tree-city's stair, a floating hold: no gate to beat
  if (K && K.frozenTime) siege.limit = Infinity;               // inside its walls the clocks have not moved
  if (K && K.falseWalls) {                                      // one stretch of the wall is not really there
    const cands = segs.filter((g) => !g.gate && Math.abs((g.x0 + g.x1) / 2) > 8);
    const pick = cands[Math.floor(roll(siege) * cands.length)];
    if (pick) pick.false = true;
  }
  // V1220_CONFORM - no ladder or tower is posted to a course that stands on a cliff (unless every course does)
  const open = (segs.some((g) => !g.gate && !g.cliff) ? segs.filter((g) => !g.gate && !g.cliff) : segs.filter((g) => !g.gate)).sort((a, b) => Math.abs((a.x0 + a.x1) / 2) - Math.abs((b.x0 + b.x1) / 2));
  // V1208_SIEGECRAFT - the doctrine's faces: each ladder/tower party is posted to the open course nearest its face (x fraction of the front),
  // so an escalade goes in on three faces and a breach on one; no faces -> the old centre-first order exactly.
  const faces = Array.isArray(opts.faces) && opts.faces.length ? opts.faces : null;
  let fi = 0;
  const openAtFace = () => {
    if (!faces || !open.length) return null;
    const fx = faces[fi++ % faces.length] * X;
    return open.slice().sort((a, b) => Math.abs((a.x0 + a.x1) / 2 - fx) - Math.abs((b.x0 + b.x1) / 2 - fx))[0];
  };
  let bi = 0, oi = 0, ramsGiven = 0;   // V1237_RAM_ANY_WALL
  const give = (id) => {
    const u = bearers[bi % Math.max(1, bearers.length)];
    if (!u) return;
    bi++;
    const E = ENGINES[id];
    const seg = (id === 'ram' && !(RAMWALL && ramsGiven++ > 0)) ? segs[gateSeg] : (openAtFace() || open[(oi++) % open.length]);   // V1208_SIEGECRAFT; V1237_RAM_ANY_WALL - the gate takes the first ram, every other ram a course
    siege.engines.push({ id, name: E.name, unit: u, seg: seg.i, hp: E.hp, work: 0, done: false, dead: false,
      x: u.ax, z: u.az, permit: laws.permit });
  };
  for (let n = 0; n < (want.ram | 0); n++) give(PPROF.nodeRamAvail && n === 0 ? 'noderam' : 'ram');   // V1249_PLANE_SIEGE — Node-Ram on Nodes/Void
  if (PPROF.active && PPROF.lines && PPROF.lines.length) for (const ln of PPROF.lines) siege.lines.push(ln);
  if (opts.siteScars) { const appliedScars = PS.applySiegeScarsToSiege(siege, opts.siteScars); if (appliedScars > 0) siege.lines.push(`Unmended siege scars remain (${appliedScars} open breach${appliedScars === 1 ? '' : 'es'} from earlier fighting).`); }
  for (let n = 0; n < (want.tower | 0); n++) give('tower');
  for (let n = 0; n < (want.ladders | 0); n++) give('ladders');
  for (const id of [...SW.WORKERS, ...ARSENAL.ARSENAL_WORKERS]) {   // V1222_ENGINES_CREWS - each worker its own party (a crew of SW.CREW men), from the lines to its course
    if (id === 'crow' && K && K.noLadders) continue;
    const lineZw = attacker === 'left' ? -((bf.g && bf.g.lineZ) || 15) - 3 : ((bf.g && bf.g.lineZ) || 15) + 3;
    for (let n = 0; n < (want[id] | 0); n++) {
      const E = ENGINES[id], seg = openAtFace() || open[(oi++) % open.length], x = (seg.x0 + seg.x1) / 2;
      siege.engines.push({ id, name: E.name, unit: null, self: true, seg: seg.i, hp: E.hp, work: 0, done: false, dead: false, x, z: lineZw, crew0: SW.CREW, crew: SW.CREW, men0: SW.CREW, men: SW.CREW, permit: laws.permit });
    }
  }
  const backZ = attacker === 'left' ? -((bf.g && bf.g.lineZ) || 15) - 3 : ((bf.g && bf.g.lineZ) || 15) + 3;
  for (const id of ['onager', 'ballista', ...SW.RANGED, ...ARSENAL.ARSENAL_RANGED]) {   // V1222_ENGINES - the trebuchet, the mangonel, the bombard, fire-pots, the springald at the lines
    for (let n = 0; n < (want[id] | 0); n++) {
      const E = ENGINES[id];
      siege.engines.push({ id, name: E.name, unit: null, seg: null, hp: E.hp, x: (n % 2 ? 1 : -1) * (4 + n * 5) + (id === 'ballista' ? 2 : 0),
        z: backZ, reload: 2 + n, done: false, dead: false, permit: laws.permit, shots: 0 });
    }
  }
  SW.attachCover(siege, want);   // V1222_ENGINES - the sow over the ram's crew, mantlets before the ladder parties
  if ((want.gallery | 0) > 0) {
    const carrier = siege.engines.find((e) => (e.id === 'ladders' || e.id === 'tower' || e.id === 'ram') && e.unit);
    if (carrier) siege.engines.push({ id: 'gallery', name: ARSENAL.ARSENAL_ENGINES.gallery.name, unit: carrier.unit, seg: carrier.seg, hp: ARSENAL.ARSENAL_ENGINES.gallery.hp, done: true, dead: false, x: carrier.x, z: carrier.z, permit: 0, cover: true });
  }
  siege.lines.push(`THE SIEGE OF ${String(siege.name).toUpperCase()}${K ? ` — ${K.name}` : ''}: ${W.stuff} walls, ${towers.length ? `${towers.length} towers, ` : ''}a gate${W.oil ? ' with oil over it' : ''}.`);
  if (K && K.from) siege.lines.push(`(${K.from}.)`);
  if (K && K.noLadders) siege.lines.push('There is nothing here to lean a ladder on. It must be the gate, or the engines.');
  if (K && K.noRam) siege.lines.push('There is no gate to beat. The way in is up, or over.');
  if (K && K.unbreachable) siege.lines.push('No stone the onagers throw will open these walls. They may still clear them.');
  if (K && K.falseWalls) siege.lines.push('Something about one stretch of this wall is not right. A company that reaches it may simply walk through.');
  if (K && K.shifting) siege.lines.push('The gate is not where it was a moment ago.');
  if (K && K.frozenTime) siege.lines.push('The clocks have stopped inside. No limit falls on this siege.');
  const kit = siege.engines.map((e) => e.name);
  if (kit.length) siege.lines.push(`The attackers bring ${listOf(kit)}. Rams to the gate, towers and ladders to the walls, the onagers to breach. Take the plaza and hold it ${PLAZA_HOLD} seconds; ${Math.round(siege.limit / 60)} minutes, or the walls have held.`);
  if (opts.doctrine) { siege.doctrine = opts.doctrine; siege.faces = faces; if (opts.doctrineLine) siege.lines.push(`THE WAY IN - ${String(opts.doctrineName || opts.doctrine).toUpperCase()}: ${opts.doctrineLine}`); }   // V1208_SIEGECRAFT; V1208_SIEGECRAFT_B
  for (const ln of laws.lines) siege.lines.push(ln);
  if (conformed) for (const ln of conformed.lines) siege.lines.push(ln);   // V1220_CONFORM - what the ground did to the fort
  siege.innerWards = innerWards;
  siege.wardFallen = {};
  if (foot && foot.composite) siege.lines.push(`A COMPOSITE SEAT (${foot.elements.length} works, tier ${foot.tier}): ${foot.stuff} core with joined wards.`);
  bf.siege = siege;
  if (site) {   // V1168_LIE_OF_THE_LAND — the site laid over the field's own ground
    bf.ground = layGround(bf.ground, site, { s, WX: X, wallZ: WALL_Z, plazaDepth: PLAZA_DEPTH * ((K && K.plazaMul) || 1), face: FACE, gateX: siege.gate.x });
    siege.lines.push(`THE GROUND: ${siteLine(site)}`);
  }
  const moat = MOAT.lay(bf, siege, K, (x) => wallAt(siege, x), opts.planeId, opts.around || null);   // V1237_MOAT_SENSE - the terrain beside the fort   // V1221_WATER - dug last: after the fort took its ground and a site laid its own; V1222_MOAT_FLUIDS - the plane's fluid, its morphic trait
  if (moat) { siege.moat = { wet: moat.wet, planned: moat.planned, dist: moat.dist, fluid: moat.fluid, dug: moat.dug, highly: !!moat.highly, ring: moat.ring || null /* V1236_FORT_CARD - the ring's record kept */ }; for (const ln of moat.lines) siege.lines.push(ln); }   // V1222_MOAT_FLUIDS
  if (bf.ground && typeof bf.ground.readopt === 'function') bf.ground.readopt(bf.ground);   // V1225_FORT_ON_SLOPE - one height function after the site, the ditch and the moat
  if (siege.platform && siege.platform.bands) {   // V1236_FORT_CARD - V1236_TERRACES / V1236_ABUT
    const tb = siege.platform.bands.filter((b) => !b.abut).length;
    siege.lines.push(`THE FORT STANDS ON ITS TERRACES: ${tb} stepped down its hill, each cut and filled level, the curtain stepping bay by bay; a scarp below the wall, a graded road to the gate.`);
    if (siege.platform.abutted) siege.lines.push(`It abuts the mountain: ${siege.platform.abutted} course${siege.platform.abutted === 1 ? '' : 's'} at its high end ${siege.platform.abutted === 1 ? 'is' : 'are'} the rock itself, and no ladder reaches ${siege.platform.abutted === 1 ? 'it' : 'them'}.`);
  } else if (siege.platform) siege.lines.push('THE FORT STANDS ON ITS PLATFORM: the hill cut and filled level under every course, a scarp below the wall, a graded road to the gate.');
  siege.planeId = opts.planeId || null;   // V1222_ENGINES - the plane's laws bind the sappers and the mine (a static plane is not dug)
  EMPLACEMENTS.seatEmplacements(bf, siege, (s0, x0) => wallAt(s0, x0));
  if (typeof EMPLACEMENTS.seatCompositeEmplacements === 'function') EMPLACEMENTS.seatCompositeEmplacements(bf, siege);
  return siege;
}

/** The player's companies stand a little outside their own gate. The town keeps one company inside, and its engines shoot from the wall. */
export function arrayOutside(bf) {
  const siege = bf && bf.siege;
  if (!siege) return false;
  const s = siege.s;
  const def = siege.defender === 'left' ? bf.left : bf.right;
  if (!def || !def.length) return false;
  const gz = wallAt(siege, siege.gate.x);
  const outZ = s * (gz - FACE - 3);
  const n = def.length;
  def.forEach((u, i) => {
    u._field = true;
    u._garrison = false;
    u._sideIn = false;
    u.az = outZ;
    u.vz = outZ;
    u.ax = siege.gate.x + (i - (n - 1) / 2) * 2.2;
    u.vx = u.ax;
    u.order = 'hold';
    u.targetX = null;
    u.targetZ = null;
  });
  const src = def[0];
  const men = Math.max(40, Math.round((src.men0 || src.men || 80) * 0.35));
  const gar = Object.assign({}, src, {
    i: def.length, _garrison: true, _field: false, _sideIn: true,
    men, men0: men, ax: siege.gate.x, vx: siege.gate.x,
    az: s * (gz + FACE + 4), vz: s * (gz + FACE + 4),
    order: 'hold', targetX: null, targetZ: null, inCombat: false, broken: false,
  });
  def.push(gar);
  if (Array.isArray(bf.units)) bf.units.push(gar);
  const zWall = s * gz;
  for (const [id, x] of [['onager', siege.gate.x - 6], ['ballista', siege.gate.x + 6]]) {
    const E = ENGINES[id];
    siege.engines.push({
      id, name: E.name, unit: null, seg: null, hp: E.hp, x, z: zWall,
      reload: 1.2, done: false, dead: false, permit: 0, shots: 0, friendly: true, high: true,
    });
  }
  siege.lines.push('You are not quite inside. Your companies stand a little outside the gate. The town is with you, and its engines shoot from the wall.');
  return true;
}

function listOf(names) {
  const c = {};
  for (const n of names) c[n] = (c[n] | 0) + 1;
  const parts = Object.entries(c).map(([n, k]) => (k > 1 ? `${k} × ${n.replace(/^an? /, '')}` : n));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
}

// ---------------------------------------------------------------------------
// WHERE A COMPANY MAY CROSS
// ---------------------------------------------------------------------------

/** The segment under x (null beyond the wall's ends: the wall runs to the field's edge as ditch and bank). */
export function segAt(siege, x) {
  const i = Math.floor((x + siege.X) / siege.segW);
  return i >= 0 && i < SEGMENTS ? siege.segs[i] : null;
}

// V1168_GO_ROUND — where the wall stops short of the field, the ground beyond its ends is a way in too: slow,
// but open. A company the field's general commands (the right side, or either under autoAdvance), held at the
// wall with no gate or breach nearer than the going round costs, is sent round the nearer end: one company to an
// end at a time. Behind the wall's line it is released to fight on as the field commands. Going whose pace is
// under GO_ROUND_PACE (deep water, 0.22) is not tried. A click on the company takes it back.
export const GO_ROUND_PACE = 0.4;
function steerRound(siege, u, side) {
  const x = side * (siege.X + 3);
  u.order = 'move'; u.targetX = x; u.targetZ = siege.s * (wallAt(siege, x) + FACE + 3); u.targetUnit = null;
  u._siegeSteer = true;
}
function goRound(bf, siege, atk) {
  if (!siege.ends || siege.enclosure || !bf.ground || !bf.ground.at) return;   // V1186_FORTRESS — an enclosed fort has no end to go round
  const s = siege.s, X = siege.X;
  for (const u of atk) {   // the companies already going round
    if (!alive(u) || !u._goRound) continue;
    if (u._playerOrder) { u._goRound = 0; continue; }
    if (u._sideIn) {
      u._goRound = 0;
      if (u._siegeSteer) { u._siegeSteer = false; u.order = 'hold'; u.targetX = null; u.targetZ = null; }
      continue;
    }
    if (!u.order || u.order === 'hold') steerRound(siege, u, u._goRound);   // a lapsed move is given again
  }
  for (const u of atk) {
    if (!alive(u) || !u.atWall || u._goRound || u._sideIn || u._playerOrder) continue;
    if (!(u.side === 'right' || bf.autoAdvance)) continue;   // the rider's own companies go where he sends them
    if (siege.engines.some((e) => e.unit === u && !e.done && !e.dead)) continue;   // a ram's or a ladder's company stays with its engine
    const side = u.ax < 0 ? -1 : 1;
    if (atk.some((f) => alive(f) && f._goRound === side)) continue;
    const pace = terrainPace(bf.ground.at(side * (X + 2), s * wallAt(siege, side * X)));
    if (pace < GO_ROUND_PACE) continue;
    const endX = side * (X + 3);
    const px = nearestPassage(siege, u.ax);
    if (px != null && Math.abs(px - u.ax) <= Math.abs(endX - u.ax) / pace) continue;   // a way through is nearer than the going round
    u._goRound = side;
    steerRound(siege, u, side);
    say(siege, `round:${side}`, 'A company leaves the wall to go round its end, over the ground beyond it.');
  }
}

// ---------------------------------------------------------------------------
// V1222_SIEGE_CONTINGENCY - every way in the field has, whoever made it; a company held at the wall pivots to the cheapest, or waits
// by the work. (graft_v1222_contingency.py's docstring holds the measurement and the history.)
// ---------------------------------------------------------------------------
let CONTINGENCY_ON = true;
/** The knob: off is 12.21's behaviour exactly. */
export function setContingency(v) { CONTINGENCY_ON = !!v; return CONTINGENCY_ON; }
export function contingencyOn() { return CONTINGENCY_ON; }   // V1226_FIXES4_SIEGE
export const PIVOT_REPLAN = 0.5;     // seconds between a company's re-plans (a live way is kept four times as long)
export const PIVOT_WALK = 3.2;       // paces a second along the wall, to cost a way
export const PIVOT_PRESS = 2;        // seconds of cost for each company already headed to the same way (the press spreads)
const PIVOT_SAYS = {
  gate: 'A company turns from the wall and goes for the gate, now that it is down.',
  breach: 'A company that was pressing a whole stretch of wall turns along it and pours in through the breach.',
  postern: 'A company finds the way another found, and goes in by it.',
  tower: 'A company climbs the tower another company left standing at the wall: it is theirs too now.',
  ladders: 'A company goes up the ladders another company left against the wall.',
  wait: 'The companies with no way in stand by the work at the wall, ready to follow it in.',
};
/** Every way through the front the field has now, whoever made it. */
export function waysIn(siege) {
  const out = [];
  if (siege.gate.broken || siege.gate.open) out.push({ key: 'gate', kind: 'gate', x: siege.gate.x, climb: 0 });
  for (const g of siege.segs) {
    if (g.gate) continue;
    const x = (g.x0 + g.x1) / 2;
    if (g.breached) out.push({ key: 'b' + g.i, kind: 'breach', x, climb: 0 });
    else if (g.found) out.push({ key: 'p' + g.i, kind: 'postern', x, climb: 0 });
    else if (g.docked) out.push({ key: 't' + g.i, kind: 'tower', x, climb: 1.5 });
    else if (g.laddered) out.push({ key: 'l' + g.i, kind: 'ladders', x, climb: 3 });
  }
  // V1226_SIEGE_WITS - the side and rear walls of a closed fort: an open return is a way in too (x and u in fort space; `side` marks it)
  if (WITS_ON && siege.enclosure) (siege.returns || []).forEach((r, i) => {
    if (r.inner || r.z < WALL_Z + 1.0 || (r.z < WALL_Z + 2.5 && Math.abs(r.x) < siege.X - 1.0)) return;
    // V1226_FIXES2_SIEGE
    const pushRet = (tag, kind, climb) => out.push({ key: tag + i, kind, x: r.x, u: r.z, side: true, climb, rside: r.side, foot: !!r.foot, ax: r.ax, az: r.az, bx: r.bx, bz: r.bz });   // V1226_SIEGE_WITS_LEG_FIX
    if (r.breached) pushRet('r', 'breach', 0);
    else if (r.docked) pushRet('rt', 'tower', 1.5);
    else if (r.laddered) pushRet('rl', 'ladders', 3);
  });
  return out;
}

// V1226_SIEGE_WITS ------------------------------------------------------------------------------------------------------------
let WITS_ON = true;
/** The knob: off is 12.25's behaviour exactly. */
export function setWits(v) { WITS_ON = !!v; return WITS_ON; }
export const NOTICE = 18;          // a company whose click is spent notices a way in within this walk of it
export const WITS_SWITCH = 1.5;    // a kept way is left for a new one only if the new one is this many seconds cheaper
/** The walk to a way in a side or rear wall: round the fort's corner if the company stands before the front, to the ground outside the way, then in. */
// V1227_WALLAT_WAYS - shape-aware frontZ while preserving WALL_Z + 2.8 band and frontClear minimum across center/unit/way
function legsTo(siege, u, w) {
  const fzMid = wallAt(siege, 0), fzW = wallAt(siege, w.x), fzU = wallAt(siege, u.ax);
  const E = siege.enclosure, midU = E ? (fzMid + E.backZ) / 2 : fzMid + 6;
  const pts = siege.foot && siege.foot.closed && siege.foot.outer ? siege.foot.outer.pts : null;
  let nx, nu;
  const cl = w.foot && w.ax != null ? Math.hypot(w.bx - w.ax, w.bz - w.az) : 0;
  if (cl > 1e-6 && pts) {   // V1226_SIEGE_WITS_LEG_FIX - true outward chord normal, verified against the closed outline
    const tx = (w.bx - w.ax) / cl, tu = (w.bz - w.az) / cl;
    const n1x = -tu, n1u = tx;
    if (!FOOT.inside(pts, w.x + n1x * 0.25, w.u + n1u * 0.25)) { nx = n1x; nu = n1u; }
    else { nx = tu; nu = -tx; }
  } else if (w.rside === 'left') { nx = -1; nu = 0; }
  else if (w.rside === 'right') { nx = 1; nu = 0; }
  else if (w.rside === 'back') { nx = 0; nu = 1; }
  else { const ox0 = w.x, ou0 = w.u - midU, far = Math.hypot(ox0, ou0) || 1; nx = ox0 / far; nu = ou0 / far; }
  const maxX = Math.max(siege.X, pts ? Math.max(...pts.map((p) => Math.abs(p[0]))) : 0);
  const backZ = Math.max(E ? E.backZ : fzMid + 6, pts ? Math.max(...pts.map((p) => p[1])) : 0);
  let ox = w.x + nx * (FACE + 2.5), ou = w.u + nu * (FACE + 2.5);
  if (ou < WALL_Z + 2.8) {   // V1226_SIEGE_WITS_BAND - stay clear of the front-course band (< WALL_Z + 2.5) while entering a side corner
    const dirX = Math.sign(nx) || Math.sign(w.x) || 1;
    ou = Math.max(w.u, WALL_Z + 2.8);
    if (Math.abs(ox) < Math.abs(w.x) + FACE + 2.2) ox = w.x + dirX * (FACE + 2.5);
    if (pts) ox = dirX * Math.max(Math.abs(ox), maxX + 1.5);
  }
  const outPt = [ox, ou];
  const inPt = [w.x - nx * (FACE + 2), Math.max(WALL_Z + 2.8, w.u - nu * (FACE + 2))];
  const uz = siege.s * u.az, flank = Math.abs(w.x) >= 1 ? Math.sign(w.x) : (Math.sign(u.ax) || 1);
  const clearX = flank * (maxX + FACE + 3);
  const frontClear = Math.min(WALL_Z, fzMid, fzU, fzW) - FACE - 2, backClear = backZ + FACE + 3;
  const legs = [];
  if (uz < fzU && Math.abs(u.ax) < maxX + 2 && (outPt[1] > frontClear + 1 || Math.sign(outPt[0] || flank) !== Math.sign(u.ax || flank))) legs.push([clearX, frontClear]);
  const [cx, cu] = legs.length ? legs[legs.length - 1] : [u.ax, uz];
  if (w.rside === 'back' || (nu > 0.45 && Math.abs(outPt[0]) < maxX - 1)) {
    if (cu < backClear - 1) legs.push([clearX, backClear]);
  } else if (outPt[1] > frontClear + 2.5 && Math.abs(outPt[0]) < Math.abs(clearX) - 1) {
    if (Math.abs(cx) > maxX + 1 || Math.abs(cu - outPt[1]) > 2) legs.push([clearX, outPt[1]]);
  }
  legs.push(outPt, [w.x, w.u], inPt);   // V1226_SIEGE_WITS_LEG_TOL
  return legs;
}
/** What a way costs a company, in seconds: the walk to it (along the front, or by its legs), its climb. */
function wayCost(siege, u, w) {
  if (!w.side) return Math.abs(w.x - u.ax) / PIVOT_WALK + w.climb;
  let x = u.ax, z = siege.s * u.az, walk = 0;
  for (const [lx, lu] of legsTo(siege, u, w)) { walk += Math.hypot(lx - x, lu - z); x = lx; z = lu; }
  return walk / PIVOT_WALK + w.climb;
}
/** Inside with no order of its own: the nearest defender inside, those at the wall or fighting first (their backs are to it). */
function flankInside(siege, u, def) {
  let best = null, bestCost = Infinity;
  for (const d of def) {
    if (!alive(d) || !d._sideIn) continue;
    const cost = Math.hypot(d.ax - u.ax, d.az - u.az) - ((d.atWall || d.inCombat) ? 5 : 0);
    if (cost < bestCost) { bestCost = cost; best = d; }
  }
  if (!best || bestCost > 30) return false;
  u.order = 'attack'; u.targetUnit = best; u.targetX = best.ax; u.targetZ = best.az; u._siegeSteer = true;
  say(siege, 'wits:flank', 'A company that came in by the opening turns along the inside of the wall and takes its defenders from behind.');
  return true;
}
function steerWay(siege, u, w) {
  if (w.side) {   // V1226_SIEGE_WITS - a way in a side or rear wall: its legs, one at a time
    if (!u._way || !u._way.legs) { if (!u._way) u._way = { key: w.key, kind: w.kind, at: siege.time, x: w.x }; u._way.legs = legsTo(siege, u, w); }
    const legs = u._way.legs;
    while (legs.length > 1) {
      const tol = legs.length <= 3 ? 0.55 : 1.8;   // V1226_SIEGE_WITS_LEG_TOL - strictly above advanceTactical stopDist (0.4)
      if (Math.hypot(legs[0][0] - u.ax, legs[0][1] - siege.s * u.az) < tol) legs.shift();
      else break;
    }
    u.order = 'move'; u.targetUnit = null; u.targetX = legs[0][0]; u.targetZ = siege.s * legs[0][1];
    if (u._way) u._way.x = u.targetX;
    u._siegeSteer = true; u._siegeWaitUntil = 0;
    return;
  }
  const through = w.kind === 'gate' || w.kind === 'breach' || w.kind === 'postern';
  u.order = 'move'; u.targetUnit = null; u.targetX = w.x;
  u.targetZ = siege.s * (wallAt(siege, w.x) + (through ? FACE + 3 : -FACE - 0.3));
  u._siegeSteer = true; u._siegeWaitUntil = 0;
}
// V1237_ENGINE_SENSE / V1237_RAM_ANY_WALL / V1237_ENGINE_PICKUP (Riders 12.37, Claude Opus 5.5). Douglas, 2026-11-17: a ram smacking the
// gate "when big gaps were already in the wall right on either side"; "rams should in theory hit any wall and not just the gate just that gates
// get the First Ram"; a piece whose bearers are destroyed is taken up by another company - "IF the need exists but not if the need is obsolete".
//  - THE SENSE: every second a borne engine (ram, tower, ladders) asks whether a way in is already open within SENSE_REACH of its own work (a
//    breach, the broken gate, a postern, a docked or laddered course - not its own); if so, and more than SENSE_FINISH of its work is left,
//    the company drops it and goes in by that way (the field's general takes it on, as for any company whose engine is done).
//  - THE RAM AT ANY WALL: the gate takes the first ram; every other ram is given a course as a tower or ladders are, and batters the
//    course itself at RAM_WALL of its rate against a gate's timber (masonry takes a ram worse than a door does; a design value), the ditch
//    before it filled first as a tower's is. A click may point a ram at the gate or at any course.
//  - THE PICKUP: a borne engine whose bearers are destroyed or broken, the piece itself whole, stands where they fell; while its work is
//    still wanted the nearest free attacking company walks to it, takes it up and drags it on; if a way in opens nearby first it is left
//    lying. Until someone reaches it a sally may burn it (12.x's rule for every engine without a company).
export const SENSE_REACH = 10;     // paces along the front: an open way this near an engine's own work makes the engine pointless
export const SENSE_FINISH = 0.25;  // an engine with less than this share of its work left finishes it (a ladder nearly over is climbed)
export const RAM_WALL = 0.6;       // a ram against a course bites at this share of its rate against a gate (design)
let SENSE = true, RAMWALL = true, PICKUP = true;
/** The knobs: off = 12.36 (each alone). */
export function setEngineSense(v) { SENSE = !!v; return SENSE; }
export function setRamAnyWall(v) { RAMWALL = !!v; return RAMWALL; }
export function setEnginePickup(v) { PICKUP = !!v; return PICKUP; }
const BORNE = new Set(['ram', 'tower', 'ladders']);
/** A ram at the gate (the first ram's work, or every ram with the knob off) or at a course. */
export function ramAtGate(siege, e) { const g = siege.segs[e.seg]; return !RAMWALL || !g || !!g.gate; }
/** Where an engine works along the front. */
export function workXOf(siege, e) {
  if (e.id === 'ram' && ramAtGate(siege, e)) return siege.gate.x;
  const g = siege.segs[e.seg];
  return g ? (g.x0 + g.x1) / 2 : siege.gate.x;
}
/** The share of an engine's work still to do (1 untouched .. 0 done). */
export function workLeft(siege, e) {
  if (e.id === 'ram') {
    if (ramAtGate(siege, e)) return Math.max(0, siege.gate.hp) / Math.max(1, siege.gate.hp0 || 1);
    const g = siege.segs[e.seg]; return g ? Math.max(0, g.hp) / Math.max(1, g.hp0 || 1) : 0;
  }
  if (e.id === 'tower') return Math.max(0, 1 - (e.work || 0) / ENGINES.tower.dock);
  if (e.id === 'ladders') return Math.max(0, 1 - (e.work || 0) / ENGINES.ladders.climb);
  return 1;
}
/** A way in already open within SENSE_REACH of this engine's own work - not the work it makes itself - or null. */
export function mootBy(siege, e) {
  if (!SENSE || !e || !BORNE.has(e.id) || e.rseg) return null;
  const x = workXOf(siege, e);
  let best = null, bd = Infinity;
  for (const w of waysIn(siege)) {
    if (w.side) continue;   // the front's ways; a return's is round a corner
    if (e.id === 'ram' && ramAtGate(siege, e) && w.kind === 'gate') continue;
    if (e.seg != null && w.key === `${e.id === 'tower' ? 't' : e.id === 'ladders' ? 'l' : 'b'}${e.seg}`) continue;   // its own result
    const d = Math.abs(w.x - x);
    if (d <= SENSE_REACH && d < bd) { bd = d; best = w; }
  }
  return best;
}
const SENSE_SAYS = {
  ram: 'The wall is already open beside them: the ram is left where it stands, and its company goes in through the gap.',
  tower: 'There is a way in already, a stone\'s throw off: the tower is left standing and its company runs for the gap.',
  ladders: 'A way in lies open a few courses off: they drop the ladders and go for it.',
};

// V1241_FORT_WORK. Check the very course a piece is assigned to, including a return wall.
function workAlreadyOpen(siege, e) {
  if (e.id === 'ram' && ramAtGate(siege, e)) return !!(siege.gate.broken || siege.gate.open);
  if (e.id !== 'ram' && !SW.MOOT.has(e.id)) return false;
  const wall = e.rseg || siege.segs[e.seg];
  return !!(wall && (wall.breached || wall.hp <= 0 || (BORNE.has(e.id) && (wall.open || wall.laddered || wall.docked || wall.found))));
}

function releasePickup(e) {
  const u = e.walker;
  if (!u) return;
  if (u._siegeSteer && !u._playerOrder && u.order === 'move' && u.targetX === e.x && u.targetZ === e.z) {
    u.order = 'hold'; u.targetX = null; u.targetZ = null; u._siegeSteer = false;
  }
  e.walker = null;
}

// V1241_MOOT_WORDS - each crew says what it drops; a ladder party on a breached course goes in through it
function mootWords(siege, e) {
  const wall = e.rseg || siege.segs[e.seg];
  if (e.id === 'ladders' && wall && (wall.breached || wall.hp <= 0)) return 'The stretch they meant to climb is down: they leave the ladders and go in through the breach.';
  if (e.id === 'ram' && (siege.gate.broken || siege.gate.open)) return 'The gate is already open: the ram crew let the beam fall and go in through it.';
  return 'The way this crew was ordered to open is already through. The company leaves the work.';
}

function contingency(bf, siege, atk, def) {
  if (!CONTINGENCY_ON) return;
  const s = siege.s, now = siege.time, clock = bf.tacticalTime || now;
  for (const e of siege.engines) {   // a course already open needs no ladder and no tower
    if (e.done || e.dead || !workAlreadyOpen(siege, e)) continue;
    e.done = true;
    e.orphan = false;
    say(siege, `moot:${e.id}:${e.seg}`, mootWords(siege, e));   // V1241_MOOT_WORDS
  }
  for (const e of siege.engines) {   // V1237_ENGINE_SENSE - a borne engine whose work a way already open nearby has made pointless is dropped
    if (e.done || e.dead || !BORNE.has(e.id)) continue;
    if (workLeft(siege, e) < SENSE_FINISH) continue;   // nearly done: they finish it
    const w = mootBy(siege, e);
    if (!w) continue;
    e.done = true; e.abandoned = true; e.mootBy = w.key; e.orphan = false;
    say(siege, `sense:${e.id}:${e.seg}`, SENSE_SAYS[e.id]);
  }
  const ways = waysIn(siege);
  const waysKey = ways.map((w) => w.key).join(' ');   // V1226_SIEGE_WITS - when this changes the fort has changed: every kept way is re-costed
  const using = new Map();
  for (const u of atk) if (u._way && u._way.kind !== 'wait' && alive(u)) using.set(u._way.key, (using.get(u._way.key) || 0) + 1);
  for (const u of atk) {
    if (!alive(u)) continue;
    if (u._way && u._playerOrder && !u._resume && !(u.order === 'move' && u.targetX === u._way.x)) { u._way = null; u._siegeWaitUntil = 0; continue; }   // a fresh click takes it back
    if (u._sideIn || u._onWall) {   // in: the field's general takes it on again - or the click resumes its attack
      if (u._way) {
        u._way = null; u._siegeWaitUntil = 0;
        if (u._resume && (!alive(u._resume) || !def.includes(u._resume))) { u._resume = null; u._playerOrder = false; }
        if (u._resume && alive(u._resume) && def.includes(u._resume)) { u.order = 'attack'; u.targetUnit = u._resume; u._resume = null; u.targetX = null; u.targetZ = null; u._siegeSteer = false; }
        else if (WITS_ON && u.side === siege.attacker && u._sideIn && (u._siegeSteer || u._wits) && flankInside(siege, u, def || [])) { u._wits = false; }   // V1226_SIEGE_WITS
        else if (u._siegeSteer && !u._playerOrder) { u._siegeSteer = false; u.order = 'hold'; u.targetX = null; u.targetZ = null; }
      }
      continue;
    }
    if (u.side !== siege.attacker || u._goRound) continue;
    if (siege.engines.some((e) => e.unit === u && !e.done && !e.dead)) continue;   // a company with an unfinished engine stays with it
    const fieldMan = (u.side === 'right' || bf.autoAdvance) && !u._playerOrder;
    const clickIn = !!(u._playerOrder && u.order === 'attack' && u.targetUnit && u.targetUnit._sideIn && u.atWall);
    // V1226_SIEGE_WITS - a soldier's sense: the player's company whose click is spent (it holds, no target) and that stands by the wall
    const byWall = u.atWall || (s * u.az > wallAt(siege, u.ax) - FACE - 6 && Math.abs(u.ax) < siege.X + 8);
    const spentClick = WITS_ON && !!u._playerOrder && (u.order === 'hold' || !u.order) && !u.targetUnit && byWall;
    if (!fieldMan && !clickIn && !spentClick && !(u._way && u._siegeSteer)) continue;
    if (!u._way && !u.atWall && !spentClick) continue;   // still on its way to the wall: the general leads it there
    const live = u._way && u._way.kind !== 'wait' ? ways.find((w) => w.key === u._way.key) : null;
    const fortChanged = WITS_ON && u._way && u._way.set !== waysKey;   // V1226_SIEGE_WITS - a way opened or closed since this one was chosen
    if (live && !fortChanged && now - u._way.at < PIVOT_REPLAN * 4) { steerWay(siege, u, live); continue; }
    let best = null, bc = Infinity;
    for (const w of ways) {
      const crowd = (using.get(w.key) || 0) - (u._way && u._way.key === w.key ? 1 : 0);
      const c = (WITS_ON ? wayCost(siege, u, w) : Math.abs(w.x - u.ax) / PIVOT_WALK + w.climb) + crowd * PIVOT_PRESS;
      if (spentClick && !u._way && c * PIVOT_WALK > NOTICE) continue;   // V1226_SIEGE_WITS - only a way it would notice from where it stands
      if (c < bc) { bc = c; best = w; }
    }
    // V1226_SIEGE_WITS - a kept way that is still open is left only for one clearly cheaper
    if (WITS_ON && best && live && best.key !== live.key && wayCost(siege, u, live) - bc < WITS_SWITCH) best = live;
    if (best) {
      if (!u._way || u._way.key !== best.key) {
        say(siege, `pivot:${best.kind}`, PIVOT_SAYS[best.kind]);
        if (u._way && u._way.kind !== 'wait') using.set(u._way.key, Math.max(0, (using.get(u._way.key) || 1) - 1));
        using.set(best.key, (using.get(best.key) || 0) + 1);
      }
      if (clickIn && !u._resume) u._resume = u.targetUnit;
      u._way = { key: best.key, kind: best.kind, at: now, x: best.x, set: waysKey, legs: u._way && u._way.key === best.key ? u._way.legs : null };   // V1226_SIEGE_WITS
      if (spentClick) u._wits = true;
      steerWay(siege, u, best);
      continue;
    }
    if (spentClick) continue;   // V1226_SIEGE_WITS - the player put it here: it does not go off to wait by the works
    // no way in yet: wait by the nearest work at the wall (the ram, a ladder party, a tower), spread a little, instead of pushing at stone
    let wx = null, wd = Infinity;
    for (const e of siege.engines) {
      if (e.done || e.dead || !e.unit || (e.id !== 'ram' && e.seg == null) || e.id === 'onager' || e.id === 'ballista') continue;
      const x = workXOf(siege, e);   // V1237_RAM_ANY_WALL
      const d = Math.abs(x - u.ax);
      if (d < wd) { wd = d; wx = x; }
    }
    if (wx == null) wx = u.ax;
    else wx = Math.max(-siege.X + 1, Math.min(siege.X - 1, wx + (((u.i | 0) % 3) - 1) * 2.2));
    if (!u._way || u._way.kind !== 'wait') say(siege, 'pivot:wait', PIVOT_SAYS.wait);
    u._way = { key: 'wait', kind: 'wait', at: now, x: wx };
    if (Math.abs(u.ax - wx) > 1.2) { u.order = 'move'; u.targetUnit = null; u.targetX = wx; u.targetZ = s * (wallAt(siege, wx) - FACE - 1.5); u._siegeSteer = true; u._siegeWaitUntil = 0; }
    else { u.order = 'hold'; u.targetX = null; u.targetZ = null; u._siegeSteer = true; u._siegeWaitUntil = clock + 0.3; }
  }
}

// V1169_ANSWER — the garrison answers a company inside its walls (come round an end, or in at a breach, a ladder, a
// tower): the nearest garrison company that is inside, not fighting and not under a click goes at it, one to each.
// It is released when its quarry falls, breaks or is outside again. Both sides; a click takes the company back.
function answerInside(siege, def, atk) {
  for (const u of def) {
    if (!u._answering) continue;
    const q = atk.find((f) => f.i === u._answering.i);
    if (!u._playerOrder && q && alive(q) && q._sideIn) continue;
    u._answering = null;
    if (u._siegeSteer && !u._playerOrder) { u._siegeSteer = false; u.order = 'hold'; u.targetUnit = null; u.targetX = null; u.targetZ = null; }
  }
  for (const q of atk) {
    if (!alive(q) || !q._sideIn || def.some((u) => alive(u) && u._answering && u._answering.i === q.i)) continue;
    let best = null, bd = Infinity;
    for (const u of def) {
      if (!alive(u) || u.inCombat || u._answering || u._playerOrder || !u._sideIn) continue;
      const d = Math.hypot(u.ax - q.ax, u.az - q.az);
      if (d < bd) { bd = d; best = u; }
    }
    if (!best) continue;
    best._answering = { i: q.i };
    best.order = 'attack'; best.targetUnit = q; best.targetX = q.ax; best.targetZ = q.az; best._siegeSteer = true;
    say(siege, `answer:${q.i}`, 'A company of the garrison turns to meet them inside the walls.');
  }
}

/**
 * V1226_SIEGE_WITS - IS THIS POINT INSIDE THE WALLS, by the fort's own geometry (x, z in field space)? A shaped closed fort: inside its
 * outline, or in the band between the front course (wallAt) and the outline's front edge. A boxed fort: behind the front course, between
 * its sides, before its rear. An open wall: behind the course, within its span. What a harness should ask instead of a constant line.
 */
/** V1226_FIXES4_SIEGE: solid unbroken walls block ground-level melee unless at an open breach, gate, return, or past wall ends. */
export function meleeBlocked(siege, a, b) {
  if (!siege || !a || !b || a._onWall || b._onWall) return false;
  if (!!a._sideIn === !!b._sideIn) return false;
  const mx = (a.ax + b.ax) * 0.5, mz = (a.az + b.az) * 0.5, mu = siege.s * mz;
  if (siege.ends && !siege.enclosure && Math.abs(mx) > siege.X) return false;
  if (siege.gate && (siege.gate.open || siege.gate.broken) && Math.abs(mx - siege.gate.x) < 2.4) return false;
  const g = segAt(siege, mx);
  if (g && (g.breached || g.found || g.phased) && Math.abs(mu - wallAt(siege, mx)) < 3.6) return false;   // V1249_PLANE_SIEGE
  if ((siege.returns || []).some((r) => !r.inner && (r.breached || r.open) && Math.hypot(mx - r.x, mu - r.z) < 2.8)) return false;
  return true;
}

export function insideWalls(siege, x, z) {
  const uz = siege.s * z, front = wallAt(siege, x), E = siege.enclosure, F = siege.foot;
  if (F && F.closed) return FOOT.inside(F.outer.pts, x, uz) || (Math.abs(x) <= siege.X && uz > front && uz < front + 1.5);
  if (E) return Math.abs(x) <= siege.X && uz > front && uz < E.backZ;
  return Math.abs(x) <= siege.X && uz > front;
}

/** Is x a way through the wall: a broken gate, a breach, a docked tower, ladders? */
export function passage(siege, x) {
  if (siege.gate.broken && Math.abs(x - siege.gate.x) < 1.8) return true;
  const g = segAt(siege, x);
  return !!(g && !g.gate && (g.breached || g.docked || g.laddered || g.found || g.phased));   // V1249_PLANE_SIEGE
}

function nearestPassage(siege, x) {
  let best = null;
  const consider = (px) => { if (best == null || Math.abs(px - x) < Math.abs(best - x)) best = px; };
  if (siege.gate.broken) consider(siege.gate.x);
  for (const g of siege.segs) if (!g.gate && (g.breached || g.docked || g.laddered)) consider((g.x0 + g.x1) / 2);
  return best;
}

// ---------------------------------------------------------------------------
// V1186_FORTRESS — RETURNS, THE WALL-WALK, AND THE STAIRS
// ---------------------------------------------------------------------------

function retAt(siege, side, z) { return (siege.returns || []).find((r) => r.side === side && z >= r.z0 - 0.01 && z <= r.z1 + 0.01) || null; }
function backAt(siege, x) { return (siege.returns || []).find((r) => r.side === 'back' && x >= r.x0 - 0.01 && x <= r.x1 + 0.01) || null; }
const retOpen = (r) => !!(r && (r.breached || r.docked || r.laddered || r.open));   // V1208_INNER_FOOT_B - an inner gate stands open
function circuitLen(siege) { return siege.enclosure ? 4 * siege.X + 2 * siege.enclosure.depth : 2 * siege.X; }
// V1227_CIRCUIT_POS_CONTINUOUS - continuous corners when wallAt(+/-X) differs from WALL_Z
export function circuitPos(siege, d) {
  const X = siege.X, s = siege.s, E = siege.enclosure, L = circuitLen(siege);
  d = E ? (((d % L) + L) % L) : Math.max(0, Math.min(L, d));
  if (d <= 2 * X) { const x = -X + d; return { x, z: s * wallAt(siege, x) }; }
  if (!E) return { x: X, z: s * wallAt(siege, X) };
  const dep = Math.max(0.01, E.depth);
  if (d <= 2 * X + E.depth) { const zr = wallAt(siege, X); return { x: X, z: s * (zr + (E.backZ - zr) * ((d - 2 * X) / dep)) }; }
  if (d <= 4 * X + E.depth) return { x: X - (d - 2 * X - E.depth), z: s * E.backZ };
  const zl = wallAt(siege, -X);
  return { x: -X, z: s * (E.backZ - (E.backZ - zl) * ((d - 4 * X - E.depth) / dep)) };
}
function circuitNearest(siege, x, z) { const L = circuitLen(siege); let best = 0, bd = Infinity; for (let d = 0; d < L; d += 0.5) { const p = circuitPos(siege, d); const dd = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (dd < bd) { bd = dd; best = d; } } return best; }
function circuitDist(siege, a, b) { const L = circuitLen(siege), d = Math.abs(a - b); return siege.enclosure ? Math.min(d, L - d) : d; }
function stairDs(siege) { const out = (siege.stairs || [0]).map((x) => x + siege.X); if (siege.enclosure) out.push(2 * siege.X + siege.enclosure.depth, 4 * siege.X + siege.enclosure.depth); return out; }
/** V1186_FORTRESS / V1194_CIRCULAR_WALLS — nobody walks through a return; a breach, bridge or ladders in it is a way through */
/** V1226_SIEGE_WITS - is this company outside a SHAPED closed fort, off its flank or rear (the nearest stretch of the outline is not the front)? */
// V1226_FIXES_SIEGE
// V1227_BESIDE_SHAPED_WALLAT
function besideShapedAt(siege, x, uz) {
  const F = siege.foot;
  if (!F || !F.closed) return false;
  if (FOOT.inside(F.outer.pts, x, uz)) return false;
  // V1226_FIXES7 - a company past the front line approaching an open side/back return stays in the perimeter handler instead of being warped back to the front wall.
  if (uz > WALL_Z + 1.5 && (siege.returns || []).some((r) => !r.inner && retOpen(r) && Math.hypot(x - r.x, uz - r.z) <= 14)) return true;
  const clampX = (v) => Math.max(-siege.X, Math.min(siege.X, v));
  const fz = F.frontZ ? F.frontZ(clampX(x)) : wallAt(siege, clampX(x));
  if (Math.abs(x) <= siege.X && uz < Math.max(WALL_Z, fz) + 1.5) return false;
  const nr = FOOT.nearest(F.outer.pts, x, uz);
  const nfz = F.frontZ ? F.frontZ(clampX(nr.x)) : wallAt(siege, clampX(nr.x));
  return !(nr.z < Math.max(WALL_Z + 2.5, nfz + 1.2) && Math.abs(nr.x) < siege.X - 0.5);
}
/** ... where it stands now, or where it stood a step ago: the step that crosses the outline is the outline's to judge (MEASURED: judged
 *  by the front's rule first, a company that stepped in through a side wall was set down before the front wall instead). */
function besideShaped(siege, u) {
  if (besideShapedAt(siege, u.ax, siege.s * u.az)) return true;
  return u._pax != null && u._paz != null && besideShapedAt(siege, u._pax, siege.s * u._paz);
}
function blockReturns(siege, u) {
  const E = siege.enclosure, s = siege.s;
  if (!E || u._onWall) return;
  if (WITS_ON && siege.foot && siege.foot.closed) return;   // V1226_SIEGE_WITS - a shaped fort's own outline bars the way (blockFootprint); the box's sides stood where no wall is
  const uz = s * u.az, pz = u._paz != null ? s * u._paz : uz, px = u._pax != null ? u._pax : u.ax;
  u._atReturn = null;
  for (const sd of [-1, 1]) {
    const lx = sd * siege.X;
    const crossed = (px - lx) * (u.ax - lx) < 0;
    const near = Math.abs(u.ax - lx) < FACE && uz >= WALL_Z - 0.5 && uz <= E.backZ + 0.5;
    if (!crossed && !near) continue;
    const r = retAt(siege, sd < 0 ? 'left' : 'right', Math.max(WALL_Z, Math.min(E.backZ, uz)));
    if (retOpen(r)) { if (crossed) u._sideIn = sd * u.ax < siege.X; continue; }
    const outside = (px - lx) * sd > 0 || (!u._sideIn && Math.abs(px) >= siege.X);
    u.ax = lx + (outside ? sd * FACE : -sd * FACE); u._atReturn = r; u.atWall = true;
  }
  const bz = E.backZ;
  const crossedZ = (pz - bz) * (uz - bz) < 0;
  const nearZ = Math.abs(uz - bz) < FACE && Math.abs(u.ax) <= siege.X;
  if (crossedZ || nearZ) {
    const r = backAt(siege, u.ax);
    if (retOpen(r)) { if (crossedZ) u._sideIn = uz < bz; }
    else { u.az = s * (bz + (pz > bz ? FACE : -FACE)); u._atReturn = r; u.atWall = true; }
  }
}
/** V1207_FOOTPRINT - the circuit itself bars the way: a company that steps across the plan's outline where no
 *  return is open is set back on its own side, FACE off the wall. The front band is the segs' business. */
function blockFootprint(siege, u) {
  const F = siege.foot, s = siege.s;
  if (!F || !F.closed || u._onWall) return;
  const uz = s * u.az, pz = u._paz != null ? s * u._paz : uz, px = u._pax != null ? u._pax : u.ax;
  const was = FOOT.inside(F.outer.pts, px, pz), now = FOOT.inside(F.outer.pts, u.ax, uz);
  if (was === now) return;
  const nr = FOOT.nearest(F.outer.pts, u.ax, uz);
  let r = null, bd = Infinity;   // V1226_FIXES3_SIEGE
  for (const q of siege.returns || []) { if (!q.foot) continue; const d = Math.hypot(q.x - nr.x, q.z - nr.z); if (d < bd) { bd = d; r = q; } }
  const openRet = retOpen(r) || (siege.returns || []).some((q) => retOpen(q) && Math.hypot(q.x - nr.x, q.z - nr.z) < 1.5);
  // V1226_FIXES4_SIEGE: allow open corner/side return crossings even inside the corner arc, while keeping front-course exclusivity otherwise.
  if (nr.z < WALL_Z + 2.5 && Math.abs(nr.x) < siege.X - 0.5 && !(openRet && r && r.ret)) return;
  if (openRet) { u._sideIn = now; return; }
  const dx = px - nr.x, dz = pz - nr.z, L = Math.hypot(dx, dz) || 1;
  u.ax = nr.x + (dx / L) * FACE; u.az = s * (nr.z + (dz / L) * FACE); u.vx = u.ax; u.vz = u.az;
  u._atReturn = r; u.atWall = true;
}
/** V1208_INNER_FOOT - the plan's inner ward bars the way as the outer circuit does: a crossing where no inner course stands open is set back. */
function blockInnerFoot(siege, u) {
  const IF = siege.innerFoot, s = siege.s;
  if (!IF || u._onWall) return;
  const uz = s * u.az, pz = u._paz != null ? s * u._paz : uz, px = u._pax != null ? u._pax : u.ax;
  const now = FOOT.inside(IF.pts, u.ax, uz);
  if (u.side === siege.defender) { u._innerIn = now; return; }
  const was = FOOT.inside(IF.pts, px, pz);
  if (was === now) { u._atInner = null; return; }
  const nr = FOOT.nearest(IF.pts, u.ax, uz);
  let r = null, bd = Infinity;
  for (const q of siege.innerReturns || []) { if (q.side !== 'ifoot') continue; const d = Math.hypot(q.x - nr.x, q.z - nr.z); if (d < bd) { bd = d; r = q; } }
  if (retOpen(r)) { u._innerIn = now; u._atInner = null; return; }
  const dx = px - nr.x, dz = pz - nr.z, L = Math.hypot(dx, dz) || 1;
  u.ax = nr.x + (dx / L) * FACE; u.az = s * (nr.z + (dz / L) * FACE); u.vx = u.ax; u.vz = u.az;
  u._atInner = r; u.atWall = true;
}
/** V1188_INNER_LINE - nobody walks through the inner line either (the garrison excepted: it holds the inner gate). */
function blockInner(siege, u, step) {
  const W = siege.innerWard, s = siege.s;
  if (!W) { blockInnerFoot(siege, u); return; }   // V1208_INNER_FOOT - no rectangle ward: the plan's own ring, if any
  if (u._onWall) return;
  const uz = s * u.az;
  const inRect = Math.abs(u.ax) < W.x && uz > W.frontZ && uz < W.backZ;
  if (u.side === siege.defender) { u._innerIn = inRect; return; }
  const pz = u._paz != null ? s * u._paz : uz, px = u._pax != null ? u._pax : u.ax;
  u._atInner = null;
  const slide = (side, along) => { let bd = Infinity, bt = null; for (const r of siege.innerReturns) { if (r.side !== side || !retOpen(r)) continue; const t = side === 'ileft' || side === 'iright' ? r.z : r.x; const d = Math.abs(t - along); if (d < bd) { bd = d; bt = t; } } if (bt != null && bd > 0.1) { const mv = Math.min(bd, 2.4 * step) * Math.sign(bt - along); if (side === 'ileft' || side === 'iright') u.az += s * mv; else u.ax += mv; } };
  const lines = [
    { side: 'ifront', cross: (pz - W.frontZ) * (uz - W.frontZ) < 0, near: Math.abs(uz - W.frontZ) < FACE && Math.abs(u.ax) <= W.x, seg: () => (siege.innerReturns || []).find((r) => r.side === 'ifront' && u.ax >= r.x0 - 0.01 && u.ax <= r.x1 + 0.01), clamp: () => { u.az = s * (W.frontZ + (u._innerIn ? FACE : -FACE)); }, along: () => u.ax, setIn: () => { u._innerIn = uz > W.frontZ; } },
    { side: 'iback', cross: (pz - W.backZ) * (uz - W.backZ) < 0, near: Math.abs(uz - W.backZ) < FACE && Math.abs(u.ax) <= W.x, seg: () => (siege.innerReturns || []).find((r) => r.side === 'iback' && u.ax >= r.x0 - 0.01 && u.ax <= r.x1 + 0.01), clamp: () => { u.az = s * (W.backZ + (u._innerIn ? -FACE : FACE)); }, along: () => u.ax, setIn: () => { u._innerIn = uz < W.backZ; } },
    { side: 'ileft', cross: (px + W.x) * (u.ax + W.x) < 0, near: Math.abs(u.ax + W.x) < FACE && uz >= W.frontZ && uz <= W.backZ, seg: () => (siege.innerReturns || []).find((r) => r.side === 'ileft' && uz >= r.z0 - 0.01 && uz <= r.z1 + 0.01), clamp: () => { u.ax = -W.x + (u._innerIn ? FACE : -FACE); }, along: () => uz, setIn: () => { u._innerIn = u.ax > -W.x; } },
    { side: 'iright', cross: (px - W.x) * (u.ax - W.x) < 0, near: Math.abs(u.ax - W.x) < FACE && uz >= W.frontZ && uz <= W.backZ, seg: () => (siege.innerReturns || []).find((r) => r.side === 'iright' && uz >= r.z0 - 0.01 && uz <= r.z1 + 0.01), clamp: () => { u.ax = W.x + (u._innerIn ? -FACE : FACE); }, along: () => uz, setIn: () => { u._innerIn = u.ax < W.x; } },
  ];
  for (const L of lines) {
    if (!L.cross && !L.near) continue;
    const r = L.seg();
    if (retOpen(r)) { if (L.cross) L.setIn(); continue; }
    L.clamp(); u._atInner = r; u.atWall = true; slide(L.side, L.along());
  }
}
/** Mount, traverse, fight from, and descend the wall-walk. Rome's rules in this engine's terms. */
function wallWalk(bf, siege, atk, def, step) {
  const s = siege.s;
  if (atk.some((u) => alive(u) && u._onWall)) for (const d of def) { if (alive(d) && d._sideIn && !d._onWall && !d._toWall && !d.inCombat) { d._toWall = true; break; } }
  for (const u of bf.units) {
    if (!alive(u)) { u._onWall = null; u._toWall = false; continue; }
    if (u._toWall && !u._onWall) {
      const sx = (siege.stairs || [0]).slice().sort((a, b) => Math.abs(a - u.ax) - Math.abs(b - u.ax))[0] || 0;
      const gz = s * (wallAt(siege, sx) + FACE + 0.5);
      const dx = sx - u.ax, dz = gz - u.az, dist = Math.hypot(dx, dz);
      if (dist < 1.2) { u._climb = (u._climb || 0) + step; if (u._climb >= 1) { u._onWall = { d: sx + siege.X }; u._toWall = false; u._climb = 0; say(siege, `walldef:${u.i}`, 'Men of the garrison come up the stairs onto the wall-walk.'); } }
      else { const mv = Math.min(dist, 3.2 * step); u.ax += (dx / dist) * mv; u.az += (dz / dist) * mv; u.vx = u.ax; u.vz = u.az; }
      continue;
    }
    // V1186_FORTRESS_FIX — a company bearing an unfinished engine stays with it (as in goRound):
    // the ram's crew climbing the ladders leaves the ram at an unbroken gate.
    if (!u._onWall && !u._sideIn && u.side === siege.attacker && (u._climbSeg || u._atReturn) && !siege.engines.some((e) => e.unit === u && !e.done && !e.dead)) {
      const seg = u._climbSeg || u._atReturn;
      if (seg && (seg.laddered || seg.docked) && u.atWall) { u._climb = (u._climb || 0) + step; if (u._climb >= (seg.docked ? 1.5 : 3)) { u._onWall = { d: circuitNearest(siege, u.ax, u.az) }; u._climb = 0; say(siege, `wallatk:${u.i}`, 'A company gains the wall-walk.'); } }
      else u._climb = 0;
    }
    if (!u._onWall) continue;
    if (u._onWall.d == null) u._onWall.d = circuitNearest(siege, u.ax, u.az);
    const d = u._onWall.d;
    const foes = (u.side === siege.attacker ? def : atk).filter((f) => alive(f) && f._onWall);
    let goal = null, descendIn = false, descendOut = false;
    if (foes.length) { let bd = Infinity; for (const f of foes) { const fd = f._onWall.d != null ? f._onWall.d : circuitNearest(siege, f.ax, f.az); const dd = circuitDist(siege, d, fd); if (dd < bd) { bd = dd; goal = fd; } } }
    if (goal == null && u.side === siege.attacker && u.targetZ != null && s * u.targetZ < WALL_Z - 2) { let bd = Infinity; for (const gn of siege.segs) if (gn.laddered || gn.docked) { const gd = (gn.x0 + gn.x1) / 2 + siege.X; const dd = circuitDist(siege, d, gd); if (dd < bd) { bd = dd; goal = gd; } } descendOut = goal != null; }
    if (goal == null && (u.side === siege.attacker || (u.targetZ != null && s * u.targetZ > WALL_Z + 2))) { let bd = Infinity; for (const gd of stairDs(siege)) { const dd = circuitDist(siege, d, gd); if (dd < bd) { bd = dd; goal = gd; } } descendIn = true; }
    if (goal == null) goal = d;
    const L = circuitLen(siege); let delta = goal - d;
    if (siege.enclosure) { if (delta > L / 2) delta -= L; if (delta < -L / 2) delta += L; }
    const mv = Math.max(-3.2 * step, Math.min(3.2 * step, delta));
    u._onWall.d = siege.enclosure ? (((d + mv) % L) + L) % L : Math.max(0, Math.min(L, d + mv));
    const p = circuitPos(siege, u._onWall.d); u.ax = p.x; u.az = p.z; u.vx = p.x; u.vz = p.z; u.atWall = false;
    if ((descendIn || descendOut) && Math.abs(delta) < 0.6) {
      u._descend = (u._descend || 0) + step;
      if (u._descend >= 1.2) { u._onWall = null; u._descend = 0; if (descendIn) { u._sideIn = true; u._innerIn = false; /* V1188_INNER_LINE — down into the outer ward */ u.az = (siege.enclosure && p.z === s * siege.enclosure.backZ) ? s * (siege.enclosure.backZ - FACE - 1) : s * (wallAt(siege, u.ax) + FACE + 1); if (siege.enclosure && Math.abs(u.ax) >= siege.X - 0.5) u.ax = Math.sign(u.ax || 1) * (siege.X - FACE - 1); } else { u._sideIn = false; u.az = s * (wallAt(siege, u.ax) - FACE - 0.5); } u.vx = u.ax; u.vz = u.az; say(siege, `down:${u.i}`, descendIn ? 'Down the stairs and into the place.' : 'A company comes back down the ladders.'); }
    } else u._descend = 0;
  }
}

// ---------------------------------------------------------------------------
// THE TICK
// ---------------------------------------------------------------------------

/** Note each company's men before the field's own step (the walls give cover from shot). */
export function before(bf) {
  if (!bf || !bf.siege) return;
  for (const u of bf.units) u._siegeMen = u.men;
}

const alive = (u) => u && !u.broken && !u.withdrawn && u.men > 0;
function say(siege, key, line) {
  if (key && siege.said[key]) return;
  if (key) siege.said[key] = true;
  siege.lines.push(line);
}

/** One step of the siege, after advanceTactical. */
export function tick(bf, dt) {
  const siege = bf && bf.siege;
  if (!siege || bf.resolved) return siege;
  const step = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const s = siege.s, L = siege.laws;
  siege.time += step;
  const atk = siege.attacker === 'left' ? bf.left : bf.right;
  const def = siege.defender === 'left' ? bf.left : bf.right;
  MOAT.moatTick(bf, siege, step, atk, !!(siege.moat && siege.moat.highly), (u, n) => killMarks(bf, u, carry(u, n)), (k, line) => say(siege, k, line));   // V1222_MOAT_FLUIDS - a burning moat's toll; healing ground
  SW.burnTick(siege, step, (k, line) => say(siege, k, line));   // V1222_ENGINES - a course the fire-pots set burning
  if (PS.planeSiegeOn()) {   // V1249_PLANE_SIEGE — erratic phased courses, morphic knitting, void moat, countermining & garderobe chute
    PS.tickPhasedWalls(siege, siege.time, (ln) => say(siege, null, ln));
    PS.tickMorphicKnitting(siege, bf, step, (ln) => say(siege, null, ln));
    PS.tickVoidMoat(siege, bf, step, (ln) => say(siege, null, ln));
    PS.tickCountermine(siege, bf, step, () => roll(siege), (ln) => say(siege, null, ln));
    PS.tickGarderobePivot(siege, bf, step, (ln) => say(siege, null, ln));
  }

  // 1. COVER — a defender on an unbroken wall, not in melee, takes half what the shot cost him
  for (const u of def) {
    if (!alive(u) || u.inCombat || u._siegeMen == null) continue;
    const lost = u._siegeMen - u.men;
    if (lost > 0 && !u._onWall && !passage(siege, u.ax) && s * u.az >= wallAt(siege, u.ax) && !(siege.ends && Math.abs(u.ax) > siege.X)) {   // V1156_DXF_WALLS; V1168_LIE_OF_THE_LAND — no wall, no cover; V1186_FORTRESS — the walk has the parapet below
      refund(u, lost * 0.5);
    }
  }

  // 1b. FRONTAGE — in a gap (a broken gate, a breach, a tower's bridge, ladders) a company fights one
  //     enemy company at a time. Measured v11.51: without it seven defenders converging on one gap
  //     charged each attacker for all seven (the field's melee is per pairing) and broke 8,500 men
  //     against 3,100 in four seconds. The step's loss in a gap is cut to one pairing's share.
  const reach = ((bf.g && bf.g.contact) || 2.6) + 0.6;
  for (const u of bf.units) {
    if (!alive(u) || !u.inCombat || u._siegeMen == null) continue;
    if (!passage(siege, u.ax) || Math.abs(s * u.az - wallAt(siege, u.ax)) > 4) continue;   // V1156_DXF_WALLS
    const near = (u.side === 'left' ? bf.right : bf.left).filter((f) => alive(f) && Math.hypot(f.ax - u.ax, f.az - u.az) <= reach);
    const foes = near.length;
    const lost = u._siegeMen - u.men;
    if (!foes || lost <= 0) continue;
    // and in a gap the weight of men tells, as the field's per-pairing melee cannot: the share of one
    // pairing, weighted by the root of the average foe's men over this company's (from half to double)
    const avgFoe = near.reduce((n, f) => n + f.men, 0) / foes;
    const weight = (MELEE.model === 'frontage' ? 1 : Math.max(0.5, Math.min(2, Math.sqrt(avgFoe / Math.max(1, u._siegeMen)))))   // V1156_FRONTAGE_ADOPTED — frontage tells mass itself
      * (u.side === siege.defender ? 0.8 : 1.25);   // the defender fights from the rubble, the attacker climbs it
    const stand = (lost / foes) * weight;
    if (stand < lost) refund(u, lost - stand);
    else killMarks(bf, u, carry(u, stand - lost));
  }

  // 1b2. THE PARAPET (V1186_FORTRESS) — a company on the walk takes only part of what ground
  // shot and ground steel cost it; another company on the walk is another matter.
  for (const u of bf.units) {
    if (!alive(u) || !u._onWall || u._siegeMen == null) continue;
    const lost = u._siegeMen - u.men;
    if (lost <= 0) continue;
    const foeOn = (u.side === 'left' ? bf.right : bf.left).some((f) => alive(f) && f._onWall && Math.hypot(f.ax - u.ax, f.az - u.az) <= reach + 1);
    if (!foeOn) refund(u, lost * 0.6);
  }

  // 1c. THEIR OWN WALLS STEADY THEM — a defender inside, unbroken, takes heart (Rome's garrison bonus, as an idea)
  const crestRate = siege.conform && siege.conform.cls && siege.conform.cls !== 'plain' ? (siege.conform.cls === 'summit' ? 0.08 : 0.05) : 0.02;
  for (const u of def) if (alive(u) && (u._sideIn || u._onWall) && u.morale != null) u.morale = Math.min(1.5, u.morale + crestRate * step);

  // 2. THE WALL — nobody walks through stone; a blocked company slides toward the nearest way in
  for (const u of bf.units) {
    if (u.withdrawn) continue;
    if (u._onWall) { u._pax = u.ax; u._paz = u.az; continue; }   // V1186_FORTRESS — the walk moves it
    if (siege.ends && !siege.enclosure && Math.abs(u.ax) > siege.X + 0.4) {   // V1168_LIE_OF_THE_LAND — past the wall's ends there is only the ground
      const WE = wallAt(siege, u.ax);
      if (s * u.az > WE + 1) u._sideIn = true;
      else if (s * u.az < WE - 1) u._sideIn = false;
      u.atWall = false;
      continue;
    }
    // V1226_SIEGE_WITS - beside a closed fort there is ground, not the front's line carried on for ever: past the front's half width, or
    // (a shaped fort - MEASURED on a ringfort: its outline at x 15 where the front's span reaches 24) outside the outline where the
    // nearest stretch of it is not the front. Only the fort's own outline bars the way there.
    const sideRoute = !!(u._way && u._way.legs && Math.abs(u.ax) > siege.X - 1.5 && s * u.az > WALL_Z + 1.5);
    if (WITS_ON && siege.enclosure && (Math.abs(u.ax) > siege.X + 0.4 || (!u._sideIn && (besideShaped(siege, u) || sideRoute)))) {
      u.atWall = false; u._climbSeg = null;
      blockReturns(siege, u); blockFootprint(siege, u); blockInner(siege, u, step);
      u._pax = u.ax; u._paz = u.az;
      continue;
    }
    const through = passage(siege, u.ax);
    if (isFlyingUnit(u)) { u.atWall = false; u._climbSeg = null; u._flying = true; u._sideIn = siege.enclosure ? (s * u.az > wallAt(siege, u.ax) + 0.5 && s * u.az < siege.enclosure.backZ && Math.abs(u.ax) < siege.X) : (s * u.az > wallAt(siege, u.ax) + 1); u._pax = u.ax; u._paz = u.az; continue; }
    const WZ = wallAt(siege, u.ax);   // V1156_DXF_WALLS — the wall where this company stands
    const inside = s * u.az > WZ;
    u.atWall = false;
    u._climbSeg = null;
    if (through) {
      // V1186_FORTRESS — ladders and a bridge lead UP, not through: an attacker climbs to the walk.
      const g0 = segAt(siege, u.ax);
      const ladderWay = g0 && (g0.laddered || g0.docked) && !g0.breached && !(siege.gate.broken && Math.abs(u.ax - siege.gate.x) < 1.8);
      // V1226_FIXES_SIEGE
      if (ladderWay && !u._sideIn && u.side === siege.attacker) { if (s * u.az > WZ - FACE) u.az = s * (WZ - FACE); u.atWall = true; u._climbSeg = g0; blockReturns(siege, u); blockInner(siege, u, step); u._pax = u.ax; u._paz = u.az; continue; }
      if (ladderWay && u._sideIn && u.side !== siege.attacker) { if (s * u.az < WZ + FACE) u.az = s * (WZ + FACE); u.atWall = true; blockReturns(siege, u); blockFootprint(siege, u); blockInner(siege, u, step); u._pax = u.ax; u._paz = u.az; continue; }
      if (s * u.az > WZ + 1) u._sideIn = true;
      else if (s * u.az < WZ - 1) u._sideIn = false;
      blockReturns(siege, u); blockFootprint(siege, u); blockInner(siege, u, step); u._pax = u.ax; u._paz = u.az;   // V1188_INNER_LINE; V1207_FOOTPRINT
      continue;
    }
    if (u._sideIn) {
      if (s * u.az < WZ + FACE) { u.az = s * (WZ + FACE); u.atWall = true; }
    } else if (s * u.az > WZ - FACE || inside) {
      u.az = s * (WZ - FACE); u.atWall = true;
    }
    if (u.atWall && alive(u)) {
      const px = nearestPassage(siege, u.ax);
      const wantsIn = u.side === siege.attacker;
      if (px != null && !u._goRound && !siege.engines.some((e) => e.unit === u && !e.done && !e.dead) && (wantsIn || Math.abs(px - u.ax) < 10)) u.ax += Math.sign(px - u.ax) * Math.min(Math.abs(px - u.ax), 2.4 * step);   // V1168_GO_ROUND — not while going round; V1186_FORTRESS_FIX2 — nor an engine bearer off its stretch
    }
    blockReturns(siege, u); blockFootprint(siege, u); blockInner(siege, u, step);
    if (siege.innerWards && siege.innerWards.length > 1 && !u._onWall) {
      const px = u._pax != null ? u._pax : u.ax, pz = u._paz != null ? siege.s * u._paz : siege.s * u.az, nz = siege.s * u.az;
      for (let wi = 1; wi < siege.innerWards.length; wi++) {
        const w = siege.innerWards[wi];
        const was = FOOT.inside(w.pts, px, pz), now = FOOT.inside(w.pts, u.ax, nz);
        if (was === now) continue;
        const wOpen = (siege.innerReturns || []).some((r) => r.ward === wi && (r.breached || r.open || r.docked || r.laddered));
        if (!wOpen) {
          const nr = FOOT.nearest(w.pts, u.ax, nz);
          const dx = px - nr.x, dz = pz - nr.z, dl = Math.hypot(dx, dz) || 1;
          u.ax = nr.x + (dx / dl) * FACE;
          u.az = siege.s * (nr.z + (dz / dl) * FACE);
          u.atWall = true;
        }
      }
    }
    u._pax = u.ax; u._paz = u.az;
  }
  goRound(bf, siege, atk);   // V1168_GO_ROUND
  contingency(bf, siege, atk, def);   // V1222_SIEGE_CONTINGENCY - every way in, whoever made it; wait by the work, never push at stone
  answerInside(siege, def, atk);   // V1169_ANSWER
  wallWalk(bf, siege, atk, def, step);   // V1186_FORTRESS

  // V1237_ENGINE_PICKUP - a piece without bearers, still wanted, is taken up by the nearest free attacking company (after the contingency,
  // so this walk is the last word this tick); a piece whose work an open way has made pointless is left lying
  if (PICKUP) for (const e of siege.engines) {
    if (!e.orphan || e.dead || e.done || e.unit) { releasePickup(e); continue; }
    if (mootBy(siege, e)) { releasePickup(e); e.orphan = false; e.done = true; e.abandoned = true; say(siege, `orphanmoot:${e.id}:${e.seg}`, `${cap(e.name)} is left lying: the way it was to make is open already.`); continue; }
    let best = null, bd = Infinity;
    for (const c of atk) {
      if (!alive(c) || c._sideIn || c._onWall || (c._playerOrder && c.order && c.order !== 'hold')) continue;
      if (siege.engines.some((f) => f.unit === c && !f.done && !f.dead)) continue;
      const d = Math.hypot(c.ax - e.x, c.az - e.z);
      if (d < bd) { bd = d; best = c; }
    }
    if (e.walker !== best) releasePickup(e);
    if (!best) continue;
    if (bd < 2.2) {
      releasePickup(e);
      e.unit = best; e.orphan = false; e.pickedUp = (e.pickedUp | 0) + 1; best._way = null;
      say(siege, `pickup:${e.id}:${e.seg}`, `Another company takes up ${e.name} where its bearers fell, and drags it on toward the wall.`);
    } else { best.order = 'move'; best.targetUnit = null; best.targetX = e.x; best.targetZ = e.z; best._siegeSteer = true; best._siegeWaitUntil = 0; e.walker = best; }
  }

  // 3. THE ENGINES WITH A COMPANY — ram, tower, ladders
  for (const e of siege.engines) {
    if (!e.unit) continue;
    const u = e.unit;
    if (e.dead || e.done) { if (!e.released && (u._siegeSteer || u._playerOrder) && !siege.engines.some((f) => f !== e && f.unit === u && !f.done && !f.dead)) { e.released = true; u._siegeSteer = false; u._playerOrder = false; u.order = 'hold'; u.targetX = null; u.targetZ = null; } continue; }   // its work done, the company fights on — V1186_FORTRESS_FIX3: unless a sibling engine still owns it   /* V1222_RELEASE_ONCE - released once, not every tick (the contingency gives it a way in) */
    if (!alive(u)) {   // V1237_ENGINE_PICKUP - the bearers are down but the piece is whole: it waits for another company while its work is wanted
      if (PICKUP && BORNE.has(e.id) && !(e.hp <= 0) && !mootBy(siege, e)) { e.unit = null; e.orphan = true; e.orphanAt = siege.time; say(siege, `orphan:${e.id}:${e.seg}`, `${cap(e.name)} stands where its bearers fell. It is still wanted: another company will take it up.`); continue; }
      e.dead = true; say(siege, null, `${cap(e.name)} is abandoned where it stands.`); continue;
    }
    // V1186_FORTRESS_FIX3 — one company, one unfinished engine: a shared bearer works
    // the first engine in the array (ram, tower, ladders) and the rest wait their turn.
    if (siege.engines.some((f) => f !== e && f.unit === u && !f.done && !f.dead && siege.engines.indexOf(f) < siege.engines.indexOf(e))) continue;
    e.x = u.ax; e.z = u.az;
    const seg = siege.segs[e.seg];
    const gx = workXOf(siege, e);   // V1237_RAM_ANY_WALL
    // V1161_ENGINE_ORDERS — a click or a manoeuvre names the stretch. Only the siege's own steer writes gx.
    const pointed = !!(u._playerOrder && u.order && u.order !== 'hold');
    if (!pointed && !u._thenCross && (!u.order || u.order === 'hold' || u._siegeSteer || (u.atWall && Math.abs(u.ax - gx) > 2.2))) {   // V1186_FORTRESS_FIX2 — held at the wrong stretch, the bearer is steered back to its work; V1238_SKY_BRIDGE — but not while a river hop owns its target: re-steering every tick froze every bearer at the cleft's lip (measured)
      u.order = 'move'; u.targetX = gx; u.targetZ = s * (wallAt(siege, gx) - 1); u._siegeSteer = true;   // V1156_DXF_WALLS
    }
    if (pointed) {
      u._siegeSteer = false;
      if (u.order === 'move' && u.targetX != null && (e.id !== 'ram' || RAMWALL)) {   // V1237_RAM_ANY_WALL
        const g = segAt(siege, u.targetX);
        let pick = (g && (!g.gate || e.id === 'ram')) ? g : null;   // V1237_RAM_ANY_WALL - a ram may be pointed at the gate or at any course
        if (!pick) {
          let best = Infinity;
          for (const sg of siege.segs) {
            if (sg.gate) continue;
            const mx = (sg.x0 + sg.x1) / 2;
            const d = Math.abs(mx - u.targetX);
            if (d < best) { best = d; pick = sg; }
          }
        }
        if (pick) { e.seg = pick.i; e.rseg = null; }
        // V1186_FORTRESS — pointed past a corner or at the back, the engine works that return.
        if (e.id !== 'ram' && siege.returns && siege.returns.length && u.targetX != null && (Math.abs(u.targetX) > siege.X + 1 || (u.targetZ != null && siege.s * u.targetZ > (siege.enclosure ? siege.enclosure.backZ - 3 : Infinity)))) { let bd = Infinity, rp = null; for (const r of siege.returns) { const dd = Math.hypot(r.x - u.targetX, siege.s * r.z - (u.targetZ != null ? u.targetZ : siege.s * r.z)); if (dd < bd) { bd = dd; rp = r; } } if (rp) e.rseg = rp; }
      }
    } else if (u.order !== 'move' || u.targetX !== gx) u._siegeSteer = false;
    // V1186_FORTRESS — a tower or ladders pointed at a return works that face.
    if (e.rseg && e.id !== 'ram') {
      const r = e.rseg;
      const fx = r.side === 'back' ? r.x : r.x + (r.side === 'right' ? FACE : -FACE);
      const fz = r.side === 'back' ? s * (r.z + FACE) : s * r.z;
      if (!pointed && !u._thenCross && (!u.order || u.order === 'hold' || u._siegeSteer)) { u.order = 'move'; u.targetX = fx; u.targetZ = fz; u._siegeSteer = true; }   // V1238_SKY_BRIDGE
      const thereR = Math.hypot(u.ax - fx, u.az - fz) < 2.6;
      if (!thereR) continue;
      if (e.permit > 0) { e.permit -= step; continue; }
      if (e.id === 'tower') { e.work += step / L.reload; say(siege, `rtower:${r.side}:${r.z}`, 'A siege tower rolls up against the return wall.'); if (e.work >= ENGINES.tower.dock) { r.docked = true; e.done = true; say(siege, `rdocked:${r.side}:${r.z}`, 'The bridge drops onto the return\'s wall-walk.'); } }
      else if (e.id === 'ladders') { e.work += step; if (defendersNear(def, r.x, 7)) killMarks(bf, u, carry(u, 0.015 * u.men0 * step)); if (e.work >= ENGINES.ladders.climb) { r.laddered = true; e.done = true; say(siege, `rover:${r.side}:${r.z}`, 'Ladders are up against the return!'); } }
      continue;
    }
    const segNow = siege.segs[e.seg];
    const workX = (pointed && e.id === 'ram' && u.targetX != null && !RAMWALL) ? u.targetX : workXOf(siege, e);   // V1237_RAM_ANY_WALL
    const there = Math.abs(u.ax - workX) < 2.2 && s * u.az >= wallAt(siege, u.ax) - FACE - 0.4;   // V1156_DXF_WALLS_FIX — the wall where the company stands
    if (!there) continue;
    if (e.permit > 0) {
      e.permit -= step;
      say(siege, `permit:${e.id}`, `${cap(e.name)} waits at the wall for its stamp. The clerk is on a break.`);
      if (e.permit <= 0) say(siege, `stamped:${e.id}`, `Stamped in triplicate. ${cap(e.name)} may now proceed against the walls.`);
      continue;
    }
    const strength = Math.max(0.25, u.men / u.men0);
    const fillId = (e.id === 'ram' && !ramAtGate(siege, e)) ? 'tower' : e.id;   // V1237_RAM_ANY_WALL - a ram at a course needs the ditch filled as a tower does
    const iceMul = (siege.planeProfile && siege.planeProfile.rimeIceRamp && siege.moat && !siege.moat.wet) ? 0.7 : 1;   // V1249_PLANE_SIEGE — Rime ice ramps
    if (fillId !== 'ram' && fillId !== 'noderam' && !seg.filled && MOAT.fillNeed(siege, fillId) * iceMul > 0) {   // V1222_MOAT_FILL
      e.fill = (e.fill || 0) + step * strength / iceMul;
      if (defendersNear(def, gx, 7)) killMarks(bf, u, carry(u, 0.015 * u.men0 * step));
      say(siege, `fill:${e.seg}`, siege.moat.wet ? 'They throw fascines into the moat under the wall. The water takes them, and then it takes no more.' : 'They fill the ditch before the wall with earth and fascines, so the tower can roll.');
      if (e.fill >= MOAT.fillNeed(siege, fillId)) { seg.filled = true; say(siege, `filled:${e.seg}`, siege.moat.wet ? 'The moat is filled at one course: the ladders can reach the wall there.' : 'The ditch is filled at one course: the tower can roll to the wall.'); }
      continue;
    }
    if (SW.isWorker(e.id)) { SW.work(e, { siege, seg, u, step, strength, L, near: defendersNear(def, gx, 7), kill: (uu, n) => killMarks(bf, uu, carry(uu, n)), say: (k, t) => say(siege, k, t), segs: siege.segs, def, wallAt: (x) => wallAt(siege, x) }); continue; }   // V1222_ENGINES - a worker at its course
    const ramRateMul = (e.id === 'noderam' ? (PS.NODERAM_DEF.breachBonus || 1.45) : 1) * ((siege.planeProfile && siege.planeProfile.marrowBoneRam) ? 1.2 : 1);
    if ((e.id === 'ram' || e.id === 'noderam') && !ramAtGate(siege, e)) {   // V1237_RAM_ANY_WALL + V1249_PLANE_SIEGE
      if (seg.breached || seg.hp <= 0) { e.done = true; continue; }
      seg.hp -= (ENGINES[e.id].rate || ENGINES.ram.rate) * ramRateMul * RAM_WALL * strength * L.wallTake * step * (siege.planEdge || 1);
      say(siege, `ramwall:${e.seg}`, 'A ram is run against the curtain itself: the course shudders at every stroke.');
      if (seg.hp <= 0) { seg.hp = 0; seg.breached = true; e.done = true; say(siege, null, 'A BREACH! The ram has beaten a hole through the course.'); }
    } else if (e.id === 'ram' || e.id === 'noderam') {
      if (siege.gate.broken) { e.done = true; continue; }
      if (Math.abs(u.ax - siege.gate.x) >= 2.2) continue;   // V1161_ENGINE_ORDERS — a ram bites only the gate
      siege.gate.hp -= (ENGINES[e.id].rate || ENGINES.ram.rate) * ramRateMul * strength * L.wallTake * step * (siege.planEdge || 1);   // V1171_BURNING_SCRIPT + V1249_PLANE_SIEGE
      say(siege, 'ram', 'The ram reaches the gate. Every stroke of it carries across the field.');
      if (siege.walls.oil) {
        killMarks(bf, u, carry(u, OIL_KILL * u.men0 * step * SW.oilCover(siege, u)));   // V1222_ENGINES - a sow over the ram's crew
        e.hp -= 4 * step;
        say(siege, 'oil', 'Oil comes down over the gatehouse, smoking.');
        if (e.hp <= 0) { e.dead = true; say(siege, 'ramburnt', 'The ram burns under the gate.'); continue; }
      }
      if (siege.gate.hp <= 0) { siege.gate.broken = true; siege.gate.hp = 0; e.done = true; say(siege, 'gate', 'THE GATE IS DOWN.'); }
    } else if (e.id === 'tower') {
      e.work += (step / L.reload) * ((siege.planeProfile && siege.planeProfile.galeSails) ? 1.5 : 1);   // V1249_PLANE_SIEGE — Gale tower sails
      say(siege, `tower:${e.seg}`, 'A siege tower rolls up against the wall; its bridge is coming down.');
      if (e.work >= ENGINES.tower.dock) { seg.docked = true; e.done = true; say(siege, `docked:${e.seg}`, 'The tower\'s bridge drops onto the wall-walk. Men pour across it.'); }
    } else if (e.id === 'ladders') {
      e.work += step;
      if (defendersNear(def, gx, 7)) killMarks(bf, u, carry(u, 0.015 * u.men0 * step));
      say(siege, `ladders:${e.seg}`, 'Ladders go up against the wall, and men go up them, and some come down faster.');
      if (e.work >= ENGINES.ladders.climb) { seg.laddered = true; e.done = true; say(siege, `over:${e.seg}`, 'They are over the wall on the ladders!'); }
    }
  }

  // 4. THE ENGINES THAT STAND ALONE — onager and ballista
  for (const e of siege.engines) {
    if (e.dead || e.unit) continue;
    if (!e.friendly && def.some((u) => alive(u) && Math.hypot(u.ax - e.x, u.az - e.z) < 2.5)) { e.dead = true; say(siege, null, `The defenders sally and burn ${e.name}.`); continue; }   // V1163_OUTSIDE
    if (e.orphan || (BORNE.has(e.id) && !ENGINES[e.id].range)) continue;   // V1237_ENGINE_PICKUP - a piece waiting for bearers does not shoot
    if (SW.isWorker(e.id) || ARSENAL.isArsenalWorker(e.id)) continue;   // V1222_ENGINES_CREWS V1226_SIEGE_DIVERSITY
    const E = ENGINES[e.id];
    const updraft = (siege.planeProfile && siege.planeProfile.emberUpdraft && (e.id === 'firepots' || E.fire)) ? 1.3 : 1;   // V1249_PLANE_SIEGE — Ember fire-pot updraft
    const range = E.range * L.range * updraft;
    const target = e.friendly ? menTarget(atk, e)
      : ((e.id === 'onager' || E.targets === 'wall') ? wallTarget(siege, e)
      : (EMPLACEMENTS.priorityTarget(siege, e.x, e.z, range) || menTarget(def, e)));
    if (!target) continue;
    e.tx = target.x; e.tz = target.z;   // V1226_ENGINE_FACING
    const d = Math.hypot(target.x - e.x, target.z - e.z);
    if (d > range - 0.5) {
      if (!e.friendly) {
        e.z += s * Math.min(1.2 * step, d - range + 0.5);   // forward, toward the wall
        if (s * e.z > wallAt(siege, e.x) - FACE - 4) e.z = s * (wallAt(siege, e.x) - FACE - 4);   // V1156_DXF_WALLS
      }
      if (L.range < 1) say(siege, `close:${e.id}`, `${cap(e.name)} is hauled closer: under this gravity it cannot reach from the line.`);
      continue;
    }
    if (e.permit > 0) {
      e.permit -= step;
      say(siege, `permit:${e.id}`, `${cap(e.name)} is loaded and aimed and may not loose until Form S-9 comes back.`);
      if (e.permit <= 0) say(siege, `stamped:${e.id}`, `Form S-9 returns, stamped. ${cap(e.name)} looses.`);
      continue;
    }
    e.reload -= step;
    if (e.reload > 0) continue;
    e.reload = reloadOf(siege, E.reload);
    if (siege.planeProfile && siege.planeProfile.bombardCookoff > 0 && e.id === 'bombard' && roll(siege) < siege.planeProfile.bombardCookoff) {
      e.hp -= 28;
      say(siege, `cookoff:${e.shots | 0}`, 'Ember heat cooks off the bombard charge early — the barrel shudders!');
      if (e.hp <= 0) { e.dead = true; say(siege, null, 'The overheated bombard bursts in a shower of ember-iron!'); }
      continue;
    }
    loose(bf, siege, e, target);
  }

  // 4a. V1222_ENGINES_CREWS - THE SAPPERS, THE MINERS, THE BORE, THE FASCINE CART, THE CROW: each its own party, to its course and at work there
  for (const e of siege.engines) {
    if (e.dead || e.done || e.unit || !(SW.isWorker(e.id) || ARSENAL.isArsenalWorker(e.id))) continue;
    if (!(e.crew > 0)) { e.dead = true; say(siege, `lost:${e.id}:${e.seg}`, `${cap(e.name)} ${e.id === 'sappers' ? 'are' : 'is'} cut down at the wall.`); continue; }
    const seg = siege.segs[e.seg]; if (!seg) { e.done = true; continue; }
    const gx = (seg.x0 + seg.x1) / 2, fz = s * (wallAt(siege, gx) - FACE - 0.5);
    const dx = gx - e.x, dz = fz - e.z, dd = Math.hypot(dx, dz);
    if (dd > 0.6) { const mv = Math.min(dd, 1.6 * step); e.x += (dx / dd) * mv; e.z += (dz / dd) * mv; continue; }
    if (e.permit > 0) { e.permit -= step; continue; }
    e.men = e.crew;
    const wCtx = { siege, seg, u: e, step, strength: Math.max(0.25, e.crew / e.crew0), L, near: defendersNear(def, gx, 7), say: (k, t) => say(siege, k, t), segs: siege.segs, def, wallAt: (x) => wallAt(siege, x),
      kill: (uu, n) => { if (uu === e) e.crew = Math.max(0, e.crew - n); else killMarks(bf, uu, carry(uu, n)); } };
    if (ARSENAL.isArsenalWorker(e.id)) ARSENAL.workArsenal(e, wCtx);
    else SW.work(e, wCtx);
  }

  // 4b. V1210_BEAST_SIEGE - THE BEASTS AT THE WALL: an attacking Edge Beast with no foe in reach turns its volley on the stone
  try {
    BEAST.aim(bf, siege, atk, def, step, { wallTarget, wallAt, say: (k, t) => say(siege, k, t), roll: () => roll(siege) });
    BEAST.burn(siege, step, (k, t) => say(siege, k, t));
    BEAST.aimLesser(bf, siege, atk, def, step, { wallAt, say: (k, t) => say(siege, k, t), killMarks: (b, uu, n) => killMarks(b, uu, carry(uu, n)) });   // V1217_BEAST_FORT - the lesser beasts at the wall
  } catch (_) { /* the onagers still throw */ }

  // 5. THE STONES LAND
  for (let i = siege.flights.length - 1; i >= 0; i--) {
    const f = siege.flights[i];
    if (siege.time < f.born + f.life) continue;
    siege.flights.splice(i, 1);
    if (f.kind === 'beast' && f.fate === 'wide') { try { BEAST.land(bf, siege, f, (k, t) => say(siege, k, t)); } catch (_) { /* the house stands */ } continue; }   // V1212_CIVIL_BUILDINGS - a wide beast blow goes on, onto a house (beastsiege.land's collateral branch; measured: step 5 dropped every wide flight)
    if (f.fate !== 'true') continue;
    if (f.friendly) {
      if (!f.fromEmplacement) {
        const foe = (f.unit && alive(f.unit)) ? f.unit : atk.find((u) => alive(u) && Math.hypot(u.ax - f.x1, u.az - f.z1) < 3);
        if (foe) killMarks(bf, foe, carry(foe, (f.kind === 'ballista' ? ENGINES.ballista.kill : 0.015) * foe.men0));
      }
      continue;
    }
    if (f.kind === 'onager' || (ENGINES[f.kind] && ENGINES[f.kind].targets === 'wall')) {   // V1222_ENGINES - every wall-breaker lands by its own weight
      const dmg = (ENGINES[f.kind].dmg != null ? ENGINES[f.kind].dmg : ENGINES.onager.dmg) * L.dmg * L.wallTake * (siege.planEdge || 1); if (ENGINES[f.kind].fire && f.seg && SW.setFire(siege, f.seg, ENGINES[f.kind].fire)) say(siege, `fire:${f.seg.i}`, 'A fire-pot bursts on the wall, and the course takes the fire.');   /* V1222_ENGINES */   // V1171_BURNING_SCRIPT — where the plan says the wall is thin
      const EK = ENGINES[f.kind] || {};
      if (f.emplacement && !f.emplacement.down) {
        EMPLACEMENTS.damageEmplacement(bf, siege, f.emplacement, dmg * Math.max(1.35, EK.antiEmplacement || 1), { fire: EK.fire || 0, freeze: EK.freeze || 0, stone: true, say: (k, t) => say(siege, k, t) });   // V1236_WORKS_HOLD - a stone, as a stone
        if (dmg > 0 && !(siege.kind && siege.kind.unbreachable)) {
          const em = f.emplacement;
          if (em.towerIdx != null && siege.towers[em.towerIdx] && !siege.towers[em.towerIdx].down) {
            const tw = siege.towers[em.towerIdx];
            tw.hp -= dmg * 0.85;
            if (tw.hp <= 0 && !tw.down) { tw.down = true; say(siege, null, 'A wall tower comes down in a slide of its own masonry.'); }
          } else {
            const ez = em.zone || (em.def && em.def.zone);
            const innerWork = ez === 'alcove' || ez === 'cavalier';
            const splash = innerWork ? 0.65 : 0.85;
            const sg = f.seg || segAt(siege, em.x) || siege.segs.find((q) => !q.gate && !q.breached);
            if (sg && !sg.gate && !sg.breached) {
              sg.hp -= dmg * splash;
              if (sg.hp <= 0) { sg.breached = true; sg.hp = 0; say(siege, null, 'A BREACH! The wall opens and the rubble makes a ramp.'); }
            }
          }
        }
      } else if (f.tower) {
        f.tower.hp -= dmg * 1.2;
        if (f.tower.hp <= 0 && !f.tower.down) { f.tower.down = true; say(siege, null, 'A wall tower comes down in a slide of its own masonry.'); }
      } else if (f.seg && !(siege.kind && siege.kind.unbreachable)) {
        f.seg.hp -= dmg;
        if (f.seg.hp <= 0 && !f.seg.breached) { f.seg.breached = true; f.seg.hp = 0; say(siege, null, 'A BREACH! The wall opens and the rubble makes a ramp.'); }
      }
      const near = def.find((u) => alive(u) && Math.hypot(u.ax - f.x1, u.az - f.z1) < 3);
      if (near) killMarks(bf, near, carry(near, 0.015 * near.men0));
    } else if (f.kind === 'beast') {
      const hit = BEAST.land(bf, siege, f, (k, t) => say(siege, k, t));
      if (hit && hit.what && hit.what !== 'gate' && hit.what !== 'shrugged') {
        const near = def.find((u) => alive(u) && Math.hypot(u.ax - f.x1, u.az - f.z1) < 3);
        if (near) killMarks(bf, near, carry(near, 0.01 * near.men0));
      }
    } else if (f.emplacement && !f.emplacement.down) {
      const EK = ENGINES[f.kind] || {};
      EMPLACEMENTS.damageEmplacement(bf, siege, f.emplacement, (EK.dmg || 22) * (EK.antiEmplacement || 1.2) * L.dmg, { fire: EK.fire || 0, freeze: EK.freeze || 0, stone: true, say: (k, t) => say(siege, k, t) });   // V1236_WORKS_HOLD2 - any engine's missile is a stone to a work
    } else if ((f.kind === 'ballista' || (ENGINES[f.kind] && ENGINES[f.kind].targets === 'men')) && f.unit && alive(f.unit)) {
      const EM = ENGINES[f.kind] || {};   // V1227_ARSENAL_TRUE - kill is a share of the company; an organ gun looses its salvo; the bell shakes the men it tolls over
      killMarks(bf, f.unit, carry(f.unit, (EM.kill || ENGINES.ballista.kill) * (EM.salvo || 1) * f.unit.men0));
      if (EM.shake && f.unit.morale != null) { f.unit.morale = Math.max(0.05, f.unit.morale - EM.shake * 0.25); say(siege, `shake:${f.kind}`, 'The bell tolls over the wall, and the men on it lose heart.'); }
    }
  }

  // 6. THE WALL TOWERS LOOSE — at the nearest attacker in reach, and at a siege tower before anything
  for (const tw of siege.towers) {
    if (tw.down) continue;
    tw.reload -= step;
    if (tw.reload > 0) continue;
    tw.reload = reloadOf(siege, TOWER_RELOAD * (L.flankTowers ? 0.75 : 1) * ((siege.planeProfile && siege.planeProfile.towerReloadMult) || 1));   // V1249_PLANE_SIEGE — ley 4-5 nexus tower reload
    const tz = s * wallAt(siege, tw.x);   // V1156_DXF_WALLS — the tower stands on the traced wall
    const engine = siege.engines.find((e) => !e.dead && !e.done && e.id === 'tower' && Math.hypot(e.x - tw.x, e.z - tz) < TOWER_RANGE);
    if (engine && roll(siege) < 0.5) {
      engine.hp -= 14;
      say(siege, 'firearrows', 'Fire arrows from the towers into the siege tower\'s hides.');
      if (engine.hp <= 0) { engine.dead = true; say(siege, null, 'The siege tower goes up in flames before it reaches the wall.'); }
      continue;
    }
    let near = null, nd = Infinity;
    for (const u of atk) {
      if (!alive(u) || u._sideIn) continue;
      const dd = Math.hypot(u.ax - tw.x, u.az - tz);
      if (dd < nd) { nd = dd; near = u; }
    }
    const inkMul = (siege.planeProfile && siege.planeProfile.umbraInkCover) ? 0.75 : 1;   // V1249_PLANE_SIEGE — Umbra inkwater cover
    if (near && nd < TOWER_RANGE) killMarks(bf, near, carry(near, TOWER_KILL * near.men0 * SW.coverOf(siege, near) * inkMul));   /* V1222_ENGINES - mantlets, the sap */
  }
  EMPLACEMENTS.tickEmplacements(bf, siege, atk, def, step, { killMarks: (b, uu, n) => killMarks(b, uu, carry(uu, n)), say: (k, t) => say(siege, k, t) });

  // 6b. COMPOSITE WARD FALL RAMIFICATIONS
  if (siege.innerReturns && siege.innerReturns.length) {
    for (const r of siege.innerReturns) {
      if (!r.breached || r.ward == null) continue;
      if (!siege.wardFallen) siege.wardFallen = {};
      if (siege.wardFallen[r.ward]) continue;
      siege.wardFallen[r.ward] = true;
      for (const du of def) if (alive(du) && du.morale != null) du.morale = Math.max(0.1, du.morale - (r.role === 'citadel' ? 0.08 : 0.05));
      for (const au of atk) if (alive(au) && au.morale != null) au.morale = Math.min(1.5, au.morale + (r.role === 'citadel' ? 0.10 : 0.06));
      say(siege, `wardfall:${r.ward}`, r.role === 'citadel' ? 'The citadel inner wall gives way!' : `The composite ${r.role || 'inner'} ward is breached!`);
    }
  }

  // 7. THE WALLS GROW BACK, on a plane that lets them or where livingwood wards stand
  for (const g of siege.segs) {
    if (g.breached || g.hp >= g.hp0) continue;
    const isLiving = g.stuff === 'livingwood' || g.stuff === 'thorn' || g.stuff === 'fungus';
    const rate = L.regrow > 0 ? L.regrow : (isLiving && siege.foot && siege.foot.composite ? 0.6 : 0);
    if (!(rate > 0)) continue;
    g.hp = Math.min(g.hp0, g.hp + rate * step);
    if (g.hp >= g.hp0 * 0.98) say(siege, `regrow:${g.i}`, (g.stuff || siege.walls.stuff) === 'timber' || isLiving ? 'The battered palisade puts out new shoots and stands up straight again.' : 'A cracked stretch of wall knits itself shut while nobody is looking.');
  }

  // 7b. THE KIND'S OWN TRICKS — the false wall is found by whoever stands at it; a shifting gate moves
  if (siege.kind) {
    for (const g of siege.segs) {
      if (!g.false || g.found) continue;
      const mid = (g.x0 + g.x1) / 2;
      if (atk.some((u) => alive(u) && u.atWall && Math.abs(u.ax - mid) < siege.segW)) { g.found = true; say(siege, `found:${g.i}`, 'A company leans on the wall, and the wall is not there. They are through!'); }
    }
    if (siege.kind.shifting && !siege.gate.broken) {
      const phase = Math.floor(siege.time / 40);
      if (phase !== (siege._gatePhase | 0)) {
        siege._gatePhase = phase;
        const open = siege.segs.filter((g) => !g.gate && !g.breached && !g.docked && !g.laddered);
        const to = open[Math.floor(roll(siege) * open.length)];
        if (to) { for (const g of siege.segs) g.gate = false; to.gate = true; siege.gate.x = (to.x0 + to.x1) / 2; if (phase) say(siege, null, 'The walls turn on their schedule. The gate is somewhere else now.'); }
      }
    }
  }

  // V1163_OUTSIDE — the dark takes the rider off. The army stays. The end is how the field stood.
  if (siege.dark && siege.dark.exit && !siege.result) {
    const g0 = siege.dark.grace != null ? siege.dark.grace : 48;
    if (siege.time >= g0) {
      siege.split = Math.min(1, (siege.time - g0) / 12);
      if (siege.split >= 1) {
        siege.riderOut = true;
        say(siege, 'dark', 'The clouds close on the sun. The ring takes you, and not the army. They stay, and the end follows how it stood.');
        finish(bf, siege, leaveResolve(bf));
      }
    }
  }

  // 8. THE PLAZA AND THE CLOCK
  const P = siege.plaza;
  const holderUnits = atk.filter((u) => alive(u) && Math.hypot(u.ax - P.x, u.az - P.z) < 5 && (!(siege.innerWard || siege.innerFoot) || u._innerIn));   // V1188_INNER_LINE; V1208_INNER_FOOT
  const holders = holderUnits.length;
  const keepers = def.filter((u) => alive(u) && Math.hypot(u.ax - P.x, u.az - P.z) < 7).length;
  if (holders && !keepers) {   // V1226_FIXES5_SIEGE — send an inside garrison company to contest an occupied plaza
    const insideDef = def.filter((u) => alive(u) && u._sideIn && !u._playerOrder);
    let responder = insideDef.filter((u) => !u.inCombat).sort((a, b) => Math.hypot(a.ax - P.x, a.az - P.z) - Math.hypot(b.ax - P.x, b.az - P.z))[0];
    if (!responder && P.hold >= 1.0) {
      responder = insideDef.filter((u) => !u.combatTarget || Math.hypot(u.combatTarget.ax - P.x, u.combatTarget.az - P.z) >= 7)
        .sort((a, b) => Math.hypot(a.ax - P.x, a.az - P.z) - Math.hypot(b.ax - P.x, b.az - P.z))[0];
      if (responder) {
        const dx = P.x - responder.ax, dz = P.z - responder.az, dd = Math.hypot(dx, dz) || 1;
        const mv = Math.min(dd, 3.6 * step);
        responder.ax += (dx / dd) * mv; responder.az += (dz / dd) * mv;
        responder.inCombat = false; responder.combatTarget = null;
      }
    }
    if (responder) {
      responder.order = 'attack'; responder.targetUnit = holderUnits[0];
      responder.targetX = P.x; responder.targetZ = P.z; responder._siegeSteer = true;
    }
    P.hold += step;
    say(siege, 'plaza', 'The attackers stand in the plaza. Hold it, and the place is theirs.');
  } else P.hold = Math.max(0, P.hold - step);
  if (P.hold >= PLAZA_HOLD) finish(bf, siege, 'taken');
  else if (siege.time >= siege.limit) finish(bf, siege, 'held');
  else if (!atk.some(alive)) finish(bf, siege, 'held');
  else if (!def.some(alive)) finish(bf, siege, 'taken');
  return siege;
}

/**
 * Give men back that the field's own step took (cover, frontage), and the
 * morale they cost: fieldcraft's moraleTick had already read the full loss
 * (4 x the fraction of the company) and moved its mark past it.
 */
function refund(u, n) {
  const back = Math.max(0, Math.min(n, u.men0 - u.men));
  if (!back) return;
  u.men += back;
  u.marks = Math.min(u.marks0, Math.max(u.marks, Math.ceil(u.marks0 * (u.men / u.men0))));
  if (u.morale != null) u.morale += (back / Math.max(1, u.men0)) * 4.0;
  if (u._menPrev != null) u._menPrev = u.men;
}

function carry(u, x) {
  u._siegeCarry = (u._siegeCarry || 0) + Math.max(0, x);
  const n = Math.floor(u._siegeCarry);
  u._siegeCarry -= n;
  return n;
}
function defendersNear(def, x, r) { return def.some((u) => alive(u) && Math.abs(u.ax - x) < r); }
function cap(s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); }

/** An onager's mark: covering wall tower in this sector first, then the weakest stretch near the middle. */
function wallTarget(siege, e) {
  const EK = e && e.id ? ENGINES[e.id] : null;
  const fireOnly = !!(EK && EK.fire > 0 && !(EK.dmg > 0));
  if (!fireOnly && !(EK && EK.targets === 'wall')) {
    const em = EMPLACEMENTS.priorityTarget(siege, e.x, e.z, Infinity, { laneX: e.x, laneHalf: 5.5, majorOnly: true });
    if (em) return em;
  }
  // V1227_SECTOR_BREACH - clear the local flanking tower protecting this engine's sector (<= 7.5), not far corner towers across the whole front
  const tw = siege.towers.filter((t) => !t.down && Math.abs(t.x - e.x) <= 7.5).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
  if (tw) return { x: tw.x, z: siege.s * wallAt(siege, tw.x), tower: tw };   // V1156_DXF_WALLS
  const segPt = (g) => g.ret ? { x: g.x, z: siege.s * g.z } : { x: (g.x0 + g.x1) / 2, z: siege.s * wallAt(siege, (g.x0 + g.x1) / 2) };   // V1186_FORTRESS_FIX4 — ranged truly, not sideways only
  // V1188_INNER_LINE — staged: the inner line is ranged once the outer stands open
  const outerOpen = siege.gate.broken || siege.segs.some((g) => g.breached || g.docked || g.laddered) || (siege.returns || []).some(retOpen);
  const pool = (siege.innerReturns && siege.innerReturns.length && outerOpen)
    ? siege.innerReturns.filter((g) => !g.breached && !g.docked)
    : siege.segs.concat(siege.returns || []);
  const seg = pool.filter((g) => !g.gate && !g.breached && !g.docked)
    .sort((a, b) => (a.hp - b.hp) || (Math.hypot(segPt(a).x - e.x, segPt(a).z - e.z) - Math.hypot(segPt(b).x - e.x, segPt(b).z - e.z)))[0];
  return seg ? (seg.ret ? { x: seg.x, z: siege.s * seg.z, seg } : { x: (seg.x0 + seg.x1) / 2, z: siege.s * wallAt(siege, (seg.x0 + seg.x1) / 2), seg }) : null;   // V1156_DXF_WALLS; V1186_FORTRESS — returns are marks too
}
/** A ballista's mark: the nearest man on the walls. */
function menTarget(def, e) {
  let best = null, bd = Infinity;
  for (const u of def) {
    if (!alive(u)) continue;
    const d = Math.hypot(u.ax - e.x, u.az - e.z);
    if (d < bd) { bd = d; best = u; }
  }
  return best ? { x: best.ax, z: best.az, unit: best } : null;
}

/** Loose one stone or bolt, its fate decided by the plane's laws. */
function loose(bf, siege, e, target) {
  const L = siege.laws, E = ENGINES[e.id];
  e.shots = (e.shots | 0) + 1;
  let fate = roll(siege) < Math.min(0.95, E.hit / L.scatter) ? 'true' : 'wide';
  if (L.conviction) {
    const crew = (siege.attacker === 'left' ? bf.left : bf.right).filter(alive);
    const morale = crew.length ? crew.reduce((n, u) => n + (u.morale != null ? Math.max(0, Math.min(1, 0.5 + u.morale / 2)) : 0.75), 0) / crew.length : 0.5;
    if (roll(siege) < 0.08 + 0.4 * (1 - morale)) {
      fate = 'faithless';
      say(siege, 'faithless', 'A stone stops believing in down halfway across, and drifts off like a dropped glove.');
    } else if (fate === 'wide' && roll(siege) < morale * 0.5) fate = 'true';   // a crew that believes, lands
  }
  if (fate !== 'faithless' && L.lost && roll(siege) < L.lost) {
    fate = 'up';
    say(siege, 'up', 'One stone is still going up. The Guild has opened a file.');
  }
  if (fate === 'true' && L.transmute && roll(siege) < L.transmute) {
    fate = 'changed';
    const what = ['a startled goose', 'a cabbage', 'a small brass bell', 'somebody\'s hat', 'a very surprised fish'][Math.floor(roll(siege) * 5)];
    say(siege, null, `A stone leaves the arm of ${e.name} and arrives as ${what}. Both sides stop to look.`);
  }
  const wideX = fate === 'wide' ? (roll(siege) - 0.5) * 8 : 0;
  const wideZ = fate === 'wide' ? (roll(siege) - 0.3) * 6 * L.scatter : 0;
  siege.flights.push({
    kind: e.id, fate, born: siege.time, life: e.id === 'onager' ? (fate === 'faithless' ? 4.5 : 1.6 / Math.sqrt(L.range)) : 0.6,
    x0: e.x, z0: e.z, x1: target.x + wideX, z1: target.z + wideZ,
    peak: e.high ? FRIENDLY_PEAK : (e.id === 'onager' ? (L.range < 1 ? 9 : L.range > 1.2 ? 4.5 : 6.5) * (L.loft ? 1.3 : 1) : 1.2),
    friendly: !!e.friendly,
    seg: target.seg || null, tower: target.tower || null, emplacement: target.emplacement || null, unit: target.unit || null, loft: L.loft || E.loft,
  });
  say(siege, `first:${e.id}`, `${cap(e.name)} looses its first ${e.id === 'onager' ? (L.loft ? 'fire pot' : 'stone') : 'bolt'}.`);
}

function finish(bf, siege, how) {
  if (siege.result) return;
  siege.result = how;
  const atkWon = how === 'taken';
  const leftWon = (siege.attacker === 'left') === atkWon;
  bf.resolved = leftWon ? 'victory' : 'defeat';
  const menOf = (arr) => arr.reduce((n, u) => n + (u ? u.men : 0), 0);
  const men0Of = (arr) => arr.reduce((n, u) => n + (u ? u.men0 : 0), 0);
  bf.outcome = bf.outcome || { status: bf.resolved, ...fieldCount(bf), duration: bf.tacticalTime };   // V1192_WHOLE_MEN
  bf.outcome.siege = how;
  // the side that lost the place breaks from it
  for (const u of (atkWon ? (siege.defender === 'left' ? bf.left : bf.right) : (siege.attacker === 'left' ? bf.left : bf.right))) {
    if (alive(u)) { u.broken = true; u.order = 'rout'; u.inCombat = false; u.combatTarget = null; }
  }
  siege.lines.push(atkWon ? `${cap(siege.name)} IS TAKEN.` : `${cap(siege.name)} HAS HELD.`);
}

/** 'taken' | 'held' | null (fought out by elimination, the field's own verdict decides). */
export function result(bf) {
  const siege = bf && bf.siege;
  if (!siege) return null;
  if (siege.result) return siege.result;
  if (!bf.resolved) return null;
  const leftWon = bf.resolved === 'victory';
  return (siege.attacker === 'left') === leftWon ? 'taken' : 'held';
}

/** One line for the bar over the field. */
export function status(bf) {
  const siege = bf && bf.siege;
  if (!siege) return '';
  const pct = (a, b) => `${Math.max(0, Math.round((a / b) * 100))}%`;
  const ways = siege.segs.filter((g) => g.breached).length;
  const docked = siege.segs.filter((g) => g.docked).length;
  const laddered = siege.segs.filter((g) => g.laddered).length;
  const tw = siege.towers.length ? ` · towers ${siege.towers.filter((t) => !t.down).length}/${siege.towers.length}` : '';
  return `SIEGE${siege.kind ? ` (${siege.kind.name.replace(/^(an?|the) /, '')})` : ''} · gate ${siege.gate.broken ? 'DOWN' : pct(siege.gate.hp, siege.gate.hp0)} · breaches ${ways}`
    + `${docked ? ` · towers docked ${docked}` : ''}${laddered ? ` · ladders up ${laddered}` : ''}${tw}`
    + ` · plaza ${Math.floor(siege.plaza.hold)}/${PLAZA_HOLD}s · ${Math.max(0, Math.ceil(siege.limit - siege.time))}s left`;
}

// ---------------------------------------------------------------------------
// THE PICTURE — CP437 marks for the field's own renderer to plot
// ---------------------------------------------------------------------------

/** The marks to plot: walls, gate, towers, engines, stones in the air, the plaza's standard. */
export function overlay(bf, cam, W, H) {
  const siege = bf && bf.siege;
  if (!siege) return [];
  const out = [];
  const g = bf.g || {};
  const relief = g.relief || 1;
  const ground = bf.ground;
  const gh = (x, z) => (ground && ground.at ? ground.at(x, z).h * relief : 0);
  const put = (x, y, z, ch, ink, lift = 0) => {
    const p = project(x, y, z, cam, W, H);
    if (p) out.push({ sx: p.sx, sy: p.sy, depth: Math.max(0.05, p.depth - 2.6 - lift), ch, ink });
  };
  // V1194_CURTAIN_GRANDEUR — multi-tier ashlar courses, machicolations, solid breastwork embrasures, corner bartizans
  const stuff = (siege.walls && siege.walls.stuff) || 'stone';
  const timber = /timber|earth|wood|boma|thorn/.test(stuff);
  const brick = /brick/.test(stuff);
  const rock = /rock/.test(stuff);
  const isTownWall = (siege.kind && ((siege.kind.shelf === 'historic' && siege.kind.stages && siege.kind.stages.includes(3)) || /cite|castrum|kremlin|theodosian|wengcheng|hwaseong|doublewall|ordensburg|mughalfort|barbican|concentric/.test(siege.kind.id || ''))) ||
    (siege.walls && (siege.walls.id === 'fortress' || (siege.walls.height || 0) >= 2.5));
  const H0 = isTownWall ? Math.max(siege.walls.height || 2.2, 3.0) : (siege.walls.height || 2.0);
  const z = siege.z;
  const zAt = (x) => siege.s * wallAt(siege, x);

  const pal = timber ? { face: '#a0703a', hurt: '#7a5428', top: '#c08a50', plinth: '#5a3a1c', shading: '#8a5c28' }
    : brick ? { face: '#c47a5a', hurt: '#7c4028', top: '#d8c8b0', plinth: '#6e3420', shading: '#964e32' }
    : rock ? { face: '#aaa8a0', hurt: '#6a6862', top: '#d0cec8', plinth: '#56544e', shading: '#84827c' }
    : { face: '#b8b0a0', hurt: '#8a8478', top: '#d8d0c0', plinth: '#6e685c', shading: '#9c9486' };

  const putWallCol = (x, base, zz, hurt, isGate, broken, docked, laddered, isCorner, faceSide, alongCoord) => {
    if (isGate) {
      if (broken) { put(x, base + 0.2, zz, '░', '#7a6a58'); return; }
      for (let y = 0; y <= H0; y += 0.5) {
        const top = y >= H0, arch = y >= H0 - 0.5 && !top;
        const ch = top ? '▀' : (arch ? '╤' : '╬');
        const ink = timber ? pal.face : (top ? pal.top : (arch ? pal.top : '#7a8088'));
        put(x, base + y, zz, ch, ink);
      }
      return;
    }
    if (hurt === 'breached') { put(x, base + 0.2, zz, '░', '#7a6a58'); return; }
    const isHurt = !!hurt;
    const bodyInk = isHurt ? pal.hurt : (faceSide === 'side' ? pal.shading : pal.face);
    if (timber) {
      for (let y = 0; y <= H0; y += 0.5) {
        const top = y >= H0;
        put(x, base + y, zz, top ? '^' : '║', isHurt ? pal.hurt : (top ? pal.top : pal.face));
      }
    } else {
      const crenel = Math.round(alongCoord * 2) % 2 !== 0;
      const arrowLoop = isTownWall && (Math.round(alongCoord * 2) % 6 === 0);
      for (let y = 0; y <= H0; y += 0.5) {
        const atFoot = y === 0;
        const atMachicolation = isTownWall && y >= H0 - 0.5 && y < H0;
        const atTop = y >= H0;
        let ch = isHurt ? '▓' : '█', ink = bodyInk;
        if (atFoot) { ch = '█'; ink = pal.plinth; }
        else if (atMachicolation) { ch = '╤'; ink = pal.top; }
        else if (atTop) { ch = crenel ? '▀' : (isTownWall ? '▄' : ' '); ink = crenel ? pal.top : pal.face; }
        else if (arrowLoop && y >= 1.0 && y <= 1.5) { ch = '│'; ink = '#4a443c'; }
        if (ch !== ' ') put(x, base + y, zz, ch, ink);
      }
      if (isCorner && !isHurt) {
        put(x, base + H0, zz, '╩', pal.top, 0.2);
        put(x, base + H0 + 0.5, zz, '█', pal.face, 0.2);
        put(x, base + H0 + 1.0, zz, '▲', pal.top, 0.3);
      }
    }
    if (docked) put(x, base + H0 + 0.6, zz, '═', '#c9a86a', 0.3);
    if (laddered) put(x, base + H0 * 0.6, zz - siege.s * 0.4, '╫', '#c9a86a', 0.3);
  };

  for (let x = -siege.X; x <= siege.X && !bf.wallsPainted; x += 0.5) {
    const seg = segAt(siege, Math.min(siege.X - 0.01, x));
    if (!seg) continue;
    const z = zAt(x), base = gh(x, z);
    if (seg.gate) { putWallCol(x, base, z, false, true, siege.gate.broken, false, false, false, 'front', x); continue; }
    if (seg.breached) { putWallCol(x, base, z, 'breached', false, false, false, false, false, 'front', x); continue; }
    const hurt = seg.hp < seg.hp0 * 0.5;
    const isCorner = Math.abs(x) >= siege.X - 0.6;
    const laddered = seg.laddered && Math.abs(x - (seg.x0 + seg.x1) / 2) < 1;
    putWallCol(x, base, z, hurt, false, false, seg.docked, laddered, isCorner, 'front', x);
  }

  const returnList = (siege.returns || []).concat(siege.innerReturns || []);
  if (!bf.returnsPainted && (!bf.wallsPainted || returnList.length > 0)) {
    for (const r of returnList) {
      const len = r.len || Math.hypot(r.x1 - r.x0, r.z1 - r.z0) || 1;
      const steps = Math.max(1, Math.round(len / 0.5));
      const horiz = r.side === 'back' || r.side === 'iback' || r.side === 'ifront';
      const faceSide = horiz ? (r.side === 'ifront' ? 'front' : 'back') : 'side';
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = r.x0 + (r.x1 - r.x0) * t;
        const zz = siege.s * (r.z0 + (r.z1 - r.z0) * t);
        const base = gh(x, zz);
        if (r.breached) { putWallCol(x, base, zz, 'breached', false, false, false, false, false, faceSide, horiz ? x : zz); continue; }
        const hurt = r.hp < r.hp0 * 0.5;
        const isCorner = (k === 0 || k === steps) && (r.side === 'back' || (r.side !== 'ifront' && k === steps));
        const docked = !!r.docked;
        const laddered = !!r.laddered && k === (steps >> 1);
        putWallCol(x, base, zz, hurt, false, false, docked, laddered, isCorner, faceSide, horiz ? x : zz);
      }
    }
  }
  for (const u of bf.units || []) { if (u && u._onWall && u.men > 0 && !u.broken) { const base = gh(u.ax, u.az); put(u.ax, base + H0 + 0.7, u.az, '♠', u.side === siege.defender ? '#8fd6c8' : '#ff9a7a', 0.4); put(u.ax, base + H0 + 0.2, u.az, '║', u.side === siege.defender ? '#8fd6c8' : '#ff9a7a', 0.4); } }
  // V1187_FIELD_DETAIL — the plan's own furniture: ditch, inner bank, keep, back corners
  const PD = siege.kind && siege.kind.detail;
  if (PD) {
    const wetD = !!PD.water && !(siege.moat && siege.moat.wet === false);   // V1221_WATER - a moat with no water near it is drawn dry
    if (PD.ditch) for (let x = -siege.X; x <= siege.X; x += 0.5) {
      if (Math.abs(x - siege.gate.x) < 1.5) continue;   // the gate's causeway
      const zd = zAt(x) - siege.s * 2.6;
      put(x, gh(x, zd) + 0.12, zd, wetD ? '≈' : '░', wetD ? '#3a6a8a' : '#5a4a38');
      put(x, gh(x, zd - siege.s * 0.5) + 0.12, zd - siege.s * 0.5, wetD ? '≈' : '░', wetD ? '#3a6a8a' : '#5a4a38');
    }
    if (PD.bank2 && siege.enclosure) {
      const gap = 2.4, bH = H0 * 0.55;
      for (let x = -siege.X + gap; x <= siege.X - gap; x += 0.5) { if (Math.abs(x - siege.gate.x) < 1.5) continue; const zz = zAt(x) + siege.s * gap, base = gh(x, zz); for (let y = 0; y <= bH; y += 0.5) put(x, base + y, zz, y >= bH ? '▀' : '▒', '#8a7a5a'); }
      for (const sd of [-1, 1]) for (let zz = WALL_Z + gap; zz <= siege.enclosure.backZ - gap; zz += 0.5) { const x = sd * (siege.X - gap), base = gh(x, siege.s * zz); for (let y = 0; y <= bH; y += 0.5) put(x, base + y, siege.s * zz, y >= bH ? '▀' : '▒', '#8a7a5a'); }
      for (let x = -siege.X + gap; x <= siege.X - gap; x += 0.5) { const zz = siege.s * (siege.enclosure.backZ - gap), base = gh(x, zz); for (let y = 0; y <= bH; y += 0.5) put(x, base + y, zz, y >= bH ? '▀' : '▒', '#8a7a5a'); }
    }
    if (PD.keep) {
      const kw = Math.max(2, Math.min(7, PD.keep.w * 0.3)), kd = Math.max(1.5, Math.min(5, PD.keep.d * 0.22));
      const kz = siege.enclosure ? siege.s * (siege.enclosure.backZ - kd - 1.6) : siege.s * (WALL_Z + PLAZA_DEPTH + 5);
      for (let x = -kw; x <= kw; x += 0.5) for (const zz of [kz - siege.s * kd, kz + siege.s * kd]) { const base = gh(x, zz); for (let y = 0; y <= H0 + 1.4; y += 0.5) put(x, base + y, zz, y >= H0 + 1.4 ? '▄' : '█', '#c8c0b0', 0.1); }
      for (let dz = -kd; dz <= kd; dz += 0.5) for (const xx of [-kw, kw]) { const zz = kz + siege.s * dz, base = gh(xx, zz); for (let y = 0; y <= H0 + 1.4; y += 0.5) put(xx, base + y, zz, y >= H0 + 1.4 ? '▄' : '█', '#c8c0b0', 0.1); }
    }
    if (PD.towers && siege.enclosure) for (const cx of [-siege.X, siege.X]) {
      const zz = siege.s * siege.enclosure.backZ, base = gh(cx, zz);
      for (let dx = -1; dx <= 1; dx += 0.5) for (let y = 0; y <= H0 + 1.4; y += 0.5) put(cx + dx, base + y, zz, y >= H0 + 1.4 ? '▄' : '█', '#c8c0b0', 0.2);
    }
  }
  // the wall towers
  for (const tw of (bf.wallsPainted ? [] : siege.towers)) {   // V1157_WALLPAINT
    const z = zAt(tw.x);   // V1156_DXF_WALLS
    const base = gh(tw.x, z);
    if (tw.down) { put(tw.x, base + 0.3, z, '░', '#7a6a58'); continue; }
    for (let dx = -1; dx <= 1; dx += 0.5) for (let y = 0; y <= H0 + 1.4; y += 0.5) put(tw.x + dx, base + y, z, y >= H0 + 1.4 ? '▄' : '█', '#c8c0b0', 0.2);
  }
  // the engines — V1162_FIELD_PICTURE: left out once the painter has drawn them
  if (!bf.enginesPainted) for (const e of siege.engines) {
    if (e.dead && e.id !== 'tower') continue;
    const base = gh(e.x, e.z);
    if (e.id === 'ram' && !e.done) put(e.x, base + 0.5, e.z + siege.s * 0.8, siege.s > 0 ? '►' : '◄', '#8b5a2b', 0.5);
    else if (e.id === 'tower') {
      const ink = e.dead ? '#ff7a2a' : '#8b5a2b';
      const tz = e.done ? zAt(e.x) - siege.s * 1.2 : e.z + siege.s * 0.8;   // V1156_DXF_WALLS
      for (let y = 0; y <= H0 + 1.2; y += 0.5) put(e.x, gh(e.x, tz) + y, tz, e.dead ? (y > H0 ? '*' : '▒') : (y >= H0 + 1.2 ? '▲' : '█'), ink, 0.5);
    } else if (e.id === 'ladders' && !e.done) put(e.x, base + 0.6, e.z + siege.s * 0.8, '╫', '#c9a86a', 0.5);
    else if ((e.id === 'onager' || e.id === 'ballista' || (ENGINES[e.id] && ENGINES[e.id].glyph)) && !(e.cover && e.done)) put(e.x, base + 0.5, e.z, ENGINES[e.id].glyph, '#c9a86a', 0.5);   // V1222_ENGINES - every engine's glyph
  }
  for (const p of siege.saps || []) for (let uu = Math.min(p.u0, p.u1); uu <= Math.max(p.u0, p.u1); uu += 0.5) put(p.x, gh(p.x, siege.s * uu) + 0.05, siege.s * uu, '=', '#7a5a38', 0.3);   // V1222_ENGINES - the sappers' trench
  {
  }
  // the stones in the air
  for (const f of siege.flights) {
    const t = Math.max(0, Math.min(1, (siege.time - f.born) / f.life));
    const trail = f.kind === 'onager' ? 3 : 1;
    if (f.kind === 'beast') { const tb = Math.max(0, Math.min(1, (siege.time - f.born) / f.life)); const bx = f.x0 + (f.x1 - f.x0) * tb, bz = f.z0 + (f.z1 - f.z0) * tb; put(bx, gh(bx, bz) + 0.9 + 3 * f.peak * tb * (1 - tb), bz, f.style === 'breath' ? '≈' : f.style === 'arc' ? '·' : '✶', f.style === 'breath' ? '#ff8a3c' : '#e8d9ff', 0.5); continue; }   // V1210_BEAST_SIEGE
    for (let k = 0; k <= trail; k++) {
      const tt = Math.max(0, t - k * 0.05);
      let x = f.x0 + (f.x1 - f.x0) * tt, zz = f.z0 + (f.z1 - f.z0) * tt;
      let y = gh(x, zz) + 0.8 + 4 * f.peak * tt * (1 - tt);
      if (f.fate === 'up') y = gh(x, zz) + 0.8 + f.peak * 3 * tt;                  // and up, and up
      if (f.fate === 'faithless' && tt > 0.4) y = gh(x, zz) + 0.8 + f.peak * (0.96 - (tt - 0.4) * 0.4);   // it drifts
      const head = k === 0;
      const ch = f.kind === 'ballista' ? (head ? '-' : '·') : f.fate === 'up' ? (head ? '↑' : '·')
        : f.fate === 'changed' && tt > 0.5 ? (head ? '?' : '·') : head ? 'O' : '·';
      put(x, y, zz, ch, f.loft ? '#ff8a3c' : f.fate === 'faithless' ? '#b39ddb' : '#d8c9a8', 1);
    }
  }
  // oil over the gate while the ram works
  if (siege.walls.oil && !siege.gate.broken && siege.engines.some((e) => e.id === 'ram' && !e.dead && !e.done && Math.abs(e.x - siege.gate.x) < 2.2 && Math.abs(e.z - zAt(siege.gate.x)) < FACE + 0.6)) {
    const gz = zAt(siege.gate.x);   // V1156_DXF_WALLS
    for (let k = 0; k < 3; k++) put(siege.gate.x + (k - 1) * 0.6, gh(siege.gate.x, gz) + H0 - k * 0.6, gz - siege.s * 0.6, '≈', '#ffaa33', 0.6);
  }
  // the plaza's standard
  const P = siege.plaza;
  put(P.x, gh(P.x, P.z) + 1.6, P.z, '♦', P.hold > 0 ? '#ff5566' : '#e8c268', 0.4);
  put(P.x, gh(P.x, P.z) + 0.8, P.z, '│', '#c9a86a', 0.4);
  return out;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  // the laws read the planes as the lore has them
  const heavy = planeLaws('frost'), light = planeLaws('nodes'), subj = planeLaws('shadow'), bur = planeLaws('bureau'), ember = planeLaws('fire'), mat = planeLaws('material');
  if (!(heavy.range < 1 && heavy.dmg > 1)) problems.push('heavy gravity does not shorten and harden the stones');
  if (!(light.range > 1 && light.lost > 0 && light.transmute > 0)) problems.push('the Aetheric Nodes do not carry, lose or transmute a stone');
  if (!subj.conviction) problems.push('subjective gravity does not ask for conviction');
  if (!(bur.permit > 0)) problems.push('the Bureau does not stamp its engines');
  if (!(ember.loft && ember.range > 1)) problems.push('the Ember ash does not loft the fire pots');
  if (mat.range !== 1 || mat.dmg !== 1 || mat.permit || mat.conviction || mat.lines.length) problems.push('the Material Steppe is not the plain case');
  if (!(planeLaws('frost').wallTake < 1) || !(planeLaws('verdant').regrow > 0)) problems.push('the morphic laws do not reach the walls');
  // a stand-alone field: walls, a ram that breaks the gate, a breach, the plaza
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {} });
  const left = [mk('left', 0, 0, -15, 400), mk('left', 1, 6, -15, 300)];
  const right = [mk('right', 0, 0, 15, 200)];
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0 };
  const S = makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', engines: { ram: 1, ladders: 1, onager: 1 } });
  if (S.segs.length !== SEGMENTS || S.towers.length !== 4 || !S.walls.oil) problems.push('a fortress is not laid with its stretches, towers and oil');
  if (!right.every((u) => u.az > WALL_Z)) problems.push('the defenders do not stand inside the wall');
  // nobody walks through stone
  left[1].az = WALL_Z + 1; left[1].ax = 9;
  tick(bf, 0.05);
  if (left[1].az > WALL_Z - FACE + 0.01) problems.push('a company walked through an unbroken wall');
  // the ram at the gate breaks it
  const ram = S.engines.find((e) => e.id === 'ram');
  ram.unit.ax = S.gate.x; ram.unit.az = WALL_Z - FACE;
  for (let k = 0; k < 2000 && !S.gate.broken; k++) { ram.unit.ax = S.gate.x; ram.unit.az = WALL_Z - FACE; tick(bf, 0.05); if (S.result) break; }
  if (!S.gate.broken) problems.push('a ram at the gate never broke it');
  if (!passage(S, S.gate.x) || passage(S, 9)) problems.push('the broken gate is not a way in, or an unbroken stretch is');
  // through the gate and into the plaza: the place is taken
  const bf2 = { seed: 9, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400)], right: [mk('right', 0, 0, 15, 50)], corpses: [], tacticalTime: 0 };
  bf2.units = bf2.left.concat(bf2.right);
  const S2 = makeSiege(bf2, { level: 1, defender: 'right', planeId: 'material', engines: { ram: 0, ladders: 0 } });
  S2.gate.broken = true;
  bf2.right[0].broken = true;
  bf2.left[0].ax = 0; bf2.left[0].az = S2.plaza.z;
  bf2.left[0]._sideIn = true;
  for (let k = 0; k < 400 && !S2.result; k++) { bf2.left[0].az = S2.plaza.z; tick(bf2, 0.05); }
  if (S2.result !== 'taken' || bf2.resolved !== 'victory') problems.push(`the plaza was not taken (${S2.result}, ${bf2.resolved})`);
  // the clock: an attacker who never gets in has failed
  const bf3 = { seed: 11, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400)], right: [mk('right', 0, 0, 15, 50)], corpses: [], tacticalTime: 0 };
  bf3.units = bf3.left.concat(bf3.right);
  const S3 = makeSiege(bf3, { level: 2, defender: 'right', planeId: 'material', engines: { ram: 0, ladders: 0 }, limit: 3 });
  for (let k = 0; k < 200 && !S3.result; k++) tick(bf3, 0.05);
  if (S3.result !== 'held' || bf3.resolved !== 'defeat') problems.push(`the clock did not hold the walls (${S3.result}, ${bf3.resolved})`);
  // a static plane's wall takes less than a highly morphic one's
  if (!(planeLaws('bureau').wallTake < planeLaws('verdant').wallTake)) problems.push('static and morphic walls take alike');
  // the kind's traits: no ladders against a cliff-hold, an unbreachable wall, a gate that moves, a false wall
  {
    const bf4 = { seed: 5, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400), mk('left', 1, 8, -15, 300)], right: [mk('right', 0, 0, 15, 100)], corpses: [], tacticalTime: 0 };
    bf4.units = bf4.left.concat(bf4.right);
    const S4 = makeSiege(bf4, { level: 2, defender: 'right', planeId: 'material', engines: { ram: 1, ladders: 2, tower: 1, onager: 1 },
      kind: { id: 'mountainhold', name: 'a hold carved into a mountain', stuff: 'rock', noLadders: true, unbreachable: true, gateMul: 1.8, towers: 0, shifting: true, falseWalls: true, from: 'fantasy' } });
    if (S4.engines.some((e) => e.id === 'ladders' || e.id === 'tower')) problems.push('ladders were issued against a cliff-hold');
    if (S4.gate.hp0 !== Math.round(WALLS.fort.gateHp * 1.8) || S4.walls.stuff !== 'rock' || S4.towers.length) problems.push('the kind did not bend the walls');
    if (!S4.segs.some((g) => g.false)) problems.push('no false wall was laid');
    const on = S4.engines.find((e) => e.id === 'onager'); on.z = WALL_Z - 12; on.permit = 0;
    const gx0 = S4.gate.x;
    for (let k = 0; k < 1700; k++) { for (const u of bf4.units) { u.men = u.men0; u.broken = false; } S4.engines.forEach((e) => { e.dead = false; }); tick(bf4, 0.05); }
    if (S4.segs.some((g) => g.hp < g.hp0)) problems.push('an onager breached the unbreachable');
    if (S4.gate.x === gx0) problems.push('a shifting gate never moved in 85 seconds');
    if (!/hold carved/.test(status(bf4))) problems.push('the bar does not name the kind');
  }
  // the overlay speaks only CP437 (the field's own self-check keeps that law)
  const ok = new Set((' ☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼!"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~⌂'
    + 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■').split(''));
  const glyphs = ['░', '▀', '╬', '^', '║', '▓', '█', '═', '╫', '▄', '►', '◄', '▒', '*', '▲', '¥', '┬', '-', '·', '↑', '?', 'O', '≈', '♦', '│'];
  for (const ch of glyphs) if (!ok.has(ch)) problems.push(`the overlay draws ${ch}, which no IBM PC could`);
  // V1161_ENGINE_ORDERS — a pointed move is kept, and a ram off the gate does not bite it
  {
    const bfo = { seed: 13, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 500), mk('left', 1, 8, -15, 400)], right: [mk('right', 0, 0, 15, 80)], corpses: [], tacticalTime: 0 };
    bfo.units = bfo.left.concat(bfo.right);
    const So = makeSiege(bfo, { level: 2, defender: 'right', planeId: 'material', engines: { ram: 1, ladders: 1, tower: 0 } });
    const ramU = So.engines.find((e) => e.id === 'ram').unit;
    const ladE = So.engines.find((e) => e.id === 'ladders');
    ramU._playerOrder = true; ramU.order = 'move'; ramU.targetX = 11; ramU.targetZ = -3; ramU._siegeSteer = true;
    tick(bfo, 0.05);
    if (ramU.targetX !== 11 || ramU.targetZ !== -3 || ramU._siegeSteer) problems.push('a pointed ram was steered back to the gate');
    const hp0 = So.gate.hp;
    ramU.ax = 11; ramU.az = wallAt(So, 11) - FACE;
    for (let k = 0; k < 40; k++) { ramU.ax = 11; ramU.az = wallAt(So, 11) - FACE; tick(bfo, 0.05); }
    if (So.gate.hp < hp0) problems.push('a ram off the gate bit the gate');
    const other = So.segs.find((sg) => !sg.gate && sg.i !== ladE.seg);
    ladE.unit._playerOrder = true; ladE.unit.order = 'move';
    ladE.unit.targetX = (other.x0 + other.x1) / 2; ladE.unit.targetZ = -2;
    tick(bfo, 0.05);
    if (ladE.seg !== other.i) problems.push('ladders did not take the stretch that was pointed at');
    if (ladE.unit.targetX !== (other.x0 + other.x1) / 2) problems.push('a pointed ladder company was steered off its order');
    const cam = { x: 0, z: -28, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
    const full = overlay(bfo, cam, 80, 40);
    bfo.enginesPainted = true;
    const lean = overlay(bfo, cam, 80, 40);
    bfo.enginesPainted = false;
    if (full.length && !(lean.length < full.length)) problems.push('painted engines were drawn again as marks');
    if (full.some((p) => p.ch === '♦') && !lean.some((p) => p.ch === '♦')) problems.push('the plaza standard left with the engines');
  }
  // V1163_OUTSIDE — outside the gate, and the dark resolving a fresh field as held
  {
    const bfl = { seed: 17, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400), mk('left', 1, 4, -15, 300)], right: [mk('right', 0, 0, 15, 200)], corpses: [], tacticalTime: 0 };
    bfl.units = bfl.left.concat(bfl.right);
    const Sl = makeSiege(bfl, { level: 2, defender: 'left', planeId: 'material', engines: { ram: 0, ladders: 0, onager: 0, ballista: 0 } });
    arrayOutside(bfl);
    const wz = wallAt(Sl, Sl.gate.x);
    const outZ = Sl.s * (wz - FACE - 3);
    if (bfl.left[0].az !== outZ || Math.abs(bfl.left[0].ax - Sl.gate.x) > 4) problems.push('the field army is not a little outside its own gate');
    const gar = bfl.left.find((u) => u._garrison);
    if (!gar || Sl.s * gar.az < wz) problems.push('the town does not keep a company inside');
    const fr = Sl.engines.filter((e) => e.friendly);
    if (fr.length !== 2 || !fr.every((e) => e.high)) problems.push('the town engines are not on the wall');
    const u0 = bfl.left.find((u) => u._field);
    fr[0].x = u0.ax; fr[0].z = u0.az;
    tick(bfl, 0.05);
    if (fr[0].dead) problems.push('the town burned its own engine');
    const bfH = { seed: 19, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400)], right: [mk('right', 0, 2, 12, 200)], corpses: [], tacticalTime: 0 };
    bfH.units = bfH.left.concat(bfH.right);
    const Sh = makeSiege(bfH, { level: 1, defender: 'left', planeId: 'material', engines: {} });
    Sh.dark = { exit: true, grace: 0 };
    Sh.time = 12;   // V1163_DARK_TICK — a tick advances at most a twentieth of a second
    tick(bfH, 0.05);
    if (!Sh.riderOut || Sh.result !== 'held') problems.push('the dark did not take the rider off a fresh field as held');
  }
  // V1168_LIE_OF_THE_LAND — on a site the wall closes the front only, its ends meet rock, and round them is open, slow ground
  {
    const scarp = { id: 'scarp', name: 'under the scarp', half: 0.55, arc: 2.2, flank: 'rock', back: 'rock', front: null, hold: 3, why: 'test' };
    const mkf = () => { const f = { seed: 23, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 400), mk('left', 1, 20, -15, 300)], right: [mk('right', 0, 0, 15, 200)], corpses: [], tacticalTime: 0 }; f.units = f.left.concat(f.right); return f; };
    const bs = mkf();
    const Ss = makeSiege(bs, { level: 1, defender: 'right', planeId: 'material', engines: {}, site: scarp });
    if (!(Ss.X < 24) || !Ss.ends || Ss.site !== 'scarp') problems.push('a site did not narrow the wall to its open front');
    const g0 = bs.ground && bs.ground.at ? bs.ground.at(Ss.X + 5, WALL_Z) : null;
    if (!g0 || !g0.rock || !(g0.h > 0.85)) problems.push('the wall\'s end does not meet rock');
    if (!(wallAt(Ss, 0) < wallAt(Ss, Ss.X))) problems.push('the wall does not bow toward the attacker between the rocks');
    const round = bs.left[1], front = bs.left[0];
    round.ax = Ss.X + 4; round.az = WALL_Z - 0.5; front.ax = 0; front.az = wallAt(Ss, 0) - 0.5;
    tick(bs, 0.05);
    if (round.az !== WALL_Z - 0.5) problems.push('a company past the wall\'s end was held by a wall that is not there');
    if (!(front.az < wallAt(Ss, 0) - FACE + 0.01)) problems.push('a company at the wall walked through it on a site');
    round.az = WALL_Z + 6; tick(bs, 0.05);
    if (!round._sideIn) problems.push('a company round the end was not counted inside');
    const bl = mkf();
    const Sl = makeSiege(bl, { level: 1, defender: 'right', planeId: 'material', engines: {} });
    bl.left[1].ax = 20; bl.left[1].az = WALL_Z - 0.5;
    tick(bl, 0.05);
    if (Sl.ends || !(bl.left[1].az < WALL_Z - FACE + 0.01)) problems.push('on open ground the wall stopped running to the field\'s edge');
  }
  return problems;
}
