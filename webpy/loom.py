"""THE LOOM — where a run's plot is woven before the player arrives.

WHY THIS IS IN PYTHON (the technique citation — see POLYGLOT ROADMAP §--brag)
=============================================================================
v2.20. Ten other languages in this project RESOLVE things: Odin settles a
battle, Rust runs a duel, C# remembers what happened afterwards. Every one of
them answers a question the game asks at runtime.

This one asks the questions.

A plot thread is a premise that acquires complications and eventually resolves,
and the natural way to express that is as a LAZY SEQUENCE that is pulled on
when the game needs the next beat — not a table of pre-baked quests. Python's
generators are exactly that, and the rest of the language is unusually good at
the shape of this problem:

    ``dataclasses``      A thread, a beat and a premise are frozen records with
                         real ``__eq__`` and ``__repr__`` for nothing.
    ``generators``       A thread YIELDS beats. The plot is pulled, not pushed,
                         so an unfinished thread costs one beat of memory
                         rather than a materialised list of everything that
                         might happen.
    ``match``            Python 3.10 structural pattern matching over beat kinds
                         — capture patterns, class patterns and guards — which
                         reads as the rules it encodes.
    ``itertools``        Weaving several threads into one run is
                         ``round_robin``; premises are combinations; the whole
                         weave is a chain.
    ``functools``        ``lru_cache`` on the expensive derivations,
                         ``reduce`` for the settlement.
    ``Protocol``         Structural typing: anything with ``beats()`` is a
                         thread, so the game can add thread kinds without
                         touching this file.
    ``enum``             Kinds and stages, named once.
    ``__slots__``        The mutable weaver is allocated per run and touched per
                         beat.

THE RULE THIS FILE ENFORCES:

    EVERY THREAD MUST BE ABLE TO END, AND MUST BE ABLE TO END BADLY.

A plot generator that can only produce successes is a quest log. One that can
stall forever is a bug. Both are checked below rather than intended.

Deterministic: given a seed, the same weave. Nothing here uses ``random``.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass, field, replace
from enum import Enum, auto
from functools import lru_cache, reduce
from typing import Iterable, Iterator, Protocol, Sequence

# ---------------------------------------------------------------------------
# 0. DETERMINISM
# ---------------------------------------------------------------------------

MASK = 0xFFFFFFFF


def mix(seed: int, a: int, b: int) -> int:
    """The same mixer every other graft in this project uses.

    Kept identical on purpose: a thread woven in Python and re-derived in the
    JS twin must produce the same plot, and a different mixer would be a
    difference nobody would find for months.
    """
    x = (seed ^ ((a * 374761393) & MASK) ^ ((b * 668265263) & MASK)) & MASK
    x = (x * 2246822519) & MASK
    x ^= x >> 15
    x = (x * 3266489917) & MASK
    x ^= x >> 13
    return x & MASK


def pick(seq: Sequence, seed: int, a: int, b: int = 0):
    """Deterministic choice from a sequence."""
    if not seq:
        raise ValueError("cannot pick from an empty sequence")
    return seq[mix(seed, a, b) % len(seq)]


# ---------------------------------------------------------------------------
# 1. THE VOCABULARY
# ---------------------------------------------------------------------------


class Kind(Enum):
    """What a thread is fundamentally about."""

    RECOVERY = auto()      # something was lost and should not have been
    CLAIM = auto()         # somebody wants what you have
    DEBT = auto()          # you owe, or are owed
    FEUD = auto()          # it has become personal
    ASCENT = auto()        # somebody is rising, and it may be you
    NAMING = auto()        # a thing without a name acquires one
    SUCCESSION = auto()    # a seat is about to be empty


class Stage(Enum):
    SEEDED = auto()        # the premise exists; nobody has acted
    OPEN = auto()          # in play
    COMPLICATED = auto()   # in play, and worse
    RESOLVED = auto()      # ended well
    SOURED = auto()        # ended badly
    ABANDONED = auto()     # ended by neglect, which is its own ending


ENDINGS = frozenset({Stage.RESOLVED, Stage.SOURED, Stage.ABANDONED})


class BeatKind(Enum):
    PREMISE = auto()
    APPROACH = auto()
    COMPLICATION = auto()
    REVERSAL = auto()
    CHOICE = auto()
    SETTLEMENT = auto()


@dataclass(frozen=True, slots=True)
class Beat:
    """One moment in a thread. Frozen: a beat that has happened cannot change."""

    kind: BeatKind
    turn: int
    text: str
    weight: int = 0
    party: int = -1
    stage: Stage = Stage.OPEN

    @property
    def ends_it(self) -> bool:
        return self.stage in ENDINGS


@dataclass(frozen=True, slots=True)
class Premise:
    """What a thread starts from."""

    kind: Kind
    subject: str          # the thing at issue
    party: int            # whose business it is
    party_name: str
    plane: int
    urgency: int          # turns before neglect starts to matter

    def __post_init__(self) -> None:
        if self.urgency < 1:
            raise ValueError("a premise with no urgency can never be abandoned")


# ---------------------------------------------------------------------------
# 2. THE MATERIAL
#
# Deliberately generic and drawn from the common stock. Nothing here is lifted
# from any published setting; the shapes are the ones every folk tale has.
# ---------------------------------------------------------------------------

SUBJECTS: dict[Kind, tuple[str, ...]] = {
    Kind.RECOVERY: (
        "an amulet left at a well two planes back",
        "a barding sold that should not have been",
        "a rider's blazon, taken as a trophy",
        "a mount's papers, lost in a fire",
        "a charm buried with somebody who is not dead",
    ),
    Kind.CLAIM: (
        "the mail shirt you are wearing",
        "the device on your saddle",
        "the mount itself",
        "a writ you were given and never read",
        "a seat you did not know you had a claim to",
    ),
    Kind.DEBT: (
        "a promise sworn at a ford",
        "a wager taken in the lists",
        "a hall's hospitality, unrepaid",
        "a bond entered on your behalf",
        "a tithe nobody mentioned at the time",
    ),
    Kind.FEUD: (
        "a course run dishonestly",
        "a horse struck in the lists",
        "an insult given in front of witnesses",
        "a refusal at a lord's own table",
        "an accusation nobody has withdrawn",
    ),
    Kind.ASCENT: (
        "a vacant stewardship",
        "a bench at the assize",
        "a march nobody is holding",
        "a house with no heir riding",
        "a writ of seizin, unsigned",
    ),
    Kind.NAMING: (
        "a mount that answers to nothing",
        "a blade with a name nobody will say",
        "a hall whose name changed and did not stick",
        "a rider known only by their colours",
        "a plane the maps disagree about",
    ),
    Kind.SUCCESSION: (
        "an old lord with three claimants",
        "a seat held by a minor",
        "a hall whose steward has stopped writing",
        "a wardship about to lapse",
        "a house that has outlived its purpose",
    ),
}

COMPLICATIONS: tuple[str, ...] = (
    "somebody else wants it, and got there first",
    "the person who asked has stopped answering",
    "it turns out to belong to a third party nobody mentioned",
    "the date has passed and nobody said so",
    "a herald has entered it on the roll, which makes it everyone's business",
    "the plane it is on has changed hands",
    "the only witness has been bought",
    "it was never lost; it was moved",
    "a rival has made the same claim, louder",
    "the Chancery has an opinion about it",
    "it is worth far more than anyone said",
    "the party who asked is not who they said they were",
)

REVERSALS: tuple[str, ...] = (
    "the one who asked was the one who took it",
    "settling it would cost more than losing it",
    "the wronged party would rather it stayed unsettled",
    "you have already been paid, and did not notice",
    "your own house is on the other side of it",
    "the thing at issue no longer exists",
)

CHOICES: tuple[tuple[str, str], ...] = (
    ("return it and say nothing", "keep it and say nothing"),
    ("settle it publicly", "settle it quietly"),
    ("take the standing", "take the coin"),
    ("keep faith with the one who asked", "keep faith with the one who was wronged"),
    ("let it go", "make it a feud"),
)


# ---------------------------------------------------------------------------
# 3. A THREAD
#
# TECHNIQUE: generators. A thread yields beats when pulled and holds no list of
# what has not happened yet.
# ---------------------------------------------------------------------------


class Thread(Protocol):
    """TECHNIQUE: Protocol. Structural typing — anything that can produce beats
    and report a stage is a thread, so new thread kinds can be added elsewhere
    without this file knowing about them.
    """

    def beats(self, start: int) -> Iterator[Beat]: ...

    @property
    def kind(self) -> Kind: ...


@dataclass(slots=True)
class WovenThread:
    """The standard thread: premise, approach, trouble, a choice, a settlement."""

    premise: Premise
    seed: int
    _stage: Stage = Stage.SEEDED
    _beats: list[Beat] = field(default_factory=list)

    @property
    def kind(self) -> Kind:
        return self.premise.kind

    @property
    def stage(self) -> Stage:
        return self._stage

    @property
    def finished(self) -> bool:
        return self._stage in ENDINGS

    @property
    def history(self) -> tuple[Beat, ...]:
        return tuple(self._beats)

    def beats(self, start: int = 0) -> Iterator[Beat]:
        """Yield this thread's beats, one at a time.

        The generator is the design: nothing below turn N is computed until the
        game asks for it, so a thread the player never touches costs a premise
        and nothing else. It is also why a thread can be abandoned — the
        generator simply stops being pulled.
        """
        p = self.premise
        turn = start

        b = Beat(BeatKind.PREMISE, turn,
                 f"{p.party_name} raises the matter of {p.subject}.",
                 weight=0, party=p.party, stage=Stage.OPEN)
        self._stage = Stage.OPEN
        self._beats.append(b)
        yield b

        turn += 1 + (mix(self.seed, turn, p.party) % 3)
        b = Beat(BeatKind.APPROACH, turn,
                 f"You could reach {p.subject} inside {p.urgency} turns, "
                 f"if nothing else happens.",
                 weight=1, party=p.party, stage=Stage.OPEN)
        self._beats.append(b)
        yield b

        # How many complications: one to three, deterministically. Never zero —
        # a thread with no trouble is an errand, and the game already has those.
        how_many = 1 + (mix(self.seed, 7, p.party) % 3)
        for i in range(how_many):
            turn += 1 + (mix(self.seed, turn + i, i) % 4)
            text = pick(COMPLICATIONS, self.seed, turn, i)
            self._stage = Stage.COMPLICATED
            b = Beat(BeatKind.COMPLICATION, turn, text,
                     weight=-2, party=p.party, stage=Stage.COMPLICATED)
            self._beats.append(b)
            yield b

        # A reversal, sometimes. Roughly a third of threads.
        if mix(self.seed, 31, p.party) % 3 == 0:
            turn += 2
            b = Beat(BeatKind.REVERSAL, turn,
                     pick(REVERSALS, self.seed, turn, 3),
                     weight=-4, party=p.party, stage=Stage.COMPLICATED)
            self._beats.append(b)
            yield b

        turn += 1
        left, right = pick(CHOICES, self.seed, turn, 5)
        b = Beat(BeatKind.CHOICE, turn, f"You can {left}, or {right}.",
                 weight=0, party=p.party, stage=Stage.COMPLICATED)
        self._beats.append(b)
        yield b

        turn += 1
        self._stage = self._settle()
        b = Beat(BeatKind.SETTLEMENT, turn, self._closing(), weight=self._payoff(),
                 party=p.party, stage=self._stage)
        self._beats.append(b)
        yield b

    def _settle(self) -> Stage:
        """How it ends if it is seen through.

        TECHNIQUE: ``match`` with class patterns and guards. Roughly a third of
        threads sour, because a plot generator that can only succeed is a quest
        log with extra steps.
        """
        roll = mix(self.seed, 101, self.premise.party) % 100
        match self.premise:
            case Premise(kind=Kind.FEUD):
                # A feud is the hardest thing to end well, and should be.
                return Stage.RESOLVED if roll < 35 else Stage.SOURED
            case Premise(kind=Kind.SUCCESSION) if roll < 25:
                return Stage.SOURED
            case Premise(kind=Kind.ASCENT) if roll < 40:
                return Stage.SOURED
            case Premise(urgency=u) if u <= 3 and roll < 45:
                # A tight deadline sours more often, which is what a deadline is.
                return Stage.SOURED
            case _:
                return Stage.RESOLVED if roll < 68 else Stage.SOURED

    def _payoff(self) -> int:
        base = {
            Kind.RECOVERY: 8,
            Kind.CLAIM: 6,
            Kind.DEBT: 5,
            Kind.FEUD: 12,
            Kind.ASCENT: 20,
            Kind.NAMING: 6,
            Kind.SUCCESSION: 16,
        }[self.premise.kind]
        return base if self._stage is Stage.RESOLVED else -(base // 2 + 1)

    def _closing(self) -> str:
        match self._stage:
            case Stage.RESOLVED:
                return f"The matter of {self.premise.subject} is closed, and closed well."
            case Stage.SOURED:
                return (f"The matter of {self.premise.subject} is closed. "
                        f"{self.premise.party_name} will not forget how.")
            case _:
                return f"The matter of {self.premise.subject} simply stops being raised."

    def abandon(self) -> Beat:
        """Nobody came. Abandonment is an ENDING, not a stall — a thread that
        can be left open forever is a thread that leaks.
        """
        if self.finished:
            return self._beats[-1]
        self._stage = Stage.ABANDONED
        turn = self._beats[-1].turn + self.premise.urgency if self._beats else self.premise.urgency
        b = Beat(BeatKind.SETTLEMENT, turn,
                 f"Nobody came about {self.premise.subject}. "
                 f"{self.premise.party_name} drew their own conclusions.",
                 weight=-3, party=self.premise.party, stage=Stage.ABANDONED)
        self._beats.append(b)
        return b


# ---------------------------------------------------------------------------
# 4. PREMISES
# ---------------------------------------------------------------------------

PARTY_NAMES: tuple[str, ...] = (
    "Aldis of the Low Ford", "Bree Marchwarden", "Corran of Nine Wells",
    "Delve the Younger", "Esker of the Ash Gate", "Fallow Longtally",
    "Garrow of Rime Hollow", "Hulme the Quiet",
)


@lru_cache(maxsize=512)
def premise_for(seed: int, index: int, plane: int) -> Premise:
    """TECHNIQUE: ``lru_cache``. A premise is asked for repeatedly while a weave
    is inspected, and deriving it is pure — so it is memoised rather than
    recomputed, and the cache is safe precisely BECAUSE it is deterministic.
    """
    kinds = tuple(Kind)
    kind = kinds[mix(seed, index, plane) % len(kinds)]
    subject = pick(SUBJECTS[kind], seed, index, 11)
    party = mix(seed, index, 23) % len(PARTY_NAMES)
    urgency = 3 + (mix(seed, index, 41) % 12)
    return Premise(kind, subject, party, PARTY_NAMES[party], plane, urgency)


def premises(seed: int, count: int, planes: int) -> Iterator[Premise]:
    """A run's worth of premises, one plane at a time."""
    for i in range(count):
        yield premise_for(seed, i, i % max(1, planes))


# ---------------------------------------------------------------------------
# 5. THE WEAVE
#
# TECHNIQUE: itertools. Several threads become one run by interleaving, and
# that is ``round_robin`` rather than a hand-written scheduler.
# ---------------------------------------------------------------------------


def round_robin(*iterables: Iterable) -> Iterator:
    """Interleave, dropping each iterable as it is exhausted.

    The classic itertools recipe. It is here rather than imported because the
    stdlib does not ship it, and because interleaving IS the weave: threads
    should advance together so a run reads as several things happening at once
    rather than one thing at a time.
    """
    pending = len(iterables)
    nexts = itertools.cycle(iter(it).__next__ for it in iterables)
    while pending:
        try:
            for nxt in nexts:
                yield nxt()
        except StopIteration:
            pending -= 1
            nexts = itertools.cycle(itertools.islice(nexts, pending))


@dataclass(slots=True)
class Weave:
    """A run's plot: several threads, advanced together."""

    seed: int
    threads: list[WovenThread] = field(default_factory=list)

    @classmethod
    def cast(cls, seed: int, count: int, planes: int) -> "Weave":
        w = cls(seed=seed)
        for i, p in enumerate(premises(seed, count, planes)):
            w.threads.append(WovenThread(premise=p, seed=mix(seed, i, 97)))
        return w

    def run(self, start: int = 0) -> Iterator[Beat]:
        """Every thread, interleaved. Lazy the whole way down."""
        return round_robin(*(t.beats(start + i) for i, t in enumerate(self.threads)))

    def play(self, start: int = 0) -> list[Beat]:
        return list(self.run(start))

    @property
    def open_threads(self) -> list[WovenThread]:
        return [t for t in self.threads if not t.finished]

    def sweep(self, now: int) -> list[Beat]:
        """Abandon whatever has gone past its urgency. This is what stops the
        weave growing without bound over a long run.
        """
        out = []
        for t in self.threads:
            if t.finished or not t.history:
                continue
            if now - t.history[0].turn > t.premise.urgency * 3:
                out.append(t.abandon())
        return out

    def settlement(self) -> int:
        """TECHNIQUE: ``reduce``. The whole weave's standing, in one fold."""
        return reduce(lambda acc, b: acc + b.weight,
                      itertools.chain.from_iterable(t.history for t in self.threads), 0)

    def by_kind(self) -> dict[Kind, list[WovenThread]]:
        out: dict[Kind, list[WovenThread]] = {}
        for t in self.threads:
            out.setdefault(t.kind, []).append(t)
        return out

    def tally(self) -> dict[Stage, int]:
        counts: dict[Stage, int] = {s: 0 for s in Stage}
        for t in self.threads:
            counts[t.stage] += 1
        return counts


# ---------------------------------------------------------------------------
# 6. TELLING IT
# ---------------------------------------------------------------------------


def narrate(weave: Weave, limit: int = 40) -> Iterator[str]:
    """The weave as lines. TECHNIQUE: ``match`` over beat kinds, with a guard on
    the settlement so a good ending and a bad one do not read the same.
    """
    for beat in itertools.islice(weave.run(), limit):
        match beat:
            case Beat(kind=BeatKind.PREMISE, text=t):
                yield f"  · {t}"
            case Beat(kind=BeatKind.COMPLICATION, text=t):
                yield f"    ...except {t}."
            case Beat(kind=BeatKind.REVERSAL, text=t):
                yield f"    AND THEN: {t}."
            case Beat(kind=BeatKind.CHOICE, text=t):
                yield f"    > {t}"
            case Beat(kind=BeatKind.SETTLEMENT, stage=Stage.RESOLVED, text=t):
                yield f"  = {t}"
            case Beat(kind=BeatKind.SETTLEMENT, text=t):
                yield f"  x {t}"
            case Beat(text=t):
                yield f"    {t}"


# ---------------------------------------------------------------------------
# 7. SELF-CHECKS
# ---------------------------------------------------------------------------


def _check_every_thread_ends() -> bool:
    """A thread pulled to exhaustion must reach an ending. A generator that can
    run forever is the worst possible bug here, because it would hang the run
    loop rather than produce a wrong answer.
    """
    for seed in range(60):
        w = Weave.cast(seed, 6, 5)
        for t in w.threads:
            beats = list(t.beats())
            if not beats:
                return False
            if not beats[-1].ends_it:
                return False
            if not t.finished:
                return False
    return True


def _check_threads_can_end_badly() -> bool:
    """And must be ABLE to. A generator that only succeeds is a quest log."""
    stages = set()
    for seed in range(120):
        w = Weave.cast(seed, 8, 5)
        for t in w.threads:
            list(t.beats())
            stages.add(t.stage)
    return Stage.RESOLVED in stages and Stage.SOURED in stages


def _check_souring_is_not_rare() -> bool:
    """Roughly a third should sour. Not exact, but neither vanishing nor most."""
    resolved = soured = 0
    for seed in range(200):
        w = Weave.cast(seed, 5, 5)
        for t in w.threads:
            list(t.beats())
            if t.stage is Stage.RESOLVED:
                resolved += 1
            elif t.stage is Stage.SOURED:
                soured += 1
    total = resolved + soured
    if total == 0:
        return False
    share = soured / total
    return 0.15 < share < 0.65


def _check_feuds_are_hardest() -> bool:
    """A feud must sour more often than a recovery, or the kinds are cosmetic."""
    def share(kind: Kind) -> float:
        good = bad = 0
        for seed in range(400):
            p = Premise(kind, "a thing", 0, "Somebody", 0, 8)
            t = WovenThread(premise=p, seed=seed)
            list(t.beats())
            if t.stage is Stage.RESOLVED:
                good += 1
            else:
                bad += 1
        return bad / max(1, good + bad)

    return share(Kind.FEUD) > share(Kind.RECOVERY)


def _check_every_thread_has_trouble() -> bool:
    """No thread may run premise-to-settlement with nothing in between."""
    for seed in range(60):
        w = Weave.cast(seed, 6, 4)
        for t in w.threads:
            beats = list(t.beats())
            kinds = [b.kind for b in beats]
            if BeatKind.COMPLICATION not in kinds:
                return False
            if BeatKind.CHOICE not in kinds:
                return False
    return True


def _check_beats_move_forward() -> bool:
    """Turns must never go backwards within a thread."""
    for seed in range(60):
        w = Weave.cast(seed, 6, 4)
        for t in w.threads:
            last = -1
            for b in t.beats():
                if b.turn < last:
                    return False
                last = b.turn
    return True


def _check_determinism() -> bool:
    """The same seed must weave the same plot, or nothing can be saved."""
    for seed in range(30):
        a = [(b.kind, b.turn, b.text) for b in Weave.cast(seed, 5, 4).run()]
        b = [(b.kind, b.turn, b.text) for b in Weave.cast(seed, 5, 4).run()]
        if a != b:
            return False
    return True


def _check_different_seeds_differ() -> bool:
    """And different seeds must NOT. A deterministic generator that ignores its
    seed is deterministic and useless.
    """
    seen = set()
    for seed in range(40):
        seen.add(tuple(b.text for b in Weave.cast(seed, 4, 4).run()))
    return len(seen) > 30


def _check_abandonment_is_an_ending() -> bool:
    """A neglected thread must close rather than stay open forever."""
    w = Weave.cast(7, 5, 4)
    for t in w.threads:
        next(t.beats())          # start it and walk away
    swept = w.sweep(now=10_000)
    if not swept:
        return False
    if w.open_threads:
        return False
    return all(b.stage is Stage.ABANDONED for b in swept)


def _check_abandoning_twice_is_harmless() -> bool:
    w = Weave.cast(3, 2, 2)
    t = w.threads[0]
    list(t.beats())
    before = t.stage
    t.abandon()
    return t.stage is before


def _check_lazy_threads_cost_nothing() -> bool:
    """A thread that is never pulled must have no history — the whole argument
    for generators over pre-baked tables.
    """
    w = Weave.cast(11, 20, 6)
    if any(t.history for t in w.threads):
        return False
    gen = w.threads[0].beats()
    next(gen)
    return len(w.threads[0].history) == 1


def _check_round_robin_interleaves() -> bool:
    """The weave must advance threads together, not one at a time."""
    w = Weave.cast(5, 3, 3)
    parties = [b.party for b in itertools.islice(w.run(), 3)]
    return len(set(parties)) == 3


def _check_round_robin_loses_nothing() -> bool:
    """Interleaving must not drop or duplicate a beat."""
    w = Weave.cast(9, 4, 4)
    woven = w.play()
    direct = []
    w2 = Weave.cast(9, 4, 4)
    for t in w2.threads:
        direct.extend(t.beats())
    return len(woven) == len(direct)


def _check_premises_are_cached_and_pure() -> bool:
    """lru_cache is only safe because the derivation is pure. Verified rather
    than assumed, since a cache over an impure function is a very quiet bug.
    """
    a = premise_for(42, 3, 2)
    b = premise_for(42, 3, 2)
    if a is not b:            # same object: the cache is working
        return False
    premise_for.cache_clear()
    c = premise_for(42, 3, 2)
    return c == a             # and it recomputes to the same value


def _check_every_kind_can_appear() -> bool:
    kinds = set()
    for seed in range(120):
        for p in premises(seed, 8, 5):
            kinds.add(p.kind)
    return kinds == set(Kind)


def _check_every_kind_has_material() -> bool:
    for k in Kind:
        if k not in SUBJECTS or not SUBJECTS[k]:
            return False
        if any(not s.strip() for s in SUBJECTS[k]):
            return False
    return True


def _check_a_premise_must_be_urgent() -> bool:
    """A premise with no urgency could never be abandoned, so it is refused at
    construction rather than silently accepted.
    """
    try:
        Premise(Kind.CLAIM, "a thing", 0, "Somebody", 0, 0)
    except ValueError:
        return True
    return False


def _check_beats_are_immutable() -> bool:
    b = Beat(BeatKind.PREMISE, 1, "x")
    try:
        b.turn = 5        # type: ignore[misc]
    except Exception:
        return True
    return False


def _check_narration_survives_anything() -> bool:
    for seed in range(20):
        lines = list(narrate(Weave.cast(seed, 5, 4)))
        if not lines:
            return False
        if any(not ln.strip() for ln in lines):
            return False
    return True


def _check_settlement_reflects_outcomes() -> bool:
    """A weave of successes must settle above a weave of failures."""
    best = worst = None
    for seed in range(200):
        w = Weave.cast(seed, 6, 4)
        w.play()
        s = w.settlement()
        best = s if best is None else max(best, s)
        worst = s if worst is None else min(worst, s)
    return best is not None and worst is not None and best > worst


def _check_tally_adds_up() -> bool:
    for seed in range(30):
        w = Weave.cast(seed, 7, 4)
        w.play()
        t = w.tally()
        if sum(t.values()) != len(w.threads):
            return False
        if t[Stage.SEEDED] != 0:
            return False
    return True


CHECKS = (
    ("every thread ends", _check_every_thread_ends),
    ("threads can end badly", _check_threads_can_end_badly),
    ("souring is neither rare nor usual", _check_souring_is_not_rare),
    ("feuds are hardest to close", _check_feuds_are_hardest),
    ("every thread has trouble in it", _check_every_thread_has_trouble),
    ("beats move forward", _check_beats_move_forward),
    ("the weave is deterministic", _check_determinism),
    ("different seeds differ", _check_different_seeds_differ),
    ("abandonment is an ending", _check_abandonment_is_an_ending),
    ("abandoning twice is harmless", _check_abandoning_twice_is_harmless),
    ("unpulled threads cost nothing", _check_lazy_threads_cost_nothing),
    ("round robin interleaves", _check_round_robin_interleaves),
    ("round robin loses nothing", _check_round_robin_loses_nothing),
    ("premises are cached and pure", _check_premises_are_cached_and_pure),
    ("every kind can appear", _check_every_kind_can_appear),
    ("every kind has material", _check_every_kind_has_material),
    ("a premise must be urgent", _check_a_premise_must_be_urgent),
    ("beats are immutable", _check_beats_are_immutable),
    ("narration survives anything", _check_narration_survives_anything),
    ("settlement reflects outcomes", _check_settlement_reflects_outcomes),
    ("the tally adds up", _check_tally_adds_up),
)


def run_checks() -> tuple[int, int]:
    passed = 0
    for name, fn in CHECKS:
        try:
            ok = fn()
        except Exception as exc:            # noqa: BLE001 - a check that throws failed
            print(f"  THREW {name}: {exc!r}")
            ok = False
        if ok:
            passed += 1
        else:
            print(f"  FAIL {name}")
    return passed, len(CHECKS)


if __name__ == "__main__":
    p, t = run_checks()
    print(f"loom self-checks: {p}/{t}")
    raise SystemExit(0 if p == t else 1)
