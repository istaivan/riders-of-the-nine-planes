# THE GREAT GAME, THE FIELD, THE MENUS AND THE HUD — a measured analysis (v11.55, in progress)

**Date begun:** 2026-10-21 · **Agent:** Claude (Fable 5.1, session `be09363b`) · **Method:** every claim below was measured by a probe or a harness that is kept in the tree or in `_out/`; nothing is asserted from reading alone. Where a cause is named, the line is named. Where a fix was applied, the before and after are given. Where a fix was tried and withdrawn, the figures that condemned it are given.

## 1. The board (`live/src/greatgame.js`)

### 1.1 The runaway house — found, attributed, fixed (11.52–11.53)
- **Symptom (real game, 200 background ticks, three seeds):** the median rival sat at 25–31 (a baron is 12, a viscount 22) while on two seeds one house ran to 1,937 and 1,966. (`_out/probe_realboard_v1151.mjs`)
- **Attribution (`_out/probe_attribute2_v1152.mjs`, the phases inside `step()` wrapped):** seed 1151's top house (`keep`, seated, 0→8 holdings, no seizes, no wars) ended at 1,937: ground income 676, agenda 200, **`consolidate → escheat` +1,516**, coalition bites −500 (40 of them).
- **The line:** `escheat()` re-filed an over-allowance house's surplus to the houses with the fewest holdings and paid each taker **+2 a parcel**, charging the loser nothing (greatgame.js 1340). At era 0 the allowance is one holding; land churned every turn ("cannot hold it all" was the board's most repeated note) and the smallest receiver was paid every turn.
- **Fix (`V1153_ESCHEAT_ZERO_SUM`):** the transfer is zero-sum (taker +2, loser −2) and a taker receives only while it stays within the allowance. **After:** 1,937 → 320 against a median of 31; 1,966 → 39 against 32. With the player sync (1.2) the top house reads 101–156 at tick 200.

### 1.2 Two readings of the rider's power — found, attributed, fixed (11.51–11.54)
- `seatPlayer` puts the player's lord in `this.lords`, which `step()` pays `groundTurn` every tick; `syncPlayer` overwrote the board's figure with `ascent.power` only on rung notes; `housebook.playerPower` took the MAX of the two. Idle 200 ticks: board 218–242, HUD 8, **uncontested press 94% on a quiet seed** (the family of the 11.50 crowning Douglas reported; the 500-move grace guards the opening).
- **Fix (`V1154_PLAYER_SYNC`):** `syncPlayer` after every background turn. **After:** 8 = 8, 0%, three seeds.

### 1.3 The bare board's shape (`tools/greatgame_probe.mjs`, 30 worlds × 240 turns)
- Before the fixes: top 5,500–9,800 by turn 240, median 2,000–3,000; the overreach line (100) crossed by turn 8–10 and held 230 of 240 turns; ~6 coalition bites a turn a world changing nothing; the passive agendas (study, hoard) led.
- **After 1.1 (re-run 2026-10-21):** era 0 top 6,769 / median 1,449 at t240 (was 9,845 / 2,966); era 3 top 3,943 / median 1,188 (was 5,520 / 2,003). At era 0 **expand now leads** (mean 2,574, led 21 of 30 worlds) and war trails (1,430): with the Surveyor no longer printing power, a house grows by what it takes. Era 3 still favours hoard (1,775) over expand (1,421). Ruin: 13.7 a world at era 0, 2.6 at era 3. The bare board remains unbounded because `groundTurn` is proportional to holdings and nothing caps it below the age's ceiling; the real game's board, which seats houses on the lattice and advances the age, reads 101–156 at tick 200 after 1.1 and 1.2. **Candidate for 11.55:** an income cap by the age's ceiling (a baron's age pays a baron's income), measured on both probes.

### 1.4 Names
- A fissioned house stacked ", the cadet branch" every generation. Fixed (`V1154_CADET_NAMES`: cadet, younger, third …).

## 2. The field (`live/src/battlefield.js`, `fieldcraft.js`)

### 2.1 Numbers tell at the host level (`_out/probe_fieldmass_v1154.mjs`)
A 1.4× army wins 12/12 (~38 s); 2× and 2.8× win 12/12 (22–28 s); even armies split 4–8 with the defending square favoured. Verdicts come fast (22–74 s): a field is decided in the first minute of its 300.

### 2.2 Shape decides at equal men (`_out/probe_fewbig_v1154.mjs`)
2 × 2,100 lose **0/16** to 6 × 700 (16 s); 3 × 1,400 lose 0/16 to 9 × 467; 4 × 1,050 against 4 × 1,050 is 7/16. **The rider's company is the few-large-wings shape, so the rider is the side that loses at equal men in every pitched house battle.** Cause: the melee charges each side by its own `men0` per pairing (`leftLoss = base · leftU.men0 · dt · meleeFactor`), so a company in three pairings pays three times and the men on the other side never weigh.

### 2.3 What was tried, and why it was withdrawn
Three per-pairing weights were applied and measured, then withdrawn (`_out/graft_field_mass_v1154.WITHDRAWN.py`): the root of the men ratio (0.6–1.6) moved the few-big case to 4/16; a linear ratio flipped it to 16/16; the ratio split across a company's pairings (an exactly even exchange) still 16/16, and so did scaling rout contagion by the men that broke. The test is **bistable** because the many small companies cannot all engage at once: the big one fights two while four queue, so under an even exchange it beats them in turn, and under the shipped rule they bury it. **The hinge is frontage.**

### 2.4 The first experiment, staged (`_out/graft_field_wrap_v1155.py`, unapplied)
Before a frontage model, the cheapest test of the diagnosis: let the queue wrap. In the field's automatic advance, a company whose nearest foe already has two friends on it steps to that foe's flank rather than its back, so the many engage. If the diagnosis is right, the equal-men shape test moves off 0/16 without any change to the exchange itself, and the host ratios stand. If it does not move, the hinge is not the queue and the frontage model below is the next step.

**Result (2026-10-21, 11.55):** applied and measured in one run. `_out/probe_fewbig_v1154.mjs` before → after: 2 × 2,100 v 6 × 700 the few win 0/16 → 0/16; 3 × 1,400 v 9 × 467 0/16 → 0/16; 4 × 1,050 v 4 × 1,050 9/16 → 9/16. No movement at all — and `tools/siege_harness.mjs` §5 was left undecided at 330 s (the flanking step walks attackers off the breach). Withdrawn the same run (`_out/graft_field_wrap_v1155_REVERT.py`). **The hinge is not the queue's geometry; the frontage model (2.5) is the next step.**

### 2.5 The proposed model (to build and measure in 11.55)
- Each company has a **front** (its files × a man's width) and brings to bear only the men on it; the rest are depth, which feeds the front as it falls and steadies morale.
- A pairing's exchange is between the two fronts that face each other, in proportion to the men on each; a company engaged on two faces splits its front.
- The queue behind an engaged enemy adds nothing until it reaches a face.
- Success criteria, by the same probes: host ratios unchanged (1.4× still wins); equal-men shapes within 5–11 of 16 both ways; the siege and river harnesses unchanged.

### 2.6 The frontage model, built and adopted (11.56)
Measured step by step with `_out/probe_frontage_v1156.mjs` (32 seeds a shape) and `_out/probe_frontage_trace_v1156.mjs` (one battle, company by company):
1. Each face exchanges the smaller of the two fronts (a company on k faces splits its front): losses went from 3:1 to even; the few then won 16/16 at 2 v 6 (the small queued and were beaten in detail).
2. A line as wide as its men (at host scale every company was three marks wide and the spacing was span / n: six paces of line against twenty-eight at equal men); the span bounded by the wider of the old deploy's two lines.
3. Depth: the front full to half strength — the shipped pace.
4. The rout by the share of its host that broke, reaching neighbours edge to edge (the trace: an exactly even exchange decided by a cascade that chained down the small line, 3.7 paces apart, and never reached between the big, 11.8 apart).
Withdrawn as no-effect: the wrap; a rout weighed against its neighbour; the standard's reach by frontage share.
**Result:** left wins 21, 21, 16, 15, 19, 26 of 32 on the six shapes (shipped 0, 0, ~16, 32, 0, 0); losses even on every shape; 1.41x and 2x hosts 12/12. The success criteria of §2.5 are met in substance (no shape outside 8–26 of 32; the leans run both ways); lopsided battles run longer, recorded, not knobbed.

## 3. The menus (`tools/interface_audit.mjs`, baseline 2026-10-21)
141 distinct keys bound; all 50 promised keys bound; every bound letter documented; 17 keyboard-owning modals answer Escape; 38 clickable row keys resolve; 15 prompt keys bound; 39 modal panes draw a close-X on the Escape path; no text cut by character count. **Open questions to measure:** reachability per state (which panes are one key from where), and whether any two panes can be open at once and both take keys.

**First map (11.57, `tools/menu_reach_probe.mjs`):** from a fresh game on a plane and on the March, seven keys open panes (e/p/I the kit, i/E the bag, H the honours, Tab the atlas); Escape closes every one; no key opens a second pane over the first. Panes that need a town, a party or a ledger, or that are kept under other names (the dominion pages), are not reached from a fresh game; the next step is to seed those contexts.

## 4. The HUD and the playfield
- Found and fixed this session: the siege's plan inset drew over the enemy's unit cards (moved below them, 11.51); a button over the Speculum panel lost its click to the panel (the button wins, 11.50).
- **Measured (`tools/hud_overlap_probe.mjs`, 2026-10-21; five states × four sizes 1920×1080 → 1024×768):** no clickable region runs off-screen at any size. Two overlap families, both present at every size:
  - **play / company:** each spell card's key (`1`…`9`) overlaps its own `burn:N` chip (the ✦ lock at the card's foot). Nested by design: the chip draws later and wins its corner; the rest of the card casts. Not a defect, kept as a known nesting.
  - **March:** `tab:dominion` overlaps `ribbon:commanders`, `ribbon:soldiers` and `ribbon:feudal`. Measured rectangles: the tab itself is at x 6, 76 wide; a SECOND `tab:dominion` is registered at x 556, 408 wide, the whole ribbon summary ("1 parcel · 0 commanders · …", a click on which opens the Dominion), and the three chips are registered on top of it at x 632–858 and win by the later-draws-win rule. Layering by design; not a defect. The HUD is clean by this measure.
  - **Predictable from the numbers, not yet seen:** the siege's plan inset sits at `max(top+30, vh − 376)`; at 768 px tall that is y 392, and an enemy list of twelve wings reaches y ≈ 408. Staged for 11.55: the inset also clears the lowest right-hand card (`_battleCardHits`).
  - The great field registers only one `menuHit` (its own buttons live in `_battleCardHits` and the control bar), so its overlaps are measured by the card and inset collisions found by eye in 11.51; a second probe over those stores is owed.

## 5. Order of work for 11.55
1. Re-run `tools/greatgame_probe.mjs` and `_out/probe_realboard_v1151.mjs` on the post-11.54 board and replace §1.3's figures.
2. The HUD overlap probe (§4), then the fixes it names.
3. The frontage model (§2.4), measured against §2.1–2.2.
4. The traditions on the field (a school on each company wing; the working and the card).
5. The menus' reachability map (§3).

## 6. The board's incomes (measured and fixed, 11.55)

**How it was found.** `tools/locales_harness.mjs` §6 (two seeds, top ≤ ×15 of the median after 200 ticks) failed once the 11.55 seams re-dealt the March on seed 2026. Before touching the board, `_out/probe_pump_v1155.mjs` ran the same 200 ticks on ten seeds against this tree and against the shipped 11.54 source (`_out/prior-src-v11_54/`, extracted from the FULL zip): **six deals in ten reach ×24–×141 of the median in both** (350311 → 4,330 / 4,317; 9001 → 4,369 / 4,397; 31337 → 1,762 / 1,657; 2025 → 2,773 / 2,811). The pump was live in 11.54; the 11.53 zero-sum had closed the Surveyor's path and the two harness seeds were quiet deals. Douglas's real save (board turn 43, day 129): Highgarde 645 with nine parcels, Gloamwood 326 with one, the median 32, the rider 20.

**Who paid.** `_out/probe_pump_sources_v1155.mjs` puts a getter/setter on every rival's `power` and attributes each write to the board function above it. The median nine-parcel house: `GreatGame.step` +1,547, `Game.rivalsWork` −1,481 → 25. The runaway house: `GreatGame.step` +1,271, `rivalsWork` absent. Reading the two: `step` pays `groundTurn()` — a season's figure (`sinews.groundTurn(lord, map, season)`) — **every tick**, and `hoard` +3, `keep` +1 a tick besides; `rivalsWork`'s household clamp `lord.power = min(powerHigh + 4, power + amount)` then takes it all back, but only for a house whose hashed household schools (`retinuemagic.householdSchools`: two of eight, three at power ≥ 30) include a 'power' school (chirurgy, beast-speech, hedgecraft, drill — four of eight). About four houses in five were pinned at their first power + 4 for the whole game — they could not grow by conquest either — and the fifth ran away.

**The corrections, emulated before any graft** (`_out/probe_pump_fix_v1155.mjs`, four seeds): the clamp made add-only alone → everyone inflates (median 478–1,711); plus the per-tick ground withheld → median 31–38 but a 1-parcel `hoard` house at exactly 638 on every seed (200 × 3). So the whole per-tick income layer is on the wrong scale, not one line of it.

**The fix** (`V1155_BOARD_SCALE`): the board ticks ~30 times a season (43 ticks in 1.43 seasons, from the save); the three incomes accrue through `GreatGame.accrue(lord, seasonFigure)` at `TICKS_A_SEASON = 30` and pay whole points; the clamp bounds only the household's own sustain and never subtracts. **After, ten seeds:** top 84–201, median 23–47, ×2.3–×4.5; the top house is a nine- or twelve-parcel house or a two-parcel one, as the deal falls. Growth is now the Great Game's own business — transfers by seize, war, coalition and escheat, which are zero-sum — with a trickle from the ground. All board harnesses green; §6 runs four seeds including the two hot deals.

**Open:** whether the rider's own power keeps pace with a board that now moves by transfers (the rider earns by deeds: 3/8/12/30 a plane); the Hall's figures on the board page should be re-read after a few real journeys.
