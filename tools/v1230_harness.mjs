// tools/v1230_harness.mjs - V1230 (12.30) gates: the winged mounts' true bodies, the sky's terror by nerve, the Djinn on both sides,
// the unit hover in the beam letters. Run: node --import ./tools/register_hooks.mjs tools/v1230_harness.mjs
// Douglas, 2026-11-16 (multiple choice after 12.29): true bodies "Claude builds them now"; "A terror weapon", "All three, by nerve";
// the Djinn "Both sides alike"; and the MTW-style hover "cavalry 23 LEFT IMPETUOUS WINDED" in a thin vector font of our own.
// Measured first: _out/claude-v1230/measure_bodies.mjs, measure_fold.mjs, true_tour.js (the real renderer), probe_terror.mjs.
import { installDom } from './domstub.mjs';
installDom();
const T = await import('three');
const TB = await import('../live/src/truebodies.js');
const MM = await import('../live/src/monstermodels.js');
const ARC = await import('../live/src/arcscenes.js');
const FM = await import('../live/src/fieldmounts.js');
const WR = await import('../live/src/wingrig.js');
const TR = await import('../live/src/skyterror.js');
const SW = await import('../live/src/skywords.js');
const VF = await import('../live/src/vectorfont.js');
const UH = await import('../live/src/unithover.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fieldcraft.js');
const { MOUNTS } = await import('../live/src/data.js');
{ const fs = await import('node:fs'); MM.useManifest(JSON.parse(fs.readFileSync(new URL('../live/polyasset/models/models.json', import.meta.url), 'utf8'))); }   // the manifest the browser fetches

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1230 harness');
const FLAT = { source: 'test', label: 'flat', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
const men = (L) => L.reduce((s, u) => s + Math.max(0, u.men | 0), 0);

// 0 - the new modules' own checks
{
  const p = [].concat(TB.selfCheck(), TR.selfCheck(), VF.selfCheck(), UH.selfCheck());
  if (p.length) fail('0 self-checks', p.join('; ')); else ok('0 truebodies, skyterror, vectorfont, unithover self-checks clean');
}
// 1 - every true body, every frame: built, on its feet, the saddle where the rider sits, the wings folded above the belly, spread aloft
{
  if (TB.setTalons) TB.setTalons(false);   // V1231_TALONS - this gate measures 12.30's bodies; 12.31's talons are gated in v1231 gate 2
  const p = [];
  for (const id of Object.keys(TB.BODY_OF)) {
    for (const f of TB.FRAME_NAMES) {
      const g = TB.build(T, id, f); if (!g) { p.push(`${id}~${f} not built`); continue; }
      const m = TB.measure(T, g);
      if (Math.abs(m.min[1]) > 0.012) p.push(`${id}~${f} feet at ${m.min[1].toFixed(3)}`);
      if (f === 'fold' && !(m.max[1] >= 0.95 && m.max[1] <= 1.3)) p.push(`${id} top ${m.max[1].toFixed(2)}`);
      if ((f === 'glide' || f === 'middown') && !(m.max[0] >= 0.9)) p.push(`${id}~${f} span only ${m.max[0].toFixed(2)}`);
      if (f === 'up' && !(m.max[1] <= TB.FRAME * 1.25 - 0.145 + 0.05)) p.push(`${id}~up leaves the sprite frame (${m.max[1].toFixed(2)})`);
    }
    const g = TB.build(T, id, 'fold'); g.updateMatrixWorld(true);
    const rc = new T.Raycaster(new T.Vector3(0, 3, 0), new T.Vector3(0, -1, 0)); const top = rc.intersectObject(g, true)[0];
    if (!top || top.point.y < 0.66 || top.point.y > 0.8) p.push(`${id} saddle at ${top ? top.point.y.toFixed(3) : '-'} (the rider's hips at ${FM.SEAT})`);
    const w = new T.Box3(); for (const sd of [1, -1]) w.union(new T.Box3().setFromObject(g.getObjectByName(`wing:${sd}`)));
    const up = new T.Raycaster(new T.Vector3(0, -1, 0), new T.Vector3(0, 1, 0)); const belly = up.intersectObject(g, true).find((h) => h.point.y > 0.1);
    if (!belly || !(w.min.y > belly.point.y)) p.push(`${id} folded wing hangs to ${w.min.y.toFixed(3)}, below the belly (Douglas: "submerged")`);
  }
  if (TB.setTalons) TB.setTalons(true);   // V1231_TALONS
  if (p.length) fail('1 bodies', p.slice(0, 6).join('; ')); else ok(`1 ${Object.keys(TB.BODY_OF).length} true bodies x ${TB.FRAME_NAMES.length} frames: on their feet, saddled at the rider's seat, folded wings above the belly, spread aloft`);
}
// 2 - who rides what: the rider's own mount, a company by its mountId, by its family; the knob off is 12.29
{
  const p = [];
  const roc = MOUNTS.find((m) => m.id === 'roc');
  if (ARC.bodyFor(ARC.classOf(roc), 'roc') !== 'true-roc') p.push(`the cutscene's Roc is ${ARC.bodyFor(ARC.classOf(roc), 'roc')}`);
  if (!MM.hasModel('true-roc~up') || MM.resolveId('true-griffon~stoop') !== 'true-griffon~stoop') p.push('a built frame has no row');
  const own = FM.mountOf({ i: 1 }, { mounted: true, key: 'h2-own' }, roc);
  if (!own || own.body !== 'true-roc' || own.tint !== null) p.push(`own roc: ${own && own.body} tint ${own && own.tint}`);
  const co = FM.mountOf({ i: 2, mountId: 'griffon' }, { mounted: true, mount: 'winged-horse', key: 'h2-co' }, null);
  if (!co || co.body !== 'true-griffon') p.push(`a griffon company: ${co && co.body}`);
  const fam = FM.mountOf({ i: 3 }, { mounted: true, mount: 'bat', key: 'h2-fam' }, null);
  if (!fam || fam.body !== 'true-giantbat') p.push(`a bat-family company: ${fam && fam.body}`);
  const peg = FM.mountOf({ i: 4 }, { mounted: true, key: 'h2-peg' }, MOUNTS.find((m) => m.id === 'pegasus'));
  if (!peg || peg.body !== 'mount-winged') p.push(`the Pegasus left Aura's winged horse: ${peg && peg.body}`);
  if (TB.bodyFor('true-roc', { i: 1, _skyLifted: false }, 0, 1) !== 'true-roc') p.push('grounded: not folded');
  const u = { _fm: { v: { body: 'true-roc' } } }; if (!WR.drawsWings(u)) p.push('the 2D wings do not step aside for a true body');
  TB.setTrueBodies(false);
  const off = FM.mountOf({ i: 5 }, { mounted: true, key: 'h2-off' }, roc);
  if (!off || off.body !== 'mount-winged') p.push(`knob off: ${off && off.body}`);
  TB.setTrueBodies(true);
  if (p.length) fail('2 who rides what', p.join('; ')); else ok('2 the Roc on its bird (rider, company by mountId, family by sprite), the Pegasus on Aura\'s winged horse, the 2D wings step aside; knob off = 12.29');
}
// 3 - the sky's terror: a roc wing breaks a levy mass sooner (12.29: 17.3 s against 3,000; 59.8 s against 3,000 + 1,500 + 1,500)
function terror(on, right) {
  TR.setSkyTerror(on);
  try {
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: 'roc wing', job: 'roc', kind: 5, mount: 'roc', mountId: 'roc' }], right: right.map((r) => Object.assign({}, r)) }, 9001, FLAT);
    bf.autoAdvance = true; bf.g.attrition = true;
    let t = 0, broke = null; const first = bf.right[0];
    while (t < 120 && !bf.resolved) { BF.advanceTactical(bf, 0.05); t += 0.05; if (broke == null && first.broken) broke = t; }
    return { broke: broke == null ? 999 : broke, T: bf.skyTerror || {} };
  } finally { TR.setSkyTerror(true); }
}
{
  const ONE = [{ men: 3000, name: 'levy', job: 'levy', kind: 4 }];
  const THREE = [{ men: 3000, name: 'levy', job: 'levy', kind: 4 }, { men: 1500, name: 'levy', job: 'levy', kind: 4 }, { men: 1500, name: 'levy', job: 'levy', kind: 4 }];
  const a0 = terror(false, ONE), a1 = terror(true, ONE), b0 = terror(false, THREE), b1 = terror(true, THREE);
  const p = [];
  if (!(a1.broke < a0.broke - 1)) p.push(`one levy: ${a1.broke.toFixed(1)} s against ${a0.broke.toFixed(1)}`);
  if (!(b1.broke < b0.broke - 5)) p.push(`three levies: ${b1.broke.toFixed(1)} s against ${b0.broke.toFixed(1)}`);
  if (!((b1.T.ground | 0) > 0)) p.push('no crowd went to ground');
  if (p.length) fail('3 terror', p.join('; ')); else ok(`3 the terror: one levy of 3,000 broke at ${a1.broke.toFixed(1)} s (off: ${a0.broke.toFixed(1)}); three levies at ${b1.broke.toFixed(1)} s (off: ${b0.broke.toFixed(1)}); to ground ${b1.T.ground | 0}, scattered ${b1.T.scatter | 0}, panic ${b1.T.panic | 0}`);
}
// 4 - the scatter's gaps and the flat crowd's half blows reach the melee (fieldcraft.meleeFactor)
{
  const bf = { tacticalTime: 10, formation: {} };
  const a = { side: 'left', i: 1, ax: 0, az: 0, fig: { job: 'foot' }, men: 100, clashTimer: 5 }, d = { side: 'right', i: 2, ax: 0, az: 1, fig: { job: 'foot' }, men: 100, heading: Math.PI };
  const base = FC.meleeFactor(bf, a, d);
  d._openUntil = 12; const open = FC.meleeFactor(bf, a, d); d._openUntil = 0;
  a._groundUntil = 12; const flat = FC.meleeFactor(bf, a, d); a._groundUntil = 0;
  if (!(Math.abs(open / base - TR.SCATTER.open) < 1e-6) || !(Math.abs(flat / base - TR.GROUND.strike) < 1e-6)) fail('4 melee', `open x${(open / base).toFixed(2)}, flat x${(flat / base).toFixed(2)}`);
  else ok(`4 a scattered crowd is struck x${TR.SCATTER.open} in its gaps; a crowd lying flat strikes x${TR.GROUND.strike}`);
}
// 5 - the Djinn on both sides: an AI Djinn whose orders change is considered as the player's is; the knob off = 12.29
function djinn(both) {
  SW.setDjinnBoth(both);
  try {
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 300, name: 'foot', job: 'foot' }, { men: 300, name: 'foot', job: 'foot' }, { men: 300, name: 'foot', job: 'foot' }],
      right: [{ men: 120, name: 'djinn wing', job: 'djinn', kind: 5, mount: 'djinn', mountId: 'djinn' }] }, 9001, FLAT);
    bf.autoAdvance = true; bf.g.attrition = true;
    const d = bf.right[0]; let t = 0, k = 0;
    while (t < 40 && !bf.resolved) {
      BF.advanceTactical(bf, 0.05); t += 0.05;
      if (Math.floor(t / 1.5) > k) { k = Math.floor(t / 1.5); const f = bf.left.filter((u) => u.men > 0); if (f.length) { d.order = 'attack'; d.targetUnit = f[k % f.length]; } }   // the AI general changes its mind
    }
    return (bf.skyWords && bf.skyWords.refused) | 0;
  } finally { SW.setDjinnBoth(true); }
}
{
  const on = djinn(true), off = djinn(false);
  if (!(on > 0) || off !== 0) fail('5 djinn', `considered ${on} with both sides, ${off} without`);
  else ok(`5 an AI-led Djinn, re-ordered every 1.5 s, considered ${on} orders (knob off: ${off})`);
}
// 6 - the hover: a real field's companies read as the classic did, in our words; the beam letters cover the alphabet
{
  const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: 'roc wing', job: 'roc', kind: 5, mount: 'roc', mountId: 'roc' }], right: [{ men: 300, name: 'the line', job: 'foot' }] }, 9001, FLAT);
  for (let i = 0; i < 40; i++) BF.advanceTactical(bf, 0.05);
  const L = UH.linesOf(bf.left[0], bf, bf.tacticalTime).map((r) => r.text), R = UH.linesOf(bf.right[0], bf, bf.tacticalTime);
  const p = [];
  if (!/ \d+ LEFT$/.test(L[0] || '')) p.push(`own line 1: ${L[0]}`);
  if (!/^(EAGER|STEADY|UNSURE|WAVERING|ROUTING)  (FRESH|WARMED|WINDED|TIRED|SPENT)/.test(L[1] || '')) p.push(`own line 2: ${L[1]}`);
  if (!L.some((t) => t.includes('ON THE TEMPEST ROC'))) p.push('the mount is not named');
  if (!R.length || R[0].ink !== UH.INK.theirs || !/^FOOT \d+ LEFT$/.test(R[0].text)) p.push(`foe: ${R[0] && R[0].text}`);
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') if (!VF.GLYPHS[ch]) p.push('no beam letter ' + ch);
  let strokes = 0; const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { strokes++; }, stroke() {}, fillRect() {}, set fillStyle(v) {}, set strokeStyle(v) {}, set globalAlpha(v) {}, set lineWidth(v) {}, set lineCap(v) {}, set lineJoin(v) {} };
  if (!(UH.paintCard(ctx, bf.right[0], bf, 100, 100, 1280, 720, 1) >= 2) || !(strokes > 40)) p.push('the card did not draw');
  UH.setUnitHover(false); if (UH.paintCard(ctx, bf.right[0], bf, 100, 100, 1280, 720, 1) !== 0) p.push('knob off still draws'); UH.setUnitHover(true);
  if (p.length) fail('6 hover', p.join('; ')); else ok(`6 the hover: "${L[0]}" / "${L[1]}" / "${L[2] || ''}"; the foe "${R[0].text}" in its own ink; drawn in the beam letters`);
}
console.log(bad ? `v1230 FAIL ${bad} (ok ${okN})` : `v1230 OK ${okN}`);
process.exit(bad ? 1 : 0);
