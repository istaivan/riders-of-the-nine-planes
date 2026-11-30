// v11.99 — the hunt and the town watch, driven through the Game's own doors.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const OUTLAW = await import('../live/src/outlaw.js');
const WATCH = await import('../live/src/townwatch.js');
const LEVY = await import('../live/src/levyfolk.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}

{
  const problems = WATCH.selfCheck();
  ok(problems.length === 0, '1a the watch law holds' + (problems[0] ? ': ' + problems[0] : ''));
  const town = { liege: 'you', size: 'town', setting: 'open', watchSince: 2, watchKit: [{ bonuses: { ac: 3 } }] };
  ok(WATCH.men(town, 2) === 4 && WATCH.kitLift(town.watchKit, false) === 3, '1b a new watch is four men in the shirt they were given');
}

{
  const g = boot(11990);
  OUTLAW.begin(g.ascent, { season: g._season | 0, sentence: 'death', list: [] });
  g.march = { x: 4, y: 4, day: 3, move: 0, moveMax: 6, country: true };
  ok(g.noteWolfTrail() === 0 && OUTLAW.trailOf(g.ascent) === 0, '2a the first night on a square does not raise the hue');
  ok(g.noteWolfTrail() === 1 && OUTLAW.trailOf(g.ascent) === 1, '2b the second night on that square raises the hue');
  g.march.x = 5;
  ok(g.noteWolfTrail() === 0 && OUTLAW.trailOf(g.ascent) === 1, '2c a new square starts the count again');
  g.noteWalledTrail({ name: 'Oxmere', wallStage: 2 });
  ok(OUTLAW.trailOf(g.ascent) === 2, '2d a walled town raises the hue');
}

{
  const g = boot(11991);
  OUTLAW.begin(g.ascent, { season: 0, sentence: 'death', list: [] });
  g.calendarDay = 10;
  g.march = { x: 1, y: 1, day: 2, moveMax: 4 };
  const before = (g.caravans || []).length;
  g.ascent.outlaw.sanctuaryUntil = 80;
  ok(g.spawnMarchArmies() == null, '3a a host does not set out during sanctuary');
  g.ascent.outlaw.sanctuaryUntil = 0;
  g.ascent.outlaw.sanctuaryAt = null;
  const shrine = { name: 'the ash shrine', x: 2, y: 2 };
  ok(g.offerSanctuary(shrine) === true, '3b a shrine keeps the wolf');
  ok((g.calendarDay | 0) === 50 && (g.march.day | 0) === 42, '3c the forty days pass in one breath');
  ok(OUTLAW.inSanctuary(g.ascent, g.calendarDay | 0) === false, '3d the breath ends, and the outlawry does not');
  ok(g.offerSanctuary(shrine) === false, '3e the same shrine does not keep him twice');
}

{
  const g = boot(11992);
  const site = { name: 'Millcross', x: 3, y: 3, kind: 'city', size: 'town', setting: 'open', liege: null, faction: { id: 'hob', name: 'House Hob' }, townKey: 'mill' };
  g._season = 6;
  g.takeTown(site, 'Millcross comes over.');
  ok((site.watchSince | 0) === 6, '4a picking up a peaceful town starts its watch that season');
  ok(g.watchGuard(site) === 4, '4b the watch is a file of four, not a household');
  const seat = { name: 'The Seat', size: 'seat', liege: 'you', garrison: true, watchSince: 0 };
  ok(g.watchGuard(seat) === 0, '4c a seat does not also raise a watch');
  g.kit.pack.push({ name: 'a sheaf of shafts', ammo: 'none-such', bonuses: { ac: 4 } });
  const n = g.endowTownSpoils(site);
  ok(n === 1 && (site.spoilsFund | 0) > 0 && site.watchKit && site.watchKit.length === 1, '4d the endowment still pays the town, and the watch wears the piece');
  ok(g.watchGuard(site) === 4 + 4, '4e the piece is guard, not another man');
}

{
  const book = LEVY.emptyBook ? null : { regions: {}, pressure: 1, day: 1, seasonIndex: 1, seasonOfYear: 0 };
  const q = { regionId: 'mill', lordId: 'you', day: 1, seasonIndex: 1, seasonOfYear: 0, race: 'human', name: 'the mill country', player: true };
  const plain = LEVY.answer({ regions: {}, pressure: 1 }, q);
  const hero = LEVY.answer({ regions: {}, pressure: 1 }, Object.assign({}, q, { regionId: 'mill2', folkHero: true, openCountry: true }));
  ok(hero.scale > plain.scale && hero.scale <= 1.6, '5a a folk hero raises more of the open country, and not an army');
  const wolf = {};
  OUTLAW.begin(wolf, { season: 0, sentence: 'ruinous', list: [] });
  OUTLAW.makeFolkHero(wolf, 0);
  const before = OUTLAW.ballad(wolf);
  OUTLAW.sing(wolf, OUTLAW.BALLAD.endowed);
  ok(OUTLAW.ballad(wolf) === before + OUTLAW.BALLAD.endowed, '5b giving spoils away while a folk hero sings the endowed step');
}

console.log('v1199 harness OK ' + passed);
