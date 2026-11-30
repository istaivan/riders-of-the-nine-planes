/* rider_kernel.c — Rider of the Nine Planes: the shared rules kernel (C99).
 *
 * ONE home for the numbers that decide what a charge is worth. The browser
 * build calls it through WebAssembly; the UE5 build compiles this same file
 * in-module (ue5/Source/RiderNinePlanes/Private/) and calls it directly. Both
 * paths therefore agree by construction rather than by discipline — which is
 * the whole point of having a kernel at all.
 *
 * Mirrored, function for function, by:
 *   live/src/rider-kernel.js        (the JS twin, used when wasm is absent)
 *   tools/wasm/test_rider_kernel.mjs (asserts twin === wasm, exhaustively)
 *
 * Freestanding: no libm, no stdlib, no allocation. Every function is a pure
 * arithmetic mapping, which is what makes byte-exact parity achievable.
 *
 * Build (browser):  tools/build_wasm.ps1   ->  live/rider_kernel.wasm
 * Build (UE5):      compiled by UnrealBuildTool as part of the module.
 *
 * TECHNIQUE: closed cases — the second ring is five equalities
 * (brine beats silt, silt beats gale, gale beats brine, marrow and gilt
 * beat each other). The pairs below those ids are not rewritten. A
 * cross-ring pair falls through to 0. No modulus folds a new id into the old five.
 */

/* ── arcana identifiers ─────────────────────────────────────────────────────
 * Kept as small integers so the enum crosses the wasm boundary cleanly and
 * matches ERiderArcana in the UE5 header.                                    */
#define RK_ARCANA_NONE     0
#define RK_ARCANA_EMBER    1
#define RK_ARCANA_VERDURE  2
#define RK_ARCANA_RIME     3
#define RK_ARCANA_UMBRA    4
#define RK_ARCANA_AETHER   5
#define RK_ARCANA_BRINE    6 /* V1181_FARTHER */
#define RK_ARCANA_SILT     7
#define RK_ARCANA_GALE     8
#define RK_ARCANA_MARROW   9
#define RK_ARCANA_GILT    10

/* ── gait identifiers ────────────────────────────────────────────────────── */
#define RK_GAIT_EVEN   0
#define RK_GAIT_BURST  1
#define RK_GAIT_SURGE  2
#define RK_GAIT_GRIND  3

/* Kernel ABI version. Bumped whenever a formula below changes meaning, so a
 * stale .wasm next to fresh JS is detectable rather than silently wrong. */
unsigned int rk_version(void) { return 78u; }   /* RULES ABI, not the game version */

/* ═══════════════════════════════════════════════════════════════════════════
 * MOMENTUM — the gait curves.
 *
 * How much speed a consistent stride adds, given the gait and current speed.
 * This is the Fire-Emblem-style "class identity" knob: two mounts with the
 * same ceiling can feel completely different because they approach it
 * differently.
 * ═══════════════════════════════════════════════════════════════════════════ */
int rk_gait_gain(int gait, int momentum) {
    if (momentum < 0) momentum = 0;
    switch (gait) {
        case RK_GAIT_BURST: return (momentum == 0) ? 2 : 1;  /* fast off the mark */
        case RK_GAIT_SURGE: return (momentum >= 2) ? 2 : 1;  /* slow, then huge   */
        case RK_GAIT_GRIND: return 1;                        /* steady            */
        default:            return 1;                        /* even              */
    }
}

/* How much speed is LOST when the heading breaks. Heavy 'grind' mounts shed
 * reluctantly — that reluctance IS their identity. */
int rk_gait_loss(int gait, int momentum) {
    if (momentum < 0) momentum = 0;
    if (gait == RK_GAIT_GRIND) return (momentum < 1) ? momentum : 1;
    return momentum;
}

/* Apply one stride. `same_heading` non-zero means the rider held the line. */
int rk_step_momentum(int gait, int momentum, int mom_max, int same_heading) {
    int next;
    if (momentum < 0) momentum = 0;
    if (mom_max < 1) mom_max = 1;
    if (same_heading) {
        next = momentum + rk_gait_gain(gait, momentum);
    } else {
        int lost = rk_gait_loss(gait, momentum);
        next = momentum - lost;
        if (next < 0) next = 0;
        next += 1;
    }
    if (next > mom_max) next = mom_max;
    return next;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * THE ARCANA TRIANGLE.
 *
 *   EMBER beats VERDURE beats RIME beats EMBER.
 *   UMBRA and AETHER stand outside that ring, in mutual opposition.
 *
 * Returns +1 advantage, -1 disadvantage, 0 neutral.
 * ═══════════════════════════════════════════════════════════════════════════ */
int rk_arcana_match(int attacker, int defender) {
    if (attacker == defender) return 0;
    if (attacker == RK_ARCANA_NONE || defender == RK_ARCANA_NONE) return 0;
    if (attacker == RK_ARCANA_EMBER   && defender == RK_ARCANA_VERDURE) return  1;
    if (attacker == RK_ARCANA_VERDURE && defender == RK_ARCANA_RIME)    return  1;
    if (attacker == RK_ARCANA_RIME    && defender == RK_ARCANA_EMBER)   return  1;
    if (attacker == RK_ARCANA_UMBRA   && defender == RK_ARCANA_AETHER)  return  1;
    if (attacker == RK_ARCANA_AETHER  && defender == RK_ARCANA_UMBRA)   return  1;
    if (attacker == RK_ARCANA_BRINE   && defender == RK_ARCANA_SILT)    return  1; /* V1181_FARTHER */
    if (attacker == RK_ARCANA_SILT    && defender == RK_ARCANA_GALE)    return  1;
    if (attacker == RK_ARCANA_GALE    && defender == RK_ARCANA_BRINE)   return  1;
    if (attacker == RK_ARCANA_MARROW  && defender == RK_ARCANA_GILT)    return  1;
    if (attacker == RK_ARCANA_GILT    && defender == RK_ARCANA_MARROW)  return  1;
    if (defender == RK_ARCANA_EMBER   && attacker == RK_ARCANA_VERDURE) return -1;
    if (defender == RK_ARCANA_VERDURE && attacker == RK_ARCANA_RIME)    return -1;
    if (defender == RK_ARCANA_RIME    && attacker == RK_ARCANA_EMBER)   return -1;
    if (defender == RK_ARCANA_UMBRA   && attacker == RK_ARCANA_AETHER)  return -1;
    if (defender == RK_ARCANA_AETHER  && attacker == RK_ARCANA_UMBRA)   return -1;
    if (defender == RK_ARCANA_BRINE   && attacker == RK_ARCANA_SILT)    return -1; /* V1181_FARTHER */
    if (defender == RK_ARCANA_SILT    && attacker == RK_ARCANA_GALE)    return -1;
    if (defender == RK_ARCANA_GALE    && attacker == RK_ARCANA_BRINE)   return -1;
    if (defender == RK_ARCANA_MARROW  && attacker == RK_ARCANA_GILT)    return -1;
    if (defender == RK_ARCANA_GILT    && attacker == RK_ARCANA_MARROW)  return -1;
    return 0;
}

/* Advantage is +25%, disadvantage -20%, expressed in integer permille so the
 * multiplier itself is exact across every language that calls it. */
unsigned int rk_arcana_permille(int attacker, int defender) {
    int m = rk_arcana_match(attacker, defender);
    if (m > 0) return 1250u;
    if (m < 0) return  800u;
    return 1000u;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * DAMAGE.
 *
 * The single most important number in the game: what a charge is worth.
 * Momentum is the dominant term, spell power the multiplier, and the arcana
 * triangle the modifier. Integer throughout — no float drift between engines.
 * ═══════════════════════════════════════════════════════════════════════════ */
int rk_charge_damage(int momentum, int spell_pow, int attacker_arcana, int defender_arcana) {
    int base, out;
    unsigned int pm;
    if (momentum < 0) momentum = 0;
    if (spell_pow < 0) spell_pow = 0;
    base = 3 + momentum * 2 + spell_pow;
    pm = rk_arcana_permille(attacker_arcana, defender_arcana);
    out = (int)(((long long)base * (long long)pm) / 1000);
    return (out < 1) ? 1 : out;
}

/* A hoof-strike: riding into a foe rather than casting at it. */
int rk_trample_damage(int momentum, int attacker_arcana, int defender_arcana) {
    int base = 3 + (momentum * 4) / 5;
    int out;
    unsigned int pm = rk_arcana_permille(attacker_arcana, defender_arcana);
    out = (int)(((long long)base * (long long)pm) / 1000);
    return (out < 1) ? 1 : out;
}

/* Standing still doubles what you take. That is the whole risk model. */
int rk_incoming_damage(int raw, int momentum) {
    int out = (momentum <= 0) ? raw * 2 : raw;
    return (out < 1) ? 1 : out;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * PROGRESSION.
 * ═══════════════════════════════════════════════════════════════════════════ */

/* XP needed to reach the next level. Gentle early, steeper past level 6. */
int rk_xp_to_next(int level) {
    if (level < 1) level = 1;
    return 12 + (level - 1) * 8 + ((level > 6) ? (level - 6) * (level - 6) * 3 : 0);
}

/* Score for a kill, scaled by the plane's depth and the speed you did it at. */
int rk_kill_score(int enemy_xp, int depth, int momentum) {
    int d = (depth < 1) ? 1 : depth;
    int m = (momentum < 0) ? 0 : momentum;
    return enemy_xp * (10 + d * 4) + m * 6;
}

/* The bonus for clearing a plane outright, and loosening its stanchion. */
int rk_plane_clear_score(int depth, int kills, int grazes) {
    int d = (depth < 1) ? 1 : depth;
    return 100 * d + kills * 12 + grazes * 20;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * WORLD GENERATION CONSTANTS.
 *
 * Shared so a UE5 level built from the bridge data has the same texture as the
 * browser one.
 * ═══════════════════════════════════════════════════════════════════════════ */
unsigned int rk_map_width(void)  { return 128u; }
unsigned int rk_map_height(void) { return 88u; }
/* Fifty-four planes: the Nine, the Outer Eighteen, and the farther twenty-seven. V1181_FARTHER */
unsigned int rk_plane_count(void) { return 54u; }
unsigned int rk_home_plane_count(void) { return 9u; }
unsigned int rk_mount_count(void) { return 96u; }

/* Secret-wall seeding rate, in permille of eligible floor-bordering walls. */
unsigned int rk_secret_permille(void) { return 40u; }   /* 4% */

/* Foe count for a plane: a depth ramp times the plane's own density (permille). */
int rk_enemy_count(int depth, unsigned int density_permille) {
    int base;
    int d = (depth < 0) ? 0 : depth;
    base = 5 + (d * 8) / 5;                 /* 5 + depth*1.6, in integers */
    return (int)(((long long)base * (long long)density_permille + 500) / 1000);
}

/* Enemy stat scaling with depth, in permille (1.0 + depth*0.16). */
unsigned int rk_enemy_scale_permille(int depth) {
    int d = (depth < 0) ? 0 : depth;
    return 1000u + (unsigned int)(d * 160);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * THE SEAL.
 *
 * Nine stanchions. A ward only yields to a rider at or above the threshold
 * speed for that depth — the mechanical statement of the whole macro plot.
 * ═══════════════════════════════════════════════════════════════════════════ */
/* The speed a ward yields to, over all twenty-seven planes.
 *
 * Through the home NINE it climbs gently (2..6) — those wards were driven by
 * people who expected local riders on local horses. Past the Nine it keeps
 * climbing, because the Outer Eighteen were not built with you in mind. */
int rk_ward_threshold(int depth) {
    int d = (depth < 1) ? 1 : (depth > 27 ? 27 : depth);
    if (d <= 9) return 2 + (d - 1) / 2;     /* 2,2,3,3,4,4,5,5,6 */
    return 6 + (d - 9 + 2) / 3;             /* 7,7,8,8,8,9,... up to 12 */
}

int rk_ward_breaks(int depth, int momentum) {
    return (momentum >= rk_ward_threshold(depth)) ? 1 : 0;
}
