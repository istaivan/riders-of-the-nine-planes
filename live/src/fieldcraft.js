// ---------------------------------------------------------------------------
// FIELDCRAFT — formations to deploy in, manoeuvres offered as the fight
// turns, and the field's rules of contact (v10.92).
//
// Douglas, 2026-10-17:
//   "present them in the battle with some Macro-Global moves 'do you want the
//    entire army to wheel around in back of the other mass of troops' ... draw
//    them from real life military ideas, but also tailored to This specific
//    fight and the Terrain, offer them every so often when the situation
//    morphs to it in real-time";
//   "the stuff in shogun where you could pick fish-scales formation, add all
//    those deploy choices where the army is large enough to make sense and the
//    battle overall scenario Makes Sense";
//   "draw also an expansion of this from all the informal total war forums
//    from 1999 up to ... the end of rome total war ... enrich the total war
//    battles in many ways off the forum insights".
//
// Everything here is the history of war and the common lore of the genre's
// players, put into this game's own rules and words; nothing is copied from
// any game. The formations are the historical ones by their historical names
// (the Japanese forms a Sengoku general drilled, Epaminondas's oblique order,
// the Scots schiltron, Wellington's reverse slope). The manoeuvres are the
// textbook ones (Cannae's double envelopment, the hammer and the anvil,
// Hastings's feigned flight, the Schwerpunkt). The rules of contact are what
// players of those games learned the hard way and argued over for years:
// flanks and rears break men, the hill favours the man on top, a charge
// strikes hardest at the first shock, spears stop horse, running tires,
// quivers empty, woods turn arrows, and a rout spreads.
//
// Pure: it reads and writes the field's units and nothing else. The tactical
// tick calls the rules; the game draws the offers and applies the choices.
// ---------------------------------------------------------------------------

import * as SCALE from './scaledoctrine.js';   // V1216_FOOTPRINT_TURN
import * as SLOPES from './slopes.js';   // V1217_SLOPES - the lie of the land in a fight
import * as STAGE from './monsterstage.js';   // V1206_MONSTER_STAGE

const KIND = { foot: 0, horse: 1, flyers: 2, siege: 3, levy: 4, retinue: 5 };
const kindOf = (u) => (u && u.fig && u.fig.kind != null) ? (u.fig.kind | 0) : 0;
const alive = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
const px = (u) => (u.vx != null ? u.vx : u.ax);
const pz = (u) => (u.vz != null ? u.vz : u.az);
const heightAt = (bf, x, z) => {
  const gr = bf && bf.ground;
  if (!gr || typeof gr.at !== 'function') return 0;
  return gr.at(x, z).h * ((bf.g && bf.g.relief) || 1);
};
import { rpsMultiplier, clearApproach } from './tactics.js';   // V1226_TACTICS_BRAIN
import { stoopBonus, flyerCounterMultiplier } from './mounttraits.js';   // V1226_FLYING_MOUNTS
import { strikeOf as terrorStrike, openOf as terrorOpen } from './skyterror.js';   // V1230_SKY_TERROR - men flat on the ground do not fight; V1230_SKY_TERROR_OPEN
// V1227_SUMMIT_HOLD - 12.26's unexplained `f *= 0.68`, named. Blows struck at the garrison of a fort seated on a SUMMIT land at this
// share of their weight. It is a TUNING VALUE, not a measured cause: Hydrogen set it so the summit fort of v1220 gate 6 still outlasts
// the same fort on the plain once 12.26's tactics brain and troop-type table had quickened every storm (its own later note: the
// quickening came from melee no longer reaching through intact stone). setSummitHold(1) removes it.
let SUMMIT_HOLD = 0.68;
export function setSummitHold(v) { SUMMIT_HOLD = v > 0 ? +v : 0.68; return SUMMIT_HOLD; }
export function summitHold() { return SUMMIT_HOLD; }
const isShooterU = (u) => !!((u.fig && u.fig.ranged) || kindOf(u) === KIND.levy) && !u.outOfAmmo;

// ---------------------------------------------------------------------------
// FORMATIONS, chosen while the lines are drawn up.
// ---------------------------------------------------------------------------

/**
 * `minUnits` and `when(ctx)` decide whether the choice makes sense for this
 * army on this field; `place(i, n, u, ctx)` returns the offset from the line's
 * own place for the i-th of n units counted along the line, in paces (dz
 * positive is TOWARD the foe).
 */
export const FORMATIONS = [
  { id: 'line', name: 'the Line', origin: 'every army that ever stood',
    why: 'one even front: nothing clever, nothing exposed', minUnits: 1, when: () => true,
    place: () => ({ dx: 0, dz: 0 }) },
  { id: 'gyorin', name: 'Fish Scales (gyorin)', origin: 'the Sengoku drill-books',
    why: 'overlapping blocks massed at the centre, to punch through a thinner line', minUnits: 4,
    when: (c) => c.ourMen >= c.theirMen * 0.8,
    place: (i, n) => { const m = (n - 1) / 2; return { dx: (i - m) * -0.45 * 3, dz: 3 - Math.abs(i - m) * 1.4 + ((i % 2) ? -1 : 1) }; } },
  { id: 'kakuyoku', name: "Crane's Wing (kakuyoku)", origin: 'the Sengoku drill-books',
    why: 'the centre held back, the wings thrown forward to close round them like a beak', minUnits: 5,
    when: (c) => c.ourHorse >= 1 || c.ourUnits >= 6,
    place: (i, n) => { const m = (n - 1) / 2; return { dx: (i - m) * 0.35 * 3, dz: Math.abs(i - m) * 2.2 - 2 }; } },
  { id: 'hoshi', name: 'the Arrowhead', origin: 'the wedge of every age, the cuneus of Rome',
    why: 'one point driven at their centre, the rest following on its shoulders', minUnits: 4,
    when: (c) => c.ourMen >= c.theirMen * 0.7,
    place: (i, n) => { const m = (n - 1) / 2; return { dx: (i - m) * -0.25 * 3, dz: 4 - Math.abs(i - m) * 1.8 }; } },
  { id: 'oblique', name: 'the Oblique Order', origin: 'Epaminondas at Leuctra; Frederick at Leuthen',
    why: 'your strong wing goes in first and hard; the weak wing is held back out of reach', minUnits: 4,
    when: (c) => c.ourUnits >= 4,
    place: (i, n, u, c) => { const t = n > 1 ? i / (n - 1) : 0.5; const s = c.strongRight ? t : 1 - t; return { dx: 0, dz: s * 5 - 2 }; } },
  { id: 'echelon', name: 'the Echelon', origin: 'the Theban and Prussian schools alike',
    why: 'each block a step behind its neighbour, so no flank can be turned all at once', minUnits: 3,
    when: (c) => c.ourUnits >= 3,
    place: (i, n) => ({ dx: 0, dz: (n > 1 ? i / (n - 1) : 0) * 4 - 2 }) },
  { id: 'schiltron', name: 'the Schiltron', origin: 'the Scots at Falkirk and Bannockburn',
    why: 'the foot close up into hedges of spears; their horse breaks on it, but it is slow to move', minUnits: 3,
    when: (c) => c.theirHorse >= 1 && c.ourFoot >= 2,
    place: (i, n) => { const m = (n - 1) / 2; return { dx: (i - m) * -0.5 * 3, dz: -1 }; },
    mark: (u) => { if (kindOf(u) === KIND.foot || kindOf(u) === KIND.levy) u.square = true; } },
  { id: 'reverse_slope', name: 'the Reverse Slope', origin: 'Wellington in the Peninsula and at Waterloo',
    why: 'the line waits just behind the crest, out of their arrows\' sight, and meets them as they top it', minUnits: 3,
    when: (c) => c.crest != null,
    place: (i, n, u, c) => ({ dx: 0, dz: c.crest != null ? (c.crest - c.lineZ) - 2 : 0 }) },
  { id: 'screen', name: 'the Skirmish Screen', origin: 'the velites of Rome; the light troops of every age',
    why: 'your shooters stand out in front and fall back through the line when they are pressed', minUnits: 3,
    when: (c) => c.ourShooters >= 1 && c.ourUnits - c.ourShooters >= 1,
    place: (i, n, u) => ({ dx: 0, dz: isShooterU(u) ? 4 : -1 }) },
];
export const FORMATION_BY_ID = Object.fromEntries(FORMATIONS.map((f) => [f.id, f]));

/** What this side has and what the field offers, for the formations' `when`. */
export function sideContext(bf, side) {
  const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
  const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
  const dir = side === 'left' ? 1 : -1;
  const lineZ = ours.length ? ours.reduce((n, u) => n + u.az, 0) / ours.length : 0;
  const midX = ours.length ? ours.reduce((n, u) => n + u.ax, 0) / ours.length : 0;
  // a crest between the lines: the highest ground ahead, if it stands well above where we are
  let crest = null;
  const here = heightAt(bf, midX, lineZ);
  let best = here + 0.6;
  for (let s = 2; s <= 14; s += 1) {   // the lines stand ~30 apart: a crest between them is within 14
    const z = lineZ + dir * s;
    const h = heightAt(bf, midX, z);
    if (h > best) { best = h; crest = z; }
  }
  const half = (arr, right) => arr.filter((u) => (right ? u.ax > midX : u.ax <= midX)).reduce((n, u) => n + u.men, 0);
  return {
    ourUnits: ours.length, ourMen: ours.reduce((n, u) => n + u.men, 0),
    theirMen: theirs.reduce((n, u) => n + u.men, 0),
    ourHorse: ours.filter((u) => kindOf(u) === KIND.horse).length,
    theirHorse: theirs.filter((u) => kindOf(u) === KIND.horse).length,
    ourFoot: ours.filter((u) => kindOf(u) === KIND.foot || kindOf(u) === KIND.levy).length,
    ourShooters: ours.filter(isShooterU).length,
    strongRight: half(ours, true) >= half(ours, false),
    lineZ, crest,
  };
}

/** The formations that make sense for this side on this field, in their table order. */
export function formationOffers(bf, side = 'left') {
  const c = sideContext(bf, side);
  return FORMATIONS.filter((f) => c.ourUnits >= f.minUnits && f.when(c));
}

/**
 * Draw this side up in a formation. Only while deployed: it moves the units'
 * places, so the line starts the battle in that shape. Returns the name.
 */
export function applyFormation(bf, side, id) {
  const f = FORMATION_BY_ID[id];
  if (!f) return null;
  const c = sideContext(bf, side);
  const dir = side === 'left' ? 1 : -1;
  const ours = (side === 'left' ? bf.left : bf.right).filter((u) => alive(u) && !u.reserve).sort((a, b) => a.ax - b.ax);
  if (!bf._home) bf._home = new Map();
  ours.forEach((u, i) => {
    if (!bf._home.has(u)) bf._home.set(u, { ax: u.ax, az: u.az });
    const home = bf._home.get(u);
    const o = f.place(i, ours.length, u, c);
    u.ax = home.ax + o.dx;
    u.az = home.az + dir * o.dz;
    u.square = false;
    if (f.mark) f.mark(u);
  });
  if (!bf.formation) bf.formation = {};
  bf.formation[side] = id;
  return f.name;
}

// ---------------------------------------------------------------------------
// MANOEUVRES, offered as the fight turns.
// ---------------------------------------------------------------------------

function nearest(u, list) {
  let best = null, bd = Infinity;
  for (const f of list) { const d = Math.hypot(px(f) - px(u), pz(f) - pz(u)); if (d < bd) { bd = d; best = f; } }
  return best;
}

/**
 * Each manoeuvre: `test(bf, side)` returns a plan (whose units go where) when
 * the field calls for it, else null; `apply` carries the plan out as orders.
 * A plan carries `arrows` for the picture: [{x0, z0, x1, z1}].
 */
export const MANOEUVRES = [
  {
    id: 'envelop', name: 'Envelop them', origin: 'Hannibal at Cannae; the hammer and the anvil',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
      const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
      const anvil = ours.filter((u) => u.inCombat && kindOf(u) !== KIND.horse);
      const hammer = ours.filter((u) => !u.inCombat && (kindOf(u) === KIND.horse || kindOf(u) === KIND.flyers));
      if (!anvil.length || !hammer.length) return null;
      const target = anvil[0].combatTarget && alive(anvil[0].combatTarget) ? anvil[0].combatTarget : nearest(anvil[0], theirs);
      if (!target) return null;
      const dir = side === 'left' ? 1 : -1;
      const moves = hammer.map((u, i) => ({ u, x: px(target) + (i % 2 ? 4 : -4), z: pz(target) + dir * 5, then: target }));
      return { why: `your foot holds ${target.fig && target.fig.name ? target.fig.name : 'their line'}; your horse can ride round and take it from behind`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: m.x, z1: m.z })) };
    },
  },
  {
    id: 'refuse', name: 'Refuse the flank', origin: 'the drill of every line that was ever outflanked',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
      const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
      if (ours.length < 2) return null;
      const xs = ours.map(px), lo = Math.min(...xs), hi = Math.max(...xs);
      const overL = theirs.filter((f) => px(f) < lo - 3).length, overR = theirs.filter((f) => px(f) > hi + 3).length;
      if (!overL && !overR) return null;
      const right = overR >= overL;
      const wing = ours.slice().sort((a, b) => right ? px(b) - px(a) : px(a) - px(b)).slice(0, Math.max(1, Math.floor(ours.length / 3)));
      const dir = side === 'left' ? 1 : -1;
      const moves = wing.map((u) => ({ u, x: px(u) + (right ? -1.5 : 1.5), z: pz(u) - dir * 4 }));
      return { why: `they overlap your ${right ? 'right' : 'left'}: bend that wing back so it faces them instead of offering its side`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: m.x, z1: m.z })) };
    },
  },
  {
    id: 'high', name: 'Take the high ground', origin: 'Sun Tzu; the first rule of every field',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter((u) => alive(u) && !u.inCombat);
      if (ours.length < 2) return null;
      const cx = ours.reduce((n, u) => n + px(u), 0) / ours.length, cz = ours.reduce((n, u) => n + pz(u), 0) / ours.length;
      const here = heightAt(bf, cx, cz);
      let best = null, bh = here + 0.7;
      for (let dx = -8; dx <= 8; dx += 2) for (let dz = -6; dz <= 6; dz += 2) {
        const h = heightAt(bf, cx + dx, cz + dz);
        if (h > bh) { bh = h; best = { x: cx + dx, z: cz + dz }; }
      }
      if (!best) return null;
      const movers = ours.filter((u) => isShooterU(u) || kindOf(u) === KIND.foot || kindOf(u) === KIND.levy).slice(0, 4);
      if (!movers.length) return null;
      const moves = movers.map((u, i) => ({ u, x: best.x + (i - (movers.length - 1) / 2) * 2.4, z: best.z }));
      return { why: `a rise stands ${Math.round(Math.hypot(best.x - cx, best.z - cz))} paces off, ${(bh - here).toFixed(1)} above your line: men on top fight downhill`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: m.x, z1: m.z })) };
    },
  },
  {
    id: 'feign', name: 'Feigned flight', origin: 'the Normans at Hastings; the steppe horse of every century',
    test: (bf, side) => {
      const horse = (side === 'left' ? bf.left : bf.right).filter((u) => alive(u) && kindOf(u) === KIND.horse && u.inCombat && u.men < u.men0 * 0.8);
      if (!horse.length) return null;
      const u = horse[0];
      const chaser = u.combatTarget;
      if (!chaser || kindOf(chaser) === KIND.horse) return null;
      const dir = side === 'left' ? 1 : -1;
      return { why: 'your horse is bogged down against foot: turn as if beaten, draw them out of their ranks, and wheel on them',
        moves: [{ u, x: px(u), z: pz(u) - dir * 8, feign: chaser }], arrows: [{ x0: px(u), z0: pz(u), x1: px(u), z1: pz(u) - dir * 8 }] };
    },
  },
  {
    id: 'schwerpunkt', name: 'Strike where they waver', origin: 'the Schwerpunkt: all weight on the one point that gives',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter((u) => alive(u) && !u.inCombat);
      const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
      const weak = theirs.filter((f) => (f.morale != null && f.morale < 0.35) || f.men < f.men0 * 0.4)[0];
      if (!weak || ours.length < 1) return null;
      const moves = ours.slice(0, 4).map((u) => ({ u, attack: weak }));
      return { why: `${weak.fig && weak.fig.name ? weak.fig.name : 'one of their blocks'} is wavering: every free block at it, and it takes the next with it when it runs`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: px(weak), z1: pz(weak) })) };
    },
  },
  {
    id: 'reserve', name: 'Commit the reserve', origin: 'Napoleon\'s Guard; every general who waited for the moment',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
      const idle = ours.filter((u) => u.reserve && !u.inCombat);
      const engaged = ours.filter((u) => u.inCombat);
      if (!idle.length || !engaged.length) return null;
      const hardest = engaged.slice().sort((a, b) => (a.men / a.men0) - (b.men / b.men0))[0];
      const foe = hardest.combatTarget;
      if (!foe || !alive(foe)) return null;
      const moves = idle.map((u) => ({ u, attack: foe }));
      return { why: `the line is joined and ${hardest.fig && hardest.fig.name ? hardest.fig.name : 'a block'} is hardest pressed: send the reserve in where it bends`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: px(foe), z1: pz(foe) })) };
    },
  },
  {
    id: 'pin', name: 'Fix and flank', origin: 'the oldest pairing in war: hold them by the nose, kick them in the side',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
      const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
      const fixed = theirs.filter((f) => f.inCombat && !theirs.some((o) => o !== f && Math.abs(px(o) - px(f)) < 5 && Math.abs(pz(o) - pz(f)) < 4));
      const free = ours.filter((u) => !u.inCombat && !isShooterU(u));
      if (!fixed.length || !free.length) return null;
      const t = fixed[0];
      const u = nearest(t, free);
      const sideX = px(u) < px(t) ? px(t) - 3.5 : px(t) + 3.5;
      return { why: `${t.fig && t.fig.name ? t.fig.name : 'one of theirs'} is held in front with nobody beside it: take it in the flank`,
        moves: [{ u, x: sideX, z: pz(t), then: t }], arrows: [{ x0: px(u), z0: pz(u), x1: sideX, z1: pz(t) }] };
    },
  },
  {
    id: 'withdraw', name: 'Withdraw in good order', origin: 'Xenophon\'s march; Moore at Corunna',
    test: (bf, side) => {
      const ours = (side === 'left' ? bf.left : bf.right).filter(alive);
      const theirs = (side === 'left' ? bf.right : bf.left).filter(alive);
      const a = ours.reduce((n, u) => n + u.men, 0), b = theirs.reduce((n, u) => n + u.men, 0);
      if (!(a < b * 0.55) || !ours.length) return null;
      const dir = side === 'left' ? 1 : -1;
      const moves = ours.filter((u) => !isShooterU(u)).map((u) => ({ u, x: px(u), z: pz(u) - dir * 7 }));
      if (!moves.length) return null;
      return { why: `they outnumber you ${(b / Math.max(1, a)).toFixed(1)} to 1: fall back step by step while your shooters cover, rather than break`, moves,
        arrows: moves.map((m) => ({ x0: px(m.u), z0: pz(m.u), x1: m.x, z1: m.z })) };
    },
  },
  {
    id: 'shoot_horse', name: 'Every bow on their horse', origin: 'the longbowmen at Crécy and Agincourt',
    test: (bf, side) => {
      const shooters = (side === 'left' ? bf.left : bf.right).filter((u) => alive(u) && isShooterU(u));
      const horse = (side === 'left' ? bf.right : bf.left).filter((u) => alive(u) && kindOf(u) === KIND.horse && !u.inCombat);
      if (!shooters.length || !horse.length) return null;
      const t = nearest(shooters[0], horse);
      return { why: 'their horse is coming on and not yet engaged: put every arrow into it before it reaches the line',
        moves: shooters.map((u) => ({ u, shootAt: t })), arrows: shooters.map((u) => ({ x0: px(u), z0: pz(u), x1: px(t), z1: pz(t) })) };
    },
  },
];
export const MANOEUVRE_BY_ID = Object.fromEntries(MANOEUVRES.map((m) => [m.id, m]));

/** Up to `max` manoeuvres the field calls for now, skipping any offered in the last `quiet` seconds. */
export function manoeuvreOffers(bf, side = 'left', max = 3, quiet = 15) {
  const now = bf.tacticalTime || 0;
  const last = bf._offeredAt || (bf._offeredAt = {});
  const out = [];
  for (const m of MANOEUVRES) {
    if (out.length >= max) break;
    if (last[m.id] != null && now - last[m.id] < quiet) continue;
    let plan = null;
    try { plan = m.test(bf, side); } catch (_) { plan = null; }
    if (plan) out.push({ id: m.id, name: m.name, origin: m.origin, why: plan.why, plan });
  }
  return out;
}

/** Carry out an offered manoeuvre as orders; the auto fight resumes when they lapse. */
export function applyManoeuvre(bf, offer) {
  if (!offer || !offer.plan) return 0;
  const now = bf.tacticalTime || 0;
  let n = 0;
  for (const mv of offer.plan.moves) {
    const u = mv.u;
    if (!alive(u)) continue;
    if (!mv.shootAt) clearApproach(u);   // V1241_FIELD_ORDERS
    if (mv.attack) { u.order = 'attack'; u.targetUnit = mv.attack; }
    else if (mv.shootAt) { u.shootAt = mv.shootAt; }
    else { u.order = 'move'; u.targetX = mv.x; u.targetZ = mv.z; u.thenAttack = mv.then || null; }
    u._playerOrder = true; u._siegeSteer = false; u._thenCross = null;   // V1161_ENGINE_ORDERS — a manoeuvre is an order, not the siege's steer
    if (mv.feign && alive(mv.feign)) mv.feign.disorderUntil = now + 8;   // the pursuers lose their ranks
    n++;
  }
  (bf.orderArrows || (bf.orderArrows = [])).push(...offer.plan.arrows.map((a) => Object.assign({ born: now, life: 4, ink: '#ffd76a' }, a)));
  (bf._offeredAt || (bf._offeredAt = {}))[offer.id] = now;
  bf.lastManoeuvre = { id: offer.id, name: offer.name, at: now };
  return n;
}

// ---------------------------------------------------------------------------
// THE RULES OF CONTACT — the forum lore, as numbers.
// ---------------------------------------------------------------------------

/** Where the blow lands on the defender: 'front', 'flank' or 'rear'. */
export function facingOf(attacker, defender) {
  const hx = defender.heading != null ? Math.sin(defender.heading) : 0;
  const hz = defender.heading != null ? Math.cos(defender.heading) : (defender.dir || 1);
  const rx = px(attacker) - px(defender), rz = pz(attacker) - pz(defender);
  const dist = Math.hypot(rx, rz);
  if (dist < 0.1) return 'front';   // V1226_FIXES3_FACING
  const dot = (rx * hx + rz * hz) / dist;
  return dot > 0.45 ? 'front' : dot > -0.35 ? 'flank' : 'rear';
}

/**
 * How hard `attacker` hits `defender` this moment, as a multiplier on the
 * field's base loss rate. Each factor is one piece of lore.
 */
/** V1216_FOOTPRINT_TURN - the share of flank/rear a unit takes: a footprint-narrowed big-bodied warband turns to face (1 for men). */
export function turnOf(u) {
  const fp = STAGE.footprintOf ? STAGE.footprintOf(u) : 1;
  if (!(fp < 1)) return 1;
  return Math.pow(fp, SCALE.FOOTPRINT_TURN == null ? 1 : SCALE.FOOTPRINT_TURN);
}

export function meleeFactor(bf, attacker, defender) {
  const now = bf.tacticalTime || 0;
  let f = 1;
  const face = facingOf(attacker, defender);
  const turn = turnOf(defender);   // V1216_FOOTPRINT_TURN - 1 for men (and for every unit while FOOTPRINT_DEPLOY is off)
  if (face === 'flank') f *= 1 + 0.5 * turn;                             // flanks break men
  if (face === 'rear') f *= 1 + 1.0 * turn;                              // rears break them faster
  const dh = heightAt(bf, px(attacker), pz(attacker)) - heightAt(bf, px(defender), pz(defender));
  f *= 1 + Math.max(-0.25, Math.min(0.3, dh * 0.25));                    // the hill favours the man on top
  if (bf.siege && bf.siege.conform && bf.siege.conform.cls === 'summit' && defender.side === bf.siege.defender) f *= SUMMIT_HOLD;   // V1226_FIXES4_FC
  const charging = (attacker.clashTimer || 0) < 1.0;
  if (charging) f *= SLOPES.chargeFactor(bf, attacker, defender);   // V1217_SLOPES - the drop the charge runs down onto its foe (1 on the flat)
  const horse = kindOf(attacker) === KIND.horse;
  if (charging && horse) f *= defender.square ? 0.6 : 1.8;               // the charge's first shock; spears stop it
  else if (charging && (bf.formation && bf.formation[attacker.side] === 'hoshi')) f *= 1.3;
  if (horse && defender.square) f *= 0.7;                                // a hedge of spears keeps on stopping horse
  f *= 1 - 0.35 * Math.max(0, Math.min(1, attacker.fatigue || 0));      // tired men hit softer
  f *= terrorStrike(attacker, now);                                       // V1230_SKY_TERROR - a crowd lying flat strikes at half
  f *= terrorOpen(defender, now);                                         // V1230_SKY_TERROR_OPEN - a crowd split open by the shadow is struck in its gaps
  if ((defender.disorderUntil || 0) > now) f *= 1.3;                     // men who broke ranks to chase
  if ((defender._drillUntil || 0) > now) f *= 0.85;                      // V1156_FIELD_SCHOOLS — a drilled formation holds
  f *= STAGE.powerOf(attacker);                                             // V1206_MONSTER_STAGE — 1 for a man
  f *= rpsMultiplier(attacker, defender, true);
  f *= stoopBonus(attacker, defender) * flyerCounterMultiplier(attacker, defender, true);   // V1226_FIXES9_FC
  return Math.max(0.25, f);
}

/** Fatigue: running and fighting tire, standing rests. Returns the speed multiplier. */
export function tire(u, dt, moving, running) {
  let f = u.fatigue || 0;
  if (u.inCombat) f += 0.02 * dt;
  else if (running) f += 0.04 * dt;
  else if (!moving) f -= 0.03 * dt;
  u.fatigue = Math.max(0, Math.min(1, f));
  return (1 - 0.3 * u.fatigue) * (u.square ? 0.55 : 1);
}

/**
 * Morale: losses shake it, flanks and rears shake it faster, a nearby rout
 * shakes it once, the general's standard near at hand steadies it. Below
 * zero the unit breaks.
 */
/**
 * V1156_FRONTAGE_ADOPTED — routShare: a rout shakes a neighbour by the share of its own host that broke (0.48 x its
 * men0 over the host's: one of four companies 0.12, as before; one of nine 0.053; one of two 0.24; 0.03 to 0.24), and
 * reaches the companies beside it edge to edge when they have frontages. Measured, `_out/probe_frontage_trace_v1156.mjs`:
 * by company count and centre distance a break chained down a line of small companies (3.7 paces apart) and never
 * reached between big ones (11.8 apart). A probe may turn it off to compare.
 */
export const MORALE = { routShare: true };
/** V1168_REAR_WEIGHT — a striker this share of the struck company's men, or more, gives a flank or rear its full shock. */
export const REAR_SHARE = 0.25;

export function moraleTick(bf, dt) {
  const now = bf.tacticalTime || 0;
  for (const u of bf.units || []) {
    if (!u || u.men <= 0) continue;
    if (u.morale == null) u.morale = 1 + (bf.formation && bf.formation[u.side] === 'schiltron' && u.square ? 0.15 : 0);
    if (u.broken) { u._routAt = u._routAt || now; continue; }
    const lost = Math.max(0, (u._menPrev == null ? u.men : u._menPrev) - u.men);
    u._menPrev = u.men;
    let m = u.morale - (lost / Math.max(1, u.men0)) * 4.0;
    if (u.inCombat && u.combatTarget) {
      // V1168_REAR_WEIGHT — by the weight of the blow: full from a company a quarter this one's size or more.
      // V1169_HEAVIEST — every foe in contact this step counts (the field keeps them); each face at most one full blow.
      const foes = u._contactTick === bf.tick && u._contacts && u._contacts.length ? u._contacts : [u.combatTarget];
      let flankW = 0, rearW = 0;
      for (const c of foes) {
        const face = facingOf(c, u);
        const weight = c.men == null ? 1 : Math.max(0, Math.min(1, c.men / Math.max(1, u.men * REAR_SHARE)));
        if (face === 'flank') flankW += weight;
        if (face === 'rear') rearW += weight;
      }
      m -= (0.05 * dt * Math.min(1, flankW) + 0.12 * dt * Math.min(1, rearW)) * turnOf(u);   // V1216_FOOTPRINT_TURN - a loose blob of beasts turns to face
    }
    const friends = u.side === 'left' ? bf.left : bf.right;
    for (const o of friends) {
      if (o === u || !o.broken || o.men <= 0 || !o._routAt || now - o._routAt > 0.5) continue;
      // v10.95 — a rout shakes its neighbours once: per routing friend, not per frame
      if (!u._routsFelt) u._routsFelt = [];
      if (u._routsFelt.indexOf(o) >= 0) continue;
      // V1156_ROUT_EDGE — with frontages, the reach is edge to edge (shoulder to shoulder is near, whatever the size)
      const gapX = MORALE.routShare && u.frontW > 0 && o.frontW > 0 ? Math.max(0, Math.abs(px(o) - px(u)) - (u.frontW + o.frontW) / 2) : px(o) - px(u);
      if (Math.hypot(gapX, pz(o) - pz(u)) < 9) {
        // v11.20 — units under a commander banner's resolve are resilient to nearby routs
        const hostMen = MORALE.routShare ? friends.reduce((n, f) => n + ((f && f.men0) | 0), 0) : 0;   // V1156_ROUT_SHARE
        const routBase = MORALE.routShare ? Math.max(0.03, Math.min(0.24, 0.48 * (o.men0 | 0) / Math.max(1, hostMen))) : 0.12;
        const routPen = u.bannerResolve ? routBase * (1 - u.bannerResolve) : routBase;
        m -= routPen;
        u._routsFelt.push(o);
      }   // a rout spreads
    }
    const general = friends.find((o) => o && kindOf(o) === KIND.retinue && alive(o));
    if (general && Math.hypot(px(general) - px(u), pz(general) - pz(u)) < 10) m += 0.03 * dt;
    // v11.20 — War Regalia & Standards: Tactical banner morale aura (+10% combat resolve near commander banners)
    const commanderBanner = friends.find((o) => o && alive(o) && (o.isCommander || (o.regalia && o.regalia.isCommander) || kindOf(o) === KIND.retinue));
    if (commanderBanner) {
      const bannerDist = Math.hypot(px(commanderBanner) - px(u), pz(commanderBanner) - pz(u));
      if (bannerDist < 12) {
        const auraBonus = (commanderBanner.regalia && commanderBanner.regalia.aura) || 0.10;
        u.bannerResolve = auraBonus;
        if (!u.inCombat) m += 0.02 * dt;
      } else {
        u.bannerResolve = 0;
      }
    }
    if (!u.inCombat) m += 0.01 * dt;
    u.morale = Math.min(1.2, m);
    // fighting tires men where they stand; standing out of the press, they get their breath back
    if (u.inCombat) { u.fatigue = Math.min(1, (u.fatigue || 0) + 0.025 * dt); (u.tiredBy || (u.tiredBy = { climb: 0, run: 0, fight: 0, ground: 0 })).fight += 0.025 * dt; }   // V1225_FATIGUE - accounted to the fight
    else if ((u.speedShown || 0) < 0.15) u.fatigue = Math.max(0, (u.fatigue || 0) - 0.03 * dt);
  }
}

/** v11.20 — Resolve aura granted by standing near a commander's standard. */
export function bannerMoraleAura(bf, unit) {
  if (!bf || !unit || unit.broken) return 0;
  const friends = unit.side === 'left' ? bf.left : bf.right;
  if (!friends) return 0;
  const commander = friends.find((o) => o && alive(o) && (o.isCommander || (o.regalia && o.regalia.isCommander) || kindOf(o) === KIND.retinue));
  if (!commander) return 0;
  const dist = Math.hypot(px(commander) - px(unit), pz(commander) - pz(unit));
  return dist < 12 ? ((commander.regalia && commander.regalia.aura) || 0.10) : 0;
}

/** Arrows into woods find the trees first. */
export function coverFactor(bf, target) {
  const gr = bf && bf.ground;
  if (!gr || typeof gr.at !== 'function') return 1;
  return gr.at(px(target), pz(target)).wood ? 0.5 : 1;
}

/** A quiver holds so many volleys; an engine so many stones. */
export function ammoOf(u) {
  const k = u && u.fig && u.fig.shot && u.fig.shot.kind;
  return k === 'siege' ? 8 : 14;
}

export function selfCheck() {
  const problems = [];
  const mk = (side, i, kind, x, z, extra = {}) => Object.assign({ side, i, fig: { kind, name: `${side}${i}` }, men: 1000, men0: 1000, ax: x, az: z, dir: side === 'left' ? 1 : -1, broken: false }, extra);
  const bf = {
    tacticalTime: 10, g: { relief: 1 },
    ground: { at: (x, z) => ({ h: z > 3 && z < 7 ? 1.5 : 0, wood: x > 20 }) },
    left: [mk('left', 0, 0, -6, -10), mk('left', 1, 0, 0, -10), mk('left', 2, 1, 6, -10), mk('left', 3, 4, 3, -10)],
    right: [mk('right', 0, 0, -6, 10), mk('right', 1, 1, 6, 10)],
  };
  bf.units = bf.left.concat(bf.right);
  // formations: offered by the field, and they move the line
  const offers = formationOffers(bf, 'left').map((f) => f.id);
  if (!offers.includes('line') || !offers.includes('schiltron')) problems.push(`the formations offered are wrong: ${offers.join(',')}`);
  if (!offers.includes('reverse_slope')) problems.push('a crest between the lines did not offer the reverse slope');
  const z0 = bf.left.map((u) => u.az).join(',');
  applyFormation(bf, 'left', 'hoshi');
  if (bf.left.map((u) => u.az).join(',') === z0) problems.push('the arrowhead did not move the line');
  applyFormation(bf, 'left', 'line');
  if (bf.left.map((u) => u.az).join(',') !== z0) problems.push('the line did not return the line to its place');
  // facing: a blow from behind is the rear
  const def = mk('right', 5, 0, 0, 0, { heading: Math.PI });   // facing -z
  if (facingOf({ ax: 0, az: -3 }, def) !== 'front' || facingOf({ ax: 0, az: 3 }, def) !== 'rear' || facingOf({ ax: 3, az: 0 }, def) !== 'flank') problems.push('the facing is wrong');
  // the lore as numbers
  const horse = mk('left', 9, 1, 0, 3, { clashTimer: 0.2 });
  const plainF = meleeFactor(bf, horse, mk('right', 6, 0, 0, 0, { heading: 0 }));
  const squareF = meleeFactor(bf, horse, mk('right', 7, 0, 0, 0, { heading: 0, square: true }));
  if (!(plainF > squareF * 2)) problems.push('spears did not stop the horse');
  const uphill = meleeFactor(bf, mk('left', 10, 0, 0, 0), mk('right', 8, 0, 0, 5, { heading: Math.PI }));
  const downhill = meleeFactor(bf, mk('left', 11, 0, 0, 5), mk('right', 9, 0, 0, 0, { heading: 0 }));
  if (!(downhill > uphill)) problems.push('the hill does not favour the man on top');
  const tired = mk('left', 12, 0, 0, 0, { fatigue: 1 });
  if (!(meleeFactor(bf, tired, def) < meleeFactor(bf, mk('left', 13, 0, 0, 0), def))) problems.push('tired men did not hit softer');
  if (coverFactor(bf, { ax: 25, az: 0 }) !== 0.5 || coverFactor(bf, { ax: 0, az: 0 }) !== 1) problems.push('the woods do not turn arrows');
  // morale: a flank attack shakes harder than a front one; a rout spreads
  const a = mk('left', 20, 0, 0, 0, { inCombat: true, heading: 0 }), b = mk('left', 21, 0, 0, 0, { inCombat: true, heading: 0 });
  a.combatTarget = { ax: 3, az: 0 }; b.combatTarget = { ax: 0, az: 3 };
  const mb = { tacticalTime: 1, left: [a, b], right: [], units: [a, b] };
  moraleTick(mb, 1); moraleTick(mb, 1);
  if (!(a.morale < b.morale)) problems.push('a flank attack did not shake harder than a front one');
  // V1168_REAR_WEIGHT — forty-five men behind a block of fourteen hundred shake it less than four hundred do
  const big1 = mk('left', 24, 0, 0, 0, { inCombat: true, heading: 0, men: 1455, men0: 1455 });
  const big2 = mk('left', 25, 0, 0, 0, { inCombat: true, heading: 0, men: 1455, men0: 1455 });
  big1.combatTarget = { ax: 0, az: -3, men: 45 }; big2.combatTarget = { ax: 0, az: -3, men: 400 };
  const weighed = { tacticalTime: 1, left: [big1, big2], right: [], units: [big1, big2] };
  moraleTick(weighed, 1); moraleTick(weighed, 1);
  if (!(big1.morale > big2.morale)) problems.push('a handful behind a great block shook it as hard as a company did');
  // V1169_HEAVIEST — two small companies behind weigh as their sum; a company in front adds nothing to the rear
  const pair = mk('left', 26, 0, 0, 0, { inCombat: true, heading: 0, men: 1455, men0: 1455 });
  const lone = mk('left', 27, 0, 0, 0, { inCombat: true, heading: 0, men: 1455, men0: 1455 });
  const r45 = { ax: 0, az: -3, men: 45 }, front = { ax: 0, az: 3, men: 900 };
  pair.combatTarget = front; pair._contacts = [front, r45, { ax: 0.5, az: -3, men: 45 }]; pair._contactTick = 7;
  lone.combatTarget = front; lone._contacts = [front, r45]; lone._contactTick = 7;
  const twoBehind = { tick: 7, tacticalTime: 1, left: [pair, lone], right: [], units: [pair, lone] };
  moraleTick(twoBehind, 1);
  if (!(pair.morale < lone.morale)) problems.push('two companies behind shook a block no harder than one');
  const runner = mk('left', 22, 0, 2, 0, { broken: true, _routAt: 5 });
  const steady = mk('left', 23, 0, 0, 0, { morale: 1 });
  const rb = { tacticalTime: 5.2, left: [runner, steady], right: [], units: [runner, steady] };
  moraleTick(rb, 0.05);
  if (!(steady.morale < 0.95)) problems.push('a rout beside a block did not shake it');
  // v11.20 — war regalia and banner morale aura
  const generalStandard = mk('left', 24, 0, 0, 0, { isCommander: true, regalia: { aura: 0.10, isCommander: true } });
  const guardUnit = mk('left', 25, 0, 2, 0, { morale: 1.0 });
  const bb = { tacticalTime: 2, left: [generalStandard, guardUnit], right: [], units: [generalStandard, guardUnit] };
  moraleTick(bb, 1.0);
  if (guardUnit.bannerResolve !== 0.10) problems.push('banner morale aura did not attach to guard unit');
  if (bannerMoraleAura(bb, guardUnit) !== 0.10) problems.push('bannerMoraleAura helper returned unexpected value');
  // manoeuvres: envelopment offered when the foot is held and the horse is free
  bf.left[0].inCombat = true; bf.left[0].combatTarget = bf.right[0]; bf.right[0].inCombat = true;
  const mo = manoeuvreOffers(bf, 'left', 9, 15).map((o) => o.id);
  if (!mo.includes('envelop')) problems.push(`envelopment not offered with the foot held and the horse free (${mo.join(',')})`);
  const env = manoeuvreOffers({ ...bf, _offeredAt: {} }, 'left', 9, 15).find((o) => o.id === 'envelop');
  if (env) {
    applyManoeuvre(bf, env);
    const h = bf.left[2];
    if (h.order !== 'move' || !(h.targetZ > bf.right[0].az)) problems.push('the envelopment did not send the horse behind them');
    if (!h._playerOrder || h._siegeSteer) problems.push('a manoeuvre did not count as the general\'s order');
    if (!(bf.orderArrows && bf.orderArrows.length)) problems.push('the manoeuvre left no arrow to draw');
    if (manoeuvreOffers(bf, 'left', 9, 15).some((o) => o.id === 'envelop')) problems.push('a manoeuvre just taken was offered again at once');
  }
  return problems;
}
