// tools/v1234_harness.mjs - Riders 12.34: V1234_TAIL_SPIKES, the Letter-of-Marque Manticore looses its tail spikes as the
// field's javelin (Douglas 2026-11-16; SRD 3.5: a volley of six; 5e SRD: twenty-four, regrown on a long rest).
// Run: node --import ./tools/register_hooks.mjs tools/v1234_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const TS = await import('../live/src/tailspikes.js');
const BF = await import('../live/src/battlefield.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');

let fails = 0, oks = 0;
const ok = (m) => { oks++; console.log('ok   ' + m); };
const fail = (n, m) => { fails++; console.log('FAIL ' + n + ': ' + m); };

// ---- 1. the lore, as the SRD gives it ----
if (TS.SPIKES.perVolley === 6 && TS.SPIKES.quiver === 24 && TS.SPIKES.mounts.length === 1 && TS.SPIKES.mounts[0] === 'marque') ok('1 six spikes a volley, twenty-four carried, the marque alone');
else fail('1 lore', JSON.stringify(TS.SPIKES));

// ---- 2. who looses, and when not ----
{
  const m = { mount: 'marque' }, c = { mount: 'courser' }, b = { mount: 'giantbat' };
  const v = TS.volleyOf(m);
  const melee = TS.volleyOf({ mount: 'marque', inCombat: true });
  const spentU = { mount: 'marque' }; for (let i = 0; i < 4; i++) TS.spent(spentU, i);
  TS.setTailSpikes(false); const off = TS.volleyOf({ mount: 'marque' }); TS.setTailSpikes(true);
  if (v && v.kind === 'javelin' && v.darts === 6 && v.reach === 3.5 && v.frac === 0.01 && !TS.volleyOf(c) && !TS.volleyOf(b) && !melee && !TS.volleyOf(spentU) && TS.spikesLeft(spentU) === 0 && !off)
    ok('2 a marque wing looses the javelin (6 darts, 3.5 contacts, 0.01); a courser or bat does not; none in melee, none after 4 volleys, none with the knob off');
  else fail('2 who', JSON.stringify({ v, melee, c: TS.volleyOf(c), left: TS.spikesLeft(spentU), off }));
}

// ---- 3. the real field: a marque wing against foot looses its spikes, at javelin range, out of melee, and stops at 24 ----
const wing = (kind, strength, extra = {}) => Object.assign({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name }, extra);
function fight(mount, seed) {
  const A = [wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.horse, 2)];
  const B = [wing(BATTLE.WING.foot, 8)];
  const sc = CUT.hostScene(A, B, 'the left', 'the right', {});
  const bf = BF.makeField(sc, seed, null);
  const horse = bf.left.filter((u) => u && u.fig && ((u.fig.kind | 0) === BATTLE.WING.horse));
  for (const u of horse) u.mount = mount;
  const loose = [];
  const seen = new Set();
  for (let i = 0; i < 2400 && !bf.resolved; i++) {
    BF.advanceTactical(bf, 0.05);
    for (const v of bf.volleys || []) if (v.name === 'tail spikes' && !seen.has(v)) { seen.add(v); loose.push(v); }
  }
  const log = horse.flatMap((u) => u._spikeLog || []);
  const right = bf.right.reduce((s, u) => s + Math.max(0, u.men | 0), 0);
  return { bf, horse, loose, log, right };
}
{
  const r = fight('marque', 101), ctl = fight('courser', 101);
  const g = r.bf.g || {}; const c = g.contact || 2.4;
  const far = Math.max(0, ...r.loose.map((v) => Math.hypot(v.x1 - v.x0, v.z1 - v.z0)));
  const volleys = r.log.length, inMelee = r.log.filter((e) => e.inCombat).length;
  const left = r.horse.map((u) => TS.spikesLeft(u));
  const darts = r.loose.length;
  console.log(`     marque: ${r.horse.length} wing(s), ${volleys} volleys, ${darts} darts, farthest dart ${far.toFixed(1)} (javelin reach ${(3.5 * c).toFixed(1)}), spikes left ${left.join('/')}, foes standing ${r.right}; courser control: ${ctl.loose.length} darts, foes standing ${ctl.right}`);
  // V1234_SPIKE_SKIRMISH - it stands off and throws all four volleys before it closes, as a jinete
  if (r.horse.length && volleys >= 2 && darts === volleys * 6 && inMelee === 0 && left.every((n) => n >= 0) && volleys <= 4 * r.horse.length && ctl.loose.length === 0)
    ok(`3 on the field a marque wing looses ${volleys} volley(s) of six, none in melee, never past its 24; a courser wing looses none`);
  else fail('3 field', JSON.stringify({ wings: r.horse.length, volleys, darts, inMelee, left, ctl: ctl.loose.length }));
  if (far <= 3.5 * c * 1.6 + 2) ok(`4 every dart lands within the javelin's reach (farthest ${far.toFixed(1)}; slopes and marks allowed)`);
  else fail('4 reach', `a dart flew ${far.toFixed(1)}`);
}

console.log(fails ? `v1234 FAIL ${fails} (ok ${oks})` : `v1234 OK ${oks}`);
process.exit(fails ? 1 : 0);
