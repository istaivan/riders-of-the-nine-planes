// ============================================================================
// HILLVIGOUR - V1225_HILL_VIGOUR (Riders 12.25, Claude Fable 5.2). THE BEASTS ON THE HILL.
//
// Douglas, 2026-11-14: "the fantasy-elements of some of the creatures would mitigate some of the hill physics like theyd be better than
// normal or really vigorous as beasts ... less penalty going up hill and extra charge bonus going down, exacerbated by slope angle".
//
// The slope physics (slopes.js chargeFactor, battlefield.slopeFactor, steepground.paceOnGrade) treated every body as a man. A body's
// HILL VIGOUR is read from what the creature already IS - its body plan, one of gesturecore's ten (the plan every creature on the field
// is already drawn and posed by), or its mount - never from a new stat on the creature:
//   climb   the share of the pace a slope would cost that this body is SPARED (0 a man; 1 loses nothing; below 0 loses more)
//   charge  how much larger its downhill charge bonus is, and how fast that grows with the ANGLE of the slope under the charge
//   faces   it takes a sheer face (grade past 45 degrees) as if it were a steep hill: men crawl there, a climber does not
//   flies   the ground's grade is nothing to it
// On the flat every function here answers exactly what it was given, so a flat field is unchanged for every body. PURE: no imports.
// ============================================================================

export const MARK = 'V1225_HILL_VIGOUR';
let ON = true;
export function setVigour(v) { ON = !!v; return ON; }
export function vigourOn() { return ON; }

/** By body plan (gesturecore.PLANS). Why each is what it is, in the plan's own terms. */
export const VIGOUR = Object.freeze({
  human:    { climb: 0,    charge: 0,   says: 'a man: the measure' },
  self:     { climb: 0,    charge: 0,   says: 'its own body: as a man' },
  slight:   { climb: 0.3,  charge: 0,   faces: true, says: 'small and scurrying: it scrambles where men crawl, and has no weight to charge with' },
  bestial:  { climb: 0.5,  charge: 0.5, says: 'a beast on two legs: half the climb is nothing to it' },
  quad:     { climb: 0.6,  charge: 0.6, says: 'four legs: it bounds up, and pounces down' },
  brute:    { climb: 0.35, charge: 0.8, says: 'a great weight: it climbs heavily and comes down like a rockfall' },
  serpent:  { climb: 0.5,  charge: 0.2, faces: true, says: 'no legs to tire: it pours up a face' },
  blob:     { climb: -0.3, charge: 0.3, says: 'it flows downhill and labours up' },
  colossus: { climb: 0.7,  charge: 1.0, says: 'a stride as long as the slope: the hill is a step, and its descent is the charge' },
  winged:   { climb: 1,    charge: 0.7, flies: true, says: 'it flies: the grade is nothing, and it stoops from the height' },
});
/** A mounted man takes his mount's: a horse climbs a little better than a man and its downhill charge is the cavalry's whole art. */
export const MOUNTED = Object.freeze({ climb: 0.15, charge: 0.35, says: 'the horse under him' });
const MAN = VIGOUR.human;

/** The vigour of a body plan (and of a mounted man when there is no plan). */
export function vigourOfPlan(plan, mounted = false) {
  if (plan && VIGOUR[plan]) return VIGOUR[plan];
  return mounted ? MOUNTED : MAN;
}

/** The grade past which ground is a face (45 degrees) and the grade a face is taken as by a body that takes faces. */
export const FACE_GRADE = 1.0, FACE_AS = 0.61;

/**
 * The pace on a grade for a body of vigour `v`. `paceOf(grade)` is the ground's own answer for a man (steepground.paceOnGrade, or
 * 12.23's line); 1 is a level pace. A flyer keeps its level pace; a body that takes faces is asked about a steep hill instead of the
 * face; then the share of the pace LOST (uphill, or picking down a steep descent) is spared by `climb`.
 */
export function paceWith(v, grade, paceOf) {
  const man = paceOf(grade);
  if (!ON || !v || v === MAN) return man;
  if (v.flies) return Math.max(1, man);
  const asked = v.faces && Math.abs(grade) > FACE_AS ? paceOf(Math.sign(grade) * FACE_AS) : man;
  if (asked >= 1) return asked;                                  // downhill at a gentle grade: the same little gain as a man
  const lost = 1 - asked;
  return Math.max(0.1, 1 - lost * (1 - Math.max(-0.5, Math.min(1, v.climb))));
}

/** How far the slope's angle may multiply a downhill bonus, and the most a vigorous charge may reach over the men's cap. */
export const ANGLE_CAP = 1.5, CHARGE_OVER_CAP = 0.5;

/**
 * The charge factor for a body of vigour `v`. `manFactor` is slopes.chargeFactor's answer for a man (1 on the flat, over 1 running
 * down onto the foe, under 1 running up); `drop` the height the charge runs down (negative: up); `run` the ground between the two.
 * DOWN: the bonus is larger by `charge`, and grows with the slope's grade (drop over run): (1 + charge x (0.5 + grade)). UP: the
 * penalty is spared by `climb`. The result never passes `cap` + CHARGE_OVER_CAP x charge.
 */
export function chargeWith(v, manFactor, drop, run, cap = 1.5) {
  if (!ON || !v || v === MAN || manFactor === 1) return manFactor;
  if (manFactor > 1) {
    const grade = Math.min(ANGLE_CAP, Math.max(0, drop) / Math.max(0.5, run));
    return Math.min(cap + CHARGE_OVER_CAP * v.charge, 1 + (manFactor - 1) * (1 + v.charge * (0.5 + grade)));
  }
  return 1 - (1 - manFactor) * (1 - Math.max(-0.5, Math.min(1, v.climb)));
}

/** Does a side of these bodies come down off its height rather than wait on it? More than half its companies are downhill chargers. */
export const COMES_DOWN = 0.5;
export function comesDown(units) {
  if (!ON || !units || !units.length) return false;
  const keen = units.filter((u) => u && u.vigour && u.vigour.charge >= COMES_DOWN).length;
  return keen * 2 > units.length;
}

export function selfCheck() {
  const p = [];
  const man12 = (g) => (g >= 0 ? Math.max(0.45, 1 - g * 0.9) : Math.min(1.25, 1 - g * 0.9));   // 12.23's line
  const steep = (g) => (g >= 0 ? (g <= 0.61 ? Math.max(0.45, 1 - g * 0.9) : Math.max(0.18, 0.45 - (g - 0.61) * 0.42)) : man12(g));
  for (const plan of Object.keys(VIGOUR)) { const v = VIGOUR[plan]; if (paceWith(v, 0, steep) !== 1 || chargeWith(v, 1, 0, 5) !== 1) p.push(`${plan} is changed on the flat`); }
  if (paceWith(VIGOUR.human, 0.4, steep) !== steep(0.4) || chargeWith(VIGOUR.human, 1.3, 0.5, 4) !== 1.3) p.push('a man is not the measure');
  if (!(paceWith(VIGOUR.quad, 0.4, steep) > steep(0.4) && paceWith(VIGOUR.blob, 0.4, steep) < steep(0.4))) p.push('four legs should climb better than a man and a blob worse');
  if (paceWith(VIGOUR.winged, 1.6, steep) !== 1) p.push('a flyer should ignore the grade');
  if (!(paceWith(VIGOUR.serpent, 1.6, steep) > 2 * steep(1.6) && paceWith(VIGOUR.quad, 1.6, steep) < paceWith(VIGOUR.serpent, 1.6, steep))) p.push('a climber should take a face where others crawl');
  { const gentle = chargeWith(VIGOUR.quad, 1.3, 0.5, 5), steepSlope = chargeWith(VIGOUR.quad, 1.3, 0.5, 0.6);   // the same drop, a steeper slope
    if (!(gentle > 1.3 && steepSlope > gentle)) p.push('a beast\'s downhill charge should be larger, and larger still on the steeper slope'); }
  if (!(chargeWith(VIGOUR.colossus, 1.5, 3, 2) <= 1.5 + CHARGE_OVER_CAP + 1e-9)) p.push('the charge passed its cap');
  if (!(chargeWith(VIGOUR.quad, 0.7, -1, 3) > 0.7 && chargeWith(VIGOUR.quad, 0.7, -1, 3) < 1)) p.push('an uphill charge should be spared, not rewarded');
  if (comesDown([{ vigour: VIGOUR.quad }, { vigour: VIGOUR.brute }, { vigour: VIGOUR.human }]) !== true || comesDown([{ vigour: VIGOUR.human }, { vigour: MOUNTED }]) !== false) p.push('a beast warband should come down; men should not be driven to');
  const was = ON; setVigour(false); const off = paceWith(VIGOUR.quad, 0.4, steep) === steep(0.4) && chargeWith(VIGOUR.quad, 1.3, 0.5, 0.6) === 1.3; setVigour(was);
  if (!off) p.push('the knob must restore 12.24');
  return p;
}
