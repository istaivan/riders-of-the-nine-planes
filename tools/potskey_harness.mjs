// ============================================================================
// POTS KEY HARNESS — v11.02. The pots are loosed by a key the player can
// reach: Z on the March, within two of a town the rider does not hold. W on
// the March still rides north. Without the pots, Z only says what it is for.
// A wonder whose last stone comes by camel is announced, and your own pots
// name their key. Keys go through the real keydown path (pressKey), never a
// direct call, because v11.1's harness called looseWildfireNear directly and
// passed while no key in play could reach it.
//
//   node --import ./tools/register_hooks.mjs tools/potskey_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('pots key harness');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11022;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;

// a March with a town on it; the rider stands two squares from it
let m = null, town = null;
for (const r of regionsOf(g.reach, 'reach')) {
  g.regionId = r.id; g.march = null; g.enterMarch(true);
  if (!g.march) continue;
  g.state = 'march';
  town = (g.march.objects || []).find((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));
  if (town) { m = g.march; break; }
}
if (!m) { fail('0 march', 'no March carried a town'); process.exit(1); }
g.render();
const msg = () => String((g.marchMsg && (g.marchMsg.text || g.marchMsg)) || '');

// ---- 1. no pots: Z says what it is for and burns nothing -----------------------
{
  m.x = Math.min(m.w - 1, town.x + 2); m.y = town.y;
  const pop0 = town.population | 0;
  pressKey('z');
  if ((town.population | 0) !== pop0) fail('1 no pots', 'a town burned with no pots standing');
  else if (!/Z looses the pots/.test(msg())) fail('1 say', `Z without the pots said "${msg()}"`);
  else ok('1 without the pots, Z burns nothing and says what it is for');
}

// ---- 2. the pots stand: Z on the March burns the town within two -------------
{
  g.wonders = g.wonders || [];
  g.wonders.push({ id: 'pots-test', name: 'The Green Vault', effect: 'wildfire', holder: 'you', done: true,
    atName: 'your hall', line: 'every naphtha thrower sworn to your house hurls the wildfire, and a town can be burned with it' });
  g.stores = g.stores || {}; g.stores.iron = 10; g.coin = 50;
  if (!(town.population > 0)) town.population = 10;
  const pop0 = town.population | 0;
  m.x = Math.min(m.w - 1, town.x + 2); m.y = town.y;
  pressKey('Z');
  if (!((town.population | 0) < pop0)) fail('2 strike', `Z did not burn ${town.name} (${pop0} -> ${town.population})`);
  else if (g.stores.iron !== 6 || g.coin !== 38) fail('2 cost', `the strike cost iron ${10 - g.stores.iron}, coin ${50 - g.coin}`);
  else ok(`2 Z on the March burns ${town.name}: ${pop0} -> ${town.population}, 4 iron and 12 coin spent`);
  const pop1 = town.population | 0;
  pressKey('z');
  if ((town.population | 0) !== pop1) fail('2 season', 'the pots were loosed twice in one season');
  else ok('2 a second Z the same season burns nothing');
}

// ---- 3. W on the March still rides north, not the pots -------------------------
{
  const y0 = m.y;
  const pop = town.population | 0;
  g.wonders.find((w) => w.id === 'pots-test').loosed = -1;
  pressKey('w');
  if ((town.population | 0) !== pop) fail('3 w', 'W on the March loosed the pots');
  else ok(`3 W on the March does not loose the pots (rider y ${y0} -> ${m.y})`);
}

// ---- 4. the key is named when your pots stand; a camel's last stone is announced ---
{
  const w = { id: 'pots-camel', name: 'The Jar-works', effect: 'wildfire', holder: 'you', done: false, feared: true,
    progress: 2, required: 3, atName: 'Heskford', line: 'every naphtha thrower sworn to your house hurls the wildfire' };
  g.wonders.push(w);
  const n0 = g.log.length;
  const c = { kind: 'caravan', owner: 'you', purpose: 'wonder', wonderId: 'pots-camel', load: null, x: 0, y: 0 };
  {
    try { g.caravanArrives(c); } catch (e) { fail('4 arrive', String(e && e.message)); }
    const said = g.log.slice(n0).join(' | ');
    const stands = (said.match(/stands/g) || []).length;
    if (!w.done) fail('4 done', 'the last stone did not finish the work');
    else if (stands !== 1) fail('4 once', `your camel's last stone said "stands" ${stands} times: "${said.slice(0, 160)}"`);
    else if (!/Z on the March/.test(said)) fail('4 key', 'your pots stood and their key was not named');
    else ok('4 your camel\'s last stone says it stands once, and your pots name Z');
  }
}

// ---- 5. a rival's camel finishing a rival's work is announced -------------------
{
  const lord = ((g.greatGame && g.greatGame.lords) || []).find((l) => l && !l.isPlayer);
  if (!lord) fail('5 lord', 'no rival lord to hold a work');
  else {
    const w = { id: 'rival-camel', name: 'The Pyre-hall', effect: 'wildfire', holder: lord.id, holderName: lord.name,
      done: false, feared: true, progress: 2, required: 3, atName: 'Vael Mire', line: 'x' };
    g.wonders.push(w);
    const n0 = g.log.length;
    try { g.caravanArrives({ kind: 'caravan', owner: lord.id, purpose: 'wonder', wonderId: 'rival-camel', load: null, x: 0, y: 0 }); }
    catch (e) { fail('5 arrive', String(e && e.message)); }
    const said = g.log.slice(n0).join(' | ');
    if (!w.done) fail('5 done', 'the rival\'s last stone did not finish the work');
    else if (!/last stone comes in/.test(said) || !said.includes(lord.name)) fail('5 announce', `a rival's work stood in silence: "${said.slice(0, 120)}"`);
    else if (/Z on the March/.test(said)) fail('5 key', 'a rival\'s pots named your key');
    else ok(`5 a rival's camel finishing ${lord.name}'s work is announced, with no key of yours`);
  }
}

console.log(problems.length ? `pots key: ${problems.length} problem(s)` : 'pots key: all ok');
process.exit(problems.length ? 1 : 0);
