"""THE TANDEM — the bridge between the plot and the asset tool.

WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
=============================================================================
v2.20. ``atelier.py`` works out what a plot needs and what spare holdings
imply. This is the half that talks to the other tool — **polyasset**, the
Python CLI in ``D:\\DPS Polyasset UE5 Tool`` — and it completes the standing
instruction the roadmap has carried for several versions:

    "polyassets in tandem with it, in the same in and out fashion: code to
     justify assets and assets to justify new plot points from the new code"

The two halves have existed separately for a while. What has been missing is
the join, and the join is the part with the interesting failure modes: a
request that cannot be fulfilled, a result that arrives for something nobody
asked for, and — the one that actually bites — a manifest that drifts out of
step with what is on disk, so a build asks for work already done.

    ``dataclasses``     Requests and results are frozen records with real
                        equality, so reconciling two lists is a set operation
                        rather than a nest of loops.
    ``match``           Reconciliation outcomes are matched structurally; each
                        arm is one sentence about one situation.
    ``generators``      Requests stream, so a large manifest does not
                        materialise twice.
    ``itertools``       ``groupby`` for batching by medium — polyasset takes a
                        batch per medium, not one call per file.
    ``functools``       ``reduce`` for the tally.
    ``enum``            Outcomes, named once.
    ``typing.NamedTuple`` A tiny immutable pair where a dataclass would be
                        heavier than the thing it holds.

THE RULE THIS FILE ENFORCES:

    NEVER ASK FOR WHAT ALREADY EXISTS, AND NEVER SILENTLY DROP WHAT WAS ASKED.

Both directions of that are checked below. The first wastes the tool's time;
the second loses work, which is worse because nobody notices.

This module does not import polyasset and does not shell out. It produces the
REQUESTS and consumes the RESULTS, so it can be tested without the other tool
present — which is the only reason it has tests at all.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass, field
from enum import Enum, auto
from functools import reduce
from typing import Iterable, Iterator, NamedTuple, Sequence

try:  # pragma: no cover
    from atelier import Holding, Manifest, Medium, Priority, Requirement
except ImportError:  # pragma: no cover
    from webpy.atelier import (  # type: ignore
        Holding, Manifest, Medium, Priority, Requirement,
    )


# ---------------------------------------------------------------------------
# 0. WHAT GOES OUT
# ---------------------------------------------------------------------------


class Shape(NamedTuple):
    """Pixel or sample dimensions. A NamedTuple because it is two integers and
    a dataclass would be more machinery than the thing it holds.
    """

    w: int
    h: int

    def __str__(self) -> str:
        return f"{self.w}x{self.h}"


#: What each medium is asked for at. These are the shapes the existing pipeline
#: already produces, so a request cannot ask for something the tool has no
#: profile for.
SHAPES: dict[Medium, Shape] = {
    Medium.SPRITE: Shape(64, 64),
    Medium.PORTRAIT: Shape(128, 160),
    Medium.ICON: Shape(32, 32),
    Medium.SOUND: Shape(1, 0),      # mono, length decided by the profile
    Medium.CUE: Shape(2, 0),        # stereo
    Medium.TEXT: Shape(0, 0),       # not a raster at all
}


@dataclass(frozen=True, slots=True)
class Request:
    """One thing asked of polyasset."""

    slug: str
    medium: Medium
    shape: Shape
    priority: Priority
    note: str

    @property
    def key(self) -> tuple[str, str]:
        return (self.slug, self.medium.value)

    @property
    def is_raster(self) -> bool:
        return self.medium in (Medium.SPRITE, Medium.PORTRAIT, Medium.ICON)

    def command(self) -> str:
        """The line a human would type. Produced rather than executed — this
        module deliberately does not shell out, so it stays testable without
        the other tool installed.
        """
        if self.medium is Medium.TEXT:
            return f"polyasset text --slug {self.slug} --note {self.note!r}"
        if self.is_raster:
            return (f"polyasset raster --slug {self.slug} "
                    f"--size {self.shape} --profile {self.medium.value}")
        return f"polyasset audio --slug {self.slug} --profile {self.medium.value}"


def to_requests(reqs: Iterable[Requirement]) -> Iterator[Request]:
    """Turn requirements into requests, lazily."""
    for r in reqs:
        yield Request(r.slug, r.medium, SHAPES[r.medium], r.priority, r.because)


def batches(requests: Iterable[Request]) -> Iterator[tuple[Medium, list[Request]]]:
    """Group by medium.

    TECHNIQUE: ``itertools.groupby``, which requires its input sorted — and
    sorting here is not incidental: polyasset takes one batch per medium and
    calling it once per file is how a fifty-asset manifest takes an hour.
    """
    rows = sorted(requests, key=lambda r: r.medium.value)
    for medium, group in itertools.groupby(rows, key=lambda r: r.medium):
        yield medium, list(group)


# ---------------------------------------------------------------------------
# 1. WHAT COMES BACK
# ---------------------------------------------------------------------------


class Outcome(Enum):
    MADE = auto()        # asked for, and produced
    ALREADY = auto()     # asked for, and it already existed
    REFUSED = auto()     # asked for, and the tool could not
    UNASKED = auto()     # produced, and nobody asked — worth knowing about
    LOST = auto()        # asked for, and nothing came back at all


@dataclass(frozen=True, slots=True)
class Produced:
    """One thing polyasset says it made."""

    slug: str
    medium: Medium
    path: str
    reused: bool = False
    failed: str = ""

    @property
    def key(self) -> tuple[str, str]:
        return (self.slug, self.medium.value)


@dataclass(frozen=True, slots=True)
class Line:
    """One row of the reconciliation."""

    slug: str
    medium: Medium
    outcome: Outcome
    detail: str = ""


# ---------------------------------------------------------------------------
# 2. RECONCILIATION
#
# The part with the interesting failure modes.
# ---------------------------------------------------------------------------


def reconcile(asked: Sequence[Request], got: Sequence[Produced]) -> list[Line]:
    """Match what was asked against what came back.

    TECHNIQUE: ``match``, over the pair of "was it asked for" and "what
    happened to it". Every combination is named, including the two that are
    easy to forget — something produced that nobody asked for, and something
    asked for that never came back at all.

    The second of those is the one that matters. A request that silently
    vanishes leaves a manifest that looks satisfied and a build that is not.
    """
    by_key = {p.key: p for p in got}
    asked_keys = {r.key for r in asked}
    out: list[Line] = []

    for r in asked:
        p = by_key.get(r.key)
        match p:
            case None:
                out.append(Line(r.slug, r.medium, Outcome.LOST,
                                "asked for, and nothing came back"))
            case Produced(failed=str() as why) if why:
                out.append(Line(r.slug, r.medium, Outcome.REFUSED, why))
            case Produced(reused=True):
                out.append(Line(r.slug, r.medium, Outcome.ALREADY,
                                "already existed; nothing was regenerated"))
            case Produced(path=str() as path):
                out.append(Line(r.slug, r.medium, Outcome.MADE, path))
            case _:  # pragma: no cover - defensive
                out.append(Line(r.slug, r.medium, Outcome.LOST, "unreadable result"))

    for p in got:
        if p.key not in asked_keys:
            out.append(Line(p.slug, p.medium, Outcome.UNASKED,
                            "produced, but no requirement wanted it"))

    return sorted(out, key=lambda ln: (ln.outcome.name, ln.medium.value, ln.slug))


def tally(lines: Iterable[Line]) -> dict[Outcome, int]:
    """TECHNIQUE: ``reduce``. One fold rather than a counter and a loop."""
    def step(acc: dict[Outcome, int], ln: Line) -> dict[Outcome, int]:
        acc[ln.outcome] = acc.get(ln.outcome, 0) + 1
        return acc

    return reduce(step, lines, {o: 0 for o in Outcome})


def failures(lines: Iterable[Line]) -> list[Line]:
    """The rows a build must not ignore."""
    return [ln for ln in lines if ln.outcome in (Outcome.LOST, Outcome.REFUSED)]


def harvest(lines: Iterable[Line], got: Sequence[Produced]) -> list[Holding]:
    """What the atelier may now count as held.

    Only MADE and ALREADY count. A refused or lost request must NOT become a
    holding, because the next run would then see it as satisfied and never ask
    again — the quiet way work disappears.
    """
    by_key = {p.key: p for p in got}
    out = []
    for ln in lines:
        if ln.outcome not in (Outcome.MADE, Outcome.ALREADY):
            continue
        p = by_key.get((ln.slug, ln.medium.value))
        if p is None:
            continue
        out.append(Holding(p.slug, p.medium, source="polyasset"))
    return sorted(out, key=lambda h: h.key)


# ---------------------------------------------------------------------------
# 3. A ROUND
# ---------------------------------------------------------------------------


@dataclass(slots=True)
class Round:
    """One full pass: manifest out, results in, holdings back."""

    manifest: Manifest
    requests: tuple[Request, ...] = ()
    lines: tuple[Line, ...] = ()
    holdings: tuple[Holding, ...] = ()
    _sent: bool = False

    @classmethod
    def open(cls, manifest: Manifest) -> "Round":
        # THE FIRST HALF OF THE RULE: only ever ask for what is missing. The
        # manifest already knows what is held, so asking for the full
        # requirement list would hand polyasset work it has already done.
        reqs = tuple(to_requests(manifest.work))
        return cls(manifest=manifest, requests=reqs, _sent=True)

    def close(self, got: Sequence[Produced]) -> "Round":
        lines = reconcile(self.requests, got)
        self.lines = tuple(lines)
        self.holdings = tuple(harvest(lines, got))
        return self

    @property
    def clean(self) -> bool:
        return not failures(self.lines)

    def commands(self) -> Iterator[str]:
        for medium, group in batches(self.requests):
            yield f"# {medium.value}: {len(group)}"
            for r in group:
                yield r.command()

    def report(self) -> Iterator[str]:
        counts = tally(self.lines)
        yield f"asked {len(self.requests)}, back {len(self.lines)}"
        for outcome in Outcome:
            n = counts.get(outcome, 0)
            if n:
                yield f"  {outcome.name.lower():8} {n}"
        for ln in failures(self.lines):
            yield f"  ! {ln.medium.value} {ln.slug}: {ln.detail}"


# ---------------------------------------------------------------------------
# 4. SELF-CHECKS
# ---------------------------------------------------------------------------


def _reqs(n: int = 6) -> list[Request]:
    media = list(Medium)
    return [
        Request(f"thing-{i}", media[i % len(media)], SHAPES[media[i % len(media)]],
                Priority.BLOCKING if i % 3 == 0 else Priority.NICE, "because")
        for i in range(n)
    ]


def _check_every_medium_has_a_shape() -> bool:
    """A request for a medium with no profile could never be fulfilled."""
    return all(m in SHAPES for m in Medium)


def _check_every_request_has_a_command() -> bool:
    for r in _reqs(12):
        c = r.command()
        if not c.startswith("polyasset "):
            return False
        if r.slug not in c:
            return False
    return True


def _check_raster_commands_carry_a_size() -> bool:
    for r in _reqs(12):
        c = r.command()
        if r.is_raster and "--size" not in c:
            return False
        if not r.is_raster and "--size" in c:
            return False
    return True


def _check_batching_loses_nothing() -> bool:
    reqs = _reqs(24)
    seen = [r for _, group in batches(reqs) for r in group]
    return sorted(seen, key=lambda r: r.key) == sorted(reqs, key=lambda r: r.key)


def _check_batching_groups_by_medium() -> bool:
    media = [m for m, _ in batches(_reqs(24))]
    return len(media) == len(set(media))


def _check_we_never_ask_for_what_is_held() -> bool:
    """THE FIRST HALF OF THE RULE."""
    m = Manifest.build(5, 6, 4, held=())
    all_reqs = m.required
    # Now hold the first three and rebuild.
    held = [Holding(r.slug, r.medium) for r in all_reqs[:3]]
    m2 = Manifest.build(5, 6, 4, held=held)
    rnd = Round.open(m2)
    asked = {r.key for r in rnd.requests}
    return all((h.slug, h.medium.value) not in asked for h in held)


def _check_a_lost_request_is_reported() -> bool:
    """THE SECOND HALF, and the one that matters: nothing may vanish quietly."""
    reqs = _reqs(4)
    got = [Produced(r.slug, r.medium, f"art/{r.slug}.png") for r in reqs[:2]]
    lines = reconcile(reqs, got)
    lost = [ln for ln in lines if ln.outcome is Outcome.LOST]
    return len(lost) == 2


def _check_a_refusal_is_distinct_from_a_loss() -> bool:
    """A tool that said no and a tool that said nothing are different problems
    and must not be conflated.
    """
    reqs = _reqs(2)
    got = [Produced(reqs[0].slug, reqs[0].medium, "", failed="no profile for that size")]
    lines = reconcile(reqs, got)
    kinds = {ln.outcome for ln in lines}
    return Outcome.REFUSED in kinds and Outcome.LOST in kinds


def _check_reuse_is_not_reported_as_new_work() -> bool:
    reqs = _reqs(2)
    got = [Produced(r.slug, r.medium, f"art/{r.slug}.png", reused=True) for r in reqs]
    lines = reconcile(reqs, got)
    return all(ln.outcome is Outcome.ALREADY for ln in lines)


def _check_unasked_results_are_surfaced() -> bool:
    """Something produced that nobody wanted is worth knowing about — it is
    either a bug in the request list or an asset that implies a plot point.
    """
    reqs = _reqs(2)
    got = [Produced(r.slug, r.medium, "p") for r in reqs]
    got.append(Produced("mystery", Medium.ICON, "art/mystery.png"))
    lines = reconcile(reqs, got)
    stray = [ln for ln in lines if ln.outcome is Outcome.UNASKED]
    return len(stray) == 1 and stray[0].slug == "mystery"


def _check_reconciliation_covers_everything() -> bool:
    """Every request and every result must appear exactly once."""
    reqs = _reqs(6)
    got = [Produced(r.slug, r.medium, "p") for r in reqs[:4]]
    got.append(Produced("extra", Medium.CUE, "p"))
    lines = reconcile(reqs, got)
    if len(lines) != len(reqs) + 1:
        return False
    keys = [(ln.slug, ln.medium.value) for ln in lines]
    return len(keys) == len(set(keys))


def _check_failures_do_not_become_holdings() -> bool:
    """The quiet way work disappears: a failed request counted as done."""
    reqs = _reqs(4)
    got = [
        Produced(reqs[0].slug, reqs[0].medium, "art/a.png"),
        Produced(reqs[1].slug, reqs[1].medium, "", failed="refused"),
    ]
    lines = reconcile(reqs, got)
    held = harvest(lines, got)
    slugs = {h.slug for h in held}
    if reqs[1].slug in slugs:
        return False
    if reqs[2].slug in slugs or reqs[3].slug in slugs:
        return False
    return reqs[0].slug in slugs


def _check_reuse_does_become_a_holding() -> bool:
    reqs = _reqs(2)
    got = [Produced(r.slug, r.medium, "p", reused=True) for r in reqs]
    held = harvest(reconcile(reqs, got), got)
    return len(held) == 2


def _check_the_tally_adds_up() -> bool:
    reqs = _reqs(6)
    got = [Produced(r.slug, r.medium, "p") for r in reqs[:3]]
    got.append(Produced("stray", Medium.ICON, "p"))
    lines = reconcile(reqs, got)
    counts = tally(lines)
    return sum(counts.values()) == len(lines)


def _check_a_clean_round_is_clean() -> bool:
    m = Manifest.build(3, 4, 3, held=())
    rnd = Round.open(m)
    got = [Produced(r.slug, r.medium, f"art/{r.slug}") for r in rnd.requests]
    rnd.close(got)
    return rnd.clean and len(rnd.holdings) == len(rnd.requests)


def _check_a_dirty_round_is_not() -> bool:
    m = Manifest.build(3, 4, 3, held=())
    rnd = Round.open(m)
    got = [Produced(r.slug, r.medium, "p") for r in rnd.requests[:-1]]
    rnd.close(got)
    return not rnd.clean and len(failures(rnd.lines)) == 1


def _check_a_second_round_asks_for_less() -> bool:
    """The loop closing: after a round, the harvested holdings must shrink the
    next manifest's work list. If they do not, the tandem is not a tandem.
    """
    m1 = Manifest.build(9, 6, 4, held=())
    r1 = Round.open(m1)
    got = [Produced(r.slug, r.medium, f"art/{r.slug}") for r in r1.requests]
    r1.close(got)

    m2 = Manifest.build(9, 6, 4, held=r1.holdings)
    return len(m2.work) < len(m1.work)


def _check_a_full_second_round_asks_for_nothing() -> bool:
    m1 = Manifest.build(9, 6, 4, held=())
    r1 = Round.open(m1)
    got = [Produced(r.slug, r.medium, "p") for r in r1.requests]
    r1.close(got)
    m2 = Manifest.build(9, 6, 4, held=r1.holdings)
    r2 = Round.open(m2)
    return len(r2.requests) == 0


def _check_commands_render() -> bool:
    m = Manifest.build(4, 5, 3, held=())
    rnd = Round.open(m)
    cmds = list(rnd.commands())
    if not cmds:
        return False
    return all(c.strip() for c in cmds) and any(c.startswith("polyasset") for c in cmds)


def _check_the_report_names_failures() -> bool:
    m = Manifest.build(4, 5, 3, held=())
    rnd = Round.open(m)
    got = [Produced(r.slug, r.medium, "p") for r in rnd.requests[:1]]
    rnd.close(got)
    text = "\n".join(rnd.report())
    return "!" in text and "lost" in text.lower()


def _check_determinism() -> bool:
    def run() -> tuple:
        m = Manifest.build(6, 5, 3, held=())
        rnd = Round.open(m)
        got = [Produced(r.slug, r.medium, "p") for r in rnd.requests[:3]]
        rnd.close(got)
        return tuple((ln.slug, ln.medium.value, ln.outcome) for ln in rnd.lines)

    return run() == run()


def _check_blocking_work_is_asked_first() -> bool:
    """The request list inherits the manifest's ordering, so blocking work is
    at the front where a partial run will actually reach it.
    """
    m = Manifest.build(8, 8, 4, held=())
    rnd = Round.open(m)
    prios = [r.priority for r in rnd.requests]
    return prios == sorted(prios)


CHECKS = (
    ("every medium has a shape", _check_every_medium_has_a_shape),
    ("every request has a command", _check_every_request_has_a_command),
    ("raster commands carry a size", _check_raster_commands_carry_a_size),
    ("batching loses nothing", _check_batching_loses_nothing),
    ("batching groups by medium", _check_batching_groups_by_medium),
    ("we never ask for what is held", _check_we_never_ask_for_what_is_held),
    ("a lost request is reported", _check_a_lost_request_is_reported),
    ("a refusal differs from a loss", _check_a_refusal_is_distinct_from_a_loss),
    ("reuse is not new work", _check_reuse_is_not_reported_as_new_work),
    ("unasked results are surfaced", _check_unasked_results_are_surfaced),
    ("reconciliation covers everything", _check_reconciliation_covers_everything),
    ("failures do not become holdings", _check_failures_do_not_become_holdings),
    ("reuse does become a holding", _check_reuse_does_become_a_holding),
    ("the tally adds up", _check_the_tally_adds_up),
    ("a clean round is clean", _check_a_clean_round_is_clean),
    ("a dirty round is not", _check_a_dirty_round_is_not),
    ("a second round asks for less", _check_a_second_round_asks_for_less),
    ("a full second round asks nothing", _check_a_full_second_round_asks_for_nothing),
    ("commands render", _check_commands_render),
    ("the report names failures", _check_the_report_names_failures),
    ("the tandem is deterministic", _check_determinism),
    ("blocking work is asked first", _check_blocking_work_is_asked_first),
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
    print(f"tandem self-checks: {p}/{t}")
    raise SystemExit(0 if p == t else 1)
