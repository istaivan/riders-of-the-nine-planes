// tools/v1235_harness.mjs - Riders 12.35 (STAGED 2026-11-16; copy to tools/ when graft_v1235_body_facing.py is applied).
// V1235_BODY_FACING: the body faces where its unit faces, seen from where the camera is. Before the graft this harness FAILS gates 2-3
// (that is the gap, measured); after it, all pass.
// Run: node --import ./tools/register_hooks.mjs tools/v1235_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const FM = await import('../live/src/fieldmounts.js');
const BF = await import('../live/src/battlefield.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');

let fails = 0, oks = 0;
const ok = (m) => { oks++; console.log('ok   ' + m); };
const fail = (n, m) => { fails++; console.log('FAIL ' + n + ': ' + m); };
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// a painter that records the heading paintMan hands it (the self-check's own stub)
const calls = [];
const MM = { isReady: () => true, entryFor: () => ({ height: 1.6 }), paintCore: (c, id, x, y, H, o) => { calls.push({ id, o }); return true; } };
const ctx = new Proxy({}, { get: (tt, kk) => (kk in tt ? tt[kk] : () => {}), set: (tt, kk, vv) => { tt[kk] = vv; return true; } });
function handed(u, camHeading) {
  calls.length = 0;
  const fm0 = FM.mountOf(u, { mounted: true, mount: 'horse', key: 'h' });
  const fm = Object.assign({}, fm0, { body: (fm0 && fm0.body) || 'mount-horse' });
  if (!FM.paintMan(ctx, MM, fm, 100, 200, 20, { heading: camHeading, pitch: 0.6 }, u, '#336699')) return null;
  return { mount: calls[0] && calls[0].o.heading, rider: calls[1] && calls[1].o.heading };
}
const want = (h, u) => h + Math.PI - (Number.isFinite(u.heading) ? u.heading : (u.dir < 0 ? Math.PI : 0));

// ---- 1. at deploy nothing moves: 12.34's side facing and the unit's own heading agree for every unit ----
const wing = (kind, strength, extra = {}) => Object.assign({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name }, extra);
const sc = CUT.hostScene([wing(0, 6), wing(1, 2), wing(1, 2)], [wing(0, 8), wing(4, 3)], 'the left', 'the right', {});
const bf = BF.makeField(sc, 101, null);
{
  let worst = 0;
  for (const u of bf.units) for (const h of [0, 1, 2.5, -2]) { const old = h + (u.dir < 0 ? Math.PI : 0) + Math.PI; worst = Math.max(worst, Math.abs(wrap(want(h, u) - old))); }
  if (worst < 1e-9) ok(`1 at deploy the unit's heading and 12.34's side facing agree for all ${bf.units.length} units`);
  else fail('1 deploy', `differ by ${worst}`);
}
// ---- 2. a turned unit's body turns with it (the painter is handed cam + PI - u.heading, mount and rider alike) ----
{
  const u = { i: 7, dir: 1, heading: Math.PI / 2 };   // a left wing wheeled to face +x
  const got = [0, 1.2, -2.4].map((h) => ({ h, got: handed(u, h) }));
  const bad = got.filter((r) => !r.got || Math.abs(wrap(r.got.mount + 0 - want(r.h, u) + (r.got.mount - r.got.mount))) > 0.6 && Math.abs(wrap(r.got.mount - want(r.h, u))) > 0.6);
  const spread = got.map((r) => r.got && wrap(r.got.mount - r.got.rider).toFixed(3));
  // the mount carries its own yawOf; compare the CHANGE between a turned and an unturned unit, which yawOf cannot hide
  const flat = handed({ i: 7, dir: 1, heading: 0 }, 0), turned = handed(u, 0);
  const delta = flat && turned ? wrap(flat.mount - turned.mount) : NaN;
  if (Math.abs(delta - Math.PI / 2) < 1e-6 && flat && turned && Math.abs(wrap(flat.rider - turned.rider) - Math.PI / 2) < 1e-6)
    ok('2 a wing wheeled 90 deg is drawn turned 90 deg, mount and rider alike');
  else fail('2 turn', `the body turned ${Number.isFinite(delta) ? (delta * 180 / Math.PI).toFixed(1) : 'n/a'} deg for a 90-deg wheel (rider spread ${spread.join('/')}, ${bad.length} off)`);
}
// ---- 3. a routed wing is drawn running away (its heading turned about), and the knob restores 12.34 ----
{
  const run = { i: 9, dir: 1, heading: Math.PI }, stand = { i: 9, dir: 1, heading: 0 };
  const a = handed(stand, 0.7), b = handed(run, 0.7);
  const about = a && b ? Math.abs(wrap(a.mount - b.mount)) : NaN;
  let knob = 'n/a';
  if (FM.setBodyFacing) { FM.setBodyFacing(false); const c = handed(run, 0.7); FM.setBodyFacing(true); knob = c && a ? Math.abs(wrap(c.mount - a.mount)).toFixed(6) : 'n/a'; }
  if (Math.abs(about - Math.PI) < 1e-6 && knob === '0.000000') ok('3 a wing running is drawn running (turned about 180 deg); the knob off draws it as 12.34 did');
  else fail('3 rout', `turned ${Number.isFinite(about) ? (about * 180 / Math.PI).toFixed(1) : 'n/a'} deg; knob-off difference ${knob}`);
}
// ---- 4. in a real fight, bodies stay within a sprite bucket (15 deg) of their units' facing ----
{
  for (let i = 0; i < 600 && !bf.resolved; i++) BF.advanceTactical(bf, 0.05);
  let worst = 0, n = 0;
  for (const u of bf.units.filter((x) => x.men > 0)) { const r = handed(u, 0.4); if (!r) continue; n++; const flat = handed(Object.assign({}, u, { heading: u.dir < 0 ? Math.PI : 0 }), 0.4);
    const drawnTurn = wrap(flat.mount - r.mount), unitTurn = wrap(u.heading - (u.dir < 0 ? Math.PI : 0)); worst = Math.max(worst, Math.abs(wrap(drawnTurn - unitTurn))); }
  if (n && worst < Math.PI / 12) ok(`4 after 30 s of a real fight every body (${n}) is drawn within ${(worst * 180 / Math.PI).toFixed(1)} deg of its unit's facing`);
  else fail('4 fight', `${n} bodies; worst ${(worst * 180 / Math.PI).toFixed(1)} deg from the unit's facing`);
}

// appended to tools/v1235_harness.mjs by the 12.35 go.sh (the facing gates above stay)
import fs from 'node:fs';
const KIT = await import('../live/polyasset/forms/bodykit.js');
const TS = await import('../live/src/tailstrike.js');
const TB = await import('../live/src/truebodies.js');
const MODELS = await import('../live/src/monstermodels.js');
const T = await import('three');
const doc = JSON.parse(fs.readFileSync(new URL('../live/polyasset/forms/recipes.json', import.meta.url), 'utf8'));
const byId = (id) => doc.recipes.find((r) => r.id === id);

{
  const p = TS.selfCheck();
  if (p.length) fail('5 tails', p.join('; ')); else ok('5 tailstrike self-check clean (drake slap, wyrm sweep, marque none, knob off)');
}
{
  const drake = byId('drake'), mant = byId('manticore');
  const oldTube = drake && drake.parts.some((q) => q.kind === 'tube' && q.pts && q.pts[q.pts.length - 1][2] < -0.3);
  if (KIT.VERSION !== '1.41.0' || !drake || oldTube || !drake.parts.some((q) => q.kind === 'tail' && q.tip === 'spade')) fail('6 drake shelf', `version ${KIT.VERSION}, old tube ${oldTube}`);
  else ok('6 the shelf drake wears a spade tail (bodykit 1.41.0); the static tube is gone');
  if (!mant || !mant.parts.some((q) => q.kind === 'head' && q.type === 'human') || !mant.parts.some((q) => q.kind === 'tail' && q.tip === 'spikes')) fail('7 manticore recipe', 'missing the man\'s head or the spikes');
  else ok('7 the manticore recipe has a man\'s head and a spiked tail');
}
{
  const problems = [];
  for (const id of ['drake', 'manticore']) {
    const rec = byId(id);
    const built = KIT.build(T, rec, 'fold', {});
    const tip = built && built.getObjectByName('tail:tip');
    const want = id === 'manticore' ? 6 : 1;
    if (!built || !built.getObjectByName('tail:root') || !tip || tip.children.length !== want) problems.push(`${id} built ${!!built} tip children ${tip ? tip.children.length : 0}`);
    const gate = KIT.check(T, rec);
    if (gate.length) problems.push(`${id} check: ${gate.join(' | ')}`);
  }
  if (problems.length) fail('8 build', problems.join('; '));
  else ok('8 drake and manticore build, the tail tip is right, and the shelf conventions hold');
}
{
  TB.useShelf(doc);
  if (!MODELS.builtIds().includes('mount-marque')) fail('9 marque', 'mount-marque was not registered from the shelf');
  else ok('9 the field\'s manticore id mount-marque is registered from the shelf');
}
console.log(fails ? `v1235 FAIL ${fails} (ok ${oks})` : `v1235 OK ${oks}`);
process.exit(fails ? 1 : 0);
