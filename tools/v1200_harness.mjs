// v12.00 — one sum where two wires disagreed, and the Parcel Card, through the Game's own doors.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const COLUMN = await import('../live/src/column.js');
const MUSTER = await import('../live/src/musterplate.js');
const DOMINION = await import('../live/src/dominionplate.js');
const GROUND = await import('../live/src/ground.js');
const SQUADS = await import('../live/src/squads.js');
const OUTLAW = await import('../live/src/outlaw.js');
const SCREENS = await import('../live/src/screens.js');
const { populationOf } = await import('../live/src/dominion.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };
const quiet = (name, problems) => {
  const list = problems || [];
  ok(list.length === 0, name + (list[0] ? ': ' + list[0] : ''));
};

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}

quiet('1a column selfCheck', COLUMN.selfCheck());
quiet('1b dominionplate selfCheck', DOMINION.selfCheck());
quiet('1c ground selfCheck', GROUND.selfCheck());
quiet('1d squads selfCheck', SQUADS.selfCheck());
try { MUSTER.selfCheck(); ok(true, '1e musterplate selfCheck'); }
catch (e) { ok(false, '1e musterplate selfCheck: ' + (e && e.message)); }

{
  const riding = COLUMN.houseTally([], [], {});
  const floor = populationOf({ strength: 6, seasons: 0 });
  const stub = COLUMN.houseTally([], [], { holdings: [], clients: [{ name: 'a market town' }], swornLords: [] });
  const counted = COLUMN.houseTally([], [], { holdings: [], clients: [{ name: 'Bloomfield', population: 18 }], swornLords: [] });
  ok(stub.souls === riding.souls + floor, '2a an uncounted town keeps the strength-6 floor');
  ok(counted.souls === riding.souls + 18 && floor !== 18, '2b a counted town adds the souls its table shows');
}

{
  ok(SQUADS.postedMen({ garrisonStrength: 20, garrisonSize: 4 }) === 20, '3a a shuffled garrison is not counted a second time');
  ok(SQUADS.postedMen({ garrisonStrength: 0, garrisonSize: 4 }) === 12, '3b a bare detach is counted once');
  const officer = { id: 'o1', name: 'Serjeant', alive: true, promoted: true };
  const men = [1, 2, 3, 4].map((i) => ({ id: 'm' + i, squadOf: 'o1' }));
  const holding = { planeId: 'fire', planeName: 'Fire', strength: 8, garrisonStrength: 0 };
  const line = SQUADS.detach(officer, holding, men);
  ok(!!line && holding.garrisonStrength === 12 && holding.garrisonBaked === 12 && SQUADS.postedMen(holding) === 12, '3c detach writes the squad into the men once');
  ok(SQUADS.recall(officer, [holding]) && holding.garrisonStrength === 0 && holding.garrisonBaked === 0 && !holding.garrison, '3d recall takes that bake back');
  ok(SQUADS.postedMen(holding) === 0 && !SQUADS.garrisoned(holding), '3e the parcel is no longer garrisoned');
}

{
  const watch = MUSTER.garrisonRows({
    holdings: [],
    clients: [{ name: 'Bloom', x: 1, y: 1, size: 'town', setting: 'open', watchSince: 0, garrison: false }],
  }, 0);
  ok(watch.length === 1 && watch[0].men === 4, '4a a peaceful client town shows a file of four');
  const seat = MUSTER.garrisonRows({
    holdings: [],
    clients: [{ name: 'Seat', x: 2, y: 2, size: 'seat', liege: 'you', watchSince: 0, garrison: false }],
  }, 2);
  ok(seat.length === 1 && seat[0].men === 0, '4b a seat shows no town watch');
}

{
  ok(GROUND.decayMen(4, true, false) === 3 && GROUND.decayMen(4, true, true) === 4 && GROUND.decayMen(4, false, false) === 4, '5a one man a season, and only from a detached file with no card');
  const rival = { holdings: new Set(['a']), isPlayer: false };
  GROUND.ensureRivalGarrisons(rival);
  ok(rival.parcelGarrison.a === 4 && GROUND.rivalMenAt(rival, 'a') === 4, '5b a rival parcel starts at a file of four');
}

{
  const said = OUTLAW.rows({ outlaw: { sentence: 'death', term: 4, served: 0, trail: 1 } }).join(' ');
  ok(said.includes('the ride goes on') && !said.includes('nothing else is done'), '6a sanctuary tells the truth: the ride goes on');
}

{
  const g = boot(12000);
  g.ascent.holdings = [
    { planeId: 'p', planeName: 'P', garrisonStrength: 10, garrisonSize: 4, garrisonBaked: 12, garrison: 'o' },
    { planeId: 'q', planeName: 'Q', garrisonStrength: 8, garrisonSize: 0 },
  ];
  g.arrears = null;
  g.parcelCardSeason();
  ok(g.ascent.holdings[0].garrisonStrength === 9 && g.ascent.holdings[0].garrisonBaked === 12, '7a a detached file thins by one, and the squad stays written once');
  ok(g.ascent.holdings[1].garrisonStrength === 8, '7b a standing levy does not thin');
  ok(GROUND.parcelCardFiled(g.ascent), '7c the wages of a season punch the Parcel Card');
  g.parcelCardSeason();
  ok(g.ascent.holdings[0].garrisonStrength === 9, '7d the punched card keeps those men');
  OUTLAW.begin(g.ascent, { season: 0, sentence: 'death', list: [] });
  g.calendarDay = 10;
  g.march = { x: 1, y: 1, day: 2, moveMax: 4 };
  ok(g.offerSanctuary({ name: 'the ash shrine', x: 2, y: 2 }) === true, '7e a shrine still keeps the wolf');
  ok((g.log || []).some((line) => String(line).includes('The ride goes on.')), '7f the log no longer says the ride stops');
}

{
  const biteSaid = (text) => text.includes('BITE') && text.includes('board power')
    && text.includes('column') && text.includes('sworn houses');
  ok(biteSaid(SCREENS.STORY.battle.body.join(' ')) && SCREENS.STORY.battle.body.join(' ').includes('ribbon'), '8a the battle splash says what BITE counts');
  ok(biteSaid(SCREENS.STORY.retinue.body.join(' ')) && SCREENS.STORY.retinue.body.join(' ').includes('ribbon'), '8b the retinue splash says BITE is not the ribbon');
  const commands = SCREENS.COMMANDS.map((row) => row.join(' ')).join('\n');
  ok(biteSaid(commands) && commands.includes('POWERGRAPH') && commands.includes('SOULS and BITE'), '8c the command splash says BITE is not the POWERGRAPH');
}

console.log('v1200 harness OK ' + passed);
