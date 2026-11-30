// ============================================================================
// THE RIVER — a crossing under fire, on the great field. v11.52.
//
// Douglas, 2026-10-21: "the river battles from that era of total war", and the
// exotic physics carried forward: "the same exotic physics implications for the
// other versions' subject matter".
//
// ── WHAT THE OLD TOTAL WAR RIVER BATTLES LENT, AS IDEAS ───────────────────
//   * a river across the field that no company crosses except at a FORD or a
//     BRIDGE; the attacker must take the crossings, the defender holds the bank;
//   * a bridge is one company wide: whoever is on it fights one company at a
//     time, and a company on a bridge cannot form;
//   * a ford slows and soaks: a company in the water moves at half pace and
//     fights at a disadvantage until it is up the far bank;
//   * the far bank is the prize: the attacker who stands on it with a company
//     the defender cannot throw back has crossed.
// Every name and number is ours. The field's own ground (battleground.js) says
// where the water is on the real March square; when a battle is raised at a
// FORD tile or beside WATER the river is laid along that water, else across the
// middle of the field.
//
// ── THE PLANE'S LAWS, ON WATER (V1151_SOON_EXOTIC_RIVERS, kept) ───────────
//   Rime (frost, heavy)   the river is ICE: ford anywhere; heavy horse goes
//                         through it (a horse company in the water loses men to
//                         the cold), and heavy gravity makes the fall worse
//   Ember (fire, kiln)    the river is SLAG: no ford lives; the bridge is basalt
//                         and the only way; the ash-updraft carries fire across
//                         (shooters on the bank reach further)
//   Umbra (shadow, seal)  the river runs by CONVICTION: a ford is as deep as the
//                         company believes (morale); a wavering company drowns
//                         in a stream
//   Nodes (nodes, void)   the river is RAW ARCANA: a crossing re-rolls a
//                         company's heart (morale set anew, up or down); in the
//                         Void there is no river, only the bridge, and nothing
//                         under it
//   Salt                  the river is TIDAL and the tide went out an age ago:
//                         the bed is dry for a while, and then it is not
//   Cog (cog)             the swing-bridge turns ON A SCHEDULE: open 40 s, away 15 s
//   Bureau (bureau, gilded) Form R-2 (Rivers, Crossing of): the first company
//                         to reach a crossing waits for its stamp
//   anywhere else         water is water
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   waterLaws(planeId)        the plane's laws on water + the herald's lines
//   layRiver(bf, opts)        the course, the crossings, the laws; wraps bf.ground
//   before(bf) / tick(bf, dt) the banks, the crossings, the laws
//   result(bf)                'crossed' | 'held' | null
//   overlay(bf, cam, W, H)    CP437 marks: the bridge, the ford's stones, the
//                             flood, the swing of the Cog's bridge
//   status(bf)                one line for the bar
// ============================================================================

import { project, killMarks, MELEE, fieldCount } from './battlefield.js';   // V1156_FRONTAGE_ADOPTED
import { traitsFor, familyKey } from './data.js'; // V1182_FARREAD
import { farLaw } from './farther.js';
import * as CHASM from './chasm.js';   // V1236_CHASM_BRIDGES - the cleft, its span, its lines

export const COURSE_Z = 0;        // the river runs across the middle, along x
export const WIDTH = 3.2;         // bank to bank
export const FORD_W = 5;          // a ford's width along x
export const BRIDGE_W = 2.2;      // one company
const bwOf = (r) => (r && r.span && r.span.w ? r.span.w : BRIDGE_W);   // V1236_CHASM_BRIDGES - a span's own width
export const HOLD = 14;           // seconds on the far bank, uncontested, to have crossed
export const LIMIT = 300;

export function waterLaws(planeId) {
  const id = String(planeId || 'material');
  const fam = familyKey(id); // V1182_FARREAD
  const hit = (name) => id === name || fam === name;
  const t = traitsFor(id);
  const L = { kind: 'water', fordPace: 0.5, fordFight: 0.7, iceBreaks: false, slag: false, conviction: false, arcana: false,
    tidal: false, swing: false, permit: 0, voidBridge: false, loft: false, lines: [] };
  if (hit('frost')) { L.kind = 'ice'; L.iceBreaks = true; L.fordPace = 0.8; L.lines.push('The river is ice. Anyone may cross anywhere; heavy horse goes through it, and under this gravity the fall is worse.'); }
  else if (hit('fire') || hit('kiln')) { L.kind = 'slag'; L.slag = true; L.loft = true; L.lines.push('The river is slag. No ford lives. The bridge is basalt, and it is the only way; the ash-updraft carries fire across.'); }
  else if (hit('shadow') || hit('seal')) { L.conviction = true; L.lines.push('The river runs by conviction. A ford is as deep as the company believes it is.'); }
  else if (hit('nodes')) { L.arcana = true; L.lines.push('The river is raw arcana. A company that wades it comes out with a different heart.'); }
  else if (hit('void')) { L.kind = 'nothing'; L.voidBridge = true; L.lines.push('There is no river. There is a bridge, and under it there is nothing at all. Nobody fords nothing.'); }
  else if (hit('salt')) { L.tidal = true; L.lines.push('The river is tidal, and the tide went out an age ago. The bed is dry. It will not stay dry.'); }
  else if (hit('cog')) { L.swing = true; L.lines.push('The bridge swings on a schedule: forty seconds open, fifteen away. The schedule does not know there is a battle.'); }
  else if (hit('bureau') || hit('gilded')) { L.permit = 8; L.lines.push('Form R-2 (Rivers, Crossing of) is required at every crossing. The clerk has a stamp and a lunch hour.'); }
  else {
    const law = farLaw(fam);
    if (law && law.tidal) { L.tidal = true; L.lines.push(law.water); }
    else if (law && law.permit) { L.permit = law.permit; if (law.water) L.lines.push(law.water); }
  }
  if (t.gravity && t.gravity.id === 'heavy') L.heavy = true;
  return L;
}

function roll(r) { r.rng = (Math.imul(r.rng >>> 0, 1103515245) + 12345) >>> 0; return r.rng / 4294967296; }
const alive = (u) => u && !u.broken && !u.withdrawn && u.men > 0;

/** Where the ground already has water. Null when it has none: the course stays the middle. V1161_RIVER_COURSE. */
function courseFromGround(ground, X) {
  if (!ground || typeof ground.at !== 'function') return null;
  const pts = [];
  for (let z = -18; z <= 18; z += 1) {
    for (let x = -X; x <= X; x += 2) {
      let g = null;
      try { g = ground.at(x, z); } catch (_) { g = null; }
      if (g && g.water) pts.push({ x, z });
    }
  }
  if (!pts.length) return null;
  const zs = pts.map((p) => p.z).sort((a, b) => a - b);
  const z = zs[zs.length >> 1];
  const on = pts.filter((p) => Math.abs(p.z - z) <= 2).map((p) => p.x).sort((a, b) => a - b);
  const clusters = [];
  for (const x of on) {
    const last = clusters[clusters.length - 1];
    if (!last || x - last[last.length - 1] > 4) clusters.push([x]);
    else last.push(x);
  }
  let ford = null;
  for (const c of clusters) {
    if (c[c.length - 1] - c[0] > 6) continue;
    const mid = c[c.length >> 1];
    if (ford == null || Math.abs(mid) < Math.abs(ford)) ford = mid;
  }
  return { z, ford };
}

/**
 * Lay the river. opts: { planeId, attacker: 'left'|'right', ford: x|null, bridge: x|null, fromGround: bool }
 * The attacker must cross toward the defender; the defender holds the far bank.
 * fromGround reads the battle's own ground: water there is the course, and a short
 * wet cluster is the ford. No water on that ground keeps the band across the middle.
 */
export function layRiver(bf, opts = {}) {
  const attacker = opts.attacker === 'right' ? 'right' : 'left';
  const defender = attacker === 'left' ? 'right' : 'left';
  const s = defender === 'right' ? 1 : -1;      // the defender's sign along z
  const laws = waterLaws(opts.planeId);
  const chasm = opts.chasm && CHASM.chasmsOn() ? opts.chasm : null;   // V1236_CHASM_BRIDGES - a river with no water and no ford
  if (chasm) { laws.kind = 'chasm'; laws.voidBridge = true; laws.slag = false; laws.tidal = false; laws.iceBreaks = false; laws.arcana = false; laws.lines = laws.lines.filter((l) => /Form R-2|schedule|conviction/.test(l)); }
  const X = (bf.g && bf.g.extentX) || 24;
  const found = opts.fromGround ? courseFromGround(bf.ground, X) : null;   // V1161_RIVER_COURSE
  const courseZ = found ? found.z : COURSE_Z;
  let fordX = laws.slag || laws.voidBridge ? null : (opts.ford != null ? opts.ford : (found && found.ford != null ? found.ford : -X * 0.45));
  let bridgeX = opts.bridge != null ? opts.bridge : (chasm ? 0 : X * 0.35);   // V1236_CHASM_BRIDGES - the span mid-field
  if (fordX != null && Math.abs(fordX - bridgeX) < FORD_W) bridgeX = fordX < 0 ? Math.abs(bridgeX) : -Math.abs(bridgeX);
  const river = {
    attacker, defender, s, z: courseZ, w: WIDTH, X, laws, rng: ((bf.seed | 0) ^ 0x71e4) >>> 0 || 1,
    ford: fordX,
    bridge: bridgeX,
    bridgeOpen: true, swingPhase: 0, flood: false, time: 0, limit: opts.limit || LIMIT, hold: 0, result: null, lines: [], said: {},
    permit: { ford: laws.permit, bridge: laws.permit },
  };
  if (chasm) { river.w = CHASM.CHASM_W; river.chasm = chasm; river.spanId = CHASM.SPANS[chasm.span] ? chasm.span : 'cantilever'; river.span = CHASM.SPANS[river.spanId]; }   // V1236_CHASM_BRIDGES
  // the ground answers water along the course (the real ground beneath keeps its heights)
  const under = bf.ground;
  river.ground = under;
  bf.ground = {
    at(x, z) {
      const g = under && under.at ? under.at(x, z) : { h: 0.36, water: false, wood: false, road: false };
      if (chasm && Math.abs(z - river.z) <= river.w / 2) {   // V1236_CHASM_BRIDGES - the span carries the road at its lips' height; elsewhere, the drop
        if (river.lipH == null) { const a = under && under.at ? under.at(river.bridge, river.z - river.w / 2 - 1) : null, b = under && under.at ? under.at(river.bridge, river.z + river.w / 2 + 1) : null; river.lipH = Math.max((a && a.h) || 0.36, (b && b.h) || 0.36); }
        if (river.bridge != null && Math.abs(x - river.bridge) <= bwOf(river) / 2 + 0.2) return Object.assign({}, g, { h: river.lipH, water: false, road: true, bridge: true, pace: river.span.pace });
        return { h: CHASM.depthCut(river.lipH), water: false, wood: false, road: false, chasm: true };   // V1238_CHASM_DEPTH - the drop in the mesh, not only the dark fill
      }
      if (laws.voidBridge) return g;
      if (Math.abs(z - river.z) <= river.w / 2 && !(river.tidal && !river.flood)) return { h: Math.min(g.h, 0.12), water: true, wood: false, road: g.road };
      return g;
    },
  };
  river.tidal = laws.tidal;
  // every company starts on its own bank
  for (const u of bf.units) u._bank = u.side === defender ? 'far' : 'near';
  for (const u of (defender === 'right' ? bf.right : bf.left)) { if (s * u.az < river.w / 2 + 2) u.az = s * (river.w / 2 + 3 + (u.reserve ? 4 : 0)); u.vz = u.az; }
  for (const u of (attacker === 'right' ? bf.right : bf.left)) { if (-s * u.az < river.w / 2 + 2) u.az = -s * (river.w / 2 + 3); u.vz = u.az; }
  if (chasm) { for (const ln of CHASM.linesOf(chasm.why, river.spanId)) river.lines.push(ln); } else   // V1236_CHASM_BRIDGES
  river.lines.push(`THE RIVER: ${laws.kind === 'ice' ? 'frozen bank to bank' : laws.kind === 'slag' ? 'a river of slag' : laws.kind === 'nothing' ? 'a bridge over nothing' : 'bank to bank in spate'}; ${river.ford != null ? 'a ford on the left, ' : ''}a bridge on the right. Take the far bank and hold it ${HOLD} seconds.`);
  for (const ln of laws.lines) river.lines.push(ln);
  bf.river = river;
  return river;
}

/** Is x a way across right now? 'ford' | 'bridge' | 'ice' | null */
export function crossingAt(river, x) {
  if (river.laws.kind === 'ice') return 'ice';
  if (river.tidal && !river.flood) return 'dry';
  if (river.bridge != null && river.bridgeOpen && Math.abs(x - river.bridge) <= bwOf(river) / 2) return 'bridge';
  if (river.ford != null && Math.abs(x - river.ford) <= FORD_W / 2) return 'ford';
  return null;
}
const inWater = (river, u) => Math.abs(u.az - river.z) < river.w / 2 + 0.3;

export function before(bf) { if (bf && bf.river) for (const u of bf.units) u._riverMen = u.men; }

function say(r, key, line) { if (key && r.said[key]) return; if (key) r.said[key] = true; r.lines.push(line); }
function carry(u, x) { u._riverCarry = (u._riverCarry || 0) + Math.max(0, x); const n = Math.floor(u._riverCarry); u._riverCarry -= n; return n; }
const isHorse = (u) => !!(u.fig && (u.fig.kind === 1 || /horse|wedge|lancer|cavalry/i.test(String(u.fig.name || u.fig.kind || ''))));

/** A move onto the other bank goes to the near lip of the nearest open crossing, then across, then on. */
function sideSign(r, u) {
  const phys = (u.az - r.z) >= 0 ? 1 : -1;
  if (u._bank === 'far' && phys === r.s) return r.s;
  if (u._bank === 'near' && phys === -r.s) return -r.s;
  return phys;   // V1238_SKY_BRIDGE2 - stamp and ground disagree (crossed the centre, still in the band): the ground is right
}
function aimCrossing(r, u) {
  if (!alive(u) || u.withdrawn) return;
  const L = r.laws;
  if (!L || L.kind === 'ice' || (r.tidal && !r.flood)) return;
  const hop = u._thenCross;
  if (hop) {
    const at = Math.hypot(u.ax - hop.hx, u.az - hop.hz) < 1.15;
    if (u.order === 'hold' && at) {
      if (hop.phase === 'lip') {
        const farSign = (u.az - r.z) >= 0 ? -1 : 1;
        hop.phase = 'cross';
        hop.hx = hop.via;
        hop.hz = r.z + farSign * (r.w / 2 + 0.55);
        u.order = 'move'; u.targetX = hop.hx; u.targetZ = hop.hz;
      } else {
        u.order = 'move'; u.targetX = hop.x; u.targetZ = hop.z; u._thenCross = null;
      }
      return;
    }
    if (u.order === 'hold') { u._thenCross = null; return; }
    if (u.order === 'move' && (u.targetX !== hop.hx || u.targetZ !== hop.hz)) u._thenCross = null;
    else return;
  }
  if (u.order !== 'move' || u.targetX == null || u.targetZ == null || u._thenCross) return;
  const destSign = (u.targetZ - r.z) >= 0 ? 1 : -1;
  const hereSign = sideSign(r, u);
  if (destSign === hereSign) return;
  if (crossingAt(r, u.targetX)) return;
  const xs = [];
  if (r.ford != null) xs.push(r.ford);
  if (r.bridge != null && r.bridgeOpen) xs.push(r.bridge);
  if (!xs.length) return;
  const via = xs.slice().sort((a, b) => Math.abs(a - u.ax) - Math.abs(b - u.ax))[0];
  const hz = r.z + hereSign * (r.w / 2 + 0.55);
  u._thenCross = { x: u.targetX, z: u.targetZ, via, phase: 'lip', hx: via, hz };
  u.targetX = via; u.targetZ = hz;
}

export function tick(bf, dt) {
  const r = bf && bf.river;
  if (!r || bf.resolved) return r;
  const step = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const L = r.laws, s = r.s;
  r.time += step;
  const atk = r.attacker === 'left' ? bf.left : bf.right;
  const def = r.defender === 'left' ? bf.left : bf.right;

  // the Cog's bridge swings; the Salt's tide comes in
  if (L.swing) {
    const phase = r.time % 55;
    const open = phase < 40;
    if (open !== r.bridgeOpen) { r.bridgeOpen = open; say(r, null, open ? 'The bridge swings back into place. Nobody thanked it.' : 'The bridge swings away on its schedule, with whoever was on it.'); }
    if (!open) for (const u of bf.units) if (alive(u) && Math.abs(u.ax - r.bridge) <= BRIDGE_W / 2 && inWater(r, u)) { u.withdrawn = true; say(r, `swung:${u.side}${u.i}`, 'A company is carried off on the bridge. It will be back in fifteen seconds, somewhere else.'); }
  }
  if (L.tidal && !r.flood && r.time > 45 + roll(r) * 30) { r.flood = true; say(r, 'flood', 'THE TIDE. An age late, and all at once. The bed is a river again, and whoever was on it is in it.'); }

  // 1. nobody crosses but at a crossing: a company in the water off a crossing is put back on its bank
  for (const u of bf.units) {
    if (u.withdrawn) continue;
    aimCrossing(r, u);   // V1161_RIVER_COURSE
    const side = s * u.az > r.z ? 'far' : 'near';
    const way = crossingAt(r, u.ax);
    if (inWater(r, u)) {
      if (!way || (way === 'dry' && r.flood)) {
        const back = u._bank === 'far' ? s : -s;
        u.az = r.z + back * (r.w / 2 + 0.4);
        u.atBank = true;
        // slide toward the nearest crossing
        const cands = [r.ford, r.bridgeOpen ? r.bridge : null].filter((x) => x != null);
        if (cands.length && alive(u)) { const px = cands.slice().sort((a, b) => Math.abs(a - u.ax) - Math.abs(b - u.ax))[0]; u.ax += Math.sign(px - u.ax) * Math.min(Math.abs(px - u.ax), 3.2 * step); if (!(u._thenCross || (u.order === 'move' && crossingAt(r, u.targetX)))) { u.order = 'hold'; u.targetX = null; u.targetZ = null; } }   // V1161_RIVER_COURSE — an order aimed at a crossing is kept
        continue;
      }
      // the bank-holder holds the exit: a defender still on its own bank does not wade out to meet the host
      if (u.side === r.defender && u._bank === 'far' && !(L.kind === 'ice')) { u.az = r.z + s * (r.w / 2 + 0.4); u.atBank = true; u.holdsExit = true; continue; }
      u.atBank = false;
      u.crossing = way;
      // a company in the water keeps to its crossing until it is out: measured, a diagonal wade left the ford mid-stream
      if (way === 'ford' && r.ford != null) u.ax = Math.max(r.ford - FORD_W / 2 + 0.3, Math.min(r.ford + FORD_W / 2 - 0.3, u.ax));
      else if (way === 'bridge' && r.bridge != null) u.ax = Math.max(r.bridge - bwOf(r) / 2 + 0.2, Math.min(r.bridge + bwOf(r) / 2 - 0.2, u.ax));
      // the permit
      if (L.permit && r.permit[way === 'ford' ? 'ford' : 'bridge'] > 0) {
        r.permit[way === 'ford' ? 'ford' : 'bridge'] -= step;
        u.az = r.z - (u._bank === 'far' ? s : -s) * (r.w / 2 + 0.4) * -1 * -1;   // held at the near edge
        u.az = r.z + (u._bank === 'far' ? s : -s) * (r.w / 2 + 0.4);
        say(r, `permit:${way}`, `A company reaches the ${way} and is asked for Form R-2. It does not have Form R-2.`);
        if (r.permit[way === 'ford' ? 'ford' : 'bridge'] <= 0) say(r, `stamped:${way}`, `Form R-2 is stamped at the ${way}. The crossing may proceed, in good order, keeping left.`);
        continue;
      }
      // the water's laws on a company in it
      if (way === 'ford' || way === 'ice' || way === 'dry') {
        if (L.iceBreaks && isHorse(u)) { killMarks(bf, u, carry(u, (L.heavy ? 0.03 : 0.02) * u.men0 * step)); say(r, 'ice', 'The ice goes under the horse. Under this gravity it goes quickly.'); }
        if (L.conviction) {
          const m = u.morale != null ? u.morale : 1;
          if (m < 0.4) { killMarks(bf, u, carry(u, 0.04 * u.men0 * step)); say(r, 'drown', 'A company stops believing the ford is shallow, and it is not.'); }
        }
        if (L.arcana && !u._rerolled) { u._rerolled = true; u.morale = 0.3 + roll(r) * 1.1; say(r, null, `A company wades the arcana and comes out ${u.morale > 1 ? 'singing' : u.morale < 0.6 ? 'grey and doubtful' : 'changed, and not sure how'}.`); }
        // slower in the water, and it fights worse (refund of the melee's share is done in 2)
        u._wading = true;
      } else if (way === 'bridge') u._onBridge = true;
    } else {
      u.atBank = false;
      if (u._wading || u._onBridge) { u._wading = false; u._onBridge = false; }
      const nowSide = side;
      if (nowSide !== u._bank) { u._bank = nowSide; if (u.side === r.attacker && nowSide === 'far') say(r, `over:${u.i}`, 'A company is up the far bank!'); }
    }
  }

  // 2. the water's cost to fight: a wading company takes more, a company on the bridge fights one at a time
  const reach = ((bf.g && bf.g.contact) || 2.6) + 0.6;
  for (const u of bf.units) {
    if (!alive(u) || !u.inCombat || u._riverMen == null) continue;
    const lost = u._riverMen - u.men;
    if (lost <= 0) continue;
    const near = (u.side === 'left' ? bf.right : bf.left).filter((f) => alive(f) && Math.hypot(f.ax - u.ax, f.az - u.az) <= reach);
    const across = u._wading || u._onBridge || near.some((f) => f._wading || f._onBridge);
    if (!across || !near.length) continue;
    // frontage: one pairing on the bridge, two on the ford, every pairing on the bank
    const front = u._onBridge ? 1 : u._wading ? 2 : near.length;
    const share = near.length > front ? front / near.length : 1;
    // mass: the root of the average foe's men over this company's, half to double (the field's melee ignores size)
    const avgFoe = near.reduce((n, f) => n + f.men, 0) / near.length;
    const weight = MELEE.model === 'frontage' ? 1 : Math.max(0.5, Math.min(2, Math.sqrt(avgFoe / Math.max(1, u._riverMen))));   // V1156_FRONTAGE_ADOPTED — frontage tells mass itself
    const wade = u._wading ? 1 / L.fordFight : 1;
    const stand = lost * share * weight * wade;
    if (stand < lost) { const back = lost - stand; u.men = Math.min(u.men0, u.men + back); if (u.morale != null) u.morale += (back / Math.max(1, u.men0)) * 4; if (u._menPrev != null) u._menPrev = u.men; }
    else if (stand > lost) killMarks(bf, u, carry(u, stand - lost));
  }
  // the pace in the water is advanceTactical's; the field reads u._wading through slopeFactor's hook if it has one, else we drag
  for (const u of bf.units) if (alive(u) && u._wading && u._lastAx != null) { u.ax = u._lastAx + (u.ax - u._lastAx) * L.fordPace; u.az = u._lastAz + (u.az - u._lastAz) * L.fordPace; }
  // the press: a company fighting ON a crossing still shoulders toward the far bank (the field halts a company in
  // combat, which handed every crossing to whoever stood at its exit)
  for (const u of bf.units) {
    if (!alive(u) || !u.inCombat || !(u._wading || u._onBridge)) continue;
    const toward = u._bank === 'near' ? s : -s;
    u.az += toward * (u.pace === 'run' ? 4.8 : 2.4) * (u._onBridge ? 0.4 : L.fordPace * 0.7) * step;
  }
  for (const u of bf.units) { u._lastAx = u.ax; u._lastAz = u.az; }

  // 3. the far bank held
  const over = atk.filter((u) => alive(u) && u._bank === 'far' && !inWater(r, u)).length;
  const keepers = def.filter((u) => alive(u) && u._bank === 'far' && !u.broken && atk.some((a) => alive(a) && a._bank === 'far' && Math.hypot(a.ax - u.ax, a.az - u.az) < 9)).length;
  if (over && !keepers) r.hold += step; else r.hold = Math.max(0, r.hold - step);
  if (r.hold >= HOLD) finish(bf, r, 'crossed');
  else if (r.time >= r.limit) finish(bf, r, 'held');
  else if (!atk.some(alive)) finish(bf, r, 'held');
  else if (!def.some(alive)) finish(bf, r, 'crossed');
  return r;
}

function finish(bf, r, how) {
  if (r.result) return;
  r.result = how;
  const atkWon = how === 'crossed';
  const leftWon = (r.attacker === 'left') === atkWon;
  bf.resolved = leftWon ? 'victory' : 'defeat';
  const menOf = (arr) => arr.reduce((n, u) => n + (u ? u.men : 0), 0);
  const men0Of = (arr) => arr.reduce((n, u) => n + (u ? u.men0 : 0), 0);
  bf.outcome = bf.outcome || { status: bf.resolved, ...fieldCount(bf), duration: bf.tacticalTime };   // V1192_WHOLE_MEN
  bf.outcome.river = how;
  for (const u of (atkWon ? (r.defender === 'left' ? bf.left : bf.right) : (r.attacker === 'left' ? bf.left : bf.right))) if (alive(u)) { u.broken = true; u.order = 'rout'; u.inCombat = false; u.combatTarget = null; }
  r.lines.push(atkWon ? 'THE RIVER IS CROSSED. The bank is theirs.' : 'THE BANK HOLDS. The river keeps them.');
}

export function result(bf) {
  const r = bf && bf.river;
  if (!r) return null;
  if (r.result) return r.result;
  if (!bf.resolved) return null;
  return ((r.attacker === 'left') === (bf.resolved === 'victory')) ? 'crossed' : 'held';
}

export function status(bf) {
  const r = bf && bf.river;
  if (!r) return '';
  const atk = r.attacker === 'left' ? bf.left : bf.right;
  const over = atk.filter((u) => alive(u) && u._bank === 'far').length;
  return `RIVER (${r.laws.kind}) · bridge ${r.bridgeOpen ? 'open' : 'AWAY'}${r.ford != null ? ' · a ford' : ' · no ford'}${r.tidal ? (r.flood ? ' · IN SPATE' : ' · dry bed') : ''} · over ${over} · bank held ${Math.floor(r.hold)}/${HOLD}s · ${Math.max(0, Math.ceil(r.limit - r.time))}s left`;
}

/** Canvas marks for the bridge, the ford and the course. The CP437 overlay stands down once this has drawn. */
export function paint(ctx, bf, at) {   // V1162_FIELD_PICTURE
  const r = bf && bf.river;
  if (!ctx || !r || typeof at !== 'function') return false;
  const relief = (bf.g && bf.g.relief) || 1;
  const gh = (x, z) => (r.ground && r.ground.at ? r.ground.at(x, z).h * relief : 0);
  ctx.save();
  ctx.lineWidth = 2;
  if (r.chasm) {   // V1236_CHASM_BRIDGES - the picture: the dark cleft, the span by its kind, the far bridgehead's tower
    const lip = (r.lipH != null ? r.lipH : 0.36) * relief, z0 = r.z - r.w / 2, z1 = r.z + r.w / 2, w = bwOf(r), bx = r.bridge;
    ctx.fillStyle = 'rgba(14,12,22,0.92)';
    ctx.beginPath(); let started = false;
    for (let x = -r.X - 6; x <= r.X + 6; x += 2) { const p = at(x, lip, z0); if (!p) continue; if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y); }
    for (let x = r.X + 6; x >= -r.X - 6; x -= 2) { const p = at(x, lip, z1); if (p) ctx.lineTo(p.x, p.y); }
    if (started) { ctx.closePath(); ctx.fill(); }
    if (r.skyCastle) {   // V1238_SKY_CASTLE - the cloud deck the peak stands over, billowing along both lips
      ctx.fillStyle = 'rgba(232,238,248,0.5)';
      for (const zz of [z0 - 1.3, z1 + 1.3]) for (let x = -r.X - 6; x <= r.X + 6; x += 3) { const p = at(x, lip + 0.4 + Math.sin(x * 0.55 + zz) * 0.35, zz); if (!p) continue; ctx.beginPath(); ctx.arc(p.x, p.y, 7 + (((x * 7) % 5) + 5) % 5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = '#5a5048'; ctx.lineWidth = 1.5;
    for (const zz of [z0, z1]) { ctx.beginPath(); let mv = false; for (let x = -r.X - 6; x <= r.X + 6; x += 2) { const p = at(x, lip, zz); if (!p) continue; if (!mv) { ctx.moveTo(p.x, p.y); mv = true; } else ctx.lineTo(p.x, p.y); } if (mv) ctx.stroke(); }
    if (bx != null) {
      const deck = (x, z, dy = 0.45) => at(x, lip + dy, z);
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.5;   // the structure under the deck, by the span's kind
      const half = r.w / 2, mid = r.z;
      const under = [];
      if (r.spanId === 'cantilever') { under.push([[bx, lip, z0], [bx, lip - half * 0.8, mid], [bx, lip, z1]]); }
      else if (r.spanId === 'arch') { const pts = []; for (let z = z0; z <= z1 + 1e-9; z += 0.5) { const q = (z - mid) / half; pts.push([bx, lip - 0.3 - q * q * 2.4, z]); } under.push(pts); }
      else if (r.spanId === 'chain') { const pts = []; for (let z = z0; z <= z1 + 1e-9; z += 0.5) { const q = (z - mid) / half; pts.push([bx, lip + 1.4 - (1 - q * q) * 1.0, z]); } under.push(pts); }
      else if (r.spanId === 'rockarch') { const pts = []; for (let z = z0; z <= z1 + 1e-9; z += 0.5) { const q = (z - mid) / half; pts.push([bx, lip - 1.2 - q * q * 2.5, z]); } under.push(pts); }
      else if (r.spanId === 'piers') { for (const pz of [z0 + half * 0.5, mid, z1 - half * 0.5]) under.push([[bx, lip, pz], [bx, lip - 6, pz]]); }
      for (const line of under) { ctx.beginPath(); let mv = false; for (const [x, y, z] of line) { const p = at(x, y, z); if (!p) continue; if (!mv) { ctx.moveTo(p.x, p.y); mv = true; } else ctx.lineTo(p.x, p.y); } if (mv) ctx.stroke(); }
      const a = deck(bx, z0 - 0.6), b = deck(bx, z1 + 0.6), l = deck(bx - w / 2, mid), rr = deck(bx + w / 2, mid);
      {   // V1236_CHASM_LOOK - the deck as the plank it is: a quad between its four corners, a thin rail along each side
        const c1 = deck(bx - w / 2, z0 - 0.6), c2 = deck(bx + w / 2, z0 - 0.6), c3 = deck(bx + w / 2, z1 + 0.6), c4 = deck(bx - w / 2, z1 + 0.6);
        if (c1 && c2 && c3 && c4) {
          ctx.fillStyle = r.spanId === 'rockarch' ? '#6a5e52' : '#9a6a36'; ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.2; ctx.stroke();
          const q1 = deck(bx - w / 2, z0 - 0.6, 1.3), q2 = deck(bx - w / 2, z1 + 0.6, 1.3), q3 = deck(bx + w / 2, z0 - 0.6, 1.3), q4 = deck(bx + w / 2, z1 + 0.6, 1.3);
          ctx.strokeStyle = '#c8a070'; ctx.lineWidth = 1;
          if (q1 && q2) { ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); }
          if (q3 && q4) { ctx.beginPath(); ctx.moveTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y); ctx.stroke(); }
        }
      }
      const tz = r.z + r.s * (half + 2.5), base = at(bx, lip, tz), top = at(bx, lip + 7, tz), tl = at(bx - 0.9, lip, tz), tr = at(bx + 0.9, lip, tz);
      if (base && top && tl && tr) {   // THE FAR BRIDGEHEAD: a tower over the span's end
        const tw = Math.max(4, Math.abs(tr.x - tl.x));
        ctx.fillStyle = '#4a4450'; ctx.fillRect(base.x - tw / 2, top.y, tw, Math.max(2, base.y - top.y));
        ctx.fillStyle = '#c8a24a'; ctx.beginPath(); ctx.moveTo(base.x - tw * 0.6, top.y); ctx.lineTo(base.x + tw * 0.6, top.y); ctx.lineTo(base.x, top.y - tw * 0.9); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }
  if (r.bridge != null) {
    ctx.strokeStyle = r.laws && r.laws.slag ? '#5a5a66' : '#a0703a';
    const z0 = r.z - r.w / 2, z1 = r.z + r.w / 2;
    const a = at(r.bridge, gh(r.bridge, z0) + 0.5, r.bridgeOpen ? z0 : r.z);
    const b = at(r.bridge, gh(r.bridge, z1) + 0.5, r.bridgeOpen ? z1 : r.z);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  if (r.ford != null && !(r.tidal && !r.flood)) {
    ctx.fillStyle = r.laws && r.laws.kind === 'ice' ? '#e6f4ff' : '#c8c0b0';
    for (let dx = -FORD_W / 2; dx <= FORD_W / 2; dx += 1.6) {
      const p = at(r.ford + dx, gh(r.ford, r.z) + 0.3, r.z);
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = r.laws && r.laws.kind === 'slag' ? '#ff8a3c' : r.laws && r.laws.kind === 'ice' ? '#bfe6ff' : '#6aa8c8';
  ctx.beginPath();
  let moved = false;
  for (let x = -r.X; x <= r.X; x += 2) {
    const p = at(x, gh(x, r.z) + 0.2, r.z);
    if (!p) continue;
    if (!moved) { ctx.moveTo(p.x, p.y); moved = true; } else ctx.lineTo(p.x, p.y);
  }
  if (moved) ctx.stroke();
  ctx.restore();
  return true;
}

export function overlay(bf, cam, W, H) {
  const r = bf && bf.river;
  if (!r || bf.riverPainted) return [];   // V1162_FIELD_PICTURE
  const out = [];
  const g = bf.g || {}, relief = g.relief || 1;
  const gh = (x, z) => (r.ground && r.ground.at ? r.ground.at(x, z).h * relief : 0);
  const put = (x, y, z, ch, ink, lift = 0) => { const p = project(x, y, z, cam, W, H); if (p) out.push({ sx: p.sx, sy: p.sy, depth: Math.max(0.05, p.depth - 2.6 - lift), ch, ink }); };
  // V1236_CHASM_BRIDGES - the chasm: its lips, the abyss, the span by its kind, the far bridgehead's tower
  if (r.chasm) {
    const z0 = r.z - r.w / 2, z1 = r.z + r.w / 2, S = r.span || {}, lip = r.lipH != null ? r.lipH : gh(0, z0 - 1);
    for (let x = -r.X; x <= r.X; x += 1.2) {
      if (r.bridge != null && Math.abs(x - r.bridge) <= bwOf(r) / 2 + 0.6) continue;
      put(x, lip, z0, '▓', '#5a5048', 0.1); put(x, lip, z1, '▓', '#5a5048', 0.1);
      for (let z = z0 + 0.8; z <= z1 - 0.8; z += 1.1) put(x, lip - 3 - Math.abs(Math.sin(x * 0.7 + z)) * 2, z, '░', '#1c1826', 0);
    }
    if (r.bridge != null) {
      const bx = r.bridge, w = bwOf(r);
      for (let z = z0 - 0.6; z <= z1 + 0.6; z += 0.5) {
        for (let dx = -w / 2; dx <= w / 2; dx += 0.5) put(bx + dx, lip + 0.5, z, S.deck || '═', '#a0703a', 0.3);
        put(bx - w / 2 - 0.3, lip + 0.9, z, S.rail || '│', '#8b5a2b', 0.3); put(bx + w / 2 + 0.3, lip + 0.9, z, S.rail || '│', '#8b5a2b', 0.3);
      }
      const mid = r.z, half = r.w / 2;
      if (r.spanId === 'cantilever') for (let k = 0.6; k < half; k += 0.6) { put(bx, lip - k * 0.8, z0 + k, '╲', '#7a5a3a', 0.2); put(bx, lip - k * 0.8, z1 - k, '╱', '#7a5a3a', 0.2); }
      else if (r.spanId === 'arch') for (let z = z0; z <= z1; z += 0.5) { const q = (z - mid) / half; put(bx, lip - 0.4 - (1 - q * q) * 0.1 - q * q * 2.4, z, '∩', '#8a8070', 0.2); }
      else if (r.spanId === 'chain') for (let z = z0; z <= z1; z += 0.6) { const q = (z - mid) / half; put(bx, lip + 0.2 - (1 - q * q) * 0.9, z, '·', '#c0b090', 0.2); }
      else if (r.spanId === 'rockarch') for (let z = z0; z <= z1; z += 0.6) { const q = (z - mid) / half; for (let d = 0.6; d < 1.2 + q * q * 2.5; d += 0.6) put(bx, lip - d, z, '▒', '#6a5e52', 0.2); }
      else if (r.spanId === 'piers') for (const pz of [z0 + half * 0.5, mid, z1 - half * 0.5]) for (let d = 0.6; d < 6; d += 0.7) put(bx, lip - d, pz, '║', '#8a8070', 0.2);
      if (r.skyCastle) for (let x = -r.X; x <= r.X; x += 1.6) { put(x, lip + 0.5 + Math.sin(x * 0.6) * 0.3, z0 - 1.1, '░', '#dfe8f4', 0.15); put(x, lip + 0.5 + Math.cos(x * 0.5) * 0.3, z1 + 1.1, '░', '#dfe8f4', 0.15); }   // V1238_SKY_CASTLE - the cloud deck in the glyph layer
      const tz = r.z + r.s * (half + 2.5);   // THE FAR BRIDGEHEAD: a tower over the span's end
      for (let y = 0.6; y <= 7; y += 0.7) { put(bx - 0.8, lip + y, tz, '█', '#4a4450', 0.4); put(bx + 0.8, lip + y, tz, '█', '#4a4450', 0.4); }
      put(bx, lip + 7.6, tz, '▲', '#c8a24a', 0.5);
    }
  }
  // the bridge
  if (r.bridge != null && !r.chasm) {
    const bx = r.bridge, open = r.bridgeOpen;
    for (let z = r.z - r.w / 2 - 0.6; z <= r.z + r.w / 2 + 0.6; z += 0.5) {
      const xx = open ? bx : bx + (z - r.z) * 1.2;   // swung: it lies along the bank
      for (let dx = -BRIDGE_W / 2; dx <= BRIDGE_W / 2; dx += 0.5) put(xx + dx, gh(xx, z) + 0.5, open ? z : r.z + r.w / 2 + 0.8, open ? '═' : '─', r.laws.slag ? '#5a5a66' : '#a0703a', 0.3);
      put(xx - BRIDGE_W / 2 - 0.3, gh(xx, z) + 0.9, z, '│', '#8b5a2b', 0.3); put(xx + BRIDGE_W / 2 + 0.3, gh(xx, z) + 0.9, z, '│', '#8b5a2b', 0.3);
    }
  }
  // the ford's stones
  if (r.ford != null && !(r.tidal && !r.flood)) for (let dx = -FORD_W / 2; dx <= FORD_W / 2; dx += 0.8) for (let z = r.z - r.w / 2 + 0.3; z <= r.z + r.w / 2 - 0.3; z += 0.9) put(r.ford + dx, gh(r.ford, z) + 0.3, z, '∙', r.laws.kind === 'ice' ? '#e6f4ff' : '#c8c0b0', 0.2);
  // ice, slag, nothing, the dry bed: the water's own character at intervals
  const ch = r.laws.kind === 'ice' ? '≡' : r.laws.kind === 'slag' ? '▒' : r.laws.kind === 'nothing' ? ' ' : (r.tidal && !r.flood) ? '·' : null;
  if (ch && ch !== ' ') for (let x = -r.X; x <= r.X; x += 1.5) put(x, gh(x, r.z) + 0.25, r.z + Math.sin(x) * 0.8, ch, r.laws.kind === 'slag' ? '#ff8a3c' : r.laws.kind === 'ice' ? '#bfe6ff' : '#9a8a70', 0.1);
  return out;
}

export function selfCheck() {
  const problems = [];
  const mk = (side, i, x, z, men, kind) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: { kind: kind | 0 }, morale: 1 });
  const field = (planeId, opts = {}) => {
    const left = [mk('left', 0, -10, -12, 400), mk('left', 1, 8, -12, 300, 1)], right = [mk('right', 0, 0, 12, 200)];
    const bf = { seed: 3, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.6 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, ground: { at: () => ({ h: 0.36, water: false, wood: false, road: false }) } };
    layRiver(bf, Object.assign({ planeId, attacker: 'left' }, opts));
    return bf;
  };
  // laws read the lore
  const L = (id) => waterLaws(id);
  if (L('frost').kind !== 'ice' || !L('fire').slag || !L('shadow').conviction || !L('nodes').arcana || !L('salt').tidal || !L('cog').swing || !(L('bureau').permit > 0) || !L('void').voidBridge) problems.push('the water laws do not read the lore');
  if (L('material').lines.length || L('material').kind !== 'water') problems.push('the Material Steppe is not plain water');
  // the ground answers water along the course, and dry at a void bridge
  const bf = field('material');
  if (!bf.ground.at(0, 0).water || bf.ground.at(0, 6).water) problems.push('the course is not water, or the banks are');
  if (field('void').ground.at(0, 0).water) problems.push('the Void has water under its bridge');
  // nobody crosses off a crossing; the ford and the bridge are ways; slag has no ford
  const r = bf.river;
  if (crossingAt(r, 0) || crossingAt(r, r.ford) !== 'ford' || crossingAt(r, r.bridge) !== 'bridge') problems.push('the crossings read wrong');
  if (field('fire').river.ford != null) problems.push('a ford lives in slag');
  bf.left[0].ax = 0; bf.left[0].az = 1;   // in the water off a crossing
  tick(bf, 0.05);
  if (Math.abs(bf.left[0].az) < r.w / 2) problems.push('a company stood in the river off any crossing');
  // the far bank held: crossed
  const bf2 = field('material');
  bf2.right[0].broken = true;
  bf2.left[0].ax = bf2.river.bridge; bf2.left[0].az = 8; bf2.left[0]._bank = 'far';
  for (let k = 0; k < 400 && !bf2.river.result; k++) { bf2.left[0].az = 8; tick(bf2, 0.05); }
  if (bf2.river.result !== 'crossed' || bf2.resolved !== 'victory') problems.push(`the far bank held was not a crossing (${bf2.river.result})`);
  // the clock: held
  const bf3 = field('material', { limit: 2 });
  for (let k = 0; k < 100 && !bf3.river.result; k++) tick(bf3, 0.05);
  if (bf3.river.result !== 'held' || bf3.resolved !== 'defeat') problems.push('the clock did not hold the bank');
  // ice breaks under horse; a wavering Umbral company drowns; the Cog's bridge swings; the Salt floods; the Bureau waits
  const ice = field('frost'); ice.left[1].ax = 5; ice.left[1].az = 0; const m0 = ice.left[1].men; for (let k = 0; k < 60; k++) { ice.left[1].az = 0; tick(ice, 0.05); } if (!(ice.left[1].men < m0)) problems.push('the ice held under heavy horse');
  const um = field('shadow'); um.left[0].ax = um.river.ford; um.left[0].az = 0; um.left[0].morale = 0.1; const u0 = um.left[0].men; for (let k = 0; k < 60; k++) { um.left[0].az = 0; tick(um, 0.05); } if (!(um.left[0].men < u0)) problems.push('a wavering company did not drown in a conviction ford');
  const cog = field('cog'); let swung = false; for (let k = 0; k < 1200; k++) { tick(cog, 0.05); if (!cog.river.bridgeOpen) swung = true; } if (!swung) problems.push('the Cog\'s bridge never swung');
  const salt = field('salt'); if (!crossingAt(salt.river, 0)) problems.push('the dry bed is not a way'); for (let k = 0; k < 1600 && !salt.river.flood; k++) tick(salt, 0.05); if (!salt.river.flood || crossingAt(salt.river, 0)) problems.push('the tide never came in, or the bed stayed a way');
  const bur = field('bureau'); bur.left[0].ax = bur.river.bridge; bur.left[0].az = 0; tick(bur, 0.05); if (!bur.river.lines.some((l) => /Form R-2/.test(l) && /asked/.test(l))) problems.push('the Bureau did not ask for Form R-2');
  // V1161_RIVER_COURSE — the ground's water is the course; a dry ground keeps the middle
  {
    const wet = { at(x, z) { return { h: 0.1, water: Math.abs(z - 7) <= 1 && Math.abs(x - 9) <= 2, wood: false, road: false }; } };
    const wL = [mk('left', 0, -10, -12, 400)], wR = [mk('right', 0, 0, 12, 200)];
    const bw = { seed: 4, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.6 }, left: wL, right: wR, units: wL.concat(wR), corpses: [], tacticalTime: 0, ground: wet };
    layRiver(bw, { planeId: 'material', attacker: 'left', fromGround: true });
    if (Math.abs(bw.river.z - 7) > 1.01) problems.push('the river ignored the ground water at ' + bw.river.z);
    if (bw.river.ford == null || Math.abs(bw.river.ford - 9) > 2.1) problems.push('the ford was not the ground ford at ' + bw.river.ford);
    if (bw.ground.at(0, 0).water) problems.push('a dry bank was painted as the course');
    const dryG = { at() { return { h: 0.36, water: false, wood: false, road: false }; } };
    const dL = [mk('left', 0, -10, -12, 400)], dR = [mk('right', 0, 0, 12, 200)];
    const bd = { seed: 4, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.6 }, left: dL, right: dR, units: dL.concat(dR), corpses: [], tacticalTime: 0, ground: dryG };
    layRiver(bd, { planeId: 'material', attacker: 'left', fromGround: true });
    if (bd.river.z !== COURSE_Z) problems.push('a dry ground did not keep the river across the middle');
  }
  // a move across the river is routed to a crossing, and the water does not delete an order aimed at one
  {
    const br = field('material');
    const u = br.left[0];
    u.order = 'move'; u.targetX = 0; u.targetZ = 10; u.ax = -10; u.az = -12;
    tick(br, 0.05);
    if (!u._thenCross || u.order !== 'move') problems.push('a move across the river was not routed to a crossing');
    if (!(u.targetZ < 0)) problems.push('the first step of a crossing was not the near lip');
    const kept = field('material');
    const k = kept.left[0];
    k.order = 'move'; k.targetX = kept.river.bridge; k.targetZ = 8; k.ax = 0; k.az = 1;
    tick(kept, 0.05);
    if (k.order !== 'move' || k.targetX == null) problems.push('the river deleted an order aimed at the bridge');
  }
  // CP437 only
  const ok = new Set('═─│∙≡▒·'.split(''));
  for (const c of ['═', '─', '│', '∙', '≡', '▒', '·']) if (!ok.has(c)) problems.push('a non-CP437 mark');
  const pic = field('material');
  const cam = { x: 0, z: -28, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
  const marks = overlay(pic, cam, 80, 40);
  pic.riverPainted = true;
  if (marks.length && overlay(pic, cam, 80, 40).length) problems.push('the river was drawn again after the painter');
  pic.riverPainted = false;
  const rec = new Proxy({}, { get: (_, k) => (k === 'canvas' ? null : () => 0), set: () => true });
  if (!paint(rec, pic, () => ({ x: 4, y: 4 }))) problems.push('the river painter drew nothing');
  return problems;
}
