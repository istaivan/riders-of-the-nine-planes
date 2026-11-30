// tools/v1236_harness.mjs - Riders 12.36 (Claude Opus 5.5, 2026-11-17). Every gate on the REAL modules; measurements in the lines.
//  1. the self-checks of every module 12.36 touched
//  2. V1236_PURSUIT + V1236_DEFEAT_FELT on a REAL Game: a crushing defeat costs the field and the house what it should; both knobs off = 12.35
//  3. a WON field: the foe ridden down, the house's spirit up, "bloodied" and not "the rout" (V1236_FIELD_RULES)
//  4. V1236_SWEEP_TURN + V1236_TAIL_WEAPON: a wyrm pressed on its flank swings and sweeps (staged flank, three seeds); knob off, never
//  5. V1236_WORKS_HOLD: no work falls to one stone (the 12.32 storms); knob off, they do
//  6. V1236_MOAT_RING + V1236_WATER_WAY: the ditch rings a composite; the citadel's own ditch; a leat in and a spill out; a lake joined
//  7. V1236_MOAT_LEVEL: water lies level - with the water below, the uphill reaches stand dry and the card says so
//  8. V1236_TERRACES + V1236_ABUT: per-terrace cut against 12.25's one platform; every course level on its own footing; the mountain abutted
//  9. V1236_AUDIT_SIGHT: the composite audit sees a ward that leaves the circuit
// 10. a storm on the terraced ground still ends
// Run: node --import ./tools/register_hooks.mjs tools/v1236_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const PU = await import('../live/src/pursuit.js');
const TS = await import('../live/src/tailstrike.js');
const WATER = await import('../live/src/fortwater.js');
const STEEP = await import('../live/src/steepground.js');
const EMPL = await import('../live/src/fortemplacements.js');
const FOOTC = await import('../live/src/fortcomposite.js');
const LEVYF = await import('../live/src/levyfolk.js');
const CHASM = await import('../live/src/chasm.js');
const RIVER = await import('../live/src/river.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const BG = await import('../live/src/battleground.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');
const SINEWS = await import('../live/src/sinews.js');
const COLUMN = await import('../live/src/column.js');
const HOSTS = await import('../live/src/hosts.js');
const C = await import('./surface_contact.mjs');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');
const { OW_W, OW_H } = await import('../live/src/overworld.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
const r2 = (v) => Math.round(v * 100) / 100;
console.log('v1236 harness');
const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
const compositeK = (baseId, tier) => Object.assign({}, K(baseId), { composite: FOOTC.planFor(tier >= 32 ? { capital: true, stage: 6, seed: 'v1236' } : tier >= 16 ? { capital: true, stage: 4, seed: 'v1236' } : { seat: true, held: true, stage: 4, seed: 'v1236' }) });

// ---- 1 ----
{
  const p = [].concat(CHASM.selfCheck(), PU.selfCheck(), TS.selfCheck(), WATER.selfCheck(), STEEP.selfCheck(), FOOTC.selfCheck(), LEVYF.selfCheck(), EMPL.selfCheck ? EMPL.selfCheck() : []);
  if (!p.length) ok('1 self-checks clean: chasm, pursuit, tailstrike (incl. the swing), fortwater, steepground, fortcomposite, levyfolk, fortemplacements');
  else fail('1 self', JSON.stringify(p).slice(0, 400));
}

// ---- 2, 3: a real Game ----
function boot(seed) {
  const dom = globalThis.__riderDom; dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const proto = (g.muster && g.muster[0]) || { name: 'a spearman', hp: 10, hpMax: 10 };
  while ((g.muster || []).length < 30) (g.muster = g.muster || []).push({ ...proto, id: `pm${g.muster.length}`, hp: 10, hpMax: 10 });
  if (g.ascent && (g.ascent.power | 0) < 30) g.ascent.power = 30;
  if (g.greatGame && g.greatGame.syncPlayer) g.greatGame.syncPlayer(g.ascent);
  for (const rg of regionsOf(g.reach, 'reach')) { g.regionId = rg.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  return g;
}
function fieldOf(hostMen, seed = 4242) {
  const g = boot(seed);
  const foe = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && !l.ruined);
  const pl = g.greatGame.playerLord;
  const before = { power: g.ascent.power | 0, spirit: SINEWS.moraleOf(pl), favour: g.greatGame.lords.filter((l) => !l.isPlayer).reduce((s, l) => s + (l.favour | 0), 0) };
  const said = []; const push0 = g.pushLog.bind(g); g.pushLog = (m, ...rest) => { said.push(String(m)); return push0(m, ...rest); };
  g.openHostField({ id: 'h', kind: 'house', owner: foe.id, ownerName: foe.name, men: hostMen, tier: HOSTS.tierOf(hostMen).id }, foe);
  const bf = g.cut3d.bf; g.cut3d.started = true; bf.autoAdvance = true;
  const men0 = bf.left.reduce((s, u) => s + (u.men | 0), 0);
  for (let i = 0; i < 12000 && !bf.resolved; i++) BF.advanceTactical(bf, 0.05);
  g.combatLeave();
  const men1 = bf.left.reduce((s, u) => s + Math.max(0, u.men | 0), 0);
  const ids = Array.from(pl.holdings || []); const rec = g.greatGame.countryside && g.greatGame.countryside.regions && ids.length ? g.greatGame.countryside.regions[ids[0]] : null;
  return { resolved: bf.resolved, lost: (men0 - men1) / Math.max(1, men0), power0: before.power, power1: g.ascent.power | 0, spirit0: before.spirit, spirit1: SINEWS.moraleOf(pl),
    favour0: before.favour, favour1: g.greatGame.lords.filter((l) => !l.isPlayer).reduce((s, l) => s + (l.favour | 0), 0), regard: rec ? ((rec.regard || {}).you | 0) : null, said, pursuit: bf.pursuit };
}
{
  const on = fieldOf(25000);
  PU.setPursuit(false); PU.setFelt(false);
  let off; try { off = fieldOf(25000); } finally { PU.setPursuit(true); PU.setFelt(true); }
  const cost = on.said.find((l) => /THE COST OF THE FIELD/.test(l)) || '';
  if (on.resolved === 'defeat' && on.lost >= 0.6 && on.power1 <= on.power0 * 0.5 && on.spirit1 < on.spirit0 && on.favour1 < on.favour0 && on.regard != null && on.regard < 0 && cost
      && off.lost <= 0.35 && off.power1 >= off.power0 * 0.65)
    ok(`2 a defeat by a host six times larger: the field lost ${Math.round(on.lost * 100)}% after the pursuit (12.35: ${Math.round(off.lost * 100)}%), power ${on.power0} -> ${on.power1} (12.35: ${off.power0} -> ${off.power1}), spirit ${on.spirit0} -> ${on.spirit1}, rivals' favour ${on.favour0} -> ${on.favour1}, the levy's country's regard ${on.regard}; "${cost.slice(0, 90)}..."`);
  else fail('2 defeat', JSON.stringify({ on: { ...on, said: on.said.slice(-6) }, off: { ...off, said: [] } }).slice(0, 900));
}
{
  const w = fieldOf(1500);
  const rout = w.said.some((l) => /badly beaten from the rout/.test(l)), blood = w.said.some((l) => /left you bloodied/.test(l));
  if (w.resolved === 'victory' && !rout && blood && w.spirit1 > w.spirit0 && w.pursuit && w.pursuit.side === 'right' && w.pursuit.cut > 0)
    ok(`3 a won field: the foe ridden down (${w.pursuit.cut} more), spirit ${w.spirit0} -> ${w.spirit1}, the rider "bloodied", not "the rout" (the field's result rules, not the forecast)`);
  else fail('3 victory', JSON.stringify({ resolved: w.resolved, rout, blood, s0: w.spirit0, s1: w.spirit1, pursuit: w.pursuit }));
}

// ---- 4 ----
{
  const wing = (kind, strength) => ({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
  const run = (seed, turn) => {
    TS.setSweepTurn(turn);
    try {
      const bf = BF.makeField(CUT.hostScene([wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.horse, 2)], [wing(BATTLE.WING.foot, 3), wing(BATTLE.WING.foot, 3), wing(BATTLE.WING.foot, 2)], 'l', 'r', {}), seed, null);
      const horse = bf.left.filter((u) => u.fig && (u.fig.kind | 0) === BATTLE.WING.horse); for (const u of horse) u.mount = 'writwyrm';
      let placed = null, t0 = 0, f0 = 0, seen = 0, flankSwept = 0;   // V1241_SWEEP_CLAIM - sweeps that reached the flanker
      for (let i = 0; i < 2400 && !bf.resolved; i++) {
        BF.advanceTactical(bf, 0.05);
        const now = (bf.tailLedger || {}).sweeps | 0;
        if (placed && now > seen) {
          const reach = TS.TAIL.sweepReach * ((bf.g && bf.g.contact) || 2.6) + 0.6;
          if (horse.some((h) => Math.hypot(placed.ax - h.ax, placed.az - h.az) <= reach && TS.offHeading(h, placed) > TS.TAIL.sweepArc)) flankSwept++;
        }
        seen = now;
        if (!placed) {
          const u = horse.find((h) => h.men > 0 && h.inCombat);
          if (u && (u._combatT = (u._combatT || 0) + 0.05) > 1) {
            const f = bf.right.filter((x) => x.men > 0 && !x.broken && x !== u.combatTarget).sort((a, b) => Math.hypot(a.ax - u.ax, a.az - u.az) - Math.hypot(b.ax - u.ax, b.az - u.az))[0];
            if (f) { const H = (u.heading || 0) + (70 * Math.PI) / 180; f.ax = u.ax + Math.sin(H) * 3.2; f.az = u.az + Math.cos(H) * 3.2; f.vx = f.ax; f.vz = f.az; placed = f; t0 = bf.tacticalTime; f0 = f.men; }
          }
        } else if (bf.tacticalTime - t0 > 10) break;
      }
      const led = bf.tailLedger || {};
      return { pivots: led.pivots | 0, sweeps: led.sweeps | 0, flankSwept, lost: placed ? f0 - placed.men : 0 };
    } finally { TS.setSweepTurn(true); }
  };
  const rows = [101, 9001, 350311].map((sd) => ({ on: run(sd, true), off: run(sd, false) }));
  if (TS.sweepShareNow() === TS.SWEEP_WEAPON && rows.every((x) => x.on.pivots >= 1 && x.on.sweeps >= 1 && x.off.pivots === 0 && x.off.flankSwept === 0 && x.on.lost > x.off.lost))
    ok(`4 a wyrm pressed on its flank swings and sweeps (pivots ${rows.map((x) => x.on.pivots).join('/')}); the flanker loses ${rows.map((x) => Math.round(x.on.lost)).join('/')} men in 10 s against ${rows.map((x) => Math.round(x.off.lost)).join('/')} with the swing off; the sweep is ${TS.SWEEP_WEAPON} s of the wing's melee; knob off: 0 swings, the flanker never swept (rear sweeps at foes already behind: ${rows.map((x) => x.off.sweeps).join('/')})`);
  else fail('4 sweep', JSON.stringify(rows));
}

// ---- 5 ----
{
  const FLAT = { source: 'test', label: 'test', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
  const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
  const storm = (planeId) => {
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: foot(6), right: foot(4, 160) }, 9001, FLAT); bf.autoAdvance = true; bf.g.attrition = true;
    const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId, engines: { ram: 1, ladders: 2, tower: 1, onager: 2, ballista: 1 }, kind: K('concentric'), limit: 600 });
    const W = S.emplacements || []; const prev = W.map((e) => e.hp); const blows = W.map(() => 0); const fellAfter = [];
    for (let t = 0; t < 180 && !bf.resolved && !S.result; t += 0.05) {
      SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05);
      W.forEach((e, i) => {
        if (prev[i] == null) return;
        const tw = e.towerIdx != null && S.towers && S.towers[e.towerIdx] && S.towers[e.towerIdx].down;
        if (prev[i] - e.hp >= 3) blows[i]++;
        if (e.down) { if (!tw) fellAfter.push(blows[i]); prev[i] = null; } else prev[i] = e.hp;
      });
    }
    return fellAfter;
  };
  const on = storm('nodes').concat(storm('material'));
  EMPL.setWorksHold(false);
  let off; try { off = storm('nodes').concat(storm('material')); } finally { EMPL.setWorksHold(true); }
  if (on.length && on.every((n) => n >= 2) && off.some((n) => n <= 1))
    ok(`5 the works hold: ${on.length} works fell in the two storms, each after ${Math.min(...on)}-${Math.max(...on)} heavy blows; with the knob off ${off.filter((n) => n <= 1).length} of ${off.length} fell to one`);
  else fail('5 works', JSON.stringify({ on, off }));
}

// ---- 6, 7 ----
const Gr = (fn, wet) => ({ source: 'test', label: 'test', at: (x, z) => ({ h: fn(x, z), water: !!(wet && wet(x, z)), wood: false, road: false }) });
const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 });
const toy = (ground) => { const left = [mk('left', 0, -6, -30, 400)], right = [mk('right', 1, 0, 30, 100)]; return { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1.7, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground }; };
const besiege = (ground, k) => { const bf = toy(ground); const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 1, ladders: 1 }, kind: k, limit: 9999 }); return { bf, S }; };
function ringShare(bf, S) {
  const pts = S.foot.outer.pts; let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  let n = 0, d = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 1e-6)) continue;
    const tx = (b[0] - a[0]) / L, tu = (b[1] - a[1]) / L, nx = area > 0 ? tu : -tu, nu = area > 0 ? -tx : tx;
    for (let s = 0; s < L; s += 1) { const c = bf.ground.at(a[0] + tx * s + nx * 2.9, S.s * (a[1] + tu * s + nu * 2.9)); n++; if (c && c.moat) d++; }
  }
  return d / Math.max(1, n);
}
{
  const RIVER = () => Gr((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6), LAKE = () => Gr((x, z) => (x > 34 ? 0.12 : 0.4), (x, z) => x > 34), DRY = () => Gr(() => 0.4);
  const rows = [];
  for (const tier of [8, 16, 32]) {
    const r = besiege(RIVER(), compositeK('wasserburg', tier)), l = besiege(LAKE(), compositeK('concentric', 16)), dd = besiege(DRY(), compositeK('wasserburg', tier));
    rows.push({ tier, share: ringShare(r.bf, r.S), ring: r.S.moat.ring, lake: l.S.moat.ring, dry: dd.S.moat });
  }
  WATER.setMoatRing(false);
  let old; try { const o = besiege(RIVER(), compositeK('wasserburg', 16)); old = ringShare(o.bf, o.S); } finally { WATER.setMoatRing(true); }
  if (rows.every((x) => x.share >= 0.9 && x.ring.wetReaches === x.ring.reaches && x.ring.leat > 0 && x.ring.spill > 0 && x.lake.merged > 0 && !x.dry.wet) && rows.some((x) => x.ring.ward > 0) && old <= 0.35)
    ok(`6 the ring: the ditch on ${rows.map((x) => Math.round(x.share * 100)).join('/')}% of the 8/16/32-work circuits (12.35: ${Math.round(old * 100)}%); by a river every reach wet, a leat in (${rows[0].ring.leat} nodes) and a spill out (${rows[0].ring.spill}); the citadel's own ditch (${rows.map((x) => x.ring.ward).join('/')} nodes); beside a lake the ring JOINS it (${rows[0].lake.merged} nodes); on dry ground dry`);
  else fail('6 ring', JSON.stringify({ rows, old }).slice(0, 900));
}
{
  // the ground rises behind the fort; the river is below the front: the front reaches can be dug to it, the back ones cannot
  const HILL = Gr((x, z) => (z < -6 ? 0.12 : 0.4 + Math.max(0, z - 10) * 0.025), (x, z) => z < -6);
  const h = besiege(HILL, compositeK('wasserburg', 16));
  const R = h.S.moat.ring, dryLine = h.S.lines.find((l) => /stand(s)? dry above the water/.test(l));
  const front = h.bf.ground.at(0.5 + 8, h.S.s * (SIEGE.wallAt(h.S, 8.5) - 2.9));
  if (R && R.wetReaches > 0 && R.dryReaches > 0 && dryLine && front.water)
    ok(`7 water lies level: on a field rising behind the fort, ${R.wetReaches} reaches wet at the river's level and ${R.dryReaches} stand dry above it; the card: "${dryLine.slice(0, 70)}"`);
  else fail('7 level', JSON.stringify({ R, lines: h.S.lines, front }).slice(0, 700));
}

// ---- 8, 10 ----
const grid = (fill, put) => { const g = Array.from({ length: OW_H }, () => new Array(OW_W).fill(fill)); for (const [x, y, id] of put || []) g[y][x] = id; return g; };
const column = (x, id) => Array.from({ length: OW_H }, (_, y) => [x, y, id]);
const SLOPE = grid('plains', [...column(31, 'hills'), ...column(32, 'mountain'), ...column(33, 'mountain')]);
const steepGround = (seed = 7) => { const march = { tiles: SLOPE }; return STEEP.steepen(BG.reachGround(march, 30, 20, seed), march, 30, 20, seed); };
const footOf = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
const real = (ground) => { const bf = BF.makeField({ kind: 'host', scale: 'company', left: footOf(5), right: footOf(2, 160) }, 9001, ground); bf.autoAdvance = true; bf.g.attrition = true; return bf; };
{
  const rows = [];
  for (const [id, tier] of [['castrum', 0], ['wasserburg', 0], ['concentric', 16], ['wasserburg', 32]]) {
    const bf = real(steepGround());
    const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: tier ? compositeK(id, tier) : K(id), limit: 300 });
    const P = S.platform, fresh = steepGround(), ox = (S.conform && S.conform.ox) || 0, oz = (S.conform && S.conform.oz) || 0;
    let cut = 0, oneCut = 0;
    for (const b of P.bands || []) { if (b.abut) continue; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const x = P.axis === 'x' ? b.a + ((b.b - b.a) * i) / 8 : P.x - P.halfX + (2 * P.halfX * i) / 8, z = P.axis === 'x' ? P.z - P.halfZ + (2 * P.halfZ * j) / 8 : S.s * (b.a + ((b.b - b.a) * j) / 8); cut = Math.max(cut, fresh.heightAt(x + ox, z + oz) - b.level); } }
    let sum = 0, n = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { sum += fresh.heightAt(P.x + (i / 3) * P.halfX + ox, P.z + (j / 3) * P.halfZ + oz); n++; }
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) oneCut = Math.max(oneCut, fresh.heightAt(P.x + (i / 6) * P.halfX + ox, P.z + (j / 6) * P.halfZ + oz) - sum / n);
    // the stepped curtain, bay by bay: each course on its OWN footing (inside its span), towers, the gate, the plaza
    const H = (x, z) => STEEP.fieldHeight(bf, x, z), s = S.s, bodies = [];
    // the stair between two terraces is one node of the steep ground's 0.5-pace lattice either side of the joint (the node ON the joint
    // averages the two levels): each bay is judged on its own footing up to the stair's edge, joint +/- 1.0 (end body at 1.0, radius 0.5)
    for (const g of S.segs) { if (g.cliff) continue; for (const [w, x] of [['west', g.x0 + 1.0], ['middle', (g.x0 + g.x1) / 2], ['east', g.x1 - 1.0]]) { const z = s * SIEGE.wallAt(S, x); bodies.push({ name: `course ${g.i} ${w}`, x, z, r: 0.5, baseY: H(x, z) }); } }
    for (const [i, t] of S.towers.entries()) { if (S.segs.some((g) => g.cliff && t.x >= g.x0 && t.x <= g.x1)) continue; const z = s * SIEGE.wallAt(S, t.x); bodies.push({ name: `tower ${i}`, x: t.x, z, r: 1.2, baseY: H(t.x, z) }); }
    { const z = s * SIEGE.wallAt(S, S.gate.x); bodies.push({ name: 'gate', x: S.gate.x, z, r: 1.5, baseY: H(S.gate.x, z) }); }
    bodies.push({ name: 'plaza', x: S.plaza.x, z: S.plaza.z, r: 3, baseY: H(S.plaza.x, S.plaza.z) });
    const rep = C.contactReport(H, bodies);
    const abut = S.segs.filter((g) => g.abut).length;
    rows.push({ id: tier ? `${id}-${tier}` : id, bands: (P.bands || []).length, cutMen: r2(cut / 1.4), oneMen: r2(oneCut / 1.4), bad: rep.bad.length, badNames: rep.bad.slice(0, 3).map((b) => `${b.name} ${r2(b.sunk)}/${r2(b.float)}`), abut, abutCliff: S.segs.filter((g) => g.abut).every((g) => g.cliff), line: S.lines.some((l) => /THE FORT STANDS ON ITS TERRACES/.test(l)) });
  }
  STEEP.setTerraces(false);
  let one; try { const bf = real(steepGround()); const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 1 }, kind: K('castrum'), limit: 300 }); one = S.platform && !S.platform.bands; } finally { STEEP.setTerraces(true); }
  if (rows.every((x) => x.bands >= 3 && x.cutMen <= 3.4 && x.cutMen <= 0.5 * x.oneMen && x.bad === 0 && x.abut > 0 && x.abutCliff && x.line) && one)
    ok(`8 the terraces: deepest cut per terrace ${rows.map((x) => `${x.id} ${x.cutMen}`).join(', ')} men (one platform ${rows.map((x) => x.oneMen).join('/')}); every course level on its own footing to the one-node stair at each joint, towers, gate and plaza (0 fail); the mountain abutted (${rows.map((x) => x.abut).join('/')} courses the rock); knob off: one platform`);
  else fail('8 terraces', JSON.stringify({ rows, one }).slice(0, 900));
}
{
  const foot = FOOTC.compose({ tier: 8, seed: 3, family: 'material', elements: FOOTC.pickElements(8, 'material', () => 0.37, false) }, 24, 8);
  const clean = FOOTC.audit(foot).filter((x) => /leave the circuit/.test(x)).length;
  const w = foot.inner[0]; const saved = w.pts.map((p) => p.slice()); w.pts[0] = [w.pts[0][0], foot.backZ + 3];
  const seen = FOOTC.audit(foot).filter((x) => /leave the circuit/.test(x)).length; w.pts = saved;
  if (clean === 0 && seen > 0) ok('9 the composite audit sees a ward point 3 paces outside the circuit (it compared an object to a number before 12.36), and a true composite passes');
  else fail('9 audit', JSON.stringify({ clean, seen }));
}
{
  const bf = real(steepGround());
  SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K('castrum'), limit: 300 });
  let t = 0; for (; t < 320 && !bf.resolved && !bf.siege.result; t += 0.05) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); }
  const res = bf.siege.result || bf.resolved;
  if (res && bf.siege.platform && bf.siege.platform.bands) ok(`10 a storm on the terraced ground ends: ${res} at ${Math.round(t)} s`);
  else fail('10 storm', JSON.stringify({ res, t }));
}

// ---- 11: V1236_CHASM_BRIDGES on the field ----
{
  const wing = (kind, strength) => ({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
  const rows = [];
  for (const span of Object.keys(CHASM.SPANS)) {
    const bf = BF.makeField(CUT.hostScene([wing(BATTLE.WING.foot, 4), wing(BATTLE.WING.horse, 2)], [wing(BATTLE.WING.foot, 3), wing(BATTLE.WING.foot, 2)], 'l', 'r', {}), 101, null);
    const r = RIVER.layRiver(bf, { planeId: 'material', attacker: 'left', chasm: { why: 'gorge', span } });
    let off = 0, on = 0, i = 0;
    for (; i < 6000 && !bf.resolved && !r.result; i++) {
      RIVER.before(bf); BF.advanceTactical(bf, 0.05); RIVER.tick(bf, 0.05);
      for (const u of bf.units) { if (!(u.men > 0) || u.withdrawn) continue; if (Math.abs(u.az - r.z) < r.w / 2 - 0.3) { if (Math.abs(u.ax - r.bridge) <= r.span.w / 2 + 0.3) on++; else off++; } }
    }
    const c = bf.ground.at(10, r.z), b = bf.ground.at(r.bridge, r.z);
    rows.push({ span, chasm: r.laws.kind === 'chasm' && r.ford == null && c.chasm && c.h <= (r.lipH || 0.36) - 3, deck: !!b.road && b.pace === r.span.pace, on, off, end: !!(r.result || bf.resolved), t: Math.round(i * 0.05), line: /THE GORGE/.test(r.lines[0] || '') });   // V1238_H1236 - the cleft is cut DEPTH men below its lips now (12.36: h == 0)
  }
  if (rows.every((x) => x.chasm && x.deck && x.on > 0 && x.off === 0 && x.end && x.line))
    ok(`11 the chasm on the field, five spans (${rows.map((x) => `${x.span} ${x.t} s`).join(', ')}): no ford; the cleft carved; the span carries the road at its own pace (the chain 0.7); ${rows.reduce((a, x) => a + x.on, 0)} company-steps crossed on the spans and 0 in the cleft off them`);
  else fail('11 chasm field', JSON.stringify(rows));
}
// ---- 12: the March justifies it; THE OPENING FLIGHT ----
{
  const g = boot(5150);
  const m = g.march, x = 10, y = 10;
  m.x = x; m.y = y;
  m.tiles[y][x] = 'road'; m.tiles[y - 1][x] = 'mountain'; m.tiles[y + 1][x] = 'mountain'; m.tiles[y][x - 1] = 'plains'; m.tiles[y][x + 1] = 'plains';
  const ch = g.chasmAt(m, x, y);
  const saved = m.tiles[y][x + 1]; m.tiles[y][x + 1] = 'water'; const notRiver = g.chasmAt(m, x, y); m.tiles[y][x + 1] = saved;
  const opened = g.openRiverBattle({ lord: null, name: 'the bandits', strength: 3, riderCrosses: true, at: { x, y }, chasm: ch });
  const c3 = g.cut3d, r = c3 && c3.bf && c3.bf.river;
  const keep = c3 && c3.intro ? Object.assign({}, c3.intro.keep) : null;
  let mid = null, after = null;
  if (c3 && c3.intro) {
    c3.intro.t0 = performance.now() - 500; g.flyIntro(c3);   // early in the flight: low, at the start of its turn
    const h0 = c3.cam.heading, eye0 = c3.cam.h;
    c3.intro.t0 = performance.now() - 3500; g.flyIntro(c3);
    mid = { turned: Math.abs(c3.cam.heading - h0), climbed: c3.cam.h - eye0, pitch: c3.cam.pitch };
    c3.intro.t0 = performance.now() - 9000; g.flyIntro(c3);
    after = { intro: c3.intro, heading: c3.cam.heading, pitch: c3.cam.pitch };
  }
  if (ch && ch.why === 'gorge' && notRiver === null && opened && r && r.chasm && mid && mid.turned > 1 && mid.climbed > 3 && after && after.intro === null && keep && Math.abs(after.heading - keep.heading) < 1e-9 && Math.abs(after.pitch - keep.pitch) < 1e-9)
    ok(`12 the March justifies it: a road between two mountains is a gorge (a river square is not); the battle opens over ${r.span.name} with THE OPENING FLIGHT - mid-flight the camera has turned ${mid.turned.toFixed(2)} rad round the far tower and climbed ${mid.climbed.toFixed(1)} since its first half second; when it is done the view is the one it had`);
  else fail('12 chasm game', JSON.stringify({ ch, notRiver, opened, chasm: r && r.chasm, mid, after, keep, cause: g._battleCause }));
}

console.log(bad ? `v1236 FAILED ${bad} / OK ${okN}` : `v1236 OK ${okN}`);
process.exit(bad ? 1 : 0);
