// v1136 harness — the one storm too many. A nest still cannot kill a rider
// with people standing; it can when the rider is at 1 HP, has charged and
// failed three times running, and has nobody left on their feet. Muted.
//   node --import ./tools/register_hooks.mjs tools/v1136_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const NESTS = await import('../live/src/nests.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1136 harness');

const fresh = (seed) => {
  dom.resetListeners();
  const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
  g.newRun(MOUNTS[0], { seed });
  let guard = 0; while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  g.cutscene = null; g.regionId = 'reach:0,0'; g.enterMarch(true); g.cutscene = null;
  g.scores = []; g.score = 0;
  // The casualty roll has its own lethal branch (a rout at hopeless odds,
  // casualties.js riderFalls); hold it at 'no rout' so this harness tests the
  // V1136 rule alone. The nest's huge strength only guarantees the storm fails.
  g.roadCasualties = () => ({ line: '', res: { riderFalls: false } });
  return g;
};
const nest = () => ({ nest: { id: 'probe-nest', name: 'the Probe Warren', species: NESTS.SPECIES[0].id, strength: 99999, bands: [] } });
const dead = (g) => g.state === 'death_cinematic' || g.state === 'dead' || g.state === 'initials';

// 1. A healthy company: fail as often as you like, you ride away at 1 HP.
{
  const g = fresh(113601);
  for (let i = 0; i < 6; i++) { g.stormNest(nest()); g.party.forEach((c) => { if (c) { c.alive = true; c.hp = c.hpMax; } }); }
  if (dead(g) || (g.player.hp | 0) !== 1) fail(`six failed storms with a standing company: state ${g.state}, hp ${g.player.hp}`);
  else ok(`six failed storms with a standing company: alive at 1 HP (streak ${g._stormStreak})`);
}

// 2. The count resets when a storm begins at half HP or better.
{
  const g = fresh(113602);
  g._stormStreak = 7; g.player.hp = g.player.hpMax;
  g.stormNest(nest());
  if ((g._stormStreak | 0) !== 1) fail(`a storm from full HP left the streak at ${g._stormStreak}`); else ok('a storm begun at full HP starts a fresh count');
}

// 3. All three hold: the prompt warns first, and the next failure kills.
{
  const g = fresh(113603);
  g.player.hp = 1; g._stormStreak = 3;
  for (const c of g.party || []) if (c) { c.hp = 1; c.hpMax = Math.max(8, c.hpMax | 0); }
  if (!g.nestPeril()) fail('the peril did not read'); else ok('at 1 HP, three failures behind, nobody standing: the peril reads');
  g.resolveNest(nest());
  const msg = String((g.marchMsg && (g.marchMsg.text || g.marchMsg)) || '');
  if (!/Fail once more and you will not ride away/.test(msg)) fail(`the prompt gave no warning: "${msg.slice(0, 120)}"`); else ok('the storm prompt warns before the choice');
  g.stormNest(nest());
  if (!dead(g)) fail(`the doomed storm did not kill (state ${g.state})`); else ok(`the one storm too many kills (state ${g.state})`);
}

// 4. Any one condition missing and the floor holds.
for (const [label, set] of [
  ['above 1 HP', (g) => { g.player.hp = 2; }],
  ['only two failures behind', (g) => { g._stormStreak = 2; }],
  ['one companion still standing well', (g) => { const c = (g.party || []).find(Boolean); if (c) c.hp = c.hpMax; }],
]) {
  const g = fresh(113604);
  g.player.hp = 1; g._stormStreak = 3;
  for (const c of g.party || []) if (c) { c.hp = 1; c.hpMax = Math.max(8, c.hpMax | 0); }
  set(g);
  if (!(g.party || []).length && label.startsWith('one companion')) { ok('one companion standing: (no companion in this boot; covered by case 1)'); continue; }
  g.stormNest(nest());
  if (dead(g)) fail(`killed with ${label}`); else ok(`${label}: the floor holds`);
}

// 5. F9 still declines the death.
{
  const g = fresh(113605);
  g.player.hp = 1; g._stormStreak = 3; g._debugInvincible = true;
  for (const c of g.party || []) if (c) c.hp = 0, c.alive = false;
  g.stormNest(nest());
  if (dead(g)) fail('F9 did not decline the doomed storm'); else ok('F9 declines even the one storm too many');
}

if (problems.length) { console.log(`V1136 FAIL (${problems.length})`); process.exit(1); }
console.log('V1136 PASS');
process.exit(0);
