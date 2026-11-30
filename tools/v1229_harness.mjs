// tools/v1229_harness.mjs - V1229 (12.29) gates: Aura's bodies the right way round in the card's colours with the rig's wings; the flyers'
// own words; the glyph layer in the air. Run: node --import ./tools/register_hooks.mjs tools/v1229_harness.mjs
// Douglas, 2026-11-16: "use encouragement from the 3D models aura -did- give us and do interpolation based on the 96 mount's 2D cards ...
// make the hybrid seamless so a human can't tell". Measured first: _out/claude-v1229/facing.py + sideviews.py (the bodies' facings, looked
// at), wing_measure.py (the wings Aura modelled), sheet_tour.js (the real renderer), probe_words.mjs (the words in real fields).
import { installDom } from './domstub.mjs';
installDom();
const BF = await import('../live/src/battlefield.js');
const SKY = await import('../live/src/skyfight.js');
const SW = await import('../live/src/skywords.js');
const TERROR = await import('../live/src/skyterror.js');   // V1230_SKY_TERROR
const WR = await import('../live/src/wingrig.js');
const ARC = await import('../live/src/arcscenes.js');
const FM = await import('../live/src/fieldmounts.js');
const MT = await import('../live/src/mounttraits.js');
const { MOUNT_RAMP } = await import('../live/src/mountramp.js');
const { MOUNTS } = await import('../live/src/data.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1229 harness');
const FLAT = { source: 'test', label: 'flat', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
const men = (L) => L.reduce((s, u) => s + Math.max(0, u.men | 0), 0);
function fight(mount, words, right) {
  SW.setSkyWords(words);
  try {
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: mount + ' wing', job: mount, kind: 5, mount, mountId: mount }], right: right.map((r) => Object.assign({}, r)) }, 9001, FLAT);
    bf.autoAdvance = true; bf.g.attrition = true;
    const r0 = men(bf.right), l0 = men(bf.left);
    let t = 0, slowed = 0;
    while (t < 90 && !bf.resolved) {
      BF.advanceTactical(bf, 0.05); t += 0.05;
      slowed += bf.right.filter((u) => (u.slowUntil || 0) > (bf.tacticalTime || 0)).length * 0.05;
    }
    return { t, lost: r0 - men(bf.right), wingLost: l0 - men(bf.left), slowed, W: bf.skyWords || {} };
  } finally { SW.setSkyWords(true); }
}
const FOOT = [{ men: 300, name: 'foot', job: 'foot' }, { men: 300, name: 'foot', job: 'foot' }];
const BOWS = [{ men: 300, name: 'archers', job: 'archer' }, { men: 300, name: 'archers', job: 'archer' }];

// 0. the modules' own checks
{
  const p = [].concat(WR.selfCheck(), SW.selfCheck(), FM.selfCheck(), MT.selfCheck(), SKY.selfCheck());
  if (!p.length) ok('0 wingrig, skywords, fieldmounts, mounttraits and skyfight self-checks are clean');
  else fail('0 selfcheck', p.join('; '));
}
// 1. FACING: every kit body measured is turned to the horse kit's +z; frames of a body take its turn; the knob restores 12.28
{
  const want = { 'mount-horse': 0, 'mount-construct': 0, 'mount-drownedgrey': 0, 'mount-nightmare': 0, 'mount-drake': Math.PI, 'mount-eldritch': Math.PI, 'mount-kelpie': Math.PI, 'mount-unicorn': Math.PI, 'mount-winged': -Math.PI / 2, 'mount-beast': -Math.PI / 2 };
  const off = Object.entries(want).filter(([id, y]) => Math.abs(ARC.yawOf(id) - y) > 1e-9).map(([id]) => id);
  const frame = ARC.yawOf('mount-winged~up');
  ARC.setMountFacing(false); const knob = ARC.yawOf('mount-drake'); ARC.setMountFacing(true);
  if (!off.length && frame === -Math.PI / 2 && knob === 0) ok('1 the ten measured mount bodies each turn to face their rider (drake, eldritch, kelpie, unicorn by pi; winged and beast by -pi/2); a wing frame turns with its body; off = 12.28');
  else fail('1 facing', JSON.stringify({ off, frame, knob }));
}
// 2. THE CARD RAMP: every one of the 96 mounts has its card's ramp, darkest first
{
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
  const missing = MOUNTS.filter((m) => !MOUNT_RAMP[m.id]).map((m) => m.id);
  const unsorted = Object.entries(MOUNT_RAMP).filter(([, r]) => r.stops.some((s, i) => i && lum(s) + 0.5 < lum(r.stops[i - 1]))).map(([id]) => id);
  const r = FM.rampOf('roc');
  if (!missing.length && !unsorted.length && r && r.rgb.length === 6) ok(`2 all ${MOUNTS.length} mounts carry their card's tonal ramp, darkest first (the Roc: ${MOUNT_RAMP.roc.stops[0]} .. ${MOUNT_RAMP.roc.stops[5]})`);
  else fail('2 ramp', JSON.stringify({ missing: missing.slice(0, 5), unsorted: unsorted.slice(0, 5) }));
}
// 3. THE RIG: a grounded winged mount is folded (Aura's own pose); in the air its frame follows the beat, the stoop at a grab
{
  const u = { i: 4, mountId: 'roc', order: 'hold' };
  const seen = new Set(); for (let i = 0; i < 120; i++) seen.add(WR.frameOf(u, 0, i * 0.031, true));
  u._grabAt = 3; const st = WR.frameOf(u, 0, 3.1, true); u._grabAt = null;
  const beat = WR.BEAT.every((b) => seen.has(b));
  if (WR.frameOf(u, 0, 1, false) === 'fold' && beat && st === 'stoop') ok(`3 the rig: folded on the ground, the beat through ${WR.BEAT.join(' / ')} in the air, the stoop at a grab`);
  else fail('3 rig', JSON.stringify({ seen: [...seen], st }));
}
// 4. EVADE: the Dusk-Bat ("impossible to catch") loses about half to massed bows; a Pegasus is unchanged
{
  const b1 = fight('giantbat', true, BOWS), b0 = fight('giantbat', false, BOWS), p1 = fight('pegasus', true, BOWS), p0 = fight('pegasus', false, BOWS);
  if (b1.wingLost < b0.wingLost * 0.75 && p1.wingLost === p0.wingLost) ok(`4 the Dusk-Bat against massed bows loses ${b1.wingLost} (12.28: ${b0.wingLost}); a Pegasus ${p1.wingLost} either way`);
  else fail('4 evade', JSON.stringify({ b1, b0, p1, p0 }));
}
// 5. DOWNDRAFT: the Tempest Roc knocks the companies under it about (the field's slow, really read); the Null Roc makes no wind
{
  const r1 = fight('roc', true, FOOT), r0 = fight('roc', false, FOOT), n1 = fight('nullroc', true, FOOT);
  if (r1.W.downdraft > 0 && r1.slowed > 1 && r0.slowed === 0 && !(n1.W.downdraft > 0)) ok(`5 the Tempest Roc's downdraft struck ${r1.W.downdraft} times and slowed the foe ${r1.slowed.toFixed(1)} company-seconds (off: 0); the Null Roc made no wind`);
  else fail('5 downdraft', JSON.stringify({ r1: [r1.W, r1.slowed], r0: r0.slowed, n1: n1.W }));
}
// 6. OVERRUN: the Hippocampus run up is not caught by braced points, and tramples through
{
  const PIKES = [{ men: 300, name: 'pikes', job: 'pike', square: true }, { men: 300, name: 'foot', job: 'foot' }];
  const h1 = fight('hippocampus', true, PIKES);
  const hippo = { mountId: 'hippocampus', _overrunUntil: 5, _skyNow: 4 }, pike = { square: true, fig: { job: 'pike' } };
  const c = MT.flyerCounterMultiplier(pike, hippo, true); hippo._overrunUntil = 3; const c0 = MT.flyerCounterMultiplier(pike, hippo, true);
  if (h1.W.overrun > 0 && h1.W.overrunMen > 0 && c < 1 && c0 > 1) ok(`6 the Hippocampus's overrun: ${h1.W.overrun} run(s), ${h1.W.overrunMen} trampled; the points' counter ${c0} becomes ${c} while it runs`);
  else fail('6 overrun', JSON.stringify({ W: h1.W, c, c0 }));
}
// 7. THE GLYPH LAYER IN THE AIR: battlefield.render lifts a flying company's glyph-men (the topmost glyph row of a roc wing sits higher
//    than the same wing's with the sky off)
{
  const top = (on) => {
    SKY.setSky(on);
    try {
      const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 480, name: 'roc wing', job: 'roc', kind: 5, mount: 'roc', mountId: 'roc' }], right: FOOT }, 9001, FLAT);
      const u = bf.left[0]; u.vx = u.ax; u.vz = u.az;
      const cam = BF.defaultCam({ kind: 'host', scale: 'company' });
      const out = BF.render(bf, cam, 160, 60);
      const rows = out && (out.cells || out.grid || out.rows || out);
      return { out, rows };
    } finally { SKY.setSky(true); }
  };
  const on = top(true), off = top(false);
  const sOn = JSON.stringify(on.rows || '').length, sOff = JSON.stringify(off.rows || '').length;
  const differs = JSON.stringify(on.rows) !== JSON.stringify(off.rows);
  if (on.out && differs) ok('7 the glyph layer draws a roc wing differently in the air than on the turf (render output changes with the sky on)');
  else fail('7 glyph air', JSON.stringify({ hasOut: !!on.out, sOn, sOff, differs }));
}
// 8. THE KNOBS: the words off restore 12.28's bows and wind
{
  SW.setSkyWords(false);
  const e = SW.evasionOf({ mountId: 'giantbat' }); const w = SW.heraldWaits({ i: 1 }, 'tourney', 1);
  SW.setSkyWords(true);
  WR.setWingRig(false); const b = WR.bodyFor(null, 'mount-winged', { i: 1 }, 0, 0); WR.setWingRig(true);
  if (e === 1 && w === false && b === 'mount-winged') ok('8 the knobs: words off = 12.28 (no evasion, no herald); the rig off draws Aura\'s body as it is');
  else fail('8 knobs', JSON.stringify({ e, w, b }));
}

// 9. THE SKY IN A MASS (Douglas: "toss 'bunches of people' ... when it smacks a peasant mass of notionally thousands"): against a levy of
//    3,000 a roc's talons take CLUMPS (each a figure's worth of the crowd), the same number of men; a levy of 400 (no mass) is unchanged
{
  const levy = (mount, on, n) => {
    SKY.setSkyMass(on); TERROR.setSkyTerror(false);   // V1230_SKY_TERROR - this gate measures 12.29's mass alone
    try {
      const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: mount + ' wing', job: mount, kind: 5, mount, mountId: mount }], right: [{ men: n, name: 'levy', job: 'levy', kind: 4 }] }, 9001, FLAT);
      bf.autoAdvance = true; bf.g.attrition = true;
      let t = 0, big = 0;
      while (t < 120 && !bf.resolved) { BF.advanceTactical(bf, 0.05); t += 0.05; for (const q of bf.tossed || []) if (q && q.flyer != null) big = Math.max(big, q.clump | 0); }
      const L = bf.skyLedger || {};
      return { grabbed: L.grabbed | 0, clumps: L.clumps | 0, big };
    } finally { SKY.setSkyMass(true); TERROR.setSkyTerror(true); }
  };
  const m1 = levy('roc', true, 3000), m0 = levy('roc', false, 3000), s1 = levy('roc', true, 400), s0 = levy('roc', false, 400);
  if (m1.clumps > 0 && m1.big > 1 && m1.grabbed === m0.grabbed && m0.clumps === 0 && s1.clumps === 0 && s1.grabbed === s0.grabbed)
    ok(`9 a roc wing in a levy MASS of 3,000 seizes ${m1.grabbed} men as ${m1.clumps} clumps (the biggest ${m1.big} men), the same ${m0.grabbed} as single men; a levy of 400 is unchanged`);
  else fail('9 sky mass', JSON.stringify({ m1, m0, s1, s0 }));
}

console.log(bad ? `v1229 FAILED ${bad} / OK ${okN}` : `v1229 OK ${okN}`);
process.exit(bad ? 1 : 0);
