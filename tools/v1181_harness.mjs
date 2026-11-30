// tools/v1181_harness.mjs
// V1181_FARTHER — the counts are doubled, and the new kinds are read.
//
//   node --import ./tools/register_hooks.mjs tools/v1181_harness.mjs
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

const DATA = await import('../live/src/data.js');
const FAR = await import('../live/src/farther.js');
const WORLD = await import('../live/src/world.js');
const OW = await import('../live/src/overworld.js');
const RICH = await import('../live/src/richness.js');
const TOWN = await import('../live/src/towncraft.js');
const HOLD = await import('../live/src/holding.js');
const GEO = await import('../live/src/geodesy.js');
const UNITS = await import('../live/src/unittypes.js');
const COUNTRY = await import('../live/src/country.js');
const KERNEL = await import('../live/src/rider-kernel.js');
const PG = await import('../live/src/polyglot.js');
const DUEL = await import('../live/src/duel.js');
const MENDING = await import('../live/src/mending.js');
const KIT = await import('../live/src/kit.js');
const { Game } = await import('../live/src/game.js');

const farIds = ['heath', 'mead', 'chalk', 'brake', 'orchard', 'tor', 'scarp', 'pan', 'drift', 'fen', 'bog'];
const farLith = ['brine', 'silt', 'gale', 'marrow', 'gilt'];

check(DATA.PLANES.length === 54, '1 fifty-four planes');
check(DATA.HOME_PLANE_COUNT === 9, '2 the Nine stay nine');
check(DATA.TOTAL_PLANE_COUNT === DATA.PLANES.length, '3 the count is the table');
check(DATA.PLANES.filter((p) => p.home).length === 9, '4 nine of them are home');
check(DATA.PLANES.filter((p) => !p.home).length === 45, '5 forty-five are not home');
check(Object.keys(OW.TERRAIN).length === 22, '6 twenty-two march terrains');
check(farIds.every((id) => OW.TERRAIN[id] && OW.terrainTile(id)), '7 each new terrain has a tile');
check(TOWN.RARE_RESOURCES.length === 24, '8 twenty-four rares');
check(UNITS.TYPES.length === 24, '9 twenty-four troop types');
check(['levy', 'foot', 'heavy', 'archers', 'crossbow', 'lighthorse', 'knights', 'engines', 'naphtha', 'flyers', 'magi', 'marines']
  .every((id, i) => UNITS.TYPES[i].id === id), '10 the twelve canonical types stayed in front');

const commons = new Set(Object.values(RICH.REACH_GOODS).map((g) => g.id));
check(['heather', 'mast', 'tin', 'natron', 'peat', 'honey', 'flint'].every((id) => commons.has(id)), '11 the seven new commons');

for (const [key, rec] of Object.entries(FAR.NAME_DOUBLED)) {
  if (key === '_scratch') continue;
  if (rec.after !== rec.before * 2) problems.push(`name pool ${key} ${rec.before} -> ${rec.after}`);
}
check(Object.keys(FAR.NAME_DOUBLED).filter((k) => k !== '_scratch').length >= 30
  && Object.entries(FAR.NAME_DOUBLED).every(([k, r]) => k === '_scratch' || r.after === r.before * 2),
  '12 the name pools doubled');

const slot = Object.keys(FAR.GEAR_DOUBLED.slots)[0];
const gear = FAR.GEAR_DOUBLED.slots[slot];
const pool = KIT.basePool(slot);
check(!!gear && gear.after === gear.before * 2 && gear.before > 0, '13 a gear slot doubled');
check(!!pool && pool.length === gear.after && pool[0].kind === gear.firstKind
  && String(pool[pool.length - 1].kind).includes('-far-'),
  '14 the first piece stayed and the twin is farther');
check(FAR.GEAR_DOUBLED.lists.egos && FAR.GEAR_DOUBLED.lists.egos.after === FAR.GEAR_DOUBLED.lists.egos.before * 2, '15 the egos doubled');
check(FAR.GEAR_DOUBLED.lists.phials.after === FAR.GEAR_DOUBLED.lists.phials.before * 2, '16 the phials doubled');
check(FAR.GEAR_DOUBLED.lists.writs.after === FAR.GEAR_DOUBLED.lists.writs.before * 2, '17 the writs doubled');

check(!!HOLD.SEAM_YIELD.brine && HOLD.SEAM_YIELD.brine.good, '18 brine has a seam yield');
check(RICH.oddityFor('brine', 1, 1), '19 brine has an oddity');
const census = HOLD.syntheticCensus('brine', 'the Brine Shelf', 1);
check(census.seams.brine > 0 && census.liths.water >= 48, '20 a brine census is not the fallback');
const shoalGate = DATA.portalStyle('shoal');
const steppeGate = DATA.portalStyle('material');
check(shoalGate !== steppeGate && shoalGate.flavour !== steppeGate.flavour && shoalGate.down !== steppeGate.down,
  '21 a shoal gate is not the Steppe');
check(OW.waterFlavorFor('brine').id === 'brine', '22 brine water wears its own name');
check(WORLD.LITHOLOGY.brine && WORLD.LITHOLOGY.brine.by === 'gale', '23 gale opens a brine wall');
check(WORLD.LITHOLOGY.silt.by === 'brine' && WORLD.LITHOLOGY.gale.by === 'silt', '24 the tide ring opens its own walls');
check(WORLD.LITHOLOGY.gilt.by === 'marrow' && WORLD.LITHOLOGY.marrow.by === 'gilt', '25 the mint ring opens its own walls');
check(DATA.traitsFor('shoal').gravity.id === 'heavy' && DATA.traitsFor('material').gravity.id === 'normal', '26 shoal weight is not the Steppe');
const relief = GEO.reliefOf('shoal_1', 'brine');
check(relief.says !== GEO.reliefOf('material', 'verdure').says, '27 brine relief is not verdure');
const fluid = GEO.fluidOf('shoal_1', 'brine');
check(fluid.id !== 'water' && fluid.id !== 'brine', '28 brine fluid is neither water nor the still');
check(GEO.fumesOf('shoal_1', 'brine').id !== 'mist', '29 brine fumes are not river mist');

check(DATA.arcanaMatch('brine', 'silt') === 1, '30 brine beats silt');
check(DATA.arcanaMatch('silt', 'gale') === 1, '31 silt beats gale');
check(DATA.arcanaMatch('gale', 'brine') === 1, '32 gale beats brine');
check(DATA.arcanaMatch('gilt', 'marrow') === 1 && DATA.arcanaMatch('marrow', 'gilt') === 1, '33 gilt and marrow beat each other');
check(DATA.arcanaMatch('brine', 'ember') === 0 && DATA.arcanaMatch('ember', 'verdure') === 1, '34 the old ring is unchanged and the rings do not cross');
check(KERNEL.ARCANA_ID.brine === 6 && KERNEL.KERNEL.arcana_match(6, 7) === 1, '35 the kernel gives brine over silt');
check(KERNEL.KERNEL.arcana_match(6, 1) === 0 && KERNEL.KERNEL.arcana_match(1, 2) === 1, '36 a cross-ring charge is neutral and ember still beats verdure');
check(PG.jsArcanaEdge(5, 6) === 1 && PG.jsArcanaEdge(0, 1) === 1 && PG.jsArcanaEdge(5, 0) === 0, '37 the duel edge knows the new indices and the old');
check(DUEL.beats('brine', 'silt') && MENDING.beats('gale', 'brine') && !DUEL.beats('brine', 'ember'), '38 duel and mending use the one match');

check(UNITS.commandCap('slingers') === 50 && UNITS.commandCap('knights') === 24, '39 a slinger company is 50 and a knight company is still 24');
check(UNITS.typeOfWing('horse').id === 'lighthorse' && UNITS.typeOfWing('sling').id === 'slingers', '40 horse is still light horse and sling is slingers');
const typeOf = (job) => Game.prototype.troopTypeOf.call(null, { job });
check(typeOf('slinger') === 'slingers', '41 a slinger is not folded into the archers');
check(typeOf('horse archer') === 'horsearchers', '42 a horse archer is not an archer and not light horse');
check(typeOf('banner guard') === 'bannerguard', '43 a banner guard is not billmen');
check(typeOf('') === 'knights', '44 an unnamed retainer is still knights');
check(COUNTRY.industryFor('deep', 'brine').main !== 'grain' && COUNTRY.industryFor('open', 'brine').main === 'grain', '45 brine country is not a verdure disguise');

function march(flavor) {
  let seed = 88421;
  return OW.generateMarch(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0xffffffff;
  }, 1, null, flavor || null);
}
const oldMarch = march(null);
const oldNew = oldMarch.tiles.some((row) => row.some((id) => farIds.includes(id)));
check(!oldNew, '46 an old march does not grow the new ground');
const farMarch = march(OW.waterFlavorFor('brine'));
check(farMarch.tiles.some((row) => row.some((id) => farIds.includes(id))), '47 a brine march does');

const home = WORLD.generatePlane({ id: 'material', arcana: 'verdure' }, 7, 1);
const away = WORLD.generatePlane({ id: 'shoal_1', arcana: 'brine' }, 7, 29);
const liths = (plane) => new Set(plane.lith.flat().filter(Boolean));
check([...liths(home)].every((id) => !farLith.includes(id)), '48 a home plane keeps the old five membranes');
check([...liths(away)].some((id) => farLith.includes(id)), '49 a farther plane grows the new membranes');

const own = FAR.selfCheck();
if (own.length) own.forEach((p) => check(false, 'farther ' + p));
else check(true, '50 farther.selfCheck');

if (problems.length) {
  console.log('V1181 FAIL ' + problems.length);
  process.exit(1);
}
console.log('V1181 OK');
