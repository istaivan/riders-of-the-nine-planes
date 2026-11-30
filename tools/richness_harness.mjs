// ============================================================================
// RICHNESS HARNESS — v11.1. A tile that already shows a good now says its
// grade and what one worked tile pays. Another plane's country and floors
// show that plane's own goods. A green train says the road and, when it
// hauls stone, the wonder. A red train says that only as far as eyes in
// that house can see. The pots are a wonder: throwers hurl them, and a
// town can be burned once a season.
//
//   node --import ./tools/register_hooks.mjs tools/richness_harness.mjs
// ============================================================================
import { readFileSync } from 'node:fs';

const RICH = await import('../live/src/richness.js');
const WILD = await import('../live/src/wildfire.js');
const TOWN = await import('../live/src/towncraft.js');
const LOOK = await import('../live/src/look.js');
const CAR = await import('../live/src/caravans.js');
const WON = await import('../live/src/wonders.js');
const OW = await import('../live/src/overworld.js');
const RF = await import('../live/src/rasterfire.js');
const BF = await import('../live/src/battlefield.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function text(rel) {
  return readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
}

function starHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
function imulFirst(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function blankMarch(extra) {
  const w = 16, h = 16;
  return Object.assign({
    w, h, seed: 11, depth: 1,
    tiles: Array.from({ length: h }, () => Array(w).fill('plains')),
    objects: [],
    seen: Array.from({ length: h }, () => Array(w).fill(true)),
    country: false,
    flavor: null,
    x: 1, y: 1,
  }, extra || {});
}

console.log('richness harness');

{
  const bags = [
    ['grades', RICH.selfCheck()],
    ['pots', WILD.selfCheck()],
    ['towns', TOWN.selfCheck()],
    ['trains', CAR.selfCheck()],
    ['wonders', WON.selfCheck()],
    ['look', LOOK.selfCheck()],
    ['overworld', OW.selfCheck()],
    ['fire', RF.selfCheck()],
    ['field', BF.selfCheck()],
  ];
  const bad = bags.filter(([, a]) => a && a.length);
  if (bad.length) fail('rules', bad.map(([n, a]) => n + ' ' + a.join('; ')).join(' | '));
  else ok('rules — the grade, the odd goods, the spy gate, and the pots');
}

{
  const fair = TOWN.assessTown({ rares: [['starmetal', 1]] }, { stores: {}, coin: 0 });
  const prime = TOWN.assessTown({ rares: [['starmetal', 1, 5]] }, { stores: {}, coin: 0 });
  if (fair.rareStores.iron !== 3) fail('fair vein', 'star-metal paid ' + fair.rareStores.iron + ' iron');
  else if (!(prime.rareStores.iron > fair.rareStores.iron)) fail('prime vein', 'Prime paid ' + prime.rareStores.iron);
  else ok('fair vein — star-metal still pays 3 iron, and Prime pays more');
  const shown = TOWN.assessTown({ rares: [], commons: [['grain', 1, 5]] }, { stores: {}, coin: 0 });
  if (shown.rareStores.grain !== 5) fail('commons', 'Prime grain paid ' + shown.rareStores.grain);
  else if ((shown.rares || []).some((row) => row && row[0] === 'grain')) fail('commons', 'grain was counted as a rare');
  else ok('commons — Prime grain pays 5 and does not unlock a rare troop');
}

{
  let moved = 0, agreed = 0, split = null;
  const pts = [[0, 0], [3, 9], [40, 22], [80, 50], [25000076, 1], [26000079, 17]];
  for (const [x, y] of pts) {
    const star = starHash(x, y);
    const old = imulFirst(x, y);
    const now = RICH.reachCommonShows(x, y);
    if (now !== ((star % 7) === 0)) moved++;
    else agreed++;
    if (star !== old && !split) split = [x, y];
  }
  if (moved) fail('icons', moved + ' squares would move their icon');
  else if (!split) fail('icons', 'the two hashes never disagreed, so the parity was not proved');
  else ok('icons — the show test is the March\'s own hash (' + agreed + ' squares, and they disagree at ' + split.join(',') + ')');
}

{
  const reach = blankMarch();
  const ember = blankMarch({ country: true, flavor: { id: 'ember' } });
  let reachMiss = 0, emberOdd = 0, emberReach = 0, emberShown = 0;
  const odd = new Set(['cinder-salt', 'slag-honey', 'kiln-bone']);
  for (let y = 0; y < reach.h; y++) {
    for (let x = 0; x < reach.w; x++) {
      const show = RICH.reachCommonShows(x, y);
      const layer = (OW.overlayStack(reach, x, y) || []).find((l) => l.layer === 'resource' || l.layer === 'rare');
      const rare = layer && layer.layer === 'rare';
      if (!rare && !!layer !== show) reachMiss++;
      const e = (OW.overlayStack(ember, x, y) || []).find((l) => l.layer === 'resource');
      if (e) {
        emberShown++;
        if (odd.has(e.name)) emberOdd++;
        if (e.name === 'grain' || e.name === 'salt') emberReach++;
      }
    }
  }
  if (reachMiss) fail('reach', reachMiss + ' Reach squares grew or lost an icon');
  else ok('reach — a common icon stays where it was');
  if (!emberShown || emberOdd !== emberShown || emberReach) fail('ember', `odd ${emberOdd}/${emberShown}, reach names ${emberReach}`);
  else ok('ember — the country shows its own goods');
}

{
  const world = { seed: 3, tiles: Array.from({ length: 24 }, () => Array(24).fill(0)) };
  const names = new Set(['star-pollen', 'lattice-glass', 'void-flax']);
  let goods = 0, rares = 0, wrong = 0;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const stack = OW.planeOverlayStack(world, x, y, 'aether') || [];
      const rare = stack.find((l) => l.layer === 'rare');
      const res = stack.find((l) => l.layer === 'resource');
      if (rare) rares++;
      if (res) {
        goods++;
        if (!names.has(res.name)) wrong++;
      }
    }
  }
  if (!goods || wrong) fail('aether', `goods ${goods}, wrong ${wrong}`);
  else if (!rares) fail('aether', 'a rare vein was not drawn on the floor');
  else ok('aether — the floor names its own goods, and a rare is drawn');
}

{
  const m = blankMarch();
  let tile = null;
  for (let y = 1; y < m.h && !tile; y++) {
    for (let x = 0; x < m.w; x++) {
      const layer = (OW.overlayStack(m, x, y) || []).find((l) => l.layer === 'resource' || l.layer === 'rare');
      if (layer && layer.grade && layer.titled && (layer.payStore | 0) > 0) { tile = { x, y, layer }; break; }
    }
  }
  if (!tile) fail('hover', 'no graded tile to read');
  else {
    m.x = tile.x;
    m.y = tile.y - 1;
    const g = { march: m, player: { buffs: {}, relics: {} } };
    const d = LOOK.describeMarchTile(g, tile.x, tile.y, { groundOnly: true });
    const said = (d.brief || '') + ' ' + (d.detail || '');
    const graded = /scant|fair|rich|Prime/.test(said) && /pays/.test(said);
    if (!graded) fail('hover', said);
    else ok('hover — the tile says ' + tile.layer.titled + ' and what it pays');
  }
  const wide = blankMarch();
  wide.h = 28;
  wide.w = 36;
  wide.tiles = Array.from({ length: wide.h }, () => Array(wide.w).fill('plains'));
  wide.seen = Array.from({ length: wide.h }, () => Array(wide.w).fill(true));
  let prime = null;
  for (let y = 0; y < wide.h && !prime; y++) {
    for (let x = 0; x < wide.w; x++) {
      const layer = (OW.overlayStack(wide, x, y) || []).find((l) => l && l.grade && l.grade.id === 'prime');
      if (layer) { prime = { x, y, layer }; break; }
    }
  }
  if (!prime) fail('prime', 'no Prime tile in the sample');
  else {
    wide.x = prime.x;
    wide.y = prime.y === 0 ? 1 : prime.y - 1;
    const d = LOOK.describeMarchTile({ march: wide, player: { buffs: {}, relics: {} } }, prime.x, prime.y, { groundOnly: true });
    const said = (d.brief || '') + ' ' + (d.detail || '');
    if (said.indexOf('Prime') < 0 || said.indexOf('pays') < 0) fail('prime', said);
    else ok('prime — the hover says Prime and the pay');
  }
}

{
  const green = CAR.caravanTipScope(true, 0);
  const blind = CAR.caravanTipScope(false, 0);
  const one = CAR.caravanTipScope(false, 1);
  const two = CAR.caravanTipScope(false, 2);
  if (!(green.route && green.name && green.tally)) fail('green tip', JSON.stringify(green));
  else if (blind.route || blind.name || blind.tally) fail('blind tip', JSON.stringify(blind));
  else if (!(one.route && one.name) || one.tally) fail('one eye', JSON.stringify(one));
  else if (!(two.route && two.name && two.tally)) fail('two eyes', JSON.stringify(two));
  else ok('spies — a red train tells only what that house\'s eyes have seen');
}

{
  const bow = BF.shotOf({ fig: { shot: { kind: 'arrow' } } });
  const pot = BF.shotOf({ fig: { shot: { kind: 'quick_naphtha', naphtha: true, wildfire: true, name: 'a pot of wildfire' } } });
  if (bow.wildfire || bow.kind !== 'arrow') fail('bow', JSON.stringify(bow));
  else if (pot.kind !== 'wildfire' || !pot.naphtha || pot.ink !== '#7CFF6B') fail('pot shot', JSON.stringify(pot));
  else ok('field — a pot flies green, and a bow stays a bow');
  const pal = RF.paletteFor('wildfire');
  if (!pal || pal[0] !== '#f4ffe8' || pal.length < 6) fail('blast', 'the green palette is missing');
  else if (!(RF.fireballCells(64, 1, 1).length > RF.fireballCells(28, 1, 1).length)) fail('blast', 'a larger blast did not cover more ground');
  else ok('blast — the green fire is larger');
}

{
  const game = text('live/src/game.js');
  const needles = [
    ['the survey keeps the commons', 'c.commons = TOWNCRAFT.surveyCommons'],
    ['the pots loose from the March', 'looseWildfireNear'],
    ['a rival may burn a town', 'wildfireSeason'],
    ['a blind wonder is stone', "'wonder-stone'"],
    ['the road is read', 'routeRichnessLine'],
    ['the field arms the house that finished it', 'WILD.armSide'],
    ['the blast is the green palette', "fl.wildfire ? 'wildfire' : 'naphtha'"],
  ];
  const missing = needles.filter(([, s]) => !game.includes(s)).map(([n]) => n);
  if (missing.length) fail('wire', missing.join('; '));
  else ok('wire — game.js asks the one survey, the one tip, and the one strike');
  const won = text('live/src/wonders.js');
  if (!won.includes('hurls the wildfire') || !won.includes('loosed:')) fail('save', 'the pots or the season would not survive a save');
  else ok('save — a finished cache is kept, and so is the season it was loosed');
  const banned = ['King\'s Landing', 'Manhattan', 'Sid Meier', 'Game of Thrones'];
  const faced = text('live/src/richness.js') + '\n' + text('live/src/wildfire.js') + '\n' + won;
  const hit = banned.filter((w) => faced.includes(w));
  if (hit.length) fail('speech', hit.join(', '));
  else ok('speech — the pots are named in the world\'s own words');
}

if (problems.length) {
  console.log('RICHNESS HARNESS FAIL ' + problems.length);
  process.exit(1);
}
console.log('RICHNESS HARNESS OK');
