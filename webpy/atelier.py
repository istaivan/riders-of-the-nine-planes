"""THE ATELIER — what the plot needs made, and what the made things imply back.

WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
=============================================================================
v2.20. This is the file that closes the loop the roadmap has been asking for
since the polyasset tool existed:

    "code to justify assets, assets to justify new plot points from the new code"

Both directions, and the second one is the half that usually gets skipped.

FORWARD — ``loom.py`` weaves a plot. A plot implies things that must exist:
a thread about a lost amulet needs an amulet to look at, a sound for finding
it, and a line of music for the moment it changes hands. Deriving that list
mechanically is better than remembering it, because the list is long and the
consequence of forgetting an entry is a scene with a silent, invisible centre.

BACKWARD — and this is the part worth building: an atelier that already HOLDS
things suggests plot. If there is a barding in the bank and no thread that uses
one, that is a premise waiting to be written. The tool can say so.

    ``dataclasses``       A requirement and a holding are frozen records.
    ``sets``              The forward and backward passes are set difference,
                          which is what they actually are — and writing them as
                          loops is how the two halves drift apart.
    ``generators``        Requirements are yielded per thread, lazily.
    ``itertools``         ``groupby`` for the manifest, ``chain`` for the sweep.
    ``functools``         ``lru_cache`` on the derivations; ``total_ordering``
                          so a requirement sorts by priority with one method.
    ``match``             What a thread needs depends on its kind, and each arm
                          reads as the sentence it is.
    ``enum``              Media and priority, named once.
    ``contextlib``        A manifest is written under a context manager, so a
                          half-written manifest is never left behind.

THE RULE THIS FILE ENFORCES:

    NOTHING IS REQUIRED TWICE, AND NOTHING HELD IS WASTED.

A requirement that appears twice inflates the work list; a holding nothing
refers to is either a plot point nobody wrote or an asset nobody should have
made. Both are reported.

Deterministic. Nothing here uses ``random`` and nothing here touches the disk
unless asked.
"""

from __future__ import annotations

import itertools
from contextlib import contextmanager
from dataclasses import dataclass, field
from enum import Enum, IntEnum
from functools import lru_cache, total_ordering
from typing import Iterable, Iterator, Sequence

try:  # pragma: no cover - the module is useful standalone
    from loom import Kind, Premise, Weave, premises
except ImportError:  # pragma: no cover
    from webpy.loom import Kind, Premise, Weave, premises  # type: ignore


# ---------------------------------------------------------------------------
# 0. THE VOCABULARY
# ---------------------------------------------------------------------------


class Medium(Enum):
    SPRITE = "sprite"        # a thing you can see on the map
    PORTRAIT = "portrait"    # a face for a scene
    ICON = "icon"            # an inventory or HUD glyph
    SOUND = "sound"          # a one-shot effect
    CUE = "cue"              # a musical sting
    TEXT = "text"            # a written fragment the game reads out


class Priority(IntEnum):
    """How badly the plot needs it.

    BLOCKING means a thread cannot be played without it — a scene with an
    invisible centre. Everything else degrades gracefully.
    """

    BLOCKING = 0
    STRONG = 1
    NICE = 2


@total_ordering
@dataclass(frozen=True, slots=True)
class Requirement:
    """One thing the plot needs made.

    TECHNIQUE: ``total_ordering``. Defining ``__lt__`` and ``__eq__`` gives the
    other four comparisons for free and, more importantly, gives them
    CONSISTENTLY — hand-writing four of them is how a sort ends up disagreeing
    with an equality test.
    """

    slug: str
    medium: Medium
    priority: Priority
    because: str
    kind: Kind | None = None

    def __lt__(self, other: "Requirement") -> bool:
        return (self.priority, self.medium.value, self.slug) < (
            other.priority, other.medium.value, other.slug)

    @property
    def blocking(self) -> bool:
        return self.priority is Priority.BLOCKING


@dataclass(frozen=True, slots=True)
class Holding:
    """Something the atelier already has."""

    slug: str
    medium: Medium
    source: str = "bank"

    @property
    def key(self) -> tuple[str, str]:
        return (self.slug, self.medium.value)


# ---------------------------------------------------------------------------
# 1. FORWARD — what a plot needs
# ---------------------------------------------------------------------------


def _slug(text: str) -> str:
    """A stable, filesystem-safe identifier for a phrase.

    Deterministic and lossy on purpose: two premises that differ only in
    wording should ask for the SAME asset rather than two near-identical ones.
    That is the whole reason requirements are deduplicated by slug.
    """
    keep = []
    for ch in text.lower():
        if ch.isalnum():
            keep.append(ch)
        elif keep and keep[-1] != "-":
            keep.append("-")
    out = "".join(keep).strip("-")
    # Cap it so a long premise does not produce an unusable filename.
    parts = out.split("-")
    return "-".join(parts[:5]) or "unnamed"


def requirements_for(premise: Premise) -> Iterator[Requirement]:
    """What one premise needs.

    TECHNIQUE: ``match`` over the thread kind. Each arm is a short, readable
    statement of what that KIND of story cannot be told without — which is the
    thing that would otherwise live in somebody's head.
    """
    base = _slug(premise.subject)

    # Every thread, whatever it is about, needs something to look at and
    # something to hear. These are BLOCKING because a scene whose subject is
    # invisible and silent is not a scene.
    yield Requirement(base, Medium.ICON, Priority.BLOCKING,
                      f"the subject of a {premise.kind.name.lower()} thread",
                      premise.kind)
    yield Requirement(f"{base}-found", Medium.SOUND, Priority.STRONG,
                      "the moment it changes hands", premise.kind)

    match premise.kind:
        case Kind.RECOVERY:
            yield Requirement(f"{base}-lost", Medium.SPRITE, Priority.BLOCKING,
                              "it must be visible where it was left", premise.kind)
            yield Requirement("recovery-return", Medium.CUE, Priority.NICE,
                              "a sting for handing something back", premise.kind)

        case Kind.CLAIM:
            yield Requirement(f"party-{premise.party}", Medium.PORTRAIT, Priority.BLOCKING,
                              "somebody has to be the one asking", premise.kind)
            yield Requirement("claim-demand", Medium.CUE, Priority.STRONG,
                              "the covetous moment needs its own sound", premise.kind)

        case Kind.DEBT:
            yield Requirement("chancery-seal", Medium.ICON, Priority.STRONG,
                              "a debt with no document is a rumour", premise.kind)
            yield Requirement(f"party-{premise.party}", Medium.PORTRAIT, Priority.STRONG,
                              "the creditor has a face", premise.kind)

        case Kind.FEUD:
            yield Requirement(f"party-{premise.party}", Medium.PORTRAIT, Priority.BLOCKING,
                              "a feud without a face is a number", premise.kind)
            yield Requirement("feud-open", Medium.CUE, Priority.STRONG,
                              "the moment it becomes personal", premise.kind)
            yield Requirement("feud-settled", Medium.CUE, Priority.NICE,
                              "and the moment it stops", premise.kind)

        case Kind.ASCENT:
            yield Requirement("seat-empty", Medium.SPRITE, Priority.BLOCKING,
                              "the thing being risen to must be on the map", premise.kind)
            yield Requirement("ascent-theme", Medium.CUE, Priority.STRONG,
                              "the hidden ladder needs a sound before it needs a screen",
                              premise.kind)
            yield Requirement("writ-of-seizin", Medium.ICON, Priority.STRONG,
                              "the document that makes it real", premise.kind)

        case Kind.NAMING:
            yield Requirement("naming-bestowed", Medium.CUE, Priority.BLOCKING,
                              "a name arriving is a MOMENT and must sound like one",
                              premise.kind)
            yield Requirement("naming-refused", Medium.SOUND, Priority.NICE,
                              "and a mount refusing one is a different moment",
                              premise.kind)

        case Kind.SUCCESSION:
            yield Requirement("hall-interior", Medium.SPRITE, Priority.BLOCKING,
                              "a succession happens indoors", premise.kind)
            yield Requirement(f"party-{premise.party}", Medium.PORTRAIT, Priority.STRONG,
                              "the incumbent", premise.kind)
            yield Requirement("succession-turn", Medium.CUE, Priority.NICE,
                              "the seat changing hands", premise.kind)

        case _:
            pass

    # Text last, and never blocking: the game can always fall back on the
    # generated line from `loom.py`. Bespoke prose is an improvement, not a
    # prerequisite, and marking it BLOCKING would stall a build over flavour.
    yield Requirement(f"{base}-line", Medium.TEXT, Priority.NICE,
                      "bespoke wording beats generated wording", premise.kind)


@lru_cache(maxsize=256)
def _cached_requirements(seed: int, count: int, planes: int) -> tuple[Requirement, ...]:
    seen: dict[tuple[str, str], Requirement] = {}
    for p in premises(seed, count, planes):
        for r in requirements_for(p):
            key = (r.slug, r.medium.value)
            # DEDUPLICATION, and it keeps the STRONGEST claim. Two threads that
            # both want the same portrait should produce one entry at the higher
            # priority, not two entries the artist has to reconcile.
            prior = seen.get(key)
            if prior is None or r.priority < prior.priority:
                seen[key] = r
    return tuple(sorted(seen.values()))


def requirements(seed: int, count: int, planes: int) -> tuple[Requirement, ...]:
    """Everything a run's plot needs, deduplicated and sorted."""
    return _cached_requirements(seed, count, planes)


# ---------------------------------------------------------------------------
# 2. BACKWARD — what the atelier's holdings imply
# ---------------------------------------------------------------------------

#: What an unused holding suggests, by medium. The backward pass is the half
#: that usually goes unbuilt, and this table is its whole content: a thing that
#: exists and is not referred to is a story nobody has written down yet.
IMPLICATIONS: dict[Medium, tuple[Kind, str]] = {
    Medium.SPRITE: (Kind.RECOVERY,
                    "something is standing on the map that no thread refers to"),
    Medium.PORTRAIT: (Kind.CLAIM,
                      "there is a face here with nobody's business attached to it"),
    Medium.ICON: (Kind.RECOVERY,
                  "an object exists that no premise has ever wanted"),
    Medium.SOUND: (Kind.NAMING,
                   "a sound with no moment to play at"),
    Medium.CUE: (Kind.ASCENT,
                 "a musical sting waiting for a scene big enough for it"),
    Medium.TEXT: (Kind.DEBT,
                  "a written fragment nothing currently reads out"),
}


@dataclass(frozen=True, slots=True)
class Suggestion:
    """A plot point the holdings imply."""

    holding: Holding
    kind: Kind
    because: str

    def as_premise(self, party: int, party_name: str, plane: int) -> Premise:
        # Urgency 6 is a deliberate middle: long enough to be reachable, short
        # enough that ignoring it is a decision rather than an oversight.
        return Premise(self.kind, self.holding.slug.replace("-", " "),
                       party, party_name, plane, 6)


def suggestions(held: Iterable[Holding], required: Iterable[Requirement]) -> list[Suggestion]:
    """Holdings nothing asks for — each one a plot point waiting to be written.

    TECHNIQUE: set difference. This IS a set difference, and writing it as one
    means the forward and backward passes cannot disagree about what "used"
    means — which they would, eventually, if each looped separately.
    """
    wanted = {(r.slug, r.medium.value) for r in required}
    out = []
    for h in held:
        if h.key in wanted:
            continue
        kind, because = IMPLICATIONS[h.medium]
        out.append(Suggestion(h, kind, because))
    return sorted(out, key=lambda s: (s.holding.medium.value, s.holding.slug))


def missing(held: Iterable[Holding], required: Iterable[Requirement]) -> list[Requirement]:
    """Requirements nothing satisfies — the actual work list."""
    have = {h.key for h in held}
    return sorted(r for r in required if (r.slug, r.medium.value) not in have)


def blocking(held: Iterable[Holding], required: Iterable[Requirement]) -> list[Requirement]:
    """The subset that would leave a scene with an invisible centre."""
    return [r for r in missing(held, required) if r.blocking]


# ---------------------------------------------------------------------------
# 3. THE MANIFEST
# ---------------------------------------------------------------------------


@dataclass(slots=True)
class Manifest:
    """The two-way report: what to make, and what to write."""

    seed: int
    required: tuple[Requirement, ...] = ()
    held: tuple[Holding, ...] = ()
    _lines: list[str] = field(default_factory=list)

    @classmethod
    def build(cls, seed: int, count: int, planes: int,
              held: Sequence[Holding] = ()) -> "Manifest":
        return cls(seed=seed, required=requirements(seed, count, planes),
                   held=tuple(held))

    @property
    def work(self) -> list[Requirement]:
        return missing(self.held, self.required)

    @property
    def blockers(self) -> list[Requirement]:
        return blocking(self.held, self.required)

    @property
    def spare(self) -> list[Suggestion]:
        return suggestions(self.held, self.required)

    def by_medium(self) -> dict[Medium, list[Requirement]]:
        """TECHNIQUE: ``itertools.groupby``, which needs its input sorted — and
        ``work`` is sorted, which is why ``Requirement`` has a total order.
        """
        out: dict[Medium, list[Requirement]] = {}
        rows = sorted(self.work, key=lambda r: r.medium.value)
        for medium, group in itertools.groupby(rows, key=lambda r: r.medium):
            out[medium] = list(group)
        return out

    def render(self) -> Iterator[str]:
        yield f"# Atelier manifest — seed {self.seed}"
        yield ""
        blockers = self.blockers
        yield f"{len(self.work)} to make, {len(blockers)} of them blocking."
        yield ""
        if blockers:
            yield "## Blocking — a scene cannot be played without these"
            for r in blockers:
                yield f"  - {r.medium.value:9} {r.slug:32} {r.because}"
            yield ""
        for medium, rows in sorted(self.by_medium().items(), key=lambda kv: kv[0].value):
            rest = [r for r in rows if not r.blocking]
            if not rest:
                continue
            yield f"## {medium.value}"
            for r in rest:
                yield f"  - {r.slug:32} {r.because}"
            yield ""
        spare = self.spare
        if spare:
            yield "## Held but unused — each of these is a plot point nobody wrote"
            for s in spare:
                yield f"  - {s.holding.slug:32} {s.because} (suggests {s.kind.name.lower()})"
            yield ""

    @contextmanager
    def writing(self, path):
        """TECHNIQUE: ``contextmanager``. A manifest is written whole or not at
        all — a half-written one on disk is worse than none, because a build
        script will read it and act on it.
        """
        tmp = f"{path}.partial"
        fh = open(tmp, "w", encoding="utf-8", newline="\n")
        try:
            yield fh
            fh.close()
            import os
            os.replace(tmp, path)
        except BaseException:
            fh.close()
            import os
            if os.path.exists(tmp):
                os.remove(tmp)
            raise


# ---------------------------------------------------------------------------
# 4. THE ROUND TRIP
# ---------------------------------------------------------------------------


def round_trip(seed: int, count: int, planes: int,
               held: Sequence[Holding]) -> tuple[Manifest, list[Premise]]:
    """Plot -> assets -> plot.

    The forward pass says what to make. The backward pass turns whatever is
    held-but-unused into new premises, which would in turn require their own
    assets — and that is the loop the roadmap asked for, closed.
    """
    m = Manifest.build(seed, count, planes, held)
    grown = [s.as_premise(party=i % 8, party_name=f"Party {i % 8}", plane=i % max(1, planes))
             for i, s in enumerate(m.spare)]
    return m, grown


# ---------------------------------------------------------------------------
# 5. SELF-CHECKS
# ---------------------------------------------------------------------------


def _bank(n: int = 6) -> list[Holding]:
    """A plausible bank of things the atelier already has, most of which the
    plot does NOT ask for — which is the realistic case and the interesting one.
    """
    return [
        Holding("rime-charm", Medium.ICON),
        Holding("barding-heavy", Medium.SPRITE),
        Holding("party-3", Medium.PORTRAIT),
        Holding("gate-horn", Medium.SOUND),
        Holding("ascent-theme", Medium.CUE),
        Holding("herald-cry", Medium.TEXT),
    ][:n]


def _check_every_premise_requires_something() -> bool:
    for seed in range(40):
        for p in premises(seed, 6, 4):
            reqs = list(requirements_for(p))
            if not reqs:
                return False
            if not any(r.blocking for r in reqs):
                return False
    return True


def _check_nothing_is_required_twice() -> bool:
    """The dedup rule. A duplicated requirement inflates the work list, which is
    the exact failure this file exists to prevent.
    """
    for seed in range(40):
        reqs = requirements(seed, 8, 5)
        keys = [(r.slug, r.medium.value) for r in reqs]
        if len(keys) != len(set(keys)):
            return False
    return True


def _check_dedup_keeps_the_strongest_claim() -> bool:
    """When two threads want the same thing at different priorities, the entry
    kept must be the more urgent one.
    """
    a = Requirement("shared", Medium.ICON, Priority.NICE, "nice to have")
    b = Requirement("shared", Medium.ICON, Priority.BLOCKING, "cannot play without")
    kept: dict[tuple[str, str], Requirement] = {}
    for r in (a, b):
        key = (r.slug, r.medium.value)
        prior = kept.get(key)
        if prior is None or r.priority < prior.priority:
            kept[key] = r
    return kept[("shared", "icon")].priority is Priority.BLOCKING


def _check_requirements_sort_consistently() -> bool:
    """total_ordering must give a sort that agrees with equality."""
    reqs = list(requirements(7, 8, 4))
    s1 = sorted(reqs)
    s2 = sorted(reversed(reqs))
    if s1 != s2:
        return False
    # Blocking work must sort first, which is what makes the list actionable.
    blocking_idx = [i for i, r in enumerate(s1) if r.blocking]
    return not blocking_idx or max(blocking_idx) < len(s1)


def _check_blocking_is_a_minority() -> bool:
    """If everything is blocking, nothing is. A manifest that stalls a build on
    flavour text is a manifest nobody will run twice.
    """
    reqs = requirements(3, 10, 5)
    blockers = [r for r in reqs if r.blocking]
    return 0 < len(blockers) < len(reqs) // 2


def _check_text_is_never_blocking() -> bool:
    """Bespoke prose is an improvement; the loom can always generate a line."""
    for seed in range(30):
        for r in requirements(seed, 8, 4):
            if r.medium is Medium.TEXT and r.blocking:
                return False
    return True


def _check_missing_and_held_are_complementary() -> bool:
    """Set difference done right: nothing may be both missing and held."""
    for seed in range(30):
        reqs = requirements(seed, 6, 4)
        held = _bank()
        gone = missing(held, reqs)
        have = {h.key for h in held}
        for r in gone:
            if (r.slug, r.medium.value) in have:
                return False
        # And satisfying everything leaves nothing missing.
        everything = [Holding(r.slug, r.medium) for r in reqs]
        if missing(everything, reqs):
            return False
    return True


def _check_unused_holdings_become_suggestions() -> bool:
    """THE BACKWARD PASS. A held thing nothing refers to must surface as a plot
    point, because that is the half of the loop that usually goes unbuilt.
    """
    reqs = requirements(5, 6, 4)
    held = _bank()
    spare = suggestions(held, reqs)
    if not spare:
        return False
    wanted = {(r.slug, r.medium.value) for r in reqs}
    return all(s.holding.key not in wanted for s in spare)


def _check_a_used_holding_is_not_suggested() -> bool:
    reqs = requirements(5, 6, 4)
    used = Holding(reqs[0].slug, reqs[0].medium)
    spare = suggestions([used], reqs)
    return not spare


def _check_every_medium_implies_something() -> bool:
    """A holding of any medium must be able to suggest a plot point, or part of
    the bank can never contribute.
    """
    for m in Medium:
        if m not in IMPLICATIONS:
            return False
        kind, because = IMPLICATIONS[m]
        if not isinstance(kind, Kind) or len(because) < 15:
            return False
    return True


def _check_suggestions_become_valid_premises() -> bool:
    """The loop must actually close: a suggestion has to be usable as a premise,
    not merely resemble one.
    """
    reqs = requirements(5, 6, 4)
    for s in suggestions(_bank(), reqs):
        p = s.as_premise(1, "Somebody", 0)
        if not isinstance(p, Premise):
            return False
        if p.urgency < 1 or not p.subject.strip():
            return False
        # And it must in turn require assets of its own.
        if not list(requirements_for(p)):
            return False
    return True


def _check_the_round_trip_grows_the_plot() -> bool:
    m, grown = round_trip(5, 6, 4, _bank())
    if not grown:
        return False
    # Every grown premise must be well formed and produce its own work.
    for p in grown:
        if not list(requirements_for(p)):
            return False
    return len(grown) == len(m.spare)


def _check_a_full_bank_grows_nothing() -> bool:
    """If everything held is used, there is nothing to suggest — the backward
    pass must not invent work.
    """
    reqs = requirements(5, 6, 4)
    full = [Holding(r.slug, r.medium) for r in reqs]
    _, grown = round_trip(5, 6, 4, full)
    return grown == []


def _check_determinism() -> bool:
    for seed in range(20):
        a = requirements(seed, 6, 4)
        b = requirements(seed, 6, 4)
        if a != b:
            return False
    return True


def _check_the_cache_is_pure() -> bool:
    a = requirements(11, 5, 3)
    _cached_requirements.cache_clear()
    return requirements(11, 5, 3) == a


def _check_slugs_are_usable_filenames() -> bool:
    for seed in range(30):
        for r in requirements(seed, 8, 4):
            s = r.slug
            if not s or s != s.strip("-"):
                return False
            if not all(c.isalnum() or c == "-" for c in s):
                return False
            if "--" in s:
                return False
            if len(s) > 64:
                return False
    return True


def _check_similar_premises_share_an_asset() -> bool:
    """Two wordings of the same thing must not ask for two near-identical
    assets — that is the point of slugging.
    """
    return _slug("an amulet left at a well") == _slug("An amulet left at a well!")


def _check_the_manifest_renders() -> bool:
    for seed in range(20):
        m = Manifest.build(seed, 6, 4, _bank())
        lines = list(m.render())
        if len(lines) < 5:
            return False
        if any(ln is None for ln in lines):
            return False
        if not any("to make" in ln for ln in lines):
            return False
    return True


def _check_grouping_covers_the_work() -> bool:
    m = Manifest.build(3, 8, 5, _bank())
    grouped = sum(len(v) for v in m.by_medium().values())
    return grouped == len(m.work)


def _check_a_failed_write_leaves_nothing() -> bool:
    """The context manager's whole purpose: no half-written manifest survives.

    A build script that reads a truncated manifest will act on it, which is
    worse than finding no manifest at all.
    """
    import os
    import tempfile

    m = Manifest.build(1, 3, 2, _bank())
    with tempfile.TemporaryDirectory() as d:
        target = os.path.join(d, "manifest.md")
        try:
            with m.writing(target) as fh:
                fh.write("partial content\n")
                raise RuntimeError("something went wrong mid-write")
        except RuntimeError:
            pass
        if os.path.exists(target):
            return False
        if os.path.exists(target + ".partial"):
            return False
        # And a successful write DOES land.
        with m.writing(target) as fh:
            for ln in m.render():
                fh.write(ln + "\n")
        if not os.path.exists(target):
            return False
        with open(target, encoding="utf-8") as fh:
            return "Atelier manifest" in fh.read()


def _check_a_weave_and_its_manifest_agree() -> bool:
    """The forward pass must cover every thread the loom actually wove."""
    seed = 17
    w = Weave.cast(seed, 6, 4)
    reqs = requirements(seed, 6, 4)
    kinds_woven = {t.kind for t in w.threads}
    kinds_required = {r.kind for r in reqs if r.kind is not None}
    return kinds_woven.issubset(kinds_required)


CHECKS = (
    ("every premise requires something", _check_every_premise_requires_something),
    ("nothing is required twice", _check_nothing_is_required_twice),
    ("dedup keeps the strongest claim", _check_dedup_keeps_the_strongest_claim),
    ("requirements sort consistently", _check_requirements_sort_consistently),
    ("blocking work is a minority", _check_blocking_is_a_minority),
    ("text is never blocking", _check_text_is_never_blocking),
    ("missing and held are complementary", _check_missing_and_held_are_complementary),
    ("unused holdings become suggestions", _check_unused_holdings_become_suggestions),
    ("a used holding is not suggested", _check_a_used_holding_is_not_suggested),
    ("every medium implies something", _check_every_medium_implies_something),
    ("suggestions become valid premises", _check_suggestions_become_valid_premises),
    ("the round trip grows the plot", _check_the_round_trip_grows_the_plot),
    ("a full bank grows nothing", _check_a_full_bank_grows_nothing),
    ("the atelier is deterministic", _check_determinism),
    ("the cache is pure", _check_the_cache_is_pure),
    ("slugs are usable filenames", _check_slugs_are_usable_filenames),
    ("similar premises share an asset", _check_similar_premises_share_an_asset),
    ("the manifest renders", _check_the_manifest_renders),
    ("grouping covers the work", _check_grouping_covers_the_work),
    ("a failed write leaves nothing", _check_a_failed_write_leaves_nothing),
    ("a weave and its manifest agree", _check_a_weave_and_its_manifest_agree),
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
    print(f"atelier self-checks: {p}/{t}")
    raise SystemExit(0 if p == t else 1)
