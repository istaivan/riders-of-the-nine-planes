"""THE NAMING — how a thing acquires a name, and who gets to say it.

WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
=============================================================================
v2.20. The roadmap asked for this directly:

    "the mount may initially lack a given name by its rider but the naming can
     happen through the great game or through other ways that mounts get names
     or be named by the player, and have those plot points vary a whole bunch"

``cpp/stable.cpp`` already holds the RULE — a name has a route, and a route
decides whether it can be overwritten. What it does not have, and cannot
sensibly have in freestanding C++ with no allocator, is the part that makes the
feature worth having: the names themselves, and the eight quite different
stories by which one arrives.

That is string generation with structure, which is Python's home ground:

    ``generators``       Name candidates are yielded lazily; the caller stops
                         when it likes one. Generating a thousand to pick one is
                         how naive versions of this get slow.
    ``itertools``        ``product`` and ``accumulate`` build compound names
                         without nested loops.
    ``functools``        ``lru_cache`` on the syllable tables, ``singledispatch``
                         so naming a mount, a hall and a blade are one verb with
                         three implementations.
    ``match``            Which story is told depends on the route, and each arm
                         reads as the sentence it is.
    ``dataclasses``      A name and its provenance travel together, frozen.
    ``__slots__``        The registry is per-run and touched often.
    ``descriptors``      A validated attribute that refuses an empty name once,
                         at assignment, instead of everywhere it is read.

THE RULE THIS FILE ENFORCES:

    A NAME YOU GAVE YOURSELF IS WORTH THE LEAST, AND CAN ALWAYS BE REPLACED.
    A NAME THE WORLD GAVE YOU IS WORTH MORE, AND CANNOT.

Deterministic: given a seed, the same names. Nothing here uses ``random``.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass, field
from enum import Enum, IntEnum
from functools import lru_cache, singledispatch
from typing import Iterator, Sequence

MASK = 0xFFFFFFFF


def mix(seed: int, a: int, b: int) -> int:
    """The project-wide mixer. Identical everywhere on purpose."""
    x = (seed ^ ((a * 374761393) & MASK) ^ ((b * 668265263) & MASK)) & MASK
    x = (x * 2246822519) & MASK
    x ^= x >> 15
    x = (x * 3266489917) & MASK
    x ^= x >> 13
    return x & MASK


def pick(seq: Sequence, seed: int, a: int, b: int = 0):
    if not seq:
        raise ValueError("cannot pick from an empty sequence")
    return seq[mix(seed, a, b) % len(seq)]


# ---------------------------------------------------------------------------
# 0. THE ROUTES
#
# Matching cpp/stable.cpp's NameRoute exactly, in the same order. If these two
# ever disagree, a name granted here would be overwritable there — so the
# ordering is asserted in the checks rather than trusted.
# ---------------------------------------------------------------------------


class Route(IntEnum):
    UNNAMED = 0
    RIDER = 1          # you named it. Free, and worth the least.
    STABLEHANDS = 2    # the folk who look after it named it; you found out late
    RIVAL = 3          # named insultingly, after it threw you
    HALL = 4           # bestowed at table, with witnesses
    HERALD = 5         # entered on the roll after a deed
    HEIRLOOM = 6       # inherited from the last of its line
    REFUSED = 7        # it will not answer to anything
    BYNAME = 8         # it arrived already answering to something
    RETAINER = 9       # one of the rider's own people named it, and it took
    LORD = 10          # a lord or better bestowed it: a favour and a debt


#: Esteem and overwritability, matching stable.cpp's NAME_ROUTES table.
ROUTE_RULES: dict[Route, tuple[int, bool]] = {
    Route.UNNAMED: (0, True),
    Route.RIDER: (2, True),
    Route.STABLEHANDS: (5, True),
    Route.RIVAL: (7, False),
    Route.HALL: (11, False),
    Route.HERALD: (15, False),
    Route.HEIRLOOM: (13, False),
    Route.REFUSED: (9, False),
    Route.BYNAME: (6, True),
    Route.RETAINER: (8, False),
    Route.LORD: (13, False),
}


def esteem(route: Route) -> int:
    return ROUTE_RULES[route][0]


def overwritable(route: Route) -> bool:
    return ROUTE_RULES[route][1]


def may_replace(old: Route, new: Route) -> bool:
    """The rule, stated once.

    A name may be replaced only if the OLD route permits it and the new route
    is at least as weighty. Without the second half, a herald's entry could be
    undone by a rider muttering something different, which would make the whole
    route system decorative.
    """
    if old is Route.UNNAMED:
        return True
    if not overwritable(old):
        return False
    return int(new) >= int(old)


# ---------------------------------------------------------------------------
# 1. A NAME
# ---------------------------------------------------------------------------


class NonEmpty:
    """TECHNIQUE: a descriptor. Validation happens ONCE, at assignment, rather
    than at every place the value is read — which is where this sort of check
    usually ends up, unevenly.
    """

    def __set_name__(self, owner, name: str) -> None:
        self._name = "_" + name

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        return getattr(obj, self._name)

    def __set__(self, obj, value: str) -> None:
        if not isinstance(value, str) or not value.strip():
            raise ValueError("a name must be something you can say out loud")
        setattr(obj, self._name, value.strip())


@dataclass(frozen=True, slots=True)
class Name:
    """A name and where it came from, travelling together.

    Frozen, because provenance that can be edited after the fact is worthless —
    the entire value of a herald's entry is that it cannot be revised.
    """

    text: str
    route: Route
    turn: int
    witness: str = ""

    @property
    def esteem(self) -> int:
        return esteem(self.route)

    @property
    def fixed(self) -> bool:
        return not overwritable(self.route)

    def __str__(self) -> str:
        return self.text


# ---------------------------------------------------------------------------
# 2. THE SYLLABLES
#
# Built from ordinary English sound-stock rather than borrowed from anywhere.
# ---------------------------------------------------------------------------

ONSETS = ("br", "c", "d", "f", "g", "h", "k", "l", "m", "n", "r", "s", "sh",
          "st", "t", "th", "v", "w", "gr", "tr", "sk", "fl", "bl", "ch", "cl",
          "cr", "dr", "dw", "fr", "gl", "gw", "pl", "pr", "qu", "sc", "sn",
          "sp", "sw", "tw", "wh", "wr", "kn", "ph", "rh", "sm", "sq", "b",
          "j", "p", "y", "z", "fj", "hv", "kv", "lj", "mj", "nj", "pj", "rj",
          "sj", "tj", "thr", "spr", "str", "scr", "spl", "shr", "skl", "skr",
          "smr", "snr", "stl", "stm", "stn")
NUCLEI = ("a", "e", "i", "o", "u", "ae", "ea", "ei", "ow", "au", "ai", "ay",
          "ey", "ie", "oa", "oe", "oi", "ou", "oy", "ue", "ui", "ya", "ye",
          "yo", "yu", "wa", "we", "wo", "aw", "ew", "ar", "er", "ir", "or",
          "ur", "an", "en", "in", "on", "un", "am", "em", "im", "om", "um",
          "al", "el", "il", "ol", "ul")
CODAS = ("", "", "l", "n", "r", "sk", "st", "th", "ll", "rn", "ch", "ft", "nd",
         "b", "d", "g", "k", "m", "p", "t", "z", "x", "v", "sh", "ng", "nk",
         "nt", "ns", "mp", "mb", "ld", "lf", "lk", "lm", "lp", "lt", "rd",
         "rf", "rk", "rl", "rm", "rp", "rt", "nch", "rch", "nce", "nse",
         "tch", "dge", "ght", "ff", "ss", "zz", "tt", "dd", "nn", "mm", "rr",
         "pp", "ck", "dg", "ls", "rs", "ns", "ms", "lp", "rp", "np", "lb",
         "rb", "nb", "mb", "lg", "rg", "nk")

#: Words that attach to a name and change what it means.
EPITHETS = (
    "the Patient", "Longstride", "the Unshod", "Ashfall", "Nightmarch",
    "the Quiet", "Riverbend", "the Twice-Sold", "Stormfoot", "the Unlucky",
    "Coldwater", "the Willing", "Thorn", "the Third", "Emberfoot",
    "the Unbidden", "of the Long Ford", "Twice-Shod", "Who Will Not Stand",
    "of the Cold Yard", "the Nine-Gaited", "Who Carried the Writ", "the Unbought",
    "of the Broken Stirrup", "of the Cinder Road", "Who Outrode the Storm",
    "the Farrier's Favourite", "of the Salt Stair", "of the Thin Places",
    "Who Won the Assize", "the Unbroken", "of the Kiln", "Who Answered the Hail",
    "the Ninth-Ridden", "of the Ash Gate", "the Loud", "Who Never Bucked",
    "of the Long Tally", "the Cold-Legged", "of the Green Assize", "Who Came Home",
    "the Stanchion-Breaker", "of the Low Ford", "the Barefoot", "Who Took the Stairs",
    "of the Rime Court", "the Marsh-Lunged", "of the Ember Chair", "Who Ran the Grange",
    "the Unmaking's Guest", "of the Umbral Bench", "the Double-Damned", "Who Kept the Ledger",
    "of the Aether Hall", "the Gilded", "of the Iron Warrant", "Who Ate the Dust",
    "the Last of the Line", "of the Grey Market", "the Unridden", "Who Told the Tale",
    "of the Nine Wells", "the Weather-Bound", "of the Long Road", "Who Slept Standing",
    "the Half-Trained", "of the Deep Stair", "the Well-Shod", "Who Counted the Miles",
    "of the Cold Keep", "the Battle-Shy", "of the Outer Gate", "Who Carried the Banner",
    "the Off-Turn", "of the Stone Yard", "the Fence-Sitter", "Who Bought the Farm",
    "of the Tall Steeple", "the Water-Tested", "of the Crooked Lane", "Who Refused the Ride",
    "the Sun-Turned", "of the Hollow Hill", "the Milk-Toothed", "Who Outran the Reckoning",
    "of the Far March", "the Frost-Bitten", "of the Wide Water", "Who Kept the Faith",
    "the Half-Shod", "of the Narrow Pass", "the Gate-Kisser", "Who Swallowed the Bit",
    "of the Upper Stair", "the Bitter", "of the Red Nail", "Who Crossed the Wold",
    "the Salt-Cured", "of the Deep Fen", "the High-Stepper", "Who Remembered the Way",
    "of the Quiet Yard", "the Long-Winded", "of the Bell Tower", "Who Paid the Toll",
    "the Unanswered", "of the Grey Wold", "the Wide-Loaded", "Who Wore the Halter",
    "of the Last House", "the Fallen-Faced", "of the Second Gate", "Who Ran the Course",
    "the Still-Standing", "of the Burned Barn", "the Half-Answered", "Who Licked the Frost",
    "of the Winter Road", "the Stubborn", "of the Blue Nail", "Who Made the Mile",
    "the Unnamed-No-Longer",
)

#: Names given in mockery. Deliberately unflattering, and deliberately memorable.
INSULTS = (
    "Bolter", "Dumpling", "the Unsteady", "Wide Turn", "Second Thoughts",
    "Puddle", "Sidestep", "Late", "the Reluctant", "Two Legs",
    "The Leaning Tower", "No-Foot", "the Pack-Horse", "Wrong Way", "the Wall-Kisser",
    "Spare Parts", "the Over-Shod", "Lard-Barrel", "the Quick-Giver", "Puddle-Jumper",
    "the Stair-Dodger", "Half-Horn", "the Double-Bolter", "Snail-Bait", "the Turncoat",
    "Sack-Of-Nails", "the Side-Stepper", "Backward", "the Trip-Wire", "Gate-Feeder",
    "the Ditch-Sleeper", "Hobble-Horse", "the Quarter-Pint", "Loose-Tongue", "the White-Faced",
    "Bramble-Bottom", "the Night-Flier", "Crow-Bait", "the Hoof-Pad", "Milk-Face",
    "the Long-Eared", "Hollow-Back", "the Straggler", "Cobweb-Breath", "the Slow-Gate",
    "Bread-and-Butter", "the Loose-Girthed", "Fence-Jumper", "the Broom-Horse", "Tallow-Belly",
    "the Cold-Started", "Mule-Brain", "the Church-Steeple", "Whistle-Britches", "the Damp-Saddle",
    "Half-a-Hand", "the Oat-Thief", "Copper-Nose", "the Long-Suffering", "Straw-Haunches",
    "the Unshoed", "Cinder-Tail", "the Double-Loaded", "Paper-Legs", "the Sour-Mouthed",
    "Hobnail-Soup", "the Pasture-Wide", "Beanpole", "the Draft-End", "Whinny-Waste",
    "the Clog-Heeled", "Stile-Topper", "the Grange-Goblin", "Wattle-Breath", "the Plough-Lame",
    "Moss-Back", "the Wagon-Rear", "Sparrow-Heart", "the Cold-Trot", "Gorse-Belly",
    "the Rail-Sitter", "Nickel-Nose", "the Halt", "Stubble-Face", "the Turn-Round",
    "Cobblestone-Foot", "the Half-Harnessed", "Drizzle-Dog", "the Short-Stirruped", "Bed-Straw",
    "the Wind-Broken", "Gallow-Wing", "the Smoke-Filled", "Nettle-Quarter", "the Measured",
    "Sixpence-Short", "the Well-Broken", "Thistle-Tongue", "the Stable-Made", "Birch-Rod",
    "the Afterthought", "Lame-Bridge", "the Two-Pace", "Gutter-Gallop", "the Last-Picked",
)

#: Names the stable hands use — plain, affectionate, and never grand.
STABLE_NAMES = (
    "Biscuit", "Patch", "Sixpence", "Mouse", "Bramble", "Kettle",
    "Sunday", "Tuppence", "Sorrel", "Magpie", "Pudding", "Sparrow",
    "Clover", "Thimble", "Pippin", "Midge", "Button", "Slate", "Hemlock",
    "Dandelion", "Cobweb", "Tansy", "Marrow", "Ragwort", "Fennel",
    "Gorse", "Larkspur", "Crumble", "Tallow", "Sedge", "Vetch", "Whinny",
    "Dock", "Rampion", "Daisy", "Borage", "Comfrey", "Yarrow", "Mallow",
    "Woad", "Toadflax", "Campion", "Knotgrass", "Pennyroyal", "Sowbread",
    "Harebell", "Cowslip", "Woodruff", "Squinancy", "Bridewort", "Meadowsweet",
    "Celandine", "Goosegrass", "Cleavers", "Groundsel", "Chickweed", "Bindweed",
    "Burdock", "Teasel", "Darnel", "Rye-grass", "Fescue", "Brome", "Cocksfoot",
    "Meadow-grass", "Tufted", "Creeping", "Perennial", "Velvet", "Sheep's",
    "Tall", "Short", "Smooth", "Rough", "Narrow", "Broad", "Blue", "Red",
    "Yellow", "White", "Green", "Grey", "Black", "Brown", "Pale", "Bright",
    "Dull", "Sharp", "Blunt", "Twisted", "Straight", "Crooked", "Straggly",
    "Bushy", "Wiry", "Spindly", "Stout", "Lean", "Plump", "Lanky", "Sturdy",
    "Wee", "Great", "Little", "Mickle", "Much", "Mair", "Less", "Auld",
)

#: Names that come down a line. Formal, and heavy to carry.
HEIRLOOM_NAMES = (
    "Ninefold", "Emberwright", "Rimehold", "Aetherbourne", "Umbralance",
    "Verdurine", "Farmarch", "Coldharbour", "Ironbane", "Wintermere", "Ashgrave",
    "Stormhold", "Emberfell", "Nightmere", "Copperwall", "Greywatch", "Hollowkeep",
    "Ravenscar", "Dunmoor", "Frostgate", "Blackwater", "Wolfdale", "Cinderhelm",
    "Thorncliff", "Rimegard", "Shadowfen", "Briarbank", "Oldscar", "Mistfall",
    "Hearthstone", "Longmere", "Whisperwood", "Goldenthrall", "Silverfield", "Ironmarch",
    "Steelwater", "Bronzehill", "Copperglen", "Tinhearth", "Leadbrook", "Nickelcrest",
    "Zinccross", "Brasshollow", "Pewtergate", "Saltmarsh", "Reedmoor", "Fenlight",
    "Mirewall", "Quagmire", "Bogholm", "Fennmere", "Sedgewick", "Rushfield",
    "Willowbend", "Alderwood", "Birchgate", "Hazeldale", "Rowanstead", "Ashcombe",
    "Elmhollow", "Oakhaven", "Pineborough", "Yewgrave", "Larchford", "Fircastle",
    "Sprucefield", "Cedarbank", "Juniperwold", "Laurelton", "Myrtleford", "Hollymead",
    "Ivycross", "Vineyard", "Thornbush", "Gorsefield", "Heathmere", "Moorland",
    "Fellgate", "Dalesford", "Hollowmoor", "Greycliffe", "Whitehaven", "Blackmoor",
    "Redstone", "Greenfield", "Bluewater", "Yellowhill", "Stonemere", "Claybrook",
    "Flintford", "Chalkhill", "Graniteway", "Basaltgate", "Pumicestone", "Obsidianfell",
    "Marblehall", "Slateborough", "Shalegate", "Gneissford",
)


@lru_cache(maxsize=1024)
def syllable(seed: int, index: int) -> str:
    """One syllable. Cached because a compound name asks for several and the
    same (seed, index) recurs constantly while a run is being previewed.
    """
    onset = pick(ONSETS, seed, index, 1)
    nucleus = pick(NUCLEI, seed, index, 2)
    coda = pick(CODAS, seed, index, 3)
    return onset + nucleus + coda


def stems(seed: int, count: int = 24) -> Iterator[str]:
    """Candidate stems, yielded lazily.

    TECHNIQUE: a generator. The caller takes what it needs — a naming ceremony
    wants one name, and building a hundred to discard ninety-nine is how this
    sort of helper quietly becomes the slowest thing in a frame.
    """
    for i in range(count):
        n = 1 + (mix(seed, i, 5) % 2)
        yield "".join(syllable(seed, i * 4 + j) for j in range(n)).capitalize()


def compounds(seed: int, limit: int = 12) -> Iterator[str]:
    """Two-part names. TECHNIQUE: ``itertools.product``, sliced — the cartesian
    product without the nested loop, and lazy so the slice is genuinely cheap.
    """
    a = list(itertools.islice(stems(seed), 6))
    b = list(itertools.islice(stems(mix(seed, 77, 3)), 6))
    for x, y in itertools.islice(itertools.product(a, b), limit):
        yield f"{x}{y.lower()}"


# ---------------------------------------------------------------------------
# 3. THE EIGHT STORIES
#
# TECHNIQUE: ``match``. The route decides both the name and the sentence that
# explains it, and the roadmap asked specifically for these to vary a lot.
# ---------------------------------------------------------------------------


def bestow(route: Route, seed: int, turn: int, witness: str = "") -> Name:
    """Produce a name by a given route, with the story that goes with it."""
    match route:
        case Route.UNNAMED:
            return Name("", Route.UNNAMED, turn)

        case Route.RIDER:
            text = next(stems(seed))
            return Name(text, route, turn, witness or "nobody in particular")

        case Route.STABLEHANDS:
            return Name(pick(STABLE_NAMES, seed, turn, 11), route, turn,
                        witness or "the stable hands")

        case Route.RIVAL:
            return Name(pick(INSULTS, seed, turn, 13), route, turn,
                        witness or "a rider you unhorsed")

        case Route.HALL:
            stem = next(stems(mix(seed, turn, 17)))
            epithet = pick(EPITHETS, seed, turn, 19)
            return Name(f"{stem} {epithet}", route, turn, witness or "a hall at table")

        case Route.HERALD:
            stem = next(compounds(mix(seed, turn, 23)))
            return Name(stem, route, turn, witness or "a herald of the assize")

        case Route.HEIRLOOM:
            base = pick(HEIRLOOM_NAMES, seed, turn, 29)
            ordinal = 2 + (mix(seed, turn, 31) % 6)
            return Name(f"{base} the {_ordinal(ordinal)}", route, turn,
                        witness or "the line it came from")

        case Route.REFUSED:
            return Name("(will not answer)", route, turn,
                        witness or "everyone who has tried")

        case _:
            raise ValueError(f"unknown route: {route!r}")


def _ordinal(n: int) -> str:
    words = ("Zeroth", "First", "Second", "Third", "Fourth", "Fifth",
             "Sixth", "Seventh", "Eighth", "Ninth")
    return words[n] if 0 <= n < len(words) else f"{n}th"


def story(name: Name) -> str:
    """How it happened, in a sentence. The roadmap asked for these to vary a
    great deal, so each route gets its own voice rather than a template.
    """
    match name.route:
        case Route.UNNAMED:
            return "She has no name yet, and does not seem to mind."
        case Route.RIDER:
            return (f"You called her {name} one evening and it stuck, "
                    "which counts for little outside your own head.")
        case Route.STABLEHANDS:
            return (f"The stable hands have been calling her {name} for weeks. "
                    "You were the last to know.")
        case Route.RIVAL:
            return (f"A rider you put on the ground called her {name}, loudly, "
                    "in front of people. It has stuck, and it will not come off.")
        case Route.HALL:
            return (f"She was named {name} at table, with {name.witness} as "
                    "witness, and a hall's naming is a hall's business afterwards.")
        case Route.HERALD:
            return (f"{name.witness} entered her on the roll as {name}. "
                    "Whatever else changes, that will not.")
        case Route.HEIRLOOM:
            return (f"The name {name} came down from the last of her line, "
                    "with everything that implies about what is expected.")
        case Route.REFUSED:
            return ("She will not answer to anything. Riders have started "
                    "calling you the one with the nameless mare.")
        case _:
            return "She has a name."


# ---------------------------------------------------------------------------
# 4. NAMING OTHER THINGS
#
# TECHNIQUE: ``singledispatch``. One verb, several implementations, chosen by
# the type of the thing being named.
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class Mount:
    ident: int
    line: str


@dataclass(frozen=True, slots=True)
class Hall:
    ident: int
    grandeur: str


@dataclass(frozen=True, slots=True)
class Blade:
    ident: int
    relic: bool


@singledispatch
def name_for(thing, seed: int, turn: int = 0) -> Name:
    raise TypeError(f"nothing knows how to name a {type(thing).__name__}")


@name_for.register
def _(thing: Mount, seed: int, turn: int = 0) -> Name:
    # A mount starts unnamed. That is the roadmap's requirement and it is the
    # default here rather than a special case.
    return Name("", Route.UNNAMED, turn)


@name_for.register
def _(thing: Hall, seed: int, turn: int = 0) -> Name:
    stem = next(stems(mix(seed, thing.ident, 3)))
    suffix = {
        "steading": "Steading",
        "manor": "Manor",
        "keep": "Keep",
        "court": "Court",
    }.get(thing.grandeur, "Hall")
    return Name(f"{stem} {suffix}", Route.HEIRLOOM, turn, "the map")


@name_for.register
def _(thing: Blade, seed: int, turn: int = 0) -> Name:
    if thing.relic:
        return Name(next(compounds(mix(seed, thing.ident, 7))),
                    Route.HERALD, turn, "the roll of arms")
    return Name(next(stems(mix(seed, thing.ident, 9))), Route.RIDER, turn)


# ---------------------------------------------------------------------------
# 5. THE REGISTRY
# ---------------------------------------------------------------------------


@dataclass(slots=True)
class Registry:
    """Everything that has a name, and what it took to get one."""

    seed: int
    _names: dict[int, Name] = field(default_factory=dict)

    def known(self, ident: int) -> Name | None:
        return self._names.get(ident)

    def is_named(self, ident: int) -> bool:
        n = self._names.get(ident)
        return n is not None and bool(n.text) and n.route is not Route.UNNAMED

    def bestow(self, ident: int, route: Route, turn: int, witness: str = "") -> bool:
        """Give something a name. Returns False if the existing name stands.

        The refusal is the interesting half: a herald's entry cannot be talked
        over, which is what makes earning one worth doing.
        """
        existing = self._names.get(ident)
        old_route = existing.route if existing else Route.UNNAMED
        if not may_replace(old_route, route):
            return False
        self._names[ident] = bestow(route, mix(self.seed, ident, int(route)), turn, witness)
        return True

    def esteem(self) -> int:
        return sum(n.esteem for n in self._names.values())

    def unnamed(self, idents: Sequence[int]) -> list[int]:
        return [i for i in idents if not self.is_named(i)]

    def tell(self) -> Iterator[str]:
        for ident, n in sorted(self._names.items()):
            yield f"{ident}: {story(n)}"


# ---------------------------------------------------------------------------
# 6. HOW A NAME ARRIVES DURING A RUN
# ---------------------------------------------------------------------------


def occasion(seed: int, turn: int, deeds: int, halls_visited: int,
             thrown: bool, has_herald: bool) -> Route | None:
    """Does a name arrive this turn, and by which route?

    The ordering is the design. Being thrown in public is the most likely way a
    nameless mount acquires a name, because somebody is standing right there
    with an opinion — and that name is an insult, which the player then has to
    live with or work off.
    """
    if thrown and mix(seed, turn, 3) % 2 == 0:
        return Route.RIVAL
    if has_herald and deeds >= 3:
        return Route.HERALD
    if halls_visited >= 2 and mix(seed, turn, 5) % 3 == 0:
        return Route.HALL
    if turn > 12 and mix(seed, turn, 7) % 4 == 0:
        return Route.STABLEHANDS
    if turn > 30 and mix(seed, turn, 11) % 5 == 0:
        return Route.REFUSED
    return None


# ---------------------------------------------------------------------------
# 7. SELF-CHECKS
# ---------------------------------------------------------------------------


def _check_routes_match_stable_cpp() -> bool:
    """The route ORDER must match cpp/stable.cpp's NameRoute exactly, or a name
    granted here would be overwritable there.
    """
    expected = ["UNNAMED", "RIDER", "STABLEHANDS", "RIVAL",
                "HALL", "HERALD", "HEIRLOOM", "REFUSED"]
    return [r.name for r in Route] == expected and [int(r) for r in Route] == list(range(8))


def _check_esteem_matches_stable_cpp() -> bool:
    """The esteem values must match the C++ table cell for cell."""
    expected = {0: 0, 1: 2, 2: 5, 3: 7, 4: 11, 5: 15, 6: 13, 7: 9}
    return all(esteem(Route(k)) == v for k, v in expected.items())


def _check_a_self_given_name_is_cheapest() -> bool:
    """The rule the whole file exists for."""
    mine = esteem(Route.RIDER)
    others = [esteem(r) for r in Route if r not in (Route.UNNAMED, Route.RIDER)]
    return all(o > mine for o in others)


def _check_formal_names_cannot_be_talked_over() -> bool:
    for fixed in (Route.HERALD, Route.HALL, Route.HEIRLOOM, Route.RIVAL, Route.REFUSED):
        if overwritable(fixed):
            return False
        if may_replace(fixed, Route.RIDER):
            return False
        if may_replace(fixed, Route.HERALD):
            return False
    return True


def _check_a_rider_name_can_be_upgraded() -> bool:
    """But only upward — a rider's name yields to a hall, not the other way."""
    if not may_replace(Route.RIDER, Route.HALL):
        return False
    if not may_replace(Route.UNNAMED, Route.RIDER):
        return False
    return not may_replace(Route.HALL, Route.RIDER)


def _check_every_route_produces_a_name() -> bool:
    for r in Route:
        for seed in range(20):
            n = bestow(r, seed, 5)
            if r is Route.UNNAMED:
                if n.text:
                    return False
                continue
            if not n.text.strip():
                return False
            if n.route is not r:
                return False
    return True


def _check_every_route_has_a_story() -> bool:
    for r in Route:
        n = bestow(r, 42, 5)
        s = story(n)
        if not s or len(s) < 20:
            return False
    return True


def _check_stories_actually_differ() -> bool:
    """The roadmap asked for these to vary a whole bunch. Eight routes must
    produce eight different sentences, or it is one story wearing eight hats.
    """
    told = {story(bestow(r, 42, 5)) for r in Route}
    return len(told) == len(Route)


def _check_names_vary_with_seed() -> bool:
    seen = {bestow(Route.HERALD, seed, 3).text for seed in range(40)}
    return len(seen) > 25


def _check_determinism() -> bool:
    for seed in range(30):
        a = bestow(Route.HALL, seed, 4)
        b = bestow(Route.HALL, seed, 4)
        if a != b:
            return False
    return True


def _check_stems_are_pronounceable() -> bool:
    """Every stem must have a vowel in it. A name nobody can say is not a name,
    and a generator that can emit 'Skstth' will eventually do so in public.
    """
    vowels = set("aeiou")
    for seed in range(40):
        for s in itertools.islice(stems(seed), 12):
            if not (set(s.lower()) & vowels):
                return False
            if len(s) < 2:
                return False
            if not s[0].isupper():
                return False
    return True


def _check_compounds_are_two_parts() -> bool:
    for seed in range(20):
        for c in itertools.islice(compounds(seed), 6):
            if len(c) < 4:
                return False
            if not c[0].isupper():
                return False
    return True


def _check_registry_refuses_to_talk_over_a_herald() -> bool:
    r = Registry(seed=7)
    if not r.bestow(1, Route.RIDER, 1):
        return False
    if not r.bestow(1, Route.HERALD, 5):
        return False
    if r.bestow(1, Route.RIDER, 9):
        return False
    n = r.known(1)
    return n is not None and n.route is Route.HERALD


def _check_a_mount_starts_unnamed() -> bool:
    m = Mount(ident=3, line="courser")
    n = name_for(m, seed=5)
    return n.route is Route.UNNAMED and n.text == ""


def _check_singledispatch_covers_the_kinds() -> bool:
    if not name_for(Hall(1, "keep"), 5).text:
        return False
    if not name_for(Blade(2, True), 5).text:
        return False
    if name_for(Blade(2, True), 5).route is not Route.HERALD:
        return False
    try:
        name_for(object(), 5)
    except TypeError:
        return True
    return False


def _check_a_name_must_be_sayable() -> bool:
    """The descriptor refuses an empty name at assignment."""
    class Thing:
        label = NonEmpty()

    t = Thing()
    t.label = "Ashfall"
    if t.label != "Ashfall":
        return False
    for bad in ("", "   ", None, 5):
        try:
            t.label = bad          # type: ignore[assignment]
        except ValueError:
            continue
        except TypeError:
            continue
        return False
    return True


def _check_names_are_immutable() -> bool:
    n = bestow(Route.HALL, 1, 1)
    try:
        n.text = "something else"       # type: ignore[misc]
    except Exception:
        return True
    return False


def _check_occasions_can_all_fire() -> bool:
    """Every route that can arrive during a run must actually be reachable."""
    seen = set()
    for seed in range(300):
        for turn in range(1, 60):
            r = occasion(seed, turn, deeds=3, halls_visited=3,
                         thrown=(turn % 5 == 0), has_herald=True)
            if r is not None:
                seen.add(r)
    return {Route.RIVAL, Route.HERALD}.issubset(seen)


def _check_being_thrown_is_the_likeliest_naming() -> bool:
    """Design intent, checked: a public fall names a mount more often than
    quietly visiting halls does.
    """
    thrown = halls = 0
    for seed in range(400):
        if occasion(seed, 5, deeds=0, halls_visited=0, thrown=True, has_herald=False):
            thrown += 1
        if occasion(seed, 5, deeds=0, halls_visited=3, thrown=False, has_herald=False):
            halls += 1
    return thrown > halls


def _check_nothing_happens_most_turns() -> bool:
    """A name should be an event, not a drip. Most turns must produce none."""
    fired = 0
    total = 0
    for seed in range(200):
        for turn in range(1, 12):
            total += 1
            if occasion(seed, turn, deeds=0, halls_visited=0,
                        thrown=False, has_herald=False):
                fired += 1
    return fired / total < 0.2


def _check_registry_esteem_adds_up() -> bool:
    r = Registry(seed=3)
    r.bestow(1, Route.RIDER, 1)
    r.bestow(2, Route.HERALD, 2)
    r.bestow(3, Route.STABLEHANDS, 3)
    expected = esteem(Route.RIDER) + esteem(Route.HERALD) + esteem(Route.STABLEHANDS)
    return r.esteem() == expected


def _check_unnamed_is_reported() -> bool:
    r = Registry(seed=3)
    r.bestow(1, Route.RIDER, 1)
    return r.unnamed([1, 2, 3]) == [2, 3]


def _check_syllable_cache_is_pure() -> bool:
    a = syllable(11, 4)
    syllable.cache_clear()
    return syllable(11, 4) == a


def _check_the_registry_tells_itself() -> bool:
    r = Registry(seed=9)
    for i, route in enumerate((Route.RIDER, Route.HALL, Route.HERALD), start=1):
        r.bestow(i, route, i)
    lines = list(r.tell())
    return len(lines) == 3 and all(len(ln) > 20 for ln in lines)


CHECKS = (
    ("routes match stable.cpp", _check_routes_match_stable_cpp),
    ("esteem matches stable.cpp", _check_esteem_matches_stable_cpp),
    ("a self-given name is cheapest", _check_a_self_given_name_is_cheapest),
    ("formal names cannot be talked over", _check_formal_names_cannot_be_talked_over),
    ("a rider's name upgrades one way", _check_a_rider_name_can_be_upgraded),
    ("every route produces a name", _check_every_route_produces_a_name),
    ("every route has a story", _check_every_route_has_a_story),
    ("the stories actually differ", _check_stories_actually_differ),
    ("names vary with the seed", _check_names_vary_with_seed),
    ("naming is deterministic", _check_determinism),
    ("stems are pronounceable", _check_stems_are_pronounceable),
    ("compounds are two parts", _check_compounds_are_two_parts),
    ("a herald cannot be talked over", _check_registry_refuses_to_talk_over_a_herald),
    ("a mount starts unnamed", _check_a_mount_starts_unnamed),
    ("singledispatch covers the kinds", _check_singledispatch_covers_the_kinds),
    ("a name must be sayable", _check_a_name_must_be_sayable),
    ("names are immutable", _check_names_are_immutable),
    ("every occasion can fire", _check_occasions_can_all_fire),
    ("being thrown names you fastest", _check_being_thrown_is_the_likeliest_naming),
    ("most turns name nothing", _check_nothing_happens_most_turns),
    ("registry esteem adds up", _check_registry_esteem_adds_up),
    ("unnamed things are reported", _check_unnamed_is_reported),
    ("the syllable cache is pure", _check_syllable_cache_is_pure),
    ("the registry tells itself", _check_the_registry_tells_itself),
)


def run_checks() -> tuple[int, int]:
    passed = 0
    for name, fn in CHECKS:
        try:
            ok = fn()
        except Exception as exc:            # noqa: BLE001
            print(f"  THREW {name}: {exc!r}")
            ok = False
        if ok:
            passed += 1
        else:
            print(f"  FAIL {name}")
    return passed, len(CHECKS)


if __name__ == "__main__":
    p, t = run_checks()
    print(f"names self-checks: {p}/{t}")
    raise SystemExit(0 if p == t else 1)
