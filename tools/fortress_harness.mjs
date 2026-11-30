// tools/fortress_harness.mjs
// V1186_FORTRESS — the whole fortification fights: side and back returns from
// the DXF plan, engines that work them, and a wall-walk companies mount,
// traverse, fight on, and descend by the stairs. Ladders in every array.
//
//   node --import ./tools/register_hooks.mjs tools/fortress_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const SIEGE = await import('../live/src/siege.js');
const FORT = await import('../live/src/fortcraft.js');
const gs = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');

const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {} });
const field = (seed, l, r) => {
  const bf = { seed, g: { extentX: 24, lineZ: 15, relief: 1 }, left: l, right: r, corpses: [], tacticalTime: 0 };
  bf.units = l.concat(r);
  return bf;
};

// ---- 1. enclosure from the plan ---------------------------------------------
{
  const ring = FORT.byId('ringfort');
  check(!!ring, '1a the ringfort is in the catalogue');
  check(typeof FORT.enclosureOf === 'function', '1b fortcraft answers enclosureOf');
  if (ring && typeof FORT.enclosureOf === 'function') {
    const e = FORT.enclosureOf(ring);
    check(!!(e && e.closed && e.depth > 0.4), `1c a ringfort's plan is enclosed (depth ratio ${e && e.depth && e.depth.toFixed(2)})`);
  }
  const bf = field(31, [mk('left', 0, 0, -15, 400), mk('left', 1, 8, -15, 300)], [mk('right', 0, 0, 15, 200)]);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', engines: { ram: 1, ladders: 2, tower: 1, onager: 1 }, kind: FORT.siegeTraits(ring) });
  check(Array.isArray(S.returns) && S.returns.length >= 6, `1d the battle lays side/back returns (${S.returns ? S.returns.length : 0})`);
  check(!!(S.enclosure && S.enclosure.depth > 8), '1e the enclosure has depth behind the front wall');
  // nobody walks through a return
  const u = bf.left[1];
  u.ax = S.X + 3; u.az = SIEGE.WALL_Z + 4; u._sideIn = false; u.order = 'move'; u.targetX = 0; u.targetZ = S.plaza.z;
  for (let k = 0; k < 60; k++) { u.ax -= 0.3; SIEGE.tick(bf, 0.05); }
  check(!u._sideIn && !SIEGE.insideWalls(S, u.ax, u.az) && u.ax > 0, `1f a company cannot walk through the side wall (stopped at x=${u.ax.toFixed(1)}, outside the fort's own outline)`);   // V1226 - was pinned to the box's side at x = X; a ringfort's wall at this depth stands at x 15-16
  // an onager can be told at a return and breach it
  const ret = (S.returns || []).find((r) => r.side === 'right');
  check(!!ret, '1g there is a right return to shoot at');
  if (ret) {
    ret.hp = 1;
    S.flights.push({ kind: 'onager', fate: 'true', born: S.time - 2, life: 1, x0: ret.x + 6, z0: ret.z - 6, x1: ret.x, z1: ret.z, peak: 6, friendly: false, seg: ret, tower: null, unit: null });
    SIEGE.tick(bf, 0.05);
    check(ret.breached === true, '1h a stone breaches a return as it breaches the front');
    const v = bf.left[1];
    v.ax = S.X + 2.5; v.az = ret.z; v._sideIn = false;
    for (let k = 0; k < 40 && !v._sideIn; k++) { v.ax -= 0.3; SIEGE.tick(bf, 0.05); }
    check(v._sideIn === true, '1i and the breach in the return is a way in');
  }
}

// ---- 2. the wall-walk ---------------------------------------------------------
{
  const bf = field(41, [mk('left', 0, 0, -15, 500), mk('left', 1, 8, -15, 400), mk('left', 2, -8, -15, 400)], [mk('right', 0, 0, 15, 250), mk('right', 1, 6, 15, 250)]);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', engines: { ram: 1, ladders: 2, tower: 1, onager: 0 }, kind: FORT.siegeTraits(FORT.byId('ringfort')) });
  const ladders = S.engines.filter((e) => e.id === 'ladders');
  check(ladders.length >= 1, '2a ladders are in the siege array');
  const lad = ladders[0];
  const seg = S.segs[lad.seg];
  const gx = (seg.x0 + seg.x1) / 2;
  // the ladder company works until the ladders are up
  for (let k = 0; k < 600 && !seg.laddered; k++) { lad.unit.ax = gx; lad.unit.az = SIEGE.wallAt(S, gx) - SIEGE.FACE; lad.unit.men = lad.unit.men0; SIEGE.tick(bf, 0.05); }
  check(seg.laddered === true, '2b the ladder company gets its ladders up');
  // a following company climbs: AI mounts without a click
  const climber = bf.left.find((u) => u !== lad.unit && !S.engines.some((e) => e.unit === u)) || bf.left[2];
  let mounted = false;
  for (let k = 0; k < 900 && !mounted; k++) {
    climber.ax = gx; if (!climber._onWall) climber.az = SIEGE.wallAt(S, gx) - SIEGE.FACE;
    climber.men = climber.men0; climber.order = 'attack'; climber.targetX = 0; climber.targetZ = S.plaza.z;
    SIEGE.tick(bf, 0.05);
    mounted = !!climber._onWall;
  }
  check(mounted, '2c a following company climbs onto the wall-walk by itself');
  // on the walk it heads for a stair and comes down inside
  let inside = false;
  for (let k = 0; k < 2400 && !inside && !S.result; k++) {
    climber.men = climber.men0; climber.order = 'attack'; climber.targetX = 0; climber.targetZ = S.plaza.z;
    for (const d of bf.right) d.men = d.men0;
    SIEGE.tick(bf, 0.05);
    inside = !!climber._sideIn && !climber._onWall;
  }
  check(inside, '2d and descends inside by a stairwell, on toward the plaza');
  // a defender mounts to answer a foe on the walk
  const bf2 = field(43, [mk('left', 0, 0, -15, 400)], [mk('right', 0, 0, 15, 300), mk('right', 1, 6, 15, 300)]);
  const S2 = SIEGE.makeSiege(bf2, { level: 3, defender: 'right', planeId: 'material', engines: { ram: 0, ladders: 0 }, kind: FORT.siegeTraits(FORT.byId('ringfort')) });
  const foe = bf2.left[0];
  foe._onWall = { seg: S2.segs[3] }; foe.ax = (S2.segs[3].x0 + S2.segs[3].x1) / 2; foe.az = S2.s * SIEGE.wallAt(S2, foe.ax); foe._sideIn = false;
  let answered = false;
  for (let k = 0; k < 1200 && !answered; k++) { foe.men = foe.men0; for (const d of bf2.right) d.men = d.men0; SIEGE.tick(bf2, 0.05); answered = bf2.right.some((d) => d._onWall); }
  check(answered, '2e the garrison mounts the walk to answer a foe on it');
}

// ---- 3. ladders in every game array -------------------------------------------
check(/ladders: lvl >= 2 \? 2 : 1/.test(gs), '3a the game siege array fields ladders at every level');
check(/want = Object\.assign\(\{ ram: 1, tower: 0, ladders: 1/.test(readFileSync(new URL('../live/src/siege.js', import.meta.url), 'utf8')), '3b and makeSiege defaults to ladders where an array omits them');

console.log(problems.length ? `FORTRESS FAIL ${problems.length}` : 'FORTRESS OK');
process.exit(problems.length ? 1 : 0);
