// ============================================================================
// RELIC RACE HARNESS — D''': houses race the rider for March relics. v9.94.
//
//   node --import ./tools/register_hooks.mjs tools/relic_race_harness.mjs
//
// A March relic used to wait for the rider forever. Now the nearest rival
// on the road is sent for it when the riders take the road, and the first
// hoof on the tile takes it — theirs through the same `used` flag the
// rider's own taking sets. Win the race or lose the relic.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const RIV = await import('../live/src/rivals.js');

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
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('relic race harness');
const g = boot(9942);
{
  const R = regionsOf(g.reach, 'reach');
  g.regionId = R[0].id; g.march = null; g.enterMarch(true);
  g.state = 'march';
}
const all = RIV.rivalsAll();
if (!all.length) fail('0 riders', 'no rivals on the road on seed 9942');
else if (typeof g.rivalsRaceForRelic !== 'function') fail('0 race', 'game.rivalsRaceForRelic is not a function');
else {
  // A relic two tiles from rider 0, on open ground beside them.
  const r0 = all[0];
  const m = g.march;
  const relic = { kind: 'relic', name: 'Relic', x: Math.min(m.w - 1, r0.x + 2), y: r0.y, relic: 'olive', used: false };
  m.objects.push(relic);
  const lordId = RIV.rivalsHouseId(0);
  const lord = lordId && g.greatGame ? (g.greatGame.lords || []).find((l) => l && l.id === lordId) : null;
  const pow0 = lord ? (lord.power | 0) : 0;

  // ---- 1. the nearest rider is sent for it ----------------------------------
  let sent = null;
  try { sent = g.rivalsRaceForRelic(); } catch (e) { fail('1 send', e.message); }
  // v9.94 checks name the relic: the March may hold relics of its own, so
  // each claim is about THIS relic, not about whether any send happened.
  const forThis = (s) => Array.isArray(s) && s.some((e) => e.x === relic.x && e.y === relic.y);
  if (forThis(sent)) ok(`1 a rider is sent for the relic (${JSON.stringify(sent)})`);
  else fail('1 send', 'nobody was sent for an unclaimed relic with riders on the road');

  // ---- 2. first hoof takes it; the house is the stronger for it -------------
  let steps = 0;
  while (!relic.used && steps++ < 400) { try { g.stepMarchRivals(); } catch (_) { break; } }
  if (!relic.used) fail('2 claim', `the relic still waits after ${steps} rival steps`);
  else if (relic.takenBy == null) fail('2 claim', 'the relic was used but no house is named as taker');
  else if (lord && (lord.power | 0) <= pow0) fail('2 claim', `the taker's house gained nothing (power ${pow0} -> ${lord.power})`);
  else ok(`2 the relic is taken by ${relic.takenBy} in ${steps} steps${lord ? `; house power ${pow0} -> ${lord.power | 0}` : ''}`);

  // ---- 3. a taken relic is not raced for twice -------------------------------
  let again = null;
  try { again = g.rivalsRaceForRelic(); } catch (_) {}
  if (forThis(again) || relic.racer != null && !relic.used) fail('3 once', 'a rider was sent for a relic already taken');
  else ok('3 a taken relic draws no second race');
}

// ---- 4. a house rider's taking makes the house stronger, on the board ------
{
  const R = regionsOf(g.reach, 'reach');
  let found = null;
  for (const reg of R) {
    const holders = g.greatGame ? g.greatGame.roamers().filter((l) => l.holdings.has(reg.id)) : [];
    if (!holders.length) continue;
    g.regionId = reg.id; g.march = null; g.enterMarch(true); g.state = 'march';
    const bound = RIV.rivalsAll().find((r) => RIV.rivalsHouseId(r.i));
    if (bound) { found = bound; break; }
  }
  if (!found && g.greatGame && g.greatGame.roamers().length && R[1]) {
    // FIXTURE: hand the first house a Reach region (stated, not hidden)
    g.greatGame.roamers()[0].holdings.add(R[1].id);
    g.regionId = R[1].id; g.march = null; g.enterMarch(true); g.state = 'march';
    found = RIV.rivalsAll().find((r) => RIV.rivalsHouseId(r.i)) || null;
  }
  if (!found) fail('4 house', 'no region on seed 9942 holds a house rider to race');
  else {
    const m = g.march;
    for (const o of m.objects) if (o && o.kind === 'relic') o.used = true;   // only ours is raced
    const relic = { kind: 'relic', name: 'Relic', x: Math.min(m.w - 1, found.x + 1), y: found.y, relic: 'olive', used: false };
    m.objects.push(relic);
    const lord = (g.greatGame.lords || []).find((l) => l && l.id === RIV.rivalsHouseId(found.i));
    const pow0 = lord.power | 0;
    const logN = g.greatGame.log.length;
    g.rivalsRaceForRelic();
    let steps = 0;
    while (!relic.used && steps++ < 400) { try { g.stepMarchRivals(); } catch (_) { break; } }
    const noted = g.greatGame.log.slice(logN).some((e) => /relic/.test(e.text));
    if (!relic.used) fail('4 house', `the house rider never reached the relic in ${steps} steps`);
    else if ((lord.power | 0) !== pow0 + 2) fail('4 house', `house power ${pow0} -> ${lord.power} (want +2); taken by ${relic.takenBy}`);
    else if (!noted) fail('4 house', 'the board log carries no line for the taking');
    else ok(`4 ${relic.takenBy} takes it in ${steps} steps; power ${pow0} -> ${lord.power | 0}; on the board`);
  }
}

if (problems.length) { console.log(`relic race harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('relic race harness: first hoof takes the relic');
