// ============================================================================
// FATIGUE - V1225_FATIGUE (Riders 12.25, Claude Fable 5.2). HOW FRESH A COMPANY IS, WHAT TIRED IT, AND A MARK THAT SHOWS IT.
//
// Douglas, 2026-11-14: "now that we are going up or down hills lets add whether units are exhausted and what tires them out"; "in the
// total war battle sense. they would start out fresh". (The classic games showed it by a little stack of symbols beside the unit; ours
// is our own mark, THE BREATH: four pips by the company's banner, emptying from the top and turning from green to red.)
//
// WHAT WAS THERE (fieldcraft.tire, v10.92, unchanged): u.fatigue 0..1, 0 at the start of every battle; fighting tires (+0.02 a second),
// running tires (+0.04), standing rests (-0.03); a tired company is slower (to x0.7) and hits softer (to x0.65). Nothing showed it, and
// a climb cost nothing.
// WHAT THIS ADDS:
//   THE CLIMB TIRES. Walking or running UP a grade adds CLIMB_K x the grade a second (a 22-degree hill: as tiring as running; a face:
//   four times that), spared by the body's hill vigour (hillvigour: a beast climbs fresher, a flyer is not tired by ground at all).
//   Picking a way DOWN a steep descent (past grade 0.6) tires a little. HEAVY GROUND tires: wading, mire, thicket, broken rock, by how
//   much it slows the pace.
//   A company on the march does not rest: only standing does (as before).
//   WHAT TIRED IT is kept per company (u.tiredBy: the climb, the run, the fight, the ground), so the mark can say why.
//   FIVE STATES, by name: fresh, warmed, winded, tired, spent.
// PURE: no imports. The knob setFatigue(false) stops the new costs (12.24's rules stand) and hides the mark.
// ============================================================================

export const MARK = 'V1225_FATIGUE';
let ON = true;
export function setFatigue(v) { ON = !!v; return ON; }
export function fatigueOn() { return ON; }

export const CLIMB_K = 0.1;          // fatigue a second per unit of uphill grade: grade 0.4 (22 degrees) = 0.04, the same as running
export const DESCENT_FROM = 0.6, DESCENT_K = 0.03;   // a steep descent: past this grade, this much a second per unit of grade beyond it
export const GROUND_K = 0.05;        // heavy ground: this much a second at a pace of 0 (wading at 0.45 of the pace: 0.0275)

/** The five states, freshest first: [upper bound of fatigue, name, pips left of four, colour]. */
export const STATES = Object.freeze([
  { under: 0.15, name: 'fresh', pips: 4, ink: '#7bd88f' },
  { under: 0.35, name: 'warmed', pips: 3, ink: '#b8d86a' },
  { under: 0.6, name: 'winded', pips: 2, ink: '#e8c15a' },
  { under: 0.85, name: 'tired', pips: 1, ink: '#e08a4a' },
  { under: Infinity, name: 'spent', pips: 0, ink: '#d9534f' },
]);
export function stateOf(u) {
  const f = Math.max(0, Math.min(1, (u && u.fatigue) || 0));
  return STATES.find((s) => f < s.under) || STATES[STATES.length - 1];
}

const CAUSES = Object.freeze({ climb: 'the climb', run: 'the run', fight: 'the fight', ground: 'the heavy ground' });
const add = (u, cause, amount) => {
  if (!(amount > 0)) return;
  u.fatigue = Math.max(0, Math.min(1, (u.fatigue || 0) + amount));
  const by = u.tiredBy || (u.tiredBy = { climb: 0, run: 0, fight: 0, ground: 0 });
  by[cause] += amount;
};

/**
 * What a step of movement costs beyond fieldcraft.tire: the climb, a steep descent, heavy ground. `grade` is the rise over the run
 * along the company's heading (+ uphill), `groundPace` what the ground itself makes of its pace (sites.terrainPace: 1 on good ground),
 * `vigour` its hill vigour (hillvigour; null = a man). Returns what was added.
 */
export function onMove(u, dt, grade, groundPace = 1, vigour = null) {
  if (!ON || !u || !(dt > 0)) return 0;
  const before = u.fatigue || 0;
  if (!(vigour && vigour.flies)) {
    const spared = vigour ? Math.max(-0.5, Math.min(1, vigour.climb || 0)) : 0;
    if (grade > 0) add(u, 'climb', CLIMB_K * grade * (1 - spared) * dt);
    else if (-grade > DESCENT_FROM) add(u, 'climb', DESCENT_K * (-grade - DESCENT_FROM) * (1 - spared) * dt);
    if (groundPace < 1) add(u, 'ground', GROUND_K * (1 - groundPace) * dt);
  }
  return (u.fatigue || 0) - before;
}

/** Keep the account of what fieldcraft.tire itself added this step (the run, the fight): call with the fatigue from before it ran. */
export function account(u, fatigueBefore, running) {
  if (!ON || !u) return;
  const gained = (u.fatigue || 0) - (fatigueBefore || 0);
  if (!(gained > 0)) return;
  const by = u.tiredBy || (u.tiredBy = { climb: 0, run: 0, fight: 0, ground: 0 });
  by[u.inCombat ? 'fight' : (running ? 'run' : 'fight')] += gained;
}

/** What tired a company most, in words; null while it is fresh. */
export function tiredByWhat(u) {
  const by = u && u.tiredBy;
  if (!by || stateOf(u).pips === 4) return null;
  const top = Object.keys(by).reduce((a, b) => (by[b] > by[a] ? b : a), 'climb');
  return by[top] > 0 ? CAUSES[top] : null;
}

/** The line for a company: "winded by the climb". */
export function lineOf(u) {
  const s = stateOf(u), why = tiredByWhat(u);
  return why ? `${s.name} by ${why}` : s.name;
}

/**
 * THE BREATH: four pips in a column at (x, y), `size` tall in all, the freshest state all four lit; they go out from the top as the
 * company tires and the whole column takes the state's colour; a spent company's column is four hollow pips in red.
 */
export function paintBreath(ctx, u, x, y, size) {
  if (!ON || !ctx || !u) return false;
  const s = stateOf(u), n = 4, gap = Math.max(1, size * 0.06), h = (size - gap * (n - 1)) / n, w = Math.max(2, size * 0.16);
  ctx.save();
  for (let k = 0; k < n; k++) {
    const lit = k >= n - s.pips;   // the bottom pips stay lit longest
    const py = y + k * (h + gap);
    ctx.fillStyle = 'rgba(6,7,12,0.75)'; ctx.fillRect(x - 0.5, py - 0.5, w + 1, h + 1);
    if (lit) { ctx.fillStyle = s.ink; ctx.fillRect(x, py, w, h); }
    else { ctx.strokeStyle = s.ink; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, py + 0.5, Math.max(1, w - 1), Math.max(1, h - 1)); }
  }
  ctx.restore();
  return true;
}

export function selfCheck() {
  const p = [];
  if (stateOf({}).name !== 'fresh' || stateOf({ fatigue: 0.5 }).name !== 'winded' || stateOf({ fatigue: 1 }).name !== 'spent') p.push('the states are off');
  const man = { fatigue: 0 }, beast = { fatigue: 0 }, bird = { fatigue: 0 }, level = { fatigue: 0 };
  for (let i = 0; i < 200; i++) { onMove(man, 0.05, 0.4, 1, null); onMove(beast, 0.05, 0.4, 1, { climb: 0.6 }); onMove(bird, 0.05, 1.5, 0.45, { climb: 1, flies: true }); onMove(level, 0.05, 0, 1, null); }
  if (!(Math.abs(man.fatigue - 0.4) < 1e-6)) p.push(`ten seconds up a 22-degree hill should cost 0.4, not ${man.fatigue}`);
  if (!(beast.fatigue > 0 && beast.fatigue < man.fatigue * 0.5)) p.push('a vigorous body should climb fresher');
  if (bird.fatigue !== 0 || level.fatigue !== 0) p.push('a flyer, and a march on the level, should cost nothing here');
  if (tiredByWhat(man) !== 'the climb' || lineOf(man) !== 'winded by the climb' || lineOf(level) !== 'fresh') p.push('what tired it is not told');
  { const wader = { fatigue: 0 }; for (let i = 0; i < 200; i++) onMove(wader, 0.05, 0, 0.45, null); if (!(wader.fatigue > 0.2 && tiredByWhat(wader) === 'the heavy ground')) p.push('heavy ground should tire'); }
  { const down = { fatigue: 0 }, gentle = { fatigue: 0 }; for (let i = 0; i < 200; i++) { onMove(down, 0.05, -1.4, 1, null); onMove(gentle, 0.05, -0.3, 1, null); } if (!(down.fatigue > 0 && gentle.fatigue === 0)) p.push('only a steep descent should tire'); }
  { const u = { fatigue: 0.3, inCombat: false }; account(u, 0.1, true); if (!(u.tiredBy && Math.abs(u.tiredBy.run - 0.2) < 1e-9)) p.push('the run is not accounted'); }
  const was = ON; setFatigue(false); const off = onMove({ fatigue: 0 }, 1, 1, 0.5, null) === 0 && paintBreath({}, {}, 0, 0, 10) === false; setFatigue(was);
  if (!off) p.push('the knob must restore 12.24');
  return p;
}
