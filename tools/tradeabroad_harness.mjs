// ============================================================================
// TRADE ABROAD HARNESS — v11.09. A house trades whether or not you ride its
// March (Douglas, 2026-10-18: "yes" to rival caravans beyond the March you
// are riding).
//
//   1. over 24 seasons, houses with ground send trade trains abroad, one on
//      the road at a time each, and a house raising a work sends none;
//   2. abroad they meet the house-on-house raid (raidAbroad) and arrive
//      through caravanArrives, which pays the chest its half;
//   3. what it does to the board's money, measured: chests with and without.
//
//   node --import ./tools/register_hooks.mjs tools/tradeabroad_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('trade abroad harness');

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  return g;
}

// the season's own two calls, as the season hook makes them (game.js v9.72 / v11.09)
function seasons(g, n, withTrade) {
  let sent = 0, arrived = 0, raided = 0;
  const seen = new Set();
  const arrive0 = g.caravanArrives.bind(g);
  g.caravanArrives = (c) => { if (c && c.purpose === 'trade' && c.march === 'abroad') arrived++; return arrive0(c); };
  for (let s = 1; s <= n; s++) {
    g._season = s;
    g.travelAbroad(30);
    g.rivalStoneAbroad(s);
    if (withTrade) g.rivalTradeAbroad(s);
    for (const c of g.caravans || []) {
      if (c && c.purpose === 'trade' && c.march === 'abroad' && !seen.has(c.id)) { seen.add(c.id); sent++; }
      if (c && c.raided && c.gone && c.purpose === 'trade') raided++;
    }
  }
  g.caravanArrives = arrive0;
  return { sent, arrived, raided };
}

const chests = (g) => (g.greatGame.lords || []).filter((l) => l && !l.isPlayer).reduce((n, l) => n + (l.chest | 0), 0);

{
  const g = boot(11091);
  const lords = (g.greatGame.lords || []).filter((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  const c0 = chests(g);
  const r = seasons(g, 24, true);
  const c1 = chests(g);
  const twoAtOnce = lords.some((l) => (g.caravans || []).filter((c) => c && !c.gone && c.owner === l.id && c.purpose === 'trade' && c.march === 'abroad').length > 1);
  if (!(r.sent > lords.length)) fail('1 sent', `${r.sent} trade trains in 24 seasons for ${lords.length} houses`);
  else if (twoAtOnce) fail('1 one', 'a house had two trade trains on the road abroad at once');
  else ok(`1 ${lords.length} houses with ground sent ${r.sent} trade trains abroad in 24 seasons, one on the road at a time each`);
  if (!(r.arrived > 0)) fail('2 arrive', 'no trade train arrived');
  else ok(`2 ${r.arrived} arrived through caravanArrives and paid their chests`);

  const g2 = boot(11091);
  const d0 = chests(g2);
  seasons(g2, 24, false);
  const d1 = chests(g2);
  const gain = (c1 - c0) - (d1 - d0);
  const perHouseSeason = gain / Math.max(1, lords.length) / 24;
  if (!(gain > 0)) fail('3 money', `the trains abroad moved the board's chests by ${gain}`);
  else ok(`3 the board's chests gain ${gain} over 24 seasons from trade abroad, about ${perHouseSeason.toFixed(1)} coin a house a season`);

  const busy = lords.find((l) => g.activeWork && g.activeWork(l.id));
  if (busy) {
    const has = (g.caravans || []).some((c) => c && c.owner === busy.id && c.purpose === 'trade' && c.march === 'abroad' && !c.gone);
    if (has) fail('1 work', `${busy.name} is raising a work and sent a trade train too`);
    else ok(`1 ${busy.name}, raising a work, sends stone, not trade`);
  }
}

console.log(problems.length ? `trade abroad: ${problems.length} problem(s)` : 'trade abroad: all ok');
process.exit(problems.length ? 1 : 0);
