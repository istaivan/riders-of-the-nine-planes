# 11.77 plan — Political continuity and consistency across every menu

Prepared 2026-10-23 from 11.76 source, the real 11.75 F8 save (seed 907128), and
isolated headless probes. This is a plan, not an implementation or a new release.
Douglas explicitly wants genuine close political reversals, including rapid 51/49
flips. Do not replace those dynamics with a cooldown or blanket restoration penalty.
His menu scope includes ALL top-bar menus, submenus, tabs, and nested detail panes.

11.76 completed locally: battery **155 ok / 0 not**, detached release SUCCESS,
receipt `_out/release-v11_76.sha256`. Preserve those artifacts. The unrelated unused
FORTIFICATIONS import warning in townwalls.js is identical to sealed 11.75; resolve
its intended use during 11.77 preflight instead of silently suppressing the checker.

## The systems finding

The central problem is that a menu projection sometimes acts as authoritative
state, while other paths compute a different projection or forget its inputs.
Individually plausible components therefore disagree when composed:

1. The board builds a claim; a display shortlist truncates it; a reign-validity
   check interprets absence from that shortlist as loss of eligibility.
2. Coalition strength becomes a road-specific penalty, but remains named weight;
   a downstream evaluator applies the road multiplier again. The NPC decision
   path instead passes zero coalition weight.
3. Saving retains basic power and favour but drops other inputs to the same
   calculation. Restoring changes the answer without a political event.
4. Menus label several different quantities as POWER or income, while a displayed
   readiness result can omit a restriction enforced by the action handler.

Fix the data contracts and decision paths first. Editing individual labels or
tuning probabilities before that would obscure the cause. Conversely, do not
force base power, aggregate power, field strength, population, and income into one
number merely because their labels overlap.

## Measured findings, ordered for implementation

| Priority | Evidence | 11.77 action and acceptance |
|---|---|---|
| P0: false deposition through shortlist | A six-rival fixture gives the sixth house Acclamation 100: its direct claim is pressable, but `rivalClaims()` omits it and two `tickImperialSeat()` calls depose it for lacking clout. Mortality was held off to isolate this path. | Separate complete claim enumeration from top-five presentation. Evaluate the actual incumbent directly. Permuting or enlarging a display list must never change eligibility, removal, or who can challenge. |
| P0: different arithmetic for AI and menus | In the restored F8 state, a rival's contested claim is displayed as **52**, while `rivalMayPress()` evaluates the same scores at **138** by passing zero opposition. Other rows reproduce 51/138 and 49/136. | One evaluation record for rider, rival, preview, automatic challenge and succession display. Compare effective values on both sides; rank the full eligible set by the actual decision value, then truncate only for display. |
| P0: coalition penalty applied twice | A conquest-led fixture produces raw coalition 87; `myCoalition()` converts it to 122; `contestedWeight()` converts that to a bite of 171. One application gives 122. Both resulting weights hit zero in this fixture, so a changed winner is NOT yet demonstrated. | Distinguish raw coalition strength from applied penalty. Apply road weighting exactly once. Add an unsaturated fixture that changes the outcome, and assert identical JS/loaded-kernel composition; existing kernel unit parity alone cannot catch this call-site error. |
| P0: reload changes politics | Setting valid live fields `claimRefusals=2`, `playerCoalition=6`, and one lord's pact/beaten flags, then serializing into a fresh Game, loses all four. Coalition changes **109 → 87** without a turn. Their actual writers include game.js 10274/10284/16625 (pacts), 11452 (beaten), 11367/11370 (refusal consequences). | Persist authoritative political inputs with old-save defaults. Regression must create them through real pact/Lists/refusal actions, then compare decisions before/after a fresh-process restore. Audit generation, vassals, relationships, leadership timers and history too; these additional omissions remain candidates until measured. |
| P1: power disagrees within and across menus | Same F8 state: HOUSE → Fealty shows **10**, HOUSE footer/dropdown and THE BOARD row show **82**. `houseplate.fealtyRows` reads board/base power; `housebook.playerPower` adds holding floor and sworn-house contributions. | Decide and name base versus aggregate power, expose the breakdown, and reuse it wherever the same measure is meant. Audit peer comparisons and vassal double-counting before choosing either as the council/AI authority. Do not blindly replace every 10 with 82. |
| P1: action readiness is incomplete | The 11.76 restoration guard reaches `pressClaim` and the T chip. `successionPlateData`, `SUCCPLATE.pressRows`, and the footer still derive readiness from the four-road thresholds. | A shared eligibility result must include era, grace, incumbency, restoration judgment and road eligibility, with reasons. All press previews/buttons must explain the refusal the handler will enforce, and immediately reflect a real reversal. Prove the displayed contradiction explicitly before changing each surface. |

Primary anchors: game.js `rivalClaims` (11210), `myCoalition` (11265),
`tickImperialSeat` (11533), `rivalMayPress` (14265 vicinity),
`successionPlateData` (43631), `housePlateData` (43714), `boardPlateData` (43796);
interregnum.js `rivalClaim`, `contestedWeight`, `pressClaim`;
journey.js `serializeGreatGame` (55), `restoreGreatGame` (106);
housebook.js `playerPower` (67). Use method names if later grafts shift lines.

## Every top-bar menu and submenu is in scope

The probe enumerated **12 menus, 48 tabs, 105 dropdown entries** in this save and
rendered all 48 tab pages headlessly without exceptions. Counts of dropdown entries
depend on the current houses and holdings. This proves enumeration and drawability,
NOT numerical agreement, visual layout, or that every nested action is correct.
Some late menus were exercised directly for coverage although locked at this rung.

| Menu | Every tab | Nested and cross-menu checks required |
|---|---|---|
| DOMINION | Parcels, Towns, Yield, Watch | Every parcel/town row, city detail, production hover, ribbon and dropdown totals; disconnected ground explicitly distinguished. |
| STORES | Commodities, Works, Logistics, Deficits | Store hover breakdown, work selection/build cost, deficit details, each resource and net flow; zero works pool must not fall back to an obsolete nonzero alias. |
| EXCHEQUER | Income, Upkeep, Vassals, Houses | Source breakdowns, wages/forgiveness, garrison strongboxes, retainer roll, town and house details; coin versus essence and gross versus net. |
| ARSENAL | Artificers, Spoils, Utility | Every assignment/work order, item/valuation detail, utility contribution; costs and availability before and after actions. |
| DEMESNE | Planes, Towns, Census, Frontier | Full city-screen tab tree, production/rights/fortification details and all child dialogs; ownership, population, tier, output, garrison and capacity. |
| HOUSE | Fealty, Vassals, Council, Deeds | Each lord/retainer sheet, Housebook, linked Exchequer, ranks and sworn-house contributions; Council here means officers, not the removal electorate. |
| MUSTER | Companies, Roster, Garrisons, Tactics | Every officer/soldier sheet, equipment and orders, detachment/recall, linked Demesne; distinguish commanders, soldiers, unavailable troops and battle deployment. |
| ENTERPRISE | Wonders, Agents, Caravans, Proof | Each construction, mission, caravan/route/cargo and learned-proof detail; ownership, progress, availability, funding and saved orders. |
| THE BOARD | Houses, Powergraph, Wars, Intel | Every house submenu/Housebook, campaign order and target selector, time-series hover; include/exclude player consistently and distinguish known values from estimates. |
| SUCCESSION | Roads, Claimants, Coalition, Press | Assize page, claimant details, every press route, Emperor bulletin/history, coronation support display; actual electorate and effective claim evaluation. |
| LINEAGE | Kin, Family, Houses, Bonds, Tree | Every person/house node and relationship detail, marriage/adoption/heir actions; same identity, generation, sex, age, titles and relationship directions. |
| MARCHES | Watch, Answer, Relief, Treaty | Every watched place, answer/order, relief column, treaty and diplomatic detail; actual available strength, commitment, target and expiry. |

Also observed: DOMINION dropdown says yield ¤20/season while EXCHEQUER says ¤10
comes in. This is a **scope/timing candidate**, not yet a proven accounting error:
trace gross output, connectivity, retention, strongboxes and booking. THE BOARD
labels a total 991 across 35 houses while separately showing your 82; `livingLords`
excludes the rider. Resolve whether it means rivals or realm and label it accordingly.
Board holding counts and holding records likewise need units before comparison.

Build a recursive navigation inventory from MENUS, LEDGERS, dropItemsFor,
ledgerAct, city-screen tabs, Housebook, retainer sheets and their child action
handlers. Every reachable route receives a coverage record; dynamic rows use stable
entity IDs. Do not consider the 48-tab smoke sufficient for the submenu requirement.

## The contract to implement

Each reused statistic needs an explicit identity: **entity, measure, scope, unit,
time basis, visibility**. For example: a named town's resident population now;
the rider's gross coin income for the next season; or a particular claimant's
effective weight at the current hearing. Only identical identities must be equal.

Create small shared query/evaluation functions at the existing authorities, not a
second mutable database or a generic rewrite. Menu adapters format their results.
Actions consume the same result or recompute it from the same current inputs.
Snapshot queries must not advance clocks or award/charge resources. Projected
income must reconcile to actual booking from the same pre-season snapshot.
Defeat is a resolved outcome; casualties are a separate measure. Keep 11.76's
costly-victory and pending-council regressions green.

Keep eligibility separate from claim ranking. A rightful incumbent can be sixth
on a display list; a pressable claim need not be the strongest; an unchanged
adverse council majority can bar restoration despite high road scores. Conversely,
real support or power changes may reverse that majority on the very next input.

## Reset execution order and proof gates

1. **Freeze evidence first.** Preserve 11.76, replay the real dump, promote the
   scratch repros into focused regression tests and run them red against sealed
   11.76. Save current menu text/rows and complete recursive route inventory.
2. **Repair the political evaluator.** Full candidate set, direct incumbent
   eligibility, one coalition adjustment, same rider/NPC effective comparison.
   Metamorphic checks: reordering houses, changing UI sort/page size, opening
   menus, or switching JS/kernel backend cannot change the verdict.
3. **Close persistence gaps.** Real player actions → save → JSON → fresh Game
   restore → identical eligibility, coalition, vote and available action. Test
   pact expiry, Lists defeat, repeated refusal, head succession and old saves.
   Distinguish persisted facts from safe derived caches; do not serialize closures.
4. **Wire all menus to the contracts.** Fix confirmed power and press-readiness
   disagreements first, then the whole table. Include nested views, tooltips,
   dropdowns, footers, sort/filter/scroll, and locked-menu explanations.
5. **Cross-system acceptance.** Use both the real midgame save and purpose-built
   client-town/garrison/deficit/blocked-route/zero-pool fixtures. After one actual
   relevant action, all openable surfaces agree with its result. Test save/load and
   a season boundary. Muted Electron screenshots at normal and compact sizes;
   assert rendered values as well as the query results. Fog remains intact.
6. **Release only after proof.** New self-checks and smoke entries where needed;
   relevant byte/parity checks for any polyglot changes; verify_js, scope, focused
   politics/save/economy/menu suites, then full battery, linecount and a fresh
   11.77 ship/receipt. KEEP-FOREVER, no uploads. Start the detached ship early.

If the reset window cannot fit the entire submenu audit, ship the coherent
political repair and the verified menu corrections only, and explicitly retain
the unvisited routes in the ledger. Never describe them as audited because their
parent tab opened. No unrelated roadmap features enter this cycle.

## Evidence and limits

`_out/codex-v1176/analysis_v1177.mjs` reproduces the findings;
`analysis-v1177.json` contains complete captured tab rows, drawn text, dropdowns,
and measured before/after values. Run with the existing register_hooks and muted
headless DOM. Fixtures changing political properties are isolated, synthetic tests;
they are not claims that those exact actions occurred in Douglas's campaign.
The real dump cannot independently replay the original resolved combat. The
broader conversation/source collection remains an inventory, not a completed
manual line-by-line review. These limits should survive the handoff.
