# v11.98 — The Wolf's Head

2026-11-11, Grok. 11.97 stays sealed (`_out/release-v11_97.sha256`). Nothing in this cut was uploaded.
Douglas uploads.

## What shipped

`live/src/outlaw.js` was already the law (V1198_WOLFS_HEAD) and nothing imported it. This version
wires it through the Game.

- A failed press whose bill is death opens a card before the sentence. B breaks. S submits when a
  friend sits on the Bench; a hostile Bench offers flight only. Enter, Space, and Escape take that
  default. Submit on a death calls `applyLandsraadVerdict`, which is the same capital ladder as 11.97.
- A ruinous session (net at least 9, and ground to lose) opens the same card. Submit leaves the remnant
  the law names and releases every sworn lord. The ride does not end.
- A flight is `outlaw.flight` on the journey's seed. A reload cannot re-roll it. Clean or dirty: the
  house is outlawed and the particulars are marked tried. Dirty costs one life in the company. Lost,
  from a death, is the death. Lost, from a ruinous bill, is the remnant.
- While outlawed, hosts lean harder (an Accuser by more than one full tilt, and that sum is not clamped
  back into 0..1), lawful friends do not ride, other lords' halls are shut, the tithe is not credited,
  and the Ways pay no share. The rider's own town still opens its works.
- F on the Customs page pays the redemption. P stays pause. Breaking an outsider host (a bandit company
  or a planar warp) is the pardon for service, and it makes the folk hero if the season had not already.
  A rival house beaten in the field is dealt with as an Accuser when that house signed.
- One season outside the law makes something of a folk hero. The Ballad stays after the outlawry ends.
  Retainers run an errand; the clientela can draw one Accuser within reach, and that host spawns beside
  the rider.
- Unlikely followers come only with the folk hero's standing, three at most on a journey, each named,
  armed, and mounted from the dearer half of the ordinary register.
- The Customs page says this inside THE LANDSRAAD IN SESSION. A clean ride still has ten sections and
  still says when the next sitting is.
- `serializeAscent` keeps `outlaw`, `folkHero`, `accusers`, `wrongs`, and `unlikely`.

Proof: `tools/v1198_harness.mjs`, 29 checks. `tools/v1197_harness.mjs` 28, including 2i, and
`tools/culture_harness.mjs` also passed before the battery. Battery
`_out/battery-v1198/SUMMARY`: `BATTERY DONE 180 ok / 0 not`. The muted probe reported
`"version":"11.98.0"`. Receipt `_out/release-v11_98.sha256` (itch `6827893e…`, exe `e9d76220…`).
The first `tools/ship.sh 11.98` stopped at asar (`ASAR FAIL 5`): the copied verifier still required
the 11.97 version pins. Those pins in `_out/verify_asar_v1198.py` now read 11.98, and
`tools/ship.sh 11.98 --resume` finished. `_out/verify_asar_v1197.py` was not edited. The choice card
was not opened in a window. Graft: `_out/graft_wolfs_head_v1198.py`.

Steam content survey was re-read. Violence is still cartoon / fantasy combat. No new honours. No
content-survey change.

## Owed, and not this cut

The fence, the trail, sanctuary, the levy and the steadings, rob-and-endow, the wager of battle, the
map mark and its price, the other five roads back, rival houses running the arc, the sixteen variants
as distinct shapes, THE BILL as its own plate, and new honours.

## The Parcel Card

Asked as multiple choice. Douglas chose: give rival houses per-parcel garrisons first, then the same
decay on a detached garrison for both sides, and a filed Parcel Card forgives it. Not built here.

## Still approved, not started

Steam paste sheets; kernel equivalence proof; Polyitch merge up to deletion; Aura's SQLite history;
the semantic adjudication of the five harvested history stores.
