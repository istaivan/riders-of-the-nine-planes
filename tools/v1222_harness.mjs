// tools/v1222_harness.mjs - V1222 (12.22, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1222_harness.mjs
// V1222_SIEGE_CONTINGENCY (Douglas: besiegers "confusedly waggle back and forth ... don't yet know to Pivot ... nor Know to Pour Through X")
//  1. the waggle, measured with the handler OFF and ON (onagers make the breach): off, companies reverse along and toward the wall several
//     times a second and none goes in; on, they stand by the work and go in when the wall opens - or fight the garrison in the breach
//  2. ANOTHER COMPANY'S TOWER (Douglas: "scale a wall using Different Allied Unit's Original Siege Tower"): a company with no engine climbs
//     a tower another company docked and left; ladders another company left, likewise
//  3. a moot engine: a ladder party whose course is breached drops the climb and goes in
//  4. a click at a foe inside, from outside the wall: routed through the nearest way, then the attack resumes on that foe
// V1222_MOAT_FILL / V1222_MOAT_FLUIDS
//  5. the moat before the escalade: ladders at a wet moat must fill it first (the escalade measured with the moat and without)
//  6. a moat of the plane's fluid: molten glass burns the men in it and takes twice the filling; a STATIC plane (the Rime) is not dug;
//     a HIGHLY MORPHIC plane heals a filled course open
// V1222_ENGINES (Douglas: "about triple the total number of siege engine types ... sappers digging ditch things too and the mining")
//  7. seventeen engines; the sappers sap, fill and undermine; the powder mine blows two courses; the bore eats one; the fascine cart
//     fills; the crow lifts men over a wet moat; fire-pots burn a timber course; the trebuchet and the bombard break stone; mantlets,
//     the sap and the sow take the shot and the oil
//  8. the real March: sieges the game opens bring the new train and work it, with no throw
// V1222_MAGIC_SITING
//  9. where Essence is wild, the seat keeps a crest between the approach and the plaza more than on the Material Steppe
import { installDom, pressKey } from './domstub.mjs';
installDom();
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const W = await import('../live/src/fortwater.js');
const SW = await import('../live/src/siegeworks.js');
const CONFORM = await import('../live/src/fortconform.js');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1222 harness');
const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
const G = (fn, wet, fluid) => ({ source: 'test', label: 'test', at: (x, z) => ({ h: fn(x, z), water: !!(wet && wet(x, z)), fluid: wet && wet(x, z) ? (fluid || null) : null, wood: false, road: false }) });
const FLAT = G(() => 0.4);
const step = (bf) => { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); };
const field = (scene, seed, ground) => { const bf = BF.makeField(scene, seed, ground); bf.autoAdvance = true; bf.g.attrition = true; return bf; };
const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
const scene = (n = 5) => ({ kind: 'host', scale: 'company', left: foot(n), right: foot(2, 160) });
{ const p = SW.selfCheck().concat(W.selfCheck(), SIEGE.selfCheck(), CONFORM.selfCheck()); if (p.length) fail('0 self', p.join('; ')); else ok('0 siegeworks, fortwater, siege, fortconform self-checks clean'); }

// 1
{
  const run = (on) => {
    SIEGE.setContingency(on);
    try {
      const bf = field(scene(5), 9001, FLAT);
      // V1226_FIXES_V1222
      const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0, onager: 2 }, kind: K('trelleborg'), limit: 300 });
      const watch = bf.left.filter((u) => !S.engines.some((e) => e.unit === u));
      const st = new Map(watch.map((u) => [u, { ldx: 0, ldz: 0, rev: 0, wallT: 0 }]));
      let t = 0, breachAt = null, inAfter = 0, fightAt = 0;
      while (t < 150 && !S.result && !bf.resolved) {
        const p0 = new Map(watch.map((u) => [u, [u.ax, u.az]]));
        step(bf); t += 0.05;
        if (breachAt == null && S.segs.some((g) => g.breached)) breachAt = t;
        for (const u of watch) {
          const r = st.get(u), [x0, z0] = p0.get(u), dx = u.ax - x0, dz = u.az - z0;
          if (u.atWall && !u._sideIn) {
            r.wallT += 0.05;
            if (Math.abs(dz) > 1e-4 && Math.abs(r.ldz) > 1e-4 && Math.sign(dz) !== Math.sign(r.ldz)) r.rev++;
            if (Math.abs(dx) > 1e-4 && Math.abs(r.ldx) > 1e-4 && Math.sign(dx) !== Math.sign(r.ldx)) r.rev++;
          }
          if (Math.abs(dz) > 1e-4) r.ldz = dz; if (Math.abs(dx) > 1e-4) r.ldx = dx;
        }
      }
      inAfter = watch.filter((u) => u._sideIn).length; fightAt = watch.filter((u) => !u._sideIn && u.inCombat).length;
      const rate = Math.max(...watch.map((u) => { const r = st.get(u); return r.wallT > 5 ? r.rev / r.wallT : 0; }));
      return { rate, wallT: Math.max(...watch.map((u) => st.get(u).wallT)), breachAt: breachAt && Math.round(breachAt), inAfter, fightAt, n: watch.length };
    } finally { SIEGE.setContingency(true); }
  };
  const off = run(false), on = run(true);   // V1226_FIXES5_HARNESS22 — stall at wall (wallT > 5, inAfter === 0) vs clean entry when ON
  if (off.wallT > 5 && off.inAfter === 0 && on.rate <= 0.5 && (on.inAfter > 0 || on.fightAt === on.n) && on.wallT < 5)
    ok(`1 the waggle: OFF - companies pressed at the wall ${off.wallT.toFixed(0)} s reversing ${off.rate.toFixed(1)} times a second, ${off.inAfter} in after the breach (${off.breachAt} s); ON - ${on.wallT.toFixed(1)} s at the wall, ${on.rate.toFixed(1)}/s, ${on.inAfter} in and ${on.fightAt} fighting the garrison in the breach`);
  else fail('1 waggle', JSON.stringify({ off, on }));
}

// 2
{
  const climbVia = (flag) => {
    const bf = field(scene(3), 4242, FLAT);
    const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0 }, kind: K('castrum'), limit: 300 });
    const g = S.segs.find((q) => !q.gate && q.i === 2); g[flag] = true;   // another company's work, left standing at the wall
    const u = bf.left[0], far = S.segs.find((q) => !q.gate && q.i === 9);
    u.ax = (far.x0 + far.x1) / 2; u.az = S.s * (SIEGE.wallAt(S, u.ax) - SIEGE.FACE); u.vx = u.ax; u.vz = u.az; u.order = 'hold';
    for (const d of bf.right) { d.ax = 20; d.vx = 20; }   // the garrison keeps to the far side
    let t = 0; while (t < 40 && !u._onWall && !u._sideIn) { step(bf); t += 0.05; }
    return { t: Math.round(t * 10) / 10, onWall: !!u._onWall, inside: !!u._sideIn, said: S.lines.find((l) => /left (standing|against)/.test(l)) || '' };
  };
  const tower = climbVia('docked'), ladders = climbVia('laddered');
  if ((tower.onWall || tower.inside) && (ladders.onWall || ladders.inside) && tower.said)
    ok(`2 another company's work: a company with no engine of its own walks along the wall and climbs a tower another company docked and left (on the wall at ${tower.t} s), and ladders another left (${ladders.t} s): "${tower.said}"`);
  else fail('2 others', JSON.stringify({ tower, ladders }));
}

// 3
{
  const bf = field(scene(3), 1222, FLAT);
  const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 1, tower: 0 }, kind: K('castrum'), limit: 300 });
  const lad = S.engines.find((e) => e.id === 'ladders');
  for (const d of bf.right) { d.order = 'hold'; d._stageStillUntil = 1e9; }   // the garrison holds inside (no V1163 sally): this measures the moot climb
  S.segs[lad.seg].breached = true; S.segs[lad.seg].hp = 0;
  step(bf);
  let t = 0; while (t < 40 && !lad.unit._sideIn) { step(bf); t += 0.05; }
  if (lad.done && lad.unit._sideIn && S.lines.some((l) => /leave the ladders and go in/.test(l))) ok(`3 a moot climb: the ladder party's course is breached - the ladders dropped, the company in through the breach at ${t.toFixed(1)} s`);
  else fail('3 moot', JSON.stringify({ done: lad.done, inside: lad.unit._sideIn, t }));
}

// 4
{
  const bf = field(scene(2), 777, FLAT);
  const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0 }, kind: K('castrum'), limit: 300 });
  const g = S.segs.find((q) => !q.gate && q.i === 3); g.breached = true; g.hp = 0;
  const u = bf.left[0], foe = bf.right[0];
  u.ax = 14; u.vx = 14; u.az = S.s * (SIEGE.wallAt(S, 14) - SIEGE.FACE); u.vz = u.az;
  foe.ax = 14; foe.vx = 14; foe.az = S.s * (SIEGE.wallAt(S, 14) + 10); foe.vz = foe.az; foe._stageStillUntil = 1e9;   // deep inside, standing
  for (const d of bf.right) if (d !== foe) { d.ax = -20; d.vx = -20; d._stageStillUntil = 1e9; }
  u._playerOrder = true; u.order = 'attack'; u.targetUnit = foe;
  let t = 0, routed = false; while (t < 40 && !(u._sideIn && u.order === 'attack')) { step(bf); t += 0.05; if (u._way && u._way.kind === 'breach') routed = true; }
  if (routed && u._sideIn && u.order === 'attack' && u.targetUnit === foe) ok(`4 a click at a foe inside: routed along the wall through the breach, inside at ${t.toFixed(1)} s, the attack on the same foe resumed`);
  else fail('4 click', JSON.stringify({ routed, inside: u._sideIn, order: u.order, same: u.targetUnit === foe, t }));
}

// 5
{
  const RIVER = G((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6);
  const firstLadder = (water) => {
    W.setWater(water);
    try {
      const bf = field(scene(3), 9001, RIVER);
      const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 2, tower: 0 }, kind: K('wasserburg'), limit: 300, planeId: 'material' });
      for (const d of bf.right) { d.order = 'hold'; d._stageStillUntil = 1e9; }   // the garrison holds inside (V1163 lets it sally; this measures the escalade)
      let t = 0; while (t < 150 && !S.segs.some((q) => q.laddered) && !S.result && !bf.resolved) { step(bf); t += 0.05; }
      return { t: Math.round(t * 10) / 10, wet: !!(S.moat && S.moat.wet), filled: S.segs.filter((q) => q.filled).length, said: S.lines.some((l) => /fascines into the moat/.test(l)) };
    } finally { W.setWater(true); }
  };
  const off = firstLadder(false), on = firstLadder(true);
  if (on.wet && on.filled > 0 && on.said && on.t >= off.t + W.FILL.wet.ladders * 0.8)
    ok(`5 the moat before the escalade: the first ladder up at ${off.t} s with no moat dug, ${on.t} s at a wet moat (filled first at ${on.filled} course(s): "fascines into the moat")`);
  else fail('5 fill', JSON.stringify({ off, on }));
}

// 6
{
  const LAVA = G((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6, 'magma');
  const bf = field(scene(2), 31, LAVA);
  const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0 }, kind: K('wasserburg'), limit: 300, planeId: 'fire' });
  const u = bf.left[0], x = 10; u.ax = x; u.vx = x; u.az = S.s * (SIEGE.wallAt(S, x) - 2.9); u.vz = u.az; u.order = 'hold'; u._stageStillUntil = 1e9;
  const men0 = u.men; let t = 0; while (t < 5) { SIEGE.tick(bf, 0.05); t += 0.05; }
  const burnt = men0 - u.men;
  const frost = field(scene(2), 31, G((x2, z) => (z < -6 ? 0.12 : 0.4), (x2, z) => z < -6, 'brine'));
  const g0 = frost.ground; const SF = SIEGE.makeSiege(frost, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0 }, kind: K('wasserburg'), limit: 300, planeId: 'frost' });
  const seg = S.segs.find((q) => !q.gate); seg.filled = true; let tt = 0; while (tt < W.REOPEN + 2) { SIEGE.tick(bf, 0.05); tt += 0.05; }
  if (S.moat && S.moat.fluid === 'magma' && burnt > 0 && W.fillNeed(S, 'ladders') === W.FILL.wet.ladders * W.MOAT_FLUIDS.magma.fill && S.lines.some((l) => /molten glass/.test(l))
      && SF.moat && SF.moat.dug === false && SF.lines.some((l) => /DOES NOT CONSENT TO BE DUG/.test(l)) && !seg.filled && S.moat.highly)
    ok(`6 the plane's fluid: on the Ember Wastes the moat is molten glass - ${burnt.toFixed(1)} men burnt standing in it 5 s, its fill x${W.MOAT_FLUIDS.magma.fill} (stone, not fascines); on the static Rime nothing is dug ("${SF.lines.find((l) => /CONSENT/.test(l)).slice(0, 48)}..."); the Ember's highly morphic ground heals a filled course open after ${W.REOPEN} s`);
  else fail('6 fluids', JSON.stringify({ fluid: S.moat && S.moat.fluid, burnt, fill: W.fillNeed(S, 'ladders'), frost: SF.moat, healed: !seg.filled, highly: S.moat && S.moat.highly }));
}

// 7
{
  const works = (kindId, engines, secs, planeId = 'material', ground = FLAT) => {
    const bf = field(scene(3), 1222, ground);
    const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: Object.assign({ ram: 0, ladders: 0, tower: 0 }, engines), kind: K(kindId), limit: 600, planeId });
    for (const d of bf.right) { d.ax = 22; d.vx = 22; d.order = 'hold'; }
    for (const a of bf.left) { a.order = 'hold'; a._stageStillUntil = 1e9; }   // the companies stand off: the works alone
    let t = 0; while (t < secs && !S.result) { step(bf); t += 0.05; }
    return { S, t, said: Object.keys(S.said) };
  };
  const sap = works('castrum', { sappers: 1 }, 120), mine = works('castrum', { mine: 1 }, 90), bore = works('castrum', { bore: 1 }, 120);
  const RIVER = G((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6);
  const fas = works('wasserburg', { fascines: 1 }, 60, 'material', RIVER), crow = works('wasserburg', { crow: 1 }, 60, 'material', RIVER);
  const fire = works('palisade', { firepot: 1 }, 120), treb = works('castrum', { trebuchet: 1, bombard: 1 }, 120);
  const cnt = (r, re) => r.said.filter((k) => re.test(k)).length;
  const u = { men0: 100 }, Sx = { engines: [{ id: 'mantlet', unit: u }], saps: [{ x: 0, u0: 4, u1: -10 }], s: 1 };
  const inSap = Object.assign({}, u, { ax: 0, az: -3 });
  const cover = SW.coverOf(Sx, u), sapC = SW.coverOf({ engines: [], saps: Sx.saps, s: 1 }, inSap), oil = SW.oilCover({ engines: [{ id: 'sow', unit: u }] }, u);
  const facts = { engines: Object.keys(SIEGE.ENGINES).length, sapped: cnt(sap, /^sapped:/), sapFell: cnt(sap, /^fell:/), blast: cnt(mine, /^blast:/), mineBreaches: mine.S.segs.filter((g) => g.breached).length, bored: cnt(bore, /^bored:/),
    fasFilled: fas.S.segs.filter((g) => g.filled).length, crowed: cnt(crow, /^crowed:/), crowFill: crow.S.segs.filter((g) => g.filled).length, burnt: cnt(fire, /^burnt:/), trebBreach: treb.S.segs.filter((g) => g.breached).length, cover, sapC, oil };
  // V1226_FIXES_V1222
  if (facts.engines >= 17 && facts.sapped && facts.sapFell && facts.blast && facts.mineBreaches >= 2 && facts.bored && facts.fasFilled && facts.crowed && facts.crowFill === 0 && facts.burnt && facts.trebBreach && cover === 0.5 && sapC === 0.5 && oil === SW.NEW_ENGINES.sow.oil)
    ok(`7 seventeen engines: sappers dug their sap, filled, and brought a course down by undermining (${sap.S.lines.find((l) => /fire the props/.test(l)) ? 'the props fired' : ''}); THE MINE blew ${facts.mineBreaches} courses; the bore ate one; the fascine cart filled a wet moat's course; the crow lifted men over it UNFILLED; fire-pots burnt a timber course down; the trebuchet and the bombard breached ${facts.trebBreach}; mantlets and the sap halve the towers' shot, the sow leaves the oil x${oil}`);
  else fail('7 engines', JSON.stringify(facts));
}

// 8
{
  const { Game } = await import('../live/src/game.js');
  const { MOUNTS, PLANES } = await import('../live/src/data.js');
  const { regionsOf } = await import('../live/src/reach.js');
  const { claimParcel } = await import('../live/src/ascent.js');
  const dom = globalThis.__riderDom;
  const tally = {}, did = {}; let opened = 0, threw = 0;
  for (const seed of [9001, 350311]) {
    dom.resetListeners();
    const g = new Game(dom.canvas); g.loop = () => {}; g.render = () => {};
    g.runSeed = seed; g.newRun(MOUNTS[0], { seed });
    let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
    k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
    g.cutscene = null;
    claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null); g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 5; g.movesMade = 600;
    for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
    g.state = 'march';
    const m = g.march, lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
    for (const level of [1, 2, 3]) {
      try {
        if (!g.openSiege({ attackerIsYou: true, lord, level, at: { x: Math.min(m.w - 3, 4 + level * 5), y: Math.min(m.h - 3, 3 + level * 3) }, name: 'the census fort' })) continue;
        const bf = g.cut3d.bf, S = bf.siege; opened++; g.beginGreatField(); bf.autoAdvance = true;
        for (const e of S.engines) tally[e.id] = (tally[e.id] || 0) + 1;
        let t = 0; while (t < 120 && !S.result && !bf.resolved) { step(bf); t += 0.05; }
        for (const key of Object.keys(S.said)) { const kk = key.split(':')[0]; if (['sapped', 'fell', 'blast', 'bored', 'burnt', 'filled', 'crowed', 'pivot'].includes(kk)) did[kk] = (did[kk] || 0) + 1; }
        g.combatLeave();
      } catch (e) { threw++; console.log('      8 threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); try { g.combatLeave(); } catch (_) { /* out */ } }
    }
  }
  const newIds = Object.keys(SW.NEW_ENGINES).filter((id) => tally[id]);
  if (opened >= 5 && !threw && newIds.length >= 8 && (did.sapped || 0) > 0) ok(`8 the real March: ${opened} sieges the game opened brought ${newIds.length} of the twelve new engines ${JSON.stringify(Object.fromEntries(newIds.map((i) => [i, tally[i]])))}; in 120 s each: ${JSON.stringify(did)}; no throw`);
  else fail('8 census', JSON.stringify({ opened, threw, tally, did }));
}

// 9
{
  const CREST = G((x, z) => 0.2 + 1.4 * Math.exp(-((z - 2) ** 2) / 4));   // a crest across the field between the approach ring and the plaza, higher than a man's eye (slopes.maskedLine looks 1.4 up)
  const RIDGED = G((x, z) => 0.2 + 0.5 * Math.exp(-((x - 6) ** 2 + (z - 20) ** 2) / 260) + 1.2 * Math.exp(-((z + 2) ** 2) / 5));
  const mk = (ground, planeId) => { const bf = field(scene(2), 9, ground); const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, tower: 0 }, kind: K('motte'), limit: 300, planeId }); return { bf, S }; };
  CONFORM.setConform(false); const crest = mk(CREST, 'material'), flat = mk(FLAT, 'material'); CONFORM.setConform(true);
  const sC = CONFORM.shadowOf(crest.bf, crest.bf.ground, crest.S), sF = CONFORM.shadowOf(flat.bf, flat.bf.ground, flat.S);
  const d0 = CONFORM.scoreOf('summit', crest.bf, crest.bf.ground, crest.S, undefined, 0), d5 = CONFORM.scoreOf('summit', crest.bf, crest.bf.ground, crest.S, undefined, CONFORM.MAGIC_SHADOW.wild);
  const plain = mk(RIDGED, 'material'), wild = mk(RIDGED, 'nodes');
  const shP = CONFORM.shadowOf(plain.bf, plain.bf.ground, plain.S), shW = CONFORM.shadowOf(wild.bf, wild.bf.ground, wild.S);
  if (sC >= 0.5 && sF === 0 && Math.abs((d5 - d0) - CONFORM.MAGIC_SHADOW.wild * sC) < 1e-9 && CONFORM.magicOf('nodes') === 'wild' && CONFORM.magicOf('fire') === 'enhanced' && CONFORM.magicOf('frost') === 'impeded' && shW >= shP && wild.S.conform && wild.S.conform.magic === 'wild')
    ok(`9 the magic seat: a crest between the approach and the plaza hides ${Math.round(sC * 100)} % of the lines (flat ground 0); where Essence is wild that shadow is worth +${CONFORM.MAGIC_SHADOW.wild} of seat score (enhanced +${CONFORM.MAGIC_SHADOW.enhanced}, impeded and normal nothing); on a hill-and-ridge field the Material Steppe's motte seats at ${plain.S.conform.ox},${plain.S.conform.oz} (shadow ${Math.round(shP * 100)} %), the wild Nodes' at ${wild.S.conform.ox},${wild.S.conform.oz} (${Math.round(shW * 100)} %) - MEASURED: there the hill still wins; the shadow decides only where height is near even`);
  else fail('9 magic', JSON.stringify({ sC, sF, d0, d5, shP, shW, wild: wild.S.conform }));
}

console.log(bad ? `v1222 FAILED ${bad} / OK ${okN}` : `v1222 OK ${okN}`);
process.exit(bad ? 1 : 0);
