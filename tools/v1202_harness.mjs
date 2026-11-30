// v12.02 — the march-out, both ways, four reasons, and a plain win stays.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const MARCHOUT = await import('../live/src/marchout.js');
const FIELDFIG = await import('../live/src/fieldfigure.js');
const OUTLAW = await import('../live/src/outlaw.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };
const quiet = (name, problems) => {
  const list = problems || [];
  ok(list.length === 0, name + (list[0] ? ': ' + list[0] : ''));
};

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  game.vw = 320; game.vh = 180;
  const p = game.player;
  const on = (s) => s && p && p.x === s.x && p.y === s.y;
  if (on(game.stairsDown)) game.stairsDown = { x: p.x + 4, y: p.y + 1 };
  if (on(game.stairsUp)) game.stairsUp = { x: p.x + 5, y: p.y + 1 };
  return game;
}
const wing = (kind, men, name) => ({ kind, form: 0, strength: 1, men, name });
const host = (g) => CUT.hostScene(
  [wing(BATTLE.WING.foot, 400, 'your spears'), wing(BATTLE.WING.horse, 80, 'your horse')],
  [wing(BATTLE.WING.foot, 200, 'the foe')],
  'your house', 'the foe', g.battleContext('your house', 'the foe'));

quiet('1 marchout selfCheck', MARCHOUT.selfCheck());
quiet('1b field figurine selfCheck', FIELDFIG.selfCheck());

{
  const a = { outlaw: { trail: 3, term: 8, served: 0 } };
  ok(OUTLAW.shelterNight(a) === 1 && a.outlaw.trail === 2 && a.outlaw.sheltered === 1, '2 a steading night drops the trail one step');
  ok(OUTLAW.shelterNight({}) === 0, '2b a lawful house has no trail to shed');
}

{
  const g = boot(12021);
  g.stairsUp = { x: g.player.x, y: g.player.y };
  g._enteredFrom = 'march';
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.cut3d.bf.right.forEach((u) => { u.men = 30; });
  g.combatLeave();
  ok(g.state === 'march-out' && g.marchOut && g.marchOut.cause === 'pursuit' && g.marchOut.dest === 'march', '3a a win on the stair, foe still standing, pursues onto the March');
  ok(g.marchOut.wings.some((w) => (w.men | 0) === 400) && g.marchOut.wings.some((w) => (w.men | 0) === 80), '3a2 the files are the spears and the horse that fought');
  ok(g.marchOut.rider && g.marchOut.rider.glyph, '3a3 the rider is in the column');
  g.drawMarchOut();
  const pursuit = MARCHOUT.paint(g.ctx, MARCHOUT.frameAt(g.marchOut, 0.5), 320, 180);
  const spearFile = pursuit.byName['the line'] || pursuit.byName['your spears'] || 0;
  const horseFile = pursuit.byName['the horse'] || pursuit.byName['your horse'] || 0;
  ok(pursuit.foe && pursuit.rider && pursuit.weapons.includes('spear') && spearFile > horseFile,
    '3a4 the picture puts the foe ahead, the spear file larger, the rider with them'
    + (pursuit.foe && pursuit.rider && pursuit.weapons.includes('spear') && spearFile > horseFile ? '' : ' ' + JSON.stringify(pursuit.byName) + ' ' + pursuit.weapons.join(',')));
  const start = MARCHOUT.frameAt(g.marchOut, 0);
  ok(start.wings.every((w) => w.ground === 'play'), '3b the shot opens on the plane');
  g.stepMarchOut(3.5);
  ok(g._marchOutFrame && g._marchOutFrame.both && g.state === 'march-out', '3c the middle holds both grounds');
  g.finishMarchOut();
  ok(g.state === 'march' && g.marchOut == null, '3d the last moment is what sets the March');
}

{
  const g = boot(12022);
  g.state = 'march';
  g.march = g.march || { x: 4, y: 4, objects: [] };
  g.march.x = 4; g.march.y = 4;
  g.march.objects = [{ kind: 'descent', x: 4, y: 4 }];
  g._enteredFrom = 'play';
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.cut3d.bf.right.forEach((u) => { u.men = 0; });
  g.combatLeave();
  ok(g.state === 'march-out' && g.marchOut.cause === 'mouth' && g.marchOut.dest === 'play', '4a a cleared way down is the column going through it');
  const mouthPic = MARCHOUT.paint(g.ctx, MARCHOUT.frameAt(g.marchOut, 0.5), 320, 180);
  ok(!mouthPic.foe && !mouthPic.held && !mouthPic.house && mouthPic.figures > 0, '4a2 an empty door shows the files and nobody ahead of them');
  g.stepMarchOut(7);
  ok(g.state === 'play', '4b they arrive on the plane');
}

{
  const g = boot(12023);
  g.state = 'march';
  g.march = { x: 2, y: 2, objects: [{ kind: 'descent', x: 2, y: 2 }] };
  g._enteredFrom = 'play';
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'defeat';
  g.combatLeave();
  ok(g.state === 'march-out' && g.marchOut.cause === 'withdrawal' && g.marchOut.dest === 'play', '5a a loss on the way down falls back into the plane');
  const fr = g._marchOutFrame || MARCHOUT.frameAt(g.marchOut, 0);
  ok(!fr.foe && fr.held && fr.held.ground === 'march', '5b a withdrawal has no foe leading them, and a standard stays on the March');
  const backPic = MARCHOUT.paint(g.ctx, MARCHOUT.frameAt(g.marchOut, 0.5), 320, 180);
  ok(backPic.held && !backPic.foe, '5b2 the picture keeps that standard and leaves the foe off the road');
  g.finishMarchOut();
  ok(g.state === 'play', '5c the fall-back arrives');
}

{
  const g = boot(12024);
  g.stairsDown = { x: g.player.x, y: g.player.y };
  g.ascent = g.ascent || {};
  g.ascent.outlaw = { trail: 4, term: 8, served: 1 };
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.cut3d.bf.right.forEach((u) => { u.men = 0; });
  g.cut3d.bf.steadings = [{ id: 'watermill' }];
  g.combatLeave();
  ok(g.state === 'march-out' && g.marchOut.cause === 'shelter' && /watermill/i.test(g.marchOut.line), '6a an outlaw with a quiet steading makes for that mill');
  const shedPic = MARCHOUT.paint(g.ctx, MARCHOUT.frameAt(g.marchOut, 0.5), 320, 180);
  ok(shedPic.house === 'a watermill' && !shedPic.foe, '6a2 the mill stands on the far side and nobody is running ahead');
  g.finishMarchOut();
  ok(g.state === 'march' && g.ascent.outlaw.trail === 3, '6b arriving sheds one step of trail');
}

{
  const g = boot(12025);
  g.stairsUp = { x: g.player.x + 3, y: g.player.y };
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.combatLeave();
  ok(g.state === 'play' && !g.marchOut, '7 a win away from every door stays on the plane');
}

{
  const g = boot(12026);
  g.stairsUp = { x: g.player.x, y: g.player.y };
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.combatLeave();
  ok(g.state === 'march-out', '8a the shot is up');
  g.onKey({ key: 'Enter', preventDefault() {} });
  ok(g.state === 'march-out', '8b a key before both grounds does not end it');
  g.stepMarchOut(3.6);
  ok(g._marchOutFrame.both, '8c both grounds are up');
  g.onKey({ key: 'Enter', preventDefault() {} });
  ok(g.state === 'march', '8d a key after the crossing arrives');
}

{
  const g = boot(12027);
  g.state = 'march';
  g.march = { x: 3, y: 3, objects: [{ kind: 'ascent', x: 3, y: 3 }] };
  g.enterCombatView(host(g));
  g.cut3d.bf.resolved = 'victory';
  g.cut3d.bf.right.forEach((u) => { u.men = 0; });
  g.combatLeave();
  ok(g.state === 'march' && !g.marchOut, '9 a road up that stays on the March is not a film');
}

console.log('v1202 harness OK ' + passed);
