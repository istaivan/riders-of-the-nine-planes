# CLAUDE BREADCRUMB — v11.90: In Play

**Date:** 2026-11-10 · **Agent:** Claude (Fable 5.2) · **Previous:** 11.89 (Wonder, `_out/release-v11_89.sha256`)

Douglas: deep systemic improvement plus new content, in line with the whole roadmap; read the codebase, the
playbooks, polyitch and polyasset and use them; keep it Steam-compliant; a full budget, then ship. Both histories
were read first (Wonder's overnight sitting, 11.85–11.89, and my own 11.84/11.85).

## The finding

Wonder's last auditor (dead exports, landed after the 11.89 graft) listed `polybrag.js` first: "game.js imports all 65
and calls only 14". Followed to the glass: the splash deck prints **▸ IN PLAY** under every one of the 66 plates
(game.js, three decks), and `polybrag.js` opens "every item carries an active, substantive mechanic in the live game".
Read call by call:

- 11 calculators had a caller. A few more promises were written inline (the Cinder's +1/+4, the Bolt's +3).
- Three wirings wrote a state nothing read: `buffs.shield` (+15 a descent; decays a point a turn in `tickBuffs`,
  absorbed nothing), `player.hazardImmune` (+12 at a moongate; no reader, no countdown), and the ley-rift's cap
  `this.player.momMax || 5` (no such field; always 5).
- Five Cadastre sheets promised immunity to briar, ice, slag heat, lightning and the void. A plane had none of them.
  The geothermal vent of `finishStride` hisses and does nothing else.

## What was built

`live/src/inplay.js` (marker `V1190_IN_PLAY`): the rules, the tally, the hazards, a self-check on a stub rider.
`polybrag.js` is untouched and stays the authority for every number. No `ROT.RNG` anywhere in it.

Seams in game.js (graft `_out/graft_inplay_v1190.py`, 47 exact anchors; `_out/graft_inplay2_v1190.py`, 2):
`damageEnemy` (Lattice, Matchup after the kernel's permille, harmonic), `aoeDamage` (no falloff; two log lines
amended to say so), `applyGraze` + `cast` (the graze's +3 and the stride kept), `chargeThrough` (overrun, the ember),
`castCinder` (the wake), `castNova` + `stepToward` (the chill), `castSnare`, `castCleave` + the shooter's test in
`enemyTurn` (the veil), the four places a blow lands on the rider (`INPLAY.ward`), `die` (the jaunt, before the heir),
`castNightstep` / `castRimewall` / `castQuickening` / `castSunspear` / `castSunder`, `tickRegen`, `finishStride`
(`onStride`), `endPlayerTurn` (`onTurn`), the plane and run resets, the tricks loop, `breakTerrain` (files the sheet),
`effMomMax`, the HUD's speed line, `secretSenseRange`, and the three plate decks (`plateLine`).

Decisions I made, each one dial in polybrag.js or inplay.js:

- **The five sheets are FILED, not free.** An unconditional immunity to a bite makes the bite pointless. Opening a
  seam of that stone files its sheet (`ascent.sheets`, so it rides the save with the house). The plate says which.
- **The bites are small and never kill** (`hurt()` stops at 1). Only the five home lithologies bite.
- **Nightstep's contingency is armed by casting Nightstep** and spent by the blow. Unconditional it is immortality.
- **Rimewall's stance** follows a rider who has raised one this journey: a turn re-lays the barrier, twelve turns apart.
- **The Almanac** senses at 3; night-owl and seeking moved to 4 and hawk-eye to 5 so the relics keep their lead.
- **The Matchup** is the plate's 1350 over the kernel's 1250, applied after `KERNEL.arcana_permille`. Kernel ABI untouched.
- **The Threat Map's +2** only when two or more foes stand beside the rider (a flat +2 always would flatten the early game).
- **The falloff**: the plate ("100% full damage across radius") and two log lines ("less toward the edge") disagreed.
  Resolved to the plate. This is the largest buff in the version (a Sundering Charge was 46% at its edge).

## Polyitch

`rp_inplay_prime / _lattice / _scale / _ward / _ice_turn` appended to `tools/wasm/rider_poly_kernel.c` (the caller
passes the plate's numbers, so C restates none). Built with `polyitch build --path . --languages clang --out
_out/polyitch-v1190/dist`, proved from scratch with `INPLAY_WASM=… tools/inplay_parity.mjs` (23,487 cases), exports
compared (55 kept, 5 added), then installed over `live/polyitch/pkg-clang/rider_poly_kernel.wasm`; the 11.89 module is
at `_out/polyitch-v1190/prior/rider_poly_kernel.v11_89.wasm` (sha 6324bec4…). Bridge: `polyglot.js` `inplayLattice`,
`inplayScale`, `inplayWard`, `inplayIceTurn`, the JS as the twin (`_out/graft_inplay_bridge_v1190.py`).

**A trap, and what I did about it.** That build ran in graft mode (polyitch.toml `graft = true`) and rewrote
`live/index.html` line 245 from `./polyitch/polyitch_glue.js` to `./dist/polyitch_glue.js`. I restored the line and
checked `live/index.html`, the glue and both kernels byte-for-byte against the shipped 11.89 itch zip before going on.
`rider_kernel.wasm` was rebuilt in scratch too and NOT installed (the ABI-78 kernel is not this version's business).

## Polyasset

`polyasset gameplay`: 53 play call-sites, "in play". `polyasset assetcheck` ran. The ship runs `polyasset budget
--write`. No new house file: the 66 plates are already the LOOK; 11.90 is their RULE and their PLACE.

## Steam

`tools/valve_check.py` in the battery (depot, AppID, build files, 56 honours, `steam_appid.txt` excluded).
`steam/app_build.vdf` says v11.90. No achievement was added or renamed; no network call was added; saves are where
they were (`ascent.sheets` is one more plain object inside the house). The Steam build on file is still 11.82.

## Not done, on purpose or for want of budget

Sixteen plates (ledger V1190, each with its reason). The Threat Map's cells are not drawn. The burning wake is shown
by bursts, not a tile ink. `V1159_SOON_NEST_FIGURES` and `V1185_SOON_TEXT_FIT` are untouched. Nothing was played: the
seams' bites and the top-speed stride change how a plane rides, and want a ride before anything is tuned.

## Proof

`tools/v1190_harness.mjs` (red on 11.89, `V1190 OK`), `tools/inplay_parity.mjs`, battery `_out/battery-v1190/SUMMARY`,
ship `tools/ship.sh 11.90`, receipt `_out/release-v11_90.sha256`. Nothing uploaded; Douglas uploads.
