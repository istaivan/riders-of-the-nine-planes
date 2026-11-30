// ============================================================================
// PASS-DOWN HARNESS — v10.85: the green D gives to the troops, and a click on
// it is not lost under rows left over from earlier frames.
//
//   node --import ./tools/register_hooks.mjs tools/passdown_harness.mjs
//
// Douglas, 2026-10-16: "the circled green D still doesn't let us G)ive to the
// troops ... something intercepts so the click doesn't count." Measured:
// the v10.84 D ran companyRummage, which hands only to the party, never to the
// muster line; and in plain play the click rows piled up by ~26 a frame.
// Real pointer events through onPointerDown / onPointerUp; soldiers come from
// the real roster maker (_sendStipendMen → fundColumnMan).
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

console.log('pass-down harness');
const g = boot(10851);
g.debugElevate(); g.cutscene = null;
g.state = 'play'; g.cut3d = null;
g._sendStipendMen({ men: 3, to: 'you' }, null);
const pack = g.kit.pack;
for (let i = 0; i < 40; i++) pack.push(makeConsumable(i % 3 ? 'field_ration' : 'water_skin'));

// ---- 1. the click rows do not pile up frame on frame -----------------------------
{
  g.render(); const a = (g._menuHits || []).length;
  for (let i = 0; i < 10; i++) g.render();
  const b = (g._menuHits || []).length;
  if (b !== a) fail('1 rows', `the plane's click rows grew ${a} -> ${b} over ten frames`);
  else ok(`1 the plane's click rows hold at ${b} over ten frames`);
}

// ---- 2. no ghost D: the pack page's D is gone when the pack is closed -------------
{
  g.kitOpen = 'pack'; g.render();
  const onPage = (g._menuHits || []).filter((h) => h.key === 'dist:retinue').map((h) => h.x + ',' + h.y);
  g.kitOpen = null; g.render();
  const after = (g._menuHits || []).filter((h) => h.key === 'dist:retinue').map((h) => h.x + ',' + h.y);
  const ghost = onPage.filter((p) => after.includes(p) && after.length > 1);
  if (after.length !== 1) fail('2 ghost', `with the pack closed there are ${after.length} green D rows (${after.join(' ')})`);
  else if (ghost.length) fail('2 ghost', `the pack page's D still answers at ${ghost.join(' ')}`);
  else ok('2 with the pack closed there is one green D row, the one you can see');
}

// ---- 3. a click on the green D reaches the troops ----------------------------------
{
  const [, soldiers] = g.passDownTiers();
  if (!soldiers.length) fail('3 troops', 'the real roster maker raised no soldiers into the muster');
  const held = (w) => ((w.kit && w.kit.pack) || []).length + ((w.stash || []).length) + ((w.baggage || []).length);
  const before = soldiers.map(held);
  let dAt = null;
  const ft = g.ctx.fillText.bind(g.ctx);
  g.ctx.fillText = (t, x, y, ...a) => { if (t === 'D') dAt = { x, y }; return ft(t, x, y, ...a); };
  g.render();
  g.ctx.fillText = ft;
  const p0 = pack.length;
  if (!dAt) fail('3 D', 'the green D was not drawn in plain play with a full pack');
  else {
    g.onPointerDown(ev(dAt.x, dAt.y)); g.onPointerUp(ev(dAt.x, dAt.y));
    const after = soldiers.map(held);
    const gained = after.reduce((s, n, i) => s + Math.max(0, n - before[i]), 0);
    if (pack.length >= p0) fail('3 D', `clicking the D moved nothing (${p0} -> ${pack.length})`);
    else if (!gained) fail('3 troops', `the D moved ${p0 - pack.length} things and none reached the ${soldiers.length} soldiers`);
    else ok(`3 one click on the green D: pack ${p0} -> ${pack.length}, and the ${soldiers.length} soldiers in the line took ${gained}`);
  }
}

// ---- 4. v10.86 — the green D rides the March, and its click reaches the troops there ----
{
  const { regionsOf } = await import('../live/src/reach.js');
  const r0 = regionsOf(g.reach, 'reach')[0];
  g.regionId = r0.id; g.march = null; g.enterMarch(true);
  g.state = 'march'; g.kitOpen = null;
  for (let i = 0; pack.length < 40 && i < 40; i++) pack.push(makeConsumable(i % 3 ? 'field_ration' : 'water_skin'));
  const [retinue, soldiers] = g.passDownTiers();
  const company = retinue.concat(soldiers);   // retinue first, then the line: whoever has room
  const held = (w) => ((w.kit && w.kit.pack) || []).length + ((w.stash || []).length) + ((w.baggage || []).length);
  const before = company.map(held);
  let dAt = null;
  const ft = g.ctx.fillText.bind(g.ctx);
  g.ctx.fillText = (t, x, y, ...a) => { if (t === 'D') dAt = { x, y }; return ft(t, x, y, ...a); };
  g.render();
  g.ctx.fillText = ft;
  const p0 = pack.length;
  if (!dAt) fail('4 March D', 'the green D was not drawn on the March with a full pack');
  else {
    g.onPointerDown(ev(dAt.x, dAt.y)); g.onPointerUp(ev(dAt.x, dAt.y));
    const gained = company.map(held).reduce((s, n, i) => s + Math.max(0, n - before[i]), 0);
    if (pack.length >= p0) fail('4 March D', `clicking the March's D moved nothing (${p0} -> ${pack.length})`);
    else if (!gained) fail('4 March company', 'the March D moved things and none reached the company');
    else ok(`4 the green D on the March: pack ${p0} -> ${pack.length}, the company (retinue, then the line) took ${gained}`);
  }

  // ---- 5. v10.86 — the March's bottom line hovers: the mount's card names her, her HP share, her worn effects
  const stats = g._marchStats || [];
  const mount = stats.find((s) => s.key === 'MOUNT');
  if (stats.length !== 5 || !mount) fail('5 hovers', `the March bar kept ${stats.length} chip rects (${stats.map((s) => s.key).join(',')})`);
  else {
    g.onPointerMove({ clientX: mount.x + 4, clientY: mount.y + 6, preventDefault() {} });
    const card = g.marchStatCard(g._marchStatKey);
    let drew = false;
    const ft2 = g.ctx.fillText.bind(g.ctx);
    g.ctx.fillText = (t, x, y, ...a) => { if (String(t).includes('worn, both')) drew = true; return ft2(t, x, y, ...a); };
    g.render();
    g.ctx.fillText = ft2;
    const text = card ? card.lines.join(' | ') : '';
    if (g._marchStatKey !== 'MOUNT') fail('5 hover key', `the pointer over MOUNT read ${g._marchStatKey}`);
    else if (!card || !card.art || !/her own \d+/.test(text) || !/her barding/.test(text)) fail('5 card', `the mount card reads "${text}"`);
    else if (!drew) fail('5 draw', 'the mount card was not drawn');
    else ok(`5 hover on MOUNT: ${text.slice(0, 150)}`);
    for (const k of ['DAY', 'TRAVEL', 'ESSENCE', 'HP']) {
      const c = g.marchStatCard(k);
      if (!c || c.lines.length < 2) fail('5 ' + k, `no card for ${k}`);
    }
  }
}

console.log(problems.length ? `pass-down harness: ${problems.length} problem(s)` : 'pass-down harness: the green D gives to the troops, and its click is its own');
process.exit(problems.length ? 1 : 0);
