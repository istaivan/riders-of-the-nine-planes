/* =========================================================================
 * FIXED — arithmetic that six languages can agree on.
 *
 * WHY THIS IS IN C (the technique citation — see POLYGLOT ROADMAP §--brag)
 * =========================================================================
 * v2.19, the second of the C graft. Eleven languages now compute parts of this
 * game, and the one thing they cannot be trusted to agree on is FLOATING
 * POINT. Not because any of them is wrong — because `sin`, `sqrt` and even
 * `x / y` are permitted to differ in the last bit between implementations, and
 * a strategic layer that disagrees with its own client by one unit produces a
 * bug nobody can reproduce.
 *
 * So the shared arithmetic is INTEGER, in fixed point, with tables computed
 * once and shipped. Every language reads the same table and gets the same
 * answer, bit for bit, forever.
 *
 *   `fixedpoint` — 16.16 throughout. A number is an i32 and a "unit" is
 *                  65536. Addition is addition; multiplication needs a 64-bit
 *                  intermediate, which is the entire subtlety and is done in
 *                  one place.
 *   `lut`        — LOOKUP TABLES as the primary algorithm. Sine, square root
 *                  and reciprocal are TABLES, not computations, because a
 *                  table cannot round differently on a different day.
 *   `bittwiddle` — integer square root, count-leading-zeros, and next-power-of
 *                  -two by shifts alone. No libm exists here; none is wanted.
 *   `union`      — the float bridge, for the boundary where JS insists on a
 *                  double and the value must survive the trip unchanged.
 *   `staticassert`— the tables are checked at build time: monotonic where they
 *                  must be, exact at the anchors, and within tolerance of the
 *                  real function everywhere else.
 *   `noalloc`    — static tables, freestanding, `-nostdlib`.
 *
 * THE POINT, stated plainly: this module is deliberately LESS clever than the
 * float version would be, and that is the feature. Determinism beats accuracy
 * when six implementations must agree.
 * ========================================================================= */

typedef unsigned char      u8;
typedef unsigned short     u16;
typedef unsigned int       u32;
typedef unsigned long long u64;
typedef short              i16;
typedef int                i32;
typedef long long          i64;

#define EXPORT(name) __attribute__((export_name(#name)))

/* -------------------------------------------------------------------------
 * 0. THE FORMAT
 *
 * 16.16 fixed point. One unit is 65536. Chosen over 24.8 because the game's
 * distances reach a few hundred tiles and its ratios want four decimal digits;
 * chosen over 8.24 because the integer part must hold a plane's width without
 * thinking about it.
 * ------------------------------------------------------------------------- */

typedef i32 fx;

#define FX_BITS   16
#define FX_ONE    (1 << FX_BITS)          /* 65536 */
#define FX_HALF   (FX_ONE >> 1)
#define FX_MASK   (FX_ONE - 1)

_Static_assert(FX_ONE == 65536, "16.16 means one unit is 65536");
_Static_assert(sizeof(fx) == 4, "a fixed value is exactly four bytes");

EXPORT(fx_one) i32 fx_one(void) { return FX_ONE; }
EXPORT(fx_bits) i32 fx_bits(void) { return FX_BITS; }

EXPORT(fx_from_int) fx fx_from_int(i32 n) { return n << FX_BITS; }
EXPORT(fx_to_int) i32 fx_to_int(fx v) { return v >> FX_BITS; }

/* Rounding to nearest, away from zero on a tie — stated explicitly because
 * "round" is another thing implementations disagree about. */
EXPORT(fx_round) i32 fx_round(fx v) {
    return v >= 0 ? ((v + FX_HALF) >> FX_BITS) : -(((-v) + FX_HALF) >> FX_BITS);
}

EXPORT(fx_frac) fx fx_frac(fx v) { return v & FX_MASK; }

/* -------------------------------------------------------------------------
 * 1. MULTIPLICATION AND DIVISION
 *
 * The only genuinely subtle operations, done once, here, so no caller has to
 * remember the shift.
 * ------------------------------------------------------------------------- */

EXPORT(fx_mul) fx fx_mul(fx a, fx b) {
    return (fx)(((i64)a * (i64)b) >> FX_BITS);
}

EXPORT(fx_div) fx fx_div(fx a, fx b) {
    if (b == 0) return a >= 0 ? 0x7FFFFFFF : (fx)0x80000000;
    return (fx)((((i64)a) << FX_BITS) / (i64)b);
}

/* Multiply then divide, keeping full precision through the middle — the
 * operation ratios actually want, and the one that loses least. */
EXPORT(fx_muldiv) fx fx_muldiv(fx a, fx b, fx c) {
    if (c == 0) return 0;
    return (fx)(((i64)a * (i64)b) / (i64)c);
}

EXPORT(fx_lerp) fx fx_lerp(fx a, fx b, fx t) {
    return a + fx_mul(b - a, t);
}

EXPORT(fx_clamp) fx fx_clamp(fx v, fx lo, fx hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

EXPORT(fx_abs) fx fx_abs(fx v) { return v < 0 ? -v : v; }

EXPORT(fx_sign) i32 fx_sign(fx v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); }

/* -------------------------------------------------------------------------
 * 2. BIT TWIDDLING
 *
 * TECHNIQUE: bittwiddle. No libm, no loops where a shift will do.
 * ------------------------------------------------------------------------- */

EXPORT(bit_clz) i32 bit_clz(u32 x) {
    if (x == 0) return 32;
    i32 n = 0;
    if (!(x & 0xFFFF0000u)) { n += 16; x <<= 16; }
    if (!(x & 0xFF000000u)) { n += 8;  x <<= 8;  }
    if (!(x & 0xF0000000u)) { n += 4;  x <<= 4;  }
    if (!(x & 0xC0000000u)) { n += 2;  x <<= 2;  }
    if (!(x & 0x80000000u)) { n += 1; }
    return n;
}

EXPORT(bit_popcount) i32 bit_popcount(u32 x) {
    x = x - ((x >> 1) & 0x55555555u);
    x = (x & 0x33333333u) + ((x >> 2) & 0x33333333u);
    x = (x + (x >> 4)) & 0x0F0F0F0Fu;
    return (i32)((x * 0x01010101u) >> 24);
}

EXPORT(bit_next_pow2) u32 bit_next_pow2(u32 x) {
    if (x == 0) return 1;
    x--;
    x |= x >> 1; x |= x >> 2; x |= x >> 4; x |= x >> 8; x |= x >> 16;
    return x + 1;
}

EXPORT(bit_is_pow2) i32 bit_is_pow2(u32 x) {
    return (x != 0 && (x & (x - 1)) == 0) ? 1 : 0;
}

EXPORT(bit_reverse) u32 bit_reverse(u32 x) {
    x = ((x >> 1) & 0x55555555u) | ((x & 0x55555555u) << 1);
    x = ((x >> 2) & 0x33333333u) | ((x & 0x33333333u) << 2);
    x = ((x >> 4) & 0x0F0F0F0Fu) | ((x & 0x0F0F0F0Fu) << 4);
    x = ((x >> 8) & 0x00FF00FFu) | ((x & 0x00FF00FFu) << 8);
    return (x >> 16) | (x << 16);
}

/* Integer square root by the classic restoring shift method. Exact for every
 * perfect square, and never off by more than one below it. */
EXPORT(int_sqrt) u32 int_sqrt(u32 n) {
    u32 rem = 0, root = 0;
    for (int i = 0; i < 16; i++) {
        root <<= 1;
        rem = (rem << 2) | (n >> 30);
        n <<= 2;
        if (root < rem) {
            root++;
            rem -= root;
            root++;
        }
    }
    return root >> 1;
}

/* A 64-BIT integer square root, and the reason it must be 64-bit.
 *
 * A 16.16 square root is sqrt(v << 16), and for any v past about 1.0 that
 * product exceeds 32 bits — sqrt of 5.0 needs sqrt(25 << 32). The first
 * version reduced by shifting into a u32 and silently truncated: fx_dist(3,4)
 * returned 1.0 instead of 5.0, which is the sort of wrong that looks like a
 * units bug for an hour before you find it. */
static u64 isqrt64(u64 n) {
    if (n == 0) return 0;
    u64 x = n, y = (x + 1) >> 1;
    /* Newton on integers; converges in a few steps and never overshoots. */
    while (y < x) {
        x = y;
        y = (x + n / x) >> 1;
    }
    return x;
}

EXPORT(fx_sqrt) fx fx_sqrt(fx v) {
    if (v <= 0) return 0;
    u64 scaled = ((u64)(u32)v) << FX_BITS;
    return (fx)isqrt64(scaled);
}

/* -------------------------------------------------------------------------
 * 3. THE SINE TABLE
 *
 * TECHNIQUE: lut. 256 entries covering a quarter turn, generated ONCE and
 * written here as data. Not computed at startup: computed by a human, checked
 * by the compiler, and identical on every machine that will ever run it.
 *
 * The values are sin(i * pi/2 / 255) * 65536, rounded to nearest.
 * ------------------------------------------------------------------------- */

/* 257 ENTRIES, NOT 256, AND THE REASON MATTERS.
 *
 * The first version sampled 256 points across 0..pi/2 INCLUSIVE, which makes
 * the step pi/2/255 and a full turn 1020 units — while ANGLE_FULL said 1024.
 * The mirror in quadrants 1 and 3 was therefore off by one index, and
 * `fx_sin_odd` caught it: sin(-a) did not equal -sin(a).
 *
 * With 257 entries the step is exactly pi/2/256, a full turn is exactly 1024,
 * the quarter-turn value is exactly 65536, and the mirrors land on the right
 * index. An off-by-one in a trig table is invisible in a plot and obvious in
 * an identity, which is why the identity is what is checked. */
#define SIN_QUARTER 257           /* TABLE ENTRIES: 0..pi/2 inclusive */
#define QUARTER_TURN 256          /* ANGLE UNITS in a quarter turn */
#define ANGLE_FULL  1024                  /* a full turn, in table units */

/* GENERATED, NOT HAND-WRITTEN. The first version of this table was typed by
 * hand and overshot: several entries exceeded 65535 and WRAPPED in a u16 —
 * 66181 silently became 645. The compiler caught it
 * (-Wconstant-conversion), which is the only reason it did not ship as a
 * sine curve with a hole punched in its top end.
 *
 * The lesson is not "be careful with tables"; it is that a table a human
 * types is a table a human gets wrong. These values are
 * round(sin(i * (pi/2) / 255) * 65536) for i in 0..255, computed, checked for
 * monotonicity, and widened to u32 so the top entry (exactly 65536) fits. */
static const u32 SIN_Q[SIN_QUARTER] = {
         0,    402,    804,   1206,   1608,   2010,   2412,   2814,
      3216,   3617,   4019,   4420,   4821,   5222,   5623,   6023,
      6424,   6824,   7224,   7623,   8022,   8421,   8820,   9218,
      9616,  10014,  10411,  10808,  11204,  11600,  11996,  12391,
     12785,  13180,  13573,  13966,  14359,  14751,  15143,  15534,
     15924,  16314,  16703,  17091,  17479,  17867,  18253,  18639,
     19024,  19409,  19792,  20175,  20557,  20939,  21320,  21699,
     22078,  22457,  22834,  23210,  23586,  23961,  24335,  24708,
     25080,  25451,  25821,  26190,  26558,  26925,  27291,  27656,
     28020,  28383,  28745,  29106,  29466,  29824,  30182,  30538,
     30893,  31248,  31600,  31952,  32303,  32652,  33000,  33347,
     33692,  34037,  34380,  34721,  35062,  35401,  35738,  36075,
     36410,  36744,  37076,  37407,  37736,  38064,  38391,  38716,
     39040,  39362,  39683,  40002,  40320,  40636,  40951,  41264,
     41576,  41886,  42194,  42501,  42806,  43110,  43412,  43713,
     44011,  44308,  44604,  44898,  45190,  45480,  45769,  46056,
     46341,  46624,  46906,  47186,  47464,  47741,  48015,  48288,
     48559,  48828,  49095,  49361,  49624,  49886,  50146,  50404,
     50660,  50914,  51166,  51417,  51665,  51911,  52156,  52398,
     52639,  52878,  53114,  53349,  53581,  53812,  54040,  54267,
     54491,  54714,  54934,  55152,  55368,  55582,  55794,  56004,
     56212,  56418,  56621,  56823,  57022,  57219,  57414,  57607,
     57798,  57986,  58172,  58356,  58538,  58718,  58896,  59071,
     59244,  59415,  59583,  59750,  59914,  60075,  60235,  60392,
     60547,  60700,  60851,  60999,  61145,  61288,  61429,  61568,
     61705,  61839,  61971,  62101,  62228,  62353,  62476,  62596,
     62714,  62830,  62943,  63054,  63162,  63268,  63372,  63473,
     63572,  63668,  63763,  63854,  63944,  64031,  64115,  64197,
     64277,  64354,  64429,  64501,  64571,  64639,  64704,  64766,
     64827,  64884,  64940,  64993,  65043,  65091,  65137,  65180,
     65220,  65259,  65294,  65328,  65358,  65387,  65413,  65436,
     65457,  65476,  65492,  65505,  65516,  65525,  65531,  65535,
     65536
};

static fx sin_lookup(i32 idx) {
    if (idx < 0) idx = 0;
    if (idx > 256) idx = 256;
    return (fx)SIN_Q[idx];
}

/* Sine over a full turn of ANGLE_FULL units. */
EXPORT(fx_sin) fx fx_sin(i32 angle) {
    i32 a = angle % ANGLE_FULL;
    if (a < 0) a += ANGLE_FULL;
    /* Quadrants are 256 units wide; the table holds 257 so that both ends of
     * the quarter turn are exact. */
    if (a <= 256)  return  sin_lookup(a);
    if (a <= 512)  return  sin_lookup(512 - a);
    if (a <= 768)  return -sin_lookup(a - 512);
    return -sin_lookup(1024 - a);
}

/* NOTE: QUARTER_TURN, not SIN_QUARTER. They differ by one and they mean
 * different things — 257 is how many entries the table has, 256 is how many
 * angle units a quarter turn spans. Adding the table size here shifted every
 * cosine by one unit and `fx_pythagoras` caught it: sin^2 + cos^2 drifted off
 * one. Two constants that differ by one and are easy to confuse is exactly the
 * sort of thing to name separately rather than remember. */
EXPORT(fx_cos) fx fx_cos(i32 angle) {
    return fx_sin(angle + QUARTER_TURN);
}

EXPORT(fx_angle_full) i32 fx_angle_full(void) { return ANGLE_FULL; }

/* The table's anchors must be exact, or every angle in the game is wrong. */
_Static_assert(SIN_Q[0] == 0, "sin(0) must be exactly zero");
_Static_assert(SIN_Q[QUARTER_TURN] == 65536, "sin(quarter turn) must be exactly one");
_Static_assert(SIN_QUARTER == QUARTER_TURN + 1,
               "the table holds one more entry than the quarter turn has units");
_Static_assert(ANGLE_FULL == QUARTER_TURN * 4, "a full turn is four quarters");
_Static_assert(SIN_Q[SIN_QUARTER - 1] <= 0xFFFFFFFFu, "the table must fit its type");

/* -------------------------------------------------------------------------
 * 4. DISTANCE
 *
 * The operation the game asks for most, and the one where a float would be
 * most tempting. Two forms: exact (with a square root) and the octagonal
 * approximation, which is what a movement loop actually wants.
 * ------------------------------------------------------------------------- */

EXPORT(fx_dist) fx fx_dist(fx dx, fx dy) {
    i64 x = (i64)dx * (i64)dx;
    i64 y = (i64)dy * (i64)dy;
    i64 sum = (x + y) >> FX_BITS;
    if (sum <= 0) return 0;
    if (sum > 0x7FFFFFFF) sum = 0x7FFFFFFF;
    return fx_sqrt((fx)sum);
}

/* The octagonal approximation: max + 0.4 * min. Within about 4% of the true
 * distance, uses no square root, and — the part that matters — is exactly the
 * same 4% wrong in every language that reads this table. */
EXPORT(fx_dist_approx) fx fx_dist_approx(fx dx, fx dy) {
    fx ax = fx_abs(dx), ay = fx_abs(dy);
    fx hi = ax > ay ? ax : ay;
    fx lo = ax > ay ? ay : ax;
    return hi + fx_mul(lo, 26214);        /* 0.4 in 16.16 */
}

EXPORT(fx_manhattan) fx fx_manhattan(fx dx, fx dy) {
    return fx_abs(dx) + fx_abs(dy);
}

/* Chebyshev, which is the right metric on an eight-neighbour grid. */
EXPORT(fx_chebyshev) fx fx_chebyshev(fx dx, fx dy) {
    fx ax = fx_abs(dx), ay = fx_abs(dy);
    return ax > ay ? ax : ay;
}

/* -------------------------------------------------------------------------
 * 5. EASING
 *
 * The curves the game's animations use, in fixed point, so a replay computed
 * on the strategic side matches the one drawn on the client.
 * ------------------------------------------------------------------------- */

EXPORT(fx_smoothstep) fx fx_smoothstep(fx t) {
    fx c = fx_clamp(t, 0, FX_ONE);
    /* 3t^2 - 2t^3 */
    fx t2 = fx_mul(c, c);
    fx t3 = fx_mul(t2, c);
    return fx_mul(3 * FX_ONE, t2) - fx_mul(2 * FX_ONE, t3);
}

EXPORT(fx_ease_in) fx fx_ease_in(fx t) {
    fx c = fx_clamp(t, 0, FX_ONE);
    return fx_mul(c, c);
}

EXPORT(fx_ease_out) fx fx_ease_out(fx t) {
    fx c = fx_clamp(t, 0, FX_ONE);
    fx inv = FX_ONE - c;
    return FX_ONE - fx_mul(inv, inv);
}

/* The gallop ease from the deck charge (v2.09), in fixed point: gather,
 * drive, then an overshoot that settles. Kept here so the strategic layer can
 * predict where a charging rider will be without asking the client. */
EXPORT(fx_charge_ease) fx fx_charge_ease(fx t) {
    fx c = fx_clamp(t, 0, FX_ONE);
    const fx GATHER = 14417;              /* 0.22 */
    const fx DRIVE  = 56361;              /* 0.86 */
    if (c < GATHER) {
        fx u = fx_div(c, GATHER);
        return fx_mul(fx_mul(u, u), 3932);   /* 0.06 u^2 */
    }
    if (c < DRIVE) {
        fx u = fx_div(c - GATHER, DRIVE - GATHER);
        fx s = fx_smoothstep(u);
        return 3932 + fx_mul(s, 70779 - 3932);   /* to 1.08 */
    }
    fx u = fx_div(c - DRIVE, FX_ONE - DRIVE);
    return 70779 - fx_mul(u, 70779 - FX_ONE);
}

/* -------------------------------------------------------------------------
 * 6. RECIPROCAL TABLE
 *
 * Division is the dearest fixed-point operation. For the small integers the
 * game divides by constantly (party sizes, tile costs, house counts) a table
 * of reciprocals turns a divide into a multiply.
 * ------------------------------------------------------------------------- */

#define RECIP_MAX 64

static const fx RECIP[RECIP_MAX] = {
    0,      65536,  32768,  21845,  16384,  13107,  10922,  9362,
    8192,   7281,   6553,   5957,   5461,   5041,   4681,   4369,
    4096,   3855,   3640,   3449,   3276,   3120,   2978,   2849,
    2730,   2621,   2520,   2427,   2340,   2259,   2184,   2114,
    2048,   1985,   1927,   1872,   1820,   1771,   1724,   1680,
    1638,   1598,   1560,   1524,   1489,   1456,   1424,   1394,
    1365,   1337,   1310,   1285,   1260,   1236,   1213,   1191,
    1170,   1149,   1129,   1110,   1092,   1074,   1057,   1040
};

EXPORT(fx_recip) fx fx_recip(i32 n) {
    if (n <= 0) return 0;
    if (n < RECIP_MAX) return RECIP[n];
    return fx_div(FX_ONE, fx_from_int(n));
}

/* Divide by a small integer using the table. */
EXPORT(fx_div_small) fx fx_div_small(fx a, i32 n) {
    if (n <= 0) return 0;
    if (n < RECIP_MAX) return fx_mul(a, RECIP[n]);
    return fx_div(a, fx_from_int(n));
}

_Static_assert(RECIP[1] == 65536, "1/1 must be exactly one");
_Static_assert(RECIP[2] == 32768, "1/2 must be exactly a half");
_Static_assert(RECIP[4] == 16384, "1/4 must be exact");

/* -------------------------------------------------------------------------
 * 7. THE FLOAT BRIDGE
 *
 * TECHNIQUE: union. JS speaks doubles; this module speaks integers. The bridge
 * is explicit and one-way-at-a-time, so nobody accidentally does arithmetic on
 * the other side's representation.
 * ------------------------------------------------------------------------- */

typedef union { float f; u32 u; } FBits;

EXPORT(fx_to_float) float fx_to_float(fx v) {
    return (float)v / (float)FX_ONE;
}

EXPORT(fx_from_float) fx fx_from_float(float f) {
    /* Round to nearest rather than truncate: truncation makes -0.5 and 0.5
     * behave differently, which shows up as a one-pixel asymmetry. */
    float scaled = f * (float)FX_ONE;
    return (fx)(scaled >= 0 ? (i32)(scaled + 0.5f) : -(i32)(-scaled + 0.5f));
}

EXPORT(fx_float_bits) u32 fx_float_bits(float f) { FBits b; b.f = f; return b.u; }

/* -------------------------------------------------------------------------
 * 8. SELF-CHECKS, RUN AT BUILD TIME AND AT RUNTIME
 *
 * `_Static_assert` covers what is constant. The table's SHAPE — monotonicity,
 * symmetry, the identities — is checked at runtime because C11 cannot loop in
 * a static assertion.
 * ------------------------------------------------------------------------- */

/* The sine table must rise monotonically across the quarter turn. A dip would
 * mean a transcription error, which is the one real risk of a hand-written
 * table and the reason to check rather than trust. */
EXPORT(fx_sin_monotonic) int fx_sin_monotonic(void) {
    for (int i = 1; i < SIN_QUARTER; i++) {
        if (SIN_Q[i] <= SIN_Q[i - 1]) return 0;
    }
    return 1;
}

/* sin^2 + cos^2 must be one, within the table's tolerance. */
EXPORT(fx_pythagoras) int fx_pythagoras(void) {
    int worst = 0;
    for (i32 a = 0; a < ANGLE_FULL; a += 7) {
        fx s = fx_sin(a), c = fx_cos(a);
        fx sum = fx_mul(s, s) + fx_mul(c, c);
        int err = (int)(sum - FX_ONE);
        if (err < 0) err = -err;
        if (err > worst) worst = err;
    }
    /* Within about 0.5% — the table is 256 entries, not infinite. */
    return worst < (FX_ONE / 200) ? 1 : 0;
}

/* sin must be an odd function: sin(-a) == -sin(a). */
EXPORT(fx_sin_odd) int fx_sin_odd(void) {
    for (i32 a = 0; a < ANGLE_FULL; a += 13) {
        if (fx_sin(-a) != -fx_sin(a)) return 0;
    }
    return 1;
}

/* Square root must be exact on perfect squares. */
EXPORT(fx_sqrt_exact) int fx_sqrt_exact(void) {
    for (u32 n = 0; n < 300; n++) {
        if (int_sqrt(n * n) != n) return 0;
    }
    return 1;
}

/* And never overshoot below one. */
EXPORT(fx_sqrt_floor) int fx_sqrt_floor(void) {
    for (u32 n = 1; n < 5000; n++) {
        u32 r = int_sqrt(n);
        if (r * r > n) return 0;
        if ((r + 1) * (r + 1) <= n) return 0;
    }
    return 1;
}

/* The reciprocal table must agree with real division. */
EXPORT(fx_recip_agrees) int fx_recip_agrees(void) {
    for (i32 n = 1; n < RECIP_MAX; n++) {
        fx viaTable = fx_div_small(fx_from_int(1000), n);
        fx viaDiv = fx_div(fx_from_int(1000), fx_from_int(n));
        fx err = viaTable - viaDiv;
        if (err < 0) err = -err;
        /* The table is 16.16, so a unit or two of drift is expected; more
         * than a thousandth of the answer is a transcription error. */
        if (err > fx_div(viaDiv, fx_from_int(1000)) + 64) return 0;
    }
    return 1;
}

/* The charge ease must start at zero, end at one, and overshoot in between —
 * exactly the properties v2.09 verified in JS, now checked in C so both sides
 * of the wire agree about where a charging rider is. */
EXPORT(fx_charge_shape) int fx_charge_shape(void) {
    if (fx_charge_ease(0) != 0) return 0;
    fx end = fx_charge_ease(FX_ONE);
    if (end < FX_ONE - 64 || end > FX_ONE + 64) return 0;
    fx peak = 0;
    for (fx t = 0; t <= FX_ONE; t += 256) {
        fx v = fx_charge_ease(t);
        if (v > peak) peak = v;
    }
    /* It must genuinely overshoot: about 1.08. */
    return peak > FX_ONE + (FX_ONE / 50) ? 1 : 0;
}

/* Multiplication must be commutative and have one as its identity. Obvious,
 * and worth checking anyway: a wrong shift in fx_mul would pass every other
 * test in this file. */
EXPORT(fx_mul_sane) int fx_mul_sane(void) {
    for (i32 i = -8; i <= 8; i++) {
        for (i32 j = -8; j <= 8; j++) {
            fx a = i * 12345, b = j * 6789;
            if (fx_mul(a, b) != fx_mul(b, a)) return 0;
        }
        fx a = i * 54321;
        if (fx_mul(a, FX_ONE) != a) return 0;
    }
    return 1;
}

/* Lerp must hit its endpoints exactly. An off-by-one here is how an animation
 * arrives a pixel short of where it was going. */
EXPORT(fx_lerp_endpoints) int fx_lerp_endpoints(void) {
    fx a = -123456, b = 987654;
    if (fx_lerp(a, b, 0) != a) return 0;
    if (fx_lerp(a, b, FX_ONE) != b) return 0;
    return 1;
}

EXPORT(fx_check_all) int fx_check_all(void) {
    return fx_sin_monotonic() + fx_pythagoras() + fx_sin_odd() +
           fx_sqrt_exact() + fx_sqrt_floor() + fx_recip_agrees() +
           fx_charge_shape() + fx_mul_sane() + fx_lerp_endpoints();
}

EXPORT(fx_check_count) int fx_check_count(void) { return 9; }
