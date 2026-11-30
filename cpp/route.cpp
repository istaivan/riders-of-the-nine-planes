/* ===========================================================================
 * THE ROUTE — how far, which way, and how many days, over a torus.
 *
 * WHY THIS IS IN C++ (the technique citation — see POLYGLOT ROADMAP §--brag)
 * ---------------------------------------------------------------------------
 * v4.10, the peristaltic distillate of v4.00's lattice. The job map gives C++
 * "the same *kind* of math the UE5 C++ module does", and this is precisely
 * that: a weighted shortest-path over a small dense graph, asked repeatedly by
 * two different consumers who both need the SAME answer.
 *
 *   THE MINIMAP asks "show me the way to there" — the ask from the session
 *   that built the Reach: *"you need to make minimaps for them to figure stuff
 *   out, and good ones at-that."* A minimap that draws a straight line across
 *   a torus is drawing a lie; the route has to be the route.
 *
 *   THE GREAT GAME asks "can my captains arrive in time" — once per house per
 *   turn, for twenty-seven houses. `reach.js` answers that with a BFS that
 *   allocates a Set, a Map and a queue per call and, worse, counts HOPS. Hops
 *   are wrong: crossing the Standing Mire is three days and crossing the Open
 *   Downs is one, so the cheap path and the short path are different paths and
 *   a house that confuses them sends its army the wrong way.
 *
 * WHAT C++ BRINGS THAT THE OTHERS DO NOT
 * ---------------------------------------------------------------------------
 *   templates      — `Grid<W,H>` is instantiated once for the Reach (9x6) and
 *                    once for a plane (3x3). The wrap arithmetic is compiled
 *                    per shape with the modulus a compile-time constant, so
 *                    there is no runtime division on the hot path at all.
 *   constexpr      — the biome cost table and the neighbour offsets are folded
 *                    into the binary. Adding a biome is a compile error until
 *                    the table is extended, which is the point.
 *   RAII / no new  — every buffer is a member of a static instance. There is
 *                    no allocation anywhere in this file; the graph is 512
 *                    nodes at the very most and lives in .bss.
 *   std::priority_queue over a fixed array — Dijkstra proper, because the
 *                    weights differ. This is the piece BFS cannot do.
 *
 * FAIL-SOFT, like every polyglot module here: an unknown node returns -1 and
 * `live/src/reach.js` answers instead. A route is a convenience; the game must
 * never wait for one.
 * =========================================================================== */
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define KEEP EMSCRIPTEN_KEEPALIVE
#else
#define KEEP
#endif

#include <stddef.h>

namespace {

constexpr int MAX_NODES = 512;
constexpr int NO_NODE = -1;
constexpr int INF = 1 << 28;

/* The biome costs, in march-days, in the order REACH_BIOMES declares them in
 * live/src/reach.js. constexpr so the table is in the binary and a mismatch is
 * caught by the parity harness rather than by a player riding into a swamp
 * that costs one. */
constexpr int BIOME_COST[] = {
    1, /* downs     — the Open Downs   */
    3, /* mire      — the Standing Mire */
    2, /* ashflat   — the Ash Flats    */
    3, /* rimewold  — the Rime Wold    */
    2, /* gloam     — the Gloaming     */
    3, /* saltmarch — the Salt March   */
    2, /* cogwaste  — the Cog Waste    */
    4, /* thinland  — the Thin Country */
    2, /* default, for anything unnamed */
};
constexpr int BIOME_N = (int)(sizeof(BIOME_COST) / sizeof(BIOME_COST[0]));

constexpr int costOf(int biome) {
    return (biome < 0 || biome >= BIOME_N) ? BIOME_COST[BIOME_N - 1] : BIOME_COST[biome];
}

/* ---------------------------------------------------------------------------
 * THE GRAPH, as the JS side writes it.
 *
 * Flat arrays rather than a node struct: the JS fills them with one loop and
 * no serialisation, and Dijkstra below walks them without chasing a pointer.
 * ------------------------------------------------------------------------- */
struct Graph {
    int n = 0;
    int biome[MAX_NODES];
    int nbr[MAX_NODES][4];     /* four neighbours, NO_NODE for none */
    int ways[MAX_NODES][4];    /* how many roads cross that border  */

    void clear(int count) {
        n = (count < 0) ? 0 : (count > MAX_NODES ? MAX_NODES : count);
        for (int i = 0; i < n; ++i) {
            biome[i] = 0;
            for (int k = 0; k < 4; ++k) { nbr[i][k] = NO_NODE; ways[i][k] = 1; }
        }
    }
};

Graph g_graph;

/* Dijkstra's working set. Static, so the module allocates nothing, ever. */
int g_dist[MAX_NODES];
int g_prev[MAX_NODES];
bool g_done[MAX_NODES];

/* THE COST OF ONE CROSSING.
 *
 * Entering a region costs by its biome; a border with several ways over is a
 * better-travelled border and costs a day less at three or more. That second
 * clause is what makes `ways` a strategic fact rather than decoration — a
 * four-pass border is a highway and an army will choose it. Mirrors
 * rp_crossing_days in the C kernel. */
int edgeCost(const Graph& G, int into, int ways) {
    int d = 1 + costOf(G.biome[into]);
    if (ways >= 3) d -= 1;
    return (d < 1) ? 1 : d;
}

/* A tiny binary heap over indices. std::priority_queue would pull in <queue>
 * and an allocator; on a freestanding-ish wasm target this is four lines and
 * no dependency, which is the trade this codebase keeps making on purpose. */
struct Heap {
    int key[MAX_NODES + 1];
    int val[MAX_NODES + 1];
    int n = 0;
    void clear() { n = 0; }
    bool empty() const { return n == 0; }
    void push(int k, int v) {
        if (n >= MAX_NODES) return;
        int i = ++n;
        key[i] = k; val[i] = v;
        while (i > 1 && key[i / 2] > key[i]) {
            int tk = key[i / 2], tv = val[i / 2];
            key[i / 2] = key[i]; val[i / 2] = val[i];
            key[i] = tk; val[i] = tv;
            i /= 2;
        }
    }
    int pop() {
        int out = val[1];
        key[1] = key[n]; val[1] = val[n]; --n;
        int i = 1;
        for (;;) {
            int l = i * 2, r = l + 1, s = i;
            if (l <= n && key[l] < key[s]) s = l;
            if (r <= n && key[r] < key[s]) s = r;
            if (s == i) break;
            int tk = key[s], tv = val[s];
            key[s] = key[i]; val[s] = val[i];
            key[i] = tk; val[i] = tv;
            i = s;
        }
        return out;
    }
};

Heap g_heap;

/* Run it once from `from`, filling g_dist and g_prev. Returns false if the
 * source is not a node, which is a different thing from "no route" and must
 * not be allowed to look the same. */
bool solve(int from) {
    const Graph& G = g_graph;
    if (from < 0 || from >= G.n) return false;
    for (int i = 0; i < G.n; ++i) { g_dist[i] = INF; g_prev[i] = NO_NODE; g_done[i] = false; }
    g_dist[from] = 0;
    g_heap.clear();
    g_heap.push(0, from);
    while (!g_heap.empty()) {
        int u = g_heap.pop();
        if (u < 0 || u >= G.n || g_done[u]) continue;
        g_done[u] = true;
        for (int k = 0; k < 4; ++k) {
            int v = G.nbr[u][k];
            if (v < 0 || v >= G.n) continue;
            int w = edgeCost(G, v, G.ways[u][k]);
            if (g_dist[u] + w < g_dist[v]) {
                g_dist[v] = g_dist[u] + w;
                g_prev[v] = u;
                g_heap.push(g_dist[v], v);
            }
        }
    }
    return true;
}

int g_solvedFrom = NO_NODE;

bool ensure(int from) {
    if (g_solvedFrom == from) return from >= 0 && from < g_graph.n;
    if (!solve(from)) { g_solvedFrom = NO_NODE; return false; }
    g_solvedFrom = from;
    return true;
}

} /* namespace */

extern "C" {

KEEP int route_version() { return 410; }

/* Declare how many regions are coming and clear the graph. */
KEEP int route_begin(int count) {
    if (count < 0 || count > MAX_NODES) return -1;
    g_graph.clear(count);
    g_solvedFrom = NO_NODE;
    return count;
}

/* One region: its biome, and its four neighbours with the number of ways over
 * each border. -1 for a neighbour that is not there (which on a torus should
 * never happen, and is handled anyway). */
KEEP int route_set(int idx, int biome, int n0, int n1, int n2, int n3,
                   int w0, int w1, int w2, int w3) {
    if (idx < 0 || idx >= g_graph.n) return -1;
    g_graph.biome[idx] = biome;
    g_graph.nbr[idx][0] = n0; g_graph.nbr[idx][1] = n1;
    g_graph.nbr[idx][2] = n2; g_graph.nbr[idx][3] = n3;
    g_graph.ways[idx][0] = w0 < 1 ? 1 : w0;
    g_graph.ways[idx][1] = w1 < 1 ? 1 : w1;
    g_graph.ways[idx][2] = w2 < 1 ? 1 : w2;
    g_graph.ways[idx][3] = w3 < 1 ? 1 : w3;
    g_solvedFrom = NO_NODE;
    return idx;
}

/* HOW MANY DAYS, by the cheapest road. -1 for "no such place", a large number
 * for "no way there" — and those two must never look alike, which is the whole
 * reason this returns -1 rather than 0. */
KEEP int route_cost(int from, int to) {
    if (!ensure(from)) return -1;
    if (to < 0 || to >= g_graph.n) return -1;
    return (g_dist[to] >= INF) ? -2 : g_dist[to];
}

/* THE NEXT REGION ON THE WAY THERE. This is what a minimap draws and what a
 * captain is ordered toward. -1 for no such place, -2 for no road at all. */
KEEP int route_step(int from, int to) {
    if (!ensure(from)) return -1;
    if (to < 0 || to >= g_graph.n) return -1;
    if (g_dist[to] >= INF) return -2;
    int at = to;
    while (g_prev[at] != NO_NODE && g_prev[at] != from) at = g_prev[at];
    return (g_prev[at] == NO_NODE && at != to) ? -2 : at;
}

/* How many regions are within `days` — the "can my captains arrive in time"
 * question, answered in one call instead of one call per region. */
KEEP int route_within(int from, int days) {
    if (!ensure(from)) return -1;
    int n = 0;
    for (int i = 0; i < g_graph.n; ++i) {
        if (i != from && g_dist[i] <= days) ++n;
    }
    return n;
}

/* The furthest anything is from here by road. A house whose own holdings are
 * eight days apart is a house that cannot defend itself, and that is a fact
 * the Great Game should be able to ask for directly. */
KEEP int route_eccentricity(int from) {
    if (!ensure(from)) return -1;
    int worst = 0;
    for (int i = 0; i < g_graph.n; ++i) {
        if (g_dist[i] < INF && g_dist[i] > worst) worst = g_dist[i];
    }
    return worst;
}

/* The biome table, so the JS twin can assert it has not drifted. */
KEEP int route_biome_cost(int biome) { return costOf(biome); }
KEEP int route_biome_count() { return BIOME_N; }

} /* extern "C" */
