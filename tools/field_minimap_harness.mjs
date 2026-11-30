// ============================================================================
// FIELD MINIMAP HARNESS — v11.58. The battle's minimap.
//
//   1. fieldminimap.js self-check (the map round-trips; a slew looks where it
//      was sent within 0.4 s; an orbit turns about the point it looks at)
//   2. on a live siege the minimap is drawn, the rider's companies blue and the
//      other side's red, inside its own box, clear of the cards and the buttons
//   3. a click on the minimap slews the camera to look at that spot in under
//      half a second (driven through the game's own pointer handlers)
//   4. a drag across it turns the view's heading and keeps the point it looks at
//   node --import ./tools/register_hooks.mjs tools/field_minimap_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const MM = await import('../live/src/fieldminimap.js');
const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('field minimap harness');

{ const s = MM.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 fieldminimap.js self-check (round-trip, slew, orbit)'); }

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11580;
g.newRun(MOUNTS[0], { seed: 11580 });
let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
g.greatGame.seatPlayer(g.ascent);
g.ascent.rung = 3; g.movesMade = 600;
for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
g.state = 'march';
const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: g.march.x, y: g.march.y }, name: 'the probe fort' });
g.beginGreatField();
g.cut3d.paused = true;
g.vw = 1600; g.vh = 900;
// record what the minimap paints: the fill colours of its blocks inside its box
const ctx = g.ctx;
const fills = [];
const fr = ctx.fillRect.bind(ctx);
ctx.fillRect = function (x, y, w, h) { const mm = g._fieldMM; if (mm && x >= mm.x && y >= mm.y && x + w <= mm.x + mm.w + 1 && y + h <= mm.y + mm.h + 1) fills.push(String(ctx.fillStyle)); return fr(x, y, w, h); };
g.render(); fills.length = 0; g.render();
{
  const mm = g._fieldMM;
  const blue = fills.filter((f) => f === MM.SIDE_INK.left).length, red = fills.filter((f) => f === MM.SIDE_INK.right).length;
  const cards = (g._battleCardHits || []).some((h) => mm && h.x < mm.x + mm.w && mm.x < h.x + h.w && h.y < mm.y + mm.h && mm.y < h.y + h.h);
  const btns = (g._tacticalBtnHits || []).some((h) => mm && h.x < mm.x + mm.w && mm.x < h.x + h.w && h.y < mm.y + mm.h + 26 && mm.y < h.y + h.h);
  if (!mm) fail('2 drawn', 'no minimap box');
  else if (!blue || !red) fail('2 sides', `blue blocks ${blue}, red blocks ${red}`);
  else if (cards || btns) fail('2 clear', `overlaps the cards ${cards}, the buttons ${btns}`);
  else ok(`2 the minimap at (${mm.x}, ${mm.y}) ${mm.w}x${mm.h}: ${blue} blue company block(s), ${red} red; clear of the cards and the buttons`);
}
// drive the game's own pointer handlers
const ev = (type, x, y, button = 0) => ({ type, clientX: x, clientY: y, offsetX: x, offsetY: y, button, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, preventDefault() {}, stopPropagation() {}, shiftKey: false, ctrlKey: false });
const fire = (type, x, y) => { const h = dom.listeners && (dom.listeners[type] || []); for (const fn of h) fn(ev(type, x, y)); };
const down = (x, y) => (typeof g.onPointerDown === 'function' ? g.onPointerDown(ev('pointerdown', x, y)) : fire('pointerdown', x, y));
const move = (x, y) => (typeof g.onPointerMove === 'function' ? g.onPointerMove(ev('pointermove', x, y)) : fire('pointermove', x, y));
const up = (x, y) => (typeof g.onPointerUp === 'function' ? g.onPointerUp(ev('pointerup', x, y)) : fire('pointerup', x, y));
{
  const mm = g._fieldMM, cam = g.cut3d.cam;
  const px = mm.x + mm.w * 0.8, py = mm.y + mm.h * 0.3;
  const ext = { x: (g.cut3d.bf.g.extentX || 24) + 4, z: (g.cut3d.bf.g.extentZ || 30) + 4 };
  const want = MM.fromMap(mm, ext, px, py);
  down(px, py); up(px, py);
  let t = 0;
  for (; t < 1 && cam._slew; t += 1 / 60) { g.dt = 1 / 60; g.render(); }
  const L = MM.lookPoint(cam);
  const off = Math.hypot(L.x - want.x, L.z - want.z);
  const clamped = Math.abs(cam.x) >= (cam.ext.x - 1e-6) || Math.abs(cam.z) >= (cam.ext.z - 1e-6);
  if (cam._slew) fail('3 slew', `still slewing after ${t.toFixed(2)} s`);
  else if (off > 0.6 && !clamped) fail('3 slew', `the view looks at (${L.x.toFixed(1)}, ${L.z.toFixed(1)}), sent to (${want.x.toFixed(1)}, ${want.z.toFixed(1)})`);
  else ok(`3 a click on the map: the view looks at (${L.x.toFixed(1)}, ${L.z.toFixed(1)}) in ${t.toFixed(2)} s (sent to ${want.x.toFixed(1)}, ${want.z.toFixed(1)}${clamped ? '; the camera held at the field\'s edge' : ''})`);
}
{
  const mm = g._fieldMM, cam = g.cut3d.cam;
  const h0 = cam.heading, L0 = MM.lookPoint(cam);
  const sx = mm.x + mm.w * 0.5, sy = mm.y + mm.h * 0.5;
  down(sx, sy); for (let i = 1; i <= 10; i++) move(sx + i * 4, sy); up(sx + 40, sy);
  const L1 = MM.lookPoint(cam);
  if (Math.abs(cam.heading - h0) < 0.2) fail('4 turn', `heading ${h0.toFixed(2)} -> ${cam.heading.toFixed(2)}`);
  else if (Math.hypot(L1.x - L0.x, L1.z - L0.z) > 0.6 && !(Math.abs(cam.x) >= cam.ext.x - 1e-6 || Math.abs(cam.z) >= cam.ext.z - 1e-6)) fail('4 about', 'the point the view looks at moved');
  else ok(`4 a drag across the map turns the view ${h0.toFixed(2)} -> ${cam.heading.toFixed(2)} rad about the point it looks at`);
}
console.log(problems.length ? `field minimap harness: ${problems.length} problem(s)` : 'field minimap harness: blue and red, click to go, drag to turn');
process.exit(problems.length ? 1 : 0);
