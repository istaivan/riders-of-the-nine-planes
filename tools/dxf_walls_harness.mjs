// ============================================================================
// DXF WALLS HARNESS — v11.56. The siege's wall follows the fortification's plan.
//
//   1. every one of the plans has a front trace, finite and in bounds; the
//      curved and pointed kinds are not flat, the straight-fronted ones nearly so
//   2. the SHIPPED block library (live/polyasset/fortifications/fortifications.dxf,
//      decoded by polyasset/dxf.js) gives the same trace as the recipe, plan by plan
//   3. a siege of a star fort: the wall's depth varies along it, within TRACE_DEPTH,
//      and a bare siege (no kind) still stands straight
//   4. fought out, no company of the attackers stands inside an unbroken traced wall
//
//   node --import ./tools/register_hooks.mjs tools/dxf_walls_harness.mjs
// ============================================================================
import { installDom } from './domstub.mjs';
import { readFileSync } from 'node:fs';
installDom();
const FC = await import('../live/src/fortcraft.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const { SCALE } = await import('../live/src/cutaway.js');
const { noiseGround } = await import('../live/src/battleground.js');
await import('../live/polyasset/dxf.js');
const decodeDXF = globalThis.decodeDXF || (globalThis.window && globalThis.window.decodeDXF);

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('dxf walls harness');

// ---- 1. every plan has a front ----
const forts = FC.FORTIFICATIONS.filter((f) => f.shelf !== 'crossing');
{
  let missing = [], bad = [], flatCurved = [];
  const relief = (t) => Math.max(...t.off) - Math.min(...t.off);
  for (const f of forts) {
    const t = FC.frontTrace(f);
    if (!t) { missing.push(f.id); continue; }
    if (t.off.length !== FC.TRACE_SAMPLES || t.off.some((v) => !Number.isFinite(v) || Math.abs(v) > 1.5)) bad.push(f.id);
    if ((f.plan === 'ring' || f.plan === 'star') && relief(t) < 0.02) flatCurved.push(f.id);
  }
  const rings = forts.filter((f) => f.plan === 'ring').map((f) => relief(FC.frontTrace(f)));
  const rects = forts.filter((f) => f.plan === 'castrum' && FC.frontTrace(f)).map((f) => relief(FC.frontTrace(f)));
  if (missing.length > forts.length * 0.05) fail('1 traces', `${missing.length} plans have no front: ${missing.slice(0, 8).join(', ')}`);
  else if (bad.length) fail('1 bounds', `out of bounds: ${bad.slice(0, 8).join(', ')}`);
  else if (flatCurved.length) fail('1 shape', `curved or pointed plans traced flat: ${flatCurved.slice(0, 8).join(', ')}`);
  else ok(`1 ${forts.length - missing.length} of ${forts.length} plans trace a front${missing.length ? ` (${missing.join(', ')} draw nothing a wall can follow)` : ''}; rings bend ${Math.min(...rings).toFixed(2)}-${Math.max(...rings).toFixed(2)} of their width, castra ${Math.min(...rects).toFixed(2)}-${Math.max(...rects).toFixed(2)}`);
}

// ---- 2. the shipped DXF draws the same wall as the recipe ----
{
  const text = readFileSync(new URL('../live/polyasset/fortifications/fortifications.dxf', import.meta.url), 'utf8');
  const geom = decodeDXF(text);
  let worst = 0, worstId = '', compared = 0;
  for (const f of forts) {
    const a = FC.frontTrace(f);
    const b = FC.frontTraceOfParts(FC.partsOfDXF(geom, f));
    if (!a || !b) continue;
    compared++;
    for (let k = 0; k < a.off.length; k++) {
      const d = Math.abs(a.off[k] - b.off[k]) * 2 * 24;   // in paces on a field 48 wide
      if (d > worst) { worst = d; worstId = f.id; }
    }
  }
  if (compared < forts.length * 0.9) fail('2 dxf', `only ${compared} plans compared`);
  else if (worst > 0.25) fail('2 dxf', `the DXF wall strays ${worst.toFixed(3)} paces from the recipe's (${worstId})`);
  else ok(`2 the shipped DXF library traces the same wall as the recipe on ${compared} plans (worst ${worst.toFixed(3)} paces, ${worstId || '-'})`);
}

// ---- 3 + 4. a star fort's siege ----
const fig = (name, men) => ({ name, men, glyph: 'W', color: '#c9a86a', kind: 0, form: 0 });
const field = (seed) => BF.makeField({ kind: 'host', scale: SCALE.host, nameA: 'a', nameB: 'd', left: [fig('a0', 1600), fig('a1', 1600), fig('a2', 1400)], right: [fig('d0', 1200), fig('d1', 1000)], beats: 8, menA: 4600, menB: 2200, seed }, seed, noiseGround(seed));
{
  const star = forts.find((f) => f.plan === 'star' && f.stages.includes(3)) || forts.find((f) => f.plan === 'star');
  const bf = field(7);
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId: 'material', kind: FC.siegeTraits(star), engines: { ram: 1, ladders: 1, onager: 1 } });
  // V1226_DXF_WALLS_HARMONIZE
  const zs = []; for (let x = -S.X; x <= S.X; x += 1) zs.push(SIEGE.wallAt(S, x));
  const span = Math.max(...zs) - Math.min(...zs);
  const bare = SIEGE.makeSiege(field(8), { level: 3, defender: 'right', planeId: 'material' });
  const bareSpan = (() => { const v = []; for (let x = -bare.X; x <= bare.X; x += 1) v.push(SIEGE.wallAt(bare, x)); return Math.max(...v) - Math.min(...v); })();
  const maxSpan = (S.foot && S.foot.closed) ? S.foot.depth + 2.5 : 2 * SIEGE.TRACE_DEPTH;
  if (!(span > 0.5) || span > maxSpan + 1e-6) fail('3 bend', `${star.name}: the wall's depth spans ${span.toFixed(2)} paces (max ${maxSpan.toFixed(2)})`);
  const frontGap = (() => { let g = 0; for (let x = -S.X; x <= S.X; x += 1) g = Math.max(g, Math.abs(SIEGE.wallAt(S, x) - S.foot.frontZ(x))); return g; })();
  if (frontGap > 1e-6) fail('3b concord', `${star.name}: wallAt diverges from foot.frontZ by ${frontGap.toFixed(4)}`);
  else if (bareSpan !== 0) fail('3 bare', `a siege with no kind bends ${bareSpan}`);
  else ok(`3 ${star.name}: the wall's depth runs ${Math.min(...zs).toFixed(1)}-${Math.max(...zs).toFixed(1)} along it (a bare siege stands straight at ${SIEGE.WALL_Z})`);
  let through = 0, t = 0;
  for (; t < 330 / 0.05 && !bf.resolved; t++) {
    SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05);
    for (const u of bf.left) if (!u.withdrawn && !u._sideIn && S.s * u.az > SIEGE.wallAt(S, u.ax) + 0.01 && !SIEGE.passage(S, u.ax)) through++;
  }
  if (through) fail('4 stone', `${through} company-steps stood inside the unbroken traced wall`);
  else ok(`4 fought out (${(t * 0.05).toFixed(0)}s, ${S.result || bf.resolved || 'undecided'}): no attacker stood inside the unbroken traced wall`);
}

console.log(problems.length ? `dxf walls harness: ${problems.length} problem(s)` : 'dxf walls harness: the wall stands where the plan draws it');
process.exit(problems.length ? 1 : 0);
