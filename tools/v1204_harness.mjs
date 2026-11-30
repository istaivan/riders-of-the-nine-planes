// v12.04 — pack loot at the gate, and the Wolf's Head records. The playable rest is 12.05.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const OUTLAW = await import('../live/src/outlaw.js');
const { worthOf } = await import('../live/src/market.js');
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
  game.cutscene = null; game.state = 'march';
  game.vw = 320; game.vh = 180;
  return game;
}
function press(g, key) {
  g.onKey({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
}
const shirt = (name, ac) => ({ name, slotType: 'body', bonuses: { ac: ac == null ? 2 : ac } });
const ration = { name: 'a ration', consumable: true };
const pieceWorth = (it) => Math.max(4, worthOf(it) | 0);
const who = () => ({
  name: 'Wat', alive: true, hp: 20, hpMax: 20,
  kit: { pack: [], worn: { body: { slotType: 'body', name: 'his own mail', bonuses: { ac: 20 } } } },
});
function parkLord(g, lord) {
  if (!g.greatGame) g.greatGame = {};
  const lords = g.greatGame.lords;
  if (lords && typeof lords.find === 'function' && typeof lords.push === 'function') { lords.push(lord); return; }
  g.greatGame.lords = (Array.isArray(lords) ? lords : []).concat([lord]);
}
function cityAt(g, site) {
  g.state = 'march';
  g.march = { x: site.x, y: site.y, day: 3, objects: [site] };
  g.party = [who()];
  g.muster = [];
  g.kit = g.kit || { pack: [], worn: {} };
  g.kit.pack = [];
  g.townApproach = null;
  g.pendingDiplomacy = null;
  g.gateEndow = null;
}

quiet('1 outlaw selfCheck', OUTLAW.selfCheck());

{
  const g = boot(12041);
  const lord = { id: 'lorn', name: 'Lord Lorn', favour: 2, power: 4, essenceGifts: 0, essencePaid: 0 };
  parkLord(g, lord);
  const city = {
    kind: 'city', name: 'Lorncastle', x: 4, y: 4, visited: true,
    faction: { id: 'lorn', name: 'House Lorn' }, regard: 0, lean: null, liege: null,
    essenceGifts: 0, essencePaid: 0,
  };
  cityAt(g, city);
  g.resolveMarchNode(city);
  const way = g.gateEndow && g.gateEndow.way;
  ok(!!way && way.endow && way.id === 'endow' && /Endow Lorncastle with the pack's spare spoils/.test(way.label),
    '2 the Endow row is on the house town');
  ok(g.townApproach == null, '2b the house town does not open the ways menu');
  const msg = (g.marchMsg && g.marchMsg.text) || '';
  ok(/T press/.test(msg) && /M the market/.test(msg) && msg.indexOf(way.label) >= 0,
    '2c Y, T and M stay, and the row is in the same sentence');
  press(g, 'y');
  ok(g.townApproach == null, '2d Y still treats, and does not take the Endow row');
  g.pendingDiplomacy = null;
  const a = shirt('mail-a');
  const b = shirt('mail-b');
  g.kit.pack = [ration, a, b];
  const essence = g.essence | 0;
  const favour = lord.favour | 0;
  const power = lord.power | 0;
  const fund = city.spoilsFund | 0;
  press(g, '1');
  const pack = g.kit.pack;
  const sum = pieceWorth(a) + pieceWorth(b);
  ok(pack.length === 1 && pack[0] === ration && !pack.includes(a) && !pack.includes(b),
    '3 the two spares left the pack and the ration stayed');
  ok((city.essencePaid | 0) === sum && (lord.essencePaid | 0) === sum, '3b essence paid rose by the spare worth');
  ok((city.essenceGifts | 0) === 1 && (lord.essenceGifts | 0) === 1, '3c one endowment is one gift');
  ok((lord.favour | 0) === favour + 3 && (lord.power | 0) === power + 1, '3d favour rose by 3 and power by 1');
  ok((g.essence | 0) === essence, '3e essence in hand did not fall');
  ok(city.liege !== 'you', '3f a short sum does not bring the hall over');
  ok(/Favour /.test(g.log.join(' ')) && /The ask next time is /.test(g.log.join(' ')),
    '3g the log says the favour and the next ask');
  ok((city.spoilsFund | 0) > fund, '3h the armoury still takes the worth');
}

{
  const g = boot(12042);
  const lord = { id: 'reed', name: 'Lord Reed', favour: 0, power: 5, essenceGifts: 0, essencePaid: 0 };
  parkLord(g, lord);
  const city = {
    kind: 'city', name: 'Reedhall', x: 2, y: 2, visited: true,
    faction: { id: 'reed', name: 'House Reed' }, regard: 1, lean: 'join', liege: null,
    essenceGifts: 0, essencePaid: 0,
  };
  cityAt(g, city);
  const a = shirt('mail-c');
  const b = shirt('mail-d');
  g.kit.pack = [a, b];
  const essence = g.essence | 0;
  let annexed = 0;
  const orig = g.annexTown.bind(g);
  g.annexTown = (site, verdict, by) => { annexed += 1; return orig(site, verdict, by); };
  const n = g.endowTownSpoils(city);
  ok(n === 2 && annexed === 1 && city.liege === 'you', '4 a sum that crosses the price comes over the same way');
  ok((g.essence | 0) === essence, '4b coming over does not spend essence in hand');
  ok(/comes over outright/.test(g.log.join(' ')), '4c the log says the hall comes over');
}

{
  const g = boot(12043);
  const city = {
    kind: 'city', name: 'Your Seat', x: 1, y: 1, visited: true, size: 'town',
    faction: { id: 'you', name: 'your house' }, regard: 8, liege: 'you',
    essenceGifts: 0, essencePaid: 0, spoilsFund: 0,
  };
  cityAt(g, city);
  const a = shirt('mail-e');
  const b = shirt('mail-f');
  g.kit.pack = [a, b];
  let annexed = 0;
  const orig = g.annexTown.bind(g);
  g.annexTown = (site, verdict, by) => { annexed += 1; return orig(site, verdict, by); };
  g.endowTownSpoils(city);
  ok(!g.kit.pack.includes(a) && !g.kit.pack.includes(b) && (city.spoilsFund | 0) > 0 && annexed === 0,
    '5 your own town takes the spares and does not come over again');
  ok((city.essenceGifts | 0) === 0, '5b a town already yours does not lay the essence purse');
}

{
  const g = boot(12044);
  const seat = {
    kind: 'city', name: 'The Seat', x: 3, y: 3, visited: true, size: 'seat', liege: 'you',
    faction: { id: 'you', name: 'your house' }, regard: 8, spoilsFund: 0,
  };
  cityAt(g, seat);
  g.kit.pack = [shirt('mail-g'), shirt('mail-h')];
  g.endowTownSpoils(seat);
  const log = g.log.join(' ');
  ok(Array.isArray(seat.watchKit) && seat.watchKit.length === 2 && /The household wears /.test(log),
    '6 a seat stores the pieces and the log says the household wears them');
  ok(!/The watch \(/.test(log) && seat.watchSince == null, '6b a seat does not grow a town watch');
}

{
  const g = boot(12045);
  const chapter = {
    kind: 'town', name: 'A Chapter', x: 5, y: 5, visited: true,
    faction: { id: 'guild', name: 'the Guild' }, regard: 0, liege: null,
    essenceGifts: 0, essencePaid: 0,
  };
  cityAt(g, chapter);
  g.kit.pack = [shirt('mail-i'), shirt('mail-j')];
  g.endowTownSpoils(chapter);
  ok((chapter.essenceGifts | 0) === 0 && (chapter.essencePaid | 0) === 0,
    '7 a chapter house that is not deep does not lay the essence purse');
  const deep = {
    kind: 'town', name: 'A Deep Hall', x: 6, y: 6, visited: true, deep: true,
    faction: { id: 'deep', name: 'House Deep' }, regard: 0, liege: null,
    essenceGifts: 0, essencePaid: 0,
  };
  parkLord(g, { id: 'deep', name: 'Lord Deep', favour: 0, power: 3, essenceGifts: 0, essencePaid: 0 });
  g.kit.pack = [shirt('mail-k'), shirt('mail-l')];
  g.endowTownSpoils(deep);
  ok((deep.essenceGifts | 0) === 1 && (deep.essencePaid | 0) > 0, '7b a deep town with a faction lays the same purse');
}

{
  const g = boot(12046);
  g.state = 'play';
  g.party = [who()];
  g.muster = [];
  g.kit = { pack: [ration, shirt('s1'), shirt('s2')], worn: {} };
  const texts = [];
  g.ctx.fillText = (s) => { texts.push(String(s)); };
  g._menuHits = [];
  g.drawDistributeButtons(30, 30);
  ok(g.spareSpoilCount() === 2 && texts.includes('2') && !texts.includes('3'),
    '8 the green badge is the spare count under 14');
  ok((g._menuHits || []).some((h) => h && h.key === 'dist:retinue'), '8b the circle stays up under 14');
  const many = [ration];
  for (let i = 0; i < 16; i++) many.push(shirt('bulk-' + i));
  g.kit.pack = many;
  const over = [];
  g.ctx.fillText = (s) => { over.push(String(s)); };
  g._menuHits = [];
  g.drawDistributeButtons(30, 30);
  ok(g.spareSpoilCount() === 16 && over.includes('16') && !over.includes('17'),
    '8c the green badge is the spare count over 14');
}

console.log('v1204 pack loot OK ' + passed);
