// ============================================================================
// ONE WAGE HARNESS — v11.07. One ladder for everybody paid (Douglas,
// 2026-10-18: "yes" to the two wage ladders, open since v10.20).
//
//   1. a hire's rung and a companion's rank of the same height cost the same,
//      from rung 0 to 9, because both read parley.ladderWage;
//   2. the ladder is the C muster's (1 2 4 6 10 15 24, then half again), and
//      it still rises with rank;
//   3. an agreed wage is what was agreed;
//   4. the bill the strip shows is the bill payday charges, in a real game.
//
//   node --import ./tools/register_hooks.mjs tools/onewage_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const PARLEY = await import('../live/src/parley.js');
const COMP = await import('../live/src/companions.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('one wage harness');

{
  const hires = [], comps = [];
  for (let r = 0; r < 10; r++) { hires.push(PARLEY.wageOf({ rung: r })); comps.push(COMP.wageOf(r)); }
  if (hires.join() !== comps.join()) fail('1 one', `hires ${hires.join(' ')} · companions ${comps.join(' ')}`);
  else ok(`1 a hire and a companion of the same height cost the same: ${hires.join(' ')}`);
  const c = PARLEY.WAGE_LADDER.join(' ');
  if (hires.slice(0, 7).join(' ') !== c) fail('2 ladder', `the ladder is not the C's (${c})`);
  else if (hires.some((w, i) => i && w < hires[i - 1])) fail('2 rises', 'the wage falls with rank');
  else ok(`2 the ladder is the C muster's (${c}), and it rises with rank`);
  if (COMP.wageFor({ rung: 2, wage: 9 }) !== 9 || PARLEY.wageOf({ rung: 2, wage: 9 }) !== 9) fail('3 agreed', 'an agreed wage was not kept');
  else ok('3 an agreed wage is what was agreed');
}

{
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = 11071;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const shown = COMP.wageBill(g.party, g.muster) | 0;
  // the bill as payday reads it: the one wage per living companion, and per
  // man of the muster (wageBill's own rule), each priced by the one ladder
  const charged = (g.party || []).filter((c) => c && c.alive !== false).reduce((n, c) => n + COMP.wageFor(c), 0)
    + (g.muster || []).reduce((n, c) => n + COMP.wageFor(c), 0);
  const byLadder = (g.party || []).filter((c) => c && c.alive !== false && c.wage == null)
    .every((c) => COMP.wageFor(c) === PARLEY.ladderWage(COMP.rankOfAny ? COMP.rankOfAny(c) : 0));
  if (shown !== charged) fail('4 bill', `the strip shows ${shown}, the company's one wages sum to ${charged}`);
  else if (!byLadder) fail('4 ladder', 'a companion with no agreed wage was not priced by the one ladder');
  else ok(`4 a company of ${(g.party || []).length + (g.muster || []).length}: the strip shows ${shown} a season, every head priced by the one ladder`);
}

console.log(problems.length ? `one wage: ${problems.length} problem(s)` : 'one wage: all ok');
process.exit(problems.length ? 1 : 0);
