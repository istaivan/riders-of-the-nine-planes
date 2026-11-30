# CLAUDE BREADCRUMB — v11.42: Spend Essence

**Date:** 2026-10-20 · **Agent:** Claude (session `0ee82084`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_41.md`

## Owed first

**11.41's ship was stopped by Claude Code for low system memory** after its asar step: zips, dist and the portable step were all done, and the win-unpacked zip was tested complete. Douglas has not yet asked for the resume. The line is `& "C:\Program Files\Git\bin\bash.exe" tools/ship.sh 11.41 --resume`, which finishes the depot, the probe and the receipt.

## In it

- **The press:** `B` (or the violet `[ B: ✦ N ]` button) on the Great Field. N is the true price of the next surge, drawn before the press.
- **The price:** `Game.FIELD_SURGE_MULT` (4) × the 11.35 overcharge quote for the drawn spell from a standstill, with the station's cut. It rises ×1.6 per earlier burn in the same battle (the map's rush rule).
- **The surge:** `battlefield.essenceSurge(bf, side, plan)`.
  - The side's own wing (the commander's) is ordered to charge at the run.
  - The spell lands as a field spell mark that `casterTick` applies, the same rule as the magi for both sides, at twice the arcana's `FIELD_SPELLS` fraction.
  - The shape comes from the roguelike spell's (`SURGE_SHAPES`). Nightstep steps the wing beside its target. Quickening mends your own ranks, never past the muster. The Ninefold Answer touches every foe.
- **Sound:** each spell's own map sound (`Game.SURGE_SOUNDS`), with `gallop-heavy` under it.
- **Picture:** `paintEssenceSurgesBright`, sized from the projection (a man's height at that spot). It draws:
  - a colour flash on the press;
  - a comet trail and halo on the wing;
  - a column of light where the spell lands;
  - a swelling shockwave, a beam, veils or motes, depending on the spell;
  - a crown of pillars over every foe for the Ninefold Answer.
  
  It is clipped to the field. The first painter (`paintEssenceSurges`) is kept, unused: looked at in `_out/shots-v1142`, it was too faint. The bright one is in `_out/shots-v1142b`.
- **Proof:** `tools/spendessence_harness.mjs`, 7 checks: price = 4 × the map quote; refused when short; paid exactly; the wing charges; the rush is counted; a burst kills through `casterTick`; Quickening mends within the muster; the surge paints.

## Process notes

- A harness written for a later version must not sit in `tools/` while an earlier version's battery runs: the battery's glob picks it up. The 11.43 and 11.44 harnesses wait in `_out/` and are installed by their own grafts.
- Two `g.file()` jobs on one file in one graft: the second write overwrites the first (each stages from disk). Put every pair for a file into one job.
