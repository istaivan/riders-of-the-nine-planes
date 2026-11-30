// ============================================================================
// MOUSE CONTROLS HARNESS — v10.30: what you can see, you can click.
//
//   node --import ./tools/register_hooks.mjs tools/mouse_controls_harness.mjs
//
// Douglas, 2026-10-14: the green circled D could not be clicked; the event
// log's two sliders ignored the mouse; every other slider like them, too;
// and right after F10 the left-hand plates showed the towns earning nothing.
// Real pointer events through onPointerDown / onPointerMove / onPointerUp.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { makeConsumable } = await import('../live/src/victuals.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
const ev = (x, y) => ({ pointerId: 1, button: 0, clientX: x, clientY: y, preventDefault() {} });

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('mouse controls harness');
const g = boot(10301);

// ---- 1. the green D answers a click with the pack open ------------------------
{
  const pack = g.kit.pack;
  for (let i = 0; i < 30; i++) pack.push(makeConsumable(i % 2 ? 'field_ration' : 'water_skin'));
  g.kitOpen = 'pack';
  let dAt = null;
  const ft = g.ctx.fillText.bind(g.ctx);
  g.ctx.fillText = (t, x, y, ...a) => { if (t === 'D') dAt = { x, y }; return ft(t, x, y, ...a); };   // the last drawn: the D you can see
  g.render();
  g.ctx.fillText = ft;
  const before = pack.length;
  if (!dAt) fail('1 D', 'the green D was not drawn with the pack open');
  else {
    g.onPointerDown(ev(dAt.x, dAt.y)); g.onPointerUp(ev(dAt.x, dAt.y));
    if (pack.length >= before) fail('1 D', `clicking the D with the pack open moved nothing (${before} -> ${pack.length})`);
    else ok(`1 with the pack open, clicking the green D hands ${before - pack.length} things to the retinue`);
  }
  // and its label is part of the button
  g.kitOpen = null;
  g.render();
  const hit = (g._menuHits || []).find((h) => h.key === 'dist:retinue');
  if (hit && hit.w < 26 + 60 + 10) fail('1b label', `the D's click region is ${hit.w}px wide; its label runs past it`);
  else ok(`1b the D's click region covers its label (${hit ? hit.w : 'n/a'}px)`);
}

// ---- 2. the log's vertical bar: click the top of the track, drag the thumb -----
{
  for (let i = 0; i < 240; i++) g.pushLog(`harness line ${i}`);
  g.logScroll = 0;
  g.render();
  const b = g._sbars && g._sbars['log-v'];
  if (!b) fail('2 log-v', 'the log\'s vertical bar registers nothing the mouse can hold');
  else {
    g.onPointerDown(ev(b.x + 1, b.y + 2));
    const jumped = g.logScroll | 0;
    g.onPointerMove(ev(b.x + 1, b.y + b.h - 2));
    const dragged = g.logScroll | 0;
    g.onPointerUp(ev(b.x + 1, b.y + b.h - 2));
    if (jumped <= 0) fail('2 log-v', 'a click at the top of the track did not read back');
    else if (dragged >= jumped) fail('2 log-v', `dragging down did not come forward (${jumped} -> ${dragged})`);
    else ok(`2 the log's vertical bar: a click at the top reads ${jumped} back; dragging to the bottom comes forward to ${dragged}`);
  }
}

// ---- 3. the log's horizontal bar --------------------------------------------------
{
  g.logScroll = 0; g.logScrollX = 0;
  g.pushLog('A very long line of the chronicle that runs well past the band so that the horizontal bar must appear and be reachable by the hand that holds the mouse, as it should be, because a bar that only draws is furniture.');
  g._logWidestKey = null;
  g.render();
  const b = g._sbars && g._sbars['log-h'];
  if (!b || b.max <= 0) fail('3 log-h', 'the log\'s horizontal bar registers nothing the mouse can hold');
  else {
    g.onPointerDown(ev(b.x + b.w - 2, b.y + 1)); g.onPointerUp(ev(b.x + b.w - 2, b.y + 1));
    if ((g.logScrollX | 0) <= 0) fail('3 log-h', 'a click at the right of the track did not read on');
    else ok(`3 the log's horizontal bar: a click at the right reads on ${g.logScrollX | 0}px`);
  }
}

// ---- 4. the page bar (long pages and plates) ---------------------------------------
{
  g._splashScrollMax = 300; g.splashScroll = 0;
  g.drawVScroll(500, 100, 7, 400);
  const b = g._sbars && g._sbars.page;
  if (!b) fail('4 page', 'the page bar registers nothing the mouse can hold');
  else {
    g._menuHits = []; g._kitActionHits = [];
    g.onPointerDown(ev(b.x + 3, b.y + b.h - 2)); g.onPointerUp(ev(b.x + 3, b.y + b.h - 2));
    if ((g.splashScroll | 0) < 250) fail('4 page', `a click at the bottom of the track scrolled to ${g.splashScroll}`);
    else ok(`4 the page bar: a click at the bottom scrolls the page to ${g.splashScroll | 0}/300`);
  }
}

// ---- 5. after F10 the parcels earn: the left-hand plates read real coin ------------
{
  const h = boot(10302);
  h.render = () => {};
  for (let i = 0; i < 3; i++) h.debugElevate();
  const D = h.dominionPlateData();
  const coin = D.parcels.reduce((a, r) => a + (r.coin | 0), 0);
  const ground = (h.ascent.holdings || []).every((x) => x && x.ground);
  const cut = D.parcels.filter((r) => r.cutOff).length;
  if (!ground) fail('5 F10', 'an F10 parcel has no ground (it skipped adoptHolding)');
  else if (coin <= 0) fail('5 F10', `after F10 the DOMINION parcels earn ${coin} coin a season`);
  else ok(`5 after F10 x3 the DOMINION parcels earn ¤${coin} a season (${D.parcels.length} parcels, ${cut} cut off), every one with ground`);
}

// ---- 6. a town that works star-metal raises a Forge from it --------------------------
{
  const TC = await import('../live/src/towncraft.js');
  const a = TC.assessTown({ key: 'harness:starmetal', rares: [['starmetal', 1]] }, { stores: {}, coin: 0 });
  if (!a.improvements.includes('forge')) fail('6 forge', 'a star-metal town with no iron works raised no Forge');
  else ok('6 a town working star-metal (3 iron) raises a Forge from it — production is works and rares together');
}

// ---- 7. the outriders' word is only as good as the company's intel -------------------
{
  const R = await import('../live/src/relief.js');
  let s = 11; const rng = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let exact = 0, wrong = 0, feints = 0;
  for (let i = 0; i < 300; i++) { const a = R.scoutReport({ size: 4, eta: 6 }, 3, rng); if (a.saidSize === 4 && a.saidEta === 6 && !a.feint) exact++; const b = R.scoutReport({ size: 4, eta: 6 }, 0, rng); if (b.saidSize !== 4 || b.saidEta !== 6) wrong++; if (b.feint) feints++; }
  const f = { warned: true, left: 5, eta: 6, saidEta: 8, size: 4, saidSize: 6 };
  const line = R.foeLine(f);
  if (exact !== 300) fail('7 fog', `full intel misreported ${300 - exact} of 300`);
  else if (!wrong || !feints) fail('7 fog', 'no intel never misreports or feints');
  else if (!/IN 7 · ABOUT 6/.test(line)) fail('7 fog', `the HUD shows the truth, not the report: "${line}"`);
  else ok(`7 full intel reports true; none errs (${wrong}/300) and is sometimes fed a feint (${feints}); the HUD shows the report ("${line}")`);
}

if (problems.length) { console.log(`mouse controls harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('mouse controls harness: what you can see, you can click');
