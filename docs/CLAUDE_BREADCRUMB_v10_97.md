# BREADCRUMB — v10.97 (2026-10-17, Grok, from Claude's stopped sitting) — one sex

Douglas, 2026-10-17: "CAdota Ashnothsdaughter should be a female yet the hovertip says no men under HIM yet. lets fully get female ranks and such everywhere in the game consistently. like (Baroness instead of Baron) and (Marchess and Marquess and Marchioness a little variation) etc" and female portraits should go to female individuals.

`live/src/gender.js` was already written and not called. This version wires it.

## What was wrong, measured

`ensurePerson` rolled the face first, copied `look.sex` onto the person, then `folkName` flipped its own coin. A stored sex wins in `sexOf`, so a daughter stayed "him" on the squad card (`drawSquadKitCard`: "no men under him yet"). The old first-name list is men and women together, and the forge drew it one time in four even when a sex was passed: of 400 sexed names, 17 came out the other sex (Ivar for a woman, Petra and Morwen for a man).

## What this version does

- One sex is settled before the face and before the name. A roster line that says she or he is trusted. A job-noun such as Footman is not read as a name.
- A patronymic that says daughter, verch, son, Fitz, or ap wins over a face rolled the other way. Cadota Ashnothsdaughter becomes a woman and the beard is cleared. An androgynous face stays androgynous unless the name says a sex.
- A known sex does not draw that mixed list. Callers that pass no sex still do, including the player's own name.
- The squad card says "under her" or "under him". The count of men is still the troop.
- The horse and the house say the same: "under her", "a woman on foot", "a house of her own".
- A baron's mouth is Baroness for a woman. A marcher lady is Marchioness, Marquise, Marchesa, or Marchess, and a house keeps one.

## Not this version

- The player's own sex is not chosen. `addressPlayer` is still called with no feminine form.
- Portraits are not retagged. The plates were not looked at. A filename is not a sex.
- The rest of the he/him sentences are not swept. Each one needs a reading. This pass is the hover Douglas named, the advancement lines, and the title.

## Measured

- `tools/gender_harness.mjs`: all ok. Cadota is a woman. The empty squad says "no men under her". Baroness of, and Baron of. Four marcher mouths across houses.
- Self-check: 128 modules, 0 failing.
- Battery `_out/battery-v1097/SUMMARY`: 69 ok / 0 not.
- Asar verifier: `ASAR OK v10.97`. The muted probe reported `10.97.0`.
- Receipt `_out/release-v10_97.sha256`: itch 469 files (240.2 MB), FULL 782 files (269.1 MB), archive 3513 files (1024.4 MB), win-unpacked 178 files (623.2 MB), exe 527.9 MB. Nothing uploaded. The zip was sealed before this stamp, and it is not rebuilt.
