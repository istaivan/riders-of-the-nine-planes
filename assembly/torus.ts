// ============================================================================
// THE TORUS — the arithmetic of a world with no edge.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v4.10, the peristaltic distillate of v4.00's lattice. The job map gives
// AssemblyScript "HUD rows, formation, small typed math", and this is the
// smallest, hottest, most typed math the new geography produces.
//
// v4.00 made both lattices TOROIDAL — ride west off the western rim of the
// Reach and you come in from the east — which is the reason circumnavigation
// works at all. The cost is that every distance in the game stopped being
// `|a - b|`. A minimap drawing a line from one section to another has to know
// which way round is shorter; a lord deciding whether to march has to know how
// far it really is; the crossing arrows on the March have to point at the near
// side and not the far one. That is a handful of `i32` operations asked
// several hundred times a frame while a map is open, and it is exactly what
// this backend is for.
//
// THE ONE THAT MATTERS: `wrap` must be a MATHEMATICAL modulus, not a remainder.
// `-1 % 9` is `-1` in both TypeScript and Wasm, and a lattice index of -1 is a
// region that does not exist. Getting this wrong does not crash — it silently
// reads whatever is at index -1 and the rider arrives somewhere impossible.
// So it is `((v % m) + m) % m`, in one place, tested at the rim.
//
// TECHNIQUES ON SHOW
// ---------------------------------------------------------------------------
//   `i32` throughout    — no boxing, no Number, no float. Every value here is
//                         a lattice index or a count of sections.
//   `@inline`           — `wrap` and `ringDelta` are called from inside the
//                         other functions' loops; inlining them is the whole
//                         performance argument for this file existing.
//   `unchecked` arrays  — the direction tables are StaticArray with the bounds
//                         proved by construction, so the reads carry no check.
//   `StaticArray`       — no allocation at call time; the tables live in the
//                         module's data segment.
//
// PARITY: `zig/gates.zig` exports `torus_ring` and `torus_heading` with the
// same names and the same answers, and `live/src/polyglot.js` prefers Zig then
// this then the JS twin. All three are driven by `tools/gates_parity.mjs`.
// ============================================================================

// The four ways, in the order every other module in this game declares them:
// left, right, up, down.
const DX: StaticArray<i32> = [-1, 1, 0, 0];
const DY: StaticArray<i32> = [0, 0, -1, 1];

/**
 * A MATHEMATICAL modulus. See the note above: `%` is a remainder and gives -1
 * for the tile immediately west of the western rim, which is a region that
 * does not exist and reads as one that does.
 */
// @ts-ignore: decorator
@inline
function wrapTo(v: i32, m: i32): i32 {
  if (m <= 0) return 0;
  const r = v % m;
  return r < 0 ? r + m : r;
}

/** The shorter of the two ways round one axis. */
// @ts-ignore: decorator
@inline
function ringDelta(a: i32, b: i32, m: i32): i32 {
  if (m <= 0) return 0;
  const d = wrapTo(b - a, m);
  const back = m - d;
  return d < back ? d : back;
}

export function torus_wrap(v: i32, m: i32): i32 {
  if (m <= 0) return -1;
  return wrapTo(v, m);
}

/**
 * How far apart two sections are, by the short way round both axes. This is
 * the number a minimap draws and the number a house reasons with, and a house
 * that uses the un-wrapped distance believes its own frontier is further away
 * than it is — which is how an army ends up in the wrong place.
 */
export function torus_ring(ax: i32, ay: i32, bx: i32, by: i32, w: i32, h: i32): i32 {
  if (w <= 0 || h <= 0) return -1;
  return ringDelta(ax, bx, w) + ringDelta(ay, by, h);
}

/**
 * Which of the four ways leads there by the SHORT way round: 0 left, 1 right,
 * 2 up, 3 down, or -1 when you are already there.
 *
 * The loop is four iterations over `unchecked` StaticArrays — no bounds check,
 * no allocation, and the whole thing folds to a handful of instructions.
 */
export function torus_heading(ax: i32, ay: i32, bx: i32, by: i32, w: i32, h: i32): i32 {
  if (w <= 0 || h <= 0) return -1;
  if (ax == bx && ay == by) return -1;
  let best: i32 = -1;
  let bestd: i32 = 0x7fffffff;
  for (let i: i32 = 0; i < 4; i++) {
    const nx = wrapTo(ax + unchecked(DX[i]), w);
    const ny = wrapTo(ay + unchecked(DY[i]), h);
    const d = ringDelta(nx, bx, w) + ringDelta(ny, by, h);
    if (d < bestd) { bestd = d; best = i; }
  }
  return best;
}

/**
 * The signed step along one axis, taking the wrap: -1, 0 or +1. What the
 * March's crossing arrows need — an arrow pointing east when the near way is
 * west is worse than no arrow.
 */
export function torus_step(a: i32, b: i32, m: i32): i32 {
  if (m <= 0) return 0;
  const forward = wrapTo(b - a, m);
  if (forward == 0) return 0;
  const back = m - forward;
  if (forward < back) return 1;
  if (back < forward) return -1;
  // Exactly opposite: either way is the same length. Go forward, always, so
  // the choice is at least CONSISTENT — a tie that flips is a compass that
  // spins while you look at it.
  return 1;
}

/**
 * The furthest anything can be on this torus. Useful for scaling a minimap's
 * colour ramp, and a good sanity number: on the Reach's 9x6 it is 4 + 3 = 7,
 * which is a great deal smaller than the 13 an un-wrapped grid would give.
 */
export function torus_diameter(w: i32, h: i32): i32 {
  if (w <= 0 || h <= 0) return -1;
  return (w >> 1) + (h >> 1);
}

/**
 * Pack a lattice coordinate into one i32, and back. The Great Game passes a
 * great many of these across the wasm boundary and two arguments are twice the
 * crossings of one.
 */
export function torus_pack(x: i32, y: i32, w: i32): i32 {
  if (w <= 0) return -1;
  return y * w + x;
}

export function torus_x(idx: i32, w: i32): i32 {
  if (w <= 0 || idx < 0) return -1;
  return idx % w;
}

export function torus_y(idx: i32, w: i32): i32 {
  if (w <= 0 || idx < 0) return -1;
  return idx / w;
}

/**
 * How many sections lie within `r` of here — the ring's area, which on a torus
 * saturates at the whole map rather than growing forever. The Great Game asks
 * this when a house wonders how much of the world it can actually reach.
 */
export function torus_within(r: i32, w: i32, h: i32): i32 {
  if (w <= 0 || h <= 0 || r < 0) return -1;
  let n: i32 = 0;
  for (let y: i32 = 0; y < h; y++) {
    for (let x: i32 = 0; x < w; x++) {
      if (x == 0 && y == 0) continue;
      if (ringDelta(0, x, w) + ringDelta(0, y, h) <= r) n++;
    }
  }
  return n;
}

export function torus_version(): i32 {
  return 410;
}
