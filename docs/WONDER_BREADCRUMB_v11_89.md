# WONDER BREADCRUMB — v11.89 "Doorways" (2026-11-10, Wonder)

Session aim (Douglas): an equal-size hunt for lacking wirings, triangulating
farther back into the version zips when needed.

## Method
- Own census: 1,398 Game methods, 25 never `this.`-called; each body-checked
  (dynamic `this[svc.opens]`, `live/main.js`, look.js string dispatch).
- Three read-only auditors: dead exports (still running at ship time — its
  findings, if any, are v11.90 fodder), version-zip historian, reachability
  (audio/honours/screens/spells). Parent re-read every body before grafting;
  the audio census was re-derived with an independent script.

## Zip triangulation (historian, in-memory reads of FULL zips)
Current `live/src` == v11_88 FULL zip (218 files, CRLF-normalized). v11_50 →
now: zero dropped wiring on every axis (functions, imports, key codes, fx
names, polyglot keys). v9_98 → now: no file or export deletions. Three real
unwirings, all deliberate and in-code documented: `SURVEY.seasonOf` gate
(counter in `seasonTurn()`), `factor.js` (re-export shim; defs in
`storesplate.js`), `OF 9` plate column (data kept via `capacityOfHolding`).
Conclusion: the missing wiring was never-wired, not unwired. Do not
"restore" the debunked cluster (factorSale/saleLine, civics.bands as
powerBands, isAvailable, titheOf, ensureFollowerKit — all live).

## Shipped seams (marker V1189_DOORWAYS)
1. **The fold.** `tryFold(toId)` (game.js) — seated+, three wards, essence by
   distance — had zero callers. Atlas **F** now folds to `atlasAim`; the aim
   readout advertises it. Refusals still name the failed gate.
2. **The search.** Both help plates promise `S` = Search; in play S only
   opened the plane market in sell mode, and `doSearch`/`searchAdjacent`
   (look.js) had no key. S now sells at a plane counter (`planeShopAt()`)
   and searches elsewhere; plates amended to match.
3. **Honours with events.** `considerSteam` read `extra.parcel` /
   `extra.audience`; no caller sent them, so `A_PARCEL_HELD` and
   `A_WORD_AT_THE_HALL` could never fire. `adoptHolding` (the one door) and
   `openAudience` call `noteHonour` now. `UNTOUCHED` was only considered
   inside `checkAchievement` *after* a mount feat unlocked; the
   `considerSteam` call is hoisted above `if (!def) return`.
4. **Sounds un-silenced.** Played literally with no synth case: chest-open,
   chest-close, factor-sale, fanfare, governor-established, governor-posted,
   great-person, march-step, parley-open, portal-descend, warp-in, workshop
   — aliased in `synth()` to existing voices. The combat ternary
   `arrow-hit`/`blade-clash` now names `arrow-thud`/`blade-hit`.
   `unmaking` (defined, never played) sounds when the Unmaking catches you;
   `tack-clink` rides under a mount gear change. (`hiscore` is a
   MusicManager catalogue name, not a synth gap.)

## Verified dead ends (left alone on purpose)
- `hearingRivals()` / `myPressRule()` / `registerYield()` — uncalled, but
  the live succession paths use `rivalClaims()` and JS `pressable()`.
  Swapping in the kernel press rule is a balance change needing an
  equivalence proof → Douglas-gated (kernel-parity, ledger).
- Six sounds still defined-but-unplayed: clash-volley, banner-wave,
  planar-rumble, palisade-creak, sconce-flare, error. Sites were suggested
  by the auditor but not individually proven; left for a placed pass.
- Screens/states: clean (19 states handled; `'reach'` state comparisons are
  redundant disjuncts, harmless). Spells/items: no dead kinds. House wings
  cannot carry vault/larceny (retinuemagic.js filter) — read as design.

## Proof
`tools/v1189_harness.mjs` (red 11 → ALL OK), full battery
`_out/battery-v1189`, ship `tools/ship.sh 11.89`, receipt
`_out/release-v11_89.sha256`. Nothing uploaded; Douglas uploads.
