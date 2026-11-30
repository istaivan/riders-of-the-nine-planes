# CLAUDE BREADCRUMB — v11.45: The Customs of the Nine Planes

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/ASTRA_BREADCRUMB_v11_44.md` (with its V1144_RELEASE_RECEIPT)

## Douglas's ask

"proceed vigorously with 11.45": the culture sweep Astra recovered (`_out/astra-recovered-culture-plan.txt`, originally Claude's 11.37 plan), ten customs, each "original mechanics and wording through existing systems, with one rule for both sides and effects measured by harnesses."

## In it

`live/src/culture.js` (pure, its own hashes, never the board's rng), wired by
`_out/graft_culture_v1145.py` and four follow-ups (`_you`, `_warden`, `_scale`, plus `graft_version_customs_v1145.py`):

| # | Custom | Where it bites | One rule? |
|---|---|---|---|
| 1 | **Bloodwrit**: a war filed before the Assize, 12 board turns | `greatgame.seize` and the `war` agenda's "moves against" both call `_customs` → `goToWar`. A house files by its honour (agenda, recent breaches); unfiled = undeclared, costs `undeclaredCost(power)` | the rider files by hand (B), pays the same cost if ever unfiled |
| 2 | **Surveyor's Arbiter** | every board transfer is `witness`ed (`_witnessTransfer`); only `undeclared` is crooked | yes |
| 3 | **High Bench** | `_customsTurn` at the end of `step()`: the five heaviest hear each crooked transfer. Taker acquits itself, victim censures, kin acquit, a house with its own undeclared war in 12 turns acquits. Censure: `weregildOf(taker power)` to the victim; the lattice returns its own ground; a player victim gets coin (`WEREGILD_COIN`) since planes can't be handed back | yes |
| 4 | **Stations** | `customsSeason`: mount tier above `stationOf(rung).mountTier` costs the bench's heaviest hall 1 favour a season. A taste, never a gate | board houses don't pick mounts |
| 5 | **Old Accord** | both wildfire paths (`looseWildfireNear`, `wildfireSeason`) call `customsBurn` → `breakAccord`: bite `accordBite(guard, breaker power)`; a player breaker also loses 2 favour with every hall | yes |
| 6 | **Quiet War** | agents: player missions and rival errands both pass `customsErrand` → `quietErrand`. Hostile errands (remove/sabotage/wreck) without a quiet writ cost `knifeCost`; with one, `ctx.writ` = +10 on `agents.missionOdds` | yes |
| 7 | **Warden-in-Absence** | `customsBoard` after each board turn: the reigning house names a warden (royal in-law first, then kin, then the heaviest not under writ); 6 a season | yes, the rider can be named or name |
| 8 | **Shares in the Ways** | 10 shares: Seat 4, warden 2, royal in-law 1, bench 1 each. `dividendOf` × trade trains on the road. The Exchequer income row (`waysIncomeRow`) and `customsSeason`'s payment are the same functions; board houses draw into `chest` | yes |
| 9 | **Household guard** | `guardOf(reigning lord)`: 4 + power/20, max 12, as the floor of the Accord's bite | yes |
| 10 | **Royal matches** | `customsMarriage` after `HEIRS.spouseOf`: marrying into the reigning house → `match.royal`, spouse "of the imperial blood", warden/shares preference. `marriage.CEILING` untouched | n/a |

**Page:** pause → E → TAB (House) → TAB (**Customs**) → TAB (Emperors). B files a Bloodwrit, Q a Quiet War, against the house bearing you least favour, for 20 coin. Splash: `customs` page in the deck, not rung-gated (the rider always sees the politics).

**The rider before being seated.** `greatGame.playerLord` is null until the rider is seated, so `customsYou()` stands in with id `you` and `ascent.power`. All the rider's costs land on `ascent.power`, since the board's player lord is overwritten from it at every sync.

## Measured on the way (each caught by `tools/culture_harness.mjs`, 10 checks)

- An unseated rider was invisible to the customs (§3/§6). Fixed by `customsYou`.
- A royal in-law was never in the warden's pool (§7). Fixed with `appointWarden(..., you)`.
- **Flat costs were nothing at board scale.** Sixty seeded board turns put the bench at power 1,100–1,400, while Douglas's v11.37 F8 file stood at 47 and under. Every cost is now `max(flat base, share × payer's power)`: an undeclared war costs a house of 949 57 power, and a rider of 8 pays 3.
- Real board, 80 seeded turns: 15 writs, 13 undeclared wars, 27 transfers witnessed, 6 rulings, no parcel held twice after returns.
- A bare `GreatGame` (as `world_harness` builds it) carries no customs, so its seeded histories are unmoved.

Shots: `_out/shots-v1145-customs/` (looked at: every section draws real data). The shot run left the project root unchanged (diffed), with V1145_SCRATCH_APPDATA now in `desktop/main.js` per the Electron playbook's directory rule.

## Owed (the customs, deeper)

- BUILT in this version (`graft_culture_writyield_v1145.py`, harness §11): a standing Bloodwrit of the rider's names the house the seasonal yield takes from first, and the Arbiter witnesses every `conquerFromHouse` (field / writ / claim). Still owed: a direct "ride against the writ house's border" act, so the rider need not wait for the season.
- The Arbiter's appeal "to the Assize with the Emperor sitting" is the tie-break vote only.
- Stations only read the mount. Dress and arms are text; kit has no rank yet.
- Still owed from 11.44 (unchanged): heirs' own marriages and children within ten years, comrade marriages, rival personal heirs, the marriage clock vs calendar seasons.
- `scope_check.free_constants` reads `export { X } from` re-exports as free constants (the four `factor.js` flags). It's a checker gap.

## V1145_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 03:31 by `tools/ship.sh 11.45` (resumed once: this version's asar verifier had inherited 11.44's version strings and a wrong `accordBite` marker; the packaged asar was right). Battery `_out/battery-v1145` 121 ok / 0 not (a stale mixed-code run is kept as `battery-v1145-mixed-code-stale`); probe `11.45.0`; receipt `_out/release-v11_45.sha256`. Nothing uploaded; the root stayed ASCII.
