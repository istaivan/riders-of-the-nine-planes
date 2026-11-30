// ============================================================================
// STEERING — how a few hundred rivals decide where to put a hoof.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v2.19, the second of the AssemblyScript graft. `roster.ts` holds the rivals;
// this moves them. It is the per-frame loop, which is the only place in this
// whole project where the cost of a language actually shows.
//
// The design constraint that shapes everything below: THERE IS NO PATHFINDER
// HERE. Zig's `march.zig` has a proper no-allocation Dijkstra, and calling it
// once per rival per frame would be both slow and wrong — a rival does not
// recompute its whole route every sixtieth of a second, it commits to a
// heading and reconsiders occasionally. So this module does STEERING: cheap,
// local, and re-planned rarely.
//
//   `fixedpoint`   — positions advance in 16.16, the same format `c/fixed.c`
//                    defines, so a rival's position is identical whether the
//                    strategic layer or the client computed it. Floats would
//                    drift apart between the two.
//   `staticarray`  — every buffer is fixed and allocated once at module load.
//                    A per-frame loop that allocates is a per-frame loop that
//                    eventually stutters.
//   `unchecked`    — bounds checks stripped from the inner loops, where the
//                    bound is the loop's own.
//   `inline`       — the vector helpers vanish into their call sites.
//   `linearmemory` — steering reads position straight out of the shared
//                    roster buffer that C declared.
//   `bitpacking`   — a rival's steering state packs into the `flags` field
//                    that already exists, rather than a parallel array that
//                    could fall out of step with it.
// ============================================================================

import {
  ROSTER_CAP, rosterCount, isAlive, hasFlag, addFlag, clearFlag, clear, spawnBand,
  getX, getY, getDestX, getDestY, setX, setY, setDestX, setDestY,
  getLoco, getMomentum, setMomentum, getSeed, mix3,
  RF_ALIVE, RF_PURSUING, RF_FLEEING, RF_ON_ROAD, RF_WINDED
} from './roster';

// ---------------------------------------------------------------------------
// 0. FIXED POINT, MIRRORED FROM c/fixed.c
//
// 16.16. One unit is 65536. The same format, so a position computed here and
// a position computed in C are the same integer, not merely close.
// ---------------------------------------------------------------------------

export const FX_BITS: i32 = 16;
export const FX_ONE: i32 = 1 << FX_BITS;
const FX_HALF: i32 = FX_ONE >> 1;

@inline function fxMul(a: i32, b: i32): i32 {
  return <i32>((<i64>a * <i64>b) >> FX_BITS);
}

@inline function fxDiv(a: i32, b: i32): i32 {
  if (b == 0) return 0;
  return <i32>((<i64>a << FX_BITS) / <i64>b);
}

@inline function fxFromInt(n: i32): i32 { return n << FX_BITS; }
@inline function fxToInt(v: i32): i32 { return v >> FX_BITS; }

@inline function fxRound(v: i32): i32 {
  return v >= 0 ? ((v + FX_HALF) >> FX_BITS) : -(((-v) + FX_HALF) >> FX_BITS);
}

@inline function fxAbs(v: i32): i32 { return v < 0 ? -v : v; }

@inline function fxClamp(v: i32, lo: i32, hi: i32): i32 {
  return v < lo ? lo : (v > hi ? hi : v);
}

/// The octagonal distance approximation, matching `fx_dist_approx` in C:
/// max + 0.4 * min. Within about 4% of true, and — the part that matters —
/// exactly the same 4% wrong on both sides of the wire.
@inline function fxDistApprox(dx: i32, dy: i32): i32 {
  const ax = fxAbs(dx), ay = fxAbs(dy);
  const hi = ax > ay ? ax : ay;
  const lo = ax > ay ? ay : ax;
  return hi + fxMul(lo, 26214);
}

export function fxOne(): i32 { return FX_ONE; }

// ---------------------------------------------------------------------------
// 1. SUB-TILE POSITION
//
// The roster stores position as i16 TILES, because that is what a save wants
// and what C declared. But a rider moving at a fraction of a tile per frame
// needs sub-tile precision, so the fractional part lives here — in a parallel
// fixed array that is rebuilt from the roster whenever it is reseated.
//
// This is a deliberate split, and the honest note is that it is a compromise:
// the truth is in the roster (integers, shareable, saveable) and the precision
// is here (fixed point, per-frame, discarded). Reseat after any external
// change to a rider's position or the two will disagree.
// ---------------------------------------------------------------------------

const FRAC_X: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const FRAC_Y: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const VEL_X: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const VEL_Y: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const REPLAN: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

export function reseat(): void {
  const n = rosterCount();
  for (let i = 0; i < n; i++) {
    unchecked(FRAC_X[i] = fxFromInt(getX(i)));
    unchecked(FRAC_Y[i] = fxFromInt(getY(i)));
    unchecked(VEL_X[i] = 0);
    unchecked(VEL_Y[i] = 0);
    unchecked(REPLAN[i] = <i32>(mix3(getSeed(i), 11, i) % 30));
  }
}

export function fracX(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return 0;
  return unchecked(FRAC_X[i]);
}

export function fracY(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return 0;
  return unchecked(FRAC_Y[i]);
}

export function velX(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return 0;
  return unchecked(VEL_X[i]);
}

export function velY(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return 0;
  return unchecked(VEL_Y[i]);
}

// ---------------------------------------------------------------------------
// 2. SPEED BY LOCOMOTION
//
// The same eight modes Zig's `ground.zig` defines. A rival's speed is a
// property of how it crosses ground, which is the whole point of the
// locomotion system reaching this far.
// ---------------------------------------------------------------------------

const SPEED: StaticArray<i32> = [
  // in 16.16 tiles per step
  FX_ONE * 10 / 100,   // legs        0.10
  FX_ONE * 16 / 100,   // flying      0.16 — fastest, and pays for it elsewhere
  FX_ONE * 12 / 100,   // aquatic     0.12
  FX_ONE * 7  / 100,   // burrowing   0.07 — slow, but goes through things
  FX_ONE * 11 / 100,   // phasing     0.11
  FX_ONE * 13 / 100,   // rimeshod    0.13
  FX_ONE * 12 / 100,   // hovering    0.12
  FX_ONE * 8  / 100    // siegeweight 0.08 — a wall does not hurry
];

export function speedOf(loco: i32): i32 {
  if (loco < 0 || loco >= 8) return unchecked(SPEED[0]);
  return unchecked(SPEED[loco]);
}

/// Momentum makes a rider faster, up to half again. This is the same charge
/// system the player has, applied to rivals — because a rival that cannot
/// build a charge is not doing what the player is doing.
@inline function speedWithMomentum(loco: i32, mom: i32): i32 {
  const base = speedOf(loco);
  const bonus = fxMul(base, fxDiv(fxFromInt(mom), fxFromInt(8)));
  return base + (bonus > (base >> 1) ? (base >> 1) : bonus);
}

// ---------------------------------------------------------------------------
// 3. THE STEERING BEHAVIOURS
//
// Each returns a desired velocity in 16.16. They compose by addition, which is
// the entire elegance of steering: no state machine, no arbitration, just
// vectors that add up.
// ---------------------------------------------------------------------------

/// SEEK: toward a point, at full speed.
@inline function seek(px: i32, py: i32, tx: i32, ty: i32, speed: i32,
                      outIdx: i32): void {
  const dx = tx - px;
  const dy = ty - py;
  const d = fxDistApprox(dx, dy);
  if (d < (FX_ONE >> 6)) {
    unchecked(VEL_X[outIdx] = 0);
    unchecked(VEL_Y[outIdx] = 0);
    return;
  }
  unchecked(VEL_X[outIdx] = fxMul(fxDiv(dx, d), speed));
  unchecked(VEL_Y[outIdx] = fxMul(fxDiv(dy, d), speed));
}

/// FLEE: directly away.
@inline function flee(px: i32, py: i32, tx: i32, ty: i32, speed: i32,
                      outIdx: i32): void {
  const dx = px - tx;
  const dy = py - ty;
  const d = fxDistApprox(dx, dy);
  if (d < (FX_ONE >> 6)) return;
  unchecked(VEL_X[outIdx] = fxMul(fxDiv(dx, d), speed));
  unchecked(VEL_Y[outIdx] = fxMul(fxDiv(dy, d), speed));
}

/// SEPARATION: the cheap kind. Riders that end up on the same tile push apart,
/// and only same-tile pairs are considered — an O(n^2) neighbour sweep every
/// frame for 256 riders is 65,536 distance checks, which is exactly the sort
/// of thing that looks fine at 30 rivals and stutters at 200.
const SEP_X: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);
const SEP_Y: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

// A coarse spatial hash: one bucket per 8x8 tile block.
const GRID_SIDE: i32 = 16;
const BUCKETS: i32 = GRID_SIDE * GRID_SIDE;
const BUCKET_HEAD: StaticArray<i32> = new StaticArray<i32>(BUCKETS);
const BUCKET_NEXT: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

@inline function bucketOf(x: i32, y: i32): i32 {
  let bx = (x >> 3) % GRID_SIDE;
  let by = (y >> 3) % GRID_SIDE;
  if (bx < 0) bx += GRID_SIDE;
  if (by < 0) by += GRID_SIDE;
  return by * GRID_SIDE + bx;
}

/// Rebuild the spatial hash. A linked list per bucket, threaded through a
/// static array — no allocation, and the whole structure is two arrays.
export function rehash(): void {
  for (let b = 0; b < BUCKETS; b++) unchecked(BUCKET_HEAD[b] = -1);
  const n = rosterCount();
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) { unchecked(BUCKET_NEXT[i] = -1); continue; }
    const b = bucketOf(getX(i), getY(i));
    unchecked(BUCKET_NEXT[i] = unchecked(BUCKET_HEAD[b]));
    unchecked(BUCKET_HEAD[b] = i);
  }
}

export function bucketCount(): i32 { return BUCKETS; }

export function bucketSize(b: i32): i32 {
  if (b < 0 || b >= BUCKETS) return -1;
  let n = 0;
  let i = unchecked(BUCKET_HEAD[b]);
  while (i >= 0) { n++; i = unchecked(BUCKET_NEXT[i]); }
  return n;
}

/// Separation, using the hash: only riders in the same bucket are compared.
export function separate(strength: i32): void {
  const n = rosterCount();
  for (let i = 0; i < n; i++) {
    unchecked(SEP_X[i] = 0);
    unchecked(SEP_Y[i] = 0);
  }
  for (let b = 0; b < BUCKETS; b++) {
    let i = unchecked(BUCKET_HEAD[b]);
    while (i >= 0) {
      let j = unchecked(BUCKET_NEXT[i]);
      while (j >= 0) {
        const dx = getX(i) - getX(j);
        const dy = getY(i) - getY(j);
        if (dx == 0 && dy == 0) {
          // Exactly stacked: push apart deterministically, by index, so the
          // result does not depend on iteration order.
          const push = i < j ? strength : -strength;
          unchecked(SEP_X[i] = unchecked(SEP_X[i]) + push);
          unchecked(SEP_X[j] = unchecked(SEP_X[j]) - push);
        } else if (dx * dx + dy * dy <= 2) {
          unchecked(SEP_X[i] = unchecked(SEP_X[i]) + dx * strength);
          unchecked(SEP_Y[i] = unchecked(SEP_Y[i]) + dy * strength);
          unchecked(SEP_X[j] = unchecked(SEP_X[j]) - dx * strength);
          unchecked(SEP_Y[j] = unchecked(SEP_Y[j]) - dy * strength);
        }
        j = unchecked(BUCKET_NEXT[j]);
      }
      i = unchecked(BUCKET_NEXT[i]);
    }
  }
}

export function sepX(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return 0;
  return unchecked(SEP_X[i]);
}

// ---------------------------------------------------------------------------
// 4. THE STEP
//
// One frame. Fixed point in, integers out — the roster only ever holds whole
// tiles, and the fraction lives here.
// ---------------------------------------------------------------------------

let stepsTaken: i32 = 0;
let arrivals: i32 = 0;
let replans: i32 = 0;

export function stepAll(dtNum: i32, dtDen: i32): i32 {
  if (dtDen == 0) return 0;
  const n = rosterCount();
  let moved = 0;

  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;

    // A winded rider does not move. That is what winding IS, and it is the
    // same rule the Lists uses.
    if (hasFlag(i, RF_WINDED)) continue;

    const px = unchecked(FRAC_X[i]);
    const py = unchecked(FRAC_Y[i]);
    const tx = fxFromInt(getDestX(i));
    const ty = fxFromInt(getDestY(i));

    const speed = speedWithMomentum(getLoco(i), getMomentum(i));

    if (hasFlag(i, RF_FLEEING)) {
      flee(px, py, tx, ty, speed, i);
    } else {
      seek(px, py, tx, ty, speed, i);
    }

    // Separation nudges, at a fraction of a tile.
    const sx = unchecked(SEP_X[i]);
    const sy = unchecked(SEP_Y[i]);
    let vx = unchecked(VEL_X[i]) + (sx * (FX_ONE / 64));
    let vy = unchecked(VEL_Y[i]) + (sy * (FX_ONE / 64));

    // Scale by the timestep.
    vx = (vx * dtNum) / dtDen;
    vy = (vy * dtNum) / dtDen;

    const nx = px + vx;
    const ny = py + vy;
    unchecked(FRAC_X[i] = nx);
    unchecked(FRAC_Y[i] = ny);

    const tileX = fxRound(nx);
    const tileY = fxRound(ny);
    if (tileX != getX(i) || tileY != getY(i)) {
      setX(i, tileX);
      setY(i, tileY);
      moved++;
    }

    // Arrived?
    if (tileX == getDestX(i) && tileY == getDestY(i)) {
      arrivals++;
      unchecked(REPLAN[i] = 0);
    }

    // Momentum builds while moving toward a destination and bleeds otherwise.
    const m = getMomentum(i);
    if (vx != 0 || vy != 0) {
      if (m < 8) setMomentum(i, m + 1);
    } else if (m > 0) {
      setMomentum(i, m - 1);
    }
  }

  stepsTaken++;
  return moved;
}

export function stepsSoFar(): i32 { return stepsTaken; }
export function arrivalsSoFar(): i32 { return arrivals; }
export function replansSoFar(): i32 { return replans; }

export function resetCounters(): void {
  stepsTaken = 0;
  arrivals = 0;
  replans = 0;
}

// ---------------------------------------------------------------------------
// 5. RE-PLANNING
//
// A rival picks a new destination occasionally, not every frame. The counter
// is per-rider and staggered from its own seed, so two hundred rivals do not
// all replan on the same frame and produce a visible hitch.
// ---------------------------------------------------------------------------

export function tickReplans(width: i32, height: i32): i32 {
  const n = rosterCount();
  let did = 0;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    let c = unchecked(REPLAN[i]);
    if (c > 0) { unchecked(REPLAN[i] = c - 1); continue; }

    // New destination, deterministic from the rider's own stream.
    const h = mix3(getSeed(i), stepsTaken, i);
    const nx = <i32>(h % <u32>width);
    const ny = <i32>((h >> 11) % <u32>height);
    setDestX(i, nx);
    setDestY(i, ny);

    // Stagger: between 40 and 200 frames, from the same stream.
    unchecked(REPLAN[i] = 40 + <i32>((h >> 22) % 160));
    did++;
    replans++;
  }
  return did;
}

export function replanIn(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return -1;
  return unchecked(REPLAN[i]);
}

export function setDestination(i: i32, x: i32, y: i32): void {
  if (i < 0 || i >= rosterCount()) return;
  setDestX(i, x);
  setDestY(i, y);
  unchecked(REPLAN[i] = 60);
}

// ---------------------------------------------------------------------------
// 6. PURSUIT AND FLIGHT
//
// The two behaviours an encounter switches on. Both are the same steering with
// a different sign, which is why they are one code path.
// ---------------------------------------------------------------------------

export function pursue(i: i32, x: i32, y: i32): void {
  if (i < 0 || i >= rosterCount()) return;
  clearFlag(i, RF_FLEEING);
  addFlag(i, RF_PURSUING);
  setDestX(i, x);
  setDestY(i, y);
  unchecked(REPLAN[i] = 20);      // reconsider often while chasing
}

export function fleeFrom(i: i32, x: i32, y: i32): void {
  if (i < 0 || i >= rosterCount()) return;
  clearFlag(i, RF_PURSUING);
  addFlag(i, RF_FLEEING);
  setDestX(i, x);
  setDestY(i, y);
  unchecked(REPLAN[i] = 30);
}

export function calm(i: i32): void {
  if (i < 0 || i >= rosterCount()) return;
  clearFlag(i, RF_PURSUING);
  clearFlag(i, RF_FLEEING);
}

export function countPursuing(): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) if (hasFlag(i, RF_PURSUING)) c++;
  return c;
}

export function countFleeing(): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) if (hasFlag(i, RF_FLEEING)) c++;
  return c;
}

// ---------------------------------------------------------------------------
// 7. SELF-CHECKS
// ---------------------------------------------------------------------------

export function checkFixedPoint(): i32 {
  if (fxFromInt(1) != FX_ONE) return 0;
  if (fxToInt(FX_ONE * 5) != 5) return 0;
  if (fxMul(FX_ONE, FX_ONE) != FX_ONE) return 0;
  if (fxDiv(FX_ONE, FX_ONE) != FX_ONE) return 0;
  if (fxRound(FX_ONE + FX_HALF) != 2) return 0;
  if (fxRound(-(FX_ONE + FX_HALF)) != -2) return 0;
  // Division by zero must yield zero rather than trapping.
  if (fxDiv(FX_ONE, 0) != 0) return 0;
  return 1;
}

export function checkDistance(): i32 {
  // 3,4,5 — the approximation should be within about 5%.
  const d = fxDistApprox(fxFromInt(3), fxFromInt(4));
  const exact = fxFromInt(5);
  const err = fxAbs(d - exact);
  return err < (exact / 15) ? 1 : 0;
}

export function checkSpeeds(): i32 {
  // Flying must be the fastest and siege-weight the slowest, or the
  // locomotion table is not doing anything.
  let fastest = 0, slowest = 0;
  for (let i = 1; i < 8; i++) {
    if (speedOf(i) > speedOf(fastest)) fastest = i;
    if (speedOf(i) < speedOf(slowest)) slowest = i;
  }
  return (fastest == 1 && slowest == 3) ? 1 : 0;
}

export function checkArrival(): i32 {
  // A rider seeking a destination must reach it and stop.
  reseat();
  const n = rosterCount();
  if (n == 0) return 0;
  setDestination(0, getX(0) + 5, getY(0));
  const startX = getX(0);
  for (let f = 0; f < 400; f++) {
    rehash();
    separate(0);
    stepAll(1, 1);
    if (getX(0) == startX + 5) return 1;
  }
  return 0;
}

export function checkWindedDoesNotMove(): i32 {
  reseat();
  if (rosterCount() == 0) return 0;
  addFlag(0, RF_WINDED);
  setDestination(0, getX(0) + 10, getY(0));
  const x0 = getX(0);
  for (let f = 0; f < 60; f++) stepAll(1, 1);
  const moved = getX(0) != x0;
  clearFlag(0, RF_WINDED);
  return moved ? 0 : 1;
}

export function checkHashCoversAll(): i32 {
  rehash();
  const n = rosterCount();
  let seen = 0;
  for (let b = 0; b < BUCKETS; b++) seen += bucketSize(b);
  let alive = 0;
  for (let i = 0; i < n; i++) if (isAlive(i)) alive++;
  return seen == alive ? 1 : 0;
}

export function checkSeparationSymmetric(): i32 {
  // Two riders on the same tile must push apart by equal and opposite amounts,
  // or a crowd drifts in one direction forever.
  rehash();
  separate(1);
  const n = rosterCount();
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sepX(i);
  return sum == 0 ? 1 : 0;
}

export function checkReplanStagger(): i32 {
  // Replan counters must not all be equal, or every rival replans on the same
  // frame and the game hitches once a second.
  reseat();
  const n = rosterCount();
  if (n < 4) return 0;
  const first = replanIn(0);
  for (let i = 1; i < n; i++) {
    if (replanIn(i) != first) return 1;
  }
  return 0;
}

export function checkDeterminism(): i32 {
  // The same seed and the same steps must produce the same position. This is
  // the property the whole fixed-point choice exists to guarantee.
  //
  // NOTE: the run must be RESPAWNED, not merely reseated. The first version
  // called `reseat()` between the two passes, but reseat rebuilds the
  // fractional position FROM the roster — and the roster had already moved.
  // So the second pass started somewhere else and the check failed on a
  // difference it had created itself. A determinism test that does not reset
  // its initial conditions is testing nothing.
  clear();
  spawnBand(4242, 1, 20, 20, 12);
  reseat();
  if (rosterCount() == 0) return 0;
  setDestination(0, 60, 60);
  for (let f = 0; f < 50; f++) { rehash(); separate(1); stepAll(1, 2); }
  const ax = getX(0), ay = getY(0);

  clear();
  spawnBand(4242, 1, 20, 20, 12);
  reseat();
  setDestination(0, 60, 60);
  for (let f = 0; f < 50; f++) { rehash(); separate(1); stepAll(1, 2); }
  return (getX(0) == ax && getY(0) == ay) ? 1 : 0;
}

export function checkAll(): i32 {
  return checkFixedPoint() + checkDistance() + checkSpeeds() +
         checkHashCoversAll() + checkSeparationSymmetric() +
         checkReplanStagger() + checkArrival() + checkWindedDoesNotMove() +
         checkDeterminism();
}

export function checkCount(): i32 { return 9; }
