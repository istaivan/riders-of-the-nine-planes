// pursuit.js - V1236_PURSUIT and V1236_DEFEAT_FELT (Riders 12.36, Claude Opus 5.5). THE PURSUIT, AND THE COST OF A LOST FIELD.
//
// Douglas, 2026-11-17: "no matter how bad battles go in total war when theyre back on the overland or the roguelike map it feels like
// their souls number in the retinue didn't go down by the amount of casualties or proportionally in an appropriate way, like their
// battles dont really hurt the faction if they fail except when the cavalier is themsleves killed"; "does the faction in other ways feel
// the total war loss ramifications like theyre supposed to, if not then we'd better make the pain FELT".
//
// MEASURED before (_out/claude-v1236/probe_defeat_aftermath.mjs, a real Game, a real field, combatLeave): a field ends when the loser's
// morale breaks, and the men who run walk home untouched. A defeat by a host SIX times larger (43,762 against 7,044) cost 26% of the
// field - the same as a near-even defeat (27%). The aftermath then charged the house for that quarter and no more: the house's morale
// never moved (the board's own fields call sinews.afterField; the player's never did), the lord who won gained nothing, the country
// whose levy died forgot it at once.
//
// THE PURSUIT (the genre's own lesson, our own rule): when a field is decided, the victor's companies still standing ride down the
// loser's companies still on the field. How hard is how fast the victor is (horse and flyers chase, foot barely, engines not at all)
// against how many are running; a broken company runs in disorder and is cut down as it goes, an unbroken one falls back in order and
// is harder to catch; the loser's own horse, still unbroken, screens the rest. A siege: attackers beaten off a wall fall back under it
// (the garrison does not ride far); a garrison whose walls are taken has nowhere to run. One function, either side.
// THE COST, FELT (FELT below; game.applyBattleCasualties reads it): the share of the field lost is counted to 0.9 (it was capped at
// 0.6); the house's power falls with it to at most 0.7 of itself (it was 0.35); the house's morale and the victor's are moved by
// sinews.afterField, the board's own function; the country whose levy died mourns it (levyfolk.mourn); a house that lost half its field
// is seen to bleed by every rival (favour -1). Knobs: setPursuit(false) / setFelt(false) = 12.35.
import { WING } from './battle.js';
import { traitsOf } from './mounttraits.js';

export const MARK = 'V1236_PURSUIT';

/** How fast a company of each kind rides down a beaten one (horse 1). Engines do not chase. */
export const CHASE = Object.freeze({ foot: 0.35, horse: 1.0, flyers: 1.2, siege: 0, levy: 0.3, retinue: 0.8 });
export const PURSUIT = Object.freeze({
  max: 0.6,        // the most of a fleeing company the chase can cut down
  ordered: 0.35,   // an unbroken company falling back in order: that share of a broken one's exposure
  screen: 0.5,     // the most the loser's own unbroken horse can shield the rest
  siegeOut: 0.4,   // attackers beaten off a wall fall back under it
  siegeIn: 1.25,   // a garrison whose walls are taken has nowhere to run (still capped at max)
});
/** The cost of a lost field, for game.applyBattleCasualties (V1236_DEFEAT_FELT). */
export const FELT = Object.freeze({
  lossCap: 0.9,    // the share of the field the aftermath counts (12.35: 0.6)
  powerCap: 0.7,   // the most of the house's power one field can take (12.35: 0.35)
  rivalsAt: 0.5,   // a loss of at least this share: every rival sees the house bleed
});

let ON = true, FELT_ON = true, OATH_ON = true;
export function setOath(v) { OATH_ON = !!v; return OATH_ON; }
export function oathOn() { return OATH_ON; }
/** V1239_OATH_AFTER_ROUT - one sworn lord after one of your fields. Returns 'wavers' | 'broken' | 'steadied' | null. */
export function oathAfter(lord, won, lost, lossFrac) {
  if (!OATH_ON || !lord || lord.swornTo !== 'you' || lord.ruined) return null;
  if (won) { if (lord.oathWaver) { lord.oathWaver = false; return 'steadied'; } return null; }
  if (lost && (lossFrac || 0) >= FELT.rivalsAt) {
    if (lord.oathWaver) { lord.swornTo = null; lord.oathWaver = false; lord.favour = (lord.favour | 0) - 2; return 'broken'; }
    lord.oathWaver = true; lord.favour = (lord.favour | 0) - 1; return 'wavers';
  }
  return null;
}
export function setPursuit(v) { ON = !!v; return ON; }
export function pursuitOn() { return ON; }
export function setFelt(v) { FELT_ON = !!v; return FELT_ON; }
export function feltOn() { return FELT_ON; }

const KIND_NAME = Object.fromEntries(Object.entries(WING).map(([name, i]) => [i, name]));
export function kindOf(u) { return KIND_NAME[(u && u.fig && (u.fig.kind | 0)) || 0] || 'foot'; }
const standing = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
const swift = (u) => { const k = kindOf(u); return k === 'horse' || k === 'flyers'; };

/** One company's chase: its men times how fast its kind (or its winged mount) rides. */
export function chaseOf(u) {
  if (!standing(u)) return 0;
  let c = CHASE[kindOf(u)]; if (c == null) c = CHASE.foot;
  if (u.mount) { try { const t = traitsOf(u.mount); if (t && t.flight) c = Math.max(c, CHASE.flyers); } catch (_) { /* a mount we cannot read rides as its kind */ } }
  return c * u.men;
}

/** The side that lost the field, or null (undecided, or a draw). */
export function loserOf(bf) {
  const r = bf && bf.resolved;
  if (r === 'victory') return 'right';
  if (r === 'defeat' || r === 'withdrawn') return 'left';
  return null;
}

/**
 * Ride down the beaten side, once (idempotent: the record is bf.pursuit). H.kill(u, n) is battlefield's killMarks (the dead are laid on
 * the field and fieldCount counts them); without it the men are simply taken off. Returns { side, cut, chase, fleeMen, screen, place, line }.
 */
export function pursue(bf, H = {}) {
  if (!ON || !bf || !bf.resolved) return null;
  if (bf.pursuit) return bf.pursuit;
  const side = loserOf(bf);
  if (!side) return (bf.pursuit = { side: null, cut: 0, line: null });
  const losers = (side === 'left' ? bf.left : bf.right) || [], victors = (side === 'left' ? bf.right : bf.left) || [];
  const chase = victors.reduce((s, u) => s + chaseOf(u), 0);
  const fleeing = losers.filter((u) => u && u.men > 0);
  const fleeMen = fleeing.reduce((s, u) => s + u.men, 0);
  if (!(fleeMen > 0) || !(chase > 0)) return (bf.pursuit = { side, cut: 0, chase: Math.round(chase), fleeMen: Math.round(fleeMen), line: null });
  const screenMen = fleeing.filter((u) => standing(u) && swift(u)).reduce((s, u) => s + u.men, 0);
  const chaseHorse = victors.filter((u) => standing(u) && swift(u)).reduce((s, u) => s + u.men, 0);
  const screen = screenMen > 0 ? Math.min(PURSUIT.screen, chaseHorse > 0 ? PURSUIT.screen * screenMen / chaseHorse : PURSUIT.screen) : 0;
  const place = bf.siege ? (side === bf.siege.defender ? PURSUIT.siegeIn : PURSUIT.siegeOut) : 1;
  const weight = Math.min(1, chase / fleeMen);
  let cut = 0;
  for (const u of fleeing) {
    const disorder = (u.broken || u.order === 'rout') ? 1 : PURSUIT.ordered;
    const share = Math.max(0, Math.min(PURSUIT.max, PURSUIT.max * disorder * weight * (1 - screen) * place));
    const n = Math.floor(u.men * share);
    if (!(n > 0)) continue;
    if (typeof H.kill === 'function') H.kill(u, n); else u.men = Math.max(0, u.men - n);
    cut += n;
  }
  const line = !(cut > 0) ? null : side === 'left'
    ? `THE PURSUIT: ${cut.toLocaleString()} more of your men are ridden down as they run from the field.`
    : `THE PURSUIT: your companies ride down ${cut.toLocaleString()} more of the beaten foe.`;
  return (bf.pursuit = { side, cut, chase: Math.round(chase), fleeMen: Math.round(fleeMen), screen: Math.round(screen * 100) / 100, place, line });
}

export function selfCheck() {
  const p = [];
  const mk = (side, kind, men, o = {}) => Object.assign({ side, men, men0: men, fig: { kind: WING[kind] } }, o);
  // a rout before horse: the broken foot lose up to max; before foot alone, far less; nothing on a draw; once only
  {
    const bf = { resolved: 'defeat', left: [mk('left', 'foot', 1000, { broken: true, order: 'rout' })], right: [mk('right', 'horse', 2000)] };
    const r = pursue(bf); const again = pursue(bf);
    if (!r || r.cut !== Math.floor(1000 * PURSUIT.max) || bf.left[0].men !== 1000 - r.cut || again !== r) p.push(`a rout before twice its weight in horse: cut ${r && r.cut} (want ${Math.floor(1000 * PURSUIT.max)}), once only`);
  }
  {
    const bf = { resolved: 'defeat', left: [mk('left', 'foot', 1000, { broken: true })], right: [mk('right', 'foot', 1000)] };
    const r = pursue(bf); if (!r || !(r.cut > 0) || !(r.cut < 1000 * PURSUIT.max * 0.5)) p.push(`foot chasing foot cut ${r && r.cut}: should be well under horse's`);
  }
  {
    const bf = { resolved: 'defeat', left: [mk('left', 'foot', 1000)], right: [mk('right', 'horse', 2000)] };
    const r = pursue(bf); if (!r || !(r.cut < Math.floor(1000 * PURSUIT.max))) p.push('a company falling back in order was cut as hard as a rout');
  }
  {
    const bf = { resolved: 'victory', left: [mk('left', 'horse', 500)], right: [mk('right', 'foot', 800, { broken: true })] };
    const r = pursue(bf); if (!r || r.side !== 'right' || !(r.cut > 0)) p.push('the player\'s victory did not ride down the foe');
  }
  {
    const bf = { resolved: 'draw', left: [mk('left', 'foot', 500, { broken: true })], right: [mk('right', 'horse', 500)] };
    const r = pursue(bf); if (!r || r.cut !== 0 || bf.left[0].men !== 500) p.push('a draw was pursued');
  }
  {
    const bf = { resolved: 'defeat', siege: { defender: 'right' }, left: [mk('left', 'foot', 1000, { broken: true })], right: [mk('right', 'horse', 2000)] };
    const r = pursue(bf); if (!r || !(r.cut < 1000 * PURSUIT.max * 0.5)) p.push('attackers beaten off a wall were ridden down as in the open');
  }
  {
    setPursuit(false); const bf = { resolved: 'defeat', left: [mk('left', 'foot', 1000, { broken: true })], right: [mk('right', 'horse', 2000)] };
    const r = pursue(bf); setPursuit(true); if (r !== null || bf.left[0].men !== 1000) p.push('setPursuit(false) still pursued');
  }
  if (!(FELT.lossCap > 0.6) || !(FELT.powerCap > 0.35)) p.push('FELT does not raise the 12.35 caps');
  return p;
}
