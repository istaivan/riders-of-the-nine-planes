// tools/v1210_harness.mjs - V1210 (12.10) gates. Run: node --import ./tools/register_hooks.mjs tools/v1210_harness.mjs
// 6b BEASTS AS SIEGE ENGINES: the ledger's gates, on the real siege.tick with real Edge Beast units.
import * as SIEGE from '../live/src/siege.js';
import * as FORT from '../live/src/fortcraft.js';
import * as BD from '../live/src/beastdamage.js';
import * as BEAST from '../live/src/beastsiege.js';
import * as STAGE from '../live/src/monsterstage.js';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1210 harness');

const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
const BEASTS = { oculant: 'the Oculant Tyrant', maulwyrm: 'the Maulwyrm', hoarlevian: 'the Hoar-Leviathan', pyrelisk: 'the Pyrelisk', graveregal: 'the Grave-Regal', uncolossus: 'the Un-Colossus' };
const beast = (id, x, z) => mk('left', 9, x, z, 1, { fig: { name: BEASTS[id], id }, men0: 1, men: 1, marks0: 1, marks: 1 });

/** A siege field: attacker left (from -z), defender right behind the wall at +z; `level` picks stockade(1)/fort(2)/fortress(3). */
function field(level, opts = {}) {
  const left = [mk('left', 0, 0, -30, 400)];       // far back: no melee, the wall is the only thing in reach of a beast at the face
  const right = [mk('right', 1, 0, 40, 100)];      // deep inside: out of every beast's reach
  if (opts.beast) left.push(beast(opts.beast, opts.bx || 0, -2));
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {} };
  const K = opts.kind ? FORT.siegeTraits(FORT.byId(opts.kind)) : null;
  const S = SIEGE.makeSiege(bf, Object.assign({ level, defender: 'right', engines: { ram: 0, ladders: 0, onager: opts.onager | 0 }, limit: 9999 }, K ? { kind: K } : {}, opts.siege || {}));
  // the beast stands at the wall's face, where its range reaches the stone
  const b = left.find((u) => u.i === 9);
  if (b) { const wz = SIEGE.wallAt(S, b.ax); b.az = S.s * wz - S.s * 1.5; b.vz = b.az; }
  return { bf, S };
}
const run = (bf, S, seconds, until) => { let t = 0; const dt = 1 / 30; while (t < seconds) { SIEGE.tick(bf, dt); bf.tacticalTime = (bf.tacticalTime || 0) + dt; t += dt; if (until && until()) break; } return t; };
const firstCourse = (S) => S.segs.filter((g) => !g.gate)[0];

// 0. module self-checks
for (const [name, M] of [['beastdamage', BD], ['beastsiege', BEAST]]) { const p = M.selfCheck(); if (p.length) fail(`0 ${name}`, p.join('; ')); else ok(`0 ${name}.selfCheck clean`); }

// 1. recognition: every Edge Beast unit is a beast to beastsiege; a company of men is not
{
  const ids = Object.keys(BEASTS).map((id) => BEAST.beastId(beast(id, 0, 0)));
  if (ids.every((x, i) => x === Object.keys(BEASTS)[i])) ok(`1 beastId recognises all six: ${ids.join(' ')}`); else fail('1 beastId', ids.join(' '));
  if (BEAST.beastId(mk('left', 0, 0, 0, 100)) !== null) fail('1 men', 'a company of men read as a beast');
}

// 2. MAULWYRM vs a STOCKADE course (timber): breaches in < 40 s of field time
{
  const { bf, S } = field(1, { beast: 'maulwyrm' });
  const seg = firstCourse(S); const hp0 = seg.hp;
  const t = run(bf, S, 60, () => S.segs.some((g) => !g.gate && g.breached));
  const br = S.segs.filter((g) => !g.gate && g.breached).length;
  if (br && t < 40) ok(`2 maulwyrm vs stockade (${BD.stuffOf(S)}, ${hp0} hp): BREACH at ${t.toFixed(1)} s, burning courses ${(S.ledger.beast.maulwyrm || {}).burning | 0}, ${(S.ledger.beast.maulwyrm || {}).volleys | 0} breaths`);
  else fail('2 maulwyrm vs stockade', `breached ${br}, t ${t.toFixed(1)} s, course hp ${firstCourse(S).hp.toFixed(1)}, flights ${S.flights.length}, ledger ${JSON.stringify(S.ledger && S.ledger.beast)}`);
}

// 3. HOARLEVIAN vs ICE: 0 hp off the wall, ever
{
  const { bf, S } = field(3, { beast: 'hoarlevian' });
  S.walls.stuff = 'ice';
  const hp0 = S.segs.filter((g) => !g.gate).reduce((a, g) => a + g.hp, 0) + S.towers.reduce((a, t) => a + t.hp, 0);
  run(bf, S, 40);
  const hp1 = S.segs.filter((g) => !g.gate).reduce((a, g) => a + g.hp, 0) + S.towers.reduce((a, t) => a + t.hp, 0);
  const v = (S.ledger && S.ledger.beast && S.ledger.beast.hoarlevian || {}).volleys | 0;
  if (hp1 === hp0 && v > 0) ok(`3 hoarlevian vs ice: ${v} breaths, 0 hp off the wall (an ice fort shrugs it off)`); else fail('3 hoarlevian vs ice', `hp ${hp0} -> ${hp1}, volleys ${v}`);
}

// 3b. HOARLEVIAN vs STONE shatters (x1.2): hp comes off the courses OR the towers (the picker ranges a tower first)
{
  const { bf, S } = field(3, { beast: 'hoarlevian' });
  const sum = () => S.segs.filter((g) => !g.gate).reduce((a, g) => a + g.hp, 0) + S.towers.reduce((a, t) => a + t.hp, 0);
  const hp0 = sum();
  run(bf, S, 30);
  const lost = hp0 - sum();
  if (lost > 0) ok(`3b hoarlevian vs stone: ${lost.toFixed(0)} hp shattered off the wall in 30 s`); else fail('3b hoarlevian vs stone', 'no damage');
}

// 4. UN-COLOSSUS breaks a FORT gate (95 hp) in < 15 s
{
  const { bf, S } = field(2, { beast: 'uncolossus', bx: 0 });
  const b = bf.left.find((u) => u.i === 9); b.ax = S.gate.x; b.vx = b.ax;
  const t = run(bf, S, 30, () => S.gate.broken);
  if (S.gate.broken && t < 15) ok(`4 uncolossus breaks the fort gate (${S.gate.hp0} hp) at ${t.toFixed(1)} s`); else fail('4 uncolossus gate', `broken ${S.gate.broken}, t ${t.toFixed(1)}, gate hp ${S.gate.hp.toFixed(1)}`);
}

// 5. ONE ONAGER still takes ~90 s on a fortress COURSE - unchanged by 12.10 (towers removed so the course is what is ranged)
{
  const { bf, S } = field(3, { onager: 1 });
  for (const tw of S.towers) tw.down = true;
  const t = run(bf, S, 240, () => S.segs.some((g) => !g.gate && g.breached));
  if (t > 45 && t < 180) ok(`5 one onager on a fortress course (${firstCourse(S).hp0 || 200} hp): breach at ${t.toFixed(0)} s (the stone is as it was)`); else fail('5 onager unchanged', `t ${t.toFixed(0)} s`);
}

// 6. MEN against a colossus stride: 120 men lose 10 (.08); braced spearwall 5; toss count 14 airborne max
{
  const lost = BD.menLost('uncolossus', 120), br = BD.menLost('uncolossus', 120, { square: true });
  const t = BD.tossCount(lost, 0), t2 = BD.tossCount(20, 0);
  if (lost === 10 && br === 5 && t.airborne === 10 && t2.airborne === 14) ok(`6 colossus stride on 120 men: ${lost} lost (${t.airborne} airborne, ${t.gores} gored); braced spearwall ${br}; airborne cap ${t2.airborne}`);
  else fail('6 men', `lost ${lost} braced ${br} airborne ${t.airborne}/${t2.airborne}`);
}

// 7. MEN-ONLY FIELD: identical to before - no beast, no ledger, no beast flights
{
  const { bf, S } = field(2, { onager: 1 });
  run(bf, S, 20);
  const beastFlights = S.flights.filter((f) => f.kind === 'beast').length;
  if (!beastFlights && !(S.ledger && S.ledger.beast)) ok('7 a men-only siege raises no beast flight and no beast ledger'); else fail('7 men-only', `${beastFlights} beast flights, ledger ${JSON.stringify(S.ledger)}`);
}

// 8. A FOE IN REACH: the beast fights men (12.06), not stone
{
  const { bf, S } = field(2, { beast: 'oculant' });
  bf.right.push(mk('right', 2, 0, 4, 100));   // a company right under the beast's eye
  const b = bf.left.find((u) => u.i === 9); bf.right[1].az = b.az + 3; bf.right[1].vz = bf.right[1].az;
  run(bf, S, 10);
  const v = (S.ledger && S.ledger.beast && S.ledger.beast.oculant || {}).volleys | 0;
  if (v === 0) ok('8 with a company in reach the Oculant keeps its eye on the men, not the wall'); else fail('8 foe in reach', `${v} wall volleys`);
}

// 9. PYRELISK compounds on one course: the 5th hit > 2x the 1st
{
  const L = { dmg: 1, wallTake: 1 };
  const d0 = BD.wallDamage('pyrelisk', 'stone', L, 1, 0), d4 = BD.wallDamage('pyrelisk', 'stone', L, 1, 4), d40 = BD.wallDamage('pyrelisk', 'stone', L, 1, 40);
  if (d4 > d0 * 2 && d40 <= d0 * 2.5 + 1e-9) ok(`9 pyrelisk still: ${d0.toFixed(1)} -> ${d4.toFixed(1)} on the 5th hit, capped at ${d40.toFixed(1)}`); else fail('9 pyrelisk', `${d0} ${d4} ${d40}`);
}

// 10. THE TOSS with battlefield's REAL killMarks (fx on via the DOM stub): same body count, 14 airborne, corpses laid where they LAND
{
  const { installDom } = await import('./domstub.mjs');
  installDom();
  const BF = await import('../live/src/battlefield.js');
  const BFX = await import('../live/src/beastfx.js');
  const mkU = (side, i, x, z, men) => ({ side, i, ax: x, az: z, men0: men, men, marks0: 24, marks: 24, files: 6, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men' } });
  const company = mkU('right', 1, 4, 0, 120);
  const colossus = Object.assign(mkU('left', 9, 0, 0, 1), { fig: { name: 'the Un-Colossus', id: 'uncolossus' }, marks0: 1, marks: 1 });
  const bf = { seed: 3, left: [colossus], right: [company], units: [colossus, company], corpses: [], tacticalTime: 10, g: {} };
  const plain = { seed: 3, corpses: [], tacticalTime: 10, g: {} }, twin = mkU('right', 1, 4, 0, 120);
  BF.killMarks(plain, twin, 14);
  const airborne = BFX.flingMarks(bf, company, 14, colossus, BF.killMarks);
  const sameMen = company.men === twin.men && bf.corpses.length === plain.corpses.length;
  const far = bf.tossed.filter((p) => Math.hypot(p.x1 - colossus.ax, p.z1 - colossus.az) > Math.hypot(p.x0 - colossus.ax, p.z0 - colossus.az) + 3).length;
  const relaid = bf.tossed.filter((p) => p.corpse).every((p) => p.corpse.x === p.x1 && p.corpse.z === p.z1 && p.corpse.born > 10);
  const carried = bf.tossed.filter((p) => p.corpse).length;
  const mid = BFX.tossedAt(bf.tossed[0], 10 + bf.tossed[0].T / 2);
  const dists = bf.tossed.map((p) => Math.hypot(p.x1 - p.x0, p.z1 - p.z0));
  if (sameMen && airborne === 14 && far >= 12 && relaid && carried === bf.corpses.length && mid.y > 1) ok(`10 THE TOSS: ${airborne} airborne of 14 killed (men ${company.men} = plain ${twin.men}, marks fallen ${bf.corpses.length} = ${plain.corpses.length}, ${carried} carry their corpse, ${airborne - carried} loose); ${far} land > 3 beyond their launch, flung ${Math.min(...dists).toFixed(1)}-${Math.max(...dists).toFixed(1)} lengths, apogee ${mid.y.toFixed(1)} man-lengths; corpses relaid at the landing; ${bf.tossed.filter((p) => p.gore).length} gored`);
  else fail('10 THE TOSS', `sameMen ${sameMen} airborne ${airborne} far ${far} relaid ${relaid} carried ${carried}/${bf.corpses.length} apogee ${mid.y}`);
  // sweep: after T + 0.8 s every particle is gone and the corpses remain
  BFX.tick(bf, 10 + 4); if (bf.tossed.length) fail('10 sweep', `${bf.tossed.length} left`); else ok(`10 sweep: all landed and swept by +4 s, ${bf.corpses.length} corpses remain`);
}

console.log(`v1210 harness ${bad ? 'FAIL ' + bad : 'OK ' + okN}`);
process.exit(bad ? 1 : 0);
