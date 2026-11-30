# WONDER BREADCRUMB — v9.28 (2026-10-13)

After `docs/CLAUDE_BREADCRUMB_v9_20.md`. Version step: 9.20 → 9.28
(+0.08 — one battle package: the pitched field learns the roguelike's
shots, qualifies its units, and flies proper arms in proper livery).
Written BEFORE the ship steps, per the checkpoint guard; delivery is
stamped in §6 once run.

This sitting also recovered every findable conversation history for the
game (Claude, Codex, Muse's own, Antigravity, Grok, Aura by breadcrumb;
Freebuff's store was not found on C:) and audited promises against the
code. The audit table lives in `docs/DEFERRAL_LEDGER.md` (v9.28 update).
MCP `filesystem-dps` was verified already enabled in Muse's settings; it
takes effect on the next launch.

## 1. Standards in proper arms, men in livery

The measured defects: wing standards in the CP437 field were inked in
hardcoded side-gold and side-silver; a wing's men wore one flat field
tincture, so two houses sharing a field were one army; only each side's
commander flew a real coat, and at 7px minimum that coat was a colour,
not arms; a battle naming a house by its faction found no coat at all.

- `heraldry.liveryOf(arms)` reads a coat's two worn tinctures (field, and
  the contrast the coat itself sets — ordinary, charge, parted half) plus
  a banner pattern from the partition. Proved over 40 generated coats in
  the heraldry self-check: always two distinct hex tinctures.
- Every cutaway figure now carries its coat and livery. Allied houses in a
  war keep their own; a relief contingent dressed by the plan wears its
  own house's livery when the battle context knows its coat
  (`armsByName`), never the host's by default.
- In the great field each wing's standard is a small patterned square of
  that livery (per pale, per fess, quarterly, bend, check) with the wing
  glyph at its centre; marks wear the second tincture as a tabard row.
- `battleArms` resolves a name by lord, by faction, or by the chronicle
  roll the Armigerous Powers splash draws. Commander flags now have an
  11px floor so the coat can be read.

## 2. Unit qualification (Total War cards)

`battlefield.unitCards` qualifies every unit — troop kind, formation,
men standing of men brought, broken/reserve/relief — and the painter
draws the cards along both edges of the 3D battlespace with each house's
livery swatch. Read them in `_out/shots-battle-v928/`: the counts fall
as rounds land (`horse · wedge · 17,685/18,000`; a broken wing greys).

## 3. Pitched flights, styled

The roguelike's v9.20 styles now have their pitched analogue. Volleys
carry a `style` from the cutaway and the general's frame: lobbed rounds
(bows, slings, engines, flyers' stoops) **arc** — the head glyph turns
along the parabola and drags a ground shadow; wand and rod bolts go as a
straight contiguous **beam** with a flare where they land. One mapping in
`battlefield.js`, both entry paths (staged and planned battles).

## 4. Proof

Graft `_out/graft_battle_v928.py` (exact-match, re-run idempotent).
Focused proof before the battery: `selfcheck` exit 0 (heraldry livery,
cutaway livery/styles, battlefield §9b cards/flights/livery),
`screens_harness` exit 0 (the combat view with cards painted),
`scope_check --self-test` exit 0. `verify_js` exit 1 on the pre-existing
unused-import list only — no new import is flagged. Scene photographs in
`_out/shots-battle-v928/` inspected by eye: cards legible, commander in
full coat, patterned standards on the far line. At host scale the arc
volley itself is a few far cells in a still; the beam path is
harness-proved, not photographed (no device-armed wing fights a host).

## 5. Next (in Douglas's order)

1. Cities and resources: an improvement progression unlocking advanced
   troop types married to what each city produces; rare resources seeded
   only sometimes in each plane and across the Reach, each with its own
   icon; (l)ook and mouse-hover resource tooltips naming the square's
   resource and the town it feeds; animated dotted supply lines from a
   resource tile to its receiving town, GalCiv-style. Town layouts draw
   on Ultima I–VI including the NES/Famicom ports: themed service towns,
   NPC routines and day/night opening, seamless town ground, and the
   ports' menu-and-signage clarity — probed against `townground.js`
   before building.
2. Agents and wonders: the agent classes of Shogun and Medieval Total
   War, Civ, Call to Power and Test of Time, met in town Inns in 8-bit
   and 16-bit Nintendo fashion; wonders of the world built with material
   ferried by caravans in early-Civ fashion — caravans rich in inventory
   and gold when captured, provoking powerful armed responses from whom
   they were stolen, with the player's own caravans attacked on exactly
   the same terms (one function, both sides).
3. The standing deferrals: WP3 hall doors as walk-in pages, WP4 the
   columnar rivals roster, WP8's sky half, the relief roadmapped set,
   the D wagon intercepted; WP7 lithology still to probe before repeating.

## 6. Delivery

Run in house order, each ship step on its own prompted line. Battery
`_out/battery-v928/SUMMARY`: **42 ok / 0 not**. Polyasset budget written.
Zips, portable EXE, `check_portable`, asar verification
(`_out/verify_asar_v928.py`, all markers ok), Steam depot, and the muted
unpacked probe (modules load, clean exit) all exit 0. Receipt:
`_out/release-v9_28.sha256` — itch 240.0 MB / 466 files, FULL 265.6 MB /
945 files, ARCHIVE_FULL 1020.7 MB / 3398 files, win-unpacked depot
625.8 MB / 178 files, portable EXE 530.6 MB
(`922a14ad…f2`, root and `dist-desktop/` copies identical). Nothing was
uploaded; Douglas uploads. The game runs with `npm start` (Electron from
source) or the shipped portable EXE above.
