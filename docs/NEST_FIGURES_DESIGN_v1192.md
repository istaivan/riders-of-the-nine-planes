# NEST FIGURES — bounded design for the next version (V1159_SOON_NEST_FIGURES)

**Surveyed:** 2026-11-10, Wonder, during the v11.91 sitting. **Douglas (2026-10-21, ROADMAP pinboard):** the individual soldiers of the nonhuman nest peoples (gnolls, kobolds, boggarts, and the rest of nests.js) should be their own 3D forms in a Total War battle, not the human company mesh. The human red city — hill-clans and reavers — stays on the human forms.

## What the survey found (evidence)

- Peoples: `live/src/nests.js:56` `SPECIES` (18): brigands, reavers, goblins, hobgoblins, kobolds, gnolls, bugbears, ogres, lizardfolk, troglodytes, boggarts, hillclans, beastmen, cinderfolk, rimefolk, gloamkin, skyreavers, deserters. Each already owns `glyph`, `ink`, `arcana`, `str`.
- **Species identity does not reach the field:** `live/src/battlefield.js` has zero `species` references. Nest bands become field companies/units without carrying their people with them. Threading that identity is part one of the build, before any drawing.
- Field rendering seam: `Game.drawGreatField` (game.js:33431) paints `greatFieldRender(c3.bf, ...)` CP437 cells `{ch, ink}`, then `paintArticulatedSoldiers(ctx, c3, ...)` (game.js:34758) draws the articulated figures over them (`bf.units`, `bf.scene.geom.manH`), then `paintFallingMen` (V1141_SPRITE_RANKS). THREE itself only backs `depth3d.js`; the field's "3D forms" are these articulated canvas figures + glyph cells, in house terms.
- Scene/actor construction: `cutaway.js` (`fieldScene` :384, `hostScene` :604, `regaliaOf` :424) dresses actors; company formation lives in battlefield.js. Locate `greatFieldRender`'s definition first (not in game.js/battlefield.js by name search — imported).

## The build (one version, additive)

1. **Thread identity.** At every nest→field formation site, stamp `species: nest.species` onto the band/company/unit objects (find formation by searching nest-band spawn in game.js/nests.js `speciesFor` :188 consumers). No save-schema break: field state is rebuilt per battle; default `undefined` = human.
2. **Figure variants** in `paintArticulatedSoldiers`, keyed by a small class table in a new `live/src/nestfigures.js` (selfCheck included, house pattern): scale/ear/horn/tail/wing strokes around the existing articulated skeleton —
   - small (kobolds, goblins, boggarts, gloamkin): manH × 0.72, long ears;
   - hunched (gnolls, bugbears, beastmen, hobgoblins): manH × 1.0, forward hunch + mane/horns;
   - tall (ogres): manH × 1.45, broad;
   - tailed (lizardfolk, troglodytes): manH × 0.95 + tail stroke;
   - winged (skyreavers): manH × 1.0 + wing arcs;
   - human (brigands, reavers, hillclans, deserters, cinderfolk, rimefolk + the red city): **unchanged forms**, per Douglas.
   Ink stays the house/species ink already assigned; silhouettes differ, allegiance colour does not move.
3. **Glyph cells.** Where `greatFieldRender` chooses a company cell char, prefer `SPECIES.glyph` for nest companies (they already exist: k/G/q/B/O/l/t/M/w/y…) over the generic mark.
4. **Proof.** New `tools/v11<xx>_harness.mjs`: form a nest field per species class headlessly, assert species threaded + variant table total (every SPECIES id classified, humans map to human). By eye: stage a nest battle (RNP_SHOTS-style stills or the playtest route), screenshot a mixed field, read silhouettes at battle zoom before claiming.
5. **Gates unchanged:** battery, `tools/valve_check.py`, fresh play, `tools/ship.sh`; no achievement/network/save changes; kernel untouched.
