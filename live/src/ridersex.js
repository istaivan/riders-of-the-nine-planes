// ============================================================================
// RIDER SEX — v11.05: the rider can be a woman.
//
// Douglas, 2026-10-17 (asked whether the rider can be a woman, and how that
// is chosen): "the answer is yes". v10.97 settled one sex for everybody the
// game meets; the rider was the one person it never asked, and every title
// the rider earned came out in the man's form (`addressPlayer` was always
// called with no `feminine`).
//
// HOW IT IS CHOSEN, in the same shape as the mount (Pick Specific Animal):
//   'draw'  the default — a new rider is drawn, an even split, hashed from
//           the run seed (so the same seed gives the same rider);
//   'f'     the next rider is a woman;
//   'm'     the next rider is a man.
// R in the pause menu cycles the three, and the choice is remembered in its
// own small store (not the options, not a save). It applies to the NEXT new
// game: who started this ride is already settled. No privilege gates it.
//
// THE ONE FACT. At a new run the sex is stored on the rider (`player.sex`)
// and on the rider's ground (`ascent.sex`), so gender.sexOf answers for the
// rider like anybody else, and the titles, the bar's rank and the heralds all
// read it. It rides the save. A Journey saved before v11.05 has no sex
// stored: its rider was always a man, and stays one.
// ============================================================================

import { persistGet, persistSet } from './persist.js';

const KEY = 'ridernineplanes:ridersex';
export const MODES = ['draw', 'f', 'm'];
const MODE_WORD = { draw: 'as drawn', f: 'a woman', m: 'a man' };

/** The stored choice, safely: 'draw' when nothing was written or it will not parse. */
export function loadMode() {
  try {
    const raw = persistGet(KEY);
    return MODES.includes(raw) ? raw : 'draw';
  } catch (_) {
    return 'draw';
  }
}

/** Cycle as drawn → a woman → a man → as drawn. Returns the new mode. */
export function cycleMode() {
  const next = MODES[(MODES.indexOf(loadMode()) + 1) % MODES.length];
  try { persistSet(KEY, next); } catch (_) { /* a store that will not take it leaves the draw */ }
  return next;
}

/**
 * The sex of a new rider: the choice when one is made, else the draw. The
 * draw is FNV-1a over the run seed's text, then an even split, so a seeded
 * run always rides out with the same rider.
 */
export function sexForRun(runSeed, mode = 'draw') {
  if (mode === 'f' || mode === 'm') return mode;
  const s = String(runSeed >>> 0);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return ((h >>> 7) & 1) ? 'f' : 'm';
}

/** A save's rider: what it stored, or (a pre-v11.05 Journey) the man it always was. */
export function sexFromSave(stored) {
  return stored === 'f' || stored === 'm' ? stored : 'm';
}

/** The pause sheet's label and its small print. */
export function toggleLabel(mode = loadMode()) {
  return `R  —  The next rider:  [ ${MODE_WORD[mode] || MODE_WORD.draw} ]`;
}
export function explainLines(mode = loadMode(), current = null) {
  const now = current === 'f' ? 'This ride\'s rider is a woman.' : current === 'm' ? 'This ride\'s rider is a man.' : '';
  return [
    'As drawn, a new rider is a woman or a man, an even split. A woman takes her titles in the woman\'s form.',
    `It applies from the next new game.${now ? ' ' + now : ''}`,
  ];
}

export function selfCheck() {
  const problems = [];
  let f = 0;
  for (let i = 0; i < 400; i++) if (sexForRun(1000 + i * 7919) === 'f') f++;
  if (f < 160 || f > 240) problems.push(`the draw is not an even split: ${f} women in 400`);
  if (sexForRun(31337) !== sexForRun(31337)) problems.push('the same seed drew two riders');
  if (sexForRun(31337, 'f') !== 'f' || sexForRun(31337, 'm') !== 'm') problems.push('a choice was not honoured');
  if (sexFromSave(undefined) !== 'm' || sexFromSave('f') !== 'f') problems.push('an old Journey changed its rider');
  if (!/a woman/.test(toggleLabel('f')) || !/as drawn/.test(toggleLabel('draw'))) problems.push('the toggle does not say what it is set to');
  return problems;
}
