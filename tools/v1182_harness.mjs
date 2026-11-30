// tools/v1182_harness.mjs
// V1182_FARREAD — a plane id uses its family, and six tricks read laws the game already had.
//
//   node --import ./tools/register_hooks.mjs tools/v1182_harness.mjs
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

const DATA = await import('../live/src/data.js');
const FAR = await import('../live/src/farther.js');
const PANO = await import('../live/src/panorama.js');
const SIEGE = await import('../live/src/siege.js');
const RIVER = await import('../live/src/river.js');
const LOCALES = await import('../live/src/locales.js');
const TR = await import('../live/src/tricks.js');
const SCR = await import('../live/src/screens.js');
const { Game } = await import('../live/src/game.js');

const [maj, min] = String(SCR.VERSION).split('.').map((n) => Number(n));
check(maj > 11 || (maj === 11 && min >= 82), '1 the version is 11.82 or later');

check(DATA.familyKey('material') === 'material', '2 a home id is its own key');
check(DATA.familyKey('shoal_1') === 'shoal', '3 a farther id reads its family');
check(DATA.familyKey('gilded_approach') === 'gilded', '4 an outer id reads its family');
check(DATA.familyKey('salt_shallows') === 'salt', '5 the salt reaches are the salt family');
check(DATA.familyKey({ family: 'gilt', id: 'gilt_1' }) === 'gilt', '6 a plane object prefers its family');

check(DATA.traitsFor('shoal_1').gravity.id === 'heavy', '7 shoal weight is heavy');
check(DATA.traitsFor('material').gravity.id === 'normal', '8 the Steppe stays normal');
check(DATA.traitsFor('gilded_approach').time.id === 'slow', '9 the Gilded Approach keeps the family clock');
check(DATA.traitsFor('under_most').gravity.id === 'subjective', '10 the last under-plane keeps subjective weight');
check(DATA.traitsFor('salt_shallows').gravity.id === DATA.traitsFor('salt').gravity.id, '11 the shallows weigh what the salt weighs');

const shoalWater = RIVER.waterLaws('shoal_1');
const saltWater = RIVER.waterLaws('salt');
const shallows = RIVER.waterLaws('salt_shallows');
const plain = RIVER.waterLaws('material');
check(shoalWater.tidal && /shoal/.test(shoalWater.lines.join(' ')) && !/age ago/.test(shoalWater.lines.join(' ')), '12 a shoal tide speaks as a shoal');
check(saltWater.tidal && /age ago/.test(saltWater.lines.join(' ')), '13 the salt sentence stayed');
check(shallows.tidal && /age ago/.test(shallows.lines.join(' ')), '14 the salt reaches use the salt tide');
check(!plain.lines.length && plain.kind === 'water' && !plain.tidal, '15 the Steppe is still plain water');
check(RIVER.waterLaws('fire').slag && RIVER.waterLaws('fire').loft, '16 fire is still slag');
const kiln = DATA.PLANES.find((p) => p.family === 'kiln');
check(!!kiln && RIVER.waterLaws(kiln.id).slag, '17 a kiln-family plane is slag');

const matSiege = SIEGE.planeLaws('material');
const fireSiege = SIEGE.planeLaws('fire');
const giltSiege = SIEGE.planeLaws('gilt_1');
const gale = DATA.PLANES.find((p) => p.family === 'gale');
const galeSiege = SIEGE.planeLaws(gale.id);
check(!matSiege.loft && matSiege.range === 1 && matSiege.dmg === 1 && !matSiege.lines.length, '18 the Steppe siege is the plain case');
check(fireSiege.loft && fireSiege.range > 1, '19 ember loft still carries the fire pots');
check(giltSiege.permit === 8 && /mint/.test(giltSiege.lines.join(' ')) && !/Form S-9/.test(giltSiege.lines.join(' ')), '20 the mint has its own receipt');
check(!galeSiege.loft && galeSiege.range > 1, '21 gale carries stones by light weight, not by fire pots');

const marrowGround = LOCALES.groundLaws('marrow_1');
const cavernGround = LOCALES.groundLaws('caverns');
const steppeGround = LOCALES.groundLaws('material');
check(marrowGround.roof && /vault/.test(marrowGround.lines.join(' ')) && !/stalactite/.test(marrowGround.lines.join(' ')), '22 a marrow roof is a vault');
check(cavernGround.roof && /stalactite/.test(cavernGround.lines.join(' ')), '23 the caverns still have stalactites');
check(!steppeGround.lines.length, '24 the Steppe ground has no extra law');

check(TR.LAYOUTS.length === 8, '25 the eight layouts stayed eight');
check(TR.TRICK_LIST.length === 12, '26 the tricks are twelve');
for (const id of ['deadfall', 'bait', 'illusory', 'falseway', 'dormant', 'runelock', 'ringwall', 'stillness', 'undertow', 'stamp', 'hollow', 'longfall']) {
  check(!!TR.TRICKS[id], '26 has ' + id);
}
check(TR.TRICKS.stamp.name === "a clerk's stamp", '27 the stamp names a clerk');

function swept(depth) {
  const pool = TR.TRICK_LIST.filter((t) => (t.id !== 'deadfall' && t.id !== 'longfall') || depth >= 2);
  let k = 0;
  const seen = new Set();
  for (let i = 0; i < pool.length; i++) seen.add(TR.rollTrick(() => k++ / pool.length, depth).id);
  return seen;
}
const shallow = swept(1);
check(!shallow.has('deadfall') && !shallow.has('longfall') && shallow.size === 10, '28 the first plane has neither fall');
const deep = swept(2);
check(deep.has('deadfall') && deep.has('longfall') && deep.size === 12, '29 deeper planes have both falls');

check(DATA.arcanaMatch('ember', 'verdure') === 1, '30 ember still beats verdure');
check(DATA.arcanaMatch('brine', 'ember') === 0, '31 the two rings do not score an edge');
check(DATA.arcanaMatch('gale', 'brine') === 1 && DATA.arcanaMatch('brine', 'silt') === 1, '32 the tide ring still closes');
check(DATA.arcanaRingLine('brine', 'silt') === DATA.ARCANA.brine.blurb, '33 a real edge is spoken as that arcana');
check(DATA.arcanaRingLine('brine', 'ember') === 'The two rings do not meet.', '34 a cross-ring pair says the rings do not meet');
check(DATA.arcanaRingLine('ember', 'umbra') === '', '35 a neutral pair in one book stays quiet');
check(DATA.arcanaRingLine('brine', 'marrow') === '', '36 the two farther cycles do not invent an edge');

const fit = PANO.alephFitZoom(55, 110, 800, 0.08);
const halfSpan = 27 * 110 * fit;
check(fit >= 0.08 && fit < 0.16 && halfSpan <= 320 && (370 - halfSpan) >= 70, '37 fifty-five realms fit, labels included');
check(PANO.alephFitZoom(1, 110, 800, 0.08) === 1, '38 one realm stays at a full zoom');
const low = PANO.isoPoint(0, 0, 1, { cx: 0, cy: 0, zoom: 0.1, focus: 0, gap: 100, cell: 30 });
check(Math.abs(low.y - 10) < 0.01, '39 a low Aleph zoom is not clamped away');

function rider(over) {
  const g = Object.create(Game.prototype);
  g.log = [];
  g.logScroll = 0;
  g.floats = [];
  g.player = { x: 2, y: 2, hp: 20, momentum: 0 };
  g.essence = 10;
  g.depth = 3;
  g.flash = 0;
  g.chronicle = { stamp() {} };
  g.mount = { arcana: 'ember' };
  g.planeDef = { id: 'material', arcana: 'verdure' };
  g.traits = DATA.traitsFor('material');
  g.world = { tiles: Array.from({ length: 5 }, () => Array(5).fill(1)) };
  g.built = 0;
  g.buildPlane = function () { this.built += 1; };
  g.freeNear = () => [4, 4];
  if (over) {
    for (const k of Object.keys(over)) {
      if (k === 'player' || k === 'planeDef' || k === 'mount') g[k] = Object.assign({}, g[k], over[k]);
      else g[k] = over[k];
    }
  }
  return g;
}
function spring(g, id) {
  const tk = { x: 2, y: 2, sprung: true, def: TR.TRICKS[id] };
  g.springTrick(tk);
  return tk;
}

const wall = rider({ mount: { arcana: 'gale' }, planeDef: { id: 'shoal_1', family: 'shoal', arcana: 'brine' } });
spring(wall, 'ringwall');
check(wall.world.tiles[2][2] === 0 && wall.world.tiles[2][3] === 0 && wall.world.tiles[1][1] === 1, '40 a beating arcana opens the cross');
const other = rider({ mount: { arcana: 'ember' }, planeDef: { id: 'shoal_1', family: 'shoal', arcana: 'brine' } });
const otherTk = spring(other, 'ringwall');
check(otherTk.sprung === false && other.player.hp === 18 && other.world.tiles[2][2] === 1, '41 the other ring leaves the wall and nicks');
check(other.log.some((l) => /two rings do not meet/.test(String(l))), '42 the wall says what the lists say');

const still = rider({ depth: 4, essence: 1 });
spring(still, 'stillness');
check(still.essence === 8, '43 stillness pays three plus the depth');
const moving = rider({ essence: 1, player: { momentum: 4 } });
const moveTk = spring(moving, 'stillness');
check(moveTk.sprung === false && moving.essence === 1, '44 a moving rider does not open the still-lock');

const tide = rider({ planeDef: { id: 'shoal_1', family: 'shoal', arcana: 'brine' }, player: { momentum: 5 } });
spring(tide, 'undertow');
check(tide.player.momentum === 0 && tide.player.hp < 20 && tide.player.x === 4, '45 a shoal undertow is the tide');
const dry = rider({ player: { momentum: 5 } });
spring(dry, 'undertow');
check(dry.player.momentum === 0 && dry.player.hp === 20 && dry.log.some((l) => /stride is gone/.test(String(l))), '46 dry ground only takes the stride');
const saltRide = rider({ planeDef: { id: 'salt', arcana: 'rime' }, player: { momentum: 3 } });
spring(saltRide, 'undertow');
check(saltRide.player.hp < 20 && saltRide.player.momentum === 0, '47 the salt family is the same tide');

const poor = rider({ essence: 3, depth: 4, planeDef: { id: 'gilt_1', family: 'gilt', arcana: 'gilt' } });
const poorTk = spring(poor, 'stamp');
check(poorTk.sprung === false && poor.essence === 3, '48 a gilt stamp stays shut without four essence');
const minted = rider({ essence: 4, depth: 4, planeDef: { id: 'gilt_1', family: 'gilt', arcana: 'gilt' } });
spring(minted, 'stamp');
check(minted.essence === 10, '49 the mint pays two plus the depth');
const steppePay = rider({ essence: 2, depth: 4 });
spring(steppePay, 'stamp');
check(steppePay.essence === 8, '50 a steppe stamp pays that same scale');

const hi = rider({ traits: { morphic: { id: 'highly' } } });
spring(hi, 'hollow');
check(hi.world.tiles[2][1] === 0 && hi.world.tiles[1][1] === 1, '51 a highly morphic hollow opens the cross');
const stat = rider({ traits: { morphic: { id: 'static' } } });
const statTk = spring(stat, 'hollow');
check(statTk.sprung === false && stat.player.hp === 17 && stat.world.tiles[2][2] === 1, '52 a static hollow stays and bites');
const alt = rider({ traits: { morphic: { id: 'alterable' } } });
const altTk = spring(alt, 'hollow');
check(altTk.sprung === true && alt.world.tiles[2][2] === 0 && alt.world.tiles[2][3] === 1, '53 alterable stone opens one cell');

const fell = rider({ depth: 4, traits: DATA.traitsFor('material') });
spring(fell, 'deadfall');
check(fell.depth === 5 && fell.built === 1, '54 a deadfall is still one plane');
const heavy = rider({ depth: 4, traits: DATA.traitsFor('shoal_1') });
spring(heavy, 'longfall');
check(heavy.depth === 6 && heavy.built === 1 && heavy.player.hp < 20, '55 heavy weight falls two planes');
const light = rider({ depth: 4, traits: DATA.traitsFor('nodes') });
spring(light, 'longfall');
check(light.depth === 4 && light.built === 0 && light.player.hp < 20, '56 light weight does not go through');
const doubt = rider({ depth: 4, traits: DATA.traitsFor('gilt_1'), player: { momentum: 0 } });
spring(doubt, 'longfall');
check(doubt.depth === 4 && doubt.built === 0, '57 subjective weight without a stride does not go through');
const sure = rider({ depth: 4, traits: DATA.traitsFor('gilt_1'), player: { momentum: 2 } });
spring(sure, 'longfall');
check(sure.depth === 5 && sure.built === 1, '58 subjective weight with a stride falls one plane');

const book = rider();
book._registerPlanes = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
check(book.registerPlaneOf('shoal_1') === -1, '59 a tenth plane is not given a leaf');
check(book._registerPlanes.length === 9, '60 the chancery stays nine leaves');
check(book.log.filter((l) => /nine leaves/.test(String(l))).length === 1, '61 the refusal is spoken once');
book.registerPlaneOf('shoal_1');
check(book.log.filter((l) => /nine leaves/.test(String(l))).length === 1, '62 the same plane is not refused twice');

const look = rider();
look.alephZoom = 1;
look.alephFocus = null;
look.alephViewState = () => ({ yaw: 0, pitch: 0.5, panX: 0, panY: 0 });
const realms = Array.from({ length: 55 }, (_, i) => 'r' + i);
check(look.alephViewParams(1280, 800, realms).focus === 27, '63 the first look centers the fifty-five');
look.alephFocus = 0;
check(look.alephViewParams(1280, 800, realms).focus === 0, '64 a chosen realm stays chosen');

for (const [name, mod] of [['farther', FAR], ['panorama', PANO], ['siege', SIEGE], ['river', RIVER], ['locales', LOCALES]]) {
  const ps = mod.selfCheck();
  check(!ps.length, name + '.selfCheck' + (ps[0] ? ': ' + ps[0] : ''));
}

if (problems.length) {
  console.log('V1182 FAIL ' + problems.length);
  process.exit(1);
}
console.log('V1182 OK');
