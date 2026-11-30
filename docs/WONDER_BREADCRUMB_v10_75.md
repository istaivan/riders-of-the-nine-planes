# BREADCRUMB — v10.75 (2026-10-15) — Naphtha Throwers & Console Error Bugfixes

## Overview
Added the Byzantine/medieval Greek fire equivalent (naphtha throwers, cheirosiphona, ceramic bomb pots, and alchemical fire projectors) to *Riders of the Nine Planes*. Fully equipped with an integrated forge chain from plane harvests, five distinct variants with unique explosive profiles, and full integration across Roguelike, Overland, 2D Battle, and 3D Great Battle.
Additionally resolved the itch.io boot console errors in `steamextra.js`, `flipbook.js`, and `depth3d.js` (Three.js WebGL uniform error spam).

## 1. Five Distinct Naphtha Variants & Forge Chains
Integrated into `live/src/fodder.js` (`FORGE_RECIPES`, `FOODS`) and `live/src/kit.js` (`AMMO`, `makeLauncherItem`, `loose`):
- **`quick_naphtha`** (pot-sling / quick-naphtha pots):
  - *Forge*: Trench-oil from the Unlit Trench, live cinders from the Ember Wastes, and coal.
  - *Profile*: Concentrated concussive fireball bursting in fiery orange/vermilion, ceramic pot shrapnel, and sticky ground flame pools (`aoe: 2`, `dmg: 7`).
- **`cheirosiphon`** (brass cheirosiphon / siphon-fuel):
  - *Forge*: Slag-suet from the Brass Foundry, brimstone from the Brimstone Crags, and brass.
  - *Profile*: Pressurized molten golden/amber liquid flame jet, spraying incandescent droplets and laying searing liquid ground puddles (`aoe: 2`, `dmg: 8`, `stream: true`).
- **`vitriol_grenado`** (vitriol-mortar / vitriol-grenadoes):
  - *Forge*: Steppe-gall from the Material Steppe, brimstone, and cinders.
  - *Profile*: Corrosive emerald-green acid concussive shockwave with toxic vapors and caustic splash droplets (`aoe: 3`, `dmg: 9`).
- **`solar_projector`** (sun-projector / solar-naphtha flasks):
  - *Forge*: Ember-marrow from the Core, between-caul from the In-Between, and cinders.
  - *Profile*: Blinding solar white/gold nova with 12 radiating starburst rays and searing ground flash (`aoe: 3`, `dmg: 11`).
- **`void_naphtha`** (void-siphon / void-naphtha casks):
  - *Forge*: Void-ash from the Void Maw, between-caul, and coal.
  - *Profile*: Concussive deep-violet cold-flame implosion-explosion shockwave ring with floating violet motes (`aoe: 4`, `dmg: 12`).

## 2. Four Battle Contexts
1. **Roguelike Mode** (`live/src/game.js`):
   - `looseAtLane()` looses naphtha projectiles (pot arc or pressurized stream) with variant glyphs and colors, triggers radial `aoeDamage()`, spawns multi-layered explosive bursts (`spawnBurst`, `spawnRing`), plays incendiary audio, and logs detonations.
   - Follower companion shooting (`companionShoot()`) supports naphtha launchers and ammo.
2. **Overland Battle** (`live/src/column.js`, `live/src/game.js`):
   - `columnKind()` categorizes naphtha throwers and siphoners into the `shot` band.
   - `columnVolley()` recognizes naphtha throwers in the muster and exports `isNaphtha`, `naphthaCount`, and `aoe`.
   - `columnAssist()` looses incendiary flights, triggers splash AOE damage to nearby foes, and spawns fiery blast rings and bursts.
3. **2D Battle Figurine Cutaway** (`live/src/game.js`):
   - Figurines articulate soldiers holding brass cheirosiphon tubes with pilot flames or ceramic firepots.
   - Animated shots loop renders streaming pressurized jets or lobbed spinning pots, detonating upon contact into concussive fireballs with expanding shockwave rings, shrapnel, and scorching ground splash flames licking across adjacent opponent slots.
4. **3D Great Battle** (`live/src/battlefield.js`, `live/src/game.js`):
   - CP437 glyphs for pots (`ô`), bombs (`ò`), casks (`ö`), sparks (`☼`), and streams (`≈`) strictly within `CP437_SET`.
   - `paintArticulatedSoldiers()` renders procedural 3D soldier figurines with brass siphon tubes and clay firepots.
   - `paintFieldProjectiles()` renders pressurized liquid jets in beam mode and parabolic lobbed trajectories with terrain ground shadows, trailing fuse sparks, and massive terminal explosive detonations with radial blast rays, concussive fireball domes, shockwave terrain ellipses, and ground flame pools in variant-specific palettes.

## 3. Console Errors Bugfix
- **`steamextra.js` (line 12)**: Guarded `bootSteamExtra()` with `heavyTierLikely()` matching `MusicManager.js` conventions. When running on web / itch.io (`html-classic.itch.zone`), it avoids fetching `steam-extra/manifest.json` (which is excluded from the lean itch zip), completely eliminating 404 network request errors.
- **`flipbook.js` (line 81)**: Fixed race condition in `request()` where flipbooks attempted loose file `fetch()` before `vault.open()` settled. Now parks on `vault.whenReady()` to read bytes directly from `live/assets/gen.pax` (the Atelier Vault), completely eliminating loose file 404 errors for `fx-lattice-crossing.fbk` and other flipbooks.
- **`depth3d.js` (Three.js WebGL spam at line 3734)**: Sanitized `camera.aspect` and dimensions with `Math.max(1, ...)` and finite checks during initialization and resize. Prevents `0 / 0 = NaN` aspect ratios during itch.io iframe boot from uploading `NaN` matrices to WebGL shaders every frame, eliminating `too many errors no more errors will be reported at three.js:3734`.

## 4. Verification & Proof
- `tools/selfcheck.mjs`: 114 module self-checks run, 0 failing.
- `tools/screens_harness.mjs`: Added comprehensive section `66p5` verifying forge crafting into player pack, roguelike AOE and VFX, overland column volley, 2D articulated figurines and fireball detonations, and 3D Great Battle trajectories and terminal detonations across all 5 variants.
- `tools/battery.sh _out/battery-v1075`: All 56 test suites passed clean (`BATTERY DONE 56 ok / 0 not`).

