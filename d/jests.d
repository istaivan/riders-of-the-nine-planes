/**
 * THE KITCHEN ORDINANCE — D holds the counts.
 *
 * WHY THIS IS IN D
 * ==========================================================================
 * JS authors the jokes. D proves the drawer is a drawer: four veins, each
 * thick enough, no short catalog. CTFE + static assert, same job armoury.d
 * does for the generated corpus.
 *
 *   `enum`          the numbers are the spec
 *   `static assert` a thin vein is a failed build
 *   `extern (C)`    wasm can answer how many jokes the slate keeps
 *
 * Twin of live/src/jests.js JEST_COUNT / jestsForVein. A sitting that
 * adds a jest and does not bump these numbers is the suspicious one.
 */
module jests;

@nogc nothrow @safe:

enum int JEST_COUNT = 228;
enum int JEST_ASSAY = 25;
enum int JEST_MARCH = 29;
enum int JEST_FOLIO = 31;
enum int JEST_ZINE  = 25;
enum int JEST_DELVE = 118;
enum int JEST_VEIN_FLOOR = 20;

static assert(JEST_ASSAY + JEST_MARCH + JEST_FOLIO + JEST_ZINE + JEST_DELVE == JEST_COUNT,
    "the veins do not add to the drawer");
static assert(JEST_ASSAY >= JEST_VEIN_FLOOR, "assay vein too thin");
static assert(JEST_MARCH >= JEST_VEIN_FLOOR, "march vein too thin");
static assert(JEST_FOLIO >= JEST_VEIN_FLOOR, "folio vein too thin");
static assert(JEST_ZINE  >= JEST_VEIN_FLOOR, "zine vein too thin");
static assert(JEST_DELVE >= JEST_VEIN_FLOOR, "delve vein too thin");
static assert(JEST_COUNT >= 80, "the second drawer is not a drawer yet");

extern (C):

export int jest_count() { return JEST_COUNT; }
export int jest_assay() { return JEST_ASSAY; }
export int jest_march() { return JEST_MARCH; }
export int jest_folio() { return JEST_FOLIO; }
export int jest_zine()  { return JEST_ZINE; }
export int jest_delve() { return JEST_DELVE; }
