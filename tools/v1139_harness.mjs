// v1139 harness — no Total War battle from across the map. Replays Douglas's
// own F8 recording (v11.37, the Material Steppe, the field opened at turn 2
// with the nearest foe 27 tiles away) and proves the column now only meets a
// host it has ridden into. Muted; real Game methods.
//   node --import ./tools/register_hooks.mjs tools/v1139_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import fs from 'node:fs';
const { Game } = await import('../live/src/game.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1139 harness');

const rec = JSON.parse(fs.readFileSync(new URL('../_out/flightrec-douglas-v1137.json', import.meta.url), 'utf8'));
const battle = rec.entries.find((e) => e.reason === 'battle' && e.facts.cause === 'column-cutaway');
const fresh = () => {
  dom.resetListeners();
  const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
  g._restoreRun(JSON.parse(JSON.stringify(battle.state)));
  g.state = 'play'; g.cutscene = null; g.cut = null; g._cutThisFight = false;
  return g;
};
const foesOf = (g) => (g.enemies || []).filter((e) => e && e.hp > 0 && !e.benign);
const nearest = (g) => foesOf(g).reduce((m, e) => Math.min(m, Math.max(Math.abs(e.x - g.player.x), Math.abs(e.y - g.player.y))), Infinity);

// 1. Douglas's recorded moment: two levies in the column, the host 27 away.
{
  const g = fresh();
  if (!(g.muster || []).length) fail('the recording restored no muster'); else ok(`the recording restores: ${g.muster.length} in the muster, nearest foe ${nearest(g)} tiles`);
  for (let t = 0; t < 3; t++) g.endPlayerTurn();
  if (g.state === 'combat-view') fail(`the field still opened with the host ${nearest(g)} tiles away`); else ok('three turns on: no field against a host across the map');
}

// 2. A foe that rides in close does open it (after the arrival grace).
{
  const g = fresh();
  g._planeArrivedTurn = (g.turns | 0) - 10;
  const e = foesOf(g)[0];
  e.x = g.player.x + 5; e.y = g.player.y; g.isFloor = () => true;
  const keep = g.enemyTurn; g.enemyTurn = () => {};   // the foe stays where it is put
  g.endPlayerTurn(); g.enemyTurn = keep;
  if (g.state !== 'combat-view') fail(`a foe 5 tiles away did not open the field (state ${g.state})`); else ok('a foe 5 tiles away opens the field');
}

// 3. Fresh on a plane: 5 tiles is not yet an ambush; 2 tiles is.
for (const [d, should] of [[5, false], [2, true]]) {
  const g = fresh();
  g._planeArrivedTurn = g.turns | 0;
  const e = foesOf(g)[0];
  e.x = g.player.x + d; e.y = g.player.y;
  const keep = g.enemyTurn; g.enemyTurn = () => {};
  g.endPlayerTurn(); g.enemyTurn = keep;
  const opened = g.state === 'combat-view';
  if (opened !== should) fail(`just arrived, a foe ${d} tiles away: opened=${opened}`); else ok(`just arrived, a foe ${d} tiles away: ${should ? 'the field opens' : 'no field yet'}`);
}

if (problems.length) { console.log(`V1139 FAIL (${problems.length})`); process.exit(1); }
console.log('V1139 PASS');
process.exit(0);
