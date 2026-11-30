// ============================================================================
// CAMP MEND HARNESS — v11.02. A night's camp on the March mends, as a tent
// does: SPACE (or the day turning) wakes the rider, the mount, and every
// living member of the party and the muster at full. The dead stay dead,
// and the night still costs its day.
//
//   node --import ./tools/register_hooks.mjs tools/campmend_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('camp mend harness');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11024;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;
g.debugElevate(); g.cutscene = null; g.heraldOffice = null;

const r = regionsOf(g.reach, 'reach')[0];
g.regionId = r.id; g.march = null; g.enterMarch(true); g.state = 'march';
const m = g.march;
if (!m) { fail('0 march', 'no March'); process.exit(1); }

// a whole company sleeps first, and is not told it mended. (It goes first
// because the Unmaking reaches this start square on day 3: a third night here
// is a death, not a test of the mend. Measured, _out/wonder/probe_camp7.mjs.)
{
  const day0w = m.day;
  g.endMarchDay();
  const said = String((g.marchMsg && g.marchMsg.text) || '');
  if (m.day !== day0w + 1 || g.state !== 'march') fail('7 day', `the whole company's night did not turn cleanly (${day0w} -> ${m.day}, ${g.state})`);
  else if (/mends/.test(said)) fail('7 whole', `a whole company was told it mended: "${said}"`);
  else ok('7 a whole company is not told it mended');
}

// the Unmaking eats a column a day from the west (overworld advanceUnmaking);
// the wounded night is made in the east, where a rider outrunning it camps
m.x = m.w - 2;

// wound everybody; one companion is dead
g.player.hp = Math.max(1, Math.floor(g.player.hpMax / 3));
const living = (g.party || []).filter((c) => c && c.alive !== false && c.hpMax > 1);
for (const c of living) c.hp = 1;
const dead = living.length > 1 ? living[living.length - 1] : null;
if (dead) { dead.alive = false; dead.hp = 0; }
if (g.mount && g.mount.hpMax) g.mount.hp = 1;
const day0 = m.day;

pressKey(' ');

{
  if (m.day !== day0 + 1) fail('1 day', `the night did not cost a day (${day0} -> ${m.day})`);
  else ok('1 the night costs its day');
  if (g.player.hp !== g.player.hpMax) fail('2 rider', `the rider woke at ${g.player.hp}/${g.player.hpMax}`);
  else ok(`2 the rider wakes whole (${g.player.hp}/${g.player.hpMax})`);
  const short = living.filter((c) => c !== dead && c.hp !== c.hpMax);
  if (short.length) fail('3 party', `${short.length} of the party woke short: ${short.map((c) => `${c.name} ${c.hp}/${c.hpMax}`).join(', ')}`);
  else ok(`3 ${living.length - (dead ? 1 : 0)} of the party wake whole`);
  if (dead && (dead.alive || dead.hp !== 0)) fail('4 dead', `${dead.name} rose from the dead`);
  else ok('4 the dead stay dead');
  if (g.mount && g.mount.hpMax && g.mount.hp !== g.mount.hpMax) fail('5 mount', `the mount woke at ${g.mount.hp}/${g.mount.hpMax}`);
  else ok('5 the mount wakes whole');
  const said = String((g.marchMsg && g.marchMsg.text) || '');
  if (!/The camp mends you all \(\+\d+ HP\)/.test(said)) fail('6 say', `the night said "${said}"`);
  else ok(`6 the night says so: "${said.slice(0, 90)}"`);
}

console.log(problems.length ? `camp mend: ${problems.length} problem(s)` : 'camp mend: all ok');
process.exit(problems.length ? 1 : 0);
