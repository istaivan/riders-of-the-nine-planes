# BREADCRUMB — v10.87 (2026-10-17, Claude) — the town's errand: a short § that unlocks the press, and Y at a town treats

## What Douglas reported, and what the code was doing

> "people get really frustrated when they try to press a town and you send them out to a spot where theres a section-symbol thing but going across the symbol to activate it, Does Nothing or sends them frustratingly on a chain"

From reading the code, not guessing:

1. Riding into a town printed "Y to treat · T press".
2. In the same step, about one arrival in three, `offerCommission` filed paid work in the log only, ending "Y to take it on".
3. The Y handler answered a waiting commission before anything else, so the Y meant to treat took the commission and put a § far out on the March.
4. That § is paid work for a trade in the riding (a chirurgeon, a hedge-witch). With nobody of that trade it "did nothing", and it never touched the press.

What a press actually weighs (`townPressCtx`): the town's regard, a sworn lord's oath, the rider's standing, and the town's size. Before any of that, the riding must be big enough to press at all.

## What he asked for

> "have the section symbol be an autoquest but it needs to be linear and a short enough quest to unlock ability to press a town"; "something be a Challenge they have to Do like fight a small battle or a puzzle"; "as simple as letting someone have an item from the pack too"; "a variety of plausible things to perform that Already Work in the Mechanics of the Game".

## What v10.87 does (`_out/graft_commission_clear_v1087.py`, `_out/graft_errand_rename_v1087.py`, `_out/graft_errand_short_v1087.py`)

- **Y on a town's square treats, always.** Paid work is taken with Y off the town. The offer is now in the message bar too, and says it is not part of pressing any town.
- **A press that does not take names the town's errand.** It is one §, 3 to 7 squares from the gate, given with its direction ("Their price: …, at the § 3 squares north-west of the gate. Do it, come back, press T: they come over."). At the § is one challenge, picked from mechanics that already work:
  - **a small fight:** `caravans.clash`, a band at 0.6 of your road strength;
  - **the reeve's tally:** a three-term number sequence, answered 1, 2 or 3;
  - **a gift from the pack:** `takeFromPack`, the least-worth piece you carry;
  - **a small toll:** `spendPurse`, 2 + depth essence or twice that in coin;
  - **a job for a craft in the riding:** offered only when somebody has one.

  Done once, the next T at that town brings it over (`annexTown`).
- **Nothing dead-ends.** A lost fight costs 20% HP and you ride onto the § again. A wrong tally costs one step of travel and gives a fresh one. "n" leaves it for later. Paid work ridden onto with nobody of its trade can now be given up with y.
- **Hover:** both kinds of § say what they are, what they ask, and whether they have anything to do with a town.
- **The size gate says what it wants:** a promoted man leading men of his own, or a sworn lord riding with you. No errand changes that.
- **State and saving:** the errand's state rides the town and the § through `SITE_KEEP` (`errand`). The key question is `pendingTownErrand`, because `pendingErrand` was already the folk's errand offer and answered the y first (measured: `_out/probes/probe_errandkey_v1087.mjs`).

`tools/errand_harness.mjs` covers:
- Y on a town with paid work waiting;
- each of tally, band, toll and gift: named, near, read on hover, done through real keys, and the next press bringing the town over;
- a wrong tally retried;
- paid work given up.

It hands the press its worst-case context, because the elevated harness rider takes every town on the first press otherwise. Shots: `_out/shots-v1087-errand2`.

## Also asked: "i came in with retainers"

Not touched, as asked. A new run always starts with one Footman. About one journey in forty, he is some house's nephew (`kinship.js`), and that house's stipend can arrive as Household Men, with a log line naming the kinsman. That is the designed rare start. Without the save it cannot be confirmed that this is what happened.

## Ship

v10.86 shipped this sitting (battery 58/0; FULL 987 files; receipt `_out/release-v10_86.sha256`; nothing uploaded). v10.87 follows; its receipt is `_out/release-v10_87.sha256`.
