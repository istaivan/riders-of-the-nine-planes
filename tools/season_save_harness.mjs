// ============================================================================
// SEASON SAVE HARNESS — v11.56. The season count survives a reload.
//
//   1. a run that has passed seasons keeps its count through serialize/restore
//   2. an older save (no seasonNo) takes the count from its calendar day
//   node --import ./tools/register_hooks.mjs tools/season_save_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CALENDAR = await import('../live/src/calendar.js');
const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('season save harness');

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0]);
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}
const saveOf = (g) => g.serializeRun();
const restoreInto = (g, st) => g.deserializeRun(st);

{
  const g = boot(1156);
  g.passDays(CALENDAR.SEASON_DAYS * 3 + 10);
  const before = g._season | 0;
  const st = JSON.parse(JSON.stringify(saveOf(g)));
  const h = boot(1157);
  restoreInto(h, st);
  if (before < 3) fail('1 passed', `three seasons passed and the count is ${before}`);
  else if ((h._season | 0) !== before) fail('1 kept', `saved at season ${before}, restored at ${h._season}`);
  else ok(`1 the count rides the save: ${before} seasons, ${h._season} after the reload (day ${h.calendarDay})`);
  delete st.seasonNo;
  const o = boot(1158);
  restoreInto(o, st);
  const want = CALENDAR.seasonIndex(st.calendarDay | 0);
  if ((o._season | 0) !== want) fail('2 older', `an older save at day ${st.calendarDay} restored season ${o._season}, its calendar says ${want}`);
  else ok(`2 an older save takes the count from its calendar: day ${st.calendarDay} -> season ${o._season}`);
}
console.log(problems.length ? `season save harness: ${problems.length} problem(s)` : 'season save harness: the seasons are counted across a reload');
process.exit(problems.length ? 1 : 0);
