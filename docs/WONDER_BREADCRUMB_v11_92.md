# WONDER BREADCRUMB — v11.92: Made an Example

**Date:** 2026-11-10 · **Agent:** Wonder (Muse, muse-wonder-full-1.0) · **Previous:** 11.91 (Wonder, `docs/WONDER_BREADCRUMB_v11_91.md`)

Douglas: one more full-budget interaction before Fable has credit again — same discipline (gentle
pressed and relayed, agents in waves, Valve gate) — with two new orders by name ("let a seat press
backfire and demote and lose parcels sometimes like a legal investigation — daring to be emperor!
we'll make an example of you"; "even if they win the seat rivals should step up intensity since
they are jealous") and room for content/assets expansion wherever intent was already written.

## The seat first: forensics

"Win every seat-press" was **not a bug in the resolver and not a missing lose path**: `pressClaim`
(refused / buried-for-a-price / another-house-embarrassment) pre-exists, harnesses assert losses (`v1178`, `presst`), and an agent's 15 board-only snapshot presses lost every one (effective weight 0.0).
The real causes: the hearing is deterministic and a plate pre-computes its own outcome ("Enter will
not make you Emperor"), so a player who can read never voluntarily loses; the player-side claim
feeders also cap higher at equal power (`max(renown(), boardPower·6)`, deeds stacking with a
player-only wards source) once pacts, Lists wins and the tide have dismantled the coalition.

## What changed in the hearing (interregnum.js; the scales untouched)

- **Argument swing** (`pressClaim` only): ±10 by FNV-1a hash over claimant, press serial and raw
  weight — the off-stream house idiom, never ROT.RNG. `assizeVote` stays the honest weighing the
  plates print; a close claim is a gamble by design; ties are decided by argument and say so.
- **Incumbency +12**, both ways — a seated rival from `imperium.currentReign().houseId`, a reigning
  rider by `ascent.emperor`. Dislodging now outweighs arriving by a visible increment.
- **Backfire**: lost-by-a-hearing rolls `backfireChance` (a tie 15%, heavier defeats likelier, +10
  when someone else is crowned from under you) → `applyPressBackfire` escheats 1 parcel (two past
  35 of margin) through `loseGroundToFortune('the Assize', taker)` — to the winner if the vote
  seated one, else to no house (the cadastre's own "the Guild, in escheat"), burns two favour off
  every backing elector, abates the arms on a twofold loss, re-derives the rung from the ground
  that's left, stamps the chronicle. Pretenders pressing the rider's Seat take the same example
  (board holdings, −8 power a parcel, the headline in their own name). Unpressable presses still
  refuse free; the serial (`claimPresses`) is saved beside `claimRefusals`.
- **Crowned and hunted**: winning was already stepped up (+0.40 unbacked jealousy, rung-max
  cadence, one coalition host, honeymoon reign presses, council unseating) — but nothing
  persisted between the host and the slow tide. `reign.heat` is that middle: minted from the
  unbacked count and the margin (a thin, early crown starts hot), it feeds host jealousy
  (`heat/150` on the unbacked term), pretender weight (`+heat/200`) and the bide threshold
  (`−heat/400`), re-arms the coalition while ≥25 (20 spent on the re-arm), and cools six a
  season, re-warmed five whenever a press is held off — so pressure compounds on a contested
  Seat. The valley needs the crown cool (<20). The strip says so while warm.

## The peoples in their own forms (V1159)

`live/src/nestfigures.js`: a five-class silhouette table over all 18 peoples (small/hunched/tall/
tailed/winged; six human peoples explicitly unchanged) with `paintBack` (wings, tails) and
`paintHead` (ears, horns, mane) glyphs in canvas idiom. Species threads the nest siege at four
passthroughs (siege opts → wing stamp with species glyph → `wingFigure` → field unit). Stature
multiplies the one projected height every proof after it reads, so sprite-sheet men, the
articulated fallback, falling men and the CP437 cell blocks all agree; appendages paint behind
both bodies and over the sheet's head, with none of it moving allegiance ink. Bands still clash
as numbers on the March — by design; the forms are for the fight you can watch.

## Heard, described, drawn, and fitting (one graft each, all small)

- Six sounds defined since earlier versions and played nowhere wired to their moments (muster press,
  the two bannerP lines, plane landing, ram-at-gate drain regex, light-fastening, and `error` on
  three silent refusals; the 14 `deny` sites untouched). The audit confirms no other silent def.
- `describeFolk` joins look's folk detail (its covetous/grudge/standing clauses were the only
  people-words unrendered); `describeEffects` fills the market's blanked consumable line and
  ground-loot examinations — its own docstring's purpose.
- Undrawn art drawn: `item-*` icons in pack rows (stem from `relic`/`id`/`kind`, ART_SET-guarded,
  glyph fallback), `throne-<rung>` behind the throne-room list, `pennon-<arcana>` where a painted
  pennon already flew. Jest veins named on examination; fort kinds for the seven unmapped
  peoples (existing tier-1 kinds only — siege levels unchanged); standing wonders listed on the
  house sheet.
- Text that fits (V1185 SAFE-NOW): Register permille divided at its one consumer (both twins stay
  permille as agreed); title's menagerie band reserves its blurb line; the log's shift+wheel hint
  sits under its track; Company header baselines staggered, rows clipped/capped with the fold
  counted, and its muster count advances again; the party pane auto-scrunches (drawer + shared
  rect together) before painting over spell cards. `]]S` investigated and acquitted.

## Decisions (dials in code)

- `ARGUMENT_SWING 10`, `INCUMBENT_WEIGHT 12`, backfire band 15–85%, two parcels past 35,
  heat 0–60 minted from coalition size and thin win, −6 cooling, −20 on a coalition re-arm.
- We own a concession: pressure explains why uncontested harvesting of a press's *exact* outcome
  dies here; what a player can still do, by design, is read the weighing and gamble knowingly.

## Steam / Valve

`tools/valve_check.py` green before battery and ship. AppID/depot untouched; no achievement
touched; no network; save changes additive only (`reign.heat`, `claimPresses`, species on rebuild
state); kernel/polyitch none. Steam still on 11.82 until Douglas uploads.

## Proof

`tools/v1192_harness.mjs`: pure seat sweeps + a live escheat (2→0), a live gnoll siege fielded as
gnolls under G, `interregnum.selfCheck` with the tie now asserted argument-faithfully,
grafts `_out/graft_seat_v1192.py` / `_out/graft_nestfigures_v1192.py` / `_out/graft_voice_v1192.py`
/ `_out/graft_expansion_v1192.py`, battery `_out/battery-v1192/SUMMARY`, ship `tools/ship.sh 11.92`,
receipt `_out/release-v11_92.sha256`. Nothing uploaded; Douglas uploads.
