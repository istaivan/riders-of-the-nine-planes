/* Great Game contract / alliance / betrayal math.
 * Compiled by emcc into the itch zip. JS twin: live/src/polyglot.js.
 * UE5 keeps its own C++ module; this is the web-side counterpart.
 */
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define KEEP EMSCRIPTEN_KEEPALIVE
#else
#define KEEP
#endif

extern "C" {

KEEP int contract_value(int power, int agenda, int depth, int influence) {
    int d = (depth < 1) ? 1 : depth;
    int p = (power < 0) ? 0 : power;
    int inf = (influence < 0) ? 0 : influence;
    int bias = (agenda == 3) ? 8 : (agenda == 1) ? 4 : 0; /* war / hoard */
    return 20 + p / 4 + d * 3 + inf / 2 + bias;
}

KEEP int alliance_score(int power, int other_power, int rivalry) {
    int a = (power < 0) ? 0 : power;
    int b = (other_power < 0) ? 0 : other_power;
    int r = (rivalry < 0) ? 0 : rivalry;
    int s = (a + b) / 3 - r;
    return (s < 0) ? 0 : s;
}

KEEP int betrayal_score(int power, int other_power, int rivalry) {
    int a = (power < 0) ? 0 : power;
    int b = (other_power < 0) ? 0 : other_power;
    int r = (rivalry < 0) ? 0 : rivalry;
    int s = r + (a - b) / 2;
    return (s < 0) ? 0 : s;
}

KEEP int influence_shock(int depth) {
    int d = (depth < 1) ? 1 : depth;
    return 8 + d * 2;
}

KEEP int contract_due(int depth, int agenda) {
    int d = (depth < 1) ? 1 : depth;
    return 1 + (d + agenda) % 3;
}

KEEP int feed_pomp(int enthusiasm, int omni_n) {
    if (enthusiasm <= 0) return 0;
    int g = (enthusiasm >= 19) ? 3 : (enthusiasm >= 11) ? 2 : 1;
    if (omni_n >= 3) {
        g += 1;
        if (g > 3) g = 3;
    }
    return g;
}

/* Math.round(base * 1.4) + omni. Identical to game.js damageEnemy. */
KEEP int enthuse_dmg(int base, int has_enthusiasm, int omni_n) {
    int d = (base < 1) ? 1 : base;
    if (has_enthusiasm > 0) d = (d * 14 + 5) / 10;
    if (omni_n > 0) d += omni_n;
    return (d < 1) ? 1 : d;
}

KEEP int enthuse_scale(int base) {
    int d = (base < 1) ? 1 : base;
    return (d * 14 + 5) / 10;
}

} // extern "C"
