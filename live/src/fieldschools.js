// ============================================================================
// THE TRADITIONS ON THE FIELD — v11.56. The ten retinue traditions of
// retinuemagic.js, each with a working on the great field.
//
// Owed since 11.54: "the ten traditions reaching the field and naming the card
// (company wings are aggregates without a school)". A house's wings now carry
// its household schools (retinuemagic.householdSchools, the same two or three
// the board reads); the rider's company carries the schools its followers
// actually practise (Game.schoolsPresent). This file says what each does when
// a wing that carries it is on the field. Like STRATEGIC, deliberately small:
// a house with three schools should be a house you notice in a battle, not one
// you cannot fight. Each working keeps its tradition's lore line:
//
//   chirurgy     Mends by taking the hurt into herself. The wing pays a few of
//                its own men to bring back more in the most-hurt friend near it.
//   hedgecraft   A satchel of cantrips prepared before the ride: three small
//                bursts at the nearest foe in reach, then spent.
//   plainsong    Builds while nothing interrupts him: six seconds out of the
//                press (the marching air before the lines meet; measured, a
//                reserve is in the press by eight) and the friends around take
//                heart; the press breaks it.
//   ironwork     Touches tack, not flesh: horse near it get their wind back.
//   beastspeech  Calls what is already out there: the dogs harry the nearest
//                foe, a few men and its ranks for a moment.
//   precedent    Cites a rule until it becomes true: the nearest foe loses heart,
//                and the citer pays a little, as citing always costs.
//   lamplight    Shows what is there. Never harms anything, and runs out:
//                friendly shooters near it see further while the oil lasts.
//   drill        No fuel and no magic: the wing and the friends at its shoulder
//                take less from the melee. A formation that holds.
//   larceny      Only works on somebody who is busy with you: a foe in contact
//                with it loses men and wind, now and then.
//   vault        Spends borrowed momentum: in contact, now and then, the wing
//                strikes as if it had just charged.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   SCHOOL_FIELD                     each working's period, reach and line
//   tick(bf, dt)                     after advanceTactical (the game calls it,
//                                    like SIEGE.tick); fills bf.workings
//   drain(bf)                        the workings since last asked, for the log
//   selfCheck()
// ============================================================================

import { killMarks, isShooter } from './battlefield.js';

export const SCHOOL_FIELD = {
  chirurgy:    { every: 9,  reach: 7,  glyph: '+', ink: '#ff7a7a', line: (w, t) => `The chirurgeons of ${w} bleed themselves to close the wounds of ${t}.` },
  hedgecraft:  { every: 6,  reach: 6,  glyph: '*', ink: '#9fd8ff', charges: 3, line: (w, t) => `${w} spends a prepared cantrip on ${t}.` },
  plainsong:   { every: 6,  reach: 9,  glyph: '♪', ink: '#e6d4ff', line: (w) => `The long note of ${w} is held to its end; the line around it takes heart.` },
  ironwork:    { every: 1,  reach: 8,  glyph: '¤', ink: '#c8c0b0', line: (w) => `The farriers with ${w} see to the horses between charges.` },
  beastspeech: { every: 10, reach: 10, glyph: 'ж', ink: '#c9a86a', line: (w, t) => `${w} whistles, and the dogs that were always implied go for ${t}.` },
  precedent:   { every: 12, reach: 9,  glyph: '§', ink: '#e8c268', line: (w, t) => `${w} cites a rule at ${t} until it becomes true.` },
  lamplight:   { every: 1,  reach: 9,  glyph: '☼', ink: '#ffe08a', oil: 60, line: (w) => `The lamplighters of ${w} show the archers what is there.` },
  drill:       { every: 1,  reach: 5,  glyph: '≡', ink: '#8fd694', line: (w) => `${w} holds its drill; the formation does not give.` },
  larceny:     { every: 8,  reach: 0,  glyph: '¢', ink: '#b39ddb', line: (w, t) => `${w} works on ${t} while it is busy with them.` },
  vault:       { every: 15, reach: 0,  glyph: '↑', ink: '#ff9a4a', line: (w) => `${w} spends borrowed momentum and strikes as if fresh from the charge.` },
};

const alive = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
const px = (u) => (u.vx != null ? u.vx : u.ax);
const pz = (u) => (u.vz != null ? u.vz : u.az);
const dist = (a, b) => Math.hypot(px(a) - px(b), pz(a) - pz(b));
/** Between friends, shoulder to shoulder is near whatever the size: the gap between frontages (as the rout's reach, v11.56). */
const gap = (a, b) => Math.hypot(Math.max(0, Math.abs(px(a) - px(b)) - ((a.frontW || 0) + (b.frontW || 0)) / 2), pz(a) - pz(b));
const nameOf = (u) => (u.fig && u.fig.name) || 'a company';
const isHorse = (u) => ((u.fig && u.fig.kind) | 0) === 1 || /horse|lance|cavalry|knight/i.test(String((u.fig && (u.fig.job || u.fig.name)) || ''));

function nearest(list, u, reach) {
  let best = null, bd = Infinity;
  for (const f of list) { if (!alive(f)) continue; const d = dist(f, u); if (d < bd) { bd = d; best = f; } }
  return best && bd <= reach ? best : null;
}
function mend(f, n) {
  const back = Math.max(0, Math.min(n, (f.men0 | 0) - (f.men | 0)));
  if (!back) return 0;
  f.men += back;
  f.marks = Math.max(f.marks | 0, Math.ceil((f.marks0 | 0) * (f.men / Math.max(1, f.men0 | 0))));
  if (f._menPrev != null) f._menPrev = f.men;   // the morale tick does not read a mending as a loss in reverse
  return back;
}
function mark(bf, u, target, S, school, text) {
  const now = bf.tacticalTime || 0;
  (bf.workings || (bf.workings = [])).push({ side: u.side, i: u.i, school, at: now, text });
  const t = target || u;
  // V1157_SCHOOL_FX — the working as a picture: the game draws bf.schoolFx by school (see Game.paintSchoolFx)
  (bf.schoolFx || (bf.schoolFx = [])).push({ school, side: u.side, x0: px(u), z0: pz(u), x1: px(t), z1: pz(t), born: now, life: school === 'beastspeech' ? 1.6 : 1.2, ink: S.ink });
  if (bf.schoolFx.length > 60) bf.schoolFx.splice(0, bf.schoolFx.length - 60);
  (bf.volleys || (bf.volleys = [])).push({ x0: px(u), z0: pz(u), x1: px(t), z1: pz(t), glyph: S.glyph, ink: S.ink, kind: `school-${school}`,
    style: target && target !== u ? 'arc' : 'beam', born: now, life: 0.7, target: null, kill: 0, applied: true });
}

/** One step of the traditions, after the field's own step. */
export function tick(bf, dt) {
  if (!bf || !bf.units || bf.resolved) return;
  const now = bf.tacticalTime || 0;
  const step = Math.min(0.05, Math.max(0.001, dt || 0.016));
  for (const u of bf.units) { u._lit = false; }
  for (const u of bf.units) {
    const school = u.fig && u.fig.school;
    const S = school && SCHOOL_FIELD[school];
    if (!S || !alive(u)) continue;
    const friends = (u.side === 'left' ? bf.left : bf.right).filter(alive);
    const foes = (u.side === 'left' ? bf.right : bf.left).filter(alive);
    const st = u._school || (u._school = { next: (u.i | 0) % 3, built: 0, charges: S.charges | 0, oil: S.oil || 0 });
    // the always-on workings, every step
    if (school === 'drill') { for (const f of friends) if (gap(f, u) <= S.reach) f._drillUntil = now + 1.2; }
    if (school === 'lamplight' && st.oil > 0) {
      let lit = 0;
      for (const f of friends) if (isShooter(f) && gap(f, u) <= S.reach) { f._lit = true; lit++; }
      if (lit) st.oil -= step;   // the oil burns only while it shows somebody something
    }
    if (school === 'ironwork') { for (const f of friends) if ((f === u || isHorse(f)) && gap(f, u) <= S.reach) f.fatigue = Math.max(0, (f.fatigue || 0) - 0.04 * step); }
    if (school === 'plainsong') { st.built = u.inCombat ? 0 : st.built + step; }
    // the timed workings
    if (now < st.next) continue;
    st.next = now + S.every;
    if (school === 'chirurgy') {
      let worst = null, wf = 0.9;
      for (const f of friends) { if (f === u || gap(f, u) > S.reach) continue; const fr = f.men / Math.max(1, f.men0); if (fr < wf) { wf = fr; worst = f; } }
      if (worst && u.men > 20) {
        const cost = Math.max(1, Math.round(u.men0 * 0.01));
        killMarks(bf, u, cost);
        mend(worst, Math.max(1, Math.round(worst.men0 * 0.025)));
        mark(bf, u, worst, S, school, S.line(nameOf(u), nameOf(worst)));
      }
    } else if (school === 'hedgecraft') {
      if (st.charges <= 0) continue;
      const t = nearest(foes, u, S.reach);
      if (!t) { st.next = now + 1; continue; }
      st.charges--;
      killMarks(bf, t, Math.max(1, Math.round(t.men * 0.012)));
      t.slowUntil = now + 1.5;
      mark(bf, u, t, S, school, S.line(nameOf(u), nameOf(t)) + (st.charges ? '' : ' The satchel is empty.'));
    } else if (school === 'plainsong') {
      if (st.built < S.every) { st.next = now + 1; continue; }
      st.built = 0;
      for (const f of friends) if (gap(f, u) <= S.reach && f.morale != null) f.morale = Math.min(1.2, f.morale + 0.12);
      mark(bf, u, null, S, school, S.line(nameOf(u)));
    } else if (school === 'beastspeech') {
      const t = nearest(foes, u, S.reach);
      if (!t) { st.next = now + 2; continue; }
      killMarks(bf, t, Math.max(1, Math.round(t.men * 0.008)));
      t.disorderUntil = Math.max(t.disorderUntil || 0, now + 1.5);
      mark(bf, u, t, S, school, S.line(nameOf(u), nameOf(t)));
    } else if (school === 'precedent') {
      const t = nearest(foes, u, S.reach);
      if (!t) { st.next = now + 2; continue; }
      if (t.morale != null) t.morale -= 0.10;
      if (u.morale != null) u.morale -= 0.03;
      mark(bf, u, t, S, school, S.line(nameOf(u), nameOf(t)));
    } else if (school === 'larceny') {
      const t = u.inCombat && u.combatTarget && alive(u.combatTarget) ? u.combatTarget : null;
      if (!t) { st.next = now + 1; continue; }
      killMarks(bf, t, Math.max(1, Math.round(t.men * 0.01)));
      t.fatigue = Math.min(1, (t.fatigue || 0) + 0.1);
      if (t.power != null) t.power = 0;
      mark(bf, u, t, S, school, S.line(nameOf(u), nameOf(t)));
    } else if (school === 'vault') {
      if (!u.inCombat) { st.next = now + 1; continue; }
      u.clashTimer = 0;
      mark(bf, u, u.combatTarget || null, S, school, S.line(nameOf(u)));
    } else if (school === 'drill' || school === 'ironwork' || school === 'lamplight') {
      // said once, when it first tells
      if (!st.said && (school !== 'lamplight' || friends.some((f) => f._lit))) { st.said = true; mark(bf, u, null, S, school, S.line(nameOf(u))); }
    }
  }
}

/** The workings since last asked (each school's first working on each side said in full, the rest counted). */
export function drain(bf) {
  if (!bf || !bf.workings || !bf.workings.length) return [];
  const out = [];
  const said = bf._schoolSaid || (bf._schoolSaid = {});
  for (const w of bf.workings.splice(0)) {
    const key = `${w.side}:${w.school}`;
    said[key] = (said[key] | 0) + 1;
    if (said[key] === 1) out.push(w);
  }
  return out;
}

export function selfCheck() {
  const problems = [];
  const names = ['chirurgy', 'hedgecraft', 'plainsong', 'ironwork', 'beastspeech', 'precedent', 'lamplight', 'drill', 'larceny', 'vault'];
  for (const n of names) if (!SCHOOL_FIELD[n] || typeof SCHOOL_FIELD[n].line !== 'function') problems.push(`no working for ${n}`);
  // a tiny field, by hand: a chirurgy wing beside a hurt friend mends it at its own cost
  const g = { file: 0.9, rank: 0.8 };
  const mk = (side, i, men, extra) => Object.assign({ side, i, men, men0: men, marks: 10, marks0: 10, files: 3, g, dir: side === 'left' ? 1 : -1, ax: i * 2, az: side === 'left' ? -3 : 3, morale: 1, fig: { name: `${side}${i}`, form: 0 } }, extra || {});
  const a = mk('left', 0, 1000, { fig: { name: 'healers', school: 'chirurgy', form: 0 } });
  const b = mk('left', 1, 1000); b.men = 600;
  const c = mk('right', 0, 1000);
  const bf = { units: [a, b, c], left: [a, b], right: [c], tacticalTime: 1, seed: 1, corpses: [], g: { attrition: true } };
  tick(bf, 0.05);
  if (!(b.men > 600) || !(a.men < 1000)) problems.push(`chirurgy did not trade: healers ${a.men}, friend ${b.men}`);
  if (!drain(bf).length) problems.push('the working was not recorded');
  // hedgecraft runs out
  const h = mk('left', 0, 1000, { fig: { name: 'hedge', school: 'hedgecraft', form: 0 } });
  const f2 = mk('right', 0, 1000, { ax: 0, az: 0 });
  const bf2 = { units: [h, f2], left: [h], right: [f2], tacticalTime: 0, seed: 1, corpses: [], g: { attrition: true } };
  for (let t = 0; t < 60; t += 0.05) { bf2.tacticalTime = t; tick(bf2, 0.05); }
  if (h._school.charges !== 0 || drain(bf2).length !== 1) problems.push('hedgecraft did not spend exactly its satchel');
  return problems;
}
