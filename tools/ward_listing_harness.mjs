// ============================================================================
// WARD LISTING HARNESS — v11.56. The stanchion's Malbolge listing is seen.
//
// Douglas, 2026-10-21: "it used to list out the Malbolge program with the cute
// animation, we want that restored for the Stanchion unlocks." Measured: from
// 2.35 to 11.55 the portal set the listing and handed the rider to the March in
// the same keystroke, and the March never painted it (0 paints in ten seconds,
// on 3.30, 5.52, 9.50, 11.30 and 11.55 run as shipped).
//
//   1. a portal crossing at speed breaks the ward and sets the listing
//   2. on the March, the listing is painted every frame of its life, and the
//      glyphs it paints are the program's own bytes
//   3. when it has burned off, the stanchion's passage is painted
//   4. a crossing without the speed sets no listing (the ward holds)
//
//   node --import ./tools/register_hooks.mjs tools/ward_listing_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('ward listing harness');

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0]);
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  for (const e of g.enemies) if (!e.benign) e.hp = 0;
  g.enemies = g.enemies.filter((e) => e.hp > 0);
  g.player.x = g.portal.x; g.player.y = g.portal.y;
  return g;
}

// ---- 1-3. at speed: the ward breaks, the listing plays on the March, then the passage ----
{
  const g = boot(1001);
  g.player.momentum = 9;
  const seen = { listing: 0, frames: 0, passage: 0, glyphs: new Set() };
  const ctx = g.ctx;
  const fill = ctx.fillText.bind(ctx);
  let inListing = false;
  ctx.fillText = function (s, x, y, w) { if (inListing && typeof s === 'string' && s.length === 1) seen.glyphs.add(s); return fill(s, x, y, w); };
  const dc = g.drawCipherReveal.bind(g), ds = g.drawStanchionRead.bind(g);
  g.drawCipherReveal = function () { if (this.cipherReveal) { seen.listing++; inListing = true; } try { return dc(); } finally { inListing = false; } };
  g.drawStanchionRead = function () { if (this.stanchionRead && !this.cipherReveal) seen.passage++; return ds(); };
  g.checkTileEvents();
  const cr = g.cipherReveal;
  if (g.state !== 'march' || !cr) fail('1 crossing', `state ${g.state}, listing ${!!cr}`);
  else ok(`1 a crossing at speed breaks the ward and sets the listing: "${cr.text}" (${cr.src.length} bytes, ${cr.steps} steps)`);
  const src = cr ? cr.src : '';
  const life = cr ? Math.ceil(cr.ttl * 60) : 0;
  for (let f = 0; f < life + 120; f++) { g.update(1 / 60); g.render(); if (g.cipherReveal) seen.frames++; }
  if (!cr) fail('2 painted', 'no listing to paint');
  else if (seen.listing < seen.frames || seen.listing < life * 0.9) fail('2 painted', `painted ${seen.listing} of ${seen.frames} frames it was alive`);
  else {
    const foreign = [...seen.glyphs].filter((c) => !src.includes(c));
    if (!seen.glyphs.size || foreign.length) fail('2 glyphs', `${seen.glyphs.size} glyphs drawn, ${foreign.length} not in the program (${foreign.slice(0, 5).join('')})`);
    else ok(`2 on the March the listing is painted every frame of its ${cr.ttl}s (${seen.listing} frames), and every glyph it draws is one of the program's own ${new Set(src).size} characters`);
  }
  for (let f = 0; f < 300; f++) { g.update(1 / 60); g.render(); }
  if (!seen.passage) fail('3 passage', 'the stanchion passage was never painted after the listing burned off');
  else ok(`3 then the stanchion's passage is painted (${seen.passage} frames)`);
}

// ---- 4. without the speed: the ward holds and nothing is listed ----
{
  const g = boot(1011);
  g.player.momentum = 0;
  g.checkTileEvents();
  if (g.cipherReveal) fail('4 holds', 'a crossing without speed set a listing');
  else ok(`4 a crossing without the speed sets no listing (the ward holds; state ${g.state})`);
}

console.log(problems.length ? `ward listing harness: ${problems.length} problem(s)` : 'ward listing harness: the ward burns where the rider can see it');
process.exit(problems.length ? 1 : 0);
