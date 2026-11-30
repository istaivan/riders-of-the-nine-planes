// ============================================================================
// THE CYCLING GROUND, ON THE GPU.
//
// WHY THIS IS IN GLSL (the technique citation — see POLYGLOT ROADMAP §--brag)
// ============================================================================
// v4.95. `cycling.js` has drawn Amiga-style colour cycling since v4.20: an
// ILBM with a CRNG range, a palette that rotates on a clock, and water that
// flows without a single frame of animation. It works, and it works on the
// CPU — `paint()` walks every pixel of a 64x64 ground and writes RGBA into a
// canvas, every time the clock moves, for every ground on screen.
//
// That is the one shape of work a CPU should never be doing, and it is the
// exact shape a fragment shader IS:
//
//   `SPMD`         — the same short program, over every pixel, at once. There
//                    is no loop here. The loop is the hardware, and writing it
//                    out would be writing out the thing the language exists to
//                    remove.
//   `texelFetch`   — INDEXED COLOUR AS A DATA TEXTURE. The whole trick of
//                    1985 palette animation is that the PIXELS never change,
//                    only the lookup does. That is not a metaphor for a
//                    texture lookup, it IS a texture lookup, so a technique
//                    that needed dedicated hardware then needs one line now.
//   `mod` on a     — the CRNG clock. A rotation of a sub-range of a palette
//   sub-range        is an integer modulo inside a window, and doing it in the
//                    shader means the palette texture is uploaded ONCE, at
//                    load, and never touched again.
//
// So the CPU cost of a cycling ground goes from "repaint every pixel whenever
// the clock ticks" to "upload two small textures once, then change a float."
// The picture on the screen is identical — that is the requirement, not a
// hope — and `cycling.js` remains the reference and the fallback for anything
// without a GL context, exactly as every other twin in this project does.
//
// COMPILED BY THE DRIVER, at runtime, which is why this file has no build
// step and no .wasm beside it. The compiler for this language ships with the
// user's graphics card.
// ============================================================================

precision highp float;

// The indexed image: one channel, one byte per pixel, holding a PALETTE INDEX
// and not a colour. This is the ILBM's BODY chunk, unplanarised, and it never
// changes for the life of the ground.
uniform sampler2D uIndices;

// The palette: 32x1 RGBA. This is the CMAP chunk. It never changes either.
uniform sampler2D uPalette;

// How many colours are really in the palette (16 or 32 — `cycle-saltmarch`
// is the project's only five-bitplane ground).
uniform float uColours;

// THE CRNG RANGES. Up to two, because that is what the format allows and what
// `cycle-saltmarch.iff` actually uses: a slow reversed tide under a fast
// winking crust. Each is (low, high, rate, reversed).
uniform vec4 uRangeA;
uniform vec4 uRangeB;

// Seconds. The only thing that changes between frames.
uniform float uClock;

varying vec2 vUv;

// ---------------------------------------------------------------------------
// ROTATE ONE INDEX THROUGH ONE RANGE
//
// An index outside the range is returned untouched — that is what makes
// cycling cheap and what makes it read: the still parts of the picture are
// genuinely still, and only the range moves. `cycling.js` does exactly this
// on the CPU; this is the same arithmetic where the loop is free.
// ---------------------------------------------------------------------------
float rotateIn(float idx, vec4 range, float clock) {
  float lo = range.x;
  float hi = range.y;
  if (idx < lo || idx > hi) return idx;

  float span = hi - lo + 1.0;
  if (span < 2.0) return idx;

  // `rate` is the ILBM CRNG rate: 16384 is once per frame at 60Hz, which is
  // the number Deluxe Paint wrote and the number `gen_cycling.py` still
  // writes. Kept in those units so the file and the shader agree.
  float steps = floor(clock * (range.z / 16384.0) * 60.0);
  if (range.w > 0.5) steps = -steps;

  float off = mod(idx - lo + steps, span);
  if (off < 0.0) off += span;
  return lo + off;
}

void main() {
  // The index, as it was authored. `* 255.0` because the byte arrives
  // normalised; `+ 0.5` and `floor` because a texel fetched with any
  // filtering at all must land back on an exact integer, and an index that
  // lands between two entries is a colour that does not exist.
  float raw = floor(texture2D(uIndices, vUv).r * 255.0 + 0.5);

  float idx = rotateIn(raw, uRangeA, uClock);
  idx = rotateIn(idx, uRangeB, uClock);

  // Sample the middle of the texel, so no amount of filtering can bleed one
  // palette entry into its neighbour. This is the whole reason indexed colour
  // survived: the boundaries are exact.
  float u = (idx + 0.5) / uColours;
  gl_FragColor = texture2D(uPalette, vec2(u, 0.5));
}
