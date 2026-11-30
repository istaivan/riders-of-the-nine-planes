// ============================================================================
// SKYTERROR - V1230_SKY_TERROR (Riders 12.30, Claude Opus 5.5). A roc wing over a levy mass is a terror, and the crowd shows it.
//
// Douglas, 2026-11-16 (multiple choice after 12.29): flying beasts against a peasant mass are "A terror weapon", shown "All three, by
// nerve: steady levies go to ground, shaken ones scatter, broken ones spread panic". 12.29's first cut (V1229_SKY_MASS) carried off
// clumps, but a 3,000 levy under a roc wing broke at 17.3 s against 18.2 s without it - barely sooner.
//
// When the talons seize a clump from a levy MASS (skyfight.tickGrab), the crowd answers by its NERVE at that moment (its morale after
// the blow):
//   STEADY   (morale >= 0.6)  GOES TO GROUND under the shadow: the men throw themselves flat for GROUND.hold seconds - they slow (the
//                             field's own slow), they lose GROUND.morale, they strike back at half (fieldcraft.meleeFactor reads _groundUntil), and
//                             the next stoop on a company lying flat takes GROUND.prey times the men.
//   SHAKEN   (0.3 .. 0.6)     SCATTERS from the shadow: it is pushed away from the flyer (SCATTER.push man-lengths over its hold), its
//                             ranks open (the field's own disorderUntil: men out of rank are struck x1.3), and it loses SCATTER.morale.
//   BREAKING (< 0.3)          SPREADS PANIC: every company of its side within PANIC.reach loses PANIC.morale and flinches, and the
//                             company itself PANIC.self more.
// Each layer has its own knob (measured on its own: _out/claude-v1230/probe_terror.mjs); setSkyTerror(false) = 12.29.
// PURE: no imports (skyfight hands in the flinch).
// ============================================================================
export const MARK = 'V1230_SKY_TERROR';
let ON = true;
const LAYER = { ground: true, scatter: true, panic: true };
export function setSkyTerror(v) { ON = !!v; return ON; }
export function skyTerrorOn() { return ON; }
/** One layer on or off ('ground' | 'scatter' | 'panic'). */
export function setTerrorLayer(name, v) { if (name in LAYER) LAYER[name] = !!v; return Object.assign({}, LAYER); }

export const STEADY_FROM = 0.6, SHAKEN_FROM = 0.3;
export const GROUND = Object.freeze({ hold: 3.0, prey: 1.6, strike: 0.5, morale: 0.04 });   // MEASURED (probe_terror.mjs): pinned in place, a flat crowd stalled the fight - it is slowed, not pinned
export const SCATTER = Object.freeze({ hold: 3.0, push: 0, morale: 0.08, open: 1.3 });   // MEASURED: any carry (3.0, 0.4) took it out of the next stoop   // MEASURED: pushed 3 man-lengths it ran out of the talons' reach and broke LATER (23.0 s against 17.3 s)
export const PANIC = Object.freeze({ reach: 9, morale: 0.08, self: 0.06, flinch: 1.5 });
// V1232_SCATTER_DRAWN + V1232_CLUMP_LANDING
export const CLUMP = Object.freeze({ reach: 2.5, morale: 0.006, cap: 0.04, flinch: 0.7 });
let SCATTER_DRAWN = true, CLUMP_LANDING = true;
export function setScatterDrawn(v) { SCATTER_DRAWN = !!v; return SCATTER_DRAWN; }
export function setClumpLanding(v) { CLUMP_LANDING = !!v; return CLUMP_LANDING; }
const FLOOR = -0.3;

/** The state a company is in under the shadow: 'ground' | 'scatter' | 'panic' | null. */
export function stateOf(u, now) { return u && u._terror && (u._terrorUntil || 0) > now ? u._terror : null; }
/** The men a stoop takes from this company, scaled: a company lying flat is prey. */
export function preyOf(u, now) { return ON && LAYER.ground && (u && (u._groundUntil || 0) > now) ? GROUND.prey : 1; }
/** Fieldcraft's melee factor on a defender whose ranks the shadow split open: the gaps are struck x SCATTER.open. */
export function openOf(u, now) { return ON && LAYER.scatter && (u && (u._openUntil || 0) > now) ? SCATTER.open : 1; }
/** Fieldcraft's melee factor for an attacker lying flat (V1230_SKY_TERROR): men on their faces do not fight. */
export function strikeOf(u, now) { return ON && (u && (u._groundUntil || 0) > now) ? GROUND.strike : 1; }

function nerve(u, hit) { if (u && u.morale != null && u.morale > FLOOR) u.morale = Math.max(FLOOR, u.morale - hit); }
function ledger(bf) { if (!bf.skyTerror) bf.skyTerror = { ground: 0, scatter: 0, panic: 0, panicked: 0 }; return bf.skyTerror; }

/**
 * After a grab on a levy mass: the crowd answers by its nerve. bf, the flyer, the company seized from, now, say (the field's log),
 * flinch(u, until) (skyfight's). Returns the layer that answered, or null.
 */
export function onGrab(bf, flyer, tgt, now, say = () => {}, flinch = null) {
  if (!ON || !bf || !tgt || tgt.men <= 0) return null;
  const m = tgt.morale != null ? tgt.morale : 1;
  const led = ledger(bf);
  if (m >= STEADY_FROM) {
    if (!LAYER.ground) return null;
    tgt._terror = 'ground'; tgt._terrorUntil = now + GROUND.hold; tgt._groundUntil = now + GROUND.hold;
    tgt.slowUntil = Math.max(tgt.slowUntil || 0, now + GROUND.hold);
    nerve(tgt, GROUND.morale);
    led.ground++;
    say('sky:terror:ground', 'The levy throws itself flat beneath the shadow of the wings; it will not rise to fight while they wheel overhead.');
    return 'ground';
  }
  if (m >= SHAKEN_FROM) {
    if (!LAYER.scatter) return null;
    tgt._terror = 'scatter'; tgt._terrorUntil = now + SCATTER.hold;
    tgt._openUntil = now + SCATTER.hold;   // V1246_DISORDER_MEASURED: re-measured with push=0 -> disorderUntil and _openUntil are bit-exact (20.10 s, 2258 men, 257 grabbed); 12.30's 23.0 s was SCATTER.push=3.0. _openUntil kept for knob isolation.
    const dx = tgt.ax - flyer.ax, dz = tgt.az - flyer.az, d = Math.hypot(dx, dz) || 1;
    tgt._scatterDir = [dx / d, dz / d]; tgt._scatterLeft = SCATTER.push;
    nerve(tgt, SCATTER.morale);
    led.scatter++;
    say('sky:terror:scatter', 'The crowd splits open from where the wing comes down, and the gaps do not close.');
    return 'scatter';
  }
  if (!LAYER.panic) return null;
  tgt._terror = 'panic'; tgt._terrorUntil = now + PANIC.flinch * 2;
  nerve(tgt, PANIC.self);
  const own = tgt.side === 'left' ? bf.left : bf.right;
  for (const f of own || []) {
    if (!f || f === tgt || f.men <= 0 || f.broken) continue;
    if (Math.hypot(f.ax - tgt.ax, f.az - tgt.az) > PANIC.reach) continue;
    nerve(f, PANIC.morale);
    f._terror = 'panic'; f._terrorUntil = now + PANIC.flinch * 2;
    if (typeof flinch === 'function') flinch(f, now + PANIC.flinch);
    led.panicked++;
  }
  led.panic++;
  say('sky:terror:panic', 'Panic runs through the levy faster than the wings: the companies beside the one seized begin to give way.');
  return 'panic';
}

/** Each field step: a halted crowd stays down; a scattering one is carried away from the shadow. */
export function tick(bf, step, now) {
  if (!ON || !bf) return 0;
  let n = 0;
  // V1232_CLUMP_LANDING - a clump past its fall comes down among its own side, once
  if (CLUMP_LANDING && bf.tossed) for (const p of bf.tossed) {
    if (!p || p._landedAt != null || !(p.clump > 1) || p.flyer == null || !(now >= p.born + p.T)) continue;
    p._landedAt = now;
    const hit = Math.min(CLUMP.cap, CLUMP.morale * p.clump);
    for (const f of (p.side === 'left' ? bf.left : bf.right) || []) {
      if (!f || f.men <= 0 || f.broken || Math.hypot(f.ax - p.x1, f.az - p.z1) > CLUMP.reach + (f.r || 0)) continue;
      nerve(f, hit); f.slowUntil = Math.max(f.slowUntil || 0, now + CLUMP.flinch); n++;
      const led = ledger(bf); led.landed = (led.landed | 0) + 1;
    }
  }
  for (const u of bf.units || [].concat(bf.left || [], bf.right || [])) {
    if (!u || u.men <= 0) continue;
    if ((u._haltUntil || 0) > now && !u.broken) {   // flat on the ground: held where it threw itself down (the step's move is undone next step)
      if (!u._haltAt) u._haltAt = [u.ax, u.az];
      u.ax = u._haltAt[0]; u.az = u._haltAt[1]; u.vx = 0; u.vz = 0; n++;
    } else if (u._haltAt) u._haltAt = null;
    u._openK = SCATTER_DRAWN && (u._openUntil || 0) > now ? Math.min(1, (u._openUntil - now) / SCATTER.hold) : 0;   // V1232_SCATTER_DRAWN
    if (u._scatterLeft > 0 && u._scatterDir && !u.broken) {
      const s = Math.min(u._scatterLeft, (SCATTER.push / SCATTER.hold) * step);
      u.ax += u._scatterDir[0] * s; u.az += u._scatterDir[1] * s; u._scatterLeft -= s; n++;
    }
  }
  return n;
}

export function selfCheck() {
  const p = [];
  const mk = (side, i, ax, morale) => ({ side, i, ax, az: 0, men: 800, men0: 800, morale });
  const fl = { side: 'left', i: 0, ax: 0, az: -4 };
  const bf = { left: [fl], right: [mk('right', 1, 0, 0.9), mk('right', 2, 5, 0.9), mk('right', 3, 30, 0.9)] };
  bf.units = [...bf.left, ...bf.right];
  if (onGrab(bf, fl, bf.right[0], 10) !== 'ground' || stateOf(bf.right[0], 11) !== 'ground' || preyOf(bf.right[0], 11) !== GROUND.prey || strikeOf(bf.right[0], 11) !== GROUND.strike) p.push('a steady crowd does not go to ground');
  if (preyOf(bf.right[0], 14) !== 1) p.push('the crowd stays down past its hold');
  bf.right[1].morale = 0.45;
  if (onGrab(bf, fl, bf.right[1], 20) !== 'scatter' || openOf(bf.right[1], 21) !== SCATTER.open) p.push('a shaken crowd does not scatter');
  const z0 = bf.right[1].az; tick(bf, 1, 20.5); if (Math.abs(bf.right[1].az - z0 - SCATTER.push) > 1e-9) p.push('the scatter carries it other than SCATTER.push (measured: any carry took it out of the next stoop)');
  bf.right[0].morale = 0.2; const m2 = bf.right[2].morale, m3 = bf.right[2].morale;
  if (onGrab(bf, fl, bf.right[0], 30) !== 'panic' || !(bf.right[1].morale < 0.45 - SCATTER.morale + 1e-9 - 0.01)) p.push('panic does not reach the neighbour');
  if (bf.right[2].morale !== m3 || m2 !== m3) p.push('panic reached past its reach');
  const was = ON; setSkyTerror(false); if (onGrab(bf, fl, bf.right[2], 40) !== null) p.push('the knob off still answers'); setSkyTerror(was);
  setTerrorLayer('ground', false); if (onGrab({ left: [fl], right: [mk('right', 5, 0, 0.9)] }, fl, mk('right', 5, 0, 0.9), 50) !== null) p.push('the ground layer off still answers'); setTerrorLayer('ground', true);
  return p;
}
