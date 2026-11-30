// tools/v1226_harness.mjs - 12.26 (Claude Fable 5.2) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1226_harness.mjs
// V1226_SIEGE_WITS (siege.js) - the besiegers' wits, and the wall geometry that had been red since 12.11
//  1. A SPENT CLICK NOTICES THE BREACH: the player's company, clicked to the wall and holding there, takes a breach that opens near it,
//     goes in, and goes at a defender inside; with the knob off (12.25) it stands outside to the end
//  2. BESIDE A CLOSED FORT THERE IS GROUND, AND A SIDE WALL'S BREACH IS A WAY IN: a company of the field's own, held at the front of a
//     boxed fort with only a side return breached, walks round the corner and in by it; waysIn lists it; with the knob off it never does
//  3. THE FORT'S OWN GEOMETRY: SIEGE.insideWalls agrees with the fight on a shaped fort - no company flagged outside is ever inside
//     the walls in a whole storm; a defender walking forward behind its own front wall keeps its flag
import fs from 'node:fs';
import { installDom } from './domstub.mjs';
installDom();
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1226 harness');
const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
const FLAT = { source: 'test', label: 'test', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
const field = (nLeft, nRight, seed = 9001) => { const bf = BF.makeField({ kind: 'host', scale: 'company', left: foot(nLeft), right: foot(nRight, 160) }, seed, FLAT); bf.autoAdvance = true; bf.g.attrition = true; return bf; };
const step = (bf) => { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); };
const noEngines = { ram: 0, ladders: 0, tower: 0, onager: 0 };
/** Park the garrison where it stands (a gate that measures the besiegers must not be confounded by a sally: the 12.22 lesson). */
const park = (bf) => { for (const d of bf.right) { if (d._parkX == null) { d._parkX = d.ax; d._parkZ = d.az; } d.ax = d._parkX; d.az = d._parkZ; d.vx = d.ax; d.vz = d.az; d.order = 'hold'; } };

// 1
{
  const run = (wits) => {
    SIEGE.setWits(wits);
    try {
      const bf = field(2, 2);
      const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: noEngines, kind: K('castrum'), limit: 300 });
      const u = bf.left[0], other = bf.left[1];
      other.ax = -40; other.az = -30; other.order = 'hold'; other._playerOrder = true;   // out of it
      const seg = S.segs.find((q) => !q.gate && (q.x0 + q.x1) / 2 > 6) || S.segs[S.segs.length - 1];
      const standX = (seg.x0 + seg.x1) / 2 - 7;                                           // by the wall, 7 along from the course that will fall
      u.ax = standX; u.az = S.s * (SIEGE.wallAt(S, standX) - SIEGE.FACE - 1); u.vx = u.ax; u.vz = u.az;
      BF.orderMove(bf, [u], standX, S.s * (SIEGE.wallAt(S, standX) - SIEGE.FACE));        // the player's click: to the wall
      let t = 0, breachedAt = null, inAt = null, target = null;
      while (t < 60 && !bf.resolved) {
        step(bf); park(bf); t += 0.05;
        if (breachedAt == null && t > 4) { seg.breached = true; seg.hp = 0; breachedAt = t; }
        if (inAt == null && u._sideIn) inAt = t;
        if (inAt != null && u.order === 'attack' && u.targetUnit) { target = u.targetUnit; break; }
        if (inAt != null && t > inAt + 6) break;
      }
      return { clicked: !!u._playerOrder, breachedAt, inAt, wentFor: target ? { side: target.side, inside: !!target._sideIn } : null, order: u.order, x: u.ax, u: S.s * u.az };
    } finally { SIEGE.setWits(true); }
  };
  const on = run(true), off = run(false);
  if (on.clicked && on.inAt != null && on.wentFor && on.wentFor.side === 'right' && on.wentFor.inside && off.inAt == null)
    ok(`1 a spent click notices the breach: the player's company, clicked to the wall and holding 7 units from a course, sees it fall at ${on.breachedAt.toFixed(0)} s, is inside at ${on.inAt.toFixed(1)} s and goes at a defender inside the walls; with the knob off (12.25) it is still outside at 60 s`);
  else fail('1 spent click', JSON.stringify({ on, off }));
}

// 2
{
  const run = (wits) => {
    SIEGE.setWits(wits);
    try {
      const bf = field(1, 2);
      const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: noEngines, kind: K('castrum'), limit: 300 });
      const u = bf.left[0];
      const ret = (S.returns || []).find((r) => r.side === 'right' && !r.inner) || (S.returns || []).find((r) => r.x > S.X * 0.5);
      if (!ret) return { noReturn: true };
      ret.breached = true; ret.hp = 0;
      const ways = SIEGE.waysIn(S).map((w) => w.key + (w.side ? ':side' : ''));
      const x0 = S.X - 4;
      u.ax = x0; u.az = S.s * (SIEGE.wallAt(S, x0) - SIEGE.FACE); u.vx = u.ax; u.vz = u.az; u.order = 'hold';
      let t = 0, inAt = null, farthest = 0;
      while (t < 90 && !bf.resolved && inAt == null) { step(bf); park(bf); t += 0.05; farthest = Math.max(farthest, Math.abs(u.ax)); if (u._sideIn) inAt = t; }
      return { closed: !!S.enclosure, shaped: !!(S.foot && S.foot.closed), ways, inAt, farthest, X: S.X, at: [u.ax, S.s * u.az] };
    } finally { SIEGE.setWits(true); }
  };
  const on = run(true), off = run(false);
  if (on.closed && on.ways.some((w) => /:side$/.test(w)) && on.inAt != null && on.farthest > on.X && off.inAt == null && !off.ways.some((w) => /:side$/.test(w)))
    ok(`2 beside a closed fort there is ground, and a side wall's breach is a way in: waysIn lists it (${on.ways.join(', ')}); a company held at the front walks out past the corner (x ${on.farthest.toFixed(1)}, the wall's half width ${on.X}) and is inside at ${on.inAt.toFixed(1)} s; with the knob off there is no such way and it never gets in`);
  else fail('2 side way', JSON.stringify({ on, off }));
}

// 3
{
  const rows = [];
  for (const id of ['pukara', 'ringfort', 'concentric']) {
    const bf = field(5, 2);
    const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1, onager: 2 }, kind: K(id), limit: 240 });
    let through = 0, flips = 0, steps = 0, t = 0;
    const wasIn = new Map();
    while (t < 240 && !bf.resolved && !(S.result)) {
      step(bf); t += 0.05; steps++;
      for (const u of bf.units) {
        if (u.withdrawn || !(u.men > 0)) continue;
        if (!u._sideIn && !u._onWall && SIEGE.insideWalls(S, u.ax, u.az) && S.s * u.az > SIEGE.wallAt(S, u.ax) + 0.5 && !SIEGE.passage(S, u.ax)) through++;
        // a defender inside that is suddenly flagged outside while still inside the walls: the flag flipped under it
        if (u.side === S.defender && wasIn.get(u) === true && u._sideIn === false && SIEGE.insideWalls(S, u.ax, u.az) && S.s * u.az > SIEGE.wallAt(S, u.ax) + 0.5) flips++;
        wasIn.set(u, u._sideIn);
      }
    }
    rows.push({ id, shaped: !!(S.foot && S.foot.closed), steps, through, flips });
  }
  if (rows.every((r) => r.through === 0 && r.flips === 0 && r.steps > 200))
    ok(`3 the fort's own geometry, whole storms: ${rows.map((r) => `${r.id} ${r.steps} steps, ${r.through} company-steps inside unbroken stone, ${r.flips} defenders' flags flipped`).join('; ')} (fortress 1i and siege gates 4 and 5, red since 12.11, are green)`);
  else fail('3 geometry', JSON.stringify(rows));
}

// ---- 4. V1226_FLYING_MOUNTS + V1226_HARNESS_EXT ----
{
  const { MOUNTS } = await import('../live/src/data.js');
  const MT = await import('../live/src/mounttraits.js');
  const TACTICS = await import('../live/src/tactics.js');
  const MOAT = await import('../live/src/fortwater.js');
  const BF = await import('../live/src/battlefield.js');
  const FC = await import('../live/src/fieldcraft.js');
  const sc = MT.selfCheck();
  const flyers = MOUNTS.filter((m) => m.flight).length;
  const hovers = MOUNTS.filter((m) => m.hover).length;
  const roleOk = TACTICS.unitRole({ mountId: 'griffon', fig: {} }) === 'flyer' && TACTICS.unitRole({ mountId: 'courser', fig: { kind: 1, job: 'horse' } }) !== 'flyer';
  const hillG = { source: 't', at: (x, z) => ({ h: Math.max(0, 0.2 + z * 0.08), water: false }) };
  const rocU = { i: 1, side: 'left', mountId: 'roc', ax: 0, az: 0, order: 'attack', fig: { kind: 2 }, g: { relief: 1.7 } };
  const horseU = { i: 2, side: 'left', mountId: 'courser', ax: 0, az: 0, order: 'attack', fig: { kind: 1, job: 'horse' }, g: { relief: 1.7 } };
  const spFly = BF.slopeFactor({ ground: hillG, g: { relief: 1.7 }, seed: 1 }, rocU, 0);
  const spH = BF.slopeFactor({ ground: hillG, g: { relief: 1.7 }, seed: 1 }, horseU, 0);
  const flatG = { source: 't', at: () => ({ h: 0.4, water: false, pace: 0.22, moat: 'wet', moatHarm: 0.03 }) };
  let hurtFly = 0, hurtSkim = 0, hurtHorse = 0;
  const uFly = { mountId: 'griffon', men: 100, men0: 100, ax: 5, az: 5.1 };
  const uSkim = { mountId: 'shallowscob', men: 100, men0: 100, ax: 5, az: 5.1 };
  const uHorse = { mountId: 'courser', men: 100, men0: 100, ax: 5, az: 5.1 };
  MOAT.moatTick({ ground: flatG }, { moat: { wet: true, fluid: 'magma', dug: true }, segs: [], engines: [] }, 1, [uFly, uSkim, uHorse], false, (u, n) => { if (u === uFly) hurtFly += n; if (u === uSkim) hurtSkim += n; if (u === uHorse) hurtHorse += n; }, () => {});
  const defFoot = { side: 'right', men: 100, men0: 100, fatigue: 0, ax: 0, az: 1, heading: Math.PI, clashTimer: 2, g: { file: 0.5 }, fig: { kind: 0, name: 'foot' } };
  const atkGriff = { side: 'left', mountId: 'griffon', men: 100, men0: 100, fatigue: 0, order: 'attack', speedShown: 4.5, ax: 0, az: 0, heading: 0, clashTimer: 2, fig: {} };
  const atkHorse = { side: 'left', mountId: 'courser', men: 100, men0: 100, fatigue: 0, order: 'attack', speedShown: 4.5, ax: 0, az: 0, heading: 0, clashTimer: 2, fig: { kind: 1, job: 'horse' } };
  const mBf = { ground: hillG, g: { relief: 1.0 } };
  const mfGriff = FC.meleeFactor(mBf, atkGriff, defFoot), mfHorse = FC.meleeFactor(mBf, atkHorse, defFoot);
  const bow = { side: 'right', fig: { kind: 4, ranged: true, name: 'archers' } };
  const antiAir = MT.flyerCounterMultiplier(bow, atkGriff, false);
  // V1227_DRAKES_WALK: Douglas 2026-11-15 unstamped 7 drakes/wyrms + marque manticore so 16 MOUNTS fly.
  if (!sc.length && flyers >= 15 && hovers >= 3 && roleOk && spFly >= 1 && spFly > spH && hurtFly === 0 && hurtSkim === 0 && hurtHorse > 0 && mfGriff > mfHorse && antiAir > 1.1)
    ok(`4 flying mounts (Ask J): ${MOUNTS.length} MOUNTS stamped (${flyers} flight, ${hovers} hover); uphill roc x${spFly.toFixed(2)} vs horse x${spH.toFixed(2)}; magma moat hurt ${hurtFly}/${hurtSkim} vs horse ${hurtHorse.toFixed(1)}; griffon stoop x${mfGriff.toFixed(2)} vs horse x${mfHorse.toFixed(2)}; bow counter x${antiAir.toFixed(2)}`);
  else fail('4 mounts', JSON.stringify({ sc, flyers, hovers, roleOk, spFly, spH, hurtFly, hurtSkim, hurtHorse, mfGriff, mfHorse, antiAir }));
}

// ---- 5. DXF / plancard / minimap scale concord ----
{
  const FORTCRAFT = await import('../live/src/fortcraft.js');
  const PLANCARD = await import('../live/src/plancard.js');
  const MINIMAP = await import('../live/src/fieldminimap.js');
  const SIEGE = await import('../live/src/siege.js');
  const dxf = FORTCRAFT.libraryDXF(FORTCRAFT.FORTIFICATIONS.slice(0, 3));
  const dxfOk = /\nBLOCKS\n/.test(dxf) && (dxf.match(/\nINSERT\n/g) || []).length === 3 && !/[^\x00-\x7f]/.test(dxf);
  const pcSc = PLANCARD.selfCheck(), mmSc = MINIMAP.selfCheck();
  const mkS = (side, i, x, z, men) => ({ side, i, men, men0: men, marks: Math.ceil(men / 5), marks0: Math.ceil(men / 5), frontW: 3, ax: x, az: z, vx: x, vz: z, heading: 0, order: 'hold', fig: { kind: 0, name: 'foot' } });
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mkS('left', 0, 0, -14, 120)], right: [mkS('right', 1, 0, 12, 120)], corpses: [], tacticalTime: 0 };
  bf.units = bf.left.concat(bf.right);
  const S = bf.siege = SIEGE.makeSiege(bf, { level: 2, defender: 'right', planeId: 'material', kind: FORTCRAFT.siegeTraits(FORTCRAFT.byId('hillfort')), engines: { ram: 1, ladders: 1 } });
  const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
  const cam = { x: 0, z: -24, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
  const rep = PLANCARD.paintConcord(ctx, bf, cam, { x: 0, y: 0, w: 132, h: 132 });
  const B = PLANCARD.fortBounds(S, cam);
  MINIMAP.draw(ctx, bf, cam, MINIMAP.layout(800, 600, 24));
  if (dxfOk && !pcSc.length && !mmSc.length && rep && rep.gateAtBottom && rep.drawn >= 8 && B && Math.abs(rep.inkAspect - B.aspect) < 0.35)
    ok(`5 DXF / plancard / minimap concord: DXF blocks+inserts ASCII ok; ${PLANCARD.concordOf(rep, S)}`);
  else fail('5 concord', JSON.stringify({ dxfOk, pcSc, mmSc, rep, B }));
}

// ---- 6. Composite March & planeTown triggering ----
{
  const FOOTC = await import('../live/src/fortcomposite.js');
  const FORTCRAFT = await import('../live/src/fortcraft.js');
  const SIEGE = await import('../live/src/siege.js');
  const fcSc = FOOTC.selfCheck();
  const capSpec = FOOTC.planFor({ capital: true, stage: 6, seed: 1, family: 'material' });
  const foot = capSpec ? FOOTC.compose(capSpec, 24, 8) : null;
  const chk = foot ? FOOTC.audit(foot) : ['no foot']; // V1226_HARNESS_EXT2
  const kind = Object.assign({}, FORTCRAFT.siegeTraits(FORTCRAFT.byId('hillfort')), { composite: capSpec });
  const mkC = (side, i, x, z, men) => ({ side, i, men, men0: men, marks: 10, marks0: 10, ax: x, az: z, vx: x, vz: z, heading: 0, order: 'hold', fig: { kind: 0 } });
  const bf = { seed: 9, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mkC('left', 0, 0, -14, 100)], right: [mkC('right', 1, 0, 12, 100)], corpses: [], tacticalTime: 0 };
  bf.units = bf.left.concat(bf.right);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', kind, engines: { ram: 1, ladders: 1 } });
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const pathMod = await import('node:path');
  const gameSrc = readFileSync(pathMod.default.resolve(pathMod.default.dirname(fileURLToPath(import.meta.url)), '..', 'live/src/game.js'), 'utf8');
  const wired = gameSrc.includes('FOOTC.planFor(') && gameSrc.includes('planeTown') && gameSrc.includes('FOOTC.compose(');
  if (!fcSc.length && capSpec && capSpec.tier === 32 && foot && foot.elements.length === 32 && !chk.length && S.foot && S.foot.composite && S.cardLines && S.cardLines.length && wired)
    ok(`6 composite March & planeTown: 32-element capital composite valid, S.cardLines=${S.cardLines.length}, game.js wired (${FOOTC.SYMBOL_NAME[4]})`);
  else fail('6 composite', JSON.stringify({ fcSc, tier: capSpec && capSpec.tier, els: foot && foot.elements && foot.elements.length, chk, wired, cardLines: S.cardLines }));
}

console.log(bad ? `v1226 FAILED ${bad} / OK ${okN}` : `v1226 OK ${okN}`);
process.exit(bad ? 1 : 0);
