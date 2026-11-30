// ============================================================================
// v11.69 harness — The Garrison Answers (Claude, 2026-10-22).
//
//   0. screens VERSION is 11.69 or later;
//   1. the self-checks of fieldcraft (two companies behind weigh as their sum), siege and battlefield;
//   2. a company's foe is the heaviest it touches, and every foe it touches is kept (V1169_HEAVIEST);
//   3. a company in the press turns to its foe, a small one faster than a great block (V1169_WHEEL);
//   4. besieging the rider under a scarp, the wing that comes round is met inside by a garrison company,
//      unasked (V1169_ANSWER); a click takes the company back;
//   5. the walkers: on fresh Marches the greedy step stalls between towns that a road joins, the routed
//      walk (game.walkStep) arrives every time (V1169_WALK_ROUTE);
//   6. the field shows the mire in mud and a drop's '▼' (V1169_SITE_READ).
//
//   node --import ./tools/register_hooks.mjs tools/v1169_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { generateMarch, moveCost } = await import('../live/src/overworld.js');
const CARAVANS = await import('../live/src/caravans.js');
const SITES = await import('../live/src/sites.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fieldcraft.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.69 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 69))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

// ---- 1. the self-checks ----
{
  const bad = [];
  for (const [name, mod] of [['fieldcraft', FC], ['siege', SIEGE], ['battlefield', BF]]) {
    const out = typeof mod.selfCheck === 'function' ? mod.selfCheck() : ['no selfCheck'];
    if (out && out.length) bad.push(`${name}: ${out.join('; ')}`);
  }
  if (bad.length) fail('1 self', bad.join(' | ')); else ok('1 fieldcraft, siege and battlefield self-checks (two companies behind weigh as their sum)');
}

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
  g.cutscene = null;
  g.movesMade = 600;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
/** The rider holds a town on `siteId`; the other house besieges it. */
function defended(seed, siteId) {
  const g = boot(seed);
  const m = g.march;
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  if (!g.openSiege({ attackerIsYou: false, lord, level: 2, at: { x: m.x, y: m.y }, name: 'the probe town', site: SITES.SITE_BY_ID[siteId] })) return null;
  return { g, bf: g.cut3d.bf, cam: g.cut3d.cam };
}
const step = (bf, dt = 0.05) => { SIEGE.before(bf); BF.advanceTactical(bf, dt); SIEGE.tick(bf, dt); };
const live = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
const leave = (g) => { try { g.closeGreatField(); } catch (_) {} g.cut = null; g.state = 'march'; };

// ---- 2 + 3. the heaviest foe; the wheel ----
{
  const F = defended(11690, 'level');
  if (!F) fail('2 open', 'no field opened');
  else {
    const { g, bf } = F;
    const S = bf.siege;
    const def = (S.defender === 'left' ? bf.left : bf.right).filter(live);
    const atk = (S.attacker === 'left' ? bf.left : bf.right).filter(live);
    // out of the siege's way: the wall is the siege's, the press is the field's — stand them in the open field
    bf.siege = null;
    const D = def[0], big = atk[0], small = atk[1] || atk[0];
    for (const u of bf.units) { u.order = 'hold'; u.targetX = null; u.targetZ = null; u.targetUnit = null; u.ax = 60 + u.i * 9 + (u.side === 'left' ? 0 : 200); u.az = 0; u.inCombat = false; u.combatTarget = null; }
    D.men = D.men0 = D._menPrev = 1455; big.men = big.men0 = big._menPrev = 900; small.men = small.men0 = small._menPrev = 45;   // V1169_HARNESS_FIX
    D.ax = 0; D.az = 0; D.heading = 0;
    big.ax = 0; big.az = 2; small.ax = 0; small.az = -2;   // one in front, one behind
    // loop order puts the small one last or first; the heaviest must win either way
    BF.advanceTactical(bf, 0.05);
    const contacts = (D._contacts || []).length;
    if (D.combatTarget !== big) fail('2 heaviest', `the block's foe is ${D.combatTarget ? `${Math.round(D.combatTarget.men)} men` : 'nobody'}, not the 900 in front`);
    else if (contacts < 2) fail('2 contacts', `the block keeps ${contacts} foe(s) in contact`);
    else ok(`2 a block of 1,455 pressed by 900 in front and 45 behind fights the 900, and keeps both as contacts (${contacts})`);
    // the wheel: a company of 100 and one of 1,600, each struck from the side, two seconds
    const turned = (men) => {
      for (const u of bf.units) { u.ax = 300 + u.i * 9 + (u.side === 'left' ? 0 : 200); u.az = 50; u.inCombat = false; u.combatTarget = null; u._contacts = null; }
      // V1169_HARNESS_FIX — a head-count set by hand is not a loss: _menPrev follows it, and nobody is broken
      D.men = D.men0 = D._menPrev = men; D.ax = 0; D.az = 0; D.heading = 0; D.morale = 1; D.broken = false;
      big.men = big.men0 = big._menPrev = 600; big.ax = 2.4; big.az = 0; big.heading = -Math.PI / 2; big.morale = 1; big.broken = false;
      let t = 0;
      while (t < 2) { BF.advanceTactical(bf, 0.05); t += 0.05; big.ax = D.ax + 2.4; big.az = D.az; }
      return D.heading;
    };
    const hSmall = turned(100), hBig = turned(1600);
    const want = Math.PI / 2;
    if (!(hSmall > 0 && hBig > 0)) fail('3 wheel', `struck from the side the companies turned ${hSmall.toFixed(2)} and ${hBig.toFixed(2)} radians`);
    else if (!(hSmall > hBig * 1.5)) fail('3 wheel', `a company of 100 turned ${hSmall.toFixed(2)} radians in 2s, one of 1,600 ${hBig.toFixed(2)}`);
    else ok(`3 struck from the side, in two seconds a company of 100 turned ${(hSmall / want * 90).toFixed(0)}° toward its foe, a block of 1,600 ${(hBig / want * 90).toFixed(0)}°`);
    leave(g);
  }
}

// ---- 4. the garrison answers ----
{
  const F = defended(11680, 'scarp');
  if (!F) fail('4 open', 'the defended siege did not open');
  else {
    const { g, bf } = F;
    const S = bf.siege;
    const atk = S.attacker === 'left' ? bf.left : bf.right, def = S.defender === 'left' ? bf.left : bf.right;
    let wing = null, inAt = null, metAt = null, answerer = null, t = 0;
    for (let k = 0; k < 1800 && !bf.resolved; k++) {
      step(bf); t += 0.05;
      if (!wing) wing = atk.find((u) => u._goRound) || null;
      if (wing && wing._sideIn && inAt == null) inAt = t;
      if (wing && inAt != null && metAt == null) {
        answerer = def.find((u) => u._answering && u._answering.i === wing.i) || null;
        if (answerer) metAt = t;
      }
      if (metAt != null && t > metAt + 1) break;
    }
    const said = S.lines.some((l) => /garrison turns a company|garrison turns to meet/.test(l));
    if (!wing) fail('4 wing', 'no company of the besiegers went round');
    else if (inAt == null) fail('4 in', 'the wing never came in behind the wall');
    else if (!answerer) fail('4 answer', `the wing came in at ${inAt.toFixed(1)}s and no garrison company turned to it`);
    else if (!(answerer.order === 'attack' && answerer.targetUnit === wing)) fail('4 order', `the answering company's order is ${answerer.order}`);
    else if (!said) fail('4 log', 'the siege log never said the garrison turned');
    else {
      // a click takes the company back
      BF.orderHalt(bf, [answerer]);
      BF.orderMove(bf, [answerer], answerer.ax, answerer.az);
      step(bf);
      if (answerer._answering) fail('4 click', 'a clicked company was still answering');
      else ok(`4 the wing came round the scarp and in at ${inAt.toFixed(1)}s; a garrison company of ${Math.round(answerer.men)} turned to it at ${metAt.toFixed(1)}s, unasked; a click took it back`);
    }
    leave(g);
  }
}

// ---- 5. the walkers ----
{
  const g = boot(11691);
  let pairs = 0, stalls = 0, routedIn = 0, routedFail = 0;
  for (const seed of [1, 7, 42, 9001, 350311, 11670]) {
    let h = seed >>> 0;
    const rng = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    for (let d = 1; d <= 3; d++) {
      const m = generateMarch(rng, d, null, null);
      g.march = m;
      const okG = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && moveCost(m, x, y) != null;
      const towns = m.objects.filter((o) => o && (o.kind === 'town' || o.kind === 'city'));
      // V1169_HARNESS_FIX — a fresh March holds about one town: every other object on standing ground walks to it
      const from = m.objects.filter((o) => o && o.kind !== 'town' && o.kind !== 'city' && okG(o.x, o.y));
      for (const b of towns) for (const a of from) {
        const road = CARAVANS.routeOn(m.w, m.h, okG, a.x, a.y, b.x, b.y);
        if (!road) continue;
        pairs++;
        const limit = road.length * 3 + 6;
        let p = { x: a.x, y: a.y }, n = 0;
        while ((p.x !== b.x || p.y !== b.y) && n++ < limit) { const s = CARAVANS.stepToward(p.x, p.y, b.x, b.y, okG); if (!s) break; p = s; }
        if (p.x !== b.x || p.y !== b.y) stalls++;
        p = { x: a.x, y: a.y }; n = 0;
        while ((p.x !== b.x || p.y !== b.y) && n++ < limit) { const s = g.walkStep(p, b.x, b.y, okG); if (!s) break; p = s; }
        if (p.x === b.x && p.y === b.y) routedIn++; else routedFail++;
      }
    }
  }
  if (!pairs) fail('5 pairs', 'no object joined to a town by a road on eighteen Marches');
  else if (routedFail) fail('5 routed', `the routed walk failed ${routedFail} of ${pairs} walks to a town`);
  else ok(`5 on 18 fresh Marches, walking from each place to a town a road joins it to, the greedy step stalled on ${stalls} of ${pairs} walks; the routed walk arrived on all ${routedIn}`);
}

// ---- 6. the mire and the drop on the field ----
{
  const shows = (siteId) => {
    const F = defended(11680, siteId);
    if (!F) return null;
    const { g, bf, cam } = F;
    const { cells } = BF.render(bf, cam, 160, 60);   // V1169_RENDER_CELLS
    let mud = 0, drop = 0;
    for (const c of cells) {
      if (!c) continue;
      if (c.ch === '▼') drop++;
      const mm = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(c.ink || '');
      if (mm && c.ch !== '▼') { const [r, gg, b] = [+mm[1], +mm[2], +mm[3]]; if (r > gg && gg > b * 1.4 && r >= 60) mud++; }
    }
    leave(g);
    return { mud, drop };
  };
  const mere = shows('mere'), spur = shows('spur'), level = shows('level');
  if (!mere || !spur || !level) fail('6 open', 'a field did not open');
  else if (!(mere.mud > level.mud + 20)) fail('6 mire', `the mere drew ${mere.mud} mud cells, open ground ${level.mud}`);
  else if (!(spur.drop > 0) || level.drop) fail('6 drop', `the spur drew ${spur.drop} '▼', open ground ${level.drop}`);
  else ok(`6 at the field's own camera the mere draws ${mere.mud} cells of mud (open ground ${level.mud}); the spur's drops draw ${spur.drop} '▼' (open ground none)`);
}

console.log(problems.length ? `v11.69 harness: ${problems.length} problem(s)` : 'v11.69 harness: the garrison answers, the press turns to its weight, and every walker keeps to its road');
process.exit(problems.length ? 1 : 0);
