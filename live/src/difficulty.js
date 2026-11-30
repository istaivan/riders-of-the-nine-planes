// ============================================================================
// DIFFICULTY -- seven settings, one table, read at the moment of the award.
// v9.10.
//
//   foeHp / foeDmg   what the planes field against the rider.
//   rival            how hard the board's houses press back (circuits,
//                    jealousy, drift) -- gentle, even at the top: this is a
//                    game about momentum, not a punishment engine.
//   score            the INSTANTANEOUS award multiplier: a point earned
//                    while the setting stands is worth this much, at the
//                    moment it is earned (game.js weights every positive
//                    score delta as it lands). Standard is exactly 1, so
//                    every score recorded before v9.10 means what it meant.
//
// The cavalier may fiddle mid-life (title arrows, pause arrows, clicks on
// the slider); the setting at the moment of each award is what composites
// the final score -- segments of one difficulty, summed (scoreSegments).
// ============================================================================

export const DIFFICULTY = [
  { id: 'storybook', name: 'Storybook', foeHp: 0.65, foeDmg: 0.60, rival: 0.70, score: 0.70 },
  { id: 'easy', name: 'Easy', foeHp: 0.80, foeDmg: 0.80, rival: 0.85, score: 0.85 },
  { id: 'standard', name: 'Standard', foeHp: 1.00, foeDmg: 1.00, rival: 1.00, score: 1.00 },
  { id: 'hard', name: 'Hard', foeHp: 1.15, foeDmg: 1.15, rival: 1.10, score: 1.15 },
  { id: 'severe', name: 'Severe', foeHp: 1.30, foeDmg: 1.30, rival: 1.25, score: 1.30 },
  { id: 'brutal', name: 'Brutal', foeHp: 1.50, foeDmg: 1.45, rival: 1.40, score: 1.50 },
  { id: 'folly', name: "Emperor's Folly", foeHp: 1.70, foeDmg: 1.60, rival: 1.60, score: 1.75 },
];
export const DEFAULT_DIFFICULTY = 2;   // Standard

export function difficultyOf(idx) {
  const i = Math.max(0, Math.min(DIFFICULTY.length - 1, idx | 0));
  return DIFFICULTY[i];
}

/** The composite: segments of one difficulty, each summed at its own rate. */
export function compositeOf(segments) {
  return (segments || []).reduce((a, s) => a + Math.round((s.gained | 0) * difficultyOf(s.d).score), 0);
}

export function selfCheck() {
  const problems = [];
  if (DIFFICULTY.length !== 7) problems.push('not seven difficulties');
  for (let i = 1; i < DIFFICULTY.length; i++) {
    for (const k of ['foeHp', 'foeDmg', 'rival', 'score']) {
      if (!(DIFFICULTY[i][k] > DIFFICULTY[i - 1][k])) problems.push(`${k} not rising at ${DIFFICULTY[i].id}`);
    }
  }
  if (difficultyOf(DEFAULT_DIFFICULTY).score !== 1) problems.push('standard is not the identity');
  if (difficultyOf(-3).id !== 'storybook' || difficultyOf(99).id !== 'folly') problems.push('clamp');
  if (compositeOf([{ d: 2, gained: 100 }, { d: 6, gained: 100 }]) !== 275) problems.push('composite');
  return problems;
}
