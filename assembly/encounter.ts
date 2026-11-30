// ============================================================================
// ENCOUNTER — what happens when a rival is close enough to matter.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v2.19, the third of the AssemblyScript graft. `roster.ts` holds the rivals,
// `steering.ts` moves them, and this decides what they DO when they arrive.
//
// It is the module that turns the NPC arc from scenery into play. Every branch
// below hooks something the game already has and that currently resolves
// without anybody present:
//
//   - RECOGNITION — Zig's `recognise()` decides whether you can read a banner
//     at distance. Nothing ever called it, because there were no banners.
//   - CLAIMS — `covet.js`'s twelve pretexts were written to be SPOKEN by
//     somebody standing in front of you. Until now they arrived from nowhere.
//   - THE LISTS — Grain's `lists.gr` resolves a pass. This is what walks a
//     rival up to the point of demanding one.
//
//   `staticarray`  — the encounter queue and the cooldown table are fixed and
//                    allocated once. An encounter system that allocates per
//                    event allocates hardest exactly when the game is busiest.
//   `bitpacking`   — an encounter packs (kind, rival, distance) into one i32,
//                    so the queue is a flat integer array JS can read with a
//                    single view and no per-item marshalling.
//   `unchecked`    — the queue sweep runs without bounds checks it has already
//                    proven.
//   `inline`       — predicate helpers vanish into their call sites.
//   `linearmemory` — reads rider state straight from the shared buffer.
//   `determinism`  — every roll comes from the rider's own stream, so the same
//                    seed produces the same encounters. A rival that behaves
//                    differently on reload is a rival the player cannot learn.
// ============================================================================

import {
  ROSTER_CAP, rosterCount, isAlive, hasFlag, addFlag, clearFlag,
  getX, getY, getHouse, getArcana, getStanding, getGear, getNerve,
  getHp, setHp, getSeed, getMount, getLoco, mix3, adjustStanding,
  RF_HOSTILE, RF_SEEN, RF_CLAIMANT, RF_BOUND, RF_YIELDED, RF_AFOOT,
  RF_WINDED, RF_PURSUING, RF_FLEEING
} from './roster';

import { pursue, fleeFrom, calm } from './steering';

// ---------------------------------------------------------------------------
// 0. RECOGNITION
//
// Mirrors Zig's `recognise()`: legibility plus a look bonus, less two thirds
// of a point per tile, plus a small die. Two thresholds — certain, probable,
// and nothing.
//
// This is the first thing that happens in any encounter, and it decides how
// much the player is told before they must choose.
// ---------------------------------------------------------------------------

export const REC_NOTHING: i32 = 0;
export const REC_PROBABLE: i32 = 1;
export const REC_CERTAIN: i32 = 2;

/// A rider's heraldic legibility, derived from its gear and house. A
/// well-appointed rider of a known house reads further than a nobody.
@inline function legibility(i: i32): i32 {
  let leg = 4;
  if (hasFlag(i, RF_BOUND)) leg += 3;         // a house means a banner
  const gear = getGear(i);
  // Each carried thing adds a little; popcount, by the classic trick.
  let g = gear;
  g = g - ((g >> 1) & 0x5555);
  g = (g & 0x3333) + ((g >> 2) & 0x3333);
  g = (g + (g >> 4)) & 0x0F0F;
  const pieces = <i32>((g * 0x0101) >> 8) & 0x1F;
  leg += pieces > 5 ? 5 : pieces;
  if (hasFlag(i, RF_AFOOT)) leg -= 2;         // no banner over a mount
  return leg < 0 ? 0 : (leg > 12 ? 12 : leg);
}

export function legibilityOf(i: i32): i32 {
  if (i < 0 || i >= rosterCount()) return -1;
  return legibility(i);
}

export function recognise(i: i32, distance: i32, lookBonus: i32): i32 {
  if (i < 0 || i >= rosterCount()) return REC_NOTHING;
  const leg = legibility(i);
  const roll = <i32>(mix3(getSeed(i), distance, 5) % 6);
  const score = leg + lookBonus - ((distance * 2) / 3) + roll;
  if (score >= 16) return REC_CERTAIN;
  if (score >= 9) return REC_PROBABLE;
  return REC_NOTHING;
}

/// Sweep every rival and mark the ones the player can currently read.
/// Returns how many became newly recognised — the number that should make the
/// HUD say something.
export function sweepRecognition(px: i32, py: i32, lookBonus: i32): i32 {
  const n = rosterCount();
  let fresh = 0;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const dx = getX(i) - px, dy = getY(i) - py;
    const adx = dx < 0 ? -dx : dx;
    const ady = dy < 0 ? -dy : dy;
    const d = adx > ady ? adx : ady;
    if (d > 24) { clearFlag(i, RF_SEEN); continue; }
    const r = recognise(i, d, lookBonus);
    if (r >= REC_PROBABLE) {
      if (!hasFlag(i, RF_SEEN)) fresh++;
      addFlag(i, RF_SEEN);
    } else {
      clearFlag(i, RF_SEEN);
    }
  }
  return fresh;
}

export function countSeen(): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) if (hasFlag(i, RF_SEEN)) c++;
  return c;
}

// ---------------------------------------------------------------------------
// 1. THE ENCOUNTER QUEUE
//
// TECHNIQUE: bitpacking. One i32 per event:
//
//   bits  0..7   kind
//   bits  8..15  distance (clamped to 255)
//   bits 16..31  rival index
//
// JS reads the queue as one Int32Array view over linear memory and unpacks it
// with shifts — no per-event object, no allocation, no marshalling.
// ---------------------------------------------------------------------------

export const ENC_NONE: i32 = 0;
export const ENC_SIGHTED: i32 = 1;      // you can read their arms
export const ENC_HAILED: i32 = 2;       // they want to talk
export const ENC_CLAIM: i32 = 3;        // they want something you carry
export const ENC_CHALLENGE: i32 = 4;    // the Lists
export const ENC_AMBUSH: i32 = 5;       // no conversation
export const ENC_FLED: i32 = 6;         // they want no part of you
export const ENC_YIELD: i32 = 7;        // they are done

const QUEUE_CAP: i32 = 64;
const QUEUE: StaticArray<i32> = new StaticArray<i32>(QUEUE_CAP);
let queueLen: i32 = 0;

@inline function pack(kind: i32, rival: i32, dist: i32): i32 {
  const d = dist < 0 ? 0 : (dist > 255 ? 255 : dist);
  return (kind & 0xFF) | ((d & 0xFF) << 8) | ((rival & 0xFFFF) << 16);
}

export function encKind(p: i32): i32 { return p & 0xFF; }
export function encDist(p: i32): i32 { return (p >> 8) & 0xFF; }
export function encRival(p: i32): i32 { return (p >> 16) & 0xFFFF; }

export function queuePtr(): i32 { return <i32>changetype<usize>(QUEUE); }
export function queueCap(): i32 { return QUEUE_CAP; }
export function queueLength(): i32 { return queueLen; }
export function queueClear(): void { queueLen = 0; }

export function queueAt(i: i32): i32 {
  if (i < 0 || i >= queueLen) return 0;
  return unchecked(QUEUE[i]);
}

@inline function push(kind: i32, rival: i32, dist: i32): bool {
  if (queueLen >= QUEUE_CAP) return false;
  unchecked(QUEUE[queueLen] = pack(kind, rival, dist));
  queueLen++;
  return true;
}

// ---------------------------------------------------------------------------
// 2. COOLDOWNS
//
// A rival that hails you every frame is not a character, it is a tax. Each
// rider carries its own cooldown, and the cooldown is generous.
// ---------------------------------------------------------------------------

const COOLDOWN: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

export function resetCooldowns(): void {
  for (let i = 0; i < ROSTER_CAP; i++) unchecked(COOLDOWN[i] = 0);
}

export function cooldownOf(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return -1;
  return unchecked(COOLDOWN[i]);
}

export function tickCooldowns(): void {
  const n = rosterCount();
  for (let i = 0; i < n; i++) {
    const c = unchecked(COOLDOWN[i]);
    if (c > 0) unchecked(COOLDOWN[i] = c - 1);
  }
}

// ---------------------------------------------------------------------------
// 3. DISPOSITION
//
// What a rival WANTS from the player, before distance or opportunity. Derived
// from standing, house, gear and their own stream — deterministic, so a rider
// the player has learned to expect behaves the way they expect.
// ---------------------------------------------------------------------------

export const DISP_INDIFFERENT: i32 = 0;
export const DISP_CURIOUS: i32 = 1;
export const DISP_COVETOUS: i32 = 2;    // wants what you carry
export const DISP_PROUD: i32 = 3;       // wants the Lists
export const DISP_HOSTILE: i32 = 4;
export const DISP_AFRAID: i32 = 5;

export function disposition(i: i32, playerStanding: i32, playerGear: i32): i32 {
  if (i < 0 || i >= rosterCount()) return DISP_INDIFFERENT;

  const mine = getStanding(i);
  const gap = playerStanding - mine;

  // Their own inclination, from their own stream. Fixed for the life of the
  // rider, so they have a personality rather than a mood.
  const bent = <i32>(mix3(getSeed(i), 21, 0) % 100);

  // Someone far above them is worth challenging if proud, avoiding if not.
  if (gap > 40) {
    if (bent < 25) return DISP_PROUD;
    if (bent < 55) return DISP_AFRAID;
    return DISP_CURIOUS;
  }
  // Someone far below them is worth robbing.
  if (gap < -40) {
    if (bent < 45) return DISP_COVETOUS;
    if (bent < 70) return DISP_HOSTILE;
    return DISP_INDIFFERENT;
  }
  // Near-peers: what you carry decides it.
  let g = playerGear;
  g = g - ((g >> 1) & 0x5555);
  g = (g & 0x3333) + ((g >> 2) & 0x3333);
  g = (g + (g >> 4)) & 0x0F0F;
  const carried = <i32>((g * 0x0101) >> 8) & 0x1F;

  if (carried >= 5 && bent < 50) return DISP_COVETOUS;
  if (hasFlag(i, RF_HOSTILE)) return DISP_HOSTILE;
  if (bent < 20) return DISP_PROUD;
  if (bent < 60) return DISP_CURIOUS;
  return DISP_INDIFFERENT;
}

// ---------------------------------------------------------------------------
// 4. THE SWEEP
//
// The one function the game calls each frame. Everything above is in service
// of this: look at who is near, decide what they want, and queue it.
// ---------------------------------------------------------------------------

let hails: i32 = 0;
let claims: i32 = 0;
let challenges: i32 = 0;
let ambushes: i32 = 0;

export function sweep(px: i32, py: i32, playerStanding: i32, playerGear: i32,
                      lookBonus: i32): i32 {
  queueClear();
  const n = rosterCount();

  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    if (unchecked(COOLDOWN[i]) > 0) continue;

    const dx = getX(i) - px, dy = getY(i) - py;
    const adx = dx < 0 ? -dx : dx;
    const ady = dy < 0 ? -dy : dy;
    const d = adx > ady ? adx : ady;
    if (d > 20) continue;

    const seen = recognise(i, d, lookBonus);

    // Beyond speaking distance, the most that happens is being noticed.
    if (d > 8) {
      if (seen >= REC_PROBABLE && !hasFlag(i, RF_SEEN)) {
        addFlag(i, RF_SEEN);
        if (!push(ENC_SIGHTED, i, d)) break;
        unchecked(COOLDOWN[i] = 90);
      }
      continue;
    }

    const disp = disposition(i, playerStanding, playerGear);

    // A rider already yielded wants nothing further.
    if (hasFlag(i, RF_YIELDED)) continue;

    if (disp == DISP_AFRAID) {
      fleeFrom(i, px, py);
      if (!push(ENC_FLED, i, d)) break;
      unchecked(COOLDOWN[i] = 240);
      continue;
    }

    if (disp == DISP_HOSTILE && d <= 3) {
      pursue(i, px, py);
      addFlag(i, RF_HOSTILE);
      if (!push(ENC_AMBUSH, i, d)) break;
      ambushes++;
      unchecked(COOLDOWN[i] = 180);
      continue;
    }

    if (disp == DISP_COVETOUS && d <= 5) {
      addFlag(i, RF_CLAIMANT);
      if (!push(ENC_CLAIM, i, d)) break;
      claims++;
      unchecked(COOLDOWN[i] = 600);   // a claim is a big event; do not repeat
      continue;
    }

    if (disp == DISP_PROUD && d <= 4) {
      if (!push(ENC_CHALLENGE, i, d)) break;
      challenges++;
      unchecked(COOLDOWN[i] = 600);
      continue;
    }

    if (disp == DISP_CURIOUS && d <= 4) {
      if (!push(ENC_HAILED, i, d)) break;
      hails++;
      unchecked(COOLDOWN[i] = 300);
      continue;
    }
  }
  return queueLen;
}

export function hailsSoFar(): i32 { return hails; }
export function claimsSoFar(): i32 { return claims; }
export function challengesSoFar(): i32 { return challenges; }
export function ambushesSoFar(): i32 { return ambushes; }

export function resetTallies(): void {
  hails = 0; claims = 0; challenges = 0; ambushes = 0;
}

// ---------------------------------------------------------------------------
// 5. ANSWERING
//
// What the player does about it. Each answer moves standing on both sides,
// because an encounter that costs nothing is an encounter nobody remembers.
// ---------------------------------------------------------------------------

export const ANS_IGNORE: i32 = 0;
export const ANS_GREET: i32 = 1;
export const ANS_YIELD: i32 = 2;
export const ANS_REFUSE: i32 = 3;
export const ANS_FIGHT: i32 = 4;

export function answer(i: i32, kind: i32, ans: i32): i32 {
  if (i < 0 || i >= rosterCount()) return 0;
  let playerDelta = 0;

  if (kind == ENC_CLAIM) {
    if (ans == ANS_YIELD) {
      adjustStanding(i, 8);
      playerDelta = -4;
      addFlag(i, RF_YIELDED);
      clearFlag(i, RF_CLAIMANT);
      calm(i);
    } else if (ans == ANS_REFUSE) {
      adjustStanding(i, -5);
      playerDelta = 3;
      addFlag(i, RF_HOSTILE);
      pursue(i, getX(i), getY(i));
    } else if (ans == ANS_FIGHT) {
      adjustStanding(i, -10);
      playerDelta = 6;
      addFlag(i, RF_HOSTILE);
    } else {
      // Ignoring a claim is not free: it is refusing without saying so.
      adjustStanding(i, -2);
      playerDelta = -1;
    }
  } else if (kind == ENC_CHALLENGE) {
    if (ans == ANS_FIGHT) {
      playerDelta = 5;
    } else if (ans == ANS_REFUSE || ans == ANS_IGNORE) {
      // Declining a challenge in the open costs standing — the crowd saw.
      adjustStanding(i, 4);
      playerDelta = -6;
      addFlag(i, RF_YIELDED);
    }
  } else if (kind == ENC_HAILED) {
    if (ans == ANS_GREET) {
      adjustStanding(i, 2);
      playerDelta = 2;
      calm(i);
    } else if (ans == ANS_IGNORE) {
      playerDelta = -1;
    }
  } else if (kind == ENC_AMBUSH) {
    if (ans == ANS_FIGHT) playerDelta = 4;
    else if (ans == ANS_YIELD) { playerDelta = -8; addFlag(i, RF_YIELDED); }
  }

  unchecked(COOLDOWN[i] = 600);
  return playerDelta;
}

// ---------------------------------------------------------------------------
// 6. THE LISTS, ENTERED
//
// The bridge to Grain's `lists.gr`. This module does not resolve a pass — that
// is the rules kernel's job, and duplicating it here is exactly the kind of
// second implementation the citation gate exists to prevent. What it does is
// decide WHO is in the lists, and with what.
// ---------------------------------------------------------------------------

let listsRival: i32 = -1;
let listsPasses: i32 = 0;
let listsWon: i32 = 0;
let listsLost: i32 = 0;

export function enterLists(i: i32): i32 {
  if (i < 0 || i >= rosterCount()) return -1;
  if (!isAlive(i)) return -2;
  listsRival = i;
  listsPasses = 0;
  listsWon = 0;
  listsLost = 0;
  return i;
}

export function listsOpponent(): i32 { return listsRival; }
export function listsGait(): i32 { return listsRival < 0 ? -1 : getLoco(listsRival); }
export function listsArcana(): i32 { return listsRival < 0 ? -1 : getArcana(listsRival); }
export function listsNerve(): i32 { return listsRival < 0 ? -1 : getNerve(listsRival); }

/// Record the outcome of a pass resolved elsewhere (by `lists.gr`).
/// 1 = the player took it, 0 = neutral, -1 = the rival took it.
export function recordPass(outcome: i32): i32 {
  if (listsRival < 0) return -1;
  listsPasses++;
  if (outcome > 0) {
    listsWon++;
    addFlag(listsRival, RF_WINDED);
    adjustStanding(listsRival, -3);
  } else if (outcome < 0) {
    listsLost++;
    clearFlag(listsRival, RF_WINDED);
    adjustStanding(listsRival, 3);
  }
  // A rival past its nerve yields rather than being ridden into the ground.
  if (listsLost == 0 && listsWon >= getNerve(listsRival)) {
    addFlag(listsRival, RF_YIELDED);
    return 2;                       // they yield
  }
  if (listsPasses >= 3) return 1;   // the course is run
  return 0;
}

export function listsPassCount(): i32 { return listsPasses; }
export function listsWonCount(): i32 { return listsWon; }
export function listsLostCount(): i32 { return listsLost; }

export function leaveLists(): void {
  if (listsRival >= 0) {
    clearFlag(listsRival, RF_WINDED);
    unchecked(COOLDOWN[listsRival] = 900);
  }
  listsRival = -1;
}

// ---------------------------------------------------------------------------
// 6b. THE ESCALATION LADDER
//
// The roadmap states the game's spine as a ladder:
//
//   a claim -> a pretext -> the Lists -> a feud -> a pitched battle ->
//   a holding changes hands
//
// Each rung is refusable and each refusal costs standing. Until now this module
// could produce a claim and a challenge and then had nowhere to go: a rival you
// refused twice simply asked again next season.
//
// The rung a rival has reached is kept per rider, and it only ever climbs. That
// is the point — an escalation that can quietly de-escalate is not an
// escalation, it is a mood.
// ---------------------------------------------------------------------------

export const RUNG_NONE: i32 = 0;
export const RUNG_CLAIM: i32 = 1;
export const RUNG_LISTS: i32 = 2;
export const RUNG_FEUD: i32 = 3;
export const RUNG_BATTLE: i32 = 4;

const RUNG: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

export function rungOf(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return RUNG_NONE;
  return unchecked(RUNG[i]);
}

export function resetRungs(): void {
  for (let i = 0; i < ROSTER_CAP; i++) unchecked(RUNG[i] = RUNG_NONE);
}

/// Climb one rung. Returns the new rung, or the same one if it is already at
/// the top — a rival cannot escalate past a pitched battle, because there is
/// nothing above it short of the Great Game itself.
export function escalate(i: i32): i32 {
  if (i < 0 || i >= ROSTER_CAP) return RUNG_NONE;
  const r = unchecked(RUNG[i]);
  if (r >= RUNG_BATTLE) return RUNG_BATTLE;
  unchecked(RUNG[i] = r + 1);
  if (r + 1 >= RUNG_FEUD) addFlag(i, RF_HOSTILE);
  return r + 1;
}

/// What refusing costs at this rung. It rises steeply, because the whole
/// design is that walking away gets dearer the longer you have been walking.
export function refusalCost(rung: i32): i32 {
  if (rung <= RUNG_NONE) return 0;
  if (rung == RUNG_CLAIM) return 2;
  if (rung == RUNG_LISTS) return 6;
  if (rung == RUNG_FEUD) return 14;
  return 30;                      // refusing a battle is abandoning ground
}

/// Answering at a rung. A refusal climbs the ladder AND costs; yielding ends
/// it. That asymmetry is the ladder's whole engine.
export function answerAtRung(i: i32, ans: i32): i32 {
  if (i < 0 || i >= rosterCount()) return 0;
  const rung = rungOf(i);

  if (ans == ANS_YIELD) {
    unchecked(RUNG[i] = RUNG_NONE);
    addFlag(i, RF_YIELDED);
    clearFlag(i, RF_HOSTILE);
    calm(i);
    adjustStanding(i, 6);
    return -refusalCost(rung) / 2;      // yielding costs, but half as much
  }

  if (ans == ANS_REFUSE || ans == ANS_IGNORE) {
    const cost = refusalCost(rung);
    escalate(i);
    adjustStanding(i, -2);
    return -cost;
  }

  if (ans == ANS_FIGHT) {
    // Meeting it head on stops the climb and pays.
    unchecked(RUNG[i] = RUNG_NONE);
    adjustStanding(i, -8);
    return rung * 4;
  }
  return 0;
}

/// How many rivals stand at or above a rung — the number that says whether the
/// player is in a quarrel or a war.
export function atOrAbove(rung: i32): i32 {
  const n = rosterCount();
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (isAlive(i) && rungOf(i) >= rung) c++;
  }
  return c;
}

/// The highest rung anybody has reached against the player.
export function highestRung(): i32 {
  const n = rosterCount();
  let hi = RUNG_NONE;
  for (let i = 0; i < n; i++) {
    if (!isAlive(i)) continue;
    const r = rungOf(i);
    if (r > hi) hi = r;
  }
  return hi;
}

// ---------------------------------------------------------------------------
// 7. SELF-CHECKS
// ---------------------------------------------------------------------------

export function checkPacking(): i32 {
  const p = pack(ENC_CLAIM, 1234, 200);
  if (encKind(p) != ENC_CLAIM) return 0;
  if (encRival(p) != 1234) return 0;
  if (encDist(p) != 200) return 0;
  // Distance must clamp rather than overflow into the rival field.
  const q = pack(ENC_HAILED, 7, 100000);
  if (encDist(q) != 255) return 0;
  if (encRival(q) != 7) return 0;
  return 1;
}

export function checkRecognitionFallsOff(): i32 {
  if (rosterCount() == 0) return 0;
  // Adjacent must never be worse than far. The die is small enough that a
  // legible rider at distance 1 beats the same rider at 20 every time.
  let near = 0, far = 0;
  for (let i = 0; i < rosterCount() && i < 20; i++) {
    near += recognise(i, 1, 2);
    far += recognise(i, 20, 2);
  }
  return near > far ? 1 : 0;
}

export function checkCooldownSuppresses(): i32 {
  resetCooldowns();
  resetTallies();
  const first = sweep(40, 40, 0, 0x3FF, 3);
  // Immediately again: every rider that fired is now on cooldown.
  const second = sweep(40, 40, 0, 0x3FF, 3);
  return second < first || first == 0 ? 1 : 0;
}

export function checkQueueBounded(): i32 {
  resetCooldowns();
  // Far more rivals than the queue can hold, all in range.
  const q = sweep(40, 40, 0, 0x3FF, 6);
  return q <= QUEUE_CAP ? 1 : 0;
}

export function checkDispositionStable(): i32 {
  // The same rider must want the same thing twice — a rival whose intent
  // flickers frame to frame cannot be learned.
  if (rosterCount() == 0) return 0;
  for (let i = 0; i < rosterCount() && i < 20; i++) {
    const a = disposition(i, 10, 0x0F);
    const b = disposition(i, 10, 0x0F);
    if (a != b) return 0;
  }
  return 1;
}

export function checkYieldedGoQuiet(): i32 {
  resetCooldowns();
  const n = rosterCount();
  if (n == 0) return 0;
  for (let i = 0; i < n; i++) addFlag(i, RF_YIELDED);
  const q = sweep(40, 40, 0, 0x3FF, 6);
  for (let i = 0; i < n; i++) clearFlag(i, RF_YIELDED);
  // Only sightings may remain; nobody who has yielded may claim or challenge.
  for (let k = 0; k < q; k++) {
    const kind = encKind(queueAt(k));
    if (kind == ENC_CLAIM || kind == ENC_CHALLENGE || kind == ENC_AMBUSH) return 0;
  }
  return 1;
}

export function checkAnswersCost(): i32 {
  if (rosterCount() == 0) return 0;
  // Refusing a claim must gain the player standing and cost the rival it.
  const before = getStanding(0);
  const delta = answer(0, ENC_CLAIM, ANS_REFUSE);
  if (delta <= 0) return 0;
  if (getStanding(0) >= before) return 0;
  // Declining a challenge must COST the player — the crowd saw.
  const d2 = answer(0, ENC_CHALLENGE, ANS_REFUSE);
  return d2 < 0 ? 1 : 0;
}

export function checkListsYield(): i32 {
  if (rosterCount() == 0) return 0;
  clearFlag(0, RF_YIELDED);
  enterLists(0);
  const nerve = listsNerve();
  let sawYield = 0;
  for (let p = 0; p < nerve + 2; p++) {
    if (recordPass(1) == 2) { sawYield = 1; break; }
  }
  leaveLists();
  return sawYield;
}

export function checkListsEndsAtThree(): i32 {
  if (rosterCount() == 0) return 0;
  clearFlag(0, RF_YIELDED);
  enterLists(0);
  // Alternate so nobody reaches their nerve; the course must still end.
  recordPass(1);
  recordPass(-1);
  const r = recordPass(0);
  leaveLists();
  return r == 1 ? 1 : 0;
}

/// The ladder must only ever climb, and must cap.
export function checkLadderClimbs(): i32 {
  resetRungs();
  if (rosterCount() == 0) return 0;
  let last = rungOf(0);
  for (let k = 0; k < 10; k++) {
    const r = escalate(0);
    if (r < last) return 0;
    last = r;
  }
  return last == RUNG_BATTLE ? 1 : 0;
}

/// Refusing must get dearer as the ladder climbs. If it did not, there would
/// be no reason to ever settle.
export function checkRefusalRises(): i32 {
  for (let r = 1; r < RUNG_BATTLE; r++) {
    if (refusalCost(r + 1) <= refusalCost(r)) return 0;
  }
  return refusalCost(RUNG_NONE) == 0 ? 1 : 0;
}

/// Yielding must end the matter; refusing must not.
export function checkYieldEndsIt(): i32 {
  resetRungs();
  if (rosterCount() == 0) return 0;
  escalate(0); escalate(0);
  if (rungOf(0) == RUNG_NONE) return 0;
  answerAtRung(0, ANS_YIELD);
  if (rungOf(0) != RUNG_NONE) return 0;
  clearFlag(0, RF_YIELDED);
  escalate(0);
  answerAtRung(0, ANS_REFUSE);
  return rungOf(0) > RUNG_NONE ? 1 : 0;
}

export function checkAll(): i32 {
  return checkPacking() + checkRecognitionFallsOff() + checkCooldownSuppresses() +
         checkQueueBounded() + checkDispositionStable() + checkYieldedGoQuiet() +
         checkAnswersCost() + checkListsYield() + checkListsEndsAtThree() +
         checkLadderClimbs() + checkRefusalRises() + checkYieldEndsIt();
}

export function checkCount(): i32 { return 12; }
