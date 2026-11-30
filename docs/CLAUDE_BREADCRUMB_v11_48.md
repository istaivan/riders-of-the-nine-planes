# CLAUDE BREADCRUMB — v11.48: Turnabout

**Date:** 2026-10-21 · **Agent:** Claude (session `be09363b`) · **Previous:** `docs/CLAUDE_BREADCRUMB_v11_47.md`

## Douglas's asks (while 11.47 shipped), each built and proved by `tools/v1148_harness.mjs` (6 checks)

1. **Turnabout** (`_out/graft_rival_surge_v1148.py`, `_rival_bank`). Rival cavaliers burn essence on the Great Field as the rider can: rarer, needing a cavalier present and real reserves, and sharply likelier in a big battle for the Seat between high contenders.
   - **Reserves:** board houses bank essence each board turn (`houseEssenceTick`: a holding's worth each plus power/25, capped at 60 + power; saved as `essenceBank`). Measured first at a third a holding, so a leader banked 0.3 a turn against prices of about 40–120 and could never surge; tuned to about 2.7 for a leader.
   - **Present:** a side named for a board house has its head ride with it on a seeded roll (0.5, or 0.85 on a big field of 8,000+ men). Monsters and "your column" have no cavalier.
   - **The surge:** `battlefield.essenceSurge` for that side, priced by the rider's formula from the house's own rank and power. A chance of 2.5% every 4 seconds of the field's clock, at most 2 a side; ×6 when the field is big and both sides are contenders (the reigning house or the top three by power; the rider at the Assize or as Emperor).
   - **Measured:** 30 small fields gave 9 surges and 30 big Seat fields gave 38; with no reserves, 0; with no house, 0.
2. **The portal breaches, back** (`_out/graft_breaches_v1148.py`).
   - The breach rules are byte-identical to v11.29 (diffed against the shipped zip), and so are the March warps and the invasion posse.
   - What changed was the company: since v11.26 soldiers accrue into the muster, `hostSize` counts them, and peril subtracts host/6. A company of 30 met no breach above depth 5.
   - Now, for the masters' breaches only, the host counts at most 12 (`foePerilOf`), with FOE_CHANCE 0.24 (was 0.18) and FOE_CHECK 10 (was 12). In the thoroughfare delves a breach is always eligible, at 1.5× the chance.
   - Rates per 100 turns at depth 3: a grown company 0 → 2.4; delves 3.6–5.4.
3. **The delves' ways out** (`_out/graft_delve_exits_v1148.py`).
   - **The far stair (⇧)** in a far chamber: you leave on the March you came from and `crossBorder` into the neighbouring region in its direction (its days, hard crossings and herald).
   - **A passage deeper (⇣)** in two delves of five, up to 3 deep: a connector delve with its own seed (`regionId#kind~chain`) and its own exits.
4. **The plane chip** (`_out/graft_plane_chip_v1148.py`). The share is every region of the plane held, parcels and your towns' regions counted once each (it was parcels only, so a won town never moved it). The chip is core: short before gone, first in the second row.
5. **Hall of Riders tooltips** (`_out/graft_hall_tips_v1148.py`): every header and cell; the coronet names its rank ("Viscount").
6. **The Aleph** (`_out/graft_aleph_view_v1148.py`, `_aleph_fixes`, `panorama.rotPoint`).
   - Drag turns and tilts; Shift-drag pans; the wheel zooms where you point (0.16×–16×).
   - A realm bar down the right; ← → turn, Home resets, C shows the classic view.
   - Detail grows with a cell's size on screen: fills, then towns and where you stand, then region names, then arms and ground, then counties and holders.
   - **The governor view (G):** the same renderer on one plane whose speculum you hold.
   - Looked at (`_out/shots-v1148`): a fix so only your holding's own regions read "held by your house" (it was the whole plane); region names drop the repeated plane; the help line sits above the return button.

## Owed

- Clicking the small Speculum panel could open the governor view directly; today it's G from the atlas.
- Rival surges on the March's small clashes (not Great Fields) don't exist.
- The Aleph's deepest zoom shows counties; the March's own towns and works inside a region aren't drawn there yet.

## V1148_RELEASE_RECEIPT

SHIPPED locally 2026-10-21 08:03 by `tools/ship.sh 11.48`. Battery `_out/battery-v1148` 125 ok / 0 not; probe `11.48.0`; receipt `_out/release-v11_48.sha256`. Nothing uploaded; the root stayed ASCII.
