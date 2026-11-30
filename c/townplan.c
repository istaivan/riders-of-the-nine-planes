/* THE STREET PLAN — a town stamped out in fixed storage.
 *
 * WHY THIS IS IN C99 (the technique citation — see POLYGLOT ROADMAP §--brag)
 * ===========================================================================
 * v3.62, and it joins `wire.c`, `codec.c`, `fixed.c` and `muster.c` for the
 * same reason they are here: it is a deterministic transformation of integers
 * into a byte buffer, with no allocation, no floating point, and an answer
 * that must be identical on every machine that runs it.
 *
 * v3.54 made a town a LEVEL — four sizes, a wall, gates, a plaza, blocks with
 * one building each and one door apiece. The JS twin in `live/src/town.js`
 * remains the reference and always answers. But a plan is a grid of small
 * integers produced by a hash, and that is a thing C says plainly:
 *
 *   `staticstorage`  the whole plan lives in one fixed array. A capital is
 *                    108 x 68; the buffer is sized at compile time for the
 *                    largest town there can be, and no town ever allocates.
 *   `bitwise`        the placement hash is shifts and xors on uint32_t with
 *                    defined wrapping, which is the only reason the JS and C
 *                    plans can be compared byte for byte. (The JS twin had a
 *                    real bug here: `>>` on a value at or above 2^31 is
 *                    SIGNED and came back negative, putting a building at
 *                    x = -3. In C the type says what it is.)
 *   `restrict`       the flood queue and the tile buffer never alias, and
 *                    saying so lets the walk keep the head index in a register.
 *   `constcorrect`   reading the plan cannot modify it; the reachability walk
 *                    takes a const view.
 *   `enum`           tile kinds are an enum, not loose numbers, so a plan that
 *                    is missing a door is a compile-time-checkable mistake
 *                    rather than a magic 4.
 *
 * THE RULE THIS FILE ENFORCES, and it is the one that matters most in a town:
 *
 *     EVERY DOOR MUST BE REACHABLE FROM A GATE.
 *
 * A building you can see and cannot enter is worse than one that does not
 * exist: the player has no way to act on it and nothing to do but leave. So
 * the plan is not finished until a flood from the gate has touched every door,
 * and `town_check` returns the number that are stranded — zero, or the plan is
 * not shipped.
 */

#include <stdint.h>
#include <stddef.h>   /* size_t: freestanding wasm has no stdlib, but this is a
                       * type header and is available. Indexing a 7,000-cell
                       * buffer with a signed int is how an off-by-one becomes
                       * a negative index instead of a bounds error. */

enum {
  TOWN_MAX_W = 112,
  TOWN_MAX_H = 72,
  TOWN_MAX_CELLS = TOWN_MAX_W * TOWN_MAX_H,
  TOWN_MAX_BUILDINGS = 16
};

typedef enum {
  T_OUTSIDE = 0,
  T_STREET = 1,
  T_PLAZA = 2,
  T_WALL = 3,
  T_DOOR = 4,
  T_INSIDE = 5,
  T_GATE = 6,
  T_GARDEN = 7
} town_tile;

/* ---- the plan, in static storage --------------------------------------- */

static uint8_t g_tiles[TOWN_MAX_CELLS];
static int32_t g_w = 0, g_h = 0;
static int32_t g_doorx[TOWN_MAX_BUILDINGS];
static int32_t g_doory[TOWN_MAX_BUILDINGS];
static int32_t g_doors = 0;
static int32_t g_gatex = 0, g_gatey = 0;

/* The flood queue. Never aliases the tile buffer; see `restrict` below. */
static int32_t g_queue[TOWN_MAX_CELLS];
static uint8_t g_seen[TOWN_MAX_CELLS];

/* ---- the hash ----------------------------------------------------------- */

/* Defined wrapping on an unsigned type. This is the whole reason the C and JS
 * plans can be compared: in JS the same arithmetic needs `>>>` and `| 0` at
 * every step, and forgetting one of them is how the building at x = -3
 * happened. */
static uint32_t mix3(uint32_t a, uint32_t b, uint32_t c) {
  uint32_t h = a ^ 0x9e3779b9u;
  h = (h ^ b) * 0x85ebca6bu;
  h = (h ^ c) * 0xc2b2ae35u;
  return h ^ (h >> 15);
}

static void put(int32_t x, int32_t y, town_tile t) {
  if (x < 0 || y < 0 || x >= g_w || y >= g_h) return;
  g_tiles[(size_t)y * (size_t)g_w + (size_t)x] = (uint8_t)t;
}

static town_tile get(int32_t x, int32_t y) {
  if (x < 0 || y < 0 || x >= g_w || y >= g_h) return T_OUTSIDE;
  return (town_tile)g_tiles[(size_t)y * (size_t)g_w + (size_t)x];
}

static int walkable(town_tile t) {
  return t == T_STREET || t == T_PLAZA || t == T_DOOR || t == T_INSIDE ||
         t == T_GATE || t == T_GARDEN;
}

/* ---- generation --------------------------------------------------------- */

/* Stamp a plan. `blocks` is the block grid width; `wall` and `plaza` are
 * flags. Returns the number of buildings placed, or -1 if the size is out of
 * range. */
int32_t town_plan(uint32_t seed, int32_t w, int32_t h, int32_t blocks,
                  int32_t wall, int32_t plaza) {
  if (w < 8 || h < 8 || w > TOWN_MAX_W || h > TOWN_MAX_H) return -1;
  g_w = w;
  g_h = h;
  g_doors = 0;

  for (int32_t i = 0; i < w * h; i++) g_tiles[i] = (uint8_t)T_STREET;
  for (int32_t x = 0; x < w; x++) { put(x, 0, T_WALL); put(x, h - 1, T_WALL); }
  for (int32_t y = 0; y < h; y++) { put(0, y, T_WALL); put(w - 1, y, T_WALL); }

  /* Gates. The south one always; a west one when there is a wall to pierce. */
  g_gatex = 2 + (int32_t)(mix3(seed, 1u, 3u) % (uint32_t)(w - 5));
  g_gatey = h - 1;
  put(g_gatex, g_gatey, T_GATE);
  if (wall) {
    int32_t gy = 2 + (int32_t)(mix3(seed, 2u, 7u) % (uint32_t)(h - 5));
    put(0, gy, T_GATE);
  }

  int32_t px = 0, py = 0, pw = 0, ph = 0;
  if (plaza) {
    pw = w / 5; if (pw < 6) pw = 6;
    ph = h / 5; if (ph < 4) ph = 4;
    px = (w - pw) / 2;
    py = (h - ph) / 2;
    for (int32_t y = py; y < py + ph; y++)
      for (int32_t x = px; x < px + pw; x++) put(x, y, T_PLAZA);
  }

  int32_t cols = blocks < 1 ? 1 : blocks;
  int32_t rows = blocks - 1 < 2 ? 2 : blocks - 1;
  int32_t cellW = (w - 4) / cols;
  int32_t cellH = (h - 4) / rows;
  int32_t placed = 0;

  for (int32_t cy = 0; cy < rows; cy++) {
    for (int32_t cx = 0; cx < cols; cx++) {
      if (placed >= TOWN_MAX_BUILDINGS) break;
      uint32_t r = mix3(seed, (uint32_t)(cx * 13 + cy), (uint32_t)(placed + 5));
      int32_t bw = 5 + (int32_t)(r % 4u);
      int32_t bh = 4 + (int32_t)((r >> 4) % 3u);
      if (bw > cellW - 3) bw = cellW - 3;
      if (bh > cellH - 3) bh = cellH - 3;
      if (bw < 5 || bh < 4) continue;
      int32_t spanx = cellW - bw - 2; if (spanx < 1) spanx = 1;
      int32_t spany = cellH - bh - 2; if (spany < 1) spany = 1;
      int32_t bx = 2 + cx * cellW + 1 + (int32_t)((r >> 8) % (uint32_t)spanx);
      int32_t by = 2 + cy * cellH + 1 + (int32_t)((r >> 12) % (uint32_t)spany);
      if (bx + bw >= w - 1 || by + bh >= h - 1) continue;
      if (plaza && bx < px + pw + 1 && bx + bw + 1 > px && by < py + ph + 1 &&
          by + bh + 1 > py)
        continue;

      for (int32_t y = by; y < by + bh; y++) {
        for (int32_t x = bx; x < bx + bw; x++) {
          int edge = (x == bx || x == bx + bw - 1 || y == by || y == by + bh - 1);
          put(x, y, edge ? T_WALL : T_INSIDE);
        }
      }
      int32_t dx = bx + bw / 2;
      int32_t dy = by + bh - 1;
      if (dy >= h - 1) dy = by;
      put(dx, dy, T_DOOR);
      g_doorx[placed] = dx;
      g_doory[placed] = dy;
      placed++;
    }
  }
  g_doors = placed;
  return placed;
}

/* ---- the rule ----------------------------------------------------------- */

/* Flood from the gate. `tiles` and `queue` never alias, and saying so lets the
 * head index live in a register through the whole walk. */
static void flood(const uint8_t *restrict tiles, int32_t *restrict queue,
                  uint8_t *restrict seen) {
  for (int32_t i = 0; i < g_w * g_h; i++) seen[i] = 0;
  int32_t head = 0, tail = 0;
  int32_t start = g_gatey * g_w + g_gatex;
  queue[tail++] = start;
  seen[start] = 1;
  const int32_t dx[4] = {1, -1, 0, 0};
  const int32_t dy[4] = {0, 0, 1, -1};
  while (head < tail) {
    int32_t cur = queue[head++];
    int32_t x = cur % g_w, y = cur / g_w;
    for (int32_t k = 0; k < 4; k++) {
      int32_t nx = x + dx[k], ny = y + dy[k];
      if (nx < 0 || ny < 0 || nx >= g_w || ny >= g_h) continue;
      int32_t ni = ny * g_w + nx;
      if (seen[ni]) continue;
      if (!walkable((town_tile)tiles[ni])) continue;
      seen[ni] = 1;
      queue[tail++] = ni;
    }
  }
}

/* How many doors CANNOT be walked to from the gate. Zero, or the plan is not
 * a town — it is a picture of one. */
int32_t town_check(void) {
  if (g_w <= 0 || g_h <= 0) return -1;
  flood(g_tiles, g_queue, g_seen);
  int32_t stranded = 0;
  for (int32_t i = 0; i < g_doors; i++) {
    int32_t idx = g_doory[i] * g_w + g_doorx[i];
    if (!g_seen[idx]) stranded++;
  }
  return stranded;
}

/* ---- reading the plan back ---------------------------------------------- */

int32_t town_tile_at(int32_t x, int32_t y) { return (int32_t)get(x, y); }
int32_t town_doors(void) { return g_doors; }
int32_t town_door_x(int32_t i) { return (i >= 0 && i < g_doors) ? g_doorx[i] : -1; }
int32_t town_door_y(int32_t i) { return (i >= 0 && i < g_doors) ? g_doory[i] : -1; }
int32_t town_gate_x(void) { return g_gatex; }
int32_t town_gate_y(void) { return g_gatey; }

/* How much of the town can actually be walked. A plan whose streets do not
 * connect is a plan with a courtyard nobody can enter. */
int32_t town_walkable_reached(void) {
  if (g_w <= 0) return -1;
  flood(g_tiles, g_queue, g_seen);
  int32_t n = 0;
  for (int32_t i = 0; i < g_w * g_h; i++) n += g_seen[i] ? 1 : 0;
  return n;
}
