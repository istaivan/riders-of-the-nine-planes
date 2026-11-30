// tools/v1232_harness.mjs - V1232 (12.32) gates: every model turned to its foe (the riders sat sideways), the Oculant hovers, the scatter
// drawn, the clump landing, JS the authority over Odin (H12), the fort footprint census (H15), the forms shelf installed.
// Run: node --import ./tools/register_hooks.mjs tools/v1232_harness.mjs
// Measured first: _out/claude-v1232/facing_tour.js (stills 06-D, 08-10-E*, 04-F), probe_terror.mjs, probe_works.mjs, probe_h12.mjs,
// probe_h15.mjs (logs in _out/claude-v1232/logs/).
import { installDom } from './domstub.mjs';
installDom();
import { readFile } from 'node:fs/promises';
import fs from 'node:fs';
const MM = await import('../live/src/monstermodels.js');
const FM = await import('../live/src/fieldmounts.js');
const MT = await import('../live/src/mounttraits.js');
const TR = await import('../live/src/skyterror.js');
const BF = await import('../live/src/battlefield.js');
const FF = await import('../live/src/fortfoot.js');
const { FORTIFICATIONS } = await import('../live/src/fortcraft.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1232 harness');

// 0 - the touched modules' own checks
{
  const p = [].concat(TR.selfCheck(), MT.selfCheck ? MT.selfCheck() : [], MM.selfCheck(), FM.selfCheck());
  if (p.length) fail('0 self-checks', p.join('; ')); else ok('0 skyterror, mounttraits, monstermodels, fieldmounts self-checks clean');
}
// 1 - every model turned to its foe: the table as looked at, the rider faces where his mount faces, the knob off = 12.31
{
  const p = [];
  const want = { 'troop-horse': -Math.PI / 2, goblin: -Math.PI / 2, ogre: -Math.PI / 2, wolf: -Math.PI / 2, troglodyte: Math.PI, pyrelisk: Math.PI, maulwyrm: 0, 'core-human-fall': 0 };
  for (const [id, y] of Object.entries(want)) if (Math.abs(MM.modelYaw(id) - y) > 1e-9) p.push(`${id} yaw ${MM.modelYaw(id)}`);
  if (MM.modelYaw('mount-horse') !== 0 || MM.modelYaw('mount-winged') !== 0) p.push('a mount body turned twice');
  const calls = [];
  const stub = { isReady: () => true, entryFor: () => ({ height: 1.6 }), modelYaw: MM.modelYaw, paintCore: (c, id, x, y, H, o) => { calls.push({ id, o }); return true; } };
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const u = { i: 2, dir: 1 }, fm = FM.mountOf(u, { mounted: true, mount: 'horse', key: 'h32' });
  FM.paintMan(ctx, stub, Object.assign({}, fm, { body: 'mount-horse' }), 100, 200, 20, { heading: -Math.PI / 2, pitch: 0.4 }, u, '#336699');
  const body = calls.find((c) => c.id === 'mount-horse'), rider = calls.find((c) => c.id === FM.RIDER_ID);
  if (!body || !rider || Math.abs((rider.o.heading - body.o.heading) - Math.PI / 2) > 1e-9) p.push(`rider heading ${rider && rider.o.heading} against the horse's ${body && body.o.heading}`);
  MM.setModelFacing(false); if (MM.modelYaw('troop-horse') !== 0) p.push('knob off still turns'); MM.setModelFacing(true);
  if (p.length) fail('1 facing', p.join('; ')); else ok('1 every model turned to its foe by the table looked at (troop-horse, goblin, ogre, wolf -pi/2; troglodyte, pyrelisk pi); the rider painted a quarter-turn from his +x so he faces where his mount faces; mounts never turned twice; knob off = 12.31');
}
// 2 - the Oculant hovers (its own form); the others stay down; not a winged flight
{
  const o = { fig: { job: 'outsider', name: 'the Oculant Tyrant', glyph: 'Θ' } }, w = { fig: { job: 'outsider', name: 'the Maulwyrm' } };
  const p = [];
  if (!MT.isHoverUnit(o) || !(MT.altitudeOf(o, 0) > 1) || MT.isFlyingUnit(o) || !MT.moatImmune(o)) p.push('the Oculant does not hover over the moat');
  for (const n of ['the Maulwyrm', 'the Hoar-Leviathan', 'the Pyrelisk', 'the Grave-Regal', 'the Un-Colossus']) if (MT.altitudeOf({ fig: { job: 'outsider', name: n } }, 0) !== 0) p.push(`${n} left the ground`);
  MT.setEdgeHover(false); if (MT.altitudeOf(o, 0) !== 0) p.push('knob off still hovers'); MT.setEdgeHover(true);
  if (p.length) fail('2 edge hover', p.join('; ')); else ok(`2 the Oculant Tyrant hovers (altitude ${MT.altitudeOf(o, 0).toFixed(2)}, over a moat, not a winged flight); the other five edge beasts stay down; knob off = 12.31`);
}
// 3 - the scatter drawn: a crowd split open spreads its marks
{
  const g = { file: 1, rank: 1 };
  const u = { i: 7, dir: 1, files: 10, fig: { form: 0 }, g, men: 900 };
  const spread = (k0) => { u._openK = k0; let s = 0; for (let k = 0; k < 40; k++) { const o = BF.markOffset(u, k); s += Math.hypot(o.ox, o.oz); } return s / 40; };
  const a = spread(0), b = spread(1);
  const bf = { left: [], right: [u], units: [u] }; u._openUntil = 12; TR.tick(bf, 0.05, 10.5); const k1 = u._openK; TR.setScatterDrawn(false); TR.tick(bf, 0.05, 10.5); const k0 = u._openK; TR.setScatterDrawn(true);
  if (!(b > a * 1.4) || !(k1 > 0.4 && k1 <= 1) || k0 !== 0) fail('3 scatter', `spread ${a.toFixed(2)} -> ${b.toFixed(2)}, openK ${k1} / off ${k0}`);
  else ok(`3 a crowd the shadow split open spreads its marks (mean ${a.toFixed(2)} -> ${b.toFixed(2)} file-widths), easing back as it closes; knob off = 12.31`);
}
// 4 - the clump landing: a clump past its fall knocks the companies it comes down among, once
{
  const near = { side: 'right', ax: 0, az: 0, men: 800, morale: 0.8 }, far = { side: 'right', ax: 40, az: 0, men: 800, morale: 0.8 };
  const bf = { left: [], right: [near, far], units: [near, far], tossed: [{ flyer: 1, side: 'right', x1: 0.5, z1: 0.5, born: 0, T: 2, clump: 5 }] };
  TR.tick(bf, 0.05, 1.0); const before = near.morale;
  TR.tick(bf, 0.05, 2.5); const once = near.morale; TR.tick(bf, 0.05, 2.6);
  if (before !== 0.8 || !(once < 0.8) || near.morale !== once || far.morale !== 0.8 || !((near.slowUntil || 0) > 2.5)) fail('4 clump landing', `near ${before} -> ${once} -> ${near.morale}, far ${far.morale}`);
  else ok(`4 a clump of 5 comes down among a company: its nerve -${(0.8 - once).toFixed(3)} and a flinch, once; one 40 away untouched (V1233_HURL_CORRECTED - measured at the grab: a roc hurls a clump ~10 units back over its own wing, away from the crowd it took it from; the rule bites where a clump falls among a company)`);
}
// 5 - H12: JS is the authority over Odin
{
  const env = new Proxy({}, { get: () => () => 0, has: () => true }), imports = new Proxy({}, { get: () => env, has: () => true });
  const { instance } = await WebAssembly.instantiate(await readFile(new URL('../live/polyitch/pkg-odin/odin_module.wasm', import.meta.url)), imports);
  globalThis.window = globalThis.window || {}; const saved = globalThis.window.polyitch; globalThis.window.polyitch = { modules: { odin_module: instance.exports } };
  const B = await import('../live/src/battle.js');
  let s = 777; const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const army = () => Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ kind: Math.floor(rnd() * 6), form: Math.floor(rnd() * 5), arcana: Math.floor(rnd() * 6), strength: 20 + Math.floor(rnd() * 400) }));
  const run = () => { let same = 0; for (let i = 0; i < 300; i++) { const a = army(), d = army(), o = { seed: i * 7 + 1, plane: i % 5 }; if (B.fight(a, d, o).outcome === B.fightTwin(a, d, o).outcome) same++; } return same; };
  s = 777; const on = run(); B.setOdinAuthority(true); s = 777; const off = run(); B.setOdinAuthority(false);
  globalThis.window.polyitch = saved;
  if (B.backend() === 'odin' || on !== 300 || !(off < 300)) fail('5 H12', `JS authority ${on}/300, Odin's own ${off}/300`);
  else ok(`5 H12: with Odin loaded, battle.fight agrees with the JS twin in ${on}/300 (Odin's own answers: ${off}/300 - the gap the audit measured); knob = 12.31`);
}
// 6 - H15: no fort plan blown off the field by its smallest outline
{
  const census = () => { let worst = []; for (const f of FORTIFICATIONS) { let fp = null; try { fp = FF.footprint(f, 24, 8); } catch (_) { fp = null; } if (!fp) continue; const outs = [].concat(fp.outer || [], fp.inner || [], fp.strays || []).flat().filter((o) => o && Array.isArray(o.pts)); let w = 0; for (const o of outs) for (const [x] of o.pts) w = Math.max(w, Math.abs(x) - 24); if (w > 0.5) worst.push(`${f.id}+${w.toFixed(0)}`); } return worst; };
  const on = census(); FF.setFootH15(false); const off = census(); FF.setFootH15(true);
  if (on.length || !off.includes('blanketfort+96')) fail('6 H15', `on: ${on.join(',') || 'none'}; off: ${off.join(',') || 'none'}`);
  else ok(`6 H15: every footprinted plan inside its frame (knob off: ${off.join(', ')} - the census's one)`);
}
// 7 - the forms shelf installed for Riders (Douglas: "Yes, install it")
{
  const kit = new URL('../live/polyasset/forms/bodykit.js', import.meta.url), rec = new URL('../live/polyasset/forms/recipes.json', import.meta.url);
  const okKit = fs.existsSync(kit) && fs.readFileSync(kit, 'utf8').includes("MARK = 'POLYASSET_BODYKIT'");
  const n = fs.existsSync(rec) ? JSON.parse(fs.readFileSync(rec, 'utf8')).recipes.length : 0;
  if (!okKit || n < 15) fail('7 shelf', `bodykit ${okKit}, recipes ${n}`); else ok(`7 the polyasset forms shelf is in live/polyasset/forms/ (bodykit.js, beamfont.js, ${n} recipes) - looked at in Riders' renderer (shots2/02-*)`);
}
console.log(bad ? `v1232 FAIL ${bad} (ok ${okN})` : `v1232 OK ${okN}`);
process.exit(bad ? 1 : 0);
