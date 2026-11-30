# WONDER BREADCRUMB — v11.87: Promised, now wired; the field in detail

**Date:** 2026-11-10 · **Agent:** Muse Code (muse-wonder-full-1.0) · **Previous:** 11.86 (`_out/release-v11_86.sha256`)

Douglas, with 41% of the sitting left: do that much more of the fancy lesser wiring, promised-but-not-wired anywhere, push with extra agents, press the easy button at intervals, ship again. Six verifiers pinned anchors; only proven seams were mended.

## Wired (graft `_out/graft_kept_v1187.py`, proof `tools/v1187_harness.mjs`)

- **The whole-plane tithe lands.** `tickStores` announced "X in tithe" and credited none of it; whole planes now credit `t.tithe` essence, and the Exchequer counts only whole planes, as booked.
- **A cut-off parcel keeps its coin.** `holding.account` remitted 35–70% of a cut-off strongbox to the rider each season against the cadastre rule (and against the Exchequer's own projection). Remit is 0 when cut off; the garrison is still paid locally first.
- **DEFICITS names a real shortfall**: stock of 1 against upkeep 20 showed "No Deficits"; the trigger is `have < needed` and the figure is the shortfall.
- **Payday exposes its sums**: `this.lastPayday = {bill, paidCoin, pledged, forgiven}` (the discharge path previously discarded paid/pledged coin).
- **An unwilling lesser says why, in place.** parley.js's contract is every option returned with `can:false` + `why`; the take row vanished for unwilling lessers. It now returns greyed (grudge, or standing) — no renderer change needed. (Row inserted at its natural position; parley keys are positional, so later rows renumber when it appears — intended.)
- **Town orders from your own inn**: `innOrdersFor` offered sway/trade/sabotage only abroad; from a client town it now targets the nearest March town that is not yours (`nearestOrderTown`), stamping the same fields a save already keeps.
- **Nobody is caught in their own house**: failed self orders (escort/hunt) no longer roll caught/lost; escort reports its season like hunt does (its guards were always counted by caravans).
- **Audience warmth on favour's scale**: `out.here` (up to 17) was written raw onto `lord.favour` (elector at 6–8). It lands clamped to ±2; the folk `impressed` write is untouched.
- **Company pane**: the symbiosis line drew at py+58 over the pool line at py+56; moved to its own row. Footer fitted.

## The field in detail (graft `_out/graft_fielddetail_v1187.py`)

- **Sky** (canvas painters, cached/per-frame as before): stars graded per plane (eclipse no longer alone); a faint double halo on the plain sun; banding across the ember disc; a ringed planet in the lattice sky; a companion crescent at the black noon; the Rime moon shaded and thinning as it sets.
- **Ground with kinds**: `battleground`'s sampler returns `kind`; scrub, plains tufts, sand speck, hill crag, forest clearings and the long-orphaned road flag paint by kind (hash scatter, near ground only, no extra sampler calls).
- **Life**: crows circle a corpse-strewn field on the field's clock; marching file-leaders raise dust.
- **Fortress furniture from the DXF plan** (`fortcraft.planDetailOf`, read off plan parts): a ditch/moat line with a gate causeway, a second inner bank line for double-banked ringforts at half height, a keep block at the back, back corner towers where the plan has towers. Drawn in the siege overlay; cosmetic (no collision/hp) except where 11.86 already made returns real.
- **Essence WMD tiers** (Douglas's question, answered in code; graft `_out/graft_firestorm_v1187.py`). Before: every discharge was a fireball — damage once at land, the column only that landing's fade (harness measured the single pulse at 0.8s). Now, on the tactician's existing scale: skill < 55 stays one-off; 55+ is a **firestorm** — three further landings at 45% every 1.1s on the same ground, the bright column re-flaring at each; 68+ is **seeking** — each pulse first walks onto the greatest clump within 9 paces, smacking the next formation, and still dissipates on the same count. Mending never sustains; the surge Ledger counts each pulse's fallen.

## Still open (recorded, not improvised)

Two-clock season; shortfall *trigger* in booking (pre-inflow) vs plate; iron/salt bites beyond the board morale target; motive.js dead core (ambush/malice wiring is Douglas's design call); concentric inner rings as a second fighting line; curved returns for ring plans (rectangle circuit still); folk trade/challenge reactions dead under parley (challenge is reachable in the pane; trade remains market-only by its own line); `followPlea` does not exist in this tree — the plea handler already answers y/n only, verified; design-flagged read-never-written residue and Argon's Steam-pitfalls/polyitch research remain as they were. Steam build on file is still 11.82's tree; nothing uploaded.

## Proof

`tools/v1187_harness.mjs` (`V1187 OK`, red 11/20 before the grafts), `tools/fortress_harness.mjs` green, battery `_out/battery-v1187/SUMMARY`. Receipt `_out/release-v11_87.sha256` is the authority on whether the ship completed.
