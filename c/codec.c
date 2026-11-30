/* =========================================================================
 * THE CODEC — how the roster becomes bytes, and survives the trip.
 *
 * WHY THIS IS IN C (the technique citation — see POLYGLOT ROADMAP §--brag)
 * =========================================================================
 * v2.19, the third of the C graft. `wire.c` declares the layout and `fixed.c`
 * makes the arithmetic agree; this module answers what happens when the roster
 * has to LEAVE — into a save slot, into the Chancery's ledger, across the
 * boundary to JS.
 *
 * 256 riders at 28 bytes each is 7 KB of mostly-zero, mostly-similar records.
 * Written raw it is 7 KB in every save. Written properly it is a few hundred
 * bytes, and the techniques that do it are the oldest ones in the trade —
 * which is the brag: C has no compression library, no serialiser, no
 * reflection, and it does not need any.
 *
 *   `varint`     — LEB128. Small numbers cost one byte, large ones cost what
 *                  they must. Nearly every field in a roster is small.
 *   `zigzag`     — signed values folded onto unsigned so that -1 costs one
 *                  byte instead of five. The single most valuable trick in
 *                  any binary format, and four operators long.
 *   `delta`      — riders are sorted and similar, so each is written as its
 *                  difference from the one before. Combined with zigzag, a
 *                  column of near-identical values collapses to almost nothing.
 *   `rle`        — runs of a repeated byte, for the flag and padding columns
 *                  that are genuinely constant.
 *   `checksum`   — FNV-1a over the payload, so a truncated or corrupted blob
 *                  is REFUSED rather than decoded into plausible nonsense.
 *   `restrict`   — encoder and decoder take non-aliasing buffers, declared.
 *   `staticassert`— the header's layout is pinned at build time.
 *
 * THE RULE THIS MODULE OBEYS: a decoder must never trust its input. Every
 * bound is checked, every length is validated against what remains, and a
 * failure returns a NEGATIVE CODE naming the reason. A codec that reads past
 * its buffer is a security bug, and a codec that silently returns garbage is
 * worse than one that crashes.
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
 * 0. ERRORS
 *
 * Named, negative, and distinct. "It failed" is not a diagnosis.
 * ------------------------------------------------------------------------- */

enum {
    CO_OK              =  0,
    CO_SHORT_BUFFER    = -1,   /* ran out of room while writing */
    CO_TRUNCATED       = -2,   /* ran out of input while reading */
    CO_BAD_MAGIC       = -3,
    CO_BAD_VERSION     = -4,
    CO_BAD_CHECKSUM    = -5,
    CO_TOO_MANY        = -6,   /* the blob claims more records than fit */
    CO_VARINT_OVERFLOW = -7,   /* a varint longer than its type allows */
    CO_TRAILING_BYTES  = -8    /* decoded cleanly but the blob had extra */
};

EXPORT(co_err_short) int co_err_short(void) { return CO_SHORT_BUFFER; }
EXPORT(co_err_truncated) int co_err_truncated(void) { return CO_TRUNCATED; }
EXPORT(co_err_checksum) int co_err_checksum(void) { return CO_BAD_CHECKSUM; }

/* -------------------------------------------------------------------------
 * 1. VARINT
 *
 * TECHNIQUE: varint. Seven bits of payload per byte, high bit as the
 * continuation flag. A value under 128 costs one byte; the game's fields are
 * overwhelmingly under 128.
 * ------------------------------------------------------------------------- */

/* Returns bytes written, or CO_SHORT_BUFFER. */
static int put_varint(u8 *restrict buf, int cap, int at, u32 v) {
    int n = 0;
    do {
        if (at + n >= cap) return CO_SHORT_BUFFER;
        u8 byte = (u8)(v & 0x7F);
        v >>= 7;
        if (v) byte |= 0x80;
        buf[at + n] = byte;
        n++;
    } while (v);
    return n;
}

/* Returns bytes read into *out, or a negative code. */
static int get_varint(const u8 *restrict buf, int len, int at, u32 *restrict out) {
    u32 v = 0;
    int shift = 0;
    int n = 0;
    for (;;) {
        if (at + n >= len) return CO_TRUNCATED;
        u8 byte = buf[at + n];
        n++;
        /* A u32 needs at most five bytes; a sixth is a malformed or hostile
         * blob and must be refused rather than wrapped. */
        if (shift > 28) return CO_VARINT_OVERFLOW;
        v |= ((u32)(byte & 0x7F)) << shift;
        if (!(byte & 0x80)) break;
        shift += 7;
    }
    *out = v;
    return n;
}

EXPORT(co_varint_size) int co_varint_size(u32 v) {
    int n = 0;
    do { n++; v >>= 7; } while (v);
    return n;
}

/* -------------------------------------------------------------------------
 * 2. ZIGZAG
 *
 * TECHNIQUE: zigzag. Signed values interleaved onto the unsigned line so that
 * small magnitudes stay small: 0,-1,1,-2,2 becomes 0,1,2,3,4. Without it a
 * single -1 costs five bytes as a varint, because two's complement makes it
 * 0xFFFFFFFF.
 * ------------------------------------------------------------------------- */

static u32 zigzag(i32 v) { return ((u32)v << 1) ^ (u32)(v >> 31); }
static i32 unzigzag(u32 v) { return (i32)((v >> 1) ^ (~(v & 1) + 1)); }

EXPORT(co_zigzag) u32 co_zigzag(i32 v) { return zigzag(v); }
EXPORT(co_unzigzag) i32 co_unzigzag(u32 v) { return unzigzag(v); }

/* -------------------------------------------------------------------------
 * 3. THE CHECKSUM
 *
 * TECHNIQUE: checksum. FNV-1a: four lines, no table, and enough to catch the
 * failures that actually happen — truncation, a flipped bit, a blob from a
 * different version. Not a cryptographic hash and not pretending to be one.
 * ------------------------------------------------------------------------- */

static u32 fnv1a(const u8 *restrict data, int len) {
    u32 h = 2166136261u;
    for (int i = 0; i < len; i++) {
        h ^= data[i];
        h *= 16777619u;
    }
    return h;
}

EXPORT(co_checksum) u32 co_checksum_of(int ptr, int len) {
    if (len < 0) return 0;
    return fnv1a((const u8 *)(unsigned long)ptr, len);
}

/* -------------------------------------------------------------------------
 * 4. THE HEADER
 *
 * Fixed, small, and checked. Twelve bytes: magic, version, count, checksum.
 * ------------------------------------------------------------------------- */

#define CO_MAGIC   0x52394E50u      /* "R9NP" */
#define CO_VERSION 1

typedef struct {
    u32 magic;
    u16 version;
    u16 count;
    u32 checksum;
} Header;

_Static_assert(sizeof(Header) == 12, "the header must be exactly twelve bytes");
_Static_assert(__builtin_offsetof(Header, checksum) == 8, "checksum trails the header");

EXPORT(co_header_bytes) int co_header_bytes(void) { return (int)sizeof(Header); }
EXPORT(co_magic) u32 co_magic(void) { return CO_MAGIC; }
EXPORT(co_version) int co_version(void) { return CO_VERSION; }

static void put_u32(u8 *restrict b, int at, u32 v) {
    b[at]   = (u8)(v & 0xFF);
    b[at+1] = (u8)((v >> 8) & 0xFF);
    b[at+2] = (u8)((v >> 16) & 0xFF);
    b[at+3] = (u8)((v >> 24) & 0xFF);
}

static u32 read_u32(const u8 *restrict b, int at) {
    return (u32)b[at] | ((u32)b[at+1] << 8) | ((u32)b[at+2] << 16) | ((u32)b[at+3] << 24);
}

static void put_u16(u8 *restrict b, int at, u16 v) {
    b[at]   = (u8)(v & 0xFF);
    b[at+1] = (u8)((v >> 8) & 0xFF);
}

static u16 read_u16(const u8 *restrict b, int at) {
    return (u16)((u32)b[at] | ((u32)b[at+1] << 8));
}

/* Little-endian is written by hand rather than by memcpy of a struct, because
 * the blob must read identically on any host — and because AssemblyScript and
 * JS will both parse this, and neither is going to respect C's padding. */

/* -------------------------------------------------------------------------
 * 5. THE COLUMN ENCODER
 *
 * TECHNIQUE: delta + varint + zigzag together. Records are encoded COLUMN BY
 * COLUMN rather than record by record, because a column of similar values
 * deltas to almost nothing while a row of dissimilar fields does not.
 *
 * This is the whole reason the blob is small.
 * ------------------------------------------------------------------------- */

#define MAX_RECORDS 256

static i32 g_col[MAX_RECORDS];

/* Encode one column of `n` values with delta + zigzag + varint. */
static int encode_column(u8 *restrict out, int cap, int at,
                         const i32 *restrict col, int n) {
    int p = at;
    i32 prev = 0;
    for (int i = 0; i < n; i++) {
        i32 d = col[i] - prev;
        prev = col[i];
        int w = put_varint(out, cap, p, zigzag(d));
        if (w < 0) return w;
        p += w;
    }
    return p - at;
}

static int decode_column(const u8 *restrict in, int len, int at,
                         i32 *restrict col, int n) {
    int p = at;
    i32 prev = 0;
    for (int i = 0; i < n; i++) {
        u32 raw;
        int r = get_varint(in, len, p, &raw);
        if (r < 0) return r;
        p += r;
        prev += unzigzag(raw);
        col[i] = prev;
    }
    return p - at;
}

EXPORT(co_encode_column) int co_encode_column(int outPtr, int cap, int inPtr, int n) {
    if (n < 0 || n > MAX_RECORDS) return CO_TOO_MANY;
    const i32 *src = (const i32 *)(unsigned long)inPtr;
    for (int i = 0; i < n; i++) g_col[i] = src[i];
    return encode_column((u8 *)(unsigned long)outPtr, cap, 0, g_col, n);
}

EXPORT(co_decode_column) int co_decode_column(int inPtr, int len, int outPtr, int n) {
    if (n < 0 || n > MAX_RECORDS) return CO_TOO_MANY;
    int r = decode_column((const u8 *)(unsigned long)inPtr, len, 0, g_col, n);
    if (r < 0) return r;
    i32 *dst = (i32 *)(unsigned long)outPtr;
    for (int i = 0; i < n; i++) dst[i] = g_col[i];
    return r;
}

/* -------------------------------------------------------------------------
 * 6. RUN-LENGTH ENCODING
 *
 * TECHNIQUE: rle. For the columns that are genuinely constant — flags on a
 * fresh roster, padding, a house id repeated across a retinue — a run beats a
 * delta. The format is (count, value) pairs, counts as varints.
 * ------------------------------------------------------------------------- */

static int encode_rle(u8 *restrict out, int cap, int at,
                      const u8 *restrict src, int n) {
    int p = at;
    int i = 0;
    while (i < n) {
        u8 v = src[i];
        int run = 1;
        while (i + run < n && src[i + run] == v && run < 0x7FFFFFF) run++;
        int w = put_varint(out, cap, p, (u32)run);
        if (w < 0) return w;
        p += w;
        if (p >= cap) return CO_SHORT_BUFFER;
        out[p++] = v;
        i += run;
    }
    return p - at;
}

static int decode_rle(const u8 *restrict in, int len, int at,
                      u8 *restrict dst, int cap) {
    int p = at;
    int w = 0;
    while (p < len && w < cap) {
        u32 run;
        int r = get_varint(in, len, p, &run);
        if (r < 0) return r;
        p += r;
        if (p >= len) return CO_TRUNCATED;
        u8 v = in[p++];
        if (run > (u32)(cap - w)) return CO_TOO_MANY;
        for (u32 k = 0; k < run; k++) dst[w++] = v;
    }
    return w;
}

EXPORT(co_encode_rle) int co_encode_rle(int outPtr, int cap, int inPtr, int n) {
    return encode_rle((u8 *)(unsigned long)outPtr, cap, 0,
                      (const u8 *)(unsigned long)inPtr, n);
}

EXPORT(co_decode_rle) int co_decode_rle(int inPtr, int len, int outPtr, int cap) {
    return decode_rle((const u8 *)(unsigned long)inPtr, len, 0,
                      (u8 *)(unsigned long)outPtr, cap);
}

/* -------------------------------------------------------------------------
 * 7. THE WHOLE BLOB
 *
 * Header, then columns, then the checksum written back into the header. The
 * decoder validates in the only safe order: magic, version, count, LENGTH,
 * checksum — and only then reads anything.
 * ------------------------------------------------------------------------- */

#define COLUMNS 8

static i32 g_cols[COLUMNS][MAX_RECORDS];
static int g_rows = 0;

EXPORT(co_set_cell) int co_set_cell(int col, int row, int v) {
    if (col < 0 || col >= COLUMNS) return -1;
    if (row < 0 || row >= MAX_RECORDS) return -1;
    g_cols[col][row] = v;
    if (row + 1 > g_rows) g_rows = row + 1;
    return 0;
}

EXPORT(co_get_cell) int co_get_cell(int col, int row) {
    if (col < 0 || col >= COLUMNS) return 0;
    if (row < 0 || row >= MAX_RECORDS) return 0;
    return g_cols[col][row];
}

EXPORT(co_rows) int co_rows(void) { return g_rows; }
EXPORT(co_columns) int co_columns(void) { return COLUMNS; }

EXPORT(co_reset) void co_reset(void) {
    for (int c = 0; c < COLUMNS; c++)
        for (int r = 0; r < MAX_RECORDS; r++)
            g_cols[c][r] = 0;
    g_rows = 0;
}

EXPORT(co_encode) int co_encode(int outPtr, int cap) {
    u8 *out = (u8 *)(unsigned long)outPtr;
    if (cap < (int)sizeof(Header)) return CO_SHORT_BUFFER;
    if (g_rows > MAX_RECORDS) return CO_TOO_MANY;

    put_u32(out, 0, CO_MAGIC);
    put_u16(out, 4, (u16)CO_VERSION);
    put_u16(out, 6, (u16)g_rows);
    put_u32(out, 8, 0);                    /* checksum, filled in below */

    int p = (int)sizeof(Header);
    for (int c = 0; c < COLUMNS; c++) {
        int w = encode_column(out, cap, p, g_cols[c], g_rows);
        if (w < 0) return w;
        p += w;
    }

    /* The checksum covers the payload only — a checksum over itself is a
     * chicken-and-egg problem people solve wrong surprisingly often. */
    u32 sum = fnv1a(out + sizeof(Header), p - (int)sizeof(Header));
    put_u32(out, 8, sum);
    return p;
}

EXPORT(co_decode) int co_decode(int inPtr, int len) {
    const u8 *in = (const u8 *)(unsigned long)inPtr;

    /* VALIDATE BEFORE READING. Every one of these checks exists because the
     * alternative is reading past a buffer on a malformed blob. */
    if (len < (int)sizeof(Header)) return CO_TRUNCATED;
    if (read_u32(in, 0) != CO_MAGIC) return CO_BAD_MAGIC;
    if (read_u16(in, 4) != CO_VERSION) return CO_BAD_VERSION;

    int rows = (int)read_u16(in, 6);
    if (rows > MAX_RECORDS) return CO_TOO_MANY;

    u32 claimed = read_u32(in, 8);
    u32 actual = fnv1a(in + sizeof(Header), len - (int)sizeof(Header));
    if (claimed != actual) return CO_BAD_CHECKSUM;

    int p = (int)sizeof(Header);
    for (int c = 0; c < COLUMNS; c++) {
        int r = decode_column(in, len, p, g_cols[c], rows);
        if (r < 0) return r;
        p += r;
    }
    g_rows = rows;

    /* Decoded cleanly, but if bytes remain the blob is not what it claimed. */
    if (p != len) return CO_TRAILING_BYTES;
    return rows;
}

/* -------------------------------------------------------------------------
 * 8. SCRATCH BUFFERS
 *
 * Static, because there is no allocator. Exposed so JS can hand the pointer
 * straight to a Uint8Array without a copy.
 * ------------------------------------------------------------------------- */

#define SCRATCH 16384

static u8 g_scratch[SCRATCH];
static u8 g_scratch2[SCRATCH];

EXPORT(co_scratch_ptr) int co_scratch_ptr(void) { return (int)(unsigned long)g_scratch; }
EXPORT(co_scratch2_ptr) int co_scratch2_ptr(void) { return (int)(unsigned long)g_scratch2; }
EXPORT(co_scratch_size) int co_scratch_size(void) { return SCRATCH; }

/* -------------------------------------------------------------------------
 * 9. SELF-CHECKS
 *
 * A codec is exactly the kind of code that appears to work: it round-trips the
 * one case you tried and mangles the rest. So the checks are adversarial.
 * ------------------------------------------------------------------------- */

/* Zigzag must be a bijection over the range that matters. */
EXPORT(co_check_zigzag) int co_check_zigzag(void) {
    for (i32 v = -70000; v <= 70000; v += 7) {
        if (unzigzag(zigzag(v)) != v) return 0;
    }
    /* And the extremes, which is where a shift bug lives. */
    if (unzigzag(zigzag(0x7FFFFFFF)) != 0x7FFFFFFF) return 0;
    if (unzigzag(zigzag((i32)0x80000000)) != (i32)0x80000000) return 0;
    if (zigzag(0) != 0) return 0;
    if (zigzag(-1) != 1) return 0;
    if (zigzag(1) != 2) return 0;
    return 1;
}

/* Varints must round-trip, and their advertised size must match what they
 * actually write. */
EXPORT(co_check_varint) int co_check_varint(void) {
    static u8 buf[16];
    u32 probes[] = {0u, 1u, 127u, 128u, 300u, 16383u, 16384u,
                    1000000u, 0x7FFFFFFFu, 0xFFFFFFFFu};
    for (unsigned k = 0; k < sizeof probes / sizeof probes[0]; k++) {
        int w = put_varint(buf, (int)sizeof buf, 0, probes[k]);
        if (w < 0) return 0;
        if (w != co_varint_size(probes[k])) return 0;
        u32 back = 0;
        int r = get_varint(buf, w, 0, &back);
        if (r != w || back != probes[k]) return 0;
    }
    return 1;
}

/* A truncated varint must be REFUSED, not completed from whatever follows. */
EXPORT(co_check_truncation) int co_check_truncation(void) {
    static u8 buf[8];
    int w = put_varint(buf, (int)sizeof buf, 0, 1000000u);
    if (w < 2) return 0;
    u32 out;
    /* Hand the decoder one byte less than the varint needs. */
    if (get_varint(buf, w - 1, 0, &out) != CO_TRUNCATED) return 0;
    return 1;
}

/* A varint claiming more than five bytes must be refused rather than wrapped. */
EXPORT(co_check_overflow) int co_check_overflow(void) {
    static u8 evil[10];
    for (int i = 0; i < 9; i++) evil[i] = 0xFF;   /* endless continuation */
    evil[9] = 0x01;
    u32 out;
    return get_varint(evil, 10, 0, &out) == CO_VARINT_OVERFLOW ? 1 : 0;
}

/* A blob whose checksum does not match must be refused. */
EXPORT(co_check_corruption) int co_check_corruption(void) {
    co_reset();
    for (int r = 0; r < 20; r++)
        for (int c = 0; c < COLUMNS; c++)
            co_set_cell(c, r, r * (c + 1) - 30);
    int n = co_encode((int)(unsigned long)g_scratch, SCRATCH);
    if (n <= 0) return 0;
    /* Flip one bit in the payload. */
    g_scratch[sizeof(Header) + 2] ^= 0x01;
    int d = co_decode((int)(unsigned long)g_scratch, n);
    return d == CO_BAD_CHECKSUM ? 1 : 0;
}

/* Bad magic and bad version must each be named distinctly. */
EXPORT(co_check_magic) int co_check_magic(void) {
    co_reset();
    for (int r = 0; r < 4; r++) co_set_cell(0, r, r);
    int n = co_encode((int)(unsigned long)g_scratch, SCRATCH);
    if (n <= 0) return 0;
    g_scratch[0] ^= 0xFF;
    if (co_decode((int)(unsigned long)g_scratch, n) != CO_BAD_MAGIC) return 0;
    g_scratch[0] ^= 0xFF;
    put_u16(g_scratch, 4, 99);
    return co_decode((int)(unsigned long)g_scratch, n) == CO_BAD_VERSION ? 1 : 0;
}

/* The full round trip must return every cell unchanged. */
EXPORT(co_check_roundtrip) int co_check_roundtrip(void) {
    co_reset();
    for (int r = 0; r < 200; r++) {
        for (int c = 0; c < COLUMNS; c++) {
            co_set_cell(c, r, (r * 37 + c * 11) % 1000 - 500);
        }
    }
    int n = co_encode((int)(unsigned long)g_scratch, SCRATCH);
    if (n <= 0) return 0;

    /* Keep a copy of what we encoded. */
    static i32 want[COLUMNS][MAX_RECORDS];
    for (int c = 0; c < COLUMNS; c++)
        for (int r = 0; r < 200; r++)
            want[c][r] = g_cols[c][r];

    co_reset();
    int rows = co_decode((int)(unsigned long)g_scratch, n);
    if (rows != 200) return 0;
    for (int c = 0; c < COLUMNS; c++)
        for (int r = 0; r < 200; r++)
            if (g_cols[c][r] != want[c][r]) return 0;
    return 1;
}

/* And it must actually be SMALLER than the raw form, or none of this earned
 * its complexity. */
EXPORT(co_compression_percent) int co_compression_percent(void) {
    co_reset();
    /* A realistic roster: mostly similar, sorted, with constant columns. */
    for (int r = 0; r < 200; r++) {
        co_set_cell(0, r, r);              /* id: perfectly sequential */
        co_set_cell(1, r, r / 50);         /* house: a few runs */
        co_set_cell(2, r, 40 + (r % 7));   /* mount */
        co_set_cell(3, r, r % 8);          /* locomotion */
        co_set_cell(4, r, 20 + (r % 3));   /* x: clustered */
        co_set_cell(5, r, 30 + (r % 3));   /* y */
        co_set_cell(6, r, 3);              /* flags: constant */
        co_set_cell(7, r, 0);              /* spare: all zero */
    }
    int n = co_encode((int)(unsigned long)g_scratch, SCRATCH);
    if (n <= 0) return 0;
    int raw = 200 * COLUMNS * 4;
    return (n * 100) / raw;
}

EXPORT(co_check_all) int co_check_all(void) {
    return co_check_zigzag() + co_check_varint() + co_check_truncation() +
           co_check_overflow() + co_check_corruption() + co_check_magic() +
           co_check_roundtrip();
}

EXPORT(co_check_count) int co_check_count(void) { return 7; }
