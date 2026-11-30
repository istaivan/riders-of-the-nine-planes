// tools/field_orders_harness.mjs
// ============================================================================
// v11.61 — a pointed engine order, and a crossing that is not thrown away.
//
//   1. siege, river and fieldcraft self-checks (the pointed ram, the ground's
//      water, the routed crossing, a manoeuvre counting as an order).
//   2. orderMove sets the general's order and clears a previous crossing hop.
//      orderHalt clears it. A move across a laid river is retargeted to the
//      near lip, and the order is still a move.
//
//   node --import ./tools/register_hooks.mjs tools/field_orders_harness.mjs
// ============================================================================

import { installDom } from './domstub.mjs';
installDom();

const { VERSION } = await import('../live/src/screens.js');
const SIEGE = await import('../live/src/siege.js');
const RIVER = await import('../live/src/river.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fieldcraft.js');

let failed = 0;
const ok = (m) => console.log('ok  ' + m);
const fail = (m, why) => { failed++; console.log('NOT ' + m + (why ? ' — ' + why : '')); };

const _fv = String(VERSION).split('.');
const _fMaj = parseInt(_fv[0], 10), _fMin = parseInt(_fv[1], 10);
if (!(_fMaj > 11 || (_fMaj === 11 && _fMin >= 61))) fail('version', VERSION); else ok('version ' + VERSION);   // V1162_FIELD_PIN

{
  const s = SIEGE.selfCheck();
  if (s.length) fail('siege self', s.join('; ')); else ok('siege self-check');
}
{
  const s = RIVER.selfCheck();
  if (s.length) fail('river self', s.join('; ')); else ok('river self-check');
}
{
  const s = FC.selfCheck();
  if (s.length) fail('fieldcraft self', s.join('; ')); else ok('fieldcraft self-check');
}

{
  const u = { side: 'left', i: 0, ax: -8, az: -12, men: 100, men0: 100, broken: false, selected: true, _thenCross: { x: 1 }, _siegeSteer: true };
  const bf = { left: [u], right: [], units: [u] };
  BF.orderMove(bf, null, 4, 6);
  if (u.order !== 'move' || u.targetX !== 4 || u._playerOrder !== true || u._siegeSteer || u._thenCross) fail('orderMove', 'the click did not own the company');
  else ok('orderMove owns the company');
  BF.orderHalt(bf, null);
  if (u.order !== 'hold' || u._playerOrder || u.targetX != null) fail('orderHalt', 'the halt left the order');
  else ok('orderHalt clears the order');
}

{
  const u = { side: 'left', i: 0, ax: -10, az: -12, vx: -10, vz: -12, men: 400, men0: 400, marks: 10, marks0: 10, broken: false, dir: 1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {}, morale: 1, selected: true };
  const foe = { side: 'right', i: 0, ax: 0, az: 12, vx: 0, vz: 12, men: 200, men0: 200, marks: 10, marks0: 10, broken: false, dir: -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {}, morale: 1 };
  const bf = { seed: 5, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.6 }, left: [u], right: [foe], units: [u, foe], corpses: [], tacticalTime: 0, ground: { at: () => ({ h: 0.36, water: false, wood: false, road: false }) } };
  RIVER.layRiver(bf, { planeId: 'material', attacker: 'left' });
  BF.orderMove(bf, null, 1, 10);
  RIVER.tick(bf, 0.05);
  if (!u._thenCross || u.order !== 'move' || !(u.targetZ < 0)) fail('route', 'the move across was not sent to the near lip');
  else ok('a move across the river goes to the near lip first');
}

if (failed) {
  console.log('FIELD ORDERS NOT ' + failed);
  process.exit(1);
}
console.log('FIELD ORDERS OK');
