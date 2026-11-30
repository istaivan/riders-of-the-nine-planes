/* Riders 12.41. Exercise changing orders through the same field and siege ticks used in play. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const load = (file) => import(pathToFileURL(resolve(file)).href);
(await load('tools/domstub.mjs')).installDom();
const BF = await load('live/src/battlefield.js');
const SIEGE = await load('live/src/siege.js');
const FORT = await load('live/src/fortcraft.js');
const flat = () => ({ h: 0.4 });
const foot = () => ({ men: 220, name: 'foot', job: 'foot' });
function field(at = flat, counts = [1, 2]) {
  const bf = BF.makeField({ kind: 'host', scale: 'company',
    left: Array.from({ length: counts[0] }, foot), right: Array.from({ length: counts[1] }, foot) }, 9001, { source: 'test', at });
  bf.tacticsA = bf.tacticsB = 70;
  for (const u of bf.units) u.reserve = false;
  return bf;
}
function place(u, x, z, heading = Math.PI) {
  u.ax = u.vx = x; u.az = u.vz = z; u.heading = heading;
}
function fieldTick(bf) { BF.advanceTactical(bf, 0.05); }
function think(bf) {
  const before = bf._brainAt;
  for (let i = 0; i < 14; i++) { fieldTick(bf); if (bf._brainAt !== before) return; }
  assert.fail('the running field missed its decision');
}
function siegeOf(engines) {
  const bf = field(flat, [6, 3]);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines,
    kind: FORT.siegeTraits(FORT.FORTIFICATIONS.find((f) => f.id === 'castrum')), limit: 600 });
  return { bf, S };
}
function siegeStep(bf) { SIEGE.before(bf); fieldTick(bf); SIEGE.tick(bf, 0.05); }
const cases = [];
function check(name, run) { cases.push([name, run]); }
check('a dead or departed attack target releases its order and the company moves toward a live foe', () => {
  for (const loss of ['men', 'broken', 'withdrawn', 'removed']) {
    const bf = field(), [u] = bf.left, [old, next] = bf.right;
    place(u, 0, -10, 0); place(old, -8, 4); place(next, 8, 4);
    BF.orderAttack(bf, [u], old);
    if (loss === 'removed') { bf.right.splice(bf.right.indexOf(old), 1); bf.units.splice(bf.units.indexOf(old), 1); }
    else if (loss === 'men') old.men = 0;
    else old[loss] = true;
    const x = u.ax;
    think(bf); think(bf);
    assert.ok(u.targetUnit === next && !u._playerOrder && u.ax > x, loss);
  }
});
check('a new move supersedes the old follow-up and a living player attack survives a better alternative', () => {
  const bf = field(), [u] = bf.left, [a, b] = bf.right;
  place(u, 0, -12, 0); place(a, -5, 6); place(b, 3, 4, 0);
  u.thenAttack = b; u._resume = b;
  BF.orderMove(bf, [u], u.ax, u.az);
  fieldTick(bf); fieldTick(bf);
  assert.ok(!u.thenAttack && !u._resume && u.targetUnit !== b);
  BF.orderAttack(bf, [u], a); think(bf);
  assert.ok(u.targetUnit === a && u._playerOrder);
});
check('separated companies disengage while their former opponent is still alive', () => {
  const bf = field(), [u] = bf.left, [old] = bf.right;
  place(u, 0, 0, 0); place(old, 0, 1); place(bf.right[1], 14, 15);
  fieldTick(bf); assert.ok(u.inCombat && u.combatTarget === old);
  place(old, 0, 18);
  fieldTick(bf); assert.ok(!u.inCombat && !u.combatTarget);
});
check('a changed facing shifts the AI attack and an equal offer keeps the current target on either side', () => {
  for (const side of ['left', 'right']) {
    const bf = field(flat, side === 'left' ? [1, 2] : [2, 1]);
    const [u] = bf[side], [a,b] = bf[side === 'left' ? 'right' : 'left'];
    const dir = side === 'left' ? 1 : -1, front = dir === 1 ? Math.PI : 0;
    place(u, 0, -10*dir, front + Math.PI); place(a,-4,6*dir,front); place(b,4,6*dir,front);
    u.order = 'attack'; u.targetUnit = a; a._playerOrder = b._playerOrder = true;
    a.order = b.order = 'move'; a.targetX=a.ax; a.targetZ=a.az; b.targetX=b.ax; b.targetZ=b.az;
    think(bf); assert.ok(u.targetUnit === a, 'equal');
    b.heading = front + Math.PI; bf._brainAt = null;
    think(bf); assert.ok(u.targetUnit === b, side + ' rear');
  }
});
check('a changed slope and a slow approach independently change the preferred target', () => {
  for (const change of ['height','mire']) {
    let changed = false;
    const bf = field((x,z) => ({ h: changed && change === 'height' && z > 3 ? (x < 0 ? 1.1 : 0) : 0.45,
      mire: changed && change === 'mire' && x < -0.5, water: changed && change === 'mire' && x < -0.5 }));
    const [u] = bf.left, [a,b] = bf.right;
    place(u,0,-10,0); place(a,-4,6); place(b,4,6);
    u.order='attack'; u.targetUnit=a;
    think(bf); assert.ok(u.targetUnit === a, 'before ' + change);
    changed = true; bf._brainAt=null; think(bf);
    assert.ok(u.targetUnit === b, change);
  }
});
check('a broken gate and a destroyed return wall retire the actual work while its crew is still approaching', () => {
  for (const id of ['ram','ladders']) {
    const { bf, S } = siegeOf({ ram: 1, ladders: 1, onager: 0 });
    const e = S.engines.find((q) => q.id === id);
    const u = e.unit; place(u, -2, -14, 0);
    if (id === 'ram') { S.gate.hp = 0; S.gate.broken = true; }
    else {
      const ret = S.returns.find((r) => !r.inner && !r.gate); assert.ok(ret);
      e.rseg = ret; ret.hp = 0; ret.breached = true;
      e.work = 0.97 * SIEGE.ENGINES.ladders.climb;
    }
    for (let i=0;i<4;i++) siegeStep(bf);
    assert.ok(e.done && !u._playerOrder, id);
  }
});
check('a ruined piece releases the live company walking to collect it without taking back a fresh click', () => {
  for (const clicked of [false,true]) {
    const { bf, S } = siegeOf({ ram: 1, ladders: 0, onager: 0 });
    const e = S.engines.find((q) => q.id === 'ram'), walker = bf.left.find((u) => u !== e.unit);
    e.unit = null; e.orphan = true; e.walker = walker; e.dead = true; e.x = 7; e.z = -4;
    walker.order = 'move'; walker.targetX = 7; walker.targetZ = -4; walker._siegeSteer = true;
    if (clicked) BF.orderMove(bf, [walker], -11, -8);
    siegeStep(bf);
    assert.ok(!e.walker && (clicked ? walker._playerOrder && walker.targetX === -11 : !(walker.targetX === 7 && walker.targetZ === -4)));
  }
});
let failed = 0;
for (const [name, run] of cases) {
  try { run(); console.log('  ok  ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + ' :: ' + e.message); }
}
console.log('v1241 ' + (failed ? 'FAIL ' + failed + '/' : 'OK ') + cases.length);
process.exitCode = failed ? 1 : 0;

