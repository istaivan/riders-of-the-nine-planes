// skyruns.js - V1243_SKY_RUNS, V1243_TOSS_AWE, V1243_TOSS_BUDGET (Riders 12.43, Claude Opus 5.5). THE WINGS THINK; THE FIELD SEES THEM.
//
// Douglas, 2026-11-19: "make sure winged units per the rider's skill or winged beast's skill, intelligently flies around and does
// charging runs for more toss strikes, or realizes an existing objective is obsolete"; "the winged rider seems to just sit on one
// objective. which, may in a simple fight actually be appropriate but maybe in large ones they would move around and rally
// followers"; "lesser units that are struggling could be inspired by seeing winged units mash their foes, and the inverse
// intimidations should occur, at random magnitude"; the tossing "proportional to logically how much of that attack type really
// would be happening", and "do a harness test reality check of if the tossing causes performance slowdowns then notionally reduce
// it a bunch from the real number yet be proportional to the amount of winged -units- running around".
//
// MEASURED before (reading): a wing is steered by tactics.thinkField like any company (its target scored on the clock, a flank wrap
// at skill 58+) and acts by proximity in skyfight (tear, strafe, grab). Nothing made it leave a target it was over: it grabbed every
// TALON_GRAB.every seconds from the same company until that company broke. A target that broke was dropped only by tactics' general
// retire. No wing rallied anyone, and a grab shook only the company it struck.
//
// THE RUNS (skill from the side's captain, bf.tacticsA/B, as every field order): below RUN.minSkill a wing keeps what tactics gives
// it (a plain fight) but never a dead, broken or departed target. From RUN.minSkill it flies passes: SEEK (a charging approach on its
// prey), OVER (over it until its talons strike or RUN.dwell passes), PULL (through and RUN.pull beyond, wheeled RUN.wheel aside, so
// the next pass comes from a new side), then SEEK again. From RUN.chooseSkill each pass picks its prey anew (weak nerve, shooters, a
// company its friends are fighting; a braced hedge shunned). A winged COMMANDER in a large battle (RUN.large units) leaves the fight
// every RUN.rallyEvery seconds for its most shaken company and lifts every company within RUN.rallyReach when it arrives.
// THE AWE: a toss seen within AWE.sight lifts every struggling company of the tosser's side and shakes every other company of the
// victim's side, each by its own random amount, at most once per company in AWE.every seconds.
// THE BUDGET: the men a toss kills are unchanged; how many of them are DRAWN in the air is cut to BUDGET.notional of the real number,
// and at most BUDGET.perUnit airborne per tossing unit, so the airborne crowd grows with the number of winged (and tossing) units on
// the field and never with the size of one fight. The numbers are set from tools/v1243_harness.mjs's measured paint cost.
// Knobs: setSkyRuns(false), setTossAwe(false), setTossBudget(null) = 12.42.

import { isFlyingUnit } from './mounttraits.js';

export const MARK = 'V1243_SKY_RUNS';
let RUNS_ON = true, AWE_ON = true;
export function setSkyRuns(v) { RUNS_ON = !!v; return RUNS_ON; }
export function skyRunsOn() { return RUNS_ON; }
export function setTossAwe(v) { AWE_ON = !!v; return AWE_ON; }
export function tossAweOn() { return AWE_ON; }

export const RUN = Object.freeze({
  minSkill: 40, chooseSkill: 60,
  over: 3.4,            // field units: over the prey = the talons' reach (skyfight.GRAB_REACH); a charge holds 3.17-3.22 off in melee (measured)
  dwell: 2.4,           // seconds over one prey before the pass pulls through
  pull: 8, wheel: 0.7, pullFor: 2.2, reached: 1.5,
  standoff: 6,          // a skilled wing does not stoop on braced points: it holds this far off (the square stays formed, and slow)
  large: 7,             // companies on the field, both sides, that make a battle large (a host field fields 8-9; a simple fight a handful)
  rallyEvery: 9, rallyAt: 0.5, rallyReach: 4.5, rallyFor: 6, rallyGain: [0.06, 0.14],
});
export const AWE = Object.freeze({ sight: 10, struggling: 0.6, lift: [0.01, 0.06], shake: [0.005, 0.04], every: 1.5 });
let BUDGET = { notional: 0.5, perUnit: 6 };
export function tossBudget() { return BUDGET; }
/** Set the drawn-toss budget ({ notional, perUnit }); null restores 12.42 (every man within each attack's own cap is drawn). */
export function setTossBudget(b) { BUDGET = b ? { notional: +b.notional || 0.5, perUnit: Math.max(1, b.perUnit | 0) } : null; return BUDGET; }

const alive = (u) => !!(u && u.men > 0 && !u.broken && !u.withdrawn && u.order !== 'rout');
const nerveOf = (u) => (u && u.morale != null ? u.morale : 1);
function rnd(bf, a, b) { const r = (bf && typeof bf.rand === 'function') ? bf.rand() : Math.random(); return a + (b - a) * r; }
const sideUnits = (bf, side) => (side === 'left' ? bf.left : bf.right) || [];
const foeUnits = (bf, side) => (side === 'left' ? bf.right : bf.left) || [];
export function skillOf(bf, side) { const s = side === 'left' ? bf.tacticsA : bf.tacticsB; return s == null ? 45 : s; }
function ledger(bf) { return bf._skyRuns || (bf._skyRuns = { runs: 0, retargets: 0, rallies: 0, lifted: 0, aweLift: 0, aweShake: 0, shownCut: 0 }); }

/** Is this target pointless now? Dead, broken, withdrawn, routing, or not on the other side's roster any more. */
export function obsolete(bf, u, t) { return !t || !alive(t) || !foeUnits(bf, u.side).includes(t); }

/** How much a pass on `f` is worth to wing `u`: a shaken company, shooters, a company its friends are fighting; a braced hedge shunned. */
export function preyScore(bf, u, f) {
  const d = Math.hypot(f.ax - u.ax, f.az - u.az);
  const soft = f.fig && (f.fig.ranged || f.fig.shot) ? 1.4 : 1;
  const braced = isBraced(f) ? 0.05 : 1;
  const help = f.inCombat ? 1.3 : 1;
  return (soft * braced * help * (1.6 - Math.min(1, nerveOf(f)))) / (4 + d);
}
export function choosePrey(bf, u, skill) {
  const foes = foeUnits(bf, u.side).filter((f) => alive(f) && !isFlyingUnit(f));
  if (!foes.length) return null;
  let b = null, bs = -Infinity;
  for (const f of foes) {
    const s = skill >= RUN.chooseSkill ? preyScore(bf, u, f) : -Math.hypot(f.ax - u.ax, f.az - u.az);
    if (s > bs) { bs = s; b = f; }
  }
  return b;
}
/** A hedge of points: a square, or a company drawn up as one. */
export function isBraced(f) { return !!(f && (f.square || (f.fig && (f.fig.square || f.fig.form === 3)))); }
function go(u, x, z, then, until) { u.order = 'move'; u.targetUnit = null; u.thenAttack = then || null; u.targetX = x; u.targetZ = z; u._aiUntil = until; u.pace = 'run'; }
/** A charging run: the wing attacks its prey at the run (the charge's own shock, and a run-up for a mount that overruns). MEASURED:
 *  passes flown as 'move' orders went at a march (top pace 2.5 field units a second against 5.0 attacking), so the Hippocampus never
 *  built its overrun's run-up (v1229 gate 6: 0 overruns). */
function charge(u, prey, until) { u.order = 'attack'; u.targetUnit = prey; u.thenAttack = null; u._aiUntil = until; u.pace = 'run'; }

/** One think for a side's wings, on the field's decision clock after tactics. Returns the orders given. */
export function steer(bf, side, now) {
  if (!RUNS_ON || !bf || bf.resolved) return 0;
  const skill = skillOf(bf, side), large = ((bf.left || []).length + (bf.right || []).length) >= RUN.large, L = ledger(bf);
  let issued = 0;
  for (const u of sideUnits(bf, side)) {
    if (!alive(u) || !isFlyingUnit(u) || u._playerOrder || u._siegeSteer || u._skySteer) { if (u) { u._skyRun = false; u._noStoopBraced = false; } continue; }
    const r = u._run || (u._run = { mode: 'seek', on: null, since: now, rallyAt: -1e9, from: 0 });
    // a winged commander in a large battle rides to its most shaken company and lifts it
    if (u.isCommander && large && r.mode !== 'rally' && now - r.rallyAt >= RUN.rallyEvery) {
      const weak = sideUnits(bf, side).filter((f) => f !== u && alive(f) && !isFlyingUnit(f) && nerveOf(f) < RUN.rallyAt).sort((a, b) => nerveOf(a) - nerveOf(b))[0];
      if (weak) { r.mode = 'rally'; r.on = weak; r.since = now; u._skyRun = true; go(u, weak.ax, weak.az, null, now + 1); issued++; continue; }
    }
    if (r.mode === 'rally') {
      const w = r.on;
      if (!alive(w) || now - r.since > RUN.rallyFor) { r.mode = 'seek'; r.rallyAt = now; continue; }
      go(u, w.ax, w.az, null, now + 1);
      if (Math.hypot(w.ax - u.ax, w.az - u.az) <= RUN.rallyReach) {
        for (const f of sideUnits(bf, side)) {
          if (f === u || !alive(f) || Math.hypot(f.ax - u.ax, f.az - u.az) > RUN.rallyReach) continue;
          f.morale = Math.min(1.2, nerveOf(f) + rnd(bf, RUN.rallyGain[0], RUN.rallyGain[1])); L.lifted++;
        }
        L.rallies++; r.mode = 'seek'; r.rallyAt = now;
      }
      continue;
    }
    if (skill < RUN.minSkill) {   // a plain wing keeps what tactics gives it, but never a pointless target
      u._skyRun = false; u._noStoopBraced = false;
      const t = u.targetUnit || u.thenAttack;
      if (t && obsolete(bf, u, t)) { const p = choosePrey(bf, u, 0); u.targetUnit = null; u.thenAttack = null; if (p) { u.order = 'attack'; u.targetUnit = p; } L.retargets++; issued++; }
      continue;
    }
    u._skyRun = true;   // tactics leaves this wing to its runs
    u._noStoopBraced = skill >= RUN.chooseSkill;   // skyfight.tickGrab: a skilled wing does not stoop on braced points
    if (r.on && obsolete(bf, u, r.on)) { r.on = null; r.mode = 'seek'; L.retargets++; }
    if (r.mode === 'seek') {
      if (!r.on || skill >= RUN.chooseSkill) r.on = choosePrey(bf, u, skill) || r.on;
      if (!r.on) continue;
      if (u._noStoopBraced && isBraced(r.on)) {   // nothing but hedges: hold off, threatening, until one opens
        const a = Math.atan2(u.az - r.on.az, u.ax - r.on.ax) || 0;
        go(u, r.on.ax + Math.cos(a) * RUN.standoff, r.on.az + Math.sin(a) * RUN.standoff, null, now + 1); issued++; L.standoffs = (L.standoffs | 0) + 1;
        continue;
      }
      charge(u, r.on, now + 1); issued++;
      if (Math.hypot(r.on.ax - u.ax, r.on.az - u.az) <= RUN.over) { r.mode = 'over'; r.since = now; r.from = Math.atan2(r.on.az - u.az, r.on.ax - u.ax) || 0; }
    } else if (r.mode === 'over') {
      charge(u, r.on, now + 1);
      const struck = u._grabAt != null && u._grabAt >= r.since;
      if (struck || now - r.since >= RUN.dwell) {   // pull through and wheel, so the next pass comes in from a new side
        const ang = r.from + (r.flip ? -RUN.wheel : RUN.wheel); r.flip = !r.flip;
        const px = Math.max(-23, Math.min(23, r.on.ax + Math.cos(ang) * RUN.pull)), pz = r.on.az + Math.sin(ang) * RUN.pull;
        r.mode = 'pull'; r.since = now; r.px = px; r.pz = pz; go(u, px, pz, null, now + RUN.pullFor); L.runs++; issued++;
      }
    } else if (r.mode === 'pull') {
      if (Math.hypot(r.px - u.ax, r.pz - u.az) <= RUN.reached || now - r.since >= RUN.pullFor) { r.mode = 'seek'; r.since = now; }
      else go(u, r.px, r.pz, null, now + 1);
    }
  }
  return issued;
}

/** A toss seen: the tosser's struggling friends take heart, the victim's other companies lose nerve, each by its own random amount. */
export function onToss(bf, tosser, victim, now) {
  if (!AWE_ON || !bf || !tosser || !victim) return 0;
  const L = ledger(bf);
  let n = 0;
  for (const f of (bf.left || []).concat(bf.right || [])) {
    if (!alive(f) || f === victim || f === tosser) continue;
    if (Math.hypot(f.ax - victim.ax, f.az - victim.az) > AWE.sight) continue;
    if (f._aweAt != null && now - f._aweAt < AWE.every) continue;
    if (f.side === tosser.side) {
      const struggling = nerveOf(f) < AWE.struggling || (f.men0 > 0 && f.men / f.men0 < AWE.struggling);
      if (!struggling) continue;
      f.morale = Math.min(1.2, nerveOf(f) + rnd(bf, AWE.lift[0], AWE.lift[1])); f._aweAt = now; L.aweLift++; n++;
    } else if (f.side === victim.side) {
      f.morale = Math.max(0.05, nerveOf(f) - rnd(bf, AWE.shake[0], AWE.shake[1])); f._aweAt = now; L.aweShake++; n++;
    }
  }
  return n;
}

/** How many of `real` thrown men to DRAW for one tossing unit with `up` already in the air (the dead are the same either way). */
export function shownFor(bf, real, up = 0) {
  if (!BUDGET || !(real > 0)) return real;
  const want = Math.max(1, Math.ceil(real * BUDGET.notional));
  const n = Math.max(0, Math.min(want, BUDGET.perUnit - up));
  if (bf) ledger(bf).shownCut += Math.max(0, real - n);
  return n;
}

export function selfCheck() {
  const p = [];
  const mk = (side, i, x, z, o = {}) => Object.assign({ side, i, ax: x, az: z, men: 100, men0: 100, morale: 1 }, o);
  const t = mk('right', 1, 0, 0), u = mk('left', 2, 0, -5);
  const bf = { left: [u], right: [t] };
  if (obsolete(bf, u, t)) p.push('a living foe is not obsolete');
  t.broken = true; if (!obsolete(bf, u, t)) p.push('a broken foe is obsolete'); t.broken = false;
  if (!obsolete(bf, u, mk('right', 9, 0, 0))) p.push('a foe off the roster is obsolete');
  const hedge = mk('right', 3, 0, 1, { square: true }), soft = mk('right', 4, 0, 1, { fig: { ranged: true }, morale: 0.4 });
  if (!(preyScore(bf, u, soft) > preyScore(bf, u, hedge))) p.push('a skilled wing prefers shaken shooters to a hedge');
  const f1 = mk('left', 5, 1, 1, { morale: 0.3 }), f2 = mk('left', 6, 1, 1, { morale: 0.9 }), v2 = mk('right', 7, 2, 1);
  const bf2 = { left: [u, f1, f2], right: [t, v2], rand: () => 0.5 };
  const n = onToss(bf2, u, t, 10);
  if (!(n === 2 && f1.morale > 0.3 && f2.morale === 0.9 && v2.morale < 1)) p.push(`awe: the struggling friend lifts, the steady one does not, the victim's neighbour shakes (n ${n})`);
  if (onToss(bf2, u, t, 10.5) !== 0) p.push('awe is not rate-limited');
  if (shownFor(null, 20, 0) !== 6 || shownFor(null, 4, 0) !== 2 || shownFor(null, 20, 6) !== 0) p.push('shownFor budget');
  const B = tossBudget(); setTossBudget(null); const off = shownFor(null, 20, 0) === 20; setTossBudget(B);
  setSkyRuns(false); const offR = steer({ left: [u], right: [t] }, 'left', 0) === 0; setSkyRuns(true);
  setTossAwe(false); const offA = onToss(bf2, u, t, 99) === 0; setTossAwe(true);
  if (!off || !offR || !offA) p.push('a knob does not restore 12.42');
  return p;
}
