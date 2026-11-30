// ============================================================================
// BANNER — where the heraldry actually goes on the shield.
//
// WHY THIS IS IN ASSEMBLYSCRIPT (the technique citation — POLYGLOT ROADMAP §--brag)
// ============================================================================
// v2.19, the fourth of the AssemblyScript graft, and it completes a division
// of labour that has been half-finished since v2.16.
//
// D's `rollofarms.d` decides which of the 15,120 coats are LAWFUL, how they
// rank, and what they are called. It computes all of that in the compiler,
// which is exactly right — the answers never change. But it cannot say where
// to put the ink, because that depends on the size of the thing being drawn,
// which is a runtime question asked sixty times a second for every banner on
// screen.
//
// So: D rules on heraldry, AssemblyScript lays it out. Neither duplicates the
// other, and the split falls exactly where compile-time ends and per-frame
// begins.
//
//   `fixedpoint`   — geometry in 16.16, so a banner drawn by the client and a
//                    banner measured by the strategic layer agree exactly.
//                    Sub-pixel placement without float drift.
//   `staticarray`  — the emitted geometry is one flat array JS reads through a
//                    single view. No objects, no allocation per banner.
//   `bitpacking`   — a coat is one i32, unpacked here into its five axes.
//                    That is how a banner crosses from D's tables to this
//                    module without a struct existing in either.
//   `unchecked`    — the emit loop writes without bounds checks it has proven.
//   `inline`       — the geometry helpers vanish into their call sites.
//   `linearmemory` — the vertex buffer IS linear memory, handed to JS as a
//                    pointer and read as an Int32Array.
// ============================================================================

// ---------------------------------------------------------------------------
// 0. FIXED POINT
//
// The same 16.16 as `c/fixed.c` and `steering.ts`. Geometry in fixed point is
// unusual and deliberate: a banner's parts must line up exactly whether the
// shield is 24 pixels wide on a HUD or 240 in a cutscene, and float rounding
// at two scales is how a chief ends up one pixel proud of its field.
// ---------------------------------------------------------------------------

const FX_BITS: i32 = 16;
const FX_ONE: i32 = 1 << FX_BITS;
const FX_HALF: i32 = FX_ONE >> 1;

@inline function fxMul(a: i32, b: i32): i32 {
  return <i32>((<i64>a * <i64>b) >> FX_BITS);
}

@inline function fxDiv(a: i32, b: i32): i32 {
  if (b == 0) return 0;
  return <i32>((<i64>a << FX_BITS) / <i64>b);
}

@inline function fxFromInt(n: i32): i32 { return n << FX_BITS; }

@inline function fxRound(v: i32): i32 {
  return v >= 0 ? ((v + FX_HALF) >> FX_BITS) : -(((-v) + FX_HALF) >> FX_BITS);
}

export function bannerFxOne(): i32 { return FX_ONE; }

// ---------------------------------------------------------------------------
// 1. THE COAT, UNPACKED
//
// D indexes coats as (((field * 8 + ordinary) * 9 + charge) * 7 + tincture) * 5
// + difference. The same arithmetic, run backwards.
// ---------------------------------------------------------------------------

export const FIELD_COUNT: i32 = 6;
export const ORDINARY_COUNT: i32 = 8;
export const CHARGE_COUNT: i32 = 9;
export const TINCTURE_COUNT: i32 = 7;
export const DIFFERENCE_COUNT: i32 = 5;

export const COAT_COUNT: i32 =
  FIELD_COUNT * ORDINARY_COUNT * CHARGE_COUNT * TINCTURE_COUNT * DIFFERENCE_COUNT;

export function coatIndex(field: i32, ordinary: i32, charge: i32,
                          tincture: i32, difference: i32): i32 {
  return ((((field * ORDINARY_COUNT + ordinary) * CHARGE_COUNT + charge)
          * TINCTURE_COUNT + tincture) * DIFFERENCE_COUNT + difference);
}

export function coatField(idx: i32): i32 {
  return (idx / (ORDINARY_COUNT * CHARGE_COUNT * TINCTURE_COUNT * DIFFERENCE_COUNT))
         % FIELD_COUNT;
}

export function coatOrdinary(idx: i32): i32 {
  return (idx / (CHARGE_COUNT * TINCTURE_COUNT * DIFFERENCE_COUNT)) % ORDINARY_COUNT;
}

export function coatCharge(idx: i32): i32 {
  return (idx / (TINCTURE_COUNT * DIFFERENCE_COUNT)) % CHARGE_COUNT;
}

export function coatTincture(idx: i32): i32 {
  return (idx / DIFFERENCE_COUNT) % TINCTURE_COUNT;
}

export function coatDifference(idx: i32): i32 {
  return idx % DIFFERENCE_COUNT;
}

/// The derived field tincture, matching D exactly: a metal charge takes a
/// gules field, a colour charge takes or.
export function fieldTinctureOf(chargeTincture: i32): i32 {
  const isMetal = chargeTincture == 0 || chargeTincture == 1;
  return isMetal ? 2 : 0;
}

/// The tincture palette, as packed 0xRRGGBB. Heraldic colours are named, not
/// chosen, so these are constants rather than a theme.
const TINCTURE_RGB: StaticArray<i32> = [
  0xD4AF37,   // or       — gold
  0xD8D8D8,   // argent   — silver
  0xB22222,   // gules    — red
  0x2B4F81,   // azure    — blue
  0x23201E,   // sable    — black
  0x2E6B37,   // vert     — green
  0x6B3FA0    // purpure  — purple
];

export function tinctureRGB(t: i32): i32 {
  if (t < 0 || t >= TINCTURE_COUNT) return 0;
  return unchecked(TINCTURE_RGB[t]);
}

export function isMetal(t: i32): bool { return t == 0 || t == 1; }

/// The rule of tincture, mirrored from D: metal on metal, colour on colour, is
/// not borne. The renderer checks it too, because a coat arriving from a save
/// written by an older version may not be lawful any more.
export function contrasts(field: i32, charge: i32): bool {
  return isMetal(field) != isMetal(charge);
}

// ---------------------------------------------------------------------------
// 2. THE GEOMETRY BUFFER
//
// One flat i32 array. Each shape is a fixed-size record, so JS reads it with
// one Int32Array view and a stride — no objects, no per-shape allocation.
//
//   [0] kind
//   [1] x        (fixed 16.16)
//   [2] y
//   [3] w
//   [4] h
//   [5] rgb
//   [6] extra    (rotation for a bend, count for a gyronny, etc.)
// ---------------------------------------------------------------------------

export const SHAPE_STRIDE: i32 = 7;
const SHAPES_CAP: i32 = 64;

export const SH_FIELD: i32 = 0;
export const SH_DIVISION: i32 = 1;
export const SH_ORDINARY: i32 = 2;
export const SH_CHARGE: i32 = 3;
export const SH_DIFFERENCE: i32 = 4;

const SHAPES: StaticArray<i32> = new StaticArray<i32>(SHAPES_CAP * SHAPE_STRIDE);
let nShapes: i32 = 0;

export function shapesPtr(): i32 { return <i32>changetype<usize>(SHAPES); }
export function shapeStride(): i32 { return SHAPE_STRIDE; }
export function shapesCap(): i32 { return SHAPES_CAP; }
export function shapeCount(): i32 { return nShapes; }

export function shapeField(i: i32, f: i32): i32 {
  if (i < 0 || i >= nShapes) return 0;
  if (f < 0 || f >= SHAPE_STRIDE) return 0;
  return unchecked(SHAPES[i * SHAPE_STRIDE + f]);
}

@inline function emit(kind: i32, x: i32, y: i32, w: i32, h: i32,
                      rgb: i32, extra: i32): bool {
  if (nShapes >= SHAPES_CAP) return false;
  const at = nShapes * SHAPE_STRIDE;
  unchecked(SHAPES[at + 0] = kind);
  unchecked(SHAPES[at + 1] = x);
  unchecked(SHAPES[at + 2] = y);
  unchecked(SHAPES[at + 3] = w);
  unchecked(SHAPES[at + 4] = h);
  unchecked(SHAPES[at + 5] = rgb);
  unchecked(SHAPES[at + 6] = extra);
  nShapes++;
  return true;
}

export function clearShapes(): void { nShapes = 0; }

// ---------------------------------------------------------------------------
// 3. THE FIELD DIVISIONS
//
// Six ways to divide a shield, each producing a different set of regions. The
// proportions are the traditional ones — a chief is a third, a fess is a
// third, quarters are quarters — because those proportions are what make a
// coat read as heraldry rather than as a logo.
// ---------------------------------------------------------------------------

const THIRD: i32 = FX_ONE / 3;

function layoutField(field: i32, x: i32, y: i32, w: i32, h: i32,
                     fieldT: i32, chargeT: i32): void {
  const base = tinctureRGB(fieldT);
  const second = tinctureRGB(chargeT);

  // The whole shield always gets a ground, so no pixel is ever unpainted.
  emit(SH_FIELD, x, y, w, h, base, 0);

  if (field == 0) return;                       // plain

  if (field == 1) {                             // per pale — a vertical split
    emit(SH_DIVISION, x + (w >> 1), y, w >> 1, h, second, 1);
    return;
  }
  if (field == 2) {                             // per fess — horizontal
    emit(SH_DIVISION, x, y + (h >> 1), w, h >> 1, second, 2);
    return;
  }
  if (field == 3) {                             // per bend — diagonal
    emit(SH_DIVISION, x, y, w, h, second, 3);
    return;
  }
  if (field == 4) {                             // quarterly
    emit(SH_DIVISION, x + (w >> 1), y, w >> 1, h >> 1, second, 4);
    emit(SH_DIVISION, x, y + (h >> 1), w >> 1, h >> 1, second, 4);
    return;
  }
  // gyronny — eight wedges. The busiest division, and the one the Roll
  // penalises for legibility.
  for (let k = 1; k < 8; k += 2) {
    emit(SH_DIVISION, x + (w >> 1), y + (h >> 1), w >> 1, h >> 1, second, 100 + k);
  }
}

// ---------------------------------------------------------------------------
// 4. THE ORDINARIES
//
// Each is a band across the shield at a traditional proportion. A chief is the
// top third; a fess the middle third; a pale the middle third vertically.
// ---------------------------------------------------------------------------

function layoutOrdinary(ordinary: i32, x: i32, y: i32, w: i32, h: i32,
                        rgb: i32): void {
  if (ordinary == 0) return;

  const third = fxMul(h, THIRD);
  const thirdW = fxMul(w, THIRD);

  if (ordinary == 1) {                          // fess — horizontal band
    emit(SH_ORDINARY, x, y + third, w, third, rgb, 1);
  } else if (ordinary == 2) {                   // pale — vertical band
    emit(SH_ORDINARY, x + thirdW, y, thirdW, h, rgb, 2);
  } else if (ordinary == 3) {                   // bend — diagonal band
    emit(SH_ORDINARY, x, y, w, h, rgb, 3);
  } else if (ordinary == 4) {                   // chevron
    emit(SH_ORDINARY, x, y + (h >> 1), w, third, rgb, 4);
  } else if (ordinary == 5) {                   // cross
    emit(SH_ORDINARY, x, y + third, w, third, rgb, 1);
    emit(SH_ORDINARY, x + thirdW, y, thirdW, h, rgb, 2);
  } else if (ordinary == 6) {                   // saltire — diagonal cross
    emit(SH_ORDINARY, x, y, w, h, rgb, 3);
    emit(SH_ORDINARY, x, y, w, h, rgb, 5);
  } else if (ordinary == 7) {                   // chief — the top third
    emit(SH_ORDINARY, x, y, w, third, rgb, 7);
  }
}

// ---------------------------------------------------------------------------
// 5. THE CHARGE
//
// The charge sits in the middle unless an ordinary is already there, in which
// case it sits ON the ordinary — which is what "charged with" means in blazon,
// and which D's grammar already says out loud.
// ---------------------------------------------------------------------------

function layoutCharge(charge: i32, ordinary: i32, x: i32, y: i32,
                      w: i32, h: i32, rgb: i32): void {
  if (charge == 0) return;

  // A charge is about two fifths of the shield's lesser dimension.
  const lesser = w < h ? w : h;
  let size = fxMul(lesser, FX_ONE * 2 / 5);

  let cx = x + (w >> 1) - (size >> 1);
  let cy = y + (h >> 1) - (size >> 1);

  if (ordinary == 7) {
    // ON A CHIEF, THE CHARGE MUST BE SIZED TO THE CHIEF.
    //
    // The first version sized every charge to the whole shield and then moved
    // it up into the chief — which put a 26-pixel charge inside a 24-pixel
    // band, one pixel proud of the top of the banner. `checkWithinBounds`
    // caught it on coat 5033. A charge borne ON an ordinary belongs to that
    // ordinary's box, not to the shield's.
    const third = fxMul(h, THIRD);
    const fit = fxMul(third, FX_ONE * 4 / 5);
    if (size > fit) size = fit;
    cx = x + (w >> 1) - (size >> 1);
    cy = y + (third >> 1) - (size >> 1);
  } else if (ordinary == 1 || ordinary == 5) {
    // On a fess or a cross, dead centre is correct already — and the fess is
    // a third of the height, so the same fit applies.
    const third = fxMul(h, THIRD);
    const fit = fxMul(third, FX_ONE * 4 / 5);
    if (size > fit) size = fit;
    cx = x + (w >> 1) - (size >> 1);
    cy = y + (h >> 1) - (size >> 1);
  }

  emit(SH_CHARGE, cx, cy, size, size, rgb, charge);
}

// ---------------------------------------------------------------------------
// 6. THE MARK OF CADENCY
//
// Small, in chief, and always the last thing said — in blazon and on the
// shield both.
// ---------------------------------------------------------------------------

function layoutDifference(difference: i32, x: i32, y: i32, w: i32, h: i32,
                          rgb: i32): void {
  if (difference == 0) return;
  const lesser = w < h ? w : h;
  const size = fxMul(lesser, FX_ONE / 5);
  const cx = x + (w >> 1) - (size >> 1);
  const cy = y + fxMul(h, FX_ONE / 8);
  emit(SH_DIFFERENCE, cx, cy, size, size, rgb, difference);
}

// ---------------------------------------------------------------------------
// 7. THE WHOLE BANNER
//
// One call. Positions in fixed point; the caller rounds when it draws.
// ---------------------------------------------------------------------------

export function layout(coat: i32, x: i32, y: i32, w: i32, h: i32): i32 {
  clearShapes();
  if (coat < 0 || coat >= COAT_COUNT) return 0;
  if (w <= 0 || h <= 0) return 0;

  const field = coatField(coat);
  const ordinary = coatOrdinary(coat);
  const charge = coatCharge(coat);
  const tincture = coatTincture(coat);
  const difference = coatDifference(coat);

  const fieldT = fieldTinctureOf(tincture);
  const ink = tinctureRGB(tincture);

  layoutField(field, x, y, w, h, fieldT, tincture);
  layoutOrdinary(ordinary, x, y, w, h, ink);
  layoutCharge(charge, ordinary, x, y, w, h, ink);
  layoutDifference(difference, x, y, w, h, ink);

  return nShapes;
}

/// Lay out at integer pixel coordinates, which is what a HUD actually wants.
export function layoutPixels(coat: i32, px: i32, py: i32, pw: i32, ph: i32): i32 {
  return layout(coat, fxFromInt(px), fxFromInt(py), fxFromInt(pw), fxFromInt(ph));
}

/// A shape's coordinates, rounded to whole pixels.
export function shapePixelX(i: i32): i32 { return fxRound(shapeField(i, 1)); }
export function shapePixelY(i: i32): i32 { return fxRound(shapeField(i, 2)); }
export function shapePixelW(i: i32): i32 { return fxRound(shapeField(i, 3)); }
export function shapePixelH(i: i32): i32 { return fxRound(shapeField(i, 4)); }
export function shapeKind(i: i32): i32 { return shapeField(i, 0); }
export function shapeRGB(i: i32): i32 { return shapeField(i, 5); }
export function shapeExtra(i: i32): i32 { return shapeField(i, 6); }

// ---------------------------------------------------------------------------
// 8. LEGIBILITY
//
// The same score D computes, recomputed here because the RENDERER is the thing
// that knows how small the banner actually is. A coat that reads at 240 pixels
// may not read at 24, and the HUD should simplify rather than draw mud.
// ---------------------------------------------------------------------------

const FIELD_LEGIBILITY: StaticArray<i32> = [10, 9, 9, 7, 6, 3];

export function legibilityAt(coat: i32, pixelWidth: i32): i32 {
  if (coat < 0 || coat >= COAT_COUNT) return 0;
  const field = coatField(coat);
  const ordinary = coatOrdinary(coat);
  const tincture = coatTincture(coat);

  let leg = unchecked(FIELD_LEGIBILITY[field]);
  if (ordinary != 0) leg -= (field == 0) ? 1 : 2;
  if (isMetal(tincture)) leg += 2;

  // The renderer's contribution: small banners lose detail.
  if (pixelWidth < 16) leg -= 4;
  else if (pixelWidth < 32) leg -= 2;
  else if (pixelWidth > 128) leg += 1;

  if (leg < 0) leg = 0;
  if (leg > 12) leg = 12;
  return leg;
}

/// How much detail to draw at this size. Below the threshold a coat is drawn
/// as field-and-charge only, because a chief two pixels tall is a smudge.
export const DETAIL_FULL: i32 = 2;
export const DETAIL_SIMPLE: i32 = 1;
export const DETAIL_BLOCK: i32 = 0;

export function detailFor(pixelWidth: i32): i32 {
  if (pixelWidth >= 40) return DETAIL_FULL;
  if (pixelWidth >= 14) return DETAIL_SIMPLE;
  return DETAIL_BLOCK;
}

/// Lay out at the appropriate detail for the size. This is the function a HUD
/// should actually call.
export function layoutAdaptive(coat: i32, px: i32, py: i32, pw: i32, ph: i32): i32 {
  const detail = detailFor(pw);
  if (detail == DETAIL_FULL) return layoutPixels(coat, px, py, pw, ph);

  clearShapes();
  if (coat < 0 || coat >= COAT_COUNT) return 0;

  const tincture = coatTincture(coat);
  const fieldT = fieldTinctureOf(tincture);
  const x = fxFromInt(px), y = fxFromInt(py);
  const w = fxFromInt(pw), h = fxFromInt(ph);

  emit(SH_FIELD, x, y, w, h, tinctureRGB(fieldT), 0);
  if (detail == DETAIL_BLOCK) return nShapes;

  // Simple: field and charge only, charge enlarged so it still reads.
  const charge = coatCharge(coat);
  if (charge != 0) {
    const lesser = w < h ? w : h;
    const size = fxMul(lesser, FX_ONE * 3 / 5);
    emit(SH_CHARGE, x + (w >> 1) - (size >> 1), y + (h >> 1) - (size >> 1),
         size, size, tinctureRGB(tincture), charge);
  }
  return nShapes;
}

// ---------------------------------------------------------------------------
// 9. SELF-CHECKS
// ---------------------------------------------------------------------------

export function checkIndexRoundTrip(): i32 {
  // Every axis must survive packing and unpacking, at the extremes and in the
  // middle. An off-by-one here would draw a different coat than the one the
  // Roll granted, and it would look plausible.
  for (let f = 0; f < FIELD_COUNT; f++) {
    for (let o = 0; o < ORDINARY_COUNT; o += 3) {
      for (let c = 0; c < CHARGE_COUNT; c += 4) {
        for (let t = 0; t < TINCTURE_COUNT; t += 2) {
          for (let d = 0; d < DIFFERENCE_COUNT; d += 2) {
            const idx = coatIndex(f, o, c, t, d);
            if (coatField(idx) != f) return 0;
            if (coatOrdinary(idx) != o) return 0;
            if (coatCharge(idx) != c) return 0;
            if (coatTincture(idx) != t) return 0;
            if (coatDifference(idx) != d) return 0;
          }
        }
      }
    }
  }
  return 1;
}

export function checkCoatCount(): i32 {
  // Must match D's 15,120 exactly, or the two are indexing different spaces.
  return COAT_COUNT == 15120 ? 1 : 0;
}

export function checkFieldAlwaysPainted(): i32 {
  // Every layout must emit a field first, or a shield has bare patches.
  for (let c = 0; c < COAT_COUNT; c += 977) {
    const n = layoutPixels(c, 0, 0, 64, 72);
    if (n < 1) return 0;
    if (shapeKind(0) != SH_FIELD) return 0;
  }
  return 1;
}

export function checkContrast(): i32 {
  // The derived field must always contrast with the charge — the rule of
  // tincture, enforced by the renderer as well as by D.
  for (let t = 0; t < TINCTURE_COUNT; t++) {
    if (!contrasts(fieldTinctureOf(t), t)) return 0;
  }
  return 1;
}

export function checkShapesBounded(): i32 {
  // No coat may emit more shapes than the buffer holds. Gyronny with a cross
  // is the busiest case, and the Roll refuses it — but a save from an older
  // version might carry one, so the renderer must not overrun regardless.
  for (let c = 0; c < COAT_COUNT; c += 331) {
    const n = layoutPixels(c, 0, 0, 100, 120);
    if (n > SHAPES_CAP) return 0;
  }
  return 1;
}

export function checkWithinBounds(): i32 {
  // Every emitted shape must sit inside the shield it was given. A chief that
  // starts above its own banner is the classic version of this bug.
  const X = 10, Y = 20, W = 64, H = 72;
  for (let c = 0; c < COAT_COUNT; c += 719) {
    const n = layoutPixels(c, X, Y, W, H);
    for (let i = 0; i < n; i++) {
      const sx = shapePixelX(i), sy = shapePixelY(i);
      const sw = shapePixelW(i), sh = shapePixelH(i);
      if (sx < X || sy < Y) return 0;
      if (sx + sw > X + W + 1) return 0;
      if (sy + sh > Y + H + 1) return 0;
    }
  }
  return 1;
}

export function checkDetailFallsOff(): i32 {
  // A small banner must emit FEWER shapes than a large one, or the adaptive
  // path is not adapting.
  const big = layoutAdaptive(2450, 0, 0, 96, 108);
  const small = layoutAdaptive(2450, 0, 0, 10, 12);
  return small < big ? 1 : 0;
}

export function checkLegibilityFallsOff(): i32 {
  // The same coat must read worse small than large.
  const coat = coatIndex(5, 6, 4, 3, 2);   // a busy one: gyronny, saltire
  return legibilityAt(coat, 12) < legibilityAt(coat, 96) ? 1 : 0;
}

export function checkPlainBeatsGyronny(): i32 {
  // A plain field must always read better than gyronny at the same size —
  // the whole reason the Roll penalises it.
  const plain = coatIndex(0, 0, 6, 0, 0);
  const busy = coatIndex(5, 0, 6, 0, 0);
  return legibilityAt(plain, 64) > legibilityAt(busy, 64) ? 1 : 0;
}

export function checkFixedPointGeometry(): i32 {
  // Laying out at 2x scale must produce coordinates at exactly 2x — no drift.
  layoutPixels(2450, 0, 0, 50, 60);
  const n1 = nShapes;
  const xs: StaticArray<i32> = new StaticArray<i32>(n1);
  for (let i = 0; i < n1; i++) unchecked(xs[i] = shapeField(i, 1));

  layoutPixels(2450, 0, 0, 100, 120);
  if (nShapes != n1) return 0;
  for (let i = 0; i < n1; i++) {
    const doubled = unchecked(xs[i]) * 2;
    const got = shapeField(i, 1);
    // Exact, because the arithmetic is integer.
    if (got != doubled) return 0;
  }
  return 1;
}

export function checkAll(): i32 {
  return checkIndexRoundTrip() + checkCoatCount() + checkFieldAlwaysPainted() +
         checkContrast() + checkShapesBounded() + checkWithinBounds() +
         checkDetailFallsOff() + checkLegibilityFallsOff() +
         checkPlainBeatsGyronny() + checkFixedPointGeometry();
}

export function checkCount(): i32 { return 10; }
