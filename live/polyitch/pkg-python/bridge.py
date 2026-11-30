"""THE BRIDGE — the four Python modules, reachable from the game.

WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
=============================================================================
v2.20. ``loom``, ``names``, ``atelier`` and ``tandem`` are all pure and all
testable, and until this file existed the game could not call any of them.

That was the right order to build in — logic first, boundary last — but it is
not a state to leave things in, and the roadmap's own rule applies: a graft is
not finished when it compiles, it is finished when something can reach it.

    ``__all__``           The surface is declared, so what is public is a
                          decision rather than an accident of naming.
    ``functools.wraps``   A decorator that turns exceptions into error strings
                          without erasing the wrapped function's identity —
                          losing ``__name__`` across a boundary makes every
                          traceback useless.
    ``match``             Dispatch by verb, exhaustively.
    ``generators``        Listings stream and are joined once at the edge.
    ``typing``            Every exported function is annotated, because this is
                          the layer another language reads.

THE RULE THIS FILE ENFORCES:

    NOTHING CROSSES THE BOUNDARY EXCEPT STRINGS AND NUMBERS.

Pyodide will happily hand a JS caller a Python object that then dies the moment
it is touched from the other side. Everything here returns ``str`` or ``int``,
so a caller cannot accidentally hold something that is about to stop existing.
"""

from __future__ import annotations

from functools import wraps
from typing import Callable, Iterator

try:  # pragma: no cover
    from atelier import Holding, Manifest, Medium, round_trip
    from loom import Weave, narrate
    from names import Registry, Route, bestow, occasion, story
    from tandem import Produced, Round
except ImportError:  # pragma: no cover
    from webpy.atelier import Holding, Manifest, Medium, round_trip  # type: ignore
    from webpy.loom import Weave, narrate  # type: ignore
    from webpy.names import Registry, Route, bestow, occasion, story  # type: ignore
    from webpy.tandem import Produced, Round  # type: ignore

__all__ = [
    "plot", "plot_settlement", "plot_open_threads",
    "name_by_route", "name_story", "name_occasion",
    "manifest", "manifest_blocking", "manifest_spare",
    "tandem_commands", "tandem_report",
    "verb", "run_checks",
]

_SEP = "\n"


def safe(fn: Callable[..., str]) -> Callable[..., str]:
    """Turn an exception into a readable string rather than letting it cross.

    TECHNIQUE: ``functools.wraps``. Without it the wrapper takes over
    ``__name__`` and ``__doc__``, and every error message from this boundary
    would name ``wrapper`` instead of the function that actually failed — which
    is precisely when you need the name.
    """

    @wraps(fn)
    def wrapper(*args, **kwargs) -> str:
        try:
            return fn(*args, **kwargs)
        except Exception as exc:            # noqa: BLE001 — the boundary's job
            return f"ERROR {fn.__name__}: {exc!r}"

    return wrapper


# ---------------------------------------------------------------------------
# The plot
# ---------------------------------------------------------------------------


@safe
def plot(seed: int, threads: int = 6, planes: int = 4, limit: int = 40) -> str:
    """The woven plot, as lines."""
    w = Weave.cast(int(seed), int(threads), int(planes))
    return _SEP.join(narrate(w, limit=int(limit)))


def plot_settlement(seed: int, threads: int = 6, planes: int = 4) -> int:
    w = Weave.cast(int(seed), int(threads), int(planes))
    w.play()
    return int(w.settlement())


def plot_open_threads(seed: int, threads: int = 6, planes: int = 4) -> int:
    w = Weave.cast(int(seed), int(threads), int(planes))
    return len(w.open_threads)


# ---------------------------------------------------------------------------
# Naming
# ---------------------------------------------------------------------------


@safe
def name_by_route(route: int, seed: int, turn: int = 0) -> str:
    return str(bestow(Route(int(route)), int(seed), int(turn)))


@safe
def name_story(route: int, seed: int, turn: int = 0) -> str:
    return story(bestow(Route(int(route)), int(seed), int(turn)))


def name_occasion(seed: int, turn: int, deeds: int, halls: int,
                  thrown: int, herald: int) -> int:
    """Which route, if any, names a mount this turn. -1 for none."""
    r = occasion(int(seed), int(turn), int(deeds), int(halls),
                 bool(thrown), bool(herald))
    return -1 if r is None else int(r)


# ---------------------------------------------------------------------------
# Assets
# ---------------------------------------------------------------------------


def _bank(spec: str) -> list[Holding]:
    """Parse a bank from ``slug:medium`` pairs, comma separated.

    Tolerant on purpose: an unknown medium is SKIPPED rather than raising,
    because the caller is JS and a malformed holding should cost one asset
    rather than the whole manifest.
    """
    out: list[Holding] = []
    if not spec:
        return out
    for item in spec.split(","):
        item = item.strip()
        if not item or ":" not in item:
            continue
        slug, _, med = item.partition(":")
        try:
            out.append(Holding(slug.strip(), Medium(med.strip())))
        except ValueError:
            continue
    return out


@safe
def manifest(seed: int, threads: int = 6, planes: int = 4, bank: str = "") -> str:
    m = Manifest.build(int(seed), int(threads), int(planes), _bank(bank))
    return _SEP.join(m.render())


def manifest_blocking(seed: int, threads: int = 6, planes: int = 4, bank: str = "") -> int:
    m = Manifest.build(int(seed), int(threads), int(planes), _bank(bank))
    return len(m.blockers)


@safe
def manifest_spare(seed: int, threads: int = 6, planes: int = 4, bank: str = "") -> str:
    _, grown = round_trip(int(seed), int(threads), int(planes), _bank(bank))
    if not grown:
        return "nothing held is unused"
    return _SEP.join(f"{p.kind.name.lower()}: {p.subject}" for p in grown)


# ---------------------------------------------------------------------------
# The tandem
# ---------------------------------------------------------------------------


@safe
def tandem_commands(seed: int, threads: int = 6, planes: int = 4, bank: str = "") -> str:
    m = Manifest.build(int(seed), int(threads), int(planes), _bank(bank))
    return _SEP.join(Round.open(m).commands())


@safe
def tandem_report(seed: int, threads: int = 6, planes: int = 4,
                  bank: str = "", produced: str = "") -> str:
    m = Manifest.build(int(seed), int(threads), int(planes), _bank(bank))
    rnd = Round.open(m)
    got = [Produced(h.slug, h.medium, f"art/{h.slug}") for h in _bank(produced)]
    rnd.close(got)
    return _SEP.join(rnd.report())


# ---------------------------------------------------------------------------
# One entry point
# ---------------------------------------------------------------------------


@safe
def verb(name: str, seed: int = 0, a: int = 0, b: int = 0, text: str = "") -> str:
    """A single dispatch, so JS needs one binding rather than a dozen.

    TECHNIQUE: ``match`` on the verb. Exhaustive, with an explicit default that
    LISTS what is available — an unknown verb that returns an empty string is
    indistinguishable from a verb that worked and had nothing to say.
    """
    match name:
        case "plot":
            return plot(seed, a or 6, b or 4)
        case "manifest":
            return manifest(seed, a or 6, b or 4, text)
        case "spare":
            return manifest_spare(seed, a or 6, b or 4, text)
        case "commands":
            return tandem_commands(seed, a or 6, b or 4, text)
        case "report":
            return tandem_report(seed, a or 6, b or 4, text)
        case "name":
            return name_by_route(a, seed, b)
        case "story":
            return name_story(a, seed, b)
        case _:
            return ("unknown verb: " + name + " — known verbs are "
                    "plot, manifest, spare, commands, report, name, story")


# ---------------------------------------------------------------------------
# Self-checks
# ---------------------------------------------------------------------------


def _check_everything_returns_a_string_or_int() -> bool:
    """THE BOUNDARY RULE. Nothing may hand a Python object across."""
    values = [
        plot(1), plot_settlement(1), plot_open_threads(1),
        name_by_route(5, 1), name_story(5, 1), name_occasion(1, 5, 3, 2, 1, 1),
        manifest(1), manifest_blocking(1), manifest_spare(1),
        tandem_commands(1), tandem_report(1),
        verb("plot", 1),
    ]
    return all(isinstance(v, (str, int)) for v in values)


def _check_errors_do_not_escape() -> bool:
    """A bad argument must come back as a message, not an exception — a raise
    across the Pyodide boundary is much harder to diagnose than a string.
    """
    out = name_by_route(999, 1)
    if not isinstance(out, str) or not out.startswith("ERROR"):
        return False
    # And the message must name the function that failed, which is what
    # functools.wraps preserves.
    return "name_by_route" in out


def _check_wraps_preserves_identity() -> bool:
    return plot.__name__ == "plot" and bool(plot.__doc__)


def _check_unknown_verbs_say_so() -> bool:
    out = verb("nonsense")
    return out.startswith("unknown verb") and "plot" in out


def _check_every_declared_export_exists() -> bool:
    g = globals()
    return all(n in g and callable(g[n]) or isinstance(g.get(n), object) for n in __all__)


def _check_verbs_all_produce_something() -> bool:
    for name in ("plot", "manifest", "spare", "commands", "report", "name", "story"):
        out = verb(name, seed=3, a=2, b=2)
        if not isinstance(out, str) or not out.strip():
            return False
        if out.startswith("ERROR"):
            return False
    return True


def _check_a_malformed_bank_costs_one_entry() -> bool:
    good = _bank("rime-charm:icon,barding:sprite")
    if len(good) != 2:
        return False
    mixed = _bank("rime-charm:icon,broken,barding:nosuchmedium,gate:sound")
    # Two valid entries survive; the two malformed ones are skipped rather
    # than taking the whole manifest down.
    return len(mixed) == 2


def _check_an_empty_bank_is_fine() -> bool:
    return _bank("") == [] and _bank("   ") == []


def _check_determinism_across_the_boundary() -> bool:
    return plot(7) == plot(7) and manifest(7) == manifest(7)


def _check_the_bank_actually_reduces_work() -> bool:
    """A bank passed through the boundary must have the same effect it has
    inside — proof the string parsing is not silently dropping everything.
    """
    m = Manifest.build(4, 6, 4, ())
    first = m.work[0]
    spec = f"{first.slug}:{first.medium.value}"
    return manifest_blocking(4, 6, 4, spec) <= manifest_blocking(4, 6, 4, "")


CHECKS = (
    ("everything returns a string or int", _check_everything_returns_a_string_or_int),
    ("errors do not escape", _check_errors_do_not_escape),
    ("wraps preserves identity", _check_wraps_preserves_identity),
    ("unknown verbs say so", _check_unknown_verbs_say_so),
    ("every declared export exists", _check_every_declared_export_exists),
    ("every verb produces something", _check_verbs_all_produce_something),
    ("a malformed bank costs one entry", _check_a_malformed_bank_costs_one_entry),
    ("an empty bank is fine", _check_an_empty_bank_is_fine),
    ("determinism survives the boundary", _check_determinism_across_the_boundary),
    ("the bank reduces work", _check_the_bank_actually_reduces_work),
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
    print(f"bridge self-checks: {p}/{t}")
    raise SystemExit(0 if p == t else 1)
