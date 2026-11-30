// ============================================================================
// THE ROSTER — the rival riders, in the layout C declared.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v2.19. The roadmapped NPC arc (§A WORLD WITH OTHER PEOPLE IN IT) needs many
// agents stepped every frame: rivals with mounts, gear, destinations and
// Chronicles, doing exactly what the player does. That is a tight loop over a
// few hundred records, and it has to agree with JS to the integer.
//
// AssemblyScript is the right language for it for one reason above all others:
// it is the closest thing here to the JS twin, so agreement is cheapest to
// verify — and it still gives explicit integer widths and raw memory access,
// which JS does not.
//
//   `staticarray`  — `StaticArray<T>` is fixed, header-less and never grows.
//                    An ordinary Array carries a length and a backing pointer
//                    and may reallocate; a StaticArray is the storage and
//                    nothing else.
//   `linearmemory` — `load<T>(ptr)` / `store<T>(ptr, v)` address the wasm heap
//                    directly. This is how the roster occupies the SAME BYTES
//                    that `c/wire.c` declared and that JS reads.
//   `soa`          — struct-of-arrays addressed by hand, because a sweep that
//                    touches one field should not drag the other fifteen
//                    through cache.
//   `unchecked`    — bounds checks removed from hot loops where the bound was
//                    already proven by the loop itself.
//   `inline`       — `@inline` on the address arithmetic, so a field access
//                    costs a shift and an add rather than a call.
//   `widths`       — i16/u8/u32 declared, not inferred. AssemblyScript has no
//                    number tower: an i16 is an i16, which is the entire
//                    reason this can share a buffer with C.
//
// THE JOINT BRAG: C declares the layout, AssemblyScript writes into it, JS
// reads it, and all three are checked against each other. The digest below is
// computed the same way `wire_digest()` computes it in C — if the two ever
// disagree, the two modules were compiled against different formats and one of
// them is writing into the wrong bytes.
//
// THE HOST MUST SUPPLY `env.abort`. Even with `--runtime stub`, every
// AssemblyScript module imports it; instantiating with an empty import object
// fails at load. See §POISED TO GO in the roadmap.
// ============================================================================

// ---------------------------------------------------------------------------
// 0. THE LAYOUT, MIRRORED FROM c/wire.c
//
// These offsets are not chosen here — they are C's, read off the X-macro's
// generated table. `digest()` below proves the two agree.
// ---------------------------------------------------------------------------

export const RIDER_BYTES: i32 = 28;

// Field offsets, in the order c/wire.c's RIDER_FIELDS declares them.
const OFF_ID: i32 = 0;          // u16
const OFF_HOUSE: i32 = 2;       // u8
const OFF_MOUNT: i32 = 3;       // u8
const OFF_LOCO: i32 = 4;        // u8
const OFF_ARCANA: i32 = 5;      // u8
const OFF_X: i32 = 6;           // i16
const OFF_Y: i32 = 8;           // i16
const OFF_DESTX: i32 = 10;      // i16
const OFF_DESTY: i32 = 12;      // i16
const OFF_HP: i32 = 14;         // i16
const OFF_MOMENTUM: i32 = 16;   // u8
const OFF_NERVE: i32 = 17;      // u8
const OFF_STANDING: i32 = 18;   // i16
const OFF_GEAR: i32 = 20;       // u16
const OFF_FLAGS: i32 = 22;      // u16
const OFF_SEED: i32 = 24;       // u32

export const ROSTER_CAP: i32 = 256;

// The wire type codes, matching c/wire.c's enum.
const WT_U8: i32 = 1;
const WT_I8: i32 = 2;
const WT_U16: i32 = 3;
const WT_I16: i32 = 4;
const WT_U32: i32 = 5;
const WT_I32: i32 = 6;

// The field table, mirrored so the digest can be computed identically.
// StaticArray because it is fixed and never grows — the storage and nothing
// else.
const OFFSETS: StaticArray<i32> = [
  OFF_ID, OFF_HOUSE, OFF_MOUNT, OFF_LOCO, OFF_ARCANA,
  OFF_X, OFF_Y, OFF_DESTX, OFF_DESTY, OFF_HP,
  OFF_MOMENTUM, OFF_NERVE, OFF_STANDING, OFF_GEAR, OFF_FLAGS, OFF_SEED
];

const WIDTHS: StaticArray<i32> = [
  2, 1, 1, 1, 1,
  2, 2, 2, 2, 2,
  1, 1, 2, 2, 2, 4
];

const TYPES: StaticArray<i32> = [
  WT_U16, WT_U8, WT_U8, WT_U8, WT_U8,
  WT_I16, WT_I16, WT_I16, WT_I16, WT_I16,
  WT_U8, WT_U8, WT_I16, WT_U16, WT_U16, WT_U32
];

export const FIELD_COUNT: i32 = 16;

// ---------------------------------------------------------------------------
// 1. THE BUFFER
//
// A StaticArray<u8> is the storage. Its data pointer is handed to JS, which
// views the same bytes — no copy, no serialisation, no marshalling layer.
// ---------------------------------------------------------------------------

const BUFFER: StaticArray<u8> = new StaticArray<u8>(ROSTER_CAP * RIDER_BYTES);

let count: i32 = 0;

/// The base address of the roster in linear memory.
@inline function base(): usize {
  return changetype<usize>(BUFFER);
}

/// The address of one rider's record.
@inline function rec(i: i32): usize {
  return base() + <usize>(i * RIDER_BYTES);
}

export function rosterPtr(): i32 { return <i32>base(); }
export function rosterBytes(): i32 { return ROSTER_CAP * RIDER_BYTES; }
export function riderBytes(): i32 { return RIDER_BYTES; }
export function rosterCap(): i32 { return ROSTER_CAP; }
export function rosterCount(): i32 { return count; }
export function fieldCount(): i32 { return FIELD_COUNT; }

export function fieldOffset(i: i32): i32 {
  if (i < 0 || i >= FIELD_COUNT) return -1;
  return unchecked(OFFSETS[i]);
}

export function fieldWidth(i: i32): i32 {
  if (i < 0 || i >= FIELD_COUNT) return -1;
  return unchecked(WIDTHS[i]);
}

export function fieldType(i: i32): i32 {
  if (i < 0 || i >= FIELD_COUNT) return -1;
  return unchecked(TYPES[i]);
}

// ---------------------------------------------------------------------------
// 2. THE DIGEST
//
// Computed exactly as `wire_digest()` does in C: FNV-1a over the field count,
// the record size, and every offset, width and type in order.
//
// This is the check that makes a shared buffer safe. If C and AssemblyScript
// were compiled against different layouts, one of them is writing into the
// wrong bytes and NOTHING ELSE WOULD NOTICE — the values would simply be
// wrong, plausibly, forever.
// ---------------------------------------------------------------------------

export function digest(): u32 {
  let h: u32 = 2166136261;
  h ^= <u32>FIELD_COUNT; h *= 16777619;
  h ^= <u32>RIDER_BYTES; h *= 16777619;
  for (let i = 0; i < FIELD_COUNT; i++) {
    h ^= <u32>unchecked(OFFSETS[i]); h *= 16777619;
    h ^= <u32>unchecked(WIDTHS[i]);  h *= 16777619;
    h ^= <u32>unchecked(TYPES[i]);   h *= 16777619;
  }
  return h;
}

// ---------------------------------------------------------------------------
// 3. FIELD ACCESS
//
// TECHNIQUE: linearmemory + inline. Each accessor is one address computation
// and one typed load. `@inline` means the call disappears; the width in the
// load is what makes this compatible with C's struct.
// ---------------------------------------------------------------------------

@inline export function getId(i: i32): i32 { return <i32>load<u16>(rec(i) + OFF_ID); }
@inline export function getHouse(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_HOUSE); }
@inline export function getMount(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_MOUNT); }
@inline export function getLoco(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_LOCO); }
@inline export function getArcana(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_ARCANA); }
@inline export function getX(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_X); }
@inline export function getY(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_Y); }
@inline export function getDestX(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_DESTX); }
@inline export function getDestY(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_DESTY); }
@inline export function getHp(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_HP); }
@inline export function getMomentum(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_MOMENTUM); }
@inline export function getNerve(i: i32): i32 { return <i32>load<u8>(rec(i) + OFF_NERVE); }
@inline export function getStanding(i: i32): i32 { return <i32>load<i16>(rec(i) + OFF_STANDING); }
@inline export function getGear(i: i32): i32 { return <i32>load<u16>(rec(i) + OFF_GEAR); }
@inline export function getFlags(i: i32): i32 { return <i32>load<u16>(rec(i) + OFF_FLAGS); }
@inline export function getSeed(i: i32): u32 { return load<u32>(rec(i) + OFF_SEED); }

@inline export function setX(i: i32, v: i32): void { store<i16>(rec(i) + OFF_X, <i16>v); }
@inline export function setY(i: i32, v: i32): void { store<i16>(rec(i) + OFF_Y, <i16>v); }
@inline export function setDestX(i: i32, v: i32): void { store<i16>(rec(i) + OFF_DESTX, <i16>v); }
@inline export function setDestY(i: i32, v: i32): void { store<i16>(rec(i) + OFF_DESTY, <i16>v); }
@inline export function setHp(i: i32, v: i32): void { store<i16>(rec(i) + OFF_HP, <i16>v); }
@inline export function setMomentum(i: i32, v: i32): void { store<u8>(rec(i) + OFF_MOMENTUM, <u8>v); }
@inline export function setStanding(i: i32, v: i32): void { store<i16>(rec(i) + OFF_STANDING, <i16>v); }
@inline export function setFlags(i: i32, v: i32): void { store<u16>(rec(i) + OFF_FLAGS, <u16>v); }
@inline export function setGear(i: i32, v: i32): void { store<u16>(rec(i) + OFF_GEAR, <u16>v); }

// ---------------------------------------------------------------------------
// 4. FLAGS
//
// The same bits as c/wire.c's RF_*.
// ---------------------------------------------------------------------------

export const RF_ALIVE: i32 = 1 << 0;
export const RF_MOUNTED: i32 = 1 << 1;
export const RF_HOSTILE: i32 = 1 << 2;
export const RF_BOUND: i32 = 1 << 3;
export const RF_WINDED: i32 = 1 << 4;
export const RF_ON_ROAD: i32 = 1 << 5;
export const RF_SEEN: i32 = 1 << 6;
export const RF_CLAIMANT: i32 = 1 << 7;
export const RF_AFOOT: i32 = 1 << 8;
export const RF_YIELDED: i32 = 1 << 9;
export const RF_PURSUING: i32 = 1 << 10;
export const RF_FLEEING: i32 = 1 << 11;

@inline export function hasFlag(i: i32, f: i32): bool {
  return (getFlags(i) & f) != 0;
}

@inline export function addFlag(i: i32, f: i32): void {
  setFlags(i, getFlags(i) | f);
}

@inline export function clearFlag(i: i32, f: i32): void {
  setFlags(i, getFlags(i) & ~f);
}

export function isAlive(i: i32): bool { return hasFlag(i, RF_ALIVE); }

// ---------------------------------------------------------------------------
// 5. THE MIXER
//
// The same avalanche as every other graft, and the one that was verified
// byte-identical against C before either module was written:
// mix3(12345, 7, 3) == 655143913 in both.
// ---------------------------------------------------------------------------

@inline export function mix3(seed: u32, a: i32, b: i32): u32 {
  let x: u32 = seed ^ (<u32>(a * 374761393)) ^ (<u32>(b * 668265263));
  x = x * 2246822519; x ^= x >> 15;
  x = x * 3266489917; x ^= x >> 13;
  return x;
}

export function mixerAgrees(): i32 {
  return mix3(12345, 7, 3) == 655143913 ? 1 : 0;
}

/// A rider's own deterministic stream, so two rivals never move in lockstep.
@inline function roll(i: i32, salt: i32, n: i32): i32 {
  if (n <= 0) return 0;
  return <i32>(mix3(getSeed(i), salt, i) % <u32>n);
}

// ---------------------------------------------------------------------------
// 6. SPAWNING
// ---------------------------------------------------------------------------

export function clear(): void {
  // A StaticArray<u8> zeroes by store; memory.fill is the intrinsic that does
  // it in one call rather than a loop of 7,168 stores.
  memory.fill(base(), 0, <usize>(ROSTER_CAP * RIDER_BYTES));
  count = 0;
}

export function spawn(seed: u32, house: i32, x: i32, y: i32): i32 {
  if (count >= ROSTER_CAP) return -1;
  const i = count;
  const p = rec(i);
  const s = mix3(seed, i, 17);

  store<u16>(p + OFF_ID, <u16>i);
  store<u8>(p + OFF_HOUSE, <u8>(house < 0 ? 0xFF : house));
  store<u8>(p + OFF_MOUNT, <u8>(mix3(s, 1, 0) % 96));
  store<u8>(p + OFF_LOCO, <u8>(mix3(s, 2, 0) % 8));
  store<u8>(p + OFF_ARCANA, <u8>(mix3(s, 3, 0) % 5));
  store<i16>(p + OFF_X, <i16>x);
  store<i16>(p + OFF_Y, <i16>y);
  store<i16>(p + OFF_DESTX, <i16>x);
  store<i16>(p + OFF_DESTY, <i16>y);
  store<i16>(p + OFF_HP, <i16>(20 + <i32>(mix3(s, 4, 0) % 30)));
  store<u8>(p + OFF_MOMENTUM, 0);
  store<u8>(p + OFF_NERVE, <u8>(2 + mix3(s, 5, 0) % 4));
  store<i16>(p + OFF_STANDING, 0);
  store<u16>(p + OFF_GEAR, <u16>(mix3(s, 6, 0) & 0x3FF));
  let flags = RF_ALIVE | RF_MOUNTED;
  if (house >= 0) flags |= RF_BOUND;
  store<u16>(p + OFF_FLAGS, <u16>flags);
  store<u32>(p + OFF_SEED, s);

  count++;
  return i;
}

/// Spawn a whole band at once — a lord's retinue, or a posse.
export function spawnBand(seed: u32, house: i32, x: i32, y: i32, n: i32): i32 {
  let made = 0;
  for (let k = 0; k < n; k++) {
    const h = mix3(seed, k, 31);
    const ox = x + <i32>(h % 7) - 3;
    const oy = y + <i32>((h >> 8) % 7) - 3;
    if (spawn(seed + <u32>k, house, ox, oy) < 0) break;
    made++;
  }
  return made;
}

// ---------------------------------------------------------------------------
// 7. THE SWEEPS
//
// TECHNIQUE: soa in spirit — each sweep touches ONE field across every record,
// striding by RIDER_BYTES. The records are interleaved because C declared them
// that way; the access pattern is still column-wise, which is what matters for
// the cache on a sweep of a few hundred.
//
// `unchecked` is used only where the bound is the loop's own, which is the
// only place it is safe and the only place it is worth anything.
// ---------------------------------------------------------------------------

export function countAlive(): i32 {
  let n = 0;
  let p = base() + <usize>OFF_FLAGS;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    if ((load<u16>(p) & <u16>RF_ALIVE) != 0) n++;
  }
  return n;
}

export function countFlag(f: i32): i32 {
  let n = 0;
  let p = base() + <usize>OFF_FLAGS;
  const mask = <u16>f;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    if ((load<u16>(p) & mask) != 0) n++;
  }
  return n;
}

export function countHouse(house: i32): i32 {
  let n = 0;
  let p = base() + <usize>OFF_HOUSE;
  const h = <u8>house;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    if (load<u8>(p) == h) n++;
  }
  return n;
}

export function totalStanding(): i32 {
  let sum = 0;
  let p = base() + <usize>OFF_STANDING;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    sum += <i32>load<i16>(p);
  }
  return sum;
}

export function meanHp(): i32 {
  if (count == 0) return 0;
  let sum = 0;
  let p = base() + <usize>OFF_HP;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    sum += <i32>load<i16>(p);
  }
  return sum / count;
}

/// How many riders use each locomotion. Written into a caller-supplied
/// StaticArray so the sweep allocates nothing.
const LOCO_TALLY: StaticArray<i32> = new StaticArray<i32>(8);

export function tallyLocomotion(): void {
  for (let i = 0; i < 8; i++) unchecked(LOCO_TALLY[i] = 0);
  let p = base() + <usize>OFF_LOCO;
  for (let i = 0; i < count; i++, p += <usize>RIDER_BYTES) {
    const l = <i32>load<u8>(p);
    if (l >= 0 && l < 8) unchecked(LOCO_TALLY[l] = unchecked(LOCO_TALLY[l]) + 1);
  }
}

export function locoTally(i: i32): i32 {
  if (i < 0 || i >= 8) return -1;
  return unchecked(LOCO_TALLY[i]);
}

// ---------------------------------------------------------------------------
// 8. THE NEAREST RIVAL
//
// The query the encounter system makes constantly: who is close enough to
// matter? Chebyshev distance, because the grid is eight-neighbour and that is
// the metric the rest of the game uses.
// ---------------------------------------------------------------------------

@inline function chebyshev(ax: i32, ay: i32, bx: i32, by: i32): i32 {
  const dx = ax > bx ? ax - bx : bx - ax;
  const dy = ay > by ? ay - by : by - ay;
  return dx > dy ? dx : dy;
}

export function nearestTo(x: i32, y: i32, maxDist: i32): i32 {
  let best = -1;
  let bestD = maxDist + 1;
  for (let i = 0; i < count; i++) {
    if (!isAlive(i)) continue;
    const d = chebyshev(x, y, getX(i), getY(i));
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function nearestHostile(x: i32, y: i32, maxDist: i32): i32 {
  let best = -1;
  let bestD = maxDist + 1;
  for (let i = 0; i < count; i++) {
    if (!isAlive(i) || !hasFlag(i, RF_HOSTILE)) continue;
    const d = chebyshev(x, y, getX(i), getY(i));
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function distanceTo(i: i32, x: i32, y: i32): i32 {
  if (i < 0 || i >= count) return -1;
  return chebyshev(x, y, getX(i), getY(i));
}

/// How many rivals are within this radius. The number that decides whether an
/// encounter is a conversation or an ambush.
export function crowdAt(x: i32, y: i32, radius: i32): i32 {
  let n = 0;
  for (let i = 0; i < count; i++) {
    if (!isAlive(i)) continue;
    if (chebyshev(x, y, getX(i), getY(i)) <= radius) n++;
  }
  return n;
}

// ---------------------------------------------------------------------------
// 9. STANDING AND THE GREAT GAME
// ---------------------------------------------------------------------------

export function adjustStanding(i: i32, delta: i32): i32 {
  if (i < 0 || i >= count) return 0;
  let v = getStanding(i) + delta;
  if (v > 32767) v = 32767;
  if (v < -32768) v = -32768;
  setStanding(i, v);
  return v;
}

/// The whole house's standing, folded.
export function houseStanding(house: i32): i32 {
  let sum = 0;
  const h = <u8>house;
  let pf = base() + <usize>OFF_HOUSE;
  let ps = base() + <usize>OFF_STANDING;
  for (let i = 0; i < count; i++, pf += <usize>RIDER_BYTES, ps += <usize>RIDER_BYTES) {
    if (load<u8>(pf) == h) sum += <i32>load<i16>(ps);
  }
  return sum;
}

/// The strongest rider of a house — its champion, and the one the Lists will
/// put in front of you.
export function championOf(house: i32): i32 {
  let best = -1;
  let bestV = -100000;
  const h = <u8>house;
  for (let i = 0; i < count; i++) {
    if (!isAlive(i)) continue;
    if (<i32>load<u8>(rec(i) + OFF_HOUSE) != <i32>h) continue;
    const v = getStanding(i) * 2 + getHp(i);
    if (v > bestV) { bestV = v; best = i; }
  }
  return best;
}

/// Rank every rider by standing, writing the ORDER into a static index array.
/// Insertion sort: the roster is small and nearly sorted between frames, which
/// is the case insertion sort is best at and quicksort is worst at.
const ORDER: StaticArray<i32> = new StaticArray<i32>(ROSTER_CAP);

export function rank(): i32 {
  for (let i = 0; i < count; i++) unchecked(ORDER[i] = i);
  for (let i = 1; i < count; i++) {
    const key = unchecked(ORDER[i]);
    const kv = getStanding(key);
    let j = i - 1;
    while (j >= 0 && getStanding(unchecked(ORDER[j])) < kv) {
      unchecked(ORDER[j + 1] = unchecked(ORDER[j]));
      j--;
    }
    unchecked(ORDER[j + 1] = key);
  }
  return count;
}

export function rankedAt(i: i32): i32 {
  if (i < 0 || i >= count) return -1;
  return unchecked(ORDER[i]);
}

// ---------------------------------------------------------------------------
// 10. SELF-CHECKS
//
// AssemblyScript has no static assertions worth the name, so these run.
// ---------------------------------------------------------------------------

export function checkLayout(): i32 {
  // The offsets must be ascending, non-overlapping, and must exactly fill the
  // record. A hole would mean C is padding somewhere this module is not.
  let at = 0;
  for (let i = 0; i < FIELD_COUNT; i++) {
    if (unchecked(OFFSETS[i]) != at) return 0;
    at += unchecked(WIDTHS[i]);
  }
  return at == RIDER_BYTES ? 1 : 0;
}

export function checkAlignment(): i32 {
  for (let i = 0; i < FIELD_COUNT; i++) {
    const w = unchecked(WIDTHS[i]);
    if (unchecked(OFFSETS[i]) % w != 0) return 0;
  }
  return 1;
}

export function checkTypes(): i32 {
  for (let i = 0; i < FIELD_COUNT; i++) {
    const w = unchecked(WIDTHS[i]);
    const t = unchecked(TYPES[i]);
    if (t == WT_U8 || t == WT_I8) { if (w != 1) return 0; }
    else if (t == WT_U16 || t == WT_I16) { if (w != 2) return 0; }
    else if (t == WT_U32 || t == WT_I32) { if (w != 4) return 0; }
    else return 0;
  }
  return 1;
}

export function checkRoundTrip(): i32 {
  clear();
  const i = spawn(99, 3, 40, 50);
  if (i != 0) return 0;
  setX(i, -1234);
  setY(i, 4321);
  setStanding(i, -9999);
  setHp(i, 777);
  if (getX(i) != -1234) return 0;      // signed 16-bit must survive
  if (getY(i) != 4321) return 0;
  if (getStanding(i) != -9999) return 0;
  if (getHp(i) != 777) return 0;
  if (getHouse(i) != 3) return 0;
  return 1;
}

export function checkFlags(): i32 {
  clear();
  const i = spawn(5, 0, 0, 0);
  if (!hasFlag(i, RF_ALIVE)) return 0;
  addFlag(i, RF_HOSTILE);
  if (!hasFlag(i, RF_HOSTILE)) return 0;
  clearFlag(i, RF_HOSTILE);
  if (hasFlag(i, RF_HOSTILE)) return 0;
  if (!hasFlag(i, RF_ALIVE)) return 0;   // clearing one must not clear others
  // The high flag must survive a u16 round trip.
  addFlag(i, RF_FLEEING);
  return hasFlag(i, RF_FLEEING) ? 1 : 0;
}

export function checkCapacity(): i32 {
  clear();
  for (let k = 0; k < ROSTER_CAP + 10; k++) spawn(<u32>k, 0, 0, 0);
  return count == ROSTER_CAP ? 1 : 0;
}

export function checkClear(): i32 {
  clear();
  spawn(1, 0, 5, 5);
  clear();
  if (count != 0) return 0;
  // The bytes must actually be zero, not merely the counter.
  return load<u16>(rec(0) + OFF_FLAGS) == 0 ? 1 : 0;
}

export function checkRank(): i32 {
  clear();
  for (let k = 0; k < 20; k++) {
    const i = spawn(<u32>k, k % 3, k, k);
    setStanding(i, ((k * 37) % 41) - 20);
  }
  rank();
  for (let k = 1; k < count; k++) {
    if (getStanding(rankedAt(k - 1)) < getStanding(rankedAt(k))) return 0;
  }
  return 1;
}

export function checkNearest(): i32 {
  clear();
  spawn(1, 0, 10, 10);
  spawn(2, 0, 50, 50);
  spawn(3, 0, 12, 11);
  const n = nearestTo(10, 10, 100);
  if (n != 0) return 0;
  const far = nearestTo(48, 48, 3);
  if (far != 1) return 0;
  // Beyond the radius must find nothing rather than the closest anyway.
  return nearestTo(200, 200, 5) == -1 ? 1 : 0;
}

export function checkTally(): i32 {
  clear();
  for (let k = 0; k < 40; k++) spawn(<u32>(k * 7 + 1), 0, k, k);
  tallyLocomotion();
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += locoTally(i);
  return sum == count ? 1 : 0;
}

export function checkAll(): i32 {
  return checkLayout() + checkAlignment() + checkTypes() + checkRoundTrip() +
         checkFlags() + checkCapacity() + checkClear() + checkRank() +
         checkNearest() + checkTally() + mixerAgrees();
}

export function checkCount(): i32 { return 11; }
