/* A generated section, its two banks, the ridden and spell-charge paths, and a save round trip. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const load = (name) => import(pathToFileURL(resolve(name)).href);
(await load('tools/domstub.mjs')).installDom();
const { Game } = await load('live/src/game.js');
const { MOUNTS, PLANES } = await load('live/src/data.js');
const REACH = await load('live/src/reach.js');
function boot() {
  globalThis.__riderDom.resetListeners();
  const g = new Game(globalThis.__riderDom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.newRun(MOUNTS[0], { seed: 12345 });
  for (let i=0; g.state === 'booting' && i<500; i++) g.tickBoot();
  return g;
}
function findCrossing(g) {
  for (const p of PLANES.filter((p) => ['caverns','void','nodes','kiln'].includes(p.family || p.id) || p.arcana === 'umbra')) {
    for (const region of REACH.regionsOf(g.reach,p.id)) {
      g.regionId = region.id; g.depth = PLANES.indexOf(p);
      g.buildPlane();
      const { chasmRogue: gap, chasmMask: mask } = g.world;
      if (!gap || g.state !== 'play') continue;
      const dx = gap.axis === 'ns' ? 1 : 0, dy = 1-dx;
      for (const [x,y] of gap.cells) {
        if (!g.isFloor(x-dx,y-dy) || g.entityAt(x-dx,y-dy)) continue;
        let k=1; while (mask[y+dy*k]?.[x+dx*k]) k++;
        if (k>4 || !g.isFloor(x+dx*k,y+dy*k) || g.entityAt(x+dx*k,y+dy*k)) continue;
        if (g.gateUnder(g.world,x+dx*k,y+dy*k)) continue;
        return { x:x-dx, y:y-dy, dx,dy, steps:k+1, dir:dx?'right':'down' };
      }
    }
  }
  assert.fail('no traversable banks on generated ground');
}
const g = boot(), span = findCrossing(g);
const ground = MOUNTS.find((m) => m.id==='courser'), fly = MOUNTS.find((m) => m.id==='pegasus');
assert.ok(ground && fly);
const here = () => [g.player.x,g.player.y];
const bank = [span.x,span.y], far = [span.x+span.dx*span.steps,span.y+span.dy*span.steps];
function saddle(m) {
  g.mount=m; g.player.x=span.x; g.player.y=span.y; g.player.facing=span.dir;
  g.player.momentum=3; g.player.hp=g.player.hpMax;
}
const fingerprint = () => JSON.stringify([g.world.chasmRogue.cells,g.world.chasmRogue.bridge]);
const section = fingerprint(), region = g.regionId, depth = g.depth;
saddle(ground);
const saved = JSON.parse(JSON.stringify(g.serializeRun()));
const before = g.player.hp;
g.playerMove(span.dir);
assert.ok(g.player.hp < before && g.player.momentum === 0 && g.player.hp >= 1,'the fall costs health and momentum');
assert.deepEqual(here(),bank); assert.equal(g.depth,depth); assert.equal(g.regionId,region);
saddle(fly);
g.playerMove(span.dir); assert.deepEqual(here(),far);
saddle(fly); g.chargeThrough(span.steps-1,3); assert.deepEqual(here(),bank);
saddle(fly); g.chargeThrough(span.steps,3); assert.deepEqual(here(),far);
saddle(ground); const hp=g.player.hp; g.chargeThrough(span.steps,3); assert.ok(g.player.hp < hp); assert.deepEqual(here(),bank);
assert.ok(g.deserializeRun(saved)); assert.equal(fingerprint(),section);
assert.ok(!g.isFloor(span.x+span.dx,span.y+span.dy),'the cleft remains closed to ground pathfinding');
const legacy = { ...saved }; delete legacy.sectionChasm;
assert.ok(g.deserializeRun(legacy)); assert.ok(!g.world.chasmRogue);
console.log('v1241 CHASM OK: ground fall, flight, charge budget, safe bank, same plane, restored cleft and legacy save');

