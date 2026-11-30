# THE LISTS AND THE ROADS — the Library's gloss on the two newest things.
#
# WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
# ============================================================================
# v4.10. The job map gives Python "Reader / Library glosses", and it is right
# to: a gloss is prose about a rule, it is read once and never in a loop, and
# it is the one place in this project where a slow, late, CDN-fetched
# interpreter costs nothing at all. If Pyodide has not finished loading, the
# player has simply not opened the Library yet.
#
# Two subjects, both new, both currently unexplained anywhere in the game:
#
#   THE LISTS  — v3.90 made the duel playable and the rules are not obvious.
#                Four aims, one of them a foul; an arcana edge worth a real but
#                non-decisive fifteen; wind that makes a long course a
#                different problem from a short one. A player who does not know
#                the helm misses most of the time will aim at it once, lose,
#                and conclude the mode is random.
#
#   THE ROADS  — v4.00 joined the sections of the world, and v4.10 named them.
#                Nothing tells the player that a border always has at least one
#                crossing, that a four-pass border is a highway worth routing
#                through, or that the world WRAPS. The last of those is the
#                single most useful fact on the map and there is nowhere it is
#                written down.
#
# TECHNIQUES ON SHOW, and each is idiomatic Python rather than a demo:
#
#   dict comprehension  — the aim table is derived from one source of truth so
#                         a number cannot drift between the gloss and the rule.
#   f-strings           — the glosses INTERPOLATE the live numbers, so a change
#                         to a difficulty in the C kernel shows up in the
#                         Library rather than quietly contradicting it.
#   generators          — `walkthrough` yields one line at a time; the Reader
#                         paginates and never needs the whole thing.
#   dataclass           — an Aim is a record, and reads like one.
#
# The JS twin is `live/src/library.js`, which has the short version. This is
# the long one, and the game never needs it.

from dataclasses import dataclass


@dataclass(frozen=True)
class Aim:
    """One place to put a lance. The numbers are the C kernel's numbers."""
    key: str
    name: str
    worth: int
    difficulty: int
    topple: int
    foul: bool
    gloss: str


# The single source of truth for this file. Mirrors AIMS in live/src/duel.js
# and Aim in rust/src/lists.rs; `rp_pass_chance` in the C kernel consumes the
# same difficulty numbers.
AIMS = (
    Aim("1", "the shield", 1, 25, 5, False,
        "The safe stroke. It scores least and it almost never unhorses, and it "
        "is how a rider who is behind on wind stays on the horse long enough to "
        "get a fourth pass."),
    Aim("2", "the body", 2, 40, 25, False,
        "The workmanlike choice, and the one most courses are actually won on. "
        "Two points, a real chance of putting them down, and nothing "
        "spectacular about it."),
    Aim("3", "the helm", 3, 70, 35, False,
        "Scores most, MISSES MOST, and puts people on the ground. Seventy "
        "against your skill is a long way to make up; a rider who aims here "
        "every pass will lose more courses than they win and will be talked "
        "about for the ones they take."),
    Aim("4", "the horse", 0, 20, 0, True,
        "A FOUL. It scores nothing, it costs two, and the marshal counts it at "
        "the end. It is in the list because a rider CAN do it, not because it "
        "is worth doing — and everybody in the yard will remember who did."),
)

AIM_BY_KEY = {a.key: a for a in AIMS}

#: Points a landed blow is worth, derived rather than restated. A second copy
#: of these numbers is a second thing to forget to update.
WORTH = {a.name: a.worth for a in AIMS}

ARCANA_EDGE = 15
WIND_PER_PASS = 14
WIND_FLOOR = 40
UNHORSE_BONUS = 5
FOUL_COST = 2
FOUL_PENALTY = 3


def aim_gloss(key):
    """The long reading of one aim, with its live numbers in it."""
    a = AIM_BY_KEY.get(str(key))
    if a is None:
        return ""
    lands = 50 - a.difficulty
    return (
        f"{a.name.upper()} — worth {a.worth}. "
        f"An even rider lands it about {max(5, min(95, lands + 50))} times in a hundred"
        + (f", and topples about {a.topple} of those" if a.topple else "")
        + f". {a.gloss}"
    )


def lists_gloss():
    """The whole mode, in the register the rest of the Library uses."""
    return (
        "THE LISTS. A course is a series of passes. Each pass, both riders "
        "choose where the lance goes and commit before the horses move — which "
        "is what makes it a choice rather than a reflex. "
        f"Your arcanum against theirs is worth {ARCANA_EDGE} either way: real, "
        "and deliberately not decisive, so WHICH MOUNT YOU RIDE matters before "
        "a blow is struck. "
        f"Every pass costs {WIND_PER_PASS} wind, and below {WIND_FLOOR} a rider "
        f"strikes {ARCANA_EDGE} worse — which is why a long course is a "
        "different problem from a short one, and why 'ride again' is a real "
        "question. "
        f"Unhorsing is worth {UNHORSE_BONUS}, more than any blow, and that is "
        "the whole reason anybody aims at the helm. "
        f"A foul costs {FOUL_COST} at once and {FOUL_PENALTY} more when the "
        "marshal settles up. A claim not proven is a claim refused: on a tie, "
        "the defender holds."
    )


def roads_gloss():
    """
    THE ONE FACT THE MAP DOES NOT TELL YOU.

    Written because a player can look at the Reach for an hour and never learn
    that it wraps. Everything else about the geography is visible; that is not.
    """
    return (
        "THE ROADS. Every border between two sections of the world has AT LEAST "
        "ONE crossing and sometimes as many as four. A four-pass border is a "
        "highway — it costs a day less to ride and an army will choose it — and "
        "a one-pass border is a col that whoever holds it, holds. "
        "A crossing is a PLACE: it has a name, the name is the same from both "
        "sides, and it is still that name riding back. The form follows the "
        "land, so you ford a salt march, climb a worked waste and pick a way "
        "over thin country. "
        "AND THE WORLD WRAPS. Ride far enough west across the Planar Reach and "
        "you come in from the east; the same is true of every plane's own nine "
        "sections. There is no edge of the map, and there never was — the edge "
        "was a bug, and it was fixed in the fourth version."
    )


def crossing_days(biome_cost, ways, roads=0):
    """
    What a crossing costs, in march-days. The twin of `rp_crossing_days` in the
    C kernel and `edgeCost` in cpp/route.cpp; kept here so the Library can show
    the arithmetic rather than assert a number.
    """
    d = 1 + (2 if biome_cost < 0 else biome_cost)
    if ways >= 3:
        d -= 1
    if roads > 0:
        d -= 1
    return max(1, d)


def walkthrough():
    """
    A first course, one line at a time.

    A generator because the Reader paginates: it takes lines until the page is
    full and stops, and nothing builds a list nobody reads.
    """
    yield "You are challenged. Nothing about a course is compulsory — ESC "
    yield "withdraws, and withdrawing concedes without a blow, which costs "
    yield "you two and costs you nothing else."
    yield ""
    yield "Look at the two arcana before the first pass. If yours beats "
    yield f"theirs you strike {ARCANA_EDGE} better all course; if theirs "
    yield "beats yours, consider the shield and a long game."
    yield ""
    yield "Open on the body. Two points, a real chance of a topple, and it "
    yield "does not cost you the pass when it misses."
    yield ""
    yield f"Watch the wind. Below {WIND_FLOOR} you are the worse rider "
    yield "whatever your skill says, and the helm becomes a lottery."
    yield ""
    yield "Do not ride at the horse. It scores nothing, it costs you three at "
    yield "the settlement, and the person you did it to will carry it."


def shelf():
    """Every entry this module can answer, for the Library's index."""
    return {
        "lists": lists_gloss(),
        "roads": roads_gloss(),
        **{f"aim{a.key}": aim_gloss(a.key) for a in AIMS},
    }


# ---------------------------------------------------------------------------
# SELF-CHECK — run with `python webpy/lists.py`.
#
# A gloss that contradicts the rule it glosses is worse than no gloss, so the
# numbers quoted above are asserted against the table they came from.
# ---------------------------------------------------------------------------
def self_check():
    problems = []

    # EVERY AIM HAS A GLOSS, AND IT NAMES ITS OWN WORTH.
    for a in AIMS:
        g = aim_gloss(a.key)
        if not g:
            problems.append("aim %s has no gloss" % a.key)
        elif str(a.worth) not in g:
            problems.append("the gloss for %s never says what it is worth" % a.name)

    # THE FOUL IS NAMED AS ONE. The mode's whole moral content is that you can
    # do it and everyone will see; a gloss that soft-pedals it is a lie.
    foul = aim_gloss("4").lower()
    if "foul" not in foul:
        problems.append("the horse-stroke is not called a foul")
    if "worth doing" not in foul:
        problems.append("the gloss does not say the foul is not worth doing")

    # THE NUMBERS IN THE PROSE ARE THE NUMBERS IN THE TABLE.
    text = lists_gloss()
    for n in (ARCANA_EDGE, WIND_PER_PASS, WIND_FLOOR, UNHORSE_BONUS):
        if str(n) not in text:
            problems.append("the gloss omits the number %d" % n)

    # THE WRAP IS SAID OUT LOUD. It is the single most useful fact on the map
    # and it is invisible everywhere else.
    if "wrap" not in roads_gloss().lower():
        problems.append("the roads gloss never mentions that the world wraps")

    # AND THE ARITHMETIC MATCHES THE KERNEL.
    if crossing_days(1, 1) != 2:
        problems.append("an easy one-pass border did not cost two days")
    if crossing_days(3, 4) != 3:
        problems.append("a hard four-pass border did not get its day back")
    if crossing_days(1, 4, 1) != 1:
        problems.append("a crossing was priced below a day")

    # THE WALKTHROUGH SAYS SOMETHING.
    lines = list(walkthrough())
    if len([l for l in lines if l]) < 8:
        problems.append("the walkthrough is shorter than the mode is deep")

    # AND THE SHELF IS COMPLETE.
    if len(shelf()) != 2 + len(AIMS):
        problems.append("the shelf lost an entry")
    return problems


if __name__ == "__main__":
    found = self_check()
    if found:
        for p in found:
            print("  FAIL  " + p)
        raise SystemExit(1)
    print("lists.py: %d shelf entries, and every number matches the rule." % len(shelf()))
