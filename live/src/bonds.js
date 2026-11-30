// ============================================================================
// COMPANION BONDS — Fire Emblem support ranks, grown across a run.
// Additive fields on existing companions. Nobody is replaced.
// ============================================================================

import { PG } from './polyglot.js';
import { BOND_NAMES } from './library.js';

export function tickBond(companion, sharedKill) {
  if (!companion) return 0;
  companion.bondTurns = (companion.bondTurns || 0) + 1;
  if (sharedKill) companion.bondKills = (companion.bondKills || 0) + 1;
  companion.bond = PG.bondRank(companion.bondTurns | 0, companion.bondKills | 0) | 0;
  return companion.bond;
}

export function bondLabel(rank) {
  return BOND_NAMES[Math.max(0, Math.min(3, rank | 0))] || BOND_NAMES[0];
}

export function bondBonus(rank) {
  // Small, readable: higher bonds shed a little less companion cooldown.
  return (rank | 0);
}
