// ============================================================================
// GENERALSHIP — two people fighting a battle, neither of them scripted.
// v7.08.
//
// ── WHAT WAS WRONG ────────────────────────────────────────────────────────
// The cutaway's beats are a RHYTHM, not a battle. `step()` picks acts out of a
// bag by round number: charge and vault early, press and volley in the middle,
// hold and waver at the end. It reads well for four beats and it is the same
// four beats every time, because nobody is deciding anything. Two armies walk
// into each other and the writing does the rest.
//
// This module is the missing half. It fights the battle — properly, the way
// the campaigns this presentation borrows from fight one — and both sides are
// run by the SAME evaluator, so neither is a punching bag. What separates them
// is TEMPER: how hot a general is, how patient, how much force they will
// gamble on a flank march. Two tempers, one rulebook, no cheating: neither
// side gets a bonus for being the player's, and neither is told what the other
// intends. That is what "as if two human players" has to mean.
//
// ── THE THINGS A GENERAL ACTUALLY THINKS ABOUT ────────────────────────────
//   GROUND      uphill is worth men. A line fighting up a slope loses; a line
//               standing in water loses badly; a wood covers you from arrows
//               and ruins your horse.
//   FRONTAGE    a wider line laps round a narrower one, and a wing that is
//               lapped is a wing being flanked.
//   THE FLANK   the whole game. A charge into a flank or a rear is worth
//               several times the same charge into a face, in men AND in the
//               nerve of everybody watching.
//   MISSILES    shoot while the ground between you is empty; stop when your
//               own men are in the way; you have a finite number of arrows.
//   FATIGUE     a charge is spent once. Men who have been fighting for six
//               rounds are not the men who started.
//   MORALE      battles are not won by killing everybody. They are won when
//               one side decides to leave, and that decision is contagious —
//               a routing wing takes the nerve of the wings beside it.
//   RESERVES    the whole art. Held back, then spent at the one moment they
//               decide something, which a good general waits for and a hot
//               one never does.
//
// ── AND IT IS STILL PURE ──────────────────────────────────────────────────
// `plan()` takes two orders of battle, a ground sampler and a seed, and gives
// back the whole battle: every round's orders, positions, casualties, morale
// and events, and the verdict. Deterministic in the seed. It rolls nothing at
// runtime, mutates nothing outside itself, and knows nothing about a canvas.
// The presentation layers (`cutaway.js` and `battlefield.js`) read it.
// ============================================================================

import { WING, FORM, WINGS } from './battle.js';

/** The shape of the ground the two lines form up on. */
export const LINE_Z = 15;
export const CONTACT = 3.0;
/** Missiles reach this far; melee happens inside this. */
export const SHOT_REACH = 26;
export const MELEE = 3.6;
/** How many rounds a battle may run before the day is simply over. */
export const MAX_ROUNDS = 14;
// V1245_TWIN_COUNT - count arrived relief in fielded men0 and let routed survivors walk home (never negative loss on relief; off = 12.44)
let TWIN_COUNT = true;
export function setTwinCount(v) { TWIN_COUNT = !!v; return TWIN_COUNT; }
export function twinCountOn() { return TWIN_COUNT; }

// ---------------------------------------------------------------------------
// THE MEN, AND WHAT EACH KIND IS FOR.
// ---------------------------------------------------------------------------

/**
 * A wing's fighting character. Not a stat block for its own sake: every
 * number here is read by a decision below, and nothing here is read by two.
 */
const KIND = {
  [WING.foot]: { melee: 1.00, shot: 0, speed: 1.00, holds: 1.15, nerve: 1.00, flankFear: 1.00 },
  [WING.horse]: { melee: 1.25, shot: 0, speed: 2.30, holds: 0.55, nerve: 1.05, flankFear: 0.80 },
  [WING.flyers]: { melee: 0.85, shot: 0.9, speed: 2.60, holds: 0.25, nerve: 0.95, flankFear: 0.55 },
  [WING.siege]: { melee: 0.45, shot: 1.5, speed: 0.45, holds: 0.40, nerve: 0.85, flankFear: 1.45 },
  [WING.levy]: { melee: 0.72, shot: 0, speed: 1.05, holds: 0.95, nerve: 0.62, flankFear: 1.35 },
  [WING.retinue]: { melee: 1.85, shot: 0, speed: 1.55, holds: 1.30, nerve: 1.45, flankFear: 0.70 },
};
const KIND_DEFAULT = KIND[WING.foot];
const kindOf = (k) => KIND[k | 0] || KIND_DEFAULT;

/** A formation is an argument about what you are about to do. */
const SHAPE = {
  [FORM.line]: { melee: 1.00, frontage: 1.00, vsHorse: 0.85, speed: 1.00 },
  [FORM.column]: { melee: 1.20, frontage: 0.55, vsHorse: 0.80, speed: 1.10 },
  [FORM.wedge]: { melee: 1.35, frontage: 0.65, vsHorse: 0.75, speed: 1.20 },
  [FORM.square]: { melee: 0.80, frontage: 0.80, vsHorse: 1.60, speed: 0.35 },
  [FORM.loose]: { melee: 0.55, frontage: 1.25, vsHorse: 0.60, speed: 1.30 },
  [FORM.reserve]: { melee: 1.00, frontage: 1.00, vsHorse: 0.90, speed: 1.00 },
};
const SHAPE_DEFAULT = SHAPE[FORM.line];
const shapeOf = (f) => SHAPE[f | 0] || SHAPE_DEFAULT;

/** The orders a wing can be under. Every one of them is a real decision. */
export const ORDER = {
  advance: 'advance',      // close on the enemy line
  hold: 'hold',            // stand on the ground you have and make them come
  volley: 'volley',        // shoot across the gap
  charge: 'charge',        // go in, now
  flank: 'flank',          // march wide and come round the end of their line
  refuse: 'refuse',        // pull an endangered wing back and angle it
  commit: 'commit',        // the reserve, spent
  withdraw: 'withdraw',    // retire in order, still a formed body
  rout: 'rout',            // no longer an army
};

// ---------------------------------------------------------------------------
// DETERMINISM.
// ---------------------------------------------------------------------------

function rngOf(seed) {
  let s = ((seed | 0) || 1) >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// TEMPER — the two people.
// ---------------------------------------------------------------------------

/**
 * A general, out of a seed. Not a difficulty setting: an opinion.
 *
 *   heat     how soon they will commit to contact rather than manoeuvre
 *   patience how willing they are to stand on good ground and be shot at
 *   guile    how much of the army they will gamble on going round the end
 *   nerve    how far the army bleeds before they call it
 */
import * as TACTICS from './tactics.js';   // V1226_TACTICS_BRAIN

export function temperOf(seed, name) {
  const r = rngOf(((seed | 0) * 2654435761) ^ 0x9e3779b9);
  r(); r();
  return {
    name: name || 'the general',
    heat: 0.25 + r() * 0.6,
    patience: 0.2 + r() * 0.65,
    guile: 0.15 + r() * 0.7,
    nerve: 0.3 + r() * 0.55,
  };
}

// ---------------------------------------------------------------------------
// STANDING THE ARMIES UP.
// ---------------------------------------------------------------------------

function menOf(w, perPoint) {
  const m = (w && w.men | 0) || (Math.max(1, (w && w.strength) | 0) * perPoint);
  return Math.max(1, m);
}

function buildArmy(wings, side, o) {
  const list = (wings || []).filter(Boolean);
  const dir = side === 'left' ? 1 : -1;
  const line = list.filter((w) => (w.form | 0) !== FORM.reserve);
  const back = list.filter((w) => (w.form | 0) === FORM.reserve);
  const n = Math.max(1, line.length);
  const spread = Math.min(6.5, Math.max(3.2, 34 / n));
  const units = [];
  line.forEach((w, i) => {
    units.push(makeUnit(w, side, dir, units.length,
      (i - (n - 1) / 2) * spread, -dir * LINE_Z, false, o));
  });
  back.forEach((w, i) => {
    units.push(makeUnit(w, side, dir, units.length,
      (i - (back.length - 1) / 2) * spread * 0.45, -dir * (LINE_Z + 5), true, o));
  });
  return units;
}

function makeUnit(w, side, dir, i, x, z, reserve, o) {
  const kind = w.kind | 0;
  const form = w.form | 0;
  const men = menOf(w, o.perPoint);
  const k = kindOf(kind);
  return {
    side, i, dir, kind, form, reserve,
    name: w.banner || (WINGS[kind] && WINGS[kind].name) || 'foot',
    glyph: w.glyph || null, color: w.color || null,
    x, z, x0: x, z0: z,
    facing: dir,                       // +1 looks north (+z), -1 looks south
    men0: men, men,
    morale: 1, fatigue: 0,
    // v10.81 — a plane's host dresses the wing. A mark loft's arrows are a shot the kind did not have.
    shotPower: k.shot + ((w.shotAdd | 0) > 0 ? 0.35 * (w.shotAdd | 0) : 0),
    shots: (k.shot > 0 || (w.shotAdd | 0) > 0) ? Math.max(3, Math.round(4 + men / 400)) + (w.shotAdd | 0) : 0,
    order: ORDER.hold,
    engaged: null,
    flanking: 0,                       // rounds spent on a flank march
    routed: false, spent: false,
    frontage: Math.max(1, Math.sqrt(men) * shapeOf(form).frontage),
  };
}

// ---------------------------------------------------------------------------
// WHAT THE GROUND IS WORTH.
// ---------------------------------------------------------------------------

function groundAt(ground, x, z) {
  if (!ground || typeof ground.at !== 'function') {
    return { h: 0.35, water: false, wood: false, road: false };
  }
  const g = ground.at(x, z);
  return g && typeof g.h === 'number' ? g : { h: 0.35, water: false, wood: false, road: false };
}

/**
 * The multiplier a unit's ground gives it in a fight against a unit on other
 * ground. Height is the big one and it is worth real men; water is a disaster
 * and a wood is a mixed blessing that horse should stay out of.
 */
function groundEdge(mine, theirs, kind) {
  let e = 1 + (mine.h - theirs.h) * 0.85;
  if (mine.water) e *= 0.62;
  if (mine.wood) e *= (kind === WING.horse || kind === WING.flyers) ? 0.72 : 1.06;
  return Math.max(0.35, Math.min(1.9, e));
}

// ---------------------------------------------------------------------------
// SEEING THE FIELD.
// ---------------------------------------------------------------------------

const alive = (u) => !u.routed && u.men > 0;

function nearestFoe(u, foes) {
  let best = null, bd = Infinity;
  for (const f of foes) {
    if (!alive(f)) continue;
    const d = Math.hypot(f.x - u.x, f.z - u.z);
    if (d < bd) { bd = d; best = f; }
  }
  return best ? { foe: best, dist: bd } : null;
}

/** Is this unit being taken outside its facing arc? That is the whole game. */
function flankedBy(u, foe) {
  const dz = (foe.z - u.z) * u.facing;
  const dx = Math.abs(foe.x - u.x);
  if (dz < -0.5) return 'rear';
  if (dx > Math.abs(dz) + 1.2) return 'flank';
  return null;
}

/** The army's nerve, as a general reads it off their own line. */
function armyMorale(units) {
  let m = 0, w = 0;
  for (const u of units) {
    if (!alive(u)) continue;
    m += u.morale * u.men; w += u.men;
  }
  return w ? m / w : 0;
}

function armyMen(units) {
  let n = 0;
  for (const u of units) if (alive(u)) n += u.men;
  return n;
}

/** The widest and narrowest ends of a formed line — how a lapping is seen. */
function lineSpan(units) {
  let lo = Infinity, hi = -Infinity;
  for (const u of units) {
    if (!alive(u) || u.reserve) continue;
    lo = Math.min(lo, u.x); hi = Math.max(hi, u.x);
  }
  return lo === Infinity ? { lo: 0, hi: 0, width: 0 } : { lo, hi, width: hi - lo };
}

// ---------------------------------------------------------------------------
// THE DECISION.
// ---------------------------------------------------------------------------

/**
 * ORDERS FOR ONE SIDE, ONE ROUND.
 *
 * Read the field, then say what each wing is doing. This is the whole brain,
 * and both generals run it — the only difference between them is `temper`.
 */
function orders(mine, theirs, temper, ground, round, rand) {
  const myMorale = armyMorale(mine);
  const myMen = armyMen(mine), theirMen = armyMen(theirs);
  const odds = theirMen > 0 ? myMen / theirMen : 3;
  const span = lineSpan(mine), foeSpan = lineSpan(theirs);
  // Am I the wider line? Then I can lap them. Am I the narrower? Then I am
  // about to be lapped, and the wing on the short end had better know.
  const lapping = span.width - foeSpan.width;

  // A general on good ground WAITS. This is the single most Total War
  // decision there is, and a hot general is worse at it than a patient one.
  const mid = mine.length ? mine.reduce((a, u) => a + u.z, 0) / mine.length : 0;
  const myGround = groundAt(ground, 0, mid).h;
  const theirMid = theirs.length ? theirs.reduce((a, u) => a + u.z, 0) / theirs.length : 0;
  const theirGround = groundAt(ground, 0, theirMid).h;
  const uphill = myGround - theirGround;
  const standOff = temper.patience * 0.9 + Math.max(0, uphill) * 2.2 - temper.heat * 0.6;

  // How badly do I need to do something? Losing on the odds, or bleeding to
  // arrows I cannot answer, is what makes a patient general impatient.
  const pressure = (1 - Math.min(1.6, odds)) + (1 - myMorale) * 1.2;

  for (const u of mine) {
    if (!alive(u)) { u.order = ORDER.rout; continue; }
    const near = nearestFoe(u, theirs);
    const dist = near ? near.dist : 99;
    const k = kindOf(u.kind);
    if ((temper.tactics | 0) >= 48 && k.holds > 0.5 && (u.kind === WING.foot || u.kind === WING.retinue)) {
      u.square = theirs.some((f) => alive(f) && f.kind === WING.horse && Math.hypot(f.x - u.x, f.z - u.z) < 9);
    } else if (u.form !== FORM.square) { u.square = false; }

    // 1. NERVE FIRST. A wing that has had enough stops taking orders.
    if (u.morale <= 0.16) { u.order = ORDER.rout; u.routed = true; continue; }
    if (u.morale <= 0.34 && dist < MELEE * 1.6) { u.order = ORDER.withdraw; continue; }

    // 2. THE RESERVE. Held until it decides something — which is either the
    //    line breaking (save it) or the enemy line breaking (finish it).
    if (u.reserve && !u.spent) {
      const lineTrouble = myMorale < 0.55 || odds < 0.8;
      const opening = armyMorale(theirs) < 0.5 || odds > 1.35;
      const impatient = temper.heat > 0.72 && round >= 3;
      if (lineTrouble || opening || impatient) {
        u.spent = true; u.order = ORDER.commit;
      } else { u.order = ORDER.hold; }
      continue;
    }

    // 3. THE FLANK MARCH. Fast wings, if the general has the guile for it and
    //    the frontage to spare. Once begun it is carried through — a flank
    //    march called off halfway is worse than never sending it.
    if (u.flanking > 0) {
      u.flanking += 1;
      // Round the end, then turn in. Six rounds is the outside of it.
      u.order = (u.flanking >= 4 || Math.abs(u.x) > foeSpan.width / 2 + 5)
        ? ORDER.charge : ORDER.flank;
      if (u.order === ORDER.charge) u.flanking = 0;
      continue;
    }
    if (k.speed >= 2 && !u.reserve && round >= 1 && dist > MELEE * 2
      && temper.guile > 0.45 && rand() < temper.guile * 0.5) {
      u.order = ORDER.flank; u.flanking = 1; continue;
    }

    // 4. THE SHORT END OF A LAPPED LINE REFUSES ITS FLANK. Standard practice
    //    and the correct answer to being outfronted, which the old beat
    //    engine had no way even to represent.
    const onTheEnd = Math.abs(u.x - span.lo) < 0.01 || Math.abs(u.x - span.hi) < 0.01;
    if (lapping < -3 && onTheEnd && dist > MELEE && k.holds > 0.5) {
      u.order = ORDER.refuse; continue;
    }

    // 5. MISSILES. Shoot while the ground between is empty; the moment your
    //    own line is in the way, stop.
    if ((u.shotPower > 0 || k.shot > 0) && u.shots > 0 && dist <= SHOT_REACH && dist > MELEE * 1.2) {
      u.order = ORDER.volley; continue;
    }

    // 6. CONTACT. Charge when it is worth charging — into a flank, into a
    //    shaken wing, or because the general is hot enough to want it.
    if (near) {
      const arc = flankedBy(near.foe, u);
      const worth = (arc ? 1.6 : 0) + (1 - near.foe.morale) * 1.2
        + temper.heat * 1.1 + pressure * 0.8 - u.fatigue * 0.9;
      if (dist <= MELEE) { u.order = worth > 0.9 ? ORDER.charge : ORDER.advance; continue; }
      if (dist <= MELEE * 2.6 && k.speed >= 1.6 && worth > 0.8) { u.order = ORDER.charge; continue; }
      // Standing on a hill and being shot at is a decision, not a default.
      if (standOff > 0.9 && dist > MELEE * 1.5 && k.holds > 0.8) { u.order = ORDER.hold; continue; }
      u.order = ORDER.advance;
      continue;
    }
    u.order = ORDER.hold;
  }
}

// ---------------------------------------------------------------------------
// CARRYING THEM OUT.
// ---------------------------------------------------------------------------

/**
 * How far a wing gets in one round, in world units. A round is not a second:
 * it is the time in which a line walks a real distance and a charge covers
 * several. Set too low, the two armies spend the whole day approaching and
 * the battle is decided by whoever happened to be shot at — which is exactly
 * what the first cut of this did.
 */
const PACE = 3.4;

function move(u, foes, ground) {
  const k = kindOf(u.kind), sh = shapeOf(u.form);
  const pace = k.speed * sh.speed * (1 - u.fatigue * 0.35) * PACE;
  const near = nearestFoe(u, foes);
  const toward = near ? Math.sign(near.foe.z - u.z) || u.dir : u.dir;
  /**
   * CLOSE, AND THEN STOP.
   *
   * A line that walks THROUGH the enemy is not a line, and the first cut of
   * this did exactly that: both armies advanced four paces a round from
   * thirty apart, passed clean through each other on round four, and every
   * unit on the field was suddenly being taken in the rear by the men it had
   * been facing. The battle after that was noise, and it always came out the
   * same way. An advance may never bring a wing nearer than contact.
   */
  const closeBy = (want) => {
    if (!near) { u.z += toward * want; return; }
    const room = Math.abs(near.foe.z - u.z) - MELEE * 0.9;
    u.z += toward * Math.max(0, Math.min(want, room));
  };
  /**
   * AND LAP. A wing does not advance in a straight line into open air: it
   * slides toward the thing it is going to fight. That one behaviour is what
   * makes a wider line WORTH being wider — the wings with nobody in front of
   * them wheel in onto the end of the enemy line and take it in the flank,
   * which is the oldest advantage in the business. Without it the first cut
   * of this let a six-wing army stand three of its wings in a field doing
   * nothing while the other three fought a fair fight and lost.
   */
  const lapBy = (want) => {
    if (!near) return;
    const dx = near.foe.x - u.x;
    u.x += Math.sign(dx) * Math.min(want, Math.abs(dx));
  };
  switch (u.order) {
    case ORDER.advance:
      closeBy(pace * 1.15);
      lapBy(pace * 0.7);
      break;
    case ORDER.charge:
      closeBy(pace * 1.7);
      lapBy(pace * 1.1);
      break;
    case ORDER.commit:
      closeBy(pace * 1.5);
      lapBy(pace * 0.8);
      break;
    case ORDER.flank: {
      // Wide, then in. The march is around the END of their line, which is
      // why it costs rounds and why it wins battles.
      const span = lineSpan(foes);
      const out = Math.abs(u.x - span.lo) < Math.abs(u.x - span.hi) ? span.lo - 6 : span.hi + 6;
      u.x += Math.sign(out - u.x) * Math.min(pace * 2.1, Math.abs(out - u.x));
      u.z += toward * pace * 0.65;
      break;
    }
    case ORDER.refuse:
      u.z -= toward * pace * 0.8;
      u.x += Math.sign(u.x || 1) * pace * 0.5;
      break;
    case ORDER.withdraw:
      u.z -= toward * pace * 1.1;
      break;
    case ORDER.rout:
      u.z -= toward * pace * 2.2;
      break;
    default:                       // hold, volley
      break;
  }
  // Nobody walks off the world — and nobody spreads a battle so wide that
  // the picture cannot hold it. The field the two magnitudes draw is 24 wide;
  // a flank march may go to its edge and no further.
  u.x = Math.max(-22, Math.min(22, u.x));
  u.z = Math.max(-34, Math.min(34, u.z));
  // A unit faces what it is doing.
  if (near && u.order !== ORDER.rout && u.order !== ORDER.withdraw) {
    u.facing = Math.sign(near.foe.z - u.z) || u.facing;
  }
  const g = groundAt(ground, u.x, u.z);
  // CLIMBING COSTS. An army that has fought its way up a slope arrives out of
  // breath, and that — far more than the arithmetic of the last three paces —
  // is why the high ground is worth having. A wing that gains height while
  // advancing pays for it in the melee that follows.
  if (typeof u.h === 'number' && g.h > u.h
    && (u.order === ORDER.advance || u.order === ORDER.charge || u.order === ORDER.commit)) {
    u.fatigue = Math.min(1, u.fatigue + (g.h - u.h) * 1.6);
  }
  if (g.water && (u.order === ORDER.advance || u.order === ORDER.charge)) {
    u.fatigue = Math.min(1, u.fatigue + 0.09);
  }
  u.h = g.h; u.inWater = !!g.water; u.inWood = !!g.wood;
}

/** One round of killing, entirely determined by the orders already given. */
function resolve(all, ground, rand, events) {
  const hits = [];
  // --- MISSILES first: they cross the gap before anybody meets.
  for (const u of all) {
    if (!alive(u) || u.order !== ORDER.volley || u.shots <= 0) continue;
    const foes = all.filter((f) => f.side !== u.side);
    const near = nearestFoe(u, foes);
    if (!near) continue;
    u.shots -= 1;
    const cover = near.foe.inWood ? 0.5 : 1;
    const loss = Math.round(u.men * 0.035 * (u.shotPower > 0 ? u.shotPower : kindOf(u.kind).shot) * cover * TACTICS.rpsMultiplier(u, near.foe, false));
    hits.push({ from: u, to: near.foe, loss, kind: 'shot' });
  }
  // --- THEN THE MELEE, which is where battles are actually decided.
  for (const u of all) {
    if (!alive(u)) continue;
    if (u.order !== ORDER.charge && u.order !== ORDER.advance
      && u.order !== ORDER.commit && u.order !== ORDER.hold) continue;
    const foes = all.filter((f) => f.side !== u.side);
    const near = nearestFoe(u, foes);
    if (!near || near.dist > MELEE) continue;
    const foe = near.foe;
    const k = kindOf(u.kind), sh = shapeOf(u.form);
    const mine = groundAt(ground, u.x, u.z), theirs = groundAt(ground, foe.x, foe.z);
    let power = k.melee * sh.melee * groundEdge(mine, theirs, u.kind);
    power *= 1 - u.fatigue * 0.42;
    power *= 0.75 + u.morale * 0.35;
    if (u.order === ORDER.charge) power *= u.chargedOnce ? 1.15 : 1.75;
    if (u.order === ORDER.hold) power *= k.holds;
    // Horse into a square is the classic refusal, plus unified Total War RPS counters.
    if (u.kind === WING.horse) power /= Math.max(shapeOf(foe.form).vsHorse, foe.square ? 1.9 : 1);
    power *= TACTICS.rpsMultiplier(u, foe, true);
    const arc = flankedBy(foe, u);
    if (arc === 'flank') power *= 1.85;
    if (arc === 'rear') power *= 2.6;
    const loss = Math.max(1, Math.round(u.men * 0.055 * power));
    hits.push({ from: u, to: foe, loss, kind: 'melee', arc, charge: u.order === ORDER.charge });
    if (u.order === ORDER.charge) { u.chargedOnce = true; u.fatigue = Math.min(1, u.fatigue + 0.22); }
    else u.fatigue = Math.min(1, u.fatigue + 0.09);
    u.engaged = foe;
  }
  // --- APPLY. Simultaneous, so neither side gets to kill first.
  for (const hit of hits) {
    const t = hit.to;
    const gone = Math.min(t.men, hit.loss);
    t.men -= gone;
    // Nerve: losses hurt, but being flanked or charged hurts far more, and
    // that asymmetry is the reason flanking is the whole of the art.
    const k = kindOf(t.kind);
    let shock = (gone / Math.max(1, t.men0)) * 1.5 / Math.max(0.4, k.nerve);
    if (hit.arc === 'flank') shock += 0.13 * k.flankFear;
    if (hit.arc === 'rear') shock += 0.24 * k.flankFear;
    if (hit.charge) shock += 0.07 * k.flankFear;
    if (t.inWater) shock += 0.05;
    t.morale = Math.max(0, t.morale - shock);
    if (t.men <= 0) {
      t.men = 0; t.routed = true;
      events.push({ kind: 'destroyed', side: t.side, i: t.i, name: t.name });
    }
  }
  // --- AND THE CASCADE. A wing that runs takes the nerve of its neighbours,
  //     which is how a line goes from holding to gone in two rounds.
  for (const u of all) {
    if (!alive(u) || u.morale > 0.16) continue;
    if (u.routed) continue;
    u.routed = true;
    u.order = ORDER.rout;
    events.push({ kind: 'rout', side: u.side, i: u.i, name: u.name });
    for (const n of all) {
      if (n === u || n.side !== u.side || !alive(n)) continue;
      const d = Math.hypot(n.x - u.x, n.z - u.z);
      if (d < 9) n.morale = Math.max(0, n.morale - 0.16 * (1 - d / 9));
    }
  }
  // Standing still and not being hit restores a little nerve; that is what
  // a reserve IS.
  for (const u of all) {
    if (!alive(u)) continue;
    if (u.order === ORDER.hold || u.order === ORDER.refuse) {
      u.morale = Math.min(1, u.morale + 0.035);
      u.fatigue = Math.max(0, u.fatigue - 0.05);
    }
  }
  return hits;
}

// ---------------------------------------------------------------------------
// RELIEF — the people who are not here yet, and why they would come. v7.08.
//
// ── THEY ARE NOT INVENTED ─────────────────────────────────────────────────
// A reinforcement in this game is never "another wing appears". It is a NAMED
// party who exists on the board: a captain in the subinfeudation chain, a lord
// who has sworn to you, a client town that owes you. They have their own
// reasons and their own arithmetic, and the caller hands them over with the
// one number that decides everything — SENTIMENT, which is that party's regard
// for the side calling them.
//
// ── AND WHETHER THEY COME IS A PIECE OF PSYCHOLOGY, NOT A DIE ─────────────
// Three dispositions, and they are three different people:
//
//   SWORN      (sentiment >= 0.66) They come, and they come HARDEST when
//              their lord is losing. That is what the oath was for, and it is
//              why a lord surrounded by loyal men can lose the first half of
//              a battle and still win it.
//   WAVERING   (0.33..0.66) They come when the day is at least even. They
//              are not cowards; they are people with holdings of their own
//              who will not be ruined for somebody else's quarrel.
//   GRUDGING   (< 0.33) They come only when it is already won — the
//              bandwagon, which is the most honest thing in politics. And
//              when a grudging contingent finally arrives it is worth less
//              in nerve than a sworn one, because everybody watching knows
//              exactly why they are here.
//
// ── AND A GATE NEARBY IS WHAT MAKES IT POSSIBLE AT ALL ────────────────────
// Relief has to physically arrive. A battle fought beside an off-plane portal
// can be reinforced from anywhere the caller has friends; a battle in the
// middle of nowhere can only be reinforced by whoever was already close. So
// `portals` — the count of gates in the local layout — multiplies the chance
// for BOTH sides, and a contingent that comes through a gate can step out on
// the enemy's flank, which is the most decisive arrival there is.
// ---------------------------------------------------------------------------

/** The three dispositions, by the regard they hold the caller in. */
export function dispositionOf(sentiment) {
  const s = Math.max(0, Math.min(1, sentiment == null ? 0.5 : sentiment));
  if (s >= 0.66) return 'sworn';
  if (s >= 0.33) return 'wavering';
  return 'grudging';
}

/**
 * WOULD THEY COME, THIS ROUND?  PURE — returns the decision and the reason.
 *
 * `ctx` is the field as that contingent can see it from wherever they are:
 * `{ round, mine, theirs, portals }` where `mine`/`theirs` are army morale.
 */
export function reliefRoll(c, ctx, roll) {
  const disp = dispositionOf(c.sentiment);
  if (ctx.round < c.away) {
    return { ok: false, disp, why: 'they are still on the road' };
  }
  const winning = ctx.mine - ctx.theirs;      // + = my side is ahead
  let want;
  switch (disp) {
    // The oath is for the bad day. A sworn man rides HARDER toward a losing
    // lord than a winning one, and that asymmetry is the whole of loyalty.
    case 'sworn': want = 0.34 + Math.max(0, -winning) * 0.9; break;
    // A man with holdings of his own comes to an even fight, not a lost one.
    case 'wavering': want = winning > -0.06 ? 0.20 + Math.max(0, winning) * 0.5 : 0.02; break;
    // And the bandwagon only rolls downhill.
    default: want = winning > 0.22 ? 0.16 + winning * 0.4 : 0.005; break;
  }
  // A gate in the layout is what makes relief physically possible. Without
  // one, only whoever was already close can arrive at all.
  const reach = ctx.portals > 0 ? 1 + Math.min(3, ctx.portals) * 0.45 : 0.45;
  const chance = Math.max(0, Math.min(0.85, want * reach));
  if (roll >= chance) return { ok: false, disp, why: 'they hold where they are', chance };
  // Through a gate, onto the flank. Only a contingent that trusts the caller
  // will take that risk — arriving behind an unbroken enemy is a gamble.
  const flank = !!(c.portal && ctx.portals > 0 && disp === 'sworn');
  return { ok: true, disp, flank, chance };
}

/**
 * Run the watch for one round: everybody still on the road decides, and any
 * who come are stood up on the field with the nerve their arrival is worth.
 */
function reliefWatch(waiting, ctx) {
  if (!waiting || !waiting.length) return;
  const mA = armyMorale(ctx.left), mB = armyMorale(ctx.right);
  for (const c of waiting) {
    if (c.came) continue;
    const mine = c.side === 'left' ? mA : mB;
    const theirs = c.side === 'left' ? mB : mA;
    const r = reliefRoll(c, { round: ctx.round, mine, theirs, portals: ctx.portals }, ctx.rand());
    if (!r.ok) continue;
    c.came = true;
    const army = c.side === 'left' ? ctx.left : ctx.right;
    const foes = c.side === 'left' ? ctx.right : ctx.left;
    const dir = c.side === 'left' ? 1 : -1;
    const span = lineSpan(army);
    const wings = (c.wings && c.wings.length) ? c.wings : [{ kind: WING.foot, form: FORM.line, strength: 3 }];
    const arrivals = [];
    wings.forEach((w, k) => {
      // Out of a gate on the enemy's flank, or up the road behind our own
      // line. The first wins battles; the second saves them.
      const x = r.flank
        ? (lineSpan(foes).hi + 8 + k * 3)
        : (span.lo + (span.hi - span.lo) * ((k + 0.5) / wings.length));
      const z = r.flank ? -dir * (LINE_Z * 0.15) : -dir * (LINE_Z + 7);
      // The index is the unit's place in its OWN army, because that is what
      // `frameOf` hands the two pictures and what they index back with.
      const u = makeUnit(w, c.side, dir, army.length, x, z, false,
        { perPoint: ctx.perPoint });
      u.relief = c.id;
      u.reliefName = c.name || 'a friend';
      u.disposition = r.disp;
      // A grudging contingent fights, but nobody is inspired by it.
      u.morale = r.disp === 'grudging' ? 0.72 : 1;
      arrivals.push(u);
      army.push(u); ctx.all.push(u);
    });
    // BANNERS ON THE RIDGE. What relief is actually worth is what it does to
    // the nerve of everybody who can see it — on both sides — and a grudging
    // arrival is worth a fraction of a sworn one because everybody watching
    // knows why they are here.
    const weight = (r.disp === 'sworn' ? 1 : r.disp === 'wavering' ? 0.65 : 0.3)
      * (r.flank ? 1.9 : 1) * Math.min(2, wings.length * 0.6);
    for (const u of army) {
      if (!alive(u) || arrivals.includes(u)) continue;
      u.morale = Math.min(1, u.morale + 0.10 * weight);
    }
    for (const u of foes) {
      if (!alive(u)) continue;
      u.morale = Math.max(0, u.morale - 0.09 * weight);
    }
    ctx.events.push({
      kind: 'relief', side: c.side, name: c.name || 'a friend',
      disposition: r.disp, flank: !!r.flank, wings: wings.length,
      men: arrivals.reduce((n, u) => n + u.men, 0),
    });
  }
}

// ---------------------------------------------------------------------------
// THE BATTLE.
// ---------------------------------------------------------------------------

/**
 * FIGHT IT. Both sides think; both sides move; both sides bleed; one side
 * decides to leave. Returns every round, and the verdict.
 *
 *   plan(attacker, defender, { ground, seed, perPoint, nameA, nameB })
 *
 * `attacker` / `defender` are arrays of wings — `{ kind, form, strength|men,
 * glyph, color }`, exactly what `battle.js` and `field.js` already speak.
 */
export function plan(attacker, defender, o = {}) {
  const seed = (o.seed | 0) || 1;
  const perPoint = o.perPoint || 120;
  const ground = o.ground || null;
  const rand = rngOf(seed);
  const left = buildArmy(attacker, 'left', { perPoint });
  const right = buildArmy(defender, 'right', { perPoint });
  const all = left.concat(right);
  const tA = temperOf(seed ^ 0x5bf03635, o.nameA || 'the assailant');
  const tB = temperOf(seed ^ 0x27d4eb2f, o.nameB || 'the defender');
  tA.tactics = TACTICS.clampTactics(o.tacticsA == null ? 45 : o.tacticsA);
  tB.tactics = TACTICS.clampTactics(o.tacticsB == null ? 45 : o.tacticsB);
  tA.guile = Math.max(0.05, Math.min(0.95, tA.guile + (tA.tactics - 45) / 110));
  tB.guile = Math.max(0.05, Math.min(0.95, tB.guile + (tB.tactics - 45) / 110));
  tA.nerve = Math.max(0.2, Math.min(0.95, tA.nerve + (tA.tactics - 45) / 220));
  tB.nerve = Math.max(0.2, Math.min(0.95, tB.nerve + (tB.tactics - 45) / 220));
  const rounds = [];
  let winner = null, why = '';

  const menA0 = armyMen(left), menB0 = armyMen(right);

  // v7.08 — WHO ELSE MIGHT COME, and what it would take. The contingents are
  // real people off the board — a vassal in the chain, a sworn lord, a client
  // town — and every one of them is deciding for themselves whether this is
  // their fight. See `reliefWatch`.
  const waiting = (o.relief || []).map((c, i) => Object.assign({}, c, {
    id: c.id || `relief${i}`,
    side: c.side === 'right' ? 'right' : 'left',
    sentiment: Math.max(0, Math.min(1, c.sentiment == null ? 0.5 : c.sentiment)),
    away: Math.max(1, c.away == null ? 2 : c.away | 0),
    portal: !!c.portal,
    came: false,
  }));
  const portals = Math.max(0, o.portals | 0);

  for (let r = 0; r < MAX_ROUNDS; r++) {
    const events = [];
    reliefWatch(waiting, { left, right, all, round: r, portals, perPoint, rand, events });
    orders(left, right, tA, ground, r, rand);
    orders(right, left, tB, ground, r, rand);
    for (const u of all) if (alive(u)) move(u, all.filter((f) => f.side !== u.side), ground);
    resolve(all, ground, rand, events);

    const mA = armyMorale(left), mB = armyMorale(right);
    rounds.push({
      beat: r,
      orders: all.map((u) => ({
        side: u.side, i: u.i, order: u.order, x: u.x, z: u.z, facing: u.facing,
        men: u.men, men0: u.men0, morale: u.morale, fatigue: u.fatigue, shots: u.shots | 0,
        routed: u.routed, reserve: u.reserve, kind: u.kind, form: u.form,
        engaged: u.engaged ? { side: u.engaged.side, i: u.engaged.i } : null,
      })),
      events,
      moraleA: mA, moraleB: mB,
      menA: armyMen(left), menB: armyMen(right),
      gap: gapBetween(left, right),
    });

    // THE DAY IS DECIDED when one army's nerve is gone — not when everybody
    // is dead. Battles end because somebody leaves.
    const breakA = mA < 0.22 * (0.6 + tA.nerve) || armyMen(left) <= menA0 * 0.22;
    const breakB = mB < 0.22 * (0.6 + tB.nerve) || armyMen(right) <= menB0 * 0.22;
    if (breakA || breakB) {
      winner = breakA && breakB ? null : (breakA ? 'right' : 'left');
      why = breakA && breakB ? 'both lines went at once' : 'the line broke';
      for (const u of (breakA ? left : right)) {
        if (alive(u)) { u.routed = true; u.order = ORDER.rout; }
      }
      break;
    }
  }
  if (!winner) {
    const mA = armyMorale(left), mB = armyMorale(right);
    winner = Math.abs(mA - mB) < 0.04 ? null : (mA > mB ? 'left' : 'right');
    why = winner ? 'the day ran out and one side still had a line' : 'neither side would go';
  }

  let outMenA0 = menA0, outMenB0 = menB0, outLossA = menA0 - armyMen(left), outLossB = menB0 - armyMen(right);
  if (TWIN_COUNT) {   // V1245_TWIN_COUNT - include arrived relief in fielded men0; routed runners who left alive walk home
    outMenA0 = left.reduce((n, u) => n + Math.max(0, u.men0 | 0), 0);
    outMenB0 = right.reduce((n, u) => n + Math.max(0, u.men0 | 0), 0);
    const survA = left.reduce((n, u) => n + Math.max(0, u.men | 0), 0);
    const survB = right.reduce((n, u) => n + Math.max(0, u.men | 0), 0);
    outLossA = Math.max(0, outMenA0 - survA);
    outLossB = Math.max(0, outMenB0 - survB);
  }
  return {
    rounds, winner, why,
    beats: rounds.length,
    temperA: tA, temperB: tB,
    left: left.map(snapshot), right: right.map(snapshot),
    menA0: outMenA0, menB0: outMenB0,
    lossA: outLossA, lossB: outLossB,
  };
}

function snapshot(u) {
  return {
    side: u.side, i: u.i, kind: u.kind, form: u.form, reserve: u.reserve,
    name: u.name, glyph: u.glyph, color: u.color,
    men0: u.men0, men: u.men, morale: u.morale, routed: u.routed,
    x: u.x, z: u.z, x0: u.x0, z0: u.z0,
  };
}

function gapBetween(left, right) {
  let best = Infinity;
  for (const a of left) {
    if (!alive(a)) continue;
    for (const b of right) {
      if (!alive(b)) continue;
      best = Math.min(best, Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  return best === Infinity ? 0 : best;
}

// ---------------------------------------------------------------------------
// WHAT THE PRESENTATION READS.
// ---------------------------------------------------------------------------

/** The act kinds the cutaway and the great field already speak. */
const ACT_FOR = {
  [ORDER.charge]: 'charge',
  [ORDER.commit]: 'commit',
  [ORDER.hold]: 'hold',
  [ORDER.refuse]: 'brace',
  [ORDER.withdraw]: 'waver',
  [ORDER.rout]: 'waver',
  [ORDER.flank]: 'breakthrough',
  [ORDER.advance]: 'press',
};

/**
 * ONE ROUND, IN THE VOCABULARY THE TWO PICTURES ALREADY HAVE.
 *
 * `acts` and `shots` are exactly the shapes `cutaway.step()` returns, so the
 * flat cutaway needs no new drawing code; `pos` is the extra the great field
 * uses to put every wing where the general actually sent it, flank marches
 * and all.
 */
export function frameOf(p, beat) {
  if (!p || !p.rounds.length) return null;
  const b = Math.max(0, Math.min(p.rounds.length - 1, beat | 0));
  const r = p.rounds[b];
  const acts = [];
  const shots = [];
  for (const u of r.orders) {
    if (u.order === ORDER.volley) {
      shots.push({ side: u.side, i: u.i, glyph: '─', color: '#c9a86a', kind: 'loose', style: 'arc' }); // v9.28
      continue;
    }
    const kind = ACT_FOR[u.order];
    if (!kind) continue;
    acts.push({ side: u.side, i: u.i, kind, against: u.engaged ? u.engaged.i : 0 });
  }
  for (const e of r.events) {
    if (e.kind === 'destroyed' || e.kind === 'rout') {
      acts.push({ side: e.side === 'left' ? 'right' : 'left', i: 0, kind: 'break', against: e.i });
    }
  }
  return {
    beat: b,
    closing: Math.max(0, Math.min(1, 1 - (r.gap - CONTACT) / (LINE_Z * 2 - CONTACT))),
    strike: r.menB < r.menA,
    acts, shots,
    pos: r.orders,
    done: b >= p.rounds.length - 1,
    events: r.events,
    plan: p,
  };
}

/** The one line a round is worth, told the way the chronicle tells things. */
export function lineOf(p, beat, nameA, nameB) {
  const f = frameOf(p, beat);
  if (!f) return '';
  const A = nameA || 'the assailant', B = nameB || 'the defender';
  const r = p.rounds[f.beat];
  const rout = r.events.find((e) => e.kind === 'rout' || e.kind === 'destroyed');
  if (rout) {
    const whose = rout.side === 'left' ? A : B;
    return rout.kind === 'destroyed'
      ? `${whose}'s ${rout.name} is cut to pieces where it stands.`
      : `${whose}'s ${rout.name} breaks and runs.`;
  }
  const flanking = r.orders.find((u) => u.order === ORDER.flank);
  if (flanking) {
    return `${flanking.side === 'left' ? A : B} send the ${(WINGS[flanking.kind] || {}).name || 'horse'} `
      + 'wide, around the end of the line.';
  }
  const charge = r.orders.find((u) => u.order === ORDER.charge);
  if (charge) return `${charge.side === 'left' ? A : B} go in.`;
  const volley = r.orders.find((u) => u.order === ORDER.volley);
  if (volley) return `${volley.side === 'left' ? A : B} loose across the gap.`;
  const refuse = r.orders.find((u) => u.order === ORDER.refuse);
  if (refuse) return `${refuse.side === 'left' ? A : B} refuse the flank and angle back.`;
  const hold = r.orders.filter((u) => u.order === ORDER.hold).length;
  if (hold > r.orders.length / 2) return 'Neither line will come off its ground.';
  return `${A} and ${B} close.`;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const out = [];
  const wing = (kind, form, strength) => ({ kind, form, strength });
  const foot = (n = 4) => Array.from({ length: n }, () => wing(WING.foot, FORM.line, 6));
  const flat = { at: () => ({ h: 0.35, water: false, wood: false, road: false }) };

  // --- 1. A BATTLE HAPPENS, ENDS, AND SAYS WHY.
  const p = plan(foot(4), foot(4), { seed: 11, ground: flat });
  if (!p.rounds.length) out.push('the battle never started');
  if (p.rounds.length > MAX_ROUNDS) out.push('the battle ran past the day');
  if (!p.why) out.push('the battle gave no account of itself');
  if (!(p.lossA > 0 || p.lossB > 0)) out.push('a whole battle and nobody was hurt');
  if (p.lossA > p.menA0 || p.lossB > p.menB0) out.push('more men died than turned up');

  // v10.81 — foot with a mark loft's arrows loose them. The kind itself has no shot.
  {
    const q = plan(
      [{ kind: WING.foot, form: FORM.line, strength: 6, shotAdd: 2, banner: 'amber veils' }],
      foot(1), { seed: 4, ground: flat });
    if (!q.left[0] || q.left[0].name !== 'amber veils') out.push('the field did not wear the host\'s name');
    const mine = (r) => (r.orders || []).find((o) => o.side === 'left');
    const a0 = mine(q.rounds[0]);
    const a1 = mine(q.rounds[q.rounds.length - 1]);
    if (!a0 || !(a0.shots > 0)) out.push('a mark loft gave the foot no arrows');
    if (!a1 || !(a1.shots < a0.shots)) out.push('the foot carried every arrow home');
  }

  // --- 2. DETERMINISM. The same battle twice is the same battle.
  const p2 = plan(foot(4), foot(4), { seed: 11, ground: flat });
  if (p2.rounds.length !== p.rounds.length || p2.winner !== p.winner
    || p2.lossA !== p.lossA || p2.lossB !== p.lossB) {
    out.push('the same seed fought two different battles');
  }
  const p3 = plan(foot(4), foot(4), { seed: 12, ground: flat });
  if (p3.rounds.length === p.rounds.length && p3.lossA === p.lossA && p3.lossB === p.lossB) {
    out.push('two seeds fought the identical battle — the tempers do nothing');
  }

  // --- 3. NEITHER SIDE IS THE FAVOURITE. Even armies, many seeds, and the
  //        wins must land on both sides. A brain that always beats itself on
  //        one side of the field is a brain with a thumb on the scale.
  {
    let l = 0, r = 0, drawn = 0;
    for (let s = 1; s <= 60; s++) {
      const q = plan(foot(4), foot(4), { seed: s * 7 + 1, ground: flat });
      if (q.winner === 'left') l++; else if (q.winner === 'right') r++; else drawn++;
    }
    if (l === 0 || r === 0) out.push(`sixty even battles went ${l} left, ${r} right, ${drawn} drawn`);
    if (Math.abs(l - r) > 34) out.push(`the field is not even: ${l} left, ${r} right`);
  }

  // --- 4. NUMBERS TELL. Twice the army should usually win — not always, or
  //        there is no battle, but the tilt has to be real.
  {
    let strongWon = 0;
    for (let s = 1; s <= 40; s++) {
      const q = plan(foot(6), foot(3), { seed: s * 13, ground: flat });
      if (q.winner === 'left') strongWon++;
    }
    if (strongWon < 26) out.push(`the bigger army won only ${strongWon} of forty`);
  }

  // --- 5. THE HIGH GROUND IS WORTH MEN. The same armies, one of them
  //        standing on a hill, and the hill must show in the result.
  {
    // A real hill, not a step function: the defender's line stands on the
    // crest and the ground falls away in front of them, so the attacker
    // spends the last of the approach climbing. A `z > 0` step would put
    // BOTH armies on the plateau the moment the attacker crossed the middle,
    // which is a fixture that proves nothing.
    const hill = {
      at: (x, z) => ({
        h: 0.2 + Math.max(0, Math.min(1, (z - 10) / 6)) * 0.65,
        water: false, wood: false, road: false,
      }),
    };
    let up = 0;
    for (let s = 1; s <= 40; s++) {
      const q = plan(foot(4), foot(4), { seed: s * 17, ground: hill });
      if (q.winner === 'right') up++;     // right stands on the high z, uphill
    }
    if (up < 24) out.push(`the high ground won only ${up} of forty`);
  }

  // --- 6. GROUND EDGE IS SANE AND CLAMPED.
  const hi = { h: 0.9, water: false, wood: false, road: false };
  const lo = { h: 0.1, water: false, wood: false, road: false };
  if (!(groundEdge(hi, lo, WING.foot) > groundEdge(lo, hi, WING.foot))) {
    out.push('standing above somebody was not worth more than standing below them');
  }
  if (!(groundEdge({ ...lo, water: true }, lo, WING.foot) < 1)) out.push('fighting in water was free');
  if (!(groundEdge({ ...lo, wood: true }, lo, WING.horse) < 1)) out.push('horse in a wood was not hindered');
  if (groundEdge(hi, lo, WING.foot) > 1.9 || groundEdge(lo, hi, WING.foot) < 0.35) {
    out.push('the ground edge left its clamps');
  }

  // --- 7. THE FLANK IS THE WHOLE GAME. A unit taken from the side or the
  //        rear must be read as such.
  {
    const u = { x: 0, z: 0, facing: 1 };
    if (flankedBy(u, { x: 0, z: 6 }) !== null) out.push('a foe to the front read as a flank');
    if (flankedBy(u, { x: 8, z: 0 }) !== 'flank') out.push('a foe on the flank did not read as one');
    if (flankedBy(u, { x: 0, z: -6 }) !== 'rear') out.push('a foe in the rear did not read as one');
  }

  // --- 8. HORSE GO ROUND. Give one side cavalry and a guileful general and
  //        somebody, in forty battles, must actually attempt a flank march.
  {
    const horse = [wing(WING.foot, FORM.line, 6), wing(WING.foot, FORM.line, 6),
      wing(WING.horse, FORM.wedge, 4)];
    let marched = 0, arrived = 0;
    for (let s = 1; s <= 40; s++) {
      const q = plan(horse, foot(3), { seed: s * 23, ground: flat });
      for (const r of q.rounds) {
        if (r.orders.some((o2) => o2.order === ORDER.flank)) { marched++; break; }
      }
      // And a flank march that gets round must end up outside the enemy line.
      const wide = q.rounds.some((r) => r.orders.some((o2) => o2.side === 'left'
        && o2.kind === WING.horse && Math.abs(o2.x) > 9));
      if (wide) arrived++;
    }
    if (marched < 6) out.push(`only ${marched} of forty battles saw a flank march attempted`);
    if (!arrived) out.push('a flank march never once got round the end of the line');
  }

  // --- 9. RESERVES ARE HELD, THEN SPENT. Not spent on round one.
  {
    const withRes = foot(3).concat([wing(WING.foot, FORM.reserve, 5)]);
    let earliest = 99, everSpent = 0;
    for (let s = 1; s <= 40; s++) {
      const q = plan(withRes, foot(4), { seed: s * 29, ground: flat });
      for (let r = 0; r < q.rounds.length; r++) {
        if (q.rounds[r].orders.some((o2) => o2.side === 'left' && o2.reserve
          && o2.order === ORDER.commit)) {
          earliest = Math.min(earliest, r); everSpent++; break;
        }
      }
    }
    if (!everSpent) out.push('the reserve was never committed in forty battles');
    if (earliest === 0) out.push('a reserve was thrown in on the first round — that is not a reserve');
  }

  // --- 10. MORALE, NOT ARITHMETIC, ENDS IT. A beaten army must usually still
  //         have men on the field when it decides to leave.
  {
    let leftAlive = 0, n = 0;
    for (let s = 1; s <= 40; s++) {
      const q = plan(foot(4), foot(4), { seed: s * 31, ground: flat });
      if (!q.winner) continue;
      n++;
      const beaten = q.winner === 'left' ? q.right : q.left;
      if (beaten.some((u) => u.men > 0)) leftAlive++;
    }
    if (n && leftAlive < n * 0.6) {
      out.push(`${n - leftAlive} of ${n} battles were fought to the last man`);
    }
  }

  // --- 11. THE PRESENTATION CAN READ IT, in the vocabulary it already has.
  {
    const f0 = frameOf(p, 0);
    const fEnd = frameOf(p, p.rounds.length - 1);
    if (!f0 || !fEnd) out.push('the plan gave the pictures no frame');
    else {
      if (!fEnd.done) out.push('the last round did not say it was the last');
      if (f0.done && p.rounds.length > 1) out.push('the first round claimed to be the last');
      if (!(fEnd.closing >= f0.closing)) out.push('the lines did not close over the battle');
      for (const a of f0.acts.concat(fEnd.acts)) {
        if (!a.side || (a.side !== 'left' && a.side !== 'right')) out.push('an act belonged to no side');
        if (typeof a.i !== 'number' || !a.kind) out.push('an act was not in the cutaway vocabulary');
      }
      if (!f0.pos || !f0.pos.length) out.push('the frame carried no positions for the great field');
      if (!lineOf(p, 0, 'A', 'B')) out.push('a round had nothing to say about itself');
    }
    if (frameOf(null, 0) !== null) out.push('a missing plan did not answer with nothing');
  }

  // --- 12. NO MAP UNDER IT IS NOT A CRASH.
  {
    const q = plan(foot(3), foot(3), { seed: 5 });
    if (!q.rounds.length) out.push('a battle with no ground under it never happened');
  }

  // --- 13. RELIEF IS A PIECE OF PSYCHOLOGY, NOT A DIE.
  {
    if (dispositionOf(0.9) !== 'sworn') out.push('a devoted friend did not read as sworn');
    if (dispositionOf(0.5) !== 'wavering') out.push('a half-hearted friend did not read as wavering');
    if (dispositionOf(0.1) !== 'grudging') out.push('a resentful friend did not read as grudging');
    if (dispositionOf(undefined) !== 'wavering') out.push('an unknown regard was not treated as middling');

    const near = { round: 3, portals: 2 };
    const losing = { ...near, mine: 0.3, theirs: 0.8 };
    const winning = { ...near, mine: 0.85, theirs: 0.35 };
    const sworn = { sentiment: 0.9, away: 1 };
    const waver = { sentiment: 0.5, away: 1 };
    const grudge = { sentiment: 0.1, away: 1 };
    // THE OATH IS FOR THE BAD DAY. A sworn man is likelier to come to a
    // losing lord than a winning one; a grudging one is the exact opposite.
    const sL = reliefRoll(sworn, losing, 0).chance;
    const sW = reliefRoll(sworn, winning, 0).chance;
    if (!(sL > sW)) out.push(`a sworn man came no harder to a losing lord (${sL} vs ${sW})`);
    const gL = reliefRoll(grudge, losing, 0).chance;
    const gW = reliefRoll(grudge, winning, 0).chance;
    if (!(gW > gL * 4)) out.push('the bandwagon rolled uphill');
    if (!(reliefRoll(waver, winning, 0).chance > reliefRoll(waver, losing, 0).chance)) {
      out.push('a wavering friend was as ready to join a rout as a victory');
    }
    // NOBODY ARRIVES BEFORE THEY COULD HAVE GOT THERE.
    if (reliefRoll({ sentiment: 1, away: 4 }, { ...losing, round: 2 }, 0).ok) {
      out.push('relief arrived from four rounds away on round two');
    }
    // A GATE IN THE LAYOUT IS WHAT MAKES IT POSSIBLE.
    const withGate = reliefRoll(sworn, { ...losing, portals: 3 }, 0).chance;
    const noGate = reliefRoll(sworn, { ...losing, portals: 0 }, 0).chance;
    if (!(withGate > noGate * 2)) out.push('a portal beside the field bought nothing');
    // And through the gate, onto the flank — but only for somebody who
    // trusts the caller enough to risk arriving behind an unbroken line.
    if (!reliefRoll({ ...sworn, portal: true }, losing, 0).flank) {
      out.push('a sworn contingent with a gate never came round the flank');
    }
    if (reliefRoll({ ...grudge, portal: true }, winning, 0).flank) {
      out.push('a grudging contingent gambled on a flank arrival');
    }

    // AND IT REACHES THE FIELD. A battle with sworn relief beside a gate must
    // actually see them arrive, be counted, and lift their own side's nerve.
    let arrived = 0, lifted = 0;
    for (let s = 1; s <= 30; s++) {
      const q = plan(foot(3), foot(4), {
        seed: s * 41, ground: flat, portals: 3,
        relief: [{ name: 'the Marches', side: 'left', sentiment: 0.95, away: 1, portal: true,
          wings: [wing(WING.foot, FORM.line, 4)] }],
      });
      const ev = q.rounds.flatMap((r) => r.events).find((e) => e.kind === 'relief');
      if (ev) {
        arrived++;
        if (ev.name !== 'the Marches') out.push('relief arrived under the wrong name');
        if (ev.disposition !== 'sworn') out.push('a sworn contingent arrived as something else');
        if (!(ev.men > 0)) out.push('relief arrived with nobody in it');
      }
      if (q.left.length > 3) lifted++;
    }
    if (arrived < 12) out.push(`sworn relief beside a gate came only ${arrived} times in thirty`);
    if (lifted < arrived) out.push('relief was announced and never stood on the field');
    // With NO gate anywhere and a grudging friend, it must be rare.
    let stragglers = 0;
    for (let s = 1; s <= 30; s++) {
      const q = plan(foot(3), foot(3), {
        seed: s * 43, ground: flat, portals: 0,
        relief: [{ name: 'a cousin', side: 'left', sentiment: 0.05, away: 3,
          wings: [wing(WING.foot, FORM.line, 4)] }],
      });
      if (q.rounds.some((r) => r.events.some((e) => e.kind === 'relief'))) stragglers++;
    }
    if (stragglers > 6) out.push(`a resentful cousin with no gate still turned up ${stragglers} times in thirty`);
    // Relief with no list at all changes nothing.
    const bare = plan(foot(3), foot(3), { seed: 9, ground: flat });
    if (bare.rounds.some((r) => r.events.some((e) => e.kind === 'relief'))) {
      out.push('relief arrived from a list nobody supplied');
    }
  }

  return out;
}
