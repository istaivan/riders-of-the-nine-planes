# BREADCRUMB — v11.08 (2026-10-18, Claude) — a face for every school, hers and his

Douglas, 2026-10-18, to "Should the 17 ring portraits be repainted?": "yes".

## What was there, measured (v11.02's look)

Seventeen of the 26 school plates were not faces at all. `gen_rider_art.draw_job_bust` builds every feature from stacks of faint concentric rings (`_soft_ellipse`), and at plate size the rings show as rings: arbalest, bard, bill, bosun, guard, household, lancer, navigator, oarsman, retainer, sap, serjeant, shipmaster, sling, spear, thief, and veteran-retainer. The other nine (chirurgeon, clerk, farrier, hedgemage, herald, lamplighter, ostler, pikeman, scout) are painted men. So a woman in any school had no plate. v11.02 stopped handing out the ring plates and let the drawn panel answer.

## What this version does

`live/tools/gen_job_plates.py` composes 43 new plates, all new files:
- the base faces are the game's own SNES-register ones (`portrait-base-s{set}-f{face}.png`, the faces the 72 drawn panels are promoted from), of the right sex: set 0 for men, set 1 for women;
- each school's face is chosen by a stable hash, so two schools rarely share one;
- each plate carries its school's trade emblem as a badge (the icon the party pane already shows; an anchor for the four naval schools), in a frame of the school's own hue.

Outputs:
- `aura-retinue-<slug>-m.png` for the 17 schools whose plate was not a face;
- `aura-retinue-<slug>-f.png` for all 26 schools.

KEEP-FOREVER: the generator never overwrites, and every old plate stays.

**Looked at** by Claude, 2026-10-18, from two contact sheets: every `-m` plate shows a man (caps, beards, men's faces), and every `-f` plate a woman (long hair, women's faces), each with its emblem. The tags in `visage.js PLATE_SEX` are that look. The files in the tree are byte-identical to the ones looked at (43 of 43, `cmp`).

`schoolFace` now hands a person the plate of their own sex (`JOB_FACE_SEXED`):
- a woman in any school gets her school's woman;
- a man in a ring school gets the new man;
- a man in one of the nine painted schools keeps the painted man.

The ring plates stay tagged `x` and are never handed out.

## Measured

- `tools/platesex_harness.mjs`: all ok.
  - All 79 tagged plates exist on disk.
  - Across 40 schools × both sexes, 80 plates fit and none falls back to the drawn panel. Before the repaint it was 23 and 57.
  - 29 lords: nobody wears the wrong sex.
- `visage.js` self-check: the ring plates stay unhanded, a Retainer, Guard or Lancer man wears his school's new man, and a woman chirurgeon wears her own plate.
- The first battery caught that the new plates were not yet in the asset vault (`vault_harness` check 3: "43 file(s) on disk that the vault does not hold"). `python live/tools/pack_gen_vault.py` (dry run first) packed them: 2,590 members, every raster pixel-identical, and the vault harness green. The first run is kept at `_out/battery-v1108a` (81/1).
- `screens_harness` 66y, the known flake, failed once more (`_out/battery-v1108b`) and passed three reruns. Probed alone it never fails; its cause is not measured yet (memory note).
- Battery `_out/battery-v1108/SUMMARY`: 82 ok / 0 not.
- Asar `ASAR OK v11.08`. The muted probe reported `11.8.0`.

## Not this version

- The base faces are six per sex, so some schools share a face, told apart by emblem and frame. More bases would mean more faces.

## Receipt

`_out/release-v11_08.sha256`. Nothing uploaded.

- itch `69612d35a32c211b66995c26b1b857bf853294a4bd2213d210911a578203be42`, 478 files, 243.1 MB
- win-unpacked `f926c564fef07bb8addbfa93b0aa92af1a34e7424bf8703b06b1851f279d1831`, 178 files, 629.1 MB
- archive `e16d43a4dcf97dd2babdffadc9042e67114bef48f36df74fc905ade67cafbcab`, 3545 files, 1027.4 MB
- FULL `b88f3c3d9df8b469618d0341808e54a4de463190be93904b23b121db1ddeb7a0`, 814 files, 272.1 MB
- exe `2ce7572ec59fe3392059dec829ae89d51e8adddec879a5f1ca5dc101ff3ae98a`, 530.5 MB, the same bytes as `dist-desktop/RidersOfTheNinePlanes-v11.8.0-win64.exe`
