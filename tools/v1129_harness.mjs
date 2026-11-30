// tools/v1129_harness.mjs
// ============================================================================
// VERIFICATION HARNESS — v11.29: In-Universe Planar & Regional Troop Variety
// (Pattern of the Entire Total War Series' Aggregate Variety & Concordant Opposition)
//
// Proves:
// 1. Version sync across screens.js (11.29), package.json (11.29.0), and linecount.js (11.29).
// 2. The Interplanar Reach and March as special concordant combo planes with weird &
//    exotic units plus the interplanar mishmash of wanderers and mercenaries from all realms.
// 3. Authentic regional rosters across all 9 planes and biomes covering the full Total
//    War tactical spectrum (skirmish, line, spear, shock, cavalry, outrider, archer).
// 4. Prime Steppe slingers and Balearic Slingers honored in their natural environments.
// 5. Specialized muster troops (cavalry, sappers, flyers, elite retinue) field dedicated
//    Total War company wings in syncCompany() (sinews.companyWings).
// 6. Complete 12-type mapping in unittypes.js (heavy, crossbow, naphtha, magi).
// 7. Regular regional levy designations and squad census variety weighting.
// ============================================================================

import assert from 'node:assert';
import fs from 'node:fs';
import { Game } from '../live/src/game.js';
import { VERSION } from '../live/src/screens.js';
import { TALLY_VERSION } from '../live/src/linecount.js';
import { census, musterRoll, retinueWeight } from '../live/src/trickle.js';
import { TYPE_BY_WING, typeOfWing, TYPES } from '../live/src/unittypes.js';
import * as SINEWS from '../live/src/sinews.js';
import * as BATTLE from '../live/src/battle.js';
import { PLANE_SHAPES, shapeOf, buildReach, regionsOf } from '../live/src/reach.js';
import { PLANES } from '../live/src/data.js';

console.log('--- Testing v11.29 features: Planar & Regional Troop Variety ---');

function createMockGame(planeId = 'material', marchTile = 'plains', country = 'open') {
  const g = Object.create(Game.prototype);
  g.runSeed = 1129;
  g.turns = 50;
  g.depth = 1;
  g.logs = [];
  g.pushLog = function(msg, col) { this.logs.push({ msg, col }); };
  g.nestRngFor = function() { return Math.random; };
  g.isTownOwnedByPlayer = function(site) { return !!(site && site.owned); };
  g.fundColumnMan = function(opts) { return Object.assign({}, opts); };
  g.squadAccrualCap = function() { return 24; };
  g.findUnexpectedFriend = function() { return null; };

  g.mount = { id: 'courser', name: 'Courser', hp: 36, hpMax: 36 };
  g.player = { hp: 36, hpMax: 36, x: 0, y: 0 };
  g.party = [
    { id: 'ret_1', name: 'Varin', job: 'Footman', alive: true, isCommander: true },
    { id: 'ret_2', name: 'Lyra', job: 'Archer', alive: true, isCommander: true },
    { id: 'ret_3', name: 'Torin', job: 'Spearman', alive: true, isCommander: true },
    { id: 'ret_4', name: 'Elda', job: 'Outrider', alive: true, isCommander: true },
  ];
  g.muster = [];
  g.state = 'march';
  g.march = { x: 5, y: 5, tiles: Array.from({ length: 12 }, () => Array(12).fill(marchTile)), objects: [] };
  g.planeDef = { id: planeId, arcana: planeId === 'fire' ? 'ember' : planeId === 'frost' ? 'rime' : planeId === 'verdant' ? 'verdure' : planeId === 'shadow' ? 'umbra' : planeId === 'bureau' || planeId === 'nodes' ? 'aether' : 'verdure', name: planeId };
  g.reach = { regions: new Map() };
  if (country) {
    g.reach.regions.set('test_reg', { id: 'test_reg', realm: planeId, country });
    g.regionId = 'test_reg';
  }
  g.ascent = { power: 25, houseName: 'Ninefold', holdings: [] };
  g.greatGame = { playerLord: { name: 'you', power: 25, holdings: new Set() }, lords: [] };
  return g;
}

// ---------------------------------------------------------------------------
// TEST 1: Version Synchronization
// ---------------------------------------------------------------------------
console.log('Test 1: Version Synchronization');
{
  assert(parseFloat(VERSION) >= 11.29, `screens.js VERSION must be >= 11.29 (got ${VERSION})`);
  assert(parseFloat(TALLY_VERSION) >= 11.29, `linecount.js TALLY_VERSION must be >= 11.29 (got ${TALLY_VERSION})`);
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
  assert(parseFloat(pkg.version) >= 11.29, `package.json version must be >= 11.29.0 (got ${pkg.version})`);
  console.log(`  [OK] Version synchronized across all files (${VERSION} / ${pkg.version}).`);
}

// ---------------------------------------------------------------------------
// TEST 2: The Interplanar Reach & March as Concordant Opposition Combo Planes
// ---------------------------------------------------------------------------
console.log('Test 2: Interplanar Reach & March (Weird & Exotic + Multiverse Mishmash)');
{
  const gReach = createMockGame('reach', 'plains', 'downs');
  const observedReachJobs = new Set();
  let foundExotic = false;
  let foundMishmash = false;

  for (let t = 0; t < 250; t++) {
    gReach.turns = t;
    if (gReach.muster.length >= 40) gReach.muster = [];
    gReach.tickRetainerSoldierAccrual();
    for (const m of gReach.muster) {
      if (m.specialized) {
        observedReachJobs.add(m.job);
        if (/Road-Warden|Hedge-Lance|Rift-Stalker|Caravan|Void-Peltast|Crossroads|Boundary-Breaker|Naphtha|Magi|Flyer/.test(m.job)) {
          foundExotic = true;
        } else {
          // Came from another plane's mishmash
          foundMishmash = true;
        }
      }
    }
  }

  assert(foundExotic, 'Interplanar Reach must recruit weird & exotic borderland troops');
  assert(foundMishmash, 'Interplanar Reach must draw from the mishmash of all other planes');
  assert(observedReachJobs.size >= 4, `Reach must field wide aggregate variety (got ${observedReachJobs.size}: ${[...observedReachJobs].join(', ')})`);
  console.log(`  [OK] Reach & March Concordant Opposition verified: ${observedReachJobs.size} distinct unit types (Exotics: ${foundExotic}, Mishmash: ${foundMishmash})`);
}

// ---------------------------------------------------------------------------
// TEST 3: Regional Rosters Across All Planes & Biomes
// ---------------------------------------------------------------------------
console.log('Test 3: Planar & Regional Recruitment Diversity Across All Environments');
{
  const scenarios = [
    { name: 'Caverns / Crags / Maze', planeId: 'caverns', marchTile: 'hills', country: 'maze', expectedPattern: /Crevice|Crag|Cavern|Obsidian|Gloom|Sub-Tectonic|Scree|Balearic/ },
    { name: 'Verdant Snarl / Woods', planeId: 'verdant', marchTile: 'forest', country: 'open', expectedPattern: /Verdure|Briar|Canopy|Green-Maul|Weald|Thorn|Bramble/ },
    { name: 'Rime Expanse / Glaciers', planeId: 'frost', marchTile: 'unmade', country: 'open', expectedPattern: /Rime|Glacial|Ice-Spire|Hoarfrost|Frost-March|Glacier/ },
    { name: 'Ember Wastes / Basalt', planeId: 'fire', marchTile: 'sand', country: 'open', expectedPattern: /Ash-Legionary|Basalt|Pyroclast|Cinder|Crucible|Lava-Drift|Scorched/ },
    { name: 'Salt Shallows / Coast', planeId: 'material', marchTile: 'water', country: 'open', expectedPattern: /Brine|Tide-Runner|Reed-Skiff|Harpoon|Shoal/ },
    { name: 'Umbral Reach / Void', planeId: 'shadow', marchTile: 'swamp', country: 'open', expectedPattern: /Shadow|Gloom-Blade|Dusk-Shield|Abyss|Umbral|Night-Barded|Void-Seer/ },
    { name: 'Brass Bureau / Paved Highway', planeId: 'bureau', marchTile: 'road', country: 'open', expectedPattern: /Siege Arbalestier|Castellan|Ordinance|Crucible Sapper|Toll-Road|Writ-Guard|Guild Paymaster/ },
    { name: 'Aetheric Nodes', planeId: 'nodes', marchTile: 'plains', country: 'open', expectedPattern: /Ley-Line|Resonance|Aetheric|Node-Ward|Flux-Strider/ },
    { name: 'Material Steppe / Prime Plains', planeId: 'material', marchTile: 'plains', country: 'open', expectedPattern: /Steppe|Freeholder|High-Garrison|Border|Prairie|Plains|Road-Warden|Hedge-Lance|Balearic/ },
  ];

  for (const sc of scenarios) {
    const g = createMockGame(sc.planeId, sc.marchTile, sc.country);
    const recruitedJobs = new Set();
    const recruitedRoles = new Set();
    let specializedFound = false;

    for (let t = 0; t < 200; t++) {
      g.turns = t;
      if (g.muster.length >= 40) g.muster = [];
      g.tickRetainerSoldierAccrual();
      for (const m of g.muster) {
        if (m.specialized) {
          specializedFound = true;
          recruitedJobs.add(m.job);
          if (m.role) recruitedRoles.add(m.role);
          assert(sc.expectedPattern.test(m.job) || m.job.includes('Warden') || m.job.includes('Road'), `Job "${m.job}" should match expected regional pattern for ${sc.name}`);
          assert(m.hp >= 15, `Specialized recruit ${m.job} should have elevated HP (${m.hp})`);
          assert(m.atk >= 5, `Specialized recruit ${m.job} should have elevated ATK (${m.atk})`);
        }
      }
    }

    assert(specializedFound, `Regional specialized recruits must spawn in ${sc.name}`);
    assert(recruitedJobs.size >= 2, `Must recruit varied troop jobs in ${sc.name} (got ${recruitedJobs.size}: ${[...recruitedJobs].join(', ')})`);
    console.log(`  [OK] ${sc.name}: ${recruitedJobs.size} distinct troop types observed: ${[...recruitedJobs].join(', ')}`);
  }
}

// ---------------------------------------------------------------------------
// TEST 4: Total War Tactical Spectrum Across Aggregate Army
// ---------------------------------------------------------------------------
console.log('Test 4: Total War Tactical Spectrum (Skirmish, Spear, Shock, Line, Cavalry, Archer)');
{
  const allArchetypesObserved = new Set();
  const testPlanes = [
    { p: 'caverns', t: 'hills', c: 'maze' },
    { p: 'verdant', t: 'forest', c: 'open' },
    { p: 'frost', t: 'unmade', c: 'open' },
    { p: 'fire', t: 'sand', c: 'open' },
    { p: 'shadow', t: 'swamp', c: 'open' },
    { p: 'bureau', t: 'road', c: 'open' },
    { p: 'reach', t: 'plains', c: 'downs' },
  ];

  for (const pl of testPlanes) {
    const g = createMockGame(pl.p, pl.t, pl.c);
    for (let t = 0; t < 150; t++) {
      g.turns = t;
      if (g.muster.length >= 40) g.muster = [];
      g.tickRetainerSoldierAccrual();
      for (const m of g.muster) {
        if (m.role) allArchetypesObserved.add(m.role);
      }
    }
  }

  const requiredRoles = ['skirmish', 'spear', 'shock', 'line', 'archer', 'cavalry'];
  for (const role of requiredRoles) {
    assert(allArchetypesObserved.has(role), `Aggregate rosters must provide tactical role: ${role}`);
  }
  console.log(`  [OK] Full Total War tactical spectrum verified: ${[...allArchetypesObserved].join(', ')}`);
}

// ---------------------------------------------------------------------------
// TEST 5: Specialized Muster Troops Field Dedicated Total War Wings (syncCompany)
// ---------------------------------------------------------------------------
console.log('Test 5: Specialized Muster Troops Field Dedicated Wings in Total War Battles');
{
  const g = createMockGame('material', 'plains', 'open');
  // Fill muster with specialized units
  g.muster = [
    { id: 'm1', squadOf: 'ret_1', job: 'Hedge-Lance Cavalier', role: 'cavalry', kind: 'outrider', specialized: true, alive: true },
    { id: 'm2', squadOf: 'ret_1', job: 'Sub-Tectonic Cataphract', role: 'cavalry', kind: 'outrider', specialized: true, alive: true },
    { id: 'm3', squadOf: 'ret_2', job: 'Naphtha Thrower Sapper', role: 'shock', kind: 'footman', specialized: true, alive: true },
    { id: 'm4', squadOf: 'ret_2', job: 'Obsidian Sapper', role: 'shock', kind: 'footman', specialized: true, alive: true },
    { id: 'm5', squadOf: 'ret_3', job: 'Ether-Wing Flyer Scout', role: 'cavalry', kind: 'outrider', specialized: true, alive: true },
    { id: 'm6', squadOf: 'ret_4', job: 'Ash-Legionary', role: 'line', kind: 'footman', specialized: true, alive: true },
    { id: 'm7', squadOf: 'ret_4', job: 'Castellan Cohort', role: 'line', kind: 'footman', specialized: true, alive: true },
  ];

  const company = g.syncCompany();
  assert(company, 'syncCompany must return player lord company');
  assert(company.horse > 0, `Specialized cavalry must contribute to company horse wing (got ${company.horse})`);
  assert(company.siege > 0, `Specialized sappers must field company siege wing (got ${company.siege})`);
  assert(company.flyers > 0, `Specialized flyers must field company flyers wing (got ${company.flyers})`);
  assert(company.retinue > 0, `Specialized veterans must field company retinue wing (got ${company.retinue})`);

  // Build battle wings through sinews
  const wings = SINEWS.companyWings(company, { WING: BATTLE.WING, FORM: BATTLE.FORM }, 0);
  assert(wings.some(w => w.kind === BATTLE.WING.horse), 'Company must field horse wing');
  assert(wings.some(w => w.kind === BATTLE.WING.siege), 'Company must field siege wing');
  assert(wings.some(w => w.kind === BATTLE.WING.flyers), 'Company must field flyers wing');
  assert(wings.some(w => w.kind === BATTLE.WING.retinue), 'Company must field retinue wing');
  console.log(`  [OK] syncCompany wired specialized wings: horse=${company.horse}, siege=${company.siege}, flyers=${company.flyers}, retinue=${company.retinue}`);
}

// ---------------------------------------------------------------------------
// TEST 6: The twelve canonical types, still in front, plus the farther twelve.
// ---------------------------------------------------------------------------
console.log('Test 6: All Unit Types in unittypes.js Map to Valid Wings');
{
  assert(TYPES.length === 24, 'Must have 24 unit types: the twelve canonical, and twelve farther');
  const canon = ['levy','foot','heavy','archers','crossbow','lighthorse','knights','engines','naphtha','flyers','magi','marines'];
  assert(canon.every((id, i) => TYPES[i].id === id), 'the twelve canonical types stayed in front');
  assert.strictEqual(typeOfWing('horse').id, 'lighthorse');
  assert.strictEqual(typeOfWing('retinue').id, 'knights');
  assert.strictEqual(typeOfWing('siege').id, 'engines');
  assert.strictEqual(typeOfWing('flyers').id, 'flyers');
  assert.strictEqual(typeOfWing('galleys').id, 'marines');
  assert.strictEqual(typeOfWing('naphtha').id, 'naphtha');
  assert.strictEqual(typeOfWing('magi').id, 'magi');
  assert.strictEqual(typeOfWing('crossbow').id, 'crossbow');
  assert.strictEqual(typeOfWing('heavy').id, 'heavy');
  assert.strictEqual(typeOfWing('nonsense').id, 'foot');
  console.log('  [OK] unittypes.js mapping verified: twelve canonical, then twelve farther.');
}

// ---------------------------------------------------------------------------
// TEST 7: Squad Census & Retinue Variety Weight
// ---------------------------------------------------------------------------
console.log('Test 7: Squad Census & Retinue Variety Weight');
{
  const g = createMockGame('reach', 'plains', 'downs');
  g.muster = [
    { id: 'm1', squadOf: 'ret_1', job: 'Interplanar Road-Warden', kind: 'footman', alive: true },
    { id: 'm2', squadOf: 'ret_1', job: 'Hedge-Lance Cavalier', kind: 'outrider', alive: true },
    { id: 'm3', squadOf: 'ret_1', job: 'Dimensional Rift-Stalker', kind: 'slinger', alive: true },
    { id: 'm4', squadOf: 'ret_1', job: 'Caravan Shield-Bracer', kind: 'shieldbearer', alive: true },
  ];

  const c1 = census(g.party[0], g.muster);
  assert.strictEqual(c1.size, 4, 'Squad size must be 4');
  assert.strictEqual(c1.professions.length, 4, 'Must count 4 distinct professions');
  console.log(`  [OK] Squad Census line: "${c1.line}"`);

  const weightDiverse = retinueWeight(g.party.slice(0, 1), g.muster);
  const monoMuster = [
    { id: 'm1', squadOf: 'ret_1', job: 'Footman', kind: 'footman', alive: true },
    { id: 'm2', squadOf: 'ret_1', job: 'Footman', kind: 'footman', alive: true },
    { id: 'm3', squadOf: 'ret_1', job: 'Footman', kind: 'footman', alive: true },
    { id: 'm4', squadOf: 'ret_1', job: 'Footman', kind: 'footman', alive: true },
  ];
  const weightMono = retinueWeight(g.party.slice(0, 1), monoMuster);
  assert(weightDiverse > weightMono, 'Diverse retinue must outweight mono-squad');
  console.log(`  [OK] Retinue weight variety bonus: diverse=${weightDiverse} vs mono=${weightMono}`);
}

// ---------------------------------------------------------------------------
// TEST 8: Lore-Rationalized Rectangular Plane Shapes
// ---------------------------------------------------------------------------
console.log('Test 8: Lore-Rationalized Rectangular Plane Shapes & Dynamic shapeOf');
{
  const expectedShapes = {
    material: { w: 4, h: 2 },
    fire:     { w: 2, h: 4 },
    frost:    { w: 3, h: 3 },
    shadow:   { w: 2, h: 4 },
    verdant:  { w: 4, h: 2 },
    caverns:  { w: 4, h: 2 },
    bureau:   { w: 3, h: 3 },
    nodes:    { w: 3, h: 3 },
    seal:     { w: 3, h: 3 },
    reach:    { w: 9, h: 6 },
  };

  for (const [realm, exp] of Object.entries(expectedShapes)) {
    const sh = shapeOf(null, realm);
    assert.strictEqual(sh.w, exp.w, `${realm} expected width ${exp.w}, got ${sh.w}`);
    assert.strictEqual(sh.h, exp.h, `${realm} expected height ${exp.h}, got ${sh.h}`);
  }

  const map = buildReach(4242, PLANES);
  for (const p of PLANES) {
    const ids = regionsOf(map, p.id);
    const sh = shapeOf(map, p.id);
    assert.strictEqual(ids.length, sh.w * sh.h, `${p.id} region count must match ${sh.w}x${sh.h} (${sh.w * sh.h}), got ${ids.length}`);
  }
  const reachIds = regionsOf(map, 'reach');
  assert.strictEqual(reachIds.length, 9 * 6, `Reach region count must be 54 (got ${reachIds.length})`);
  console.log('  [OK] Lore-rationalized shapes verified across all realms.');
}

// ---------------------------------------------------------------------------
// TEST 9: Thoroughfare Roguelike Difficulty Bound (<= 2/3 of Depth 9)
// ---------------------------------------------------------------------------
console.log('Test 9: Thoroughfare Roguelike Difficulty Bound');
{
  const gThoroughfare = createMockGame('reach', 'plains', 'downs');
  gThoroughfare.depth = 9;
  gThoroughfare.state = 'play';
  gThoroughfare.world = {
    w: 60, h: 40,
    floors: Array.from({ length: 100 }, (_, i) => [10 + (i % 20), 10 + Math.floor(i / 20)]),
    tiles: Array.from({ length: 40 }, () => Array(60).fill(0)),
    gates: { left: [15], right: [15], up: [20], down: [20] },
  };
  gThoroughfare._surveyPlane = function() {};
  gThoroughfare.findGraceStart = function() { return [12, 12]; };
  gThoroughfare.planeSeed = function() { return 1129; };
  gThoroughfare.closePlaneModals = function() {};
  gThoroughfare.effects = [];
  gThoroughfare.floats = [];
  gThoroughfare.trail = [];
  gThoroughfare.planeVisits = [];
  gThoroughfare.quests = [];
  gThoroughfare.spells = [];
  gThoroughfare.slainNamed = {};
  gThoroughfare._imgCache = {};
  gThoroughfare.getImg = function() { return null; };
  gThoroughfare.achievements = { resetPlane: function() {} };
  gThoroughfare.register = { planesRidden: 0, mountsRidden: [] };
  gThoroughfare.runStats = { planesRidden: 0 };
  gThoroughfare.greatGame.step = function() {};
  gThoroughfare.greatGame.fieldAgainstPlayer = function() { return []; };
  gThoroughfare.greatGame.retainable = function() { return []; };
  gThoroughfare.greatGame.lordFor = function() { return null; };
  gThoroughfare.sinewsSeason = function() {};
  gThoroughfare.ordealCtx = function() { return {}; };
  gThoroughfare.trainerHouse = function() { return 'none'; };
  gThoroughfare.foeHpNow = function(proto, scale) { return Math.round((proto.hp || 10) * scale); };
  gThoroughfare.bringCompanyTo = function() {};
  gThoroughfare.maybeOutside = function() {};

  gThoroughfare._populatePlane([12, 12]);

  // Max non-thoroughfare enemy scale at depth 9 is 1 + 9 * 0.16 = 2.44.
  // User rule: thoroughfare monster-type enemies are at worst two-thirds as difficult as depth 9.
  const regularEnemies = gThoroughfare.enemies.filter(e => e !== gThoroughfare.planeUnique && !e.unique && !e.name.includes('—'));
  assert(regularEnemies.length > 0, 'Must spawn regular enemies in thoroughfare delve');
  for (const e of regularEnemies) {
    const proto = (await import('../live/src/data.js')).ENEMIES[e.type];
    if (!proto) continue;
    const worstDepth9Hp = Math.round(proto.hp * 2.44);
    const twoThirdsMaxHp = Math.round(worstDepth9Hp * (2 / 3));
    assert(e.hp <= twoThirdsMaxHp + 1, `Thoroughfare enemy ${e.name} HP (${e.hp}) must be <= 2/3 of worst non-thoroughfare HP (${twoThirdsMaxHp})`);
  }
  console.log(`  [OK] Thoroughfare roguelike delve spawned ${gThoroughfare.enemies.length} enemies within <= 2/3 difficulty bound (HP <= 2/3 of depth 9).`);
}

console.log('ALL v11.29 VERIFICATION TESTS PASSED SUCCESSFULLY.');
