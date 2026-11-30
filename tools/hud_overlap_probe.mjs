// tools/hud_overlap_probe.mjs
// ============================================================================
// THE HUD, MEASURED (the 20%, towards v11.55 §4): at several viewport sizes and
// in several states, render one frame and read the hit regions the frame
// registered (game.menuHit -> _menuHits). Report:
//   * two CLICKABLE regions (not a pane's own swallow) that overlap: a click
//     there goes to whichever drew later, and the player cannot tell which;
//   * a clickable region that runs past the viewport: a button nobody can reach.
// Read-only; prints a table and writes _out/hud-overlap.json.
//   node --import ./tools/register_hooks.mjs tools/hud_overlap_probe.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
import { writeFileSync } from 'node:fs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
  return g;
}
const SIZES = [[1920, 1080], [1366, 768], [1280, 720], [1024, 768]];
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const isPane = (k) => String(k).startsWith('pane:');
const report = [];
const scenes = {
  play: (g) => { g.state = 'play'; },
  march: (g) => { for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; } g.state = 'march'; },
  field: (g) => { for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; } g.state = 'march'; const lord = g.greatGame.lords.find((l) => l && !l.isPlayer); g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: g.march.x, y: g.march.y }, name: 'the probe fort' }); },
  company: (g) => { g.state = 'play'; g.companyOpen = true; },
  paused: (g) => { g.state = 'play'; g.pauseGame(); },
};
for (const [name, enter] of Object.entries(scenes)) {
  for (const [W, H] of SIZES) {
    const g = boot(11550);
    try { enter(g); } catch (e) { report.push({ scene: name, W, H, error: String(e && e.message).slice(0, 80) }); continue; }
    g.vw = W; g.vh = H;
    try { if (g.canvas) { g.canvas.width = W; g.canvas.height = H; } } catch (_) { /* the stub */ }
    g._menuHits = [];
    let err = null;
    try { g.render(); } catch (e) { err = e; }
    const hits = (g._menuHits || []).filter((h) => h && isFinite(h.x) && isFinite(h.w));
    const clickable = hits.filter((h) => !isPane(h.key));
    const overlaps = [];
    for (let i = 0; i < clickable.length; i++) for (let j = i + 1; j < clickable.length; j++) {
      const a = clickable[i], b = clickable[j];
      if (a.key === b.key || !overlap(a, b)) continue;
      // a drop-down's rows over its tab, or a row over its list, is by design; the rest are findings
      const kin = String(a.key).split(':')[0] === String(b.key).split(':')[0];
      if (!kin) overlaps.push(`${a.key} × ${b.key}`);
    }
    const offscreen = clickable.filter((h) => h.x < 0 || h.y < 0 || h.x + h.w > W + 1 || h.y + h.h > H + 1).map((h) => `${h.key} (${Math.round(h.x)},${Math.round(h.y)} ${Math.round(h.w)}×${Math.round(h.h)})`);
    report.push({ scene: name, W, H, hits: hits.length, clickable: clickable.length, overlaps: [...new Set(overlaps)].slice(0, 12), offscreen: offscreen.slice(0, 8), renderError: err ? String(err.message).slice(0, 80) : null });
    try { if (g.cut3d) g.combatLeave(); } catch (_) { /* leave it */ }
  }
}
writeFileSync('_out/hud-overlap.json', JSON.stringify(report, null, 1));
for (const r of report) console.log(`${r.scene.padEnd(8)} ${String(r.W).padStart(4)}×${String(r.H).padEnd(4)} hits ${String(r.hits).padStart(3)} clickable ${String(r.clickable).padStart(3)} | overlaps ${r.overlaps ? r.overlaps.length : '-'}${r.overlaps && r.overlaps.length ? ': ' + r.overlaps.slice(0, 4).join('; ') : ''} | off-screen ${r.offscreen ? r.offscreen.length : '-'}${r.offscreen && r.offscreen.length ? ': ' + r.offscreen.slice(0, 3).join('; ') : ''}${r.renderError ? ' | render: ' + r.renderError : ''}${r.error ? ' | ' + r.error : ''}`);
console.log('written _out/hud-overlap.json');
