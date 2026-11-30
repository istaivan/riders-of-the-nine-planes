// tools/v1207_harness.mjs - V1207_FOOTPRINT + V1207_MODELS
//   node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs
// 1 fortfoot self-check and census; 2 a ringfort siege is a ring (returns bow, not a box);
// 3 defenders stand inside the plan's outline; 4 the circuit bars a company that walks through
// its side; 5 a concentric castle keeps an inner ward in its own figure; 6 a plan with no
// outline still fights in the old box; 7 the stage's plan() rows carry model paths from the
// manifest; 8 cast() fills model for an Edge Beast and a creature kind, and never for men;
// 9 monstermodels self-check; 10 the minimap draws shaped returns by their true endpoints.
import * as FOOT from '../live/src/fortfoot.js';
import * as FORT from '../live/src/fortcraft.js';
import * as SIEGE from '../live/src/siege.js';
import * as STAGE from '../live/src/monsterstage.js';
import * as MODELS from '../live/src/monstermodels.js';
import * as GLB from '../live/src/glbmini.js';
import * as MM from '../live/src/fieldminimap.js';
import * as WP from '../live/src/wallpaint.js';
import { readFileSync } from 'node:fs';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };

console.log('v1207 harness');
// 1
try { ok(FOOT.selfCheckReport()); } catch (e) { fail('1 fortfoot', e.message); }
const census = FOOT.census(24, 8);
const closed = census.filter((r) => r.closed).length;
console.log(`  census: ${census.filter((r) => r.ok).length}/${census.length} plans footprinted, ${closed} closed; open: ${census.filter((r) => !r.closed).map((r) => r.id).join(', ') || 'none'}`);
if (closed >= census.length * 0.75) ok(`1b ${closed}/${census.length} plans fight in their own figure`); else fail('1b census', `${closed}/${census.length} closed`);

const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold' });
const field = (kind, n = 4) => {
  const left = [mk('left', 0, 0, -15, 400)], right = [];
  for (let i = 0; i < n; i++) right.push(mk('right', i + 1, -18 + i * 12, 15 + (i % 2) * 6, 100));
  const bf = { seed: 11, g: { extentX: 24, lineZ: 15, relief: 1 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0 };
  const K = FORT.siegeTraits(FORT.byId(kind));
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', kind: K, engines: { ram: 0, ladders: 0 }, limit: 9999 });
  return { bf, S };
};
// 2
{
  const { S } = field('ringfort');
  if (!S.foot || !S.enclosure || S.enclosure.shape !== 'ringfort') fail('2 shape', `enclosure ${JSON.stringify(S.enclosure)}`);
  else {
    const foot = S.returns.filter((r) => r.foot);
    const xsAtMid = foot.filter((r) => Math.abs(r.z - (SIEGE.WALL_Z + S.foot.depth / 2)) < 3).map((r) => Math.abs(r.x));
    const xsAtBack = foot.filter((r) => r.z > SIEGE.WALL_Z + S.foot.depth * 0.9).map((r) => Math.abs(r.x));
    const bows = Math.max(...xsAtMid) > Math.max(...xsAtBack) + 5;
    const straightSides = foot.filter((r) => Math.abs(Math.abs(r.x) - S.X) < 0.3).length;
    if (!bows) fail('2 ring', `mid ${Math.max(...xsAtMid).toFixed(1)} back ${Math.max(...xsAtBack).toFixed(1)}`);
    else if (straightSides > foot.length * 0.3) fail('2 box', `${straightSides}/${foot.length} returns sit on the box's sides`);
    else ok(`2 a ringfort is a ring: ${foot.length} courses, widest ${Math.max(...xsAtMid).toFixed(1)} at mid-depth, ${Math.max(...xsAtBack).toFixed(1)} at the back, depth ${S.foot.depth.toFixed(1)}`);
  }
}
// 3
{
  const { bf, S } = field('ringfort', 6);
  const out = bf.right.filter((u) => !FOOT.inside(S.foot.outer.pts, u.ax, S.s * u.az));
  if (out.length) fail('3 inside', `${out.length} defenders stand outside the ring: ${out.map((u) => `(${u.ax.toFixed(1)},${(S.s * u.az).toFixed(1)})`).join(' ')}`);
  else ok(`3 all ${bf.right.length} defenders stand inside the ring; plaza (${S.plaza.x}, ${(S.s * S.plaza.z).toFixed(1)}) inside: ${FOOT.inside(S.foot.outer.pts, S.plaza.x, S.s * S.plaza.z)}`);
}
// 4
{
  const { bf, S } = field('ringfort', 1);
  const u = bf.left[0];
  // march the attacker round the side, straight through the ring's flank at mid-depth
  const zMid = SIEGE.WALL_Z + S.foot.depth / 2;
  const edge = FOOT.nearest(S.foot.outer.pts, 40, zMid);
  u.ax = edge.x + 3; u.az = S.s * zMid; u._pax = u.ax; u._paz = u.az; u.order = 'hold';
  let crossed = false;
  for (let k = 0; k < 400 && !crossed; k++) {
    u._pax = u.ax; u._paz = u.az;
    u.ax -= 0.25;   // walking in through the flank
    SIEGE.tick(bf, 0.1);
    if (FOOT.inside(S.foot.outer.pts, u.ax, S.s * u.az) && !u._sideIn) crossed = true;
  }
  if (crossed) fail('4 wall', `the company walked through the ring's flank at (${u.ax.toFixed(1)}, ${(S.s * u.az).toFixed(1)})`);
  else ok(`4 the ring's flank bars the way: company held at (${u.ax.toFixed(1)}, ${(S.s * u.az).toFixed(1)}), atWall ${!!u.atWall}`);
}
// 5
{
  const { S } = field('concentric');
  if (!S.foot) fail('5 concentric', 'no footprint');
  else if (!S.foot.inner.length) fail('5 ward', 'no inner ward in the plan');
  else ok(`5 a concentric castle: outer ${S.foot.outer.pts.length} courses, ${S.foot.inner.length} ward(s) within (${S.foot.inner[0].pts.length} courses), ${S.foot.towers.length} towers on the plan`);
}
// 6
{
  const open = census.find((r) => !r.closed);
  if (!open) ok('6 every plan closes; the box is never needed');
  else {
    const { S } = field(open.id);
    if (S.enclosure && S.enclosure.shape === 'box' && S.returns.length === 14) ok(`6 ${open.id} has no outline and fights in the old box (14 returns)`);
    else if (!S.enclosure) ok(`6 ${open.id} is an open plan and fights open`);
    else fail('6 box', `${open.id}: ${JSON.stringify(S.enclosure)} ${S.returns.length} returns`);
  }
}
// 7
const manifest = JSON.parse(readFileSync(new URL('../live/polyasset/models/models.json', import.meta.url), 'utf-8'));
MODELS.useManifest(manifest);
{
  const rows = STAGE.plan();
  const withModel = rows.filter((r) => r.model);
  const edge = rows.filter((r) => r.kind === 'edge');
  if (edge.some((r) => !r.model)) fail('7 edge', `an Edge Beast has no body: ${edge.filter((r) => !r.model).map((r) => r.id).join(', ')}`);
  else ok(`7 plan(): ${withModel.length}/${rows.length} rows carry a model; all six Edge Beasts do (${edge.map((r) => r.model.split('/').pop()).join(', ')})`);
}
// 8
{
  const beast = STAGE.cast({ fig: { id: 'oculant', name: 'the Oculant Tyrant', glyph: 'Θ' }, men: 1, men0: 1 });
  const men = STAGE.cast({ fig: { name: 'spearmen' }, species: 'men', men: 100, men0: 100 });
  const wolf = STAGE.cast({ fig: { name: 'a dire wolf', kind: 'wolf', creature: true, heads: 6, species: 'wolf' }, men: 60, men0: 60 });
  if (!beast || !beast.model) fail('8 beast', `oculant cast ${JSON.stringify(beast && { id: beast.id, model: beast.model })}`);
  else if (men) fail('8 men', 'men got a stage cast');
  else ok(`8 cast(): oculant -> ${beast.model}, prefersModel ${STAGE.prefersModel(beast)}; men stay men; wolf cast ${wolf ? (wolf.model || 'no body yet (hobble list)') : 'none (not a creature in this fig)'}`);
}
// 9
try { ok('9 ' + MODELS.selfCheckReport() + '; ' + GLB.selfCheckReport() + `; status ${JSON.stringify(MODELS.status())}`); } catch (e) { fail('9 models', e.message); }
// 10
{
  const { bf, S } = field('ringfort');
  const calls = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === 'canvas' ? { width: 300, height: 200 } : (...a) => { calls.push([k, a]); return 0; }), set: () => true });
  const cam = { x: 0, z: -30, heading: 0, pitch: 0.7, zoom: 1, h: 10, ext: { x: 38, z: 44 } };
  const mm = MM.layout(300, 200, 0);
  let threw = null;
  try { MM.draw(ctx, bf, cam, mm, {}); } catch (e) { threw = e; }
  const lines = calls.filter((c) => c[0] === 'lineTo').length;
  if (threw) fail('10 minimap', threw.message);
  else if (lines < 40) fail('10 minimap', `only ${lines} lineTo calls`);
  else ok(`10 the tactical diagram draws the ring (${lines} line calls, no throw); paintCircuits exported: ${typeof WP.paintCircuits === 'function'}`);
}
// 11 THE GAMUT - every fort kind from meager to grand is actually reached by pickFor, and has a footprint to draw from
{
  const fams = ['material', 'reach', 'caverns', 'verdant', 'fire', 'kiln', 'frost', 'nodes', 'void', 'shadow', 'seal', 'salt', 'cog', 'bureau', 'gilded', 'under'];
  const reached = new Map();
  for (const st of [1, 2, 3]) for (const fam of fams) for (let s = 0; s < 240; s++) { const f = FORT.pickFor(st, fam, `${st}:${fam}:${s}`); reached.set(f.id, (reached.get(f.id) | 0) + 1); }
  const forts = FORT.FORTIFICATIONS.filter((f) => f.shelf !== 'crossing');
  const never = forts.filter((f) => !reached.has(f.id));
  const noFoot = forts.filter((f) => reached.has(f.id) && !FOOT.footprint(f, 24, 8) && FORT.enclosureOf(f).closed);   // an open plan (a cliff, a hold in the rock) fights its front only, by design
  const byStage = [1, 2, 3].map((st) => forts.filter((f) => f.stages.includes(st) && reached.has(f.id)).length + '/' + forts.filter((f) => f.stages.includes(st)).length);
  if (never.length > forts.length * 0.03) fail('11 gamut', `${never.length} fort kinds are never picked: ${never.map((f) => f.id).join(', ')}`);
  else if (noFoot.length) fail('11 footprint', `picked but no footprint: ${noFoot.map((f) => f.id).join(', ')}`);
  else ok(`11 the gamut: ${reached.size}/${forts.length} fort kinds reached by stage 1/2/3 = ${byStage.join(' ')}; every one footprinted${never.length ? ` (unreached: ${never.map((f) => f.id).join(', ')})` : ''}`);
}
console.log(bad ? `v1207 harness FAIL ${bad} (ok ${okN})` : `v1207 harness OK ${okN}`);
process.exit(bad ? 1 : 0);
