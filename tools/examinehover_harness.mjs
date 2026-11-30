// ============================================================================
// EXAMINE HOVER HARNESS — v11.02. X examines the square under the pointer,
// the same square and zone the hover tooltip names, in the maze and on the
// March. The rider's own square is the answer only when the pointer is on it,
// or when no square is under the pointer (then the line says "Underfoot:").
// A pointer that leaves the window is over no square.
//
//   node --import ./tools/register_hooks.mjs tools/examinehover_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { describeTile } = await import('../live/src/look.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
const mv = (x, y) => ({ clientX: x, clientY: y, preventDefault() {} });
const said = (d) => (d.detail ? `${d.brief} ${d.detail}` : d.brief);
const last = (g) => String(g.log[g.log.length - 1]);

console.log('examine hover harness');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11021;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';
g.render();

// ---- 1. the maze: the pointer three squares east of the rider ---------------
{
  // Walk a screen row right of centre until the pointer sits in the core of
  // a square at least three columns from the rider (tileUnder rounds around
  // the camera, so the screen-to-square map is read back, not recomputed).
  let found = null;
  for (let px = Math.floor(g.vw / 2); px < g.vw - 4 && !found; px += 2) {
    g.onPointerMove(mv(px, g.vh / 2));
    const t = g.hoverTile;
    if (t && Math.abs(t.x - g.player.x) >= 3 && g.hoverZone !== 'margin') found = { tx: t.x, ty: t.y };
  }
  if (!found) fail('1 aim', 'could not put the pointer on a square east of the rider');
  else {
    const want = said(describeTile(g, found.tx, found.ty));
    const mine = said(describeTile(g, g.player.x, g.player.y));
    pressKey('x');
    const got = last(g);
    if (got !== want) fail('1 maze', `X said "${got.slice(0, 90)}", the pointer's square says "${want.slice(0, 90)}"`);
    else if (want !== mine && got === mine) fail('1 rider', 'X still named the rider\'s square');
    else ok(`1 maze — X names the pointer's square (${found.tx},${found.ty}), not the rider's (${g.player.x},${g.player.y})`);
    const ray = g.lookRay && g.lookRay[0];
    if (!ray || ray.x !== found.tx || ray.y !== found.ty) fail('1 ray', 'the look ray was not drawn on the pointer\'s square');
    else ok('1 the look ray marks that same square');
  }
}

// ---- 2. the pointer leaves the window: X answers underfoot ---------------------
{
  for (const fn of dom.canvas._listeners.get('pointerleave') || []) fn({});
  if (g.hoverTile) fail('2 leave', 'the hover outlived the pointer leaving the window');
  pressKey('x');
  const got = last(g);
  const mine = said(describeTile(g, g.player.x, g.player.y));
  if (got !== `Underfoot: ${mine}`) fail('2 underfoot', `X said "${got.slice(0, 90)}"`);
  else ok('2 with no square under the pointer, X names the rider\'s own square and says "Underfoot:"');
}

// ---- 3. the March: the pointer on a town that is not the rider's square -------
{
  let done = false;
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    if (!g.march) continue;
    g.state = 'march';
    // a March frame registers the March's own click rows; without it the
    // maze frame's rows are still standing and catch the pointer
    g.render();
    const m = g.march;
    const cw = Math.floor(g.vw / m.w), ch = Math.floor(g.vh / m.h);
    const towns = (m.objects || []).filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city') && (o.x !== m.x || o.y !== m.y));
    // the first town not under a bar row
    const town = towns.find((o) => {
      g.onPointerMove(mv(o.x * cw + cw / 2, o.y * ch + ch / 2));
      return g.hoverTile && g.hoverTile.x === o.x && g.hoverTile.y === o.y;
    });
    if (!town) continue;
    const want = said(describeTile(g, town.x, town.y, g.hoverZone === 'margin' ? { groundOnly: true } : null));
    g.doExamineHere();
    const got = last(g);
    if (got !== want) fail('3 march', `X said "${got.slice(0, 90)}", the hover says "${want.slice(0, 90)}"`);
    else ok(`3 March — X names ${town.name || 'the town'} under the pointer, not the rider's square`);
    // ---- 4. the pointer ON the rider: the rider's square, with no "Underfoot:"
    g.onPointerMove(mv(m.x * cw + cw / 2, m.y * ch + ch / 2));
    g.doExamineHere();
    const here = last(g);
    const mine = said(describeTile(g, m.x, m.y, g.hoverZone === 'margin' ? { groundOnly: true } : null));
    if (here !== mine) fail('4 on rider', `X said "${here.slice(0, 90)}"`);
    else ok('4 with the pointer on the rider, X names the rider\'s square as the hover does');
    done = true;
    break;
  }
  if (!done) fail('3 march', 'no March carried a town off the rider\'s square');
}

console.log(problems.length ? `examine hover: ${problems.length} problem(s)` : 'examine hover: all ok');
process.exit(problems.length ? 1 : 0);
