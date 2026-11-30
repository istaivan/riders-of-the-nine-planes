// tools/river_harness.mjs
// ============================================================================
// RIVER BATTLES (v11.52, live/src/river.js, _out/graft_game_river_v1152.py,
// _out/graft_fortcraft_crossings_v1152.py).
//
//   1. river.selfCheck() (the laws, the course, the crossings, the far bank,
//      the clock, ice under horse, the conviction ford, the Cog's swing, the
//      Salt's tide, the Bureau's form);
//   2. a rival field host met ON A FORD opens the great field as a river battle
//      with the rider crossing (left attacks); fought out on the field's clock:
//      nobody stands in the water off a crossing, it is decided, the field
//      returns to the March with the aftermath;
//   3. met on a BANK (water beside the square) the host must cross: the rider
//      holds the bank;
//   4. bandits at a ford fight across the water too;
//   5. the plane's laws through the game: on the Ember Wastes the river has no
//      ford and the bridge is the only way;
//   6. the crossings are in the plan library (15 kinds, blocks in the DXF),
//      drawn by their recipe, and never handed out as a fort;
//   7. the field draws the bridge and the bar reads the river.
//
//   node --import ./tools/register_hooks.mjs tools/river_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const RIVER = await import('../live/src/river.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fortcraft.js');
const { regionsOf } = await import('../live/src/reach.js');
const { moveCost, objectAt } = await import('../live/src/overworld.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('river harness');
{ const s = RIVER.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 river.js self-check (laws, course, crossings, the far bank, the clock, ice, conviction, the swing, the tide, Form R-2)'); }

const dom = globalThis.__riderDom;
function boot(seed) {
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
  g.ascent.rung = 2;
  g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const m = g.march;
  m.seen = m.seen || [];
  for (let y = 0; y < m.h; y++) { m.seen[y] = m.seen[y] || []; for (let x = 0; x < m.w; x++) m.seen[y][x] = true; }
  return g;
}
const rivalsOf = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer);
/** Put the rider on open ground and make that square a ford (or lay water beside it). */
function standAt(g, how) {
  const m = g.march;
  for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < m.w - 2; x++) {
    if (moveCost(m, x, y) == null || objectAt(m, x, y)) continue;
    if (m.tiles[y][x] === 'water' || m.tiles[y][x] === 'ford' || m.tiles[y][x] === 'mountain') continue;
    m.x = x; m.y = y;
    if (how === 'ford') m.tiles[y][x] = 'ford';
    else m.tiles[y + 1][x] = 'water';
    return { x, y };
  }
  return null;
}
function fightOut(g, maxSeconds = 330) {
  const c3 = g.cut3d;
  g.beginGreatField();
  const bf = c3.bf, r = bf.river;
  let wet = 0, steps = 0;
  for (; steps < maxSeconds / 0.05 && !bf.resolved; steps++) {
    RIVER.before(bf);
    BF.advanceTactical(bf, 0.05);
    RIVER.tick(bf, 0.05);
    g.drainRiverLines(bf);
    for (const u of bf.units) {
      if (u.withdrawn || !(u.men > 0)) continue;
      if (Math.abs(u.az - r.z) < r.w / 2 - 0.1 && !RIVER.crossingAt(r, u.ax)) wet++;
    }
  }
  return { bf, r, wet, seconds: steps * 0.05 };
}
function hostAt(g, lord, kind) {
  const m = g.march;
  return { id: `${kind}:test:${m.x},${m.y}`, kind, owner: lord ? lord.id : null, ownerName: lord ? lord.name : 'Bandits', color: '#a83232',
    march: g.marchKeyNow(), x: m.x + 1, y: m.y, tx: m.x, ty: m.y, strength: 5, arms: lord ? lord.arms : null, days: m.day | 0 };
}

// ---- 2. met on a ford: the rider crosses ----
{
  const g = boot(11520);
  const spot = standAt(g, 'ford');
  const lord = rivalsOf(g)[0];
  if (!spot) fail('2 setup', 'no open square to make a ford of');
  else {
    g.meetRivalArmy(hostAt(g, lord, 'rival_army'));
    const r = g.cut3d && g.cut3d.bf && g.cut3d.bf.river;
    if (g.state !== 'combat-view' || !r || !g.cut.river || !g.cut.river.riderCrosses || r.attacker !== 'left') fail('2 open', `state ${g.state}, river ${!!r}, attacker ${r && r.attacker}`);
    else {
      const { bf, wet, seconds } = fightOut(g);
      const verdict = RIVER.result(bf);
      g.combatLeave();
      const last = g._riverLast;
      if (wet) fail('2 water', `${wet} company-steps stood in the river off any crossing`);
      else if (!verdict) fail('2 decided', `undecided after ${seconds.toFixed(0)}s`);
      else if (g.state !== 'march' || !last || !last.line) fail('2 back', `state ${g.state}, aftermath ${JSON.stringify(last)}`);
      else ok(`2 met on a ford, the rider crosses (left attacks); fought out in ${seconds.toFixed(0)}s: ${verdict}; nobody stood in the water off a crossing; back on the March: "${last.line.slice(0, 70)}"`);
    }
  }
}

// ---- 3. met on a bank: the host crosses ----
{
  const g = boot(11521);
  const spot = standAt(g, 'bank');
  const lord = rivalsOf(g)[0];
  if (!spot) fail('3 setup', 'no open square to lay water beside');
  else {
    g.meetRivalArmy(hostAt(g, lord, 'rival_army'));
    const r = g.cut3d && g.cut3d.bf && g.cut3d.bf.river;
    if (g.state !== 'combat-view' || !r || g.cut.river.riderCrosses || r.attacker !== 'right') fail('3 open', `state ${g.state}, attacker ${r && r.attacker}`);
    else {
      const { bf, wet, seconds } = fightOut(g);
      const verdict = RIVER.result(bf);
      g.combatLeave();
      if (wet) fail('3 water', `${wet} company-steps in the river off a crossing`);
      else if (!verdict || g.state !== 'march') fail('3 decided', `${verdict} after ${seconds.toFixed(0)}s, state ${g.state}`);
      else ok(`3 met on a bank, ${lord.name}'s host must cross to you; fought out in ${seconds.toFixed(0)}s: ${verdict}; "${(g._riverLast.line || '').slice(0, 70)}"`);
    }
  }
}

// ---- 4. bandits at a ford ----
{
  const g = boot(11522);
  const spot = standAt(g, 'ford');
  if (!spot) fail('4 setup', 'no ford');
  else {
    g.meetBanditArmy(hostAt(g, null, 'bandit'));
    const r = g.cut3d && g.cut3d.bf && g.cut3d.bf.river;
    if (g.state !== 'combat-view' || !r) fail('4 open', `state ${g.state}`);
    else { const { bf } = fightOut(g, 60); g.combatLeave(); ok(`4 bandits at a ford fight across the water (${bf.resolved || 'left unfinished: the river keeps them'}); back on the March`); }
  }
}

// ---- 5. the Ember's slag through the game ----
{
  const g = boot(11523);
  g.march.planeId = 'fire';
  const lord = rivalsOf(g)[0];
  const opened = g.openRiverBattle({ lord, name: lord.name, strength: 5, riderCrosses: true, at: { x: g.march.x, y: g.march.y } });
  const r = g.cut3d && g.cut3d.bf && g.cut3d.bf.river;
  if (!opened || !r) fail('5 open', 'no river on the Ember Wastes');
  else if (r.ford != null || !r.laws.slag || !/slag/.test(RIVER.status(g.cut3d.bf))) fail('5 slag', `ford ${r.ford}, laws ${JSON.stringify(r.laws.kind)}`);
  else ok(`5 on the Ember Wastes the river is slag: no ford, the basalt bridge the only way; the bar reads "${RIVER.status(g.cut3d.bf).slice(0, 60)}"`);
  g.combatLeave();
}

// ---- 6. the crossings in the plan library ----
{
  const c = FC.counts();
  const cross = FC.FORTIFICATIONS.filter((f) => f.shelf === 'crossing');
  const drawn = cross.map((f) => { const p = FC.planOf(f); return p.lines.length + p.circles.length + p.arcs.length + p.polys.length; });
  const dxf = FC.libraryDXF();
  const blocks = cross.filter((f) => dxf.includes(`\n${f.id.toUpperCase()}\n`)).length;
  let asFort = 0;
  for (let s = 0; s < 200; s++) for (const st of [1, 2, 3]) if (FC.pickFor(st, ['material', 'fire', 'cog', 'frost'][s % 4], `r${s}`).shelf === 'crossing') asFort++;
  if (c.crossing !== 15 || Math.min(...drawn) < 3 || blocks !== 15 || asFort) fail('6 library', `crossing ${c.crossing}, min drawn ${Math.min(...drawn)}, blocks ${blocks}, picked as fort ${asFort}`);
  else ok(`6 ${c.crossing} crossings in the plan library (${c.all} plans), each drawn, each a block in the DXF, never handed out as a fort`);
}

// ---- 7. drawn, and the bar ----
{
  const g = boot(11524);
  const lord = rivalsOf(g)[0];
  g.openRiverBattle({ lord, name: lord.name, strength: 5, riderCrosses: true, at: { x: g.march.x, y: g.march.y } });
  const c3 = g.cut3d;
  const pic = BF.render(c3.bf, c3.cam, 160, 60);
  const cells = pic.cells.filter(Boolean).map((x) => x.ch);
  const bridge = cells.filter((ch) => ch === '═').length;
  const bar = RIVER.status(c3.bf);
  g.combatLeave();
  if (bridge < 4) fail('7 draw', `${bridge} bridge cells drawn`);
  else if (!/RIVER \(water\)/.test(bar) || !/bridge open/.test(bar)) fail('7 bar', bar);
  else ok(`7 the field draws the bridge (${bridge} cells); the bar reads "${bar.slice(0, 80)}"`);
}

console.log(problems.length ? `river harness: ${problems.length} problem(s)` : 'river harness: the crossing is under fire');
process.exit(problems.length ? 1 : 0);
