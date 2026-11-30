// tools/v1233_harness.mjs - V1233 (12.33) gates: Riders' winged mounts built by the house's forms shelf (polyasset bodykit + recipes),
// matching 12.32's own builders where the rider sits and the wings reach, with every mount's own details; knob off = 12.32.
// Run: node --import ./tools/register_hooks.mjs tools/v1233_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import fs from 'node:fs';
const T = await import('three');
const TB = await import('../live/src/truebodies.js');
const KIT = await import('../live/polyasset/forms/bodykit.js');
const doc = JSON.parse(fs.readFileSync(new URL('../live/polyasset/forms/recipes.json', import.meta.url), 'utf8'));
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1233 harness');
const n = TB.useShelf(doc);

// 0 - the shelf is vendored (1.40.1) and handed in; truebodies' own checks
{
  const p = [].concat(TB.selfCheck());
  if (KIT.VERSION !== '1.41.0' || n < 24 || !TB.shelfReady()) p.push(`bodykit ${KIT.VERSION}, ${n} recipes`);   // V1235_TAIL_RIG - the shelf moved 1.40.1 -> 1.41.0
  if (p.length) fail('0 shelf', p.join('; ')); else ok(`0 polyasset bodykit ${KIT.VERSION} and ${n} shelf recipes vendored in live/polyasset/forms/; truebodies self-check clean`);
}
// 1 - each of the nine mounts built by the shelf matches 12.32's own builder where it matters (seat, top, feet, wing reach), in four frames
const MOUNTS9 = Object.keys(TB.BODY_OF);
const meas = (on, id, f) => { TB.setShelfBodies(on); const g = TB.build(T, id, f); const m = TB.measure(T, g); const rc = new T.Raycaster(new T.Vector3(0, 3, 0), new T.Vector3(0, -1, 0)); g.updateMatrixWorld(true); const h = rc.intersectObject(g, true)[0]; return { g, top: m.max[1], feet: m.min[1], span: Math.max(Math.abs(m.min[0]), m.max[0]), seat: h ? h.point.y : null }; };
{
  const p = []; let worst = { top: 0, seat: 0, span: 0 };
  for (const id of MOUNTS9) for (const f of ['fold', 'up', 'glide', 'stoop']) {
    const a = meas(true, id, f), b = meas(false, id, f);
    const dt = Math.abs(a.top - b.top), ds = Math.abs((a.seat || 0) - (b.seat || 0)), dw = Math.abs(a.span - b.span);
    worst = { top: Math.max(worst.top, dt), seat: Math.max(worst.seat, ds), span: Math.max(worst.span, dw) };
    if (f === 'fold' && Math.abs(a.feet) > 0.02) p.push(`${id} feet ${a.feet.toFixed(3)}`);
    if (dt > 0.1 || ds > 0.07 || dw > 0.2) p.push(`${id}~${f} top ${a.top.toFixed(2)}/${b.top.toFixed(2)} seat ${(a.seat || 0).toFixed(2)}/${(b.seat || 0).toFixed(2)} span ${a.span.toFixed(2)}/${b.span.toFixed(2)}`);
    if (!a.g.getObjectByName('wing:1') || !a.g.getObjectByName('wrist:-1')) p.push(`${id}~${f} has no wing rig`);
  }
  TB.setShelfBodies(true);
  if (p.length) fail('1 equivalence', p.slice(0, 6).join('; ')); else ok(`1 all nine mounts built by the shelf match 12.32's builders in fold/up/glide/stoop: worst differences top ${worst.top.toFixed(3)}, seat ${worst.seat.toFixed(3)}, wing reach ${worst.span.toFixed(3)} (body heights); feet on the ground; the wing rig named`);
}
// 2 - each mount's own details came across (in its colours), and the Bonded Roc's band rides the talons
{
  const p = [];
  const meshes = (g, pred) => { let c = 0; g.traverse((o) => { if (o.isMesh && pred(o)) c++; }); return c; };
  const hex = (o) => o.material && o.material.color ? o.material.color.clone().multiplyScalar(0.5).getHexString() : '';
  TB.setShelfBodies(true);
  const roc = TB.build(T, 'roc', 'fold'); if (meshes(roc, (o) => o.material.emissiveIntensity > 0.5 && o.material.emissive && o.material.emissive.getHex() !== 0) < 4) p.push('the Tempest Roc has no lightning');
  const bonded = TB.build(T, 'bondedroc', 'fold'); const tl = bonded.getObjectByName('talons'); if (!tl || meshes(tl, (o) => o.material.metalness > 0.5) < 2) p.push('the Bonded Roc\'s band does not ride the talons');
  const tour = TB.build(T, 'tourney', 'fold'), crag = TB.build(T, 'griffon', 'fold'); if (!(meshes(tour, () => true) > meshes(crag, () => true) + 3)) p.push('the Tourney has no crest');
  const nullr = TB.build(T, 'nullroc', 'fold'); let glass = false; nullr.traverse((o) => { if (o.isMesh && o.material.transparent && o.material.opacity <= 0.6 && o.material.emissive && o.material.emissive.getHex() !== 0) glass = true; }); if (!glass) p.push('the Null Roc is not glass');
  const dread = TB.build(T, 'dread', 'fold'), sable = TB.build(T, 'sable', 'fold'); if (!(meshes(dread, (o) => o.material.metalness > 0.5) >= 3) || !(meshes(sable, (o) => o.material.metalness > 0.5) >= 1)) p.push('the Dread\'s barding trim or the Sable\'s collar is missing');
  const pery = TB.build(T, 'peryton', 'fold'); if (meshes(pery, (o) => o.material.emissiveIntensity >= 0.85) < 6) p.push('the Peryton\'s antlers do not glow');
  if (p.length) fail('2 details', p.join('; ')); else ok('2 every mount\'s own details came across: the Tempest Roc\'s lightning, the Bonded Roc\'s band riding the talons, the Tourney\'s crest, the Dread\'s barding, the Sable\'s collar, the Null Roc\'s glass, the Peryton\'s glowing antlers');
}
// 3 - knob off = 12.32 (truebodies' own builders); no shelf in hand = 12.32
{
  TB.setShelfBodies(false); const off = TB.shelfRecipeOf('roc'); TB.setShelfBodies(true);
  const on = TB.shelfRecipeOf('roc'); TB.useShelf({ recipes: [] }); const none = TB.shelfRecipeOf('roc'); TB.useShelf(doc);
  const built = TB.build(T, 'griffon', 'fold'); const by = built.children[0] && built.children[0].userData && built.children[0].userData.form;   // which builder ran (a silent fallback would pass gate 1)
  if (off !== null || !on || none !== null || by !== 'shelf:griffon') fail('3 knob', `off ${!!off}, on ${!!on}, no shelf ${!!none}, built by ${by}`);
  else ok('3 the knob off, or no shelf fetched, draws with 12.32\'s own builders');
}
console.log(bad ? `v1233 FAIL ${bad} (ok ${okN})` : `v1233 OK ${okN}`);
process.exit(bad ? 1 : 0);
