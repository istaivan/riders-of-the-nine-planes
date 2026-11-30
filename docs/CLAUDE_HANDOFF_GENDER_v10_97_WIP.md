# HANDOFF (work in progress, 2026-10-17, Claude): Pick Specific Animal unshipped, gender pass started

The usage limit cut this sitting short. Nothing below is shipped. The last shipped build is v10.95 (receipt `_out/release-v10_95.sha256`).

## Done in the tree, not versioned or shipped

### Pick Specific Animal (meant to be v10.96)

- **Code:** `live/src/mountpick.js`, `_out/graft_mountpick_v1096.py` and `_out/graft_mountpick_click_v1096.py`. Both grafts are applied.
- **Harness:** `tools/mountpick_harness.mjs`, all clear.
- **Electron proof:** `_out/scene_mountpick_v1096.js`.
- **Not started:** the version bump (`_out/graft_version_v1096.py` was not written; Douglas stopped that step), `verify_asar_v1096.py`, and the breadcrumb.

### Gender: one sex fact

- `live/src/gender.js` is new and **not wired into anything yet**. Its self-check passes.
- It provides `sexOf`, `settleSex`, `nameSex`, `pron`, `styleFor`, `feminize`, and `marchVariant` (the Marquess's lady: Marchioness, Marquise, Marchesa or Marchess).

### Playbooks

Three new sections were appended to all 34 playbook copies:
- "Shorter is not cryptic";
- "A portrait must show the person it stands for", with the Rosebud warning;
- the voice and speech rule.

## Measured causes, for the gender pass

1. **Name and face roll their sex separately.**
   - `folk.js folkName` calls `onomasty.personName(h, undefined, …)`, and the forge picks a sex with `setFor(h)`.
   - `faces.rollLook` takes its sex from the blurb text, or at random. `game.js:13350` copies `look.sex` to `c.sex`.
   - `personalName` (`elevation.js:52`) is called at `game.js` 2713, 13190 and 26504.
2. **Hover and copy text say "him".** Examples: `advance.js` 48 and 61 ("men under him"), and `estate.js:111`. About 350 string literals use he, him, his or himself, and each needs judging by hand.
3. **The player has no sex.** `addressPlayer(this.ascent, this.addressBag())` at `game.js:6770` never passes `feminine`. **This needs Douglas's decision:** can the rider be a woman, and how is that chosen?
4. **Rival rulers already work.** They have `set` m/f/n, and `addressLord` reads `ruler.set`. The peerage table has `styleF`, but many alternative titles have no female form; `feminize` covers those.
5. **Portraits ignore sex.**
   - `visage.js TINCTURE_FACE` gives a king or queen plate by the colour of the house's arms.
   - `JOB_FACE` has one plate per job.
   - The 72 `assets/gen/portrait-NN.png` files come in sets m, f and n, by index. None has been checked by eye.
   - Companions with a `look` get a procedural face (`portraitFor`, `game.js:22991`).

## Next steps

1. Wire `settleSex` in before naming: `personalName` passes `who.sex` to the name forge. `ensurePerson` and `rollLook` use the hint `sex: who.sex`. Existing saves adopt whatever the name says.
2. Make a contact sheet of every person-depicting asset, look at it, and record a tag per file. Choose plates by sex, falling back to a procedural face of the correct sex.
3. Sweep the string literals through `pron(who)` and `styleFor`.
4. Write a harness: name, face, pronoun and portrait agree for 500 generated people.
5. Then do v10.96 and v10.97 (versions, asar, docs, battery, ship) together, or ship them separately.

The army-size scheme (`docs/ARMY_SIZE_SCHEME.md`) is still waiting on Douglas's three numbers.
