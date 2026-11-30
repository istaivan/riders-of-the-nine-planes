# CLAUDE BREADCRUMB — v9.68 (2026-10-14)

After `docs/CLAUDE_BREADCRUMB_v9_62.md`. Version step 9.62 → 9.68 (+0.06:
caravans, one slice done properly, at Douglas's word: "do caravans Really
Well").

## 1. CARAVANS (`live/src/caravans.js`, new, pure)

Douglas: physical caravans ferrying wonder materials early-Civ style; rich
inventory and gold when captured; a capture provokes a powerful armed
response; the player's own caravans attacked equally disastrously through
ONE shared function; and "a Camel so people relate it to the civ camel
icon … styled noninfringingly".

- **The camel**: our own 12×10 pixel sprite (`CAMEL`). A raised head on a
  long neck, a pack over the hump dyed in the owning house's livery, and
  four legs. It faces the way it walks, and yours carries a gold frame. A
  dotted road runs ahead of it in the house's colour. Photographed and
  enlarged: `_out/claude-v968/shots-camels/zoom0.png` (yours) and
  `zoom1.png` (a rival's, beside a reprisal column).
- **ONE raid rule** (`raidCaravan`): raid strength against guards, 8–92%,
  never certain. A taken caravan gives up everything it carries. The same
  call decides you falling on theirs and theirs falling on yours.
- **ONE clash rule** (`clash`): a reprisal column against your company,
  10–90%.
- **A routed road** (`routeOn`): breadth-first over the March's own
  passability, so trains follow real roads around water and mountains.
  Measured first: the greedy step oscillated, leaving five of sixteen
  trains on the road after 800 steps.

## 2. On the March

- **Theirs.** Some days a rival house sends a train from one of its towns
  to another (or to the road out). A house raising a wonder sends its stone
  that way, which is richer, and an arrival raises that wonder a season. At
  most two at a time per March.
- **Falling on one.** Ride into it, and it names its owner, cargo and
  guards and warns you. Ride in again to fall on it. Taken, you get its
  coin, its goods into your stores, a fine piece from the train into your
  pack, and its wonder loses a season. Win or lose, the house blames you
  (favour −4) and sends a **reprisal column**, strength 8 + power/6, that
  hunts you for two days. When it catches you: won, score and the house
  loses power; lost, −45% HP, 40% of your coin taken back, and a companion
  badly hurt.
- **Yours.** From the Works of your rising wonder, **C** calls a caravan.
  It pays one season's materials at the gate, carries them from your
  nearest other town on this March (or from "your lands beyond"), and
  raises the wonder a season faster on arrival. On the road a hostile
  house may try for it **once per trip**, through the same raid rule.
  Guards: the train's own, **Couriers** at the Inn (now offered) set to
  escort, and **you riding within three tiles**. Taken, the materials are
  gone, the raider's chest is paid, and your wonder loses a season.
- **Look and hover** name a caravan's owner, cargo, route and guards, or a
  column's strength against yours. Caravans live in their own saved list
  (`serializeRun.caravans`, additive; older saves restore none), because
  the March save keeps only whitelisted site fields.

## 3. Proof

`tools/caravans_harness.mjs` (new, in the battery), 10 checks:
- a camel spawns, is drawn, walks 77 tiles of road and arrives;
- warned, then taken: ¤14 and a prize, favour −4, a column of strength 12;
- the column hunts the rider down in 5 steps;
- a weak company is ridden down (HP 42→23, ¤100→60);
- your caravan carries a season (2→3 on The Test Causeway);
- hostile houses, all at power 90 and the rider far away, took 15 of 16
  unguarded trains and **2 of 16 with couriers**;
- look and hover; the save; couriers at the Inn.

Measured along the way, each fixed before it shipped:
- greedy steps oscillated (now routed);
- a raid rolled every step compounded to near-certain loss whatever the
  escort (now one raid a trip);
- the March's `entry`/`exit` are `[x, y]` arrays, and reading `.x` sent a
  train to `NaN` and looped its route rebuild until the heap ran out
  (`marchEnd`, and `routeOn` refuses non-integers);
- graftkit's import check needed the harnesses' DOM stub before
  `game.js` would load.

## 4. Honest limits

- Rival trains run on the March you are riding. Off-screen, rival wonders
  still advance by season from the chest, as in v9.62.
- "Relic races" are not built.
- The reprisal is a column on the March, not a declared war on the Great
  Game board.

## 5. Next

WP4 rivals roster in the save, WP3 hall door, WP7 `mu_*`, WP8 sky data,
relief extras.
