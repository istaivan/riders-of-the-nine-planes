# v11.38 — The Long Reign (Claude, 2026-10-20)

V1138_HANDOFF. Then `docs/CLAUDE_BREADCRUMB_v11_35.md` / `_v11_34.md` for the agreed queue.

Douglas reached Emperor (an older build) and asked: "the peaks and valleys of difficulty should get more
divergently sharper as you stay Emperor longer ... subtly nastier ... you could still very well escape" and
"if a reigning Emperor loses a medium to big size individual battle, the other factions ... smell blood".

- coronation.js: tideOf (2.5%/season past the 2-season honeymoon, cap 35%), swingOf (a mirrored -1..1 from
  the season's roll), bloodFor/bleed/biteOf (2,000+ men: +18% for 3 seasons; 10,000+: +30% for 5; fading).
  The pretender's weight is swung by the tide and bitten by blood; the biding threshold eases 85% -> 80%
  (and 5% more with blood); a deep low season is a "long peace"; the Emperor's electors hold back by the
  same measure at a hearing. game.js: a lost battle (worse proportional losses) while reigning bleeds the
  reign; parcel assaults on a reigning Emperor rise with bite and tide.
- Measured (4,000 seasons, a house at 80%): season 3 presses 0%; season 20 presses 38.7% with 22.9% quiet
  valleys and 0% unseated; after a great lost battle presses 87.3%. The house's weight never reached the
  Emperor's in these runs, so unseating stays rare: the beats sharpen, the Seat is not a Kobayashi Maru.
- Top bar: a plane chip ("Frost 3/9 · 2 towns · 33%") only on a plane you hold, last so it drops first.
- DEMESNE: the footer's "N places" counted holding seats beside the client-town list; now it names each.
- The top-bar "only that plane's parcels" report did NOT reproduce in 11.37 (_out/probe_counts_v1138.mjs:
  the same totals from every plane). Before 11.32 the bar counted one parcel per plane; ask which build,
  or an F8 file.
