// ============================================================================
// TOWN WALLS HARNESS — v11.58. The fortified town: its walls raised, and besieged.
//
//   1. townwalls.js self-check (seven stages, real catalogue kinds, guilds, caps,
//      circuits, slighting)
//   2. at a town of yours the gate offers "Raise its walls"; a band of your
//      wrights works it to the next stage; the town's guard counts it
//   3. at a rival house's walled town the gate offers "Lay siege"; the siege is
//      laid over that stage's kind (its fortcraft kind, its traced wall)
//   4. a double circuit is two sieges: the outer taken opens the inner at once,
//      and the town changes hands only when the inner is taken; its walls are
//      slighted a stage
//   5. a rival host reaching your walled town with you in it assaults the walls
//   node --import ./tools/register_hooks.mjs tools/town_walls_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const TW = await import('../live/src/townwalls.js');
const NESTS = await import('../live/src/nests.js');
const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('town walls harness');

{ const s = TW.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 townwalls.js self-check (seven stages from the catalogue, guilds, caps, circuits, slighting)'); }

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 4; g.movesMade = 600; g.coin = 900;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
const towns = (g) => (g.march.objects || []).filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));

// ---- 2. raise the walls of a town of yours ----
{
  const g = boot(1158);
  const site = towns(g).find((o) => o.faction) || towns(g)[0];
  g.takeTown(site, 'the harness takes it');
  g.march.x = site.x; g.march.y = site.y;
  g.stores = Object.assign(g.stores || {}, { iron: 40 });
  if (typeof g.raiseWrights === 'function') g.raiseWrights(site, 'hedge');
  g.approachTown(site);
  const way = g.townApproach && g.townApproach.ways.find((w) => w.townWalls);
  const guard0 = NESTS.townGuard(site.size || 'town', false, 0, TW.guardBonus(TW.stageOf(site)));
  if (!way) fail('2 way', `no "raise its walls" at the gate of ${site.name} (ways: ${(g.townApproach && g.townApproach.ways.map((w) => w.id).join(',')) || 'none'})`);
  else {
    g.townApproach = null;
    const job = g.orderTownWalls(site);
    let t = 0;
    for (; t < 400 && TW.stageOf(site) < 1; t++) g.tickWrights();
    const guard1 = NESTS.townGuard(site.size || 'town', false, 0, TW.guardBonus(TW.stageOf(site)));
    if (!job) fail('2 order', 'no band took the order');
    else if (TW.stageOf(site) < 1) fail('2 raise', `after ${t} steps ${site.name} is still ${TW.nameOf(site)}`);
    else if (!(guard1 > guard0)) fail('2 guard', `the guard did not rise (${guard0} -> ${guard1})`);
    else ok(`2 "${way.label}" at the gate; a band raised ${site.name} to ${TW.nameOf(site)} in ${t} steps; its guard ${guard0} -> ${guard1}`);
  }
}

// ---- 3 + 4. lay siege to a rival's double-walled town; two circuits ----
{
  const g = boot(1159);
  const site = towns(g).find((o) => o.faction && o.liege !== 'you' && g.lordOfFaction(o.faction));
  if (!site) fail('3 rival', 'no rival town on this March');
  else {
    site.size = 'seat'; site.wallStage = 5;
    g.march.x = site.x; g.march.y = site.y;
    g.approachTown(site);
    const way = g.townApproach && g.townApproach.ways.find((w) => w.besiege);
    if (!way) fail('3 way', `no "lay siege" at ${site.name}'s gate`);
    else {
      g.townApproach = null;
      const opened = g.besiegeTown(site);
      const S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
      const k0 = S && S.kind && S.kind.id;
      const want = TW.kindFor(5, g.marchFamily(g.march), `${g.marchKeyNow() || 'reach'}:${site.x},${site.y}:${g.runSeed | 0}`, 0);
      if (!opened || !S) fail('3 siege', 'no siege was laid');
      else if (!want || k0 !== want.id) fail('3 kind', `the siege's kind is ${k0}, the stage's is ${want && want.id}`);
      else ok(`3 "${way.label}": a siege laid over ${S.kind.name} (${S.trace ? 'its plan\'s traced wall' : 'a straight wall'})`);
      if (S) {
        // the outer circuit taken
        S.result = 'taken'; g.cut3d.bf.resolved = 'victory';
        g.combatLeave();
        const S2 = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
        const heldStill = site.liege !== 'you';
        if (!S2 || !heldStill) fail('4 circuit', `after the outer wall: inner siege ${!!S2}, town still theirs ${heldStill}`);
        else {
          const k1 = S2.kind && S2.kind.id;
          S2.result = 'taken'; g.cut3d.bf.resolved = 'victory';
          g.combatLeave();
          if (site.liege !== 'you') fail('4 taken', `after both circuits ${site.name} is still ${site.liege}'s`);
          else if (TW.stageOf(site) !== 4) fail('4 slight', `the walls stand at stage ${TW.stageOf(site)} after the fall (wanted 4)`);
          else ok(`4 two circuits: ${k0} then ${k1}; ${site.name} changed hands only after the second, its walls slighted to ${TW.nameOf(site)}`);
        }
      }
    }
  }
}

// ---- 5. a rival host at your walled town, with you in it ----
{
  const g = boot(1160);
  const site = towns(g)[0];
  g.takeTown(site, 'the harness takes it');
  site.wallStage = 3;
  g.march.x = site.x; g.march.y = site.y;
  g.state = 'march';
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer && (l.power | 0) > 10);
  const col = { id: 'h1', kind: 'rival_army', owner: lord.id, ownerName: lord.name, strength: 30, x: site.x, y: site.y };
  g.meetRivalArmy(col);
  const S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
  if (!S) fail('5 defend', 'the host met the rider in the open');
  else if (!(g.cut && g.cut.siege && g.cut.siege.town === site)) fail('5 town', 'the siege is not over the town');
  else ok(`5 ${lord.name}'s host must assault ${site.name}'s ${TW.nameOf(site)} (${S.kind ? S.kind.name : 'a wall'})`);
}

// ---- 6. a host at your walled town, and you are not in it. V1159_EMPTY_TOWN ----
{
  const g = boot(1162);
  const site = towns(g)[0];
  g.takeTown(site, 'the harness takes it');
  site.wallStage = 3;
  g.march.x = site.x + 4; g.march.y = site.y;
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  const col = { id: 'h2', kind: 'rival_army', owner: lord.id, ownerName: lord.name, strength: 1, x: site.x + 1, y: site.y, gone: false };
  const held = g.hostAtEmptyTown(col);
  const field = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
  if (!held) fail('6 empty', 'the host was not met by the guard');
  else if (!col.gone) fail('6 gone', 'the host is still in the field');
  else if (field) fail('6 field', 'an empty town opened a field');
  else ok(`6 an empty ${TW.nameOf(site)} met ${lord.name} by the guard, and no field opened`);
}

console.log(problems.length ? `town walls harness: ${problems.length} problem(s)` : 'town walls harness: the town has walls, and they are fought over');
process.exit(problems.length ? 1 : 0);
