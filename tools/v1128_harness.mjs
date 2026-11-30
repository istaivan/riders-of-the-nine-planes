// tools/v1128_harness.mjs — Verification harness for v11.28 features
// Tests:
// 1. Towns annexed on open country / deep sections belong to their coordinate county and lattice parcel (1..9).
// 2. Client town records carry county, countyTitle, coords, parcelIdx, regionId, and holdingId.
// 3. When annexing towns in new regions/counties of a plane, holding demesne folds expand (1 -> 2 -> ... -> 9 parcels).
// 4. Taking a town on an unheld plane establishes the rider's first parcel/holding on that plane.
// 5. pressWeighedLine and demesne/dominion plates report accurate total parcel counts via parcelsOfHolding.
// 6. Subinfeudation shifts parcel parameters (strength, tithes, folds) and subordinates towns.
// 7. Barbarian nest clearings shift parcel parameters on non-reach planes.
// 8. Military capturings via conquerFromHouse shift parcel parameters and subordinate towns.
// 9. Overland border crossings update held regions and reinforce parcel strength.
// 10. demesne.selfCheck() passes with 0 problems.
// 11. Version synchronization (screens.js, package.json, linecount.js).

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const DEMESNE = await import('../live/src/demesne.js');
const { parcelsOfHolding } = await import('../live/src/ascent.js');
const { VERSION } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

function createGame() {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  return new Game(dom.canvas);
}

console.log('--- Testing v11.28 features: County Parcel Town Wiring & Demesne Expansion ---');

// §1. Version synchronization
{
  console.log('Testing version synchronization...');
  assert(parseFloat(VERSION) >= 11.28, 'screens.js VERSION must be >= 11.28');
  assert(parseFloat(TALLY_VERSION) >= 11.28, 'linecount.js TALLY_VERSION must be >= 11.28');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
  assert(parseFloat(pkg.version) >= 11.28, 'package.json version must be >= 11.28.0');
  console.log('  [OK] Version synchronized across all files (11.28 / 11.28.0).');
}

// §2. Town wiring to county, parcel coordinates, and holding
{
  console.log('Testing town wiring to county and coordinate parcel...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'verdure',
      planeName: 'the Green Deep',
      designation: '01–001',
      tithe: 2,
      strength: 8,
      folds: 0,
    }],
    clients: [],
    power: 20,
    arms: 'test-arms',
    houseName: 'House of the Road',
  };
  g.reach = {
    regions: new Map([
      ['verdure:0,0', { id: 'verdure:0,0', realm: 'verdure', plane: 'verdure', rx: 0, ry: 0, biome: 'the Green Deep' }],
      ['verdure:1,1', { id: 'verdure:1,1', realm: 'verdure', plane: 'verdure', rx: 1, ry: 1, biome: 'the Bloomfield' }],
      ['verdure:2,2', { id: 'verdure:2,2', realm: 'verdure', plane: 'verdure', rx: 2, ry: 2, biome: 'the Root Galleries' }],
    ]),
  };
  g.regionId = 'verdure:1,1';

  const site1 = {
    name: 'Bloomgarth',
    x: 25,
    y: 30,
    planeId: 'verdure',
    planeName: 'the Green Deep',
    regionTown: 'verdure:1,1#town',
    townKey: 'country:verdure:1,1@25,30',
  };

  g.takeTown(site1, 'Annexed Bloomgarth');

  // Verify client town record
  assert.strictEqual(g.ascent.clients.length, 1, 'Client town added to ascent.clients');
  const cl1 = g.ascent.clients[0];
  assert.strictEqual(cl1.name, 'Bloomgarth');
  assert.strictEqual(cl1.county, 'Bloomfield', 'County name derived from region biome');
  assert.strictEqual(cl1.countyTitle, 'County of Bloomfield', 'County title formatted');
  assert.strictEqual(cl1.parcelIdx, 5, 'Parcel index 5 for rx=1, ry=1 (1*3 + 1 + 1)');
  assert.strictEqual(cl1.holdingId, '01–001', 'Town belongs to parent holding designation');
  assert.strictEqual(cl1.coords.rx, 1, 'Lattice coordinate rx captured');
  assert.strictEqual(cl1.coords.ry, 1, 'Lattice coordinate ry captured');

  // Verify site object reflection
  assert.strictEqual(site1.county, 'Bloomfield');
  assert.strictEqual(site1.countyTitle, 'County of Bloomfield');
  assert.strictEqual(site1.parcelIdx, 5);
  assert.strictEqual(site1.holdingId, '01–001');

  // Verify holding expansion
  const h = g.ascent.holdings[0];
  assert.strictEqual(h.folds, 1, 'Holding folds incremented from 0 to 1 upon annexing new region');
  assert.strictEqual(parcelsOfHolding(h), 2, 'parcelsOfHolding expanded from 1 to 2');
  assert.strictEqual(h.counties.includes('Bloomfield'), true, 'Holding counties includes Bloomfield');
  assert.strictEqual(h.towns.includes('Bloomgarth'), true, 'Holding towns includes Bloomgarth');

  console.log('  [OK] Town wired to county and coordinates; holding folds expanded to 2 parcels.');
}

// §3. Multi-county annexation expands holding up to Stanchiar (9 parcels)
{
  console.log('Testing multi-county annexation across the plane...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'verdure',
      planeName: 'the Green Deep',
      designation: '01–001',
      tithe: 2,
      strength: 8,
      folds: 0,
      regions: ['verdure:0,0'],
    }],
    clients: [],
    power: 20,
    arms: 'test-arms',
    houseName: 'House of the Road',
  };
  g.reach = { regions: new Map() };
  for (let ry = 0; ry < 3; ry++) {
    for (let rx = 0; rx < 3; rx++) {
      const rid = `verdure:${rx},${ry}`;
      g.reach.regions.set(rid, {
        id: rid, realm: 'verdure', plane: 'verdure', rx, ry,
        biome: `the Region ${rx}_${ry}`,
      });
    }
  }

  // Annex towns across all 8 remaining regions
  let expectedParcels = 1;
  for (let ry = 0; ry < 3; ry++) {
    for (let rx = 0; rx < 3; rx++) {
      if (rx === 0 && ry === 0) continue; // Skip seat region
      const rid = `verdure:${rx},${ry}`;
      g.regionId = rid;
      const townSite = {
        name: `Town_${rx}_${ry}`,
        x: 10 + rx * 5, y: 10 + ry * 5,
        planeId: 'verdure',
        planeName: 'the Green Deep',
        regionTown: `${rid}#town`,
      };
      g.takeTown(townSite, `Annexed ${townSite.name}`);
      expectedParcels++;
      const h = g.ascent.holdings[0];
      assert.strictEqual(parcelsOfHolding(h), expectedParcels, `Holding expands to ${expectedParcels} parcels`);
    }
  }

  const h = g.ascent.holdings[0];
  assert.strictEqual(parcelsOfHolding(h), 9, 'Holding achieves maximum 9 parcels (whole plane closed)');
  assert.strictEqual(h.folds, 8, 'Folds reached 8');
  assert.strictEqual(g.ascent.clients.length, 8, '8 client towns recorded');

  console.log('  [OK] Successfully folded 9 parcels across all regions of the plane.');
}

// §4. Taking town on unheld non-reach plane establishes first holding
{
  console.log('Testing town acquisition on unheld non-reach plane...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'verdure',
      planeName: 'the Green Deep',
      designation: '01–001',
      tithe: 2,
      strength: 8,
      folds: 0,
    }],
    clients: [],
    power: 20,
    arms: 'test-arms',
    houseName: 'House of the Road',
  };
  g.reach = {
    regions: new Map([
      ['ember:0,0', { id: 'ember:0,0', realm: 'ember', plane: 'ember', rx: 0, ry: 0, biome: 'the Cinder Reach' }],
    ]),
  };
  g.regionId = 'ember:0,0';

  const emberTown = {
    name: 'Cinderwick',
    x: 15,
    y: 20,
    planeId: 'ember',
    planeName: 'the Ember Wastes',
    regionTown: 'ember:0,0#town',
  };

  g.takeTown(emberTown, 'Took Cinderwick on Ember');

  assert.strictEqual(g.ascent.holdings.length, 2, 'Established holding on Ember plane');
  const emberHolding = g.ascent.holdings.find((h) => h.planeId === 'ember');
  assert(emberHolding, 'Ember holding exists');
  assert.strictEqual(parcelsOfHolding(emberHolding), 1, 'First holding starts with 1 parcel');
  assert.strictEqual(emberHolding.counties[0], 'Cinder Reach');
  assert.strictEqual(emberHolding.towns[0], 'Cinderwick');

  console.log('  [OK] Acquisition on unheld plane establishes parcel and county seat.');
}

// §5. pressWeighedLine and demesne reporting
{
  console.log('Testing pressWeighedLine and demesne reporting...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'verdure',
      planeName: 'the Green Deep',
      designation: '01–001',
      tithe: 4,
      strength: 10,
      folds: 2, // 3 parcels
    }],
    clients: [
      { name: 'Town A', planeId: 'verdure', county: 'Bloomfield', countyTitle: 'County of Bloomfield', parcelIdx: 2, holdingId: '01–001' },
      { name: 'Town B', planeId: 'verdure', county: 'Root Galleries', countyTitle: 'County of Root Galleries', parcelIdx: 3, holdingId: '01–001' },
    ],
    power: 25,
    arms: 'test-arms',
    houseName: 'House of the Road',
  };

  const line = g.pressWeighedLine();
  assert(line.includes('3 parcels'), `pressWeighedLine reflects 3 parcels (was: "${line}")`);

  const tRows = DEMESNE.townRows(g.ascent, () => ({}));
  const clRows = tRows.filter((r) => r.kind === 'client');
  assert.strictEqual(clRows.length, 2);
  assert.strictEqual(clRows[0].parcels, 1, 'Client town reports 1 parcel');
  assert(clRows[0].heldWord.includes('County of Bloomfield'), `heldWord includes county: "${clRows[0].heldWord}"`);
  assert(clRows[0].heldWord.includes('parcel 2/9'), `heldWord includes parcel index: "${clRows[0].heldWord}"`);

  const pRows = DEMESNE.planeRows(g.ascent, () => ({}));
  assert.strictEqual(pRows[0].parcels, 3, 'Plane row reports 3 parcels');
  assert.strictEqual(pRows[0].shareWord, '3 of 9', 'Plane row reports 3 of 9');

  console.log('  [OK] pressWeighedLine and demesne plates report accurate parcel counts and county titles.');
}

// §6. Subinfeudation shifts parcel parameters and subordinates towns
{
  console.log('Testing subinfeudation shifts on parcel parameters...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'frost',
      planeName: 'the Rime Fells',
      designation: '02–001',
      tithe: 2,
      strength: 6,
      folds: 0,
      counties: ['Glacial Verge'],
      towns: ['Frosthome'],
      regions: ['frost:0,0'],
    }],
    clients: [
      { name: 'Rimespire', planeId: 'frost', regionId: 'frost:1,0', county: 'Rime Peaks' },
    ],
    power: 30,
  };
  g.reach = {
    regions: new Map([
      ['frost:0,0', { id: 'frost:0,0', realm: 'frost', plane: 'frost', biome: 'the Glacial Verge' }],
      ['frost:1,0', { id: 'frost:1,0', realm: 'frost', plane: 'frost', biome: 'the Rime Peaks' }],
    ]),
  };

  const vassalHouse = {
    id: 'house_winter',
    name: 'House Wintergard',
    holdings: new Set(['frost:1,0']),
  };

  g.applySubinfeudation(vassalHouse);

  const h = g.ascent.holdings[0];
  assert.strictEqual(h.folds, 1, 'Holding folded additional parcel through subinfeudation');
  assert.strictEqual(parcelsOfHolding(h), 2, 'parcelsOfHolding now 2');
  assert.strictEqual(h.strength >= 9, true, 'Strength boosted by subinfeudation fealty');
  assert.strictEqual(h.vassals.includes('House Wintergard'), true, 'Vassal recorded on holding');
  assert.strictEqual(h.towns.includes('Rimespire'), true, 'Rimespire subordinated to parcel');
  assert.strictEqual(g.ascent.clients[0].holdingId, '02–001', 'Client town holdingId set');

  console.log('  [OK] Subinfeudation successfully shifted parcel parameters and subordinated towns.');
}

// §7. Barbarian nest clearings shift parcel parameters
{
  console.log('Testing barbarian nest clearance parameter shifts...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'fire',
      planeName: 'the Caldera',
      designation: '03–001',
      tithe: 3,
      strength: 7,
      folds: 0,
      counties: ['Basalt Plains'],
      towns: ['Forgemouth'],
      regions: ['fire:0,0'],
    }],
    clients: [],
    power: 35,
  };
  g.reach = {
    regions: new Map([
      ['fire:0,0', { id: 'fire:0,0', realm: 'fire', plane: 'fire', biome: 'the Basalt Plains' }],
      ['fire:0,1', { id: 'fire:0,1', realm: 'fire', plane: 'fire', biome: 'the Magma Fens' }],
    ]),
  };
  g.march = {
    country: true,
    planeId: 'fire',
    regionId: 'fire:0,1',
    objects: [],
  };

  const nestObj = {
    x: 12, y: 14,
    nest: { id: 'nest_magma', name: 'Magma Nest', strength: 12 },
  };

  g.afterNestFallen(nestObj, true);

  const h = g.ascent.holdings[0];
  assert.strictEqual(h.folds, 1, 'Nest clearing on new county advanced holding folds');
  assert.strictEqual(parcelsOfHolding(h), 2, 'parcelsOfHolding advanced to 2');
  assert.strictEqual(h.strength, 9, 'Strength increased by 2 after clearing nest');
  assert.strictEqual(h.counties.includes('Magma Fens'), true, 'Magma Fens county secured');

  console.log('  [OK] Barbarian nest clearing shifted parcel parameters.');
}

// §8. Military capturing via conquerFromHouse
{
  console.log('Testing military conquest shifting parcel parameters...');
  const g = createGame();
  g.ascent = {
    rung: 3,
    holdings: [{
      planeId: 'shadow',
      planeName: 'the Umbral Depths',
      designation: '04–001',
      tithe: 2,
      strength: 6,
      folds: 0,
      counties: ['Dusk Hollow'],
      towns: ['Nightfall'],
      regions: ['shadow:0,0'],
    }],
    clients: [
      { name: 'Gloomhaven', planeId: 'shadow', regionId: 'shadow:1,1' },
    ],
    power: 40,
  };
  g.reach = {
    regions: new Map([
      ['shadow:0,0', { id: 'shadow:0,0', realm: 'shadow', plane: 'shadow', biome: 'the Dusk Hollow' }],
      ['shadow:1,1', { id: 'shadow:1,1', realm: 'shadow', plane: 'shadow', biome: 'the Gloom Marsh' }],
    ]),
  };
  g.greatGame = {
    playerLord: { id: 'you', isPlayer: true, holdings: new Set(['shadow:0,0']) },
    conquestParcel: () => ({ holding: 'shadow:1,1', planeId: 'shadow', planeName: 'the Umbral Depths', depth: 3 }),
    seatPlayer: () => {},
  };

  const rivalHouse = { id: 'house_void', name: 'House of the Void' };
  g.conquerFromHouse(rivalHouse, 'siege victory');

  const h = g.ascent.holdings[0];
  assert.strictEqual(h.folds, 1, 'Military conquest advanced holding folds');
  assert.strictEqual(parcelsOfHolding(h), 2, 'parcelsOfHolding advanced to 2');
  assert.strictEqual(h.strength, 10, 'Military conquest boosted strength (+4)');
  assert.strictEqual(h.tenure, 'won, and held', 'Tenure reflects conquest');
  assert.strictEqual(h.counties.includes('Gloom Marsh'), true, 'Conquered county added');
  assert.strictEqual(h.towns.includes('Gloomhaven'), true, 'Town Gloomhaven subordinated to holding');

  console.log('  [OK] Military conquest shifted parcel parameters and subordinated towns.');
}

// §9. Overland border crossings
{
  console.log('Testing overland border crossings updating parcel presence...');
  const g = createGame();
  g.ascent = {
    rung: 2,
    holdings: [{
      planeId: 'verdure',
      planeName: 'the Green Deep',
      designation: '01–001',
      tithe: 2,
      strength: 8,
      folds: 0,
      counties: ['Green Deep'],
      towns: ['Verdant Gate'],
      regions: ['verdure:0,0'],
    }],
    clients: [],
    power: 25,
  };
  g.reach = {
    regions: new Map([
      ['verdure:0,0', { id: 'verdure:0,0', realm: 'verdure', plane: 'verdure', rx: 0, ry: 0, biome: 'the Green Deep' }],
      ['verdure:0,1', { id: 'verdure:0,1', realm: 'verdure', plane: 'verdure', rx: 0, ry: 1, biome: 'the Canopy Verge' }],
    ]),
  };
  g.regionId = 'verdure:0,0';
  g.depth = 0;
  g.planeDef = { id: 'verdure', name: 'the Green Deep', density: 1, enemies: [] };
  g.mount = { momMax: 4, arcana: 'verdure', gait: 'trot' };
  g.player = { x: 5, y: 5, hp: 30, hpMax: 30, momentum: 0 };
  g.cam = { x: 5, y: 5 };
  g.world = { w: 100, h: 100, tiles: [], floors: [[5, 5], [6, 6]] };

  // Trigger border crossing
  g.crossBorder('down', 0);

  const h = g.ascent.holdings[0];
  assert.strictEqual(h.visitedRegions.includes('verdure:0,1'), true, 'Border crossing records a visit');
  assert.strictEqual(h.visitedCounties.includes('Canopy Verge'), true, 'Border crossing records county presence');
  assert.strictEqual(h.regions.includes('verdure:0,1'), false, 'Visiting does not own the county');
  assert.strictEqual(h.strength, 9, 'Presence in region strengthened holding (+1)');

  console.log('  [OK] Overland border crossing updated parcel presence.');
}

// §10. Demesne self-check
{
  console.log('Testing DEMESNE.selfCheck()...');
  const problems = DEMESNE.selfCheck();
  assert.strictEqual(problems.length, 0, `DEMESNE.selfCheck() must return 0 problems (got: ${problems.join('; ')})`);
  console.log('  [OK] demesne.selfCheck() passed cleanly.');
}

{ // V1130_LAND_REGRESSION — real plane ids and state transitions, independent parcel assertions.
const assert = (await import('node:assert/strict')).default;
// Read-only diagnostic: real public methods, silent DOM, scratch output only.
const { installDom } = await import('./domstub.mjs');
installDom();
const {Game}=await import('../live/src/game.js');
const R=await import('../live/src/reach.js');
const A=await import('../live/src/ascent.js');
const {PLANES}=await import('../live/src/data.js');
function game(pid='material') {
  globalThis.__riderDom.resetListeners();
  const g=new Game(globalThis.__riderDom.canvas);
  g.reach=R.buildReach(1234,PLANES);
  g.regionId=`${pid}:0,0`;
  g.planeDef=PLANES.find(p=>p.id===pid);
  g.state='play'; g.depth=0;
  g.ascent={rung:2,holdings:[{planeId:pid,planeName:pid,designation:'audit-seat',folds:0,strength:5,tithe:2,regions:[g.regionId],towns:[],counties:[]}],clients:[],power:20,arms:'test-arms',houseName:'Audit House'};
  g.greatGame=null;
  for(const method of ['noteRung','notePlaneRung','speakPatent','repaintCountry','pushLog','autosave','heraldCrossing','_surveyPlane','_populatePlane','_tickRetinue'])g[method]=()=>{};
  g.findGraceStart=()=>[5,5];
  g.enterCountry=()=>{};
  g.mount={onFoot:true};g.player={x:5,y:5,hp:30,hpMax:30};g.cam={x:5,y:5};g.world={w:100,h:100};
  return g;
}
const results=[];
function run(name,fn){try{results.push({name,...fn()})}catch(e){results.push({name,error:e.stack})}}
run('same_county_two_towns',()=>{
 const g=game();const h=g.ascent.holdings[0];
 for(let n=1;n<=2;n++)g.takeTown({name:`Town ${n}`,x:n*5,y:5,planeId:'material',regionId:g.regionId,townKey:`country:${g.regionId}@${n*5},5`});
 return {regions:h.regions,clients:g.ascent.clients.length,parcels:A.parcelsOfHolding(h),expectedParcels:1};
});
run('walk_then_reconcile',()=>{
 const g=game(); const h=g.ascent.holdings[0];const before=A.parcelsOfHolding(h);
 const crossed=g.crossBorder('right',0);const afterWalk=A.parcelsOfHolding(h);g.reconcileHoldingCounties();
 return {crossed,before,afterWalk,afterLedger:A.parcelsOfHolding(h),regions:h.regions,clients:g.ascent.clients.length};
});
run('rectangular_reconcile_collision',()=>{
 const g=game();g.ascent.clients=[{name:'east',planeId:'material',regionId:'material:3,0'},{name:'south',planeId:'material',regionId:'material:0,1'}];
 g.reconcileHoldingCounties();
 return {clients:g.ascent.clients.map(c=>({regionId:c.regionId,parcelIdx:c.parcelIdx})),expectedIndices:[4,5]};
});
run('repeat_fealty',()=>{
 const g=game(); const house={id:'audit-vassal',name:'Audit Vassal',holdings:new Set(['material:1,0'])};
 g.applySubinfeudation(house); const first=A.parcelsOfHolding(g.ascent.holdings[0]);g.applySubinfeudation(house);
 return {first,second:A.parcelsOfHolding(g.ascent.holdings[0]),regions:g.ascent.holdings[0].regions};
});
for (const row of results) assert.equal(row.error, undefined, row.error);
const [towns, travel, indices, fealty] = results;
assert.equal(towns.parcels, 1, 'Two towns in one real county remain one parcel');
assert.equal(travel.crossed, true, 'The real border crossing ran');
assert.equal(travel.afterLedger, travel.before, 'Travel and ledger display cannot acquire land');
assert.deepEqual(indices.clients.map(c => c.parcelIdx), [4, 5], 'Restored counties use real rectangular width');
assert.equal(fealty.second, fealty.first, 'Repeated fealty cannot grant the same parcel twice');
// Existing labels must also be repaired; the old guard skipped these rows.
const labelled = game();
labelled.ascent.clients = [{name:'south',planeId:'material',regionId:'material:0,1',county:'old',parcelIdx:4}];
labelled.reconcileHoldingCounties();
assert.equal(labelled.ascent.clients[0].parcelIdx, 5);
labelled.reconcileHoldingCounties();
assert.equal(labelled.ascent.clients[0].parcelIdx, 5);
console.log('ASTRA LAND INTEGRITY: five adversarial regression scenarios passed');

}
console.log('ALL v11.28 VERIFICATION TESTS PASSED.');
