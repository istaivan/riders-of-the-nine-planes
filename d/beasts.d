/**
 * THE SECOND BESTIARY — D holds the counts.
 *
 * Twin of live/src/beasts.js. JS authors the jokes. D proves four veins,
 * none thin. Same job as jests.d for the kitchen ordinance.
 */
module beasts;

@nogc nothrow @safe:

enum int BEAST_COUNT = 218;
enum int BEAST_ASSAY = 25;
enum int BEAST_MARCH = 27;
enum int BEAST_FOLIO = 37;
enum int BEAST_ZINE  = 27;
enum int BEAST_DELVE = 102;
enum int BEAST_VEIN_FLOOR = 20;

static assert(BEAST_ASSAY + BEAST_MARCH + BEAST_FOLIO + BEAST_ZINE + BEAST_DELVE == BEAST_COUNT,
    "the veins do not add to the second bestiary");
static assert(BEAST_ASSAY >= BEAST_VEIN_FLOOR, "assay vein too thin");
static assert(BEAST_MARCH >= BEAST_VEIN_FLOOR, "march vein too thin");
static assert(BEAST_FOLIO >= BEAST_VEIN_FLOOR, "folio vein too thin");
static assert(BEAST_ZINE  >= BEAST_VEIN_FLOOR, "zine vein too thin");
static assert(BEAST_DELVE >= BEAST_VEIN_FLOOR, "delve vein too thin");
static assert(BEAST_COUNT >= 80, "the second bestiary is not a bestiary yet");

extern (C):

export int beast_count() { return BEAST_COUNT; }
export int beast_assay() { return BEAST_ASSAY; }
export int beast_march() { return BEAST_MARCH; }
export int beast_folio() { return BEAST_FOLIO; }
export int beast_zine()  { return BEAST_ZINE; }
export int beast_delve() { return BEAST_DELVE; }
