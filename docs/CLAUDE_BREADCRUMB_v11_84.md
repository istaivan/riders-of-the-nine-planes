# CLAUDE BREADCRUMB — v11.84: Read, and never written

**Date:** 2026-11-09 · **Agent:** Claude (Fable 5.2, its first sitting on this game) · **Previous:** 11.83 (Grok, shipped, battery 162 / 0)

Douglas: go through the whole tree and continue on the most burning systemic unrealized things; then, mid-sitting, one substantive release before the week's limit, Steam-compliant for the build review team; the release is the four zips and the Windows exe.

## The finding, as a class

The house's oldest defect is a reading that nothing writes: `c.tabooCharge` (v4.35), `g.world.walkable` (v3.90), `lord.retinue || lord.household` (v4.40). Each was found by hand, one at a time. `verify_js`, `scope_check` and `shape_audit` hold calls and names; nothing held properties.

`_out/claude-v1184/prop_audit.cjs` parses all 238 modules under `live/` with node's own acorn and sets every property READ against every property WRITTEN (assignment, object key, class member, top-level declaration, export). Builtins and the DOM are taken out. 260 names were read and never written. Most are wasm exports, three.js and tables indexed by a constant. The ones that were real are below. `_out/claude-v1184/guard_audit.cjs` is the same question for calls behind a `typeof g.x === 'function'` guard: one hit.

Run: `node --expose-internals _out/claude-v1184/prop_audit.cjs > _out/claude-v1184/prop_audit.json`. The triaged list is `_out/claude-v1184/readnever.txt`.

## What 11.84 mends (graft `_out/graft_read_never_written_v1184.py`)

1. **The hall mended nobody.** `cityHallAction`'s heal read `player.maxHp`. The field is `hpMax` (76 uses). `min(hp, hp + n)` is `hp`: the chirurgeons' ¤10 and the bard's ¤6 left the purse, the log said "mended 12", and no hit point moved. Since v9.98.
2. **The Ninefold Answer was always cast at depth 1.** `this.planeIndex || this.plane || 1`: neither is ever set. It now reads `this.depth + 1`, so the twelfth spell answers for 5 + 2 a plane as its line always said. A dial for Douglas: on the fifty-fourth plane that is +108.
3. **Officers recruited as if they stood nowhere.** `reachBiomeHere` read `this.marchMap`, never set, so `tickRecruit` got a null biome and `BIOME_MARKET` (trickle.js: the downs breed spearmen, the salt breeds oarsmen) priced nothing, since v6.x. It reads the region the March banner reads.
4. **The draught that reads the ground did nothing.** victuals.js `reveal` called `g.revealRadius` behind a typeof guard; no such method. `Game.revealRadius` now does what the worn `reveal` power does.
5. **A gift never moved a man.** Eleven places count a gift as `who.gifts`; `motive.networkFavour` and `parley.favourOf` read `who.gifted`. A retainer's forgiveness of arrears never rose for kit given him. Read where it is written, capped at five gifts (+40) because a mass pass-down can give twenty.

## Steam (the build review)

Measured, and sound: 56 honours in `steamach.js`, 56 in the definitions csv, 56 in the localization csv, both icons for every one, every id fired somewhere. The depot is `win-unpacked`, the AppID is 5538240 in one place, DevTools is closed in a packaged build, single instance, saves under `%APPDATA%\Riders of the Nine Planes\saves`.

Mended:

- **An honour earned with Steam down never reached Steam.** `fire()` told the host once and returned early ever after. Earned offline, or before the client was up, it stayed local for good. `resendSteam()` offers the earned roll to the host once a sitting; the main process queues asks that arrive before `init`, and flushes them.
- **A pad that would not initialise took the honours with it.** The catch in `boot()` nulled the client. It is kept when Steam itself came up.
- **`tools/valve_check.py` had failed on every version since 7.50** (it demanded that literal). It now reads the version from package.json and checks the depot, the AppID, the vdfs and the honours id for id. It is section 7 of the harness, so it runs in every battery.
- `steam/app_build.vdf` desc names v11.84.

Left for Douglas, not done:

- **The Steam overlay.** Electron needs `in-process-gpu` for Shift+Tab and the honour toasts to draw. No agent has run this build under the Steam client, so the switches are OPT-IN: Steam launch option `--steam-overlay` (or `RNP_STEAM_OVERLAY=1`). Try it; if the window paints and the overlay opens, say so and the next version turns it on.
- **`steam_appid.txt` rides in the depot** (package.json `extraFiles`). Valve's documentation calls that file a development aid. `steamworks.init(appId)` does not need it. Removing it changes what a direct launch of the exe does, which is not measurable here.
- Steam build 26341018 is still the 11.82 tree. The next depot is `dist-desktop\win-unpacked\` from this ship.

## Proof

`tools/v1184_harness.mjs` — `V1184 OK`, seven sections. Battery `_out/battery-v1184/SUMMARY`. Asar checker `_out/verify_asar_v1184.py` (from `_out/make_verify_v1184.py`). Receipt `_out/release-v11_84.sha256`. Nothing uploaded.

## Read and never written, still (not mended; each needs a decision, not a rename)

| Reading | Where | What it would do |
|---|---|---|
| `b.edgePiece` | game.js, the beaten band's loot | v11.16's Edge piece on a band: no band is ever given one. Lords drop theirs through `passOnePiece`. |
| `man.gearsUpgraded` | `fundColumnMan`, `soldierGearQuality` | a soldier's gear score from upgrades nothing grants |
| `h.boundaryRun`, `h.cadastreBound` | holding.js | `calcFrontierDefense` is never applied to a holding |
| `lord.giftsFromYou` | game.js `giftsToLord` | a gift to a man's lord lifting the man: there is no gift-to-a-lord verb |
| `f.ratted`, `f.peerWeight`, `who.impressedNote` | game.js, audience.js | one-off hooks with no writer |
| `register.lastMountId` | `deckMount` | the last-ridden mount on the deck dots |
| `site.portalHurt`, `p.sponsorHouse`, `site.liegeLord`, `offer.inEssence` | portals, provocateurs, the bribe | alternates of fields that are written under another name |
| `this.rifts`, `this.marketOpen`, `this.pendingLoot`, `this.interplanarMarch`, `this.lostToRival` | game.js | guards that are never true |

The mirror list, WRITTEN and never read, is 8,396 names and was not triaged. It is where state kept for a system nobody built will be found (`fumesAt` is the known one). `prop_audit.json` holds it under `writeNever`.

## Next

Triage `writeNever`. Then the carried list: nested submenu routes, ordinary caster wings, overland relief shading, the polyitch merge. Today's polyitch (parallel copy and read-ahead) and polyasset (workers, numpy paths, deterministic pax) changes are in `D:\polyitch` and `D:\polyasset`; `tools/ship.sh` calls the copy at `D:\DPS Polyasset UE5 Tool`, so this ship did not exercise them.
