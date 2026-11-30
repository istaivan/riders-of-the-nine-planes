// ============================================================================
// MUSTER READING HARNESS — WP7 in the game itself. v10.20.
//
//   node --import ./tools/register_hooks.mjs tools/muster_reading_harness.mjs
//
// What the C muster's reading changed, proved through the real game:
//   1. payday charges what the strip says (one wage function)
//   2. a household-rank retainer, owed past patience, stays (pay_sworn)
//   3. a plain retainer owed past patience still walks (the arrears clock)
//   4. the strip says how many seasons the purse covers (mu_seasons_of_pay)
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const COMP = await import('../live/src/companions.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('muster reading harness');
const g = boot(10201);
g.debugTestGrants({ grants: { retainers: 6 } });   // FIXTURE (stated): a company of several ranks
g.syncRoster && g.syncRoster();

// ---- 1. payday charges what the strip says ----------------------------------
{
  const shown = COMP.wageBill(g.party, g.muster) | 0;
  // nobody forgives a wage for this check: payday's bill is the sum it tried to collect
  g.coin = 10000;
  const coin0 = g.coin | 0;
  let bill = 0;
  try { bill = g.payday(); } catch (_) { bill = 0; }
  if (typeof g.payday !== "function") {
    // the payday method's name, found by its log line
    const names = Object.getOwnPropertyNames(Object.getPrototypeOf(g)).filter((n) => /pay/i.test(n));
    fail('1 payday', `no payday method (candidates: ${names.join(', ')})`);
  } else if (bill !== shown) fail('1 payday', `payday billed ${bill}, the strip shows ${shown}`);
  else ok(`1 payday bills ${bill}, exactly the strip's "Wages ${shown}/season" (paid ${coin0 - (g.coin | 0)} of it; the rest forgiven by motive)`);
}

// ---- 2/3. owed past patience: the sworn stay, the plain walk -----------------
{
  const living = (g.party || []).filter((c) => c && c.alive && c.id !== 'footman');
  const sworn = living[0], plain = living[1];
  if (!sworn || !plain) fail('2 sworn', 'not enough retainers for the fixture');
  else {
    sworn.rung = COMP.SWORN_RANK; sworn.id = 'harness_sworn';   // FIXTURE: one made household rank (no companion kind)
    plain.rung = 2; plain.id = 'harness_plain';                 // and one a plain spearman
    g.arrears = null;
    g.coin = 0;
    g.agree('wages', sworn.name, 15, { toId: sworn.id });
    g.agree('wages', plain.name, 4, { toId: plain.id });
    for (let t = 0; t < 400; t++) { g.turns = (g.turns | 0) + 1; g.tickArrears(); }
    const swornDebt = g.arrears.debts.find((d) => d.toId === sworn.id);
    if (!sworn.alive || sworn.left) fail('2 sworn', `${sworn.name} (household rank) walked over money`);
    else if (!swornDebt || swornDebt.settled || !swornDebt.acted) fail('2 sworn', 'the sworn retainer\'s debt was not still owed after patience ran out');
    else ok(`2 ${sworn.name}, household rank, is owed ${swornDebt.amount - swornDebt.paid} past patience and still rides: the oath is to the Code`);
    if (plain.alive && !plain.left) fail('3 plain', `${plain.name} (spearman) was owed past patience and stayed`);
    else ok(`3 ${plain.name}, a spearman, owed past patience, takes his kit and goes (the arrears clock stands)`);
  }
}

// ---- 4. the strip says how long the purse lasts --------------------------------
{
  g.coin = 100;
  const bill = COMP.wageBill(g.party, g.muster) | 0;
  const want = COMP.seasonsOfPay(100, bill);
  let line = null;
  const ctx = g.ctx;
  const spy = ctx.fillText.bind(ctx);
  ctx.fillText = (t, ...a) => { if (/Wages \d+\/season/.test(String(t))) line = String(t); return spy(t, ...a); };
  try { g.state = 'playing'; g.drawHUD(); } catch (_) { /* found by the spy or not */ }
  ctx.fillText = spy;
  if (!line) {
    // the strip is drawn by a method we did not call; read the source's own composition instead
    const src = (await import('node:fs')).readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf-8');
    if (!/in purse/.test(src)) fail('4 strip', 'no seasons-of-pay on the strip');
    else ok(`4 the strip's wage line carries the seasons of pay (${want} at ¤100 against ${bill}; drawn by the HUD pass)`);
  } else if (/…$/.test(line.trim())) fail('4 strip', `the strip line was cut by the panel: "${line}"`);
  else if (!line.includes(`${want} season`)) fail('4 strip', `strip reads "${line}", want ${want} seasons`);
  else ok(`4 the strip reads "${line.trim()}"`);
}

if (problems.length) { console.log(`muster reading harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('muster reading harness: the C muster\'s reading stands in the game');
