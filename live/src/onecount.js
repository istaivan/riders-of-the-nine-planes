// onecount.js - V1242_ONE_COUNT (Riders 12.42, Claude Opus 5.5). A FIELD LEFT UNFOUGHT IS FOUGHT, AND COUNTED AS THE FIELD.
//
// Carried since 12.36: "the autoresolve twin's plan path has no pursuit". MEASURED first (_out/claude-v1242/unfought_probe.mjs, a
// real Game, a real host field, combatLeave), four ways off one field on three seeds:
//   - fought to its end, or Z after Begin: the books follow the field (its count, its pursuit, its spirit and levy lines).
//   - Z BEFORE Begin: the field is decided by the commanders and the dialogue prints that result, but game.applyBattleCasualties
//     read `cut3d.started` alone, so it booked the battle twin's forecast (scene.plan) instead. Seed 4242 against 6,000: the field
//     said DECISIVE VICTORY (1,113 of ours down, 4,664 of theirs), and the house was charged a total rout: all 4,796 of the forecast's
//     host, power 30 -> 9, 29 muster dead, SOULS 48 -> 17, "You emerge badly beaten from the rout".
//   - ESC before Begin: nothing was fought and the forecast was booked whole. The twin counts a routed army as entirely lost
//     (generalship: loss = men0 - men still in line), so leaving cost every man on every seed, more than fighting cost (seed 4242
//     against 6,000: 4,796 lost against 2,278 when fought), with no pursuit, no spirit, no oath and no mourning (feelTheField read the
//     undecided field as neither won nor lost). A relief arriving made the foe's forecast loss negative (-176, seed 9001).
//   - The forecast names its winner 'left'/'right'; the HP rule and DOWNFALL.lostImperialBattle compared it to the scene's sides 'A'/'B'.
//     So the forecast path always ruled the rider "badly beaten" (even on a forecast win) and never let the Seat bleed.
//
// THE RULE (one function, both sides, every kind of field): a field you leave before it is joined is fought out by your captains,
// with the same function the Z key runs (game.autoresolveField: an open field by the commanders' count, a siege by its own clock, unseen).
// From then on the live field is the count, never the forecast: its dead, its pursuit, its spirit, its oath, its levy. The forecast is
// read only where no live field exists, and there its winner is named in the scene's own sides.
// Why no pursuit is added on the forecast path: the twin already counts a routed army as wholly lost, so a pursuit would charge the
// same dead twice.
//
// Knob: setOneCount(false) = 12.41 (leaving before Begin books the forecast; the forecast's winner is read raw).

export const MARK = 'V1242_ONE_COUNT';

let ON = true;
export function setOneCount(v) { ON = !!v; return ON; }
export function oneCountOn() { return ON; }

const liveField = (c3) => !!(c3 && c3.bf && Array.isArray(c3.bf.left) && Array.isArray(c3.bf.right));

/** The battle twin's forecast names its winner 'left'/'right'; a scene's sides are 'A' (its left) and 'B' (its right). */
export function plannedSide(winner) {
  if (!ON) return winner;
  if (winner === 'left' || winner === 'A') return 'A';
  if (winner === 'right' || winner === 'B') return 'B';
  return null;
}

/** The field side ('left'/'right') a scene side ('A'/'B') stands on. */
export function fieldSide(playerSide) {
  return playerSide === 'A' ? 'left' : playerSide === 'B' ? 'right' : null;
}

/** Whether the player's side won, lost, or neither, by the field's own result. */
export function verdictFor(resolved, playerSide) {
  const s = fieldSide(playerSide);
  if (!s || !resolved) return null;
  if (resolved === 'draw') return 'draw';
  const leftWon = resolved === 'victory';
  const leftLost = resolved === 'defeat' || resolved === 'withdrawn';
  if (!leftWon && !leftLost) return null;
  return (s === 'left') === leftWon ? 'won' : 'lost';
}

/** A field the player is leaving before it was joined, with a side in it: it must be fought out first. */
export function mustFightOut(c3, playerSide) {
  if (!ON || !liveField(c3) || !playerSide) return false;
  return !c3.started && !c3.bf.resolved;
}

/** Whether the live field, not the twin's forecast, is the count: it was joined, or it was decided. */
export function fieldRules(c3) {
  if (!liveField(c3)) return false;
  if (c3.started) return true;
  return ON && !!c3.bf.resolved;
}

/** The line said when the captains fight out a field the rider left. */
export function leaveLine(verdict) {
  const how = verdict === 'won' ? 'they carry the field' : verdict === 'lost' ? 'they lose the field' : 'neither side carries the field';
  return `You leave the field before it is joined. Your captains fight it out without you, and ${how}.`;
}

// V1243_NO_ESCAPE (12.43). The corner X is the Escape key (game.drawCloseX), and Escape on the field left at once: a joined, undecided
// field was counted as it stood (no verdict, no pursuit, spirit or oath). Douglas: X "should instead force the same autoresolve
// summary as pressing Z would have done". The first leave from an undecided field the rider fights in resolves it (the Z key's own
// call) and shows the summary; the next leave goes. A column's view of the plane's fight charges nothing and is left at once.
// Knob setNoEscape(false) = 12.42.
let NO_ESCAPE = true;
export function setNoEscape(v) { NO_ESCAPE = !!v; return NO_ESCAPE; }
export function noEscapeOn() { return NO_ESCAPE; }
/** Must this leave resolve the field first (and stay on it, its summary shown)? */
export function resolveBeforeLeave(c3, playerSide, sceneKind) {
  if (!NO_ESCAPE || !liveField(c3) || !playerSide || c3.bf.resolved) return false;
  return sceneKind === 'field' || sceneKind === 'war' || sceneKind === 'host';
}

export function selfCheck() {
  const p = [];
  const c3 = (started, resolved) => ({ started, bf: { left: [], right: [], resolved } });
  if (plannedSide('left') !== 'A' || plannedSide('right') !== 'B' || plannedSide(null) !== null) p.push('plannedSide does not map left/right to A/B');
  if (verdictFor('victory', 'A') !== 'won' || verdictFor('victory', 'B') !== 'lost' || verdictFor('defeat', 'B') !== 'won'
      || verdictFor('withdrawn', 'A') !== 'lost' || verdictFor(null, 'A') !== null) p.push('verdictFor misreads a side');
  if (!mustFightOut(c3(false, null), 'A') || mustFightOut(c3(true, null), 'A') || mustFightOut(c3(false, 'victory'), 'A')
      || mustFightOut(c3(false, null), null) || mustFightOut({ started: false, bf: null }, 'A')) p.push('mustFightOut fires on the wrong field');
  if (fieldRules(c3(false, null)) || !fieldRules(c3(false, 'defeat')) || !fieldRules(c3(true, null)) || fieldRules(null)) p.push('fieldRules picks the wrong count');
  setOneCount(false);
  const off = !fieldRules(c3(false, 'defeat')) && fieldRules(c3(true, null)) && plannedSide('left') === 'left' && !mustFightOut(c3(false, null), 'A');
  setOneCount(true);
  if (!off) p.push('setOneCount(false) does not restore 12.41');
  if (!/fight it out/.test(leaveLine('lost'))) p.push('leaveLine does not say the captains fought');
  {   // V1243_NO_ESCAPE
    const f = (started, resolved) => ({ started, bf: { left: [], right: [], resolved } });
    if (!resolveBeforeLeave(f(true, null), 'A', 'host') || !resolveBeforeLeave(f(false, null), 'B', 'war') || resolveBeforeLeave(f(true, 'defeat'), 'A', 'host')
        || resolveBeforeLeave(f(true, null), 'A', 'column') || resolveBeforeLeave(f(true, null), null, 'host')) p.push('resolveBeforeLeave fires on the wrong field');
    setNoEscape(false); const off = !resolveBeforeLeave(f(true, null), 'A', 'host'); setNoEscape(true);
    if (!off) p.push('setNoEscape(false) does not restore 12.42');
  }
  return p;
}
