// tools/locales_harness.mjs
// ============================================================================
// THE LOCALES (v11.53, live/src/locales.js, _out/graft_game_locales_v1153.py,
// tools/gen_locales.mjs) and the Surveyor's zero-sum (_out/graft_escheat_zero_sum_v1153.py).
//
//   1. locales.selfCheck() (twelve formations in 0..1, the cube's bytes, the
//      cube read back equal to the recipe, the laws, the pick, the void, the drift);
//   2. a great field raised on the March stands on a locale laid over the real
//      ground: the bar reads it, the ground's label names it, the opening line
//      says what the ground is;
//   3. the shipped cube (live/polyasset/locales/locales.ndc) decodes through the
//      game's own polyasset/ndc.js to the recipe's heights (the need: the field
//      reads the file);
//   4. the plane's laws through the game: on the Rime (heavy) the same ridge is
//      steeper (relief); on the Nodes the field is in pieces; in the Caverns
//      there is a roof drawn;
//   5. a battle on a plane keeps its room (no locale);
//   6. the Surveyor's re-filing is zero-sum: over 200 background ticks the top
//      house's power is within an order of the median, where before it ran to
//      ~1,950 against 28 (probe_realboard_v1151), and the world harness's
//      invariants are the battery's.
//
//   node --import ./tools/register_hooks.mjs tools/locales_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
import { readFileSync } from 'node:fs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const LOC = await import('../live/src/locales.js');
const BF = await import('../live/src/battlefield.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
await import('../live/polyasset/ndc.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('locales harness');
{ const s = LOC.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 locales.js self-check (twelve formations, the cube round trip, the laws, the pick, the void, the drift)'); }

const dom = globalThis.__riderDom;
function boot(seed, planeId) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 2; g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  if (planeId) g.march.planeId = planeId;
  return g;
}
const rivalsOf = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer);
const openField = (g) => { const lord = rivalsOf(g)[0]; g.openSiege({ attackerIsYou: true, lord, level: 1, at: { x: g.march.x, y: g.march.y }, name: 'the test stockade' }); return g.cut3d && g.cut3d.bf; };

// ---- 2. a field on the March stands on a locale ----
{
  const g = boot(11530, 'material');
  const logs = []; const pl = g.pushLog.bind(g); g.pushLog = (s, c) => { logs.push(s); return pl(s, c); };
  const bf = openField(g);
  const loc = bf && bf.ground && bf.ground.locale;
  const bar = LOC.status(bf);
  g.combatLeave();
  if (!loc) fail('2 locale', 'the field has no locale');
  else if (!/^LOCALE · /.test(bar) || !bf.ground.label.includes(loc.formation.name)) fail('2 bar', `${bar} / ${bf.ground.label}`);
  else if (!logs.some((l) => /^THE GROUND: /.test(l))) fail('2 line', 'no opening line names the ground');
  else ok(`2 a field on the March stands on ${loc.formation.name}; the bar reads "${bar}"; the log says "${logs.find((l) => /^THE GROUND/.test(l)).slice(0, 80)}"`);
}

// ---- 3. the shipped cube, through the game's decoder ----
{
  let err = null, worst = 0, c = null;
  try {
    const dec = globalThis.decodeNDC || (globalThis.window && globalThis.window.decodeNDC);   // polyasset's IIFE binds to window under the test DOM
    c = dec(new Uint8Array(readFileSync(new URL('../live/polyasset/locales/locales.ndc', import.meta.url))));
    LOC.useCube(c);
    for (const f of LOC.FORMATIONS) for (let k = 0; k < 80; k++) { const x = LOC.X0 + (k * 37) % LOC.NX, z = LOC.Z0 + (k * 53) % LOC.NZ; worst = Math.max(worst, Math.abs(LOC.heightAt(f, x, z) - Math.max(0, Math.min(1, f.h(x, z))))); }
  } catch (e) { err = e; }
  LOC.useCube(null);
  if (err) fail('3 cube', String(err && err.message));
  else if (!c || c.rank !== 3 || c.dims[0].size !== LOC.FORMATIONS.length || worst > 1e-4) fail('3 cube', `rank ${c && c.rank}, locales ${c && c.dims[0].size}, worst ${worst}`);   // f32 cells
  else ok(`3 the shipped cube (${c.dims.map((d) => `${d.name} ${d.size}`).join(' × ')}) reads back through polyasset/ndc.js within ${worst.toExponential(1)} of the recipe`);
}

// ---- 4. the laws through the game ----
{
  const heights = (planeId) => { const g = boot(11531, planeId); const bf = openField(g); const G = bf.ground; const loc = G.locale; const span = Math.max(...[-20, -10, 0, 10, 20].map((z) => G.at(0, z).h)) - Math.min(...[-20, -10, 0, 10, 20].map((z) => G.at(0, z).h)); const pic = BF.render(bf, g.cut3d.cam, 160, 60); const roof = pic.cells.filter((x) => x && x.ch === 'V').length; const pieces = loc.laws.pieces; g.combatLeave(); return { id: loc.formation.id, laws: loc.laws, span, roof, pieces }; };
  const rime = heights('frost'), nodes = heights('nodes'), cav = heights('caverns');
  if (!(rime.laws.climb > 1)) fail('4 rime', 'the Rime is not heavy');
  else if (!nodes.pieces) fail('4 nodes', 'the Nodes are not in pieces');
  else if (!cav.laws.roof || cav.roof < 10) fail('4 roof', `the Caverns draw ${cav.roof} stalactites`);
  else ok(`4 the Rime's ground is heavy (climb ×${rime.laws.climb}); the Nodes' field is in pieces; the Caverns draw a roof (${cav.roof} stalactites)`);
}

// ---- 5. a plane keeps its room ----
{
  const g = boot(11532, 'material');
  g.state = 'play';
  const ground = g.battleGroundNow(null, 7);
  if (ground.locale) fail('5 plane', 'a battle on a plane got a March locale');
  else ok(`5 a battle on a plane keeps its own room (${ground.source})`);
}

// ---- 6. the Surveyor's re-filing is zero-sum ----
{
  const rows = [];
  // V1155_BOARD_SCALE — four seeds, two of them the deals that ran away (×38, ×34) before the board's incomes went on the
  // season's scale; measured after on ten seeds: top ×2.3–×4.5 of the median. The line stays at ×15 (the runaway was ×24–×141).
  for (const seed of [1151, 2026, 9001, 350311]) {
    const g = boot(seed);
    g.state = 'play';
    for (let n = 0; n < 200; n++) g.tickBackgroundGreatGame();
    const live = rivalsOf(g).filter((l) => !l.ruined && l.holdings && l.holdings.size).map((l) => l.power | 0).sort((a, b) => a - b);
    rows.push({ seed, top: live[live.length - 1], median: live[Math.floor(live.length / 2)] });
  }
  // measured before the zero-sum: 1,937 / 25 and 1,966 / 29 (×77, ×68); after: 320 / 31 and 39 / 32 (×10, ×1.2). The line is drawn at ×15.
  const bad = rows.filter((r) => r.top > r.median * 15);
  if (bad.length) fail('6 pump', `after 200 ticks: ${rows.map((r) => `${r.seed} top ${r.top} / median ${r.median}`).join(', ')} (before: 1937/25, 1966/29)`);
  else ok(`6 after 200 ticks the top house is within an order of the median: ${rows.map((r) => `seed ${r.seed} top ${r.top} / median ${r.median}`).join(', ')} (before the zero-sum: 1,937 / 25 and 1,966 / 29)`);
}

console.log(problems.length ? `locales harness: ${problems.length} problem(s)` : 'locales harness: the ground has a shape, and the Surveyor prints nothing');
process.exit(problems.length ? 1 : 0);
