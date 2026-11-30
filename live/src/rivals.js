// ============================================================================
// THE RIVALS — the AssemblyScript rival system, finally driven.
//
// v6.63. `assembly/roster.ts`, `assembly/steering.ts`, `assembly/encounter.ts`
// and `assembly/chronicle.ts` have shipped in `as_module.wasm` since v4.10 —
// 224 exports, 3,565 lines, a complete rival roster, fixed-point steering,
// banner recognition, encounter queue and per-rider chronicles. Nothing in the
// client ever called them: the wasm audit's claim that the swarm's "public
// face IS called" was true of five tiny helpers (formation, HUD rows, bond
// rank) and false of everything that makes a rival a rival.
//
// This module is the driver the ROADMAP's own build order names first —
// "recognition on the road". It prefers the real wasm when the page has it
// (`window.polyitch.modules.as_module`) and otherwise answers from a
// byte-faithful JS twin, so a March carries riders in every harness and in
// any browser where the module is late or missing.
//
// THE TWIN RULE: every function below is ported line-for-line from the
// AssemblyScript, including the fixed-point arithmetic and the integer
// truncations. `tools/rivals_parity.mjs` runs both backings over identical
// sequences and demands identical tiles, flags, queues and totals — if the
// twin ever drifts, the parity harness turns red.
// ============================================================================

import { mix, reckoningEntryWorth, testimonyCredibility } from './polyglot.js';
import { folkName } from './folk.js';
import { LOCOMOTION } from './terrain.js';

// ---------------------------------------------------------------------------
// 1. THE CONSTANTS, MIRRORED FROM assembly/*
// ---------------------------------------------------------------------------

export const ROSTER_CAP = 256;
export const RIDER_BYTES = 28;

// roster.ts
export const RF_ALIVE = 1 << 0;
export const RF_MOUNTED = 1 << 1;
export const RF_HOSTILE = 1 << 2;
export const RF_BOUND = 1 << 3;
export const RF_WINDED = 1 << 4;
export const RF_ON_ROAD = 1 << 5;
export const RF_SEEN = 1 << 6;
export const RF_CLAIMANT = 1 << 7;
export const RF_AFOOT = 1 << 8;
export const RF_YIELDED = 1 << 9;
export const RF_PURSUING = 1 << 10;
export const RF_FLEEING = 1 << 11;

// encounter.ts
export const REC_NOTHING = 0;
export const REC_PROBABLE = 1;
export const REC_CERTAIN = 2;

export const ENC_NONE = 0;
export const ENC_SIGHTED = 1;
export const ENC_HAILED = 2;
export const ENC_CLAIM = 3;
export const ENC_CHALLENGE = 4;
export const ENC_AMBUSH = 5;
export const ENC_FLED = 6;
export const ENC_YIELD = 7;

export const DISP_INDIFFERENT = 0;
export const DISP_CURIOUS = 1;
export const DISP_COVETOUS = 2;
export const DISP_PROUD = 3;
export const DISP_HOSTILE = 4;
export const DISP_AFRAID = 5;

export const ANS_IGNORE = 0;
export const ANS_GREET = 1;
export const ANS_YIELD = 2;
export const ANS_REFUSE = 3;
export const ANS_FIGHT = 4;

export const RUNG_NONE = 0;
export const RUNG_CLAIM = 1;
export const RUNG_LISTS = 2;
export const RUNG_FEUD = 3;
export const RUNG_BATTLE = 4;

// chronicle.ts — the same twelve as Grain's reckoning.gr
export const EN_RODE = 0;
export const EN_FELLED = 1;
export const EN_BROKE = 2;
export const EN_SWORN = 3;
export const EN_FORSWORN = 4;
export const EN_CLAIMED = 5;
export const EN_KEPT = 6;
export const EN_FAILED = 7;
export const EN_UNHORSED = 8;
export const EN_THROWN = 9;
export const EN_SPARED = 10;
export const EN_FLED = 11;

const FX_BITS = 16;
const FX_ONE = 1 << FX_BITS;
const FX_HALF = FX_ONE >> 1;

// ---------------------------------------------------------------------------
// 2. THE TWIN
// ---------------------------------------------------------------------------

const WORTH = [1, 8, 12, 2, -6, 0, 0, 0, 0, -4, 5, -7];
const MAGNITUDE_KINDS = (1 << EN_RODE) | (1 << EN_CLAIMED) | (1 << EN_KEPT)
  | (1 << EN_FAILED) | (1 << EN_UNHORSED);

// 16.16 tiles per step, in ground.zig's order — identical to steering.ts.
const SPEED = [
  Math.floor(FX_ONE * 10 / 100),  // legs
  Math.floor(FX_ONE * 16 / 100),  // flying
  Math.floor(FX_ONE * 12 / 100),  // aquatic
  Math.floor(FX_ONE * 7 / 100),   // burrowing
  Math.floor(FX_ONE * 11 / 100),  // phasing
  Math.floor(FX_ONE * 13 / 100),  // rimeshod
  Math.floor(FX_ONE * 12 / 100),  // hovering
  Math.floor(FX_ONE * 8 / 100),   // siegeweight
];

// The tincture palette from banner.ts, keyed by heraldic name for drawing.
const TINCTURE_RGB = {
  or: 0xD4AF37, argent: 0xD8D8D8, gules: 0xB22222, azure: 0x2B4F81,
  sable: 0x23201E, vert: 0x2E6B37, purpure: 0x6B3FA0,
};

function tintOf(arms) {
  const f = arms && (arms.field || arms.tincture || arms.fieldTincture);
  const rgb = typeof f === 'string' ? TINCTURE_RGB[f] : null;
  if (rgb != null) return `#${rgb.toString(16).padStart(6, '0')}`;
  return '#c9a86a';
}

function entryWorth(kind, magnitude) {
  // v8.07 — THE RECKONING DECIDES (grain/reckoning.gr `entryWorth`, the
  // original of this table; the AssemblyScript and this twin are its
  // copies). Asked first now that the Grain engines are started; the
  // arithmetic below is the twin and answers whenever the module is absent.
  const g = reckoningEntryWorth(kind | 0, magnitude | 0);
  if (g !== null) return g | 0;
  if (((1 << kind) & MAGNITUDE_KINDS) === 0) return WORTH[kind] | 0;
  if (kind === EN_RODE) return (magnitude + 1) | 0;
  if (kind === EN_CLAIMED) return (-magnitude) | 0;
  if (kind === EN_KEPT) return magnitude | 0;
  if (kind === EN_FAILED) return (-magnitude) | 0;
  return magnitude | 0; // unhorsed
}

// The one state the twin keeps. Everything else is derived, exactly as the
// AssemblyScript derives it from the shared roster buffer.
function makeTwin() {
  const riders = [];               // one plain object per slot, 0..ROSTER_CAP
  let count = 0;

  const FRAC_X = new Int32Array(ROSTER_CAP);
  const FRAC_Y = new Int32Array(ROSTER_CAP);
  const VEL_X = new Int32Array(ROSTER_CAP);
  const VEL_Y = new Int32Array(ROSTER_CAP);
  const SEP_X = new Int32Array(ROSTER_CAP);
  const SEP_Y = new Int32Array(ROSTER_CAP);
  const REPLAN = new Int32Array(ROSTER_CAP);
  const BUCKET_HEAD = new Int32Array(256);
  const BUCKET_NEXT = new Int32Array(ROSTER_CAP);

  const COOLDOWN = new Int32Array(ROSTER_CAP);
  const RUNG = new Int32Array(ROSTER_CAP);

  const WINDOW = 16;
  const RING = new Int32Array(ROSTER_CAP * WINDOW);
  const CH_HEAD = new Int32Array(ROSTER_CAP);
  const CH_FILL = new Int32Array(ROSTER_CAP);
  const TOTAL = new Int32Array(ROSTER_CAP);
  const CREDIT = new Int32Array(ROSTER_CAP);
  const DEBIT = new Int32Array(ROSTER_CAP);
  const TESTIMONY = new Int32Array(ROSTER_CAP);
  const KEPT_COUNT = new Int32Array(ROSTER_CAP);
  const FAILED_COUNT = new Int32Array(ROSTER_CAP);
  const RUNNING = new Int32Array(ROSTER_CAP);
  const HIGH = new Int32Array(ROSTER_CAP);
  const LOW = new Int32Array(ROSTER_CAP);
  const SINCE_LOW = new Int32Array(ROSTER_CAP);

  let stepsTaken = 0;
  let arrivals = 0;
  let replans = 0;

  let hails = 0, claims = 0, challenges = 0, ambushes = 0;
  const QUEUE = new Int32Array(64);
  let queueLen = 0;

  let listsRival = -1;
  let listsPasses = 0, listsWon = 0, listsLost = 0;

  const ORDER = new Int32Array(ROSTER_CAP);

  const T = {
    // --------------------------------------------------------------- roster
    rosterCount: () => count,
    rosterCap: () => ROSTER_CAP,
    rosterPtr: () => 0,       // the twin has no linear memory; 0 is honest
    rosterBytes: () => ROSTER_CAP * RIDER_BYTES,
    riderBytes: () => RIDER_BYTES,

    clear() {
      riders.length = 0;
      count = 0;
    },

    mix3: (s, a, b) => mix(s, a, b),
    mixerAgrees: () => (mix(12345, 7, 3) === 655143913 ? 1 : 0),

    spawn(seed, house, x, y) {
      if (count >= ROSTER_CAP) return -1;
      const i = count;
      const s = mix(seed, i, 17);
      riders[i] = {
        id: i,
        house: house < 0 ? 0xFF : house | 0,
        mount: mix(s, 1, 0) % 96,
        loco: mix(s, 2, 0) % 8,
        arcana: mix(s, 3, 0) % 5,
        x: x | 0, y: y | 0,
        destX: x | 0, destY: y | 0,
        hp: 20 + (mix(s, 4, 0) % 30),
        momentum: 0,
        nerve: 2 + (mix(s, 5, 0) % 4),
        standing: 0,
        gear: mix(s, 6, 0) & 0x3FF,
        flags: RF_ALIVE | RF_MOUNTED | (house >= 0 ? RF_BOUND : 0),
        seed: s,
      };
      count++;
      return i;
    },

    spawnBand(seed, house, x, y, n) {
      let made = 0;
      for (let k = 0; k < n; k++) {
        const h = mix(seed, k, 31);
        const ox = x + ((h >>> 0) % 7) - 3;
        const oy = y + (((h >>> 8) % 7)) - 3;
        if (T.spawn((seed + k) >>> 0, house, ox, oy) < 0) break;
        made++;
      }
      return made;
    },

    isAlive: (i) => T.hasFlag(i, RF_ALIVE),
    getFlags: (i) => (i >= 0 && i < count ? riders[i].flags : 0),
    setFlags(i, f) { if (i >= 0 && i < count) riders[i].flags = f | 0; },
    hasFlag(i, f) { return i >= 0 && i < count && (riders[i].flags & f) !== 0; },
    addFlag(i, f) { if (i >= 0 && i < count) riders[i].flags |= f | 0; },
    clearFlag(i, f) { if (i >= 0 && i < count) riders[i].flags &= ~(f | 0); },
    getId: (i) => i,
    getSeed: (i) => (i >= 0 && i < count ? riders[i].seed : 0),
    getHouse: (i) => (i >= 0 && i < count ? riders[i].house : 0xFF),
    getMount: (i) => (i >= 0 && i < count ? riders[i].mount : 0),
    getLoco: (i) => (i >= 0 && i < count ? riders[i].loco : 0),
    getArcana: (i) => (i >= 0 && i < count ? riders[i].arcana : 0),
    getX: (i) => (i >= 0 && i < count ? riders[i].x : 0),
    getY: (i) => (i >= 0 && i < count ? riders[i].y : 0),
    setX(i, v) { if (i >= 0 && i < count) riders[i].x = v | 0; },
    setY(i, v) { if (i >= 0 && i < count) riders[i].y = v | 0; },
    getDestX: (i) => (i >= 0 && i < count ? riders[i].destX : 0),
    getDestY: (i) => (i >= 0 && i < count ? riders[i].destY : 0),
    setDestX(i, v) { if (i >= 0 && i < count) riders[i].destX = v | 0; },
    setDestY(i, v) { if (i >= 0 && i < count) riders[i].destY = v | 0; },
    getHp: (i) => (i >= 0 && i < count ? riders[i].hp : 0),
    setHp(i, v) { if (i >= 0 && i < count) riders[i].hp = v | 0; },
    getMomentum: (i) => (i >= 0 && i < count ? riders[i].momentum : 0),
    setMomentum(i, v) { if (i >= 0 && i < count) riders[i].momentum = v | 0; },
    getNerve: (i) => (i >= 0 && i < count ? riders[i].nerve : 0),
    getStanding: (i) => (i >= 0 && i < count ? riders[i].standing : 0),
    setStanding(i, v) { if (i >= 0 && i < count) riders[i].standing = v | 0; },
    getGear: (i) => (i >= 0 && i < count ? riders[i].gear : 0),
    setGear(i, v) { if (i >= 0 && i < count) riders[i].gear = v & 0x3FF; },

    countAlive() {
      let n = 0;
      for (let i = 0; i < count; i++) if (T.isAlive(i)) n++;
      return n;
    },
    countFlag(f) {
      let n = 0;
      for (let i = 0; i < count; i++) if (T.hasFlag(i, f)) n++;
      return n;
    },
    countHouse(house) {
      let n = 0;
      for (let i = 0; i < count; i++) if (riders[i].house === (house | 0)) n++;
      return n;
    },
    totalStanding() {
      let sum = 0;
      for (let i = 0; i < count; i++) sum += riders[i].standing;
      return sum | 0;
    },
    meanHp() {
      if (count === 0) return 0;
      let sum = 0;
      for (let i = 0; i < count; i++) sum += riders[i].hp;
      return Math.trunc(sum / count);
    },
    adjustStanding(i, delta) {
      if (i < 0 || i >= count) return 0;
      let v = riders[i].standing + (delta | 0);
      if (v > 32767) v = 32767;
      if (v < -32768) v = -32768;
      riders[i].standing = v;
      return v;
    },
    houseStanding(house) {
      let sum = 0;
      const h = house | 0;
      for (let i = 0; i < count; i++) if (riders[i].house === h) sum += riders[i].standing;
      return sum | 0;
    },
    championOf(house) {
      let best = -1, bestV = -100000;
      const h = house | 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (riders[i].house !== h) continue;
        const v = riders[i].standing * 2 + riders[i].hp;
        if (v > bestV) { bestV = v; best = i; }
      }
      return best;
    },
    rank() {
      for (let i = 0; i < count; i++) ORDER[i] = i;
      for (let i = 1; i < count; i++) {
        const key = ORDER[i];
        const kv = riders[key].standing;
        let j = i - 1;
        while (j >= 0 && riders[ORDER[j]].standing < kv) {
          ORDER[j + 1] = ORDER[j];
          j--;
        }
        ORDER[j + 1] = key;
      }
      return count;
    },
    rankedAt(i) {
      if (i < 0 || i >= count) return -1;
      return ORDER[i];
    },

    nearestTo(x, y, maxDist) {
      let best = -1, bestD = maxDist + 1;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        const d = cheb(x, y, riders[i].x, riders[i].y);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    },
    nearestHostile(x, y, maxDist) {
      let best = -1, bestD = maxDist + 1;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i) || !T.hasFlag(i, RF_HOSTILE)) continue;
        const d = cheb(x, y, riders[i].x, riders[i].y);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    },
    distanceTo(i, x, y) {
      if (i < 0 || i >= count) return -1;
      return cheb(x, y, riders[i].x, riders[i].y);
    },
    crowdAt(x, y, radius) {
      let n = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (cheb(x, y, riders[i].x, riders[i].y) <= radius) n++;
      }
      return n;
    },

    // ------------------------------------------------------------ steering
    fxOne: () => FX_ONE,
    speedOf(loco) {
      if (loco < 0 || loco >= 8) return SPEED[0];
      return SPEED[loco];
    },
    reseat() {
      for (let i = 0; i < count; i++) {
        FRAC_X[i] = riders[i].x << FX_BITS;
        FRAC_Y[i] = riders[i].y << FX_BITS;
        VEL_X[i] = 0;
        VEL_Y[i] = 0;
        REPLAN[i] = mix(riders[i].seed, 11, i) % 30;
      }
    },
    fracX: (i) => (i >= 0 && i < ROSTER_CAP ? FRAC_X[i] : 0),
    fracY: (i) => (i >= 0 && i < ROSTER_CAP ? FRAC_Y[i] : 0),
    velX: (i) => (i >= 0 && i < ROSTER_CAP ? VEL_X[i] : 0),
    velY: (i) => (i >= 0 && i < ROSTER_CAP ? VEL_Y[i] : 0),
    sepX: (i) => (i >= 0 && i < ROSTER_CAP ? SEP_X[i] : 0),
    sepY: (i) => (i >= 0 && i < ROSTER_CAP ? SEP_Y[i] : 0),

    rehash() {
      BUCKET_HEAD.fill(-1);
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) { BUCKET_NEXT[i] = -1; continue; }
        const b = bucketOf(riders[i].x, riders[i].y);
        BUCKET_NEXT[i] = BUCKET_HEAD[b];
        BUCKET_HEAD[b] = i;
      }
    },
    bucketCount: () => 256,
    bucketSize(b) {
      if (b < 0 || b >= 256) return -1;
      let n = 0, i = BUCKET_HEAD[b];
      while (i >= 0) { n++; i = BUCKET_NEXT[i]; }
      return n;
    },
    separate(strength) {
      SEP_X.fill(0);
      SEP_Y.fill(0);
      const s = strength | 0;
      for (let b = 0; b < 256; b++) {
        let i = BUCKET_HEAD[b];
        while (i >= 0) {
          let j = BUCKET_NEXT[i];
          while (j >= 0) {
            const dx = riders[i].x - riders[j].x;
            const dy = riders[i].y - riders[j].y;
            if (dx === 0 && dy === 0) {
              const push = i < j ? s : -s;
              SEP_X[i] = SEP_X[i] + push;
              SEP_X[j] = SEP_X[j] - push;
            } else if (dx * dx + dy * dy <= 2) {
              SEP_X[i] = SEP_X[i] + dx * s;
              SEP_Y[i] = SEP_Y[i] + dy * s;
              SEP_X[j] = SEP_X[j] - dx * s;
              SEP_Y[j] = SEP_Y[j] - dy * s;
            }
            j = BUCKET_NEXT[j];
          }
          i = BUCKET_NEXT[i];
        }
      }
    },

    stepAll(dtNum, dtDen) {
      if (dtDen === 0) return 0;
      let moved = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (T.hasFlag(i, RF_WINDED)) continue;
        const r = riders[i];
        const px = FRAC_X[i], py = FRAC_Y[i];
        const tx = r.destX << FX_BITS, ty = r.destY << FX_BITS;
        const speed = speedWithMomentum(r.loco, r.momentum);
        if (T.hasFlag(i, RF_FLEEING)) flee(px, py, tx, ty, speed, i);
        else seek(px, py, tx, ty, speed, i);

        const sx = SEP_X[i], sy = SEP_Y[i];
        let vx = VEL_X[i] + (sx * (FX_ONE / 64));
        let vy = VEL_Y[i] + (sy * (FX_ONE / 64));
        vx = Math.trunc((vx * dtNum) / dtDen);
        vy = Math.trunc((vy * dtNum) / dtDen);
        const nx = px + vx, ny = py + vy;
        FRAC_X[i] = nx;
        FRAC_Y[i] = ny;
        const tileX = fxRound(nx), tileY = fxRound(ny);
        if (tileX !== r.x || tileY !== r.y) {
          r.x = tileX;
          r.y = tileY;
          moved++;
        }
        if (tileX === r.destX && tileY === r.destY) {
          arrivals++;
          REPLAN[i] = 0;
        }
        const m = r.momentum;
        if (vx !== 0 || vy !== 0) {
          if (m < 8) r.momentum = m + 1;
        } else if (m > 0) {
          r.momentum = m - 1;
        }
      }
      stepsTaken++;
      return moved;
    },
    stepsSoFar: () => stepsTaken,
    arrivalsSoFar: () => arrivals,
    replansSoFar: () => replans,
    resetCounters() { stepsTaken = 0; arrivals = 0; replans = 0; },

    tickReplans(width, height) {
      let did = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        let c = REPLAN[i];
        if (c > 0) { REPLAN[i] = c - 1; continue; }
        const h = mix(riders[i].seed, stepsTaken, i);
        const nx = (h >>> 0) % (width | 0);
        const ny = (h >>> 11) % (height | 0);
        riders[i].destX = nx;
        riders[i].destY = ny;
        REPLAN[i] = 40 + ((h >>> 22) % 160);
        did++;
        replans++;
      }
      return did;
    },
    replanIn(i) {
      if (i < 0 || i >= ROSTER_CAP) return -1;
      return REPLAN[i];
    },
    setDestination(i, x, y) {
      if (i < 0 || i >= count) return;
      riders[i].destX = x | 0;
      riders[i].destY = y | 0;
      REPLAN[i] = 60;
    },
    pursue(i, x, y) {
      if (i < 0 || i >= count) return;
      T.clearFlag(i, RF_FLEEING);
      T.addFlag(i, RF_PURSUING);
      riders[i].destX = x | 0;
      riders[i].destY = y | 0;
      REPLAN[i] = 20;
    },
    fleeFrom(i, x, y) {
      if (i < 0 || i >= count) return;
      T.clearFlag(i, RF_PURSUING);
      T.addFlag(i, RF_FLEEING);
      riders[i].destX = x | 0;
      riders[i].destY = y | 0;
      REPLAN[i] = 30;
    },
    calm(i) {
      if (i < 0 || i >= count) return;
      T.clearFlag(i, RF_PURSUING);
      T.clearFlag(i, RF_FLEEING);
    },
    countPursuing() {
      let c = 0;
      for (let i = 0; i < count; i++) if (T.hasFlag(i, RF_PURSUING)) c++;
      return c;
    },
    countFleeing() {
      let c = 0;
      for (let i = 0; i < count; i++) if (T.hasFlag(i, RF_FLEEING)) c++;
      return c;
    },

    // ------------------------------------------------------------ encounter
    legibilityOf(i) {
      if (i < 0 || i >= count) return -1;
      return legibility(i);
    },
    recognise(i, distance, lookBonus) {
      if (i < 0 || i >= count) return REC_NOTHING;
      const leg = legibility(i);
      const roll = mix(riders[i].seed, distance | 0, 5) % 6;
      const score = leg + (lookBonus | 0) - Math.trunc(((distance | 0) * 2) / 3) + roll;
      if (score >= 16) return REC_CERTAIN;
      if (score >= 9) return REC_PROBABLE;
      return REC_NOTHING;
    },
    sweepRecognition(px, py, lookBonus) {
      let fresh = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        const dx = riders[i].x - (px | 0), dy = riders[i].y - (py | 0);
        const adx = dx < 0 ? -dx : dx, ady = dy < 0 ? -dy : dy;
        const d = adx > ady ? adx : ady;
        if (d > 24) { T.clearFlag(i, RF_SEEN); continue; }
        const r = T.recognise(i, d, lookBonus);
        if (r >= REC_PROBABLE) {
          if (!T.hasFlag(i, RF_SEEN)) fresh++;
          T.addFlag(i, RF_SEEN);
        } else {
          T.clearFlag(i, RF_SEEN);
        }
      }
      return fresh;
    },
    countSeen() {
      let c = 0;
      for (let i = 0; i < count; i++) if (T.hasFlag(i, RF_SEEN)) c++;
      return c;
    },

    queueLength: () => queueLen,
    queueClear() { queueLen = 0; },
    queueAt(i) {
      if (i < 0 || i >= queueLen) return 0;
      return QUEUE[i];
    },
    encKind: (p) => p & 0xFF,
    encDist: (p) => (p >> 8) & 0xFF,
    encRival: (p) => (p >> 16) & 0xFFFF,

    resetCooldowns() { COOLDOWN.fill(0); },
    cooldownOf(i) {
      if (i < 0 || i >= ROSTER_CAP) return 0;
      return COOLDOWN[i];
    },
    tickCooldowns() {
      for (let i = 0; i < ROSTER_CAP; i++) {
        if (COOLDOWN[i] > 0) COOLDOWN[i]--;
      }
    },

    disposition(i, playerStanding, playerGear) {
      if (i < 0 || i >= count) return DISP_INDIFFERENT;
      const r = riders[i];
      const gap = (playerStanding | 0) - r.standing;
      const bent = mix(r.seed, 21, 0) % 100;
      if (gap > 40) {
        if (bent < 25) return DISP_PROUD;
        if (bent < 55) return DISP_AFRAID;
        return DISP_CURIOUS;
      }
      if (gap < -40) {
        if (bent < 45) return DISP_COVETOUS;
        if (bent < 70) return DISP_HOSTILE;
        return DISP_INDIFFERENT;
      }
      let g = (playerGear | 0) & 0xFFFF;
      g = g - ((g >> 1) & 0x5555);
      g = (g & 0x3333) + ((g >> 2) & 0x3333);
      g = (g + (g >> 4)) & 0x0F0F;
      const carried = ((g * 0x0101) >> 8) & 0x1F;
      if (carried >= 5 && bent < 50) return DISP_COVETOUS;
      if (T.hasFlag(i, RF_HOSTILE)) return DISP_HOSTILE;
      if (bent < 20) return DISP_PROUD;
      if (bent < 60) return DISP_CURIOUS;
      return DISP_INDIFFERENT;
    },

    sweep(px, py, playerStanding, playerGear, lookBonus) {
      queueLen = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (COOLDOWN[i] > 0) continue;
        const dx = riders[i].x - (px | 0), dy = riders[i].y - (py | 0);
        const adx = dx < 0 ? -dx : dx, ady = dy < 0 ? -dy : dy;
        const d = adx > ady ? adx : ady;
        if (d > 20) continue;
        const seen = T.recognise(i, d, lookBonus);
        if (d > 8) {
          if (seen >= REC_PROBABLE && !T.hasFlag(i, RF_SEEN)) {
            T.addFlag(i, RF_SEEN);
            if (!push(ENC_SIGHTED, i, d)) break;
            COOLDOWN[i] = 90;
          }
          continue;
        }
        const disp = T.disposition(i, playerStanding, playerGear);
        if (T.hasFlag(i, RF_YIELDED)) continue;
        if (disp === DISP_AFRAID) {
          T.fleeFrom(i, px, py);
          if (!push(ENC_FLED, i, d)) break;
          COOLDOWN[i] = 240;
          continue;
        }
        if (disp === DISP_HOSTILE && d <= 3) {
          T.pursue(i, px, py);
          T.addFlag(i, RF_HOSTILE);
          if (!push(ENC_AMBUSH, i, d)) break;
          ambushes++;
          COOLDOWN[i] = 180;
          continue;
        }
        if (disp === DISP_COVETOUS && d <= 5) {
          T.addFlag(i, RF_CLAIMANT);
          if (!push(ENC_CLAIM, i, d)) break;
          claims++;
          COOLDOWN[i] = 600;
          continue;
        }
        if (disp === DISP_PROUD && d <= 4) {
          if (!push(ENC_CHALLENGE, i, d)) break;
          challenges++;
          COOLDOWN[i] = 600;
          continue;
        }
        if (disp === DISP_CURIOUS && d <= 4) {
          if (!push(ENC_HAILED, i, d)) break;
          hails++;
          COOLDOWN[i] = 300;
          continue;
        }
      }
      return queueLen;
    },
    hailsSoFar: () => hails,
    claimsSoFar: () => claims,
    challengesSoFar: () => challenges,
    ambushesSoFar: () => ambushes,
    resetTallies() { hails = 0; claims = 0; challenges = 0; ambushes = 0; },

    answer(i, kind, ans) {
      if (i < 0 || i >= count) return 0;
      let playerDelta = 0;
      if (kind === ENC_CLAIM) {
        if (ans === ANS_YIELD) {
          T.adjustStanding(i, 8);
          playerDelta = -4;
          T.addFlag(i, RF_YIELDED);
          T.clearFlag(i, RF_CLAIMANT);
          T.calm(i);
        } else if (ans === ANS_REFUSE) {
          T.adjustStanding(i, -5);
          playerDelta = 3;
          T.addFlag(i, RF_HOSTILE);
          T.pursue(i, riders[i].x, riders[i].y);
        } else if (ans === ANS_FIGHT) {
          T.adjustStanding(i, -10);
          playerDelta = 6;
          T.addFlag(i, RF_HOSTILE);
        } else {
          T.adjustStanding(i, -2);
          playerDelta = -1;
        }
      } else if (kind === ENC_CHALLENGE) {
        if (ans === ANS_FIGHT) {
          playerDelta = 5;
        } else if (ans === ANS_REFUSE || ans === ANS_IGNORE) {
          T.adjustStanding(i, 4);
          playerDelta = -6;
          T.addFlag(i, RF_YIELDED);
        }
      } else if (kind === ENC_HAILED) {
        if (ans === ANS_GREET) {
          T.adjustStanding(i, 2);
          playerDelta = 2;
          T.calm(i);
        } else if (ans === ANS_IGNORE) {
          playerDelta = -1;
        }
      } else if (kind === ENC_AMBUSH) {
        if (ans === ANS_FIGHT) playerDelta = 4;
        else if (ans === ANS_YIELD) { playerDelta = -8; T.addFlag(i, RF_YIELDED); }
      }
      COOLDOWN[i] = 600;
      return playerDelta;
    },

    enterLists(i) {
      if (i < 0 || i >= count) return -1;
      if (!T.isAlive(i)) return -2;
      listsRival = i;
      listsPasses = 0;
      listsWon = 0;
      listsLost = 0;
      return i;
    },
    listsOpponent: () => listsRival,
    listsGait: () => (listsRival < 0 ? -1 : riders[listsRival].loco),
    listsArcana: () => (listsRival < 0 ? -1 : riders[listsRival].arcana),
    listsNerve: () => (listsRival < 0 ? -1 : riders[listsRival].nerve),
    recordPass(outcome) {
      if (listsRival < 0) return -1;
      listsPasses++;
      if (outcome > 0) {
        listsWon++;
        T.addFlag(listsRival, RF_WINDED);
        T.adjustStanding(listsRival, -3);
      } else if (outcome < 0) {
        listsLost++;
        T.clearFlag(listsRival, RF_WINDED);
        T.adjustStanding(listsRival, 3);
      }
      if (listsLost === 0 && listsWon >= riders[listsRival].nerve) {
        T.addFlag(listsRival, RF_YIELDED);
        return 2;
      }
      if (listsPasses >= 3) return 1;
      return 0;
    },
    listsPassCount: () => listsPasses,
    listsWonCount: () => listsWon,
    listsLostCount: () => listsLost,
    leaveLists() {
      if (listsRival >= 0) {
        T.clearFlag(listsRival, RF_WINDED);
        COOLDOWN[listsRival] = 900;
      }
      listsRival = -1;
    },

    // ------------------------------------------------------------ chronicle
    worthOf(kind, magnitude) {
      if (kind < 0 || kind >= 12) return 0;
      return entryWorth(kind, magnitude);
    },
    chronicleReset() {
      CH_HEAD.fill(0); CH_FILL.fill(0); TOTAL.fill(0); CREDIT.fill(0);
      DEBIT.fill(0); TESTIMONY.fill(0); KEPT_COUNT.fill(0); FAILED_COUNT.fill(0);
      RUNNING.fill(0); HIGH.fill(0); LOW.fill(0); SINCE_LOW.fill(0);
      RING.fill(0);
    },
    record(rider, kind, magnitude, turn) {
      if (rider < 0 || rider >= ROSTER_CAP) return 0;
      if (kind < 0 || kind >= 12) return 0;
      const fill = CH_FILL[rider];
      const head = CH_HEAD[rider];
      if (fill === WINDOW) {
        const old = RING[rider * WINDOW + head];
        const ok = entryKindOf(old);
        const om = entryMagnitudeOf(old);
        const ow = entryWorth(ok, om);
        TOTAL[rider] = TOTAL[rider] - ow;
        if (ow > 0) CREDIT[rider] = CREDIT[rider] - ow;
        else if (ow < 0) DEBIT[rider] = DEBIT[rider] - ow;
        if (ok !== EN_RODE && ok !== EN_SWORN) TESTIMONY[rider] = TESTIMONY[rider] - 1;
        if (ok === EN_KEPT) KEPT_COUNT[rider] = KEPT_COUNT[rider] - 1;
        if (ok === EN_FAILED) FAILED_COUNT[rider] = FAILED_COUNT[rider] - 1;
      }
      const packed = packEntry(kind, magnitude, turn);
      RING[rider * WINDOW + head] = packed;
      CH_HEAD[rider] = (head + 1) % WINDOW;
      if (fill < WINDOW) CH_FILL[rider] = fill + 1;

      const w = entryWorth(kind, magnitude);
      TOTAL[rider] = TOTAL[rider] + w;

      const run = RUNNING[rider] + w;
      RUNNING[rider] = run;
      if (run > HIGH[rider]) HIGH[rider] = run;
      if (run < LOW[rider]) {
        LOW[rider] = run;
        SINCE_LOW[rider] = 0;
      } else {
        const climb = run - LOW[rider];
        if (climb > SINCE_LOW[rider]) SINCE_LOW[rider] = climb;
      }
      if (w > 0) CREDIT[rider] = CREDIT[rider] + w;
      else if (w < 0) DEBIT[rider] = DEBIT[rider] + w;
      if (kind !== EN_RODE && kind !== EN_SWORN) TESTIMONY[rider] = TESTIMONY[rider] + 1;
      if (kind === EN_KEPT) KEPT_COUNT[rider] = KEPT_COUNT[rider] + 1;
      if (kind === EN_FAILED) FAILED_COUNT[rider] = FAILED_COUNT[rider] + 1;
      return w;
    },
    entryCount(rider) {
      if (rider < 0 || rider >= ROSTER_CAP) return 0;
      return CH_FILL[rider];
    },
    entryAt(rider, n) {
      if (rider < 0 || rider >= ROSTER_CAP) return 0;
      const fill = CH_FILL[rider];
      if (n < 0 || n >= fill) return 0;
      const start = fill === WINDOW ? CH_HEAD[rider] : 0;
      return RING[rider * WINDOW + ((start + n) % WINDOW)];
    },
    entryKind: (p) => p & 0xF,
    entryMagnitude: (p) => {
      const zz = (p >> 4) & 0xFFF;
      return (zz >>> 1) ^ -(zz & 1);
    },
    entryTurn: (p) => (p >> 16) & 0xFFFF,
    total: (rider) => (rider >= 0 && rider < ROSTER_CAP ? TOTAL[rider] : 0),
    credits: (rider) => (rider >= 0 && rider < ROSTER_CAP ? CREDIT[rider] : 0),
    debits: (rider) => (rider >= 0 && rider < ROSTER_CAP ? DEBIT[rider] : 0),
    testimony: (rider) => (rider >= 0 && rider < ROSTER_CAP ? TESTIMONY[rider] : 0),
    witnessCredibility: (kind, arg) => testimonyCredibility(kind, arg),
    faith: (rider) => (rider >= 0 && rider < ROSTER_CAP
      ? KEPT_COUNT[rider] - FAILED_COUNT[rider] : 0),
    foldTotal(rider) {
      if (rider < 0 || rider >= ROSTER_CAP) return 0;
      const n = CH_FILL[rider];
      let sum = 0;
      for (let k = 0; k < n; k++) {
        const p = T.entryAt(rider, k);
        sum += entryWorth(T.entryKind(p), T.entryMagnitude(p));
      }
      return sum;
    },
    settleAll() {
      let moved = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        const t = TOTAL[i];
        if (t === 0) continue;
        T.adjustStanding(i, Math.trunc(t / 4));
        moved++;
      }
      return moved;
    },
    mostCreditable() {
      let best = -1, bestV = -0x7FFFFFFF;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (TOTAL[i] > bestV) { bestV = TOTAL[i]; best = i; }
      }
      return best;
    },
    mostNotorious() {
      let worst = -1, worstV = 0x7FFFFFFF;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (TOTAL[i] < worstV) { worstV = TOTAL[i]; worst = i; }
      }
      return worst;
    },
    faithlessCount() {
      let c = 0;
      for (let i = 0; i < count; i++) {
        if (!T.isAlive(i)) continue;
        if (T.faith(i) < 0) c++;
      }
      return c;
    },
  };

  function cheb(ax, ay, bx, by) {
    const dx = ax > bx ? ax - bx : bx - ax;
    const dy = ay > by ? ay - by : by - ay;
    return dx > dy ? dx : dy;
  }

  function bucketOf(x, y) {
    let bx = Math.floor(x / 8) % 16;
    let by = Math.floor(y / 8) % 16;
    if (bx < 0) bx += 16;
    if (by < 0) by += 16;
    return by * 16 + bx;
  }

  function legibility(i) {
    let leg = 4;
    if (T.hasFlag(i, RF_BOUND)) leg += 3;
    let g = riders[i].gear;
    g = g - ((g >> 1) & 0x5555);
    g = (g & 0x3333) + ((g >> 2) & 0x3333);
    g = (g + (g >> 4)) & 0x0F0F;
    const pieces = ((g * 0x0101) >> 8) & 0x1F;
    leg += pieces > 5 ? 5 : pieces;
    if (T.hasFlag(i, RF_AFOOT)) leg -= 2;
    return leg < 0 ? 0 : (leg > 12 ? 12 : leg);
  }

  function packEntry(kind, magnitude, turn) {
    const zz = (Math.imul(magnitude | 0, 2) ^ ((magnitude | 0) >> 31)) | 0;
    const m = zz > 4095 ? 4095 : zz;
    return ((kind & 0xF) | ((m & 0xFFF) << 4) | (((turn | 0) & 0xFFFF) << 16)) | 0;
  }
  function entryKindOf(p) { return p & 0xF; }
  function entryMagnitudeOf(p) {
    const zz = (p >> 4) & 0xFFF;
    return (zz >>> 1) ^ -(zz & 1);
  }

  function speedWithMomentum(loco, mom) {
    const base = T.speedOf(loco);
    const bonus = Math.floor((base * Math.floor((mom * FX_ONE) / 8)) / FX_ONE);
    return base + (bonus > (base >> 1) ? (base >> 1) : bonus);
  }

  function fxRound(v) {
    return v >= 0
      ? Math.floor((v + FX_HALF) / FX_ONE)
      : -Math.floor(((-v) + FX_HALF) / FX_ONE);
  }

  function seek(px, py, tx, ty, speed, idx) {
    const dx = tx - px, dy = ty - py;
    const d = fxDistApprox(dx, dy);
    if (d < (FX_ONE >> 6)) {
      VEL_X[idx] = 0;
      VEL_Y[idx] = 0;
      return;
    }
    VEL_X[idx] = fxMul(fxDiv(dx, d), speed);
    VEL_Y[idx] = fxMul(fxDiv(dy, d), speed);
  }

  function flee(px, py, tx, ty, speed, idx) {
    const dx = px - tx, dy = py - ty;
    const d = fxDistApprox(dx, dy);
    if (d < (FX_ONE >> 6)) return;
    VEL_X[idx] = fxMul(fxDiv(dx, d), speed);
    VEL_Y[idx] = fxMul(fxDiv(dy, d), speed);
  }

  function fxDistApprox(dx, dy) {
    const ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
    const hi = ax > ay ? ax : ay;
    const lo = ax > ay ? ay : ax;
    return hi + Math.floor((lo * 26214) / FX_ONE);
  }

  function fxMul(a, b) { return Math.floor((a * b) / FX_ONE); }
  function fxDiv(a, b) {
    if (b === 0) return 0;
    return Math.trunc((a * FX_ONE) / b);
  }

  function push(kind, rival, dist) {
    if (queueLen >= 64) return false;
    const d = dist < 0 ? 0 : (dist > 255 ? 255 : dist);
    QUEUE[queueLen] = ((kind & 0xFF) | ((d & 0xFF) << 8) | ((rival & 0xFFFF) << 16)) | 0;
    queueLen++;
    return true;
  }

  return T;
}

export const TWIN = makeTwin();

// ---------------------------------------------------------------------------
// 3. THE DRIVER — prefers the real wasm, falls back to the twin.
// ---------------------------------------------------------------------------

let forced = null;

/** For the parity harness: point the driver at a specific wasm instance. */
export function setModule(mod) { forced = mod; }

function pickModule() {
  if (forced) return forced;
  if (typeof window !== 'undefined' && window.polyitch && window.polyitch.modules
      && window.polyitch.modules.as_module) {
    return window.polyitch.modules.as_module;
  }
  return TWIN;
}

// The driver's own March state: which riders exist here, who they are, and
// what the player knows of them. The roster itself lives in the backing.
const STATE = {
  count: 0,
  w: 0, h: 0,
  depth: 0,
  houses: [],      // { id, name, arms } — bound houses in this region
  meta: [],        // per rival index: { name, house, arms, seen, prevX, prevY, certain }
  free: null,      // (x, y) => walkable — kept for stepping aside
};

function meta(i) {
  if (!STATE.meta[i]) STATE.meta[i] = { name: '', house: -1, arms: null, seen: false, prevX: 0, prevY: 0, certain: false };
  return STATE.meta[i];
}

/** True whenever the March should carry riders (twin always answers). */
export function rivalsAvailable() { return true; }

/** The backing the driver is currently using — 'wasm' or 'twin'. */
export function rivalsBackingName() {
  const m = pickModule();
  return m === TWIN ? 'twin' : 'wasm';
}

/** How many riders are on the roster right now. */
export function rivalsCount() { return STATE.count; }

/** How many the player can currently read. */
export function rivalsSeen() {
  const eng = pickModule();
  let n = 0;
  for (let i = 0; i < STATE.count; i++) {
    if (eng.hasFlag(i, RF_SEEN)) n++;
  }
  return n;
}

/**
 * BEGIN A MARCH. Clears the roster, spawns a band for each bound house that
 * rides this country (plus unbound wanderers), reseats the steering state,
 * and records who they are. Called from spawnMarchFolk.
 *
 * @param {number} seed      deterministic from the run and the depth
 * @param {Array}  houses    lords whose ground this is: { id, name, arms }
 * @param {Array}  open      walkable, unoccupied tiles away from the rider
 * @param {number} depth     the plane beneath this March
 * @param {Function} free    (x, y) => true when a rider may stand there
 */
export function rivalsBegin(seed, houses, open, depth, free) {
  const eng = pickModule();
  eng.clear();
  eng.chronicleReset();
  eng.resetCooldowns();
  eng.resetTallies();
  eng.resetCounters();
  STATE.houses = houses || [];
  STATE.depth = depth | 0;
  STATE.meta = [];
  // v6.64 — kept for `rivalsStepAside`: an indifferent rider needs to know
  // which tiles are actually ground before being nudged off the player's.
  STATE.free = (typeof free === 'function') ? free : () => true;

  if (!open || !open.length) { STATE.count = 0; return 0; }
  const spots = open.slice();
  const claim = (i) => spots.splice(i, 1)[0];
  const near = (s) => s && Math.abs(s[0]) + Math.abs(s[1]) > 4;

  const free_ = STATE.free;
  const seat = (i, x, y) => {
    eng.setX(i, x); eng.setY(i, y);
    eng.setDestX(i, x); eng.setDestY(i, y);
  };

  let made = 0;
  // One bound rider per house that rides this ground, with a small escort.
  for (let h = 0; h < STATE.houses.length && spots.length; h++) {
    const pick = Math.floor(mix(seed, h, 7) % spots.length);
    const spot = claim(pick);
    const n = 1 + (mix(seed, h, 11) % 3);        // rider + 0..2 escort
    const got = eng.spawnBand((seed + h * 1013) >>> 0, h, spot[0], spot[1], n);
    for (let k = 0; k < got; k++) {
      const i = eng.rosterCount() - got + k;
      // A scatter that lands in a wall or on a person is pulled to the spot.
      if (!free_(eng.getX(i), eng.getY(i))) seat(i, spot[0], spot[1]);
      const m = meta(i);
      m.house = h;
      m.name = (k === 0
        ? `${folkName(mix(seed, h, 13), k)} of ${STATE.houses[h].name}`
        : `a rider of ${STATE.houses[h].name}`);
      m.arms = STATE.houses[h].arms || null;
      m.seen = false;
    }
    made += got;
  }
  // A couple of unbound wanderers — riders of no house, harder to read.
  const wanderers = 1 + (mix(seed, 99, 3) % 2);
  for (let k = 0; k < wanderers && spots.length; k++) {
    const pick = Math.floor(mix(seed, 50 + k, 5) % spots.length);
    const spot = claim(pick);
    if (eng.spawn((seed + 777 + k) >>> 0, -1, spot[0], spot[1]) >= 0) {
      const i = eng.rosterCount() - 1;
      if (!free_(eng.getX(i), eng.getY(i))) seat(i, spot[0], spot[1]);
      const m = meta(i);
      m.house = -1;
      m.name = folkName(mix(seed, 60 + k, 9), k + 1);
      m.arms = null;
      m.seen = false;
      made++;
    }
  }

  // Take stock of the tiles we actually landed on.
  STATE.count = eng.rosterCount();
  for (let i = 0; i < STATE.count; i++) {
    const m = meta(i);
    m.prevX = eng.getX(i);
    m.prevY = eng.getY(i);
  }
  eng.reseat();
  return made;
}

/**
 * ONE MARCH MOVE. Steps every rival, replans destinations, ticks cooldowns,
 * runs the recognition sweep, and records arrivals in the chronicles.
 * Returns the lines the game should log: newly-read arms, and the rare
 * arrival of a house's rider at a town.
 */
export function rivalsStep(g) {
  const eng = pickModule();
  const out = { fresh: [], arrived: [] };
  const m = g && g.march;
  if (!m || STATE.count === 0) return out;

  eng.rehash();
  eng.separate(1);
  eng.stepAll(1, 1);
  eng.tickReplans(m.w, m.h);
  eng.tickCooldowns();

  const lookBonus = 0;
  const fresh = eng.sweepRecognition(m.x | 0, m.y | 0, lookBonus);
  const depth = STATE.depth;

  for (let i = 0; i < STATE.count; i++) {
    const mm = meta(i);
    const seenNow = eng.hasFlag(i, RF_SEEN);
    const x = eng.getX(i), y = eng.getY(i);
    const arrived = (x === eng.getDestX(i) && y === eng.getDestY(i)
      && !(mm.prevX === eng.getDestX(i) && mm.prevY === eng.getDestY(i)));
    mm.prevX = x; mm.prevY = y;

    if (seenNow && !mm.seen) {
      mm.seen = true;
      mm.certain = eng.recognise(i, chebDist(x, y, m.x | 0, m.y | 0), lookBonus) >= 2;
      const d = chebDist(x, y, m.x | 0, m.y | 0);
      const houseName = mm.house >= 0 && STATE.houses[mm.house]
        ? STATE.houses[mm.house].name : 'no house';
      const how = mm.certain ? 'You know the arms' : 'You read the arms';
      const loco = LOCOMOTION[(eng.getLoco(i) | 0) % LOCOMOTION.length];
      out.fresh.push({
        i,
        line: `${how} of ${mm.name}${mm.house >= 0 ? ` — ${houseName}` : ''}, `
          + `${loco.name}, ${d} tile${d === 1 ? '' : 's'} off.`,
        certain: mm.certain,
      });
    } else if (!seenNow) {
      mm.seen = false;
      mm.certain = false;
    }

    if (arrived) {
      eng.record(i, EN_RODE, depth, (g.turns | 0));
      if ((eng.entryCount(i) % 5) === 0) eng.settleAll();
      // Only worth saying when it happens near the player — a rider arriving
      // twenty tiles away is a fact, not a sight.
      const near = chebDist(x, y, m.x | 0, m.y | 0) <= 10;
      if (near && mm.house >= 0 && STATE.houses[mm.house]
          && mix(seedOf(g), i, depth) % 7 === 0) {
        out.arrived.push({
          i,
          line: `A rider of ${STATE.houses[mm.house].name} has come to the `
            + `${terrainWord(m, x, y)}.`,
        });
      }
    }
  }

  if (fresh > 0) {
    // Something newly seen may also have been freshly forgotten (moved past
    // recognition range); the meta sweep above already handles both.
  }
  return out;
}

function chebDist(ax, ay, bx, by) {
  const dx = ax > bx ? ax - bx : bx - ax;
  const dy = ay > by ? ay - by : by - ay;
  return dx > dy ? dx : dy;
}

function seedOf(g) {
  return (g && g.runSeed) || 1;
}

function terrainWord(m, x, y) {
  try {
    if (m && m.tiles && m.tiles[y] && typeof m.tiles[y][x] === 'string') {
      const t = m.tiles[y][x];
      if (t === 'road') return 'road';
      if (t === 'water') return 'water-meet';
      if (t === 'ford') return 'ford';
    }
  } catch (_) { /* ignore */ }
  return 'march';
}

/** Every rider on the roster, for the harness and the debug pane. */
export function rivalsAll() {
  const eng = pickModule();
  const out = [];
  for (let i = 0; i < STATE.count; i++) {
    out.push({
      i,
      x: eng.getX(i), y: eng.getY(i),
      name: rivalsName(i),
      house: rivalsHouseName(i),
      seen: eng.hasFlag(i, RF_SEEN),
    });
  }
  return out;
}

/** The rival on this tile, or -1. */
export function rivalsAt(x, y) {
  const eng = pickModule();
  for (let i = 0; i < STATE.count; i++) {
    if (meta(i).retired) continue;
    if (eng.getX(i) === x && eng.getY(i) === y) return i;
  }
  return -1;
}

/** A rival's public reading for the Look command — fog-honest. */
export function rivalsRead(i, g) {
  const eng = pickModule();
  if (i < 0 || i >= STATE.count) return null;
  const mm = meta(i);
  const r = {
    name: mm.name,
    house: mm.house >= 0 && STATE.houses[mm.house] ? STATE.houses[mm.house].name : null,
    arms: mm.arms,
    seen: eng.hasFlag(i, RF_SEEN),
    certain: mm.certain,
    standing: eng.getStanding(i),
    hp: eng.getHp(i),
    loco: LOCOMOTION[(eng.getLoco(i) | 0) % LOCOMOTION.length],
    gearBits: popcount(eng.getGear(i)),
    chronicle: eng.total(i),
    faith: eng.faith(i),
    arcana: eng.getArcana(i),
    dist: chebDist(eng.getX(i), eng.getY(i), g.march.x | 0, g.march.y | 0),
  };
  return r;
}

export function rivalsStanding(i) { return pickModule().getStanding(i); }
export function rivalsIsSeen(i) { return pickModule().hasFlag(i, RF_SEEN); }
export function rivalsName(i) { const mm = meta(i); return mm ? mm.name : ''; }
export function rivalsHouseName(i) {
  const mm = meta(i);
  return mm && mm.house >= 0 && STATE.houses[mm.house] ? STATE.houses[mm.house].name : null;
}

/**
 * v9.94 — RELIC RACES. The nearest living rider on the road, house rider or
 * wanderer, by the roster's own Chebyshev measure, skipping any in `busy`
 * (a Set of roster indices). Ties go to the lower index. Returns
 * { i, d }, or null when nobody is free.
 */
export function rivalsNearest(x, y, busy) {
  const eng = pickModule();
  let best = -1, bestD = 1 << 30;
  for (let i = 0; i < STATE.count; i++) {
    if (busy && busy.has(i)) continue;
    if (typeof eng.isAlive === 'function' && !eng.isAlive(i)) continue;
    const d = chebDist(eng.getX(i), eng.getY(i), x | 0, y | 0);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best < 0 ? null : { i: best, d: bestD };
}

/** v9.94 — send rider i for (x, y): the roster's own setDestination. */
export function rivalsSendFor(i, x, y) {
  if (i < 0 || i >= STATE.count) return false;
  pickModule().setDestination(i, x | 0, y | 0);
  return true;
}

/** v9.94 — where rider i stands, or null. */
export function rivalsTileOf(i) {
  if (i < 0 || i >= STATE.count) return null;
  const eng = pickModule();
  return { x: eng.getX(i), y: eng.getY(i) };
}

/** The Great Game lord id a bound rider rides for, or null. */
export function rivalsHouseId(i) {
  const mm = meta(i);
  return mm && mm.house >= 0 && STATE.houses[mm.house] ? STATE.houses[mm.house].id : null;
}
export function rivalsArms(i) { const mm = meta(i); return mm ? mm.arms : null; }

// ---------------------------------------------------------------------------
// 5. MEETING THEM — v6.64. The encounter queue was built, compiled, shipped
// and never raised. Riding into a rider (or having one ride into you) now
// runs the real sweep, reads the entry for that exact rival, and returns the
// encounter the game can put on a pane. Everything below is the same wasm /
// twin surface `rivalsStep` uses, so the parity harness covers it too.
// ---------------------------------------------------------------------------

const ARCANA_NAMES = ['aether', 'ember', 'verdure', 'rime', 'umbra'];

/**
 * The encounter a rival on the player's tile is offering.
 *
 * Runs the encounter sweep at the player's position — which is the real
 * `sweep()`, with all its flags, pursuits and cooldowns — and returns the
 * entry that names THIS rival. `{ kind: ENC_NONE }` means the queue had no
 * entry for them: they are indifferent (or already yielded), and the road
 * may simply pass.
 */
export function rivalsMeeting(i, px, py, standing, gear) {
  const eng = pickModule();
  if (i < 0 || i >= STATE.count) return { kind: ENC_NONE, disposition: DISP_INDIFFERENT };
  const disp = eng.disposition(i, standing | 0, gear | 0);
  const n = eng.sweep(px | 0, py | 0, standing | 0, gear | 0, 0);
  for (let q = 0; q < n; q++) {
    const p = eng.queueAt(q);
    if (eng.encRival(p) === i) {
      return { kind: eng.encKind(p), dist: eng.encDist(p), disposition: disp };
    }
  }
  return { kind: ENC_NONE, disposition: disp };
}

/** Answer an encounter the way the roster decides it is answered. */
export function rivalsAnswer(i, kind, ans) {
  return pickModule().answer(i, kind, ans) | 0;
}

export function rivalsDisposition(i, standing, gear) {
  return pickModule().disposition(i, standing | 0, gear | 0);
}

/** Bind a rival into the Lists. Returns the rival index, or a negative. */
export function rivalsEnterLists(i) { return pickModule().enterLists(i); }

/** One course resolved: outcome > 0 is a win for the player. */
export function rivalsRecordPass(outcome) { return pickModule().recordPass(outcome | 0); }

/** Release the Lists rival back to the road. */
export function rivalsLeaveLists() { pickModule().leaveLists(); }

/**
 * Nudge an indifferent rider off the player's tile so the road is not a wall.
 * Returns true when they moved. `w`/`h` are the March's bounds.
 */
export function rivalsStepAside(i, w, h) {
  const eng = pickModule();
  if (i < 0 || i >= STATE.count) return false;
  const x = eng.getX(i), y = eng.getY(i);
  const tries = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  for (const [dx, dy] of tries) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= (w | 0) || ny >= (h | 0)) continue;
    if (STATE.free && !STATE.free(nx, ny)) continue;
    let taken = false;
    for (let j = 0; j < STATE.count; j++) {
      if (j !== i && eng.getX(j) === nx && eng.getY(j) === ny) { taken = true; break; }
    }
    if (taken) continue;
    eng.setDestX(i, nx); eng.setDestY(i, ny);
    eng.setX(i, nx); eng.setY(i, ny);
    return true;
  }
  return false;
}

/** The name a player can put to an encounter — fog-honest. */
export function rivalMeetName(read) {
  if (!read) return 'a rider of the road';
  return read.seen ? read.name : 'a rider of the road';
}

/** The arcana word for a reading, for the Lists pane. */
export function rivalArcanaWord(i) {
  return ARCANA_NAMES[Math.abs(pickModule().getArcana(i) | 0) % ARCANA_NAMES.length];
}

function popcount(v) {
  let g = (v | 0) & 0xFFFF;
  g = g - ((g >> 1) & 0x5555);
  g = (g & 0x3333) + ((g >> 2) & 0x3333);
  g = (g + (g >> 4)) & 0x0F0F;
  return ((g * 0x0101) >> 8) & 0x1F;
}

/** Tear down the March's riders (leaving a March, or a fresh March). */
export function rivalsClear() {
  const eng = pickModule();
  eng.clear();
  STATE.count = 0;
  STATE.meta = [];
  STATE.houses = [];
  STATE.free = null;
}

// ---------------------------------------------------------------------------
// 4. DRAWING — under the folk, under the rider.
//
// A rival you have READ wears its house colour and a small banner; one you
// have only seen is a dim rider-glyph; one beyond sight is not drawn at all —
// the same fog the rest of the March keeps.
// ---------------------------------------------------------------------------

/** v10.99 — a horse-rider who would take service. The mark is not a roster flag. */
export function rivalsEach(fn) {
  const eng = pickModule();
  for (let i = 0; i < STATE.count; i++) {
    if (meta(i).retired) continue;
    fn(i, eng.getX(i), eng.getY(i), meta(i));
  }
}
export function rivalsHireMarked(i) { return !!(i >= 0 && meta(i).hireMark && !meta(i).retired); }
export function rivalsMarkHire(i) { if (i >= 0) meta(i).hireMark = true; }
export function rivalsRedDays(i) { return i >= 0 ? (meta(i).redDays | 0) : 0; }
export function rivalsSetRedDays(i, n) { if (i >= 0) meta(i).redDays = n | 0; }
export function rivalsRetire(i) {
  if (i < 0 || i >= STATE.count) return;
  const eng = pickModule();
  const mm = meta(i);
  mm.retired = true;
  mm.hireMark = false;
  if (typeof eng.clearFlag === 'function') eng.clearFlag(i, RF_ALIVE);
  if (typeof eng.setX === 'function') eng.setX(i, -99);
  if (typeof eng.setY === 'function') eng.setY(i, -99);
}

export function rivalsDraw(ctx, g, toPx, cell) {
  const eng = pickModule();
  const m = g.march;
  if (!m || STATE.count === 0) return;
  const px = m.x | 0, py = m.y | 0;

  for (let i = 0; i < STATE.count; i++) {
    const mm = meta(i);
    if (mm.retired) continue;
    const x = eng.getX(i), y = eng.getY(i);
    if (m.seen && m.seen[y] && !m.seen[y][x]) continue;
    const d = chebDist(x, y, px, py);
    if (d > 12 && !eng.hasFlag(i, RF_SEEN)) continue;

    const [sx, sy] = toPx(x, y);
    const seen = eng.hasFlag(i, RF_SEEN);
    const bust = Math.max(10, Math.floor(cell * 0.8));

    if (seen) {
      const tint = mm.arms ? tintOf(mm.arms) : '#c9a86a';
      // A small pennon in the house colour, then the rider glyph over it.
      // V1192 — the generated pennon of his arcana when the picture is ready.
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = tint;
      ctx.globalAlpha = 0.9;
      const _pen = eng && eng.getImg ? eng.getImg(`assets/gen/pennon-${ARCANA_NAMES[Math.abs(mm.arcana | 0) % ARCANA_NAMES.length]}.png`) : null;
      if (_pen && _pen.complete && _pen.naturalWidth) ctx.drawImage(_pen, -bust / 2, -bust / 2, bust * 0.62, bust);
      else ctx.fillRect(-bust / 2, -bust / 2, bust * 0.32, bust);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0c0a09';
      ctx.font = `bold ${Math.max(10, cell - 1)}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('\u265e', 0, cell * 0.26);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#8a93a0';
      ctx.font = `${Math.max(9, cell - 2)}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('\u265e', sx, sy + cell * 0.3);
      ctx.restore();
    }
    if (mm.hireMark) {
      const hx = sx, hy = sy - cell * 0.62;
      const s = Math.max(7, cell * 0.38);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hx, hy - s);
      ctx.lineTo(hx - s, hy + s * 0.72);
      ctx.lineTo(hx + s, hy + s * 0.72);
      ctx.closePath();
      ctx.fillStyle = 'rgba(20, 14, 4, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#e8c268';
      ctx.lineWidth = Math.max(1.4, cell * 0.06);
      ctx.stroke();
      const arm = s * 0.34;
      ctx.beginPath();
      ctx.moveTo(hx - arm, hy + s * 0.12); ctx.lineTo(hx + arm, hy + s * 0.12);
      ctx.moveTo(hx, hy - s * 0.22); ctx.lineTo(hx, hy + s * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// A self-check so a bare import proves the twin agrees with itself.

// ---------------------------------------------------------------------------
// 5. THE SAVE — WP4: the roster in the save, through the C codec's format.
//
// v9.94. `c/codec.c` has carried the column codec (co_*) for exactly this
// since it was written: a 12-byte header ("R9NP", version, count, FNV-1a
// over the payload), then eight columns of delta + zigzag + varint. This
// is its JS twin, byte-for-byte, so a save round-trips without wasm (JS is
// the authority; the C is the format's other reader). The eight columns
// are the roster's MUTABLE state — tile, destination, hp, momentum,
// standing, flags. Mount, locomotion, arcana, nerve and gear re-derive
// from the spawn seed in rivalsBegin, so they are never stored: the save
// carries what play changed, and decode is applied over a fresh begin.
// A corrupt blob decodes to null and changes nothing (fail closed).
// ---------------------------------------------------------------------------

const CO_MAGIC = 0x52394E50;   // "R9NP", as c/codec.c
const CO_VERSION = 1;
const CO_COLUMNS = 8;

function coZigzag(v) { return ((((v | 0) << 1) ^ ((v | 0) >> 31)) >>> 0); }
function coUnzigzag(v) { v >>>= 0; return (((v >>> 1) ^ (-(v & 1))) | 0); }
function coFnv1a(bytes, from, to) {
  let h = 2166136261 >>> 0;
  for (let i = from; i < to; i++) { h ^= bytes[i]; h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function coPutVarint(out, v) {
  v >>>= 0;
  do { let b = v & 0x7F; v >>>= 7; if (v) b |= 0x80; out.push(b); } while (v);
}
function coGetVarint(bytes, at) {
  let v = 0, shift = 0, n = 0;
  for (;;) {
    if (at + n >= bytes.length) return null;
    const byte = bytes[at + n]; n++;
    if (shift > 28) return null;   // a sixth byte is a hostile blob (codec.c)
    v = (v | ((byte & 0x7F) << shift)) >>> 0;
    if (!(byte & 0x80)) break;
    shift += 7;
  }
  return { v: v >>> 0, n };
}
function coB64Encode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return globalThis.btoa(s);
}
function coB64Decode(b64) {
  try {
    const s = globalThis.atob(String(b64));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xFF;
    return out;
  } catch (_) { return null; }
}

/** Eight equal columns -> the codec blob as base64, or null. */
export function rivalsEncodeCo(cols) {
  if (!Array.isArray(cols) || cols.length !== CO_COLUMNS) return null;
  const n = (cols[0] || []).length;
  if (n > ROSTER_CAP || cols.some((c) => !c || c.length !== n)) return null;
  const payload = [];
  for (let c = 0; c < CO_COLUMNS; c++) {
    let prev = 0;
    for (let r = 0; r < n; r++) {
      const v = cols[c][r] | 0;
      coPutVarint(payload, coZigzag((v - prev) | 0));
      prev = v;
    }
  }
  const bytes = new Uint8Array(12 + payload.length);
  const dv = new DataView(bytes.buffer);
  dv.setUint32(0, CO_MAGIC, true);
  dv.setUint16(4, CO_VERSION, true);
  dv.setUint16(6, n, true);
  bytes.set(payload, 12);
  dv.setUint32(8, coFnv1a(bytes, 12, bytes.length), true);
  return coB64Encode(bytes);
}

/** The codec blob -> eight columns, or null. Validates before reading. */
export function rivalsDecodeCo(b64) {
  const bytes = b64 ? coB64Decode(b64) : null;
  if (!bytes || bytes.length < 12) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== CO_MAGIC) return null;
  if (dv.getUint16(4, true) !== CO_VERSION) return null;
  const rows = dv.getUint16(6, true);
  if (rows > ROSTER_CAP) return null;
  if (dv.getUint32(8, true) !== coFnv1a(bytes, 12, bytes.length)) return null;
  const cols = [];
  let p = 12;
  for (let c = 0; c < CO_COLUMNS; c++) {
    const col = new Array(rows);
    let prev = 0;
    for (let r = 0; r < rows; r++) {
      const got = coGetVarint(bytes, p);
      if (!got) return null;
      p += got.n;
      prev = (prev + coUnzigzag(got.v)) | 0;
      col[r] = prev;
    }
    cols.push(col);
  }
  if (p !== bytes.length) return null;   // trailing bytes: not what it claimed
  return cols;
}

/** The roster as it stands, for the save. Null when nobody rides. */
export function rivalsSerializeCo() {
  const eng = pickModule();
  const n = STATE.count | 0;
  if (!n) return null;
  const cols = [[], [], [], [], [], [], [], []];
  for (let i = 0; i < n; i++) {
    cols[0].push(eng.getX(i)); cols[1].push(eng.getY(i));
    cols[2].push(eng.getDestX(i)); cols[3].push(eng.getDestY(i));
    cols[4].push(eng.getHp(i)); cols[5].push(eng.getMomentum(i));
    cols[6].push(eng.getStanding(i)); cols[7].push(eng.getFlags(i));
  }
  return rivalsEncodeCo(cols);
}

/**
 * Lay a saved roster over a fresh rivalsBegin (same March, same seed: the
 * derived fields already agree). Returns riders laid down, or -1 when the
 * blob is refused — in which case nothing was touched.
 */
export function rivalsRestoreCo(b64) {
  const cols = rivalsDecodeCo(b64);
  if (!cols || !STATE.count) return -1;
  const eng = pickModule();
  const n = Math.min(cols[0].length, STATE.count);
  for (let i = 0; i < n; i++) {
    eng.setX(i, cols[0][i]); eng.setY(i, cols[1][i]);
    eng.setDestX(i, cols[2][i]); eng.setDestY(i, cols[3][i]);
    eng.setHp(i, cols[4][i]); eng.setMomentum(i, cols[5][i]);
    eng.setStanding(i, cols[6][i]);
    if (typeof eng.setFlags === 'function') eng.setFlags(i, cols[7][i]);
    const mm = meta(i);
    mm.seen = !!(cols[7][i] & RF_SEEN);
    mm.prevX = cols[0][i]; mm.prevY = cols[1][i];
  }
  return n;
}

export function rivalsSelfCheck() {
  const t = TWIN;
  if (t.mixerAgrees() !== 1) return 'mixer disagrees';
  t.clear();
  const n = t.spawnBand(4242, 1, 20, 20, 12);
  if (n !== 12) return `spawnBand made ${n}`;
  t.reseat();
  t.setDestination(0, 60, 60);
  for (let f = 0; f < 50; f++) { t.rehash(); t.separate(1); t.stepAll(1, 2); }
  const ax = t.getX(0), ay = t.getY(0);
  t.clear();
  t.spawnBand(4242, 1, 20, 20, 12);
  t.reseat();
  t.setDestination(0, 60, 60);
  for (let f = 0; f < 50; f++) { t.rehash(); t.separate(1); t.stepAll(1, 2); }
  if (t.getX(0) !== ax || t.getY(0) !== ay) return 'twin not deterministic';
  // v9.94 — WP4: the codec twin round-trips and refuses corruption
  const cols = [[3, 4, 900], [10, 9, -2], [3, 5, 6], [10, 11, 11], [40, 38, 1], [0, 2, 0], [-300, 0, 32767], [67, 67, 3]];
  const b64 = rivalsEncodeCo(cols);
  const back = b64 && rivalsDecodeCo(b64);
  if (!back) return 'codec twin did not round-trip';
  for (let c = 0; c < 8; c++) for (let r = 0; r < 3; r++) if (back[c][r] !== cols[c][r]) return 'codec twin mangled a cell';
  const flipped = b64.slice(0, 8) + (b64[8] === 'A' ? 'B' : 'A') + b64.slice(9);
  if (rivalsDecodeCo(flipped) !== null) return 'codec twin decoded a corrupt blob';
  if (testimonyCredibility(0, 0) !== 10 || testimonyCredibility(4, 0) !== 2) {
    return 'testimony credibility ladder drifted';
  }
  t.clear();
  return null;
}
