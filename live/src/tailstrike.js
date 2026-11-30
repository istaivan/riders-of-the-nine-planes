// tailstrike.js - V1235_TAIL_STRIKE: the tail slap and the tail sweep, where a mount's own lore gives one.
//
// Douglas, 2026-11-16: "add prehensile procedural Tails to the flying creatures and any other monster that would have a Tail Attack,
// and then some AI governing that and the same toss mechanisms ... where their species directly is supposed to have it based on our
// Lore"; 2026-11-17 (multiple choice): "drakes slap, wyrms slap and sweep".
//
// The lore (our own names none; the SRD rules, confirmed 2026-11-16 - the 12.35 handoff section 2.1):
//   - SRD 3.5 true dragon: a TAIL SLAP from Large size (a secondary attack, at -5); a TAIL SWEEP from Gargantuan - a half circle
//     behind the dragon that strikes every creature in it.
//   - SRD 3.5 salamander: a TAIL SLAP.
//   - The manticore's tail attack is its spike volley (V1234_TAIL_SPIKES); the SRD gives it no slap, so it gains none here.
//   - The wyvern's sting: we field no wyvern (the sting stays on the shelf for later games).
// Ours: the four drakes (Scoria War-, Tariff, Escrow, Clockwork) and the Magma Salamander slap; the three wyrms (Consignment, Writ,
// Fired: Gargantuan by the lore stature rule, Douglas confirmed) slap AND sweep.
//
// When: on the field's tick, a tailed wing alive and not routed or withdrawing strikes every RELOAD seconds -
//   a SWEEP (wyrms) when any foe stands within the sweep's reach in the half circle BEHIND it (more than 90 deg off its heading);
//   else a SLAP at the nearest foe within the slap's reach in its REAR ARC (more than 100 deg off), or, locked in melee, at the foe
//   it is pressed against (a slap at the press).
// The bite is ONE rule with the melee: a second of the wing's own melee exchange against that foe (battlefield hands its own
// per-second rate in, with every melee factor), times SLAP_SHARE (0.5: the SRD's secondary attack at -5) or SWEEP_SHARE (0.8, split
// across every foe in the half circle by their men).
// The toss: the men a tail kills are thrown, through the field's one tossed-men record (bf.tossed, the shape the Roc's grab writes:
// a levy mass's men fly as clumps) and its one painter (beastfx.paintTossed). A sweep's victims flinch, as a grab's do.
// The pose the body shows: u._tailAt / u._tailMode / u._tailSide (read by the drawn tail's frame choice).

import { mountEntryOf } from './mounttraits.js';
import { isMass, menPerFigure } from './mass.js';   // the levy mass: a crowd's men are thrown as clumps
import { monsterTailOf } from './dragons.js';   // V1246_TAIL_FIELD - T4 fielded tail-slappers (dragons, wyrms, drakes, wyverns, amphipteres, salamanders)
import { TAIL_POSES } from '../polyasset/forms/bodykit.js';   // V1246_MONSTER_TAILS

export const MARK = 'V1235_TAIL_STRIKE';

export const TAILED = Object.freeze({
  wardrake: 'slap', tariff: 'slap', escrowdrake: 'slap', clockdrake: 'slap', salamander: 'slap',
  consignment: 'sweep', writwyrm: 'sweep', firedwyrm: 'sweep',
});

export const TAIL = Object.freeze({
  slapReach: 1.2,        // contacts (x the field's contact), from the wing's centre
  sweepReach: 1.6,       // contacts: a Gargantuan's tail is longer
  stingReach: 1.4,       // V1246_TAIL_FIELD - SRD wyvern 10 ft barbed tail sting reach
  rearArc: 100,          // deg off the heading: a slap at a foe behind or on the flank's rear
  sweepArc: 90,          // deg off the heading: the half circle behind
  slapReload: 3.0,       // s
  sweepReload: 5.0,      // s
  stingReload: 3.5,      // V1246_TAIL_FIELD - s between wyvern tail stings
  slapShare: 0.5,        // of a second of the wing's own melee exchange (the SRD's secondary attack, -5)
  sweepShare: 0.8,       // the same, split across the half circle by men
  stingShare: 0.65,      // V1246_TAIL_FIELD - SRD wyvern venomous sting bite
  stingVenom: 1.5,       // s venom slow/flinch on stung company
  slapThrow: 3.0,        // man-lengths a slapped man is thrown
  sweepThrow: 5.0,       // man-lengths a swept man is thrown
  shownCap: 12,          // tossed figures in the air per tailed wing at once (the grab's cap is 12 as well)
  flinch: 0.8,           // s a swept company flinches
  pose: 0.6,             // s the strike's pose plays
});

let ON = true;
/** The knob: off = 12.34 (no tail strikes). */
export function setTailStrike(v) { ON = !!v; return ON; }
export function tailStrikeOn() { return ON; }
// V1236_SWEEP_TURN - the knob (off = 12.35: the sweep only at foes already behind) and the flank's arc
export const PIVOT_ARC = 45;   // deg off the heading: a foe this far round, pressing the wyrm, is swept by a swing of the tail
let TURN = true;
export function setSweepTurn(v) { TURN = !!v; return TURN; }
export function sweepTurnOn() { return TURN; }
// V1236_TAIL_WEAPON - a sweep strikes the whole half circle behind: two seconds of the wing's melee, split across it (12.35: 0.8)
export const SWEEP_WEAPON = 2.0;
let WEAPON = true;
export function setTailWeapon(v) { WEAPON = !!v; return WEAPON; }
export function sweepShareNow() { return WEAPON ? SWEEP_WEAPON : TAIL.sweepShare; }
// V1246_TAIL_FIELD (T4) - fielded SRD tail-slappers & wyvern stingers on the monster stage (off = 12.45: mounts only)
let MONSTER_TAIL = true;
export function setMonsterTail(v) { MONSTER_TAIL = !!v; return MONSTER_TAIL; }
export function monsterTailOn() { return MONSTER_TAIL; }

/** 'slap' | 'sweep' | 'sting' | null - the tail attack this mount or fielded plane monster carries by its lore. */
export function tailOf(u) {
  if (!ON || !u) return null;
  const e = mountEntryOf(u);
  if (e) return TAILED[e.id] || null;
  return MONSTER_TAIL ? monsterTailOf(u) : null;
}

const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const alive = (f) => f && f.men > 0 && !f.broken && !f.withdrawn;
/** Degrees between the wing's heading and the way to the foe (0 = dead ahead, 180 = dead behind). */
export function offHeading(u, f) {
  return Math.abs(wrap(Math.atan2(f.ax - u.ax, f.az - u.az) - (u.heading || 0))) * 180 / Math.PI;
}

/** What this wing's tail would strike now, without striking: { mode, foes } or null. */
export function strikeOf(bf, u, now) {
  const kind = tailOf(u);
  if (!kind || !bf || !alive(u) || u.order === 'rout' || u.order === 'withdraw') return null;
  const contact = (bf.g && bf.g.contact) || 2.6;
  const foes = ((u.side === 'left' ? bf.right : bf.left) || []).filter(alive);
  if (kind === 'sweep' && (u._sweepAt == null || now - u._sweepAt >= TAIL.sweepReload)) {
    const behind = foes.filter((f) => Math.hypot(f.ax - u.ax, f.az - u.az) <= TAIL.sweepReach * contact + 0.6 && offHeading(u, f) > TAIL.sweepArc);
    if (behind.length) return { mode: 'sweep', foes: behind };
    if (TURN) {   // V1236_SWEEP_TURN - pressed on a flank: swing so the pressing foes are behind, and sweep
      const reach = TAIL.sweepReach * contact + 0.6;
      const flank = foes.filter((f) => Math.hypot(f.ax - u.ax, f.az - u.az) <= reach && offHeading(u, f) > PIVOT_ARC && (u.inCombat || f.combatTarget === u));
      if (flank.length) {
        let sx = 0, sz = 0, sm = 0;
        for (const f of flank) { const m = Math.max(1, f.men); sx += f.ax * m; sz += f.az * m; sm += m; }
        const pivot = wrap(Math.atan2(sx / sm - u.ax, sz / sm - u.az) + Math.PI);
        const turned = { ax: u.ax, az: u.az, heading: pivot };
        const swept = foes.filter((f) => Math.hypot(f.ax - u.ax, f.az - u.az) <= reach && offHeading(turned, f) > TAIL.sweepArc);
        if (swept.length) return { mode: 'sweep', foes: swept, pivot };
      }
    }
  }
  if (kind === 'sting') {   // V1246_TAIL_FIELD - SRD wyvern venomous tail sting
    if (u._stingAt != null && now - u._stingAt < TAIL.stingReload) return null;
    let best = null, bd = Infinity;
    for (const f of foes) {
      const d = Math.hypot(f.ax - u.ax, f.az - u.az);
      if (d <= TAIL.stingReach * contact + 0.6 && offHeading(u, f) > TAIL.rearArc && d < bd) { bd = d; best = f; }
    }
    if (!best && u.inCombat && alive(u.combatTarget)) best = u.combatTarget;
    return best ? { mode: 'sting', foes: [best] } : null;
  }
  // V1235_TAIL_RELOAD - a sweep is a strike too, so the slap waits out its reload after either
  if ((u._slapAt != null && now - u._slapAt < TAIL.slapReload) || (u._sweepAt != null && now - u._sweepAt < TAIL.slapReload)) return null;
  let best = null, bd = Infinity;
  for (const f of foes) {
    const d = Math.hypot(f.ax - u.ax, f.az - u.az);
    if (d <= TAIL.slapReach * contact + 0.6 && offHeading(u, f) > TAIL.rearArc && d < bd) { bd = d; best = f; }
  }
  if (!best && u.inCombat && alive(u.combatTarget)) best = u.combatTarget;   // a slap at the press
  return best ? { mode: 'slap', foes: [best] } : null;
}

function throwMen(bf, u, f, n, laid, dist, now) {
  bf.tossed = bf.tossed || [];
  const up = bf.tossed.filter((p) => p && p.tail === u.i && p.side === f.side && !p.landed).length;
  const room = Math.max(0, TAIL.shownCap - up);
  const crowd = isMass(f);   // a levy of thousands: its men fly as clumps, as at the Roc's grab
  const per = crowd ? Math.max(1, menPerFigure(f)) : 1;
  const shown = Math.min(room, crowd ? Math.ceil(n / per) : n);
  const clump = crowd && shown > 0 ? Math.max(1, Math.round(n / shown)) : 1;
  for (let i = 0; i < shown; i++) {
    const c = laid[i] || null;
    const sx = c ? c.x : f.ax + ((i % 5) - 2) * 0.4, sz = c ? c.z : f.az + ((i % 3) - 1) * 0.3;
    if (!Number.isFinite(sx) || !Number.isFinite(sz)) continue;
    let ang = Math.atan2(sz - u.az, sx - u.ax);   // away from the tail's root (the wing)
    if (!Number.isFinite(ang)) ang = 0;
    ang += ((i % 5) - 2) * 0.15;
    const T = 1.6, vy = 9.2 * T * 0.5;           // beastfx's field gravity; apogee G T^2 / 8 = 2.9 man-lengths
    const x1 = sx + Math.cos(ang) * dist, z1 = sz + Math.sin(ang) * dist;
    bf.tossed.push({ beast: null, tail: u.i, side: f.side, unit: f.i, ink: c ? c.ink : (f.side === 'left' ? '#6d3326' : '#3f4b5c'),
      x0: sx, z0: sz, x1, z1, born: now, T, vy, gore: false, tumbles: 2, landed: false, corpse: c, grab: 'tail', clump });
    if (c) { c.born = now + T; c.x = x1; c.z = z1; }   // the fall frames play where he lands, when he lands
  }
  if (bf.tossed.length > 160) bf.tossed.splice(0, bf.tossed.length - 160);
  return shown;
}

/**
 * The field's tick. H = { kill(u, n) (battlefield's killMarks with its carry: returns nothing), perSecond(a, f) (a second of a's melee
 * exchange against f, every melee factor in), say(key, text) }. Returns the number of strikes this step.
 */
export function tick(bf, step, H) {
  if (!ON || !bf || !bf.units || !H || typeof H.kill !== 'function' || typeof H.perSecond !== 'function') return 0;
  const now = bf.tacticalTime || 0;
  let struck = 0;
  for (const u of bf.units) {
    if (!tailOf(u)) continue;
    const s = strikeOf(bf, u, now);
    if (!s) continue;
    if (s.pivot != null) { u.heading = s.pivot; u._pivotAt = now; }   // V1236_SWEEP_TURN - the swing; the field turns it back
    const led = bf.tailLedger || (bf.tailLedger = { slaps: 0, sweeps: 0, killed: 0, tossed: 0, hits: 0 });
    const menAll = s.foes.reduce((a, f) => a + Math.max(1, f.men), 0);
    let killed = 0;
    for (const f of s.foes) {
      const share = s.mode === 'sweep' ? sweepShareNow() * Math.max(1, f.men) / menAll : (s.mode === 'sting' ? TAIL.stingShare : TAIL.slapShare);   // V1236_TAIL_WEAPON / V1246_TAIL_FIELD
      const want = Math.max(0, share * H.perSecond(u, f));
      const menBefore = f.men;
      const before = bf.corpses ? bf.corpses.length : 0;
      if (want > 0) H.kill(f, want);
      const k = Math.max(0, menBefore - f.men);
      killed += k; led.hits++;
      if (k > 0 && s.mode !== 'sting') {
        const laid = bf.corpses ? bf.corpses.slice(before) : [];
        led.tossed += throwMen(bf, u, f, Math.max(1, Math.round(k)), laid, s.mode === 'sweep' ? TAIL.sweepThrow : TAIL.slapThrow, now);
      }
      if (s.mode === 'sweep') f._flinchUntil = Math.max(f._flinchUntil || 0, now + TAIL.flinch);
      else if (s.mode === 'sting') { f._flinchUntil = Math.max(f._flinchUntil || 0, now + TAIL.stingVenom); f.slowUntil = Math.max(f.slowUntil || 0, now + TAIL.stingVenom); }
    }
    if (s.mode === 'sweep') { u._sweepAt = now; led.sweeps++; if (s.pivot != null) led.pivots = (led.pivots | 0) + 1; }
    else if (s.mode === 'sting') { u._stingAt = now; led.stings = (led.stings | 0) + 1; }
    else { u._slapAt = now; led.slaps++; }
    led.killed += killed;
    const f0 = s.foes[0];
    u._tailAt = now; u._tailMode = s.mode;
    u._tailSide = wrap(Math.atan2(f0.ax - u.ax, f0.az - u.az) - (u.heading || 0)) >= 0 ? 1 : -1;
    (u._tailLog || (u._tailLog = [])).push({ t: now, mode: s.mode, foes: s.foes.length, killed, off: Math.round(offHeading(u, f0)), press: !!u.inCombat });
    if (typeof H.say === 'function') H.say('tail:' + s.mode, s.mode === 'sweep' ? 'A wyrm\'s tail sweeps the ranks behind it and throws men into the air.' : (s.mode === 'sting' ? 'A wyvern\'s barbed tail snaps forward and stings the ranks.' : 'A drake\'s tail lashes round and flings men from the ranks.'));
    struck++;
  }
  return struck;
}

/** The pose a drawn tail shows now: 'rest' | 'lash' | 'sweep' (with phase 0..1) | 'slapL' | 'slapR'. */
export function poseOf(u, now) {
  if (!tailOf(u)) return null;
  const age = u && u._tailAt != null ? now - u._tailAt : Infinity;
  if (age >= 0 && age < TAIL.pose) {
    if (u._tailMode === 'sweep') return { name: 'sweep', phase: age / TAIL.pose };
    if (u._tailMode === 'sting') return { name: 'snap', phase: age / TAIL.pose };
    return { name: u._tailSide > 0 ? 'slapR' : 'slapL', phase: age / TAIL.pose };
  }
  const moving = Math.hypot(u.vx || 0, u.vz || 0) > 0.2 || u.order === 'attack' || u.order === 'move';
  return { name: moving ? 'lash' : 'rest', phase: ((now * 0.8) % 1 + 1) % 1 };
}

/** V1246_MONSTER_TAILS - map poseOf() directly to bodykit TAIL_POSES for fieldmounts and monsterstage. */
export function kitPoseOf(u, now) {
  const shown = poseOf(u, now);
  if (!shown || !TAIL_POSES) return null;
  if (shown.name === 'sweep') return Object.assign({ name: 'sweep' }, TAIL_POSES.sweep, { phase: shown.phase });
  if (shown.name === 'snap') return Object.assign({ name: 'snap' }, TAIL_POSES.snap);
  if (shown.name === 'slapL') return Object.assign({ name: 'slapL' }, TAIL_POSES.lashL);
  if (shown.name === 'slapR') return Object.assign({ name: 'slapR' }, TAIL_POSES.lashR);
  if (shown.name === 'lash') return Object.assign({ name: 'lash' }, TAIL_POSES.rest, { wave: shown.phase, amp: 14 });
  return Object.assign({ name: 'rest' }, TAIL_POSES.rest);
}

export function selfCheck() {
  const p = [];
  if (Object.keys(TAILED).length !== 8) p.push('TAILED should hold the four drakes, the salamander and the three wyrms');
  if (TAILED.marque) p.push('the manticore\'s tail attack is its spikes; the SRD gives it no slap');
  const drake = { mount: 'wardrake', side: 'left', i: 1, men: 100, men0: 100, ax: 0, az: 0, heading: 0 };
  const wyrm = { mount: 'writwyrm', side: 'left', i: 2, men: 100, men0: 100, ax: 0, az: 0, heading: 0 };
  if (tailOf(drake) !== 'slap' || tailOf(wyrm) !== 'sweep' || tailOf({ mount: 'courser' }) !== null || tailOf({ mount: 'marque' }) !== null) p.push('tailOf: drake slap, wyrm sweep, courser and marque none');
  const behind = { side: 'right', i: 3, men: 200, men0: 200, ax: 0, az: -3 }, ahead = { side: 'right', i: 4, men: 200, men0: 200, ax: 0, az: 3 };
  const bf = { g: { contact: 2.6 }, units: [drake, wyrm, behind, ahead], left: [drake, wyrm], right: [behind, ahead], tacticalTime: 10 };
  const sd = strikeOf(bf, drake, 10), sw = strikeOf(bf, wyrm, 10);
  if (!sd || sd.mode !== 'slap' || sd.foes[0] !== behind) p.push('a drake slaps the foe behind it, not the one ahead');
  if (!sw || sw.mode !== 'sweep' || sw.foes.length !== 1 || sw.foes[0] !== behind) p.push('a wyrm sweeps the half circle behind it');
  const onlyAhead = { g: { contact: 2.6 }, units: [drake, ahead], left: [drake], right: [ahead], tacticalTime: 10 };
  if (strikeOf(onlyAhead, drake, 10)) p.push('a drake with a foe only ahead and no melee slapped');
  let n = 0; const H = { kill: (f, k) => { f.men -= k; n += k; }, perSecond: () => 10, say: () => {} };
  const s1 = tick(bf, 0.05, H), s2 = tick(bf, 0.05, H);
  if (s1 !== 2 || s2 !== 0 || !(n > 0) || !(behind.men < 200) || ahead.men !== 200) p.push(`tick: ${s1}/${s2} strikes, ${n} killed (want 2 then 0 on reload; only the foe behind hurt)`);
  {   // V1236_SWEEP_TURN - a wyrm pressed at 60 deg swings and sweeps; with the knob off it does not sweep
    const w2 = { mount: 'writwyrm', side: 'left', i: 5, men: 100, men0: 100, ax: 0, az: 0, heading: 0, inCombat: true };
    const fl = { side: 'right', i: 6, men: 200, men0: 200, ax: 2.6, az: 1.5 };   // about 60 deg off the heading, within the reach
    const bf2 = { g: { contact: 2.6 }, units: [w2, fl], left: [w2], right: [fl], tacticalTime: 20 };
    const sv = strikeOf(bf2, w2, 20);
    setSweepTurn(false); const so = strikeOf(bf2, w2, 20); setSweepTurn(true);
    if (!sv || sv.mode !== 'sweep' || sv.pivot == null || sv.foes[0] !== fl || (so && so.mode === 'sweep')) p.push(`V1236_SWEEP_TURN: pressed at 60 deg ${JSON.stringify(sv && { mode: sv.mode, pivot: sv.pivot })}; knob off ${so && so.mode}`);
  }
  setTailStrike(false); const off = tailOf(drake); setTailStrike(true);
  if (off !== null) p.push('setTailStrike(false) did not silence the tail');
  return p;
}
