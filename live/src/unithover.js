// ============================================================================
// UNITHOVER - V1230_UNIT_HOVER (Riders 12.30, Claude Opus 5.5). The Great Field tells you what a company is when the pointer rests on it.
//
// Douglas, 2026-11-16: "hover tooltip over the units whether enemy or friendly that they have the same hover tooltip info like 'cavalry
// 23 LEFT IMPETUOUS WINDED' that medieval total war 1 has ... the font of this be exactly vector light faint font yet luminescent and
// thin like Asteroids and Battlezone ... noninfringingly our own"; "that same metadata approximately as the unit hover had in the battle
// map fights in MTW 1 but scoped to the pertinent details in OUR game's in-universe"; "it has their morale like 'WAVERING' etc".
//
// WHAT THE CLASSIC SHOWED (fan wiki, forums.totalwar.org "MTW Morale" / "MTW Fatigue"): the kind of unit, the men left, and its state -
// five morale states (impetuous, steady, uncertain, wavering, routing) and five of fatigue (fresh, tired, quite tired, exhausted,
// completely exhausted). OURS, from what this field already keeps:
//   line 1  THE KIND AND THE MEN LEFT   the field's own archetype label (horse, flyers, pikes, archers, levy...) and u.men: "FLYERS 480 LEFT"
//   line 2  NERVE  BREATH  WHAT IT DOES   five states of nerve from u.morale (EAGER, STEADY, UNSURE, WAVERING; ROUTING when broken),
//                                          the five of fatigue.js (FRESH, WARMED, WINDED, TIRED, SPENT), then ALOFT, IN MELEE, RUNNING,
//                                          HOLDING FIRE, SLOWED as they are true
//   line 3  WHO                         its name, the rider's own wing, the mount it rides (a named mount: "ON THE TEMPEST ROC")
//   line 4  WHY                         what tired it ("WINDED BY THE CLIMB"), volleys left, the sky's terror (GONE TO GROUND,
//                                          SCATTERING, PANIC), the Djinn considering
// Drawn in the beam letters (vectorfont.js): cyan-white for yours, ember for theirs, a warning amber/red when nerve goes.
// Knob: setUnitHover(false) hides it. Headless-safe: nothing here draws without a canvas.
// ============================================================================
import { drawText, measure } from './vectorfont.js';
import { stateOf as breathOf } from './fatigue.js';
import { troopArchetype } from './battlefield.js';
import { isFlyingUnit, mountEntryOf } from './mounttraits.js';
import { stateOf as terrorOf } from './skyterror.js';

export const MARK = 'V1230_UNIT_HOVER';
let ON = true;
export function setUnitHover(v) { ON = !!v; return ON; }
export function unitHoverOn() { return ON; }

export const PICK_PX = 26;       // the pointer within this many px of a mark's feet (or its lifted body) picks it
export const SIZE = 10;          // the beam letters' cap height, px
export const INK = Object.freeze({ yours: '#a8f0ff', theirs: '#ffb49a', warn: '#ffd27a', bad: '#ff7a6a', dim: '#8fb8c8' });

/** Five states of nerve from the field's morale (1 at the start, up to 1.2; below 0 the company breaks). */
export const NERVE = Object.freeze([
  { from: 1.05, word: 'EAGER' },
  { from: 0.6, word: 'STEADY' },
  { from: 0.3, word: 'UNSURE' },
  { from: -Infinity, word: 'WAVERING' },
]);
export function nerveOf(u) {
  if (!u) return 'STEADY';
  if (u.broken || u.order === 'rout') return 'ROUTING';
  const m = u.morale == null ? 1 : u.morale;
  return (NERVE.find((s) => m >= s.from) || NERVE[NERVE.length - 1]).word;
}
const TERROR_WORD = Object.freeze({ ground: 'GONE TO GROUND', scatter: 'SCATTERING', panic: 'PANIC IN THE RANKS' });
const CAUSE_WORD = Object.freeze({ climb: 'THE CLIMB', run: 'THE RUN', fight: 'THE FIGHT', ground: 'THE HEAVY GROUND' });

/** The lines a company's hover shows, as [{ text, ink }] rows (pure: a harness reads it). */
export function linesOf(u, bf, now = 0) {
  if (!u) return [];
  const yours = u.side === 'left';
  const ink = yours ? INK.yours : INK.theirs;
  let kind = 'company';
  try { const a = troopArchetype(u.fig || {}); kind = (a && a.label) || kind; } catch (_) { /* a company */ }
  if (u.fig && u.fig.kind === 4) kind = 'levy';
  const rows = [{ text: `${kind} ${Math.max(0, u.men | 0)} LEFT`.toUpperCase(), ink }];
  const nerve = nerveOf(u), breath = breathOf(u).name.toUpperCase();
  const does = [];
  if (isFlyingUnit(u) && (u._skyLifted || u._skyNow != null)) does.push('ALOFT');
  if (u.inCombat && !u.broken) does.push('IN MELEE');
  else if (u.pace === 'run') does.push('RUNNING');
  if (u.holdFire) does.push('HOLDING FIRE');
  if ((u.slowUntil || 0) > now && !terrorOf(u, now)) does.push('SLOWED');
  rows.push({ text: [nerve, breath].concat(does.slice(0, 2)).join('  '), ink: nerve === 'ROUTING' ? INK.bad : nerve === 'WAVERING' ? INK.warn : ink });
  const who = [];
  if (u.isCommander && yours) who.push('YOUR OWN WING');
  else if (u.name) who.push(String(u.name).toUpperCase().slice(0, 26));
  let me = null; try { me = mountEntryOf(u); } catch (_) { me = null; }
  if (me && me.name) who.push('ON THE ' + String(me.name).toUpperCase().replace(/^THE /, '').replace(/[’']/g, "'").slice(0, 24));
  if (who.length) rows.push({ text: who.join(' - '), ink: INK.dim });
  const why = [];
  const tr = terrorOf(u, now); if (tr) why.push(TERROR_WORD[tr]);
  if (u._colourTaken) why.unshift('COLOURS TAKEN');   // V1231_COLOUR_TAKEN - the Sable took its standard-bearer
  if ((u._mullUntil || 0) > now) why.push('THE DJINN CONSIDERS');
  const by = u.tiredBy; const f = u.fatigue || 0;
  if (by && f >= 0.35) { const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] > 0) why.push(`${breath} BY ${CAUSE_WORD[top[0]] || 'THE DAY'}`); }
  if (u.ammo != null || (u.fig && u.fig.shot)) { const left = u.ammo != null ? Math.max(0, u.ammo | 0) : null; if (left != null) why.push(left > 0 ? `VOLLEYS ${left}` : 'QUIVERS EMPTY'); }
  if (why.length) rows.push({ text: why.slice(0, 2).join('  '), ink: tr ? INK.warn : INK.dim });
  return rows;
}

/** The mark under the pointer (feet, or the lifted body of a flyer), or null. marks: the field's {u, p: {sx, sy}} list. */
export function pick(marks, mx, my, cellW, cellH, top) {
  if (!marks || !Number.isFinite(mx) || !Number.isFinite(my)) return null;
  let best = null, bd = PICK_PX;
  for (const m of marks) {
    if (!m || !m.u || !m.p || m.u.men <= 0) continue;
    const x = m.p.sx * cellW + cellW * 0.5, y = top + (m.p.sy + 1) * cellH;
    let d = Math.hypot(x - mx, y - my);
    const lift = m.u._skyLiftPx || 0;
    if (lift > 0) d = Math.min(d, Math.hypot(x - mx, y - lift - my));
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

/** Draw a company's hover at the pointer, kept on screen. Returns the rows drawn (0: none). */
export function paintCard(ctx, u, bf, mx, my, vw, vh, now = 0) {
  if (!ON || !ctx || !u) return 0;
  const rows = linesOf(u, bf, now);
  if (!rows.length) return 0;
  const lh = SIZE + 7, pad = 8;
  const w = Math.max(...rows.map((r) => measure(r.text, SIZE))) + pad * 2, h = rows.length * lh + pad * 2 - 7;
  let x = mx + 18, y = my + 20;
  if (x + w > vw - 4) x = mx - 18 - w;
  if (y + h > vh - 40) y = my - 20 - h;
  x = Math.max(4, x); y = Math.max(4, y);
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 10, 0.58)';
  ctx.fillRect(x, y, w, h);
  const ink = rows[0].ink, t = 6;   // corner ticks of the beam, not a frame
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + sx * t, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * t); }
  ctx.stroke();
  ctx.restore();
  rows.forEach((r, i) => drawText(ctx, r.text, x + pad, y + pad + i * lh, SIZE, { color: r.ink, alpha: i === 0 ? 0.95 : 0.85 }));
  return rows.length;
}

/** The field's hook (game.js, after the orders are painted): the company under the pointer, its card. */
export function paintHover(ctx, g, c3, cellW, cellH, top) {
  if (!ON || !g || !c3 || !c3.bf || g._boxSelecting || g._fieldDrag || g._mmDrag) return 0;
  const m = pick(g._articulatedSoldiers, g.mx, g.my, cellW, cellH, top);
  g._hoverUnit = m ? m.u : null;
  if (!m) return 0;
  return paintCard(ctx, m.u, c3.bf, g.mx, g.my, g.vw || 1280, g.vh || 720, c3.bf.tacticalTime || 0);
}

export function selfCheck() {
  const p = [];
  const u = { side: 'left', men: 23, men0: 40, morale: 1.1, fatigue: 0.5, tiredBy: { climb: 0.4, run: 0.1, fight: 0, ground: 0 }, fig: { job: 'lancer', kind: 1 }, name: 'the lances' };
  const L = linesOf(u, {}, 0).map((r) => r.text);
  if (L[0] !== 'HORSE 23 LEFT') p.push(`line 1: ${L[0]}`);
  if (!/^EAGER  WINDED/.test(L[1] || '')) p.push(`line 2: ${L[1]}`);
  if (!L.some((t) => t.includes('WINDED BY THE CLIMB'))) p.push('no cause of the breath');
  if (nerveOf({ morale: 0.7 }) !== 'STEADY' || nerveOf({ morale: 0.4 }) !== 'UNSURE' || nerveOf({ morale: 0.1 }) !== 'WAVERING' || nerveOf({ broken: true, morale: 0.5 }) !== 'ROUTING') p.push('nerveOf');
  const foe = linesOf({ side: 'right', men: 300, morale: 0.2, fig: { job: 'levy', kind: 4 }, _terror: 'scatter', _terrorUntil: 9 }, {}, 1);
  if (foe[0].text !== 'LEVY 300 LEFT' || foe[0].ink !== INK.theirs || foe[1].ink !== INK.warn || !foe.some((r) => r.text.includes('SCATTERING'))) p.push('an enemy levy under the shadow');
  const marks = [{ u: { men: 5 }, p: { sx: 10, sy: 10 } }, { u: { men: 5, _skyLiftPx: 40 }, p: { sx: 30, sy: 10 } }];
  if (pick(marks, 10 * 8 + 4, 96 + 11 * 13, 8, 13, 96) !== marks[0]) p.push('pick by the feet');
  if (pick(marks, 30 * 8 + 4, 96 + 11 * 13 - 40, 8, 13, 96) !== marks[1]) p.push('pick a flyer by its lifted body');
  if (pick(marks, 500, 500, 8, 13, 96) !== null) p.push('pick far away');
  return p;
}
