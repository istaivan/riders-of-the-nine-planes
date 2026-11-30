// ============================================================================
// DEBUG CHEATS -- for seeing the 4X game without riding a hundred hours.
// v9.10. F9: invincible. F10: ELEVATE -- one fifth of the way to Emperor
// per press, five presses at most, and never the throne itself.
//
// Douglas's fiction for it, which is the game's own joke: people of
// dubious quality and loyalty are only too happy to be hired by a rising
// cavalier, so elevation arrives with a clientela of eager hangers-on,
// fame out of proportion, and jealous houses watching. The ground is
// shaky unless the prep work was done (a governor posted, a garrison
// standing) -- and even then the teeth are capped small: colour and
// comedy, never a punishment spiral. Pure: game.js applies the plan.
//
// THE CHEAT-KEY RULE (Douglas, 2026-10-13, standing from v9.44): a cheat
// key keeps its core function unchanged, AND every use is slanted so the
// stuff it grants exercises the menus that display that stuff. F10 still
// only elevates toward -- never onto -- the throne; each press also hires
// a few elite retainers in elite gear, grants a few extreme pack items and
// an EQUAL number of powerful utilities, and modestly boosts garrisons and
// the player's armies, so the party, kit, pack, muster and dominion plates
// all have something real to show after one press. Future cheat keys take
// the same slant or say why not in their header.
// ============================================================================

/** v9.44 -- the test-grant slant, per press: few, elite, equal, modest. */
export const TEST_GRANTS = { retainers: 2, packGear: 2, packUtility: 2, garrisonBoost: 2, armyBoost: 2 };

import { RUNG_LABEL } from './ascent.js';

/** Holdings and power each press guarantees: press n stands at step n. */
export const ELEVATION_STEPS = [
  { holdings: 1, power: 12, planes: 0 },
  { holdings: 2, power: 26, planes: 0 },
  { holdings: 3, power: 44, planes: 1 },
  { holdings: 5, power: 66, planes: 2 },
  { holdings: 7, power: 90, planes: 3 },
];
export const ELEVATION_MAX = ELEVATION_STEPS.length;

export const DUBIOUS_NAMES = [
  'Ser Brisket the Ready', 'Madame Vouchsafe', 'Captain Almost',
  'Lord Penultimate', 'The Widow Promissory', 'Ser Loyal-For-Now',
  'Baron Bounce', 'Dame Dowry', 'Count Me-In', 'Ser Surety',
];

/** The plan for press `step` (1-based, clamped). Never emperor. */
export function elevationPlan(step) {
  const s = Math.max(1, Math.min(ELEVATION_MAX, step | 0));
  const t = ELEVATION_STEPS[s - 1];
  return {
    step: s,
    holdings: t.holdings,
    power: t.power,
    planes: t.planes,
    dubious: s,                       // one eager hanger-on per press
    label: s <= 1 ? RUNG_LABEL[2] : s === 2 ? RUNG_LABEL[3] : RUNG_LABEL[4],
    grants: { ...TEST_GRANTS },       // v9.44 -- THE CHEAT-KEY RULE
  };
}

/** Jealousy, capped: unprepared ground draws a little more of it. */
export function jealousyFor(step, prepped) {
  return {
    moraleDip: Math.min(9, (prepped ? 1 : 3) * Math.min(3, step | 0)),
    rivalArms: prepped ? 0 : Math.min(3, step | 0),
  };
}

/** v10.80 — jealousy reads the rival column. The caps stay. Standard is identity. */
export function jealousyPressed(step, prepped, press) {
  const j = jealousyFor(step, prepped);
  const p = press == null ? 1 : press;
  return {
    moraleDip: Math.min(9, Math.round(j.moraleDip * p)),
    rivalArms: Math.min(3, Math.round(j.rivalArms * p)),
  };
}

export function selfCheck() {
  const problems = [];
  const p1 = elevationPlan(1), p5 = elevationPlan(5), p9 = elevationPlan(99);
  if (p1.holdings !== 1 || p1.label !== 'baron') problems.push('the first press is not a baron');
  if (p5.holdings !== 7 || p5.planes !== 3) problems.push('the fifth press does not stand at the Assize door');
  if (p9.step !== ELEVATION_MAX) problems.push('elevation is not capped');
  for (let i = 1; i < ELEVATION_STEPS.length; i++) {
    if (ELEVATION_STEPS[i].power <= ELEVATION_STEPS[i - 1].power) problems.push('power does not rise');
  }
  const hot = jealousyFor(5, false), calm = jealousyFor(5, true);
  if (!(hot.moraleDip > calm.moraleDip) || hot.moraleDip > 9 || calm.rivalArms !== 0) problems.push('jealousy is not capped or prep does not soften it');
  const even = jealousyPressed(1, false, 1), soft = jealousyPressed(1, false, 0.7), hard = jealousyPressed(1, false, 1.6);
  if (even.moraleDip !== 3 || even.rivalArms !== 1) problems.push('standard jealousy moved');
  if (!(soft.moraleDip < even.moraleDip) || !(hard.moraleDip > even.moraleDip) || hard.moraleDip > 9) problems.push('rival press does not scale jealousy');
  if (jealousyPressed(5, true, 1.6).rivalArms !== 0) problems.push('prep no longer zeroes rival arms');
  if (DUBIOUS_NAMES.length < ELEVATION_MAX) problems.push('not enough dubious names');
  // v9.44 -- the slant itself, pinned: few and equal, never a flood.
  for (let s = 1; s <= ELEVATION_MAX; s++) {
    const g = elevationPlan(s).grants || {};
    if (!(g.retainers >= 1 && g.retainers <= 3)) problems.push(`press ${s}: retainer grant ${g.retainers} is not a small number`);
    if (g.packGear !== g.packUtility) problems.push(`press ${s}: pack gear ${g.packGear} != utilities ${g.packUtility}`);
    if (!(g.packGear >= 1 && g.packGear <= 3)) problems.push(`press ${s}: pack grant ${g.packGear} is not a small number`);
    if (!(g.garrisonBoost >= 1 && g.garrisonBoost <= 3)) problems.push(`press ${s}: garrison boost ${g.garrisonBoost} is not modest`);
    if (!(g.armyBoost >= 1 && g.armyBoost <= 3)) problems.push(`press ${s}: army boost ${g.armyBoost} is not modest`);
  }
  if (elevationPlan(1).grants === elevationPlan(2).grants) problems.push('grants are a shared object a press could mutate');
  return problems;
}
