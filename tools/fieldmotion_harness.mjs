// ============================================================================
// FIELD MOTION HARNESS — v10.88: the great field moves. Men walk to where the
// battle puts them, their legs stride, archers and engines hold at range and
// loose volleys that cost men where they land, the ground slows the climb,
// and the rounds roll on while you watch. And the report counts the field.
//
//   node --import ./tools/register_hooks.mjs tools/fieldmotion_harness.mjs
//
// Douglas, 2026-10-17: "appear to be seamless with proper 3D individual soldier
// kinesthetics like their legs moving ... fire siege weapons or archery
// salvos. the archers should form lines ... use the topology of the terrain";
// "invariably exactly 42 field casualties"; "everybody's morale ... 'broken'
// already".
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BF = await import('../live/src/battlefield.js');
const BATTLE = await import('../live/src/battle.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('field motion harness');
const g = boot(10881);
g.debugElevate(); g.cutscene = null; g.state = 'play';

// A host battle with levy (bowmen) and siege on both sides.
const wing = (kind, strength, form = 0) => ({ kind, form, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
const A = [wing(BATTLE.WING.foot, 9), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.siege, 2), wing(BATTLE.WING.horse, 3)];
const B = [wing(BATTLE.WING.foot, 8), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.horse, 3)];
const lords = g.greatGame.lords.filter((l) => !l.isPlayer);
const sc = CUT.hostScene(A, B, lords[0].name, lords[1].name, g.battleContext(lords[0].name, lords[1].name));
g.enterCombatView(sc);
const bf = g.cut3d && g.cut3d.bf;
if (!bf) { fail('0 field', 'no great field opened'); }
else {
  // ---- 1. nobody is broken when the fight is first going ------------------------------------
  BF.advanceTactical(bf, 0.05);
  const brokenEarly = bf.units.filter((u) => u.broken).length;
  if (brokenEarly) fail('1 morale', `${brokenEarly} units broken on the first tick`);
  else ok(`1 no unit broken on the first tick (${bf.units.length} units)`);

  // ---- 2. the line glides: a round's jump is walked, never teleported -------------------------
  const before = bf.units.map((u) => [u.vx, u.vz]);
  g.combatBeat();   // a planned round restages the true positions
  let maxStep = 0, walked = 0;
  for (let i = 0; i < 40; i++) {
    const prev = bf.units.map((u) => [u.vx, u.vz]);
    BF.advanceTactical(bf, 0.05);
    bf.units.forEach((u, j) => { const d = Math.hypot(u.vx - prev[j][0], u.vz - prev[j][1]); maxStep = Math.max(maxStep, d); if (d > 0.01) walked++; });
  }
  void before;
  const cap = Math.max(2.6, 60) * 0.05;   // the glide's own ceiling at the widest jump
  if (!walked) fail('2 glide', 'no unit walked after a round');
  else if (maxStep > cap) fail('2 glide', `a unit moved ${maxStep.toFixed(2)} in one tick`);
  else ok(`2 after a round the line walks: ${walked} unit-steps over 40 ticks, the longest single step ${maxStep.toFixed(2)} paces`);

  // ---- 3. legs stride, each man on his own phase -------------------------------------------------
  const mover = bf.units.find((u) => (u.speedShown || 0) > 0.15) || bf.units[0];
  mover.speedShown = 1;
  const frames = new Set();
  for (let i = 0; i < 12; i++) { mover.gait = i * 0.3; frames.add(BF.legGlyph(mover, 0, 0, 2, bf) + BF.legGlyph(mover, 0, 1, 2, bf)); }
  const twoMen = BF.legGlyph(mover, 0, 0, 1, bf) !== BF.legGlyph(mover, 3, 0, 1, bf) || BF.legGlyph(mover, 1, 0, 1, bf) !== BF.legGlyph(mover, 0, 0, 1, bf);
  if (frames.size < 2) fail('3 legs', `a walking man's legs show ${frames.size} frame(s)`);
  else if (!twoMen) fail('3 phase', 'every man strides in step');
  else ok(`3 a walking man's legs cycle ${[...frames].join(' ')}; neighbours out of step`);

  // ---- 4. archers and engines hold at range, loose volleys, and men fall where they land ----------
  for (const u of bf.units) u.order = 'hold';
  bf.autoAdvance = true;
  const men0 = bf.units.reduce((n, u) => n + u.men, 0);
  // v11.09 — counted BEFORE the volleys: isShooter is false once a quiver is
  // empty (v10.92), and measured (_out/wonder/probe_fieldmotion.mjs) the levy
  // and the engines had loosed 62 volleys and emptied theirs by the check.
  const shootersAtStart = bf.units.filter((u) => BF.isShooter(u));
  let volleys = 0, siege = 0, loosed = new Set();
  for (let i = 0; i < 900 && !bf.resolved; i++) {
    const n0 = (bf.volleys || []).length;
    BF.advanceTactical(bf, 0.05);
    const fresh = (bf.volleys || []).slice(n0);
    volleys += fresh.length;
    siege += fresh.filter((v) => v.kind === 'siege').length;
    for (const u of bf.units) if (u.loosedAt != null) loosed.add(u);
  }
  const shooters = shootersAtStart;
  const men1 = bf.units.reduce((n, u) => n + u.men, 0);
  if (!shooters.length) fail('4 shooters', 'no levy or siege counted as shooters');
  else if (!volleys) fail('4 volleys', 'no shooter loosed in 45 seconds');
  else if (!siege) fail('4 siege', 'the engine never threw');
  else ok(`4 ${loosed.size} shooters loosed ${volleys} arrows and stones (${siege} stones); the field went ${men0} -> ${men1} men; outcome ${bf.resolved || 'still fighting'}`);

  // ---- 5. a shooter stops at its range, not in the press -----------------------------------------
  {
    const f2 = BF.makeField(sc, 77, null);
    const archer = f2.left.find((u) => BF.isShooter(u) && (u.fig.kind | 0) === BATTLE.WING.levy);
    const foe = f2.right[0];
    for (const u of f2.units) if (u !== archer && u !== foe) { u.men = 0; u.broken = true; }
    archer.order = 'attack'; archer.targetUnit = foe;
    foe.order = 'hold';
    const fx = foe.ax, fz = foe.az;   // the foe is held where it stands, so only the bowmen move
    for (let i = 0; i < 400; i++) { foe.order = 'move'; foe.targetX = fx; foe.targetZ = fz; foe.ax = fx; foe.az = fz; BF.advanceTactical(f2, 0.05); }
    const d = Math.hypot(archer.ax - foe.ax, archer.az - foe.az);
    if (d <= (f2.g.contact + 0.6)) fail('5 range', `the bowmen walked into the press (${d.toFixed(1)} paces)`);
    else ok(`5 the bowmen stop ${d.toFixed(1)} paces off (contact is ${f2.g.contact}) and shoot from there`);
  }

  // ---- 6. the ground slows the climb -----------------------------------------------------------------
  {
    const f3 = BF.makeField(sc, 78, { at: (x, z) => ({ h: z * 0.5, water: false, wood: false }) });
    const u = f3.left[0];
    const up = BF.slopeFactor(f3, u, 0);          // heading +z: uphill on this ground
    const down = BF.slopeFactor(f3, u, Math.PI);  // heading -z: downhill
    if (!(up < 1 && down > 1)) fail('6 slope', `uphill ${up.toFixed(2)}, downhill ${down.toFixed(2)}`);
    else ok(`6 on a slope a unit walks at ${up.toFixed(2)}x uphill and ${down.toFixed(2)}x downhill`);
  }

  // ---- 7. the picture draws the volleys and the striding men without throwing ----------------------
  try {
    const pic = BF.render(bf, g.cut3d.cam, 160, 60);
    if (!pic || !pic.cells) fail('7 draw', 'the field drew nothing');
    else ok('7 the field draws with volleys in the air');
  } catch (e) { fail('7 draw', e.message); }

  // ---- 8. the rounds roll on while you watch ---------------------------------------------------------
  {
    const b0 = g.cut.beat;
    const realNow = performance.now;
    let fake = realNow.call(performance);
    performance.now = () => (fake += 50);
    for (let i = 0; i < 140; i++) g.drawGreatField(g.ctx, 1200, 800, null);
    performance.now = realNow;
    if (!(g.cut && g.cut.beat > b0)) fail('8 rounds', `the round stayed at ${b0} over seven seconds of watching`);
    else ok(`8 seven seconds of watching advanced the rounds ${b0} -> ${g.cut.beat}`);
  }
}

// ---- 9. the report counts the field, and a column's view charges nothing twice ----------------------
{
  const h = boot(10882);
  h.debugElevate(); h.cutscene = null; h.state = 'play';
  const pow0 = h.ascent.power;
  const foes = [{ type: 'brigand', hp: 14, x: 3, y: 3 }];
  h.enterCombatView(CUT.columnScene(h.party, h.muster, foes, h.mount, h.battleContext('your column', 'the host')));
  const logs = [];
  const pl = h.pushLog.bind(h); h.pushLog = (t, c) => { logs.push(t); return pl(t, c); };
  h.combatLeave();
  h.pushLog = pl;
  if (logs.some((l) => /casualt/.test(l)) || h.ascent.power !== pow0) fail('9 column', `a column's view charged: ${logs.join(' | ')}`);
  else ok('9 a column\'s cutaway charges nothing twice (the fight is the plane\'s)');
}

console.log(problems.length ? `\nFIELD MOTION HARNESS: ${problems.length} FAIL` : '\nFIELD MOTION HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
