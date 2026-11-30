# WONDER BREADCRUMB — v11.91: The Rest, Kept

**Date:** 2026-11-10 · **Agent:** Wonder (Muse, muse-wonder-full-1.0) · **Previous:** 11.90 (Claude, Fable 5.2, `docs/CLAUDE_BREADCRUMB_v11_90.md`)

Douglas: continue on Riders exactly where Fable left off — read the entire conversation history
(Fable today `54b6a71b` chosen, last night `5a7c4d45` too; own prior `01a1c400`), the hygiene
playbook's convo paths, the codebase, roadmaps and playbooks, most especially the 11.90 crumb; keep
it Steam/Valve compliant per the Valve playbook; press the Easybutton and relay its numbers; verbose
checklist throughout. Reader agents (4) recovered convo/canon/codebase; seam explorers (3) mapped
this version's grafts. Gentle presses relayed in chat each time (6.5→12.3, 8.6→12.4, 9.3→12.4,
8.7→12.1, 8.2→11.7, each +3.2..+5.8 GB).

## First, 11.90 was closed out (Fable's own "What's left", in order)

1. **Battery.** First run 169 ok / 2 not — both 11.90 regressions, green at 11.89:
   - `v1171_harness` crash: inplay's fire lived at `g.burning`; game.js has owned `this.burning`
     as the v11.71 augury state since the burning script. `onPlane` stamped `[]` over it and
     `readAugury` threw. Renamed `g._ipFire` everywhere (13 sites) with an augury sentinel in
     `inplay.selfCheck` — `_out/graft_batteryfix_v1190.py`. `v1190_harness`'s two peeks followed.
   - `proof_harness` 1-2: the descent shield Fable kept now soaks, so hp-counting saw zero hits.
     Probe first (shield 15→7, hp lost 0; cleared, 8): product correct, fixture isolates the
     shield exactly as it already isolated the ward. Assertions untouched (`8 -> 5`, `10/10/6`).
   Re-run: **BATTERY DONE 171 ok / 0 not**. `valve_check OK` (run explicitly — it is NOT in
   `battery.sh`; Fable's "in the battery" was loose).
2. **Played by eye** (fresh profile, real keys; trailer-temp puppeteer is a husk — see ledger —
   so a scratch `%TEMP%\rnp-play-node` with its own package.json): title → saddle → plane,
   shield 15 live, SPEED 2/8, column kill + loot + achievement, console clean but for muted
   `titlebgm.ogg` aborts. Seen and ledgered: title caption row crosses its flavour line (V1185),
   cramped SOULS sub-line, and `[object Object]` in the column log (fixed in this version).
3. **Shipped.** `tools/ship.sh 11.90` every step 0, probe `11.90.0`, receipt
   `_out/release-v11_90.sha256` (itch `4eea590e…`, exe `a7121050…`). Nothing uploaded.

## What was built (11.91)

In `live/src/inplay.js` (marker `V1191_THE_REST_KEPT`), Fable's pattern throughout — polybrag is
the authority, each rule tallies on its plate, nothing draws from the seeded stream (the vault's
relic uses the house loot path at a player-caused moment, like a kill drop). Grafts
`_out/graft_restkept_inplay_v1191.py` (keepers + self-check) and
`_out/graft_restkept_game_v1191.py` (12 game seams + 2 look seams):

- **Moongate gallop** — `gallopHeld` feeds `step_momentum`'s sameHeading at both stride sites
  (normal + companion swap); while `hazardImmune` runs, a turned heading keeps momentum.
- **Grant of Arms, the follower's half** — `armsColumn` after the volley is drawn: +1 a man
  into the press band (inside `columnVolley` the cap/split would eat it).
- **March in Geometry** — `roadCost` in `rideCost` only (routing/`moveCost` stay integer);
  natural `road` tiles and wrights' ways at grade ≥2 cost 0.5; tallied where spent
  (`roadSpent`), so spawn probes cannot pollute the plate. `march.move` goes fractional by
  halves; daily refresh re-integers it.
- **Steppe relief** — +2 in `revealReach`; March plains→`plain`, scrub/road→`open` (the helper's
  words; no such terrain ids exist), the Material Steppe by id. Its **archery half stays open**:
  nothing the rider looses has a range to lengthen.
- **Caverns relief** — foes were already dotted unconditionally; heard ones (≤8 in
  `caverns`/`under`) now wear pale blue and "(heard)". Tallied once a plane.
- **Bestiary recall** — `recallBits` in `look.js`'s foe block: reach ("looses at seven" — the
  hardcoded reach), `blow N`, the answering arcana by inverting `beats`. There is no defence
  field to print; the warden's brace was already phrased. Tallied once a beast kind a journey —
  the hover asks every frame and must not farm the plate.
- **Requisition** — chapter = `plan.size === 'chapter'`; flag stamped on the *site* (plans
  rebuild); a quiver of 12 (`REQ_QUIVER`) through `giveKitItem(makeAmmo(...))` after the gate
  has let her in. `checkBureauRequisition(size, 'bureau')`: chapter houses are the Bureau's.
- **Vault plan** — there was no vault event at all: the recess fires on the first stride inside
  `world.vault.cells` (inside `onStride`, no new game seam): one forced named roll, once.
- **Verdant Surfacing** — +1 hp a turn on verdure planes in `onTurn` (the `regenFactor`
  precedent for "verdant turf"; there is no floor-terrain id and no `vitality` field).
- **The Unissued Case** — the Withheld strictures existed in `CODE` (indices 6–11) but the
  Guild-Seat keys ran 1–6 only. The row now continues 7 8 9 0 - = (same epitaph as the spells).
  No plane-clear essence existed to multiply: the base is the Register's scale
  (`calcArchivalEndowment`), the helper returns 150% whole, so `clearEssence` pays the delta
  after `judgeCode()` inside the ward-break — an ambled crossing beholden to nobody pays nobody.
  The open-country `case 'ascent'` exit does not judge the Code and does not pay (recorded).
- **Threat ink + wake ink** — one pass after `_toPx`: `_ipFire` tiles orange, fading with `ttl`;
  `threatCells` (4-neighbours of live foes, the melee truth) in rose. The +2 was Fable's; the
  picture is this version's.
- **`[object Object]`** — `betterGear` returns `{n, converted}`; `betterResult.n || betterResult`
  at n:0 interpolated the object. Fixed at the assignment; the name line now uses `shortName`
  (elevation.js, already imported) so the log names the man, not his job word.

Census: **51 of 66** polybrag calculators called from play (43 at 11.90, 11 at 11.89).

## Decisions and dials (all in inplay.js)

- REQ_QUIVER 12 arrows, once per chapter site. — Bestiary tallies beasts known, not glances.
- Steppe tallies once a turn; Caverns once a plane. — Clear essence rides the ward-break gate.
- Threat cells are melee truth (4-neighbours); a ranged foe's disc of seven would paint the
  whole glass rose and say nothing. — No C twin this version: no new integer chain needed one
  (kernel ABI and polyitch untouched; parity battery still guards Fable's four).

## Steam / Valve

`tools/valve_check.py` green before battery and ship (run explicitly; tree half). AppID 5538240 /
depot 5538241 untouched; `steam/app_build.vdf` says v11.91; no achievement added/renamed (56);
no network call added; saves: no new field a reader needs (`site._ipReq` rides the site object;
tallies stay transient as at 11.90). Controller claims remain unmade (not pad-played). Steam build
on file is still 11.82 — Douglas uploads itch + Steam.

## Not done (ledger V1191 keeps each reason)

Gated for Douglas: Twenty-Seven, First Survey / Parcel Card, Gate Network. Design ground missing:
Goetica (a plane has no morale), Weather/Water (no storm/flood), Terrain Ledger (no wear), shrine
essence (no cap), steppe archery (no range). `V1185_SOON_TEXT_FIT` beyond the log fix (title
caption crossing seen by eye — next), `V1159_SOON_NEST_FIGURES`, six unplayed sounds by ear,
`polyasset assetcheck`'s unread verdict (Fable's background task; rerun when convenient).

## Proof

`tools/v1191_harness.mjs` (`V1191 OK`; the gallop through a real kernel turn, 3→4 immune and 1
bare; the oath sworn, judged, paid +5) and `tools/v1190_harness.mjs` still `V1190 OK`,
`inplay.selfCheck` clean, battery `_out/battery-v1191/SUMMARY`, ship `tools/ship.sh 11.91`,
receipt `_out/release-v11_91.sha256`. Nothing uploaded; Douglas uploads.
