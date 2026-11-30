# CLAUDE BREADCRUMB — v11.49: The Stalls

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_48.md`

## Douglas's ask

Ostlers "are trying to give the same initial mount … that they already gave to the cavalier either for themselves or for a retainer. if they have a small number (1-6) more mounts they should be offering the 2nd mount and further down … or have a menu for the multiple mounts … variable offerings six mounts should be fairly rare, but multiples and a selection menu and then handling for depletion of the mounts."

## What was there (measured in the code)

- Only two sellers reach the trade pane: a plane **trainer** (`this.trainer`) and a **road stable** node on the March. Each held ONE `offer`.
- Every sale path marked the rail used, so a rail never repeated itself. But each new rail drew its beast from the whole stud with no memory of the company, so a fresh rail could hold **the very breed the rider or a retainer already rode**. That's the reported repeat.
- A road stable's `offer` was never in the March book's `SITE_KEEP`, so it was not saved at all.

## In it (`live/src/ostlers.js`, `_out/graft_ostlers_v1149.py`)

- **Stalls**: every rail keeps 1–6 distinct beasts (weights 44/26/15/9/4/2, so six is rare), never a breed the company rides (`riddenIds`: the rider and every living retainer).
  - Filled once, seeded by the rail; pruned each visit.
  - A road stable keeps its depth-limited pool and prices each stall at 0.8–1.3× its keep.
- **The menu** (THE STALLS) when there are several: portrait, tier, gait, hit points, speed, spell, keep. A number picks a beast, and its comparison pane and y/n follow as before. Declining and asking again reopens the stalls.
- **Depletion**: all four ways a beast leaves a rail (you; a retainer put up with g; a follower who buys her first; give-to) go through `ostlerSold`. She leaves the stalls, the rail stays open with the next beast offered ("The ostler leads the next one up. 2 in the stalls: …"), and the last sale spends it.
- **Saved**: a road stable's `offer`, `stalls` and `chosen` ride the March book.

Proof: `tools/ostlers_harness.mjs`, 5 checks:
1. the self-check (stock sizes, no ridden breed, distinct, depletion);
2. a rail made with the rider's own breed offers another;
3. the menu by T, 2 picks the second beast;
4. a sale leaves the rest, offers the next, and buying out spends the rail;
5. a road stable keeps stalls and they ride the save.

Shot: `_out/shots-v1149/00-stalls-menu.png`.

## Owed

- The trainer's offer card (right side) could also say "N in the stalls, T to choose".
- Town markets that sell mounts (if any are added) should use the same stalls.

## Also in 11.49: T presses your claim from the Seat's bulletin (`_out/graft_press_from_bulletin_v1149.py`) V1149_PRESS_T_DOCS

Douglas: at every interregnum and like event, the Emperor card offers an immediate press, with a chance of being
crowned unopposed, "how super huge your ratio of power is".

- **The key is T**, the house's press verb. In the pause P resumes, and the game's one irreversible act shouldn't share a key with resuming. Douglas's own aside raised the conflation; P still resumes.
- **The junctures** (never while the rider reigns):
  - the Seat falls vacant (its Emperor dies, the house falls, the Assize deposes);
  - a rival takes the Seat, first or by change of hands, while the succession is open (this covers pressing back after losing your own Seat);
  - NEW, **THE IMPERIAL SEAT MAY BE PRESSED**: the succession opens with nobody reigning, announced once each time it opens.
- **Unopposed** with chance `1 − 1/ratio^1.5`, ratio = the rider's board power ÷ the strongest rival house's (0 at even or behind; 0.65 at ×2, 0.91 at ×5, 0.97 at ×10); seeded by the turn. The claim must be pressable. When contested, the ordinary hearing (`pressTheClaim`) decides.
- One crowning path (`crownRider`), so the coronation and the choice to play on as Emperor are the same as ever. The bulletin shows `T PRESS YOUR CLAIM (n% unopposed)`.
- Proof: `tools/presst_harness.mjs` (5).

## V1149_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 09:06 by `tools/ship.sh 11.49`. Battery `_out/battery-v1149` 127 ok / 0 not (earlier runs kept: `-closex-fail` caught the stalls menu's missing close-X and a stale 66ae fixture; `-before-press-t` predates T). Probe `11.49.0`; receipt `_out/release-v11_49.sha256`. Nothing uploaded; the root stayed ASCII.
