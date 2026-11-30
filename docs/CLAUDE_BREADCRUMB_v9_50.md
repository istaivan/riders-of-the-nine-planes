# CLAUDE BREADCRUMB — v9.50 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_44.md`. Version step 9.44 → 9.50 (+0.06:
one new system, resistances, wired through every side of the game).

## 1. PROOF — resistances to attack types (`live/src/proof.js`, new, pure)

Douglas: followers, enemies and rivals alike "on that ascending attempt to
get resistances to attack types in their gear choices in the mid to late
game", fed by towns, forges, artisans and Great Persons, and rare wonders
granting a faction-wide resistance.

- **The word is proof**, as a harness was "proof against shot". The game
  already spends "ward" on AC and on the Ward buff.
- **A blow has a type.** Its manner (steel or shot) and the striker's
  arcana. Gear carries flat keys (`pf_ember: 14`), so proof merges, saves
  and totals through the kit's existing bonus machinery.
- **One blow rule** (`proofedDamage`): the best proof that answers any of
  the blow's types takes its share off. It is not summed, capped at 50%
  (60% reserved for a wonder's faction-wide grant, `PROOF_CAP_WONDER`),
  and never below 1. The same rule serves the rider struck and shot, a
  follower struck (`hurtCompanion` now takes its striker), and a foe struck
  (`damageEnemy`).
- **The ascent.** Found gear is never proof before depth 5, then climbs to
  about a third of pieces by depth 16. Foes are the same, lifted by the
  rider's fame (rung) and aimed two times in three at the arcana you ride.
  A proofed foe says so in the log the first time it shrugs a blow. All
  rolls are private and seeded (`seededRng(hashKey(...))`), so the shared
  ROT.RNG, and every seeded harness, keep exactly the items, foes and
  battles they had.
- **Followers reach for it.** `bestPackUpgrade` now values proof against
  the plane they are about to be hit on (`proofWorth`).
- **Forges.** `towncraft.assessTown` returns `proof`: the arcana of every
  rare a town works under a standing Forge (one rule for client and rival
  towns). That town's Smith stocks a forged piece proof against it, a
  second with a master workshop, and stronger under a great artisan.
  Measured first: on default ground only deep towns quarry the iron a
  Forge needs. A raw March site has no census, so the shelf reads
  `townRecordOf(o)`: the client row, or the same derivation
  `battleAdvanced` uses for a rival's town.
- **Houses.** Each season every house (the player's included) is stamped
  with `advanced` and `proofForged` by the one towncraft rule.
  `greatgame.seize` gives each side a proof edge against the arcana of
  the ground the foe holds: +6% a type on every wing, to +18%. From the
  sixth season, a house that loses a field may set its smiths to the
  arcana that beat it (`proofLearned`, up to three, in the save; older
  saves restore none).
- **Half-built v9.38 wire fixed on the way.** Earned advanced troops reached
  only the painted battlefield (`game.js:10220`), not the battle that
  decides (`greatgame.js:1407`). `lord.advanced` is now set each season,
  and `armyOf`'s `house.advanced` fallback carries it into both.

## 2. The kit plate

WORN EFFECT now carries a PROOF line of its own (`PROOF shot 9% · ember 22%
· rime 14%`), which an ellipsis can no longer swallow. The band was lifted
clear of the selected item's description, which had printed over it (a
pre-existing overlap, found by eye in `_out/claude-v950/shots-proof/`, fixed
in `shots-proof2/`).

## 3. Proof

`tools/proof_harness.mjs` (new, in the battery): an ember coat on an ember
blow 9 → 5; shot proof answers an arrow, steel proof does not (10/10/6); a
follower's proof 16 → 10; foes at depth 2 0/400, depth 12 89/400, a famous
rider 126/400; a steel-proof foe takes 30 for 50; found gear at depth 16
997/3000 (~1008 expected); a deep ember town forges "a hoar travel-tabard,
ember-proof"; every house stamped; a +6% edge; the save round-trips.
Battery `_out/battery-v950/SUMMARY`: **43 ok / 0 not**.

## 4. Honest limits

- Rival houses' Reach towns rarely stand a Forge (no iron on default Reach
  ground), so a rival's proof comes mostly from learning, not forging. The
  player's surveyed towns with hills forge.
- Improvement needs read the works' stores only, not the iron a worked
  emberglass vein pays. That is a v9.38 rule left as found, and a
  candidate for a later version.
- The faction-wide wonder grant exists only as the cap constant. It lands
  with the wonders.

## 5. Next

v9.56 AGENTS (drafted): agents met in Inns, eight classes after the Total
War, Civ, Call to Power and Test of Time roles, one mission rule for both
sides, and `spiesOn` finally written. Then procedural wonders and caravans,
WP4, WP3, WP7 `mu_*`, WP8 sky, relief.
