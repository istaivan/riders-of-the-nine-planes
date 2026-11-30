// tools/v1231_harness.mjs - V1231 (12.31) gates: the three mounts never drawn in 3D now named and drawable; the talons in the stoop; the
// Null Roc's glass; the Sable's colour taken (its standard drawn missing); the Between-Beast's blink drawn.
// Run: node --import ./tools/register_hooks.mjs tools/v1231_harness.mjs
// Measured first: _out/claude-v1230/alias_probe.mjs (the exact-id fault), alias_facing.py + alias_sideviews.py (Aura's wolf: head +x, seen;
// the construct an upright mech), measure_bodies.mjs (the talons' reach).
import { installDom } from './domstub.mjs';
installDom();
const fs = await import('node:fs');
const T = await import('three');
const MM = await import('../live/src/monstermodels.js');
const ARC = await import('../live/src/arcscenes.js');
const FM = await import('../live/src/fieldmounts.js');
const TB = await import('../live/src/truebodies.js');
const BX = await import('../live/src/blinkfx.js');
const UH = await import('../live/src/unithover.js');
const BF = await import('../live/src/battlefield.js');
const SW = await import('../live/src/skywords.js');
const { MOUNTS } = await import('../live/src/data.js');
await new Promise((r) => setTimeout(r, 50));   // monstermodels opens itself on import (no fetch in node): hand the manifest in after it
MM.useManifest(JSON.parse(fs.readFileSync(new URL('../live/polyasset/models/models.json', import.meta.url), 'utf8')));

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1231 harness');
const FLAT = { source: 'test', label: 'flat', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };

// 0 - the new and changed modules' own checks
{
  const p = [].concat(BX.selfCheck(), TB.selfCheck(), UH.selfCheck());
  if (p.length) fail('0 self-checks', p.join('; ')); else ok('0 blinkfx, truebodies, unithover self-checks clean');
}
// 1 - the Dire Wolf, the Kiln Hound and the Yard Engine: a body by NAME (never a guess), turned, sized, in their cards' colours
{
  const p = [], seen = [];
  for (const [id, want, src] of [['direwolf', 'mount-direwolf', 'wolf'], ['kilnhound', 'mount-kilnhound', 'wolf'], ['yardengine', 'mount-construct', null]]) {
    const m = MOUNTS.find((x) => x.id === id);
    const fm = FM.mountOf({ i: 1 }, { mounted: true, key: 'h31-' + id }, m);
    const e = MM.entryFor(fm.body);
    if (fm.body !== want) p.push(`${id} rides ${fm.body}`);
    if (MM.resolveId(fm.body) !== fm.body) p.push(`${id}'s body ${fm.body} is still a guess (resolves ${MM.resolveId(fm.body)})`);
    if (src && MM.aliasOf(fm.body) !== src) p.push(`${id} is not an alias of ${src}`);
    if (src && Math.abs(ARC.yawOf(fm.body) + Math.PI / 2) > 1e-9) p.push(`${id} not turned as the beast kit`);
    if (!e || !(e.height >= 1.5)) p.push(`${id} is ${e && e.height} men (its rider would be a child)`);
    if (!fm.tint || !FM.rampOf(id)) p.push(`${id} wears no card colour`);
    seen.push(`${id} on ${fm.body}${src ? ' (' + src + ')' : ''} ${e && e.height} men`);
  }
  if (MM.resolveId('mount-yardengine') === 'mount-yardengine') p.push('the yard engine has a row of its own?');
  if (p.length) fail('1 alias bodies', p.join('; ')); else ok(`1 ${seen.join('; ')}; each turned and in its card's ramp`);
}
// 2 - the talons: thrust forward in the stoop, tucked back in flight, as built on the ground; knob off = 12.30
{
  const p = [];
  const feet = (g) => { g.updateMatrixWorld(true); const tl = g.getObjectByName('talons'); const b = new T.Box3().setFromObject(tl); return { y: b.min.y, z: b.max.z }; };
  for (const id of ['roc', 'griffon', 'dread']) {
    const f0 = feet(TB.build(T, id, 'fold')), fs1 = feet(TB.build(T, id, 'stoop')), fu = feet(TB.build(T, id, 'up'));
    if (!(fs1.z > f0.z + 0.08)) p.push(`${id}: the stoop's talons reach z ${fs1.z.toFixed(2)} (folded ${f0.z.toFixed(2)})`);
    if (!(fu.y > 0.03)) p.push(`${id}: legs not tucked in flight (${fu.y.toFixed(3)})`);
    if (Math.abs(f0.y) > 0.012) p.push(`${id}: folded feet off the ground`);
  }
  TB.setTalons(false); const off = feet(TB.build(T, 'roc', 'stoop')); TB.setTalons(true);
  if (Math.abs(off.y - feet(TB.build(T, 'roc', 'fold')).y) > 1e-6) p.push('knob off still moves the talons');
  if (p.length) fail('2 talons', p.join('; ')); else ok('2 the talons thrust forward in the stoop (Roc, Griffon, Dread), tucked back in flight, as built on the ground; knob off = 12.30');
}
// 3 - the Null Roc, glassy
{
  const g = TB.build(T, 'nullroc', 'fold'); let mat = null; g.traverse((o) => { if (!mat && o.isMesh && o.material && o.material.transparent) mat = o.material; });
  if (!mat || !(mat.opacity <= 0.6) || !(mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.05)) fail('3 null roc', `opacity ${mat && mat.opacity} emissive ${mat && mat.emissive && mat.emissive.getHexString()}`);
  else ok(`3 the Null Roc see-through (${mat.opacity}) and lit from within (#${mat.emissive.getHexString()})`);
}
// 4 - the Sable takes the colour: the company's standard is drawn missing (canvas flags and glyph pole), the hover says so
{
  const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: 'sable wing', job: 'sable', kind: 5, mount: 'sable', mountId: 'sable' }], right: [{ men: 300, name: 'foot', job: 'foot' }, { men: 300, name: 'foot', job: 'foot' }] }, 9001, FLAT);
  bf.autoAdvance = true; bf.g.attrition = true;
  let t = 0; while (t < 60 && !bf.resolved && !bf.right.some((u) => u._colourTaken)) { BF.advanceTactical(bf, 0.05); t += 0.05; }
  const taken = bf.right.find((u) => u._colourTaken);
  const p = [];
  if (!taken) p.push(`no colour taken in ${t.toFixed(0)} s (grabs ${(bf.skyLedger || {}).grabs | 0})`);
  else {
    const flags = BF.unitFlags(bf, BF.defaultCam(bf.scene), 100, 30);
    if (flags.some((f) => f.i === taken.i)) p.push('its flag still flies');
    if (!flags.some((f) => f.side === 'right' && f.i !== taken.i) && bf.right.some((u) => u !== taken && u.marks > 0)) p.push('the other company lost its flag too');
    if (!UH.linesOf(taken, bf, bf.tacticalTime).some((r) => r.text.includes('COLOURS TAKEN'))) p.push('the hover does not say it');
  }
  if (p.length) fail('4 colour', p.join('; ')); else ok(`4 the Sable took a company's colour at ${t.toFixed(1)} s: its flag is gone, its neighbour's flies, the hover says COLOURS TAKEN`);
}
// 5 - the Between-Beast's blink, drawn where it was and where it is
{
  const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: 'between wing', job: 'betweenbeast', kind: 5, mount: 'betweenbeast', mountId: 'betweenbeast' }], right: [{ men: 300, name: 'foot', job: 'foot' }] }, 9001, FLAT);
  bf.autoAdvance = true; bf.g.attrition = true;
  const u = bf.left[0]; let t = 0;
  while (t < 40 && !bf.resolved && !u._blinkFrom) { BF.advanceTactical(bf, 0.05); t += 0.05; }
  const p = [];
  if (!u._blinkFrom) p.push(`no blink in ${t.toFixed(0)} s`);
  else {
    const live = BX.liveBlinks(bf, bf.tacticalTime);
    let strokes = 0; const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { strokes++; }, stroke() {}, ellipse() { strokes++; }, setLineDash() {} };
    const n = BX.paint(ctx, bf, (x, z) => ({ x: x * 10 + 400, y: 300 - z * 4, man: 20 }), bf.tacticalTime);
    if (live.length !== 1 || n !== 1 || !(strokes >= 6)) p.push(`live ${live.length}, drawn ${n}, strokes ${strokes}`);
    if (BX.liveBlinks(bf, bf.tacticalTime + BX.BLINK_SHOW + 0.01).length) p.push('the tear never closes');
  }
  if (p.length) fail('5 blink', p.join('; ')); else ok(`5 the Between-Beast blinked at ${t.toFixed(1)} s (${Math.hypot(u.ax - u._blinkFrom.x, u.az - u._blinkFrom.z).toFixed(1)} along): the tear, the thread and the ring drawn, closed after ${BX.BLINK_SHOW} s`);
}
console.log(bad ? `v1231 FAIL ${bad} (ok ${okN})` : `v1231 OK ${okN}`);
process.exit(bad ? 1 : 0);
