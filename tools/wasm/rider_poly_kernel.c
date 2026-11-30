/* rider_poly_kernel.c — additive numbers for the Outer Works.
 *
 * Separate from rider_kernel.c so ABI 78 and the existing harness stay
 * untouched. Freestanding. JS twin: live/src/polyglot.js.
 */

static unsigned int mix(unsigned int seed, int a, int b) {
    unsigned int x = seed
        ^ (unsigned int)(a * 374761393)
        ^ (unsigned int)(b * 668265263);
    x *= 2246822519u;
    x ^= x >> 15;
    x *= 3266489917u;
    x ^= x >> 13;
    return x;
}

unsigned int rp_version(void) { return 2u; }

unsigned int rp_hash(unsigned int seed, int a, int b) {
    return mix(seed, a, b);
}

int rp_feeling(unsigned int seed, int depth) {
    return (int)(mix(seed, depth, 7) % 101u);
}

int rp_vault_permille(unsigned int seed, int depth) {
    int d = (depth < 0) ? 0 : depth;
    (void)seed;
    return 80 + d * 6;
}

int rp_has_vault(unsigned int seed, int depth) {
    int p = rp_vault_permille(seed, depth);
    return ((int)(mix(seed, depth, 11) % 1000u) < p) ? 1 : 0;
}

int rp_unique_slot(unsigned int seed, int plane) {
    return (int)(mix(seed, plane, 13) % 32u);
}

int rp_bond_rank(int turns, int shared_kills) {
    int t = (turns < 0) ? 0 : turns;
    int k = (shared_kills < 0) ? 0 : shared_kills;
    if (t < 20 && k < 3) return 0;
    if (t < 60 && k < 8) return 1;
    if (t < 140 && k < 20) return 2;
    return 3;
}

int rp_contract_value(int power, int agenda, int depth, int influence) {
    int d = (depth < 1) ? 1 : depth;
    int p = (power < 0) ? 0 : power;
    int inf = (influence < 0) ? 0 : influence;
    (void)agenda;
    return 20 + p / 4 + d * 3 + inf / 2;
}

int rp_artifact_tier(unsigned int seed, int depth) {
    int d = (depth < 1) ? 1 : depth;
    return 1 + (int)(mix(seed, d, 17) % 3u);
}

int rp_influence_shock(int depth) {
    int d = (depth < 1) ? 1 : depth;
    return 8 + d * 2;
}

int rp_feed_pomp(int enthusiasm, int omni_n) {
    if (enthusiasm <= 0) return 0;
    int g = (enthusiasm >= 19) ? 3 : (enthusiasm >= 11) ? 2 : 1;
    if (omni_n >= 3) {
        g += 1;
        if (g > 3) g = 3;
    }
    return g;
}

int rp_look_range(int farsight, int keen, int hawkeye, int nightowl, int kit_look, int kit_light) {
    int n = 6;
    if (farsight > 0) n += 5;
    if (keen > 0) n += 2;
    if (hawkeye > 0) n += 3;
    if (nightowl > 0) n += 1;
    n += kit_look;
    if (kit_light > 0) n += 1;
    return n;
}

int rp_enthuse_dmg(int base, int has_enthusiasm, int omni_n) {
    int d = (base < 1) ? 1 : base;
    if (has_enthusiasm > 0) d = (d * 14 + 5) / 10;
    if (omni_n > 0) d += omni_n;
    return (d < 1) ? 1 : d;
}

int rp_enthuse_scale(int base) {
    int d = (base < 1) ? 1 : base;
    return (d * 14 + 5) / 10;
}

/* =========================================================================
   THE PASS — v4.10. The Lists, resolved in integers.

   WHY THIS IS IN C (the technique citation)
   -------------------------------------------------------------------------
   The job map gives C "new integers: feeling, chances, ranks, contract
   values", and a joust is nothing else. Every question the Lists asks is a
   percentage out of a hundred computed from three or four small signed
   numbers, and the answer must be IDENTICAL in three places that will never
   run at the same time: `live/src/duel.js` when the module is late,
   `rust/src/lists.rs` where the typestate proves a blow cannot land outside a
   pass, and this file when the page has loaded. Three implementations of one
   arithmetic is exactly what a freestanding C kernel is for — no allocation,
   no libm, no floats, and therefore no way for the three to disagree by a
   rounding.

   THE ARCANA LATTICE is passed in as an EDGE (+1, 0, -1) rather than as two
   arcana, deliberately. The lattice itself is a rule about the world and
   belongs in one place; what the pass needs to know is only whether the
   ground is with you, against you, or neither. `rp_arcana_edge` is offered
   below for callers that would rather ask than decide.
   ========================================================================= */

/* ember > verdure > rime > ember; umbra and aether are an OPPOSED PAIR and
   each beats the other. 0=ember 1=verdure 2=rime 3=umbra 4=aether. */
int rp_arcana_edge(int mine, int theirs) {
    if (mine == 0 && theirs == 1) return 1;
    if (mine == 1 && theirs == 2) return 1;
    if (mine == 2 && theirs == 0) return 1;
    if (mine == 3 && theirs == 4) return 1;
    if (mine == 4 && theirs == 3) return 1;
    if (mine == 5 && theirs == 6) return 1; /* V1181_FARTHER brine > silt */
    if (mine == 6 && theirs == 7) return 1;
    if (mine == 7 && theirs == 5) return 1;
    if (mine == 8 && theirs == 9) return 1;
    if (mine == 9 && theirs == 8) return 1;
    if (theirs == 0 && mine == 1) return -1;
    if (theirs == 1 && mine == 2) return -1;
    if (theirs == 2 && mine == 0) return -1;
    if (theirs == 3 && mine == 4) return -1;
    if (theirs == 4 && mine == 3) return -1;
    if (theirs == 5 && mine == 6) return -1; /* V1181_FARTHER */
    if (theirs == 6 && mine == 7) return -1;
    if (theirs == 7 && mine == 5) return -1;
    if (theirs == 8 && mine == 9) return -1;
    if (theirs == 9 && mine == 8) return -1;
    return 0;
}

/* Does the blow land? Out of 100, clamped to 5..95 so nothing is ever certain
   in either direction — a duel with a sure thing in it is a cutscene. */
int rp_pass_chance(int skill, int difficulty, int edge, int winded) {
    int c = 50 + skill - difficulty + edge * 15;
    if (winded) c -= 15;
    if (c < 5) c = 5;
    if (c > 95) c = 95;
    return c;
}

/* Does a landed blow put them on the ground? Seat against the aim. A negative
   result means "never", and is returned as 0 rather than as a negative that a
   caller might compare against a roll. */
int rp_topple_chance(int base, int seat) {
    int c = base - (seat >> 2);
    return (c < 0) ? 0 : c;
}

/* What a pass is worth to the winner, before fouls. Unhorsing beats any blow,
   which is the reason a rider goes for the helm despite missing most of the
   time. */
int rp_pass_worth(int aim_worth, int landed, int unhorsed, int foul) {
    if (foul) return -2;
    if (!landed) return unhorsed ? 5 : 0;
    return aim_worth + (unhorsed ? 5 : 0);
}

/* The settlement, judged at the END: the stake by the verdict, less three a
   foul. Fouls are counted here and not in the pass because a foul is judged
   by the marshal afterwards, not by the person it was committed against.
   verdict: 1 carried, -1 held, 0 no contest. */
int rp_lists_settlement(int stake, int verdict, int my_fouls, int their_fouls) {
    int base = (verdict > 0) ? stake : (verdict < 0) ? -stake : 0;
    return base - (my_fouls * 3 - their_fouls * 3);
}

/* =========================================================================
   THE CROSSING — v4.10. How many days a border costs.

   Also chances-and-small-integers, and asked once per section crossed rather
   than once per frame, but it belongs beside the pass for the same reason:
   three implementations, one arithmetic, no floats.
   ========================================================================= */
int rp_crossing_days(int biome_cost, int ways, int roads) {
    int d = 1 + (biome_cost < 0 ? 2 : biome_cost);
    /* Several ways across is a better-travelled border; the fourth pass is
       worth a day. Roads already worn take another. */
    if (ways >= 3) d -= 1;
    if (roads > 0) d -= 1;
    return (d < 1) ? 1 : d;
}

/* =========================================================================
   THE FOUR ROADS — v4.70. The succession, in integers.

   WHY THIS IS IN C (the technique citation)
   -------------------------------------------------------------------------
   The job map gives C "new integers: feeling, chances, ranks, contract
   values". A claim to the Imperial Seat is four ranks and a weighing, and it
   is asked for EVERY CLAIMANT ON THE BOARD every time the succession page is
   opened -- twenty-seven houses times four roads, recomputed under a cursor.

   More to the point: the same arithmetic decides whether the PLAYER may press
   and whether a RIVAL presses first, and those two must agree exactly. Two
   implementations of a rank ladder that disagree by one produce a game where
   the Assize hears a claim it also refuses.

   Everything below is integer and clamped 0..100. No floats: a road that
   rounded differently on two machines would seat a different Emperor.
   ========================================================================= */

static int rp__clamp100(int n) {
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
}

/* ELECTION: electors held against the quorum. */
int rp_road_election(int electors, int quorum) {
    if (quorum < 1) quorum = 1;
    if (electors < 0) electors = 0;
    return rp__clamp100((electors * 100) / quorum);
}

/* CONQUEST: ground held against a THIRD of the board. Nobody has ever held
   the multiverse, and a rule demanding it is a road nobody walks. */
int rp_road_conquest(int parcels, int board) {
    if (board < 1) board = 1;
    if (parcels < 0) parcels = 0;
    return rp__clamp100((parcels * 300) / board);
}

/* ACCLAMATION: standing abroad, plus deeds people repeat. */
int rp_road_acclamation(int renown, int deeds) {
    if (renown < 0) renown = 0;
    if (deeds < 0) deeds = 0;
    return rp__clamp100(renown / 12 + deeds * 6);
}

/* PRECEDENT: the paper. Patents, wards read, generations entered. */
int rp_road_precedent(int patents, int wards, int generations) {
    if (patents < 0) patents = 0;
    if (wards < 0) wards = 0;
    if (generations < 0) generations = 0;
    return rp__clamp100(patents * 14 + wards * 9 + generations * 11);
}

/* WHAT THE ASSIZE WEIGHS. The best road carries it; the others corroborate at
   a third each -- so a claimant strong on ONE road beats one mediocre on four,
   which is how successions have generally gone. */
int rp_claim_weight(int a, int b, int c, int d) {
    int v[4], i, j, t;
    v[0] = a; v[1] = b; v[2] = c; v[3] = d;
    for (i = 0; i < 3; ++i) {
        for (j = i + 1; j < 4; ++j) {
            if (v[j] > v[i]) { t = v[i]; v[i] = v[j]; v[j] = t; }
        }
    }
    /* (v1+v2+v3)/3 rounded to nearest, to match the JS twin's Math.round. */
    return v[0] + (v[1] + v[2] + v[3] + 1) / 3;
}

/* WHICH PRESS RULE, IF ANY. 0 none, 1 one road at 90, 2 two at 65, 3 all at 45.
   Checked in that order because a stronger claim should report the stronger
   reason for being heard. */
int rp_press_rule(int a, int b, int c, int d) {
    int v[4], i, hi = 0, strong = 0, low = 1;
    v[0] = a; v[1] = b; v[2] = c; v[3] = d;
    for (i = 0; i < 4; ++i) {
        if (v[i] >= 90) hi = 1;
        if (v[i] >= 65) ++strong;
        if (v[i] < 45) low = 0;
    }
    if (hi) return 1;
    if (strong >= 2) return 2;
    if (low) return 3;
    return 0;
}

/* HOW HARD THE COALITION CAN ARGUE against the road actually being walked.
   Permille, so it stays integer: ground taken is easy to point at, paper is
   not. road: 0 election, 1 conquest, 2 acclamation, 3 precedent. */
int rp_coalition_bite(int road, int weight) {
    int per = 1000;
    if (road == 1) per = 1400;
    else if (road == 2) per = 800;
    else if (road == 3) per = 500;
    if (weight < 0) weight = 0;
    return (per * weight + 500) / 1000;
}

/* ==========================================================================
   v4.90 — THE MATCH, THE ANSWERING, AND THE TRICKLE.
   Three systems that landed in the same release and share one property: each
   of them decides something PERMANENT from small integers, and each is read
   in more than one place. A marriage that rounded differently on two machines
   would seat a different Emperor by a different road; a name that scored
   differently would mend a different horse. Integer throughout, and no
   floating point anywhere in this file, for exactly that reason.
   ========================================================================== */

/* HOW BADLY A HOUSE WANTS THE MATCH, 0..100. Twin of marriage.js appetite().
   The strength gap is the term that does the work: a house half again your
   size is doing you a favour and knows it. `beaten` is 1 if you have put
   their champion on the sand, which is how a defeat stops being a defeat. */
int rp_match_appetite(int rung, int retinue, int renown,
                      int my_power, int their_power,
                      int beaten, int favour, int pact) {
    int n = 18, gap;
    int t;
    t = rung * 7;      if (t > 28) t = 28;  n += t;
    t = retinue / 3;   if (t > 20) t = 20;  n += t;
    t = renown / 8;    if (t > 14) t = 14;  n += t;
    if (beaten) n += 18;
    t = favour;        if (t > 10) t = 10;  if (t > 0) n += t;
    gap = their_power - my_power;
    if (gap > 0) { t = gap / 2; if (t > 40) t = 40; n -= t; }
    if (pact) n += 6;
    if (n < 0) n = 0;
    if (n > 100) n = 100;
    return n;
}

/* Will they have you? The threshold lives in one place. */
int rp_match_consents(int appetite) { return appetite >= 55 ? 1 : 0; }

/* PARCELS IN THE DOWRY, off the house's own strength. Never more than four,
   because a marriage may not hand over a board. */
int rp_dowry_parcels(int power) {
    int n = power / 9;
    if (n < 0) n = 0;
    if (n > 4) n = 4;
    return n;
}

/* CHILDREN A HOUSE SENDS. Three bands, and a house too small sends none. */
int rp_dowry_children(int power) {
    if (power >= 24) return 3;
    if (power >= 14) return 2;
    if (power >= 8)  return 1;
    return 0;
}

/* HOW FAR THE MATCH LIFTS YOU, before the ladder is consulted. Capped at two;
   the ceiling is the Assize, never the Seat. `ceiling` is passed rather than
   baked so the rung table stays in one language. */
int rp_match_lift(int from, int parcels, int ceiling) {
    int want = parcels > 0 ? (parcels / 2) + 1 : 0;
    int raw = want > 2 ? 2 : want;
    int to = from + raw;
    if (to > ceiling) to = ceiling;
    if (to < from) to = from;
    return to - from;
}

/* WHAT THE BOARD MAKES OF IT. Everybody can see the land came with a wife. */
int rp_match_borrowed(int parcels) { return 4 + parcels * 3; }

/* ONE FACULTY OF A NAME, in whole points: esteem x weight / 16. Twin of
   answering.js answeringOf(). Rounds half away from zero so a negative
   standing (a name a rival spat at you) rounds the same way a positive one
   does — a bias here would make an insult cheaper than it should be. */
int rp_answering(int esteem, int weight) {
    int num = esteem * weight;
    if (num >= 0) return (num + 8) / 16;
    return -(((-num) + 8) / 16);
}

/* THE CHANCE SHE COMES BACK, per hundred. Zero for a nameless mount, which is
   the whole contrast the naming system is built on. */
int rp_homing(int homing_points) {
    int c;
    if (homing_points <= 0) return 0;
    c = 12 + homing_points * 7;
    return c > 45 ? 45 : c;
}

/* WHAT A RETAINER'S SURPLUS IS WORTH TO HIM. Six-tenths, and the missing
   four-tenths is the whole trade the trickle offers. */
int rp_trickle_purse(int gross) {
    if (gross <= 0) return 0;
    return (gross * 6) / 10;
}

/* THE RIDING'S SHARE OF A CACHE, 5..10 per cent by how many ride with you. */
int rp_tithe(int gross, int heads) {
    int pct, cut;
    if (gross <= 0 || heads <= 0) return 0;
    if (heads > 9) heads = 9;
    pct = 5 + ((heads * 5) + 4) / 9;
    if (pct > 10) pct = 10;
    cut = (gross * pct) / 100;
    return cut < 1 ? 1 : cut;
}

/* WEIGHT OF RETINUE. Sublinear in headcount, and breadth pays — ten spearmen
   is a mob and four professions is a company. Integer square root, because
   this is read on the same frame as the HUD. */
int rp_retinue_weight(int men, int officers, int professions) {
    int r = 0, x = men;
    if (men < 0) men = 0;
    while ((r + 1) * (r + 1) <= x) ++r;
    /* round the root rather than truncating, so 8 men read as 3 and not 2 */
    if ((r + 1) * (r + 1) - x < x - r * r) ++r;
    return r * 4 + officers * 3 + professions * 2;
}

/* ==========================================================================
   v5.40 - THE SHAPING, AND THE LADDER'S FIRST RUNGS.
   Both decide something a player argues with: how long a man stays a hare,
   and whether the ascent will admit them. Integer, so two machines cannot
   disagree about either.
   ========================================================================== */

/* HOW LONG A SHAPE HOLDS, in turns. Longer for a smaller shape, because the
   small ones are the safe ones and the tier-2 beasts are the loud mistake. */
int rp_shape_turns(int tier, int turn) {
    int base = 40 - tier * 8;
    if (base < 12) base = 12;
    return base + (turn & 31);
}

/* WHICH SHAPE A WAND REACHES. `downward` wands stop at tier 0. Returns the
   index into the shape table, so the table can grow without this changing. */
int rp_shape_pick(int seed, int count, int downward, int small_count) {
    int n = downward ? small_count : count;
    if (n <= 0) return 0;
    if (seed < 0) seed = -seed;
    return seed % n;
}

/* WHAT A SHAPE COSTS A TRADE. A beast keeps its head and loses its hands, so
   a job that needs hands is hit and a job that needs teeth is not. Permille
   of the retainer's usefulness, for the pane to report honestly. */
int rp_shape_fitness(int tier, int needs_hands) {
    int per = 400 + tier * 250;      /* a bigger beast is a better beast */
    if (needs_hands) per -= 300;     /* and a worse clerk */
    if (per < 50) per = 50;
    if (per > 1000) per = 1000;
    return per;
}

/* THE EARLY LADDER, as one integer. 0 rider, 1 retained, 2 seated, 3 housed.
   The twin of `ascent.js detectRung` for the rungs a new player is actually
   on; the upper two need `ascent.power` and stay in JS with the board. */
int rp_early_rung(int chose_follower, int holdings, int clients) {
    if (holdings >= 2) return 3;
    if (holdings >= 1 || clients >= 1) return 2;
    if (chose_follower) return 1;
    return 0;
}

/* =========================================================================
   IN PLAY - v11.90 (V1190_IN_PLAY). The sixty-six plates, kept.

   live/src/inplay.js keeps what the Cartulary, the Cadastre and the Practicum
   say is in play. polybrag.js is the authority for every number, so nothing
   is restated here: the JS passes the plate's own figures in and this does
   the integer chain, so the order of a subtract and a scale is one function
   in one place for the browser and for the UE5 module alike (the v5.45
   rule: two steps in two engines is how two implementations drift).
   ========================================================================= */

/* Is this turn prime? The Lattice is an Ulam spiral; its diagonals are these. */
int rp_inplay_prime(int n) {
    int i;
    if (n <= 1) return 0;
    if (n <= 3) return 1;
    if (n % 2 == 0 || n % 3 == 0) return 0;
    for (i = 5; i * i <= n; i += 6) {
        if (n % i == 0 || n % (i + 2) == 0) return 0;
    }
    return 1;
}

/* A blow struck on a prime turn, by the plate's permille (1200). Rounds half up. */
int rp_inplay_lattice(int dmg, int turn, int permille) {
    if (!rp_inplay_prime(turn)) return dmg;
    return (dmg * permille + 500) / 1000;
}

/* The Matchup drill over the kernel's own advantage: dmg * num / den, never under 1. */
int rp_inplay_scale(int dmg, int num, int den) {
    int d;
    if (den <= 0) return dmg;
    d = (dmg * num) / den;
    return (d < 1) ? 1 : d;
}

/* What is left of a blow after what TURNS it: a grant of arms, the threat
   map, the shell's attunement (keep_permille, 1000 when the blow has no
   arcana), the plating study. Each is 0 when it does not apply. A blow that
   landed never falls under 1 here; the rime barrier and the descent's shield
   are state and stay with the rider in JS. */
int rp_inplay_ward(int dmg, int arms_ac, int threat_ac, int keep_permille, int plating) {
    int d = dmg, r;
    if (d <= 0) return d;
    if (arms_ac > 0 && d > 1) { d -= arms_ac; if (d < 1) d = 1; }
    if (threat_ac > 0 && d > 1) { d -= threat_ac; if (d < 1) d = 1; }
    if (keep_permille < 1000 && d > 1) {
        r = (d * keep_permille + 500) / 1000;
        if (r < 1) r = 1;
        if (r < d) d = r;
    }
    if (plating > 0 && d > 1) { d -= plating; if (d < 1) d = 1; }
    return d;
}

/* A turn on ice with the sheet filed: keep_permille (750) of the speed carried, never under 1. */
int rp_inplay_ice_turn(int speed, int keep_permille) {
    int s = (speed * keep_permille) / 1000;
    return (s < 1) ? 1 : s;
}
