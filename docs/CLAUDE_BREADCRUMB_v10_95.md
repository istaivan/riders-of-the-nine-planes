# BREADCRUMB — v10.95 (2026-10-17, Claude) — the great field no longer freezes in melee, and its buttons take clicks

Douglas: "total war style battles seem to freeze once the armies are closely engaged and the letter commands don't respond im not sure if it's because it ran the animation to the end and thinks the battle is over. the battles go by maybe a little too fast?" — "we also do like the command buttons in the total war style battles those are good but also were unresponsive to click find out if the same reason or another one".

## Four causes, all measured. The buttons had a different cause from the freeze.

1. **The freeze: melee losses rounded to whole men every frame.** The code was `Math.round(rate × men0 × timeStep)`.
   - At 144 Hz a frame is 6.9 ms, and even a 2,000-man host's share rounded to 0. Ten units stood locked in contact for 300 s with no losses and no breaks, so the field never resolved. Locked units don't move, so L, W, H and R seemed dead too.
   - At 60 Hz the same rounding pushed shares of 0.5–1.5 men up to 1 or 2, which is why battles ran fast there.
   - Fix: `carryLoss` keeps each unit's fraction of a man from frame to frame (`battlefield.js`).
2. **The dead buttons: stale click boxes.** `render()`'s combat-view branch never called `beginMenuHits()`, so click boxes left by the previous screen stayed live, and the field's click path gives way to any menu row under the pointer.
   - The Electron probe (`_out/scene_battleclicks_v1095.js`, real `PointerEvent`s) found a leftover 197×86 box (key `'0'`) over **Space** and **Halt**.
   - The **BEGIN** click and the keyboard letters worked throughout.
   - Fix: the combat view now clears the click boxes each frame, as the March and the plane already did.
3. **A rout broke its neighbours many times over.** The design says "a nearby rout shakes it once", but 0.12 morale came off every friend within nine paces on every frame for half a second.
   - That totals 1.2 at 20 Hz, 3.6 at 60 Hz and 14.4 at 240 Hz. Morale breaks below 0, so one rout broke every neighbour at once at every rate.
   - Fix: each routing friend shakes a unit once (`fieldcraft.js`).
4. **The field's clock floored each step at 5 ms.** A 240 Hz frame is 4.17 ms, so the field ran 20% ahead of real time there. The floor is now 1 ms in `advanceTactical` and in the frame clock.

## Pace

After the fixes, contact came at 5.4 s and the field was decided about 12 s later. The scene's own header counts eleven four-second rounds, about 44 s. The melee now uses `MELEE_PACE = 0.5`: one scale, the same for both sides. Volleys, spells and the charge's shock are unchanged.

Measured with `tools/fieldfreeze_harness.mjs`:

| Refresh rate | Battle decided at |
|---|---|
| 20 Hz | 34.5 s |
| 60 Hz | 34.2 s |
| 144 Hz | 34.2 s |
| 240 Hz | 34.2 s |

At 60 Hz, contact to decision is 28.6 s, up from about 12. To change the pace, change the one constant.

## Measured

- `tools/fieldfreeze_harness.mjs` (new, in the battery) checks four things:
  1. the field is decided at every refresh rate;
  2. it takes the same time at every rate;
  3. contact to decision lies within 18–50 s;
  4. a click on Pause pauses even with a full-screen stale click box left in place.
- `livebattle`, `fieldcraft`, `fieldmotion` and `autofire` harnesses: all ok.
- Electron, after the fix: a real click on Pause toggles it.
- The scratch probes are kept in `_out/probes/`.
