// tools/v1225_harness.mjs - V1225_FORT_ON_SLOPE (12.25, Claude Fable 5.2) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1225_harness.mjs
// THE FORT ON THE STEEP GROUND (steepground.fortSeat / readopt; sites, fortconform, fortwater, siege)
//  0. the self-checks; the wiring (a siege's ground is steepened; the siege cuts its platform and re-bakes)
//  1. THE PLATFORM, by the one contact test (tools/surface_contact.mjs): real makeSiege on a range's slope, four fort kinds (a closed
//     castrum, a hillfort, a concentric castle, an open great wall) - every course, tower, the gate and the plaza stand on one level,
//     none sunk, none hanging; the same forts on the same slope WITHOUT the platform fail it (so the test bites)
//  2. THE SCARP AND THE GATE ROAD: below the wall the ground falls away; the road from the gate is walkable (its steepest grade
//     under a scramble) while the scarp beside it is steeper
//  3. THE OLD WORKS: a site on steep ground lays its flags and no heights; a ditch and a moat are as deep in field units as they
//     were on 12.23's ground
//  4. ONE HEIGHT FUNCTION: after every layer the baked heights, the sampler and the fight agree
//  5. THE SIEGE STILL ENDS, by the real SIEGE.before / advanceTactical / SIEGE.tick: a storm on the steep ground and on 12.23's
//     ground, both to a result; the outcomes printed (a hill fort is meant to be stronger)
// V1225_HILL_VIGOUR
//  7. a creature's hill vigour from its body plan: it climbs better, takes or flies a face, charges harder down a steeper slope,
//     and a beast warband does not wait on its ridge; every body the same on the flat
// V1225_FATIGUE
//  8. every company starts fresh; a march on the level costs nothing, the same march up a hill tires it and the line says by what;
//     the breath draws
//  6. A MOVE ORDER lasts through a steep climb (the span that ran out two thirds of the way up, measured in v1168)
import fs from 'node:fs';
import { installDom } from './domstub.mjs';
installDom();
const S = await import('../live/src/steepground.js');
S.setTerraces(false);   // V1236_H1225 - these gates measure 12.25's one platform; tools/v1236_harness.mjs measures the terraces bay by bay (H14)
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const BG = await import('../live/src/battleground.js');
const SITES = await import('../live/src/sites.js');
const CONFORM = await import('../live/src/fortconform.js');
const WATER = await import('../live/src/fortwater.js');
const C = await import('./surface_contact.mjs');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');
const { OW_W, OW_H } = await import('../live/src/overworld.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1225 harness');
const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
const grid = (fill, put) => { const g = Array.from({ length: OW_H }, () => new Array(OW_W).fill(fill)); for (const [x, y, id] of put || []) g[y][x] = id; return g; };
const column = (x, id) => Array.from({ length: OW_H }, (_, y) => [x, y, id]);
const CX = 30, CY = 20;
const SLOPE = grid('plains', [...column(31, 'hills'), ...column(32, 'mountain'), ...column(33, 'mountain')]);   // hills, then a range, to the east
const steepGround = (seed = 7) => { const march = { tiles: SLOPE }; return S.steepen(BG.reachGround(march, CX, CY, seed), march, CX, CY, seed); };
const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
const scene = (n = 5) => ({ kind: 'host', scale: 'company', left: foot(n), right: foot(2, 160) });
const field = (ground, seed = 9001, n = 5) => { const bf = BF.makeField(scene(n), seed, ground); bf.autoAdvance = true; bf.g.attrition = true; return bf; };
const step = (bf) => { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); };
/** Every standing work of a siege as bodies for the contact test: each course at its middle, each tower, the gate, the plaza. */
const worksOf = (bf) => {
  const sg = bf.siege, s = sg.s, heightAt = (x, z) => S.fieldHeight(bf, x, z), out = [];
  const body = (name, x, r) => { const z = s * SIEGE.wallAt(sg, x); out.push({ name, x, z, r, baseY: heightAt(x, z) }); };
  // a course is a wall along x, about a pace thick: judged at its two ends and its middle, each over the wall's own thickness
  for (const seg of sg.segs) for (const [where, x] of [['west end', seg.x0 + 0.4], ['middle', (seg.x0 + seg.x1) / 2], ['east end', seg.x1 - 0.4]]) body(`course ${seg.i} ${where}`, x, 0.8);
  for (const [i, t] of sg.towers.entries()) body(`tower ${i}`, t.x, 1.2);
  body('gate', sg.gate.x, 1.5);
  out.push({ name: 'plaza', x: sg.plaza.x, z: sg.plaza.z, r: 3, baseY: heightAt(sg.plaza.x, sg.plaza.z) });
  return { bodies: out, heightAt };
};

// 0
{
  const p = S.selfCheck().concat(SITES.selfCheck(), CONFORM.selfCheck(), WATER.selfCheck(), SIEGE.selfCheck());
  const game = fs.readFileSync('live/src/game.js', 'utf8'), siege = fs.readFileSync('live/src/siege.js', 'utf8');
  const wired = [[game, 'return STEEP.steepen(reach, this.march'], [siege, 'bf.ground.fortSeat(bf.ground, siege, { wallZ: WALL_Z })'], [siege, 'bf.ground.readopt(bf.ground)']].filter(([src, w]) => !src.includes(w)).map(([, w]) => w);
  if (!p.length && !wired.length && !game.includes('scene.fortified ? reach')) ok('0 self-checks clean (steepground, sites, fortconform, fortwater, siege); wired: a siege stands on the steep ground, cuts its platform, re-bakes its heights');
  else fail('0 self', JSON.stringify({ p, wired }));
}

// 1
{
  const rows = [];
  for (const id of ['castrum', 'hillfort', 'concentric', 'greatwall']) {
    const make = (platform) => {
      const ground = steepGround();
      if (!platform) ground.fortSeat = null;   // the same slope, the fort set down as it lies
      const bf = field(ground);
      SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K(id), limit: 300 });
      const { bodies, heightAt } = worksOf(bf);
      return { bf, report: C.contactReport(heightAt, bodies) };
    };
    const lying = make(false), seated = make(true);
    rows.push({ id, works: seated.report.count, lyingBad: lying.report.bad.length, lyingWorst: Math.max(lying.report.worstSunk.sunk, lying.report.worstFloat.float),
      seatedBad: seated.report.bad.length, seatedWorst: Math.max(seated.report.worstSunk.sunk, seated.report.worstFloat.float), level: seated.bf.siege.platform ? seated.bf.siege.platform.level : null,
      badNames: seated.report.bad.slice(0, 3).map((b) => `${b.name} sunk ${b.sunk.toFixed(2)} float ${b.float.toFixed(2)}`) });
  }
  const line = rows.map((r) => `${r.id}: ${r.works} works, as it lies ${r.lyingBad} fail (worst ${r.lyingWorst.toFixed(1)}), on its platform ${r.seatedBad} (worst ${r.seatedWorst.toFixed(2)})`).join('; ');
  if (rows.every((r) => r.level != null && r.seatedBad === 0 && r.works >= 12) && rows.filter((r) => r.lyingBad >= 3).length >= 3)
    ok(`1 the platform, by the one contact test (field units; a man is 1.4): ${line}`);
  else fail('1 platform', JSON.stringify(rows));
}

// 2
{
  const bf = field(steepGround());
  SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K('castrum'), limit: 300 });
  const sg = bf.siege, P = sg.platform, H = (x, z) => S.fieldHeight(bf, x, z);
  const frontZ = P.z - sg.s * P.halfZ;                         // the platform's front edge
  let roadWorst = 0, scarpWorst = 0;
  for (let d = 0; d < S.GATE_ROAD - 0.5; d += 0.5) roadWorst = Math.max(roadWorst, Math.abs(H(P.gateX, frontZ - sg.s * (d + 0.5)) - H(P.gateX, frontZ - sg.s * d)) / 0.5);
  for (const side of [-1, 1]) for (let d = 0; d < S.FORT_SCARP; d += 0.5) { const x = P.x + side * (P.halfX + d); scarpWorst = Math.max(scarpWorst, Math.abs(H(x + side * 0.5, P.z) - H(x, P.z)) / 0.5); }
  const lowSide = Math.min(H(P.x - P.halfX - S.FORT_SCARP, P.z), H(P.x + P.halfX + S.FORT_SCARP, P.z));
  if (roadWorst < 0.61 && scarpWorst > roadWorst && P.level - lowSide > 1.4)
    ok(`2 the scarp and the gate road: the road's steepest grade is ${roadWorst.toFixed(2)} (a walk: under the scramble's 0.61); the scarp at the wall's end reaches ${scarpWorst.toFixed(2)}; on the downhill side the platform stands ${(P.level - lowSide).toFixed(1)} field units (${((P.level - lowSide) / 1.4).toFixed(1)} men) over the ground a scarp's width out`);
  else fail('2 scarp', JSON.stringify({ roadWorst, scarpWorst, drop: P.level - lowSide }));
}

// 3
{
  const under = steepGround(), geo = { s: 1, WX: 12, wallZ: 8, plazaDepth: 8, face: 2, gateX: 0 };
  const site = (SITES.SITES || []).find((q) => q.id === 'scarp') || (SITES.SITES || []).find((q) => q.flank === 'rock');
  const laid = site ? SITES.layGround(under, site, geo) : null;
  let moved = 0, rock = 0, n = 0;
  if (laid) for (let x = -22; x <= 22; x += 2) for (let z = -6; z <= 26; z += 2) { const a = under.at(x, z), b = laid.at(x, z); n++; if (!b.water && Math.abs(a.h - b.h) > 1e-9) moved++; if (b.rock) rock++; }
  // a ditch and a moat: the same depth in field units on steep ground as on 12.23's
  const flat = { source: 'test', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
  const steepFlat = Object.assign({}, under, { at: () => ({ h: 0.4, water: false, wood: false, road: false }) });
  const neck = { u0: 2, u1: 4, x: 0, w: 8 }, sg = { s: 1, X: 12, gate: { x: 30 } };
  const ditchOld = (0.4 - CONFORM.withDitch(flat, sg, neck).at(0, 3).h) * S.BASE_RELIEF, ditchSteep = (0.4 - CONFORM.withDitch(steepFlat, sg, neck).at(0, 3).h) * S.HMAX;
  const moatOld = (0.4 - WATER.withDitch(flat, sg, () => 8, false).at(0, 8 - 3).h) * S.BASE_RELIEF, moatSteep = (0.4 - WATER.withDitch(steepFlat, sg, () => 8, false).at(0, 8 - 3).h) * S.HMAX;
  if (laid && moved === 0 && rock > 0 && Math.abs(ditchOld - ditchSteep) < 1e-6 && ditchOld > 0.1 && Math.abs(moatOld - moatSteep) < 1e-6 && moatOld > 0.1)
    ok(`3 the old works: the ${site.id} site on steep ground moved no height at ${n} points and flagged ${rock} of them rock; a neck ditch is ${ditchSteep.toFixed(2)} field units deep and a moat ${moatSteep.toFixed(2)} - as on 12.23's ground (unscaled they would be ${(CONFORM.DITCH_DH * S.HMAX).toFixed(1)} and ${(WATER.MOAT_DH * S.HMAX).toFixed(1)})`);
  else fail('3 works', JSON.stringify({ site: site && site.id, moved, rock, ditchOld, ditchSteep, moatOld, moatSteep }));
}

// 4
{
  const bf = field(steepGround());
  SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K('hillfort'), limit: 300 });
  let worst = 0, n = 0;
  for (let x = -24; x <= 24; x += 1.5) for (let z = -28; z <= 28; z += 1.5) { n++; worst = Math.max(worst, Math.abs(bf.ground.at(x, z).h * bf.g.relief - S.fieldHeight(bf, x, z))); }
  if (worst < 0.05 && bf.ground.steep && Math.abs(bf.g.relief - S.HMAX) < 1e-6) ok(`4 one height function after the seat, the platform, the site, the ditch and the moat: the sampler and the baked heights agree within ${worst.toFixed(3)} field units at ${n} points`);
  else fail('4 heights', JSON.stringify({ worst, steep: bf.ground.steep, relief: bf.g.relief }));
}

// 5
{
  const storm = (steep) => {
    const was = S.steepOn(); S.setSteep(steep);
    const ground = steepGround();
    S.setSteep(was);
    const bf = field(ground, 9001, 6);
    SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1, onager: 1 }, kind: K('castrum'), limit: 300 });
    let t = 0;
    while (!bf.resolved && !(bf.siege && bf.siege.result) && t < 420) { step(bf); t += 0.05; }
    const men = (arr) => arr.reduce((n, u) => n + Math.max(0, u.men | 0), 0);
    return { t, result: (bf.siege && bf.siege.result) || (bf.resolved ? 'resolved' : null), attackers: men(bf.left), defenders: men(bf.right), inside: bf.left.filter((u) => u._sideIn).length, platform: !!bf.siege.platform };
  };
  const on = storm(true), off = storm(false);
  if (on.result && off.result && on.platform && !off.platform)
    ok(`5 the siege still ends: on the steep ground "${on.result}" at ${on.t.toFixed(0)} s (${on.attackers} attackers, ${on.defenders} defenders left, ${on.inside} companies inside); on 12.23's ground "${off.result}" at ${off.t.toFixed(0)} s (${off.attackers} / ${off.defenders}, ${off.inside} inside)`);
  else fail('5 siege', JSON.stringify({ on, off }));
}

// 6
{
  const src = fs.readFileSync('live/src/battlefield.js', 'utf8');
  if (src.includes('(bf.ground && bf.ground.steep ? 5 : 1) + 2) : 6;')) ok('6 a move order on steep ground lasts five seconds a unit (it ran out two thirds of the way up a 12-unit climb; measured in v1168 gate 2, now green with the garrison held aside)');
  else fail('6 span', 'the steep order span is not wired');
}

// 7 - V1225_HILL_VIGOUR: the beasts on the hill (hillvigour.js), on the real slopeFactor, chargeFactor and holdsRidge
{
  const V = await import('../live/src/hillvigour.js');
  const SLOPES = await import('../live/src/slopes.js');
  const p = V.selfCheck().concat(SLOPES.selfCheck());
  const ramp = (grade) => ({ ground: { at: (x, z) => ({ h: Math.max(0, z) * grade, water: false, wood: false, road: false }), paceOnGrade: S.paceOnGrade }, g: { relief: 1, manH: 1.4 }, seed: 1, left: [], right: [], tick: 1, tacticalTime: 0 });
  const unit = (species, extra) => Object.assign({ side: 'left', i: 1, ax: 0, az: 5, men: 200, men0: 200, fig: species ? { job: 'wing', name: species } : { job: 'foot', name: 'foot' } }, species ? { species } : {}, extra || {});
  const who = { man: unit(null), beastmen: unit('beastmen'), kobolds: unit('kobolds'), skyreavers: unit('skyreavers') };
  const plans = Object.fromEntries(Object.entries(who).map(([k, u]) => [k, BF.vigourFor(u).says.split(':')[0]]));
  const up = (u, grade) => BF.slopeFactor(ramp(grade), u, 0);                      // heading 0: up the ramp
  const hill = Object.fromEntries(Object.keys(who).map((k) => [k, up(who[k], 0.4)])), face = Object.fromEntries(Object.keys(who).map((k) => [k, up(who[k], 1.5)]));
  const flatSame = Object.keys(who).every((k) => up(who[k], 0) === up(who.man, 0));
  // the charge: the same drop of 1 field unit onto the foe, down a gentle slope (run 8) and down a steep one (run 1.5)
  const charge = (u, run) => { const bf = { ground: { at: (x, z) => ({ h: z >= 0 ? 1 : Math.max(0, 1 + z / run) }) }, g: { relief: 1, manH: 1.4 } }; return SLOPES.chargeFactor(bf, Object.assign({}, u, { ax: 0, az: 0 }), { ax: 0, az: -run }); };
  const manGentle = charge(who.man, 8), manSteep = charge(who.man, 1.5), beastGentle = charge(who.beastmen, 8), beastSteep = charge(who.beastmen, 1.5);
  const upCharge = (u) => { const bf = { ground: { at: (x, z) => ({ h: z <= 0 ? 1 : Math.max(0, 1 - z / 3) }) }, g: { relief: 1, manH: 1.4 } }; return SLOPES.chargeFactor(bf, Object.assign({}, u, { ax: 0, az: 3 }), { ax: 0, az: 0 }); };
  // the ridge: a side on a height waits when it is men, comes down when it is beasts
  const ridge = (species) => { const bf = { ground: { at: (x, z) => ({ h: z < 0 ? 2 : 0 }) }, g: { relief: 1, manH: 1.4 }, tick: 1, tacticalTime: 0,
    left: [0, 1, 2].map((i) => { const u = unit(species, { i, ax: i * 3, az: -8 }); BF.vigourFor(u); return u; }), right: [0, 1, 2].map((i) => { const u = unit(null, { side: 'right', i, ax: i * 3, az: 8 }); BF.vigourFor(u); return u; }) }; return SLOPES.holdsRidge(bf, 'left'); };
  const menWait = ridge(null), beastsWait = ridge('beastmen');
  if (!p.length && flatSame && hill.beastmen > hill.man && face.kobolds > 2 * face.man && face.skyreavers === 1 && face.man <= 0.2
    && manGentle === manSteep && beastGentle > manGentle && beastSteep > beastGentle && upCharge(who.beastmen) > upCharge(who.man) && upCharge(who.beastmen) < 1 && menWait === true && beastsWait === false)
    ok(`7 the beasts on the hill (vigour from the body plan: ${Object.entries(plans).map(([k, v]) => `${k} - ${v}`).join('; ')}): up a 22-degree hill a man paces ${hill.man.toFixed(2)}, beastmen ${hill.beastmen.toFixed(2)}; up a 56-degree face a man crawls ${face.man.toFixed(2)}, kobolds scramble ${face.kobolds.toFixed(2)}, sky-reavers fly ${face.skyreavers.toFixed(2)}; a charge down a 1-unit drop is x${manGentle.toFixed(2)} for men on either slope, x${beastGentle.toFixed(2)} for beastmen on the gentle one and x${beastSteep.toFixed(2)} on the steep one; uphill x${upCharge(who.man).toFixed(2)} for men, x${upCharge(who.beastmen).toFixed(2)} for beastmen; men wait on their ridge, a beast warband comes down; every body the same on the flat`);
  else fail('7 vigour', JSON.stringify({ p, plans, flatSame, hill, face, manGentle, manSteep, beastGentle, beastSteep, upMan: upCharge(who.man), upBeast: upCharge(who.beastmen), menWait, beastsWait }));
}

// 8 - V1225_FATIGUE: the climb tires, the breath shows it, and it says what tired the company
{
  const F = await import('../live/src/fatigue.js');
  const p = F.selfCheck();
  // the real advanceTactical: two companies ordered the same distance, one up a 22-degree hill, one along level ground
  const run = (grade) => {
    const ground = { source: 'test', at: (x, z) => ({ h: Math.max(0, z + 20) * grade, water: false, wood: false, road: false }), paceOnGrade: S.paceOnGrade };
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: foot(1), right: foot(1) }, 7, ground);
    bf.g = Object.assign({}, bf.g, { relief: 1 });
    const u = bf.left[0], foe = bf.right[0];
    u.ax = 0; u.az = -20; u.vx = 0; u.vz = -20; foe.ax = 60; foe.az = 60; foe.order = 'hold';
    const start = u.fatigue || 0;
    BF.orderMove(bf, [u], 0, 0);
    let t = 0; while (t < 40 && u.order === 'move') { BF.advanceTactical(bf, 0.05); t += 0.05; }
    return { start, fatigue: u.fatigue || 0, t, state: F.stateOf(u).name, line: F.lineOf(u), z: u.az };
  };
  const hill = run(0.4), level = run(0);
  const calls = []; const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const drew = F.paintBreath(ctx, { fatigue: 0.7 }, 10, 10, 20);
  const src = fs.readFileSync('live/src/game.js', 'utf8');
  if (!p.length && hill.start === 0 && level.start === 0 && level.fatigue === 0 && hill.fatigue > 0.15 && hill.z > -3 && /by the climb$/.test(hill.line) && level.line === 'fresh' && drew && calls.includes('fillRect') && calls.includes('strokeRect') && src.includes('FATIGUE.paintBreath(ctx, tiring'))
    ok(`8 fatigue, on the real advanceTactical: both companies start fresh; twenty units along level ground a company arrives ${level.line} (${level.t.toFixed(0)} s); the same march up a 22-degree hill it arrives ${hill.line} (fatigue ${hill.fatigue.toFixed(2)}, ${hill.t.toFixed(0)} s); the breath (four pips by the banner) draws lit and hollow pips; states ${F.STATES.map((q) => q.name).join(' / ')}`);
  else fail('8 fatigue', JSON.stringify({ p, hill, level, drew }));
}

console.log(bad ? `v1225 FAILED ${bad} / OK ${okN}` : `v1225 OK ${okN}`);
process.exit(bad ? 1 : 0);
