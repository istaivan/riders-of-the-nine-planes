# WONDER BREADCRUMB — v9.86 (2026-10-14)

After `docs/WONDER_BREADCRUMB_v9_76.md`. Version step 9.76 → 9.86 (+0.10:
a whole new Civ-1 plate connecting four Great Game systems to the bar,
plus a declared war over a wonder). First sitting launched by bare
`wonder` through the NTFS doorway — judged, MCP present, shell work
through the one `go.sh` line without a single escalation.

## THE ENTERPRISE (R, at a house)

Douglas: a full and vigorous connecting of anything in the Great Game —
the 4X strategy and Civ-1-style menus — hitherto lacking. The audit
found it precisely: the four newest Great Game systems reached play
without ever reaching the bar. PROOF (v9.50) lived on kit and in the
ARSENAL's arithmetic, AGENTS (v9.56) in the Inn, WONDERS (v9.62) in the
Works, CARAVANS (v9.68) on the March — and no plate module mentioned
any of them (zero hits across board/stores/house/muster/dominion/
demesne/exchequer/arsenal). A rider governing from the bar could not
see, count or jump to any of it.

- **`live/src/enterpriseplate.js`** (new, pure): WONDERS · AGENTS ·
  CARAVANS · PROOF. Every rising and standing wonder on the board
  (wonders are public works); your agents with their postings, plus one
  row per house your eyes sit in (`spiesOn`); every train, here or
  abroad by days, reprisals named; proof by manner from your standing
  wonders' boons. Empty boards say so in one honest row — no fabricated
  plate data, ever.
- **The bar**: `ENTERPRISE` (R) in `dominion.MENUS` at rung 3 and in
  `spine.MENU_SPEC`; a `LEDGERS` registry line (`en:`), so tabs, sort,
  hover, wheel and row acts are the registry's, not a new machine.
  Enter acts: your wonder opens the town it rises at, an agent points
  at the Inn that orders them, a train names its road, proof opens the
  ARSENAL. The drop lists the rising works, the quiet people and the
  roads; the footer counts them. The plate tour photographs it
  (`desktop/main.js` pages).

## A DECLARED WAR OVER A WONDER

v9.62's three-quarters fear moved favour and opened the coalition door;
the ledger's last D-item asked for the war itself. Now, in the same
fear season, the strongest house that hates the builder **names it a
war** — `declareWonderWar`, one function both sides (your wonder draws
a rival's declaration; a rival's draws another rival's). Once per work
(`w.war`, in the save): favour −4, the declarer pays ¤10 to muster, a
rival builder loses 2 power, and the board's own log carries
"*X* moves against *Y* over *the work*" — so THE BOARD's WARS tab
shows it beside the coalition. Nobody hostile, no war: fear alone.

## Proof

`tools/enterprise_harness.mjs` (new, in the battery by glob), 5 checks:
the bar at a house and not before; the plate through the registry on
an empty board; every tab off real state with Enter acting; the war
declared once, on the board, in the save. It was run before the graft
and failed on all four wiring claims (`_out/wonder/logs/enterprise_pre.log`).
Battery `_out/battery-v986/SUMMARY`: **47 ok / 0 not** (46 + the new
harness). Eyes: `_out/shots-enterprise-v986/` — all four tabs and the
drop, populated; the proof tab honestly reads 0% when the standing
wonder is a rival's. `verify_js.py` still exits 1 on the pre-existing
unused-import class alone (zero enterprise findings; the subtraction
remains Douglas's call). Grafts `_out/graft_enterprise_v986.py` and
`_out/graft_version_v986.py`, both `--check` first.

## Histories, this sitting

Read per Douglas's ask: MUSE.md, CLAUDE-TO-META-WONDER, the Wonder
playbook whole (§6c–§6h included), breadcrumbs v9.76 → v9.20, the
deferral ledger whole, CIV1_MENUS_AND_THE_REST, live/AGENTS, ROADMAP
newest-first; Muse's own store inventoried (11 sessions; the last,
`01a13b3a`, ends with the `wonder` doorway verified — this sitting is
its first use); Claude/Codex/Grok/Antigravity stores inventoried by
name (their game history stands in the breadcrumbs and the v9.28
all-histories audit). Freebuff's store remains not found (v9.28).

## Still not built

Relic races. Then WP4 rivals roster in the save (next: it is the last
Great Game actor the save drops), WP3 hall door, WP7 `mu_*`, WP8 sky
data, relief extras (fog over enemy reliefs, militia source, recall,
rivals' board reliefs, March relief), and the MARCHES plate (rung 5,
the Edge's own) from the v8.50 design.
