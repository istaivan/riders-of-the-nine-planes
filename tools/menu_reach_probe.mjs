// ============================================================================
// THE MENUS' REACHABILITY, MEASURED — v11.57 (owed, docs/GREAT_GAME_ANALYSIS_v11_55.md §3: "reachability per state
// (which panes are one key from where), and whether any two panes can be open at once and both take keys").
//
// For each state (a plane, the March), from a fresh game, every key is pressed once and the pane it opens is read off
// the game's own flags (every truthy property named *Open, *Pane, pending*, show*); Escape must close it. Then, with each
// pane open, every other key is pressed: a second pane flag turning on while the first stays on is a STACK, recorded with
// the key. Writes _out/menu-reach.json.  node --import ./tools/register_hooks.mjs tools/menu_reach_probe.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
import { writeFileSync } from 'node:fs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');

const KEYS = [...'abcdefghijklmnopqrstuvwxyz', ...'CEFHIKLMRTWX', ...'0123456789', '?', 'Tab'];
const FLAG = /(Open|Pane)$|^pending[A-Z]|^show[A-Z]/;
const dom = globalThis.__riderDom;
function boot(state) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = 11570;
  g.newRun(MOUNTS[0], { seed: 11570 });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 3; g.movesMade = 600;
  if (state === 'march') { for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; } g.state = 'march'; }
  return g;
}
const flagsOf = (g) => new Set(Object.keys(g).filter((k) => FLAG.test(k) && g[k] && typeof g[k] !== 'function'));
const out = {};
for (const state of ['play', 'march']) {
  const base = flagsOf(boot(state));
  const opens = {};   // key -> [flags]
  const stuck = [];
  for (const key of KEYS) {
    const g = boot(state);
    const s0 = g.state;
    try { pressKey(key); } catch (e) { opens[key] = [`threw: ${e.message}`]; continue; }
    const now = [...flagsOf(g)].filter((f) => !base.has(f));
    if (!now.length) { if (g.state !== s0) opens[key] = [`state -> ${g.state}`]; continue; }
    opens[key] = now;
    try { pressKey('Escape'); } catch (_) { /* recorded below */ }
    const left = [...flagsOf(g)].filter((f) => !base.has(f));
    if (left.length) stuck.push(`${key}: Escape left ${left.join(', ')} open`);
  }
  // stacks: with each pane open, every other key
  const stacks = [];
  for (const [key, flags] of Object.entries(opens)) {
    if (flags.some((f) => /^state|^threw/.test(f))) continue;
    for (const k2 of Object.keys(opens)) {   // the second key: any that opens something in this state
      if (k2 === key) continue;
      const g = boot(state);
      pressKey(key);
      const first = [...flagsOf(g)].filter((f) => !base.has(f));
      if (!first.length) continue;
      try { pressKey(k2); } catch (_) { continue; }
      const after = [...flagsOf(g)].filter((f) => !base.has(f));
      const still = first.filter((f) => after.includes(f));
      const added = after.filter((f) => !first.includes(f));
      if (still.length && added.length) stacks.push(`${key} (${first.join('+')}) then ${k2} -> also ${added.join('+')}`);
    }
  }
  out[state] = { opens, stuck, stacks };
  console.log(`\n== ${state}: ${Object.keys(opens).length} keys open something`);
  for (const [k, f] of Object.entries(opens)) console.log(`   ${k.padEnd(4)} -> ${f.join(', ')}`);
  console.log(`   Escape fails to close: ${stuck.length ? stuck.join(' | ') : 'none'}`);
  console.log(`   two panes at once: ${stacks.length ? '\n     ' + stacks.join('\n     ') : 'none'}`);
}
writeFileSync(new URL('../_out/menu-reach.json', import.meta.url), JSON.stringify(out, null, 2));
