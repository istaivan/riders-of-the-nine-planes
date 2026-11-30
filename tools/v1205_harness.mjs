// v12.05 — one Customs road back, from facts the ride already has.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const OUTLAW = await import('../live/src/outlaw.js');
const IMPERIUM = await import('../live/src/imperium.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'march';
  game.pausedFrom = 'march';
  game.vw = 320; game.vh = 180;
  return game;
}
function press(g, key) {
  g.onKey({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
}
function outlaw(g) {
  OUTLAW.begin(g.ascent, {
    season: g._season | 0, sentence: 'ruinous',
    list: [
      { houseId: 'e', name: 'Eng', kind: OUTLAW.KIND.ENGINEER, why: 'the wing', state: 'standing', known: false },
      { houseId: 'r', name: 'Riv', kind: OUTLAW.KIND.RIVAL, why: 'the coalition', state: 'standing', known: false },
      { houseId: 'w', name: 'Wro', kind: OUTLAW.KIND.WRONGED, why: 'the arms', state: 'standing', known: false },
    ],
  });
  g.noteWolfSeat();
}
function openCustoms(g) {
  g.state = 'paused';
  g.pausedFrom = 'march';
  g.emperorsListOpen = true;
  g.customsPageOpen = true;
  g.housePageOpen = false;
}
const text = (g) => g.wolfCustomsRows().join('\n');

ok(OUTLAW.selfCheck().length === 0, '1 outlaw selfCheck');

{
  const g = boot(1205);
  outlaw(g);
  const facts = g.wolfRoadFacts();
  ok(!facts.featReady && !facts.seatChanged && !facts.acclaim, '2 a fresh outlawry opens none of the three fact roads');
  ok(OUTLAW.roadsOpen(g.ascent, facts).length === 0, '2b roadsOpen agrees');
  const page = text(g);
  ok(!/G —/.test(page) && !/O —/.test(page) && !/A —/.test(page) && !/K —/.test(page) && !/J —/.test(page), '2c Customs does not name a shut road');
  openCustoms(g);
  press(g, 'g');
  ok(OUTLAW.outlawed(g.ascent), '2d G on a shut feat does not reverse it');
  ok(g.log.some((l) => /not open/.test(l)), '2e the log says the road is shut');
}

{
  const g = boot(1206);
  outlaw(g);
  g.achievements.unlocked.add(g.mount.id);
  ok(/G — the feat is done/.test(text(g)), '3 the feat row appears when the mount\'s feat is done');
  openCustoms(g);
  press(g, 'G');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'feat', '3b G records the feat');
  ok(OUTLAW.rows(g.ascent).some((r) => /pardoned for the feat/.test(r)), '3c Customs names the feat, and does not call it a bare reversal');
  ok(g.state === 'march', '3d the ride returns to the march');
}

{
  const g = boot(1207);
  outlaw(g);
  ok(!/O —/.test(text(g)), '4 an unknown engineer is not an overturned Bill');
  OUTLAW.deal(g.ascent, 'e', 'field');
  ok(/O — the Bill can be overturned/.test(text(g)), '4b dealing with him opens the row');
  openCustoms(g);
  press(g, 'o');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'overturned', '4c O overturns the Bill');
}

{
  const g = boot(1208);
  outlaw(g);
  if (!g.imperium) g.imperium = IMPERIUM.emptyImperium(0);
  g.noteWolfSeat();
  IMPERIUM.crown(g.imperium, { key: 'new-emperor', given: 'Aldric', houseId: 'ald', houseName: 'Ald', isPlayer: false }, 4, 'the vote of the Assize');
  g.greatGame = g.greatGame || {};
  const lords = Array.isArray(g.greatGame.lords) ? g.greatGame.lords : (g.greatGame.lords = []);
  lords.push({ id: 'ald', name: 'Ald', favour: 8, isPlayer: false });
  const road = OUTLAW.roadsOpen(g.ascent, g.wolfRoadFacts()).find((r) => r.how === 'amnesty');
  ok(!!road && road.odds >= 5 && road.odds <= 90, '5 a changed Seat opens amnesty, and the odds stay on the dial');
  ok(/A — ask the new Emperor/.test(text(g)), '5b Customs names the chance');
  let won = null, lost = null;
  for (let season = 0; season < 40 && (won == null || lost == null); season++) {
    const roll = OUTLAW.hash(`amnesty:${g.runSeed | 0}:${season}`) / 4294967296;
    if (roll < road.odds / 100) won = season; else lost = season;
  }
  ok(won != null && lost != null, '5c the same odds can clear and can refuse');
  g._season = lost;
  openCustoms(g);
  press(g, 'a');
  ok(OUTLAW.outlawed(g.ascent), '5d a missed roll leaves the outlawry');
  g._season = won;
  press(g, 'A');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'amnesty', '5e a made roll clears it');
}

{
  const g = boot(1209);
  outlaw(g);
  ok(!/K —/.test(text(g)), '6 a house that does not sit the Seat has no pardon of its own');
  if (!g.imperium) g.imperium = IMPERIUM.emptyImperium(0);
  IMPERIUM.crown(g.imperium, { key: 'you', given: 'You', houseId: 'you', houseName: 'Yours', isPlayer: true }, 3, 'pressed by the rider');
  ok(/K — you sit the Seat/.test(text(g)), '6b the Seat row appears when the rider reigns');
  openCustoms(g);
  press(g, 'k');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'seat', '6c K pardons the house');
}

{
  const g = boot(1210);
  outlaw(g);
  OUTLAW.deal(g.ascent, 'r', 'field');
  ok(!/J —/.test(text(g)), '7 one Accuser dealt with is not a judgment');
  OUTLAW.makeFolkHero(g.ascent, 2);
  OUTLAW.sing(g.ascent, 8);
  OUTLAW.deal(g.ascent, 'w', 'errand');
  ok(/J — sit in judgment/.test(text(g)), '7b the Ballad and two Accusers open it');
  openCustoms(g);
  press(g, 'j');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'judgment', '7c J ends it');
}

{
  const g = boot(1211);
  outlaw(g);
  g.coin = 9999;
  openCustoms(g);
  press(g, 'f');
  ok(!OUTLAW.outlawed(g.ascent) && g.ascent.outlaw.ended.how === 'fine', '8 F still redeems by the fine');
}

console.log(`v1205 wolf road OK ${passed}`);
