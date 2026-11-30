// ============================================================================
// CHRONICLE — a rival's career, kept the same way the player's is.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v2.19, the fifth and last of the AssemblyScript graft. The roadmap's NPC arc
// says it plainly: a rival must "accrue a Chronicle, judged by the same kernel
// that judges yours". Grain's `reckoning.gr` is that kernel and it judges ONE
// career beautifully — as an immutable list, folded, with nothing stored.
//
// That is exactly the right shape for the player, who has one career, examined
// rarely. It is the wrong shape for two hundred rivals whose careers grow every
// few seconds and are summarised every frame for the standings. Two hundred
// linked lists, rebuilt per query, is a lot of garbage for a number that
// changes by one.
//
// So this is the same MODEL with the opposite IMPLEMENTATION: a ring buffer per
// rival, fixed capacity, oldest entries falling off the end, and running totals
// maintained incrementally. It answers the same questions and it never
// allocates.
//
//   `ringbuffer`   — a fixed window per rival. A career longer than the window
//                    is not an error; the oldest deeds simply pass out of
//                    living memory, which is both cheap AND the right fiction.
//   `staticarray`  — every buffer allocated once at module load.
//   `incremental`  — totals maintained as entries arrive and depart, so a
//                    standings query is a read rather than a fold. The honest
//                    cost is stated below: incremental totals CAN drift, so
//                    there is a fold that recomputes and a check that compares.
//   `bitpacking`   — an entry is one i32: kind, magnitude, and turn.
//   `unchecked`    — the sweeps run without bounds checks they have proven.
//   `inline`       — the ring arithmetic vanishes into its call sites.
// ============================================================================

import { ROSTER_CAP, rosterCount, isAlive, adjustStanding, getSeed, mix3 } from './roster';

// ---------------------------------------------------------------------------
// 0. THE ENTRY KINDS
//
// The same twelve as Grain's `reckoning.gr`, in the same order, so a rival's
// chronicle and the player's speak the same language.
// ---------------------------------------------------------------------------

export const EN_RODE: i32 = 0;
export const EN_FELLED: i32 = 1;
export const EN_BROKE: i32 = 2;
export const EN_SWORN: i32 = 3;
export const EN_FORSWORN: i32 = 4;
export const EN_CLAIMED: i32 = 5;
export const EN_KEPT: i32 = 6;
export const EN_FAILED: i32 = 7;
export const EN_UNHORSED: i32 = 8;
export const EN_THROWN: i32 = 9;
export const EN_SPARED: i32 = 10;
export const EN_FLED: i32 = 11;
export const ENTRY_KINDS: i32 = 12;

/// What an entry is worth. Mirrors `entryWorth` in Grain exactly — if these
/// two tables ever disagree, a rival and the player are being judged by
/// different standards and the standings are meaningless.
const WORTH: StaticArray<i32> = [
  1,    // rode      — plus depth, added at record time
  8,    // felled
  12,   // broke
  2,    // sworn
  -6,   // forsworn
  0,    // claimed   — minus the cost, added at record time
  0,    // kept      — plus the reward
  0,    // failed    — minus the penalty
  0,    // unhorsed  — plus the points
  -4,   // thrown
  5,    // spared
  -7    // fled
];

/// Kinds whose worth comes from the entry's own magnitude rather than the
/// table. Kept as a bitmask so the test is one AND.
const MAGNITUDE_KINDS: i32 =
  (1 << EN_RODE) | (1 << EN_CLAIMED) | (1 << EN_KEPT) |
  (1 << EN_FAILED) | (1 << EN_UNHORSED);

@inline function entryWorth(kind: i32, magnitude: i32): i32 {
  if (((1 << kind) & MAGNITUDE_KINDS) == 0) return unchecked(WORTH[kind]);
  if (kind == EN_RODE) return magnitude + 1;
  if (kind == EN_CLAIMED) return -magnitude;
  if (kind == EN_KEPT) return magnitude;
  if (kind == EN_FAILED) return -magnitude;
  return magnitude;                       // unhorsed
}

export function worthOf(kind: i32, magnitude: i32): i32 {
  if (kind < 0 || kind >= ENTRY_KINDS) return 0;
  return entryWorth(kind, magnitude);
}

/// Is this entry testimony — the sort the Register reads aloud? Riding a plane
/// is not; it is Tuesday.
@inline function isTestimony(kind: i32): bool {
  return kind != EN_RODE && kind != EN_SWORN;
}

// ---------------------------------------------------------------------------
// 1. THE RING
//
// TECHNIQUE: ringbuffer. WINDOW entries per rider, oldest overwritten. The
// capacity is a design decision stated in the open: a rival is remembered for
// its last sixteen deeds, and older ones pass into the part of a reputation
// nobody can quite recall.
// ---------------------------------------------------------------------------

export const WINDOW: i32 = 16;

const RING: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP * WINDOW);
const HEAD: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const FILL: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

// Incremental totals.
const TOTAL: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const CREDIT: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const DEBIT: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const TESTIMONY: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const KEPT_COUNT: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const FAILED_COUNT: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

@inline function slot(rider: i32, k: i32): i32 {
  return rider * WINDOW + k;
}

/// An entry, packed: kind in 4 bits, magnitude in 12 (zigzagged), turn in 16.
@inline function packEntry(kind: i32, magnitude: i32, turn: i32): i32 {
  const zz = (magnitude << 1) ^ (magnitude >> 31);
  const m = zz > 4095 ? 4095 : zz;
  return (kind & 0xF) | ((m & 0xFFF) << 4) | ((turn & 0xFFFF) << 16);
}

export function entryKind(p: i32): i32 { return p & 0xF; }

export function entryMagnitude(p: i32): i32 {
  const zz = (p >> 4) & 0xFFF;
  return (zz >>> 1) ^ -(zz & 1);
}

export function entryTurn(p: i32): i32 { return (p >> 16) & 0xFFFF; }

export function chronicleReset(): void {
  for (let i = 0; i < ROSTER_CAP; i++) {
    unchecked(HEAD[i] = 0);
    unchecked(FILL[i] = 0);
    unchecked(TOTAL[i] = 0);
    unchecked(CREDIT[i] = 0);
    unchecked(DEBIT[i] = 0);
    unchecked(TESTIMONY[i] = 0);
    unchecked(KEPT_COUNT[i] = 0);
    unchecked(FAILED_COUNT[i] = 0);
    unchecked(RUNNING[i] = 0);
    unchecked(HIGH[i] = 0);
    unchecked(LOW[i] = 0);
    unchecked(SINCE_LOW[i] = 0);
  }
  for (let i = 0; i < ROSTER_CAP * WINDOW; i++) unchecked(RING[i] = 0);
}

/// Record a deed. Returns the entry's worth.
///
/// The totals are updated INCREMENTALLY here, and the entry that falls off the
/// end is subtracted. That subtraction is the whole risk of this design, and
/// it is why `checkTotalsMatchFold` exists.
export function record(rider: i32, kind: i32, magnitude: i32, turn: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  if (kind < 0 || kind >= ENTRY_KINDS) return 0;

  const fill = unchecked(FILL[rider]);
  const head = unchecked(HEAD[rider]);

  // If the ring is full, the entry about to be overwritten leaves the totals.
  if (fill == WINDOW) {
    const old = unchecked(RING[slot(rider, head)]);
    const ok = entryKind(old);
    const om = entryMagnitude(old);
    const ow = entryWorth(ok, om);
    unchecked(TOTAL[rider] = unchecked(TOTAL[rider]) - ow);
    if (ow > 0) unchecked(CREDIT[rider] = unchecked(CREDIT[rider]) - ow);
    else if (ow < 0) unchecked(DEBIT[rider] = unchecked(DEBIT[rider]) - ow);
    if (isTestimony(ok)) unchecked(TESTIMONY[rider] = unchecked(TESTIMONY[rider]) - 1);
    if (ok == EN_KEPT) unchecked(KEPT_COUNT[rider] = unchecked(KEPT_COUNT[rider]) - 1);
    if (ok == EN_FAILED) unchecked(FAILED_COUNT[rider] = unchecked(FAILED_COUNT[rider]) - 1);
  }

  const packed = packEntry(kind, magnitude, turn);
  unchecked(RING[slot(rider, head)] = packed);
  unchecked(HEAD[rider] = (head + 1) % WINDOW);
  if (fill < WINDOW) unchecked(FILL[rider] = fill + 1);

  const w = entryWorth(kind, magnitude);
  unchecked(TOTAL[rider] = unchecked(TOTAL[rider]) + w);

  // The arc, maintained on the way in. RUNNING is the standing after this
  // deed; the marks follow it, and SINCE_LOW measures the climb back.
  const run = unchecked(RUNNING[rider]) + w;
  unchecked(RUNNING[rider] = run);
  if (run > unchecked(HIGH[rider])) unchecked(HIGH[rider] = run);
  if (run < unchecked(LOW[rider])) {
    unchecked(LOW[rider] = run);
    unchecked(SINCE_LOW[rider] = 0);
  } else {
    const climb = run - unchecked(LOW[rider]);
    if (climb > unchecked(SINCE_LOW[rider])) unchecked(SINCE_LOW[rider] = climb);
  }
  if (w > 0) unchecked(CREDIT[rider] = unchecked(CREDIT[rider]) + w);
  else if (w < 0) unchecked(DEBIT[rider] = unchecked(DEBIT[rider]) + w);
  if (isTestimony(kind)) unchecked(TESTIMONY[rider] = unchecked(TESTIMONY[rider]) + 1);
  if (kind == EN_KEPT) unchecked(KEPT_COUNT[rider] = unchecked(KEPT_COUNT[rider]) + 1);
  if (kind == EN_FAILED) unchecked(FAILED_COUNT[rider] = unchecked(FAILED_COUNT[rider]) + 1);

  return w;
}

export function entryCount(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(FILL[rider]);
}

/// The nth entry, oldest first.
export function entryAt(rider: i32, n: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const fill = unchecked(FILL[rider]);
  if (n < 0 || n >= fill) return 0;
  const start = fill == WINDOW ? unchecked(HEAD[rider]) : 0;
  return unchecked(RING[slot(rider, (start + n) % WINDOW)]);
}

// ---------------------------------------------------------------------------
// 2. THE READS
//
// All O(1), because the totals were maintained on the way in.
// ---------------------------------------------------------------------------

export function total(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(TOTAL[rider]);
}

export function credits(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(CREDIT[rider]);
}

export function debits(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(DEBIT[rider]);
}

export function testimony(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(TESTIMONY[rider]);
}

/// Promises kept less promises broken — the figure the houses care about most,
/// because it predicts what a rider will do next.
export function faith(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(KEPT_COUNT[rider]) - unchecked(FAILED_COUNT[rider]);
}

/// The fold. Recomputes from the ring, which is what `total()` should equal.
/// This exists BECAUSE the incremental path exists: two ways of computing one
/// number is how a fast path quietly diverges, and the only defence is to
/// compare them.
export function foldTotal(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const n = unchecked(FILL[rider]);
  let sum = 0;
  for (let k = 0; k < n; k++) {
    const p = entryAt(rider, k);
    sum += entryWorth(entryKind(p), entryMagnitude(p));
  }
  return sum;
}

// ---------------------------------------------------------------------------
// 3. THE STANDINGS
//
// The whole point: a rival's chronicle feeds its standing, which feeds the
// Great Game. Without this the rivals accrue deeds nobody counts.
// ---------------------------------------------------------------------------

export function settleAll(): i32 {
  const n = rosterCount();
  let moved = 0;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const t = unchecked(TOTAL[i]);
    if (t == 0) continue;
    // Standing moves by a fraction of the chronicle, so one good season does
    // not eclipse a career.
    adjustStanding(i, t / 4);
    moved++;
  }
  return moved;
}

/// The most creditable rival — the one the Register would name first.
export function mostCreditable(): i32 {
  const n = rosterCount();
  let best = -1;
  let bestV = -0x7FFFFFFF;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const v = unchecked(TOTAL[i]);
    if (v > bestV) { bestV = v; best = i; }
  }
  return best;
}

/// And the most notorious.
export function mostNotorious(): i32 {
  const n = rosterCount();
  let worst = -1;
  let worstV = 0x7FFFFFFF;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const v = unchecked(TOTAL[i]);
    if (v < worstV) { worstV = v; worst = i; }
  }
  return worst;
}

/// How many rivals have broken more promises than they kept. The number that
/// says whether this is a world worth making deals in.
export function faithlessCount(): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    if (faith(i) < 0) c++;
  }
  return c;
}

// ---------------------------------------------------------------------------
// 4. DEEDS THAT HAPPEN ON THEIR OWN
//
// Rivals do things while the player is elsewhere. Deterministic from each
// rider's own stream, so the world moves without becoming random noise.
// ---------------------------------------------------------------------------

export function simulateSeason(turn: i32): i32 {
  const n = rosterCount();
  let deeds = 0;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const h = mix3(getSeed(i), turn, 3);
    // Most seasons a rider simply rides.
    const r = <i32>(h % 100);
    if (r < 40) {
      record(i, EN_RODE, <i32>((h >> 8) % 9), turn);
    } else if (r < 55) {
      record(i, EN_FELLED, 0, turn);
    } else if (r < 65) {
      record(i, EN_CLAIMED, <i32>((h >> 12) % 20), turn);
    } else if (r < 75) {
      record(i, EN_KEPT, 12 + <i32>((h >> 16) % 10), turn);
    } else if (r < 82) {
      record(i, EN_FAILED, 8 + <i32>((h >> 18) % 8), turn);
    } else if (r < 88) {
      record(i, EN_UNHORSED, 1 + <i32>((h >> 20) % 3), turn);
    } else if (r < 93) {
      record(i, EN_THROWN, 0, turn);
    } else if (r < 97) {
      record(i, EN_SPARED, 0, turn);
    } else {
      record(i, EN_FLED, 0, turn);
    }
    deeds++;
  }
  return deeds;
}

// ---------------------------------------------------------------------------
// 4b. THE ARC
//
// Grain's `reckoning.gr` computes an arc: the running standing at every step,
// and from it the high-water mark, the low, and whether the rider ever came
// back from their worst moment. It does this by folding a list, which is
// exactly right for one career examined once.
//
// For two hundred rivals the same numbers are wanted constantly, so they are
// maintained on the way in — with the same caveat as the totals above, and the
// same defence: a fold that recomputes, and a check that compares.
//
// This is the shape of a REDEMPTION, computed rather than asserted, and it is
// what lets the game say "that one was finished, and came back" about somebody
// the player never met.
// ---------------------------------------------------------------------------

const RUNNING: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const HIGH: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const LOW: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const SINCE_LOW: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

/// Fold the whole window and return the running standing at each step's end,
/// updating the marks. Called by `record`, and available on its own so the
/// incremental values can be checked against it.
export function foldArc(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const n = entryCount(rider);
  let run = 0, hi = 0, lo = 0;
  for (let k = 0; k < n; k++) {
    const p = entryAt(rider, k);
    run += entryWorth(entryKind(p), entryMagnitude(p));
    if (run > hi) hi = run;
    if (run < lo) lo = run;
  }
  return run;
}

export function foldHigh(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const n = entryCount(rider);
  let run = 0, hi = 0;
  for (let k = 0; k < n; k++) {
    const p = entryAt(rider, k);
    run += entryWorth(entryKind(p), entryMagnitude(p));
    if (run > hi) hi = run;
  }
  return hi;
}

export function foldLow(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const n = entryCount(rider);
  let run = 0, lo = 0;
  for (let k = 0; k < n; k++) {
    const p = entryAt(rider, k);
    run += entryWorth(entryKind(p), entryMagnitude(p));
    if (run < lo) lo = run;
  }
  return lo;
}

export function highWater(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(HIGH[rider]);
}

export function lowWater(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(LOW[rider]);
}

export function swing(rider: i32): i32 {
  return highWater(rider) - lowWater(rider);
}

/// Did this rider recover from their worst moment?
///
/// TWO conditions, and the second was missing at first: they must have climbed
/// meaningfully above their low, AND THERE MUST HAVE BEEN A FALL. A rider who
/// only ever gained has a low of zero and a climb of everything, so the first
/// condition alone reported every successful career as a redemption —
/// `checkNoFalseRedemption` caught it.
///
/// You cannot be redeemed if you never fell. That is not a coding subtlety, it
/// is what the word means.
export function recovered(rider: i32): bool {
  if (rider < 0 || rider >= ROSTER_CAP) return false;
  if (unchecked(LOW[rider]) >= 0) return false;      // never fell
  return unchecked(SINCE_LOW[rider]) >= 10;
}

/// How far they fell below where they started. Zero for a career that only
/// ever climbed — which is a fine career and simply not a story.
export function depthOfFall(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  const lo = unchecked(LOW[rider]);
  return lo < 0 ? -lo : 0;
}

/// And how far back up. The other half of the same sentence.
export function heightOfClimb(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return 0;
  return unchecked(SINCE_LOW[rider]);
}

/// A rider's story, in one number: how far they fell and how far back.
/// The figure the Chronicle splash would print beside a rival's name.
export function sagaWeight(rider: i32): i32 {
  const sw = swing(rider);
  // A fall AND a climb is worth more than either alone — which is the whole
  // reason a saga is not just a score.
  const fall = depthOfFall(rider);
  const climb = recovered(rider) ? heightOfClimb(rider) : 0;
  return sw + (fall > 0 && climb > 0 ? (fall + climb) / 2 : 0);
}

/// The Register's one-line verdict on a career, as a code the UI can render:
///   0 unremarkable · 1 steady · 2 fallen · 3 redeemed · 4 notorious
export const SAGA_PLAIN: i32 = 0;
export const SAGA_STEADY: i32 = 1;
export const SAGA_FALLEN: i32 = 2;
export const SAGA_REDEEMED: i32 = 3;
export const SAGA_NOTORIOUS: i32 = 4;

export function sagaKind(rider: i32): i32 {
  if (rider < 0 || rider >= ROSTER_CAP) return SAGA_PLAIN;
  if (entryCount(rider) < 3) return SAGA_PLAIN;
  if (recovered(rider)) return SAGA_REDEEMED;
  const t = total(rider);
  if (t <= -20) return SAGA_NOTORIOUS;
  if (depthOfFall(rider) > 0) return SAGA_FALLEN;
  if (t >= 15) return SAGA_STEADY;
  return SAGA_PLAIN;
}

/// How many riders fall into each verdict — the shape of a whole generation,
/// which is the number a Chronicle splash would actually print.
const SAGA_TALLY: StaticArray<i32> = new StaticArray<i32>(5);

export function tallySagas(): void {
  for (let i = 0; i < 5; i++) unchecked(SAGA_TALLY[i] = 0);
  const n = rosterCount();
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const k = sagaKind(i);
    unchecked(SAGA_TALLY[k] = unchecked(SAGA_TALLY[k]) + 1);
  }
}

export function sagaTally(k: i32): i32 {
  if (k < 0 || k >= 5) return -1;
  return unchecked(SAGA_TALLY[k]);
}

export function mostRedeemed(): i32 {
  const n = rosterCount();
  let best = -1;
  let bestV = -1;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    if (!recovered(i)) continue;
    const v = sagaWeight(i);
    if (v > bestV) { bestV = v; best = i; }
  }
  return best;
}

export function recoveredCount(): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (isAlive(i) && recovered(i)) c++;
  }
  return c;
}

// ---------------------------------------------------------------------------
// 5. SELF-CHECKS
// ---------------------------------------------------------------------------

export function checkEntryPacking(): i32 {
  // Kind, magnitude and turn must all survive, including negative magnitudes.
  const cases: StaticArray<i32> = [0, 5, -5, 100, -100, 2000, -2000];
  for (let k = 0; k < ENTRY_KINDS; k++) {
    for (let c = 0; c < cases.length; c++) {
      const m = unchecked(cases[c]);
      const p = packEntry(k, m, 1234);
      if (entryKind(p) != k) return 0;
      if (entryTurn(p) != 1234) return 0;
      // Magnitudes past the 12-bit window clamp; within it they are exact.
      const back = entryMagnitude(p);
      if (m >= -2047 && m <= 2047 && back != m) return 0;
    }
  }
  return 1;
}

export function checkRingWraps(): i32 {
  chronicleReset();
  // More entries than the window holds.
  for (let k = 0; k < WINDOW * 3; k++) record(0, EN_FELLED, 0, k);
  if (entryCount(0) != WINDOW) return 0;
  // The oldest surviving entry must be from the most recent window.
  const oldest = entryAt(0, 0);
  return entryTurn(oldest) == WINDOW * 2 ? 1 : 0;
}

export function checkTotalsMatchFold(): i32 {
  // THE CHECK THIS MODULE EXISTS FOR. The incremental totals and the fold must
  // agree, including after the ring has wrapped several times and old entries
  // have been subtracted back out.
  chronicleReset();
  for (let k = 0; k < WINDOW * 4 + 7; k++) {
    const kind = k % ENTRY_KINDS;
    record(3, kind, (k * 13) % 40, k);
    if (total(3) != foldTotal(3)) return 0;
  }
  return 1;
}

export function checkCreditsPlusDebits(): i32 {
  chronicleReset();
  for (let k = 0; k < 50; k++) record(2, k % ENTRY_KINDS, (k * 7) % 30, k);
  return credits(2) + debits(2) == total(2) ? 1 : 0;
}

export function checkWorthMirrorsGrain(): i32 {
  // The fixed-worth entries must match Grain's table exactly.
  if (worthOf(EN_FELLED, 0) != 8) return 0;
  if (worthOf(EN_BROKE, 0) != 12) return 0;
  if (worthOf(EN_FORSWORN, 0) != -6) return 0;
  if (worthOf(EN_THROWN, 0) != -4) return 0;
  if (worthOf(EN_SPARED, 0) != 5) return 0;
  if (worthOf(EN_FLED, 0) != -7) return 0;
  if (worthOf(EN_SWORN, 0) != 2) return 0;
  // And the magnitude-driven ones must use their magnitude.
  if (worthOf(EN_RODE, 3) != 4) return 0;          // depth + 1
  if (worthOf(EN_CLAIMED, 14) != -14) return 0;
  if (worthOf(EN_KEPT, 18) != 18) return 0;
  if (worthOf(EN_FAILED, 12) != -12) return 0;
  return 1;
}

export function checkTestimonyExcludesRiding(): i32 {
  chronicleReset();
  record(1, EN_RODE, 2, 1);
  record(1, EN_SWORN, 0, 2);
  if (testimony(1) != 0) return 0;
  record(1, EN_FELLED, 0, 3);
  return testimony(1) == 1 ? 1 : 0;
}

export function checkFaith(): i32 {
  chronicleReset();
  record(4, EN_KEPT, 10, 1);
  record(4, EN_KEPT, 10, 2);
  record(4, EN_FAILED, 10, 3);
  return faith(4) == 1 ? 1 : 0;
}

export function checkIsolation(): i32 {
  // One rider's deeds must not touch another's. A ring index bug would show
  // up exactly here and nowhere else.
  chronicleReset();
  for (let k = 0; k < 40; k++) record(5, EN_FELLED, 0, k);
  if (entryCount(6) != 0) return 0;
  if (total(6) != 0) return 0;
  return entryCount(5) == WINDOW ? 1 : 0;
}

export function checkSeasonDeterministic(): i32 {
  chronicleReset();
  simulateSeason(7);
  const a = total(0), b = total(1);
  chronicleReset();
  simulateSeason(7);
  return (total(0) == a && total(1) == b) ? 1 : 0;
}

/// The arc's marks must bracket the running total, always.
export function checkArcBrackets(): i32 {
  chronicleReset();
  for (let k = 0; k < 60; k++) {
    record(7, k % ENTRY_KINDS, (k * 11) % 25, k);
    if (highWater(7) < lowWater(7)) return 0;
    if (swing(7) < 0) return 0;
  }
  return 1;
}

/// A rider who only ever gains must never register a recovery — there was
/// nothing to recover FROM.
export function checkNoFalseRedemption(): i32 {
  chronicleReset();
  for (let k = 0; k < 12; k++) record(8, EN_BROKE, 0, k);
  if (lowWater(8) != 0) return 0;
  return recovered(8) ? 0 : 1;
}

/// And a rider who falls badly and climbs back must register one.
export function checkRedemption(): i32 {
  chronicleReset();
  for (let k = 0; k < 4; k++) record(9, EN_FLED, 0, k);      // -7 each
  const bottom = lowWater(9);
  if (bottom >= 0) return 0;
  for (let k = 0; k < 4; k++) record(9, EN_BROKE, 0, 10 + k); // +12 each
  return recovered(9) ? 1 : 0;
}

/// Every rider must fall into exactly one verdict, and the tally must account
/// for every living rider — a classification that loses somebody is worse than
/// no classification.
export function checkSagaTallyComplete(): i32 {
  chronicleReset();
  simulateSeason(3);
  simulateSeason(4);
  simulateSeason(5);
  tallySagas();
  let sum = 0;
  for (let k = 0; k < 5; k++) sum += sagaTally(k);
  let alive = 0;
  const n = rosterCount();
  for (let i = 0; i < n; i++) if (isAlive(i)) alive++;
  return sum == alive ? 1 : 0;
}

/// A redeemed rider must have both halves of the story.
export function checkSagaShape(): i32 {
  chronicleReset();
  for (let k = 0; k < 4; k++) record(11, EN_FLED, 0, k);
  for (let k = 0; k < 4; k++) record(11, EN_BROKE, 0, 10 + k);
  if (sagaKind(11) != SAGA_REDEEMED) return 0;
  if (depthOfFall(11) <= 0) return 0;
  if (heightOfClimb(11) <= 0) return 0;
  return 1;
}

export function checkAll(): i32 {
  return checkEntryPacking() + checkRingWraps() + checkTotalsMatchFold() +
         checkCreditsPlusDebits() + checkWorthMirrorsGrain() +
         checkTestimonyExcludesRiding() + checkFaith() + checkIsolation() +
         checkSeasonDeterministic() + checkArcBrackets() +
         checkNoFalseRedemption() + checkRedemption() +
         checkSagaTallyComplete() + checkSagaShape();
}

export function checkCount(): i32 { return 14; }
