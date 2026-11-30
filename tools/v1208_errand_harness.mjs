// tools/v1208_errand_harness.mjs - V1208_ERRAND_Y. The road errand at the § can always be finished and the town pressed with t.
//   node --import ./tools/register_hooks.mjs tools/v1208_errand_harness.mjs
// Reproduces Douglas's report as a gate: step onto the §, press a stray key (a look), press Y - before the fix the answer was the
// posting-board line "Companions are posted at a Guild Seat"; now the errand is done and t at the town annexes it.
import { pathToFileURL } from 'node:url';
const load = (p) => import(pathToFileURL(process.cwd() + '/' + p));
const { installDom, pressKey } = await load('tools/domstub.mjs'); installDom();
const { Game } = await load('live/src/game.js');
const { MOUNTS } = await load('live/src/data.js');
const { regionsOf } = await load('live/src/reach.js');

let fails = 0;
const ok = (m) => console.log('  ok  ' + m);
const fail = (m, why) => { fails++; console.log('  FAIL ' + m + (why ? ' - ' + why : '')); };
const msg = (g) => (g.marchMsg && g.marchMsg.text) || '';

globalThis.__riderDom.resetListeners();
const g = new Game(globalThis.__riderDom.canvas); g.loop = () => {}; g.render = () => {};
globalThis.__game = g;
g.newRun(MOUNTS[0], { seed: 1208 });
let n = 0; while (g.state === 'booting' && n++ < 600) g.tickBoot();
g.closeAllModals && g.closeAllModals(); g.cutscene = null; g.movesMade = 600;
const R = regionsOf(g.reach, 'reach');
g.regionId = R[0].id; g.march = null; g.enterMarch(true); g.state = 'march';
const m = g.march;
const town = (m.objects || []).find((o) => o && o.kind === 'town');
if (!town) { fail('0 a town on the first March'); console.log('v1208 errand harness FAIL 1'); process.exit(1); }

// 1. the price is named (the real function t reaches when the folk will not come over)
m.x = town.x; m.y = town.y;
g.offerTownErrand(town);
const key = town.townKey || `${town.x},${town.y}`;
const spot = (m.objects || []).find((o) => o && o.kind === 'commission' && o.errand && o.errand.key === key);
if (!town.errand || town.errand.state !== 'out' || !spot) fail('1 the town names a price and a § stands', msg(g).slice(0, 160));
else ok(`1 ${town.name} names its price: "${town.errand.title}" (${town.errand.kind}) at the § (${spot.x},${spot.y})`);
if (!spot) { console.log('v1208 errand harness FAIL'); process.exit(1); }

// a kind Y answers outright (a toll), funded; the rider stands on the §
spot.errand.kind = 'toll'; town.errand.kind = 'toll'; g.coin = 999; g.essence = 99;
m.x = spot.x; m.y = spot.y; g.pendingTownErrand = null;

// 2. THE BUG: a stray key between stepping on and answering. Before: Y -> "Companions are posted at a Guild Seat".
g.resolveErrandNode(spot);                 // the step-on raises the question
pressKey('Shift'); pressKey('ArrowLeft'); // stray keys (a look about, a nudge) used to clear the question
g.closeAllModals && g.closeAllModals(); g.state = 'march'; m.x = spot.x; m.y = spot.y;
pressKey('y');
const after2 = msg(g);
if (/posted at a Guild Seat/.test(after2)) fail('2 Y on the § after a stray key', after2.slice(0, 120));
else if (town.errand && town.errand.state === 'done' && spot.used) ok('2 Y on the § after a stray key still answers the errand: ' + after2.slice(0, 90));
else fail('2 the errand is done after Y', after2.slice(0, 160) + ' | ' + JSON.stringify(town.errand));

// 3. cold: no question pending at all (a reload, a re-entered March), rider already on the § - Y alone must work
town.errand = { state: 'out', x: spot.x, y: spot.y, title: spot.errand.title, kind: 'toll', key };
spot.used = false; g.pendingTownErrand = null; g.coin = 999; g.essence = 99;
pressKey('y');
if (town.errand.state === 'done' && spot.used) ok('3 Y on the § with no question pending re-asks and answers in one press');
else fail('3 cold Y on the §', msg(g).slice(0, 160));

// 4. the posting key itself never speaks of the Seat on a §
g.pendingTownErrand = null; spot.used = false; town.errand.state = 'out';
g.postCompanion();
if (/posted at a Guild Seat/.test(msg(g))) fail('4 the posting-board line on a §', msg(g).slice(0, 120)); else ok('4 on a § the posting key speaks of the errand: ' + msg(g).slice(0, 80));
g.pendingTownErrand = null; spot.used = true; town.errand.state = 'done';

// 5. t at the town completes the press
g.ascent = g.ascent || {}; g.ascent.swornLords = [{ id: 1208, name: 'Sir Probe' }]; g.ascent.holdings = (g.ascent.holdings && g.ascent.holdings.length) ? g.ascent.holdings : ['probe:hold'];   // the following a rider who was offered an errand already had (v10.87 size gate)
m.x = town.x; m.y = town.y;
pressKey('t');
const line5 = msg(g);
if (/You did what they asked/.test(line5) && !town.errand) ok('5 t at the town: ' + line5.slice(0, 100));
else fail('5 t presses the town after the errand', line5.slice(0, 160) + ` | errand ${JSON.stringify(town.errand)}`);

// 6. a lost §: a SECOND town (the first is now sworn to the house) names a price, its § is removed (a rebuilt March) - t puts it back
let town2 = (m.objects || []).find((o) => o && (o.kind === 'town') && o !== town && !o.errand) || null;
if (!town2) {   // a one-town March: un-swear the first town for the probe (its faction back, no errand) and use it again
  town2 = town; town2.errand = null; town2.faction = town2._probeFaction || town2.faction || { id: 'probe', name: 'the Probe House' };
  town2.sworn = false; town2.owner = null; town2.house = null;
  g.pendingTownErrand = null;
}
let back = null, key2 = null;
if (!town2) fail('6 a second town on the March to probe the lost §');
else {
  m.x = town2.x; m.y = town2.y; g.offerTownErrand(town2);
  key2 = town2.townKey || `${town2.x},${town2.y}`;
  const spot2 = (m.objects || []).find((o) => o && o.kind === 'commission' && o.errand && o.errand.key === key2);
  if (!spot2) fail('6 the second town names a price', msg(g).slice(0, 140));
  else {
    const i2 = m.objects.indexOf(spot2); m.objects.splice(i2, 1);
    pressKey('t');
    back = (m.objects || []).find((o) => o && o.kind === 'commission' && o.errand && o.errand.key === key2 && !o.used) || null;
    if (back) ok(`6 t re-places a lost § at (${back.x},${back.y}) for ${town2.name}`); else fail('6 a lost § is re-placed by t', msg(g).slice(0, 160));
  }
}

// 7. the question clears when the rider leaves the square (no stale prompt follows them down the road)
if (back) {
  m.x = back.x; m.y = back.y; g.pendingTownErrand = null;
  g.resolveErrandNode(back);
  m.x += 1;                                   // one step off the §
  pressKey('Shift');
  g.closeAllModals && g.closeAllModals(); g.state = 'march';
  if (!g.pendingTownErrand) ok('7 off the §, a stray key clears the stale question'); else fail('7 the question follows the rider off the §');
  m.x -= 1;
}

// 8. a tally: a digit pressed cold on the § re-raises the sums; the right digit then completes the errand
if (back) {
  g.pendingTownErrand = null; back.used = false; back.errand.kind = 'tally'; back.errand.seq = 0;
  town2.errand = { state: 'out', x: back.x, y: back.y, title: "check the reeve's tally at the tithe barn", kind: 'tally', key: key2 };
  pressKey('1');
  const asked = !!g.pendingTownErrand && g.pendingTownErrand.kind === 'tally';
  if (!asked) fail('8 a cold digit on a tally § re-raises the sums', msg(g).slice(0, 140));
  else { pressKey(String(g.pendingTownErrand.answer)); if (town2.errand.state === 'done' && back.used) ok('8 the tally: a cold digit re-asks, the right digit completes it'); else fail('8 the right digit completes the tally', msg(g).slice(0, 140)); }
}

console.log(fails ? `v1208 errand harness FAIL ${fails}` : 'v1208 errand harness OK 8');
process.exit(fails ? 1 : 0);
