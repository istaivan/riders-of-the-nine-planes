// tools/v1217_harness.mjs - V1217 (12.17, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1217_harness.mjs
// 1. V1217_BEAST_FORT - the lesser beasts at the wall, through the REAL siege.tick: walkers butt timber (never stone), slower than a
//    ram at a gate; flyers silence a wall tower and pull its crew; a man-sized warband does nothing to a wall; no beasts, no change.
import * as SIEGE from '../live/src/siege.js';
import * as BEAST from '../live/src/beastsiege.js';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1217 harness');
{ const p = BEAST.selfCheck(); if (p.length) fail('0 beastsiege', p.join('; ')); else ok('0 beastsiege.selfCheck clean'); }

const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
const wb = (species, i, x, z, men) => mk('left', i, x, z, men, { species, fig: { job: 'wing', name: species } });
/** A siege field: the attacker's main body far back; the beasts set at the wall (atGate: on the gate; else at a course well off it). */
function field(level, beast, opts = {}) {
  const left = [mk('left', 0, 0, -30, 400)], right = [mk('right', 1, 0, 40, 100)];
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {} };
  const S = SIEGE.makeSiege(bf, { level, defender: 'right', engines: { ram: 0, ladders: 0, onager: 0 }, limit: 9999 });
  if (beast) {
    const x = opts.atGate ? S.gate.x : (opts.x != null ? opts.x : S.gate.x + 14);
    const u = wb(beast, 9, x, 0, opts.men || 300);
    const wz = SIEGE.wallAt(S, x); u.az = S.s * wz - S.s * (opts.back || 1.5); u.vz = u.az;
    left.push(u); bf.units.push(u);
  }
  bf.siege = S;
  return { bf, S };
}
const run = (bf, S, secs, until) => { let t = 0; const dt = 1 / 30; while (t < secs) { SIEGE.tick(bf, dt); bf.tacticalTime += dt; t += dt; if (until && until()) break; } return t; };

// 1a. ogres at a STOCKADE gate: broken, but slower than a ram (gate 55 hp / ram 8 hp/s = 6.9 s)
{
  const { bf, S } = field(1, 'ogres', { atGate: true });
  const hp0 = S.gate.hp;
  const t = run(bf, S, 90, () => S.gate.broken);
  const ram = hp0 / 8;
  if (S.gate.broken && t > ram * 1.5 && t < 60) ok(`1a 300 men's weight of ogres break a stockade gate (${hp0} hp) in ${t.toFixed(1)} s - a ram takes ${ram.toFixed(1)}`);
  else fail('1a gate', `broken ${S.gate.broken} t ${t.toFixed(1)} ram ${ram.toFixed(1)} hp ${S.gate.hp.toFixed(1)}`);
}
// 1b. ogres at a STONE course: not a scratch in 60 s; at a TIMBER course: a breach
{
  const st = field(3, 'ogres');
  st.S.walls.stuff = 'stone';
  const segs0 = st.S.segs.map((g) => g.hp);
  run(st.bf, st.S, 60);
  const scratched = st.S.segs.some((g, i) => g.hp < segs0[i]);
  const tb = field(1, 'ogres');
  const t = run(tb.bf, tb.S, 120, () => tb.S.segs.some((g) => !g.gate && g.breached));
  const breached = tb.S.segs.some((g) => !g.gate && g.breached);
  if (!scratched && breached) ok(`1b ogres beat at stone for 60 s and the stone does not care; at a stockade's timber they breach a course in ${t.toFixed(1)} s`);
  else fail('1b matter', `stone scratched ${scratched}, timber breached ${breached} (${t.toFixed(1)} s)`);
}
// 1c. sky-reavers go over for the ENGINE PLACEMENTS: a fort's wall tower silenced; its crew pulled off the wall
{
  const { bf, S } = field(2, 'skyreavers', { x: 0, back: 6 });
  const tw0 = (S.towers || []).filter((t) => !t.down).length;
  const t = run(bf, S, 90, () => (S.towers || []).some((t) => t.down));
  const down = (S.towers || []).filter((t) => t.down).length;
  const led = S.ledger && S.ledger.beast && S.ledger.beast.sky;
  if (tw0 > 0 && down >= 1 && led && led.towers >= 1) ok(`1c a sky-reaver war-band silences a wall tower in ${t.toFixed(1)} s (${down}/${tw0} down); the ledger counts it`);
  else fail('1c flyers', `towers ${tw0} down ${down} t ${t.toFixed(1)} ledger ${JSON.stringify(led)}`);
}
// 1d. a man-sized warband (goblins) and no beasts at all: the wall is untouched by this rule
{
  const g = field(1, 'goblins', { atGate: true });
  const hp0 = g.S.gate.hp;
  run(g.bf, g.S, 30);
  const none = field(1, null);
  const segs0 = none.S.segs.map((s) => s.hp);
  run(none.bf, none.S, 30);
  if (g.S.gate.hp === hp0 && none.S.segs.every((s, i) => s.hp === segs0[i]) && BEAST.lesserRole({ species: 'goblins', fig: { job: 'wing', name: 'goblins' }, men: 300, men0: 300 }) === null)
    ok('1d goblins at the gate do nothing to it (man-sized: no weight); a siege with no beasts is untouched');
  else fail('1d none', `goblin gate ${g.S.gate.hp}/${hp0}`);
}

// 2. V1217_SLOPES - the lie of the land in a fight (Douglas: "fully use the slopes ... true cat and mouse"), on the REAL makeField +
//    advanceTactical and the REAL fieldcraft.meleeFactor; the knob SLOPES_ON off is exactly 12.16
{
  const SL = await import('../live/src/slopes.js'); const BF = await import('../live/src/battlefield.js'); const FC = await import('../live/src/fieldcraft.js');
  const ground = (fn) => ({ source: 'test', label: 'test ground', at: (x, z) => ({ h: fn(x, z), water: false, wood: false, road: false }) });
  const FLAT = ground(() => 0.4), HILL = ground((x, z) => (z > 6 ? 1.6 : z > -2 ? 0.2 * (z + 2) : 0));
  const scene = () => ({ kind: 'host', scale: 'company', left: [0, 1, 2].map(() => ({ men: 160, name: 'foot', job: 'foot' })), right: [0, 1, 2].map(() => ({ men: 150, name: 'foot', job: 'foot' })) });
  const fight = (gr, seed, on) => { SL.setSlopes(on); const bf = BF.makeField(scene(), seed, gr); bf.autoAdvance = true; bf.g.attrition = true; let t = 0, contact = null; while (!bf.resolved && t < 900) { BF.advanceTactical(bf, 1 / 15); t += 1 / 15; if (contact == null && bf.units.some((u) => u.inCombat)) contact = t; } return { rw: bf.resolved === 'defeat' || bf.resolved === 'withdrawn' ? 1 : 0, contact: contact || t, un: bf.resolved ? 0 : 1, men: bf.units.map((u) => u.men) }; };
  const seeds = Array.from({ length: 12 }, (_, i) => 3000 + i * 53);
  const mean = (a, k) => a.reduce((x, r) => x + r[k], 0) / a.length;
  const fOn = seeds.map((s) => fight(FLAT, s, true)), fOff = seeds.map((s) => fight(FLAT, s, false));
  const hOn = seeds.map((s) => fight(HILL, s, true)), hOff = seeds.map((s) => fight(HILL, s, false));
  SL.setSlopes(true);
  if (JSON.stringify(fOn) === JSON.stringify(fOff)) ok(`2a on flat ground the slopes change NOTHING: ${seeds.length} fields identical to 12.16, man for man`); else fail('2a flat', 'a flat field changed');
  const flatR = mean(fOn, 'rw'), hillR = mean(hOn, 'rw');
  if (hillR >= flatR + 0.5) ok(`2b the same 450 men win ${(flatR * 100).toFixed(0)} % on the flat and ${(hillR * 100).toFixed(0)} % holding the hill against 480`); else fail('2b ridge', `flat ${flatR} hill ${hillR}`);
  if (mean(hOn, 'contact') > mean(hOff, 'contact') + 2 && hOn.every((r) => !r.un)) ok(`2c the cat and mouse: the side on the hill walks to its crest and waits - first contact at ${mean(hOn, 'contact').toFixed(0)} s (12.16: ${mean(hOff, 'contact').toFixed(0)} s, it walked down to meet them); every field still ends`);
  else fail('2c hold', `contact on ${mean(hOn, 'contact')} off ${mean(hOff, 'contact')} unresolved ${hOn.filter((r) => r.un).length}`);
  // 2d the charge, on the real meleeFactor: the same horse, the same foot, down the hill and up it
  const g = { g: { relief: 1.7, manH: 1.4 }, ground: HILL, tacticalTime: 0, tick: 0, left: [], right: [] };
  const horse = (z) => ({ side: 'left', ax: 0, az: z, dir: 1, heading: 0, men: 100, men0: 100, clashTimer: 0, fig: { name: 'horse', job: 'horse', kind: 1 } });
  const foot = (z) => ({ side: 'right', ax: 0, az: z, dir: -1, heading: Math.PI, men: 100, men0: 100, clashTimer: 5, fig: { name: 'foot', job: 'foot', kind: 0 } });
  const down = FC.meleeFactor(g, horse(10), foot(-2)), up = FC.meleeFactor(g, horse(-2), foot(10));
  SL.setSlopes(false); const downOff = FC.meleeFactor(g, horse(10), foot(-2)); SL.setSlopes(true);
  if (down > up * 2 && down > downOff) ok(`2d the same charge: down the hill x${down.toFixed(2)}, up it x${up.toFixed(2)} (12.16 gave the downhill one x${downOff.toFixed(2)} - the hill's standing bonus only)`);
  else fail('2d charge', `down ${down} up ${up} downOff ${downOff}`);
  // 2e the missiles and the blasts: farther down, shorter up; a ridge between hides the target and shadows the blast
  const ridge = { g: { relief: 1, manH: 1.4 }, ground: ground((x, z) => (Math.abs(z) < 2 ? 4 : 0)) };
  const rDown = SL.reachFactor(g, { ax: 0, az: 10 }, { ax: 0, az: -4 }), rUp = SL.reachFactor(g, { ax: 0, az: -4 }, { ax: 0, az: 10 });
  if (rDown > 1.2 && rUp < 0.85 && SL.maskedUnits(ridge, { ax: 0, az: -8 }, { ax: 0, az: 8 }) && SL.blastFactor(ridge, 0, -8, 0, 8) === SL.BLAST_SHADOW && !SL.maskedUnits(g, { ax: 0, az: 10 }, { ax: 0, az: -4 }))
    ok(`2e a shot reaches x${rDown.toFixed(2)} down the hill and x${rUp.toFixed(2)} up it; a ridge between hides the target and shadows an Essence blast to x${SL.BLAST_SHADOW}`);
  else fail('2e missiles', `down ${rDown} up ${rUp}`);
}

// 3. V1217_FORT_SITING - the research first (cited doc), then a siting for every one of fortcraft's kinds
{
  const fs = await import('node:fs'); const path = await import('node:path'); const url = await import('node:url');
  const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
  const FS = await import('../live/src/fortsiting.js'); const FORT = await import('../live/src/fortcraft.js');
  const doc = fs.readFileSync(path.join(ROOT, 'docs/FORT_SITING_RESEARCH_v12_17.md'), 'utf8');
  const cites = (doc.match(/\]\(https?:\/\//g) || []).length;
  const n = (FORT.FORTIFICATIONS || []).length, p = FS.selfCheck();
  const counts = Object.entries(FS.BY_CLASS).map(([c, ids]) => `${c} ${ids.length}`).join(', ');
  if (!p.length && cites >= 8 && Object.keys(FS.SITING).length === n) ok(`3 the siting research (${cites} cited sources) gives all ${n} fort kinds a siting: ${counts}`);
  else fail('3 siting', `${p.join('; ')} cites ${cites} sited ${Object.keys(FS.SITING).length}/${n}`);
}

console.log(bad ? `v1217 harness FAILED ${bad} (ok ${okN})` : `v1217 harness OK ${okN}`);
process.exit(bad ? 1 : 0);
