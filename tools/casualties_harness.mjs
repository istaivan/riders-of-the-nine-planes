// ============================================================================
// CASUALTIES HARNESS — v11.07. Who falls is rolled per person, scaled by the
// force ratio; a rout is the rare edge case (Douglas, 2026-10-18: "random
// casualty results as if it was a total war battle" … "astronomically rare"
// when you are the stronger side).
//
//   1. casualties.js self-check (2,000 fights a case, seeded).
//   2. storming a nest and losing, again and again in a real game: different
//      retainers are struck (it was always the same one), retainers can fall
//      (they never could), and the muster loses men.
//   3. a war-band you outmatch four to one: usually clean, never a wipe.
//   4. the field's aftermath: soldiers fall at the field's own share, and who
//      falls is not the first n of the list.
//
//   node --import ./tools/register_hooks.mjs tools/casualties_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const CAS = await import('../live/src/casualties.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('casualties harness');

{
  const s = CAS.selfCheck();
  if (s.length) fail('1 rules', s.join('; ')); else ok('1 casualties.js self-check: scaled by the force ratio, rare rout, never the same one by rule');
}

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
  g.cutscene = null;
  g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  return g;
}

function nestOn(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    if (!g.march) continue;
    g.state = 'march';
    try { g.tickNests(); } catch (_) { /* no nests yet */ }
    const ns = (g.nestsHere && g.nestsHere()) || [];
    if (ns.length) return ns[0];
  }
  return null;
}

const g = boot(11081);
const o = nestOn(g);
if (!o) { fail('2 nest', 'no March carried a nest'); }
else {
  // a company to lose: the F10 retainers and some muster, restored before each storm
  const party0 = (g.party || []).filter((c) => c && c.alive).map((c) => ({ c, hp: c.hpMax || c.hp }));
  const musterN = Math.max(12, (g.muster || []).length);
  const musterProto = (g.muster && g.muster[0]) || { id: 'm', name: 'a spearman', hp: 10, hpMax: 10 };
  const reset = () => {
    for (const { c, hp } of party0) { c.alive = true; c.hp = hp; }
    g.muster = Array.from({ length: musterN }, (_, i) => ({ ...musterProto, id: `h${i}`, alive: undefined, hp: 10, hpMax: 10 }));
    g.player.hp = g.player.hpMax;
    if (g.state !== 'march') g.state = 'march';
  };
  // ---- 2. lose a storm, many times --------------------------------------------
  const N = o.nest;
  const touched = new Set();
  let partyDead = 0, musterDead = 0, storms = 0, riderFell = 0;
  for (let i = 0; i < 160; i++) {
    reset();
    N.strength = Math.max(4, Math.round(g.myRoadStrength() * 1.5));   // they are half again your strength
    o.gone = false; N.razed = false;
    g.turns = (g.turns | 0) + 1;
    const alive0 = party0.filter(({ c }) => c.alive).length;
    const m0 = g.muster.length;
    g.stormNest(o);
    if (g.cut && g.cut.siege && g.cut.siege.nest && !o.gone) {   // V1163_STORM_LOSS — a fair fight is the field; this count is the loss
      g.cut = null; g.cut3d = null;
      g.stormNest(o, { won: false, field: true });
    }
    if (g.state === 'dead') { riderFell++; g.state = 'march'; }
    if (o.gone) continue;   // the clash went your way this time; only losses are counted here
    storms++;
    for (const { c } of party0) { if (!c.alive) partyDead++; if (!c.alive || c.hp < (c.hpMax || 0)) touched.add(c.name); }
    musterDead += m0 - g.muster.length;
    void alive0;
  }
  const names = party0.length;
  if (storms < 40) fail('2 storms', `only ${storms} of 160 storms were lost; the test needs losses`);
  else if (touched.size < Math.min(names, 3)) fail('2 same', `only ${touched.size} different retainers were ever struck in ${storms} lost storms (${[...touched].join(', ')})`);
  else if (!(partyDead > 0)) fail('2 fall', `no retainer fell in ${storms} lost storms at half again your strength`);
  else if (!(musterDead > 0)) fail('2 muster', 'the muster lost nobody');
  else ok(`2 ${storms} lost storms at 1.5× your strength: ${touched.size} of ${names} retainers struck at one time or another, ${partyDead} fell, ${musterDead} of the muster fell; the rider fell in ${riderFell} (a rout)`);

  // ---- 3. a band you outmatch four to one -------------------------------------------
  let clean = 0, bandFights = 0, wipe = 0, bandPartyDead = 0, bandWins = 0;
  for (let i = 0; i < 160; i++) {
    reset();
    const b = { id: `hb${i}`, strength: Math.max(1, Math.round(g.myRoadStrength() / 4)), x: o.x, y: o.y, coin: 0 };
    N.bands = [b];
    g.turns = (g.turns | 0) + 1;
    // this fight's own lines: the log's tail can still hold the last fight's
    const said0 = [];
    const push0 = g.pushLog;
    g.pushLog = function (msg, ...rest) { said0.push(String(msg)); return push0.call(this, msg, ...rest); };
    let won = false;
    try { g.meetBand(o, b); } finally { g.pushLog = push0; }
    won = said0.some((l) => /breaks \(your/.test(l));
    bandFights++;
    if (won) bandWins++;
    const said = said0.join(' ');
    const dead = party0.filter(({ c }) => !c.alive).length;
    bandPartyDead += dead;
    if (dead === names && names > 1) wipe++;
    if (!/Casualties:/.test(said)) clean++;
  }
  if (wipe) fail('3 wipe', `a band a quarter your strength wiped the company ${wipe} times`);
  else if (clean < bandFights * 0.6) fail('3 clean', `only ${clean} of ${bandFights} fights at four to one were clean`);
  else ok(`3 ${bandFights} war-bands a quarter your strength (${bandWins} won): ${clean} clean, ${bandPartyDead} retainers lost in all, never a wipe`);
}

// ---- 4. the field's aftermath, as the module reads it ------------------------------------------
{
  let s = 4242;
  const rng = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; };
  let dead = 0, firstOnly = 0, trials = 300;
  for (let t = 0; t < trials; t++) {
    const muster = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, hp: 10, hpMax: 10 }));
    const res = CAS.rollCasualties({ party: [], muster, bite: CAS.fieldBite(0.25), rng });
    const ids = res.dead.map((d) => Number(d.who.id.slice(1))).sort((a, b) => a - b);
    dead += ids.length;
    if (ids.length && ids[ids.length - 1] === ids.length - 1) firstOnly++;
  }
  const mean = dead / trials;
  if (Math.abs(mean - 10) > 1.5) fail('4 share', `the field's quarter loss killed ${mean.toFixed(1)} of 40 on average, not about 10`);
  else if (firstOnly > trials * 0.05) fail('4 first', `the first n of the muster fell in ${firstOnly} of ${trials} fields`);
  else ok(`4 a field that lost a quarter: ${mean.toFixed(1)} of 40 soldiers fall on average, and who falls is rolled (the first n only ${firstOnly} times in ${trials})`);
}

console.log(problems.length ? `casualties: ${problems.length} problem(s)` : 'casualties: all ok');
process.exit(problems.length ? 1 : 0);
