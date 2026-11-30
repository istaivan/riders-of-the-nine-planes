// v1134 harness — the Imperial Seat is a history, not a finish line.
// A rival on the Seat pauses the game with the news (and every pause function)
// and the journey goes on; the Seat changes hands, falls vacant by death, by a
// fallen house and by lost clout; regnal numbers and the Emperors list hold;
// the history survives a save. Muted; real Game methods.
//   node --import ./tools/register_hooks.mjs tools/v1134_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const IMP = await import('../live/src/imperium.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1134 harness');

const sc = IMP.selfCheck();
if (sc.length) fail('imperium selfCheck: ' + sc.join('; ')); else ok('imperium: Fred I, Fred II (2nd reign), Fred III; interregnums timed; save round trip');

dom.resetListeners();
const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
g.newRun(MOUNTS[0], { seed: 113404 });
let guard = 0; while (g.state === 'booting' && guard++ < 400) g.tickBoot();
g.cutscene = null; g.state = 'play'; g.saveSlot = 'RIDER';
g.ascent.holdings = [{ planeId: 'frost', planeName: 'Frost', designation: 'IX', tithe: 2, strength: 8, folds: 2 }];
g.ascent.power = 30; g.ascent.houseName = 'a house of the road';
g.greatGame.era = 5;
const lords = g.greatGame.lords.filter((l) => !l.isPlayer && !l.cadetOf);
const hush = (keep) => {
  for (const o of g.greatGame.lords) {
    if (!o || o.isPlayer || o === keep) continue;
    o.power = 1; o.vassals = [];
    if (o.holdings && o.holdings.size > 1) o.holdings = new Set([...o.holdings].slice(0, 1));
  }
};
const giant = (l, p) => {
  l.power = p; l.vassals = Array.from({ length: 40 }, (_, i) => ({ id: `${l.id}-v${i}` })); l.generation = 6;
  for (let i = 0; i < 40; i++) l.holdings.add(`reach:${i},${p % 5}`);
  l.holdings.add('frost:0,0'); l.holdings.add('fire:1,0');
  hush(l);
};
const pressUntil = () => { let w = null; for (let i = 0; i < 8 && !w; i++) w = g.rivalMayPress(); return w; };
const first = lords[0], second = lords[1];
giant(first, 500);
g.finishRun = () => { g._finished = true; };

// 1. A rival takes the Seat: the journey goes on, the news waits for a safe moment, then pauses.
const won = pressUntil();
const r1 = IMP.currentReign(g.imperium);
if (!won || !r1 || r1.houseId !== first.id) fail(`the overwhelming rival never took the Seat (${won && won.name})`);
else ok(`${IMP.imperialStyle(r1)} takes the Seat`);
if (g._finished || g.state === 'dead' || g.state === 'initials') fail('a rival on the Seat ended the run'); else ok('the run goes on');
g._layingPlane = true; g.openQueuedSeatBulletin();
if (g.state === 'paused') fail('the bulletin opened while a plane was being laid'); else ok('no bulletin while a plane is being laid');
g._layingPlane = false; g.openQueuedSeatBulletin();
const b1 = g.seatBulletin;
if (g.state !== 'paused' || !b1 || b1.title !== 'THE IMPERIAL SEAT CLAIMED') fail(`no pause with the news (state ${g.state})`);
else ok(`the news pauses the game: "${b1.title}"`);
if (!b1 || !b1.arms || !(b1.parcels > 0) || !(b1.planes >= 2) || !b1.graph.some((r) => r.isSeat) || !b1.graph.some((r) => r.isPlayer)) fail('the bulletin lacks arms, parcels, planes or its powergraph');
else ok(`the bulletin carries arms, ${b1.parcels} parcels, ${b1.planes} planes, and a powergraph with the Seat and you`);
for (const [vw, vh] of [[1280, 800], [640, 480]]) {
  g.vw = vw; g.vh = vh; let threw = null;
  try { g.drawPause(); } catch (e) { threw = e; }
  if (threw) fail(`the bulletin pause threw at ${vw}x${vh}: ${threw.message}`); else ok(`the bulletin pause draws at ${vw}x${vh}`);
}
pressKey('e');
if (!g.emperorsListOpen) fail('E did not open the Emperors list'); else {
  let threw = null; try { g.drawPause(); } catch (e) { threw = e; }
  if (threw) fail('the Emperors list threw: ' + threw.message); else ok('E opens the Emperors list over the pause, and it draws');
}
pressKey('Escape');
if (g.emperorsListOpen || g.state !== 'paused' || (g.pauseIdx | 0) !== 0) fail('ESC on the list did more than close it'); else ok('ESC closes the list and arms nothing');
pressKey('Enter');
if (g.state !== 'play' || g.seatBulletin) fail(`ENTER did not continue the game (state ${g.state})`); else ok('ENTER continues the game (the default)');

// 2. The Seat changes hands: a heavier house presses, and the news says whom it unseats.
// The incumbent weakens (still a house, no longer the giant); a heavier house rises.
first.power = 60; first.vassals = first.vassals.slice(0, 4);
giant(second, 900);
const won2 = pressUntil();
const r2 = IMP.currentReign(g.imperium);
if (!won2 || !r2 || r2.houseId !== second.id) fail('a heavier house never unseated the Emperor');
else ok(`${IMP.imperialStyle(r2)} unseats ${IMP.regnalName(r1)}`);
g.openQueuedSeatBulletin();
if (!g.seatBulletin || g.seatBulletin.title !== 'THE IMPERIAL SEAT CHANGES HANDS' || !String(g.seatBulletin.prev).includes(r1.given)) fail('the change of hands was not announced with the unseated name');
else ok('the bulletin says the Seat changed hands and names who lost it');
g.resumeGame();
const quiet = pressUntil();
if (quiet) fail('the sitting Emperor pressed against themselves'); else ok('the sitting Emperor does not press against themselves');

// 3. Death: the reigning head dies, the house goes on under an heir, the Seat falls vacant.
g.headDeathRoll = () => 0;   // every head's death roll comes up
g.tickImperialSeat();
delete g.headDeathRoll;
const last = g.imperium.history[g.imperium.history.length - 1];
if (IMP.currentReign(g.imperium) || !last || last.kind !== 'interregnum' || !/died/.test(last.reason)) fail('the Emperor died and the Seat did not fall vacant');
else ok(`the Emperor dies: "${last.reason}", and an interregnum opens`);
const heir = g.houseHead(second);
if (!heir || (heir.gen | 0) < 1 || heir.key === r2.key) fail('the dead Emperor\'s house has no heir'); else ok(`${second.name} goes on under ${heir.style} ${heir.given} (generation ${heir.gen})`);
g.openQueuedSeatBulletin();
if (!g.seatBulletin || g.seatBulletin.kind !== 'vacant') fail('the vacancy was not announced'); else ok('the vacancy pauses with its own news');
g.resumeGame();

// 4. Lost clout: an Emperor whose claim the Assize cannot find twice is deposed.
const won3 = pressUntil();
const r3 = IMP.currentReign(g.imperium);
if (!won3 || !r3) fail('nobody pressed after the interregnum');
else {
  if (r3.houseId === second.id && r3.reignOf !== 1) fail('an heir counted as the dead Emperor\'s second reign');
  const holder = g.greatGame.lords.find((l) => l.id === r3.houseId);
  holder.power = 1; holder.vassals = []; holder.generation = 0;
  holder.holdings = new Set([...holder.holdings].slice(0, 1));
  for (const l of lords) if (l !== holder) { l.power = 1; l.vassals = []; l.holdings = new Set([...l.holdings].slice(0, 1)); }
  g.headDeathRoll = () => 0.99;   // nobody dies; only the clout is on trial
  g.tickImperialSeat(); const once = !!IMP.currentReign(g.imperium);
  g.tickImperialSeat();
  delete g.headDeathRoll;
  const end = g.imperium.history[g.imperium.history.length - 1];
  if (!once || IMP.currentReign(g.imperium) || !/deposed/.test(end.reason)) fail('an Emperor without clout was not deposed on the second finding');
  else ok(`${IMP.regnalName(r3)} is deposed on the second finding: an interregnum nobody can end yet`);
  const nobody = pressUntil();
  if (nobody) fail('a house without clout took the Seat'); else ok('with no house carrying the clout, the interregnum holds');
}

// 5. The history survives a save; the rider's own crown enters the same roll.
const before = JSON.stringify(g.imperium.history);
const r = new Game(dom.canvas); r.render = () => {}; r.loop = () => {};
r._restoreRun(JSON.parse(JSON.stringify(g.serializeRun())));
if (JSON.stringify(r.imperium.history) !== before) fail('the imperial history did not survive a reload'); else ok(`the history survives a reload (${r.imperium.history.length} entries)`);
const mine = IMP.crown(g.imperium, g.playerPerson(), g.turns | 0, 'pressed by the rider');
if (!mine.isPlayer || IMP.regnalName(mine) !== 'Rider I') fail(`the rider's reign reads "${IMP.regnalName(mine)}"`); else ok(`the rider's own reign enters the roll as ${IMP.imperialStyle(mine)}`);

// 6. H from the bulletin goes to the Hall (or the end) — the old exit, kept.
g.finishRun = Game.prototype.finishRun.bind(g);
g.state = 'play';
g.queueSeatBulletin('vacant', mine); g.openQueuedSeatBulletin();
g.score = 999999; g.scores = null;
pressKey('h');
if (g.state !== 'initials' && g.state !== 'dead') fail(`H did not end the journey for the Hall (state ${g.state})`); else ok(`H ends the journey for the Hall (${g.state})`);

if (problems.length) { console.log(`V1134 FAIL (${problems.length})`); process.exit(1); }
console.log('V1134 PASS');
process.exit(0);
