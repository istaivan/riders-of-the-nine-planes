// tools/v1180_harness.mjs
// V1180_BAR_ACTS — the top bar acts with the plates, and the housebook
// sits on the plate that opened it.
//
//   node --import ./tools/register_hooks.mjs tools/v1180_harness.mjs
import { installDom } from './domstub.mjs';
installDom();

const BOARD = await import('../live/src/boardplate.js');
const MUSTER = await import('../live/src/musterplate.js');
const HOUSE = await import('../live/src/houseplate.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { visibleChain, knowledgeLevel } = await import('../live/src/housebook.js');

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

try { BOARD.selfCheck(); check(true, '1 boardplate selfCheck'); }
catch (e) { check(false, '1 boardplate selfCheck ' + e.message); }
try { MUSTER.selfCheck(); check(true, '2 musterplate selfCheck'); }
catch (e) { check(false, '2 musterplate selfCheck ' + e.message); }
try { HOUSE.selfCheck(); check(true, '3 houseplate selfCheck'); }
catch (e) { check(false, '3 houseplate selfCheck ' + e.message); }

const horse = MUSTER.companyRows([{ alive: true, id: 'ann', name: 'Ann', mount: { name: 'Mare' } }], []);
check(horse[0] && horse[0].leadId === 'ann', '4 the horse wing names its captain');
const wings = MUSTER.tacticRows({ horse: 2, foot: 1, levy: 4, garrison: 3 });
check(wings.length === 4 && wings.every((w) => !/charge|trample|volley|ward/.test(w.id)), '5 the wings are the company, not a doctrine list');
const offer = BOARD.orderRows([], { offer: true, coin: 20, season: 2 });
check(offer.length === 1 && offer[0].id === 'order:now', '6 ground with no order offers the campaign');
const past = BOARD.orderRows([{ season: 4, coin: 30, planes: 0, took: 0, refunded: true }]);
check(past.length === 1 && past[0].id !== 'order:now', '7 a record with no standing does not invent an order');

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1180) >>> 0;
  return g;
}
function startRun(g) {
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  g.movesMade = 600;
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    const k = g.cutscene.beat === 'pressing' ? 'r' : ' ';
    g.onKey({ key: k, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  }
  return g;
}
function seat(g) {
  g.ascent.holdings = [
    { planeId: 'material', planeName: 'Material', designation: 'IX', tithe: 2, strength: 8, depth: 0 },
  ];
  g.ascent.power = 30;
  g.ascent.houseName = 'a house of the road';
  g.party = [
    { alive: true, id: 'footman_p', name: 'a serjeant', job: 'Footman', planesServed: 4, hp: 10, hpMax: 10 },
    { alive: true, id: 'ann', name: 'Ann', mount: { name: 'Mare' }, job: 'Lancer', planesServed: 2, hp: 10, hpMax: 10 },
  ];
  g.muster = [{ id: 'm1', name: 'a spearman', alive: true }];
  g.coin = 80;
  g.works = 0;
  return g;
}
const said = (g, re) => (g.log || []).some((l) => re.test(String(l)));

const g = boot(1180);
startRun(g);
seat(g);

const stores = g.dropItemsFor('stores').map((i) => i.label);
const muster = g.dropItemsFor('muster').map((i) => i.label);
const board = g.dropItemsFor('board').map((i) => i.label);
const house = g.dropItemsFor('house').map((i) => i.label);
check(stores.includes('A granary') && stores.includes('1  COMMODITIES') && stores.includes('2  WORKS'), '8 the stores drop lists works and its doors');
check(muster.some((l) => /Horse/.test(l)) && muster.includes('1  COMPANIES') && muster.includes('4  WINGS'), '9 the muster drop lists the company and its doors');
check(!muster.some((l) => /Heavy Lance|Trample|Volley/.test(l)), '10 the muster drop does not list a doctrine with no mechanic');
check(board.includes('TOTAL FACTION POWER') && board.includes('ORDER A CAMPAIGN') && board.includes('3  WARS'), '11 the board drop keeps its total and offers the campaign');
check(house.includes('YOUR FACTION POWER') && house.includes('4  DEEDS') && house.includes('3  CAPTAINS'), '12 the house drop keeps its power and opens its doors');

const granary = g.dropItemsFor('stores').find((i) => i.label === 'A granary');
check(!!granary && typeof granary.act === 'function', '13 the granary row has an act');
if (granary) {
  g.works = 0;
  granary.act();
  check(!(g.builtWorks || []).includes('granary'), '14 a granary without works does not build');
  g.works = 30;
  granary.act();
  check((g.builtWorks || []).includes('granary') && (g.works | 0) === 18, '15 the granary row spends 12 works and builds');
}

g.coin = 80;
g.campaignOrder = null;
const order = g.dropItemsFor('board').find((i) => i.label === 'ORDER A CAMPAIGN');
check(!!order, '16 the campaign row is on the board drop');
if (order) {
  order.act();
  check(!!g.campaignOrder && (g.campaignOrder.coin | 0) === 20, '17 the row spends a quarter of the purse, twenty at least');
  const left = g.coin | 0;
  g.ledgerAct({ kind: 'board_order', id: 'order:now' });
  check((g.coin | 0) === left && said(g, /already stands/), '18 a second order does not spend');
}

g.log = [];
g.ledgerAct({ kind: 'board_powergraph', season: 'turn 3', leader: 'Crow', leadPower: '40.0%', myPower: '10.0%', shift: 'you held' });
check(said(g, /turn 3/), '19 a powergraph row speaks the record');
g.ledgerAct({ kind: 'board_war', id: 'peace', target: 'The Nine Planes', aggressor: 'None', strength: 0, status: 'Uneasy Truce' });
check(said(g, /Uneasy Truce/), '20 a war row speaks the record');
g.ledgerAct({ kind: 'house_deed', deed: 'The seal was set', category: 'Foundation', season: 1, reward: 'entered on the roll' });
check(said(g, /seal was set/), '21 a deed speaks the roll');
g.ledgerAct({ kind: 'muster_tactic', id: 'levy', drill: 'Levy', tier: 4, req: 'line', effect: 'the muster' });
check(said(g, /Levy/) && !said(g, /Heavy Lance/), '22 a wing speaks how it fields');

g.dominionPage = 'house';
g.chainWho = null;
g.ledgerAct({ kind: 'house_advisor', id: 'cap1', office: 'Serjeant', officer: 4, officerRef: { id: 'footman_p', name: 'a serjeant' } });
check(g.chainWho === 'footman_p' && g.dominionPage == null, '23 a captain opens their sheet, not the squad count');

check(g.openHousebook('no-such-house') === false, '24 an unknown house does not open a book');
if (g.greatGame && typeof g.greatGame.seatPlayer === 'function') g.greatGame.seatPlayer(g.ascent);
const me = g.greatGame && g.greatGame.playerLord;
if (me) {
  g.dominionPage = 'board';
  g.dropOpen = { id: 'board' };
  const opened = g.openHousebook(me.id);
  check(opened === true && g.houseChain && g.houseChain.lordId === me.id, '25 your own house opens its book');
  check(g.dominionPage === 'board' && g.dropOpen == null, '26 the plate stays and the drop closes');
  const level = knowledgeLevel(g, me).level;
  const caps = visibleChain(g, me, level).filter((r) => r && !r.fog && r.id);
  if (caps.length) {
    const drilled = g.openChain('hv:' + me.id + '|' + caps[0].id);
    check(drilled === true && g.houseChain && g.houseChain.rootId === caps[0].id, '27 a captain click stands under them');
  } else {
    const drilled = g.openChain('hv:' + me.id + '|cap-test');
    check(drilled === true && g.houseChain && g.houseChain.rootId === 'cap-test', '27 a captain click re-roots the book');
  }
  g.houseChain = { lordId: me.id, rootId: null, sel: 0 };
  g.dominionPage = 'board';
  g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  check(g.houseChain == null && g.dominionPage === 'board', '28 Escape closes the book and leaves the plate');
  g.houseChain = { lordId: me.id, rootId: null, sel: 0 };
  g.dominionPage = 'board';
  g.beginMenuHits();
  let threw = null;
  try { g.drawPeoplePanes(); } catch (e) { threw = e; }
  const keys = (g._menuHits || []).map((h) => h && h.key);
  const paneAt = keys.lastIndexOf('pane:housebook');
  const tabAt = keys.findIndex((k) => typeof k === 'string' && k.startsWith('tab:'));
  check(!threw && paneAt > tabAt && tabAt >= 0, '29 the housebook is drawn over the plate' + (threw ? ' ' + threw.message : ''));
} else {
  check(false, '25 no player lord after the boot');
}

if (problems.length) {
  console.log('V1180 FAIL ' + problems.length);
  process.exit(1);
}
console.log('V1180 OK');
