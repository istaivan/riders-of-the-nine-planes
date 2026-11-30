// ============================================================================
// SLOPES - V1217_SLOPES (Riders 12.17, Claude Opus 5.5). What the lie of the land does in a fight.
// (Not relief.js - that is v9.20's relief COLUMNS, the Dawnbreach and the Duskbreach.)
//
// Douglas, 2026-11-13: "be careful ... FULLY use the slopes and height stuff to build proper slope physics that governs combat bonus or
// penalty for charging up hill or down hill and stuff, true cat and mouse type total war battles ... and obviously that also governs
// ballistics of projectiles and the essence WMDs and the speed of the marching on the ground types". ROADMAP V1216_SOON_RELIEF.
//
// ONE height function: the field's own ground (bf.ground.at(x, z).h x the field's relief - the same the painter, the march pace
// (battlefield.slopeFactor) and the standing man-on-top bonus (fieldcraft.meleeFactor's dh) already read). On FLAT ground every factor
// here is exactly 1 and every test false, so a flat field fights exactly as 12.16 did. In the classic total-war idiom, non-infringing:
//   chargeFactor  a charge's shock grows with the drop it runs down onto its foe and dies running up (+50 % .. -35 %)
//   reachFactor   a shot carries farther down, shorter up (+35 % .. -30 % of its range)
//   masked        a crest between two points higher than the sight line hides the one from the other (no shot, no blast)
//   blastFactor   an Essence blast spreads down the fall of the ground and is shadowed behind a ridge
//   holdsRidge    the side that holds the higher ground and is not much the stronger WAITS on it for HOLD_MAX seconds - the foe must
//                 come up, or shoot, or go round - then comes on, so every field still ends
// ============================================================================

import { chargeWith, comesDown } from './hillvigour.js';   // V1225_HILL_VIGOUR - a beast's charge down a slope; a beast warband comes down
import * as PS from './planesiege.js';   // V1249_PLANE_SIEGE — Conviction Hill & heavy gravity climb

export const MARK = 'V1217_SLOPES';
export let SLOPES_ON = true;
export function setSlopes(v) { SLOPES_ON = !!v; return SLOPES_ON; }
export const CHARGE_K = 0.6, CHARGE_MIN = 0.65, CHARGE_MAX = 1.5;
export const RANGE_K = 0.25, RANGE_MIN = 0.7, RANGE_MAX = 1.35;
export const MASK_DH = 0.6, MASK_STEPS = 7;
export const BLAST_K = 0.15, BLAST_SHADOW = 0.4;
export const HOLD_DH = 0.8, HOLD_MAX = 90, HOLD_ODDS = 1.5;

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const px = (u) => (u.vx != null ? u.vx : u.ax), pz = (u) => (u.vz != null ? u.vz : u.az);

/** The field's height at (x, z), in the field's own units (ground h x relief); 0 with no ground. */
export function heightOf(bf, x, z) {
  const gr = bf && bf.ground;
  if (!gr || typeof gr.at !== 'function') return 0;
  let c = null; try { c = gr.at(x, z); } catch (_) { c = null; }
  return ((c && c.h) || 0) * ((bf.g && bf.g.relief) || 1);
}

/** The charge's shock by the drop it runs down onto its foe: 1 on the flat. */
export function chargeFactor(bf, attacker, defender) {
  if (!SLOPES_ON || !attacker || !defender) return 1;
  const prof = bf && bf.siege && bf.siege.planeProfile;
  let dh = (heightOf(bf, px(attacker), pz(attacker)) + PS.convictionElevation(attacker, prof)) - (heightOf(bf, px(defender), pz(defender)) + PS.convictionElevation(defender, prof));
  if (dh < 0 && prof && prof.climbFatigue > 1) dh *= prof.climbFatigue;   // V1249_PLANE_SIEGE
  const asMan = clamp(1 + dh * CHARGE_K, CHARGE_MIN, CHARGE_MAX);
  // V1225_HILL_VIGOUR - the attacker's own body: a larger bonus down, growing with the slope's angle (the drop over the ground between)
  return chargeWith(attacker.vigour, asMan, dh, Math.hypot(px(attacker) - px(defender), pz(attacker) - pz(defender)), CHARGE_MAX);
}

/** A shot's reach by the drop from shooter to target: 1 on the flat. */
export function reachFactor(bf, shooter, target) {
  if (!SLOPES_ON || !shooter || !target) return 1;
  const prof = bf && bf.siege && bf.siege.planeProfile;
  const dh = (heightOf(bf, px(shooter), pz(shooter)) + PS.convictionElevation(shooter, prof)) - (heightOf(bf, px(target), pz(target)) + PS.convictionElevation(target, prof));
  return clamp(1 + dh * RANGE_K, RANGE_MIN, RANGE_MAX);
}

/** Is the sight line from (x0, z0) at eye y0 to (x1, z1) at eye y1 broken by ground standing MASK_DH above it? */
export function maskedLine(bf, x0, z0, y0, x1, z1, y1) {
  if (!SLOPES_ON) return false;
  for (let i = 1; i < MASK_STEPS; i++) {
    const k = i / MASK_STEPS;
    const line = y0 + (y1 - y0) * k;
    if (heightOf(bf, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k) > line + MASK_DH) return true;
  }
  return false;
}
/** Can a shooter see its target over the ground between (eyes a man's height up)? */
export function maskedUnits(bf, a, b) {
  if (!SLOPES_ON || !a || !b) return false;
  const eye = (bf.g && bf.g.manH) || 1.4;
  return maskedLine(bf, px(a), pz(a), heightOf(bf, px(a), pz(a)) + eye, px(b), pz(b), heightOf(bf, px(b), pz(b)) + eye);
}

/** An Essence blast at (cx, cz) on a man at (tx, tz): shadowed behind a ridge, spreading down the fall of the ground. 1 on the flat. */
export function blastFactor(bf, cx, cz, tx, tz) {
  if (!SLOPES_ON) return 1;
  const hc = heightOf(bf, cx, cz), ht = heightOf(bf, tx, tz);
  const eye = (bf.g && bf.g.manH) || 1.4;
  if (maskedLine(bf, cx, cz, hc + eye, tx, tz, ht + eye)) return BLAST_SHADOW;
  return clamp(1 + (hc - ht) * BLAST_K, 1 - 0.3, 1 + 0.3);
}

/**
 * THE CAT AND MOUSE: does `side` wait on its ridge? Its standing companies' mean height stands HOLD_DH above the foe's, it is not
 * HOLD_ODDS the stronger, and it has waited less than HOLD_MAX seconds. Computed once a tick and kept on bf._ridge.
 */
export function holdsRidge(bf, side) {
  if (!SLOPES_ON || !bf) return false;
  if (bf.siege) return false;   // in a siege the high ground IS the wall, and the siege moves its own men (measured 12.17: the crest walk put
                                // companies into unbroken stone - siege_harness gate 5, 1 -> 5 company-steps; off in a siege it is 1 again)
  const now = bf.tacticalTime || 0;
  if (!bf._ridge || bf._ridge.tick !== bf.tick) {
    const live = (arr) => (arr || []).filter((u) => u && u.men > 0 && !u.broken && !u.withdrawn);
    const meanH = (arr) => (arr.length ? arr.reduce((n, u) => n + heightOf(bf, px(u), pz(u)), 0) / arr.length : 0);
    const L = live(bf.left), R = live(bf.right);
    const men = (arr) => arr.reduce((n, u) => n + (u.men | 0), 0);
    const hl = meanH(L), hr = meanH(R), ml = men(L), mr = men(R);
    const hold = { left: hl - hr > HOLD_DH && ml < mr * HOLD_ODDS, right: hr - hl > HOLD_DH && mr < ml * HOLD_ODDS };
    if (comesDown(L)) hold.left = false; if (comesDown(R)) hold.right = false;   // V1225_HILL_VIGOUR - a beast warband does not wait on the ridge: it comes down it
    const since = bf._ridgeSince || (bf._ridgeSince = { left: null, right: null });
    for (const s of ['left', 'right']) {
      if (hold[s] && since[s] == null) since[s] = now;
      if (!hold[s]) since[s] = null;
      if (hold[s] && now - since[s] > HOLD_MAX) hold[s] = false;   // it has waited long enough: it comes on
    }
    const engaged = (arr) => arr.some((u) => u.inCombat);
    if (engaged(L) || engaged(R)) { hold.left = false; hold.right = false; }   // once the lines meet, nobody waits
    bf._ridge = { tick: bf.tick, left: hold.left, right: hold.right };
  }
  return !!bf._ridge[side];
}

/** THE MILITARY CREST: a holding side still walks forward while the ground ahead stays level (a plateau's back is no place to wait);
 *  it stops where the ground starts to fall toward the foe - so the foe must climb into it. True = keep walking. */
export const CREST_LOOK = 2.0, CREST_DROP = 0.25;
export function onPlateau(bf, u) {
  if (!SLOPES_ON || !u) return true;
  const dir = u.side === 'left' ? 1 : -1;
  const x = px(u), z = pz(u);
  return heightOf(bf, x, z + dir * CREST_LOOK) >= heightOf(bf, x, z) - CREST_DROP;
}

export function selfCheck() {
  const p = [];
  const flat = { g: { relief: 1, manH: 1.4 }, ground: { at: () => ({ h: 0.4 }) }, left: [], right: [], tick: 0, tacticalTime: 0 };
  const a = { ax: 0, az: -10 }, b = { ax: 0, az: 10 };
  if (chargeFactor(flat, a, b) !== 1 || reachFactor(flat, a, b) !== 1 || maskedUnits(flat, a, b) || blastFactor(flat, 0, 0, 3, 3) !== 1) p.push('flat ground must change nothing');
  const hill = { g: { relief: 1, manH: 1.4 }, ground: { at: (x, z) => ({ h: z > 5 ? 2.5 : (z > 0 ? z / 2 : 0) }) }, left: [], right: [], tick: 1, tacticalTime: 0 };
  const top = { ax: 0, az: 10 }, foot = { ax: 0, az: -5 };
  if (!(chargeFactor(hill, top, foot) > 1.3 && chargeFactor(hill, foot, top) < 0.8)) p.push('a downhill charge must beat the uphill one');
  if (!(reachFactor(hill, top, foot) > 1.2 && reachFactor(hill, foot, top) < 0.9)) p.push('a shot carries farther down than up');
  const ridge = { g: { relief: 1, manH: 1.4 }, ground: { at: (x, z) => ({ h: Math.abs(z) < 2 ? 4 : 0 }) } };
  if (!maskedUnits(ridge, { ax: 0, az: -8 }, { ax: 0, az: 8 }) || blastFactor(ridge, 0, -8, 0, 8) !== BLAST_SHADOW) p.push('a ridge between must mask a shot and shadow a blast');
  const was = SLOPES_ON; setSlopes(false); const off = chargeFactor(hill, top, foot); setSlopes(was);
  if (off !== 1) p.push('the knob must restore 12.16');
  // the test hill's crest is at z = 6: two units on toward the foe the ground falls by 0.5
  { const top = { side: 'right', ax: 0, az: 12 }, edge = { side: 'right', ax: 0, az: 6 }; if (!onPlateau(hill, top) || onPlateau(hill, edge)) p.push('a holding side should walk to the crest and stop there'); }
  return p;
}
