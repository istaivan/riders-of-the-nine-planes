// tools/v1188_harness.mjs
// V1188_CONSUMMATE — down the deferral ledger: the hearth fed from its own
// season, iron and salt bite, motive's dead core wired (ambush, malice,
// the tell, retinue credit), poison fumes slow the men standing in them,
// eight-cell planes complete for rank, the Exchequer counts overflow coin,
// concentric forts fight their inner line, the depot excludes steam_appid.
//
//   node --import ./tools/register_hooks.mjs tools/v1188_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const gs = rd('../live/src/game.js');
const SCR = await import('../live/src/screens.js');
const EXCH = await import('../live/src/exchequer.js');
const SIEGE = await import('../live/src/siege.js');
const FORT = await import('../live/src/fortcraft.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 88), '0 the version is 11.88 or later');

// ---- 1. dominion booking ------------------------------------------------------
check(/const shortNow = dominionShort\(this\.stores, d\.cost\)/.test(gs), '1a the hearth is judged on the booked stores, not last season’s snapshot');
check(/s\.store === 'iron'/.test(gs) && /garrisonStrength/.test(gs.slice(gs.indexOf("s.store === 'iron'") - 200, gs.indexOf("s.store === 'iron'") + 500)), '1b iron short, the garrisons’ tack goes unkept (strength ebbs)');
check(/s\.store === 'salt'/.test(gs), '1c salt short bites the march (holding strength ebbs)');
{
  const h = { coin: 0, garrisonStrength: 0, tenure: 'fealty', designation: 'Probe', planeId: 'material', goods: [{ id: 'fleeces', n: 30 }] };
  const r = EXCH.parcelRow(h, { coin: 0, stores: {}, goods: [], cutOff: false, pop: 10 });
  check((r.remit | 0) + (r.kept | 0) + (r.wages | 0) > 0, `1d the Exchequer counts overflow coin (remit ${r.remit}, kept ${r.kept})`);
}

// ---- 2. motive's dead core, wired --------------------------------------------
check(/MOTIVE\.ambushChance\(who/.test(gs), '2a an unpaid coin-man can turn robber at the walk-off');
check(/MOTIVE\.isMalicious\(hired/.test(gs), '2b malice is rolled once, at the enlistment door');
check(/faithless \|\| m\.malicious/.test(rd('../live/src/column.js')), '2c and bites in the volley beside the faithless');
check(/MOTIVE\.motiveLine\(c/.test(gs) || /MOTIVE\.motiveLine\(who/.test(gs), '2d the tell is readable on the card and the sheet');
check(/standingFromRetinue\(/.test(gs), '2e a retinue is lent to for longer (arrears standing)');

// ---- 3. fumes + eight cells ----------------------------------------------------
check(/bf\.fumesAt = FUMES\.fumesAt/.test(gs), '3a the field can ask after poison');
check(/F\.poison\) u\.slowUntil/.test(rd('../live/src/battlefield.js')), '3b and standing in it slows a company');
check(/const capOf = \(h\) =>/.test(rd('../live/src/peerage.js')), '3c rank counts an eight-cell plane whole at eight');
{
  const BF2 = await import('../live/src/battlefield.js');
  const CUT = await import('../live/src/cutaway.js');
  try {
    const scene = { kind: 'column', scale: CUT.SCALE.man, left: [{ name: 'a', men: 10 }], right: [{ name: 'b', men: 10 }] };
    BF2.makeField(scene, 5);
    check(!!(scene.geom && scene.geom.manH === 1.15), `3d the scene carries its geometry to the painters (manH ${scene.geom && scene.geom.manH})`);
  } catch (e) { check(false, `3d scene geom attach threw: ${e.message}`); }
}

// ---- 4. concentric inner line --------------------------------------------------
{
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {} });
  const bf = { seed: 5, g: { extentX: 24, lineZ: 15, relief: 1 }, left: [mk('left', 0, 0, -15, 500)], right: [mk('right', 0, 0, 15, 200)], corpses: [], tacticalTime: 0 };
  bf.units = bf.left.concat(bf.right);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', engines: { onager: 1, ladders: 1 }, kind: FORT.siegeTraits(FORT.byId('concentric')) });
  check(!!(S.innerWard && S.innerReturns && S.innerReturns.length >= 12), `4a a concentric fort lays an inner line (${S.innerReturns ? S.innerReturns.length : 0} segs)`);
  check(bf.right[0]._innerIn === true, '4b the garrison stands in the inner ward');
  if (!S.innerWard) { console.log(problems.length ? `V1188 FAIL ${problems.length}` : 'V1188 OK'); process.exit(1); }
  const u = bf.left[0];
  u._sideIn = true; u._innerIn = false;
  u.ax = 0; u.az = S.innerWard.frontZ - 6; u._pax = u.ax; u._paz = u.az;
  for (let k = 0; k < 60; k++) { u.az += 0.3; SIEGE.tick(bf, 0.05); }
  check(u.az < S.innerWard.frontZ && !u._innerIn, `4c the inner front holds an attacker in the outer ward (z=${u.az.toFixed(1)} < ${S.innerWard.frontZ})`);
  const seg = S.innerReturns.find((r) => r.side === 'ifront' && u.ax >= r.x0 && u.ax <= r.x1) || S.innerReturns.find((r) => r.side === 'ifront');
  seg.hp = 1;
  S.flights.push({ kind: 'onager', fate: 'true', born: S.time - 2, life: 1, x0: seg.x, z0: seg.z - 8, x1: seg.x, z1: seg.z, peak: 6, friendly: false, seg, tower: null, unit: null });
  SIEGE.tick(bf, 0.05);
  check(seg.breached === true, '4d a stone breaches the inner line');
  u.ax = seg.x; u.az = S.innerWard.frontZ - 3; u._pax = u.ax; u._paz = u.az;
  for (let k = 0; k < 60 && !u._innerIn; k++) { u.az += 0.3; SIEGE.tick(bf, 0.05); }
  check(u._innerIn === true, '4e and the inner breach is the way to the plaza');
}

// ---- 5. steam -----------------------------------------------------------------
check(/steam_appid\.txt/.test(rd('../steam/depot_build.vdf')), '5a the depot excludes steam_appid.txt');
check(/steam_appid/.test(rd('../tools/valve_check.py')), '5b and valve_check now watches for it');

console.log(problems.length ? `V1188 FAIL ${problems.length}` : 'V1188 OK');
process.exit(problems.length ? 1 : 0);
